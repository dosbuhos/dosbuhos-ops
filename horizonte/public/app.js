// Horizonte — local-first planner. Everything reads and writes the device's own copy (IndexedDB);
// changes queue in an outbox and sync to the Worker when signed in and online.

// ── helpers ───────────────────────────────────────────────────
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rid = (p) => p + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const store = { get(k, d) { try { const v = localStorage.getItem('hz.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('hz.' + k, JSON.stringify(v)); } catch {} } };

const I = {
  full: `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>`,
  unfull: `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>`,
  // Horizonte mark: the sun crossed by the horizon, one reflection bar beneath. Same geometry as the app icon.
  // Banded sun (v84): half sun with one band cut out; the small cut reads at header size.
  logo: (s = 22) => `<svg aria-hidden="true" width="${Math.round(s * 1.3)}" height="${s}" viewBox="5 14 54 33"><defs><linearGradient id="hzsun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB547"/><stop offset="1" stop-color="#FF6A3D"/></linearGradient><mask id="hzband"><rect width="64" height="64" fill="#fff"/><rect y="34" width="64" height="4.5" fill="#000"/><rect y="44" width="64" height="30" fill="#000"/></mask></defs><circle cx="32" cy="44" r="28" fill="url(#hzsun)" mask="url(#hzband)"/></svg>`,
  left: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 6l-6 6 6 6"/></svg>',
  right: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6"/></svg>',
  plus: (s = 22, w = 2) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}"><path d="M12 5v14M5 12h14"/></svg>`,
  minus: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14"/></svg>',
  search: `<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/></svg>`,
  play: `<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5v14l12-7z"/></svg>`,
  stopsq: `<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>`,
  chart: `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>`,
  filter: `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M7 12h10M10 17h4"/></svg>`,
  pin: (s = 12) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h6l-1 6 3 3v2H7v-2l3-3z"/><path d="M12 15v6"/></svg>`,
  star: (s = 14) => `<svg class="star" role="img" aria-label="Target" width="${s}" height="${s}" viewBox="0 0 24 24" fill="var(--accent)"><path d="M12 2l3 6.5 7 .9-5.1 4.9 1.3 7L12 17.8 5.8 21.3l1.3-7L2 9.4l7-.9z"/></svg>`,
  people: (s = 12) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M2.8 19c.5-3.3 3-5 6.2-5s5.7 1.7 6.2 5"/><circle cx="17" cy="9" r="2.6"/><path d="M16.2 14.2c2.8.2 4.6 1.8 5 4.8"/></svg>`,
  lock: (s = 12) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
  today: (w) => `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>`,
  plan: (w) => `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>`,
  boards: (w) => `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}"><rect x="4" y="4" width="6" height="16" rx="1.5"/><rect x="14" y="4" width="6" height="10" rx="1.5"/></svg>`,
  inbox: (w) => `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}"><path d="M4 13l3-8h10l3 8v6H4z"/><path d="M4 13h5l1 2h4l1-2h5"/></svg>`,
  clock: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  month: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="M8 14h2M12 14h2M16 14h2M8 17h2M12 17h2"/></svg>',
  side: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></svg>',
  chev: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6"/></svg>',
  grid: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg>',
  close: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  more: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
  down: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg>',
  check: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
};

// ── dates and periods ─────────────────────────────────────────
const pad = (n) => String(n).padStart(2, '0');
const dkey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseD = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (k, n) => { const d = parseD(k); d.setDate(d.getDate() + n); return dkey(d); };
const todayK = () => dkey(new Date());
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DOWL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function isoWeek(k) {
  const d = parseD(k); const day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day + 3);
  const y = d.getFullYear(); const jan4 = new Date(y, 0, 4, 12);
  const w = 1 + Math.round(((d - jan4) / 864e5 - 3 + ((jan4.getDay() + 6) % 7)) / 7);
  return `${y}-W${pad(w)}`;
}
function weekStart(wk) { // Monday of ISO week
  const [y, w] = wk.split('-W').map(Number); const jan4 = new Date(y, 0, 4, 12);
  const mon = new Date(jan4); mon.setDate(jan4.getDate() - ((jan4.getDay() + 6) % 7) + (w - 1) * 7); return dkey(mon);
}
const kindOf = (k) => !k ? null : /^\d{4}-\d\d-\d\d$/.test(k) ? 'day' : /W/.test(k) ? 'week' : /Q/.test(k) ? 'quarter' : /^\d{4}-\d\d$/.test(k) ? 'month' : 'year';
function periodOf(kind, dk) {
  const d = parseD(dk);
  if (kind === 'day') return dk;
  if (kind === 'week') return isoWeek(dk);
  if (kind === 'month') return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  if (kind === 'quarter') return `${d.getFullYear()}-Q${Math.floor(d.getMonth() / 3) + 1}`;
  return String(d.getFullYear());
}
function periodRange(k) { // [first day, last day]
  const kind = kindOf(k);
  if (kind === 'day') return [k, k];
  if (kind === 'week') { const s = weekStart(k); return [s, addDays(s, 6)]; }
  if (kind === 'month') { const [y, m] = k.split('-').map(Number); return [`${y}-${pad(m)}-01`, dkey(new Date(y, m, 0, 12))]; }
  if (kind === 'quarter') { const [y, q] = k.split('-Q').map(Number); return [`${y}-${pad(q * 3 - 2)}-01`, dkey(new Date(y, q * 3, 0, 12))]; }
  return [`${k}-01-01`, `${k}-12-31`];
}
function shiftPeriod(k, n) {
  const kind = kindOf(k), [s] = periodRange(k), d = parseD(s);
  if (kind === 'day') return addDays(k, n);
  if (kind === 'week') return isoWeek(addDays(s, 7 * n));
  if (kind === 'month') { d.setMonth(d.getMonth() + n); return periodOf('month', dkey(d)); }
  if (kind === 'quarter') { d.setMonth(d.getMonth() + 3 * n); return periodOf('quarter', dkey(d)); }
  return String(Number(k) + n);
}
const isPast = (k) => k && periodRange(k)[1] < todayK();
function dayShort(k) { const d = parseD(k); return `${DOW[d.getDay()]} ${d.getDate()}`; }
function relDay(k) { const t = todayK(); return k === t ? 'Today' : k === addDays(t, 1) ? 'Tomorrow' : k === addDays(t, -1) ? 'Yesterday' : ''; }
function periodLabel(k, long) {
  const kind = kindOf(k);
  if (kind === 'day') { const r = relDay(k); return r && !long ? r : dayShort(k); }
  if (kind === 'week') { const [s, e] = periodRange(k), a = parseD(s), b = parseD(e);
    const cur = isoWeek(todayK()); const name = k === cur ? 'This week' : k === shiftPeriod(cur, 1) ? 'Next week' : `Week ${Number(k.split('-W')[1])}`;
    return long ? `${name} · ${MON[a.getMonth()]} ${a.getDate()}–${a.getMonth() === b.getMonth() ? '' : MON[b.getMonth()] + ' '}${b.getDate()}` : name; }
  if (kind === 'month') { const [y, m] = k.split('-').map(Number); const cur = periodOf('month', todayK());
    return !long && k === cur ? 'This month' : `${MONL[m - 1]}${y !== new Date().getFullYear() ? ' ' + y : ''}`; }
  if (kind === 'quarter') { const [y, q] = k.split('-Q'); return `Q${q} ${y}`; }
  return k;
}
function fmtDur(min) { min = Math.round(min || 0); const h = Math.floor(min / 60), m = min % 60; return h && m ? `${h}h ${m}m` : h || !m ? `${h}h` : `${m}m`; }
const toMin = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); };
const fromMin = (n) => `${pad(Math.floor(n / 60) % 24)}:${pad(n % 60)}`;
const clock = (t) => { const n = toMin(t), h = Math.floor(n / 60) % 24; return `${h % 12 || 12}:${pad(n % 60)}`; };
// "9", "9am", "9:30", "930", "2 pm", "14:00" → "HH:MM"; null if it is not a time
function parseTime(str) {
  const m = String(str).trim().toLowerCase().match(/^(\d{1,2})(?::?(\d{2}))?\s*(a|p|am|pm)?$/); if (!m) return null;
  let h = +m[1], mi = +(m[2] || 0); if (mi > 59) return null;
  if (m[3]) { if (h < 1 || h > 12) return null; h = h % 12 + (m[3][0] === 'p' ? 12 : 0); } else if (h > 23) return null;
  return `${pad(h)}:${pad(mi)}`;
}
function setStart(id, at) { const t = S.tasks.get(id); if (!t) return; put('task', id, { at, when: kindOf(t.when) === 'day' ? t.when : todayK() }); render(); taskSheet(id); }
const clockAP = (t) => { const n = toMin(t), h = Math.floor(n / 60) % 24; return `${h % 12 || 12}:${pad(n % 60)} ${h < 12 ? 'AM' : 'PM'}`; };

// ── data ──────────────────────────────────────────────────────
const S = {
  tasks: new Map(), boards: new Map(), habits: new Map(),
  prefs: { dayStart: '09:00', dayEnd: '18:00', cap: 3 },
  outbox: [], cursor: 0, me: store.get('me', null), setup: true, net: 'idle', lastSync: 0, undo: [],
  ui: Object.assign({ zoom: 'days', anchor: null, hday: null, src: 'inbox', sort: 'manual', mtab: 'hours', mzoom: 'days', manchor: null, board: null, open: {} }, store.get('ui', {})),
};
// Phone tabs used to be today/plan/boards/inbox; map a stored one onto the new bar. The hours view always opens on today.
{ const m = { today: 'hours', plan: S.ui.mzoom || 'days', boards: 'hours', board: 'hours', habits: 'hours' }; if (m[S.ui.mtab]) S.ui.mtab = m[S.ui.mtab]; S.ui.mday = todayK(); S.ui.board = null; }
const device = store.get('device', null) || (() => { const d = Math.random().toString(36).slice(2, 8); store.set('device', d); return d; })();
let lastMs = 0, ctr = 0;
function tick() { const n = Date.now(); if (n > lastMs) { lastMs = n; ctr = 0; } else ctr++; return `${lastMs.toString(36).padStart(9, '0')}.${ctr.toString(36).padStart(3, '0')}.${device}`; }

// The build number this page runs. The server refuses sync from builds older than its minimum (MIN_CLIENT in worker.js),
// so a tab left open on an old version cannot keep writing; this page reloads when told to.
const BUILD = 94;
// IndexedDB: 'rec' holds records (key "kind:id"), 'meta' holds the outbox and the sync cursor.
let idb;
function openDB() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('horizonte', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('rec'); r.result.createObjectStore('meta'); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
const tx = (name, mode, fn) => new Promise((res, rej) => { const t = idb.transaction(name, mode); const out = fn(t.objectStore(name)); t.oncomplete = () => res(out instanceof IDBRequest ? out.result : out); t.onerror = () => rej(t.error); });
async function loadAll() {
  idb = await openDB();
  const all = await new Promise((res) => { const out = []; const t = idb.transaction('rec'); const c = t.objectStore('rec').openCursor();
    c.onsuccess = () => { const cur = c.result; if (cur) { out.push(cur.value); cur.continue(); } else res(out); }; });
  for (const r of all) setLocal(r.k, r.id, r.d);
  S.outbox = (await tx('meta', 'readonly', s => s.get('outbox'))) || [];
  // Once, after the update that removed reflow: time-only changes still queued were written by the old reflow (a tab on an old
  // build kept sliding tasks); drop them instead of sending them.
  if (!store.get('purge65', false)) { const timeOnly = (f) => Object.keys(f).every(x => ['at', 'dur', 'nofit'].includes(x));
    S.outbox = S.outbox.filter(o => !(o.k === 'task' && timeOnly(o.f))); store.set('purge65', true); }
  S.cursor = (await tx('meta', 'readonly', s => s.get('cursor'))) || 0;
}
function mapOf(k) { return k === 'task' ? S.tasks : k === 'board' ? S.boards : k === 'habit' ? S.habits : null; }
function setLocal(k, id, d) { if (k === 'pref') { if (id === 'main') Object.assign(S.prefs, d); return; } const m = mapOf(k); if (m) m.set(id, { ...d, id }); }
function getLocal(k, id) { return k === 'pref' ? S.prefs : mapOf(k)?.get(id); }
const persistRec = (k, id) => { const d = { ...getLocal(k, id) }; delete d.id; return tx('rec', 'readwrite', s => s.put({ k, id, d }, `${k}:${id}`)); };
const persistMeta = () => tx('meta', 'readwrite', s => { s.put(S.outbox, 'outbox'); s.put(S.cursor, 'cursor'); });

// The one write path. fields: { name: value }. Records undo unless quiet.
function put(k, id, fields, opts = {}) {
  const cur = getLocal(k, id);
  if (!opts.quiet) {
    const before = {}; for (const f of Object.keys(fields)) before[f] = cur ? (cur[f] ?? null) : null;
    (opts.group || (S.undo.push({ items: [] }), S.undo[S.undo.length - 1])).items.push({ k, id, before });
    if (S.undo.length > 50) S.undo.shift();
  }
  setLocal(k, id, { ...(cur || {}), ...fields });
  S.outbox.push({ k, id, f: fields, t: tick() });
  persistRec(k, id); persistMeta(); scheduleSync();
}
function batch(fn) { const g = { items: [] }; fn(g); if (g.items.length) { S.undo.push(g); if (S.undo.length > 50) S.undo.shift(); } }
function undo() {
  const g = S.undo.pop(); if (!g) return;
  for (const it of g.items.reverse()) put(it.k, it.id, it.before, { quiet: true });
  render(); toast('Undone');
}

// ── sync ──────────────────────────────────────────────────────
let syncTimer = null, syncing = false;
function scheduleSync(ms = 800) { clearTimeout(syncTimer); syncTimer = setTimeout(syncNow, ms); }
async function syncNow() {
  if (syncing || !S.me || !navigator.onLine) { paintSync(); return; }
  syncing = true; S.net = 'syncing'; paintSync();
  try {
    for (let i = 0; i < 20; i++) {
      const ops = S.outbox.slice(0, 500);
      const r = await fetch('/api/sync', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ops, cursor: S.cursor, v: BUILD }) });
      if (r.status === 426) { location.reload(); return; } // this build is too old for the server
      if (r.status === 401) { S.me = null; store.set('me', null); render(); break; }
      if (!r.ok) throw new Error('sync ' + r.status);
      const res = await r.json();
      S.outbox.splice(0, ops.length);
      for (const c of res.changes) {
        let d = { ...c.d };
        for (const op of S.outbox) if (op.k === c.k && op.id === c.id) d = { ...d, ...op.f }; // local changes not yet sent stay on top
        setLocal(c.k, c.id, d); persistRec(c.k, c.id);
      }
      S.cursor = res.cursor; await persistMeta();
      if (res.changes.length) render();
      if (!res.more && !S.outbox.length) break;
    }
    S.net = 'idle'; S.lastSync = Date.now();
  } catch { S.net = 'error'; }
  syncing = false; paintSync();
}
// Who is signed in. The last answer is remembered on the device so the first paint does not flash the sign-in banner;
// the server's answer (signed in, or a 401) replaces it, and the screen repaints only if that changed anything.
async function whoami() {
  const was = S.me;
  try { const r = await fetch('/api/me', { cache: 'no-store' }); const j = await r.json(); S.me = j.email || null; S.setup = j.setup !== false; if (j.clientId) S.clientId = j.clientId; S.calReady = !!j.calendarReady; store.set('me', S.me); }
  catch { /* offline or server unreachable: keep the remembered answer and work locally */ }
  if (S.me !== was) render(); else paintSync();
  if (S.me) syncNow();
}
function syncState() {
  if (!S.me) return { cls: 'off', text: S.setup ? 'Not signed in' : 'Local only' };
  if (!navigator.onLine) return { cls: 'off', text: `Offline${S.outbox.length ? ` · ${S.outbox.length} waiting` : ''}` };
  if (S.net === 'syncing') return { cls: 'syncing', text: 'Syncing' };
  if (S.net === 'error') return { cls: 'warn', text: `Not synced${S.outbox.length ? ` · ${S.outbox.length} waiting` : ''}` };
  return { cls: '', text: 'Synced' };
}
function paintSync() { const s = syncState(); for (const el of $$('[data-sync]')) { el.className = 'dot ' + s.cls; el.innerHTML = `<i></i>${esc(s.text)}`; } }

// ── queries ───────────────────────────────────────────────────
const live = () => [...S.tasks.values()].filter(t => !t.del && t.status !== 'dropped');
const isOpen = (t) => t.status !== 'done';
const order = (a, b) => (a.o ?? 0) - (b.o ?? 0) || String(a.created).localeCompare(String(b.created));
const priRank = { target: 0, normal: 1, someday: 2 };
// ── tags ──────────────────────────────────────────────────────
// Tags live in prefs as [{ id, name, color }]; a task carries `tags: [id]`. Colors are names from TAGCOLORS.
const TAGCOLORS = ['red', 'orange', 'amber', 'yellow', 'green', 'teal', 'cyan', 'blue', 'indigo', 'purple', 'pink', 'grey'];
const tagsList = () => Array.isArray(S.prefs.tags) ? S.prefs.tags.filter(t => t && t.id) : [];
const tagById = (id) => tagsList().find(t => t.id === id);
const slugTag = (name) => String(name).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32);
function ensureTag(name, color) { // returns the tag id, creating the tag when it is new
  const id = slugTag(name); if (!id) return null;
  if (!tagById(id)) { const list = tagsList(); put('pref', 'main', { tags: [...list, { id, name: String(name).trim(), color: color || TAGCOLORS[list.length % TAGCOLORS.length] }] }, { quiet: true }); }
  return id;
}
const tagChip = (t, extra = '') => `<span class="tag c-${esc(t.color || 'grey')}" ${extra}>${esc(t.name)}</span>`;
const taskTags = (t) => (t.tags || []).map(tagById).filter(Boolean);
const tagSortKey = (t) => taskTags(t).map(x => x.name.toLowerCase()).sort()[0] || '\uffff';
function sortList(list, mode = 'manual') {
  const by = { manual: order, priority: (a, b) => priRank[a.pri || 'normal'] - priRank[b.pri || 'normal'] || order(a, b),
    age: (a, b) => String(a.created).localeCompare(String(b.created)), newest: (a, b) => String(b.created).localeCompare(String(a.created)), duration: (a, b) => (a.dur || 30) - (b.dur || 30) || order(a, b),
    tag: (a, b) => tagSortKey(a).localeCompare(tagSortKey(b)) || order(a, b) }[mode] || order;
  return [...list].sort(by);
}
const boardsSorted = () => [...S.boards.values()].filter(b => !b.del && !b.archived).sort((a, b) => (a.name === 'Backlog') - (b.name === 'Backlog') || (a.o ?? 0) - (b.o ?? 0) || a.name.localeCompare(b.name));
// Pinned tasks (t.pinned) sit in their own group at the top of the Inbox, wherever they live, until unpinned.
const pinnedTasks = () => live().filter(t => isOpen(t) && t.pinned);
const inboxTasks = () => live().filter(t => isOpen(t) && !t.pinned && !t.board && !t.when);
const inboxCount = () => inboxTasks().length + pinnedTasks().length;
// Overdue = open tasks whose day or period has passed. A meeting that passed is not overdue, it just happened.
const overdueTasks = () => live().filter(t => isOpen(t) && t.when && isPast(t.when) && t.kind !== 'meeting');
const placedOn = (k) => live().filter(t => t.when === k);
const boardTasks = (id) => live().filter(t => t.board === id);
function dayLoad(k) { return placedOn(k).reduce((s, t) => s + (t.dur || 30), 0); }
const workMin = () => Math.max(60, toMin(S.prefs.dayEnd) - toMin(S.prefs.dayStart));
// Past days use the same order: timed items by clock, then untimed ones in their usual order.
const timeFirst = (list) => [...list.filter(t => t.at).sort((a, b) => toMin(a.at) - toMin(b.at)), ...list.filter(t => !t.at).sort(order)];
function dayParts(k) {
  const all = placedOn(k), open = all.filter(isOpen), done = all.filter(t => !isOpen(t));
  const isM = (t) => t.kind === 'meeting';
  const meetings = all.filter(isM).sort((a, b) => (a.at ? toMin(a.at) : 9999) - (b.at ? toMin(b.at) : 9999));
  const tasks = all.filter(t => !isM(t));
  const targets = sortList(tasks.filter(t => t.pri === 'target'));
  const timed = sortList(open.filter(t => !isM(t) && t.at && t.pri !== 'target'), 'manual').sort((a, b) => toMin(a.at) - toMin(b.at));
  const rest = sortList(open.filter(t => !isM(t) && !t.at && t.pri !== 'target'), 'priority');
  // One rule for every day list: what has a clock time (meetings and timed tasks, merged) comes first in time order, then the rest.
  const sched = [...meetings, ...timed].sort((a, b) => (a.at ? toMin(a.at) : 9999) - (b.at ? toMin(b.at) : 9999));
  return { all, open, done, meetings, sched, targets, timed, rest, doneNonTarget: done.filter(t => t.pri !== 'target' && !isM(t)) };
}
// Tasks with no time that were finished stay with the no-time list (struck through, oldest first) instead of vanishing.
const untimedDone = (P) => P.done.filter(t => t.kind !== 'meeting' && !t.at).sort((a, b) => String(a.doneAt || '').localeCompare(String(b.doneAt || '')));
function whenText(t) {
  if (!t.when) return '';
  if (kindOf(t.when) === 'day') { const r = relDay(t.when); return (r && r !== 'Yesterday' ? r : dayShort(t.when)) + (t.at ? ' ' + clock(t.at) : ''); }
  return periodLabel(t.when);
}

