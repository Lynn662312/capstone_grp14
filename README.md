# CareBridge — Dementia Care Digital Support & Resource Navigation Platform

CareBridge is a capstone prototype for families caring for a person with
dementia. It brings together shared care logs, care tutorials, a care-service
directory and an AI care assistant, so families can find information, record
daily observations and prepare questions for medical visits.

**Live demo:** https://carebridge.lime3.dev

> Academic demo only, not a clinical system. Patients, care logs and
> facilities are fictional, and tutorials have not been clinically reviewed.
> Do not enter real patient data or use it for diagnosis or treatment.

## Main features

| Area | What it does |
|---|---|
| AI care assistant | Answers in English, Bahasa Melayu or Chinese. Uses recent chat and long-term summaries to choose between a direct answer, a knowledge-base lookup, tutorial retrieval or a care tool. Runs offline (retrieval only) without an LLM key. |
| Care circles & logs | Family members share a care circle with permission checks. Care logs and tasks can be drafted from natural language and are saved only after the family confirms. |
| Tutorials & resources | Search tutorials and care services, filter by stage and city, bookmark and rate them. Admins manage resources. |
| Accounts & security | Email/password and Google login, password reset by email, 2FA, encrypted care-log fields, audit log, PostgreSQL row-level security. |
| Languages | UI in English, Bahasa Melayu and Chinese. |

More detail: [FEATURES.md](FEATURES.md), [AGENT_GUIDE.md](AGENT_GUIDE.md),
API docs at `/docs` when the server is running.

**Tech stack:** React + TypeScript frontend (prebuilt, no Node.js needed to
run), Python FastAPI + SQLAlchemy backend, SQLite (local) or PostgreSQL.

## Quick start (local)

Requires Python 3.11+.

```bash
git clone https://github.com/Lynn662312/capstone_grp14.git
cd capstone_grp14

python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS / Linux:
source .venv/bin/activate

python -m pip install -r backend/requirements.txt

# Create your local config (then edit .env)
cp .env.example .env          # Windows: copy .env.example .env

python -m uvicorn backend.app:app --reload --host 127.0.0.1 --port 8000
```

Open http://127.0.0.1:8000 (API docs: http://127.0.0.1:8000/docs).
On Windows you can also double-click `start_windows.bat` after installing.

- Local SQLite is used by default and seeds the demo account
  `caregiver@demo.local` / `Demo12345!`.
- PostgreSQL: see [POSTGRESQL.md](POSTGRESQL.md). Fictional family demo
  accounts: [FAMILY_DEMO.md](FAMILY_DEMO.md).
- Use `127.0.0.1`, not `localhost`, so it matches `PUBLIC_BASE_URL` and the
  Google redirect URI.

## Configuration

All settings live in `.env` (template: [.env.example](.env.example)). Nothing
is required for a basic local demo. The main keys:

| Key | Needed for |
|---|---|
| `SESSION_SECRET`, `DATA_ENCRYPTION_KEY` | Always in production (random, 32+ characters) |
| `PUBLIC_BASE_URL` | Google login, password-reset links, secure cookies |
| `DATABASE_URL` | PostgreSQL (empty = SQLite) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google login ([setup](docs/setup/AUTHENTICATION.md)) |
| `RESEND_API_KEY`, `EMAIL_FROM` | Password-reset email |
| `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL` | AI assistant |
| `EMBEDDING_SEARCH` | BGE-M3 semantic search ([EMBEDDING.md](EMBEDDING.md)) |

### AI provider (DeepSeek or OpenAI)

Any OpenAI-compatible API works. Set one of these in `.env` and restart:

```dotenv
# DeepSeek
LLM_BASE_URL=https://api.deepseek.com
LLM_MODEL=deepseek-chat
LLM_API_KEY=your-key

# or OpenAI
LLM_BASE_URL=https://api.openai.com/v1
LLM_MODEL=gpt-4o-mini
LLM_API_KEY=your-key
```

Without a key the assistant still does offline retrieval, but not
model-driven answers. Personal data (MyKad, phone, email, address) is
redacted before any text is sent to the provider.

## Deployment

Production runs as a single Render web service at
https://carebridge.lime3.dev. Follow [DEPLOY_RENDER.md](DEPLOY_RENDER.md).

## Tests

```bash
python -m pip install pytest "numpy>=1.26,<3"
python -m pytest -q backend/tests
```

## Development

Frontend source is in `frontend/src/` (`app.tsx`, CSS). After changing the
TSX, rebuild:

```bash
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

Authentication, privacy and clinical review are at demo level only. A real
deployment for patients would need further security hardening, consent,
data-correction/deletion processes and professional review.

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
