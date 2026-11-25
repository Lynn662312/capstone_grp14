# CareBridge Team Roles and Release Plan

Group 14 team handout | 25 November 2026

Pages 3 and 4 list the outstanding release work and optional unimplemented
features, with owners and completion conditions.

CareBridge already has substantial working implementation. The team will divide
ownership across five technical roles, preserve completed work, and prepare a
verified hosted release. Role 4 focuses on security, authentication and privacy.
Community-circle creation is outside the required scope.

## Team assignments

| Role | Member | Technical responsibility |
| --- | --- | --- |
| 1 | Kean Fong | Frontend and UI Engineer |
| 2 | Eian | Backend and Database Engineer |
| 3 | PF | AI RAG and Knowledge Engineer |
| 4 | James | Security Authentication and Privacy Engineer |
| 5 | Lynn | Deployment Operations and Integration Engineer |

These names are retained from the current kickoff sheet. Backup reviewers,
project coordinator and milestone dates remain to be recorded.

## Working rule

If a capability already exists, skip rebuilding it. Ownership means understanding
and maintaining the existing implementation, collecting release evidence and
addressing a demonstrated gap when separately selected. It does not mean moving,
renaming or rewriting completed files.

## Branches to preserve

The reviewed scheduling branch is `feature/carebridge-agent-scheduling` at
`dc498ef`. The current checkout is `roles` at `a469337`. These branches have
diverged. Scheduling adds care coordination and assistant features; roles has
Google sign-in, password recovery, theme/navigation refinements and Render setup.
The release must preserve the completed work from both.

Implementation, integration, test results and deployment are separate statuses.
This handout records source review. It does not certify a passing test run or a
live website. No application code or existing paths were changed for this update.

<!-- pagebreak -->

## Implemented features to reuse

All capabilities below already have implementation on the scheduling branch.
They are maintenance and release-verification responsibilities, not new build tasks.

| Existing capability | Evidence and owner |
| --- | --- |
| Unified assistant | `backend/assistant.py`; assistant drawer. Role 3 semantics, Role 1 presentation |
| Care logs and patient status | Medication/incident fields, editable drafts, confirmed saves and source records. Roles 1 and 2; Role 3 intent/language |
| Facility map | Directory filters, map and 50 fictional facilities. Role 2 API/data, Role 1 UI, Role 3 chat routing |
| Three memory layers | Scoped recent turns, summaries and confirmed preferences; separate clear/edit/delete controls. Role 3, with Role 4 privacy review |
| Caregiver availability | Manual grid and multilingual preview; explicit confirmation. Role 2 rules, Role 1 UI |
| Roster planning | Confirmed availability, gaps/conflicts, owner publication and partial replanning. Role 2, with Role 4 authorization review |
| Care handover | Recent authorized observations and local summary. Role 2 records, Role 3 invocation |
| Schema and demo imports | Medication/incident column upgrade and optional recent fictional records; rerun markers preserve edits. Role 2 |

Existing tests cover these areas, including access denial, confirmation,
memory isolation, retries, replanning and preservation of older records.
Keep these tests and add only coverage needed for a demonstrated gap.

## Completed work on the roles branch

Reuse Google OAuth, password-reset delivery/session invalidation, their auth
tests, theme/sidebar improvements and `render.yaml`. Their absence from the
scheduling branch is an integration dependency, not a reason to recreate them.

The source contains private Care Circle and membership code, including a create
form. A separate public community-circle feature is not established. Community
creation is excluded from required demos; existing private identifiers and access
checks remain dependencies. Use seeded fictional care records.

<!-- pagebreak -->

## Work still required for the hosted release

The items below remain open in the reviewed release record. Some need integration
or configuration; others need current verification evidence. They do not mean
that the underlying features are unimplemented. If a valid result already exists
for the selected release revision, record it and close the item without redoing it.

