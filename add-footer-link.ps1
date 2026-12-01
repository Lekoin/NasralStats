$p = "C:\Users\qxuis\NasralStatsSite\index.html"
$h = [IO.File]::ReadAllText($p, [Text.Encoding]::UTF8)

$url = 'https://docs.google.com/spreadsheets/d/1PkFp20_mqQ2_bf9w5qaOl07idDA2fJUuZpq6kYdEblQ/edit?usp=sharing'

$g = 'Google ' + [string][char]0x0422 + [char]0x0430 + [char]0x0431 + [char]0x043B + [char]0x0438 + [char]0x0446 + [char]0x0430
$separator = ' ' + [string][char]0x00B7

$old = $g + $separator
$new = '<a class="sheet-link" href="' + $url + '" target="_blank" rel="noopener">' + $g + '</a>' + $separator

if ($h.Contains($old)) {
  $h = $h.Replace($old, $new)
  [IO.File]::WriteAllText($p, $h, (New-Object Text.UTF8Encoding($false)))
  Write-Output "replaced"
} else {
  Write-Output "pattern not found"
}
