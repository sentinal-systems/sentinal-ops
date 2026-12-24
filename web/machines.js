const BASE = location.pathname.startsWith('/ops') ? '/ops' : '';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const STALE_MS = 5 * 60 * 1000;

const ageLabel = ts => {
  if (!ts) return '—';
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  return s < 90 ? s + 's ago' : s < 90 * 60 ? Math.round(s / 60) + 'm ago' : Math.round(s / 3600) + 'h ago';
};
const bar = pct => {
  if (pct == null) return '';
  const cls = pct >= 95 ? 'crit' : pct >= 85 ? 'hot' : '';
  return `<span class="bar ${cls}"><i style="width:${Math.min(100, pct)}%"></i></span>`;
};

fetch(BASE + '/api/telemetry').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json() }).then(m => {
  const nodes = (m.nodes || []).slice().sort((a, b) => String(a.node).localeCompare(String(b.node)));
  document.getElementById('stamp').innerHTML =
    'SNAPSHOT <b>' + esc(String(m.generated || '?').slice(0, 19).replace('T', ' ')) + ' UTC</b>' +
    ' &middot; ' + nodes.length + ' node(s)';

  document.getElementById('nodes').innerHTML = nodes.length ? nodes.map(n => {
    const stale = !n.ts_ms || Date.now() - n.ts_ms > STALE_MS;
    const gpu = n.gpu && typeof n.gpu === 'object' ? n.gpu : null;
    const bits = [];
    if (n.ram_pct != null) {
      bits.push(`<span class="stat"><span class="muted">ram</span> <b>${esc(n.ram_pct)}%</b>${n.ram_used != null && n.ram_total != null ? ' <span class="muted">' + Number(n.ram_used).toFixed(1) + '/' + Number(n.ram_total).toFixed(1) + 'G</span>' : ''}${bar(n.ram_pct)}</span>`);
    }
    if (n.cpu != null) bits.push(`<span class="stat"><span class="muted">cpu</span> <b>${esc(n.cpu)}%</b>${bar(n.cpu)}</span>`);
    if (n.lhm && n.lhm.cpu_pkg != null) bits.push(`<span class="stat"><span class="muted">cpu pkg</span> <b>${esc(n.lhm.cpu_pkg)}&deg;C</b> <span class="muted">${esc(n.lhm.cpu_w)}W</span></span>`);
    if (gpu) bits.push(`<span class="stat"><span class="muted">gpu</span> <b>${esc(gpu.temp)}&deg;C · ${esc(gpu.util)}%</b> <span class="muted">${esc(gpu.name || '')}</span></span>`);
    if (n.disk_root_pct != null) bits.push(`<span class="stat"><span class="muted">disk</span> <b>${esc(n.disk_root_pct)}%</b>${bar(n.disk_root_pct)}</span>`);
    else if (n.disk_c_free != null) bits.push(`<span class="stat"><span class="muted">disk</span> <b>C: ${Number(n.disk_c_free).toFixed(0)}G free</b>${n.disk_e_free != null ? ' <span class="muted">E: ' + Number(n.disk_e_free).toFixed(0) + 'G</span>' : ''}</span>`);
    if (n.uptime_s != null) bits.push(`<span class="stat"><span class="muted">up</span> <b>${(n.uptime_s / 86400).toFixed(1)}d</b></span>`);
    return `<div class="node${stale ? ' stale' : ''}"><h2>${esc(n.node)} <span class="age">${esc(ageLabel(n.ts_ms))}${stale ? ' · stale' : ''}</span></h2>${bits.join('') || '<span class="empty">no vitals in snapshot</span>'}</div>`;
  }).join('') : '<span class="empty">no nodes reporting yet</span>';
}).catch(e => {
  document.getElementById('stamp').textContent = 'telemetry unavailable — ' + e;
  document.getElementById('nodes').innerHTML = '<span class="empty">telemetry feed unreachable</span>';
});

document.getElementById('backLink').href = BASE + '/';
