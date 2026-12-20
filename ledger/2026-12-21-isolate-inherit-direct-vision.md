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
