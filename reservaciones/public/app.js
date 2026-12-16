// Reservaciones — phone app. Two screens: the week's reservations as a manifest, and Parrot's sales. Each screen is one
// GET and the page repaints from it. The address says where you are (#r/2026-11-23, #v/semana/2026-11-16), so reload,
// back and a shared link all land on the same place. Everything a guest or the point of sale typed is escaped.
import { columnas, tendencia, ritmo, pesosCorto, icono } from './graficas.js';
import { crearResenas } from './resenas.js';
import { crearReservas } from './reservas.js';
import { crearMensajes } from './mensajes.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const main = $('#main');

// ---------- Words, dates, money ----------
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MES_C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const DIA_C = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const SM = 6 * 3_600_000;                                   // San Miguel de Allende is UTC-6 all year
let HOY = new Date(Date.now() - SM).toISOString().slice(0, 10);   // replaced by the server's "today" with every answer
const hoyLocal = () => HOY;
const DEV_HOY = new URLSearchParams(location.search).get('hoy');       // local dev only: the Worker ignores it in production
const pf = (f) => { const [y, m, d] = f.split('-').map(Number); return { y, m, d, w: new Date(Date.UTC(y, m - 1, d)).getUTCDay() }; };
const sumar = (f, n) => new Date(Date.parse(`${f}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const lunesDe = (f) => sumar(f, -((pf(f).w + 6) % 7));
const mayus = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const anio = (f) => (pf(f).y === pf(hoyLocal()).y ? '' : ` ${pf(f).y}`);
const fLargo = (f) => { const p = pf(f); return `${DIAS[p.w]} ${p.d} de ${MESES[p.m - 1]}${anio(f)}`; };
const fCorto = (f) => { const p = pf(f); return `${DIA_C[p.w]} ${p.d} ${MES_C[p.m - 1]}${anio(f)}`; };
const fDiaMes = (f) => { const p = pf(f); return `${p.d} ${MES_C[p.m - 1]}`; };
const rangoTxt = (a, b) => { const x = pf(a), y = pf(b); return x.m === y.m ? `${x.d} – ${y.d} ${MES_C[y.m - 1]}${anio(b)}` : `${x.d} ${MES_C[x.m - 1]} – ${y.d} ${MES_C[y.m - 1]}${anio(b)}`; };
const horaDe = (ms) => new Date(ms - SM).toISOString().slice(11, 16);
const fechaDe = (ms) => new Date(ms - SM).toISOString().slice(0, 10);
const num = (n) => Number(n).toLocaleString('es-MX');
const pesos = (minor) => `$${Math.round(minor / 100).toLocaleString('es-MX')}`;
const mxn = (n) => `$${Math.round(n || 0).toLocaleString('es-MX')}`;   // whole pesos (deal values)
// Money where space is tight (summary tiles): $1.2M, $205K, $7,850. The full amount stays in the table below it.
const mxnCorto = (n) => { const x = Math.round(n || 0); return x >= 1e6 ? `$${(x / 1e6).toFixed(x >= 1e7 ? 0 : 1).replace(/\.0$/, '')}M` : x >= 1e4 ? `$${Math.round(x / 1e3)}K` : `$${x.toLocaleString('es-MX')}`; };
const cuantos = (n, uno, varios) => `${num(n)} ${n === 1 ? uno : varios}`;
const hace = (ms) => { const m = Math.max(0, Math.round((Date.now() - ms) / 60_000)); return m < 1 ? 'hace un momento' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : (Math.round(m / 1440) === 1 ? 'hace 1 día' : `hace ${Math.round(m / 1440)} días`); };
const duracion = (ms) => { const m = Math.round(ms / 60_000); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
const SD = '<span class="sd">sin dato</span>';
// Warnings can be closed for the rest of the day (Eric, 6 Dec 2026: they should not clutter the screen); if what they
// say is still true, they come back tomorrow. Remembered on this device.
const AVISOS_K = 'pulso-avisos-cerrados';
const avisosCerrados = () => { try { return JSON.parse(localStorage.getItem(AVISOS_K) || '{}'); } catch { return {}; } };
const avisoC = (clave, html, cls = 'aviso') => (avisosCerrados()[clave] === hoyLocal() ? ''
  : `<div class="${cls} cerrable" data-aviso="${esc(clave)}">${html}<button type="button" class="aviso-x" data-cerrar-aviso="${esc(clave)}" aria-label="Ocultar este aviso hasta mañana">${IC.equis}</button></div>`);
function cerrarAviso(b) {
  const a = avisosCerrados(); a[b.dataset.cerrarAviso] = hoyLocal();
  try { localStorage.setItem(AVISOS_K, JSON.stringify(a)); } catch { /* private mode: closes for now */ }
  const el = b.closest('.cerrable'); el?.classList.add('saliendo'); setTimeout(() => el?.remove(), 180);
}
// Email always goes out from bodega.dosbuhos@gmail.com in Gmail (never the device's default mail app): Gmail's compose
// window, through Google's account chooser so whoever isn't signed in to that inbox picks or adds it. Address, subject
// and text arrive filled in. On a phone the link opens Gmail (app or web).
const enCompu = () => matchMedia('(min-width: 900px) and (pointer: fine)').matches;
const ligaCorreo = (para, asunto = '', cuerpo = '') => `https://accounts.google.com/AccountChooser?Email=bodega.dosbuhos%40gmail.com&continue=${encodeURIComponent(`https://mail.google.com/mail/u/?authuser=bodega.dosbuhos@gmail.com&view=cm&fs=1&to=${encodeURIComponent(para)}${asunto ? `&su=${encodeURIComponent(asunto)}` : ''}${cuerpo ? `&body=${encodeURIComponent(cuerpo)}` : ''}`)}`;
// The Gmail thread of a conversation read from bodega.dosbuhos@gmail.com (id 'gm:<threadId>'), opened in that account.
// Through Google's account chooser: someone not signed in to that inbox picks or adds it instead of landing in their own.
const ligaHilo = (id) => (/^gm:[0-9a-f]+$/i.test(String(id || '')) ? hiloGmail(String(id).slice(3)) : '');
const hiloGmail = (t) => `https://accounts.google.com/AccountChooser?Email=bodega.dosbuhos%40gmail.com&continue=${encodeURIComponent(`https://mail.google.com/mail/u/?authuser=bodega.dosbuhos@gmail.com#all/${t}`)}`;
const atrCorreo = () => ' target="_blank" rel="noopener"';

const ic = (d, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true"${extra}>${d}</svg>`;
const IC = {
  giro: ic('<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M3 13a9 9 0 0 0 6 7M21 11a9 9 0 0 0-6-7"/>'),
  calendario: ic('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'),
  lupa: ic('<circle cx="11" cy="11" r="7"/><path d="m20 20-4.2-4.2"/>'),
  mesa: ic('<path d="M5 20a7 7 0 0 1 14 0z" transform="translate(0 -3)"/><path d="M3 20h18M12 9.500V8M10 6.500h4"/>'),
  ventas: ic('<path d="M5 20V11M10 20V5M15 20v-6M20 20V8"/>'),
  abajo: ic('<path d="M6 9l6 6 6-6"/>', ' class="gira"'),
  circulo: ic('<circle cx="12" cy="12" r="7.500"/>'),
  palomita: ic('<path d="M5 12.500l4.500 4.500L19 7.500"/>'),
  filtro: ic('<path d="M4 6h16M7 12h10M10 18h4"/>'),
  equis: ic('<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>'),
  prohibido: ic('<circle cx="12" cy="12" r="8.500"/><path d="M6 6l12 12"/>'),
  alerta: ic('<path d="M12 7v6M12 16.800v.2"/><circle cx="12" cy="12" r="8.500"/>'),
  reloj: ic('<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>'),
  punto: ic('<circle cx="12" cy="12" r="4" fill="currentColor"/>'),
  tel: ic('<path d="M6.500 4h3l1.500 4-2 1.500a11 11 0 0 0 5.500 5.500l1.500-2 4 1.500v3a2 2 0 0 1-2 2A15 15 0 0 1 4.500 6a2 2 0 0 1 2-2z"/>'),
  correo: ic('<rect x="3.500" y="5.500" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>'),
  chat: ic('<path d="M4.500 19.500l1.300-3.800A8 8 0 1 1 8.600 18.400z"/>'),
  grupo: ic('<circle cx="9" cy="8.500" r="3"/><circle cx="16.500" cy="9.500" r="2.300"/><path d="M3.500 19a5.500 5.500 0 0 1 11 0M14.500 14.300A4.500 4.500 0 0 1 20.500 18.500"/>'),
  mas: ic('<path d="M12 5v14M5 12h14"/>'),
  externo: ic('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  der: ic('<path d="M9.500 6l6 6-6 6"/>'),
  info: ic('<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5.500M12 7.800v.2"/>'),
  estrella: ic('<path d="M12 3.800l2.500 5.100 5.600.8-4 3.900.9 5.600-5-2.600-5 2.600.9-5.600-4-3.900 5.600-.8z"/>'),
  copiar: ic('<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 8.500V6a1.500 1.500 0 0 0-1.500-1.500H6A1.500 1.500 0 0 0 4.500 6v8A1.500 1.500 0 0 0 6 15.500h2.500"/>'),
  sube: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 2l5 8H1z"/></svg>',
  baja: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 10L1 2h10z"/></svg>',
};

// ---------- State and address ----------
const S = { esub: 'dicen', erango: '365', efiltro: { estrellas: 0, tema: '', persona: '', q: '' }, dias: 30, sub: '', cfiltro: 'abiertas', carea: '', ccanal: '', cprio: '', ctipo: '', cpersona: (() => { try { return localStorage.getItem('pulso-lista') || ''; } catch { return ''; } })(), ccierre: '', abrirConv: '', mesasDe: new Set(), pendTodos: false, vista: 'r', periodo: 'semana', fecha: HOY, datos: null, yo: null, abiertas: new Set(), huespedes: new Set(), lineas: new Set(), filtro: 'todo', orden: 'neto', mas: false, cargado: 0, error: null };
const subC = () => (S.sub === 'eq' ? `/eq/${S.cequipo || 'todos'}` : S.sub ? `/${S.sub}` : '');
const clave = () => (S.vista === 'e' ? `e/${S.erango}` : S.vista === 'r' ? `r/${lunesDe(S.fecha)}` : S.vista === 'c' ? `c/${S.dias}${subC()}` : `v/${S.periodo}/${S.fecha}`);
function leerRuta() {
  // #c/30 the inboxes · #c/30/repartir · #c/30/todas · #c/30/tito · #c/30/equipos (old link: the inboxes) · #c/30/eq/eventos (a team's list; /a/eventos/k/correo/p/alta... filter it further)
  // · #c/30/tito · #c/30/conv/<id> (opens one)
  const c = /^#c(?:\/(7|30|90))?(?:\/(tito|equipos|todas|repartir|eq\/[a-z]+))?(?:\/a\/([a-z]+))?(?:\/k\/(chat|correo))?(?:\/p\/(alta|media|baja))?(?:\/t\/(venta|reserva|servicio|proveedor))?(?:\/u\/([a-z]+))?(?:\/conv\/(.+))?$/.exec(location.hash);
  const e = /^#e(?:\/(responder|dicen|todas))?(?:\/(90|365|todo))?$/.exec(location.hash);
  if (e) { S.vista = 'e'; S.esub = e[1] || 'dicen'; S.erango = e[2] || S.erango; return; }
  if (c) { S.vista = 'c'; S.dias = Number(c[1] || S.dias); S.sub = c[2]?.startsWith('eq/') ? 'eq' : c[2] || ''; S.cequipo = c[2]?.startsWith('eq/') ? c[2].slice(3) : ''; if (!c[8]) { S.carea = c[3] || ''; S.ccanal = c[4] || ''; S.cprio = c[5] || ''; S.ctipo = c[6] || ''; S.cpersona = c[7] || (() => { try { return localStorage.getItem('pulso-lista') || ''; } catch { return ''; } })(); } S.abrirConv = c[8] ? decodeURIComponent(c[8]) : ''; return; }
  const m = /^#(r|v)(?:\/(dia|semana|mes|anio))?(?:\/(\d{4}-\d{2}-\d{2}))?$/.exec(location.hash);
  S.vista = m ? m[1] : 'r';
  if (m && m[2]) S.periodo = m[2];
  S.fecha = m && m[3] && !Number.isNaN(Date.parse(m[3])) ? m[3] : hoyLocal();
}
const ruta = (vista, fecha, periodo = S.periodo) => (vista === 'e' ? `#e/${S.esub}/${S.erango}` : vista === 'r' ? `#r/${fecha}` : vista === 'c' ? `#c/${S.dias}${subC()}` : `#v/${periodo}/${fecha}`);
function ir(vista, fecha, periodo) { const h = ruta(vista, fecha, periodo); if (location.hash === h) cargar(); else location.hash = h; }

async function api(camino) {
  const r = await fetch(`api${camino}${DEV_HOY ? `&hoy=${encodeURIComponent(DEV_HOY)}` : ''}`, { headers: { accept: 'application/json' } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || 'No se pudo cargar. Revisa tu conexión e intenta de nuevo.'); e.status = r.status; throw e; }
  const copia = Number(r.headers.get('x-pulso-copia'));      // set only when the service worker served the saved copy
  Object.defineProperty(j, '_copia', { value: copia || 0, enumerable: false });
  return j;
}

let turno = 0;
async function cargar({ quieto = false } = {}) {
  const mio = ++turno, k = clave();
  if (!quieto) { main.classList.add('cargando'); $('#recargar').classList.add('girando'); $('#recargar2').classList.add('girando'); }
  try {
    const datos = await api(S.vista === 'e' ? `/resenas?r=${S.erango}` : S.vista === 'r' ? `/semana?d=${S.fecha}` : S.vista === 'c' ? `/conversaciones?dias=${S.dias}` : `/ventas?p=${S.periodo}&d=${S.fecha}`);
    if (mio !== turno || k !== clave()) return;
    S.datos = datos; S.error = null; S.cargado = Date.now(); if (datos.hoy) HOY = datos.hoy;
    if (datos.yo) S.yo = datos.yo;
    pintar();
  } catch (e) {
    if (mio !== turno) return;
    if (quieto && S.datos) return;                               // a failed background refresh keeps what is on screen
    S.error = e; S.datos = null; pintar();
  } finally {
    if (mio === turno) { main.classList.remove('cargando'); $('#recargar').classList.remove('girando'); $('#recargar2').classList.remove('girando'); }
  }
}

// ---------- Shell: tabs, the stepper row ----------
const TITULO_PROPIO = new Set(['r', 'c']);
function armazon() {
  document.body.dataset.vista = S.vista;
  const conVentas = !!S.yo?.ventas;
  // Everyone in Pulso follows up on conversations; sales are for managers only.
  // [view, name, icon, short name for the phone's tab bar]
  const lista = [['r', 'Reservas', IC.mesa, 'Reservas'], ...(conVentas ? [['v', 'Ventas', IC.ventas, 'Ventas']] : []), ['c', 'Mensajes', IC.chat, 'Mensajes'], ['e', 'Reseñas', IC.estrella, 'Reseñas']];
  // Since 15 Dec 2026 this is the app before the redesign, served at antes. Reservas is the redesigned day page (the
  // app's own page, ./); this app's week of reservations is what that page opens for Semana, Meses and Por resolver.
  const enlace = ([v, t, i, corto]) => `<a href="${v === 'r' ? './#/reservas' : ruta(v, hoyLocal())}" ${S.vista === v ? 'aria-current="page"' : ''} aria-label="${t}">${i}<span class="largo">${t}</span><span class="corto">${corto}</span></a>`;
  const enlaces = lista.map(enlace).join('');
  // Same tabs in the same places on every screen; "new reservation" lives in the top bar, not in the tab bar.
  $('#pestanas').innerHTML = enlaces;
  $('#pestanas').style.setProperty('--n', String(lista.length));
  $('#pestanas').hidden = !S.yo;
  $('#nav-lado').innerHTML = S.yo ? enlaces : '';
  document.body.classList.toggle('con-pestanas', !!S.yo);
  // Who is signed in: at the foot of the sidebar, plainly not a link.
  const iniciales = (S.yo?.nombre || '').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  $('#yo').innerHTML = S.yo ? `<span class="avatar" aria-hidden="true">${esc(iniciales || '·')}</span><span class="quien"><b>${esc(S.yo.nombre || '')}</b><small>${esc(S.yo.rol || '')}</small></span>` : '';
  // the app is Pulso; the tabs say which part is open (Eric, 23 Nov 2026: renamed from Reservaciones, no Hub back link)
  const seccion = S.vista === 'v' ? 'Ventas' : S.vista === 'c' ? 'Mensajes' : S.vista === 'e' ? 'Reseñas' : 'Reservas';
  document.title = `${seccion} · Pulso`;
  // Sections without a date stepper name themselves in the dark bar; their pages (subnav) sit in the same band.
  // Pages with their own big title (Reservas) leave the bar to the app's name, so every screen carries the Pulso mark.
  $('#titulo').textContent = S.yo && !TITULO_PROPIO.has(S.vista) ? seccion : 'Pulso';
  document.body.classList.toggle('titulo-propio', TITULO_PROPIO.has(S.vista));
  // New reservation lives in the top bar, next to refresh (Eric, 6 Dec 2026), on Reservas only.
  $('#nueva-arriba').hidden = !(S.yo && S.vista === 'r');
  const slot = $('#subnav'), conSub = S.vista === 'e';
  if (slot.dataset.v !== S.vista) { slot.replaceChildren(); slot.dataset.v = S.vista; }
  slot.hidden = !conSub || !S.datos || !!S.error;
}
// Each page renders its subnav at the top of <main>; it is lifted into the dark band so page navigation always
// reads as part of the header, never as one more control on the sheet.
new MutationObserver(() => { const sn = main.querySelector('nav.subnav'); if (sn) { $('#subnav').replaceChildren(sn); $('#subnav').hidden = false; } }).observe(main, { childList: true });
function paso(texto, sub, { atras, adelante, actual }) {
  $('#paso').hidden = false;
  $('#donde').innerHTML = `${esc(texto)}${sub ? `<small>${esc(sub)}</small>` : ''}`;
  $('#antes').dataset.ir = atras; $('#despues').dataset.ir = adelante || ''; $('#despues').disabled = !adelante;
  $('#hoy').hidden = actual;
}

let llevadoA = '';
function pintar() {
  armazon();
  if (S.error) return pintarError(S.error);
  if (!S.datos) return;
  main.dataset.vista = S.vista;
  if (S.vista === 'e') { $('#paso').hidden = true; $('#nueva-paso').hidden = true; R.pintar(S.datos, main); }
  else if (S.vista === 'r') { $('#paso').hidden = true; $('#nueva-paso').hidden = true; RV.pintar(S.datos, main); } else if (S.vista === 'c') pintarConversaciones(S.datos); else pintarVentas(S.datos);
  // A link from a WhatsApp list (#c/30/conv/<id>) opens that conversation once, with its status buttons.
  if (S.vista === 'c' && S.abrirConv) { const id = S.abrirConv; S.abrirConv = ''; history.replaceState(null, '', ligaVista(true)); abrirConversacion(id); }
  if (S.datos._copia) main.insertAdjacentHTML('afterbegin', `<div class="aviso sin-red">${IC.alerta}<p><b>Sin conexión.</b> Mostrando lo guardado ${hace(S.datos._copia)}; se actualiza solo al volver la red.</p></div>`);
  dibujar();
  // The manifest opens on today: on the first paint of the current week, today's section comes to the top when
  // earlier days sit above it. Only once per week shown, so a refresh never moves the page under a finger.
  if (S.vista === 'r' && llevadoA !== clave()) {
    llevadoA = clave();
    // With today's panel on top there is nothing to jump to: the panel is today.
    const hoy = $('.dia.es-hoy');
    if (hoy && !$('.ahora') && hoy.previousElementSibling?.classList.contains('dia')) hoy.scrollIntoView({ block: 'start' });
  }
}
// A server failure reaches staff in plain Spanish. The raw text goes to the console (once), and admins also see it
// in a small muted line under the message.
const yaAvisado = new Set();
function detalleErr(raw, donde) {
  if (!raw) return '';
  const k = `${donde}|${raw}`; if (!yaAvisado.has(k)) { yaAvisado.add(k); console.warn(`Pulso, ${donde}:`, raw); }
  return S.yo?.admin ? `<small class="err-det">Detalle técnico: ${esc(raw)}</small>` : '';
}
function pintarError(e) {
  $('#paso').hidden = true;
  const fuera = e.status === 401, sinPermiso = e.status === 403;
  main.innerHTML = `<div class="bloque vacio"><b>${fuera ? 'Abre Pulso desde el Hub' : sinPermiso ? 'Esta parte es para gerencia' : 'No se pudo cargar'}</b>${esc(e.message)}
    <div>${fuera ? '<a class="btn pri" href="https://apps.dosbuhos.com/">Ir al Hub</a>' : sinPermiso ? `<a class="btn" href="${ruta('r', hoyLocal())}">Ver reservaciones</a>` : '<button class="btn pri" type="button" data-reintentar>Intentar de nuevo</button>'}</div></div>`;
}

// ---------- Reservaciones: the week's manifest ----------
// Status as a host reads it. "Sin confirmar" is OpenTable's created: booked, the guest has not confirmed yet.
function estadoDe(r, dia) {
  if (r.estado === 'cancelled') return { c: 'cancelada', t: 'Cancelada', i: IC.prohibido };
  if (r.estado === 'no_show') return { c: 'nollego', t: 'No llegó', i: IC.alerta };
  if (r.estado === 'completed') return { c: 'atendida', t: 'Atendida', i: IC.palomita };
  if (r.sentado && !r.salio) return { c: 'enmesa', t: 'En mesa', i: IC.punto };
  if (dia.pasado) return { c: 'sincerrar', t: 'Sin cerrar', i: IC.reloj };
  if (r.estado === 'confirmed') return { c: 'confirmada', t: 'Confirmada', i: IC.palomita };
  return { c: 'reservada', t: 'Sin confirmar', i: IC.equis };             // red with an ✕ (Eric, 6 Dec 2026)
}
const ORIGEN = { web: 'En línea', phone: 'Por teléfono', 'walk-in': 'Sin reservación' };
const ORIGEN_C = { web: 'En línea', phone: 'Teléfono', 'walk-in': 'Walk-in' };
const nombreDe = (r) => (r.huesped?.nombre ? esc(r.huesped.nombre) : r.huesped ? 'Huésped sin nombre' : '<span class="sd">nombre sin dato</span>');
const GRANDE = 6;                                            // a table this size or more gets its count in bold

// ---- What each booking is for, and how long it holds its table ----
// OpenTable has its own sections for the guided visits (REC) and the picnic (PIC); a prepaid experience says it too.
// Everything else is the restaurant (Eric, 6 Dec 2026: "a lot of those only reserved for tours"). Each kind has one color
// everywhere (card, day bar, tables timeline): see --t-* in v2.css.
const TIPOS_R = { restaurante: 'Restaurante', visita: 'Visita guiada', cata: 'Degustación', picnic: 'Picnic' };
function tipoReserva(r) {
  const e = String(r.experiencia?.nombre || '').toLowerCase(), m = String(r.mesa || '').toUpperCase();
  if (/picnic/.test(e) || /^PIC/.test(m)) return 'picnic';
  if (/visita|recorrido|tour/.test(e) || /^REC/.test(m)) return 'visita';
  if (/degustaci[oó]n de 4|cata/.test(e)) return 'cata';
  return 'restaurante';
}
const RESET_MESA = 15;                                       // minutes to clear and reset a table between parties
const ESTANCIA = { restaurante: 120, visita: 90, cata: 90, picnic: 180 };    // minutes a booking usually holds its table (tours: ~1.5 h in Guest Center)
const minDelDia = (ms) => { const t = new Date(ms - SM); return t.getUTCHours() * 60 + t.getUTCMinutes(); };
/** When a booking takes its table and when it frees it, in minutes of the day: what happened if OpenTable has it, else
 *  the booked time plus the usual stay for its kind. null without a time. */
function ocupacion(r) {
  const a = r.sentado ? minDelDia(r.sentado) : r.hora ? minutosDe(r.hora) : null;
  if (a == null) return null;
  return { a, b: r.salio && r.salio > (r.sentado || 0) ? minDelDia(r.salio) : a + (ESTANCIA[tipoReserva(r)] || 120) };
}
const mesasDe = (m) => String(m || '').toUpperCase().split(/\s*[+,]\s*/).filter(Boolean);
const EXP_C = { 'Visita guiada + degustación': 'Visita guiada', 'Degustación de 4 vinos': 'Degustación', 'Menú degustación 5 tiempos': 'Menú 5 tiempos', 'Picnic orgánico': 'Picnic', 'Petanque y espumoso': 'Petanque' };
const ordinal = (n) => `${n}ª`;
let paises; try { paises = new Intl.DisplayNames(['es-MX'], { type: 'region' }); } catch { paises = null; }
const pais = (c) => { try { return (c && paises?.of(c)) || c || ''; } catch { return c || ''; } };
const minutosDe = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const ahoraMin = () => { const t = new Date(Date.now() - SM); return t.getUTCHours() * 60 + t.getUTCMinutes(); };
const antelacion = (r, dia) => {
  if (!r.reservada || !r.hora) return null;
  const m = Math.round((Date.parse(`${dia.fecha}T${r.hora}:00Z`) + SM - r.reservada) / 60_000);
  if (m < 0) return null;
  return m < 90 ? `${m} min antes` : m < 36 * 60 ? `${Math.round(m / 60)} h antes` : `${Math.round(m / 1440)} días antes`;
};
function telDe(h) {
  const d = String(h?.telefono || '').replace(/\D/g, '');
  if (d.length < 8) return null;
  const wa = d.length === 10 ? `52${d}` : d;                   // ten digits with no country code: a Mexican number
  return { tel: String(h.telefono).trim().startsWith('+') ? `+${d}` : d, wa };
}
// One tap to confirm by WhatsApp: the message is written in the guest's language, guessed from the phone (Mexican
// numbers in Spanish, the rest in English); the host can still edit it before sending.
function mensajeConfirmar(r, dia) {
  const t = telDe(r.huesped); if (!t) return null;
  const es = t.wa.startsWith('52'), p = pf(dia.fecha), primero = String(r.huesped?.nombre || '').split(' ')[0];
  const n = r.personas || 0, hora = r.hora || '';
  const DIAS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MESES_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const texto = es
    ? `Hola${primero ? ` ${primero}` : ''}, le escribimos de Bodega Dos Búhos para confirmar su reservación del ${DIAS[p.w]} ${p.d} de ${MESES[p.m - 1]} a las ${hora}${n ? ` para ${cuantos(n, 'persona', 'personas')}` : ''}. ¿Nos confirma su asistencia? ¡Gracias!`
    : `Hi${primero ? ` ${primero}` : ''}, this is Bodega Dos Búhos confirming your reservation on ${DIAS_EN[p.w]}, ${MESES_EN[p.m - 1]} ${p.d} at ${hora}${n ? ` for ${n} ${n === 1 ? 'guest' : 'guests'}` : ''}. Could you confirm you're coming? Thank you!`;
  return `https://wa.me/${t.wa}?text=${encodeURIComponent(texto)}`;
}

// What the host should know before the guest sits down, as small icons: the occasion OpenTable tagged, and what the
// guest's request or the visit note says (an allergy, a baby, a dog, a wheelchair, shade). Read from the words, so it
// is a hint: the sheet shows the full text.
const SENALES = [
  ['cumple', '🎂', 'Cumpleaños', /cumplea|birthday|\bb-?day\b/i],
  ['aniv', '💍', 'Aniversario', /aniversario|anniversary/i],
  ['ocasion', '✨', 'Ocasión especial', /ocasi[oó]n especial|special occasion|noche de cita|date night|propuesta|propose|luna de miel|honeymoon/i],
  ['alergia', '⚠️', 'Alergia o dieta', /alerg|allerg|cel[ií]ac|gluten|vegan|vegetarian|no (?:eat|come)|sin (?:carne|l[aá]cteos|nueces)|\\bnuts?\\b/i],
  ['bebe', '👶', 'Bebé o niños', /beb[eé]|baby|\\bni[ñn]os?\\b|\\bkids?\\b|children|silla alta|high ?chair|carriola|stroller/i],
  ['movilidad', '♿', 'Movilidad', /silla de ruedas|wheelchair|bast[oó]n|movilidad|mobility|andadera|walker/i],
  ['mascota', '🐕', 'Mascota', /perr|\bdog\b|mascota|\bpet\b/i],
  ['sombra', '⛱️', 'Sombra', /sombra|shade/i],
];
function senales(r) {
  const h = r.huesped || {}, texto = `${h.ocasion || ''} ${h.solicitud || ''} ${notaCorta(r)}`;
  return SENALES.filter(([, , , re]) => re.test(texto)).map(([k, e, t]) => ({ k, e, t }));
}

function etiquetas(r, dia, { todas = false } = {}) {
  const t = senales(r).map((x) => `<span class="tag senal" title="${x.t}"><span aria-hidden="true">${x.e}</span>${todas ? x.t : `<span class="sr">${x.t}</span>`}</span>`);
  if (r.mesa && !todas) t.push(`<span class="tag mesa">${esc(r.mesa)}</span>`);   // the sheet shows the table in its own tile
  if (r.experiencia) t.push(`<span class="tag prep">Prepagada${todas ? '' : `: ${esc(EXP_C[r.experiencia.nombre] || r.experiencia.nombre)}`}</span>`);
  const nota = r.huesped?.nota || '';
  if (/no cobrar/i.test(nota)) t.push(`<span class="tag pagada">${/rezdy/i.test(nota) ? 'Pagado en Rezdy' : 'No cobrar'}</span>`);   // the host must not charge again
  if (r.historial?.visitas) t.push(`<span class="tag vuelve">${ordinal(r.historial.visitas + 1)} visita</span>`);
  if (r.historial?.faltas) t.push(`<span class="tag falto">Faltó ${r.historial.faltas === 1 ? '1 vez' : `${r.historial.faltas} veces`}</span>`);
  if (!todas && r.origen && r.origen !== 'web') t.push(`<span>${ORIGEN_C[r.origen] || esc(r.origen)}</span>`);
  if (!todas && r.reservada && fechaDe(r.reservada) === dia.fecha && !dia.pasado) t.push('<span>Mismo día</span>');
  return t.join('');
}

// The visit note minus Rezdy's bookkeeping (code, product, "see payment in Rezdy"), which the tags already say.
const notaCorta = (r) => String(r.huesped?.nota || '').replace(/Rezdy\s+\w+\s*-\s*[^()]*\([^)]*\)\.?/gi, '').replace(/Ver pago en Rezdy;?\s*no cobrar aqu[ií]\.?/gi, '').replace(/\s+/g, ' ').trim();

function filaReserva(r, dia) {
  const e = estadoDe(r, dia), fuera = r.estado === 'cancelled' || r.estado === 'no_show';
  return `<li class="reserva${fuera ? ' fuera' : ''}"><button class="fila s-${e.c}" type="button" data-abrir="${esc(r.id)}" aria-haspopup="dialog">
      <span class="hora">${r.hora ? esc(r.hora) : '<span class="sd">s/h</span>'}</span>
      <span class="pax${r.personas >= GRANDE ? ' grande' : ''}" aria-label="${r.personas ? cuantos(r.personas, 'persona', 'personas') : 'personas sin dato'}">${r.personas ? num(r.personas) : '?'}</span>
      <span class="quien"><span class="n">${nombreDe(r)}</span><span class="meta">${etiquetas(r, dia)}</span>${notaCorta(r) ? `<span class="nota-fila">${esc(notaCorta(r))}</span>` : ''}</span>
      <span class="estado${dia.pasado ? ' callado' : ''}" title="${e.t}">${e.i}<span class="txt">${e.t}</span></span></button></li>`;
}

// ---- The reservation sheet ----
const hoja = $('#hoja');
function abrirHoja(id) {
  const hallada = buscarReserva(id); if (!hallada) return;
  const { r, d: dia } = hallada, e = estadoDe(r, dia), h = r.huesped, t = telDe(h);
  const filas = [], fila = (k, v) => filas.push(`<dt>${k}</dt><dd>${v}</dd>`);
  fila('Reservó', `${ORIGEN[r.origen] || SD}${r.reservada ? `, ${fCorto(fechaDe(r.reservada))} a las ${horaDe(r.reservada)}` : ''}`);
  if (r.experiencia) fila('Prepago', `${esc(r.experiencia.nombre)}: ${pesos(r.experiencia.monto)} en línea${r.experiencia.pais ? `, tarjeta de ${esc(pais(r.experiencia.pais))}` : ''} <span class="est">estimación${r.experiencia.seguridad === 'personas' ? ' por hora y personas' : ' por hora'}</span>`);
  if (r.historial) fila('Antes', `${r.historial.visitas ? `${cuantos(r.historial.visitas, 'visita', 'visitas')}, la última el ${fDiaMes(r.historial.ultima)}` : 'Sin visitas'}${r.historial.faltas ? `; no llegó ${r.historial.faltas === 1 ? 'una vez' : `${r.historial.faltas} veces`}` : ''} <span class="est">desde el ${fDiaMes(S.datos.feedDesde)}</span>`);
  if (S.yo?.ventas && 'cuenta' in r && (r.cuenta || r.estado === 'completed' || r.sentado)) {
    const c = r.cuenta, gente = r.personas || c?.comensales;
    fila('Cuenta', c ? `${pesos(c.neto)} sin IVA${c.cuentas > 1 ? ` en ${c.cuentas} cuentas` : ''}${gente ? `, ${pesos(c.neto / gente)} por persona` : ''} <span class="est">ligada por mesa y hora</span>${r.personas && c.comensales && Math.abs(r.personas - c.comensales) >= 2 ? `<br><span class="ojo-t">Parrot dice ${cuantos(c.comensales, 'persona', 'personas')}; OpenTable, ${num(r.personas)}.</span>` : ''}`
      : `${SD} <span class="est">no se encontró su cuenta en Parrot por mesa y hora</span>`);
  }
  if (e.c === 'sincerrar') fila('Pendiente', 'En OpenTable nadie la marcó como atendida, cancelada o que no llegó.');
  // Only OpenTable's own confirmation number: a booking known through its Klaviyo record (ko-) or a Guest Center
  // export (gc-) carries an id of ours, which means nothing to the host or the guest.
  if (/^\d+$/.test(String(r.id))) fila('Confirmación', `<span class="tnum">${esc(r.id)}</span>`);
  const pasos = [['Reservó', r.reservada && fDiaMes(fechaDe(r.reservada))], ['Llegó', r.llego && horaDe(r.llego)], ['Mesa', r.sentado && horaDe(r.sentado)], ['Salió', r.salio && horaDe(r.salio)]];
  const linea = r.llego || r.sentado || r.salio ? `<div class="linea-t" aria-label="Visita">${pasos.map(([k, v]) => `<div class="${v ? 'si' : ''}"><i></i><b>${v || '–'}</b>${k}</div>`).join('')}</div>${r.sentado && r.salio && r.salio > r.sentado ? `<p class="nota">${duracion(r.salio - r.sentado)} en mesa.</p>` : ''}` : '';
  const wa = e.c === 'reservada' && !dia.pasado ? mensajeConfirmar(r, dia) : null;
  // A booking still to come with no phone: one tap to its day in OpenTable, where the number is typed in.
  const porVenir = !dia.pasado && !['cancelled', 'no_show', 'completed'].includes(r.estado) && !r.sentado;
  const capturar = !t && porVenir ? `<a class="btn" href="${esc(ligaGuestCenter(dia.fecha))}" target="_blank" rel="noopener" aria-label="Abrir este día en OpenTable para capturar el teléfono">${IC.externo}OpenTable</a>` : '';
  const botones = h ? `${t ? `<a class="btn" href="tel:${esc(t.tel)}">${IC.tel}Llamar</a>${wa ? '' : `<a class="btn" href="https://wa.me/${esc(t.wa)}" target="_blank" rel="noopener">${IC.chat}WhatsApp</a>`}` : ''}${h.correo ? `<a class="btn" href="${esc(ligaCorreo(h.correo))}"${atrCorreo()}>${IC.correo}Correo</a>` : ''}${capturar}` : capturar;
  const acciones = h ? `${botones ? `<div class="acciones">${botones}</div>` : ''}
    <div class="contacto">${h.telefono ? `<span>${esc(h.telefono)}</span>` : `<span>Teléfono: ${SD}</span>`}${h.correo ? `<a href="${esc(ligaCorreo(h.correo))}"${atrCorreo()}>${esc(h.correo)}</a>` : `<span>Correo: ${SD}</span>`}</div>`
    : `${botones ? `<div class="acciones">${botones}</div>` : ''}<p class="nota">Todavía no llegan los datos de este huésped. Se leen de OpenTable cada pocos minutos.</p>`;
  const ant = antelacion(r, dia);
  hoja.innerHTML = `<div class="asa" aria-hidden="true"></div><button class="ico cierra" type="button" data-cerrar aria-label="Cerrar">${IC.equis}</button>
    <div class="cuerpo">
      <div class="encab s-${e.c}"><span class="hora">${r.hora ? esc(r.hora) : '<span class="sd">s/h</span>'}</span><span class="cuando">${mayus(fLargo(dia.fecha))}</span><span class="estado">${e.i}${e.t}</span></div>
      <h2 class="nombre" id="hoja-nombre">${nombreDe(r)}</h2>
      ${etiquetas(r, dia, { todas: true }) ? `<div class="tags">${etiquetas(r, dia, { todas: true })}</div>` : ''}
      <div class="grandes"><div><b>${r.personas ? num(r.personas) : SD}</b><span>${r.personas === 1 ? 'persona' : 'personas'}</span></div><div><b${r.mesa && String(r.mesa).length > 5 ? ' class="largo"' : ''}>${r.mesa ? esc(r.mesa) : SD}</b><span>mesa</span></div><div><b>${ant ? esc(ant.replace(' antes', '')) : SD}</b><span>de anticipación</span></div></div>
      ${(() => { const xs = RV.avisosDe(r.id); return xs.length ? `<div class="r2-nota-h"><b>Por resolver</b>${xs.map((x) => `<p>${x.txt}</p>`).join('')}</div>` : ''; })()}
      ${h?.solicitud ? `<div class="nota-visita"><b>Lo que pidió el huésped</b><p>${esc(h.solicitud)}</p></div>` : ''}
      ${h?.nota ? `<div class="nota-visita"><b>Nota de la visita</b><p>${esc(h.nota)}</p></div>` : ''}
      ${acciones}${linea}
      <dl class="datos">${filas.join('')}</dl>
      ${h ? '<p class="nota">Datos de OpenTable. Se guardan para reconocer al huésped cuando vuelva.</p>' : ''}
    </div>${wa ? `<div class="hoja-pie"><a class="btn pri" href="${esc(wa)}" target="_blank" rel="noopener">${IC.chat}Confirmar por WhatsApp</a></div>` : ''}`;
  if (!hoja.open) { hoja.showModal(); history.pushState({ hoja: true }, ''); }
  hoja.querySelector('.cuerpo').scrollTop = 0;
}
hoja.addEventListener('click', (e) => { if (e.target === hoja || e.target.closest('[data-cerrar]')) hoja.close(); });
hoja.addEventListener('close', () => { delete hoja.dataset.tipo; if (history.state?.hoja) history.back(); });
addEventListener('popstate', () => { if (hoja.open) hoja.close(); });
document.addEventListener('click', (e) => { const b = e.target.closest('[data-ir-reserva]'); if (b) ir('r', b.dataset.irReserva); });
document.addEventListener('click', (e) => { const b = e.target.closest('[data-cerrar-aviso]'); if (!b) return; const lista = b.closest('.r2-tener'); cerrarAviso(b); if (lista) setTimeout(() => RV && repintarR(), 200); });
// The owner lists: one open at a time; a tap outside or Escape closes it.
function cerrarMenus(salvo) { for (const m of document.querySelectorAll('.dueno-menu:not([hidden])')) if (m !== salvo) { m.hidden = true; m.previousElementSibling?.setAttribute('aria-expanded', 'false'); } }
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-abrir-dueno]');
  if (t) { const m = t.nextElementSibling, abrir = m.hidden; cerrarMenus(m); m.hidden = !abrir; t.setAttribute('aria-expanded', String(abrir)); if (abrir) m.querySelector('[aria-selected="true"], button')?.focus({ preventScroll: true }); return; }
  const op = e.target.closest('[data-elegir]');
  if (op) { cerrarMenus(); asignarDesdeTarjeta(op.dataset.id, op.dataset.elegir); return; }
  if (!e.target.closest('.dueno-menu')) cerrarMenus();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.querySelector('.dueno-menu:not([hidden])')) { cerrarMenus(); e.stopPropagation(); } });
