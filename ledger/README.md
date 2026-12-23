# The Ledger — curated estate memory

## The two-layer system

```
journal/   THE FULL COPY - append-only jsonl, every handoff/decision/note/
           event, written live by all three authors (harry/devin/copilot).
           this IS the self-archive lane: nothing is curated away, nothing
           is lost. monthly shards, indexed by copilot, synced to github
           daily, riding the 3-2-1 rotation.
ledger/    THE CURATED COPY - the entries that MATTER. milestones, decisions
           with teeth, measured lessons. written deliberately, citing the
           journal as evidence layer.
```

The rule: the ledger never contains information that isn't in the journal or
a repo somewhere — it *curates*, it doesn't originate. If the ledger burns,
the journal rebuilds it. If the journal burns, the ledger is the summary of
what mattered. They are each other's backup at different fidelity.

## Writing entries

- One file per milestone: `YYYY-MM-DD-short-slug.md`
- Format follows the existing entries: Decision / Evidence / Invariants or
  Significance. Evidence means MEASURED — commits, numbers, probe results.
  Assertions without receipts don't belong here (doctrine §9.4).
- Reconstruction entries (pre-journal era) must name their sources — git
  archaeology is inference, not record, and says so.

## The reconstruction gap

The journal system was born 2026-12-10. Ledger curation died after the Oct 27
entry. The stretch 2026-10-28 → 2026-12-09 is reconstructable only from git
histories and checkpoint files across the estate — a pending archaeology pass,
not urgent but owed. Entries from that era should be dated by evidence and
marked as reconstruction.
