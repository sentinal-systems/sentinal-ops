# Photosensitive Epilepsy Safety — Standards Research for the Estate

**Status:** permanent reference. Truth-graded throughout.
**Date:** 2026-12-31
**Applies to:** production-world (venue sim, wire-truth safety monitor), the
visualizer lineage (screen-based flashing content), any future estate surface
that emits modulated light or imagery. This is cross-estate canon, not
production-lane-only: light is light.

---

## 1. Why this document exists

The estate builds systems that drive light. Light modulated at certain rates
and colors causes seizures in people with photosensitive epilepsy (PSE). This
is not a metaphorical risk and not a compliance checkbox: it is a
well-characterized physiological hazard with quantified thresholds agreed
across international standards bodies. The estate's own law — measure, don't
estimate — applies with doubled force to safety thresholds.

The simulator's position is unique and powerful: **the wire truth is
analyzable**. A real venue cannot trivially measure what its rig is emitting
in aggregate; the sim knows every byte. The FlashSafetyMonitor in
production-world implements the thresholds documented here against the actual
DMX stream — the same bytes the fixtures consume. This document is its
grounding.

---

## 2. The standards landscape (verified, with citations)

### 2.1 ITU-R BT.1702-3 (11/2023) — the international broadcast reference
Source: https://www.itu.int/dms_pubrec/itu-r/rec/bt/R-REC-BT.1702-3-202311-I!!PDF-E.pdf
VERIFIED against the primary document.

- A **potentially harmful flash** is a pair of opposing changes in luminance
  (increase-then-decrease or vice versa).
- Luminance criterion: when the darker image is below 160 cd/m², a difference
  of 20 cd/m² or more between darker and brighter images is potentially
  harmful (both SDR and HDR).
- **Irrespective of luminance**, a transition to or from a saturated red is
  also potentially harmful.
- Flashing sequences lasting more than 5 seconds may constitute a risk even
  when rate-compliant — cumulative risk explicitly flagged as unknown.

### 2.2 Ofcom / ITC Guidance Note (legacy, 2001 re-issue) — the UK rule
Source: https://www.ofcom.org.uk/siteassets/resources/documents/tv-radio-and-on-demand/broadcast-guidance/gn_flash.pdf
VERIFIED against the primary document. Operator-domain relevance: this is the
UK broadcast rule, the jurisdiction the estate operates in.

- Same luminance criteria as ITU (20 cd/m² / 160 cd/m² floor).
- Isolated single, double, or triple flashes are acceptable.
- A sequence is **not permitted** when BOTH: (i) combined flash area exceeds
  one quarter of the screen, AND (ii) more than three flashes occur within
  any one-second period.
- Flashes whose leading edges are separated by 9 frames or more (~360ms at
  25fps) are acceptable irrespective of brightness or area.
- Fast cuts that cause screen regions to flash are treated as flashes.

### 2.3 WCAG 2.3.1 (W3C, web content) — the most portable formulation
Source: https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html
VERIFIED.

- Content must not flash more than **three times in any one-second period**,
  unless below both the general flash and red flash thresholds.
- General flash threshold: opposing relative-luminance change of 10% or more
  of maximum relative luminance, where the darker state is below 0.80
  relative luminance.
- Red flash threshold: opposing transitions to/from saturated red, defined
  as R/(R+G+B) ≥ 0.8 with chromaticity difference > 0.2 in CIE 1976 UCS
  (per ISO 9241-391).
- Small-area exemption: combined concurrent flash area within ~341×256 px at
  1024×768 reference (~8.25% of screen) — note this is SMALLER than Ofcom's
  25%: WCAG is more conservative on area.
- WCAG 1.0 originally banned all flashing in 3–50 Hz outright; the modern
  formulation is derived from broadcast practice (Harding-test lineage).

### 2.4 Medical/epilepsy literature
Source: 2024 gap analysis, PMC11872230 (International Guidelines for
Photosensitive Epilepsy).
VERIFIED as secondary synthesis of the primary clinical literature.

- All guidelines except Japan's share the same lower limit: no more than
  3 flashes within any 1-second period.
- Peak photosensitive sensitivity sits in the ~15–25 Hz band for most
  affected individuals; some respond at rates below 3 Hz.
- A flash is a dark-light OR light-dark transition pair — direction does
  not matter.

---

## 3. What the estate implementation encodes

