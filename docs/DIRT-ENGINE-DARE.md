# DIRT ENGINE DARE — surpassing dirt towns fundamentals with estate reusables

status: SEED + dare, banked 2026-12-28. operator thesis: artistically maybe
not, but basic engine and provable physics-wise the estate can do better -
fundamentals thin THERE, strong HERE, and the bar is already measured.

## Why this is not just confidence: the bar is written down

measured from live capture (XRFlightSim/docs/evidence/dt-capture-2026-12-28.csv):
- clean floor 17-21ms mean
- digging storms: 30%+ of frames doubled-or-worse WHILE PUSHING
- session degradation: +5ms/frame permanent after accumulated digging
- memory: +2GB churn per 10min digging, lazy reclamation, floor never returns

targets are exact numbers not reputation: same workload, same machine,
presentmon, compare distributions.

## THE CORE ARCHITECTURE (operator, the kill-shot insight)

dirt is AMORPHOUS: nobody knows what a correctly-settled pile looks like.
partial states are indistinguishable from correct ones. therefore:
- render shows best-available state EVERY FRAME - never waits for settlement
- backend loop settles asynchronously, faster-than-realtime catch-up,
  no physical rendering - convergence whenever it converges
- mass conservation enforced in the ledger continuously: visual exactness
  per-frame unnecessary, long-term drift impossible
- this is the lookahead law applied to physics: slack at the sim/render
  boundary, latest-wins consumption - the bench-proven transport
- dirt towns storms smell like synchronous settlement blocking the render
  thread. this architecture deletes that failure mode BY CONSTRUCTION

## Estate reusables inventory

- mass-conserving push algorithms: PROVEN in dirt-sync-bench (mass ledger
  exact, three real bugs caught and fixed by harness)
- sync transport: triple-buffer/latest-wins/union-rect coalescing proven
  flat where naive convoyed
- jolt physics: known quantity (they vendor it; not exotic)
- sdl3/gpu vocabulary: harvested from their own forensics
- RDMA AUDIO ring buffer: formally correct memory-ordering reference
- XRFlightSim: unity terrain pipeline, heightfield streaming, gpu experience

## Scope law

TARGET: vertical slice whose NUMBERS beat theirs - frame consistency while
digging, memory discipline, verified mass conservation. NOT IN SCOPE: art,
game feel, aesthetic polish - their strong half, unacceleratable, ceded.

## The one honest gap

nothing yet runs in a real gpu loop at interactive rates. the bench is
synthetic/cpu-scale. this seed IS the stage 2 scoping.

## First moves when fired

1. substrate: unity compute shader for speed-to-proof (reuses XRFlight
   knowledge); custom native later if warranted
2. heightfield + compute push, mass ledger asserted every tick
3. presentmon harness BEFORE the engine - the dare is numeric or nothing
4. async settlement loop decoupled from render from day one - it is the
   core thesis, not a later optimization
