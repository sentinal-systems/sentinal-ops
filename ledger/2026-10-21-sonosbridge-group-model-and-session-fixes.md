# SonosBridge — group model, session fixes, full control surface
date: 2026-10-21
scope: sonos-bridge (129)
refs: SonosBridge@3d287df

## What changed
- Real ZoneGroupTopology parsing (members with <Satellite> children are
  NOT self-closing — the Playbar was invisible to group logic).
- Group model corrected: one feed, one consumer. STREAM/STOP/transport
  route to the group coordinator; members share its playhead over the
  Sonos mesh. Pushing a URI at a member splits it off — that was the
  out-of-sync mode.
- Invisible bonded units (stereo right channel, SUB satellites) answer
  SSDP but can't serve control — CONNECT/EQ/volume now resolve the
  room's VISIBLE member via topology (uuid or room-name match).
- THE missing protocol piece: a wedged transport session accepts
  SetAVTransportURI + Play with HTTP 200 and never fetches. Stop first
  resets the state machine — verified live: coordinator .114 fetched
  only after Stop->SetURI->Play.
- Control surface complete vs official app: per-room volume+EQ+mute,
  transport, group join/leave, GRP group volume (GroupRenderingControl),
  master ALL slider (GroupVolume on every coordinator), SYNC ALL
  (regroup + topology-verified merge + resume).
- Resilience: servers retry EADDRINUSE and surface DOWN in UI,
  bridge-error.log, app stays resident on window close, failover
  latches after first live audio (silence is content, not a dead tap).

## Decisions (and why)
- Speaker observable truth beats command acknowledgements: SOAP 200
  means "accepted", never "happened" — topology and transport queries
  are the truth source, and SYNC ALL polls them before resuming.
- Members never create their own listening point — DSP is the signal
  processor, speakers are point-of-ear amplifiers.

## Next gate moved to
- Latency numbers, per-app process loopback, ResonateX DSP presets,
  tray UX, SONOS-TRANSPORT contract formalisation.