| Work item | Owner | Complete when |
| --- | --- | --- |
| Confirm release scope and dates | All five | Included features, coordinator, backup reviewers, milestone dates and release target are recorded. |
| Integrate completed branches | Lynn coordinates all owners | One release commit preserves scheduling/assistant/map/memory and existing Google/reset/theme/Render work. No completed feature is lost. |
| Verify integrated UI and assets | Kean Fong | Both browser bundles and required assets load; mobile, keyboard, language, errors and selected care flows are checked. |
| Confirm schema and data compatibility | Eian | Upgrade checks on disposable data preserve accounts, logs and roster revisions; the database and fictional-seed procedure are recorded. |
| Validate selected AI capabilities | PF | Local tools work with external AI off; included model/vector paths work on the host, with evaluation results, errors and human-review status recorded. |
| Close security and privacy review | James | Access matrix covers accounts, members, owners and admins; confirmed findings have fixes and retest evidence or a recorded release disposition. |
| Reconcile and validate auth providers | James with Lynn | Included Google callbacks and real reset delivery work on the hostname; Resend settings match the adapter, with replay/session checks retained. |
| Deploy and verify persistence | Lynn with Eian | The exact release serves a public HTTPS URL; selected flows pass and saved fictional records survive restart/redeploy. |
| Record recovery and handover | Lynn with all owners | Backup/restore and rollback steps are checked for the promised storage behavior; the team has release results and known limitations. |

## What to do first

Agree the release scope and integration revision, preserve both branches, then
validate each domain and the hosted flows. Fix only demonstrated gaps. Refresh
the API contract/OpenAPI snapshot after integration so the new scheduling,
assistant, memory, facility-map and patient-status routes are documented.
Role 2 coordinates that contract update with the affected owners.

Do not describe a health check, existing test file, stored evaluation report or
deployment configuration alone as a completed release. Live configuration and
test results have not been verified by this documentation update.

<!-- pagebreak -->

## Unimplemented features outside the required release

These additions were not found as complete features in the reviewed snapshots.
They are optional future scope, not automatic work for this release. Select an
item only if the team needs it; check the selected branch again before coding.
Existing equivalent implementation means skip the new build.

| Optional addition | Owner and completion condition |
| --- | --- |
| Full care-profile management | Roles 1 and 2, with Role 4 access review. Authorized users can manage profile fields; existing seeded/displayed data is preserved. |
| Structured home safety checklists | Roles 1 and 2. Checklist entries and history can be saved and retrieved with permissions; retrieved safety guidance alone is not this feature. |
| Scheduled reminder delivery | Roles 2 and 5, with Roles 1 and 4. A chosen notification channel delivers due reminders with retry and duplicate handling. The existing roster planner is already done. |
| Professional account verification | Role 4, with Roles 1 and 2. A defined approval flow and role restrictions work; ordinary caregiver/admin accounts are reused. |
| Account and care-data deletion or archive | Roles 2 and 4, with Role 1. Ownership and retention rules are defined and tested. Existing thread/summary clearing and preference deletion are reused. |
| Content review and publishing lifecycle | Roles 2 and 3, with Role 1. Review, publish and archive transitions work. Existing resource/knowledge creation and verification flags are retained. |
| Compatible list pagination | Role 2 with Role 1. API and UI handle page boundaries without breaking current consumers; select only if list size requires it. |
| Additional auth controls | Role 4. Server-side logout revocation or extra login-abuse controls are added only if selected after review, with targeted regression evidence. |
| Automated CI and retention cleanup jobs | Role 5 with Roles 2 to 4. Add only if chosen: repeatable automated checks or scheduled cleanup with documented retention behavior. Existing tests and read-expiry cutoffs are reused. |

## Excluded and already completed work

Community-circle creation is excluded from required deliverables. Do not create
it to fill a role. Caregiver scheduling, handovers, patient status, maps, the
unified assistant, three-layer memory, Google sign-in and password recovery
already have code in the reviewed branches; their remaining work is integration,
configuration and evidence where needed.

