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
    atlas: loadJson(path.join(REPO, 'atlas', 'latest.json'), null),
    atlasSnapshots: listDir(path.join(REPO, 'atlas', 'snapshots')),
    atlasPrev: prevSnapshot(),
  };
}

function prevSnapshot() {
  const dir = path.join(REPO, 'atlas', 'snapshots');
  const files = listDir(dir).sort();
  if (files.length < 2) return null;
  return loadJson(path.join(dir, files[files.length - 2]), null);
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

function runAtlas() {
  const script = path.join(REPO, 'checks', 'Invoke-AtlasScan.ps1');
  const args = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, '-RepoRoot', REPO];
  return new Promise(resolve => {
    execFile('powershell', args, { cwd: REPO, timeout: 600000 }, (err, stdout, stderr) => {
      resolve({ code: err ? err.code : 0, ok: !err || typeof err.code === 'number',
        stdout, stderr: stderr || (err && typeof err.code !== 'number' ? String(err) : '') });
    });
  });
}

ipcMain.handle('get-state', () => collectState());
ipcMain.handle('run-check', () => runCheck(false));
ipcMain.handle('run-atlas', () => runAtlas());
