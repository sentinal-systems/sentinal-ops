# MAC-BRAIN-BUILD — always-on verification node on the M1 MacBook

status: PREP DOC, operator-executable. build it on the mac same as we work here.
written 2026-12-28. supersedes the dead mac-node spike (that design made the mac
THE brain home + web-server-parity; this one makes it a SECOND INDEPENDENT
VIEWPOINT that reconfirms findings. validation culture at infrastructure scale.)

## Role

```
the mac is the estates second pair of eyes:
- runs copilot (daemon + electron HUD) full-time, native macOS arm64
- ingests the same immutable sources (journal shards, registry, atlas)
  and computes its OWN copilot.db - re-derivation beats replication.
  consistency is eventual and exact by construction; no consensus
  machinery. same trick as the timekeeper, brain-scale
- reconfirms findings independently: github drift, doctrine checks,
  local-vs-estate differential. agreements and disagreements both get
  written back to the journal as second-viewpoint entries
- dual-mode: connected (sync flowing) / airgapped (local-only, the
  toggle already exists: POST /config/airgap). the brain must never
  need the network to THINK - only to synchronize
```

already load-bearing in the codebase (do not rebuild):
- `config.json` carries `node_role` (currently "primary" on the main rig)
- airgap is a live config flag + endpoint
- `src/remotesync.ts` implements local-HEAD-vs-github drift statuses
  (synced / remote-ahead / local-ahead / diverged / no-local-checkout)

## Why native macOS (not the UTM VM)

the VM argument belonged to the web-server-parity role, which the VPS now
owns. copilot is type-stripped TS on Node 24 with zero linux-specific deps.
native unlocks apple-silicon ollama acceleration - the mac carries its own
embedding/router models instead of leaning on the main rig.

## Prerequisites

- M1 macbook, macOS current, plugged in permanently on the LAN
- logic pro / personal use untouched - the brain lives in its own folder
- a github-auth'd git credential setup on the mac (credential manager or ssh key)

## Build order

### 1. toolchain
```
brew install git node@24          # or the official node 24+ macOS arm64 pkg
node --version                    # must be >= 24.14 (type-stripped TS)
brew install --cask ollama        # or the ollama.app download
ollama pull qwen2.5:3b            # router model
ollama pull nomic-embed-text      # embedder
ollama pull qwen2.5-coder:7b      # worker - OPTIONAL, needs the ram headroom
```

### 2. repo layout - SIBLING CLONES, non-negotiable
copilot resolves the journal as `../sentinal-ops/journal` relative to itself.
the layout must be one parent folder containing both repos:
```
mkdir -p ~/sentinal-estate && cd ~/sentinal-estate
git clone <sentinal-copilot-repo-url>
git clone <sentinal-ops-repo-url>
cd sentinal-copilot && npm install
cd console && npm install         # electron HUD
```

### 3. config.json edits for the mac node
```
allowed_roots:  mac paths only, e.g. ["/Users/<you>/sentinal-estate"]
                the windows paths mean nothing there - entities not local
                to the mac simply do not index, WHICH IS THE FEATURE:
                the local-vs-estate differential is visible by construction
node_role:      "mac-verify"      (was never load-bearing code, but journal
                entries + status surfaces should know which eyes see what)
hygiene:        disable it - dst_root is a windows archive path and the
                mac must never perform estate file operations on partial view
github.orgs:    unchanged - the drift cross-check is the point
ollama_host:    unchanged (localhost) - native ollama serves the same api
airgap:         false normally; true whenever the node should go dark
```

### 4. first boot + verification
```
cd ~/sentinal-estate/sentinal-copilot
npm start                         # daemon on 127.0.0.1:8890
curl -s http://127.0.0.1:8890/health      # expect ok:true
curl -s http://127.0.0.1:8890/status      # ollama + index stats
curl -s http://127.0.0.1:8890/time        # the timeclock should answer
npm test                          # the 12-test suite must pass on macOS
cd console && npm start           # electron HUD over the daemon
```
then the real verification: run the proactive cycle, let remotesync refresh,
and compare its drift verdicts against the main rigs. the first disagreement
you find is the node earning its keep.

### 5. always-on hardening
```
sudo pmset -a sleep 0 displaysleep 10    # never system-sleep on AC
# lid-close behaviour: pmset alone wont fully solve clamshell without
# power adapter + external display quirks; test it, fall back to
# keeping the lid open on a stand
```
launchd autostart - the mac equivalent of the windows ensure script.
write ~/Library/LaunchAgents/uk.sentinal.copilot.plist running
`node src/server.ts` with WorkingDirectory the copilot repo, keepalive true.
same idempotent shape: health-check first, never double-spawn
(the plist keepalive handles restart-on-crash for free).

## What does NOT port (honest list)

- PowerShell estate tooling (Invoke-DoctrineCheck, Restart/Ensure scripts)
  - doctrine checks need a bash/node translation layer or stay main-rig
- the estate hardware monitor (LHM/pawnio is windows sensor land)
- registry entities pointing at windows-only paths index as absent -
  correct behaviour, not a bug. the macs estate view is honestly partial
  and says so
- STT/audio paths untested on macOS - treat as unknown until exercised

## The sync model

git IS the cross-network substrate, same as canon always said:
- mac pulls sentinal-ops + sentinal-copilot on a cadence (launchd or cron)
- verification entries written on the mac land in
  `sentinal-ops/journal/<month>.mac-verify.jsonl` - a DISTINCT author
  namespace keeps the append-only shards merge-clean forever, no
  conflicts by construction
- push back upstream; the main rig ingests them within the hour and the
  second viewpoint becomes part of estate memory proper

## Sequenced definition of done

1. daemon + HUD running native, tests green on macOS
2. ollama router+embedder warm locally, semantic search answering
3. first independent remotesync drift verdict journaled from the mac
4. airgap toggle exercised both directions and journaled
5. survives a reboot unattended (launchd + pmset proven)
6. one full week always-on without operator intervention

## The round-trip canon (operator 2026-12-28) - this lane is bidirectional

the mac is not just a verification satellite: it is the V2 PROVING GROUND.
the main rig keeps running v1 as the known-good baseline - untouched,
stable, serving. the unified ops/atlas/copilot brain (v2 architecture)
gets built and proven on the mac against real workloads and real sync.
when v2 proves out, it comes BACK to the main rig as a promotion, not a
rewrite: v1 baselines are already measured, so v2s improvement is
demonstrable rather than claimed. blue-green deployment at estate scale -
the spare-path instinct applied to the brain itself. the experiment can
never cost the working system, because the working system never stops.

unification note: copilot already INGESTS registry/atlas (read-only).
full unification in v2 means deciding what the one brain actually is -
ingest-and-project (current) vs deeper consolidation. that decision is
deliberately deferred to the mac build itself: prove the shape on the
spare path, then write down what was learned.
