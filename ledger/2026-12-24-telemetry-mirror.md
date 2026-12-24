# Estate telemetry mirror — one-way lane built and deployed

**Date:** 2026-12-24
**Type:** live infra (new lane) + site deploy + ops surface addition

## What shipped

The estate hardware telemetry mirror per `HANDOVER-VPS-TELEMETRY-MIRROR.md`:
estate pushes OUT to the VPS; the VPS never reaches in. Flat jsonl files,
no database, ~4mb/day/node. One panel, all machines, admin-only.

**VPS side (this session's lane):**
- `POST /api/admin/telemetry/ingest` + `GET /api/admin/telemetry` on
  sentinal-systems-api — **both behind the proven staff session gate**
  (operator overrode the doc's bearer token: no second credential
  mechanism). Node names sanitized `^[a-z0-9_-]{1,32}$` before filename use.
- Ops surface: 4th landing tile MACHINES + `/ops/sentinal-machines/` panel
  + `/api/telemetry` reading the flat files. External JS (CSP lesson).
- `/var/lib/estate-telemetry/` shared dir — deliberately OUTSIDE sealed
  DATA_DIR (0700, sessions+creds); ops user reads telemetry freely, auth
  boundary is the routes not file perms.
- VPS self-vitals: `/etc/cron.d/sentinal-vitals` runs telemetry-probe.mjs
  every minute as sentinal-systems → `latest-vps.json` (real cpu% via
  /proc/stat double-sample). Live now: ram 39.8% cpu 9.6% disk 33.7%.

**Site side:**
- `sentinal-systems-app`: Machines tab on AdminDashboard (per-node
  ram/cpu/gpu/disk, stale greyed with age, never hidden) + "Machines
  console" button under Consoles → `/api/admin/ops-bridge?target=machines`.
- ops-bridge gained `copilot` + `machines` targets (copilot was missing).
- Deployed `07c2f86` — bundle `index-LNov-RPY.js` live.

**Estate side:**
- `sentinal-ops/telemetry/hw_publisher.py` — stdlib push agent: reads
  hw_agent's latest.json, logs in via /api/auth/login, re-auths on 401,
  queues to disk on outage, replays oldest-first. `publisher.creds`,
  `.cookie`, `queue/`, `hw-*.jsonl`, `latest.json` all gitignored.

## Provisioning status

- vps node: LIVE (cron vitals).
- hazacer: pending `publisher.creds` (operator's staff creds) + start the
  publisher — then it appears on the panel automatically. Future nodes:
  creds file + run publisher, zero server touch.

## Deploy incident (honest record)

dist swap botched path: scp target collided with a stale `/home/charlie/dist`
producing `dist/dist/` nesting + a minutes-long window where dist was moved
aside before the new one landed (403s). Root: chained mv with a relative
`dist.new`. Correct order now proven: upload to absolute `dist.new` path,
verify index.html exists, THEN mv old aside and new in — never assume.

## Hot-update properties (one-time build)

New nodes: just start a publisher — appear automatically.
Panel changes: edit machines.html/.js → push → VPS cron-pull.
Payload schema: pass-through — new fields need no endpoint change.

## Related

- cook repass running (pid 16012) with heartbeat patch: progress now logs
  every 1000 processed tiles regardless of category — the "not tracking"
  complaint was a skip-heavy lane emitting zero output for hours.
- z11/z15 ocean tiles are the same phantom-skip bug family — skips.txt
  on C: persists them correctly now.

## hazacer live + fixes (same session)

- Dedicated `telemetry` staff login minted on the API (dev role) — better
  than operator's personal creds: revocable independently, scoped identity,
  password only exists in gitignored publisher.creds.
- Publisher bug fixed: urllib raises HTTPError on 4xx — the `st == 401`
  re-login path was unreachable. http() now returns error status; verified
  login → session stored → replay.
- hazacer node LIVE on /ops/sentinal-machines/ (ram/cpu/gpu/disk real).
- vps vitals: /etc/cron.d never fired — cron daemon is inactive on the box.
  Replaced with sentinal-vitals.{service,timer} (the estate's established
  pattern: watchdog/deploy are timers too). Verified firing.
- publisher runs detached (pid varies) — not yet supervised; wiring it
  under the watchdog or a scheduled task is the remaining provisioning
  step if wanted.
