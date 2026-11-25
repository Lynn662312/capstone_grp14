# CareBridge role selection and release kickoff

Use this sheet to assign the five roles in
[TEAM_ROLES_AND_RESPONSIBILITIES.md](TEAM_ROLES_AND_RESPONSIBILITIES.md) and plan
the hosted release. The application already exists; kickoff establishes
ownership and the next release scope rather than restarting development.

Role 4 owns security, authentication and privacy. Community-circle creation is
outside the current required scope; use existing fictional record fixtures for
care-data demonstrations. The local private care-circle code is implementation
context and does not establish a public community feature.

Use both reviewed baselines: `roles` at `a469337` and
`feature/carebridge-agent-scheduling` at `dc498ef`. The
[branch inventory](reviews/SCHEDULING_BRANCH_REVIEW.md) distinguishes completed
features from integration/configuration work. Skip rebuilding completed work.
The [file structure plan](FILE_STRUCTURE_PLAN.md) keeps existing paths intact.

## Assign owners

Each member selects a first and second preference. Record one primary owner
per role. A backup helps with review and handover; accountability stays with the
primary owner. The recorded primary names below are retained; backup reviewers
and dates are still to be assigned.

| Role | Title | Primary owner | Backup reviewer | First demonstration |
| --- | --- | --- | --- | --- |
| 1 | Frontend and UI Engineer | Kean Fong | Unassigned | Responsive resource browsing and included care-log/task screens |
| 2 | Backend and Database Engineer | Eian | Unassigned | Resource/care API tests, confirmed draft writes and database initialization |
| 3 | AI, RAG and Knowledge Engineer | PF | Unassigned | Knowledge lookup, retrieval/answer sources and a recorded evaluation |
| 4 | Security, Authentication and Privacy Engineer | James | Unassigned | Login, cross-account access denial, reset-token replay rejection and session checks |
| 5 | Deployment, Operations and Integration Engineer | Lynn | Unassigned | Hosted URL, integration checks, persistence and recovery evidence |

Project coordinator: **Unassigned**. The coordinator also holds one technical
role and maintains [MILESTONES.md](MILESTONES.md).

## Decisions to record

| Decision | Baseline or proposed direction | Team result |
| --- | --- | --- |
| Architecture | Existing single FastAPI service serving the React frontend | Pending |
| API agreement | Existing `/api`, snake_case, bearer token and FastAPI `detail` errors | Pending acknowledgment |
| Role 4 scope | Maintain existing auth/recovery; own authorization, privacy controls and verified security gaps | James recorded as primary owner |
| Community-circle creation | Outside the current required feature scope | Excluded from required role demos |
| Release target | Hosted academic demonstration with fictional data | Pending |
| Hosting configuration | Use current Render configuration as the starting point; verify service settings | Pending |
| Release branch and commit | Scheduling and roles diverge; preserve finished work from both, then record a release revision | Pending integration plan |
| Persistence | Decide whether accounts and edits must survive restart/redeploy | Pending |
| AI scope | Scheduling has local tools with external AI off by default; model answers/translation and semantic retrieval need their configured runtimes | Pending release selection |
| Google and password recovery | Role 4 owns behavior/provider requirements; Role 5 configures the host; validate included flows together | Pending |
| New features | Skip existing scheduling, memory, maps, status and auth work; select only demonstrated gaps | No duplicate implementation |
| Integration rehearsal | Account access -> resource browsing -> authorized care records -> assistant -> confirmed action | Pending |

The suggested release goal is to demonstrate the existing care and assistant
flows on the public website. A smaller infrastructure demo can be an interim
checkpoint, but it must not be presented as a completed assistant release.
Review the concrete gaps in [DEPLOYMENT_HANDOFF.md](DEPLOYMENT_HANDOFF.md).

## First work package for each member

| Role | Initial work package | Evidence to bring back |
| --- | --- | --- |
| 1 | Review navigation, resource filters/detail, existing log/task screens and shared UI states | Screen checklist, reproducible UI issues and current bundle/build procedure |
| 2 | Review resource/care APIs, draft writes, database initialization and storage | Endpoint checks, schema/seed plan and database handoff for Role 5 |
| 3 | Review model/vector dependencies, knowledge paths and existing report limitations | Reproducible evaluation plan, runtime requirements and AI release checks |
| 4 | Review auth/recovery, access rules, sessions, model data exposure and logging | Access matrix, auth/security regression evidence and prioritized fixes |
| 5 | Reconcile release settings and apply database/AI/auth runtime requirements | Deployment runbook, environment-name checklist and first hosted smoke results |

Use existing test fixtures and mock providers for independent work. Keep mock
identity overrides in tests; do not introduce authentication bypasses into the
application. Domain owners implement their feature interactions and ask Role 1
for shared presentation review.

## Integration checkpoints

1. **Account and resources:** Role 4 verifies registration/login; Roles 1 and 2
   verify browsing, filtering, details and a navigator result. Role 5 hosts the flow.
2. **Authorized care records:** use seeded fictional records, add/edit a log,
   create/complete a task and refresh. Roles 1 and 2 own the feature; Role 4
   checks cross-account access denial. Circle creation is not a checkpoint.
3. **Assistant and care:** verify a selected knowledge document, a care question,
   recipient separation, and a draft that saves only after confirmation.
   Role 3 owns routing, Role 2 the final write, Role 1 the care confirmation UI,
   and Role 4 authorization/privacy. Role 5 supplies runtime configuration.
4. **Hosted release:** repeat the selected flows on the public URL, verify
   persistence and rehearse recovery. Role 5 records results; feature owners fix
   their own failures.

Include the existing scheduling-branch flow after later integration: confirm
availability, preview a roster, publish as its owner, replan selected dates and
read the handover. Also check separate memory clearing and preference controls.
These are verification checkpoints for implemented features, not new features
assigned to the team.

## Target dates and evidence

These are planning fields, not claims that a milestone has passed. Existing
functionality can be demonstrated without rebuilding it.

| Checkpoint | Required next evidence | Target date |
| --- | --- | --- |
| M0 Ownership and scope | Named owners, agreed current contract, selected release capabilities | Unassigned |
| M1 Domain readiness | One independent demonstration and gap list per role | Unassigned |
| M2 Hosted integration | Public host and first complete account/resource/care flow | Unassigned |
| M3 Release scope complete | Selected features integrated; deferred features listed explicitly | Unassigned |
| M4 Verification | Regression, responsive UI, permissions, AI evaluation and hosted smoke evidence | Unassigned |
| M5 Deployment and handover | Verified URL, persistence result, release record and recovery rehearsal | Unassigned |

Record the chosen dates in [MILESTONES.md](MILESTONES.md), the canonical milestone
tracker, and keep this kickoff sheet as the assignment record.

## Meeting completion

- [ ] Five primary owners and a coordinator are named.
- [ ] Role 4's auth/security implementation scope and Role 5's hosting scope are clear.
- [ ] Community-circle creation is excluded from required demos.
- [ ] Shared-file/function ownership is understood; no folder restructure is required.
- [ ] Deployment scope, storage behavior, providers and release branch are recorded.
- [ ] Every role has an independent demonstration and a next work package.
- [ ] Milestone dates and integration rehearsal dates are recorded.
- [ ] Each blocker has a primary owner and a next action.

No separate testing/documentation-only role is needed. Each member tests and
documents their own work, and Role 5 coordinates the combined release checks.