Moving completed files into role-number folders is not a task. Keep the current
paths and use the ownership plan for future additions.

<!-- pagebreak -->

## Role 1 Frontend and UI Engineer

**Owner: Kean Fong.** Own shared navigation, forms, responsive layouts,
accessibility, language labels and resource/care presentation. Include the
implemented facility map, status view, scheduling grid and memory controls.

**Existing files:** `frontend/src/app.tsx`, `frontend/src/assistant.tsx` on
scheduling, CSS, i18n, entry HTML and committed browser bundles. Preserve roles'
theme/sidebar work and scheduling's map/assistant assets at their current paths.

**Remaining work:** document UI differences between branches and verify the
later integrated screens, keyboard behavior, mobile layout, errors and loading
states. Coordinate assistant semantics with Role 3 and auth behavior with Role 4.
Do not recreate the schedule grid, map or shared assistant.

**Evidence:** responsive resource browsing, editable care draft and saved log,
availability entry, roster review and memory controls on the selected release.
If source changes occur in a later task, verify both browser bundles match it.

## Role 2 Backend and Database Engineer

**Owner: Eian.** Own database compatibility, resource/care APIs, business rules,
confirmed writes, fictional imports, facility filtering and caregiver scheduling.
Role 4 owns shared access policy; Role 3 owns conversational routing.

**Existing files:** business/schema sections of `backend/app.py`, scheduling's
`backend/care_schedule.py` and `backend/facility_directory.py`, database/import
scripts and their tests. Patient-status queries in app.py remain care-data work.

**Remaining work:** document compatibility between scheduling's schema and roles'
auth tables; verify the later integrated release on a disposable database and
then check hosted persistence with Role 5. Preserve existing records, seed
markers, confirmation receipts and immutable published roster revisions.

**Evidence:** care write/read round trip, confirmed availability, owner-published
roster, partial replan preserving other dates, old-record compatibility and a
documented database handoff. Existing medication/incident upgrades are already
implemented; skip rebuilding them.

<!-- pagebreak -->

## Role 3 AI RAG and Knowledge Engineer

**Owner: PF.** Own the unified assistant, intent/language handling, knowledge
retrieval, model integration, memory behavior, source presentation and evaluation.

**Existing files:** `backend/assistant.py`, `backend/care_memory.py`,
`backend/patient_status.py`, `backend/embedding.py`, AI portions of app.py and
agent_tools.py, evaluation scripts/data and assistant semantics in the TSX UI.
Role 2 reviews schema and final writes; Role 1 reviews presentation.

## Existing behavior to preserve

- The scheduling assistant defaults external AI off. Local record lookup,
  facility filtering and deterministic roster planning remain usable locally.
- Model-generated conversation, log organization and selected-record
  translation use the external AI option. Semantic retrieval also needs its
  matching model, dependencies, database extension and imported vectors.
- Thread memory is scoped by user, circle and thread, with up to three exchanges
  and a seven-day read cutoff. Summaries have a thirty-day read cutoff.
- Users confirm long-term preferences and can edit/delete them. Thread and
  summary clearing are separate controls. Private tool results use limited
  context in persisted assistant memory.
- Care-log and availability drafts do not become final records until confirmed.
  A roster preview does not publish a roster.

## Remaining work and evidence

Verify existing local and provider-enabled paths on the later integrated release.
Record multilingual routing, recipient isolation, source traceability, provider
failure behavior and explicit confirmation. Do not build a second assistant,
memory service or scheduler.

Provide Role 5 with model/vector setup and measured hosting needs. Record the
dataset and model revision, completed and failed requests, and human-review
status for release evaluations. Existing reports are historical evidence and
synthetic scores do not establish clinical accuracy.

Role 4 reviews external payloads, consent, account/circle isolation and retention.
Expiry cutoffs and cleanup during writes do not imply a scheduled physical purge.

