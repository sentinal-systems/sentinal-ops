# Chazza credential reset + cross-estate onboarding doc

**Date:** 2026-12-26

## What changed
- `Chazza` staff password reset on the VPS (`/etc/sentinal-systems-api.env`
  STAFF_CREDENTIALS, scrypt hash replaced in-place via node script —
  shell $-expansion corrupted two earlier attempts; hash+params must be
  written with no shell interpolation in the path). Login verified 200
  via the real /api/auth/login endpoint. Role: admin.
- New doc `CROSS-ESTATE-WORKING.md` — second-operator onboarding:
  identities/roles, surfaces (admin dashboard, /ops/ tiles, Discord
  lanes), estate layout, the 8 working rules (branch model, two-writer
  git, ledger rule, queue.json, journal, CSP trap, push-only outward,
  stale-shown-never-hidden), lane ownership, incident basics.

## Verify
- `POST /api/auth/login` Chazza → 200, session cookie issued.
- Note for future credential work: `node index.js --hash <pw>` on the
  VPS is the canonical minter — it produces the exact format
  verifyPassword parses (salt stored as hex STRING, scrypt keylen 32).
