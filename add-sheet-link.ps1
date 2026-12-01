$p = "C:\Users\qxuis\NasralStatsSite\index.html"
$h = [IO.File]::ReadAllText($p, [Text.Encoding]::UTF8)

$url = 'https://docs.google.com/spreadsheets/d/1PkFp20_mqQ2_bf9w5qaOl07idDA2fJUuZpq6kYdEblQ/edit?usp=sharing'
$label = [char]0x442 + [char]0x430 + [char]0x431 + [char]0x43B + [char]0x438 + [char]0x446 + [char]0x44B + ' ' + [char]0x434 + [char]0x43E + [char]0x43D + [char]0x430 + [char]0x442 + [char]0x43E + [char]0x432

$old = $label + ','
$new = '<a class="sheet-link" href="' + $url + '" target="_blank" rel="noopener">' + $label + '</a>,'

if ($h.Contains($old)) {
  $h = $h.Replace($old, $new)
  [IO.File]::WriteAllText($p, $h, (New-Object Text.UTF8Encoding($false)))
  Write-Output "replaced"
} else {
  Write-Output "pattern not found"
}
