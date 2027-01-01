@echo off
chcp 65001 >nul
set PYTHONUTF8=1
"%LOCALAPPDATA%\rokuon-nikki\venv\Scripts\python.exe" "%LOCALAPPDATA%\rokuon-nikki\app\setup.py" --remove
pause
