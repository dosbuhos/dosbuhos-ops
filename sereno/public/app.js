// Sereno's page. Everything it shows comes from /api/* (read-only). One view at a time, chosen by the address
// (#/ahora, #/pronostico, #/satelite, #/historial/…, #/vinedo, #/datos); each view is a module in vistas/.
import { el, tiene, hhmm, isoDe, medianoche, sumarDias, fechaDe, enF, ponerUnidad } from './lib/fmt.js';
import { sol, diaSolar, cieloDespejado } from './lib/astro.js';

const $ = (id) => document.getElementById(id);
const VISTAS = { ahora: () => import('./vistas/ahora.js'), pronostico: () => import('./vistas/pronostico.js'), satelite: () => import('./vistas/satelite.js'), historial: () => import('./vistas/historial.js'), vinedo: () => import('./vistas/vinedo.js'), datos: () => import('./vistas/datos.js') };

/** What has been read. A view asks for what it needs with ctx.pedir(); answers are kept until the next refresh. */
export const S = { e: null, estaciones: [], estado: null, ahora: null, cache: new Map(), vista: null, modulo: null, partes: [] };
const api = async (ruta) => { const r = await fetch(`api/${ruta}`, { cache: 'no-store' }); if (!r.ok) throw new Error(`api ${ruta}: ${r.status}`); return r.json(); };
const conE = (ruta) => `${ruta}${ruta.includes('?') ? '&' : '?'}e=${encodeURIComponent(S.e)}`;
/** A request, remembered: asking twice for the same thing waits for the same answer. */
function pedir(ruta) {
  if (!S.cache.has(ruta)) S.cache.set(ruta, api(conE(ruta)).catch((e) => { S.cache.delete(ruta); throw e; }));
  return S.cache.get(ruta);
}

// ---- Day and night ----
function sitio() { const e = S.estaciones.find((x) => x.id === S.e); return e && tiene(e.lat) ? e : null; }
// The server's clock, not the phone's: a phone set to another zone or a wrong hour still gets the station's sky.
const reloj = () => S.ahora?.ahora || Date.now() / 1000;
function temaDelSol() { const e = sitio(); if (!e) return null; return sol(reloj(), e.lat, e.lon).alt > -3 ? 'dia' : 'noche'; }
function elegido() { try { const g = JSON.parse(localStorage.getItem('sereno-tema') || 'null'); return g && g.hasta > reloj() ? g.tema : null; } catch { return null; } }
function ponerTema() {
  const t = elegido() || temaDelSol() || document.documentElement.dataset.tema, cambio = document.documentElement.dataset.tema !== t;
  document.documentElement.dataset.tema = t;
  $('tema-color').setAttribute('content', t === 'dia' ? '#f3f4f8' : '#0c1027');
  return cambio;
}
// Celsius or Fahrenheit: one tap switches every number and chart on the page.
function ponerBotonUnidad() { const b = $('unidad'), f = enF(); b.textContent = f ? '°F' : '°C'; b.setAttribute('aria-label', f ? 'Cambiar a grados Celsius' : 'Cambiar a grados Fahrenheit'); }
ponerBotonUnidad();
$('unidad').addEventListener('click', () => { ponerUnidad(enF() ? 'C' : 'F'); ponerBotonUnidad(); pintar(); });
$('tema').addEventListener('click', () => {
  // The choice holds until the sun next rises or sets; after that the page follows the sun again.
  const otro = document.documentElement.dataset.tema === 'dia' ? 'noche' : 'dia', e = sitio(), ahora = reloj();
  let hasta = ahora + 12 * 3600;
  if (e) { const m = medianoche(isoDe(ahora)), ev = [diaSolar(m, e.lat, e.lon), diaSolar(m + 86_400, e.lat, e.lon)].flatMap((d) => [d.salida, d.puesta]).filter((t) => t && t > ahora + 600); if (ev.length) hasta = ev[0]; }
  try { if (otro === temaDelSol()) localStorage.removeItem('sereno-tema'); else localStorage.setItem('sereno-tema', JSON.stringify({ tema: otro, hasta })); } catch { /* private mode: the choice lasts until reload */ }
  document.documentElement.dataset.tema = otro; ponerTema(); pintar();
});

