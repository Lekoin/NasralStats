const fs = require("fs");
const path = require("path");

const SITE = __dirname;
const DATA = JSON.parse(fs.readFileSync(path.join(SITE, "data.json"), "utf8"));
const PEOPLE = DATA.PEOPLE;
const TOTALS = DATA.totals;
const SNAP = DATA.snap || { date: "01.12.2026", label: "1 декабря", day: 2 };
const SNAP_STR = SNAP.label + " · день " + SNAP.day + " · снимок " + SNAP.date;

const plural = (n, one, few, many) => {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
};
const fmt = (n) => Math.round(n).toLocaleString("ru-RU").replace(/\u00a0/g, " ");
const fdec = (n, d = 1) => Number(n).toFixed(d).replace(".", ",");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const totalAll = PEOPLE.reduce((s, p) => s + p.total, 0);
const byTotal = [...PEOPLE].sort((a, b) => b.total - a.total);
const byCost = PEOPLE.filter((p) => p.rate !== null).sort((a, b) => b.rate - a.rate || b.total - a.total);
const pos = new Map(byTotal.map((p, i) => [p.name, i + 1]));
const costPos = new Map(byCost.map((p, i) => [p.name, i + 1]));
const rankAuction = [...PEOPLE].sort((a, b) => b.auction - a.auction).map((p) => p.name);
const rankPoloski = [...PEOPLE].sort((a, b) => b.poloski - a.poloski).map((p) => p.name);
const rankViewers = [...PEOPLE].sort((a, b) => b.viewers - a.viewers).map((p) => p.name);
const mean = totalAll / PEOPLE.length;
const sorted = byTotal.map((p) => p.total);
const mid = Math.floor(sorted.length / 2);
const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
const leader = byTotal[0];
const maxRate = Math.max(...PEOPLE.map((p) => p.rate || 0));
const costSlide = "01-стоимость-зрителей";
const SLIDES = [{ file: costSlide, title: "Стоимость зрителей", name: null }, ...byTotal.map((p) => ({ file: p.file, title: p.name, name: p.name }))];


const CSS = fs.readFileSync(path.join(SITE, "shared.css"), "utf8");

