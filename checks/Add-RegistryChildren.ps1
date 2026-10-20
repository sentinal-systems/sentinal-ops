# One-time seeding pass: every physical project dir becomes a first-class
# child entity with a `parent` pointing at its group entity. Groups stay
# as containers; nothing hides inside a summary string anymore.
param([string]$RepoRoot)

$scriptDir = $PSScriptRoot
if (-not $scriptDir) { $scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path }
if (-not $RepoRoot) { $RepoRoot = Split-Path -Parent $scriptDir }

$regDir = Join-Path $RepoRoot 'registry'
$CP  = 'C:\Users\htsou\CascadeProjects'
$ECP = 'E:\CascadeProjects'
$DHP = 'D:\Home Projects'

function New-Child($id, $name, $path, $parent, $lane, $state, $summary, $extra) {
  $e = [ordered]@{
    id = $id; name = $name; lane = $lane; cluster = $null; parent = $parent
    state = $state; maturity = 1; summary = $summary; local_path = $path
    repos = [ordered]@{ dev = $null; public = $null; sdk = $null }
    contracts_out = @(); contracts_in = @(); claims = [ordered]@{}
    version = $null; releases = @(); priority = 3; artifacts = @()
    next_gate = 'none'; doctrine_notes = @()
  }
  if ($extra) { foreach ($k in $extra.Keys) { $e[$k] = $extra[$k] } }
  return [PSCustomObject]$e
}

$children = @{}

# --- archived predecessors (parent: av-predecessors) ---
$prev = @(
  @('audiovisualizer-c','AudioVisualizer (C:)','{0}\AudioVisualizer' -f $CP,'JUCE-era predecessor, C: tree'),
  @('audiovisualizer-e','AudioVisualizer (E:)','E:\AudioVisualizer','JUCE-era predecessor, E: tree'),
  @('gpu-audio-visualizer','gpu_audio_visualizer','{0}\gpu_audio_visualizer' -f $CP,'GPU prototype predecessor'),
  @('newaudiovisuliser-c','NEWAudioVisuliser (C:)','{0}\NEWAudioVisuliser' -f $CP,'interim rewrite predecessor'),
  @('newaudiovisuliser-e','NEWAudioVisuliser (E:)','{0}\NEWAudioVisuliser' -f $ECP,'interim rewrite, E: copy'),
  @('audiovisualizer-d','audio visulizer (D:)','{0}\audio visulizer' -f $DHP,'predecessor in D:\Home Projects'),
  @('stagesim-decompiled','StageSimDecompiled','{0}\StageSimDecompiled' -f $CP,'decompiled stage-sim reference'),
  @('stagesim-wasapi','StageSimWASAPI','{0}\StageSimWASAPI' -f $CP,'WASAPI stage-sim predecessor')
)
$children['archived'] = @($prev | ForEach-Object { New-Child $_[0] $_[1] $_[2] 'av-predecessors' 'archived' 'archived' $_[3] $null })

