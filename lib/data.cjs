const fs = require("fs");
const path = require("path");
const os = require("os");

const CFG_ROOT = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config");

function loadBundle(localName, skillPath) {
  const local = path.join(__dirname, "..", "vendor", localName);
  if (fs.existsSync(local)) return require(local);
  return require(path.join(CFG_ROOT, "gigatool", "skills", skillPath));
}

const ExcelJS = loadBundle("exceljs.bundle.cjs", "xlsx/vendor/exceljs.bundle.cjs");

const NBSP = /\u00a0/g;

function fmtInt(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return Math.round(n).toLocaleString("ru-RU").replace(NBSP, " ");
}

function fmtDec(n, digits = 2) {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return n.toFixed(digits).replace(".", ",");
}

function cellText(v) {
  if (v === null || v === undefined) return "";
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (typeof v === "object") {
    if (Array.isArray(v.richText)) return v.richText.map((t) => t.text || "").join("");
    if (v.text !== undefined && v.text !== null) return String(v.text);
    if (v.result !== undefined && v.result !== null) return cellText(v.result);
  }
  return "";
}

// "461 831,41 ₽" и 461831.41 — оба варианта
function cellNumber(v) {
  let s = cellText(v).replace(NBSP, " ").replace(/[^\d.,\-]/g, "").replace(/\s/g, "");
  if (!s) return 0;
  if (s.includes(",") && s.includes(".")) {
    s = s.lastIndexOf(",") > s.lastIndexOf(".")
      ? s.replace(/\./g, "").replace(",", ".")
      : s.replace(/,/g, "");
  } else if (s.includes(",")) {
    s = s.replace(",", ".");
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false;
      } else field += ch;
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      row.push(field); field = "";
    } else if (ch === "\n") {
      row.push(field); rows.push(row); row = []; field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows;
}

// Общий разбор «двухстрочных» блоков: A — итог, B — имя, дальше пары «игра / аукцион / полоски»
function peopleFromRows(rows) {
  const people = [];
  const seen = new Set();
  const problems = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const name = cellText(row[1]).trim();
    if (!name || seen.has(name)) continue;
    if (/^(Участник|Цветовые|Пройдено|Дроп|Сумма аука|Погрешность|Предложени|Пожелани|Итого|Всего)/i.test(name)) continue;
    if (/^или$/i.test(name)) continue;

    const total = cellNumber(row[0]);
    const next = rows[i + 1] || [];
    const games = [];
    for (let k = 0; k < 60; k++) {
      const col = 2 + k * 2;
      const title = cellText(row[col]).trim();
      const auction = cellNumber(next[col]);
      const poloski = cellNumber(next[col + 1]);
      if (title || auction || poloski) games.push({ title: title.replace(/\s+$/, ""), auction, poloski });
    }
    if (!total && !games.length && !/^[A-Za-zА-Яа-я]/.test(name)) continue;

    const auction = games.reduce((s, g) => s + g.auction, 0);
    const poloski = games.reduce((s, g) => s + g.poloski, 0);
    const diff = Math.round((auction + poloski - total) * 100) / 100;
    if (total && Math.abs(diff) > 1) {
      problems.push(`${name}: итог ${fmtInt(total)} ₽, а части дают ${fmtInt(auction + poloski)} ₽ (расхождение ${fmtInt(diff)} ₽)`);
    }
    seen.add(name);
    people.push({ name, total, auction, poloski, games });
  }
  return { people, problems };
}

async function readBook(file, sheetName) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(file);
  const ws = (sheetName && wb.getWorksheet(sheetName)) || wb.worksheets[0];
  if (!ws) throw new Error("В книге нет листа " + sheetName);

  const rows = [];
  for (let r = 1; r <= 200; r++) {
    const row = ws.getRow(r);
    const cells = [];
    for (let c = 1; c <= 14; c++) cells.push(row.getCell(c).value);
    rows.push(cells);
  }
  return peopleFromRows(rows);
}

function googleCsvUrl(g) {
  const id = g.id || g["id"];
  const gid = g.gid === undefined || g.gid === null || g.gid === "" ? "0" : String(g.gid);
  return `https://docs.google.com/spreadsheets/d/${id}/export?format=csv&gid=${gid}`;
}

