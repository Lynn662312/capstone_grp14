# CareBridge team roles and responsibilities

Updated 25 November 2026. This is the working five-person division for the
existing CareBridge website. Each role owns implementation, tests and documentation
for a technical domain. Assign people in the
[role-selection sheet](ROLE_SELECTION_AND_KICKOFF.md).

**Role 4 is Security, Authentication and Privacy Engineer.** Authentication
moves from Role 5 to Role 4 so the security role owns working features and
security fixes. **Role 5 is Deployment, Operations and Integration Engineer**
and owns delivery of the verified hosted website.

Community-circle creation is outside the current required scope. Existing
care-log/task screens belong to Role 1, their APIs and storage to Role 2, and
assistant routing to Role 3. Role 4 owns access policy and security controls.

## Branches and completed work

The original review used `roles` at `a469337`. The follow-up also reviewed
`feature/carebridge-agent-scheduling` at `dc498ef`, matching the locally stored
remote-tracking ref on 25 November 2026. The branches have diverged; neither is
the combined release. No branch checkout, merge, source change or deployment
was performed for this documentation update.

**Skip implementation that already exists.** Ownership below means maintenance,
review and evidence collection. It does not authorize rewriting completed work,
moving files or rebuilding a feature under a new name. Keep a passing feature
closed; create a narrowly scoped task only for a demonstrated gap. Test files
being present is not evidence of a fresh passing test run.

Scheduling, handovers, patient status, facility maps, the unified assistant and
three memory layers already have implementation on the scheduling branch.
Google sign-in, password recovery, the newer theme/sidebar and Render setup
already exist on `roles` but are absent from the scheduling branch. Preserve
both sets when a later integration change is undertaken. See the
[branch inventory](reviews/SCHEDULING_BRANCH_REVIEW.md) and
[file structure plan](FILE_STRUCTURE_PLAN.md).

The team assignments currently recorded in the kickoff sheet are Kean Fong
(1), Eian (2), PF (3), James (4) and Lynn (5). Preserve these assignments.

## The five roles

| Role | Title | Accountable outcome | Independent demonstration |
| --- | --- | --- | --- |
| 1 | Frontend and UI Engineer | Responsive shared UI, resource/navigation screens and care-log/task screens | Browse resources and save/edit a fictional care log through the UI |
| 2 | Backend and Database Engineer | Resource and care-data APIs, service matching, confirmed writes and database preparation | Exercise resource filters, log updates and task confirmation using seeded data |
| 3 | AI, RAG and Knowledge Engineer | Knowledge browsing, assistant routing, retrieval, answers with sources and evaluation | Run a fixed question set and explain results, citations and failure cases |
| 4 | Security, Authentication and Privacy Engineer | Account access, authorization, session/recovery security and protection of private data | Sign in, reject another user's record access, and prove reset-token replay/session checks |
| 5 | Deployment, Operations and Integration Engineer | Repeatable hosted deployment, monitoring, integration and recovery | Deploy the selected release, verify its public URL and rehearse recovery |

Project coordination is an additional responsibility held by one of these five
members. It does not replace a technical role. Every member supplies their own
test results, contribution evidence and setup notes; Role 5 coordinates integration.

## Repository baseline

The supplied role documents are planning references. Their proposed folders,
checklists and instructions do not override the current implementation or create
new requirements automatically. This allocation adapts their five-domain idea to
the actual repository.

- The application is one FastAPI service serving both `/api` and the bundled
  React website. Keep the existing architecture and API conventions.
- Most backend features share [backend/app.py](../backend/app.py). Most UI
  features share [frontend/src/app.tsx](../frontend/src/app.tsx).
- `frontend/app.js` is the committed browser build. `frontend/src/features/`,
  `backend/app/care/`, `ai/` and `platform/` from the supplied documents are not
  existing ownership directories. Creating them is not required to split work.
- Logs, tasks, assistant drafts and private favorites have code in this checkout.
  Standalone profile CRUD, log deletion, structured safety checklists and
  scheduled notifications remain proposed enhancements. Caregiver shift
  scheduling is already implemented on the scheduling branch; it is different
  from sending scheduled notifications.
