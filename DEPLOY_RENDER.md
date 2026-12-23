# Deploy CareBridge to Render at https://carebridge.lime3.dev

CareBridge is **one Python web service**. FastAPI serves the API (`/api/...`)
and the prebuilt React frontend (`/` and `/static/...`) from the same origin.
There is no frontend build step and no separate frontend host.

| Item | Value |
| --- | --- |
| Release branch | `main` (changes arrive through pull requests) |
| Public URL | `https://carebridge.lime3.dev` |
| Blueprint | [render.yaml](render.yaml) (service `carebridge-demo`) |
| Build command | `pip install -r backend/requirements.txt "numpy>=1.26,<3"` |
| Start command | `uvicorn backend.app:app --host 0.0.0.0 --port $PORT` |
| Health check | `/api/health` (runs a database query) |
| Env template | [.env.example](.env.example) |

---

## 0. Before you start

You need:

- Access to the Render account and to `Lynn662312/capstone_grp14` on GitHub.
- Access to the DNS settings for `lime3.dev` (wherever the domain is managed:
  Cloudflare, Vercel, Namecheap, ...).
- The Google OAuth client ID and secret, and the Resend API key, from the
  teammate who set them up (Role 4). Share them through a password manager or
  type them directly into Render. **Never commit them or paste them in chat.**

Render deploys `main`, so changes must be merged there first: push your
branch, open a pull request into `main`, wait for the Security CI check to
pass, and merge.

## 1. (Recommended) Create a PostgreSQL database

Without `DATABASE_URL` the app uses SQLite inside the container. **All accounts
and care data are erased on every restart, redeploy or free-plan sleep.**
Google sign-ups and password resets are pointless without persistent storage.

1. Render dashboard > **New > Postgres**. Same region as the web service.
2. When it is **Available**, copy its **Internal Database URL**
   (`postgresql://...`). The app converts it to the `psycopg` driver itself.
3. Row-Level Security policies are installed automatically on first startup.

Note: Render's free PostgreSQL instance expires after a limited period (30
days at the time of writing; check current Render pricing). Use a paid
instance, or an external PostgreSQL (Neon, Supabase), for a longer-lived demo.

## 2. Create the web service from the Blueprint

**First-time setup:**

1. Render dashboard > **New > Blueprint** > select `Lynn662312/capstone_grp14`.
2. Choose branch **`main`**, Blueprint path `render.yaml`.
3. Render asks for every `sync: false` variable. Fill in:

   | Variable | Value |
   | --- | --- |
   | `DATABASE_URL` | Internal Database URL from step 1 (leave empty only for a throw-away demo) |
   | `GOOGLE_CLIENT_ID` | Google OAuth **Web application** client ID |
   | `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
   | `RESEND_API_KEY` | Resend API key (sending access) |
   | `EMAIL_FROM` | `CareBridge <no-reply@lime3.dev>` (domain must be verified in Resend, step 5) |
   | `LLM_API_KEY` | OpenAI API key (model `gpt-6-luna`), or empty for offline mode |

   These are already set by the Blueprint and need no input:
   `SESSION_SECRET` and `DATA_ENCRYPTION_KEY` (randomly generated),
   `PUBLIC_BASE_URL=https://carebridge.lime3.dev`, `DEMO_SEED=true`,
   `EMBEDDING_SEARCH=false`, `LLM_BASE_URL`, `LLM_MODEL=gpt-6-luna`, `LLM_REASONING_EFFORT=low`,
   `SECURITY_RATE_LIMIT_ENABLED=true`, `PYTHON_VERSION`.
4. Click **Apply / Deploy Blueprint** and wait until the service is **Live**.

**If `carebridge-demo` already exists** (created earlier from `main` or
`deploy/render-demo`):

1. Service > **Settings > Build & Deploy > Branch**: make sure it is `main`.
2. Service > **Environment**: add the variables in the table above *plus*
   `PUBLIC_BASE_URL=https://carebridge.lime3.dev`. Variables marked `sync: false`
   are only prompted when a Blueprint is first created, so they must be added by
   hand here.
3. **Do not regenerate `SESSION_SECRET` or `DATA_ENCRYPTION_KEY`.** A new
   `SESSION_SECRET` signs everyone out; a new `DATA_ENCRYPTION_KEY` makes
   previously encrypted care-log fields unreadable.
4. **Manual Deploy > Deploy latest commit** (auto-deploy is off).

Check the `onrender.com` URL first: `https://<service>.onrender.com/api/health`
should return `{"status":"ok","database":"postgresql",...}`.

## 3. Point carebridge.lime3.dev at Render

1. Service > **Settings > Custom Domains**. `carebridge.lime3.dev` is listed
   from the Blueprint (`domains:`). If not, **Add Custom Domain** > enter it.
2. At the DNS provider for `lime3.dev`, create:

   | Type | Name / Host | Target |
   | --- | --- | --- |
   | `CNAME` | `carebridge` | `<your-service>.onrender.com` (exact value shown by Render) |

   - **Cloudflare:** set the record to **DNS only** (grey cloud) so Render can
     verify it and issue the certificate.
   - **Vercel DNS** (if `lime3.dev` was bought or managed on Vercel): Vercel
     dashboard > **Domains > lime3.dev > DNS Records > Add**, same CNAME.
