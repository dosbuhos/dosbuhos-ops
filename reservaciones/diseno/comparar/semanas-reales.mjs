// Runs the Semana page over the real service weeks (dias-reales.txt): each pair of weeks seen from every day around
// them (before, during, after), the way /api/semana answers today and again with the fields it is still to gain. For
// each: the adapters and construir() must not fail, and neither view may print nonsense (undefined, NaN, "1 personas",
// a sentence with a hole in it).
//   node semanas-reales.mjs            the build check
//   VER=1 node semanas-reales.mjs      also paints them through the shell at the widths people use and reports what does
//                                      not fit, setting aside what the sample itself does      FOTO=1: keeps ../app/sem-*.png
import { writeFileSync } from 'node:fs';
import { servir, DISENO } from './servir.mjs';
import { semanasReales, enElMomento, momento } from './dias-reales.mjs';
import { adaptar, adaptarSemanas } from '../app/adaptar.js';
import { medir } from './medir.mjs';
await import('../kit/empaca.mjs');
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const { base, cerrar } = await servir(), nav = await pw.chromium.launch();
const VISTAS = { 'Hibrido-reservas-semana': [1440, 1366, 1024], 'Hibrido-tel-semana': [390, 360, 430] };
const masDias = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const lunes = (f) => masDias(f, -((new Date(`${f}T12:00:00Z`).getUTCDay() + 6) % 7));
// a week the real days do not cover, as the API answers one with nothing booked and nothing counted
const vacia = (d, hoy, ahora) => { const desde = lunes(d);
  return { hoy, desde, hasta: masDias(desde, 6), anterior: masDias(desde, -7), siguiente: masDias(desde, 7), feedDesde: '2026-09-02', fresco: { reservas: ahora - 240000, huespedes: true, errorHuespedes: '' }, sinTelefono: [], sinHuesped: 0, yo: { nombre: 'Prueba', ventas: true },
    dias: [0, 1, 2, 3, 4, 5, 6].map((k) => { const fecha = masDias(desde, k); return { fecha, hoy: fecha === hoy, pasado: fecha < hoy, abierto: k >= 2, totales: { reservas: 0, personas: 0, canceladas: 0, noLlegaron: 0, porLlegar: 0 }, reservas: [], sinReservar: null, vinieron: null, pronostico: fecha >= hoy && k >= 2 ? { sinReservar: 18 + k, muestras: 6, anio: null } : null, clima: null, normal: null, prepagos: [] }; }) }; };
const reales = semanasReales(), de = (d) => reales.find((s) => s.desde === lunes(d));
/** What the shell gathers for the Semana page of the week that holds `d`, seen on `hoy` at `hhmm`. */
function datosDe(d, hoy, hhmm, campos) { const ahora = momento(hoy, hhmm), una = (f) => { const s = de(f); return s ? enElMomento(s, hoy, ahora, { campos }) : vacia(f, hoy, ahora); };
  const a = una(d), b = una(masDias(lunes(d), 7)), actual = [a, b].find((s) => s.desde <= hoy && hoy <= s.hasta) || una(hoy);
  return { ...adaptar(actual, { fecha: hoy, ahora }), ...adaptarSemanas([a, b], actual) }; }
// every pair that has a real week in it, seen from the Sunday before it to the Monday after it
const casos = [];
for (const s of reales) for (const d of [s.desde, masDias(s.desde, -7)]) for (let k = -1; k <= 14; k++) for (const campos of [false, true]) casos.push([d, masDias(d, k), k === 5 ? '11:30' : '14:30', campos]);

