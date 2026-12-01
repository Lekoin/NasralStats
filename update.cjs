// Обновление сайта статистики NASRAL — один надёжный шаг.
// Запуск:  $SITE\vendor\node.exe $SITE\update.cjs   (или через обновить-сайт.cmd)
// Все скрипты сборки (site-v1, lib, vendor) лежат рядом (клон ветки gh-pages).
// Свежий онлайн.csv берётся из папки проекта и копируется сюда.

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const SITE = __dirname;
const PROJECT = String.raw`C:\Users\qxuis\Documents\Проект по умолчанию\slides\NasralStats`;
const NODE = path.join(SITE, "vendor", "node.exe");

const ok = (m) => console.log("\n" + m);
const err = (m) => { console.error("\nОШИБКА: " + m); process.exit(1); };

function run(args, cwd) {
  return execFileSync(NODE, args, { cwd: cwd || SITE, stdio: "inherit", encoding: "utf8" });
}
function runGit(args) {
  return execFileSync("git", ["-C", SITE, ...args], { stdio: "inherit", encoding: "utf8" });
}

// ---- 1. Свежий онлайн.csv из проекта ----
ok("=== 1. Копируем свежий онлайн.csv из папки проекта ===");
const srcOnline = path.join(PROJECT, "онлайн.csv");
if (!fs.existsSync(srcOnline)) err("не найден " + srcOnline);
if (!fs.existsSync(path.join(SITE, ".git"))) err("нет папки .git в " + SITE);
fs.copyFileSync(srcOnline, path.join(SITE, "онлайн.csv"));
console.log("онлайн.csv скопирован.");

// ---- 2. Пересборка ----
ok("=== 2. Пересборка данных ===");
if (!fs.existsSync(NODE)) err("не найден Node.js (" + NODE + ")");
run([path.join(SITE, "site-v1", "site.cjs")]);

// ---- 3. Синхронизация свежих данных на сайт ----
//  Корневые index.html / shared.css / page.js — ручные «читабельные»
//  версии, их НЕ перезаписываем. Обновляем только data.js и страницы
//  участников (streamer), которые генерирует сборка.
ok("=== 3. Синхронизация свежих данных на сайт ===");
fs.copyFileSync(path.join(SITE, "site-v1", "data.js"), path.join(SITE, "data.js"));

const srcStreamer = path.join(SITE, "site-v1", "streamer");
const dstStreamer = path.join(SITE, "streamer");
fs.rmSync(dstStreamer, { recursive: true, force: true });
fs.mkdirSync(dstStreamer, { recursive: true });
for (const f of fs.readdirSync(srcStreamer)) {
  fs.copyFileSync(path.join(srcStreamer, f), path.join(dstStreamer, f));
}
console.log("streamer/ обновлён (" + fs.readdirSync(dstStreamer).length + " файлов).");

// ---- 4. Коммит и публикация ----
ok("=== 4. Коммит и публикация ===");
runGit(["add", "-A"]);
try {
  runGit(["-c", "core.safecrlf=false", "commit", "-m", "Обновление данных сайта"]);
  console.log("коммит создан.");
} catch (e) {
  console.log("(изменений нет — коммит не нужен)");
}
runGit(["push", "origin", "gh-pages"]);

ok("Готово. GitHub Pages обновит сайт за 1-2 минуты:");
console.log("   https://lekoin.github.io/NasralStats/\n");