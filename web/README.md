# Ops Web — read-only remote surface

Admins reach the estate through the VPS without the VPS ever holding
the estate's keys. The pattern is the repo-model's own: the outside
surface only ever sees *published, verified* state.

```
estate (local)                     VPS
┌─────────────────────┐   scp    ┌──────────────────────────┐
│ node web/publish.mjs│ ───────► │ node web/server.mjs      │
│  → web/dist-ops-web │          │  serves /sentinal-ops +  │
│   (data + console   │          │  /sentinal-atlas + APIs  │
│    static files)    │          │  behind OPS_ADMIN_CODE   │
└─────────────────────┘          └──────────────────────────┘
```

Ops/Atlas consoles are pure read surfaces — `collectState()` and
`collectAtlas()` just read the repo JSONs — so publishing them is a
copy, not a port. `web-bridge.js` (in each console dir) swaps the
Electron IPC global for `fetch()` when the page is served over HTTP;
mutating actions (scans, doctrine checks, exports) return honest
"view-only" stubs — the remote surface never acts on the estate.

## Publish (estate side)

```sh
cd sentinal-ops
node web/publish.mjs            # writes web/dist-ops-web/
node web/publish.mjs --redact   # also strips local_path fields
scp -r web/dist-ops-web user@<vps>:~/
```

Repo paths default to the standard estate layout; override with
`OPS_REPO` / `ATLAS_REPO` env vars.

## Serve (VPS side)

```sh
OPS_ADMIN_CODE=<secret> node web/server.mjs --data ~/dist-ops-web --port 8080
```

Then `https://<vps>:8080/?code=<secret>` → landing page with links to
both consoles. The code plants a session cookie so console assets load;
without it every route is 401. Unset `OPS_ADMIN_CODE` → a random code
is generated per start and printed once.

## Keeping it fresh

Publish is a snapshot, not a feed. Cron/Task-Scheduler the publish +
scp on the estate whenever you want remote state refreshed. Doctrine:
stale published truth is labelled (landing page shows publish time);
it never pretends to be live.

## Notes

- No POST routes exist. The server cannot touch the estate.
- TLS: put it behind the VPS's existing reverse proxy/Caddy/nginx —
  the server itself is plain HTTP on localhost-friendly ports.
- local_path values reveal drive layout — fine for admins; use
  `--redact` if the surface ever widens.
