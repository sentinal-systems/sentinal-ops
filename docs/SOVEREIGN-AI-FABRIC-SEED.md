# SOVEREIGN-AI-FABRIC-SEED — the estate's own ai service concept

Captured 2026-12-28, operator walk-thought, scoped in conversation same day.
This is a SEED — parked with substance, not a build order. Related seeds:
ROOFTOP-VR-SEED.md (parked), DIG-SITE-SUBSTRATE-SPEC.md (side research).
Possibly the unnamed second lane taking shape — treat with that weight.

## The concept (operator-framed)

Anthropic's founding move — principles-first, careful capability scaling,
posture documented before capability exists — but estate-versioned:
sovereign-local instead of cloud-scale. A distributed ai fabric of thin
nodes on operator-authorized devices within his own subnet, offline-first,
carrying MORE than standard software engineering baked in.

Two tiers:
- **PUBLIC tier — the product.** Not estate-locked. The differentiator is
  not model size (unwinnable fight) but the baked-in canon: first principles,
  engineering laws, cross-domain instruments (hooper's law et al). thin-but-
  wise vs big-and-generic. offline-capable, repeatable safe instances.
  footfall-shaped for discovery, capability-shaped for charging.
- **IN-HOUSE tier — the fabric.** Multi-user, cross-comms between authorized
  instances, sync across devices. The estate eats its own cooking first;
  the trust ladder governs capability rollout by evidence.

Portal-shaped distribution: operator clicks in from sentinal-systems.uk,
opens their own admin-only instance.

## The baked-in layer (the actual product)

Three tiers of education, all evidence-tagged — what generic ai purposely
omits or dilutes:
1. **the laws** — cross-domain first principles (brooks, hofstadter, gall,
   mass conservation across soil/audio/hydraulics/compute — knowing the
   law from the costume)
2. **the scars** — evidence-tagged lessons, each with the failure that
   taught it. lessons.jsonl IS the seed of this corpus, already working
3. **the instruments** — domain knowledge as working tools, not trivia
   (hooper's law is an instrument in practice, not a factoid)

The fabric's intelligence is a SYSTEMS property, not a model property:
individual thin nodes are weak; nodes with shared memory, verified routing,
trust-scored delegation and baked canon are collectively something none
are alone. capabilities are structure, not files (operator canon same day).

## The security architecture (operator-directed, the hard constraint)

"the safely part is the issue — it exposes machines online that are not
typically." Solution shape: READ-ONLY BOTH WAYS + encryption.

- **home nodes never listen.** no inbound ports, no service exposure.
- **outbound**: node publishes encrypted artifacts to rendezvous dead-drop
  (vps natural fit — already sovereign). append-only, signed.
- **inbound**: node POLLS and pulls encrypted artifacts back. consumes
  data, never connections.
- **end-to-end sealed node-to-node**: the relay cannot read what it
  carries. compromise the vps, win a pile of sealed envelopes.
- **commands cross as data, never channels**: signed typed work-order
  artifacts validated against the node's OWN local policy. the network
  proposes; only the node disposes. nothing executable is accepted.
- **the boundary split**: fast and open inside the fence (subnet),
  slow and sealed across it. interactivity never crosses.

Cost honestly noted: poll-pace not connection-pace. fine for sync and
distributed work; wrong for interactive control, which stays subnet-local.

## Estate prior art (already half-built)

- pi-ai repo: arm64 thin-node hardware lane, bench harness shipped
- copilot daemon: dispatcher, doctrine injection (the fabric remembers
  even though the model cannot learn — the weird bit, operationalized)
- trust ladder + delegate harness: careful capability scaling, measured
- sovereign-capability-guardrails doctrine: governance pre-written
- telemetry publisher: outbound-only queue-to-disk pattern in production
- dirt-sync-bench: measured proof the estate understands sync/coalescing
  at implementation depth (product IP for the sync layer)
- AudioTransport/RDMA: proven low-latency comms vocabulary

## Hard problems scoped (not yet answered)

1. capability economics: where inference runs for public users (their
   device / estate vps / their subnet) IS the business model decision
2. multi-instance sync is consensus-adjacent — offline-first means
   conflict resolution design. coalescing replication pattern exists
   but multi-writer is a different discipline
3. auth across the public boundary must be architectural not policy —
   public users are not the estate; red lines in structure not documents
4. smallest-useful-node question: is a pi5 a citizen or a toy — pi-ai
   bench answers with numbers
5. first workload: fabrics die without one. candidates: estate ops
   distribution, osint feed processing, sim compute offload

## Scope guardrails

- sovereign triad applies: own everything, rent nothing, charge honestly
- red lines architectural: sovereignty as resilience, never offense
- single-player-first analogue: in-house tier is the proving ground,
  public tier ships only what in-house has already verified
- does not preempt the sim lane or any spine work. parked seed.

## The world-spine corollary (operator canon 2026-12-28)

The name is the tell: sentinel, one vowel from sentience — the dream held
at arm's length. Viewpoints, not sentience. But IF machine cognition is
ever achieved, it cannot be born into raw real-world output. A mind
theorising about reality it cannot verify is an oracle guessing. It
needs first a closed world where ground truth is KNOWN — every cause,
every effect, every conserved quantity measurable because we wrote the
conservation laws ourselves.

**The globe is that world.** Terrain obeying mass conservation, physics
ticking deterministically, weather replayable exactly — a proto-mind of
woven thin nodes can form theories inside it and have them PROVEN or
BROKEN against known truth. Then the delta between what works in the
spine and what the real world demands IS the implementation spec:
sensors, actuators, tolerances, latencies fall out of measured divergence
instead of upfront imagination.

This makes the estate's existing canons retroactively load-bearing:
mass conservation, entries-parsed-never-fabricated, validation culture —
they are not quality discipline, they are what makes the globe a truthful
world worth theorising in. **A world spine that lies to its inhabitants
is worse than no world.** The fabric is the cognition-weaving; the globe
is the world it weaves within. Two lanes, one organism.
