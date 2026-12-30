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

## Sim-first architecture law (added 2026-12-30, archaeology-derived)

the flow-network sim core must run HEADLESS - plain C#, no Unity
dependency, unit-testable in batchmode, instruments inside. presentation
is a thin replaceable shell on top, never load-bearing. lean: pure
dotnet testbed for the core (iteration speed on economy logic is the
whole game early), unity becomes a thin client later.

## The archaeology verdict (2026-12-30 estate excavation)

three predecessors, one identical wall:
- SettlementBuilder (godot, ~700 lines): era progression, population
  unlocks, placement, camera, HUD - and a DATA-DRIVEN building catalogue
  already (declarative instinct predated the doctrine). then stops:
  zero economy sim, zero logistics, zero construction process
- hydro-tycoon (three.js, ~620 lines): terrain + camera + placement UI.
  same shape exactly
- crane-sim: machine physics spike, different lane

every one built presentation then hit the sim layer and died. the stall
was not design failure - pre-toolchain (no unity/blender-cli) and
pre-transport-doctrine. both gaps now closed. operator canon: skill
level is a moving floor by nature; revisiting things is worth more in
year two, not less. the layer that killed them is now the home turf.

harvest notes: presentation-side approaches are reference-grade even
where not code-portable (godot/js vs unity). the declarative-catalogue
instinct is validated early - the slice's data-driven law is not new
risk, it is a confirmed intuition.

## THE FUSION (2026-12-30 late, operator): this was always one project

operator verdict: the republic slice fuses with the uebs2-own-game spike
(D:/UEBS2Mod - 6.3k lines, proven: priority search scheduling, threat-
weighted targeting, gpu navgrid tuning, flow field manipulation,
two-stage ai battle agent) PLUS transport fever/cities skylines
transport-tycoon and city-building vibes.

this matches PRE-EXISTING doctrine (lessons.jsonl midsim-economy-vibes,
2025-12-21, operator-vision): world sim target texture = seafarer +
stormworks + squad/arma mid-sim fidelity; persistent economy, CIVILIAN
AND WAR economies running simultaneously; full logistics chains
extraction->transport->manufacture->front. economy persistence implies
continuous always-on world - orbit-pyramid streaming + entity tick-sim
are prerequisites, not features.

the unification: economy = flow networks of typed resources; crowds =
flow fields of agents at scale. same shape. citizens are agents not
statistics - thousands physically present, walking to the pit, crowding
stations, and the same agents become armies when the war economy turns.
one agent system carries both layers; flow fields underneath everything.

## RUNTIME LAW (2026-12-30, operator): 3d-capable but 2.5d in 3d

full 3d rendering, terrain elevation, free builder camera - but the
interaction and navigation plane is the ground surface. agents live in
x,z and sample y from terrain; no volumetric navigation exists in this
game. the heightfield is the universal substrate: terrain, flow fields,
crowd navigation and economy are all planar grids + height sampling.
this is the native shape of dirt-core, of uebs2 gpu flow fields, of
the globe pipeline - the estate already thinks in 2.5d-in-3d everywhere.
unity is the thin client rendering a heightfield world; the sim core
never knows or cares.

## SPATIAL-ECONOMY LAYER (2026-12-30, operator): previs is load-bearing

building/planning previsualization considered EARLY because it makes or
breaks this genre. consequences:
- sim must answer hypotheticals as pure functions (validity, cost,
  connectivity) without being stepped - ghost truth is the same data
  as build truth, never two sources
- blueprint mode is the differentiating candidate: queue ghosts, the
  economy executes as materials allow. economy-aware planning as the
  core loop
- SPACE enters the core now while cheap: nodes carry position+footprint
  as data from birth
- ROAD-BOUND PLACEMENT: edges physicalize as road/path segments;
  capacity+speed become road-type properties (transport fever lineage).
  buildings connect through roads, not abstractly
- TERRAIN-LEVELING COST: placement validity is heightfield-aware;
  leveling volume computed from heightfield deltas becomes construction
  cost. this makes the deformable-earth research gameplay-native -
  excavation before construction, spoil physical, flat land valuable
  BECAUSE dirtwork costs. the dirt chain and the republic fuse in the
  core economy, not as expansion
