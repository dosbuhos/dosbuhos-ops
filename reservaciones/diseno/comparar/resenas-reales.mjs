// Runs the Reseñas pages over the real reviews (res-real.mjs: what the app's database held on 16 Dec 2026, without
// authors or texts) for the three periods, as each tab and filter shows them, with a review open of each kind, and
// with pieces missing (no guest counts, no Google figures, nothing waiting, no reviews at all). For each: the adapter
// and construir() must not fail, and no view may print nonsense (undefined, NaN, "1 reseñas", a sentence with a hole).
//   node resenas-reales.mjs           the build check
//   VER=1 node resenas-reales.mjs     also paints them at the widths people use and reports what does not fit, setting
//                                     aside what the sample itself does                       FOTO=1: keeps ../app/res-*.png
//   DICE=1 node resenas-reales.mjs    prints what each case says (DICE=dicen, tel, tel-dicen, ficha: the other pages)
import { writeFileSync } from 'node:fs';
import { servir, DISENO } from './servir.mjs';
import { resenasReales, LEIDO } from './res-real.mjs';
import { adaptar, adaptarResenas } from '../app/adaptar.js';
import { medir } from './medir.mjs';
await import('../kit/empaca.mjs');
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const { base, cerrar } = await servir(), nav = await pw.chromium.launch();
const PC = process.env.ANCHOS ? process.env.ANCHOS.split(',').map(Number) : [1440, 1366, 1024], TEL = [390, 360, 430];
const VISTAS = { 'Hibrido-resenas': PC, 'Hibrido-resenas-dicen': PC, 'Hibrido-tel-resenas': TEL, 'Hibrido-tel-resena': TEL, 'Hibrido-tel-resenas-dicen': TEL };
const MUESTRA_DE = { 'Hibrido-tel-resenas-dicen': 'Hibrido-tel-resenas' };
const DICE_DE = { 1: 'Hibrido-resenas', dicen: 'Hibrido-resenas-dicen', tel: 'Hibrido-tel-resenas', ficha: 'Hibrido-tel-resena', 'tel-dicen': 'Hibrido-tel-resenas-dicen' };
const AHORA = LEIDO + 25 * 60_000, HOY = '2026-12-16';
const masDias = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const lunes = (f) => masDias(f, -((new Date(`${f}T12:00:00Z`).getUTCDay() + 6) % 7));
// the week that has today, as the API answers one with nothing booked: the bar above the page is said from it
const semanaDe = (hoy, ahora) => { const desde = lunes(hoy);
  return { hoy, desde, hasta: masDias(desde, 6), anterior: masDias(desde, -7), siguiente: masDias(desde, 7), feedDesde: '2026-09-02', fresco: { reservas: ahora - 240000, huespedes: true, errorHuespedes: '' }, sinTelefono: [], sinHuesped: 0, yo: { nombre: 'Prueba', ventas: true },
    dias: [0, 1, 2, 3, 4, 5, 6].map((k) => { const fecha = masDias(desde, k); return { fecha, hoy: fecha === hoy, pasado: fecha < hoy, abierto: k >= 2, totales: { reservas: 0, personas: 0, canceladas: 0, noLlegaron: 0, porLlegar: 0 }, reservas: [], sinReservar: null, vinieron: null, pronostico: null, clima: null, normal: null }; }) }; };
const yo = (gerencia) => ({ nombre: 'Prueba', ventas: gerencia, gerencia, admin: false });
const R90 = await resenasReales('90', AHORA), R365 = await resenasReales('365', AHORA), RT = await resenasReales('todo', AHORA);
const con = (r, f) => { const x = structuredClone(r); f(x); return x; };
const caso = (r, opts = {}, ger = true) => [{ ...r, yo: yo(ger) }, { ahora: AHORA, ...opts }];
const primera = (r, f) => (r.resenas.find(f) || {}).id;
// a review of two stars with text still waiting, with its draft (the real period has none)
const R2 = con(R90, (r) => { const x = r.resenas.find((y) => y.estrellas <= 2 && y.texto) || r.resenas.find((y) => y.texto); x.respuesta = ''; x.estado = ''; x.estrellas = 2; x.prioridad = 'alta'; x.borrador = 'Borrador de prueba de una respuesta en nuestra voz, del largo de una real, con una disculpa y una invitación a escribirnos.'; r.porResponder.unshift(x); r.resumen.porResponder++; });
const casos = [
  ['90 días, como se leyó', caso(R90, { sel: primera(R90, (x) => !x.respuesta && x.estado === '') })],
  ['90 días, por responder', caso(R90, { pestana: 'Por responder', sel: R90.porResponder[0] && R90.porResponder[0].id })],
  ['90 días, respondidas', caso(R90, { pestana: 'Respondidas', sel: primera(R90, (x) => !!x.respuesta && !!x.texto) })],
  ['90 días, una respondida sin texto abierta', caso(R90, { sel: primera(R90, (x) => !!x.respuesta && !x.texto) })],
  ['12 meses', caso(R365, { sel: primera(R365, (x) => x.estrellas <= 2 && !!x.texto) })], ['todo', caso(RT, { sel: primera(RT, (x) => x.estrellas === 3) })],
  ['90 días, filtro 3 o menos', caso(R90, { filtro: 'bajas' })], ['90 días, filtro con comentario', caso(R90, { filtro: 'comentario', sel: primera(R90, (x) => !!x.texto && (x.personal || []).length) })],
  ['90 días, filtro nombran', caso(R90, { filtro: 'nombran' })], ['12 meses, filtro 4 estrellas', caso(R365, { filtro: 'cuatro' })],
  ['90 días, quien no es gerencia', caso(R90, { sel: R90.porResponder[0] && R90.porResponder[0].id }, false)],
  ['90 días, una de dos estrellas por responder, con texto', caso(R2, { sel: R2.porResponder[0].id })],
  ['90 días, nada por responder', caso(con(R90, (r) => { r.porResponder = []; r.resumen.porResponder = 0; for (const x of r.resenas) if (!x.respuesta) { x.respuesta = 'Gracias.'; x.estado = 'respondida'; } }))],
  ['90 días, sin comensales ni Google', caso(con(R90, (r) => { r.comensales = []; r.resumen.promedioGoogle = null; r.resumen.totalGoogle = null; r.resumen.actualizadoGoogle = null; r.google = { conectada: null }; }))],
  ['90 días, sin periodo anterior ni temas', caso(con(R90, (r) => { r.resumen.antes = null; r.temas = []; r.personal = []; r.quienes = { paises: [], origenes: [], idiomas: [], ocasiones: [], grupos: [] }; for (const x of r.resenas) { x.temas = []; x.personal = []; x.pais = ''; x.origen = ''; x.ocasion = ''; x.grupo = ''; } }))],
  ['sin reseñas', caso(con(R90, (r) => { r.resenas = []; r.porResponder = []; r.distribucion = r.distribucion.map((d) => ({ ...d, n: 0 })); r.temas = []; r.personal = []; Object.assign(r.resumen, { n: 0, promedio: null, antes: null, respondidas: null, porResponder: 0, conTexto: 0 }); }))],
];
const datosDe = ([r, opts]) => ({ ...adaptar(semanaDe(HOY, AHORA), { fecha: HOY, ahora: AHORA }), ...adaptarResenas(r, opts) });

