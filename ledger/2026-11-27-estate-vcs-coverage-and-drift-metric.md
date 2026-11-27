# 2026-11-27 — Estate VCS coverage sweep + repo-drift metric

## Decision
Closed the estate's version-control blind spot in two passes, then
wired coverage drift into the digest so it stays honest without
manual sweeps.

## What shipped

### Coverage sweep
- Estate audit (all ~55 repos on disk, not just registry-tracked):
  committed + pushed every dirty repo with a remote; pushed
  workstation `120e90f` (globe plugin fix — was live on the VPS but
  unbacked-up source); pulled NrS to current.
- Created 5 private repos on harrythebear18-lab via the stored git
  credential's GitHub API token: `codesurfer-flutter`, `ai-portal`,
  `veritas`, `fractal-canvas`, `living-earth`. All pushed.
- `codesurfer_mobile` (E:) had 15 GB HF model cache + ~1 GB llama.cpp
  staged — excluded via .gitignore before push.
- Fixed 3 backslash-stripped `local_path`s in `registry/proposed.json`
  (same escaping bug as products.json: `C:Users…` → `C:\\Users…`).
- Triage of the 85 registry paths with no `.git`:
  - **git-init'd 66 dirs** (baseline .gitignore + initial
    "estate coverage" commit). Unity project `homelab flightsim vr`
    needed `[Ll]ibrary/` ignores + `core.longpaths`.
  - Skipped: 4 vendored/extracted (naudio, StageSimDecompiled,
    TheBox ×2), 3 binary dumps (~8 GB: GMA, gMA2, E:\Cascade — want
    file-backup not VCS), 8 empty stubs (archive candidates),
    3 covered-by-parent.
- Result: registry-tracked git coverage went **29 → 95+ repos**;
  next atlas scan (17:56 UTC) picked all of them up.

### Drift metric (tools/discord-digest.mjs)
- New "Estate repos" embed field: `N tracked · M dirty (F files)`.
- `dirtyRepoCount` + `repoCount` in the change signature — posts when
  the *count* of dirty repos moves between scans; per-save churn
  inside an already-dirty repo doesn't spam.
- Red warning when dirty repos exceed `DIGEST_DIRTY_WARN_REPOS`
  (default 10).
- Verified live on the VPS: posted `dirty repos → 5 · repos → 98`.

## Caveats
- The 66 new repos are **local VCS only — no remotes**. They survive
  history-level accidents, not disk failure. Pushing the important
  ones is a deliberate follow-up, not automatic.
- Drift metric only refreshes when ops-sync runs (scan → publish →
  VPS pull → digest tick). It's as current as the last sync.
- DIY's rebase took remote versions of 3 conflicted files; local
  edits preserved at `cf9420e` if wanted back.
- `GITHUBCREDENTALS.txt` remains in VrLauncher history (GitHub
  secret-scanning flagged it) — credentials in it need rotating;
  history purge optional.
