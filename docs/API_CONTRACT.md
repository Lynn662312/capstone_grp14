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
| `POST /api/auth/register` | Name/email/password; NIST SP 800-63B weak/breached/contextual password screening; returns `{user, token}`. |
| `POST /api/auth/login` | Email/password (optional inline `totp_code`/`backup_code`); returns `{user, token}`, or `{mfa_required: true, mfa_token}` when TOTP 2FA is enabled. |
| `POST /api/auth/2fa/login` | Exchanges short-lived `mfa_token` + 6-digit TOTP code (replay-protected) or single-use backup code for `{user, token}`. Rate-limited (5 failures / 15 min). |
| `GET /api/auth/2fa/status` | Returns `{enabled, backup_codes_remaining, enabled_at, requires_password_to_disable}`. |
| `POST /api/auth/2fa/setup` | Generates AES-256-GCM encrypted TOTP secret, `otpauth://` URI, and inline SVG QR code (`data:image/svg+xml;base64,...`). |
| `POST /api/auth/2fa/enable` | Verifies initial 6-digit TOTP code, enables 2FA, and returns 8 single-use backup codes once (HMAC-SHA256 hashed at rest). |
| `POST /api/auth/2fa/backup-codes/regenerate` | Issues 8 fresh backup codes after verifying a non-replayed 6-digit TOTP code. |
| `POST /api/auth/2fa/disable` | Disables 2FA after verifying current password (for local accounts) and valid TOTP or backup code. |
| `GET /api/auth/me` | Current authorized user; 401 for invalid/revoked sessions. |
| `GET /api/auth/providers` | Google configuration readiness only. Apple is absent. |
| `GET /api/auth/google/start` | Starts Google authorization; redirects to UI with safe error if unavailable. |
| `GET /api/auth/google/callback` | Validates code, state and ID token; redirects without app tokens in the URL. |
| `POST /api/auth/social/session` | Same-origin one-use handoff exchange; 401 on expiry/replay, 403 for a different Origin. |
| `POST /api/auth/forgot-password` | `{email}`; generic message for known/unknown/Google-only accounts. 503 if mail configuration missing; 429 for throttled requests. |
| `POST /api/auth/reset-password` | `{token, password}`; one-use 15-minute token, password 8–128 chars screened against NIST SP 800-63B rules (token preserved on 422 weak-password rejection). Returns message; 400 invalid/expired/used link, 422 invalid input. Revokes sessions and pending links/handoffs. |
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
| GET | `/api/admin/administrators` |
| POST | `/api/admin/administrators` |
| POST | `/api/admin/preview-session` |
| POST | `/api/admin/knowledge` |
| DELETE | `/api/admin/knowledge/{knowledge_id}` |
| PUT | `/api/admin/knowledge/{knowledge_id}` |
| PATCH | `/api/admin/knowledge/{knowledge_id}/reviewed` |
| GET | `/api/admin/overview` |
| GET | `/api/admin/resources` |
| POST | `/api/admin/resources` |
| DELETE | `/api/admin/resources/{resource_id}` |
| PUT | `/api/admin/resources/{resource_id}` |
| PATCH | `/api/admin/resources/{resource_id}/verified` |
| GET | `/api/admin/security-alerts` |
| PATCH | `/api/admin/security-alerts/{alert_id}` |
| GET | `/api/admin/security-audit` |
| GET | `/api/admin/unanswered-questions` |
| DELETE | `/api/admin/unanswered-questions` |
| GET | `/api/admin/unanswered-questions/counts` |
| PATCH | `/api/admin/unanswered-questions/{question_id}` |
| DELETE | `/api/admin/unanswered-questions/{question_id}` |
| POST | `/api/agent/care-log-drafts` |
| POST | `/api/agent/care-log-drafts/{draft_id}/confirm` |
| POST | `/api/agent/drafts/{draft_id}/confirm` |
| GET | `/api/agent/favorites` |
| POST | `/api/agent/favorites` |
| POST | `/api/agent/feedback` |
| POST | `/api/agent/run` |
| POST | `/api/auth/2fa/backup-codes/regenerate` |
| POST | `/api/auth/2fa/disable` |
| POST | `/api/auth/2fa/enable` |
| POST | `/api/auth/2fa/login` |
| POST | `/api/auth/2fa/setup` |
| GET | `/api/auth/2fa/status` |
| POST | `/api/auth/forgot-password` |
| POST | `/api/auth/login` |
| POST | `/api/auth/logout` |
| POST | `/api/auth/logout-all` |
| GET | `/api/auth/me` |
| GET | `/api/auth/providers` |
| POST | `/api/auth/register` |
| POST | `/api/auth/reset-password` |
| POST | `/api/auth/social/session` |
| GET | `/api/chat/sessions` |
| DELETE | `/api/chat/sessions/{session_id}` |
| GET | `/api/chat/sessions/{session_id}` |
| PATCH | `/api/chat/sessions/{session_id}` |
| POST | `/api/chat/sessions/{session_id}/messages` |
| GET | `/api/auth/{provider}/callback` |
| GET | `/api/auth/{provider}/start` |
| PATCH | `/api/care-logs/{log_id}` |
| GET | `/api/care-methods` |
| GET | `/api/care-methods/{method_id}` |
| GET | `/api/research-papers` |
| GET | `/api/research-papers/{pmcid}` |
| GET | `/api/circles` |
| POST | `/api/circles` |
| DELETE | `/api/circles/{circle_id}` |
| GET | `/api/circles/{circle_id}/audit-logs` |
| POST | `/api/circles/{circle_id}/logs` |
| GET | `/api/circles/{circle_id}/logs/verify-integrity` |
| GET | `/api/circles/{circle_id}/logs/{log_id}/revisions` |
| POST | `/api/circles/{circle_id}/members` |
| DELETE | `/api/circles/{circle_id}/members/{member_user_id}` |
| GET | `/api/circles/{circle_id}/security-alerts` |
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
| POST | `/api/unanswered-questions` |
| POST | `/api/unanswered-questions/preview` |
| POST | `/api/unanswered-questions/withdraw` |