- There is no separate public community-circle feature in the reviewed code.
  The private care-record implementation still contains `Circle`/`Membership`,
  `/api/circles` and `renderCircles`, including a create form. These are source
  observations, not evidence of a community feature on the deployed website.
  Circle creation/member invitation are not required role deliverables or demo
  gates. Existing circle identifiers remain an internal dependency of care APIs;
  use seeded authorized records to test those APIs.
- [render.yaml](../render.yaml) exists. A configuration file alone does not
  prove that a live website or durable database has been verified.

Use the [current contract](API_CONTRACT.md), [architecture](ARCHITECTURE.md) and
[roadmap](ROADMAP.md) when deciding what is implemented. A member taking ownership
of an existing feature is responsible for understanding, improving and validating
it; the assignment does not imply that the member originally wrote it.

## Role 1 Frontend and UI Engineer

Own the shared user experience and resource-facing screens. Establish consistent
navigation, layout, forms, loading states, errors and accessibility so each domain
owner can extend the website without inventing a separate visual system.

Responsibilities:

- Maintain the app shell, sidebar, overview, theme, responsive layouts and
  English, Malay and Chinese interface labels.
- Own resource search/filter controls, resource cards/detail modal, and the
  care navigator UI. The resource screen currently filters fetched data locally;
  keep its behavior aligned with Role 2's server filters.
- Maintain the common `api()` browser helper and TypeScript response interfaces
  with the relevant API owner. Coordinate session transport changes with Role 4.
- Own the resource-management presentation in the admin screen with Role 2.
- Own existing recipient display, daily log entry/history/editing, task lists
  and completion controls, and draft review/confirmation UI with Role 2's APIs.
  Reuse seeded care data; adding community-circle creation is not part of this work.
- Review shared UI changes from Roles 3 and 4. Role 3 implements assistant
  interactions and Role 4 authentication interactions and security behavior.
- Keep the compiled browser bundle synchronized when TypeScript changes.

Primary areas: `frontend/index.html`, `frontend/i18n.js`, `frontend/theme.js`,
`frontend/src/styles.css`, `glass.css`, `theme.css`, and shared portions of
`frontend/src/app.tsx`: `Icon`, `Notice`, `Field`, `CollapsiblePanel`,
`ResourceTile`, `api`, `renderSidebar`, `renderTopbar`, `renderOverview`,
`renderResources`, `renderNavigator` and `renderDetail`; care presentation in
`CareLogDraftCard`, `LogHistoryEntry`, `renderLogs`, task controls and existing
recipient selection. Coordinate assistant-embedded confirmation UI with Role 3.

On the scheduling branch, also own `FacilityDirectory`, `FacilityMap`,
patient-status presentation and the schedule/memory screens in
`frontend/src/assistant.tsx`. Keep `frontend/assistant.js` and `frontend/app.js`
as their existing build outputs. The `AgentPanel`, `App.ask`, glass/theme files
and collapsible sidebar references elsewhere describe `roles`, not the
scheduling snapshot. Shared presentation belongs to Role 1; Role 3 owns
assistant request/result semantics and Role 4 authentication behavior.

First remaining task: record the UI integration differences between the two
branches. Preserve the existing map, grid and assistant; do not recreate them.

Deliverables and completion evidence:

- [ ] Resource search, filters, details and navigation work with agreed fixtures
  and then the real API.
- [ ] Desktop/mobile layouts, keyboard focus, dialogs, language changes and
  light/dark themes are checked.
- [ ] Shared loading, error and empty states are usable.
- [ ] Included care-log/task flows work with seeded authorized data, including
  draft review before saving and clear access-denied states.
- [ ] TypeScript compiles using the command in [DEVELOPMENT.md](DEVELOPMENT.md),
  and the served bundle reflects the reviewed source.

## Role 2 Backend and Database Engineer

Own the common database foundation, resource directory and care-record business
APIs. Role 3 owns AI logic and Role 4 owns authentication and security controls;
Role 2 coordinates schema compatibility across the shared database.

Responsibilities:

- Maintain engine/session setup, shared SQLAlchemy conventions, health checks
  and database initialization. Plan schema changes and migrations when needed;
  `Base.metadata.create_all` is not a migration system.
- Own resource listing/options, server search/filter behavior, guided navigation,
  resource creation/verification and admin overview data.
- Own facility filtering, service matching and appointment-preparation data in
  the agent tools. Role 3 selects the tool; it does not redefine resource rules.
