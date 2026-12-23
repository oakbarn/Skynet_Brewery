# Runs start-window-check.ps1 in a console window of its own, like a double-clicked .bat (a GitHub step may have no console of its own)
param([string]$Repo, [string]$Expect = 'own')
$out = Join-Path $env:RUNNER_TEMP ("o-" + [guid]::NewGuid().ToString('N').Substring(0, 8) + '.txt')
$err = "$out.err"
$p = Start-Process pwsh -ArgumentList @('-NoProfile', '-File', (Join-Path $PSScriptRoot 'start-window-check.ps1'), '-Repo', $Repo, '-Expect', $Expect) -Wait -PassThru -RedirectStandardOutput $out -RedirectStandardError $err
Get-Content $out, $err -ErrorAction SilentlyContinue
exit $p.ExitCode
