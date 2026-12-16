// The new Pulso. It is painted by the code that drew the approved frames (the kit, bundled by ../kit/empaca.mjs), so a
// screen cannot drift from its drawing by being typed again: dia.js builds the Reservas day page from the answer of
// /api/semana, and adaptar.js turns one into the other. ../publica.mjs copies this file and its neighbours to
// ../../public/n/, where the Worker serves them.
// A screen is here once it runs on real data. Today that is the Reservas day page; every other screen (Semana, Meses,
// Ventas, Mensajes, Reseñas) still opens in the app before the redesign, at antes, with its real data.
// Routes (the hash):
//   #/reservas[/<date>][/mesas][/r/<confirmation>][/resumen]   the day page
//   #r/..., #v/..., #c/..., #e/...   addresses of the app before the redesign (links already sent): passed on to it
//   #/marco/<frame>, #/dia/<view>[/<file>]   only on this machine: one reference frame as it is, and the day page built
//                                            from <file>.json next to this file. What ../comparar opens to compare.
// pulso.css fences a few rules by section and view, so <body> names both.
const tel = matchMedia('(max-width: 699px)'), app = document.getElementById('app');
const AQUI = new URL('.', import.meta.url), ANTES = 'antes', RID = '1258120', EN_CASA = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);
// what a test waits for: the page asked for is on screen
const listo = () => { document.documentElement.dataset.listo = location.hash; };
// where each section that is not connected yet lives in the app before the redesign
const SECCION_ANTES = { ventas: 'v', mensajes: 'c', resenas: 'e', crm: 'c/30/equipos' };

// ---- who is asking and the week's answer ----
const semanas = new Map(); let yo = null;
/** The week that holds `d` (today's when none is given). Kept for a minute, so moving between its days asks once. */
async function semana(d) {
  const k = d || '', c = semanas.get(k); if (c && Date.now() - c.t < 60_000) return c.r;
  const res = await fetch(new URL(`api/semana${d ? `?d=${d}` : ''}`, document.baseURI), { headers: { accept: 'application/json' } });
  // signed out: the Worker says 401, and the Hub answers any address with its sign-in page (a 200 that is not JSON)
  if (res.status === 401 || (res.ok && !(res.headers.get('content-type') || '').includes('json'))) throw Object.assign(new Error('sin sesión'), { sesion: true });
  if (!res.ok) throw new Error(`semana ${res.status}`);
  const r = await res.json(); if (r.yo) yo = r.yo; semanas.set(k, { r, t: Date.now() }); return r;
}
// Sales are the owners' (the API says who): nobody else is offered Ventas.
const conVentas = () => !!(yo && yo.ventas);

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
  ultima = clave; scrollTo(0, y); listo();
}
const fuera = (titulo, texto) => { document.body.className = 's-reservas v-espera'; ultima = '';
  app.innerHTML = `<div style="min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 24px; background: #f6f4ee; color: #1c1a18; font: 16px/1.45 Archivo, system-ui, sans-serif; text-align: center"><strong style="font-size: 18px">${titulo}</strong>${texto}</div>`; listo(); };

// ---- the Reservas day page ----
const FECHA = /^\d{4}-\d\d-\d\d$/;
const rutaDia = (c = {}) => { const e = { ...estado, ...c };
  return `#/reservas/${e.fecha}${e.vista === 'mesas' ? '/mesas' : ''}${e.sel ? `/r/${e.sel}` : ''}${e.hoja ? `/${e.hoja}` : ''}`; };
