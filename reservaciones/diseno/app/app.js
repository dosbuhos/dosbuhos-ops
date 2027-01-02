// The new Pulso. It is painted by the code that drew the approved frames (the kit, bundled by ../kit/empaca.mjs), so a
import { montarEntrenar } from './tito-entrenar.js';
// screen cannot drift from its drawing by being typed again: dia.js builds the pages from the answers of /api/semana,
// /api/mes and /api/ventas, and adaptar.js turns one into the other. ../publica.mjs copies this file and its neighbours
// to ../../public/n/, where the Worker serves them.
// A screen is here once it runs on real data. Today those are the three Reservas pages (Día, Semana, Meses), of
// Ventas the week with its four reports (the summary, Productos y vino, Horas, Huéspedes), and Reseñas (the list with
// the review and its reply, and Qué dicen); every other screen (the periods of Ventas other than the week, Mensajes,
// CRM) still opens in the app before the redesign, at antes, with its real data.
// Routes (the hash):
//   #/reservas[/<date>][/mesas][/t/<tab>][/v/<type>][/r/<confirmation>][/resumen]   the day page (tab: porllegar, enmesa,
//                                                     atendidas, canceladas; type: restaurante, visita, cata, picnic)
//   #/reservas/semana[/<date>]                                 two weeks, from the week that holds the date (today's)
//   #/reservas/meses[/<YYYY-MM>]                               one month (the current one)
//   #/ventas                         the latest week with something sold (owners only)
//   #/ventas/semana[/<date>]         the week that holds the date (the week in course)
//   #/ventas/productos[/semana[/<date>]][/piezas][/todos][/vinos]   that week's Productos y vino: the table by pieces,
//                                                              every product the answer lists, every wine label
//   #/ventas/horas[/semana[/<date>]], #/ventas/huespedes[/semana[/<date>]]   that week's Horas and Huéspedes
//   #/resenas[/365|/todo][/porresponder|/respondidas][/f/<filter>][/r/<id>]   the reviews of the last 90 days (or 12
//                                    months, or all), a tab, a filter (cinco, cuatro, bajas, comentario, nombran) and
//                                    the review open (on the phone, its sheet)
//   #/resenas/dicen[/365|/todo]      what they say
//   #r/..., #v/..., #c/..., #e/...   addresses of the app before the redesign (links already sent): passed on to it
//   #/marco/<frame>, #/dia/<view>[/<file>]   only on this machine: one reference frame as it is, and the day page built
//                                            from <file>.json next to this file. What ../comparar opens to compare.
// pulso.css fences a few rules by section and view, so <body> names both.
const tel = matchMedia('(max-width: 699px)'), app = document.getElementById('app');
const AQUI = new URL('.', import.meta.url), ANTES = 'antes', RID = '1258120', EN_CASA = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);
// what a test waits for: the page asked for is on screen
const listo = () => { document.documentElement.dataset.listo = location.hash; };
// where each section that is not connected yet lives in the app before the redesign
// a section with no page of its own: the CRM is Mensajes' Equipos (it used to open the previous app)
const SECCION_NUEVA = { crm: '#/mensajes/equipos' };
// A no-login list link (/s/<token>, src/lista-publica.js listaApp): this same page, set to that link's list. Only the
// conversations: no other section, no team chips, and every change carries the name picked on this phone.
const LISTA = window.PULSO_LISTA || null;
const QUIEN_K = 'pulso-quien';
const quienSoy = () => { if (LISTA && LISTA.yo) return LISTA.yo; try { return localStorage.getItem(QUIEN_K) || ''; } catch { return ''; } };
const conQuien = (cuerpo) => (LISTA ? { ...cuerpo, quien: quienSoy() } : cuerpo);

// ---- who is asking and the week's answer ----
const semanas = new Map(); let yo = null;
/** The week that holds `d` (today's when none is given). Kept for a minute under each of its days, so moving between
 *  them asks once. `viejaVale`: the page reading again by itself takes the last answer when this read fails, so what is
 *  on screen stays; a session that ended is never covered up that way. */
async function semana(d, viejaVale) {
  const k = d || '', c = semanas.get(k); if (c && Date.now() - c.t < 60_000) return c.r;
  try {
    const r = await pedir(`api/semana${d ? `?d=${d}` : ''}`), g = { r, t: Date.now() };
    semanas.set(k, g); for (const x of r.dias || []) semanas.set(x.fecha, g); if (r.desde <= r.hoy && r.hoy <= r.hasta) semanas.set('', g);
    return r;
  } catch (e) { if (viejaVale && c && !e.sesion) return c.r; throw e; }
}
/** One answer of the API. Signed out, the Worker says 401, and the Hub answers any address with its sign-in page (a 200
 *  that is not JSON): both are a session that ended. */
async function pedir(ruta) {
  const res = await fetch(new URL(ruta, document.baseURI), { headers: { accept: 'application/json' } });
  if (res.status === 401 || (res.ok && !(res.headers.get('content-type') || '').includes('json'))) throw Object.assign(new Error('sin sesión'), { sesion: true });
  if (!res.ok) throw Object.assign(new Error(`${ruta} ${res.status}`), { status: res.status });
  const r = await res.json(); if (r.yo) yo = r.yo;
  return r;
}
/** The month `m` (YYYY-MM; the current one when none is given), kept for a minute like a week. */
const mesesLeidos = new Map();
async function mesDe(m, viejaVale) {
  const k = m || '', c = mesesLeidos.get(k); if (c && Date.now() - c.t < 60_000) return c.r;
  try {
    const r = await pedir(`api/mes${m ? `?m=${m}` : ''}`), g = { r, t: Date.now() };
    mesesLeidos.set(k, g); mesesLeidos.set(r.mes, g); if (r.mes === String(r.hoy).slice(0, 7)) mesesLeidos.set('', g);
    return r;
  } catch (e) { if (viejaVale && c && !e.sesion) return c.r; throw e; }
}
// Sales are the owners' (the API says who): nobody else is offered Ventas.
const conVentas = () => !!(yo && yo.ventas);
/** The sales of the week that holds `d` (the week in course when none is given), kept for a minute under its Monday. */
const ventasLeidas = new Map();
async function ventasDe(d, viejaVale, periodo = 'semana') {
  const k = `${periodo}:${d ? (periodo === 'semana' ? lunesDe(d) : periodo === 'mes' ? `${d.slice(0, 7)}-01` : periodo === 'anio' ? `${d.slice(0, 4)}-01-01` : d) : ''}`, c = ventasLeidas.get(k);
  if (c && Date.now() - c.t < 60_000) return c.r;
  try {
    const r = await pedir(`api/ventas?p=${periodo}${d ? `&d=${d}` : ''}`), g = { r, t: Date.now() };
    ventasLeidas.set(k, g); ventasLeidas.set(`${periodo}:${r.desde}`, g); if (r.desde <= r.hoy && r.hoy <= r.hasta) ventasLeidas.set(`${periodo}:`, g);
    return r;
  } catch (e) { if (viejaVale && c && !e.sesion) return c.r; throw e; }
}

// ---- what is on screen ----
let estado = { tipo: '' }, ultima = '';
const guardado = new Map();                                     // where a list was left when a sheet opened over it
const ir = (h) => { if (location.hash === h) pintar(); else location.hash = h; };
/** Puts a page on screen. `clave` names the page apart from what is selected on it: painted again, a page stays where it
 *  was scrolled; coming back from a sheet, a list returns to where it was left; any other page starts at the top. */
function poner(seccion, vista, html, clave = '') {
  const y = clave && clave === ultima ? scrollY : guardado.get(clave) || 0; guardado.delete(clave);
  document.body.className = `s-${seccion} v-${vista}`; app.innerHTML = html;
  if (!conVentas()) for (const a of app.querySelectorAll('nav[aria-label="Secciones"] a[href="#ventas"]')) a.remove();
  conProgramas(seccion); conAviso(seccion); conToques();
  ultima = clave; scrollTo(0, y); if (tel.matches) { aSuTamano(); hojasQueCierran(); } listo();
}

// ---- The phone's screens fit it, and its sheets close without their X (Eric, 2 Jan 2027: on Melanie's phone the page
// stayed zoomed in past the right edge, the X out of sight, and pulling the handle did nothing) ----
/** A screen opens at the phone's own size: a zoom left over from pinching is undone (the viewport is told once not to
 *  go past 1, then let go, so pinching still works on the new screen). */
function aSuTamano() {
  const vv = window.visualViewport, m = document.querySelector('meta[name="viewport"]');
  if (!vv || !m || vv.scale <= 1.01) return;
  const c = m.getAttribute('content'); m.setAttribute('content', `${c}, maximum-scale=1`); setTimeout(() => m.setAttribute('content', c), 350);
}
/** A sheet (a booking, a message, a review) closes by its X, by a tap on the dimmed page above it, or by pulling its top
 *  (the handle and the X's row) down; a short pull springs back. Each one ends in its own X, so the page closes it as it
 *  always has. */
function hojasQueCierran() {
  for (const h of app.querySelectorAll(deClase('hj'))) {
    const x = [...h.querySelectorAll('button[aria-label="Cerrar"]')].find((b) => b.closest(deClase('hj')) === h); if (!x) continue;
    const cerrar = () => x.click(), f = h.previousElementSibling;
    if (f && esDeClase(f, 'fondo')) { f.style.cursor = 'pointer'; f.addEventListener('click', cerrar); }
    const zona = [...h.querySelectorAll(`${deClase('asa')}, ${deClase('hj-x')}`)].filter((z) => z.closest(deClase('hj')) === h);
    for (const z of zona) z.style.touchAction = 'none';
    let y0 = null, dy = 0;
    const suelta = (cierra) => { if (y0 === null) return; y0 = null; h.style.transition = 'transform .18s ease-out';
      if (cierra) { h.style.transform = `translateY(${innerHeight}px)`; setTimeout(cerrar, 160); } else h.style.transform = ''; };
    h.addEventListener('pointerdown', (e) => { if (e.button > 0 || e.target.closest('button, a') || !zona.some((z) => z.contains(e.target))) return;
      y0 = e.clientY; dy = 0; h.style.transition = 'none'; try { h.setPointerCapture(e.pointerId); } catch { /* the pointer is gone */ } });
    h.addEventListener('pointermove', (e) => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); h.style.transform = dy ? `translateY(${dy}px)` : ''; });
    h.addEventListener('pointerup', () => suelta(dy > 70));
    h.addEventListener('pointercancel', () => suelta(false));
  }
}
const fuera = (titulo, texto) => { document.body.className = 's-reservas v-espera'; ultima = '';
  app.innerHTML = `<div style="min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 24px; background: #f6f4ee; color: #1c1a18; font: 16px/1.45 Archivo, system-ui, sans-serif; text-align: center"><strong style="font-size: 18px">${titulo}</strong>${texto}</div>`; listo(); };

// what a page that could not read says: the session ended (sign in again), or the read failed (try again, or the old app)
function noCargo(e, que = 'las reservaciones', vieja = ANTES) { const liga = 'style="color: #0a6f7c; font-weight: 650"';
  if (e.sesion) fuera('Tu sesión terminó', `<span>Vuelve a entrar para ver ${que}.</span><span><a href="./" data-entrar ${liga}>Volver a entrar</a></span>`);
  else fuera(`No se pudieron cargar ${que}`, `<span>Revisa la conexión y vuelve a intentar.</span><span><a href="${location.hash || '#/reservas'}" data-reintentar ${liga}>Reintentar</a></span>`); }
const masDias = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const lunesDe = (f) => masDias(f, -((new Date(`${f}T12:00:00Z`).getUTCDay() + 6) % 7));

// ---- the Reservas day page ----
const FECHA = /^\d{4}-\d\d-\d\d$/;
// the day list's tabs and visit types, as the address writes them and as the page names them
const PESTANA_DIA = { porresolver: 'Por resolver', porllegar: 'Por llegar', enmesa: 'En mesa', atendidas: 'Atendidas', canceladas: 'Canceladas' }, TIPOS_DIA = { restaurante: 'Restaurante', visita: 'Visita guiada', cata: 'Degustación', picnic: 'Picnic' };
const rutaDia = (c = {}) => { const e = { ...estado, ...c };
  return `#/reservas/${e.fecha}${e.vista === 'mesas' ? '/mesas' : ''}${e.pestana ? `/t/${e.pestana}` : ''}${e.vtipo ? `/v/${e.vtipo}` : ''}${e.sel ? `/r/${e.sel}` : ''}${e.hoja ? `/${e.hoja}` : ''}`; };
async function dia(resto, calla) {
  let fecha = null, vista = 'lista', sel = null, hoja = null, pestana = '', tipo = '';
  for (let i = 0; i < resto.length; i++) { const x = resto[i]; if (FECHA.test(x)) fecha = x; else if (x === 'mesas') vista = 'mesas'; else if (x === 'r') sel = resto[++i] || null; else if (x === 'resumen') hoja = 'resumen';
    else if (x === 't' && PESTANA_DIA[resto[i + 1]]) pestana = resto[++i]; else if (x === 'v' && TIPOS_DIA[resto[i + 1]]) tipo = resto[++i]; }
  const pedido = location.hash; if (!app.firstChild) fuera('Pulso', '<span>Cargando las reservaciones…</span>');
  let r, partes;
  // The page's own two-minute read failing with the day on screen keeps the day: the last answer, at the time it is now,
  // so "leído hace" says how old it is (semana(…, calla)). A person who asked for a page is told it did not load.
  try { [r, ...partes] = await Promise.all([semana(fecha, calla && estado.tipo === 'dia'), import('./dia.js'), import('./adaptar.js')]); }
  catch (e) { if (location.hash === pedido) noCargo(e); return; }
  if (location.hash !== pedido) return;                          // another page was asked for while this one loaded
  const [{ construir }, { adaptar }] = partes;
  try {
    const t = tel.matches, datos = adaptar(r, { fecha: fecha || r.hoy, ahora: Date.now(), seleccion: sel, ...(sel ? { seleccionTel: sel } : {}) });
    // the tab and the visit type picked; on the computer the service summary opens in the panel
    datos.LISTA = { pestana: PESTANA_DIA[pestana] || 'Todas', tipo, resumen: !t && hoja === 'resumen' };
    const p = construir(datos);
    // a day that is not a today with bookings has its own page (closed today, ahead, already served, nobody booked)
    const marco = t ? (sel ? 'Hibrido-tel-ficha' : hoja ? 'Hibrido-tel-resumen' : p.otroDia ? 'Dia-tel' : 'Hibrido-tel-reservas') : p.otroDia ? 'Dia-pc' : vista === 'mesas' ? 'Hibrido-reservas-mesas' : 'Hibrido-reservas';
    // the phone's summary page has every group open: what "Mandar al equipo" and "Imprimir" use on both screens
    estado = { tipo: 'dia', r, datos, fecha: datos.DIA, vista, sel, hoja, pestana, vtipo: tipo, resumen: p.vistas['Hibrido-tel-resumen'] || '' };
    poner('reservas', marco.startsWith('Dia-') ? `Dia-${t ? 'tel-' : ''}${p.otroDia}` : marco.replace('Hibrido-', ''), p.vistas[marco], `dia ${datos.DIA} ${marco}`);
    arreglarDia();
  } catch (e) {
    // a day the page cannot draw must never leave a blank screen: say so, and the app before the redesign has the same day
    console.error('Pulso: el día no se pudo pintar', e);
    fuera('Esta página no se pudo mostrar', `<span>Algo falló al dibujar este día.</span><span><a href="${location.hash || '#/reservas'}" data-reintentar style="color: #0a6f7c; font-weight: 650">Reintentar</a></span>`);
  }
}

// ---- The service summary to the team (Eric, 20 Dec 2026: "Mandar al equipo" and "Imprimir" did nothing) ----
/** What the summary says, read from the phone's summary page of the day on screen. The drawing prefixes every class
 *  with its stylesheet's id ("u3-br-g"), so elements are found by the end of their class. */
const deClase = (n) => `[class*="-${n} "],[class$="-${n}"]`;
const esDeClase = (el, n) => !!el && [...el.classList].some((c) => c.endsWith(`-${n}`));
function resumenDelDia() {
  const t = document.createElement('template'); t.innerHTML = estado.resumen || '';
  const d = t.content.querySelector(deClase('p-doc')); if (!d) return null;
  const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const uno = (r, n) => r.querySelector(deClase(n)), todos = (r, n) => [...r.querySelectorAll(deClase(n))];
  const grupos = todos(d, 'br-g').map((g) => {
    // the arrivals by hour are drawn as bars; their label has the numbers ("13:00, 4; 14:00, 6")
    const hh = todos(g, 'hh').find((x) => x.hasAttribute('aria-label'));
    const horas = hh ? hh.getAttribute('aria-label').replace(/^[^:]*:\s*/, '').split(/;\s*/).map((x) => x.split(/,\s*/)).filter(([, n]) => Number(n) > 0).map(([h, n]) => `${h}: ${n}`) : [];
    const cab = uno(g, 'br-t'), titulo = cab ? [...cab.children].find((x) => x.localName === 'span' && !esDeClase(x, 'br-n')) : null;
    return { titulo: txt(titulo), n: txt(uno(g, 'br-n')), horas,
      filas: todos(g, 'br-f').map((f) => ({ quien: txt(uno(f, 'br-q')), dato: txt(uno(f, 'br-d')), nota: txt(uno(f, 'br-x')) })),
      notas: todos(g, 'br-x').filter((x) => x.localName === 'p').map(txt).filter(Boolean) };
  }).filter((g) => g.titulo);
  return { dia: txt(uno(d, 'p-tit')), clima: txt(uno(d, 'p-clima')), esperadas: txt(uno(d, 'van-n')), dice: txt(uno(d, 'dice')), grupos };
}
const filaResumen = (f) => `${f.quien}${f.dato ? `, ${f.dato}` : ''}${f.nota ? `. ${f.nota}` : ''}`;
/** As a WhatsApp message: bold headings, one line per guest. */
function textoResumen(r) {
  const l = [`*Resumen de servicio, ${r.dia}*`, r.clima, '', `*${r.esperadas} personas esperadas.* ${r.dice}`];
  for (const g of r.grupos) l.push('', `*${g.titulo}${g.n ? ` (${g.n})` : ''}*`, ...(g.horas.length ? [g.horas.join(' · ')] : []), ...g.filas.map((f) => `• ${filaResumen(f)}`), ...g.notas);
  return l.filter((x, i) => x !== '' || l[i - 1] !== '').join('\n').trim();
}
/** The phone layout opens the device's share sheet (the team's WhatsApp group is one tap away); the computer opens
 *  WhatsApp with the text. */
