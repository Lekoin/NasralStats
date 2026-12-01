const { fmtInt, fmtDec } = require("./data.cjs");
const { page } = require("./html.cjs");

const OV_CSS = `
    .titlebar { display:flex; align-items:flex-end; justify-content:space-between; margin:14px 0 16px; }
    h1 { font-size:46px; line-height:1; font-weight:800; letter-spacing:-.025em; color:#F8FAFC; }
    h1 .accent { color:#2DD4BF; }
    .sub { font-size:18px; color:#5B6B7C; text-align:right; line-height:1.35; }
    .kpis { display:grid; grid-template-columns:repeat(4,1fr); gap:20px; }
    .kpi { background:#0F1720; border:1px solid #1B2733; border-radius:12px; padding:12px 20px 14px; position:relative; overflow:hidden; }
    .kpi::after { content:""; position:absolute; left:0; top:0; width:3px; height:100%; background:#2E6A87; }
    .kpi.hot::after { background:#EF4444; }
    .klabel { font-size:12px; letter-spacing:.18em; text-transform:uppercase; color:#5B6B7C; }
    .kval { font-size:38px; font-weight:800; letter-spacing:-.03em; color:#fff; margin-top:2px; display:flex; align-items:baseline; gap:8px; line-height:1.1; }
    .kval span { font-size:22px; color:#7E93A8; font-weight:600; }
    .kpi.hot .kval { color:#EF4444; }
    .ksub { font-size:15px; color:#7E93A8; margin-top:2px; }
    main { flex:1; display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-top:16px; min-height:0; }
    .panel { background:#0C141B; border:1px solid #182430; border-radius:12px; padding:20px 26px; display:flex; flex-direction:column; justify-content:space-between; gap:6px; min-height:0; }
    .ptitle { font-size:12px; letter-spacing:.18em; text-transform:uppercase; color:#54657A; }
    .toprow { display:grid; grid-template-columns:36px 1fr 1fr 150px; align-items:center; gap:14px; height:64px; }
    .trank { font-size:20px; font-weight:800; color:#5B6B7C; }
    .trank.gold { color:#FCD34D; } .trank.silver { color:#CBD5E1; } .trank.bronze { color:#FDBA74; }
    .tname { font-size:21px; color:#F1F6FB; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .ttrack { height:9px; background:#121A23; border-radius:5px; overflow:hidden; }
    .tfill { height:100%; background:linear-gradient(90deg,#123F3C,#2DD4BF); }
    .tval { text-align:right; font-size:21px; font-weight:700; color:#fff; }
    .drow { display:grid; grid-template-columns:1fr 160px 92px; align-items:center; gap:14px; height:64px; }
    .dname { font-size:19px; color:#93A4B7; }
    .dval { text-align:right; font-size:21px; font-weight:700; color:#fff; }
    .dshare { text-align:right; font-size:15px; color:#5B6B7C; }
    .strip { margin-top:16px; background:#0C141B; border:1px solid #182430; border-radius:12px; padding:14px 24px 16px; }
    .striphead { display:flex; justify-content:space-between; align-items:baseline; margin-bottom:8px; }
    .stitle { font-size:12px; letter-spacing:.18em; text-transform:uppercase; color:#54657A; }
    .slegend { font-size:15px; color:#8FA3B8; }
    .slegend b { color:#fff; }
    .saccent { color:#2DD4BF; }
    .sred { color:#EF4444; }
    .stack { display:flex; height:14px; border-radius:7px; overflow:hidden; background:#121A23; }
    .stack .a { background:linear-gradient(90deg,#1C3A4E,#2E6A87); }
    .stack .p { background:linear-gradient(90deg,#991B1B,#EF4444); }`;

