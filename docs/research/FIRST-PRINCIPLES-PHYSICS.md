# FIRST PRINCIPLES — PURE PHYSICS
Permanent estate reference. Strand A of the first-principles research program.
Devin, 2026-12-31. Truth grading per accountability canon:
[NATURE] — law of nature, no exceptions known
[ENGINEERING] — validated model, bounded accuracy, know the bounds
[APPROXIMATION] — useful simplification, breaks under stated conditions

Estate application notes in italic. This document is the physics foundation
that semi-to-stage validation, production-world simulation, and all rigging/
structural/acoustic truth must derive from. Nothing here is engineering
sign-off; see accountability canon.

---

## 1. MECHANICS — the structural backbone

### 1.1 Hooke's Law [NATURE, within elastic limit]
F = -kx — restoring force proportional to displacement.
Material form: stress = E x strain (sigma = E*epsilon), where E is Young's modulus.
- Steel: E ~200 GPa. Aluminium: ~69 GPa. Timber: ~10-15 GPa (grain-dependent).
- VALID ONLY within the elastic region. Past the proportional limit, permanent
  deformation. Past yield, the part does not come back.
*Estate: every spring, every truss chord, every rope fiber lives here first.
The elastic limit is not a suggestion — it is the boundary between reusable
equipment and scrap.*

### 1.2 Stress, strain, and the failure ladder [ENGINEERING]
- stress = force/area (Pa). strain = elongation/original length (dimensionless).
- The ladder: elastic deformation -> yield (permanent set) -> ultimate tensile
  strength -> fracture. Every material data sheet is this ladder in numbers.
- YIELD vs ULTIMATE is the distinction that matters for rigging: a component
  bent past yield has ALREADY failed for lifting purposes even though it has
  not broken. Deformation is failure when tolerances matter.
*Estate: semi-to-stage must model yield as failure, not fracture as failure.
Fracture-only modeling overstates capacity and is exactly the liability
surface the accountability canon forbids.*

### 1.3 Beam theory [ENGINEERING — Euler-Bernoulli, small-deflection regime]
- Bending moment M, shear force V, distributed load w related by:
  dM/dx = V, dV/dx = -w
- Bending stress: sigma = M*y/I — maximum at the extreme fibers (top/bottom).
  I is the second moment of area — geometry matters more than material amount.
  THIS IS WHY I-BEAMS EXIST: material far from the neutral axis works hardest.
- Deflection of a simply supported beam, uniform load: delta = 5wL^4/(384EI).
  NOTE THE L^4: double the span, SIXTEEN times the sag. Span is the enemy.
- Cantilever end load: delta = PL^3/(3EI). Cubed — still brutal.
*Estate: the L^4 law is the single most important number in rigging geometry.
Truss exists to defeat it — triangulation converts bending into axial tension/
compression where material is used honestly. A truss span is not a beam span;
the lattice IS the cheat.*

### 1.4 Load paths and static equilibrium [NATURE]
- Sum of forces = 0, sum of moments = 0 for anything static. No exceptions.
  Every kg hanging must be carried to ground through a continuous path.
- Loads SHARE in proportion to stiffness, not in proportion to hope.
  A rigid point next to a flexible point carries more than its share.
- Bridle legs: two-leg bridle at 60-degree included angle puts ~58% of load
  in each leg; at 120 degrees, 100% of load in EACH leg — the bridle amplifies
  rather than shares. Angle is load multiplier.
*Estate: bridle angle math is day-one semi-to-stage content. The 120-degree
surprise (each leg carries the FULL load) is exactly the counter-intuitive
truth that kills people who rig by feel.*

### 1.5 Factor of safety [ENGINEERING — convention, not nature]
- FoS = rated strength / working load. Entertainment industry practice:
  typically 5:1 to 10:1 for overhead lifting depending on jurisdiction,
  component type, and whether the load is static or dynamic.
