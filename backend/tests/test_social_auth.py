"""OIDC flow tests use signed test tokens and mocked provider HTTP, no accounts."""
import hashlib
import json
import time
from urllib.parse import parse_qs, urlsplit

import httpx
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from backend.social_auth import install_social_auth


@pytest.fixture
def social(tmp_path, monkeypatch):
    import backend.app as module
    engine = create_engine('sqlite:///' + str(tmp_path / 'social.db'), connect_args={'check_same_thread': False})
    module.Base.metadata.create_all(engine)
    monkeypatch.setattr(module, 'SessionLocal', sessionmaker(bind=engine))
    monkeypatch.setenv('PUBLIC_BASE_URL', 'https://carebridge.example')
    for provider in ('GOOGLE', 'APPLE'):
        monkeypatch.setenv(provider + '_CLIENT_ID', provider.lower() + '-test-client')
        monkeypatch.setenv(provider + '_CLIENT_SECRET', 'test-provider-secret-do-not-log')
    app = FastAPI()
    oauth = install_social_auth(app, 'a-test-session-signing-secret-at-least-32-characters', module.create_social_handoff, module.consume_social_handoff)
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    jwk = jwt.algorithms.RSAAlgorithm.to_jwk(key.public_key(), as_dict=True)
    jwk.update(kid='test-key', alg='RS256', use='sig')
    context = {'nonce': {}, 'claims': {}, 'exchange_count': 0, 'wrong_key': False}

    def provider_http(request):
        provider = 'apple' if request.url.host == 'appleid.apple.com' else 'google'
        origin = 'https://appleid.apple.com' if provider == 'apple' else 'https://accounts.google.com'
        if request.url.path.endswith('openid-configuration'):
            return httpx.Response(200, json={'issuer': origin, 'authorization_endpoint': origin + '/authorize',
                'token_endpoint': origin + '/token', 'jwks_uri': origin + '/keys',
                'id_token_signing_alg_values_supported': ['RS256']})
        if request.url.path == '/keys':
            return httpx.Response(200, json={'keys': [jwk]})
        assert request.url.path == '/token'
        fields = parse_qs(request.content.decode())
        assert fields['grant_type'] == ['authorization_code']
        assert fields['redirect_uri'] == ['https://carebridge.example/api/auth/' + provider + '/callback']
        if provider == 'google':
            verifier = fields['code_verifier'][0]
            from base64 import urlsafe_b64encode
            assert urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip('=') == context['challenge']
        context['exchange_count'] += 1
        now = int(time.time())
        claims = {'iss': origin, 'sub': provider + '-subject', 'aud': provider + '-test-client', 'iat': now,
                  'exp': now + 300, 'nonce': context['nonce'][provider], 'email': provider + '@example.test',
                  'email_verified': 'true' if provider == 'apple' else True, 'name': 'Test Caregiver'}
        claims.update(context['claims'])
        signing_key = rsa.generate_private_key(public_exponent=65537, key_size=2048) if context['wrong_key'] else key
        token = jwt.encode(claims, signing_key, algorithm='RS256', headers={'kid': 'test-key'})
        return httpx.Response(200, json={'access_token': 'provider-access-token', 'token_type': 'Bearer', 'id_token': token})

    for provider in ('google', 'apple'):
        oauth.create_client(provider).client_kwargs['transport'] = httpx.MockTransport(provider_http)
    with TestClient(app, base_url='https://carebridge.example', follow_redirects=False) as client:
        def start(provider):
            response = client.get('/api/auth/' + provider + '/start')
            assert response.status_code == 302
            query = parse_qs(urlsplit(response.headers['location']).query)
            context['nonce'][provider] = query['nonce'][0]
            if provider == 'google':
                assert query['code_challenge_method'] == ['S256']
                context['challenge'] = query['code_challenge'][0]
            else:
                assert query['response_mode'] == ['form_post']
                assert 'httponly' in response.headers['set-cookie'].lower()
                assert 'secure' in response.headers['set-cookie'].lower()
                assert 'samesite=none' in response.headers['set-cookie'].lower()
            return query['state'][0]
        yield client, module, context, start
    engine.dispose()


@pytest.mark.parametrize('provider', ['google', 'apple'])
def test_social_registration_login_and_single_use_session(social, provider):
    client, module, context, start = social
    assert all(value['enabled'] for value in client.get('/api/auth/providers').json().values())
    state = start(provider)
    path = '/api/auth/' + provider + '/callback'
    response = client.post(path, data={'code': 'valid-code', 'state': state,
        'user': json.dumps({'name': {'firstName': 'Apple', 'lastName': 'Caregiver'}, 'email': 'forged@example.test'})}) if provider == 'apple' else client.get(path, params={'code': 'valid-code', 'state': state})
    assert response.headers['location'] == '/?auth=success'
    assert 'token' not in response.headers['location']
    # A saved copy of the handoff cookie cannot be used a second time.
    cookie = client.cookies.get('carebridge_oauth')
    session = client.post('/api/auth/social/session', headers={'Origin': 'https://carebridge.example'})
    assert session.status_code == 200, session.text
    payload = session.json()
    assert payload['user']['email'] == provider + '@example.test'
    assert payload['user']['role'] == 'caregiver'
    assert session.headers['cache-control'] == 'no-store'
    assert jwt.decode(payload['token'], module.SESSION_SECRET, algorithms=['HS256'])['sub'] == str(payload['user']['id'])
    replay = client.post('/api/auth/social/session', headers={'Cookie': 'carebridge_oauth=' + cookie})
    assert replay.status_code == 401
    # Repeat sign-in resolves by provider + subject, even after an email change.
    context['claims'].update(email='changed@example.test')
    state = start(provider)
    response = client.get(path, params={'code': 'second-code', 'state': state})
    assert response.headers['location'] == '/?auth=success'
    repeat = client.post('/api/auth/social/session').json()
    assert repeat['user']['id'] == payload['user']['id']


