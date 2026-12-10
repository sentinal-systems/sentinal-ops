# Copilot mirror — VPS deploy (admin surface)

**Date:** 2026-12-10
**Type:** live VPS change (service restart + new routes)

## What shipped

Third tile on the ops landing page — the Sentinal Copilot mirror panel
(usage stats, open findings, work journal feed, host/build stamp).
Read-only, same admin gate as ops/atlas.

- Pulled `ae066cb` on `/opt/sentinal-ops` (cron would have caught it;
  pulled manually to control timing).
- Verified bundle contents: `web/dist-ops-web/data/mirror.json`
  (66 dispatches, 4 findings, 9 journal entries) +
  `web/dist-ops-web/ui/copilot/index.html`.
- `server.mjs` new routes: `/api/mirror`, `/sentinal-copilot/` static,
  third landing tile.
- Restarted `sentinal-ops.service` (long-running process — required for
  new routes).

## Verified

- `GET /api/mirror` no-code → **401**; with `?code=` → 200 + real JSON.
- `GET /sentinal-copilot/index.html?code=` → 200.
- Public path `https://sentinal-systems.uk/ops/api/mirror` no-code → 401.
- Landing page (authed) shows OPS / ATLAS / COPILOT tiles.

Auth model unchanged: `OPS_ADMIN_CODE` in `/etc/sentinal-ops.env`,
`?code=` param plants `ops_code` HttpOnly cookie. Everything sits behind
the gate — the copilot panel inherited it for free since auth precedes
route dispatch.

## Caveat carried from handover

`usage.json` may show "no usage snapshot yet" until the running copilot
daemon's next hourly tick writes it (daemon predates `f0de4bc`;
auto-refreshes on shortcut launch or next tick). Expected, not a fault.
