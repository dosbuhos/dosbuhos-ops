// Runs the Meses page over three real months (mes-real.mjs: November over, December in course, January ahead), as the
// live app answered them and as other days would see them (a service day with people already in, the last day of the
// month, the month after), and over answers with pieces missing. For each: the adapter and construir() must not fail,
// and neither view may print nonsense (undefined, NaN, "1 personas", a sentence with a hole in it).
//   node meses-reales.mjs            the build check
//   VER=1 node meses-reales.mjs      also paints them through the shell at the widths people use and reports what does
//                                    not fit, setting aside what the sample itself does      FOTO=1: keeps ../app/mes-*.png
//   DICE=1 node meses-reales.mjs     prints what each case says in words, to read it
import { writeFileSync } from 'node:fs';
import { servir, DISENO } from './servir.mjs';
import { mesReal, enOtroDia, LEIDO } from './mes-real.mjs';
import { adaptar, adaptarMes } from '../app/adaptar.js';
import { medir } from './medir.mjs';
await import('../kit/empaca.mjs');
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const { base, cerrar } = await servir(), nav = await pw.chromium.launch();
const VISTAS = { 'Hibrido-reservas-meses-2': [1440, 1366, 1024], 'Hibrido-tel-meses-2': [390, 360, 430] };
const masDias = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const lunes = (f) => masDias(f, -((new Date(`${f}T12:00:00Z`).getUTCDay() + 6) % 7));
// the week that has today, as the API answers one with nothing booked: the bar above the page is said from it
const semanaDe = (hoy, ahora) => { const desde = lunes(hoy);
  return { hoy, desde, hasta: masDias(desde, 6), anterior: masDias(desde, -7), siguiente: masDias(desde, 7), feedDesde: '2026-09-02', fresco: { reservas: ahora - 240000, huespedes: true, errorHuespedes: '' }, sinTelefono: [], sinHuesped: 0, yo: { nombre: 'Prueba', ventas: true },
    dias: [0, 1, 2, 3, 4, 5, 6].map((k) => { const fecha = masDias(desde, k); return { fecha, hoy: fecha === hoy, pasado: fecha < hoy, abierto: k >= 2, totales: { reservas: 0, personas: 0, canceladas: 0, noLlegaron: 0, porLlegar: 0 }, reservas: [], sinReservar: null, vinieron: null, pronostico: null, clima: null, normal: null }; }) }; };
const datosDe = (r) => { const ahora = Date.parse(`${r.hoy}T14:30:00-06:00`); return { ...adaptar(semanaDe(r.hoy, ahora), { fecha: r.hoy, ahora }), ...adaptarMes(r) }; };
// an answer with what a new or broken feed would leave out
const flaco = (r0) => { const r = structuredClone(r0); for (const d of r.dias) { d.normal = null; if ('sinReservar' in d) { d.sinReservar = null; d.porReservar = null; } }
  for (const x of r.anio) { x.personas = null; x.antes = null; } r.contraAnio = null; for (const x of r.ritmo) x.usual = null; r.horas = { desde: 10, dias: [] }; r.comoLlegan = null; r.anticipacion = null; return r; };
const conAnio = (r0) => { const r = structuredClone(r0); r.ritmo.forEach((x, i) => { x.antes = Math.max(0, x.usual + (i % 2 ? 6 : -9)); }); return r; };
const N = mesReal('2026-11'), D = mesReal('2026-12'), E = mesReal('2027-01');
const casos = [
  ['noviembre, como se leyó', N], ['diciembre, como se leyó', D], ['enero, como se leyó', E],
  ['diciembre, miércoles 16 antes de abrir', enOtroDia(D, '2026-12-16')], ['diciembre, sábado 19 con gente', enOtroDia(D, '2026-12-19', { llegaron: { total: 30, conReserva: 5, sinReserva: 25 } })],
  ['diciembre, domingo 27', enOtroDia(D, '2026-12-27', { llegaron: { total: 61, conReserva: 20, sinReserva: 41 } })], ['diciembre, jueves 31', enOtroDia(D, '2026-12-31')], ['diciembre, visto el 5 de enero', enOtroDia(D, '2027-01-05')],
  ['diciembre, visto el 2 de diciembre', enOtroDia(D, '2026-12-02')], ['diciembre, visto el 3 de diciembre', enOtroDia(D, '2026-12-03')],
  ['enero, viernes 1', enOtroDia(E, '2027-01-01')], ['enero, sábado 2 con gente', enOtroDia(E, '2027-01-02', { llegaron: { total: 12, conReserva: 0, sinReserva: 12 } })], ['enero, domingo 10', enOtroDia(E, '2027-01-10')],
  ['enero, domingo 31', enOtroDia(E, '2027-01-31')], ['enero, visto el 3 de febrero', enOtroDia(E, '2027-02-03')],
  ['noviembre, sin lo que falta', flaco(N)], ['diciembre, sin lo que falta', flaco(D)], ['enero, sin lo que falta', flaco(E)], ['diciembre, con el ritmo de hace un año', conAnio(D)],
];

