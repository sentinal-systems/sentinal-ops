# 2026-11-23 — Sentinel globe update committed to DEV (Overpass rework + blend overlay)

## Decision
Batch of workstation changes committed and pushed to DEV `main` as
`0344d86` later the same day. Nothing built for prod or deployed yet —
deploy contract (committed bundle → VPS pull → serve) means the VPS
still runs the previous build until the hosted-globe lane runs.

## Process note
First ops-sync ran while the batch was still uncommitted; registry,
ledger, and atlas snapshot were updated afterward to reflect the
commit. Correct order for future batches: commit → ops-sync → deploy.

## What staged
- Shared Overpass transport (`src/main/services/overpass.ts`): concurrent
  mirror fan-out, single hard deadline, `SENTINEL_OVERPASS_URLS` /
  `SENTINEL_OVERPASS_TIMEOUT_MS` env overrides; rejects HTML/non-JSON/
  error-JSON bodies. Migrated water, roads, infrastructure, history,
  rail, subsurface services.
- Plugin-visible errors: water/roads set `status:'error'` + `lastError`
  instead of silent/HTML failures — fixes the hosted OSM overlay HTML
  error the owner reported.
- Blend imagery slot: second layer above base, provider picker
  (Esri/GIBS/Wayback) + independent opacity (`LayerPanel.tsx`).
- Stable imagery ownership: Globe-owned layers tracked by ref; plugin
  imagery no longer reordered/destroyed on base swaps.
- BBox selection outline-only (polyline, no fill — fill was polluting
  hillshade).
- GIBS catalog: dead `sentinel-2-mosaic` → `landsat-weld-bands-157`;
  added snow/SST/chlorophyll/OPERA surface-water layers.
- Web shim: auth banner deferred to DOMContentLoaded.

## Verified (2026-11-23, dev machine)
`tsc --noEmit` clean; `npm run build` + `build:server` pass; headless
server on :9777 serves `/globe/` + `/web-api.js`; water fetch returned
134 real features via `/rpc`; roads fetch fails closed in ~15s with
per-endpoint causes.

## Deployed same day (hosted-globe lane)
- `build:prod` (obfuscate main+preload) + `build:server` on `0344d86`
- `sentinal-globe` restarted; `/health` ok v0.2.0/47 methods;
  `globe-qTNFMyqR.js` (5,321,234 B) verified serving on
  globe.sentinal-systems.uk; `SENTINEL_OVERPASS_URLS` present in the
  deployed bundle; RSS baseline ~215 MB; `out.old` kept as rollback.
- Independently re-verified from estate: asset 200 + health ok.

## Caveats carried forward
- Public Overpass mirrors intermittently unhealthy from dev network
  (502/504/timeouts; private.coffee intermittent). Hosted fix = pin a
  VPS-reachable mirror via `SENTINEL_OVERPASS_URLS`, not code.
- TomTom traffic intentionally OFF on hosted site — `TOMTOM_API_KEY`
  stays out of `sentinel.env`; plugin reports missing-key by design.
- VPS changeover doc written: `Sentinal Systems - Server Docs/CHANGEOVER.md`
  (OPS-STATUS.md + WHATS-DONE.md pending sections updated to match).
