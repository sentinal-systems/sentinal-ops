# Invoke-DoctrineCheck.ps1 — the engine.
# Reads registry + RULES.json + queue, verifies what it can prove,
# emits status\status.json + DASHBOARD.md. Honest degradation:
# absent evidence = "unverifiable", never "failed" or "passed".
# Usage:  pwsh/powershell -File checks\Invoke-DoctrineCheck.ps1 [-RepoRoot ..]
[CmdletBinding()]
param([string]$RepoRoot)

$ErrorActionPreference = 'Stop'
# param() defaults evaluate in caller scope where $PSScriptRoot is empty —
# resolve the repo root in the body instead (MyInvocation is reliable here).
if (-not $RepoRoot) {
  $scriptDir = $PSScriptRoot
  if (-not $scriptDir) { $scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path }
  if ($scriptDir) { $RepoRoot = Split-Path -Parent $scriptDir }
}
if (-not $RepoRoot) { $RepoRoot = (Get-Location).Path }
$statusDir = Join-Path $RepoRoot 'status'
New-Item -ItemType Directory -Force $statusDir | Out-Null

# ---------- load ----------
$entities = @()
$regFiles = Get-ChildItem (Join-Path $RepoRoot 'registry') -Filter '*.json' |
            Where-Object Name -ne 'SCHEMA.md'