document.addEventListener('click', (e) => { const b = e.target.closest('[data-ver-dia]'); if (!b) return; const f = b.dataset.verDia; if (b.dataset.modo === 'mesas') S.mesasDe.add(f); else S.mesasDe.delete(f); pintar(); });

// ---- New reservation: OpenTable has no booking API for us, so this opens OpenTable's own booking page with the date,
// time and party filled in (the booking lands in OpenTable like any other and shows up here a few minutes later), or
// the day in Guest Center for what the online page cannot take (big groups, special tables).
const RID = '1258120';
const HORAS = []; for (let m = 11 * 60; m <= 17 * 60; m += 15) HORAS.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
const ligaOpenTable = (f, h, p) => `https://www.opentable.com/booking/restref/availability?rid=${RID}&restRef=${RID}&lang=es-MX&dateTime=${encodeURIComponent(`${f}T${h}`)}&partySize=${p}`;
const ligaGuestCenter = (f) => `https://guestcenter.opentable.com/restaurant/${RID}/front-of-house/reservations/${f}`;
function abrirNueva(fecha) {
  const f = fecha && fecha >= hoyLocal() ? fecha : hoyLocal();
  hoja.innerHTML = `<div class="asa" aria-hidden="true"></div><button class="ico cierra" type="button" data-cerrar aria-label="Cerrar">${IC.equis}</button>
    <form class="cuerpo nueva" id="nueva" onsubmit="return false">
      <h2 class="nombre" id="hoja-nombre">Nueva reservación</h2>
      <label class="campo"><span>Fecha</span><input type="date" name="f" value="${f}" min="${hoyLocal()}" required></label>
      <label class="campo"><span>Hora</span><select name="h">${HORAS.map((h) => `<option${h === '13:00' ? ' selected' : ''}>${h}</option>`).join('')}</select></label>
      <div class="campo"><span>Personas</span><div class="paso-n"><button type="button" class="ico" data-n="-1" aria-label="Una persona menos">−</button><output name="p">2</output><button type="button" class="ico" data-n="1" aria-label="Una persona más">${IC.mas}</button></div></div>
      <a class="btn pri" id="ir-ot" target="_blank" rel="noopener">${IC.externo}Reservar en OpenTable</a>
      <a class="btn" id="ir-gc" target="_blank" rel="noopener">${IC.externo}Abrir el día en Guest Center</a>
      <p class="nota">Se reserva en OpenTable, como cualquier otra: aparece aquí unos minutos después. Para grupos de más de 20 o una mesa en particular, usa Guest Center.</p>
    </form>`;
  const form = $('#nueva'), ligas = () => { const p = Number(form.p.value); $('#ir-ot').href = ligaOpenTable(form.f.value, form.h.value, p); $('#ir-gc').href = ligaGuestCenter(form.f.value); };
  form.addEventListener('input', ligas);
  form.addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (!b) return; form.p.value = String(Math.min(20, Math.max(1, Number(form.p.value) + Number(b.dataset.n)))); ligas(); });
  ligas();
  if (!hoja.open) { hoja.showModal(); history.pushState({ hoja: true }, ''); }
}

// ---- Today: the numbers for the door, the next arrival and the arrivals by half hour ----
function bloqueHoy(dia) {
  const vivas = dia.reservas.filter((r) => r.estado !== 'cancelled' && r.estado !== 'no_show');
  const llegaron = vivas.filter((r) => r.sentado || r.llego || r.estado === 'completed');
  const ya = ahoraMin();
  // Expected: not here yet and not more than 20 minutes past their time. Past that and unmarked, a host should look.
  const faltan = vivas.filter((r) => !llegaron.includes(r));
  const porLlegar = faltan.filter((r) => !r.hora || minutosDe(r.hora) >= ya - 20), tarde = faltan.filter((r) => !porLlegar.includes(r));
  const sig = porLlegar.filter((r) => r.hora).sort((a, b) => minutosDe(a.hora) - minutosDe(b.hora))[0];
  const p = (lista) => lista.reduce((a, r) => a + (r.personas || 0), 0);
  const falta = sig ? minutosDe(sig.hora) - ya : 0, total = p(vivas);
  // One bar for the day's covers: here already (teal), still expected (open), past their time and unmarked (amber).
  const partes = [['llego', p(llegaron), 'ya llegaron'], ['viene', p(porLlegar), 'por llegar'], ['tarde', p(tarde), 'sin marcar']];
  const barra = total ? `<div class="avance" role="img" aria-label="${esc(partes.map(([, n, t]) => `${n} ${t}`).join(', '))}">${partes.filter(([, n]) => n > 0).map(([k, n]) => `<i class="${k}" style="flex:${n} 1 0"></i>`).join('')}</div>
    <ul class="avance-clave">${partes.map(([k, n, t]) => `<li class="${k}${n ? '' : ' cero'}"><i></i><b>${num(n)}</b> ${t}</li>`).join('')}</ul>` : '';
  return `<section class="bloque ahora" aria-label="Hoy">
    <div class="titulo"><h2>Hoy<span>${DIAS[pf(dia.fecha).w]} ${pf(dia.fecha).d}</span>${tiempo(dia.clima, { largo: true })}</h2><p class="total"><b>${num(total)}</b> ${total === 1 ? 'persona' : 'personas'}${vivas.length ? `<span>en ${cuantos(vivas.length, 'mesa', 'mesas')}</span>` : ''}</p></div>
    ${barra}
    ${dia.franjas.length ? '' : horasClima(dia.clima)}
    ${sig ? `<button class="siguiente" type="button" data-abrir="${esc(sig.id)}"><span class="h">${esc(sig.hora)}</span><span><span class="que">Siguiente llegada</span><span class="n">${nombreDe(sig)}</span><span class="p">${sig.personas ? cuantos(sig.personas, 'persona', 'personas') : 'personas sin dato'}${sig.mesa ? `, mesa ${esc(sig.mesa)}` : ''}</span></span><span class="en">${falta > 0 ? `en ${duracion(falta * 60_000)}` : 'ahora'}</span></button>`
      : `<p class="nota">${!vivas.length ? 'Sin reservaciones para hoy por ahora.' : tarde.length ? `No queda nadie por llegar. ${cuantos(tarde.length, 'reservación pasó', 'reservaciones pasaron')} su hora sin marcarse en OpenTable.` : 'No queda nadie por llegar.'}</p>`}
    ${dia.franjas.length ? `<div class="ritmo" data-franjas="${esc(JSON.stringify(dia.franjas))}" data-clima="${esc(JSON.stringify(dia.clima?.horas || []))}" data-ya="${ya / 30}" style="padding:0"></div>` : ''}
  </section>`;
}

