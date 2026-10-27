# ops-web deploy chain

Model: **VPS pulls and serves.** No build on the VPS, no reach-back.
The committed `web/dist-ops-web` is the truth.

`web/server.mjs` reads the bundle from disk **per request** — once the
checkout pulls, the panel is already serving the new state. No restart,
no sync step.

## Local (after any ops/atlas work)

    pwsh tools/ops-sync.ps1

atlas scan + commit -> publish dist -> commit ops -> push both repos.

## VPS (one-time setup)

    git clone https://github.com/sentinal-systems/sentinal-ops.git /opt/sentinal-ops
    # private repo: deploy key or PAT on the clone — outbound-only, nothing inbound
    # point server.mjs --data at /opt/sentinal-ops/web/dist-ops-web
    crontab -e
    */5 * * * * /opt/sentinal-ops/web/deploy.sh >>/var/log/ops-web-deploy.log 2>&1

`deploy.sh` = `git pull --ff-only`. If `--data` must stay a separate
dir, set `OPS_DATA=/path` and it rsyncs too — but reading the checkout
live is the intended layout.

## Failure semantics

- Pull is `--ff-only`: direct edits on the VPS checkout stop the deploy
  rather than fight — the repo is the truth, not the box. Check the log.
- Every publish regenerates `data/published_utc.txt` — shown on the
  panel's landing page ("PUBLISHED ... UTC").

## Verify

    # panel landing shows the stamp — must match the estate's last publish:
    curl -s "https://sentinal-systems.uk/ops/?code=<admin code>" | grep -o 'PUBLISHED.*UTC'
    cat web/dist-ops-web/data/published_utc.txt
