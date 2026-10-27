#!/bin/bash
# ops-web deploy — runs ON THE VPS (cron). The model: VPS pulls and
# serves; it never builds and nothing reaches back.
#
# Requires: a git checkout of sentinal-ops on the box (read-only pull
# is enough — no node needed; the dist is committed to the repo).
#
#   */5 * * * *  /opt/sentinal-ops/web/deploy.sh >>/var/log/ops-web-deploy.log 2>&1
set -euo pipefail

OPS_REPO=${OPS_REPO:-/opt/sentinal-ops}
WEB_ROOT=${WEB_ROOT:-/var/www/sentinal-systems/dist}

git -C "$OPS_REPO" pull --ff-only --quiet
rsync -a --delete "$OPS_REPO/web/dist-ops-web/" "$WEB_ROOT/"
echo "$(date -u +%FT%TZ) synced -> $WEB_ROOT"
