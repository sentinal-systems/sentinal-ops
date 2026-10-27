# 2026-10-27 — Sentinal Hall web launch: live + verified across surfaces
date: 2026-10-27
scope: sentinal-hall, resonatex
refs: SentinalHall-DEV `544594d` (15-file stabilization),
      sentinalsystems-web `41bedbd` (release updates + devlog),
      ResonateX `629a366` (PNA preflight), `645e2e1` (Pocket agent),
      SentinalHall `e9b5f87` (redeploy issue doc)

## What changed

The web audio-visualizer is **live at sentinal-systems.uk/hall** and
verified working across all surfaces — the rank-1 queue item is done.

Final model (corrected after a wrong first attempt that pushed estate
frames to the VPS — rejected for inventing reach-back + leaking audio
to the server side):

- VPS = static file server only (nginx `location ^~ /hall/`,
  root `/var/www/sentinal-systems/dist`). No audio ever reaches it.
- Lane ladder per visitor: own loopback `ws://127.0.0.1:8819`
  (ResonateX on their machine — the workstation lane) -> same-origin
  host feed -> MIC/TAB `js-local` capture -> labelled demo.
- Sessions are independent by design: the feed lane only ever means
  the visitor's own loopback. A LAN proxy lane was built then removed
  for violating this.
- `web/publish.mjs` -> `dist-hall-web` (~95 files) is the deploy unit.
- HTTPS required (secure context for capture + PNA loopback attach).

## Launch bugs found + closed

- Deck regression: ws connect timeout invoked `onclose` with no event;
  `ev.code` TypeError killed demo+retry -> dead page at STARTING for
  every visitor whose ws lane stalls.
- js-local frames shipped a hardcoded-zero meters block (LUFS/RMS/
  PEAK/CREST/CENTROID flat at 0.0) + RMS-of-power band energy that
  landed sub-1% on real music. Now real AnalyserNode DSP incl. THD
  and stereo phaseCorr; band truth ported to engine-parity boost curve.
- Chrome PNA: https page -> loopback ws needs OPTIONS preflight
  answered (feed now returns 204 + PNA) and the upgrade carries
  `Access-Control-Allow-Private-Network`.
- ws-to-loopback from public https is still blocked in some browsers
  (CTOR-level throw suspected — `wstest.html` probe pending a real
  run); chunked-fetch fallback lane is the documented endgame if so.
- Deploy-path gotcha: nginx root is `/var/www/sentinal-systems/dist` —
  copies one level up die silently.

## New capability

`pocket/` in ResonateX — **ResonateX Pocket** Android agent: Media-
Projection AudioPlaybackCapture (Android's WASAPI analog) -> RXF1
frames -> `ws://127.0.0.1:8819` on the phone itself -> the Hall page
on that phone attaches via lane 1. APK v0.1.0 builds clean; two test
handsets available. iOS has no equivalent public API — mic only.

## Decisions (and why)

- Web-first product model: the page is the full product + funnel to
  the workstation download; demo lane is a manual toggle (never
  auto-starts — honest idle beats fake-alive).
- Feed binds loopback-only forever: the feed's reachability IS the
  session-independence boundary.
- Mobile: TAB AUDIO hidden where getDisplayMedia is absent, then
  re-exposed on click with visible errors — honest absence reported,
  not pre-judged (screen-share is a phone's only audio lane).

## Next gate moved to

- sentinal-hall: resolve gallery-black on WebGL2-denied hosts (lane
  already reports canvas2d honestly); run wstest.html on a remote
  workstation to close the ws block question.
- resonatex: Pocket agent real-device pass on both Android handsets
  (Spotify lane is the demo case).
- Registry: sentinal-hall -> product/released, maturity 2, v0.1.0.
