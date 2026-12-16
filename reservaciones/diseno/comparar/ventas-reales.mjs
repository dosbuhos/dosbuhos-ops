// Runs the Ventas pages over real weeks of sales (ven-real.mjs: a whole week, a whole week with a private event, and
// the week in course on a closed Tuesday), as the live app answered them, as other moments would see them (a week in
// course on its first day, mid-week, on its last afternoon, with checks still open) and with pieces missing (no week
// before, no year before, no weather, no guest count, nothing but the totals). For each: the adapter and construir()
// must not fail, and neither view may print nonsense (undefined, NaN, "1 cuentas", a sentence with a hole in it).
//   node ventas-reales.mjs            the build check
//   VER=1 node ventas-reales.mjs      also paints them through the shell at the widths people use and reports what does
//                                     not fit, setting aside what the sample itself does      FOTO=1: keeps ../app/ven-*.png
//   DICE=1 node ventas-reales.mjs     prints what each case says in words, to read it (DICE=tel: the phone's page)
import { writeFileSync } from 'node:fs';
import { servir, DISENO } from './servir.mjs';
import { ventaReal, enCurso, LEIDO_MS } from './ven-real.mjs';
import { adaptar, adaptarVentas } from '../app/adaptar.js';
import { medir } from './medir.mjs';
await import('../kit/empaca.mjs');
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const { base, cerrar } = await servir(), nav = await pw.chromium.launch();
const PC = process.env.ANCHOS ? process.env.ANCHOS.split(',').map(Number) : [1440, 1366, 1024], TEL = [390, 360, 430];
const VISTAS = { 'Hibrido-ventas': PC, 'Hibrido-tel-ventas': TEL, 'Hibrido-ventas-productos': PC, 'Hibrido-tel-ventas-productos': TEL, 'Hibrido-ventas-horas': PC, 'Hibrido-tel-ventas-horas': TEL, 'Hibrido-ventas-huespedes': PC, 'Hibrido-tel-ventas-huespedes': TEL };
// a page no frame was drawn for has no sample to be set against: what does not fit on it is measured against the
// phone summary's own sample, whose parts it is made of
const MUESTRA_DE = { 'Hibrido-tel-ventas-productos': 'Hibrido-tel-ventas', 'Hibrido-tel-ventas-horas': 'Hibrido-tel-ventas', 'Hibrido-tel-ventas-huespedes': 'Hibrido-tel-ventas' };
// DICE names the page to print: 1 the summary on the computer, tel the phone's, productos the products and wine
const DICE_DE = { 1: 'Hibrido-ventas', tel: 'Hibrido-tel-ventas', productos: 'Hibrido-ventas-productos', 'tel-productos': 'Hibrido-tel-ventas-productos', horas: 'Hibrido-ventas-horas', 'tel-horas': 'Hibrido-tel-ventas-horas', huespedes: 'Hibrido-ventas-huespedes', 'tel-huespedes': 'Hibrido-tel-ventas-huespedes' };
const masDias = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const lunes = (f) => masDias(f, -((new Date(`${f}T12:00:00Z`).getUTCDay() + 6) % 7));
// the week that has today, as the API answers one with nothing booked: the bar above the page is said from it
const semanaDe = (hoy, ahora) => { const desde = lunes(hoy);
  return { hoy, desde, hasta: masDias(desde, 6), anterior: masDias(desde, -7), siguiente: masDias(desde, 7), feedDesde: '2026-09-02', fresco: { reservas: ahora - 240000, huespedes: true, errorHuespedes: '' }, sinTelefono: [], sinHuesped: 0, yo: { nombre: 'Prueba', ventas: true },
    dias: [0, 1, 2, 3, 4, 5, 6].map((k) => { const fecha = masDias(desde, k); return { fecha, hoy: fecha === hoy, pasado: fecha < hoy, abierto: k >= 2, totales: { reservas: 0, personas: 0, canceladas: 0, noLlegaron: 0, porLlegar: 0 }, reservas: [], sinReservar: null, vinieron: null, pronostico: null, clima: null, normal: null }; }) }; };
