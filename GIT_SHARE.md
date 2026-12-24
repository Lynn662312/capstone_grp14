# Running After Cloning and Sharing Data / 克隆后运行与共享数据

[English](#english) · [中文](#中文)

## English

This repository contains the application code, mock tutorials, fictional
patients, evaluation sets, evaluation reports and pre-generated BGE-M3 tutorial
vectors. Databases, the model cache, virtual environments and `.env` are **not**
shared through Git. Git does not sync anyone's PostgreSQL data or care logs
added on the website.

1. After cloning, create the Python virtual environment and install the
   dependencies as described in `README.md`. Copy `.env.example` to `.env` and
   set your own keys and database connection. Never commit `.env`.
2. SQLite is enough for a basic demo. For PostgreSQL, follow `POSTGRESQL.md`.
   Each computer creates its own database.
3. `data/mock/` holds 500 tutorial scenarios (built from 50 care methods) and
   50 fictional patients; `data/evaluation/` holds the fictional patients'
   histories and evaluation questions. See the README in each folder.
4. To load the demo family accounts and their care logs, run the demo seeding
   script described in `FAMILY_DEMO.md`.
5. To use the shared vectors, first install pgvector, BGE-M3 and the extra
   dependencies as described in `EMBEDDING.md`, then run
   `scripts/embedding_cli.py import` to load
   `data/embeddings/bge_m3_methods.jsonl` into your PostgreSQL. The model files
   are not in the repository and are downloaded on first use.

All patient data and tutorials are demo data that have not been clinically
reviewed. Never commit real patient records, database backups, API keys or
account passwords.

---

## 中文

此仓库包含应用源码、模拟教程、虚构患者、测评集、评测报告和预生成的 BGE-M3 教程向量。数据库、模型缓存、虚拟环境和 `.env` 不会随 Git 共享。Git 不会自动同步每个人电脑上的 PostgreSQL 数据或网站里新增的护理记录。

1. 克隆仓库后，按 `README.md` 创建 Python 虚拟环境并安装依赖；复制 `.env.example` 为 `.env`，在自己的电脑上配置密钥和数据库连接，切勿提交 `.env`。
2. 基础演示可以使用 SQLite；如使用 PostgreSQL，按 `POSTGRESQL.md` 配置。数据库要在每台电脑上分别创建。
3. `data/mock/` 包含 500 条教程情境（50 种护理方法）和 50 位虚构患者；`data/evaluation/` 包含虚构患者的历史记录及测评问题。参见各目录的 README。
4. 如需加载可登录的演示家庭及护理记录，参照 `FAMILY_DEMO.md` 运行演示数据初始化脚本。
5. 如需使用共享向量，先按 `EMBEDDING.md` 安装 pgvector、BGE-M3 和依赖，再运行 `scripts/embedding_cli.py import` 将 `data/embeddings/bge_m3_methods.jsonl` 导入本机 PostgreSQL。模型文件不包含在仓库中，首次使用需下载。

所有患者资料和教程仅为未经临床审核的演示数据，勿向仓库提交真实患者记录、数据库备份、API 密钥或账户密码。
