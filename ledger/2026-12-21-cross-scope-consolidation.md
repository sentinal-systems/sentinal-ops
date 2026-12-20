# 2026-12-21 — Cross-scope consolidation map (operator mandate: pull back the sprawl)

Mandate: everything not yet touched gets cleaned; scope has crossed needlessly; pull back where overextended. This doc is the verified evidence + verdicts. **No physical moves executed — reap/moves are staged and operator-gated.**

## Verified duplication verdicts

### 1. sentinal-ops dual-home — RESOLVED on evidence
- **C:\CascadeProjects\sentinal-ops = canonical** (active to Dec 20, all remotes, the machinery)
- **E:\sentinal-ops = stale clone, frozen at Oct 26** — two months dead. Not part of the VPS mirror chain (that chain pushes from C: to a bare remote). VERDICT: reap candidate, zero risk after confirming no local-only branches.

### 2. NrS dual-home — RESOLVED
- **C:\CascadeProjects\NrS ahead** — same-day divergent commits (May 14), C: carries "Add True RAM C…" 40 minutes beyond E:'s last commit. VERDICT: C: canonical; E: copy redundant. Confirm no E:-only commits then reap.

### 3. osint "triple" copy — NOT actually a triple
- osint-sentinel-workstation (E:) — the live workstation, 41 files, Nov 27. CANONICAL.
- OSINT-Sentinal-Workstation-OP — the **public docs surface** (same -OP pattern as NameGuard-OP). NOT a duplicate — different role, correctly registered.
- osint-worksation (note typo) — 1-file husk. VERDICT: reap candidate, near-zero risk.

### 4. Bunker Builders — the dangerous one, needs diff before anything
- E:\CascadeProjects\Bunker Builders — git-canonical (Dec 11, journal milestones committed), docs+Builds present
- E:\Bunker Builders (root) — 138 files, NO git, IDE working-tree shape (.csproj/.slnx). VERDICT: stray working-tree duplicate, but **diff Assets/ against canonical before reaping** — uncommitted work may live only there. This is exactly the class of mistake the re-analysis directive exists to prevent.

### 5. Homelab four-way — structure resolved
- E:\Cascade\homelab_ecosystem — the real content tree (assistant/automation/backup/config/core/gaming/integration). CANONICAL candidate.
- E:\HomelabEcosystem — a thin wrapper (launch bat + path-updater) containing a nested copy. VERDICT: fold into canonical.
- D:\HomeLabOrchstrator + D:\dx11(homelab) — mass-copy timestamp artifacts (Nov 27 17:13-17:14 cluster = copy operation, not activity). dx11(homelab) genuinely stale (May). VERDICT: all fold into the rank-6 homelab admission gate — one canonical home, evidence first.

### 6. Audio-visualizer lineage (7+ copies across C/D/E)
Registry already bucketed as av-predecessors — physical dedupe never executed. Now queue-backed: the AV re-analysis chore (rank 10) covers re-analysis BEFORE any reaping, per operator directive. No exception.

## Pullback recommendations (scope consolidation)

1. **One root rule going forward**: authored work lives in C:\CascadeProjects (active) or E:\CascadeProjects (large/binary-heavy) — pick per project once, record in registry local_path, never both. The dual-root habit is the original sin of every duplication above.
2. **Downloaded-in material gets its own quarantine zone** — a single `_inbound/` per drive. Vendor installers, GitHub zips, SDKs never mix with authored work again. Re-downloadable means zero-hesitation reaping.
3. **The -OP public-surface pattern is GOOD scope discipline** — canonize it: product repo + -OP docs surface. It is the opposite of cross-scope.
4. **Game installs off the estate drives entirely** — SteamLibrary/Xbox have their own machinery; they don't belong in scan roots.

## What is NOT in this doc yet

- The ~40 authored-but-untouched spikes in C:\CascadeProjects not covered by any registry verdict (art-app, garden-companion, hydro-tycoon, canal-sim, crane-sim…). Each needs the same archaeology pass. That is the next cleanup-class work — this doc establishes the method on the worst offenders first.
- Physical execution. Order of operations when approved: (a) confirm no unique commits, (b) diff Bunker Assets, (c) reap husks+stale clones, (d) fold homelab, (e) AV re-analysis gate before its lineage.

## Amendment — the dev/OP/SDK axis is architecture, not sprawl (operator correction)