- WLL (working load limit) is manufacturer-DECLARED, not calculated by users.
  Derating is required for: angle, temperature, wear, shock loading.
- DYNAMIC amplification: a load snatched/moved can impose 2x+ its static weight.
  Moving rigs are heavier than still rigs. Motion is load.
*Estate: FoS is where physics ends and regulation begins — the values are
convention layered on statistics of failure. Must cite jurisdiction and
standard per output. NEVER present a FoS result without the standard named.*

### 1.6 Friction and fasteners [ENGINEERING]
- Clamp friction depends on normal force and surface condition, not area.
  Lubrication can HALVE required torque or (with thread-lock) change it.
  Torque wrenches measure tension INDIRECTLY — scatter of +/-25% is normal.
- Vibration loosens. Lockwire, nyloc, castellated nuts exist because
  micro-motion is relentless. Everything vibrated loose eventually if unchecked.
*Estate: torque-tension scatter is why fastener math is labeled APPROXIMATION
always. A calculated clamp force is a distribution, not a number.*

---

## 2. MATERIALS [ENGINEERING — tabulated data, cite source]
- Young's modulus measures stiffness (NOT strength). Strength is yield/ultimate.
  Confusing stiffness and strength is the most common lay error.
- Steel: strong, stiff, heavy, cheap, weldable, rusts. Aluminium: 1/3 the density,
  1/3 the stiffness, ~comparable strength in alloys — hence truss. Fatigue is
  aluminium's hidden killer: NO endurance limit — any cyclic load eventually
  cracks it given enough cycles.
- Steel HAS an endurance limit: below a threshold stress, infinite cycles survive.
  Aluminium does not. This asymmetry shapes all fatigue design.
- Rope/textile: Dyneema/Spectra stronger than steel by weight, creeps under
  sustained load, melts low. Wire rope: inspect by broken-wire count per lay
  length — standards specify discard criteria, not opinions.
*Estate: material properties must be DATA TABLES with cited sources, never
embedded constants. Tables update; constants rot.*

---

## 3. FLUIDS — and why water is not the reference fluid

### 3.1 Viscosity [NATURE — but fluid-specific]
- Viscosity is internal friction. Water at 20C: ~1.0 mPa.s. Air: ~0.018 mPa.s.
  Glycerine: ~1400 mPa.s. Haze fluid vapor: composition-dependent, NOT water.
- TEMPERATURE DEPENDENCE IS INVERTED between liquids and gases:
  liquids thin when hot (water at 80C is ~0.35 mPa.s), gases THICKEN when hot.
  No universal behavior — every fluid carries its own curve.
*Estate: the operators exact point. Haze hang-time, smoke behavior, pyro gas
dispersion cannot be modeled as 'water-ish'. Each fluid needs its viscosity-
temperature curve as data or the sim is theater.*

### 3.2 Reynolds number [ENGINEERING — the regime indicator]
Re = rho*v*L/mu — ratio of inertial to viscous forces.
- Re < ~2300 laminar (smooth, layered), Re > ~4000 turbulent (chaotic mixing).
  Between: transition, unpredictable.
- SAME geometry, different fluid or speed = different regime. There is no
  universal 'how fluids move'. Regime determines everything: drag, mixing,
  dispersion, noise.
*Estate: haze in a still venue is often near-transitional — which is WHY haze
behavior feels unpredictable. The physics says it IS.*

### 3.3 Buoyancy and density [NATURE]
- Archimedes: buoyant force = weight of displaced fluid. Neutral buoyancy when
  densities match — the condition for haze that HANGS instead of settling or
  rising. Temperature controls density: hot air rises, cold smoke falls.
- Thermal layering in venues: stratification is the default, mixing is work.
  The hot layer at the ceiling of a packed venue is real physics, and it is
  where the haze accumulates — which is why beams read best UP high.
*Estate: beam visibility is literally buoyancy plus scattering. The art lane
(volumetrics) and the physics lane converge on the same truth.*

