# Current API contract

This describes the implemented full-stack demo. The uploaded `/api/v1` draft
is preserved as a [planning reference](reference/planning/API_CONTRACT_DRAFT.md),
not an implemented compatibility layer. See the [review](reviews/ATTACHMENT_REVIEW.md).

The current implementation is the adopted contract. Unimplemented features
belong in the [roadmap](ROADMAP.md), not the current route inventory. They can
be added incrementally as development continues.

## Conventions

- Base path: `/api`; JSON field names use snake_case.
- Most list responses are direct arrays, without server pagination.
- Register/login return status 200 and `{user, token}`. User fields are
  `id`, `name`, `email`, `role`; self-registration creates `caregiver`.
- Bearer sessions use `Authorization: Bearer <token>`. Temporary Google OAuth
  cookies are not a general cookie-auth API.
- Errors use FastAPI `{detail: ...}`; schema validation usually returns 422.
- Circle membership and admin permission are checked on protected operations.
- Seed resources, knowledge and profiles are fictional/unreviewed demo data.

## Account access

| Endpoint | Behaviour |
| --- | --- |
| `POST /api/auth/register` | Name/email/password; returns `{user, token}`. |
| `POST /api/auth/login` | Email/password; returns `{user, token}`. |
| `GET /api/auth/me` | Current authorized user; 401 for invalid/revoked sessions. |
| `GET /api/auth/providers` | Google configuration readiness only. Apple is absent. |
| `GET /api/auth/google/start` | Starts Google authorization; redirects to UI with safe error if unavailable. |
| `GET /api/auth/google/callback` | Validates code, state and ID token; redirects without app tokens in the URL. |
| `POST /api/auth/social/session` | Same-origin one-use handoff exchange; 401 on expiry/replay, 403 for a different Origin. |
| `POST /api/auth/forgot-password` | `{email}`; generic message for known/unknown/Google-only accounts. 503 if mail configuration missing; 429 for throttled requests. |
| `POST /api/auth/reset-password` | `{token, password}`; one-use 15-minute token, password 8–128 chars. Returns message; 400 invalid/expired/used link, 422 invalid input. Revokes sessions and pending links/handoffs. |
| `POST /api/auth/logout` | Revokes the active JWT `jti` server-side in `revoked_tokens`, clears the `HttpOnly` session cookie and records `auth.logout`. |
| `POST /api/auth/logout-all` | Increments `account_security.session_version` to revoke all active sessions across devices, clears pending social handoffs and clears the session cookie. |

Login and registration issue short-lived HS256 JWTs (`jti`, `ver`, `iat`, `exp`)
returned as `Bearer` tokens by default (with opt-in `HttpOnly; SameSite=Lax`
cookie transport via `use_cookie: true` or `X-Use-Session-Cookie: true`),
protected by `scrypt` password hashing and per-email/per-IP brute-force lockouts.
Google-only users continue with Google; recovery does not create a local
password for them. Reset-token values must not be logged or placed in query strings.

## Route inventory

The generated [OpenAPI snapshot](api/openapi.json) contains request schemas.
Refresh it with `python scripts/export_openapi.py` when API routes/models change.
`{provider}` accepts only `google`; unsupported providers return 404.

| Method | Path |
| --- | --- |
| POST | `/api/admin/knowledge` |
| DELETE | `/api/admin/knowledge/{knowledge_id}` |
| PUT | `/api/admin/knowledge/{knowledge_id}` |
| GET | `/api/admin/overview` |
| POST | `/api/admin/resources` |
| DELETE | `/api/admin/resources/{resource_id}` |
| PUT | `/api/admin/resources/{resource_id}` |
| PATCH | `/api/admin/resources/{resource_id}/verified` |
| GET | `/api/admin/security-audit` |
| GET | `/api/admin/unanswered-questions` |
| PATCH | `/api/admin/unanswered-questions/{question_id}` |
| POST | `/api/agent/care-log-drafts` |
| POST | `/api/agent/care-log-drafts/{draft_id}/confirm` |
| POST | `/api/agent/drafts/{draft_id}/confirm` |
| GET | `/api/agent/favorites` |
| POST | `/api/agent/favorites` |
| POST | `/api/agent/feedback` |
| POST | `/api/agent/run` |
| POST | `/api/auth/forgot-password` |
| POST | `/api/auth/login` |
| POST | `/api/auth/logout` |
| POST | `/api/auth/logout-all` |
| GET | `/api/auth/me` |
| GET | `/api/auth/providers` |
| POST | `/api/auth/register` |
| POST | `/api/auth/reset-password` |
| POST | `/api/auth/social/session` |
| GET | `/api/auth/{provider}/callback` |
| GET | `/api/auth/{provider}/start` |
| PATCH | `/api/care-logs/{log_id}` |
| GET | `/api/circles` |
| POST | `/api/circles` |
| DELETE | `/api/circles/{circle_id}` |
| GET | `/api/circles/{circle_id}/audit-logs` |
| POST | `/api/circles/{circle_id}/logs` |
| GET | `/api/circles/{circle_id}/logs/verify-integrity` |
| GET | `/api/circles/{circle_id}/logs/{log_id}/revisions` |
| POST | `/api/circles/{circle_id}/members` |
| DELETE | `/api/circles/{circle_id}/members/{member_user_id}` |
| POST | `/api/circles/{circle_id}/tasks` |
| GET | `/api/health` |
| GET | `/api/knowledge` |
| POST | `/api/knowledge/ask` |
| DELETE | `/api/knowledge/conversations/{conversation_id}` |
| GET | `/api/mock-profiles` |
| GET | `/api/navigation` |
| POST | `/api/patient-status/ask` |
| DELETE | `/api/privacy/account` |
| GET | `/api/privacy/consent` |
| POST | `/api/privacy/consent` |
| GET | `/api/privacy/export` |
| GET | `/api/resources` |
| GET | `/api/resources/options` |
| PATCH | `/api/tasks/{task_id}` |

`GET /api/admin/metrics` is also available to admins but intentionally omitted
from OpenAPI. The UI is served at `/`, with assets under `/static` and API
documentation at `/docs`.

## Existing domain shapes

Resources expose fields such as `name`, `city`, `type`, `stage`, `verified`,
`demo`, and `source`; filters use `search`, `city`, `type`, `stage`.
`/api/knowledge` and `/api/knowledge/ask` serve current tutorials/retrieval, not
the draft’s `/articles` and `/ai/chat` schemas. Circles include authorized
members, tasks and logs. Tasks currently use `done` and `due_date`.

Standalone profile CRUD, safety-checklist endpoints, scheduled reminders,
professional verification, the draft’s full content-publishing workflow and
its pagination/error envelopes are not implemented. These proposals do not
invalidate the current contract. Future additions use the adopted project
conventions and update this contract when implemented.
