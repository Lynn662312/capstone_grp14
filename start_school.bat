@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  py -3 -m venv .venv
  if errorlevel 1 goto failed
)
".venv\Scripts\python.exe" -m pip install -r school_demo\requirements.txt
if errorlevel 1 goto failed
".venv\Scripts\python.exe" -m school_demo %*
if errorlevel 1 goto failed
exit /b 0
:failed
echo.
echo School app could not start. Read the error above and school_demo\README.md.
pause
exit /b 1
