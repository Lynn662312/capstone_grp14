"""Google/Apple OIDC redirects; provider tokens never reach browser storage."""
from __future__ import annotations

import json
import logging
import os
import secrets
from urllib.parse import urlsplit

from authlib.integrations.starlette_client import OAuth
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import RedirectResponse
from starlette.concurrency import run_in_threadpool
from starlette.middleware.sessions import SessionMiddleware


class AccountExistsError(Exception):
    """An email/password account must not be silently linked to an identity."""


class UnverifiedEmailError(Exception):
    pass


def public_origin() -> str:
    value = os.getenv('PUBLIC_BASE_URL', '').rstrip('/')
    try:
        parsed = urlsplit(value)
        local = parsed.hostname in ('localhost', '127.0.0.1')
        parsed.port  # Reject malformed ports before constructing callback URLs.
    except ValueError:
        return ''
    if (not parsed.netloc or parsed.username or parsed.password or parsed.path
            or parsed.query or parsed.fragment
            or not (parsed.scheme == 'https' or (parsed.scheme == 'http' and local))):
        return ''
    return value


def install_social_auth(app, session_secret: str, create_handoff, consume_handoff):
    """Use Authlib for state, PKCE, signed ID tokens, issuer/audience and nonce."""
    origin = public_origin()
    secure = origin.startswith('https://')
    app.add_middleware(SessionMiddleware, secret_key=session_secret,
                       session_cookie='carebridge_oauth', max_age=600,
                       same_site='none' if secure else 'lax', https_only=secure,
                       path='/api/auth')
    oauth = OAuth()
    providers = {}
    for provider, metadata, scope in (
        ('google', 'https://accounts.google.com/.well-known/openid-configuration', 'openid email profile'),
        ('apple', 'https://appleid.apple.com/.well-known/openid-configuration', 'name email'),
    ):
        client_id = os.getenv(provider.upper() + '_CLIENT_ID', '').strip()
        client_secret = os.getenv(provider.upper() + '_CLIENT_SECRET', '').strip()
        providers[provider] = bool(origin and client_id and client_secret
                                   and len(session_secret) >= 32
                                   and session_secret not in ('demo-only-change-this-secret-for-production', 'replace-with-a-long-random-secret')
                                   and (provider != 'apple' or secure))
        kwargs = {'scope': scope, 'token_endpoint_auth_method': 'client_secret_post', 'timeout': 15}
        if provider == 'google':
            kwargs['code_challenge_method'] = 'S256'
        oauth.register(provider, client_id=client_id, client_secret=client_secret,
                       server_metadata_url=metadata, client_kwargs=kwargs)

    router = APIRouter(prefix='/api/auth')

    def redirect_error(request, code):
        request.session.clear()
        return RedirectResponse('/?auth_error=' + code, status_code=303,
                                headers={'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer'})

    @router.get('/providers')
    def provider_status():
        # Readiness only: no keys, secrets or internal configuration in the UI.
        return {name: {'enabled': enabled} for name, enabled in providers.items()}

    @router.post('/social/session')
    async def social_session(request: Request):
        if request.headers.get('origin') and request.headers['origin'] != origin:
            raise HTTPException(403, 'Request must come from this website')
        ticket = request.session.pop('social_handoff', None)
        if not ticket:
            raise HTTPException(401, 'Sign-in has expired. Please try again.')
        payload = await run_in_threadpool(consume_handoff, ticket)
        from fastapi.responses import JSONResponse
        return JSONResponse(payload, headers={'Cache-Control': 'no-store'})

    @router.get('/{provider}/start')
    async def start(provider: str, request: Request):
        if provider not in providers:
            raise HTTPException(404, 'Unknown sign-in provider')
        if not providers[provider]:
            return redirect_error(request, 'unavailable')
        try:
            client = oauth.create_client(provider)
            callback = origin + '/api/auth/' + provider + '/callback'
            nonce = secrets.token_urlsafe(32)
            params = {'nonce': nonce}
            if provider == 'apple':
                params['response_mode'] = 'form_post'
            data = await client.create_authorization_url(callback, **params)
            # Apple uses the scopes "name email", not "openid". Save its nonce
            # explicitly so Authlib still validates the returned signed ID token.
            data['nonce'] = nonce
            await client.save_authorize_data(request, redirect_uri=callback, **data)
            return RedirectResponse(data['url'], status_code=302,
                                    headers={'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer'})
        except Exception as exc:
            logging.getLogger(__name__).warning('Social sign-in start failed: %s (%s)', provider, type(exc).__name__)
            return redirect_error(request, 'provider_failed')

    @router.api_route('/{provider}/callback', methods=['GET', 'POST'])
    async def callback(provider: str, request: Request):
        if provider not in providers:
            raise HTTPException(404, 'Unknown sign-in provider')
        if not providers[provider]:
            return redirect_error(request, 'unavailable')
        try:
            token = await oauth.create_client(provider).authorize_access_token(request, leeway=30)
            claims = token.get('userinfo')
            if not token.get('id_token') or not claims or not claims.get('sub'):
                return redirect_error(request, 'provider_failed')
            claims = dict(claims)
            if provider == 'apple' and request.method == 'POST':
                # Apple sends the display name only on first consent. Identity
                # and email are taken exclusively from the verified ID token.
                form = await request.form()
                try:
                    first_consent = json.loads(form.get('user', '{}'))
                    name = first_consent.get('name', {})
                    claims['name'] = ' '.join(str(name.get(k, '')) for k in ('firstName', 'lastName')).strip()[:100]
                except (ValueError, TypeError, AttributeError):
                    pass
            ticket = await run_in_threadpool(create_handoff, provider, claims)
            request.session.clear()
            request.session['social_handoff'] = ticket
            # No access tokens, ID tokens or application tokens in redirect URLs.
            return RedirectResponse('/?auth=success', status_code=303,
                                    headers={'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer'})
        except AccountExistsError:
            return redirect_error(request, 'account_exists')
        except UnverifiedEmailError:
            return redirect_error(request, 'unverified_email')
        except Exception as exc:
            logging.getLogger(__name__).warning('Social sign-in callback failed: %s (%s)', provider, type(exc).__name__)
            return redirect_error(request, 'provider_failed')

    app.include_router(router)
    return oauth
