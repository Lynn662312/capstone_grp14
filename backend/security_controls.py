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
"""
from __future__ import annotations

from base64 import urlsafe_b64decode, urlsafe_b64encode
from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import json
import os
import re
import secrets
import time
from typing import Any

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
                '本学术演示系统无法提供危机干预或紧急医疗评估。'
            ),
        }[lang]
    return {
        'en': (
            'This may be urgent. Contact Malaysia Emergency Response Services (MERS 999) or local emergency services '
            'immediately when there is immediate physical danger, breathing/choking distress, or a missing person with dementia. '
            'For non-emergency caregiver guidance, ADFM can be reached at 03-7931 5850. This demo cannot assess emergencies.'
        ),
        'ms': (
            'Keadaan ini mungkin kecemasan. Hubungi MERS 999 atau perkhidmatan kecemasan setempat dengan segera jika terdapat '
            'bahaya fizikal, tercekik/sukar bernafas, atau warga emas demensia yang hilang. Platform demo ini tidak dapat menilai kecemasan.'
        ),
        'zh': (
            '这可能属于紧急情况。若出现窒息、呼吸困难、意识不清或失智长者走失，请立即拨打马来西亚紧急救援热线 MERS 999 '
            '或联系当地紧急服务。本演示平台无法评估或处理紧急医疗状况。'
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

    return {
        'RevokedToken': RevokedToken,
        'SecurityRateLimit': SecurityRateLimit,
        'SecurityAuditLog': SecurityAuditLog,
        'CareLogRevision': CareLogRevision,
        'ConsentRecord': ConsentRecord,
        'UnansweredQuestion': UnansweredQuestion,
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
