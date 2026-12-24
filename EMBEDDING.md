# BGE-M3 Local Search and Sharing / BGE-M3 本地检索与共享

[English](#english) · [中文](#中文)

## English

CareBridge uses BAAI/bge-m3 pinned to revision
`5617a9f61b028005a4858fdac845db406aefb181`, with 1024-dimension normalised
vectors. Queries and documents must use the same revision and preprocessing.
The model is downloaded on the first generate or search; after that the cached
model also works offline. Model files are not stored in Git.

### Installation

Requires Python 3.11+, PostgreSQL and the pgvector extension installed and
enabled. `DATABASE_URL` is set in the project's `.env`. Do not commit `.env`
or real patient data.

```powershell
.venv/Scripts/python.exe -m pip install torch --index-url https://download.pytorch.org/whl/cpu
.venv/Scripts/python.exe -m pip install -r backend/requirements-embedding.txt
```

A database administrator must first install the pgvector build that matches
the PostgreSQL version and run `CREATE EXTENSION vector;` in the CareBridge
database. The local setup uses PostgreSQL 18 with the community Windows build
of pgvector 0.8.7:
https://github.com/andreiramani/pgvector_pgsql_windows/releases/tag/0.8.7 .
This is an unofficial third-party build, not part of the pgvector project.
Archive SHA-256:
7C4AE0E2B2CB1E547779209A34A7D3F05B82FD7912818BF3D7042266EDA87E7D. On other
computers, assess the build's origin yourself or build pgvector from source as
described in its official documentation. Cloud databases (Neon, Supabase,
Render Postgres) already include pgvector.

### Generating, sharing and importing

```powershell
# Regenerate the shareable vector file from the current tutorials (first run downloads the model)
.venv/Scripts/python.exe scripts/embedding_cli.py generate
# Import the shared vectors into the PostgreSQL that .env points to
.venv/Scripts/python.exe scripts/embedding_cli.py import
# Try a search
.venv/Scripts/python.exe scripts/embedding_cli.py search "mum keeps asking the same question"
```

`data/embeddings/bge_m3_methods.jsonl` is committed to Git with the mock
tutorials. It holds 50 vectors, one per `method_id`, each recording the model,
revision, dimension and the SHA-256 of its input text. After changing the
text, revision or preprocessing, regenerate and import again. The import
checks consistency and upserts, so running it again does not create
duplicates. Never commit real patient records or keys.

From the 500 example scenarios, the `general` scenario of each method is used
(50 in total), so one method cannot crowd the results with near-duplicates.
The embedded text contains the topic, symptoms, method name and care steps.
`source_url` and `seek_help` are returned as metadata and are not embedded.

To enable it on the website, add `EMBEDDING_SEARCH=true` to `.env` and restart
the backend. `POST /api/knowledge/ask` then runs exact cosine-distance search
with the local BGE-M3 model and PostgreSQL pgvector, returns the top three
results with source links, and does not call an external generation model. If
the best match's similarity is below `EMBEDDING_MIN_SIMILARITY` (default 0.53,
calibrated on 180 care questions from the evaluation set, where 0.53 refuses
none of the covered questions), no guide is treated as able to answer, and the
page asks whether to send the question anonymously to the CareBridge team (see
`docs/security/UNANSWERED_QUESTIONS_PRIVACY.md`). Queries need the same model,
so search works only after the model has been downloaded. When it is off, the
older keyword demo is used. Each computer's PostgreSQL needs the extension
installed separately; Git shares file snapshots, not live database data.

Results come from demo data that has not been clinically reviewed and are not
a medical diagnosis; similarity does not mean safety. Chinese and Malay
cross-language performance should be tested with labelled queries.
Emergencies need a dedicated safety process; the current basic keyword check
is a demo and must not be used for real patients.

The model is cached in the project's `.model_cache` folder by default (change
it with the `HF_HOME` environment variable), which Git ignores. It is
downloaded only once, and database credentials and the cache are never part of
what is shared.

After a fresh clone: create a PostgreSQL database with pgvector, set
`DATABASE_URL` and a random `SESSION_SECRET`, install the base dependencies
and the embedding dependencies above, then import the vectors. Set
`EMBEDDING_SEARCH=true` and start the website. You can create `.env` from
`.env.example`; system environment variables override the file. Never commit
real keys.

### Care Circle logs and tutorial retrieval

After signing in to the Knowledge Assistant, you can choose one of your Care
Circles to inform retrieval (off by default). On every request the backend
checks membership (administrators included), then takes the circle's care
stage and the behaviour, meal, activity and note fields of its three most
recent logs, up to 300 characters each; vital signs are not read. This content
is used only for local BGE-M3 retrieval and is not sent to an external LLM.
Results state which log dates and how many logs were used, with the care
resource sources. You can choose a normal search or a fictional case, but not
a fictional case and a Care Circle together. Up to six recent messages are
used as context, and common short follow-ups refer back to the previous care
question. When signed in with external AI enabled, the system keeps a
long-term conversation summary in the database, separated by user and by the
chosen Care Circle or fictional case.

