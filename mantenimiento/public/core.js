/* Esmero, el mantenimiento de Dos Búhos — shared pieces (plain JS, no build step). The planner is in planner.js, the other screens in app.js and more.js. */
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const APP = $('#app');
const NAV = $('#nav');

// What every screen needs: who I am, areas (the coloured tags), contacts, equipment names, people, settings.
const S = { user: null, areas: [], providers: [], equipment: [], pets: [], users: [], settings: {}, today: null };
const C = { open: null, openAt: 0 };          // cache: open pendientes, so the list paints at once on a weak signal
const UI = { lastFocus: null, lateN: 0 };

const PRIO = { 1: 'Urgente', 2: 'Alta', 3: 'Normal', 4: 'Baja' };
const PRIO_HINT = { 1: 'Peligro, fuga o detiene el servicio', 2: 'Hay que verlo hoy o mañana', 3: 'Esta semana', 4: 'Cuando se pueda' };
const STATUS = { pendiente: 'Por hacer', en_proceso: 'En curso', en_espera: 'Esperando', hecha: 'Hecho', cancelada: 'No aplica' };
const WAIT = { material: 'Esperando material', proveedor: 'Esperando al externo' };
const OPEN = ['pendiente', 'en_proceso', 'en_espera'];
const COLORS = ['red', 'orange', 'amber', 'yellow', 'green', 'teal', 'cyan', 'blue', 'indigo', 'purple', 'pink', 'grey'];
const COLOR_NAME = { red: 'rojo', orange: 'naranja', amber: 'ámbar', yellow: 'amarillo', green: 'verde', teal: 'verde azulado', cyan: 'turquesa', blue: 'azul', indigo: 'índigo', purple: 'morado', pink: 'rosa', grey: 'gris' };
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
// The oficios a contact is tagged with, in the order Contactos shows them. A contact can have several.
const TRADES = ['Electricidad', 'Luz (CFE)', 'Plomería', 'Gas', 'Calentadores', 'Refrigeración', 'Equipo de bodega', 'Albañilería', 'Tablaroca',
  'Impermeabilización', 'Pisos y concreto', 'Pintura', 'Herrería', 'Carpintería', 'Tapicería', 'Internet y sistemas', 'Gases (CO₂, argón)',
  'Riego', 'Tractores', 'Mecánica automotriz', 'Veterinario', 'Jardinería', 'Cerrajería', 'Limpieza'];
// Equipos by type, in the order the list shows them (Eric, 25 Nov 2026), and how each one is.
// Anyone can add a type of their own in the form; these are the ones that are always there.
const EQUIP_CATS = ['Equipo de bodega', 'Refrigeración', 'Agua y bombas', 'Cocina', 'Energía', 'Fuentes', 'Cómputo y sistemas', 'Vehículos', 'Maquinaria agrícola', 'Mobiliario', 'Otros'];
const EQUIP_HINT = { 'Equipo de bodega': 'Tanques, bombas, prensa, medidores de pH', 'Cómputo y sistemas': 'Laptops, terminales, impresoras', 'Maquinaria agrícola': 'Tractor, motosierras, desbrozadoras', Mobiliario: 'Sillas, mesas, mesas de picnic' };
const EQ_STATE = { ok: ['Funciona', 'ok'], falla: ['Con falla', 'warn'], reparacion: ['En reparación', 'warn'], baja: ['Fuera de servicio', 'bad'] };
const eqState = (e) => (EQ_STATE[e.state] ? { text: EQ_STATE[e.state][0], cls: EQ_STATE[e.state][1] } : { text: 'Por confirmar', cls: 'muted' });
// A colour per oficio and per type of equipment, so each group reads as its own block (Eric, 25 Nov 2026).
const TRADE_COLOR = { Electricidad: 'yellow', 'Luz (CFE)': 'amber', Plomería: 'blue', Gas: 'orange', Calentadores: 'red', Refrigeración: 'cyan', 'Equipo de bodega': 'purple',
  Albañilería: 'orange', Tablaroca: 'grey', Impermeabilización: 'teal', 'Pisos y concreto': 'grey', Pintura: 'pink', Herrería: 'indigo', Carpintería: 'amber', Tapicería: 'pink',
  'Internet y sistemas': 'blue', 'Gases (CO₂, argón)': 'cyan', Riego: 'teal', Tractores: 'green', 'Mecánica automotriz': 'red', Veterinario: 'green', Jardinería: 'green', Cerrajería: 'grey', Limpieza: 'teal' };
