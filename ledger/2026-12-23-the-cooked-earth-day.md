# 2026-12-23 — the cooked earth day: owned terrain end-to-end, sensor truth, federation designed

## Decision
Multiple load-bearing decisions in one day:
- The data plane is runtime-agnostic: cooked tiles are heights/imagery/keys,
  not unity assets. Unity is today's consumer; HyperForge inherits wholesale.
- VRAM is the budget, system RAM the ration. GPU-first roadmap: vertex-pulled
  terrain, compressed imagery, DirectStorage/work graphs in the native lane.
- Storage ladder: E: archive -> compress (meshopt) -> hot set on C: NVMe ->
  GPU resident. Compress after initial pass, measured separately.
- Mipmapping the data plane: derive coarse tiles from fine children instead
  of independent fetches. Layers agree at boundaries by construction; shell
  cost collapses; same infrastructure as the compression pass.
- The federation: pc2 = data-plane workhorse, mac M1 = always-on brain node
  (VM-pinned debian, network truth-teller), micro PC shopping superseded by
  the mac. Bandwidth cliff means pooling WORK not memory.

## Evidence (measured, not asserted)
- Heartland stack z10-z15 FULLY COOKED: z12 16799, z13 7324, z14 12620,
  z10 ~15771, z11 4157+677ocean, z15 609+177ocean. Cooked tiles live in the
  player, bootlog-verified; stitched z15 imagery flying at close range.
- Cooker economics: numpy direct-to-GLB 0.39s/tile, bitwise-certified decode.
- SMR law convicted by experiment: recovery needs minutes of TRUE write-silence
  not hours of light use. Probe before/after: 0.4MB/s collapsed -> 161MB/s.
- Win11 core temps achieved: pawnio signed driver + LHM nightly -> live per-core
  temps/power/clocks on the estate dashboard. Sensor spine rebuilt on LHM with
  degradation contract (stale-but-stamped beats frozen).
- XRFlightSim dev repo banked and pushed (a1f63dc): pipeline in git, rebuildable
  data correctly absent, LFS wired.

## Lessons banked (machine-level)
- py.exe is a launcher; the python.exe child is the worker. Kills must target it.
- Ocean tiles need .skip markers or re-cook forever; marker write needs the dir
  to exist (the z15-177 bug: 177 phantom-missing tiles were failed skip writes).
- Worklist must drop completed lanes or the batch drowns in re-scanning (34x).
- Unity player backgrounded from git-bash dies with the shell; Start-Process.
- egate AIMD: best-ever baseline is a one-way ratchet on SMR; threshold absolute.

## Open spikes (designed, queued)
- mac node: visibility (telemetry agent) -> control (RDMA harvest) -> audit lane.
- The operator's computer in-world: blind VM streamed into game space, modal
  input. Secretly a product.
- win11 quiet-hours network audit (sovereign glasswire) - resolves the
  mesh-compute question with evidence either way.
- Vertex-pulling GPU terrain; compression pass; stitch completion.