// ---- To-dos: built from what is on screen; each opens its reservation or calls the guest ----
function pendientes(d) {
  const hoy = d.hoy, manana = sumar(hoy, 1), items = [];
  for (const dia of d.dias) {
    for (const r of dia.reservas) {
      const e = estadoDe(r, dia), cuando = dia.fecha === hoy ? 'Hoy' : dia.fecha === manana ? 'Mañana' : mayus(fCorto(dia.fecha));
      const quien = `${nombreDe(r)}, ${r.hora || 's/h'}, ${r.personas ? cuantos(r.personas, 'persona', 'personas') : 'personas sin dato'}`;
      const t = telDe(r.huesped), ver = `<button class="acc" type="button" data-abrir="${esc(r.id)}" aria-label="Ver la reservación">${IC.der}</button>`, llamar = t ? `<a class="acc llama" href="tel:${esc(t.tel)}" aria-label="Llamar">${IC.tel}</a>` : ver;
      const cerca = dia.fecha === hoy || dia.fecha === manana;
      const wa = mensajeConfirmar(r, dia), confirmar = wa ? `<span class="acciones-p"><a class="acc wa" href="${esc(wa)}" target="_blank" rel="noopener" aria-label="Confirmar por WhatsApp">${IC.chat}</a>${llamar}</span>` : llamar;
      if (e.c === 'reservada' && cerca) items.push({ orden: 1, c: 'var(--st-res)', i: IC.tel, t: `<b>Confirmar</b> · ${cuando}`, s: quien, id: r.id, acc: confirmar });
      if (e.c === 'reservada' || e.c === 'confirmada') {
        if (r.historial?.faltas && cerca && e.c !== 'reservada') items.push({ orden: 2, c: 'var(--st-falta)', i: IC.alerta, t: `<b>No llegó la vez pasada</b> · ${cuando}`, s: quien, id: r.id, acc: llamar });
        if (!r.mesa && cerca) items.push({ orden: 3, c: 'var(--st-mesa)', i: IC.mesa, t: `<b>Sin mesa asignada</b> · ${cuando}`, s: quien, id: r.id, acc: ver });
        if (r.personas >= GRANDE && dia.fecha >= hoy) items.push({ orden: 4, c: 'var(--accent)', i: IC.grupo, t: `<b>Mesa de ${num(r.personas)}</b> · ${cuando}`, s: `${nombreDe(r)}, ${r.hora || 's/h'}${r.mesa ? `, ${esc(r.mesa)}` : ''}`, id: r.id, acc: ver });
      }
    }
    if (dia.fecha >= hoy) for (const c of dia.prepagos) if (c.motivo === 'sin_reserva') items.push({ orden: 5, c: 'var(--st-mesa)', i: IC.info, t: `<b>Prepago sin reservación</b> · ${dia.fecha === hoy ? 'Hoy' : dia.fecha === manana ? 'Mañana' : mayus(fCorto(dia.fecha))}`, s: `${esc(c.experiencia)}, ${esc(c.hora)}, ${pesos(c.monto)}${c.personas ? `, ${cuantos(c.personas, 'persona', 'personas')}` : ''}. Búscala en OpenTable.`, dia: dia.fecha, acc: `<button class="acc" type="button" data-dia="${dia.fecha}" aria-label="Ir al día">${IC.der}</button>` });
  }
  const sinCerrar = d.dias.filter((x) => x.pasado).flatMap((x) => x.reservas.filter((r) => estadoDe(r, x).c === 'sincerrar'));
  if (sinCerrar.length) items.push({ orden: 6, c: 'var(--st-cerrar)', i: IC.reloj, t: `<b>${cuantos(sinCerrar.length, 'reservación sin cerrar', 'reservaciones sin cerrar')}</b>`, s: 'De días pasados: márcalas en OpenTable como atendidas o que no llegaron.', dia: d.dias.find((x) => x.pasado && x.reservas.some((r) => estadoDe(r, x).c === 'sincerrar'))?.fecha, acc: '' });
  items.sort((a, b) => a.orden - b.orden);
  return items;
}
function bloquePendientes(d) {
  const items = pendientes(d), ver = S.pendTodos ? items : items.slice(0, 3);
  if (!d.dias.some((x) => x.fecha >= d.hoy)) return '';
  return `<section class="bloque pendientes" aria-label="Pendientes"><h2>Pendientes${items.length ? `<span class="cuenta">${num(items.length)}</span>` : ''}</h2>
    ${items.length ? ver.map((p) => `<div class="pend" style="--c:${p.c}"><span class="ic">${p.i}</span><button class="tx" type="button" ${p.id ? `data-abrir="${esc(p.id)}"` : p.dia ? `data-dia="${p.dia}"` : ''}>${p.t}<small>${p.s}</small></button>${p.acc}</div>`).join('')
      + (items.length > 3 ? `<button class="mas" type="button" data-pendientes>${S.pendTodos ? 'Ver menos' : `Ver ${num(items.length - 3)} más`}</button>` : '')
      : `<p class="todo-bien">${IC.palomita}Nada pendiente por ahora.</p>`}</section>`;
}

// ---- The day by table: tables down the side, hours across, each visit a block from seated (or booked) time to when
// it finished (or two hours on). Double-booked tables show in red; walk-ins are grey. A block opens its reservation.
const ORDEN_MESAS = ['PIR', 'PIC', 'ARC', 'M', 'REC', 'BAR'];
const claveMesa = (m) => { const x = /^([A-Z]+)\s*(\d*)/.exec(m) || [m, m, '0']; const g = ORDEN_MESAS.indexOf(x[1]); return [g < 0 ? 99 : g, x[1], Number(x[2] || 0)]; };
const porMesa = (a, b) => { const x = claveMesa(a), y = claveMesa(b); return x[0] - y[0] || x[1].localeCompare(y[1]) || x[2] - y[2]; };
// The day's tables hour by hour, on one phone screen (Eric, 6 Dec 2026: "how could they look at most of the day without
// scrolling"). The hours shrink to the width and nothing scrolls sideways. A block is colored by what the booking is for,
// the same colors as the cards and the day's bar; an unconfirmed one is an outline with a red ✕; a walk-in is striped.
// Two parties on one table at once each get their own lane; on a restaurant table they also get a red ring (a guided
// visit's "table" is the tour slot, shared by every party on that tour, so it never clashes). In portrait a block shows its party size;
// turned sideways (or on a computer) it also shows the name and the time.
function lineaMesas(d) {
  const bloques = [];
  for (const r of d.reservas) {
    if (r.estado === 'cancelled' || r.estado === 'no_show' || !r.mesa) continue;
    const o = ocupacion(r); if (!o) continue;
    const tipo = tipoReserva(r), e = estadoDe(r, d), nom = r.huesped?.nombre ? esc(r.huesped.nombre.split(' ')[0]) : '';
    const txt = `${r.hora || ''} · ${r.personas ? cuantos(r.personas, 'persona', 'personas') : 'personas sin dato'}${nom ? ` · ${nom}` : ''} · ${TIPOS_R[tipo]} · ${e.t}`;
    for (const m of mesasDe(r.mesa)) bloques.push({ m, ...o, id: r.id, tipo, n: r.personas || '?', mas: `${nom}${r.hora ? ` · ${r.hora}` : ''}`, txt, nc: e.c === 'reservada', hecha: e.c === 'atendida' || e.c === 'sincerrar' });
  }
  for (const w of d.sinReservar?.mesas || []) {
    if (!w.mesa || w.inicio == null) continue;
    const a = minDelDia(w.inicio), b = w.fin && w.fin > w.inicio ? minDelDia(w.fin) : a + 90;
    for (const m of mesasDe(w.mesa)) bloques.push({ m, a, b, tipo: 'restaurante', walk: true, n: w.personas || '?', mas: 'sin reservación', txt: `${horaDe(w.inicio)} · ${cuantos(w.personas || 0, 'persona', 'personas')} · sin reservación` });
  }
  if (!bloques.length) return '<p class="nada">Sin mesas asignadas todavía.</p>';
  const t0 = Math.min(11 * 60, ...bloques.map((x) => Math.floor(x.a / 60) * 60)), t1 = Math.max(18 * 60, ...bloques.map((x) => Math.ceil(x.b / 60) * 60)), L = t1 - t0;
  const pos = (v) => `${(((v - t0) / L) * 100).toFixed(2)}%`;
  const mesas = [...new Set(bloques.map((x) => x.m))].sort(porMesa);
  const horas = []; for (let h = t0; h <= t1; h += 60) horas.push(h);
  const ya = d.hoy ? ahoraMin() : null;
  let chocan = false;
  const filas = mesas.map((m) => {
    const mios = bloques.filter((x) => x.m === m).sort((x, y) => x.a - y.a || x.b - y.b), fines = [];
    for (const x of mios) { let c = fines.findIndex((f) => f <= x.a); if (c < 0) { c = fines.length; fines.push(0); } fines[c] = x.b; x.carril = c; }
    return `<div class="fm"><span class="nm">${esc(m)}</span><div class="pista" style="--c:${fines.length}">${mios.map((x) => {
      const choca = x.tipo === 'restaurante' && mios.some((y) => y !== x && y.tipo === 'restaurante' && y.a < x.b + RESET_MESA && x.a < y.b + RESET_MESA); if (choca) chocan = true;
      const cls = `bq t-${x.tipo}${x.walk ? ' walk' : ''}${x.nc ? ' nc' : ''}${x.hecha ? ' hecha' : ''}${choca ? ' choca' : ''}`;
      return `<${x.id ? `button type="button" data-abrir="${esc(x.id)}"` : 'span'} class="${cls}" style="left:${pos(x.a)};width:${(((x.b - x.a) / L) * 100).toFixed(2)}%;--k:${x.carril}" title="${x.txt}" aria-label="${x.txt}"><b>${x.nc ? IC.equis : ''}${x.n}</b><span class="bq-n">${x.mas}</span></${x.id ? 'button' : 'span'}>`;
    }).join('')}</div></div>`;
  }).join('');
  const tipos = Object.keys(TIPOS_R).filter((t) => bloques.some((x) => !x.walk && x.tipo === t));
  const clave = [...tipos.map((t) => `<span class="t-${t}"><i></i>${TIPOS_R[t]}</span>`), bloques.some((x) => x.walk) ? '<span class="walk"><i></i>Sin reservación</span>' : '',
    bloques.some((x) => x.nc) ? `<span class="nc">${IC.equis}Sin confirmar</span>` : '', chocan ? '<span class="choca"><i></i>Dos a la vez en la mesa</span>' : ''].filter(Boolean).join('');
  return `<div class="mesas-t" role="group" aria-label="Mesas por hora"><div class="ejes"><span class="nm"></span><div class="pista">${horas.map((h) => `<span style="left:${pos(h)}">${h / 60}</span>`).join('')}</div></div>
    <div class="cuerpo-t" style="--n:${horas.length - 1}">${filas}${ya != null && ya > t0 && ya < t1 ? `<i class="ya-t" style="left:calc(var(--nm) + var(--hueco) + (100% - var(--nm) - var(--hueco)) * ${((ya - t0) / L).toFixed(4)})"></i>` : ''}</div>
    <p class="mt-clave">${clave}</p>
    <p class="giro">${IC.giro || ''}Gira el teléfono para ver nombres y horas.</p></div>`;
}

// The day's weather from Open-Meteo: what matters for an outdoor service is rain, heat and wind.
function tiempo(c, { largo = false } = {}) {
  if (!c || c.max == null) return '';
  const k = c.codigo ?? 0, e = k >= 95 ? '⛈️' : k >= 80 ? '🌦️' : k >= 71 && k <= 77 ? '🌨️' : k >= 51 ? '🌧️' : k >= 45 ? '🌫️' : k === 3 ? '☁️' : k >= 1 ? '🌤️' : '☀️';
  const lluvia = c.lluvia != null && c.lluvia >= 20 ? `${Math.round(c.lluvia)}% lluvia` : '', viento = c.viento != null && c.viento >= 30 ? `viento ${Math.round(c.viento)} km/h` : '';
  const partes = [`${Math.round(c.max)}°${largo && c.min != null ? ` / ${Math.round(c.min)}°` : ''}`, lluvia, viento].filter(Boolean).join(' · ');
  return `<span class="clima${lluvia || viento ? ' ojo' : ''}" title="Pronóstico Open-Meteo"><span aria-hidden="true">${e}</span>${partes}</span>`;
}

// The service hours one by one: an icon, the temperature, and the chance of rain when it matters, so a host can see at
// a glance whether the 14:00 tables outside will need moving.
function horasClima(c) {
  if (!c?.horas?.length) return '';
  return `<div class="horas-clima" role="list" aria-label="Pronóstico por hora">${c.horas.map((x) => { const lluvia = x.lluvia != null && x.lluvia >= 20, viento = x.viento != null && x.viento >= 30;
    return `<div role="listitem" class="hc${lluvia ? ' llueve' : ''}${viento ? ' sopla' : ''}" title="${x.h}:00 · ${x.temp != null ? Math.round(x.temp) + '°' : ''}${x.lluvia != null ? ` · ${Math.round(x.lluvia)}% lluvia` : ''}${x.viento != null ? ` · viento ${Math.round(x.viento)} km/h` : ''}">
      <span class="h">${x.h}</span><span class="i" aria-hidden="true">${icono(x.codigo ?? 0)}</span><b>${x.temp != null ? `${Math.round(x.temp)}°` : '–'}</b><span class="p">${lluvia ? `${Math.round(x.lluvia)}%` : viento ? `${Math.round(x.viento)} km/h` : ''}</span></div>`; }).join('')}</div>`;
}

// Contact captured on the tables the house takes itself (walk-ins and phone bookings): the share with a phone or email
// in OpenTable, so they can get the post-visit email and be recognised next time. For managers.
function bloqueContacto(d) {
  const dias = d.dias.filter((x) => x.contacto), suma = (k) => dias.reduce((a, x) => [a[0] + x.contacto[k][0], a[1] + x.contacto[k][1]], [0, 0]);
  const w = suma('walkin'), t = suma('telefono');
  if (!w[1] && !t[1]) return '';
  const fila = (nombre, [si, de]) => { const p = de ? Math.round((si / de) * 100) : 0;
    return `<div class="cap"><span class="et">${nombre}</span><span class="barra" role="img" aria-label="${si} de ${de}"><i style="width:${p}%"></i></span><b>${de ? `${p}%` : '–'}</b><small>${num(si)} de ${num(de)}</small></div>`; };
  return `<section class="bloque contacto" aria-label="Contacto capturado"><h2>Contacto capturado</h2><p class="nota">Mesas con teléfono o correo en OpenTable, esta semana. Las reservaciones en línea siempre lo traen.</p>
    ${w[1] ? fila('Sin reservación', w) : ''}${t[1] ? fila('Por teléfono', t) : ''}
    <p class="nota">Los walk-ins llegan solos de OpenTable (vía Klaviyo) cada pocos minutos.</p></section>`;
}

function bloqueDia(d) {
  const p = pf(d.fecha), t = d.totales;
  const cab = `<div class="res">${t.reservas ? `<div><b>${num(t.personas)}</b><span>${t.personas === 1 ? 'persona' : 'personas'}</span></div><div><b>${num(t.reservas)}</b><span>${t.reservas === 1 ? 'reservación' : 'reservas'}</span></div>` : ''}${t.noLlegaron ? `<div><b style="color:var(--st-falta)">${num(t.noLlegaron)}</b><span>no llegó</span></div>` : ''}${d.sinReservar ? `<div title="${esc(cuantos(d.sinReservar.visitas, 'mesa', 'mesas'))} sin reservación"><b class="sr-b">+${num(d.sinReservar.personas)}</b><span>sin reservar</span></div>` : ''}</div>`;
  const sueltos = d.prepagos.length ? `<div class="sueltos"><h3>Prepagos en línea sin reservación identificada <span class="est">estimación</span></h3><ul>${d.prepagos.map((c) => `<li><span class="hora">${esc(c.hora)}</span><span>${esc(c.experiencia)}</span><span class="cuanto">${pesos(c.monto)}</span>
      <small>${c.personas ? `Alcanza para ${cuantos(c.personas, 'persona', 'personas')}. ` : ''}${c.motivo === 'sin_reserva' ? 'Su reservación todavía no llega de OpenTable.' : 'Hay varias reservaciones a esa hora y no se puede saber de cuál es.'}</small></li>`).join('')}</ul></div>` : '';
  let parrot = '';
  if (S.yo?.ventas && 'ventas' in d && !(d.fecha > S.datos.hoy)) {
    const v = d.ventas;
    parrot = !v ? `<div class="parrot"><h3>Parrot ese día</h3><p class="nota">${SD}</p></div>`
      : v.cuentas === 0 ? (d.reservas.length ? `<div class="parrot"><h3>Parrot ese día</h3><p class="nota">${d.hoy ? 'Todavía sin cuentas cerradas hoy.' : 'Sin cuentas cerradas.'}</p></div>` : '')
      : `<div class="parrot"><h3>Parrot ese día</h3><div class="cifras"><div><b>${pesos(v.neto)}</b><span>venta neta</span></div><div><b>${num(v.cuentas)}</b><span>cuentas</span></div>
          <div><b>${v.comensales != null ? num(v.comensales) : SD}</b><span>comensales</span></div><div><b>${v.ticket != null ? pesos(v.ticket) : SD}</b><span>por comensal</span></div></div>
          ${d.sinRegistro?.cuentas ? `<p class="sin-reg">${IC.alerta}<span><b>${cuantos(d.sinRegistro.cuentas, 'mesa', 'mesas')} en Parrot sin registro en OpenTable</b>${d.sinRegistro.personas ? `, ${cuantos(d.sinRegistro.personas, 'persona', 'personas')}` : ''}. Probablemente walk-ins que no se anotaron.</span></p>` : ''}
          <a class="ir" href="${ruta('v', d.fecha, 'dia')}">Ver las ventas de ese día ›</a></div>`;
  }
  const activas = d.reservas.filter((r) => r.estado !== 'cancelled'), canceladas = d.reservas.filter((r) => r.estado === 'cancelled');
  const pr = d.pronostico, esperan = pr && pr.sinReservar != null && !d.pasado ? t.personas + pr.sinReservar : null;
  const linea = esperan != null ? `<p class="espera"><b>≈ ${num(esperan)} personas esperadas</b>: ${num(t.personas)} con reservación + ~${num(pr.sinReservar)} sin reservar (lo usual en ${DIAS[p.w]}, últimas ${pr.muestras} semanas)${pr.anio != null ? `. Hace un año: ${num(pr.anio)}` : ''}.</p>` : '';
  const conMesas = activas.length + (d.sinReservar?.visitas || 0) >= 2, enMesas = conMesas && S.mesasDe.has(d.fecha);
  // List or tables: a small segmented control (a mode, like every other one in Pulso). It rides in the day's header
  // unless the expected-covers line already gives it a row of its own.
  const icLista = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.500h11M9 12h11M9 17.500h11M4.500 6.500h.01M4.500 12h.01M4.500 17.500h.01"/></svg>';
  const icMesas = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.500"/></svg>';
  const toggle = conMesas ? `<div class="seg3 chico modo-dia" role="group" aria-label="Ver como"><button type="button" data-ver-dia="${d.fecha}" data-modo="lista" aria-pressed="${!enMesas}" aria-label="Lista" title="Lista">${icLista}<span class="t">Lista</span></button><button type="button" data-ver-dia="${d.fecha}" data-modo="mesas" aria-pressed="${enMesas}" aria-label="Mesas" title="Mesas">${icMesas}<span class="t">Mesas</span></button></div>` : '';
  // The arrivals strip earns its place from three reservations up (today has its own, in the panel on top).
  const conRitmo = !enMesas && t.reservas >= 3 && !d.hoy, horasDia = !d.pasado && d.clima?.horas?.length ? d.clima.horas : [];
  // Upcoming days: the hour-by-hour weather sits under the arrivals chart, on the same hours; without a chart, on its own.
  const clima = horasDia.length && !conRitmo && !(d.hoy && $('.ahora')) ? horasClima(d.clima) : '';
  const lista = enMesas ? lineaMesas(d) : d.reservas.length ? `${conRitmo ? `<div class="ritmo" data-franjas="${esc(JSON.stringify(d.franjas))}" data-clima="${esc(JSON.stringify(horasDia))}"></div>` : ''}${activas.length ? `<ul class="reservas">${activas.map((r) => filaReserva(r, d)).join('')}</ul>` : ''}
      ${canceladas.length ? `<details class="fuera-lista"><summary>${cuantos(canceladas.length, 'cancelada', 'canceladas')}${IC.abajo}</summary><ul class="reservas">${canceladas.map((r) => filaReserva(r, d)).join('')}</ul></details>` : ''}`
    : `<p class="nada">${d.pasado ? 'No hubo reservaciones.' : 'Sin reservaciones por ahora.'}</p>`;
  return `<section class="dia${d.hoy ? ' es-hoy' : ''}" id="dia-${d.fecha}"><div class="cab">${!d.pasado ? `<button class="ico mas-dia" type="button" data-nueva="${d.fecha}" aria-label="Nueva reservación el ${esc(fLargo(d.fecha))}">${IC.mas}</button>` : ''}<h2>${d.hoy ? `Hoy <span>${DIAS[p.w]} ${p.d}</span>` : `${mayus(DIAS[p.w])} ${p.d}`}${tiempo(d.clima)}</h2>${linea ? '' : toggle}${cab}</div>${clima}${linea ? `<div class="sub-cab">${linea}${toggle}</div>` : ''}${lista}${sueltos}${parrot}</section>`;
}

