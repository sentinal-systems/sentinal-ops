#!/usr/bin/env node
// estate-reconcile.mjs - the estate's alignment sensor. REPEATABLE BY DESIGN:
// run manually, from doctrine-check, or scheduled. compares three truths:
//   1. registry claims (what we THINK exists)
//   2. physical volumes (what ACTUALLY exists)
//   3. git recency vs doctrine notes (tracking staleness)
// emits jsonl findings to registry/audit/reconcile-YYYY-MM-DD.jsonl + stdout summary.
// findings are for OPERATOR ADJUDICATION - the tool never auto-corrects.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const OPS = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const REG = path.join(OPS, 'registry');
const OUT_DIR = path.join(REG, 'audit');
// scan-scope canon (operator-law 2026-12-25): FIXED volumes only.
// removable media (F: thumb-stick rotation) stays UNTRACKED by deliberate
// verdict - inventory of rotating media is meaningless in a fixed registry.
// per-stick fingerprinting is a separate chartered lane if it ever builds.
const VOLUMES = ['C:/Users/htsou', 'D:/', 'E:/'];
const CONTAINER_HINTS = /project|cascade|homelab|repos|code|dev/i;
// exclusion canon (operator-law 2026-12-24): consumer content is not estate.
// steam libraries, game installs, app stores, downloaded SDKs/runtimes are
// re-acquirable or never-authored - scanning them is noise by definition.
// provenance-is-the-sort-key applied at scan time, not adjudication time.
const EXCLUDED_DIRS = /^(steam|steamlibrary|steamgames|games|newgamehere|ea games|epic games|apps|applications|flutter|android.?sdk|nodejs|python\d*|nvidia|amd|intel)$/i;
const EXCLUDED_PATHS = /steamapps|steam\\common|\.git\\objects/i;


// permanent observability (operator canon 2026-12-24): in-house systems carry
// their reasoning permanently - inspectable on demand, never injected in
// crisis. --debug or RECONCILE_DEBUG=1 traces every classification decision.
const DEBUG = process.argv.includes('--debug') || process.env.RECONCILE_DEBUG === '1';
const trace = (...args) => { if (DEBUG) console.error('[trace]', ...args); };

const findings = [];
const add = (kind, subject, detail) => findings.push({ kind, subject, detail, ts: new Date().toISOString() });

function loadRegistry() {
  const entries = [];
  const NON_ENTITY = new Set(['estate-orgs.json']);  // canon declarations, not entities
  for (const f of fs.readdirSync(REG).filter(x => x.endsWith('.json') && !NON_ENTITY.has(x)).sort()) {
    let data;
    try {
      data = JSON.parse(fs.readFileSync(path.join(REG, f), 'utf8').replace(/^﻿/, ''));
    } catch (ex) {
      add('registry-unparseable', f, String(ex).slice(0, 120));
      continue;
    }
    if (!Array.isArray(data)) data = [data];
    for (const e of data) if (e && typeof e === 'object') entries.push({ ...e, _file: f });
  }
  return entries;
}

function isProjectShape(dir) {
  try {
    return fs.existsSync(path.join(dir, '.git')) || fs.existsSync(path.join(dir, 'package.json'))
      || fs.existsSync(path.join(dir, 'ProjectSettings')) || fs.existsSync(path.join(dir, 'Cargo.toml'))
      || fs.readdirSync(dir).some(x => x.endsWith('.sln') || x.endsWith('.uproject'));
  } catch { return false; }
}

// the org family is declared canon, not hardcoded - registry/estate-orgs.json
// is the single truth. scanners inherit it; new orgs are added by operator
// declaration, never by pattern-guessing.
function estateOrgs() {
  try {
    const d = JSON.parse(fs.readFileSync(path.join(REG, 'estate-orgs.json'), 'utf8').replace(/^﻿/, ''));
    return (d.orgs ?? []).map(o => o.name);
  } catch {
    return ['harrythebear18-lab', 'sentinal-systems', 'Visentrix'];  // fallback only
  }
}

