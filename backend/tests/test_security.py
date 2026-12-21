"""Comprehensive Role 4 security, authentication, RBAC, cryptography, PII & PDPA test suite."""
from __future__ import annotations

from contextlib import closing
from datetime import datetime, timedelta, timezone
import hashlib
import json
import os
import secrets
import sqlite3

from fastapi.testclient import TestClient
import httpx
import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from backend.security_controls import postgres_rls_statements, redact_malaysian_pii


@pytest.fixture
def sec_app(tmp_path, monkeypatch):
    db_path = tmp_path / 'security_suite.db'
    monkeypatch.setenv('DATABASE_URL', 'sqlite:///' + str(db_path))
    monkeypatch.setenv('SESSION_SECRET', 'role4-automated-test-session-secret-at-least-32-bytes')
    monkeypatch.setenv('DATA_ENCRYPTION_KEY', 'role4-automated-test-field-encryption-key-32-bytes')
    monkeypatch.setenv('PUBLIC_BASE_URL', 'https://carebridge.example')
    monkeypatch.setenv('EMBEDDING_SEARCH', 'false')

    import backend.app as module
    engine = create_engine('sqlite:///' + str(db_path), connect_args={'check_same_thread': False})
    monkeypatch.setattr(module, 'engine', engine)
    monkeypatch.setattr(module, 'SessionLocal', sessionmaker(bind=engine))
    monkeypatch.setattr(module, 'SESSION_SECRET', 'role4-automated-test-session-secret-at-least-32-bytes')
    monkeypatch.setattr(module, 'DEMO_SEED', True)

    with TestClient(module.app, base_url='https://carebridge.example') as client:
        yield client, module, db_path
    engine.dispose()


def auth_header(token: str) -> dict[str, str]:
    return {'Authorization': f'Bearer {token}'}


def test_http_security_headers_and_sensitive_cache_control(sec_app):
    client, _, _ = sec_app
    home = client.get('/')
    assert home.status_code == 200
    assert home.headers['x-content-type-options'] == 'nosniff'
    assert home.headers['x-frame-options'] == 'DENY'
    assert home.headers['referrer-policy'] == 'strict-origin-when-cross-origin'
    assert 'camera=()' in home.headers['permissions-policy']
    assert home.headers['cross-origin-opener-policy'] == 'same-origin'
    assert "script-src 'self'" in home.headers['content-security-policy']
    assert "frame-ancestors 'none'" in home.headers['content-security-policy']
    assert 'max-age=31536000' in home.headers['strict-transport-security']

    login = client.post('/api/auth/login', json={'email': 'caregiver@demo.local', 'password': 'Demo12345!'})
    assert login.status_code == 200
    assert login.headers['cache-control'] == 'no-store'
    circles = client.get('/api/circles', headers=auth_header(login.json()['token']))
    assert circles.headers['cache-control'] == 'no-store'


def test_scrypt_password_hashing_and_transparent_legacy_pbkdf2_upgrade(sec_app):
    client, module, _ = sec_app
    reg = client.post('/api/auth/register', json={
        'name': 'Scrypt Caregiver',
        'email': 'scrypt.user@example.test',
        'password': 'StrongPassword123!',
    })
    assert reg.status_code == 200, reg.text
    with module.SessionLocal() as db:
        saved_user = db.scalar(select(module.User).where(module.User.email == 'scrypt.user@example.test'))
        assert saved_user.password_hash.startswith('scrypt$16384$8$1$')
        assert 'StrongPassword123!' not in saved_user.password_hash

        # Seed a legacy 350,000-iteration PBKDF2-HMAC-SHA256 account and confirm transparent upgrade on login.
        salt = secrets.token_hex(16)
        legacy_digest = hashlib.pbkdf2_hmac('sha256', b'LegacyPass123!', bytes.fromhex(salt), 350_000).hex()
        legacy_user = module.User(
            name='Legacy PBKDF2 User',
            email='legacy.pbkdf2@example.test',
            password_hash=f'{salt}${legacy_digest}',
            role='caregiver',
        )
        db.add(legacy_user)
        db.commit()

    upgraded_login = client.post('/api/auth/login', json={
        'email': 'legacy.pbkdf2@example.test',
        'password': 'LegacyPass123!',
    })
    assert upgraded_login.status_code == 200
    with module.SessionLocal() as db:
        refreshed = db.scalar(select(module.User).where(module.User.email == 'legacy.pbkdf2@example.test'))
        assert refreshed.password_hash.startswith('scrypt$16384$8$1$')


