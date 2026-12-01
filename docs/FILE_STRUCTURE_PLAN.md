# CareBridge file structure and ownership plan

Updated 25 November 2026. Organize responsibility by domain while keeping
completed code at its existing paths. This plan is based on `roles` at
`a469337` and `feature/carebridge-agent-scheduling` at `dc498ef`.

## What changes now

Only documentation and shareable document exports are added or updated.
No application files, imports, routes, database records, generated browser
bundles, deployment configuration or existing directories are moved, renamed,
deleted or rewritten. No branch merge is performed.

The team can use role ownership immediately without a source restructure.
Creating `role1/` through `role5/` code directories would split shared features
and duplicate existing modules; use domain names when a genuinely new module
becomes necessary.

## Existing paths and accountable owners

This is a map across two branches, not a claim that all paths coexist in the
current checkout. S means scheduling; R means roles; Both means both snapshots.

| Existing path or area | Branch | Owner | Required treatment |
| --- | --- | --- | --- |
| `frontend/src/app.tsx`, `frontend/src/styles.css`, `frontend/i18n.js` | Both | 1 | Keep paths; coordinate shared changes |
| `frontend/src/assistant.tsx`, `frontend/assistant.js` | S | 1 UI; 3 semantics | Already split out; do not create a second assistant UI |
| `frontend/app.js`, `frontend/index.html` | Both | 1 | Keep entry/build paths; reconcile script order only in later integration |
| `frontend/theme.js`, glass/theme CSS | R | 1 | Preserve completed theme/navigation work |
| `frontend/vendor/leaflet/`, local basemap | S | 1 | Keep assets and attribution with the implemented map |
| `backend/app.py` | Both | 2 custodian | Keep application entry point; 3 owns AI sections, 4 auth guards |
| `backend/care_schedule.py` | S | 2 | Reuse availability, planner, publication and handover |
| `backend/facility_directory.py` | S | 2 | Reuse directory models/filtering; 3 invokes it |
| `backend/assistant.py` | S | 3 | Reuse unified orchestration; 2 reviews writes, 4 privacy |
| `backend/care_memory.py` | S | 3 | Reuse memory; 2 reviews schema, 4 access/retention |
| `backend/patient_status.py` | S | 3 | Intent/language logic; 2 owns record queries in app.py |
| `backend/embedding.py`, `backend/agent_tools.py` | Both | 3 | Retain retrieval/tool modules; 2 owns business matching rules |
| `backend/social_auth.py`, `backend/password_reset.py` | R | 4 | Already implemented; reuse during integration |
| `backend/observability.py` | Both | 5 | Preserve runtime metrics/logging; 4 reviews redaction |
| `backend/tests/` | Both | Domain owner | Preserve existing tests; add only missing coverage |
| `scripts/seed_family_demos.py`, database scripts | Both | 2 | Reuse imports; preserve records and seed markers |
| `scripts/evaluate_*.py`, `data/embeddings/`, `data/evaluation/`, `reports/` | Both | 3 | Keep data/report provenance; no regeneration for organization |
| `render.yaml` | R | 5 | Reuse deployment configuration; no duplicate host setup |
| `docs/` | R and this work | All | Keep documentation beside the existing codebase |

## Add files only when a real gap needs one

The following are possible future additions, not folders or source files created
by this change. Check both branches and the selected release before creating
anything. Existing equivalent implementation means **skip the addition**.

| New need if selected | Suggested location | Owner and skip condition |
| --- | --- | --- |
| Security findings/access policy | `docs/security/ACCESS_MATRIX.md`, `docs/security/SECURITY_REVIEW.md` | 4; update equivalent evidence if already present |
| Release-specific observations | `docs/releases/<release-id>.md` | 5; keep revision, URL, results and limitations in one record |
| New security regression case | Existing auth/domain test file; `backend/tests/test_security.py` only for a distinct shared concern | 4 with domain owner; skip covered cases |
| New reusable security control | `backend/security_controls.py` only if a verified gap cannot be handled clearly in existing guards | 4; do not extract working auth merely for folder symmetry |
| New deployment smoke checker | `scripts/check_deployment.py` | 5; create only if current checks do not cover the required release flow |
| New migration tooling | `backend/migrations/` only if a later schema change requires it | 2; preserve existing initialization and data, no empty scaffolding now |
| New UI component for a missing feature | A descriptive module under `frontend/src/`, using the current build model | 1; confirm script/build integration, no framework migration |

Do not add generic care, scheduling, memory, map or auth modules from the old
Word proposal: working equivalents already exist. New imports, entry scripts,
schema changes and deployment edits would be application changes and need a
separate implementation task. This document does not authorize them now.

## Handling a task without disturbing completed work

1. Record the branch and revision. Search the existing source and tests first.
2. Classify it as implemented, implemented on another branch, a demonstrated
   defect, unimplemented scope, or unverified deployment/configuration.
3. For implemented behavior, skip coding. Record ownership and reuse evidence.
   For behavior on another branch, record an integration dependency.
4. For a real gap, identify the smallest affected file/function and its owner.
   Preserve existing paths, API compatibility and data. A necessary change to
   completed behavior belongs in a separate, explicit implementation task.
5. New tests must cover the actual gap. New documentation belongs under `docs/`.
   Do not regenerate outputs or seed a database merely to reorganize files.

## Current documentation layout

```text
docs/
  TEAM_ROLES_AND_RESPONSIBILITIES.md
  ROLE_SELECTION_AND_KICKOFF.md
  DEPLOYMENT_HANDOFF.md
  FILE_STRUCTURE_PLAN.md
  TEAM_SHARING_PACK.md
  share/
    CareBridge_Team_Roles_and_Release_Plan_v2.docx
    CareBridge_Team_Roles_and_Release_Plan.pdf
  reviews/
    ATTACHMENT_REVIEW.md
    SCHEDULING_BRANCH_REVIEW.md
```

Existing architecture, development, contract, milestone, setup and reference
documents remain in place. The group handout summarizes this plan; the Markdown
role and review documents retain the detailed ownership and source evidence.
