#!/usr/bin/env node
// discord-digest — two lanes to the staff Discord webhook:
//   --daily   posts the full once-a-day ops summary (averages/24h stats).
//             Runs via sentinal-discord-digest.timer (OnCalendar daily).
//   --alert   hourly security/health check — posts ONLY on shout-worthy
//             conditions: service down, auth-failure bursts, security-kind
//             findings, stale publish, repo drift. Runs via
//             sentinal-discord-alert.timer. Routine churn never posts.
// Requires DISCORD_ADMIN_WEBHOOK in the environment (env file only —
// never committed). Optional DISCORD_MENTION_IDS = comma-separated
// user IDs to ping on alert posts. Output content is sanitized:
// no server paths, no IPs, no secrets.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { execSync } from 'node:child_process';

const MODE = /^--?alert$/.test(process.argv[2] || '') ? 'alert' : 'daily';

const OPS_DIR = process.env.OPS_DATA_DIR || '/opt/sentinal-ops/web/dist-ops-web/data';
const API_DATA = process.env.API_DATA_JSON || '/var/lib/sentinal-systems-api/data.json';
const ACCESS_LOG = process.env.NGINX_ACCESS_LOG || '/var/log/nginx/access.log';
const STATE_FILE = process.env.DIGEST_STATE_FILE || '/var/lib/sentinal-ops/discord-digest-state.json';
const STALE_PUBLISH_HOURS = +(process.env.DIGEST_STALE_PUBLISH_HOURS || 48);
const DIRTY_WARN_REPOS = +(process.env.DIGEST_DIRTY_WARN_REPOS || 10);
const AUTH_BURST_MINUTES = +(process.env.DIGEST_AUTH_BURST_MINUTES || 70);
// finding kinds that warrant an immediate shout (comma-separated regex source)
const ALERT_KIND_RE = new RegExp(
  process.env.DIGEST_ALERT_KINDS || 'violation|tamper|integrity|check-error|auth|injection',
  'i',
);
const WEBHOOK = process.env.DISCORD_ADMIN_WEBHOOK;
// staff-chat pull: digest logs in as a dev-role staff user and reads
// /admin/chat — chat is in-memory only (by design), so the API is the
// only way to see it. Optional; skipped silently without creds.
const API_BASE = process.env.DIGEST_API_BASE || 'http://127.0.0.1:8787';
const STAFF_USER = process.env.DIGEST_STAFF_USER || '';
const STAFF_PASS = process.env.DIGEST_STAFF_PASS || '';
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
const downServices = services.filter((s) => svcStatus(s) !== 'active');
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

// ── security signals ──
const prev = read(STATE_FILE) || {};
const alertState = prev.alert || {};

// failed admin logins since the last alert check
const authCut = Date.now() - AUTH_BURST_MINUTES * 60000;
const authAfter = Date.parse(alertState.authMarker || 0) || 0;
const authFails = (Array.isArray(api.authFailures) ? api.authFailures : [])
  .filter((f) => Date.parse(f.time || 0) > Math.max(authCut, authAfter));
const authNewest = authFails.length ? authFails[authFails.length - 1].time : null;

// new security-kind findings since last alert (dedupe by signature)
const mirror = read(`${OPS_DIR}/mirror.json`) || {};
const findings = mirror.findings?.findings || mirror.findings?.entries || [];
const seenSigs = new Set(alertState.sigs || []);
const alertFindings = findings
  .filter((f) => ALERT_KIND_RE.test(f.kind || '') && !seenSigs.has(f.signature));

// ── staff chat — "unread" = messages in the last 24h (no read state
// exists; chat is in-memory only). Pulled via the API, not disk. ──
let chatLine = null;
if (STAFF_USER && STAFF_PASS) {
  try {
    const login = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: STAFF_USER, password: STAFF_PASS }),
    });
    const cookie = (login.headers.getSetCookie?.() || [login.headers.get('set-cookie')])
      .filter(Boolean)[0]?.split(';')[0];
    if (!login.ok || !cookie) throw new Error(`login ${login.status}`);
    const chatRes = await fetch(`${API_BASE}/admin/chat`, { headers: { cookie } });
    if (!chatRes.ok) throw new Error(`chat ${chatRes.status}`);
    const msgs = (await chatRes.json()).messages || [];
    const fresh = msgs.filter((m) => Date.parse(m.at || 0) > dayAgo);
    if (fresh.length) {
      const perUser = {};
      for (const m of fresh) perUser[m.user] = (perUser[m.user] || 0) + 1;
      const last = fresh[fresh.length - 1];
      const hhmm = new Date(last.at).toISOString().slice(5, 16).replace('T', ' ');
      chatLine = `${fresh.length} new — ${Object.entries(perUser).map(([u, n]) => `${u} ×${n}`).join(', ')}`
        + `\nlast: ${last.user} @ ${hhmm} UTC`;
    } else {
      chatLine = 'quiet (24h)';
    }
  } catch (e) { chatLine = `unreadable (${e.message})`; }
}

