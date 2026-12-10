# Copilot Mirror — VPS Implementation Runbook

Audience: whoever has shell on the VPS (Debian 12). Everything below is
the *entire* remaining work — the estate side is already committed and
pushing. Time: ~10 minutes, mostly waiting on the cron pull.

## What you're deploying

The sentinal-copilot daemon on the workstation publishes a read-only
snapshot into `sentinal-ops` git:

| Path | Contents | Producer |
|---|---|---|
| `mirror/findings.json` | open proactive findings + host/build | copilot hourly tick |
| `mirror/usage.json` | dispatch/session/tool/latency stats | copilot hourly tick |
| `journal/*.jsonl` | shared work journal (harry/devin/copilot) | all authors |
| `web/dist-ops-web/data/mirror.json` | all of the above, bundled | `publish.mjs` |
| `web/dist-ops-web/ui/copilot/index.html` | the panel page | `web/copilot.html` |

`server.mjs` gained: `GET /api/mirror`, `GET /sentinal-copilot/*`
static route, and a third tile on the landing page.

## Step 1 — Pull (automatic, verify only)

Cron already runs `web/deploy.sh` every 5 min (`git pull --ff-only`).
Confirm the new files landed:

    cd /opt/sentinal-ops
    git log --oneline -5
    ls -la web/dist-ops-web/data/mirror.json \
          web/dist-ops-web/ui/copilot/index.html \
          web/copilot.html

Expect `mirror.json` to contain `findings`, `usage`, `journal` keys.
If the pull is behind, run it by hand: `bash web/deploy.sh`

## Step 2 — Restart ops-web (the only manual step)

`server.mjs` is a **long-running node process** — it does not reload
itself. The new routes and tile are dead code until restart.

Find how it's running, then restart the same way:

    # identify the process
    ps aux | grep 'server.mjs'

    # systemd (most likely on Debian):
    systemctl list-units --type=service | grep -i ops
    sudo systemctl restart <unit-name>

    # pm2:
    pm2 restart <app-name>

    # nohup/screen/tmux — kill and relaunch with the same flags, e.g.:
    #   OPS_ADMIN_CODE=<code> OPS_BASE=/ops node web/server.mjs \
    #     --data /opt/sentinal-ops/web/dist-ops-web --port 8080

**Do not change flags** — copy whatever the running process already has
(`tr '\0' ' ' </proc/<pid>/cmdline` shows them, including env via
`systemctl cat <unit>` or `pm2 env <id>`).

## Step 3 — nginx check (only if the panel 404s)

The site is served under `/ops/` — nginx proxies that prefix to
server.mjs with `OPS_BASE=/ops`. The routes already handle it:
`/ops/api/mirror` and `/ops/sentinal-copilot/index.html` both work.
If you ever see the panel fetch hang on "loading…", check that
`OPS_BASE` matches the nginx location — the page derives its API prefix
from its own URL path, so a mismatch means nginx is stripping or adding
a prefix server.mjs doesn't expect.

## Step 4 — Verify

    # 1. JSON payload (admin code required, same as /api/state):
    curl -s "https://sentinal-systems.uk/ops/api/mirror?code=<CODE>" \
      | head -c 300
    # expect: {"findings":{...,"usage":{...},"journal":{...}}}

    # 2. Panel page (should return HTML, not JSON):
    curl -sI "https://sentinal-systems.uk/ops/sentinal-copilot/index.html?code=<CODE>" \
      | head -3

    # 3. Browser: landing page shows three tiles — OPS / ATLAS / COPILOT.
    #    Open COPILOT → usage stats, open findings, journal feed render.

## Freshness expectations

- **Hourly**: copilot tick commits findings/journal/usage + republishes
  the bundle itself (added in `f0de4bc`+) — VPS sees it after cron pull
  + bundle commit, no ops-sync needed
- **~Daily**: after the copilot's file reindex, `ops-sync` runs the full
  atlas scan + bundle republish
- **On demand**: SYNC OPS button in the copilot HUD (approval-gated)
- Panel stamp shows `MIRROR <generated_at>` — if it looks stale, check
  `data/published_utc.txt` first; that tells you which publish the
  bundle came from

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Tile missing / 404 on `/sentinal-copilot/` | server.mjs not restarted | Step 2 |
| Page loads, sections say "loading…" forever | fetch hitting wrong base (pre-`f6655bf` bundle) | pull again after `f6655bf`; hard-refresh |
| "no usage snapshot yet" | daemon ran pre-`f0de4bc`; next tick/launch writes `usage.json` | wait one tick or restart copilot daemon |
| `/api/mirror` 404 but page loads | server.mjs old version | Step 2 |
| Data older than ~1h | copilot PC off or tick failing | check Task Scheduler `SentinalCopilot-Proactive` last result on the workstation |

## Rollback

Everything is additive — reverting is `git revert` of the copilot-panel
commit in sentinal-ops + restart. The mirror files are inert if the
panel is removed; nothing else depends on them.