### 3.4 Bernoulli and its misuse [APPROXIMATION — inviscid, incompressible, along streamline]
p + 1/2 rho v^2 + rho g h = constant. Real flows have friction; compressibility
matters at high speed or large temperature swings. Bernoulli is a budgeting
tool for ideal flow — useful intuition, wrong in detail anywhere near walls,
wakes, or turbulence.
*Estate: truth-grade label required wherever Bernoulli appears. It is the most
abused equation in popular physics (the equal-transit fallacy for wings).*

---

## 4. THERMODYNAMICS

### 4.1 Heat transfer [NATURE — three modes, always all three]
- Conduction (through solids), convection (fluid motion carries heat),
  radiation (electromagnetic — needs no medium, scales with T^4).
- EVERYTHING thermal is all three at once; models pick the dominant one and
  truth-grade the omission.
*Estate: the dimmer room. SCRs burning perhaps 1-3% of throughput as heat at
the rack; a 100kW lighting load at full bore dumps kilowatts into the room
itself. The hum, the heat, the fan noise — thermodynamics of control equipment.
The room itself is a thermal system and old dimmer rooms were DESIGNED around
airflow.*

### 4.2 Thermal expansion [NATURE]
delta_L = alpha * L * delta_T. Steel: alpha ~12e-6/K. A 10m steel truss warming
30K grows ~3.6mm. Outdoor festival roofs move. Structures that cannot expand
build stress instead — expansion joints exist because physics insists.
*Estate: outdoor rigging in sun vs night is a dimensionally different structure.
Era-safety canon extends: historic rigs often ignored this; modern ones spec it.*

### 4.3 Efficiency and waste heat [NATURE — second law]
No conversion is 100% efficient; the waste becomes heat. This is WHY LED
migration killed the dimmer room: tungsten is ~2-3% efficient at making light
(97% heat), LED ~30-50%. The lighting revolution was thermodynamics, not fashion.
*Estate: the technology-archaeology canon has a physics spine. The dimmer era
was shaped by the inefficiency of tungsten; the power architecture of venues
followed the heat.*

---

## 5. ACOUSTICS — the audio lane's physics spine

### 5.1 Wave propagation [NATURE]
c = f*lambda. Sound in air ~343 m/s at 20C — temperature-dependent
(~0.6 m/s per degree). In water ~1480 m/s. In steel ~5900 m/s.
- INVERSE SQUARE LAW: intensity drops with distance squared (free field, point
  source). 6 dB per doubling of distance. Line sources (line arrays!) drop ~3 dB
  per doubling — cylindrical spreading — WHICH IS WHY LINE ARRAYS EXIST.
*Estate: 15 years of pro audio in the operator already knows this in his hands.
The sim layer must carry it as math: array physics is geometry plus wavelength.*

### 5.2 Reflection, absorption, RT60 [ENGINEERING — Sabine]
RT60 = 0.161 * V / A — reverberation time from room volume and total absorption
(metric form). Sabine assumes diffuse field — breaks in small or odd-shaped or
very dead rooms. Eyring correction for high absorption.
- Room modes: axial/tangential/oblique standing waves at frequencies set by
  dimensions. Small rooms ring at low frequencies no EQ can fix — you cannot
  equalize a room mode away because the problem is TIME-domain, not amplitude.
*Estate: RT60 estimation ALREADY EXISTS in the estate (ResonateX RoomEstimator).
This is the physics underneath what the brain already does. Unification target.*

### 5.3 Psychoacoustics boundary [ENGINEERING]
Perception is not physics: loudness is logarithmic-ish (dB is already log),
pitch is ratio-based, masking is real. Physics ends at the eardrum; perception
begins there. Keep the boundary explicit.
*Estate: the brain works in the perceptual domain; the sim works in the physical.
The interface between them must declare which side each number lives on.*

---

## 6. LIGHT / PHOTOMETRY — the beam truth

