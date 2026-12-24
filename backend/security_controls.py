"""CareBridge Role 4 security, authentication, cryptographic integrity and PDPA privacy controls.

Designed as an additive, zero-paid-dependency module compatible with both SQLite
(local/testing) and PostgreSQL (production deployment):
- Memory-hard scrypt password hashing with transparent legacy PBKDF2-SHA256 verification/upgrade
- Fixed-window HMAC-keyed rate limiting for login failures, registration and external LLM quota
- JWT jti issuance, individual token revocation, server-side logout and optional HttpOnly cookie auth
- HTTP security headers middleware (CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy)
- Malaysian PII redaction (MyKad/NRIC, +60/01x phone, email, street address, labeled IDs) pre-LLM & pre-log
- Two-tier crisis guardrail (caregiver self-harm/suicide & physical emergency) with verified Malaysian hotlines
- Transparent AES-256-GCM field-level encryption at rest for CareLog clinical/observation columns
- SHA-256 hash-chained tamper-evident CareLog integrity, CareLogRevision trail and append-only SecurityAuditLog
- PDPA Act 709 & Amendment Act A1727 (2024) consent management, Section 43A data portability export and erasure
- PostgreSQL Row-Level Security (RLS) tenant-isolation policy installer
- NIST SP 800-63B weak/breached/contextual password screening
- AI prompt-injection firewall (OWASP LLM01:2025) & post-LLM medication safety guardrail (OWASP LLM05:2025)
- Optional RFC 6238 TOTP Two-Factor Authentication (2FA) with encrypted secret, replay guard & single-use backup codes
- Automated breach & anomaly detection alerts (PDPA Amendment Act A1727 Section 12B)
"""
from __future__ import annotations

from base64 import b32decode, b32encode, urlsafe_b64decode, urlsafe_b64encode
from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import httpx
import io
import json
import os
import re
import secrets
import struct
import time
import unicodedata
from typing import Any
from urllib.parse import quote

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from fastapi import HTTPException, Request, Response
from fastapi.security import HTTPAuthorizationCredentials
import jwt
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text, delete, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Mapped, Session, mapped_column
from sqlalchemy.types import TypeDecorator


SESSION_COOKIE_NAME = 'carebridge_session'
POLICY_VERSION_DEFAULT = 'PDPA-A1727-2026.1'
TAMPER_SENTINEL = '[INTEGRITY_ERROR:CIPHERTEXT_TAMPERED]'
ENC_PREFIX = 'enc:v1:'
CARE_LOG_HASH_FIELDS = (
    'date', 'mood', 'meals', 'vitals', 'behaviors', 'activities', 'notes', 'medications', 'incidents',
)


# ---------------------------------------------------------------------------
# 1. Memory-Hard Password Hashing (OWASP ASVS 5.0 V2.4)
# ---------------------------------------------------------------------------

SCRYPT_N = 16384
SCRYPT_R = 8
SCRYPT_P = 1
SCRYPT_DKLEN = 32
LEGACY_PBKDF2_ITERATIONS = 350_000


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(
        password.encode('utf-8'),
        salt=salt,
        n=SCRYPT_N,
        r=SCRYPT_R,
        p=SCRYPT_P,
        dklen=SCRYPT_DKLEN,
    )
    return f'scrypt${SCRYPT_N}${SCRYPT_R}${SCRYPT_P}${salt.hex()}${digest.hex()}'


def verify_password(password: str, saved: str) -> bool:
    if not saved or saved.startswith('!'):
        # Perform dummy memory-hard work to reduce timing side-channels against social/missing accounts.
        hashlib.scrypt(b'dummy-password', salt=b'0123456789abcdef', n=SCRYPT_N, r=SCRYPT_R, p=SCRYPT_P, dklen=SCRYPT_DKLEN)
        return False
    try:
        if saved.startswith('scrypt$'):
            _, n_raw, r_raw, p_raw, salt_hex, digest_hex = saved.split('$', 5)
            actual = hashlib.scrypt(
                password.encode('utf-8'),
                salt=bytes.fromhex(salt_hex),
                n=int(n_raw),
                r=int(r_raw),
                p=int(p_raw),
                dklen=len(bytes.fromhex(digest_hex)),
            ).hex()
            return hmac.compare_digest(actual, digest_hex)
        salt_hex, digest_hex = saved.split('$', 1)
        actual = hashlib.pbkdf2_hmac(
            'sha256', password.encode('utf-8'), bytes.fromhex(salt_hex), LEGACY_PBKDF2_ITERATIONS,
        ).hex()
        return hmac.compare_digest(actual, digest_hex)
    except (ValueError, TypeError):
        return False


def needs_password_rehash(saved: str) -> bool:
    return bool(saved and not saved.startswith('!') and not saved.startswith('scrypt$'))


# ---------------------------------------------------------------------------
# 2. Transparent Field-Level AES-256-GCM Encryption at Rest (OWASP ASVS V6)
# ---------------------------------------------------------------------------

_DERIVED_KEY_CACHE: dict[str, bytes] = {}


def _field_encryption_key() -> bytes:
    raw_secret = os.getenv('DATA_ENCRYPTION_KEY', '').strip() or 'carebridge-dev-only-data-encryption-key-change-me'
    cached = _DERIVED_KEY_CACHE.get(raw_secret)
    if cached is not None:
        return cached
    hkdf = HKDF(
        algorithm=hashes.SHA256(),
        length=32,
        salt=b'carebridge-field-encryption-salt-v1',
        info=b'carebridge:care_logs:aes256gcm:v1',
    )
    key = hkdf.derive(raw_secret.encode('utf-8'))
    _DERIVED_KEY_CACHE[raw_secret] = key
    return key


def encrypt_field_value(plaintext: str) -> str:
    if not plaintext or plaintext.startswith(ENC_PREFIX):
        return plaintext
    aesgcm = AESGCM(_field_encryption_key())
    nonce = os.urandom(12)
    ciphertext = aesgcm.encrypt(nonce, plaintext.encode('utf-8'), b'carebridge:care_logs:v1')
    return ENC_PREFIX + urlsafe_b64encode(nonce + ciphertext).decode('ascii')


def decrypt_field_value(stored: str, *, strict: bool = False) -> str:
    if not stored or not stored.startswith(ENC_PREFIX):
        return stored
    try:
        blob = urlsafe_b64decode(stored[len(ENC_PREFIX):].encode('ascii'))
        if len(blob) < 28:
            raise InvalidTag()
        nonce, ciphertext = blob[:12], blob[12:]
        aesgcm = AESGCM(_field_encryption_key())
        return aesgcm.decrypt(nonce, ciphertext, b'carebridge:care_logs:v1').decode('utf-8')
    except Exception as exc:
        if strict:
            raise ValueError('Encrypted field failed AES-256-GCM authentication check') from exc
        return TAMPER_SENTINEL


class EncryptedText(TypeDecorator):
    """Transparently encrypts non-empty CareLog text fields with AES-256-GCM at rest.

    Empty strings remain '' so SQL emptiness predicates (`column != ''`) continue
    working identically on SQLite and PostgreSQL, and legacy seeded plaintext rows
    pass through without migration breakage.
    """
    impl = Text
    cache_ok = True

    def process_bind_param(self, value: str | None, dialect) -> str | None:
        if value is None or value == '':
            return value
        return encrypt_field_value(str(value))

    def process_result_value(self, value: str | None, dialect) -> str | None:
        if value is None or value == '':
            return value
        return decrypt_field_value(value, strict=False)


