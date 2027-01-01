# FIRST PRINCIPLES — PURE SOFTWARE
Permanent estate reference. Strand B of the first-principles research program.
Devin, 2026-12-31. Truth grading:
[LAW] — mathematical/logical necessity, no exceptions
[THEOREM] — proven within stated model
[PRACTICE] — hard-won engineering consensus, not provable but load-bearing

Estate application notes in italic.

---

## 1. COMPUTATION — what machines can do at all

### 1.1 The halting constraint [THEOREM — Turing 1936]
No program can decide, in general, whether another program terminates.
Undecidability is not an engineering limitation — it is mathematical fact.
Consequence: all static analysis is approximation; all verification is partial.
*Estate: this is the deep reason the estate is test-first rather than
prove-first. Perfect verification is impossible in principle; empirical
evidence is not a fallback, it is the only available substance.*

### 1.2 State and time [LAW]
Computation is transformation of state. All complexity problems are state
problems: how much state, where it lives, who can mutate it, when.
- Shared mutable state is the root of most software failure. Concurrency bugs,
  cache incoherence, distributed inconsistency — same root.
- Time in computation is ordering, not duration. Distributed systems have no
  global clock; only partial ordering (Lamport, happened-before).
*Estate: showcontrol's brain and production-world's fixture states are state-
machines first. The thin-client doctrine — thin view over single truth —
is literally 'minimize who can mutate state'. Canon already, now principled.*

### 1.3 Complexity — the cost shape [THEOREM — within computational models]
O-notation is not pedantry: it is the difference between feasible and impossible.
- O(n^2) at n=10^6 is a trillion operations. No optimization culture fixes
  scaling law. Algorithms beat hardware in the long run, always.
- P vs NP: some problems have no known fast exact solution; approximation and
  heuristics are the honest response, not a cop-out.
*Estate: estate search at 2M files is a scaling problem. The copilot daemon
index exists because brute force scanning died at scale — complexity law
enforcing itself in practice.*