// ---- The readout that follows the pointer ----
const globo = $('globo');
export function mostrarGlobo(titulo, filas, x, y, sub = '') {
  globo.replaceChildren(el('div', { class: 't' }, titulo, sub ? el('small', { text: sub }) : null), ...filas.filter(Boolean).map((f) => el('div', { class: 'f' }, f.clase ? el('i', { class: f.clase }) : f.color ? el('i', { class: 'c-temp', style: `border-color:${f.color}` }) : null, el('b', { text: f.valor }), f.et ? el('span', { text: f.et }) : null)));
  globo.hidden = false;
  const r = globo.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight;
  let gx = x + 14, gy = y - r.height - 12;
  if (gx + r.width > vw - 8) gx = x - r.width - 14;
  if (gx < 8) gx = Math.max(8, Math.min(vw - r.width - 8, x - r.width / 2));
  if (gy < 8) gy = Math.min(vh - r.height - 8, y + 18);
  globo.style.left = `${Math.round(gx)}px`; globo.style.top = `${Math.round(gy)}px`;
}
export const quitarGlobo = () => { globo.hidden = true; };
// Any mark drawn with class "toque" carries its own readout: data-t is the title, data-s the lines ("value|label").
const filasDe = (s) => String(s || '').split('\n').filter(Boolean).map((linea) => { const [valor, et, clase] = linea.split('|'); return { valor, et, clase: clase && !clase.startsWith('#') ? clase : null, color: clase && clase.startsWith('#') ? clase : null }; });
function alToque(ev) {
  const t = ev.target.closest?.('.toque');
  if (!t) return;
  const r = t.getBoundingClientRect(), teclado = ev.type === 'focusin';
  mostrarGlobo(t.dataset.t, filasDe(t.dataset.s), teclado ? r.left + r.width / 2 : ev.clientX, teclado ? r.top + 8 : ev.clientY);
}
document.addEventListener('pointerover', alToque);
document.addEventListener('pointermove', (ev) => { if (ev.target.closest?.('.toque')) alToque(ev); });
document.addEventListener('focusin', alToque);
document.addEventListener('pointerout', (ev) => { if (ev.target.closest?.('.toque') && ev.pointerType === 'mouse') quitarGlobo(); });
document.addEventListener('focusout', (ev) => { if (ev.target.closest?.('.toque, .zona')) quitarGlobo(); });
document.addEventListener('pointerdown', (ev) => { if (!ev.target.closest?.('.toque, .zona')) quitarGlobo(); });
window.addEventListener('scroll', quitarGlobo, { passive: true });

// ---- What a view can lean on ----
const INICIO_MES = [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];
export const indiceDia = (iso) => INICIO_MES[Number(iso.slice(5, 7)) - 1] + Number(iso.slice(8, 10)) - 1;
/** The station's offset from the area's climate on a given day of the year, read between the middles of the months. */
function desfase(lista, i) {
  if (!lista || !lista.some(tiene)) return 0;
  const medio = INICIO_MES.map((d, m) => d + (m === 1 ? 14.5 : 15)), val = (m) => { for (let k = 0; k < 12; k++) { const a = lista[(m + k) % 12], b = lista[(m - k + 12) % 12]; if (tiene(a)) return a; if (tiene(b)) return b; } return 0; };
  let m = medio.findIndex((x) => x > i); if (m < 0) m = 12;
  const a = (m + 11) % 12, b = m % 12, xa = medio[a] - (m === 0 ? 366 : 0), xb = medio[b] + (m === 12 ? 366 : 0);
  return val(a) + ((val(b) - val(a)) * (i - xa)) / (xb - xa);
}
/** What is normal for a date at the station: the area's 1991–2020 figures moved by the station's own offset. null until the climate is in. */
export function normalDe(clima, iso) {
  const c = clima?.clima; if (!c) return null;
  const i = indiceDia(iso), dx = desfase(clima.ajuste?.tmax, i), dn = desfase(clima.ajuste?.tmin, i), r = (v, d) => (tiene(v) ? Math.round((v + d) * 10) / 10 : null);
  return { max: r(c.dia.tmax[i], dx), min: r(c.dia.tmin[i], dn), max10: r(c.dia.tmax10[i], dx), max90: r(c.dia.tmax90[i], dx), min10: r(c.dia.tmin10[i], dn), min90: r(c.dia.tmin90[i], dn),
    recMax: r(c.dia.recMax[i], dx), recMaxA: c.dia.recMaxA[i], recMin: r(c.dia.recMin[i], dn), recMinA: c.dia.recMinA[i], lluvia: c.dia.lluvia[i], acum: c.dia.acum[i], prob: c.dia.plluvia[i] };
}
/**
 * How cloudy it was (or should be) at a moment, 0 clear to 1 overcast: by day, the sunlight the station measured
 * against a cloudless sky's; ahead of now, the forecast's cloud cover. null when neither says.
 */
