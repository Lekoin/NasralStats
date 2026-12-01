const { fmtInt, fmtDec } = require("./data.cjs");

const BASE_CSS = `
  * { margin:0; padding:0; box-sizing:border-box; }
  html, body { width:1920px; height:1080px; }
  body { background:#0A0E13; color:#E6EDF3; overflow:hidden;
    font-family:"Segoe UI","Inter",system-ui,-apple-system,sans-serif; -webkit-font-smoothing:antialiased; }
  .slide { position:relative; width:1920px; height:1080px; padding:44px 92px 30px; display:flex; flex-direction:column; overflow:hidden; }
  .glow { position:absolute; width:1050px; height:1050px; border-radius:50%;
    background:radial-gradient(circle, rgba(45,212,191,.12), rgba(45,212,191,0) 62%); right:-340px; top:-430px; pointer-events:none; }
  .glow2 { position:absolute; width:900px; height:900px; border-radius:50%;
    background:radial-gradient(circle, rgba(239,68,68,.10), rgba(239,68,68,0) 65%); left:-320px; bottom:-430px; pointer-events:none; }
  header { display:flex; justify-content:space-between; align-items:baseline; font-size:18px;
    letter-spacing:.2em; text-transform:uppercase; color:#5B6B7C; border-bottom:1px solid #16202B; padding-bottom:12px; }
  header .right { color:#3F4C5C; }
  footer { margin-top:auto; padding-top:12px; font-size:16px; color:#42505F; }
`;

