# Registry Schema v0.1

One entity per project/product. Entities are grouped per lane file
(`products.json`, `cluster-a..f.json`, `archived.json`) — arrays of
objects. The checker (`checks/Invoke-DoctrineCheck.ps1`) enforces this.

## Required fields

| Field | Type | Rule |
|---|---|---|
| `id` | string | kebab-case, unique across all files, never changes |
| `name` | string | display name |
| `lane` | enum | `product` \| `pipeline` \| `r-d` \| `infra` \| `private-rd` \| `archived` |
| `state` | enum | `concept` \| `spike` \| `r-d` \| `pipeline` \| `product` \| `released` \| `archived` |
| `maturity` | int | 1–3 (★ count) |
| `summary` | string | one line — what it is, honestly |
| `next_gate` | string | the concrete next action; `"none"` allowed |

## Optional fields

| Field | Type | Rule |
|---|---|---|
| `cluster` | enum\|null | `show-control` \| `local-ai` \| `world-engine` \| `monitoring` \| `infra` \| `game-tooling` |
| `local_path` | string\|null | declared home dir; checker verifies it exists |
| `repos` | object | `{dev, public, sdk}` — GitHub repo names or null |
| `contracts_out` | string[] | contract docs this entity owns/emits |
| `contracts_in` | string[] | contracts it consumes |
| `claims` | object | factual claims — each must be checkable or it is `unverified` |
| `version` | string\|null | current semver-ish label |
| `releases` | array | `{tag, date, zip_sha256?, commit?}` — append newest last |
| `priority` | int | 0–3; 0 = actively being pulled |
| `artifacts` | array | `{kind, path, sha256?}` — shipped files/datasets' declared homes |
| `parent` | string\|null | id of owning entity (e.g. a feature inside a product) |
| `class` | enum\|null | `engine` \| `surface` \| `contract` \| `module` \| `consumer` — DOCTRINE §6 product class; **required when `state` is `product` or `released`** — ambiguity about class means the product isn't designed yet |
| `public` | bool | default true for products; `private-rd` must be false |
| `doctrine_notes` | string[] | open doctrine findings |
| `delivery` | enum\|null | `local-first` \| `self-hosted` \| `saas` — descriptive only, never a maturity gate (DRAFT-delivery-and-deps, ratified 2026-12-13) |
| `ambition` | string\|null | the ceiling - the vision as dreamed, honest even when grandiose. distinct from `summary` (what it IS) and `state` (where it IS). ambition vs reality is a declared axis, never a hidden gap |
| `deployments` | array | `{kind, ref, evidence}` — declared operational surfaces; `kind`: `vps-service` \| `static-site` \| `domain` \| `app-store` \| `remote-repo`. **Never raw IPs — hostnames only.** Non-empty deployments + `local_path: null` = `remote-declared` entity (coverage is remote, not missing) |
| `deps_external` | array | `{name, required, rail?, degrades}` — declared third-party service consumption. `required: true` forbidden unless `rail: "commercial"` (billing/payments — nobody self-hosts card processing); everything else must degrade honestly |

## State-transition evidence

- `released` requires non-empty `releases[]` with a tag.
- `product` requires `repos.dev` or `local_path` or non-empty `deployments[]`.
- `product`/`released` require `class` — the §6 architectural class is part of being a product.
- `private-rd` entities must set `public: false` — never projected
  to public surfaces.

## Fossil-class entities (ratified 2026-12-25)

Entities whose truth is evidence-links, not living trees: crash-lost,
log-fossil, or recording-only projects that shaped the estate. Enrolled with
`local_path: null`, empty repos, and `artifacts[]` carrying evidence kinds
(dossier, build-log, oracle-recordings, retry-chain-fossil...). The unicorn
(av-unicorn) is the pilot. Fossils are first-class history: superseded-or-not,
their lessons are estate canon, and the registry must have a shape for them.
