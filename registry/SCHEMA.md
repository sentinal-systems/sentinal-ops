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
| `state` | enum | `spike` \| `r-d` \| `pipeline` \| `product` \| `released` \| `archived` |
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
| `public` | bool | default true for products; `private-rd` must be false |
| `doctrine_notes` | string[] | open doctrine findings |

## State-transition evidence

- `released` requires non-empty `releases[]` with a tag.
- `product` requires `repos.dev` or `local_path`.
- `private-rd` entities must set `public: false` — never projected
  to public surfaces.