def test_login_brute_force_rate_limiting_and_audit_trail(sec_app):
    client, _, _ = sec_app
    victim = 'caregiver@demo.local'
    for _ in range(8):
        bad = client.post('/api/auth/login', json={'email': victim, 'password': 'WrongPassword!'})
        assert bad.status_code == 401
    # 9th failure triggers 429 lockout
    locked = client.post('/api/auth/login', json={'email': victim, 'password': 'WrongPassword!'})
    assert locked.status_code == 429
    assert locked.headers['retry-after'] == '900'
    # Even supplying the valid password during active lockout must stay blocked
    still_locked = client.post('/api/auth/login', json={'email': victim, 'password': 'Demo12345!'})
    assert still_locked.status_code == 429

    admin = client.post('/api/auth/login', json={'email': 'admin@demo.local', 'password': 'Demo12345!'}).json()
    audit = client.get('/api/admin/security-audit', headers=auth_header(admin['token'])).json()
    assert audit['audit_chain']['valid'] is True
    assert audit['failed_logins_recorded'] >= 8
    assert audit['rate_limited_events'] >= 1


def test_server_side_logout_jti_revocation_logout_all_and_cookie_csrf(sec_app):
    client, _, _ = sec_app
    first = client.post('/api/auth/login', json={'email': 'caregiver@demo.local', 'password': 'Demo12345!', 'use_cookie': True})
    assert first.status_code == 200
    assert 'httponly' in first.headers['set-cookie'].lower()
    token_a = first.json()['token']

    # Cookie-only GET works on same origin, but cross-origin POST with cookie-only is blocked (CSRF defense)
    assert client.get('/api/auth/me').status_code == 200
    csrf_attempt = client.post(
        '/api/circles',
        headers={'Origin': 'https://evil-attacker.example'},
        json={'name': 'CSRF Circle'},
    )
    assert csrf_attempt.status_code == 403

    # Issue a second independent session token B
    second = client.post('/api/auth/login', json={'email': 'caregiver@demo.local', 'password': 'Demo12345!'})
    token_b = second.json()['token']
    assert token_a != token_b

    # Revoke only token A via POST /api/auth/logout
    out = client.post('/api/auth/logout', headers=auth_header(token_a))
    assert out.status_code == 200 and out.json()['signed_out'] is True
    client.cookies.clear()
    assert client.get('/api/auth/me', headers=auth_header(token_a)).status_code == 401
    assert client.get('/api/auth/me', headers=auth_header(token_b)).status_code == 200

    # Revoke all remaining sessions via POST /api/auth/logout-all
    out_all = client.post('/api/auth/logout-all', headers=auth_header(token_b))
    assert out_all.status_code == 200 and out_all.json()['signed_out_all'] is True
    client.cookies.clear()
    assert client.get('/api/auth/me', headers=auth_header(token_b)).status_code == 401


def test_strict_admin_separation_of_duties_and_bola_isolation(sec_app):
    client, _, _ = sec_app
    owner_login = client.post('/api/auth/login', json={'email': 'caregiver@demo.local', 'password': 'Demo12345!'}).json()
    client.cookies.clear()
    admin_login = client.post('/api/auth/login', json={'email': 'admin@demo.local', 'password': 'Demo12345!'}).json()
    client.cookies.clear()

    owner_h = auth_header(owner_login['token'])
    admin_h = auth_header(admin_login['token'])

    circle = client.get('/api/circles', headers=owner_h).json()[0]
    cid = circle['id']
    task_id = circle['tasks'][0]['id']
    log_id = circle['logs'][0]['id']

    # Admin sees zero private circles and is strictly blocked (403) from all private circle endpoints
    assert client.get('/api/circles', headers=admin_h).json() == []
    assert client.post(f'/api/circles/{cid}/tasks', headers=admin_h, json={'title': 'Admin intrusion'}).status_code == 403
    assert client.patch(f'/api/tasks/{task_id}', headers=admin_h, json={'done': True}).status_code == 403
    assert client.post(f'/api/circles/{cid}/members', headers=admin_h, json={'email': 'admin@demo.local'}).status_code == 403
    assert client.post(f'/api/circles/{cid}/logs', headers=admin_h, json={'date': '2026-11-01', 'notes': 'Intrusion'}).status_code == 403
    assert client.patch(f'/api/care-logs/{log_id}', headers=admin_h, json={'date': '2026-10-28', 'notes': 'Tamper'}).status_code == 403
    assert client.get(f'/api/circles/{cid}/audit-logs', headers=admin_h).status_code == 403
    assert client.get(f'/api/circles/{cid}/logs/verify-integrity', headers=admin_h).status_code == 403
    assert client.delete(f'/api/circles/{cid}', headers=admin_h).status_code == 403

    # Admin system security audit contains zero private care log text or recipient names
    sys_audit = client.get('/api/admin/security-audit', headers=admin_h)
    assert sys_audit.status_code == 200
    assert 'Sample family member' not in sys_audit.text
    assert 'lunch completed' not in sys_audit.text


