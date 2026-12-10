# LIVE-ESTATE.md — what's actually wired, measured 2026-12-10

The estate's running machinery and its hardcoded couplings. Purpose: before
moving ANYTHING off C:, check this file. Entries marked MOVE-SAFE have no
automation references; everything else has literal paths baked in.

## Tier 1 — the cognition loop (breaks if moved casually)

| Part | Lives at | Wired into |
|---|---|---|
| sentinal-copilot | `C:\Users\htsou\CascadeProjects\sentinal-copilot` | Task `SentinalCopilot-Proactive` → `node src/proactive_once.ts` hourly; daemon :8890; Desktop shortcut → `scripts/Start-Copilot.ps1`; HUD auto-restart via git build stamp |
| sentinal-ops | `C:\Users\htsou\CascadeProjects\sentinal-ops` | copilot reads registry/journal/queue by relative contract; `tools/ops-sync.ps1` pushes GitHub + VPS bare remote; `web/publish.mjs` builds the bundle the VPS serves; journal shards (append-only contract) |
| sentinal-ops-atlas | separate repo | registry mirrors `latest.json`; ops-sync scans+commits it |
| copilot mirror chain | `sentinal-ops/mirror/` + `web/dist-ops-web` | hourly findings/journal/usage publish; VPS cron pulls; phone panel at `/ops/sentinal-copilot/` |

## Tier 2 — machine automation (this PC)

| Task Scheduler job | Action |
|---|---|
| SentinalCopilot-Proactive | hourly proactive tick (works with daemon down) |
| Sentinal-VpsSnapshotPull | `checks\Invoke-VpsSnapshotPull.ps1` — **suspicious: action string ends `.ps1\ /F`, looks malformed. Verify next maintenance pass** |
| Win11Lean-ColdBootCapture | SYSTEM, every boot+45s → `win11-lean/snapshots/` coldboot baseline |

## Tier 3 — the RAM arc (win11-lean)

`C:\Users\htsou\CascadeProjects\win11-lean` — Measure-Baseline/-Attribution,
tiers with baseline-verified revert, WPF dashboard, `config/protected.json`
hard-locks the estate's dependencies. Snapshots in `snapshots/`.
GameOptimizerCpp (`Desktop\Ram clean up`, git-rescued) is the dynamic layer —
running process, MOVE-UNSAFE while running, relocate planned.

## Tier 4 — products with live surfaces

- **OSINT Sentinal Workstation** — the estate's one true multi-part product:
  source `CascadeProjects\osint-global-os`, packaged installers on Desktop
  (`Setup 0.1.2.exe`, macOS arm64 dmg — the M1 lane), OP checkout at
  `E:\OSINT-Sentinal-Workstation-OP`. Docs: see its own repo.
- **RTX Audio Visualizer** — released flagship; `CascadeProjects\RTXAudioVisualizer` (6.2GB).
  NOTE: `# DX12 RTX Audio Visualizer` (3.4GB) is a suspected stale duplicate — unverified.
- **sentinalsystems-web** — public site on VPS; ops surface behind `/ops` code gate.

## Storage economics (measured 2026-12-10)

```
CascadeProjects on C:  39.4 GB / 92 items; top 10 folders = 27 GB
E:/CascadeProjects-archive/  cold zip archive lane (sh1mtbtw 395MB)
Squad install              ~80 GB — single biggest movable consumer on C:
C: NVMe = active workspaces + games.  E: bulk = archives/installers/media.
```

## Move-safety rules (git itself never breaks — only references do)

1. Repos with NO automation references: free moves, git is self-contained.
2. Tier 1-2 parts: move only with same-session path updates in tasks/configs.
3. `copilot.db` and Unity `Library/` folders are regenerable — never migrate them.
4. The VPS is zero-compute: everything it serves originates here. No exceptions yet.

## Open verification items

- Sentinal-VpsSnapshotPull task action string — malformed?
- `# DX12 RTX Audio Visualizer` — duplicate of RTXAudioVisualizer? (3.4GB win)
- GameOptimizer relocation out of Desktop when its exe isn't running.
