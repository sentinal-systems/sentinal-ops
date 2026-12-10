# Copilot Mirror — VPS Handover

What this is: the sentinal-copilot daemon on the workstation publishes a
read-only snapshot into this repo (`mirror/findings.json`,
`mirror/usage.json`, `journal/*.jsonl`). `web/publish.mjs` bundles them
into `dist-ops-web/data/mirror.json` and ships a read-only panel at
`/sentinal-copilot/`. No copilot code runs on the VPS — it serves files.

## Already done locally (nothing to redo)

- `mirror/` + `journal/` committed by the copilot's hourly tick
- `data/mirror.json` in the bundle: `{findings, usage, journal}`
- `web/copilot.html` → `ui/copilot/index.html` in the bundle
- `server.mjs`: `/api/mirror` route + `/sentinal-copilot/*` static route
  + third tile on the landing page

## VPS side — two steps

1. **Pull** — the existing cron (`deploy.sh`, `*/5 * * * *`) picks up the
   new commits automatically. Verify:

       cd /opt/sentinal-ops && git log --oneline -3
       ls web/dist-ops-web/data/mirror.json web/dist-ops-web/ui/copilot/index.html

2. **Restart ops-web** — `server.mjs` changed, and it is a long-running
   node process, so the new routes/tile don't exist until restart.
   However it is run (systemd unit, pm2, screen — check what you use):

       # systemd example:
       sudo systemctl restart ops-web        # or whatever the unit is named

   If unsure how it's running: `ps aux | grep server.mjs` then restart
   that process the same way it was started.

## Verify

    # JSON payload (admin code required):
    curl -s "https://sentinal-systems.uk/ops/api/mirror?code=<CODE>" | head -c 300

    # panel in browser:
    https://sentinal-systems.uk/ops/sentinal-copilot/index.html?code=<CODE>

Landing page should now show three tiles: OPS / ATLAS / COPILOT.

## Refresh cadence (no action needed)

- Hourly copilot tick → findings + journal commits → next ops publish
  carries them
- Daily, after the copilot's file reindex → full `ops-sync` (atlas scan
  + bundle + push) — the mirror stays ~daily fresh even if the PC is
  only on part-time
- Manual: SYNC OPS button in the copilot HUD anytime

## Notes

- Read-only by design: findings/usage/journal are snapshots; T1/T2
  actions stay on the workstation (`node_role: "secondary"` blocks them
  on any hydrated copy).
- `published_utc.txt` on the landing page is the bundle's freshness —
  if the copilot panel looks stale, check that stamp first.
