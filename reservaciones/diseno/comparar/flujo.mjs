// Walks the new Pulso as the Worker serves it (../../public), with the real service days (dias-reales.txt) standing in
// for /api/semana at a set clock: what opens, what each tap leads to, who is offered Ventas, where the screens that are
// not connected yet lead (the app before the redesign, at /antes), and that nothing breaks on the way.
//   node flujo.mjs            VER=1 keeps a screenshot of each stop in ../app/flujo-*.png (not in git)
// Run ../publica.mjs first: this reads what is published, not the working copy.
import { servir, DISENO } from './servir.mjs';
import { semanasReales, enElMomento, momento } from './dias-reales.mjs';
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));

const semanas = semanasReales();
let reloj = 0, rol = 'duena', falla = '';                          // falla: 'sesion' answers the sign-in page, 'red' answers nothing
const YO = { duena: { nombre: 'Prueba', email: '', rol: 'Administración', ventas: true, gerencia: true, admin: true }, anfitrion: { nombre: 'Prueba', email: '', rol: 'Anfitrión', ventas: false, gerencia: false, admin: false } };
const diaDe = (ms) => new Date(ms - 6 * 3_600_000).toISOString().slice(0, 10);
// /api/semana as the Worker answers it today (none of the fields it is still to gain), for the clock of the test
const api = (u) => { if (u.pathname !== '/api/semana') return null;
  if (falla === 'sesion') return { __html: '<!doctype html><title>Entrar</title><p>Entrar con Google</p>' }; if (falla === 'red') return null;
  const hoy = diaDe(reloj), d = u.searchParams.get('d') || hoy, s = semanas.find((x) => x.dias.some((y) => y.fecha === d)); if (!s) return null;
  return { ...enElMomento(s, hoy, reloj), yo: YO[rol] }; };
const { base, cerrar } = await servir({ publico: true, api }), nav = await pw.chromium.launch();
const fallas = [], visto = []; let paso = 0;
const ok = (cond, que) => { visto.push(que); if (!cond) fallas.push(que); };

async function abrir({ cuando, ancho, como = 'duena', ruta = '' }) {
  reloj = cuando; rol = como; falla = '';
  const ctx = await nav.newContext({ viewport: { width: ancho, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' }), p = await ctx.newPage(), errores = [];
  await ctx.addInitScript((t) => { Date.now = () => t; window.__abiertas = []; window.open = (u) => { window.__abiertas.push(String(u)); return null; }; }, cuando);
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
  let x = await v.sale(() => tocar(v.p, 'nav[aria-label="Secciones"] a', 'Ventas')); ok(x.u === '/antes#v' && /Pulso/.test(x.t), `A7 Ventas abre la versión anterior en Ventas: ${x.u}`);
  x = await v.sale(() => tocar(v.p, 'nav[aria-label="Secciones"] a', 'Mensajes')); ok(x.u === '/antes#c', `A8 Mensajes: ${x.u}`);
  x = await v.sale(() => tocar(v.p, 'nav[aria-label="Secciones"] a', 'Reseñas')); ok(x.u === '/antes#e', `A9 Reseñas: ${x.u}`);
  x = await v.sale(() => tocar(v.p, 'nav[aria-label="Vistas"] a', 'Semana')); ok(x.u === '/antes#r/2026-12-16', `A10 Semana abre Reservas de la versión anterior, en el día en pantalla: ${x.u}`);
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
  let x = await v.sale(() => tocar(v.p, 'button', 'Semana')); ok(x.u === '/antes#r/2026-11-28', `D8 Semana en el teléfono abre la versión anterior: ${x.u}`);
  x = await v.sale(() => tocar(v.p, 'nav[aria-label="Secciones"] a', 'Mensajes')); ok(x.u === '/antes#c', `D9 Mensajes en el teléfono: ${x.u}`);
  await tocar(v.p, 'nav[aria-label="Secciones"] a', 'Reservas'); await v.espera('#/reservas'); s = await v.lee(); ok(s.clase === 's-reservas v-tel-reservas', `D10 Reservas: ${s.clase}`);
  ok(!v.errores.length, `D11 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }

// ---- E. Tuesday on a phone, and an address of the app before the redesign. ----
{ const v = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 390 }); await v.espera(''); let s = await v.lee(); await v.foto('cerrado-tel');
  ok(s.clase === 's-reservas v-Dia-tel-cerrado' && /Hoy no hay servicio/.test(s.texto) && s.ancho <= 390, `E1 día cerrado en el teléfono: ${s.clase} ancho ${s.ancho}`);
  ok(!v.errores.length, `E2 sin errores: ${v.errores.join(' | ')}`); await v.cerrar();
  const w = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 1440, ruta: '#c/30/conv/abc' }); await w.p.waitForURL(/\/antes#c\/30\/conv\/abc$/, { timeout: 8000 }).catch(() => {}); const u = w.p.url().replace(base, '/'), t = await w.p.title();
  ok(u === '/antes#c/30/conv/abc' && /Pulso/.test(t), `E3 una liga vieja (#c/...) llega a la versión anterior: ${u}`);
  const vuelta = await w.p.evaluate(() => [...document.querySelectorAll('a.marca')].map((a) => a.getAttribute('href')).join(' ')); ok(vuelta === './ ./', `E4 la marca de la versión anterior lleva de vuelta a la página nueva: ${vuelta}`); await w.cerrar();
  const z = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 1440, ruta: '#/ventas/pagos' }); await z.p.waitForURL(/\/antes#v$/, { timeout: 8000 }).catch(() => {}); ok(z.p.url().replace(base, '/') === '/antes#v', `E5 una dirección de una sección sin conectar va a la versión anterior: ${z.p.url().replace(base, '/')}`); await z.cerrar(); }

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

await nav.close(); cerrar();
console.log(`flujo de la app publicada: ${visto.length - fallas.length} de ${visto.length} pasos bien`);
for (const f of fallas) console.log(`  NO ${f}`);
if (process.env.DETALLE) for (const x of visto) console.log(`  ${fallas.includes(x) ? 'NO' : 'ok'} ${x}`);
process.exit(fallas.length ? 1 : 0);
