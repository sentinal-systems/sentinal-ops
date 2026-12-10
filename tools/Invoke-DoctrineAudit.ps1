#Requires -Version 5.1
<#
.SYNOPSIS
  Invoke-DoctrineAudit - retroactive doctrine-debt sweep.
  Reads doctrine/behavioral-rules.json, scans target implementations with
  heuristic pattern evidence, writes status/doctrine-audit.json and prints
  a findings table. Heuristic honestly labelled: 'compliant' means evidence
  patterns found, not human-verified semantics. Absent target = unverifiable.
#>
param([switch]$Quiet)

$ErrorActionPreference = 'SilentlyContinue'
$root = Split-Path $PSScriptRoot -Parent
$rulesDoc = Get-Content "$root\doctrine\behavioral-rules.json" -Raw | ConvertFrom-Json

$findings = @()
foreach ($rule in $rulesDoc.rules) {
  foreach ($t in $rule.targets) {
    $base = $rulesDoc.roots.($t.root)
    $path = Join-Path $base ($t.glob -replace '/', '\')
    if (-not (Test-Path $path)) {
      $findings += [pscustomobject]@{
        rule = $rule.id; impl = $t.impl; verdict = 'unverifiable'
        detail = "target absent: $($t.glob)"; groups_met = 0; groups_total = $rule.check_groups.Count
      }
      continue
    }
    $src = Get-Content $path -Raw -ErrorAction SilentlyContinue
    if (-not $src) {
      $findings += [pscustomobject]@{ rule = $rule.id; impl = $t.impl; verdict = 'unverifiable'; detail = 'unreadable'; groups_met = 0; groups_total = $rule.check_groups.Count }
      continue
    }
    $met = 0; $missingGroups = @()
    foreach ($g in $rule.check_groups) {
      $hit = $false
      foreach ($pat in $g.any_of) { if ($src -match $pat) { $hit = $true; break } }
      if ($hit) { $met++ } else { $missingGroups += $g.name }
    }
    $verdict = if ($met -eq $rule.check_groups.Count) { 'compliant' }
               elseif ($met -eq 0) { 'debt' }
               else { 'partial' }
    $findings += [pscustomobject]@{
      rule = $rule.id; impl = $t.impl; verdict = $verdict
      detail = if ($missingGroups) { "missing evidence: $($missingGroups -join ', ')" } else { 'all check groups matched' }
      groups_met = $met; groups_total = $rule.check_groups.Count
    }
  }
}

$stamp = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
$out = [ordered]@{
  generated_at = $stamp
  method       = 'heuristic grep evidence - human verification required for semantics'
  findings     = $findings
  summary      = [ordered]@{
    compliant    = @($findings | Where-Object verdict -eq 'compliant').Count
    partial      = @($findings | Where-Object verdict -eq 'partial').Count
    debt         = @($findings | Where-Object verdict -eq 'debt').Count
    unverifiable = @($findings | Where-Object verdict -eq 'unverifiable').Count
  }
}
$statusDir = Join-Path $root 'status'
if (-not (Test-Path $statusDir)) { New-Item -ItemType Directory -Path $statusDir | Out-Null }
$out | ConvertTo-Json -Depth 6 | Set-Content (Join-Path $statusDir 'doctrine-audit.json') -Encoding UTF8

if (-not $Quiet) {
  Write-Host ""
  Write-Host "DOCTRINE AUDIT - heuristic evidence only"
  foreach ($f in $findings) {
    $mark = switch ($f.verdict) { 'compliant' { '[ok]  ' } 'partial' { '[part]' } 'debt' { '[DEBT]' } default { '[?]   ' } }
    Write-Host ("{0} {1,-8} {2,-38} {3}" -f $mark, $f.verdict, $f.impl, $f.detail)
  }
  Write-Host ""
  Write-Host ("summary: {0} compliant, {1} partial, {2} debt, {3} unverifiable -> status/doctrine-audit.json" -f $out.summary.compliant, $out.summary.partial, $out.summary.debt, $out.summary.unverifiable)
}
