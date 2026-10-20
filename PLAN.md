# SENTINAL-OPS — Plan

**Repo:** `sentinal-ops` (its own product entry — the meta-layer, never a dependency)
**Status:** PLANNED → first build cycle
**Owner:** Sentinal Systems UK (operator: Harry)

---

## 1. What this is

The system of record + control surface for Sentinal Systems UK.

Today the company runs on: doctrine docs (real, but prose), repo state
(truth, but scattered), and the operator's head (the actual database).
That fails the way all single-brain systems fail — cold restarts lose
context, claims drift from reality, no agent can safely participate.

**sentinal-ops is the fix: the doctrine becomes the schema, the schema
becomes the system of record, and the record becomes the management
layer.** The same move PATCH-GRAMMAR made for mode authoring and
RESONATEX-SEAM made for the DSP feed — applied to the company itself.

This is a planning and tracking tool, not just a read-only registry:
every entity carries its gate, its version, and its place in the queue;
the ledger carries decisions; the index carries *where every artifact
physically lives* — so the umbrella exists in versioned files, not in
one head and scattered folders.

```
doctrine docs (exist) ──► doctrine/RULES.json (executable rules)
pipeline survey (exists) ──► registry/*.json (living entities)
session work (happens) ──► ledger/*.md (the decision record)
work to pull next ──► queue.json (ordered, operator-owned)
versions/releases ──► registry + git history (the in-house tracker)
proposals (any author incl. local AI) ──► validated ──► operator merges
                          │
                          ▼
                    DASHBOARD.md (generated — the console)
```

## 2. Why it's its own product entry

- It only **reads** contracts — the registry schema, the doctrine rules,
  the ledger format. It writes nothing into products.
- Doctrine separation holds: no product imports it; it imports nothing.
- Meta-layer by design, not a hidden dependency. If sentinal-ops died
  tomorrow, every product keeps working — the record is just stale.

## 3. Doctrine self-compliance (the founder's own bar)

This project obeys the bible it enforces:

| Rule | How sentinal-ops complies |
|---|---|
| Sovereign/local-first | Git-versioned files, zero runtime services. GitHub renders it; nothing requires GitHub. No telemetry, no phone-home, no external calls in checks. |
| Contract shared, impl sovereign | The registry schema + proposal schema + rules format ARE the contract. Any UI/agent may implement against them. |
| Honest degradation | Every check reports what it *proved* — `verified / unverified / absent`, never `assumed`. A project with no local path is `unverifiable`, not `failed`. |
| Operator supremacy | Proposals (human or AI) NEVER self-merge. The operator merges. Checks report; they don't enforce by force. |
| Deterministic/inspectable | Checks are pure PowerShell over JSON — rerunnable, diffable, no hidden state. Dashboard is generated text, not a live DB. |
| Fail closed | Malformed registry entry → that entity flags `invalid`, rest still render. Malformed proposal → rejected to `proposals/rejected/` with reasons, never half-applied. |
| Sealed/verifiable | Ledger entries are immutable append-only (edit = new entry superseding). Release facts carry hashes/tags, not adjectives. |
| Physical separation | Own repo. References other products by declared IDs/URLs only. |
| Engine/surface split | `checks/` is the engine (truth production); the dashboard/site/agent are surfaces (truth display). Surfaces may be replaced; the record persists. |
| No fake layers | `claims` fields require evidence (`last_release.tag`, hash, probe result) or they're `unverified` by definition. |

## 4. The record (schema v0.1)

One entity = one JSON file or array entry in `registry/`:

```json
{
  "id": "rtx-audio-visualizer",
  "name": "RTX Audio Visualizer",
  "lane": "product",            // product | pipeline | r-d | infra | private-rd | archived
  "cluster": null,              // show-control | local-ai | world-engine | monitoring | infra | game-tooling
  "state": "released",          // spike | r-d | pipeline | product | released | archived
  "maturity": 3,                // 1..3
  "summary": "...",
  "local_path": "C:\\...\\RTXAudioVisualizer",
  "repos": {"dev": "...", "public": "...", "sdk": "..."},
  "contracts_out": ["ANALYSIS-FEED", "PATCH-GRAMMAR"],
  "contracts_in": ["RESONATEX-SEAM"],
  "claims": {"modes": 84, "telemetry": "none"},
  "version": "1.1.0",
  "releases": [{"tag": "v1.1.0", "date": "2026-10-19", "zip_sha256": "94d6...", "commit": "9473f5c"}],
  "priority": 1,               // 0..3 — 0 = actively being pulled
  "next_gate": "...",
  "queue_ref": null,           // entry in queue.json, or null
  "artifacts": [],             // {"kind": "zip|doc|dataset", "path": "...", "sha256": "..."}
  "doctrine_notes": []
}
```