### 6.1 Inverse square and cosine [NATURE]
Illuminance falls with distance squared from a point source, and with the
cosine of incidence angle. Real fixtures are not point sources — near the
fixture the law breaks. Photometric data (IES files) exists because real
optics are measured, not idealized.
*Estate: the beam cones currently rendering are idealized. The upgrade path:
IES photometric files are public for many real fixtures — the same oracle
class as OFL for personalities. Harvest lane identified.*

### 6.2 Scattering — why beams are visible at all [NATURE]
Beams are visible because particles scatter light toward the eye (Mie/Rayleigh
scattering depending on particle size vs wavelength). NO HAZE = NO VISIBLE BEAM.
The atmosphere IS the effect. Haze density, particle size distribution, and
uniformity control everything about beam appearance.
*Estate: this is the physics justification for the volumetrics tier — beams in
participating media ARE the physics, not a stylistic choice. The GPU budget
canon meets the fluid dynamics section here: haze behavior is fluids, beam
appearance is scattering, both are simulatable truth.*

### 6.3 Color temperature and output [ENGINEERING]
Correlated color temperature, luminous flux (lumens), intensity (candela),
illuminance (lux) — four different quantities constantly confused. Lumens are
total output; candela is directionality; lux is what arrives. A fixture's lux
at distance depends on beam angle as much as output.
*Estate: fixture truth must carry photometric type correctly or throw/
brightness predictions are wrong by construction.*

---

## 7. ELECTRICAL — the power layer

### 7.1 Ohm's law and power [NATURE]
V=IR, P=VI, P=I^2R — the last one is why current is the enemy: losses scale
with the SQUARE of current. Hence high voltage distribution: same power at
higher voltage means lower current means less loss AND thinner copper.
*Estate: the entire economics of power distribution in one equation. Venue
power architecture derives from I^2R.*

### 7.2 Three-phase [ENGINEERING]
Three phases 120 degrees apart; line-line voltage = sqrt(3) x line-neutral
(400V/230V in UK/Europe). Balanced loads cancel neutral current. Harmonics
from dimmers/PSUs do NOT cancel in the neutral — they ADD (triplen harmonics),
which is why dimmer-era neutrals were oversized and why modern venues full of
switch-mode supplies still watch neutral heating.
*Estate: dimmer-era infrastructure truth has an electrical spine. The neutral
problem is real, non-obvious, and exactly the kind of truth the sim can teach
that even working electricians sometimes miss.*

### 7.3 Voltage drop and cable sizing [ENGINEERING — regulated]
V-drop = I * R_cable = I * rho * L / A — drop proportional to length, inverse
to cross-section. Regulations limit permissible drop (typically a few percent).
Long cable runs are voltage-drop-dominated, which is why festival power is
distributed as locally as possible.
*Estate: cable physics IS advancing gameplay. The choice of feeder length and
gauge is a real engineering tradeoff with real cost — first-principles content
for the craft layer.*

### 7.4 Why round-pin [REPORTED/historical]
15A round-pin (BS 546) was the UK theatre standard because it is fused-per-pin
rated, robust, and distinct from domestic sockets — preventing accidental
interconnection of dimmed and non-dimmed circuits. THE CONNECTOR WAS A SAFETY
SYSTEM, not just a plug.
*Estate: operator artifact layer. The converted lanterns are this truth in
physical form.*

---

## OPEN RESEARCH QUEUE (physics)
- authoritative rigging load tables: CITP/ESTA/PLASA source-of-record documents
- UK military slinging/lifting manual tradition (REME connection — primary access?)
- haze fluid composition + viscosity-temperature data (manufacturer datasheets,
  MDG/Martin/Look Solutions publish some)
- IES photometric file format spec + harvest feasibility per fixture class
- line array propagation modeling detail (3dB cylindrical spreading is the
  IDEAL; real arrays are frequency-dependent)
- steel wire rope discard criteria standards (ISO 4309 as candidate source)
