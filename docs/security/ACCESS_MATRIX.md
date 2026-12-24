# CareBridge access control and data-privacy matrix

Baseline branch: `main` (`805a7d0`, 11 December 2026) with Role 4 security and PDPA controls integrated (`backend/security_controls.py`, `backend/app.py`, `backend/assistant.py`, `frontend/security-privacy.js`).

## 1. Subject roles and trust boundaries

| Principal | How established | Scope of authority | Explicit boundary |
| --- | --- | --- | --- |
| `guest` (Anonymous) | Unauthenticated request | Public directory search, guided navigation, public care guides, crisis helpline guardrail, guest RAG Q&A (IP quota-limited) | Denied (`401`) on all circle, schedule, care-log, draft, memory, privacy and admin endpoints |
| `caregiver` (Non-member) | Authenticated (`Bearer` JWT or `HttpOnly` `carebridge_session` cookie; verified `ver` and unrevoked `jti`) | Own account, PDPA consent/export/erasure, own general preferences, creating new Care Circles | Denied (`403`) on any Care Circle where no active `memberships` row exists (BOLA/IDOR defense) |
| `temporary_carer` (Active) | Invited to a specific `circle_id` with `role='temporary_carer'` and `expires_at > utcnow()` | View circle tasks/logs/handover, toggle tasks, submit own availability, record new daily care observations | Denied (`403`) from overwriting logs authored by others, inviting/revoking members, reading circle audit trails, or deleting the circle; auto-denied (`403`) the instant `expires_at` passes |
| `member` (Ongoing family) | Invited to a specific `circle_id` with `role='member'` (`expires_at IS NULL` or future) | Full day-to-day collaboration: tasks, care logs (with revision trail), schedule availability, patient status, record translation | Denied (`403`) from adding/revoking circle members, publishing final shift rosters, viewing owner security audit trail, or deleting the circle |
| `owner` (Circle creator) | `Circle.created_by == user.id` / `Membership.role == 'owner'` | Full governance of that circle: invite members or temporary carers, instant revocation, publish rosters, verify log chain, view circle audit logs, delete circle | Isolated strictly to circles they belong to; zero visibility into other families' circles |
| `admin` (System administrator) | `User.role == 'admin'` | Manage public support directory, publish/edit care guides, Prometheus metrics, zero-identity unanswered questions queue, system-level security telemetry | **Strict separation of duties:** denied (`403`) from reading, creating, modifying, inviting into, or deleting any private family Care Circle unless explicitly invited as a family member |

## 2. Endpoint authorization matrix

Legend: **Allow** = permitted; **Own** = permitted only on caller-owned records; **401** = unauthenticated rejected; **403** = forbidden; **404** = hidden ownership check to prevent ID enumeration.

| Domain / Endpoint | `guest` | Non-member `caregiver` | Active `temporary_carer` | Active `member` | Circle `owner` | Platform `admin` (non-member) |
| --- | --- | --- | --- | --- | --- | --- |
| `GET /api/resources`, `/api/knowledge`, `/api/navigation` | Allow | Allow | Allow | Allow | Allow | Allow |
| `POST /api/auth/register`, `/api/auth/login`, `/api/auth/2fa/login`, `/api/auth/forgot-password` | Allow (rate-limited + NIST screening) | Allow | Allow | Allow | Allow | Allow |
| `GET /api/auth/2fa/status`, `POST /api/auth/2fa/{setup,enable,disable,backup-codes/regenerate}` | 401 | Own account | Own account | Own account | Own account | Own account |
| `POST /api/auth/logout`, `/api/auth/logout-all`, `GET /api/auth/me` | 401 | Own session | Own session | Own session | Own session | Own session |
| `GET /api/circles` | 401 | Own active circles | Active non-expired only | Active circles | Active circles | `[]` (no private bypass) |
| `POST /api/circles` | 401 | Allow (becomes `owner`) | Allow | Allow | Allow | Allow (own circle only) |
| `POST /api/circles/{id}/members` | 401 | 403 | 403 | 403 | Allow | 403 |
| `DELETE /api/circles/{id}/members/{uid}` | 401 | 403 | 403 | 403 | Allow (cannot revoke owner) | 403 |
| `DELETE /api/circles/{id}` | 401 | 403 | 403 | 403 | Allow (cascading erasure) | 403 |
| `POST /api/circles/{id}/tasks`, `PATCH /api/tasks/{tid}` | 401 | 403 | Allow | Allow | Allow | 403 |
| `POST /api/circles/{id}/logs` | 401 | 403 | Allow (hash-chained + encrypted) | Allow | Allow | 403 |
| `PATCH /api/care-logs/{lid}` | 401 | 403 | Own authored logs only | Allow (records `CareLogRevision`) | Allow (records `CareLogRevision`) | 403 |
| `GET /api/circles/{id}/logs/verify-integrity` | 401 | 403 | Allow | Allow | Allow | 403 |
| `GET /api/circles/{id}/logs/{lid}/revisions` | 401 | 403 | 403 | Allow | Allow | 403 |
| `GET /api/circles/{id}/audit-logs` | 401 | 403 | 403 | 403 | Allow | 403 |
| `GET /api/circles/{id}/security-alerts` | 401 | 403 | 403 | 403 | Allow (PDPA Sec 12B flags) | 403 |
| `GET/PUT /api/circles/{id}/schedule*` | 401 | 403 | Allow (preview/availability/handover) | Allow (preview/availability/handover) | Allow (+ publish plans) | 403 |
| `POST /api/patient-status/ask` | 401 | 403 | Allow | Allow | Allow | 403 |
| `POST /api/agent/care-log-drafts/{did}/confirm` | 401 | 404 | Own draft + active member | Own draft + active member | Own draft + active member | 404 |
| `GET/POST /api/privacy/consent`, `GET /api/privacy/export`, `DELETE /api/privacy/account` | 401 | Own account | Own account | Own account | Own account | Own account |
| `GET /api/admin/overview`, `/api/admin/metrics`, `/api/admin/security-audit` | 401 | 403 | 403 | 403 | 403 | Allow (redacted system metrics) |
| `GET /api/admin/security-alerts`, `PATCH /api/admin/security-alerts/{id}` | 401 | 403 | 403 | 403 | 403 | Allow (no private circle text) |
| `POST /api/unanswered-questions{,/preview,/withdraw}` | Allow (explicit consent, rate-limited, receipt-only withdraw) | Allow | Allow | Allow | Allow | Allow |
| `GET/PATCH /api/admin/unanswered-questions*` | 401 | 403 | 403 | 403 | 403 | Allow (zero-identity PII-scrubbed) |
| `POST/PUT/PATCH/DELETE /api/admin/resources*`, `/api/admin/knowledge*` | 401 | 403 | 403 | 403 | 403 | Allow |