<!-- pagebreak -->

## Role 4 Security Authentication and Privacy Engineer

**Owner: James.** Own authentication/recovery, session security, authorization,
privacy controls and any demonstrated security fixes selected for implementation.
This is a technical ownership role, not the team's general testing role.

**Existing files:** auth/session/guard sections of `backend/app.py`, roles'
`backend/social_auth.py` and `backend/password_reset.py`, auth UI behavior and
existing security assertions in auth, care, scheduling, memory and assistant tests.
Reuse completed OAuth/reset work during integration.

## First remaining security work

1. Record an access matrix for anonymous users, ordinary accounts, care members,
   owners and admins. Include logs, drafts, availability, roster publication,
   handovers, memory and preferences. Start with the existing checks and tests.
2. Review the different admin policies in `require_member` and `agent_member`.
   Record the intended release policy and any demonstrated inconsistency.
   Scheduling publication already requires a circle owner; preserve that control.
3. Trace private data through browser storage, APIs, database, logs and external
   AI. Verify user/circle scope, explicit provider use and limited payloads.
4. Record confirmed findings with impact, reproduction, owner and resolution.
   Only an actual uncovered issue creates new fix/test work. Completed controls
   and passing coverage are skipped rather than rebuilt.

## Auth and privacy boundaries

The existing browser sign-out removes its token; it is not server-side
individual-session revocation. Roles' password-reset flow has separate token
and session invalidation logic. Its email adapter uses Resend; the Gmail-oriented
environment template is a configuration mismatch to reconcile for release.

Scheduling already supports thread/summary clearing and preference deletion.
Full account/care-record deletion is a different unimplemented scope. Public
demo credentials require deliberate release handling; use fictional fixtures.

**Evidence:** account A can access its authorized record while account B is
denied; non-owners cannot publish; another user cannot confirm a draft or read
private memory; included auth/reset flows retain expiry/replay/session checks.
Record real hosted auth/delivery results with Role 5 and any unresolved findings.

<!-- pagebreak -->

## Role 5 Deployment Operations and Integration Engineer

**Owner: Lynn.** Own the release revision, hosting configuration, public URL,
runtime monitoring, integration evidence, persistence checks and recovery plan.
Each domain owner remains responsible for that domain's implementation and fixes.

## Existing deployment foundation

Roles contains a Render Blueprint for one Python service serving the API and
React assets together. It names main as its branch, requires a supplied database
URL and disables semantic search by default. Scheduling does not contain this
Blueprint or the Google/reset integration. Reuse the existing deployment work.

Configuration in the repository does not prove the live host, current service
capacity, durable storage or provider delivery. Record these from the actual
release environment when deployment work is undertaken.

## Remaining release sequence

1. Record a future integration branch/commit preserving both snapshots.
   Coordinate shared app.py, TSX, i18n, dependency and schema differences.
   Do not replace whole files with one branch's version.
2. Obtain Role 2's database/seed/compatibility procedure, Role 3's model/vector
   requirements and Role 4's auth/privacy configuration requirements.
3. Verify the existing build/start path and all selected static assets, including
   assistant.js, Leaflet, the local basemap and retained theme assets.
4. Configure the host and providers for the selected capabilities. Keep secret
   values outside Git. Validate health, browser flows and provider behavior.
5. Check saved fictional data after restart/redeploy, and rehearse recovery if
   persistent accounts/records are promised. Record the exact deployed revision.

## Evidence required before delivery

Record the public HTTPS URL, deployed commit, deployment time, included features,
domain test results, hosted smoke results, persistence/recovery evidence and
known limitations. A healthy API alone does not establish a working assistant,
auth callback, reset email or schedule flow.

No live deployment was performed for this documentation update. Website delivery
remains an assigned outcome rather than a completed milestone.

<!-- pagebreak -->

## File structure without changing completed work

