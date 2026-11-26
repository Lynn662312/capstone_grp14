# Memora - Taylor's Design School version

This is the standalone school website on branch **TDS**. It runs separately from CareBridge and has its own accounts/database and deployment URL. No merge or PR to `main` is needed to run or deploy it.

## Start on Windows (recommended)

Install Python 3.11 or newer first. From the **repository root**, run:

```powershell
.\start_school.bat
```

You can also double-click `start_school.bat`. It creates `.venv` if missing, installs dependencies, and starts the app. Keep the terminal open. Once it says `Uvicorn running`, open **http://127.0.0.1:8765**. Stop with **Ctrl+C**.

For later starts, skip installation:

```powershell
.\.venv\Scripts\python.exe -m school_demo
```

For automatic reload while editing Python:

```powershell
.\.venv\Scripts\python.exe -m school_demo --reload
```

If port 8765 is in use, run `.\start_school.bat --port 8766` and open http://127.0.0.1:8766.

## macOS / Linux

Run from the repository root:

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r school_demo/requirements.txt
.venv/bin/python -m school_demo
```

No Node.js build, database server, API key, or environment-file setup is needed for the default walkthrough. Do not open `frontend/index.html` directly: authentication and the assistant need the running Python server.

## Accounts and settings

Click the profile icon in the top-right corner, then **Register** to create an account. Registration, password checking, signed sessions and login use the existing CareBridge backend; they are not simulated. Accounts belong to the school database, so an account from the other site will not automatically work here.

The optional **Use the demo account** button signs in through that same API using `caregiver@demo.local` / `Demo12345!`. It does not bypass authentication.

By default, accounts are stored in `school_demo/runtime/school.db`. A generated signing secret is saved alongside it, so accounts and sessions survive local server restarts. This folder is ignored by Git. The older experimental `memora-school.db` is not migrated automatically.

Optional configuration: copy `school_demo/.env.example` to `school_demo/.env`, then edit it. The repository-root `.env` is intentionally ignored by this app. Set `SCHOOL_DATABASE_URL` for a dedicated hosted database. Set `SCHOOL_LLM_API_KEY`, `SCHOOL_LLM_BASE_URL`, and `SCHOOL_LLM_MODEL` together to enable the existing external AI integration; otherwise the assistant uses the backend's offline retrieval/fallback behavior. Restart after configuration changes.

## What is implemented?

| Area | Current behavior |
| --- | --- |
| Home and navigation | School design, three main sections, language selector for navigation |
| Account registration/login | Real shared backend, separate school database |
| New assistant questions | Real shared knowledge API, recent conversation context and source results; optional configured external AI |
| Example chats | Fixed design examples, separate from new API responses |
| Care profile | Saved to the signed-in account database; autofills financial form |
| Find Care | Illustrated map, fixed listings/distances/prices, search history and comparison; not live geocoding or provider matching |
| Financial Assistance | Demo programmes, categories, form, fixed potential matches and application walkthrough; not a real eligibility decision |
| Quick Compare | Working saved-item selection and comparisons using demo care/finance data |
| Saved items and history | Signed-in users: account-specific database storage across devices. Guests: current visit only. |
| File attachment | Displays filename only; file contents are not uploaded or analysed |
| Voice / sharing / app download | Browser-dependent dictation; page links only, not shared private chats; download placeholder |

See [the design requirements map](docs/REQUIREMENTS.md) for coverage and limitations.

## Folder guide

```text
start_school.bat             Windows entry point
render.school.yaml          Separate TDS deployment definition
school_demo/
  README.md                 Start here
  __main__.py               Cross-platform launch command
  config.py                 School-only configuration and runtime paths
  app.py                    FastAPI entry point; allowlisted shared API routes
  requirements.txt          Shared Python dependencies + school requirements
  .env.example              Optional school settings template
  frontend/
    index.html              Page shell
    styles.css              School styling
    js/app.js               UI rendering and interactions
    js/api.js               Adapter to existing knowledge API
    mocks/data.js           Design examples and mock content
    assets/                 Images from the design
  docs/                     Requirements and deployment/merge guidance
  tests/                    Startup, isolation and API smoke tests
  runtime/                  Generated local database/secret (ignored)
backend/                    Shared existing backend; do not copy it
frontend/                   Original CareBridge frontend
```

The shared folders stay at their existing paths so future merges can bring in backend fixes without large rename conflicts. The school entry point remains `school_demo.app:app` for compatibility.

## Troubleshooting

- **"python/py is not recognized"**: install Python with the Windows launcher and reopen the terminal.
- **"No module named school_demo"**: run from the repository root (the folder containing `start_school.bat`).
- **"No module named uvicorn"**: run `start_school.bat` to install dependencies in the correct environment.
- **"Address already in use"**: stop the old server with Ctrl+C, or choose `--port 8766`.
- **Connection refused**: the terminal must still be running; check its error output and use the port it prints.
- **Wrong page / missing styles after an update**: confirm the school URL and hard-refresh with Ctrl+F5.
- **Login fails with an old account**: this database is separate. Register here, or use the seeded demo account.
- **Install fails**: check the network/proxy and the pip error shown in the terminal; rerun the launcher afterward.

## Checks and deployment

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s school_demo/tests -v
```

See [deployment and branch maintenance](docs/DEPLOYMENT.md). The school files must be committed and pushed to `TDS` before Render can deploy them. A local running app is not a public deployment.

## Cloud data storage

Signed-in profiles, saved comparisons, chat histories and care-search histories are stored in the configured database. Login on another device retrieves that account's data. Guest activity lasts only for the current page visit and is not automatically copied into an account. Old browser-only data from earlier prototypes is not silently uploaded.

Wait for **Saved to your account** before closing the page. A persistent error banner appears if saving fails. If another device has updated the same account, the app rejects an outdated write instead of overwriting newer information; copy unsaved changes before refreshing. Storage is limited to 200 chats / 1 MB per account workspace. Uploaded file contents are still not stored.

Hosted deployments require PostgreSQL and a stable signing secret (`SCHOOL_HOSTED=true`). Accounts and workspace data live in `school_private`, outside Supabase's public Data API schema. Public demo accounts are disabled on the hosted version; each TDS user should register their own account. The school website remains an academic prototype; use fictional care-recipient details.
