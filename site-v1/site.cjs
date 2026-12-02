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
    const norm = (x) => String(x).replace(/\u200b|\u200c|\u200d|\ufeff/g, "").trim().toLowerCase();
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
      title: g.title.replace(/[\u200b\u200c\u200d\ufeff]/g, "").trim(),
      auction: round2(g.auction),
      poloski: round2(g.poloski),
    })),
    dropped: (function () {
      const set = dropsMap.get(String(p.name).trim().toLowerCase());
      if (!set) return 0;
      const normg = (x) => String(x).replace(/\u200b|\u200c|\u200d|\ufeff/g, "").trim().toLowerCase();
      return round2(p.games.filter((g) => set.has(normg(g.title))).reduce((s, g) => s + g.auction, 0));
    })(),
    droppedGames: (function () {
      const set = dropsMap.get(String(p.name).trim().toLowerCase());
      if (!set) return [];
      const normg = (x) => String(x).replace(/\u200b|\u200c|\u200d|\ufeff/g, "").trim().toLowerCase();
      return p.games.filter((g) => set.has(normg(g.title))).map((g) => g.title.replace(/[\u200b\u200c\u200d\ufeff]/g, "").trim());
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
  const dataJs = "window.PEOPLE = [\n" + rows.join(",\n") + "\n];\n" +
    "window.TOTALS = " + JSON.stringify(totals) + ";\n" +
    "window.COST_SLIDE = " + JSON.stringify(costFile) + ";\n" +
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