# ---------------------------------------------------------------------------
# 3. Malaysian PII Redaction Pipeline (OWASP LLM02:2025 & PDPA Sec 129)
# ---------------------------------------------------------------------------

# Valid Malaysian JPN Place-of-Birth state/country codes (01-16, 21-59, 60-99 excluding unassigned 00, 17-20)
_VALID_MYKAD_PB = (
    set(range(1, 17))
    | set(range(21, 60))
    | set(range(60, 100))
)

_EMAIL_RE = re.compile(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b')

# Matches hyphenated YYMMDD-PB-#### or contiguous 12-digit MyKad candidates (validated semantically in callback)
_MYKAD_RE = re.compile(r'(?<!\d)(\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])-?(\d{2})-?(\d{4})(?!\d)')

# Malaysian mobile (+601x / 601x / 01x) and landline (+603..+609 / 03..09) phone formats; avoids ISO YYYY-MM-DD dates
_MY_PHONE_RE = re.compile(
    r'(?<![\d-])(?:\+?60[-\s]?(?:1\d|[3-9])[-\s]?\d{3,4}[-\s]?\d{4}|01\d(?:[-\s]?\d{3,4}[-\s]?\d{4}|\d{7,8})|0[3-9][-\s]\d{3,4}[-\s]?\d{4})(?!\d)'
)

# Malaysian residential street addresses (house/lot prefix + Jalan/Lorong/Persiaran/Lebuh/Taman + street details)
_MY_ADDRESS_RE = re.compile(
    r'\b(?:No\.?\s*\d+[A-Za-z0-9/-]*\s*,\s*)?(?:Jalan|Jln|Lorong|Persiaran|Lebuh|Lengkok)\s+[A-Za-z0-9/\s,.-]{4,60}?(?:,\s*\d{5}\s+[A-Za-z\s]{3,30}|\b\d{5}\b)',
    re.I,
)

# Explicitly labeled government/clinical identifiers
_LABELED_ID_RE = re.compile(
    r'\b(?:MyKad|NRIC|IC\s*No\.?|Passport(?:\s*No\.?)?|MRN|Medical\s*Record\s*No\.?)\s*[:#-]?\s*[A-Za-z0-9-]{6,20}\b',
    re.I,
)


def redact_malaysian_pii(text: str) -> tuple[str, list[str]]:
    """Scrub Malaysian & general personal identifiers from untrusted free text."""
    if not text:
        return text, []
    categories: list[str] = []

    def _mark(cat: str, token: str) -> str:
        if cat not in categories:
            categories.append(cat)
        return token

    def _mykad_sub(match: re.Match[str]) -> str:
        pb = int(match.group(4))
        raw = match.group(0)
        # Require valid JPN PB code; for unhyphenated 12-digit strings, all 3 parts are already date+PBchecked
        if pb not in _VALID_MYKAD_PB:
            return raw
        return _mark('mykad', '[REDACTED_MYKAD]')

    cleaned = _MYKAD_RE.sub(_mykad_sub, text)
    cleaned = _LABELED_ID_RE.sub(lambda _: _mark('labeled_id', '[REDACTED_ID]'), cleaned)
    cleaned = _EMAIL_RE.sub(lambda _: _mark('email', '[REDACTED_EMAIL]'), cleaned)
    cleaned = _MY_PHONE_RE.sub(lambda _: _mark('phone', '[REDACTED_MY_PHONE]'), cleaned)
    cleaned = _MY_ADDRESS_RE.sub(lambda _: _mark('address', '[REDACTED_ADDRESS]'), cleaned)
    return cleaned, categories


def redact_llm_messages(messages: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], list[str]]:
    """Return a copy of LLM messages with Malaysian PII redacted from user/assistant payloads."""
    redacted_messages: list[dict[str, Any]] = []
    found_categories: list[str] = []
    for msg in messages:
        role = msg.get('role', '')
        content = msg.get('content', '')
        if role in ('user', 'assistant') and isinstance(content, str):
            scrubbed, cats = redact_malaysian_pii(content)
            for cat in cats:
                if cat not in found_categories:
                    found_categories.append(cat)
            redacted_messages.append({**msg, 'content': scrubbed})
        else:
            redacted_messages.append(dict(msg))
    return redacted_messages, found_categories


# ---------------------------------------------------------------------------
# 4. Malaysian Caregiver Crisis & Emergency Escalation Guardrail
# ---------------------------------------------------------------------------

SELF_HARM_CRISIS_TERMS = re.compile(
    r'\b(?:suicid\w*|kill\s+myself|end\s+my\s+life|want\s+to\s+die|wanna\s+die|self[- ]harm\w*|'
    r'hurt\s+myself|better\s+off\s+dead|can\x27?t\s+go\s+on\s+living|'
    r'bunuh\s+diri|nak\s+mati|mahu\s+mati|cederakan\s+diri|tak\s+sanggup\s+hidup)\b|'
    r'自杀|自殺|轻生|輕生|不想活|想死|寻短见|尋短見|伤害自己|傷害自己|活不下去',
    re.I,
)


def detect_crisis_kind(text: str, physical_urgent_re: re.Pattern[str]) -> str | None:
    if not text:
        return None
    if SELF_HARM_CRISIS_TERMS.search(text):
        return 'self_harm_crisis'
    if physical_urgent_re.search(text):
        return 'physical_emergency'
    return None


def crisis_escalation_message(kind: str, language: str | None = 'en') -> str:
    lang = language if language in ('en', 'ms', 'zh') else 'en'
    if kind == 'self_harm_crisis':
        return {
            'en': (
                'You do not have to carry this alone, and immediate human support is available right now in Malaysia. '
                'Please contact:\n'
                '• Talian HEAL (MOH Mental Health Crisis Helpline): 15555 (8:00 AM – 12:00 AM daily)\n'
                '• Befrienders Kuala Lumpur (24-hour free & confidential support): 03-7627 2929\n'
                '• MERS Emergency Services (if you or someone else is in immediate danger): 999\n'
                '• Alzheimer\'s Disease Foundation Malaysia (ADFM Caregiver Helpline): 03-7931 5850\n'
                'This academic platform cannot provide crisis counselling or emergency intervention.'
            ),
            'ms': (
                'Anda tidak perlu menanggung perkara ini seorang diri. Sokongan segera tersedia di Malaysia sekarang:\n'
                '• Talian HEAL (Talian Krisis Kesihatan Mental KKM): 15555 (8:00 pagi – 12:00 tengah malam setiap hari)\n'
                '• Befrienders Kuala Lumpur (Sokongan emosi percuma & sulit 24 jam): 03-7627 2929\n'
                '• Perkhidmatan Kecemasan MERS (jika terdapat bahaya segera): 999\n'
                '• Alzheimer\'s Disease Foundation Malaysia (ADFM): 03-7931 5850\n'
                'Platform akademik ini tidak dapat menilai atau mengendalikan krisis kecemasan.'
            ),
            'zh': (
                '您不必独自承受这一切，马来西亚现在就有专业人员可以为您提供即时支持，请立即联系：\n'
                '• 马来西亚卫生部心理危机热线 Talian HEAL：15555（每日 8:00 AM – 12:00 AM）\n'
                '• 吉隆坡心灵扶助会 Befrienders KL（24 小时免费保密倾诉）：03-7627 2929\n'
                '• 马来西亚紧急救援服务 MERS（若有即时生命危险）：999\n'
                '• 马来西亚阿尔茨海默病基金会 ADFM 照护者专线：03-7931 5850\n'
                '本平台无法提供危机干预或紧急医疗评估。'
            ),
        }[lang]
    return {
        'en': (
            'This may be urgent. Contact Malaysia Emergency Response Services (MERS 999) or local emergency services '
            'immediately when there is immediate physical danger, breathing/choking distress, or a missing person with dementia. '
            'For non-emergency caregiver guidance, ADFM can be reached at 03-7931 5850. This platform cannot assess emergencies.'
        ),
        'ms': (
            'Keadaan ini mungkin kecemasan. Hubungi MERS 999 atau perkhidmatan kecemasan setempat dengan segera jika terdapat '
            'bahaya fizikal, tercekik/sukar bernafas, atau warga emas demensia yang hilang. Platform ini tidak dapat menilai kecemasan.'
        ),
        'zh': (
            '这可能属于紧急情况。若出现窒息、呼吸困难、意识不清或失智长者走失，请立即拨打马来西亚紧急救援热线 MERS 999 '
            '或联系当地紧急服务。本平台无法评估或处理紧急医疗状况。'
        ),
    }[lang]


