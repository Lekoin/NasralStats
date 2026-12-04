(function () {
  var SNAP = window.SNAP || {};
  var snapBlock = document.querySelector(".top-date");
  if (snapBlock && SNAP.date) snapBlock.textContent = SNAP.label + " · день " + SNAP.day + " · снимок " + SNAP.date;
  var PEOPLE = (window.PEOPLE || []).slice();
  var fmt = function (n) { return Math.round(n).toLocaleString("ru-RU").replace(/\u00a0/g, " "); };
  var fdec = function (n, d) { return Number(n).toFixed(d === undefined ? 1 : d).replace(".", ","); };
  var byName = {};
  PEOPLE.forEach(function (p) { byName[p.name] = p; });

  var selA = document.getElementById("cmp-a");
  var selB = document.getElementById("cmp-b");
  var selC = document.getElementById("cmp-c");
  var thead = document.getElementById("cmp-thead");
  var body = document.getElementById("cmp-body");
  if (!selA || !body) return;

  var sorted = PEOPLE.slice().sort(function (a, b) { return b.total - a.total; });

  function fill(sel, withEmpty) {
    if (withEmpty) {
      var e = document.createElement("option"); e.value = ""; e.textContent = "— не сравнивать —"; sel.appendChild(e);
    }
    sorted.forEach(function (p) {
      var o = document.createElement("option"); o.value = p.name; o.textContent = p.name; sel.appendChild(o);
    });
  }
  fill(selA, false);
  fill(selB, false);
  fill(selC, true);

  selA.value = byName["nenormova"] ? "nenormova" : (sorted[0] ? sorted[0].name : "");
  selB.value = byName["AlinaRinRin"] ? "AlinaRinRin" : (sorted[1] ? sorted[1].name : "");
  selC.value = "";

  function avgAuc(p) { return (p.games && p.games.length) ? p.auction / p.games.length : 0; }

  var ROWS = [
    { label: "Сумма донатов", get: function (p) { return p.total; }, kind: "int", suf: " ₽" },
    { label: "Аукцион", get: function (p) { return p.auction; }, kind: "int", suf: " ₽" },
    { label: "Ср. за аук", get: avgAuc, kind: "int", suf: " ₽" },
    { label: "Полоски", get: function (p) { return p.poloski; }, kind: "int", suf: " ₽" },
    { label: "Зрители (ср. онлайн)", get: function (p) { return p.viewers; }, kind: "int", suf: "" },
    { label: "Часы эфира", get: function (p) { return p.hours; }, kind: "dec1", suf: " ч" },
    { label: "₽ за час зрителя", get: function (p) { return p.rate === null ? 0 : p.rate; }, kind: "dec2", suf: " ₽" },
    { label: "₽ за час эфира", get: function (p) { return p.perHour === null ? 0 : p.perHour; }, kind: "int", suf: " ₽" },
    { label: "Дропнуто игр", get: function (p) { return p.dropped || 0; }, kind: "int", suf: " ₽", better: "low" },
    { label: "Количество аукционов", get: function (p) { return (window.AUCTIONS ? window.AUCTIONS.filter(function (x) { return x.who === p.name; }).length : (p.games || []).length); }, kind: "int", suf: "" }
  ];

  function cellStr(row, v) {
    var x = (row.kind === "dec2") ? fdec(v, 2) : (row.kind === "dec1") ? fdec(v, 1) : fmt(v);
    return (row.pre || "") + x + row.suf;
  }

  function headLink(p) {
    return p.file ? '<a href="streamer/' + p.file + '.html">' + p.name + '</a>' : p.name;
  }

  function render() {
    var people = [];
    [selA, selB, selC].forEach(function (s) {
      var p = s.value ? byName[s.value] : null;
      if (p && people.indexOf(p) < 0) people.push(p);
    });
    if (people.length < 2) {
      thead.innerHTML = "";
      body.innerHTML = '<tr><td style="color:var(--dim);padding:18px 0">Выберите хотя бы двух участников для сравнения.</td></tr>';
      return;
    }

    var two = people.length === 2;
    thead.innerHTML = "<tr><th>Показатель</th>" +
      people.map(function (p) { return '<th class="r">' + headLink(p) + '</th>'; }).join("") +
      (two ? '<th class="r">Разница</th>' : "") + "</tr>";


    var rowPlaces = [];
    var rowsHtml = ROWS.map(function (row) {
      var vals = people.map(function (p) { return row.get(p); });
      var allEq = vals.every(function (v) { return v === vals[0]; });
      var tds;
      function td(v, cls) {
        var inner = cls ? '<span class="cmp-pill">' + cellStr(row, v) + '</span>' : cellStr(row, v);
        return '<td class="r' + cls + '">' + inner + '</td>';
      }
      var lowBetter = row.better === "low";
      var sortedV = vals.slice().sort(function (a, b) { return lowBetter ? a - b : b - a; });
      rowPlaces.push(vals.map(function (v) { return sortedV.indexOf(v) + 1; }));
      if (people.length === 3) {
        tds = vals.map(function (v) {
          var place = sortedV.indexOf(v) + 1;
          return td(v, allEq ? "" : (" cmp-" + place));
        }).join("");
      } else {
        var best = lowBetter ? Math.min.apply(null, vals) : Math.max.apply(null, vals);
        tds = vals.map(function (v) {
          return td(v, (!allEq && v === best) ? " cmp-win" : "");
        }).join("");
      }
      var diffTd = "";
      if (two) {
        var has = vals[0] !== vals[1];
        diffTd = '<td class="r" style="color:var(--dim)">' + (has ? cellStr(row, Math.abs(vals[0] - vals[1])) : "—") + '</td>';
      }
      var lbl = row.label + (row.hint ? ' <span style="color:var(--dim);font-weight:400;font-size:11.5px">(' + row.hint + ')</span>' : '');
      return '<tr><td style="color:var(--soft)">' + lbl + '</td>' + tds + diffTd + '</tr>';
    }).join("");

    // Среднее место по всем показателям (меньше — лучше)
    var avg = people.map(function (_, i) {
      var sum = 0;
      for (var r = 0; r < rowPlaces.length; r++) sum += rowPlaces[r][i];
      return sum / rowPlaces.length;
    });
    var fmtAvg = function (v) { return Number(v).toFixed(1).replace(".", ","); };
    var sortedAvg = avg.slice().sort(function (a, b) { return a - b; });
    var allEqAvg = avg.every(function (v) { return v === avg[0]; });
    var avgTds;
    if (people.length === 3) {
      avgTds = avg.map(function (v) {
        var place = sortedAvg.indexOf(v) + 1;
        var cls = allEqAvg ? "" : (" cmp-" + place);
        return '<td class="r' + cls + '"><span class="cmp-pill">' + fmtAvg(v) + '</span></td>';
      }).join("");
    } else {
      var bestAvg = Math.min.apply(null, avg);
      avgTds = avg.map(function (v) {
        return '<td class="r' + ((!allEqAvg && v === bestAvg) ? " cmp-win" : "") + '"><span class="cmp-pill">' + fmtAvg(v) + '</span></td>';
      }).join("");
    }
    var diffAvg = "";
    if (two) {
      var da = Math.abs(avg[0] - avg[1]);
      diffAvg = '<td class="r" style="color:var(--dim)">' + (da ? fmtAvg(da) : "—") + '</td>';
    }
    var summary = '<tr class="cmp-summary"><td>Среднее место <span style="color:var(--dim);font-weight:400">(меньше — лучше)</span></td>' + avgTds + diffAvg + '</tr>';
    body.innerHTML = rowsHtml + summary;
  }

  [selA, selB, selC].forEach(function (s) { s.addEventListener("change", render); });

  var SNAP = window.SNAP || {};
  if (SNAP.date) {
    var el = document.querySelector(".top-date");
    if (el) el.textContent = SNAP.label + " · день " + SNAP.day + " · снимок " + SNAP.date;
  }

  render();
})();