// Covers per day, split: already served (or seated), confirmed, still to confirm.
function partesDia(x) {
  const out = { hecha: 0, conf: 0, res: 0 };
  for (const r of x.reservas) {
    if (r.estado === 'cancelled' || r.estado === 'no_show') continue;
    const e = estadoDe(r, x).c, n = r.personas || 0;
    if (e === 'atendida' || e === 'enmesa' || e === 'sincerrar') out.hecha += n; else if (e === 'confirmada') out.conf += n; else out.res += n;
  }
  return out;
}

function pintarManifiesto(d) {
  const actual = d.hoy >= d.desde && d.hoy <= d.hasta, dif = Math.round((Date.parse(d.desde) - Date.parse(lunesDe(d.hoy))) / 604_800_000);
  paso(rangoTxt(d.desde, d.hasta), dif === 0 ? 'Esta semana' : dif === -1 ? 'Semana pasada' : dif === 1 ? 'Semana próxima' : '', { atras: ruta('r', d.anterior), adelante: ruta('r', d.siguiente), actual });
  const partes = d.dias.map(partesDia), extraDe = (x) => (x.fecha >= d.hoy && x.abierto && x.pronostico?.sinReservar ? x.pronostico.sinReservar : 0);
  const max = Math.max(1, ...partes.map((p, i) => p.hecha + p.conf + p.res + extraDe(d.dias[i])));
  const tira = d.dias.map((x, i) => { const p = pf(x.fecha), q = partes[i], n = q.hecha + q.conf + q.res, alto = (v) => `${Math.max(v ? 4 : 0, (v / max) * 100).toFixed(1)}%`;   // of the column's height, which CSS sets per screen
    const extra = extraDe(x);   // the usual walk-ins of that weekday, drawn open on top of what is booked
    const segs = [['hecha', q.hecha], ['conf', q.conf], ['res', q.res], ['esperado', extra]].filter(([, v]) => v > 0).map(([k, v]) => `<i class="${k}" style="height:${alto(v)}"></i>`).join('');
    return `<button type="button" data-dia="${x.fecha}" class="${x.hoy ? 'es-hoy ' : ''}${x.abierto ? '' : 'cerrado'}" aria-label="${esc(`${fLargo(x.fecha)}: ${x.abierto ? `${cuantos(n, 'persona', 'personas')}${q.res ? `, ${q.res} sin confirmar` : ''}` : 'sin servicio'}`)}">
      <span class="col${n || extra ? '' : ' cero'}">${segs}</span><span class="n">${x.abierto ? num(n) : '–'}${extra ? `<small>≈${num(n + extra)}</small>` : ''}</span><span class="d">${DIA_C[p.w]} ${p.d}</span></button>`; }).join('');
  const t = d.totales, conf = partes.reduce((a, p) => a + p.conf, 0), res = partes.reduce((a, p) => a + p.res, 0), hecha = partes.reduce((a, p) => a + p.hecha, 0);
  const extra = [t.canceladas ? cuantos(t.canceladas, 'cancelada', 'canceladas') : '', t.noLlegaron ? cuantos(t.noLlegaron, 'no llegó', 'no llegaron') : '', t.prepagos ? `${cuantos(t.prepagos, 'prepago', 'prepagos')} sin reservación` : '', (() => { const w = d.dias.reduce((a, x) => a + (x.sinReservar?.personas || 0), 0); return w ? `${num(w)} personas llegaron sin reservar` : ''; })()].filter(Boolean);
  let izq = '';
  const diaHoy = actual ? d.dias.find((x) => x.hoy) : null;
  if (diaHoy && (diaHoy.abierto || diaHoy.reservas.length)) izq += bloqueHoy(diaHoy);
  izq += bloquePendientes(d);
  if (S.yo?.gerencia) izq += bloqueContacto(d);
  if (d.fresco.errorHuespedes) izq += `<div class="aviso mal">${IC.alerta}<p>Los nombres de los huéspedes no se están actualizando. Se reintenta solo.${detalleErr(d.fresco.errorHuespedes, 'huéspedes')}</p></div>`;
  // Phones: today, to-dos, the week, then the days. Wide screens: the week across the top, the days on the left and
  // today and the to-dos in a rail on the right (CSS places them).
  const semana = `<section class="bloque semana" aria-label="La semana"><div class="tot"><span class="grupo"><b>${num(t.personas)}</b><span>personas</span></span><span class="grupo"><b>${num(t.reservas)}</b><span>reservaciones</span></span></div>
    <div class="tira">${tira}</div>
    <div class="clave">${hecha ? '<span><i class="hecha"></i>Atendidas</span>' : ''}${conf ? '<span><i></i>Confirmadas</span>' : ''}${res ? '<span><i class="res"></i>Sin confirmar</span>' : ''}${d.dias.some(extraDe) ? '<span><i class="esperado"></i>Sin reservar, lo usual</span>' : ''}${extra.length ? `<span>${mayus(extra.join(', '))}</span>` : ''}</div></section>`;
  $('#nueva-paso').hidden = false; $('#nueva-paso').dataset.nueva = actual ? d.hoy : d.desde;
  let h = `<div class="col-izq">${izq}</div>${semana}`;
  let cerrados = [];
  const soltar = () => { if (cerrados.length) { h += `<p class="cerrados">${mayus(cerrados.map((f) => `${DIAS[pf(f).w]} ${pf(f).d}`).join(' y '))}: sin servicio.</p>`; cerrados = []; } };
  for (const x of d.dias) { if (x.abierto) { soltar(); h += bloqueDia(x); } else cerrados.push(x.fecha); }
  soltar();
  h += `<div class="pie"><p>Quien llega sin reservar se cuenta aparte ("sin reservar"), con lo que el equipo registra en OpenTable; llega solo cada pocos minutos.</p><p>Reservaciones de OpenTable${d.fresco.reservas ? `, actualizadas ${hace(d.fresco.reservas)}` : ''}${d.fresco.huespedes ? `; huéspedes ${hace(d.fresco.huespedes)}` : ''}${d.fresco.ventas ? `; Parrot ${hace(d.fresco.ventas)}` : ''}.</p></div>`;
  main.innerHTML = h;
}

