# Discord digest split — daily summary + hourly shout lane

**Date:** 2026-12-26
**Scope:** sentinal-ops/tools/discord-digest.mjs, VPS systemd units

## What changed
The hourly digest ("post on any change") was posting routine work churn.
Operator directive: once-a-day averages + an immediate shout lane for
tampering/violations only.

- `discord-digest.mjs` now takes a mode flag:
  - `--daily` — full 24h summary (traffic, downloads, services, ops
    registry, repo drift, top pages). Always posts; mentions only on
    warnings.
  - `--alert` — hourly check, posts ONLY on shout conditions:
    - service down (sentinal-globe / sentinal-ops / sentinal-systems-api / nginx)
    - failed admin logins since last check (`authFailures` in data.json)
    - new security-kind copilot findings (kinds matching
      `violation|tamper|integrity|check-error|auth|injection`,
      deduped by signature in state file)
    - stale ops publish (>48h)
  - Repo drift REMOVED from the alert lane — it is work churn, not a
    violation. Still reported in the daily digest.
- Old change-detection churn (download deltas, entity counts, heartbeats)
  removed entirely — the daily post IS the summary now.

## VPS units
- `sentinal-discord-digest.timer` — OnCalendar `*-*-* 09:00:00` UTC,
  service runs `--daily`.
- `sentinal-discord-alert.timer` + `.service` (new) — OnCalendar hourly,
  runs `--alert`.

## Bugs caught during verify
- `--alert` vs `alert` argv compare — first alert run posted a daily
  embed. Fixed (`/^--?alert$/`).
- First alert run shouted on repo drift (13 dirty > 10) — the exact
  churn class being eliminated. Removed from alert lane.

## Verified
- `sentinal-discord-alert.service` manual run: "alert check clean —
  staying quiet" (204 path exercised, dedupe state persisted).
- Timers armed: alert next run 22:00 UTC; daily next run 09:00 UTC.

## Tunables (env, /etc/sentinal-discord.env)
- `DIGEST_AUTH_BURST_MINUTES` (70), `DIGEST_ALERT_KINDS` (regex source),
  `DIGEST_STALE_PUBLISH_HOURS` (48), `DIGEST_DIRTY_WARN_REPOS` (10).

## Addendum — staff chat surfaced in the daily post
Chat is in-memory only in the API (by design — restart clears it), so
the digest can't read it from disk. Instead it logs in via the API as
the dev-role `telemetry` user (`DIGEST_STAFF_USER/PASS` in
/etc/sentinal-discord.env) and GETs /admin/chat. Daily embed now has a
"Staff chat" field: 24h count, per-sender breakdown, last message stamp.
No message text leaves the box — sanitized egress preserved. Skips
silently if creds absent. Verified end-to-end: `daily posted (204)`
with the field populated. Note: service restart clears chat — "unread"
evaporates with the process; inherent to the in-memory design.
