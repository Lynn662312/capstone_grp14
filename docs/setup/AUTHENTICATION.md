# Google login and password recovery

Role 4 owns authentication/security implementation and verification. Role 5
applies the required configuration to the deployment environment.

Apple login/registration is removed. Email/password and Google remain; Google
appears below the email form. Google-only accounts should continue with Google,
not enter their Google password into CareBridge's email form.

## Environment

Copy `.env.example` to the ignored `.env` locally, or use the Render service's
**Environment** settings. Restart/redeploy after changes.

The checked-in `.env.example` currently contains a proposed Gmail delivery
configuration. The implemented `backend/password_reset.py` uses Resend and does
not read the Gmail delivery variables. Use the supported variables below for
the current code; Role 4 defines the supported adapter requirements and Role 5
reconciles hosted configuration and the template before release. See the
[deployment handoff](../DEPLOYMENT_HANDOFF.md).

| Variable | Purpose |
| --- | --- |
| `PUBLIC_BASE_URL` | Exact browser origin: `http://127.0.0.1:8000` locally, actual HTTPS origin on Render; no path |
| `SESSION_SECRET` | Secure random secret, at least 32 characters; retain Render's generated value |
| `GOOGLE_CLIENT_ID` | Google OAuth web application client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth web application client secret |
| `RESEND_API_KEY` | Resend API key with sending permission |
| `EMAIL_FROM` | Resend-verified sender, e.g. `CareBridge <no-reply@your-domain.example>` |

Never commit secret values or send them in chat. A Google API key, service
account or Google password cannot replace web OAuth credentials. Google login
credentials also do not grant this app permission to send email.

## Google

1. Configure branding, audience and consent in
   [Google Cloud Console](https://console.cloud.google.com/).
2. Create a **Web application** OAuth client. Add test users if in testing.
3. Register `https://YOUR-HOST/api/auth/google/callback` as the exact authorized
   redirect URI, with your real origin.
4. Set the client ID/secret and matching `PUBLIC_BASE_URL`; restart.
5. Test first and repeat sign-in. `/api/auth/providers` reports configuration
   presence, not live credential validity.

Local testing can register `http://127.0.0.1:8000/api/auth/google/callback`.
Do not mix `localhost` and `127.0.0.1` across browser and provider settings.
Google requests only `openid email profile`; state, PKCE, nonce, issuer,
audience, signature and expiry are checked. Existing email accounts are not
silently linked to new Google identities; use their existing login method.

## Password-reset email

1. Configure [Resend](https://resend.com/), verify a sender/domain and create a
   sending API key. A test sender may only send to the account owner's verified
   address; use a verified domain for other recipients.
2. Set `RESEND_API_KEY`, `EMAIL_FROM`, and the real `PUBLIC_BASE_URL`; restart.
3. Use **Forgot password?** for an email/password account you control. Receive
   the message and follow its link to set and confirm a new password.

Delivery uses `https://api.resend.com/emails`, without SMTP. Restricted cloud
egress must allow that host and Google OIDC destinations for live tests.

## Behaviour and limits

- Known, unknown and Google-only addresses receive the same generic response.
  Reset is only for accounts with a local password.
- Missing delivery configuration returns 503 for every valid address; the UI
  reports unavailable rather than claiming to send email.
- Limits are three requests/address and ten/server-observed client address
  per 15-minute window. Forwarding-header trust belongs in host/proxy settings.
- Links use a 256-bit random token stored as a hash, expire in 15 minutes,
  and can be used once. The token is in the URL fragment, cleared by the UI
  before API calls, so it is not sent as an HTTP query/referrer.
- New passwords are 8–128 characters. Reset invalidates other links, pending
  handoffs and existing bearer sessions, including older tokens. Sign in again
  with the new password.
- Email runs in a background task, not a durable queue. Delivery failures are
  logged without recipient/token/provider-body details; an unsent link is
  invalidated. Check provider delivery logs if no message arrives.
- Tests use signed Google test tokens and captured/mock email, not your live
  external accounts. Real credentials and a verified sender are still needed.
- If temporary SQLite is selected, accounts can be lost on restart/redeploy.
  The current Blueprint asks for `DATABASE_URL` separately; verify the selected
  storage rather than assuming the older SQLite setup is still in use.