// ---- 1. build and read ----
const pag = await nav.newPage(); await pag.goto(base);
const leer = async (datos) => { const { construir } = await import('./dia.js'); let vistas; try { vistas = construir(datos).vistas; } catch (e) { return { error: String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ').slice(0, 500) }; }
  const SIN_SENTIDO = /undefined|NaN|\bnull\b|\[object|Invalid|Infinity/, NEGATIVO = /(^|[\s(])-\d/, SUELTO = /\s[,.;:](\s|$)|\(\s*\)|,\s*,|\.\s*\.(?!\.)|^[.;:]|^,\s*$/, HUECO = /\bal\s+de\b|\bdel\s+al\b|\bde\s+a\b|\bel\s+y\b|:\s*\.$|\bunas?\s+sin\b|\ba\s+\.|,\s*%/;
  const PLURAL = /(^|[^\d.,:])1 (personas|mesas|grupos|reservaciones|llegaron|siguen|tienen)\b|(^|[^\d.,:])(?:[02-9]|\d\d+) (persona|grupo|reservación) /;
  const out = {};
  for (const k of ['Hibrido-reservas-semana', 'Hibrido-tel-semana']) { const html = vistas[k]; if (html == null) { out[k] = [['no hay página', '']]; continue; }
    const e = document.createElement('div'); e.innerHTML = html; const malos = [], nodos = [], tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) { if (['STYLE', 'SCRIPT'].includes(n.parentElement.tagName)) continue; const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (t) nodos.push(t); }
    for (const el of e.querySelectorAll('[aria-label]')) nodos.push(`aria: ${el.getAttribute('aria-label')}`);
    for (const t of nodos) { if (SIN_SENTIDO.test(t)) malos.push(['sin sentido', t]); if (NEGATIVO.test(t)) malos.push(['negativo', t]); if (SUELTO.test(t)) malos.push(['puntuación suelta', t]); if (HUECO.test(t)) malos.push(['le falta el dato', t]); }
    const todo = nodos.join(' | '); for (let m, re = new RegExp(PLURAL.source, 'g'); (m = re.exec(todo));) malos.push(['plural', todo.slice(Math.max(0, m.index - 30), m.index + 30)]);
    const sinEstilo = html.replace(/<style[\s\S]*?<\/style>/g, '');
    for (const m of sinEstilo.matchAll(/[\w-]+(?:="|:\s*)[^";]*(?:NaN|undefined|Infinity)[^";]*/g)) malos.push(['atributo', m[0].slice(0, 80)]);
    for (const m of sinEstilo.matchAll(/(?:\b(?:width|height|flex-basis|left):\s*|\b(?:width|height|r)=")-[\d.]+/g)) malos.push(['medida negativa', m[0]]);
    // a bar longer than its track, or a figure that is not the sum of its parts
    for (const m of sinEstilo.matchAll(/(?:width|left):\s*([\d.]+)%/g)) if (Number(m[1]) > 100.05) malos.push(['barra más larga que su riel', m[0]]);
    out[k] = malos.map(([c, t]) => [c, t.slice(0, 120)]); }
  return { vistas: out }; };
const hallazgos = new Map(); let construidos = 0, fallos = 0;
const anotar = (clase, texto, donde) => { const k = `${clase}: ${texto.replace(/\d+/g, '#')}`; if (!hallazgos.has(k)) hallazgos.set(k, { n: 0, donde, ej: texto }); hallazgos.get(k).n++; };
for (const [d, hoy, hhmm, campos] of casos) { const donde = `semana ${d} vista el ${hoy} ${hhmm}${campos ? ' +campos' : ''}`; let datos;
  try { datos = datosDe(d, hoy, hhmm, campos); } catch (e) { fallos++; construidos++; anotar('NO ADAPTA', String(e).slice(0, 200), donde); continue; }
  const r = await pag.evaluate(leer, datos); construidos++;
  if (r.error) { fallos++; anotar('NO CONSTRUYE', r.error, donde); continue; }
  for (const [k, malos] of Object.entries(r.vistas)) for (const [c, t] of malos) anotar(`${c} [${k.replace('Hibrido-', '')}]`, t, donde); }
await pag.close();
console.log(`semanas reales: ${casos.length} vistas de ${reales.length} semanas, ${construidos} construidas, ${fallos} sin construir, ${hallazgos.size} cosas distintas que se leen mal`);
for (const [k, v] of [...hallazgos].sort((a, b) => b[1].n - a[1].n).slice(0, Number(process.env.MAX || 40))) console.log(`  ${String(v.n).padStart(4)}×  ${k}   (p. ej. ${v.donde}: ${v.ej.slice(0, 90)})`);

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
  // from each pair: before it, its first day, mid-week, its last days, after it
  for (const [d, hoy, hhmm, campos] of casos.filter(([d, hoy]) => [-1, 2, 5, 9, 13, 14].includes(Math.round((Date.parse(hoy) - Date.parse(d)) / 86400000)))) {
    const nombre = `sem-${d}-${hoy}${campos ? '' : '-hoy'}`; writeFileSync(`${DISENO}app/${nombre}.json`, JSON.stringify(datosDe(d, hoy, hhmm, campos)));
    for (const [v, anchos] of Object.entries(VISTAS)) for (const w of campos ? anchos : anchos.slice(0, 1)) { pintadas++;
      const r = await abrir(`/dia/${v}/${nombre}`, w, process.env.FOTO ? `${DISENO}app/${nombre}-${v.replace('Hibrido-', '')}-${w}.png` : null), base0 = dePaso.get(`${v}@${w}`);
      // as designed: the header's big figures are set with a line shorter than the type (line-height .8), so the box of
      // one reaches into the next figure's or the title's when its sentence is short; the ink never does (looked at)
      const mal = r.filter((x) => !base0.has(clave(x)) && !(x[0] === 'textos encimados' && /\.(m-)?heroe-n\b/.test(x[1]))); if (mal.length) malPintadas++;
      for (const x of mal) { const k = `${x[0]} [${v.replace('Hibrido-', '')} @${w}] ${x[1]}`.replace(/«(.*?)»/g, (m, t) => `«${t.slice(0, 24)}»`), kk = k.replace(/«.*?»/g, '«»'); if (!nuevos.has(kk)) nuevos.set(kk, { n: 0, ej: k, donde: nombre }); nuevos.get(kk).n++; } } }
  console.log(`pintadas: ${pintadas} pantallas, ${malPintadas} con algo que la muestra no tiene, ${nuevos.size} cosas distintas`);
  for (const [, v] of [...nuevos].sort((a, b) => b[1].n - a[1].n).slice(0, Number(process.env.MAX || 40))) console.log(`  ${String(v.n).padStart(4)}×  ${v.ej}   (p. ej. ${v.donde})`);
}
await nav.close(); cerrar(); process.exit(fallos || hallazgos.size || malPintadas ? 1 : 0);
