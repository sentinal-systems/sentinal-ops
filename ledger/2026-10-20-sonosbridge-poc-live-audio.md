# SonosBridge — POC gate passed: PC audio audible on Sonos over Wi-Fi
date: 2026-10-20
scope: sonos-bridge (129), resonatex
refs: SonosBridge initial commit (repo initialised this cycle)

## What changed
- Full chain verified live on the Playbar/SUB rig: WASAPI loopback ->
  ResonateX.Bridge (44.1k/16-bit stereo resample) -> Node /live.wav ->
  UPnP AVTransport -> audible audio on the speaker.
- Staged lifecycle implemented and used: seen (SSDP) -> connected
  (GetTransportInfo handshake) -> streaming (SetAVTransportURI + Play).
- Control parity shipped: volume/mute/bass/treble/loudness/balance,
  night+speech modes, transport, x-rincon group join/leave, GENA
  eventing (bidirectional — official-app changes reflect in our UI).
- Bonded units dedupe to one room card (Playbar+SUB = one zone).
- Endpoint failover: FxSound's virtual endpoint is a dead loopback tap
  (all zeros, floods at ~85 MB/s — no hardware clock). Bridge probes
  candidates, latches onto a live mix; SONOS_CAPTURE_DEVICE pins one.
- Pipe hardened: silence top-up keeps the stream at realtime (~176 KB/s),
  output paced to wall-clock, buffer flushed on listener connect so a
  joining speaker lands at the live edge (deep headroom stays for jitter).
- ELECTRON_RUN_AS_NODE was set in the shell env and broke `electron .`;
  run.cjs launcher strips it — npm start is immune now.
- SCOPE.md updated: gates 1-2 marked passed, show-control lineage noted.

## Decisions (and why)
- Mimic the wire protocol, never wrap the client: SSDP/SOAP/DIDL/GENA
  is how their own app talks — we get interop without dependency.
- WAV (audio/wav) raw close-delimited stream: chunked TE chokes
  embedded firmware; plain http:// URI tried before
  x-rincon-mp3radio:// (firmware varies), DIDL-Lite metadata attached.
- The speaker pulls, we serve — listener count is the truth meter.
- Honest limit stands: Sonos stream-buffer latency ~1-2 s inherent;
  music/video tier, not sim-sync. Documented, not apologised for.

## Next gate moved to
- Latency numbers published (gate 3), per-app process loopback,
  ResonateX DSP presets inline, SONOS-TRANSPORT contract formalised.
- Lineage: consumer-tier instantiation of show-control transport —
  cue/timeline brain sits above later; Dante/AES67 is the pro tier.
