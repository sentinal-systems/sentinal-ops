// Renderer — draws the record. Truth comes from status/status.json +
// registry files; this file only formats it.
const LANES = ['product', 'pipeline', 'infra', 'private-rd', 'archived'];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

let lastCheck = null; // result of the last RUN DOCTRINE CHECK invocation

async function refresh() {
  const st = await ops.getState();
  const { entities, queue, status, ledgerBodies, proposals } = st;

  const metaEl = document.getElementById('meta');
  if (status) {
    metaEl.textContent = `${status.generated_utc} · ${status.entities} entities · ${status.violations} violations · ${status.unverifiable} unverifiable`;
  } else if (lastCheck && !lastCheck.ok) {
    metaEl.textContent = `check failed to run: ${lastCheck.stderr || 'exit ' + lastCheck.code}`;
  } else {
    metaEl.textContent = 'no status.json — run a doctrine check';
  }

  const fx = document.getElementById('findings');
  fx.innerHTML = (status?.findings || [])
    .map(f => `<div class="f ${f.level}">${esc(f.level.toUpperCase())} ${esc(f.entity)} [${esc(f.rule)}]: ${esc(f.msg)}</div>`)
    .join('');

  const byLane = {};
  for (const l of LANES) byLane[l] = entities.filter(e => e.lane === l)
    .sort((a, b) => (a.priority - b.priority) || a.state.localeCompare(b.state));

  const failing = new Set((status?.findings || []).filter(f => f.level === 'fail').map(f => f.entity));
  const unver = new Set((status?.findings || []).filter(f => f.level === 'unverifiable').map(f => f.entity));

  document.getElementById('board').innerHTML = LANES.map(lane => {
    const cards = byLane[lane].map(e => {
      const cls = failing.has(e.id) ? 'failing' : unver.has(e.id) ? 'unver' : '';
      const tags = [
        e.version ? `<span class="tag ver">${esc(e.version)}</span>` : '',
        `<span class="tag">${esc(e.state)}</span>`,
        e.cluster ? `<span class="tag">${esc(e.cluster)}</span>` : '',
        ...(failing.has(e.id) ? ['<span class="tag fail">doctrine</span>'] : []),
      ].join('');
      return `<div class="card ${cls}">
        <div class="name">${esc(e.name)} ${'★'.repeat(e.maturity || 0)}</div>
        <div class="sub">${esc(e.summary)}</div>
        <div class="gate"><b>next:</b> ${esc(e.next_gate)}</div>
        <div class="tags">${tags}</div>
      </div>`;
    }).join('');
    return `<div class="lane"><h2>${lane.toUpperCase()} (${byLane[lane].length})</h2><div class="cards">${cards}</div></div>`;
  }).join('');

  document.getElementById('queueList').innerHTML = [...(queue.queue || [])]
    .sort((a, b) => a.rank - b.rank)
    .map(q => `<li><b>${esc(q.entity)}</b> — ${esc(q.item)} <span class="sub">[${esc(q.state)}]</span></li>`)
    .join('');

  document.getElementById('ledgerList').innerHTML = ledgerBodies
    .map(l => `<div class="le">▸ ${esc(l.name)}</div>`).join('') || 'empty';

  document.getElementById('propList').innerHTML = [
    ...proposals.inbox.map(p => `<div class="p">◌ inbox: ${esc(p)}</div>`),
    ...proposals.merged.slice(-3).map(p => `<div class="p">✓ merged: ${esc(p)}</div>`),
    ...proposals.rejected.slice(-3).map(p => `<div class="p">✗ rejected: ${esc(p)}</div>`),
  ].join('') || 'empty';
}

document.getElementById('runCheck').onclick = async () => {
  const metaEl = document.getElementById('meta');
  metaEl.textContent = 'running doctrine check…';
  lastCheck = await ops.runCheck();
  if (lastCheck.ok) {
    metaEl.textContent = `check exit ${lastCheck.code} — refreshing…`;
  } else {
    metaEl.textContent = `check failed: ${(lastCheck.stderr || '').split('\n')[0] || 'spawn error'}`;
    return; // surface the error; don't mask it with stale state
  }
  refresh();
};

document.getElementById('exportBtn').onclick = async () => {
  const metaEl = document.getElementById('meta');
  metaEl.textContent = 'exporting…';
  const r = await ops.exportReport();
  metaEl.textContent = r.ok ? `exported → ${r.dir}` : `export failed: ${r.error}`;
};

refresh();
