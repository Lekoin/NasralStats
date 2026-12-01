$root = "C:\Users\qxuis\NasralStatsSite\streamer"
$order = @("Charmy_Games","ViktorZu","Dawgonosik","Praden","nenormova","AlinaRinRin","VJLinktopgamer","KarmikKoala","Arrowwoods","OZON689GAMES3","GLADVALAKAS","Lasqa","melharucos","Maddyson")
$map = @{}
for ($i = 0; $i -lt $order.Count; $i++) { $map[$order[$i]] = $i + 1 }

$re = '<span class="cn">(\d+)</span><span class="nm"><a href="([^"<>]*)"([^<>]{0,40})</a></span>'
$changed = 0

foreach ($f in (Get-ChildItem $root -Filter *.html)) {
  $h = [IO.File]::ReadAllText($f.FullName, [Text.Encoding]::UTF8)
  $m = [regex]::Match($h, $re)
  $new = $h
  if ($m.Success) {
    $eval = {
      param($mm)
      $attr = $mm.Groups[2].Value
      $tail = $mm.Groups[3].Value
      $nick = if ($map.ContainsKey($attr)) { $attr } else { $attr }
      $pos = $map[$nick]
      if (-not $pos) { return $mm.Value }
      return '<span class="cn">' + $pos + '</span><span class="nm"><a href="' + $nick + '.html">' + $nick + '</a></span>'
    }
    $new = [regex]::Replace($h, $re, $eval)
  }
  if ($new -ne $h) {
    [IO.File]::WriteAllText($f.FullName, $new, (New-Object Text.UTF8Encoding($false)))
    $changed++
  }
}
"changed=$changed"