// ── mutations ─────────────────────────────────────────────────
function newTask(fields) {
  const id = rid('t_');
  put('task', id, { title: '', notes: '', board: '', section: '', pri: 'normal', status: 'open', dur: 30, when: null, at: '', rolls: 0, src: 'typed', created: new Date().toISOString(), o: Date.now(), ...fields });
  return id;
}
// Quick-add shortcuts inside a line: "@meeting" (or @mtg) makes it a meeting; "5pm", "5:30pm", "17:00" set a start time.
function parseQuick(line, fields) {
  const out = {}; let title = ' ' + line + ' ';
  if (/\s@(meeting|mtg|reunion|reunión)\b/i.test(title)) { out.kind = 'meeting'; out.dur = 60; title = title.replace(/\s@(meeting|mtg|reunion|reunión)\b/ig, ' '); }
  let m = title.match(/\s(\d{1,2})(?::(\d{2}))?\s?(am|pm)(?=\s)/i) || title.match(/\s([01]?\d|2[0-3]):([0-5]\d)(?=\s)/);
  if (m) { let h = Number(m[1]) % (m[3] ? 12 : 24); if (m[3] && m[3].toLowerCase() === 'pm') h += 12; out.at = `${pad(h)}:${m[2] || '00'}`; title = title.replace(m[0], ' ');
    if (!(fields.when && kindOf(fields.when) === 'day')) out.when = todayK(); }
  // "#tag" adds a tag (created if new); "!high" / "!medium" / "!low" add the matching priority tag
  const tags = [];
  title = title.replace(/\s[#!]([\p{L}\p{N}][\p{L}\p{N}_-]*)(?=\s)/gu, (m0, name) => { const id = ensureTag(name.replace(/[-_]+/g, ' ')); if (id && !tags.includes(id)) tags.push(id); return ' '; });
  if (tags.length) out.tags = [...(fields.tags || []), ...tags.filter(t => !(fields.tags || []).includes(t))];
  out.title = title.replace(/\s+/g, ' ').trim() || line.trim();
  const em = out.title.match(/^(\p{Extended_Pictographic}\uFE0F?)\s+(.+)$/u); // a leading emoji becomes the task's icon
  if (em) { out.emoji = em[1]; out.title = em[2]; }
  return out;
}
function addLines(text, fields) {
  const lines = String(text).split(/\n+/).map(s => s.replace(/^\s*[-*•]\s*/, '').trim()).filter(Boolean);
  // New tasks go to the top of their list (smaller `o` sorts first); the first line typed stays first.
  const minO = Math.min(0, ...live().map(t => t.o ?? 0)), ids = [];
  batch(g => lines.forEach((line, i) => { const id = rid('t_'); ids.push(id);
    put('task', id, { title: line, notes: '', board: '', section: '', pri: 'normal', status: 'open', dur: 30, when: null, at: '', rolls: 0, src: 'typed', created: new Date().toISOString(), o: minO - lines.length + i, ...fields, ...parseQuick(line, fields) }, { group: g }); }));
  flash(ids);
  return lines.length;
}
// Briefly mark freshly added cards so the eye finds them.
const flashed = new Set(); let flashTimer;
function flash(ids) { ids.forEach(i => flashed.add(i)); clearTimeout(flashTimer); flashTimer = setTimeout(() => { flashed.clear(); $$('.card.new').forEach(c => c.classList.remove('new')); }, 1800); }
function toggleDone(id) {
  const t = S.tasks.get(id); if (!t) return;
  const done = t.status !== 'done';
  batch(g => {
    const f = { status: done ? 'done' : 'open', doneAt: done ? new Date().toISOString() : null };
    if (done && t.timer) { const mins = Math.max(1, Math.round(elapsedSec(t) / 60)); f.timer = null; f.spent = (t.spent || 0) + mins; }
    if (done && (f.spent ?? t.spent)) f.dur = Math.max(5, round5(f.spent ?? t.spent)); // what it took, not what was planned
    put('task', id, f, { group: g });
  });
  S.ui.flip = true; render();
  if (done) { if (t.kind !== 'meeting') doneToast(id); else toast('Done', true); } // any task: log what it took from its planned length
}
// ── timer ─────────────────────────────────────────────────────
// t.timer = ISO start while running; t.spent = minutes logged so far. One timer at a time. When a task with logged time
// is checked off, its duration becomes the logged time, so In review reports what it took rather than what was planned.
const runningTask = () => live().find(t => t.timer && isOpen(t));
const elapsedSec = (t) => t.timer ? Math.max(0, Math.round((Date.now() - new Date(t.timer)) / 1000)) : 0;
const fmtClock = (sec) => { const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`; };
function startTimer(id) {
  batch(g => { for (const o of live()) if (o.timer && o.id !== id) stopTimer(o.id, g); put('task', id, { timer: new Date().toISOString() }, { group: g }); });
  render(); const t = S.tasks.get(id); toast(`Timer started · ${t.title}`);
}
function stopTimer(id, g) {
  const t = S.tasks.get(id); if (!t?.timer) return 0;
  const mins = Math.max(1, Math.round(elapsedSec(t) / 60)); put('task', id, { timer: null, spent: (t.spent || 0) + mins }, g ? { group: g } : {}); return mins;
}
function addTime(id, mins) { const t = S.tasks.get(id); if (!t) return; put('task', id, { spent: Math.max(0, (t.spent || 0) + mins) }); }
// Live counters tick without a full re-render.
setInterval(() => { for (const el of $$('[data-timer]')) { const t = S.tasks.get(el.dataset.timer); if (t?.timer) el.textContent = fmtClock(elapsedSec(t)); } }, 1000);
function runPill(mobile) { const t = runningTask(); if (!t) return ''; return `<button class="runpill" data-act="open" data-tid="${t.id}" title="Timer running"><i></i><span class="rt">${esc(t.title)}</span><b data-timer="${t.id}">${fmtClock(elapsedSec(t))}</b><span class="stop" data-act="tstop" data-tid="${t.id}" role="button" aria-label="Stop timer">${I.stopsq}</span></button>`; }
// Planned times stay where you put them: nothing on the calendar moves on its own (reflow was removed in v65).
const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
const round5 = (m) => Math.round(m / 5) * 5;
function place(id, when, at, label) {
  const t = S.tasks.get(id); if (!t) return;
  const f = { when: when || null, at: at || '', nofit: false };
  put('task', id, f); render();
  toast(when ? `Moved to ${label || (at ? periodLabel(when) + ' ' + clock(at) : periodLabel(when, false))}` : 'Unscheduled', true);
}
function ensureDefaults() {
  if (!S.boards.has('backlog')) put('board', 'backlog', { name: 'Backlog', color: '', sections: [], o: 9999, archived: false }, { quiet: true });
}

// ── rendering: shared ─────────────────────────────────────────
const CAP = 100;
function capped(key, list, render) { // long lists show the first 100, then a button for the rest
  const lim = S.ui.open['cap' + key] ? Infinity : CAP;
  let h = list.slice(0, lim).map(render).join('');
  if (list.length > lim) h += `<button class="link" style="align-self:flex-start;font-size:13px;padding:8px 2px" data-act="toggle" data-key="cap${key}">Show ${list.length - lim} more</button>`;
  return h;
}
const isDesk = () => matchMedia('(min-width: 900px)').matches;
// Google Calendar's event colors (colorId 1–11); '' = default blue. Stored on the task as `color`, synced as colorId.
const GCOLORS = [['', '#1D4ED8', 'Default'], ['1', '#7986CB', 'Lavender'], ['2', '#33B679', 'Sage'], ['3', '#8E24AA', 'Grape'], ['4', '#E67C73', 'Flamingo'], ['5', '#F6BF26', 'Banana'], ['6', '#F4511E', 'Tangerine'], ['7', '#039BE5', 'Peacock'], ['8', '#616161', 'Graphite'], ['9', '#3F51B5', 'Blueberry'], ['10', '#0B8043', 'Basil'], ['11', '#D50000', 'Tomato']];
const EMOJIS = ['🔥', '❗', '⭐', '💰', '📞', '✉️', '🍷', '🏠', '🚗', '🛒', '💡', '🎯'];
const colorHex = (c) => (GCOLORS.find(x => x[0] === String(c || '')) || GCOLORS[0])[1];
const colorStyle = (t) => t.color ? `--mt:${colorHex(t.color)};${t.color === '5' ? 'color:#16181D;' : ''}` : '';
function meetingHTML(t, opts = {}) {
  const done = t.status === 'done';
  const range = t.at ? `${clock(t.at)} – ${clock(fromMin(toMin(t.at) + (t.dur || 60)))}` : 'No time set';
  const meta = opts.meta ?? (opts.sched ? (whenText(t) || 'Not scheduled') : range);
  return `<div class="card meeting ${done ? 'done' : ''}" data-tid="${t.id}" style="${colorStyle(t)}${opts.style || ''}" title="Meeting">
<span class="lk">${I.people(opts.mobile ? 17 : 15)}</span>
<div class="body" data-act="open"><span class="t">${esc(t.title) || 'Untitled meeting'}</span></div><span class="meta">${esc(meta)}</span></div>`;
}
// Subtasks: t.subs = [{ id, t, done }], one checklist inside a task. The block shows "2/6"; tall blocks on the hour grid list them.
const subsOf = (t) => Array.isArray(t.subs) ? t.subs : [];
const subCount = (t) => { const l = subsOf(t); return l.length ? `${l.filter(x => x.done).length}/${l.length}` : ''; };
// The subtask lines a grid block has room for (16 px each under the title); when they do not all fit, the last line says how many more.
function subList(t, ht = 0) {
  const l = subsOf(t), cap = Math.floor((ht - 30) / 16); if (cap < 1) return '';
  const shown = l.length > cap ? l.slice(0, cap - 1) : l, more = l.length - shown.length;
  return `<div class="subl" aria-hidden="true">${shown.map(x => `<i class="${x.done ? 'd' : ''}">${x.done ? '✓' : x.color ? `<span class="scd" style="color:${colorHex(x.color)}">●</span>` : '○'} ${x.emoji ? esc(x.emoji) + ' ' : ''}${esc(x.t)}</i>`).join('')}${more ? `<i class="more">+${more} more</i>` : ''}</div>`;
}
function setSubs(id, fn) { const t = S.tasks.get(id); if (!t) return; put('task', id, { subs: fn(subsOf(t).map(x => ({ ...x }))) }); render(); taskSheet(id); }
function cardHTML(t, opts = {}) {
  if (t.kind === 'meeting') return meetingHTML(t, opts);
  const pri = t.pri || 'normal', done = t.status === 'done';
  const run = !done && !!t.timer;
  const hl = !done && t.color; // highlighted task: coloured left bar + faint wash (meetings are solid; targets show a star; independent signals)
  const cls = ['card', pri, done ? 'done' : '', opts.sched ? 'sched' : '', hl ? 'hl' : '', flashed.has(t.id) ? 'new' : '', run ? 'running' : '', opts.late && !done ? 'late' : ''].join(' ');
  const stuck = !done && (t.rolls || 0) >= 3 ? `<span class="sub">Pushed ${t.rolls} times · stuck</span>` : '';
  const meta = run ? '' : opts.meta ?? (done ? (t.spent ? fmtDur(t.dur || 30) : '') : pri === 'someday' && !t.when ? 'Someday' : (t.dur && t.dur !== 30 ? fmtDur(t.dur) : '') + (t.spent ? `${t.dur && t.dur !== 30 ? ' · ' : ''}${fmtDur(t.spent)} logged` : ''));
  const live_ = run ? `<span class="meta live"><i></i><span data-timer="${t.id}">${fmtClock(elapsedSec(t))}</span></span>` : '';
  return `<div class="${cls}" data-tid="${t.id}" style="${hl ? `--mt:${colorHex(t.color)};` : ''}${opts.style || ''}">
<label class="ck"><input type="checkbox" ${done ? 'checked' : ''} aria-label="Done: ${esc(t.title)}" data-act="done"><span class="box" aria-hidden="true"><svg viewBox="0 0 12 12"><path d="M2.5 6.5l2.3 2.3L9.6 3.8"/></svg></span></label>
<div class="body" data-act="open"><span class="t">${esc(t.title) || '<span class="muted">Untitled</span>'}</span>${stuck}${!opts.style && taskTags(t).length ? `<span class="tags">${taskTags(t).map(x => tagChip(x)).join('')}${taskTags(t).length > 2 ? `<span class="more">+${taskTags(t).length - 2}</span>` : ''}</span>` : ''}</div>
${t.pinned && !done ? `<span class="pinned" title="Pinned">${I.pin(opts.mobile ? 13 : 12)}</span>` : ''}${t.emoji && !done ? `<span class="emo">${esc(t.emoji)}</span>` : ''}${pri === 'target' && !done ? I.star(opts.mobile ? 15 : 13) : ''}${subCount(t) ? `<span class="subc" title="Subtasks done">${subCount(t)}</span>` : ''}${meta ? `<span class="meta">${esc(meta)}</span>` : ''}${live_}${opts.style && subsOf(t).length ? subList(t, opts.ht) : ''}${opts.late && !done && !opts.mobile ? `<button class="rollbtn" data-act="rollto" aria-label="Move to today">Today ${I.right}</button>` : ''}</div>`;
}
function loadText(k) { return `${fmtDur(dayLoad(k))} of ${fmtDur(workMin())}`; }
function meterHTML(k) {
  const pct = Math.round(dayLoad(k) / workMin() * 100);
  return `<div class="meter ${pct >= 125 ? 'red' : pct >= 100 ? 'amber' : ''}" role="img" aria-label="Day is ${pct} percent full"><i style="width:${Math.min(100, pct)}%"></i></div>`;
}
function saveUI() { store.set('ui', S.ui); }

let lastLayout = null;
// Theme: '' follows the system, 'light'/'dark' force one (stored per device, applied before first paint by index.html too).
function applyTheme() { const t = S.ui.theme || ''; if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
  const dark = t === 'dark' || (!t && matchMedia('(prefers-color-scheme: dark)').matches); for (const m of document.querySelectorAll('meta[name=theme-color]')) m.content = dark ? '#111318' : '#FFFFFF'; }
function render() {
  const desk = isDesk();
  if (!S.ui.anchor) S.ui.anchor = addDays(todayK(), -1);
  if (!S.ui.hday) S.ui.hday = todayK();
  if (!S.ui.manchor) S.ui.manchor = todayK();
  const app = $('#app');
  const keep = document.activeElement && document.activeElement.id && app.contains(document.activeElement) ? { id: document.activeElement.id, v: document.activeElement.value } : null;
  const tl = $('.tl'), tlScroll = tl ? [tl.scrollLeft, tl.scrollTop] : null, mm = $('.mm'), mScroll = mm ? mm.scrollTop : null, pnl = $('.panel'), pScroll = pnl ? pnl.scrollTop : 0;
  let before = null; if (S.ui.flip) { before = new Map(); for (const c of app.querySelectorAll('.d .grid .card[data-tid]')) before.set(c.dataset.tid, c.getBoundingClientRect()); }
  const overlay = [...app.querySelectorAll(':scope .scrim, :scope .sheet')]; // a phone sheet lives inside the app root; carry it across the re-render
  app.innerHTML = desk ? renderDesk() : renderMobile();
  if (overlay.length) ($('.m') || app).append(...overlay);
  if (before) { S.ui.flip = false;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) for (const c of app.querySelectorAll('.d .grid .card[data-tid]')) { const b = before.get(c.dataset.tid); if (!b) continue; const n = c.getBoundingClientRect(), dy = b.top - n.top, dh = b.height - n.height;
      if (Math.abs(dy) < 1 && Math.abs(dh) < 1) continue; c.style.transition = 'none'; c.style.transform = `translateY(${dy}px)`; c.style.height = (n.height + dh) + 'px';
      requestAnimationFrame(() => { c.style.transition = 'transform 220ms ease-out, height 220ms ease-out'; c.style.transform = ''; c.style.height = (n.height) + 'px'; setTimeout(() => { c.style.transition = ''; }, 260); }); } }
  if (desk && lastLayout === 'desk' && tlScroll) { const n = $('.tl'); n.scrollLeft = tlScroll[0]; n.scrollTop = tlScroll[1]; }
  if (desk && pnl) { const n = $('.panel'); if (n) n.scrollTop = pScroll; }
  if (!desk && lastLayout === 'mob' && mScroll != null && $('.mm') && !S.ui.mjump) $('.mm').scrollTop = mScroll;
  if (!desk && S.ui.mtab === 'hours' && (S.ui.mjump || lastLayout !== 'mob')) scrollPhoneHours();
  if (!desk) { S.ui.mjump = false; keepTabInView(); }
  if (desk && S.ui.zoom === 'hours' && !tlScroll) scrollHoursToNow();
  lastLayout = desk ? 'desk' : 'mob';
  if (keep) { const el = document.getElementById(keep.id); if (el) { el.focus(); if ('value' in el && keep.v != null) el.value = keep.v; } }
  paintSync(); saveUI();
}

// ── rendering: desktop ────────────────────────────────────────
const ZOOMS = [['horizons', 'Horizons'], ['hours', 'Hours'], ['days', 'Days'], ['weeks', 'Weeks'], ['months', 'Months'], ['quarters', 'Quarters'], ['years', 'Years']];
function deskTitle() {
  const z = S.ui.zoom;
  if (z === 'hours' || z === 'horizons') { const d = parseD(z === 'hours' ? S.ui.hday : (S.ui.hzday || todayK())); return `${DOWL[d.getDay()]}, ${MONL[d.getMonth()]} ${d.getDate()}`; }
  if (z === 'days') { const d = parseD(addDays(S.ui.anchor, 1)); return `${MONL[d.getMonth()]} ${d.getFullYear()}`; }
  if (z === 'months') { const d = parseD(periodRange(S.ui.pk && kindOf(S.ui.pk) === 'month' ? S.ui.pk : periodOf('month', todayK()))[0]); return `${MONL[d.getMonth()]} ${d.getFullYear()}`; }
  return String(parseD(periodRange(S.ui.pk || todayK())[0]).getFullYear());
}
function renderDesk() {
  return `<div class="d">
<header class="top">
<div class="brandrow"><button class="btn icon" data-act="togglepanel" aria-label="${S.ui.panelHidden ? 'Show lists' : 'Hide lists'}" title="${S.ui.panelHidden ? 'Show lists' : 'Hide lists'} (\\)" aria-pressed="${!S.ui.panelHidden}">${I.side}</button><button class="brand" data-act="settings" title="Settings">${I.logo(22)}<span class="wm">horizonte</span></button></div>
<nav class="seg" aria-label="Zoom level">${ZOOMS.map(([z, l], i) => `<button aria-pressed="${S.ui.zoom === z}" data-zoom="${z}" title="${l} (${i + 1})">${l}</button>`).join('')}</nav>
<div class="steps"><button class="btn icon" aria-label="Earlier" data-act="prev">${I.left}</button><button class="btn" data-act="today">Today</button><button class="btn icon" aria-label="Later" data-act="next">${I.right}</button><div class="title">${esc(deskTitle())}</div></div>
<div class="right">${runPill()}${fsBtn()}<button class="btn icon" data-act="summary" aria-label="Day in review" title="Day in review (r)">${I.chart}</button><button data-sync class="dot" data-act="settings"></button></div>
</header>
<div class="main" style="--pw:${S.ui.pw || 320}px">${S.ui.panelHidden ? '' : renderPanel() + '<div class="resizer" data-resize="panel" role="separator" aria-orientation="vertical" aria-label="Resize lists panel" title="Drag to resize · double-click to reset"></div>'}<main class="tl" aria-label="Timeline">${renderTimeline()}</main></div></div>`;
}
function sources() {
  const out = [['inbox', `Inbox · ${inboxCount()}`]];
  const od = overdueTasks().length; if (od) out.push(['overdue', `Overdue · ${od}`]);
  const wk = placedOn(isoWeek(todayK())).filter(isOpen).length; out.push(['week', `This week · ${wk}`]);
  const mo = placedOn(periodOf('month', todayK())).filter(isOpen).length; if (mo) out.push(['month', `This month · ${mo}`]);
  for (const b of boardsSorted()) out.push(['b:' + b.id, b.name === 'Backlog' ? `Backlog · ${boardTasks(b.id).filter(isOpen).length}` : b.name]);
  return out;
}
function renderPanel() {
  const srcs = sources();
  if (!srcs.some(x => x[0] === S.ui.src)) S.ui.src = 'inbox';
  const od = overdueTasks().filter(t => t.pri === 'target').length;
  const banner = signinBanner() + odBanner(od);
  if (S.ui.panelView !== 'list') {
    const ico = { inbox: I.inbox(1.8), overdue: I.clock, week: I.plan(1.8), month: I.month };
    const row = (k, name, n, drop) => `<button class="navrow" data-src="${k}" ${drop ? `data-drop="${drop}"` : ''} aria-current="${S.ui.src === k}"><span class="ni">${ico[k] || `<i class="bdot"></i>`}</span><span class="lbl">${esc(name)}</span><span class="n">${n}</span></button>`;
    const wk = placedOn(isoWeek(todayK())).filter(isOpen).length, mo = placedOn(periodOf('month', todayK())).filter(isOpen).length, ov = overdueTasks().length;
    const boards = boardsSorted().map(b => row('b:' + b.id, b.name, boardTasks(b.id).filter(isOpen).length || '', 'board:' + b.id)).join('');
    if (S.ui.q) return `<aside class="panel" aria-label="Search">${banner}${searchBox('q')}${searchResults(false)}</aside>`;
    return `<aside class="panel" aria-label="Task lists">${banner}${searchBox('q')}
${deskHabits()}
<div class="navgroup">${row('inbox', 'Inbox', inboxCount() || '', 'board:')}${ov ? row('overdue', 'Overdue', ov) : ''}${row('week', 'This week', wk || '')}${mo ? row('month', 'This month', mo) : ''}</div>
<div class="navhead"><span class="eyebrow">Boards</span><button class="link" data-act="newboard">+ New board</button></div>
<div class="navgroup">${boards}</div>
<div class="hint"><span>Drop a task on a board to move it there</span></div></aside>`;
  }
  const board = S.ui.src.startsWith('b:') ? S.boards.get(S.ui.src.slice(2)) : null;
  const name = board ? board.name : (srcs.find(x => x[0] === S.ui.src)?.[1] || 'Inbox').replace(/ · \d+$/, '');
  const addLabel = board ? `Add to ${board.name}` : S.ui.src === 'week' ? 'Add to this week' : S.ui.src === 'month' ? 'Add to this month' : 'Add to Inbox';
  const n = board ? boardTasks(board.id).filter(isOpen).length : S.ui.src === 'overdue' ? overdueTasks().length : S.ui.src === 'week' ? placedOn(isoWeek(todayK())).filter(isOpen).length : S.ui.src === 'month' ? placedOn(periodOf('month', todayK())).filter(isOpen).length : inboxCount();
  if (S.ui.q) return `<aside class="panel" aria-label="Search">${banner}${searchBox('q')}${searchResults(false)}</aside>`;
  return `<aside class="panel" aria-label="${esc(name)}" data-drop="list">${banner}${searchBox('q')}
<div class="listhead"><button class="link back" data-act="panelnav">${I.left} All lists</button>${board ? `<button class="link" data-act="editboard" data-bid="${board.id}">Edit board</button>` : ''}</div>
<div class="listtitle"><b>${esc(name)}</b><span class="muted">${n}</span></div>
<div class="qa"><label for="qa">${esc(addLabel)}</label><input id="qa" type="text" placeholder="Type a task and press Enter" autocomplete="off" enterkeyhint="done"></div>
<div class="hint"><span>Drag onto any day, hour or horizon</span></div>
${renderPanelList(board)}
</aside>`;
}
// ── filter & sort ─────────────────────────────────────────────
// One control for both: a filter button next to the search box opens a sheet with the sort order and the tag filter.
// While a filter is active a slim bar under the search box says so and clears it in one tap.
const SORTS = [['manual', 'My order'], ['newest', 'Newest first'], ['age', 'Oldest first'], ['priority', 'Priority'], ['tag', 'Tag'], ['duration', 'Shortest first']];
const sortLabel = () => (SORTS.find(x => x[0] === S.ui.sort) || SORTS[0])[1];
const filterActive = () => !!S.ui.tagFilter || (S.ui.sort && S.ui.sort !== 'manual');
function filterBar() {
  const f = S.ui.tagFilter; if (f && !tagById(f)) S.ui.tagFilter = null;
  if (!filterActive()) return '';
  const parts = []; if (S.ui.tagFilter) parts.push(tagChip(tagById(S.ui.tagFilter))); if (S.ui.sort !== 'manual') parts.push(`<span class="muted">${esc(sortLabel())}</span>`);
  return `<div class="filterbar">${parts.join('')}<button class="link" data-act="filterclear">Clear</button></div>`;
}
function filterSheet() {
  const f = S.ui.tagFilter, tags = tagsList();
  openSheet(`<div class="grab"></div><div class="sheethead"><div class="sheettitle">Filter &amp; sort</div><button class="link" data-act="filterclear">Clear</button></div>
<div class="grp"><div class="eyebrow">Sort by</div><div class="list-pick">${SORTS.map(([k, l]) => `<button data-act="sortset" data-s="${k}" aria-pressed="${S.ui.sort === k}">${l}${S.ui.sort === k ? I.check : ''}</button>`).join('')}</div></div>
${tags.length ? `<div class="grp"><div class="eyebrow">Show only</div><div class="tagpick">${tags.map(x => tagChip(x, `role="button" tabindex="0" data-act="tagfilter" data-t="${x.id}" aria-pressed="${f === x.id}"`)).join('')}</div></div>` : ''}
<button class="bigbtn" data-act="close">Done</button>`, { filter: true });
}
const byTag = (list) => S.ui.tagFilter ? list.filter(t => (t.tags || []).includes(S.ui.tagFilter)) : list;
// ── search ────────────────────────────────────────────────────
// Matches title, notes, board name and tag names; every word must match. Open tasks first, then by date, then done ones.
const fold = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function searchTasks(q) {
  const words = fold(q).split(/\s+/).filter(Boolean); if (!words.length) return [];
  const hay = (t) => fold([t.title, t.notes, S.boards.get(t.board)?.name, ...taskTags(t).map(x => x.name)].join(' '));
  const rank = (t) => (isOpen(t) ? 0 : 1);
  return [...S.tasks.values()].filter(t => !t.del && t.status !== 'dropped').filter(t => { const h = hay(t); return words.every(w => h.includes(w)); })
    .sort((a, b) => rank(a) - rank(b) || String(a.when || '9').localeCompare(String(b.when || '9')) || (a.at || '').localeCompare(b.at || '') || order(a, b)).slice(0, 60);
}
function searchBox(id) {
  return `<div class="searchrow"><div class="search"><span class="sicon">${I.search}</span><input id="${id}" type="search" placeholder="Search tasks" autocomplete="off" value="${esc(S.ui.q || '')}" aria-label="Search tasks">${S.ui.q ? `<button class="sclear" data-act="qclear" aria-label="Clear search">✕</button>` : ''}</div><button class="fbtn" data-act="filter" aria-label="Filter and sort" aria-pressed="${filterActive()}">${I.filter}</button></div>${S.ui.q ? '' : filterBar()}`;
}
function searchResults(mobile) {
  const list = searchTasks(S.ui.q);
  const where = (t) => { const b = S.boards.get(t.board); const parts = [b ? b.name : (t.when ? '' : 'Inbox'), t.when ? dayShort(t.when) + (t.at ? ' ' + clock(t.at) : '') : ''].filter(Boolean); return parts.join(' · '); };
  if (!list.length) return `<div class="empty">No tasks match “${esc(S.ui.q)}”.</div>`;
  return `<div class="muted" style="font-size:12px">${list.length}${list.length === 60 ? '+' : ''} result${list.length === 1 ? '' : 's'}</div><div class="stack">${list.map(t => (mobile ? mcard : cardHTML)(t, { meta: where(t) })).join('')}</div>`;
}
function renderPanelList(board) {
  const sort = S.ui.sort, src = S.ui.src;
  const stack = (list, sched, key = src) => `<div class="stack">${capped('p' + key, list, t => cardHTML(t, sched ? { sched: !!t.when && isOpen(t), meta: isOpen(t) && t.when ? whenText(t) : undefined } : {}))}</div>`;
  // Pinned tasks lead every list (Inbox, Overdue, week, month, boards); the list below leaves them out so nothing shows twice.
  const pins = S.ui.q ? [] : byTag(sortList(pinnedTasks(), sort));
  const pinHTML = pins.length ? `<div class="pingroup"><div class="pinhead">${I.pin(12)}Pinned · ${pins.length}</div>${stack(pins, true, 'pin')}</div>` : '';
  const restHead = (label, n) => pinHTML && n ? `<div class="pinhead rest">${esc(label)} · ${n}</div>` : '';
  if (board) {
    const all = boardTasks(board.id), open = all.filter(t => isOpen(t) && !t.pinned), done = all.filter(t => !isOpen(t));
    const secs = [''].concat(board.sections || []);
    let html = pinHTML + restHead(board.name, open.length);
    for (const s of secs) {
      const list = byTag(sortList(open.filter(t => (t.section || '') === s || (s === '' && t.section && !(board.sections || []).includes(t.section))), sort));
      if (s === '' && !list.length) continue;
      if (s) html += `<div class="eyebrow">${esc(s)} · ${list.length}</div>`;
      html += stack(list, true, board.id + s);
    }
    if (!open.length && !pinHTML) html += `<div class="empty">Nothing on this board. Type above to add.</div>`;
    if (done.length) html += doneToggle('b' + board.id, done);
    return html;
  }
  let list = src === 'overdue' ? overdueTasks() : src === 'week' ? placedOn(isoWeek(todayK())).filter(isOpen) : src === 'month' ? placedOn(periodOf('month', todayK())).filter(isOpen) : inboxTasks();
  list = byTag(sortList(list.filter(t => !t.pinned), sort));
  if (!list.length && pinHTML) return pinHTML;
  if (!list.length) return `<div class="empty">${S.ui.tagFilter ? 'Nothing here with this tag.' : src === 'inbox' ? 'Inbox is empty. Type above to add a task.' : src === 'overdue' ? 'Nothing overdue.' : `Nothing placed on this ${src} yet. Type above or drag a task here.`}</div>`;
  if (src === 'overdue') return pinHTML + restHead('Overdue', list.length) + lateGroups(list).map(G => `<div class="lgroup"><div class="lhead"><b>${esc(G.lbl)}</b><span>${esc(G.sub)}</span></div>${stack(G.items, false, 'od' + G.k)}</div>`).join('');
  return pinHTML + restHead(src === 'inbox' ? 'Inbox' : src === 'week' ? 'This week' : 'This month', list.length) + stack(list, false);
}
function doneToggle(key, done) {
  const open = S.ui.open[key];
  return `<button class="link" style="align-self:flex-start;text-decoration:none;color:var(--ink-2)" data-act="toggle" data-key="${key}">Done · ${done.length} ${open ? '▴' : '▾'}</button>${open ? `<div class="stack">${sortList(done).map(t => cardHTML(t)).join('')}</div>` : ''}`;
}
function renderTimeline() {
  const z = S.ui.zoom;
  if (z === 'hours') return renderHours();
  if (z === 'horizons') { // Timestripe's signature: one day beside its week, month, quarter and year, so a task can be dragged to the horizon it belongs on
    const d = S.ui.hzday || todayK(); S.ui.hzday = d;
    return `<div class="cols horizons">${dayCol(d)}${['week', 'month', 'quarter', 'year'].map(kind => periodCol(periodOf(kind, d))).join('')}</div>`; }
  if (z === 'days') { const cols = []; for (let i = 0; i < 14; i++) cols.push(dayCol(addDays(S.ui.anchor, i))); return `<div class="cols">${cols.join('')}</div>`; }
  const kind = { weeks: 'week', months: 'month', quarters: 'quarter', years: 'year' }[z];
  const n = { week: 8, month: 6, quarter: 4, year: 3 }[kind];
  let k = S.ui.pk && kindOf(S.ui.pk) === kind ? S.ui.pk : periodOf(kind, todayK()); S.ui.pk = k;
  if (z === 'months') { const d = parseD(periodRange(k)[0]);
    return `<div class="monthview"><div class="mwrap"><div class="mhead"><b>${MONL[d.getMonth()]} ${d.getFullYear()}</b><span class="small">${esc(monthRoll(k))}</span></div>${monthHTML(k)}</div>${periodCol(k)}</div>`; }
  const cols = []; for (let i = 0; i < n; i++) cols.push(periodCol(shiftPeriod(k, i)));
  return `<div class="cols">${cols.join('')}</div>`;
}
function dayCol(k) {
  const t = todayK(), past = k < t, today = k === t, P = dayParts(k);
  const label = dayShort(k), rel = relDay(k);
  let head;
  if (past) {
    const tg = P.targets.length ? `<div class="small">${P.targets.filter(x => !isOpen(x)).length} of ${P.targets.length} targets done</div>` : '';
    const open = P.open.filter(x => x.kind !== 'meeting').length; // a meeting that passed is not left open
    head = `<div class="head"><div class="date"><span class="num">${Number(k.slice(8))}</span><span class="dow">${DOW[parseD(k).getDay()]}${rel ? ' · ' + rel : ''}</span></div>${open ? `<span class="pill warn">${open} open</span>` : ''}</div>${tg}`;
    const ol = timeFirst(P.open), firstUntimed = ol.findIndex(x => !x.at);
    const body = ol.map((x, i) => (i === firstUntimed && i > 0 ? `<div class="eyebrow">No set time</div>` : '') + cardHTML(x, { meta: x.at && x.kind !== 'meeting' ? clock(x.at) : undefined })).join('');
    const doneList = P.done;
    return `<section class="col past dropcol" data-drop="day:${k}" aria-label="${label}">${head}${body}${doneList.length ? doneToggle('d' + k, doneList) : ''}<div class="dropzone">Drop to schedule on ${label}</div></section>`;
  }
  const dnum = Number(k.slice(8)), dow = DOW[parseD(k).getDay()];
  head = `<div class="head"><div class="date"><span class="num ${today ? 'today' : ''}">${dnum}</span><span class="dow">${dow}${today ? ' · Today' : rel ? ' · ' + rel : ''}</span></div><span class="small">${loadText(k)}</span></div>${meterHTML(k)}`;
  let body = '';
  for (const x of P.sched) body += cardHTML(x, x.kind === 'meeting' ? {} : { meta: clock(x.at) });
  if (P.sched.length && P.rest.length && !P.targets.length) body += `<div class="eyebrow">No set time</div>`;
  if (P.targets.length) body += `<div class="eyebrow">Targets · ${P.targets.filter(x => !isOpen(x)).length} of ${Math.max(P.targets.length, S.prefs.cap)}</div>` + P.targets.map(x => cardHTML(x, { meta: x.at && isOpen(x) ? clock(x.at) : undefined })).join('');
  if (P.rest.length) body += (P.targets.length ? `<div class="eyebrow">If there's time</div>` : '') + P.rest.map(x => cardHTML(x)).join('');
  if (!P.all.length) body += `<div class="empty">Nothing planned</div>`;
  if (P.doneNonTarget.length) body += doneToggle('d' + k, P.doneNonTarget);
  body += S.ui.adding === k ? `<input class="inline-add" id="ia-${k}" data-addto="${k}" placeholder="Task name, Enter" autocomplete="off">` : `<button class="btn addbtn" data-act="addto" data-k="${k}">Add</button>`;
  return `<section class="col dropcol ${today ? 'today' : ''}" data-drop="day:${k}" aria-label="${label}${today ? ', today' : ''}">${head}${body}<div class="dropzone">Drop to schedule on ${label}</div></section>`;
}
function periodCol(k) {
  const list = placedOn(k), open = sortList(list.filter(isOpen), 'priority'), done = list.filter(t => !isOpen(t));
  const cur = periodOf(kindOf(k), todayK()) === k, [s, e] = periodRange(k), a = parseD(s), b = parseD(e);
  const range = kindOf(k) === 'year' ? '' : `${MON[a.getMonth()]} ${a.getDate()} – ${MON[b.getMonth()]} ${b.getDate()}`;
  const mins = open.reduce((x, t) => x + (t.dur || 30), 0);
  let body = open.map(t => cardHTML(t)).join('') || `<div class="empty">Nothing placed here</div>`;
  if (done.length) body += doneToggle('p' + k, done);
  body += S.ui.adding === k ? `<input class="inline-add" id="ia-${k}" data-addto="${k}" placeholder="Task name, Enter" autocomplete="off">` : `<button class="btn addbtn" data-act="addto" data-k="${k}">Add</button>`;
  return `<section class="col dropcol ${cur ? 'today' : ''} ${k < periodOf(kindOf(k), todayK()) ? 'past' : ''}" data-drop="period:${k}" aria-label="${esc(periodLabel(k, true))}">
<div class="head"><div><b>${esc(kindOf(k) === 'week' ? periodLabel(k) : periodLabel(k, true))}</b>${cur ? ' <span class="pill">Now</span>' : ''}</div><span class="small">${open.length ? fmtDur(mins) : ''}</span></div>
${range ? `<div class="small">${range}</div>` : ''}${body}<div class="dropzone">Drop to place in ${esc(periodLabel(k, true))}</div></section>`;
}
// ── Month calendar ─────────────────────────────────────────────
// A real month: Mon–Sun grid, meetings as colour bars (titles on desktop), the day's task load as a thin bar, late days
// flagged. Tap a day to open it in Hours; drop a task on a day to schedule it. Shared by the desktop Months zoom and the phone.
function monthStats(mk) {
  const [s, e] = periodRange(mk); let meet = 0, done = 0, open = 0, mins = 0;
  for (const t of live()) { if (!t.when) continue; const inM = kindOf(t.when) === 'day' ? (t.when >= s && t.when <= e) : t.when === mk; if (!inM) continue;
    if (t.kind === 'meeting') meet++; else if (isOpen(t)) { open++; mins += t.dur || 30; } else done++; }
  return { meet, done, open, mins };
}
function monthRoll(mk) { const x = monthStats(mk), p = [];
  if (x.meet) p.push(`${x.meet} meeting${x.meet > 1 ? 's' : ''}`); if (x.done) p.push(`${x.done} done`); if (x.open) p.push(`${x.open} open · ${fmtDur(x.mins)}`);
  return p.join(' · ') || 'Nothing planned yet'; }
const meetColor = (m) => (GCOLORS.find(c => c[0] === String(m.color || '')) || GCOLORS[0])[1];
function monthHTML(mk, opts = {}) {
  const [s, e] = periodRange(mk), t = todayK(), first = parseD(s);
  let k = addDays(s, -((first.getDay() + 6) % 7)); // the Monday on or before the 1st
  let cells = '';
  for (let i = 0; i < 42; i++, k = addDays(k, 1)) {
    if (i === 35 && k > e) break; // five rows when the sixth would be all next month
    const out = k < s || k > e, P = out ? null : dayParts(k), past = k < t;
    if (out) { cells += `<div class="mcell out"><span class="dn">${Number(k.slice(8))}</span></div>`; continue; }
    const lateN = past ? P.open.filter(x => x.kind !== 'meeting').length : 0, load = Math.min(1, dayLoad(k) / workMin());
    const meets = P.meetings.slice(0, 3), more = P.meetings.length - meets.length, taskN = P.all.filter(x => x.kind !== 'meeting').length;
    cells += `<div class="mcell dropcol ${k === t ? 'today' : ''} ${past ? 'past' : ''} ${lateN ? 'late' : ''}" data-drop="day:${k}" data-act="mopen" data-k="${k}" role="button" tabindex="0" aria-label="${DOWL[parseD(k).getDay()]} ${Number(k.slice(8))}${P.all.length ? `, ${P.all.length} items` : ''}${lateN ? `, ${lateN} not done` : ''}">
<span class="dn">${Number(k.slice(8))}</span>${meets.map(m => `<i class="bar" style="background:${meetColor(m)}" title="${esc(m.title)}${m.at ? ' · ' + clock(m.at) : ''}"><span>${esc(m.title)}</span></i>`).join('')}${more > 0 ? `<i class="morebar">+${more}</i>` : ''}
${taskN ? `<span class="tn">${lateN ? `${lateN} not done` : `${taskN} task${taskN > 1 ? 's' : ''}${P.open.some(x => x.kind !== 'meeting') ? ' · ' + fmtDur(dayLoad(k)) : ''}`}</span><i class="load ${lateN ? 'late' : ''}" style="--w:${Math.round(Math.max(0.12, load) * 100)}%" title="${taskN} task${taskN > 1 ? 's' : ''} · ${loadText(k)}"></i>` : ''}</div>`;
  }
  return `<div class="mcal ${opts.mobile ? 'mob' : ''}"><div class="mdow">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<span>${d}</span>`).join('')}</div><div class="mcells">${cells}</div></div>`;
}
// Hour grids run 5 AM to 11 PM, and stretch further for anything on the shown days that starts earlier or ends later.
const HPX = 56;
const gridSpan = (days = []) => { let a = 5, b = 23;
  for (const k of days) for (const t of placedOn(k)) if (t.at) { const s = toMin(t.at) / 60; a = Math.min(a, Math.floor(s)); b = Math.max(b, Math.ceil(s + (t.dur || 30) / 60)); }
  return [Math.max(0, a), Math.min(24, b)]; };
const H0 = (days) => gridSpan(days)[0]; const H1 = (days) => gridSpan(days)[1];
function renderHours() {
  const days = [S.ui.hday, addDays(S.ui.hday, 1)], h0 = H0(days), h1 = H1(days);
  // "No set time" folds like the phone's unscheduled row, for every day at once, so a long list does not push the hours down.
  // The fold row still counts what is inside and takes drops; adding from it opens it.
  const ntOpen = !!S.ui.open.dnt; // folded until you open it, like the phone
  const ntFold = (list, k) => { const open = list.filter(isOpen).length, fin = list.length - open;
    return `<div class="ntfold"><button class="lbl" data-act="toggle" data-key="dnt" aria-expanded="${ntOpen}">No set time${list.length ? ` · ${open}${fin ? ` <span class="muted">+ ${fin} done</span>` : ''}` : ''} ${ntOpen ? I.down : I.chev}</button>${ntOpen ? '' : `<button class="plus" data-act="addto" data-k="${k}" aria-label="Add to ${dayShort(k)}">${I.plus(14, 2.2)}</button>`}</div>`; };
  const heads = days.map(k => { const P = dayParts(k), untimed = [...[...P.meetings.filter(t => !t.at), ...P.targets.filter(t => !t.at), ...P.rest].filter(isOpen), ...untimedDone(P)];
    return `<div class="hcol dropcol" data-drop="day:${k}"><div class="head" style="display:flex;justify-content:space-between;align-items:flex-end"><div class="date"><span class="num ${k === todayK() ? 'today' : ''}">${Number(k.slice(8))}</span><span class="dow">${DOW[parseD(k).getDay()]}${k === todayK() ? ' · Today' : ''}</span></div><span class="small" style="font-size:12px;color:var(--ink-2);display:flex;gap:10px;align-items:center">${loadText(k)}</span></div>
${ntFold(untimed, k)}${ntOpen || S.ui.adding === k ? untimed.map(t => cardHTML(t)).join('') : ''}${S.ui.adding === k ? `<input class="inline-add" id="ia-${k}" data-addto="${k}" placeholder="Task name, Enter" autocomplete="off">` : ntOpen ? `<button class="btn addbtn" data-act="addto" data-k="${k}">Add</button>` : ''}<div class="dropzone">Drop on ${dayShort(k)}, no time</div></div>`; }).join('');
  let gutter = ''; for (let h = h0; h < h1; h++) gutter += `<div style="height:${HPX}px">${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}</div>`;
  const grids = days.map(k => gridHTML(k, HPX, h0, h1)).join('');
  return `<div class="hours"><div class="hrow sticky"><div class="gutter"></div>${heads}</div><div class="hrow"><div class="gutter" aria-hidden="true">${gutter}</div>${grids}</div>
<div class="legend">Outlined cards are tasks, solid blocks are meetings. Click or drag on empty space to add one. Drag to move (hold at the left or right edge to turn the page a day), drag the bottom edge to change length.</div></div>`;
}
// One day's hour grid: timed blocks in lanes, the now line, and (desktop) the block being drawn. Shared by the desktop Hours zoom and the phone.
function gridHTML(k, hpx, h0, h1, opts = {}) {
    const timed = placedOn(k).filter(t => t.at && !(opts.skipOpen && isOpen(t) && t.kind !== 'meeting'));
    const lanes = layoutLanes(timed), edge = opts.edge ?? 6;
    const cards = timed.map(t => { const top = (toMin(t.at) / 60 - h0) * hpx + 1, ht = Math.max(24, Math.min((t.dur || 30) / 60, h1 - toMin(t.at) / 60) * hpx - 2), L = lanes.get(t.id);
      const style = `top:${top}px;height:${ht}px;left:calc(${edge}px + (100% - ${2 * edge}px) * ${L.i / L.n});right:auto;width:calc((100% - ${2 * edge}px) / ${L.n} - ${L.n > 1 ? 4 : 0}px)`;
      return cardHTML(t, { style, ht, mobile: opts.mobile, meta: `${clock(t.at)} – ${clock(fromMin(toMin(t.at) + (t.dur || 30)))}` }).replace('class="card', `class="card${ht < 34 ? ' short' : ''}${ht >= 80 ? ' tall' : ''}`).replace('data-tid=', `title="${esc(t.title)}" data-tid=`).replace(/<\/div>$/, '<div class="resize" data-resize="1"></div></div>'); }).join('');
    let now = ''; if (k === todayK()) { const n = new Date(), m = n.getHours() * 60 + n.getMinutes(); if (m >= h0 * 60 && m <= h1 * 60) now = `<div class="nowline" data-h0="${h0}" data-hpx="${hpx}" style="top:${(m / 60 - h0) * hpx}px"><span>Now ${clock(fromMin(m))}</span></div>`; }
    // a block being created (click or drag on empty space), with its quick-create popover
    let add = ''; const D = opts.mobile ? null : S.ui.draft;
    if (D && D.k === k) { const top = (toMin(D.at) / 60 - h0) * hpx + 1, ht = Math.max(24, D.dur / 60 * hpx - 2), gridH = (h1 - h0) * hpx;
      const below = top + ht + 230 < gridH; const end = clock(fromMin(toMin(D.at) + D.dur));
      add = `<div class="card draft ${D.kind === 'meeting' ? 'meeting' : ''}" style="${colorStyle(D)}top:${top}px;height:${ht}px"><div class="body"><span class="t">${esc(D.title) || '<span class="muted">(No title)</span>'}</span></div><span class="meta">${clock(D.at)} – ${end}</span><div class="resize" data-draftresize="1"></div></div>
<div class="qc" style="${below ? `top:${top + ht + 8}px` : `bottom:${gridH - top + 8}px`}">
<input id="qc-title" placeholder="Add title" autocomplete="off" value="${esc(D.title)}">
<div class="seg kindseg"><button data-act="qckind" data-v="task" aria-pressed="${D.kind !== 'meeting'}">Task</button><button data-act="qckind" data-v="meeting" aria-pressed="${D.kind === 'meeting'}">${I.people(15)}Meeting</button></div>
${D.kind === 'meeting' ? `<div class="swatches">${GCOLORS.map(([c, hex, name]) => `<button class="sw" data-act="qccolor" data-c="${c}" style="background:${hex}" aria-label="${name}" aria-pressed="${String(D.color || '') === c}" title="${name}"></button>`).join('')}</div>` : ''}
<div class="qc-time"><span>${dayShort(k)} · ${clock(D.at)} – ${end}</span><div class="stepper"><button aria-label="Shorter" data-act="qcdur" data-d="-15">${I.minus}</button><div>${fmtDur(D.dur)}</div><button aria-label="Longer" data-act="qcdur" data-d="15">${I.plus(16, 2.5)}</button></div></div>
<div class="qc-foot"><button class="link" data-act="qcmore">More options</button><span><button class="btn" data-act="qccancel">Cancel</button><button class="btn primary" data-act="qcsave">Save</button></span></div></div>`; }
    return `<div class="grid" data-drop="slot:${k}" data-hpx="${hpx}" data-h0="${h0}" style="height:${(h1 - h0) * hpx}px">${cards}${now}${add}</div>`;
}
function layoutLanes(list) { // side-by-side lanes for overlapping timed tasks
  const items = list.map(t => ({ id: t.id, s: toMin(t.at), e: toMin(t.at) + (t.dur || 30) })).sort((a, b) => a.s - b.s || b.e - a.e);
  const out = new Map(); let group = [], end = -1;
  const flush = () => { const lanes = []; for (const it of group) { let i = lanes.findIndex(e => e <= it.s); if (i < 0) { i = lanes.length; lanes.push(0); } lanes[i] = it.e; it.i = i; } for (const it of group) out.set(it.id, { i: it.i, n: lanes.length }); group = []; };
  for (const it of items) { if (it.s >= end && group.length) flush(); group.push(it); end = Math.max(end, it.e); }
  if (group.length) flush(); return out;
}
// Phone hours: land on the now line for today, on the start of the working day otherwise.
function scrollPhoneHours() { const mm = $('.mm'), g = $('.m .grid'); if (!mm || !g) return;
  if (S.ui.mday !== todayK()) { mm.scrollTop = 0; return; } // other days open at the top: the fold rows first, then the hours
  const n = new Date(), y = g.offsetTop - mm.offsetTop + (n.getHours() + n.getMinutes() / 60 - H0([S.ui.mday])) * MG; // now line, in list coordinates
  if (y > mm.scrollTop + 120 && y < mm.scrollTop + mm.clientHeight - 140) return; // already in view
  mm.scrollTop = Math.max(0, y - mm.clientHeight * 0.35); }
