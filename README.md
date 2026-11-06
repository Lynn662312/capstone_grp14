# CareBridge — Dementia Care Digital Support & Resource Navigation Platform

**可运行的 Capstone Project MVP。** 采用 React + TypeScript（本地编译的 React 前端）、Python FastAPI，以及 SQLAlchemy 数据访问。默认使用 SQLite 以便零数据库配置演示；通过环境变量可连接 PostgreSQL。只加入一个轻量的知识库问答 RAG 模块。

> **安全声明**：这是学术演示，不是临床系统。所有默认服务机构都是**虚构样例**，所有默认知识文章是**未经专家审核的教学示例**。不要输入真实患者隐私或将系统直接上线用于医疗指导。

## 功能清单

| 功能 | MVP 状态 |
|---|---|
| Login / Register / Role（caregiver 和 admin） | ✅ 已实现，token 身份验证 |
| Resource Directory & Search | ✅ 关键词搜索、地区、类型、护理阶段筛选、详情 |
| Needs-to-Service Navigation | ✅ 根据已知护理阶段和需求类型匹配资源与文章；不作诊断 |
| Knowledge Base & RAG | ✅ 离线词汇检索 + 引用原文；提供 LLM API Key 时启用生成式 RAG |
| Care Circles | ✅ 创建团队、通过已注册邮箱添加成员、成员访问控制 |
| Shared Tasks | ✅ 新建任务、设置日期、完成状态切换 |
| Daily Care Logs | ✅ 新建和查看每日照护记录，含饮食、行为、可选生命体征等字段 |
| Admin Console | ✅ 新增机构资料、资料验证标记、新增知识文档 |
| Responsive UI | ✅ 桌面、平板、手机布局 |
| PostgreSQL | ✅ 可配置；默认 SQLite 方便本地启动 |

## 本机运行（Mac / Windows / Linux）

需要 Python 3.11+。**前端已预编译并内置 React 运行时，无需 Node 或 npm**。

```bash
# 1. 解压并进入项目根目录
cd dementia-care-platform

# 2. 创建虚拟环境
python -m venv .venv

# 3. 激活环境
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS / Linux:
source .venv/bin/activate

# 4. 安装依赖
python -m pip install -r backend/requirements.txt

# 5. 启动 API 和网站（同一个端口）
python -m uvicorn backend.app:app --reload --host 127.0.0.1 --port 8000
```

打开 **http://127.0.0.1:8000**。第一次启动会自动初始化 demo.db，创建样例账户、资源、护理知识和一个演示 Care Circle。

**演示账号（仅限本机！）**：

- Caregiver: `caregiver@demo.local` / `Demo12345!`
- Admin: `admin@demo.local` / `Demo12345!`

点击登录弹窗中的 **Caregiver demo** 或 **Admin demo** 也可以一键体验。

API 文档：http://127.0.0.1:8000/docs

## 配置 PostgreSQL

1. 建立 PostgreSQL 数据库 `dementia_care`，创建单独的数据库账号。
2. 设置系统环境变量 `DATABASE_URL`（参见 `.env.example`），例如：

```bash
export DATABASE_URL='postgresql+psycopg://dementia_user:strong_password@localhost:5432/dementia_care'
export SESSION_SECRET='replace-with-a-random-secret-of-at-least-32-characters'
python -m uvicorn backend.app:app --reload
```

SQLAlchemy 会在启动时创建需要的表。**PostgreSQL 环境默认不创建样例账号或数据**，本地演示确有需要时才显式设置 `DEMO_SEED=true`。本 MVP 的数据库使用 SQLAlchemy ORM 和 PostgreSQL 标准列；**尚未实现 pgvector 的语义向量检索**。后续可增加独立 DocumentChunk 实体、分块与嵌入向量索引。

## RAG 功能的真实边界

默认（无需付费）：`User question → lightweight keyword retrieval → cited document excerpts`，接口返回 `mode: retrieval_only`。它能演示检索和引用，但**没有调用 LLM，也不应称为完整生成式 RAG**。

若设置 `LLM_API_KEY`，则启用 `Question → Retrieve top 3 docs → External LLM API → Answer + sources`；这是一个**简单生成式 RAG**，有简单 Agent例如查询患者信息, 没有多模型训练或复杂工作流。默认使用兼容 OpenAI `/chat/completions` 的接口。

```bash
export LLM_API_KEY='your-api-key'
export LLM_BASE_URL='https://api.openai.com/v1'
export LLM_MODEL='gpt-4o-mini'
```