// provenance classifier (operator-law 2026-12-24): the audit's question is
// 'what was AUTHORED on this machine' - not downloaded, not consumed, not
// third-party. mechanical signals decide, in doctrine order:
//   downloaded: zip-extract suffixes (-main/-master/-x.y.z), vendor SDKs
//   consumed:   game content, media, steam artifacts
//   authored:   git with estate remotes, or local-only git history
//   unknown:    everything else - adjudication material, never assumed
function classifyProvenance(dir) {
  const name = path.basename(dir).toLowerCase();
  if (/-(main|master)$/.test(name) || /-\d+\.\d+(\.\d+)?$/.test(name)) {
    return { cls: 'downloaded', why: 'zip-extract suffix - re-acquirable' };
  }
  if (/^(flutter|android.?sdk|nodejs|python\d*|jdk|dotnet)/.test(name)) {
    return { cls: 'downloaded', why: 'vendor sdk/runtime - re-acquirable' };
  }
  const gitDir = path.join(dir, '.git');
  if (fs.existsSync(gitDir)) {
    try {
      const cfg = fs.readFileSync(path.join(gitDir, 'config'), 'utf8');
      const remote = cfg.match(/url\s*=\s*(.+)/)?.[1] ?? '';
      const orgs = estateOrgs();
      const matched = orgs.find(o => remote.toLowerCase().includes(o.toLowerCase()));
      trace(dir, '| remote:', remote.slice(0, 50), '| orgs:', orgs.length, '| matched:', matched ?? 'none');
      if (matched) {
        return { cls: 'authored', why: `estate remote: ${remote.slice(0, 60)}` };
      }
      if (remote) return { cls: 'downloaded', why: `third-party clone: ${remote.slice(0, 60)}` };
      return { cls: 'authored', why: 'local git, no remote - authored-in-place' };
    } catch {
      return { cls: 'authored', why: '.git present, config unreadable - probably authored' };
    }
  }
  // no git: authored-structure heuristics are weak evidence - unknown is honest
  return { cls: 'unknown', why: 'no git, no download markers - needs operator eyes' };
}

function* walkContainers(volume) {
  // yield every dir that looks like a project, scanning volume roots + one
  // level inside container-hint dirs (catches CascadeProjects/Home Projects/
  // (HomeLab)X style layout without crawling the whole drive)
  let top;
  try { top = fs.readdirSync(volume, { withFileTypes: true }); } catch { return; }
  for (const d of top) {
    if (!d.isDirectory() || d.name.startsWith('.') || ['$RECYCLE.BIN','System Volume Information','AppData','node_modules'].includes(d.name)) continue;
    if (EXCLUDED_DIRS.test(d.name)) continue;  // consumer content is not estate
    const full = path.join(volume, d.name);
    if (EXCLUDED_PATHS.test(full)) continue;
    if (isProjectShape(full)) { yield full; continue; }
    if (CONTAINER_HINTS.test(d.name)) {
      let kids;
      try { kids = fs.readdirSync(full, { withFileTypes: true }); } catch { continue; }
      for (const k of kids) {
        if (!k.isDirectory() || k.name.startsWith('.') || EXCLUDED_DIRS.test(k.name)) continue;
        const kf = path.join(full, k.name);
        if (isProjectShape(kf)) yield kf;
      }
    }
  }
}

const entries = loadRegistry();
const norm = p => p.toLowerCase().split(path.sep).join('/').replace(/\/+$/, '');
const tracked = new Map();
for (const e of entries) {
  if (!e.local_path) continue;
  tracked.set(norm(e.local_path), e);
  if (!fs.existsSync(e.local_path)) {
    add('tracked-but-missing', e.id ?? '(no id)', `${e.local_path} [${e._file}] state=${e.state}`);
  }
}

