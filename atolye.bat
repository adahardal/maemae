@echo off
rem Opens the card workshop on this computer. Close this window when you are done.
cd /d "%~dp0"
start "" http://localhost:5173/atolye.html
python -m http.server 5173 --bind 127.0.0.1
pause