async function mandarResumen(r) {
  const texto = textoResumen(r);
  if (tel.matches && navigator.share) { try { await navigator.share({ text: texto }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  abrir(`https://wa.me/?text=${encodeURIComponent(texto)}`);
}
const escR = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** A clean page with only the summary, printed by the device (on the phone, "Guardar como PDF" or a printer). */
function imprimirResumen(r) {
  let caja = document.getElementById('impresion');
  if (!caja) {
    caja = document.createElement('div'); caja.id = 'impresion'; document.body.append(caja);
    const st = document.createElement('style');
    st.textContent = `#impresion { display: none; font: 11pt/1.45 Archivo, system-ui, sans-serif; color: #000 }
@media print { body.imprimiendo > :not(#impresion) { display: none !important } body.imprimiendo #impresion { display: block } @page { margin: 14mm } }
#impresion h1 { font: 600 18pt/1.2 'Bodoni Moda', Georgia, serif; margin: 0 0 4pt } #impresion h2 { font-size: 12pt; margin: 14pt 0 4pt; padding-bottom: 2pt; border-bottom: 1px solid #999; break-after: avoid }
#impresion ul { margin: 0; padding-left: 14pt } #impresion li { margin: 3pt 0; break-inside: avoid } #impresion p { margin: 3pt 0 }`;
    document.head.append(st);
  }
  caja.innerHTML = `<h1>Resumen de servicio, ${escR(r.dia)}</h1>${r.clima ? `<p>${escR(r.clima)}</p>` : ''}<p><b>${escR(r.esperadas)} personas esperadas.</b> ${escR(r.dice)}</p>`
    + r.grupos.map((g) => `<h2>${escR(g.titulo)}${g.n ? ` (${escR(g.n)})` : ''}</h2>${g.horas.length ? `<p>${escR(g.horas.join(' · '))}</p>` : ''}`
      + `${g.filas.length ? `<ul>${g.filas.map((f) => `<li><b>${escR(f.quien)}</b>${escR(filaResumen(f).slice(f.quien.length))}</li>`).join('')}</ul>` : ''}${g.notas.map((n) => `<p>${escR(n)}</p>`).join('')}`).join('');
  const fin = () => { document.body.classList.remove('imprimiendo'); removeEventListener('afterprint', fin); };
  document.body.classList.add('imprimiendo'); addEventListener('afterprint', fin);
  window.print();
}
/** The computer's summary folds "Ya pagaron en línea" and the US phones: pressed, the group opens with its people. */
function plegarResumen(b) {
  let g = b.parentElement; while (g && !esDeClase(g, 'br-g')) g = g.parentElement;
  if (!g) return;
  const id = b.classList[0], abierto = b.getAttribute('aria-expanded') === 'true', viejo = g.querySelector('[data-abierto]');
  if (viejo) viejo.remove();
  b.setAttribute('aria-expanded', String(!abierto));
  const flecha = b.querySelector(deClase('br-plc')); if (flecha) flecha.style.transform = abierto ? '' : 'rotate(180deg)';
  if (abierto) return;
  const r = resumenDelDia(), titulo = (b.querySelector(deClase('br-plt')) || b).textContent.trim(), x = r && r.grupos.find((y) => y.titulo === titulo);
  if (!x) return;
  // drawn with the panel's own classes, so the opened group looks like the others
  const c = (n) => `${id} ${id}-${n}`;
  const div = document.createElement('div'); div.dataset.abierto = '1';
  div.innerHTML = x.filas.map((f) => `<div class="${c('br-f')}"><div class="${c('br-1')}"><span class="${c('br-q')}">${escR(f.quien)}</span><span class="${c('br-d')} ${id}-tab">${escR(f.dato)}</span></div>${f.nota ? `<span class="${c('br-x')}">${escR(f.nota)}</span>` : ''}</div>`).join('')
    + x.notas.map((n) => `<p class="${c('br-x')}" style="padding-bottom: 10px">${escR(n)}</p>`).join('');
  g.append(div);
}

/** The day page's controls the drawing has and the data runs: the visit type pressed, the phone's Filtrar as a list. */
function arreglarDia() {
  // the key under the day's bar is drawn pressed by the kit (option B, 17 Dec 2026); only the old pills need painting
  for (const b of app.querySelectorAll('[role="group"][aria-label="Filtrar por a qué vienen"] button.tipo')) { const on = b.dataset.tipo === estado.vtipo;
    b.setAttribute('aria-pressed', String(on)); if (on) { b.style.background = '#1c1a18'; b.style.color = '#f6f4ee'; b.style.borderColor = '#1c1a18'; } }
  // the phone: search and Lista/Mesas do nothing yet and come off; Filtrar picks the visit type from the device's own list
  const buscar = app.querySelector('button[aria-label="Buscar huésped"]'); if (buscar) buscar.remove();
  quitar(app.querySelectorAll('[role="group"][aria-label="Cómo verlas"]'));
  const filtrar = [...app.querySelectorAll('main button')].find((b) => b.textContent.trim() === 'Filtrar');
  if (filtrar) { const s = document.createElement('select'), padre = filtrar.parentElement; s.setAttribute('aria-label', 'A qué vienen');
    s.innerHTML = `<option value="">Todas</option>${Object.entries(TIPOS_DIA).map(([k, t]) => `<option value="${k}"${k === estado.vtipo ? ' selected' : ''}>${t}</option>`).join('')}`;
    if (estado.vtipo) { filtrar.lastChild.textContent = TIPOS_DIA[estado.vtipo]; filtrar.style.background = '#1c1a18'; filtrar.style.color = '#f6f4ee'; filtrar.style.borderColor = '#1c1a18'; }
    if (getComputedStyle(padre).position === 'static') padre.style.position = 'relative';
    s.style.cssText = `position: absolute; left: ${filtrar.offsetLeft}px; top: ${filtrar.offsetTop}px; width: ${filtrar.offsetWidth}px; height: ${filtrar.offsetHeight}px; opacity: 0; cursor: pointer; font-size: 16px; border: 0`;
    filtrar.tabIndex = -1; filtrar.setAttribute('aria-hidden', 'true'); padre.append(s); s.addEventListener('change', () => ir(rutaDia({ vtipo: s.value, sel: null, hoja: null }))); }
}

/** Paints what the address asks for. `calla`: the page reading again by itself, not a person asking. */
// ---- the Semana page: the week that holds the date and the one after it ----
async function dosSemanas(resto, calla) {
  const fecha = resto.find((x) => FECHA.test(x)) || null, pedido = location.hash, quieto = calla && estado.tipo === 'semana'; if (!app.firstChild) fuera('Pulso', '<span>Cargando la semana…</span>');
  let a, b, actual, partes;
  try { [a, ...partes] = await Promise.all([semana(fecha, quieto), import('./dia.js'), import('./adaptar.js')]);
    // what waits on other days is said from today, so the week that has today is read too when the page shows others
    [b, actual] = await Promise.all([semana(a.siguiente, quieto), a.desde <= a.hoy && a.hoy <= a.hasta ? a : semana(null, quieto)]); }
  catch (e) { if (location.hash === pedido) noCargo(e); return; }
  if (location.hash !== pedido) return;
  const [{ construir }, { adaptar, adaptarSemanas }] = partes;
  try {
    const p = construir({ ...adaptar(actual, { fecha: actual.hoy, ahora: Date.now() }), ...adaptarSemanas([a, b], actual) }), marco = tel.matches ? 'Hibrido-tel-semana' : 'Hibrido-reservas-semana';
    estado = { tipo: 'semana', a, b, actual, hoy: actual.hoy };
    poner('reservas', marco.replace('Hibrido-', ''), p.vistas[marco], `semana ${a.desde} ${marco}`);
  } catch (e) {
    console.error('Pulso: la semana no se pudo pintar', e);
    fuera('Esta página no se pudo mostrar', `<span>Algo falló al dibujar esta semana.</span><span><a href="${location.hash || '#/reservas'}" data-reintentar style="color: #0a6f7c; font-weight: 650">Reintentar</a></span>`);
  }
}

// ---- the Meses page: one month ----
const MES = /^\d{4}-(0[1-9]|1[0-2])$/, mesMas = (m, n) => { const [y, x] = m.split('-').map(Number); return new Date(Date.UTC(y, x - 1 + n, 1)).toISOString().slice(0, 7); };
const MESES_ADELANTE = 12;                                      // how far ahead the arrows go: nothing is booked beyond
async function unMes(resto, calla) {
  const m = resto.find((x) => MES.test(x)) || null, pedido = location.hash, quieto = calla && estado.tipo === 'mes'; if (!app.firstChild) fuera('Pulso', '<span>Cargando el mes…</span>');
  let r, actual, partes;
  // the bar above the page is said from today, so the week that has today is read with the month
  try { [r, actual, ...partes] = await Promise.all([mesDe(m, quieto), semana(null, quieto), import('./dia.js'), import('./adaptar.js')]); }
  catch (e) { if (location.hash === pedido) noCargo(e); return; }
  if (location.hash !== pedido) return;
  // nobody counted the guests before the first month the answer names: an earlier month asked for is that one
  if (r.primero && r.mes < r.primero) { location.replace(`#/reservas/meses/${r.primero}`); return; }
  const [{ construir }, { adaptar, adaptarMes }] = partes;
  try {
    const p = construir({ ...adaptar(actual, { fecha: actual.hoy, ahora: Date.now() }), ...adaptarMes(r) }), marco = tel.matches ? 'Hibrido-tel-meses-2' : 'Hibrido-reservas-meses-2';
    estado = { tipo: 'mes', r, actual, hoy: r.hoy, t: Date.now() };
    poner('reservas', marco.replace('Hibrido-', ''), p.vistas[marco], `mes ${r.mes} ${marco}`);
    // a week's row opens that week: on the computer it is a table row, so it is given a place in the keyboard's order
    for (const f of app.querySelectorAll('tr[data-fecha]')) { f.tabIndex = 0; f.setAttribute('role', 'link'); f.style.cursor = 'pointer'; }
    // an arrow that leads nowhere is off: before the first counted month, and a year ahead
    const apaga = (rotulo, si) => { for (const b of app.querySelectorAll(`button[aria-label="${rotulo}"]`)) { b.disabled = si; b.style.opacity = si ? '.35' : ''; } };
    apaga('Mes anterior', !r.anterior); apaga('Mes siguiente', r.siguiente > mesMas(String(r.hoy).slice(0, 7), MESES_ADELANTE));
  } catch (e) {
    console.error('Pulso: el mes no se pudo pintar', e);
    fuera('Esta página no se pudo mostrar', `<span>Algo falló al dibujar el mes.</span><span><a href="${location.hash || '#/reservas'}" data-reintentar style="color: #0a6f7c; font-weight: 650">Reintentar</a></span>`);
  }
}

// ---- Ventas: one week, its summary and its reports ----
const VENTAS_ANTES = (periodo, fecha) => `${ANTES}#v/${periodo}/${fecha}`;
let alInicioDeLista = false;      // the next paint of Productos y vino starts at its list (set by "Ver solo los primeros 14")
// The week's reports that are connected, each with its page on the computer and on the phone. The summary is ''.
const INFORMES = { '': ['Hibrido-ventas', 'Hibrido-tel-ventas'], productos: ['Hibrido-ventas-productos', 'Hibrido-tel-ventas-productos'],
  horas: ['Hibrido-ventas-horas', 'Hibrido-tel-ventas-horas'], huespedes: ['Hibrido-ventas-huespedes', 'Hibrido-tel-ventas-huespedes'] };
// what a tab, a link of the summary or a row of the phone's "Ver más" names, and the report it is
const INFORME_DE = { Resumen: '', 'Productos y vino': 'productos', Horas: 'horas', 'Huéspedes': 'huespedes' };
/** The address of a Ventas page: what is on screen, with what `c` changes. periodo: the address names the period
 *  ("dia", "semana", "mes" or "anio", with a date or, without one, the one in course); bare, it is the latest day with
 *  something sold (Eric, 16 Dec 2026: Ventas opens on the day). piezas, todos and vinos are the product table's order,
 *  whether it shows every product listed, and whether the wine by label shows every label. */
const PERIODOS_V = ['dia', 'semana', 'mes', 'anio'];
const rutaVentas = (c = {}) => { const e = { informe: estado.informe || '', periodo: estado.periodoDicho || '', fecha: estado.fechaDicha || '', piezas: !!estado.piezas, todos: !!estado.todos, vinos: !!estado.vinos, ...c }, p = e.informe === 'productos';
  return `#/ventas${e.informe ? `/${e.informe}` : ''}${e.periodo ? `/${e.periodo}${e.fecha ? `/${e.fecha}` : ''}` : ''}${p && e.piezas ? '/piezas' : ''}${p && e.todos ? '/todos' : ''}${p && e.vinos ? '/vinos' : ''}`; };
/** The latest day with something sold, as far as `hoy`: today when a check closed or is open, else the last day of this
 *  week or the one before that sold. */
async function ultimoDiaConVenta(quieto) {
  const hoyR = await ventasDe('', quieto, 'dia');
  if ((hoyR.total && hoyR.total.cuentas) || (hoyR.abiertas && hoyR.abiertas.cuentas)) return hoyR.hoy;
  for (const d of ['', null]) { const w = await ventasDe(d === null ? masDiasV(hoyR.hoy, -7) : '', quieto, 'semana');
    const f = (w.serie || []).filter((x) => !x.futuro && x.fecha < hoyR.hoy && (x.cuentas || 0) > 0).map((x) => x.fecha).pop(); if (f) return f; }
  return hoyR.hoy;
}
const masDiasV = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
/** A day's arrow skips Mondays and Tuesdays: the restaurant is closed. */
const diaAbierto = (f, paso) => { let d = f; while ([1, 2].includes(new Date(`${d}T12:00:00Z`).getUTCDay())) d = masDiasV(d, paso); return d; };
async function ventasSemana(resto, calla) {
  const informe = resto[0] && resto[0] !== 'semana' && INFORMES[resto[0]] ? resto[0] : '', r1 = informe ? resto.slice(1) : resto, pedido = location.hash, quieto = calla && estado.tipo === 'ventas';
  const periodo = PERIODOS_V.includes(r1[0]) ? r1[0] : '', dicha = !!periodo, fecha = r1.find((x) => FECHA.test(x)) || null, deProductos = informe === 'productos', piezas = deProductos && r1.includes('piezas'), todos = deProductos && r1.includes('todos'), vinos = deProductos && r1.includes('vinos');
  if (yo && !conVentas()) { location.replace('#/reservas'); return; }         // sales are the owners'
  // an address this page does not have
  if (!r1.every((x, i) => (i === 0 && PERIODOS_V.includes(x)) || (dicha && i === 1 && FECHA.test(x)) || (deProductos && ['piezas', 'todos', 'vinos'].includes(x)))) { location.replace('#/ventas'); return; }
  if (!app.firstChild) fuera('Pulso', '<span>Cargando las ventas…</span>');
  const aqui = { tipo: 'ventas', informe, periodo: periodo || 'dia', periodoDicho: periodo, fechaDicha: fecha || '', piezas, todos, vinos };
  let r, antes, actual, partes;
  // the bar above the page is said from today, so the week of reservations that has today is read with the sales
  try {
    // The bare address is the latest day with something sold: today once a check closes or is open, else the last day
    // that sold (a closed Monday or Tuesday shows the Sunday before). "Hoy" asks for today by name and gets it.
    if (!periodo) { const f = await ultimoDiaConVenta(quieto); if (location.hash !== pedido) return; location.replace(rutaVentas({ informe, piezas, todos, vinos, periodo: 'dia', fecha: f })); return; }
    [r, actual, ...partes] = await Promise.all([ventasDe(fecha, quieto, periodo), semana(null, quieto), import('./dia.js'), import('./adaptar.js')]);
    if (location.hash !== pedido) return;
    if (r.desde > r.hoy) { location.replace(rutaVentas({ periodo, fecha: '' })); return; }            // a period that has not begun
    // before Parrot there are only each day's totals: those periods are in the app before the redesign
    // before Parrot only each day's totals exist (Wansoft): the page draws them; hours and products stay empty.
    if (!r.total || r.total.neto == null) { fuera('Sin ventas en este periodo', `<span>No hay ventas registradas para estas fechas.</span><span><a href="${rutaVentas({ periodo, fecha: '' })}" style="color: #0a6f7c; font-weight: 650">Ir a hoy</a></span>`); return; }
    // what each line is compared with, line by line: a week, the week before; a day, the same weekday a week before.
    // A month and a year compare only their totals (the API's own comparisons), so nothing more is read.
    const conQue = periodo === 'semana' ? r.anterior : periodo === 'dia' ? masDiasV(r.desde, -7) : null;
    antes = conQue ? await ventasDe(conQue, quieto, periodo).catch((e) => { if (e.sesion) throw e; return null; }) : null; }
  catch (e) { if (location.hash !== pedido) return; if (e.status === 403) location.replace('#/reservas'); else noCargo(e, 'las ventas'); return; }
  if (location.hash !== pedido) return;
  const [{ construir }, { adaptar, adaptarVentas }] = partes;
  try {
    const ahora = Date.now(), p = construir({ ...adaptar(actual, { fecha: actual.hoy, ahora }), ...adaptarVentas(r, antes, { ahora, orden: piezas ? 'piezas' : '', todos, vinos }) }), marco = INFORMES[informe][tel.matches ? 1 : 0];
    estado = { ...aqui, r, antes, actual, hoy: r.hoy, t: ahora };
    // changing the table's order, or how much of it shows, is the same page: it stays where it was scrolled. Back to
    // the first fourteen from far down a long list, the page goes to where the list begins.
    poner('ventas', marco.replace('Hibrido-', ''), p.vistas[marco], `ventas ${informe} ${periodo} ${r.desde} ${marco}`);
    if (alInicioDeLista) { alInicioDeLista = false; const l = app.querySelector('section[aria-label="Productos"]'); if (l) scrollTo(0, Math.max(0, Math.round(l.getBoundingClientRect().top + scrollY) - 72)); }
    // "Comparar con" and "Descargar" are not connected yet: a control that does nothing is not offered. Nor are the
    // product table's search and filter.
    for (const x of app.querySelectorAll('.hb-acc, section[aria-label="Productos"] [role="search"]')) x.remove();
    for (const b of app.querySelectorAll('section[aria-label="Productos"] button')) if (b.textContent.trim() === 'Filtrar') b.remove();
    // Pagos is not offered either, for now. Eric had "Formas de pago" taken off Ventas on 6 Dec 2026, so the screen
    // before the redesign has nothing to open for it, and whether the redesign's Pagos page is wanted is his to say.
    for (const x of app.querySelectorAll('nav[aria-label="Vistas"] a[href="#Pagos"], section[aria-label="Ver más"] a[href="#Pagos"]')) x.remove();
    conRecorridos();
    // the arrow forward is off on the period in course: there is nothing after it
    for (const b of app.querySelectorAll('button[aria-label$=" siguiente"]')) { const si = (periodo === 'dia' ? diaAbierto(r.siguiente, 1) : r.siguiente) > r.hoy; b.disabled = si; b.style.opacity = si ? '.35' : ''; }
  } catch (e) {
    console.error('Pulso: las ventas no se pudieron pintar', e);
    fuera('Esta página no se pudo mostrar', `<span>Algo falló al dibujar estas ventas.</span><span><a href="${location.hash || '#/ventas'}" data-reintentar style="color: #0a6f7c; font-weight: 650">Reintentar</a></span>`);
  }
}

// ---- Reseñas: the reviews, their replies and what they say ----
/** The reviews of a period ('90', '365' or 'todo'), kept for a minute. Changing one (a reply, a mark) clears them. */
const resenasLeidas = new Map();
async function resenasDe(rango, viejaVale) {
  const c = resenasLeidas.get(rango); if (c && Date.now() - c.t < 60_000) return c.r;
  try { const r = await pedir(`api/resenas?r=${rango}`); resenasLeidas.set(rango, { r, t: Date.now() }); return r; }
  catch (e) { if (viejaVale && c && !e.sesion) return c.r; throw e; }
}
const RANGOS_R = ['365', 'todo'], PESTANAS_R = { porresponder: 'Por responder', respondidas: 'Respondidas' }, PESTANA_DE = { 'Todas': '', 'Por responder': 'porresponder', 'Respondidas': 'respondidas' };
const FILTRO_DE = { '5 estrellas': 'cinco', '4 estrellas': 'cuatro', '3 o menos': 'bajas', 'Con comentario': 'comentario', 'Nombran a alguien': 'nombran' };
/** The address of a Reseñas page: what is on screen, with what `c` changes. */
const rutaResenas = (c = {}) => { const e = { rango: estado.rango || '90', dicen: !!estado.dicen, pestana: estado.pestana || '', filtro: estado.filtro || '', sel: estado.selDicha || '', ...c };
  if (e.dicen) return `#/resenas/dicen${e.rango === '90' ? '' : `/${e.rango}`}`;
  return `#/resenas${e.rango === '90' ? '' : `/${e.rango}`}${e.pestana ? `/${e.pestana}` : ''}${e.filtro ? `/f/${e.filtro}` : ''}${e.sel ? `/r/${encodeURIComponent(e.sel)}` : ''}`; };
async function resenas(resto, calla) {
  let rango = '90', dicen = false, pestana = '', filtro = '', sel = '', mal = false;
  for (let i = 0; i < resto.length; i++) { const x = resto[i];
    if (RANGOS_R.includes(x) || x === '90') rango = x; else if (x === 'dicen' && i === 0) dicen = true; else if (PESTANAS_R[x]) pestana = x;
    else if (x === 'f' && resto[i + 1]) filtro = resto[++i]; else if (x === 'r' && resto[i + 1]) sel = resto[++i]; else mal = true; }
  const pedido = location.hash, quieto = calla && estado.tipo === 'resenas';
  if (mal || (filtro && !(await import('./adaptar.js')).FILTROS_RESENAS.includes(filtro))) { location.replace('#/resenas'); return; }
  if (!app.firstChild) fuera('Pulso', '<span>Cargando las reseñas…</span>');
  let r, actual, partes;
  try { [r, actual, ...partes] = await Promise.all([resenasDe(rango, quieto), semana(null, quieto), import('./dia.js'), import('./adaptar.js')]); }
  catch (e) { if (location.hash !== pedido) return; noCargo(e, 'las reseñas'); return; }
  if (location.hash !== pedido) return;
  const [{ construir }, { adaptar, adaptarResenas }] = partes, t = tel.matches;
  // the review open: the one in the address; on the computer, with none, the first that waits for a reply (else the first)
  const ahora = Date.now(), eleg = sel || (t || dicen ? '' : ((r.porResponder || [])[0] || (r.resenas || [])[0] || {}).id || '');
  try {
    const datos = { ...adaptar(actual, { fecha: actual.hoy, ahora }), ...adaptarResenas(r, { ahora, sel: eleg, pestana: PESTANAS_R[pestana] || 'Todas', filtro }) };
    if (sel && !datos.RESENAS.sel) { location.replace(rutaResenas({ rango, dicen, pestana, filtro, sel: '' })); return; }   // a review no longer listed
    const p = construir(datos), marco = dicen ? (t ? 'Hibrido-tel-resenas-dicen' : 'Hibrido-resenas-dicen') : t ? (sel ? 'Hibrido-tel-resena' : 'Hibrido-tel-resenas') : 'Hibrido-resenas';
    estado = { tipo: 'resenas', r, rango, dicen, pestana, filtro, sel: datos.RESENAS.sel ? datos.RESENAS.sel.id : '', selDicha: sel, ficha: datos.RESENAS.sel || null, hoy: actual.hoy, t: ahora };
    // the list is the same page whichever review is open, so it keeps where it was scrolled; a sheet is a page of its own
    // a tab or a filter changes the list in place: the page stays where it was scrolled (Eric, 16 Dec)
    poner('resenas', marco.replace('Hibrido-', ''), p.vistas[marco], `resenas ${rango} ${dicen}${t && sel ? ` ${sel}` : ''}`);
    arreglarResenas();
  } catch (e) {
    console.error('Pulso: las reseñas no se pudieron pintar', e);
    fuera('Esta página no se pudo mostrar', `<span>Algo falló al dibujar esta página.</span><span><a href="${location.hash || '#/reservas'}" data-reintentar style="color: #0a6f7c; font-weight: 650">Reintentar</a></span>`);
  }
}
const quitar = (xs) => { for (const x of xs) if (x) x.remove(); };
/** What the drawing has that the data does not run yet comes off; what it has that the data runs is wired. */
function arreglarResenas() {
  // search is not connected: a control that does nothing is not offered
  quitar(app.querySelectorAll('[role="search"]'));
  const buscar = app.querySelector('button[aria-label="Buscar en las reseñas"]'); if (buscar && buscar.parentElement) quitar([buscar.parentElement.parentElement]);
  // the active filter is pressed
  for (const b of app.querySelectorAll('[role="group"][aria-label="Filtrar las reseñas"] button')) { const k = FILTRO_DE[(b.firstElementChild ? b.querySelector('span:not([style])') || b.firstElementChild : b).textContent.trim()] || FILTRO_DE[b.textContent.replace(/\s*\d+$/, '').trim()];
    b.setAttribute('aria-pressed', String(k === estado.filtro)); if (k === estado.filtro) { b.style.background = '#1c1a18'; b.style.color = '#f6f4ee'; b.style.borderColor = '#1c1a18'; } }
  // the period: the device's own list over the arrow next to the title
  // (a select next to the arrow and laid over it: a button cannot hold one)
  for (const b of app.querySelectorAll('button[aria-label^="Elegir otro periodo"]')) {
    const s = document.createElement('select'), padre = b.parentElement; s.setAttribute('aria-label', 'Periodo de las reseñas');
    s.innerHTML = [['90', 'Últimos 90 días'], ['365', 'Últimos 12 meses'], ['todo', 'Todas las reseñas']].map(([v, t]) => `<option value="${v}"${v === estado.rango ? ' selected' : ''}>${t}</option>`).join('');
    if (getComputedStyle(padre).position === 'static') padre.style.position = 'relative';
    s.style.cssText = `position: absolute; left: ${b.offsetLeft}px; top: ${b.offsetTop}px; width: ${b.offsetWidth}px; height: ${b.offsetHeight}px; opacity: 0; cursor: pointer; font-size: 16px; border: 0`;
    b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); padre.append(s); s.addEventListener('change', () => ir(rutaResenas({ rango: s.value, sel: '' })));
  }
  // the reply: written in place, kept by itself
  const area = areaRespuesta();
  if (area) { area.contentEditable = 'plaintext-only'; if (area.contentEditable !== 'plaintext-only') area.contentEditable = 'true';
    area.setAttribute('role', 'textbox'); area.setAttribute('aria-multiline', 'true'); area.setAttribute('aria-label', 'Respuesta'); area.spellcheck = true;
    area.dataset.ph = estado.ficha && estado.ficha.texto ? 'Escribe la respuesta' : 'Un gracias corto basta'; if (!area.textContent.trim()) { area.textContent = ''; area.dataset.vacia = '1'; } }
  if (!document.getElementById('estilo-r')) { const st = document.createElement('style'); st.id = 'estilo-r';
    st.textContent = '[data-vacia]:empty::before { content: attr(data-ph); color: #8a8378; } [role="textbox"][contenteditable]:focus { outline: 2px solid #0a6f7c; outline-offset: 1px; }'; document.head.append(st); }
}
/** The reply's box: the block right above the row with the main button of the card. */
function areaRespuesta() {
  const b = [...app.querySelectorAll('aside[aria-label^="Reseña"] button, section[role="dialog"] button')].find((x) => /^(Publicar en Google|Copiar y abrir Google)$/.test(x.textContent.trim()));
  return b && b.parentElement ? b.parentElement.previousElementSibling : null;
}
const textoRespuesta = () => { const a = areaRespuesta(); return a ? a.innerText.replace(/ /g, ' ').trim() : ''; };
/** A change to a review: sent, then the reviews read again and the page painted with them. */
async function cambiarResena(ruta, cuerpo, { boton, ocupado, despues } = {}) {
  const antes = boton ? boton.textContent : '';
  if (boton) { boton.disabled = true; if (ocupado) boton.textContent = ocupado; }
  try {
    if (LISTA && !quienSoy()) { avisoResena('Elige arriba quién eres: así queda tu nombre en cada cambio.'); pedirQuien(); return null; }
    const res = await fetch(new URL(`api/${ruta}`, document.baseURI), { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(conQuien(cuerpo)) });
    const j = await res.json().catch(() => ({}));
    if (res.status === 401) throw Object.assign(new Error('sin sesión'), { sesion: true });
    if (!res.ok) throw new Error(j.error || `No se pudo (${res.status})`);
    resenasLeidas.clear(); if (despues) despues(j); else pintar(); return j;
  } catch (e) {
    if (boton) { boton.disabled = false; boton.textContent = antes; }
    avisoResena(e.sesion ? 'Tu sesión terminó. Vuelve a entrar.' : String(e.message || e)); return null;
  }
}
// a short line at the bottom of the screen: what happened, or what went wrong
function avisoResena(t) {
  let a = document.getElementById('aviso-r'); if (!a) { a = document.createElement('div'); a.id = 'aviso-r'; a.setAttribute('role', 'status');
    a.style.cssText = 'position: fixed; left: 50%; bottom: calc(84px + env(safe-area-inset-bottom)); transform: translateX(-50%); max-width: min(520px, calc(100vw - 32px)); padding: 12px 16px; border-radius: 10px; background: #1c1a18; color: #f6f4ee; font: 600 15px/1.35 Archivo, system-ui, sans-serif; box-shadow: 0 6px 24px rgba(0,0,0,.22); z-index: 50'; document.body.append(a); }
  a.textContent = t; a.hidden = false; clearTimeout(a._t); a._t = setTimeout(() => { a.hidden = true; }, 4200);
}
// the reply is kept a moment after the last key
let guardaRespuesta = null;
// Programas: the search box hides what doesn't match, as you type; it survives a repaint (Eric, 20 Dec 2026)
let buscaP = '';
const sinAcentos = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function filtrarP() {
  const zona = app.querySelector('main section[aria-label="Programas"]') || app.querySelector('main'); if (!zona) return;
  const q = sinAcentos(buscaP.trim()); let vis = 0;
  for (const it of zona.querySelectorAll('[role="listitem"][data-llave]')) { const si = !q || sinAcentos(it.textContent).includes(q); it.toggleAttribute('data-oculto-b', !si); if (si) vis++; }
  for (const h of zona.querySelectorAll('h3')) { let n = h.nextElementSibling, alguno = false; while (n && n.tagName !== 'H3') { if (n.matches('[role="listitem"]') && !n.hasAttribute('data-oculto-b')) alguno = true; n = n.nextElementSibling; }
    h.toggleAttribute('data-oculto-b', !!q && !alguno); }
  let m = zona.querySelector('[data-sin-busqueda]');
  if (q && !vis) { if (!m) { m = document.createElement('p'); m.dataset.sinBusqueda = ''; m.style.cssText = 'padding: 24px 16px; color: #6f6a62;'; (zona.querySelector('[role="list"]') || zona).append(m); } m.textContent = `Nada con «${buscaP.trim()}».`; }
  else if (m) m.remove();
}
app.addEventListener('input', (e) => { if (e.target.matches && e.target.matches('[data-buscar-p]')) { buscaP = e.target.value; filtrarP(); } });
app.addEventListener('input', (e) => {
  if (estado.tipo !== 'resenas' || !estado.ficha) return; const a = areaRespuesta(); if (!a || !a.contains(e.target)) return;
  delete a.dataset.vacia; clearTimeout(guardaRespuesta); const id = estado.ficha.id;
  const nota = [...app.querySelectorAll('aside[aria-label^="Reseña"] span, section[role="dialog"] span')].find((x) => /^(Se guarda sola|Guardando…|Guardada)$/.test(x.textContent.trim()));
  if (nota) nota.textContent = 'Guardando…';
  guardaRespuesta = setTimeout(async () => { const texto = textoRespuesta();
    const res = await fetch(new URL('api/resena/estado', document.baseURI), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, borrador: texto }) }).catch(() => null);
    if (nota) nota.textContent = res && res.ok ? 'Guardada' : 'Se guarda sola'; if (res && res.ok) { estado.ficha.borrador = texto; for (const c of resenasLeidas.values()) for (const x of [...(c.r.porResponder || []), ...(c.r.resenas || [])]) if (x.id === id) x.borrador = texto; }
    else avisoResena('No se pudo guardar la respuesta. Revisa la conexión.'); }, 900);
});
function tocarResenas(e) {
  const a = e.target.closest('a[href^="#"], button'), fila = e.target.closest('[data-id]');
  if (!a && !fila) return;
  if (a && a.localName === 'a') e.preventDefault();
  if (e.target.closest('select')) return;
  const href = a && a.localName === 'a' ? a.getAttribute('href') : '', nav = a && a.closest('nav'), deNav = nav ? nav.getAttribute('aria-label') : '';
  const texto = a ? a.textContent.replace(/\s+/g, ' ').trim() : '', sinN = texto.replace(/\s*\d+$/, ''), rotulo = (a && a.getAttribute('aria-label')) || '', S = estado.ficha;
  if (deNav === 'Secciones') { const s = href.slice(1); if (['reservas', 'ventas', 'resenas', 'mensajes', 'programas'].includes(s)) ir(`#/${s}`); else if (SECCION_NUEVA[s]) ir(SECCION_NUEVA[s]); return; }
  // Qué dicen and Todas: tabs on the computer, the control at the top on the phone
  if (a && (deNav === 'Vistas' || a.closest('[role="group"][aria-label="Qué ver"]')) && ['Qué dicen', 'Todas'].includes(sinN)) { ir(rutaResenas({ dicen: sinN === 'Qué dicen', sel: '', pestana: '', filtro: '' })); return; }
  // the tabs of the list and "Ver las N respondidas"
  if (a && (deNav === 'Estado' || deNav === 'Respuesta')) { ir(rutaResenas({ pestana: PESTANA_DE[sinN] ?? '', sel: '' })); return; }
  if (a && /^Ver las (otras )?\d+ respondidas$/.test(texto)) { ir(rutaResenas({ pestana: 'respondidas', sel: '' })); return; }
  // a filter: pressed again, it lets go
  if (a && a.closest('[role="group"][aria-label="Filtrar las reseñas"]')) { const k = FILTRO_DE[sinN]; ir(rutaResenas({ filtro: k && k !== estado.filtro ? k : '', sel: '' })); return; }
  if (rotulo === 'Cerrar') { ir(rutaResenas({ sel: '' })); return; }
  // the card's actions
  if (S && a && a.localName === 'button') {
    if (texto === 'Publicar en Google') { const t = textoRespuesta(); if (t.length < 2) { avisoResena('Escribe la respuesta antes de publicarla.'); return; }
      cambiarResena('resena/publicar', { id: S.id, texto: t }, { boton: a, ocupado: 'Publicando…', despues: () => { avisoResena('Respuesta publicada en Google.'); pintar(); } }); return; }
    if (texto === 'Copiar y abrir Google') { const t = textoRespuesta();
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => avisoResena('Respuesta copiada. Pégala en Google y luego marca "Ya la respondí".'), () => avisoResena('No se pudo copiar; selecciona el texto y cópialo.'));
      const g = ((estado.r.fuentes || []).find((f) => f.fuente === 'google') || {}).liga; window.open(g || 'https://business.google.com/reviews', '_blank', 'noopener'); return; }
    if (texto === 'Ya la respondí') { cambiarResena('resena/estado', { id: S.id, estado: 'respondida' }, { boton: a, ocupado: 'Guardando…' }); return; }
    if (texto === 'Otra versión' || texto === 'Escribir con Claude') { cambiarResena('resena/borrador', { id: S.id }, { boton: a, ocupado: 'Escribiendo…', despues: () => pintar() }); return; }
  }
  if (S && href === '#ignorar') { cambiarResena('resena/estado', { id: S.id, estado: 'ignorar' }); return; }
  if (S && href === '#pendiente') { cambiarResena('resena/estado', { id: S.id, estado: '' }); return; }
  // a review of the list: on the computer it opens on the right, on the phone in its sheet
  if (fila && fila.dataset.id && !(a && a.localName === 'button')) { if (tel.matches) guardado.set(ultima, scrollY); ir(rutaResenas({ sel: fila.dataset.id })); }
}