@pytest.mark.parametrize('provider', ['google', 'apple'])
@pytest.mark.parametrize('bad_claim', [
    {'nonce': 'wrong'}, {'aud': 'other-client'}, {'iss': 'https://attacker.example'},
    {'exp': 1}, {'sub': ''}, {'email_verified': False}, {'email_verified': 'false'},
])
def test_invalid_identity_claims_never_authenticate(social, bad_claim, provider):
    client, module, context, start = social
    state = start(provider)
    context['claims'].update(bad_claim)
    path = '/api/auth/' + provider + '/callback'
    response = client.post(path, data={'code': 'invalid-claims', 'state': state}) if provider == 'apple' else client.get(path, params={'code': 'invalid-claims', 'state': state})
    assert response.headers['location'].startswith('/?auth_error=')
    assert client.post('/api/auth/social/session').status_code == 401
    with module.SessionLocal() as db:
        assert db.scalar(select(module.User)) is None


def test_wrong_state_replay_and_invalid_signature(social):
    client, module, context, start = social
    state = start('google')
    response = client.get('/api/auth/google/callback', params={'code': 'valid-code', 'state': 'wrong-state'})
    assert 'auth_error=' in response.headers['location']
    assert context['exchange_count'] == 0
    # Callback failure clears state, so the original callback cannot be replayed.
    assert 'auth_error=' in client.get('/api/auth/google/callback', params={'code': 'valid-code', 'state': state}).headers['location']
    assert context['exchange_count'] == 0
    state = start('google')
    context['wrong_key'] = True
    assert 'auth_error=' in client.get('/api/auth/google/callback', params={'code': 'valid-code', 'state': state}).headers['location']
    assert client.post('/api/auth/social/session').status_code == 401


def test_existing_password_account_is_not_automatically_linked(social):
    client, module, context, start = social
    with module.SessionLocal() as db:
        db.add(module.User(name='Existing account', email='google@example.test', password_hash='existing-password', role='admin'))
        db.commit()
    state = start('google')
    response = client.get('/api/auth/google/callback', params={'code': 'valid-code', 'state': state})
    assert response.headers['location'] == '/?auth_error=account_exists'
    assert client.post('/api/auth/social/session').status_code == 401
    with module.SessionLocal() as db:
        assert db.scalar(select(module.SocialIdentity)) is None


def test_handoff_expiry_and_cross_origin_exchange(social):
    client, module, context, start = social
    ticket = module.create_social_handoff('google', {'sub': 'expiry-subject', 'email': 'expiry@example.test', 'email_verified': True})
    with module.SessionLocal() as db:
        handoff = db.get(module.SocialLoginHandoff, hashlib.sha256(ticket.encode()).hexdigest())
        handoff.expires_at = int(time.time()) - 1
        db.commit()
    with pytest.raises(HTTPException) as error:
        module.consume_social_handoff(ticket)
    assert error.value.status_code == 401
    state = start('google')
    client.get('/api/auth/google/callback', params={'code': 'valid-code', 'state': state})
    assert client.post('/api/auth/social/session', headers={'Origin': 'https://attacker.example'}).status_code == 403
    assert client.post('/api/auth/social/session', headers={'Origin': 'https://carebridge.example'}).status_code == 200


def test_unconfigured_providers_and_safe_origins(monkeypatch):
    from backend.social_auth import public_origin
    monkeypatch.setenv('PUBLIC_BASE_URL', 'https://carebridge.example')
    for provider in ('GOOGLE', 'APPLE'):
        monkeypatch.delenv(provider + '_CLIENT_ID', raising=False)
        monkeypatch.delenv(provider + '_CLIENT_SECRET', raising=False)
    app = FastAPI()
    install_social_auth(app, 'a-session-secret-longer-than-32-characters', lambda *_: None, lambda *_: None)
    with TestClient(app, follow_redirects=False) as client:
        assert client.get('/api/auth/providers').json() == {'google': {'enabled': False}, 'apple': {'enabled': False}}
        assert client.get('/api/auth/google/start').headers['location'] == '/?auth_error=unavailable'
        assert client.get('/api/auth/unknown/start').status_code == 404
    for origin in ('https://user:password@example.com', 'https://example.com/path', 'https://example.com?redirect=evil', 'http://example.com'):
        monkeypatch.setenv('PUBLIC_BASE_URL', origin)
        assert public_origin() == ''
