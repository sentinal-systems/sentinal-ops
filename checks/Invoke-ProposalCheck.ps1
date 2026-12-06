# Invoke-ProposalCheck.ps1 — the proposal gate.
# Validates proposals\inbox\*.json against SCHEMA; with -Apply the
# operator merges valid ones into registry/queue. Operator supremacy:
# nothing merges without -Apply — ever.
# Usage:  pwsh -File checks\Invoke-ProposalCheck.ps1          # validate only
#         pwsh -File checks\Invoke-ProposalCheck.ps1 -Apply   # merge valid
[CmdletBinding()]
param([string]$RepoRoot, [switch]$Apply)

$ErrorActionPreference = 'Stop'
# param() defaults evaluate in caller scope where $PSScriptRoot is empty —
# resolve the repo root in the body instead (MyInvocation is reliable here).
if (-not $RepoRoot) {
  $scriptDir = $PSScriptRoot
  if (-not $scriptDir) { $scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path }
  if ($scriptDir) { $RepoRoot = Split-Path -Parent $scriptDir }
}
if (-not $RepoRoot) { $RepoRoot = (Get-Location).Path }
$inbox    = Join-Path $RepoRoot 'proposals\inbox'
$merged   = Join-Path $RepoRoot 'proposals\merged'
$rejected = Join-Path $RepoRoot 'proposals\rejected'
New-Item -ItemType Directory -Force $merged,$rejected | Out-Null

# registry load (path -> file map for writing back)
$regFiles = Get-ChildItem (Join-Path $RepoRoot 'registry') -Filter '*.json'
$entities = @{}   # id -> @{ file; index; obj }
foreach ($f in $regFiles) {
  $arr = Get-Content $f.FullName -Raw -Encoding UTF8 | ConvertFrom-Json
  for ($i=0; $i -lt $arr.Count; $i++) { $entities[$arr[$i].id] = @{ file=$f.FullName; index=$i; obj=$arr[$i]; arr=$arr } }
}
$queue = Get-Content (Join-Path $RepoRoot 'queue.json') -Raw -Encoding UTF8 | ConvertFrom-Json

$states = 'spike','r-d','pipeline','product','released','archived'
$lanes  = 'product','pipeline','r-d','infra','private-rd','archived'
$ACTIONS = 'set-state','set-next-gate','set-summary','set-priority','add-entity','add-claim','add-release','queue-reorder','add-note'

function Test-Proposal($p) {
  $errs = [System.Collections.Generic.List[string]]::new()
  if (-not $p.proposer)   { $errs.Add("missing proposer (identity is mandatory and honest)") }
  if (-not $p.date)       { $errs.Add("missing date") }
  if (-not $p.rationale)  { $errs.Add("missing rationale") }
  if (-not $p.actions -or $p.actions.Count -eq 0) { $errs.Add("empty actions") }

  $createsNew = $false
  foreach ($a in $p.actions) {
    if ($a.type -notin $ACTIONS) { $errs.Add("unknown action '$($a.type)' — not in grammar"); continue }
    switch ($a.type) {
      'add-entity' {
        $createsNew = $true
        $n = $a.entity
        foreach ($rq in 'id','name','lane','state','maturity','summary','next_gate') {
          if (-not $n.PSObject.Properties[$rq]) { $errs.Add("add-entity missing '$rq'") }
        }
        if ($n.id -and $entities.ContainsKey($n.id)) { $errs.Add("add-entity: id '$($n.id)' already exists") }
        if ($n.lane -and $n.lane -notin $lanes) { $errs.Add("add-entity: bad lane '$($n.lane)'") }
        if ($n.state -and $n.state -notin $states) { $errs.Add("add-entity: bad state '$($n.state)'") }
        if ($n.lane -eq 'private-rd' -and $n.public -ne $false) { $errs.Add("private-rd entities must carry public:false") }
      }
      'queue-reorder' {
        foreach ($qi in $a.queue) {
          if ($qi.entity -notin $entities.Keys) { $errs.Add("queue-reorder: unknown entity '$($qi.entity)'") }
        }
      }
      default {
        $t = $p.target
        if (-not $t) { $errs.Add("$($a.type): missing target"); break }
        if (-not $entities.ContainsKey($t)) { $errs.Add("$($a.type): unknown target '$t'"); break }
        $ent = $entities[$t].obj
        switch ($a.type) {
          'set-state' {
            if ($a.value -notin $states) { $errs.Add("set-state: '$($a.value)' not a state") }
            if ($a.value -eq 'released' -and -not ($a.evidence.tag -or $ent.releases.Count -gt 0)) {
              $errs.Add("set-state released requires evidence.tag — claims need proof")
            }
            if ($a.value -eq 'archived' -and $p.rationale.Length -lt 20) {
              $errs.Add("archival needs a real rationale (>=20 chars)")
            }
          }
          'set-next-gate' { if (-not $a.value) { $errs.Add("set-next-gate: empty") } }
          'set-summary'   { if (-not $a.value -or $a.value.Length -gt 300) { $errs.Add("set-summary: empty or >300 chars") } }
          'set-priority'  { if ($a.value -lt 0 -or $a.value -gt 3) { $errs.Add("set-priority: 0-3 only") } }
          'add-claim' {
            if (-not $a.key) { $errs.Add("add-claim: missing key") }
            if ($a.key -eq 'endpoints' -and @($a.value) | Where-Object { $_ -notmatch '^localhost|^127\.0\.0\.1' }) {
              $errs.Add("add-claim endpoints must be localhost-only")
            }
          }
          'add-release'   { if (-not $a.release.tag -or -not $a.release.date) { $errs.Add("add-release needs tag+date") } }
          'add-note'      { if (-not $a.value) { $errs.Add("add-note: empty") } }
        }
        # hard rule: private-rd never goes public
        if ($ent.lane -eq 'private-rd' -and $a.type -eq 'add-claim' -and $a.key -eq 'public') {
          $errs.Add("cannot make private-rd public by claim")
        }
      }
    }
  }
  if (-not $createsNew -and -not $p.target) { $errs.Add("missing target") }
  return ,$errs
}

