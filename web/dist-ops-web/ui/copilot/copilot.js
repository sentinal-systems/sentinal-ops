const BASE = location.pathname.startsWith('/ops') ? '/ops' : '';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const KIND_CLS = { 'estate-drift':'bad', 'github-gaps':'warn', 'ops-digest':'warn', 'proposal-emit':'warn', 'check-error':'bad' };

fetch(BASE + '/api/mirror').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json() }).then(m => {
  const f = m.findings || {};
  document.getElementById('stamp').innerHTML =
    'MIRROR <b>' + esc((f.generated_at || '?').slice(0, 19).replace('T',' ')) + ' UTC</b>' +
    (f.host ? ' &middot; host ' + esc(f.host) : '') +
    (f.build && f.build !== 'unknown' ? ' &middot; build ' + esc(String(f.build).slice(0,7)) : '');

  const u = m.usage;
  document.getElementById('usage').innerHTML = u ? [
    ['dispatches', u.dispatches_total], ['sessions', u.sessions], ['messages', u.messages],
    ['avg latency', u.avg_latency_ms ? (u.avg_latency_ms/1000).toFixed(1)+'s' : '—'],
    ['top tool', u.top_tools?.[0] ? `${u.top_tools[0].t} ×${u.top_tools[0].c}` : '—'],
    ['last activity', u.last_activity ? String(u.last_activity).slice(0,16) : '—'],
  ].map(([k,v]) => `<span class="stat"><span class="muted">${k}</span> <b>${esc(v ?? '—')}</b></span>`).join('')
    : '<span class="empty">no usage snapshot yet</span>';

  const fs = f.findings || [];
  document.getElementById('findings').innerHTML = fs.length ? fs.map(x =>
    `<div class="f"><span class="tag ${KIND_CLS[x.kind]||''}">${esc(x.kind)}</span>${esc(x.summary)}` +
    `<br><span class="muted">first ${esc(String(x.first_seen||'').slice(0,10))} · seen ×${x.seen_count}</span></div>`).join('')
    : '<span class="empty">no open findings — all clear</span>';

  const j = (m.journal && m.journal.entries) || [];
  document.getElementById('journal').innerHTML = j.length ? j.slice().reverse().map(x =>
    `<div class="j"><span class="tag">${esc(x.author)}/${esc(x.kind)}</span>` +
    `<span class="muted">${esc(String(x.ts||'').slice(5,16).replace('T',' '))}</span> ` +
    `${esc(String(x.summary||'').slice(0,180))}</div>`).join('')
    : '<span class="empty">journal empty</span>';
}).catch(e => {
  document.getElementById('stamp').textContent = 'mirror unavailable — ' + e;
});

document.getElementById('backLink').href = BASE + '/';
