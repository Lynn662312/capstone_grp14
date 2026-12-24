<div align="center">

# CareBridge

### Dementia Care Digital Support & Resource Navigation Platform

*One shared space for families caring for a loved one with dementia:
care logs, trusted guidance, local services and an AI care assistant.*

[![Live Demo](https://img.shields.io/badge/Live_Demo-carebridge.lime3.dev-0F766E?style=for-the-badge&logo=googlechrome&logoColor=white)](https://carebridge.lime3.dev)
[![Security CI](https://github.com/Lynn662312/capstone_grp14/actions/workflows/security-ci.yml/badge.svg)](https://github.com/Lynn662312/capstone_grp14/actions/workflows/security-ci.yml)

![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-TypeScript-3178C6?style=flat-square&logo=react&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-RLS-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![OpenAI](https://img.shields.io/badge/AI-gpt--6--luna-412991?style=flat-square&logo=openai&logoColor=white)
![Render](https://img.shields.io/badge/Hosted_on-Render-46E3B7?style=flat-square&logo=render&logoColor=black)
![Languages](https://img.shields.io/badge/UI-EN_%7C_BM_%7C_中文-F59E0B?style=flat-square)
![Status](https://img.shields.io/badge/Status-Academic_Demo-64748B?style=flat-square)

**Capstone Project · Group 14**

[Live Demo](https://carebridge.lime3.dev) ·
[Features](#features) ·
[Quick Start](#quick-start) ·
[Deployment](#deployment) ·
[Docs](#documentation) ·
[Team](#team) ·
[中文说明](#中文说明)

</div>

---

> [!IMPORTANT]
> **Academic demo, not a clinical system.** Patients, care logs and facilities
> are fictional, and tutorials have not been clinically reviewed. Do not enter
> real patient data or use CareBridge for diagnosis or treatment.

## Overview

Caring for someone with dementia is shared work, often spread across family
members, clinics and community services. CareBridge brings that work into one
place. Families keep a shared care log, learn from structured tutorials, find
suitable care services, and ask an AI assistant that answers from the family's
own records and the tutorial library, with sources, in English, Bahasa Melayu
or Chinese.

## Features

| | Area | What it does |
|---|---|---|
| 🤖 | **Unified care assistant** | One chat panel on every page. It picks a direct answer, a knowledge-base lookup, tutorial retrieval or a care tool (logs, status, facilities, scheduling) from the page, care recipient and conversation. Falls back to offline retrieval without an API key. |
| 👨‍👩‍👧 | **Care circles & daily logs** | Families share a care circle with permission checks, a care stage and shared tasks. Logs cover medication, incidents, meals, mood, behaviour, activities, vitals and notes; the assistant can turn a plain-language observation into an editable draft that is saved only after the family confirms. |
| 📋 | **Patient status** | Ask about recent status, medication or incidents for a chosen person and date range; answers come with the original log entries and optional AI translation. |
| 🗺️ | **Selangor service directory** | 11 real dementia-related services in Selangor (ADFM centres, memory and geriatric clinics, day, respite, residential and home care), each with its public source page, in [data/services](data/services/selangor_services.json). For the prototype, 6 arrive already verified, so caregivers, the map and the care navigator show them at once (the admin console marks them "Verified in the prototype data"). The other 5 wait until an administrator verifies each against its source. Details a provider does not publish, such as fees or the dementia stages it accepts, are left blank. Map points © OpenStreetMap contributors (ODbL). |
| 🧪 | **Chat service search** | Asked to find a service ("day care in PJ", "memory clinic near Sunway", "八打灵再也的日间护理"), the chat lists the matching verified listings first, each with its source. Only when none matches does it fall back to 50 invented facilities that demonstrate filtering by budget, rating, care language, vacancies, wheelchair access and transport. Their fees, ratings and reviews are made up, so the answer says no verified service matched and labels every sample item "Sample data, not real". |
| 📅 | **Scheduling & handover** | Caregivers mark unavailable times in a spreadsheet-style grid or by chat; the planner builds a roster, flags gaps and conflicts, and drafts handover notes from recent logs. Circle owners publish. |
| 📚 | **Knowledge base & RAG** | Browse or search guides by title, number or topic; answers show sources and original links. Optional BGE-M3 semantic search personalises results with the care recipient's stage and recent logs. |
| 🧠 | **Three memory layers** | Thread memory (last three exchanges, 7 days), per-circle summaries (30 days) and user-confirmed long-term preferences, all viewable and deletable. |
| 🔐 | **Security & privacy** | Email and Google login, password reset by email, 2FA, encrypted care-log fields, tamper-evident audit log, PostgreSQL row-level security, PII redaction before any AI call. |
| 📈 | **Observability** | JSON request logs, OpenTelemetry traces with an `X-Trace-ID` header, Prometheus metrics for admins. |
| 🌏 | **Multilingual** | Interface and assistant in English, Bahasa Melayu and Chinese. |

Full feature list: [FEATURES.md](FEATURES.md). All project documents are listed
under [Documentation](#documentation); interactive API docs are at `/docs`.

## Architecture

```mermaid
flowchart LR
    B[Browser] -->|HTTPS| F[FastAPI service<br/>website + /api]
    F --> D[(PostgreSQL<br/>row-level security)]
    F -->|PII redacted| L[OpenAI gpt-6-luna<br/>or DeepSeek]
    F --> G[Google sign-in]
    F --> R[Resend email]
```

A single FastAPI service serves both the prebuilt React frontend and the API,
so the site runs on one origin with no separate frontend host or Node.js build.

## Quick start

Requires **Python 3.11+**.

```bash
git clone https://github.com/Lynn662312/capstone_grp14.git
cd capstone_grp14

python -m venv .venv
.venv\Scripts\Activate.ps1          # Windows PowerShell
# source .venv/bin/activate         # macOS / Linux

python -m pip install -r backend/requirements.txt
cp .env.example .env                # Windows: copy .env.example .env

python -m uvicorn backend.app:app --reload --host 127.0.0.1 --port 8000
```

Open **http://127.0.0.1:8000** and sign in with the demo account
`caregiver@demo.local` / `Demo12345!`. API docs: http://127.0.0.1:8000/docs.

- Local SQLite is used by default and seeds demo data automatically.
- PostgreSQL: [POSTGRESQL.md](POSTGRESQL.md).
- Use `127.0.0.1`, not `localhost`, so it matches `PUBLIC_BASE_URL` and the
  Google redirect URI.

### Demo accounts

All demo accounts use the password `Demo12345!` and contain fictional data only.

| Login button | Email | Care recipient |
|---|---|---|
| Caregiver demo | `caregiver@demo.local` | general caregiver walkthrough |
| Admin demo | `admin@demo.local` | resource and admin tools |
| Sleep care family demo | `family.sleep@demo.local` | night waking, severe stage |
| Bathing care family demo | `family.bathing@demo.local` | bathing refusal, mild stage |
| Repetition care family demo | `family.repetition@demo.local` | repeated questions, moderate stage |

The server creates the three **family** accounts at startup when `DEMO_SEED=true`
(the default for SQLite; set it on Render). With `DEMO_SEED` off, run this once
for the database instead; running it again is safe and keeps existing records:

```bash
python scripts/seed_family_demos.py --recent-status
```

Details: [FAMILY_DEMO.md](FAMILY_DEMO.md).

> [!TIP]
> If a demo login still fails, check which database the server really uses:
> open http://127.0.0.1:8000/api/health. Variables set in the terminal (for
> example `$env:DATABASE_URL`) override `.env`, so start the server from a fresh
> terminal or clear them with `Remove-Item Env:DATABASE_URL`.

### Using PostgreSQL

SQLite is fine for a quick demo; PostgreSQL adds row-level security and is
required for semantic search. Set in `.env`:

```dotenv
DATABASE_URL=postgresql://user:password@host:5432/carebridge
SESSION_SECRET=<random 32+ characters>   # required with PostgreSQL
DEMO_SEED=true                           # PostgreSQL does not seed demo data unless this is set
```

Tables are created automatically on startup, with no migrations to run.
Check the connection with `python scripts/check_database.py`.

- **Cloud database** (Neon, Supabase, Render Postgres): just paste its URL.
- **Bundled local server** (Windows): if `../.local/server/pgsql` exists,
  `start_windows.bat` starts PostgreSQL and then the website;
  `scripts/database.ps1 status|start|stop` controls it. Back up with `pg_dump`,
  never by copying the data folder.
- Database credentials stay in `.env` and `../.local/`, which Git ignores.

Details: [POSTGRESQL.md](POSTGRESQL.md).

## Configuration

All settings live in `.env` (template: [.env.example](.env.example)). A basic
local demo needs none of them.

| Key | Needed for |
|---|---|
| `SESSION_SECRET`, `DATA_ENCRYPTION_KEY` | Production (random, 32+ characters) |
| `PUBLIC_BASE_URL` | Google login, password-reset links, secure cookies |
| `DATABASE_URL` | PostgreSQL (empty = SQLite) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google login ([setup](docs/setup/AUTHENTICATION.md)) |
| `RESEND_API_KEY`, `EMAIL_FROM` | Password-reset email |
| `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL` | AI assistant |
| `EMBEDDING_SEARCH` | BGE-M3 semantic search ([setup](#semantic-search-optional)) |

### AI provider

The project uses **OpenAI `gpt-6-luna`**. Any OpenAI-compatible API works, so
DeepSeek can be swapped in by changing three lines:

```dotenv
# OpenAI (default)
LLM_BASE_URL=https://api.openai.com/v1
LLM_MODEL=gpt-6-luna
LLM_REASONING_EFFORT=low
LLM_API_KEY=your-key

# or DeepSeek
LLM_BASE_URL=https://api.deepseek.com
LLM_MODEL=deepseek-chat
LLM_API_KEY=your-key
```

Without a key the assistant still answers with offline retrieval. Personal data
(MyKad, phone, email, address) is redacted before any text leaves the server.

### Semantic search (optional)

General care questions work without this. **Personalized questions about a
named care recipient** (for example "Alpha doesn't want to eat and is angry")
need BGE-M3 vector search. Without it they fail with *"Personalized search
requires local vector search"*.

Requirements: **PostgreSQL with the pgvector extension** (SQLite cannot do
vector search) and about **2.5 GB of disk and 2 GB of RAM** for the model.

```bash
# 1. Point .env at PostgreSQL (Neon, Supabase and Render Postgres include pgvector)
#    DATABASE_URL=postgresql://...      EMBEDDING_SEARCH=true

# 2. Install the embedding dependencies (CPU build of PyTorch)
python -m pip install torch --index-url https://download.pytorch.org/whl/cpu
python -m pip install -r backend/requirements-embedding.txt

# 3. Enable pgvector once per database: run this SQL in your provider's
#    SQL editor (Neon: SQL Editor) or with psql
#    CREATE EXTENSION IF NOT EXISTS vector;

# 4. Import the 50 shared tutorial vectors from data/embeddings/
python scripts/embedding_cli.py import

# 5. Test it. The first run downloads the BGE-M3 model (~2.2 GB) into .model_cache/
python scripts/embedding_cli.py search "mother refuses to eat and gets angry"
```

Then restart the server. A local PostgreSQL install (instead of a cloud one)
needs pgvector compiled for your PostgreSQL version; see
[EMBEDDING.md](EMBEDDING.md) for the Windows build. The model needs more memory
than Render's free plan offers, so the live demo runs with
`EMBEDDING_SEARCH=false`.

The vectors in `data/embeddings/bge_m3_methods.jsonl` cover 50 base care
methods and are shared through Git. If tutorial text changes, regenerate them
with `python scripts/embedding_cli.py generate` and import again. Details:
[EMBEDDING.md](EMBEDDING.md).

## Using the assistant

1. Sign in. A **family demo** account is the best start, since each has one
   fictional care recipient with history.
2. Open the chatbot (available on every page) and ask, for example *"He often
   wakes at night, how should I care for him?"* If the account has one care
   circle, care questions use that person's stage and recent logs
   automatically. With several, name the person.
3. Write *"Please record: woke twice last night"*. The assistant shows a care-log
   draft; check it, fix the date (it defaults to today) and confirm. Nothing is
   saved before you confirm, and confirming twice does not duplicate. Drafts
   expire after 30 minutes.
4. Ask about recent status, for example *"What medication was recorded
   recently?"* or *"Summarise incidents from the last three days in English."*
5. Try facilities (*"day care in Kuala Lumpur under RM 2,000, at least 4 stars"*)
   and scheduling (*"I'm busy Wednesday afternoon, find someone to cover"*).

How it behaves:

- At most **one tool per turn**. The assistant is not an autonomous agent, and
  it can choose the wrong tool, so check the result it shows.
- If information is missing it asks up to **three follow-up questions**, then
  says it cannot answer reliably. Clearing a chat removes that conversation but
  keeps summaries and care logs.
- **What reaches the AI provider:** your message, up to six recent messages,
  saved summaries and the retrieved tutorial text. Care logs and patient
  background stay on the server and are used only for local retrieval and
  tools. The exception is when you ask to translate the log for a specific date;
  that entry's fields are then sent.

Details: [AGENT_GUIDE.md](AGENT_GUIDE.md) · family walkthrough:
[FAMILY_DEMO.md](FAMILY_DEMO.md).

## Observability & evaluation

| Signal | Where |
|---|---|
| **Logs** | JSON request events in the server output (trace id, method, route template, status, duration). Question text, query strings, care logs, tokens and prompts are not logged. |
| **Traces** | OpenTelemetry `http.request` span per request, with `rag.retrieve` and `rag.generate` child spans. Each response carries an `X-Trace-ID` that matches the logs. Local JSON only; no Jaeger/OTLP exporter yet. |
| **Metrics** | `GET /api/admin/metrics` (admin token) in Prometheus format: request counts, status classes, latency, retrieval and generation counts. In-process, reset on restart. |

Retrieval quality is checked against 30 fictional questions (10 each in
English, Chinese and Malay) in `data/evaluation/retrieval_cases.jsonl`:

```bash
python scripts/evaluate_retrieval.py   # needs PostgreSQL + vectors; writes reports/retrieval_evaluation.json
```

It reports category-level Hit@1, Hit@3 and MRR@5. The labels are synthetic and
not clinically reviewed, so treat the numbers as a development baseline only.
Details: [OBSERVABILITY.md](OBSERVABILITY.md).

## Deployment

Production runs as one Render web service at
**[carebridge.lime3.dev](https://carebridge.lime3.dev)**, deployed from the
`main` branch. Step-by-step guide: [DEPLOY_RENDER.md](DEPLOY_RENDER.md).

## Development

```bash
# Tests
python -m pip install pytest "numpy>=1.26,<3"
python -m pytest -q backend/tests

# Rebuild the frontend after editing frontend/src/app.tsx
tsc frontend/src/app.tsx --target ES2019 --module none --jsx react --jsxFactory h --lib es2020,dom --strict --skipLibCheck --outDir frontend
```

| Folder | Contents |
|---|---|
| `backend/` | FastAPI API, database models, agent tools, security |
| `frontend/` | Website (compiled JS, CSS, vendored React) |
| `data/` | Mock care data, evaluation sets, embeddings |
| `scripts/` | Data import and evaluation scripts |
| `reports/` | Sample evaluation results |
| `docs/` | Architecture, API contract, security, milestones ([index](docs/README.md)) |

## Documentation

Most guides below are written in Chinese; the sections above summarise them in
English.

| Document | What it covers |
|---|---|
| [FEATURES.md](FEATURES.md) | Full feature list (Chinese and English) |
| [AGENT_GUIDE.md](AGENT_GUIDE.md) | How the care assistant works: tools, memory, follow-ups, translation, what is sent to the AI |
| [FAMILY_DEMO.md](FAMILY_DEMO.md) | The three fictional family accounts and a step-by-step demo walkthrough |
| [EMBEDDING.md](EMBEDDING.md) | BGE-M3 semantic search: model version, pgvector, generating and importing vectors |
| [POSTGRESQL.md](POSTGRESQL.md) | Bundled local PostgreSQL, start/stop scripts, backups, transaction tests |
| [OBSERVABILITY.md](OBSERVABILITY.md) | Logs, traces, metrics and the retrieval evaluation |
| [DEPLOY_RENDER.md](DEPLOY_RENDER.md) | Deploying to Render with the carebridge.lime3.dev domain |
| [GIT_SHARE.md](GIT_SHARE.md) | What to share through Git and how to import data on another machine |
| [docs/setup/AUTHENTICATION.md](docs/setup/AUTHENTICATION.md) | Google login and password-reset email setup |
| [docs/README.md](docs/README.md) | Index of architecture, API contract, security and milestone documents |

## Team

| Member | Role |
|---|---|
| **Kean Fong** | Frontend & UI Engineer |
| **Eian** | Backend & Database Engineer |
| **PF** | AI, RAG & Knowledge Engineer |
| **James** | Security, Authentication & Privacy Engineer |
| **Lynn** | Deployment, Operations & Integration Engineer |

Roles and responsibilities: [docs/TEAM_ROLES_AND_RESPONSIBILITIES.md](docs/TEAM_ROLES_AND_RESPONSIBILITIES.md).

<sub>Authentication, privacy and clinical review are at demo level. Use with real
patients would require further security hardening, consent processes,
data-correction and deletion workflows, and professional review.</sub>

---

## 中文说明

CareBridge 是一个为失智症患者家属设计的 Capstone 项目原型。它结合护理记录、护理教程、服务机构目录和 AI 护理助手，帮助家属查找照护信息、整理日常观察及准备就医问题。前端使用 React + TypeScript，后端使用 Python FastAPI 和 SQLAlchemy，支持 SQLite 与 PostgreSQL。

> 本项目仅用于教学和演示，并非临床系统。患者、护理记录及机构均为模拟数据，教程尚未经过临床专家审核；请勿输入真实患者隐私，也不要将其作为诊断或治疗依据。

### AI 护理助手 Agent

登录后，家属可以在“知识助手”直接提问。配置外部语言模型后，助手会结合当前问题、最近的对话和可用的长期摘要，选择直接回答、查询知识库、检索护理方法或使用护理工具。明确要求切换中文、英文或马来语时，助手会结合上下文处理，而不是把短句当作一个独立护理问题。

```mermaid
flowchart LR
    U[家属提问] --> A[语言模型判断意图和所需工具]
    H[近期对话和长期摘要] --> A
    A -->|直接回答或翻译| R[生成回答]
    A -->|教程编号、标题或主题| K[查询知识库数据库]
    A -->|护理建议| V[检索护理教程和来源]
    A -->|护理记录、机构或任务| T[执行授权范围内的护理工具]
    K --> R
    V --> R
    T --> O[展示工具结果或待确认草稿]
    R --> U
    O --> U
```

| 能力 | 当前实现 |
|---|---|
| 上下文和语言 | 使用最近最多六条对话及可用的长期摘要；支持中文、英文、马来语交互。长期摘要保存在当前数据库中。 |
| 患者和护理记录 | 登录后检查护理圈成员权限；账号关联唯一护理圈时自动关联资料。多个护理对象无法确定时会要求澄清，避免混用。 |
| 教程与知识库 | 按教程标题、编号或主题查询知识库，也可对一般护理问题使用教程检索；回答展示可用来源。 |
| 机构与护理工具 | 支持筛选演示机构、提取需求关键词、查看近期记录、整理记录摘要、对比两个时段的记录提及数、准备预约问题。 |
| 自然语言记录与任务 | 可将家属描述整理为护理记录草稿，也可生成护理任务草稿；需要家属核对并确认后才保存。 |
| 收藏与反馈 | 可收藏教程或机构，并标记“有帮助”或“不合适”。 |
| 追问与清空 | 信息不足时最多追问三次，仍不足则说明无法可靠回答；可以清空当前浏览器的对话，长期摘要和护理记录保留。 |

模型通过后端提供的受限工具访问数据，例如查询授权范围内的患者护理记录，而不是获得任意数据库操作权限。当前每轮最多自动执行一个工具，并非无限循环规划的自主 Agent，也不涉及多模型训练；工具结果、摘要和推荐都可能有遗漏或错误。一般护理记录默认在本地处理；明确要求翻译指定日期的记录时，所选记录的显示字段会发送给配置的外部模型。用户输入、近期聊天、摘要及检索到的教程片段也可能发送给模型服务商。详情见 [AGENT_GUIDE.md](AGENT_GUIDE.md)。

### 其他功能

- 登录、注册和演示角色；护理圈成员协作与权限检查。
- 护理日志的查看和编辑、护理任务管理。
- 护理资源搜索、筛选、护理阶段导航和管理员资源管理。
- 界面支持 English、Bahasa Melayu 和中文；教程和记录原文不自动全部翻译。
- 日志、指标和链路追踪演示；说明见 [OBSERVABILITY.md](OBSERVABILITY.md)。

统一助手、照护排班与机构推荐服务可通过 FastAPI 的 `/docs` 查看和调用。网站使用主线界面，保留原有的知识助手和护理入口。这些服务的功能清单见 [FEATURES.md](FEATURES.md)。

### 快速开始

需要 Python 3.11+。前端已编译并附带 React 运行时，运行网站无需安装 Node.js。

```bash
# 克隆仓库并进入目录
git clone https://github.com/Lynn662312/capstone_grp14.git
cd capstone_grp14

# 创建虚拟环境
python -m venv .venv

# Windows PowerShell
.venv\Scripts\Activate.ps1
# macOS / Linux 则使用：source .venv/bin/activate

python -m pip install -r backend/requirements.txt
python -m uvicorn backend.app:app --reload --host 127.0.0.1 --port 8000
```

打开 http://127.0.0.1:8000，API 文档位于 http://127.0.0.1:8000/docs。默认使用本地 SQLite，并创建演示账号和基础数据；PostgreSQL 默认不自动创建演示账号，具体配置和导入见 [POSTGRESQL.md](POSTGRESQL.md)。

基础演示账号：`caregiver@demo.local` / `Demo12345!`。三位可登录的虚构患者家属及其护理历史，请按 [FAMILY_DEMO.md](FAMILY_DEMO.md) 导入并使用；这些公开密码仅供本机演示。

Google 登录和邮箱密码重置配置见 [认证配置](docs/setup/AUTHENTICATION.md)。Google 选项位于邮箱表单下方；Apple 登录已移除。未配置提供商凭据时，仍可使用邮箱及演示账号登录。

项目文档入口：[docs/README.md](docs/README.md)，包含当前 API、架构、里程碑，以及上传文档与当前实现的[冲突检查](docs/reviews/ATTACHMENT_REVIEW.md)。原始规划文档单独保存在参考目录，不会被当作已实现功能。

### 配置 DeepSeek 与语义检索

将 `.env.example` 复制为项目根目录下的 `.env`，自行填写可用的模型名称和密钥；真实密钥不要提交 Git：

```dotenv
LLM_BASE_URL=https://api.deepseek.com
LLM_MODEL=你的可用模型名称
LLM_API_KEY=你的密钥
```

重启后端使配置生效。未配置外部模型时，部分离线检索功能仍可使用，但不能进行模型驱动的多轮决策和生成式回答。

语义检索需要 PostgreSQL、pgvector、本地 BGE-M3 模型、额外依赖，以及将仓库中的向量导入本机数据库。完成 [EMBEDDING.md](EMBEDDING.md) 的步骤后，在 `.env` 中启用 `EMBEDDING_SEARCH=true`。模型权重不在仓库内，首次使用需要下载；仓库中的向量不会自动写入每个人的数据库。

### 模拟数据与评测

| 位置 | 内容 |
|---|---|
| [data/mock](data/mock) | 500 条护理情境、50 位虚构患者及来源。500 条情境由 50 种基础护理方法延伸而来，并非 500 种独立方法或 500 篇论文。 |
| [data/evaluation](data/evaluation) | 50 个虚构患者档案、150 条模拟历史观察、150 个三语护理问题，以及检索和路由测试案例。 |
| [data/embeddings](data/embeddings) | 50 条 BGE-M3 教程方法向量，可按说明导入本机 PostgreSQL。 |
| [reports](reports) | 示例检索与回答评测结果；评测集为合成数据，指标不代表临床准确性。 |

模拟文件不会全部自动导入网站数据库；具体导入及运行方式见 [GIT_SHARE.md](GIT_SHARE.md)、[FAMILY_DEMO.md](FAMILY_DEMO.md) 和 [EMBEDDING.md](EMBEDDING.md)。论文原文通过来源链接阅读，仓库不包含所有论文全文。

### 开发与测试

```bash
python -m pip install pytest "numpy>=1.26,<3"
python -m pytest -q backend/tests
```

前端源码在 `frontend/src/app.tsx` 和 `frontend/src/styles.css`；修改 TSX 后可按项目现有方式编译：

```bash
tsc frontend/src/app.tsx --target ES2019 --module none --jsx react --jsxFactory h --lib es2020,dom --strict --skipLibCheck --outDir frontend
```

核心目录：`backend/` 为 API、数据库与 Agent 工具；`frontend/` 为界面；`data/` 为模拟数据和向量；`scripts/` 为数据导入和评测脚本；`reports/` 为示例评测报告。

当前认证、授权、隐私保护和临床审核仅达到演示水平。用于真实患者前，仍需完善安全部署、审计、加密、资料删除与更正、知情同意、服务信息核验及专业审核。
