# 2026-12-21 — windsurf-spikes adjudication + estate-wide provenance scan

Operator principle (this session): **sort by provenance — authored-by-the-system vs downloaded-in** — across ALL drives, not just where the registry guessed things lived.

## Scan coverage
C:\Users\htsou\CascadeProjects (83 dirs) | D:\Home Projects (36) | E:\ root (33) | E:\CascadeProjects (13) | E:\Cascade (3)

## PROVENANCE CLASS 1 — downloaded-in (foreign material, NOT artifacts)

| what | where | nature |
|---|---|---|
| 256-62-TheBox-main, OpenXR-SDK-main, TheClarityBox-main, intro-to-dx12-master, minhook-detours-main, tax-sniffer-main | D:\Home Projects | GitHub zip downloads (the `-main`/`-master` suffix is the signature) — reference code at best |
| JUCE, cmake-4.3.0-rc1 (×2 copies!) | D:\Home Projects | vendor toolkits, re-downloadable on demand |
| naudio1.10 | C:\CascadeProjects | vendor audio lib, same |
| GMA, Cascade\gMA2 (duplicate copies) | E:\ root + E:\Cascade | grandMA2 lighting-console installer suite — professional show-control REFERENCE software, not a project. Category error in the old registry entry |
| flutter | E:\ root | SDK install, not an artifact |
| SteamLibrary, Xbox games, 007 First Light | E:\ | game installs — the registry already noted 007's removal once |
| BepInEx_x64.zip | C:\CascadeProjects | mod-loader zip file sitting loose in the root |

**Doctrine significance: none of these need archival — they're re-acquirable. Their only cost is disk and noise. Deletion remains operator-gated.**

## PROVENANCE CLASS 2 — scaffolding husks (neither authored nor downloaded)

windsurf-project ×6 (E:\CascadeProjects), Visentrix website (D) — empty, zero files. Registry-archived per operator decision; physically reapable whenever.

## PROVENANCE CLASS 3 — authored-by-the-system (the actual estate)

### The specific rank-1 targets — verdicts

| dir | verdict |
|---|---|
| worldview (D) | OSINT geo-intel 3D earth viewer — Google 3D tiles, CCTV-on-geometry, FLIR shaders. **Archive as osint-lane predecessor — mine the CCTV/shader approaches** |
| mct (D) | 285-byte EMPTY CheatEngine shell for Nucleares. **Archive — zero content** |
| pcview (D) | C# sensor-monitoring suite with native driver layer. **NOT archive fodder — live input to rank-5 monitoring consolidation / rank-6 homelab admission** |
| FileConverter (D) | python conversion CLI prototype. **Archive — prototype stage, nothing to mine beyond its own README** |
| MyVTOL (D) | Unity VR bootstrap, checklist-stage. **Archive — never progressed** |
| SphereVegas (E:) + vegas-sphere-experience (C:) | SAME spike, two copies. **Dedupe — archive as one entity; RTXAV-relevant reference (bloom, show structure, dimensioned-to-real-building)** |
| Cascade\homelab_ecosystem + storage-manager (E:) | real homelab automation work. **NOT archive — input to rank-6 homelab-stack admission** |

### Duplication/multihoming discovered beyond the targets

- **NrS** — both C:\CascadeProjects AND E:\CascadeProjects
- **NEWAudioVisuliser** — both C: and E:\CascadeProjects
- **sentinal-ops** — both C: AND E:\ root (one is presumably the VPS-mirror clone — needs confirming which is canonical)
- **sentinal-ops-ATLAS** — same dual-homing
- **osint-sentinel-workstation / osint-worksation (typo clone) / OSINT-Sentinal-Workstation-OP** — THREE copies at E:\ root
- **Bunker Builders** — E:\ root (138 files) vs E:\CascadeProjects (8 files) — divergent copies
- **homelab scattered 4 ways**: HomelabEcosystem (E root), homelab_ecosystem (E:\Cascade), HomeLabOrchstrator (D), dx11(homelab) (D) — exactly why rank-6 admission exists
- **the audio-visualizer lineage** spans 7+ dirs across both drives — registry already bucketed as av-predecessors; physical dedupe never happened

## Not done (honesty)

- Nothing deleted. Nothing moved. This pass is evidence + verdicts, not physical reorganization.
- pcview/homelab absorption belongs to their ranked queue items.
- The sentinal-ops dual-homing question needs a live check before touching — the mirror machinery depends on it.

## Lessons banked

1. Adjudication items rot AND mislead: the registry's location guesses were wrong for every single target. Scan, don't trust.
2. Provenance is the correct sort key: `-main`/`-master` zips, vendor installers, and SDKs are mechanically detectable as downloaded-in; authored work carries git repos.
3. Multi-drive sprawl means no single-root scan ever sees the estate. Three roots minimum.
