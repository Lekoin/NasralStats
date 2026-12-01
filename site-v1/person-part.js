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

  const gameRows = games.map((g) => `
        <div class="gamerow"><span>${esc(g.title)}</span>
          <b>${fmt(g.auction)} ₽</b>
          <i>${fmt(p.auction ? (g.auction / p.auction) * 100 : 0)}%</i></div>
        <div class="gamerow sub2"><span>полоски</span><b>${fmt(g.poloski)} ₽</b><i>${fmt(p.poloski ? (g.poloski / p.poloski) * 100 : 0)}%</i></div>`).join("");

  const neighbourRows = neighbours.map((n) => `
        <div class="rankrow ${n.name === p.name ? "me" : ""}">
          <span>${pos.get(n.name)}. ${esc(n.name)}</span><b>${fmt(n.total)} ₽</b></div>`).join("");

  const body = `<main class="wrap detail-main">
  <div class="crumb"><a href="../index.html#players">← Все участники</a></div>

  <div class="dhead">
    <div>
      <div class="dpos">${rank}-е место по сумме${cRank ? " · " + cRank + "-е по ₽ за час зрителя" : ""}</div>
      <h1><span class="hash">#${rank}</span>${esc(p.name)}<i class="suffix">: вся статистика</i></h1>
      <div class="dsub">снимок 01.12.2026 · ${PEOPLE.length} участников</div>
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
  </div>

  <div class="cols">
    <section class="panel">
      <h3>Положение в таблице</h3>
      <div class="rankrow"><span>По сумме</span><b>${rank} / ${PEOPLE.length}</b>${bar(p.total / leader.total)}<i class="hint">лидер: ${fmt(leader.total)} ₽</i></div>
      <div class="rankrow"><span>По аукциону</span><b>${p.rankAuction || rankAuction.indexOf(p.name) + 1} / ${PEOPLE.length}</b>${bar(p.auction / maxAuction)}<i class="hint">лучший: ${fmt(maxAuction)} ₽</i></div>
      <div class="rankrow"><span>По полоскам</span><b>${p.rankPoloski || rankPoloski.indexOf(p.name) + 1} / ${PEOPLE.length}</b>${bar(p.poloski / maxPoloski)}<i class="hint">лучший: ${fmt(maxPoloski)} ₽</i></div>
      <p class="note">${noStreamers.length ? noStreamers.map(esc).join(", ") + " ещё не стримил(и) — 0 ₽ по аукционам" : ""}</p>
    </section>

    <section class="panel">
      <h3>Из чего сложилась сумма</h3>
      <div class="split">
        <div><b>${fmt(p.auction)} ₽</b><span>аукцион · ${fmt(aucShare * 100)}%</span></div>
        <div><b class="red">${fmt(p.poloski)} ₽</b><span>полоски · ${fmt(polShare * 100)}%</span></div>
      </div>
      <div class="stack"><i style="width:${Math.max(aucShare * 100, 0)}%"></i><i class="red" style="width:${Math.max(polShare * 100, 0)}%"></i></div>
      <div class="gametable">${gameRows || '<div class="gamerow"><span>Игр пока нет</span><b>0 ₽</b><i>0%</i></div>'}</div>
      <p class="note">${games.length} ${games.length === 1 ? "аукцион" : "аукциона"} · в среднем ${fmt(gamesAvg)} ₽ за аукцион</p>
    </section>

    <section class="panel">
      <h3>На фоне остальных</h3>
      <div class="rankrow"><span>Лидер · ${esc(leader.name)}</span><b>${fmt(leader.total)} ₽</b>${bar(leader.total / leader.total)}<i class="hint">${rel(leader.total)}</i></div>
      <div class="rankrow"><span>Среднее на участника</span><b>${fmt(mean)} ₽</b>${bar(mean / leader.total)}<i class="hint">${rel(mean)}</i></div>
      <div class="rankrow"><span>Медиана</span><b>${fmt(median)} ₽</b>${bar(median / leader.total)}<i class="hint">${rel(median)}</i></div>
      <div class="rankrow me"><span>${esc(p.name)}</span><b>${fmt(p.total)} ₽</b>${bar(p.total / leader.total, "red")}<i class="hint">×1,0</i></div>
    </section>

    <section class="panel">
      <h3>Рядом в таблице</h3>
      ${neighbourRows}
      <p class="note">${gapNote}</p>
    </section>
  </div>

  <section class="panel wide">
    <h3>Стоимость зрителя <span class="dim">донаты ÷ (средний онлайн × часы эфира)</span></h3>
    <div class="costgrid">
      ${byCost.map((x, k) => `<div class="costcell ${x.name === p.name ? "me" : ""}">
        <span class="cn">${k + 1}</span><span class="nm">${esc(x.name)}</span>
        <b>${fdec(x.rate, 2)} ₽</b><i>${fmt(x.viewers)}</i></div>`).join("")}
    </div>
  </section>
</main>
`;

  return shell({ title: `${p.name} — ${fmt(p.total)} ₽ · NASRAL 2026`, head: "../", body });
}