// ---------- Ventas ----------
const CORTO = { restaurante: 'Restaurante', experiencias: 'Tours', tienda: 'Tienda', eventos: 'Eventos' };
const pct = (x) => { const a = Math.abs(x); return `${a >= 100 ? Math.round(a) : a >= 10 ? a.toFixed(0) : a.toFixed(1).replace(/\.0$/, '')}%`; };
function delta(c) {
  if (!c) return '<span class="delta igual">sin dato</span>';
  const cls = Math.abs(c.pct) < 0.5 ? 'igual' : c.pct > 0 ? 'sube' : 'baja';
  return `<span class="delta ${cls}">${cls === 'sube' ? IC.sube : cls === 'baja' ? IC.baja : ''}${cls === 'igual' ? 'igual' : pct(c.pct)}<span class="sr">${cls === 'sube' ? ' más' : cls === 'baja' ? ' menos' : ''}</span></span>`;
}
const tabla = (cab, filas) => `<details class="tabla"><summary>Ver como tabla</summary><table><thead><tr>${cab.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${filas.map((f) => `<tr>${f.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></details>`;
const figura = (titulo, sub, cuerpo, { lado = '', ancho = false } = {}) => `<figure class="bloque fig${ancho ? ' ancho' : ''}"><header>${lado ? `<div class="con-lado"><h2>${titulo}</h2>${lado}</div>` : `<h2>${titulo}</h2>`}${sub ? `<p>${sub}</p>` : ''}</header>${cuerpo}</figure>`;

function pintarVentas(v) {
  $('#nueva-paso').hidden = true;
  const P = v.periodo, hoy = v.hoy, actual = hoy >= v.desde && hoy <= v.hasta, w = pf(v.desde).w;
  const titulo = P === 'dia' ? mayus(fCorto(v.desde)) : P === 'semana' ? rangoTxt(v.desde, v.hasta) : P === 'anio' ? String(pf(v.desde).y) : `${mayus(MESES[pf(v.desde).m - 1])} ${pf(v.desde).y}`;
  const sub = P === 'dia' ? (v.desde === hoy ? 'Hoy' : v.desde === sumar(hoy, -1) ? 'Ayer' : '') : actual ? ({ semana: 'Esta semana', mes: 'Este mes', anio: 'Este año' }[P]) : '';
  paso(titulo, sub, { atras: ruta('v', v.anterior, P), adelante: v.siguiente <= hoy ? ruta('v', v.siguiente, P) : '', actual });
  const t = v.total, contraAntes = P === 'dia' ? `frente al ${DIAS[w]} anterior` : P === 'semana' ? 'frente a la semana anterior' : 'frente a los mismos días, 4 semanas antes';
  const contraAnio = `${P === 'dia' ? `frente al mismo ${DIAS[w]} hace un año` : P === 'semana' ? 'frente a la misma semana hace un año' : P === 'anio' ? 'frente a los mismos días del año pasado' : 'frente a los mismos días hace un año'}${t.eventos > 0 ? ', sin eventos privados' : ''}`;
  const seg = `<div class="seg3" role="group" aria-label="Periodo">${[['dia', 'Día'], ['semana', 'Semana'], ['mes', 'Mes'], ['anio', 'Año']].map(([k, n]) => `<button type="button" data-periodo="${k}" aria-pressed="${P === k}">${n}</button>`).join('')}</div>`;

  let h = `<section class="bloque ancho"><div class="lema"><div class="arr"><span class="que">Venta neta</span>${seg}</div>`;
  if (t.neto === null) h += `<div class="cifra sd">sin dato</div><p class="iva">${v.desde > hoy ? 'Este periodo todavía no empieza.' : 'No hay registro de ventas para estas fechas.'}</p></div></section>`;
  else if (!t.neto && !t.cuentas) {
    // Nothing sold yet (a closed Monday, the first days of a week): one line instead of a page of zeros and "-100%".
    h += `<div class="cifra">$0</div><p class="iva">${v.enCurso ? `Todavía sin ventas ${{ dia: 'este día', semana: 'esta semana', mes: 'este mes', anio: 'este año' }[P]}. Va hasta hoy, ${fCorto(v.corte)}.` : 'Sin ventas en estas fechas.'}${v.vs.anterior ? ` ${mayus(contraAntes)}: ${pesos(v.vs.anterior.antes)}.` : ''}</p></div></section>`;
  } else {
    h += `<div class="cifra">${pesos(t.neto)}</div><p class="iva">Sin IVA. Con IVA: ${pesos(t.conIva)}.${v.enCurso ? ` Va hasta hoy, ${fCorto(v.corte)}; se compara con los mismos días.` : ''}</p>
      ${v.abiertas ? `<p class="abiertas">Con ${cuantos(v.abiertas.cuentas, 'orden abierta', 'órdenes abiertas')}: <b>${pesos(t.neto + v.abiertas.neto)}</b></p>` : ''}
      <div class="cambios">${P === 'anio' || !v.vs.anterior ? '' : `<div class="cambio">${delta(v.vs.anterior)}<span class="contra">${contraAntes} (${pesos(v.vs.anterior.antes)})</span></div>`}
      ${v.vs.anio ? `<div class="cambio">${delta(v.vs.anio)}<span class="contra">${contraAnio} (${pesos(v.vs.anio.antes)})</span></div>` : ''}</div></div>
      <div class="kpis">
        <div class="kpi"><div class="et">Comensales</div><div class="va${t.comensales == null ? ' sd' : ''}">${t.comensales == null ? 'sin dato' : num(t.comensales)}</div><div class="ap">${t.comensales == null ? `Se cuentan desde el ${fDiaMes(v.comensalesDesde)}` : t.sinConteo ? `Se cuentan desde el ${fDiaMes(v.comensalesDesde)}` : v.vs.comensales ? `${delta(v.vs.comensales)} ${P === 'dia' ? `vs. ${DIAS[w]} anterior` : P === 'semana' ? 'vs. semana anterior' : 'vs. 4 semanas antes'}` : 'En mesas del restaurante'}</div></div>
        <div class="kpi"><div class="et">Ticket por comensal</div><div class="va${t.ticketComensal == null ? ' sd' : ''}">${t.ticketComensal == null ? 'sin dato' : pesos(t.ticketComensal)}</div><div class="ap">En mesas, sin IVA</div></div>
        <div class="kpi"><div class="et">Cuentas</div><div class="va">${num(t.cuentas)}</div><div class="ap">${t.ticketCuenta != null ? `${pesos(t.ticketCuenta)} por cuenta` : ''}${t.sinCobro ? `. ${cuantos(t.sinCobro, 'cuenta', 'cuentas')} en $0` : ''}</div></div>
        <div class="kpi"><div class="et">Propinas</div><div class="va${t.propinas == null ? ' sd' : ''}">${t.propinas == null ? 'sin dato' : pesos(t.propinas)}</div><div class="ap">${t.propinas == null ? 'El sistema anterior no las detalla aquí' : 'Aparte de la venta'}</div></div>
      </div></section>`;

    // A year: sales by month against the same month a year earlier, and last year's total.
    if (P === 'anio') {
      const pct = (a, b) => (a != null && b > 0 ? `${a >= b ? '+' : '−'}${Math.abs(Math.round(((a - b) / b) * 100))}%` : SD);
      const filas = v.meses.filter((x) => !x.futuro).map((x) => [mayus(MESES[Number(x.mes.slice(5)) - 1]) + (x.parcial ? ' (en curso)' : ''), x.neto == null ? SD : pesos(x.neto), x.cuentas == null ? SD : num(x.cuentas), x.comensales == null ? SD : num(x.comensales), x.anio == null ? SD : pesos(x.anio), x.parcial ? SD : pct(x.neto, x.anio)]);
      const ap = v.anioPrevio;
      h += figura('Venta por mes', `La raya es el mismo mes del año pasado${t.eventos > 0 ? ', sin eventos privados' : ''}. Toca un mes para abrirlo.`, `<div class="lienzo" data-g="meses"></div>
        <div class="leyenda"><span><i></i>Venta neta</span><span><i class="raya"></i>Mismo mes, año pasado</span></div>
        ${ap ? `<p class="nota">${ap.anio} completo: <b>${pesos(ap.neto)}</b>${ap.completo ? '' : ` (registrado desde el ${fDiaMes(ap.desde)})`}.</p>` : ''}
        ${tabla(['Mes', 'Venta neta', 'Cuentas', 'Comen&shy;sales', 'Año pasado', 'Cambio'], filas)}`, { ancho: true });
    }
    // Sales by day (week and month), with the same weekday a year earlier as a mark on each column.
    if (P === 'semana' || P === 'mes') {
      const filas = v.serie.filter((x) => !x.futuro).map((x) => [`${mayus(DIA_C[pf(x.fecha).w])} ${pf(x.fecha).d}`, x.neto == null ? SD : pesos(x.neto), x.cuentas == null ? SD : num(x.cuentas), x.comensales == null ? SD : num(x.comensales), x.anio == null ? SD : pesos(x.anio)]);
      h += figura('Venta por día', 'La raya es el mismo día de la semana, un año antes.', `<div class="lienzo" data-g="dias"></div>
        <div class="leyenda"><span><i></i>Venta neta</span><span><i class="raya"></i>Un año antes${t.eventos > 0 ? ', sin eventos' : ''}</span></div>${tabla(['Día', 'Venta neta', 'Cuentas', 'Comen&shy;sales', 'Un año antes'], filas)}`, { ancho: true });
    }
    if (v.conParrot) {
      // The half-width cards go in two independent stacks on a wide screen (no gaps under a short card); on narrower
      // screens the stacks dissolve and `order` keeps the reading order.
      const medias = [figura('Venta por hora', P === 'mes' || P === 'anio' ? 'Promedio por día de la semana, por hora de apertura de la cuenta.' : 'Por hora de apertura de la cuenta.', `<div class="lienzo" data-g="horas"></div>`),
        figuraCanales(v), figuraRed(v), figuraLineas(v), figuraProductos(v), figuraVip(v)].filter(Boolean).map((f, i) => f.replace('<figure ', `<figure style="order:${i}" `));
      h += `<div class="duo"><div class="duo-c">${medias.filter((_, i) => i % 2 === 0).join('')}</div><div class="duo-c">${medias.filter((_, i) => i % 2 === 1).join('')}</div></div>`;
    } else h += `<div class="aviso">${IC.info}<p>Antes del ${v.parrotDesde ? fDiaMes(v.parrotDesde) + ' ' + pf(v.parrotDesde).y : 'inicio de Parrot'} solo hay totales por día del sistema anterior: horas y productos quedan sin dato.</p></div>`;
  }
  if (t.neto === null) h += '';
  const hayTend = v.tendencia.some((x) => x.neto != null);
  if (hayTend) h += figura('Doce semanas', 'Venta neta por semana (lunes a domingo). Gris: un año antes.', `<div class="lienzo" data-g="tendencia"></div>
    <div class="leyenda"><span><i class="linea"></i>Venta neta</span><span><i class="raya" style="border-top-width:1.5px"></i>Un año antes, sin eventos</span></div>
    ${tabla(['Semana del', 'Venta neta', 'Comen&shy;sales', 'Un año antes'], v.tendencia.map((x) => [fDiaMes(x.semana) + (x.parcial ? ' (en curso)' : ''), x.neto == null ? SD : pesos(x.neto), x.comensales == null ? SD : num(x.comensales), x.anio == null ? SD : pesos(x.anio)]))}`, { ancho: true });
  if (v.conParrot) {
    const r = Object.fromEntries(v.reservas.map((x) => [x.estado, x])), at = r.completed, partes = [at ? `<b>${cuantos(at.reservas, 'atendida', 'atendidas')}</b> con ${cuantos(at.personas, 'persona', 'personas')}` : '', r.no_show ? cuantos(r.no_show.reservas, 'no llegó', 'no llegaron') : '', r.cancelled ? cuantos(r.cancelled.reservas, 'cancelada', 'canceladas') : '',
      (r.created || r.confirmed) ? `${num((r.created?.reservas || 0) + (r.confirmed?.reservas || 0))} sin cerrar` : ''].filter(Boolean);
    h += figura('Reservaciones de estas fechas', '',
      `<p class="frase">${partes.length ? `${partes.join(', ')}.` : 'Sin reservaciones en estas fechas.'}</p>${conReserva(at, t, v.sinReserva)}<a class="mas" href="${ruta('r', v.desde)}">Ver el manifiesto de ${P === 'dia' ? 'esa semana' : 'esas fechas'}</a>`, { ancho: true });
  }
  h += `<div class="pie"><p>Venta neta: cuentas cerradas en Parrot, sin IVA y después de descuentos; los mismos números que Growth Terminal. Comensales: personas en cuentas “Comer aquí”, desde el ${fDiaMes(v.comensalesDesde)}. Las visitas prepagadas en línea se registran en Parrot al llegar, así que no se suman aparte.</p>
    <p>${v.fresco ? `Parrot actualizado ${hace(v.fresco)}.` : ''}${v.parrotDesde ? ` Parrot desde el ${fDiaMes(v.parrotDesde)} ${pf(v.parrotDesde).y}; antes, totales diarios del sistema anterior.` : ''}</p></div>`;
  main.innerHTML = h;
}

// Who came with a reservation and who walked in. With Guest Center's walk-ins for these dates the split is OpenTable's
// own count; without them it is an estimate against the guests Parrot counted at tables.
function conReserva(at, t, w) {
  const real = w && w.personas > 0 && at?.personas;
  const con = real ? at.personas : Math.min(at?.personas || 0, t.comensales || 0), base = real ? at.personas + w.personas : t.comensales;
  if (!con || !(base > 0)) return '';
  const sin = Math.max(0, base - con), p = (con / base) * 100;
  return `<div class="mezcla"><div class="partes" role="img" aria-label="${esc(`Con reservación ${pct(p)}, sin reservación ${pct(100 - p)}`)}"><i class="c1" style="flex:${con} 1 0"></i>${sin ? `<i style="flex:${sin} 1 0;background:var(--rule-2)"></i>` : ''}</div>
    <div class="leyenda"><span><i></i><b>${pct(p)}</b>&nbsp;llegó con reservación (${num(con)})</span><span><i style="background:var(--rule-2)"></i><b>${pct(100 - p)}</b>&nbsp;sin reservación (${num(sin)})</span></div>
    <p class="nota">${real ? `Personas atendidas según OpenTable (${cuantos(w.visitas, 'mesa', 'mesas')} sin reservación).` : `De ${cuantos(t.comensales, 'comensal', 'comensales')} en mesas. <span class="est">estimación</span>`}</p></div>`;
}

function figuraLineas(v) {
  const total = v.lineas.reduce((a, l) => a + l.neto, 0);
  if (!total) return figura('Por línea de negocio', '', `<p class="nota">${SD}</p>`);
  const barra = `<div class="partes" role="img" aria-label="${esc(v.lineas.filter((l) => l.neto > 0).map((l) => `${l.nombre} ${pct((l.neto / total) * 100)}`).join(', '))}">${v.lineas.map((l, i) => (l.neto > 0 ? `<i class="c${i + 1}" style="flex:${l.neto} 1 0"></i>` : '')).join('')}</div>`;
  const lista = `<ul class="lineas">${v.lineas.map((l, i) => { const ab = S.lineas.has(l.id);
    return `<li><button class="lin" type="button" data-linea="${l.id}" aria-expanded="${ab}" ${l.categorias.length ? '' : 'disabled'}><span class="cuadro c${i + 1}"></span><span>${esc(l.nombre)}</span><span class="monto">${l.neto ? pesos(l.neto) : '$0'}</span><span class="pct">${pct((l.neto / total) * 100)}</span></button>
      ${ab ? `<ul class="cats">${l.categorias.map((c) => `<li><span>${esc(c.nombre)}</span><b>${pesos(c.neto)}</b></li>`).join('')}</ul>` : ''}</li>`; }).join('')}</ul>`;
  return figura('Por línea de negocio', 'Por categoría de Parrot, sin IVA, antes de descuentos. Toca una línea para abrirla.', barra + lista);
}

function figuraProductos(v) {
  const lineas = v.lineas.filter((l) => l.neto > 0);
  const lista = v.productos.filter((p) => S.filtro === 'todo' || p.linea === S.filtro).sort((a, b) => (S.orden === 'cantidad' ? b.cantidad - a.cantidad || b.neto - a.neto : b.neto - a.neto));
  const cuantosVer = S.mas ? 25 : 8, visibles = lista.slice(0, cuantosVer), max = Math.max(1, ...visibles.map((p) => (S.orden === 'cantidad' ? p.cantidad : p.neto)));
  const chips = `<div class="chips" role="group" aria-label="Línea">${[['todo', 'Todo'], ...lineas.map((l) => [l.id, CORTO[l.id] || l.nombre])].map(([k, n]) => `<button type="button" data-filtro="${k}" aria-pressed="${S.filtro === k}">${esc(n)}</button>`).join('')}</div>`;
  const orden = `<div class="seg3 chico" role="group" aria-label="Ordenar por">${[['neto', 'Venta'], ['cantidad', 'Piezas']].map(([k, n]) => `<button type="button" data-orden="${k}" aria-pressed="${S.orden === k}">${n}</button>`).join('')}</div>`;
  const filas = visibles.length ? `<ol class="rango">${visibles.map((p) => `<li><span class="nom">${esc(p.nombre)}</span><span class="val">${S.orden === 'cantidad' ? num(p.cantidad) : pesos(p.neto)}</span>
    <span class="barra"><i style="width:${Math.max(1, ((S.orden === 'cantidad' ? p.cantidad : p.neto) / max) * 100).toFixed(1)}%"></i></span><span class="ap">${S.orden === 'cantidad' ? pesos(p.neto) : cuantos(p.cantidad, 'pieza', 'piezas')}, ${esc(p.categoria)}</span></li>`).join('')}</ol>` : `<p class="nota">Nada vendido en esta línea.</p>`;
  return figura('Lo más vendido', '', `${chips}${filas}${lista.length > 8 ? `<button class="mas" type="button" data-mas>${S.mas ? 'Ver menos' : `Ver ${Math.min(25, lista.length)} de ${num(lista.length)}`}</button>` : ''}`, { lado: orden });
}

// Checks matched to OpenTable's visits by table and time (src/cuentas.js).
function figuraCanales(v) {
  if (!v.canales) return '';
  const { canales, sinVisita } = v.canales, filas = [...canales.map((c) => ({ nom: c.nombre, nota: c.nota, pp: c.porPersona, personas: c.personas, mesas: c.visitas, neto: c.neto })),
    ...(sinVisita.cuentas ? [{ nom: 'Cuentas sin registro en OpenTable', nota: 'Mesas en Parrot que el host no registró', pp: sinVisita.porPersona, personas: sinVisita.personas, mesas: sinVisita.cuentas, neto: sinVisita.neto, ojo: true }] : [])];
  if (!filas.length) return figura('Gasto por persona según cómo llegaron', '', `<p class="nota">${SD}</p>`);
  const max = Math.max(1, ...filas.map((f) => f.pp || 0));
  return figura('Gasto por persona según cómo llegaron', 'Cuentas de Parrot ligadas a su visita en OpenTable por mesa y hora; sin IVA.', `<ol class="rango">${filas.map((f) => `<li${f.ojo ? ' class="ojo"' : ''}><span class="nom">${esc(f.nom)}</span><span class="val">${f.pp != null ? pesos(f.pp) : SD}</span>
    <span class="barra"><i style="width:${f.pp ? Math.max(1, (f.pp / max) * 100).toFixed(1) : 0}%"></i></span><span class="ap">${cuantos(f.personas, 'persona', 'personas')} en ${cuantos(f.mesas, 'mesa', 'mesas')}, ${pesos(f.neto)}. ${esc(f.nota)}.</span></li>`).join('')}</ol>`);
}
function figuraRed(v) {
  const c = v.cobroRed; if (!c || !(c.red.personas || c.web.personas)) return '';
  return figura('Red de OpenTable contra su sitio', 'Personas sentadas en reservaciones en línea de estas fechas, según Guest Center.', `<div class="dos-cifras"><div><b>${num(c.red.personas)}</b><span>de la red de OpenTable, en ${cuantos(c.red.visitas, 'mesa', 'mesas')}</span><small>≈ ${pesos(c.red.costo)} a $12 por persona</small></div>
    <div><b>${num(c.web.personas)}</b><span>de su sitio web, en ${cuantos(c.web.visitas, 'mesa', 'mesas')}</span><small>Gratis</small></div></div>
    ${c.sinClasificar.personas ? `<p class="nota">${cuantos(c.sinClasificar.personas, 'persona más', 'personas más')} en línea todavía sin clasificar: eso solo lo dice una exportación de Guest Center, que ya no se importa sola.</p>` : ''}
    <p class="nota">Compáralo con la factura de OpenTable ("Comensales sentados desde la red de OpenTable").</p>`);
}
function figuraVip(v) {
  if (!v.vip || !v.vip.length) return '';
  return figura('Mejores clientes', 'Últimos 90 días, por lo gastado en sus visitas (cuentas ligadas, sin IVA). Se reconocen por teléfono o correo.', `<ol class="vip">${v.vip.map((q, i) => `<li><span class="pos">${i + 1}</span><button type="button" class="tx" data-ir-reserva="${esc(q.ultima)}">${esc(q.nombre)}<small>${cuantos(q.visitas, 'visita', 'visitas')}, la última el ${fDiaMes(q.ultima)}</small></button><b>${pesos(q.neto)}</b></li>`).join('')}</ol>`);
}


// ---------- Conversaciones: how the bots are doing, what to fix in them, who to get back to ----------
const TIPO_TXT = { no_supo: 'No supo responder', incorrecto: 'Dio un dato equivocado', verificar: 'Dato por verificar', no_dio_liga: 'No dio la liga para reservar', confuso: 'Respuesta confusa',
  repetitivo: 'Se repite o no avanza', largo: 'Respuesta demasiado larga', robotico: 'Suena a robot', idioma: 'Contestó en otro idioma', no_escalo: 'Debió pasar con el equipo' };
const RES_TXT = { reservo_liga: 'Recibió la liga para reservar', informado: 'Quedó informado', a_humano: 'Pasó con el equipo', abandono: 'Se fue sin respuesta', sin_respuesta: 'Sin respuesta', fuera_de_tema: 'Fuera de tema' };
const TEMA_TXT = { reservas: 'Reservas', horarios: 'Horarios', precios: 'Precios', vinos: 'Vinos y tienda', eventos: 'Eventos y grupos', restaurante: 'Restaurante', ubicacion: 'Ubicación', otro: 'Otro' };
const FUENTE_TXT = { 'Widget or Iframe': 'Sitio web', Instagram: 'Instagram', Messenger: 'Messenger', WhatsApp: 'WhatsApp', Phone: 'Teléfono', 'Correo bodega': 'Correo bodega' };
const fuenteTxt = (f) => FUENTE_TXT[f] || f || 'Otro';
// Email bodies arrive hard-wrapped at ~72 characters ("los socios de\nEl\nCírculo..."): join those lines back into
// paragraphs so they read like text, keeping real breaks (blank lines, short lines, lists, "Hola:").
function desenvolver(t) {
  const out = []; let largo = 0;
  for (const l of String(t || '').split('\n')) {
    if (out.length && largo >= 60 && l.trim() && !/:\s*$/.test(out[out.length - 1]) && !/^\s*([-*•>]|\d+[.)])\s/.test(l)) out[out.length - 1] += ` ${l.trim()}`;
    else out.push(l);
    largo = l.length;
  }
  return out.join('\n');
}
const nota = (p) => (p == null ? '' : `<span class="nota-c n${Math.round(p)}" aria-label="Calificación ${p} de 5">${String(p)}</span>`);
const cuandoC = (ms) => `${fDiaMes(fechaDe(ms))}, ${horaDe(ms)}`;
const QUIEN_TXT = { huesped: 'Huésped', evento: 'Evento o grupo', operador: 'Operador de tours', proveedor: 'Proveedor', prensa: 'Prensa', otro: '' };
// The kind of person, when it adds something the business-line tag does not already say ("Prensa / Prensa").
const QUIEN_AREA = { evento: 'eventos', operador: 'operador', proveedor: 'proveedor', prensa: 'prensa' };
const INBOX = { Instagram: 'https://business.facebook.com/latest/inbox/instagram_direct', Messenger: 'https://business.facebook.com/latest/inbox/messenger' };
// Buttons to answer the person where they are: WhatsApp if they left a phone, email, or the Meta inbox for Instagram/Messenger.
function botonesContacto(x, { corto = false } = {}) {
  const c = String(x.contacto || ''), b = [];
  const correo = /@/.test(c) ? c : '', dig = c.replace(/\D/g, '');
  if (!correo && dig.length >= 10) {
    const wa = dig.length === 10 ? `52${dig}` : dig;
    const hola = `Hola${x.nombre ? ` ${x.nombre.split(' ')[0]}` : ''}, te escribimos de Dos Búhos por tu mensaje${x.pregunta ? ` sobre ${x.pregunta.charAt(0).toLowerCase()}${x.pregunta.slice(1)}` : ''}. ¿Te ayudamos?`;
    b.push(`<a class="btn wa" href="https://wa.me/${wa}?text=${encodeURIComponent(hola)}" target="_blank" rel="noopener" aria-label="WhatsApp">${IC.chat}<span class="t">WhatsApp</span></a>`);
  }
  // An email that came into the winery inbox opens its own Gmail thread, so the reply stays in it (Eric, 14 Dec 2026).
  const hilo = ligaHilo(x.id);
  if (hilo) b.push(`<a class="btn" href="${esc(hilo)}" target="_blank" rel="noopener" aria-label="Abrir el correo en Gmail">${IC.correo}<span class="t">Correo</span></a>`);
  else if (correo) b.push(`<a class="btn" href="${esc(ligaCorreo(correo, 'Dos Búhos'))}"${atrCorreo()} aria-label="Correo">${IC.correo}<span class="t">Correo</span></a>`);
  if (INBOX[x.fuente]) b.push(`<a class="btn inbox" href="${INBOX[x.fuente]}" target="_blank" rel="noopener">${IC.externo}${corto ? `${x.fuente} · Diana` : `Responder en ${x.fuente} (solo Diana)`}</a>`);   // only Diana has Meta inbox access
  return b.join('');
}

// The tag on each conversation: the business line, so the team can split the list (events to Melanie, visits to reservations…).
const AREA_TXT = { enoturismo: 'Enoturismo', restaurante: 'Restaurante', eventos: 'Eventos', vino: 'Vino menudeo', mayoreo: 'Vino mayoreo', club: 'Club', operador: 'Operadores', proveedor: 'Proveedores', prensa: 'Prensa', otro: 'Otro' };
const ESTADO_TXT = { nuevo: 'Por atender', pendiente: 'Por atender', contactado: 'Contactado', propuesta: 'Propuesta enviada', ganada: 'Ganada', perdida: 'Perdida', resuelto: 'Resuelta', descartado: 'Ignorada' };
const CLASE_TXT = { venta: 'Venta', reserva: 'Reservación', servicio: 'Duda o servicio', proveedor: 'Proveedor' };
// Money per bucket (UX: the number that matters, by tag): what is in play, won and lost, and how much of what's waiting
// has gone two days without a reply. A row filters the list to that tag.
function dineroPorTema(c) {
  const m = new Map(), fila = (a) => m.get(a) || (m.set(a, { a, juego: 0, ganado: 0, perdido: 0, riesgo: 0 }), m.get(a));
  for (const x of c.seguimiento) { if (!x.valor || (eqActivo() && x.equipo !== eqActivo())) continue; const f = fila(x.area); f.juego += x.valor; if (x.sinRespuesta) f.riesgo += x.valor; }
  for (const x of c.cerradas) { if (!x.valor || (eqActivo() && x.equipo !== eqActivo())) continue; if (x.estado === 'ganada') fila(x.area).ganado += x.valor; if (x.estado === 'perdida') fila(x.area).perdido += x.valor; }
  const filas = [...m.values()].filter((f) => f.juego || f.ganado || f.perdido).sort((a, b) => b.juego - a.juego);
  if (!filas.length) return '';
  const t = filas.reduce((s, f) => ({ juego: s.juego + f.juego, ganado: s.ganado + f.ganado, perdido: s.perdido + f.perdido, riesgo: s.riesgo + f.riesgo }), { juego: 0, ganado: 0, perdido: 0, riesgo: 0 });
  return `<details class="dinero"${S.dineroAbierto ? ' open' : ''}><summary><span class="d-t"><small>En juego</small><b title="${mxn(t.juego)}">${mxnCorto(t.juego)}</b></span><span class="d-t"><small>Ganado</small><b class="verde-t" title="${mxn(t.ganado)}">${mxnCorto(t.ganado)}</b></span><span class="d-t"><small>Perdido</small><b title="${mxn(t.perdido)}">${mxnCorto(t.perdido)}</b></span>${IC.abajo}</summary>
    ${t.riesgo ? `<p class="d-riesgo">${mxn(t.riesgo)} esperan respuesta hace más de 2 días.</p>` : ''}
    <table class="d-tabla"><thead><tr><th>Tema</th><th>En juego</th><th>Ganado</th><th>Perdido</th></tr></thead><tbody>${filas.map((f) => `<tr data-fset="area" data-fval="${esc(f.a)}"><td>${esc(AREA_TXT[f.a] || f.a)}</td><td title="${mxn(f.juego)}">${mxnCorto(f.juego)}</td><td class="verde-t" title="${mxn(f.ganado)}">${f.ganado ? mxnCorto(f.ganado) : '–'}</td><td title="${mxn(f.perdido)}">${f.perdido ? mxnCorto(f.perdido) : '–'}</td></tr>`).join('')}</tbody></table>
    <p class="d-nota">Valores estimados por Claude con nuestros precios, salvo los que el equipo cambió. Toca un tema para ver sus conversaciones.</p></details>`;
}
// The light pipeline: Por atender (nobody has written back) → En contacto (contacted, proposal sent) → Cerradas.
const PIPELINE = new Set(['contactado', 'propuesta']), CERRADO_C = new Set(['ganada', 'perdida', 'resuelto', 'descartado']);
const etiqueta = (a) => (a ? `<span class="tag a-${esc(a)}">${esc(AREA_TXT[a] || a)}</span>` : '');
// How a conversation went, in words a host would use: 4–5 went well, 3 so-so, 1–2 went badly.
const como = (p) => (p == null ? '' : p >= 4 ? 'bien' : p >= 3 ? 'regular' : 'mal');
const COMO_TXT = { bien: 'Resolvió', regular: 'A medias', mal: 'No resolvió' };
const fueC = (x) => (x.calificada === false || x.puntaje == null ? '<span class="fue pend">Sin calificar</span>' : x.fueraDeTema ? '<span class="fue fuera">Saludo o spam</span>' : `<span class="fue ${como(x.puntaje)}">${COMO_TXT[como(x.puntaje)]}</span>`);

// Two pages inside Conversaciones: the follow-up inbox and Tito's detailed report card.
const subnav = (c) => `<nav class="subnav" aria-label="Conversaciones"><a href="${ligaVista(true).replace(/^#c\/\d+/, `#c/${c.dias}`)}" ${S.sub ? '' : 'aria-current="page"'}>Seguimiento</a><a href="#c/${c.dias}/tito" ${S.sub === 'tito' ? 'aria-current="page"' : ''}>Salud de Tito</a></nav>`;
function pintarConversaciones(c) {
  $('#paso').hidden = true; $('#nueva-paso').hidden = true;
  main.dataset.sub = S.sub || 'bandeja';
  if (S.sub === 'tito') return pintarSaludTito(c);
  if (S.sub !== 'eq') return MV.pintar(c, main, S.sub);
  // A team's page (or every team's): back to Equipos, the team and its people, then its pipeline.
  const e = c.estado;
  const aviso = e.error ? avisoC('conv-error', `${IC.alerta}<p><b>No se pudieron leer las conversaciones nuevas.</b> Se reintenta solo cada hora; lo de abajo es lo último que se leyó.</p>`, 'r2-aviso') : '';
  let h = `<div class="m2">${MV.cabeceraEquipo(c, S.cequipo)}${aviso}`;
  if (eqActivo() && S.cpersona && S.cpersona !== 'nadie' && !(c.equipos?.[eqActivo()]?.gente || []).includes(S.cpersona)) S.cpersona = '';

  // Status tabs, then one Filtrar button (channel, tag, priority in a sheet) and the active filters as removable chips.
  const fil = S.cfiltro, q = cola(c), { tabs, filas, bin, cierres } = q;
  S.nCompartir = fil !== 'cerradas' ? filas.length : 0;   // the "Compartir" sheet offers the link to exactly this list
  const activos = filtrosActivos();
  const vacio = activos.length ? 'Nada con estos filtros.' : { abiertas: 'Nadie por atender. Todo lo que Tito no resolvió ya tiene a alguien encima.', contactados: 'Nadie en contacto sin propuesta.', propuesta: 'Ninguna propuesta esperando respuesta.', cerradas: 'Todavía no se ha cerrado ninguna en este periodo.', ignoradas: 'La papelera está vacía.' }[fil];
  // Whose list: the people are the departments (Luis = eventos, Carlos and José Luis = vino). Remembered on this device.
  const deEq = eqActivo() ? (c.equipos?.[eqActivo()]?.gente || []) : Object.keys(EQUIPO);
  const lista = `<label class="lista-de"><span>Lista de</span><select data-lista><option value="">${eqActivo() ? 'Todo el equipo' : 'Todos'}</option>${deEq.map((k) => `<option value="${k}"${S.cpersona === k ? ' selected' : ''}>${esc(EQUIPO[k] || k)}</option>`).join('')}<option value="nadie"${S.cpersona === 'nadie' ? ' selected' : ''}>Sin asignar</option></select></label>`;
  h += `<section class="bloque fig ancho cola">${lista}<div class="tabs-s" role="tablist">${tabs.map(([k, t, n]) => `<button type="button" role="tab" data-cfiltro="${k}" aria-selected="${fil === k}" aria-label="${t}"><span class="t-largo">${t}</span><span class="t-corto" aria-hidden="true">${{ abiertas: 'Atender', contactados: 'Contacto', propuesta: 'Propuesta', cerradas: 'Cerradas' }[k] || t}</span><span class="cuenta-c${k === 'abiertas' && n ? ' rojo' : ''}">${num(n || 0)}</span></button>`).join('')}</div>
    ${dineroPorTema(c)}
    <div class="m2-orden m2-orden3" role="group" aria-label="Ordenar">${[['urgentes', 'Urgentes'], ['recientes', 'Recientes'], ['valor', 'Valor']].map(([k, t]) => `<button type="button" data-orden-eq="${k}" aria-pressed="${(S.cOrdenEq || 'urgentes') === k}">${t}</button>`).join('')}</div>
    <div class="cola-ctl"><button class="btn filtrar-b${activos.length ? ' activo' : ''}" type="button" data-filtrar>${IC.filtro}Filtrar${activos.length ? ` <b>${activos.length}</b>` : ''}</button>
      <button class="btn agregar-b" type="button" data-agregar>${IC.mas || '+'}Agregar</button>
      ${c.seguimiento.length ? `<button class="btn compartir-b" type="button" data-envio>${IC.chat}Compartir</button>` : ''}</div>
    ${activos.length ? `<div class="f-activos">${activos.map(([k, t]) => `<button type="button" class="chip f-chip" data-fquitar="${k}" aria-label="Quitar filtro ${esc(t)}">${esc(t)}${IC.equis}</button>`).join('')}<button type="button" class="enlace" data-fquitar="todo">Quitar filtros</button></div>` : ''}
    ${cierres.length ? `<div class="chips cierres" role="group" aria-label="Cómo se cerró">${cierres.map(([k, t, n]) => `<button type="button" class="chip" data-ccierre="${k}" aria-pressed="${(S.ccierre || '') === k}">${t} <b>${num(n)}</b></button>`).join('')}</div>` : ''}
    ${fil === 'ignoradas' ? '<p class="nota">Papelera: lo marcado como ignorar (spam, proveedores, no aplica). Si algo no debía estar aquí, cámbiale el estado.</p>' : ''}
    ${filas.length ? `<ul class="seguir">${filas.map(tarjetaSeg).join('')}</ul>` : `<p class="nota vacio-s">${vacio}</p>`}
    ${fil === 'ignoradas' ? '<p class="papelera"><button type="button" class="enlace" data-cfiltro="abiertas">Volver a Por atender</button></p>' : bin ? `<p class="papelera"><button type="button" class="enlace" data-cfiltro="ignoradas">${IC.equis}Papelera (${num(bin)})</button></p>` : ''}</section>`;

  h += '</div>';
  main.innerHTML = h;
}

// ---------- The follow-up queue: status tab, then filters (channel, tag, priority) ----------
const PRIO_TXT = { alta: 'Urgente', media: 'Normal', baja: 'Baja' };
const CANAL_TXT = { chat: 'Chats', correo: 'Correo', manual: 'Agregadas a mano' };
const eqActivo = () => (S.vista === 'c' && S.sub === 'eq' && S.cequipo && S.cequipo !== 'todos' ? S.cequipo : '');
const pasa = (x, { canal = S.ccanal, area = S.carea, prio = S.cprio, tipo = S.ctipo, persona = S.cpersona } = {}) => (!eqActivo() || x.equipo === eqActivo()) && (!canal || x.canal === canal) && (!area || x.area === area) && (!prio || x.prioridad === prio) && (!tipo || x.tipo === tipo) && (!persona || (persona === 'nadie' ? !x.asignado : x.asignado === persona));
function cola(c) {
  const fil = S.cfiltro;
  // Tabs follow the pipeline; Cerradas splits into won / lost / resolved; ignored ones go to a bin below the list.
  const tab = (k) => (k === 'cerradas' ? c.cerradas.filter((x) => x.estado !== 'descartado') : k === 'ignoradas' ? c.cerradas.filter((x) => x.estado === 'descartado')
    : c.seguimiento.filter((x) => (k === 'contactados' ? x.estado === 'contactado' : k === 'propuesta' ? x.estado === 'propuesta' : !PIPELINE.has(x.estado))));
  const tabs = [['abiertas', 'Por atender'], ['contactados', 'En contacto'], ['propuesta', 'Propuesta'], ['cerradas', 'Cerradas']].map(([k, t]) => [k, t, tab(k).filter((x) => pasa(x)).length]);
  const bin = tab('ignoradas').filter((x) => pasa(x)).length;
  // Waiting longest without anyone on it goes first: that is what falls through the cracks.
  // Sortable (Eric, 6 Dec 2026): Urgentes (waiting without a reply first, the longest waiting on top), Recientes, Valor.
  const orden = S.cOrdenEq || 'urgentes';
  const enTab = tab(fil).slice().sort((a, b) => (orden === 'recientes' ? (b.actualizada || b.fecha) - (a.actualizada || a.fecha)
    : orden === 'valor' ? (b.valor || 0) - (a.valor || 0)
    : (b.sinRespuesta > 0) - (a.sinRespuesta > 0) || (b.sinRespuesta || 0) - (a.sinRespuesta || 0) || (a.fecha || 0) - (b.fecha || 0)));
  const cierres = fil === 'cerradas' ? [['', 'Todas'], ['ganada', 'Ganadas'], ['perdida', 'Perdidas'], ['resuelto', 'Resueltas']].map(([k, t]) => [k, t, enTab.filter((x) => pasa(x) && (!k || x.estado === k)).length]) : [];
  return { tabs, enTab, bin, cierres, filas: enTab.filter((x) => pasa(x) && (fil !== 'cerradas' || !S.ccierre || x.estado === S.ccierre)) };
}
const filtrosActivos = () => [S.ctipo && ['tipo', CLASE_TXT[S.ctipo]], S.ccanal && ['canal', CANAL_TXT[S.ccanal]], S.carea && ['area', AREA_TXT[S.carea] || S.carea], S.cprio && ['prio', `${PRIO_TXT[S.cprio]}s`]].filter(Boolean);
function ponerFiltro(k, v) {
  if (k === 'canal') S.ccanal = v; else if (k === 'area') S.carea = v; else if (k === 'prio') S.cprio = v; else if (k === 'tipo') S.ctipo = v; else if (k === 'persona') S.cpersona = v;
  else if (k === 'todo') { S.ccanal = ''; S.carea = ''; S.cprio = ''; S.ctipo = ''; S.cpersona = ''; }
  history.replaceState(null, '', ligaVista(true)); repintarConv();
  if (hoja.open && hoja.dataset.tipo === 'filtros') abrirFiltros();
}
// The filter sheet: three groups of chips with counts for the tab on screen; each tap filters at once behind it.
function abrirFiltros() {
  const { enTab } = cola(S.datos);
  const grupo = (titulo, k, actual, opciones) => `<fieldset class="f-grupo"><legend>${titulo}</legend><div class="chips">${opciones.map(([v, t]) => {
    const n = enTab.filter((x) => pasa(x, { [k]: v })).length;
    return `<button type="button" class="chip${k === 'area' && v ? ` a-${esc(v)}` : ''}" data-fset="${k}" data-fval="${esc(v)}" aria-pressed="${actual === v}"${n || actual === v || !v ? '' : ' disabled'}>${esc(t)} <b>${num(n)}</b></button>`; }).join('')}</div></fieldset>`;
  const areas = [...new Set(enTab.map((x) => x.area))].sort((a, b) => enTab.filter((x) => x.area === b).length - enTab.filter((x) => x.area === a).length);
  const total = cola(S.datos).filas.length;
  hoja.dataset.tipo = 'filtros';
  hoja.innerHTML = `<div class="asa" aria-hidden="true"></div><button class="ico cierra" type="button" data-cerrar aria-label="Cerrar">${IC.equis}</button>
    <div class="cuerpo"><h2 class="nombre" id="hoja-nombre">Filtrar</h2>
      ${grupo('Tipo', 'tipo', S.ctipo, [['', 'Todos'], ...Object.entries(CLASE_TXT)])}
      ${grupo('Canal', 'canal', S.ccanal, [['', 'Todos'], ['chat', 'Chats'], ['correo', 'Correo'], ['manual', 'Agregadas a mano']])}
      ${grupo('Tema', 'area', S.carea, [['', 'Todos'], ...areas.map((a) => [a, AREA_TXT[a] || a])])}
      ${grupo('Prioridad', 'prio', S.cprio, [['', 'Todas'], ['alta', 'Urgente'], ['media', 'Normal'], ['baja', 'Baja']])}
      <div class="f-pie">${filtrosActivos().length ? '<button class="btn tenue" type="button" data-fquitar="todo">Quitar filtros</button>' : ''}<button class="btn pri" type="button" data-cerrar>Ver ${cuantos(total, 'conversación', 'conversaciones')}</button></div></div>`;
  if (!hoja.open) { hoja.showModal(); history.pushState({ hoja: true }, ''); }
}
// The stages each type can go through (same list as src/conversaciones.js ETAPAS): a sale has a proposal, a reservation
// books or not, a question gets answered, a vendor gets passed on or ignored.
const POR_ATENDER_E = ['Por atender', [['pendiente', 'Por atender']]];
const ETAPAS = {
  venta: [POR_ATENDER_E, ['En contacto', [['contactado', 'Contactado'], ['propuesta', 'Propuesta enviada']]], ['Cerrada', [['ganada', 'Ganada: compró, reservó o pagó'], ['perdida', 'Perdida: no se cerró'], ['resuelto', 'Resuelta: solo era una consulta']]], ['Otra cosa', [['descartado', 'Ignorar: spam, nos quieren vender, no aplica'], ['pasar', 'Pasar a otra persona: no le toca a quien la tiene']]]],
  reserva: [POR_ATENDER_E, ['En contacto', [['contactado', 'Contactado']]], ['Cerrada', [['ganada', 'Ganada: reservó'], ['perdida', 'Perdida: no reservó'], ['resuelto', 'Resuelta: solo era una consulta']]], ['Otra cosa', [['descartado', 'Ignorar: spam o no aplica'], ['pasar', 'Pasar a otra persona: no le toca a quien la tiene']]]],
  servicio: [POR_ATENDER_E, ['En contacto', [['contactado', 'En seguimiento']]], ['Cerrada', [['resuelto', 'Resuelta: info enviada o problema resuelto']]], ['Otra cosa', [['descartado', 'Ignorar: spam o no aplica'], ['pasar', 'Pasar a otra persona: no le toca a quien la tiene']]]],
  proveedor: [POR_ATENDER_E, ['Cerrada', [['resuelto', 'Resuelta: pasado a quien corresponde']]], ['Otra cosa', [['descartado', 'Ignorar: spam o no aplica'], ['pasar', 'Pasar a otra persona: no le toca a quien la tiene']]]],
};
const etapaTxt = (estado, tipo) => ((ETAPAS[tipo] || ETAPAS.venta).flatMap(([, xs]) => xs).find(([v]) => v === (estado || 'pendiente'))?.[1] || ESTADO_TXT[estado] || '').split(':')[0];
const opcionesEtapa = (tipo, actual) => { const g = ETAPAS[tipo] || ETAPAS.venta, hay = g.some(([, xs]) => xs.some(([v]) => v === actual));
  return [...g, ...(hay ? [] : [['Actual', [[actual, ESTADO_TXT[actual] || actual]]]])].map(([n, xs]) => `<optgroup label="${n}">${xs.map(([v, t]) => `<option value="${v}"${v === actual ? ' selected' : ''}>${t}</option>`).join('')}</optgroup>`).join(''); };
const GRUPOS_ESTADO = ETAPAS.venta;
// The people working the follow-up (keys match EQUIPO in src/conversaciones.js).
const EQUIPO = { luis: 'Luis Quezada', melanie: 'Melanie Harris', eric: 'Eric Maycotte', michael: 'Michael Dunlop', diana: 'Diana González', carlos: 'Carlos Tapia', joseluis: 'José Luis Zamora' };
const etapaDe = (x) => (!x.estado || x.estado === 'nuevo' ? 'pendiente' : x.estado);
// The last thing that happened, in the team's words: stage, who, when, and their note.
const ultimo = (x) => (x.estadoEn && (x.atiende || x.nota) && x.estado !== 'nuevo' ? `<p class="s-ult"><b>${esc(etapaTxt(x.estado, x.tipo))}</b>${x.atiende ? ` · ${esc(x.atiende)}` : ''}, ${hace(x.estadoEn)}${x.nota ? `<span>“${esc(x.nota)}”</span>` : ''}</p>` : '');
// One update form, the same on the card and in the conversation: stage, priority, and a few words on what happened
// (required when the stage changes), saved with one button.
const formUpd = (x) => `<form class="s-upd" data-upd="${esc(x.id)}" data-antes="${etapaDe(x)}" data-prio-antes="${esc(x.prioridad || 'media')}" data-tipo-antes="${esc(x.tipo || 'servicio')}" data-asignado-antes="${esc(x.asignado || '')}" novalidate>
    <div class="s-ctl"><label><span>Tipo</span><select name="tipo" data-etapas>${Object.entries(CLASE_TXT).map(([v, t]) => `<option value="${v}"${v === (x.tipo || 'servicio') ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label><span>Asignado a</span><select name="asignado"><option value="">Sin asignar</option>${Object.entries(EQUIPO).map(([v, t]) => `<option value="${v}"${v === (x.asignado || '') ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <label class="todo"><span>Estado</span><select name="estado">${opcionesEtapa(x.tipo || 'servicio', etapaDe(x))}</select></label>
      <label><span>Prioridad</span><select name="prioridad">${Object.entries(PRIO_TXT).map(([v, t]) => `<option value="${v}"${v === (x.prioridad || 'media') ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label><span>Valor (pesos)</span><input name="valor" inputmode="numeric" value="${x.valor ?? ''}" data-valor-antes="${x.valor ?? ''}" placeholder="Claude lo estima solo"></label></div>
    <label class="s-nota"><span class="vh">Qué pasó</span><textarea name="nota" rows="2" maxlength="500" placeholder="¿Qué pasó? Ej.: Le mandé la cotización, contesta el lunes"></textarea></label>
    <div class="s-guardar"><small class="s-err" role="alert"></small><button class="btn pri" type="submit">Guardar</button></div></form>`;
// Add a client by hand (a WhatsApp, a call, someone at the bar): same pipeline, same rules.
function abrirAgregar() {
  hoja.dataset.tipo = 'agregar';
  hoja.innerHTML = `<div class="asa" aria-hidden="true"></div><button class="ico cierra" type="button" data-cerrar aria-label="Cerrar">${IC.equis}</button>
    <div class="cuerpo"><h2 class="nombre" id="hoja-nombre">Agregar un cliente</h2>
      <p class="nota">Para lo que llegó por WhatsApp, teléfono o en persona: entra al mismo seguimiento.</p>
      <form class="s-nueva" novalidate>
        <label><span>Nombre</span><input name="nombre" maxlength="80" autocomplete="off"></label>
        <label><span>Teléfono o correo</span><input name="contacto" maxlength="120" autocomplete="off"></label>
        <label><span>Qué quiere</span><input name="pregunta" maxlength="240" placeholder="Ej. Boda de 150 en abril"></label>
        <div class="s-ctl"><label><span>Tema</span><select name="area">${Object.entries(AREA_TXT).map(([v, t]) => `<option value="${v}"${v === (S.carea || 'eventos') ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
          <label><span>Valor (pesos)</span><input name="valor" inputmode="numeric" placeholder="Opcional"></label>
          <label class="todo"><span>Asignado a</span><select name="asignado"><option value="">Sin asignar</option>${Object.entries(EQUIPO).map(([v, t]) => `<option value="${v}"${v === S.cpersona ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
          <label class="todo"><span>Estado</span><select name="estado">${GRUPOS_ESTADO.map(([g, xs]) => `<optgroup label="${g}">${xs.map(([v, t]) => `<option value="${v}"${v === 'contactado' ? ' selected' : ''}>${t}</option>`).join('')}</optgroup>`).join('')}</select></label></div>
        <label class="s-nota"><span class="vh">Qué pasó</span><textarea name="nota" rows="2" maxlength="500" placeholder="¿Qué pasó? Ej.: Me escribió por WhatsApp, le mandé el paquete de bodas"></textarea></label>
        <div class="s-guardar"><small class="s-err" role="alert"></small><button class="btn pri" type="submit">Agregar</button></div></form></div>`;
  if (!hoja.open) { hoja.showModal(); history.pushState({ hoja: true }, ''); }
}
async function guardarNueva(f) {
  const d = Object.fromEntries(new FormData(f)), err = f.querySelector('.s-err');
  if (!d.nombre.trim() || !d.pregunta.trim()) { err.textContent = 'Escribe el nombre y qué quiere.'; return; }
  if (d.estado !== 'pendiente' && d.nota.trim().length < 5) { err.textContent = 'Escribe en pocas palabras qué pasó.'; f.nota.focus(); return; }
  f.querySelector('button[type=submit]').disabled = true;
  try {
    const r = await fetch('api/conversacion/nueva', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...d, valor: d.valor.replace(/[^\d]/g, '') || null }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'No se pudo agregar.');
    hoja.close(); S.cfiltro = d.estado === 'descartado' ? 'ignoradas' : d.estado === 'propuesta' ? 'propuesta' : d.estado === 'contactado' ? 'contactados' : CERRADO_C.has(d.estado) ? 'cerradas' : 'abiertas';
    await cargar({ quieto: true }); avisoDeshacer(`${d.nombre.trim()} se agregó al seguimiento.`);
  } catch (e) { err.textContent = e.message; f.querySelector('button[type=submit]').disabled = false; }
}
// Validates and saves an update: stage (with its note) and priority.
async function guardarUpd(f) {
  const id = f.dataset.upd, estado = f.estado.value, prio = f.prioridad.value, tipo = f.tipo.value, nota = f.nota.value.trim(), err = f.querySelector('.s-err');
  const valor = f.valor.value.replace(/[^\d]/g, ''), valorMueve = valor !== '' && valor !== f.valor.dataset.valorAntes;
  const asignado = f.asignado ? f.asignado.value : f.dataset.asignadoAntes, asignaMueve = asignado !== f.dataset.asignadoAntes;
  // Handing it to someone else: who, and why. The stage doesn't change.
  if (estado === 'pasar') {
    const a = f.pasar_a.value;
    if (!a || a === f.dataset.asignadoAntes) { err.textContent = 'Elige a quién se la pasas.'; f.pasar_a.focus(); return; }
    if (nota.length < 5) { err.textContent = 'Escribe por qué se la pasas.'; f.nota.focus(); f.classList.add('falta'); return; }
    f.querySelector('button[type=submit]').disabled = true;
    const r = await fetch('api/conversacion/asignado', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, asignado: a, nota }) }).catch(() => null);
    if (!r?.ok) { err.textContent = 'No se pudo pasar. Intenta de nuevo.'; f.querySelector('button[type=submit]').disabled = false; return; }
    if (hoja.open) hoja.close(); await cargar({ quieto: true }); avisoDeshacer(`Se la pasaste a ${EQUIPO[a]}.`); return;
  }
  const mueve = estado !== f.dataset.antes, prioMueve = prio !== f.dataset.prioAntes, tipoMueve = tipo !== f.dataset.tipoAntes;
  if (mueve && estado !== 'pendiente' && nota.length < 5) { err.textContent = 'Escribe en pocas palabras qué pasó.'; f.nota.focus(); f.classList.add('falta'); return; }
  if (!mueve && !prioMueve && !tipoMueve && !valorMueve && !asignaMueve && !nota) { err.textContent = 'Cambia algo o escribe una nota.'; return; }
  f.querySelector('button[type=submit]').disabled = true; err.textContent = '';
  if (asignaMueve) await fetch('api/conversacion/asignado', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, asignado }) }).catch(() => {});
  if (valorMueve) await fetch('api/conversacion/valor', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, valor: Number(valor) }) }).catch(() => {});
  if (tipoMueve) await fetch('api/conversacion/tipo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, tipo }) }).catch(() => {});
  if (prioMueve) await cambiarPrio(id, prio, { deshacible: false, quieto: true });
  if (mueve || nota) await cambiarEstado(id, estado, { nota, fecha: f.fecha?.value || null, cerrar: hoja.open && f.closest('dialog') === hoja });
  else { if (hoja.open && f.closest('dialog') === hoja) hoja.close(); await cargar({ quieto: true }); avisoDeshacer(`${f.closest('form').querySelector('#hoja-nombre')?.textContent || 'La conversación'}: cambios guardados.`); }
}
async function cambiarPrio(id, prioridad, { deshacible = true, quieto = false } = {}) {
  const x = [...(S.datos?.seguimiento || []), ...(S.datos?.cerradas || [])].find((y) => y.id === id), antes = x?.prioridad || 'media';
  if (x) { x.prioridad = prioridad; if (!quieto) repintarConv(); }
  try {
    const r = await fetch('api/conversacion/prioridad', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, prioridad }) });
    if (!r.ok) throw new Error(r.status);
    if (deshacible && antes !== prioridad) avisoDeshacer(`${x?.nombre || 'La conversación'}: prioridad ${PRIO_TXT[prioridad].toLowerCase()}.`, () => cambiarPrio(id, antes, { deshacible: false }));
  } catch { cargar({ quieto: true }); }
}

