# CareBridge — Dementia Care Digital Support & Resource Navigation Platform

CareBridge 是一个为失智症患者家属设计的 Capstone 项目原型。它结合护理记录、护理教程、服务机构目录和 AI 护理助手，帮助家属查找照护信息、整理日常观察及准备就医问题。前端使用 React + TypeScript，后端使用 Python FastAPI 和 SQLAlchemy，支持 SQLite 与 PostgreSQL。

[中英文功能清单 / Bilingual feature overview](FEATURES.md)

> 本项目仅用于教学和演示，并非临床系统。患者、护理记录及机构均为模拟数据，教程尚未经过临床专家审核；请勿输入真实患者隐私，也不要将其作为诊断或治疗依据。

## AI 护理助手 Agent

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

### 患者近况查询

登录后从侧栏进入“患者近况”，可询问“最近用了什么药”“过去 14 天记录了哪些异常事件”或“患者最近怎么样”。查询默认覆盖最近七天，也可以指定日期。回答会列出出自护理日志的观察，可展开核对原文。家属可在“每日护理日志”添加或修改用药及异常事件。

「患者近况」的查询按钮会打开统一助手。启用聊天框内的外部 AI 后，选中的日志字段可发送给配置的语言模型翻译或整理。已导入家属演示数据的用户可按说明添加近期模拟记录。 [FAMILY_DEMO.md](FAMILY_DEMO.md)

### 照护机构地图

从侧栏打开“机构地图”，或者在知识助手输入“找吉隆坡每月预算 RM 1,500 以内的日托机构”。通过聊天结果打开地图时，地图沿用已识别的筛选条件。目录可按地区、服务类型、月预算、评分、照护语言、名额、轮椅通行及接送筛选。

地图包含 50 家虚构的马来西亚照护机构，带模拟位置、月费、评分和家庭评论。机构数据位于 [data/mock/facilities.jsonl](data/mock/facilities.jsonl)，底图随项目提供。地区和评分等筛选设计参考了 [CQC 服务地图](https://www.cqc.org.uk/help-advice/help-choosing-care-services/services-in-your-area) 与 [CMS 机构比较说明](https://www.cms.gov/about-cms/what-we-do/nursing-homes/patients-caregivers/finding-nursing-home)。

### 照护排班

在「照护排班」中选择护理圈和日期。每位照护者可以手动填表，也可说「我周三下午没空，帮我找人接班并整理交接」。确认没空时段后，助手可以根据已提交时间寻找接班人，标出空缺并附上近期交接摘要。未提交时间的成员不参与该日自动排班。护理圈创建者可以编辑并发布班表。

## 其他功能

- 登录、注册和演示角色；护理圈成员协作与权限检查。
- 护理日志的查看和编辑、护理任务管理。
- 护理资源搜索、筛选、护理阶段导航和管理员资源管理。
- 界面支持 English、Bahasa Melayu 和中文；教程和记录原文不自动全部翻译。
- 日志、指标和链路追踪演示；说明见 [OBSERVABILITY.md](OBSERVABILITY.md)。

## 快速开始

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

## 配置 DeepSeek 与语义检索

将 `.env.example` 复制为项目根目录下的 `.env`，自行填写可用的模型名称和密钥；真实密钥不要提交 Git：

```dotenv
LLM_BASE_URL=https://api.deepseek.com
LLM_MODEL=你的可用模型名称
LLM_API_KEY=你的密钥
```

重启后端使配置生效。未配置外部模型时，部分离线检索功能仍可使用，但不能进行模型驱动的多轮决策和生成式回答。

语义检索需要 PostgreSQL、pgvector、本地 BGE-M3 模型、额外依赖，以及将仓库中的向量导入本机数据库。完成 [EMBEDDING.md](EMBEDDING.md) 的步骤后，在 `.env` 中启用 `EMBEDDING_SEARCH=true`。模型权重不在仓库内，首次使用需要下载；仓库中的向量不会自动写入每个人的数据库。

## 模拟数据与评测

| 位置 | 内容 |
|---|---|
| [data/mock](data/mock) | 500 条护理情境、50 位虚构患者及来源。500 条情境由 50 种基础护理方法延伸而来，并非 500 种独立方法或 500 篇论文。 |
| [data/evaluation](data/evaluation) | 50 个虚构患者档案、150 条模拟历史观察、150 个三语护理问题，以及检索和路由测试案例。 |
| [data/embeddings](data/embeddings) | 50 条 BGE-M3 教程方法向量，可按说明导入本机 PostgreSQL。 |
| [reports](reports) | 示例检索与回答评测结果；评测集为合成数据，指标不代表临床准确性。 |

模拟文件不会全部自动导入网站数据库；具体导入及运行方式见 [GIT_SHARE.md](GIT_SHARE.md)、[FAMILY_DEMO.md](FAMILY_DEMO.md) 和 [EMBEDDING.md](EMBEDDING.md)。论文原文通过来源链接阅读，仓库不包含所有论文全文。

## 开发与测试

```bash
python -m pip install pytest
python -m pytest -q backend/tests
```

前端源码在 `frontend/src/app.tsx` 和 `frontend/src/styles.css`；修改 TSX 后可按项目现有方式编译：

```bash
tsc frontend/src/app.tsx --target ES2019 --module none --jsx react --jsxFactory h --lib es2020,dom --strict --skipLibCheck --outDir frontend
```

核心目录：`backend/` 为 API、数据库与 Agent 工具；`frontend/` 为界面；`data/` 为模拟数据和向量；`scripts/` 为数据导入和评测脚本；`reports/` 为示例评测报告。

当前认证、授权、隐私保护和临床审核仅达到演示水平。用于真实患者前，仍需完善安全部署、审计、加密、资料删除与更正、知情同意、服务信息核验及专业审核。
