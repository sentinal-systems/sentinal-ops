// Sentinal Ops Console — Electron main.
// Renders the record; the doctrine engine stays in checks/*.ps1
// (engine/surface separation — this app never produces truth, only reads it).
const { app, BrowserWindow, ipcMain } = require('electron');
const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '..');

function loadJson(p, fallback) {
  // PowerShell's Set-Content -Encoding UTF8 writes a BOM (\uFEFF);
  // JSON.parse throws on it, so strip it here — PS-written files
  // (status.json, proposal merges) must read the same as plain UTF-8.
  try { return JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '')); }

  catch { return fallback; }
}

function collectState() {
  const entities = [];
  const regDir = path.join(REPO, 'registry');
  if (fs.existsSync(regDir)) {
    for (const f of fs.readdirSync(regDir).filter(n => n.endsWith('.json'))) {
      const arr = loadJson(path.join(regDir, f), []);
      for (const e of arr) entities.push({ ...e, _file: f });
    }
  }
  const ledgerDir = path.join(REPO, 'ledger');
  const ledger = fs.existsSync(ledgerDir)
    ? fs.readdirSync(ledgerDir).filter(n => n.endsWith('.md') && n !== 'README.md').sort().reverse()
    : [];
  return {
    entities,
    queue: loadJson(path.join(REPO, 'queue.json'), { queue: [] }),
    status: loadJson(path.join(REPO, 'status', 'status.json'), null),
    rules: loadJson(path.join(REPO, 'doctrine', 'RULES.json'), { rules: [] }),
    ledger,
    ledgerBodies: ledger.slice(0, 5).map(n => ({ name: n, body: fs.readFileSync(path.join(ledgerDir, n), 'utf8') })),
    proposals: {
      inbox: listDir(path.join(REPO, 'proposals', 'inbox')),
      merged: listDir(path.join(REPO, 'proposals', 'merged')),
      rejected: listDir(path.join(REPO, 'proposals', 'rejected')),
    },
  };
}
function listDir(d) { try { return fs.readdirSync(d).filter(n => n.endsWith('.json')); } catch { return []; } }

function runCheck(apply) {
  const script = path.join(REPO, 'checks', 'Invoke-DoctrineCheck.ps1');
  const args = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, '-RepoRoot', REPO];
  return new Promise(resolve => {
    execFile('powershell', args, { cwd: REPO, timeout: 120000 }, (err, stdout, stderr) => {
      // Exit 1 = doctrine violations found (still a valid run); spawn
      // errors are the true failure — report distinctly.
      resolve({
        spawned: true,
        code: err ? err.code : 0,
        ok: !err || typeof err.code === 'number',
        stdout, stderr: stderr || (err && typeof err.code !== 'number' ? String(err) : ''),
      });
    });
  });
}

function exportReport() {
  const st = collectState();
  const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const dir = path.join(REPO, 'exports', ts);
  fs.mkdirSync(dir, { recursive: true });

  const s = st.status || {};
  const lanes = {};
  st.entities.forEach(e => { (lanes[e.lane] = lanes[e.lane] || []).push(e); });
  const md = [
    `# Sentinal Ops — export ${ts}`,
    ``,
    `entities: ${st.entities.length} | FAIL: ${(s.failures || []).length} | unverifiable: ${(s.unverifiable || []).length} | notes: ${(s.notes || []).length}`,
    `checked: ${s.checked_utc || 'unknown'}`,
    ``,
    `## Lanes`,
    ...Object.keys(lanes).sort().map(l => `- **${l}**: ${lanes[l].length}`),
    ``,
    `## Failures`,
    ...((s.failures || []).length ? s.failures.map(f => `- [${f.rule}] ${f.entity}: ${f.detail || ''}`) : ['none']),
    ``,
    `## Unverifiable`,
    ...((s.unverifiable || []).length ? s.unverifiable.map(u => `- ${u.entity || u}`) : ['none']),
    ``,
    `## Notes`,
    ...((s.notes || []).length ? s.notes.map(n => `- ${n.entity || ''}: ${n.note || n}`) : ['none']),
    ``,
    `## Queue`,
    ...((st.queue.queue || []).slice(0, 15).map((q, i) => `${i + 1}. ${q.item || q.id || q}`)),
    ``,
    `## Latest ledger`,
    ...(st.ledgerBodies[0] ? [st.ledgerBodies[0].body] : ['none']),
  ].join('\n');

  fs.writeFileSync(path.join(dir, 'REPORT.md'), md, 'utf8');
  fs.writeFileSync(path.join(dir, 'status.json'), JSON.stringify(s, null, 2), 'utf8');
  fs.writeFileSync(path.join(dir, 'registry-snapshot.json'), JSON.stringify(st.entities, null, 2), 'utf8');
  fs.writeFileSync(path.join(dir, 'queue.json'), JSON.stringify(st.queue, null, 2), 'utf8');
  return { ok: true, dir };
}

app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 1500, height: 950,
    backgroundColor: '#0a0d12',
    title: 'Sentinal Ops',
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true },
  });
  win.loadFile('index.html');
  win.removeMenu();
});

ipcMain.handle('get-state', () => collectState());
ipcMain.handle('run-check', () => runCheck(false));
ipcMain.handle('export-report', () => {
  try { return exportReport(); }
  catch (e) { return { ok: false, error: String(e) }; }
});
