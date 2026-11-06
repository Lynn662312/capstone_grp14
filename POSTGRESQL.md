# 本机 PostgreSQL 使用说明

本项目使用独立的本机 PostgreSQL，程序及数据均在 `F:\assignment_2\assignment_cap\.local`，不占用系统数据库目录。

## 启动

双击项目根目录的 `start_windows.bat`。脚本先启动 PostgreSQL，再启动网站。

- 网站：http://127.0.0.1:8000
- API 文档：http://127.0.0.1:8000/docs
- 数据库主机：`127.0.0.1`
- 端口：`5432`
- 数据库：`dementia_care`
- 项目数据库用户名：`carebridge`（非超级用户）

随机生成的项目密码保存在项目 `.env` 的 `DATABASE_URL` 中；数据库管理账号及密码位于上一级 `.local/database-credentials.json`。不要提交或分享这两个文件。它们已加入 Git 忽略规则。数据库管理工具连接时填写上述主机、端口、数据库、用户名及本机保存的密码。

后端自动读取项目根目录 `.env`，已有系统环境变量优先。`DEMO_SEED=true` 用于初始化虚构的演示账号和数据；不是实际患者资料。网页演示账号与数据库账号不同。

## 数据库启停与检查

在项目根目录打开 PowerShell：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/database.ps1 status
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/database.ps1 start
.venv/Scripts/python.exe scripts/check_database.py
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/database.ps1 stop
```

关闭网站窗口不会删除数据，也不会停止数据库。重启电脑后，双击启动脚本即可重新启动；当前不注册 Windows 服务或开机自启。

## 文件位置

- PostgreSQL 程序：`../.local/server/pgsql`
- 持久化数据：`../.local/pgdata`
- 数据库日志：`../.local/postgresql.log`
- 项目 Python 环境：`.venv`

不要删除 `pgdata`，不要在数据库运行时复制它来做备份。正式备份使用随附的 `pg_dump.exe`。将项目搬到另一台电脑时需重新安装 Python 环境及 PostgreSQL，再还原逻辑备份；不要把当前虚拟环境当作可移植安装包。

下载来源：[PostgreSQL 官方 Windows 下载页](https://www.postgresql.org/download/windows/) 指向的 [EDB Windows binaries](https://www.enterprisedb.com/download-postgresql-binaries)。
