# Local PostgreSQL Guide / 本机 PostgreSQL 使用说明

[English](#english) · [中文](#中文)

## English

The project can use its own local PostgreSQL server. Its program and data live
in the `.local` folder one level above the project (`../.local`), not in the
system database directory.

### Starting

Double-click `start_windows.bat` in the project root. It starts PostgreSQL
first and then the website.

- Website: http://127.0.0.1:8000
- API docs: http://127.0.0.1:8000/docs
- Database host: `127.0.0.1`
- Port: `5432`
- Database: `dementia_care`
- Project database user: `carebridge` (not a superuser)

The randomly generated project password is stored in `DATABASE_URL` in the
project's `.env`. The database administrator account and password are in
`../.local/database-credentials.json`. Never commit or share these two files;
Git already ignores them. In a database tool, connect with the host, port,
database and user above and the password saved on your machine.

The backend reads `.env` from the project root automatically; existing system
environment variables take priority. `DEMO_SEED=true` creates the fictional
demo accounts and data, not real patient records. Website demo accounts are
different from the database account.

### Starting, stopping and checking the database

Open PowerShell in the project root:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/database.ps1 status
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/database.ps1 start
.venv/Scripts/python.exe scripts/check_database.py
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/database.ps1 stop
```

Closing the website window neither deletes data nor stops the database. After
a reboot, double-click the start script again. The database is not registered
as a Windows service and does not start automatically.

### Transactions in care operations

A Care Circle and its owner's membership are created in one transaction. When
a care-log or task draft is confirmed, the system locks the draft, writes the
real record and stores the record's ID on the draft. If the same draft is
confirmed twice at the same moment, the later request returns the saved ID. If
the database rejects the final step, the record written earlier is rolled back
too, and the family can confirm again.

When a caregiver confirms unavailable times for several days through the
assistant, every day's time slots and the confirmation are saved together. If
someone changed the same slots before confirmation and the old and new plans
conflict, the system asks for the times to be checked again. Publishing a Care
Circle roster also locks that circle and re-checks the schedule. Drafts,
recent conversation and related summaries produced by the assistant in one
turn are committed together when the operation finishes.

These changes use the existing tables. They take effect after restarting the
backend; existing patient data needs no migration. Run these regression tests
from the project root (they use a temporary test database):

```powershell
.venv/Scripts/python.exe -m pytest -q backend/tests/test_core_transactions.py backend/tests/test_schedule_transactions.py backend/tests/test_memory_transactions.py
```

### File locations

- PostgreSQL program: `../.local/server/pgsql`
- Persistent data: `../.local/pgdata`
- Database log: `../.local/postgresql.log`
- Project Python environment: `.venv`

Do not delete `pgdata`, and do not copy it as a backup while the database is
running. Make proper backups with the bundled `pg_dump.exe`. To move the
project to another computer, reinstall the Python environment and PostgreSQL
and restore a logical backup; the current virtual environment is not a
portable install.

Download source: the [EDB Windows binaries](https://www.enterprisedb.com/download-postgresql-binaries)
linked from the [official PostgreSQL Windows download page](https://www.postgresql.org/download/windows/).

---

## 中文

本项目使用独立的本机 PostgreSQL，程序及数据均在项目上一级目录的 `.local` 文件夹（`../.local`），不占用系统数据库目录。

### 启动

双击项目根目录的 `start_windows.bat`。脚本先启动 PostgreSQL，再启动网站。

- 网站：http://127.0.0.1:8000
- API 文档：http://127.0.0.1:8000/docs
- 数据库主机：`127.0.0.1`
- 端口：`5432`
- 数据库：`dementia_care`
- 项目数据库用户名：`carebridge`（非超级用户）

随机生成的项目密码保存在项目 `.env` 的 `DATABASE_URL` 中；数据库管理账号及密码位于上一级 `.local/database-credentials.json`。不要提交或分享这两个文件。它们已加入 Git 忽略规则。数据库管理工具连接时填写上述主机、端口、数据库、用户名及本机保存的密码。

后端自动读取项目根目录 `.env`，已有系统环境变量优先。`DEMO_SEED=true` 用于初始化虚构的演示账号和数据；不是实际患者资料。网页演示账号与数据库账号不同。

### 数据库启停与检查

在项目根目录打开 PowerShell：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/database.ps1 status
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/database.ps1 start
.venv/Scripts/python.exe scripts/check_database.py
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/database.ps1 stop
```

关闭网站窗口不会删除数据，也不会停止数据库。重启电脑后，双击启动脚本即可重新启动；当前不注册 Windows 服务或开机自启。

### 业务操作的事务

护理圈和圈主成员关系在同一次事务中创建。确认一份护理记录或任务草稿时，系统先锁住这份草稿，再写入正式记录，并在草稿上保存正式记录的编号。两次同时确认同一草稿时，后到的请求返回已保存的编号。如果数据库拒绝最后一步，前面写入的正式记录也会回滚，家属可以重新确认。

照护者通过助手确认多天的不可用时间时，系统一起保存每天的时段和确认结果。确认前若有人改过相关时段，且新旧安排冲突，系统会要求重新核对。护理圈发布班表时也会锁定本圈并重新检查安排。助手在同一轮生成的草稿、近期对话和相关摘要在操作完成时一起提交。

上述修改使用现有表。重新启动后端后即生效，无需迁移已有患者资料。在项目根目录可运行以下回归测试，测试数据库使用临时文件。

```powershell
.venv/Scripts/python.exe -m pytest -q backend/tests/test_core_transactions.py backend/tests/test_schedule_transactions.py backend/tests/test_memory_transactions.py
```

### 文件位置

- PostgreSQL 程序：`../.local/server/pgsql`
- 持久化数据：`../.local/pgdata`
- 数据库日志：`../.local/postgresql.log`
- 项目 Python 环境：`.venv`

不要删除 `pgdata`，不要在数据库运行时复制它来做备份。正式备份使用随附的 `pg_dump.exe`。将项目搬到另一台电脑时需重新安装 Python 环境及 PostgreSQL，再还原逻辑备份；不要把当前虚拟环境当作可移植安装包。

下载来源：[PostgreSQL 官方 Windows 下载页](https://www.postgresql.org/download/windows/) 指向的 [EDB Windows binaries](https://www.enterprisedb.com/download-postgresql-binaries)。