function scrollHoursToNow() { requestAnimationFrame(() => { const tl = $('.tl'); if (!tl) return; const n = new Date(); tl.scrollTop = Math.max(0, (n.getHours() - 1 - H0([S.ui.hday, addDays(S.ui.hday, 1)])) * HPX); }); }

// ── rendering: mobile ─────────────────────────────────────────
// Overdue bar: tap to review, × hides it until tomorrow (Overdue stays in the menu / lists).
function odBanner(n) { return n && S.ui.odHide !== todayK() ? `<div class="banner split"><button data-act="review"><span>${n} overdue from earlier days</span>Review</button><button class="x" data-act="odhide" aria-label="Hide until tomorrow">${I.close}</button></div>` : ''; }
// Phone Late tab: everything that slipped, grouped under the day (or week, month…) it was planned for, newest first.
// Tap a task to reschedule it in its sheet, or hold to drag it onto a day or hour.
// Late tasks grouped by the day (or week, month…) they were planned for, newest first. Phone Late tab and desktop Overdue panel.
function lateGroups(list) {
  const groups = new Map(), T = todayK();
  for (const t of list) { if (!groups.has(t.when)) groups.set(t.when, []); groups.get(t.when).push(t); }
  return [...groups.keys()].sort((a, b) => periodRange(b)[1].localeCompare(periodRange(a)[1]) || b.localeCompare(a)).map(k => {
    const items = groups.get(k).sort(order), kind = kindOf(k);
    let lbl, sub = `${items.length} task${items.length > 1 ? 's' : ''}`;
    if (kind === 'day') { const d = parseD(k), ago = Math.round((parseD(T) - d) / 864e5); lbl = relDay(k) || `${DOW[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}`; if (!relDay(k) && ago < 30) sub = `${ago} days ago · ${sub}`; }
    else lbl = periodLabel(k, true);
    return { k, kind, lbl, sub, items };
  });
}
function mLate() {
  const all = lateTasks(), list = all.filter(t => !t.pinned), pins = mPins('Late', list.length); let body = pins;
  for (const G of lateGroups(list)) {
    // Each row is a plain card: tap to open and reschedule, hold to drag it onto a day or an hour, swipe left to delete.
    body += `<div class="dayhead late" data-drop="${G.kind === 'day' ? 'day' : 'period'}:${G.k}"><b>${esc(G.lbl)}</b><span class="small">${esc(G.sub)}</span></div>`;
    body += G.items.map(t => mcard(t, { late: true })).join('');
  }
  if (!list.length && !pins) body = `<div class="empty">Nothing late. Tasks whose day has passed show up here, grouped by the day they were planned for.</div>`;
  return `<header class="mh">${mtop(`<span class="date">Late${all.length ? ' · ' + all.length : ''}</span>`)}</header><main class="mm" data-list="late">${body}</main>`;
}
function signinBanner() {
  return !S.me && S.setup && navigator.onLine ? `<button class="banner signin" data-act="settings"><span>Sign in to load your boards and sync with your computer</span>Sign in</button>` : '';
}
const MBAR = [['inbox', 'Inbox'], ['late', 'Late'], ['hours', 'Hours'], ['days', 'Days'], ['weeks', 'Weeks'], ['months', 'Months'], ['quarters', 'Quarters'], ['years', 'Years'], ['horizons', 'Horizons']];
// Late = open tasks whose day or period has passed. Meetings that passed are not late, they just happened.
const lateTasks = () => overdueTasks().filter(t => t.kind !== 'meeting');
const MG = 56; // px per hour on the phone grid
// The view bar starts at Inbox. It slides only as far as needed to show the current tab fully, never centring it
// (centring pushed Inbox off the left edge on open).
function keepTabInView() {
  const bar = $('.mbar'), cur = bar?.querySelector('[aria-current]'); if (!cur) return;
  const pad = 16, right = cur.offsetLeft + cur.offsetWidth + pad;
  if (right <= bar.clientWidth) { bar.scrollLeft = 0; return; }
  const left = cur.offsetLeft - pad; let x = bar.scrollLeft;
  if (right > x + bar.clientWidth) x = right - bar.clientWidth; // reveal its right edge
  if (left < x) x = left; // ...without hiding its left edge
  bar.scrollLeft = x;
}
function renderMobile() {
  const tab = S.ui.mtab, n = inboxCount(), nl = lateTasks().length;
  if (['days', 'weeks', 'months', 'quarters', 'years', 'horizons'].includes(tab)) S.ui.mzoom = tab;
  let main = tab === 'inbox' ? mInbox() : tab === 'late' ? mLate() : tab === 'board' ? mBoards() : tab === 'habits' ? mHabits() : tab === 'hours' ? mHours() : mPlan();
  const sb = (runPill(true) || '') + (signinBanner() || (!navigator.onLine ? `<div class="banner off"><span>Offline · changes are saved here and sync when you’re back</span></div>` : ''));
  if (sb) main = main.replace('<main class="mm"', `<div style="padding:10px 16px 0">${sb}</div><main class="mm"`);
  // One ribbon with every view; it scrolls sideways and the current tab is kept in view after each render.
  const bar = MBAR.map(([k, l]) => `<button data-tab="${k}" ${tab === k ? 'aria-current="page"' : ''}>${l}${k === 'inbox' && n ? `<span class="n">${n > 99 ? '99+' : n}</span>` : k === 'late' && nl ? `<span class="n late">${nl > 99 ? '99+' : nl}</span>` : ''}</button>`).join('');
  return `<div class="m">${main}<button class="fab" aria-label="Add a task" data-act="capture">${I.plus(28, 2.4)}</button>
<nav class="mbar" aria-label="Views">${bar}</nav></div>`;
}
const mcard = (t, o = {}) => cardHTML(t, { mobile: true, ...o });
// Top row of every phone screen: menu (boards, review, settings) · title · actions.
const mtop = (title, right = '') => `<div class="mtop"><button class="plain" aria-label="Menu" data-act="menu">${I.grid}</button><div class="ttl">${title}</div><div class="acts">${right}</div></div>`;
function weekStrip(k) {
  const t = todayK(), mon = weekStart(isoWeek(k)); let h = '';
  for (let i = 0; i < 7; i++) { const kk = addDays(mon, i), P = dayParts(kk), lateN = kk < t ? P.open.filter(x => x.kind !== 'meeting').length : 0, late = !!lateN; // past meetings are not "not done"
    h += `<button data-act="mday" data-k="${kk}" aria-pressed="${kk === k}" class="${kk === t ? 'today' : ''}" aria-label="${DOWL[parseD(kk).getDay()]} ${Number(kk.slice(8))}${kk === t ? ', today' : ''}${late ? `, ${lateN} not done` : ''}"><span class="dw">${DOW[parseD(kk).getDay()][0]}</span><span class="dn">${Number(kk.slice(8))}</span><i class="${late ? 'late' : P.all.length ? 'has' : ''}"></i></button>`; }
  return `<div class="wstrip" data-swipe="week">${h}</div>`;
}
function mHours() {
  const k = S.ui.mday, t = todayK(), past = k < t, P = dayParts(k), d = parseD(k);
  const late = past ? P.open.filter(x => x.kind !== 'meeting').sort(order) : []; // meetings that passed are not "not done"
  const done = (past ? P.done : P.doneNonTarget).filter(x => !x.at || past);
  let body = '';
  // Everything that is not on the grid folds into one line each, so the hours get the screen.
  if (past) { const open = !S.ui.open.mlate; // past days open unfolded: you came here to pull things forward
    if (late.length) body += `<div class="foldrow late"><button class="lbl" data-act="toggle" data-key="mlate" aria-expanded="${open}">${late.length} not done ${open ? I.down : I.chev}</button></div>`; // move one by dragging it, or open it and Remove date
    if (open) body += late.map(x => mcard(x, { late: true, meta: x.at ? clock(x.at) : undefined })).join('');
    if (done.length) body += mDoneToggle('d' + k, done);
  } else {
    const untimed = [...P.meetings.filter(x => !x.at), ...P.targets, ...P.rest].filter(isOpen), fin = untimedDone(P), open = !!S.ui.open.mun;
    const lbl = untimed.length ? `${untimed.length} unscheduled${fin.length ? ` · ${fin.length} done` : ''}` : fin.length ? `No time set · ${fin.length} done` : 'Add a task';
    const hab = k === t ? habitsDue(k) : [], hopen = !!S.ui.open.mhab;
    body += `<div class="foldrow"><button class="lbl" data-act="toggle" data-key="mun" aria-expanded="${open}">${lbl} ${open ? I.down : I.chev}</button>${hab.length ? habFold(k, hab, hopen) : ''}</div>`;
    if (hab.length && hopen) body += `<div class="hrow inbody">${hab.map(h => hTile(h, k)).join('')}</div>`;
    if (open) { body += `<div class="qadd"><span class="box" aria-hidden="true"></span><input class="inline-add" id="ia-${k}" data-addto="${k}" placeholder="Add…" aria-label="Add a task to ${relDay(k) || dayShort(k)}" autocomplete="off" enterkeyhint="done"></div>`;
      body += untimed.map(x => mcard(x)).join('') + fin.map(x => mcard(x)).join(''); }
  }
  const h0 = H0([k]), h1 = H1([k]); let gutter = ''; for (let h = h0; h < h1; h++) gutter += `<div style="height:${MG}px">${h % 12 || 12}${h < 12 ? 'am' : 'pm'}</div>`;
  body += `<div class="hgrid"><div class="gutter" aria-hidden="true">${gutter}</div>${gridHTML(k, MG, h0, h1, { mobile: true, edge: 3, skipOpen: past })}</div>`;
  const title = `<button class="tdy ${k === t ? 'cur' : ''}" data-act="mtoday" ${k === t ? 'aria-current="date"' : ''}>Today</button><span class="date">${MON[d.getMonth()]} ${d.getDate()}, ${DOW[d.getDay()]}</span>`;
  const right = `<button class="plain" aria-label="In review" data-act="summary" data-k="${k}">${I.chart}</button><button class="plain" data-sync aria-label="Sync status" data-act="settings"></button>`;
  return `<header class="mh hours">${mtop(title, right)}${weekStrip(k)}</header>
<main class="mm" data-list="hours" data-swipe="day" data-k="${k}">${body}</main>`;
}
function mDoneToggle(key, done) {
  const open = S.ui.open[key];
  return `<button class="showmore" style="text-decoration:none;color:var(--ink-2)" data-act="toggle" data-key="${key}">Done · ${done.length} ${open ? '▴' : '▾'}</button>${open ? sortList(done).map(t => mcard(t)).join('') : ''}`;
}
function mPlan() {
  const z = S.ui.mzoom; let body = '';
  const head = (k, label, extra) => `<div class="dayhead" data-drop="${kindOf(k) === 'day' ? 'day' : 'period'}:${k}"><b>${esc(label)}</b>${extra}<button class="plain" aria-label="Add to ${esc(label)}" data-act="capture" data-k="${k}">${I.plus(22)}</button></div>`;
  const items = (k, list) => { const key = 'm' + k, lim = S.ui.open[key] ? 999 : 3; let s = list.slice(0, lim).map(t => mcard(t, { meta: t.at && isOpen(t) && t.kind !== 'meeting' ? clock(t.at) : undefined })).join('');
    if (list.length > lim) s += `<button class="showmore" data-act="toggle" data-key="${key}">Show ${list.length - lim} more</button>`; return s; };
  if (z === 'horizons') { // the day and every horizon it sits in, stacked
    const d = S.ui.manchor, P = dayParts(d), dl = [...P.sched.filter(isOpen), ...P.targets.filter(isOpen), ...P.rest];
    body += head(d, `${relDay(d) || DOWL[parseD(d).getDay()]}, ${MON[parseD(d).getMonth()]} ${parseD(d).getDate()}`, `<span class="small">${P.all.length ? loadText(d) : 'Nothing planned'}</span>`) + items(d, dl);
    for (const kind of ['week', 'month', 'quarter', 'year']) { const k = periodOf(kind, d), list = sortList(placedOn(k).filter(isOpen), 'priority');
      const lbl = kind === 'week' ? 'This week' : kind === 'month' ? MONL[parseD(d).getMonth()] : periodLabel(k, true), range = kind === 'week' ? periodLabel(k, true).split(' · ')[1] || '' : '';
      body += head(k, lbl, `<span class="small">${range ? esc(range) + ' · ' : ''}${list.length ? list.length + ' task' + (list.length > 1 ? 's' : '') : 'Nothing placed'}</span>`) + items(k, list); }
  } else if (z === 'days') {
    for (let i = 0; i < 14; i++) { const k = addDays(S.ui.manchor, i), P = dayParts(k), past = k < todayK(), list = past ? timeFirst(P.open.filter(x => x.kind !== 'meeting')) : [...P.sched.filter(isOpen), ...P.targets.filter(isOpen), ...P.rest];
      const isT = k === todayK(); const load = past ? (list.length ? `${list.length} not done` : P.all.length ? 'Done' : '') : P.all.length ? loadText(k) : 'Nothing planned';
      body += head(k, dayShort(k), `${isT ? '<span class="pill">Today</span>' : ''}<span class="small">${load}</span>`) + (past ? list.map(t => mcard(t, { late: true, meta: t.at ? clock(t.at) : undefined })).join('') : items(k, list)); }
  } else if (z === 'months') {
    const k = periodOf('month', S.ui.manchor), list = sortList(placedOn(k).filter(isOpen), 'priority');
    body += monthHTML(k, { mobile: true });
    body += `<div class="small mroll">${esc(monthRoll(k))}</div>`;
    body += head(k, 'This month', `<span class="small">${list.length ? list.length + ' task' + (list.length > 1 ? 's' : '') : 'Nothing placed'}</span>`) + items(k, list);
  } else {
    const kind = { weeks: 'week', months: 'month', quarters: 'quarter', years: 'year' }[z];
    let k = periodOf(kind, S.ui.manchor);
    for (let i = 0; i < 8; i++, k = shiftPeriod(k, 1)) { const list = sortList(placedOn(k).filter(isOpen), 'priority');
      const [lbl, range] = kind === 'week' ? periodLabel(k, true).split(' · ') : [periodLabel(k, true), ''];
      const count = list.length ? list.length + ' task' + (list.length > 1 ? 's' : '') : 'Nothing placed';
      body += head(k, lbl, `<span class="small">${range ? esc(range) + ' · ' : ''}${count}</span>`) + items(k, list); }
  }
  const md = parseD(S.ui.manchor), name = z === 'months' ? `${MONL[md.getMonth()]} ${md.getFullYear()}` : (MBAR.find(x => x[0] === z)?.[1] || 'Plan');
  const right = `<button class="plain" aria-label="Earlier" data-act="mprev">${I.left.replace(/16/g, '20')}</button><button class="tb" data-act="mtoday">Today</button><button class="plain" aria-label="Later" data-act="mnext">${I.right.replace(/16/g, '20')}</button>`;
  return `<header class="mh">${mtop(`<span class="date">${name}</span>`, right)}</header>
<main class="mm" style="gap:6px;padding-top:4px" data-list="plan" ${z === 'months' ? 'data-swipe="month"' : ''}>${body}</main>`;
}
function mBoards() {
  const b = S.ui.board ? S.boards.get(S.ui.board) : null;
  if (b && !b.del) {
    const all = boardTasks(b.id), open = all.filter(t => isOpen(t) && !t.pinned), done = all.filter(t => !isOpen(t)), secs = [''].concat(b.sections || []);
    const pins = mPins(b.name, open.length); let body = pins;
    for (const s of secs) {
      const list = sortList(open.filter(t => (t.section || '') === s || (s === '' && t.section && !(b.sections || []).includes(t.section))), 'manual');
      if (s === '' && !list.length) continue;
      const key = 's' + b.id + s, closed = S.ui.open[key];
      if (s) body += `<button class="sec eyebrow" data-act="toggle" data-key="${key}" aria-expanded="${!closed}">${esc(s)} · ${list.length} ${closed ? '▸' : '▾'}</button>`;
      if (!closed) body += capped('m' + b.id + s, list, t => mcard(t, { sched: !!t.when, meta: t.when ? whenText(t) : undefined }));
    }
    if (!open.length && !pins) body += `<div class="empty">Nothing on this board yet. Tap + to add a task.</div>`;
    if (done.length) body += mDoneToggle('b' + b.id, done);
    return `<header class="mh">${mtop(`<span class="date">${esc(b.name)}</span>`, `<button class="plain" aria-label="Edit board" data-act="editboard" data-bid="${b.id}">${I.more}</button>`).replace('data-act="menu"', 'data-act="boardsback" aria-label="Back"').replace(I.grid, I.left.replace(/16/g, '22'))}</header>
<main class="mm" data-list="board">${body}</main>`;
  }
  return `<header class="mh">${mtop('<span class="date">Boards</span>', `<button class="tb" data-act="newboard">New board</button>`)}</header><main class="mm" style="gap:0">${boardRows()}</main>`;
}
const boardRows = () => boardsSorted().map((x, i) => `<button class="rowlink" data-act="openboard" data-bid="${x.id}"><i class="bdot b${i % 4}"></i><span>${esc(x.name)}</span><span class="n">${boardTasks(x.id).filter(isOpen).length}</span>${I.chev}</button>`).join('') || '<div class="empty">No boards yet. A board holds the tasks for one project or area.</div>';
// The grid-icon menu: boards, then the things that are not a view.
function menuSheet() {
  openSheet(`<div class="grab"></div><div class="sheettitle" style="display:flex;justify-content:space-between;align-items:center">Boards<button class="link" style="font-size:14px" data-act="newboard">New board</button></div>
<div class="rows">${boardRows()}</div>
<div class="rows" style="margin-top:14px"><button class="rowlink" data-act="openhabits"><span>Habits</span><span class="n">${habitsList().length || ''}</span>${I.chev}</button><button class="rowlink" data-act="summary" data-k="${todayK()}"><span>In review</span><span class="n"></span>${I.chev}</button><button class="rowlink" data-act="settings"><span>Settings</span><span class="n" data-sync></span>${I.chev}</button></div>`, { menu: true });
}
// Phone: the Pinned group that leads Inbox, Late and each board.
const mPins = (label, n) => { const pins = byTag(sortList(pinnedTasks(), S.ui.sort)); return pins.length ? `<div class="pingroup"><div class="pinhead">${I.pin(12)}Pinned · ${pins.length}</div><div class="stack">${pins.map(t => mcard(t, { meta: t.when ? whenText(t) : undefined })).join('')}</div></div>${n ? `<div class="pinhead rest">${esc(label)} · ${n}</div>` : ''}` : ''; };
function mInbox() {
  const list = byTag(sortList(inboxTasks(), S.ui.sort)), pins = byTag(sortList(pinnedTasks(), S.ui.sort));
  let body = mPins('Inbox', list.length);
  body += capped('minbox', list, t => mcard(t)) || (pins.length ? '' : `<div class="empty">${S.ui.tagFilter ? 'Nothing in Inbox with this tag.' : 'Inbox is empty. Tap + to capture what’s on your mind.'}</div>`);
  if (list.length && !(S.ui.hintSeen ??= store.get('hintSeen', false))) body += `<div class="empty" style="margin-top:12px">Swipe right to finish, left to delete. Hold to drag it onto a day or hour.</div>`;
  if (S.ui.q) body = searchResults(true);
  return `<header class="mh">${mtop(`<span class="date">${S.ui.q ? 'Search' : `Inbox${list.length + pins.length ? ' · ' + (list.length + pins.length) : ''}`}</span>`)}${searchBox('mq')}</header><main class="mm" data-list="inbox">${body}</main>`;
}

