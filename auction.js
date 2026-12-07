(function () {
  var SNAP = window.SNAP || {};
  var snapBlock = document.querySelector(".top-date");
  if (snapBlock && SNAP.date) snapBlock.textContent = SNAP.label + " · день " + SNAP.day + " · снимок " + SNAP.date;
  var fmt = function (n) { return Math.round(n).toLocaleString("ru-RU").replace(/\u00a0/g, " "); };
  var AUCTIONS = (window.AUCTIONS || []).slice();

  // дата/время -> числа
  function dnum(d) { var a = String(d).split("."); return Number(a[1]) * 100 + Number(a[0]); }
  function tnum(t) { var a = String(t).split(":"); var h = Number(a[0]), m = Number(a[1] || 0); if (a.length < 2 || isNaN(h) || isNaN(m)) return 1440; return h * 60 + m; }

  // место по сумме (для медалей) — фиксированное
  var sumRank = {};
  AUCTIONS.slice().sort(function (a, b) { return b.sum - a.sum; }).forEach(function (x, i) {
    sumRank[x.who + "|" + x.game + "|" + x.date + "|" + x.time] = i + 1;
  });

  var state = { key: "sum", desc: true };
  var body = document.getElementById("allauc-body");
  var ths = document.querySelectorAll(".rank-allauc th.sortable");

  function valueOf(x, key) {
    if (key === "sum") return x.sum;
    if (key === "date") return dnum(x.date);
    if (key === "time") return tnum(x.time);
    if (key === "who") return String(x.who).toLowerCase();
    if (key === "game") return String(x.game).toLowerCase();
    return 0;
  }

  function render() {
    if (!body) return;
    var arr = AUCTIONS.slice().sort(function (a, b) {
      if (state.key === "date") {
        var cd = dnum(a.date) - dnum(b.date) || tnum(a.time) - tnum(b.time);
        return state.desc ? -cd : cd;
      }
      var va = valueOf(a, state.key), vb = valueOf(b, state.key), c;
      if (typeof va === "string") c = va.localeCompare(vb); else c = va - vb;
      if (c === 0) c = b.sum - a.sum;
      return state.desc ? -c : c;
    });
    body.innerHTML = arr.map(function (x, i) {
      var r = sumRank[x.who + "|" + x.game + "|" + x.date + "|" + x.time];
      var medal = (r && r <= 3) ? "m" + r : "";
      var who = x.file
        ? '<a href="streamer/' + x.file + '.html">' + x.who + '</a>'
        : x.who;
      return '<tr class="' + medal + '">' +
        '<td class="num">' + (i + 1) + '</td>' +
        '<td class="who">' + who + '</td>' +
        '<td>' + x.game + '</td>' +
        '<td class="r">' + x.date + '</td>' +
        '<td class="r">' + x.time + '</td>' +
        '<td class="r"><b>' + fmt(x.sum) + ' ₽</b></td>' +
        '</tr>';
    }).join("");

    ths.forEach(function (th) {
      var on = th.getAttribute("data-key") === state.key;
      th.classList.toggle("sorted", on);
      th.setAttribute("aria-sort", on ? (state.desc ? "descending" : "ascending") : "none");
    });
  }

  ths.forEach(function (th) {
    th.addEventListener("click", function () {
      var key = th.getAttribute("data-key");
      if (state.key === key) state.desc = !state.desc;
      else { state.key = key; state.desc = (key === "sum" || key === "date" || key === "time"); }
      render();
    });
  });

  // дата снимка из data.js
  var SNAP = window.SNAP || {};
  if (SNAP.date) {
    var el = document.querySelector(".top-date");
    if (el) el.textContent = SNAP.label + " · день " + SNAP.day + " · снимок " + SNAP.date;
  }

  render();
})();