### 1.4 Abstraction and information hiding [PRACTICE]
The only proven method of building large systems: layered abstraction with
narrow interfaces. Each layer hides its mechanism and exposes its contract.
- Leaky abstractions (Spolsky's law): all non-trivial abstractions leak
  eventually. Plan for the leak; do not pretend the abstraction is perfect.
*Estate: the thin-slice doctrine is abstraction discipline applied to time
instead of space: build small verified layers in sequence rather than one
perfect structure at once.*

---

## 2. INFORMATION — what data is

### 2.1 Bits and encoding [LAW — Shannon 1948]
Information is resolution of uncertainty; the bit is its unit. A channel's
capacity is finite and calculable (Shannon limit). Encoding is representation
choice; nothing is representation-free — there is no 'raw data'.
*Estate: DMX512 IS an encoding choice: 8-bit resolution per channel. The
rung-3 oracle correction (0.5x255 truncates to 127) was this principle biting
in practice — quantization is not optional, it is what the wire carries.*

### 2.2 Error detection and correction [THEOREM — coding theory]
Noise is universal; redundancy is the only counter. Checksums detect (with
known probability of missing multi-bit errors); correction costs more bits.
- CRUCIAL: some protocols choose NO protection. DMX512 has no error correction
  and no checksum — a corrupted frame is indistinguishable from a valid one.
  The protocol trusts the wire entirely.
*Estate: this is why the wire-honest twin matters — production-world inherits
DMX's fragility honestly. Glitching fixtures in a real venue are often this:
unprotected data meeting noisy reality. Failure-injection canon has a coding-
theory spine.*

### 2.3 Compression and entropy [THEOREM]
Entropy sets the floor: no compression below the information content.
Lossy compression is perception-model exploitation (JPEG discards what eyes
miss, MP3 what ears miss) — lossy codecs are applied psychoacoustics/psychovision.
*Estate: connects to the physics doc's psychoacoustics boundary. Perceptual
coding is where physics-of-signal meets perception-of-signal.*

### 2.4 Checksums and identity [PRACTICE]
A checksum is a compressed identity claim. Collision resistance is what makes
content-addressing possible. The osint workstation/globe byte-identical
verification is this principle in estate service: identity PROVEN, not assumed.
*Estate: already canon. Now principled: the checksum truth is an application
of information-theoretic identity.*

---

## 3. SYSTEMS — parts in relation

### 3.1 Feedback and control [THEOREM — control theory]
Negative feedback stabilizes; positive feedback runs away. Loop stability
depends on gain and phase — delay in a feedback loop destabilizes even
correct logic. This is why control loops have tuning and why tuning is hard.
*Estate: the brain reacting to music IS a control system. Beat-following is
a tracking loop; section prediction is feed-forward. Control theory is the
formal foundation underneath what showcontrol already does empirically.*

### 3.2 Latency and bandwidth — the two currencies [LAW]
Latency is time, bandwidth is width; they are independent and often confused.
You cannot buy latency with bandwidth. Hopper's nanosecond is the physical
root: distance IS latency because c is finite.
- Speed of light in fiber: ~200,000 km/s — 5 microseconds per km. London to
  New York round-trip cannot be under ~55ms no matter the money spent.
  Physics sets the floor; engineering polishes the ceiling.
*Estate: the console-to-fixture chain is a latency budget. Art-Net at 44Hz
frame rate quantizes time itself — movement smoothness is bounded by protocol
timing, not rendering. The sim inherits real timing truth.*

### 3.3 Consistency, availability, partition tolerance [THEOREM — CAP, Brewer]
Under network partition, choose consistency OR availability — never both.
Not a design preference; a forced choice. Everything else is specifying
WHICH failures you tolerate, not whether.
*Estate: showcontrol running a real venue must decide what happens when the
network splits: freeze look (consistency of output) vs keep reacting
(availability of response). The choice should be deliberate, not emergent.*

### 3.4 Failure is the normal case [PRACTICE — distributed systems doctrine]
At scale, failure is continuous, not exceptional. Design for partial failure:
timeouts, retries with backoff, idempotency, graceful degradation.
- Idempotency: operations safe to repeat. Retries without idempotency create
  duplicate effects — the most common distributed bug class.
*Estate: failure-injection canon formalized. The chaos-engineering lane is
this principle operationalized: systems honest about failure get tested
against failure deliberately.*

---

## 4. PROTOCOLS — agreements that make systems one

### 4.1 What a protocol IS [LAW-ish, definitional]
A protocol is shared expectations: framing (where messages start/end),
semantics (what bits mean), timing (when things happen), error behavior
(what happens when things go wrong). Any two systems interoperating have a
protocol — the question is whether it is explicit or accidental.
*Estate: Art-Net, sACN, DMX512, MIDI, OSC — the production industry's protocol
stack is the estate's working material. Understanding them as INSTANCES of
general protocol theory is what lets the twin be honest: implement the general
correctly and the specific follows.*

### 4.2 DMX512 specifically [VERIFIED standard — ANSI E1.11]
- 512 slots per universe, 8 bits each, async serial at 250 kbit/s.
  Break + mark-after-break framing. Refresh up to 44Hz maximum.
- One transmitter, many receivers, no addressing in-band — position in frame
  IS the address. No error detection. No acknowledgment. Pure broadcast trust.
*Estate: rungs 1-3 implement this honestly. The 'position is address' design
is why patching exists as a craft — the patch IS the meaning-layer the wire
does not carry.*

### 4.3 Layering — the interoperability engine [PRACTICE — OSI lesson]
Protocols stack in layers; each layer speaks only to its peer layer on the
other side. Interoperability comes from layer boundaries respected, not from
universal compatibility. The end-to-end principle: intelligence at the edges,
dumb pipes in the middle.
*Estate: Art-Net rides UDP/IP — the lighting industry adopted end-to-end
thinking when it moved from dedicated wires to networks. The estate's own
architecture (sim/real membrane) is layering doctrine applied to truth itself.*

---

## 5. VERIFICATION — how software earns trust

### 5.1 Testing proves presence, never absence [LAW — Dijkstra's dictum]
Tests can show bugs exist; they cannot show bugs do not exist. Coverage is
necessary, never sufficient. The oracle problem: every test needs a source of
truth to check against — and oracles are the scarce resource.
*Estate: the entire oracle doctrine — exhaust oracles in cost order, files-as-
truth, system-as-oracle — is this principle operationalized. The estate already
lives here; now the principle is named.*

### 5.2 Types and static guarantees [THEOREM — within type systems]
Type systems are lightweight proof: they eliminate entire error CLASSES at
compile time rather than instances at runtime. Tradeoff: expressiveness vs
guarantee strength. No type system catches intent errors.
*Estate: the venue-file precision/flags discipline is a manual type system
for epistemics — truth grades as types. Same idea, different domain.*

### 5.3 Reproducibility [PRACTICE]
A result that cannot be reproduced is not a result. Builds, tests, simulations:
deterministic or seeded, pinned dependencies, recorded environments.
*Estate: snapshot-setup/environment.yaml doctrine, locked manifests, the
verification harnesses — already canon, now principled. The 21/21 test state
means nothing without reproducibility underneath.*

---

## 6. HUMAN-COMPUTER BOUNDARY

### 6.1 The user is part of the system [PRACTICE]
Every system boundary is arbitrary; the operational truth includes the human.
Error messages, defaults, and undo are correctness features, not polish.
- Principle of least astonishment; progressive disclosure; make wrong actions
  hard and right actions easy. These are engineering constraints, not style.
*Estate: the console-object canon — consoles as control matrices with skins —
is exactly this. The skin is where the human joins the system; getting the
skin right is systems engineering.*

### 6.2 Automation amplifies design intent [PRACTICE — cf. amplifier canon]
Automation does not remove human error; it amplifies the error content of the
design. Systems that are mostly automated fail harder when they fail because
the human is out of the loop (ironies of automation, Bainbridge 1983).
*Estate: THE AMPLIFIER CANON IS THE ESTATE VERSION OF A 1983 INSIGHT.
Bainbridge's ironies predate the AI age by four decades. Marked: estate
rediscovery, not estate novelty — the first-principles research program exists
to catch exactly these.*

---

## OPEN RESEARCH QUEUE (software)
- formal reading: Lamport time/ordering papers as source-of-record
- control theory proper: PID loop math for the brain's tracking systems
- MIDI/OSC protocol comparison vs DMX family — the control-protocol genera
- Shannon's original channel capacity papers — the estate cites the limit
  but has not read the proof
- queueing theory basics: latency under load is nonlinear (Kingman) — matters
  for showcontrol real-time guarantees
