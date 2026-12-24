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
const VOLUMES = ['C:/Users/htsou', 'D:/', 'E:/', 'F:/'];
const CONTAINER_HINTS = /project|cascade|homelab|repos|code|dev/i;

const findings = [];
const add = (kind, subject, detail) => findings.push({ kind, subject, detail, ts: new Date().toISOString() });

function loadRegistry() {
  const entries = [];
  for (const f of fs.readdirSync(REG).filter(x => x.endsWith('.json')).sort()) {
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

function* walkContainers(volume) {
  // yield every dir that looks like a project, scanning volume roots + one
  // level inside container-hint dirs (catches CascadeProjects/Home Projects/
  // (HomeLab)X style layout without crawling the whole drive)
  let top;
  try { top = fs.readdirSync(volume, { withFileTypes: true }); } catch { return; }
  for (const d of top) {
    if (!d.isDirectory() || d.name.startsWith('.') || ['$RECYCLE.BIN','System Volume Information','AppData','node_modules'].includes(d.name)) continue;
    const full = path.join(volume, d.name);
    if (isProjectShape(full)) { yield full; continue; }
    if (CONTAINER_HINTS.test(d.name)) {
      let kids;
      try { kids = fs.readdirSync(full, { withFileTypes: true }); } catch { continue; }
      for (const k of kids) {
        if (!k.isDirectory() || k.name.startsWith('.')) continue;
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
for (const p of physical) {
  if (!tracked.has(p)) add('untracked-project', p, 'project-shaped on disk, absent from registry');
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

// emit
fs.mkdirSync(OUT_DIR, { recursive: true });
const day = new Date().toISOString().slice(0, 10);
const out = path.join(OUT_DIR, `reconcile-${day}.jsonl`);
fs.writeFileSync(out, findings.map(f => JSON.stringify(f)).join('\n') + '\n');

const byKind = {};
for (const f of findings) (byKind[f.kind] ??= []).push(f);
console.log(`estate-reconcile: ${entries.length} registry entries, ${physical.size} physical projects scanned`);
for (const [kind, list] of Object.entries(byKind)) {
  console.log(`\n${kind} (${list.length}):`);
  for (const f of list.slice(0, 20)) console.log(`  ${f.subject}: ${f.detail}`);
}
console.log(`\nreport: ${out}`);
process.exit(findings.length ? 1 : 0);
