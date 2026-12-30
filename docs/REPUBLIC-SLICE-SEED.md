# REPUBLIC SLICE SEED — thin-slice W&R-like, expandable by construction

status: SEED, born 2026-12-30 late session. not a build order.
unity/blender lane, explicitly NOT the xr side. separate from
XRFlightSim/docs/SIM-ECONOMY-SEED.md (2026-12-25, two-layer economy
concept for the sim world) — cross-check against it, do not merge:
that seed is economy-in-a-flight-sim, this one is the standalone
citybuilder-economy game.

## Operator verbatim

> "our own game similar to workers and resorces soviet republic"
> "yeah obviosly thinest possible proof of concept but so its
>  expandble/modualr to new content"

## Why W&R is the right kind of target

- deepest economy/logistics sim ever shipped, built by a tiny team
  (3division) over years in the open. proof that small-team systemic
  depth beats big-studio surface. anti-feature-creep doctrine made flesh.
- its core loop is native estate language: supply chains, logistics
  topology, construction-as-process, infrastructure as gameplay.
  signal flow problems, all of them.
- the genre killer — late-game sim collapse at scale — is a transport
  and scheduling problem. the estate owns a doctrine for exactly that
  (anti-convoy transport, proven in bench and production). most indie
  devs in this genre never develop it. architectural advantage, day one.

## The one-primitive insight (the expandability answer)

in W&R everything is secretly the same thing recursed:
gravel on belts/trucks, power on wires, workers on foot/buses,
fuel/heat/water/sewage/food — ALL flow networks. nodes that
produce/transform/consume typed resources; edges with capacity and
scheduling. ONE honest flow-network primitive and every future system
is DATA not code: declare a resource, declare a node, declare edge
rules. modular-expandable means content cannot break the architecture
because it never leaves the primitive. the estate pattern again —
capability abstraction, HAL matrix shape applied to economy.

## The soul-feature: construction-as-process

buildings do not pop into existence: materials physically arrive +
workers show up + time passes. this single mechanic generates the
entire economic cascade (need concrete -> need gravel -> need workers
-> need housing -> need construction -> need concrete). the recursion
IS the game. everything else — trains, seasons, power — is expansion.

## The thinnest honest slice

- small flat plot, grid-ish placement, NO terrain deformation yet
  (dirt integration is later expansion, proven separately in dirt-core)
- 4 building types: gravel pit (source) -> concrete plant (transform)
  -> construction site (sink) + housing (worker source)
- flow edges: simple roads, one truck-type capacity model
- worker-as-resource: buildings run only with workers present
- build-time construction: deliveries + labor + time, no magic
- DATA-DRIVEN DEFINITIONS FROM LINE ONE (toml/json, not hardcoded c#).
  the expandability test: adding building #5 must be a file, not a diff.

the slice is already a playable loop: bootstrap housing, staff the pit,
haul gravel, batch concrete, build the next building. prove the
primitive carries it; expansion is content.

## Architectural non-negotiables (estate canon applied)

- tick architecture decoupled from line one — sim not render-coupled.
  10k agents later must be a sizing question, not a rewrite. the dirt
  town probe evidence (sim render-coupled, fps==tick everywhere) is
  the adversary exhibit for why.
- instruments shipped in the build from the start (estate doctrine:
  measure don't estimate). tick cost per subsystem visible live.
- honest authority boundary even single-player-first: schema stays
  authority-honest so future-multi has somewhere to land
  (XRFlightSim scope verdict applies across the estate).

## Estate pieces that pre-build this

- SIM-ECONOMY-SEED.md — the two-layer economy concept (cross-check)
- dirt-core — deformable earthwork, mechanism-honest (expansion lane)
- blender-cli + unity batchmode toolchain — asset pipeline exists today
- transport doctrine — the anti-convoy sim architecture at scale

## Honest scope caution

W&R is 7+ years of continuous development by experienced developers.
the estate answer is the usual one: do not build the game, build the
slice that proves the architecture and let it earn expansion.
grade-shooting canon: ambition ignorant-(a) scale, foundation
experienced-(c).
