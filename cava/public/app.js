// Cava — the San Antonio wine cave. One page, hash routes:
//   #/            rack map           #/bottles   list (search, filters)   #/tasted  ranking + log
//   #/w/<id>      a wine (swipe)     #/taste/<id> quick tasting           #/add     add bottles (?row=&slot=)
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const main = $('#main'), dlg = $('#dlg');
const TYPES = ['Red', 'White', 'Rosé', 'Orange', 'Sparkling', 'Fortified', 'Aperitif'];
const BUYERS = ['Eric', 'Diane', 'Both'];
const PLACES = ['San Antonio cave', 'San Miguel', 'AOC'];
const REASONS = ['Opened at home', 'Poured for guests', 'Gift', 'Event or sample', 'Broken or spoiled'];
const AROMAS = [
  ['Fruit', ['Blackcurrant', 'Black cherry', 'Plum', 'Blackberry', 'Red cherry', 'Raspberry', 'Strawberry', 'Fig', 'Citrus', 'Green apple', 'Pear', 'Stone fruit', 'Tropical', 'Dried fruit']],
  ['Floral & herbal', ['Violet', 'Rose', 'Orange blossom', 'Mint', 'Bell pepper', 'Dried herbs', 'Grass']],
  ['Earth', ['Graphite', 'Wet stone', 'Forest floor', 'Mushroom', 'Tobacco', 'Leather']],
  ['Oak & spice', ['Cedar', 'Vanilla', 'Clove', 'Black pepper', 'Toast', 'Smoke', 'Chocolate']],
  ['Other', ['Honey', 'Brioche', 'Nutty', 'Petrol', 'Saline']]
];
const LEVELS = { Acidity: ['Low', 'Med−', 'Medium', 'Med+', 'High'], Tannin: ['Low', 'Med−', 'Medium', 'Med+', 'High'], Body: ['Light', 'Light+', 'Medium', 'Full−', 'Full'],
  Alcohol: ['Low', 'Med−', 'Medium', 'Med+', 'High'], Sweetness: ['Dry', 'Off-dry', 'Medium', 'Sweet', 'Luscious'], Finish: ['Short', 'Short+', 'Medium', 'Long', 'Very long'] };
const TAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>';

let S = { wines: [], bottles: [], me: '', rows: 8, slots: 9 }, sel = null, listIds = [], filt = { q: '', type: '', by: '', flag: false };

async function api(path, opt = {}) {
  const r = await fetch('api/' + path, { headers: opt.body && !(opt.body instanceof Blob) ? { 'content-type': 'application/json' } : (opt.headers || {}), ...opt,
    body: opt.body && !(opt.body instanceof Blob) ? JSON.stringify(opt.body) : opt.body });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Could not reach the cave. Check your connection.');
  return d;
}
const keep = (d) => { if (d && d.wines) { S.wines = d.wines; S.bottles = d.bottles; } return d; };
const wine = (id) => S.wines.find((w) => w.id === id);
const bottlesOf = (id) => S.bottles.filter((b) => b.wine_id === id).sort((a, b) => b.row - a.row || a.slot - b.slot);
const pos = (b) => (b && b.row !== null && b.row !== undefined ? `Row ${b.row} · Slot ${b.slot}` : esc(b?.rack && b.rack !== 'Rack 1' ? b.rack : 'Off the rack'));
const label = (w) => `${w.name}${w.vintage ? ' ' + w.vintage : ''}`;
const where = (bs) => { if (!bs.length) return 'Not in the cave'; const byRow = {}, off = bs.filter((b) => b.row === null); for (const b of bs) if (b.row !== null) (byRow[b.row] ||= []).push(b.slot);
  return [...Object.keys(byRow).sort((a, b) => b - a).map((r) => `Row ${r} · slot${byRow[r].length > 1 ? 's' : ''} ${byRow[r].sort((a, b) => a - b).join(', ')}`),
    ...(off.length ? [`${off.length} off the rack`] : [])].join(' / '); };
const buyersOf = (bs) => [...new Set(bs.map((b) => b.bought_by).filter(Boolean))].join(', ');
const when = (ms) => new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

function head(kicker, title, sub, back) {
  $('#kicker').textContent = kicker; $('#title').textContent = title; $('#sub').textContent = sub || '';
  $('#back').hidden = !back; $('#back').onclick = () => (history.length > 1 ? history.back() : (location.hash = back));
}
function tab(name) { for (const a of document.querySelectorAll('.tabs a')) { if (a.dataset.tab === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); } }

