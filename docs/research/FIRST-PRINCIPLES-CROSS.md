# FIRST PRINCIPLES — CROSS (physical<->software boundary)
Permanent estate reference. Strand C of the first-principles research program.
Devin, 2026-12-31. Companion to FIRST-PRINCIPLES-TRADITIONS.md (the pedagogy
research) — this document is the principle layer; traditions is the practice
lineage. Truth grading as per the other strands.

---

## 1. MEASUREMENT — the boundary act itself

### 1.1 Measurement is interaction [LAW — physics AND metrology]
To measure is to couple. Every instrument loads the measured system — the only
question is whether the coupling is negligible or must be modeled. Voltmeters
draw current; thermometers absorb heat; observers change crowds.
- The uncertainty principle is the quantum extreme of a general truth:
  measurement precision and system disturbance trade against each other
  everywhere, not just in quantum mechanics.
*Estate: the wire-honest twin measuring Art-Net traffic must not perturb the
timing it measures. Instrumentation design is a first-principles act, not an
implementation detail.*

### 1.2 Calibration and traceability [PRACTICE — metrology proper]
Every measurement is relative to a reference; references chain up to
standards; the chain is called traceability. An uncalibrated instrument is
not measuring — it is pointing. Calibration drift is universal; intervals
exist because entropy is patient.
*Estate: the oracle doctrine IS calibration philosophy. 'Exhaust oracles in
cost order' is traceability chain management. The operator-correction moments
(0.498 not 0.5) are calibration events — the instrument (test) corrected
against the reference (wire truth).*

### 1.3 Tolerance chains [ENGINEERING]
Errors accumulate through chains: each part's tolerance adds to the assembly's
uncertainty. Worst-case is the sum; statistical is the root-sum-square.
Precision at the end of a chain is bought with precision at every link.
*Estate: venue reconstruction is a tolerance chain — memory plus archive plus
scale-bar measurement plus era confusion. The truth-grading system is
tolerance accounting. A venue file that says 'width 12m est' is declaring
its tolerance honestly; one that says '12m' is lying by omission.*

### 1.4 Significant figures and false precision [PRACTICE]
Digits beyond measurement accuracy are fiction. 3.51m implies millimeter
knowledge; if the input was 'about three and a half meters', the honest output
carries one decimal and a flag. Computation amplifies precision theater —
the computer will happily print twelve digits of garbage.
*Estate: core accountability canon mechanics. Every sim output must propagate
uncertainty or truncate honestly. This is where physics and software meet:
the machine does not know what precision is earned.*

---

## 2. THE SIM/REAL MEMBRANE — validation theory

### 2.1 Models are not reality [LAW — Box's dictum]
All models are wrong; some are useful. Usefulness is domain-bounded: every
model has a validity envelope, and outside it the model lies confidently.
- The validation question is never 'is the model true' but 'for what inputs,
  within what tolerances, against which observations has it been checked.'
*Estate: the membrane doctrine formalized. Semi-to-stage validation outputs
must carry the envelope: validated for THESE load classes, THESE geometries,
THIS standard. The era-safety canon is envelope declaration.*

### 2.2 Verification vs validation [PRACTICE — simulation science proper]
VERIFICATION: is the model implemented correctly (did we solve the equations
right). VALIDATION: does the model correspond to reality (did we solve the
right equations). Both required; either alone is worthless. A perfectly
verified implementation of wrong physics is a precision lie machine.
*Estate: the estate's test culture is verification-strong. Validation requires
oracles — real measurements, real venues, real failure data. This is why the
riverhouse survey oracle matters: it is validation infrastructure, not content.*

### 2.3 The training-transfer problem [PRACTICE]
Simulated skill transfers to reality in proportion to the sim's FIDELITY OF
CONSEQUENCE, not fidelity of appearance. Visual polish without correct causality
teaches wrong instincts confidently — negative transfer. A crude sim with
honest physics out-teaches a beautiful sim with theater physics every time.
*Estate: THIS IS THE CORE JUSTIFICATION OF THE ENTIRE ESTATE ARCHITECTURE.
The beams can be ugly as long as the wire is honest. The visual tier can
upgrade later because the consequence layer was built first. The thin-slice
ordering was not caution — it was pedagogy physics. And the accountability
canon follows: a pretty sim teaching wrong rigging is WORSE than no sim.*