# --- windsurf spikes (parent: windsurf-spikes) ---
$spikes = @()
foreach ($d in @('windsurf-project','windsurf-project-2','windsurf-project-3','windsurf-project-4','windsurf-project-5','windsurf-project-6','windsurf-project-7','windsurf-project-8','art-app','garden-companion','hydro-tycoon','MedievalToModern','SettlementBuilder','skull-kid-modern','ai-portal','vegas-sphere-experience','age-estimation-prototype','cornish-coast')) {
  $spikes += New-Child ($d.ToLower() -replace '[^a-z0-9]+','-') $d ("{0}\{1}" -f $CP,$d) 'windsurf-spikes' 'archived' 'archived' "parked spike in $CP" $null
}
foreach ($d in @('windsurf-project','windsurf-project-2','windsurf-project-3','windsurf-project-4','windsurf-project-5','windsurf-project-6')) {
  $spikes += New-Child (($d.ToLower() -replace '[^a-z0-9]+','-') + '-e') "$d (E:)" ("{0}\{1}" -f $ECP,$d) 'windsurf-spikes' 'archived' 'archived' "parked spike in $ECP" $null
}
$spikes += New-Child 'windsurf-project-d' 'windsurf-project (D:)' 'D:\CascadeProjects\windsurf-project' 'windsurf-spikes' 'archived' 'archived' 'parked spike in D:\CascadeProjects' $null
$spikes += New-Child 'nrs-c' 'NrS (C: copy)' ("{0}\NrS" -f $CP) 'windsurf-spikes' 'archived' 'archived' 'stale copy - live tree is E:\CascadeProjects\NrS with remote' $null
$spikes += New-Child '007-first-light' '007 First Light' 'E:\007 First Light' 'windsurf-spikes' 'archived' 'archived' 'E: loose dir - unadjudicated' $null
$spikes += New-Child 'spherevegas' 'SphereVegas' 'E:\SphereVegas' 'windsurf-spikes' 'archived' 'archived' 'E: loose dir - vegas sphere experience' $null
$spikes += New-Child 'gma' 'GMA' 'E:\GMA' 'windsurf-spikes' 'archived' 'archived' 'E: loose dir - unadjudicated' $null
$spikes += New-Child 'e-cascade-dir' 'Cascade (E: root)' 'E:\Cascade' 'windsurf-spikes' 'archived' 'archived' 'E: loose root dir holding gMA2 + homelab_ecosystem + storage-manager (children tracked separately)' $null
$spikes += New-Child 'worldview' 'worldview' ("{0}\worldview" -f $DHP) 'windsurf-spikes' 'archived' 'archived' 'D: unadjudicated' $null
$spikes += New-Child 'mct' 'mct' ("{0}\mct" -f $DHP) 'windsurf-spikes' 'archived' 'archived' 'D: unadjudicated' $null
$spikes += New-Child 'pcview' 'pcview' ("{0}\pcview" -f $DHP) 'windsurf-spikes' 'archived' 'archived' 'D: unadjudicated' $null
$spikes += New-Child 'fileconverter' 'FileConverter' ("{0}\FileConverter" -f $DHP) 'windsurf-spikes' 'archived' 'archived' 'D: unadjudicated - has README' $null
$spikes += New-Child 'myvtol' 'MyVTOL' ("{0}\MyVTOL" -f $DHP) 'windsurf-spikes' 'archived' 'archived' 'D: unadjudicated - VTOL sim project' $null
$spikes += New-Child 'visentrix-website' 'Visentrix website' ("{0}\Visentrix website" -f $DHP) 'windsurf-spikes' 'archived' 'archived' 'old-brand site - superseded by sentinal-systems-website' $null
$spikes += New-Child 'iamtheone' "I'amTheOne" ("{0}\I'amTheOne" -f $DHP) 'windsurf-spikes' 'archived' 'archived' 'collective app spike - remote Visentrix/Collectiive' ([ordered]@{repos=[ordered]@{dev='Collectiive';public=$null;sdk=$null}})
$spikes += New-Child 'naudio-dep' 'naudio1.10' ("{0}\naudio1.10" -f $CP) 'windsurf-spikes' 'archived' 'archived' 'third-party NAudio checkout - dep, not a project' $null
$spikes += New-Child 'cascade-build-dir' 'build' ("{0}\build" -f $CP) 'windsurf-spikes' 'archived' 'archived' 'build-output dir in projects root - housekeeping candidate' $null
$spikes += New-Child 'cascade-readme-dir' 'readme' ("{0}\readme" -f $CP) 'windsurf-spikes' 'archived' 'archived' 'docs dump dir in projects root' $null
$children['archived'] = @($children['archived']) + @($spikes)

# --- dashboards (parents: monitoring-siblings / osint-dashboards) ---
$dash = @(
  @('grid-monitor','grid-monitor','monitoring-siblings'),@('network-monitor','network-monitor','monitoring-siblings'),@('unified-dashboard','unified-dashboard','monitoring-siblings'),
  @('osint-dashboard','osint-dashboard','osint-dashboards'),@('scam-radar','scam-radar','osint-dashboards'),@('vessel-tracker','vessel-tracker','osint-dashboards'),@('skywatch','skywatch','osint-dashboards')
)
$children['cluster-monitoring'] = @($dash | ForEach-Object { New-Child $_[0] $_[1] ("{0}\{1}" -f $CP,$_[1]) $_[2] 'pipeline' 'r-d' 'member of the dashboard swarm - consolidation behind weather-radar hub pending' $null })

# --- game tooling (parent: game-tooling, private-rd) ---
$games = @(
  @('7dtd-autobot','7dtd-autobot',("{0}\7dtd-autobot" -f $CP)),@('anticheat-test-framework','anticheat-test-framework',("{0}\anticheat-test-framework" -f $CP)),
  @('deepbasementmod','DeepBasementMod',("{0}\DeepBasementMod" -f $CP)),@('defcon-0us-anticheat','Defcon-0us-AntiCheat',("{0}\Defcon-0us-AntiCheat" -f $CP)),
  @('gametrainerpro','GameTrainerPro',("{0}\GameTrainerPro" -f $CP)),@('godot-mod-loader','godot-mod-loader-extracted',("{0}\godot-mod-loader-extracted" -f $CP)),
  @('universaltrainer','UniversalTrainer',("{0}\UniversalTrainer" -f $CP)),@('cnc-game','cnc_game',("{0}\cnc_game" -f $CP)),
  @('sh1mtbtw-c','sh1mtbtw (C:)',("{0}\sh1mtbtw" -f $CP)),@('sh1mtbtw-e','sh1mtbtw (E:)',("{0}\sh1mtbtw" -f $ECP)),
  @('nuclears-trainer','NuclearsTrainerV1',("{0}\NuclearsTrainerV1(NotforDx11User)" -f $DHP)),
  @('dayztry1','DayzTry1',("{0}\DayzTry1" -f $DHP)),@('world-war-legion','World War Legion V1',("{0}\World War Legion V1" -f $DHP))
)
$children['cluster-infra-and-private'] = @($games | ForEach-Object { New-Child $_[0] $_[1] $_[2] 'game-tooling' 'private-rd' 'r-d' 'single-player/offline game tooling - never public' ([ordered]@{public=$false}) })