// ── assemble alerts ──
// shout lane = health + security only. repo drift is work churn — it
// belongs in the daily digest, never an alert.
const warnings = [];
if (downServices.length) warnings.push(`service down: ${downServices.map((s) => s.replace('sentinal-', '')).join(', ')}`);
if (publishStale) warnings.push(`ops data ${publishAgeH.toFixed(0)}h old`);
if (authFails.length)
  warnings.push(`${authFails.length} failed admin login(s) — user: ${[...new Set(authFails.map((f) => f.username))].join(', ') || '?'}`);
for (const f of alertFindings)
  warnings.push(`finding ${f.kind}: ${String(f.summary || '').replace(/\s+/g, ' ').slice(0, 140)}`);

// ── post ──
const post = async (embed, mention) => {
  const res = await fetch(WEBHOOK, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ content: mention && MENTIONS ? MENTIONS : undefined, embeds: [embed] }),
  });
  console.log(`${MODE} ${res.ok ? 'posted' : 'failed'} (${res.status})`);
  return res.ok;
};

const saveState = () => {
  try {
    mkdirSync(dirname(STATE_FILE), { recursive: true });
    writeFileSync(STATE_FILE, JSON.stringify({
      snapshot: { published, entities: state.entities.length, downloadsTotal: downloads.length },
      postedAt: new Date().toISOString(),
      alert: {
        sigs: [...seenSigs, ...alertFindings.map((f) => f.signature)].slice(-500),
        authMarker: authNewest || alertState.authMarker || null,
      },
    }));
  } catch (e) { console.log(`state write failed: ${e.message}`); }
};

if (MODE === 'alert') {
  if (!warnings.length) {
    console.log('alert check clean — staying quiet');
    // still persist seen sigs so old findings don't pile into a later alert
    saveState();
    process.exit(0);
  }
  const embed = {
    title: 'Sentinal Systems — ops alert',
    description: `**${warnings.length} alert(s):**\n${warnings.map((w) => `• ${w}`).join('\n')}`,
    color: 0xe74c3c,
    timestamp: new Date().toISOString(),
    fields: [{ name: 'Services', value: svcLine }],
  };
  const ok = await post(embed, true);
  if (ok) saveState();
  process.exit(ok ? 0 : 1);
}

// ── daily summary — always posts ──
if (repoDrift) warnings.push(`${dirtyRepos.length} repos have uncommitted work`);
const embed = {
  title: `Sentinal Systems — ${warnings.length ? '⚠ ' : ''}daily ops digest`,
  description: warnings.length ? `**Warnings:** ${warnings.join(' · ')}` : 'all clear',
  color: warnings.length ? 0xe74c3c : 0x4f8cff,
  timestamp: new Date().toISOString(),
  fields: [
    { name: 'Services', value: svcLine },
    { name: 'Site (24h)', value: `${reqs} requests · ${uniq.size} visitors · ${(bytes / 1048576).toFixed(0)} MB`, inline: true },
    { name: 'Downloads (24h)', value: `${recent.length} new · ${downloads.length} total`, inline: true },
    { name: 'Ops registry', value: `${state.entities.length} entities\n${stateLine}\npublished ${publishAgeH !== null ? publishAgeH.toFixed(0) + 'h ago' : 'unknown'}`, inline: true },
    { name: 'Estate repos', value: repoLine, inline: true },
    ...(chatLine ? [{ name: 'Staff chat', value: chatLine.slice(0, 1024), inline: true }] : []),
    { name: 'Top pages', value: topPaths.slice(0, 1024) },
    { name: 'Downloads by product (all time)', value: topProducts.slice(0, 1024) },
  ],
};
const ok = await post(embed, warnings.length > 0);
if (ok) saveState();
process.exit(ok ? 0 : 1);