`GET /api/admin/metrics` is also available to admins but intentionally omitted
from OpenAPI. The UI is served at `/`, with assets under `/static` and API
documentation at `/docs`.

## Chat history

Signed-in users' chats are saved per session. `{session_id}` is the same
32-character lowercase hex `conversation_id` sent to `/api/knowledge/ask`.
Titles and messages are AES-256-GCM encrypted at rest and included in the
PDPA export (`chat_history`) and account erasure.

| Route | Behavior |
| --- | --- |
| `GET /api/chat/sessions` | The user's chats, newest first: `id`, `title`, `created_at`, `updated_at`, `message_count`. |
| `GET /api/chat/sessions/{session_id}` | One chat with `messages` (`role`, `content`, `data`, `created_at`). |
| `POST /api/chat/sessions/{session_id}/messages` | `{messages: [{role, content, data?}]}` (1–4). The first save creates the chat and titles it from the first user message. 201. |
| `PATCH /api/chat/sessions/{session_id}` | `{title}` (1–80 characters). |
| `DELETE /api/chat/sessions/{session_id}` | Deletes the chat and its follow-up state. 204. |

Another user's chat returns 404. Limits: 200 chats per user, 400 messages per
chat, 8,000 characters per message, about 60 KB of `data` per message.

## Care navigator

`GET /api/navigation?stage=Mild|Moderate|Severe&need=General support|Finding
services|Daily care|Safety at home|Caregiver wellbeing` (422 for any other
value) returns `{stage, need, guides, resources, more_resources, notice}`.
It is a fixed rule set in `backend/navigator.py`, with no scoring model, so the
same choice always gives the same answer.

- `guides`: up to 3 items `{kind: "method"|"knowledge", id, title, topic,
  teaser, reasons}`. Care methods come from the need's guide categories, with
  the categories common at the chosen stage first. For caregiver wellbeing,
  a published guide on the `Support` topic comes first.
- `resources`: up to 3 verified public listings (the usual listing fields plus
  `reasons`) of the service types that suit the need, in the need's order of
  preference, then by name. Only listings that accept the stage, accept all
  stages, or do not say are included. `more_resources` counts the other
  matching listings.
- `reasons` are fixed English sentences: what the guide or kind of service
  helps with, then how it fits the stage. For example, "Accepts every stage."
  or "Does not publish which stages it accepts, so call to check." The page
  translates them.

`backend/tests/test_navigator.py` checks 10 scenarios, each with its exact
guides, services, order and reasons, plus every stage and need on the API.

## Questions no guide answers