- Maintain resource fixtures and distinguish fictional listings from reviewed
  entries. A `verified` flag must not be presented as clinical validation.
- Own recipient data access, log creation/editing, task creation/completion and
  draft persistence/confirmation. Enforce Role 4's access policy on every relevant
  route and preserve idempotent confirmation and draft expiry.
- Maintain fictional care fixtures and `scripts/seed_family_demos.py`, including
  safe reruns that preserve edited records. These fixtures avoid requiring a
  community creation feature for independent development.
- Prepare the database/schema/seed procedure for deployment. Role 5 provisions
  the hosting environment and applies the agreed configuration.
- Maintain `docs/API_CONTRACT.md` and the OpenAPI snapshot after agreed interface
  changes. Consumers and the affected domain owner review changes together.

Primary areas: `backend/app.py` database setup, `Resource`, `ResourceIn`,
`VerifiedIn`, `res_out`, `resources`, `resource_options`, `navigation`,
`admin_overview`, `admin_create_resource`, `admin_verify_resource`, `health`,
and the resource portion of `seed_demo`; facility/appointment branches of
`run_agent`; service matching in `backend/agent_tools.py`;
`scripts/check_database.py`, `scripts/export_openapi.py`, and database setup notes.
Care areas include `PatientProfile`, `CareLog`, `Task`, `CareLogDraft`,
`AgentDraft`, `DemoFamilySeed`, care response serialization, log/task handlers
and draft confirmation functions. Maintain existing `Circle`/`Membership`
storage compatibility; Role 4 owns the permission helpers and policy.

On the scheduling branch, also own `backend/care_schedule.py`,
`backend/facility_directory.py`, patient-status record queries in `app.py`,
and their business/API tests. Availability confirmation, deterministic roster
planning, owner-only publication, partial replanning and handovers already
exist. Keep these modules at their current paths. Role 3 owns intent routing
and natural-language interpretation; Role 4 reviews access controls.

First remaining task: document how the scheduling schema and the existing
auth schema will coexist in a release database. Scheduling already has
`initialize_schema()` upgrades for medication/incident columns; do not assign
those upgrades as missing. Validate compatibility on a disposable database
in a later integration task without resetting existing records.

Deliverables and completion evidence:

- [ ] Resource filters, options, navigator results and admin operations have
  repeatable API checks, including invalid IDs and permissions.
- [ ] Included log/task APIs work with seeded records; repeated draft confirmation
  creates one final item, and expired/invalid requests are handled.
- [ ] Database initialization and the selected seed procedure are documented.
- [ ] Schema changes preserve existing accounts, care records and AI data.
- [ ] Deployment database connectivity and persistence are checked with Role 5.
- [ ] Current API documentation matches implemented routes. Resource details
  currently use fetched records; do not claim a separate detail endpoint exists.

## Role 3 AI RAG and Knowledge Engineer

Own the Knowledge Assistant and Care Agent orchestration, knowledge content flow,
retrieval, model integration and evaluation. Explain what the system retrieved,
what the model generated and which limitations remain.

Responsibilities:

- Maintain `/api/knowledge`, `/api/knowledge/ask`, knowledge administration,
  conversation state, source presentation and selected-document lookup.
- Own bounded tool selection, context/language handling, clarification limits,
  long-term summaries and explicit record-translation behavior.
- Own BGE-M3 preparation, vector compatibility/import validation, retrieval and
  LLM configuration requirements. Provide Role 5 with measured runtime needs.
- Maintain the agent's favorites/feedback mechanism, with Role 2 reviewing
  resource matching and Role 4 reviewing access to care records.
- Preserve the boundary between requesting a task/log draft and saving a final
  record. Role 2 owns persistence and confirmation rules; Role 4 reviews
  authorization and privacy.
- Maintain knowledge datasets, sources, evaluation scripts and reports. Report
  failed requests and incomplete human review alongside successful metrics.
- Verify supported multilingual cases, grounding/citations, unavailable-provider
  behavior, urgent-message handling and separation between care recipients.

