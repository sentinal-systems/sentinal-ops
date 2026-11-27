#!/usr/bin/env node
// discord-digest — posts a sanitized ops summary to the staff Discord
// webhook when something changed since the last post. Runs hourly on
// the VPS via sentinal-discord-digest.timer.
// Requires DISCORD_ADMIN_WEBHOOK in the environment (env file only —
// never committed). Output content is sanitized: no server paths,
// no IPs, no secrets.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';

const OPS_DIR = process.env.OPS_DATA_DIR || '/opt/sentinal-ops/web/dist-ops-web/data';
const API_DATA = process.env.API_DATA_JSON || '/var/lib/sentinal-systems-api/data.json';
const ACCESS_LOG = process.env.NGINX_ACCESS_LOG || '/var/log/nginx/access.log';
const STATE_FILE = process.env.DIGEST_STATE_FILE || '/var/lib/sentinal-ops/discord-digest-state.json';
const HEARTBEAT_HOURS = +(process.env.DIGEST_HEARTBEAT_HOURS || 24);
const WEBHOOK = process.env.DISCORD_ADMIN_WEBHOOK;

if (!WEBHOOK) {
  console.log('DISCORD_ADMIN_WEBHOOK not set — skipping digest');
  process.exit(0);
}

const dayAgo = Date.now() - 86400000;
const read = (p) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return null; } };

// ── downloads (last 24h + all-time per product) ──
const api = read(API_DATA) || {};
const downloads = Array.isArray(api.downloads) ? api.downloads : [];
const recent = downloads.filter((d) => Date.parse(d.timestamp || 0) > dayAgo);
const byProduct = {};
for (const d of downloads) {
  byProduct[d.product] = (byProduct[d.product] || 0) + 1;
}
const topProducts = Object.entries(byProduct)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 5)
  .map(([p, n]) => `${p}: ${n}`)
  .join('\n') || 'none yet';

// ── traffic (last 24h of access.log) ──
let reqs = 0, uniq = new Set(), paths = {}, bytes = 0;
try {
  for (const line of readFileSync(ACCESS_LOG, 'utf8').split('\n')) {
    const m = line.match(/^(\S+) \S+ \S+ \[([^\]]+)\] "\S+ (\S+)[^"]*" \d+ (\d+)/);
    if (!m) continue;
    if (Date.parse(m[2].replace(':', ' ')) < dayAgo) continue;
    reqs++; bytes += +m[4]; uniq.add(m[1]);
    const p = m[3].split('?')[0];
    if (!/\.(js|css|png|jpg|ico|svg|woff2?|map)$/.test(p)) paths[p] = (paths[p] || 0) + 1;
  }
} catch { /* log unreadable — report zeros */ }
const topPaths = Object.entries(paths).sort((a, b) => b[1] - a[1]).slice(0, 6)
  .map(([p, n]) => `${p}: ${n}`).join('\n') || 'none';

// ── ops snapshot ──
const state = read(`${OPS_DIR}/state.json`) || { entities: [] };
const byState = {};
for (const e of state.entities) byState[e.state || '?'] = (byState[e.state || '?'] || 0) + 1;
const stateLine = Object.entries(byState).map(([s, n]) => `${s} ${n}`).join(' · ');
let published = 'unknown';
try { published = readFileSync(`${OPS_DIR}/../published_utc.txt`, 'utf8').trim(); } catch {}

// ── change detection: hash the parts that matter ──
const signature = createHash('sha256').update(JSON.stringify({
  published,
  entities: state.entities.length,
  byState,
  downloadsTotal: downloads.length,
  lastDownload: downloads[downloads.length - 1]?.timestamp || null,
})).digest('hex').slice(0, 16);

const prev = read(STATE_FILE) || {};
const stale = !prev.postedAt || (Date.now() - Date.parse(prev.postedAt)) > HEARTBEAT_HOURS * 3600000;
const reason = prev.signature !== signature ? 'changes detected' : stale ? 'scheduled heartbeat' : null;

if (!reason) {
  console.log('no changes — staying quiet');
  process.exit(0);
}

const embed = {
  title: `Sentinal Systems — ops digest (${reason})`,
  color: 0x4f8cff,
  timestamp: new Date().toISOString(),
  fields: [
    { name: 'Downloads (24h)', value: `${recent.length}`, inline: true },
    { name: 'Requests (24h)', value: `${reqs}`, inline: true },
    { name: 'Unique visitors', value: `${uniq.size}`, inline: true },
    { name: 'Data served', value: `${(bytes / 1048576).toFixed(0)} MB`, inline: true },
    { name: 'Ops entities', value: `${state.entities.length}\n${stateLine}`, inline: true },
    { name: 'Ops published', value: published, inline: true },
    { name: 'Top pages', value: topPaths.slice(0, 1024) },
    { name: 'Downloads by product (all time)', value: topProducts.slice(0, 1024) },
  ],
};

const res = await fetch(WEBHOOK, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ embeds: [embed] }),
});
console.log(`digest ${res.ok ? 'posted' : 'failed'} (${res.status}) — ${reason}`);

if (res.ok) {
  try {
    mkdirSync(dirname(STATE_FILE), { recursive: true });
    writeFileSync(STATE_FILE, JSON.stringify({ signature, postedAt: new Date().toISOString() }));
  } catch (e) { console.log(`state write failed: ${e.message}`); }
}
process.exit(res.ok ? 0 : 1);
