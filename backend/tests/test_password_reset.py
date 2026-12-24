import hashlib
import secrets
import time
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import parse_qs, urlsplit

import httpx
import jwt
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker


@pytest.fixture
def reset_app(tmp_path, monkeypatch):
    import backend.app as module
    engine = create_engine('sqlite:///' + str(tmp_path / 'reset.db'), connect_args={'check_same_thread': False})
    monkeypatch.setattr(module, 'engine', engine)
    monkeypatch.setattr(module, 'SessionLocal', sessionmaker(bind=engine))
    monkeypatch.setattr(module, 'SESSION_SECRET', 'test-recovery-session-secret-at-least-32-characters')
    monkeypatch.setenv('PUBLIC_BASE_URL', 'https://carebridge.example')
    monkeypatch.setenv('RESEND_API_KEY', 'test-email-api-key')
    monkeypatch.setenv('EMAIL_FROM', 'CareBridge <no-reply@example.test>')
    monkeypatch.setenv('HIBP_ENABLED', 'false')
    sent = []
    monkeypatch.setattr(module, 'send_password_reset_email', lambda email, link: sent.append((email, link)))
    with TestClient(module.app) as client:
        yield client, module, sent
    engine.dispose()


def request_reset(client, sent, email='caregiver@demo.local'):
    response = client.post('/api/auth/forgot-password', json={'email': email})
    assert response.status_code == 200, response.text
    return parse_qs(urlsplit(sent[-1][1]).fragment)['reset-password'][0]


def test_complete_reset_revokes_sessions_links_and_pending_social_login(reset_app):
    client, module, sent = reset_app
    login = client.post('/api/auth/login', json={'email': 'caregiver@demo.local', 'password': 'Demo12345!'}).json()
    old_token = login['token']
    legacy_token = jwt.encode({'sub': str(login['user']['id']), 'exp': int(time.time()) + 3600}, module.SESSION_SECRET, algorithm='HS256')
    handoff = secrets.token_urlsafe(32)
    with module.SessionLocal() as db:
        db.add(module.SocialLoginHandoff(id=hashlib.sha256(handoff.encode()).hexdigest(), user_id=login['user']['id'], expires_at=int(time.time()) + 60))
        db.commit()
    token = request_reset(client, sent, '  CAREGIVER@demo.local  ')
    sibling = request_reset(client, sent)
    with module.SessionLocal() as db:
        row = db.get(module.PasswordResetToken, hashlib.sha256(token.encode()).hexdigest())
        assert row and row.id != token and 0 < row.expires_at - time.time() <= 900
    response = client.post('/api/auth/reset-password', json={'token': token, 'password': 'NewPassword123!'})
    assert response.status_code == 200, response.text
    assert client.post('/api/auth/login', json={'email': 'caregiver@demo.local', 'password': 'Demo12345!'}).status_code == 401
    for credential in (old_token, legacy_token):
        assert client.get('/api/auth/me', headers={'Authorization': 'Bearer ' + credential}).status_code == 401
    new_login = client.post('/api/auth/login', json={'email': 'caregiver@demo.local', 'password': 'NewPassword123!'})
    assert new_login.status_code == 200
    assert client.get('/api/auth/me', headers={'Authorization': 'Bearer ' + new_login.json()['token']}).status_code == 200
    for used in (token, sibling):
        assert client.post('/api/auth/reset-password', json={'token': used, 'password': 'AnotherPassword123!'}).status_code == 400
    with module.SessionLocal() as db:
        assert db.scalar(select(module.SocialLoginHandoff)) is None
        assert db.scalar(select(module.PasswordResetToken)) is None


@pytest.mark.parametrize('mode', ['expired', 'tampered', 'changed_password'])
def test_invalid_or_stale_links_cannot_change_password(reset_app, mode):
    client, module, sent = reset_app
    token = request_reset(client, sent)
    with module.SessionLocal() as db:
        row = db.get(module.PasswordResetToken, hashlib.sha256(token.encode()).hexdigest())
        if mode == 'expired':
            row.expires_at = int(time.time()) - 1
        elif mode == 'changed_password':
            db.get(module.User, row.user_id).password_hash = module.pass_hash('ChangedElsewhere123!')
        db.commit()
    if mode == 'tampered':
        token = ('A' if token[0] != 'A' else 'B') + token[1:]
    assert client.post('/api/auth/reset-password', json={'token': token, 'password': 'AttackerPassword123!'}).status_code == 400
    assert client.post('/api/auth/login', json={'email': 'caregiver@demo.local', 'password': 'AttackerPassword123!'}).status_code == 401