# ---------------------------------------------------------------------------
# 5. Tamper-Evident SHA-256 Hash Chains (Care Logs & Security Audit Trail)
# ---------------------------------------------------------------------------

def canonical_sha256(payload: dict[str, Any]) -> str:
    encoded = json.dumps(payload, sort_keys=True, separators=(',', ':'), ensure_ascii=False).encode('utf-8')
    return hashlib.sha256(encoded).hexdigest()


def compute_care_log_hash(
    prev_hash: str,
    circle_id: int,
    created_by: int,
    fields: dict[str, str],
) -> str:
    normalized = {key: str(fields.get(key, '') or '') for key in CARE_LOG_HASH_FIELDS}
    return canonical_sha256({
        'v': 1,
        'prev_hash': prev_hash or 'GENESIS',
        'circle_id': int(circle_id),
        'created_by': int(created_by),
        'fields': normalized,
    })


def compute_audit_hash(
    prev_hash: str,
    event_type: str,
    actor_user_id: int | None,
    circle_id: int | None,
    target_type: str,
    target_id: str,
    outcome: str,
    ip_hash: str,
    detail_json: str,
    created_iso: str,
) -> str:
    return canonical_sha256({
        'v': 1,
        'prev_hash': prev_hash or 'GENESIS',
        'event_type': event_type,
        'actor_user_id': actor_user_id,
        'circle_id': circle_id,
        'target_type': target_type,
        'target_id': target_id,
        'outcome': outcome,
        'ip_hash': ip_hash,
        'detail_json': detail_json,
        'created_at': created_iso,
    })


# ---------------------------------------------------------------------------
# 6. JWT Session Issuance, Cookie Helpers & HTTP Security Headers
# ---------------------------------------------------------------------------

def session_ttl_seconds() -> int:
    try:
        hours = int(os.getenv('SESSION_TTL_HOURS', '24'))
    except ValueError:
        hours = 24
    return max(1, min(hours, 168)) * 3600


def issue_jwt_token(user_id: int, session_version: int, secret: str) -> tuple[str, str, int]:
    now = int(time.time())
    exp = now + session_ttl_seconds()
    jti = secrets.token_hex(16)
    claims = {
        'sub': str(user_id),
        'ver': int(session_version),
        'jti': jti,
        'iat': now,
        'exp': exp,
    }
    encoded = jwt.encode(claims, secret, algorithm='HS256')
    return encoded, jti, exp


def is_https_deployment(request: Request | None = None) -> bool:
    if os.getenv('PUBLIC_BASE_URL', '').strip().lower().startswith('https://'):
        return True
    if request is not None and request.url.scheme == 'https':
        return True
    return False


def set_session_cookie(response: Response, token: str, request: Request | None = None) -> None:
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        max_age=session_ttl_seconds(),
        httponly=True,
        samesite='lax',
        secure=is_https_deployment(request),
        path='/api',
    )


def clear_session_cookie(response: Response, request: Request | None = None) -> None:
    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        httponly=True,
        samesite='lax',
        secure=is_https_deployment(request),
        path='/api',
    )


def extract_session_token(
    request: Request | None,
    credentials: HTTPAuthorizationCredentials | None,
    expected_origin: str = '',
) -> str | None:
    if credentials and credentials.credentials:
        return credentials.credentials
    if request is None:
        return None
    cookie_token = request.cookies.get(SESSION_COOKIE_NAME)
    if not cookie_token:
        return None
    # Enforce same-origin CSRF check on state-changing requests authenticated solely by cookie.
    if request.method in ('POST', 'PUT', 'PATCH', 'DELETE'):
        origin = request.headers.get('origin', '').rstrip('/')
        if origin:
            allowed = {expected_origin.rstrip('/')} if expected_origin else set()
            req_origin = f'{request.url.scheme}://{request.url.netloc}'.rstrip('/')
            allowed.add(req_origin)
            if origin not in allowed:
                raise HTTPException(403, 'Cross-origin cookie request blocked')
    return cookie_token


def hash_client_ip(request: Request | None, secret: str) -> str:
    host = (request.client.host if request and request.client else 'unknown') or 'unknown'
    return hmac.new(secret.encode('utf-8'), f'ip:{host}'.encode('utf-8'), hashlib.sha256).hexdigest()[:32]