不要在前端或 Git 仓库中填写 API Key；必须由后端环境变量读取。预设语料只是教学示例，不是可直接用于医疗指导的可信知识库。公开部署前需要用已授权、已核验内容替换，增加审核流程、来源追踪与定期更新机制。

## 修改界面

前端源码：`frontend/src/app.tsx`（React + TypeScript）和 `frontend/src/styles.css`。

项目为兼容无需联网的教学环境，使用随附的 React 16 UMD 运行时，通过 TypeScript 全局命令编译成 `frontend/app.js`。如需更改 TSX，请在已安装 TypeScript 编译器的环境执行：

```bash
tsc frontend/src/app.tsx --target ES2019 --module none --jsx react --jsxFactory h --lib es2020,dom --strict --skipLibCheck --outDir frontend
```

运行时依赖已随包提供，不需要 CDN。若你们小组后续希望标准化多人开发，建议迁移到 React 18/19 + Vite + TypeScript，并使用 npm 包管理。

## 自动化测试

在项目根目录：

```bash
python -m pip install pytest
python -m pytest -q backend/tests
```

## 限制与需要补齐的内容

- 临床资料、真实机构信息和服务验证流程尚未得到行业专家批准；当前所有数据都是演示数据。
- 尚未实现文件导入、OCR、向量化分块、pgvector、动态权限管理、审计日志、密码找回、邮件邀请、多语言等高级功能。
- 认证与细粒度授权只达到 **demo** 水平，生产上线前必须添加 HTTPS、安全密钥、限流、CSRF/XSS 审计、安全部署、备份、资料加密、数据保留删除与 PDPA 隐私合规。
- 原 Proposal 未正式包含 RAG；如用于最终报告，应更新 Objectives、Scope 和测试计划，并明确非临床边界。

## 项目目录

```
dementia-care-platform/
├── backend/
│   ├── app.py                  # FastAPI, models, authentication, endpoints, seed
│   ├── requirements.txt
│   └── tests/test_api.py
├── frontend/
│   ├── index.html              # HTML shell
│   ├── app.js                  # Built TSX (browser executable)
│   ├── src/app.tsx             # React + TypeScript source
│   ├── src/styles.css          # Responsive UI
│   └── vendor/                 # Bundled React UMD (MIT licensed)
├── .env.example
└── README.md
```

## 界面语言

网站顶部可切换 English、Bahasa Melayu、中文；选择保存在当前浏览器中，刷新后保留。`frontend/i18n.js` 保存界面词条；更改 `frontend/src/app.tsx` 后按上文 TypeScript 命令重新编译。选项显示会翻译，但提交至 API 的阶段和服务类型仍使用原始值。

资源和知识库内容、用户输入、外部模型回答并不会自动翻译。当前演示知识资料主要为英文，离线检索以英文关键词为主；中文或马来语的自由提问可能无法匹配资料，请使用英文关键词或页面上的快捷问题。上线前需准备经过审核的多语资料和完善的多语检索。

## 虚构病例与研究教程

`backend/mock_data.py` 提供三个虚构病例和三篇基于研究论文的英文教程摘要。演示数据启用时，启动后会按来源链接添加尚不存在的教程，不覆盖已有资料。知识助手可选择虚构病例：系统根据问题、护理阶段和病例需求进行简单关键词排序，再返回教程摘录和原文链接。无模型密钥时是检索式回答；不是生成式 RAG。病例文本不发送给外部 LLM，但设置 LLM_API_KEY 后用户的问题及检索到的教程会发送给配置的外部服务。摘要未经过临床审核，原文通过论文页面阅读。当前病例为公开演示资料，不包含真实患者，也没有接入真实患者资料的权限或同意流程。

## 扩展模拟数据集

提供 20 个虚构病例、3 篇研究摘要以及 150 个学习单元。学习单元由 50 个主题各延伸出家庭讨论与专业咨询练习，并非 150 篇独立论文；它们对应三篇开放阅读的研究论文。练习用于教学讨论，不表示论文验证了每个具体做法。病例、摘要和练习均未经过临床审核。

BGE-M3 向量生成、pgvector 导入与本地检索见 `EMBEDDING.md`。可共享的去重教程向量文件位于 `data/embeddings/bge_m3_methods.jsonl`。请勿提交 `.env`、模型缓存或真实患者资料。

系统日志、指标、链路追踪和检索测试说明参见 `OBSERVABILITY.md`。
