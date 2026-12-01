$p = "C:\Users\qxuis\NasralStatsSite\page.js"
$h = [IO.File]::ReadAllText($p, [Text.Encoding]::UTF8)

$oldCols = 'var COLS = ["name", "total", "auction", "poloski", "viewers", "hours", "share"];'
$newCols = 'var COLS = ["name", "total", "share", "auction", "poloski", "viewers", "hours"];'
if (-not $h.Contains($oldCols)) { Write-Output "cols not found"; exit 1 }
$h = $h.Replace($oldCols, $newCols)

$oldCmp = '    var list = PEOPLE.slice().sort(function (a, b) {' + "`n" + '      var va = valueOf(a, key), vb = valueOf(b, key);' + "`n" + '      if (va === vb) return 0;' + "`n" + '      var cmp = va < vb ? -1 : 1;' + "`n" + '      return desc ? -cmp : cmp;' + "`n" + '    });'
$newCmp = '    var list = PEOPLE.slice().sort(function (a, b) {' + "`n" +
  '      var va = valueOf(a, key);' + "`n" +
  '      var vb = valueOf(b, key);' + "`n" +
  '      if (va === vb) return (placeAll[a.name] || 0) - (placeAll[b.name] || 0);' + "`n" +
  '      var cmp = (va < vb) ? -1 : 1;' + "`n" +
  '      return desc ? -cmp : cmp;' + "`n" +
  '    });'
if (-not $h.Contains($oldCmp)) { Write-Output "cmp block not found"; exit 1 }
$h = $h.Replace($oldCmp, $newCmp)

$oldVal = '    return Number(p[key]) || 0;'
$newVal = '    return Number(p[key]) || 0;' + "`n" + '    // числа сравниваются как числа, строки — как строки'
$h = $h.Replace($oldVal, $newVal)

$oldHtmlNum = "'<td class=" + [char]34 + 'num' + [char]34 + ">' + placeNo"
$newHtmlNum = "'<td class=" + [char]34 + 'num' + [char]34 + " data-place=" + [char]34 + "' + placeNo + '" + [char]34 + ">' + placeNo"
if ($h.Contains($oldHtmlNum)) { $h = $h.Replace($oldHtmlNum, $newHtmlNum) }

[IO.File]::WriteAllText($p, $h, (New-Object Text.UTF8Encoding($false)))
Write-Output "patched"
