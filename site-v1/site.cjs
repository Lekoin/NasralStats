const fs = require("fs");
const path = require("path");

const SITE = __dirname;
const CUR = path.join(SITE, "..", "lib", "data.cjs");
const data = require(CUR);

const fmt = (n) => Math.round(n).toLocaleString("ru-RU").replace(/\u00a0/g, " ");
const fdec = (n, d = 2) => Number(n).toFixed(d).replace(".", ",");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function round2(n) {
  return Math.round(n * 100) / 100;
}

async function main() {
  const cfg = JSON.parse(fs.readFileSync(path.join(SITE, "..", "настройки.json"), "utf8").replace(/^\uFEFF/, ""));
  const model = await data.build(cfg, path.join(SITE, ".."), () => {});
  // Дропнутые игры (красные в таблице): { имя: Set(названий) }
  const dropPath = path.join(SITE, "..", "дропы.csv");
  const dropsMap = new Map();
  if (fs.existsSync(dropPath)) {
    const norm = (x) => String(x).replace(/\u200b|\u200c|\u200d|\u200e|\u200f|\u2060|\u00a0|\ufeff/g, "").trim().toLowerCase();
    const dl = fs.readFileSync(dropPath, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
    for (let i = 1; i < dl.length; i++) {
      const parts = dl[i].split(";").map((s) => s.trim());
      if (!parts[0] || !parts[1]) continue;
      const pk = norm(parts[0]);
      if (!dropsMap.has(pk)) dropsMap.set(pk, new Set());
      dropsMap.get(pk).add(norm(parts[1]));
    }
  }
  const slidesDir = process.argv[2] ? path.resolve(process.argv[2]) : null;

  const PEOPLE = model.byTotal.map((p) => ({
    name: p.name,
    total: round2(p.total),
    auction: round2(p.auction),
    poloski: round2(p.poloski),
    viewers: p.viewers,
    hours: p.hours,
    rate: p.perViewerHour === null ? null : round2(p.perViewerHour),
    perHour: p.perHour === null ? null : round2(p.perHour),
    games: p.games.map((g) => ({
      title: g.title.replace(/[\u200b\u200c\u200d\u200e\u200f\u2060\u00a0\ufeff]/g, "").trim(),
      auction: round2(g.auction),
      poloski: round2(g.poloski),
    })),
    dropped: (function () {
      const set = dropsMap.get(String(p.name).trim().toLowerCase());
      if (!set) return 0;
      const normg = (x) => String(x).replace(/\u200b|\u200c|\u200d|\u200e|\u200f|\u2060|\u00a0|\ufeff/g, "").trim().toLowerCase();
      return round2(p.games.filter((g) => set.has(normg(g.title))).reduce((s, g) => s + g.auction, 0));
    })(),
    droppedGames: (function () {
      const set = dropsMap.get(String(p.name).trim().toLowerCase());
      if (!set) return [];
      const normg = (x) => String(x).replace(/\u200b|\u200c|\u200d|\u200e|\u200f|\u2060|\u00a0|\ufeff/g, "").trim().toLowerCase();
      return p.games.filter((g) => set.has(normg(g.title))).map((g) => g.title.replace(/[\u200b\u200c\u200d\u200e\u200f\u2060\u00a0\ufeff]/g, "").trim());
    })(),
    rankTotal: p.rankTotal,
    rankAuction: p.rankAuction,
    rankPoloski: p.rankPoloski,
    file: null,
  }));

  const totals = {
    totalAll: round2(model.totalAll),
    auctionAll: round2(model.auctionAll),
    poloskiAll: round2(model.poloskiAll),
    mean: round2(model.mean),
    median: round2(model.median),
  };

  const viewerRanks = [...PEOPLE].sort((a, b) => b.viewers - a.viewers);
  viewerRanks.forEach((p, i) => (p.rankViewers = i + 1));

  const files = slidesDir
    ? fs.readdirSync(slidesDir).filter((f) => /^\d\d-.*\.png$/.test(f)).map((f) => f.replace(/\.png$/, ""))
    : fs.readdirSync(path.join(SITE, "img")).filter((f) => /^\d\d-.*\.png$/.test(f)).map((f) => f.replace(/\.png$/, ""));
  const costFile = files.find((f) => /^01-/.test(f)) || "01-стоимость-зрителей";
  const bySuffix = new Map(files.filter((f) => !/^01-/.test(f)).map((f) => [f.replace(/^\d\d-/, ""), f]));
  const used = new Set([costFile]);
  for (const p of PEOPLE) {
    const f = bySuffix.get(p.name);
    if (f) { p.file = f; used.add(f); } else { p.file = costFile; }
  }

  const todayJson = new Date();
  const MONTHS_JSON = ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];
  const dnumJson = (x) => String(x).padStart(2, "0");
  const snapDateJson = dnumJson(todayJson.getDate()) + "." + dnumJson(todayJson.getMonth() + 1) + "." + todayJson.getFullYear();
  let snapDayJson = 1;
  if (cfg["начало_ивента"]) {
    const st = new Date(cfg["начало_ивента"] + "T00:00:00");
    snapDayJson = Math.max(1, Math.floor((new Date(todayJson.getFullYear(), todayJson.getMonth(), todayJson.getDate()) - new Date(st.getFullYear(), st.getMonth(), st.getDate())) / 86400000) + 1);
  }
  const snapJson = { date: snapDateJson, label: todayJson.getDate() + " " + MONTHS_JSON[todayJson.getMonth()], day: snapDayJson };
  fs.writeFileSync(path.join(SITE, "data.json"), JSON.stringify({ PEOPLE, totals, snap: snapJson }, null, 2), "utf8");

  const rows = PEOPLE.map((p) =>
    "  { name:" + JSON.stringify(p.name) +
    ", total:" + p.total +
    ", auction:" + p.auction +
    ", poloski:" + p.poloski +
    ", viewers:" + p.viewers +
    ", hours:" + p.hours +
    ", rate:" + (p.rate === null ? "null" : p.rate) +
    ", perHour:" + (p.perHour === null ? "null" : p.perHour) +
    ", rankTotal:" + p.rankTotal +
    ", rankAuction:" + p.rankAuction +
    ", rankPoloski:" + p.rankPoloski +
    ", rankViewers:" + p.rankViewers +
    ", games:" + JSON.stringify(p.games) +
    ", dropped:" + p.dropped +
    ", file:" + JSON.stringify(p.file) + " }"
  );
  const today = new Date();
  const MONTHS = ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];
  const dnum = (x) => String(x).padStart(2, "0");
  const snapDate = dnum(today.getDate()) + "." + dnum(today.getMonth() + 1) + "." + today.getFullYear();
  let snapDay = 1;
  if (cfg["начало_ивента"]) {
    const start = new Date(cfg["начало_ивента"] + "T00:00:00");
    const diff = Math.floor((new Date(today.getFullYear(), today.getMonth(), today.getDate()) - new Date(start.getFullYear(), start.getMonth(), start.getDate())) / 86400000);
    snapDay = Math.max(1, diff + 1);
  }
  const snapLabel = today.getDate() + " " + MONTHS[today.getMonth()];

  // Аукционы по часам (из аукционы - аукционы.csv), без 30.11 19:00
  const gameKey = (w, g) => String(w).trim().toLowerCase() + "|" + String(g).replace(/[\u200b\u200c\u200d\u200e\u200f\u202a\u202b\u202c\u202d\u202e\u2060\u2066\u2067\u2068\u2069\ufeff\u00a0]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
  const sumByGame = new Map();
  for (const per of PEOPLE) for (const gm of (per.games || [])) {
    const k = gameKey(per.name, gm.title);
    if (!sumByGame.has(k)) sumByGame.set(k, []);
    sumByGame.get(k).push(gm.auction);
  }
  let sumCursor = new Map();
  function resetSumCursor() {
    sumCursor = new Map();
    for (const [k, arr] of sumByGame) sumCursor.set(k, arr.slice());
  }
  function auctionSum(r) {
    const k = gameKey(r[0], r[1]);
    const arr = sumCursor.get(k);
    const fallback = Math.round((Number(String(r[2]).replace(/\s/g, "").replace(",", ".")) || 0) * 100) / 100;
    if (!arr || !arr.length) return fallback;
    let i = arr.findIndex((v) => Math.abs(v - fallback) < 0.005);
    if (i < 0) i = 0;
    return arr.splice(i, 1)[0];
  }
  function computeHours() {
    resetSumCursor();
    const p = path.join(SITE, "..", "аукционы - аукционы.csv");
    if (!fs.existsSync(p)) return [];
    const txt = fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "");
    const rr = []; let row = [], f = "", q = false;
    for (let i = 0; i < txt.length; i++) {
      const c = txt[i];
      if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else { if (c === '"') q = true; else if (c === ',') { row.push(f); f = ""; } else if (c === '\n') { row.push(f); f = ""; rr.push(row); row = []; } else if (c === '\r') {} else f += c; }
    }
    if (f.length || row.length) { row.push(f); rr.push(row); }
    const rows2 = rr.filter((r) => r.length > 1 && r[0].trim()).slice(1);
    const normD = (s) => { const a = String(s).trim().split("."); return String(Number(a[0])).padStart(2, "0") + "." + String(Number(a[1])).padStart(2, "0"); };
    const byHour = {};
    for (const r of rows2) {
      const sum = auctionSum(r);
      const d = normD(r[3]);
      if (!/^\d{1,2}:\d{2}$/.test(String(r[4]).trim())) continue;
      const h = Number(String(r[4]).trim().split(":")[0]);
      if (d === "30.11" && h === 19) continue;
      byHour[h] = (byHour[h] || 0) + sum;
    }
    return Object.keys(byHour).map(Number).sort((a, b) => a - b).map((h) => ({ h: h, sum: Math.round(byHour[h]) }));
  }
  const HOURS = computeHours();

  // Донаты по датам (включая 30.11)
  function computeDays() {
    resetSumCursor();
    const p = path.join(SITE, "..", "аукционы - аукционы.csv");
    if (!fs.existsSync(p)) return [];
    const txt = fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "");
    const rr = []; let row = [], f = "", q = false;
    for (let i = 0; i < txt.length; i++) {
      const c = txt[i];
      if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else { if (c === '"') q = true; else if (c === ',') { row.push(f); f = ""; } else if (c === '\n') { row.push(f); f = ""; rr.push(row); row = []; } else if (c === '\r') {} else f += c; }
    }
    if (f.length || row.length) { row.push(f); rr.push(row); }
    const rows2 = rr.filter((r) => r.length > 1 && r[0].trim()).slice(1);
    const normD = (s) => { const a = String(s).trim().split("."); return String(Number(a[0])).padStart(2, "0") + "." + String(Number(a[1])).padStart(2, "0"); };
    const byDay = {};
    for (const r of rows2) {
      const sum = auctionSum(r);
      const d = normD(r[3]);
      if (!byDay[d]) byDay[d] = { sum: 0, n: 0 };
      byDay[d].sum += sum; byDay[d].n++;
    }
    const dnum = (d) => { const a = d.split(".").map(Number); return a[1] * 100 + a[0]; };
    return Object.keys(byDay).sort((a, b) => dnum(a) - dnum(b)).map((d) => ({ d: d, sum: Math.round(byDay[d].sum), n: byDay[d].n }));
  }
  const DAYS = computeDays();

  // Полный список аукционов с датой/временем для страницы рейтинга
  function computeAuctions() {
    resetSumCursor();
    const p = path.join(SITE, "..", "аукционы - аукционы.csv");
    if (!fs.existsSync(p)) return [];
    const txt = fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "");
    const rr = []; let row = [], f = "", q = false;
    for (let i = 0; i < txt.length; i++) {
      const c = txt[i];
      if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else { if (c === '"') q = true; else if (c === ',') { row.push(f); f = ""; } else if (c === '\n') { row.push(f); f = ""; rr.push(row); row = []; } else if (c === '\r') {} else f += c; }
    }
    if (f.length || row.length) { row.push(f); rr.push(row); }
    const rows2 = rr.filter((r) => r.length > 1 && r[0].trim()).slice(1);
    const normD = (s) => { const a = String(s).trim().split("."); return String(Number(a[0])).padStart(2, "0") + "." + String(Number(a[1])).padStart(2, "0"); };
    const normT = (s) => { const v = String(s).trim(); if (!/^\d{1,2}:\d{2}$/.test(v)) return "—"; const a = v.split(":"); return String(Number(a[0])).padStart(2, "0") + ":" + String(Number(a[1] || 0)).padStart(2, "0"); };
    const fileBy = new Map(PEOPLE.map((x) => [String(x.name), x.file]));
    return rows2.map((r) => ({
      who: String(r[0]).trim(),
      game: String(r[1]).replace(/[\u200b\u200c\u200d\u200e\u200f\u2060\u00a0\ufeff]/g, "").trim(),
      sum: auctionSum(r),
      date: normD(r[3]),
      time: normT(r[4]),
      file: fileBy.get(String(r[0]).trim()) || "",
    }));
  }
  const AUCTIONS = computeAuctions();

  const dataJs = "window.PEOPLE = [\n" + rows.join(",\n") + "\n];\n" +
    "window.TOTALS = " + JSON.stringify(totals) + ";\n" +
    "window.COST_SLIDE = " + JSON.stringify(costFile) + ";\n" +
    "window.HOURS = " + JSON.stringify(HOURS) + ";\n" +
    "window.DAYS = " + JSON.stringify(DAYS) + ";\n" +
    "window.AUCTIONS = " + JSON.stringify(AUCTIONS) + ";\n" +
    "window.SNAP = { date: " + JSON.stringify(snapDate) + ", label: " + JSON.stringify(snapLabel) + ", day: " + snapDay + " };\n";
  fs.writeFileSync(path.join(SITE, "data.js"), dataJs, "utf8");

  console.log("итого по таблице: " + fmt(totals.totalAll) + " ₽, участников: " + PEOPLE.length);

  if (slidesDir) {
    const imgDir = path.join(SITE, "img");
    fs.mkdirSync(imgDir, { recursive: true });
    for (const f of files) fs.copyFileSync(path.join(slidesDir, f + ".png"), path.join(imgDir, f + ".png"));
  }

  require("child_process").execFileSync(
    path.join(SITE, "..", "vendor", "node.exe"),
    [path.join(SITE, "make-pages.cjs")],
    { stdio: "inherit", cwd: SITE }
  );

  const orphans = files.filter((f) => !used.has(f));
  console.log("слайдов в img: " + files.length + ", стримеров: " + PEOPLE.length);
  if (orphans.length) console.log("не привязаны к стримеру: " + orphans.join(", "));
}

main().catch((e) => { console.error(e); process.exit(1); });
