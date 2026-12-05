(function () {
  var PEOPLE = window.PEOPLE || [];

  // дата последнего сбора данных из window.SNAP (data.js)
  var SNAP = window.SNAP || {};
  var snapBlock = document.querySelector(".top-date");
  if (snapBlock && SNAP.date) {
    snapBlock.textContent = SNAP.label + " · день " + SNAP.day + " · снимок " + SNAP.date;
  }
  document.querySelectorAll(".dsub").forEach(function (el) {
    if (SNAP.date && el.textContent.indexOf("снимок") >= 0) {
      el.textContent = el.textContent.replace(/снимок [\d.]+/, "снимок " + SNAP.date);
    }
  });

  var fmt = function (n) { return Math.round(n).toLocaleString("ru-RU").replace(/\u00a0/g, " "); };
  var fdec = function (n, d) { return Number(n).toFixed(d === undefined ? 1 : d).replace(".", ","); };

  var sumAll = PEOPLE.reduce(function (s, p) { return s + p.total; }, 0);
  var byTotal = PEOPLE.slice().sort(function (a, b) { return b.total - a.total; });
  var byCost = PEOPLE.filter(function (p) { return p.rate !== null; }).sort(function (a, b) { return b.rate - a.rate || b.total - a.total; });
  var topRate = Math.max.apply(null, PEOPLE.map(function (p) { return p.rate || 0; }));
  var place = {};
  byTotal.forEach(function (p, i) { place[p.name] = i + 1; });
  var totalAllFromTable = byTotal.reduce(function (s, p) { return s + p.total; }, 0);
  var leader = byTotal[0];

  // KPI
  var kpiSum = document.getElementById("kpi-sum");
  if (kpiSum) kpiSum.textContent = fmt(totalAllFromTable) + " ₽";
  var kpiSumSub = document.getElementById("kpi-sum-sub");
  if (kpiSumSub) kpiSumSub.textContent = PEOPLE.length + " участников";
  var kpiMean = document.getElementById("kpi-mean");
  if (kpiMean) kpiMean.textContent = fmt(Math.round(totalAllFromTable / (PEOPLE.length || 1))) + " ₽";
  var kpiMeanSub = document.getElementById("kpi-mean-sub");
  if (kpiMeanSub) {
    var sorted = PEOPLE.map(function (p) { return p.total; }).sort(function (a, b) { return a - b; });
    var mid = Math.floor(sorted.length / 2);
    var med = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    kpiMeanSub.textContent = "медиана " + fmt(med) + " ₽";
  }
  var kpiLeader = document.getElementById("kpi-leader");
  if (kpiLeader) kpiLeader.innerHTML = '<a href="streamer/' + leader.file + '.html">' + leader.name + '</a>';
  var kpiLeaderSub = document.getElementById("kpi-leader-sub");
  if (kpiLeaderSub && byTotal[1]) kpiLeaderSub.textContent = fmt(leader.total) + " ₽ · на " + fmt(leader.total - byTotal[1].total) + " ₽ больше второго";
  if (byCost[0]) {
    var kpiMax = document.getElementById("kpi-max");
    if (kpiMax) kpiMax.textContent = fdec(byCost[0].rate, 2) + " ₽";
    var kpiMaxSub = document.getElementById("kpi-max-sub");
    if (kpiMaxSub) kpiMaxSub.innerHTML = byCost.slice(0, 3).map(function (p) { return '<a href="streamer/' + p.file + '.html">' + p.name + '</a> ' + fdec(p.rate, 2); }).join(" · ");
  }
  // Дропнуто игр
  var kpiDrop = document.getElementById("kpi-drop");
  var droppedList = PEOPLE.filter(function (p) { return p.dropped > 0; });
  if (kpiDrop) kpiDrop.textContent = droppedList.length ? fmt(droppedList.reduce(function (s, p) { return s + p.dropped; }, 0)) + " ₽" : "0 ₽";
  var kpiDropSub = document.getElementById("kpi-drop-sub");
  if (kpiDropSub) {
    kpiDropSub.innerHTML = droppedList.length
      ? droppedList.map(function (p) { return '<a href="streamer/' + p.file + '.html">' + p.name + '</a> ' + fmt(p.dropped); }).join(" · ")
      : "нет";
  }
  // Разработчикам (10% от общей суммы)
  var kpiDev = document.getElementById("kpi-dev");
  var devSum = Math.round(totalAllFromTable * 0.1);
  if (kpiDev) kpiDev.textContent = fmt(devSum) + " ₽";
  var kpiDevSub = document.getElementById("kpi-dev-sub");
  if (kpiDevSub) kpiDevSub.textContent = "10% от " + fmt(totalAllFromTable) + " ₽";

  // Аукционы по часам
  var hourchart = document.getElementById("hourchart");
  var HOURS = window.HOURS || [];
  if (hourchart && HOURS.length) {
    var maxH = Math.max.apply(null, HOURS.map(function (x) { return x.sum; })) || 1;
    hourchart.innerHTML = HOURS.map(function (x) {
      var hh = (x.h < 10 ? "0" : "") + x.h;
      var heightPct = Math.max((x.sum / maxH) * 100, 2);
      return '<div class="hourbar-wrap" title="' + hh + ':00 · ' + fmt(x.sum) + ' ₽">' +
        '<div class="hourbar-amt">' + fmt(x.sum) + '</div>' +
        '<div class="hourbar-track"><div class="hourbar" style="height:' + heightPct + '%"></div></div>' +
        '<div class="hourbar-label">' + hh + ':00</div>' +
        '</div>';
    }).join("");
  }

  // Донаты по датам
  var daychart = document.getElementById("daychart");
  var DAYS = window.DAYS || [];
  if (daychart && DAYS.length) {
    var maxD = Math.max.apply(null, DAYS.map(function (x) { return x.sum; })) || 1;
    daychart.innerHTML = DAYS.map(function (x) {
      var heightPct = Math.max((x.sum / maxD) * 100, 2);
      return '<div class="hourbar-wrap" title="' + x.d + ' · ' + fmt(x.sum) + ' ₽ · ' + x.n + ' аук.">' +
        '<div class="hourbar-amt">' + fmt(x.sum) + ' ₽</div>' +
        '<div class="hourbar-track"><div class="hourbar" style="height:' + heightPct + '%"></div></div>' +
        '<div class="hourbar-label">' + x.d + '</div>' +
        '<div class="hourbar-note">' + x.n + ' аук.</div>' +
        '</div>';
    }).join("");
  }

  // Стоимость зрителей
  var costBody = document.getElementById("cost-body");
  if (costBody) {
    costBody.innerHTML = byCost.map(function (p, i) {
      return '<tr class="' + (i < 3 ? "m" + (i + 1) : "") + '">' +
        '<td class="num">' + (i + 1) + '</td>' +
        '<td class="who"><a href="streamer/' + p.file + '.html">' + p.name + '</a>' +
          '<span class="sub">' + fmt(p.viewers) + ' зрителей · ' + fdec(p.hours) + ' ч эфира</span></td>' +
        '<td><span class="bar" style="width:220px;vertical-align:middle"><i style="width:' + Math.max((p.rate / topRate) * 100, 2) + '%"></i></span>' +
          '<b class="cellrate">' + fdec(p.rate, 2) + ' ₽</b></td>' +
        '<td class="r"><b style="color:var(--ink)">' + fmt(p.total) + ' ₽</b></td>' +
        '<td class="r">' + fmt(p.viewers * p.hours) + '</td>' +
      '</tr>';
    }).join("");
  }

  // Заработок за час
  var earnBody = document.getElementById("earn-body");
  if (earnBody) {
    var byEarn = PEOPLE.filter(function (p) { return p.perHour !== null && p.hours > 0; })
      .sort(function (a, b) { return b.perHour - a.perHour; });
    if (byEarn.length) {
      var topEarn = byEarn[0].perHour;
      earnBody.innerHTML = byEarn.map(function (p, i) {
        return '<tr class="' + (i < 3 ? "m" + (i + 1) : "") + '">' +
          '<td class="num">' + (i + 1) + '</td>' +
          '<td class="who"><a href="streamer/' + p.file + '.html">' + p.name + '</a>' +
            '<span class="sub">' + fmt(p.total) + ' ₽ за ' + fdec(p.hours) + ' ч эфира</span></td>' +
          '<td><span class="bar" style="width:180px;vertical-align:middle"><i style="width:' + Math.max((p.perHour / topEarn) * 100, 2) + '%"></i></span>' +
            '<b class="cellrate">' + fmt(p.perHour) + ' ₽</b></td>' +
          '<td class="r">' + fmt(p.total) + ' ₽</td>' +
          '<td class="r">' + fdec(p.hours) + '</td>' +
        '</tr>';
      }).join("");
    }
  }

  // Рейтинг по сумме (сортировка)
  var rankBody = document.getElementById("rank-body");
  var rankState = { key: "total", desc: true };
  var COLS = [null, "name", "share", "auction", "avgAuc", "poloski", "viewers", "hours", "total"];

  function headerCells() {
    var out = [];
    var tr = document.querySelector("#rank thead tr");
    if (!tr) return out;
    for (var q = 0; q < tr.children.length; q++) if (tr.children[q].tagName === "TH") out.push(tr.children[q]);
    return out;
  }

  function valueOf(p, key) {
    if (key === "share") return sumAll ? p.total / sumAll : 0;
    if (key === "name") return String(p.name).toLowerCase();
    if (key === "avgAuc") return (p.games && p.games.length) ? p.auction / p.games.length : 0;
    return Number(p[key]) || 0;
  }

  // номер места всегда по сумме донатов: 1, 2, 3 — сверху вниз
  var placeAll = {};
  PEOPLE.slice()
    .sort(function (a, b) { return b.total - a.total; })
    .forEach(function (p, i) { placeAll[p.name] = i + 1; });

  function renderRank() {
    if (!rankBody) return;
    var key = rankState.key;
    var desc = rankState.desc;
    var list = PEOPLE.slice().sort(function (a, b) {
      var va = valueOf(a, key);
      var vb = valueOf(b, key);
      if (va === vb) return (placeAll[a.name] || 0) - (placeAll[b.name] || 0);
      var cmp = (va < vb) ? -1 : 1;
      return desc ? -cmp : cmp;
    });
    var maxTotal = 0;
    for (var m = 0; m < PEOPLE.length; m++) if (PEOPLE[m].total > maxTotal) maxTotal = PEOPLE[m].total;
    var keyRank = {};
    if (key && key !== "name") {
      var byKey = PEOPLE.slice().sort(function (a, b) {
        var va = valueOf(a, key);
        var vb = valueOf(b, key);
        if (va === vb) return (placeAll[a.name] || 0) - (placeAll[b.name] || 0);
        return (va < vb) ? 1 : -1;
      });
      for (var q = 0; q < byKey.length; q++) keyRank[byKey[q].name] = q + 1;
    }
    var html = "";
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      var placeNo = keyRank[p.name] || (i + 1);
      var cur = function (k) { return key === k ? " cur" : ""; };
      html += '<tr class="' + (placeNo <= 3 ? "m" + placeNo : "") + '">' +
        '<td class="num">' + placeNo + '</td>' +
'<td class="who' + cur("name") + '"><a href="streamer/' + p.file + '.html">' + p.name + '</a>' +
                  '<span class="sub">' + fmt(p.total) + ' ₽ · ' + fmt(p.total / (p.viewers || 1)) + ' ₽ на зрителя</span></td>' +
        '<td class="barcell' + cur("share") + '"><span class="bar teal" style="width:180px"><i style="width:' + Math.max((p.total / maxTotal) * 100, 1) + '%"></i></span>' +
          '<span class="pct">' + fdec(sumAll ? (p.total / sumAll) * 100 : 0) + '%</span></td>' +
        '<td class="r' + cur("auction") + '">' + fmt(p.auction) + '</td>' +
        '<td class="r' + cur("avgAuc") + '">' + fmt((p.games || []).length ? p.auction / p.games.length : 0) + '</td>' +
        '<td class="r' + cur("poloski") + '">' + fmt(p.poloski) + '</td>' +
        '<td class="r' + cur("viewers") + '">' + fmt(p.viewers) + '</td>' +
        '<td class="r' + cur("hours") + '">' + fdec(p.hours) + '</td>' +
        '<td class="r' + cur("total") + '"><b style="color:var(--ink)">' + fmt(p.total) + ' ₽</b></td>' +
      '</tr>';
    }
    rankBody.innerHTML = html;
    var heads = headerCells();
    for (var h = 0; h < heads.length; h++) {
      var th = heads[h];
      var on = COLS[h] && COLS[h] === rankState.key;
      if (on) th.classList.add("sorted"); else th.classList.remove("sorted");
      var arrow = th.querySelector(".arr");
      if (!arrow) { arrow = document.createElement("i"); arrow.className = "arr"; th.appendChild(arrow); }
      arrow.textContent = on ? (rankState.desc ? " ↓" : " ↑") : "";
    }
  }

  if (rankBody) {
    var ths = headerCells();
    for (var k = 0; k < ths.length; k++) {
      (function (idx) {
        var th = ths[idx];
        var key = COLS[idx];
        if (!key) return;
        th.classList.add("sortable");
        th.setAttribute("role", "button");
        th.setAttribute("tabindex", "0");
        th.title = "Сортировать по этому столбцу";
        th.addEventListener("click", function () {
          if (rankState.key === key) rankState.desc = !rankState.desc;
          else { rankState.key = key; rankState.desc = key !== "name"; }
          renderRank();
        });
        th.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); th.click(); }
        });
      })(k);
    }
    renderRank();
  }
  // Карточки участников
  var cards = document.getElementById("cards");
  if (cards) {
    cards.innerHTML = byTotal.map(function (p) {
      return '<article class="pcard">' +
        '<div class="body">' +
          '<div class="name"><span class="pos">#' + place[p.name] + '</span>' +
            '<a href="streamer/' + p.file + '.html">' + p.name + '</a></div>' +
          '<div class="mini">' +
            '<div><span>Сумма</span><b>' + fmt(p.total) + ' ₽</b></div>' +
            '<div><span>₽ за час зрителя</span><b>' + (p.rate === null ? "—" : fdec(p.rate, 2) + " ₽") + '</b></div>' +
            '<div><span>Зрители</span><b>' + fmt(p.viewers) + '</b></div>' +
            '<div><span>Часы</span><b>' + fdec(p.hours) + '</b></div>' +
          '</div>' +
          '<div class="links"><a href="streamer/' + p.file + '.html">Подробнее →</a></div>' +
        '</div>' +
      '</article>';
    }).join("");
  }

  var h = decodeURIComponent((location.hash || "").replace("#", ""));
  if (h && document.getElementById(h)) document.getElementById(h).scrollIntoView();
})();
