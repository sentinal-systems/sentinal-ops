#!/usr/bin/env node
// discord-digest — posts a sanitized ops summary to the staff Discord
// webhook when something changed since the last post. Runs hourly on
// the VPS via sentinal-discord-digest.timer.
// Requires DISCORD_ADMIN_WEBHOOK in the environment (env file only —
// never committed). Optional DISCORD_MENTION_IDS = comma-separated
// user IDs to ping on change/alert posts. Output content is
// sanitized: no server paths, no IPs, no secrets.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';

const OPS_DIR = process.env.OPS_DATA_DIR || '/opt/sentinal-ops/web/dist-ops-web/data';
const API_DATA = process.env.API_DATA_JSON || '/var/lib/sentinal-systems-api/data.json';
const ACCESS_LOG = process.env.NGINX_ACCESS_LOG || '/var/log/nginx/access.log';
const STATE_FILE = process.env.DIGEST_STATE_FILE || '/var/lib/sentinal-ops/discord-digest-state.json';
const HEARTBEAT_HOURS = +(process.env.DIGEST_HEARTBEAT_HOURS || 24);
const STALE_PUBLISH_HOURS = +(process.env.DIGEST_STALE_PUBLISH_HOURS || 48);
const DIRTY_WARN_REPOS = +(process.env.DIGEST_DIRTY_WARN_REPOS || 10);
const WEBHOOK = process.env.DISCORD_ADMIN_WEBHOOK;
const MENTIONS = (process.env.DISCORD_MENTION_IDS || '')
  .split(',').map((s) => s.trim()).filter(Boolean).map((id) => `<@${id}>`).join(' ');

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
let published = 'unknown', publishAgeH = null;
try {
  published = readFileSync(`${OPS_DIR}/../published_utc.txt`, 'utf8').trim();
  publishAgeH = (Date.now() - Date.parse(published)) / 3600000;
} catch {}

// ── service health ──
const svcStatus = (name) => {
  try { return execSync(`systemctl is-active ${name} 2>/dev/null`).toString().trim(); }
  catch { return 'unknown'; }
};
const services = ['sentinal-globe', 'sentinal-ops', 'sentinal-systems-api', 'nginx'];
const svcLine = services.map((s) => {
  const st = svcStatus(s);
  return `${st === 'active' ? '🟢' : '🔴'} ${s.replace('sentinal-', '')}`;
}).join('  ');
const unhealthy = services.some((s) => svcStatus(s) !== 'active');
const publishStale = publishAgeH !== null && publishAgeH > STALE_PUBLISH_HOURS;

// ── estate repo coverage (git drift metric) ──
const atlas = read(`${OPS_DIR}/atlas.json`) || {};
const rows = Array.isArray(atlas.atlas?.rows)
  ? atlas.atlas.rows
  : Object.values(atlas.atlas?.rows || {});
const repos = rows.filter((r) => r.git && r.git.is_repo);
const dirtyRepos = repos.filter((r) => r.git.dirty > 0);
const dirtyFiles = dirtyRepos.reduce((s, r) => s + r.git.dirty, 0);
const repoDrift = dirtyRepos.length > DIRTY_WARN_REPOS;
const repoLine = repos.length
  ? `${repos.length} tracked · ${dirtyRepos.length} dirty (${dirtyFiles} files)`
  : 'no atlas data';

// ── change detection + delta text ──
const snap = {
  published,
  entities: state.entities.length,
  byState,
  downloadsTotal: downloads.length,
  lastDownload: downloads[downloads.length - 1]?.timestamp || null,
  repoCount: repos.length,
  dirtyRepoCount: dirtyRepos.length,
};
const signature = createHash('sha256').update(JSON.stringify(snap)).digest('hex').slice(0, 16);

const prev = read(STATE_FILE) || {};
const diffs = [];
if (prev.snapshot) {
  if (prev.snapshot.published !== snap.published) diffs.push('ops republished');
  if (snap.downloadsTotal > prev.snapshot.downloadsTotal)
    diffs.push(`+${snap.downloadsTotal - prev.snapshot.downloadsTotal} download(s)`);
  if (snap.entities !== prev.snapshot.entities)
    diffs.push(`entities ${prev.snapshot.entities} → ${snap.entities}`);
  if (JSON.stringify(prev.snapshot.byState) !== JSON.stringify(snap.byState)
      && snap.entities === prev.snapshot.entities) diffs.push('entity states shifted');
  if (snap.dirtyRepoCount !== prev.snapshot.dirtyRepoCount)
    diffs.push(`dirty repos ${prev.snapshot.dirtyRepoCount} → ${snap.dirtyRepoCount}`);
  if (snap.repoCount !== prev.snapshot.repoCount)
    diffs.push(`repos ${prev.snapshot.repoCount} → ${snap.repoCount}`);
}
const stale = !prev.postedAt || (Date.now() - Date.parse(prev.postedAt)) > HEARTBEAT_HOURS * 3600000;
const changed = prev.signature !== signature;
const isHeartbeat = !changed && stale;
const reason = changed ? (diffs.join(' · ') || 'changes detected') : isHeartbeat ? 'scheduled heartbeat' : null;

if (!reason && !unhealthy && !publishStale && !repoDrift) {
  console.log('no changes — staying quiet');
  process.exit(0);
}

const warnings = [];
if (unhealthy) warnings.push('service down');
if (publishStale) warnings.push(`ops data ${publishAgeH.toFixed(0)}h old`);
if (repoDrift) warnings.push(`${dirtyRepos.length} repos have uncommitted work`);

const embed = {
  title: `Sentinal Systems — ${warnings.length ? '⚠ ' : ''}ops digest`,
  description: [reason || 'health alert', warnings.length ? `**Warnings:** ${warnings.join(' · ')}` : null]
    .filter(Boolean).join('\n'),
  color: warnings.length ? 0xe74c3c : 0x4f8cff,
  timestamp: new Date().toISOString(),
  fields: [
    { name: 'Services', value: svcLine },
    { name: 'Site (24h)', value: `${reqs} requests · ${uniq.size} visitors · ${(bytes / 1048576).toFixed(0)} MB`, inline: true },
    { name: 'Downloads (24h)', value: `${recent.length} new · ${downloads.length} total`, inline: true },
    { name: 'Ops registry', value: `${state.entities.length} entities\n${stateLine}\npublished ${publishAgeH !== null ? publishAgeH.toFixed(0) + 'h ago' : 'unknown'}`, inline: true },
    { name: 'Estate repos', value: repoLine, inline: true },
    { name: 'Top pages', value: topPaths.slice(0, 1024) },
    { name: 'Downloads by product (all time)', value: topProducts.slice(0, 1024) },
  ],
};

// ping on changes + alerts; heartbeats stay silent
const content = (!isHeartbeat || warnings.length) && MENTIONS ? MENTIONS : undefined;

const res = await fetch(WEBHOOK, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ content, embeds: [embed] }),
});
console.log(`digest ${res.ok ? 'posted' : 'failed'} (${res.status}) — ${reason || 'health alert'}`);

if (res.ok) {
  try {
    mkdirSync(dirname(STATE_FILE), { recursive: true });
    writeFileSync(STATE_FILE, JSON.stringify({
      signature, snapshot: snap, postedAt: new Date().toISOString(),
    }));
  } catch (e) { console.log(`state write failed: ${e.message}`); }
}
process.exit(res.ok ? 0 : 1);