// ── habits (v86) ──────────────────────────────────────────────
// A habit is its own record kind. Each day's progress is a field on the habit named "d" + day key (d2026-12-30: 5),
// so logs from two devices merge field by field like everything else. Habits are not tasks: they never count toward
// Inbox or Late, and a missed day just shows as a gap.
const HCOLORS = [['blue', '#60A5FA'], ['green', '#4ADE80'], ['purple', '#C084FC'], ['amber', '#F5B04A'], ['red', '#F87171'], ['teal', '#2DD4BF'], ['pink', '#F472B6'], ['grey', '#9CA3AF']];
const hColor = (c) => (HCOLORS.find(x => x[0] === c) || HCOLORS[0])[1];
const HEMOJI = ['☕', '🍺', '🍬', '🚬', '📱', '💧', '🏋️', '🏃', '🚶', '📖', '🧘', '🥗', '💊', '🛏️', '✍️', '🎸', '🍷', '📵', '🙏', '🧹', '☀️', '🦷', '🧠', '💰', '❤️'];
const HDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'], HDAYL = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HCHECK = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.5l2.3 2.3L9.6 3.8"/></svg>`;
const habitsAll = () => [...S.habits.values()].filter(h => !h.del).sort((a, b) => (a.o ?? 0) - (b.o ?? 0));
const habitsList = () => habitsAll().filter(h => !h.archived);
const hTarget = (h) => !h.goal || h.goal === 'once' ? 1 : Math.max(1, Number(h.target) || 1);
const hVal = (h, k) => Number(h['d' + k] || 0);
const hMet = (h, k) => isLim(h) ? !hLim(h, k).over.length : hVal(h, k) >= hTarget(h);
const hDow = (k) => (parseD(k).getDay() + 6) % 7; // Monday = 0
// Limits (v87): "no more than" caps per day, ISO week and calendar month; 0 means no cap. A day is a success when every cap
// holds as of that day. Limits are never "done" during the day, so they stay visible and never count toward the done total.
const isLim = (h) => h.goal === 'limit';
function hSum(h, a, b) { let n = 0; for (let d = a; d <= b; d = addDays(d, 1)) n += hVal(h, d); return n; }
function hLim(h, k) { // totals and caps as of day k
  const wk = weekStart(isoWeek(k)), mo = periodRange(periodOf('month', k))[0];
  const L = [['day', hVal(h, k), Number(h.limDay) || 0], ['week', hSum(h, wk, k), Number(h.limWeek) || 0], ['month', hSum(h, mo, k), Number(h.limMonth) || 0]].filter(x => x[2] > 0);
  const over = L.filter(x => x[1] > x[2]), left = L.length ? Math.min(...L.map(x => x[2] - x[1])) : Infinity, tight = L.slice().sort((a, b) => (a[2] - a[1]) - (b[2] - b[1]))[0];
  return { L, over, left, tight, ratio: L.length ? Math.max(...L.map(x => x[1] / x[2])) : 0 };
}
// Two-week grid for a limit shows how much was logged: empty = none, light = some, full = at a cap, red = over.
const hLimCell = (h, d) => { const v = hVal(h, d); if (!v) return ''; const x = hLim(h, d); return x.over.length ? 'over' : x.left === 0 ? 'on' : 'part'; };
const hCreated = (h) => (h.created || '').slice(0, 10) || '0000';
function hMonthCount(h, k, upTo = true) { const [a, b] = periodRange(periodOf('month', k)); let n = 0; for (let d = a; d <= b; d = addDays(d, 1)) { if (upTo && d > k) break; if (hMet(h, d)) n++; } return n; }
function hWeekCount(h, k, upTo = true) { const mon = weekStart(isoWeek(k)); let n = 0; for (let i = 0; i < 7; i++) { const d = addDays(mon, i); if (upTo && d > k) break; if (hMet(h, d)) n++; } return n; }
// Due on a day: every day; on its chosen weekdays; or, for "N times a week", every day until the week's N are done.
function hDue(h, k) {
  if (isLim(h)) return true;
  if (h.freq === 'days') return (h.days || []).includes(hDow(k));
  if (h.freq === 'week') return hMet(h, k) || hWeekCount(h, k) < (h.per || 3);
  if (h.freq === 'month') return hMet(h, k) || hMonthCount(h, k) < (h.per || 12);
  return true;
}
const habitsDue = (k) => habitsList().filter(h => hDue(h, k));
function hStreak(h) {
  const t = todayK();
  if (h.freq === 'month') { const per = h.per || 12; let n = 0, mk = periodOf('month', t); if (hMonthCount(h, t, false) >= per) n++; mk = shiftPeriod(mk, -1);
    while (n < 120 && hMonthCount(h, periodRange(mk)[1], false) >= per) { n++; mk = shiftPeriod(mk, -1); } return n; }
  if (h.freq === 'week') { const per = h.per || 3; let n = 0, wk = isoWeek(t); if (hWeekCount(h, t, false) >= per) n++; wk = shiftPeriod(wk, -1);
    while (n < 300 && hWeekCount(h, periodRange(wk)[1], false) >= per) { n++; wk = shiftPeriod(wk, -1); } return n; }
  if (isLim(h)) { let n = 0, d = t; for (let i = 0; i < 1000 && d >= hCreated(h); i++, d = addDays(d, -1)) { if (!hMet(h, d)) break; n++; } return n; }
  let n = 0, d = hMet(h, t) ? t : addDays(t, -1);
  for (let i = 0; i < 1000; i++, d = addDays(d, -1)) { if (h.freq === 'days' && !(h.days || []).includes(hDow(d))) continue; if (!hMet(h, d)) break; n++; }
  return n;
}
const hUnit = (h) => h.goal === 'min' ? 'min' : h.goal === 'count' ? (hTarget(h) === 1 ? 'time' : 'times') : '';
const PER = { day: 'today', week: 'this week', month: 'this month' };
function hLabel(h, k) { const v = hVal(h, k), g = hTarget(h);
  if (isLim(h)) { const x = hLim(h, k); if (x.over.length) return `${v} · over ${x.over[0][0] === 'day' ? 'today' : x.over[0][0]}`; return x.left === Infinity ? `${v}` : `${v} · ${x.left} left`; }
  return h.goal === 'count' ? `${v}/${g}` : h.goal === 'min' ? `${v}/${g} min` : v ? 'Done' : ''; }
function hSched(h) {
  if (isLim(h)) { const c = [['limDay', 'a day'], ['limWeek', 'a week'], ['limMonth', 'a month']].filter(([f]) => Number(h[f]) > 0).map(([f, l]) => `${h[f]} ${l}`); return c.length ? 'Max ' + c.join(' · ') : 'Count only'; }
  const goal = h.goal === 'count' || h.goal === 'min' ? `${hTarget(h)} ${hUnit(h)}` : '';
  const when = h.freq === 'days' ? ((h.days || []).length ? (h.days || []).slice().sort().map(i => HDAYL[i]).join(', ') : 'No days picked') : h.freq === 'week' ? `${h.per || 3} times a week` : h.freq === 'month' ? `${h.per || 12} times a month` : 'Every day';
  return [goal, when].filter(Boolean).join(' · ');
}
function hStat(h) {
  const t = todayK();
  if (isLim(h)) { const x = hLim(h, t); if (x.over.length) return `Over ${x.over[0][0] === 'day' ? 'today' : 'this ' + x.over[0][0]}`; const w = x.L.find(y => y[0] === 'week'), m = x.L.find(y => y[0] === 'month');
    return [w ? `Week ${w[1]}/${w[2]}` : '', m ? `Month ${m[1]}/${m[2]}` : ''].filter(Boolean).join(' · ') || `${hVal(h, t)} today`; }
  if (h.freq === 'week') { const n = hWeekCount(h, t, false), per = h.per || 3; return n >= per ? 'Done this week' : `${n} of ${per} this week`; }
  if (h.freq === 'month') { const n = hMonthCount(h, t, false), per = h.per || 12, s = hStreak(h); return n >= per ? `Done this month${s >= 2 ? ` · 🔥 ${s}` : ''}` : `${n} of ${per} this month`; }
  const s = hStreak(h); return s >= 2 ? `🔥 ${s}` : hMet(h, t) ? 'Done today' : '';
}
function hRing(h, k, s = 36) {
  if (isLim(h)) { const x = hLim(h, k), r = s / 2 - 2.5, L = 2 * Math.PI * r, p = Math.min(1, x.ratio), st = x.over.length ? ' over' : x.left === 0 ? ' atcap' : '';
    return `<span class="hring lim${st}" style="--hc:${hColor(h.color)};width:${s}px;height:${s}px"><svg viewBox="0 0 ${s} ${s}" aria-hidden="true"><circle class="trk" cx="${s / 2}" cy="${s / 2}" r="${r}"/>${p > 0 ? `<circle class="arc" cx="${s / 2}" cy="${s / 2}" r="${r}" stroke-dasharray="${(L * p).toFixed(1)} ${L.toFixed(1)}"/>` : ''}</svg><span class="he" style="font-size:${Math.round(s * 0.44)}px">${esc(h.emoji || '•')}</span></span>`; }
  const v = hVal(h, k), p = Math.min(1, v / hTarget(h)), r = s / 2 - 2.5, L = 2 * Math.PI * r;
  return `<span class="hring${p >= 1 ? ' full' : ''}" style="--hc:${hColor(h.color)};width:${s}px;height:${s}px"><svg viewBox="0 0 ${s} ${s}" aria-hidden="true"><circle class="trk" cx="${s / 2}" cy="${s / 2}" r="${r}"/>${p > 0 && p < 1 ? `<circle class="arc" cx="${s / 2}" cy="${s / 2}" r="${r}" stroke-dasharray="${(L * p).toFixed(1)} ${L.toFixed(1)}"/>` : ''}</svg><span class="he" style="font-size:${Math.round(s * 0.44)}px">${p >= 1 ? HCHECK : esc(h.emoji || '•')}</span></span>`;
}
const hTile = (h, k) => `<button class="htile" data-act="hlog" data-hid="${h.id}" data-k="${k}" aria-label="${esc(h.name)}${hLabel(h, k) ? ': ' + hLabel(h, k) : ''}">${hRing(h, k)}<span class="hn">${esc(h.name)}</span><span class="hv">${hLabel(h, k) || 'Tap'}</span></button>`;
// Phone: the row under the week strip on today. Shrinks to one line once everything due is done.
// Phone: the right end of today's "unscheduled" line. Says how many habits are done; tap to open the rings below it.
function habFold(k, hs, open) {
  const goals = hs.filter(h => !isLim(h)), n = goals.filter(h => hMet(h, k)).length, over = hs.some(h => isLim(h) && hLim(h, k).over.length);
  const txt = goals.length ? `Habits · ${n} of ${goals.length}` : `Habits · ${hs.length}`;
  return `<button class="lbl hfold${goals.length && n === goals.length ? ' alldone' : ''}" data-act="toggle" data-key="mhab" aria-expanded="${open}">${over ? '<i class="hover"></i>' : ''}${txt} ${open ? I.down : I.chev}</button>`;
}
// Computer: a short checklist at the top of the lists panel.
function deskHabits() {
  const k = todayK(), hs = habitsDue(k), gs = hs.filter(h => !isLim(h)), n = gs.filter(h => hMet(h, k)).length;
  const fold = !!S.ui.dhfold && hs.length;
  return `<div class="navhead">${hs.length ? `<button class="eyebrow hfoldbtn" data-act="dhfold" aria-expanded="${!fold}">${I.down}Habits today${gs.length ? ` · ${n} of ${gs.length}` : ''}</button>` : '<span class="eyebrow">Habits today</span>'}<button class="link" data-act="openhabits">${habitsList().length ? 'Manage' : '+ New habit'}</button></div>${hs.length && !fold ? `<div class="navgroup dhabits">${hs.map(h => `<button class="navrow dhab" data-act="hlog" data-hid="${h.id}" data-k="${k}" title="Right-click to adjust">${hRing(h, k, 24)}<span class="lbl">${esc(h.name)}</span><span class="n">${hLabel(h, k)}</span></button>`).join('')}</div>` : ''}`;
}
// One tap: a yes/no habit toggles, minutes fill to the goal (tap again to clear), a count goes up by one.
function hTap(id, k) {
  const h = S.habits.get(id); if (!h) return; const v = hVal(h, k), g = hTarget(h);
  const nv = h.goal === 'count' || isLim(h) ? v + 1 : v >= g ? 0 : g;
  put('habit', id, { ['d' + k]: nv }); render();
  const after = S.habits.get(id); if (isLim(h)) { const x = hLim(after, k); toast(x.over.length ? `${h.name} · ${nv} today · over your ${x.over.map(o => o[0] === 'day' ? 'daily' : o[0] + 'ly').join(' and ')} limit` : `${h.name} · ${nv} today${x.left !== Infinity ? ` · ${x.left} left ${PER[x.tight[0]]}` : ''}`, true); return; }
  toast(nv === 0 ? `${h.name} cleared` : `${h.name}${h.goal === 'count' ? ` · ${hLabel(after, k)}` : hMet(after, k) ? ' · done' : ''}`, true);
}
function hAdjSheet(id, k) {
  const h = S.habits.get(id); if (!h) return; const v = hVal(h, k), step = h.goal === 'min' ? 5 : 1;
  openSheet(`<div class="grab"></div><div style="display:flex;align-items:center;gap:12px">${hRing(h, k, 44)}<div style="display:flex;flex-direction:column;gap:2px"><div class="sheettitle">${esc(h.name)}</div><div style="font-size:13px;color:var(--ink-2)">${k === todayK() ? 'Today' : esc(dayShort(k))} · ${esc(hSched(h))}</div></div></div>
${isLim(h) ? `<div class="hlimsum">${hLim(h, k).L.map(([p, n, c]) => `<div class="${n > c ? 'over' : ''}"><b>${n}</b><span>of ${c} ${PER[p]}</span></div>`).join('') || `<div><b>${v}</b><span>${k === todayK() ? 'today' : ''}</span></div>`}</div>` : ''}
${h.goal === 'count' || h.goal === 'min' || isLim(h) ? `<div class="stepper hstep"><button aria-label="Less" data-act="hadj" data-hid="${id}" data-k="${k}" data-d="-${step}">${I.minus}</button><div>${v} ${h.goal === 'min' ? 'min' : ''}</div><button aria-label="More" data-act="hadj" data-hid="${id}" data-k="${k}" data-d="${step}">${I.plus(18, 2.5)}</button></div>`
    : `<button class="bigbtn${v ? '' : ' dark'}" data-act="hadj" data-hid="${id}" data-k="${k}" data-set="${v ? 0 : 1}">${v ? 'Mark not done' : 'Mark done'}</button>`}
<div class="foot"><button class="link" style="font-size:14px" data-act="edithabit" data-hid="${id}">Edit habit</button><button class="bigbtn dark" style="padding:0 20px" data-act="close">Done</button></div>`, { id: 'hadj:' + id, hadj: id });
}
function habitsBody() {
  const hs = habitsList(), arch = habitsAll().filter(h => h.archived), t = todayK(), days = Array.from({ length: 14 }, (_, i) => addDays(t, i - 13));
  const item = (h) => `<button class="hitem" data-act="edithabit" data-hid="${h.id}"><span class="hi-top"><span class="hemo">${esc(h.emoji || '•')}</span><span class="hi-txt"><b>${esc(h.name)}</b><span>${esc(hSched(h))}</span></span><span class="hi-st">${esc(hStat(h))}</span></span><span class="h14" style="--hc:${hColor(h.color)}">${days.map(d => `<i class="${isLim(h) ? hLimCell(h, d) : hMet(h, d) ? 'on' : hVal(h, d) ? 'part' : ''}${d === t ? ' now' : ''}" title="${esc(dayShort(d))}${hLabel(h, d) ? ': ' + hLabel(h, d) : ''}"></i>`).join('')}</span></button>`;
  let s = hs.length ? `<div class="hhead"><span>Last 2 weeks</span><span>${esc(dayShort(days[0]))} – ${esc(dayShort(t))}</span></div>${hs.map(item).join('')}`
    : `<div class="empty">No habits yet. Add one, like drinking water or reading 20 minutes, and it shows up on today for one-tap logging.</div>`;
  if (arch.length) { const open = S.ui.open.harch; s += `<button class="showmore harch" data-act="toggle" data-key="harch">Archived · ${arch.length} ${open ? '▴' : '▾'}</button>${open ? arch.map(item).join('') : ''}`; }
  return s;
}
function mHabits() {
  return `<header class="mh">${mtop('<span class="date">Habits</span>', `<button class="tb" data-act="newhabit">New</button>`).replace('data-act="menu"', 'data-act="habitsback" aria-label="Back"').replace(I.grid, I.left.replace(/16/g, '22'))}</header>
<main class="mm hpage" data-list="habits">${habitsBody()}</main>`;
}
const habitsSheet = () => openSheet(`<div class="grab"></div><div class="sheettitle" style="display:flex;justify-content:space-between;align-items:center">Habits<button class="link" style="font-size:14px" data-act="newhabit">+ New habit</button></div><div class="hpage">${habitsBody()}</div>`, { habits: true });
function openHabits() {
  if (isDesk()) { habitsSheet(); return; }
  if (sheetState) removeSheetDom(); if (S.ui.mtab !== 'habits') S.ui.mprev = S.ui.mtab === 'board' ? 'hours' : S.ui.mtab; S.ui.mtab = 'habits';
  if (history.state?.hz !== 'habits') history.pushState({ hz: 'habits' }, ''); render(); $('.mm').scrollTop = 0;
}
// New / edit habit. The sheet edits a draft; Save writes it.
function habitSheet(id, draft) {
  const h = id ? S.habits.get(id) : null;
  const d = draft || (h ? { name: h.name, emoji: h.emoji || '', color: h.color || 'blue', freq: h.freq || 'day', days: h.days || [0, 1, 2, 3, 4], per: h.per || 3, goal: h.goal || 'once', target: h.target || 1, remind: h.remind || '', limDay: h.limDay ?? 3, limWeek: h.limWeek ?? 0, limMonth: h.limMonth ?? 0 }
    : { name: '', emoji: '💧', color: HCOLORS[habitsAll().length % HCOLORS.length][0], freq: 'day', days: [0, 1, 2, 3, 4], per: 3, goal: 'once', target: 1, remind: '', limDay: 3, limWeek: 0, limMonth: 0 });
  const seg = (act, opts, cur) => `<div class="seg">${opts.map(([v, l]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${cur === v}">${l}</button>`).join('')}</div>`;
  const stepper = (act, val, unit) => `<div class="hstep2"><div class="stepper"><button aria-label="Less" data-act="${act}" data-d="-1">${I.minus}</button><div>${val}</div><button aria-label="More" data-act="${act}" data-d="1">${I.plus(18, 2.5)}</button></div><span>${unit}</span></div>`;
  const today = todayK();
  openSheet(`<div class="grab"></div><div class="sheettitle">${h ? 'Edit habit' : 'New habit'}</div>
<div class="field"><label class="eyebrow" for="hname">Name</label><input id="hname" value="${esc(d.name)}" placeholder="e.g. Drink water" ${h ? '' : 'autofocus'} autocomplete="off" enterkeyhint="done"></div>
<div class="grp"><div class="eyebrow">Icon</div><div class="emopick">${HEMOJI.map(e => `<button data-act="hemoji" data-e="${e}" aria-pressed="${d.emoji === e}">${e}</button>`).join('')}</div></div>
<div class="grp"><div class="eyebrow">Colour</div><div class="swatches">${HCOLORS.map(([c, hex]) => `<button class="sw" data-act="hcolor" data-c="${c}" style="background:${hex}" aria-label="${c}" aria-pressed="${d.color === c}"></button>`).join('')}</div></div>
<div class="grp"><div class="eyebrow">Type</div>${seg('hgoal', [['once', 'Just do it'], ['count', 'Count'], ['min', 'Minutes'], ['limit', 'Limit']], d.goal)}
${d.goal === 'count' ? stepper('htarget', d.target, d.target === 1 ? 'time' : 'times') : d.goal === 'min' ? stepper('htarget', d.target, 'minutes') : ''}
${d.goal === 'limit' ? `<div class="small" style="color:var(--ink-3);margin-top:6px">Tap once each time (one coffee, one drink). Set any of the caps below; leave one at No limit to skip it.</div>${[['limDay', 'a day'], ['limWeek', 'a week'], ['limMonth', 'a month']].map(([f, l]) => `<div class="hstep2"><div class="stepper"><button aria-label="Less" data-act="hlim" data-f="${f}" data-d="-1">${I.minus}</button><div>${d[f] || '–'}</div><button aria-label="More" data-act="hlim" data-f="${f}" data-d="1">${I.plus(18, 2.5)}</button></div><span>${d[f] ? `max ${l}` : `No limit ${l}`}</span></div>`).join('')}` : ''}</div>
${d.goal === 'limit' ? '' : `<div class="grp"><div class="eyebrow">How often</div>${seg('hfreq', [['day', 'Every day'], ['days', 'Some days'], ['week', 'Per week'], ['month', 'Per month']], d.freq)}
${d.freq === 'days' ? `<div class="hdays">${HDAYS.map((x, i) => `<button data-act="hday" data-i="${i}" aria-pressed="${d.days.includes(i)}" aria-label="${HDAYL[i]}">${x}</button>`).join('')}</div>` : ''}
${d.freq === 'week' ? stepper('hper', d.per, d.per === 1 ? 'time a week' : 'times a week') : d.freq === 'month' ? stepper('hper', d.per, d.per === 1 ? 'time a month' : 'times a month') : ''}</div>`}
<div class="grp"><div class="eyebrow">Reminder, optional</div><div class="row">${isDesk()
    ? `<input id="hrem" type="time" class="newtag" style="flex:1" value="${d.remind}" aria-label="Reminder time">`
    : `<button class="bigbtn" style="flex:1">${d.remind ? `Remind me at ${clockAP(d.remind)}` : 'Add a reminder'}<input id="hrem" class="overlay-input" type="time" step="300" data-act="hremin" value="${d.remind}" aria-label="Reminder time"></button>`}
