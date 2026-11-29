# CareBridge — Dementia Care Digital Support & Resource Navigation Platform

[English](#english) | [中文](#中文)

## English

CareBridge is a capstone prototype for families and caregivers of people living with dementia. It combines care records, care tutorials, a facility directory, and an AI care assistant to help families find information, record daily observations, and prepare questions for appointments. The frontend uses React and TypeScript; the backend uses Python FastAPI and SQLAlchemy with SQLite or PostgreSQL.

This README describes **`feature/carebridge-agent-scheduling`**, including the shared assistant, care scheduling, and handover features. See [FEATURES.md](FEATURES.md) for the bilingual feature list.

> This project is for academic demonstrations, not clinical use. Sample patients, care records, and facilities are fictional, and the tutorials have not been clinically reviewed. Use fictional information when trying it; do not use its answers for diagnosis or treatment.

### Setup and run

#### 1. Select the scheduling branch

For an existing checkout, save or commit your current work before switching. Run from the repository folder:

```powershell
git switch feature/carebridge-agent-scheduling
git branch --show-current
```

If the branch is only available on the remote, run `git fetch origin` first, then repeat `git switch feature/carebridge-agent-scheduling`.

For a new checkout:

```powershell
git clone --branch feature/carebridge-agent-scheduling https://github.com/Lynn662312/capstone_grp14.git
cd capstone_grp14
```

All commands below run from the **repository root**, containing `backend/`, `frontend/`, and `start_windows.bat`. If you use Git worktrees, open the folder checked out to the scheduling branch. The school app's separate `TDS` checkout uses its own launcher and database.

#### 2. Install Python dependencies once

Requirements: **Python 3.11+** and Git. The compiled frontend and React runtime are included; Node.js is not needed to run the website. PostgreSQL and an AI API key are optional for the basic local demo.

Windows PowerShell:

```powershell
# Skip this line if this checkout already has a working .venv.
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

You can reuse this checkout's existing `.venv` when switching between `main` and the scheduling branch. Reinstall requirements when dependencies change. Calling Python directly avoids PowerShell activation-policy errors.

macOS / Linux:

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt
```

#### 3. Choose the database

**Simplest first run: SQLite.** With no `DATABASE_URL` configured, the app creates `demo.db` in the repository root and seeds basic demo accounts and data. No database server or `.env` file is required for this mode.

**Existing setup:** the backend loads the root `.env`; environment variables already set in your terminal take priority. Keep existing settings to continue using your data. Switching branches does not reset or switch `.env`, `.venv`, or the local database.

For optional settings on a fresh checkout, copy `.env.example` to `.env` only if `.env` does not already exist, then set a private `SESSION_SECRET` and any other settings. Do not commit credentials or `.env`.

**PostgreSQL:** install/start PostgreSQL and create a database and login, then configure `.env` with your own values:

```dotenv
DATABASE_URL=postgresql+psycopg://your_user:your_password@127.0.0.1:5432/your_database
SESSION_SECRET=replace-with-a-long-random-private-secret
# Optional, for a dedicated local demo database only:
DEMO_SEED=true
```

PostgreSQL does not seed demo accounts by default; register an account or explicitly enable seeding in a demo database. Tables are initialized at startup. [POSTGRESQL.md](POSTGRESQL.md) describes the optional portable PostgreSQL setup; its machine-specific paths are examples, not an installation supplied by cloning this repository.

#### 4. Start the website

Windows, after installing dependencies:

```powershell
.\start_windows.bat
```

The launcher uses the existing `.venv` and does **not** install dependencies. If the optional PostgreSQL installation exists at `../.local/server/pgsql`, it tries to start it. Otherwise it uses the configured database, including SQLite.

Alternatively, start directly with automatic reload for development:

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.app:app --reload --host 127.0.0.1 --port 8000
```

macOS / Linux:

```bash
.venv/bin/python -m uvicorn backend.app:app --reload --host 127.0.0.1 --port 8000
```

Open **http://127.0.0.1:8000**. API documentation is at **http://127.0.0.1:8000/docs**. Keep the terminal open; press **Ctrl+C** to stop. For later starts, repeat only the start command unless dependencies or configuration have changed. Use the server URL instead of opening `frontend/index.html` directly.

Stop the old backend before switching branches, then restart from the intended branch. The Windows launcher opens an already-running CareBridge server on port 8000; it does not check which branch that server loaded.

#### 5. Try care scheduling

1. Register and sign in, or use `caregiver@demo.local` / `Demo12345!` if demo seeding is enabled. These public credentials are for local demonstrations only.
2. Open **Care Circles**, create/select a circle, and add other registered caregivers to try collaboration. Each caregiver uses their own account.
3. Open **Care Schedule**, select the circle and dates, then submit unavailable periods in the grid. Submit availability for each relevant day, including days with no unavailable periods. Members who have not submitted availability for a day are excluded from automatic assignments for that day.
4. Generate a draft and review assignments, gaps, and conflicts. The circle owner can edit and publish the roster. A published plan can be replanned for affected dates.
5. Add fictional daily care logs to try handover summaries. You can also ask the assistant, “I am unavailable on Wednesday afternoon; help me find cover and prepare a handover.” Review and confirm the availability draft before proceeding to a roster draft.

Manual scheduling does not need an external AI key. Model-driven conversation and generated answers require the optional AI configuration below. Three fictional family accounts and their care histories can be imported using [FAMILY_DEMO.md](FAMILY_DEMO.md); those extra datasets are not all included in the basic startup seed.

### AI care assistant

One collapsed-by-default assistant panel is shared across pages. It uses the current page, care recipient, and available conversation context to choose tools for status, records, facilities, scheduling, or care knowledge. With external AI enabled, the model can organize descriptions, translate selected records, and generate answers.

```mermaid
flowchart LR
    U[Family question] --> A[Choose intent and tool]
    H[Thread context, summaries, preferences] --> A
    A -->|Answer or translate| R[Compose answer]
    A -->|Tutorial title, ID or topic| K[Query knowledge database]
    A -->|Care guidance| V[Retrieve tutorials and sources]
    A -->|Records, facilities or schedules| T[Run authorized care tools]
    K --> R
    V --> R
    T --> O[Show results or a draft for confirmation]
    R --> U
    O --> U
```

| Capability | Current behavior |
| --- | --- |
| Context and language | Supports English, Chinese, and Malay. Thread memory keeps up to three recent exchanges for up to 7 days; account/circle summaries last 30 days. Confirmed long-term preferences can be edited or deleted. |
| Patients and care records | Checks circle membership. A single linked circle can be selected automatically; ambiguous requests involving multiple recipients require clarification. |
| Tutorials and knowledge | Looks up tutorials by title, ID, or topic and retrieves care guidance with available sources. |
| Care tools | Filters demo facilities, extracts needs, reads recent records, summarizes observations, compares recorded mentions across periods, and prepares appointment questions. |
| Records and scheduling | Prepares editable record and unavailability drafts. Confirmed availability can be used for cover plans and handovers; published plans can be adjusted for affected dates. |
| Facility matching | Shows matching attributes and offers relaxed filters and map views when no exact match exists. |
| Follow-up and memory | Can ask follow-up questions when information is insufficient. Thread memory, summaries, and long-term preferences can be cleared separately. |

Tools access only circles authorized for the current account. Record, availability, and roster writes require user confirmation. When external AI is enabled, messages, permitted context, tutorial excerpts, or selected care-log fields may be sent to the configured provider for intent detection, organization, or translation. Care-record bodies are not stored in assistant memory as tool results. See [AGENT_GUIDE.md](AGENT_GUIDE.md).

#### Patient status

Open **Patient Status** after signing in and ask about recent medication, incidents, or general observations. Queries cover the last seven days by default and can use a specified date range. Expand original care logs to check the answer; medication and incident entries can be added or edited in **Daily Care Logs**.

Queries open the shared assistant. External AI can organize or translate selected log fields when enabled. See [FAMILY_DEMO.md](FAMILY_DEMO.md) for importing recent fictional observations.

#### Facility map

Open **Facility Map**, or ask for a daycare facility in Kuala Lumpur under RM 1,500 per month. Opening the map from an assistant result carries over recognized filters. Filter by area, service type, monthly budget, rating, care language, availability, wheelchair access, and transport.

The map includes 50 fictional Malaysian facilities with simulated locations, fees, ratings, and family reviews. Data is in [data/mock/facilities.jsonl](data/mock/facilities.jsonl); the basemap is included. Filtering design references include the [CQC service map](https://www.cqc.org.uk/help-advice/help-choosing-care-services/services-in-your-area) and [CMS facility comparison guidance](https://www.cms.gov/about-cms/what-we-do/nursing-homes/patients-caregivers/finding-nursing-home).

### Other features

- Registration/login and demo roles; circle collaboration and access checks.
- Care-log viewing/editing and shared care tasks.
- Resource search, filters, care-stage navigation, and administrator resource management.
- English, Bahasa Melayu, and Chinese interfaces; tutorial and record text is not automatically translated in full.
- Logging, metrics, and tracing demonstrations; see [OBSERVABILITY.md](OBSERVABILITY.md).

### Optional AI and semantic search

In the root `.env`, configure a compatible provider and a model available to your account. For example, for DeepSeek:

```dotenv
LLM_BASE_URL=https://api.deepseek.com
LLM_MODEL=your-available-model-name
LLM_API_KEY=your-api-key
```

Restart the backend and enable external AI in the assistant. Without a configured model, local retrieval and manual features remain available, but model-driven multi-turn decisions and generated answers are unavailable. Do not commit real keys.

Semantic search additionally needs PostgreSQL, pgvector, the local BGE-M3 model, extra Python dependencies, and imported vectors. Follow [EMBEDDING.md](EMBEDDING.md), then set `EMBEDDING_SEARCH=true`. Model weights are not included and must be downloaded; repository vectors are not automatically imported into your database.

### Demo data and evaluation

| Location | Contents |
| --- | --- |
| [data/mock](data/mock) | 500 care scenarios based on 50 core care methods, 50 fictional patients, and sources. These are not 500 independent methods or papers. |
| [data/evaluation](data/evaluation) | 50 fictional patient profiles, 150 simulated historical observations, 150 care questions in three languages, and retrieval/routing cases. |
| [data/embeddings](data/embeddings) | BGE-M3 vectors for 50 tutorial methods, available for PostgreSQL import. |
| [reports](reports) | Example retrieval/answer evaluations using synthetic data; scores do not measure clinical accuracy. |

Not every sample file is automatically loaded into the app. See [GIT_SHARE.md](GIT_SHARE.md), [FAMILY_DEMO.md](FAMILY_DEMO.md), and [EMBEDDING.md](EMBEDDING.md) for imports and reproduction. Original papers are accessed through source links; the repository does not contain every paper's full text.

### Troubleshooting

| Problem | What to do |
| --- | --- |
| `py` or `python` not found | Install Python 3.11+ and reopen the terminal. If only `python` works, use `python -m venv .venv`. |
| Missing `.venv` or `No module named uvicorn` | Complete dependency installation in step 2 and use that environment's Python. |
| Port 8000 / WinError 10048 | Stop the old server with Ctrl+C, or use the direct Uvicorn command with `--port 8001` and open http://127.0.0.1:8001. |
| Old interface after switching branches | Restart the backend from the correct checkout and hard-refresh with Ctrl+F5. |
| Database connection refused | Check whether `.env` selects PostgreSQL and start that database. A terminal `DATABASE_URL` overrides `.env`. |
| `Could not parse SQLAlchemy URL` | Check the `DATABASE_URL` line in `.env`. For example, `DATABASE_URL=sqlite:///./demo.db` has the setting name only once. Do not write `DATABASE_URL=DATABASE_URL=...`. |
| Demo login fails | PostgreSQL does not seed accounts by default. Register or enable seeding in a demo database; extra family accounts need their import script. |
| Empty schedule / unassigned slots | Check the circle, dates, and submitted availability. No submission is different from being available all day. |
| Cannot publish a roster | Sign in as the circle owner and resolve the reported validation errors. |
| No generated AI answers | Configure a valid endpoint, model, and key; restart the backend and enable external AI in the assistant. |

### Development and tests

Windows PowerShell:

```powershell
.\.venv\Scripts\python.exe -m pip install pytest
.\.venv\Scripts\python.exe -m pytest -q backend/tests
```

To run scheduling and transaction regression tests only:

```powershell
.\.venv\Scripts\python.exe -m pytest -q backend/tests/test_care_schedule.py backend/tests/test_core_transactions.py backend/tests/test_schedule_transactions.py backend/tests/test_memory_transactions.py
```

On macOS/Linux, use `.venv/bin/python` instead of `.\.venv\Scripts\python.exe`. These transaction tests use temporary databases.

Frontend source is in `frontend/src/`, with `app.tsx` as the entry point and `styles.css` for styling. Frontend development needs the TypeScript compiler (`tsc`) available on PATH, typically installed with Node.js/npm via `npm install --global typescript`. After editing TSX, rebuild from the repository root:

```bash
tsc frontend/src/app.tsx --target ES2019 --module none --jsx react --jsxFactory h --lib es2020,dom --strict --skipLibCheck --outDir frontend
```

Core folders: `backend/` contains the API, database, and assistant tools; `frontend/` contains the interface; `data/` contains sample data and vectors; `scripts/` contains imports and evaluation tools; `reports/` contains example evaluation reports.

Authentication, authorization, privacy safeguards, and clinical review remain at prototype level. Real patient use would require further security, auditing, encryption, consent, data correction/deletion, service verification, and professional review.

---

## 中文

CareBridge 是一个为失智症患者家属设计的 Capstone 项目原型。它结合护理记录、护理教程、服务机构目录和 AI 护理助手，帮助家属查找照护信息、整理日常观察及准备就医问题。前端使用 React + TypeScript，后端使用 Python FastAPI 和 SQLAlchemy，支持 SQLite 与 PostgreSQL。

本说明对应 **`feature/carebridge-agent-scheduling`** 分支，包括统一助手、照护排班和交接功能。

[中英文功能清单 / Bilingual feature overview](FEATURES.md)

> 本项目仅用于教学和演示，并非临床系统。患者、护理记录及机构均为模拟数据，教程尚未经过临床专家审核；请勿输入真实患者隐私，也不要将其作为诊断或治疗依据。

### AI 护理助手 Agent

网站各页共用一个默认收起的聊天框。打开「助手」后，可以在同一段对话里查询近况、准备护理记录、筛选机构或排班。助手结合当前页面、护理对象和可用上下文决定调用哪个工具。启用外部 AI 后，可让模型整理描述、翻译记录及回答护理知识问题。

```mermaid
flowchart LR
    U[家属提问] --> A[识别意图和所需工具]
    H[线程上下文、近期摘要和长期偏好] --> A
    A -->|直接回答或翻译| R[生成回答]
    A -->|教程编号、标题或主题| K[查询知识库数据库]
    A -->|护理建议| V[检索护理教程和来源]
    A -->|护理记录、机构或排班| T[执行授权范围内的护理工具]
    K --> R
    V --> R
    T --> O[展示工具结果或待确认草稿]
    R --> U
    O --> U
```

| 能力 | 当前实现 |
|---|---|
| 上下文和语言 | 支持中文、英文和马来语。线程记忆保留最近三轮可用上下文，最长 7 天。中期摘要按账号和护理圈保留 30 天。长期偏好经确认后保存，可编辑或删除。 |
| 患者和护理记录 | 登录后检查护理圈成员权限；账号关联唯一护理圈时自动关联资料。多个护理对象无法确定时会要求澄清，避免混用。 |
| 教程与知识库 | 按教程标题、编号或主题查询知识库，也可对一般护理问题使用教程检索；回答展示可用来源。 |
| 机构与护理工具 | 支持筛选演示机构、提取需求关键词、查看近期记录、整理记录摘要、对比两个时段的记录提及数、准备预约问题。 |
| 自然语言记录与排班 | 提供可编辑的护理记录和没空时间草稿。确认没空时间后，助手可继续生成接班草稿和交接摘要。已发布的班表可按受影响日期调整。 |
| 匹配依据 | 机构结果显示与筛选条件匹配的属性。没有完全匹配时，可选择放宽条件并在地图上查看。 |
| 追问与清空 | 知识问答的信息不足时可追问。线程记忆、中期摘要和长期偏好可以分别清除。 |

工具仅能访问当前账号获授权的护理圈。护理记录、没空时段及班表由用户确认后保存。开启外部 AI 时，助手可能发送用户输入、允许使用的上下文、教程片段或所选护理日志字段，用来做意图识别、整理或翻译。护理记录正文不会作为工具结果写入助手记忆。详情见 [AGENT_GUIDE.md](AGENT_GUIDE.md)。

#### 患者近况查询

登录后从侧栏进入“患者近况”，可询问“最近用了什么药”“过去 14 天记录了哪些异常事件”或“患者最近怎么样”。查询默认覆盖最近七天，也可以指定日期。回答会列出出自护理日志的观察，可展开核对原文。家属可在“每日护理日志”添加或修改用药及异常事件。

「患者近况」的查询按钮会打开统一助手。启用聊天框内的外部 AI 后，选中的日志字段可发送给配置的语言模型翻译或整理。已导入家属演示数据的用户可按说明添加近期模拟记录。 [FAMILY_DEMO.md](FAMILY_DEMO.md)

#### 照护机构地图

从侧栏打开“机构地图”，或者在知识助手输入“找吉隆坡每月预算 RM 1,500 以内的日托机构”。通过聊天结果打开地图时，地图沿用已识别的筛选条件。目录可按地区、服务类型、月预算、评分、照护语言、名额、轮椅通行及接送筛选。

地图包含 50 家虚构的马来西亚照护机构，带模拟位置、月费、评分和家庭评论。机构数据位于 [data/mock/facilities.jsonl](data/mock/facilities.jsonl)，底图随项目提供。地区和评分等筛选设计参考了 [CQC 服务地图](https://www.cqc.org.uk/help-advice/help-choosing-care-services/services-in-your-area) 与 [CMS 机构比较说明](https://www.cms.gov/about-cms/what-we-do/nursing-homes/patients-caregivers/finding-nursing-home)。

#### 照护排班

在「照护排班」中选择护理圈和日期。每位照护者可以手动填表，也可说「我周三下午没空，帮我找人接班并整理交接」。确认没空时段后，助手可以根据已提交时间寻找接班人，标出空缺并附上近期交接摘要。未提交时间的成员不参与该日自动排班。护理圈创建者可以编辑并发布班表。

### 其他功能

- 登录、注册和演示角色；护理圈成员协作与权限检查。
- 护理日志的查看和编辑、护理任务管理。
- 护理资源搜索、筛选、护理阶段导航和管理员资源管理。
- 界面支持 English、Bahasa Melayu 和中文；教程和记录原文不自动全部翻译。
- 日志、指标和链路追踪演示；说明见 [OBSERVABILITY.md](OBSERVABILITY.md)。

### 安装与启动

#### 1. 切换到排班分支

如果已有仓库，请先保存或提交手上的修改，再从仓库目录执行：

```powershell
git switch feature/carebridge-agent-scheduling
git branch --show-current
```

如果本地尚未找到该远程分支，先运行 `git fetch origin`，再执行 `git switch feature/carebridge-agent-scheduling`。

首次下载项目：

```powershell
git clone --branch feature/carebridge-agent-scheduling https://github.com/Lynn662312/capstone_grp14.git
cd capstone_grp14
```

以下命令均在**仓库根目录**执行，即包含 `backend/`、`frontend/` 和 `start_windows.bat` 的目录。如果使用独立 Git worktree，请打开检出排班分支的文件夹。学校版本使用独立的 `TDS` 工作目录、启动脚本和数据库。

#### 2. 首次安装 Python 依赖

需要 **Python 3.11 或以上版本**和 Git。项目已经附带编译好的前端及 React 运行时，运行网站不需要 Node.js。基础本机演示也不需要 PostgreSQL 或 AI API 密钥。

Windows PowerShell：

```powershell
# 如果当前目录已经有可用的 .venv，跳过这一行。
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

在同一个工作目录切换 `main` 和排班分支时，可以复用现有 `.venv`；依赖有变化时重新安装 requirements 即可。直接调用环境内的 Python 不需要激活环境，也可避免 PowerShell 执行策略报错。

macOS / Linux：

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt
```

#### 3. 选择数据库

**最简单的首次运行方式：SQLite。** 未配置 `DATABASE_URL` 时，程序会在根目录创建 `demo.db`，并初始化基础演示账号和数据。这种模式不需要数据库服务器或 `.env` 文件。

**已有配置：** 后端会读取根目录的 `.env`，但终端中已有的环境变量优先。如果希望继续使用原有数据，请保留当前配置。切换 Git 分支不会切换或重置 `.env`、`.venv` 或本机数据库。

首次配置时，仅在 `.env` 不存在的情况下将 `.env.example` 复制为 `.env`，然后填写私有的 `SESSION_SECRET` 和其他可选设置。不要提交凭据或 `.env`。

**PostgreSQL：** 安装并启动 PostgreSQL，创建数据库和登录账号，然后在根目录 `.env` 填写自己的配置：

```dotenv
DATABASE_URL=postgresql+psycopg://your_user:your_password@127.0.0.1:5432/your_database
SESSION_SECRET=replace-with-a-long-random-private-secret
# 可选：仅用于独立的本机演示数据库。
DEMO_SEED=true
```

PostgreSQL 默认不会创建演示账号；可以自行注册，或在演示数据库中明确启用演示数据。程序启动时会初始化数据表。[POSTGRESQL.md](POSTGRESQL.md) 介绍项目可选的便携式 PostgreSQL 目录；其中的机器路径只是示例，克隆仓库不会自动安装该数据库。

#### 4. 启动网站

Windows 安装好依赖后执行：

```powershell
.\start_windows.bat
```

脚本使用已有 `.venv`，**不会自动安装依赖**。如果 `../.local/server/pgsql` 存在可选的 PostgreSQL 安装，脚本会尝试启动它；否则使用当前数据库配置，包括 SQLite。

也可以在 PowerShell 直接启动，并启用开发时自动重载：

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.app:app --reload --host 127.0.0.1 --port 8000
```

macOS / Linux：

```bash
.venv/bin/python -m uvicorn backend.app:app --reload --host 127.0.0.1 --port 8000
```

打开 **http://127.0.0.1:8000**，API 文档位于 **http://127.0.0.1:8000/docs**。保持终端开启，按 **Ctrl+C** 停止。之后再次运行只需执行启动命令，除非依赖或配置有变化。请通过服务器地址打开网站，不要直接打开 `frontend/index.html`。

切换分支前先停止旧后端，再从目标分支启动。Windows 脚本发现端口 8000 已有 CareBridge 时会直接打开网站，不会检查该服务是从哪个分支启动的。

#### 5. 试用照护排班

1. 注册并登录，或在已启用演示数据时使用 `caregiver@demo.local` / `Demo12345!`。这些公开账号仅用于本机演示。
2. 打开 **Care Circles（护理圈）**，创建或选择护理圈，并添加其他已注册的照护者来试用协作。每位照护者使用自己的账号。
3. 打开 **Care Schedule（照护排班）**，选择护理圈和日期范围，在网格填写并提交没空时段。每个相关日期都要提交，包括全天有空的日期。未提交某日时间的成员不会参与该日自动排班。
4. 生成草稿并核对安排、空缺和冲突。护理圈创建者可以编辑并发布班表；已发布的班表可只重排受影响日期。
5. 添加虚构的每日护理日志，以试用交接摘要。也可以向助手说：“我周三下午没空，帮我找人接班并整理交接。”请先核对并确认没空时间草稿，再继续生成班表草稿。

手动排班不需要外部 AI 密钥。模型驱动的对话和生成式回答需要下方的可选 AI 配置。三位虚构家属账号及护理历史可按 [FAMILY_DEMO.md](FAMILY_DEMO.md) 导入；基础启动数据不会自动包含所有额外演示资料。

### 配置 DeepSeek 与语义检索

如果根目录还没有 `.env`，先从 `.env.example` 复制一份；已有文件请保留并编辑。填写服务商配置、账号可使用的模型名称和密钥；真实密钥不要提交 Git：

```dotenv
LLM_BASE_URL=https://api.deepseek.com
LLM_MODEL=你的可用模型名称
LLM_API_KEY=你的密钥
```

重启后端使配置生效，并在助手中启用外部 AI。未配置外部模型时，本地检索和手动功能仍可使用，但不能进行模型驱动的多轮决策和生成式回答。

语义检索需要 PostgreSQL、pgvector、本地 BGE-M3 模型、额外依赖，以及将仓库中的向量导入本机数据库。完成 [EMBEDDING.md](EMBEDDING.md) 的步骤后，在 `.env` 中启用 `EMBEDDING_SEARCH=true`。模型权重不在仓库内，首次使用需要下载；仓库中的向量不会自动写入每个人的数据库。

### 模拟数据与评测

| 位置 | 内容 |
|---|---|
| [data/mock](data/mock) | 500 条护理情境、50 位虚构患者及来源。500 条情境由 50 种基础护理方法延伸而来，并非 500 种独立方法或 500 篇论文。 |
| [data/evaluation](data/evaluation) | 50 个虚构患者档案、150 条模拟历史观察、150 个三语护理问题，以及检索和路由测试案例。 |
| [data/embeddings](data/embeddings) | 50 条 BGE-M3 教程方法向量，可按说明导入本机 PostgreSQL。 |
| [reports](reports) | 示例检索与回答评测结果；评测集为合成数据，指标不代表临床准确性。 |

模拟文件不会全部自动导入网站数据库；具体导入及运行方式见 [GIT_SHARE.md](GIT_SHARE.md)、[FAMILY_DEMO.md](FAMILY_DEMO.md) 和 [EMBEDDING.md](EMBEDDING.md)。论文原文通过来源链接阅读，仓库不包含所有论文全文。

### 常见问题

| 问题 | 处理方式 |
| --- | --- |
| 找不到 `py` 或 `python` | 安装 Python 3.11+ 并重开终端。如果只有 `python` 可用，执行 `python -m venv .venv`。 |
| 没有 `.venv` 或提示 `No module named uvicorn` | 完成第 2 步，并使用该虚拟环境里的 Python。 |
| 端口 8000 被占用 / WinError 10048 | 用 Ctrl+C 停止旧服务，或在直接启动命令中改用 `--port 8001`，然后打开 http://127.0.0.1:8001。 |
| 切换分支后仍显示旧界面 | 从正确工作目录重启后端，并在浏览器按 Ctrl+F5 强制刷新。 |
| 数据库拒绝连接 | 检查 `.env` 是否选择 PostgreSQL，并启动该数据库。终端已有的 `DATABASE_URL` 优先于 `.env`。 |
| `Could not parse SQLAlchemy URL` | 检查 `.env` 中的 `DATABASE_URL`。例如 `DATABASE_URL=sqlite:///./demo.db` 只写一次配置名称，不要写成 `DATABASE_URL=DATABASE_URL=...`。 |
| 演示账号无法登录 | PostgreSQL 默认不创建演示账号。自行注册或在独立演示数据库启用演示数据；额外家属账号需运行导入脚本。 |
| 班表为空或有未分配时段 | 核对护理圈、日期及各成员是否已提交时间。未提交不等于全天有空。 |
| 无法发布班表 | 使用该护理圈创建者账号登录，并处理页面提示的验证错误。 |
| 助手无法生成 AI 回答 | 配置有效的服务地址、模型和密钥，重启后端，并在助手中启用外部 AI。 |

### 开发与测试

Windows PowerShell：

```powershell
.\.venv\Scripts\python.exe -m pip install pytest
.\.venv\Scripts\python.exe -m pytest -q backend/tests
```

仅运行排班及事务回归测试：

```powershell
.\.venv\Scripts\python.exe -m pytest -q backend/tests/test_care_schedule.py backend/tests/test_core_transactions.py backend/tests/test_schedule_transactions.py backend/tests/test_memory_transactions.py
```

macOS/Linux 将 `.\.venv\Scripts\python.exe` 换成 `.venv/bin/python`。这些事务测试使用临时数据库。

前端源码位于 `frontend/src/`，入口是 `app.tsx`，样式为 `styles.css`。开发前端需要 PATH 中可用的 TypeScript 编译器 `tsc`；通常安装 Node.js/npm 后执行 `npm install --global typescript`。修改 TSX 后，从仓库根目录重新编译：

```bash
tsc frontend/src/app.tsx --target ES2019 --module none --jsx react --jsxFactory h --lib es2020,dom --strict --skipLibCheck --outDir frontend
```

核心目录：`backend/` 为 API、数据库与 Agent 工具；`frontend/` 为界面；`data/` 为模拟数据和向量；`scripts/` 为数据导入和评测脚本；`reports/` 为示例评测报告。

当前认证、授权、隐私保护和临床审核仅达到演示水平。用于真实患者前，仍需完善安全部署、审计、加密、资料删除与更正、知情同意、服务信息核验及专业审核。