// ---- Mensajes: the inbox of chats and emails, who has each one and how it is going ----
/** The conversations of a period (7, 30 or 90 days), kept for a minute; one conversation's detail, kept until a change. */
/** "Agregar un cliente": a sheet in the new design, one column (name, contact, what they want, topic, value), sent to
 *  /api/conversacion/nueva; the new one opens in the list. It used to send people to the previous app. */
const TEMAS_NUEVA = [['eventos', 'Eventos'], ['enoturismo', 'Enoturismo'], ['restaurante', 'Restaurante'], ['vino', 'Vino menudeo'], ['mayoreo', 'Vino mayoreo'], ['club', 'Club'], ['operador', 'Operadores'], ['prensa', 'Prensa'], ['proveedor', 'Proveedores'], ['otro', 'Otro']];
function agregarCliente() {
  if (document.getElementById('nueva-c')) return;
  const fondo = document.createElement('div'); fondo.id = 'nueva-c';
  fondo.style.cssText = 'position: fixed; inset: 0; z-index: 60; background: rgba(28,26,24,.45); display: flex; align-items: flex-end; justify-content: center';
  const campo = 'display: block; width: 100%; min-height: 44px; padding: 10px 12px; border: 1px solid #c9c2b2; border-radius: 10px; background: #fdfcf9; color: #1c1a18; font: 400 16px/1.35 Archivo, system-ui, sans-serif';
  const eti = (t, h) => `<label style="display: flex; flex-direction: column; gap: 6px"><span style="font: 650 14px/1.2 Archivo, system-ui, sans-serif; color: #4a4540">${t}</span>${h}</label>`;
  fondo.innerHTML = `<form role="dialog" aria-label="Agregar un cliente" style="width: min(560px, 100%); max-height: 92vh; max-height: 92dvh; overflow: auto; background: #f6f4ee; border-radius: 16px 16px 0 0; padding: 20px 20px 24px; display: flex; flex-direction: column; gap: 14px; box-shadow: 0 -8px 30px rgba(0,0,0,.2)">
    <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px"><h2 style="margin: 0; font: 500 26px/1.1 'Bodoni Moda', Georgia, serif">Agregar un cliente</h2><button type="button" data-cerrar aria-label="Cerrar" style="width: 44px; height: 44px; border: 0; background: none; font-size: 24px; cursor: pointer">×</button></div>
    <p style="margin: 0; font: 400 14px/1.4 Archivo, system-ui, sans-serif; color: #6b655d">Alguien que llamó, escribió por WhatsApp o llegó en persona. Queda en Mensajes como cualquier otra conversación.</p>
    ${eti('Nombre', `<input name="nombre" required maxlength="80" autocomplete="off" style="${campo}">`)}
    ${eti('Teléfono o correo', `<input name="contacto" maxlength="80" autocomplete="off" style="${campo}">`)}
    ${eti('Qué quiere', `<textarea name="pregunta" required maxlength="240" rows="3" style="${campo}; resize: vertical"></textarea>`)}
    ${eti('Tema', `<select name="area" style="${campo}">${TEMAS_NUEVA.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>`)}
    ${conVentas() ? eti('Valor en pesos (si ya lo sabes)', `<input name="valor" inputmode="numeric" autocomplete="off" style="${campo}">`) : ''}
    <p data-aviso role="status" style="margin: 0; min-height: 1em; font: 600 14px/1.3 Archivo, system-ui, sans-serif; color: #a3301e"></p>
    <button type="submit" style="min-height: 48px; border: 0; border-radius: 12px; background: #0a6f7c; color: #fff; font: 650 16px/1 Archivo, system-ui, sans-serif; cursor: pointer">Agregar</button>
  </form>`;
  const cerrar = () => fondo.remove();
  fondo.addEventListener('click', (e) => { if (e.target === fondo || e.target.closest('[data-cerrar]')) cerrar(); });
  document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { cerrar(); document.removeEventListener('keydown', esc); } });
  const f = fondo.querySelector('form'), aviso = fondo.querySelector('[data-aviso]');
  f.addEventListener('submit', async (e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)); const b = f.querySelector('button[type="submit"]');
    if (!String(d.nombre || '').trim() || !String(d.pregunta || '').trim()) { aviso.textContent = 'Falta el nombre o qué quiere.'; return; }
    const valor = String(d.valor || '').replace(/[^\d.]/g, '');
    b.disabled = true; b.textContent = 'Agregando…';
    try {
      const res = await fetch(new URL('api/conversacion/nueva', document.baseURI), { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(conQuien({ nombre: d.nombre, contacto: d.contacto || '', pregunta: d.pregunta, area: d.area, estado: 'pendiente', ...(valor ? { valor: Number(valor) } : {}) })) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.id) throw new Error(j.error || `No se pudo (${res.status})`);
      cerrar(); convLeidas.clear(); ir(rutaMensajes({ pestana: '', resolver: false, enfria: false, sel: j.id }));
    } catch (err) { b.disabled = false; b.textContent = 'Agregar'; aviso.textContent = String(err.message || err); }
  });
  document.body.append(fondo); fondo.querySelector('input[name="nombre"]').focus();
}
const convLeidas = new Map(), detallesLeidos = new Map();
async function convDe(dias, viejaVale) {
  const c = convLeidas.get(dias); if (c && Date.now() - c.t < 60_000) return c.r;
  try { const r = await pedir(`api/conversaciones?dias=${dias}`); convLeidas.set(dias, { r, t: Date.now() }); return r; }
  catch (e) { if (viejaVale && c && !e.sesion) return c.r; throw e; }
}
async function detalleDe(id) { if (!id) return null; if (detallesLeidos.has(id)) return detallesLeidos.get(id);
  const d = await pedir(`api/conversacion?id=${encodeURIComponent(id)}`).catch((e) => { if (e.sesion) throw e; return null; }); if (d) detallesLeidos.set(id, d); return d; }
const DIAS_C = ['7', '30', '90'], PESTANAS_C = { poratender: 'Por atender', encontacto: 'En contacto', cerradas: 'Cerradas' }, PESTANA_C = { 'Todas': '', 'Por atender': 'poratender', 'En contacto': 'encontacto', 'Cerradas': 'cerradas' };
const EQUIPOS_C = { 'Eventos': 'eventos', 'Visitas y operadores': 'visitas', 'Reservas': 'reservas', 'Vino y mayoreo': 'vinos', 'Marketing y prensa': 'prensa', 'Otros': 'otros', 'Proveedores': 'proveedores' };
/** The address of the Mensajes page: what is on screen, with what `c` changes. */
let bajarALista = false, bajarAFicha = false;   // bajarAFicha: a chat opened from Tito's page, its card into view
const rutaMensajes = (c = {}) => { const e = { dias: estado.dias || '30', vista: estado.vista || '', pestana: estado.pestana || '', resolver: !!estado.resolver, enfria: !!estado.enfria, equipo: estado.equipo || '', antiguas: !!estado.antiguas, sel: estado.selDicha || '', ...c };
  if (e.vista) return `#/mensajes${e.dias === '30' ? '' : `/${e.dias}`}/${e.vista}`;
  return `#/mensajes${e.dias === '30' ? '' : `/${e.dias}`}${e.enfria ? '/enfriando' : e.resolver ? '/resolver' : e.pestana ? `/${e.pestana}` : ''}${e.equipo ? `/e/${e.equipo}` : ''}${e.antiguas ? '/antiguas' : ''}${e.sel ? `/c/${encodeURIComponent(e.sel)}` : ''}`; };
async function mensajes(resto, calla) {
  let dias = '30', vista = '', pestana = '', resolver = false, enfria = false, equipo = '', antiguas = false, sel = '', mal = false;
  for (let i = 0; i < resto.length; i++) { const x = resto[i];
    if (DIAS_C.includes(x)) dias = x; else if (PESTANAS_C[x]) pestana = x; else if (x === 'resolver') resolver = true; else if (x === 'enfriando') enfria = true; else if (x === 'equipos' || x === 'tito') vista = x; else if (x === 'antiguas') antiguas = true;
    else if (x === 'e' && resto[i + 1] && Object.values(EQUIPOS_C).includes(resto[i + 1])) equipo = resto[++i]; else if (x === 'c' && resto[i + 1]) sel = resto[++i]; else mal = true; }
  if (mal) { location.replace('#/mensajes'); return; }
  const pedido = location.hash, quieto = calla && estado.tipo === 'mensajes';
  if (LISTA && LISTA.yo && sel && !app.firstChild) bajarAFicha = true;   // "Ver su ficha" in the Buzón: the person's card, not the top of the list
  if (!app.firstChild) fuera('Pulso', '<span>Cargando los mensajes…</span>');
  let r, actual, partes;
  try { [r, actual, ...partes] = await Promise.all([convDe(dias, quieto), semana(null, quieto), import('./dia.js'), import('./adaptar.js')]); }
  catch (e) { if (location.hash !== pedido) return; noCargo(e, 'los mensajes'); return; }
  if (location.hash !== pedido) return;
  const [{ construir }, { adaptar, adaptarConversaciones }] = partes, t = tel.matches, ahora = Date.now();
  const opciones = { ahora, pestana: PESTANAS_C[pestana] || 'Todas', equipo, resolver, enfria, orden: antiguas ? 'antiguas' : 'nuevas' };
  try {
    // the conversation open: the one in the address; on the computer, with none, the first of the list
    let eleg = sel;
    if (!eleg && !t) eleg = (adaptarConversaciones(r, null, opciones).CONVERSACIONES.filas[0] || {}).id || '';
    const det = eleg ? await detalleDe(eleg) : null; if (location.hash !== pedido) return;
    const datos = { ...adaptar(actual, { fecha: actual.hoy, ahora }), ...adaptarConversaciones(r, det, { ...opciones, sel: eleg }) };
    if (sel && !datos.CONVERSACIONES.sel) { location.replace(rutaMensajes({ dias, pestana, resolver, enfria, equipo, antiguas, sel: '' })); return; }   // no longer listed
    // Equipos and Tito: management's pages (they used to open the previous app); the same page on the phone, its tables slide
    if (vista && !conVentas()) { location.replace(rutaMensajes({ dias, vista: '' })); return; }
    const p = construir(datos), marco = vista ? `Hibrido-mensajes-${vista}` : t ? (sel ? 'Hibrido-tel-conversacion' : 'Hibrido-tel-mensajes') : 'Hibrido-mensajes';
    estado = { tipo: 'mensajes', r, dias, vista, pestana, resolver, enfria, equipo, antiguas, sel: datos.CONVERSACIONES.sel ? datos.CONVERSACIONES.sel.id : '', selDicha: sel, ficha: datos.CONVERSACIONES.sel || null, hoy: actual.hoy, t: ahora };
    // a tab, a team or the order changes the list in place: the page stays where it was scrolled (Eric, 16 Dec)
    poner('mensajes', marco.replace('Hibrido-', ''), p.vistas[marco], `mensajes ${dias}${vista ? ` ${vista}` : ''}${t && sel ? ` ${sel}` : ''}`);
    // Equipos bridges to each person's and each team's CRM, their follow-up list (Eric, 20 Dec 2026)
    if (vista === 'equipos') conCRM(r);
    // Equipos and Tito have no phone drawing: on the phone they wear the phone's bar and tabs, in one column
    if (t && vista) vistaTel(vista, p.vistas['Hibrido-tel-mensajes'] || '');
    arreglarMensajes(partes[1]); if (LISTA) arreglarLista();
    // a link in the header that changes the list (Se está enfriando, Por resolver, a team): the list comes into view
    if (bajarALista) { bajarALista = false; const l = app.querySelector('#app [role="list"]'), g = l && (l.previousElementSibling || l);
      if (l) scrollTo({ top: Math.max(0, g.getBoundingClientRect().top + scrollY - 120), behavior: 'smooth' }); }
    if (bajarAFicha) { bajarAFicha = false; const f = app.querySelector('aside.hb-panel'); if (f && !t) scrollTo({ top: Math.max(0, f.getBoundingClientRect().top + scrollY - 90) }); }
  } catch (e) {
    console.error('Pulso: los mensajes no se pudieron pintar', e);
    fuera('Esta página no se pudo mostrar', `<span>Algo falló al dibujar esta página.</span><span><a href="${location.hash || '#/reservas'}" data-reintentar style="color: #0a6f7c; font-weight: 650">Reintentar</a></span>`);
  }
}
/** "Abrir CRM" on Equipos (Eric, 20 Dec 2026: "bridge from there directly into the CRM"). Each person's CRM is their
 *  follow-up list, the link they open from WhatsApp (ligas_personas; anyone with it can work it, Eric is fine with that).
 *  At the top, one button lists everyone's and every team's; each person's row in "Quién tiene qué" gets its own. */