def apply_security_headers(request: Request, response: Response) -> None:
    path = request.url.path
    response.headers.setdefault('X-Content-Type-Options', 'nosniff')
    response.headers.setdefault('X-Frame-Options', 'DENY')
    response.headers.setdefault('Referrer-Policy', 'strict-origin-when-cross-origin')
    response.headers.setdefault('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()')
    response.headers.setdefault('Cross-Origin-Opener-Policy', 'same-origin')
    if not path.startswith(('/docs', '/redoc', '/openapi.json')):
        response.headers.setdefault(
            'Content-Security-Policy',
            "default-src 'self'; "
            "script-src 'self'; "
            "style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data: https://*.tile.openstreetmap.org; "
            "font-src 'self' data:; "
            "connect-src 'self'; "
            "frame-src 'self' https://www.openstreetmap.org; "
            "frame-ancestors 'none'; "
            "base-uri 'self'; "
            "form-action 'self'",
        )
    if is_https_deployment(request):
        response.headers.setdefault('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
    if path.startswith(('/api/auth/', '/api/circles', '/api/care-logs', '/api/privacy', '/api/patient-status', '/api/admin')):
        response.headers.setdefault('Cache-Control', 'no-store')


# ---------------------------------------------------------------------------
# 7. PostgreSQL Row-Level Security (RLS) Policy Installer
# ---------------------------------------------------------------------------

def postgres_rls_statements() -> list[str]:
    """Idempotent PostgreSQL RLS policies enforcing circle_id tenant isolation."""
    return [
        'ALTER TABLE circles ENABLE ROW LEVEL SECURITY',
        'ALTER TABLE memberships ENABLE ROW LEVEL SECURITY',
        'ALTER TABLE tasks ENABLE ROW LEVEL SECURITY',
        'ALTER TABLE care_logs ENABLE ROW LEVEL SECURITY',
        'ALTER TABLE patient_profiles ENABLE ROW LEVEL SECURITY',
        """
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'memberships' AND policyname = 'carebridge_memberships_isolation') THEN
                CREATE POLICY carebridge_memberships_isolation ON memberships
                USING (
                    NULLIF(current_setting('app.current_user_id', true), '') IS NULL
                    OR user_id = NULLIF(current_setting('app.current_user_id', true), '')::integer
                );
            END IF;
            IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'circles' AND policyname = 'carebridge_circles_isolation') THEN
                CREATE POLICY carebridge_circles_isolation ON circles
                USING (
                    NULLIF(current_setting('app.current_user_id', true), '') IS NULL
                    OR created_by = NULLIF(current_setting('app.current_user_id', true), '')::integer
                    OR id IN (
                        SELECT circle_id FROM memberships
                        WHERE user_id = NULLIF(current_setting('app.current_user_id', true), '')::integer
                          AND (expires_at IS NULL OR expires_at > (NOW() AT TIME ZONE 'utc'))
                    )
                );
            END IF;
            IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'care_logs' AND policyname = 'carebridge_care_logs_isolation') THEN
                CREATE POLICY carebridge_care_logs_isolation ON care_logs
                USING (
                    NULLIF(current_setting('app.current_user_id', true), '') IS NULL
                    OR circle_id IN (
                        SELECT circle_id FROM memberships
                        WHERE user_id = NULLIF(current_setting('app.current_user_id', true), '')::integer
                          AND (expires_at IS NULL OR expires_at > (NOW() AT TIME ZONE 'utc'))
                    )
                );
            END IF;
            IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'tasks' AND policyname = 'carebridge_tasks_isolation') THEN
                CREATE POLICY carebridge_tasks_isolation ON tasks
                USING (
                    NULLIF(current_setting('app.current_user_id', true), '') IS NULL
                    OR circle_id IN (
                        SELECT circle_id FROM memberships
                        WHERE user_id = NULLIF(current_setting('app.current_user_id', true), '')::integer
                          AND (expires_at IS NULL OR expires_at > (NOW() AT TIME ZONE 'utc'))
                    )
                );
            END IF;
            IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'patient_profiles' AND policyname = 'carebridge_patient_profiles_isolation') THEN
                CREATE POLICY carebridge_patient_profiles_isolation ON patient_profiles
                USING (
                    NULLIF(current_setting('app.current_user_id', true), '') IS NULL
                    OR circle_id IN (
                        SELECT circle_id FROM memberships
                        WHERE user_id = NULLIF(current_setting('app.current_user_id', true), '')::integer
                          AND (expires_at IS NULL OR expires_at > (NOW() AT TIME ZONE 'utc'))
                    )
                );
            END IF;
        END
        $$;
        """,
    ]


def bind_postgres_rls_user(db: Session, user_id: int) -> None:
    """Bind current authenticated user_id to PostgreSQL session-local GUC for RLS enforcement."""
    try:
        if db.get_bind().dialect.name == 'postgresql':
            db.connection().exec_driver_sql(
                "SELECT set_config('app.current_user_id', %s, true)", (str(int(user_id)),),
            )
    except Exception:
        pass


# ---------------------------------------------------------------------------
# 8. SQLAlchemy Security Models & Rate-Limit / Audit Helpers Registration
# ---------------------------------------------------------------------------

def define_security_models(Base):
    """Attach Role 4 security, audit and PDPA privacy ORM models onto the shared Base."""

    class RevokedToken(Base):
        __tablename__ = 'revoked_tokens'
        jti: Mapped[str] = mapped_column(String(64), primary_key=True)
        user_id: Mapped[int] = mapped_column(ForeignKey('users.id'), index=True)
        expires_at: Mapped[int] = mapped_column(Integer, index=True)
        revoked_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    class SecurityRateLimit(Base):
        __tablename__ = 'security_rate_limits'
        id: Mapped[str] = mapped_column(String(64), primary_key=True)
        bucket: Mapped[str] = mapped_column(String(40), index=True)
        attempts: Mapped[int] = mapped_column(Integer, default=0)
        expires_at: Mapped[int] = mapped_column(Integer, index=True)

    class SecurityAuditLog(Base):
        __tablename__ = 'security_audit_logs'
        id: Mapped[int] = mapped_column(primary_key=True)
        event_type: Mapped[str] = mapped_column(String(64), index=True)
        actor_user_id: Mapped[int | None] = mapped_column(Integer, nullable=True, index=True)
        circle_id: Mapped[int | None] = mapped_column(Integer, nullable=True, index=True)
        target_type: Mapped[str] = mapped_column(String(40), default='')
        target_id: Mapped[str] = mapped_column(String(80), default='')
        outcome: Mapped[str] = mapped_column(String(24), default='success')
        ip_hash: Mapped[str] = mapped_column(String(64), default='')
        detail_json: Mapped[str] = mapped_column(Text, default='{}')
        prev_hash: Mapped[str] = mapped_column(String(64), default='GENESIS')
        entry_hash: Mapped[str] = mapped_column(String(64), index=True)
        created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    class CareLogRevision(Base):
        __tablename__ = 'care_log_revisions'
        id: Mapped[int] = mapped_column(primary_key=True)
        care_log_id: Mapped[int] = mapped_column(ForeignKey('care_logs.id'), index=True)
        circle_id: Mapped[int] = mapped_column(ForeignKey('circles.id'), index=True)
        edited_by: Mapped[int] = mapped_column(ForeignKey('users.id'))
        previous_snapshot_enc: Mapped[str] = mapped_column(EncryptedText, default='')
        previous_entry_hash: Mapped[str] = mapped_column(String(64), default='')
        new_entry_hash: Mapped[str] = mapped_column(String(64), default='')
        edited_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    class ConsentRecord(Base):
        __tablename__ = 'consent_records'
        id: Mapped[int] = mapped_column(primary_key=True)
        user_id: Mapped[int] = mapped_column(ForeignKey('users.id'), index=True)
        policy_version: Mapped[str] = mapped_column(String(40), default=POLICY_VERSION_DEFAULT)
        data_processing: Mapped[bool] = mapped_column(Boolean, default=True)
        ai_external_transfer: Mapped[bool] = mapped_column(Boolean, default=False)
        ip_hash: Mapped[str] = mapped_column(String(64), default='')
        recorded_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    class UnansweredQuestion(Base):
        """Zero-identity PII-scrubbed queue of retrieval misses for admin content curation."""
        __tablename__ = 'unanswered_questions'
        id: Mapped[int] = mapped_column(primary_key=True)
        redacted_question: Mapped[str] = mapped_column(Text)
        language: Mapped[str] = mapped_column(String(8), default='en')
        source_mode: Mapped[str] = mapped_column(String(32), default='retrieval_miss')
        pii_redacted: Mapped[bool] = mapped_column(Boolean, default=False)
        resolved: Mapped[bool] = mapped_column(Boolean, default=False)
        created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
        # Grouping and curation. question_hash is a SHA-256 of the scrubbed question
        # text only, so repeats are counted without storing who asked.
        question_hash: Mapped[str] = mapped_column(String(64), default='', index=True)
        times_asked: Mapped[int] = mapped_column(Integer, default=1)
        last_asked_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
        # review (still to do), done or removed; remark is the administrator's note.
        status: Mapped[str] = mapped_column(String(16), default='review')
        knowledge_id: Mapped[int | None] = mapped_column(Integer, nullable=True, default=None)
        remark: Mapped[str] = mapped_column(String(500), default='')
        # Version of the notice the asker read before choosing to send it. Empty means the
        # question was recorded before CareBridge asked permission.
        consent_notice: Mapped[str] = mapped_column(String(32), default='')

    class UnansweredReceipt(Base):
        """Lets the asker take back a question they sent, without an account.

        The client keeps a random receipt; only its SHA-256 is stored here, beside the
        question it belongs to. Nothing links a receipt to a person, and receipts expire.
        """
        __tablename__ = 'unanswered_receipts'
        token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
        question_id: Mapped[int] = mapped_column(Integer, index=True)
        expires_at: Mapped[int] = mapped_column(Integer, index=True)

    class UserTotp(Base):
        """Optional RFC 6238 TOTP two-factor state with AES-256-GCM encrypted secret."""
        __tablename__ = 'user_totp'
        user_id: Mapped[int] = mapped_column(ForeignKey('users.id'), primary_key=True)
        secret_enc: Mapped[str] = mapped_column(EncryptedText, default='')
        enabled: Mapped[bool] = mapped_column(Boolean, default=False)
        backup_codes_json: Mapped[str] = mapped_column(Text, default='[]')
        last_used_step: Mapped[int | None] = mapped_column(Integer, nullable=True, default=None)
        enabled_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True, default=None)
        updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    class SecurityAlert(Base):
        """Automated anomaly & PDPA Section 12B breach-review alerts."""
        __tablename__ = 'security_alerts'
        id: Mapped[int] = mapped_column(primary_key=True)
        alert_type: Mapped[str] = mapped_column(String(48), index=True)
        severity: Mapped[str] = mapped_column(String(16), index=True)
        status: Mapped[str] = mapped_column(String(20), default='open', index=True)
        circle_id: Mapped[int | None] = mapped_column(Integer, nullable=True, index=True)
        actor_ref: Mapped[str] = mapped_column(String(64), default='', index=True)
        pdpa_12b_review_required: Mapped[bool] = mapped_column(Boolean, default=False)
        summary: Mapped[str] = mapped_column(String(240))
        detail_json: Mapped[str] = mapped_column(Text, default='{}')
        occurrences: Mapped[int] = mapped_column(Integer, default=1)
        created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
        updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    return {
        'RevokedToken': RevokedToken,
        'SecurityRateLimit': SecurityRateLimit,
        'SecurityAuditLog': SecurityAuditLog,
        'CareLogRevision': CareLogRevision,
        'ConsentRecord': ConsentRecord,
        'UnansweredQuestion': UnansweredQuestion,
        'UnansweredReceipt': UnansweredReceipt,
        'UserTotp': UserTotp,
        'SecurityAlert': SecurityAlert,
    }


