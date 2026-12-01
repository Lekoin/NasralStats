$p = "C:\Users\qxuis\NasralStatsSite\index.html"
$h = [IO.File]::ReadAllText($p, [Text.Encoding]::UTF8)

$costStart = $h.IndexOf('<section id="cost">')
$rankStart = $h.IndexOf('<section id="rank">')
$playersStart = $h.IndexOf('<section id="players">')

if ($costStart -lt 0 -or $rankStart -lt 0 -or $playersStart -lt 0) {
  Write-Output "sections not found"
  exit 1
}

$costBlock = $h.Substring($costStart, $rankStart - $costStart)
$rankBlock = $h.Substring($rankStart, $playersStart - $rankStart)

$before = $h.Substring(0, $costStart)
$after = $h.Substring($playersStart)

$new = $before + $rankBlock + $costBlock + $after

$new = $new.Replace([char]35 + 'cost">', [char]35 + 'TMPCOST">')
$new = $new.Replace([char]35 + 'rank">', [char]35 + 'cost">')
$new = $new.Replace([char]35 + 'TMPCOST">', [char]35 + 'rank">')

[IO.File]::WriteAllText($p, $new, (New-Object Text.UTF8Encoding($false)))
Write-Output "done"
