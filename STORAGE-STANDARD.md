# STORAGE-STANDARD.md — the bottom of the stack

**The most important document in the ecosystem.** Not the doctrine, not
the dashboard — this one. Everything above it depends on things being
where they are declared to be.

```
Storage Standard   <- this file
      |
   Projects  (physical homes, declared names)
      |
   Registry  (registry/*.json - what exists + where it lives)
      |
    Checks   (Invoke-DoctrineCheck.ps1 - verify declarations vs reality)
      |
   Dashboard (DASHBOARD.md - rendered truth)
      |
   Electron  (console/ - the surface)
```

A well-labelled stage box and patch sheet saves hours. A badly-labelled
one costs every show. The technology is not the important bit — **the
convention is.**

---

## 1. Canonical roots (what actually exists — declared, not aspirational)

| Root | Contents | Rule |
|---|---|---|
| `C:\Users\htsou\CascadeProjects\` | **All project working trees.** One dir per project. No nested second homes. | The project root. |
| `E:\CascadeProjects\` | Second project root — holds the `NameGuard`/`NameGuard-OP`/`NameGuard-SDK` trio, `NrS`, `sh1mtbtw`, windsurf spikes | Same rules as the C: root. |
| `E:\` | Large/canonical trees: `osint-sentinel-workstation`, `OSINT-Sentinal-Workstation-OP`, `Sentinel-SDK`, public checkouts (`RTX-Audio-Visualizer-OP`, `-SDK`), `CodeSurfer-MobileIDE`, `SecureStream`, `osint-builds`, plus legacy loose dirs (`AudioVisualizer`, `Cascade`, `GMA`, `SphereVegas`, `osint-worksation` stale clone; `007 First Light` is a third-party game install — not a Sentinal artifact, excluded from the registry) | Only for trees too big or too official for the projects root. Loose dirs at root are legacy — new entries get a proper root. |
| `E:\Cascade\` | `gMA2` (analysis), `homelab_ecosystem`, `storage-manager` | Legacy root — contents registered; no new dirs. |
| `D:\Home Projects\` | **Third project root** — `Sentinal-Systems-website`, `TheClarityBox-main`, homelab dirs (`(HomeLab)*`, `HomeLabOrchstrator`), `diydropbox`, game/private dirs, assorted spikes | Same rules; `256-62-*` and duplicate ClarityBox trees pending dedupe. |
| `D:\CascadeProjects\` | `windsurf-project` spike | Near-empty; do not grow — cascade work belongs in the C:/E: roots. |
| `C:\Users\htsou\` | `homelab-tools`, `HomelabEcosystem`, `.osint-*` runtime dirs | Home-level infra only — never new projects. |
| `CascadeProjects\Sentinal-Doctrine\` + `CascadeProjects\sentinal-systems-BIBLE\` | **The canon** — constitution, conventions, brand bridge. Upstream of `sentinal-ops\doctrine\`. | Holy documents. Edited rarely, never regenerated; git-backed since inception; relocated out of Desktop 2026-12-25. |
| `Desktop\AV outbound\` | **Outbound staging** — files leaving the machine (releases for GitHub upload, docs for the VPS) | Ephemeral. Contents mirror a release; the source of truth stays in the repo. |
| `E:\osint-builds\` | Build output drop for the workstation line | Generated output; existence registered, contents not tracked. |
| `%LOCALAPPDATA%\<Product>\` | Runtime state: logs, `custom_modes/`, caches — per product | Generated data never enters the record; only its *existence* is registered. |

If a fourth drive arrives, it gets a letter and a row here — not a
parallel convention.

## 2. Directory taxonomy (what kind of thing lives where)

| Kind | Convention | Examples |
|---|---|---|
| **Project** | `CascadeProjects\<name>\` — flat, one level | `RTXAudioVisualizer`, `ResonateX`, `sentinal-ops` |
| **Repo working tree** | The project dir IS the clone (or `E:\` for canonical/public mirrors) | `CascadeProjects\RTXAudioVisualizer` = DEV clone |
| **Release artifacts** | `<project>\<versioned output dir>\release\` inside the producing repo | `v2\release\RTX-Audio-Visualizer-v1.1.0-sentinal.zip` |
| **Public release point** | `<public-repo>\releases\v<X.Y.Z>\` — notes + manifest + verify script | `RTX-Audio-Visualizer-OP\releases\v1.1.0\` |
| **Site-published binaries** | `visentrix-app\public\downloads\` in the website repo — inside the deployed bundle, gitignored but carried by every build. Anything the site links must exist here; the VPS copy is a build output, never the only copy. | `public\downloads\NameGuard-Setup-0.1.0.exe` |
| **SDK/contract docs** | `docs\` in the SDK repo; `seeds\` for examples | `docs\PATCH-GRAMMAR.md`, `seeds\_echo_garden.json` |
| **Doctrine/ops records** | `sentinal-ops\` subdirs by kind: `registry/ doctrine/ ledger/ proposals/ status/` | this repo |
| **Backups** | *Rule: not invented yet — when one exists it gets a canonical root and a row here.* | — |
| **Datasets/world data** | Owned by the product that consumes them; large shared data via `E:\` + workstation | Sentinel DEM/imagery |

## 3. Naming conventions

### Dirs & files

| Thing | Pattern | Example |
|---|---|---|
| Project dir | descriptive, consistent case per project — established names win over pedantry | `RTXAudioVisualizer`, `sentinal-ops`, `ai-rtx-forge` |
| Repo name | `kebab-or-word` GitHub name; OP/SDK suffix convention: `<Product>-OP`, `<Product>-SDK` | `RTX-Audio-Visualizer-OP` |
| Release dir | `releases\v<maj>.<min>.<patch>\` | `releases\v1.1.0\` |
| Dated record | `YYYY-MM-DD-<slug>.md` | `2026-10-19-rtx-av-v1.1.0-release-cycle.md` |
| Managed seed def | `_<name>.json` (underscore = read-only/managed) | `_echo_garden.json` |
| Generated shader | `dx_<mode>.hlsl` in `gen\` or `shaders\` | `dx_echo_garden.hlsl` |
| Integrity manifest | `MANIFEST.sha256` beside the artifact | sealed release package |
| Verify script | `VERIFY.ps1` beside the manifest | release package |

### Identifiers (registry `id` / queue refs / proposal targets)

`kebab-case`, stable forever: `rtx-audio-visualizer`, `patch-bay`,
`monitoring-siblings`. An `id` is a name — rename = new entity + archive
the old one, never silent rename (that's what the ledger records).

### Versions

`v<maj>.<min>.<patch>` with a tag on the public repo matching the
release dir matching `releases[]` in the registry. Three places, one
version — the checker can see drift.

## 4. The hard rules

1. **Everything has a declared home.** If it's not in the registry with
   a `local_path`/`repos`/`artifacts` entry, it doesn't officially exist.
2. **One artifact, one place.** The zip lives in `v2\release\`; outbound
   copies are staging, never a second truth.
3. **Names are contracts.** An id, tag, or path that changes silently
   is a doctrine violation — it breaks indexability, which breaks
   everything above this layer.
4. **Runtime state stays out of the record.** `%LOCALAPPDATA%` content
   is regenerated; the registry notes it exists, doesn't track it.
5. **New kind of thing → new row in §1/§2 first.** The convention grows
   by amendment (ledger entry + doc edit), not by someone making a dir.
   **Live changes get a same-day ledger entry.** New services, timers,
   nginx blocks, deploys, security config — anything that alters live
   VPS/site state is recorded the day it ships, not reconstructed later.
6. **Site-linked files live inside the deploy artifact.** A binary the
   site links to must exist in `public\downloads\` so every deploy
   re-ships it. Files scp'd to the VPS outside the bundle get wiped by
   the next dist deploy — this is how the 2026-10-29 gap happened:
   links kept returning 200 (the SPA fallback serving index.html as
   `text/html`), so the failure was invisible to humans and crawlers.
   Every site download is declared under `artifacts[]` so
   `artifact-exists` catches a missing payload on the next scan.

## 5. Registry <-> storage wiring

| Registry field | Verified against |
|---|---|
| `local_path` | the dir exists (else `unverifiable`) |
| `repos.*` | `git ls-remote` reachability + release tag presence |
| `artifacts[].path` | file exists; `sha256` when declared |
| `claims.endpoints` | localhost-only (rule `endpoint-allowlist`) |

That is the entire trick: **the doc declares where things live, the
registry declares what exists, the checker proves the two agree.**
Predictable inputs make the rest of the stack nearly free.