This feature is an academic demo. Vector search is not a clinical assessment,
and the basic emergency keyword check cannot catch every case. Before real use
it would need clinical review, user consent, data management, access auditing,
deletion and security safeguards. Never enter real patient data in the demo.

### Configuring DeepSeek for generated answers

In your local `.env`, set `LLM_BASE_URL=https://api.deepseek.com`,
`LLM_MODEL=deepseek-flash` and `LLM_API_KEY=<your key>`, and keep
`EMBEDDING_SEARCH=true`. Never commit a real key or send it to anyone. After
restarting, tick **Use the configured external AI to generate answers** on the
Knowledge Assistant page; without it, local retrieval excerpts are shown. If
no key is set or the call fails, the page shows an error instead of claiming
the model worked. The key is read by the backend and never reaches the
frontend.

When ticked, the user's question and the retrieved tutorials' titles, care
steps and seek-help notes are sent to the configured LLM provider. Care Circle
logs, names, care stages and dates are not sent as fields, but anything
sensitive the user types into the question is sent with it. Choosing a Care
Circle uses its logs locally to influence which tutorials are retrieved. With
external AI on, up to six recent messages and the saved conversation summary
may also be sent, and generating the long-term summary sends the user's own
recent messages. For research demos with simulated data only.

### Assistant modes and long-term summaries

The Knowledge Assistant has three modes: automatic, general chat and care
tutorials. Automatic mode routes with simple local keywords: general chat goes
to the LLM, and care keywords go to local vector retrieval. You can pick a
mode by hand to correct a wrong route; this is not a full autonomous agent or
clinical triage. Up to six recent messages are used as context, and common
short follow-ups inherit the previous care question. The chat shown in the
browser is kept only in the current tab's sessionStorage and does not follow
you across devices.

When signed in with external AI ticked, after each successful answer the
model updates a summary from the user's input and saves it in the
`agent_memories` table, separated by account and by Care Circle or fictional
case (a personal general summary is used when none is chosen). Summaries
survive restarts but are not migrated if the database is replaced or deleted.
A summary call can fail, and the page will say so; summaries can miss or get
things wrong and are not medical records or facts. Anonymous users get no
stored summary.

With external AI ticked, the current question, up to six messages, the user's
earlier summary and the retrieved tutorial excerpts may be sent to the
provider, and the provider is also called to summarise the user's input. Care
Circle logs are used only for local retrieval and are not passed to the
provider as log content, but sensitive information the user types is still
sent. Demo with fictional examples only and do not store real patient data;
real use would also need access auditing, deletion and correction, consent,
encryption and clinical review.

---

## 中文

CareBridge 使用 BAAI/bge-m3 的固定版本 `5617a9f61b028005a4858fdac845db406aefb181`、1024 维归一化向量。查询及文档必须使用相同版本和预处理；首次生成或查询前需要联网下载模型，之后模型缓存可用于离线运行。模型文件不放进 Git。

### 安装

需要 Python 3.11+、PostgreSQL 和已安装并启用的 pgvector。项目的 `.env` 配置 DATABASE_URL，不要提交 .env 或真实患者资料。

```powershell
.venv/Scripts/python.exe -m pip install torch --index-url https://download.pytorch.org/whl/cpu
.venv/Scripts/python.exe -m pip install -r backend/requirements-embedding.txt
```

数据库管理员需事先安装匹配 PostgreSQL 的 pgvector 并在 CareBridge 数据库执行 `CREATE EXTENSION vector;`。本机项目使用 PostgreSQL 18，Windows 社区预编译 pgvector 0.8.7：https://github.com/andreiramani/pgvector_pgsql_windows/releases/tag/0.8.7 ，该二进制为非官方第三方构建，不属于 pgvector 项目。归档 SHA-256：7C4AE0E2B2CB1E547779209A34A7D3F05B82FD7912818BF3D7042266EDA87E7D。部署到其他电脑时请自行评估构建来源，或按 pgvector 官方文档从源码构建。

### 生成、共享和导入

```powershell
# 从当前教程生成并覆盖可共享向量文件（首次运行需要下载模型）
.venv/Scripts/python.exe scripts/embedding_cli.py generate
# 将共享的向量导入 .env 指向的本地 PostgreSQL
.venv/Scripts/python.exe scripts/embedding_cli.py import
# 直接试查
.venv/Scripts/python.exe scripts/embedding_cli.py search "妈妈一直重复问同一个问题"
```

`data/embeddings/bge_m3_methods.jsonl` 应随模拟教程一起提交 Git。包含 50 条向量，每条对应一个 `method_id`，并包含模型、revision、维度和输入文本的 SHA-256。修改了文本、版本或预处理后必须重新生成并导入。导入进行一致性校验和 UPSERT；重复执行不重复创建记录。切勿提交真实患者记录和密钥。

从 500 条示例中选出每个方法的 `general` 情境，共 50 条，避免重复方法霸占搜索结果；向量化文本包含主题、症状、方法名称和护理步骤。`source_url` 和 `seek_help` 作为元数据随结果返回，不用于构建向量。