// physical scan
const physical = new Set();
for (const vol of VOLUMES) {
  if (!fs.existsSync(vol)) continue;
  for (const proj of walkContainers(vol)) physical.add(norm(proj));
}
// dev/op/sdk lane resolution (doctrine canon: three-lane release model).
// lane repos carry ARBITRARY names (dev is often the plain product name -
// rtx av's dev repo is 'AudioVisuliserDX12U') so pattern-matching names is
// dead on arrival. the ONLY honest match is the registry's own declared
// repos.dev/public/sdk values: the tracking already knows its lanes,
// the scanner just has to read them.
const laneLookup = new Map();  // bare repo-name lowercase -> {entity, lane}
for (const e of entries) {
  const r = e.repos ?? {};
  for (const lane of ['dev', 'op', 'public', 'sdk']) {
    const v = r[lane];
    if (!v) continue;
    // registry values may be org-qualified ('sentinal-systems/Semi-Stage-OP')
    // or bare ('Semi-Stage-SDK'); physical dirs carry only the bare name,
    // so index by the tail either way.
    const bare = String(v).split('/').pop().toLowerCase();
    laneLookup.set(bare, { entity: e.id, lane });
  }
}

for (const p of physical) {
  if (tracked.has(p)) continue;
  const base = p.split('/').pop().toLowerCase();
  const laneMatch = laneLookup.get(base);
  if (laneMatch) {
    add('lane-checkout', p, `the ${laneMatch.lane} lane of tracked entity '${laneMatch.entity}' - known multi-home structure, not a finding`);
    continue;
  }
  const prov = classifyProvenance(p);
  if (prov.cls === 'downloaded') {
    // re-acquirable by doctrine - never actionable, logged quietly for audit
    add('noise-downloaded', p, `${prov.why} [auto-quiet, no verdict needed]`);
  } else {
    // authored or unknown - the true adjudication surface, provenance attached
    add('untracked-project', p, `${prov.cls.toUpperCase()}: ${prov.why}`);
  }
}

// staleness: repo newer than newest dated doctrine note
for (const [lp, e] of tracked) {
  if (!fs.existsSync(path.join(e.local_path, '.git'))) continue;
  let last;
  try {
    last = execSync(`git -C "${e.local_path}" log -1 --format=%ad --date=short`, { timeout: 8000, stdio: ['pipe','pipe','pipe'] }).toString().trim();
  } catch { continue; }
  if (!last) continue;
  const noted = (e.doctrine_notes ?? []).join(' ').match(/20\d\d-\d\d-\d\d/g)?.sort();
  const newest = noted?.at(-1);
  if (newest && last > newest) {
    add('tracking-stale', e.id ?? '(no id)', `repo@${last} vs notes@${newest} state=${e.state} [${e._file}]`);
  }
}

// ---------- action ledger ----------
// findings without state are noise that regenerates. the ledger gives every
// finding a stable fingerprint and an operator verdict: open (unactioned,
// surfaces loudly), convicted (operator agrees, fix owed), dismissed
// (operator rejects, silenced), fixed (verified closed). only open+convicted
// findings exit nonzero - dismissed/fixed go quiet unless they REGRESS.
import crypto from 'node:crypto';

const STATE_PATH = path.join(OUT_DIR, 'reconcile-state.json');
const fp = f => crypto.createHash('sha1').update(`${f.kind}|${f.subject}`).digest('hex').slice(0, 10);

function loadState() {
  try { return JSON.parse(fs.readFileSync(STATE_PATH, 'utf8')); } catch { return {}; }
}
function saveState(s) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(STATE_PATH, JSON.stringify(s, null, 1) + '\n');
}