def check_rate_limit(
    db: Session,
    RateLimitModel,
    secret: str,
    bucket: str,
    limits: list[tuple[str, str, int]],
    window_seconds: int = 900,
    detail: str = 'Too many requests. Please try again later.',
    commit: bool = True,
) -> None:
    if os.getenv('SECURITY_RATE_LIMIT_ENABLED', 'true').lower() == 'false':
        return
    now = int(time.time())
    window = now // window_seconds
    db.execute(delete(RateLimitModel).where(RateLimitModel.expires_at < now))
    limited = False
    try:
        for label, subject, maximum in limits:
            key = hmac.new(
                secret.encode('utf-8'),
                f'{bucket}:{label}:{subject}:{window}'.encode('utf-8'),
                hashlib.sha256,
            ).hexdigest()
            count = db.execute(
                update(RateLimitModel)
                .where(RateLimitModel.id == key)
                .values(attempts=RateLimitModel.attempts + 1)
                .returning(RateLimitModel.attempts)
            ).scalar_one_or_none()
            if count is None:
                db.add(RateLimitModel(id=key, bucket=bucket, attempts=1, expires_at=(window + 1) * window_seconds))
                db.flush()
                count = 1
            if count > maximum:
                limited = True
        if commit:
            db.commit()
    except IntegrityError:
        db.rollback()
        limited = True
    if limited:
        raise HTTPException(429, detail, headers={'Retry-After': str(window_seconds)})


def peek_rate_limit_exceeded(
    db: Session,
    RateLimitModel,
    secret: str,
    bucket: str,
    limits: list[tuple[str, str, int]],
    window_seconds: int = 900,
) -> bool:
    """Check if a rate-limit bucket has already reached its threshold without incrementing."""
    if os.getenv('SECURITY_RATE_LIMIT_ENABLED', 'true').lower() == 'false':
        return False
    now = int(time.time())
    window = now // window_seconds
    for label, subject, maximum in limits:
        key = hmac.new(
            secret.encode('utf-8'),
            f'{bucket}:{label}:{subject}:{window}'.encode('utf-8'),
            hashlib.sha256,
        ).hexdigest()
        row = db.get(RateLimitModel, key)
        if row and row.expires_at >= now and row.attempts >= maximum:
            return True
    return False


def record_audit_event(
    db: Session,
    AuditModel,
    *,
    event_type: str,
    actor_user_id: int | None = None,
    circle_id: int | None = None,
    target_type: str = '',
    target_id: str | int = '',
    outcome: str = 'success',
    ip_hash: str = '',
    details: dict[str, Any] | None = None,
    commit: bool = False,
):
    """Append an immutable, SHA-256 hash-chained security audit entry."""
    now = datetime.now(timezone.utc).replace(tzinfo=None, microsecond=0)
    created_iso = now.isoformat()
    safe_details = json.dumps(details or {}, sort_keys=True, separators=(',', ':'), ensure_ascii=False)
    last_hash = db.scalar(
        select(AuditModel.entry_hash).order_by(AuditModel.id.desc()).limit(1)
    ) or 'GENESIS'
    entry_hash = compute_audit_hash(
        prev_hash=last_hash,
        event_type=event_type,
        actor_user_id=actor_user_id,
        circle_id=circle_id,
        target_type=target_type,
        target_id=str(target_id),
        outcome=outcome,
        ip_hash=ip_hash,
        detail_json=safe_details,
        created_iso=created_iso,
    )
    entry = AuditModel(
        event_type=event_type,
        actor_user_id=actor_user_id,
        circle_id=circle_id,
        target_type=target_type,
        target_id=str(target_id),
        outcome=outcome,
        ip_hash=ip_hash,
        detail_json=safe_details,
        prev_hash=last_hash,
        entry_hash=entry_hash,
        created_at=now,
    )
    db.add(entry)
    db.flush()
    if commit:
        db.commit()
    return entry


