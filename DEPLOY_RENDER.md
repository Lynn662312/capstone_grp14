# Run the CareBridge demo on Render

This branch adds deployment configuration only. Render serves the existing
FastAPI API and bundled React website together as one Python web service.
No application source changes or frontend build are required.

## Create the live website

1. Sign in at https://dashboard.render.com/ and connect your GitHub account.
2. Choose **New > Blueprint**, then select `Lynn662312/capstone_grp14`.
3. Select the **deploy/render-demo** branch. Keep `render.yaml` as the
   Blueprint path if Render asks for it.
4. Review the proposed `carebridge-demo` service and confirm the **Free** plan,
   then deploy the Blueprint. The dashboard may label this action **Deploy
   Blueprint** or **Apply**.
5. Wait for the service to become **Live**, then open the HTTPS URL shown on
   its dashboard. Render assigns the actual hostname; do not assume that the
   service name is available as a hostname.

The service's health check is `/api/health`. The homepage and static frontend
are served by the same service. Sign in with the repository's fictional demo
account: `caregiver@demo.local` / `Demo12345!`.

## Demo limits

- This configuration selects Render's free web-service plan. It may sleep
  while inactive, and the first request after sleeping can take longer.
- SQLite is stored at `/tmp/carebridge-demo.db` on the service's temporary
  filesystem. Restarts or redeployments can erase changes. The app recreates
  its demo data on startup. This is suitable for trying the fictional demo;
  persistent data needs a separately configured database or persistent disk.
- Render generates `SESSION_SECRET`; no secret value belongs in Git.
- External LLM access and BGE-M3/pgvector semantic search are not configured.
  Offline retrieval works without a model-provider account.
- Automatic deploys are disabled. Deploy changes manually from Render.

Use fictional data only. The project is an academic demo, as described in
the repository README.

## Equivalent manual service settings

If you prefer **New > Web Service** instead of a Blueprint, select the same
repository and branch and use:

| Setting | Value |
| --- | --- |
| Runtime | Python |
| Root directory | Leave empty (repository root) |
| Instance plan | Free |
| Build command | `pip install -r backend/requirements.txt "numpy>=1.26,<3"` |
| Start command | `uvicorn backend.app:app --host 0.0.0.0 --port $PORT` |
| Health check path | `/api/health` |
| `PYTHON_VERSION` | `3.12.14` |
| `DATABASE_URL` | `sqlite:////tmp/carebridge-demo.db` |
| `DEMO_SEED` | `true` |
| `EMBEDDING_SEARCH` | `false` |
| `SESSION_SECRET` | Use Render's secure random-value generator |

Render supplies `PORT`. Do not set it to a fixed local-development port.

## Local deployment check

With this repository's `.venv` active and Python 3.12 available, run the build
command above. Start the application using the documented start command with
an available `PORT`, a temporary SQLite database, and a generated
`SESSION_SECRET`. Verify `/api/health`, the homepage, static assets, demo
login, authenticated `/api/circles`, and a cited `/api/knowledge/ask` response.
The backend regression suite is `python -m pytest -q backend/tests`.

Local checks do not establish that a Render service has been created. The live
deployment is complete only when Render reports **Live** and its assigned
HTTPS URL passes these checks.