${d.remind ? `<button class="bigbtn" style="padding:0 12px" data-act="hremclear" aria-label="Remove reminder">✕</button>` : ''}</div><div class="small" style="color:var(--ink-3)">${d.goal === 'limit' ? 'An evening check-in with your totals.' : "Sent only on days it's due and not yet done."} Needs notifications turned on in Settings.</div></div>
${h && hDue(h, today) || h && hVal(h, today) ? `<button class="boardrow" data-act="hadjopen" data-hid="${h.id}"><span><span style="color:var(--ink-2)">Today</span>&nbsp;&nbsp;<b style="font-weight:600">${esc(hLabel(h, today) || 'Not done')}</b></span>${I.chev}</button>` : ''}
<div class="foot">${h ? `<span><button class="link" style="font-size:14px" data-act="harchive" data-hid="${h.id}">${h.archived ? 'Restore' : 'Archive'}</button><button class="link" style="font-size:14px;color:var(--now)" data-act="hdelete" data-hid="${h.id}">Delete</button></span>` : '<span></span>'}<button class="bigbtn dark" style="padding:0 20px" data-act="savehabit">Save</button></div>`, { id: 'habit:' + (id || 'new'), habit: id || null, hd: d });
}
function hDraft() { const st = sheetState; if (!st?.hd) return null; const n = $('#hname'); if (n) st.hd.name = n.value; const r = $('#hrem'); if (r && isDesk()) st.hd.remind = r.value; return st.hd; }

// ── sheets ────────────────────────────────────────────────────
let sheetState = null;
// Sheets and the board detail screen are history entries, so the phone's back button/gesture closes them instead of leaving the app.
let popping = false;
const removeSheetDom = () => { $('.scrim')?.remove(); $('.sheet')?.remove(); $('.timelist')?.remove(); sheetState = null; };
function closeSheet() { removeSheetDom(); if (history.state?.hz === 'sheet') { popping = true; history.back(); } }
function openSheet(html, state) {
  // Phone sheets get a real close button in the handle row: swiping the handle down works too, but it is easy to miss.
  if (!isDesk()) { const grab = `<div class="grab"><button class="sheetx" data-act="close" aria-label="Close">${I.close}</button></div>`; html = html.includes('<div class="grab"></div>') ? html.replace('<div class="grab"></div>', grab) : grab + html; }
  if (sheetState?.id !== state?.id) { S.ui.tagAdding = false; S.ui.tagEdit = null; } // transient picker state belongs to one sheet
  const cur = $('.sheet'), same = cur && sheetState?.id && sheetState.id === state?.id;
  if (same) { // same task: swap the content in place so the sheet does not re-animate or lose its scroll position
    const top = cur.scrollTop; cur.innerHTML = html; cur.scrollTop = top; sheetState = state; $('.toast')?.remove(); return cur;
  }
  const had = !!sheetState; removeSheetDom(); $('.toast')?.remove(); sheetState = state;
  if (!had && history.state?.hz !== 'sheet') history.pushState({ hz: 'sheet' }, '');
  const root = isDesk() ? document.body : ($('.m') || document.body);
  root.insertAdjacentHTML('beforeend', `<div class="scrim" data-act="close"></div><section class="sheet" role="dialog" aria-modal="true">${html}</section>`);
  const sh = $('.sheet'); setTimeout(() => { sh.classList.add('shown'); $('.scrim')?.classList.add('shown'); }, 260); const f = sh.querySelector('[autofocus]'); if (f) setTimeout(() => f.focus(), 30);
  if (!isDesk()) sheetSwipe(sh);
  return sh;
}
// Drag a phone sheet down to dismiss it (only when its content is scrolled to the top and the drag did not start in a text field).
function sheetSwipe(sh) {
  let y0 = null, dy = 0;
  sh.addEventListener('pointerdown', (e) => { const top = e.clientY - sh.getBoundingClientRect().top; if (e.pointerType === 'mouse' || (sh.scrollTop > 0 && !e.target.closest('.grab')) || top > 72 || e.target.closest('input,textarea,select')) return; y0 = e.clientY; dy = 0; }, { passive: true });
  sh.addEventListener('pointermove', (e) => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); if (dy > 6) { sh.style.transition = 'none'; sh.style.transform = `translateY(${dy}px)`; } }, { passive: true });
  // While the sheet is being dragged, the browser must not read the same finger as pull-to-refresh (Chrome on iOS ignores overscroll-behavior).
  sh.addEventListener('touchmove', (e) => { if (y0 != null && e.cancelable && e.touches[0].clientY - y0 > 0) e.preventDefault(); }, { passive: false });
  $('.scrim')?.addEventListener('touchmove', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  let swallow = false; // a drag must not also count as a tap on whatever is under the finger
  sh.addEventListener('click', (e) => { if (swallow) { e.stopPropagation(); e.preventDefault(); swallow = false; } }, true);
  const end = () => { if (y0 == null) return; y0 = null; sh.style.transition = 'transform .18s ease-out'; swallow = dy > 10;
    if (dy > 90) { sh.style.transform = 'translateY(100%)'; setTimeout(() => { closeSheet(); render(); }, 150); } else sh.style.transform = ''; setTimeout(() => { swallow = false; }, 300); };
  sh.addEventListener('pointerup', end); sh.addEventListener('pointercancel', end);
}
function taskSheet(id, view = 'main') {
  const t = S.tasks.get(id); if (!t) return;
  const bd = t.board ? S.boards.get(t.board) : null;
  const where = (bd ? bd.name + (t.section ? ' · ' + t.section : '') : 'In Inbox') + ' · ' + (t.when ? whenText(t) : 'not scheduled');
  if (view === 'board') {
    const opts = [['', '', 'Inbox']].concat(boardsSorted().flatMap(b => [[b.id, '', b.name], ...(b.sections || []).map(s => [b.id, s, `${b.name} · ${s}`])]));
    openSheet(`<div class="grab"></div><div class="sheettitle">Move to</div><div class="list-pick">${opts.map(([b, s, l]) => `<button data-act="setboard" data-b="${b}" data-s="${esc(s)}" aria-pressed="${(t.board || '') === b && (t.section || '') === s}"><span>${esc(l)}</span></button>`).join('')}</div>
<button class="bigbtn" data-act="sheetback">Back</button>`, { id, view });
    return;
  }
  const T = todayK(), chips = [['Today', T], ['Tomorrow', addDays(T, 1)], ['This week', isoWeek(T)], ['Next week', shiftPeriod(isoWeek(T), 1)], ['This month', periodOf('month', T)]];
  const pri = t.pri || 'normal';
  openSheet(`<div class="grab"></div>
<div style="display:flex;flex-direction:column;gap:2px"><textarea class="ttl" rows="1" data-field="title" aria-label="Task name">${esc(t.title)}</textarea><div style="font-size:13px;color:var(--ink-2)">${esc(where)}</div></div>
<div class="seg kindseg"><button data-act="kind" data-v="task" aria-pressed="${t.kind !== 'meeting'}">Task</button><button data-act="kind" data-v="meeting" aria-pressed="${t.kind === 'meeting'}">${I.people(15)}Meeting</button></div>
${t.kind === 'meeting' && !subsOf(t).length ? '' : `<div class="grp subs"><div class="eyebrow grphead">Subtasks${subCount(t) ? `<span class="small">${subCount(t)} done</span>` : ''}</div>
${subsOf(t).map((x, i) => `<div class="subrow${x.done ? ' done' : ''}${x.color ? ' hl' : ''}" data-i="${i}" style="${x.color ? `--mt:${colorHex(x.color)}` : ''}"><label class="ck"><input type="checkbox" ${x.done ? 'checked' : ''} data-act="subtoggle" data-i="${i}" aria-label="Done: ${esc(x.t)}"><span class="box" aria-hidden="true"><svg viewBox="0 0 12 12"><path d="M2.5 6.5l2.3 2.3L9.6 3.8"/></svg></span></label>${x.emoji ? `<button class="subdeco" data-act="submenu" data-i="${i}" aria-label="Change colour or emoji">${esc(x.emoji)}</button>` : ''}<input class="subt" data-sub="${i}" value="${esc(x.t)}" aria-label="Subtask" autocomplete="off"><button class="subx" data-act="subdel" data-i="${i}" aria-label="Remove subtask">✕</button></div>`).join('')}
<input id="subadd" class="subadd" placeholder="Add a subtask" autocomplete="off" enterkeyhint="done" aria-label="Add a subtask"></div>`}
<div class="grp"><div class="eyebrow grphead">When${t.when ? `<button class="link" data-act="unschedule" title="Keep it on its board, with no date">Remove date</button>` : ''}</div><div class="when">${chips.map(([l, k]) => `<button data-act="when" data-k="${k}" aria-pressed="${t.when === k}">${l}</button>`).join('')}
<button aria-pressed="${!!t.when && !chips.some(c => c[1] === t.when)}">Pick date<input class="overlay-input" type="date" data-act="pickdate" value="${kindOf(t.when) === 'day' ? t.when : ''}" aria-label="Pick a date"></button></div></div>
<div class="grp"><div class="eyebrow">${t.kind === 'meeting' ? 'Time' : 'Time, optional'}</div><div class="row">
${isDesk()
  ? `<div class="timefield" style="flex:1"><input class="timein" type="text" inputmode="numeric" autocomplete="off" placeholder="Add a start time" value="${t.at ? clockAP(t.at) : ''}" aria-label="Start time, e.g. 2pm or 14:30" data-act="timein">${t.at ? `<button class="tclear" data-act="timeclear" aria-label="Remove start time">✕</button>` : ''}</div>`
  : `<button class="bigbtn" style="flex:1">${t.at ? `Starts ${clockAP(t.at)}` : 'Add a start time'}<input class="overlay-input" type="time" step="900" data-act="picktime" value="${t.at || ''}" aria-label="Start time"></button>`}
${t.at ? `<button class="bigbtn" style="padding:0 12px" data-act="cleartime" aria-label="Remove time">✕</button>` : ''}
<div class="stepper"><button aria-label="Shorter" data-act="dur" data-d="-15">${I.minus}</button><div>${t.dur || 30} min</div><button aria-label="Longer" data-act="dur" data-d="15">${I.plus(18, 2.5)}</button></div></div>
${t.kind === 'meeting' || t.status === 'done' ? '' : `<div class="timerrow">${t.timer
    ? `<button class="bigbtn tstop" data-act="tstop" data-tid="${t.id}">${I.stopsq} Stop · <span data-timer="${t.id}">${fmtClock(elapsedSec(t))}</span></button>`
    : `<button class="bigbtn tstart" data-act="tstart" data-tid="${t.id}">${I.play} Start timer</button>`}
  <div class="logged"><span>${t.spent ? `${fmtDur(t.spent)} logged` : 'Nothing logged yet'}</span><span class="chips"><button data-act="tadd" data-m="15">+15</button><button data-act="tadd" data-m="30">+30</button><button data-act="tadd" data-m="60">+1h</button>${t.spent ? `<button data-act="tadd" data-m="-15" aria-label="Remove 15 minutes">−15</button>` : ''}</span></div></div>`}</div>
<div class="grp" ${t.kind === 'meeting' ? 'style="display:none"' : ''}><div class="eyebrow">Priority</div><div class="seg">
<button data-act="pri" data-p="target" aria-pressed="${pri === 'target'}">${I.star(15)}Target</button><button data-act="pri" data-p="normal" aria-pressed="${pri === 'normal'}">Normal</button><button data-act="pri" data-p="someday" aria-pressed="${pri === 'someday'}">Someday</button></div></div>
<button class="pinrow" data-act="pin" aria-pressed="${!!t.pinned}">${I.pin(15)}<span>${t.pinned ? 'Pinned to the top of every list' : 'Pin to the top of every list'}</span><span class="sw2">${t.pinned ? 'Unpin' : 'Pin'}</span></button>
<div class="grp"><div class="eyebrow">${t.kind === 'meeting' ? 'Color' : 'Highlight'}</div><div class="swatches">${GCOLORS.map(([c, hex, name]) => c === '' && t.kind !== 'meeting' ? `<button class="sw none" data-act="color" data-c="" aria-label="No highlight" aria-pressed="${!t.color}" title="None"></button>` : `<button class="sw" data-act="color" data-c="${c}" style="background:${hex}" aria-label="${name}" aria-pressed="${String(t.color || '') === c}" title="${name}"></button>`).join('')}</div></div>
${t.kind === 'meeting' ? '' : `<div class="grp"><div class="eyebrow">Icon</div><div class="emopick"><button class="none" data-act="emoji" data-e="" aria-pressed="${!t.emoji}">None</button>${EMOJIS.map(e => `<button data-act="emoji" data-e="${e}" aria-pressed="${t.emoji === e}">${e}</button>`).join('')}</div></div>`}
<div class="grp"><div class="eyebrow">Tags</div>${S.ui.tagAdding
    ? `<div class="tagpick">${tagsList().map(x => tagChip(x, `role="button" tabindex="0" data-act="tagtoggle" data-t="${x.id}" aria-pressed="${(t.tags || []).includes(x.id)}"`)).join('')}</div><div class="row"><input id="newtag" class="newtag" style="flex:1" placeholder="New tag" autocomplete="off" enterkeyhint="done"><button class="link" data-act="tagdone">Done</button></div>`
    : `<div class="tagpick">${taskTags(t).map(x => tagChip(x, `role="button" tabindex="0" data-act="tagtoggle" data-t="${x.id}" aria-pressed="true" title="Remove tag"`)).join('')}<button class="tag c-new" data-act="tagnew">+ Tag</button></div>`}</div>
<button class="boardrow" data-act="sheetboard"><span><span style="color:var(--ink-2)">Board</span>&nbsp;&nbsp;<b style="font-weight:600">${esc(bd ? bd.name + (t.section ? ' · ' + t.section : '') : 'Inbox')}</b></span>${I.chev}</button>
${t.notes || S.ui.notesOpen === id ? `<textarea class="notes" data-field="notes" placeholder="Notes">${esc(t.notes || '')}</textarea>` : `<button class="link" style="align-self:flex-start;font-size:14px" data-act="notes">Add notes</button>`}
<div class="foot"><span></span>
<span><button class="link" style="font-size:14px" data-act="${t.status === 'done' ? 'reopen' : 'markdone'}">${t.status === 'done' ? 'Mark not done' : 'Mark done'}</button><button class="link" style="font-size:14px;color:var(--now)" data-act="delete">Delete</button></span></div>`, { id, view: 'main' });
  const ta = $('.sheet .ttl'); const fit = () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; }; fit(); ta.addEventListener('input', fit);
}
function sheetField(el) { // title and notes save on change
  const id = sheetState?.id; if (!id) return; const f = el.dataset.field; const v = f === 'title' ? el.value.replace(/\n/g, ' ').trim() : el.value;
  const t = S.tasks.get(id); if (t && t[f] !== v) { put('task', id, { [f]: v }); render(); }
}
function captureSheet(dest = {}) {
  const label = dest.board ? S.boards.get(dest.board)?.name : dest.when ? periodLabel(dest.when, true) + (dest.at ? ' · ' + clock(dest.at) : '') : 'Inbox';
  openSheet(`<div class="grab"></div><div style="display:flex;flex-direction:column;gap:2px"><div class="sheettitle">Capture</div><div style="font-size:13px;color:var(--ink-2)">Adding to ${esc(label)} · one per line</div></div>
<div class="seg kindseg"><button data-act="capkind" data-v="task" aria-pressed="true">Task</button><button data-act="capkind" data-v="meeting" aria-pressed="false">${I.people(15)}Meeting</button></div>
<textarea class="dump" id="dump" autofocus placeholder="What's on your mind?" enterkeyhint="enter"></textarea>
<button class="bigbtn dark" data-act="savecapture">Add</button>${(() => { const k = todayK(), hs = habitsDue(k); return hs.length ? `<div class="grp caphab"><div class="eyebrow">Log a habit</div><div class="hrow">${hs.map(h => hTile(h, k)).join('')}</div></div>` : ''; })()}`, { capture: dest });
}
function reviewSheet() {
  const od = overdueTasks(), targets = od.filter(t => t.pri === 'target'), others = od.filter(t => t.pri !== 'target');
  const tm = addDays(todayK(), 1);
  const item = (t) => `<div class="review-item" data-tid="${t.id}"><div style="font-weight:600">${esc(t.title)}${(t.rolls || 0) >= 3 ? ` <span class="sub" style="font-size:12px;color:var(--warn)">· pushed ${t.rolls} times</span>` : ''}</div>
<div style="font-size:13px;color:var(--ink-2)">Was on ${esc(periodLabel(t.when, true))}</div><div class="row">
<button data-act="rv" data-k="${todayK()}">Today</button><button data-act="rv" data-k="${tm}">Tomorrow</button>
<button>Pick day<input class="overlay-input" type="date" data-act="rvpick" aria-label="Pick a day"></button>${(t.rolls || 0) >= 3 ? `<button data-act="rvdrop">Drop</button>` : `<button data-act="rv" data-k="">To list</button>`}</div></div>`;
  openSheet(`<div class="grab"></div><div class="sheettitle">Review</div>
<div style="font-size:13px;color:var(--ink-2)">Nothing rolls over by itself. Decide each overdue target; the rest go back to their lists.</div>
${targets.map(item).join('') || '<div class="empty">No overdue targets.</div>'}
${others.length ? `<button class="bigbtn" data-act="rvrest">Return ${others.length} other task${others.length > 1 ? 's' : ''} to ${others.length > 1 ? 'their lists' : 'its list'}</button>` : ''}
<button class="bigbtn dark" data-act="close">Done</button>`, { review: true });
}
function pushTask(id, when) { const t = S.tasks.get(id); put('task', id, { when: when || null, at: '', rolls: (t.rolls || 0) + 1 }); }
function boardSheet(id) {
  const b = id ? S.boards.get(id) : null;
  openSheet(`<div class="grab"></div><div class="sheettitle">${b ? 'Edit board' : 'New board'}</div>
<div class="field"><label class="eyebrow" for="bname">Name</label><input id="bname" value="${esc(b?.name || '')}" autofocus autocomplete="off"></div>
<div class="field"><label class="eyebrow" for="bsecs">Sections, one per line</label><textarea class="notes" id="bsecs" placeholder="e.g. Cellar&#10;Sales&#10;Events">${esc((b?.sections || []).join('\n'))}</textarea></div>
<div class="foot">${b && b.id !== 'backlog' ? `<button class="link" style="font-size:14px;color:var(--now)" data-act="delboard" data-bid="${b.id}">Delete board</button>` : '<span></span>'}<button class="bigbtn dark" style="padding:0 20px" data-act="saveboard" data-bid="${b?.id || ''}">Save</button></div>`, { board: id });
}
// ── Day / week in review ───────────────────────────────────────
// Where the time went, from what is on the calendar: meetings (fixed), tasks done, tasks still open — by board and by tag —
// targets hit, pushed/stuck tasks, and one line that suggests the next move. Durations are the recorded ones
// (a finished task's duration is what it took: the ±15 toast or an early finish adjusts it).
function summarize(days, weekKey) {
  const list = live().filter(t => t.when && (days.includes(t.when) || (weekKey && t.when === weekKey)));
  const dur = (t) => t.dur || 30, sum = (l) => l.reduce((a, t) => a + dur(t), 0);
  const meetings = list.filter(t => t.kind === 'meeting'), tasks = list.filter(t => t.kind !== 'meeting');
  const done = tasks.filter(t => !isOpen(t)), open = tasks.filter(isOpen), targets = tasks.filter(t => t.pri === 'target');
  const group = (fn) => { const m = new Map(); for (const t of tasks.concat(meetings)) { const key = fn(t); const g = m.get(key) || { key, done: 0, open: 0, n: 0 }; g[t.kind === 'meeting' || !isOpen(t) ? 'done' : 'open'] += dur(t); g.n++; m.set(key, g); } return [...m.values()].sort((a, b) => (b.done + b.open) - (a.done + a.open)); };
  const byBoard = group(t => t.kind === 'meeting' ? 'Meetings' : t.board ? (S.boards.get(t.board)?.name || 'Board') : 'No board');
  const byTag = group(t => t.kind === 'meeting' ? 'Meetings' : (t.tags || [])[0] ? (tagById(t.tags[0])?.name || 'Tag') : 'Untagged');
  const perDay = days.map(k => { const l = live().filter(t => t.when === k); return { k, meet: sum(l.filter(t => t.kind === 'meeting')), done: sum(l.filter(t => t.kind !== 'meeting' && !isOpen(t))), open: sum(l.filter(t => t.kind !== 'meeting' && isOpen(t))) }; });
  // Checked off during these days but never placed on them (inbox, a board, another horizon): counts as done, not as time spent here.
  const doneDay = (t) => t.doneAt ? dkey(new Date(t.doneAt)) : null;
  const cleared = live().filter(t => !isOpen(t) && t.kind !== 'meeting' && !list.includes(t) && days.includes(doneDay(t)));
  return { meetings, tasks, done, open, targets, cleared, tDone: targets.filter(t => !isOpen(t)).length, meetMin: sum(meetings), doneMin: sum(done), openMin: sum(open),
    pushed: tasks.filter(t => (t.rolls || 0) > 0), stuck: open.filter(t => (t.rolls || 0) >= 3), byBoard, byTag, perDay, work: workMin() * days.length };
}
function insight(S_, mode, k) {
  const late = mode === 'day' && k === todayK() && nowMin() >= toMin(S.prefs.dayEnd) - 60;
  const openT = S_.targets.filter(isOpen);
  if (openT.length && (late || k < todayK())) return { text: `${openT.length} target${openT.length > 1 ? 's' : ''} still open: ${openT.map(t => t.title).join(', ')}.`, act: 'sum-push', label: 'Move to tomorrow' };
  if (S_.stuck.length) return { text: `Pushed three times or more: ${S_.stuck.map(t => t.title).join(', ')}. Schedule them, or let them go.` };
  const top = S_.byBoard.find(b => b.key !== 'Meetings'); const total = S_.meetMin + S_.doneMin + S_.openMin;
  if (total && S_.meetMin / total > 0.6) return { text: `Meetings took ${Math.round(100 * S_.meetMin / total)}% of the ${mode}. ${S_.open.length ? 'The open tasks need a protected block.' : ''}` };
  if (top && total && (top.done + top.open) / total > 0.5 && S_.byBoard.length > 2) return { text: `${top.key} got ${Math.round(100 * (top.done + top.open) / total)}% of the time; everything else shared the rest.` };
  if (S_.tasks.length && S_.done.length === S_.tasks.length) return { text: mode === 'day' ? 'Everything planned got done.' : 'Every planned task this week got done.' };
  if (S_.targets.length && S_.tDone === S_.targets.length) return { text: 'All targets hit.' };
  return null;
}
// Activity: which days had at least one task checked off (by doneAt), current and longest streak, and a 26-week heatmap.
function activity() {
  const counts = new Map();
  for (const t of S.tasks.values()) { if (t.del || t.status !== 'done' || !t.doneAt || t.kind === 'meeting') continue; const k = dkey(new Date(t.doneAt)); counts.set(k, (counts.get(k) || 0) + 1); }
  const today = todayK(); let cur = 0, k = counts.has(today) ? today : addDays(today, -1);
  while (counts.has(k)) { cur++; k = addDays(k, -1); }
  let best = 0, bestEnd = null; const days = [...counts.keys()].sort(); let run = 0, prev = null;
  for (const d of days) { run = prev && addDays(prev, 1) === d ? run + 1 : 1; if (run > best) { best = run; bestEnd = d; } prev = d; }
  const weeks = 26, end = addDays(weekStart(isoWeek(today)), 6), start = addDays(end, -7 * weeks + 1), max = Math.max(1, ...counts.values());
  const cells = []; for (let i = 0; i < 7 * weeks; i++) { const d = addDays(start, i); cells.push({ d, n: counts.get(d) || 0, future: d > today }); }
  const yearDays = [...counts.keys()].filter(d => d.startsWith(today.slice(0, 4))).length, dayOfYear = Math.round((parseD(today) - parseD(today.slice(0, 4) + '-01-01')) / 864e5) + 1;
  return { cur, best, bestEnd, cells, max, weeks, yearPct: Math.round(100 * yearDays / dayOfYear), total: [...counts.values()].reduce((a, b) => a + b, 0) };
}
function activityHTML() {
  const A = activity(); if (!A.total) return '';
  const lvl = (n) => n === 0 ? 0 : n >= A.max * 0.75 ? 4 : n >= A.max * 0.5 ? 3 : n >= A.max * 0.25 ? 2 : 1;
  return `<div class="grp"><div class="eyebrow">Activity</div>
<div class="streaks"><div><b>${A.cur}</b><span>day streak</span></div><div><b>${A.best}</b><span>longest${A.bestEnd ? ' · to ' + esc(dayShort(A.bestEnd)) : ''}</span></div><div><b>${A.yearPct}%</b><span>active days this year</span></div></div>
<div class="heat" role="img" aria-label="Tasks done per day, last ${A.weeks} weeks" style="grid-template-columns:repeat(${A.weeks}, 1fr)">${A.cells.map(c => `<i class="l${lvl(c.n)} ${c.future ? 'fut' : ''} ${c.d === todayK() ? 'now' : ''}" title="${esc(dayShort(c.d))} · ${c.n} done"></i>`).join('')}</div></div>`;
}
function summarySheet(k = S.ui.sumK || todayK(), mode = S.ui.sumMode || 'day') {
  S.ui.sumK = k; S.ui.sumMode = mode;
  const wk = isoWeek(k), days = mode === 'day' ? [k] : Array.from({ length: 7 }, (_, i) => addDays(weekStart(wk), i));
  const R = summarize(days, mode === 'week' ? wk : null), total = Math.max(R.work, R.meetMin + R.doneMin + R.openMin) || 1;
  const pct = (m) => Math.round(100 * m / total);
  const bar = (seg) => `<div class="sbar" role="img" aria-label="${seg.map(([l, m]) => `${l} ${fmtDur(m)}`).join(', ')}">${seg.filter(([, m]) => m > 0).map(([l, m, c]) => `<i class="${c}" style="width:${pct(m)}%" title="${l} · ${fmtDur(m)}"></i>`).join('')}</div>`;
  const legend = (seg) => `<div class="slegend">${seg.filter(([, m]) => m > 0).map(([l, m, c]) => `<span><i class="${c}"></i>${l} <b>${fmtDur(m)}</b></span>`).join('')}</div>`;
  const free = Math.max(0, R.work - R.meetMin - R.doneMin - R.openMin);
  const seg = [['Meetings', R.meetMin, 'm'], ['Done', R.doneMin, 'd'], ['Still open', R.openMin, 'o'], ['Unplanned', free, 'f']];
  const rows = (groups) => { const max = Math.max(1, ...groups.map(g => g.done + g.open)); return `<div class="srows">${groups.slice(0, 8).map(g => `<div class="srow"><span class="l">${esc(g.key)}</span><span class="track"><i class="d" style="width:${100 * g.done / max}%"></i><i class="o" style="width:${100 * g.open / max}%"></i></span><span class="v">${fmtDur(g.done + g.open)}</span></div>`).join('')}</div>`; };
  const ins = insight(R, mode, k);
  const title = mode === 'day' ? `${relDay(k) || DOWL[parseD(k).getDay()]}, ${MON[parseD(k).getMonth()]} ${parseD(k).getDate()}` : periodLabel(wk, true);
  const dayStrip = mode === 'week' ? `<div class="sdays">${R.perDay.map(d => { const m = Math.max(1, ...R.perDay.map(x => x.meet + x.done + x.open)); const h = (v) => Math.round(100 * v / m); return `<div class="sday ${d.k === todayK() ? 'today' : ''}" title="${dayShort(d.k)} · ${fmtDur(d.meet + d.done + d.open)}"><span class="col"><i class="o" style="height:${h(d.open)}%"></i><i class="d" style="height:${h(d.done)}%"></i><i class="m" style="height:${h(d.meet)}%"></i></span><span class="lbl">${DOW[parseD(d.k).getDay()][0]}</span></div>`; }).join('')}</div>` : '';
  openSheet(`<div class="grab"></div>
<div class="sheethead"><div><div class="sheettitle">In review</div><div class="muted" style="font-size:14px">${esc(title)}</div></div><div class="seg small"><button data-act="sum-mode" data-m="day" aria-pressed="${mode === 'day'}">Day</button><button data-act="sum-mode" data-m="week" aria-pressed="${mode === 'week'}">Week</button></div></div>
<div class="row" style="justify-content:space-between"><button class="btn icon" data-act="sum-nav" data-n="-1" aria-label="Earlier">${I.left}</button><button class="link" data-act="sum-nav" data-n="0">${mode === 'day' ? 'Today' : 'This week'}</button><button class="btn icon" data-act="sum-nav" data-n="1" aria-label="Later">${I.right}</button></div>
${!R.tasks.length && !R.meetings.length && !R.cleared.length ? `<div class="empty">Nothing was planned ${mode === 'day' ? 'on this day' : 'this week'}.</div>` : `
<div class="grp">${bar(seg)}${legend(seg)}</div>
<div class="stats"><div><b>${R.tDone}<span class="muted">/${R.targets.length}</span></b><span>targets</span></div><div><b>${R.done.length}</b><span>done</span>${R.cleared.length ? `<small>+${R.cleared.length} from inbox</small>` : ''}</div><div><b>${R.open.length}</b><span>open</span></div><div><b>${R.pushed.length}</b><span>pushed</span></div></div>
${dayStrip}
${ins ? `<div class="sins"><span>${esc(ins.text)}</span>${ins.act ? `<button class="btn" data-act="${ins.act}">${ins.label}</button>` : ''}</div>` : ''}
${activityHTML()}
<div class="grp"><div class="eyebrow">By board</div>${rows(R.byBoard)}</div>
<div class="grp"><div class="eyebrow">By tag</div>${rows(R.byTag)}</div>
${R.done.length || R.cleared.length ? `<div class="grp"><div class="eyebrow">Done</div><div class="sdone">${R.done.map(t => `<span>${esc(t.title)}<small> ${fmtDur(t.dur || 30)}</small></span>`).join('')}${R.cleared.map(t => `<span class="muted">${esc(t.title)}<small> · ${t.when ? esc(periodLabel(t.when)) : t.board ? esc(S.boards.get(t.board)?.name || 'board') : 'inbox'}</small></span>`).join('')}</div></div>` : ''}`}
<button class="bigbtn" data-act="close">Done</button>`, { summary: true });
}
function settingsSheet() {
  setTimeout(mountGoogleButton, 0); setTimeout(mountGcal, 0); setTimeout(mountTokens, 0); setTimeout(mountPush, 0);
  const s = syncState();
  openSheet(`<div class="grab"></div><div class="sheettitle">Settings</div>