const NOMBRE_CRM = { luis: 'Luis Quezada', melanie: 'Melanie Harris', michael: 'Michael Dunlop', diana: 'Diana González', carlos: 'Carlos Tapia', joseluis: 'José Luis Zamora' };
function conCRM(r) {
  const gente = Object.entries((r && r.ligasP) || {}).filter(([k, u]) => NOMBRE_CRM[k] && u), equipos = Object.entries((r && r.ligasEq) || {}).filter(([k, u]) => r.equipos && r.equipos[k] && u);
  if (!gente.length && !equipos.length) return;
  const hoja = app.querySelector('.z-hoja'); if (!hoja) return;
  const barra = document.createElement('div');
  barra.style.cssText = 'display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; margin: 0 0 16px';
  barra.innerHTML = `<label style="position: relative; display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 18px; border-radius: 10px; background: #0a6f7c; color: #fff; font: 650 15px/1 Archivo, system-ui, sans-serif; cursor: pointer">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>Abrir CRM
      <select aria-label="Abrir el CRM de" style="position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; font-size: 16px">
        <option value="">Abrir el CRM de…</option>
        <optgroup label="Personas">${gente.map(([k, u]) => `<option value="${escR(u)}">${escR(NOMBRE_CRM[k])}</option>`).join('')}</optgroup>
        <optgroup label="Equipos">${equipos.map(([k, u]) => `<option value="${escR(u)}">${escR(r.equipos[k].nombre || k)}</option>`).join('')}</optgroup>
      </select></label>
    <span style="font: 400 14px/1.4 Archivo, system-ui, sans-serif; color: #69635a">La lista de seguimiento de cada quien, como la abre desde WhatsApp.</span>`;
  hoja.prepend(barra);
  // Luis's month (mes.html, src/kpis.js): only who approves it gets an answer, so only they see the way in
  if (r.yo && r.yo.admin) pedir('api/kpis/pendientes').then(({ meses }) => {
    const a = document.createElement('a'), m = meses && meses[0]; a.href = m ? `mes#${m.mes}` : 'mes'; a.style.cssText = 'display: inline-flex; align-items: center; min-height: 44px; padding: 0 18px; border-radius: 10px; border: 1.5px solid #0a6f7c; color: #0a6f7c; font: 650 15px/1.2 Archivo, system-ui, sans-serif; text-decoration: none';
    a.textContent = m ? `Mes de Luis: ${MESES[Number(m.mes.slice(5)) - 1]} por aprobar` : 'Mes de Luis'; barra.querySelector('label').after(a);
  }).catch(() => {});
  const sel = barra.querySelector('select');
  sel.addEventListener('change', () => { if (sel.value) window.open(sel.value, '_blank', 'noopener'); sel.value = ''; });
  // each person's row: their name opens nothing; "Abrir su CRM" under it does
  const deNombre = new Map(gente.map(([k, u]) => [NOMBRE_CRM[k], u]));
  for (const tr of app.querySelectorAll('table tbody tr')) {
    const c0 = tr.firstElementChild; if (!c0) continue;
    const n = [...deNombre.keys()].find((x) => c0.textContent.replace(/\s+/g, ' ').trim().startsWith(x)); if (!n) continue;
    const a = document.createElement('a'); a.href = deNombre.get(n); a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Abrir su CRM';
    a.style.cssText = 'display: inline-flex; align-items: center; min-height: 44px; font: 650 14px/1.2 Archivo, system-ui, sans-serif; color: #0a6f7c';
    c0.append(document.createElement('br'), a);
  }
}

/** Mensajes → Equipos and Tito on the phone (Eric, 20 Dec 2026: "this screen is broken"; they were the computer's page
 *  squeezed). The computer's header and its view tabs give way to the phone's bar (Bandeja, Equipos, Tito) and bottom
 *  tabs, taken from the phone's Bandeja; the cards go to one column; each table becomes one block per row, its first
 *  cell the heading and the other columns as "label  value" lines. */
const ESTILO_TEL_VISTA = `body.tel-vista #app, body.tel-vista .pg { overflow-x: hidden; }
body.tel-vista .pg { padding-bottom: calc(76px + env(safe-area-inset-bottom)); }
body.tel-vista .banda-in { padding: 16px 16px 20px !important; gap: 14px !important; }
body.tel-vista .b1, body.tel-vista .b2 { flex-direction: column !important; align-items: stretch !important; gap: 14px !important; width: 100% !important; }
body.tel-vista .titulo-t { font-size: 28px !important; line-height: 1.1 !important; }
body.tel-vista .heroe { flex: 0 0 auto !important; flex-direction: column !important; align-items: flex-start !important; gap: 14px !important; }
body.tel-vista .heroe-n { font-size: 52px !important; line-height: 1 !important; }
body.tel-vista .z-hoja { padding: 16px 12px 24px !important; }
body.tel-vista [class$="-v-f"], body.tel-vista [class*="-v-f "] { flex-direction: column !important; }
body.tel-vista [class$="-v-c"], body.tel-vista [class*="-v-c "] { flex: 0 0 auto !important; width: 100% !important; min-width: 0 !important; max-width: 100% !important; border-left: 0 !important; }
body.tel-vista .tm-lista { display: flex; flex-direction: column; }
body.tel-vista .tm-f { display: flex; flex-direction: column; gap: 4px; padding: 12px 0; border-top: 1px solid #dcd6c8; }
body.tel-vista .tm-f:first-child { border-top: 0; padding-top: 4px; }
body.tel-vista .tm-t { font-weight: 650; font-size: 15px; line-height: 1.3; }
body.tel-vista .tm-l { display: flex; justify-content: space-between; gap: 12px; font-size: 14px; line-height: 1.35; }
body.tel-vista .tm-e { color: #69635a; }
body.tel-vista .tm-v { text-align: right; font-variant-numeric: tabular-nums; }
body.tel-vista .b2 > *, body.tel-vista .b1 > * { flex: 0 0 auto !important; min-width: 0 !important; max-width: 100% !important; }
/* a chart drawn for the computer keeps readable labels and lines when it shrinks to the phone */
body.tel-vista section.banda svg text { font-size: 18px !important; }
body.tel-vista section.banda svg path, body.tel-vista section.banda svg line, body.tel-vista section.banda svg circle { vector-effect: non-scaling-stroke; }
body.tel-vista .tm-v [class*="-fig"] { font-size: inherit !important; font-weight: 650; }
body.tel-vista .tm-l a { display: inline-flex; align-items: center; min-height: 44px; min-width: 44px; }`;
function vistaTel(vista, telHtml) {
  const pg = app.firstElementChild; if (!pg) return;
  if (!document.getElementById('estilo-tel-vista')) { const st = document.createElement('style'); st.id = 'estilo-tel-vista'; st.textContent = ESTILO_TEL_VISTA; document.head.append(st); }
  const cab = pg.querySelector(':scope > header'); if (cab) cab.remove();
  const nv = pg.querySelector('.hb-nav'); if (nv) nv.remove();
  const t = document.createElement('template'); t.innerHTML = telHtml;
  const raiz = t.content.querySelector('.pg') || t.content;
  const bar = raiz.querySelector('header'), barW = bar && bar.parentElement !== raiz ? bar.parentElement : bar;
  const nav = [...raiz.querySelectorAll('nav[aria-label="Secciones"]')].pop(), navW = nav && nav.parentElement !== raiz ? nav.parentElement : nav;
  if (bar) { const on = [...bar.querySelectorAll('button')].find((b) => esDeClase(b, 'seg-mon')), clase = on && [...on.classList].find((c) => c.endsWith('-seg-mon'));
    for (const b of bar.querySelectorAll('[role="group"] button')) { const es = b.textContent.trim().toLowerCase() === vista; b.setAttribute('aria-pressed', String(es)); if (clase) b.classList.toggle(clase, es); } }
  if (barW) pg.prepend(barW); if (navW) pg.append(navW);
  for (const tabla of pg.querySelectorAll('table')) {
    const cabs = [...tabla.querySelectorAll('thead th')].map((th) => th.textContent.replace(/\s+/g, ' ').trim()), filas = [...tabla.querySelectorAll('tbody tr')];
    if (!filas.length) continue;
    const lista = document.createElement('div'); lista.className = 'tm-lista'; lista.setAttribute('role', 'list');
    for (const tr of filas) {
      const celdas = [...tr.children]; if (!celdas.length) continue;
      const b = document.createElement('div'); b.className = 'tm-f'; b.setAttribute('role', 'listitem');
      const t0 = document.createElement('div'); t0.className = 'tm-t'; t0.append(...[...celdas[0].childNodes].map((n) => n.cloneNode(true))); b.append(t0);
      celdas.slice(1).forEach((c, i) => { const v = c.textContent.replace(/\s+/g, ' ').trim(), e = cabs[i + 1] || ''; if (!v) return;
        const l = document.createElement('div'); l.className = 'tm-l';
        if (e) { const k = document.createElement('span'); k.className = 'tm-e'; k.textContent = e; l.append(k); }
        const d = document.createElement('span'); d.className = 'tm-v'; d.append(...[...c.childNodes].map((n) => n.cloneNode(true))); l.append(d); b.append(l); });
      lista.append(b);
    }
    // the table's sideways-scrolling box goes with it
    (tabla.parentElement && esDeClase(tabla.parentElement, 'desl') ? tabla.parentElement : tabla).replaceWith(lista);
  }
  document.body.classList.add('tel-vista');
  conProgramas('mensajes'); conAviso('mensajes');
  // a chart drawn for the computer, shrunk: of two labels that now overlap, the later one stays
  requestAnimationFrame(() => { for (const svg of pg.querySelectorAll('section svg')) {
    const ts = [...svg.querySelectorAll('text')].map((x) => [x, x.getBoundingClientRect()]).filter(([, r]) => r.width);
    for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) { const [a, ra] = ts[i], [, rb] = ts[j];
      if (a.style.display !== 'none' && ra.left < rb.right && rb.left < ra.right && ra.top < rb.bottom && rb.top < ra.bottom) a.style.display = 'none'; } } });
}
/** The list's page (a no-login link): its name instead of Mensajes, no way to other sections or other teams' lists, and
 *  who is using it, asked once on this phone. */
function arreglarLista() {
  document.title = `${LISTA.titulo} · Pulso`;
  quitar(app.querySelectorAll('nav[aria-label="Secciones"], [role="group"][aria-label="Filtrar por equipo"], #app select[aria-label="Equipo"]'));
  for (const a of app.querySelectorAll('nav[aria-label="Vistas"] a, [role="group"][aria-label="Qué ver"] a, [role="group"][aria-label="Qué ver"] button')) if (/^(Equipos|Tito)/.test(a.textContent.trim())) a.remove();
  // the list's name where the page's own name goes (the title stays the period, with its list of periods)
  for (const a of app.querySelectorAll('nav[aria-label="Vistas"] a, [role="group"][aria-label="Qué ver"] a, [role="group"][aria-label="Qué ver"] button')) if (/^Bandeja/.test(a.textContent.trim())) a.textContent = LISTA.titulo;
  // Tito's own footnote is not this list's
  for (const x of app.querySelectorAll('#app span')) if (!x.children.length && /^Tito resolvió solo/.test(x.textContent.trim())) x.remove();
  // the header's team key only reads in a list (the list is already one team or one person)
  for (const b of app.querySelectorAll('[role="group"][aria-label="Abiertas por equipo"] button')) { b.disabled = true; b.style.cursor = 'default'; }
  pedirQuien(true);
  // the person's KPIs of the month, one tap from their list (mes.html)
  if (LISTA.mes && !LISTA.yo && !document.getElementById('mi-mes')) { const a = document.createElement('a'); a.id = 'mi-mes'; a.href = 'mes'; a.textContent = 'Ver mi mes: puntos, visitas y comisión';
    a.style.cssText = 'display: inline-flex; align-items: center; min-height: 44px; padding: 0 18px; border-radius: 10px; border: 1.5px solid #0a6f7c; color: #0a6f7c; font: 650 15px/1.2 Archivo, system-ui, sans-serif; text-decoration: none; justify-content: center; margin: 10px 16px 0'; document.getElementById('quien-lista').after(a); }
}
/** "¿Quién eres?": the people of this list as buttons, or another name; kept on this phone. */
function pedirQuien(suave = false) {
  let caja = document.getElementById('quien-lista'), yo = quienSoy();
  if (!caja || !caja.isConnected) { caja = document.createElement('div'); caja.id = 'quien-lista'; caja.style.cssText = 'max-width: 1366px; margin: 12px auto; padding: 0 16px; box-sizing: border-box; font-family: inherit'; const cab = app.querySelector('header'); if (cab) cab.after(caja); else app.prepend(caja); }
  const b = (t, k) => `<button type="button" data-quien="${k}" style="min-height: 44px; padding: 0 16px; border-radius: 22px; border: 1px solid #dcd6c8; background: #fffdf8; color: #1c1a18; font: inherit; font-weight: 600; cursor: pointer">${t}</button>`;
  caja.innerHTML = LISTA.yo ? `<p style="margin: 0; font-size: 14px; color: #5f5a52">Entraste como <b style="color: #1c1a18">${yo.replace(/[<&]/g, '')}</b>. <a href="/auth/salir" style="color: #0a6f7c; font-weight: 650">Salir</a>${LISTA.otra ? `<a href="${LISTA.otra.href}" style="display: inline-flex; align-items: center; min-height: 44px; margin-left: 20px; color: #0a6f7c; font-weight: 650">${LISTA.otra.texto}</a>` : ''}</p>` : yo && suave ? `<p style="margin: 0; font-size: 14px; color: #5f5a52">Eres <b style="color: #1c1a18">${yo.replace(/[<&]/g, '')}</b>. <a href="#cambiar-quien" style="color: #0a6f7c; font-weight: 650">Cambiar</a></p>`
    : `<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 12px 14px; border-radius: 12px; background: #fbf3e3; border: 1px solid #e8d3a8"><b style="flex: 1 1 100%">¿Quién eres? Así queda tu nombre en cada cambio.</b>${(LISTA.gente || []).map((n) => b(n, n)).join('')}${b('Otra persona', '')}</div>`;
}
document.addEventListener('click', (e) => {
  if (!LISTA) return; const q = e.target.closest('[data-quien]'), c = e.target.closest('a[href="#cambiar-quien"]');
  if (c) { e.preventDefault(); pedirQuien(false); return; }
  if (!q) return; e.preventDefault();
  if (q.dataset.quien) { try { localStorage.setItem(QUIEN_K, q.dataset.quien); } catch { /* private mode */ } pedirQuien(true); return; }
  const caja = document.getElementById('quien-lista'), i = document.createElement('input'); i.type = 'text'; i.placeholder = 'Tu nombre'; i.setAttribute('aria-label', 'Tu nombre');
  i.style.cssText = 'min-height: 44px; padding: 0 12px; border-radius: 10px; border: 1px solid #dcd6c8; font: inherit; flex: 1 1 200px';
  i.addEventListener('keydown', (k) => { if (k.key === 'Enter' && i.value.trim()) { try { localStorage.setItem(QUIEN_K, i.value.trim().slice(0, 60)); } catch { /* private mode */ } pedirQuien(true); } });
  q.replaceWith(i); i.focus();
}, true);
/** The card's parts that the shell runs: the stage (a list over the drawn one), the note, the owner and the value. */
const botonGuardar = () => [...app.querySelectorAll('aside[aria-label^="Conversación"] button, section[role="dialog"] button')].find((x) => x.textContent.trim() === 'Guardar');
const notaEtapa = () => { const b = botonGuardar(); return b && b.parentElement ? b.parentElement.previousElementSibling : null; };
const selEtapa = () => { const n = notaEtapa(); return n ? n.previousElementSibling : null; };
function editable(el, ph, etiqueta) { el.contentEditable = 'plaintext-only'; if (el.contentEditable !== 'plaintext-only') el.contentEditable = 'true';
  el.setAttribute('role', 'textbox'); el.setAttribute('aria-label', etiqueta); el.dataset.ph = ph; el.textContent = ''; el.dataset.vacia = '1';
  el.addEventListener('input', () => { if (el.textContent.trim()) delete el.dataset.vacia; else el.dataset.vacia = '1'; }); }
/** "Otra versión" with a note for Claude (Eric, 20 Dec 2026: "for this client I might suggest to comp their visit"): a
 *  full-width box above the button, read when it is tapped. */
function notaParaClaude() {
  const b = [...app.querySelectorAll('aside[aria-label^="Conversación"] button, section[role="dialog"] button')].find((x) => x.textContent.trim() === 'Otra versión');
  if (!b || b.previousElementSibling?.dataset?.notaClaude) return;
  const caja = document.createElement('div'); caja.dataset.notaClaude = '1'; caja.style.cssText = 'display: flex; flex-direction: column; gap: 5px; width: 100%;';
  caja.innerHTML = `<label for="nota-claude" style="font-size: 13px; font-weight: 650; color: #69635a;">Qué cambiarle (opcional)</label>
    <textarea id="nota-claude" rows="2" style="width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #c9c2b2; border-radius: 9px; background: #fff; font: 400 16px/1.45 Archivo, system-ui, sans-serif; color: #1c1a18; resize: vertical;" placeholder="Por ejemplo: ofrécele la visita de cortesía, o más corta y en inglés"></textarea>`;
  b.before(caja);
}
function arreglarMensajes({ ETAPAS_C, PERSONAS_C }) {
  notaParaClaude(); montarEntrenar(app);   // "Entrenar a Tito" in Tito's page (Eric only; diseno/app/tito-entrenar.js)
  // search and the phone's filter are not connected: a control that does nothing is not offered
  quitar(app.querySelectorAll('[role="search"]'));
  const buscar = app.querySelector('button[aria-label="Buscar por nombre o tema"]'); if (buscar && buscar.parentElement) quitar([buscar.parentElement]);
  // the team chip pressed
  for (const b of app.querySelectorAll('[role="group"][aria-label="Filtrar por equipo"] button')) { const k = EQUIPOS_C[b.textContent.replace(/\s*\d+$/, '').trim()];
    b.setAttribute('aria-pressed', String(k === estado.equipo)); if (k === estado.equipo) { b.style.background = '#1c1a18'; b.style.color = '#f6f4ee'; b.style.borderColor = '#1c1a18'; } }
  // the order of the list: newest first unless the oldest are asked for
  for (const b of app.querySelectorAll('[role="group"][aria-label="Abiertas por equipo"] button[data-eq]')) { const on = b.dataset.eq === estado.equipo;
    b.setAttribute('aria-pressed', String(on)); if (on) { b.style.textDecoration = 'underline'; b.style.textUnderlineOffset = '4px'; b.style.fontWeight = '700'; } }
  const lugar = app.querySelector('[role="group"][aria-label="Filtrar por equipo"]') || ([...app.querySelectorAll('main button')].find((b) => /Agregar un cliente/.test(b.textContent)) || {}).parentElement;
  // the filter row's two lists (computer): the team and the order
  const selEq = app.querySelector('#app select[aria-label="Equipo"]'), selOr = app.querySelector('#app select[aria-label="Orden de la lista"]');
  if (selEq) { selEq.value = estado.equipo || ''; selEq.addEventListener('change', () => ir(rutaMensajes({ equipo: selEq.value, sel: '' }))); }
  if (selOr) { selOr.value = estado.antiguas ? 'antiguas' : 'nuevas'; selOr.addEventListener('change', () => ir(rutaMensajes({ antiguas: selOr.value === 'antiguas' }))); }
  if (lugar && !estado.resolver && !selOr) { const s = document.createElement('select'); s.setAttribute('aria-label', 'Orden de la lista');
    s.innerHTML = `<option value="">Nuevas primero</option><option value="antiguas"${estado.antiguas ? ' selected' : ''}>Antiguas primero</option>`;
    s.style.cssText = 'font: 600 14px/1.2 Archivo, system-ui, sans-serif; min-height: 44px; padding: 0 12px; border: 1px solid #c9c2b2; border-radius: 999px; background: #fdfcf9; color: #1c1a18; cursor: pointer; margin-left: auto';
    if (lugar.getAttribute('role') === 'group') { lugar.style.flexWrap = 'wrap'; lugar.append(s); } else { lugar.style.flexWrap = 'wrap'; lugar.style.gap = '8px'; s.style.marginLeft = '0'; s.style.minWidth = '0'; lugar.prepend(s); }
    s.addEventListener('change', () => ir(rutaMensajes({ antiguas: s.value === 'antiguas' }))); }
  // Por resolver in the panel is current while the list shows it
  if (estado.resolver) for (const a of app.querySelectorAll('nav[aria-label="Qué muestra el panel"] a')) { const on = /^Por resolver/.test(a.textContent.trim()); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
  // the period: the device's own list over the arrow next to the title
  for (const b of app.querySelectorAll('button[aria-label^="Elegir otro periodo"]')) {
    const s = document.createElement('select'), padre = b.parentElement; s.setAttribute('aria-label', 'Periodo de los mensajes');
    s.innerHTML = DIAS_C.map((v) => `<option value="${v}"${v === estado.dias ? ' selected' : ''}>Últimos ${v} días</option>`).join('');
    if (getComputedStyle(padre).position === 'static') padre.style.position = 'relative';
    // at least 44 px to tap, centred on the arrow
    const w = Math.max(44, b.offsetWidth), h = Math.max(44, b.offsetHeight);
    s.style.cssText = `position: absolute; left: ${b.offsetLeft - (w - b.offsetWidth) / 2}px; top: ${b.offsetTop - (h - b.offsetHeight) / 2}px; width: ${w}px; height: ${h}px; opacity: 0; cursor: pointer; font-size: 16px; border: 0`;
    b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); padre.append(s); s.addEventListener('change', () => ir(rutaMensajes({ dias: s.value, sel: '' })));
  }
  const S = estado.ficha; if (!S) return;
  // the reply: written in place, kept by itself
  const area = areaConv();
  if (area) { area.contentEditable = 'plaintext-only'; if (area.contentEditable !== 'plaintext-only') area.contentEditable = 'true';
    area.setAttribute('role', 'textbox'); area.setAttribute('aria-multiline', 'true'); area.setAttribute('aria-label', 'Respuesta'); area.spellcheck = true; area.style.whiteSpace = 'pre-wrap';
    area.dataset.ph = 'Escribe la respuesta o pídesela a Claude'; if (!area.textContent.trim()) { area.textContent = ''; area.dataset.vacia = '1'; } }
  // the stage: the device's own list laid over the drawn one; the note is written in place
  const caja = selEtapa(), nota = notaEtapa();
  if (caja && nota) { const s = document.createElement('select'), etapas = ETAPAS_C[S.tipo] || ETAPAS_C.venta, actual = S.estado === 'nuevo' ? 'pendiente' : S.estado;
    s.setAttribute('aria-label', 'Etapa'); caja.style.minHeight = '44px'; s.innerHTML = etapas.map(([v, t]) => `<option value="${v}"${v === actual ? ' selected' : ''}>${t}</option>`).join('');
    if (getComputedStyle(caja).position === 'static') caja.style.position = 'relative';
    s.style.cssText = 'position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; font-size: 16px; border: 0';
    s.addEventListener('change', () => { const sp = caja.querySelector('span'); if (sp) sp.textContent = s.options[s.selectedIndex].text.split(':')[0]; });
    caja.append(s); editable(nota, 'Unas palabras de en qué quedó', 'En qué quedó'); }
  if (!document.getElementById('estilo-r')) { const st = document.createElement('style'); st.id = 'estilo-r';
    st.textContent = '[data-vacia]:empty::before { content: attr(data-ph); color: #8a8378; } [role="textbox"][contenteditable]:focus { outline: 2px solid #0a6f7c; outline-offset: 1px; }'; document.head.append(st); }
  estado.personas = PERSONAS_C;
}
/** The reply's box: the block after the "Respuesta · Se guarda sola" line of the card. */
function areaConv() { const n = [...app.querySelectorAll('aside[aria-label^="Conversación"] span, section[role="dialog"] span')].find((x) => /^(Se guarda sola|Guardando…|Guardada)$/.test(x.textContent.trim()));
  return n && n.parentElement ? n.parentElement.nextElementSibling : null; }
