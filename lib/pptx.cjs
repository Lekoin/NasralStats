const path = require("path");
const fs = require("fs");
const os = require("os");
const { fmtInt, fmtDec } = require("./data.cjs");

const CFG_ROOT = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config");

function loadBundle(localName, skillPath) {
  const local = path.join(__dirname, "..", "vendor", localName);
  if (fs.existsSync(local)) return require(local);
  return require(path.join(CFG_ROOT, "gigatool", "skills", skillPath));
}

const PptxGenJS = loadBundle("pptxgenjs.bundle.cjs", "pptxgenjs-presentation/vendor/pptxgenjs.bundle.cjs");

const C = {
  bg: "0A0E13",
  panel: "0C141B",
  card: "0F1720",
  border: "182430",
  line: "16202B",
  ink: "F1F6FB",
  soft: "C7D4E1",
  muted: "93A4B7",
  dim: "5B6B7C",
  faint: "42505F",
  faint2: "4C5C6D",
  teal: "2DD4BF",
  tealBar: "1F8F84",
  red: "EF4444",
  track: "121A23",
  gold: "FCD34D",
  silver: "CBD5E1",
  bronze: "FDBA74",
};

const M = 0.85;
const W = 13.3333;
const H = 7.5;
const CW = W - M * 2;

function rect(slide, o) {
  slide.addShape(o.round ? PptxGenJS.ShapeType.roundRect : PptxGenJS.ShapeType.rect, {
    x: o.x, y: o.y, w: o.w, h: o.h,
    fill: { color: o.fill },
    line: o.line ? { color: o.line, width: 1 } : { width: 0 },
    rectRadius: o.round ? 0.06 : undefined,
  });
}

function text(slide, o) {
  slide.addText(o.text, {
    x: o.x, y: o.y, w: o.w, h: o.h,
    fontFace: "Segoe UI",
    fontSize: o.size || 10,
    color: o.color || C.soft,
    bold: Boolean(o.bold),
    align: o.align || "left",
    valign: o.valign || "middle",
    charSpacing: o.spacing || 0,
    margin: 0,
    wrap: o.wrap !== false,
    lineSpacingMultiple: o.ls || 1,
  });
}

function bar(slide, x, y, w, ratio, color) {
  rect(slide, { x, y, w, h: 0.05, fill: C.track });
  rect(slide, { x, y, w: Math.max(w * ratio, 0.03), h: 0.05, fill: color });
}

function header(slide, cfg, page) {
  text(slide, { x: M, y: 0.28, w: 6, h: 0.2, text: cfg["шапка"] || "NASRAL 2026 · Донаты", size: 8, color: C.dim, spacing: 2 });
  text(slide, { x: W - M - 4, y: 0.28, w: 4, h: 0.2, text: cfg["дата"] || "", size: 8, color: C.faint, spacing: 2, align: "right" });
  rect(slide, { x: M, y: 0.58, w: CW, h: 0.012, fill: C.line });
  if (page) text(slide, { x: M, y: H - 0.34, w: CW, h: 0.2, text: page, size: 7.5, color: C.faint });
}

