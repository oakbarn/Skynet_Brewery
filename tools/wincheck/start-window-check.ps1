# The Windows start-window check (PR 965 test run, item 1; .github/workflows/windows-start.yml). Runs lib\startbrain.js the way
# Skynet_Importer.bat does, with a stand-in Importer, and checks on a real Windows:
#   1. the Importer keeps running after the program that started it ends (outside Node's job group, PR 396),
#   2. it does NOT share the console (black window) it was started from, so that window can close,
#   3. it has a console of its own that console signals reach (so Windows can still tell it the computer shuts down, Rule 6.31),
#   4. its log is written.
# -Expect shared: the old way (the log handle passed on), which should share the window: shows the check can see the problem.
param([string]$Repo = (Get-Location).Path, [string]$Expect = 'own')
$ErrorActionPreference = 'Stop'
$root = Join-Path $env:RUNNER_TEMP ("sw-" + [guid]::NewGuid().ToString('N').Substring(0, 8))
New-Item -ItemType Directory -Path $root | Out-Null
Copy-Item (Join-Path $Repo 'tools\wincheck\fake-importer.cjs') (Join-Path $root 'importer.js')
$exe = Join-Path $root 'con.exe'
# PowerShell 7 can't build an .exe (Add-Type), so the .NET Framework compiler that comes with Windows builds it
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
& $csc /nologo /target:exe "/out:$exe" (Join-Path $Repo 'tools\wincheck\console.cs')
if ($LASTEXITCODE -ne 0) { throw 'could not build the console helper' }
$env:SKYNET_WINDOW = 'none'
Push-Location $Repo
& node --no-warnings lib\startbrain.js $root importer
$code = $LASTEXITCODE
Pop-Location
if ($code -ne 0) { throw "startbrain ended with $code" }
Start-Sleep -Seconds 3
$pidFile = Join-Path $root 'pid.txt'
if (-not (Test-Path $pidFile)) { throw 'the Importer did not start' }
$ipid = [int](Get-Content $pidFile)
if (-not (Get-Process -Id $ipid -ErrorAction SilentlyContinue)) { throw "1 FAILED: the Importer ($ipid) ended with the program that started it" }
Write-Host "1 ok: the Importer ($ipid) runs on after startbrain ended"
$mine = & $exe list | ForEach-Object { [int]$_ }
Write-Host "processes on this console: $($mine -join ', ')"
$shared = $mine -contains $ipid
if ($Expect -eq 'shared') {
  if (-not $shared) { throw 'the old way was expected to share the window, but did not: the check cannot see the problem' }
  Write-Host 'old way: the Importer shares the black window (the problem of item 1), as expected'
  Stop-Process -Id $ipid -Force; exit 0
}
if ($shared) { throw "2 FAILED: the Importer shares the console it was started from, so that window can't close" }
Write-Host '2 ok: the Importer is not on the console it was started from'
& $exe break $ipid
$bc = $LASTEXITCODE; Write-Host "break helper ended with $bc"
if ($bc -ne 0) { throw "3 FAILED: could not reach the Importer's own console ($bc)" }
$deadline = (Get-Date).AddSeconds(10)
while (-not (Test-Path (Join-Path $root 'signal.txt')) -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 200 }
if (-not (Test-Path (Join-Path $root 'signal.txt'))) { Stop-Process -Id $ipid -Force; throw '3 FAILED: a console signal did not reach the Importer' }
Write-Host "3 ok: its own console delivers signals ($(Get-Content (Join-Path $root 'signal.txt')))"
$log = Get-Content -Raw (Join-Path $root 'data\importer.log')
if ($log -notmatch 'fake importer \d+ started') { throw "4 FAILED: the log has: $log" }
Write-Host '4 ok: data\importer.log is written'
Write-Host $log
