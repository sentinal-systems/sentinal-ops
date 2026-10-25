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
import { readFileSync, existsSync, statSync } from 'fs';
import { join, extname, resolve } from 'path';
import { randomBytes } from 'crypto';

const args = process.argv.slice(2);
const get = (flag, dflt) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : dflt; };
const DATA = resolve(get('--data', join(process.cwd(), 'dist-ops-web')));
const PORT = +get('--port', process.env.OPS_PORT || 8080);
const CODE = process.env.OPS_ADMIN_CODE || randomBytes(9).toString('base64url');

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
  const path = url.pathname;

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
    return send(res, 200, `<!doctype html><title>Sentinal Ops Web</title>
      <body style="background:#0a0d12;color:#dfe6f0;font-family:system-ui;padding:3em">
      <h1>Sentinal Ops — remote surface</h1>
      <p>Published: ${ts} UTC (estate-side publish time)</p>
      <ul style="line-height:2">
        <li><a style="color:#6cf" href="/sentinal-ops/index.html?code=${CODE}">Sentinal Ops</a></li>
        <li><a style="color:#6cf" href="/sentinal-atlas/index.html?code=${CODE}">Sentinal Atlas</a></li>
      </ul>
      <p style="opacity:.6">view-only — scans, checks, and exports run on the estate</p>`,
      'text/html');
  }
  if (path === '/api/state') return sendFile(res, join(DATA, 'data', 'state.json'));
  if (path === '/api/atlas') return sendFile(res, join(DATA, 'data', 'atlas.json'));

  // static console assets: /sentinal-ops/<file>, /sentinal-atlas/<file>
  const m = path.match(/^\/(sentinal-ops|sentinal-atlas)\/(.+)$/);
  if (m) {
    const sub = m[1] === 'sentinal-ops' ? 'ops' : 'atlas';
    const p = join(DATA, 'ui', sub, m[2]);
    if (!resolve(p).startsWith(join(DATA, 'ui'))) return send(res, 403, 'forbidden');
    return sendFile(res, p);
  }
  send(res, 404, 'not found');
}).listen(PORT, () => {
  console.log(`ops-web on :${PORT}  data=${DATA}`);
  if (!process.env.OPS_ADMIN_CODE) console.log(`generated admin code: ${CODE}`);
});
