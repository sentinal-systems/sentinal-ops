# DRAFT — delivery model & external-dependency declaration

**Status:** RATIFIED 2026-12-13 — operator answers incorporated, enacting
**Date:** 2026-12-13 → ratified 2026-12-13
**Touches:** registry/SCHEMA.md, doctrine/RULES.json, checks/Invoke-DoctrineCheck.ps1,
copilot handlers (github-gaps, estateDrift), Sentinal-Doctrine (canon amendment)

## The friction, stated precisely

The estate's truth model is **local-path-centric**. Every honesty
mechanism assumes a product's canonical home is a directory on this PC:

- `product-has-home` requires `repos.dev` or `local_path`
- `local-path-exists` verifies declared homes on disk
- atlas/index/drift measure *local filesystem* coverage
- `github-gaps` treats "remote-only" repos as estate gaps (standing ×28)

A SaaS-shaped product — canonical code on a remote, deployed to a service,
no local checkout — has **no honest way to declare "this exists and is
healthy."** It either fakes a `local_path` or accumulates unverifiable/
drift noise. `sentinal-web` is the live proof: deployed on the VPS, and
its `next_gate` literally asks for "deploy details as evidence" because
the schema has nowhere honest to put them.

The doctrine itself is already correct — "local-first over cloud-first",
"cloud is a tool, never a foundation", "does not need the cloud". The
instrumentation just can't *see* the shape doctrine permits.

## The key distinction

**SaaS-delivery ≠ SaaS-dependency.**

- **Delivery model** — how the product reaches users: `local-first`,
  `self-hosted`, `saas`. Self-operated hosting (our VPS) is sovereign
  and doctrine-clean. This is a *descriptor*, never a gate.
- **Dependency class** — what the product *consumes that we don't
  operate*: auth0, stripe, twilio, hosted APIs. THIS is the axis
  doctrine actually cares about — local-first means core function
  survives their absence.

A `saas` flag that caused violations would be wrong for exactly the
reason the operator named: it punishes the delivery shape instead of
the dependency shape. What should be flagged is *hidden third-party
dependency*, not *hosting*.

## Proposed schema additions (all optional, all declarative)

### `delivery` — enum, descriptive only

| Value | Meaning |
|---|---|
| `local-first` | runs fully on operator hardware; network optional |
| `self-hosted` | runs on infrastructure we operate (VPS etc.) |
| `saas` | multi-tenant hosted service we operate |

Absent = undeclared (not a violation — maturity signal only).

### `deployments[]` — declared operational surfaces

```json
"deployments": [
  { "kind": "vps-service", "ref": "sentinal-web.service @ 217.160.156.197",
    "evidence": "systemctl status sentinal-web — active since ..." },
  { "kind": "domain", "ref": "https://...", "evidence": "..." }
]
```

`kind` enum: `vps-service` | `static-site` | `domain` | `app-store` |
`remote-repo`. Each entry carries `ref` + `evidence` — claims need
evidence, same rule as `releases[]`.

### `deps_external[]` — declared third-party consumption

```json
"deps_external": [
  { "name": "stripe", "required": true,  "degrades": "billing unavailable — core scan still runs" },
  { "name": "ollama-cloud", "required": false, "degrades": "FTS-only recall" }
]
```

`required: true` = core function breaks without it. `required: false` =
degrades honestly (the §9.6 maturity rule applied to business deps).

## Proposed rule changes

| Rule | Change |
|---|---|
| `product-has-home` | accepts `repos.dev` OR `local_path` OR non-empty `deployments[]` |
| `local-path-exists` | unchanged — but entities with `local_path: null` + `deployments[]` get verdict `remote-declared`, not unverifiable |
| **NEW** `external-deps-declared` | any entity whose summary/contracts mention hosted consumption must list it in `deps_external` — honesty rule, checker can't fully verify, flags for review |
| **NEW** `local-first-integrity` | `delivery: local-first` forbids `deps_external[].required: true` — local-first means core survives without third parties. `self-hosted`/`saas` may have required deps *only if the dep is on infrastructure we operate* (which is not `deps_external` at all — self-operated VPS services aren't external) |
| `released-has-evidence` | unchanged; `deployments[]` may supplement release evidence for hosted products |

## Instrumentation changes

- **github-gaps**: repos matching a declared `deployments[].kind:
  remote-repo` or `repos.*` are not gaps even without local checkout —
  "remote-declared" is a state, not a gap
- **estateDrift**: entities with `local_path: null` skip index/atlas
  comparison entirely → verdict `remote-declared` (informational, not
  flagged). Entities WITH local_path unchanged.
- **atlas**: remote-declared entities get a row noting
  `coverage: "remote"` rather than scanning nothing.

## Migration (first pass)

- `sentinal-web` → `delivery: self-hosted`, `deployments: [vps-service
  sentinal-web.service]`, `deps_external: []` — proves the shape
- `sentinal-systems-website` → same pattern
- `osint-sentinel-workstation` → `delivery: local-first` (it already is)
- Everything else: undeclared = fine, backfill lazily via proposals

## Non-goals

- No billing/metering model — that's product work, not registry shape
- No enforcement that `saas` products must use our VPS — delivery is
  descriptive; sovereignty is enforced by `deps_external`, not `delivery`
- No auto-violation for missing `delivery` — undeclared is honest
  "not yet classified," same as `cluster: null`

## Operator rulings (2026-12-13)

1. **`delivery` is purely descriptive** — axis/filter in the portal,
   never a maturity gate. A local-first CLI and a SaaS web product can
   both be 100% mature.
2. **`deps_external.required: true` allowed for non-core commercial
   rails** (billing/payments — nobody self-hosts card processing), while
   **core product function must degrade gracefully** without third-party
   APIs. Commercial viability without compromising operational
   independence.
3. **Canon line approved verbatim:** *"Hosting is a delivery choice;
   dependency is a sovereignty question. We host our own SaaS; we do not
   silently consume others'."* — fits DOCTRINE.md.
4. **Security hygiene:** never raw IPv4 in registry/deployments — use
   hostnames (e.g. `sentinal-systems.uk`). Mirrored/public registry
   files must not expose server IPs.