$props = Get-ChildItem $inbox -Filter '*.json' -ErrorAction SilentlyContinue
if (-not $props) { Write-Host "proposal inbox empty — nothing to check"; exit 0 }

$anyFail = $false
foreach ($f in $props) {
  try { $p = Get-Content $f.FullName -Raw -Encoding UTF8 | ConvertFrom-Json }
  catch { Write-Warning "PARSE FAIL $($f.Name): $_"; Move-Item $f.FullName $rejected -Force; $anyFail = $true; continue }

  $errs = Test-Proposal $p
  if ($errs.Count) {
    $anyFail = $true
    Write-Warning "REJECTED $($f.Name):`n  - $($errs -join "`n  - ")"
    Move-Item $f.FullName $rejected -Force
    continue
  }

  if (-not $Apply) { Write-Host "VALID (pending operator merge): $($f.Name)"; continue }

  # ---- merge ----
  foreach ($a in $p.actions) {
    switch ($a.type) {
      'add-entity' {
        $file = Join-Path $RepoRoot 'registry\proposed.json'
        $arr = @()
        if (Test-Path $file) {
          # NOTE: do NOT wrap the pipeline in @() — ConvertFrom-Json emits a
          # JSON array as a single object, so @() nests it (value/Count
          # corruption on re-serialize). Assign the parsed value directly.
          $parsed = Get-Content $file -Raw -Encoding UTF8 | ConvertFrom-Json
          if ($null -ne $parsed) { $arr = @($parsed) }
        }
        $arr += $a.entity
        $arr | ConvertTo-Json -Depth 8 | Set-Content $file -Encoding UTF8
        $entities[$a.entity.id] = @{ file=$file; index=$arr.Count-1; obj=$a.entity; arr=$arr }
      }
      'queue-reorder' { $queue.queue = @($a.queue) }
      default {
        $ent = $entities[$p.target].obj
        switch ($a.type) {
          'set-state'    { $ent.state = $a.value }
          'set-next-gate'{ $ent.next_gate = $a.value }
          'set-summary'  { $ent.summary = $a.value }
          'set-priority' { $ent.priority = $a.value }
          'add-claim'    { if (-not $ent.claims) { $ent | Add-Member claims ([pscustomobject]@{}) }; $ent.claims | Add-Member -Force $a.key $a.value }
          'add-release'  { if (-not $ent.releases) { $ent | Add-Member releases @() }; $ent.releases = @($ent.releases) + $a.release; if ($a.version) { $ent.version = $a.version } }
          'add-note'     { $ent.doctrine_notes = @($ent.doctrine_notes) + $a.value }
        }
        # persist entity file
        $entities[$p.target].arr | ConvertTo-Json -Depth 8 | Set-Content $entities[$p.target].file -Encoding UTF8
      }
    }
  }
  $queue | ConvertTo-Json -Depth 8 | Set-Content (Join-Path $RepoRoot 'queue.json') -Encoding UTF8
  Move-Item $f.FullName $merged -Force
  Write-Host "MERGED: $($f.Name) (proposer: $($p.proposer))"
}
if ($anyFail) { exit 1 }
