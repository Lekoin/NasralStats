@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion

rem ============================================================
rem  Обновление сайта статистики NASRAL
rem
rem  Работает в ДВУХ папках и никогда не переключает ветки
rem  внутри папки проекта — сайт не может сломать исходники.
rem
rem   ПРОЕКТ  = папка со скриптами (vendor, lib, site-v1)
rem   САЙТ    = отдельный клон ветки gh-pages (публикация)
rem
rem  Если папки лежат не рядом — поправьте две строки ниже.
rem ============================================================
set "PROJECT=C:\Users\qxuis\Documents\Проект по умолчанию\slides\NasralStats"
set "SITE=C:\Users\qxuis\NasralStatsSite"

echo.
echo === 1. Пересборка данных сайта из таблицы ===
if not exist "%PROJECT%\site-v1\site.cjs" goto noproject

if exist "%PROJECT%\vendor\node.exe" (
  "%PROJECT%\vendor\node.exe" "%PROJECT%\site-v1\site.cjs"
) else (
  where node >nul 2>&1
  if errorlevel 1 goto nonode
  node "%PROJECT%\site-v1\site.cjs"
)
if errorlevel 1 goto fail

echo.
echo === 2. Проверка данных ===
if not exist "%SITE%\.git" goto nositedir
git -C "%SITE%" rev-parse --abbrev-ref HEAD | findstr /x /c:"gh-pages" >nul
if errorlevel 1 (
  echo В папке сайта сейчас не ветка gh-pages. Ничего не трогаю.
  goto fail
)

echo.
echo === 3. Копирование сайта в клон публикации ===
copy /Y "%PROJECT%\site-v1\index.html"  "%SITE%\index.html"  >nul
copy /Y "%PROJECT%\site-v1\shared.css"  "%SITE%\shared.css"  >nul
copy /Y "%PROJECT%\site-v1\page.js"     "%SITE%\page.js"     >nul
copy /Y "%PROJECT%\site-v1\data.js"     "%SITE%\data.js"     >nul
robocopy "%PROJECT%\site-v1\streamer" "%SITE%\streamer" /MIR /NJH /NJS /NFL /NDL /NP >nul

echo.
echo === 4. Коммит и отправка ===
git -C "%SITE%" add -A
git -C "%SITE%" -c core.safecrlf=false commit -m "Обновление данных сайта"
if errorlevel 1 echo (изменений нет — коммит не нужен)

git -C "%SITE%" push origin gh-pages
if errorlevel 1 goto pushfail

echo.
echo Готово. GitHub Pages обновит сайт за 1-2 минуты:
echo    https://lekoin.github.io/NasralStats/
echo.
echo Исходники проекта не тронуты:
echo    %PROJECT%
echo.
goto end

:noproject
echo Ошибка: не найдено %PROJECT%\site-v1\site.cjs
goto fail

:nositedir
echo Ошибка: нет папки сайта %SITE% ^(нужен клон ветки gh-pages^).
goto fail

:nonode
echo Ошибка: не найден Node.js (ни vendor\node.exe, ни node в PATH).
goto fail

:pushfail
echo.
echo Ошибка отправки: проверьте токен GitHub ^(право Contents: Read and write^).
goto end

:fail
echo.
echo Обновление остановлено. Ничего не сломано.

:end
echo.
pause