function overviewPage(model, cfg) {
  const total = model.totalAll;
  const aucPct = total ? (model.auctionAll / total) * 100 : 0;
  const polPct = total ? (model.poloskiAll / total) * 100 : 0;
  const top = model.byTotal.slice(0, 5);
  const top3 = model.byTotal.slice(0, 3).reduce((s, r) => s + r.total, 0);
  const last = model.byTotal[model.byTotal.length - 1];
  const withGames = model.rows.filter((r) => r.games.length);
  const avgAuction = withGames.length ? model.auctionAll / withGames.length : 0;

  const pct = (v) => (total ? fmtDec((v / total) * 100, 1) : "0") + "%";

  const topRows = top.map((r, i) => {
    const cls = i === 0 ? " gold" : i === 1 ? " silver" : i === 2 ? " bronze" : "";
    return `<div class="toprow">
      <div class="trank${cls}">${i + 1}</div>
      <div class="tname">${r.name}</div>
      <div class="ttrack"><div class="tfill" style="width:${Math.max((r.total / model.leader.total) * 100, 2)}%"></div></div>
      <div class="tval">${fmtInt(r.total)} ₽</div>
    </div>`;
  }).join("");

  const body = `
  <div class="titlebar">
    <h1>Общая <span class="accent">картина</span></h1>
    <div class="sub">Снимок <b>${cfg["снимок"] || ""}</b><br>${model.rows.length} участников · дни ивента</div>
  </div>
  <div class="kpis">
    <div class="kpi"><div class="klabel">Всего собрано</div><div class="kval">${fmtInt(total)}<span>₽</span></div>
      <div class="ksub">аукционы + полоски</div></div>
    <div class="kpi"><div class="klabel">Аукционы</div><div class="kval">${fmtInt(model.auctionAll)}<span>₽</span></div>
      <div class="ksub">${fmtDec(aucPct, 1)}% всех денег</div></div>
    <div class="kpi hot"><div class="klabel">Полоски</div><div class="kval">${fmtInt(model.poloskiAll)}<span>₽</span></div>
      <div class="ksub">${fmtDec(polPct, 1)}% всех денег</div></div>
    <div class="kpi"><div class="klabel">В среднем на участника</div><div class="kval">${fmtInt(model.mean)}<span>₽</span></div>
      <div class="ksub">медиана ${fmtInt(model.median)} ₽</div></div>
  </div>
  <main>
    <div class="panel">
      <div class="ptitle">Топ-5 по сумме</div>
      ${topRows}
    </div>
    <div class="panel">
      <div class="ptitle">Как распределились деньги</div>
      <div class="drow"><div class="dname">Лидер · ${model.leader.name}</div><div class="dval">${fmtInt(model.leader.total)} ₽</div><div class="dshare">${pct(model.leader.total)}</div></div>
      <div class="drow"><div class="dname">Топ-3 вместе</div><div class="dval">${fmtInt(top3)} ₽</div><div class="dshare">${pct(top3)}</div></div>
      <div class="drow"><div class="dname">Медиана</div><div class="dval">${fmtInt(model.median)} ₽</div><div class="dshare">${pct(model.median)}</div></div>
      <div class="drow"><div class="dname">Последний · ${last.name}</div><div class="dval">${fmtInt(last.total)} ₽</div><div class="dshare">${pct(last.total)}</div></div>
      <div class="drow"><div class="dname">Средний аукцион</div><div class="dval">${fmtInt(avgAuction)} ₽</div><div class="dshare">${withGames.length} из ${model.rows.length}</div></div>
    </div>
  </main>
  <div class="strip">
    <div class="striphead">
      <div class="stitle">Аукционы против полосок</div>
      <div class="slegend"><b class="saccent">${fmtInt(model.auctionAll)} ₽</b> аукционы · <b class="sred">${fmtInt(model.poloskiAll)} ₽</b> полоски</div>
    </div>
    <div class="stack"><div class="a" style="width:${aucPct}%"></div><div class="p" style="width:${polPct}%"></div></div>
  </div>
  <footer>Суммы из «${model.sourceLabel}» · онлайн: Twitch — SullyGnome, Kick — StreamerStats</footer>`;

  return page(cfg, "Общая картина", body).replace("</style>", OV_CSS + "\n</style>");
}

const SPLIT_CSS = `
    .titlebar { display:flex; align-items:flex-end; justify-content:space-between; margin:14px 0 12px; }
    h1 { font-size:46px; line-height:1; font-weight:800; letter-spacing:-.025em; color:#F8FAFC; }
    h1 .accent { color:#EF4444; }
    .sub { font-size:17px; color:#5B6B7C; text-align:right; line-height:1.4; }
    .legend { display:flex; gap:22px; font-size:16px; color:#8FA3B8; margin-bottom:6px; }
    .legend i { display:inline-block; width:12px; height:12px; border-radius:3px; margin-right:7px; vertical-align:-1px; }
    .legend .a { background:#2E6A87; } .legend .p { background:#EF4444; }
    .thead { display:grid; grid-template-columns:40px 250px 1fr 140px 78px; gap:16px; align-items:center;
      height:30px; font-size:12px; letter-spacing:.14em; text-transform:uppercase; color:#4C5C6D; border-bottom:1px solid #1B2733; }
    .thead .sum, .thead .pp { text-align:right; }
    .rows { display:flex; flex-direction:column; }
    .row { display:grid; grid-template-columns:40px 250px 1fr 140px 78px; gap:16px; align-items:center;
      height:50px; border-bottom:1px solid #10171F; }
    .num { font-size:16px; color:#5B6B7C; font-weight:700; }
    .name { font-size:19px; color:#F1F6FB; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .seg { display:flex; height:12px; border-radius:6px; overflow:hidden; background:#121A23; }
    .seg .a { background:linear-gradient(90deg,#1C3A4E,#2E6A87); }
    .seg .p { background:linear-gradient(90deg,#991B1B,#EF4444); }
    .sum { text-align:right; font-size:18px; font-weight:700; color:#fff; }
    .pp { text-align:right; font-size:15px; color:#5B6B7C; }`;

function splitPage(model, cfg) {
  const max = model.leader.total || 1;
  const rows = model.byTotal.map((r, i) => {
    const len = Math.max((r.total / max) * 100, 1);
    const aShare = r.total ? (r.auction / r.total) * 100 : 0;
    const a = (len * aShare) / 100;
    const p = len - a;
    return `<div class="row">
      <div class="num">${i + 1}</div>
      <div class="name">${r.name}</div>
      <div class="seg"><div class="a" style="width:${a}%"></div><div class="p" style="width:${p}%"></div></div>
      <div class="sum">${fmtInt(r.total)} ₽</div>
      <div class="pp">${fmtInt(r.total ? (r.poloski / r.total) * 100 : 0)}%</div>
    </div>`;
  }).join("");

  const body = `
  <div class="titlebar">
    <h1>Из чего <span class="accent">собраны деньги</span></h1>
    <div class="sub">Снимок <b>${cfg["снимок"] || ""}</b><br>длина полоски — сумма, цвет — откуда она</div>
  </div>
  <div class="legend"><span><i class="a"></i>аукционы</span><span><i class="p"></i>полоски</span></div>
  <div class="thead"><div>№</div><div>Участник</div><div></div><div class="sum">всего</div><div class="pp">полоски</div></div>
  <div class="rows">${rows}</div>
  <footer>Суммы из «${model.sourceLabel}» · процент справа — доля полосок в сумме участника</footer>`;

  return page(cfg, "Из чего собраны деньги", body).replace("</style>", SPLIT_CSS + "\n</style>");
}

module.exports = { overviewPage, splitPage };