const datosDe = ([r, antes, ahora = LEIDO_MS, como = {}]) => ({ ...adaptar(semanaDe(r.hoy, ahora), { fecha: r.hoy, ahora }), ...adaptarVentas(r, antes, { ahora, ...como }) });
// a week in course on one of its days at an hour of the afternoon, read four minutes before
const va = (par, hoy, hora, mas = {}) => { const ahora = Date.parse(`${hoy}T${String(hora).padStart(2, '0')}:00:00-06:00`), [r, antes] = enCurso(par, hoy, { hora, ...mas }); return [{ ...r, fresco: ahora - 240000 }, antes, ahora]; };
const con = (par, f) => { const r = structuredClone(par[0]), antes = par[1] ? structuredClone(par[1]) : null, x = f(r, antes); return [r, x === null ? null : antes, par[2]]; };
// an answer with what a new or broken feed would leave out
const flaca = (par) => con(par, (r) => { for (const d of r.serie) { d.clima = null; d.vinieron = null; d.anio = null; d.comensales = null; } r.total.comensales = null; r.total.ticketComensal = null; r.total.sinConteo = 5; r.vs = { anterior: null, anio: null, comensales: null };
  r.tendencia[4].neto = null; r.horas = []; r.pagos = []; r.reservas = []; r.vip = []; r.fresco = null; r.total.propinas = null; r.total.sinCobro = null; return null; });
const D = ventaReal('2026-12-07'), N = ventaReal('2026-11-30'), H = ventaReal('2026-12-14');
const casos = [
  ['7 al 13 de diciembre, como se leyó', D], ['30 de noviembre al 6 de diciembre, como se leyó (con un evento)', N], ['14 al 20 de diciembre, como se leyó: martes, sin ventas', H],
  ['7 al 13, visto el miércoles 9 a las 14:00', va(D, '2026-12-09', 14)], ['7 al 13, visto el miércoles 9 a las 11:00, sin cuentas cerradas y dos abiertas', va(D, '2026-12-09', 11, { abiertas: { cuentas: 2, neto: 184000, comensales: 5, mesas: '' } })],
  ['7 al 13, visto el jueves 10 a las 12:00', va(D, '2026-12-10', 12, { abiertas: { cuentas: 1, neto: 96500, comensales: 2, mesas: '' } })], ['7 al 13, visto el viernes 11 a las 15:00', va(D, '2026-12-11', 15)],
  ['7 al 13, visto el domingo 13 a las 16:00, sin cuentas abiertas', va(D, '2026-12-13', 16, { abiertas: null })], ['30 nov al 6 dic, visto el sábado 5 a las 15:00', va(N, '2026-12-05', 15)],
  ['7 al 13, sin la semana anterior', [D[0], null]], ['7 al 13, la semana anterior sin Parrot', con(D, (r, a) => { a.conParrot = false; })],
  ['7 al 13, sin lo que falta', flaca(D)], ['30 nov al 6 dic, sin lo que falta', flaca(N)],
  ['7 al 13, sin año anterior', con(D, (r) => { r.vs.anio = null; for (const d of r.serie) d.anio = null; for (const w of r.tendencia) w.anio = null; })],
  ['7 al 13, un solo día con ventas', con(D, (r) => { for (const d of r.serie) if (d.fecha !== '2026-12-12') { d.neto = 0; d.comparable = 0; d.cuentas = 0; d.comensales = 0; d.vinieron = null; } r.horas = r.horas.filter((h) => h.fecha === '2026-12-12'); })],
  ['7 al 13, con un evento de noche', con(D, (r) => { r.horas.push({ fecha: '2026-12-12', hora: 20, cuentas: 1, neto: 5800000 }, { fecha: '2026-12-12', hora: 22, cuentas: 2, neto: 940000 }, { fecha: '2026-12-11', hora: 8, cuentas: 1, neto: 120000 }); })],
  ['7 al 13, una sola etiqueta de vino y un solo producto', con(D, (r) => { r.productos = r.productos.filter((p) => p.nombre === 'Tienda Montepulciano 2023 OP'); r.productosTotal = 1; })],
  ['7 al 13, sin vino ni reservaciones', con(D, (r) => { r.productos = r.productos.filter((p) => !/^Vino/.test(p.categoria)); for (const l of r.lineas) l.categorias = l.categorias.filter((c) => !/^Vino/.test(c.nombre)); r.reservas = []; for (const d of r.serie) if (d.vinieron) { d.vinieron.conReserva = 0; d.vinieron.sinReserva = d.vinieron.total; } })],
  ['7 al 13, todos con reservación', con(D, (r) => { for (const d of r.serie) if (d.vinieron) { d.vinieron.conReserva = d.vinieron.total; d.vinieron.sinReserva = 0; } })],
  ['7 al 13, subió por una sola línea', con(D, (r, a) => { a.total.neto = 15000000; r.vs.anterior = { antes: 15000000, pct: 40.9 }; a.lineas[0].neto = 4000000; })],
  ['7 al 13, igual que la anterior', con(D, (r, a) => { a.total.neto = r.total.neto; r.vs.anterior = { antes: r.total.neto, pct: 0 }; a.lineas.forEach((l, i) => { l.neto = r.lineas[i].neto; }); a.total.descuentos = r.total.descuentos; })],
  // the product table as it can be asked for: by pieces, and every product the answer lists
  ['7 al 13, productos por piezas', [D[0], D[1], LEIDO_MS, { orden: 'piezas' }]], ['7 al 13, todos los productos de la lista', [D[0], D[1], LEIDO_MS, { todos: true }]],
  ['30 nov al 6 dic, todos y por piezas', [N[0], N[1], LEIDO_MS, { orden: 'piezas', todos: true }]], ['7 al 13, todas las etiquetas de vino', [D[0], D[1], LEIDO_MS, { vinos: true }]],
  ['7 al 13, todas las líneas bajan', con(D, (r, a) => { for (const l of a.lineas) l.neto = Math.round((r.lineas.find((x) => x.id === l.id).neto || 100000) * 1.4); })],
  ['7 al 13, catorce productos justos', con(D, (r) => { r.productos = r.productos.slice(0, 14); r.productosTotal = 14; })],
];