export function hacerNubes(serie, pron, e, k = 1) {
  const medidos = (serie?.puntos || []).filter((p) => tiene(p[11])), futuros = (pron?.horas?.filas || []).filter((h) => tiene(h[13]));
  const cerca = (lista, t, tol) => { let a = 0, b = lista.length - 1; if (b < 0) return null; while (b - a > 1) { const m = (a + b) >> 1; if (lista[m][0] < t) a = m; else b = m; } const p = Math.abs(lista[a][0] - t) <= Math.abs(lista[b][0] - t) ? lista[a] : lista[b]; return Math.abs(p[0] - t) <= tol ? p : null; };
  return (t) => {
    const ahora = S.ahora?.ahora || Date.now() / 1000;
    if (t <= ahora + 600 && e) { const alt = sol(t, e.lat, e.lon).alt, p = alt > 10 ? cerca(medidos, t, 1200) : null; if (p) return Math.max(0, Math.min(1, 1 - p[11] / (cieloDespejado(alt, e.elev_m || e.elev || 0) * k) + 0.06) * 1.15 - 0.06); }
    const f = cerca(futuros, t, 3.2 * 3600); return f ? f[13] / 100 : null;
  };
}
export const ctx = { S, pedir, normalDe, hacerNubes, mostrarGlobo, quitarGlobo, sitio, ir: (ruta) => { location.hash = `#/${ruta}`; }, repintar: () => pintar() };

// ---- Loading and drawing ----
async function cargarBase() {
  const est = await api('estado');
  S.estado = est; S.estaciones = est.estaciones;
  if (!S.e || !est.estaciones.some((x) => x.id === S.e)) S.e = (est.estaciones.find((x) => x.activa) || est.estaciones[0])?.id || null;
  S.ahora = S.e ? await api(conE('ahora')) : null;
  const donde = $('donde'), e = est.estaciones.find((x) => x.id === S.e), varias = est.estaciones.length > 1;
  if (varias && donde.tagName !== 'SELECT') { const sel = el('select', { class: 'donde', id: 'donde', 'aria-label': 'Estación' }); donde.replaceWith(sel); sel.addEventListener('change', () => { S.e = sel.value; S.cache.clear(); todo(); }); }
  if (varias) $('donde').replaceChildren(...est.estaciones.map((x) => el('option', { value: x.id, selected: x.id === S.e, text: x.nombre })));
  else $('donde').replaceChildren(el('b', { text: e?.nombre || '' }), S.ahora ? el('span', {}, el('span', { class: 'lugar', text: 'San Miguel de Allende · ' }), hhmm(S.ahora.ahora)) : '');
  ponerTema();
}
function ruta() { const [vista = 'ahora', ...partes] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean); return { vista: VISTAS[vista] ? vista : 'ahora', partes }; }
let turno = 0;
async function pintar() {
  const { vista, partes } = ruta(), caja = $('vista'), mio = ++turno, nueva = vista !== S.vista;
  document.querySelectorAll('#pestanas a').forEach((a) => { if (a.dataset.v === vista) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (nueva) { S.modulo?.salir?.(); quitarGlobo(); }
  try {
    const m = await VISTAS[vista]();
    if (mio !== turno) return;
    if (nueva) { caja.replaceChildren(el('p', { class: 'vacio', text: 'Un momento…' })); window.scrollTo(0, 0); }
    S.vista = vista; S.modulo = m; S.partes = partes;
    if (!S.e) { caja.replaceChildren(el('p', { class: 'vacio', text: 'Todavía no hay ninguna estación dada de alta.' })); return; }
    await m.pintar(caja, ctx, partes, () => mio === turno);
  } catch (e) {
    console.error(e);
    if (mio === turno) caja.replaceChildren(el('p', { class: 'vacio', text: 'No se pudo leer Sereno. Revisa tu conexión y vuelve a intentar.' }));
  }
}
async function todo() {
  const boton = $('recargar'); boton.classList.add('girando');
  try { S.cache.clear(); await cargarBase(); await pintar(); } catch (e) { console.error(e); $('vista').replaceChildren(el('p', { class: 'vacio', text: 'No se pudo leer Sereno. Revisa tu conexión y vuelve a intentar.' })); }
  boton.classList.remove('girando');
}
$('recargar').addEventListener('click', todo);
window.addEventListener('hashchange', pintar);

// Charts are drawn at their container's width: draw again when it changes.
let anchoPrevio = window.innerWidth, espera = null;
window.addEventListener('resize', () => { if (window.innerWidth === anchoPrevio) return; anchoPrevio = window.innerWidth; clearTimeout(espera); espera = setTimeout(pintar, 180); });

// Fresh without asking, while the page is in view: the reading every minute, everything else every five.
let vuelta = 0;
setInterval(async () => {
  if (document.hidden || !S.e) return;
  vuelta++;
  try { if (vuelta % 5 === 0) S.cache.clear(); await cargarBase(); if (S.vista === 'ahora' || vuelta % 5 === 0) { if (!S.modulo?.quieto?.()) await pintar(); } } catch (e) { console.error(e); }
}, 60_000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.e) cargarBase().then(() => (S.vista === 'ahora' ? pintar() : null)).catch(console.error); });

todo();
export { sumarDias, fechaDe };