// One person to get back to: who, what they wanted, what to do, how to reach them, and the team's status and note.
// The address of what is on screen: the follow-up list, filtered by tag if one is picked. This is the link to share.
const ligaVista = (soloHash = false) => `${soloHash ? '' : `${location.origin}${location.pathname}`}#c/${S.dias}${S.sub === 'eq' ? subC() : ''}${S.carea ? `/a/${S.carea}` : ''}${S.ccanal ? `/k/${S.ccanal}` : ''}${S.cprio ? `/p/${S.cprio}` : ''}${S.ctipo ? `/t/${S.ctipo}` : ''}${S.cpersona ? `/u/${S.cpersona}` : ''}`;
// The link sent to whoever handles a tag: opens without signing in (src/lista-publica.js); falls back to Pulso's own page.
const ligaLista = (area) => (area ? S.datos?.ligas?.[area] : S.ligaFiltro) || ligaVista();
function barraCompartir(n) {
  const t = filtrosActivos().map(([, x]) => x).join(' · ');
  const msg = n === 1
    ? `Hola, esta conversación${t ? ` (${t})` : ''} llegó por el chat o por correo y sigue abierta. ¿Me ayudas a darle seguimiento? En esta liga ves todo lo que dijo y su contacto. Ahí mismo cambias el estado o la prioridad y dejas una nota (no hace falta iniciar sesión):\n${ligaLista()}`
    : `Hola, estas ${n} conversaciones${t ? ` (${t})` : ''} llegaron por el chat o por correo y siguen abiertas. ¿Me ayudas a darles seguimiento? En esta liga ves todo lo que dijo cada quien y su contacto. Ahí mismo cambias el estado o la prioridad y dejas una nota (no hace falta iniciar sesión):\n${ligaLista()}`;
  return `<div class="compartir-s"><p><b>${t ? `Esta lista: ${esc(t)}` : 'Todo lo abierto'}</b><span>${cuantos(n, 'conversación', 'conversaciones')}. Quien la abre no necesita iniciar sesión: cambia estado y prioridad y deja notas, con su nombre.</span></p>
    <div><button class="btn" type="button" data-copiar-liga>${IC.copiar}Copiar liga</button><a class="btn wa" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${IC.chat}Mandar liga</a></div></div>`;
}
// A card is for scanning (UX.md §2): tags, who, what they want, the money, the last thing that happened, and two actions:
// reach the person, or Actualizar (a sheet). The full conversation opens from the title.
const quienValor = (x) => (x.valorFijo ? String(x.valorBase || 'Puesto por el equipo') : 'Estimado por Claude');
// The people to pick from, grouped by team (Eventos: Luis and Melanie...), each person once.
function gruposGente() {
  const visto = new Set(), grupos = [];
  for (const e of Object.values(S.datos?.equipos || {})) { const g = e.gente.filter((k) => !visto.has(k) && EQUIPO[k]); g.forEach((k) => visto.add(k)); if (g.length) grupos.push([e.nombre, g]); }
  const resto = Object.keys(EQUIPO).filter((k) => !visto.has(k)); if (resto.length) grupos.push(['Dirección', resto]);
  return grupos;
}
const corto = (k) => (k === 'joseluis' ? 'José Luis' : String(EQUIPO[k] || k).split(' ')[0]);
// Who has it, on its own row of the card (Eric, 6 Dec 2026): full name; tapping opens a short list right under it
// (not the phone's full-screen picker); a tap on a name assigns at once. "Sin asignar" stands out.
// extra: more choices after the people (the Bandeja adds "Unir" and "Ignorar"); attr: the data attribute a choice carries.
// The owner field: its label above it, outside the field (Eric, 6 Dec 2026: "the micro text should be above it, not jammed
// into it"); the field itself shows only the name, full width. `elegido` is the value picked so far when it is not a
// person (the Bandeja's "Unir" or "Ignorar"); `texto` is what the field shows then.
function menuDueno(x, { attr = 'data-elegir', valor = (k) => k, extra = [], sub = '', elegido = '', texto = '' } = {}) {
  const id = `dm-${String(x.id).replace(/[^a-z0-9]/gi, '')}`, actual = x.asignado || '';
  const op = (v, t, si) => `<button type="button" role="option" aria-selected="${si}" ${attr}="${esc(v)}" data-id="${esc(x.id)}">${esc(t)}${si ? IC.palomita : ''}</button>`;
  return `<div class="dueno"><span class="dueno-l" id="${id}-l">${esc(sub || (actual ? 'La tiene' : 'Sin asignar'))}</span>
    <button type="button" class="s-dueno${actual || texto ? '' : ' nadie'}" data-abrir-dueno aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}" aria-labelledby="${id}-l ${id}-v">
      <b class="s-dueno-v" id="${id}-v">${texto ? esc(texto) : actual ? esc(EQUIPO[actual] || actual) : 'Elegir quién'}</b>${IC.abajo}</button>
    <div class="dueno-menu" id="${id}" role="listbox" aria-label="Quién la atiende" hidden>
      ${gruposGente().map(([n, g]) => `<div class="dm-g"><span>${esc(n)}</span>${g.map((k) => op(valor(k), EQUIPO[k], k === actual)).join('')}</div>`).join('')}
      <div class="dm-g dm-otra">${extra.map(([v, t]) => op(v, t, v === elegido)).join('')}${attr === 'data-elegir' && actual ? op('', 'Quitar: sin asignar', false) : ''}</div></div></div>`;
}
const duenoCampo = (x) => menuDueno(x);
async function asignarDesdeTarjeta(id, a, { deshacible = true } = {}) {
  const x = [...(S.datos?.seguimiento || []), ...(S.datos?.cerradas || [])].find((y) => y.id === id), antes = x?.asignado || '';
  if (x) { x.asignado = a; x.rutaEn = a ? Date.now() : null; repintarConv(); }
  const r = await fetch('api/conversacion/asignado', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, asignado: a }) }).catch(() => null);
  if (!r?.ok) { if (x) { x.asignado = antes; repintarConv(); } avisoDeshacer('No se pudo asignar. Revisa la conexión e intenta de nuevo.'); return; }
  const quien = x?.nombre || 'La conversación';
  if (deshacible) avisoDeshacer(a ? `${quien}: la tiene ${EQUIPO[a]}.` : `${quien} quedó sin asignar.`, () => asignarDesdeTarjeta(id, antes, { deshacible: false }));
}
function tarjetaSeg(x) {
  const cerrado = CERRADO_C.has(x.estado), abierto = !cerrado && !PIPELINE.has(x.estado);
  const contacto = cerrado ? '' : botonesContacto(x, { corto: true });
  const ult = x.estadoEn && (x.atiende || x.nota) && x.estado !== 'nuevo'
    ? `<p class="s-ult">${x.nota ? `“${esc(x.nota)}”` : esc(etapaTxt(x.estado, x.tipo))} <small>${x.atiende ? `${esc(x.atiende)}, ` : ''}${hace(x.estadoEn)}</small></p>`
    : abierto && x.motivo ? `<p class="s-ult hacer"><b>Qué hacer:</b> ${esc(x.motivo)}</p>` : '';
  return `<li class="p-${esc(x.prioridad)} e-${esc(x.estado)}">
    <div class="s-cab">${etiqueta(x.area)}${PIPELINE.has(x.estado) || cerrado ? `<span class="etapa e-${esc(x.estado)}">${esc(etapaTxt(x.estado, x.tipo))}</span>` : ''}${!cerrado && x.prioridad === 'alta' ? '<span class="prio">Urgente</span>' : ''}${x.sinRespuesta ? `<span class="sin-r">Sin respuesta · ${cuantos(x.sinRespuesta, 'día', 'días')}</span>` : ''}${x.escribio ? '<span class="sin-r">Escribió de nuevo</span>' : ''}${x.sinMovimiento ? `<span class="sin-r">Sin movimiento · ${cuantos(x.sinMovimiento, 'día', 'días')}</span>` : ''}</div>
    <div class="s-quien"><b class="quien-n">${esc(x.nombre || 'Sin nombre')}</b><small>${x.canal === 'correo' ? 'Correo' : fuenteTxt(x.fuente)} · ${cuandoC(x.fecha)}${CERRADO_C.has(x.estado) && x.asignado ? ` · ${esc(EQUIPO[x.asignado] || '')}` : ''}</small></div>
    <button class="s-q" type="button" data-conv="${esc(x.id)}" aria-label="${esc(`Ver conversación: ${x.pregunta || 'Conversación'}`)}"><span>${esc(x.pregunta || 'Conversación')}</span>${IC.der}</button>
    ${x.valor ? `<p class="s-valor"><b>${mxn(x.valor)}</b><small>${esc(quienValor(x))}</small></p>` : ''}
    ${ult}
    <div class="s-pies">${cerrado ? '' : duenoCampo(x)}${contacto ? `<div class="s-acc"><div class="contacto-s">${contacto}</div></div>` : ''}
      <button class="btn pri s-act" type="button" data-actualizar="${esc(x.id)}">Actualizar</button></div></li>`;
}

