# TDS deployment

## Live service

- Website: https://memora-school-demo-lnoi.onrender.com
- Render service: https://dashboard.render.com/web/srv-dc3us12jnfac73avqhsg
- Supabase database: https://supabase.com/dashboard/project/oztgsjxllgaoisejxirw
- First verified deployment: `eb64304` from `TDS` (26 November 2026).

TDS users should open the website, click the profile icon, and register their own accounts. Login on another device restores their profile, saved items, chats and care-search history. Website data is separate from CareBridge. Changes to the local website do not publish until the TDS branch is pushed and the school Render service is manually deployed.

The school app deploys from **TDS**, using **render.school.yaml**, to its own Render service. The main CareBridge service remains on main.

- Build: `pip install -r school_demo/requirements.txt`
- Start: `uvicorn school_demo.app:app --host 0.0.0.0 --port $PORT`
- Health: `/api/health`
- Region: Singapore
- Database: dedicated Supabase project `memora-tds` (Singapore), private schema `school_private`

## Required hosted environment

Set `SCHOOL_HOSTED=true`, `SCHOOL_DEMO_SEED=false`, a stable generated `SCHOOL_SESSION_SECRET`, and the secret `SCHOOL_DATABASE_URL` (PostgreSQL session-pooler connection with SSL). These values belong in Render's environment settings, never in Git. The Blueprint prompts for the database URL and generates the signing secret. The app converts plain PostgreSQL URLs to the psycopg SQLAlchemy driver.

The app refuses hosted startup with SQLite or a missing signing secret. Accounts, profiles, saved items, chats and search histories persist in PostgreSQL across Render restarts. Database schema initialization is idempotent. Care Assistant uses browser-side mock answers. External AI keys are ignored, and the knowledge API is not exposed. Publicly known demo accounts are disabled.

Use a dedicated database login with USAGE and CREATE permissions on `school_private`. Keep that schema out of Supabase Data API exposed schemas. All app authorization is performed by FastAPI using the existing signed account tokens. Clients never receive the database password.

Free hosting can sleep and has account-wide usage limits; the database can pause for inactivity. These limits can temporarily make the website unavailable. Do not substitute Render's temporary free Postgres database for long-term storage without considering its expiry. No paid upgrade is authorized.

## Updating

Commit and push school changes to TDS. Deployment is manual (`autoDeployTrigger: off`). Trigger a deploy for the school service only. Verify health, registration/login, profile save and retrieval in a second browser, and preservation across a restart before sharing its URL.

## Future branch merges

Keep `backend/`, original `frontend/`, and `data/` in their existing locations. The school adapter imports shared handlers; it does not duplicate authentication. Commit local work before merging another branch into TDS, review endpoint/model changes, and rerun `python -m unittest discover -s school_demo/tests -v`. Bringing fixes into TDS does not require a PR from TDS to main.

Run the two apps in separate processes. Do not blanket-resolve merge conflicts with ours/theirs, copy the main site's database credentials, or point its service at TDS.
