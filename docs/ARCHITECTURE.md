# Current system architecture

CareBridge is a single full-stack academic demo. The standard workflow does
not require separate frontend, AI or authentication services.

This layout is the adopted architecture. Uploaded directory/module proposals
are adapted to the existing project as features are developed; they do not
require a restructuring of working code. Planned enhancements are listed in
the [roadmap](ROADMAP.md).

```mermaid
flowchart LR
  Browser[React / TypeScript browser UI] --> API[FastAPI application]
  API --> DB[SQLAlchemy: SQLite or PostgreSQL]
  API --> Google[Optional Google OIDC]
  API --> Resend[Optional Resend reset emails]
  API --> Agent[Authorized tools and retrieval]
  Agent --> DB
  Agent --> LLM[Optional external language model]
```

## Implemented layout

- `frontend/src/app.tsx`: navigation, account/recovery forms, care workflows
  and assistant presentation. `frontend/app.js` is its committed browser build.
- `frontend/src/styles.css`, `glass.css`, and `frontend/i18n.js`: styling,
  responsive/collapsible UI and English/Malay/Chinese labels.
- `backend/app.py`: database models, bearer sessions, API routes, password
  recovery, permission checks and fictional demo seeding.
- `backend/social_auth.py`: Google-only OIDC with Authlib, PKCE, state, nonce
  and verified signed ID tokens.
- `backend/password_reset.py`: fixed-destination Resend HTTPS email delivery.
- `backend/agent_tools.py`, `embedding.py`, `mock_data.py`: care tools,
  optional semantic retrieval and synthetic datasets.
- `backend/tests/`, `scripts/`, `data/`, `reports/`: regression/evaluation,
  imports, synthetic data and example reports.

## Authentication and recovery

Email login returns `{user, token}`. The existing browser flow stores its
bearer JWT in local storage. Protected operations check user identity and
required circle membership or administrator permission.

Google first sign-in creates a caregiver identity. Repeat sign-in uses its
provider subject, not a mutable email address. Email collisions do not silently
merge accounts. A 60-second single-use database handoff transfers the app
session without application tokens in callback URLs. Apple is unsupported.

Reset requests respond generically for existing, unknown and Google-only
accounts. Local password accounts receive a one-use link expiring in 15
minutes. The database stores a token hash. The email link uses a URL fragment,
which the frontend clears before making API calls. Reset invalidates other
links, pending handoffs and bearer sessions, including legacy JWTs without a
session-version claim.

Delivery runs in an application background task, not a durable queue. A
stopped process can interrupt it. Failures are logged without recipient,
token or provider-body details, and an unsent token is invalidated.

## Storage and scope

SQLite is the default; PostgreSQL is optional via `DATABASE_URL`. BGE-M3 search
also requires the setup in [EMBEDDING.md](../EMBEDDING.md). Existing startup
`Base.metadata.create_all` adds missing auth/recovery/security tables without
altering existing user columns. This is not a general migration system.

The free Render setup stores SQLite on a temporary filesystem. Persistent
accounts/records require a separately configured database or persistent disk.

The API uses `/api`. Demo data is not clinically verified production content.
Professional verification, safety-checklist CRUD and scheduled reminders from
the draft are not implemented. See the [review](reviews/ATTACHMENT_REVIEW.md).
