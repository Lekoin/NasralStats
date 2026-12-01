$p = "C:\Users\qxuis\NasralStatsSite\page.js"
$h = [IO.File]::ReadAllText($p, [Text.Encoding]::UTF8)

$start = $h.IndexOf('  // Рейтинг по сумме (сортировка)')
$end = $h.IndexOf('  // Карточки участников')
if ($start -lt 0 -or $end -lt 0) { Write-Output "markers not found"; exit 1 }

$new = @'
  // Рейтинг по сумме: сортировка по заголовку, номер места всегда по сумме
  var rankBody = document.getElementById("rank-body");
  var rankState = { key: "total", desc: true };
  var COLS = ["name", "total", "share", "auction", "poloski", "viewers", "hours"];

  var placeAll = {};
  PEOPLE.slice()
    .sort(function (a, b) { return b.total - a.total; })
    .forEach(function (p, i) { placeAll[p.name] = i + 1; });

  function headerCells() {
    var out = [];
    var tr = document.querySelector("#rank thead tr");
    if (!tr) return out;
    for (var q = 0; q < tr.children.length; q++) {
      if (tr.children[q].tagName === "TH") out.push(tr.children[q]);
    }
    return out;
  }

  function valueOf(p, key) {
    if (key === "name") return String(p.name || "").toLowerCase();
    if (key === "share") return sumAll ? Number(p.total) / sumAll : 0;
    return Number(p[key]) || 0;
  }

  function compareBy(key) {
    var desc = rankState.desc;
    return function (a, b) {
      var va = valueOf(a, key);
      var vb = valueOf(b, key);
      if (va === vb) return (placeAll[a.name] || 0) - (placeAll[b.name] || 0);
      var cmp;
      if (key === "name") cmp = va < vb ? -1 : 1;
      else cmp = va < vb ? -1 : 1;
      return desc ? -cmp : cmp;
    };
  }

  function renderRank() {
    if (!rankBody) return;
    var key = rankState.key;
    var list = PEOPLE.slice().sort(compareBy(key));

    var maxTotal = 0;
    for (var m = 0; m < PEOPLE.length; m++) {
      var mt = Number(PEOPLE[m].total) || 0;
      if (mt > maxTotal) maxTotal = mt;
    }

    var html = "";
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      var placeNo = placeAll[p.name] || (i + 1);
      html += '<tr class="' + (placeNo <= 3 ? "m" + placeNo : "") + '">' +
        '<td class="num">' + placeNo + '</td>' +
        '<td class="who"><a href="streamer/' + p.file + '.html">' + p.name + '</a>' +
          '<span class="sub">' + fmt(p.total) + ' ₽ · ' + fmt(Number(p.total) / (Number(p.viewers) || 1)) + ' ₽ на зрителя</span></td>' +
        '<td class="barcell"><span class="bar teal" style="width:180px"><i style="width:' + Math.max((Number(p.total) / maxTotal) * 100, 1) + '%"></i></span>' +
          '<span class="pct">' + fdec(sumAll ? (Number(p.total) / sumAll) * 100 : 0) + '%</span></td>' +
        '<td class="r">' + fmt(Number(p.auction)) + '</td>' +
        '<td class="r">' + fmt(Number(p.poloski)) + '</td>' +
        '<td class="r">' + fmt(Number(p.viewers)) + '</td>' +
        '<td class="r">' + fdec(Number(p.hours)) + '</td>' +
        '<td class="r"><b style="color:var(--ink)">' + fmt(Number(p.total)) + ' ₽</b></td>' +
      '</tr>';
    }
    rankBody.innerHTML = html;

    var heads = headerCells();
    for (var h = 0; h < heads.length; h++) {
      var th = heads[h];
      var on = COLS[h] && COLS[h] === key;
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
          else {
            rankState.key = key;
            rankState.desc = key !== "name";
          }
          renderRank();
        });
        th.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); th.click(); }
        });
      })(k);
    }
    renderRank();
  }

'@

$h = $h.Substring(0, $start) + $new + $h.Substring($end)
[IO.File]::WriteAllText($p, $h, (New-Object Text.UTF8Encoding($false)))
Write-Output "rewritten"