// The update sheet: stage as tappable rows (only the stages that fit the type), a few words on what happened, then the
// details (type, who has it, priority, value). One Guardar, always visible at the bottom.
const radiosEtapa = (tipo, actual) => (ETAPAS[tipo] || ETAPAS.venta).map(([g, xs]) => `<div class="u-grupo">${xs.length === 1 && xs[0][1].split(':')[0] === g ? '' : `<span>${g}</span>`}${xs.map(([v, t]) => {
  const [n, d] = t.split(': ');
  const op = `<label class="u-op"><input type="radio" name="estado" value="${v}"${v === actual ? ' checked' : ''}><span><b>${esc(n)}</b>${d ? `<small>${esc(d)}</small>` : ''}</span></label>`;
  // Handing it to someone else: pick who, right under the option.
  return v === 'pasar' ? `${op}<label class="u-pasar"><span class="vh">Pasar a</span><select name="pasar_a"><option value="">¿A quién?</option>${Object.entries(EQUIPO).map(([k, t]) => `<option value="${k}">${esc(t)}</option>`).join('')}</select></label>` : op; }).join('')}</div>`).join('');
const segRadio = (name, opciones, actual) => `<div class="u-seg" role="radiogroup">${opciones.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}"${v === actual ? ' checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div>`;
function abrirActualizar(id) {
  const x = [...(S.datos?.seguimiento || []), ...(S.datos?.cerradas || [])].find((y) => y.id === id) || S.convAbierta;
  if (!x) return;
  const tipo = x.tipo || 'servicio';
  hoja.dataset.tipo = 'actualizar';
  hoja.innerHTML = `<div class="asa" aria-hidden="true"></div><button class="ico cierra" type="button" data-cerrar aria-label="Cerrar">${IC.equis}</button>
    <form class="cuerpo s-upd u-hoja" data-upd="${esc(x.id)}" data-antes="${etapaDe(x)}" data-prio-antes="${esc(x.prioridad || 'media')}" data-tipo-antes="${esc(tipo)}" data-asignado-antes="${esc(x.asignado || '')}" novalidate>
      <h2 class="nombre" id="hoja-nombre">${esc(x.nombre || 'Sin nombre')}</h2>
      <p class="u-que">${esc(x.pregunta || '')}</p>
      <div class="u-campo"><span>Estado</span><select name="estado">${opcionesEtapa(tipo, etapaDe(x))}</select></div>
      <label class="u-campo u-pasar"><span>Pasar a</span><select name="pasar_a"><option value="">¿A quién?</option>${Object.entries(EQUIPO).filter(([k]) => k !== x.asignado).map(([k, t]) => `<option value="${k}">${esc(t)}</option>`).join('')}</select></label>
      <label class="u-campo"><span>¿Qué pasó? <em>obligatorio si cambias el estado o la pasas</em></span><textarea name="nota" rows="3" maxlength="500" placeholder="Ej.: Le mandé la cotización de 125 personas, contesta el lunes"></textarea></label>
      <div class="u-dos"><label class="u-campo"><span>¿Cuándo pasó?</span><input type="date" name="fecha" value="${hoyLocal()}" max="${hoyLocal()}"></label>
        <div class="u-campo"><span>Valor</span><div class="u-valor"><b>$</b><input name="valor" inputmode="numeric" value="${x.valor ?? ''}" data-valor-antes="${x.valor ?? ''}" aria-label="Valor en pesos"></div></div></div>
      ${x.valor != null ? `<p class="u-nota-v">${esc(quienValor(x))}${!x.valorFijo && x.valorBase ? `: ${esc(x.valorBase)}` : ''}. Cámbialo si sabes más.</p>` : ''}
      <div class="u-dos"><label class="u-campo"><span>Tipo</span><select name="tipo">${Object.entries(CLASE_TXT).map(([v, t]) => `<option value="${v}"${v === tipo ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
        <label class="u-campo"><span>Prioridad</span><select name="prioridad">${Object.entries(PRIO_TXT).map(([v, t]) => `<option value="${v}"${v === (x.prioridad || 'media') ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>
      <p class="u-tiene">${x.asignado ? `La tiene ${esc(EQUIPO[x.asignado] || x.asignado)}` : 'Sin asignar'}. Para cambiarlo, elige <b>Pasar a otra persona</b> en Estado.</p>
      <div class="u-pie"><small class="s-err" role="alert"></small><button class="btn pri" type="submit">Guardar</button></div>
    </form>`;
  if (!hoja.open) { hoja.showModal(); history.pushState({ hoja: true }, ''); }
}

// Tito's report card, one click away from the follow-up list: the grade, what to fix, the trend, by tag and by topic.
function pintarSaludTito(c) {
  const r = c.resumen;
  const seg = `<div class="seg3" role="group" aria-label="Periodo">${[[7, '7 días'], [30, '30 días'], [90, '90 días']].map(([k, n]) => `<button type="button" data-dias="${k}" aria-pressed="${c.dias === k}">${n}</button>`).join('')}</div>`;
  let h = `<div class="m2">${MV.cabecera(c, 'tito')}<section class="bloque fig ancho conv-cab"><header><div class="con-lado"><h2>Cómo contesta Tito</h2>${seg}</div><p>Claude revisa cada conversación terminada: si Tito le dio a la persona lo que buscaba. Es sobre el chatbot, no sobre el equipo.</p></header>`;
  if (!r.total) h += `<p class="nota">Sin conversaciones en estos ${c.dias} días.</p></section>`;
  else {
    const barra = (v) => `<span class="barra"><i style="width:${Math.max(0, Math.min(100, v || 0))}%"></i></span>`;
    // Resolved, half, not: in Tito's terms, with the reasons right below in "Por qué no resolvió".
    const cal = r.bien + r.regular + r.malas, parte = (n, cls, t) => (n ? `<i class="${cls}" style="flex:${n}" data-t="${esc(`${t}: ${n}`)}"></i>` : '');
    if (cal) h += `<div class="como-fue tito-fue"><p><b>${num(r.bien)}</b> resolvió · <b>${num(r.regular)}</b> a medias · <b>${num(r.malas)}</b> no resolvió</p>
      <div class="pila" role="img" aria-label="${num(r.bien)} resolvió, ${num(r.regular)} a medias, ${num(r.malas)} no resolvió">${parte(r.bien, 'bien', 'Resolvió')}${parte(r.regular, 'regular', 'A medias')}${parte(r.malas, 'mal', 'No resolvió')}</div></div>`;
    h += `<div class="cifras-c">
      <div><b>${r.puntaje == null ? '–' : r.puntaje.toFixed(1)}<small>/5</small></b><span>calificación promedio</span>${barra(r.puntaje == null ? 0 : (r.puntaje / 5) * 100)}</div>
      <div><b>${r.resueltas == null ? '–' : `${r.resueltas}%`}</b><span>obtuvo lo que buscaba</span>${barra(r.resueltas)}</div>
      <div><b>${num(r.malas)}</b><span>no ${r.malas === 1 ? 'resolvió' : 'resolvió'} (calificación 1 o 2)</span></div>
      <div><b>${num(r.seguimiento + r.cerradas)}</b><span>${r.seguimiento + r.cerradas === 1 ? 'necesitó' : 'necesitaron'} a una persona del equipo</span></div>
    </div>
    <p class="iva">${cuantos(r.total, 'conversación', 'conversaciones')}${r.total - r.calificadas > 0 ? `, ${num(r.calificadas)} calificadas (saludos sueltos y spam no cuentan)` : ''}. ${c.fuentes.map((f) => `${fuenteTxt(f.fuente)} ${num(f.n)}`).join(', ')}.</p></section>`;
  }
  if (c.arreglos.length) h += figura('Por qué no resolvió', 'Lo que más falla, con lo que dijo Tito y el arreglo sugerido. Nada se cambia solo: revísalo antes de pegarlo en Chatbase.',
    `<div class="arreglos">${c.arreglos.map((g) => `<details${g === c.arreglos[0] ? ' open' : ''}><summary><b>${esc(TIPO_TXT[g.tipo] || g.tipo)}</b><span class="cuenta">${num(g.n)}</span>${IC.abajo}</summary>
      <ul>${g.ejemplos.map((x) => `<li>${x.cita ? `<q>${esc(x.cita)}</q>` : ''}<p class="arreglo"><span>Arreglo sugerido</span>${esc(x.arreglo)}</p><button class="enlace" type="button" data-conv="${esc(x.id)}">${fuenteTxt(x.fuente)}, ${fDiaMes(x.fecha)} · ${esc(TEMA_TXT[x.tema] || '')} · ver conversación</button></li>`).join('')}</ul></details>`).join('')}</div>`, { ancho: true });
  else if (r.malas) h += figura('Por qué no resolvió', '', `<p class="nota">Sin un patrón repetido. Ábrelas en <a href="#c/${c.dias}/todas">Todas</a>: son las que dicen "Tito no resolvió".</p>`, { ancho: true });
  else if (r.calificadas) h += figura('Por qué no resolvió', '', '<p class="nota">Tito resolvió todo lo que se le preguntó en estos días.</p>', { ancho: true });
  if (c.tendencia.some((x) => x.n)) h += figura('Semana a semana', 'Calificación promedio, de 1 a 5.', '<div class="lienzo" data-g="conv"></div>', { ancho: true });
  // The two breakdowns pair up side by side; one alone takes the full width so no card sits half empty.
  const solo = !(c.areas.length && c.temas.length);
  if (c.areas.length) h += figura('Por tema de negocio', 'Cuántas hubo y cuántas siguen esperando a alguien.',
    `<ol class="rango">${c.areas.map((t) => `<li><span class="nom">${esc(AREA_TXT[t.area] || t.area)}</span><span class="val">${num(t.n)}</span><span class="barra"><i style="width:${(t.n / Math.max(...c.areas.map((x) => x.n))) * 100}%"></i></span><span class="ap">${t.cola ? `${num(t.cola)} por atender` : 'nada pendiente'}</span></li>`).join('')}</ol>`, { ancho: solo });
  if (c.temas.length) h += figura('Por tipo de pregunta', 'Qué tan bien sale cada tipo de pregunta.',
    `<ol class="rango">${c.temas.map((t) => `<li><span class="nom">${esc(TEMA_TXT[t.tema] || t.tema)}</span><span class="val">${t.puntaje == null ? '–' : t.puntaje.toFixed(1)}</span><span class="barra"><i style="width:${((t.puntaje || 0) / 5) * 100}%"></i></span><span class="ap">${cuantos(t.n, 'conversación', 'conversaciones')}${t.resueltas != null ? `, ${t.resueltas}% resueltas` : ''}</span></li>`).join('')}</ol>`, { ancho: solo });
  const est = c.estado || {};
  h += `<div class="pie"><p>${est.ultima ? `Leídas de Chatbase ${hace(est.ultima)}` : 'Aún sin leer'}${est.pendientes ? `; ${cuantos(est.pendientes, 'conversación espera', 'conversaciones esperan')} revisión (se revisan 45 minutos después del último mensaje)` : ''}.</p></div></div>`;
  main.innerHTML = h;
}

async function abrirConversacion(id) {
  let c;
  try { c = await api(`/conversacion?id=${encodeURIComponent(id)}`); } catch (e) { return; }
  S.convAbierta = c;
  const probs = c.problemas.length ? `<ul class="probs">${c.problemas.map((p) => `<li><b>${esc(TIPO_TXT[p.tipo] || p.tipo)}</b>${p.cita ? `<q>${esc(p.cita)}</q>` : ''}<p class="arreglo"><span>Arreglo sugerido</span>${esc(p.arreglo)}</p></li>`).join('')}</ul>` : '';
  const chat = c.borrada ? '<p class="nota">La transcripción ya se borró de aquí (más de 120 días). Sigue en Chatbase.</p>'
    : `<div class="chat">${c.mensajes.map((m) => `<p class="${m.r === 'u' ? 'huesped' : 'nos'}">${esc(c.canal === 'correo' ? desenvolver(m.t) : m.t)}</p>`).join('')}</div>`;
  const est = c.estado || '', cerrado = CERRADO_C.has(est), enCola = (c.seguimiento || est === 'pendiente' || PIPELINE.has(est)) && !cerrado;
  const btnE = (estado, txt, cls = '') => `<button class="btn ${cls}" type="button" data-estado="${estado}" data-id="${esc(c.id)}" data-cerrar>${txt}</button>`;
  // Same order as a card: reach the person (one row, Reenviar included), then who has it and Actualizar.
  const contactoFila = `<div class="s-acc"><div class="contacto-s">${botonesContacto(c, { corto: true })}${btnReenviar(c)}</div></div>`;
  const control = enCola
    ? `<div class="aviso">${IC.alerta}<p><b>${esc(ESTADO_TXT[est] || 'Por atender')}${c.prioridad === 'alta' ? ' · urgente' : ''}.</b> ${esc(c.motivo)}${c.contacto ? ` Contacto: ${esc(c.contacto)}.` : ''}</p></div>
       <div class="s-pies">${duenoCampo(c)}${contactoFila}<button class="btn pri s-act" type="button" data-actualizar="${esc(c.id)}">Actualizar</button></div>`
    : cerrado ? `<div class="s-pies">${contactoFila}<button class="btn pri s-act" type="button" data-actualizar="${esc(c.id)}">Actualizar</button></div>`
    : `<div class="s-pies">${contactoFila}<button class="btn s-act" type="button" data-estado="pendiente" data-id="${esc(c.id)}" data-cerrar>${IC.alerta}Marcar para seguimiento</button></div>`;
  hoja.innerHTML = `<div class="asa" aria-hidden="true"></div><button class="ico cierra" type="button" data-cerrar aria-label="Cerrar">${IC.equis}</button>
    <div class="cuerpo">
      <div class="encab"><span class="cuando">${fuenteTxt(c.fuente)} · ${mayus(fLargo(fechaDe(c.fecha)))}, ${horaDe(c.fecha)}</span>
        <label class="area-sel"><span>Tema</span><select data-area-conv="${esc(c.id)}">${Object.keys(AREA_TXT).map((a) => `<option value="${a}"${(c.area || 'otro') === a ? ' selected' : ''}>${esc(AREA_TXT[a])}</option>`).join('')}</select></label></div>
      <h2 class="nombre" id="hoja-nombre">${c.nombre ? `${esc(c.nombre)}: ` : ''}${esc(c.pregunta || 'Conversación')}</h2>
      ${c.canal === 'correo' ? (c.resumen ? `<p class="s-r">${esc(c.resumen)}</p>` : '')
        : c.calificada ? `<div class="veredicto">${nota(c.puntaje)}<div><b>${esc(RES_TXT[c.resultado] || '')}</b><span>${esc(c.resumen)}</span></div></div>` : '<p class="nota">Todavía sin calificar.</p>'}
      ${control}
      ${c.historial?.length ? `<h3 class="seccion">Historial</h3><ol class="historial">${c.historial.map((h) => `<li><b>${esc(ESTADO_TXT[h.estado] || 'Por atender')}</b><small>${h.quien ? `${esc(h.quien)} · ` : ''}${hace(h.en)}</small>${h.nota ? `<p>${esc(h.nota)}</p>` : ''}</li>`).join('')}</ol>` : ''}
      ${probs}${chat}
    </div>`;
  if (!hoja.open) { hoja.showModal(); history.pushState({ hoja: true }, ''); }
}

function repintarConv() { const y = scrollY; pintarConversaciones(S.datos); dibujar(); scrollTo(0, y); }

// Status changes show at once and are saved in the background; a refresh brings the true state if saving failed.
// Where each change lands, said plainly, with a way back: a card that leaves the tab is never a mystery.
const DESTINO = { contactado: 'pasó a En contacto', propuesta: 'pasó a Propuesta', ganada: 'pasó a Cerradas: ganada', perdida: 'pasó a Cerradas: perdida', resuelto: 'pasó a Cerradas: resuelta', descartado: 'se fue a la papelera', pendiente: 'quedó en Por atender', '': 'volvió a Por atender' };
let deshacerT = 0;
function avisoDeshacer(texto, alDeshacer) {
  let b = $('#deshacer');
  if (!b) { b = document.createElement('div'); b.id = 'deshacer'; b.setAttribute('role', 'status'); document.body.append(b); }
  b.innerHTML = `<span>${esc(texto)}</span>${alDeshacer ? '<button type="button">Deshacer</button>' : ''}`;
  b.hidden = false; clearTimeout(deshacerT);
  if (alDeshacer) b.querySelector('button').onclick = () => { b.hidden = true; alDeshacer(); };
  deshacerT = setTimeout(() => { b.hidden = true; }, 9000);
}
async function cambiarEstado(id, estado, { cerrar = false, deshacible = true, nota, fecha = null } = {}) {
  const antes = [...(S.datos?.seguimiento || []), ...(S.datos?.cerradas || []), ...(S.datos?.conversaciones || [])].find((y) => y.id === id);
  const previo = !antes || antes.estado === 'nuevo' ? '' : antes.estado;
  try {
    const r = await fetch('api/conversacion/estado', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, estado, ...(nota != null ? { nota } : {}), ...(fecha ? { fecha } : {}) }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || r.status);
    if (cerrar && hoja.open) hoja.close();
    await cargar({ quieto: true });
    if (deshacible && previo !== estado) avisoDeshacer(`${antes?.nombre || 'La conversación'} ${DESTINO[estado] || 'cambió'}.`, () => cambiarEstado(id, previo, { deshacible: false, nota: antes?.nota || 'Se deshizo el último cambio' }));
  } catch { cargar({ quieto: true }); }
}
async function guardarNota(id, nota) {
  const x = [...(S.datos?.seguimiento || []), ...(S.datos?.cerradas || [])].find((y) => y.id === id);
  const estado = !x || x.estado === 'nuevo' ? (x ? 'pendiente' : 'pendiente') : x.estado;
  // A note on a conversation nobody touched yet keeps it in the queue as "por atender".
  const aviso = (t) => document.querySelectorAll(`[data-guardado="${CSS.escape(id)}"]`).forEach((g) => { g.textContent = t; });
  try {
    const r = await fetch('api/conversacion/estado', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, estado, nota }) });
    if (!r.ok) throw new Error(r.status);
    if (x) x.nota = nota;
    aviso('Nota guardada');
    if (hoja.open && S.vista === 'c') { const y = scrollY; pintarConversaciones(S.datos); scrollTo(0, y); }
  } catch { aviso('No se guardó la nota. Revisa la conexión.'); }
}
// Older "Listo" button, kept for any open sheet from before.
const atender = (id) => cambiarEstado(id, 'resuelto');

// ---------- Send each tag's open list to whoever handles it, by WhatsApp (like Esmero's pendientes) ----------
const telWa = (t) => { const d = String(t || '').replace(/\D/g, ''); return d.length === 10 ? `52${d}` : d; };
const enlaceConv = (id) => `${location.origin}${location.pathname}#c/${S.dias}/conv/${encodeURIComponent(id)}`;
// Forwarding one conversation: not an assignment, just putting it in front of someone with the basics and the link.
function textoUno(x) {
  return [`Te paso esta conversación del chat de Dos Búhos${x.area ? ` (${AREA_TXT[x.area] || x.area})` : ''}, por si puedes ayudar:`, '',
    `${x.nombre || 'Sin nombre'} · ${fuenteTxt(x.fuente)}, ${fDiaMes(fechaDe(x.fecha))}`, x.pregunta, x.resumen, x.motivo ? `Qué hacer: ${x.motivo}` : '',
    x.contacto ? `Contacto: ${x.contacto}` : '', x.nota ? `Nota: ${x.nota}` : '', S.datos?.ligas?.[x.area] ? `Márcala aquí (sin iniciar sesión): ${S.datos.ligas[x.area]}` : enlaceConv(x.id)].filter((l) => l !== undefined && l !== null && l !== false).join('\n').replace(/\n{3,}/g, '\n\n');
}
const btnReenviar = (x) => `<a class="btn" href="https://wa.me/?text=${encodeURIComponent(textoUno(x))}" target="_blank" rel="noopener" title="Mandarle esta conversación a alguien del equipo por WhatsApp" aria-label="Reenviar">${IC.externo}<span class="t">Reenviar</span></a>`;
function textoLista(area, filas, nombre) {
  const t = AREA_TXT[area] || area;
  const cab = `Hola${nombre ? ` ${nombre.split(' ')[0]}` : ''}, estos son los pendientes de ${t} que dejó el chat de Dos Búhos (${filas.length}). ¿Me actualizas si ya los contactaste? En la liga de abajo ves todo y marcas cada uno, sin iniciar sesión:`;
  return `${cab}\n\n${filas.map((x, i) => [`${i + 1}. ${x.nombre || 'Sin nombre'} (${fuenteTxt(x.fuente)}, ${fDiaMes(fechaDe(x.fecha))})${PIPELINE.has(x.estado) ? ` · ${ESTADO_TXT[x.estado].toLowerCase()}` : ''}`,
    x.pregunta, x.contacto ? `Contacto: ${x.contacto}` : ''].filter(Boolean).join('\n')).join('\n\n')}\n\n${ligaLista(area)}`;
}
async function abrirEnvio() {
  // The link to exactly the filtered list on screen (tag, channel, priority), signed by the server.
  S.ligaFiltro = '';
  try { S.ligaFiltro = (await api(`/conversaciones/liga?area=${S.carea || 'todo'}&canal=${S.ccanal}&prio=${S.cprio}&persona=${S.cpersona === 'nadie' ? '' : S.cpersona}`)).liga || ''; } catch { /* falls back to the tag's link */ }
  if (!S.ligaFiltro) S.ligaFiltro = S.datos?.ligas?.[S.carea || 'todo'] || '';
  const c = S.datos, resp = new Map((c.responsables || []).map((x) => [x.area, x]));
  const porArea = new Map(); for (const x of c.seguimiento) { const l = porArea.get(x.area) || []; l.push(x); porArea.set(x.area, l); }
  const filas = [...porArea].sort((a, b) => b[1].length - a[1].length).map(([a, l]) => {
    const p = resp.get(a) || {}, href = `https://wa.me/${telWa(p.telefono)}?text=${encodeURIComponent(textoLista(a, l, p.nombre))}`;
    return `<li class="env-a"><div class="env-cab">${etiqueta(a)}<b>${cuantos(l.length, 'pendiente', 'pendientes')}</b><small>${l.filter((x) => PIPELINE.has(x.estado)).length ? `${num(l.filter((x) => PIPELINE.has(x.estado)).length)} ya en contacto` : ''}</small></div>
      ${S.yo?.gerencia ? `<div class="env-resp"><label><span>Responsable</span><input type="text" value="${esc(p.nombre || '')}" data-resp-n="${esc(a)}" placeholder="Nombre" maxlength="60"></label><label><span>WhatsApp</span><input type="tel" inputmode="tel" value="${esc(p.telefono || '')}" data-resp-t="${esc(a)}" placeholder="10 dígitos" maxlength="16"></label></div>` : (p.nombre ? `<p class="nota">Responsable: ${esc(p.nombre)}</p>` : '')}
      <a class="btn wa" href="${href}" target="_blank" rel="noopener" data-envio-a="${esc(a)}">${IC.chat}${p.nombre ? `Mandar a ${esc(p.nombre.split(' ')[0])}` : 'Mandar por WhatsApp'}</a></li>`;
  }).join('');
  hoja.innerHTML = `<div class="asa" aria-hidden="true"></div><button class="ico cierra" type="button" data-cerrar aria-label="Cerrar">${IC.equis}</button>
    <div class="cuerpo"><h2 class="nombre" id="hoja-nombre">Compartir</h2>${S.nCompartir ? barraCompartir(S.nCompartir) : ''}
      <h3 class="seccion env-t">Una lista por tema, por WhatsApp</h3>
      <p class="nota">Lo abierto de cada tema, con la liga para marcarlo.</p>
      <ul class="envios">${filas}</ul></div>`;
  if (!hoja.open) { hoja.showModal(); history.pushState({ hoja: true }, ''); }
}
// Saving who handles a tag happens as soon as a field changes; the send link is rebuilt with the new name and number.
async function guardarResp(area) {
  const n = $(`[data-resp-n="${CSS.escape(area)}"]`)?.value || '', t = $(`[data-resp-t="${CSS.escape(area)}"]`)?.value || '';
  try {
    await fetch('api/responsable', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ area, nombre: n, telefono: t }) });
    const l = S.datos.responsables || (S.datos.responsables = []), i = l.findIndex((x) => x.area === area);
    if (i >= 0) l[i] = { area, nombre: n, telefono: t }; else l.push({ area, nombre: n, telefono: t });
    const a = $(`[data-envio-a="${CSS.escape(area)}"]`), filas = S.datos.seguimiento.filter((x) => x.area === area);
    if (a) { a.href = `https://wa.me/${telWa(t)}?text=${encodeURIComponent(textoLista(area, filas, n))}`; a.innerHTML = `${IC.chat}${n ? `Mandar a ${esc(n.split(' ')[0])}` : 'Mandar por WhatsApp'}`; }
  } catch { /* stays as typed; saved on the next change */ }
}