Primary areas: AI/knowledge models and functions in `backend/app.py`, including
`ask`, `request_llm`, `decide_retrieval`, `generate_llm`, `generate_chat`,
`search_knowledge_database`, translation/memory helpers and `run_agent`
orchestration; `backend/embedding.py`, AI portions of `backend/agent_tools.py`,
`backend/mock_data.py`; `AgentPanel`, `ChatToolResult`, `App.ask`,
`renderKnowledge` and knowledge administration UI; `scripts/embedding_cli.py`,
`scripts/evaluate_*.py`, knowledge/vector/evaluation data and `reports/`.

On the scheduling branch, own `backend/assistant.py`, `backend/care_memory.py`,
`backend/patient_status.py` intent/language interpretation, and assistant
semantics in `frontend/src/assistant.tsx`. Role 2 reviews database writes and
schema; Role 1 reviews shared UI; Role 4 reviews privacy and authorization.
Three-layer memory, preference confirmation/edit/delete, thread/summary
clearing and local routing already exist. The unified drawer defaults
`useAi` to false. Record lookup, facility filtering and deterministic scheduling
can run locally; model-generated answers/organization/translation require the
external AI setting, and semantic retrieval needs its model/vector setup.

First remaining task: verify these existing paths after branch integration and
record provider-off/provider-on behavior. Do not build a second assistant or
memory service.

Deliverables and completion evidence:

- [ ] Selected knowledge documents and retrieved methods return traceable sources.
- [ ] AI and retrieval configuration is validated on the selected release host.
- [ ] A repeatable evaluation records the dataset, model/version, successful
  requests, errors and human-review status.
- [ ] Tests cover routing, context separation, citations, clarification and
  provider failure. Synthetic scores are not described as clinical accuracy.
- [ ] Role 2's draft-confirmation rules and Role 4's access controls remain
  enforced when invoked through the assistant.

The SQL `knowledge` seed in `backend/mock_data.py` and the 50 canonical vector
methods selected from `data/mock/tutorials.jsonl` are separate content paths.
Loading one does not automatically initialize the other.

## Role 4 Security Authentication and Privacy Engineer

Own the account-access implementation and application security controls. This is
a coding role with independent deliverables: authentication/recovery flows,
permission checks, security fixes and regression tests. It is not a general
testing role or a claim of formal security/privacy certification.

### Authentication and session security

- Maintain email registration/login, password hashing/verification, bearer
  sessions, current-user checks, Google OAuth and password recovery.
- Own authentication UI behavior with Role 1 reviewing common presentation.
- Maintain reset-token expiry, one-use handling, request throttling and session
  invalidation. Review registration/login validation and abuse controls;
  additional throttling or server-side logout would be future implementation.
- Document that current sign-out only removes the browser token. Do not claim
  individual-session revocation on logout is already implemented.
- Resolve the Gmail/Resend setup mismatch with Role 5: the current delivery
  adapter supports Resend; Gmail delivery would require separate code.

### Authorization and API protection

- Define who can read/change each protected object: caregiver data, logs, tasks,
  drafts, favorites, saved summaries, conversations and admin operations.
- Maintain shared guards and identity checks. Roles 2 and 3 apply those controls
  in their domain routes and review any policy change with Role 4.
- Test anonymous requests, another ordinary account, altered object IDs, wrong
  draft owners, role escalation and admin-only operations.
- Resolve the existing policy difference between `require_member` (which
  permits an admin override) and `agent_member` (which requires membership).
  Agree the intended policy, implement any chosen fix and test affected routes.
- Review validation and unsafe rendering/query handling with the feature owners.
  Turn findings into scoped fixes and regression tests, not just a checklist.

### Privacy and security verification

- Map private data through browser storage, the database, logs and external AI.
  Check that tokens, credentials and private record contents do not leak into
  error responses, URLs, observability output or unrelated accounts.
- Review record-translation consent and data minimization with Role 3.
  Current explicit translation can send selected record fields to the model;
  ordinary care-record retrieval should not silently do the same.
- Review retention/deletion requirements for saved summaries and records.
  On `roles`, clear-chat preserves saved summaries. The scheduling branch
  already supports separate thread/summary clearing and preference editing/
  deletion. Its 7-day thread and 30-day summary cutoffs limit reads, with cleanup
  occurring on relevant writes; they are not a scheduled physical purge.
  Full account/care-record deletion is a separate, unimplemented scope.
- Maintain a security issue register with evidence, impact, owner, fix and
  retest result. Review dependency findings with Role 5 and the relevant owner.
