@echo off
rem Остановить публичный сервер и туннель (двойной клик)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0stop-public.ps1"
pause