let toastT;
function toast(msg, undo) {
  const t = $('#toast'); clearTimeout(toastT);
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button">Undo</button>' : ''}`; t.hidden = false;
  if (undo) t.querySelector('button').onclick = async () => { t.hidden = true; await undo(); };
  toastT = setTimeout(() => (t.hidden = true), undo ? 10000 : 3500);
}
// sheet(): a modal bottom sheet. peek(): the same sheet without the dimmed backdrop, so the rack behind it stays tappable
// (tap another bottle and the sheet switches to it; tap anywhere else to close).
function sheet(html, bind) { if (dlg.open) dlg.close(); dlg.classList.remove('peek'); dlg.innerHTML = `<form method="dialog" class="sheet">${html}</form>`; bind && bind(dlg); dlg.showModal(); }
function peek(html, bind) {
  if (dlg.open && !dlg.classList.contains('peek')) dlg.close();
  dlg.classList.add('peek'); dlg.innerHTML = `<form method="dialog" class="sheet">${html}</form>`; bind && bind(dlg);
  if (!dlg.open) dlg.show();
  main.style.paddingBottom = dlg.offsetHeight + 'px';
}
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener('close', () => { main.style.paddingBottom = ''; if (dlg.classList.contains('peek') && sel) { sel = null; document.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel')); } });
document.addEventListener('click', (e) => { if (dlg.open && dlg.classList.contains('peek') && !dlg.contains(e.target) && !e.target.closest('.slot, .stand')) dlg.close(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && dlg.open && dlg.classList.contains('peek')) dlg.close(); });

// ---------- Cave (rack map) ----------
function slotHtml(row, slot, opts = {}) {
  const b = S.bottles.find((x) => x.row === row && x.slot === slot), w = b && wine(b.wine_id);
  const key = row + '-' + slot;
  if (opts.pick) {
    const chosen = opts.chosen.includes(key);
    return `<button type="button" class="slot ${b ? 'taken' : chosen ? 'chosen' : 'open'}" data-k="${key}" ${b ? 'disabled' : ''} aria-label="Row ${row} slot ${slot}${b ? ', taken' : chosen ? ', chosen' : ', open'}"></button>`;
  }
  const cls = w ? `t-${w.type}${w.flag ? ' flag' : ''}` : 'open';
  return `<button type="button" class="slot ${cls}${sel === key ? ' sel' : ''}" data-k="${key}" aria-label="Row ${row} slot ${slot}: ${w ? esc(label(w)) : 'open'}"></button>`;
}
function rackHtml(opts = {}) {
  let h = `<div class="rack${opts.pick ? ' pick' : ''}"><div class="rrow"><span class="cap" style="text-align:center">Row</span>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((s) => `<span class="cap" style="text-align:center">${s}</span>`).join('')}</div>`;
  for (let r = S.rows; r >= 0; r--) h += `<div class="rrow${r === 0 ? ' floor' : ''}"><span class="lab">${r}</span>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((s) => slotHtml(r, s, opts)).join('')}</div>`;
  return h + '</div>';
}
function viewCave() {
  tab('cave');
  const open = (S.rows + 1) * S.slots - S.bottles.filter((b) => b.row !== null).length - (S.slots - 8);   // row 0 holds 8 sparkling-size bottles
  const flagged = S.bottles.filter((b) => wine(b.wine_id)?.flag).length;
  head('San Antonio · Rack 1', 'The cave', `${S.bottles.length} bottles · ${Math.max(0, open)} open slots${flagged ? ` · ${flagged} to check` : ''}`);
  main.innerHTML = rackHtml() + `
    <div class="legend"><span><i class="t-Red"></i>Red</span><span><i class="t-White"></i>White</span><span><i class="t-Orange"></i>Orange</span><span><i class="t-Rosé"></i>Rosé &amp; sparkling</span><span><i class="t-Fortified"></i>Fortified</span><span><i style="border:2px solid var(--orange)"></i>Check first</span></div>
    <p class="stats">Row 0 is the floor under the rack (fits about 8). Slot 1 is far left.</p>
    ${offHtml()}`;
  main.querySelectorAll('.rack .slot').forEach((el) => el.onclick = () => slotSheet(el.dataset.k));
  main.querySelectorAll('.stand').forEach((el) => el.onclick = () => offSheet(Number(el.dataset.b)));
}
// Bottles without a slot, drawn standing up and grouped by where they are (Floor, a case…).
const BOTTLE = '<svg viewBox="0 0 20 60" aria-hidden="true"><path d="M8 1h4v15c0 4 6 6 6 13v29a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V29c0-7 6-9 6-13z"/></svg>';
function offHtml() {
  const off = S.bottles.filter((b) => b.row === null);
  if (!off.length) return '';
  const groups = {}; for (const b of off) (groups[b.rack && b.rack !== 'Rack 1' ? b.rack : 'Off the rack'] ||= []).push(b);
  return Object.entries(groups).map(([g, bs]) => `<div class="sec"><h2 class="cap">${esc(g)} · ${bs.length}</h2><div class="stands">${bs.map((b) => { const w = wine(b.wine_id);
    return `<button type="button" class="stand s-${w.type}${w.flag ? ' flag' : ''}${sel === 'b' + b.id ? ' sel' : ''}" data-b="${b.id}" aria-label="${esc(label(w))}, ${esc(g)}">${BOTTLE}</button>`; }).join('')}</div></div>`).join('');
}
function offSheet(bid) {
  const b = S.bottles.find((x) => x.id === bid), w = b && wine(b.wine_id); if (!w) return;
  sel = 'b' + bid; document.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel')); document.querySelector(`.stand[data-b="${bid}"]`)?.classList.add('sel');
  peek(`<p class="cap">${pos(b)}</p><h2>${esc(label(w))}</h2><p style="color:var(--muted)">${esc([w.producer, w.region].filter(Boolean).join(' · '))}</p>
    ${w.flag ? `<div class="flagbox">${esc(w.flag)}</div>` : ''}
    <div class="btns"><a class="btn primary" href="#/w/${w.id}">Open</a><button type="button" class="btn" id="mv">Rack it</button><button type="button" class="btn" id="pl">Pull</button></div>`, (d) => {
    d.querySelector('a').onclick = () => dlg.close();
    d.querySelector('#pl').onclick = () => { dlg.close(); pullSheet(b); };
    d.querySelector('#mv').onclick = () => { dlg.close(); moveSheet(b); };
  });
}
// Put an off-the-rack bottle into an open slot.
function moveSheet(b) {
  sheet(`<p class="cap">${esc(label(wine(b.wine_id)))}</p><h2>Tap an open slot</h2>${rackHtml({ pick: true, chosen: [] })}`, (d) => {
    d.querySelectorAll('.slot.open').forEach((el) => el.onclick = async () => {
      const [row, slot] = el.dataset.k.split('-').map(Number);
      try { keep(await api('bottle/' + b.id, { method: 'PATCH', body: { row, slot } })); dlg.close(); sel = null; viewCave(); toast(`Racked in row ${row}, slot ${slot}`); } catch (e) { toast(e.message); }
    });
  });
}
function slotSheet(key) {
  sel = key; document.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel')); document.querySelector(`.slot[data-k="${key}"]`)?.classList.add('sel');
  const [row, slot] = key.split('-').map(Number), b = S.bottles.find((x) => x.row === row && x.slot === slot), w = b && wine(b.wine_id);
  if (!w) return peek(`<p class="cap">Row ${row} · Slot ${slot}</p><h2>Open slot</h2><p style="color:var(--muted)">Nothing here yet.</p>
    <div class="btns"><a class="btn primary" href="#/add?row=${row}&slot=${slot}">Add a bottle here</a></div>`, (d) => d.querySelector('a').onclick = () => dlg.close());
  peek(`<p class="cap">Row ${row} · Slot ${slot}</p><h2>${esc(label(w))}</h2><p style="color:var(--muted)">${esc([w.producer, w.region].filter(Boolean).join(' · '))}</p>
    ${w.flag ? `<div class="flagbox">${esc(w.flag)}</div>` : ''}
    <p class="cap" style="margin-top:8px">Bought by ${esc(b.bought_by || 'not set')}</p>
    <div class="btns"><a class="btn primary" href="#/w/${w.id}">Open</a><a class="btn" href="#/taste/${w.id}">Taste</a><button type="button" class="btn" id="pl">Pull</button></div>`, (d) => {
    d.querySelectorAll('a').forEach((a) => a.onclick = () => dlg.close());
    d.querySelector('#pl').onclick = () => { dlg.close(); pullSheet(b); };
  });
}

// ---------- Bottles (list) ----------
function filtered() {
  const q = filt.q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  return S.wines.filter((w) => bottlesOf(w.id).length).filter((w) => {
    const bs = bottlesOf(w.id);
    if (filt.type && !(filt.type === 'Sparkling' ? ['Sparkling', 'Rosé'].includes(w.type) : filt.type === 'Fortified' ? ['Fortified', 'Aperitif'].includes(w.type) : w.type === filt.type)) return false;
    if (filt.by && !bs.some((b) => b.bought_by === filt.by || (filt.by !== 'Both' && b.bought_by === 'Both'))) return false;
    if (filt.flag && !w.flag) return false;
    if (q && !`${w.name} ${w.producer} ${w.region} ${w.vintage} ${w.code}`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q)) return false;
    return true;
  });
}
function cardHtml(w) {
  const bs = bottlesOf(w.id), by = buyersOf(bs);
  return `<a class="card" href="#/w/${w.id}"><span class="dot t-${w.type}"></span><div class="body"><h3>${esc(label(w))}</h3>
    <p>${esc([w.producer, w.region].filter(Boolean).join(' · '))}</p>
    <div class="meta"><span>${bs.length} bottle${bs.length === 1 ? '' : 's'}</span><span>${esc(where(bs))}</span>${by ? `<span>Bought by ${esc(by)}</span>` : ''}${w.flag ? '<span class="warn">Check first</span>' : ''}</div></div>
    ${w.score ? `<span class="score">${w.score}</span>` : ''}</a>`;
}
// Filters live behind one Filter button that opens a sheet; active ones show as removable chips (UX.md §7).
// The filtered view has its own address: #/bottles?type=Red&by=Eric&flag=1&q=chenin
const FTYPES = ['Red', 'White', 'Orange', 'Sparkling', 'Fortified'];
const FILTER_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>';
const X_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
function activeFilters() {
  return [filt.type && ['type', filt.type], filt.by && ['by', 'Bought by ' + filt.by], filt.flag && ['flag', 'Check first']].filter(Boolean);
}
function filtUrl() {
  const p = new URLSearchParams(); if (filt.type) p.set('type', filt.type); if (filt.by) p.set('by', filt.by); if (filt.flag) p.set('flag', '1'); if (filt.q) p.set('q', filt.q);
  const h = '#/bottles' + (p.toString() ? '?' + p : ''); if (location.hash !== h) history.replaceState(null, '', h);
}
function viewBottles(params) {
  tab('bottles');
  if (params && [...params.keys()].length) filt = { q: params.get('q') || '', type: FTYPES.includes(params.get('type')) ? params.get('type') : '', by: BUYERS.slice(0, 2).includes(params.get('by')) ? params.get('by') : '', flag: params.get('flag') === '1' };
  const draw = () => {
    const ws = filtered(); listIds = ws.map((w) => w.id);
    head('San Antonio · Rack 1', 'Bottles', `${ws.length} wine${ws.length === 1 ? '' : 's'} · ${ws.reduce((n, w) => n + bottlesOf(w.id).length, 0)} bottles`);
    $('#list').innerHTML = ws.length ? ws.map(cardHtml).join('') : `<p class="empty">No bottles match.${activeFilters().length ? ' <button type="button" class="linkbtn" id="clr0">Clear filters</button>' : ''}</p>`;
    if ($('#clr0')) $('#clr0').onclick = () => { filt = { ...filt, type: '', by: '', flag: false }; filtUrl(); viewBottles(); };
  };
  const act = activeFilters();
  main.innerHTML = `<div class="findbar"><label class="sr" for="q">Find a bottle</label><span class="findbox"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="q" class="search" type="search" placeholder="Find a bottle" value="${esc(filt.q)}"></span>
      <button type="button" class="filterbtn${act.length ? ' on' : ''}" id="fb" aria-label="Filter${act.length ? `, ${act.length} on` : ''}">${FILTER_ICON}<span>Filter</span>${act.length ? `<b>${act.length}</b>` : ''}</button></div>
    ${act.length ? `<div class="fchips">${act.map(([k, t]) => `<button type="button" class="fchip" data-x="${k}" aria-label="Remove filter ${esc(t)}">${esc(t)}${X_ICON}</button>`).join('')}<button type="button" class="linkbtn" data-x="all">Clear</button></div>` : ''}
    <div id="list"></div>`;
  $('#q').oninput = (e) => { filt.q = e.target.value; filtUrl(); draw(); };
  $('#fb').onclick = filterSheet;
  main.querySelectorAll('[data-x]').forEach((b) => b.onclick = () => {
    const k = b.dataset.x; if (k === 'all') filt = { ...filt, type: '', by: '', flag: false }; else filt[k] = k === 'flag' ? false : '';
    filtUrl(); viewBottles();
  });
  draw();
}
function filterSheet() {
  const F = { type: filt.type, by: filt.by, flag: filt.flag };
  const count = () => { const keep = filt; filt = { ...filt, ...F }; const n = filtered().length; filt = keep; return n; };
  const opt = (k, v, t) => `<button type="button" class="opt" data-k="${k}" data-v="${esc(v)}" aria-pressed="${k === 'flag' ? F.flag : F[k] === v}"><i></i>${esc(t)}</button>`;
  const body = () => `<h2>Filter</h2>
    <p class="cap" style="margin-top:14px">Type</p>${FTYPES.map((t) => opt('type', t, t)).join('')}
    <p class="cap" style="margin-top:14px">Bought by</p>${BUYERS.slice(0, 2).map((b) => opt('by', b, b)).join('')}
    <p class="cap" style="margin-top:14px">Condition</p>${opt('flag', '1', 'Check first (stored poorly or unsure)')}
    <div class="btns"><button type="button" class="btn" id="fx">Clear</button><button type="button" class="btn primary" id="fok">Show ${count()} wine${count() === 1 ? '' : 's'}</button></div>`;
  const bind = (d) => {
    d.querySelectorAll('.opt').forEach((o) => o.onclick = () => {
      const k = o.dataset.k; if (k === 'flag') F.flag = !F.flag; else F[k] = F[k] === o.dataset.v ? '' : o.dataset.v;
      d.querySelector('form').innerHTML = body(); bind(d);
    });
    d.querySelector('#fx').onclick = () => { F.type = ''; F.by = ''; F.flag = false; d.querySelector('form').innerHTML = body(); bind(d); };
    d.querySelector('#fok').onclick = () => { filt = { ...filt, ...F }; dlg.close(); filtUrl(); viewBottles(); };
  };
  sheet(body(), bind);
}

// ---------- A wine ----------
async function viewWine(id) {
  tab('bottles');
  if (!listIds.includes(id)) listIds = filtered().map((w) => w.id);
  const w0 = wine(id); head(w0 ? where(bottlesOf(id)) : 'Wine', w0 ? label(w0) : '', '', '#/bottles');
  let d; try { d = await api('wine/' + id); } catch (e) { main.innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  const w = d.wine, live = d.bottles.filter((b) => !b.pulled_at), gone = d.bottles.filter((b) => b.pulled_at);
  const i = listIds.indexOf(id), prev = i > 0 ? listIds[i - 1] : null, next = i >= 0 && i < listIds.length - 1 ? listIds[i + 1] : null;
  head(live.length ? where(live) : 'Not in the cave', label(w), [w.producer, w.region, w.type].filter(Boolean).join(' · '), '#/bottles');
  main.innerHTML = `
    <button type="button" class="photo" id="ph" aria-label="${w.photo ? 'Change the label photo' : 'Add a label photo'}">${w.photo ? `<img src="api/photo/${esc(w.photo)}" alt="Label of ${esc(label(w))}">` : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3l2-3h6l2 3h3v13H4z"/><circle cx="12" cy="13" r="4"/></svg>Add a label photo`}</button>
    ${i >= 0 ? `<div class="pager"><button type="button" id="pv" aria-label="Previous wine" ${prev ? '' : 'disabled'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><span>${i + 1} of ${listIds.length} · swipe</span><button type="button" id="nx" aria-label="Next wine" ${next ? '' : 'disabled'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>` : ''}
    ${w.flag ? `<div class="flagbox">${esc(w.flag)}</div>` : ''}
    <div class="sec"><h2 class="cap">In the cave · ${live.length}</h2>
      ${live.length ? live.map((b) => `<div class="bottle"><div class="r1"><span>${pos(b)}</span><span style="font-weight:500;color:var(--muted)">Added ${when(b.added_at)}</span></div>
        <button type="button" class="tagbtn" data-b="${b.id}" aria-label="Bought by ${esc(b.bought_by || 'not set')}. Change">${TAG}<span>Bought by ${esc(b.bought_by || 'not set')}</span></button></div>`).join('') : '<p class="empty">All bottles of this wine are out of the cave.</p>'}
      ${gone.length ? `<p style="font-size:14px;color:var(--muted);margin:4px 0 0">Pulled: ${gone.map((b) => `${esc(b.pull_reason)} ${when(b.pulled_at)}${b.pulled_by ? ' · ' + esc(b.pulled_by) : ''}`).join('; ')}</p>` : ''}
    </div>
    <div class="sec"><h2 class="cap">About</h2>
      ${w.about ? `<p style="margin:0;font-size:15px">${esc(w.about)}</p>` : '<p class="empty" style="padding:0">No producer notes yet.</p>'}
      <button type="button" class="linkbtn" id="ed">Edit wine details</button></div>
    <div class="sec"><h2 class="cap">Tastings · ${d.tastings.length}</h2>
      ${d.tastings.length ? d.tastings.map(tastingHtml).join('') : '<p class="empty" style="padding:0">Not tasted yet.</p>'}</div>
    <div class="sec"><h2 class="cap">Notes · ${d.notes.length}</h2>
      ${d.notes.map((n) => `<div class="note">${esc(n.text)}<small>${esc(n.by)} · ${when(n.at)} · <button type="button" class="linkbtn" style="min-height:0" data-n="${n.id}">Delete</button></small></div>`).join('')}
      <label class="fld" style="margin-top:4px"><span class="lbl">Add a note</span><textarea id="nt" class="inp" rows="3" placeholder="Who gave it, when to open it, what to pair…"></textarea></label>
      <button type="button" class="btn" id="sn">Save note</button></div>
    <div class="actions">${live.length ? '<button type="button" class="btn primary" id="pl">Pull bottle</button>' : ''}<a class="btn" href="#/taste/${w.id}">Taste</a></div>`;
  $('#ph').onclick = () => pickPhoto(w.id);
  if ($('#pv')) { $('#pv').onclick = () => prev && (location.hash = '#/w/' + prev); $('#nx').onclick = () => next && (location.hash = '#/w/' + next); }
  let x0 = null; main.ontouchstart = (e) => (x0 = e.touches[0].clientX);
  main.ontouchend = (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 70) { const t = dx < 0 ? next : prev; if (t) location.hash = '#/w/' + t; } };
  main.querySelectorAll('.tagbtn').forEach((el) => el.onclick = () => buyerSheet(Number(el.dataset.b), id));
  main.querySelectorAll('[data-n]').forEach((el) => el.onclick = async () => { await api('note/' + el.dataset.n, { method: 'DELETE' }); viewWine(id); });
  main.querySelectorAll('[data-t]').forEach((el) => el.onclick = async () => { if (confirmDel(el)) { await api('tasting/' + el.dataset.t, { method: 'DELETE' }); await refresh(); viewWine(id); } });
  $('#sn').onclick = async () => { const text = $('#nt').value.trim(); if (!text) return toast('Write the note first.');
    try { await api(`wine/${id}/notes`, { method: 'POST', body: { text } }); await refresh(); viewWine(id); toast('Note saved'); } catch (e) { toast(e.message); } };
  $('#ed').onclick = () => editSheet(w);
  if ($('#pl')) $('#pl').onclick = () => live.length === 1 ? pullSheet(live[0]) : whichSheet(live);
}
const confirmDel = (el) => { if (el.dataset.sure) return true; el.dataset.sure = 1; el.textContent = 'Tap again to delete'; return false; };
function tastingHtml(t) {
  const lv = Object.keys(LEVELS).filter((k) => t[k.toLowerCase()]);
  return `<div class="tasting"><div class="row1">${t.score ? `<span class="score">${t.score}</span>` : ''}<span style="font-weight:700">${esc(t.drink || '')}</span></div>
    ${t.aromas.length ? `<p style="margin:6px 0 0;font-size:15px">${esc(t.aromas.join(', '))}</p>` : ''}
    ${lv.map((k) => `<div class="bar"><span>${k}</span><i><b style="width:${t[k.toLowerCase()] * 20}%"></b></i></div>`).join('')}
    ${t.impression ? `<p style="margin:8px 0 0;font-size:15px;white-space:pre-wrap">${esc(t.impression)}</p>` : ''}
    <small>${esc((t.tasters.length ? t.tasters : [t.by]).join(', '))} · ${when(t.at)}${t.place ? ' · ' + esc(t.place) : ''} · <button type="button" class="linkbtn" style="min-height:0" data-t="${t.id}">Delete</button></small></div>`;
}
function buyerSheet(bid, wid) {
  const b = S.bottles.find((x) => x.id === bid);
  sheet(`<p class="cap">${pos(b)}</p><h2>Bought by</h2>${['', ...BUYERS].map((v) => `<button type="button" class="opt" data-v="${v}" aria-pressed="${(b?.bought_by || '') === v}"><i></i>${v || 'Not set'}</button>`).join('')}`, (d) => {
    d.querySelectorAll('.opt').forEach((o) => o.onclick = async () => { dlg.close();
      try { keep(await api('bottle/' + bid, { method: 'PATCH', body: { bought_by: o.dataset.v } })); viewWine(wid); toast('Saved'); } catch (e) { toast(e.message); } });
  });
}
function whichSheet(live) {
  sheet(`<h2>Which bottle?</h2>${live.map((b) => `<button type="button" class="opt" data-b="${b.id}"><i></i>${pos(b)}${b.bought_by ? ' · ' + esc(b.bought_by) : ''}</button>`).join('')}`, (d) => {
    d.querySelectorAll('.opt').forEach((o) => o.onclick = () => { dlg.close(); pullSheet(live.find((b) => b.id === Number(o.dataset.b))); });
  });
}
function pullSheet(b) {
  const w = wine(b.wine_id); let reason = REASONS[0], taste = true;
  sheet(`<p class="cap">${pos(b)}</p><h2>Pull ${esc(label(w))}</h2>
    <p class="lbl" style="font-weight:700;margin:12px 0 0">Why is it leaving?</p>
    ${REASONS.map((r, i) => `<button type="button" class="opt" data-r="${esc(r)}" aria-pressed="${i === 0}"><i></i>${r}</button>`).join('')}
    <button type="button" class="opt" id="tg" aria-pressed="true" style="margin-top:14px"><i></i>Log a tasting after</button>
    <div class="btns"><button type="button" class="btn primary" id="go">Pull bottle</button></div>`, (d) => {
    d.querySelectorAll('[data-r]').forEach((o) => o.onclick = () => { reason = o.dataset.r; d.querySelectorAll('[data-r]').forEach((x) => x.setAttribute('aria-pressed', x === o)); });
    d.querySelector('#tg').onclick = (e) => { taste = !taste; e.currentTarget.setAttribute('aria-pressed', taste); };
    d.querySelector('#go').onclick = async () => {
      try { keep(await api(`bottle/${b.id}/pull`, { method: 'POST', body: { reason } })); dlg.close(); sel = null;
        toast(b.row === null ? 'Pulled' : `Pulled from row ${b.row}, slot ${b.slot}`, async () => { keep(await api(`bottle/${b.id}/undo`, { method: 'POST' })); route(); });
        if (taste && reason !== 'Broken or spoiled' && reason !== 'Gift') location.hash = '#/taste/' + w.id; else route();
      } catch (e) { toast(e.message); }
    };
  });
}
function editSheet(w) {
  sheet(`<h2>Edit wine</h2>
    ${[['name', 'Wine'], ['producer', 'Producer'], ['vintage', 'Vintage'], ['region', 'Region']].map(([k, l]) => `<div class="fld"><label for="e-${k}">${l}</label><input id="e-${k}" class="inp" value="${esc(w[k])}"></div>`).join('')}
    <div class="fld"><label for="e-type">Type</label><select id="e-type" class="inp">${TYPES.map((t) => `<option ${t === w.type ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <div class="fld"><label for="e-about">About (producer, grapes, story)</label><textarea id="e-about" class="inp">${esc(w.about)}</textarea></div>
    <div class="fld"><label for="e-flag">Warning (shows in black, e.g. check before pouring)</label><textarea id="e-flag" class="inp" style="min-height:60px">${esc(w.flag)}</textarea></div>
    <p class="err" id="e-err" hidden></p>
    <div class="btns"><button type="button" class="btn" value="cancel" id="e-x">Cancel</button><button type="button" class="btn primary" id="e-ok">Save</button></div>`, (d) => {
    d.querySelector('#e-x').onclick = () => dlg.close();
    d.querySelector('#e-ok').onclick = async () => {
      const body = {}; for (const k of ['name', 'producer', 'vintage', 'region', 'type', 'about', 'flag']) body[k] = d.querySelector('#e-' + k).value;
      try { await api('wine/' + w.id, { method: 'PATCH', body }); await refresh(); dlg.close(); viewWine(w.id); toast('Saved'); }
      catch (e) { const er = d.querySelector('#e-err'); er.textContent = e.message; er.hidden = false; }
    };
  });
}

// Label photo: shrink on the phone to a 1400 px JPEG, then upload.
let photoFor = null;
function pickPhoto(id) { photoFor = id; $('#file').value = ''; $('#file').click(); }
$('#file').onchange = async (e) => {
  const f = e.target.files[0]; if (!f || !photoFor) return;
  toast('Uploading the photo…');
  try {
    const img = await createImageBitmap(f), k = Math.min(1, 1400 / Math.max(img.width, img.height));
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
    await api(`wine/${photoFor}/photo`, { method: 'PUT', body: blob, headers: { 'content-type': 'image/jpeg' } });
    await refresh(); toast('Photo saved'); if (location.hash === '#/w/' + photoFor) viewWine(photoFor); else location.hash = '#/w/' + photoFor;
  } catch (er) { toast(er.message || 'That photo could not be read. Try another.'); }
};

// ---------- Taste ----------
function viewTaste(id) {
  tab('tasted');
  const w = wine(id); if (!w) { main.innerHTML = '<p class="empty">That wine is not here. Start from Tasted → New tasting.</p>'; return; }
  const inCave = bottlesOf(id).length > 0;
  head(inCave ? where(bottlesOf(id)) : 'Outside the cave', label(w), 'Quick tasting · ' + when(Date.now()), '#/w/' + id);
  const T = { tasters: [S.me].filter(Boolean), look: '', aromas: [], score: 90, drink: '', lv: {}, place: inCave ? 'San Antonio cave' : '' };
  const chip = (on, attrs, txt) => `<button type="button" class="chip" ${attrs} aria-pressed="${on}">${esc(txt)}</button>`;
  const draw = () => {
    main.innerHTML = `
      <div class="sec" style="border:0;margin-top:0;padding-top:0"><label class="cap" for="pl">Where</label><input id="pl" class="inp" value="${esc(T.place)}" placeholder="AOC, San Miguel, a dinner…" autocomplete="off">
        <div class="chips">${PLACES.map((n) => chip(T.place === n, `data-pc="${esc(n)}"`, n)).join('')}</div></div>
      <div class="sec"><h2 class="cap">Tasted by</h2><div class="chips">${['Eric', 'Diane', 'Melanie', 'Guest'].map((n) => chip(T.tasters.includes(n), `data-tt="${n}"`, n)).join('')}</div></div>
      <div class="sec"><h2 class="cap">Look</h2><div class="seg">${['Pale', 'Medium', 'Deep'].map((n) => chip(T.look === n, `data-lk="${n}"`, n)).join('')}</div></div>
      <div class="sec"><h2 class="cap">Aromas · tap all you find</h2>${AROMAS.map(([g, xs]) => `<p style="margin:6px 0 0;font-weight:700;font-size:14px">${g}</p><div class="chips" style="margin:6px 0 0">${xs.map((a) => chip(T.aromas.includes(a), `data-ar="${a}"`, a)).join('')}</div>`).join('')}</div>
      <div class="sec"><h2 class="cap">Structure</h2>${Object.keys(LEVELS).map((k) => `<div class="srow"><span style="font-weight:700">${k}</span><span>${T.lv[k] ? LEVELS[k][T.lv[k] - 1] : '—'}</span></div>
        <div class="scale">${[1, 2, 3, 4, 5].map((v) => `<button type="button" data-lv="${k}" data-v="${v}" class="${T.lv[k] >= v ? 'on' : ''}" aria-label="${k} ${LEVELS[k][v - 1]}"></button>`).join('')}</div>`).join('')}</div>
      <div class="sec"><h2 class="cap">Overall</h2><div style="display:flex;align-items:flex-end;gap:14px"><span class="big">${T.score}</span><span style="padding-bottom:4px;font-weight:700">${word(T.score)}</span></div>
        <div class="stepper"><button type="button" id="dn" aria-label="Lower score">−</button><output>${T.score} / 100</output><button type="button" id="up" aria-label="Raise score">+</button></div>
        <p style="margin:6px 0 0;font-weight:700;font-size:14px">Drink window</p><div class="seg">${['Drink now', 'Hold', 'Past it'].map((n) => chip(T.drink === n, `data-dw="${n}"`, n)).join('')}</div></div>
      <div class="sec"><label class="cap" for="imp">Impression</label><textarea id="imp" class="inp" rows="4" placeholder="One or two lines in your own words.">${esc(T.imp || '')}</textarea></div>
      <div class="actions"><button type="button" class="btn primary" id="sv">Save tasting</button></div>`;
    const tog = (arr, v) => (arr.includes(v) ? arr.splice(arr.indexOf(v), 1) : arr.push(v));
    const keepImp = () => { T.imp = $('#imp').value; T.place = $('#pl').value.trim(); };
    main.querySelectorAll('[data-pc]').forEach((b) => b.onclick = () => { keepImp(); T.place = T.place === b.dataset.pc ? '' : b.dataset.pc; const y = scrollY; draw(); scrollTo(0, y); });
    main.querySelectorAll('[data-tt]').forEach((b) => b.onclick = () => { keepImp(); tog(T.tasters, b.dataset.tt); draw(); });
    main.querySelectorAll('[data-lk]').forEach((b) => b.onclick = () => { keepImp(); T.look = T.look === b.dataset.lk ? '' : b.dataset.lk; draw(); });
    main.querySelectorAll('[data-ar]').forEach((b) => b.onclick = () => { keepImp(); tog(T.aromas, b.dataset.ar); b.setAttribute('aria-pressed', T.aromas.includes(b.dataset.ar)); });
    main.querySelectorAll('[data-lv]').forEach((b) => b.onclick = () => { keepImp(); T.lv[b.dataset.lv] = Number(b.dataset.v); const y = scrollY; draw(); scrollTo(0, y); });
    main.querySelectorAll('[data-dw]').forEach((b) => b.onclick = () => { keepImp(); T.drink = T.drink === b.dataset.dw ? '' : b.dataset.dw; const y = scrollY; draw(); scrollTo(0, y); });
    $('#up').onclick = () => { keepImp(); T.score = Math.min(100, T.score + 1); const y = scrollY; draw(); scrollTo(0, y); };
    $('#dn').onclick = () => { keepImp(); T.score = Math.max(50, T.score - 1); const y = scrollY; draw(); scrollTo(0, y); };
    $('#sv').onclick = async () => {
      keepImp();
      const body = { tasters: T.tasters, look: T.look, aromas: T.aromas, score: T.score, drink: T.drink, impression: T.imp || '', place: T.place };
      for (const k of Object.keys(LEVELS)) body[k.toLowerCase()] = T.lv[k] || null;
      try { await api(`wine/${id}/tastings`, { method: 'POST', body }); await refresh(); toast('Tasting saved'); location.replace('#/w/' + id); } catch (e) { toast(e.message); }
    };
  };
  draw();
}
const word = (s) => (s >= 95 ? 'Exceptional' : s >= 90 ? 'Outstanding' : s >= 85 ? 'Very good' : s >= 80 ? 'Good' : s >= 70 ? 'Fair' : 'Poor');

// ---------- New tasting: pick any wine, or name one that never entered the cave ----------
function viewTasteNew() {
  tab('tasted');
  head('Quick tasting', 'New tasting', 'Any wine, in the cave or not', '#/tasted');
  const N = { q: '', name: '', producer: '', vintage: '', region: '', type: 'Red', err: '' };
  const draw = () => {
    const q = N.q.toLowerCase();
    const matches = q.length > 1 ? S.wines.filter((w) => `${w.name} ${w.producer} ${w.vintage}`.toLowerCase().includes(q)).slice(0, 8) : [];
    main.innerHTML = `
      <div class="sec" style="border:0;margin-top:0;padding-top:0"><div class="fld"><label for="qq">Tasted it before, or it's in the cave? Search it</label><input id="qq" class="inp" value="${esc(N.q)}" placeholder="Name or producer" autocomplete="off"></div>
        ${matches.length ? `<div class="results">${matches.map((w) => `<button type="button" data-w="${w.id}">${esc(label(w))}<small>${esc(w.producer)}${bottlesOf(w.id).length ? '' : ' · not in the cave'}</small></button>`).join('')}</div>` : ''}</div>
      <div class="sec"><h2 class="cap">Or a new wine</h2>
        ${[['name', 'Wine', 'Les Argiles'], ['producer', 'Producer', 'François Chidaine'], ['vintage', 'Vintage', '2023 or NV'], ['region', 'Region', 'Loire']].map(([k, l, ph]) => `<div class="fld"><label for="n-${k}">${l}${k === 'name' ? ' *' : ''}</label><input id="n-${k}" class="inp" data-f="${k}" value="${esc(N[k])}" placeholder="${ph}"></div>`).join('')}
        <div class="fld"><label for="n-type">Type</label><select id="n-type" class="inp">${TYPES.map((t) => `<option ${t === N.type ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <p style="margin:4px 0 0;font-size:14px;color:var(--muted)">It won't show on the rack or in Bottles, only in Tasted.</p></div>
      ${N.err ? `<p class="err">${esc(N.err)}</p>` : ''}
      <div class="actions"><button type="button" class="btn primary" id="go">Start tasting</button></div>`;
    const save = () => { main.querySelectorAll('[data-f]').forEach((i) => (N[i.dataset.f] = i.value)); N.type = $('#n-type').value; };
    $('#qq').oninput = (e) => { save(); N.q = e.target.value; const p = e.target.selectionStart; draw(); const n = $('#qq'); n.focus(); n.setSelectionRange(p, p); };
    main.querySelectorAll('[data-w]').forEach((b) => b.onclick = () => location.replace('#/taste/' + b.dataset.w));
    $('#go').onclick = async () => {
      save(); N.err = '';
      if (!N.name.trim()) { N.err = 'Give the wine a name, or search for one above.'; draw(); return; }
      try { const d = await api('wines', { method: 'POST', body: { name: N.name, producer: N.producer, vintage: N.vintage, region: N.region, type: N.type, ours: /b[uú]hos/i.test(N.producer) } });
        await refresh(); location.replace('#/taste/' + d.id); }
      catch (e) { N.err = e.message; draw(); }
    };
  };
  draw();
}

// ---------- Tasted ----------
// Tasted has two lists: every tasting, and the bottles pulled from the cave (with or without notes) so they can be revisited.
async function viewTasted(params) {
  tab('tasted');
  const v = params && params.get('v') === 'pulled' ? 'pulled' : 'tastings';
  head('San Antonio · Rack 1', 'Tasted', '');
  let d, pl; try { [d, pl] = await Promise.all([api('tastings'), api('pulled')]); } catch (e) { main.innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  const waiting = pl.pulled.filter((b) => !b.tastings).length;
  const seg = `<div class="seg2" role="tablist">
      <a role="tab" href="#/tasted" aria-selected="${v === 'tastings'}">Tastings</a>
      <a role="tab" href="#/tasted?v=pulled" aria-selected="${v === 'pulled'}">Pulled${waiting ? ` <b aria-label="${waiting} without notes">${waiting}</b>` : ''}</a></div>`;
  if (v === 'pulled') return drawPulled(seg, pl.pulled);
  const latest = new Map(); for (const t of d.tastings) if (!latest.has(t.wine_id)) latest.set(t.wine_id, t);
  const ranked = [...latest.values()].filter((t) => t.score).sort((a, b) => b.score - a.score);
  $('#sub').textContent = `${d.tastings.length} tasting${d.tastings.length === 1 ? '' : 's'} · ${latest.size} wine${latest.size === 1 ? '' : 's'}`;
  const newBtn = '<a class="btn primary" href="#/taste/new" style="width:100%;margin:6px 0 4px">New tasting</a><p style="margin:0 0 6px;font-size:14px;color:var(--muted)">Any wine, in the cave or not: a bottle at AOC, a dinner in San Miguel…</p>';
  if (!d.tastings.length) { main.innerHTML = seg + newBtn + '<p class="empty">No tastings yet.</p>'; return; }
  main.innerHTML = seg + newBtn + `<div class="sec"><h2 class="cap">Ranking · latest score</h2>
    ${ranked.map((t, i) => `<a class="card" href="#/w/${t.wine_id}"><span class="score" style="width:34px;font-size:20px;color:var(--muted)">${i + 1}</span><div class="body"><h3>${esc(t.name)} ${esc(t.vintage)}</h3><p>${esc(t.producer)}${t.drink ? ' · ' + esc(t.drink) : ''}</p></div><span class="score">${t.score}</span></a>`).join('')}</div>
    <div class="sec"><h2 class="cap">Every tasting</h2>
    ${d.tastings.map((t) => `<a class="card" href="#/w/${t.wine_id}"><span class="dot t-${t.type}"></span><div class="body"><h3>${esc(t.name)} ${esc(t.vintage)}</h3><p>${when(t.at)} · ${esc(t.by)}${t.place ? ' · ' + esc(t.place) : ''}${t.aromas.length ? ' · ' + esc(t.aromas.slice(0, 4).join(', ')) : ''}</p>${t.impression ? `<p style="color:var(--ink)">${esc(t.impression)}</p>` : ''}</div>${t.score ? `<span class="score">${t.score}</span>` : ''}</a>`).join('')}</div>`;
}
function drawPulled(seg, list) {
  const waiting = list.filter((b) => !b.tastings);
  $('#sub').textContent = `${list.length} pulled · ${waiting.length} without notes`;
  const item = (b) => `<button type="button" class="card pcard" data-p="${b.id}"><span class="dot t-${b.type}"></span><div class="body"><h3>${esc(b.name)} ${esc(b.vintage)}</h3>
      <p>${when(b.pulled_at)} · ${esc(b.pull_reason)}${b.pulled_by ? ' · ' + esc(b.pulled_by) : ''}</p>
      <p class="meta">${b.tastings ? `<span class="ok">Tasted${b.score ? ' · ' + b.score : ''}</span>` : '<span class="todo">No notes yet</span>'}</p></div></button>`;
  main.innerHTML = seg + (list.length ? `
    ${waiting.length ? `<div class="sec" style="border:0;margin-top:0;padding-top:0"><h2 class="cap">Waiting for notes · ${waiting.length}</h2>${waiting.map(item).join('')}</div>` : ''}
    ${list.length > waiting.length ? `<div class="sec"><h2 class="cap">Tasted</h2>${list.filter((b) => b.tastings).map(item).join('')}</div>` : ''}`
    : '<p class="empty">Nothing pulled yet. Bottles you pull from the cave show up here so you can come back and taste or note them.</p>');
  main.querySelectorAll('[data-p]').forEach((el) => el.onclick = () => pulledSheet(list.find((b) => b.id === Number(el.dataset.p))));
}
function pulledSheet(b) {
  sheet(`<p class="cap">Pulled ${when(b.pulled_at)} · ${esc(b.pull_reason)}</p><h2>${esc(b.name)} ${esc(b.vintage)}</h2><p style="color:var(--muted);margin:0">${esc(b.producer)}${b.row !== null ? ` · was in row ${b.row}, slot ${b.slot}` : ''}</p>
    <div class="btns" style="flex-direction:column;align-items:stretch">
      <a class="btn primary" href="#/taste/${b.wine_id}">${b.tastings ? 'Taste it again' : 'Add tasting notes'}</a>
      <a class="btn" href="#/w/${b.wine_id}">Open the wine</a>
      <button type="button" class="btn" id="back">Put it back in the cave</button>
      <button type="button" class="linkbtn" id="hide" style="align-self:center;margin-top:6px">Remove from this list</button>
    </div>`, (d) => {
    d.querySelectorAll('a').forEach((a) => a.onclick = () => dlg.close());
    d.querySelector('#back').onclick = async () => {
      try { keep(await api(`bottle/${b.id}/undo`, { method: 'POST' })); dlg.close(); const nb = S.bottles.find((x) => x.id === b.id);
        toast(nb && nb.row !== null ? `Back in row ${nb.row}, slot ${nb.slot}` : 'Back in the cave, off the rack (its slot was taken)'); route(); } catch (e) { toast(e.message); }
    };
    d.querySelector('#hide').onclick = async () => {
      try { await api(`bottle/${b.id}/hide`, { method: 'POST' }); dlg.close(); route();
        toast('Removed from the Pulled list', async () => { await api(`bottle/${b.id}/unhide`, { method: 'POST' }); route(); }); } catch (e) { toast(e.message); }
    };
  });
}

// ---------- Add ----------
function viewAdd(params) {
  tab('add');
  head('San Antonio · Rack 1', 'Add bottles', '', '#/');
  const A = { wine: null, q: '', name: '', producer: '', vintage: '', region: '', type: 'Red', by: 'Eric', qty: 1, chosen: [], note: '', err: '', off: false, place: 'Floor' };
  if (S.me === 'Diane') A.by = 'Diane';
  if (params.get('row')) A.chosen = [params.get('row') + '-' + params.get('slot')];
  const nextOpen = () => { for (const r of [1, 2, 3, 4, 5, 6, 7, 8, 0]) for (let s = 1; s <= 9; s++) { const k = r + '-' + s; if (r === 0 && s === 1) continue; /* row 0's far-left spot may not fit a bottle */ if (!S.bottles.some((b) => b.row === r && b.slot === s) && !A.chosen.includes(k)) return k; } return null; };
  const fill = () => { while (A.chosen.length < A.qty) { const k = nextOpen(); if (!k) break; A.chosen.push(k); } A.chosen = A.chosen.slice(0, A.qty); };
  fill();
  const draw = () => {
    const matches = A.q.length > 1 ? S.wines.filter((w) => `${w.name} ${w.producer} ${w.vintage}`.toLowerCase().includes(A.q.toLowerCase())).slice(0, 8) : [];
    main.innerHTML = `
      <div class="sec" style="border:0;margin-top:0;padding-top:0"><h2 class="cap">1 · Which wine</h2>
        ${A.wine ? `<div class="card" style="border:1px solid var(--ink);padding:12px"><span class="dot t-${A.wine.type}"></span><div class="body"><h3>${esc(label(A.wine))}</h3><p>${esc(A.wine.producer)}</p></div></div><button type="button" class="linkbtn" id="clr">Pick a different wine</button>`
        : `<div class="fld"><label for="qq">Already in the cave? Search it</label><input id="qq" class="inp" value="${esc(A.q)}" placeholder="Name or producer" autocomplete="off"></div>
           ${matches.length ? `<div class="results">${matches.map((w) => `<button type="button" data-w="${w.id}">${esc(label(w))}<small>${esc(w.producer)}</small></button>`).join('')}</div>` : ''}
           <p class="cap" style="margin-top:16px">Or a new wine</p>
           ${[['name', 'Wine', 'Les Argiles'], ['producer', 'Producer', 'François Chidaine'], ['vintage', 'Vintage', '2023 or NV'], ['region', 'Region', 'Loire']].map(([k, l, ph]) => `<div class="fld"><label for="a-${k}">${l}${k === 'name' ? ' *' : ''}</label><input id="a-${k}" class="inp" data-f="${k}" value="${esc(A[k])}" placeholder="${ph}"></div>`).join('')}
           <div class="fld"><label for="a-type">Type</label><select id="a-type" class="inp">${TYPES.map((t) => `<option ${t === A.type ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`}
      </div>
      <div class="sec"><h2 class="cap">2 · Bought by</h2><div class="seg">${BUYERS.map((b) => `<button type="button" class="chip" data-by="${b}" aria-pressed="${A.by === b}">${b}</button>`).join('')}</div>
        <p class="lbl" style="margin:10px 0 0;font-weight:700;font-size:14px">How many bottles</p>
        <div class="stepper"><button type="button" id="qm" aria-label="One fewer">−</button><output>${A.qty}</output><button type="button" id="qp" aria-label="One more">+</button></div></div>
      <div class="sec"><h2 class="cap">3 · Where they go</h2>
        <div class="seg" style="margin-bottom:10px">${[['', 'On the rack'], ['1', 'Off the rack']].map(([v, t]) => `<button type="button" class="chip" data-off="${v}" aria-pressed="${A.off === !!v}">${t}</button>`).join('')}</div>
        ${A.off ? `<div class="fld"><label for="a-place">Where are they?</label><input id="a-place" class="inp" value="${esc(A.place)}" placeholder="Floor, a case, the closet…"></div>`
        : `<p style="margin:0;font-size:14px;color:var(--muted)">Picked: ${A.chosen.map((k) => { const [r, s] = k.split('-'); return `row ${r} slot ${s}`; }).join(', ') || 'none'}. Tap open slots to change.</p>
        ${rackHtml({ pick: true, chosen: A.chosen })}`}</div>
      <div class="sec"><label class="cap" for="a-note">Note (optional)</label><textarea id="a-note" class="inp" rows="2" placeholder="Gift from…, open after…, pair with…">${esc(A.note)}</textarea></div>
      ${A.err ? `<p class="err">${esc(A.err)}</p>` : ''}
      <div class="actions"><button type="button" class="btn primary" id="go">Add ${A.off ? A.qty : A.chosen.length || ''} to the cave</button></div>`;
    const save = () => { main.querySelectorAll('[data-f]').forEach((i) => (A[i.dataset.f] = i.value)); if ($('#a-type')) A.type = $('#a-type').value; A.note = $('#a-note').value; if ($('#a-place')) A.place = $('#a-place').value; };
    main.querySelectorAll('[data-off]').forEach((b) => b.onclick = () => { save(); A.off = !!b.dataset.off; fill(); draw(); });
    if ($('#qq')) $('#qq').oninput = (e) => { save(); A.q = e.target.value; const p = e.target.selectionStart; draw(); const n = $('#qq'); n.focus(); n.setSelectionRange(p, p); };
    main.querySelectorAll('[data-w]').forEach((b) => b.onclick = () => { save(); A.wine = wine(Number(b.dataset.w)); draw(); });
    if ($('#clr')) $('#clr').onclick = () => { A.wine = null; draw(); };
    main.querySelectorAll('[data-by]').forEach((b) => b.onclick = () => { save(); A.by = b.dataset.by; draw(); });
    $('#qm').onclick = () => { save(); A.qty = Math.max(1, A.qty - 1); fill(); draw(); };
    $('#qp').onclick = () => { save(); A.qty = Math.min(20, A.qty + 1); fill(); draw(); };
    main.querySelectorAll('.pick .slot.open, .pick .slot.chosen').forEach((el) => el.onclick = () => {
      save(); const k = el.dataset.k;
      if (A.chosen.includes(k)) { A.chosen = A.chosen.filter((x) => x !== k); A.qty = Math.max(1, A.chosen.length); }
      else if (A.chosen.length < A.qty) A.chosen.push(k); else { A.chosen.shift(); A.chosen.push(k); }
      const y = scrollY; draw(); scrollTo(0, y);
    });
    $('#go').onclick = async () => {
      save(); A.err = '';
      if (!A.wine && !A.name.trim()) A.err = 'Give the wine a name, or search for one already in the cave.';
      else if (!A.off && !A.chosen.length) A.err = 'Tap at least one open slot.';
      if (A.err) { draw(); return; }
      const body = A.off ? { bought_by: A.by, note: A.note, slots: [], off: A.qty, place: A.place.trim() || 'Off the rack' }
        : { bought_by: A.by, note: A.note, slots: A.chosen.map((k) => { const [row, slot] = k.split('-').map(Number); return { row, slot }; }) };
      if (A.wine) body.wine_id = A.wine.id; else body.wine = { name: A.name, producer: A.producer, vintage: A.vintage, region: A.region, type: A.type, ours: /b[uú]hos/i.test(A.producer) };
      try { const d = keep(await api('bottles', { method: 'POST', body })); const n = A.off ? A.qty : A.chosen.length; toast(`Added ${n} bottle${n === 1 ? '' : 's'}`); location.hash = '#/w/' + d.wine_id; }
      catch (e) { A.err = e.message; draw(); }
    };
  };
  draw();
}

// ---------- Router ----------
async function refresh() { const d = await api('cave'); S = { ...S, ...d }; S.me = d.me || S.me; }
async function route() {
  const [path, qs] = (location.hash.slice(1) || '/').split('?'), params = new URLSearchParams(qs || ''), p = path.split('/');
  dlg.open && dlg.close(); sel = null; scrollTo(0, 0);
  if (p[1] === 'w' && p[2]) return viewWine(Number(p[2]));
  if (p[1] === 'taste' && p[2] === 'new') return viewTasteNew();
  if (p[1] === 'taste' && p[2]) return viewTaste(Number(p[2]));
  if (p[1] === 'bottles') return viewBottles(params);
  if (p[1] === 'tasted') return viewTasted(params);
  if (p[1] === 'add') return viewAdd(params);
  return viewCave();
}
addEventListener('hashchange', route);
(async () => {
  try { await refresh(); route(); }
  catch (e) { main.innerHTML = `<p class="err">${esc(e.message)}</p><p class="empty">Cava opens from the Hub: apps.dosbuhos.com/cava/</p>`; }
})();
