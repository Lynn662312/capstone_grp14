@echo off
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\check_web_port.ps1
if errorlevel 11 goto port_in_use
if errorlevel 10 goto already_running
if errorlevel 1 goto end
echo Starting CareBridge...
if exist ..\.local\server\pgsql\bin\pg_ctl.exe (
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts\database.ps1 start
  if errorlevel 1 goto end
) else (
  echo Using the configured database, or local SQLite by default.
  echo If you configured PostgreSQL, ensure its server is running.
)
if not exist .venv\Scripts\python.exe (
  echo Create a Python virtual environment and install backend requirements first.
  goto end
)
.venv\Scripts\python.exe -m uvicorn backend.app:app --host 127.0.0.1 --port 8000
goto end
:already_running
echo CareBridge is already running. Opening the website...
start "" "http://127.0.0.1:8000"
goto end
:port_in_use
echo Port 8000 is being used by another application. Close it or use another port.
:end
pause