function page(cfg, title, bodyHtml) {
  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<title>${title}</title>
<style>${BASE_CSS}</style>
</head>
<body>
<div class="slide">
  <div class="glow"></div>
  <div class="glow2"></div>
  <header>
    <div>${cfg["шапка"] || "NASRAL 2026 · Донаты"}</div>
    <div class="right">${cfg["дата"] || ""}</div>
  </header>
  ${bodyHtml}
</div>
</body>
</html>`;
}

function costPage(model, cfg) {
  const max = model.costRanking.length ? model.costRanking[0].perViewerHour : 1;
  const rows = model.costRanking.map((r, i) => {
    const w = Math.max((r.perViewerHour / max) * 100, 1.2);
    const cls = i < 3 ? " top" + (i + 1) : "";
    return `<div class="row${cls}">
      <div class="num">${i + 1}</div>
      <div class="who"><div class="name">${r.name}</div>
        <div class="sub">${fmtInt(r.viewers)} зрителей · ${fmtDec(r.hours, 1)} ч эфира</div></div>
      <div class="track"><div class="fill" style="width:${w}%"></div></div>
      <div class="sum">${fmtInt(r.total)} ₽</div>
      <div class="rate">${fmtDec(r.perViewerHour)} ₽</div>
      <div class="base">${fmtInt(r.viewerHours)}</div>
    </div>`;
  }).join("");

  const body = `
  <div class="titlebar">
    <h1>Стоимость <span class="accent">зрителей</span></h1>
    <div class="formula">Донаты делим на <b>число зрителей и часы эфира</b>.<br>Получаем, сколько рублей приносит один зритель за час просмотра.</div>
  </div>
  <div class="thead">
    <div>№</div><div>Участник</div><div></div>
    <div class="sum">донаты</div><div class="rate">₽ за час зрителя</div><div class="base">часов просмотра</div>
  </div>
  <div class="rows">${rows}</div>
  <footer>Часы просмотра = средний онлайн × часы эфира · суммы из «${model.sourceLabel}»</footer>`;

  const css = `
    .titlebar { display:flex; align-items:flex-end; justify-content:space-between; margin:20px 0 10px; }
    h1 { font-size:56px; line-height:1; font-weight:800; letter-spacing:-.025em; color:#F8FAFC; }
    h1 .accent { color:#2DD4BF; }
    .formula { font-size:19px; color:#8FA3B8; text-align:right; line-height:1.5; }
    .formula b { color:#DCE6F0; font-weight:600; }
    .thead { display:grid; grid-template-columns:66px 360px 1fr 150px 160px 150px; gap:22px; align-items:center;
      height:40px; font-size:13px; letter-spacing:.14em; text-transform:uppercase; color:#4C5C6D; border-bottom:1px solid #1B2733; }
    .thead .rate, .thead .base, .thead .sum { text-align:right; }
    .rows { display:flex; flex-direction:column; }
    .row { display:grid; grid-template-columns:66px 360px 1fr 150px 160px 150px; gap:22px; align-items:center;
      height:50px; border-bottom:1px solid #10171F; font-size:21px; color:#C7D4E1; }
    .row .num { color:#5B6B7C; font-weight:700; }
    .row .name { color:#F1F6FB; font-weight:600; }
    .row .sub { color:#6E8197; font-size:13.5px; }
    .row .rate { text-align:right; font-weight:700; color:#fff; }
    .row .base { text-align:right; color:#7F91A5; font-size:18px; }
    .row .sum { text-align:right; color:#C7D4E1; font-size:18px; }
    .track { height:10px; background:#121A23; border-radius:5px; overflow:hidden; }
    .fill { height:100%; background:linear-gradient(90deg,#123F3C,#2DD4BF); }
    .row.top1 .num { color:#FCD34D; } .row.top1 .fill { background:linear-gradient(90deg,#8A6A1F,#FCD34D); }
    .row.top2 .num { color:#CBD5E1; } .row.top2 .fill { background:linear-gradient(90deg,#5B6570,#CBD5E1); }
    .row.top3 .num { color:#FDBA74; } .row.top3 .fill { background:linear-gradient(90deg,#7A4A22,#FDBA74); }`;

  return page(cfg, "Стоимость зрителей", body).replace("</style>", css + "\n</style>");
}

const STATS_CSS = `
    .titlebar { display:flex; align-items:center; justify-content:space-between; margin:12px 0 14px; }
    h1 { font-size:44px; line-height:1; font-weight:800; letter-spacing:-.025em; color:#F8FAFC; }
    h1 .accent { color:#EF4444; }
    .sub { font-size:18px; color:#5B6B7C; text-align:right; line-height:1.35; }
    .sub b { color:#8FA3B8; font-weight:600; }
    .kpis { display:grid; grid-template-columns:repeat(4,1fr); gap:20px; }
    .kpi { background:#0F1720; border:1px solid #1B2733; border-radius:12px; padding:12px 20px 14px; position:relative; overflow:hidden; }
    .kpi::after { content:""; position:absolute; left:0; top:0; width:3px; height:100%; background:#2E6A87; }
    .kpi.hot::after { background:#EF4444; }
    .klabel { font-size:12px; letter-spacing:.18em; text-transform:uppercase; color:#5B6B7C; }
    .kval { font-size:40px; font-weight:800; letter-spacing:-.03em; color:#fff; margin-top:2px; display:flex; align-items:baseline; gap:8px; line-height:1.1; }
    .kval span { font-size:23px; color:#7E93A8; font-weight:600; }
    .kpi.hot .kval { color:#EF4444; }
    .ksub { font-size:15px; color:#7E93A8; margin-top:2px; }
    main { flex:1; display:grid; grid-template-columns:1fr 1fr; grid-template-rows:1fr 1fr; gap:16px; margin-top:16px; min-height:0; }
    .panel { background:#0C141B; border:1px solid #182430; border-radius:12px; padding:14px 22px; display:flex; flex-direction:column; justify-content:center; gap:10px; min-height:0; overflow:hidden; }
    .panel > div { min-height:0; }
    .ptitle { font-size:12px; letter-spacing:.18em; text-transform:uppercase; color:#54657A; }
    .ptitle.sub { margin:10px 0 6px; }
    .rankrow { display:grid; grid-template-columns:112px 116px 1fr 240px; align-items:center; gap:14px; height:40px; }
    .rk-label { font-size:18px; color:#93A4B7; }
    .rk-place { display:flex; align-items:baseline; gap:5px; }
    .rk-place b { font-size:29px; font-weight:800; color:#EF4444; }
    .rk-place i { font-style:normal; font-size:16px; color:#5B6B7C; }
    .rk-track { height:8px; background:#121A23; border-radius:4px; overflow:hidden; }
    .rk-fill { height:100%; background:linear-gradient(90deg,#1C3A4E,#2E6A87); }
    .rk-note { font-size:14px; color:#6E8197; text-align:right; white-space:nowrap; }
    .note-row { font-size:13px; color:#6E8197; text-align:right; margin-top:2px; }
    .note-row b { color:#EF4444; }
    .cmprow { display:grid; grid-template-columns:206px 128px 1fr 58px; align-items:center; gap:12px; height:32px; }
    .cmp-name { font-size:17px; color:#93A4B7; }
    .cmp-val { font-size:17px; color:#C7D4E1; text-align:right; }
    .cmp-track { height:8px; background:#121A23; border-radius:4px; overflow:hidden; }
    .cmp-fill { height:100%; background:linear-gradient(90deg,#1C3A4E,#2E6A87); }
    .cmp-ratio { font-size:15px; color:#5B6B7C; text-align:right; }
    .cmprow.me .cmp-name, .cmprow.me .cmp-val { color:#EF4444; font-weight:700; }
    .cmprow.me .cmp-fill { background:linear-gradient(90deg,#991B1B,#EF4444); }
    .split { display:grid; grid-template-columns:1fr 1fr; gap:24px; margin:4px 0 10px; }
    .snum { font-size:32px; font-weight:800; color:#fff; display:flex; align-items:baseline; gap:7px; line-height:1.05; }
    .snum span { font-size:20px; color:#7E93A8; }
    .snum.hot { color:#EF4444; }
    .slbl { font-size:14px; color:#7E93A8; margin-top:3px; }
    .stack { display:flex; height:10px; border-radius:5px; overflow:hidden; background:#121A23; }
    .stack .sa { background:linear-gradient(90deg,#1C3A4E,#2E6A87); }
    .stack .sp { background:linear-gradient(90deg,#991B1B,#EF4444); }
    .gamerow { display:grid; grid-template-columns:1fr 124px 48px; align-items:center; gap:14px; height:24px; }
    .g-name { font-size:16px; color:#DCE6F0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .g-val { font-size:16px; color:#fff; font-weight:600; text-align:right; }
    .g-pct { font-size:14px; color:#5B6B7C; text-align:right; }
    .gavg { font-size:13px; color:#6E8197; margin-top:3px; }
    .nearrow { display:grid; grid-template-columns:32px 1fr 110px; align-items:center; gap:10px; height:25px; font-size:16px; color:#C7D4E1; }
    .nrank { font-size:14px; color:#5B6B7C; }
    .nname { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .nsum { text-align:right; }
    .nearrow.me .nrank, .nearrow.me .nname, .nearrow.me .nsum { color:#EF4444; font-weight:700; }
    .viewers { margin-top:16px; background:#0C141B; border:1px solid #182430; border-radius:12px; padding:10px 22px 12px; }
    .vhead { display:flex; align-items:baseline; justify-content:space-between; margin-bottom:6px; }
    .vtitle { font-size:12px; letter-spacing:.18em; text-transform:uppercase; color:#54657A; }
    .vtitle b { color:#8FA3B8; letter-spacing:0; text-transform:none; font-size:14px; font-weight:500; margin-left:10px; }
    .vnote { font-size:12px; color:#4C5C6D; }
    .vgrid3 { display:grid; grid-template-columns:repeat(3,1fr); gap:0 38px; }
    .vrow { display:grid; grid-template-columns:20px 1fr 68px 66px; align-items:center; gap:8px; height:25px; font-size:15px; }
    .vrank { font-size:12px; color:#41505F; }
    .vname { color:#C7D4E1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .vpp { text-align:right; font-weight:700; color:#fff; }
    .vav { text-align:right; font-size:12px; color:#5B6B7C; }
    .vrow.me .vname, .vrow.me .vpp { font-weight:700; color:#EF4444; }`;

function statsPage(model, cfg) {
  const p = model.target;
  const share = (p.total / model.totalAll) * 100;
  const aucPct = p.total ? Math.round((p.auction / p.total) * 100) : 0;
  const polPct = p.total ? Math.round((p.poloski / p.total) * 100) : 0;

  const plural = (n, one, few, many) => {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
    return many;
  };

  // игры: показываем две крупнейшие, остальные сворачиваем в строку — вёрстка не поедет
  const sortedGames = [...p.games].sort((a, b) => b.auction - a.auction);
  const shownGames = sortedGames.slice(0, 2);
  const restGames = sortedGames.slice(2);
  const restSum = restGames.reduce((s, g) => s + g.auction, 0);

  const maxAuction = Math.max(...model.rows.map((r) => r.auction));
  const maxPoloski = Math.max(...model.rows.map((r) => r.poloski));
  const idle = model.rows.filter((r) => !r.hours);

  let gapTo = null;
  if (p.rankTotal > 1) {
    const above = model.byTotal[p.rankTotal - 2];
    gapTo = { person: above.name, rank: above.rankTotal, total: above.total, need: above.total - p.total };
  }
  const nearFrom = Math.max(0, Math.min(p.rankTotal - 3, model.byTotal.length - 5));
  const near = model.byTotal.slice(nearFrom, nearFrom + 5);

  const rankRow = (label, rank, ratio, note) => `
    <div class="rankrow">
      <div class="rk-label">${label}</div>
      <div class="rk-place"><b>${rank}</b><i>/ ${model.rows.length}</i></div>
      <div class="rk-track"><div class="rk-fill" style="width:${Math.max(ratio * 100, 1)}%"></div></div>
      <div class="rk-note">${note}</div>
    </div>`;

  const relLabel = (value) => {
    if (!p.total) return "—";
    if (value === p.total) return "×1,0";
    if (value > p.total) return "×" + fmtDec(value / p.total, 1);
    return "÷" + fmtDec(p.total / value, 1);
  };

  const cmpRow = (name, value, ratio, me) => `
    <div class="cmprow${me ? " me" : ""}">
      <div class="cmp-name">${name}</div>
      <div class="cmp-val">${fmtInt(value)} ₽</div>
      <div class="cmp-track"><div class="cmp-fill" style="width:${Math.max(ratio * 100, 1)}%"></div></div>
      <div class="cmp-ratio">${relLabel(value)}</div>
    </div>`;

  const costCells = [];
  const costTotal = model.costRanking.length;
  for (let i = 0; i < 15; i++) {
    if (costTotal > 15 && i === 14) {
      costCells.push(`<div class="vrow"><div class="vrank">…</div><div class="vname" style="color:#5B6B7C">ещё ${costTotal - 14} участников</div><div class="vpp"></div><div class="vav"></div></div>`);
      continue;
    }
    const r = model.costRanking[i];
    if (!r) { costCells.push(`<div class="vrow"><div class="vrank">${i + 1}</div><div class="vname"></div><div class="vpp"></div><div class="vav"></div></div>`); continue; }
    costCells.push(`<div class="vrow${r.name === p.name ? " me" : ""}">
      <div class="vrank">${i + 1}</div><div class="vname">${r.name}</div>
      <div class="vpp">${fmtDec(r.perViewerHour)} ₽</div><div class="vav">${fmtInt(r.viewers)}</div></div>`);
  }

  const body = `
  <div class="titlebar">
    <h1>${p.name}: <span class="accent">вся статистика</span></h1>
    <div class="sub">Снимок <b>${cfg["снимок"] || ""}</b><br>${model.rows.length} участников</div>
  </div>
  <div class="kpis">
    <div class="kpi"><div class="klabel">Всего собрано</div><div class="kval">${fmtInt(p.total)}<span>₽</span></div>
      <div class="ksub">${fmtDec(share, 1)}% от всех донатов</div></div>
    <div class="kpi"><div class="klabel">Аукцион</div><div class="kval">${fmtInt(p.auction)}<span>₽</span></div>
      <div class="ksub">${aucPct}% его суммы</div></div>
    <div class="kpi hot"><div class="klabel">Полоски</div><div class="kval">${fmtInt(p.poloski)}<span>₽</span></div>
      <div class="ksub">${polPct}% его суммы</div></div>
    <div class="kpi"><div class="klabel">₽ за час</div><div class="kval">${p.perHour === null ? "—" : fmtInt(p.perHour) + "<span>₽</span>"}</div>
      <div class="ksub">${fmtDec(p.hours, 1)} часа в эфире</div></div>
  </div>
  <main>
    <div class="panel">
      <div class="ptitle">Положение в таблице</div>
      <div>
        ${rankRow("По сумме", p.rankTotal, p.total / model.leader.total, `лидер: ${fmtInt(model.leader.total)} ₽`)}
        ${rankRow("По аукциону", p.rankAuction, p.auction / maxAuction, `лучший: ${fmtInt(maxAuction)} ₽`)}
        ${rankRow("По полоскам", p.rankPoloski, p.poloski / maxPoloski, `лучший: ${fmtInt(maxPoloski)} ₽`)}
        ${idle.length ? `<div class="note-row">${idle.map((r) => r.name).join(", ")} ещё не стримил(и) — <b>0 ₽</b> по аукционам</div>` : ""}
      </div>
    </div>

    <div class="panel">
      <div>
        <div class="ptitle">Из чего сложилась сумма</div>
        <div class="split">
          <div><div class="snum">${fmtInt(p.auction)}<span>₽</span></div><div class="slbl">аукцион · ${aucPct}%</div></div>
          <div><div class="snum hot">${fmtInt(p.poloski)}<span>₽</span></div><div class="slbl">полоски · ${polPct}%</div></div>
        </div>
        ${p.total ? `<div class="stack"><div class="sa" style="width:${aucPct}%"></div><div class="sp" style="width:${100 - aucPct}%"></div></div>` : `<div class="stack"><div style="width:100%;background:#1B2733"></div></div>`}
      </div>
      <div>
        <div class="ptitle sub">Аукционы по играм</div>
        ${shownGames.map((g) => `<div class="gamerow"><div class="g-name">${g.title}</div>
          <div class="g-val">${fmtInt(g.auction)} ₽</div>
          <div class="g-pct">${p.auction ? Math.round((g.auction / p.auction) * 100) : 0}%</div></div>`).join("")}
        ${restGames.length ? `<div class="gavg">и ещё ${restGames.length} ${plural(restGames.length, "игра", "игры", "игр")} на ${fmtInt(restSum)} ₽</div>` : ""}
        <div class="gavg">${p.games.length ? `${p.games.length} ${plural(p.games.length, "аукцион", "аукциона", "аукционов")} · в среднем ${fmtInt(p.auction / p.games.length)} ₽` : "игр пока нет"}</div>
      </div>
    </div>

    <div class="panel">
      <div class="ptitle">На фоне остальных</div>
      <div>
        ${cmpRow("Лидер · " + model.leader.name, model.leader.total, 1)}
        ${cmpRow("Среднее на участника", model.mean, model.mean / model.leader.total)}
        ${cmpRow("Медиана", model.median, model.median / model.leader.total)}
        ${cmpRow(p.name, p.total, p.total / model.leader.total, true)}
      </div>
    </div>

    <div class="panel">
      <div class="ptitle">Рядом в таблице</div>
      <div>
        ${near.map((r) => `<div class="nearrow${r === p ? " me" : ""}">
          <div class="nrank">${r.rankTotal}</div>
          <div class="nname">${r.name}</div>
          <div class="nsum">${fmtInt(r.total)} ₽</div></div>`).join("")}
        <div class="gavg">${gapTo ? `до ${gapTo.rank}-го места не хватает ${fmtInt(gapTo.need)} ₽` : "первое место по сумме донатов"}</div>
      </div>
    </div>
  </main>
  <div class="viewers">
    <div class="vhead">
      <div class="vtitle">Стоимость зрителя <b>донаты ÷ (средний онлайн × часы эфира)</b></div>
      <div class="vnote">Twitch — SullyGnome · Kick — StreamerStats</div>
    </div>
    <div class="vgrid3">
      <div>${costCells.slice(0, 5).join("")}</div>
      <div>${costCells.slice(5, 10).join("")}</div>
      <div>${costCells.slice(10, 15).join("")}</div>
    </div>
  </div>
  <footer>Снимок ${cfg["снимок"] || ""} · онлайн: Twitch — SullyGnome, Kick — StreamerStats</footer>`;

  return page(cfg, p.name + ": вся статистика", body).replace("</style>", STATS_CSS + "\n</style>");
}

module.exports = { costPage, statsPage, page };