function shell({ title, head, body, extra }) {
  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<link rel="stylesheet" href="${head}shared.css?v=61">
<link rel="icon" type="image/svg+xml" href="${head}favicon.svg">
</head>
<body class="detail">
<header class="top">
  <div class="wrap">
    <a class="brand" href="${head}index.html">NASRAL <span>2026</span> · Донаты</a>
    <nav>
      <a href="${head}index.html#days">По датам</a>
      <a href="${head}index.html#hours">По часам</a>
      <a href="${head}index.html#rank">Рейтинг по сумме</a>
      <a href="${head}index.html#cost">Стоимость зрителей</a>
      <a href="${head}index.html#earn">Заработок за час</a>
      <a href="${head}auction.html">Все аукционы</a>
      <a href="${head}compare.html">Сравнение</a>
      <a href="${head}index.html#players">Участники</a>
    </nav>
    <div class="top-date">${SNAP_STR}</div>
  </div>
</header>
${body}
<footer><div class="wrap">
  Источник сумм: Google Таблица · Онлайн: Twitch — SullyGnome, Kick — StreamerStats.<br>
  Связь: <a class="sheet-link" href="mailto:lekoinz@proton.me">lekoinz@proton.me</a>
</div></footer>
${extra || ""}
<script src="counter.js?v=1" defer></script>
</body>
</html>`;
}

function bar(ratio, cls = "") {
  return `<div class="bar ${cls}"><i style="width:${Math.max(Math.min(ratio * 100, 100), 1)}%"></i></div>`;
}

function personPage(p) {
  const rank = p.rankTotal || pos.get(p.name);
  const cRank = p.rate === null ? null : costPos.get(p.name);
  const above = rank > 1 ? byTotal[rank - 2] : null;
  const below = rank < PEOPLE.length ? byTotal[rank] : null;
  const neighbours = byTotal.slice(Math.max(0, rank - 3), rank + 2);
  const costSlideIdx = 0;
  const maxAuction = Math.max(...PEOPLE.map((x) => x.auction));
  const maxPoloski = Math.max(...PEOPLE.map((x) => x.poloski));
  const maxViewers = Math.max(...PEOPLE.map((x) => x.viewers));
  const aucShare = p.total ? p.auction / p.total : 0;
  const polShare = p.total ? p.poloski / p.total : 0;
  const shareAll = totalAll ? p.total / totalAll : 0;
  const games = [...(p.games || [])].sort((a, b) => b.auction - a.auction);
  const gamesAvg = games.length ? p.auction / games.length : 0;
  const noStreamers = PEOPLE.filter((x) => !x.viewers).map((x) => x.name);
  const gapUp = above && rank > 1 ? above.total - p.total : null;
  const gapNote = gapUp !== null
    ? `до ${rank - 1}-го места (${esc(above.name)}) не хватает ${fmt(gapUp)} ₽`
    : "первое место по сумме донатов";
  const rel = (v) => (v && p.total ? (v / p.total >= 1 ? "×" + fdec(v / p.total, 1) : "÷" + fdec(p.total / v, 1)) : "—");

  const gameRows = games.map((g) => {
    const droppped = (p.droppedGames || []).some((t) => String(t).replace(/\u200b|\u200c|\u200d|\ufeff/g, "").trim().toLowerCase() === String(g.title).replace(/\u200b|\u200c|\u200d|\ufeff/g, "").trim().toLowerCase());
    const isBest = !droppped && g.auction === Math.max.apply(null, games.filter((x) => !(p.droppedGames || []).some((t) => String(t).replace(/\u200b|\u200c|\u200d|\ufeff/g, "").trim().toLowerCase() === String(x.title).replace(/\u200b|\u200c|\u200d|\ufeff/g, "").trim().toLowerCase())).map((x) => x.auction));
    const cls = droppped ? " dropped" : (isBest ? " best" : "");
    return `
        <div class="gamerow${cls}"><span>${esc(g.title && g.title.trim() ? g.title : "Игра без названия")}${droppped ? ' <em class="drop-tag">дроп</em>' : (isBest ? ' <em class="best-tag">лучшая</em>' : "")}</span>
          <b>${fmt(g.auction)} ₽</b>
          <i>${fmt(p.auction ? (g.auction / p.auction) * 100 : 0)}%</i></div>
        <div class="gamerow sub2"><span>полоски</span><b>${fmt(g.poloski)} ₽</b><i>${fmt(p.poloski ? (g.poloski / p.poloski) * 100 : 0)}%</i></div>`;
  }).join("");

  const neighbourRows = neighbours.map((n) => `
        <div class="rankrow ${n.name === p.name ? "me" : ""}">
          <span>${pos.get(n.name)}. <a href="${n.file}.html">${esc(n.name)}</a></span><b>${fmt(n.total)} ₽</b></div>`).join("");

  const body = `<main class="wrap detail-main">
  <div class="crumb"><a href="../index.html#players">← Все участники</a></div>

  <div class="dhead">
    <div>
      <div class="dpos">${rank}-е место по сумме${cRank ? " · " + cRank + "-е по ₽ за час зрителя" : ""}</div>
      <h1><span class="hash">#${rank}</span>${esc(p.name)}<i class="suffix">: вся статистика</i></h1>
      <div class="dsub">снимок ${SNAP.date} · ${PEOPLE.length} участников</div>
    </div>
    <div class="dnav">
      <a href="../index.html#rank" class="navbtn">Рейтинг</a>
      <a href="../index.html#cost" class="navbtn">Стоимость зрителей</a>
    </div>
  </div>

  <div class="kpis">
    <div class="kpi"><div class="label">Всего собрано</div><div class="value">${fmt(p.total)} ₽</div><div class="sub">${fdec(shareAll * 100, 1)}% от всех донатов</div></div>
    <div class="kpi"><div class="label">Аукцион</div><div class="value">${fmt(p.auction)} ₽</div><div class="sub">${fmt(aucShare * 100)}% его суммы</div></div>
    <div class="kpi red"><div class="label">Полоски</div><div class="value">${fmt(p.poloski)} ₽</div><div class="sub">${fmt(polShare * 100)}% его суммы</div></div>
    <div class="kpi"><div class="label">₽ за час</div><div class="value">${p.perHour === null ? "—" : fmt(p.perHour) + " ₽"}</div><div class="sub">${fdec(p.hours, 1)} часа в эфире</div></div>
    ${p.dropped > 0 ? `<div class="kpi drop"><div class="label">Дропнуто игр на</div><div class="value">${fmt(p.dropped)} ₽</div><div class="sub">${(p.droppedGames || []).length} ${plural((p.droppedGames || []).length, "игра дропнута", "игры дропнуто", "игр дропнуто")}</div></div>` : ""}
  </div>

  <div class="cols">
    <div class="col">
    <section class="panel">
          <h3>Положение в таблице</h3>
          <div class="rankrow"><span>По сумме</span><b>${rank} / ${PEOPLE.length}</b>${bar(p.total / leader.total)}<i class="hint">лидер: ${fmt(leader.total)} ₽</i></div>
          <div class="rankrow"><span>По аукциону</span><b>${p.rankAuction || rankAuction.indexOf(p.name) + 1} / ${PEOPLE.length}</b>${bar(p.auction / maxAuction)}<i class="hint">лучший: ${fmt(maxAuction)} ₽</i></div>
          <div class="rankrow"><span>По полоскам</span><b>${p.rankPoloski || rankPoloski.indexOf(p.name) + 1} / ${PEOPLE.length}</b>${bar(p.poloski / maxPoloski)}<i class="hint">лучший: ${fmt(maxPoloski)} ₽</i></div>
          <p class="note">${noStreamers.length ? noStreamers.map((n) => `<a href="${(PEOPLE.find((x) => x.name === n) || {}).file}.html">${esc(n)}</a>`).join(", ") + " ещё не стримил(и) — 0 ₽ по аукционам" : ""}</p>
        </section>
    <section class="panel">
          <h3>На фоне остальных</h3>
          <div class="rankrow"><span>Лидер · <a href="${leader.file}.html">${esc(leader.name)}</a></span><b>${fmt(leader.total)} ₽</b>${bar(leader.total / leader.total)}<i class="hint">${rel(leader.total)}</i></div>
          <div class="rankrow"><span>Среднее на участника</span><b>${fmt(mean)} ₽</b>${bar(mean / leader.total)}<i class="hint">${rel(mean)}</i></div>
          <div class="rankrow"><span>Медиана</span><b>${fmt(median)} ₽</b>${bar(median / leader.total)}<i class="hint">${rel(median)}</i></div>
          <div class="rankrow me"><span><a href="${p.file}.html">${esc(p.name)}</a></span><b>${fmt(p.total)} ₽</b>${bar(p.total / leader.total, "red")}<i class="hint">×1,0</i></div>
        </section>
    <section class="panel">
          <h3>Рядом в таблице</h3>
          ${neighbourRows}
          <p class="note">${gapNote}</p>
        </section>
    </div>
    <div class="col">
    <section class="panel">
          <h3>Из чего сложилась сумма</h3>
          <div class="split">
            <div><b>${fmt(p.auction)} ₽</b><span>аукцион · ${fmt(aucShare * 100)}%</span></div>
            <div><b class="red">${fmt(p.poloski)} ₽</b><span>полоски · ${fmt(polShare * 100)}%</span></div>
          </div>
          <div class="stack"><i style="width:${Math.max(aucShare * 100, 0)}%"></i><i class="red" style="width:${Math.max(polShare * 100, 0)}%"></i></div>
          <div class="gametable">${gameRows || '<div class="gamerow"><span>Игр пока нет</span><b>0 ₽</b><i>0%</i></div>'}</div>
          <p class="note">${games.length} ${plural(games.length, "аукцион", "аукциона", "аукционов")} · в среднем ${fmt(gamesAvg)} ₽ за аукцион</p>
        </section>
    </div>
  </div>

  <section class="panel wide">
    <h3>Стоимость зрителя <span class="dim">донаты ÷ (средний онлайн × часы эфира)</span></h3>
    <div class="costgrid">
      ${byCost.map((x) => `<div class="costcell ${x.name === p.name ? "me" : ""}">
        <span class="cn">${costPos.get(x.name) || placeAll[x.name]}</span><span class="nm"><a href="${x.file}.html">${esc(x.name)}</a></span>
        <b>${fdec(x.rate, 2)} ₽</b><i>${fmt(x.viewers)}</i></div>`).join("")}
    </div>
  </section>
</main>
`;

  return shell({ title: `${p.name} — ${fmt(p.total)} ₽ · NASRAL 2026`, head: "../", body });
}

function costPage() {
  const body = `<main class="wrap detail-main">
  <div class="crumb"><a href="index.html#cost">← На главную</a></div>
  <div class="dhead">
    <div>
      <div class="dpos">рейтинг ${byCost.length} участников</div>
      <h1>Стоимость <span class="accent">зрителей</span></h1>
      <div class="dsub">Донаты делим на число зрителей и часы эфира — сколько рублей приносит один зритель за час.</div>
    </div>
    <div class="dnav"><a href="${SLIDES[1].file}.html" class="navbtn">${esc(SLIDES[1].title)} →</a></div>
  </div>
  <table class="rank">
    <thead><tr><th>№</th><th>Участник</th><th>₽ за час зрителя</th><th class="r">Донаты</th><th class="r">Часов просмотра</th></tr></thead>
    <tbody>${byCost.map((p, i) => `<tr class="${i < 3 ? "m" + (i + 1) : ""}">
      <td class="num">${i + 1}</td>
      <td class="who"><a href="${p.file}.html">${esc(p.name)}</a><span class="sub">${fmt(p.viewers)} зрителей · ${fdec(p.hours)} ч</span></td>
      <td>${bar(p.rate / maxRate)}</td>
      <td><b style="color:var(--ink)">${fdec(p.rate, 2)} ₽</b></td>
      <td class="r">${fmt(p.viewers * p.hours)}</td></tr>`).join("")}</tbody>
  </table>
</main>
`;
  return shell({ title: "Стоимость зрителей · NASRAL 2026", head: "../", body });
}

fs.mkdirSync(path.join(SITE, "streamer"), { recursive: true });
fs.writeFileSync(path.join(SITE, "shared.css"), CSS, "utf8");
fs.writeFileSync(path.join(SITE, "streamer", costSlide + ".html"), costPage(), "utf8");
SLIDES.forEach((s, i) => {
  if (!s.name) return;
  const p = PEOPLE.find((x) => x.name === s.name);
  fs.writeFileSync(path.join(SITE, "streamer", s.file + ".html"), personPage(p, i), "utf8");
});
console.log("страниц: " + (SLIDES.length) + " (" + (SLIDES.length - 1) + " стримеров + рейтинг)");