def test_weak_password_does_not_consume_link_and_parallel_replay_is_rejected(reset_app):
    client, _, sent = reset_app
    token = request_reset(client, sent)
    assert client.post('/api/auth/reset-password', json={'token': token, 'password': 'short'}).status_code == 422
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda _: client.post('/api/auth/reset-password', json={'token': token, 'password': 'NewPassword123!'}).status_code, range(2)))
    assert sorted(results) == [200, 400]


def test_no_account_enumeration_or_social_password_creation(reset_app):
    client, module, sent = reset_app
    with module.SessionLocal() as db:
        db.add(module.User(name='Google member', email='google@example.test', password_hash='!social-login-only!', role='caregiver'))
        db.commit()
    responses = [client.post('/api/auth/forgot-password', json={'email': address}) for address in (
        'caregiver@demo.local', 'missing@example.test', 'google@example.test')]
    assert all(r.status_code == 200 for r in responses)
    assert responses[0].json() == responses[1].json() == responses[2].json()
    assert [entry[0] for entry in sent] == ['caregiver@demo.local']
    assert all('reset-password=' not in r.text for r in responses)


def test_reset_request_rate_limits_apply_to_unknown_accounts_and_ignore_spoofed_header(reset_app):
    client, _, sent = reset_app
    for _ in range(3):
        assert client.post('/api/auth/forgot-password', json={'email': 'missing@example.test'}).status_code == 200
    limited = client.post('/api/auth/forgot-password', json={'email': 'missing@example.test'}, headers={'X-Forwarded-For': '1.2.3.4'})
    assert limited.status_code == 429 and limited.headers['retry-after'] == '900'
    assert not sent


def test_per_client_limit_prevents_rotating_addresses(reset_app):
    client, _, _ = reset_app
    for index in range(10):
        assert client.post('/api/auth/forgot-password', json={'email': f'missing{index}@example.test'}).status_code == 200
    assert client.post('/api/auth/forgot-password', json={'email': 'another@example.test'}).status_code == 429


def test_unconfigured_delivery_returns_same_unavailable_response(reset_app, monkeypatch):
    client, _, sent = reset_app
    monkeypatch.delenv('RESEND_API_KEY')
    existing = client.post('/api/auth/forgot-password', json={'email': 'caregiver@demo.local'})
    missing = client.post('/api/auth/forgot-password', json={'email': 'missing@example.test'})
    assert existing.status_code == missing.status_code == 503
    assert existing.json() == missing.json()
    assert not sent


def test_demo_session_secret_cannot_enable_email_recovery(reset_app, monkeypatch):
    client, module, sent = reset_app
    monkeypatch.setattr(module, 'SESSION_SECRET', 'demo-only-change-this-secret-for-production')
    assert client.post('/api/auth/forgot-password', json={'email': 'caregiver@demo.local'}).status_code == 503
    assert not sent


def test_delivery_failure_invalidates_unsent_token_without_exposing_details(reset_app, monkeypatch):
    client, module, sent = reset_app
    def failed(*_):
        raise RuntimeError('sensitive-provider-response-and-secret')
    monkeypatch.setattr(module, 'send_password_reset_email', failed)
    response = client.post('/api/auth/forgot-password', json={'email': 'caregiver@demo.local'})
    assert response.status_code == 200 and 'sensitive' not in response.text
    with module.SessionLocal() as db:
        assert db.scalar(select(module.PasswordResetToken)) is None


def test_email_provider_request_uses_https_and_expected_message(monkeypatch):
    import backend.password_reset as delivery
    monkeypatch.setenv('PUBLIC_BASE_URL', 'https://carebridge.example')
    monkeypatch.setenv('RESEND_API_KEY', 'test-api-key')
    monkeypatch.setenv('EMAIL_FROM', 'CareBridge <no-reply@example.test>')
    captured = []
    def post(url, **kwargs):
        captured.append((url, kwargs))
        return httpx.Response(200, json={'id': 'mock-email'}, request=httpx.Request('POST', url))
    monkeypatch.setattr(delivery.httpx, 'post', post)
    assert delivery.email_delivery_ready()
    delivery.send_password_reset_email('recipient@example.test', 'https://carebridge.example/#reset-password=test-link')
    url, args = captured[0]
    assert url == 'https://api.resend.com/emails'
    assert args['headers']['Authorization'] == 'Bearer test-api-key'
    assert args['json']['to'] == ['recipient@example.test']
    assert '#reset-password=test-link' in args['json']['text']
    assert '15 minutes' in args['json']['text']
    monkeypatch.setenv('EMAIL_FROM', 'sender@example.test\nBcc: victim@example.test')
    assert not delivery.email_delivery_ready()