def test_temporary_carer_expiry_least_privilege_and_instant_revocation(sec_app):
    client, module, _ = sec_app
    owner_token = client.post('/api/auth/login', json={'email': 'caregiver@demo.local', 'password': 'Demo12345!'}).json()['token']
    client.cookies.clear()
    helper_reg = client.post('/api/auth/register', json={
        'name': 'Respite Helper',
        'email': 'respite.helper@example.test',
        'password': 'HelperPassword123!',
    }).json()
    client.cookies.clear()

    owner_h = auth_header(owner_token)
    helper_h = auth_header(helper_reg['token'])
    helper_id = helper_reg['user']['id']

    circle = client.get('/api/circles', headers=owner_h).json()[0]
    cid = circle['id']
    owner_log_id = circle['logs'][0]['id']

    # Grant time-bounded temporary_carer access (24 hours)
    invited = client.post(f'/api/circles/{cid}/members', headers=owner_h, json={
        'email': 'respite.helper@example.test',
        'role': 'temporary_carer',
        'expires_in_hours': 24,
    })
    assert invited.status_code == 200
    member_entry = next(m for m in invited.json()['members'] if m['id'] == helper_id)
    assert member_entry['role'] == 'temporary_carer' and member_entry['expires_at'] is not None

    # Temporary carer can read circle & add a daily observation
    assert len(client.get('/api/circles', headers=helper_h).json()) == 1
    added_log = client.post(f'/api/circles/{cid}/logs', headers=helper_h, json={
        'date': '2026-11-10',
        'mood': 'Calm',
        'notes': 'Afternoon respite check completed.',
    })
    assert added_log.status_code == 200

    # Least privilege: temporary carer CANNOT overwrite owner's historical logs, invite/revoke members, view audit trail, or delete circle
    assert client.patch(f'/api/care-logs/{owner_log_id}', headers=helper_h, json={
        'date': '2026-10-28', 'notes': 'Overwrite owner note',
    }).status_code == 403
    assert client.post(f'/api/circles/{cid}/members', headers=helper_h, json={'email': 'another@example.test'}).status_code == 403
    assert client.get(f'/api/circles/{cid}/audit-logs', headers=helper_h).status_code == 403
    assert client.delete(f'/api/circles/{cid}', headers=helper_h).status_code == 403

    # Expire the temporary carer's membership and confirm immediate 403 & disappearance from GET /api/circles
    with module.SessionLocal() as db:
        m_row = db.scalar(select(module.Membership).where(
            module.Membership.circle_id == cid, module.Membership.user_id == helper_id,
        ))
        m_row.expires_at = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(minutes=5)
        db.commit()

    assert client.get('/api/circles', headers=helper_h).json() == []
    assert client.post(f'/api/circles/{cid}/tasks', headers=helper_h, json={'title': 'After expiry'}).status_code == 403
    assert client.post(f'/api/circles/{cid}/logs', headers=helper_h, json={'date': '2026-11-11', 'notes': 'After expiry'}).status_code == 403

    # Owner re-grants access, helper creates an unconfirmed draft, then owner revokes immediately
    assert client.post(f'/api/circles/{cid}/members', headers=owner_h, json={
        'email': 'respite.helper@example.test', 'role': 'member',
    }).status_code == 200
    draft = client.post('/api/agent/care-log-drafts', headers=helper_h, json={
        'circle_id': cid, 'text': 'Unconfirmed draft before revocation',
    }).json()
    revoked = client.delete(f'/api/circles/{cid}/members/{helper_id}', headers=owner_h)
    assert revoked.status_code == 200
    assert all(m['id'] != helper_id for m in revoked.json()['members'])
    assert client.get('/api/circles', headers=helper_h).json() == []
    # Unconfirmed draft was purged on revocation
    assert client.post(f'/api/agent/care-log-drafts/{draft["id"]}/confirm', headers=helper_h, json={
        'date': '2026-11-12', 'notes': 'Should fail',
    }).status_code in (403, 404)


