#!/bin/bash
# ops-web deploy — runs ON THE VPS (cron). Model: VPS pulls and
# serves; it never builds and nothing reaches back.
#
# server.mjs reads dist-ops-web from disk per request, so once the
# checkout pulls, the panel is live — no restart, no sync step.
# Point server.mjs --data at $OPS_REPO/web/dist-ops-web.
# If --data must serve a separate dir instead, set OPS_DATA and the
# rsync runs too.
#
#   */5 * * * *  /opt/sentinal-ops/web/deploy.sh >>/var/log/ops-web-deploy.log 2>&1
set -euo pipefail

OPS_REPO=${OPS_REPO:-/opt/sentinal-ops}
OPS_DATA=${OPS_DATA:-}   # optional separate --data dir

git -C "$OPS_REPO" pull --ff-only --quiet

if [ -n "$OPS_DATA" ]; then
  rsync -a --delete "$OPS_REPO/web/dist-ops-web/" "$OPS_DATA/"
  echo "$(date -u +%FT%TZ) pulled + synced -> $OPS_DATA"
else
  echo "$(date -u +%FT%TZ) pulled — server reads $OPS_REPO/web/dist-ops-web live"
fi
