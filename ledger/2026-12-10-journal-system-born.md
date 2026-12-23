# 2026-12-10 — the journal system is born; estate begins self-recording

## Decision
The estate's shared cognition layer established: append-only JSONL journal,
per-author monthly shards (harry / devin / copilot), zero file-lock collisions
by construction. Work history lives in `journal/`; estate state lives in
`registry/` + atlas. This is the day the estate's memory organ switched on —
everything before it is archaeology, everything after is curation.

## Evidence
- SCHEMA.md + journal-append.mjs helper written; copilot src/journal.ts wired.
- VPS copilot mirror verified live end-to-end same day (approval-race fix,
  journal dedup).
- win11-lean proving protocol agreed BEFORE trusting real workloads:
  cold-boot floor verification first — measure-then-trust applied to estate
  infra itself.

## Significance
The first entry in the journal is the journal recording its own creation.
From this date the estate accumulates searchable operational memory
automatically; copilot indexes it; the offline minds can query it.
