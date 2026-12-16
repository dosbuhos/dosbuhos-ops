// Walks the new Pulso as the Worker serves it (../../public), with the real service days (dias-reales.txt) standing in
// for /api/semana, three real months (mes-real.mjs) for /api/mes and real weeks of sales (ven-real.mjs) for /api/ventas,
// at a set clock: what opens, what each tap leads to, who is offered Ventas, where the screens that are not connected
// yet lead (the app before the redesign, at /antes), and that nothing breaks on the way.
//   node flujo.mjs            VER=1 keeps a screenshot of each stop in ../app/flujo-*.png (not in git)
// Run ../publica.mjs first: this reads what is published, not the working copy.
import { servir, DISENO } from './servir.mjs';
import { semanasReales, enElMomento, momento } from './dias-reales.mjs';
import { mesReal, enOtroDia } from './mes-real.mjs';
import { ventaReal, enCurso } from './ven-real.mjs';
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));

const semanas = semanasReales();
let reloj = 0, rol = 'duena', falla = '', rellena = false;         // falla: 'sesion' answers the sign-in page, 'red' answers nothing
// A week the real days do not cover, as the API answers one with nothing booked and nothing counted (rellena): the weeks
// around the real ones, for the Semana page's arrows.
const masDias = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const semanaVacia = (d, hoy) => { const desde = masDias(d, -((new Date(`${d}T12:00:00Z`).getUTCDay() + 6) % 7));
  return { hoy, desde, hasta: masDias(desde, 6), anterior: masDias(desde, -7), siguiente: masDias(desde, 7), feedDesde: '2026-09-02', fresco: { reservas: reloj - 240000, huespedes: true, errorHuespedes: '' }, sinTelefono: [], sinHuesped: 0,
    dias: [0, 1, 2, 3, 4, 5, 6].map((k) => { const fecha = masDias(desde, k); return { fecha, hoy: fecha === hoy, pasado: fecha < hoy, abierto: k >= 2, incompleto: false, totales: { reservas: 0, personas: 0, canceladas: 0, noLlegaron: 0, porLlegar: 0 }, franjas: [], reservas: [],
      sinReservar: null, vinieron: null, contacto: null, pronostico: fecha >= hoy && k >= 2 ? { sinReservar: 20 + k, muestras: 6, anio: null } : null, clima: null, normal: null, prepagos: [] }; }) }; };
const YO = { duena: { nombre: 'Prueba', email: '', rol: 'Administración', ventas: true, gerencia: true, admin: true }, anfitrion: { nombre: 'Prueba', email: '', rol: 'Anfitrión', ventas: false, gerencia: false, admin: false } };
const diaDe = (ms) => new Date(ms - 6 * 3_600_000).toISOString().slice(0, 10);
// /api/semana as the Worker answers it today (none of the fields it is still to gain), for the clock of the test
// /api/mes: the three real months as the day of the test would see them; an earlier month names the first one with counts
const MESES_REALES = ['2026-11', '2026-12', '2027-01'];
const apiMes = (u) => { const hoy = diaDe(reloj), m = u.searchParams.get('m') || hoy.slice(0, 7);
  if (m < MESES_REALES[0]) return { ...mesReal(MESES_REALES[0]), mes: m, hoy, yo: YO[rol] };
  return MESES_REALES.includes(m) ? { ...enOtroDia(mesReal(m), hoy), yo: YO[rol] } : null; };
// /api/ventas: owners only. The two real weeks as the day of the test sees them (whole, or in course at that hour), the
// week in course with nothing sold when the test is on its closed Monday or Tuesday, and before them a week with no
// Parrot (in this test Parrot begins on 30 November), which the page hands to the app before the redesign.
const lunesDe = (f) => masDias(f, -((new Date(`${f}T12:00:00Z`).getUTCDay() + 6) % 7));
const apiVentas = (u) => { if (rol !== 'duena') return { __status: 403 };
  const hoy = diaDe(reloj), d = lunesDe(u.searchParams.get('d') || hoy), esta = lunesDe(hoy), hora = new Date(reloj - 6 * 3_600_000).getUTCHours(), con = (r) => ({ ...r, hoy, fresco: reloj - 240000, yo: YO[rol] });
  if (d === '2026-12-07' || d === '2026-11-30') return con(d === esta ? enCurso(ventaReal(d), hoy, { hora })[0] : ventaReal(d)[0]);
  if (d === esta && esta === '2026-12-14' && hoy <= '2026-12-15') return con(ventaReal(d)[0]);
  if (d < '2026-11-30') return con({ periodo: 'semana', desde: d, hasta: masDias(d, 6), corte: masDias(d, 6), anterior: masDias(d, -7), siguiente: masDias(d, 7), atras: 7, enCurso: false, parrotDesde: '2026-11-30', conParrot: false,
    total: { neto: 15734260, conIva: 18251750, cuentas: 142, comensales: null, sinConteo: 5, ticketComensal: null, ticketCuenta: 110805, descuentos: 0, sinCobro: null, propinas: null, eventos: 0 }, vs: { anterior: null, anio: null, comensales: null }, serie: [], tendencia: [], horas: [], lineas: [], productos: [], productosTotal: 0, pagos: [], reservas: [], sinReserva: null, abiertas: null });
  return null; };
const api = (u) => { if (!['/api/semana', '/api/mes', '/api/ventas'].includes(u.pathname)) return null;
  if (falla === 'sesion') return { __html: '<!doctype html><title>Entrar</title><p>Entrar con Google</p>' }; if (falla === 'red') return null;
  if (u.pathname === '/api/mes') return apiMes(u); if (u.pathname === '/api/ventas') return apiVentas(u);
  const hoy = diaDe(reloj), d = u.searchParams.get('d') || hoy, s = semanas.find((x) => x.dias.some((y) => y.fecha === d)); if (!s) return rellena ? { ...semanaVacia(d, hoy), yo: YO[rol] } : null;
  return { ...enElMomento(s, hoy, reloj), yo: YO[rol] }; };
const { base, cerrar } = await servir({ publico: true, api }), nav = await pw.chromium.launch();
const fallas = [], visto = []; let paso = 0;
const ok = (cond, que) => { visto.push(que); if (!cond) fallas.push(que); };

