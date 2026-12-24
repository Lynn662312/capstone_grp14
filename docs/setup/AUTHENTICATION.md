# Google login and password recovery / Google 登录与密码找回

[English](#english) · [中文](#中文)

## English

Role 4 owns authentication/security implementation and verification. Role 5
applies the required configuration to the deployment environment.

Apple login/registration is removed. Email/password and Google remain; Google
appears below the email form. Google-only accounts should continue with Google,
not enter their Google password into CareBridge's email form.

### Environment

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

### Google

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

### Password-reset email

1. Configure [Resend](https://resend.com/), verify a sender/domain and create a
   sending API key. A test sender may only send to the account owner's verified
   address; use a verified domain for other recipients.
2. Set `RESEND_API_KEY`, `EMAIL_FROM`, and the real `PUBLIC_BASE_URL`; restart.
3. Use **Forgot password?** for an email/password account you control. Receive
   the message and follow its link to set and confirm a new password.

Delivery uses `https://api.resend.com/emails`, without SMTP. Restricted cloud
egress must allow that host and Google OIDC destinations for live tests.

### Behaviour and limits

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

---

## 中文

角色 4 负责认证与安全的实现和验证；角色 5 负责把所需配置应用到部署环境。

Apple 登录和注册已移除，保留邮箱密码登录和 Google 登录；Google 选项位于邮箱表单下方。
仅用 Google 注册的账号应继续使用 Google 登录，不要在 CareBridge 的邮箱表单中输入 Google 密码。

### 环境变量

在本机将 `.env.example` 复制为已被 Git 忽略的 `.env`，或在 Render 服务的
**Environment** 设置中填写。修改后需重启或重新部署。

仓库中的 `.env.example` 目前包含一套拟议的 Gmail 发信配置，但已实现的
`backend/password_reset.py` 使用 Resend，不读取 Gmail 发信变量。当前代码请使用下表支持的变量；
角色 4 定义所支持适配器的要求，角色 5 在发布前统一托管配置与模板。参见
[部署交接文档](../DEPLOYMENT_HANDOFF.md)。

| 变量 | 用途 |
| --- | --- |
| `PUBLIC_BASE_URL` | 浏览器实际访问的源地址：本机为 `http://127.0.0.1:8000`，Render 上为实际 HTTPS 地址；不带路径 |
| `SESSION_SECRET` | 安全的随机密钥，至少 32 个字符；保留 Render 自动生成的值 |
| `GOOGLE_CLIENT_ID` | Google OAuth 网页应用的客户端 ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth 网页应用的客户端密钥 |
| `RESEND_API_KEY` | 具有发信权限的 Resend API 密钥 |
| `EMAIL_FROM` | 经 Resend 验证的发件人，例如 `CareBridge <no-reply@your-domain.example>` |

切勿提交密钥或在聊天中发送。Google API 密钥、服务账号或 Google 密码都不能代替网页 OAuth 凭据；
Google 登录凭据也不会授予本应用发送邮件的权限。

### Google

1. 在 [Google Cloud Console](https://console.cloud.google.com/) 中配置品牌信息、受众和同意屏幕。
2. 创建 **Web application** 类型的 OAuth 客户端；处于测试状态时添加测试用户。
3. 将 `https://YOUR-HOST/api/auth/google/callback`（替换为实际域名）登记为完全一致的授权重定向 URI。
4. 设置客户端 ID、密钥以及一致的 `PUBLIC_BASE_URL`，然后重启。
5. 测试首次登录和再次登录。`/api/auth/providers` 只说明配置是否存在，不代表凭据实际有效。

本机测试可登记 `http://127.0.0.1:8000/api/auth/google/callback`。
浏览器和服务商设置中不要混用 `localhost` 与 `127.0.0.1`。
Google 只请求 `openid email profile`；系统会校验 state、PKCE、nonce、签发方、受众、签名和有效期。
已有的邮箱账号不会被静默关联到新的 Google 身份，请继续使用原来的登录方式。

### 密码重置邮件

1. 在 [Resend](https://resend.com/) 中验证发件人或域名，并创建发信 API 密钥。
   测试发件人只能发给账号所有者已验证的地址；要发给其他收件人，请使用已验证的域名。
2. 设置 `RESEND_API_KEY`、`EMAIL_FROM` 和实际的 `PUBLIC_BASE_URL`，然后重启。
3. 用一个你能控制的邮箱密码账号点击 **Forgot password?**，收到邮件后按链接设置并确认新密码。

发信通过 `https://api.resend.com/emails`，不使用 SMTP。若云端出站受限，实际测试时需放行该地址及 Google OIDC 相关地址。

### 行为与限制

- 已注册、未注册及仅 Google 的邮箱都会收到相同的通用回复；只有设有本地密码的账号可以重置。
- 未配置发信时，所有有效地址都返回 503，界面会提示功能不可用，而不会声称已发送邮件。
- 限制为每个邮箱 3 次、每个服务器所见客户端地址 10 次，每 15 分钟为一个窗口。
  是否信任转发头应在主机或代理设置中处理。
- 链接使用 256 位随机令牌，以哈希形式保存，15 分钟后失效且只能使用一次。
  令牌放在 URL 片段中，界面在调用 API 前会清除，因此不会作为 HTTP 查询参数或 Referrer 发送。
- 新密码长度为 8–128 个字符。重置后其他链接、待处理的登录交接以及现有会话（包括旧令牌）全部失效，
  请用新密码重新登录。
- 邮件在后台任务中发送，不是持久队列。发送失败会记录日志，但不包含收件人、令牌或服务商返回内容；
  未发出的链接会作废。收不到邮件时请查看服务商的发送日志。
- 测试使用签名的 Google 测试令牌和截获或模拟的邮件，不使用你的真实外部账号；实际使用仍需真实凭据和已验证的发件人。
- 如果选择临时 SQLite，账号可能在重启或重新部署后丢失。当前 Blueprint 会单独要求填写
  `DATABASE_URL`；请确认实际使用的存储，不要假设仍是旧的 SQLite 设置。