function slideCost(pptx, model, cfg) {
  const s = pptx.addSlide();
  s.background = { color: C.bg };
  header(s, cfg, "Часы просмотра = средний онлайн × часы эфира · суммы из книги «" + path.basename(cfg["книга"]) + "»");

  text(s, { x: M, y: 0.7, w: 7.4, h: 0.62, text: "Стоимость зрителей", size: 32, bold: true, color: "FFFFFF" });
  text(s, {
    x: W - M - 5.0, y: 0.7, w: 5.0, h: 0.62,
    text: "Донаты делим на число зрителей и часы эфира.\nПолучаем, сколько рублей приносит один зритель за час просмотра.",
    size: 9, color: C.muted, align: "right", ls: 1.15,
  });

  const hy = 1.5;
  text(s, { x: M, y: hy, w: 0.4, h: 0.2, text: "№", size: 7, color: C.faint2, spacing: 1.2 });
  text(s, { x: 1.3, y: hy, w: 3.0, h: 0.2, text: "УЧАСТНИК", size: 7, color: C.faint2, spacing: 1.2 });
  text(s, { x: 8.35, y: hy, w: 1.9, h: 0.2, text: "₽ ЗА ЧАС ЗРИТЕЛЯ", size: 7, color: C.faint2, spacing: 1.2, align: "right" });
  text(s, { x: 10.3, y: hy, w: 2.18, h: 0.2, text: "ЧАСОВ ПРОСМОТРА", size: 7, color: C.faint2, spacing: 1.2, align: "right" });
  rect(s, { x: M, y: hy + 0.24, w: CW, h: 0.01, fill: "1B2733" });

  const list = model.costRanking;
  const max = list.length ? list[0].perViewerHour : 1;
  const rowH = 0.315;
  const y0 = 1.82;

  list.forEach((r, i) => {
    const y = y0 + i * rowH;
    const medal = i === 0 ? C.gold : i === 1 ? C.silver : i === 2 ? C.bronze : null;
    if (i % 2 === 1) rect(s, { x: M, y: y - 0.02, w: CW, h: rowH - 0.02, fill: "0D151C" });

    text(s, { x: M, y, w: 0.4, h: rowH - 0.04, text: String(i + 1), size: 9, bold: true, color: medal || C.dim });
    text(s, { x: 1.3, y: y + 0.01, w: 2.95, h: 0.17, text: r.name, size: 10.5, bold: true, color: C.ink });
    text(s, {
      x: 1.3, y: y + 0.17, w: 2.95, h: 0.13,
      text: `${fmtInt(r.viewers)} зрителей · ${fmtDec(r.hours, 1)} ч эфира`,
      size: 7.5, color: C.dim,
    });
    bar(s, 4.35, y + 0.135, 4.0, r.perViewerHour / max, medal || C.tealBar);
    text(s, { x: 8.35, y, w: 1.9, h: rowH - 0.04, text: fmtDec(r.perViewerHour) + " ₽", size: 10.5, bold: true, color: C.ink, align: "right" });
    text(s, { x: 10.3, y, w: 2.18, h: rowH - 0.04, text: fmtInt(r.viewerHours), size: 8.5, color: "7F91A5", align: "right" });
  });

  return s;
}