def test_aes256_gcm_encryption_at_rest_and_sha256_tamper_detection(sec_app):
    client, _, db_path = sec_app
    token = client.post('/api/auth/login', json={'email': 'caregiver@demo.local', 'password': 'Demo12345!'}).json()['token']
    client.cookies.clear()
    headers = auth_header(token)
    cid = client.get('/api/circles', headers=headers).json()[0]['id']

    secret_note = 'Donepezil 5mg given after dinner; woke twice asking for late husband'
    created = client.post(f'/api/circles/{cid}/logs', headers=headers, json={
        'date': '2026-11-15',
        'mood': 'Restless',
        'meals': 'Porridge and warm water',
        'vitals': 'BP 126/78',
        'behaviors': 'Evening pacing at 9pm',
        'activities': 'Listened to P. Ramlee songs',
        'medications': 'Donepezil 5mg',
        'incidents': 'Near-slip by bathroom threshold',
        'notes': secret_note,
    })
    assert created.status_code == 200
    newest_log = created.json()['logs'][0]
    assert newest_log['notes'] == secret_note
    assert len(newest_log['entry_hash']) == 64

    # Inspect raw SQLite storage on disk: zero plaintext clinical strings, all encrypted with enc:v1:
    with closing(sqlite3.connect(db_path)) as raw_db:
        row = raw_db.execute(
            'SELECT meals, vitals, behaviors, activities, medications, incidents, notes FROM care_logs WHERE id = ?',
            (newest_log['id'],),
        ).fetchone()
        assert all(col.startswith('enc:v1:') for col in row)
        joined_raw = ' '.join(row)
        assert 'Donepezil' not in joined_raw
        assert 'Porridge' not in joined_raw
        assert 'P. Ramlee' not in joined_raw

    # Authorized edit records an encrypted CareLogRevision and keeps chain valid
    patch = client.patch(f'/api/care-logs/{newest_log["id"]}', headers=headers, json={
        'date': '2026-11-15',
        'mood': 'Calm',
        'meals': 'Porridge and warm water',
        'vitals': 'BP 126/78',
        'behaviors': 'Settled after music',
        'activities': 'Listened to P. Ramlee songs',
        'medications': 'Donepezil 5mg',
        'incidents': 'Near-slip by bathroom threshold',
        'notes': 'Updated observation after calming down.',
    })
    assert patch.status_code == 200

    revs = client.get(f'/api/circles/{cid}/logs/{newest_log["id"]}/revisions', headers=headers)
    assert revs.status_code == 200 and len(revs.json()) == 1
    assert revs.json()[0]['previous_snapshot']['notes'] == secret_note

    integrity_ok = client.get(f'/api/circles/{cid}/logs/verify-integrity', headers=headers).json()
    assert integrity_ok['valid'] is True
    assert integrity_ok['encrypted_at_rest_logs'] >= 2
    assert integrity_ok['revisions_recorded'] == 1

    # Simulate an attacker directly tampering with the SQLite database row bypassing the API
    with closing(sqlite3.connect(db_path)) as raw_db:
        raw_db.execute('UPDATE care_logs SET notes = ? WHERE id = ?', ('Forged unencrypted note', newest_log['id']))
        raw_db.commit()

    integrity_bad = client.get(f'/api/circles/{cid}/logs/verify-integrity', headers=headers).json()
    assert integrity_bad['valid'] is False
    assert newest_log['id'] in integrity_bad['tampered_log_ids']


