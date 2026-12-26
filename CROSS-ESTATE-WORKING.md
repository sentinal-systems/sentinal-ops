# Cross-Estate Working — second operator onboarding

Prep doc for bringing a second person (Chazza) into estate work.
Written 2026-12-26, reflects the estate as it actually runs today.

## Who you are in the system

| Identity | Where | Role |
|---|---|---|
| `Chazza` | sentinal-systems.uk staff login | `admin` — full admin dashboard, all gates |
| `Hazza` | same | `master` — same access + operator authority |
| `telemetry` | same | `dev` — machine login for the publisher, not a person |

Login is at the site (`sentinal-systems.uk` → admin sign-in). Sessions
are cookie-based, 7-day TTL, survive service restarts. Failed logins
are logged (`username` + hashed IP) and now shout to the staff Discord
within the hour — expect that if you fat-finger it.

## The surfaces you can reach

- **Admin dashboard** — `sentinal-systems.uk` admin area. Tabs incl.
  Ops (registry), Atlas (estate map), Machines (live hardware vitals),
  Chat, Downloads/Traffic. This is the read-mostly window into
  everything.
- **`/ops/` landing** — `sentinal-systems.uk/ops/?code=<ops code>`.
  Four tiles: OPS (registry), ATLAS (estate map), COPILOT (agent
  findings/usage/journal), MACHINES (hardware telemetry). Get the code
  from Hazza — it lives in `/etc/sentinal-ops.env` on the VPS, never
  in a repo.
- **Staff Discord** — where the digest posts. Daily 09:00 UTC summary;
  hourly *alert* lane only fires on real problems (service down, auth
  failures, security findings). If you see a shout, it's real.

## The estate layout (where things live)

- **Workstation (hazacer)** — `C:/Users/htsou/CascadeProjects/` (ops
  tooling, most projects), `D:/Home Projects/` (website, sims),
  `E:/` (big data — DEM caches, cooker state).
- **VPS** — `217.160.156.197`, user `charlie`. Services:
  - `sentinal-systems-api` — site API + auth + telemetry ingest (:8787)
  - `sentinal-ops` — the /ops/ surface (:8080 via nginx)
  - `sentinal-globe`, `archive-proxy`, nginx in front of everything
- **GitHub** — `sentinal-systems` org holds the shared remotes.
  sentinal-ops pushes to BOTH GitHub and the VPS bare repo — every push
  is two destinations.

## The rules that keep two people from breaking each other

These exist because they already bit us once each:

1. **`devin` branch is the work lane; `master` is what's live.** Agent
   and human work lands on `devin`, accumulates, waits. Promotion to
   `master` is a manual operator decision (see
   `sentinal-systems-app/DEPLOYMENT.md`). Never push straight to
   `master` on the website repo.
2. **Two-writer git on sentinal-ops** — the VPS pulls periodically and
   is a second writer (generated data). `ops-sync.ps1` fetches + rebases
   onto `vps/main` before pushing. If the rebase conflicts, stop and
   ask — don't force it.
3. **Ledger rule** — any change that touches the live VPS or site gets
   a same-day entry in `sentinal-ops/ledger/`. Order: commit → deploy →
   ledger. Undeployed work doesn't get ledgered; unledgered deploys are
   the sin.
4. **queue.json is the work list** — `sentinal-ops/queue.json`, ranked
   pull-order over open items. If you take one, say so; if you finish
   one, mark it `done`. It's the coordination point between sessions,
   agents, and people.
5. **Journal is the memory** — `journal-append.mjs` writes entries
   (decision / note / handoff). Copilot ingests them within the hour.
   If you did something non-obvious, journal the *why*, not the what.
6. **CSP trap** — anything under `/ops/` inherits
   `script-src 'self'`: inline `<script>` is silently blocked. Ops-surface
   pages use external `.js` files, always. (This cost a debugging
   session on Dec 10.)
7. **Push-only outward** — the estate pushes telemetry/mirror data TO
   the VPS; the VPS never reaches in. Nothing on the VPS stores an
   estate IP or callback. Keep it that way.
8. **Stale is shown, never hidden** — the Machines panel greys stale
   nodes rather than dropping them. If hazacer is off, its tile goes
   grey. That's information, not a bug.

## What "your lane" means

- **Site/admin work** → `sentinalsystems-web-current` repo, `devin`
  branch. Build is `npm run build` in `sentinal-systems-app`.
- **Ops tooling** → `sentinal-ops` repo (CascadeProjects). Two push
   remotes; ops-sync handles the VPS side.
- **Never touch** — `/etc/*.env` files on the VPS (credentials),
   `publisher.creds`, sessions/state files. Runtime state
   (`telemetry/*.jsonl`, `latest.json`, `publisher.out`) is gitignored
   on purpose — don't add it back.

## If something's on fire

- Site down / weird → the Discord alert lane probably already shouted.
- Service restart on VPS: `sudo systemctl restart <service>` — units
  are `sentinal-ops`, `sentinal-systems-api`, `sentinal-globe`, nginx.
- Rollback pattern for the site dist: previous build is kept as
  `dist.bak-YYYYMMDD` next to live on the VPS. Swap back, done.
- When in doubt: journal what you saw, ledger what you changed, and
  leave the estate better-instrumented than you found it.
