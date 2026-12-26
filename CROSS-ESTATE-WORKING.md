# Cross-Estate Working — the house workflow contract

Internal prep doc: how work is *supposed* to flow across the estate so
it can be run deliberately instead of rediscovered each session.
Written 2026-12-26 from the live machinery, not memory.

## The estate in one picture

```
hazacer (this PC)                    GitHub                  VPS (217.160.156.197)
┌─────────────────────────┐   ┌──────────────────┐   ┌────────────────────────────┐
│ CascadeProjects/        │   │ sentinal-systems │   │ sentinal-systems-api :8787 │
│  sentinal-ops  ─────────┼──▶│  sentinal-ops    │──▶│  (site API+auth+telemetry) │
│  sentinal-ops-atlas     │   │  web-current     │   │ sentinal-ops :8080 → /ops/ │
│  sentinal-copilot :8890 │   │  + project repos │   │ sentinal-globe, archive,   │
│  registry/journal/      │   └──────────────────┘   │ nginx, systemd timers      │
│  ledger/queue/doctrine  │                          │                            │
│ D:/Home Projects/       │   push-only ▶▶▶▶▶▶▶▶▶▶▶ │ /var/lib/estate-telemetry  │
│  website, XRFlightSim   │   (estate → VPS only;    │ /var/lib/sentinal-ops      │
│ E:/ big data (DEM/cook) │    VPS never reaches in) │ dist-ops-web/data          │
└─────────────────────────┘                          └────────────────────────────┘
```

## The work cycle — every unit of work runs this loop

1. **Pull** — work comes from `sentinal-ops/queue.json` (ranked pull-list,
   operator-owned) or a direct operator directive. Not vibes.
2. **Read first** — estate doctrine: when the operator points at existing
   code, it is the answer key. Query the copilot daemon
   (`127.0.0.1:8890`) before hand-scanning — it already indexed the
   estate; re-deriving is waste and drift.
3. **Work on the right branch** — website repo: `devin`. Everything
   else: `main`/`master` direct is fine *locally*, but see the writer
   rules below.
4. **Commit → deploy → ledger, in that order.** A live change without
   a same-day `sentinal-ops/ledger/` entry is the sin. Undeployed work
   doesn't get ledgered.
5. **Journal the why** — `journal-append.mjs`, kinds: decision / note /
   handoff. Copilot ingests within the hour; the next session reads it.
   Session closeout gets a `handoff` entry listing DONE+VERIFIED and
   open threads.

## Writer rules (who can write where)

- **Website repo** (`sentinalsystems-web-current`): `devin` = staging,
  `master` = outward truth. Promotion is manual + operator-only
  (`DEPLOYMENT.md`). Deploy = build → scp dist → move old to
  `dist.bak-YYYYMMDD` → verify → snapshot.
- **sentinal-ops**: TWO writers — this checkout and the VPS (generated
  data lands there too). `ops-sync.ps1` fetches `vps/main` and rebases
  before pushing; origin has two push URLs (GitHub + VPS bare). Rebase
   conflict = stop, resolve by hand, never force.
- **VPS files**: `/etc/*.env`, sessions, state files — write once via
  scripts, never hand-edit casually; scrypt hashes must be minted with
  `node index.js --hash` ON the box (shell `$` expansion corrupts them).
- **Runtime state stays out of git** — `telemetry/*.jsonl`,
  `latest.json`, `publisher.out`, dist bundles are generated, not source.

## The measurement layers — name your instrument

ops registry, atlas byte-scan, and copilot index are **three different
instruments** born separately. File counts and scope verdicts will never
agree across them. Rule: never compare numbers across layers without
naming which instrument produced them. Unification is future scope
(target: estate deployable on a second machine).

## Automation that already runs — don't re-create it

| Unit | Where | Cadence | Does |
|---|---|---|---|
| `sentinal-vitals.timer` | VPS | 60s | VPS self-vitals → telemetry |
| `sentinal-discord-alert.timer` | VPS | hourly | shout lane: service down, auth fails, security findings |
| `sentinal-discord-digest.timer` | VPS | daily 09:00 UTC | full ops summary to staff Discord |
| ops publish/pull | VPS | cron-ish | pulls sentinal-ops, regenerates dist data |
| `hw_agent` + watchdog | hazacer | continuous | local vitals → `telemetry/latest.json` |
| `hw_publisher.py` | hazacer | 60s | logs in as `telemetry`, POSTs vitals up, queues on failure |

When hazacer is off: its tile greys (by design — stale shown never
hidden), everything VPS-local keeps working.

## Staff identity map

- `Hazza` — master. `Chazza` — admin (password reset 2026-12-26).
- `telemetry` — dev role, machine login for the publisher only.
- `/ops/` surface has its own `?code=` gate (`/etc/sentinal-ops.env`) —
  separate from site staff auth, deliberately.

## Known traps (the short list that keeps costing sessions)

- **CSP**: `/ops/` inherits `script-src 'self'` — inline `<script>`
  silently dies. External `.js` only, always.
- **scp dist trap**: scp `dist/` into an existing remote `dist/`
  nests `dist/dist/` → 403s. Upload to a fresh name, swap on the box.
- **scrypt hashes**: never pass through shell interpolation (see above).
- **urllib 4xx**: raises HTTPError — handle status in the publisher,
  don't assume a response object.
- **Detached processes**: use `Start-Process` on Windows; bash-
  backgrounded children die with the shell.
- **Second operator note**: Chazza's access is live. If he starts
  working lanes, his writes go through the same rules — `devin` for the
  site, queue.json for pull-order, ledger for anything live.
