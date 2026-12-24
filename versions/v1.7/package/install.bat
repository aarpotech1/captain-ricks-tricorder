@echo off
REM Captain Rick's Personal Tricorder — one act: open this, the install runs.
REM It installs into "CaptainRicksTricorder" beside this file (or a folder you name).
set DIR=%~dp0
set TARGET=%~1
if "%TARGET%"=="" set TARGET=%DIR%..\CaptainRicksTricorder
python "%DIR%install_tricorder.py" "%TARGET%" --update-mode auto
