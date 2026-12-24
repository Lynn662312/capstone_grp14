# BGE-M3 本地检索与共享

CareBridge 使用 BAAI/bge-m3 的固定版本 `5617a9f61b028005a4858fdac845db406aefb181`、1024 维归一化向量。查询及文档必须使用相同版本和预处理；首次生成或查询前需要联网下载模型，之后模型缓存可用于离线运行。模型文件不放进 Git。

## 安装

需要 Python 3.11+、PostgreSQL 和已安装并启用的 pgvector。项目的 `.env` 配置 DATABASE_URL，不要提交 .env 或真实患者资料。

```powershell
.venv/Scripts/python.exe -m pip install torch --index-url https://download.pytorch.org/whl/cpu
.venv/Scripts/python.exe -m pip install -r backend/requirements-embedding.txt
```

数据库管理员需事先安装匹配 PostgreSQL 的 pgvector 并在 CareBridge 数据库执行 `CREATE EXTENSION vector;`。本机项目使用 PostgreSQL 18，Windows 社区预编译 pgvector 0.8.7：https://github.com/andreiramani/pgvector_pgsql_windows/releases/tag/0.8.7 ，该二进制为非官方第三方构建，不属于 pgvector 项目。归档 SHA-256：7C4AE0E2B2CB1E547779209A34A7D3F05B82FD7912818BF3D7042266EDA87E7D。部署到其他电脑时请自行评估构建来源，或按 pgvector 官方文档从源码构建。

## 生成、共享和导入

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

## 护理圈记录与教程检索

在知识助手页面登录后，可选择本人加入的护理圈参与检索，默认关闭。后端每次检查成员身份（包括管理员），从选定护理圈取护理阶段和最近三条日志的行为、饮食、活动和备注，每条最多 300 字符；不读取生命体征字段。内容只用于本机 BGE-M3 检索，不发送给外部 LLM。结果注明使用的日志日期和数量，并提供护理资源来源。用户可选择普通搜索或虚构病例，不可同时使用虚构病例与护理圈。支持最多六条近期会话作为上下文，常见短追问会参考上一次护理问题。登录并启用外部 AI 后，系统生成长期对话摘要并保存在数据库中，按用户和所选护理圈或模拟资料隔离。

此功能仅为学术演示。其向量检索不是临床评估，基本的紧急关键词判断不能覆盖所有情况；上线前必须补充临床审核、用户同意、资料管理、访问审计、删除与安全防护。切勿在演示中输入真实患者资料。

## 配置 DeepSeek 生成式回答

本地 `.env` 设置 `LLM_BASE_URL=https://api.deepseek.com`、`LLM_MODEL=deepseek-flash`、`LLM_API_KEY=你的密钥`，保留 `EMBEDDING_SEARCH=true`。不要把真实密钥提交 Git 或发给他人。重启网站后，在知识助手页面勾选“使用已配置的外部 AI 生成回答”；未勾选时使用本地检索摘录。若没有配置密钥或服务调用失败，页面会显示错误而非误称模型已工作。密钥由后端读取，不能写入前端。

勾选时，用户的问题和所检索教程的标题、护理步骤、求助提示会发送给所配置的 LLM 服务商；护理圈日志、姓名、护理阶段和日期不会直接作为字段发送，但用户若在问题中自行输入敏感信息，仍会随问题发送。选择护理圈会在本地使用日志影响检索到的教程。启用外部 AI 后，最多六条近期对话和已保存的对话摘要可能一同发送给服务商；系统生成长期摘要时也会发送用户自己输入的近期消息。护理日志不会直接发送，但用户自己在问题中输入的信息仍会发送。仅供使用模拟数据进行研究演示。

## 小助手与长期摘要

知识助手有自动、普通聊天、护理教程三种模式。自动模式以本地关键词做简单分流：一般对话使用 DeepSeek，护理关键词进入本地向量检索。可手动选择模式纠正误判；这不是完整的自主 Agent 或临床分诊。近期最多六条消息用于上下文，常见简短追问可继承上一个护理问题。浏览器的对话显示仅保存在当前标签页的 sessionStorage，不跨设备。

登录且勾选外部 AI 时，每次成功回答后模型根据用户输入更新摘要，保存在数据库的 `agent_memories` 中；按账号与护理圈／演示病例隔离，未选择时使用个人通用摘要。摘要保存在当前数据库，网站重启后仍在，但更换或删除数据库不会自动迁移。摘要调用可能失败，页面会提示；它可能有遗漏或错误，不可作为病情记录或医疗事实。匿名用户不保存数据库摘要。

勾选外部 AI 后，当前问题、最多六条对话、之前的用户摘要及检索到的教程摘要可能发送给服务商；系统还会调用服务商总结用户输入。护理圈日志只用于本地检索，不会作为日志内容直接传给服务商，但用户主动输入的敏感信息仍会发送。仅供使用虚构示例演示，不应存储真实患者资料；对真实场景还需要访问审计、删除及更正、同意、加密及临床审核。
