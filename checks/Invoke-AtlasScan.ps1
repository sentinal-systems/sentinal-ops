# Invoke-AtlasScan.ps1 - the Atlas engine.
# Walks every registry entity's local_path, measures footprint
# (bytes, files, extension mix, git state, newest mtime), and writes
# atlas\snapshots\<utc>.json + atlas\latest.json. Committed snapshots
# give "change over time" for free via diff.
param([string]$RepoRoot)

$scriptDir = $PSScriptRoot
if (-not $scriptDir) { $scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path }
if (-not $scriptDir) { $scriptDir = Get-Location }
if (-not $RepoRoot)   { $RepoRoot   = Split-Path -Parent $scriptDir }

$regDir = Join-Path $RepoRoot 'registry'
$outDir = Join-Path $RepoRoot 'atlas\snapshots'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

# Load deterministically — statement-level foreach unrolls reliably;
# pipeline unrolling of ConvertFrom-Json output proved unreliable here.
$entities = @()
foreach ($f in (Get-ChildItem $regDir -Filter *.json | Where-Object Name -ne 'SCHEMA.md')) {
  foreach ($e in (Get-Content $f.FullName -Encoding UTF8 -Raw | ConvertFrom-Json)) { $entities += $e }
}
Write-Host "loaded $($entities.Count) entities from $regDir"

$script:Prune = @('.git','node_modules','bin','obj','.vs','dist','out','__pycache__','.next','target')

function Walk-Pruned([string]$path, $acc, [string]$topName) {
  # Manual recursive walk — prunes noise dirs BEFORE descending so
  # node_modules/.git never even get enumerated (the slow path before).
  # Every file's bytes land in $acc.top[$topName] (the first-level dir
  # it sits under, or '(root)' for top-level files) = treemap children.
  foreach ($item in [IO.Directory]::EnumerateFileSystemEntries($path)) {
    try {
      if ([IO.Directory]::Exists($item)) {
        $name = [IO.Path]::GetFileName($item)
        if ($script:Prune -contains $name) { continue }
        $acc.dirs++
        Walk-Pruned $item $acc $(if ($null -eq $topName) { $name } else { $topName })
      } else {
        $fi = [IO.FileInfo]$item
        $acc.bytes += $fi.Length; $acc.files++
        $key = if ($topName) { $topName } else { '(root)' }
        if (-not $acc.top.Contains($key)) { $acc.top[$key] = 0L }
        $acc.top[$key] += $fi.Length
        $ext = if ($fi.Extension) { $fi.Extension.ToLower() } else { '(none)' }
        if (-not $acc.exts.Contains($ext)) { $acc.exts[$ext] = 0L }
        $acc.exts[$ext] += $fi.Length
        if (-not $acc.newest -or $fi.LastWriteTimeUtc -gt $acc.newest) { $acc.newest = $fi.LastWriteTimeUtc }
      }
    } catch {}
  }
}

function Measure-Tree($path) {
  $res = [ordered]@{ bytes = 0L; files = 0; dirs = 0; exts = [ordered]@{}; newest = $null; top = [ordered]@{}; children = @() }
  try { Walk-Pruned $path $res $null } catch {}
  $res.children = @($res.top.GetEnumerator() | Sort-Object Value -Desc | Select-Object -First 12 |
    ForEach-Object { [ordered]@{ name = $_.Key; bytes = [long]$_.Value } })
  $res.Remove('top')
  return $res
}

$rows = [System.Collections.Generic.List[object]]::new()
$skipped = 0; $errs = 0
foreach ($e in $entities) {
  try {
    $lp = "$($e.local_path)"
    if ([string]::IsNullOrEmpty($lp) -or -not (Test-Path $lp)) { $skipped++; continue }
    $m = Measure-Tree $lp
    $git = [ordered]@{ is_repo = $false; dirty = 0; branch = $null }
    if (Test-Path (Join-Path $lp '.git')) {
      $git.is_repo = $true
      $git.branch = (git -C $lp rev-parse --abbrev-ref HEAD 2>$null)
      $git.dirty = (git -C $lp status --porcelain 2>$null | Measure-Object).Count
    }
    $topExt = @($m.exts.GetEnumerator() | Sort-Object Value -Desc | Select-Object -First 6 |
      ForEach-Object { [ordered]@{ ext = $_.Key; bytes = $_.Value } })
    $rows.Add([PSCustomObject][ordered]@{
      id = $e.id; name = $e.name; lane = $e.lane; state = $e.state; parent = $e.parent
      local_path = $lp
      bytes = [long]$m.bytes; files = [int]$m.files; dirs = [int]$m.dirs
      newest_utc = if ($m.newest) { $m.newest.ToString('o') } else { $null }
      top_ext = $topExt
      children = @($m.children)
      git = $git
    }) | Out-Null
  } catch { $errs++; Write-Host "  !! $($e.id): $($_.Exception.Message)" }
}

# contract edges for the interweave graph
$ids = @{}; foreach ($e in $entities) { $ids[$e.id] = $true }
$edges = @()
foreach ($e in $entities) {
  $ins = @(); try { $ins = @($e.contracts_in) } catch {}
  foreach ($c in $ins) {
    # edge: entity consumes contract c — find owner emitting it
    foreach ($o in $entities) {
      $outs = @(); try { $outs = @($o.contracts_out) } catch {}
      if ($o.id -ne $e.id -and $outs -contains $c) {
        $edges += [ordered]@{ from = $o.id; to = $e.id; contract = $c }
      }
    }
  }
}

$totalBytes = ($rows | Measure-Object bytes -Sum).Sum
$snap = [ordered]@{
  generated_utc = (Get-Date).ToUniversalTime().ToString('o')
  entities = $rows.Count; skipped_no_path = $skipped
  total_bytes = [long]$totalBytes; total_files = ($rows | Measure-Object files -Sum).Sum
  excluded = '.git node_modules bin obj .vs dist out'
  rows = $rows; edges = $edges
}

$json = ConvertTo-Json $snap -Depth 8
[IO.File]::WriteAllText((Join-Path $RepoRoot 'atlas\latest.json'), $json, [Text.UTF8Encoding]::new($false))
$stamp = (Get-Date).ToUniversalTime().ToString('yyyyMMdd-HHmmss')
[IO.File]::WriteAllText((Join-Path $outDir "$stamp.json"), $json, [Text.UTF8Encoding]::new($false))

$mb = [math]::Round($totalBytes/1MB,1)
"atlas-scan: $($rows.Count) entities | $mb MB | $($edges.Count) contract edges | skipped: $skipped"
"  -> atlas\latest.json + atlas\snapshots\$stamp.json"