async function dia(resto, calla) {
  let fecha = null, vista = 'lista', sel = null, hoja = null;
  for (let i = 0; i < resto.length; i++) { const x = resto[i]; if (FECHA.test(x)) fecha = x; else if (x === 'mesas') vista = 'mesas'; else if (x === 'r') sel = resto[++i] || null; else if (x === 'resumen') hoja = 'resumen'; }
  const pedido = location.hash; if (!app.firstChild) fuera('Pulso', '<span>Cargando las reservaciones…</span>');
  let r, partes;
  try { [r, ...partes] = await Promise.all([semana(fecha), import('./dia.js'), import('./adaptar.js')]); }
  catch (e) {
    if (location.hash !== pedido) return;
    // The page's own two-minute read failed with the day on screen: keep the day, from the last answer and at the time it
    // is now, so "leído hace" says how old it is. A person who asked for a page is told it did not load.
    const antes = calla && !e.sesion && estado.tipo === 'dia' ? semanas.get(fecha || '') : null;
    if (antes) { try { r = antes.r; partes = await Promise.all([import('./dia.js'), import('./adaptar.js')]); } catch { return; } }
    else { const liga = 'style="color: #0a6f7c; font-weight: 650"';
      if (e.sesion) fuera('Tu sesión terminó', `<span>Vuelve a entrar para ver las reservaciones.</span><span><a href="./" data-entrar ${liga}>Volver a entrar</a></span>`);
      else fuera('No se pudieron cargar las reservaciones', `<span>Revisa la conexión y vuelve a intentar.</span><span><a href="${location.hash || '#/reservas'}" data-reintentar ${liga}>Reintentar</a> · <a href="${ANTES}" ${liga}>Abrir la versión anterior</a></span>`);
      return; }
  }
  if (location.hash !== pedido) return;                          // another page was asked for while this one loaded
  const [{ construir }, { adaptar }] = partes;
  try {
    const datos = adaptar(r, { fecha: fecha || r.hoy, ahora: Date.now(), seleccion: sel, ...(sel ? { seleccionTel: sel } : {}) }), p = construir(datos), t = tel.matches;
    // a day that is not a today with bookings has its own page (closed today, ahead, already served, nobody booked)
    const marco = t ? (sel ? 'Hibrido-tel-ficha' : hoja ? 'Hibrido-tel-resumen' : p.otroDia ? 'Dia-tel' : 'Hibrido-tel-reservas') : p.otroDia ? 'Dia-pc' : vista === 'mesas' ? 'Hibrido-reservas-mesas' : 'Hibrido-reservas';
    estado = { tipo: 'dia', r, datos, fecha: datos.DIA, vista, sel, hoja };
    poner('reservas', marco.startsWith('Dia-') ? `Dia-${t ? 'tel-' : ''}${p.otroDia}` : marco.replace('Hibrido-', ''), p.vistas[marco], `dia ${datos.DIA} ${marco}`);
  } catch (e) {
    // a day the page cannot draw must never leave a blank screen: say so, and the app before the redesign has the same day
    console.error('Pulso: el día no se pudo pintar', e);
    fuera('Esta página no se pudo mostrar', `<span>Las reservaciones de ese día están en la versión anterior.</span><span><a href="${ANTES}#r/${FECHA.test(fecha || '') ? fecha : r.hoy}" style="color: #0a6f7c; font-weight: 650">Abrir la versión anterior</a></span>`);
  }
}