<div class="grp"><div class="eyebrow">Account</div>
${S.me ? `<div>${esc(S.me)} · <span class="muted">${esc(s.text)}${S.lastSync ? ' · ' + new Date(S.lastSync).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : ''}</span></div><div class="row"><button class="bigbtn" style="flex:1" data-act="syncnow">Sync now</button><a class="bigbtn" style="flex:1;display:flex;align-items:center;justify-content:center;text-decoration:none;color:inherit" href="/auth/logout">Sign out</a></div>`
  : S.setup ? `<div class="muted" style="font-size:14px">Your tasks are saved on this device. Sign in to sync between phone and computer and load your boards.</div><div id="gsi" style="min-height:44px;display:flex;justify-content:center"></div><div id="gsimsg" class="muted" style="font-size:13px"></div>`
  : `<div class="muted" style="font-size:14px">Your tasks are saved on this device. Sync turns on once Google sign-in is set up for Horizonte.</div>`}</div>
${S.me ? `<div class="grp"><div class="eyebrow">Google Calendar</div><div id="gcalbox" class="muted" style="font-size:14px">Checking…</div></div>
<div class="grp"><div class="eyebrow">Assistants</div><div class="muted" style="font-size:14px">Let Claude or ChatGPT read and change your planner. Each gets its own access link; revoke it here any time.</div><div id="tokbox" class="muted" style="font-size:14px">Checking…</div></div>` : ''}
${S.me ? `<div class="grp"><div class="eyebrow">Reminders</div><div id="pushbox" class="muted" style="font-size:14px">Checking…</div></div>` : ''}
<div class="grp"><div class="eyebrow">Appearance</div><div class="seg">${[['', 'System'], ['light', 'Light'], ['dark', 'Dark']].map(([k, l]) => `<button data-act="theme" data-t="${k}" aria-pressed="${(S.ui.theme || '') === k}">${l}</button>`).join('')}</div></div>
<div class="grp"><div class="eyebrow">Workday</div><div class="row"><label class="field" style="flex:1">Starts<input type="time" data-pref="dayStart" value="${S.prefs.dayStart}"></label><label class="field" style="flex:1">Ends<input type="time" data-pref="dayEnd" value="${S.prefs.dayEnd}"></label></div></div>
<div class="grp"><div class="eyebrow">Daily targets</div><div class="row"><div class="stepper"><button aria-label="Fewer" data-act="cap" data-d="-1">${I.minus}</button><div>${S.prefs.cap}</div><button aria-label="More" data-act="cap" data-d="1">${I.plus(18, 2.5)}</button></div><span class="muted" style="font-size:14px">targets per day</span></div></div>
${tagsList().length ? `<div class="grp"><div class="eyebrow">Tags</div><div class="taglist">${tagsList().map(x => { const n = live().filter(t => (t.tags || []).includes(x.id)).length, ed = S.ui.tagEdit === x.id;
    return `<div class="tagrow" aria-expanded="${ed}"><button class="tagbtn" data-act="tagedit" data-t="${x.id}">${tagChip(x)}<span class="muted">${n}</span>${I.down}</button>${ed ? `<div class="tagopts"><span class="dots">${TAGCOLORS.map(c => `<button class="cdot c-${c}" data-act="tagcolor" data-t="${x.id}" data-c="${c}" aria-label="${c}" aria-pressed="${x.color === c}"></button>`).join('')}</span><button class="link" style="color:var(--now)" data-act="tagdel" data-t="${x.id}">Remove tag</button></div>` : ''}</div>`; }).join('')}</div><div class="muted" style="font-size:13px">Add a tag from any task, or type #tag when capturing.</div></div>` : ''}
<div class="row"><button class="bigbtn" style="flex:1" data-act="export">Export all data</button><button class="bigbtn" style="flex:1" data-act="close">Close</button></div>`, { settings: true });
}

// Sign in with Google button (Google Identity Services). Only needs the public client id.
function loadGsi() { return window.google?.accounts?.id ? Promise.resolve() : new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); }); }
async function mountGoogleButton() {
  const box = $('#gsi'); if (!box || S.me) return;
  if (!S.clientId) { await whoami(); if (!S.clientId) { $('#gsimsg').textContent = 'Connect to the internet to sign in.'; return; } }
  try { await loadGsi(); } catch { $('#gsimsg').textContent = 'Could not reach Google. Check your connection.'; return; }
  if (S.calReady) { // sign-in and calendar link in one Google step
    box.innerHTML = `<button class="bigbtn dark" style="width:100%" data-act="signincal">Sign in with Google</button>`;
    $('#gsimsg').textContent = 'Also links your Google Calendar: meetings go there, tasks stay here.';
    return;
  }
  google.accounts.id.initialize({ client_id: S.clientId, use_fedcm_for_button: true, callback: async (resp) => {
    $('#gsimsg') && ($('#gsimsg').textContent = 'Signing in…');
    const r = await fetch('/auth/gsi', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ credential: resp.credential }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { $('#gsimsg') && ($('#gsimsg').textContent = j.error || 'Sign-in failed.'); return; }
    S.me = j.email; store.set('me', S.me); toast('Signed in · loading your boards'); closeSheet(); render(); await syncNow(); render();
  } });
  google.accounts.id.renderButton(box, { theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', width: Math.min(320, box.clientWidth || 320) });
}

// Google Calendar link: meetings go to Google, Google events come back as meetings. Tasks stay in Horizonte.
// Settings › Reminders: web push for this device. Two kinds: the morning digest and a nudge 10 minutes before a timed task.
const pushReady = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
async function pushSub() { try { const reg = await navigator.serviceWorker.ready; return await reg.pushManager.getSubscription(); } catch { return null; } }
async function mountPush() {
  const box = $('#pushbox'); if (!box) return;
  if (!pushReady()) { box.innerHTML = /iPhone|iPad/.test(navigator.userAgent) ? 'On iPhone, add Horizonte to the Home Screen first (Share → Add to Home Screen); reminders work from there.' : 'This browser does not support notifications.'; return; }
  if (location.hostname === 'localhost') { box.textContent = 'Reminders need the live site (service worker is off on localhost).'; return; }
  if (Notification.permission === 'denied') { box.textContent = 'Notifications are blocked for this site in the browser settings.'; return; }
  const sub = await pushSub(); let st = { subscribed: false, digest: true, alerts: true, devices: 0, digestHour: 9 };
  try { st = await (await fetch('/api/push/status', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: sub?.endpoint }) })).json(); } catch { box.textContent = 'Connect to the internet to manage reminders.'; return; }
  if (!sub || !st.subscribed) { box.innerHTML = `<div>Get a morning summary and a nudge 10 minutes before a timed task.${st.devices ? ` <span class="muted">On for ${st.devices} other device${st.devices > 1 ? 's' : ''}.</span>` : ''}</div><button class="btn" style="margin-top:8px" data-act="pushon">Turn on for this device</button>`; return; }
  box.innerHTML = `<label class="chk"><input type="checkbox" data-act="pushopt" data-o="digest" ${st.digest ? 'checked' : ''}> Morning summary at ${st.digestHour}:00</label>
<label class="chk"><input type="checkbox" data-act="pushopt" data-o="alerts" ${st.alerts ? 'checked' : ''}> 10 minutes before a timed task</label>
<div class="row" style="margin-top:6px"><button class="link" data-act="pushtest">Send a test</button><button class="link" style="color:var(--now)" data-act="pushoff">Turn off on this device</button></div>`;
}
async function pushSave(sub, digest, alerts) { await fetch('/api/push/subscribe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sub: sub.toJSON(), label: navigator.userAgent.slice(0, 80), digest: digest ? 1 : 0, alerts: alerts ? 1 : 0 }) }); }
// Settings › Assistants: list, mint and revoke MCP access tokens. The link is shown once, right after minting.
async function mountTokens() {
  const box = $('#tokbox'); if (!box) return;
  let st; try { st = await (await fetch('/api/tokens', { cache: 'no-store' })).json(); } catch { box.textContent = 'Connect to the internet to manage assistant access.'; return; }
  const rows = (st.tokens || []).map(t => `<div class="tokrow"><span><b>${esc(t.name)}</b><span class="muted"> · ${t.last_used ? 'used ' + relTime(t.last_used) : 'never used'}</span></span><button class="link" style="color:var(--now)" data-act="tokdel" data-id="${t.id}">Revoke</button></div>`).join('');
  box.innerHTML = `${rows || ''}<div class="row" style="margin-top:${rows ? 8 : 0}px"><input id="tokname" class="newtag" style="flex:1" placeholder="Name, e.g. Claude" autocomplete="off"><button class="btn" data-act="toknew">Create link</button></div>`;
}
function relTime(ms) { const d = Date.now() - ms; return d < 36e5 ? `${Math.max(1, Math.round(d / 6e4))} min ago` : d < 864e5 ? `${Math.round(d / 36e5)} h ago` : `${Math.round(d / 864e5)} d ago`; }
async function mountGcal() {
  const box = $('#gcalbox'); if (!box) return;
  let st; try { st = await (await fetch('/api/gcal', { cache: 'no-store' })).json(); } catch { box.textContent = 'Connect to the internet to see the calendar link.'; return; }
  if (!$('#gcalbox')) return;
  if (!st.available) { box.innerHTML = 'Calendar sync needs one setup step in Cloudflare (the Google client secret).'; return; }
  if (st.connected) { box.innerHTML = `<div style="color:var(--ink)">Connected to ${esc(st.email || 'Google Calendar')}. Meetings sync both ways; tasks stay here.</div><div class="row" style="margin-top:8px"><button class="bigbtn" style="flex:1" data-act="gcalsync">Sync calendar now</button><button class="bigbtn" style="flex:1" data-act="gcalon">Use a different calendar</button></div><button class="link" style="font-size:13px;margin-top:6px" data-act="gcaloff">Disconnect calendar</button>`; return; }
  box.innerHTML = `<div>Send meetings to Google Calendar (with Google's reminders) and show your Google events here. Tasks stay in Horizonte.</div><button class="bigbtn dark" style="width:100%;margin-top:8px" data-act="gcalon">Connect Google Calendar</button>`;
  S.clientId = S.clientId || st.clientId;
}
async function connectGcal() {
  try { await loadGsi(); } catch { toast('Could not reach Google'); return; }
  const client = google.accounts.oauth2.initCodeClient({ client_id: S.clientId, scope: 'openid email https://www.googleapis.com/auth/calendar.events', ux_mode: 'popup', select_account: true,
    callback: async (resp) => {
      if (resp.error) { toast('Calendar not connected'); return; }
      const box = $('#gcalbox'); if (box) box.textContent = 'Connecting…';
      const r = await fetch('/api/gcal/connect', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: resp.code }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { if ($('#gcalbox')) $('#gcalbox').textContent = j.error || 'Could not connect.'; return; }
      toast('Google Calendar connected'); await syncNow(); mountGcal();
    } });
  client.requestCode();
}

function signInWithCalendar() {
  const client = google.accounts.oauth2.initCodeClient({ client_id: S.clientId, scope: 'openid email profile https://www.googleapis.com/auth/calendar.events', ux_mode: 'popup', select_account: true,
    callback: async (resp) => {
      if (resp.error) { $('#gsimsg') && ($('#gsimsg').textContent = 'Sign-in cancelled.'); return; }
      $('#gsimsg') && ($('#gsimsg').textContent = 'Signing in…');
      const r = await fetch('/auth/code', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: resp.code }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { $('#gsimsg') && ($('#gsimsg').textContent = j.error || 'Sign-in failed.'); return; }
      S.me = j.email; store.set('me', S.me); toast(j.calendar ? 'Signed in · calendar linked' : 'Signed in'); closeSheet(); render(); await syncNow(); render();
    } });
  client.requestCode();
}

// ── toast ─────────────────────────────────────────────────────
let toastTimer;
// Toasts live on <body>, not inside the screen, so a re-render (sync arriving, the clock ticking) does not take them away.
function toast(msg, withUndo, extra = '', ms = 5000) {
  $('.toast')?.remove(); clearTimeout(toastTimer);
  document.body.insertAdjacentHTML('beforeend', `<div class="toast ${isDesk() ? '' : 'mt'}" role="status"><span>${esc(msg)}</span>${extra}${withUndo ? '<button data-act="undo">Undo</button>' : ''}</div>`);
  toastTimer = setTimeout(() => $('.toast')?.remove(), ms);
}
// After checking off a task: log what it took. −5 / +5 tick the time (saved on every tap, the toast stays while you tick),
// OK puts it away. Optional; it goes away on its own after a while.
function doneToast(id) { const t = S.tasks.get(id); if (!t) return;
  toast(`Done · ${fmtDur(t.dur || 30)}`, true, `<button class="tk" data-act="took" data-id="${id}" data-d="-5" aria-label="Took 5 minutes less">−5</button><button class="tk" data-act="took" data-id="${id}" data-d="5" aria-label="Took 5 minutes more">+5</button><button class="tk ok" data-act="toastok" aria-label="Done logging">OK</button>`, 10000); }

