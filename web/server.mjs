#!/usr/bin/env node
// OPS WEB SERVER — read-only published surface for the VPS.
// Serves the Ops + Atlas consoles as static pages backed by the
// published data bundle. No mutating routes exist — remote admins
// see verified state; acting on the estate stays local.
//
//   OPS_ADMIN_CODE=<code> node server.mjs --data ./dist-ops-web [--port 8080]
//
// If OPS_ADMIN_CODE is unset, one is generated per start and printed
// once to stdout (not logged).

import { createServer } from 'http';
import { readFileSync, readdirSync, existsSync, statSync } from 'fs';
import { join, extname, resolve } from 'path';
import { randomBytes } from 'crypto';

const args = process.argv.slice(2);
const get = (flag, dflt) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : dflt; };
const DATA = resolve(get('--data', join(process.cwd(), 'dist-ops-web')));
const PORT = +get('--port', process.env.OPS_PORT || 8080);
const BASE = process.env.OPS_BASE || '';
const CODE = process.env.OPS_ADMIN_CODE || randomBytes(9).toString('base64url');
// estate hardware telemetry — flat files pushed by sentinal-systems-api
// ingest; this surface only ever READS them (one-way mirror).
const TELEM_DIR = process.env.TELEM_DIR || '/var/lib/sentinal-systems-api/telemetry';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
               '.json': 'application/json', '.png': 'image/png', '.txt': 'text/plain' };

function send(res, code, body, type = 'text/plain') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}

function sendFile(res, p) {
  if (!existsSync(p) || !statSync(p).isFile()) return send(res, 404, 'not found');
  send(res, 200, readFileSync(p), MIME[extname(p)] || 'application/octet-stream');
}

createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let path = url.pathname;
  if (BASE && path.startsWith(BASE)) path = path.slice(BASE.length) || '/';

  // every route is gated — no public surface at all.
  // auth by ?code= param or the session cookie it plants, so
  // page assets (script/link/img, no query params) still load.
  const cookieOk = (req.headers.cookie || '').includes(`ops_code=${CODE}`);
  const codeOk = url.searchParams.get('code') === CODE;
  if (!codeOk && !cookieOk)
    return send(res, 401, 'unauthorized — append ?code=<admin code>');
  if (codeOk) res.setHeader('Set-Cookie', `ops_code=${CODE}; Path=/; HttpOnly; SameSite=Lax`);

  if (path === '/' ) {
    const ts = existsSync(join(DATA, 'data', 'published_utc.txt'))
      ? readFileSync(join(DATA, 'data', 'published_utc.txt'), 'utf8').trim() : '?';
    let entities = '?', rows = '?';
    try {
      const s = JSON.parse(readFileSync(join(DATA, 'data', 'state.json'), 'utf8'));
      entities = s.entities?.length ?? '?';
      const a = JSON.parse(readFileSync(join(DATA, 'data', 'atlas.json'), 'utf8'));
      const m = a.atlas?.rows ?? a.rows ?? a;
      rows = Array.isArray(m) ? m.length : Object.keys(m).length;
    } catch {}
    return send(res, 200, `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sentinal Ops — Remote Surface</title>
<style>
  * { box-sizing: border-box; margin: 0; }
  body { font: 15px/1.6 "Cascadia Code", Consolas, monospace; background: #0a0d12;
         color: #c8d3e0; min-height: 100vh; display: flex; align-items: center;
         justify-content: center; padding: 3em; }
  .wrap { max-width: 900px; width: 100%; }
  header { border-bottom: 1px solid #1d2733; padding-bottom: 24px; margin-bottom: 32px; }
  h1 { font-size: 26px; letter-spacing: 6px; color: #5fd4ff; font-weight: 400; }
  .sub { color: #6b7d93; font-size: 13px; letter-spacing: 3px; margin-top: 6px; }
  .stamp { display: inline-block; margin-top: 18px; font-size: 12px; color: #8fa8c0;
           background: #0e141d; border: 1px solid #1a2432; padding: 6px 14px; }
  .stamp b { color: #7de08a; font-weight: 400; }
  .tiles { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
  @media (max-width: 640px) { .tiles { grid-template-columns: 1fr; } }
  a.tile { display: block; background: #0e141d; border: 1px solid #1a2432;
           border-left: 4px solid #23405a; padding: 24px 20px; text-decoration: none;
           color: inherit; transition: border-color .15s, background .15s; }
  a.tile:hover { border-left-color: #5fd4ff; background: #101c28; }
  .tile .name { color: #e4eefb; font-size: 17px; letter-spacing: 3px; }
  .tile .desc { color: #6b7d93; font-size: 13px; margin-top: 8px; }
  .tile .stat { color: #5fd4ff; font-size: 13px; margin-top: 14px; }
  .tile .go { color: #456; font-size: 11px; letter-spacing: 2px; margin-top: 14px; }
  footer { margin-top: 32px; padding-top: 18px; border-top: 1px solid #1d2733;
           color: #4a5d70; font-size: 11px; letter-spacing: 2px; }
</style></head><body><div class="wrap">
  <header>
    <h1>SENTINAL OPS</h1>
    <div class="sub">REMOTE SURFACE &middot; READ-ONLY</div>
    <div class="stamp">PUBLISHED <b>${ts} UTC</b> &middot; estate-side publish time</div>
  </header>
  <div class="tiles">
    <a class="tile" href="${BASE}/sentinal-ops/index.html?code=${CODE}">
      <div class="name">SENTINAL OPS</div>
      <div class="desc">Doctrine board — entity lanes, queue, ledger, proposals.</div>
      <div class="stat">${entities} entities</div>
      <div class="go">OPEN CONSOLE &rarr;</div>
    </a>
    <a class="tile" href="${BASE}/sentinal-atlas/index.html?code=${CODE}">
      <div class="name">SENTINAL ATLAS</div>
      <div class="desc">Registry atlas — entity map, edges, deltas, snapshots.</div>
      <div class="stat">${rows} registry rows</div>
      <div class="go">OPEN CONSOLE &rarr;</div>
    </a>
    <a class="tile" href="${BASE}/sentinal-copilot/index.html?code=${CODE}">
      <div class="name">SENTINAL COPILOT</div>
      <div class="desc">Ops copilot mirror — findings, work journal, usage.</div>
      <div class="stat">read-only</div>
      <div class="go">OPEN CONSOLE &rarr;</div>
    </a>
    <a class="tile" href="${BASE}/sentinal-machines/index.html?code=${CODE}">
      <div class="name">MACHINES</div>
      <div class="desc">Estate telemetry mirror — ram/cpu/gpu/disk per node, stale shown greyed.</div>
      <div class="stat">push-only</div>
      <div class="go">OPEN CONSOLE &rarr;</div>
    </a>
  </div>
  <footer>VIEW-ONLY — scans, checks, and exports run on the estate, not here.</footer>
</div></body></html>`,
      'text/html');
  }
  if (path === '/api/state') return sendFile(res, join(DATA, 'data', 'state.json'));
  if (path === '/api/atlas') return sendFile(res, join(DATA, 'data', 'atlas.json'));
  if (path === '/api/mirror') return sendFile(res, join(DATA, 'data', 'mirror.json'));
  if (path === '/api/telemetry') {
    const nodes = [];
    try {
      for (const f of readdirSync(TELEM_DIR)) {
        const m = /^latest-(.+)\.json$/.exec(f);
        if (!m) continue;
        try {
          nodes.push({ node: m[1], ...JSON.parse(readFileSync(join(TELEM_DIR, f), 'utf8')) });
        } catch { /* skip unreadable snapshot */ }
      }
    } catch { /* TELEM_DIR may not exist yet */ }
    return send(res, 200, JSON.stringify({ nodes, generated: new Date().toISOString() }), 'application/json');
  }

  // static console assets: /sentinal-ops/<file>, /sentinal-atlas/<file>
  const m = path.match(/^\/(sentinal-ops|sentinal-atlas|sentinal-copilot|sentinal-machines)\/(.+)$/);
  if (m) {
    const sub = { 'sentinal-ops': 'ops', 'sentinal-atlas': 'atlas', 'sentinal-copilot': 'copilot', 'sentinal-machines': 'machines' }[m[1]];
    const p = join(DATA, 'ui', sub, m[2]);
    if (!resolve(p).startsWith(join(DATA, 'ui'))) return send(res, 403, 'forbidden');
    return sendFile(res, p);
  }
  send(res, 404, 'not found');
}).listen(PORT, () => {
  console.log(`ops-web on :${PORT}  data=${DATA}`);
  if (!process.env.OPS_ADMIN_CODE) console.log(`generated admin code: ${CODE}`);
});