async function abrir({ cuando, ancho, como = 'duena', ruta = '', sw = false }) {
  reloj = cuando; rol = como; falla = ''; rellena = false;
  const ctx = await nav.newContext({ viewport: { width: ancho, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' }), p = await ctx.newPage(), errores = [];
  await ctx.addInitScript((t) => { Date.now = () => t; window.__abiertas = []; window.open = (u) => { window.__abiertas.push(String(u)); return null; }; }, cuando);
  // a stand-in for the service worker (none is registered on this machine): one already in charge, which the test can replace
  if (sw) await ctx.addInitScript(() => { const t = new EventTarget(); t.controller = {}; t.register = async () => ({}); t.getRegistration = async () => ({ update: async () => { sessionStorage.setItem('buscadas', String(Number(sessionStorage.getItem('buscadas') || 0) + 1)); } });
    Object.defineProperty(navigator, 'serviceWorker', { value: t, configurable: true }); });
  p.on('pageerror', (e) => errores.push(String(e).slice(0, 200))); p.on('console', (m) => { if (m.type() === 'error' && !/favicon|manifest|404/.test(m.text())) errores.push(m.text().slice(0, 200)); });
  await p.goto(`${base}${ruta}`);
  const espera = async (h) => { await p.waitForFunction((x) => document.documentElement.dataset.listo === x && !document.body.classList.contains('v-espera'), h, { timeout: 15000 }).catch(() => errores.push(`no llegó a ${h} (está en ${p.url().replace(base, '/')})`)); };
  const foto = async (n) => { if (process.env.VER) await p.screenshot({ path: `${DISENO}app/flujo-${String(++paso).padStart(2, '0')}-${n}.png`, fullPage: true }); };
  const lee = () => p.evaluate(() => ({ hash: location.hash, ruta: location.pathname, clase: document.body.className, h1: (document.querySelector('#app h1') || {}).textContent || '',
    ventas: !!document.querySelector('#app nav[aria-label="Secciones"] a[href="#ventas"]'), texto: document.getElementById('app').innerText.replace(/\s+/g, ' '), ancho: document.documentElement.scrollWidth, y: Math.round(scrollY) }));
  // a tap that leaves the new app for the one before the redesign: where it lands, then back
  const sale = async (toca) => { await toca(); await p.waitForURL(/\/antes(#|$)/, { timeout: 8000 }).catch(() => {}); const u = p.url().replace(base, '/'), t = await p.title(); await p.goto(`${base}`); await espera(''); return { u, t }; };
  return { p, ctx, errores, espera, foto, lee, sale, cerrar: () => ctx.close() };
}
const tocar = (p, sel, texto) => p.evaluate(([s, t]) => { const e = [...document.querySelectorAll(`#app ${s}`)].find((x) => !t || x.textContent.replace(/\s+/g, ' ').trim().replace(/\s*\d+$/, '') === t); if (!e) return false; e.click(); return true; }, [sel, texto || '']);

// ---- A. Tuesday 15 Dec 2026, 17:50: no service today. Computer, as an owner. ----
{ const v = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 1440 }); await v.espera('');
  let s = await v.lee(); await v.foto('cerrado-pc');
  ok(s.clase === 's-reservas v-Dia-cerrado' && /Hoy no hay servicio\. Abrimos mañana, miércoles\./.test(s.texto) && /Miércoles 16 de diciembre/.test(s.h1) && !s.aviso, `A1 día cerrado abre en el miércoles: ${s.clase} | ${s.h1}`);
  ok(s.ventas, 'A2 la dueña ve Ventas en la barra');
  // the second day chip
  ok(await v.p.evaluate(() => { const b = document.querySelectorAll('#app button.dia')[1]; if (!b) return false; b.click(); return true; }), 'A3 hay fichas de día'); await v.espera('#/reservas/2026-12-17'); s = await v.lee();
  ok(s.clase === 's-reservas v-Dia-adelante' && /Jueves 17 de diciembre/.test(s.h1) && !/Hoy no hay servicio/.test(s.texto), `A4 la ficha del jueves lleva al jueves, como día que viene y sin la nota de hoy cerrado: ${s.clase} | ${s.h1}`);
  // a row opens its card
  const fila = await v.p.evaluate(() => { const f = [...document.querySelectorAll('#app [data-id]')].find((x) => x.getAttribute('aria-current') !== 'true'); if (!f) return null; const n = f.querySelector('.c-n').textContent.trim(); f.click(); return { id: f.dataset.id, n }; });
  if (fila) { await v.espera(`#/reservas/2026-12-17/r/${fila.id}`); const ficha = await v.p.evaluate(() => { const a = document.querySelector('#app aside'); return a ? a.innerText.replace(/\s+/g, ' ') : ''; }); await v.foto('ficha-pc');
    ok(ficha.includes(fila.n), `A5 tocar un renglón abre su ficha (${fila.n.length} letras)`);
    await tocar(v.p, 'a[href="#opentable"]'); const ab = await v.p.evaluate(() => window.__abiertas); ok(ab.some((u) => /guestcenter\.opentable\.com\/restaurant\/1258120\/front-of-house\/reservations\/2026-12-17$/.test(u)), 'A6 Abrir en OpenTable abre ese día en Guest Center');
  } else ok(true, 'A5 (el jueves tiene una sola reservación: sin otro renglón que tocar)');
  // what is not connected yet opens in the app before the redesign, on its own page for that section
  // Ventas is connected: on a closed Tuesday with nothing sold yet this week, it opens the week before
  await tocar(v.p, 'nav[aria-label="Secciones"] a', 'Ventas'); await v.espera('#/ventas/semana/2026-12-07'); s = await v.lee(); ok(s.clase === 's-ventas v-ventas' && /7 al 13 de diciembre/.test(s.h1), `A7 Ventas abre la página nueva, en la última semana con ventas: ${s.clase} | ${s.h1}`);
  await tocar(v.p, 'nav[aria-label="Secciones"] a', 'Reservas'); await v.espera('#/reservas'); await v.p.evaluate(() => { location.hash = ''; }); await v.espera('');
  let x = await v.sale(() => tocar(v.p, 'nav[aria-label="Secciones"] a', 'Mensajes')); ok(x.u === '/antes#c', `A8 Mensajes: ${x.u}`);
  x = await v.sale(() => tocar(v.p, 'nav[aria-label="Secciones"] a', 'Reseñas')); ok(x.u === '/antes#e', `A9 Reseñas: ${x.u}`);
  x = await v.sale(() => tocar(v.p, 'a[href="#porresolver"]')); ok(x.u === '/antes#r/2026-12-16', `A11 Por resolver, igual: ${x.u}`);
  s = await v.lee(); ok(s.clase === 's-reservas v-Dia-cerrado' && s.hash === '', `A12 de vuelta, la página nueva: ${s.clase}`);
  await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Día'); await v.espera('#/reservas'); s = await v.lee(); ok(s.clase === 's-reservas v-Dia-cerrado', `A13 Día: ${s.clase}`);
  // the date button asks the device for a date and goes there
  await tocar(v.p, 'button[aria-label="Elegir otra fecha"]'); ok(await v.p.evaluate(() => { const i = document.querySelector('body > input[type="date"]'); if (!i) return false; i.value = '2026-12-12'; i.dispatchEvent(new Event('change')); return true; }), 'A14 Elegir otra fecha pide una fecha');
  await v.espera('#/reservas/2026-12-12'); s = await v.lee(); ok(s.clase === 's-reservas v-Dia-pasado' && /Sábado 12 de diciembre/.test(s.h1), `A14b y va a ese día: ${s.h1} | ${s.clase}`);
  await v.p.evaluate(() => { location.hash = '#/reservas'; }); await v.espera('#/reservas');
  // the arrow: the week before, on its first day with service, which is a day already served
  await tocar(v.p, 'button[aria-label="Semana anterior"]'); await v.espera('#/reservas/2026-12-07'); s = await v.lee(); await v.foto('semana-anterior-pc');
  ok(s.clase === 's-reservas v-Dia-pasado' && /Miércoles 9 de diciembre/.test(s.h1), `A15 la flecha lleva a la semana anterior, a su primer día con servicio: ${s.h1} | ${s.clase}`);
  await tocar(v.p, 'button[aria-label="Semana siguiente"]'); await v.espera('#/reservas/2026-12-14'); s = await v.lee(); ok(s.clase === 's-reservas v-Dia-cerrado' && /Miércoles 16 de diciembre/.test(s.h1), `A16 y la otra flecha de vuelta a esta semana: ${s.h1} | ${s.clase}`);
  ok(!v.errores.length, `A17 sin errores en la consola: ${v.errores.join(' | ')}`); await v.cerrar(); }

// ---- B. The same moment as a host: Ventas is not offered. ----
{ const v = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 1440, como: 'anfitrion' }); await v.espera(''); let s = await v.lee();
  ok(!s.ventas && s.clase === 's-reservas v-Dia-cerrado' && !/\$\s?\d/.test(s.texto), `B1 un anfitrión no ve Ventas en la barra ni cifras de dinero: ${s.ventas}`);
  ok(await v.p.evaluate(() => { const b = document.querySelectorAll('#app button.dia')[2]; if (!b) return false; b.click(); return true; }), 'B2 cambia de día'); await v.espera('#/reservas/2026-12-18'); s = await v.lee(); ok(!s.ventas, `B3 en otro día tampoco: ${s.ventas}`);
  ok(!v.errores.length, `B4 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }

// ---- C. Saturday 28 Nov 2026, 14:30, mid-service. Computer. ----
{ const v = await abrir({ cuando: momento('2026-11-28', '14:30'), ancho: 1366 }); await v.espera(''); let s = await v.lee(); await v.foto('servicio-pc');
  ok(s.clase === 's-reservas v-reservas' && /personas esperadas hoy/.test(s.texto) && /Sábado 28 de noviembre/.test(s.h1) && s.ancho <= 1366, `C1 un día con servicio es la página aprobada: ${s.clase} | ${s.h1} | ancho ${s.ancho}`);
  await tocar(v.p, 'button.hb-segd-b', 'Mesas'); await v.espera('#/reservas/2026-11-28/mesas'); s = await v.lee(); await v.foto('mesas-pc'); ok(s.clase === 's-reservas v-reservas-mesas', `C2 Mesas: ${s.clase}`);
  await tocar(v.p, 'button.hb-segd-b', 'Lista'); await v.espera('#/reservas/2026-11-28'); s = await v.lee(); ok(s.clase === 's-reservas v-reservas', `C3 Lista: ${s.clase}`);
  // the card's WhatsApp button writes to the guest of the card
  const con = await v.p.evaluate(() => { for (const f of document.querySelectorAll('#app [data-id]')) { f.click(); } return document.querySelectorAll('#app [data-id]').length; }); ok(con > 3, `C4 hay renglones con su número (${con})`);
  await v.p.waitForTimeout(400); await v.espera(await v.p.evaluate(() => location.hash));
  const wa = await v.p.evaluate(() => { const b = [...document.querySelectorAll('#app aside button')].find((x) => /WhatsApp/.test(x.textContent)); if (!b) return 'sin botón'; b.click(); return window.__abiertas.at(-1) || 'no abrió'; });
  ok(wa === 'sin botón' || /^https:\/\/wa\.me\/\d{10,15}\?text=(Hola|Hi)/.test(wa), `C5 WhatsApp escribe al huésped de la ficha: ${wa.slice(0, 60).replace(/\d{6,}/, '…')}`);
  // yesterday: a day already served
  ok(await v.p.evaluate(() => { const bs = [...document.querySelectorAll('#app button.dia')], i = bs.findIndex((b) => b.getAttribute('aria-pressed') === 'true'); if (i < 1) return false; bs[i - 1].click(); return true; }), 'C6 hay un día anterior en la tira'); await v.espera('#/reservas/2026-11-27'); s = await v.lee(); await v.foto('pasado-pc');
  ok(s.clase === 's-reservas v-Dia-pasado' && /personas vinieron|personas en \d+ reservaci/.test(s.texto) && /Viernes 27 de noviembre/.test(s.h1), `C7 el día anterior es un día ya servido: ${s.clase} | ${s.h1}`);
  // a week the server cannot give (here: none in the test's data): the page says so and offers the way back, no blank screen
  await tocar(v.p, 'button[aria-label="Semana siguiente"]'); await v.p.waitForFunction(() => document.body.classList.contains('v-espera') && /No se pudieron cargar/.test(document.body.innerText), null, { timeout: 8000 }).catch(() => {}); s = await v.lee();
  ok(/No se pudieron cargar las reservaciones/.test(s.texto) && /Reintentar/.test(s.texto) && /versión anterior/.test(s.texto), `C8 si la semana no carga, lo dice y ofrece reintentar: ${s.texto.slice(0, 60)}`);
  ok(!v.errores.filter((e) => !/Failed to load resource/.test(e)).length, `C9 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }

// ---- D. The same Saturday on a phone. ----
{ const v = await abrir({ cuando: momento('2026-11-28', '14:30'), ancho: 390 }); await v.espera(''); let s = await v.lee(); await v.foto('servicio-tel');
  ok(s.clase === 's-reservas v-tel-reservas' && s.ancho <= 390, `D1 el teléfono: ${s.clase}, ancho ${s.ancho}`);
  await v.p.evaluate(() => scrollTo(0, 900)); const carta = await v.p.evaluate(() => { const a = [...document.querySelectorAll('#app a[href="#ficha"][data-id]')][3]; if (!a) return null; const o = { id: a.dataset.id, n: a.getAttribute('aria-label').split(', ')[1] }; a.click(); return o; });
  ok(!!carta, 'D2 las tarjetas llevan su número'); await v.espera(`#/reservas/2026-11-28/r/${carta.id}`); s = await v.lee(); await v.foto('ficha-tel');
  ok(s.clase === 's-reservas v-tel-ficha' && s.texto.includes(carta.n) && s.y === 0, `D3 tocar una tarjeta abre su ficha, desde arriba: ${s.clase} y=${s.y}`);
  await tocar(v.p, 'button[aria-label="Cerrar"]'); await v.espera('#/reservas/2026-11-28'); s = await v.lee(); ok(s.clase === 's-reservas v-tel-reservas' && Math.abs(s.y - 900) < 5, `D4 al cerrar vuelve a la lista donde estaba: y=${s.y}`);
  await v.p.evaluate(() => scrollTo(0, 0)); ok(await tocar(v.p, 'a[href="#resumen"]'), 'D5 hay liga al resumen de servicio'); await v.espera('#/reservas/2026-11-28/resumen'); s = await v.lee(); await v.foto('resumen-tel'); ok(s.clase === 's-reservas v-tel-resumen', `D6 el resumen: ${s.clase}`);
  await tocar(v.p, 'button[aria-label="Volver a hoy"]'); await v.espera('#/reservas/2026-11-28'); s = await v.lee(); ok(s.clase === 's-reservas v-tel-reservas', `D7 vuelve del resumen: ${s.clase}`);
  await tocar(v.p, 'button', 'Meses'); await v.espera('#/reservas/meses'); s = await v.lee(); await v.foto('meses-tel');
  ok(s.clase === 's-reservas v-tel-meses-2' && s.ancho <= 390 && /Noviembre de 2026/.test(s.h1) && /personas atendidas hasta ayer/.test(s.texto) && !/undefined|NaN|null/.test(s.texto), `D8 Meses en el teléfono abre el mes en curso: ${s.clase} | ${s.h1} | ancho ${s.ancho}`);
  await tocar(v.p, 'button', 'Día'); await v.espera('#/reservas'); s = await v.lee(); ok(s.clase === 's-reservas v-tel-reservas', `D8b y Día vuelve al día: ${s.clase}`);
  let x = await v.sale(() => tocar(v.p, 'nav[aria-label="Secciones"] a', 'Mensajes')); ok(x.u === '/antes#c', `D9 Mensajes en el teléfono: ${x.u}`);
  await tocar(v.p, 'nav[aria-label="Secciones"] a', 'Reservas'); await v.espera('#/reservas'); s = await v.lee(); ok(s.clase === 's-reservas v-tel-reservas', `D10 Reservas: ${s.clase}`);
  ok(!v.errores.length, `D11 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }

// ---- E. Tuesday on a phone, and an address of the app before the redesign. ----
{ const v = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 390 }); await v.espera(''); let s = await v.lee(); await v.foto('cerrado-tel');
  ok(s.clase === 's-reservas v-Dia-tel-cerrado' && /Hoy no hay servicio/.test(s.texto) && s.ancho <= 390, `E1 día cerrado en el teléfono: ${s.clase} ancho ${s.ancho}`);
  ok(!v.errores.length, `E2 sin errores: ${v.errores.join(' | ')}`); await v.cerrar();
  const w = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 1440, ruta: '#c/30/conv/abc' }); await w.p.waitForURL(/\/antes#c\/30\/conv\/abc$/, { timeout: 8000 }).catch(() => {}); const u = w.p.url().replace(base, '/'), t = await w.p.title();
  ok(u === '/antes#c/30/conv/abc' && /Pulso/.test(t), `E3 una liga vieja (#c/...) llega a la versión anterior: ${u}`);
  const vuelta = await w.p.evaluate(() => [...document.querySelectorAll('a.marca')].map((a) => a.getAttribute('href')).join(' ')); ok(vuelta === './ ./', `E4 la marca de la versión anterior lleva de vuelta a la página nueva: ${vuelta}`); await w.cerrar();
  const z = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 1440, ruta: '#/ventas/pagos' }); await z.espera('#/ventas/semana/2026-12-07'); const zs = await z.lee(); ok(zs.clase === 's-ventas v-ventas', `E5 una dirección de Ventas que la página no tiene abre Ventas: ${zs.hash} | ${zs.clase}`); await z.cerrar();
  const y = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 1440, ruta: '#/crm' }); await y.p.waitForURL(/\/antes#c\/30\/equipos$/, { timeout: 8000 }).catch(() => {}); ok(y.p.url().replace(base, '/') === '/antes#c/30/equipos', `E6 una dirección de una sección sin conectar va a la versión anterior: ${y.p.url().replace(base, '/')}`); await y.cerrar(); }

// ---- F. What the page does when it cannot read: by itself with a day on screen, and with the session ended. ----
{ const v = await abrir({ cuando: momento('2026-11-28', '14:30'), ancho: 1366 }); await v.espera(''); let s = await v.lee();
  const leido = (t) => (/leído hace ([^.]*?min|[^.]*?h\b)/.exec(t) || [])[0] || '';
  const antes = leido(s.texto), filas = await v.p.evaluate(() => document.querySelectorAll('#app [data-id]').length);
  // forty minutes later the network is gone and the page reads again by itself
  falla = 'red'; await v.p.evaluate((t) => { Date.now = () => t; document.documentElement.dataset.listo = 'x'; document.dispatchEvent(new Event('visibilitychange')); }, momento('2026-11-28', '15:10')); await v.espera(''); s = await v.lee();
  const despues = leido(s.texto), filas2 = await v.p.evaluate(() => document.querySelectorAll('#app [data-id]').length);
  ok(s.clase === 's-reservas v-reservas' && filas2 === filas && filas > 3 && despues && despues !== antes, `F1 si la lectura sola falla, el día sigue en pantalla y dice su edad: "${antes}" -> "${despues}", ${filas2} de ${filas} renglones`);
  // a person asking is told
  await tocar(v.p, 'button[aria-label="Actualizar"]'); await v.p.waitForFunction(() => document.body.classList.contains('v-espera') && /No se pudieron cargar/.test(document.body.innerText), null, { timeout: 8000 }).catch(() => {}); s = await v.lee();
  ok(/No se pudieron cargar las reservaciones/.test(s.texto), `F2 quien toca Actualizar sí se entera: ${s.texto.slice(0, 50)}`);
  // the session ended: the Hub answers its sign-in page where the data was
  falla = 'sesion'; await tocar(v.p, 'a[data-reintentar]'); await v.p.waitForFunction(() => /Tu sesión terminó/.test(document.body.innerText), null, { timeout: 8000 }).catch(() => {}); s = await v.lee();
  ok(/Tu sesión terminó/.test(s.texto) && /Volver a entrar/.test(s.texto) && !/Revisa la conexión/.test(s.texto), `F3 con la sesión terminada lo dice y ofrece volver a entrar: ${s.texto.slice(0, 60)}`);
  falla = ''; const recarga = v.p.waitForEvent('load', { timeout: 8000 }).then(() => true).catch(() => false); await tocar(v.p, 'a[data-entrar]'); ok(await recarga, 'F4 "Volver a entrar" carga la página de nuevo'); await v.espera(''); s = await v.lee();
  ok(s.clase === 's-reservas v-reservas', `F5 y con sesión vuelve el día: ${s.clase}`);
  ok(!v.errores.filter((e) => !/Failed to load resource/.test(e)).length, `F6 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }

// ---- G. The Semana page. Thursday 10 Dec 2026, 14:30: this week and the next are real; the weeks around them are empty. ----
{ const v = await abrir({ cuando: momento('2026-12-10', '14:30'), ancho: 1440 }); rellena = true; await v.espera(''); let s = await v.lee();
  ok(s.clase === 's-reservas v-reservas', `G0 un jueves en servicio: ${s.clase}`);
  await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Semana'); await v.espera('#/reservas/semana'); s = await v.lee(); await v.foto('semana-pc');
  const filas = await v.p.evaluate(() => [...document.querySelectorAll('#app a[data-fecha]')].map((a) => a.dataset.fecha));
  ok(s.clase === 's-reservas v-reservas-semana' && /^Del 9 al 20 de diciembre$/.test(s.h1.trim()) && /personas esta semana/.test(s.texto) && /esperadas la semana que viene/.test(s.texto) && s.ancho <= 1440, `G1 Semana abre las dos semanas: ${s.clase} | ${s.h1} | ancho ${s.ancho}`);
  ok(filas.length === 10 && filas[0] === '2026-12-09' && filas[9] === '2026-12-20' && /Jueves 10\s*hoy/.test(s.texto), `G2 un renglón por día con servicio, y el de hoy marcado: ${filas.length} (${filas[0]} a ${filas[9]})`);
  ok(/Esta semana, del 9 al 13 de diciembre/.test(s.texto) && /La semana que viene, del 16 al 20 de diciembre/.test(s.texto) && /Por resolver en otros días/.test(s.texto) && !/undefined|NaN|null/.test(s.texto), `G3 los dos encabezados y el panel: ${(/Por resolver en otros días\s*\d*/.exec(s.texto) || [''])[0]}`);
  // what waits on other days: every button writes to a guest or opens that day in OpenTable
  const bot = await v.p.evaluate(() => { const out = []; for (const b of document.querySelectorAll('#app aside button[data-fecha]')) { const n = window.__abiertas.length; b.click(); out.push([b.textContent.trim().replace(/\d+/g, '#'), b.dataset.id ? 'r' : 'd', (window.__abiertas[n] || location.hash).replace(/\d{9,}/g, 'N').slice(0, 110)]); } return out; });
  ok(bot.every(([t, k, u]) => (k === 'd' ? /^#\/reservas\/2026-12-\d\d$/.test(u) : t === 'Confirmar' ? /^https:\/\/wa\.me\/N\?text=(Hola|Hi)/.test(u) || /guestcenter/.test(u) : /guestcenter\.opentable\.com\/restaurant\/1258120\/front-of-house\/reservations\/20\d\d-\d\d-\d\d$/.test(u))), `G4 los botones del panel (${bot.length}): ${bot.map((x) => `${x[0]}>${x[2].slice(0, 28)}`).join(' | ').slice(0, 200)}`);
  if (bot.some(([, k]) => k === 'd')) { await v.espera(await v.p.evaluate(() => location.hash)); s = await v.lee(); ok(/v-Dia-pasado/.test(s.clase), `G4b "Ver las que siguen abiertas" lleva a ese día ya servido: ${s.clase}`); await v.p.evaluate(() => { location.hash = '#/reservas/semana'; }); await v.espera('#/reservas/semana'); }
  // a day's row opens that day
  await v.p.evaluate(() => document.querySelector('#app a[data-fecha="2026-12-12"]').click()); await v.espera('#/reservas/2026-12-12'); s = await v.lee(); ok(s.clase === 's-reservas v-Dia-adelante' && /Sábado 12 de diciembre/.test(s.h1), `G5 un renglón abre su día: ${s.clase} | ${s.h1}`);
  await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Semana'); await v.espera('#/reservas/semana/2026-12-12'); s = await v.lee(); ok(s.clase === 's-reservas v-reservas-semana' && /^Del 9 al 20/.test(s.h1.trim()), `G6 y Semana, desde ese día, vuelve a su semana: ${s.h1}`);
  // the arrows move two weeks; the weeks there have nothing booked and nothing counted
  await tocar(v.p, 'button[aria-label="Dos semanas antes"]'); await v.espera('#/reservas/semana/2026-11-23'); s = await v.lee(); await v.foto('semana-antes-pc');
  ok(s.clase === 's-reservas v-reservas-semana' && /^Del 25 de noviembre al 6 de diciembre$/.test(s.h1.trim()) && /personas atendidas/.test(s.texto) && /Semana del 25 al 29 de noviembre/.test(s.texto) && /Parrot no tiene el conteo/.test(s.texto) && !/undefined|NaN|null|Infinity/.test(s.texto), `G7 dos semanas antes: ${s.h1} | ${(/Semana del[^.]{0,40}/.exec(s.texto) || [''])[0]}`);
  await tocar(v.p, 'button', 'Esta semana'); await v.espera('#/reservas/semana'); s = await v.lee(); ok(/^Del 9 al 20/.test(s.h1.trim()), `G8 "Esta semana" vuelve: ${s.h1}`);
  await tocar(v.p, 'button[aria-label="Dos semanas después"]'); await v.espera('#/reservas/semana/2026-12-21'); s = await v.lee(); await v.foto('semana-despues-pc');
  ok(/^Del 23 de diciembre al 3 de enero$/.test(s.h1.trim()) && /personas esperadas/.test(s.texto) && /Nochebuena/.test(s.texto) && /Año Nuevo/.test(s.texto) && /Por resolver en otros días/.test(s.texto) && !/undefined|NaN|null|Infinity/.test(s.texto), `G9 dos semanas después, con sus fechas señaladas: ${s.h1}`);
  await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Día'); await v.espera('#/reservas'); s = await v.lee(); ok(s.clase === 's-reservas v-reservas', `G10 Día vuelve a hoy: ${s.clase}`);
  ok(!v.errores.length, `G11 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }
// the same week on a phone, and as a host
{ const v = await abrir({ cuando: momento('2026-12-10', '14:30'), ancho: 390, como: 'anfitrion', ruta: '#/reservas/semana' }); rellena = true; await v.espera('#/reservas/semana'); let s = await v.lee(); await v.foto('semana-tel');
  ok(s.clase === 's-reservas v-tel-semana' && s.ancho <= 390 && /Del 9 al 20 de\s+diciembre/.test(s.h1) && !s.ventas && !/\$\s?\d/.test(s.texto), `G12 la semana en el teléfono, para un anfitrión: ${s.clase} ancho ${s.ancho} ventas ${s.ventas}`);
  await v.p.evaluate(() => document.querySelector('#app a[data-fecha="2026-12-11"]').click()); await v.espera('#/reservas/2026-12-11'); s = await v.lee(); ok(s.clase === 's-reservas v-Dia-tel-adelante', `G13 una tarjeta abre su día: ${s.clase}`);
  await tocar(v.p, 'button', 'Semana'); await v.espera('#/reservas/semana/2026-12-11'); await tocar(v.p, 'button[aria-label="Dos semanas después"]'); await v.espera('#/reservas/semana/2026-12-21'); s = await v.lee();
  ok(s.clase === 's-reservas v-tel-semana' && s.ancho <= 390 && !/undefined|NaN|null/.test(s.texto), `G14 la flecha en el teléfono: ${s.h1.replace(/\s+/g, ' ')}`);
  await tocar(v.p, 'button', 'Día'); await v.espera('#/reservas'); s = await v.lee(); ok(s.clase === 's-reservas v-tel-reservas', `G15 Día: ${s.clase}`);
  ok(!v.errores.length, `G16 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }

// ---- H. The Meses page. Tuesday 15 Dec 2026, 17:50, computer, as an owner; then a host on the phone. ----
{ const v = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 1440 }); await v.espera(''); rellena = true;   // the weeks beyond the real ones answer empty
  await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Meses'); await v.espera('#/reservas/meses'); let s = await v.lee(); await v.foto('meses-pc');
  ok(s.clase === 's-reservas v-reservas-meses-2' && /Diciembre de 2026/.test(s.h1) && /personas atendidas hasta ayer/.test(s.texto) && /Las semanas de diciembre/.test(s.texto) && !/undefined|NaN|null/.test(s.texto), `H1 Meses abre el mes en curso: ${s.clase} | ${s.h1}`);
  ok(s.ventas && !/\$\s?\d/.test(s.texto), 'H2 la dueña ve Ventas en la barra, y la página no lleva dinero');
  const filas = await v.p.evaluate(() => [...document.querySelectorAll('#app tr[data-fecha]')].map((f) => [f.dataset.fecha, f.tabIndex, f.getAttribute('role')]));
  ok(filas.length === 5 && filas.every(([, t, r]) => t === 0 && r === 'link') && filas[3][0] === '2026-12-23', `H3 cada semana es un renglón que se puede tocar y alcanzar con el teclado: ${JSON.stringify(filas.map((f) => f[0]))}`);
  await v.p.evaluate(() => document.querySelector('#app tr[data-fecha="2026-12-23"] td').click()); await v.espera('#/reservas/semana/2026-12-23'); s = await v.lee();
  ok(s.clase === 's-reservas v-reservas-semana' && /Del 23 de diciembre al 3 de enero/.test(s.h1), `H4 tocar una semana la abre: ${s.clase} | ${s.h1}`);
  await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Meses'); await v.espera('#/reservas/meses'); s = await v.lee(); ok(/Diciembre de 2026/.test(s.h1), `H5 de esa semana, Meses vuelve a su mes: ${s.h1}`);
  await v.p.evaluate(() => { const f = document.querySelector('#app tr[data-fecha="2026-12-16"]'); if (!f) return; f.focus(); f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }); await v.espera('#/reservas/semana/2026-12-16'); s = await v.lee();
  ok(s.clase === 's-reservas v-reservas-semana', `H6 y con Enter desde el teclado: ${s.clase}`);
  await v.p.evaluate(() => { location.hash = '#/reservas/meses'; }); await v.espera('#/reservas/meses');
  await tocar(v.p, 'button[aria-label="Mes siguiente"]'); await v.espera('#/reservas/meses/2027-01'); s = await v.lee(); await v.foto('meses-enero-pc');
  ok(/Enero de 2027/.test(s.h1) && /personas esperadas en enero/.test(s.texto) && !/Qué días cargan el mes/.test(s.texto) && !/undefined|NaN|null/.test(s.texto), `H7 la flecha lleva al mes que viene, que es lo esperado: ${s.h1}`);
  await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Semana'); await v.espera('#/reservas/semana/2027-01-01'); s = await v.lee(); ok(s.clase === 's-reservas v-reservas-semana', `H8 de un mes que no es este, Semana abre su primera semana: ${s.hash}`);
  await v.p.evaluate(() => { location.hash = '#/reservas/meses/2027-01'; }); await v.espera('#/reservas/meses/2027-01');
  await tocar(v.p, 'button', 'Este mes'); await v.espera('#/reservas/meses'); s = await v.lee(); ok(/Diciembre de 2026/.test(s.h1), `H9 Este mes: ${s.h1}`);
  await tocar(v.p, 'button[aria-label="Mes anterior"]'); await v.espera('#/reservas/meses/2026-11'); s = await v.lee(); await v.foto('meses-noviembre-pc');
  const atras = await v.p.evaluate(() => { const b = document.querySelector('#app button[aria-label="Mes anterior"]'); const d = b.disabled; b.click(); return d; });
  ok(/Noviembre de 2026/.test(s.h1) && /personas atendidas en noviembre/.test(s.texto) && !/Lo que viene/.test(s.texto) && atras && (await v.lee()).hash === '#/reservas/meses/2026-11', `H10 el mes pasado es lo que pasó, y antes del primer mes contado la flecha está apagada: ${s.h1} | apagada ${atras}`);
  await v.p.evaluate(() => { location.hash = '#/reservas/meses/2026-08'; }); await v.espera('#/reservas/meses/2026-11'); s = await v.lee(); ok(/Noviembre de 2026/.test(s.h1), `H11 un mes anterior a los conteos abre el primero que los tiene: ${s.hash}`);
  await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Día'); await v.espera('#/reservas'); s = await v.lee(); ok(s.clase === 's-reservas v-Dia-cerrado', `H12 Día vuelve a hoy: ${s.clase}`);
  // from a day of another month, Meses opens that month
  await v.p.evaluate(() => { location.hash = '#/reservas/2026-11-27'; }); await v.espera('#/reservas/2026-11-27'); await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Meses'); await v.espera('#/reservas/meses/2026-11'); s = await v.lee();
  ok(/Noviembre de 2026/.test(s.h1), `H13 desde un día de otro mes, Meses abre ese mes: ${s.h1}`);
  // the session ends while the month is on screen
  await v.p.evaluate(() => { location.hash = '#/reservas/meses'; }); await v.espera('#/reservas/meses'); falla = 'sesion'; await tocar(v.p, 'button[aria-label="Actualizar"]');
  await v.p.waitForFunction(() => /Tu sesión terminó/.test(document.getElementById('app').innerText), null, { timeout: 8000 }).catch(() => {}); s = await v.lee(); ok(/Tu sesión terminó/.test(s.texto), 'H14 sin sesión, Actualizar lo dice y ofrece volver a entrar');
  ok(!v.errores.length, `H15 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }
{ const v = await abrir({ cuando: momento('2026-12-19', '13:40'), ancho: 390, como: 'anfitrion' }); await v.espera(''); rellena = true;
  await tocar(v.p, 'button', 'Meses'); await v.espera('#/reservas/meses'); let s = await v.lee(); await v.foto('meses-anfitrion-tel');
  ok(s.clase === 's-reservas v-tel-meses-2' && s.ancho <= 390 && /Diciembre de 2026/.test(s.h1) && !s.ventas && !/\$\s?\d/.test(s.texto) && !/undefined|NaN|null/.test(s.texto), `H16 el mes en el teléfono, para un anfitrión: ${s.clase} ancho ${s.ancho} ventas ${s.ventas}`);
  await v.p.evaluate(() => document.querySelector('#app a[data-fecha="2026-12-23"]').click()); await v.espera('#/reservas/semana/2026-12-23'); s = await v.lee(); ok(s.clase === 's-reservas v-tel-semana', `H17 una semana abre esa semana: ${s.clase}`);
  await tocar(v.p, 'button', 'Meses'); await v.espera('#/reservas/meses'); await tocar(v.p, 'button[aria-label="Mes siguiente"]'); await v.espera('#/reservas/meses/2027-01'); s = await v.lee();
  ok(s.clase === 's-reservas v-tel-meses-2' && s.ancho <= 390 && /Enero de 2027/.test(s.h1), `H18 la flecha en el teléfono: ${s.h1}`);
  await tocar(v.p, 'button', 'Semana'); await v.espera('#/reservas/semana/2027-01-01'); await tocar(v.p, 'button', 'Día'); await v.espera('#/reservas'); s = await v.lee(); ok(s.clase === 's-reservas v-tel-reservas', `H19 Semana y Día desde el mes: ${s.clase}`);
  ok(!v.errores.length, `H20 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }

// ---- I. Ventas, the week's summary. Tuesday 15 Dec 2026, 17:50, computer, as an owner; a host; then the phone on a Friday in service. ----
{ const v = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 1440, ruta: '#/ventas' }); rellena = true; await v.espera('#/ventas/semana/2026-12-07'); let s = await v.lee(); await v.foto('ventas-pc');
  const SIN_SENTIDO = /undefined|NaN|\bnull\b|Infinity/;
  ok(s.clase === 's-ventas v-ventas' && /7 al 13 de diciembre/.test(s.h1) && /\$211,410/.test(s.texto) && /venta neta de la semana/.test(s.texto) && /Por qué cambió/.test(s.texto) && !SIN_SENTIDO.test(s.texto) && s.ancho <= 1440,
    `I1 sin nada vendido aún esta semana, Ventas abre la anterior completa: ${s.hash} | ${s.h1}`);
  ok(!/Comparar con|Descargar/.test(s.texto) && s.ventas, 'I2 lo que aún no funciona (Comparar con, Descargar) no se ofrece');
  const pestanas = await v.p.evaluate(() => [...document.querySelectorAll('#app nav[aria-label="Vistas"] a')].map((a) => a.textContent.trim()).join(', '));
  ok(pestanas === 'Resumen, Productos y vino, Horas, Huéspedes', `I2b Pagos no se ofrece (la pantalla anterior ya no tiene formas de pago): ${pestanas}`);
  await tocar(v.p, 'button[aria-label="Semana siguiente"]'); await v.espera('#/ventas/semana/2026-12-14'); s = await v.lee(); await v.foto('ventas-en-curso-vacia-pc');
  const adelante = await v.p.evaluate(() => { const b = document.querySelector('#app button[aria-label="Semana siguiente"]'); const d = b.disabled; b.click(); return d; });
  ok(/14 al 20 de diciembre/.test(s.h1) && /Todavía no hay cuentas cerradas esta semana/.test(s.texto) && /en lo que va de la semana/.test(s.texto) && adelante && (await v.lee()).hash === '#/ventas/semana/2026-12-14' && !SIN_SENTIDO.test(s.texto),
    `I3 la flecha lleva a la semana en curso, que lo dice sin una hoja de ceros, y de ahí no hay más adelante: ${s.h1} | apagada ${adelante}`);
  await tocar(v.p, 'button[aria-label="Semana anterior"]'); await v.espera('#/ventas/semana/2026-12-07'); await tocar(v.p, 'button', 'Esta semana'); await v.espera('#/ventas/semana'); s = await v.lee();
  ok(/14 al 20 de diciembre/.test(s.h1), `I4 Esta semana es la semana en curso, tenga o no ventas: ${s.h1}`);
  await v.p.evaluate(() => { location.hash = '#/ventas/semana/2026-12-10'; }); await v.espera('#/ventas/semana/2026-12-10'); s = await v.lee(); ok(/7 al 13 de diciembre/.test(s.h1), `I5 una fecha abre su semana: ${s.h1}`);
  await tocar(v.p, 'button[aria-label="Semana anterior"]'); await v.espera('#/ventas/semana/2026-11-30'); s = await v.lee(); await v.foto('ventas-noviembre-pc');
  ok(/30 de noviembre al 6 de diciembre/.test(s.h1) && /sin eventos privados/.test(s.texto) && !/Por qué cambió/.test(s.texto) && !SIN_SENTIDO.test(s.texto), `I6 la semana anterior, con su evento aparte al comparar con el año pasado, y sin "Por qué cambió" si la de antes no tiene Parrot: ${s.h1}`);
  let x = await v.sale(() => tocar(v.p, 'button[aria-label="Semana anterior"]')); ok(x.u === '/antes#v/semana/2026-11-23', `I7 antes de Parrot, la flecha abre esa semana en la versión anterior: ${x.u}`);
  const ir = async (h) => { await v.p.evaluate((q) => { location.hash = q; }, h); await v.espera(h); };
  await ir('#/ventas/semana/2026-12-07'); x = await v.sale(() => tocar(v.p, 'nav[aria-label="Vistas"] a', 'Productos y vino')); ok(x.u === '/antes#v/semana/2026-12-07', `I8 los otros informes de la semana abren la versión anterior en esa semana: ${x.u}`);
  await ir('#/ventas/semana/2026-12-07'); x = await v.sale(() => tocar(v.p, 'a[href="#horas"]')); ok(x.u === '/antes#v/semana/2026-12-07', `I9 y las ligas del resumen hacia ellos: ${x.u}`);
  await ir('#/ventas/semana/2026-12-07'); x = await v.sale(() => tocar(v.p, '[aria-label="Periodo"] button', 'Mes')); ok(x.u === '/antes#v/mes/2026-12-13', `I10 Mes abre el mes de esa semana en la versión anterior: ${x.u}`);
  await ir('#/ventas/semana/2026-12-07'); x = await v.sale(() => tocar(v.p, '[aria-label="Periodo"] button', 'Día')); ok(x.u === '/antes#v/dia/2026-12-13', `I11 Día, su último día con ventas: ${x.u}`);
  await ir('#/ventas/semana/2026-12-07'); x = await v.sale(() => tocar(v.p, '[aria-label="Periodo"] button', 'Año')); ok(x.u === '/antes#v/anio/2026-12-13', `I12 Año: ${x.u}`);
  await ir('#/ventas/semana/2026-12-07'); await tocar(v.p, '[aria-label="Periodo"] button', 'Semana'); await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Resumen'); s = await v.lee(); ok(s.hash === '#/ventas/semana/2026-12-07' && s.clase === 's-ventas v-ventas', `I13 Semana y Resumen, que ya están en pantalla, no llevan a otra parte: ${s.hash}`);
  await tocar(v.p, 'nav[aria-label="Secciones"] a', 'Reservas'); await v.espera('#/reservas'); s = await v.lee(); ok(s.clase === 's-reservas v-Dia-cerrado', `I14 de Ventas a Reservas: ${s.clase}`);
  await ir('#/ventas/semana/2026-12-07'); falla = 'sesion'; await tocar(v.p, 'button[aria-label="Actualizar"]');
  await v.p.waitForFunction(() => /Tu sesión terminó/.test(document.getElementById('app').innerText), null, { timeout: 8000 }).catch(() => {}); s = await v.lee(); ok(/Tu sesión terminó/.test(s.texto) && /ver las ventas/.test(s.texto), 'I15 sin sesión, Actualizar lo dice y ofrece volver a entrar');
  ok(!v.errores.length, `I16 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }
{ const v = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 1440, como: 'anfitrion', ruta: '#/ventas' }); rellena = true; await v.espera('#/reservas'); let s = await v.lee();
  ok(s.clase === 's-reservas v-Dia-cerrado' && !s.ventas && !/\$\s?\d/.test(s.texto), `I17 un anfitrión que escribe la dirección de Ventas llega a Reservas, sin dinero: ${s.hash} | ${s.clase}`);
  await v.p.evaluate(() => { location.hash = '#/ventas/semana/2026-12-07'; }); await v.espera('#/reservas'); s = await v.lee(); ok(s.clase === 's-reservas v-Dia-cerrado' && !/\$\s?\d/.test(s.texto), `I18 y con una semana en la dirección, igual: ${s.hash}`);
  ok(!v.errores.filter((e) => !/403/.test(e)).length, `I19 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }
{ const v = await abrir({ cuando: momento('2026-12-11', '15:10'), ancho: 390 }); rellena = true; await v.espera(''); let s = await v.lee();
  await tocar(v.p, 'nav[aria-label="Secciones"] a', 'Ventas'); await v.espera('#/ventas'); s = await v.lee(); await v.foto('ventas-en-curso-tel');
  ok(s.clase === 's-ventas v-tel-ventas' && s.ancho <= 390 && /7 al 13 de diciembre/.test(s.h1) && /venta neta en lo que va de la semana/.test(s.texto) && /hasta ayer: \$47,550 contra/.test(s.texto) && /hoy, en curso/.test(s.texto) && !/Por qué cambió/.test(s.texto) && !/undefined|NaN|\bnull\b|Infinity/.test(s.texto),
    `I20 en viernes con servicio, Ventas abre la semana en curso en el teléfono, comparada hasta ayer: ${s.hash} | ${s.clase} ancho ${s.ancho}`);
  const adelante = await v.p.evaluate(() => document.querySelector('#app button[aria-label="Semana siguiente"]').disabled); ok(adelante, 'I21 no hay semana siguiente a la que va en curso');
  await tocar(v.p, 'button[aria-label="Semana anterior"]'); await v.espera('#/ventas/semana/2026-11-30'); s = await v.lee(); ok(s.clase === 's-ventas v-tel-ventas' && s.ancho <= 390 && /30 de noviembre al 6 de diciembre/.test(s.h1) && /venta neta de la semana/.test(s.texto), `I22 la flecha, a la semana anterior completa: ${s.h1}`);
  await tocar(v.p, 'button[aria-label="Semana siguiente"]'); await v.espera('#/ventas/semana/2026-12-07'); s = await v.lee(); ok(/en lo que va de la semana/.test(s.texto), `I23 y de vuelta a la que va en curso: ${s.hash}`);
  const renglones = await v.p.evaluate(() => [...document.querySelectorAll('#app section[aria-label="Ver más"] a')].map((a) => a.getAttribute('href')).join(' '));
  let x = await v.sale(() => tocar(v.p, 'a[href="#Horas"]')); ok(x.u === '/antes#v/semana/2026-12-07' && renglones === '#Productos y vino #Horas #Huéspedes', `I24 un renglón de Ver más abre ese informe en la versión anterior, y Pagos no está: ${x.u} | ${renglones}`);
  await v.p.evaluate(() => { location.hash = '#/ventas'; }); await v.espera('#/ventas'); x = await v.sale(() => tocar(v.p, '[aria-label="Periodo"] button', 'Día')); ok(x.u === '/antes#v/dia/2026-12-11', `I25 Día abre hoy en la versión anterior: ${x.u}`);
  await v.p.evaluate(() => { location.hash = '#/ventas'; }); await v.espera('#/ventas'); await tocar(v.p, 'nav[aria-label="Secciones"] a', 'Reservas'); await v.espera('#/reservas'); s = await v.lee(); ok(/^s-reservas /.test(s.clase), `I26 y Reservas vuelve: ${s.clase}`);
  ok(!v.errores.length, `I27 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }

// ---- J. A newer version is published while the page is open: it loads itself again at the next paint, at the same address. ----
{ const v = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 1440, sw: true }); rellena = true; await v.espera('');
  const marca = () => v.p.evaluate(() => { window.__vieja = true; }), esVieja = () => v.p.evaluate(() => window.__vieja === true), llega = () => v.p.evaluate(() => navigator.serviceWorker.dispatchEvent(new Event('controllerchange')));
  await marca(); await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Semana'); await v.espera('#/reservas/semana/2026-12-16'); ok(await esVieja(), 'J1 sin versión nueva, cambiar de página no vuelve a cargar la app');
  await llega(); await v.p.waitForTimeout(200); ok(await esVieja(), 'J2 al llegar una versión nueva la página no se mueve sola en ese momento');
  await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Meses'); await v.p.waitForFunction(() => window.__vieja !== true, null, { timeout: 8000 }).catch(() => {}); await v.espera('#/reservas/meses'); let s = await v.lee();
  ok(!(await esVieja()) && s.clase === 's-reservas v-reservas-meses-2' && /Diciembre de 2026/.test(s.h1), `J3 al siguiente toque la app se carga de nuevo y queda en la página pedida: ${s.hash} | ${s.clase}`);
  await marca(); await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Día'); await v.espera('#/reservas'); ok(await esVieja(), 'J4 ya con la versión nueva, no se vuelve a cargar a cada toque');
  await llega(); await v.p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await v.p.waitForFunction(() => window.__vieja !== true, null, { timeout: 8000 }).catch(() => {}); await v.espera('#/reservas'); s = await v.lee();
  ok(!(await esVieja()) && s.clase === 's-reservas v-Dia-cerrado', `J5 y al volver a la página con otra versión esperando, también: ${s.clase}`);
  const buscadas = await v.p.evaluate(() => Number(sessionStorage.getItem('buscadas') || 0)); ok(buscadas >= 1, `J6 al volver a la página se busca si hay versión nueva: ${buscadas}`);
  ok(!v.errores.length, `J7 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }

await nav.close(); cerrar();
console.log(`flujo de la app publicada: ${visto.length - fallas.length} de ${visto.length} pasos bien`);
for (const f of fallas) console.log(`  NO ${f}`);
if (process.env.DETALLE) for (const x of visto) console.log(`  ${fallas.includes(x) ? 'NO' : 'ok'} ${x}`);
process.exit(fallas.length ? 1 : 0);