// ---------- Charts: drawn after the page is in place, at the width they actually have ----------
function dibujar() {
  if (S.vista === 'e' && S.datos && !S.error) { R.dibujar(S.datos); return; }
  for (const el of $$('.ritmo[data-franjas]')) { const ancho = el.clientWidth - 28; if (ancho > 60) el.innerHTML = ritmo({ ancho, franjas: JSON.parse(el.dataset.franjas), clima: el.dataset.clima ? JSON.parse(el.dataset.clima) : null, ya: el.dataset.ya ? Number(el.dataset.ya) : null }); }
  if (S.vista === 'c' && S.datos && !S.error) {
    for (const el of $$('.lienzo[data-g="conv"]')) { const ancho = el.clientWidth; if (ancho < 80) continue;
      el.innerHTML = tendencia({ ancho, alto: 150, fijo: { tope: 5, pasos: [0, 1, 2, 3, 4, 5] }, formato: (x) => String(Math.round(x * 10) / 10), puntos: S.datos.tendencia.map((x, i, a) => ({ et: fDiaMes(x.semana), v: x.puntaje, ref: null, parcial: i === a.length - 1,
        t: x.puntaje == null ? 'sin conversaciones' : `${String(x.puntaje)} de 5`, s: `Semana del ${fDiaMes(x.semana)}${i === a.length - 1 ? ' (en curso)' : ''}\n${cuantos(x.n, 'conversación', 'conversaciones')}${x.resueltas != null ? `\n${x.resueltas}% resueltas` : ''}` })) }); }
    return;
  }
  if (S.vista !== 'v' || !S.datos || S.error) return;
  const v = S.datos, P = v.periodo;
  for (const el of $$('.lienzo[data-g]')) {
    const ancho = el.clientWidth; if (ancho < 80) continue;
    if (el.dataset.g === 'dias') {
      el.innerHTML = columnas({ ancho, datos: v.serie.map((x) => { const p = pf(x.fecha);
        return { et: P === 'mes' ? String(p.d) : DIA_C[p.w], v: x.futuro ? null : x.neto, ref: x.anio, hoy: x.fecha === v.hoy, futuro: x.futuro,
          t: x.futuro ? 'Por venir' : x.neto == null ? 'sin dato' : pesos(x.neto), s: `${mayus(fLargo(x.fecha))}${x.cuentas ? `\n${cuantos(x.cuentas, 'cuenta', 'cuentas')}${x.comensales != null ? `, ${cuantos(x.comensales, 'comensal', 'comensales')}` : ''}` : ''}\nUn año antes: ${x.anio == null ? 'sin dato' : pesos(x.anio)}` }; }) });
    } else if (el.dataset.g === 'meses') {
      el.innerHTML = columnas({ ancho, datos: v.meses.map((x) => { const m = Number(x.mes.slice(5)) - 1;
        return { et: mayus(MES_C[m]), v: x.futuro ? null : x.neto, ref: x.anio, hoy: x.parcial, futuro: x.futuro, ir: x.futuro ? '' : `#v/mes/${x.mes}-01`,
          t: x.futuro ? 'Por venir' : x.neto == null ? 'sin dato' : pesos(x.neto), s: `${mayus(MESES[m])} ${x.mes.slice(0, 4)}${x.parcial ? ' (en curso)' : ''}${x.cuentas ? `\n${cuantos(x.cuentas, 'cuenta', 'cuentas')}` : ''}\nAño pasado: ${x.anio == null ? 'sin dato' : pesos(x.anio)}` }; }) });
    } else if (el.dataset.g === 'tendencia') {
      el.innerHTML = tendencia({ ancho, puntos: v.tendencia.map((x) => ({ et: fDiaMes(x.semana), v: x.neto, ref: x.anio, parcial: x.parcial,
        t: x.neto == null ? 'sin dato' : pesos(x.neto), s: `Semana del ${fDiaMes(x.semana)}${x.parcial ? ' (en curso)' : ''}${x.comensales != null ? `\n${cuantos(x.comensales, 'comensal', 'comensales')}` : ''}\nUn año antes: ${x.anio == null ? 'sin dato' : pesos(x.anio)}` })) });
    } else if (el.dataset.g === 'horas') el.innerHTML = horas(v, ancho);
  }
}

function horas(v, ancho) {
  const P = v.periodo;
  if (!v.horas.length) return `<p class="nota">${SD}</p>`;
  const h0 = Math.min(10, ...v.horas.map((x) => x.hora)), h1 = Math.max(18, ...v.horas.map((x) => x.hora)), hs = []; for (let x = h0; x <= h1; x++) hs.push(x);
  if (P === 'dia') {
    const por = new Map(v.horas.map((x) => [x.hora, x]));
    const filas = hs.map((x) => [`${x}:00`, pesos(por.get(x)?.neto || 0), num(por.get(x)?.cuentas || 0)]);
    return columnas({ ancho, datos: hs.map((x) => ({ et: `${x}`, v: por.get(x)?.neto || 0, ref: null, t: pesos(por.get(x)?.neto || 0), s: `De ${x}:00 a ${x + 1}:00\n${cuantos(por.get(x)?.cuentas || 0, 'cuenta abierta', 'cuentas abiertas')}` })) })
      + tabla(['Hora', 'Venta neta', 'Cuentas'], filas);
  }
  // Rows: each open day of the week, or (for a month) each weekday averaged over its days.
  const filas = [];
  if (P === 'semana') {
    for (const f of [...new Set(v.horas.map((x) => x.fecha))].sort()) filas.push({ et: `${mayus(DIA_C[pf(f).w])} ${pf(f).d}`, largo: mayus(fLargo(f)), dias: 1, celdas: new Map(v.horas.filter((x) => x.fecha === f).map((x) => [x.hora, x])) });
  } else {
    for (const w of [1, 2, 3, 4, 5, 6, 0]) {
      const suyas = v.horas.filter((x) => pf(x.fecha).w === w); if (!suyas.length) continue;
      const dias = new Set(suyas.map((x) => x.fecha)).size, celdas = new Map();
      for (const x of suyas) { const c = celdas.get(x.hora) || { neto: 0, cuentas: 0 }; c.neto += x.neto / dias; c.cuentas += x.cuentas / dias; celdas.set(x.hora, c); }
      filas.push({ et: mayus(DIA_C[w]), largo: `${mayus(DIAS[w])}, promedio de ${cuantos(dias, 'día', 'días')}`, dias, celdas });
    }
  }
  const max = Math.max(1, ...filas.flatMap((f) => [...f.celdas.values()].map((c) => c.neto)));
  const nivel = (x) => (x <= 0 ? 0 : Math.min(6, Math.max(1, Math.ceil((x / max) * 6))));
  let h = `<div class="calor" style="grid-template-columns:auto repeat(${hs.length}, minmax(0, 1fr))"><span></span>${hs.map((x) => `<span class="hh">${x}</span>`).join('')}`;
  for (const f of filas) h += `<span class="et">${esc(f.et)}</span>${hs.map((x) => { const c = f.celdas.get(x), n = c?.neto || 0;
    return `<button type="button" data-n="${nivel(n)}" data-t="${esc(n ? pesos(n) : 'Sin venta')}" data-s="${esc(`${f.largo}\nDe ${x}:00 a ${x + 1}:00${c ? `\n${P !== 'semana' ? `${(c.cuentas).toFixed(1)} cuentas en promedio` : cuantos(c.cuentas, 'cuenta abierta', 'cuentas abiertas')}` : ''}`)}" aria-label="${esc(`${f.largo}, ${x}:00: ${n ? pesos(n) : 'sin venta'}`)}"></button>`; }).join('')}`;
  h += '</div>';
  const escala = `<div class="escala"><span>Menos</span>${[1, 2, 3, 4, 5, 6].map((n) => `<i data-n="${n}"></i>`).join('')}<span>Más: ${pesosCorto(max)} en una hora</span></div>`;
  const totales = hs.map((x) => { const s = v.horas.filter((y) => y.hora === x); return [`${x}:00`, pesos(s.reduce((a, y) => a + y.neto, 0)), num(s.reduce((a, y) => a + y.cuentas, 0))]; });
  return h + escala + tabla(['Hora', 'Venta neta', 'Cuentas'], totales);
}

// ---------- Tooltip: the value first, what it is after; the same on hover, tap and keyboard focus ----------
const globo = $('#globo');
let conGlobo = null;
function mostrar(el) {
  conGlobo = el;
  globo.innerHTML = `<b>${esc(el.dataset.t)}</b>${String(el.dataset.s || '').split('\n').filter(Boolean).map((l) => `<span>${esc(l)}</span>`).join('')}`;
  globo.hidden = false;
  const r = el.getBoundingClientRect(), g = globo.getBoundingClientRect();
  const alto = Math.min(r.top, r.top + r.height / 2 - 60);
  let top = Math.max(r.top, alto) - g.height - 8; if (top < 8) top = Math.min(r.bottom + 8, innerHeight - g.height - 8);
  globo.style.left = `${Math.round(Math.min(Math.max(8, r.left + r.width / 2 - g.width / 2), innerWidth - g.width - 8))}px`;
  globo.style.top = `${Math.round(top)}px`;
}
function ocultar() { conGlobo = null; globo.hidden = true; }
document.addEventListener('pointerover', (e) => { if (e.pointerType === 'touch') return; const el = e.target.closest?.('[data-t]'); if (el) mostrar(el); else if (conGlobo) ocultar(); });
document.addEventListener('focusin', (e) => { const el = e.target.closest?.('[data-t]'); if (el) mostrar(el); });
document.addEventListener('focusout', () => ocultar());
addEventListener('scroll', () => { if (conGlobo) ocultar(); }, { passive: true });

// ---------- Actions ----------
function alternar(set, id) { if (set.has(id)) set.delete(id); else set.add(id); return set.has(id); }
function buscarReserva(id) { for (const d of S.datos?.dias || []) { const r = d.reservas.find((x) => x.id === id); if (r) return { r, d }; } return null; }

document.addEventListener('click', (e) => {
  const tip = e.target.closest('[data-t]');
  if (tip) mostrar(tip); else if (conGlobo) ocultar();
  if (S.vista === 'e') { const r = e.target.closest(R.selector); if (r) { R.alTocar(r); return; } }
  if (S.vista === 'r') { const r = e.target.closest(RV.selector); if (r && RV.alTocar(r)) return; }
  if (S.vista === 'c') { const m = e.target.closest(MV.selector); if (m && MV.alTocar(m)) return; }
  const el = e.target.closest('[data-abrir],[data-nueva],[data-pendientes],[data-dia],[data-periodo],[data-linea],[data-filtro],[data-orden],[data-mas],[data-reintentar],[data-ir],[data-dias],[data-conv],[data-atendida],[data-leer-conv],[data-estado],[data-cfiltro],[data-carea],[data-envio],[data-copiar-liga],[data-ccanal],[data-filtrar],[data-fset],[data-fquitar],[data-agregar],[data-ccierre],[data-actualizar]');
  if (!el) return;
  const d = el.dataset;
  if ('nueva' in d) { abrirNueva(d.nueva); }
  else if ('abrir' in d) { abrirHoja(d.abrir);
  } else if ('dia' in d) {
    const destino = $(`#dia-${d.dia}`); if (destino) destino.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  } else if ('periodo' in d) { ir('v', S.datos?.corte && d.periodo !== 'dia' ? S.datos.corte : S.datos?.corte || S.datos?.desde || S.fecha, d.periodo); }
  else if ('linea' in d) { alternar(S.lineas, d.linea); repintarVentas(); }
  else if ('filtro' in d) { S.filtro = d.filtro; S.mas = false; repintarVentas(); }
  else if ('orden' in d) { S.orden = d.orden; repintarVentas(); }
  else if ('mas' in d) { S.mas = !S.mas; repintarVentas(); }
  else if ('pendientes' in d) { S.pendTodos = !S.pendTodos; const y = scrollY; pintar(); scrollTo(0, y); }
  else if ('dias' in d) { S.dias = Number(d.dias); ir('c'); }
  else if ('ccanal' in d) { if (d.ccanal === 'correo') S.cfiltro = 'abiertas'; ponerFiltro('canal', d.ccanal); if (el.classList.contains('salud-btn')) $('.cola')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else if ('filtrar' in d) abrirFiltros();
  else if ('agregar' in d) abrirAgregar();
  else if ('actualizar' in d) abrirActualizar(d.actualizar);
  else if ('ccierre' in d) { S.ccierre = d.ccierre; repintarConv(); }
  else if ('fset' in d) ponerFiltro(d.fset, d.fval);
  else if ('fquitar' in d) ponerFiltro(d.fquitar, '');
  else if ('estado' in d) cambiarEstado(d.id, d.estado, { cerrar: 'cerrar' in d });
  else if ('cfiltro' in d) { S.cfiltro = d.cfiltro; repintarConv(); }
  else if ('ordenEq' in d) { S.cOrdenEq = d.ordenEq; repintarConv(); }
  else if ('carea' in d) ponerFiltro('area', S.carea === d.carea ? '' : d.carea);
  else if ('copiarLiga' in d) { navigator.clipboard?.writeText(ligaLista()).then(() => { el.textContent = 'Liga copiada'; setTimeout(() => repintarConv(), 1600); }).catch(() => prompt('Copia esta liga:', ligaLista())); }
  else if ('envio' in d) abrirEnvio();
  else if ('conv' in d) abrirConversacion(d.conv);
  else if ('atendida' in d) atender(d.atendida);
  else if ('leerConv' in d) { el.disabled = true; fetch('api/conversaciones/sincronizar', { method: 'POST' }).finally(() => cargar()); }
  else if ('reintentar' in d) cargar();
  else if ('ir' in d && d.ir) location.hash = d.ir;
});
// A note is saved when the field loses focus or on Enter, keeping the conversation's current status.
document.addEventListener('input', (e) => { if (S.vista === 'e') R.alEscribir(e); });
document.addEventListener('change', (e) => {
  if (S.vista === 'e' && R.alCambiar(e)) return;
  if (S.vista === 'c' && MV.alCambiar(e)) return;
  const el = e.target.closest?.('[data-nota]'); if (el) guardarNota(el.dataset.nota, el.value);
  const li = e.target.closest?.('[data-lista]'); if (li) { try { localStorage.setItem('pulso-lista', li.value); } catch { /* private mode */ } ponerFiltro('persona', li.value); return; }
  const fu = e.target.closest?.('.s-upd'); if (fu && e.target.name === 'estado') fu.classList.toggle('mueve', e.target.value !== fu.dataset.antes);
  if (fu && e.target.name === 'tipo') { const v = fu.estado.value; const cont = fu.querySelector('.s-etapas'); if (cont) cont.innerHTML = radiosEtapa(e.target.value, v); else fu.estado.innerHTML = opcionesEtapa(e.target.value, v); }
  if (fu && e.target.name === 'estado') fu.classList.toggle('pasando', e.target.value === 'pasar');
  if (fu && e.target.name === 'estado' && fu.classList.contains('u-hoja')) { fu.classList.toggle('mueve', e.target.value !== fu.dataset.antes); fu.querySelector('.s-err').textContent = ''; }
  const r = e.target.closest?.('[data-resp-n],[data-resp-t]'); if (r) guardarResp(r.dataset.respN || r.dataset.respT);
  const a = e.target.closest?.('[data-area-conv]'); if (a) fetch('api/conversacion/area', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: a.dataset.areaConv, area: a.value }) }).then(() => cargar({ quieto: true })).catch(() => {});
});
document.addEventListener('input', (e) => { if (S.vista === 'c') MV.alEscribir(e); });
document.addEventListener('toggle', (e) => { if (e.target.classList?.contains('dinero')) S.dineroAbierto = e.target.open; }, true);
document.addEventListener('submit', (e) => { const f = e.target.closest('.s-upd'); if (f) { e.preventDefault(); guardarUpd(f); } const n = e.target.closest('.s-nueva'); if (n) { e.preventDefault(); guardarNueva(n); } });
document.addEventListener('keydown', (e) => { const el = e.target.closest?.('[data-nota]'); if (el && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); el.blur(); } });
function repintarVentas() { const y = scrollY; pintarVentas(S.datos); dibujar(); scrollTo(0, y); }

$('#hoy').addEventListener('click', () => ir(S.vista, hoyLocal()));
$('#recargar').addEventListener('click', () => cargar());
$('#nueva-arriba').addEventListener('click', () => abrirNueva(S.fecha >= hoyLocal() ? S.fecha : hoyLocal()));
$('#recargar2').addEventListener('click', () => cargar());
addEventListener('hashchange', () => {
  const antes = S.vista, dias = S.dias, clv = clave(); leerRuta();
  if (antes !== S.vista) S.datos = null; if (clv !== clave()) scrollTo(0, 0); armazon();
  if (S.vista === 'c' && antes === 'c' && dias === S.dias && S.datos) { pintar(); cargar({ quieto: true }); } else cargar();
});
let redibujo = 0;
addEventListener('resize', () => { clearTimeout(redibujo); redibujo = setTimeout(dibujar, 150); });
// Keep the screen fresh while it is being looked at: every five minutes, and when coming back to the tab.
// Reservas follows the floor (who arrived, who is late). While the restaurant serves (growth reads OpenTable every five
// minutes from 9:00 to 20:00, San Miguel time) and the week on screen is this one, it reads again every two minutes;
// any other time or screen, every five.
const cadaCuanto = () => { const m = ahoraMin(), d = S.datos; return S.vista === 'r' && m >= 9 * 60 && m < 20 * 60 && d?.desde <= HOY && HOY <= d?.hasta ? 110_000 : 290_000; };
setInterval(() => { if (!document.hidden && Date.now() - S.cargado > cadaCuanto()) cargar({ quieto: true }); }, 60_000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - S.cargado > 120_000) cargar({ quieto: true }); });

leerRuta(); armazon(); cargar();

// Offline: the service worker keeps the last copy of the app and of each screen (sw.js).
window.__pulsoRecargar = () => cargar({ quieto: true });            // offline.js: the outbox just went out
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
addEventListener('online', () => cargar({ quieto: true }));

// Reservas lives in its own module (public/reservas.js): one day at a time, with what to know pulled to the top.
const repintarR = () => { const y = scrollY; pintar(); scrollTo(0, y); };
const RV = crearReservas({ esc, num, cuantos, pesos, IC, pf, sumar, DIAS, DIA_C, MESES, mayus, fLargo, hace, S, estadoDe, nombreDe, telDe, mensajeConfirmar, notaCorta,
  lineaMesas, GRANDE, TIPOS_R, tipoReserva, ocupacion, mesasDe, avisosCerrados, minDelDia, RESET_MESA, MES_C, ORIGEN_C, EXP_C, minutosDe, ahoraMin, duracion, ruta, ir, hoyLocal, api: (c) => api(c), avisoC, hoja, ligaCorreo, atrCorreo, repintar: () => { const y = scrollY; pintar(); scrollTo(0, Math.min(y, 400)); } });

// Mensajes' Bandeja and Equipos live in public/mensajes.js; a team's list and Tito's page are painted here.
const MV = crearMensajes({ esc, num, cuantos, IC, S, EQUIPO, PIPELINE, CERRADO_C, fuenteTxt, mxn, mxnCorto, avisoC, avisoDeshacer, corto, menuDueno, cerrarMenus, fechaDe, horaDe, fLargo, fCorto, mayus, hoyLocal, sumar, ESTADO_TXT, opcionesEtapa, etapaTxt,
  cargar: (o) => cargar(o), repintar: () => repintarConv() });

// Reseñas lives in its own module (public/resenas.js); it paints with the same pieces as the rest of the app.
const R = crearResenas({ esc, num, cuantos, hace, IC, figura, tabla, columnas, MESES, MES_C, mayus, S, cargar: (o) => cargar(o), api, avisoDeshacer: (t, f) => avisoDeshacer(t, f), repintar: () => { const y = scrollY; pintar(); scrollTo(0, y); } });
