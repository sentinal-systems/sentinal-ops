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
  [switch]$WhatIfPull,
  [switch]$ReplicaOnly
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

if ($ReplicaOnly) {
  $destTar = Join-Path $localRoot "snapshot-$Stamp.tar.gz"
  $destMan = Join-Path $localRoot "snapshot-$Stamp.MANIFEST.txt"
  if (-not (Test-Path $destTar)) { Write-Log "FAIL: $destTar missing - run without -ReplicaOnly first"; exit 4 }
  $localSize = (Get-Item $destTar).Length
  Write-Log "replica-only mode: local copy $localSize bytes"
} else {
  # --- 1. verify remote snapshot exists -----------------------------------
  $remoteSize = ssh $Vps "stat -c %s '$remoteTar' 2>/dev/null || echo MISSING"
  if ($remoteSize -eq 'MISSING' -or [string]::IsNullOrWhiteSpace($remoteSize)) {
    Write-Log "FAIL: $remoteTar not found on VPS - has the monthly timer run yet?"
    exit 2
  }
  Write-Log "remote snapshot-$Stamp.tar.gz = $remoteSize bytes"

  # --- 2. pull to system drive --------------------------------------------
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
}

# --- 3. replicate to removable media (USB thumb drive etc, when present) ---
$removable = @()
if (Test-Path 'F:\') { $removable += 'F:' }
$removable += Get-CimInstance Win32_LogicalDisk -Filter "DriveType=2" -ErrorAction SilentlyContinue |
  Select-Object -ExpandProperty DeviceID
$targets = @()
foreach ($d in ($removable | ForEach-Object { $_.TrimEnd('\') } | Select-Object -Unique)) {
  $targets += "$d\sentinal-backups"
}

function Copy-ToTarget([string]$src, [string]$destDir) {
  # FAT32 targets cannot hold files >4GB - split into 3900MB parts there.
  $fs = (Get-Volume -DriveLetter $destDir.Substring(0,1) -ErrorAction SilentlyContinue).FileSystem
  if ($fs -eq 'FAT32' -and (Get-Item $src).Length -gt 4000MB) {
    $partSize = 3900MB
    $total = (Get-Item $src).Length
    $in = [System.IO.File]::OpenRead($src)
    try {
      $idx = 0
      while ($in.Position -lt $total) {
        $name = "{0}.part{1:D2}" -f (Split-Path $src -Leaf), $idx
        $outPath = Join-Path $destDir $name
        $out = [System.IO.File]::Create($outPath)
        try {
          $remaining = [Math]::Min($partSize, $total - $in.Position)
          $buf = New-Object byte[] (4MB)
          $left = $remaining
          while ($left -gt 0) {
            $take = [Math]::Min([long]$buf.Length, $left)
            $n = $in.Read($buf, 0, [int]$take)
            if ($n -le 0) { break }
            $out.Write($buf, 0, $n)
            $left -= $n
          }
        } finally { $out.Close() }
        $idx++
      }
    } finally { $in.Close() }
    $guide = "Reassemble: copy /b snapshot-$Stamp.tar.gz.part* snapshot-$Stamp.tar.gz"
    Set-Content -Path (Join-Path $destDir 'RESTORE.txt') -Value $guide
    return "split into $idx FAT32 parts"
  }
  Copy-Item $src $destDir -Force
  return 'copied'
}

foreach ($t in $targets) {
  $dest = Join-Path $t "snapshot-$Stamp"
  try {
    New-Item -ItemType Directory -Force -Path $dest | Out-Null
    $r1 = Copy-ToTarget $destTar $dest
    Copy-Item $destMan $dest -Force
    $check = 0L
    Get-ChildItem $dest -File | Where-Object { $_.Name -like 'snapshot-*.tar.gz*' } |
      ForEach-Object { $check += $_.Length }
    if ($check -eq $localSize) { Write-Log "replicated OK ($r1) -> $dest" }
    else { Write-Log "WARN: replica size mismatch at $dest (got $check want $localSize)" }
  } catch {
    Write-Log "WARN: replica to $dest failed: $_"
  }
}
Write-Log "done"