const EQUIP_COLOR = { 'Equipo de bodega': 'purple', Refrigeración: 'cyan', 'Agua y bombas': 'blue', Cocina: 'orange', Energía: 'yellow', Fuentes: 'teal', 'Cómputo y sistemas': 'indigo', Vehículos: 'red', 'Maquinaria agrícola': 'green', Mobiliario: 'amber', Otros: 'grey' };
const EQUIP_ICON = { 'Equipo de bodega': 'barrel', Refrigeración: 'snow', 'Agua y bombas': 'drop', Cocina: 'pot', Energía: 'bolt', Fuentes: 'fountain', 'Cómputo y sistemas': 'laptop', Vehículos: 'truck', 'Maquinaria agrícola': 'leaf', Mobiliario: 'chair', Otros: 'box' };
const eqIcon = (c) => EQUIP_ICON[c] || 'wrench';
const groupColor = (map, name) => map[name] || COLORS_ALL[[...String(name)].reduce((n, ch) => n + ch.charCodeAt(0), 0) % COLORS_ALL.length];
const COLORS_ALL = ['red', 'orange', 'amber', 'green', 'teal', 'cyan', 'blue', 'indigo', 'purple', 'pink'];
const tagsOf = (p) => { try { const v = JSON.parse((p && p.tags) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };

// ---------- small tools ----------
const ic = (n, cls = '') => `<svg aria-hidden="true"${cls ? ` class="${cls}"` : ''}><use href="#i-${n}"/></svg>`;
function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function store(key, val) {
  try {
    if (val === undefined) return JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify(val));
  } catch { /* private mode: nothing is remembered, nothing breaks */ }
  return null;
}
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const first = (name) => String(name || '').trim().split(/\s+/)[0] || '';
const initials = (name) => String(name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();
const debounce = (fn, ms = 250) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const money = (n) => '$' + Number(n || 0).toLocaleString('es-MX', { maximumFractionDigits: 0 });

// ---------- dates (the day is the phone's day; the server answers with San Miguel's) ----------
const pad2 = (n) => String(n).padStart(2, '0');
const ymdOf = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const todayStr = () => S.today || ymdOf(new Date());
const ymdDate = (ymd) => { const [y, m, d] = ymd.split('-').map(Number); return new Date(y, m - 1, d); };
const parseUTC = (s) => (s ? new Date(s.replace(' ', 'T') + 'Z') : null);
const localYmd = (s) => { const d = parseUTC(s); return d ? ymdOf(d) : null; };
function daysBetween(a, b) {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}
function addDays(ymd, n) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
// "hoy", "mañana", "jue 26 nov", "3 mar 2027"
function fmtDay(ymd, { weekday = false, rel = true } = {}) {
  if (!ymd) return '';
  const d = ymdDate(ymd);
  const diff = daysBetween(todayStr(), ymd);
  if (rel && diff === 0) return 'hoy';
  if (rel && diff === 1) return 'mañana';
  if (rel && diff === -1) return 'ayer';
  const yr = d.getFullYear() === Number(todayStr().slice(0, 4)) ? '' : ' ' + d.getFullYear();
  return `${weekday ? DIAS[d.getDay()].slice(0, 3) + ' ' : ''}${d.getDate()} ${MESES[d.getMonth()]}${yr}`;
}
function fmtDateTime(s) {
  const d = parseUTC(s);
  if (!d) return '';
  return `${fmtDay(ymdOf(d))}, ${d.getHours()}:${pad2(d.getMinutes())}`;
}
// For sentences: "hoy a las 14:32", "ayer a las 9:05", "el 13 nov a las 14:32".
function fmtWhen(s) {
  const d = parseUTC(s);
  if (!d) return '';
  const day = fmtDay(ymdOf(d));
  return `${/^\d/.test(day) ? 'el ' : ''}${day} a las ${d.getHours()}:${pad2(d.getMinutes())}`;
}
// 45 → "45 min", 60 → "1 h", 90 → "1 h 30"; and minutes after midnight → "9:30"
const fmtDur = (m) => (!m ? '' : m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60}` : `${m / 60} h`);
const fmtClock = (m) => `${Math.floor(m / 60)}:${pad2(m % 60)}`;
function ago(ymd) {
  const n = daysBetween(ymd, todayStr());
  if (n <= 0) return 'hoy';
  if (n === 1) return 'ayer';
  if (n < 60) return `hace ${n} días`;
  if (n < 730) return `hace ${Math.round(n / 30)} meses`;
  return `hace ${Math.round(n / 365)} años`;
}

// ---------- people, areas, pendientes ----------
const isAdmin = () => !!S.user && S.user.role === 'admin';
const myCard = () => (S.user && S.user.provider_id) || null;
const areaOf = (id) => S.areas.find((a) => a.id === id) || null;
const provOf = (id) => S.providers.find((p) => p.id === id) || null;
const activeAreas = () => S.areas.filter((a) => a.active);
const activeProviders = () => S.providers.filter((p) => p.active);
const isOpen = (t) => OPEN.includes(t.status);
const isLate = (t) => isOpen(t) && !!t.due_date && t.due_date < todayStr();
const statusText = (t) => (t.status === 'en_espera' && WAIT[t.wait_reason]) || STATUS[t.status] || t.status;

// Words + a class for the date of an open pendiente. Never colour alone: late always says "Atrasado".
function dueInfo(t) {
  if (!isOpen(t)) return null;
  if (!t.due_date) return { cls: 'none', text: 'Sin fecha', icon: 'cal' };
  const diff = daysBetween(todayStr(), t.due_date);
  if (diff < -1) return { cls: 'late', text: `Atrasado ${-diff} días`, icon: 'alert' };
  if (diff === -1) return { cls: 'late', text: 'Atrasado desde ayer', icon: 'alert' };
  if (diff === 0) return { cls: 'today', text: 'Para hoy', icon: 'cal' };
  if (diff === 1) return { cls: '', text: 'Para mañana', icon: 'cal' };
  return { cls: '', text: `Para el ${fmtDay(t.due_date, { weekday: diff < 7 })}`, icon: 'cal' };
}
const tag = (name, color, extra = '') => `<span class="tag c-${esc(color || 'grey')}" ${extra}>${esc(name)}</span>`;
// Where a pendiente is: its area, or the place someone wrote because it was not on the list.
const areaTag = (t) => (t.area_name ? tag(t.area_name, t.area_color) : t.place ? tag(t.place, 'grey') : '');
// The address people are sent to. On the live hosts it is always Esmero's own; anywhere else (a laptop) it is where you are.
const APP_URL = /(^|\.)dosbuhos\.com$|\.workers\.dev$/.test(location.hostname) ? 'https://esmero.dosbuhos.com' : location.origin;
const avatar = (name, cls = '') => `<span class="av ${cls}" aria-hidden="true">${esc(initials(name))}</span>`;
// Facts that sit side by side (a phone and an email): each in its own span, spaced by the row.
const bits = (arr) => arr.filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join('');

// phones
function waNumber(phone) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.length === 10) d = '52' + d;                       // a bare 10-digit number is Mexican
  if (d.length === 13 && d.startsWith('521')) d = '52' + d.slice(3);
  return d;
}
const telHref = (phone) => 'tel:' + String(phone || '').replace(/[^\d+]/g, '');
const waHref = (phone, text = '') => `https://wa.me/${waNumber(phone)}${text ? '?text=' + encodeURIComponent(text) : ''}`;
function fmtPhone(phone) {
  const d = String(phone || '').replace(/\D/g, '');
  const g = (x) => `${x.slice(0, 3)} ${x.slice(3, 6)} ${x.slice(6)}`;
  if (d.length === 10) return g(d);
  if (d.length === 12 && d.startsWith('52')) return '+52 ' + g(d.slice(2));
  if (d.length === 13 && d.startsWith('521')) return '+52 ' + g(d.slice(3));
  if (d.length === 11 && d.startsWith('1')) return '+1 ' + g(d.slice(1));
  return String(phone || '');
}

// ---------- API ----------
async function api(method, path, data) {
  // offline.js: a pendiente reported without signal lives on the phone until it goes out; writes wait their turn
  if (method === 'GET') {
    const l = OFF.local(path);
    if (l && l.redirect) path = path.replace(/^\/tasks\/-\d+/, '/tasks/' + l.redirect);
    else if (l) return l;
  }
  const waits = OFF.queueable(method, path);
  if (waits && (navigator.onLine === false || OFF.count || /^\/tasks\/-\d+/.test(path))) return OFF.enqueue(method, path, data);
  const opts = { method, headers: {}, credentials: 'same-origin', keepalive: !!UI.unloading };
  if (data !== undefined) {
    opts.headers['content-type'] = 'application/json';
    opts.body = JSON.stringify(data);
  }
  let res;
  try { res = await fetch('/api' + path, opts); } catch {
    if (waits) return OFF.enqueue(method, path, data);
    if (method === 'GET') OFF.seen(true);
    throw new Error(method === 'GET' ? 'Sin señal, y esto no estaba guardado en el teléfono todavía.' : 'Sin señal. Esto necesita internet: intenta cuando tengas señal.');
  }
  let out = {};
  try { out = await res.json(); } catch { /* empty */ }
  if (method === 'GET' && res.ok) { OFF.seen(res.headers.get('x-esmero-offline') === '1'); out = OFF.overlay(path, out); }
  if (res.status === 401 && path !== '/enter') {
    S.user = null;
    showEnter();
    throw new Error('Regístrate para continuar');
  }
  if (!res.ok) throw new Error(out.error || 'Algo falló (' + res.status + '). Intenta de nuevo.');
  return out;
}
async function loadBoot() {
  const b = await api('GET', '/bootstrap');
  UI.lateN = b.late || 0;   // the counts on Atrasados and Bandeja, right on whichever screen the app opens; fetchOpen() keeps them current
  UI.inboxN = b.inbox || 0;
  delete b.late; delete b.inbox;
  Object.assign(S, b);
}

// ---------- photos ----------
function loadImg(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('img')); };
    img.src = url;
  });
}
function shrink(img, max, q) {
  return new Promise((resolve) => {
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * s));
    c.height = Math.max(1, Math.round(img.naturalHeight * s));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    c.toBlob((b) => resolve(b), 'image/jpeg', q);
  });
}
// A phone photo (3–8 MB) becomes ~250 KB plus a ~10 KB preview for lists.
async function prepPhoto(file) {
  let img;
  try { img = await loadImg(file); } catch {
    if (file.size > 1800000) throw new Error('No se pudo leer esa foto. Prueba con otra.');
    return { full: file, thumb: null };
  }
  let full = await shrink(img, 1440, 0.74);
  if (full && full.size > 1500000) full = await shrink(img, 1100, 0.6);
  if (!full) throw new Error('No se pudo leer esa foto. Prueba con otra.');
  return { full, thumb: await shrink(img, 320, 0.6) };
}
async function uploadPhoto(path, file) {
  const { full, thumb } = await prepPhoto(file);
  const later = /^\/tasks\/-?\d+\/photos$/.test(path);   // a pendiente's photo can wait on the phone; others need signal
  if (later && (navigator.onLine === false || OFF.count || /^\/tasks\/-\d+/.test(path))) return OFF.queuePhoto(path, full, thumb);
  const form = new FormData();
  form.append('photo', full, 'foto.jpg');
  if (thumb) form.append('thumb', thumb, 'mini.jpg');
  let res;
  try { res = await fetch('/api' + path, { method: 'POST', credentials: 'same-origin', body: form }); }
  catch {
    if (later) return OFF.queuePhoto(path, full, thumb);
    throw new Error('Sin señal: la foto no se subió. Intenta de nuevo.');
  }
  if (!res.ok) {
    let e = {};
    try { e = await res.json(); } catch { /* */ }
    throw new Error(e.error || 'La foto no se subió. Intenta de nuevo.');
  }
}
async function uploadAll(path, files) {
  let ok = 0;
  for (let i = 0; i < files.length; i++) {
    if (files.length > 1 || i > 0) toast(`Subiendo foto ${i + 1} de ${files.length}…`, { ms: 20000 });
    else toast('Subiendo foto…', { ms: 20000 });
    try { await uploadPhoto(path, files[i]); ok++; } catch (e) { toast(e.message, { bad: true }); await new Promise((r) => setTimeout(r, 1800)); }
  }
  if (ok === files.length) $('#toast').classList.remove('show');   // take the "subiendo…" message down
  return ok;
}
// The phone's Back button closes the open sheet or photo instead of leaving the page. Opening one adds a history entry
// (same address); closing it from the screen takes that entry away first and only then goes on, so a navigation that
// follows the sheet never races with it.
const OV = { open: false, onBack: null, after: null };
function ovPush(onBack) {
  OV.onBack = onBack;
  try { history.pushState({ ov: 1 }, ''); OV.open = true; } catch { OV.open = false; }
}
function ovPop(after) {
  if (!OV.open) { OV.onBack = null; return after(); }
  OV.open = false; OV.onBack = null; OV.after = after;
  history.back();
}
window.addEventListener('popstate', () => {
  if (OV.after) { const f = OV.after; OV.after = null; f(); return; }
  if (OV.open && OV.onBack) { OV.open = false; const f = OV.onBack; OV.onBack = null; f(); }
});