function slideStats(pptx, model, cfg) {
  const s = pptx.addSlide();
  s.background = { color: C.bg };
  const p = model.target;
  let gapTo = null;
  if (p.rankTotal > 1) {
    const above = model.byTotal[p.rankTotal - 2];
    gapTo = { person: above.name, rank: above.rankTotal, total: above.total, need: above.total - p.total };
  }
  header(s, cfg, "Снимок " + (cfg["снимок"] || "") + " · онлайн: Twitch — SullyGnome, Kick — StreamerStats");

  text(s, { x: M, y: 0.66, w: 8.4, h: 0.5, text: `${p.name}: вся статистика`, size: 26, bold: true, color: "FFFFFF" });
  text(s, {
    x: W - M - 3.6, y: 0.7, w: 3.6, h: 0.45,
    text: `Снимок ${cfg["снимок"] || ""}\n${model.rows.length} участников`,
    size: 9, color: C.dim, align: "right", ls: 1.15,
  });

  const kpi = [
    { label: "ВСЕГО СОБРАНО", value: fmtInt(p.total) + " ₽", sub: `${fmtDec(p.total / model.totalAll * 100, 1)}% от всех донатов`, accent: C.teal },
    { label: "АУКЦИОН", value: fmtInt(p.auction) + " ₽", sub: `${fmtInt(p.total ? p.auction / p.total * 100 : 0)}% его суммы`, accent: C.teal },
    { label: "ПОЛОСКИ", value: fmtInt(p.poloski) + " ₽", sub: `${fmtInt(p.total ? p.poloski / p.total * 100 : 0)}% его суммы`, accent: C.red, hot: true },
    { label: "₽ ЗА ЧАС", value: fmtInt(p.perHour) + " ₽", sub: `${fmtDec(p.hours, 1)} ч в эфире`, accent: C.teal },
  ];
  const kw = (CW - 3 * 0.2) / 4;
  kpi.forEach((k, i) => {
    const x = M + i * (kw + 0.2);
    rect(s, { x, y: 1.32, w: kw, h: 0.98, fill: C.card, line: "1B2733", round: true });
    rect(s, { x, y: 1.32, w: 0.035, h: 0.98, fill: k.accent });
    text(s, { x: x + 0.18, y: 1.4, w: kw - 0.3, h: 0.16, text: k.label, size: 6.5, color: C.dim, spacing: 1.2 });
    text(s, { x: x + 0.18, y: 1.57, w: kw - 0.3, h: 0.36, text: k.value, size: 21, bold: true, color: k.hot ? C.red : "FFFFFF" });
    text(s, { x: x + 0.18, y: 1.96, w: kw - 0.3, h: 0.16, text: k.sub, size: 7.5, color: "7E93A8" });
  });

  const LX = M, LW = 5.62, RX = M + LW + 0.22, RW = CW - LW - 0.22;

  function panel(x, y, w, h, title) {
    rect(s, { x, y, w, h, fill: C.panel, line: C.border, round: true });
    text(s, { x: x + 0.22, y: y + 0.13, w: w - 0.44, h: 0.16, text: title, size: 6.5, color: "54657A", spacing: 1.4 });
  }

  // Положение
  panel(LX, 2.46, LW, 2.02, "ПОЛОЖЕНИЕ В ТАБЛИЦЕ");
  const ranks = [
    { label: "По сумме", rank: p.rankTotal, ratio: p.total / model.leader.total, note: `выше только ${p.rankTotal - 1} участников` },
    { label: "По аукциону", rank: p.rankAuction, ratio: p.auction / Math.max(...model.rows.map((r) => r.auction)), note: `аукционы: ${fmtInt(p.auction)} ₽` },
    { label: "По полоскам", rank: p.rankPoloski, ratio: p.poloski / Math.max(...model.rows.map((r) => r.poloski)), note: `полоски: ${fmtInt(p.poloski)} ₽` },
  ];
  ranks.forEach((r, i) => {
    const y = 2.74 + i * 0.55;
    text(s, { x: LX + 0.22, y, w: 1.0, h: 0.34, text: r.label, size: 9.5, color: C.muted });
    text(s, { x: LX + 1.2, y, w: 0.55, h: 0.34, text: String(r.rank), size: 15, bold: true, color: C.red, align: "right" });
    text(s, { x: LX + 1.78, y: y + 0.02, w: 0.5, h: 0.3, text: "/ " + model.rows.length, size: 8, color: C.dim });
    bar(s, LX + 2.3, y + 0.14, 1.25, r.ratio, C.tealBar);
    text(s, { x: LX + 3.65, y, w: LW - 3.85, h: 0.34, text: r.note, size: 7.5, color: C.dim, align: "right" });
  });

  // На фоне остальных
  panel(LX, 4.6, LW, 2.22, "НА ФОНЕ ОСТАЛЬНЫХ");
  const cmp = [
    { name: "Лидер · " + model.leader.name, value: model.leader.total, ratio: 1, rel: model.leader.total / p.total },
    { name: "Среднее на участника", value: model.mean, ratio: model.mean / model.leader.total, rel: model.mean / p.total },
    { name: "Медиана", value: model.median, ratio: model.median / model.leader.total, rel: model.median / p.total },
    { name: p.name, value: p.total, ratio: p.total / model.leader.total, rel: 1, me: true },
  ];
  cmp.forEach((r, i) => {
    const y = 4.88 + i * 0.46;
    text(s, { x: LX + 0.22, y, w: 2.0, h: 0.36, text: r.name, size: 9, color: r.me ? C.red : C.muted, bold: r.me });
    text(s, { x: LX + 2.2, y, w: 1.15, h: 0.36, text: fmtInt(r.value) + " ₽", size: 9, color: r.me ? C.red : C.soft, align: "right" });
    bar(s, LX + 3.45, y + 0.15, 1.55, r.ratio, r.me ? C.red : C.tealBar);
    text(s, { x: LX + 5.05, y, w: LW - 5.2, h: 0.36, text: "×" + fmtDec(r.rel, 1), size: 8, color: C.dim, align: "right" });
  });

  // Из чего сложилась сумма
  panel(RX, 2.46, RW, 1.42, "ИЗ ЧЕГО СЛОЖИЛАСЬ СУММА");
  const aucShare = p.total ? p.auction / p.total : 0;
  text(s, { x: RX + 0.22, y: 2.7, w: 2.5, h: 0.32, text: fmtInt(p.auction) + " ₽", size: 17, bold: true, color: "FFFFFF" });
  text(s, { x: RX + 0.22, y: 3.02, w: 2.5, h: 0.16, text: `аукцион · ${fmtInt(aucShare * 100)}%`, size: 7.5, color: "7E93A8" });
  text(s, { x: RX + 2.9, y: 2.7, w: 2.5, h: 0.32, text: fmtInt(p.poloski) + " ₽", size: 17, bold: true, color: C.red });
  text(s, { x: RX + 2.9, y: 3.02, w: 2.5, h: 0.16, text: `полоски · ${fmtInt((1 - aucShare) * 100)}%`, size: 7.5, color: "7E93A8" });
  rect(s, { x: RX + 0.22, y: 3.32, w: RW - 0.44, h: 0.1, fill: C.track });
  rect(s, { x: RX + 0.22, y: 3.32, w: (RW - 0.44) * aucShare, h: 0.1, fill: "2E6A87" });
  rect(s, { x: RX + 0.22 + (RW - 0.44) * aucShare, y: 3.32, w: (RW - 0.44) * (1 - aucShare), h: 0.1, fill: C.red });

  // Аукционы по играм
  panel(RX, 4.0, RW, 1.5, "АУКЦИОНЫ ПО ИГРАМ");
  const games = [...p.games].sort((a, b) => b.auction - a.auction).slice(0, 2);
  games.forEach((g, i) => {
    const y = 4.28 + i * 0.36;
    text(s, { x: RX + 0.22, y, w: 3.4, h: 0.3, text: g.title, size: 9, color: C.ink });
    text(s, { x: RX + 3.6, y, w: 1.2, h: 0.3, text: fmtInt(g.auction) + " ₽", size: 9, bold: true, color: "FFFFFF", align: "right" });
    text(s, { x: RX + 4.85, y, w: 1.0, h: 0.3, text: fmtInt(p.auction ? g.auction / p.auction * 100 : 0) + "%", size: 7.5, color: C.dim, align: "right" });
  });
  text(s, {
    x: RX + 0.22, y: 5.02, w: RW - 0.44, h: 0.3,
    text: `${p.games.length} ${p.games.length === 1 ? "аукцион" : "аукциона"} · в среднем ${fmtInt(p.games.length ? p.auction / p.games.length : 0)} ₽ за аукцион`,
    size: 7.5, color: C.dim,
  });

  // Callout
  if (gapTo) {
    rect(s, { x: RX, y: 5.66, w: RW, h: 0.5, fill: "1A1114", line: "5A2026", round: true });
    text(s, { x: RX + 0.22, y: 5.66, w: RW - 2.6, h: 0.5, text: `До ${gapTo.rank}-го места не хватает ${fmtInt(gapTo.need)} ₽`, size: 9.5, color: "FCA5A5" });
    text(s, { x: RX + RW - 2.4, y: 5.66, w: 2.18, h: 0.5, text: `${gapTo.person} · ${fmtInt(gapTo.total)} ₽`, size: 7.5, color: "8FA3B8", align: "right" });
  }

  return s;
}

