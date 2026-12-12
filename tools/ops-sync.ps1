# ops-sync.ps1 - one command: rescan Atlas, rebuild the ops-web bundle,
# commit any ops changes, push. The VPS pulls the repo on its own cron
# and serves web/dist-ops-web/ - so push = published.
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
# first-class action - scan output sits dirty until this publishes it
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
# two-writer discipline: the VPS cron also commits to this repo. Always
# integrate ITS tip before pushing or we get non-fast-forward rejections.
# git writes progress to stderr; under EAP=Stop that surfaces as
# NativeCommandError — swallow it via cmd so fetch never kills the sync.
cmd /c "git fetch vps 2>nul"
git diff --cached --quiet; if ($LASTEXITCODE -ne 0) {
  git commit -m 'ops sync: scan + publish bundle refresh' | Out-Null
  Write-Host 'ops committed'
} else { Write-Host 'ops unchanged' }
if (-not $NoPush) {
  $vpsAhead = git rev-list --count HEAD..vps/main 2>$null
  if ($vpsAhead -and [int]$vpsAhead -gt 0) {
    Write-Host "vps remote ahead by $vpsAhead - rebasing onto it"
    git rebase vps/main | Out-Null
    if ($LASTEXITCODE -ne 0) {
      Write-Host 'REBASE CONFLICT - resolve manually, then: git rebase --continue; git push vps main; git push origin main'
      Pop-Location; exit 1
    }
  }
  git push vps main; git push origin main
  Write-Host 'pushed - VPS picks it up on next cron tick'
}
Pop-Location
