# ops-sync.ps1 — one command: rescan Atlas, rebuild the ops-web bundle,
# commit any ops changes, push. The VPS pulls the repo on its own cron
# and serves web/dist-ops-web/ — so push = published.
#
#   pwsh tools/ops-sync.ps1            # scan + publish + commit + push
#   pwsh tools/ops-sync.ps1 -NoScan    # skip atlas rescan (ops-only edits)
#   pwsh tools/ops-sync.ps1 -NoPush    # leave the commit local
param([switch]$NoScan, [switch]$NoPush)
$ErrorActionPreference = 'Stop'
$ops = Split-Path $PSScriptRoot -Parent
$atlas = Join-Path $ops '..\sentinal-ops-atlas'

if (-not $NoScan) {
  Write-Host '== atlas rescan =='
  & powershell -NoProfile -ExecutionPolicy Bypass `
    -File (Join-Path $atlas 'checks\Invoke-AtlasScan.ps1') | Select-Object -Last 3
}
# atlas commit+push runs even with -NoScan: "commit the last scan" is a
# first-class action — scan output sits dirty until this publishes it
Push-Location $atlas
git add -A | Out-Null
git diff --cached --quiet; if ($LASTEXITCODE -ne 0) {
  git commit -m 'Atlas rescan' | Out-Null; Write-Host 'atlas committed'
} else { Write-Host 'atlas unchanged' }
if (-not $NoPush) { git push | Out-Null }
Pop-Location

Write-Host '== publish dist-ops-web =='
node (Join-Path $ops 'web\publish.mjs')

Push-Location $ops
git add -A | Out-Null
git diff --cached --quiet; if ($LASTEXITCODE -ne 0) {
  git commit -m 'ops sync: scan + publish bundle refresh' | Out-Null
  Write-Host 'ops committed'
} else { Write-Host 'ops unchanged' }
if (-not $NoPush) { git push; Write-Host 'pushed — VPS picks it up on next cron tick' }
Pop-Location
