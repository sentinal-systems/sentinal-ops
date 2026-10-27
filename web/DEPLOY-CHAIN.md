# ops-web deploy chain

Model: **VPS pulls and serves.** No build on the VPS, no reach-back,
no runtime processing. The committed `web/dist-ops-web` is the truth.

## Local (after any ops/atlas work)

    pwsh tools/ops-sync.ps1

atlas scan + commit -> publish dist -> commit ops -> push both repos.

## VPS (one-time setup)

    git clone https://github.com/sentinal-systems/sentinal-ops.git /opt/sentinal-ops
    crontab -e
    */5 * * * * /opt/sentinal-ops/web/deploy.sh >>/var/log/ops-web-deploy.log 2>&1

`deploy.sh`: `git pull --ff-only` + rsync `web/dist-ops-web/` -> web root
(`$WEB_ROOT`, default `/var/www/sentinal-systems/dist`).

## Failure semantics

- Pull is `--ff-only`: direct edits on the VPS checkout stop the deploy
  rather than fight — the repo is the truth, not the box. Check the log.
- Every publish regenerates `data/published_utc.txt` — the panel's
  visible freshness stamp; verify served output matches the last push.

## Verify

    curl -s https://sentinal-systems.uk/ops/data/published_utc.txt
    # compare with web/dist-ops-web/data/published_utc.txt