A question is only sent to the CareBridge team when the asker reads why and
agrees, each time. The full design, mapped to the PDPA 2010 principles and the
ACM Code of Ethics, is in
[security/UNANSWERED_QUESTIONS_PRIVACY.md](security/UNANSWERED_QUESTIONS_PRIVACY.md).

- When retrieval finds no guide (`knowledge_search` miss, `embedding_retrieval`
  below `EMBEDDING_MIN_SIMILARITY`, default 0.53, or `retrieval_only` miss),
  `POST /api/knowledge/ask` returns `unanswered: true` and a `share` offer
  `{question, redacted, source, language, notice_version}`. Nothing is stored.
  `question` is already scrubbed (see below) and at most 1,000 characters.
- `POST /api/unanswered-questions/preview` with `{question, language, source}`
  returns the same offer for a question asked elsewhere, such as a Care guides
  search with no results (`guide_search`) or "This didn't answer my question"
  (`user_flagged`). It stores nothing; 422 if under 3 characters remain.
- `POST /api/unanswered-questions` with `{question, language, source,
  consent: true, notice_version}` stores it (201) and returns `{saved: true,
  receipt, question}`. 422 without `consent: true`; 409 if `notice_version`
  is not the current notice (`uq-2026-12`), so a stale page has to show the
  new notice first; 429 after 10 sends an hour from one IP. The preview
  caregiver account gets `{saved: false, preview: true}`. The text is scrubbed
  again on the server whatever the client sends.
- `receipt` is shown to the page once and only its SHA-256 is stored, for 24
  hours. `POST /api/unanswered-questions/withdraw` with `{receipt}` takes the
  question back: it lowers `times_asked`, or deletes the row if this was the
  only ask, and returns `{withdrawn: true}`; 404 once used or expired.
- Stored: the scrubbed question, language, source, how many times it was asked,
  the first and last day it was asked, and the notice version agreed to.
  Not stored: the account, care circle, person cared for, IP address, session,
  exact time, or any link from the receipt to a person. Rows are deleted 365
  days after they were last asked.

## Care guides

