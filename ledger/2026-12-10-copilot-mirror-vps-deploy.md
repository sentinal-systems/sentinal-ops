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

## Follow-up (same day): usage snapshot landed

Second pull brought `cf150eb` + `5b5b56b` — the hourly tick wrote
`usage.json` and a fixup cleared stray merge markers in it. mirror.json
now carries all three keys: `findings`, `usage` (dispatches_total,
sessions, messages, top_tools, avg_latency_ms), `journal`. Service
re-restarted; `/api/mirror` + panel re-verified 200 authed, 401 anon.
The "no usage snapshot yet" caveat is resolved — the panel is fully
populated, not just scaffolded.

## Fix (same day): CSP blocked the panel's inline script

Panel rendered its shell but every section stayed on "loading…": the
ops surface inherits the site's CSP (`script-src 'self'`, no
'unsafe-inline'), so the page's inline `<script>` never executed —
same failure mode as the media watch page's earlier note. ops/atlas
panels were unaffected (external `renderer.js`/`web-bridge.js`).

Fix: extracted the script to `web/copilot.js` (+ publish.mjs copies it
to `ui/copilot/copilot.js`), page now loads it via `<script src>`.
Deployed 4f647df → verified `/ops/sentinal-copilot/copilot.js` 200 and
index.html carries zero inline scripts. Lesson repeated: any new
ops-surface page must use external JS, never inline `<script>`.
