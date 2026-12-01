$p = "C:\Users\qxuis\NasralStatsSite\index.html"
$h = [IO.File]::ReadAllText($p, [Text.Encoding]::UTF8)

"rank=" + $h.IndexOf('<section id="rank">')
"cost=" + $h.IndexOf('<section id="cost">')

$navOld = '<a href="' + [char]35 + 'cost">'
$i1 = $h.IndexOf('<a href="' + [char]35 + 'rank">')
$i2 = $h.IndexOf('<a href="' + [char]35 + 'cost">')
"navRank=" + $i1 + " navCost=" + $i2
