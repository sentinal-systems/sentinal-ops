# SENTINAL-OPS — the system of record for Sentinal Systems UK

The umbrella exists here, in versioned files — not in one head and
scattered folders. Registry + queue + ledger + doctrine checks +
proposal inbox. The Electron console in `console/` renders it;
`DASHBOARD.md` is the committed, GitHub-rendered mirror.

**Read `PLAN.md` first — it is the constitution.**

## The rules of the record

1. **Git history is the audit trail.** Ledger is append-only — amend by
   superseding entry, never edit the past.
2. **Claims need evidence.** `state=released` requires a release with a
   tag; endpoints may only be localhost; `unverifiable` is honest.
3. **Nothing self-merges.** Proposals (human or AI) land in
   `proposals/inbox/`, validate via `Invoke-ProposalCheck.ps1`, and the
   operator merges with `-Apply`. A model never writes the record.
4. **`private-rd` never goes public.** Game tooling et al. tracked but
   `public:false` — excluded from every public projection.
5. **Read-only across the boundary.** sentinal-ops never writes into
   product repos; it references them by declared ids only.

## Run it

```powershell
# The check — verifies the record against reality
pwsh -File checks\Invoke-DoctrineCheck.ps1        # or powershell.exe

# The console — Electron UI over the same record
cd console && npm install && npm start

# The proposal loop
pwsh -File checks\Invoke-ProposalCheck.ps1        # validate inbox
pwsh -File checks\Invoke-ProposalCheck.ps1 -Apply # operator merge
```

## Map

| Path | What |
|---|---|
| `PLAN.md` | Constitution — doctrine self-compliance, phases, scope |
| `registry/` | Entity records + SCHEMA.md |
| `queue.json` | Ordered pull-list, operator-owned |
| `doctrine/RULES.json` | Machine-checkable doctrine |
| `ledger/` | Append-only decision record |
| `proposals/` | Typed change inbox (AI lane) |
| `checks/` | The engine — produces truth |
| `console/` | Electron surface — renders truth |
| `DASHBOARD.md` | Generated — the console's committed mirror |
| `status/status.json` | Machine-readable check output |

## Publication chain

`web/dist-ops-web` is committed — the deployed truth is a versioned artifact.

**Standing rule:** after ANY change here or in sentinal-ops-atlas, run:

```powershell
pwsh -File tools\ops-sync.ps1         # full: atlas rescan -> publish -> commit -> push
pwsh -File tools\ops-sync.ps1 -NoScan # ops-only edits (registry, queue, ledger)
```

The VPS pulls and serves — `web/deploy.sh` on cron (see `web/DEPLOY-CHAIN.md`).
Nothing reaches back; the panel follows the last push.