const textoConv = () => { const a = areaConv(); return a ? a.innerText.replace(/\u00a0/g, ' ').trim() : ''; };
// How a link reads when a reply is pasted into Gmail: "Reservar aquí" / "Book here", the whole address behind it.
// The same rule as etiquetaLiga in src/ligas.js, which the emails Pulso sends use.
function etiquetaLiga(url, ingles) {
  let u; try { u = new URL(url); } catch { return url; }
  if (/opentable\./.test(u.hostname)) return ingles ? 'Book here' : 'Reservar aquí';
  if (/dosbuhos\.com$/.test(u.hostname) && /^\/menu\/?$/.test(u.pathname)) return ingles ? 'See the menu' : 'Ver el menú';
  if (/google\.[a-z.]+$/.test(u.hostname) && /maps|\/maps/.test(u.hostname + u.pathname)) return ingles ? 'Directions' : 'Cómo llegar';
  return `${u.hostname.replace(/^www\./, '')}${u.pathname.length > 1 ? u.pathname.replace(/\/$/, '') : ''}`;
}
const enIngles = (t) => { const s = String(t).replace(/https?:\/\/\S+/g, ' ');
  if (/^\s*(hi|hello|dear|good (morning|afternoon|evening))\b/i.test(s)) return true; if (/^\s*(hola|buen[oa]s|estimad[oa])\b/i.test(s)) return false;
  return (s.match(/\b(the|and|you|your|we|for|with|here|is|it|our|to|of|per|are)\b/gi) || []).length > (s.match(/\b(el|la|los|las|que|para|con|usted|aquí|tu|es|de|del|y|por|un|una|nuestro|nuestra)\b/gi) || []).length; };
function htmlConLigas(texto) {
  const ingles = enIngles(texto), escH = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const cuerpo = escH(texto).replace(/https?:\/\/[^\s<>"]+[^\s<>".,;:!?)]/g, (u) => { const real = u.replace(/&amp;/g, '&'); return `<a href="${escH(real)}">${escH(etiquetaLiga(real, ingles))}</a>`; });
  return cuerpo.split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
}
/** A reply with links is copied as rich text too, so a paste into Gmail shows the short links; elsewhere the text. */
const copiar = (t, despues) => {
  const rico = /https?:\/\//.test(t) && navigator.clipboard && navigator.clipboard.write && typeof ClipboardItem !== 'undefined';
  const p = !navigator.clipboard ? Promise.reject() : rico
    ? navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([t], { type: 'text/plain' }), 'text/html': new Blob([htmlConLigas(t)], { type: 'text/html' }) })]).catch(() => navigator.clipboard.writeText(t))
    : navigator.clipboard.writeText(t);
  return p.then(() => avisoResena(despues || 'Respuesta copiada.'), () => avisoResena('No se pudo copiar; selecciona el texto y cópialo.'));
};
let guardaConv = null;
app.addEventListener('input', (e) => {
  if (estado.tipo !== 'mensajes' || !estado.ficha) return; const a = areaConv(); if (!a || !a.contains(e.target)) return;
  delete a.dataset.vacia; clearTimeout(guardaConv); const id = estado.ficha.id;
  const nota = [...app.querySelectorAll('aside[aria-label^="Conversación"] span, section[role="dialog"] span')].find((x) => /^(Se guarda sola|Guardando…|Guardada)$/.test(x.textContent.trim()));
  if (nota) nota.textContent = 'Guardando…';
  guardaConv = setTimeout(async () => { const texto = textoConv();
    const res = await fetch(new URL('api/conversacion/borrador', document.baseURI), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(conQuien({ id, texto })) }).catch(() => null);
    if (nota) nota.textContent = res && res.ok ? 'Guardada' : 'Se guarda sola'; if (res && res.ok) { const d = detallesLeidos.get(id); if (d) d.borrador = texto; if (estado.ficha.respuesta) estado.ficha.respuesta.texto = texto; }
    else avisoResena('No se pudo guardar la respuesta. Revisa la conexión.'); }, 900);
});
/** A change to a conversation: sent, then the conversations read again and the page painted with them. */
async function cambiarConv(ruta, cuerpo, { boton, ocupado, listo } = {}) {
  const antes = boton ? boton.textContent : '';
  if (boton) { boton.disabled = true; if (ocupado) boton.textContent = ocupado; }
  try {
    if (LISTA && !quienSoy()) { avisoResena('Elige arriba quién eres: así queda tu nombre en cada cambio.'); pedirQuien(); return null; }
    const res = await fetch(new URL(`api/${ruta}`, document.baseURI), { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(conQuien(cuerpo)) });
    const j = await res.json().catch(() => ({}));
    if (res.status === 401) throw Object.assign(new Error('sin sesión'), { sesion: true });
    if (!res.ok) throw new Error(j.error || `No se pudo (${res.status})`);
    convLeidas.clear(); detallesLeidos.delete(cuerpo.id); if (listo) avisoResena(listo);
    // the conversation stays open after the change, even when it moves to another group of the list
    if (!estado.selDicha && cuerpo.id) ir(rutaMensajes({ sel: cuerpo.id })); else pintar(); return j;
  } catch (e) {
    if (boton) { boton.disabled = false; boton.textContent = antes; }
    avisoResena(e.sesion ? 'Tu sesión terminó. Vuelve a entrar.' : String(e.message || e)); return null;
  }
}
// a small list or a number field put in place of a link of the card (who has it, its value)
function enLugarDe(a, el, alCambiar) { el.style.cssText = 'font: inherit; font-size: 16px; min-height: 44px; padding: 6px 10px; border: 1px solid #b9b2a3; border-radius: 8px; background: #fdfcf9; color: #1c1a18; max-width: 100%';
  a.replaceWith(el); el.focus(); alCambiar(el); }
function tocarMensajes(e) {
  const a = e.target.closest('a[href^="#"], button'), fila = e.target.closest('[data-id]');
  if (!a && !fila) return;
  if (a && a.localName === 'a') e.preventDefault();
  if (e.target.closest('select, input, [contenteditable]')) return;
  const href = a && a.localName === 'a' ? a.getAttribute('href') : '', nav = a && a.closest('nav'), deNav = nav ? nav.getAttribute('aria-label') : '';
  const texto = a ? a.textContent.replace(/\s+/g, ' ').trim() : '', sinN = texto.replace(/\s*\d+$/, ''), rotulo = (a && a.getAttribute('aria-label')) || '', S = estado.ficha;
  if (deNav === 'Secciones') { const s = href.slice(1); if (['reservas', 'ventas', 'resenas', 'mensajes', 'programas'].includes(s)) ir(`#/${s}`); else if (SECCION_NUEVA[s]) ir(SECCION_NUEVA[s]); return; }
  // Equipos and Tito are still the previous app's pages
  if (a && (deNav === 'Vistas' || a.closest('[role="group"][aria-label="Qué ver"]'))) { if (sinN === 'Equipos' || sinN === 'Tito') ir(rutaMensajes({ vista: sinN.toLowerCase(), sel: '' })); else ir(rutaMensajes({ vista: '', resolver: false, pestana: '', sel: '' })); return; }
  if (a && /^Agregar un cliente$/.test(texto)) { agregarCliente(); return; }
  // the tabs, "Ver las N cerradas", the phone's folded closed ones, and what needs a person
  if (a && deNav === 'Estado' && sinN === 'Por resolver') { ir(rutaMensajes({ resolver: true, enfria: false, pestana: '', sel: '' })); return; }
  if (a && (deNav === 'Estado' || deNav === 'Etapa')) { ir(rutaMensajes({ pestana: PESTANA_C[sinN] ?? '', resolver: false, enfria: false, sel: '' })); return; }
  if (a && (/^Ver las \d+ cerradas$/.test(texto) || (a.localName === 'button' && /^Cerradas/.test(texto)))) { ir(rutaMensajes({ pestana: 'cerradas', resolver: false, enfria: false, sel: '' })); return; }
  if (a && href === '#enfriando' && estado.tipo === 'mensajes') { bajarALista = true; ir(rutaMensajes({ enfria: true, resolver: false, pestana: '', sel: '' })); return; }
  if (a && (deNav === 'Qué muestra el panel' || href === '#porresolver')) { const r = /^Por resolver/.test(texto) || href === '#porresolver'; if (href === '#porresolver' && !a.closest('nav')) bajarALista = true; ir(rutaMensajes({ resolver: r, enfria: false, sel: r ? '' : estado.selDicha })); return; }
  // a team: pressed again, it lets go; the header's key of open ones by team filters the same way
  if (a && a.closest('[role="group"][aria-label="Abiertas por equipo"]') && a.dataset.eq && !LISTA) { const k = a.dataset.eq; bajarALista = true; ir(rutaMensajes({ equipo: k !== estado.equipo ? k : '', enfria: false, resolver: false, sel: '' })); return; }
  if (a && a.closest('[role="group"][aria-label="Filtrar por equipo"]')) { const k = EQUIPOS_C[sinN]; ir(rutaMensajes({ equipo: k && k !== estado.equipo ? k : '', sel: '' })); return; }
  // Equipos' table: a team's "Ver" opens the inbox with that team
  if (a && /^#equipo-/.test(href)) { ir(rutaMensajes({ vista: '', equipo: href.slice(8), pestana: '', resolver: false, enfria: false, sel: '' })); return; }
  if (rotulo === 'Cerrar') { ir(rutaMensajes({ sel: '' })); return; }
  if (S && a && a.localName === 'button' && S.respuesta) {
    // the reply: Claude writes it; it goes out the way the person wrote, with the text in it or copied
    const R = S.respuesta, P = R.principal, t = textoConv();
    if (texto === 'Escribir con Claude' || texto === 'Otra versión') { const nota = (app.querySelector('#nota-claude') || {}).value || '';
      cambiarConv('conversacion/borrador', { id: S.id, ...(nota.trim() ? { nota: nota.trim() } : {}) }, { boton: a, ocupado: 'Escribiendo…' }); return; }
    // the team's short reply, fleshed out by Claude: same message and offers, fuller and warmer (Eric, 21 Dec 2026)
    if (texto === 'Mejorar con Claude') { if (!t) { avisoResena('Escribe primero una respuesta corta, con tus palabras, y Claude la mejora.'); return; }
      clearTimeout(guardaConv); cambiarConv('conversacion/borrador', { id: S.id, mejorar: t }, { boton: a, ocupado: 'Mejorando…' }); return; }
    if (texto === 'Copiar') { if (t) copiar(t); else avisoResena('Escribe la respuesta o pídesela a Claude.'); return; }
    // past Meta's 24 hours: the reply copied, and Instagram or Messenger opened to paste it
    if (R.otro && texto === R.otro.texto) { if (!t) { avisoResena('Escribe la respuesta o pídesela a Claude.'); return; }
      copiar(t, 'Respuesta copiada. Pégala en el mensaje y mándala.'); if (R.otro.liga) window.open(R.otro.liga, '_blank', 'noopener'); return; }
    if (texto === 'Abrir el correo' && R.abrirCorreo) { window.open(R.abrirCorreo, '_blank', 'noopener'); return; }
    // sending asks once more on the same button, naming who it goes to
    if (P && P.tipo === 'enviar' && (texto === P.texto || a.dataset.confirma)) {
      if (!t) { avisoResena('Escribe la respuesta o pídesela a Claude.'); return; }
      if (!a.dataset.confirma) { a.dataset.confirma = '1'; const antes = a.innerHTML; a.lastChild.textContent = P.confirma || `Confirmar: enviar a ${P.para}`;
        setTimeout(() => { if (a.isConnected && a.dataset.confirma) { delete a.dataset.confirma; a.innerHTML = antes; } }, 6000); return; }
      delete a.dataset.confirma; clearTimeout(guardaConv);
      cambiarConv(P.ruta || 'conversacion/enviar', { id: S.id, texto: t }, { boton: a, ocupado: 'Enviando…', listo: P.ruta ? `Enviado por ${P.para}.` : `Enviado a ${P.para}.` }); return; }
    if (P && texto === P.texto) {
      if (!t) { avisoResena('Escribe la respuesta o pídesela a Claude.'); return; }
      if (P.tipo === 'wa') { window.open(`${P.liga}?text=${encodeURIComponent(t)}`, '_blank', 'noopener'); return; }
      if (P.tipo === 'correo' && /^mailto:/.test(P.liga)) { location.href = `${P.liga}${P.liga.includes('?') ? '&' : '?'}body=${encodeURIComponent(t)}`; return; }
      copiar(t, P.tipo === 'correo' ? 'Respuesta copiada. Pégala en el correo y mándala.' : 'Respuesta copiada. Pégala en el mensaje y mándala.');
      if (P.liga) window.open(P.liga, '_blank', 'noopener'); return; }
  }
  if (S && a) {
    // answering where the person is: WhatsApp with the greeting written, a call, the email thread, Meta's inbox
    const b = (S.botones || []).find((x) => x.texto === texto);
    if (b && b.liga) { if (/^https?:/.test(b.liga)) window.open(b.liga, '_blank', 'noopener'); else location.href = b.liga; return; }
    if (texto === 'Guardar') { const sEl = selEtapa() && selEtapa().querySelector('select'), estadoN = sEl ? sEl.value : '', n = notaEtapa(), notaT = n ? n.innerText.trim() : '';
      if (estadoN !== 'pendiente' && notaT.length < 5) { avisoResena('Escribe en pocas palabras en qué quedó (por ejemplo: "Le mandé la cotización").'); if (n) n.focus(); return; }
      cambiarConv('conversacion/estado', { id: S.id, estado: estadoN, nota: notaT }, { boton: a, ocupado: 'Guardando…', listo: 'Guardado.' }); return; }
    if (href === '#cambiar') { const s = document.createElement('select'); s.setAttribute('aria-label', 'A quién se la pasas');
      s.innerHTML = `<option value="">Elegir a quién</option>${Object.entries(estado.personas || {}).map(([k, n]) => `<option value="${k}"${k === S.asignado ? ' selected' : ''}>${n}</option>`).join('')}`;
      enLugarDe(a, s, (el) => el.addEventListener('change', () => { if (el.value && el.value !== S.asignado) cambiarConv('conversacion/asignado', { id: S.id, asignado: el.value }, { listo: `Se la pasaste a ${el.options[el.selectedIndex].text.split(' ')[0]}.` }); })); return; }
    if (href === '#valor') { const i = document.createElement('input'); i.type = 'text'; i.inputMode = 'decimal'; i.setAttribute('aria-label', 'Valor en pesos'); i.placeholder = 'Pesos'; i.value = S.valor ? String(S.valor.n) : '';
      enLugarDe(a, i, (el) => { const guardar = () => { const v = Math.round(Number(el.value.replace(/[^\d.]/g, '')));   // the cents keep their point: 25,166.20 was saved as 2,516,620
         if (v > 0 && (!S.valor || v !== S.valor.n)) cambiarConv('conversacion/valor', { id: S.id, valor: v }, { listo: 'Valor guardado.' }); };
        el.addEventListener('keydown', (k) => { if (k.key === 'Enter') { k.preventDefault(); guardar(); } }); el.addEventListener('change', guardar); }); return; }
  }
  // a conversation of the list: on the computer it opens on the right, on the phone in its sheet
  // a row, or a chat on Tito's page: it opens in the inbox (vista '' leaves Tito's page)
  if (fila && fila.dataset.id && !(a && a.localName === 'button')) { if (tel.matches) guardado.set(ultima, scrollY); if (estado.vista === 'tito') bajarAFicha = true; ir(rutaMensajes({ vista: '', sel: fila.dataset.id })); }
}

// ---- the red dot on Mensajes (Eric, 19 Dec 2026: "leads that nobody's answered that seem important... a little
// flashing red dot... once you see the screen once, it won't show again until there's another thing in the inbox") ----
// /api/avisos says, for managers, whether an important lead arrived since they last opened Mensajes (src/avisos.js). The
// dot sits on Mensajes in the section bar (the phone's at the bottom, the computer's at the top) and on the app's icon
// where the phone allows it; opening Mensajes tells the server and puts it away. Read on start, every two minutes in
// view and on coming back to the app.
let aviso = null, seccionAhora = '';
const ESTILO_AVISO = `.aviso-punto{position:absolute;top:5px;left:50%;margin-left:7px;width:10px;height:10px;border-radius:50%;background:#d6452f;box-shadow:0 0 0 2px #fdfcf9;pointer-events:none}
.aviso-punto::after{content:"";position:absolute;inset:0;border-radius:50%;background:#d6452f;animation:aviso-latido 1.8s ease-out infinite}
@keyframes aviso-latido{0%{transform:scale(1);opacity:.65}70%,100%{transform:scale(2.6);opacity:0}}
.nav-a .aviso-punto{position:relative;top:auto;left:auto;margin:0 0 0 2px;box-shadow:none}
@media (prefers-reduced-motion: reduce){.aviso-punto::after{animation:none;opacity:0}}`;
// The same dot on Programas (Eric, 20 Dec 2026): a flyer made in the background is ready, or stopped with a reason.
const AVISOS = { mensajes: (x) => `${x.n === 1 ? 'Un mensaje importante' : `${x.n} mensajes importantes`} sin contestar`,
  programas: (x) => (x.n === 1 ? 'Un flyer listo' : `${x.n} flyers listos`) };
/** Phone taps the drawing leaves under 40 px (the 20 Dec 2026 audit): Mensajes' team chips. */
const ESTILO_TOQUES = '@media (max-width: 899px) { [role="group"][aria-label="Abiertas por equipo"] button { min-height: 40px !important; } }'
  // message bubbles keep their line breaks; links read as short bold labels (Eric, 20 Dec 2026)
  + ' .zf-b, [class$="-zf-b"], [class*="-zf-b "] { white-space: pre-line; overflow-wrap: anywhere; }'
  + ' .zf-b a, [class$="-zf-b"] a, [class*="-zf-b "] a { font-weight: 600; } [data-oculto-b] { display: none !important; }';
// Big figures never run off the screen (Eric, 20 Dec 2026: "Need to make sure it's all on screen"): a header number
// wider than its box, like a year's sales on a phone, shrinks until it fits. Kit classes come prefixed (q6-m-heroe-n).
const CIFRAS = ['heroe-n', 'hero-n', 'van-n'].map((c) => `[class$="-${c}"], [class*="-${c} "], [class="${c}"], [class^="${c} "]`).join(', ');
function ajustarCifras() {
  for (const el of app.querySelectorAll(CIFRAS)) {
    el.style.fontSize = ''; el.style.whiteSpace = 'nowrap';
    const padre = el.parentElement; if (!padre) continue;
    const cs = getComputedStyle(padre), caja = Math.min(padre.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), innerWidth - 24);
    const r = document.createRange(); r.selectNodeContents(el);
    for (let i = 0; i < 4; i++) {
      const ancho = r.getBoundingClientRect().width;
      if (!caja || ancho <= caja) break;
      el.style.fontSize = `${Math.max(22, Math.floor(parseFloat(getComputedStyle(el).fontSize) * (caja / ancho) * 0.98))}px`;
    }
  }
}
let cifrasPendiente = 0;
const cifrasLuego = () => { if (!cifrasPendiente) cifrasPendiente = requestAnimationFrame(() => { cifrasPendiente = 0; ajustarCifras(); }); };
new MutationObserver(cifrasLuego).observe(app, { childList: true, subtree: true });
addEventListener('resize', cifrasLuego);
if (document.fonts) document.fonts.ready.then(cifrasLuego);

function conToques() { if (document.getElementById('estilo-toques')) return; const st = document.createElement('style'); st.id = 'estilo-toques'; st.textContent = ESTILO_TOQUES; document.head.append(st); }
function conAviso(seccion = seccionAhora) {
  seccionAhora = seccion;
  const a0 = aviso && aviso[seccion];
  if (a0 && a0.punto) {
    a0.punto = false;
    fetch(new URL('api/avisos/visto', document.baseURI), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ que: seccion }) }).catch(() => {});
  }
  if (!document.getElementById('aviso-estilo')) { const st = document.createElement('style'); st.id = 'aviso-estilo'; st.textContent = ESTILO_AVISO; document.head.append(st); }
  for (const [que, texto] of Object.entries(AVISOS)) {
    const x = aviso && aviso[que];
    for (const a of app.querySelectorAll(`nav[aria-label="Secciones"] a[href="#${que}"]`)) {
      for (const v of a.querySelectorAll('.aviso-punto')) v.remove();
      if (x && x.punto) a.insertAdjacentHTML('beforeend', `<span class="aviso-punto" role="img" aria-label="${texto(x)}"></span>`);
    }
  }
  const alguno = aviso && Object.keys(AVISOS).some((k) => aviso[k] && aviso[k].punto);
  try { if (navigator.setAppBadge) (alguno ? navigator.setAppBadge() : navigator.clearAppBadge()).catch(() => {}); } catch { /* no badge here */ }
}
async function leerAviso() {
  if (LISTA || document.visibilityState !== 'visible') return;
  try { const r = await pedir('api/avisos'); aviso = { mensajes: r.mensajes || null, programas: r.programas || null }; conAviso(); } catch { /* the dot waits for the next read */ }
}
// the flyer studio, on seeing a job finish while open, asks for the dots now instead of at the next two-minute read
addEventListener('pulso:avisos', () => leerAviso());

// ---- Programas (Eric, 17 Dec 2026): what runs each month, whether it works, and the experiences that would fill it ----
// The section is not in the kit's frames: its link joins every Secciones bar here (a copy of Reseñas' link), and its page
// is drawn by programas.js with the kit's classes, inside the day page's own root and top bar, so it reads like the rest.
// #/programas[/YYYY-MM][/programados|ideas][/p/<id> | /s/<experience>][/editar] | …/nuevo. On a computer the item picked
// opens in the panel on the right (the first of the list when none is); on a phone, as a sheet from the bottom.
const MEGAFONO = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10v4a1 1 0 0 0 1 1h2l6 4V5L7 9H5a1 1 0 0 0-1 1z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M8 15l1.2 4.2"/></svg>';
function conProgramas(seccion) {
  for (const nav of app.querySelectorAll('nav[aria-label="Secciones"]')) {
    const res = nav.querySelector('a[href="#resenas"]'); if (!res || nav.querySelector('a[href="#programas"]')) continue;
    const actual = nav.querySelector('a[aria-current="page"]'), otra = [...nav.querySelectorAll('a')].find((x) => x !== actual) || res;
    const p = res.cloneNode(true); p.setAttribute('href', '#programas'); p.className = otra.className; p.removeAttribute('aria-current'); p.setAttribute('style', otra.getAttribute('style') || '');
    const svg = p.querySelector('svg'); if (svg) svg.outerHTML = MEGAFONO;
    for (const n of p.querySelectorAll('span')) if (!n.querySelector('svg') && /^\d+$/.test(n.textContent.trim())) n.remove();     // Reseñas' own count
    const span = p.querySelector('span:not(:has(svg))'); if (span && svg) span.textContent = 'Programas'; else p.textContent = 'Programas';
    res.after(p);
    if (seccion === 'programas' && actual) { p.className = actual.className; p.setAttribute('style', actual.getAttribute('style') || ''); p.setAttribute('aria-current', 'page');
      actual.className = otra.className; actual.setAttribute('style', otra.getAttribute('style') || ''); actual.removeAttribute('aria-current'); }
  }
}
/** One month of Programas (this one when none is given), kept for a minute like a week. */
const programasLeidos = new Map();
async function programasDe(mes, viejaVale) {
  const k = mes || '', c = programasLeidos.get(k); if (c && Date.now() - c.t < 60_000) return c.r;
  try {
    const r = await pedir(`api/programas${mes ? `?m=${mes}` : ''}`), g = { r, t: Date.now() };
    programasLeidos.set(k, g); programasLeidos.set(r.mes, g); if (r.mes === String(r.hoy).slice(0, 7)) programasLeidos.set('', g);
    return r;
  } catch (e) { if (viejaVale && c && !e.sesion) return c.r; throw e; }
}
const PESTANAS_P = ['programados', 'ideas', 'todos', 'semana'];
/** The year's list (programs and ideas not over, the catalog's next twelve months): the filter "Todo el año" and the
 *  tab "Esta semana" read it. Kept for a minute. */
