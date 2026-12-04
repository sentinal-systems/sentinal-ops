# Archive Sentinal v0.1.0 — public launch deploy

**Date:** 2026-11-27
**Type:** live deploy + site cohesion pass

## What shipped

Archive Sentinal v0.1.0 went live as product-5, executed from the
`archive-sentinel/docs/VPS-DEPLOY.md` runbook (commit `feb449d`).

- Website repo: `1ed36ce` (product page + sealed downloads) then `a75244d`
  (cohesion pass) pushed to `sentinal-systems/sentinalsystems-web-current` master.
- Rollback `dist.bak-*` taken on VPS before swap; dist scp'd + swapped.
- Setup + portable exes sha256-verified against MANIFEST before going live
  (manifest lists uppercase hashes).
- nginx: `/archive/` 404 stub replaced with alias to
  `/opt/archive-sentinel/web/dist-archive-web/`; `/api/archive/` proxies to
  `archive-proxy.service` on `127.0.0.1:8790` (read-only Wayback forwarder,
  allowlist `/cdx/` + `/web/` only).
- `archive-proxy.service` + `archive-sentinel-deploy.timer` active+enabled.

## Cohesion gaps fixed (the "dev build" leftovers)

The lazy first pass left product-5 out of every surrounding surface —
only the product page and sitemap existed. Fixed:

- `Faq.tsx`: dedicated "What is Archive Sentinal?" entry + product lists
  in the intro and platforms answers updated.
- `Pipeline.tsx`: "Shipping now" CTA row gained the `/product-5` button.
- `Home.tsx`: Downloads quick-card copy + Seo description now list it.
- `public/llms.txt`: product bullet + Facts-for-citation line.
- `public/llms-full.txt`: full product section after Semi to Stage.

## Verified live

- `/product-5/` 200, prerendered title OK; `/archive/` 200.
- `/api/archive/cdx/search/cdx` returns real Wayback JSON through nginx.
- Downloads serve 206 range requests; FAQ JSON-LD includes the new entry.
- Web build limitations documented in runbook stand: no disk cache, no YT
  aliases, heuristic LLM, minified-not-obfuscated.

## Gotcha for next time

The proxy allowlist is path-prefix based (`/^\/cdx\//`) — a test against
bare `/api/archive/cdx?...` returns `forbidden` by design, not a failure.
Correct probe: `/api/archive/cdx/search/cdx?url=...&output=json`.