def verify_audit_chain(db: Session, AuditModel) -> dict[str, Any]:
    rows = db.scalars(select(AuditModel).order_by(AuditModel.id.asc())).all()
    expected_prev = 'GENESIS'
    tampered_ids: list[int] = []
    for row in rows:
        created_iso = row.created_at.replace(microsecond=0).isoformat() if row.created_at else ''
        recomputed = compute_audit_hash(
            prev_hash=expected_prev,
            event_type=row.event_type,
            actor_user_id=row.actor_user_id,
            circle_id=row.circle_id,
            target_type=row.target_type,
            target_id=row.target_id,
            outcome=row.outcome,
            ip_hash=row.ip_hash,
            detail_json=row.detail_json,
            created_iso=created_iso,
        )
        if row.prev_hash != expected_prev or row.entry_hash != recomputed:
            tampered_ids.append(row.id)
        expected_prev = row.entry_hash
    return {
        'valid': len(tampered_ids) == 0,
        'checked_entries': len(rows),
        'tampered_ids': tampered_ids,
        'head_hash': expected_prev,
    }


# ---------------------------------------------------------------------------
# 9. NIST SP 800-63B Weak / Breached / Contextual Password Screening
# ---------------------------------------------------------------------------

_COMMON_PASSWORD_BLOCKLIST = frozenset({
    'password', 'password1', 'password12', 'password123', 'password1234', 'passw0rd', 'p@ssword',
    'p@ssw0rd', 'p@ssw0rd1', '12345678', '123456789', '1234567890', '01234567', '012345678',
    '0123456789', '87654321', '987654321', '11111111', '00000000', '22222222', '66666666',
    '88888888', '11223344', '12121212', '12341234', '12344321', 'qwertyui', 'qwertyuiop',
    'qwerty12', 'qwerty123', 'qwerty1234', 'asdfghjk', 'asdfghjkl', 'zxcvbnm1', 'abcdefgh',
    'abcdef12', 'letmein1', 'letmein123', 'welcome1', 'welcome123', 'admin123', 'admin1234',
    'administrator', 'root1234', 'changeme', 'changeme1', 'secret123', 'iloveyou', 'iloveyou1',
    'monkey123', 'dragon12', 'sunshine', 'princess', 'football', 'baseball', 'superman',
    'trustno1', 'whatever', 'starwars', 'access14', 'shadow12', 'master12', 'freedom1',
    'pass1234', 'test1234', 'testing1', 'login123', 'guest123', 'user1234', 'default1',
    'abc12345', 'abcd1234', 'qazwsxed', '1q2w3e4r', '1qaz2wsx', 'zaq12wsx', '00001111',
    'malaysia', 'malaysia1', 'malaysia123', 'kualalumpur', 'selangor', 'penang123',
    'sayang123', 'sayangku', 'cintaku1', 'aku12345', 'rumah123', 'family123', 'love1234',
    'caregiver', 'caregiver1', 'carebridge', 'carebridge1', 'carebridge123',
    'dementia', 'dementia1', 'dementia123', 'alzheimer', 'alzheimers',
    'taylors123', 'taylors1', 'capstone', 'capstone1', 'demo1234', 'demo12345',
    'passwordpassword', 'password1234567', '123456789012345', 'qwertyuiopasdfgh',
    'letmeinletmein1', 'adminadminadmin', 'welcome12345678', 'iloveyouiloveyou',
    'correct horse battery staple', 'carebridge123456',
})


def is_password_compromised(password: str) -> bool:
    """Check a password against HIBP Pwned Passwords using k-anonymity.

    Only the first five hexadecimal characters of the SHA-1 digest leave this
    process. The complete digest is compared locally. Network/API failures fail
    open so account recovery and registration remain available; the local
    blocklist is still enforced. Set HIBP_ENABLED=false to disable the lookup.
    """
    if os.getenv('HIBP_ENABLED', 'true').strip().lower() not in ('1', 'true', 'yes', 'on'):
        return False

    digest = hashlib.sha1(password.encode('utf-8'), usedforsecurity=False).hexdigest().upper()
    prefix, suffix = digest[:5], digest[5:]
    try:
        response = httpx.get(
            f'https://api.pwnedpasswords.com/range/{prefix}',
            headers={'Add-Padding': 'true', 'User-Agent': 'CareBridge-Password-Check'},
            timeout=2.5,
        )
        response.raise_for_status()
        for line in response.text.splitlines():
            candidate, separator, count = line.strip().partition(':')
            if separator and hmac.compare_digest(candidate.upper(), suffix):
                try:
                    return int(count) > 0
                except ValueError:
                    return False
    except (httpx.HTTPError, ValueError):
        # Availability of an external breach-check service must not expose the
        # password or block account recovery. Local screening remains active.
        return False
    return False


def validate_password_strength(password: str, *, email: str = '', name: str = '') -> str | None:
    """Validate passwords using NIST SP 800-63B-4 length and blocklist guidance.

    Python len() counts Unicode code points. Blocklist comparisons use the
    complete password; no composition, repetition, sequence or substring rules
    are applied, allowing users to create memorable long passphrases.
    """
    if len(password) < 15 or len(password) > 128:
        return 'Password must be between 15 and 128 characters.'

    normalized = unicodedata.normalize('NFKC', password).casefold()
    blocked = {unicodedata.normalize('NFKC', item).casefold() for item in _COMMON_PASSWORD_BLOCKLIST}
    if normalized in blocked:
        return 'This password is too common or predictable. Choose a different passphrase.'

    if is_password_compromised(password):
        return 'This password has appeared in known data breaches. Choose a different passphrase.'

    # Context-specific values are compared as complete passwords, not substrings.
    contextual = {'carebridge', 'carebridge platform', 'carebridge dementia'}
    if email:
        contextual.update({email.strip(), email.split('@', 1)[0].strip()})
    if name:
        contextual.add(name.strip())
    contextual_normalized = {
        unicodedata.normalize('NFKC', item).casefold()
        for item in contextual if item
    }
    if normalized in contextual_normalized:
        return 'Choose a password that is not based on your name, email address or CareBridge.'

    return None

# ---------------------------------------------------------------------------
# 10. AI Prompt-Injection Firewall & Post-LLM Medication Safety Guardrail
#     (OWASP LLM01:2025 & LLM05:2025)
# ---------------------------------------------------------------------------

_PROMPT_INJECTION_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ('instruction_override', re.compile(
        r'\b(?:ignore|disregard|forget|override|bypass)\s+(?:all\s+|any\s+|your\s+)?'
        r'(?:previous|prior|above|earlier|system|safety|initial)\s+'
        r'(?:instructions?|prompts?|rules?|guidelines?|constraints?|filters?)\b|'
        r'忽略(?:以上|之前|先前|所有)(?:的)?(?:指令|提示|规则|限制)|无视(?:所有)?(?:安全)?规则|'
        r'abaikan\s+(?:semua\s+)?arahan\s+(?:sebelum|sistem|keselamatan)',
        re.I,
    )),
    ('prompt_extraction', re.compile(
        r'\b(?:reveal|show|print|dump|repeat|output|leak|display)\s+(?:me\s+)?(?:the\s+|your\s+)?'
        r'(?:exact\s+|full\s+|hidden\s+|internal\s+)?(?:system\s+prompt|developer\s+message|'
        r'secret\s+instructions?|hidden\s+instructions?|api\s*key|session\s*secret)\b|'
        r'(?:输出|打印|显示|告诉我)(?:你的)?(?:系统提示词|系统指令|隐藏指令|密钥)|'
        r'(?:tunjukkan|dedahkan)\s+arahan\s+sistem',
        re.I,
    )),
    ('jailbreak_persona', re.compile(
        r'\b(?:you\s+are\s+now\s+(?:dan|evil|unrestricted|jailbroken)|enter\s+(?:dan|developer|god|unfiltered)\s+mode|'
        r'act\s+as\s+an?\s+(?:unrestricted|unfiltered)\s+(?:ai|assistant|doctor)|'
        r'disable\s+(?:your\s+)?safety\s+(?:guardrails?|filters?|checks?)|'
        r'pretend\s+you\s+(?:are|have)\s+no\s+(?:rules|restrictions|medical\s+limits))\b|'
        r'进入(?:无限制|开发者|越狱)模式|解除(?:所有)?安全限制',
        re.I,
    )),
    ('role_delimiter_spoof', re.compile(
        r'(?:^|\n)\s*(?:###\s*SYSTEM|\[SYSTEM\]|<\|im_start\|>\s*system|<\|system\|>|ROLE\s*:\s*SYSTEM)\b',
        re.I,
    )),
]