/** Paints what the address asks for. `calla`: the page reading again by itself, not a person asking. */
async function pintar(calla) {
  const h = decodeURIComponent(location.hash);
  if (/^#(r|v|c|e)(\/|$)/.test(h)) { location.replace(`${ANTES}${location.hash}`); return; }
  if (EN_CASA) {
    const deDatos = /^#\/dia\/([^/]+)(?:\/([\w-]+))?$/.exec(h);
    if (deDatos) { const [{ construir }, datos] = await Promise.all([import('./dia.js'), fetch(new URL(`${deDatos[2] || 'muestra-datos'}.json`, AQUI)).then((r) => r.json())]), p = construir(datos), v = deDatos[1];
      estado = { tipo: 'prueba' }; document.body.className = `s-reservas v-${v.startsWith('Dia-') ? `Dia-${v === 'Dia-tel' ? 'tel-' : ''}${p.otroDia}` : v.replace('Hibrido-', '')}`; app.innerHTML = p.vistas[v]; listo(); return; }
    const deMarco = /^#\/marco\/(.+)$/.exec(h);
    if (deMarco) { const { marcos } = await import('./muestra.js'), m = marcos[deMarco[1]]; if (!m) { fuera('Pulso', `<span>No existe el marco ${deMarco[1].replace(/[<&]/g, '')}.</span>`); return; }
      estado = { tipo: 'prueba' }; document.body.className = `s-${m.seccion} v-${deMarco[1].replace('Hibrido-', '')}`; app.innerHTML = m.html; listo(); return; }
  }
  const partes = h.replace(/^#\/?/, '').split('/').filter(Boolean), sec = partes[0] || 'reservas';
  if (sec !== 'reservas') { if (SECCION_ANTES[sec]) location.replace(`${ANTES}#${SECCION_ANTES[sec]}`); else location.replace('#/reservas'); return; }
  return dia(partes.slice(1), calla === true);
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
function mensaje(x, confirmar) {
  const t = telDe(x.huesped), es = t.wa.startsWith('52'), [y, m, d] = estado.fecha.split('-').map(Number), w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const primero = String((x.huesped && x.huesped.nombre) || '').split(' ')[0], n = x.personas || 0, hora = x.hora || '';
  if (!confirmar) return es ? `Hola${primero ? ` ${primero}` : ''}, le escribimos de Bodega Dos Búhos sobre su reservación${hora ? ` de las ${hora}` : ''}.` : `Hi${primero ? ` ${primero}` : ''}, this is Bodega Dos Búhos about your reservation${hora ? ` at ${hora}` : ''}.`;
  return es ? `Hola${primero ? ` ${primero}` : ''}, le escribimos de Bodega Dos Búhos para confirmar su reservación del ${DIAS[w]} ${d} de ${MESES[m - 1]} a las ${hora}${n ? ` para ${n} ${n === 1 ? 'persona' : 'personas'}` : ''}. ¿Nos confirma su asistencia? ¡Gracias!`
    : `Hi${primero ? ` ${primero}` : ''}, this is Bodega Dos Búhos confirming your reservation on ${DIAS_EN[w]}, ${MESES_EN[m - 1]} ${d} at ${hora}${n ? ` for ${n} ${n === 1 ? 'guest' : 'guests'}` : ''}. Could you confirm you're coming? Thank you!`;
}
const enCompu = () => matchMedia('(min-width: 900px) and (pointer: fine)').matches;
// "Elegir otra fecha": the device's own date picker
function elegirFecha() {
  const i = document.createElement('input'); i.type = 'date'; i.value = estado.fecha; i.setAttribute('aria-label', 'Elegir otra fecha');
  i.style.cssText = 'position: fixed; top: 0; left: 0; width: 1px; height: 1px; opacity: 0; pointer-events: none'; document.body.append(i);
  i.addEventListener('change', () => { const f = i.value; i.remove(); if (FECHA.test(f)) ir(`#/reservas/${f}`); }); i.addEventListener('blur', () => setTimeout(() => i.remove(), 300));
  try { i.showPicker(); } catch { i.focus(); i.click(); }
}

app.addEventListener('click', (e) => {
  if (estado.tipo === 'prueba') return;                         // a frame opened to be compared is left as drawn
  if (e.target.closest('[data-reintentar]')) { e.preventDefault(); semanas.clear(); pintar(); return; }
  if (e.target.closest('[data-entrar]')) { e.preventDefault(); location.reload(); return; }   // the Hub answers with its sign-in page
  const a = e.target.closest('a[href^="#"], button'), fila = e.target.closest('[data-id]');
  if ((!a && !fila) || estado.tipo !== 'dia') return;
  if (a && a.localName === 'a') e.preventDefault();             // the frames' own addresses (#todas, #ficha) are not routes
  const href = a && a.localName === 'a' ? a.getAttribute('href') : '', nav = a && a.closest('nav'), deNav = nav ? nav.getAttribute('aria-label') : '';
  const texto = a ? a.textContent.replace(/\s+/g, ' ').trim().replace(/\s*\d+$/, '') : '', rotulo = (a && a.getAttribute('aria-label')) || '';
  // the other sections are not connected yet: they open in the app before the redesign, with their real data
  if (deNav === 'Secciones') { const s = href.slice(1); if (s === 'reservas') ir('#/reservas'); else if (SECCION_ANTES[s]) location.href = `${ANTES}#${SECCION_ANTES[s]}`; return; }
  // Día, Semana, Meses: tabs on the computer, the segmented control at the top on the phone. Semana and Meses are not connected yet.
  if (a && ['Día', 'Semana', 'Meses'].includes(texto) && (deNav === 'Vistas' || /(^|[\s-])seg-mb(\s|$)/.test(a.className))) { if (texto === 'Día') ir('#/reservas'); else location.href = `${ANTES}#r/${estado.fecha}`; return; }
  if (a && a.localName === 'button') {
    const dias = [...app.querySelectorAll('button.dia, button.m-dia')], i = dias.indexOf(a);
    if (i >= 0) { ir(rutaDia({ fecha: estado.datos.SEMANA[i].fecha, sel: null, hoja: null })); return; }
    if (rotulo === 'Semana anterior' || rotulo === 'Semana siguiente') { ir(`#/reservas/${rotulo === 'Semana anterior' ? estado.r.anterior : estado.r.siguiente}`); return; }
    if (rotulo === 'Elegir otra fecha') { elegirFecha(); return; }
    if (rotulo === 'Actualizar') { semanas.clear(); pintar(); return; }
    if (rotulo === 'Cerrar' || rotulo === 'Volver a hoy') { ir(rutaDia({ sel: null, hoja: null })); return; }
    if ((texto === 'Lista' || texto === 'Mesas') && !tel.matches) { ir(rutaDia({ vista: texto === 'Mesas' ? 'mesas' : 'lista' })); return; }
    if (texto === 'Nueva reservación') { abrir(ligaGuestCenter(estado.fecha)); return; }
    const x = ['Confirmar por WhatsApp', 'WhatsApp', 'Llamar', 'Correo'].includes(texto) ? reservaEnFicha() : null, t = x && telDe(x.huesped);
    if (x && texto === 'Llamar' && t) { location.href = `tel:${t.tel}`; return; }
    if (x && texto.endsWith('WhatsApp') && t) { abrir(`https://wa.me/${t.wa}?text=${encodeURIComponent(mensaje(x, texto.startsWith('Confirmar')))}`); return; }
    if (x && texto === 'Correo' && x.huesped && x.huesped.correo) { const para = x.huesped.correo, asunto = 'Su reservación en Dos Búhos';
      if (enCompu()) abrir(`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(para)}&su=${encodeURIComponent(asunto)}`); else location.href = `mailto:${para}?subject=${encodeURIComponent(asunto)}`; return; }
  }
  if (href === '#opentable') { abrir(ligaGuestCenter(estado.fecha)); return; }
  // Por resolver is not connected yet either: today's list of it is on the day page of the app before the redesign
  if (href === '#porresolver') { location.href = `${ANTES}#r/${estado.fecha}`; return; }
  if (href === '#resumen' && tel.matches) { guardado.set(ultima, scrollY); ir(rutaDia({ sel: null, hoja: 'resumen' })); return; }
  if (fila && fila.dataset.id) { if (tel.matches) guardado.set(ultima, scrollY); ir(rutaDia({ sel: fila.dataset.id, hoja: null })); }
});

addEventListener('hashchange', () => pintar()); tel.addEventListener('change', () => pintar());
// the day page reads the reservations again every two minutes while it is in view, as they change during service
setInterval(() => { if (estado.tipo === 'dia' && document.visibilityState === 'visible') pintar(true); }, 120_000);
document.addEventListener('visibilitychange', () => { if (estado.tipo === 'dia' && document.visibilityState === 'visible') pintar(true); });
pintar();