Keep the current domain files and entry points. Split responsibility through
ownership and reviews; source directories do not need to match team role numbers.

| Existing area | Primary owner |
| --- | --- |
| Frontend shell, styles, map, schedule and memory presentation | Role 1 |
| Database, resource/care APIs, care_schedule.py, facility_directory.py | Role 2 |
| Assistant routing, care_memory.py, patient_status.py interpretation, retrieval | Role 3 |
| Auth modules, shared permission policy, privacy and security controls | Role 4 |
| Render settings, runtime observability, release and recovery | Role 5 |

app.py remains shared: Role 2 coordinates the file, while Roles 3 and 4 own their
functions. app.tsx and assistant.tsx remain shared: Role 1 coordinates presentation
and bundles, with Role 3 owning assistant semantics and Role 4 auth behavior.

## Additions only for a demonstrated missing need

Possible future evidence files are `docs/security/ACCESS_MATRIX.md`,
`docs/security/SECURITY_REVIEW.md` and `docs/releases/<release-id>.md`. Update
equivalent existing evidence if present instead of creating duplicates.

A new test belongs beside the relevant existing tests. A new reusable control
may justify a descriptive backend module, but do not extract working auth or
create empty folders solely to make the tree look symmetrical. New UI modules
must fit the current build model. Any import, entry point or schema change belongs
to a separate implementation task.

## Skip rules

- Implemented here: retain the file and skip new implementation.
- Implemented on the other branch: record an integration dependency.
- Covered by an existing test: reuse it; add only a missing regression case.
- Not implemented and outside the chosen scope: defer it.
- Configuration or live evidence missing: assign setup/verification, not a rebuild.

Only docs and the Word/PDF exports are changed now. No application directories,
code, existing generated bundles or deployment settings are reorganized.

<!-- pagebreak -->

## Kickoff and release checks

The five primary owners are recorded. The team still needs backup reviewers,
a coordinator, release capabilities, a target revision and milestone dates.
Each member supplies evidence for their own domain; Role 5 coordinates delivery.

| Checkpoint | Owner and next evidence |
| --- | --- |
| Scope and preservation | All: acknowledge completed-feature inventory and excluded community creation |
| Branch integration plan | 5 coordinates; 1 to 4 identify shared-file and schema requirements |
| UI readiness | 1: resource, care, map, schedule and memory flows on desktop/mobile |
| Data readiness | 2: compatibility, confirmed writes, imports and persistence procedure |
| Assistant readiness | 3: local/provider behavior, retrieval setup and evaluation evidence |
| Security readiness | 4: access/privacy matrix, included auth checks and finding dispositions |
| Hosted delivery | 5: URL, deployed revision, complete flows, persistence and recovery results |

## Demonstration sequence

Use fictional seeded accounts and records. Sign in and browse resources. Add or
edit a care record and query its recent status. Search the fictional facility
map. Review an assistant draft and confirm its final write. Submit availability,
preview and owner-publish a roster, replan selected dates and read a handover.
Check separate memory controls and another account's denied access. Repeat the
selected flows on the hosted release.

Community-circle creation is not a required checkpoint. Do not assign a new
community feature just to give a team member more work.

## Detailed repository documents

- `docs/TEAM_ROLES_AND_RESPONSIBILITIES.md` contains detailed ownership.
- `docs/ROLE_SELECTION_AND_KICKOFF.md` is the assignment and date record.
- `docs/reviews/SCHEDULING_BRANCH_REVIEW.md` records source evidence and branch differences.
- `docs/FILE_STRUCTURE_PLAN.md` maps current paths and conditional future additions.
- `docs/DEPLOYMENT_HANDOFF.md` contains environment and release checks.

The supplied Word planning documents informed the role split. Their historical
folders and feature lists do not override the implemented code or the team's
instruction to preserve completed work. This handout can be shared as PDF;
the Word copy remains editable for names, dates and agreed release decisions.
