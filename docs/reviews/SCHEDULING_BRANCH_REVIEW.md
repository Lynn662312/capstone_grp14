# CareBridge scheduling branch review

Reviewed 25 November 2026. This is a source review for role allocation and
deployment planning. It is not a new test run or a claim of a deployed release.

## Reviewed revisions

| Ref | Commit | Relationship |
| --- | --- | --- |
| `roles` | `a469337` | Current checkout; earlier role review covered this code |
| `feature/carebridge-agent-scheduling` | `dc498ef` | Requested scheduling branch; inspected through Git without switching checkout |
| `origin/feature/carebridge-agent-scheduling` | `dc498ef` | Locally stored remote-tracking ref, not a fresh network fetch |
| Common ancestor | `04127fe` | The two branches diverged after this revision |

The scheduling branch adds 36 changed paths relative to the common ancestor.
A direct comparison with `roles` also exposes auth, theme and deployment work
that exists only on `roles`. Absence from scheduling does not mean those
features have never been implemented or should be recreated.

The review read the new backend modules, frontend TSX sources, application
integration changes, tests, seed changes and supporting documentation. Build
outputs/vendor assets were inventoried as artifacts; they were not treated as
new independently authored features. No application, schema initializer,
seed script, test suite or deployment was executed for this review.

## Implemented work to preserve and skip rebuilding

Paths in this table refer to the stated branch, even when absent from the
current checkout. Owners follow the five-role allocation, not authorship.

| Capability | Scheduling branch evidence | Owner and action |
| --- | --- | --- |
| Unified assistant | `backend/assistant.py`; `/api/assistant/chat`; `AssistantDrawer` in `frontend/src/assistant.tsx` | 3 semantics, 1 UI. Implemented; reuse |
| Structured care logs | Medication/incident fields and confirmed drafts in `app.py`; `StructuredLogCard`; editable daily logs | 2 API, 1 UI. Implemented; reuse |
| Patient status | `patient_status.py`, `build_patient_status`, `/api/patient-status/ask`; original-source display | 3 intent/language, 2 queries, 1 UI. Implemented; reuse |
| Facility map and search | `facility_directory.py`, `/api/facilities-map`, `FacilityDirectory`, Leaflet/local basemap, 50 fictional listings | 2 directory, 1 map, 3 chat routing. Implemented; reuse |
| Thread memory | `care_memory.py`; up to three exchanges, seven-day read cutoff, account/circle/thread scope | 3 behavior, 4 privacy. Implemented; reuse |
| Summary and preferences | Thirty-day summary cutoff; separate summary clear; explicit preference drafts, confirm/edit/delete | 3 behavior, 4 privacy. Implemented; reuse |
| Caregiver availability | `care_schedule.py`; multilingual preview, explicit confirmation, grid in `assistant.tsx` | 2 rules, 1 grid, 3 assistant. Implemented; reuse |
| Roster planning | Confirmed availability only, gaps/conflicts, balancing by assigned minutes/counts, owner-only publication | 2 rules, 4 access. Implemented; reuse |
| Partial replanning | Published base plan, selected dates, unchanged shifts preserved, stale-base check | 2 rules, 1 UI. Implemented; reuse |
| Handover | Member-scoped recent observations and local formatted summary | 2 records, 3 invocation, 1 display. Implemented; reuse |
| Care-log schema upgrade | `initialize_schema()` adds medication/incident columns on SQLite/PostgreSQL | 2. Implemented; preserve and validate integration |
| Family examples | `seed_family_demos.py --recent-status`; persistent markers protect existing edits on rerun | 2. Implemented; reuse fictional fixtures |

Relevant existing tests are `test_care_schedule.py`, `test_care_memory.py`,
`test_unified_assistant.py`, `test_patient_status.py`,
`test_facility_directory.py`, and the updated `test_api.py`. They include
cross-account denial, explicit confirmation, retry behavior, memory isolation,
partial replanning and older-record preservation cases. These are source
observations; fresh release results remain to be collected.

## Existing work on roles that scheduling does not contain

| Capability | Evidence on roles | Later integration owner |
| --- | --- | --- |
| Google OAuth and account handoff | `backend/social_auth.py`, auth routes and `test_social_auth.py` | 4, with 1 for UI and 5 for hosted settings |
| Password reset and session invalidation | `backend/password_reset.py`, recovery/session models and `test_password_reset.py` | 4, with 5 for real delivery |
| Theme and navigation refinements | `frontend/theme.js`, glass/theme CSS, updated `app.tsx` | 1 |
| Render configuration | `render.yaml`, `DEPLOY_RENDER.md` | 5 |
| API and team documentation | `docs/`, `scripts/export_openapi.py` | 2 for contracts, all owners for their domains |

The shared application, frontend, i18n and dependency files have changes on
both sides. Integration needs a targeted reconciliation and regression checks.
Replacing whole files with either branch would risk losing finished work.
No merge or conflict resolution is part of this documentation-only update.

## Corrections to the earlier baseline

- Caregiver shift scheduling is implemented. Scheduled email/push reminders
  are a different capability and were not found in these snapshots.
- The scheduling drawer defaults external AI off. Local status lookup,
  facility search and schedule planning do not require model-generated output.
  Generative conversation, log organization and record translation require
  the external AI option; semantic retrieval has separate model/vector needs.
- The earlier `roles` statement that `App.ask` forces LLM use is branch-specific.
  The scheduling UI uses the new drawer and `/api/assistant/chat`.
- Thread clearing, summary clearing and preference deletion already exist on
  scheduling. Full account/care-record deletion is a separate unimplemented
  feature. Expiry cutoffs do not establish a background physical-deletion job.
- Scheduling extends startup schema handling beyond `create_all`, but does not
  supply a general versioned migration framework.
- Both snapshots contain private `Circle`/`Membership` code and a create form.
  A separate public community-circle feature is not established. Community
  creation remains excluded from required work and demos. Preserve the current
  private storage/permission dependencies and use seeded fictional circles.

## Remaining work rather than duplicate features

1. Role 5 records a future integration/release commit that preserves both
   branches. Role 1 reconciles presentation/build differences; Roles 2 to 4
   review their interfaces and schemas.
2. Role 2 documents database compatibility and persistence checks. Existing
   records must survive any later schema/integration work.
3. Role 4 records an access matrix covering ordinary accounts, members,
   owners, admins, drafts, schedules and memory. Review existing controls first;
   add a fix/test only for a demonstrated gap.
4. Role 3 records local and external-AI behavior, model/vector readiness and
   current evaluation results on the eventual release revision.
5. Role 5 records hosted URL, exact deployed revision, selected capabilities,
   startup/static assets, auth delivery, persistence and recovery evidence.

Source presence, validation results, integration status and deployment status
must be tracked separately. No live URL or cloud resource was verified here.

See [team roles](../TEAM_ROLES_AND_RESPONSIBILITIES.md),
[file structure](../FILE_STRUCTURE_PLAN.md), and
[deployment handoff](../DEPLOYMENT_HANDOFF.md).