function openViewer(photoId, { canDelete = false, onDelete = null } = {}) {
  const v = $('#viewer');
  UI.lastFocus = document.activeElement;
  v.innerHTML = `<div class="vbar"><button class="ib" data-close aria-label="Cerrar foto">${ic('x')}</button>
    ${canDelete ? `<button class="ib" data-del aria-label="Borrar foto">${ic('trash')}</button>` : ''}</div>
    <img src="/api/photos/${photoId}" alt="Foto">`;
  v.classList.remove('hidden');
  document.body.classList.add('lock');
  const hide = () => {
    v.classList.add('hidden'); v.innerHTML = ''; openViewer.close = null;
    if ($('#sheet').classList.contains('hidden')) document.body.classList.remove('lock');   // opened over a sheet, the page stays put

    if (UI.lastFocus && UI.lastFocus.isConnected) UI.lastFocus.focus({ preventScroll: true });
  };
  const close = (then) => { if (v.classList.contains('hidden')) return; hide(); ovPop(() => { if (typeof then === 'function') then(); }); };
  openViewer.close = close;
  ovPush(hide);
  $('[data-close]', v).onclick = () => close();
  v.onclick = (e) => { if (e.target === v) close(); };
  $('[data-close]', v).focus();
  const del = $('[data-del]', v);
  if (del) del.onclick = () => close(() => {
    const thumbs = $$(`[data-photo="${photoId}"]`);
    later('Foto borrada', () => api('DELETE', '/photos/' + photoId), {
      hide: () => thumbs.forEach((el) => el.classList.add('hidden')),
      undo: () => thumbs.forEach((el) => el.classList.remove('hidden')),
      done: onDelete,
    });
  });
}
// Photos already saved, with an "add" tile. inputId = the hidden file input.
// The photos of a pendiente, large: one fills the width, the rest are a slide away. A photo says what is wrong
// faster than its title, so it is the first thing on the screen and one tap from full size.
// The steps of a pendiente: lines of its description written as a list ("1. …", "2) …", "- …", "• …") become boxes
// to tick (the server counts them the same way, to note in the history when something is closed with steps left).
const STEP = /^\s*(?:\d{1,2}[.)]|[-*•]|\[[ xX]?\])\s+(?=\S)/;
function descHTML(t, open) {
  const lines = String(t.description || '').split('\n');
  const done = new Set(Array.isArray(t.checks) ? t.checks : (() => { try { return JSON.parse(t.checks || '[]'); } catch { return []; } })());
  let n = 0, html = '', para = [];
  const flush = () => { if (para.join('').trim()) html += `<p class="desc">${esc(para.join('\n').trim())}</p>`; para = []; };
  const steps = [];
  for (const l of lines) {
    if (STEP.test(l)) { flush(); steps.push(l); html += `\u0000${n++}\u0000`; } else para.push(l);
  }
  flush();
  if (!n) return html;
  const ticked = [...done].filter((i) => i < n).length;
  let k = 0;
  html = html.replace(/(\u0000\d+\u0000)+/g, (run) => {
    const ids = run.split('\u0000').filter(Boolean).map(Number);
    return `<ol class="steps">${ids.map((i) => `<li><label class="step ${done.has(i) ? 'on' : ''}"><input type="checkbox" data-step="${i}" ${done.has(i) ? 'checked' : ''} ${open ? '' : 'disabled'}><span>${esc(steps[i].replace(STEP, ''))}</span></label></li>`).join('')}</ol>`;
  });
  return `<p class="stepn" id="d-stepn">${ticked === n ? 'Todos los pasos marcados' : `${ticked} de ${n} pasos`}</p>` + html;
}
function bindSteps(root, t) {
  $$('[data-step]', root).forEach((cb) => (cb.onchange = async () => {
    const all = $$('[data-step]', root), on = all.filter((x) => x.checked).map((x) => Number(x.dataset.step));
    cb.closest('.step').classList.toggle('on', cb.checked);
    const c = $('#d-stepn', root); if (c) c.textContent = on.length === all.length ? 'Todos los pasos marcados' : `${on.length} de ${all.length} pasos`;
    t.checks = JSON.stringify(on);
    try { await api('PATCH', '/tasks/' + t.id, { checks: on }); touch(); } catch (e) { toast(e.message, { bad: true }); }
  }));
}
function photoStrip(photos) {
  if (!photos.length) return '';
  return `<div class="pwrap"><div class="pstrip ${photos.length > 1 ? 'many' : ''}" data-strip tabindex="0" aria-label="${plural(photos.length, 'foto', 'fotos')}">
    ${photos.map((p, i) => `<button class="ph big" type="button" data-photo="${p.id}" data-uid="${p.user_id || ''}" aria-label="Ver la foto ${i + 1} en grande"><img ${i ? 'loading="lazy"' : ''} src="/api/photos/${p.id}" alt=""></button>`).join('')}</div>
    ${photos.length > 1 ? `<span class="pcount" aria-hidden="true">1 / ${photos.length}</span>` : ''}</div>`;
}
function bindStrip(root) {
  $$('[data-strip]', root).forEach((st) => {
    const c = $('.pcount', st.parentElement);
    if (c) st.onscroll = () => { c.textContent = `${Math.min(st.children.length, Math.round(st.scrollLeft / st.clientWidth) + 1)} / ${st.children.length}`; };
  });
}
// Adding photos always offers both: the camera, and the photos already on the phone (Eric, 1 Dec 2026)
function photoGrid(photos, inputId, { add = true, label = 'Tomar foto', big = false } = {}) {
  const input = add ? `<input type="file" id="${inputId}-cam" accept="image/*" capture="environment" hidden><input type="file" id="${inputId}" accept="image/*" multiple hidden>` : '';
  const btns = (cls) => `<div class="pickbtns ${cls}"><label class="b tonal grow" for="${inputId}-cam" role="button" tabindex="0">${ic('camera')}${label}</label>
    <label class="b line" for="${inputId}" role="button" tabindex="0" aria-label="Elegir de la galería">${ic('image')}<span class="hide-s">Galería</span></label></div>`;
  if (big && photos.length) return `${photoStrip(photos)}${add ? btns('more') : ''}${input}`;
  if (!photos.length) return add ? `${btns('addphoto')}${input}` : '';
  return `<div class="photos" data-grid="${inputId}">
    ${photos.map((p) => `<button class="ph" type="button" data-photo="${p.id}" data-uid="${p.user_id}" aria-label="Ver foto"><img loading="lazy" src="/api/photos/${p.id}?t=1" alt=""></button>`).join('')}
    ${add ? `<label class="ph add" for="${inputId}-cam" role="button" tabindex="0">${ic('camera')}<span>${label}</span></label><label class="ph add" for="${inputId}" role="button" tabindex="0">${ic('image')}<span>Galería</span></label>` : ''}
  </div>${input}`;
}
function bindPhotoGrid(root, inputId, uploadPath, reload) {
  bindStrip(root);
  $$('[data-photo]', root).forEach((el) => {
    el.onclick = () => openViewer(el.dataset.photo, { canDelete: isAdmin() || Number(el.dataset.uid) === S.user.id, onDelete: reload });
  });
  [$('#' + inputId, root), $('#' + inputId + '-cam', root)].forEach((input) => {
  if (!input) return;
  $$(`label[for="${input.id}"]`, root).forEach((lbl) => (lbl.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } }));
  input.onchange = async () => {
    const files = [...input.files];
    input.value = '';
    if (!files.length) return;
    const ok = await uploadAll(uploadPath, files);
    if (ok) toast(ok === 1 ? 'Foto guardada' : `${ok} fotos guardadas`);
    reload();
  };
  });
}
// Photos picked in a form before the thing exists (a new report, "hecho" with a photo). `list` fills with Files.
function pickerHtml(id, { label = 'Tomar foto' } = {}) {
  return `<div class="picker" id="${id}">
    <div class="photos" data-local></div>
    <div class="pickbtns">
      <label class="b tonal grow" for="${id}-cam" role="button" tabindex="0">${ic('camera')}${label}</label>
      <label class="b line" for="${id}-gal" role="button" tabindex="0" aria-label="Elegir de la galería">${ic('image')}<span class="hide-s">Galería</span></label>
    </div>
    <input type="file" id="${id}-cam" accept="image/*" capture="environment" hidden>
    <input type="file" id="${id}-gal" accept="image/*" multiple hidden>
  </div>`;
}
function bindPicker(root, id, list) {
  const box = $('#' + id, root);
  const grid = $('[data-local]', box);
  $$('input[type=file]', box).forEach((inp) => {
    inp.onchange = () => {
      for (const file of inp.files) {
        if (list.length >= 6) { toast('Máximo 6 fotos por reporte', { bad: true }); break; }
        list.push(file);
        const d = document.createElement('div');
        d.className = 'ph';
        d.innerHTML = `<img src="${URL.createObjectURL(file)}" alt="Foto por subir"><button class="x" type="button" aria-label="Quitar foto">${ic('x')}</button>`;
        $('.x', d).onclick = () => { list.splice(list.indexOf(file), 1); d.remove(); };
        grid.appendChild(d);
      }
      inp.value = '';
    };
  });
  $$('label[role=button]', box).forEach((l) => (l.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#' + l.htmlFor, box).click(); } }));
}

// ---------- toast (with an optional action, e.g. Deshacer) ----------
function toast(msg, { bad = false, action = null, actions = null, ms = null } = {}) {
  const t = $('#toast');
  const acts = actions || (action ? [action] : []);
  t.innerHTML = `<span class="tmsg">${esc(msg)}</span>${acts.map((a, i) => `<button type="button" data-ta="${i}">${esc(a.label)}</button>`).join('')}`;
  t.className = 'toast show' + (bad ? ' bad' : '');
  const hide = () => { t.className = 'toast' + (bad ? ' bad' : ''); };
  $$('[data-ta]', t).forEach((b) => (b.onclick = () => { hide(); acts[Number(b.dataset.ta)].fn(); }));
  clearTimeout(toast._t);
  toast._t = setTimeout(hide, ms || (acts.length ? 7000 : bad ? 4500 : 2200));
}
// Something destructive, with undo: hides now, really happens when the toast closes unless they tap Deshacer.
const PENDING = new Set();
function later(msg, commit, { hide = null, undo = null, done = null } = {}) {
  let tm = null;
  const job = {
    run: async () => {
      if (!PENDING.has(job)) return;
      PENDING.delete(job); clearTimeout(tm);
      try { await commit(); if (done) done(); } catch (e) { toast(e.message, { bad: true }); if (undo) undo(); }
    },
  };
  PENDING.add(job);
  tm = setTimeout(job.run, 6000);
  if (hide) hide();
  toast(msg, { action: { label: 'Deshacer', fn: () => { PENDING.delete(job); clearTimeout(tm); if (undo) undo(); toast('Deshecho'); } }, ms: 6000 });
}
window.addEventListener('pagehide', () => { UI.unloading = true; for (const j of [...PENDING]) j.run(); });

// ---------- bottom sheet ----------
// opts: a list to pick from (resolves with the option's value). body: free HTML. acts: buttons; an act's value may be a
// function (w) => value, and returning undefined keeps the sheet open (validation failed).
function sheet({ title = '', sub = '', subHtml = '', right = '', cls = '', opts = null, body = '', acts = null, onOpen = null }) {
  return new Promise((resolve) => {
    if (sheet.close) sheet.close();
    $('#toast').classList.remove('show');   // a leftover toast would sit on top of the sheet's buttons
    const w = $('#sheet');
    UI.lastFocus = document.activeElement;
    let lastGroup = null;
    const optHtml = opts ? `<div class="opts" role="listbox">${opts.map((o, i) => {
      const g = o.group && o.group !== lastGroup ? `<div class="ogroup">${esc(o.group)}</div>` : '';
      lastGroup = o.group || lastGroup;
      return `${g}<button type="button" class="opt ${o.on ? 'on' : ''} ${o.cls || ''}" data-opt="${i}" role="option" aria-selected="${!!o.on}">
        ${o.icon ? `<span class="oi">${ic(o.icon)}</span>` : ''}${o.html || ''}<span class="grow"><span class="ol">${esc(o.label)}</span>${o.sub ? `<span class="os">${esc(o.sub)}</span>` : ''}</span>
        ${o.right ? `<span class="or">${esc(o.right)}</span>` : ''}<span class="tick">${ic('check')}</span></button>`;
    }).join('')}</div>` : '';
    w.innerHTML = `<div class="sheet ${cls}" role="dialog" aria-modal="true" aria-label="${esc(title || 'Opciones')}" tabindex="-1">
      <div class="shead"><div class="grow">${title ? `<h2>${esc(title)}</h2>` : ''}${subHtml ? `<p class="sub">${subHtml}</p>` : sub ? `<p class="sub">${esc(sub)}</p>` : ''}</div>
        ${right}<button type="button" class="ib" data-x aria-label="Cerrar">${ic('x')}</button></div>
      <div class="sbody">${body}${optHtml}</div>
      ${acts ? `<div class="acts">${acts.map((a, i) => `<button type="button" class="b ${a.cls || ''}" data-act="${i}">${a.label}</button>`).join('')}</div>` : ''}
    </div>`;
    w.classList.remove('hidden');
    document.body.classList.add('lock');
    let done = false;
    const hide = () => {
      w.classList.add('hidden'); w.innerHTML = ''; w.onclick = null; sheet.close = null; sheet.closeThen = null;
      document.body.classList.remove('lock');
      if (UI.lastFocus && UI.lastFocus.isConnected) UI.lastFocus.focus({ preventScroll: true });
    };
    // closed from the screen: take our history entry away, then answer
    const close = (v) => { if (done) return; done = true; hide(); ovPop(() => resolve(v)); };
    sheet.close = () => close(null);
    // close and then go somewhere: the sheet's history entry is taken away before the address changes
    sheet.closeThen = (fn) => { if (done) return fn(); done = true; hide(); ovPop(() => { resolve(null); fn(); }); };
    // closed with the phone's Back button: the entry is already gone
    ovPush(() => { if (done) return; done = true; hide(); resolve(null); });
    w.onclick = (e) => { if (e.target === w) close(null); };
    $('[data-x]', w).onclick = () => close(null);
    $$('[data-opt]', w).forEach((b) => (b.onclick = () => close(opts[Number(b.dataset.opt)].value)));
    $$('[data-act]', w).forEach((b) => (b.onclick = () => {
      const a = acts[Number(b.dataset.act)];
      const v = typeof a.value === 'function' ? a.value(w) : a.value;
      if (v === undefined) return;
      close(v);
    }));
    const on = $('.opt.on', w);
    if (on) on.scrollIntoView({ block: 'center' });
    // move focus into the sheet, unless the person is already typing in one of its fields
    setTimeout(() => { const s = $('.sheet', w); if (s && !s.contains(document.activeElement)) s.focus({ preventScroll: true }); }, 30);
    if (onOpen) onOpen(w, close);
  });
}
function confirmSheet(title, sub, okLabel, danger = false) {
  return sheet({ title, sub, acts: [{ label: 'Cancelar', cls: 'plain', value: false }, { label: okLabel, cls: danger ? 'danger' : '', value: true }] });
}
function inputSheet(title, value, okLabel, { sub = '', placeholder = '', max = 60 } = {}) {
  return sheet({
    title, sub,
    body: `<div class="pad"><label class="sr" for="sh-in">${esc(title)}</label><input class="input" id="sh-in" type="text" value="${esc(value || '')}" placeholder="${esc(placeholder)}" maxlength="${max}" autocomplete="off" enterkeyhint="done"></div>`,
    acts: [{ label: 'Cancelar', cls: 'plain', value: null }, { label: okLabel, value: (w) => $('#sh-in', w).value.trim() }],
    onOpen: (w, close) => {
      const i = $('#sh-in', w);
      setTimeout(() => i.focus(), 60);
      i.onkeydown = (e) => { if (e.key === 'Enter') close(i.value.trim()); };
    },
  });
}

// ---------- shell ----------
// Laid out the way Horizonte is. Phones: a ribbon of views along the bottom and a floating +. Wide screens: one bar
// along the top. There is no side menu; the lists live in the planner's own panel.
const isDesk = () => matchMedia('(min-width: 960px)').matches;
const MTABS = [
  { tab: 'bandeja', href: '#/bandeja', label: 'Bandeja' },
  { tab: 'atrasados', href: '#/atrasados', label: 'Atrasados' },
  { tab: 'dia', href: '#/', label: 'Día' },
  { tab: 'semana', href: '#/semana', label: 'Semana' },
  { tab: 'mes', href: '#/mes', label: 'Mes' },
  { tab: 'todo', href: '#/todo', label: 'Todo' },
];
function navCounts() {
  if (!C.open) return { inbox: UI.inboxN || 0, late: UI.lateN || 0, urgent: false };
  // everything new lands in the Bandeja, the urgent too: its count goes red while something urgent waits there
  return { inbox: C.open.filter((t) => !t.due_date).length, late: C.open.filter(isLate).length, urgent: C.open.some((t) => !t.due_date && t.priority === 1) };
}
function drawNav(tab) {
  const n = navCounts();
  const num = (x) => (x > 99 ? '99+' : x);
  if (isDesk()) {
    const cal = tab === 'dia' || tab === 'semana' || tab === 'mes';
    const unit = tab === 'semana' ? 'Semana' : tab === 'mes' ? 'Mes' : 'Día';
    const lists = P.panel ? 'Ocultar las listas' : 'Mostrar las listas';
    NAV.className = 'nav dtop';
    NAV.innerHTML = `<div class="brandrow">
        ${cal ? `<button type="button" class="ibtn" data-go="panel" aria-pressed="${!!P.panel}" aria-label="${lists}" title="${lists}">${ic('side')}</button>` : ''}
        <a class="dbrand" href="#/" data-tab aria-label="Esmero: ir a hoy"><img class="bmark" src="/icon.svg?v=51" alt="" width="26" height="26"><span>Esmero</span></a></div>
      <div class="zoom" role="group" aria-label="Vista">
        <a href="#/" data-tab ${tab === 'dia' ? 'aria-current="page"' : ''}>Día</a><a href="#/semana" data-tab ${tab === 'semana' ? 'aria-current="page"' : ''}>Semana</a><a href="#/mes" data-tab ${tab === 'mes' ? 'aria-current="page"' : ''}>Mes</a></div>
      ${cal ? `<div class="steps"><button type="button" class="ibtn" data-step="-1" aria-label="${unit} anterior">${ic('back')}</button>
        <button type="button" class="tbtn" data-step="0">Hoy</button>
        <button type="button" class="ibtn" data-step="1" aria-label="${unit} siguiente">${ic('chev')}</button>
        <h1 class="dtitle"><span class="lg">${esc(planTitle())}</span><span class="sm" aria-hidden="true">${esc(planTitle(true))}</span></h1></div>` : ''}
      <div class="dright">
        ${cal ? whoSelect() : ''}
        <button type="button" class="ibtn" data-go="contacts" aria-label="Contactos" title="Contactos">${ic('phone')}</button>
        <a class="tbtn dark" href="#/nuevo" aria-label="Reportar un problema">${ic('plus')}<span>Reportar</span></a>
        <a class="dacct" href="#/cuenta" aria-label="Mi cuenta: ${esc(S.user.name)}" title="Mi cuenta">${avatar(S.user.name)}</a></div>`;
    return;
  }
  NAV.className = 'nav mnav';
  NAV.innerHTML = `<a class="fab" href="#/nuevo" aria-label="Reportar un problema">${ic('plus')}</a>
    <div class="mbar">${MTABS.map((t) => `<a href="${t.href}" data-tab ${t.tab === tab ? 'aria-current="page"' : ''}>${t.label}${t.tab === 'bandeja' && n.inbox ? `<span class="n ${n.urgent ? 'late' : ''}" aria-label="${n.inbox} sin programar${n.urgent ? ', con algo urgente' : ''}">${num(n.inbox)}</span>` : t.tab === 'atrasados' && n.late ? `<span class="n late" aria-label="${plural(n.late, 'atrasado', 'atrasados')}">${num(n.late)}</span>` : ''}</a>`).join('')}</div>`;
  const bar = $('.mbar', NAV);
  const cur = $('[aria-current]', bar);
  // the ribbon starts at its left edge (Bandeja whole); it slides only as far as needed to show the current view
  if (cur && bar.scrollWidth > bar.clientWidth + 1) {
    const l = cur.offsetLeft, r = l + cur.offsetWidth;
    if (r > bar.clientWidth) bar.scrollLeft = r - bar.clientWidth + 8; else bar.scrollLeft = 0;
  }
}
// Phones, top of a main screen: menu (tableros, prioridades, cuenta) · title · actions. Inner screens (back: true): arrow, centred title.
const mtop = (title, right = '') => `<div class="mtop"><button type="button" class="pb mmenu" data-go="menu" aria-label="Menú">${ic('grid')}</button><div class="ttl">${title}</div><div class="acts">${right}</div></div>`;
const phoneBtn = () => `<button type="button" class="pb" data-go="contacts" aria-label="Contactos">${ic('phone')}</button>`;
function header(title, { back = false, right = '' } = {}) {
  if (back) {
    return `<header class="top sub"><button class="ib" data-back aria-label="Atrás">${ic('back')}</button>
      <h1>${esc(title)}</h1><div class="hr">${right}</div></header>`;
  }
  return `<header class="mh">${mtop(`<h1 class="date">${esc(title)}</h1>`, right)}</header>`;
}
let inAppNavs = 0;
function goBack(fallback = '#/') {
  if (inAppNavs > 0) history.back();
  else location.hash = fallback;
}
// tab: which view is lit. bar: sticky buttons at the bottom (they take the ribbon's place on phones).
// cal: the planner on a wide screen, which fills the window and scrolls inside itself.
function render(html, { tab = '', bar = '', keepScroll = false, cal = false, skel = false } = {}) {
  const y = window.scrollY;
  APP.innerHTML = html + (bar ? `<div class="actionbar"><div class="abin">${bar}</div></div>` : '');
  document.body.classList.add('authed');
  document.body.classList.toggle('has-bar', !!bar);
  document.body.classList.toggle('cal', !!cal);
  drawNav(tab);
  $$('[data-back]', APP).forEach((b) => (b.onclick = () => goBack(b.dataset.back || '#/')));
  // coming back to a screen puts it where it was left (the router sets UI.backY); a skeleton does not use that up
  const back = skel ? 0 : UI.backY || 0;
  if (!skel) UI.backY = 0;
  window.scrollTo(0, keepScroll ? y : back);
}
function loading(opts) {
  render(`<div class="skel" aria-busy="true" aria-label="Cargando">${'<i></i>'.repeat(5)}</div>`, { ...opts, skel: true });
}
function errorView(msg, opts = {}) {
  render(header('No se pudo abrir', { back: true }) + `<div class="wrap"><div class="empty"><h2>Algo falló</h2><p>${esc(msg)}</p>
    <button class="b tonal" onclick="location.reload()">${ic('refresh')}Volver a intentar</button></div></div>`, opts);
}

// ---------- form pieces ----------
// An error right under the thing that is wrong (and scrolled into view), instead of somewhere down the page.
function fieldErr(el, msg) {
  clearErrs(el.closest('form, .sheet') || document);
  const box = el.closest('.field') || el.parentElement;
  const e = document.createElement('p');
  e.className = 'err ferr'; e.setAttribute('role', 'alert'); e.textContent = msg;
  box.appendChild(e);
  box.scrollIntoView({ block: 'center', behavior: 'smooth' });
  if (el.matches('input, textarea, select')) el.focus({ preventScroll: true });
  return undefined;
}
function clearErrs(root) { $$('.ferr', root).forEach((x) => x.remove()); }
const optTxt = '<span class="opt-l">opcional</span>';
function fInput(id, label, { value = '', type = 'text', placeholder = '', hint = '', optional = false, attrs = '', max = 200 } = {}) {
  return `<div class="field"><label class="flabel" for="${id}">${esc(label)}${optional ? ' ' + optTxt : ''}</label>
    <input class="input" id="${id}" type="${type}" value="${esc(value ?? '')}" placeholder="${esc(placeholder)}" maxlength="${max}" ${attrs}>
    ${hint ? `<p class="hint">${hint}</p>` : ''}</div>`;
}
function fText(id, label, { value = '', placeholder = '', hint = '', optional = false, rows = 3 } = {}) {
  return `<div class="field"><label class="flabel" for="${id}">${esc(label)}${optional ? ' ' + optTxt : ''}</label>
    <textarea class="input" id="${id}" rows="${rows}" maxlength="4000" placeholder="${esc(placeholder)}">${esc(value ?? '')}</textarea>
    ${hint ? `<p class="hint">${hint}</p>` : ''}</div>`;
}
function fSelect(id, label, options, { hint = '', optional = false } = {}) {
  return `<div class="field"><label class="flabel" for="${id}">${esc(label)}${optional ? ' ' + optTxt : ''}</label>
    <select class="input" id="${id}">${options}</select>${hint ? `<p class="hint">${hint}</p>` : ''}</div>`;
}
// One-of-many as big chips. items: [{ v, label, sub?, color?, cls? }]
function choice(name, items, selected, { label = '', cls = '' } = {}) {
  return `<div class="choice ${cls}" role="radiogroup" data-choice="${name}" ${label ? `aria-label="${esc(label)}"` : ''}>
    ${items.map((o) => `<button type="button" role="radio" class="ch ${o.cls || ''} ${o.color ? 'tagc c-' + o.color : ''} ${String(o.v) === String(selected) ? 'on' : ''}" aria-checked="${String(o.v) === String(selected)}" data-v="${esc(o.v)}">
      <span class="cl">${esc(o.label)}</span>${o.sub ? `<span class="cs">${esc(o.sub)}</span>` : ''}</button>`).join('')}</div>`;
}
function bindChoice(root, name, cb, { toggle = false } = {}) {
  const box = $(`[data-choice="${name}"]`, root);
  if (!box) return () => null;
  $$('.ch', box).forEach((b) => (b.onclick = () => {
    const was = b.classList.contains('on');
    $$('.ch', box).forEach((x) => { x.classList.remove('on'); x.setAttribute('aria-checked', 'false'); });
    if (!(toggle && was)) { b.classList.add('on'); b.setAttribute('aria-checked', 'true'); }
    if (cb) cb(toggle && was ? '' : b.dataset.v);
  }));
  return () => { const on = $('.ch.on', box); return on ? on.dataset.v : ''; };
}
// "¿Dónde?" as a drop-down: the areas, one line on the screen (as chips they took half of it). With `other`, the last
// option opens a line to write a place that is not on the list; it stays with that pendiente and does not join the list.
function areaSelect(id, selected, { label = '¿Dónde?', empty = 'Elige un área', other = false } = {}) {
  const sel = Number(selected) || 0;
  const opts = S.areas.filter((a) => a.active || a.id === sel).map((a) => `<option value="${a.id}" ${a.id === sel ? 'selected' : ''}>${esc(a.name)}</option>`).join('');
  return `<div class="field"><label class="flabel" for="${id}">${esc(label)}</label>
    <select class="input" id="${id}"><option value="">${esc(empty)}</option>${opts}${other ? '<option value="otro">Otro lugar…</option>' : ''}</select>
    ${other ? `<input class="input other hidden" id="${id}-other" type="text" maxlength="80" placeholder="Escribe el lugar" aria-label="Otro lugar" autocomplete="off" enterkeyhint="done">` : ''}</div>`;
}
function bindAreaSelect(id, cb) {
  const sel = $('#' + id);
  const other = $('#' + id + '-other');
  const area = () => (sel.value && sel.value !== 'otro' ? sel.value : '');
  sel.onchange = () => {
    clearErrs(sel.closest('.field'));
    if (other) { other.classList.toggle('hidden', sel.value !== 'otro'); if (sel.value === 'otro') other.focus(); }
    if (cb) cb(area());
  };
  if (other) {
    other.oninput = () => clearErrs(sel.closest('.field'));
    other.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); other.blur(); } };
  }
  return { el: sel, other, area, isOther: () => sel.value === 'otro', place: () => (other && sel.value === 'otro' ? other.value.trim() : '') };
}