- Verify a fictional-data-only demo release with Role 5, including deliberate
  handling of publicly known demo/admin credentials. Do not treat demo accounts
  as suitable for a release holding private user data.

Primary areas: auth/security models and handlers in `backend/app.py`,
`pass_hash`, `pass_ok`, `token_for`, `current_user`, `admin_user`,
`require_member`, `agent_member`, OAuth handoffs, recovery tokens and guards;
`backend/social_auth.py`, `backend/password_reset.py`;
authentication actions and `renderLogin` in `frontend/src/app.tsx`;
`backend/tests/test_social_auth.py`, `backend/tests/test_password_reset.py`,
and authorization/privacy tests in `backend/tests/test_api.py`.
Review privacy-sensitive logging in `backend/observability.py` with Role 5.

For the scheduling branch, review member-only patient status, memory scopes,
availability workflow ownership and owner-only roster publication. Preserve
the existing negative tests in `test_care_schedule.py`, `test_care_memory.py`,
`test_patient_status.py` and `test_unified_assistant.py`. Google/reset modules
and their dedicated tests exist only on `roles` among the reviewed snapshots;
reuse them in later integration instead of rebuilding them.

First remaining task: produce the access/privacy matrix across both branches,
record any reproducible gap and its evidence, then own any scoped security fix
selected for a later implementation task. No new security source file is needed
just to assign the role.

Deliverables and completion evidence:

- [ ] A documented access matrix covers each protected feature and admin policy.
- [ ] Login/current-user/recovery flows work independently with fictional accounts
  and mocked external providers, including invalid and expired credentials.
- [ ] Tests reject cross-account access and unauthorized admin operations.
- [ ] Reset-token replay, expired links, session invalidation and draft ownership
  checks have reproducible evidence.
- [ ] Security findings have implemented fixes and regression coverage, or an
  explicitly recorded disposition before release.
- [ ] Privacy checks cover browser state, logs, model payloads and chat clearing.
- [ ] Included Google and recovery flows pass real hosted checks with Role 5.
- [ ] A release security report lists what was checked and what remains unresolved.

A useful independent demo is: log in as test user A, access A's seeded record,
attempt the same request as test user B and receive a denial, then demonstrate
password-reset one-use and session invalidation. No community creation feature
or external AI is required for the core demonstration.

## Role 5 Deployment Operations and Integration Engineer

Own delivery and operation of the website on its target host. Deployment is a
required project outcome with a verified public URL and repeatable recovery.
Use the [deployment handoff](DEPLOYMENT_HANDOFF.md) for release tasks and gates.

Responsibilities:

- Own Render settings, the release branch/commit, build/start commands, public
  URL, HTTPS hosting, environment configuration and deployment verification.
- Coordinate database provisioning/persistence with Role 2 and model/vector
  runtime preparation with Role 3. Role 2 supplies fictional care fixtures.
- Apply Role 4's authentication configuration and security requirements to the
  host; Role 4 owns auth code, callback/recovery behavior and access policy.
- Maintain runtime logging/metrics, troubleshooting, backup/restore instructions
  and application rollback procedures. Role 4 reviews sensitive-data exposure.
- Coordinate regression and cross-module checks, assign domain defects to their
  owners and retain the hosted evidence and known limitations.
- Maintain reproducible local/staging setup. A CI pipeline may be a scoped
  improvement; none is claimed as implemented by these role documents.

Primary areas: `render.yaml`, environment/dependency/startup configuration,
`backend/observability.py` runtime setup, startup/static-serving integration,
`scripts/database.ps1`, `scripts/check_web_port.ps1`, and deployment,
architecture and operational documentation. Authentication source ownership is
Role 4; Role 5 is responsible for its hosted configuration and integration.

First remaining task: record the release integration plan and target commit.
`feature/carebridge-agent-scheduling` does not contain `render.yaml`, the
Google/reset modules or `docs/`. Reuse the existing deployment work on `roles`
when integrating, and include scheduling's assistant bundle, map assets and
schema setup. Do not replace one branch's whole application with the other.

Deliverables and completion evidence:

- [ ] The selected branch/commit builds and serves the UI, assets and healthy API
  through the recorded public HTTPS URL.
- [ ] Environment/database/model requirements from Roles 2 to 4 are configured
  and verified without committing secret values.
