# Proposal Schema v0.1

The AI-safe change lane — Patch Bay pattern applied to the company
record. A proposal is typed, bounded, validated. **Nothing self-merges;
the operator merges.**

Drop a proposal JSON in `proposals/inbox/`. Run
`checks/Invoke-ProposalCheck.ps1`. Valid → `merged/` after operator
review; invalid → `rejected/` with reasons (corrective feedback —
a local model can self-repair against it).

## Shape

```json
{
  "proposer": "ollama:qwen2.5-coder:7b | human:name | agent:devin",
  "date": "2026-10-19",
  "target": "rtx-audio-visualizer",
  "rationale": "why this change, in one line",
  "actions": [
    {"type": "set-state", "value": "released",
     "evidence": {"tag": "v1.1.0", "sha256": "..."}},
    {"type": "set-next-gate", "value": "..."},
    {"type": "queue-reorder", "queue": [{"entity": "...", "rank": 1}]}
  ]
}
```

## Action types

| Type | Payload | Guards |
|---|---|---|
| `set-state` | `value` (state enum) | `released` requires `evidence.tag`; `archived` requires `rationale` ≥ 20 chars |
| `set-next-gate` | `value` (string) | non-empty |
| `set-summary` | `value` (string) | ≤ 300 chars |
| `set-priority` | `value` (int 0–3) | — |
| `add-entity` | `entity` (full object) | must satisfy registry SCHEMA; id must not exist |
| `add-claim` | `key`, `value` | key must be factual/verifiable; endpoints must be localhost-only |
| `add-release` | `release` object | requires `tag` + `date`; bumps `version` if given |
| `queue-reorder` | `queue` array | all entity ids must resolve |
| `add-note` | `value` (string) | appends to `doctrine_notes` |

## Hard rules

- `target` must be a real entity id (except `add-entity`, which creates).
- No action may set `public: true` on a `private-rd` lane entity.
- No action may delete an entity — archival goes through `set-state`.
- `proposer` is mandatory and honest — an AI claiming human authorship
  is a doctrine violation, flagged to the operator.
