# Ledger — the decision record

Append-only. One file per session/decision:
`YYYY-MM-DD-<slug>.md`. To amend: write a *new* entry citing the old —
never edit history (the doctrine's sealed-record rule).

## Entry format

```
# <title>
date: YYYY-MM-DD
scope: <entity ids touched>
refs: <commits, releases, docs>

## What changed
## Decisions (and why)
## Next gate moved to
```

Cold-resume protocol: read `DASHBOARD.md`, then the newest 3–5 entries.
That IS the state of the company — nothing else is authoritative.