// ── clicks ────────────────────────────────────────────────────
document.addEventListener('click', async (e) => {
  if (suppressClick) { suppressClick = false; e.preventDefault(); e.stopPropagation(); return; }
  // a quick-create popover is open: a click anywhere outside it dismisses it (like Google Calendar)
  if (S.ui.draft && !e.target.closest('.qc,.draft')) { S.ui.draft = null; render(); return; }
  // Desktop layout on a touch screen (iPad): pressing the grid scrolls it, so a tap on empty space opens the same
  // 30-minute quick-create popover a mouse click makes.
  if (isDesk() && lastPtr === 'touch') { const g = e.target.closest('.d .grid[data-drop^="slot:"]');
    if (g && !e.target.closest('.card[data-tid],.appt,.qc,.nowline,.draft')) { const r = g.getBoundingClientRect(), h0 = Number(g.dataset.h0), hpx = Number(g.dataset.hpx);
      const m = Math.max(0, Math.min(23 * 60 + 30, Math.floor(((e.clientY - r.top) / hpx * 60 + h0 * 60) / 30) * 30));
      S.ui.draft = { k: g.dataset.drop.slice(5), at: fromMin(m), dur: 30, kind: '', color: '', title: '', durSet: false }; render(); $('#qc-title')?.focus(); return; } }
  if (!isDesk() && e.target.matches('.m .grid')) { const g = e.target, r = g.getBoundingClientRect(), h0 = Number(g.dataset.h0), hpx = Number(g.dataset.hpx);
    const m = Math.max(0, Math.min(23 * 60 + 30, Math.floor(((e.clientY - r.top) / hpx * 60 + h0 * 60) / 30) * 30)); captureSheet({ when: g.dataset.drop.slice(5), at: fromMin(m) }); return; }
  const el = e.target.closest('[data-act],[data-zoom],[data-src],[data-tab],[data-mzoom]'); if (!el) return;
  const card = e.target.closest('[data-tid]'), tid = card?.dataset.tid;
  if (el.dataset.zoom) { S.ui.zoom = el.dataset.zoom; S.ui.pk = null; render(); if (S.ui.zoom === 'hours') scrollHoursToNow(); return; }
  if (el.dataset.src) { S.ui.src = el.dataset.src; S.ui.panelView = 'list'; render(); const p = $('.panel'); if (p) p.scrollTop = 0; return; }
  if (el.dataset.tab) { // remember where each tab was scrolled to; tapping the current tab scrolls it to the top
    const cur = S.ui.mtab, mm = $('.mm'); S.ui.scroll ??= {}; if (mm) S.ui.scroll[cur] = mm.scrollTop;
    if (el.dataset.tab === cur) { if (mm) mm.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    S.ui.mtab = el.dataset.tab; if (el.dataset.tab !== 'board') S.ui.board = null; if (el.dataset.tab === 'hours') S.ui.mjump = true; render(); const n = $('.mm'); if (n && el.dataset.tab !== 'hours') n.scrollTop = S.ui.scroll[el.dataset.tab] || 0; return; }
  if (el.dataset.mzoom) { S.ui.mzoom = el.dataset.mzoom; render(); return; }
  const act = el.dataset.act, st = sheetState;
  switch (act) {
    case 'done': if (e.target.tagName === 'INPUT') { e.preventDefault(); toggleDone(tid); } return;
    case 'open': if (tid) taskSheet(tid); return;
    case 'close': closeSheet(); render(); return;
    case 'undo': $('.toast')?.remove(); undo(); return;
    case 'today': if (S.ui.zoom === 'hours') S.ui.hday = todayK(); else if (S.ui.zoom === 'horizons') S.ui.hzday = todayK(); else if (S.ui.zoom === 'days') S.ui.anchor = addDays(todayK(), -1); else S.ui.pk = null; render(); { const tl = $('.tl'); if (tl && S.ui.zoom !== 'hours') tl.scrollLeft = 0; } if (S.ui.zoom === 'hours') scrollHoursToNow(); return;
    case 'prev': case 'next': { const n = act === 'prev' ? -1 : 1;
      if (S.ui.zoom === 'hours') S.ui.hday = addDays(S.ui.hday, n); else if (S.ui.zoom === 'horizons') S.ui.hzday = addDays(S.ui.hzday || todayK(), n); else if (S.ui.zoom === 'days') S.ui.anchor = addDays(S.ui.anchor, 7 * n); else S.ui.pk = shiftPeriod(S.ui.pk, n);
      render(); return; }
    case 'mprev': case 'mnext': { const n = act === 'mprev' ? -1 : 1, z = S.ui.mzoom;
      S.ui.manchor = z === 'horizons' ? addDays(S.ui.manchor, n) : z === 'days' ? addDays(S.ui.manchor, 7 * n) : z === 'months' ? periodRange(shiftPeriod(periodOf('month', S.ui.manchor), n))[0] : periodRange(shiftPeriod(periodOf({ weeks: 'week', months: 'month', quarters: 'quarter', years: 'year' }[z], S.ui.manchor), 8 * n))[0];
      render(); $('.mm').scrollTop = 0; return; }
    case 'mtoday': if (S.ui.mtab === 'hours') { S.ui.mday = todayK(); S.ui.mjump = true; render(); return; } S.ui.manchor = todayK(); render(); $('.mm').scrollTop = 0; return;
    case 'mday': S.ui.mday = el.dataset.k; S.ui.mjump = true; render(); return;
    case 'mopen': if (isDesk()) { S.ui.zoom = 'hours'; S.ui.hday = el.dataset.k; render(); scrollHoursToNow(); } else { S.ui.mtab = 'hours'; S.ui.mday = el.dataset.k; S.ui.mjump = true; render(); } return;
    case 'menu': menuSheet(); return;
    case 'odhide': S.ui.odHide = todayK(); render(); return;
    case 'gotab': closeSheet(); S.ui.mtab = el.dataset.v; S.ui.board = null; render(); return;
    case 'rollgrp': { const open = lateTasks().filter(x => x.when === el.dataset.k); batch(g => open.forEach(t => put('task', t.id, { when: todayK(), at: '', rolls: (t.rolls || 0) + 1 }, { group: g }))); render(); toast(`Moved ${open.length} to today`, true); return; }
    case 'rollod': { const open = lateTasks(); batch(g => open.forEach(t => put('task', t.id, { when: todayK(), at: '', rolls: (t.rolls || 0) + 1 }, { group: g }))); render(); toast(`Moved ${open.length} to today`, true); return; }
    case 'rollto': if (tid) { pushTask(tid, todayK()); render(); toast('Moved to today', true); } return;
    case 'rollall': { const open = dayParts(el.dataset.k).open.filter(x => x.kind !== 'meeting'); batch(g => open.forEach(t => put('task', t.id, { when: todayK(), at: '', rolls: (t.rolls || 0) + 1 }, { group: g }))); render(); toast(`Moved ${open.length} to today`, true); return; }
    case 'panelnav': S.ui.panelView = 'nav'; render(); return;
    case 'togglepanel': S.ui.panelHidden = !S.ui.panelHidden; render(); return;
    case 'filter': filterSheet(); return;
    case 'sortset': S.ui.sort = el.dataset.s; render(); if (sheetState?.filter) filterSheet(); return;
    case 'filterclear': S.ui.sort = 'manual'; S.ui.tagFilter = null; render(); if (sheetState?.filter) filterSheet(); return;
    case 'qclear': { const inp = $('#q,#mq'); S.ui.q = ''; if (inp) { inp.value = ''; inp.blur(); } render(); $('#q,#mq')?.focus(); return; }
    case 'tagfilter': S.ui.tagFilter = S.ui.tagFilter === el.dataset.t ? null : el.dataset.t; render(); if (sheetState?.filter) filterSheet(); return;
    case 'tagtoggle': { const t = S.tasks.get(st.id); if (!t) return; const cur = t.tags || [], id = el.dataset.t; put('task', st.id, { tags: cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id] }); render(); taskSheet(st.id); return; }
    case 'tagnew': S.ui.tagAdding = true; taskSheet(st.id); return;
    case 'tagdone': { const v = $('#newtag')?.value.trim(); S.ui.tagAdding = false; if (v) { const t = S.tasks.get(st.id), id = ensureTag(v); if (id && t && !(t.tags || []).includes(id)) put('task', t.id, { tags: [...(t.tags || []), id] }); render(); } taskSheet(st.id); return; }
    case 'fullscreen': toggleFull(); return;
    case 'summary': summarySheet(el.dataset.k || todayK(), S.ui.sumMode || 'day'); return;
    case 'sum-mode': summarySheet(S.ui.sumK, el.dataset.m); return;
    case 'sum-nav': { const n = +el.dataset.n, k = S.ui.sumK || todayK(); summarySheet(n === 0 ? todayK() : S.ui.sumMode === 'week' ? addDays(k, 7 * n) : addDays(k, n)); return; }
    case 'sum-push': { const k = S.ui.sumK || todayK(), ids = live().filter(t => t.when === k && isOpen(t) && t.pri === 'target' && t.kind !== 'meeting').map(t => t.id); batch(g => ids.forEach(id => { const t = S.tasks.get(id); put('task', id, { when: addDays(k, 1), at: '', rolls: (t.rolls || 0) + 1 }, { group: g }); })); render(); summarySheet(); toast(`${ids.length} moved to ${periodLabel(addDays(k, 1))}`, true); return; }
    case 'tstart': startTimer(el.dataset.tid || st?.id); if (sheetState) taskSheet(sheetState.id); return;
    case 'tstop': { e.stopPropagation(); const id = el.dataset.tid || st?.id, m = stopTimer(id); render(); if (sheetState) taskSheet(sheetState.id); toast(`Stopped · ${fmtDur(m)} logged`); return; }
    case 'tadd': addTime(st.id, +el.dataset.m); render(); taskSheet(st.id); return;
    case 'cm-timer': closeMenu(); { const t = S.tasks.get(el.dataset.tid); if (t.timer) { const m = stopTimer(t.id); render(); toast(`Stopped · ${fmtDur(m)} logged`); } else startTimer(t.id); } return;
    case 'cm-done': closeMenu(); toggleDone(el.dataset.tid); return;
    case 'cm-open': closeMenu(); taskSheet(el.dataset.tid); return;
    case 'cm-when': { closeMenu(); const w = el.dataset.w, t = S.tasks.get(el.dataset.tid); put('task', t.id, { when: w || null, at: w && kindOf(w) === 'day' ? t.at : '' }); render(); toast(w ? `Moved to ${periodLabel(w)}` : 'Unscheduled', true); return; }
    case 'cm-pin': { closeMenu(); const t = S.tasks.get(el.dataset.tid); put('task', t.id, { pinned: !t.pinned }); render(); toast(t.pinned ? 'Unpinned' : 'Pinned to the top of every list'); return; }
    case 'pin': { const t = S.tasks.get(st.id); put('task', t.id, { pinned: !t.pinned }); render(); taskSheet(t.id); return; }
    // Subtask menu: colour and emoji for one checklist line.
    case 'submenu': { e.stopPropagation(); const r = el.getBoundingClientRect(); subMenu(+el.dataset.i, r.left, r.bottom + 4); return; }
    case 'sm-color': { closeMenu(); const i = +el.dataset.i; setSubs(st.id, l => { if (l[i]) l[i].color = el.dataset.c || undefined; return l; }); return; }
    case 'sm-emoji': { closeMenu(); const i = +el.dataset.i; setSubs(st.id, l => { if (l[i]) l[i].emoji = el.dataset.e || undefined; return l; }); return; }
    case 'cm-pri': closeMenu(); put('task', el.dataset.tid, { pri: el.dataset.p }); render(); return;
    case 'cm-delete': closeMenu(); put('task', el.dataset.tid, { del: new Date().toISOString() }); render(); toast('Deleted', true); return;
    case 'took': { const t = S.tasks.get(el.dataset.id); if (!t) return; put('task', t.id, { dur: Math.max(5, (t.dur || 30) + +el.dataset.d) }, { quiet: true }); render();
      const span = $('.toast span'); if (span) { span.textContent = `Done · ${fmtDur(S.tasks.get(t.id).dur)}`; clearTimeout(toastTimer); toastTimer = setTimeout(() => $('.toast')?.remove(), 10000); } else doneToast(t.id); return; }
    case 'toastok': $('.toast')?.remove(); clearTimeout(toastTimer); return;
    case 'timeclear': { const t = S.tasks.get(st.id); put('task', st.id, { at: '' }); render(); taskSheet(st.id); return; }
    case 'timeslot': timeList(null); setStart(st.id, el.dataset.at); return;
    case 'pushon': { el.disabled = true;
      try { const perm = await Notification.requestPermission(); if (perm !== 'granted') { mountPush(); return; }
        const { key } = await (await fetch('/api/push/key')).json(); const reg = await navigator.serviceWorker.ready;
        const raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
        const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
        await pushSave(sub, true, true); toast('Reminders on'); } catch (e) { toast('Could not turn on reminders: ' + e.message); }
      mountPush(); return; }
    case 'pushopt': { const sub = await pushSub(); if (!sub) return; const d = $('#pushbox [data-o=digest]').checked, a = $('#pushbox [data-o=alerts]').checked; await pushSave(sub, d, a); return; }
    case 'pushtest': { const sub = await pushSub(); const r = await (await fetch('/api/push/test', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: sub?.endpoint }) })).json(); toast(r.ok ? 'Test sent' : 'Could not send (' + (r.status || r.error) + ')'); return; }
    case 'pushoff': { const sub = await pushSub(); if (sub) { await fetch('/api/push/unsubscribe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }); await sub.unsubscribe(); } toast('Reminders off on this device'); mountPush(); return; }
    case 'toknew': { const name = $('#tokname')?.value.trim() || 'Assistant'; el.disabled = true;
      let r; try { r = await (await fetch('/api/tokens', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name }) })).json(); } catch { toast('Could not create the link'); el.disabled = false; return; }
      const box = $('#tokbox'); if (!box) return;
      box.innerHTML = `<div class="tokshow"><div><b>${esc(name)}</b> · copy this link now; it is not shown again.</div><code>${esc(r.url)}</code><div class="row"><button class="btn" data-act="tokcopy" data-url="${esc(r.url)}">Copy link</button><button class="link" data-act="tokdone">Done</button></div>
<div class="muted" style="font-size:13px;margin-top:8px">Claude: Settings → Connectors → Add custom connector → paste the link. ChatGPT: Settings → Connectors → Create (developer mode) → MCP server URL, no authentication.</div></div>`; return; }
    case 'tokcopy': { try { await navigator.clipboard.writeText(el.dataset.url); toast('Link copied'); } catch { toast('Select the link and copy it'); } return; }
    case 'tokdone': mountTokens(); return;
    case 'tokdel': { if (!confirm('Revoke this assistant\'s access?')) return; await fetch('/api/tokens/' + el.dataset.id, { method: 'DELETE' }); mountTokens(); return; }
    case 'theme': S.ui.theme = el.dataset.t; saveUI(); applyTheme(); settingsSheet(); return;
    case 'tagedit': S.ui.tagEdit = S.ui.tagEdit === el.dataset.t ? null : el.dataset.t; settingsSheet(); return;
    case 'tagcolor': { const list = tagsList().map(t => t.id === el.dataset.t ? { ...t, color: el.dataset.c } : t); put('pref', 'main', { tags: list }, { quiet: true }); render(); settingsSheet(); return; }
    case 'tagdel': { const id = el.dataset.t; batch(g => { put('pref', 'main', { tags: tagsList().filter(t => t.id !== id) }, { group: g }); for (const t of live()) if ((t.tags || []).includes(id)) put('task', t.id, { tags: t.tags.filter(x => x !== id) }, { group: g }); }); if (S.ui.tagFilter === id) S.ui.tagFilter = null; render(); settingsSheet(); toast('Tag removed', true); return; }
    case 'toggle': { const key = el.dataset.key; S.ui.open[key] = !S.ui.open[key]; render(); if (key === 'mun' && S.ui.open.mun && !isDesk()) $(`#ia-${CSS.escape(S.ui.mday)}`)?.focus(); return; }
    case 'addto': S.ui.adding = el.dataset.k; render(); $(`#ia-${CSS.escape(el.dataset.k)}`)?.focus(); return;
    case 'qckind': S.ui.draft.kind = el.dataset.v === 'meeting' ? 'meeting' : ''; if (S.ui.draft.kind === 'meeting' && S.ui.draft.dur < 60 && !S.ui.draft.durSet) S.ui.draft.dur = 60; render(); $('#qc-title')?.focus(); return;
    case 'qcdur': S.ui.draft.dur = Math.max(15, Math.min(480, S.ui.draft.dur + Number(el.dataset.d))); S.ui.draft.durSet = true; render(); return;
    case 'qccolor': S.ui.draft.color = el.dataset.c; render(); $('#qc-title')?.focus(); return;
    case 'qccancel': S.ui.draft = null; render(); return;
    case 'qcsave': { const id = saveDraft(); if (id) toast(`Added ${S.ui.draft?.kind === 'meeting' ? 'meeting' : 'task'} at ${clock(S.tasks.get(id).at)}`, true); S.ui.draft = null; render(); return; }
    case 'qcmore': { const id = saveDraft(); S.ui.draft = null; render(); if (id) taskSheet(id); return; }
    case 'capture': captureSheet(el.dataset.board ? { board: el.dataset.board } : el.dataset.k ? { when: el.dataset.k, at: el.dataset.at || '' } : isDesk() ? {} : S.ui.mtab === 'hours' ? { when: S.ui.mday } : S.ui.mtab === 'board' && S.ui.board ? { board: S.ui.board } : {}); return;
    // Capture's Task / Meeting switch: flipped in place so what you typed stays; everything added takes that kind.
    case 'capkind': { st.ckind = el.dataset.v; $$('.sheet [data-act=capkind]').forEach(b => b.setAttribute('aria-pressed', String(b === el))); $('#dump')?.focus(); return; }
    case 'savecapture': { const n = addLines($('#dump').value, { ...captureDest(st?.capture), ...(st?.ckind === 'meeting' ? { kind: 'meeting' } : {}) }); closeSheet(); render(); $('.mm')?.scrollTo({ top: 0, behavior: 'smooth' }); if (n) toast(`Added ${n} task${n > 1 ? 's' : ''}`, true); return; }
    case 'review': reviewSheet(); return;
    case 'rv': { const id = el.closest('[data-tid]').dataset.tid; pushTask(id, el.dataset.k); render(); reviewSheet(); return; }
    case 'rvdrop': { const id = el.closest('[data-tid]').dataset.tid; put('task', id, { status: 'dropped' }); render(); reviewSheet(); return; }
    case 'rvrest': batch(g => overdueTasks().filter(t => t.pri !== 'target').forEach(t => put('task', t.id, { when: null, at: '', rolls: (t.rolls || 0) + 1 }, { group: g }))); render(); reviewSheet(); return;
    case 'when': put('task', st.id, { when: el.dataset.k }); closeSheet(); render(); toast(`Moved to ${periodLabel(el.dataset.k)}`, true); return;
    case 'cleartime': put('task', st.id, { at: '' }); render(); taskSheet(st.id); return;
    case 'dur': { const t = S.tasks.get(st.id); put('task', st.id, { dur: Math.max(15, Math.min(480, (t.dur || 30) + Number(el.dataset.d))) }); render(); taskSheet(st.id); return; }
    case 'pri': put('task', st.id, { pri: el.dataset.p }); render(); taskSheet(st.id); return;
    case 'color': put('task', st.id, { color: el.dataset.c }); render(); taskSheet(st.id); return;
    case 'emoji': put('task', st.id, { emoji: el.dataset.e }); render(); taskSheet(st.id); return;
    case 'subtoggle': { const i = +el.dataset.i; setSubs(st.id, l => { if (l[i]) l[i].done = !l[i].done; return l; }); return; }
    case 'subdel': { const i = +el.dataset.i; setSubs(st.id, l => l.filter((_, j) => j !== i)); return; }
    case 'kind': { const t = S.tasks.get(st.id); if (!t) return;
      if (el.dataset.v === 'meeting') { const f = { kind: 'meeting' };
        if (!t.at) { const n = new Date(); f.at = `${pad(Math.min(23, n.getHours() + 1))}:00`; }
        if (kindOf(t.when) !== 'day') f.when = todayK();
        if ((t.dur || 30) < 60) f.dur = 60;
        put('task', st.id, f); render(); taskSheet(st.id);
        if (!t.at) { try { $('.sheet [data-act=picktime]').showPicker(); } catch {} } }
      else { put('task', st.id, { kind: '' }); render(); taskSheet(st.id); }
      return; }
    case 'sheetboard': taskSheet(st.id, 'board'); return;
    case 'sheetback': taskSheet(st.id); return;
    case 'setboard': put('task', st.id, { board: el.dataset.b, section: el.dataset.s }); render(); taskSheet(st.id); return;
    case 'notes': S.ui.notesOpen = st.id; taskSheet(st.id); $('.sheet .notes')?.focus(); return;
    case 'unschedule': { const t = S.tasks.get(st.id), b = t?.board ? S.boards.get(t.board) : null; put('task', st.id, { when: null, at: '' }); closeSheet(); render(); toast(`Date removed · stays in ${b ? b.name : 'Inbox'}`, true); return; }
    case 'markdone': case 'reopen': toggleDone(st.id); closeSheet(); render(); return;
    case 'delete': put('task', st.id, { del: new Date().toISOString() }); closeSheet(); render(); toast('Deleted', true); return;
    case 'openhabits': openHabits(); return;
    case 'dhfold': S.ui.dhfold = !S.ui.dhfold; saveUI(); render(); return;
    case 'habitsback': if (history.state?.hz === 'habits') { history.back(); return; } S.ui.mtab = S.ui.mprev || 'hours'; render(); return;
    case 'hlog': { hTap(el.dataset.hid, el.dataset.k); const row = st?.capture && $('.caphab .hrow'); if (row) row.innerHTML = habitsDue(el.dataset.k).map(h => hTile(h, el.dataset.k)).join(''); return; }
    case 'hadjopen': hAdjSheet(el.dataset.hid, todayK()); return;
    case 'hadj': { const h = S.habits.get(el.dataset.hid), k = el.dataset.k; if (!h) return; const nv = el.dataset.set != null ? Number(el.dataset.set) : Math.max(0, hVal(h, k) + Number(el.dataset.d));
      put('habit', h.id, { ['d' + k]: nv }); render(); hAdjSheet(h.id, k); return; }
    case 'newhabit': habitSheet(null); return;
    case 'edithabit': habitSheet(el.dataset.hid); return;
    case 'hemoji': case 'hcolor': case 'hfreq': case 'hgoal': case 'hday': case 'hper': case 'htarget': case 'hremclear': case 'hlim': { const d = hDraft(); if (!d) return;
      if (act === 'hemoji') d.emoji = el.dataset.e; else if (act === 'hcolor') d.color = el.dataset.c; else if (act === 'hfreq') { d.freq = el.dataset.v; if (d.freq === 'month' && d.per <= 7) d.per = 12; if (d.freq === 'week' && d.per > 7) d.per = 3; }
      else if (act === 'hgoal') { d.goal = el.dataset.v; d.target = d.goal === 'min' ? (d.target > 1 ? d.target : 20) : d.goal === 'count' ? (d.target > 1 && d.target < 50 ? d.target : 8) : 1; if (d.goal === 'limit' && (!d.emoji || d.emoji === '💧')) d.emoji = '☕'; }
      else if (act === 'hday') { const i = Number(el.dataset.i); d.days = d.days.includes(i) ? d.days.filter(x => x !== i) : [...d.days, i].sort(); }
      else if (act === 'hper') d.per = Math.min(d.freq === 'month' ? 31 : 7, Math.max(1, d.per + Number(el.dataset.d)));
      else if (act === 'htarget') d.target = Math.max(1, d.target + Number(el.dataset.d) * (d.goal === 'min' ? 5 : 1));
      else if (act === 'hremclear') d.remind = '';
      else if (act === 'hlim') d[el.dataset.f] = Math.max(0, (Number(d[el.dataset.f]) || 0) + Number(el.dataset.d));
      habitSheet(st.habit, d); return; }
    case 'savehabit': { const d = hDraft(); if (!d) return; d.name = d.name.trim(); if (!d.name) { $('#hname').focus(); return; }
      if (d.goal !== 'limit' && d.freq === 'days' && !d.days.length) { toast('Pick at least one day'); return; }
      const f = { name: d.name, emoji: d.emoji, color: d.color, freq: d.freq, days: d.days, per: d.per, goal: d.goal, target: d.goal === 'once' || d.goal === 'limit' ? 1 : d.target, remind: d.remind, limDay: d.limDay, limWeek: d.limWeek, limMonth: d.limMonth };
      const id = st.habit || rid('h_'); put('habit', id, st.habit ? f : { ...f, o: Date.now(), created: new Date().toISOString(), archived: false });
      if (isDesk()) habitsSheet(); else { closeSheet(); if (S.ui.mtab !== 'habits') openHabits(); } render(); toast(st.habit ? 'Habit saved' : `${d.name} added · log it from today`); return; }
    case 'harchive': { const h = S.habits.get(el.dataset.hid); if (!h) return; put('habit', h.id, { archived: !h.archived }); if (isDesk()) habitsSheet(); else closeSheet(); render(); toast(h.archived ? 'Habit restored' : 'Habit archived · its history is kept', true); return; }
    case 'hdelete': { const h = S.habits.get(el.dataset.hid); if (!h) return; put('habit', h.id, { del: new Date().toISOString() }); if (isDesk()) habitsSheet(); else closeSheet(); render(); toast(`${h.name} deleted`, true); return; }
    case 'newboard': boardSheet(null); return;
    case 'editboard': boardSheet(el.dataset.bid); return;
    case 'saveboard': { const name = $('#bname').value.trim(); if (!name) { $('#bname').focus(); return; }
      const secs = $('#bsecs').value.split('\n').map(s => s.trim()).filter(Boolean); const id = el.dataset.bid || rid('b_');
      put('board', id, el.dataset.bid ? { name, sections: secs } : { name, sections: secs, color: '', o: Date.now(), archived: false });
      closeSheet(); if (!el.dataset.bid) { S.ui.src = 'b:' + id; S.ui.board = id; S.ui.panelView = 'list'; } render(); return; }
    case 'delboard': { const id = el.dataset.bid; batch(g => { put('board', id, { del: new Date().toISOString() }, { group: g }); boardTasks(id).forEach(t => put('task', t.id, { board: '', section: '' }, { group: g })); });
      closeSheet(); S.ui.board = null; S.ui.src = 'inbox'; render(); toast('Board deleted; its tasks moved to Inbox', true); return; }
    case 'openboard': S.ui.board = el.dataset.bid; if (!isDesk()) { if (sheetState) removeSheetDom(); if (S.ui.mtab !== 'board') S.ui.mprev = S.ui.mtab; S.ui.mtab = 'board'; if (history.state?.hz !== 'board') history.pushState({ hz: 'board' }, ''); } render(); $('.mm').scrollTop = 0; return;
    case 'boardsback': if (history.state?.hz === 'board') { history.back(); return; } S.ui.board = null; if (!isDesk()) S.ui.mtab = S.ui.mprev || 'hours'; render(); return;
    case 'settings': settingsSheet(); return;
    case 'gcalon': connectGcal(); return;
    case 'signincal': signInWithCalendar(); return;
    case 'gcaloff': await fetch('/api/gcal/disconnect', { method: 'POST' }); mountGcal(); toast('Calendar disconnected'); return;
    case 'gcalsync': { const b = $('#gcalbox'); if (b) b.style.opacity = .6; await syncNow(); render(); mountGcal(); if (b) b.style.opacity = 1; toast('Calendar synced'); return; }
    case 'syncnow': syncNow().then(() => sheetState?.settings && settingsSheet()); return;
    case 'cap': S.prefs.cap = Math.max(1, Math.min(5, S.prefs.cap + Number(el.dataset.d))); put('pref', 'main', { cap: S.prefs.cap }, { quiet: true }); render(); settingsSheet(); return;
    case 'export': { const blob = new Blob([JSON.stringify({ exported: new Date().toISOString(), tasks: [...S.tasks.values()], boards: [...S.boards.values()], habits: [...S.habits.values()], prefs: S.prefs }, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `horizonte-${todayK()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); return; }
  }
});
function captureDest(d = {}) {
  if (d.board) return { board: d.board };
  if (d.when) return d.at ? { when: d.when, at: d.at } : { when: d.when };
  if (isDesk()) { const s = S.ui.src; if (s.startsWith('b:')) return { board: s.slice(2) }; if (s === 'week') return { when: isoWeek(todayK()) }; if (s === 'month') return { when: periodOf('month', todayK()) }; }
  return {};
}
// Desktop start-time field: a typed value plus a popover of 15-minute slots around the workday.
function timeList(inp) {
  $('.timelist')?.remove(); if (!inp) return;
  const pref = S.prefs || {}, from = Math.max(0, toMin(pref.dayStart || '07:00') - 120), to = Math.min(24 * 60, toMin(pref.dayEnd || '20:00') + 180);
  const cur = sheetState?.id && S.tasks.get(sheetState.id)?.at, q = inp.value.trim(), typed = parseTime(q);
  const r = inp.getBoundingClientRect(); let html = '';
  for (let m = from; m < to; m += 15) { const at = `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; html += `<button data-act="timeslot" data-at="${at}" aria-pressed="${at === (typed || cur)}">${clockAP(at)}</button>`; }
  document.body.insertAdjacentHTML('beforeend', `<div class="timelist" role="listbox" style="left:${r.left}px;top:${r.bottom + 4}px;width:${r.width}px">${html}</div>`);
  const list = $('.timelist'); const sel = list.querySelector('[aria-pressed=true]');
  if (sel) list.scrollTop = sel.offsetTop - 80;
  else { // nothing chosen yet: open at the next quarter-hour today, or the start of the workday
    const t = S.tasks.get(sheetState?.id), nowQ = Math.ceil(nowMin() / 15) * 15, start = t?.when === todayK() ? nowQ : toMin(pref.dayStart || '09:00');
    const b = list.querySelector(`[data-at="${pad(Math.floor(start / 60))}:${pad(start % 60)}"]`); if (b) list.scrollTop = b.offsetTop - 4; }
}
document.addEventListener('focusin', (e) => { if (e.target.dataset?.act === 'timein') { e.target.select(); timeList(e.target); } });
document.addEventListener('focusout', (e) => { if (e.target.dataset?.act === 'timein') setTimeout(() => { if (!document.activeElement?.closest?.('.timelist')) timeList(null); }, 120); });
document.addEventListener('input', (e) => { if (e.target.dataset?.act === 'timein') { const at = parseTime(e.target.value); const b = $(`.timelist [data-at="${at}"]`); $$('.timelist [aria-pressed=true]').forEach(x => x.setAttribute('aria-pressed', 'false')); if (b) { b.setAttribute('aria-pressed', 'true'); b.scrollIntoView({ block: 'center' }); } } });
document.addEventListener('keydown', (e) => { if (e.target.dataset?.act !== 'timein') return;
  if (e.key === 'Enter') { e.preventDefault(); const at = parseTime(e.target.value); if (at) { timeList(null); setStart(sheetState.id, at); } else if (!e.target.value.trim()) { timeList(null); put('task', sheetState.id, { at: '' }); render(); taskSheet(sheetState.id); } else e.target.classList.add('bad'); }
  if (e.key === 'Escape') { e.stopPropagation(); timeList(null); e.target.blur(); } });
// Invisible date/time inputs laid over buttons: open the native picker on any click, not only on the browser's tiny icon.
document.addEventListener('click', (e) => { const el = e.target; if (el.classList?.contains('overlay-input') && el.showPicker) { try { el.showPicker(); } catch {} } });
document.addEventListener('change', (e) => {
  const el = e.target, st = sheetState;
  if (el.dataset.act === 'pickdate' && el.value) { put('task', st.id, { when: el.value }); closeSheet(); render(); toast(`Moved to ${periodLabel(el.value)}`, true); }
  else if (el.dataset.act === 'picktime' && el.value) { const t = S.tasks.get(st.id); put('task', st.id, { at: el.value, when: kindOf(t.when) === 'day' ? t.when : todayK() }); render(); taskSheet(st.id); }
  else if (el.dataset.act === 'hremin' && el.value) { const d = hDraft(); if (d) { d.remind = el.value; habitSheet(st.habit, d); } }
  else if (el.dataset.act === 'rvpick' && el.value) { pushTask(el.closest('[data-tid]').dataset.tid, el.value); render(); reviewSheet(); }
  else if (el.dataset.pref) { S.prefs[el.dataset.pref] = el.value; put('pref', 'main', { [el.dataset.pref]: el.value }, { quiet: true }); render(); }
  else if (el.dataset.field) sheetField(el);
  else if (el.dataset.sub != null && st?.id) { const i = +el.dataset.sub, v = el.value.trim(); setSubs(st.id, l => v ? l.map((x, j) => j === i ? { ...x, t: v } : x) : l.filter((_, j) => j !== i)); }
});
document.addEventListener('focusout', (e) => { if (e.target.dataset?.field) sheetField(e.target); });
// Drag the divider between the lists panel and the timeline to resize the panel (persisted in ui.pw). Double-click resets.
document.addEventListener('pointerdown', (e) => {
  const h = e.target.closest('[data-resize=panel]'); if (!h) return;
  const main = h.parentElement, x0 = e.clientX, w0 = main.querySelector('.panel').getBoundingClientRect().width;
  h.setPointerCapture(e.pointerId); h.classList.add('active'); document.body.classList.add('resizing');
  const mv = (ev) => { const w = Math.max(260, Math.min(Math.round(innerWidth * 0.6), w0 + ev.clientX - x0)); main.style.setProperty('--pw', w + 'px'); S.ui.pw = w; };
  const up = () => { h.classList.remove('active'); document.body.classList.remove('resizing'); h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); store.set('ui', S.ui); };
  h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up); e.preventDefault();
});
document.addEventListener('dblclick', (e) => { if (e.target.closest('[data-resize=panel]')) { S.ui.pw = 320; store.set('ui', S.ui); render(); } });
window.addEventListener('popstate', () => {
  if (popping) { popping = false; return; }
  if (sheetState) { removeSheetDom(); render(); return; }
  if (!isDesk() && S.ui.mtab === 'board') { S.ui.board = null; S.ui.mtab = S.ui.mprev || 'hours'; render(); }
  else if (!isDesk() && S.ui.mtab === 'habits') { S.ui.mtab = S.ui.mprev || 'hours'; render(); }
});
document.addEventListener('keydown', (e) => {
  const el = e.target;
  if ((el.id === 'q' || el.id === 'mq') && e.key === 'Escape') { e.preventDefault(); const id = el.id; S.ui.q = ''; el.value = ''; el.blur(); render(); $('#' + id)?.focus(); return; }
  // "/" focuses search on desktop when not typing elsewhere
  if (e.key === '/' && !e.metaKey && !e.ctrlKey && !sheetState && !el.matches('input,textarea,[contenteditable]')) { e.preventDefault(); const q = $('#q'); if (q) { q.focus(); q.select(); } return; }
  if (el.id === 'qa' && e.key === 'Enter') {
    e.preventDefault(); const v = el.value.trim(); if (!v) return;
    const n = addLines(v, { ...captureDest(), src: 'typed' }); el.value = ''; render(); $('#qa')?.focus(); if (n > 1) toast(`Added ${n} tasks`, true); return;
  }
  if (el.id === 'subadd' && e.key === 'Enter') { e.preventDefault(); const v = el.value.trim(); if (!v || !sheetState?.id) return;
    setSubs(sheetState.id, l => [...l, { id: rid('s'), t: v, done: false }]); $('#subadd')?.focus(); return; }
  if (el.classList?.contains('subt') && e.key === 'Enter') { e.preventDefault(); el.blur(); return; }
  if (el.dataset?.addto) {
    if (e.key === 'Escape') { S.ui.adding = null; render(); return; }
    if (e.key === 'Enter') { e.preventDefault(); const v = el.value.trim(); const k = el.dataset.addto; if (v) addLines(v, { when: k }); el.value = ''; render(); $(`#ia-${CSS.escape(k)}`)?.focus(); return; }
  }
  if (el.id === 'newtag') {
    if (e.key === 'Escape') { S.ui.tagAdding = false; taskSheet(sheetState.id); return; }
    if (e.key === 'Enter') { e.preventDefault(); const v = el.value.trim(); S.ui.tagAdding = false; if (v && sheetState?.id) { const id = ensureTag(v); const t = S.tasks.get(sheetState.id); if (id && t && !(t.tags || []).includes(id)) put('task', t.id, { tags: [...(t.tags || []), id] }); } render(); taskSheet(sheetState.id); return; }
    return;
  }
  if (el.id === 'qc-title') {
    if (e.key === 'Escape') { S.ui.draft = null; render(); return; }
    if (e.key === 'Enter') { e.preventDefault(); $('[data-act=qcsave]')?.click(); return; }
    return;
  }
  if (el.classList?.contains('ttl') && e.key === 'Enter') { e.preventDefault(); el.blur(); return; }
  if (el.id === 'dump' && e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { $('[data-act=savecapture]')?.click(); return; }
  if (e.key === 'Escape' && sheetState) { closeSheet(); render(); return; }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !/INPUT|TEXTAREA/.test(el.tagName)) { e.preventDefault(); undo(); return; }
  if (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || e.metaKey || e.ctrlKey || e.altKey || sheetState || !isDesk()) return;
  const k = e.key;
  if (k >= '1' && k <= '7') { S.ui.zoom = ZOOMS[Number(k) - 1][0]; S.ui.pk = null; render(); }
  else if (k === 'n' || k === 'N') { e.preventDefault(); $('#qa')?.focus(); }
  else if (k === 'r' || k === 'R') { e.preventDefault(); summarySheet(todayK()); }
  else if (k === 'd' || k === 'D') { e.preventDefault(); captureSheet(captureDest()); }
  else if (k === 't' || k === 'T') $('[data-act=today]')?.click();
  else if (k === '[' || k === ']') { const s = sources().map(x => x[0]); S.ui.src = s[(s.indexOf(S.ui.src) + (k === ']' ? 1 : s.length - 1)) % s.length]; S.ui.panelView = 'list'; render(); }
  else if (k === '\\') { S.ui.panelHidden = !S.ui.panelHidden; render(); }
});
document.addEventListener('focusout', (e) => { if (e.target.dataset?.addto && !e.target.value.trim()) setTimeout(() => { if (S.ui.adding === e.target.dataset.addto && !document.activeElement?.dataset?.addto) { S.ui.adding = null; render(); } }, 120); });
document.addEventListener('input', (e) => {
  if (e.target.id === 'q' || e.target.id === 'mq') { // search as you type; keep the caret where it was across the re-render
    const id = e.target.id, v = e.target.value, pos = e.target.selectionStart; S.ui.q = v; render(); const el = $('#' + id); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch {} } return; }
  if (e.target.id === 'qc-title' && S.ui.draft) { S.ui.draft.title = e.target.value; const t = $('.draft .t'); if (t) t.innerHTML = esc(e.target.value) || '<span class="muted">(No title)</span>'; } });
// Save the quick-create draft as a task or meeting; returns the new id.
function saveDraft() {
  const D = S.ui.draft; if (!D) return null;
  const id = rid('t_'), title = D.title.trim() || '(No title)';
  put('task', id, { title, notes: '', board: '', section: '', pri: 'normal', status: 'open', dur: D.dur, when: D.k, at: D.at, kind: D.kind || '', color: D.kind === 'meeting' ? (D.color || '') : '', rolls: 0, src: 'typed', created: new Date().toISOString(), o: Date.now() });
  return id;
}

