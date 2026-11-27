# 2026-11-27 — Discord digest, security hardening, unledgered infra catch-up

## Decision
Backfill entry — several live-infra changes shipped today without
same-day ledger notes. Recorded here in one entry; the rule going
forward is: **any change to live VPS/site state gets a ledger entry
the same day**, same as doctrine/storage amendments. Live ops work is
not exempt from the record.

## What shipped

### Discord ops digest (new live infrastructure)
- `tools/discord-digest.mjs` in this repo — reads `dist-ops-web/data`,
  `/var/lib/sentinal-systems-api/data.json` downloads, and nginx
  `access.log`; posts a sanitized embed to the staff Discord channel.
- `sentinal-discord-digest.service` + `.timer` on the VPS —
  `OnCalendar=hourly`, posts only on signature change (ops publish
  timestamp, entity counts, download tail) or on health warnings;
  once-per-24h heartbeat so silence is never ambiguous.
- Webhook URL + `DISCORD_MENTION_IDS` live in
  `/etc/sentinal-discord.env` (chmod 600) — env-file only, never
  committed. Mentions ping on change/alert posts, heartbeats silent.
- Embed includes service health (globe/ops/api/nginx), traffic rollup,
  downloads, ops entity counts. Red + warnings on service-down or
  ops publish stale >48h.
- Purpose: second admin gets the ops view inside Discord — no panel
  login needed; VPS-side only, works while the owner PC is off.

### Website deploys (site repo, committed there)
- Semi to Stage launch: `/product-4` page + nav tab + downloads
  (installer/portable in `public/downloads/`, checksums, GitHub
  mirror), `/stage/` static web build on the VPS.
- Nav reordered — site | products | web builds | admin, visual
  dividers. FAQ + Pipeline synced to registry truth.
- Temp codesurfer-mobileide.apk admin link removed (file + button).

### Security pass (nginx, verified live)
- Dropped TLSv1/TLSv1.1 server-wide → TLSv1.2/1.3 only (verified
  TLS1.1 handshake refused).
- Added HSTS `max-age=63072000; includeSubDomains` on main site +
  globe.
- Restored security headers inside `= /index.html` and the asset-regex
  block — `Cache-Control` overrides were silently killing all
  inherited headers on those responses; SPA shell now carries CSP.
- Globe domain gained nosniff + Referrer-Policy + HSTS (no CSP/frame
  rules — Cesium loads external tiles; strict CSP would break it).
- Audited: `:8080` binds 0.0.0.0 but ufw drops external (401s anyway);
  `/ops/` 401 anon; SSH key-only; fail2ban + unattended-upgrades on;
  env files 600/640.

### Globe fix — plugin activation race
- Commit `120e90f` in osint-sentinel-workstation DEV: `activate()` now
  awaits `plugin.register()` and retries failed activations with
  backoff (1.5s/4s). Root cause of "modules fail first load, work
  after toggling" on the hosted globe — async register raced the
  web-api bridge; unhandled rejection left plugins half-initialised.
- Deployed via hosted-globe lane (`RELEASE-CYCLE.md`); `out.old`
  retained on VPS as rollback.

## Caveats
- `dist.old` (1.6 GB) + `out.old` (37 MB) retained on VPS as rollback
  copies — reclaim once current state is verified stable.
- The digest only *posts* — it's notifications, not the record. `/ops/`
  remains the queryable surface.
- Nord Meshnet noted as the private-link option for the pending
  always-on Dell micro node (~1 month out); public ingress stays on
  the VPS regardless.