3. Back in Render, click **Verify**. Render issues the TLS certificate
   automatically. `.dev` domains are HTTPS-only in browsers, so wait until the
   certificate shows **Issued** before testing.

## 4. Google login

In [Google Cloud Console](https://console.cloud.google.com/) > **APIs & Services**:

1. **OAuth consent screen / Branding**: add `lime3.dev` under *Authorized
   domains*; set app name, support email, home page
   `https://carebridge.lime3.dev`.
2. **Credentials** > the CareBridge **Web application** OAuth client >
   **Authorized redirect URIs**, add exactly:

   ```
   https://carebridge.lime3.dev/api/auth/google/callback
   ```

   Keep `http://127.0.0.1:8000/api/auth/google/callback` too for local testing.
3. **Audience**: while the app is in *Testing*, only the listed test users can
   sign in. Add the demo accounts there, or publish the app.

Google login only works on the custom domain (the callback and the sign-in
handoff are bound to `PUBLIC_BASE_URL`), not on the `onrender.com` URL.

## 5. Password-reset email (Resend)

1. [Resend](https://resend.com/) > **Domains > Add domain** > `lime3.dev` (or
   a subdomain such as `mail.lime3.dev`).
2. Add the DNS records Resend shows (DKIM `TXT`, SPF `TXT`/`MX` for the
   bounce subdomain) at the `lime3.dev` DNS provider, then click **Verify**.
3. **API Keys > Create** with *Sending access*. Put it in `RESEND_API_KEY`.
4. `EMAIL_FROM` must use the verified domain, e.g.
   `CareBridge <no-reply@lime3.dev>`. If the domain is not verified, Resend
   only delivers to the Resend account owner's own address.

Reset links are built as `https://carebridge.lime3.dev/#reset-password=...`.

## 6. Verify the live site

| Check | Expected |
| --- | --- |
| `https://carebridge.lime3.dev/api/health` | `{"status":"ok","database":"postgresql",...}` |
| `https://carebridge.lime3.dev/api/auth/providers` | `{"google":{"enabled":true}}` |
| Homepage | Loads over HTTPS, no browser console CSP errors |
| Email login | `caregiver@demo.local` / `Demo12345!` (seeded when `DEMO_SEED=true`) |
| Google login | First sign-in and a repeat sign-in both succeed |
| Forgot password | Real email arrives; link sets a new password; old sessions are rejected |
| Persistence | Create a care-log entry, **Manual Deploy > Restart service**, entry still exists |

If `google.enabled` is `false`, one of these is wrong: `PUBLIC_BASE_URL` is not
exactly `https://carebridge.lime3.dev` (no path, no trailing slash), a Google
variable is empty, or `SESSION_SECRET` is shorter than 32 characters.
If **Forgot password** returns "currently unavailable" (503), `RESEND_API_KEY`
or `EMAIL_FROM` is missing or malformed.

## 7. Updating later

1. Merge the pull request into `main` (CI must pass).
2. Render > service > **Manual Deploy > Deploy latest commit**.

Auto-deploy is off on purpose, so merging alone does not change the live site.

## About Vercel

**Vercel is not needed for this project.** Vercel would only host static files
or serverless functions, while CareBridge needs a long-running Python process
with a database connection, startup seeding and 60-second LLM calls. The
frontend also cannot live on a different origin: the Content-Security-Policy
allows `connect-src 'self'` only, the session cookie is scoped to `/api`, and
CSRF and Google-handoff checks compare against `PUBLIC_BASE_URL`.

Use Vercel only as the **DNS host** for `lime3.dev` if that is where the
domain lives (step 3). If a Vercel project is required anyway, the only safe
setup is a full reverse proxy to Render, e.g. a `vercel.json` with:

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "https://<your-service>.onrender.com/$1" }] }
```

with `carebridge.lime3.dev` attached to the Vercel project instead of to
Render. Every request then passes through an extra hop, and all visitors share
Vercel's addresses for the per-IP login and password-reset rate limits.

## Known limits

- **Free plan sleep:** the service sleeps when idle; the first request can take
  about a minute. SQLite data (if `DATABASE_URL` is empty) is lost each time.
- **Demo accounts on a public site:** `DEMO_SEED=true` creates
  `caregiver@demo.local` and `admin@demo.local` with the public password
  `Demo12345!`. Change those passwords after the first boot, or set
  `DEMO_SEED=false` before inviting real users.
- **Per-IP rate limits behind Render's proxy:** the app deliberately does not
  trust `X-Forwarded-For`, so per-IP limits (25 failed logins, 10 reset
  requests per 15 minutes) see Render's proxy address and are effectively
  shared by many visitors. Per-email limits still apply individually.
- **Semantic search** (`EMBEDDING_SEARCH=true`) needs BGE-M3 (~2 GB RAM),
  pgvector and imported vectors; it does not fit the free plan. See
  [EMBEDDING.md](EMBEDDING.md).

Use fictional data only. This is an academic demo, as described in
[README.md](README.md).