// ---- 1. build and read ----
const pag = await nav.newPage(); await pag.goto(base);
const leer = async (datos) => { const { construir } = await import('./dia.js'); let vistas; try { vistas = construir(datos).vistas; } catch (e) { return { error: String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ').slice(0, 500) }; }
  const SIN_SENTIDO = /undefined|NaN|\bnull\b|\[object|Invalid|Infinity/, NEGATIVO = /(^|[\s(])-\d/, SUELTO = /\s[,.;:](\s|$)|\(\s*\)|,\s*,|\.\s*\.(?!\.)|^[.;:]|^,\s*$/, HUECO = /\bal\s+de\b|\bdel\s+al\b|\bde\s+a\b|\bel\s+y\b|:\s*\.$|\bunas?\s+sin\b|\ba\s+\.|,\s*%|\bde\s+\.|\ben\s+\.|\bva\s+\./;
  const PLURAL = /(^|[^\d.,:])1 (personas|mesas|grupos|reservaciones|llegaron|siguen|tienen|días|semanas)\b|(^|[^\d.,:])(?:[02-9]|\d\d+) (persona|grupo|reservación|día) /;
  const out = {}, dice = {};
  for (const k of ['Hibrido-reservas-meses-2', 'Hibrido-tel-meses-2']) { const html = vistas[k]; if (html == null) { out[k] = [['no hay página', '']]; continue; }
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
    dice[k] = nodos.filter((t) => !t.startsWith('aria: ') && (/[a-záéíóú]{3,} [a-záéíóú]{2,}/i.test(t) || /%/.test(t))).filter((t, i, a) => a.indexOf(t) === i); }
  return { vistas: out, dice }; };
const hallazgos = new Map(); let fallos = 0;
const anotar = (clase, texto, donde) => { const k = `${clase}: ${texto.replace(/\d+/g, '#')}`; if (!hallazgos.has(k)) hallazgos.set(k, { n: 0, donde, ej: texto }); hallazgos.get(k).n++; };
for (const [donde, r] of casos) { let datos;
  try { datos = datosDe(r); } catch (e) { fallos++; anotar('NO ADAPTA', String((e && e.stack) || e).slice(0, 300), donde); continue; }
  const x = await pag.evaluate(leer, datos);
  if (x.error) { fallos++; anotar('NO CONSTRUYE', x.error, donde); continue; }
  for (const [k, malos] of Object.entries(x.vistas)) for (const [c, t] of malos) anotar(`${c} [${k.replace('Hibrido-', '')}]`, t, donde);
  if (process.env.DICE) { console.log(`\n== ${donde} ==`); for (const k of (process.env.DICE === 'tel' ? ['Hibrido-tel-meses-2'] : ['Hibrido-reservas-meses-2'])) console.log(x.dice[k].map((t) => `  ${t}`).join('\n')); } }
await pag.close();
console.log(`meses reales: ${casos.length} casos de 3 meses, ${fallos} sin construir, ${hallazgos.size} cosas distintas que se leen mal`);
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
  for (const [v, anchos] of Object.entries(VISTAS)) for (const w of anchos) dePaso.set(`${v}@${w}`, new Set((await abrir(`/dia/${v}`, w)).map(clave)));
  const nuevos = new Map(); let pintadas = 0;
  for (const [i, [donde, r]] of casos.entries()) { const nombre = `mes-${String(i + 1).padStart(2, '0')}`; writeFileSync(`${DISENO}app/${nombre}.json`, JSON.stringify(datosDe(r)));
    for (const [v, anchos] of Object.entries(VISTAS)) for (const w of anchos) { pintadas++;
      const m = await abrir(`/dia/${v}/${nombre}`, w, process.env.FOTO ? `${DISENO}app/${nombre}-${v.replace('Hibrido-', '')}-${w}.png` : null), base0 = dePaso.get(`${v}@${w}`);
      // as designed: the header's big figure is set with a line shorter than the type (see semanas-reales.mjs)
      const mal = m.filter((x) => !base0.has(clave(x)) && !(x[0] === 'textos encimados' && /\.(m-)?heroe-n\b/.test(x[1]))); if (mal.length) malPintadas++;
      for (const x of mal) { const k = `${x[0]} [${v.replace('Hibrido-', '')} @${w}] ${x[1]}`.replace(/«(.*?)»/g, (q, t) => `«${t.slice(0, 28)}»`), kk = k.replace(/«.*?»/g, '«»'); if (!nuevos.has(kk)) nuevos.set(kk, { n: 0, ej: k, donde }); nuevos.get(kk).n++; } } }
  console.log(`pintadas: ${pintadas} pantallas, ${malPintadas} con algo que la muestra no tiene, ${nuevos.size} cosas distintas`);
  for (const [, v] of [...nuevos].sort((a, b) => b[1].n - a[1].n).slice(0, Number(process.env.MAX || 40))) console.log(`  ${String(v.n).padStart(4)}×  ${v.ej}   (p. ej. ${v.donde})`);
}
await nav.close(); cerrar(); process.exit(fallos || hallazgos.size || malPintadas ? 1 : 0);