async function build(model, cfg, outDir) {
  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: "W16x9", width: W, height: H });
  pptx.layout = "W16x9";
  pptx.author = "NasralStats";
  pptx.title = "NASRAL 2026 · Донаты";

  slideCost(pptx, model, cfg);
  if (model.target) slideStats(pptx, model, cfg);

  const f1 = path.join(outDir, "стоимость-зрителей.pptx");
  const f2 = path.join(outDir, "статистика-" + (model.target ? model.target.name : "участник") + ".pptx");
  await pptx.writeFile({ fileName: f1 });
  return [f1, f2];
}

async function buildSeparate(model, cfg, outDir) {
  const out = [];
  const mk = () => {
    const p = new PptxGenJS();
    p.defineLayout({ name: "W16x9", width: W, height: H });
    p.layout = "W16x9";
    return p;
  };
  const a = mk();
  slideCost(a, model, cfg);
  const f1 = path.join(outDir, "стоимость-зрителей.pptx");
  await a.writeFile({ fileName: f1 });
  out.push(f1);

  if (model.target) {
    const b = mk();
    slideStats(b, model, cfg);
    const f2 = path.join(outDir, "статистика-" + model.target.name + ".pptx");
    await b.writeFile({ fileName: f2 });
    out.push(f2);
  }
  return out;
}

async function buildFromImage(pngPath, outPath) {
  const p = new PptxGenJS();
  p.defineLayout({ name: "W16x9", width: W, height: H });
  p.layout = "W16x9";
  p.author = "NasralStats";
  const s = p.addSlide();
  s.background = { color: C.bg };
  s.addImage({ path: pngPath, x: 0, y: 0, w: W, h: H });
  await p.writeFile({ fileName: outPath });
  return outPath;
}

async function buildOne(model, cfg, kind, outPath) {
  const p = new PptxGenJS();
  p.defineLayout({ name: "W16x9", width: W, height: H });
  p.layout = "W16x9";
  p.author = "NasralStats";
  if (kind === "cost") slideCost(p, model, cfg);
  else slideStats(p, model, cfg);
  await p.writeFile({ fileName: outPath });
  return outPath;
}

async function buildFromImages(list, outPath) {
  const p = new PptxGenJS();
  p.defineLayout({ name: "W16x9", width: W, height: H });
  p.layout = "W16x9";
  p.author = "NasralStats";
  for (const f of list) {
    const s = p.addSlide();
    s.background = { color: C.bg };
    s.addImage({ path: f, x: 0, y: 0, w: W, h: H });
  }
  await p.writeFile({ fileName: outPath });
  return outPath;
}

module.exports = { buildSeparate, buildFromImage, buildFromImages, buildOne, C };
