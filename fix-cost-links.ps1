$root = "C:\Users\qxuis\NasralStatsSite\streamer"
$map = @{
  "Charmy_Games" = 1; "ViktorZu" = 2; "Dawgonosik" = 3; "Praden" = 4; "nenormova" = 5
  "AlinaRinRin" = 6; "VJLinktopgamer" = 7; "KarmikKoala" = 8; "Arrowwoods" = 9
  "OZON689GAMES3" = 10; "GLADVALAKAS" = 11; "Lasqa" = 12; "melharucos" = 13; "Maddyson" = 14
}
$re = [regex]'<span class="cn">\d+</span><span class="nm"><a href="([^"]+)</a></span>'
$changed = 0

foreach ($f in (Get-ChildItem $root -Filter *.html)) {
  $h = [IO.File]::ReadAllText($f.FullName, [Text.Encoding]::UTF8)
  if ($re.IsMatch($h)) {
    $new = $re.Replace($h, {
      param($m)
      $nick = $m.Groups[1].Value
      $pos = $map[$nick]
      if (-not $pos) { return $m.Value }
      return '<span class="cn">' + $pos + '</span><span class="nm"><a href="' + $nick + '.html">' + $nick + '</a></span>'
    })
    [IO.File]::WriteAllText($f.FullName, $new, (New-Object Text.UTF8Encoding($false)))
    $changed++
  }
}
Write-Output "fixed files: $changed"