async function fetchText(url, timeoutMs = 30000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { redirect: "follow", signal: ctrl.signal });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return await res.text();
  } catch (e) {
    try {
      const { execFileSync } = require("child_process");
      const out = execFileSync("curl", ["-sL", "--max-time", String(Math.ceil(timeoutMs / 1000)), url], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
      if (out && out.trim()) return out;
    } catch (e2) {}
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

function readOnline(file) {
  const text = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const map = new Map();
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(";").map((s) => s.trim());
    if (!parts[0]) continue;
    const viewers = Number((parts[1] || "0").replace(",", ".")) || 0;
    const hours = Number((parts[2] || "0").replace(",", ".")) || 0;
    map.set(parts[0].toLowerCase(), { viewers, hours });
  }
  return map;
}

function median(values) {
  const v = values.filter((x) => x !== null).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

async function loadPeople(cfg, root, log) {
  const source = String(cfg["источник"] || "xlsx").toLowerCase();
  const g = cfg["google"];

  if (source === "google" && g && g.id) {
    try {
      const text = await fetchText(googleCsvUrl(g));
      const parsed = peopleFromRows(parseCsv(text));
      if (!parsed.people.length) throw new Error("в таблице нет строк с участниками");
      return { ...parsed, sourceKind: "google", sourceLabel: "Google Таблица" };
    } catch (e) {
      log("! Google Таблица недоступна (" + e.message + ") — беру локальную книгу");
    }
  }

  const bookPath = path.resolve(root, cfg["книга"]);
  if (!fs.existsSync(bookPath)) throw new Error("Нет книги с данными: " + bookPath);
  const parsed = await readBook(bookPath, cfg["лист"]);
  return { ...parsed, sourceKind: "xlsx", sourceLabel: path.basename(bookPath) };
}

function build(cfg, root, log = () => {}) {
  return (async () => {
    const { people, problems, sourceKind, sourceLabel } = await loadPeople(cfg, root, log);
    const online = readOnline(path.resolve(root, cfg["онлайн"]));
    const onlineFixes = cfg["правки_онлайн"] || {};
    for (const [who, fix] of Object.entries(onlineFixes)) {
      const key = String(who).trim().toLowerCase();
      const rec = online.get(key) || { viewers: 0, hours: 0 };
      if (fix["зрители"] !== undefined && fix["зрители"] !== null) rec.viewers = Number(fix["зрители"]);
      if (fix["часы"] !== undefined && fix["часы"] !== null) rec.hours = Number(fix["часы"]);
      online.set(key, rec);
      log("правка онлайна: " + who + " → " + rec.viewers + " зр. / " + rec.hours + " ч");
    }

    const missingOnline = [];
    const rows = people.map((p) => {
      const o = online.get(p.name.toLowerCase());
      if (!o) missingOnline.push(p.name);
      const viewers = o ? o.viewers : 0;
      const hours = o ? o.hours : 0;
      const viewerHours = viewers * hours;
      return {
        ...p,
        viewers,
        hours,
        viewerHours,
        hasOnline: Boolean(o),
        perViewer: viewers ? p.total / viewers : null,
        perHour: hours ? p.total / hours : null,
        perViewerHour: viewerHours ? p.total / viewerHours : null,
      };
    });

    const byTotal = [...rows].sort((a, b) => b.total - a.total);
    byTotal.forEach((r, i) => (r.rankTotal = i + 1));
    const byAuction = [...rows].sort((a, b) => b.auction - a.auction);
    byAuction.forEach((r, i) => (r.rankAuction = i + 1));
    const byPoloski = [...rows].sort((a, b) => b.poloski - a.poloski);
    byPoloski.forEach((r, i) => (r.rankPoloski = i + 1));

    const totalAll = rows.reduce((s, r) => s + r.total, 0);
    const auctionAll = rows.reduce((s, r) => s + r.auction, 0);
    const poloskiAll = rows.reduce((s, r) => s + r.poloski, 0);
    const mean = rows.length ? totalAll / rows.length : 0;
    const med = median(rows.map((r) => r.total));
    const leader = byTotal[0] || null;

    const costRanking = rows
      .filter((r) => r.perViewerHour !== null)
      .sort((a, b) => b.perViewerHour - a.perViewerHour);
    costRanking.forEach((r, i) => (r.rankCost = i + 1));

    return {
      rows, byTotal, costRanking, totalAll, auctionAll, poloskiAll,
      mean, median: med, leader, problems, missingOnline, sourceKind, sourceLabel,
    };
  })();
}

module.exports = { build, readBook, readOnline, peopleFromRows, parseCsv, fmtInt, fmtDec };
