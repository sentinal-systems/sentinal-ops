# 2026-12-21 — Operator direction: ISOLATE, then INHERIT-and-DIRECT

The governance-loop vision refined in operator's words: isolate the machinery,
redo it so it can inherit and direct other estates.

## What this means architecturally

**Three separations:**
1. **Machinery** — checkers, sync, validators, schemas, proposal lane. Already
   mostly estate-agnostic by accident of good habits (doctrine checker: zero
   hardcoded paths).
2. **Configuration** — estate-specific but machine-readable: config/roots.json
   is the existing pattern ("ops owns, consumers ingest"). This is where
   estate-identity SHOULD live.
3. **Instance data** — registry contents, queue, journal, lessons. This
   estate's truth. In the productized shape, this is what the customer brings
   — or what INHERIT bootstraps.

**INHERIT mechanically means:** point at a foreign estate (a pile of project
dirs), scan it, and bootstrap — propose entities, propose a queue, propose
first lessons. The estate doesn't adopt the machine; the machine adopts the
estate. Tonight's xref/adjudication tooling is accidentally a primitive
INHERIT prototype: it scans foreign roots and produces registration proposals.

**DIRECT is what already works** — queue, doctrine gates, verification,
ledger — but proven only against the estate it grew up in.

**The test of agnosticism:** the machine must adopt an estate it did not grow
up in. This estate is the reference implementation, not the product.

## Honest distance from here to there

Not research — engineering. The proof pieces exist scattered: roots.json
(config injection), xref scripts (foreign-estate scanning), proposal lane
(AI-safe change machine), doctrine checker (verification). What's missing is
the unified shape: one machine, config-injected, with an inherit-mode entry
point. Sizable but not speculative.

## Operator refinement — the anatomy of INHERIT (2026-12-21)

"Inheritance is basically archaeology mixed with authored estate reading
or directed roots."

Decomposed into three proven ingredients:
1. **Archaeology** — per-directory dig: what is this, when touched, what is
   inside vs what the name claims. Proven today on the windsurf-spikes pass.
2. **Authored-estate reading** — provenance classification: system-authored
   vs downloaded-in, mechanically detectable (-main/-master zips, vendor
   installers, SDKs). The sort key that makes bulk adjudication safe.
3. **Directed roots** — the foreign operator declares where the estate
   lives; roots are configuration, not discovery. The machine never crawls
   blindly. roots.json is already exactly this shape.

Corollary: INHERIT is not a scan, it is an INTERVIEW — the machine asks
"where are your roots" and then reads what it is pointed at, classifying
by provenance. The operator of the foreign estate is the first oracle.

## Operator decision — visibility sequencing (2026-12-21)

Atlas does NOT get external visibility as a standalone step. External
visibility arrives only with the fully integrated ops+atlas+copilot external
product. The ordering is deliberate: visibility is a consequence of
productization, not a precursor — no half-integrated public surface that
would then constrain the product's shape by accidental commitment.