let anioLeido = null;
async function programasAnio(viejaVale) {
  if (anioLeido && Date.now() - anioLeido.t < 60_000) return anioLeido.r;
  try { const r = await pedir('api/programas/anio'); anioLeido = { r, t: Date.now() }; return r; } catch (e) { if (viejaVale && anioLeido) return anioLeido.r; return null; }
}
/** The list's filters and order (V10), kept while moving between months and tabs; what is folded open on a card. */
let filtroP = {}, abiertoF = '', abiertosP = [], aLaLista = false;
function leerRutaP(resto) {
  const o = { mes: '', pestana: 'programados', sel: '', editar: false, nuevo: false }; let i = 0;
  if (/^\d{4}-(0[1-9]|1[0-2])$/.test(resto[i] || '')) o.mes = resto[i++];
  if (PESTANAS_P.includes(resto[i])) o.pestana = resto[i++];
  if ((resto[i] === 'p' || resto[i] === 's') && resto[i + 1]) { o.sel = `${resto[i]}/${encodeURIComponent(resto[i + 1])}`; i += 2; }
  if (resto[i] === 'editar' && o.sel) o.editar = true; else if (resto[i] === 'nuevo') o.nuevo = true;
  return o;
}
/** The address of a view of Programas: a month (none for this one), a tab, the item picked, editing or new. */
// an idea (s/<clave>) lives in Ideas, not in Programados: a link to one from the calendar's day opens it there
const rutaP = ({ mes = '', pestana = 'programados', sel = '', editar = false, nuevo = false } = {}) => { const hoyM = String((estado.r && estado.r.hoy) || '').slice(0, 7);
  if (sel.startsWith('s/') && pestana === 'programados') pestana = 'ideas';
  return `#/programas${mes && mes !== hoyM ? `/${mes}` : ''}${pestana && pestana !== 'programados' ? `/${pestana}` : ''}${nuevo ? '/nuevo' : sel ? `/${sel}${editar ? '/editar' : ''}` : ''}`; };
async function programas(resto, calla) {
  const pedido = location.hash, q = leerRutaP(resto);
  if (!app.firstChild) fuera('Pulso', '<span>Cargando los programas…</span>');
  let r, actual, partes;
  let anio;
  try { [r, actual, anio, ...partes] = await Promise.all([programasDe(q.mes, calla && estado.tipo === 'programas'), semana(null, true), programasAnio(true), import('./dia.js'), import('./adaptar.js'), import('./programas.js')]); }
  catch (e) { if (location.hash !== pedido) return; noCargo(e, 'los programas'); return; }
  if (location.hash !== pedido) return;
  const [{ construir }, { adaptar }, P] = partes, t = tel.matches, puede = !!yo && yo.rol !== 'Anfitrión';
  const objetivo = estado.tipo === 'programas' && estado.r && estado.r.mes === r.mes ? estado.objetivo || '' : '';
  // the day page's root (the kit's type and colours), its top bar on a computer, its bar and tabs on a phone
  const v = construir(adaptar(actual, { fecha: actual.hoy, ahora: Date.now() })).vistas, caja = document.createElement('div');
  caja.innerHTML = v[t ? 'Hibrido-tel-reservas' : 'Hibrido-reservas'];
  const raiz = caja.querySelector('.pg'), barra = caja.querySelector('header'), tabs = t ? [...caja.querySelectorAll('nav[aria-label="Secciones"]')].pop() : null;
  if (t && barra) { const g = barra.querySelector('[role="group"]'); if (g) g.remove();
    if (puede) barra.insertAdjacentHTML('beforeend', '<button type="button" data-nuevo style="display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 12px; border: 1px solid #3d332c; border-radius: 10px; background: transparent; color: #f1ecdf; font: 600 14px Archivo, system-ui, sans-serif;"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Nuevo</button>'); }
  const dia = estado.tipo === 'programas' && estado.o && estado.o.dia && estado.o.dia.slice(0, 7) === r.mes ? estado.o.dia : '';
  const base = { tel: t, dinero: conVentas(), puede, hoy: r.hoy, pestana: q.pestana, objetivo, ruta: rutaP, dia, filtro: filtroP, anio, abiertoF, abiertos: abiertosP };
  const lista = q.pestana === 'semana' ? [] : P.elementos(r, base), sel = q.nuevo ? '' : q.sel || (!t && lista[0] ? P.llave(lista[0]) : '');
  const o = { ...base, sel, editar: q.editar && !!q.sel, nuevo: q.nuevo };
  const html = `<div class="${raiz ? raiz.className : 'pg'}">${barra ? (t ? `<div>${barra.outerHTML}</div>` : barra.outerHTML) : ''}${P.pagina(r, t ? { ...o, sel: '' } : o)}${tabs ? `<div style="position: sticky; bottom: 0; z-index: 5;">${tabs.outerHTML}</div>` : ''}</div>`;
  estado = { tipo: 'programas', r, q, o, P, objetivo, puede, t: Date.now() };
  // a tab or an aim changes the list in place: the page stays where it was scrolled (Eric, 18 Dec: it jumped to the top)
  poner('programas', 'programas', html, `programas:${r.mes}`);
  { const b = app.querySelector('[data-buscar-p]'); if (b && buscaP) { b.value = buscaP; filtrarP(); } }
  if (!t) { for (const b of app.querySelectorAll('header button')) if (/Nueva reservación/.test(b.textContent) || b.getAttribute('aria-label') === 'Nueva reservación') b.remove();
    prepararFicha(app.querySelector('[data-ficha]')); }
  else if (q.sel || q.nuevo) hojaP();
  if (t) { const n = app.querySelector('[data-meses]'), a = n && n.querySelector('[aria-current]'); if (a) n.scrollLeft = Math.max(0, a.offsetLeft - 24); }
  else { document.getElementById('ficha-p')?.remove(); const f = P.diaElegido(r, o); if (f) { estado.o.dia = f; llenarDiaP(f); } }
  document.getElementById('dia-p')?.remove();
  if (aLaLista) { aLaLista = false; const l = app.querySelector('main section[aria-label="Programas"]'); if (l) scrollTo({ top: Math.max(0, l.getBoundingClientRect().top + scrollY - (t ? 8 : 72)), behavior: 'smooth' }); }
}
// ---- Recorridos y catas (18 Dec 2026), in Ventas: who came on a tour or to a tasting, from what was paid ----
const recorridosLeidos = new Map();
const rutaR = (periodo = 'mes', fecha = '') => `#/ventas/recorridos${periodo !== 'mes' || fecha ? `/${periodo}` : ''}${fecha ? `/${fecha}` : ''}`;
/** Ventas' way into it: a tab after the last of the computer's views, a row at the end of the phone's "Ver más". */
function conRecorridos() {
  for (const nav of app.querySelectorAll('nav[aria-label="Vistas"]')) { const ult = [...nav.querySelectorAll('a')].filter((x) => !x.hasAttribute('aria-current')).pop();
    if (!ult || nav.querySelector('a[href="#recorridos"]')) continue;
    const a = ult.cloneNode(false); a.setAttribute('href', '#recorridos'); a.textContent = 'Recorridos y catas'; [...nav.querySelectorAll('a')].pop().after(a); }
  for (const sec of app.querySelectorAll('section[aria-label="Ver más"]')) { const ult = [...sec.querySelectorAll('a.p-ir')].pop(); if (!ult || sec.querySelector('a[href="#recorridos"]')) continue;
    const a = ult.cloneNode(true); a.setAttribute('href', '#recorridos'); a.removeAttribute('style');
    const t = a.querySelector('.p-ir-t'); if (t) t.innerHTML = '<span class="neg">Recorridos y catas</span><span class="sm sec">Quién vino a un recorrido o a una cata, de lo cobrado.</span>';
    ult.after(a); }
}
async function recorridos(resto, calla) {
  const pedido = location.hash, periodo = ['semana', 'mes', 'anio'].includes(resto[0]) ? resto[0] : 'mes', fecha = /^\d{4}-\d{2}-\d{2}$/.test(resto[1] || '') ? resto[1] : '';
  if (yo && !conVentas()) { location.replace('#/reservas'); return; }
  if (!app.firstChild) fuera('Pulso', '<span>Cargando los recorridos…</span>');
  const k = `${periodo}:${fecha}`, c = recorridosLeidos.get(k);
  let r, actual, partes;
  try { [r, actual, ...partes] = await Promise.all([c && Date.now() - c.t < 60_000 ? c.r : pedir(`api/recorridos?p=${periodo}${fecha ? `&d=${fecha}` : ''}`), semana(null, true), import('./dia.js'), import('./adaptar.js'), import('./recorridos.js')]); }
  catch (e) { if (location.hash !== pedido) return; if (e.status === 403) location.replace('#/reservas'); else noCargo(e, 'los recorridos'); return; }
  if (location.hash !== pedido) return;
  recorridosLeidos.set(k, { r, t: Date.now() });
  const [{ construir }, { adaptar }, R] = partes, t = tel.matches;
  // the day page's root, its top bar on a computer, its bar and tabs on a phone, as Programas borrows them
  const v = construir(adaptar(actual, { fecha: actual.hoy, ahora: Date.now() })).vistas, caja = document.createElement('div');
  caja.innerHTML = v[t ? 'Hibrido-tel-reservas' : 'Hibrido-reservas'];
  const raiz = caja.querySelector('.pg'), barra = caja.querySelector('header'), tabs = t ? [...caja.querySelectorAll('nav[aria-label="Secciones"]')].pop() : null;
  if (barra) { const g = t ? barra.querySelector('[role="group"]') : null; if (g) g.remove(); for (const b of barra.querySelectorAll('button')) if (/Nueva reservación/.test(b.textContent) || b.getAttribute('aria-label') === 'Nueva reservación') b.remove(); }
  const html = `<div class="${raiz ? raiz.className : 'pg'}">${barra ? (t ? `<div>${barra.outerHTML}</div>` : barra.outerHTML) : ''}${R.pagina(r, { tel: t, ruta: rutaR })}${tabs ? `<div style="position: sticky; bottom: 0; z-index: 5;">${tabs.outerHTML}</div>` : ''}</div>`;
  estado = { tipo: 'recorridos', r, t: Date.now() };
  poner('ventas', 'recorridos', html, `recorridos:${k}`);
  // Ventas is the section it belongs to
  for (const nav of app.querySelectorAll('nav[aria-label="Secciones"]')) { const ac = nav.querySelector('a[aria-current="page"]'), ve = nav.querySelector('a[href="#ventas"]');
    if (!ac || !ve || ac === ve) continue; const cls = ve.className, st = ve.getAttribute('style') || '';
    ve.className = ac.className; ve.setAttribute('style', ac.getAttribute('style') || ''); ve.setAttribute('aria-current', 'page');
    ac.className = cls; ac.setAttribute('style', st); ac.removeAttribute('aria-current'); }
}
function tocarRecorridos(e) {
  const a = e.target.closest('a[href^="#"], button'); if (!a) return;
  const nav = a.closest('nav'), deNav = nav ? nav.getAttribute('aria-label') : '', href = a.getAttribute('href') || '';
  if (href.startsWith('#/')) return;                                 // the page's own addresses: periods and arrows
  if (a.localName === 'a') e.preventDefault();
  if (deNav === 'Secciones') { const s = href.slice(1); if (['reservas', 'ventas', 'resenas', 'mensajes', 'programas'].includes(s)) ir(`#/${s}`); return; }
  if (a.getAttribute('aria-label') === 'Actualizar') { recorridosLeidos.clear(); pintar(); }
}
// ---- A day of the calendar (V10): its summary, on the right of the calendar on a computer, in a sheet on a phone ----
const diasLeidos = new Map();
async function detalleDia(f) {
  const c = diasLeidos.get(f); if (c && Date.now() - c.t < 60_000) return c.d;
  const d = await pedir(`api/programa/dia?f=${f}`); diasLeidos.set(f, { d, t: Date.now() }); return d;
}
/** Puts the day's summary where it shows (the panel or the sheet), then its bookings once they are read. */
async function llenarDiaP(f) {
  const pintarEn = (det) => { const { r, o, P } = estado, caja = tel.matches ? document.querySelector('#dia-p [data-dia-caja]') : app.querySelector('[data-dia-panel]');
    if (caja && estado.tipo === 'programas' && (tel.matches || o.dia === f)) caja.innerHTML = P.resumenDia(f, r, { ...o, S: P.siglas(r) }, det, tel.matches); };
  const c = diasLeidos.get(f); pintarEn(c && Date.now() - c.t < 60_000 ? c.d : null);
  if (c && Date.now() - c.t < 60_000) return;
  try { pintarEn(await detalleDia(f)); } catch (e) { pintarEn({ error: String(e.message || e).slice(0, 80) }); }
}
function elegirDiaP(f) {
  if (tel.matches) { hojaDiaP(f); return; }
  estado.o.dia = f;
  const { r, o, P } = estado, cal = app.querySelector('[data-calendario]');
  if (cal) { cal.outerHTML = P.calendarioBanda(r, { ...o, S: P.siglas(r) }); app.querySelector(`[data-cal-dia="${f}"]`)?.focus({ preventScroll: true }); }
  llenarDiaP(f);
}
// ---- the kitchen's capacity (V10): the asterisk opens how it was estimated; Claude can look at the latest data ----
function abrirCapacidadP() {
  document.getElementById('capacidad-p')?.remove();
  const t = tel.matches, fondo = document.createElement('div'); fondo.id = 'capacidad-p';
  fondo.style.cssText = `position: fixed; inset: 0; z-index: 70; background: rgba(28,26,24,.5); display: flex; align-items: ${t ? 'flex-end' : 'center'}; justify-content: center;`;
  fondo.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Lo que puede atender la cocina" class="pg" style="width: 100%; max-width: ${t ? 'none' : '600px'}; max-height: ${t ? '92vh' : '86vh'}; overflow: auto; overscroll-behavior: contain; background: #f6f4ee; border-radius: ${t ? '16px 16px 0 0' : '16px'}; padding: 0 20px calc(22px + env(safe-area-inset-bottom)); box-shadow: 0 20px 50px rgba(0,0,0,.3);">
    <div style="position: sticky; top: 0; z-index: 1; display: flex; justify-content: flex-end; margin: 0 -20px; padding: 4px 4px 0; background: #f6f4ee;"><button type="button" data-cerrar-cap aria-label="Cerrar" style="width: 44px; height: 44px; display: grid; place-items: center; border: 0; background: transparent; color: #1c1a18;"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
    <div data-cap-cuerpo></div></div>`;
  let est = '';
  const pinta = () => { const { r, o, P } = estado; fondo.querySelector('[data-cap-cuerpo]').innerHTML = P.capacidadH(r.capacidad, o, est); };
  fondo.addEventListener('click', async (e) => {
    if (e.target === fondo || e.target.closest('[data-cerrar-cap]')) { fondo.remove(); return; }
    if (!e.target.closest('[data-revisar-capacidad]') || est === 'revisando') return;
    est = 'revisando'; pinta();
    try { const j = await enviarP('api/programa/capacidad', {}); estado.r.capacidad = j.capacidad; est = ''; pinta(); avisoResena('Capacidad revisada.'); pintar(true); }
    catch (err) { est = String(err.message || err); pinta(); }
  });
  document.body.append(fondo); pinta(); fondo.querySelector('[data-cerrar-cap]').focus();
}
// in the band, the day's panel or its sheet: caught before the sheet's own handler
document.addEventListener('click', (e) => { if (estado.tipo === 'programas' && e.target.closest('[data-capacidad]')) { e.preventDefault(); e.stopPropagation(); abrirCapacidadP(); } }, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.getElementById('capacidad-p')) { e.preventDefault(); document.getElementById('capacidad-p').remove(); } });
/** The phone's sheet of a day, in the band's colours. */
function hojaDiaP(f) {
  document.getElementById('dia-p')?.remove();
  const fondo = document.createElement('div'); fondo.id = 'dia-p';
  fondo.style.cssText = 'position: fixed; inset: 0; z-index: 60; background: rgba(28,26,24,.5); display: flex; align-items: flex-end;';
  fondo.innerHTML = `<div role="dialog" aria-modal="true" aria-label="El día" class="pg" style="width: 100%; max-height: 92vh; max-height: 92dvh; overflow: auto; overscroll-behavior: contain; background: #444340; color: #f1ecdf; border-radius: 16px 16px 0 0; border-top: 1px solid rgba(241,236,223,.18); box-shadow: 0 -10px 30px rgba(0,0,0,.35); padding: 0 16px calc(24px + env(safe-area-inset-bottom));">
    <div style="position: sticky; top: 0; z-index: 1; display: flex; align-items: center; justify-content: space-between; margin: 0 -16px 6px; padding: 4px 4px 4px 16px; background: #444340;"><span aria-hidden="true" style="width: 40px; height: 4px; border-radius: 2px; background: rgba(241,236,223,.3);"></span>
      <button type="button" data-cerrar-dia aria-label="Cerrar" style="width: 44px; height: 44px; display: grid; place-items: center; border: 0; background: transparent; color: #f1ecdf;"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
    <div data-dia-caja></div></div>`;
  const cerrar = () => fondo.remove();
  fondo.addEventListener('click', (e) => { if (e.target === fondo || e.target.closest('[data-cerrar-dia]')) { cerrar(); return; }
    const a = e.target.closest('a'); if (a) { cerrar(); tocarProgramas(e); } });
  document.body.append(fondo); llenarDiaP(f); fondo.querySelector('[data-cerrar-dia]').focus();
}
// private events (src/eventos.js): added from a day's summary, in the panel or the phone's sheet; Quitar asks twice
document.addEventListener('submit', async (e) => {
  const form = e.target.closest && e.target.closest('[data-evento-form]'); if (!form || estado.tipo !== 'programas') return;
  e.preventDefault(); if (!estado.puede) return;
  const f = form.dataset.eventoForm, v = Object.fromEntries(new FormData(form)), b = form.querySelector('button[type=submit]');
  b.disabled = true; b.textContent = 'Guardando…';
  try { await enviarP('api/programa/evento', { fecha: f, personas: Number(v.personas), hora: v.hora || '', que: v.que || '' }); diasLeidos.delete(f); avisoResena('Evento agregado.');
    document.getElementById('dia-p')?.remove(); estado.o.dia = f; pintar(true); }
  catch (err) { b.disabled = false; b.textContent = 'Guardar evento'; avisoResena(String(err.message || err)); }
});
document.addEventListener('click', async (e) => {
  const el = e.target.closest && e.target.closest('[data-evento-quitar]'); if (!el || estado.tipo !== 'programas') return;
  e.preventDefault(); e.stopPropagation(); if (!estado.puede || !segundoToque(el, 'Toca otra vez para quitarlo')) return;
  el.disabled = true;
  try { await enviarP('api/programa/evento/quitar', { id: Number(el.dataset.eventoQuitar) }); avisoResena('Evento quitado.'); document.getElementById('dia-p')?.remove(); pintar(true); }
  catch (err) { el.disabled = false; avisoResena(String(err.message || err)); }
}, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.getElementById('dia-p')) { e.preventDefault(); document.getElementById('dia-p').remove(); } });
/** The item in the panel or the sheet. */
const itemP = () => { const { r, o, P } = estado; if (!o.sel) return null;
  const A = o.anio, deAnio = A ? [...A.programas, ...A.sugerencias] : [];
  return P.elementos(r, { ...o, objetivo: '', pestana: 'todos', filtro: null }).find((x) => P.llave(x) === o.sel) || deAnio.find((x) => P.llave(x) === o.sel) || null; };
/** The phone's sheet: the card of the item picked, or its form. */
function hojaP() {
  document.getElementById('ficha-p')?.remove();
  const { r, o, P } = estado, x = itemP();
  if (!x && !o.nuevo) { history.replaceState(null, '', rutaP({ mes: r.mes, pestana: o.pestana })); return; }
  const cuerpo = o.nuevo ? P.formulario(nuevoP(), o) : o.editar ? P.formulario(x, o) : P.tarjeta(x, o);
  const fondo = document.createElement('div'); fondo.id = 'ficha-p';
  fondo.style.cssText = 'position: fixed; inset: 0; z-index: 60; background: rgba(28,26,24,.45); display: flex; align-items: flex-end;';
  fondo.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${P.esc(o.nuevo ? 'Programa nuevo' : x.titulo)}" class="pg" style="width: 100%; max-height: 92vh; max-height: 92dvh; overflow: auto; overscroll-behavior: contain; background: #f6f4ee; border-radius: 16px 16px 0 0; padding: 0 16px calc(24px + env(safe-area-inset-bottom));">
    <div style="position: sticky; top: 0; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 0 -16px 8px; padding: 6px 4px 6px 16px; background: #f6f4ee; border-bottom: 1px solid #dcd6c8;">
      <span style="font-size: 15px; font-weight: 650;">${o.nuevo ? 'Programa nuevo' : o.editar ? 'Editar' : x.clave || x.estado === 'idea' ? 'Idea' : 'Programa'}</span>
      <button type="button" data-accion="cerrar" aria-label="Cerrar" style="width: 44px; height: 44px; display: grid; place-items: center; border: 0; background: transparent; color: #1c1a18;"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
    <div data-ficha>${cuerpo}</div></div>`;
  fondo.addEventListener('click', (e) => { if (e.target === fondo) cerrarHojaP(); else tocarProgramas(e); });
  fondo.addEventListener('change', marcarPlanP);
  document.body.append(fondo); prepararFicha(fondo.querySelector('[data-ficha]'));
  const f = fondo.querySelector('input[name="titulo"]'); if (o.nuevo && f) f.focus();
}
function cerrarHojaP() {
  document.getElementById('ficha-p')?.remove();
  if (estado.tipo !== 'programas') return;
  Object.assign(estado.o, { sel: '', editar: false, nuevo: false }); history.replaceState(null, '', rutaP({ mes: estado.r.mes, pestana: estado.o.pestana }));
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented && document.getElementById('ficha-p') && estado.tipo === 'programas') cerrarHojaP(); });
/** A new program starts in the month on screen (today, when that is this month), with the month as its dates. */
function nuevoP() { const { r } = estado, ini = `${r.mes}-01` < r.hoy ? r.hoy : `${r.mes}-01`, [a, m] = r.mes.split('-').map(Number);
  return { tipo: 'promocion', estado: 'activo', desde: ini, hasta: new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10), objetivos: [] }; }