// CLI: act mode records operator verdicts and exits - no scan needed.
//   node estate-reconcile.mjs act <fingerprint|all-open> <convicted|dismissed|fixed> [note...]
//   node estate-reconcile.mjs queue   (list open+convicted only - the actionable surface)
const [, , mode, arg1, arg2, ...rest] = process.argv;
if (mode === 'act' || mode === 'queue') {
  const state = loadState();
  if (mode === 'act') {
    const [target, verdict] = [arg1, arg2];
    if (!['convicted', 'dismissed', 'fixed', 'open'].includes(verdict ?? '')) {
      console.error('verdict must be convicted|dismissed|fixed|open');
      process.exit(2);
    }
    const note = rest.join(' ');
    const apply = key => {
      state[key] = { ...(state[key] ?? {}), status: verdict, note, ts: new Date().toISOString() };
    };
    if (target === 'all-open') {
      // sweep every open finding to the verdict - bulk adjudication
      const reportFiles = fs.readdirSync(OUT_DIR).filter(x => x.startsWith('reconcile-2')).sort();
      const latest = reportFiles.at(-1);
      let n = 0;
      if (latest) {
        for (const line of fs.readFileSync(path.join(OUT_DIR, latest), 'utf8').split('\n')) {
          if (!line.trim()) continue;
          const f = JSON.parse(line);
          const key = fp(f);
          if (!(key in state)) { apply(key); n++; }
        }
      }
      console.log(`bulk ${verdict}: ${n} open findings`);
    } else {
      if (!target) { console.error('usage: act <fingerprint|all-open> <verdict> [note]'); process.exit(2); }
      apply(target);
      console.log(`${target} -> ${verdict}${note ? ` (${note})` : ''}`);
    }
    saveState(state);
    process.exit(0);
  }
  if (mode === 'queue') {
    const rows = Object.entries(state).filter(([, v]) => ['open', 'convicted'].includes(v.status));
    console.log(`actionable queue: ${rows.length}`);
    for (const [k, v] of rows) console.log(`  ${k} [${v.status}] ${v.note ?? ''}`);
    process.exit(rows.length ? 1 : 0);
  }
}

// scan mode: annotate every finding with its ledger state
const state = loadState();
// kinds that never need operator verdicts: noise classes are auto-quiet by
// doctrine (re-acquirable, expected). they stay in the report for audit but
// never enter the actionable queue.
const AUTO_QUIET = new Set(['noise-downloaded', 'lane-checkout']);

for (const f of findings) {
  f.fp = fp(f);
  const prior = state[f.fp];
  const defaultStatus = AUTO_QUIET.has(f.kind) ? 'dismissed' : 'open';
  f.status = prior?.status ?? defaultStatus;
  if (!(f.fp in state)) {
    state[f.fp] = { status: defaultStatus, first_seen: new Date().toISOString(), auto: AUTO_QUIET.has(f.kind) || undefined };
  }
  state[f.fp].last_seen = new Date().toISOString();
  state[f.fp].kind = f.kind;
  state[f.fp].subject = f.subject;
}
// regression detection: fixed/dismissed findings still firing = regression, reopen loudly
let regressions = 0;
for (const f of findings) {
  if (['fixed', 'dismissed'].includes(f.status)) {
    // finding still present despite verdict - either not actually fixed or
    // dismissal needs re-examination. surfaced as open with regression flag
    if (f.status === 'fixed') {
      f.status = 'open';
      f.regression = true;
      state[f.fp].status = 'open';
      state[f.fp].note = 'REGRESSION: marked fixed but still firing';
      regressions++;
    }
    // dismissed findings stay quiet even though present - the operator said no
  }
}
saveState(state);

// emit
fs.mkdirSync(OUT_DIR, { recursive: true });
const day = new Date().toISOString().slice(0, 10);
const out = path.join(OUT_DIR, `reconcile-${day}.jsonl`);
fs.writeFileSync(out, findings.map(f => JSON.stringify(f)).join('\n') + '\n');

const actionable = findings.filter(f => ['open', 'convicted'].includes(f.status));
const quiet = findings.length - actionable.length;
const byKind = {};
for (const f of actionable) (byKind[f.kind] ??= []).push(f);
console.log(`estate-reconcile: ${entries.length} registry entries, ${physical.size} physical projects scanned`);
console.log(`actionable: ${actionable.length} | quiet (dismissed): ${quiet} | regressions: ${regressions}`);
for (const [kind, list] of Object.entries(byKind)) {
  console.log(`\n${kind} (${list.length}):`);
  for (const f of list.slice(0, 20)) console.log(`  [${f.fp}] ${f.subject}: ${f.detail}${f.regression ? '  ** REGRESSION **' : ''}`);
}
console.log(`\nreport: ${out}`);
console.log(`adjudicate: node tools/estate-reconcile.mjs act <fp|all-open> <convicted|dismissed|fixed> [note]`);
process.exit(actionable.length ? 1 : 0);