Splits along the **dev / public-OP / SDK** axis are EXPECTED and correct — they are role-separated surfaces of one product, not duplication:
- `NameGuard` (dev) / `NameGuard-OP` (public docs) / `NameGuard-SDK` (integration surface)
- `Semi-Stage-OP` / `Semi-Stage-SDK`, `RTX-Audio-Visualizer-OP` / `-SDK`, `Sentinel-SDK` — same pattern

**The dedupe rule refined:** a tangle is only sprawl when two copies share the SAME ROLE. dev+OP+SDK triplets are the estate's intended shape — indeed products missing their OP/SDK surfaces are incomplete, not clean. Cleanup targets are same-role duplicates only: two dev copies, stale clones, typo'd husks, mass-copy ghosts.

## Execution log — stage 1 reaping COMPLETE (2026-12-21)

Reaped after verification (zero unpushed commits, zero dirty, history contained in canonical):

| reaped | preservation |
|---|---|
| /e/sentinal-ops (stale Oct 26 clone) | git bundle — complete verified history, E:\CascadeProjects-archive\reaped-sentinal-ops-git-2026-12-21.bundle |
| /e/CascadeProjects/NrS | git bundle — verified; history also already inside C: canonical |
| /e/sentinal-ops-ATLAS (stale Oct 25 clone) | git bundle — verified |
| windsurf-project ×6 (empty husks) | zero-content — registry archival is the record |

**Tooling lesson**: Compress-Archive silently drops .git internals (55 of 99 files) — never use it for repo archival; `git bundle --all` + verify-in-scratch-repo is the correct git preservation. tar -acf produced corrupt zips on this machine. Banked.

**Reclassified during execution**: osint-worksation is NOT a husk — it contains a packaged Electron build (OSINT Global OS.exe + electron/chromium licenses). Built artifacts are rebuildable IF source is canonical (it is: osint-sentinel-workstation) — reap candidate at lower priority, operator-informed.

**Still pending**: Bunker Builders Assets diff before any verdict; homelab fold into rank-6 admission; AV lineage strictly after the re-analysis gate; the ~40 untouched-spike archaeology pass.

## Full-estate tracking pass (2026-12-21 evening) — the estate is smaller than the folklore

Cross-referenced every directory on every root against 126 registry paths. Result: **the registry already covers almost everything** — the "94 mystery directories" narrative was mostly coverage illusion in reverse: the estate looked untracked because nobody had ever measured.

### Genuinely untracked authored work — now registered (archived lane)
crane-sim (Unity, never versioned), blender-pipeline, rdma-audio (Rust, RDMA lineage), phone-thing (android scratch), other-app-thing (docs-only but idea-rich: on-device LLM compilation mobile coding), windows-assistant-clippy.

### Noise/artifacts — noted, not entities
- `build` (bare bin output), `mover-test` (estate-mover test scratch) — reap candidates, zero content value
- `Bisect hosting` — mostly downloaded-in (mod zip + extracted contents)
- `sentinal-notes` — single BEAMNG-EARTH-FINDINGS doc; absorb into earth-feed when that lane opens
- `D:.windsurf`, `E:.vscode` — IDE noise
- `learnigntheropes1` (E:, 82 files no git) — tutorial scratch by name; left in place, low priority
- `APPS` (D:) — unidentified, no evidence files; needs one look before verdict

### Coverage-illusion lessons
1. Root-bucket local_paths (5 entities declare C:\CascadeProjects itself) make everything look covered — exact-path xref is the only honest measure.
2. dev/OP/SDK surfaces (NameGuard-OP/SDK, RTXAV-OP/SDK, Semi-Stage-OP/SDK, OSINT-Workstation-OP) ARE tracked via repos fields but lack exact local_path entries — registry-visible but scan-invisible. Schema-level gap worth closing someday.
3. sentinal-ops ITSELF had no exact local_path registration — the estate's own machinery was scan-invisible to itself. Noted; the doctrine file covers it conceptually but not spatially.

## Bunker Builders resolved (2026-12-21)

Stray E:\ root copy diffed against canonical: 33 of 34 stray-only files are stock Unity URP template assets; the only C# present is Unity's own TutorialInfo readme scripts. Zero authored content — a template instantiation false-start, never a project. REAPED without bundle (re-creatable-by-definition content; the template is one click in Unity Hub). Canonical E:\CascadeProjects\Bunker Builders (git, journal milestones) untouched. The dangerous-looking one turned out to be the safest reap of all — which is why you diff before you judge.