/** The form's date fields open the house's calendar; its submit saves. */
const llaveFlyer = (x, mes) => (x.clave ? `s:${x.clave}:${x.mes || mes}` : `p:${x.id}`);
function prepararFicha(ficha) {
  // the program's flyers as thumbnails, once there is at least one (flyer.js miniaturas)
  const fl = ficha && ficha.querySelector('[data-flyers]'), xf = fl && itemP();
  if (fl && xf) { fl.dataset.flyers = llaveFlyer(xf, estado.r.mes); import('./flyer.js').then(({ miniaturas }) => miniaturas(fl)).catch(() => {}); }
  const f = ficha && ficha.querySelector('form[data-programa-form]'); if (!f) return;
  const { r, P } = estado, x = estado.o.nuevo ? null : itemP();
  for (const b of f.querySelectorAll('[data-fecha-campo]')) b.addEventListener('click', async () => {
    const { abrirCalendario } = await import('./calendario.js'), campo = f.elements[b.dataset.fechaCampo], pon = (v) => { campo.value = v; b.querySelector('span').textContent = P.textoFecha(v); };
    abrirCalendario({ ancla: b, valor: campo.value, hoy: r.hoy, titulo: b.dataset.fechaCampo === 'desde' ? 'Empieza' : 'Termina', alElegir: pon, alVaciar: b.dataset.fechaCampo === 'hasta' ? () => pon('') : null });
  });
  f.addEventListener('click', (e) => {
    const a = e.target.closest('[data-agregar]'); if (a) { const c = f.querySelector(`[data-filas="${a.dataset.agregar}"]`); c.insertAdjacentHTML('beforeend', P.filaNueva(a.dataset.agregar)); c.lastElementChild.querySelector('input:not([type="hidden"]), select').focus(); return; }
    const q = e.target.closest('[data-quitar-fila]'); if (q) q.closest('[data-fila]').remove();
  });
  const filas = (t) => [...f.querySelectorAll(`[data-fila="${t}"]`)].map((b) => Object.fromEntries([...b.querySelectorAll('[data-k]')].map((i) => [i.dataset.k, i.value])));
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); if (!estado.puede) return;
    const fd = new FormData(f), d = Object.fromEntries(fd), b = f.querySelector('button[type="submit"]'), aviso = f.querySelector('[data-aviso]');
    d.objetivos = fd.getAll('objetivos'); d.dias = fd.getAll('dias'); if (x && x.id) d.id = x.id; else d.estado = 'activo';
    d.recursos = filas('recurso'); d.pasos = filas('paso').map((p) => ({ ...p, hecho: p.hecho === '1' })); d.assets = filas('asset').map((a) => ({ ...a, hecho: a.hecho === '1' })); d.fechas = filas('fecha');
    if (x && x.clave) return;                                       // an experience is programmed from its card, not edited
    b.disabled = true; const antes = b.textContent; b.textContent = 'Guardando…'; aviso.textContent = '';
    try { const j = await enviarP('api/programa', d); anioLeido = null; avisoResena(x ? 'Guardado.' : 'Programa creado.'); ir(rutaP({ mes: r.mes, pestana: !x && estado.o.pestana === 'ideas' ? 'programados' : estado.o.pestana, sel: `p/${j.id}` })); }
    catch (err) { b.disabled = false; b.textContent = antes; aviso.textContent = String(err.message || err); }
  });
}
async function enviarP(ruta, cuerpo) {
  const res = await fetch(new URL(ruta, document.baseURI), { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(cuerpo) });
  const j = await res.json().catch(() => ({})); if (!res.ok) throw new Error(j.error || `No se pudo (${res.status})`);
  programasLeidos.clear(); anioLeido = null; return j;
}
/** A second tap within four seconds confirms what is hard to take back (ending a program, discarding an idea). */
function segundoToque(b, texto) {
  if (b.dataset.seguro === '1') return true;
  const antes = b.textContent; b.dataset.seguro = '1'; b.textContent = texto; b.style.borderColor = '#a3301e'; b.style.color = '#a3301e';
  setTimeout(() => { if (b.isConnected) { b.dataset.seguro = ''; b.textContent = antes; b.style.borderColor = ''; b.style.color = ''; } }, 4000);
  return false;
}
// ---------- Proponer con Claude (Eric, 17 Dec 2026): a window to ask for three ideas and keep the ones you want ----------
// Nothing is added on its own: the window asks (an aim, a line in the team's words), shows the three, and saves only the
// ones marked, as ideas of the month (POST api/programa/ideas). The markup is ventanaPropuestas in programas.js.
let ventanaP = null;
function abrirPropuestas(boton) {
  const raiz = document.createElement('div'); raiz.id = 'propuestas'; document.body.append(raiz);
  ventanaP = { mes: estado.r.mes, objetivo: estado.objetivo || '', pide: '', cargando: false, error: '', ideas: null, elegidas: new Set(), guardando: false, raiz, volver: boton };
  raiz.addEventListener('click', tocarPropuestas);
  raiz.addEventListener('change', (e) => { const i = e.target.dataset.ppIdea; if (i === undefined || !ventanaP) return;
    if (e.target.checked) ventanaP.elegidas.add(Number(i)); else ventanaP.elegidas.delete(Number(i)); pintarPropuestas(); });
  raiz.addEventListener('input', (e) => { if (ventanaP && e.target.matches('[data-pp-pide]')) ventanaP.pide = e.target.value; });
  document.addEventListener('keydown', escPropuestas); window.addEventListener('hashchange', cerrarPropuestas, { once: true });
  document.documentElement.style.overflow = 'hidden';
  pintarPropuestas(); const t = raiz.querySelector('#pp-t'); if (t) t.focus();
}
function pintarPropuestas() {
  const v = ventanaP; if (!v) return;
  const c = v.raiz.querySelector('[data-pp-cuerpo]'), y = c ? c.scrollTop : 0, foco = document.activeElement && v.raiz.contains(document.activeElement) ? document.activeElement : null;
  const clave = foco && (foco.dataset.ppIdea !== undefined ? `[data-pp-idea="${foco.dataset.ppIdea}"]` : foco.dataset.ppObjetivo ? `[data-pp-objetivo="${foco.dataset.ppObjetivo}"]` : foco.matches('[data-pp-pide]') ? '[data-pp-pide]' : '');
  v.raiz.innerHTML = estado.P.ventanaPropuestas(v, estado.r, { ...estado.o, tel: tel.matches });
  const c2 = v.raiz.querySelector('[data-pp-cuerpo]'); if (c2) c2.scrollTop = y;
  if (clave) { const f = v.raiz.querySelector(clave); if (f) f.focus(); }
}
function cerrarPropuestas() {
  const v = ventanaP; if (!v) return; ventanaP = null;
  v.raiz.remove(); document.removeEventListener('keydown', escPropuestas); document.documentElement.style.overflow = '';
  if (v.volver && v.volver.isConnected) v.volver.focus();
}
function escPropuestas(e) { if (e.key === 'Escape') cerrarPropuestas(); }
async function tocarPropuestas(e) {
  const v = ventanaP; if (!v) return;
  if (e.target.matches('[data-pp-velo]') || e.target.closest('[data-pp-cerrar]')) { cerrarPropuestas(); return; }
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.ppObjetivo) { v.objetivo = v.objetivo === b.dataset.ppObjetivo ? '' : b.dataset.ppObjetivo; pintarPropuestas(); return; }
  if (b.hasAttribute('data-pp-pedir')) {
    if (v.cargando) return; v.cargando = true; v.error = ''; pintarPropuestas();
    try { const j = await enviarP('api/programa/proponer', { mes: v.mes, objetivo: v.objetivo, pide: v.pide }); if (ventanaP !== v) return; v.ideas = j.ideas || []; v.elegidas = new Set(); }
    catch (err) { if (ventanaP !== v) return; v.error = String(err.message || err); }
    v.cargando = false; pintarPropuestas(); return;
  }
  if (b.hasAttribute('data-pp-guardar')) {
    if (!v.elegidas.size || v.guardando) return; v.guardando = true; v.error = ''; pintarPropuestas();
    try { const j = await enviarP('api/programa/ideas', { mes: v.mes, ideas: [...v.elegidas].sort((a, c) => a - c).map((i) => v.ideas[i]) });
      cerrarPropuestas(); avisoResena(j.ids.length === 1 ? '1 idea guardada en Ideas.' : `${j.ids.length} ideas guardadas en Ideas.`);
      ir(rutaP({ mes: v.mes, pestana: 'ideas', sel: `p/${j.ids[0]}` })); }
    catch (err) { if (ventanaP !== v) return; v.guardando = false; v.error = String(err.message || err); pintarPropuestas(); }
  }
}
async function tocarProgramas(e) {
  const el = e.target.closest('[data-llave], a[href^="#"], button'); if (!el) return;
  if (el.closest('form') && el.getAttribute('type') !== 'button') return;
  const nav = el.closest('nav'), deNav = nav ? nav.getAttribute('aria-label') : '', href = el.getAttribute('href') || '';
  if (el.localName === 'a') e.preventDefault();
  const { r, o } = estado, mes = r.mes;
  if (deNav === 'Secciones') { const s = href.slice(1); if (['reservas', 'ventas', 'resenas', 'mensajes', 'programas'].includes(s)) ir(`#/${s}`); return; }
  if (el.getAttribute('aria-label') === 'Actualizar') { programasLeidos.clear(); pintar(); return; }
  if (el.dataset.mes) { ir(rutaP({ mes: el.dataset.mes, pestana: o.pestana })); return; }
  if (el.dataset.pestana) { ir(rutaP({ mes, pestana: el.dataset.pestana })); return; }
  if (el.dataset.objetivo !== undefined && el.localName === 'button') { estado.objetivo = estado.objetivo === el.dataset.objetivo ? '' : el.dataset.objetivo; ir(rutaP({ mes, pestana: o.pestana })); return; }
  if (el.dataset.llave) { if (tel.matches) guardado.set(ultima, scrollY); ir(rutaP({ mes, pestana: o.pestana, sel: el.dataset.llave })); return; }
  if (el.hasAttribute('data-nuevo')) { ir(rutaP({ mes, pestana: o.pestana, nuevo: true })); return; }
  if (el.hasAttribute('data-proponer')) { abrirPropuestas(el); return; }
  if (el.dataset.calDia) { elegirDiaP(el.dataset.calDia); return; }
  // "Ver las ideas de diciembre": the Ideas tab, and the page goes down to the list (it changed below the fold before)
  if (el.hasAttribute('data-a-lista')) { aLaLista = true; ir(href); return; }
  if (el.dataset.quitarF) { const [k, v] = [el.dataset.quitarF.slice(0, el.dataset.quitarF.indexOf(':')), el.dataset.quitarF.slice(el.dataset.quitarF.indexOf(':') + 1)];
    filtroP = k === 'anio' ? { ...filtroP, anio: false } : { ...filtroP, [k]: (filtroP[k] || []).filter((q) => q !== v) }; abiertoF = ''; ir(rutaP({ mes, pestana: o.pestana })); return; }
  if (el.hasAttribute('data-limpiar-f')) { filtroP = { orden: filtroP.orden || '' }; abiertoF = ''; ir(rutaP({ mes, pestana: o.pestana })); return; }
  if (el.hasAttribute('data-abrir-filtros')) { hojaFiltrosP(); return; }
  // the band's own links (a month on the phone, a day of the calendar, the month's ideas): any route of the app
  if (el.localName === 'a' && /^#\/[a-z]/.test(href)) { if (tel.matches) guardado.set(ultima, scrollY); ir(href); return; }
  const acc = el.dataset.accion; if (!acc) return;
  if (acc === 'cerrar') { cerrarHojaP(); return; }
  const x = itemP();
  if (acc === 'cancelar') { if (tel.matches && !x) { cerrarHojaP(); return; } ir(rutaP({ mes, pestana: o.pestana, sel: o.nuevo ? '' : o.sel })); return; }
  if (!x) return;
  if (acc === 'editar') { ir(rutaP({ mes, pestana: o.pestana, sel: o.sel, editar: true })); return; }
  if (acc === 'copiar') { const t = String(x[el.dataset.que] || ''), P = estado.P, lz = el.dataset.que === 'imagen' && P && t.includes(P.PEGAR);
    copiar(lz ? P.paraPegar(t) : t, lz ? 'Prompt copiado. Adjunta la foto en ChatGPT antes de pegarlo.' : 'Copiado.'); return; }
  // the flyer studio (flyer.js): a program by its id, a suggested experience by its catalog key and month
  // a thumbnail opens that flyer; "+ Otra idea" opens the studio on a new one
  if (acc === 'flyer') { const { abrirFlyer } = await import('./flyer.js'); abrirFlyer({ llave: el.dataset.flyerLlave || llaveFlyer(x, mes), titulo: x.titulo, volver: el, id: Number(el.dataset.flyerId) || 0, nuevo: el.dataset.nuevo === '1' }); return; }
  if (acc === 'copiar-asset') { copiar(String(((x.assets || []).find((a) => a.id === el.dataset.asset) || {}).texto || ''), 'Copiado.'); return; }
  if (acc === 'terminar' && !segundoToque(el, 'Toca otra vez para terminarlo')) return;
  if (acc === 'descartar' && !segundoToque(el, 'Toca otra vez para descartarla')) return;
  const antes = el.textContent; el.disabled = true; el.textContent = /^escribir/.test(acc) ? 'Claude está escribiendo…' : 'Un momento…';
  try {
    if (acc === 'programar') { const j = await enviarP('api/programa', x.clave ? { sugerencia: x.clave, mes: x.mes || mes } : { id: x.id, estado: 'activo' });
      avisoResena('Programado. Revisa sus fechas y su meta.'); ir(rutaP({ mes, pestana: o.pestana === 'ideas' ? 'programados' : o.pestana, sel: `p/${j.id}` })); return; }
    if (acc === 'descartar') { await enviarP('api/programa/descartar', x.clave ? { sugerencia: x.clave, mes } : { id: x.id }); avisoResena(x.clave ? 'Descartada para este mes.' : 'Quitado de la lista.');
      if (tel.matches) cerrarHojaP(); ir(rutaP({ mes, pestana: o.pestana })); return; }
    if (['pausar', 'reanudar', 'terminar'].includes(acc)) { await enviarP('api/programa/estado', { id: x.id, estado: { pausar: 'pausado', reanudar: 'activo', terminar: 'terminado' }[acc] });
      avisoResena({ pausar: 'Pausado.', reanudar: 'Corre otra vez.', terminar: 'Terminado.' }[acc]); ir(rutaP({ mes, pestana: o.pestana, sel: o.sel })); return; }
    if (acc === 'escribir-asset') { await enviarP('api/programa/escribir', { id: x.id, que: 'asset', asset: el.dataset.asset }); avisoResena('Escrito.');
      if (!abiertosP.includes('assets')) abiertosP.push('assets'); pintar(true); return; }
    if (acc === 'escribir') { await enviarP('api/programa/escribir', x.clave ? { sugerencia: x.clave, mes: x.mes || mes, que: el.dataset.que } : { id: x.id, que: el.dataset.que });
      avisoResena({ brief: 'Brief listo.', imagen: 'Prompt de imagen listo.', cocina: 'Brief para cocina listo.' }[el.dataset.que] || 'Listo.');
      programasLeidos.clear(); pintar(true); return; }
  } catch (err) { if (el.isConnected) { el.disabled = false; el.textContent = antes; } avisoResena(String(err.message || err)); }
}
app.addEventListener('change', (e) => { if (estado.tipo !== 'programas') return; const i = e.target, { r, o } = estado;
  if (i.matches('[data-objetivo-sel]')) { estado.objetivo = i.value; ir(rutaP({ mes: r.mes, pestana: o.pestana })); return; }
  if (i.dataset.f) { const k = i.dataset.f, xs = new Set(filtroP[k] || []); if (i.checked) xs.add(i.value); else xs.delete(i.value); filtroP = { ...filtroP, [k]: [...xs] }; abiertoF = k; ir(rutaP({ mes: r.mes, pestana: o.pestana })); return; }
  if (i.dataset.fmes) { filtroP = { ...filtroP, anio: i.dataset.fmes === 'anio' }; abiertoF = ''; ir(rutaP({ mes: r.mes, pestana: o.pestana })); return; }
  if (i.dataset.orden !== undefined && i.type === 'radio') { filtroP = { ...filtroP, orden: i.dataset.orden }; abiertoF = ''; ir(rutaP({ mes: r.mes, pestana: o.pestana })); return; }
  marcarPlanP(e); });
/** A step of a launch plan or an asset ticked: saved at once, then the page reads again. */
async function marcarPlanP(e) {
  const i = e.target, paso = i.dataset.paso, asset = i.dataset.assetHecho; if (!paso && !asset) return;
  i.disabled = true;
  try { await enviarP(paso ? 'api/programa/paso' : 'api/programa/asset', paso ? { id: Number(i.dataset.programa), paso, hecho: i.checked } : { id: Number(i.dataset.programa), asset, hecho: i.checked });
    anioLeido = null; avisoResena(i.checked ? 'Hecho.' : 'Pendiente otra vez.'); pintar(true); }
  catch (err) { i.disabled = false; i.checked = !i.checked; avisoResena(String(err.message || err)); }
}
// a menu of the filter bar: one open at a time, closed by a tap outside; a card's folds remember being open
document.addEventListener('toggle', (e) => { const d = e.target; if (estado.tipo !== 'programas' || !(d instanceof HTMLDetailsElement)) return;
  if (d.dataset.filtro) { if (d.open) { abiertoF = d.dataset.filtro; for (const o of document.querySelectorAll('details[data-filtro][open]')) if (o !== d) o.open = false; } else if (abiertoF === d.dataset.filtro) abiertoF = ''; }
  if (d.dataset.plegable) { const k = d.dataset.plegable; abiertosP = d.open ? [...new Set([...abiertosP, k])] : abiertosP.filter((x) => x !== k);
    const sm = d.querySelector('summary > span:last-child'); if (sm && sm.firstChild) sm.firstChild.textContent = d.open ? 'Plegar' : k === 'plan' ? 'Ver los pasos' : 'Ver las piezas'; } }, true);
document.addEventListener('click', (e) => { if (estado.tipo === 'programas' && !e.target.closest('details[data-filtro]')) for (const d of document.querySelectorAll('details[data-filtro][open]')) { d.open = false; abiertoF = ''; } });
/** The phone's sheet of filters: chosen there, applied with its button. */
async function hojaFiltrosP() {
  document.getElementById('filtros-p')?.remove();
  let d = JSON.parse(JSON.stringify(filtroP));
  const fondo = document.createElement('div'); fondo.id = 'filtros-p';
  fondo.style.cssText = 'position: fixed; inset: 0; z-index: 60; background: rgba(28,26,24,.45); display: flex; align-items: flex-end;';
  fondo.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Filtrar y ordenar" class="pg" style="width: 100%; max-height: 92vh; max-height: 92dvh; overflow: auto; overscroll-behavior: contain; background: #f6f4ee; border-radius: 16px 16px 0 0; padding: 0 16px;">
    <div style="position: sticky; top: 0; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 0 -16px; padding: 6px 4px 6px 16px; background: #f6f4ee; border-bottom: 1px solid #dcd6c8;">
      <span style="font-size: 17px; font-weight: 700;">Filtrar y ordenar</span><span style="display: flex; align-items: center;"><button type="button" data-limpiar-hoja style="min-height: 44px; padding: 0 10px; border: 0; background: transparent; color: #0a6f7c; font: 650 15px Archivo, system-ui, sans-serif;">Limpiar</button>
      <button type="button" data-cerrar-hoja aria-label="Cerrar" style="width: 44px; height: 44px; display: grid; place-items: center; border: 0; background: transparent; color: #1c1a18;"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></span></div>
    <div data-hoja-cuerpo></div></div>`;
  const { r, o, P } = estado, caja = fondo.querySelector('[data-hoja-cuerpo]');
  const pinta = () => { const y = fondo.firstElementChild.scrollTop, n = estado.o.pestana === 'semana' ? 0 : P.elementos(r, { ...o, filtro: d, anio: estado.o.anio }).length;
    caja.innerHTML = P.hojaFiltros(r, o, d, n); fondo.firstElementChild.scrollTop = y; };
  const cerrar = () => fondo.remove();
  fondo.addEventListener('click', async (e) => {
    if (e.target === fondo || e.target.closest('[data-cerrar-hoja]')) { cerrar(); return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-limpiar-hoja')) { d = {}; pinta(); return; }
    if (b.dataset.fo !== undefined) { d.orden = b.dataset.fo; pinta(); return; }
    if (b.dataset.fm) { d.anio = b.dataset.fm === 'anio'; if (d.anio && !estado.o.anio) { estado.o.anio = await programasAnio(true); } pinta(); return; }
    if (b.dataset.fc) { const k = b.dataset.fc.slice(0, b.dataset.fc.indexOf(':')), v = b.dataset.fc.slice(b.dataset.fc.indexOf(':') + 1), xs = new Set(d[k] || []); if (xs.has(v)) xs.delete(v); else xs.add(v); d[k] = [...xs]; pinta(); return; }
    if (b.dataset.mes) { filtroP = { ...d, anio: false }; cerrar(); ir(rutaP({ mes: b.dataset.mes, pestana: o.pestana })); return; }
    if (b.hasAttribute('data-aplicar-f')) { filtroP = d; cerrar(); ir(rutaP({ mes: r.mes, pestana: o.pestana })); }
  });
  document.body.append(fondo); pinta();
}
app.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || estado.tipo !== 'programas') return; const f = e.target.closest('[data-llave]'); if (f && f.localName !== 'a') { e.preventDefault(); ir(rutaP({ mes: estado.r.mes, pestana: estado.o.pestana, sel: f.dataset.llave })); } });

/** A link in the previous app's form (#c/30/conv/<id>, #r/<date>, #v/<period>/<date>, #e) to the same page in this one;
 *  only what has no page here yet goes on to the previous app (Eric, 16 Dec 2026: no vestiges of the old app). */
function deLigaVieja(h) { const p = h.slice(1).split('/'), F = /^\d{4}-\d{2}-\d{2}$/;
  if (p[0] === 'c') { const d = DIAS_C.includes(p[1]) ? p[1] : '30', pre = `#/mensajes${d === '30' ? '' : `/${d}`}`, r = p.slice(DIAS_C.includes(p[1]) ? 2 : 1);
    if (!r.length) return pre; if (r[0] === 'equipos' || r[0] === 'tito') return `${pre}/${r[0]}`; if (r[0] === 'conv' && r[1]) return `${pre}/c/${encodeURIComponent(r[1])}`; return pre; }
  if (p[0] === 'r') return F.test(p[1] || '') ? `#/reservas/${p[1]}` : '#/reservas';
  if (p[0] === 'v') { const per = ['dia', 'semana', 'mes', 'anio'].includes(p[1]) ? p[1] : 'dia'; return F.test(p[2] || '') ? `#/ventas/${per}/${p[2]}` : `#/ventas/${per}`; }
  if (p[0] === 'e') return '#/resenas';
  return ''; }
