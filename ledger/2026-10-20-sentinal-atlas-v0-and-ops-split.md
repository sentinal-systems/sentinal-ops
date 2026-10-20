# Sentinal Atlas v0 — sovereign repo split, treemap, exports
date: 2026-10-20
scope: sentinal-atlas, sentinal-ops (meta)
refs: sentinal-ops@9f71961/2ab3739, sentinal-ops-ATLAS@fc9197e/62b2111 + export commit

## What changed
- Atlas split out of sentinal-ops into its own repo `sentinal-ops-ATLAS`
  (sovereign product; ops stays the system of record it reads via `ops.config.json`).
- Scanner reworked: pruned recursive walk (no .git/node_modules/bin/obj descent),
  per-entity `PROGRESS n/total id` stdout lines, snapshots + latest.json in its own repo.
- Atlas console: nested squarified treemap (groups → entities → scanned top dirs),
  lane colours, `(unregistered content)` leaves exposing registry coverage gaps,
  drill-down + breadcrumb, ctrl-wheel zoom, scrollable entity table, detail pane
  (top dirs / extension mix / git state / newest), contract edges, snapshot deltas.
- Both consoles gained an EXPORT button → `exports/<timestamp>/` with REPORT.md +
  raw JSON copies. exports/ gitignored (derived artifacts).
- Registry: sentinal-atlas entity updated — state r-d, maturity 2, local_path +
  dev repo set. Ops-side Atlas tab/scanner/snapshots removed.

## Decisions (and why)
- Atlas is sovereign, not a console tab: doctrine says products don't depend on
  ops internals; Atlas reads the record, changes nothing.
- Squarify is textbook area-based after a broken fraction-layout first pass —
  verified on-screen via window capture before claiming it worked.
- Group entities scanning whole roots overlap children's bytes — handled by
  `(unregistered content)` remainder leaves, not by double-counting. Honest gap
  display beats fake precision.

## Next gate moved to
- Atlas roadmap candidates: extension-coloured dir leaves, deeper dir recursion
  (scanner currently captures top-level only), filters by lane/state, contract
  graph view, ops→Atlas config pointing at other checkouts.
- Estate hygiene the map exposed: group entities on whole roots inflate their
  apparent footprint — consider local_path: null + member-sum convention.
