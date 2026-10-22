# 2026-10-21 — Sentinal Hall scoped: ResonateX → WebGPU → Deck + WebXR

## What happened

Scoped the audio-visualizer flip: take the existing DSP brain
(ResonateX) and render it through one unified surface instead of a
Windows-only DX12 visualizer — Electron deck, web-served dashboard,
and immersive WebXR "hall," all consuming the same audio truth.

Registered `sentinal-hall` (parent: `resonatex`, state `r-d`,
maturity 1). SCOPE.md at
`C:\Users\htsou\CascadeProjects\SentinalHall\SCOPE.md`. Queue rank 12.

## Architecture recorded

- DSP stays native/WASM (N-API addon in Electron, WASM AudioWorklet
  on web), feeding a SharedArrayBuffer/ring-buffer — no serialization
  hop, the latency advantage survives the port.
- RTX AV v2 HLSL shader library translates HLSL→SPIR-V→WGSL via DXC
  rather than a rewrite.
- One WebGPU renderer; WebXR only changes the projection path
  (stereo matrices), not the data.
- Cheapest POC feed: SonosBridge `/live.wav` — point-of-ear PCM
  already served over HTTP, zero new capture work.

## Honest limits recorded

- Browsers have no WASAPI loopback — web gets different capture
  sources (tab/element/mic). Document, don't fake parity.
- WebXR requires HTTPS; SharedArrayBuffer requires COOP/COEP headers
  (VPS deploy detail).
- Per-mode latency claims: native path keeps the sub-ms claim, web
  Deck is monitoring-grade.

## Gate

POC: Electron + WebGPU spectrum off `/live.wav` or the ResonateX
bridge feed — one mode, one source, prove the pipeline survives.