// The 12 months as toggles (4 × 3), for "N veces al año"
function monthGrid(selected) {
  return `<div class="months" data-months role="group" aria-label="Meses">${MESES.map((m, i) => `<button type="button" class="mo ${selected.includes(i + 1) ? 'on' : ''}" aria-pressed="${selected.includes(i + 1)}" data-m="${i + 1}">${cap(m)}</button>`).join('')}</div>`;
}
function bindMonthGrid(root, cb) {
  const box = $('[data-months]', root);
  const get = () => $$('.mo.on', box).map((b) => Number(b.dataset.m));
  $$('.mo', box).forEach((b) => (b.onclick = () => {
    b.classList.toggle('on');
    b.setAttribute('aria-pressed', b.classList.contains('on'));
    if (cb) cb(get());
  }));
  return { get, set: (ms) => $$('.mo', box).forEach((b) => { const on = ms.includes(Number(b.dataset.m)); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }) };
}
// N months spread evenly over the year, starting next month (2 → every 6 months, 4 → every 3…)
function spreadMonths(n) {
  const start = (ymdDate(todayStr()).getMonth() + 1) % 12; // next month, 0-based
  const out = [];
  for (let i = 0; i < n; i++) out.push(((start + Math.round((i * 12) / n)) % 12) + 1);
  return [...new Set(out)].sort((a, b) => a - b);
}
function monthsText(ms) {
  if (!ms.length) return 'Elige al menos un mes';
  if (ms.length === 12) return 'Cada mes';
  return `${ms.length} ${ms.length === 1 ? 'vez' : 'veces'} al año: ${ms.map((m) => MESES[m - 1]).join(', ')}`;
}
// "Sin asignar (lo decide Adrián)": names whoever is set as the coordinator in Cuenta → Personas
function unassignedLabel() {
  const co = S.settings.coordinator ? provOf(S.settings.coordinator) : null;
  return co ? `Sin asignar (lo decide ${first(co.name)})` : 'Sin asignar';
}
function contactOptions(selected, emptyLabel, assign = false) {
  // assign: someone who is not an administrator gives a job to an externo or takes it themselves (Eric, 1 Dec 2026)
  const avail = S.providers.filter((p) => (p.active || p.id === Number(selected)) && (!assign || p.kind === 'externo' || p.id === myCard() || p.id === Number(selected)));
  const opt = (p) => `<option value="${p.id}" ${Number(selected) === p.id ? 'selected' : ''}>${esc(p.name)}${p.specialty ? ' (' + esc(p.specialty) + ')' : ''}</option>`;
  const ints = avail.filter((p) => p.kind === 'interno');
  const exts = avail.filter((p) => p.kind === 'externo');
  return `<option value="">${esc(emptyLabel)}</option>
    ${ints.length ? `<optgroup label="${assign ? 'Tú' : 'Equipo de la casa'}">${ints.map(opt).join('')}</optgroup>` : ''}
    ${exts.length ? `<optgroup label="Externos">${exts.map(opt).join('')}</optgroup>` : ''}`;
}
function equipmentOptions(areaId, selected, emptyLabel = 'Ninguno') {
  const list = S.equipment.filter((e) => (e.active || e.id === Number(selected)) && (!areaId || !e.area_id || e.area_id === Number(areaId) || e.id === Number(selected)));
  return `<option value="">${esc(emptyLabel)}</option>` + list.map((e) => `<option value="${e.id}" ${Number(selected) === e.id ? 'selected' : ''}>${esc(e.name)}</option>`).join('');
}
