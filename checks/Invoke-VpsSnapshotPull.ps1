# Invoke-VpsSnapshotPull.ps1 - Sentinal estate 3-2-1 backup pull.
#
# Pulls the monthly VPS snapshot (created by /root/vps-snapshot.sh via
# vps-snapshot.timer on the 1st at 04:17 UTC) down to local media:
#   copy 1: C:\Users\htsou\vps-backups\snapshot-YYYY-MM\   (system drive - always)
#   copy 2: F:\sentinal-backups\snapshot-YYYY-MM\          (USB thumb drive, when attached)
#   copy 3: <any other removable drive>:\sentinal-backups\ (extra USB, when attached)
#
# Scheduled monthly via Task Scheduler (see Register-VpsSnapshotTask.ps1).
# Usage:  .\Invoke-VpsSnapshotPull.ps1 [-Stamp yyyy-MM] [-WhatIfPull]

param(
  [string]$Stamp = (Get-Date -Format 'yyyy-MM'),
  [string]$Vps = 'root@217.160.156.197',
  [switch]$WhatIfPull
)

$ErrorActionPreference = 'Stop'
$remoteDir = "/root/vps-snapshots"
$remoteTar = "$remoteDir/snapshot-$Stamp.tar.gz"
$remoteMan = "$remoteDir/snapshot-$Stamp.MANIFEST.txt"
$localRoot = "C:\Users\htsou\vps-backups\snapshot-$Stamp"
$logFile  = "C:\Users\htsou\vps-backups\pull-$Stamp.log"

function Write-Log([string]$msg) {
  $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $msg"
  Write-Host $line
  Add-Content -Path $logFile -Value $line -ErrorAction SilentlyContinue
}

New-Item -ItemType Directory -Force -Path $localRoot | Out-Null
New-Item -ItemType Directory -Force -Path (Split-Path $logFile) | Out-Null

# --- 1. verify remote snapshot exists -------------------------------------
$remoteSize = ssh $Vps "stat -c %s '$remoteTar' 2>/dev/null || echo MISSING"
if ($remoteSize -eq 'MISSING' -or [string]::IsNullOrWhiteSpace($remoteSize)) {
  Write-Log "FAIL: $remoteTar not found on VPS - has the monthly timer run yet?"
  exit 2
}
Write-Log "remote snapshot-$Stamp.tar.gz = $remoteSize bytes"

# --- 2. pull to system drive ----------------------------------------------
$destTar = Join-Path $localRoot "snapshot-$Stamp.tar.gz"
$destMan = Join-Path $localRoot "snapshot-$Stamp.MANIFEST.txt"

if ($WhatIfPull) { Write-Log "WhatIf: would scp $remoteTar -> $destTar"; exit 0 }

scp "${Vps}:$remoteTar" $destTar
scp "${Vps}:$remoteMan" $destMan

$localSize = (Get-Item $destTar).Length
if ($localSize -ne [int64]$remoteSize) {
  Write-Log "FAIL: size mismatch local=$localSize remote=$remoteSize"
  exit 3
}
$gb = [math]::Round($localSize / 1GB, 2)
Write-Log "pulled OK -> $destTar ($gb GB)"

# --- 3. replicate to removable media (USB thumb drive etc, when present) ---
$removable = @()
if (Test-Path 'F:\') { $removable += 'F:\' }
$removable += Get-CimInstance Win32_LogicalDisk -Filter "DriveType=2" -ErrorAction SilentlyContinue |
  Select-Object -ExpandProperty DeviceID
$targets = @()
foreach ($d in ($removable | Select-Object -Unique)) {
  $targets += "$d\sentinal-backups"
}

foreach ($t in $targets) {
  $dest = Join-Path $t "snapshot-$Stamp"
  try {
    New-Item -ItemType Directory -Force -Path $dest | Out-Null
    Copy-Item $destTar, $destMan $dest -Force
    $check = (Get-Item (Join-Path $dest "snapshot-$Stamp.tar.gz")).Length
    if ($check -eq $localSize) { Write-Log "replicated OK -> $dest" }
    else { Write-Log "WARN: replica size mismatch at $dest" }
  } catch {
    Write-Log "WARN: replica to $dest failed: $_"
  }
}
Write-Log "done"
