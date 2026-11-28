@echo off
title ToyotaTech - Ambiente Local (Sem AWS)
echo ============================================================
echo Iniciando ToyotaTech Localmente (Sem AWS)...
echo ============================================================

start "ToyotaTech Local Backend (Porta 4000)" cmd /k "cd /d "%~dp0" && node apps\server\local-server.mjs"
timeout /t 2 /nobreak >nul
cd /d "%~dp0apps\mobile"
call npm.cmd run web
