<div align="center">

# CareBridge

### Dementia Care Digital Support & Resource Navigation Platform

*One shared space for Malaysian families caring for a loved one with dementia:
verified local services, trusted care guidance and family care coordination.*

[![Live Demo](https://img.shields.io/badge/Live_Demo-carebridge.lime3.dev-0F766E?style=for-the-badge&logo=googlechrome&logoColor=white)](https://carebridge.lime3.dev)
[![Security CI](https://github.com/Lynn662312/capstone_grp14/actions/workflows/security-ci.yml/badge.svg)](https://github.com/Lynn662312/capstone_grp14/actions/workflows/security-ci.yml)

![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-bundled-61DAFB?style=flat-square&logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-pgvector-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![AI](https://img.shields.io/badge/AI-OpenAI--compatible-412991?style=flat-square&logo=openai&logoColor=white)
![Render](https://img.shields.io/badge/Hosted_on-Render-46E3B7?style=flat-square&logo=render&logoColor=black)
![Languages](https://img.shields.io/badge/UI-EN_%7C_BM_%7C_中文-F59E0B?style=flat-square)
![Status](https://img.shields.io/badge/Status-Academic_Prototype-64748B?style=flat-square)

**Capstone Project · Group 14**

[Live Demo](#live-demo) ·
[Features](#features) ·
[Architecture](#architecture) ·
[Quick Start](#quick-start) ·
[Configuration](#configuration) ·
[Testing](#testing-and-evaluation) ·
[Deployment](#deployment) ·
[Docs](#documentation) ·
[中文说明](#中文说明)

</div>

---

> [!IMPORTANT]
> **Academic prototype, not a clinical system.** Patients and care records are
> fictional and the tutorials are not clinically reviewed. Do not enter real
> patient data or use CareBridge for diagnosis or treatment.

## Overview

Families caring for someone with dementia struggle with three things: finding
trustworthy local services, getting reliable everyday care guidance, and
sharing the care work between relatives. CareBridge puts all three in one
website:

- 🗺️ **Find** admin-verified dementia services in Selangor on a list and a map.
- 📚 **Learn** from source-cited care guides and a non-medical AI assistant.
- 👨‍👩‍👧 **Coordinate** the family's care logs, tasks, shift rosters and handovers
  in a private Care Circle.

## Features

| | Module | What it does |
|---|---|---|
| 🗺️ | **Service directory & map** | Real Selangor dementia services (ADFM centres, memory clinics, day, respite, residential and home care), each linked to its public source. Search by location and category. Administrators verify each listing before caregivers see it. |
| 🧭 | **Care Navigator** | Rule-based recommendations: from the care stage and family needs, it suggests services and guides and explains why each one matches. |
| 🤖 | **Knowledge Hub & AI assistant** | Source-cited care guides. The assistant answers from those guides with citations, in English, Bahasa Melayu or Chinese. It refuses medical diagnosis and medication advice, shows Malaysian crisis helplines, and logs unanswered questions anonymously for administrators. |
| 📅 | **Care Circle** | A private family workspace: daily care logs, shared tasks, an availability grid, a shift roster that flags gaps and clashes, and handover summaries. |
| 🔐 | **Security & privacy** | Email and Google sign-in, password reset, role-based access, strict isolation between families, personal data removed before any text is sent to the AI, simulated data only (PDPA-aligned). |
| 🛠️ | **Admin console** | Verify service listings, manage guides, and review anonymous unanswered questions. Administrators cannot see private Care Circles. |
| 🌏 | **Accessible interface** | Responsive layout for phones and desktops, three languages, dark mode. |

Full feature list: [FEATURES.md](FEATURES.md). Interactive API documentation is
served at `/docs`.

## Architecture

```mermaid
flowchart LR
    B[Browser<br/>desktop or mobile] -->|HTTPS| F[FastAPI<br/>website + REST API]
    F --> D[(PostgreSQL<br/>+ pgvector)]
    F -->|personal data removed| L[LLM API<br/>OpenAI-compatible]
    F --> G[Google sign-in]
    F --> E[Password-reset email]
```

One FastAPI service serves both the website and the API, so there is no
separate frontend server or build step. Local development uses SQLite by
default.

| Layer | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript, React (bundled, no build step) |
| Backend | Python 3.12, FastAPI, SQLAlchemy |
| Database | PostgreSQL with pgvector (production), SQLite (local) |
| AI | OpenAI-compatible LLM; BGE-M3 multilingual embeddings for semantic search |
| Hosting | Render, custom domain, GitHub Actions security checks |

## Live demo

Open **[carebridge.lime3.dev](https://carebridge.lime3.dev)** and sign in with a
demo account. Every demo account uses the password `Demo12345!` and contains
fictional data only.

| Account | Email | Use it to try |
|---|---|---|
| Caregiver | `caregiver@demo.local` | General walkthrough |
| Family: sleep care | `family.sleep@demo.local` | Night waking, severe stage |
| Family: bathing care | `family.bathing@demo.local` | Bathing refusal, mild stage |
| Family: repetition care | `family.repetition@demo.local` | Repeated questions, moderate stage |
| Administrator | `admin@demo.local` | Service verification and admin tools |

## Quick start

Requires **Python 3.11 or later**.

```bash
git clone https://github.com/Lynn662312/capstone_grp14.git
cd capstone_grp14

python -m venv .venv
.venv\Scripts\Activate.ps1        # Windows PowerShell
# source .venv/bin/activate       # macOS / Linux

python -m pip install -r backend/requirements.txt
copy .env.example .env            # macOS / Linux: cp .env.example .env

python -m uvicorn backend.app:app --reload --host 127.0.0.1 --port 8000
```

Open **http://127.0.0.1:8000** and sign in with a demo account above. The API
documentation is at http://127.0.0.1:8000/docs.

With no other settings, the app uses a local SQLite database and creates the
demo data on first start. On Windows you can also double-click
`start_windows.bat`.

## Configuration

All settings live in `.env` (template: [.env.example](.env.example)). None are
needed for a basic local demo.

| Setting | Needed for | Guide |
|---|---|---|
| `DATABASE_URL`, `SESSION_SECRET`, `DEMO_SEED=true` | PostgreSQL | [POSTGRESQL.md](POSTGRESQL.md) |
| `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL` | AI-generated answers (without a key, the assistant uses offline retrieval) | [AI provider](#ai-provider) |
| `EMBEDDING_SEARCH=true` | Semantic search and personalized questions about a named care recipient (needs PostgreSQL with pgvector and about 2 GB of RAM) | [Semantic search](#semantic-search-optional) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `PUBLIC_BASE_URL` | Google sign-in | [AUTHENTICATION.md](docs/setup/AUTHENTICATION.md) |
| `RESEND_API_KEY`, `EMAIL_FROM` | Password-reset email | [AUTHENTICATION.md](docs/setup/AUTHENTICATION.md) |

Use `127.0.0.1`, not `localhost`, so the address matches `PUBLIC_BASE_URL` and
the Google redirect URI.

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

## Testing and evaluation

```bash
python -m pip install pytest "numpy>=1.26,<3"
python -m pytest -q backend/tests
```

The automated tests cover the API, sign-in and access control, Care Circle
isolation, roster conflict detection, care logs and the AI assistant's
behaviour. GitHub Actions runs them, plus security scans, on every pull
request.

The AI retrieval is evaluated on 30 trilingual questions
(`python scripts/evaluate_retrieval.py`, results in
[reports/](reports/retrieval_evaluation.json)): Hit@1 96.7%, Hit@3 100%. The test
questions are synthetic and not clinically reviewed, so these scores are a
development baseline, not clinical validation.

## Deployment

Production runs as one Render web service at
**[carebridge.lime3.dev](https://carebridge.lime3.dev)**, deployed from the
`main` branch after pull requests pass the security checks. The service is
defined in [render.yaml](render.yaml); the step-by-step guide (database, custom
domain, Google sign-in, email) is [DEPLOY_RENDER.md](DEPLOY_RENDER.md).

## Project structure

| Folder | Contents |
|---|---|
| `backend/` | FastAPI app, database models, AI assistant, security, tests |
| `frontend/` | Website (JavaScript, CSS, bundled React) |
| `data/` | Selangor services, care guides, fictional patients, evaluation sets, embeddings |
| `scripts/` | Data import, evaluation and database tools |
| `reports/` | Evaluation results |
| `docs/` | Architecture, API contract, security, deployment ([index](docs/README.md)) |

## Documentation

Every guide has an English section followed by a Chinese section.

| Guide | What it covers |
|---|---|
| [FEATURES.md](FEATURES.md) | Full feature list |
| [AGENT_GUIDE.md](AGENT_GUIDE.md) | How the care assistant works: tools, memory, follow-ups, translation, what is sent to the AI |
| [FAMILY_DEMO.md](FAMILY_DEMO.md) | The three fictional family accounts and a step-by-step demo walkthrough |
| [EMBEDDING.md](EMBEDDING.md) | BGE-M3 semantic search: model version, pgvector, generating and importing vectors |
| [POSTGRESQL.md](POSTGRESQL.md) | Local PostgreSQL: start/stop scripts, backups, transactions |
| [OBSERVABILITY.md](OBSERVABILITY.md) | Logs, traces, metrics and the retrieval evaluation |
| [DEPLOY_RENDER.md](DEPLOY_RENDER.md) | Deploying to Render with the carebridge.lime3.dev domain |
| [GIT_SHARE.md](GIT_SHARE.md) | What is shared through Git and how to set up data on another computer |
| [AUTHENTICATION.md](docs/setup/AUTHENTICATION.md) | Google sign-in and password-reset email setup |
| [docs/README.md](docs/README.md) | Index of architecture, API contract, security and milestone documents |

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
