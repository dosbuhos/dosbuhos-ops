// Walks the new Pulso as the Worker serves it (../../public), with the real service days (dias-reales.txt) standing in
// for /api/semana, three real months (mes-real.mjs) for /api/mes and real weeks of sales (ven-real.mjs) for /api/ventas,
// at a set clock: what opens, what each tap leads to, who is offered Ventas, where the screens that are not connected
// yet lead (the app before the redesign, at /antes), and that nothing breaks on the way.
//   node flujo.mjs            VER=1 keeps a screenshot of each stop in ../app/flujo-*.png (not in git)
// Run ../publica.mjs first: this reads what is published, not the working copy.
import { servir, DISENO } from './servir.mjs';
import { readFileSync } from 'node:fs';
import { semanasReales, enElMomento, momento } from './dias-reales.mjs';
import { mesReal, enOtroDia } from './mes-real.mjs';
import { ventaReal, enCurso } from './ven-real.mjs';
import { envReal, resenasDe, LEIDO } from './res-real.mjs';
import { marcar } from '../../src/resenas.js';
import { envConv, conversacionesReales } from './conv-real.mjs';
import { detalle as detalleConv, marcarEstado, asignar, notaValida, guardarBorrador } from '../../src/conversaciones.js';
import { fijarValor } from '../../src/valor.js';
import { api as apiProgramas } from '../../src/programas.js';
import { propia, growth, reserva } from '../../test/d1.js';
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
// A day, a month and a year (16 Dec 2026) are put together from those weeks: a day is its row of a week with the week's
// lines, products and payments in its share; a month and a year add up the days the weeks have.
const parteDe = (w, k) => (x) => ({ ...x, [k]: Math.round((x[k] || 0) * w) });
const deDia = (w, f) => { const s = w.serie.find((x) => x.fecha === f); if (!s) return null; const parte = w.total.neto ? (s.neto || 0) / w.total.neto : 0, n = s.neto;
  return { ...w, periodo: 'dia', desde: f, hasta: f, corte: f, anterior: masDias(f, -1), siguiente: masDias(f, 1), atras: 7, enCurso: f === w.hoy && !!w.enCurso,
    total: { ...w.total, neto: n, conIva: n == null ? null : Math.round(n * 1.16), cuentas: s.cuentas, comensales: s.comensales, ticketComensal: s.comensales ? Math.round(n / s.comensales) : null, ticketCuenta: s.cuentas ? Math.round(n / s.cuentas) : null,
      descuentos: Math.round((w.total.descuentos || 0) * parte), propinas: w.total.propinas == null ? null : Math.round(w.total.propinas * parte), sinCobro: 0, eventos: 0 },
    vs: { anterior: s.anterior ? { antes: s.anterior } : null, anio: s.anio ? { antes: s.anio } : null, comensales: null }, serie: [s], horas: w.horas.filter((h) => h.fecha === f),
    lineas: w.lineas.map((l) => ({ ...l, neto: Math.round(l.neto * parte), categorias: l.categorias.map(parteDe(parte, 'neto')) })), productos: w.productos.map(parteDe(parte, 'neto')).filter((p) => p.neto > 0),
    pagos: w.pagos.map(parteDe(parte, 'monto')), abiertas: f === w.hoy ? w.abiertas : null, reservas: [], gente: undefined }; };
const deVarias = (ws, periodo, desde, hasta, hoy) => { const dias = ws.flatMap((w) => w.serie).filter((x) => x.fecha >= desde && x.fecha <= hasta), con = dias.filter((x) => !x.futuro && x.neto != null), base = ws[ws.length - 1];
  // a year to date at Pulso's real scale (the three real weeks × 24, about $10 million), so the phone audit sees a year's figure
  const suma = (k) => con.reduce((a, x) => a + (x[k] || 0), 0) * (periodo === 'anio' ? 24 : 1), neto = suma('neto'), cuentas = suma('cuentas'), com = suma('comensales');
  const meses = periodo === 'anio' ? Array.from({ length: 12 }, (_, i) => { const mm = String(i + 1).padStart(2, '0'), xs = con.filter((x) => x.fecha.slice(5, 7) === mm);
    return { mes: `2026-${mm}`, futuro: `2026-${mm}-01` > hoy, parcial: mm === hoy.slice(5, 7), neto: xs.length ? xs.reduce((a, x) => a + x.neto, 0) : null, cuentas: xs.length ? xs.reduce((a, x) => a + x.cuentas, 0) : null, comensales: null, anio: null }; })
    // a month: this month and the eleven before it (24 Dec 2026), the real weeks for December and months shaped like them before
    : periodo === 'mes' ? Array.from({ length: 12 }, (_, i) => { const mm = String(i + 1).padStart(2, '0'), real = mm === '12', v = real ? neto : Math.round(neto * (1.6 + 0.12 * ((i * 7) % 5))), c = real ? cuentas : Math.round(cuentas * 1.8);
      // August to November: Parrot before the trusted date, no guest count (as the server says it)
      const sin = i >= 7 && i <= 10;
      return { mes: `2026-${mm}`, parcial: real && hoy < hasta, neto: v, cuentas: c, comensales: sin ? null : real ? com || null : Math.round(c * 1.6), sinComensales: sin, mesas: i >= 7 ? Math.round(c * 0.64) : null, anio: Math.round(v * (0.78 + 0.04 * (i % 4))) }; }) : null;
  return { ...base, periodo, desde, hasta, corte: hoy < hasta ? hoy : hasta, anterior: periodo === 'mes' ? '2026-11-01' : '2025-01-01', siguiente: periodo === 'mes' ? '2027-01-01' : '2027-01-01', atras: periodo === 'mes' ? 28 : 364,
    enCurso: hoy <= hasta, total: { ...base.total, neto, conIva: Math.round(neto * 1.16), cuentas, comensales: com || null, ticketComensal: com ? Math.round(neto / com) : null, ticketCuenta: cuentas ? Math.round(neto / cuentas) : null, eventos: 0 },
    vs: { anterior: null, anio: null, comensales: null }, serie: periodo === 'anio' ? [] : dias, meses, horas: ws.flatMap((w) => w.horas).filter((h) => h.fecha >= desde && h.fecha <= hasta), abiertas: null }; };
const apiVentas = (u) => { if (rol !== 'duena') return { __status: 403 };
  const p = u.searchParams.get('p') || 'semana', hoy0 = diaDe(reloj);
  if (p === 'dia') { const f = u.searchParams.get('d') || hoy0, w = apiVentas(new URL(`http://x/api/ventas?p=semana&d=${f}`)); return w && w.conParrot ? deDia(w, f) : w && { ...w, periodo: 'dia', desde: f, hasta: f }; }
  if (p === 'mes' || p === 'anio') { const f = u.searchParams.get('d') || hoy0, ws = ['2026-11-30', '2026-12-07', '2026-12-14'].filter((x) => x <= hoy0).map((x) => apiVentas(new URL(`http://x/api/ventas?p=semana&d=${x}`))).filter(Boolean);
    return f.slice(0, 7) === '2026-12' || (p === 'anio' && f.slice(0, 4) === '2026') ? deVarias(ws, p, p === 'mes' ? '2026-12-01' : '2026-01-01', p === 'mes' ? '2026-12-31' : '2026-12-31', hoy0) : null; }
  const hoy = diaDe(reloj), d = lunesDe(u.searchParams.get('d') || hoy), esta = lunesDe(hoy), hora = new Date(reloj - 6 * 3_600_000).getUTCHours(), con = (r) => ({ ...r, hoy, fresco: reloj - 240000, yo: YO[rol] });
  if (d === '2026-12-07' || d === '2026-11-30') return con(d === esta ? enCurso(ventaReal(d), hoy, { hora })[0] : ventaReal(d)[0]);
  if (d === esta && esta === '2026-12-14' && hoy <= '2026-12-15') return con(ventaReal(d)[0]);
  if (d < '2026-11-30') return con({ periodo: 'semana', desde: d, hasta: masDias(d, 6), corte: masDias(d, 6), anterior: masDias(d, -7), siguiente: masDias(d, 7), atras: 7, enCurso: false, parrotDesde: '2026-11-30', conParrot: false,
    total: { neto: 15734260, conIva: 18251750, cuentas: 142, comensales: null, sinConteo: 5, ticketComensal: null, ticketCuenta: 110805, descuentos: 0, sinCobro: null, propinas: null, eventos: 0 }, vs: { anterior: null, anio: null, comensales: null }, serie: [], tendencia: [], horas: [], lineas: [], productos: [], productosTotal: 0, pagos: [], reservas: [], sinReserva: null, abiertas: null });
  return null; };
// /api/resenas and the changes to a review: the real reviews (res-real.mjs) in a database of the test's own, changed by
// the Worker's own marcar(); a new draft is a set text, publishing is what the Worker does when Google says yes.
let envR = null;
const BORRADOR_NUEVO = 'Gracias por venir y por sus estrellas. Los esperamos pronto en Dos Búhos.';
const apiResenas = async (u, { metodo, cuerpo }) => { if (!envR) envR = envReal();
  if (u.pathname === '/api/resenas') return { ...(await resenasDe(envR, u.searchParams.get('r') || '365', reloj)), yo: YO[rol] };
  if (metodo !== 'POST') return null;
  if (u.pathname === '/api/resena/estado') return (await marcar(envR, String(cuerpo.id), { estado: typeof cuerpo.estado === 'string' ? cuerpo.estado : null, nota: null, borrador: typeof cuerpo.borrador === 'string' ? cuerpo.borrador : null, quien: 'Prueba Uno' }, reloj)) ? { ok: true } : { __status: 400 };
  if (u.pathname === '/api/resena/borrador') { await marcar(envR, String(cuerpo.id), { borrador: BORRADOR_NUEVO }, reloj); return { ok: true, borrador: BORRADOR_NUEVO }; }
  if (u.pathname === '/api/resena/publicar') { if (!YO[rol].gerencia) return { __status: 403 };
    envR.db.prepare("UPDATE resenas SET respuesta=?, respuesta_fecha=?, estado='respondida', estado_por='Prueba Uno', estado_en=? WHERE id=?").run(String(cuerpo.texto), reloj, reloj, String(cuerpo.id)); return { ok: true }; }
  return null; };
// /api/conversaciones and the changes to one: the real conversations (conv-real.mjs) in a database of the test's own,
// changed by the Worker's own functions, as the Worker checks them (a stage needs a few words of what happened).
let envC = null; const enviados = [];
let cuerpoVisto = null;
const apiConv = async (u, { metodo, cuerpo }) => { if (!envC) envC = envConv(reloj); if (metodo === 'POST') cuerpoVisto = cuerpo;
  if (u.pathname === '/api/conversaciones') { const d = Number(u.searchParams.get('dias') || 30); return [7, 30, 90].includes(d) ? conversacionesReales(d, reloj, YO[rol], envC) : { __status: 400 }; }
  if (u.pathname === '/api/conversacion') return detalleConv(envC, u.searchParams.get('id') || '');
  if (metodo !== 'POST') return null;
  if (u.pathname === '/api/conversacion/estado') { if (cuerpo.estado && cuerpo.estado !== 'pendiente' && !notaValida(cuerpo.nota)) return { __status: 400 };
    return (await marcarEstado(envC, String(cuerpo.id), { estado: String(cuerpo.estado ?? ''), nota: String(cuerpo.nota || ''), quien: 'Prueba Uno' }, reloj)) ? { ok: true } : { __status: 400 }; }
  if (u.pathname === '/api/conversacion/asignado') return (await asignar(envC, String(cuerpo.id), String(cuerpo.asignado ?? ''), { por: 'Prueba Uno', ahora: reloj })) ? { ok: true } : { __status: 400 };
  if (u.pathname === '/api/conversacion/valor') return (await fijarValor(envC, String(cuerpo.id), cuerpo.valor, 'Prueba Uno')) ? { ok: true } : { __status: 400 };
  // a draft: a person's text is kept as is; asked of Claude, a set text stands in for what Claude and Tito write
  // sending: what Pulso's own sender does once Gmail accepts it (no mail leaves the test)
  if (u.pathname === '/api/conversacion/enviar') { enviados.push(cuerpo);
    await marcarEstado(envC, String(cuerpo.id), { estado: 'contactado', nota: 'Le contestamos por correo desde Pulso.', quien: 'Prueba Uno' }, reloj); return { ok: true, para: 'x' }; }
  if (u.pathname === '/api/conversacion/borrador') { if (typeof cuerpo.texto === 'string') return (await guardarBorrador(envC, String(cuerpo.id), cuerpo.texto, reloj)) ? { ok: true } : { __status: 404 };
    const t = 'Hola: sí, además del menú degustación tenemos carta. Reserva aquí: https://www.opentable.com.mx/r/bodega-dos-buhos\n\nSaludos,\nEquipo Dos Búhos'; await guardarBorrador(envC, String(cuerpo.id), t, reloj); return { ok: true, borrador: t }; }
  return null; };
// /api/programas and its changes: the Worker's own functions over a database of the test's own (the three seeded programs)
// Claude, as the flow needs it: three experiences through the tool Proponer asks for, and text for the rest
const claudeFalso = async (u, o) => { const b = JSON.parse(o.body);
  if (b.tools) return new Response(JSON.stringify({ content: [{ type: 'tool_use', name: 'proponer_experiencias', input: { ideas: ['Vendimia de invierno', 'Miércoles de mezquite', 'Huerta a la mesa'].map((titulo, i) => ({ titulo, gancho: 'Una tarde distinta en la finca.', experiencia: 'Qué pasa, en dos frases.', formato: 'Sábados a las 13:00, 16 lugares.', objetivos: ['temporada-baja'], dia_semana: [6, 3, 4][i], cupo: 16, sesiones: 4, llenado: 0.7, precio: 1200, presupuesto: 5000, producto: 'prueba', medir: 'Lugares vendidos.' })) } }] }));
  return new Response(JSON.stringify({ content: [{ type: 'text', text: 'Texto de prueba.' }] })); };
// what is on the books ahead: 12 people for the rest of December, 10 for January, nothing after (the agenda in the band)
let envP = null; const apiProg = async (u, { metodo, cuerpo } = {}) => { if (!envP) { const G = growth();
    for (const [f, n, p] of [['2026-12-20', 3, 4], ['2027-01-09', 2, 5]]) for (let i = 0; i < n; i++) reserva(G.db, { fecha: f, personas: p, estado: 'confirmed' });
    envP = { DB: propia().d1, GROWTH: G.d1, ANTHROPIC_API_KEY: 'k' }; }
  const r = await apiProgramas(envP, { metodo: metodo || 'GET', ruta: u.pathname.replace(/^\/api/, ''), url: u, cuerpo: cuerpo || {}, yo: YO[rol], hoy: diaDe(reloj), ahora: reloj, fetcher: claudeFalso });
  if (!r) return null; return r.status ? { __status: r.status } : { ...r.cuerpo, ...(u.pathname === '/api/programas' ? { yo: YO[rol] } : {}) }; };
const api = (u, pedido = {}) => { if (/^\/api\/resenas?(\/|$)/.test(u.pathname)) return falla === 'red' ? null : apiResenas(u, pedido);
  if (/^\/api\/conversacion(es)?(\/|$)/.test(u.pathname)) return falla === 'red' ? null : apiConv(u, pedido);
  if (/^\/api\/programas?(\/|$)/.test(u.pathname)) return apiProg(u, pedido);
  // /api/recorridos: December 2026 as the Worker answered it on the 20th (tours, tastings and other experiences by day)
  if (u.pathname === '/api/recorridos') return { ...JSON.parse(readFileSync(new URL('./rec-real.json', import.meta.url), 'utf8')), yo: YO[rol] };
  if (!['/api/semana', '/api/mes', '/api/ventas'].includes(u.pathname)) return null;
  if (falla === 'sesion') return { __html: '<!doctype html><title>Entrar</title><p>Entrar con Google</p>' }; if (falla === 'red') return null;
  if (u.pathname === '/api/mes') return apiMes(u); if (u.pathname === '/api/ventas') return apiVentas(u);
  const hoy = diaDe(reloj), d = u.searchParams.get('d') || hoy, s = semanas.find((x) => x.dias.some((y) => y.fecha === d)); if (!s) return rellena ? { ...semanaVacia(d, hoy), yo: YO[rol] } : null;
  return { ...enElMomento(s, hoy, reloj), yo: YO[rol] }; };
const { base, cerrar } = await servir({ publico: true, api }), nav = await pw.chromium.launch();
const fallas = [], visto = []; let paso = 0;
const ok = (cond, que) => { visto.push(que); if (!cond) fallas.push(que); };

