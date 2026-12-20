# Estate cleanup sequenced before RTXAV artistic retry

date: 2026-12-21
scope: estate queue
refs: sentinal-ops/queue.json

## Decision

Operator deprioritized the RTXAV artistic retry (was rank 1) in favor of
cleaning the rest of the estate first, returning to RTXAV with no overheads.

## Why (operator rationale, recorded verbatim in spirit)

The retry work was drifting further away from the brief of the retry itself.
Better to clear estate overhead first, then come back to it clean.

## Notes

- drift-from-brief is a scope-discipline signal, not a failure — the retry
  brief exists precisely to make the drift visible. it worked.
- the merge tooling bug found today (queue-reorder destructive transform)
  joins the cleanup class — estate maintenance is exactly this work.
- delegation recorded: operator delegated proposal-merge authority for
  routine estate maintenance to the agent this session.
