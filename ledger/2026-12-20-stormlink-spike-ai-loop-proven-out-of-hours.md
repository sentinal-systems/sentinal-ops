# StormLink spike — in-game AI loop proven; designated out-of-hours project

date: 2026-12-20
scope: stormlink
refs: C:\Users\htsou\CascadeProjects\stormlink (git main, milestone commit "full keyboard-to-LLM loop proven in-game")

## What changed

The StormLink spike overshot its gate. Original next_gate was "companion addon
hello-world — in-game httpGet loop reaching local server.mjs". What actually
shipped today, in one session:

- **XML compilation path proven end-to-end**: programmatically generated vehicles
  (microcontrollers, touch monitors, instrument panels, wiring, composite internals)
  load and run correctly in stock Stormworks. Format decoded from rom definitions +
  community XML references, documented in-repo.
- **Full keyboard-to-LLM loop working in-game**: touchscreen qwerty keyboard →
  keystroke bus → comms microcontroller → localhost HTTP bridge → Ollama
  (qwen2.5:3b) → reply rendered word-wrapped on the in-game monitor. Response
  latency 300-460ms warm. Control channels flow back the other direction
  (warning light actuation proven).
- **Instrument panel driver pattern proven**: composite containment in/out —
  the basis for stampable control-panel kits.
- **Deterministic safety layers**: Lua sandbox lint gate in the deploy pipeline
  (violating scripts cannot ship); bridge-side channel policy gates motion
  channels behind crew control intent (small models cannot be trusted to obey
  prompt rules — enforcement is in code); rate limiting so the bridge can never
  hammer the game regardless of in-game bugs.
- **Knowledge base**: 759-part rom definitions database digested; instrument panel
  slot taxonomy cracked; pressure/gas system mechanics researched and documented.

## Decisions (and why)

- **Designated an out-of-hours project.** Operator-confirmed this session.
  It is not company-critical-path work; it is an off-hours R&D vehicle. Recorded
  here so prioritization treats it accordingly. Note the tension deliberately
  accepted: published Stormworks workshop artifacts (Sentinel-branded copilots,
  life-support MCs, panel kits) are intended as zero-cost marketing surface for
  Sentinal Systems — the tooling stays private, the output is the billboard.
- **Architecture: LLM as outer loop, deterministic logic as inner loop.**
  Physics runs at 60Hz, inference at ~3Hz — autonomy splits the same way real
  systems do. This decision shapes everything downstream (drones, pressurization,
  engines).
- **Validation happens at compile time, not play time.** The voxel model is fully
  known at generation time, so airtightness, port placement, fluid-path closure
  and Lua sandbox legality are statically proven before spawning. The game gives
  almost no feedback for these failure classes; the compiler refuses instead.

## Depth now visible in the spike

- Drone swarms: mothership-bridge + in-game radio fan-out architecture identified;
  the comms/safety layers built today are the swarm's foundation
- Modular engines + pressurization/life-support: rule-based simulation systems,
  compileable; community evidence shows even experienced players struggle with
  exactly the microcontroller logic we generate — a proven product-shaped need
- Operator's own vehicle saves are a mineable library of physics-proven assemblies

## Next gate moved to

Telemetry chain validation (sensor values reaching the bridge end-to-end),
then electric-drivetrain drone as first flyable generated vehicle.
Both out-of-hours, no company clock attached.
