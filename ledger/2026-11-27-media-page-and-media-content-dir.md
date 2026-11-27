# 2026-11-27 — Public /media page + media-content outside dist

## Decision
Archived YouTube episode went public as a site page, with media
files moved OUT of dist so deploys can't wipe them.

## What shipped
- `src/pages/Media.tsx` — public `/media` route + "Media" nav tab
  (site group, after Policies). Custom player: seek with buffered
  display, speed cycle, volume/mute, fullscreen, keyboard shortcuts
  (space/k/m/f/arrows). Video streams via HTTP range requests.
- `location ^~ /media/` → `alias /var/www/media-content/` in
  sites-enabled (the LIVE config — discovered sites-available is a
  stale copy; the enabled file is authoritative). Repeated security
  headers per location-level inheritance rules; no CSP (watch page
  uses inline script).
- `/var/www/media-content/` holds the mp4 + standalone watch page
  (upgraded to the same custom player; links back to /media).
  `/media/` root serves a redirect stub to `/media`.
- `/media` deliberately NOT in prerender routes — a prerendered
  `dist/media/` dir makes nginx 301 `/media`→`/media/` which loops
  with the alias. Route renders client-side only. Cost: no
  prerendered SEO for this page — acceptable, it's a player.
- Codec checked: h264 1080p + opus-in-mp4 (fine on Debian/Chromium;
  older Safari may get silent audio — AAC transcode is the fix if
  iOS users hit it).

## Caveats
- Public nav tab means the episode is site-discoverable — owner's
  call, flagged the YouTube-content caveat.
- `sites-available/sentinal-systems` is stale vs sites-enabled —
  future nginx edits must target the enabled file (or symlink it).
- Video codec is opus audio; an AAC sidecar transcode is the known
  fix for legacy Safari silence if it ever matters.
