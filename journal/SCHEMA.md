# Journal — shared cognition layer

Append-only JSONL journal shared by all three estate authors: **harry**
(operator), **devin** (coding agent), **copilot** (sentinal-copilot daemon).
It is the system of record for *work*: what was decided, what was handed
off, what transitioned. Estate *state* lives in `registry/` + atlas;
work *history* lives here.

## Layout

```
journal/
  YYYY-MM.<author>.jsonl     # monthly shard, one stream per author
```

Per-author files mean zero file-lock collisions and zero merge conflicts —
writers never share a file. Readers glob `journal/*.jsonl` and sort by `ts`.

## Line format

```json
{"id":"20261210T121400Z-devin-a1b2","ts":"2026-12-10T12:14:00Z","author":"devin","kind":"handoff","summary":"…","refs":["sentinal-copilot","d5eaf58"],"supersedes":null}
```

| field | contract |
|---|---|
| `id` | `<UTCcompact>-<author>-<4char nonce>` — deterministic, globally unique, idempotent ingest PK |
| `ts` | ISO-8601 UTC |
| `author` | `harry` \| `devin` \| `copilot` |
| `kind` | `handoff` \| `decision` \| `note` \| `event` |
| `summary` | one line, human-readable |
| `refs` | entity ids, commit shas, `journal:<id>` links — optional |
| `supersedes` | `id` of an earlier entry this corrects — optional, latest-wins on read |

## Kind semantics

- `handoff` — end-of-work summary. One per work session, composed
  deliberately (not a tool-call stream).
- `decision` — a choice was made: approved/rejected proposal, lane
  assignment, contract change.
- `note` — miscellaneous context, no lifecycle.
- `event` — machine-written state transitions. Copilot writes ONLY these,
  and only on transitions: approval resolved, first-seen finding class.
  Routine heartbeats stay in `copilot.db` — the journal must never become
  telemetry noise.

## Writers

- **copilot** — `src/journal.ts` `journalAppend('copilot','event',…)`;
  ingests all streams into `copilot.db.journal_entries` each proactive run.
- **devin / harry** — `node tools/journal-append.mjs --author <a> --kind <k> --summary "…" [--refs a,b] [--supersedes <id>]`
  (run from anywhere; resolves the repo relative to the script).

## Readers

- copilot: `GET /ops/journal?limit=N`, dispatch context tail,
  `journal_entries` table (id PK → ingest is idempotent).
- devin: `tail -n 30 journal/$(date +%Y-%m).*` at session start.
- harry: HUD journal panel.

Retention: append-only forever — a few KB/day; git is the audit trail.
Corrections are new entries with `supersedes`, never edits.