# --- homelab (parent: homelab-stack) ---
$lab = @(
  @('homelab-ecosystem-c','HomelabEcosystem (C:)','C:\Users\htsou\HomelabEcosystem'),
  @('homelab-ecosystem-e','HomelabEcosystem (E:)','E:\HomelabEcosystem'),
  @('homelab-ecosystem-e2','homelab_ecosystem (E:\Cascade)','E:\Cascade\homelab_ecosystem'),
  @('storage-manager','storage-manager','E:\Cascade\storage-manager'),
  @('hl-anymaker','(HomeLab) AnyMaker',("{0}\(HomeLab) AnyMaker" -f $DHP)),
  @('hl-vr-launcher','(HomeLab) VR Launcher',("{0}\(HomeLab) VR Launcher" -f $DHP)),
  @('hl-vr-launcher-mk2','(HomeLab) VrLauncer mk2',("{0}\(HomeLab) VrLauncer mk2" -f $DHP)),
  @('hl-llm','(HomeLab)LLM',("{0}\(HomeLab)LLM" -f $DHP)),
  @('hl-orchestrator','HomeLabOrchstrator',("{0}\HomeLabOrchstrator" -f $DHP)),
  @('hl-dx11','dx11(homelab)',("{0}\dx11(homelab)" -f $DHP)),
  @('hl-flightsim-vr','homelab flightsim vr',("{0}\homelab flightsim vr" -f $DHP)),
  @('hl-diy','DIY',("{0}\DIY" -f $DHP)),
  @('hl-launch-control','launch_control',("{0}\launch_control" -f $CP)),
  @('hl-module-launcher','module-launcher',("{0}\module-launcher" -f $CP))
)
$children['cluster-infra-and-private'] = @($children['cluster-infra-and-private']) + @($lab | ForEach-Object { New-Child $_[0] $_[1] $_[2] 'homelab-stack' 'infra' 'r-d' 'homelab member - internal infra, no product intent' $null })

# --- misc children of existing pipeline entities ---
$children['cluster-show-control'] = @(
  New-Child 'claritybox-256-62-clarity' '256-62-thebox-clarity box' ("{0}\256-62-thebox-clarity box" -f $DHP) 'claritybox' 'pipeline' 'r-d' 'ClarityBox sibling tree - dedupe pending' $null
  New-Child 'claritybox-256-62-thebox' '256-62-TheBox-main' ("{0}\256-62-TheBox-main" -f $DHP) 'claritybox' 'pipeline' 'r-d' 'ClarityBox sibling tree - dedupe pending' $null
)
$children['cluster-local-ai'] = @(
  New-Child 'codesurfer-mobile' 'codesurfer_mobile' 'E:\codesurfer_mobile' 'codesurfer-mobileide' 'pipeline' 'r-d' 'second CodeSurfer tree, no remote - dedupe vs CodeSurfer-MobileIDE pending' $null
)

# --- sentinal-sound product line (parent of rtx-av / resonatex / patch-bay) ---
$sound = New-Child 'sentinal-sound' 'Sentinal-Sound (Product Line #4)' ("{0}\RTXAudioVisualizer" -f $CP) $null 'product' 'product' 'the DSP+GPU audiovisual product line per canon PRODUCTS.md - RTX AV flagship, ResonateX engine, Patch Bay surface' $null

# merge children into files + set parent on existing entities
$parents = @{ 'patch-bay' = 'rtx-audio-visualizer'; 'resonatex' = 'sentinal-sound'; 'rtx-audio-visualizer' = 'sentinal-sound'; 'thermalio' = $null }

Get-ChildItem $regDir -Filter *.json | Where-Object Name -ne 'SCHEMA.md' | ForEach-Object {
  $list = [System.Collections.ArrayList](Get-Content $_.FullName -Encoding UTF8 -Raw | ConvertFrom-Json)
  $base = [IO.Path]::GetFileNameWithoutExtension($_.Name)

  if ($base -eq 'products') { $list.Add($sound) | Out-Null }
  if ($children.ContainsKey($base)) { foreach ($c in $children[$base]) { $list.Add($c) | Out-Null } }

  foreach ($e in $list) {
    if ($parents.ContainsKey($e.id) -and -not $e.PSObject.Properties['parent']) {
      $e | Add-Member -NotePropertyName parent -NotePropertyValue $parents[$e.id]
    }
    if (-not $e.PSObject.Properties['parent']) { $e | Add-Member -NotePropertyName parent -NotePropertyValue $null }
  }

  $json = ConvertTo-Json $list -Depth 8
  [IO.File]::WriteAllText($_.FullName, $json, [Text.UTF8Encoding]::new($false))
  "{0}: {1} entities" -f $_.Name, $list.Count
}