// ── drag and drop (mouse, pen, touch) ─────────────────────────
// Mouse: press and move 5px. Touch: hold 350 ms. On a phone the week rail slides in from the right.
// Full screen in the browser (iPad Safari/Chrome, desktop): hides the address bar and tabs. Not offered when the browser
// can't do it (iPhone) or when Horizonte already runs as a home-screen app.
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
const fsOK = () => (document.fullscreenEnabled || document.webkitFullscreenEnabled) && !matchMedia('(display-mode: standalone)').matches && !navigator.standalone;
const fsBtn = () => fsOK() ? `<button class="btn icon" data-act="fullscreen" aria-label="${fsEl() ? 'Exit full screen' : 'Full screen'}" title="${fsEl() ? 'Exit full screen (Esc)' : 'Full screen'}">${fsEl() ? I.unfull : I.full}</button>` : '';
function toggleFull() {
  const d = document.documentElement;
  if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else (d.requestFullscreen || d.webkitRequestFullscreen).call(d)?.catch?.(() => toast('Full screen isn’t available here'));
}
['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, () => render()));
let drag = null, press = null, suppressClick = false;
let lastPtr = 'mouse'; // pointer type of the latest press, so a click knows whether it came from a finger
document.addEventListener('pointerdown', (e) => { lastPtr = e.pointerType; }, true);
document.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || sheetState) return;
  // Desktop Hours grid, Google Calendar style: press on empty space and drag down to draw a new block,
  // drag the draft to move it, or its bottom edge to resize it. A plain click makes a 30-minute block.
  const grid = e.target.closest('.d .grid[data-drop^="slot:"]');
  if (grid && !e.target.closest('.card[data-tid],.appt,.qc,.nowline') && e.pointerType !== 'touch') { startDraw(e, grid); return; }
  const card = e.target.closest('.card[data-tid]'); if (!card || e.target.closest('input,.ck')) return;
  const resize = e.target.closest('[data-resize]');
  press = { id: card.dataset.tid, card, x: e.clientX, y: e.clientY, type: e.pointerType, resize: !!resize, pid: e.pointerId, t: Date.now(), swipe: null };
  // Phone: the grip at the bottom of a block resizes it straight away, no long press (Google Calendar style).
  if (resize && e.pointerType !== 'mouse') { e.preventDefault(); navigator.vibrate?.(8); startResize(e); return; }
  if (e.pointerType !== 'mouse') press.timer = setTimeout(() => { if (press && !press.swipe) startDrag(e.clientX, e.clientY); }, 350);
});
// Phone: a horizontal swipe on the week strip moves a week, on the hours screen a day (cards keep their own swipe).
let hswipe = null;
document.addEventListener('pointerdown', (e) => {
  if (isDesk() || sheetState || e.pointerType === 'mouse' || e.target.closest('.card[data-tid],input,button')) return;
  const z = e.target.closest('[data-swipe]'); if (!z) return; hswipe = { x: e.clientX, y: e.clientY, pid: e.pointerId, kind: z.dataset.swipe };
}, { passive: true });
document.addEventListener('pointermove', (e) => {
  if (!hswipe || e.pointerId !== hswipe.pid) return; const dx = e.clientX - hswipe.x, dy = e.clientY - hswipe.y;
  if (Math.abs(dy) > 24 && Math.abs(dy) > Math.abs(dx)) { hswipe = null; return; }
  if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.5) { const n = dx < 0 ? 1 : -1, kind = hswipe.kind; hswipe = null;
    if (kind === 'month') S.ui.manchor = periodRange(shiftPeriod(periodOf('month', S.ui.manchor), n))[0]; else { S.ui.mday = addDays(S.ui.mday, kind === 'week' ? 7 * n : n); S.ui.mjump = true; } render(); const mm = $('.mm'); if (mm) { mm.classList.add(n > 0 ? 'in-l' : 'in-r'); setTimeout(() => mm.classList.remove('in-l', 'in-r'), 240); } navigator.vibrate?.(8); }
}, { passive: true });
document.addEventListener('pointerup', () => { hswipe = null; }); document.addEventListener('pointercancel', () => { hswipe = null; });
document.addEventListener('pointermove', (e) => {
  if (drag) { e.preventDefault(); moveDrag(e.clientX, e.clientY); return; }
  if (!press || e.pointerId !== press.pid) return;
  const dx = e.clientX - press.x, dy = e.clientY - press.y;
  if (press.type === 'mouse') { if (Math.hypot(dx, dy) > 5) { if (press.resize) startResize(e); else startDrag(e.clientX, e.clientY); } return; }
  // touch before the long press fires: horizontal = swipe, vertical = let the list scroll
  if (!press.swipe && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.5 && !isDesk()) { press.swipe = true; clearTimeout(press.timer); press.card.classList.add('swiping'); }
  if (press.swipe) { swipeMove(dx); return; }
  if (Math.hypot(dx, dy) > 10) { clearTimeout(press.timer); press = null; }
});
document.addEventListener('pointerup', (e) => { if (drag) { endDrag(e.clientX, e.clientY); return; } if (press?.swipe) swipeEnd(e.clientX - press.x); if (press) clearTimeout(press.timer); press = null; });
document.addEventListener('pointercancel', () => { if (drag) cancelDrag(); if (press?.swipe) swipeEnd(0); if (press) clearTimeout(press.timer); press = null; });
document.addEventListener('touchmove', (e) => { if (drag || press?.swipe || resizing) e.preventDefault(); }, { passive: false });
// Desktop right-click menu on a task card: the common actions without opening the sheet.
function closeMenu() { $('.ctxmenu')?.remove(); }
function subMenu(i, x, y) {
  const t = S.tasks.get(sheetState?.id), sb = t && subsOf(t)[i]; if (!sb) return; closeMenu();
  const sw = GCOLORS.map(([c, hex, name]) => c === '' ? `<button class="sw none" data-act="sm-color" data-i="${i}" data-c="" aria-label="No colour" aria-pressed="${!sb.color}" title="None"></button>` : `<button class="sw" data-act="sm-color" data-i="${i}" data-c="${c}" style="background:${hex}" aria-label="${name}" aria-pressed="${String(sb.color || '') === c}" title="${name}"></button>`).join('');
  const em = `<button class="none" data-act="sm-emoji" data-i="${i}" data-e="" aria-pressed="${!sb.emoji}">None</button>` + EMOJIS.map(e => `<button data-act="sm-emoji" data-i="${i}" data-e="${e}" aria-pressed="${sb.emoji === e}">${e}</button>`).join('');
  document.body.insertAdjacentHTML('beforeend', `<div class="ctxmenu submenu" role="menu"><div class="cmlbl">Colour</div><div class="swatches">${sw}</div><div class="cmlbl">Emoji</div><div class="emopick">${em}</div></div>`);
  const m = $('.ctxmenu'), r = m.getBoundingClientRect();
  m.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px'; m.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
}
// Phone: hold a subtask row for half a second to open its colour/emoji menu (iOS never fires contextmenu).
let subHold = null;
document.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch') return; const sr = e.target.closest('.sheet .subrow[data-i]'); if (!sr || e.target.closest('.ck, .subx')) return;
  const x = e.clientX, y = e.clientY; clearTimeout(subHold?.t);
  subHold = { x, y, t: setTimeout(() => { subHold = null; document.activeElement?.blur(); navigator.vibrate?.(10); subMenu(+sr.dataset.i, x, y + 8); }, 500) };
});
// Phone: hold a habit for half a second to set an exact amount or undo.
let hHold = null;
document.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch') return; const ht = e.target.closest('[data-act=hlog]'); if (!ht) return;
  const x = e.clientX, y = e.clientY; clearTimeout(hHold?.t);
  hHold = { x, y, t: setTimeout(() => { hHold = null; if (sheetState?.hadj === ht.dataset.hid) return; navigator.vibrate?.(10); suppressClick = true; setTimeout(() => { suppressClick = false; }, 600); hAdjSheet(ht.dataset.hid, ht.dataset.k); }, 500) };
});
['pointerup', 'pointercancel', 'pointermove'].forEach(ev => document.addEventListener(ev, (e) => { if (hHold && (e.type !== 'pointermove' || Math.hypot(e.clientX - hHold.x, e.clientY - hHold.y) > 8)) { clearTimeout(hHold.t); hHold = null; } }));
const subHoldCancel = (e) => { if (subHold && (e.type !== 'pointermove' || Math.hypot(e.clientX - subHold.x, e.clientY - subHold.y) > 8)) { clearTimeout(subHold.t); subHold = null; } };
['pointerup', 'pointercancel', 'pointermove'].forEach(ev => document.addEventListener(ev, subHoldCancel));
document.addEventListener('contextmenu', (e) => {
  const ht = e.target.closest('[data-act=hlog]');
  // Android turns a long press into contextmenu and cancels the pointer, so the hold timer never fires: open it from here.
  if (ht) { e.preventDefault(); clearTimeout(hHold?.t); hHold = null; if (sheetState?.hadj === ht.dataset.hid) return;
    if (e.pointerType === 'touch' || lastPtr === 'touch') { navigator.vibrate?.(10); suppressClick = true; setTimeout(() => { suppressClick = false; }, 600); }
    hAdjSheet(ht.dataset.hid, ht.dataset.k); return; }
  const sr = e.target.closest('.sheet .subrow[data-i]');
  if (sr) { e.preventDefault(); subMenu(+sr.dataset.i, e.clientX, e.clientY); return; }
  const card = e.target.closest('.card[data-tid]'); if (!card) return; e.preventDefault();
  if (!isDesk() || e.pointerType === 'touch') return;
  const t = S.tasks.get(card.dataset.tid); if (!t) return; closeMenu();
  const done = t.status === 'done', mtg = t.kind === 'meeting', tk = todayK();
  const item = (act, label, extra = '') => `<button data-act="${act}" data-tid="${t.id}" ${extra}>${label}</button>`;
  const items = [
    item('cm-done', done ? 'Mark not done' : 'Mark done'),
    item('cm-open', 'Open…'),
    !done && !mtg ? item('cm-timer', t.timer ? 'Stop timer' : 'Start timer') : '',
    '<hr>',
    t.when !== tk ? item('cm-when', 'Today', `data-w="${tk}"`) : '', t.when !== addDays(tk, 1) ? item('cm-when', 'Tomorrow', `data-w="${addDays(tk, 1)}"`) : '',
    t.when !== isoWeek(tk) ? item('cm-when', 'This week', `data-w="${isoWeek(tk)}"`) : '', t.when ? item('cm-when', 'Unschedule', 'data-w=""') : '',
    '<hr>', item('cm-pin', t.pinned ? 'Unpin' : 'Pin to top of lists'),
    mtg ? '' : item('cm-pri', t.pri === 'target' ? 'Remove target' : 'Make target', `data-p="${t.pri === 'target' ? 'normal' : 'target'}"`) + item('cm-pri', t.pri === 'someday' ? 'Not someday' : 'Someday', `data-p="${t.pri === 'someday' ? 'normal' : 'someday'}"`),
    '<hr>', item('cm-delete', 'Delete', 'class="danger"')].filter(Boolean).join('');
  document.body.insertAdjacentHTML('beforeend', `<div class="ctxmenu" role="menu">${items}</div>`);
  const m = $('.ctxmenu'), r = m.getBoundingClientRect();
  m.style.left = Math.min(e.clientX, innerWidth - r.width - 8) + 'px'; m.style.top = Math.min(e.clientY, innerHeight - r.height - 8) + 'px';
});
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.ctxmenu')) closeMenu(); }, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); }, true);
window.addEventListener('blur', closeMenu); window.addEventListener('scroll', closeMenu, true);

function swipeMove(dx) {
  const c = press.card; c.style.transform = `translateX(${dx}px)`;
  let hint = c.querySelector('.swipe-hint'); if (!hint) { c.insertAdjacentHTML('afterbegin', '<div class="swipe-hint"></div>'); hint = c.querySelector('.swipe-hint'); }
  hint.style.background = dx > 0 ? 'var(--ok)' : 'var(--now)'; hint.style.justifyContent = dx > 0 ? 'flex-start' : 'flex-end';
  hint.style.transform = `translateX(${-dx}px)`; hint.style.width = '100%'; hint.style.zIndex = -1;
  hint.textContent = dx > 0 ? (S.tasks.get(press.id)?.status === 'done' ? 'Not done' : 'Done') : 'Delete';
  c.style.zIndex = 1;
}
function swipeEnd(dx) {
  const c = press.card, id = press.id; suppressClick = Math.abs(dx) > 12;
  setTimeout(() => { suppressClick = false; }, 50);
  if (Math.abs(dx) > 80 && !S.ui.hintSeen) { S.ui.hintSeen = true; store.set('hintSeen', true); } // they know how to swipe now
  if (dx > 80) { navigator.vibrate?.(15); toggleDone(id); return; }
  // Swipe left deletes (the toast has Undo); scheduling is a hold-and-drag or a tap into the sheet.
  if (dx < -100) { navigator.vibrate?.(15); c.style.transition = 'transform 150ms ease-out'; c.style.transform = 'translateX(-110%)'; setTimeout(() => { put('task', id, { del: new Date().toISOString() }); render(); toast('Deleted', true); }, 140); return; }
  c.style.transition = 'transform 150ms ease-out'; c.style.transform = ''; setTimeout(() => { c.querySelector('.swipe-hint')?.remove(); c.classList.remove('swiping'); c.style.transition = ''; }, 160);
}
function startDrag(x, y) {
  const p = press; if (!p) return; press = null; clearTimeout(p.timer);
  const r = p.card.getBoundingClientRect();
  const ghost = p.card.cloneNode(true); ghost.classList.add('ghost'); ghost.style.width = (isDesk() ? r.width : Math.min(r.width, innerWidth * 0.7)) + 'px'; ghost.style.height = (isDesk() ? Math.min(r.height, 80) : 44) + 'px';
  ghost.style.left = '0px'; ghost.style.top = '0px'; ghost.style.position = 'fixed'; ghost.style.right = 'auto';
  (isDesk() ? document.body : $('.m')).appendChild(ghost);
  p.card.classList.add('dragging'); document.body.classList.add('is-dragging');
  drag = { id: p.id, card: p.card, ghost, ox: x - r.left, oy: y - r.top, over: null, rail: null };
  if (!isDesk()) { navigator.vibrate?.(20); const t = S.tasks.get(p.id); drag.rail = openDayDrop(kindOf(t?.when) === 'day' && t.when >= todayK() ? t.when : todayK()); }
  moveDrag(x, y);
}
// Phone drag: holding a task opens a full-screen day. Drop on an hour; hold at the right or left edge to change day.
const MHPX = 52, MH0 = 6, MH1 = 24;
function openDayDrop(k) {
  const el = document.createElement('div'); el.className = 'daydrop'; el.setAttribute('aria-hidden', 'true');
  $('.m').appendChild(el); renderDayDrop(el, k);
  const sc = el.querySelector('.dd-scroll'), n = new Date();
  const startH = k === todayK() ? n.getHours() - 1 : toMin(S.prefs.dayStart) / 60 - 1;
  sc.scrollTop = Math.max(0, (startH - MH0) * MHPX);
  requestAnimationFrame(() => el.classList.add('in')); return el;
}
// What a day brings to the phone drop screen: its title and its blocks.
function dayDropParts(k) {
  const d = parseD(k), rel = relDay(k);
  const items = placedOn(k).filter(t => t.at && (!drag || t.id !== drag.id));
  const blocks = items.map(t => { const top = (toMin(t.at) / 60 - MH0) * MHPX, ht = Math.max(20, (t.dur || 30) / 60 * MHPX - 2);
    return `<div class="dd-b ${t.kind === 'meeting' ? 'mt' : ''}" style="${colorStyle(t)}top:${top}px;height:${ht}px">${esc(t.title)} · ${clock(t.at)}</div>`; }).join('');
  let now = ''; if (k === todayK()) { const n = new Date(), m = n.getHours() * 60 + n.getMinutes(); now = `<div class="nowline" data-h0="${MH0}" data-hpx="${MHPX}" style="top:${(m / 60 - MH0) * MHPX}px"></div>`; }
  return { rel, title: `<div class="dd-title"><b>${DOWL[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}</b>${rel ? ` <span class="pill">${rel}</span>` : ''}<small>${loadText(k)} · hold at an edge to change day</small></div>`,
    grid: `<div class="dd-grid" data-drop="slot:${k}" data-hpx="${MHPX}" data-h0="${MH0}" style="height:${(MH1 - MH0) * MHPX}px">${blocks}${now}</div>` };
}
// Swaps what a window shows. With a direction the day turns like a page under the task being held (v63): the one on
// screen leaves toward the side the finger came from, the next comes in from the edge it rests on.
function ddSwap(win, html, dir) {
  win.querySelectorAll('.out').forEach(x => x.remove()); // a turn still on its way: let it go
  const old = win.lastElementChild; win.insertAdjacentHTML('beforeend', html); if (!old) return;
  if (!dir) { old.remove(); return; }
  const neu = win.lastElementChild;
  old.removeAttribute('data-drop'); old.classList.add('out', dir > 0 ? 'to-l' : 'to-r'); neu.classList.add(dir > 0 ? 'from-r' : 'from-l');
  const done = () => { old.remove(); neu.classList.remove('from-r', 'from-l'); };
  old.addEventListener('animationend', done, { once: true }); setTimeout(done, 520); // the timeout covers a tab in the background
}
function renderDayDrop(el, k, dir = 0) {
  if (!el.firstChild) { // the frame is drawn once: the arrows, the two slots and the hours stay still while the days pass
    let rows = ''; for (let h = MH0; h < MH1; h++) rows += `<div class="dd-h" style="height:${MHPX}px"><span>${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}</span></div>`;
    el.innerHTML = `<div class="dd-top"><div class="dd-edge">‹</div><div class="dd-win"></div><div class="dd-edge">›</div></div>
<div class="dd-strip"><div class="slot" data-day></div><div class="slot" data-drop="list">Unschedule</div></div>
<div class="dd-scroll"><div class="dd-wrap"><div class="dd-rows">${rows}</div><div class="dd-win days"></div></div></div>`;
  }
  const p = dayDropParts(k), [tw, gw] = el.querySelectorAll('.dd-win'), any = el.querySelector('.slot[data-day]');
  el.querySelectorAll('.over').forEach(x => x.classList.remove('over'));
  any.dataset.drop = 'day:' + k; any.textContent = `Anytime ${p.rel || dayShort(k)}`;
  el.dataset.k = k; el.classList.toggle('first', k <= todayK()); // nothing before today
  ddSwap(tw, p.title, dir); ddSwap(gw, p.grid, dir);
}
function dropAt(x, y) {
  const el = document.elementFromPoint(x, y); if (!el) return null;
  const t = el.closest('[data-drop]'); if (!t) return null;
  if (drag?.rail && !t.closest('.daydrop')) return null; // on a phone, only the full-screen day takes drops
  return t;
}
let autoScroll = null;
function moveDrag(x, y) {
  const d = drag; const gx = d.rail ? Math.min(x - d.ox, x - d.ghost.offsetWidth * 0.55) : x - d.ox, gy = d.rail ? y - d.ghost.offsetHeight - 18 : y - d.oy;
  d.ghost.style.transform = `translate(${gx}px, ${gy}px) rotate(-1.5deg)`;
  const t = dropAt(x, y);
  if (d.over !== t) { d.over?.classList.remove('over'); t?.classList.add('over'); if (d.over?.dataset.drop?.startsWith('slot')) $('.slotline')?.remove(); d.over = t; }
  if (t?.dataset.drop.startsWith('slot:')) {
    const r = t.getBoundingClientRect(), dur = S.tasks.get(d.id)?.dur || 30;
    const hpx = Number(t.dataset.hpx) || HPX, h0 = t.dataset.h0 != null ? Number(t.dataset.h0) : H0(), yy = d.rail ? y - 10 : y - d.oy + 6;
    let m = Math.round(((yy - r.top) / hpx * 60 + h0 * 60) / 15) * 15; m = Math.max(0, Math.min(24 * 60 - dur, m)); d.slot = fromMin(m);
    let line = t.querySelector('.slotline'); if (!line) { t.insertAdjacentHTML('beforeend', '<div class="slotline"><span></span></div>'); line = t.querySelector('.slotline'); }
    line.style.top = ((m / 60 - h0) * hpx) + 'px'; line.firstElementChild.textContent = clock(d.slot);
  }
  // phone: edges change the day, top/bottom scroll the hours
  if (d.rail) {
    clearInterval(autoScroll);
    const dir = x > innerWidth - 34 ? 1 : x < 34 ? -1 : 0;
    if (dir !== d.edgeDir) { clearTimeout(d.edgeTimer); d.edgeDir = dir; d.rail.classList.toggle('edge-r', dir > 0); d.rail.classList.toggle('edge-l', dir < 0); // the edge lights up, then the day slides
      if (dir) d.edgeTimer = setTimeout(function flip() { if (!drag || drag.edgeDir !== dir) return; const nk = addDays(d.rail.dataset.k, dir); if (dir < 0 && nk < todayK()) return;
        renderDayDrop(d.rail, nk, dir); d.over = null; navigator.vibrate?.(8); d.edgeTimer = setTimeout(flip, 900); }, 550); }
    const sc = d.rail.querySelector('.dd-scroll'), r = sc.getBoundingClientRect(); let vy = 0;
    if (y > r.bottom - 60) vy = 10; else if (y < r.top + 50 && y > r.top - 40) vy = -10;
    if (vy) autoScroll = setInterval(() => { sc.scrollTop += vy; }, 16);
    return;
  }
  // auto-scroll the timeline near its edges
  const tl = $('.tl'); clearInterval(autoScroll);
  if (tl && isDesk()) { const r = tl.getBoundingClientRect(); let vx = 0, vy = 0;
    if (S.ui.zoom === 'hours') { // Hours shows two days and does not scroll sideways: holding at an edge turns the page a day at a time
      const dir = x > r.right - 48 && x < r.right + 10 ? 1 : x < r.left + 48 && x > r.left - 10 ? -1 : 0;
      if (dir !== d.edgeDir) { clearTimeout(d.edgeTimer); d.edgeDir = dir; tl.classList.toggle('edge-r', dir > 0); tl.classList.toggle('edge-l', dir < 0);
        if (dir) d.edgeTimer = setTimeout(function flip() { if (!drag || drag.edgeDir !== dir) return;
          const st = $(".tl")?.scrollTop || 0; S.ui.hday = addDays(S.ui.hday, dir); render(); const t2 = $('.tl'); if (t2) { t2.scrollTop = st; t2.classList.toggle('edge-r', dir > 0); t2.classList.toggle('edge-l', dir < 0); }
          $(`.tl [data-tid="${d.id}"]`)?.classList.add('dragging'); d.over = null; $('.slotline')?.remove(); d.edgeTimer = setTimeout(flip, 800); }, 450); }
    } else if (x > r.right - 60 && x < r.right + 10) vx = 14; else if (x < r.left + 40 && x > r.left - 10) vx = -14;
    if (S.ui.zoom === 'hours') { if (y > r.bottom - 50) vy = 12; else if (y < r.top + 40 && y > r.top - 10) vy = -12; }
    if (vx || vy) autoScroll = setInterval(() => { tl.scrollLeft += vx; tl.scrollTop += vy; }, 16); }
}
function cleanupDrag() {
  clearInterval(autoScroll); const d = drag; drag = null;
  d.ghost.remove(); d.card.classList.remove('dragging'); d.over?.classList.remove('over'); $('.slotline')?.remove(); document.body.classList.remove('is-dragging');
  clearTimeout(d.edgeTimer); $('.tl')?.classList.remove('edge-r', 'edge-l'); if (d.rail) { d.rail.classList.remove('in'); setTimeout(() => d.rail.remove(), 200); }
  suppressClick = true; setTimeout(() => { suppressClick = false; }, 50);
  return d;
}
function cancelDrag() { cleanupDrag(); }
function endDrag(x, y) {
  const d = cleanupDrag(), t = d.over; if (!t) return;
  const [kind, val] = t.dataset.drop.split(/:(.*)/s), task = S.tasks.get(d.id); if (!task) return;
  if (!isDesk() && (kind === 'day' || kind === 'slot')) { if (S.ui.mtab !== 'hours' || S.ui.mday !== val) { S.ui.mtab = 'hours'; S.ui.mday = val; S.ui.mjump = true; S.ui.board = null; } }
  if (kind === 'day') { if (task.when === val && kindOf(task.when) === 'day' && !task.at) { render(); return; } place(d.id, val, kindOf(task.when) === 'day' && task.when !== val ? task.at : '', null); }
  else if (kind === 'slot') place(d.id, val, d.slot, `${dayShort(val)} ${clockAP(d.slot)}`);
  if (!isDesk() && (kind === 'day' || kind === 'slot')) $(`.m .mm [data-tid="${d.id}"]`)?.scrollIntoView({ block: 'center' });
  else if (kind === 'period') place(d.id, val, '');
  else if (kind === 'list') { if (task.when) place(d.id, null, ''); }
  else if (kind === 'board') { if ((task.board || '') !== val) { put('task', d.id, { board: val, section: '' }); render(); toast(`Moved to ${val ? S.boards.get(val)?.name : 'Inbox'}`, true); } }
  if (navigator.vibrate && d.rail) navigator.vibrate(10);
}
function startDraw(e, grid) {
  e.preventDefault();
  const k = grid.dataset.drop.slice(5), hpx = Number(grid.dataset.hpx), h0 = Number(grid.dataset.h0), r = grid.getBoundingClientRect();
  const minAt = (y) => Math.max(0, Math.min(24 * 60, Math.round(((y - r.top) / hpx * 60 + h0 * 60) / 15) * 15));
  const onDraft = e.target.closest('.draft'), resize = !!e.target.closest('[data-draftresize]');
  // A popover is open and the press is elsewhere: that press only dismisses it (Google Calendar does the same).
  if (S.ui.draft && !onDraft) { S.ui.draft = null; render(); suppressClick = true; setTimeout(() => { suppressClick = false; }, 50); return; }
  const D0 = S.ui.draft && S.ui.draft.k === k ? { ...S.ui.draft } : null;
  const m0 = minAt(e.clientY), y0 = e.clientY; let moved = false;
  // Fresh press on empty space: a new draft starts here (replaces any open one).
  if (!onDraft) S.ui.draft = { k, at: fromMin(Math.min(m0, 24 * 60 - 30)), dur: 30, kind: S.ui.draft?.kind || '', color: S.ui.draft?.color || '', title: '', durSet: false };
  const D = S.ui.draft;
  let el = grid.querySelector('.draft');
  const paint = () => { if (!el) { grid.insertAdjacentHTML('beforeend', `<div class="card draft ${D.kind === 'meeting' ? 'meeting' : ''}"><div class="body"><span class="t">${esc(D.title) || '<span class="muted">(No title)</span>'}</span></div><span class="meta"></span></div>`); el = grid.querySelector('.draft'); }
    el.style.top = ((toMin(D.at) / 60 - h0) * hpx + 1) + 'px'; el.style.height = Math.max(24, D.dur / 60 * hpx - 2) + 'px';
    el.querySelector('.meta').textContent = `${clock(D.at)} – ${clock(fromMin(toMin(D.at) + D.dur))}`; };
  grid.querySelector('.qc')?.remove(); if (!onDraft) paint();
  document.body.classList.add('is-dragging');
  const mv = (ev) => {
    if (!moved && Math.abs(ev.clientY - y0) < 4) return; moved = true;
    const m = minAt(ev.clientY);
    if (resize) { const want = Math.round((D0.dur + (ev.clientY - y0) / hpx * 60) / 15) * 15; D.dur = Math.max(15, Math.min(24 * 60 - toMin(D0.at), want)); D.durSet = true; }
    else if (onDraft) { let a = toMin(D0.at) + (m - m0); a = Math.max(0, Math.min(24 * 60 - D0.dur, a)); D.at = fromMin(a); }
    else { const a = Math.min(m0, m), b = Math.max(m0, m); D.at = fromMin(Math.min(a, 24 * 60 - 15)); D.dur = Math.max(15, b - a); D.durSet = D.dur !== 30; }
    paint();
  };
  const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.body.classList.remove('is-dragging');
    suppressClick = true; setTimeout(() => { suppressClick = false; }, 50);
    render(); const inp = $('#qc-title'); if (inp) { inp.focus(); if (onDraft && !moved) inp.select(); } };
  document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
}
let resizing = false;
function startResize(e) {
  const p = press; press = null; const t = S.tasks.get(p.id); if (!t) return;
  const hpx = isDesk() ? HPX : MG, step = 15; // both grids are 56 px an hour today; kept apart so either can change
  const startDur = t.dur || 30, y0 = p.y; let cur = startDur; document.body.classList.add('is-dragging'); p.card.classList.add('resizing'); resizing = true;
  const mv = (ev) => { const n = Math.max(15, Math.round((startDur + (ev.clientY - y0) / hpx * 60) / step) * step);
    if (n !== cur && !isDesk()) navigator.vibrate?.(4); cur = n;
    const ph = Math.max(24, cur / 60 * hpx - 2); p.card.style.height = ph + 'px'; p.card.classList.toggle('short', ph < 34); const m = p.card.querySelector('.meta'); if (m) m.textContent = `${clock(t.at)} – ${clock(fromMin(toMin(t.at) + cur))}`; };
  const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); document.body.classList.remove('is-dragging'); resizing = false;
    suppressClick = true; setTimeout(() => { suppressClick = false; }, 50); if (cur !== startDur) { put('task', p.id, { dur: cur }); toast(`${fmtDur(cur)}`, true); } render(); };
  document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
}

// ── start ─────────────────────────────────────────────────────
let lastDay = todayK();
async function start() {
  try { await loadAll(); } catch (err) { console.error('local storage unavailable', err); }
  ensureDefaults();
  try { const zone = Intl.DateTimeFormat().resolvedOptions().timeZone; if (zone && S.prefs.tz !== zone) put('pref', 'main', { tz: zone }, { quiet: true }); } catch {}
  applyTheme(); render(); whoami();
  matchMedia('(min-width: 900px)').addEventListener('change', () => { closeSheet(); render(); });
  // Keyboard height for the phone sheet (iOS lays the keyboard over the page instead of shrinking it): --kb lifts the sheet above it.
  if (visualViewport) { const kb = () => { const h = Math.max(0, Math.round(innerHeight - visualViewport.height - visualViewport.offsetTop)); document.documentElement.style.setProperty('--kb', (h > 60 ? h : 0) + 'px'); };
    visualViewport.addEventListener('resize', kb); visualViewport.addEventListener('scroll', kb); }
  addEventListener('online', () => { render(); syncNow(); }); addEventListener('offline', render);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (todayK() !== lastDay) { lastDay = todayK(); S.ui.anchor = addDays(lastDay, -1); S.ui.hday = lastDay; render(); } syncNow(); } });
  setInterval(() => { if (todayK() !== lastDay) { lastDay = todayK(); S.ui.anchor = addDays(lastDay, -1); S.ui.hday = lastDay; } if (!sheetState && !drag && !press && !S.ui.draft && !document.activeElement?.matches('input,textarea')) render(); }, 60000);
  setInterval(syncNow, 60000);
  // The now line moves by itself, without a full redraw: every 15 s, and the moment the app comes back to the front (phones pause
  // timers in the background, and the full redraw above waits while a sheet or a text box is open).
  const tickNow = () => { const n = new Date(), m = n.getHours() * 60 + n.getMinutes();
    for (const el of $$('.nowline[data-hpx]')) { el.style.top = (m / 60 - +el.dataset.h0) * +el.dataset.hpx + 'px'; const sp = el.querySelector('span'); if (sp) sp.textContent = `Now ${clock(fromMin(m))}`; } };
  setInterval(tickNow, 15000);
  const back = () => { if (document.visibilityState !== 'visible') return; tickNow();
    if (!sheetState && !drag && !press && !S.ui.draft && !document.activeElement?.matches('input,textarea')) render(); };
  document.addEventListener('visibilitychange', back); window.addEventListener('focus', back); window.addEventListener('pageshow', back);
  // New releases take over by themselves: the worker is re-checked whenever the app comes back to the front, and when a new one
  // takes control the page reloads (unless something is mid-edit; then on the next return). A phone that was left open on an
  // old build no longer stays there.
  if ('serviceWorker' in navigator && location.hostname !== 'localhost') {
    navigator.serviceWorker.register('/sw.js').then(reg => {
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
      setInterval(() => reg.update().catch(() => {}), 30 * 60000);
    }).catch(() => {});
    let had = !!navigator.serviceWorker.controller, pending = false;
    const reloadSoon = () => { if (sheetState || drag || press || S.ui.draft || document.activeElement?.matches('input,textarea')) { pending = true; return; } location.reload(); };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) reloadSoon(); had = true; });
    document.addEventListener('visibilitychange', () => { if (pending && document.visibilityState === 'visible') reloadSoon(); });
  }
}
start();