// ---- 1. build and read ----
const pag = await nav.newPage(); await pag.goto(base);
const leer = async (datos) => { const { construir } = await import('./dia.js'); let vistas; try { vistas = construir(datos).vistas; } catch (e) { return { error: String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ').slice(0, 500) }; }
  const SIN_SENTIDO = /undefined|NaN|\bnull\b|\[object|Invalid|Infinity/, NEGATIVO = /(^|[\s(])-\d|\$-|−\$?0\b/, SUELTO = /\s[,.;:](\s|$)|\(\s*\)|,\s*,|\.\s*\.(?!\.)|^[.;:]|^,\s*$/, HUECO = /\bal\s+de\b|\bdel\s+al\b|\bde\s+a\b|\bel\s+y\b|:\s*\.$|\ba\s+\.|,\s*%|\bde\s+\.|\ben\s+\.|\bva\s+\.|contra\s*,|\bde\s*°|,\s*°/;
  const PLURAL = /(^|[^\d.,:$])1 (personas|cuentas|piezas|días|semanas|comensales|visitas|botellas|copas|reservaciones|etiquetas|llegaron|cancelaron|reseñas|menciones|estrellas)\b|(^|[^\d.,:$])(?:[02-9]|\d\d+) (persona|cuenta|pieza|comensal|visita|botella|copa|reservación|reseña|mención) /;
  const out = {}, dice = {};
  for (const k of Object.keys(vistas).filter((x) => /resena/.test(x))) { const html = vistas[k]; if (html == null) { out[k] = [['no hay página', '']]; continue; }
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
console.log(`reseñas reales: ${casos.length} casos, ${Object.keys(VISTAS).length} páginas cada uno, ${fallos} sin construir, ${hallazgos.size} cosas distintas que se leen mal`);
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
  for (const [i, [donde, par]] of casos.entries()) { if (solo && !solo.includes(i + 1)) continue; const nombre = `res-${String(i + 1).padStart(2, '0')}`; writeFileSync(`${DISENO}app/${nombre}.json`, JSON.stringify(datosDe(par)));
    for (const [v, anchos] of Object.entries(VISTAS)) for (const w of anchos) { pintadas++;
      const m = await abrir(`/dia/${v}/${nombre}`, w, process.env.FOTO ? `${DISENO}app/${nombre}-${v.replace('Hibrido-', '')}-${w}.png` : null), base0 = dePaso.get(`${v}@${w}`);
      // as designed: the header's big figure is set with a line shorter than the type (see semanas-reales.mjs)
      const mal = m.filter((x) => !base0.has(clave(x)) && !(x[0] === 'textos encimados' && /\.(m-)?heroe-n\b/.test(x[1]))); if (mal.length) malPintadas++;
      for (const x of mal) { const k = `${x[0]} [${v.replace('Hibrido-', '')} @${w}] ${x[1]}`.replace(/«(.*?)»/g, (q, t) => `«${t.slice(0, 28)}»`), kk = k.replace(/«.*?»/g, '«»'); if (!nuevos.has(kk)) nuevos.set(kk, { n: 0, ej: k, donde }); nuevos.get(kk).n++; } } }
  console.log(`pintadas: ${pintadas} pantallas, ${malPintadas} con algo que la muestra no tiene, ${nuevos.size} cosas distintas`);
  for (const [, v] of [...nuevos].sort((a, b) => b[1].n - a[1].n).slice(0, Number(process.env.MAX || 40))) console.log(`  ${String(v.n).padStart(4)}×  ${v.ej}   (p. ej. ${v.donde})`);
}
await nav.close(); cerrar(); process.exit(fallos || hallazgos.size || malPintadas ? 1 : 0);
