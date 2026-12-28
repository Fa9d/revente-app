Set-Location C:\Dev\revente-app
$date = Get-Date -Format "yyyy-MM-dd_HH-mm"
$out = "rapports\veille-$date.txt"
"VEILLE $date" | Out-File $out -Encoding UTF8
"`n== Tests ==" | Out-File $out -Append -Encoding UTF8
npm test 2>&1 | Out-File $out -Append -Encoding UTF8
"`n== Nettoyage photos (apercu, aucune suppression) ==" | Out-File $out -Append -Encoding UTF8
npm run nettoyer 2>&1 | Out-File $out -Append -Encoding UTF8
"`n== Git ==" | Out-File $out -Append -Encoding UTF8
git status --short 2>&1 | Out-File $out -Append -Encoding UTF8
git log --oneline -5 2>&1 | Out-File $out -Append -Encoding UTF8
"`nTERMINE $(Get-Date -Format 'yyyy-MM-dd HH:mm')" | Out-File $out -Append -Encoding UTF8