Field rules live in `registry/SCHEMA.md`; the checker enforces them.

## 5. Components

| Piece | Path | Job |
|---|---|---|
| Registry | `registry/*.json` | Living entity records (products + pipeline clusters + archived) |
| Queue | `queue.json` | The ordered pull-list: what gets worked next, ranked by the operator — replaces "what was next again?" |
| Rules | `doctrine/RULES.json` | Machine-checkable doctrine: required fields, state-transition evidence, endpoint allowlist, release-gate requirements |
| Checks | `checks/Invoke-DoctrineCheck.ps1` | Runs rules + verifies paths/artifacts exist → emits `DASHBOARD.md` + `status/status.json` |
| Ledger | `ledger/YYYY-MM-DD-slug.md` | Append-only session/decision log — the cold-resume substrate |
| Proposals | `proposals/inbox|merged|rejected/` + `proposals/SCHEMA.md` | Typed change requests (set-state, add-entity, set-next-gate, add-claim, queue-reorder) validated by `Invoke-ProposalCheck.ps1`; operator merges |
| Console | `DASHBOARD.md` (generated, committed) | The GitHub-rendered UI: lanes, compliance, queue, version table, ledger tail |
| CI | `.github/workflows/validate.yml` | Schema/proposal validation on push (optional; local probe checks stay local by nature) |

### In-house version/tracking model

Three cooperating layers — no separate VCS reinvention:

1. **Git history of this repo** IS the audit trail — every registry/queue
   change is a diff with an author and a reason.
2. **The ledger** records *why* — decisions, not just diffs.
3. **`releases[]` + `version` + `artifacts[]`** track shipped truth:
   tag, date, hash, commit. DASHBOARD renders a version matrix so "what
   is every product currently at" is one glance.

### The scatter fix

`local_path` + `artifacts[]` + `repos{}` means the registry doubles as
the **asset index** — every project's repo, working dir, and shipped
files have a declared home the checker verifies still exists. Something
saved to a random spot and forgotten becomes visible the next check run.

## 6. Phases

**P0 — the record is true** *(this cycle)*
- [ ] Registry seeded from SENTINAL-PIPELINE.md (products + viable
      pipeline entities + archived predecessors), each carrying
      `local_path`/`repos`/`artifacts` — the scatter-fix index
- [ ] SCHEMA.md + RULES.json written
- [ ] `queue.json` seeded with the current pull-list
- [ ] `Invoke-DoctrineCheck.ps1` runs clean, emits first DASHBOARD.md
      (lanes + compliance + version matrix + queue)
- [ ] Ledger seeded with the v1.1.0 cycle entry
- [ ] Proposal schema + validator live (inbox empty but armed)

**P1 — the loop breathes**
- [ ] First real proposal merged through the validator
- [ ] Checks run post-session as habit; DASHBOARD drifts with reality
- [ ] CI validation on push

**P2 — surfaces**
- [ ] Read-only console UI (site sibling or local tool — decide when needed)
- [ ] Ingestion scanner (the manual survey becomes repeatable:
      dir→registry-candidate→operator adjudicates)

**P3 — AI lane**
- [ ] Local model proposes registry/ledger updates through the validated
      inbox — Patch-Bay-style bounded participation

## 7. Scope boundary (planning IS in scope — bounded)

**In:** entity registry, gates + priorities + the ordered queue, version/
release tracking, artifact location index, the decision ledger,
proposal flow, doctrine checks.

**Out:** tickets/epics/sprints, time estimates, dependencies graphs,
calendar views — that's PM SaaS territory and this stays a record-
centric tool. Also out: databases, services, enforcement-by-force
(checks report; the operator decides), and any write into product repos.
Cluster F records stay lane `private-rd`: tracked for completeness,
never projected publicly.

## 8. Done looks like

`Invoke-DoctrineCheck.ps1` runs → DASHBOARD.md renders the whole
ecosystem with honest per-entity status → any agent (or you, cold)
reads DASHBOARD + last ledger entries and knows exactly where every
product stands and what the next gate is — **without asking your brain.**
