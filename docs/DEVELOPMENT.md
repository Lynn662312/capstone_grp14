# Full-stack development workflow

Use the existing `backend/`, `frontend/`, `scripts/` and `data/` layout. The
[five technical roles](TEAM_ROLES_AND_RESPONSIBILITIES.md) divide work by domain
and function inside this layout. The actual API entry point is `backend/app.py`;
the old proposed `backend/app/` package tree is not required.

Role 2 coordinates shared backend/database changes and Role 1 coordinates the
shared frontend and compiled bundle. Feature owners maintain their own tests
and documentation. Role 4 owns authentication, shared access controls, privacy
checks and security fixes. Existing care-log/task UI belongs to Role 1 and its
APIs/storage to Role 2; community-circle creation is not a required work item.
Role 5 coordinates integration and the
[deployment handoff](DEPLOYMENT_HANDOFF.md); each domain owner fixes its own
release defects. Review interface changes with affected producers and consumers.

Work on a feature branch. Keep `.env` local, use fictional test data and keep
API changes explicit and reviewable.

Use the current code/project as the baseline when adapting supplied documents.
Record unimplemented features in [ROADMAP.md](ROADMAP.md) and implement them
incrementally. A planned feature is not a current failure or a reason to
change working interfaces to match an older draft.

## Run and test

Check the [branch inventory](reviews/SCHEDULING_BRANCH_REVIEW.md) first.
Scheduling at `dc498ef` and roles at `a469337` contain different completed work.
Skip duplicate implementation and preserve existing files. Their future
integration is separate from this documentation-only change.

From the repository root with a Python 3.11+ virtual environment active:

```bash
python -m pip install -r backend/requirements.txt pytest "numpy>=1.26,<3"
python -m uvicorn backend.app:app --host 127.0.0.1 --port 8000
python -m pytest -q backend/tests
```

Copy `.env.example` to `.env` for Google/email configuration. Match the browser
origin to `PUBLIC_BASE_URL`; see [authentication setup](setup/AUTHENTICATION.md).

When editing TypeScript, rebuild and commit `frontend/app.js` (TypeScript
5.9.3 was used during development):

```bash
tsc frontend/src/app.tsx --target ES2019 --module none --jsx react --jsxFactory h --lib es2020,dom --strict --skipLibCheck --outDir frontend
```

On the scheduling branch, app.tsx references `assistant.tsx`; retain both
`frontend/app.js` and `frontend/assistant.js` outputs and the existing script
order in index.html. Do not rebuild bundles for documentation-only changes.

## Documentation and UI checks

The running API exposes `/docs` and `/openapi.json`. Refresh the committed
schema with `python scripts/export_openapi.py` after changing routes/models.
Update `docs/API_CONTRACT.md` for behaviour changes; do not list proposed
endpoints as already implemented.

The committed contract/schema in the roles checkout does not yet describe the
scheduling branch's new assistant, memory, facility-map, patient-status and
schedule endpoints. Use the branch source as evidence until later integration
updates the contract. The scheduling branch also lacks the export script;
reuse the existing documentation tooling from roles rather than duplicating it.

Exercise desktop/mobile navigation, sidebar and panel collapse/expand, email
registration/login, recovery forms, invalid/expired links and translations.
Mock-provider tests do not establish live Google or email delivery readiness;
those need configured external accounts and a deployed-host check.
