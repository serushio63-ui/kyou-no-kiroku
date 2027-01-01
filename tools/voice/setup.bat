@echo off
setlocal
chcp 65001 >nul
set "APP=%LOCALAPPDATA%\rokuon-nikki"
set "PY=%LOCALAPPDATA%\Programs\Python\Python312\python.exe"
set PYTHONUTF8=1
if not exist "%PY%" winget install -e --id Python.Python.3.12 --scope user --accept-package-agreements --accept-source-agreements
if not exist "%PY%" goto fail
if not exist "%APP%\app" mkdir "%APP%\app"
copy /y "%~dp0*.py" "%APP%\app\" >nul || goto fail
if not exist "%APP%\venv\Scripts\python.exe" "%PY%" -m venv "%APP%\venv" || goto fail
"%APP%\venv\Scripts\python.exe" -m pip install -q "faster-whisper==1.2.1" "av==15.1.0" "ctranslate2==4.9.5" || goto fail
"%APP%\venv\Scripts\python.exe" -c "import faster_whisper" 2>nul || winget install -e --id Microsoft.VCRedist.2015+.x64 --accept-package-agreements --accept-source-agreements
"%APP%\venv\Scripts\python.exe" -c "import faster_whisper" || goto fail
"%APP%\venv\Scripts\python.exe" "%APP%\app\setup.py" || goto fail
exit /b 0
:fail
echo.
echo Setup stopped. Please copy the messages above and show them to Claude.
pause
exit /b 1