## 3. Data-flow privacy and cryptographic protection map

| Data class | Browser & transport | Database storage (SQLite & PostgreSQL) | External LLM (`https://api.deepseek.com`) | Observability & admin queues |
| --- | --- | --- | --- | --- |
| Local account passwords | Submitted over HTTPS (`Strict-Transport-Security`); never returned in responses | Memory-hard `scrypt` (`N=16384, r=8, p=1`); legacy 350k `PBKDF2-SHA256` transparently upgraded on login | Never transmitted | Never logged |
| Session credentials | Short-lived HS256 JWT with `jti`, `ver`, `iat`, `exp` (`24h` default) via `Authorization: Bearer` by default (plus opt-in `HttpOnly; SameSite=Lax` cookie via `use_cookie: true` with CSRF origin check); `Cache-Control: no-store` | Revoked individual tokens tracked in `revoked_tokens`; global invalidation via `account_security.session_version` | Never transmitted | Never logged |
| Password reset & Google OAuth tokens | Reset token carried in URL fragment (`/#reset-password=`) and cleared immediately; Google OIDC uses PKCE S256 + `state` + `nonce` + 60s single-use handoff | SHA-256 hash only (`password_reset_tokens`, `social_login_handoffs`) | Never transmitted | Provider errors sanitized without recipient, URL or body |
| Care-circle observations (`care_logs`) | Authorized active members only; `Cache-Control: no-store` | `meals`, `vitals`, `behaviors`, `activities`, `notes`, `medications`, `incidents` encrypted at rest with **AES-256-GCM** (`DATA_ENCRYPTION_KEY` via HKDF-SHA256) + **SHA-256 hash chain** (`prev_hash`, `entry_hash`) + encrypted `care_log_revisions` + PostgreSQL RLS policies | Stay local during retrieval; sent to LLM **only** on explicit opt-in translation/summary after Malaysian PII redaction | Never included in `/api/admin/metrics`, request logs, or `/api/admin/security-audit` |
| User chat prompts & retrieval misses | Bound to private `conversation_id` / `thread_id` | Scoped by `user_id` and `circle:{id}` in `care_assistant_turns` / `agent_memories` | Automatically scrubbed by `redact_llm_messages()` (MyKad/NRIC, `+60`/`01x` phone, email, street address, labeled IDs) before HTTPS transit | Retrieval misses are **not** stored; the asker is offered, and must agree to, sending the scrubbed question to `unanswered_questions` with **zero** `user_id`/`circle_id`/IP, a day-only date and 365-day retention |
| Caregiver crisis / self-harm messages | Deterministically intercepted before LLM routing | Not sent to external AI | **Blocked from external LLM transit**; returns verified Malaysian hotlines (`Talian HEAL 15555`, `Befrienders KL 03-7627 2929`, `MERS 999`, `ADFM 03-7931 5850`) | Query text omitted from structured logs |
| Password & 2FA secrets | HTTPS; setup key/QR shown only during enrollment; backup codes shown once | `scrypt` (`N=16384, r=8, p=1`) + NIST SP 800-63B screening; TOTP seed encrypted with **AES-256-GCM** (`enc:v1:`); backup codes HMAC-SHA256 hashed | Never transmitted | Never logged |
| Security & PDPA Sec 12B alerts | Owner-only per circle / admin system-wide | Metadata only in `security_alerts` (15-min dedupe, `occurrences`, `pdpa_12b_review_required`) | Never transmitted | Zero private care-log text stored |
| AI prompts & generated replies | Pre-LLM prompt-injection firewall (`OWASP LLM01:2025`); post-LLM medication dosage guardrail (`LLM05:2025`) | Blocked attempts audited by rule category only (`ai.prompt_injection.blocked`, `ai.unsafe_medication_output.blocked`) | Injections blocked before HTTP call; PII scrubbed before transit | Aggregate counts surfaced in `/api/admin/security-audit` |