| Parameter | Value | Source | Confidence |
|---|---|---|---|
| Hard flash-rate limit | 3 flashes/second | all bodies | VERIFIED-primary |
| Caution band | 2–3 flashes/second | estate-derived margin below the hard limit | estate decision |
| Flash definition | opposing transition pair, direction-independent | ITU/Ofcom/WCAG | VERIFIED-primary |
| Luminance delta proxy | 10% normalized intensity | WCAG relative-luminance wording | PROXY — see §4.1 |
| Saturated red test | R/(R+G+B) ≥ 0.8 | WCAG/ISO 9241-391 | VERIFIED-primary |
| Red hazard luminance-independent | yes | Ofcom/ITU wording | VERIFIED-primary |
| Concurrent-area proxy | fraction of rig flashing, 25% threshold | Ofcom area rule, fixture-count stand-in | PROXY — see §4.2 |
| Duration escalation | >5s sustained flashing → caution | Ofcom ¶2 | VERIFIED-primary, risk magnitude UNKNOWN per the standard itself |

---

## 4. Honest limitations — graded, not hidden

### 4.1 The luminance proxy
The standards define harm in cd/m² — absolute photometric units. A virtual
venue has no calibrated photometry (yet), so the monitor measures
*normalized intensity deltas* on the wire bytes. The 10% threshold is
conservative in most realistic conditions but is NOT the same quantity as
20 cd/m² against a 160 cd/m² floor. Truth grade: the monitor's rate detection
is exact; its luminance-threshold semantics are approximate. This matters
most at low absolute intensities, where a large normalized swing may emit
little absolute light — the monitor will err toward caution. **Failing safe
is the correct failure direction for a safety instrument.**

### 4.2 The venue is not a screen
Every quantified standard is broadcast/screen-derived. A live venue differs
in the direction of greater hazard:
- Immersion: a venue-wide strobe can fill the ENTIRE visual field, not 25%
  of it. The screen-area exemptions do not transfer.
- Viewing distance and angle vary per audience member; nobody controls the
  worst case.
- Real strobes are far brighter than any screen relative to ambient.
Therefore: these standards are a FLOOR, not a target. Honest venue practice
— and the estate's default posture — should be more conservative than the
numbers above. The caution band exists precisely to hold that margin.

### 4.3 Temporal resolution
Art-net frames arrive at ~30–60 Hz depending on sender. Flashes up to
~15–25 Hz are resolvable at those rates — comfortably covering the peak
sensitivity band. Faster strobes alias in measurement, but aliasing fails
safe: a too-fast strobe still registers as continuous violent modulation.

### 4.4 What the monitor does not know
- Haze density, surface reflectance, eye adaptation state — all modulate
  actual retinal flux.
- Individual susceptibility varies; some people respond below 3 Hz.
- Patterned images (stripes, grids) are a separate hazard class in the
  standards, not yet modeled.

---

## 5. Live-event practice beyond the standards (operator domain)

Broadcast standards are the quantified floor, but venue practice carries
additional unwritten-in-standards truth (operator-grade domain knowledge,
graded as such):

- Strobe use in live events is conventionally brief, musical, and announced
  — the "strobe warning" sign at venue entry is standard UK practice.
- Ops learn to never hold a strobe look: the bump-and-release discipline
  exists precisely because sustained flashing is the hazard.
- Audience members self-select out when warned; the warning only works if
  the show actually stays within what was warned.
- The sim's monitor makes the implicit explicit: for the first time the op
  can SEE the number instead of estimating it. That is the estate pattern
  again — measure, don't estimate — applied to a safety surface.

---

## 6. Cross-estate applicability

- **Visualizers**: screen-based, so WCAG applies almost verbatim (they ARE
  web-grade content in pixels). Any visualizer mode with hard-edged luminance
  oscillation above 3 Hz in large screen regions is non-conformant — worth an
  audit pass against this document when the lineage is consolidated.
- **Showcontrol engine**: when it drives the rig, its output passes through
  the same wire — the monitor is driver-agnostic BY CONSTRUCTION. The brain
  cannot bypass the safety layer because the safety layer reads bytes, not
  intent. This is the architectural point: enforcement at the wire cannot be
  cheated by any upstream intelligence, human or machine.
- **XR / headset surfaces**: immersion-maximizing displays — the most
  conservative end of the whole problem. Deferred, flagged here.

---

## 7. References

1. ITU-R BT.1702-3 (11/2023), "Guidance for the reduction of photosensitive
   epileptic seizures caused by television" — primary, verified.
2. ITC/Ofcom Guidance Note for Licensees on Flashing Images and Regular
   Patterns in Television (revised July 2001, editorial amendment June 2002)
   — primary, verified.
3. W3C WCAG 2.x Understanding SC 2.3.1 Three Flashes or Below Threshold —
   primary, verified.
4. ISO 9241-391 (red flash chromaticity definition, via WCAG references).
5. International Guidelines for Photosensitive Epilepsy: Gap Analysis and
   Recommendations (2024), PMC11872230 — secondary synthesis, verified.