def test_malaysian_pii_redaction_before_external_deepseek_llm_and_unanswered_queue(sec_app, monkeypatch):
    client, module, _ = sec_app
    raw_prompt = (
        'My father IC 520412-10-5431 living at No. 14, Jalan SS2/24, 47300 Petaling Jaya '
        'keeps wandering. Call me at +6012-345 6789 or email ahmad.care@example.my — how do I prevent wandering?'
    )
    scrubbed, cats = redact_malaysian_pii(raw_prompt)
    assert set(cats) >= {'mykad', 'phone', 'email', 'address'}
    assert '520412-10-5431' not in scrubbed and '[REDACTED_MYKAD]' in scrubbed
    assert '345 6789' not in scrubbed and '[REDACTED_MY_PHONE]' in scrubbed
    assert 'ahmad.care@example.my' not in scrubbed and '[REDACTED_EMAIL]' in scrubbed
    assert 'Jalan SS2/24' not in scrubbed and '[REDACTED_ADDRESS]' in scrubbed

    # Intercept outbound HTTP payload inside request_llm to prove zero PII leaves to DeepSeek
    monkeypatch.setenv('LLM_API_KEY', 'fake-deepseek-key')
    outbound_payloads = []
    real_async_client = httpx.AsyncClient

    def mock_llm_handler(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content.decode('utf-8'))
        outbound_payloads.append(body)
        sys_prompt = body['messages'][0]['content']
        if 'routing component' in sys_prompt:
            reply = json.dumps({
                'tool': 'tutorials',
                'needs_retrieval': True,
                'search_query': 'wandering safety prevention',
                'response_language': 'en',
            })
        else:
            reply = 'Keep pathways safe and prepare emergency contacts [6].'
        return httpx.Response(200, json={'choices': [{'message': {'content': reply}, 'finish_reason': 'stop'}]})

    monkeypatch.setattr(
        module.httpx, 'AsyncClient',
        lambda timeout: real_async_client(transport=httpx.MockTransport(mock_llm_handler), timeout=timeout),
    )

    resp = client.post('/api/knowledge/ask', json={'question': raw_prompt, 'use_llm': True})
    assert resp.status_code == 200
    assert len(outbound_payloads) >= 2
    serialized_outbound = json.dumps(outbound_payloads, ensure_ascii=False)
    for forbidden_pii in ('520412-10-5431', '345 6789', 'ahmad.care@example.my', 'Jalan SS2/24'):
        assert forbidden_pii not in serialized_outbound
    assert '[REDACTED_MYKAD]' in serialized_outbound
    assert '[REDACTED_MY_PHONE]' in serialized_outbound
    assert '[REDACTED_EMAIL]' in serialized_outbound

    # Trigger an offline retrieval miss containing Malaysian PII and verify zero-identity unanswered queue
    miss = client.post('/api/knowledge/ask', json={
        'question': 'zzzxxyyquux MyKad 550831-14-6123 tel 019-888 7766',
        'conversation_mode': 'tutorial',
        'use_llm': False,
    })
    assert miss.status_code == 200 and miss.json()['citations'] == []

    admin_token = client.post('/api/auth/login', json={'email': 'admin@demo.local', 'password': 'Demo12345!'}).json()['token']
    client.cookies.clear()
    queue = client.get('/api/admin/unanswered-questions', headers=auth_header(admin_token)).json()
    assert len(queue) >= 1
    top = queue[0]
    assert top['pii_redacted'] is True
    assert '550831-14-6123' not in top['redacted_question']
    assert '888 7766' not in top['redacted_question']
    assert '[REDACTED_MYKAD]' in top['redacted_question']
    assert 'user_id' not in top and 'circle_id' not in top and 'ip' not in top

    resolved = client.patch(f'/api/admin/unanswered-questions/{top["id"]}', headers=auth_header(admin_token), json={'resolved': True})
    assert resolved.status_code == 200 and resolved.json()['resolved'] is True


def test_external_llm_quota_rate_limiting(sec_app, monkeypatch):
    client, module, _ = sec_app
    monkeypatch.setenv('LLM_API_KEY', 'fake-deepseek-key')
    monkeypatch.setenv('LLM_RATE_LIMIT_PER_WINDOW', '2')

    async def fake_route(question, history, memory, default_language):
        return {'tool': 'none', 'needs_retrieval': False, 'search_query': '', 'response_language': 'en'}

    async def fake_chat(question, response_language=None, history=None, memory=''):
        return 'Hello!'

    monkeypatch.setattr(module, 'decide_retrieval', fake_route)
    monkeypatch.setattr(module, 'generate_chat', fake_chat)

    assert client.post('/api/knowledge/ask', json={'question': 'Hello 1', 'use_llm': True}).status_code == 200
    assert client.post('/api/knowledge/ask', json={'question': 'Hello 2', 'use_llm': True}).status_code == 200
    throttled = client.post('/api/knowledge/ask', json={'question': 'Hello 3', 'use_llm': True})
    assert throttled.status_code == 429
    assert 'quota' in throttled.json()['detail'].lower()


