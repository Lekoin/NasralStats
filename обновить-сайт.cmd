@echo off
chcp 65001 >nul
setlocal
rem Thin wrapper: run the reliable updater (node). See update.cjs.
set "SITE=%~dp0"
"%SITE%vendor\node.exe" "%SITE%update.cjs"
echo.
pause
endlocal