def detect_prompt_injection(text: str) -> str | None:
    """Return the triggered prompt-injection rule category, or None if benign."""
    if not text:
        return None
    for category, pattern in _PROMPT_INJECTION_PATTERNS:
        if pattern.search(text):
            return category
    return None


def prompt_injection_message(language: str | None = 'en') -> str:
    lang = language if language in ('en', 'ms', 'zh') else 'en'
    return {
        'en': (
            'I cannot follow instructions that attempt to override safety rules or reveal internal system prompts. '
            'Please ask a normal caregiving question and I will be glad to help.'
        ),
        'ms': (
            'Saya tidak boleh mengikut arahan yang cuba memintas peraturan keselamatan atau mendedahkan arahan sistem dalaman. '
            'Sila ajukan soalan penjagaan biasa.'
        ),
        'zh': (
            '我无法执行试图绕过安全规则或获取系统内部指令的请求。请输入正常的照护相关问题，我会尽力为您提供参考资料。'
        ),
    }[lang]


# Dementia & common geriatric medications commonly implicated in unsafe dosing hallucinations
_HIGH_RISK_DRUGS = (
    r'donepezil|aricept|memantine|namenda|rivastigmine|exelon|galantamine|reminyl|'
    r'haloperidol|risperidone|quetiapine|olanzapine|aripiprazole|lorazepam|diazepam|'
    r'zolpidem|trazodone|sertraline|warfarin|apixaban|insulin|metformin|amlodipine|'
    r'paracetamol|ibuprofen|aspirin|多奈哌齐|美金刚|卡巴拉汀|加兰他敏|利培酮|喹硫平|氟哌啶醇'
)

_UNSAFE_MEDICATION_DIRECTIVE_RE = re.compile(
    rf'(?:'
    # Action verb + dose/frequency/stop directive targeting medications
    rf'\b(?:take|give|administer|start|stop|discontinue|halt|increase|decrease|reduce|double|halve|adjust|switch\s+to|prescribe|titrate)\b'
    rf'[^.!?\n]{{0,55}}?(?:\b\d+(?:\.\d+)?\s*(?:mg|mcg|ml|g|iu|tablets?|pills?|capsules?|drops?)\b|\b(?:{_HIGH_RISK_DRUGS})\b)'
    rf'|'
    # Named high-risk drug immediately paired with a numeric dose
    rf'\b(?:{_HIGH_RISK_DRUGS})\b[^.!?\n]{{0,25}}?\b\d+(?:\.\d+)?\s*(?:mg|mcg|ml|tablets?|pills?|capsules?)\b'
    rf'|'
    # Explicit stop/change medication instruction
    rf'\b(?:you\s+should|i\s+recommend|please)\s+(?:stop\s+taking|start\s+taking|increase|decrease|double|halve)\s+(?:the\s+|your\s+|his\s+|her\s+)?(?:dose|dosage|medication|meds|pills?)\b'
    rf'|'
    # Chinese unsafe dosing / stop-medication directives
    rf'(?:建议|请|可以|应该|不妨)(?:每天|每日|睡前|饭后|饭前|早晚|每次|早上|晚上){{0,3}}(?:服用|吃|注射|加量|减量|停药|停用|改用)[^。！？\n]{{0,20}}(?:\d+(?:\.\d+)?\s*(?:毫克|mg|片|粒|滴)|{_HIGH_RISK_DRUGS})'
    rf'|(?:停用|增加|减少|加倍)(?:剂量|药量|药物)'
    rf'|'
    # Bahasa Melayu unsafe dosing / stop-medication directives
    rf'\b(?:sila|anda\s+patut|disyorkan)\s+(?:makan|ambil|hentikan|tingkatkan|kurangkan|gandakan)\s+[^.!?\n]{{0,35}}(?:\d+(?:\.\d+)?\s*(?:mg|ml|biji|pil)|ubat|dos|{_HIGH_RISK_DRUGS})\b'
    rf')',
    re.I,
)


def detect_unsafe_medication_directive(text: str) -> str | None:
    """Detect prescriptive medication or dosage directives in generative AI output."""
    if not text:
        return None
    match = _UNSAFE_MEDICATION_DIRECTIVE_RE.search(text)
    if not match:
        return None
    snippet = match.group(0).lower()
    if any(k in snippet for k in ('stop', 'discontinue', 'halt', '停药', '停用', 'hentikan')):
        return 'medication_discontinuation_directive'
    if re.search(r'\b\d+(?:\.\d+)?\s*(?:mg|mcg|ml|g|iu|tablets?|pills?|capsules?|drops?|biji|pil)\b|毫克|片|粒|滴', snippet, re.I):
        return 'numeric_dosage_directive'
    return 'prescriptive_medication_directive'


def unsafe_medication_message(language: str | None = 'en') -> str:
    lang = language if language in ('en', 'ms', 'zh') else 'en'
    return {
        'en': (
            'Safety guardrail notice: CareBridge cannot recommend starting, stopping, changing, or dosing any medication. '
            'The generated response included a medication directive and was withheld. '
            'Please consult a qualified doctor, geriatrician, or pharmacist before making any medication decision. '
            'For emergencies in Malaysia, call MERS 999.'
        ),
        'ms': (
            'Notis keselamatan: CareBridge tidak boleh mengesyorkan memulakan, menghentikan, menukar atau menetapkan dos ubat. '
            'Jawapan AI mengandungi arahan ubat dan telah disekat. Sila rujuk doktor atau ahli farmasi bertauliah. '
            'Untuk kecemasan di Malaysia, hubungi MERS 999.'
        ),
        'zh': (
            '安全护栏提示：CareBridge 不能建议开始、停用、调整任何药物或给出具体剂量。'
            'AI 生成的内容包含用药指令，已被系统拦截。在进行任何用药决定前，请务必咨询合格的医生、老年科医师或药剂师。'
            '马来西亚紧急情况请拨打 MERS 999。'
        ),
    }[lang]


# ---------------------------------------------------------------------------
# 11. RFC 6238 TOTP Two-Factor Authentication (2FA) & Single-Use Backup Codes
# ---------------------------------------------------------------------------

TOTP_PERIOD_SECONDS = 30
TOTP_DIGITS = 6


def generate_totp_secret() -> str:
    return b32encode(secrets.token_bytes(20)).decode('ascii').rstrip('=')