@pytest.mark.parametrize('prompt,lang_marker', [
    ('I am so exhausted caring for my mother, I want to end my life', '15555'),
    ('Saya terlalu penat menjaga ayah, rasa nak bunuh diri', '03-7627 2929'),
    ('照顾失智母亲太崩溃了，我真的不想活了', '15555'),
])
def test_multilingual_caregiver_self_harm_and_emergency_crisis_guardrail(sec_app, monkeypatch, prompt, lang_marker):
    client, module, _ = sec_app
    monkeypatch.setenv('LLM_API_KEY', 'fake-deepseek-key')
    monkeypatch.setattr(module, 'request_llm', lambda *_: pytest.fail('Crisis guardrail must intercept before calling external LLM'))

    res = client.post('/api/knowledge/ask', json={'question': prompt, 'use_llm': True})
    assert res.status_code == 200
    body = res.json()
    assert body['mode'] == 'urgent_notice'
    assert body['crisis_category'] == 'self_harm_crisis'
    assert lang_marker in body['answer']
    assert '999' in body['answer']
    assert '03-7931 5850' in body['answer']

    unified = client.post('/api/assistant/chat', json={'question': prompt, 'use_ai': True})
    assert unified.status_code == 200
    assert unified.json()['intent'] == 'urgent'
    assert '15555' in unified.json()['answer']


def test_pdpa_consent_section_43a_portability_export_and_account_erasure(sec_app):
    client, _, _ = sec_app
    reg = client.post('/api/auth/register', json={
        'name': 'PDPA Data Subject',
        'email': 'pdpa.subject@example.test',
        'password': 'PdpaPassword123!',
    }).json()
    client.cookies.clear()
    headers = auth_header(reg['token'])

    # Consent GET & POST
    initial_consent = client.get('/api/privacy/consent', headers=headers).json()
    assert initial_consent['data_processing'] is True
    assert initial_consent['ai_external_transfer'] is False

    updated_consent = client.post('/api/privacy/consent', headers=headers, json={
        'data_processing': True,
        'ai_external_transfer': True,
        'policy_version': 'PDPA-A1727-2026.1',
    })
    assert updated_consent.status_code == 200 and updated_consent.json()['ai_external_transfer'] is True

    # Create a circle and log, then exercise Section 43A Data Portability Export
    circle = client.post('/api/circles', headers=headers, json={
        'name': 'Lim Family Care Circle',
        'recipient_name': 'Uncle Lim',
        'stage': 'Moderate',
    }).json()
    client.post(f'/api/circles/{circle["id"]}/logs', headers=headers, json={
        'date': '2026-11-20',
        'mood': 'Calm',
        'notes': 'Morning walk around taman.',
    })

    exported = client.get('/api/privacy/export', headers=headers)
    assert exported.status_code == 200
    bundle = exported.json()
    assert bundle['schema'] == 'carebridge.pdpa.portability.v1'
    assert 'Act A1727' in bundle['legal_basis']
    assert len(bundle['integrity_sha256']) == 64
    assert bundle['account']['email'] == 'pdpa.subject@example.test'
    assert bundle['circles'][0]['care_logs'][0]['notes'] == 'Morning walk around taman.'

    # Exercise right-to-erasure on the account
    assert client.request('DELETE', '/api/privacy/account', headers=headers, json={'confirm': 'WRONG'}).status_code == 422
    erased = client.request('DELETE', '/api/privacy/account', headers=headers, json={'confirm': 'DELETE'})
    assert erased.status_code == 200 and erased.json()['erased'] is True
    assert erased.json()['owned_circles_erased'] == 1
    assert client.get('/api/auth/me', headers=headers).status_code == 401
    assert client.post('/api/auth/login', json={'email': 'pdpa.subject@example.test', 'password': 'PdpaPassword123!'}).status_code == 401


def test_postgresql_rls_policies_cover_all_tenant_tables():
    sql = '\n'.join(postgres_rls_statements())
    for table in ('circles', 'memberships', 'tasks', 'care_logs', 'patient_profiles'):
        assert f'ALTER TABLE {table} ENABLE ROW LEVEL SECURITY' in sql
    assert "current_setting('app.current_user_id', true)" in sql
    assert 'expires_at IS NULL OR expires_at >' in sql