// Never reload under someone partway through a flyer: its steps take minutes, and a reload would cut the one running.
const ocupada = () => !!document.getElementById('flyer');
async function pintar(calla) {
  // a newer version of the app has been published (see the end of this file): load it, at this same address. When the
  // page is only reading again by itself, not while someone is partway down it.
  if (nueva && (calla !== true || scrollY < 40) && !ocupada()) { location.reload(); return; }
  const h = decodeURIComponent(location.hash);
  if (/^#(r|v|c|e)(\/|$)/.test(h)) { const n = deLigaVieja(h); location.replace(n || '#/reservas'); return; }
  if (EN_CASA) {
    const deDatos = /^#\/dia\/([^/]+)(?:\/([\w-]+))?$/.exec(h);
    if (deDatos) { const [{ construir }, datos] = await Promise.all([import('./dia.js'), fetch(new URL(`${deDatos[2] || 'muestra-datos'}.json`, AQUI)).then((r) => r.json())]), p = construir(datos), v = deDatos[1];
      estado = { tipo: 'prueba' }; document.body.className = `s-${/ventas/.test(v) ? 'ventas' : /resena/.test(v) ? 'resenas' : /mensajes|conversacion/.test(v) ? 'mensajes' : 'reservas'} v-${v.startsWith('Dia-') ? `Dia-${v === 'Dia-tel' ? 'tel-' : ''}${p.otroDia}` : v.replace('Hibrido-', '')}`; app.innerHTML = p.vistas[v]; listo(); return; }
    const deMarco = /^#\/marco\/(.+)$/.exec(h);
    if (deMarco) { const { marcos } = await import('./muestra.js'), m = marcos[deMarco[1]]; if (!m) { fuera('Pulso', `<span>No existe el marco ${deMarco[1].replace(/[<&]/g, '')}.</span>`); return; }
      estado = { tipo: 'prueba' }; document.body.className = `s-${m.seccion} v-${deMarco[1].replace('Hibrido-', '')}`; app.innerHTML = m.html; listo(); return; }
  }
  const partes = h.replace(/^#\/?/, '').split('/').filter(Boolean), sec = partes[0] || (LISTA ? 'mensajes' : 'reservas');
  if (LISTA && sec !== 'mensajes') { location.replace('#/mensajes'); return; }
  if (sec === 'ventas' && partes[1] === 'recorridos') return recorridos(partes.slice(2), calla === true);
  if (sec === 'ventas') return ventasSemana(partes.slice(1), calla === true);
  if (sec === 'resenas') return resenas(partes.slice(1), calla === true);
  if (sec === 'mensajes') return mensajes(partes.slice(1), calla === true);
  if (sec === 'programas') return programas(partes.slice(1), calla === true);
  if (sec !== 'reservas') { if (SECCION_NUEVA[sec]) location.replace(SECCION_NUEVA[sec]); else location.replace('#/reservas'); return; }
  return partes[1] === 'semana' ? dosSemanas(partes.slice(2), calla === true) : partes[1] === 'meses' ? unMes(partes.slice(2), calla === true) : dia(partes.slice(1), calla === true);
}

// ---- what a tap does ----
const ligaGuestCenter = (f) => `https://guestcenter.opentable.com/restaurant/${RID}/front-of-house/reservations/${f}`;
const abrir = (u) => window.open(u, '_blank', 'noopener');
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MESES_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** The booking in the card: the one in the address, else the row the page marked as current. */
const reservaEnFicha = () => { const id = estado.sel || (app.querySelector('[data-id][aria-current="true"]') || {}).dataset?.id, d = estado.r.dias.find((x) => x.fecha === estado.fecha);
  return (d && d.reservas.find((x) => String(x.id) === String(id))) || null; };
// The phone as today's app reads it (telDe, public/app.js): ten digits with no country code are a Mexican number.
const telDe = (h) => { const d = String((h && h.telefono) || '').replace(/\D/g, ''); if (d.length < 8) return null; return { tel: String(h.telefono).trim().startsWith('+') ? `+${d}` : d, wa: d.length === 10 ? `52${d}` : d }; };
// The message today's app writes (mensajeConfirmar, public/app.js): Spanish for Mexican numbers, English for the rest.
function mensaje(x, confirmar, fecha = estado.fecha) {
  const t = telDe(x.huesped), es = t.wa.startsWith('52'), [y, m, d] = fecha.split('-').map(Number), w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const primero = String((x.huesped && x.huesped.nombre) || '').split(' ')[0], n = x.personas || 0, hora = x.hora || '';
  if (!confirmar) return es ? `Hola${primero ? ` ${primero}` : ''}, le escribimos de Bodega Dos Búhos sobre su reservación${hora ? ` de las ${hora}` : ''}.` : `Hi${primero ? ` ${primero}` : ''}, this is Bodega Dos Búhos about your reservation${hora ? ` at ${hora}` : ''}.`;
  return es ? `Hola${primero ? ` ${primero}` : ''}, le escribimos de Bodega Dos Búhos para confirmar su reservación del ${DIAS[w]} ${d} de ${MESES[m - 1]} a las ${hora}${n ? ` para ${n} ${n === 1 ? 'persona' : 'personas'}` : ''}. ¿Nos confirma su asistencia? ¡Gracias!`
    : `Hi${primero ? ` ${primero}` : ''}, this is Bodega Dos Búhos confirming your reservation on ${DIAS_EN[w]}, ${MESES_EN[m - 1]} ${d} at ${hora}${n ? ` for ${n} ${n === 1 ? 'guest' : 'guests'}` : ''}. Could you confirm you're coming? Thank you!`;
}
const enCompu = () => matchMedia('(min-width: 900px) and (pointer: fine)').matches;
// "Elegir otra fecha": the house's own calendar (calendario.js; Eric, 17 Dec 2026: the browser's one "looks like Windows
// 95" and opened in the top left corner). Under the button on a computer, a sheet on a phone; each day shows the people
// booked, from the month's counts (/api/mes, no names, no money).
async function elegirFecha(ancla) {
  const { abrirCalendario } = await import('./calendario.js');
  abrirCalendario({ ancla, valor: estado.fecha, hoy: estado.r.hoy, titulo: 'Elegir otra fecha', nota: 'personas con reservación',
    contar: (m) => mesDe(m, true).then((r) => new Map((r.dias || []).filter((d) => d.reservadas > 0).map((d) => [d.fecha, d.reservadas]))),
    alElegir: (f) => { if (FECHA.test(f)) ir(rutaDia({ fecha: f, sel: null, hoja: null })); } });
}

app.addEventListener('click', (e) => {
  if (estado.tipo === 'prueba') return;                         // a frame opened to be compared is left as drawn
  if (e.target.closest('[data-reintentar]')) { e.preventDefault(); semanas.clear(); mesesLeidos.clear(); ventasLeidas.clear(); resenasLeidas.clear(); convLeidas.clear(); detallesLeidos.clear(); pintar(); return; }
  if (e.target.closest('[data-entrar]')) { e.preventDefault(); location.reload(); return; }   // the Hub answers with its sign-in page
  if (estado.tipo === 'resenas') { tocarResenas(e); return; }
  if (estado.tipo === 'mensajes') { tocarMensajes(e); return; }
  if (estado.tipo === 'programas') { tocarProgramas(e); return; }
  if (estado.tipo === 'recorridos') { tocarRecorridos(e); return; }
  const a = e.target.closest('a[href^="#"], button'), fila = e.target.closest('[data-id]'), enDia = estado.tipo === 'dia', enMes = estado.tipo === 'mes', enVentas = estado.tipo === 'ventas';
  const semanaDelMes = enMes ? e.target.closest('[data-fecha]') : null;          // a week's row on the Meses page
  if ((!a && !fila && !semanaDelMes) || (!enDia && !enMes && !enVentas && estado.tipo !== 'semana')) return;
  if (a && a.localName === 'a') e.preventDefault();             // the frames' own addresses (#todas, #ficha) are not routes
  const href = a && a.localName === 'a' ? a.getAttribute('href') : '', nav = a && a.closest('nav'), deNav = nav ? nav.getAttribute('aria-label') : '';
  if (href === '#recorridos') { ir(rutaR()); return; }
  const texto = a ? a.textContent.replace(/\s+/g, ' ').trim().replace(/\s*\d+$/, '') : '', rotulo = (a && a.getAttribute('aria-label')) || '';
  const hoy = enDia ? estado.r.hoy : estado.hoy, enPantalla = enDia ? estado.fecha : hoy;
  // the sections that are not connected yet open in the app before the redesign, with their real data
  if (deNav === 'Secciones') { const s = href.slice(1); if (['reservas', 'ventas', 'resenas', 'mensajes', 'programas'].includes(s)) ir(`#/${s}`); else if (SECCION_NUEVA[s]) ir(SECCION_NUEVA[s]); return; }
  // Día, Semana, Meses: tabs on the computer, the segmented control at the top on the phone. Each opens on what is on
  // screen: the week or the month of the day shown, the first week of a month that is not this one.
  if (a && ['Día', 'Semana', 'Meses'].includes(texto) && (deNav === 'Vistas' || /(^|[\s-])seg-mb(\s|$)/.test(a.className))) {
    const esteMes = hoy.slice(0, 7), mesVisto = enMes ? estado.r.mes : enDia ? estado.fecha.slice(0, 7) : estado.a.desde <= hoy && hoy <= estado.a.hasta ? esteMes : estado.a.hasta.slice(0, 7);
    const primerDia = enMes ? (estado.r.dias.find((x) => x.abierto && x.fecha.slice(0, 7) === estado.r.mes) || {}).fecha : null;
    if (texto === 'Día') ir('#/reservas');
    else if (texto === 'Semana') ir(`#/reservas/semana${enMes ? (mesVisto === esteMes || !primerDia ? '' : `/${primerDia}`) : enPantalla === hoy ? '' : `/${enPantalla}`}`);
    else ir(`#/reservas/meses${mesVisto === esteMes ? '' : `/${mesVisto}`}`);
    return; }
  if (a && a.localName === 'button' && rotulo === 'Actualizar') { semanas.clear(); mesesLeidos.clear(); ventasLeidas.clear(); pintar(); return; }
  if (a && a.localName === 'button' && texto === 'Nueva reservación') { abrir(ligaGuestCenter(enPantalla)); return; }
  // Por resolver is not connected yet either: today's list of it is on the day page of the app before the redesign
  // Por resolver: the group of that name in the day's own list (it used to open the previous app)
  // the computer's day list has Por resolver as its first tab
  if (href === '#porresolver' && enDia && !tel.matches && a && a.closest('nav[aria-label="Estado"]')) { ir(rutaDia({ pestana: 'porresolver', sel: estado.sel, hoja: null })); return; }
  if (href === '#porresolver') { const g = [...app.querySelectorAll('h2, h3')].find((h) => /^Por resolver/.test(h.textContent.trim()));
    if (g) scrollTo({ top: Math.max(0, g.getBoundingClientRect().top + scrollY - 90), behavior: 'smooth' }); return; }
  if (enDia && a) {                                             // ---- the day's list: its tabs, visit types and summary ----
    const pest = { Todas: '', 'Por llegar': 'porllegar', 'En mesa': 'enmesa', Atendidas: 'atendidas', Canceladas: 'canceladas' };
    if (deNav === 'Estado' && texto in pest) { ir(rutaDia({ pestana: pest[texto], sel: tel.matches ? null : estado.sel, hoja: null })); return; }
    if (a.closest('[role="group"][aria-label="Filtrar por a qué vienen"]')) { const k = a.dataset.tipo || ''; ir(rutaDia({ vtipo: k && k !== estado.vtipo ? k : '', hoja: null })); return; }
    if (a.localName === 'button' && /^Ya atendidas/.test(a.textContent.trim())) { ir(rutaDia({ pestana: 'atendidas', sel: null, hoja: null })); return; }
    if (href === '#resumen' && !tel.matches) { ir(rutaDia({ hoja: estado.hoja === 'resumen' ? null : 'resumen' })); return; }
    if (href === '#reservacion') { ir(rutaDia({ hoja: null })); return; }
  }
  if (enVentas) {                                               // ---- Ventas: the week's summary and its reports ----
    const r = estado.r;
    if (a && a.localName === 'button') {
      // the arrows: the period before or after (a day skips the closed Mondays and Tuesdays). One before Parrot has only
      // each day's totals: the page itself sends it to the app before the redesign.
      const per = estado.periodo, ant = /^(Día|Semana|Mes|Año) anterior$/.test(rotulo), sig = /^(Día|Semana|Mes|Año) siguiente$/.test(rotulo);
      if (ant) { ir(rutaVentas({ periodo: per, fecha: per === 'dia' ? diaAbierto(r.anterior, -1) : r.anterior })); return; }
      if (sig) { const f = per === 'dia' ? diaAbierto(r.siguiente, 1) : r.siguiente; if (!a.disabled && f <= r.hoy) ir(rutaVentas({ periodo: per, fecha: f })); return; }
      if (['Hoy', 'Esta semana', 'Este mes', 'Este año'].includes(texto)) { ir(rutaVentas({ periodo: per, fecha: '' })); return; }
      // the product table's order
      if (a.closest('[aria-label="Orden"]')) { ir(rutaVentas({ piezas: texto === 'Por piezas' })); return; }
      // the periods: the one picked, on the date on screen (a day: the last one of the period that sold)
      const periodo = { Día: 'dia', Semana: 'semana', Mes: 'mes', Año: 'anio' }[texto];
      if (periodo && a.closest('[aria-label="Periodo"]') && periodo !== per) {
        const conVenta = per === 'anio' ? null : (r.serie || []).filter((d) => !d.futuro && (d.cuentas || 0) > 0).map((d) => d.fecha).pop();
        const f = periodo === 'dia' ? conVenta || (r.corte && r.corte <= r.hoy ? r.corte : r.hoy) : (r.corte || r.desde);
        ir(rutaVentas({ periodo, fecha: periodo === 'dia' || (f < r.hoy) ? f : '' })); }
      return;
    }
    if (!a) return;
    // the week's reports, all four connected: a tab, a link of the summary into one, a row of the phone's "Ver más"
    const destino = deNav === 'Vistas' ? texto : { '#productos': 'Productos y vino', '#Productos y vino': 'Productos y vino', '#Resumen': 'Resumen', '#horas': 'Horas', '#Horas': 'Horas', '#huespedes': 'Huéspedes', '#Huéspedes': 'Huéspedes' }[href];
    if (destino in INFORME_DE) ir(rutaVentas({ informe: INFORME_DE[destino] }));
    // the product table: every product listed, or the first fourteen again; the wine by label: every label, or the first eight
    else if (href === '#todos' || href === '#menos') { alInicioDeLista = href === '#menos'; ir(rutaVentas({ todos: href === '#todos' })); }
    else if (href === '#vinos' || href === '#menosvinos') ir(rutaVentas({ vinos: href === '#vinos' }));
    return;
  }
  if (enMes) {                                                  // ---- the Meses page ----
    if (a && a.localName === 'button') {
      if (rotulo === 'Mes anterior' || rotulo === 'Mes siguiente') { const m = rotulo === 'Mes anterior' ? estado.r.anterior : estado.r.siguiente; if (m && !a.disabled) ir(`#/reservas/meses/${m}`); return; }
      if (texto === 'Este mes') { ir('#/reservas/meses'); return; }
    }
    if (semanaDelMes) ir(`#/reservas/semana/${semanaDelMes.dataset.fecha}`);   // a week's row opens that week
    return;
  }
  if (!enDia) {                                                 // ---- the Semana page ----
    if (a && a.localName === 'button') {
      if (rotulo === 'Dos semanas antes' || rotulo === 'Dos semanas después') { ir(`#/reservas/semana/${masDias(estado.a.desde, rotulo.endsWith('antes') ? -14 : 14)}`); return; }
      if (texto === 'Esta semana') { ir('#/reservas/semana'); return; }
      const f = a.dataset.fecha, id = a.dataset.id;
      if (f && id) {                                            // a booking waiting on another day: write to its guest, or open that day in OpenTable
        const d = [...estado.actual.dias, ...estado.a.dias, ...estado.b.dias].find((x) => x.fecha === f), x = d && d.reservas.find((r) => String(r.id) === id), t = x && telDe(x.huesped);
        // Confirmar writes to the guest; anything else opens that day here with the booking (it used to open OpenTable)
        if (texto === 'Confirmar' && t) abrir(`https://wa.me/${t.wa}?text=${encodeURIComponent(mensaje(x, true, f))}`); else ir(`#/reservas/${f}/r/${encodeURIComponent(id)}`); return; }
      if (f) { ir(`#/reservas/${f}`); return; }                 // the bookings of past days still open: the first of those days
    }
    // a booking's name in "Por resolver en otros días" opens that day here, with the booking
    const pend = !a && e.target.closest('aside[aria-label="Por resolver en otros días"] div'), bp = pend && [...pend.parentElement.querySelectorAll('button')].find((b) => pend.contains(b) && b.dataset.id);
    if (bp) { ir(`#/reservas/${bp.dataset.fecha}/r/${encodeURIComponent(bp.dataset.id)}`); return; }
    const d = e.target.closest('a[data-fecha]'); if (d) ir(`#/reservas/${d.dataset.fecha}`);      // a day's row opens that day
    return;
  }
  if (a && a.localName === 'button') {
    const dias = [...app.querySelectorAll('button.dia, button.m-dia')], i = dias.indexOf(a);
    if (i >= 0) { ir(rutaDia({ fecha: estado.datos.SEMANA[i].fecha, sel: null, hoja: null })); return; }
    if (rotulo === 'Semana anterior' || rotulo === 'Semana siguiente') { ir(`#/reservas/${rotulo === 'Semana anterior' ? estado.r.anterior : estado.r.siguiente}`); return; }
    if (rotulo === 'Elegir otra fecha') { elegirFecha(a); return; }
    if (rotulo === 'Cerrar' || rotulo === 'Volver a hoy') { ir(rutaDia({ sel: null, hoja: null })); return; }
    // the service summary: to the team's WhatsApp, printed, and its folded groups on the computer
    if (estado.tipo === 'dia' && esDeClase(a, 'br-pl')) { plegarResumen(a); return; }
    if (estado.tipo === 'dia' && (texto === 'Mandar al equipo' || texto === 'Imprimir' || rotulo === 'Imprimir')) {
      const r = resumenDelDia(); if (!r) { avisoResena('Este día no tiene resumen de servicio.'); return; }
      if (texto === 'Mandar al equipo') mandarResumen(r); else imprimirResumen(r); return; }
    if ((texto === 'Lista' || texto === 'Mesas') && !tel.matches) { ir(rutaDia({ vista: texto === 'Mesas' ? 'mesas' : 'lista' })); return; }
    const x = ['Confirmar por WhatsApp', 'WhatsApp', 'Llamar', 'Correo'].includes(texto) ? reservaEnFicha() : null, t = x && telDe(x.huesped);
    if (x && texto === 'Llamar' && t) { location.href = `tel:${t.tel}`; return; }
    if (x && texto.endsWith('WhatsApp') && t) { abrir(`https://wa.me/${t.wa}?text=${encodeURIComponent(mensaje(x, texto.startsWith('Confirmar')))}`); return; }
    if (x && texto === 'Correo' && x.huesped && x.huesped.correo) { const para = x.huesped.correo, asunto = 'Su reservación en Dos Búhos';
      if (enCompu()) abrir(`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(para)}&su=${encodeURIComponent(asunto)}`); else location.href = `mailto:${para}?subject=${encodeURIComponent(asunto)}`; return; }
  }
  if (href === '#opentable') { abrir(ligaGuestCenter(estado.fecha)); return; }
  if (href === '#resumen' && tel.matches) { guardado.set(ultima, scrollY); ir(rutaDia({ sel: null, hoja: 'resumen' })); return; }
  if (fila && fila.dataset.id) { if (tel.matches) guardado.set(ultima, scrollY); ir(rutaDia({ sel: fila.dataset.id, hoja: null })); }
});

// a week's row on the Meses page, reached with the keyboard
app.addEventListener('keydown', (e) => { const f = e.key === 'Enter' && estado.tipo === 'mes' ? e.target.closest('tr[data-fecha]') : null; if (f) ir(`#/reservas/semana/${f.dataset.fecha}`); });

addEventListener('hashchange', () => pintar()); tel.addEventListener('change', () => pintar());
// a page of reservations reads them again every two minutes while it is in view, as they change during service; a
// month moves slowly, so its page reads again every ten; a week of sales every five while it is in course, and every
// half hour once it is over (a check closed late, and how long ago Parrot was read)
const viva = () => (estado.tipo === 'dia' || estado.tipo === 'semana' || (estado.tipo === 'mes' && Date.now() - estado.t >= 600_000)
  || (estado.tipo === 'ventas' && Date.now() - estado.t >= (estado.r.enCurso ? 300_000 : 1_800_000))) && document.visibilityState === 'visible';
setInterval(() => { if (viva()) pintar(true); leerAviso(); }, 120_000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && nueva && !ocupada()) location.reload(); else { if (viva()) pintar(true); leerAviso(); } });

// ---- a newer version of the app ----
// A page left open (the host stand's screen, the app on a phone's home screen) keeps the code it loaded, so a change
// published since would not reach it, and an address only the newer code knows would be misread. The service worker
// changes with every published change (the CACHE name in public/sw.js). So the page looks for a newer one when it comes
// back into view and every ten minutes, and once one has taken over it loads itself again the next time it paints (a
// tap, coming back to the page, or its own re-read at the top of the page): the address keeps the day, the booking or
// the week that was on screen.
let nueva = false;
if ('serviceWorker' in navigator) { const sw = navigator.serviceWorker, tenia = !!sw.controller;
  sw.addEventListener('controllerchange', () => { if (tenia) nueva = true; });           // the first one ever is not a newer one
  const busca = () => { try { Promise.resolve(sw.getRegistration()).then((r) => r && r.update()).catch(() => {}); } catch { /* no service worker here */ } };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') busca(); }); setInterval(busca, 600_000); }
pintar(); leerAviso();
