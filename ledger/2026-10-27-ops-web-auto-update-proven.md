# 2026-10-27 — ops-web auto-update chain proven in production

## Decision
The committed-bundle pull model is the deployment mechanism for the
ops remote surface. `web/dist-ops-web` is versioned truth; the VPS is
pull-only (`sentinal-ops-pull.service`, 5-min timer -> /opt/sentinal-ops);
`server.mjs` reads the dist per request so pull == live, no restart.
Standing rule: `pwsh tools/ops-sync.ps1` after any ops/atlas change.

## Evidence (proven end-to-end, same day)
- Full chain run: atlas rescan 129 entities -> publish -> push
  (`ed864f4`) -> VPS pull -> live panel.
- Production bug found THROUGH the chain: `console/web-bridge.js` in
  both repos lacked the base-path prefix — tiles fetched /api/state at
  site root instead of /ops/api/state. Fixed (`b2b49ef` ops,
  `93b7793` atlas), pushed, pulled, live — no server restart.
- Chain defect fixed same session: ops-sync.ps1 now pushes atlas
  (scan commits were stranded ahead-of-remote, `cd4da6b`).

## Invariants
- VPS: outbound-pull only. No inbound listeners added, nothing
  reaches back to the estate, no runtime processing on the box.
- Pull is --ff-only: repo is truth, not the box.
- Freshness is visible: landing page shows PUBLISHED UTC stamp;
  it must match web/dist-ops-web/data/published_utc.txt.
