# 2026-10-21 — Sentinal Hall POC live: HAL-first feed consumer

## What happened

The audio-brain flip moved from scope to running code, and — per the
operator's direction — the architecture got built properly rather than
as a demo:

- **ResonateX.Feed** (new project in ResonateX, `b3bdfdc`): WASAPI
  loopback → SnifferNode + LUFS/THD/phase + shared 8-band map →
  `AnalysisFeedFrame` at ~60fps. Two transports, same frame layout:
  stdout RXF1 pipe and `ws://127.0.0.1/feed` broadcast (`--ws`).
  One tap, one analysis pass, every consumer served — this is the
  engine's surface for Hall, stage sim, show control, visualizers.
- **SentinalHall** (`36c41f4`): HAL-first consumer. `hal/detect`
  probes render/transport/compute lanes; modes are lane-agnostic.
  Deck = WebGPU spectrum + console meters (LUFS/RMS/peak/crest/
  centroid/THD/phase + 8-band chips). Hall = 3D arena (spectrum
  column ring, band pylons, bass pulse, orbit cam, XR probe).
  Canvas2D floor lanes for both — honest degradation.
- **Sandboxed web lane**: hosted page is a pure consumer — feed socket
  is send-only; `MIC`/`TAB AUDIO` capture lives per-tab (`js-local`);
  static deploy via `serve.cjs` with COOP/COEP for the future WASM lane.

## Evidence

`ws://127.0.0.1:8819/feed` verified with an independent client:
JSON meta (SAMSUNG capture, fft 2048), then ~60 binary frames/s,
caps 69 (SIGNAL|MEASURE|SCENE), 1024 bins @ 48kHz, live band energies.

## Design rule now on record

Brains must not scatter into consumers again (StageSimWASAPI and
ShowControlEngine each grew private analyzers — same DSP, three ways).
ResonateX is the brain; consumers attach to feed frames; transport
is plumbing. Lane selection is capability probing, reported honestly.

## Honest gaps

- ENTER VR proves session support only — stereo XR render unbuilt.
- WS feed is loopback-bound; LAN/headset serving needs prefix + TLS.
- High-fidelity 3D/4D visuals (raymarched fields) = next visual gate.
