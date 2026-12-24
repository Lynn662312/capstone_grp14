# Deploy CareBridge to Render at https://carebridge.lime3.dev / 将 CareBridge 部署到 Render（https://carebridge.lime3.dev）

[English](#english) · [中文](#中文)

## English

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

### 0. Before you start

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

### 1. (Recommended) Create a PostgreSQL database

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

### 2. Create the web service from the Blueprint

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

### 3. Point carebridge.lime3.dev at Render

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

### 4. Google login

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

### 5. Password-reset email (Resend)

1. [Resend](https://resend.com/) > **Domains > Add domain** > `lime3.dev` (or
   a subdomain such as `mail.lime3.dev`).
2. Add the DNS records Resend shows (DKIM `TXT`, SPF `TXT`/`MX` for the
   bounce subdomain) at the `lime3.dev` DNS provider, then click **Verify**.
3. **API Keys > Create** with *Sending access*. Put it in `RESEND_API_KEY`.
4. `EMAIL_FROM` must use the verified domain, e.g.
   `CareBridge <no-reply@lime3.dev>`. If the domain is not verified, Resend
   only delivers to the Resend account owner's own address.

Reset links are built as `https://carebridge.lime3.dev/#reset-password=...`.

### 6. Verify the live site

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

### 7. Updating later

1. Merge the pull request into `main` (CI must pass).
2. Render > service > **Manual Deploy > Deploy latest commit**.

Auto-deploy is off on purpose, so merging alone does not change the live site.

### About Vercel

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

### Known limits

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

---

## 中文

CareBridge 是**一个 Python 网页服务**。FastAPI 在同一个源地址下同时提供 API（`/api/...`）
和预先编译的 React 前端（`/` 及 `/static/...`）。没有前端编译步骤，也没有单独的前端主机。

| 项目 | 值 |
| --- | --- |
| 发布分支 | `main`（修改通过 Pull Request 合并） |
| 公开网址 | `https://carebridge.lime3.dev` |
| Blueprint | [render.yaml](render.yaml)（服务名 `carebridge-demo`） |
| 构建命令 | `pip install -r backend/requirements.txt "numpy>=1.26,<3"` |
| 启动命令 | `uvicorn backend.app:app --host 0.0.0.0 --port $PORT` |
| 健康检查 | `/api/health`（会执行一次数据库查询） |
| 环境变量模板 | [.env.example](.env.example) |

### 0. 开始之前

需要：

- Render 账号以及 GitHub 上 `Lynn662312/capstone_grp14` 的访问权限。
- `lime3.dev` 的 DNS 设置权限（域名所在的服务商：Cloudflare、Vercel、Namecheap 等）。
- 由负责配置的组员（角色 4）提供的 Google OAuth 客户端 ID、密钥以及 Resend API 密钥。
  请通过密码管理器共享，或直接填入 Render。**切勿提交到仓库或贴在聊天中。**

Render 部署的是 `main`，所以修改必须先合并到 `main`：推送分支，向 `main` 开 Pull Request，
等待 Security CI 检查通过后再合并。

### 1.（推荐）创建 PostgreSQL 数据库

如果没有设置 `DATABASE_URL`，应用会在容器内使用 SQLite。**每次重启、重新部署或免费方案休眠后，
所有账号和护理数据都会被清空。** 没有持久存储，Google 注册和密码重置都没有意义。

1. Render 控制台 > **New > Postgres**，选择与网页服务相同的区域。
2. 状态变为 **Available** 后，复制其 **Internal Database URL**（`postgresql://...`）。
   应用会自行转换为 `psycopg` 驱动。
3. 行级安全（Row-Level Security）策略会在首次启动时自动安装。

注意：Render 免费 PostgreSQL 实例有使用期限（撰写时为 30 天，请以 Render 当前价格说明为准）。
如需较长时间的演示，请使用付费实例或外部 PostgreSQL（Neon、Supabase）。

### 2. 用 Blueprint 创建网页服务

**首次设置：**

1. Render 控制台 > **New > Blueprint** > 选择 `Lynn662312/capstone_grp14`。
2. 分支选择 **`main`**，Blueprint 路径为 `render.yaml`。
3. Render 会要求填写所有 `sync: false` 的变量：

   | 变量 | 值 |
   | --- | --- |
   | `DATABASE_URL` | 第 1 步的 Internal Database URL（仅一次性演示才留空） |
   | `GOOGLE_CLIENT_ID` | Google OAuth **Web application** 客户端 ID |
   | `GOOGLE_CLIENT_SECRET` | Google OAuth 客户端密钥 |
   | `RESEND_API_KEY` | Resend API 密钥（发信权限） |
   | `EMAIL_FROM` | `CareBridge <no-reply@lime3.dev>`（域名须已在 Resend 验证，见第 5 步） |
   | `LLM_API_KEY` | OpenAI API 密钥（模型 `gpt-6-luna`），留空则使用离线模式 |

   以下变量已由 Blueprint 设置，无需填写：
   `SESSION_SECRET` 和 `DATA_ENCRYPTION_KEY`（随机生成）、
   `PUBLIC_BASE_URL=https://carebridge.lime3.dev`、`DEMO_SEED=true`、
   `EMBEDDING_SEARCH=false`、`LLM_BASE_URL`、`LLM_MODEL=gpt-6-luna`、`LLM_REASONING_EFFORT=low`、
   `SECURITY_RATE_LIMIT_ENABLED=true`、`PYTHON_VERSION`。
4. 点击 **Apply / Deploy Blueprint**，等待服务变为 **Live**。

**如果 `carebridge-demo` 已经存在**（之前从 `main` 或 `deploy/render-demo` 创建）：

1. 服务 > **Settings > Build & Deploy > Branch**：确认为 `main`。
2. 服务 > **Environment**：添加上表中的变量，*另加*
   `PUBLIC_BASE_URL=https://carebridge.lime3.dev`。标记为 `sync: false` 的变量只在首次创建
   Blueprint 时提示填写，因此这里需要手动添加。
3. **不要重新生成 `SESSION_SECRET` 或 `DATA_ENCRYPTION_KEY`。** 新的 `SESSION_SECRET`
   会让所有人退出登录；新的 `DATA_ENCRYPTION_KEY` 会使之前加密的护理记录字段无法读取。
4. **Manual Deploy > Deploy latest commit**（自动部署已关闭）。

先检查 `onrender.com` 网址：`https://<service>.onrender.com/api/health`
应返回 `{"status":"ok","database":"postgresql",...}`。

### 3. 将 carebridge.lime3.dev 指向 Render

1. 服务 > **Settings > Custom Domains**。`carebridge.lime3.dev` 已由 Blueprint（`domains:`）列出；
   如果没有，点击 **Add Custom Domain** 并输入。
2. 在 `lime3.dev` 的 DNS 服务商处创建：

   | 类型 | 名称 / 主机 | 目标 |
   | --- | --- | --- |
   | `CNAME` | `carebridge` | `<your-service>.onrender.com`（以 Render 显示的值为准） |

   - **Cloudflare：** 将记录设为 **DNS only**（灰色云朵），以便 Render 验证并签发证书。
   - **Vercel DNS**（如果 `lime3.dev` 在 Vercel 购买或管理）：Vercel 控制台 >
     **Domains > lime3.dev > DNS Records > Add**，添加相同的 CNAME。
3. 回到 Render 点击 **Verify**。Render 会自动签发 TLS 证书。浏览器对 `.dev` 域名强制使用 HTTPS，
   请等证书显示 **Issued** 后再测试。

### 4. Google 登录

在 [Google Cloud Console](https://console.cloud.google.com/) > **APIs & Services**：

1. **OAuth consent screen / Branding**：在 *Authorized domains* 中添加 `lime3.dev`；
   设置应用名称、支持邮箱和首页 `https://carebridge.lime3.dev`。
2. **Credentials** > CareBridge 的 **Web application** OAuth 客户端 >
   **Authorized redirect URIs**，准确添加：

   ```
   https://carebridge.lime3.dev/api/auth/google/callback
   ```

   本机测试请同时保留 `http://127.0.0.1:8000/api/auth/google/callback`。
3. **Audience**：应用处于 *Testing* 状态时，只有列出的测试用户可以登录。请把演示账号加入，或发布应用。

Google 登录只能在自定义域名上使用（回调和登录交接绑定 `PUBLIC_BASE_URL`），不能在 `onrender.com` 网址上使用。

### 5. 密码重置邮件（Resend）

1. [Resend](https://resend.com/) > **Domains > Add domain** > `lime3.dev`（或子域名，如 `mail.lime3.dev`）。
2. 在 `lime3.dev` 的 DNS 服务商处添加 Resend 显示的记录（DKIM `TXT`，退信子域名的 SPF `TXT`/`MX`），
   然后点击 **Verify**。
3. **API Keys > Create**，选择 *Sending access*，填入 `RESEND_API_KEY`。
4. `EMAIL_FROM` 必须使用已验证的域名，例如 `CareBridge <no-reply@lime3.dev>`。
   域名未验证时，Resend 只会发送到 Resend 账号所有者本人的地址。

重置链接格式为 `https://carebridge.lime3.dev/#reset-password=...`。

### 6. 检查线上网站

| 检查项 | 预期结果 |
| --- | --- |
| `https://carebridge.lime3.dev/api/health` | `{"status":"ok","database":"postgresql",...}` |
| `https://carebridge.lime3.dev/api/auth/providers` | `{"google":{"enabled":true}}` |
| 首页 | 通过 HTTPS 加载，浏览器控制台没有 CSP 错误 |
| 邮箱登录 | `caregiver@demo.local` / `Demo12345!`（`DEMO_SEED=true` 时自动创建） |
| Google 登录 | 首次登录和再次登录均成功 |
| 忘记密码 | 收到真实邮件；链接可设置新密码；旧会话被拒绝 |
| 持久化 | 新建一条护理记录，**Manual Deploy > Restart service** 后记录仍在 |

如果 `google.enabled` 为 `false`，以下之一有误：`PUBLIC_BASE_URL` 不完全等于
`https://carebridge.lime3.dev`（不能有路径或结尾斜杠）、某个 Google 变量为空，或 `SESSION_SECRET`
少于 32 个字符。如果 **忘记密码** 返回“暂不可用”（503），说明 `RESEND_API_KEY` 或 `EMAIL_FROM` 缺失或格式错误。

### 7. 之后的更新

1. 将 Pull Request 合并到 `main`（CI 须通过）。
2. Render > 服务 > **Manual Deploy > Deploy latest commit**。

自动部署是刻意关闭的，所以仅合并不会改变线上网站。

### 关于 Vercel

**本项目不需要 Vercel。** Vercel 只适合托管静态文件或无服务器函数，而 CareBridge 需要一个长期运行的
Python 进程，并带有数据库连接、启动时的数据初始化以及长达 60 秒的 LLM 调用。前端也不能放在不同的源地址：
内容安全策略只允许 `connect-src 'self'`，会话 Cookie 限定在 `/api`，CSRF 和 Google 登录交接检查都以
`PUBLIC_BASE_URL` 为准。

如果 `lime3.dev` 托管在 Vercel，只把 Vercel 当作该域名的 **DNS 服务商**（见第 3 步）。如果一定要使用
Vercel 项目，唯一安全的方式是完整反向代理到 Render，例如在 `vercel.json` 中写：

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "https://<your-service>.onrender.com/$1" }] }
```

并把 `carebridge.lime3.dev` 绑定到 Vercel 项目而不是 Render。这样每个请求都会多经过一跳，
所有访客在按 IP 计算的登录和密码重置频率限制中都共用 Vercel 的地址。

### 已知限制

- **免费方案休眠：** 服务空闲时会休眠，第一次请求可能需要约一分钟。若 `DATABASE_URL` 为空，
  SQLite 数据每次都会丢失。
- **公开网站上的演示账号：** `DEMO_SEED=true` 会创建 `caregiver@demo.local` 和
  `admin@demo.local`，公开密码为 `Demo12345!`。首次启动后请修改这些密码，或在邀请真实用户前设置
  `DEMO_SEED=false`。
- **Render 代理后的按 IP 频率限制：** 应用刻意不信任 `X-Forwarded-For`，因此按 IP 的限制
  （每 15 分钟 25 次登录失败、10 次重置请求）看到的是 Render 代理的地址，实际上由许多访客共用；
  按邮箱的限制仍分别生效。
- **语义检索**（`EMBEDDING_SEARCH=true`）需要 BGE-M3（约 2 GB 内存）、pgvector 和已导入的向量，
  免费方案无法容纳。参见 [EMBEDDING.md](EMBEDDING.md)。

请只使用虚构数据。这是一个学术演示项目，说明见 [README.md](README.md)。