async function abrir({ cuando, ancho, como = 'duena', ruta = '', sw = false, lista = null }) {
  reloj = cuando; rol = como; falla = ''; rellena = false;
  const ctx = await nav.newContext({ viewport: { width: ancho, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' }), p = await ctx.newPage(), errores = [];
  if (lista) await ctx.addInitScript((l) => { window.PULSO_LISTA = l; }, lista);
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

// ---- MOV. Every phone screen fits a phone (Eric, 20 Dec 2026: "audit the mobile screens"). At 360 and 390 wide, each
// screen and each sheet: nothing wider than the screen outside a box that scrolls sideways on purpose, no button or
// label whose text spills out of it, taps of at least 40 px, no text under 10.5 px. SOLO=MOV runs only this; VER=1 keeps
// each screen in ../app/movil-*.png (not in git), as the team sees it (Eric, 20 Dec 2026: real names in them).
const PANTALLAS_TEL = [
  ['reservas, en servicio', momento('2026-11-28', '14:30'), '#/reservas'],
  ['reservas, una reservación', momento('2026-11-28', '14:30'), '#/reservas', '[role="list"] [data-id]'],
  ['reservas, resumen de servicio', momento('2026-11-28', '14:30'), '#/reservas/2026-11-28/resumen'],
  ['reservas, día cerrado', momento('2026-12-15', '17:50'), '#/reservas'],
  ['reservas, semana', momento('2026-12-10', '14:30'), '#/reservas/semana'],
  ['reservas, meses', momento('2026-12-19', '13:40'), '#/reservas/meses'],
  ['ventas, día', momento('2026-12-11', '15:10'), '#/ventas'],
  ['ventas, semana', momento('2026-12-11', '15:10'), '#/ventas/semana'],
  ['ventas, productos', momento('2026-12-11', '15:10'), '#/ventas/productos/semana/2026-12-07'],
  ['ventas, horas', momento('2026-12-11', '15:10'), '#/ventas/horas/semana/2026-12-07'],
  ['ventas, huéspedes', momento('2026-12-11', '15:10'), '#/ventas/huespedes/semana/2026-12-07'],
  ['reseñas', momento('2026-12-16', '08:30'), '#/resenas'],
  ['reseñas, una reseña', momento('2026-12-16', '08:30'), '#/resenas', '[data-id]'],
  ['reseñas, qué dicen', momento('2026-12-16', '08:30'), '#/resenas/dicen'],
  ['mensajes, bandeja', momento('2026-12-16', '08:30'), '#/mensajes'],
  ['mensajes, una conversación', momento('2026-12-16', '08:30'), '#/mensajes', '[role="list"] [data-id]'],
  ['mensajes, equipos', momento('2026-12-16', '08:30'), '#/mensajes/equipos'],
  ['mensajes, tito', momento('2026-12-16', '08:30'), '#/mensajes/tito'],
  ['programas, el mes', momento('2026-12-17', '11:00'), '#/programas'],
  ['programas, un día', momento('2026-12-17', '11:00'), '#/programas', '[data-cal-dia="2026-12-23"]'],
  ['ventas, recorridos', momento('2026-12-20', '12:00'), '#/ventas/recorridos'],
  ['ventas, el mes', momento('2026-12-11', '15:10'), '#/ventas/mes'],
  ['ventas, el año', momento('2026-12-20', '16:30'), '#/ventas/anio'],
];
/** What does not fit, measured in the page: each finding once per kind and element. */
const medirTel = (p) => p.evaluate(() => {
  const W = document.documentElement.clientWidth, out = new Set(), nombre = (e) => `${e.localName}${[...e.classList].filter((c) => /-/.test(c)).slice(-1).map((c) => `.${c.replace(/^q\d+-/, '')}`).join('')}${e.getAttribute('aria-label') ? `[${e.getAttribute('aria-label').slice(0, 24)}]` : ''}`;
  const visible = (e) => { const r = e.getBoundingClientRect(), st = getComputedStyle(e); return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && st.display !== 'none' && !e.closest('[aria-hidden="true"], [hidden]'); };
  const enDesliz = (e) => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) { const o = getComputedStyle(x).overflowX; if (o === 'auto' || o === 'scroll') return true; if (o === 'hidden' || o === 'clip') return 'oculto'; } return false; };
  if (document.documentElement.scrollWidth > W + 1) out.add(`la página mide ${document.documentElement.scrollWidth} de ancho`);
  for (const e of document.querySelectorAll('#app *')) {
    if (!visible(e) || e.closest('svg') && e.localName !== 'svg') continue;
    const r = e.getBoundingClientRect(), d = enDesliz(e);
    if (r.right > W + 1 && !d) out.add(`se sale por la derecha: ${nombre(e)} (${Math.round(r.right)})`);
    if (r.left < -1 && !d) out.add(`se sale por la izquierda: ${nombre(e)}`);
    const st = getComputedStyle(e), conTexto = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (conTexto && parseFloat(st.fontSize) < 10.5) out.add(`letra de ${st.fontSize}: ${nombre(e)}`);
    if (['button', 'a', 'select', 'input'].includes(e.localName) || e.getAttribute('role') === 'button') {
      // a link inside a sentence is as tall as its line; anything else is something to tap
      if (!(e.localName === 'a' && e.parentElement && /^(p|li|span|small|label)$/.test(e.parentElement.localName) && st.display === 'inline') && (r.height < 39.5 || r.width < 39.5)) out.add(`se toca con poco: ${nombre(e)} ${Math.round(r.width)}×${Math.round(r.height)}`);
      if (e.scrollWidth > e.clientWidth + 2 && st.overflowX !== 'auto') out.add(`el texto no cabe en: ${nombre(e)} (${e.scrollWidth} en ${e.clientWidth})`);
      if (e.localName === 'button' && e.scrollHeight > e.clientHeight + 2) out.add(`el texto se sale hacia abajo de: ${nombre(e)}`);
    }
  }
  return [...out];
});
// CRMFOTO=1: today's CRM (a person's follow-up list) on a phone and a computer, the "before" of the redesign
if (process.env.CRMFOTO) {
  const LISTA = { titulo: 'Luis Quezada', equipo: '', persona: 'luis', gente: ['Luis Quezada'], vence: '2027-02-14' };
  for (const [ancho, n] of [[390, 'tel'], [1366, 'pc']]) {
    envC = envConv(momento('2026-12-16', '13:00')); const v = await abrir({ cuando: momento('2026-12-16', '13:00'), ancho, ruta: '#/reservas', lista: LISTA });
    await v.p.waitForFunction(() => document.documentElement.dataset.listo !== undefined && !document.body.classList.contains('v-espera'), null, { timeout: 15000 }).catch(() => {});
    await v.p.evaluate(() => { const b = [...document.querySelectorAll('#quien-lista button')].find((x) => x.textContent.trim() === 'Luis Quezada'); if (b) b.click(); });
    await v.p.waitForTimeout(400); await v.p.screenshot({ path: `${DISENO}app/crm-antes-${n}-lista.png`, fullPage: true });
    const fila = await v.p.evaluate(() => (document.querySelector('#app [role="list"] [data-id]') || {}).dataset?.id || '');
    if (fila) { await v.p.evaluate((id) => { location.hash = '#/mensajes/c/' + encodeURIComponent(id); }, fila); await v.p.waitForTimeout(1500);
      await v.p.screenshot({ path: `${DISENO}app/crm-antes-${n}-ficha.png`, fullPage: n === 'tel' }); }
    await v.cerrar();
  }
  await nav.close(); cerrar(); process.exit(0);
}
const hallazgosTel = [];
// Equipos bridges to each person's and each team's CRM (their follow-up list): the button at the top and a link per person
{ envC = envConv(momento('2026-12-16', '08:30')); const v = await abrir({ cuando: momento('2026-12-16', '08:30'), ancho: 1440, ruta: '#/mensajes/equipos' }); rellena = true;
  await v.p.waitForFunction(() => document.documentElement.dataset.listo !== undefined && !document.body.classList.contains('v-espera'), null, { timeout: 15000 }).catch(() => {});
  const crm = await v.p.evaluate(() => { const s = document.querySelector('#app select[aria-label="Abrir el CRM de"]'); const ops = s ? [...s.options].map((o) => o.textContent) : [];
    return { ops, fila: [...document.querySelectorAll('#app table a')].filter((a) => a.textContent === 'Abrir su CRM').length }; });
  ok(crm.ops.includes('Luis Quezada') && crm.ops.includes('Eventos') && crm.fila >= 3, `CRM1 Equipos abre el CRM de cada quien: ${crm.ops.length} opciones, ${crm.fila} filas con su liga ${v.errores.join(' | ')}`);
  await v.p.evaluate(() => { const s = document.querySelector('#app select[aria-label="Abrir el CRM de"]'); if (!s) return; s.value = s.options[2].value; s.dispatchEvent(new Event('change')); });
  const abierta = await v.p.evaluate(() => window.__abiertas.slice(-1)[0] || '');
  ok(/^https:\/\/reservaciones\.example\/s\//.test(abierta) && !v.errores.length, `CRM2 elegir a alguien abre su lista: ${abierta} ${v.errores.join(' | ')}`); await v.cerrar(); }
for (const ancho of [360, 390]) for (const [que, cuando, ruta, fila] of PANTALLAS_TEL) {
  if (/reseñas/.test(que)) envR = envReal(); if (/mensajes/.test(que)) envC = envConv(cuando);
  const v = await abrir({ cuando, ancho, ruta }); rellena = true;
  await v.p.waitForFunction(() => document.documentElement.dataset.listo !== undefined && !document.body.classList.contains('v-espera'), null, { timeout: 15000 }).catch(() => v.errores.push(`no se pintó ${ruta}`));
  if (fila) { const h0 = await v.p.evaluate(() => location.hash); await v.p.evaluate((f) => { const e = document.querySelector(`#app ${f}`); if (e) (e.querySelector('a') || e).click(); }, fila);
    await v.p.waitForFunction((h) => location.hash !== h && document.documentElement.dataset.listo === location.hash.replace(/^#\/reservas$/, ''), h0, { timeout: 8000 }).catch(() => {}); await v.p.waitForTimeout(300); }
  await v.p.waitForTimeout(250);
  const m = await medirTel(v.p);
  for (const x of m) hallazgosTel.push(`${ancho} ${que}: ${x}`);
  ok(!m.length && !v.errores.length, `MOV ${ancho} ${que}: ${m.length ? m.slice(0, 6).join(' | ') : 'cabe'}${v.errores.length ? ` errores: ${v.errores.join(' | ')}` : ''}`);
  if (process.env.VER) { await v.p.screenshot({ path: `${DISENO}app/movil-${ancho}-${que.replace(/[^a-z0-9ñáéíóú]+/gi, '-')}.png`, fullPage: true }); }
  await v.cerrar();
}
// MOV-H. The phone's booking sheet closes without its X (Eric, 2 Jan 2027: on Melanie's phone the page sat zoomed past the
// right edge, the X out of sight, and pulling the handle did nothing): a pull down from its top closes it, a short pull
// springs back, a tap on the dimmed page above it closes it; the page is never wider than the phone.
{ const v = await abrir({ cuando: momento('2026-11-28', '14:30'), ancho: 360, ruta: '#/reservas' }); rellena = true;
  const listo = () => v.p.waitForFunction(() => document.documentElement.dataset.listo === location.hash && !document.body.classList.contains('v-espera'), null, { timeout: 10000 }).catch(() => v.errores.push('no se pintó'));
  const abreFicha = async () => { await v.p.evaluate(() => { const e = document.querySelector('#app [role="list"] [data-id]'); if (e) (e.querySelector('a') || e).click(); });
    await v.p.waitForFunction(() => /\/r\//.test(location.hash), null, { timeout: 8000 }).catch(() => {}); await listo(); await v.p.waitForTimeout(200); };
  const tira = async (dy) => { const b = await v.p.evaluate(() => { const x = document.querySelector('#app section[role="dialog"] button[aria-label="Cerrar"]'); const r = x.getBoundingClientRect(); return { x: 40, y: r.top + r.height / 2 }; });
    await v.p.mouse.move(b.x, b.y); await v.p.mouse.down(); for (let i = 1; i <= 6; i++) await v.p.mouse.move(b.x, b.y + dy * i / 6); await v.p.mouse.up(); await v.p.waitForTimeout(450); };
  const hash = () => v.p.evaluate(() => location.hash);
  await listo(); await abreFicha(); const en = await hash(), ancho = await v.p.evaluate(() => document.documentElement.scrollWidth);
  await tira(25); const corto = await hash();
  await tira(150); await listo(); const largo = await hash();
  await abreFicha(); await v.p.evaluate(() => { const f = document.querySelector('#app section[role="dialog"]').previousElementSibling; f.click(); }); await v.p.waitForTimeout(300); await listo(); const fondo = await hash();
  ok(/\/r\//.test(en) && ancho <= 360 && corto === en && !/\/r\//.test(largo) && !/\/r\//.test(fondo) && !v.errores.length,
    `MOV-H la ficha del teléfono se cierra sin la X: abierta ${en}, ancho ${ancho}, jalón corto ${corto === en ? 'se queda' : 'cerró'}, jalón largo ${/\/r\//.test(largo) ? 'no cerró' : 'cerró'}, toque arriba ${/\/r\//.test(fondo) ? 'no cerró' : 'cerró'} ${v.errores.join(' | ')}`);
  await v.cerrar(); }
if (process.env.SOLO === 'MOV') { await nav.close(); cerrar(); console.log(`pantallas del teléfono: ${visto.length - fallas.length} de ${visto.length} bien`); for (const f of fallas) console.log(`  NO ${f}`); process.exit(fallas.length ? 1 : 0); }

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
  await tocar(v.p, 'nav[aria-label="Secciones"] a', 'Ventas'); await v.espera('#/ventas/dia/2026-12-13'); s = await v.lee(); ok(s.clase === 's-ventas v-ventas' && /Domingo 13 de diciembre/.test(s.h1), `A7 Ventas abre la página nueva en el último día con ventas (martes cerrado: el domingo): ${s.clase} | ${s.h1}`);
  await tocar(v.p, 'nav[aria-label="Secciones"] a', 'Reservas'); await v.espera('#/reservas'); await v.p.evaluate(() => { location.hash = ''; }); await v.espera('');
  await tocar(v.p, 'nav[aria-label="Secciones"] a', 'Mensajes'); await v.espera('#/mensajes'); s = await v.lee(); ok(s.clase === 's-mensajes v-mensajes', `A8 Mensajes abre la página nueva: ${s.clase}`);
  await v.p.evaluate(() => { location.hash = ''; }); await v.espera('');
  await tocar(v.p, 'nav[aria-label="Secciones"] a', 'Reseñas'); await v.espera('#/resenas'); s = await v.lee(); ok(s.clase === 's-resenas v-resenas', `A9 Reseñas abre la página nueva: ${s.clase}`);
  await v.p.evaluate(() => { location.hash = ''; }); await v.espera('');
  const h0 = await v.p.evaluate(() => location.pathname + location.hash); await tocar(v.p, 'a[href="#porresolver"]'); await new Promise((r) => setTimeout(r, 700));
  let x = { u: await v.p.evaluate(() => location.pathname + location.hash) }; ok(x.u === h0 && !/antes/.test(x.u), `A11 Por resolver baja a su grupo en la misma página: ${x.u}`);
  s = await v.lee(); ok(s.clase === 's-reservas v-Dia-cerrado' && s.hash === '', `A12 de vuelta, la página nueva: ${s.clase}`);
  await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Día'); await v.espera('#/reservas'); s = await v.lee(); ok(s.clase === 's-reservas v-Dia-cerrado', `A13 Día: ${s.clase}`);
  // the date button asks the device for a date and goes there
  // the date button opens the house's calendar under it (17 Dec 2026: no longer the browser's, in the corner), with the people booked each day
  await tocar(v.p, 'button[aria-label="Elegir otra fecha"]'); await v.p.waitForSelector('#cal-p button[data-f]', { timeout: 4000 }).catch(() => {}); await new Promise((r) => setTimeout(r, 600));
  const cal = await v.p.evaluate(() => { const c = document.querySelector('#cal-p > div:last-child'), b = document.querySelector('#app button[aria-label="Elegir otra fecha"]'); if (!c || !b) return null; const r = c.getBoundingClientRect(), q = b.getBoundingClientRect();
    return { bajo: Math.round(r.top - q.bottom), izq: Math.round(r.left), dias: document.querySelectorAll('#cal-p button[data-f]').length, conGente: [...document.querySelectorAll('#cal-p button[data-f]')].filter((x) => x.children.length > 1 && /\d/.test(x.children[1].textContent)).length, nativo: !!document.querySelector('body > input[type="date"]') }; });
  await v.foto('calendario-pc');
  ok(cal && cal.bajo >= 0 && cal.bajo < 24 && cal.izq > 100 && cal.dias === 31 && cal.conGente > 0 && !cal.nativo, `A14 Elegir otra fecha abre el calendario de la casa bajo el botón, con la gente de cada día: ${JSON.stringify(cal)}`);
  await v.p.evaluate(() => document.querySelector('#cal-p button[data-f="2026-12-12"]')?.click());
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
  ok(/No se pudieron cargar las reservaciones/.test(s.texto) && /Reintentar/.test(s.texto) && !/versión anterior/.test(s.texto), `C8 si la semana no carga, lo dice y ofrece reintentar (la versión anterior ya no existe): ${s.texto.slice(0, 60)}`);
  ok(!v.errores.filter((e) => !/Failed to load resource/.test(e)).length, `C9 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }

// The phone's section bar (the nav with icons): pinned to the bottom of the screen, 65 px tall, and at the end of the page
// nothing of the page is left under it. null when the page has none (the computer's has no icons).
const barra = (v) => v.p.evaluate(() => { const n = [...document.querySelectorAll('#app nav[aria-label="Secciones"]')].find((x) => x.querySelector('svg')); if (!n) return null;
  const y = scrollY, r0 = n.getBoundingClientRect(), pos = getComputedStyle(n).position; scrollTo(0, document.documentElement.scrollHeight); const r = n.getBoundingClientRect();
  let bajo = 0; for (const e of document.querySelectorAll('#app *')) { if (e.contains(n) || n.contains(e)) continue; const b = e.getBoundingClientRect(); if (b.height && b.bottom > bajo) bajo = b.bottom; }
  scrollTo(0, y); return `${pos}, ${Math.round(innerHeight - r0.bottom)} del borde, ${Math.round(r.height)} px, tapa ${Math.max(0, Math.round(bajo - r.top))}`; });
const BARRA = 'fixed, 0 del borde, 65 px, tapa 0';

// ---- D. The same Saturday on a phone. ----
{ const v = await abrir({ cuando: momento('2026-11-28', '14:30'), ancho: 390 }); await v.espera(''); let s = await v.lee(); await v.foto('servicio-tel');
  ok(s.clase === 's-reservas v-tel-reservas' && s.ancho <= 390, `D1 el teléfono: ${s.clase}, ancho ${s.ancho}`);
  ok((await barra(v)) === BARRA, `D1b la barra de secciones se queda abajo en la pantalla y no tapa el final: ${await barra(v)}`);
  await v.p.evaluate(() => scrollTo(0, 900)); const carta = await v.p.evaluate(() => { const a = [...document.querySelectorAll('#app a[href="#ficha"][data-id]')][3]; if (!a) return null; const o = { id: a.dataset.id, n: a.getAttribute('aria-label').split(', ')[1] }; a.click(); return o; });
  ok(!!carta, 'D2 las tarjetas llevan su número'); await v.espera(`#/reservas/2026-11-28/r/${carta.id}`); s = await v.lee(); await v.foto('ficha-tel');
  ok(s.clase === 's-reservas v-tel-ficha' && s.texto.includes(carta.n) && s.y === 0, `D3 tocar una tarjeta abre su ficha, desde arriba: ${s.clase} y=${s.y}`);
  await tocar(v.p, 'button[aria-label="Cerrar"]'); await v.espera('#/reservas/2026-11-28'); s = await v.lee(); ok(s.clase === 's-reservas v-tel-reservas' && Math.abs(s.y - 900) < 5, `D4 al cerrar vuelve a la lista donde estaba: y=${s.y}`);
  await v.p.evaluate(() => scrollTo(0, 0)); ok(await tocar(v.p, 'a[href="#resumen"]'), 'D5 hay liga al resumen de servicio'); await v.espera('#/reservas/2026-11-28/resumen'); s = await v.lee(); await v.foto('resumen-tel'); ok(s.clase === 's-reservas v-tel-resumen', `D6 el resumen: ${s.clase}`);
  // Mandar al equipo shares the summary as text (the phone's share sheet); Imprimir prints a page with only the summary
  await v.p.evaluate(() => { window.__compartido = null; window.__impreso = null; navigator.share = async (d) => { window.__compartido = d.text; };
    window.print = () => { window.__impreso = { clase: document.body.className, texto: (document.getElementById('impresion') || {}).innerText || '' }; }; });
  await tocar(v.p, 'button', 'Mandar al equipo'); await v.p.waitForFunction(() => window.__compartido !== null, null, { timeout: 3000 }).catch(() => {});
  const comp = await v.p.evaluate(() => window.__compartido || `[aviso: ${(document.getElementById('aviso-r') || {}).textContent || '-'}; botones: ${[...document.querySelectorAll('#app button')].map((b) => b.textContent.trim()).join('|')}]`);
  ok(/^\*Resumen de servicio, /.test(comp) && /personas esperadas\.\*/.test(comp) && /\*Cuándo llegan los que reservaron\*/.test(comp) && !/undefined|NaN|\[object/.test(comp), `D6a Mandar al equipo comparte el resumen: ${comp.slice(0, 90).replace(/\n/g, ' / ')}`);
  await tocar(v.p, 'button', 'Imprimir'); const imp = await v.p.evaluate(() => window.__impreso);
  ok(imp && /imprimiendo/.test(imp.clase) && /Resumen de servicio/.test(imp.texto) && /personas esperadas/.test(imp.texto), `D6b Imprimir imprime solo el resumen: ${imp ? imp.texto.slice(0, 60) : 'no imprimió'}`);
  ok(await v.p.evaluate(() => { window.__impreso = null; document.querySelector('#app button[aria-label="Imprimir"]').click(); return !!window.__impreso; }), 'D6c el ícono de imprimir de arriba también');
  await v.p.evaluate(() => dispatchEvent(new Event('afterprint')));
  await tocar(v.p, 'button[aria-label="Volver a hoy"]'); await v.espera('#/reservas/2026-11-28'); s = await v.lee(); ok(s.clase === 's-reservas v-tel-reservas', `D7 vuelve del resumen: ${s.clase}`);
  await tocar(v.p, 'button', 'Meses'); await v.espera('#/reservas/meses'); s = await v.lee(); await v.foto('meses-tel');
  ok(s.clase === 's-reservas v-tel-meses-2' && s.ancho <= 390 && /Noviembre de 2026/.test(s.h1) && /personas atendidas hasta ayer/.test(s.texto) && !/undefined|NaN|null/.test(s.texto), `D8 Meses en el teléfono abre el mes en curso: ${s.clase} | ${s.h1} | ancho ${s.ancho}`);
  await tocar(v.p, 'button', 'Día'); await v.espera('#/reservas'); s = await v.lee(); ok(s.clase === 's-reservas v-tel-reservas', `D8b y Día vuelve al día: ${s.clase}`);
  await tocar(v.p, 'nav[aria-label="Secciones"] a', 'Mensajes'); await v.espera('#/mensajes'); s = await v.lee(); ok(s.clase === 's-mensajes v-tel-mensajes' && s.ancho <= 390, `D9 Mensajes en el teléfono abre la página nueva: ${s.clase}`);
  await tocar(v.p, 'nav[aria-label="Secciones"] a', 'Reservas'); await v.espera('#/reservas'); s = await v.lee(); ok(s.clase === 's-reservas v-tel-reservas', `D10 Reservas: ${s.clase}`);
  ok(!v.errores.length, `D11 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }

// ---- E. Tuesday on a phone, and an address of the app before the redesign. ----
{ const v = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 390 }); await v.espera(''); let s = await v.lee(); await v.foto('cerrado-tel');
  ok(s.clase === 's-reservas v-Dia-tel-cerrado' && /Hoy no hay servicio/.test(s.texto) && s.ancho <= 390, `E1 día cerrado en el teléfono: ${s.clase} ancho ${s.ancho}`);
  ok(!v.errores.length, `E2 sin errores: ${v.errores.join(' | ')}`); await v.cerrar();
  const w = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 1440, ruta: '#c/30/equipos' }); await w.espera('#/mensajes/equipos'); const u = await w.p.evaluate(() => location.hash), t = await w.p.evaluate(() => document.body.innerText);
  ok(u === '#/mensajes/equipos' && /Por equipo/.test(t) && !/\/antes/.test(w.p.url()), `E3 una liga vieja (#c/...) abre la misma página en la app nueva: ${u} | ${t.replace(/\s+/g, ' ').slice(0, 160)}`);
  // the app before the redesign is retired (17 Dec 2026): its address lands on the new page, on the same day
  await w.p.goto(`${base}antes#r/2026-12-15`); await w.p.waitForFunction(() => location.hash === '#/reservas/2026-12-15' && document.documentElement.dataset.listo === '#/reservas/2026-12-15', null, { timeout: 8000 }).catch(() => {});
  const vuelta = await w.p.evaluate(() => location.pathname + location.hash); ok(vuelta === '/#/reservas/2026-12-15', `E4 una dirección de la versión anterior lleva a la página nueva, al mismo día: ${vuelta}`); await w.cerrar();
  const z = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 1440, ruta: '#/ventas/pagos' }); await z.espera('#/ventas/dia/2026-12-13'); const zs = await z.lee(); ok(zs.clase === 's-ventas v-ventas', `E5 una dirección de Ventas que la página no tiene abre Ventas: ${zs.hash} | ${zs.clase}`); await z.cerrar();
  const y = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 1440, ruta: '#/crm' }); await y.espera('#/mensajes/equipos'); ok((await y.p.evaluate(() => location.hash)) === '#/mensajes/equipos' && !/\/antes/.test(y.p.url()), `E6 el CRM abre Equipos en la app nueva: ${y.p.url().replace(base, '/')}`); await y.cerrar(); }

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
  ok(s.clase === 's-reservas v-reservas-semana' && /^9 al 20 dic$/.test(s.h1.trim()) && /personas esta semana/.test(s.texto) && /esperadas la semana que viene/.test(s.texto) && s.ancho <= 1440, `G1 Semana abre las dos semanas: ${s.clase} | ${s.h1} | ancho ${s.ancho}`);
  ok(filas.length === 10 && filas[0] === '2026-12-09' && filas[9] === '2026-12-20' && /Jueves 10\s*hoy/.test(s.texto), `G2 un renglón por día con servicio, y el de hoy marcado: ${filas.length} (${filas[0]} a ${filas[9]})`);
  ok(/Esta semana, del 9 al 13 de diciembre/.test(s.texto) && /La semana que viene, del 16 al 20 de diciembre/.test(s.texto) && /Por resolver en otros días/.test(s.texto) && !/undefined|NaN|null/.test(s.texto), `G3 los dos encabezados y el panel: ${(/Por resolver en otros días\s*\d*/.exec(s.texto) || [''])[0]}`);
  // what waits on other days: every button writes to a guest or opens that day here, with the booking
  const bot = await v.p.evaluate(() => { const out = []; for (const b of document.querySelectorAll('#app aside button[data-fecha]')) { const n = window.__abiertas.length; b.click(); out.push([b.textContent.trim().replace(/\d+/g, '#'), b.dataset.id ? 'r' : 'd', (window.__abiertas[n] || location.hash).replace(/\d{9,}/g, 'N').slice(0, 110)]); } return out; });
  ok(bot.every(([t, k, u]) => (k === 'd' ? /^#\/reservas\/2026-12-\d\d$/.test(u) : t === 'Confirmar' ? /^https:\/\/wa\.me\/N\?text=(Hola|Hi)/.test(u) || /guestcenter/.test(u) : /^#\/reservas\/2026-12-\d\d\/r\/N$/.test(u))), `G4 los botones del panel (${bot.length}): ${bot.map((x) => `${x[0]}>${x[2].slice(0, 28)}`).join(' | ').slice(0, 200)}`);
  // a booking's button now opens its day here: back to the two weeks before the next steps
  await v.p.evaluate(() => { location.hash = '#/reservas/semana'; }); await v.espera('#/reservas/semana');
  if (bot.some(([, k]) => k === 'd')) { await v.espera(await v.p.evaluate(() => location.hash)); s = await v.lee(); ok(/v-Dia-pasado/.test(s.clase), `G4b "Ver las que siguen abiertas" lleva a ese día ya servido: ${s.clase}`); await v.p.evaluate(() => { location.hash = '#/reservas/semana'; }); await v.espera('#/reservas/semana'); }
  // a day's row opens that day
  await v.p.evaluate(() => document.querySelector('#app a[data-fecha="2026-12-12"]').click()); await v.espera('#/reservas/2026-12-12'); s = await v.lee(); ok(s.clase === 's-reservas v-Dia-adelante' && /Sábado 12 de diciembre/.test(s.h1), `G5 un renglón abre su día: ${s.clase} | ${s.h1}`);
  await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Semana'); await v.espera('#/reservas/semana/2026-12-12'); s = await v.lee(); ok(s.clase === 's-reservas v-reservas-semana' && /^9 al 20 dic/.test(s.h1.trim()), `G6 y Semana, desde ese día, vuelve a su semana: ${s.h1}`);
  // the arrows move two weeks; the weeks there have nothing booked and nothing counted
  await tocar(v.p, 'button[aria-label="Dos semanas antes"]'); await v.espera('#/reservas/semana/2026-11-23'); s = await v.lee(); await v.foto('semana-antes-pc');
  ok(s.clase === 's-reservas v-reservas-semana' && /^25 nov al 6 dic$/.test(s.h1.trim()) && /personas atendidas/.test(s.texto) && /Semana del 25 al 29 de noviembre/.test(s.texto) && /Parrot no tiene el conteo/.test(s.texto) && !/undefined|NaN|null|Infinity/.test(s.texto), `G7 dos semanas antes: ${s.h1} | ${(/Semana del[^.]{0,40}/.exec(s.texto) || [''])[0]}`);
  await tocar(v.p, 'button', 'Esta semana'); await v.espera('#/reservas/semana'); s = await v.lee(); ok(/^9 al 20 dic/.test(s.h1.trim()), `G8 "Esta semana" vuelve: ${s.h1}`);
  await tocar(v.p, 'button[aria-label="Dos semanas después"]'); await v.espera('#/reservas/semana/2026-12-21'); s = await v.lee(); await v.foto('semana-despues-pc');
  ok(/^23 dic al 3 ene$/.test(s.h1.trim()) && /personas esperadas/.test(s.texto) && /Nochebuena/.test(s.texto) && /Año Nuevo/.test(s.texto) && /Por resolver en otros días/.test(s.texto) && !/undefined|NaN|null|Infinity/.test(s.texto), `G9 dos semanas después, con sus fechas señaladas: ${s.h1}`);
  await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Día'); await v.espera('#/reservas'); s = await v.lee(); ok(s.clase === 's-reservas v-reservas', `G10 Día vuelve a hoy: ${s.clase}`);
  ok(!v.errores.length, `G11 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }
// the same week on a phone, and as a host
{ const v = await abrir({ cuando: momento('2026-12-10', '14:30'), ancho: 390, como: 'anfitrion', ruta: '#/reservas/semana' }); rellena = true; await v.espera('#/reservas/semana'); let s = await v.lee(); await v.foto('semana-tel');
  ok(s.clase === 's-reservas v-tel-semana' && s.ancho <= 390 && /9 al 20 dic/.test(s.h1) && !s.ventas && !/\$\s?\d/.test(s.texto), `G12 la semana en el teléfono, para un anfitrión: ${s.clase} ancho ${s.ancho} ventas ${s.ventas}`);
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
  ok(s.clase === 's-reservas v-reservas-semana' && /23 dic al 3 ene/.test(s.h1), `H4 tocar una semana la abre: ${s.clase} | ${s.h1}`);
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
{ const v = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 1440, ruta: '#/ventas' }); rellena = true; await v.espera('#/ventas/dia/2026-12-13'); let s = await v.lee(); await v.foto('ventas-dia-pc');
  const SIN_SENTIDO = /undefined|NaN|\bnull\b|Infinity/;
  // the day (Eric, 16 Dec 2026: Ventas opens on the day): on a closed Tuesday, the Sunday before
  ok(s.clase === 's-ventas v-ventas' && /Domingo 13 de diciembre/.test(s.h1) && /venta neta del día/.test(s.texto) && /contra el mismo día de la semana anterior/.test(s.texto) && /Cuándo se vende/.test(s.texto) && /Por qué cambió/.test(s.texto) && !/Comensales\s+Cuentas/.test(s.texto) && !/semana anterior,|de la semana\b/.test(s.texto.replace(/mismo día de la semana anterior/g, '')) && !SIN_SENTIDO.test(s.texto) && s.ancho <= 1440,
    `I0 Ventas abre en el último día con ventas, dicho como día: ${s.hash} | ${s.h1}`);
  await tocar(v.p, 'button[aria-label="Día anterior"]'); await v.espera('#/ventas/dia/2026-12-12'); s = await v.lee(); ok(/Sábado 12 de diciembre/.test(s.h1), `I0b la flecha va al día anterior: ${s.h1}`);
  await tocar(v.p, 'button[aria-label="Día siguiente"]'); await v.espera('#/ventas/dia/2026-12-13');
  const sinSig = await v.p.evaluate(() => document.querySelector('#app button[aria-label="Día siguiente"]').disabled); ok(sinSig, 'I0c el martes cerrado, después del domingo no hay día siguiente abierto todavía');
  await v.p.evaluate(() => { location.hash = '#/ventas/dia/2026-12-13'; }); await v.espera('#/ventas/dia/2026-12-13'); await tocar(v.p, 'button[aria-label="Día anterior"]'); await v.espera('#/ventas/dia/2026-12-12');
  await v.p.evaluate(() => { location.hash = '#/ventas/dia/2026-12-09'; }); await v.espera('#/ventas/dia/2026-12-09'); await tocar(v.p, 'button[aria-label="Día anterior"]'); await v.espera('#/ventas/dia/2026-12-06');
  ok((await v.lee()).hash === '#/ventas/dia/2026-12-06', 'I0d del miércoles 9, la flecha salta lunes y martes (cerrado) al domingo 6');
  await tocar(v.p, '[aria-label="Periodo"] button', 'Mes'); await v.espera('#/ventas/mes/2026-12-06'); s = await v.lee();
  ok(/Diciembre de 2026/.test(s.h1) && /venta neta en lo que va del mes/.test(s.texto) && /Los últimos doce meses/.test(s.texto) && /ene 2026/.test(s.texto) && /dic 2026/.test(s.texto) && /sin contar/.test(s.texto) && /Parrot anotaba una persona por mesa/.test(s.texto) && /\d+ mesas/.test(s.texto) && /Tickets|tickets/.test(s.texto) && !SIN_SENTIDO.test(s.texto), `I0e Mes, el de ese día, con sus meses: ${s.hash} | ${s.h1}`);
  await tocar(v.p, '[aria-label="Periodo"] button', 'Año'); await v.espera('#/ventas/anio'); s = await v.lee();
  ok(/^2026$/.test(s.h1.trim()) && /venta neta en lo que va del año/.test(s.texto) && /Los meses/.test(s.texto) && /Mes/.test(s.texto) && !SIN_SENTIDO.test(s.texto), `I0f Año: ${s.hash} | ${s.h1}`);
  await v.p.evaluate(() => { location.hash = '#/ventas/semana/2026-12-07'; }); await v.espera('#/ventas/semana/2026-12-07'); s = await v.lee(); await v.foto('ventas-pc');
  ok(s.clase === 's-ventas v-ventas' && /7 al 13 de diciembre/.test(s.h1) && /\$211,410/.test(s.texto) && /venta neta de la semana/.test(s.texto) && /Por qué cambió/.test(s.texto) && !SIN_SENTIDO.test(s.texto) && s.ancho <= 1440,
    `I1 la semana completa: ${s.hash} | ${s.h1}`);
  ok(!/Comparar con|Descargar/.test(s.texto) && s.ventas, 'I2 lo que aún no funciona (Comparar con, Descargar) no se ofrece');
  const pestanas = await v.p.evaluate(() => [...document.querySelectorAll('#app nav[aria-label="Vistas"] a')].map((a) => a.textContent.trim()).join(', '));
  ok(pestanas === 'Resumen, Productos y vino, Horas, Huéspedes, Recorridos y catas', `I2b Pagos no se ofrece (la pantalla anterior ya no tiene formas de pago): ${pestanas}`);
  await tocar(v.p, 'button[aria-label="Semana siguiente"]'); await v.espera('#/ventas/semana/2026-12-14'); s = await v.lee(); await v.foto('ventas-en-curso-vacia-pc');
  const adelante = await v.p.evaluate(() => { const b = document.querySelector('#app button[aria-label="Semana siguiente"]'); const d = b.disabled; b.click(); return d; });
  ok(/14 al 20 de diciembre/.test(s.h1) && /Todavía no hay cuentas cerradas esta semana/.test(s.texto) && /en lo que va de la semana/.test(s.texto) && adelante && (await v.lee()).hash === '#/ventas/semana/2026-12-14' && !SIN_SENTIDO.test(s.texto),
    `I3 la flecha lleva a la semana en curso, que lo dice sin una hoja de ceros, y de ahí no hay más adelante: ${s.h1} | apagada ${adelante}`);
  await tocar(v.p, 'button[aria-label="Semana anterior"]'); await v.espera('#/ventas/semana/2026-12-07'); await tocar(v.p, 'button', 'Esta semana'); await v.espera('#/ventas/semana'); s = await v.lee();
  ok(/14 al 20 de diciembre/.test(s.h1), `I4 Esta semana es la semana en curso, tenga o no ventas: ${s.h1}`);
  await v.p.evaluate(() => { location.hash = '#/ventas/semana/2026-12-10'; }); await v.espera('#/ventas/semana/2026-12-10'); s = await v.lee(); ok(/7 al 13 de diciembre/.test(s.h1), `I5 una fecha abre su semana: ${s.h1}`);
  await tocar(v.p, 'button[aria-label="Semana anterior"]'); await v.espera('#/ventas/semana/2026-11-30'); s = await v.lee(); await v.foto('ventas-noviembre-pc');
  ok(/30 de noviembre al 6 de diciembre/.test(s.h1) && /No incluye \$[\d,]+ de eventos, que van aparte\. Con eventos, \$[\d,]+\./.test(s.texto) && !/Por qué cambió/.test(s.texto) && !SIN_SENTIDO.test(s.texto), `I6 la semana anterior, con su evento fuera de la cifra y dicho aparte, y sin "Por qué cambió" si la de antes no tiene Parrot: ${s.h1}`);
  await tocar(v.p, 'button[aria-label="Semana anterior"]'); await v.espera('#/ventas/semana/2026-11-23'); let x = { u: await v.p.evaluate(() => location.pathname + location.hash) };
  ok(x.u === '/#/ventas/semana/2026-11-23', `I7 antes de Parrot, la flecha se queda en la página nueva (la versión anterior ya no existe): ${x.u}`);
  const ir = async (h) => { await v.p.evaluate((q) => { location.hash = q; }, h); await v.espera(h); };
  await ir('#/ventas/semana/2026-12-07'); await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Huéspedes'); await v.espera('#/ventas/huespedes/semana/2026-12-07'); s = await v.lee(); ok(s.clase === 's-ventas v-ventas-huespedes', `I8 la pestaña Huéspedes abre ese informe de la misma semana: ${s.hash} | ${s.clase}`);
  await ir('#/ventas/semana/2026-12-07'); await v.p.evaluate(() => scrollTo(0, 700)); await tocar(v.p, 'a[href="#horas"]'); await v.espera('#/ventas/horas/semana/2026-12-07'); s = await v.lee(); ok(s.clase === 's-ventas v-ventas-horas' && s.y === 0, `I9 y la liga del resumen hacia Horas abre ese informe, arriba: ${s.hash} y ${s.y}`);
  await ir('#/ventas/semana/2026-12-07'); await tocar(v.p, '[aria-label="Periodo"] button', 'Mes'); await v.espera('#/ventas/mes/2026-12-13'); ok((await v.lee()).hash === '#/ventas/mes/2026-12-13', 'I10 Mes abre el mes de esa semana, en la página nueva');
  await ir('#/ventas/semana/2026-12-07'); await tocar(v.p, '[aria-label="Periodo"] button', 'Día'); await v.espera('#/ventas/dia/2026-12-13'); ok((await v.lee()).hash === '#/ventas/dia/2026-12-13', 'I11 Día, su último día con ventas');
  await ir('#/ventas/semana/2026-12-07'); await tocar(v.p, '[aria-label="Periodo"] button', 'Año'); await v.espera('#/ventas/anio/2026-12-13'); ok((await v.lee()).hash === '#/ventas/anio/2026-12-13', 'I12 Año');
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
  await tocar(v.p, 'nav[aria-label="Secciones"] a', 'Ventas'); await v.espera('#/ventas/dia/2026-12-11'); s = await v.lee(); await v.foto('ventas-dia-tel');
  ok(s.clase === 's-ventas v-tel-ventas' && s.ancho <= 390 && /Viernes 11 de diciembre/.test(s.h1) && /venta neta en lo que va del día/.test(s.texto) && !/undefined|NaN|\bnull\b|Infinity/.test(s.texto), `I19b en el teléfono, Ventas abre hoy, en curso: ${s.hash} | ${s.h1}`);
  await v.p.evaluate(() => { location.hash = '#/ventas/semana'; }); await v.espera('#/ventas/semana'); s = await v.lee(); await v.foto('ventas-en-curso-tel');
  ok(s.clase === 's-ventas v-tel-ventas' && s.ancho <= 390 && /7 al 13 de diciembre/.test(s.h1) && /venta neta en lo que va de la semana/.test(s.texto) && /hasta ayer: \$47,550 contra/.test(s.texto) && /hoy, en curso/.test(s.texto) && !/Por qué cambió/.test(s.texto) && !/undefined|NaN|\bnull\b|Infinity/.test(s.texto),
    `I20 en viernes con servicio, la semana en curso en el teléfono, comparada hasta ayer: ${s.hash} | ${s.clase} ancho ${s.ancho}`);
  const adelante = await v.p.evaluate(() => document.querySelector('#app button[aria-label="Semana siguiente"]').disabled); ok(adelante, 'I21 no hay semana siguiente a la que va en curso');
  await tocar(v.p, 'button[aria-label="Semana anterior"]'); await v.espera('#/ventas/semana/2026-11-30'); s = await v.lee(); ok(s.clase === 's-ventas v-tel-ventas' && s.ancho <= 390 && /30 de noviembre al 6 de diciembre/.test(s.h1) && /venta neta de la semana/.test(s.texto), `I22 la flecha, a la semana anterior completa: ${s.h1}`);
  await tocar(v.p, 'button[aria-label="Semana siguiente"]'); await v.espera('#/ventas/semana/2026-12-07'); s = await v.lee(); ok(/en lo que va de la semana/.test(s.texto), `I23 y de vuelta a la que va en curso: ${s.hash}`);
  const renglones = await v.p.evaluate(() => [...document.querySelectorAll('#app section[aria-label="Ver más"] a')].map((a) => a.getAttribute('href')).join(' '));
  let x; await tocar(v.p, 'a[href="#Horas"]'); await v.espera('#/ventas/horas/semana/2026-12-07'); s = await v.lee(); ok(s.clase === 's-ventas v-tel-ventas-horas' && s.ancho <= 390 && renglones === '#Productos y vino #Horas #Huéspedes', `I24 el renglón Horas de Ver más abre ese informe, y Pagos no está: ${s.hash} | ${s.clase} | ${renglones}`);
  await v.p.evaluate(() => { location.hash = '#/ventas/semana'; }); await v.espera('#/ventas/semana'); await tocar(v.p, '[aria-label="Periodo"] button', 'Día'); await v.espera('#/ventas/dia/2026-12-11'); ok((await v.lee()).hash === '#/ventas/dia/2026-12-11', 'I25 Día abre hoy, en la página nueva');
  await v.p.evaluate(() => { location.hash = '#/ventas/semana'; }); await v.espera('#/ventas/semana'); await tocar(v.p, 'nav[aria-label="Secciones"] a', 'Reservas'); await v.espera('#/reservas'); s = await v.lee(); ok(/^s-reservas /.test(s.clase), `I26 y Reservas vuelve: ${s.clase}`);
  ok(!v.errores.length, `I27 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }

// ---- K. Ventas, Productos y vino. Tuesday 15 Dec 2026, computer, as an owner; a host; then the phone on a Friday in service. ----
{ const v = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 1440, ruta: '#/ventas/semana/2026-12-07' }); rellena = true; await v.espera('#/ventas/semana/2026-12-07'); let s;
  const SIN_SENTIDO = /undefined|NaN|\bnull\b|Infinity/, ir = async (h) => { await v.p.evaluate((q) => { location.hash = q; }, h); await v.espera(h); };
  const tabla = () => v.p.evaluate(() => { const t = document.querySelector('#app section[aria-label="Productos"]'), f = [...t.querySelectorAll('tbody tr')];
    return { filas: f.length, piezas: f.map((x) => Number(x.children[2].textContent.replace(/\D/g, ''))), venta: f.map((x) => Number(x.children[4].textContent.replace(/\D/g, ''))), orden: (t.querySelector('[aria-label="Orden"] [aria-pressed="true"]') || {}).textContent || '',
      busca: !!t.querySelector('[role="search"]'), filtra: [...t.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Filtrar'), liga: [...t.querySelectorAll('a')].map((a) => a.textContent.trim()).join(' | ') }; });
  const baja = (l) => l.every((x, i) => !i || x <= l[i - 1]);
  await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Productos y vino'); await v.espera('#/ventas/productos/semana/2026-12-07'); s = await v.lee(); await v.foto('ventas-productos-pc'); let t = await tabla();
  ok(s.clase === 's-ventas v-ventas-productos' && /7 al 13 de diciembre/.test(s.h1) && /Por línea/.test(s.texto) && /Por categoría/.test(s.texto) && /Vino por etiqueta/.test(s.texto) && !SIN_SENTIDO.test(s.texto) && s.ancho <= 1440,
    `K1 la pestaña Productos y vino abre esa semana aquí, ya no en la versión anterior: ${s.hash} | ${s.clase}`);
  const pestanas = await v.p.evaluate(() => [...document.querySelectorAll('#app nav[aria-label="Vistas"] a')].map((a) => `${a.textContent.trim()}${a.getAttribute('aria-current') ? '*' : ''}`).join(', '));
  ok(pestanas === 'Resumen, Productos y vino*, Horas, Huéspedes, Recorridos y catas' && !/Comparar con|Descargar/.test(s.texto) && !t.busca && !t.filtra, `K2 marcada en las pestañas, sin Pagos y sin lo que aún no funciona (Comparar con, Descargar, Buscar producto, Filtrar): ${pestanas}`);
  ok(t.filas === 14 && t.orden === 'Por venta' && baja(t.venta) && /14 de 139 productos vendidos esta semana/.test(s.texto) && t.liga === 'Ver los 139 productos', `K3 catorce productos, de más a menos venta, y dice de cuántos: ${t.filas} filas, ${t.orden} | ${t.liga}`);
  await v.p.evaluate(() => scrollTo(0, 500)); await tocar(v.p, '[aria-label="Orden"] button', 'Por piezas'); await v.espera('#/ventas/productos/semana/2026-12-07/piezas'); s = await v.lee(); t = await tabla();
  // the fourth by pieces that week (21 postcards) is far down by sales: the order is over every product, not the best sellers
  ok(t.orden === 'Por piezas' && baja(t.piezas) && !baja(t.venta) && t.filas === 14 && t.piezas[3] === 21 && t.venta[3] < 300 && s.y === 500, `K4 Por piezas ordena todos los productos por piezas, sin mover la página de donde estaba: ${t.orden}, cuarto ${t.piezas[3]} piezas y $${t.venta[3]}, y ${s.y}`);
  await tocar(v.p, 'section[aria-label="Productos"] a[href="#todos"]'); await v.espera('#/ventas/productos/semana/2026-12-07/piezas/todos'); s = await v.lee(); t = await tabla(); await v.foto('ventas-productos-todos-pc');
  ok(t.filas === 139 && baja(t.piezas) && t.liga === 'Ver solo los primeros 14' && /Los 139 productos vendidos esta semana/.test(s.texto) && /8 de 31 etiquetas/.test(s.texto), `K5 "Ver los 139 productos" los muestra todos, en el mismo orden, y deja el vino como estaba: ${t.filas} filas | ${t.liga}`);
  await v.p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await tocar(v.p, 'section[aria-label="Productos"] a[href="#menos"]'); await v.espera('#/ventas/productos/semana/2026-12-07/piezas'); t = await tabla();
  const arriba = await v.p.evaluate(() => Math.round(document.querySelector('#app section[aria-label="Productos"]').getBoundingClientRect().top));
  ok(t.filas === 14 && t.orden === 'Por piezas' && arriba >= 0 && arriba <= 80, `K6 y de vuelta a los primeros catorce, con la página donde empieza la lista: ${t.filas} filas, la lista a ${arriba} px de arriba`);
  await tocar(v.p, '[aria-label="Orden"] button', 'Por venta'); await v.espera('#/ventas/productos/semana/2026-12-07'); t = await tabla(); ok(t.orden === 'Por venta' && baja(t.venta), `K7 Por venta, como estaba: ${t.orden}`);
  const vino = () => v.p.evaluate(() => { const t = document.querySelector('#app section[aria-label="Vino por etiqueta"]'); return { filas: t.querySelectorAll('tbody tr').length, liga: [...t.querySelectorAll('a')].map((a) => a.textContent.trim()).join(' | '), dice: t.innerText.replace(/\s+/g, ' ') }; });
  let w = await vino(); ok(w.filas === 8 && w.liga === 'Ver las 31' && /8 de 31 etiquetas\./.test(w.dice) && /Incluye \$517 de vino que Parrot tiene en Postres y fortificados\./.test(w.dice) && /\$93,746 en vino/.test(w.dice), `K7b el vino por etiqueta muestra ocho de 31 y dice lo que cuenta de otra categoría: ${w.filas} filas | ${w.liga}`);
  await v.p.evaluate(() => scrollTo(0, 500)); await tocar(v.p, 'section[aria-label="Vino por etiqueta"] a[href="#vinos"]'); await v.espera('#/ventas/productos/semana/2026-12-07/vinos'); w = await vino(); t = await tabla(); s = await v.lee();
  ok(w.filas === 31 && w.liga === 'Ver solo las primeras 8' && t.filas === 14 && s.y === 500, `K7c "Ver las 31" muestra todas las etiquetas sin alargar la tabla de productos ni mover la página: ${w.filas} etiquetas, ${t.filas} productos, y ${s.y}`);
  await tocar(v.p, 'section[aria-label="Vino por etiqueta"] a[href="#menosvinos"]'); await v.espera('#/ventas/productos/semana/2026-12-07'); w = await vino(); ok(w.filas === 8, `K7d y de vuelta a ocho: ${w.filas}`);
  await tocar(v.p, 'button[aria-label="Semana anterior"]'); await v.espera('#/ventas/productos/semana/2026-11-30'); s = await v.lee(); t = await tabla(); await v.foto('ventas-productos-noviembre-pc');
  ok(s.clase === 's-ventas v-ventas-productos' && /30 de noviembre al 6 de diciembre/.test(s.h1) && t.filas === 14 && !/Cambio/.test(s.texto) && !/Suben|Bajan/.test(s.texto) && !SIN_SENTIDO.test(s.texto), `K8 la flecha lleva a la semana anterior del mismo informe; sin Parrot en la de antes, no compara producto por producto ni tiene columna Cambio: ${s.hash}`);
  ok(/14 de 131 productos vendidos esta semana/.test(s.texto) && t.liga === 'Ver los 49 que más vendieron', `K8b una lista que no llega al total lo dice: ${t.liga}`);
  await tocar(v.p, 'button[aria-label="Semana anterior"]'); await v.espera('#/ventas/productos/semana/2026-11-23'); let x = { u: await v.p.evaluate(() => location.pathname + location.hash) };
  ok(x.u === '/#/ventas/productos/semana/2026-11-23', `K9 antes de Parrot, la flecha se queda en la página nueva: ${x.u}`);
  await ir('#/ventas/productos/semana/2026-11-30'); await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Resumen'); await v.espera('#/ventas/semana/2026-11-30'); s = await v.lee(); ok(s.clase === 's-ventas v-ventas' && /30 de noviembre al 6 de diciembre/.test(s.h1), `K10 Resumen vuelve al resumen de la misma semana: ${s.hash}`);
  await ir('#/ventas/semana/2026-12-07'); await tocar(v.p, 'a[href="#productos"]'); await v.espera('#/ventas/productos/semana/2026-12-07'); s = await v.lee(); ok(s.clase === 's-ventas v-ventas-productos' && s.y === 0, `K11 las ligas del resumen hacia productos abren el informe, arriba: ${s.hash} y ${s.y}`);
  await tocar(v.p, 'button', 'Esta semana'); await v.espera('#/ventas/productos/semana'); s = await v.lee(); ok(/14 al 20 de diciembre/.test(s.h1) && /Todavía no hay cuentas cerradas esta semana/.test(s.texto) && !(await v.p.evaluate(() => !!document.querySelector('#app section[aria-label="Productos"] table'))) && !SIN_SENTIDO.test(s.texto), `K12 Esta semana, aún sin ventas, lo dice sin tablas vacías: ${s.h1}`);
  await ir('#/ventas/semana/2026-12-07'); await v.p.evaluate(() => { location.hash = '#/ventas/productos'; }); await v.espera('#/ventas/productos/dia/2026-12-13'); s = await v.lee(); ok(s.clase === 's-ventas v-ventas-productos', `K13 la dirección sin periodo abre el último día con ventas: ${s.hash}`);
  await v.p.evaluate(() => { location.hash = '#/ventas/productos/semana/2026-12-07/otra'; }); await v.espera('#/ventas/dia/2026-12-13'); s = await v.lee(); ok(s.clase === 's-ventas v-ventas', `K14 una dirección que no existe lleva al resumen: ${s.hash}`);
  await ir('#/ventas/productos/semana/2026-12-07/piezas'); await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Horas'); await v.espera('#/ventas/horas/semana/2026-12-07'); s = await v.lee(); ok(s.clase === 's-ventas v-ventas-horas', `K15 de Productos y vino a Horas, la misma semana y sin lo que era de la tabla: ${s.hash}`);
  await ir('#/ventas/productos/semana/2026-12-07'); await tocar(v.p, '[aria-label="Periodo"] button', 'Mes'); await v.espera('#/ventas/productos/mes/2026-12-13'); s = await v.lee(); ok(s.hash === '#/ventas/productos/mes/2026-12-13' && s.clase === 's-ventas v-ventas-productos', `K16 y Mes, el mismo informe del mes: ${s.hash}`);
  await ir('#/ventas/productos/semana/2026-12-07'); await tocar(v.p, 'nav[aria-label="Secciones"] a', 'Reservas'); await v.espera('#/reservas'); s = await v.lee(); ok(s.clase === 's-reservas v-Dia-cerrado', `K17 de ahí a Reservas: ${s.clase}`);
  ok(!v.errores.length, `K18 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }
{ const v = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 1440, como: 'anfitrion', ruta: '#/ventas/productos/semana/2026-12-07' }); rellena = true; await v.espera('#/reservas'); const s = await v.lee();
  ok(s.clase === 's-reservas v-Dia-cerrado' && !s.ventas && !/\$\s?\d/.test(s.texto), `K19 un anfitrión que escribe la dirección de Productos y vino llega a Reservas, sin dinero: ${s.hash} | ${s.clase}`);
  ok(!v.errores.filter((e) => !/403/.test(e)).length, `K20 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }
{ const v = await abrir({ cuando: momento('2026-12-11', '15:10'), ancho: 390, ruta: '#/ventas/semana' }); rellena = true; await v.espera('#/ventas/semana'); let s;
  ok((await barra(v)) === BARRA, `K0 en Ventas, la barra de secciones abajo en la pantalla: ${await barra(v)}`);
  const lista = () => v.p.evaluate(() => { const t = document.querySelector('#app section[aria-label="Productos"]'); return {
    orden: (t.querySelector('[aria-label="Orden"] [aria-pressed="true"]') || {}).textContent || '', liga: [...t.querySelectorAll('a')].map((a) => a.textContent.trim()).join(' | '), chico: [...document.querySelectorAll('#app main a, #app main button, #app section[aria-label="Productos y vino"] a, #app section[aria-label="Productos y vino"] button')].filter((e) => { const r = e.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map((e) => e.textContent.trim().slice(0, 20) || e.getAttribute('aria-label')).join(' | ') }; });
  await tocar(v.p, 'a[href="#Productos y vino"]'); await v.espera('#/ventas/productos/semana'); s = await v.lee(); await v.foto('ventas-productos-tel'); let t = await lista();
  ok(s.clase === 's-ventas v-tel-ventas-productos' && s.ancho <= 390 && /Productos y vino/.test(s.h1) && /7 al 13 de diciembre/.test(s.texto) && /Por línea/.test(s.texto) && /Vino por etiqueta/.test(s.texto) && !/undefined|NaN|\bnull\b|Infinity/.test(s.texto),
    `K21 en el teléfono, el renglón Productos y vino abre el informe de la semana en curso: ${s.hash} | ${s.clase} ancho ${s.ancho}`);
  ok(t.orden === 'Por venta' && /^Ver los 139 productos/.test(t.liga) && !t.chico, `K22 con su orden, su liga a todos y blancos de 44 px: ${t.orden} | ${t.liga} | chicos: ${t.chico}`);
  await tocar(v.p, '[aria-label="Orden"] button', 'Por piezas'); await v.espera('#/ventas/productos/semana/piezas'); t = await lista(); ok(t.orden === 'Por piezas', `K23 Por piezas en el teléfono: ${t.orden}`);
  await tocar(v.p, 'section[aria-label="Productos"] a[href="#todos"]'); await v.espera('#/ventas/productos/semana/piezas/todos'); s = await v.lee(); t = await lista(); ok(/Ver solo los primeros 14/.test(t.liga) && s.ancho <= 390, `K24 y todos los de la lista: ${t.liga}`);
  await tocar(v.p, 'section[aria-label="Productos"] a[href="#menos"]'); await v.espera('#/ventas/productos/semana/piezas');
  const antesY = await v.p.evaluate(() => { const l = document.querySelector('#app section[aria-label="Vino por etiqueta"]'); l.scrollIntoView(); return Math.round(l.getBoundingClientRect().top); });
  await tocar(v.p, 'section[aria-label="Vino por etiqueta"] a[href="#vinos"]'); await v.espera('#/ventas/productos/semana/piezas/vinos'); s = await v.lee();
  const trasY = await v.p.evaluate(() => Math.round(document.querySelector('#app section[aria-label="Vino por etiqueta"]').getBoundingClientRect().top));
  ok(Math.abs(trasY - antesY) <= 2 && /Ver solo las primeras 8/.test(s.texto) && s.ancho <= 390, `K24b en el teléfono, "Ver las 31" abre las etiquetas ahí mismo: el vino sigue a ${trasY} px (estaba a ${antesY})`);
  await tocar(v.p, 'section[aria-label="Productos"] a[href="#todos"]'); await v.espera('#/ventas/productos/semana/piezas/todos/vinos');
  await tocar(v.p, 'button[aria-label="Semana anterior"]'); await v.espera('#/ventas/productos/semana/2026-11-30/piezas/todos/vinos'); s = await v.lee(); ok(s.clase === 's-ventas v-tel-ventas-productos' && /30 de noviembre al 6 de diciembre/.test(s.texto) && s.ancho <= 390, `K25 la flecha, a la semana anterior del mismo informe: ${s.hash}`);
  await tocar(v.p, 'a[href="#Resumen"]'); await v.espera('#/ventas/semana/2026-11-30'); s = await v.lee(); ok(s.clase === 's-ventas v-tel-ventas' && /30 de noviembre al 6 de diciembre/.test(s.h1), `K26 "Resumen de la semana" vuelve al resumen de esa semana: ${s.hash}`);
  ok(!v.errores.length, `K27 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }

// ---- L. Ventas, Horas and Huéspedes. Tuesday 15 Dec 2026, computer, as an owner; a host; then the phone on a Friday in service. ----
{ const v = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 1440, ruta: '#/ventas/horas/semana/2026-12-07' }); rellena = true; await v.espera('#/ventas/horas/semana/2026-12-07'); let s = await v.lee(); await v.foto('ventas-horas-pc');
  const SIN_SENTIDO = /undefined|NaN|\bnull\b|Infinity/, ir = async (h) => { await v.p.evaluate((q) => { location.hash = q; }, h); await v.espera(h); };
  const pestanas = () => v.p.evaluate(() => [...document.querySelectorAll('#app nav[aria-label="Vistas"] a')].map((a) => `${a.textContent.trim()}${a.getAttribute('aria-current') ? '*' : ''}`).join(', '));
  const tabla = (sec) => v.p.evaluate((q) => { const t = document.querySelector(`#app section[aria-label^="${q}"]`); return t ? { cols: [...t.querySelectorAll('thead th')].map((x) => x.textContent.trim()).join(' / '), filas: t.querySelectorAll('tbody tr').length } : null; }, sec);
  let t = await tabla('Hora por hora');
  ok(s.clase === 's-ventas v-ventas-horas' && /7 al 13 de diciembre/.test(s.h1) && /Cuándo se vende/.test(s.texto) && /Por franja/.test(s.texto) && /Tres horas hacen ocho de cada diez pesos/.test(s.texto) && /Dónde hay lugar y dónde falta/.test(s.texto) && !SIN_SENTIDO.test(s.texto) && s.ancho <= 1440,
    `L1 Horas, con la semana real: ${s.hash} | ${s.clase}`);
  ok((await pestanas()) === 'Resumen, Productos y vino, Horas*, Huéspedes, Recorridos y catas' && t && t.filas === 9 && t.cols === 'Hora / Venta / Cuentas / Parte /  / Mejor día' && /Cada cuenta va en la hora en que se abrió/.test(s.texto) && !/Comparar con|Descargar/.test(s.texto), `L2 marcada en las pestañas; hora por hora con sus cuentas y lo que es una hora: ${t && t.cols}`);
  ok(/De 10:00 a 12:59/.test(s.texto) && /Sábado a las 14:00/.test(s.texto) && /\$30,563 en una hora, 5 cuentas/.test(s.texto) && !/mesas libres|falta mesa/.test(s.texto), 'L3 lo que dice de las horas flojas y la más fuerte son hechos; lo que la venta no prueba (mesas libres, falta mesa) no está');
  await tocar(v.p, 'button[aria-label="Semana anterior"]'); await v.espera('#/ventas/horas/semana/2026-11-30'); s = await v.lee(); ok(s.clase === 's-ventas v-ventas-horas' && /30 de noviembre al 6 de diciembre/.test(s.h1) && /Después de las 18:00/.test(s.texto) && !SIN_SENTIDO.test(s.texto), `L4 la flecha lleva a la semana anterior del mismo informe: ${s.hash}`);
  await tocar(v.p, 'button', 'Esta semana'); await v.espera('#/ventas/horas/semana'); s = await v.lee(); ok(/14 al 20 de diciembre/.test(s.h1) && /Todavía no hay cuentas cerradas esta semana/.test(s.texto) && !(await tabla('Hora por hora')) && !SIN_SENTIDO.test(s.texto), `L5 Esta semana, aún sin ventas, lo dice sin tablas vacías: ${s.h1}`);
  await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Huéspedes'); await v.espera('#/ventas/huespedes/semana'); s = await v.lee(); ok(s.clase === 's-ventas v-ventas-huespedes' && /14 al 20 de diciembre/.test(s.h1) && !SIN_SENTIDO.test(s.texto), `L6 de Horas a Huéspedes en la semana en curso: ${s.hash}`);
  await ir('#/ventas/huespedes/semana/2026-12-07'); s = await v.lee(); await v.foto('ventas-huespedes-pc'); t = await tabla('Día por día'); const g = await tabla('Quienes más consumieron');
  ok(s.clase === 's-ventas v-ventas-huespedes' && /Quién vino/.test(s.texto) && /Seis de cada diez personas llegan sin reservar\. El jueves es el día en que más se reserva\./.test(s.texto) && /No llegó el 12% de las que no cancelaron: 11 lugares que se quedaron vacíos\./.test(s.texto) && !SIN_SENTIDO.test(s.texto) && s.ancho <= 1440,
    `L7 Huéspedes, con la semana real: ${s.hash} | ${s.clase}`);
  ok((await pestanas()) === 'Resumen, Productos y vino, Horas, Huéspedes*, Recorridos y catas' && t && t.filas === 5 && t.cols === 'Día / Personas / Con reservación / Sin reservación / Reservaron' && g && g.filas === 10 && g.cols === 'Quién / Visitas / Consumo / Última visita' && /Quienes más consumieron, últimos 90 días/.test(s.texto) && /Solo lo ven gerencia y administración/.test(s.texto),
    `L8 día por día cuenta personas (comensales y visitantes de tours); quienes más consumieron son de los últimos 90 días: ${t && t.cols} | ${g && g.cols}`);
  await v.p.evaluate(() => { location.hash = '#/ventas/huespedes'; }); await v.espera('#/ventas/huespedes/semana/2026-12-07'); s = await v.lee(); ok(s.clase === 's-ventas v-ventas-huespedes', `L9 la dirección sin semana abre la última con ventas: ${s.hash}`);
  await v.p.evaluate(() => { location.hash = '#/ventas/horas/semana/2026-12-07/piezas'; }); await v.espera('#/ventas/dia/2026-12-13'); s = await v.lee(); ok(s.clase === 's-ventas v-ventas', `L10 una dirección que no existe lleva al resumen: ${s.hash}`);
  await ir('#/ventas/huespedes/semana/2026-12-07'); await tocar(v.p, '[aria-label="Periodo"] button', 'Mes'); await v.espera('#/ventas/huespedes/mes/2026-12-13'); const xs = await v.lee(); ok(xs.hash === '#/ventas/huespedes/mes/2026-12-13' && xs.clase === 's-ventas v-ventas-huespedes', `L11 Mes, el mismo informe del mes: ${xs.hash}`);
  ok(!v.errores.length, `L12 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }
{ const v = await abrir({ cuando: momento('2026-12-15', '17:50'), ancho: 1440, como: 'anfitrion', ruta: '#/ventas/huespedes/semana/2026-12-07' }); rellena = true; await v.espera('#/reservas'); let s = await v.lee();
  ok(s.clase === 's-reservas v-Dia-cerrado' && !s.ventas && !/\$\s?\d/.test(s.texto) && !/Quienes más consumieron/.test(s.texto), `L13 un anfitrión que escribe la dirección de Huéspedes llega a Reservas, sin dinero ni la lista de quienes más consumen: ${s.hash} | ${s.clase}`);
  await v.p.evaluate(() => { location.hash = '#/ventas/horas'; }); await v.espera('#/reservas'); s = await v.lee(); ok(s.clase === 's-reservas v-Dia-cerrado', `L14 y la de Horas, igual: ${s.hash}`);
  ok(!v.errores.filter((e) => !/403/.test(e)).length, `L15 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }
{ const v = await abrir({ cuando: momento('2026-12-11', '15:10'), ancho: 390, ruta: '#/ventas/semana' }); rellena = true; await v.espera('#/ventas/semana'); let s;
  const chicos = () => v.p.evaluate(() => [...document.querySelectorAll('#app main a, #app main button, #app section[aria-label="Horas"] a, #app section[aria-label="Horas"] button, #app section[aria-label="Huéspedes"] a, #app section[aria-label="Huéspedes"] button')].filter((e) => { const r = e.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map((e) => e.textContent.trim().slice(0, 20) || e.getAttribute('aria-label')).join(' | '));
  await tocar(v.p, 'a[href="#Huéspedes"]'); await v.espera('#/ventas/huespedes/semana'); s = await v.lee(); await v.foto('ventas-huespedes-tel');
  ok(s.clase === 's-ventas v-tel-ventas-huespedes' && s.ancho <= 390 && /Huéspedes/.test(s.h1) && /7 al 13 de diciembre/.test(s.texto) && /Semana en curso: va hasta hoy, viernes 11\./.test(s.texto) && /Quién vino/.test(s.texto) && /Día por día/.test(s.texto) && /Las que no llegaron/.test(s.texto) && !/undefined|NaN|\bnull\b|Infinity/.test(s.texto) && !(await chicos()),
    `L16 en el teléfono, el renglón Huéspedes abre el informe de la semana en curso: ${s.hash} | ${s.clase} ancho ${s.ancho}`);
  await tocar(v.p, 'button[aria-label="Semana anterior"]'); await v.espera('#/ventas/huespedes/semana/2026-11-30'); s = await v.lee(); ok(s.clase === 's-ventas v-tel-ventas-huespedes' && /30 de noviembre al 6 de diciembre/.test(s.texto) && /El viernes es el día en que más se reserva/.test(s.texto) && s.ancho <= 390, `L17 la flecha, a la semana anterior del mismo informe: ${s.hash}`);
  await tocar(v.p, 'a[href="#Resumen"]'); await v.espera('#/ventas/semana/2026-11-30'); await tocar(v.p, 'a[href="#Horas"]'); await v.espera('#/ventas/horas/semana/2026-11-30'); s = await v.lee(); await v.foto('ventas-horas-tel');
  ok(s.clase === 's-ventas v-tel-ventas-horas' && s.ancho <= 390 && /Horas/.test(s.h1) && /Cuándo se vende/.test(s.texto) && /Hora por hora/.test(s.texto) && /Mejor día, /.test(s.texto) && /18:00 /.test(s.texto) && !/undefined|NaN|\bnull\b|Infinity/.test(s.texto) && !(await chicos()),
    `L18 del resumen de esa semana, el renglón Horas abre su informe en el teléfono: ${s.hash} | ${s.clase} ancho ${s.ancho}`);
  ok(!v.errores.length, `L19 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }

// ---- M. Reseñas. Wednesday 16 Dec 2026, 08:30, on the real reviews: computer as an owner, a host, then the phone. ----
{ envR = envReal(); const v = await abrir({ cuando: momento('2026-12-16', '08:30'), ancho: 1440, ruta: '#/resenas' }); rellena = true; await v.espera('#/resenas'); let s = await v.lee(); await v.foto('resenas-pc');
  const SIN_SENTIDO = /undefined|NaN|\bnull\b|Infinity|\[object/;
  const ficha = () => v.p.evaluate(() => { const a = document.querySelector('#app aside[aria-label^="Reseña"]'); return a ? a.innerText.replace(/\s+/g, ' ') : ''; });
  const filas = () => v.p.evaluate(() => document.querySelectorAll('#app [role="list"] [data-id]').length);
  const tabs = () => v.p.evaluate(() => [...document.querySelectorAll('#app nav[aria-label="Estado"] a')].filter((a) => !/^Por resolver/.test(a.textContent.trim())).map((a) => `${a.textContent.replace(/(\D)(\d)/, '$1 $2')}${a.getAttribute('aria-current') ? '*' : ''}`).join(', '));
  const espera1 = async (f) => { for (let i = 0; i < 40; i++) { if (await f()) return true; await new Promise((r) => setTimeout(r, 100)); } return false; };
  const cola = envR.db.prepare("SELECT id FROM resenas WHERE respuesta='' AND estado=''").all().map((x) => x.id);
  ok(s.clase === 's-resenas v-resenas' && /Últimos 90 días/.test(s.h1) && /Con 517 calificaciones/.test(s.texto) && /Reseñas de estos 90 días/.test(s.texto) && !SIN_SENTIDO.test(s.texto) && s.ancho <= 1440, `M1 Reseñas abre en los últimos 90 días, con lo real: ${s.clase} | ${s.h1}`);
  ok((await tabs()) === 'Todas 36*, Por responder 1, Respondidas 35' && !(await v.p.evaluate(() => !!document.querySelector('#app [role="search"]'))), `M2 las pestañas cuentan lo real y la búsqueda, que no funciona aún, no está: ${await tabs()}`);
  let f = await ficha(); ok(cola.length === 1 && /Por responder/.test(f) && /Publicar en Google/.test(f) && /Escribir con Claude/.test(f) && /Solo calificó: basta un gracias corto/.test(f), `M3 a la derecha, la que espera respuesta, con Publicar en Google (dueña) y Escribir con Claude (no hay borrador): ${f.slice(0, 160)}`);
  const caja = await v.p.evaluate(() => { const b = [...document.querySelectorAll('#app aside button')].find((x) => x.textContent.trim() === 'Publicar en Google'), a = b && b.parentElement.previousElementSibling; return a ? { ce: a.contentEditable, rol: a.getAttribute('role'), ph: a.dataset.ph, alto: Math.round(a.getBoundingClientRect().height) } : null; });
  ok(caja && /plaintext-only|true/.test(caja.ce) && caja.rol === 'textbox' && caja.ph === 'Un gracias corto basta' && caja.alto >= 60, `M4 la respuesta se escribe ahí mismo: ${JSON.stringify(caja)}`);
  await tocar(v.p, 'aside button', 'Escribir con Claude'); await espera1(async () => /Los esperamos pronto/.test(await ficha())); f = await ficha();
  ok(/Gracias por venir y por sus estrellas/.test(f) && /Otra versión/.test(f) && /La escribió Claude con nuestra voz; revísala antes de publicarla\./.test(f), 'M5 Escribir con Claude pone su borrador en la caja');
  await v.p.evaluate(() => { const b = [...document.querySelectorAll('#app aside button')].find((x) => x.textContent.trim() === 'Publicar en Google'), a = b.parentElement.previousElementSibling; a.focus(); a.textContent = 'Muchas gracias por sus cinco estrellas. ¡Los esperamos pronto!'; a.dispatchEvent(new InputEvent('input', { bubbles: true })); });
  await espera1(async () => /Guardada/.test(await ficha())); ok(/Guardada/.test(await ficha()) && envR.db.prepare('SELECT borrador FROM resenas WHERE id=?').get(cola[0]).borrador === 'Muchas gracias por sus cinco estrellas. ¡Los esperamos pronto!', 'M6 lo que se escribe se guarda solo');
  await tocar(v.p, 'aside a[href="#ignorar"]'); await espera1(async () => /Volver a por responder/.test(await ficha())); f = await ficha();
  ok(/No requiere respuesta/.test(f) && /Volver a por responder/.test(f) && envR.db.prepare('SELECT estado FROM resenas WHERE id=?').get(cola[0]).estado === 'ignorar' && /Por responder 0/.test(await tabs()), `M7 No requiere respuesta la saca de la cola: ${await tabs()}`);
  await tocar(v.p, 'aside a[href="#pendiente"]'); await espera1(async () => /Publicar en Google/.test(await ficha()));
  ok(/Publicar en Google/.test(await ficha()) && /Muchas gracias por sus cinco estrellas/.test(await ficha()) && envR.db.prepare('SELECT estado FROM resenas WHERE id=?').get(cola[0]).estado === '', 'M8 y Volver a por responder la regresa, con su borrador');
  await tocar(v.p, 'aside button', 'Publicar en Google'); await espera1(async () => /Nuestra respuesta/.test(await ficha())); f = await ficha();
  const aviso = await v.p.evaluate(() => (document.getElementById('aviso-r') || {}).textContent || '');
  ok(/Nuestra respuesta/.test(f) && /Muchas gracias por sus cinco estrellas/.test(f) && aviso === 'Respuesta publicada en Google.' && envR.db.prepare('SELECT respuesta FROM resenas WHERE id=?').get(cola[0]).respuesta.startsWith('Muchas gracias') && /Por responder 0/.test(await tabs()), `M9 Publicar en Google la publica y la marca respondida: ${aviso}`);
  await tocar(v.p, 'nav[aria-label="Estado"] a', 'Respondidas'); await v.espera('#/resenas/respondidas'); s = await v.lee();
  ok((await filas()) === 36 && /Respondidas 36\*/.test(await tabs()) && !/Ver las \d+ respondidas/.test(s.texto), `M10 la pestaña Respondidas las lista todas: ${await filas()} | ${await tabs()}`);
  await tocar(v.p, '[aria-label="Filtrar las reseñas"] button', '3 o menos'); await v.espera('#/resenas/respondidas/f/bajas');
  const bajas = await v.p.evaluate(() => [...document.querySelectorAll('#app [role="list"] [data-id] [aria-label$="de 5 estrellas"]')].map((e) => Number(e.getAttribute('aria-label')[0])));
  const apretado = await v.p.evaluate(() => [...document.querySelectorAll('#app [aria-label="Filtrar las reseñas"] button')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent.replace(/\d+$/, '').trim()).join());
  ok(bajas.length === 3 && bajas.every((e) => e <= 3) && apretado === '3 o menos', `M11 el filtro 3 o menos deja las de 3 estrellas o menos y se ve apretado: ${bajas.join(' ')} | ${apretado}`);
  await tocar(v.p, '[aria-label="Filtrar las reseñas"] button', '3 o menos'); await v.espera('#/resenas/respondidas'); ok((await filas()) === 36, 'M12 apretado otra vez, se suelta');
  const otra = await v.p.evaluate(() => { const f = [...document.querySelectorAll('#app [role="list"] [data-id]')][4]; f.click(); return f.dataset.id; }); await v.espera(`#/resenas/respondidas/r/${encodeURIComponent(otra)}`); f = await ficha();
  ok(/Respondida/.test(f) && !/Publicar en Google/.test(f) && await v.p.evaluate((id) => document.querySelector(`#app [data-id="${id}"]`).getAttribute('aria-current') === 'true', otra), 'M13 un renglón abre su reseña a la derecha, ya respondida y sin botones de respuesta');
  await v.p.evaluate(() => { const s = document.querySelector('#app select[aria-label="Periodo de las reseñas"]'); s.value = '365'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await v.espera('#/resenas/365/respondidas'); s = await v.lee();
  ok(/Últimos 12 meses/.test(s.h1) && /Reseñas de estos 12 meses/.test(s.texto) && /Contra los 12 meses anteriores/.test(s.texto) && !SIN_SENTIDO.test(s.texto), `M14 el periodo se elige en la lista del dispositivo, y la pestaña se queda: ${s.hash} | ${s.h1}`);
  await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Qué dicen'); await v.espera('#/resenas/dicen/365'); s = await v.lee(); await v.foto('resenas-dicen-pc');
  ok(s.clase === 's-resenas v-resenas-dicen' && /Calificaciones/.test(s.texto) && /Lo que hacemos bien y lo que no/.test(s.texto) && /El equipo en las reseñas/.test(s.texto) && /Reseñas y comensales/.test(s.texto) && !/aproximadas/.test(s.texto) && !/Mesero No está en la lista/.test(s.texto) && !SIN_SENTIDO.test(s.texto) && s.ancho <= 1440, `M15 Qué dicen, en el mismo periodo: ${s.hash}`);
  await tocar(v.p, 'nav[aria-label="Vistas"] a', 'Todas'); await v.espera('#/resenas/365'); s = await v.lee(); ok(s.clase === 's-resenas v-resenas', `M16 y Todas de vuelta: ${s.hash}`);
  await v.p.evaluate(() => { location.hash = '#/resenas/f/otra'; }); await v.espera('#/resenas'); ok((await v.lee()).hash === '#/resenas', 'M17 una dirección que no existe lleva a la lista');
  await tocar(v.p, 'nav[aria-label="Secciones"] a', 'Reservas'); await v.espera('#/reservas'); await tocar(v.p, 'nav[aria-label="Secciones"] a', 'Reseñas'); await v.espera('#/resenas'); s = await v.lee();
  ok(s.clase === 's-resenas v-resenas', `M18 de Reseñas a Reservas y de vuelta: ${s.clase}`);
  ok((await barra(v)) === null, `M18b en la computadora las secciones van arriba, sin barra abajo: ${await barra(v)}`);
  ok(!v.errores.length, `M19 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }
{ envR = envReal(); const v = await abrir({ cuando: momento('2026-12-16', '08:30'), ancho: 1440, como: 'anfitrion', ruta: '#/resenas' }); rellena = true; await v.espera('#/resenas'); const s = await v.lee();
  const f = await v.p.evaluate(() => (document.querySelector('#app aside[aria-label^="Reseña"]') || {}).innerText || '');
  ok(s.clase === 's-resenas v-resenas' && /Copiar y abrir Google/.test(f) && !/Publicar en Google/.test(f) && !s.ventas, `M20 un anfitrión ve las reseñas y copia la respuesta en vez de publicarla: ${s.clase}`);
  await tocar(v.p, 'aside button', 'Copiar y abrir Google'); const ab = await v.p.evaluate(() => window.__abiertas); ok(ab.some((u) => /business\.google\.com|google\.com/.test(u)), `M21 Copiar y abrir Google abre Google: ${ab.join(' ')}`);
  ok(!v.errores.length, `M22 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }
{ envR = envReal(); const v = await abrir({ cuando: momento('2026-12-16', '08:30'), ancho: 390, ruta: '#/resenas' }); rellena = true; await v.espera('#/resenas'); let s = await v.lee(); await v.foto('resenas-tel');
  const chicos = () => v.p.evaluate(() => [...document.querySelectorAll('#app main a, #app main button, #app section[role="dialog"] a, #app section[role="dialog"] button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.height < 44 || r.width < 44); }).map((e) => e.textContent.trim().slice(0, 20) || e.getAttribute('aria-label')).join(' | '));
  ok((await barra(v)) === BARRA, `M23b la barra de secciones abajo en la pantalla: ${await barra(v)}`);
  ok(s.clase === 's-resenas v-tel-resenas' && s.ancho <= 390 && !(await v.p.evaluate(() => !!document.querySelector('#app button[aria-label="Buscar en las reseñas"]'))) && !/Filtrar/.test(s.texto) && !(await chicos()), `M23 en el teléfono, la lista sin Buscar ni Filtrar, blancos de 44 px: ${s.clase} ancho ${s.ancho} | ${await chicos()}`);
  const y0 = await v.p.evaluate(() => { scrollTo(0, 700); return Math.round(scrollY); }); const id = await v.p.evaluate(() => { const a = document.querySelector('#app a[data-id]'); a.click(); return a.dataset.id; });
  await v.espera(`#/resenas/r/${encodeURIComponent(id)}`); s = await v.lee(); await v.foto('resena-tel');
  ok(s.clase === 's-resenas v-tel-resena' && /Publicar en Google/.test(s.texto) && s.ancho <= 390 && !(await chicos()), `M24 tocar una reseña abre su hoja: ${s.clase} | ${await chicos()}`);
  const vis = () => v.p.evaluate(() => { const n = [...document.querySelectorAll('#app nav[aria-label="Secciones"]')].find((x) => x.querySelector('svg')); return n ? getComputedStyle(n).display !== 'none' : 'sin barra'; });
  const hb = await barra(v), antes = await vis(); await v.p.evaluate(() => document.querySelector('#app [role="textbox"]').focus()); const escribiendo = await vis(); await v.p.evaluate(() => document.activeElement.blur());
  ok((hb === null || hb === BARRA) && (hb === null || (antes === true && escribiendo === false && await vis() === true)), `M24b en la hoja, la barra no tapa la respuesta y se quita mientras se escribe: ${hb} | ${antes} ${escribiendo}`);
  await tocar(v.p, 'button[aria-label="Cerrar"]'); await v.espera('#/resenas'); s = await v.lee(); ok(s.clase === 's-resenas v-tel-resenas' && y0 > 0 && s.y === y0, `M25 Cerrar vuelve a la lista donde estaba: ${s.y} de ${y0}`);
  await tocar(v.p, '[role="group"][aria-label="Qué ver"] button', 'Qué dicen'); await v.espera('#/resenas/dicen'); s = await v.lee(); await v.foto('resenas-dicen-tel');
  ok(s.clase === 's-resenas v-tel-resenas-dicen' && s.ancho <= 390 && /Calificaciones/.test(s.texto) && /El equipo en las reseñas/.test(s.texto) && !(await chicos()), `M26 Qué dicen en el teléfono, en una columna: ${s.clase} ancho ${s.ancho} | ${await chicos()}`);
  ok(!v.errores.length, `M27 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }

// ---- N. Mensajes. Wednesday 16 Dec 2026, 08:30, on the real conversations: computer as an owner, a host, then the phone. ----
{ envC = envConv(momento('2026-12-16', '08:30')); const v = await abrir({ cuando: momento('2026-12-16', '08:30'), ancho: 1440, ruta: '#/mensajes' }); rellena = true; await v.espera('#/mensajes'); let s = await v.lee(); await v.foto('mensajes-pc');
  const SIN_SENTIDO = /undefined|NaN|\bnull\b|Infinity|\[object/;
  const ficha = () => v.p.evaluate(() => { const a = document.querySelector('#app aside[aria-label^="Conversación"]'); return a ? a.innerText.replace(/\s+/g, ' ') : ''; });
  const filas = () => v.p.evaluate(() => document.querySelectorAll('#app [role="list"] [data-id]').length);
  const tabs = () => v.p.evaluate(() => [...document.querySelectorAll('#app nav[aria-label="Estado"] a')].filter((a) => !/^Por resolver/.test(a.textContent.trim())).map((a) => `${a.textContent.replace(/(\D)(\d)/, '$1 $2')}${a.getAttribute('aria-current') ? '*' : ''}`).join(', '));
  const espera1 = async (f) => { for (let i = 0; i < 40; i++) { if (await f()) return true; await new Promise((r) => setTimeout(r, 100)); } return false; };
  const db = envC.db, abierta = (id) => db.prepare('SELECT estado, asignado, valor, valor_fijo FROM conversaciones WHERE id=?').get(id);
  ok(s.clase === 's-mensajes v-mensajes' && /Últimos 30 días/.test(s.h1) && /en juego, \d+ conversaciones abiertas/.test(s.texto) && /Las que llegaron en estos 30 días/.test(s.texto) && /\d+ llegaron/.test(s.texto) && /abiertas, por equipo/.test(s.texto) && !/Lo que llegó cada semana/.test(s.texto) && !SIN_SENTIDO.test(s.texto) && s.ancho <= 1440 && !(await v.p.evaluate(() => !!document.querySelector('#app [role="search"]'))), `N1 Mensajes abre en los últimos 30 días, con lo real y sin la búsqueda que no funciona: ${s.clase} | ${['en juego, \\d+ conversaciones abiertas', 'Las que llegaron en estos 30 días', '\\d+ llegaron', 'abiertas, por equipo'].filter((r) => !new RegExp(r).test(s.texto)).join(' / ')} | ${(s.texto.match(/.{0,40}(undefined|NaN|\bnull\b|Infinity|\[object).{0,40}/) || [''])[0]} | ancho ${s.ancho} | ${s.h1}`);
  ok((await tabs()) === 'Todas 54*, Por atender 7, En contacto 12, Cerradas 35' && (await filas()) === 23, `N2 las pestañas cuentan lo real y Todas lista lo abierto y las cuatro últimas cerradas: ${await tabs()} | ${await filas()}`);
  // the header: the funnel only narrows, and the team key filters the list (pressed again, it lets go)
  const emb = await v.p.evaluate(() => [...document.querySelectorAll('#app section *')].filter((x) => !x.children.length || x.localName === 'span').map((x) => x.textContent.trim()).join('|'));
  const ns = ['llegaron', 'contactadas', 'con propuesta', 'ganadas'].map((t) => Number((emb.match(new RegExp(`(\\d+)\\|? ?${t}`)) || [])[1]));
  ok(ns.every((n) => Number.isFinite(n)) && ns[0] >= ns[1] && ns[1] >= ns[2] && ns[2] >= ns[3], `N1b el embudo baja de una etapa a la siguiente: ${ns.join(' > ')}`);
  const clave = await v.p.evaluate(() => { const b = document.querySelector('#app [role="group"][aria-label="Abiertas por equipo"] button[data-eq]'); if (!b) return ''; b.click(); return b.dataset.eq; });
  await espera1(async () => (await v.p.evaluate(() => location.hash)).includes(clave) && (await tabs()) !== 'Todas 54*, Por atender 7, En contacto 12, Cerradas 35');
  const conEq = await tabs(), hashEq = await v.p.evaluate(() => location.hash), pres = await v.p.evaluate(() => (document.querySelector('#app [role="group"][aria-label="Abiertas por equipo"] button[aria-pressed="true"]') || {}).dataset?.eq || '');
  ok(clave && hashEq.includes(clave) && pres === clave && conEq !== 'Todas 54*, Por atender 7, En contacto 12, Cerradas 35', `N1c la clave de equipos filtra la lista: ${clave} | ${hashEq} | ${conEq}`);
  await v.p.evaluate((k) => document.querySelector(`#app [role="group"][aria-label="Abiertas por equipo"] button[data-eq="${k}"]`).click(), clave);
  await espera1(async () => (await tabs()) === 'Todas 54*, Por atender 7, En contacto 12, Cerradas 35');
  ok((await tabs()) === 'Todas 54*, Por atender 7, En contacto 12, Cerradas 35', `N1d otra vez, la suelta: ${await tabs()}`);
  // "Se está enfriando" opens the list of the ones not moving and brings it into view
  const conEnf = await v.p.evaluate(() => { const a = [...document.querySelectorAll('#app a')].find((x) => /^Se está enfriando/.test(x.textContent.trim())); if (!a) return false; a.click(); return true; });
  if (conEnf) { await v.espera('#/mensajes/enfriando'); await new Promise((r) => setTimeout(r, 900));
    const enf = await v.p.evaluate(() => ({ t: document.querySelector('#app main')?.innerText || document.body.innerText, y: scrollY }));
    ok(/Se está enfriando\s*\n?\s*\d+ sin movimiento hace más de 5 días/.test(enf.t) && enf.y > 200, `N1e "Se está enfriando" abre su lista y baja a ella: ${enf.y}`);
    await v.p.evaluate(() => { location.hash = '#/mensajes'; }); await v.espera('#/mensajes'); await espera1(async () => (await tabs()) === 'Todas 54*, Por atender 7, En contacto 12, Cerradas 35'); }
  else ok(false, 'N1e no está "Se está enfriando" en la cabeza');
  let f = await ficha(); const sel = await v.p.evaluate(() => (document.querySelector('#app [role="list"] [data-id][aria-current="true"]') || {}).dataset?.id || '');
  ok(sel && /Por atender|Sin respuesta/.test(f) && /La tiene/.test(f) && /Etapa/.test(f) && /Guardar/.test(f) && !SIN_SENTIDO.test(f), `N3 a la derecha, la primera de la lista, con quién la tiene y su etapa: ${f.slice(0, 120)}`);
  // the stage needs a few words: without them it says so and changes nothing
  await v.p.evaluate(() => { const s = document.querySelector('#app aside select[aria-label="Etapa"]'); s.value = 'contactado'; s.dispatchEvent(new Event('change', { bubbles: true })); });
  await tocar(v.p, 'aside button', 'Guardar'); await espera1(async () => /en pocas palabras/.test(await v.p.evaluate(() => (document.getElementById('aviso-r') || {}).textContent || '')));
  ok(/en pocas palabras/.test(await v.p.evaluate(() => (document.getElementById('aviso-r') || {}).textContent || '')) && abierta(sel).estado !== 'contactado', 'N4 sin unas palabras de en qué quedó, la etapa no cambia y lo dice');
  await v.p.evaluate(() => { const n = document.querySelector('#app aside [role="textbox"][aria-label="En qué quedó"]'); n.focus(); n.textContent = 'Le escribí por correo con precios.'; n.dispatchEvent(new InputEvent('input', { bubbles: true })); });
  await tocar(v.p, 'aside button', 'Guardar'); await espera1(async () => abierta(sel).estado === 'contactado'); await espera1(async () => /Por atender 6/.test(await tabs()));
  ok(abierta(sel).estado === 'contactado' && /Contactado/.test(await ficha()) && /Por atender 6/.test(await tabs()) && /En contacto 13/.test(await tabs()), `N5 con la nota, pasa a Contactado y cambia de grupo: ${await tabs()}`);
  ok((await v.p.evaluate(() => location.hash)) === `#/mensajes/c/${encodeURIComponent(sel)}` && (await v.p.evaluate(() => (document.querySelector('#app [role="list"] [data-id][aria-current="true"]') || {}).dataset?.id)) === sel, 'N5b y sigue abierta después del cambio');
  await v.p.evaluate((id) => { location.hash = '#/mensajes/encontacto/c/' + encodeURIComponent(id); }, sel); await v.espera(`#/mensajes/encontacto/c/${encodeURIComponent(sel)}`);
  await tocar(v.p, 'aside a[href="#cambiar"]'); await v.p.evaluate(() => { const s = document.querySelector('#app aside select[aria-label="A quién se la pasas"]'); s.value = 'luis'; s.dispatchEvent(new Event('change', { bubbles: true })); });
  // the card is painted again once the change is read back: the list of people is gone and the new owner shows
  await espera1(async () => abierta(sel).asignado === 'luis'); await espera1(async () => /Luis Quezada/.test(await ficha()) && !(await v.p.evaluate(() => !!document.querySelector('#app aside select[aria-label="A quién se la pasas"]'))));
  ok(abierta(sel).asignado === 'luis' && /Luis Quezada/.test(await ficha()), 'N6 Pasar a otra persona la cambia de dueño');
  await tocar(v.p, 'aside a[href="#valor"]'); await v.p.evaluate(() => { const i = document.querySelector('#app aside input[aria-label="Valor en pesos"]'); i.value = '12500'; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
  await espera1(async () => abierta(sel).valor === 12500); await espera1(async () => /12,500/.test(await ficha()));
  ok(abierta(sel).valor === 12500 && abierta(sel).valor_fijo === 1 && /12,500/.test(await ficha()) && /Lo puso el equipo/.test(await ficha()), 'N7 Cambiar el valor lo guarda como del equipo');
  await tocar(v.p, 'nav[aria-label="Estado"] a', 'Cerradas'); await v.espera('#/mensajes/cerradas'); ok((await filas()) === 35 && /Cerradas 35\*/.test(await tabs()), `N8 Cerradas las lista todas: ${await filas()}`);
  const elegirEq = (k) => v.p.evaluate((x) => { const s = document.querySelector('#app select[aria-label="Equipo"]'); s.value = x; s.dispatchEvent(new Event('change', { bubbles: true })); }, k);
  await elegirEq('eventos'); await v.espera('#/mensajes/cerradas/e/eventos');
  const temas = await v.p.evaluate(() => [...new Set([...document.querySelectorAll('#app [role="list"] [data-id]')].map((f) => f.children[3].innerText.trim()))].join());
  const apretado = await v.p.evaluate(() => { const s = document.querySelector('#app select[aria-label="Equipo"]'); return s ? s.options[s.selectedIndex].text.replace(/\s*\(\d+\)$/, '') : ''; });
  ok(temas === 'Eventos' && apretado === 'Eventos', `N9 el equipo Eventos deja solo lo suyo y se ve elegido: ${temas} | ${apretado}`);
  await elegirEq(''); await v.espera('#/mensajes/cerradas'); ok((await filas()) === 35, 'N10 Todos los equipos la suelta');
  ok(!(await v.p.evaluate(() => [...document.querySelectorAll('#app nav[aria-label="Qué muestra el panel"] a')].some((a) => /Por resolver/.test(a.textContent)))), 'N10b Por resolver ya no está en el panel de la derecha');
  await tocar(v.p, 'nav[aria-label="Estado"] a', 'Por resolver'); await v.espera('#/mensajes/resolver'); s = await v.lee();
  ok(/Por resolver/.test(s.texto) && (await filas()) > 0 && (await tabs()).indexOf('*') < 0, `N11 Por resolver lista lo que necesita a alguien: ${await filas()}`);
  await v.p.evaluate(() => { const s = document.querySelector('#app select[aria-label="Periodo de los mensajes"]'); s.value = '7'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await v.espera('#/mensajes/7/resolver'); s = await v.lee();
  ok(/Últimos 7 días/.test(s.h1) && !SIN_SENTIDO.test(s.texto), `N12 el periodo se elige en la lista del dispositivo: ${s.hash}`);
  const ab = await v.p.evaluate(() => { window.__abiertas = []; const o = window.open; window.open = (u) => { window.__abiertas.push(u); return null; }; return true; });
  await v.p.evaluate(() => { location.hash = '#/mensajes'; }); await v.espera('#/mensajes');
  const correo = db.prepare("SELECT id FROM conversaciones WHERE canal='correo' AND seguimiento=1 AND estado='' AND creada > ? ORDER BY creada DESC").get(momento('2026-12-16', '08:30') - 30 * 86400000);
  await v.p.evaluate((id) => { location.hash = '#/mensajes/c/' + encodeURIComponent(id); }, correo.id); await v.espera(`#/mensajes/c/${encodeURIComponent(correo.id)}`);
  // a message with a long link (Tito answers with OpenTable's) wraps inside the card instead of pushing it off the page
  const sale = await v.p.evaluate(() => { const as = document.querySelector('#app aside'), g = [...as.querySelectorAll('[class*="zf-b"]')].pop(), m = g.parentElement.cloneNode(true), pre = (g.className.match(/(\S+)-zf-b\b/) || [])[1];
    // Tito's side of the chat, as the card draws it: the same bubble with the "ours" variant
    m.className += ` ${pre}-zf-m-n`; const b = m.lastElementChild; b.className += ` ${pre}-zf-b-n`; m.firstElementChild.textContent = 'Tito'; g.parentElement.after(m); b.textContent = 'Cata de 4 vinos: https://www.opentable.com.mx/booking/experiences-availability?rid=1258120&restref=1258120&lang=es-MX&ot_source=Restaurant%20website&experienceId=842882';
    const r = as.getBoundingClientRect(); return [...as.querySelectorAll('*')].filter((x) => { const q = x.getBoundingClientRect(); return q.width && (q.right > r.right + 1 || q.left < r.left - 1); }).length + (document.documentElement.scrollWidth > innerWidth ? 100 : 0); });
  ok(sale === 0, `N12b una liga larga en un mensaje se parte dentro de la tarjeta: ${sale} cosas se salen`);
  // the reply: Claude writes it with what Tito knows, it is kept, and an email goes out in its own Gmail thread
  const caja = await v.p.evaluate(() => { const a = document.querySelector('#app aside [role="textbox"][aria-label="Respuesta"]'); return a ? a.dataset.ph : ''; });
  ok(caja === 'Escribe la respuesta o pídesela a Claude' && await v.p.evaluate(() => [...document.querySelectorAll('#app aside button')].some((b) => b.textContent.trim() === 'Copiar y abrir el correo')), `N13 la conversación trae su respuesta, que se escribe ahí, y el botón para el correo: ${caja}`);
  await tocar(v.p, 'aside button', 'Escribir con Claude'); await v.p.waitForFunction(() => /menú degustación tenemos carta/.test((document.querySelector('#app aside [role="textbox"][aria-label="Respuesta"]') || {}).innerText || ''), null, { timeout: 8000 }).catch(() => {});
  ok(/menú degustación tenemos carta/.test(await v.p.evaluate(() => document.querySelector('#app aside [role="textbox"][aria-label="Respuesta"]').innerText)) && /Otra versión/.test(await v.p.evaluate(() => document.querySelector('#app aside').innerText)), 'N13b Escribir con Claude pone la respuesta en la caja');
  await v.p.evaluate(() => { const a = document.querySelector('#app aside [role="textbox"][aria-label="Respuesta"]'); a.focus(); a.textContent = 'Hola: sí tenemos carta. Te esperamos.'; a.dispatchEvent(new InputEvent('input', { bubbles: true })); });
  await v.p.waitForFunction(() => /Guardada/.test(document.querySelector('#app aside').innerText), null, { timeout: 5000 }).catch(() => {});
  ok(envC.db.prepare('SELECT borrador FROM conversaciones WHERE id=?').get(correo.id).borrador === 'Hola: sí tenemos carta. Te esperamos.', 'N13c lo que se cambia se guarda solo');
  await tocar(v.p, 'aside button', 'Copiar y abrir el correo'); const abiertas = await v.p.evaluate(() => window.__abiertas);
  ok(abiertas.length === 1 && /accounts\.google\.com\/AccountChooser\?Email=bodega\.dosbuhos/.test(abiertas[0]), `N13d el correo se abre en su hilo de Gmail, con la respuesta copiada: ${abiertas.join(' ').slice(0, 80)}`);
  // with bodega@ allowed to send, an email conversation is answered from Pulso, after a second tap naming who it goes to
  envC.db.prepare("UPDATE cuentas_correo SET alcance='https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send'").run();
  const cid = correo.id; envC.db.prepare("UPDATE conversaciones SET estado='' WHERE id=?").run(cid);
  await v.p.evaluate((id) => { location.hash = '#/mensajes/c/' + encodeURIComponent(id); }, cid); await v.p.reload(); await espera1(async () => /Enviar por correo/.test(await ficha()));
  ok(/Enviar por correo/.test(await ficha()) && /Abrir el correo/.test(await ficha()), `N13f con permiso de enviar, el correo se contesta desde Pulso: ${(await ficha()).slice(0, 300).replace(/\S+@\S+/g, '@')} ${JSON.stringify(envC.db.prepare('SELECT instr(contacto, char(64)) > 0 AS e FROM conversaciones WHERE id=?').get(cid))}`);
  await tocar(v.p, 'aside button', 'Enviar por correo');
  const conf = await v.p.evaluate(() => [...document.querySelectorAll('#app aside button')].map((b) => b.textContent.trim()).find((t) => /^Confirmar: enviar a /.test(t)) || '');
  ok(/^Confirmar: enviar a \S+@\S+$/.test(conf) && enviados.length === 0, `N13g el primer toque pide confirmar y dice a quién: ${conf.replace(/\S+@\S+/, '@')}`);
  await v.p.evaluate(() => [...document.querySelectorAll('#app aside button')].find((b) => /^Confirmar: enviar a /.test(b.textContent.trim()))?.click());
  await espera1(async () => enviados.length === 1); await espera1(async () => /Enviado a/.test(await v.p.evaluate(() => (document.getElementById('aviso-r') || {}).textContent || '')));
  ok(enviados.length === 1 && enviados[0].id === cid && enviados[0].texto.length > 5 && abierta(cid).estado === 'contactado', 'N13h el segundo toque lo manda con el texto de la caja y queda Contactado');
  envC.db.prepare("UPDATE cuentas_correo SET alcance=''").run();
  // an Instagram lead is answered in Instagram, even when the person left an email with Tito
  const ig = await v.p.evaluate(() => { const f = [...document.querySelectorAll('#app [role="list"] [data-id]')].find((x) => /Instagram/.test(x.innerText)); return f ? f.dataset.id : ''; });
  await v.p.evaluate((id) => { location.hash = '#/mensajes/c/' + encodeURIComponent(id); }, ig); await espera1(async () => /por Instagram/.test(await ficha()));
  // (Eric, 20 Dec 2026) it always offers "Enviar por Instagram"; this one isn't tied to its person on Meta, so the button
  // is grey, "Copiar y abrir Instagram" is the second one, and the note says why
  const prim = await v.p.evaluate(() => { const b = [...document.querySelectorAll('#app aside button')].find((x) => /\bbt-p\b|-bt-p\b/.test(x.className));
    const otros = [...document.querySelectorAll('#app aside button')].map((x) => x.textContent.trim());
    return b ? `${b.textContent.trim()}|${b.disabled}|${otros.includes('Copiar y abrir Instagram')}|${/antes de conectar Instagram/.test(document.querySelector('#app aside').innerText)}` : ''; });
  ok(prim === 'Enviar por Instagram|true|true|true', `N13e una de Instagram ofrece Enviar por Instagram (gris si no se puede) y Copiar y abrir: ${prim} ${(await ficha()).slice(0, 60)}`);
  for (const [b, ruta, dice] of [['Equipos', '#/mensajes/equipos', /Por equipo/], ['Tito', '#/mensajes/tito', /Cómo contestó/]]) { await tocar(v.p, 'nav[aria-label="Vistas"] a', b); await v.espera(ruta); const y = await v.lee();
    ok(y.hash === ruta && dice.test(y.texto) && !/undefined|NaN|\bnull\b/.test(y.texto) && y.ancho <= 1440, `N14 ${b} abre su página en la app nueva, con lo real: ${y.hash} | ${y.ancho} | ${(y.texto.match(/.{0,40}(undefined|NaN|\bnull\b).{0,40}/) || [''])[0]} | ${y.texto.replace(/\s+/g, ' ').slice(0, 120)}`); await v.p.evaluate(() => { location.hash = '#/mensajes'; }); await v.espera('#/mensajes'); }
  await tocar(v.p, 'button', 'Agregar un cliente'); const hoja = await v.p.evaluate(() => !!document.querySelector('form[aria-label="Agregar un cliente"]')); await v.p.evaluate(() => document.getElementById('nueva-c')?.remove());
  ok(hoja, 'N14b "Agregar un cliente" abre su hoja aquí, no la versión anterior');
  await tocar(v.p, 'nav[aria-label="Secciones"] a', 'Reservas'); await v.espera('#/reservas'); await tocar(v.p, 'nav[aria-label="Secciones"] a', 'Mensajes'); await v.espera('#/mensajes'); s = await v.lee();
  ok(s.clase === 's-mensajes v-mensajes', `N15 de Mensajes a Reservas y de vuelta: ${s.clase}`);
  // Eric, 16 Dec: the newest first, a filter that changes the list where it is, an order to pick, any row opens
  await v.p.evaluate(() => { location.hash = '#/mensajes/poratender'; }); await v.espera('#/mensajes/poratender');
  const fechas = () => v.p.evaluate(() => [...document.querySelectorAll('#app [role="list"] [data-id]')].map((f) => f.children[0].innerText.split('\n')[0]));
  const f0 = await fechas(); ok(['Hoy', 'Ayer'].includes(f0[0]) || /^\d+ [a-z]{3}$/.test(f0[0]), `N16b fechas sin día de la semana, la más nueva arriba: ${f0.join(', ')}`);
  await v.p.evaluate(() => { const s = document.querySelector('#app select[aria-label="Orden de la lista"]'); s.value = 'antiguas'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await v.espera('#/mensajes/poratender/antiguas');
  const f1 = await fechas(); ok(f1.length === f0.length && f1[0] === f0[f0.length - 1], `N16c Antiguas primero invierte la lista: ${f1.slice(0, 2).join(', ')}`);
  await v.p.evaluate(() => { location.hash = '#/mensajes'; }); await v.espera('#/mensajes');
  const y1 = await v.p.evaluate(() => { scrollTo(0, 600); return Math.round(scrollY); }); await v.p.evaluate(() => { const s = document.querySelector('#app select[aria-label="Equipo"]'); s.value = 'visitas'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await v.espera('#/mensajes/e/visitas');
  ok((await v.lee()).y === y1 && y1 > 0, `N16d un equipo cambia la lista sin subir la página: ${(await v.lee()).y} de ${y1}`);
  await v.p.evaluate(() => { location.hash = '#/mensajes/cerradas'; }); await v.espera('#/mensajes/cerradas');
  const conArroba = await v.p.evaluate(() => { const f = [...document.querySelectorAll('#app [role="list"] [data-id]')].find((x) => x.dataset.id.includes('@')); if (f) f.children[2].click(); return f ? f.dataset.id : ''; });
  await v.espera(`#/mensajes/cerradas/c/${encodeURIComponent(conArroba)}`);
  ok(conArroba && await v.p.evaluate((id) => (document.querySelector('#app [role="list"] [data-id][aria-current="true"]') || {}).dataset?.id === id, conArroba) && await v.p.evaluate(() => getComputedStyle(document.querySelector('#app [role="list"] [data-id]')).cursor === 'pointer'), `N16e una conversación de Instagram (su id lleva "@") se abre, y el renglón muestra la mano: ${conArroba}`);
  ok(!v.errores.length, `N16 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }
{ envC = envConv(momento('2026-12-16', '08:30')); const v = await abrir({ cuando: momento('2026-12-16', '08:30'), ancho: 1440, como: 'anfitrion', ruta: '#/mensajes' }); rellena = true; await v.espera('#/mensajes'); const s = await v.lee();
  const f = await v.p.evaluate(() => (document.querySelector('#app aside[aria-label^="Conversación"]') || {}).innerText || '');
  const valores = await v.p.evaluate(() => [...document.querySelectorAll('#app [role="list"] [data-id]')].map((x) => x.children[5].innerText.trim()).filter((t) => t !== '–').length);
  ok(s.clase === 's-mensajes v-mensajes' && !/\$/.test(s.texto) && !/En juego/.test(s.texto) && valores === 0 && !/Valor/.test(f), `N17 un anfitrión ve los mensajes sin dinero: ${s.clase} | ${valores}`);
  ok(!v.errores.length, `N18 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }
{ envC = envConv(momento('2026-12-16', '08:30')); const v = await abrir({ cuando: momento('2026-12-16', '08:30'), ancho: 390, ruta: '#/mensajes' }); rellena = true; await v.espera('#/mensajes'); let s = await v.lee(); await v.foto('mensajes-tel');
  const chicos = () => v.p.evaluate(() => [...document.querySelectorAll('#app main a, #app main button, #app section[role="dialog"] a, #app section[role="dialog"] button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.height < 44 || r.width < 44); }).map((e) => e.textContent.trim().slice(0, 20) || e.getAttribute('aria-label')).join(' | '));
  ok(s.clase === 's-mensajes v-tel-mensajes' && s.ancho <= 390 && !(await v.p.evaluate(() => !!document.querySelector('#app button[aria-label="Buscar por nombre o tema"]'))) && !/Filtrar/.test(s.texto) && (await barra(v)) === BARRA && !(await chicos()), `N19 en el teléfono, la lista sin Buscar ni Filtrar, blancos de 44 px, la barra abajo: ${s.clase} | ${await chicos()}`);
  await tocar(v.p, 'a[href="#porresolver"]'); await v.espera('#/mensajes/resolver'); s = await v.lee(); ok(/Por resolver/.test(s.texto) && !/a\[href="#porresolver"\]/.test(s.texto), `N20 Por resolver abre lo que necesita a alguien: ${s.hash}`);
  await tocar(v.p, 'nav[aria-label="Etapa"] a', 'Todas'); await v.espera('#/mensajes');
  const y0 = await v.p.evaluate(() => { scrollTo(0, 900); return Math.round(scrollY); }); const id = await v.p.evaluate(() => { const a = document.querySelector('#app [data-id] a'); a.click(); return a.closest('[data-id]').dataset.id; });
  await v.espera(`#/mensajes/c/${encodeURIComponent(id)}`); s = await v.lee(); await v.foto('conversacion-tel');
  ok(s.clase === 's-mensajes v-tel-conversacion' && /La tiene/.test(s.texto) && /Guardar/.test(s.texto) && s.ancho <= 390 && !(await chicos()), `N21 tocar una conversación abre su hoja: ${s.clase} | ${await chicos()}`);
  await tocar(v.p, 'button[aria-label="Cerrar"]'); await v.espera('#/mensajes'); s = await v.lee(); ok(s.clase === 's-mensajes v-tel-mensajes' && s.y === y0, `N22 Cerrar vuelve a la lista donde estaba: ${s.y} de ${y0}`);
  await v.p.evaluate(() => [...document.querySelectorAll('#app button')].find((b) => /^Cerradas/.test(b.textContent.trim())).click()); await v.espera('#/mensajes/cerradas'); s = await v.lee(); ok(/Cerradas en estos 30 días/.test(s.texto), `N23 Cerradas se abre en el teléfono: ${s.hash}`);
  ok(!v.errores.length, `N24 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }

// ---- O. The day's list: its tabs, the visit types and the computer's service summary. Saturday 28 Nov 2026, 14:30. ----
{ const v = await abrir({ cuando: momento('2026-11-28', '14:30'), ancho: 1440 }); await v.espera(''); let s = await v.lee();
  const tabsD = () => v.p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#app nav[aria-label="Estado"] a')].map((a) => [a.firstChild.textContent.trim(), Number(a.querySelector('span').textContent)])));
  const vista = () => v.p.evaluate(() => ({ filas: document.querySelectorAll('#app [role="list"] [data-id]').length, grupos: [...document.querySelectorAll('#app [role="list"] h3')].map((h) => h.firstChild.textContent.trim()),
    ahora: !!document.querySelector('#app [role="list"] [class*="ahora"]') || /Ahora, \d/.test(document.querySelector('#app [role="list"]').innerText), actual: (document.querySelector('#app nav[aria-label="Estado"] a[aria-current]') || document.querySelector('#app nav[aria-label="Estado"] a')).firstChild.textContent.trim() }));
  const t0 = await tabsD(), v0 = await vista();
  ok(s.clase === 's-reservas v-reservas' && v0.filas === t0['Todas'] && v0.grupos.includes('En mesa') && v0.grupos.includes('Ya atendidas'), `O1 Todas, como se dibujó: ${JSON.stringify(t0)} | ${v0.filas} renglones`);
  const tab = async (t, h) => { await tocar(v.p, 'nav[aria-label="Estado"] a', t); await v.espera(`#/reservas/2026-11-28/t/${h}`); return vista(); };
  let x = await tab('Por llegar', 'porllegar'); ok(x.filas === t0['Por llegar'] && !x.grupos.includes('En mesa') && !x.grupos.includes('Ya atendidas') && x.ahora && x.actual === 'Por llegar', `O2 Por llegar deja solo lo que falta por llegar, con la línea de ahora: ${x.filas} | ${x.grupos}`);
  x = await tab('En mesa', 'enmesa'); ok(x.filas === t0['En mesa'] && x.grupos.join() === 'En mesa' && !x.ahora, `O3 En mesa: ${x.filas} | ${x.grupos}`);
  x = await tab('Atendidas', 'atendidas'); ok(x.filas === t0['Atendidas'] && x.grupos.join() === 'Ya atendidas', `O4 Atendidas: ${x.filas} | ${x.grupos}`);
  x = await tab('Canceladas', 'canceladas'); s = await v.lee(); ok(x.filas === t0['Canceladas'] && x.grupos.join() === 'Canceladas' && !/undefined|NaN/.test(s.texto), `O5 Canceladas lista las canceladas: ${x.filas} | ${x.grupos}`);
  await tocar(v.p, 'nav[aria-label="Estado"] a', 'Todas'); await v.espera('#/reservas/2026-11-28'); x = await vista(); ok(x.filas === v0.filas, 'O6 y Todas las vuelve a mostrar todas');
  // a visit type: only those, counted; pressed again, it lets go
  const tipo = await v.p.evaluate(() => { const b = [...document.querySelectorAll('#app [aria-label="Filtrar por a qué vienen"] button')].find((x) => Number(x.querySelector('.tipo-v, span:last-child').textContent) > 0) || document.querySelector('#app [aria-label="Filtrar por a qué vienen"] button'); return [b.dataset.tipo, b.children[1].textContent.trim()]; });
  await v.p.evaluate((k) => document.querySelector(`#app [aria-label="Filtrar por a qué vienen"] button[data-tipo="${k}"]`).click(), tipo[0]); await v.espera(`#/reservas/2026-11-28/v/${tipo[0]}`);
  const vienen = await v.p.evaluate(() => [...new Set([...document.querySelectorAll('#app [role="list"] [data-id]')].map((f) => f.children[4].innerText.trim()))]);
  const t1 = await tabsD(), apretado = await v.p.evaluate(() => [...document.querySelectorAll('#app [aria-label="Filtrar por a qué vienen"] button')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.tipo).join());
  ok(vienen.length <= 1 && (vienen.length === 0 || vienen[0].startsWith(tipo[1].split(' ')[0])) && t1['Todas'] <= t0['Todas'] && apretado === tipo[0], `O7 ${tipo[1]} deja solo esas visitas y se ve apretado: ${vienen.join()} | ${t1['Todas']} de ${t0['Todas']}`);
  await v.p.evaluate((k) => document.querySelector(`#app [aria-label="Filtrar por a qué vienen"] button[data-tipo="${k}"]`).click(), tipo[0]); await v.espera('#/reservas/2026-11-28'); ok((await vista()).filas === v0.filas, 'O8 apretado otra vez, se suelta');
  // the service summary opens in the panel and closes with its X
  await tocar(v.p, 'a[href="#resumen"]'); await v.espera('#/reservas/2026-11-28/resumen');
  const panel = await v.p.evaluate(() => { const a = document.querySelector('#app aside[aria-label="Resumen de servicio"]'); return a ? a.innerText.replace(/\s+/g, ' ') : ''; });
  ok(/personas esperadas/.test(panel) && /Cuándo llegan los que reservaron/.test(panel) && !/undefined|NaN/.test(panel) && await v.p.evaluate(() => !!document.querySelector('#app a[href="#resumen"][aria-current]')), `O9 Resumen de servicio se abre en el panel: ${panel.slice(0, 80)}`);
  // on the computer: the folded groups open with their people (this panel has no Mandar al equipo or Imprimir)
  const pl = await v.p.evaluate(() => { const b = document.querySelector('#app aside .br-pl'); if (!b) return 'sin grupos plegados'; b.click(); const g = b.closest('.br-g');
    return `${b.getAttribute('aria-expanded')}|${(g.querySelector('.br-abierto') || {}).innerText || ''}`; });
  ok(pl === 'sin grupos plegados' || (/^true\|./.test(pl) && !/undefined/.test(pl)), `O9a un grupo plegado se abre con su gente: ${pl.slice(0, 60)}`);
  await tocar(v.p, 'aside button[aria-label="Cerrar"]'); await v.espera('#/reservas/2026-11-28'); ok(await v.p.evaluate(() => !document.querySelector('#app aside[aria-label="Resumen de servicio"]')), 'O10 y se cierra con su X');
  ok(!v.errores.length, `O11 sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }
{ const v = await abrir({ cuando: momento('2026-11-28', '14:30'), ancho: 390 }); await v.espera(''); let s = await v.lee();
  const n = () => v.p.evaluate(() => document.querySelectorAll('#app [role="list"] [data-id]').length);
  ok(!(await v.p.evaluate(() => !!document.querySelector('#app button[aria-label="Buscar huésped"], #app [aria-label="Cómo verlas"]'))) && await v.p.evaluate(() => !!document.querySelector('#app select[aria-label="A qué vienen"]')), 'O12 en el teléfono, sin Buscar ni Lista/Mesas, y Filtrar elige a qué vienen');
  const todas = await n(); await tocar(v.p, 'nav[aria-label="Estado"] a', 'En mesa'); await v.espera('#/reservas/2026-11-28/t/enmesa'); const enMesa = await n();
  ok(enMesa < todas && /En mesa/.test((await v.lee()).texto), `O13 En mesa en el teléfono: ${enMesa} de ${todas}`);
  await tocar(v.p, 'nav[aria-label="Estado"] a', 'Todas'); await v.espera('#/reservas/2026-11-28');
  await v.p.evaluate(() => [...document.querySelectorAll('#app button')].find((b) => /^Ya atendidas/.test(b.textContent.trim())).click()); await v.espera('#/reservas/2026-11-28/t/atendidas'); s = await v.lee();
  ok(/Ya atendidas/.test(s.texto) && (await n()) > 0, `O14 Ya atendidas se abre en el teléfono: ${await n()}`);
  await v.p.evaluate(() => { const s = document.querySelector('#app select[aria-label="A qué vienen"]'); s.value = 'restaurante'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await v.espera('#/reservas/2026-11-28/t/atendidas/v/restaurante');
  ok(await v.p.evaluate(() => [...document.querySelectorAll('#app main button')].some((b) => b.textContent.trim() === 'Restaurante')), 'O15 Filtrar dice lo que eligió');
  ok((await v.lee()).ancho <= 390 && !v.errores.length, `O16 sin errores ni nada más ancho que el teléfono: ${v.errores.join(' | ')}`); await v.cerrar(); }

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

// ---------- P: a no-login list link opens this same page, set to its list (src/lista-publica.js listaApp) ----------
{ const espera1 = async (f) => { for (let i = 0; i < 40; i++) { if (await f()) return true; await new Promise((r) => setTimeout(r, 100)); } return false; };
for (const ancho of [1440, 390]) { const LISTA = { titulo: 'Eventos', equipo: 'eventos', persona: '', gente: ['Luis Quezada', 'Melanie Harris'], vence: '2027-02-14' };
  const v = await abrir({ cuando: momento('2026-12-16', '13:00'), ancho, ruta: '#/reservas', lista: LISTA }); await v.espera('#/mensajes'); let s = await v.lee();
  const caja = await v.p.evaluate(() => (document.getElementById('quien-lista') || {}).innerText || '');
  ok((await v.p.evaluate(() => [...document.querySelectorAll('#app a, #app button')].some((a) => a.textContent.trim() === 'Eventos'))) && !/Tito resolvió solo|Lo que llegó cada semana/.test(s.texto) && !(await v.p.evaluate(() => !!document.querySelector('#app nav[aria-label="Secciones"], #app [aria-label="Filtrar por equipo"]'))) && /¿Quién eres\?/.test(caja) && /Luis Quezada/.test(caja) && s.ancho <= ancho,
    `P1 (${ancho}) la liga abre la lista en la página nueva, con su nombre, sin otras secciones ni equipos, y pregunta quién eres: ${s.hash} | ${s.h1} | ancho ${s.ancho} | ${/Tito resolvió solo|Lo que llegó cada semana/.test(s.texto) ? 'Tito' : ''}`);
  await v.p.evaluate(() => [...document.querySelectorAll('#quien-lista button')].find((b) => b.textContent.trim() === 'Melanie Harris').click());
  ok(/Eres Melanie Harris/.test(await v.p.evaluate(() => document.getElementById('quien-lista').innerText)), `P2 (${ancho}) el nombre queda en este teléfono`);
  const fila = await v.p.evaluate(() => (document.querySelector('#app [role="list"] [data-id]') || {}).dataset?.id || '');
  if (fila) { await v.p.evaluate((id) => { location.hash = '#/mensajes/c/' + encodeURIComponent(id); }, fila); await espera1(async () => /Guardar/.test(await v.p.evaluate(() => document.getElementById('app').innerText)));
    await v.p.evaluate(() => { const s = document.querySelector('#app [aria-label="Etapa"]'); if (s) { s.value = 'contactado'; s.dispatchEvent(new Event('change', { bubbles: true })); } const n = document.querySelector('#app [role="textbox"][aria-label="En qué quedó"]'); if (n) { n.focus(); n.textContent = 'Le escribí con fechas.'; n.dispatchEvent(new InputEvent('input', { bubbles: true })); } });
    cuerpoVisto = null; await tocar(v.p, 'button', 'Guardar'); await espera1(async () => !!cuerpoVisto);
    ok(cuerpoVisto && cuerpoVisto.quien === 'Melanie Harris' && cuerpoVisto.id === fila, `P3 (${ancho}) cada cambio lleva el nombre elegido: ${JSON.stringify(cuerpoVisto || {}).slice(0, 80)}`); }
  ok(!v.errores.length, `P4 (${ancho}) sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); } }

// ---------- PR: Programas, the fifth section (17 Dec 2026; its second pass the same day) ----------
for (const [ancho, como] of [[1440, 'duena'], [390, 'duena'], [1440, 'anfitrion']]) {
  const v = await abrir({ cuando: momento('2026-12-17', '11:00'), ancho, como, ruta: '#/programas' }); await v.espera('#/programas'); let s = await v.lee();
  const nav = await v.p.evaluate(() => [...document.querySelectorAll('#app nav[aria-label="Secciones"] a')].map((a) => `${a.textContent.trim()}${a.getAttribute('aria-current') ? '*' : ''}`).join('|'));
  const letra = await v.p.evaluate(() => ({ nav: getComputedStyle(document.querySelector('#app nav[aria-label="Secciones"] a')).fontFamily, h1: getComputedStyle(document.querySelector('#app h1')).fontFamily }));
  const pest0 = await v.p.evaluate(() => { const a = document.querySelector('#app [data-pestana][aria-current]'); return a ? a.dataset.pestana : ''; });
  ok(s.clase === 's-programas v-programas' && /Programas\*/.test(nav) && /Reseñas/.test(nav) && /Catas Contrapunto/.test(s.texto) && /Tarjeta VIP San Miguel/.test(s.texto) && pest0 === 'programados' && !/Experiencias para diciembre/.test(s.texto) && /Programas de diciembre/.test(s.h1) && s.ancho <= ancho,
    `PR1 (${ancho} ${como}) la página abre en Programados, con Programas marcado en las secciones: ${nav} | ${s.h1} | ${pest0} | ancho ${s.ancho}`);
  ok(/^Archivo/.test(letra.nav) && /Bodoni/.test(letra.h1), `PR2 (${ancho} ${como}) con la letra del resto de la app: ${letra.nav.slice(0, 20)} | ${letra.h1.slice(0, 20)}`);
  // the band (V9, Eric 18 Dec 2026): twelve month tabs, five figures (four without money; tours and the restaurant apart since 19 Dec), the month day by day with the
  // programs on their days (names on a computer, the list's letters on a phone), and the list's letters before each program
  const b9 = await v.p.evaluate(() => { const cal = document.querySelector('#app [data-calendario]'), dias = cal ? [...cal.querySelectorAll('[data-cal-dia]:not(.titulo-b)')] : [];
    const tabs = [...document.querySelectorAll('#app nav[aria-label="Meses"] a')], vie = dias.filter((a) => new Date(`${a.dataset.calDia}T12:00:00Z`).getUTCDay() === 5 && a.dataset.calDia > '2026-12-17' && !/Cerrado/.test(a.textContent));
    const fila = [...document.querySelectorAll('#app [data-llave^="p/"]')].find((x) => /Catas Contrapunto/.test(x.textContent));
    return { dias: dias.length, hoy: !!cal && !!cal.querySelector('[data-cal-dia="2026-12-17"]'), navidad: ((cal && cal.querySelector('[data-cal-dia="2026-12-25"]')) || {}).textContent || '', cifras: document.querySelector('#app [data-cifras]') ? document.querySelector('#app [data-cifras]').children.length : 0,
      tabs: tabs.length, actual: (tabs.find((a) => a.getAttribute('aria-current')) || {}).textContent || '', vie: vie.map((a) => a.textContent.replace(/\s+/g, ' ').trim()).slice(0, 2),
      letras: fila ? (fila.querySelector('[aria-hidden="true"]') || {}).textContent || '' : '', nota: (document.querySelector('#app [data-nota-mes]') || {}).textContent || '' }; });
  ok(b9.dias >= 20 && b9.hoy && b9.cifras === (como === 'anfitrion' ? 4 : 5) && b9.tabs === 12 && b9.actual.trim() === 'Dic' && b9.letras === 'CC'
    && b9.vie.length && b9.vie.every((t) => /CC/.test(t)) && b9.nota.trim().length > 20 && /Cerrado/.test(b9.navidad) && /Navidad/.test(b9.navidad) && !/CC/.test(b9.navidad),
    `PR11 (${ancho} ${como}) la banda: 12 meses, ${b9.cifras} cifras, ${b9.dias} días con los programas en sus días, y sus letras en la lista; Navidad cerrado: ${b9.letras} | ${b9.vie.join(' / ')} | ${b9.navidad.replace(/\s+/g, ' ').trim()} | ${b9.nota.slice(0, 60)}`);
  // its links go where they say: a month tab (on the phone, where they are the band's own) and a day of the calendar
  { const tab = ancho < 700 ? '#app [data-meses] a[data-mes-tab="2027-01"]' : '#app nav[aria-label="Meses"] a[data-mes="2027-01"]';
    await v.p.evaluate((x) => document.querySelector(x).click(), tab); await v.p.waitForFunction(() => location.hash === '#/programas/2027-01', null, { timeout: 5000 }).catch(() => {});
    const h1 = await v.p.evaluate(() => location.hash);
    await v.p.evaluate(() => { location.hash = '#/programas'; }); await v.espera('#/programas'); await new Promise((r) => setTimeout(r, 500));
    // a day opens its summary (V10): on the right of the calendar on a computer, in a sheet on a phone; it reads the day's
    // bookings by time, and its button opens the day in Reservas
    await v.p.evaluate(() => document.querySelector('#app [data-cal-dia="2026-12-19"]').click());
    await v.p.waitForFunction(() => { const c = document.querySelector('#dia-p [data-resumen-dia], #app [data-dia-panel] [data-resumen-dia]'); return c && c.dataset.resumenDia === '2026-12-19' && !/Cargando/.test(c.textContent); }, null, { timeout: 6000 }).catch(() => {});
    const rd = await v.p.evaluate(() => { const c = document.querySelector('#dia-p [data-resumen-dia], #app [data-dia-panel] [data-resumen-dia]'); return { hoja: !!document.getElementById('dia-p'), t: c ? c.innerText.replace(/\s+/g, ' ') : '', hash: location.hash,
      pulsado: (() => { const b = document.querySelector('#app [data-cal-dia="2026-12-19"]'); return b ? b.getAttribute('aria-pressed') : ''; })() }; });
    await v.p.evaluate(() => [...document.querySelectorAll('#dia-p a, #app [data-dia-panel] a')].find((a) => /Abrir el día en Reservas/.test(a.textContent)).click());
    await v.p.waitForFunction(() => location.hash === '#/reservas/2026-12-19', null, { timeout: 5000 }).catch(() => {});
    const h2 = await v.p.evaluate(() => location.hash);
    ok(h1 === '#/programas/2027-01' && rd.hash === '#/programas' && /Sábado 19 de diciembre/.test(rd.t) && /Recorridos y catas/.test(rd.t) && /Restaurante/.test(rd.t) && /La cocina: \d+ de \d+ que puede atender/.test(rd.t) && /Reservaciones/.test(rd.t) && /\d{1,2}:\d{2}|Nada reservado todavía/.test(rd.t) && !/Cargando|No se pudieron/.test(rd.t)
      && rd.hoja === (ancho < 700) && (ancho < 700 || rd.pulsado === 'true') && h2 === '#/reservas/2026-12-19' && !(await v.p.evaluate(() => !!document.getElementById('dia-p'))),
      `PR13 (${ancho} ${como}) un mes lleva a su mes; un día abre su resumen (${ancho < 700 ? 'hoja' : 'panel'}) y de ahí a Reservas: ${h1} | ${rd.t.slice(0, 110)} | ${h2}`);
    // «Ver las ideas de diciembre» (Eric: "it doesn't take me anywhere"): the Ideas tab, and the page goes down to the list
    await v.p.evaluate(() => { location.hash = '#/programas'; }); await v.espera('#/programas'); await new Promise((r) => setTimeout(r, 600)); await v.p.evaluate(() => scrollTo(0, 0));
    await v.p.evaluate(() => document.querySelector('#app [data-cal-dia="2026-12-18"]').click());
    await v.p.waitForFunction(() => !!document.querySelector('#dia-p [data-a-lista], #app [data-dia-panel] [data-a-lista]'), null, { timeout: 6000 }).catch(() => {});
    await v.p.evaluate(() => document.querySelector('#dia-p [data-a-lista], #app [data-dia-panel] [data-a-lista]').click());
    await v.p.waitForFunction(() => location.hash === '#/programas/ideas', null, { timeout: 5000 }).catch(() => {}); await new Promise((r) => setTimeout(r, 1500));
    const vista = await v.p.evaluate(() => { const l = document.querySelector('#app main section[aria-label="Programas"]'), t = l ? l.getBoundingClientRect().top : 9999; return { hash: location.hash, t: Math.round(t), y: Math.round(scrollY), pest: (document.querySelector('#app [data-pestana][aria-current]') || {}).dataset?.pestana }; });
    ok(vista.hash === '#/programas/ideas' && vista.pest === 'ideas' && vista.y > 300 && vista.t > -40 && vista.t < 200, `PR19 (${ancho} ${como}) «Ver las ideas» abre Ideas y baja a la lista: ${JSON.stringify(vista)}`);
    // the kitchen's capacity (Eric: "a little asterisk there that we can click on and shows how you got the estimate")
    await v.p.evaluate(() => { location.hash = '#/programas'; }); await v.espera('#/programas'); await new Promise((r) => setTimeout(r, 600));
    if (ancho < 700) { await v.p.evaluate(() => document.querySelector('#app [data-cal-dia="2026-12-19"]').click()); await v.p.waitForSelector('#dia-p [data-capacidad]', { timeout: 6000 }).catch(() => {}); }
    await v.p.evaluate(() => document.querySelector('#dia-p [data-capacidad], #app [data-dia-panel] [data-capacidad]').click());
    await v.p.waitForSelector('#capacidad-p [role="dialog"]', { timeout: 4000 }).catch(() => {});
    const capT = await v.p.evaluate(() => { const c = document.querySelector('#capacidad-p'); return c ? c.innerText.replace(/\s+/g, ' ') : ''; });
    // the legend is folded (Eric, 19 Dec 2026): it is there, closed until opened
    const leyenda = await v.p.evaluate(() => { const c = document.querySelector('#app [data-calendario]'), l = c && c.querySelector('details[data-leyenda]'); return l && !l.open ? c.textContent : ''; });
    ok(/Lo que puede atender la cocina/.test(capT) && /150 personas al día/.test(capT) && /Cómo se calculó/.test(capT) && /lavaloza/.test(capT) && (como === 'anfitrion' ? !/Revisar con Claude/.test(capT) : /Revisar con Claude/.test(capT)) && /la cocina, que puede atender unas 150 personas al día/.test(leyenda.replace(/\s+/g, ' ')),
      `PR20 (${ancho} ${como}) el asterisco abre cómo se estimó lo que puede atender la cocina (150 al día), con Claude para revisarlo: ${capT.slice(0, 90)}`);
    await v.p.evaluate(() => document.querySelector('#capacidad-p [data-cerrar-cap]').click()); await v.p.evaluate(() => document.getElementById('dia-p')?.remove());
    await v.p.evaluate(() => { location.hash = '#/programas'; }); await v.espera('#/programas'); await new Promise((r) => setTimeout(r, 600)); }
  const aIdeas = async () => { await v.p.evaluate(() => [...document.querySelectorAll('#app [data-pestana="ideas"]')].pop().click()); await v.p.waitForFunction(() => /\/ideas$/.test(location.hash) && document.querySelector('#app [data-llave^="s/"]'), null, { timeout: 6000 }).catch(() => {}); await new Promise((r) => setTimeout(r, 500)); };
  const abre = async (sel) => { await v.p.evaluate((x) => document.querySelector(`#app [data-llave^="${x}"]`).click(), sel); await new Promise((r) => setTimeout(r, 900));
    return v.p.evaluate(() => { const f = document.querySelector('#ficha-p [data-ficha]') || document.querySelector('#app aside [data-ficha]'); return f ? f.innerText.replace(/\s+/g, ' ') : ''; }); };
  const boton = (t) => v.p.evaluate((x) => { const b = [...document.querySelectorAll('#ficha-p [data-accion], #app aside [data-accion]')].find((e) => e.textContent.trim() === x); if (!b) return false; b.click(); return true; }, t);
  if (como === 'anfitrion') {
    await aIdeas(); const ficha = await abre('s/');
    ok(!(await v.p.evaluate(() => !!document.querySelector('#app [data-nuevo], #app [data-proponer], [data-accion="programar"]'))) && !/en descuentos|\$\d|Precio por persona/.test(s.texto + ficha) && /La experiencia/.test(ficha),
      `PR3 (${ancho}) un anfitrión ve los programas y las ideas sin crear, programar ni dinero`);
  } else {
    ok(await v.p.evaluate(() => !!document.querySelector('#app [data-nuevo]') && !!document.querySelector('#app [data-proponer]')), `PR3 (${ancho}) la dueña puede crear y pedir ideas a Claude`);
    // an experience suggested for the month: its card, then Programar makes it a program of the month, with its goal
    await aIdeas();
    const t0 = await v.p.evaluate(() => document.querySelector('#app [data-llave^="s/"] .c-n, #app a[data-llave^="s/"] > span:nth-child(2)').textContent.trim());
    let ficha = await abre('s/');
    ok(ficha.includes(t0) && /Programar/.test(ficha) && /Descartar/.test(ficha) && /Lo que puede traer/.test(ficha) && /Con quién/.test(ficha) && /Cómo se da a conocer/.test(ficha),
      `PR4 (${ancho}) una experiencia abre su ficha con lo que puede traer, con quién y cómo se da a conocer: ${t0}`);
    await boton('Programar'); await v.p.waitForFunction(() => /^#\/programas\/p\/\d+$/.test(location.hash) && document.documentElement.dataset.listo !== undefined, null, { timeout: 8000 }).catch(() => {}); await new Promise((r) => setTimeout(r, 900));
    ficha = await v.p.evaluate(() => { const f = document.querySelector('#ficha-p [data-ficha]') || document.querySelector('#app aside [data-ficha]'); return f ? f.innerText.replace(/\s+/g, ' ') : ''; });
    ok(/^#\/programas\/p\/\d+$/.test(await v.p.evaluate(() => location.hash)) && ficha.includes(t0) && /Editar/.test(ficha) && /Meta/.test(ficha), `PR5 (${ancho}) Programar la vuelve un programa con su meta: ${(await v.p.evaluate(() => location.hash))}`);
    // Editar: the goal, saved
    await boton('Editar'); await v.p.waitForSelector('form[data-programa-form]', { timeout: 6000 }).catch(() => {});
    await v.p.evaluate(() => { const f = document.querySelector('form[data-programa-form]'); f.elements.meta_personas.value = '12';
      f.elements.aliados.value = 'Un chef de Querétaro'; f.elements.difusion.value = '6 semanas antes: colaboración con el chef.\n\nConserjes de hotel.'; f.requestSubmit(); });
    await v.p.waitForFunction(() => !document.querySelector('form[data-programa-form]'), null, { timeout: 8000 }).catch(() => {}); await new Promise((r) => setTimeout(r, 900));
    ficha = await v.p.evaluate(() => { const f = document.querySelector('#ficha-p [data-ficha]') || document.querySelector('#app aside [data-ficha]'); return f ? f.innerText.replace(/\s+/g, ' ') : ''; });
    ok(/\b12\b/.test(ficha) && /personas/.test(ficha) && /Un chef de Querétaro/.test(ficha) && /6 semanas antes: colaboración con el chef\. Conserjes de hotel\./.test(ficha),
      `PR6 (${ancho}) Editar guarda su meta, con quién y su plan, un paso por línea`);
    // V10: what it needs and its launch plan, folded; a step ticked stays ticked; the form takes a step of its own
    const fichaSel = () => v.p.evaluate(() => { const f = document.querySelector('#ficha-p [data-ficha]') || document.querySelector('#app aside [data-ficha]'); return f ? f.innerText.replace(/\s+/g, ' ') : ''; });
    const plegado = await v.p.evaluate(() => { const d = document.querySelector('#ficha-p details[data-plegable="plan"], #app aside details[data-plegable="plan"]'); return d ? !d.open : null; });
    await v.p.evaluate(() => document.querySelector('#ficha-p details[data-plegable="plan"] summary, #app aside details[data-plegable="plan"] summary').click()); await new Promise((r) => setTimeout(r, 300));
    const nPasos = await v.p.evaluate(() => document.querySelectorAll('#ficha-p [data-paso], #app aside [data-paso]').length);
    await v.p.evaluate(() => document.querySelector('#ficha-p [data-paso], #app aside [data-paso]').click());
    await v.p.waitForFunction(() => { const c = document.querySelector('#ficha-p [data-paso], #app aside [data-paso]'); return c && c.checked && !c.disabled; }, null, { timeout: 8000 }).catch(() => {}); await new Promise((r) => setTimeout(r, 500));
    ficha = await fichaSel();
    const abierto = await v.p.evaluate(() => { const d = document.querySelector('#ficha-p details[data-plegable="plan"], #app aside details[data-plegable="plan"]'); return !!d && d.open; });
    ok(plegado === true && nPasos >= 4 && /Qué necesita/.test(ficha) && /Plan de lanzamiento/.test(ficha) && new RegExp(`1 de ${nPasos} hechos`).test(ficha) && abierto && /Assets y dónde se publican/.test(ficha) && /Configurar para poder medirlo/.test(ficha),
      `PR14 (${ancho}) la ficha dice qué necesita; su plan de lanzamiento viene plegado, se abre y un paso marcado se queda marcado: ${nPasos} pasos | ${(/\d+ de \d+ hechos/.exec(ficha) || [''])[0]}`);
    await boton('Editar'); await v.p.waitForSelector('form[data-programa-form]', { timeout: 6000 }).catch(() => {});
    await v.p.evaluate(() => { const f = document.querySelector('form[data-programa-form]'); f.querySelector('[data-agregar="paso"]').click(); const b = [...f.querySelectorAll('[data-fila="paso"]')].pop();
      b.querySelector('[data-k="que"]').value = 'Llamar a Ángel para la cata'; b.querySelector('[data-k="antes"]').value = '30'; b.querySelector('[data-k="quien"]').value = 'Eric';
      f.querySelector('[data-agregar="recurso"]').click(); const q = [...f.querySelectorAll('[data-fila="recurso"]')].pop(); q.querySelector('[data-k="t"]').value = 'otro'; q.querySelector('[data-k="d"]').value = 'Un DJ';
      f.querySelector('input[name="esfuerzo"][value="trabajo"]').checked = true; f.requestSubmit(); });
    await v.p.waitForFunction(() => !document.querySelector('form[data-programa-form]'), null, { timeout: 8000 }).catch(() => {}); await new Promise((r) => setTimeout(r, 900));
    ficha = await fichaSel();
    ok(/Llamar a Ángel para la cata/.test(ficha) && /Un DJ/.test(ficha) && /Pide trabajo/.test(ficha) && new RegExp(`1 de ${nPasos + 1} hechos`).test(ficha),
      `PR15 (${ancho}) el formulario agrega un paso, algo que necesita y su esfuerzo, y el paso ya hecho sigue hecho: ${(/\d+ de \d+ hechos/.exec(ficha) || [''])[0]}`);
    if (ancho < 700) { await v.p.evaluate(() => document.querySelector('#ficha-p [data-accion="cerrar"]').click()); await new Promise((r) => setTimeout(r, 500)); }
    // Descartar, with a second tap: the experience leaves the month
    await aIdeas();
    const t1 = await v.p.evaluate(() => document.querySelector('#app [data-llave^="s/"] .c-n, #app a[data-llave^="s/"] > span:nth-child(2)').textContent.trim());
    await abre('s/'); await boton('Descartar'); await boton('Toca otra vez para descartarla'); await new Promise((r) => setTimeout(r, 1200)); s = await v.lee();
    ok(!s.texto.includes(t1), `PR7 (${ancho}) Descartar, con un segundo toque, la quita del mes: ${t1}`);
    // V10: the list's filters (what it needs, here the sommelier), their chips, the whole year month by month, and this week
    await aIdeas();
    const filas = () => v.p.evaluate(() => document.querySelectorAll('#app [data-llave]').length);
    const antesF = await filas();
    let nHoja = null;
    if (ancho < 700) {
      await v.p.evaluate(() => document.querySelector('#app [data-abrir-filtros]').click()); await v.p.waitForSelector('#filtros-p [data-fc="rec:sommelier"]', { timeout: 4000 }).catch(() => {});
      await v.p.evaluate(() => document.querySelector('#filtros-p [data-fc="rec:sommelier"]').click()); await new Promise((r) => setTimeout(r, 200));
      nHoja = Number((await v.p.evaluate(() => document.querySelector('#filtros-p [data-aplicar-f]').textContent)).replace(/\D/g, ''));
      await v.p.evaluate(() => document.querySelector('#filtros-p [data-aplicar-f]').click());
    } else {
      await v.p.evaluate(() => document.querySelector('#app details[data-filtro="rec"] summary').click()); await new Promise((r) => setTimeout(r, 200));
      await v.p.evaluate(() => document.querySelector('#app input[data-f="rec"][value="sommelier"]').click());
    }
    await v.p.waitForFunction(() => !!document.querySelector('#app [data-quitar-f="rec:sommelier"]'), null, { timeout: 6000 }).catch(() => {}); await new Promise((r) => setTimeout(r, 400));
    const conF = await filas(), titulos = await v.p.evaluate(() => [...document.querySelectorAll('#app [data-llave]')].map((e) => e.textContent.replace(/\s+/g, ' ').trim().slice(0, 40)));
    ok(conF > 0 && conF < antesF && (nHoja == null || nHoja === conF) && titulos.some((t) => /Ángel|cata|Cata/.test(t)),
      `PR16 (${ancho}) filtrar por «Sommelier (Ángel)» deja ${conF} de ${antesF}${nHoja != null ? `, los que anunciaba la hoja (${nHoja})` : ''}, con su chip: ${titulos.slice(0, 3).join(' / ')}`);
    await v.p.evaluate(() => document.querySelector('#app [data-quitar-f="rec:sommelier"]').click()); await v.p.waitForFunction(() => !document.querySelector('#app [data-quitar-f]'), null, { timeout: 6000 }).catch(() => {}); await new Promise((r) => setTimeout(r, 300));
    const sinF = await filas();
    if (ancho < 700) { await v.p.evaluate(() => document.querySelector('#app [data-abrir-filtros]').click()); await v.p.waitForSelector('#filtros-p [data-fm="anio"]', { timeout: 4000 }).catch(() => {});
      await v.p.evaluate(() => document.querySelector('#filtros-p [data-fm="anio"]').click()); await new Promise((r) => setTimeout(r, 400)); await v.p.evaluate(() => document.querySelector('#filtros-p [data-aplicar-f]').click()); }
    else { await v.p.evaluate(() => document.querySelector('#app details[data-filtro="mes"] summary').click()); await new Promise((r) => setTimeout(r, 200)); await v.p.evaluate(() => document.querySelector('#app input[data-fmes="anio"]').click()); }
    await v.p.waitForFunction(() => !!document.querySelector('#app [data-quitar-f="anio:"]'), null, { timeout: 6000 }).catch(() => {}); await new Promise((r) => setTimeout(r, 400));
    const anioT = await v.p.evaluate(() => document.querySelector('#app main').innerText.replace(/\s+/g, ' '));
    ok(sinF === antesF && /Todo el año/.test(anioT) && /Enero 2027/.test(anioT) && /Febrero 2027/.test(anioT) && (await filas()) > antesF,
      `PR17 (${ancho}) quitar el chip devuelve la lista; «Todo el año» la ordena por mes: ${await filas()} en el año contra ${antesF} del mes`);
    await v.p.evaluate(() => document.querySelector('#app [data-quitar-f="anio:"]').click()); await new Promise((r) => setTimeout(r, 800));
    await v.p.evaluate(() => [...document.querySelectorAll('#app [data-pestana="semana"]')].pop().click()); await v.p.waitForFunction(() => /\/semana$/.test(location.hash), null, { timeout: 5000 }).catch(() => {}); await new Promise((r) => setTimeout(r, 700));
    const semT = await v.p.evaluate(() => document.querySelector('#app main').innerText.replace(/\s+/g, ' '));
    ok(/Lo que piden los planes de lanzamiento|Nada que toque esta semana/.test(semT), `PR18 (${ancho}) «Esta semana» junta los pasos que tocan: ${semT.slice(semT.indexOf('Esta semana'), semT.indexOf('Esta semana') + 120)}`);
    // Proponer con Claude: a window; nothing is kept until it is marked, and the marked one lands in Ideas (Eric, 17 Dec 2026)
    const nIdeas = () => v.p.evaluate(() => { const a = [...document.querySelectorAll('#app [data-pestana="ideas"]')].pop(); return a ? a.textContent.replace(/\D/g, '') : ''; });
    const ideasAntes = await nIdeas();
    await v.p.evaluate(() => document.querySelector('#app [data-proponer]').click()); await v.p.waitForSelector('#propuestas [role="dialog"]', { timeout: 4000 }).catch(() => {});
    await v.p.evaluate(() => document.querySelector('#propuestas [data-pp-pedir]').click());
    await v.p.waitForFunction(() => document.querySelectorAll('#propuestas [data-pp-idea]').length === 3, null, { timeout: 8000 }).catch(() => {});
    const sinGuardar = (await nIdeas()) === ideasAntes;
    // the two widths share one database and one clock: each keeps a different one
    const cual = ancho < 700 ? 2 : 1, elegida = ['Vendimia de invierno', 'Miércoles de mezquite', 'Huerta a la mesa'][cual];
    await v.p.evaluate((i) => document.querySelector(`#propuestas [data-pp-idea="${i}"]`).click(), cual); await new Promise((r) => setTimeout(r, 300));
    const pie = await v.p.evaluate(() => (document.querySelector('#propuestas [data-pp-guardar]') || {}).textContent?.trim() || '');
    await v.p.evaluate(() => document.querySelector('#propuestas [data-pp-guardar]').click());
    await v.p.waitForFunction(() => !document.getElementById('propuestas') && /\/ideas\//.test(location.hash), null, { timeout: 8000 }).catch(() => {}); await new Promise((r) => setTimeout(r, 900));
    const tras = await v.lee(), hash = await v.p.evaluate(() => location.hash);
    ok(sinGuardar && pie === 'Guardar 1 como idea' && tras.texto.includes(elegida) && /\/ideas\//.test(hash), `PR12 (${ancho}) Proponer con Claude abre una ventana; nada se guarda hasta marcarla, y la marcada queda en Ideas: ${pie} | ${hash}`);
    if (ancho < 700) { await v.p.evaluate(() => { const c = document.querySelector('#ficha-p [data-accion="cerrar"]'); if (c) c.click(); }); await new Promise((r) => setTimeout(r, 500)); }
    await v.p.evaluate(() => { location.hash = '#/programas'; }); await v.espera('#/programas'); await new Promise((r) => setTimeout(r, 600));
    // the next month: its own experiences
    await v.p.evaluate(() => document.querySelector('#app [aria-label="Mes siguiente"]').click()); await v.espera('#/programas/2027-01');
    const notaEne = await v.p.evaluate(() => (document.querySelector('#app [data-nota-mes]') || {}).textContent || '');
    await aIdeas(); s = await v.lee();
    ok(/Va tarde: había que anunciar antes del 11 dic/.test(notaEne) && /Programas de enero/.test(s.h1) && /Poda de invierno/.test(s.texto) && /Con chef invitado/.test(s.texto) && /Con hoteles/.test(s.texto), `PR8 (${ancho}) la flecha lleva a enero, que dice que va tarde, con sus experiencias y las que se hacen con aliados: ${s.h1} | ${notaEne.slice(0, 50)}`);
    await tocar(v.p, 'nav[aria-label="Secciones"] a', 'Mensajes'); await v.espera('#/mensajes'); s = await v.lee();
    ok(s.clase.startsWith('s-mensajes') && (await v.p.evaluate(() => !!document.querySelector('#app nav[aria-label="Secciones"] a[href="#programas"]'))), `PR9 (${ancho}) de Programas a Mensajes, y Programas sigue en las secciones`); }
  ok(!v.errores.length, `PR10 (${ancho} ${como}) sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }

// ---------- CAL: the house's calendar on a phone (17 Dec 2026) ----------
{ const v = await abrir({ cuando: momento('2026-12-17', '11:00'), ancho: 390, ruta: '#/reservas' }); await v.espera('#/reservas');
  await tocar(v.p, 'button[aria-label="Elegir otra fecha"]'); await v.p.waitForSelector('#cal-p button[data-f]', { timeout: 4000 }).catch(() => {}); await v.foto('calendario-tel');
  const c = await v.p.evaluate(() => { const k = document.querySelector('#cal-p > div:last-child'); if (!k) return null; const r = k.getBoundingClientRect(), d = [...document.querySelectorAll('#cal-p button[data-f]')];
    return { abajo: Math.round(innerHeight - r.bottom), ancho: Math.round(r.width), alto: Math.min(...d.map((x) => x.getBoundingClientRect().height)), dias: d.length }; });
  ok(c && c.abajo === 0 && c.ancho === 390 && c.alto >= 44 && c.dias === 31, `CAL1 en el teléfono es una hoja desde abajo, con días de 44 px o más: ${JSON.stringify(c)}`);
  await tocar(v.p, 'button', 'Cerrar'); await v.p.evaluate(() => document.querySelector('#cal-p [data-cerrar]') && document.querySelector('#cal-p [data-cerrar]').click()); await new Promise((r) => setTimeout(r, 300));
  ok(!(await v.p.evaluate(() => !!document.getElementById('cal-p'))) && !v.errores.length, `CAL2 Cerrar la quita, sin errores: ${v.errores.join(' | ')}`); await v.cerrar(); }

await nav.close(); cerrar();
console.log(`flujo de la app publicada: ${visto.length - fallas.length} de ${visto.length} pasos bien`);
for (const f of fallas) console.log(`  NO ${f}`);
if (process.env.DETALLE) for (const x of visto) console.log(`  ${fallas.includes(x) ? 'NO' : 'ok'} ${x}`);
process.exit(fallas.length ? 1 : 0);
