#!/usr/bin/env node
// PUBLISH — builds the read-only web bundle for the VPS.
// Mirrors console/main.cjs collectState() + collectAtlas() exactly;
// the VPS only ever serves what this script publishes.
//
//   node web/publish.mjs            → web/dist-ops-web/
//   node web/publish.mjs --redact   → strip local_path fields too
//
// Upload: scp -r web/dist-ops-web user@<vps>:~/ops-web/

import { readFileSync, readdirSync, existsSync, mkdirSync, rmSync,
         writeFileSync, copyFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OPS_REPO = process.env.OPS_REPO || join(HERE, '..');
const ATLAS_REPO = process.env.ATLAS_REPO || join(OPS_REPO, '..', 'sentinal-ops-atlas');
const OUT = join(HERE, 'dist-ops-web');
const REDACT = process.argv.includes('--redact');

// PowerShell-written JSON carries a UTF-8 BOM — JSON.parse rejects it,
// which silently nulled status.json and most registry entities in the
// bundle. Strip it here; opsDigest does the same on the read side.
const loadJson = (p, fb) => { try { return JSON.parse(readFileSync(p, 'utf8').replace(/^﻿/, '')); } catch { return fb; } };
const listDir = (d) => { try { return readdirSync(d).filter(n => n.endsWith('.json')); } catch { return []; } };

function collectState() {
  const entities = [];
  const regDir = join(OPS_REPO, 'registry');
  if (existsSync(regDir)) {
    for (const f of readdirSync(regDir).filter(n => n.endsWith('.json')))
      for (const e of loadJson(join(regDir, f), [])) entities.push({ ...e, _file: f });
  }
  const ledgerDir = join(OPS_REPO, 'ledger');
  const ledger = existsSync(ledgerDir)
    ? readdirSync(ledgerDir).filter(n => n.endsWith('.md') && n !== 'README.md').sort().reverse()
    : [];
  return {
    entities,
    queue: loadJson(join(OPS_REPO, 'queue.json'), { queue: [] }),
    status: loadJson(join(OPS_REPO, 'status', 'status.json'), null),
    rules: loadJson(join(OPS_REPO, 'doctrine', 'RULES.json'), { rules: [] }),
    ledger,
    ledgerBodies: ledger.slice(0, 5).map(n => ({ name: n, body: readFileSync(join(ledgerDir, n), 'utf8') })),
    proposals: {
      inbox: listDir(join(OPS_REPO, 'proposals', 'inbox')),
      merged: listDir(join(OPS_REPO, 'proposals', 'merged')),
      rejected: listDir(join(OPS_REPO, 'proposals', 'rejected')),
    },
  };
}

// Shared cognition mirror: copilot findings snapshot + work journal.
// Both are committed repo state (mirror/findings.json, journal/*.jsonl)
// — bundling them here is what makes them servable on the VPS.
function collectMirror() {
  const journalDir = join(OPS_REPO, 'journal');
  const entries = [];
  if (existsSync(journalDir)) {
    for (const f of readdirSync(journalDir).filter(n => /^\d{4}-\d{2}\..*\.jsonl$/.test(n))) {
      for (const line of readFileSync(join(journalDir, f), 'utf8').split('\n')) {
        const t = line.trim();
        if (!t) continue;
        try { entries.push(JSON.parse(t)); } catch { /* skip malformed */ }
      }
    }
  }
  // dedupe by content — approval-resolve races used to append identical
  // events with distinct ids; keep first occurrence per author|kind|summary
  const seen = new Set();
  const deduped = entries.filter(e => {
    const k = `${e.author}|${e.kind}|${e.summary}`;
    return seen.has(k) ? false : (seen.add(k), true);
  });
  deduped.sort((a, b) => String(a.ts).localeCompare(String(b.ts)));
  return {
    findings: loadJson(join(OPS_REPO, 'mirror', 'findings.json'), null),
    usage: loadJson(join(OPS_REPO, 'mirror', 'usage.json'), null),
    journal: { count: deduped.length, entries: deduped.slice(-600) },
  };
}

function collectAtlas() {
  const snaps = listDir(join(ATLAS_REPO, 'snapshots'));
  return {
    atlas: loadJson(join(ATLAS_REPO, 'latest.json'), null),
    atlasSnapshots: snaps,
    atlasPrev: snaps.length >= 2 ? loadJson(join(ATLAS_REPO, 'snapshots', snaps[snaps.length - 2]), null) : null,
  };
}

function redact(v) {
  if (Array.isArray(v)) return v.map(redact);
  if (v && typeof v === 'object') {
    const o = {};
    for (const [k, val] of Object.entries(v))
      o[k] = /local_path|^path$|sourceDir/i.test(k) ? '[redacted]' : redact(val);
    return o;
  }
  return v;
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'data'), { recursive: true });

let state = collectState();
let atlas = collectAtlas();
if (REDACT) { state = redact(state); atlas = redact(atlas); }

writeFileSync(join(OUT, 'data', 'state.json'), JSON.stringify(state));
writeFileSync(join(OUT, 'data', 'atlas.json'), JSON.stringify(atlas));
const mirror = collectMirror();
writeFileSync(join(OUT, 'data', 'mirror.json'), JSON.stringify(REDACT ? redact(mirror) : mirror));
writeFileSync(join(OUT, 'data', 'published_utc.txt'), new Date().toISOString());

for (const [name, dir] of [['ops', join(OPS_REPO, 'console')],
                           ['atlas', join(ATLAS_REPO, 'console')]]) {
  const outDir = join(OUT, 'ui', name);
  mkdirSync(outDir, { recursive: true });
  for (const f of ['index.html', 'renderer.js', 'styles.css', 'web-bridge.js'])
    copyFileSync(join(dir, f), join(outDir, f));
}
// copilot mirror panel — single self-contained page, no console dir
mkdirSync(join(OUT, 'ui', 'copilot'), { recursive: true });
copyFileSync(join(HERE, 'copilot.html'), join(OUT, 'ui', 'copilot', 'index.html'));
copyFileSync(join(HERE, 'copilot.js'), join(OUT, 'ui', 'copilot', 'copilot.js'));

// machines mirror panel — estate hardware telemetry, read-only
mkdirSync(join(OUT, 'ui', 'machines'), { recursive: true });
copyFileSync(join(HERE, 'machines.html'), join(OUT, 'ui', 'machines', 'index.html'));
copyFileSync(join(HERE, 'machines.js'), join(OUT, 'ui', 'machines', 'machines.js'));

const mb = (readdirSync(join(OUT, 'data')).length, 0);
console.log(`published -> ${OUT}`);
console.log(`  entities: ${state.entities.length}  atlas rows: ${(atlas.atlas && atlas.atlas.rows && atlas.atlas.rows.length) || 0}`);
console.log(`  generated: ${new Date().toISOString()}  redact: ${REDACT}`);