`GET /api/care-methods` lists the care methods the assistant retrieves from
(`data/mock/tutorials.jsonl`), one per `method_id`, and
`GET /api/care-methods/{method_id}` returns one (404 if unknown). Both are
public and read-only. Text fields are returned exactly as the dataset gives
them: `title`, `category`, `symptom_tags`, `suitable_when`, `care_stage`,
`care_steps`, `seek_help`, `scenarios` (the method's scenario variants),
`content_type`, `review_status` and `notes`. `source` is the healthcare
organisation's guidance (`title`, `organization`, `url`, `type`) and `research`
lists the related papers from `data/mock/sources.jsonl` (`id`, `title`, `year`,
`url`, `type`).

### Research papers

`GET /api/research-papers` lists the open-access papers the care guides cite,
and `GET /api/research-papers/{pmcid}` returns one (404 if unknown). Both are
public and read-only. Each paper gives `pmcid`, `pmid`, `doi`, `title`,
`authors`, `journal`, `year`, `volume`, `issue`, `pages`, `url` (PubMed
Central), `licence` (`label`, `url`, `statement`, `copyright`), `keywords` and
`sections`. Each section has a `heading` and `group` as the paper gives them, a
`kind` (`highlights`, `conclusion` or `abstract`) and `blocks` of `paragraph` or
`item` text.

The text is the paper's abstract and highlights copied word for word from
Europe PMC by `scripts/build_research_articles.py` into
`data/articles/research_papers.json`, with the downloaded XML kept in
`data/articles/pmc/`. Nothing is generated or summarised;
`backend/tests/test_research_papers.py` checks every quote against that XML and
checks that the chatbot's data in `data/mock/` and `backend/mock_data.py` is
unchanged.

## Platform administrators

An account with role `admin` manages public content, anonymous feedback and
other administrator accounts only. It signs in to its own console (`/admin`),
which uses the caregiver site's colours and type with a sidebar menu;
caregiver pages such as `/`, `/circles` or `/chat` open the console instead.
The console's Preview switch signs that browser tab in to a demo caregiver
account until it is switched off; public addresses such as `/knowledge` open
the preview too.

- **No private family data.** An administrator cannot create a care circle
  (`POST /api/circles` returns 403), cannot be added to one (`POST
  /api/circles/{id}/members` returns 403), and `GET /api/circles` returns an
  empty list. A membership row for an administrator, however it was created,
  grants no access: every circle check treats it as absent.
- **Care guides.** `POST`, `PUT` and `DELETE /api/admin/knowledge/...` publish,
  edit and remove guides; the console can fill the form from a `.md` or `.txt`
  file (`# Title`, optional `Topic:`, `Stage:` and `Source:` lines and a
  `Citation: title | link` line for each further source, then the text).
  Besides its main `source`, a guide takes `citations`: up to 10
  `{title, url}` pairs, shown to readers as "Further reading". Each needs a
  title (200 characters at most); `url` may be empty, and otherwise must start
  with `https://`. Empty rows are dropped, and guides return `citations: []`
  when there are none. `PATCH /api/admin/knowledge/{id}/reviewed` with
  `{"reviewed": true}` records that a clinician checked a guide; any edit
  clears it. The care methods from `data/mock/tutorials.jsonl` are read only.
- **Service listings.** Caregivers, the directory map, the care navigator and
  the care agent's service search see only verified listings; a listing an
  administrator adds, or one imported on startup, stays hidden until it is
  verified. Sample listings (`demo`) left in older databases are never shown.
  On startup the real Selangor services in `data/services/selangor_services.json`
  (each with its source page; map points © OpenStreetMap contributors, ODbL)
  are added once each, keyed by `import_key`. Most arrive pending; for the
  prototype, entries marked `verified_in_prototype` arrive verified with
  `verified_by` null, which the admin console shows as "Verified in the prototype
  data", and the import's audit event carries `verified`. A listing
  that was imported before is never re-added or overwritten, even if an
  administrator removed or edited it. `stage` is `""` when the provider does not
  publish which dementia stages it accepts; a `stage` filter keeps those
  listings, and the default for a new listing is `""`. `GET /api/admin/resources` lists every listing
  that is not removed, pending ones included, with `verified_at` (UTC) and
  `verified_by` (the administrator's name, or "A former administrator").
  `POST` and `PUT /api/admin/resources/...` take `state` (one of the 13 states
  or 3 federal territories), `website` (`https://` or `http://`), and
  `latitude` and `longitude` together or not at all, inside Malaysia
  (latitude 0.8 to 7.5, longitude 99.5 to 119.5), rounded to 6 decimals.
  Changing any field of a verified listing clears its verification.
  `PATCH /api/admin/resources/{id}/verified` with `{"verified": true}` needs a
  `source` (422 without one), refuses sample listings, and records who
  verified it and when; `false` clears both. `GET /api/admin/overview` also
  returns `pending_resources` and `verified_selangor`. Locations are plain
  coordinates, not PostGIS; the new columns are added on startup.
- **Unanswered questions.** Questions arrive only when the asker agrees to send
  them (see [Questions no guide answers](#questions-no-guide-answers)), without
  the account, circle, IP address or session. Before storing, MyKad numbers,
  phone numbers, emails and addresses
  are replaced with `[REDACTED_…]`, and the asker's own name and the names of
  the people in their care circles with `[NAME]`. Repeats of a question still
  under review (matched by a SHA-256 of the scrubbed text) raise `times_asked`
  instead of adding a row, and dates are kept to the day.
  Each question is `review` (still to do), `done` or `removed`, with an
  administrator's `remark` of up to 500 characters.
  `GET /api/admin/unanswered-questions?status=review|done|removed|all` lists
  them, most asked first, as `{id, redacted_question, language, source_mode,
  reason, pii_redacted, times_asked, status, remark, knowledge_id, resolved,
  consented, created_at, last_asked}` (dates as `YYYY-MM-DD`). `consented` is
  false for rows recorded before permission was asked. Without `status` it lists
  `review`. `GET /api/admin/unanswered-questions/counts` returns
  `{review, done, removed, all}`.
  `PATCH /api/admin/unanswered-questions/{id}` takes any of `{"status",
  "remark", "knowledge_id"}` (the guide that answers it). Removing that guide
  sends the question back to `review`. `{"resolved": true}` still closes a
  question. Statuses saved before this scheme (`new`, `planned`, `answered`,
  `dismissed`) are renamed at startup.
  `DELETE /api/admin/unanswered-questions/{id}` deletes one question from the
  database for good (204). `DELETE /api/admin/unanswered-questions?status=removed`
  deletes every question marked `removed` and returns `{deleted}`; any other
  status is refused with 422, so questions still to review are only deleted
  one at a time. Both are recorded in the activity log.
- **Activity log.** `GET /api/admin/security-audit?limit=1..500` (default 200)
  returns the newest entries that are not about a care circle, each as
  `{id, event_type, outcome, target_type, target_id, details, actor,
  entry_hash, created_at}`. `created_at` is UTC. `actor` is `{kind, name,
  detail}`: administrators are named with their email; other accounts appear
  as "Caregiver account #id" with a masked email (`s•••@example.com`);
  `system` and `unknown` cover automatic checks and sign-ins to an unknown
  email. `details` is filled only for changes to guides, listings, questions,
  alerts and administrator accounts. Publishing, editing and removing guides
  and listings, verifying listings, and question updates are all logged.
- **Preview account.** `POST /api/admin/preview-session` returns `{user,
  token}` for the demo caregiver account `preview.caregiver@demo.local`,
  creating it the first time with one made-up care circle ("Demo Family Care
  Circle"), a care recipient profile, tasks and two care logs. It has a random
  password nobody knows, so a session only comes from this endpoint. The
  console keeps that token in the tab's `sessionStorage` (the admin's own
  session stays put) and signs it out with `POST /api/auth/logout` when the
  preview ends. Questions it asks are not queued for review, and the activity
  log names it "Preview demo account". Every administrator shares the same
  account, so changes made in a preview stay for the next one. Real families'
  circles remain closed to administrators.
- **Administrator accounts.** `GET /api/admin/administrators` lists
  `{id, name, email, is_you}`. `POST /api/admin/administrators` with
  `{name, email, password}` creates another administrator (201). The password
  needs at least 10 characters and passes the same checks as sign-up; an email
  that already has an account is refused with 409, because turning a caregiver
  into an administrator would cut them off from their family's care circle.

## Page URLs

Browser page URLs mirror these resources without `/api`, and the server returns
the app for them so a refresh or bookmark reopens the same page: `/`,
`/resources`, `/resources/{id}`, `/navigation`, `/knowledge` (list; `?topic=`,
`?q=` and `?page=` keep its filter and page), `/knowledge/{id}` (a care method
such as `METHOD-006`, or the number of an administrator-published guide), `/chat`,
`/chat/{session_id}`, `/schedule`, `/circles`, `/circles/{id}`,
`/circles/{id}/logs`, `/care-logs`, `/agent`, `/profile`, `/privacy`, `/admin`,
`/admin/questions`, `/admin/guides`, `/admin/guides/new`, `/admin/guides/{id}`
(the guide editor), `/admin/services`, `/admin/services/new`,
`/admin/services/{id}` (the listing editor), `/admin/security`, `/admin/admins`.

## Existing domain shapes

Resources expose fields such as `name`, `city`, `state`, `type`, `stage`,
`website`, `latitude`, `longitude`, `verified`, `verified_on` (the day it was
verified, in Malaysian time, or `null`), `demo`, and `source`; filters use
`search`, `city`, `type`, `stage`.
The assistant's care-facility answers (`/api/knowledge/ask`,
`/api/assistant/chat`) and `/api/care-services/recommend` search the verified
listings first, by the service types and places the question names. A match
returns `tool_result` with `verified_listings: true`, `sample_data: false`,
`items` in the resource shape above, `count`, `verified_total`,
`service_types`, `facility_filters` (kept for follow-up questions) and
`unpublished_filters`: requested filters such as budget or rating that a
verified listing cannot answer, which the answer names instead of applying.
These answers are built from the listings alone, never by the model.
Only when no verified listing matches do they fall back to the 50 invented
facilities in `data/mock/facilities.jsonl`, which `/api/facilities-map` also
serves. The answer then opens with a sentence saying no verified service
matched, followed by `sample_notice`. Each sample facility carries
`sample_label: "Sample data, not real"`, the tool result carries
`sample_data: true`, `verified_count: 0` and `verified_total`, and fees and
ratings in answers are called sample fees and sample ratings. The sample
directory has no clinics or support groups, so a request for those gets only the
no-match sentence.
`/api/knowledge` and `/api/knowledge/ask` serve current tutorials/retrieval, not
the draft’s `/articles` and `/ai/chat` schemas. Circles include authorized
members, tasks and logs. Tasks currently use `done` and `due_date`.

Standalone profile CRUD, safety-checklist endpoints, scheduled reminders,
professional verification, the draft’s full content-publishing workflow and
its pagination/error envelopes are not implemented. These proposals do not
invalidate the current contract. Future additions use the adopted project
conventions and update this contract when implemented.
