# Invoke-ScanFleet.ps1 - ordered full scan cycle across the trinity.
# Canon ordering (2026-12-25): writes settle first, then ops, then atlas,
# then copilot, then proactive. Any scan fired out of order measures churn
# and manufactures noise-verdicts.
#
#   1. OPS      doctrine-check - registry truth, git states, status.json
#   2. ATLAS    physical census - byte-level scan of the whole estate
#   3. COPILOT  reindex - LAST of the scanners; its drift verdicts compare
#               index-vs-atlas, so atlas must be final first. the POST
#               returns only when the reindex completes (synchronous gate)
#   4. PROACTIVE - findings ingest after everything settled
#
# Run manually after write-heavy sessions, or on a schedule once cadence
# is decided. Operator verdict pending on scheduling - manual for now.

param(
  [string]$OpsRepo = "C:\Users\htsou\CascadeProjects\sentinal-ops",
  [string]$AtlasRepo = "C:\Users\htsou\CascadeProjects\sentinal-ops-atlas",
  [string]$CopilotBase = "http://127.0.0.1:8890",
  [switch]$SkipAtlas,
  [switch]$SkipReindex
)

$ErrorActionPreference = "Continue"
$sw = [System.Diagnostics.Stopwatch]::StartNew()
$log = @()
function Step($msg) {
  $line = "[scanfleet $($sw.Elapsed.ToString('mm\:ss'))] $msg"
  Write-Host $line
  $script:log += $line
}

Step "fleet start - ordering: ops -> atlas -> copilot -> proactive"

# --- 1. OPS: doctrine check ---
Step "ops: Invoke-DoctrineCheck"
try {
  & powershell -NoProfile -File "$OpsRepo\checks\Invoke-DoctrineCheck.ps1" 2>&1 |
    ForEach-Object { if ($_ -match 'FAIL|violation|entities') { Step "  ops: $_" } }
  Step "ops: doctrine check complete"
} catch {
  Step "ops: ERROR - $($_.Exception.Message)"
}

# --- 2. ATLAS: physical census ---
if ($SkipAtlas) {
  Step "atlas: SKIPPED by param"
} else {
  Step "atlas: Invoke-AtlasScan (minutes of runtime expected)"
  try {
    # stream everything - NEVER buffer a long scans output (Select-Object -Last
    # destroyed all evidence when run one died silently). progress lines get
    # sampled to keep the log readable; every other line flows through live.
    $progCount = 0
    & powershell -NoProfile -File "$AtlasRepo\checks\Invoke-AtlasScan.ps1" 2>&1 |
      ForEach-Object {
        $line = "$_"
        if ($line -match '^PROGRESS') {
          $progCount++
          if (($progCount % 25) -eq 0) { Step "  atlas: $line" }
        } else {
          Step "  atlas: $line"
        }
      }
    Step "atlas: census complete"
  } catch {
    Step "atlas: ERROR - $($_.Exception.Message)"
  }
}

# --- 3. COPILOT: reindex (synchronous - response arrives on completion) ---
if ($SkipReindex) {
  Step "copilot: SKIPPED by param"
} else {
  Step "copilot: POST /estate/reindex (awaiting completion)"
  try {
    $health = Invoke-RestMethod -Uri "$CopilotBase/health" -TimeoutSec 5 -ErrorAction Stop
    $resp = Invoke-RestMethod -Uri "$CopilotBase/estate/reindex" -Method Post -TimeoutSec 1800 -ErrorAction Stop
    if ($resp.ok) {
      $s = $resp.stats
      Step "copilot: reindex complete - scanned $($s.scanned), added $($s.added), updated $($s.updated), removed $($s.removed), $($s.duration_ms)ms"
    } else {
      Step "copilot: reindex returned not-ok - $($resp | ConvertTo-Json -Compress -Depth 2)"
    }
  } catch {
    Step "copilot: ERROR - $($_.Exception.Message) (daemon down? start: node src/server.ts in sentinal-copilot)"
  }
}

# --- 4. PROACTIVE: ingest after settled truth ---
Step "proactive: POST /ops/proactive/run"
try {
  $p = Invoke-RestMethod -Uri "$CopilotBase/ops/proactive/run" -Method Post -TimeoutSec 300 -ErrorAction Stop
  Step "proactive: pass complete"
} catch {
  Step "proactive: ERROR - $($_.Exception.Message)"
}

Step "fleet done in $($sw.Elapsed.ToString('mm\:ss'))"

# persist the run log - scan ordering deserves an audit trail
$logDir = "$OpsRepo\status"
if (-not (Test-Path $logDir)) { New-Item -ItemType Directory -Path $logDir -Force | Out-Null }
$logFile = "$logDir\scanfleet-last.log"
$script:log | Set-Content -Path $logFile -Encoding utf8
Step "log at $logFile"
