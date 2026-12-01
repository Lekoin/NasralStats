@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion
pushd "%~dp0"

echo.
echo === 1. Пересборка данных сайта из таблицы ===
if exist "vendor\node.exe" (
  "vendor\node.exe" site-v1\site.cjs
) else (
  where node >nul 2>&1
  if errorlevel 1 goto nonode
  node site-v1\site.cjs
)
if errorlevel 1 goto fail

echo.
echo === 2. Выкладка на GitHub Pages ===
git rev-parse --verify gh-pages >nul 2>&1
if errorlevel 1 (
  echo Нет локальной ветки gh-pages. Сначала: git fetch gh gh-pages:gh-pages
  goto fail
)

for /f "delims=" %%b in ('git rev-parse --abbrev-ref HEAD') do set RETURN_BRANCH=%%b

git checkout gh-pages
if errorlevel 1 goto fail

copy /Y "site-v1\index.html" "index.html" >nul
copy /Y "site-v1\shared.css" "shared.css" >nul
copy /Y "site-v1\page.js" "page.js" >nul
copy /Y "site-v1\data.js" "data.js" >nul
xcopy "site-v1\streamer\" "streamer\" /E /Y /Q >nul

git add -A
git -c core.safecrlf=false commit -m "Обновление данных сайта"
if errorlevel 1 echo (изменений нет — коммит пропущен)

git push origin gh-pages
if errorlevel 1 goto pushfail

git checkout "!RETURN_BRANCH!" >nul 2>&1
echo.
echo Готово. GitHub Pages пересоберёт сайт за 1-2 минуты:
echo https://lekoin.github.io/NasralStats/
echo.
goto end

:nonode
echo Ошибка: не найден Node.js (ни vendor\node.exe, ни node в PATH).
goto fail

:pushfail
git checkout "!RETURN_BRANCH!" >nul 2>&1
echo.
echo Ошибка push: проверьте токен GitHub (Contents: Read and write).
goto end

:fail
echo.
echo Сборка остановлена из-за ошибки выше.

:end
echo.
pause