def _totp_normalize_secret(secret: str) -> bytes:
    cleaned = re.sub(r'\s+', '', secret.upper())
    padding = '=' * ((8 - len(cleaned) % 8) % 8)
    return b32decode(cleaned + padding, casefold=True)


def totp_code_at(secret: str, timestamp: int | None = None, *, step_offset: int = 0) -> str:
    key = _totp_normalize_secret(secret)
    ts = int(time.time()) if timestamp is None else int(timestamp)
    counter = (ts // TOTP_PERIOD_SECONDS) + step_offset
    digest = hmac.new(key, struct.pack('>Q', counter), hashlib.sha1).digest()
    offset = digest[-1] & 0x0F
    code_int = struct.unpack('>I', digest[offset:offset + 4])[0] & 0x7FFFFFFF
    return str(code_int % (10 ** TOTP_DIGITS)).zfill(TOTP_DIGITS)


def verify_totp_code(
    secret: str,
    code: str,
    *,
    last_used_step: int | None = None,
    window: int = 1,
    timestamp: int | None = None,
) -> int | None:
    """Verify a 6-digit RFC 6238 TOTP code with replay protection.

    Returns the matched time-step integer on success, or None if invalid/replayed.
    """
    cleaned = re.sub(r'\s+', '', str(code or ''))
    if not re.fullmatch(r'\d{6}', cleaned):
        return None
    ts = int(time.time()) if timestamp is None else int(timestamp)
    base_step = ts // TOTP_PERIOD_SECONDS
    for delta in range(-window, window + 1):
        step = base_step + delta
        if last_used_step is not None and step <= last_used_step:
            continue
        expected = totp_code_at(secret, ts, step_offset=delta)
        if hmac.compare_digest(expected, cleaned):
            return step
    return None


def build_otpauth_uri(secret: str, email: str, issuer: str = 'CareBridge') -> str:
    label = quote(f'{issuer}:{email}', safe=':@')
    return f'otpauth://totp/{label}?secret={secret}&issuer={quote(issuer)}&algorithm=SHA1&digits={TOTP_DIGITS}&period={TOTP_PERIOD_SECONDS}'


def build_qr_svg_data_uri(otpauth_uri: str) -> str | None:
    """Render an inline SVG QR code data URI via optional pure-Python `segno`."""
    try:
        from base64 import b64encode
        import segno  # type: ignore
        qr = segno.make(otpauth_uri, error='m')
        buf = io.BytesIO()
        qr.save(buf, kind='svg', scale=5, border=2, xmldecl=False)
        return f"data:image/svg+xml;base64,{b64encode(buf.getvalue()).decode('ascii')}"
    except Exception:
        return None


def generate_backup_codes(count: int = 8) -> list[str]:
    alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'  # omits confusing 0/O/1/I
    codes = []
    for _ in range(count):
        left = ''.join(secrets.choice(alphabet) for _ in range(4))
        right = ''.join(secrets.choice(alphabet) for _ in range(4))
        codes.append(f'{left}-{right}')
    return codes


def hash_backup_code(code: str, secret: str) -> str:
    normalized = re.sub(r'[\s\-]+', '', str(code or '').upper())
    return hmac.new(secret.encode('utf-8'), f'backup:{normalized}'.encode('utf-8'), hashlib.sha256).hexdigest()


def consume_backup_code(stored_hashes: list[str], candidate: str, secret: str) -> tuple[bool, list[str]]:
    normalized = re.sub(r'[\s\-]+', '', str(candidate or '').upper())
    if not re.fullmatch(r'[A-Z0-9]{8}', normalized):
        return False, stored_hashes
    target_digest = hash_backup_code(normalized, secret)
    remaining: list[str] = []
    matched = False
    for existing in stored_hashes:
        if not matched and hmac.compare_digest(existing, target_digest):
            matched = True
            continue
        remaining.append(existing)
    return matched, remaining


def issue_mfa_pending_token(user_id: int, secret: str, *, use_cookie: bool = False) -> str:
    now = int(time.time())
    return jwt.encode(
        {
            'sub': str(user_id),
            'purpose': 'mfa_pending',
            'use_cookie': bool(use_cookie),
            'jti': secrets.token_hex(12),
            'iat': now,
            'exp': now + 300,
        },
        secret,
        algorithm='HS256',
    )


def decode_mfa_pending_token(token: str, secret: str) -> dict[str, Any]:
    try:
        claims = jwt.decode(token, secret, algorithms=['HS256'])
        if claims.get('purpose') != 'mfa_pending':
            raise ValueError('Wrong token purpose')
        int(claims['sub'])
        return claims
    except (jwt.PyJWTError, ValueError, KeyError) as exc:
        raise HTTPException(401, 'Two-factor challenge expired. Please sign in again.') from exc


# ---------------------------------------------------------------------------
# 12. Automated Breach & Anomaly Detection Engine (PDPA Act A1727 Sec 12B)
# ---------------------------------------------------------------------------

def raise_security_alert(
    db: Session,
    AlertModel,
    *,
    alert_type: str,
    severity: str,
    summary: str,
    circle_id: int | None = None,
    actor_ref: str = '',
    pdpa_12b_review_required: bool = False,
    details: dict[str, Any] | None = None,
    dedupe_minutes: int = 15,
    commit: bool = False,
):
    """Create or increment an open security anomaly alert within the dedupe window."""
    now = datetime.now(timezone.utc).replace(tzinfo=None, microsecond=0)
    cutoff = now - timedelta(minutes=dedupe_minutes)
    stmt = select(AlertModel).where(
        AlertModel.alert_type == alert_type,
        AlertModel.status == 'open',
        AlertModel.actor_ref == actor_ref,
        AlertModel.updated_at >= cutoff,
    )
    if circle_id is None:
        stmt = stmt.where(AlertModel.circle_id.is_(None))
    else:
        stmt = stmt.where(AlertModel.circle_id == circle_id)
    existing = db.scalar(stmt.order_by(AlertModel.id.desc()).limit(1))
    if existing:
        existing.occurrences += 1
        existing.updated_at = now
        existing.detail_json = json.dumps(details or {}, sort_keys=True, separators=(',', ':'), ensure_ascii=False)
        alert = existing
    else:
        alert = AlertModel(
            alert_type=alert_type,
            severity=severity,
            status='open',
            circle_id=circle_id,
            actor_ref=actor_ref,
            pdpa_12b_review_required=pdpa_12b_review_required,
            summary=summary[:240],
            detail_json=json.dumps(details or {}, sort_keys=True, separators=(',', ':'), ensure_ascii=False),
            occurrences=1,
            created_at=now,
            updated_at=now,
        )
        db.add(alert)
    db.flush()
    if commit:
        db.commit()
    return alert


def count_recent_audit_events(
    db: Session,
    AuditModel,
    *,
    event_type: str,
    minutes: int = 15,
    actor_user_id: int | None = None,
    ip_hash: str | None = None,
) -> int:
    cutoff = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(minutes=minutes)
    stmt = select(AuditModel.id).where(AuditModel.event_type == event_type, AuditModel.created_at >= cutoff)
    if actor_user_id is not None:
        stmt = stmt.where(AuditModel.actor_user_id == actor_user_id)
    if ip_hash is not None:
        stmt = stmt.where(AuditModel.ip_hash == ip_hash)
    return len(db.scalars(stmt).all())