### 2.4 Digital twins — the identity claim [PRACTICE]
A twin is not a copy; it is a live correspondence maintained by data flow.
The twin relation decays (real system drifts, twin doesn't know) — twinning
is a process, not an artifact. Trust in a twin must be continuously re-earned
through comparison.
*Estate: production-world as twin of real venues: the correspondence is
currently one-directional (venue->sim). Live twinning (real sensor data
updating the sim) is the eventual membrane completion. Marked as horizon,
not commitment.*

---

## 3. CONTROL CROSSING THE BOUNDARY

### 3.1 Actuation is physics, decision is computation [LAW-ish structural]
Every control system has the same anatomy: sense (physics->information),
decide (information->information), actuate (information->physics). The two
boundary crossings are where truth is won or lost; the computation in the
middle is the easy part.
*Estate: showcontrol in one sentence. The brain decides in pure information;
the wire crossing to fixtures is information->physics; the room's response
(ideally, with sensors) is physics->information. The membrane is real both
directions.*

### 3.2 Latency across the membrane [LAW — physics]
Physical actuation has inertia; computation has latency; control loops
contain both. A mover's pan mechanism cannot teleport — slew rates,
acceleration limits, settling time are physical constraints the protocol
layer cannot see but the operator feels instantly.
*Estate: fixture movement truth in production-world currently interpolates.
Real movers have acceleration curves, mass, resonance. The physics-library
lane extends here eventually: actuator dynamics as sim truth. Horizon item.*

### 3.3 Safety systems are cross-domain by necessity [PRACTICE]
Emergency stops, interlocks, load limiters: safety lives at the boundary —
computation can request, but physics must be able to refuse. The independent
safety layer (hardwired, not software-mediated) exists because software is
not trustworthy enough to be the last line. EVER.
*Estate: the accountability canon's engineering face. When semi-to-stage
models safety systems, the hardwired/soft layering must be represented
honestly — including in the sim, which must never teach that software
interlocks suffice. They do not, in any domain, ever.*

---

## 4. THE HUMAN IN THE LOOP — the third boundary

### 4.1 Situation awareness is the scarce resource [PRACTICE — human factors]
Automation changes the human's job from doing to monitoring — and humans are
bad monitors of mostly-reliable systems (vigilance decrement). When the
automated system fails, the out-of-loop human must reconstruct context under
pressure, exactly when time is shortest.
*Estate: Bainbridge again, extended. Showcontrol's design consequence: the
operator must always know what the brain is doing and why — legibility is
safety. The HUD/debug overlays are not dev tools, they are the awareness
channel. Production-world inherits this as design law.*

### 4.2 Skill decay in automated environments [PRACTICE]
Skills not exercised atrophy. Automated systems remove the practice that
maintains the skill needed when automation fails. Deliberate manual practice
modes are a safety feature, not nostalgia.
*Estate: production-world as skill-MAINTENANCE infrastructure. The craft
layer (hands-path rigging, manual console operation) is not retro flavor —
it is the practice that keeps human capability alive alongside the automated
brain. This is the strongest justification yet for the two-interface canon.*

---

## ESTATE SYNTHESIS [INFERENCE]

The three strands form one structure:
- PHYSICS (strand A): what nature permits
- SOFTWARE (strand B): what computation permits
- CROSS (this document): what the boundary permits — measurement, validation,
  control, and the human holding both sides together

The estate's deepest pattern is visible in hindsight: EVERY canon banked this
year is one of these principles wearing domain clothes. The amplifier canon
is Bainbridge 1983. The oracle doctrine is calibration theory. Truth-grading
is tolerance accounting. The membrane is verification-vs-validation. The
estate did not invent these — it re-derived them honestly from need, which is
exactly how principles are supposed to be rediscovered. The research program's
job now: map the rediscoveries onto the source literature so the estate knows
what it stands on and can read forward into what it has not yet derived.