// ---- 1. build and read ----
const pag = await nav.newPage(); await pag.goto(base);
const leer = async (datos) => { const { construir } = await import('./dia.js'); let vistas; try { vistas = construir(datos).vistas; } catch (e) { return { error: String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ').slice(0, 500) }; }
  const SIN_SENTIDO = /undefined|NaN|\bnull\b|\[object|Invalid|Infinity/, NEGATIVO = /(^|[\s(])-\d|\$-|−\$?0\b/, SUELTO = /\s[,.;:](\s|$)|\(\s*\)|,\s*,|\.\s*\.(?!\.)|^[.;:]|^,\s*$/, HUECO = /\bal\s+de\b|\bdel\s+al\b|\bde\s+a\b|\bel\s+y\b|:\s*\.$|\ba\s+\.|,\s*%|\bde\s+\.|\ben\s+\.|\bva\s+\.|contra\s*,|\bde\s*°|,\s*°/;
  const PLURAL = /(^|[^\d.,:$])1 (personas|cuentas|piezas|días|semanas|comensales|visitas|botellas|copas|reservaciones|etiquetas|llegaron|cancelaron)\b|(^|[^\d.,:$])(?:[02-9]|\d\d+) (persona|cuenta|pieza|comensal|visita|botella|copa|reservación) /;
  const out = {}, dice = {};
  for (const k of Object.keys(vistas).filter((x) => /ventas/.test(x))) { const html = vistas[k]; if (html == null) { out[k] = [['no hay página', '']]; continue; }
    const e = document.createElement('div'); e.innerHTML = html; const malos = [], nodos = [], tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) { if (['STYLE', 'SCRIPT'].includes(n.parentElement.tagName)) continue; const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (t) nodos.push(t); }
    for (const el of e.querySelectorAll('[aria-label]')) nodos.push(`aria: ${el.getAttribute('aria-label')}`);
    for (const t of nodos) { if (SIN_SENTIDO.test(t)) malos.push(['sin sentido', t]); if (NEGATIVO.test(t)) malos.push(['negativo', t]); if (SUELTO.test(t)) malos.push(['puntuación suelta', t]); if (HUECO.test(t)) malos.push(['le falta el dato', t]); }
    const todo = nodos.join(' | '); for (let m, re = new RegExp(PLURAL.source, 'g'); (m = re.exec(todo));) malos.push(['plural', todo.slice(Math.max(0, m.index - 30), m.index + 30)]);
    const sinEstilo = html.replace(/<style[\s\S]*?<\/style>/g, '');
    for (const m of sinEstilo.matchAll(/[\w-]+(?:="|:\s*)[^";]*(?:NaN|undefined|Infinity)[^";]*/g)) malos.push(['atributo', m[0].slice(0, 80)]);
    for (const m of sinEstilo.matchAll(/(?:\b(?:width|height|flex-basis|left):\s*|\b(?:width|height|r)=")-[\d.]+/g)) malos.push(['medida negativa', m[0]]);
    for (const m of sinEstilo.matchAll(/(?:width|left):\s*([\d.]+)%/g)) if (Number(m[1]) > 100.05) malos.push(['barra más larga que su riel', m[0]]);
    out[k] = malos.map(([c, t]) => [c, t.slice(0, 140)]);
    // what the page says in sentences and labels, without the navigation
    dice[k] = nodos.filter((t) => !t.startsWith('aria: ') && (/[a-záéíóú]{3,} [a-záéíóú]{2,}/i.test(t) || /%|\$/.test(t))).filter((t, i, a) => a.indexOf(t) === i); }
  return { vistas: out, dice }; };
const hallazgos = new Map(); let fallos = 0;
const anotar = (clase, texto, donde) => { const k = `${clase}: ${texto.replace(/\d+/g, '#')}`; if (!hallazgos.has(k)) hallazgos.set(k, { n: 0, donde, ej: texto }); hallazgos.get(k).n++; };
const solo = process.env.CASO ? process.env.CASO.split(',').map(Number) : null;
for (const [i, [donde, par]] of casos.entries()) { if (solo && !solo.includes(i + 1)) continue; let datos;
  try { datos = datosDe(par); } catch (e) { fallos++; anotar('NO ADAPTA', String((e && e.stack) || e).slice(0, 300), donde); continue; }
  const x = await pag.evaluate(leer, datos);
  if (x.error) { fallos++; anotar('NO CONSTRUYE', x.error, donde); continue; }
  for (const [k, malos] of Object.entries(x.vistas)) for (const [c, t] of malos) anotar(`${c} [${k.replace('Hibrido-', '')}]`, t, donde);
  if (process.env.DICE) { console.log(`\n== ${i + 1}. ${donde} ==`); for (const k of [DICE_DE[process.env.DICE] || DICE_DE[1]]) console.log(x.dice[k].map((t) => `  ${t}`).join('\n')); } }
await pag.close();
console.log(`ventas reales: ${casos.length} casos de 3 semanas, ${Object.keys(VISTAS).length} páginas cada uno, ${fallos} sin construir, ${hallazgos.size} cosas distintas que se leen mal`);
for (const [k, v] of [...hallazgos].sort((a, b) => b[1].n - a[1].n).slice(0, Number(process.env.MAX || 40))) console.log(`  ${String(v.n).padStart(4)}×  ${k}   (p. ej. ${v.donde}: ${v.ej.slice(0, 110)})`);

// ---- 2. paint and measure ----
let malPintadas = 0;
if (process.env.VER) {
  const abrir = async (ruta, ancho, foto) => { const ctx = await nav.newContext({ viewport: { width: ancho, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' }), p = await ctx.newPage(), errores = [];
    p.on('pageerror', (e) => errores.push(String(e).slice(0, 200))); await p.goto(`${base}#${ruta}`);
    await p.waitForFunction((h) => document.documentElement.dataset.listo === h, `#${ruta}`, { timeout: 15000 }).catch(() => errores.push('no terminó de pintar'));
    await p.evaluate(() => document.fonts.ready); const r = errores.length ? errores.map((e) => ['ERROR', e]) : await p.evaluate(medir);
    if (foto) await p.screenshot({ path: foto, fullPage: true }); await ctx.close(); return r; };
  const dePaso = new Map(), clave = ([c, t]) => `${c} ${t.replace(/«.*?»/g, '«»')}`;
  for (const [v, anchos] of Object.entries(VISTAS)) for (const w of anchos) dePaso.set(`${v}@${w}`, new Set((await abrir(`/dia/${MUESTRA_DE[v] || v}`, w)).map(clave)));
  const nuevos = new Map(); let pintadas = 0;
  for (const [i, [donde, par]] of casos.entries()) { if (solo && !solo.includes(i + 1)) continue; const nombre = `ven-${String(i + 1).padStart(2, '0')}`; writeFileSync(`${DISENO}app/${nombre}.json`, JSON.stringify(datosDe(par)));
    for (const [v, anchos] of Object.entries(VISTAS)) for (const w of anchos) { pintadas++;
      const m = await abrir(`/dia/${v}/${nombre}`, w, process.env.FOTO ? `${DISENO}app/${nombre}-${v.replace('Hibrido-', '')}-${w}.png` : null), base0 = dePaso.get(`${v}@${w}`);
      // as designed: the header's big figure is set with a line shorter than the type (see semanas-reales.mjs)
      const mal = m.filter((x) => !base0.has(clave(x)) && !(x[0] === 'textos encimados' && /\.(m-)?heroe-n\b/.test(x[1]))); if (mal.length) malPintadas++;
      for (const x of mal) { const k = `${x[0]} [${v.replace('Hibrido-', '')} @${w}] ${x[1]}`.replace(/«(.*?)»/g, (q, t) => `«${t.slice(0, 28)}»`), kk = k.replace(/«.*?»/g, '«»'); if (!nuevos.has(kk)) nuevos.set(kk, { n: 0, ej: k, donde }); nuevos.get(kk).n++; } } }
  console.log(`pintadas: ${pintadas} pantallas, ${malPintadas} con algo que la muestra no tiene, ${nuevos.size} cosas distintas`);
  for (const [, v] of [...nuevos].sort((a, b) => b[1].n - a[1].n).slice(0, Number(process.env.MAX || 40))) console.log(`  ${String(v.n).padStart(4)}×  ${v.ej}   (p. ej. ${v.donde})`);
}
await nav.close(); cerrar(); process.exit(fallos || hallazgos.size || malPintadas ? 1 : 0);