foreach ($f in $regFiles) {
  try { $entities += Get-Content $f.FullName -Raw -Encoding UTF8 | ConvertFrom-Json }
  catch { Write-Warning "REGISTRY PARSE FAIL: $($f.Name): $_" }
}
$rules  = Get-Content (Join-Path $RepoRoot 'doctrine\RULES.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$queue  = Get-Content (Join-Path $RepoRoot 'queue.json') -Raw -Encoding UTF8 | ConvertFrom-Json

$req    = ($rules.rules | Where-Object id -eq 'schema-required').params
$enums  = ($rules.rules | Where-Object id -eq 'enum-valid').params
$ids    = $entities | ForEach-Object id
$findings = [System.Collections.Generic.List[object]]::new()

function Add-Finding([string]$entity, [string]$rule, [string]$level, [string]$msg) {
  $findings.Add([pscustomobject]@{entity=$entity; rule=$rule; level=$level; msg=$msg})
}

# ---------- per-entity checks ----------
foreach ($e in $entities) {
  # fields-required — must exist AND be non-null/non-empty
  foreach ($p in $req) {
    if (-not $e.PSObject.Properties[$p]) { Add-Finding $e.id 'schema-required' 'fail' "missing field '$p'" }
    elseif ($null -eq $e.$p -or $e.$p -eq '') { Add-Finding $e.id 'schema-required' 'fail' "field '$p' is null/empty" }
  }
  # id must be a clean kebab slug
  if ("$($e.id)" -match '\s') { Add-Finding $e.id 'schema-required' 'fail' "id contains whitespace" }
  # enum-valid
  foreach ($k in $enums.PSObject.Properties.Name) {
    $v = $e.$k
    if ($null -ne $v -and $v -notin $enums.$k) { Add-Finding $e.id 'enum-valid' 'fail' "'$k'='$v' not in enum" }
  }
  if ($e.maturity -and ($e.maturity -lt 1 -or $e.maturity -gt 3)) {
    Add-Finding $e.id 'enum-valid' 'fail' "maturity=$($e.maturity) outside 1-3"
  }
  # released => releases[] evidence
  if ($e.state -eq 'released') {
    if (-not $e.releases -or $e.releases.Count -eq 0 -or -not $e.releases[-1].tag) {
      Add-Finding $e.id 'released-has-evidence' 'fail' "state=released but no release with tag"
    }
  }
  # product => repos.dev or local_path or deployments[]
  $hasDeployments = $null -ne $e.deployments -and @($e.deployments | Where-Object { $_ }).Count -gt 0
  if ($e.state -eq 'product' -and -not $e.repos.dev -and -not $e.local_path -and -not $hasDeployments) {
    Add-Finding $e.id 'product-has-home' 'fail' "product with no repo, path, or deployment declared"
  }
  # product/released => §6 class declared (doctrine: ambiguity about class
  # means the product isn't designed yet)
  if ($e.state -in @('product','released') -and -not $e.class) {
    Add-Finding $e.id 'product-class-declared' 'fail' "state=$($e.state) with no class — declare engine|surface|contract|module|consumer"
  }
  # private-rd => public:false
  if ($e.lane -eq 'private-rd' -and $e.public -ne $false) {
    Add-Finding $e.id 'private-rd-never-public' 'fail' "private-rd without public:false"
  }
  # deployments[] shape — kind+ref required, kind enum, NO raw IPs
  # (mirrored/public registry must not expose server addresses)
  $depKinds = @('vps-service','static-site','domain','app-store','remote-repo')
  foreach ($d in @($e.deployments | Where-Object { $_ })) {
    if (-not $d.kind -or -not $d.ref) {
      Add-Finding $e.id 'deployments-shape' 'fail' "deployment missing kind/ref: $($d | ConvertTo-Json -Compress)"
    } else {
      if ($d.kind -notin $depKinds) { Add-Finding $e.id 'deployments-shape' 'fail' "deployment kind '$($d.kind)' not in enum" }
      $blob = "$($d.ref) $($d.evidence)"
      if ($blob -match '\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b') {
        Add-Finding $e.id 'deployments-shape' 'fail' "deployment exposes raw IP — use hostname: $($d.ref)"
      }
    }
  }
  # deps_external[] shape + degrade rule — third-party consumption is
  # declared honestly; required:true only survives on commercial rails
  # (billing/payments). Everything else must degrade without the dep.
  foreach ($dep in @($e.deps_external | Where-Object { $_ })) {
    if (-not $dep.name -or $null -eq $dep.required -or -not $dep.degrades) {
      Add-Finding $e.id 'deps-shape' 'fail' "deps_external entry missing name/required/degrades: $($dep | ConvertTo-Json -Compress)"
    }
    if ($dep.required -eq $true -and $dep.rail -ne 'commercial') {
      Add-Finding $e.id 'external-deps-degrade' 'fail' "required third-party dep '$($dep.name)' — core must degrade or mark rail:commercial"
    }
  }
  # declared paths exist
  if ($e.local_path) {
    if (Test-Path $e.local_path) {
      # git cleanliness if it is a repo
      if (Test-Path (Join-Path $e.local_path '.git')) {
        Push-Location $e.local_path
        try {
          $dirty = git status --porcelain 2>$null
          if ($LASTEXITCODE -eq 0 -and $dirty) {
            Add-Finding $e.id 'local-path-exists' 'note' "working tree dirty ($($dirty.Count) change(s))"
          }
        } finally { Pop-Location }
      }
    } else {
      Add-Finding $e.id 'local-path-exists' 'unverifiable' "local_path not found: $($e.local_path)"
    }
  }
  foreach ($a in @($e.artifacts)) {
    if ($a.path -and -not (Test-Path $a.path)) {
      Add-Finding $e.id 'artifact-exists' 'unverifiable' "artifact missing: $($a.path)"
    }
  }
  # endpoints must be localhost
  foreach ($ep in @($e.claims.endpoints)) {
    if ($ep -and $ep -notmatch '^localhost|^127\.0\.0\.1') {
      Add-Finding $e.id 'endpoint-allowlist' 'fail' "non-local endpoint claimed: $ep"
    }
  }
  # public repo reachability + release tag (best-effort; offline = unverifiable)
  if ($e.repos.public -and $e.releases -and $e.releases[-1].tag) {
    # owner-qualified names (org/repo) resolve verbatim; bare names default to the personal account
    $repoPath = if ($e.repos.public -match '/') { $e.repos.public } else { "harrythebear18-lab/$($e.repos.public)" }
    $url = "https://github.com/$repoPath.git"
    $refs = git ls-remote --tags $url $e.releases[-1].tag 2>$null
    if ($LASTEXITCODE -ne 0) {
      Add-Finding $e.id 'release-tag-exists' 'unverifiable' "public repo unreachable: $url"
    } elseif (-not $refs) {
      Add-Finding $e.id 'release-tag-exists' 'fail' "tag $($e.releases[-1].tag) not found on $url"
    }
  }
}

# ---------- registry-level ----------
$dupes = $ids | Group-Object | Where-Object Count -gt 1
foreach ($d in $dupes) { Add-Finding $d.Name 'unique-ids' 'fail' "duplicate entity id" }

foreach ($q in $queue.queue) {
  if ($q.entity -notin $ids) {
    Add-Finding $q.entity 'queue-refs-valid' 'fail' "queue entry references unknown entity"
  }
}

# ---------- queue staleness ----------
# queued_utc stamps when work entered the board; last_action_utc when it last
# moved. Open items that never move surface as findings every check run —
# repeated surfacing IS the alert. null queued_utc = unknown age, reported once.
$now = Get-Date
$unstamped = @()
foreach ($q in ($queue.queue | Where-Object state -eq 'open')) {
  if (-not $q.queued_utc) { $unstamped += $q.entity; continue }
  $ageDays = [math]::Round(($now - [datetime]$q.queued_utc).TotalDays, 1)
  if ($ageDays -gt 45) {
    Add-Finding $q.entity 'queue-stale' 'note' "open $ageDays days — no action recorded; consider actioning, re-ranking, or archiving"
  } elseif ($ageDays -gt 14) {
    Add-Finding $q.entity 'queue-stale' 'note' "open $ageDays days — aging on the board"
  }
}
if ($unstamped.Count -gt 0) {
  Add-Finding 'queue' 'queue-unstamped' 'note' "$($unstamped.Count) open items lack queued_utc (unknown age): $($unstamped -join ', ')"
}

# ---------- journal schema (shared cognition layer) ----------
# journal/SCHEMA.md is the contract; this is its enforcement. Malformed
# lines break copilot ingest idempotency — fail loud, fix cheap.
$journalDir = Join-Path $RepoRoot 'journal'
if (Test-Path $journalDir) {
  $jAuthors = @('harry','devin','copilot')
  $jKinds   = @('handoff','decision','note','event')
  $seenIds  = @{}
  $jFiles = Get-ChildItem $journalDir -Filter '*.jsonl'
  foreach ($jf in $jFiles) {
    $ln = 0
    foreach ($line in (Get-Content $jf.FullName -Encoding UTF8)) {
      $ln++
      $t = $line.Trim()
      if (-not $t) { continue }
      try { $e = $t | ConvertFrom-Json } catch {
        Add-Finding 'journal' 'journal-schema' 'fail' "$($jf.Name):$ln malformed JSON"; continue
      }
      foreach ($f in @('id','ts','author','kind','summary')) {
        if (-not $e.PSObject.Properties[$f] -or $null -eq $e.$f -or "$($e.$f)" -eq '') {
          Add-Finding 'journal' 'journal-schema' 'fail' "$($jf.Name):$ln missing '$f'"
        }
      }
      if ($e.author -and $e.author -notin $jAuthors) {
        Add-Finding 'journal' 'journal-schema' 'fail' "$($jf.Name):$ln author '$($e.author)' not in harry|devin|copilot"
      }
      if ($e.kind -and $e.kind -notin $jKinds) {
        Add-Finding 'journal' 'journal-schema' 'fail' "$($jf.Name):$ln kind '$($e.kind)' not in handoff|decision|note|event"
      }
      if ($e.id -and "$($e.id)" -notmatch '^\d{8}T\d{6}Z-(harry|devin|copilot)-[0-9a-f]{4}$') {
        Add-Finding 'journal' 'journal-schema' 'fail' "$($jf.Name):$ln id '$($e.id)' violates <ts>-<author>-<nonce> format"
      }
      if ($e.id -and $seenIds.ContainsKey($e.id)) {
        Add-Finding 'journal' 'journal-schema' 'fail' "$($jf.Name):$ln duplicate id $($e.id)"
      }
      if ($e.id) { $seenIds[$e.id] = $true }
    }
  }
}

# ---------- estate-reconcile: physical truth vs registry claims ----------
# the alignment sensor runs as part of doctrine-check or it will be forgotten
# (wired-by-default doctrine). its exit code is 1 when findings exist - that
# is normal output, not failure. findings ingest as 'note' level: they are
# for operator adjudication, never auto-corrected.
$reconcileTool = Join-Path $RepoRoot 'tools\estate-reconcile.mjs'
if (Test-Path $reconcileTool) {
  $nodeExe = Get-Command node -ErrorAction SilentlyContinue
  if ($nodeExe) {
    try {
      & node $reconcileTool 2>$null | Out-Null
      $reportPath = Join-Path $RepoRoot ('registry\audit\reconcile-' + (Get-Date).ToUniversalTime().ToString('yyyy-MM-dd') + '.jsonl')
      if (Test-Path $reportPath) {
        foreach ($line in (Get-Content $reportPath -Encoding UTF8)) {
          if (-not $line.Trim()) { continue }
          try {
            $rf = $line | ConvertFrom-Json
            Add-Finding $rf.subject 'estate-reconcile' 'note' "$($rf.kind): $($rf.detail)"
          } catch { }
        }
      }
    } catch { Write-Warning "estate-reconcile invoke failed: $_" }
  }
}

# ---------- status ----------
$now = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
$fails = @($findings | Where-Object level -eq 'fail')
$notes = @($findings | Where-Object level -eq 'note')
$unver = @($findings | Where-Object level -eq 'unverifiable')

$status = [ordered]@{
  generated_utc = $now
  entities      = $entities.Count
  queue_open    = @($queue.queue | Where-Object state -eq 'open').Count
  violations    = $fails.Count
  notes         = $notes.Count
  unverifiable  = $unver.Count
  findings      = $findings
}
$status | ConvertTo-Json -Depth 6 | Set-Content (Join-Path $statusDir 'status.json') -Encoding UTF8

# ---------- dashboard ----------
$lanes = @('product','pipeline','infra','private-rd','archived')
$sb = [System.Text.StringBuilder]::new()
[void]$sb.AppendLine("# SENTINAL SYSTEMS UK — Ops Dashboard")
[void]$sb.AppendLine("")
[void]$sb.AppendLine("_generated: $now · $($entities.Count) entities · $($fails.Count) violations · $($unver.Count) unverifiable_")
[void]$sb.AppendLine("")

foreach ($lane in $lanes) {
  $rows = $entities | Where-Object lane -eq $lane | Sort-Object priority, state
  if (-not $rows) { continue }
  [void]$sb.AppendLine("## $($lane.ToUpper())")
  [void]$sb.AppendLine("")
  [void]$sb.AppendLine("| Entity | State | Maturity | Ver | Next gate | Doctrine |")
  [void]$sb.AppendLine("|---|---|---|---|---|---|")
  foreach ($e in $rows) {
    $ef = @($fails | Where-Object entity -eq $e.id)
    $eu = @($unver | Where-Object entity -eq $e.id)
    $flag = if ($ef) { "FAIL ($($ef.Count))" } elseif ($eu) { "unverifiable" } else { "ok" }
    $ver  = if ($e.version) { $e.version } else { "—" }
    $gate = $e.next_gate
    if ($gate.Length -gt 80) { $gate = $gate.Substring(0,77) + "..." }
    [void]$sb.AppendLine("| $($e.name) | $($e.state) | $('★' * $e.maturity) | $ver | $gate | $flag |")
  }
  [void]$sb.AppendLine("")
}

[void]$sb.AppendLine("## QUEUE")
[void]$sb.AppendLine("")
foreach ($q in ($queue.queue | Sort-Object rank)) {
  [void]$sb.AppendLine("$($q.rank). **$($q.entity)** — $($q.item) _[$($q.state)]_")
}
[void]$sb.AppendLine("")

if ($findings.Count) {
  [void]$sb.AppendLine("## FINDINGS")
  [void]$sb.AppendLine("")
  foreach ($f in $findings) {
    [void]$sb.AppendLine("- **$($f.level.ToUpper())** ``$($f.entity)`` [$($f.rule)]: $($f.msg)")
  }
  [void]$sb.AppendLine("")
}

$ledgerTail = Get-ChildItem (Join-Path $RepoRoot 'ledger') -Filter '*.md' |
  Where-Object Name -ne 'README.md' | Sort-Object Name -Descending | Select-Object -First 3
if ($ledgerTail) {
  [void]$sb.AppendLine("## LEDGER (latest)")
  [void]$sb.AppendLine("")
  foreach ($l in $ledgerTail) { [void]$sb.AppendLine("- [$($l.BaseName)](ledger/$($l.Name))") }
}

$sb.ToString() | Set-Content (Join-Path $RepoRoot 'DASHBOARD.md') -Encoding UTF8

Write-Host "doctrine-check: $($entities.Count) entities | $($fails.Count) FAIL | $($unver.Count) unverifiable | $($notes.Count) notes"
Write-Host "  -> status\status.json + DASHBOARD.md"
if ($fails.Count -gt 0) { exit 1 }
# explicit clean exit — a stray $LASTEXITCODE from git/network calls
# must not leak out as a false failure to cron/monitor processes
exit 0