- [ ] Selected flows pass on the hosted website, with Role 4 recording auth and
  security results and each feature owner confirming its domain.
- [ ] Storage behavior is checked after restart/redeploy; backup/recovery is
  exercised if persistent accounts/records are promised.
- [ ] Assistant behavior is verified when included, beyond a health check.
- [ ] Release record, known limitations, monitoring and repeatable deployment/
  recovery steps are handed to the team.

## Ownership inside shared files

Custodians coordinate shared-file changes; they do not own every feature in the
file. Make focused changes on feature branches, identify the functions being
changed, and ask the affected owner to review interface changes. No source-file
split is required by this document.

| Shared area | Custodian | Domain ownership and required coordination |
| --- | --- | --- |
| `backend/app.py` | Role 2 | Resource/care APIs and database: 2; AI: 3; auth/security guards: 4; runtime integration: 5 |
| `frontend/src/app.tsx` | Role 1 | Shared/resource/care UI: 1; assistant/knowledge UI: 3; authentication behavior/UI: 4 |
| `frontend/src/assistant.tsx` on scheduling | Role 1 | Schedule/memory presentation: 1; assistant semantics: 3; API contracts: 2; privacy/consent: 4 |
| `backend/care_schedule.py`, `backend/facility_directory.py` on scheduling | Role 2 | Business rules/storage: 2; conversational invocation: 3; authorization: 4 |
| `backend/assistant.py`, `backend/care_memory.py`, `backend/patient_status.py` on scheduling | Role 3 | Routing/language/memory behavior: 3; schema and care-data writes: 2; privacy/access: 4 |
| `frontend/app.js` | Role 1 | Generated from the combined TSX source; each UI change includes a current build, with final merge/build coordinated by 1 |
| `backend/agent_tools.py` and `run_agent` | Role 3 | Routing/retrieval: 3; resource/care business data and confirmed writes: 2; authorization/privacy: 4 |
| Admin console | Role 1 | Resource presentation: 1 and API: 2; knowledge content/UI: 3; shared permission gate: 4 |
| Shared schema and startup seeding | Role 2 | Each role owns its domain models/fixtures; 2 reviews compatibility and 5 reviews hosted initialization |
| `backend/tests/test_api.py` | Role 2 | Each feature owner maintains its assertions; 5 coordinates the complete regression run |
| Synthetic patient/history datasets | Role 3 | 3 maintains evaluation links/labels; 2 owns care fixtures and family imports; 4 reviews isolation |
| `docs/API_CONTRACT.md`, `docs/api/openapi.json` | Role 2 | Affected producers and consumers review behavior changes |
| Auth modules, auth tests and `docs/setup/AUTHENTICATION.md` | Role 4 | 4 implements and tests account/security behavior; 5 configures and verifies the host |
| `backend/observability.py` | Role 5 | 5 owns runtime logging/metrics; 4 reviews redaction and protected access |
| `docs/ARCHITECTURE.md`, runtime/deployment guides | Role 5 | All roles supply their dependencies and limits |
| Role selection and milestone tracking | Project coordinator | Every role reports its own evidence and blockers |

The main handoffs are: Role 1 consumes Role 2's resource/care APIs; Roles 2 and 3
use Role 4's authenticated identity and access rules; Role 3 invokes Role 2's
confirmed-write functions; Role 5 configures and verifies the complete release.
Future profile/checklist/reminder features, if selected, use Role 1 for UI,
Role 2 for business APIs, Role 4 for access/privacy and Role 5 for delivery jobs.

## Work that should happen first

1. Assign one primary owner per role and choose a release scope/date using the
   [selection sheet](ROLE_SELECTION_AND_KICKOFF.md).
2. Each owner demonstrates the current implementation and records gaps before
   selecting enhancements. Keep existing working behavior as the baseline.
3. Role 4 starts the account/access review while Role 5 begins hosted readiness;
   Roles 2 and 3 supply database and AI requirements.
4. Integrate account access and resource browsing, then care records/tasks, then
   assistant retrieval and confirmed actions.
5. Complete the deployment evidence before calling the website delivered.

Before opening any task, consult the branch inventory. Mark existing capability
as implemented and skip rebuilding it. Review/integration evidence is separate
from feature implementation. The future file plan is additive and does not
require a source move, rename, API change or new directory for each person.