网站启用方式：在 `.env` 中加 `EMBEDDING_SEARCH=true`，重启后端。`POST /api/knowledge/ask` 使用本地 BGE-M3 和 PostgreSQL pgvector 的余弦距离做精确检索，返回前三条及原文链接，不调用外部生成模型。最佳匹配的相似度低于 `EMBEDDING_MIN_SIMILARITY`（默认 0.53，按评估集 180 条护理问题校准：0.53 不会拒答任何已覆盖的问题）时，视为没有指南能回答，页面会询问用户是否匿名把问题发送给 CareBridge 团队（见 `docs/security/UNANSWERED_QUESTIONS_PRIVACY.md`）。查询向量仍需同一模型，下载模型后才能使用。未启用时保留旧版关键词演示。不同电脑的 PostgreSQL 扩展需要分别安装；Git 只共享文件快照，不会实时同步本地数据库。

检索结果是未经临床审核的演示数据，不是医学诊断；相似度不等于安全性。中文、马来语跨语言效果应以标注过的查询测试。紧急情况必须由专门安全流程处理；当前仅有基础关键词演示，不可用于真实患者。
模型默认缓存在项目的 `.model_cache` 目录（可通过 HF_HOME 环境变量改变），已加入 Git 忽略规则。模型只需下载一次，项目数据库凭据和缓存不会放入分享包。

首次克隆后：创建 PostgreSQL 数据库并安装 pgvector、设置 `DATABASE_URL` 和随机 `SESSION_SECRET`，安装基本依赖与本文件列出的 embedding 依赖；然后导入向量。确保设置 `EMBEDDING_SEARCH=true` 并启动网站。可参考 `.env.example` 手动创建 `.env`，系统环境变量会覆盖文件配置。不要将真实密钥提交到版本库。

### 护理圈记录与教程检索

在知识助手页面登录后，可选择本人加入的护理圈参与检索，默认关闭。后端每次检查成员身份（包括管理员），从选定护理圈取护理阶段和最近三条日志的行为、饮食、活动和备注，每条最多 300 字符；不读取生命体征字段。内容只用于本机 BGE-M3 检索，不发送给外部 LLM。结果注明使用的日志日期和数量，并提供护理资源来源。用户可选择普通搜索或虚构病例，不可同时使用虚构病例与护理圈。支持最多六条近期会话作为上下文，常见短追问会参考上一次护理问题。登录并启用外部 AI 后，系统生成长期对话摘要并保存在数据库中，按用户和所选护理圈或模拟资料隔离。

此功能仅为学术演示。其向量检索不是临床评估，基本的紧急关键词判断不能覆盖所有情况；上线前必须补充临床审核、用户同意、资料管理、访问审计、删除与安全防护。切勿在演示中输入真实患者资料。

### 配置 DeepSeek 生成式回答

本地 `.env` 设置 `LLM_BASE_URL=https://api.deepseek.com`、`LLM_MODEL=deepseek-flash`、`LLM_API_KEY=你的密钥`，保留 `EMBEDDING_SEARCH=true`。不要把真实密钥提交 Git 或发给他人。重启网站后，在知识助手页面勾选“使用已配置的外部 AI 生成回答”；未勾选时使用本地检索摘录。若没有配置密钥或服务调用失败，页面会显示错误而非误称模型已工作。密钥由后端读取，不能写入前端。

勾选时，用户的问题和所检索教程的标题、护理步骤、求助提示会发送给所配置的 LLM 服务商；护理圈日志、姓名、护理阶段和日期不会直接作为字段发送，但用户若在问题中自行输入敏感信息，仍会随问题发送。选择护理圈会在本地使用日志影响检索到的教程。启用外部 AI 后，最多六条近期对话和已保存的对话摘要可能一同发送给服务商；系统生成长期摘要时也会发送用户自己输入的近期消息。护理日志不会直接发送，但用户自己在问题中输入的信息仍会发送。仅供使用模拟数据进行研究演示。

### 小助手与长期摘要

知识助手有自动、普通聊天、护理教程三种模式。自动模式以本地关键词做简单分流：一般对话使用 DeepSeek，护理关键词进入本地向量检索。可手动选择模式纠正误判；这不是完整的自主 Agent 或临床分诊。近期最多六条消息用于上下文，常见简短追问可继承上一个护理问题。浏览器的对话显示仅保存在当前标签页的 sessionStorage，不跨设备。

登录且勾选外部 AI 时，每次成功回答后模型根据用户输入更新摘要，保存在数据库的 `agent_memories` 中；按账号与护理圈／演示病例隔离，未选择时使用个人通用摘要。摘要保存在当前数据库，网站重启后仍在，但更换或删除数据库不会自动迁移。摘要调用可能失败，页面会提示；它可能有遗漏或错误，不可作为病情记录或医疗事实。匿名用户不保存数据库摘要。

勾选外部 AI 后，当前问题、最多六条对话、之前的用户摘要及检索到的教程摘要可能发送给服务商；系统还会调用服务商总结用户输入。护理圈日志只用于本地检索，不会作为日志内容直接传给服务商，但用户主动输入的敏感信息仍会发送。仅供使用虚构示例演示，不应存储真实患者资料；对真实场景还需要访问审计、删除及更正、同意、加密及临床审核。
