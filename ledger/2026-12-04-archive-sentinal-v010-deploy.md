# Archive Sentinal v0.1.0 — public launch deploy

**Date:** 2026-12-04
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

## SEO/GEO realign (same day, post-launch)

After a search-engine check showed `/product-5` + `/archive/` not yet
indexed, the SEO surface was audited and realigned:

- **Canonical/redirect mismatch fixed:** nginx 301s bare `/product-N`
  to `/product-N/`, but canonicals + og:url declared the bare URL —
  canonicals must never point at redirects. All 11 Seo call sites now
  use trailing-slash paths. `/media` stays bare (its SPA route only
  exists unsuffixed; `/media/` is the nginx media-content alias).
- **sitemap.xml:** `/product-5` had a *future* lastmod (2026-12-05) —
  corrected; `/archive/` added (0.7/monthly, matching /stage/); all
  locs updated to the actually-served trailing-slash URLs.
- **nginx:** `location = /media/ { return 301 /media; }` — bare
  `/media/` previously fell into the media-content alias and 403'd.
- **robots.txt:** already GEO-aligned (explicit Allow for GPTBot,
  ClaudeBot, PerplexityBot, OAI-SearchBot, Google-Extended etc.) —
  no change needed.
- FAQ JSON-LD, SoftwareApplication+Offer+Organization JSON-LD on
  product-5, OG/twitter tags — all already correct.

Note: ledger originally misdated 2026-11-27 (carried over convention
from the previous thread's ledgers); this work actually ran 2026-12-04.
Renamed the file to match.

What search engines still need: Google's index will pick these up via
the corrected sitemap (declared in robots.txt); there's no sitemap-ping
endpoint anymore — submission happens through Search Console, which is
a human-console step, not a deploy step.
