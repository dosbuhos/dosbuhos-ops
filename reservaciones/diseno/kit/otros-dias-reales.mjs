// The day states that wait for approval (src/mz-dias.mjs) run over the real service days (comparar/dias-reales.txt): every
// open day as a day already served, as a day ahead (when the day before has no service, as the day the page lands on) and
// as today with nobody booked. Each must build, land on the right day and print no nonsense. VER=1 also paints each one
// at its frame's widths and reports what does not fit that the made-up days (dias-de-muestra.mjs) do not already do.
// These pages are mock-ups until approved, so this is not a reference check: it is an early look at how they stand real days.
//   DISENO=<path to reservaciones/diseno/> [VER=1] [DIA=2026-11-28] [FOTO=1] node otros-dias-reales.mjs
// Run it from a copy of the kit that has its packages (npm ci), as build.mjs and canvas.mjs; with VER, build the eight
// Dia-* previews first (node build.mjs mz-Dia-tel-cerrado ...): what they do at each width is the design.
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { load } from 'cheerio';
import { kitCon } from './otro-dia.mjs';
import { documento } from './build.mjs';

const KIT = new URL('.', import.meta.url).pathname, DISENO = process.env.DISENO || new URL('..', import.meta.url).pathname;
const { semanasReales, enElMomento, momento } = await import(`${DISENO}comparar/dias-reales.mjs`);
const { adaptar } = await import(`${DISENO}app/adaptar.js`);
const sumar = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

// ---- the cases: [name, the state it must come out in, the day it must land on, the day's input] ----
const casos = [];
for (const s of semanasReales()) for (const d of s.dias.filter((x) => x.abierto && (!process.env.DIA || x.fecha === process.env.DIA))) {
  const D = d.fecha;
  // already served: seen from the next day at 13:40, as OpenTable and Parrot left it
  { const T = sumar(D, 1), ahora = momento(T, '13:40');
    casos.push([`pasado-${D}`, 'pasado', D, () => adaptar(enElMomento(s, T, ahora, { campos: true }), { fecha: D, ahora })]); }
  // ahead: seen from the day before at 16:20. When that day has no service the page is asked for it and must land here.
  { const T = sumar(D, -1), ahora = momento(T, '16:20'), ayer = s.dias.find((x) => x.fecha === T), cerrado = !!ayer && !ayer.abierto && !(ayer.reservas || []).length;
    casos.push([`${cerrado ? 'cerrado' : 'adelante'}-${D}`, cerrado ? 'cerrado' : 'adelante', D, () => adaptar(enElMomento(s, T, ahora, { campos: true }), { fecha: cerrado ? T : D, ahora })]); }
  // today with nobody booked: 12:40, with the day's bookings taken away
  { const ahora = momento(D, '12:40');
    casos.push([`vacio-${D}`, 'hoy', D, () => { const r = enElMomento(s, D, ahora, { campos: true }), x = r.dias.find((y) => y.fecha === D);
      x.reservas = []; x.totales = { reservas: 0, personas: 0, canceladas: 0, noLlegaron: 0, porLlegar: 0 }; return adaptar(r, { fecha: D, ahora }); }]); }
}

// ---- 1. build and read ----
const SIN_SENTIDO = /undefined|NaN|\bnull\b|\[object|Invalid|Infinity/, NEGATIVO = /(^|[\s(])-\d/, SUELTO = /\s[,.;:](\s|$)|\(\s*\)|,\s*,|\.\s*\.(?!\.)|^[.;:]|^,\s*$/, VACIO = /\bmesa\s+,|\ben la\s*[.,]|\bpara\s*[.,]/;
const PLURAL = /(^|[^\d.,:])1 (personas|mesas|grupos|reservaciones|canceladas|veces|días|visitas|celebran|alergias|boletos)\b|(^|[^\d.,:])0 (min|h)\b/, CERO = /\ben 0 [a-záéíóúñ]+/;
/* What reads wrong in one page's markup: [kind, text]. */
const leer = (html) => { const $ = load(html), nodos = [], malos = [];
  $('style, script').remove();
  const andar = (n) => { for (const c of n.children || []) { if (c.type === 'text') { const t = c.data.replace(/\s+/g, ' ').trim(); if (t) nodos.push(t); } else andar(c); } };
  andar($.root()[0]); $('[aria-label]').each((_, e) => nodos.push(`aria: ${$(e).attr('aria-label')}`));
  for (const t of nodos) { if (SIN_SENTIDO.test(t)) malos.push(['sin sentido', t]); if (NEGATIVO.test(t)) malos.push(['negativo', t]); if (SUELTO.test(t)) malos.push(['puntuación suelta', t]); if (t !== 'Mesa' && VACIO.test(t)) malos.push(['le falta el dato', t]); if (CERO.test(t)) malos.push(['cuenta de cero', t]); }
  $('.fi-meta .neg, .cd-mesa, .c-m, .fl-mesa').each((_, e) => { if (/^(Mesa)?\s*$/.test($(e).text())) malos.push(['le falta el dato', `mesa vacía en .${$(e).attr('class')}`]); });
  const todo = nodos.join(' '); for (let m, re = new RegExp(PLURAL.source, 'g'); (m = re.exec(todo));) malos.push(['plural', todo.slice(Math.max(0, m.index - 30), m.index + 30)]);
  const sinEstilo = html.replace(/<style[\s\S]*?<\/style>/g, '');
  for (const m of sinEstilo.matchAll(/[\w-]+(?:="|:\s*)[^";]*(?:NaN|undefined|Infinity)[^";]*/g)) malos.push(['atributo', m[0].slice(0, 80)]);
  for (const m of sinEstilo.matchAll(/(?:\b(?:width|height|flex-basis):\s*|\b(?:width|height|r)=")-[\d.]+/g)) malos.push(['medida negativa', m[0]]);
  return malos.map(([c, t]) => [c, t.slice(0, 110)]); };

mkdirSync(`${KIT}out`, { recursive: true });
const hallazgos = new Map(), paginas = []; let construidos = 0, fallos = 0;
const anotar = (clase, texto, donde) => { const k = `${clase}: ${texto.replace(/^(aria: [\d:]+, )[^,]+/, '$1Nombre').replace(/\d+/g, '#')}`; if (!hallazgos.has(k)) hallazgos.set(k, { n: 0, donde }); hallazgos.get(k).n++; };
const cuenta = {};
for (const [nombre, estado, dia, datosDe] of casos) { construidos++; cuenta[estado] = (cuenta[estado] || 0) + 1;
  let datos, p; try { datos = datosDe(); p = await kitCon(datos, 'src/mz-dias.mjs', 'real'); } catch (e) { fallos++; anotar('NO CONSTRUYE', String((e && e.stack) || e).split('\n').slice(0, 3).join(' | ').slice(0, 400), nombre); continue; }
  // the day it landed on, and the state: asked for a day without service, the page shows the next one that has it
  const modo = datos.HOY === datos.DIA ? 'hoy' : datos.DIA < datos.HOY ? 'pasado' : datos.CERRADO ? 'cerrado' : 'adelante';
  if (datos.DIA !== dia) anotar('OTRO DÍA', `pedido ${dia}, salió ${datos.DIA}`, nombre);
  if (modo !== estado) anotar('OTRO ESTADO', `esperado ${estado}, salió ${modo}`, nombre);
  for (const [k, v] of [['tel', p.tel], ['pc', p.pc]]) { for (const [c, t] of leer(v.html)) anotar(`${c} [${estado} ${k}]`, t, nombre); paginas.push([nombre, estado, k, v]); } }
console.log(`otros días, sobre los días reales: ${construidos} días construidos (${Object.entries(cuenta).map(([k, n]) => `${n} ${k}`).join(', ')}), ${fallos} sin construir, ${hallazgos.size} cosas distintas que se leen mal`);
for (const [k, v] of [...hallazgos].sort((a, b) => b[1].n - a[1].n).slice(0, Number(process.env.MAX || 60))) console.log(`  ${String(v.n).padStart(4)}×  ${k}   (p. ej. ${v.donde})`);

// ---- 2. paint and measure ----
let malPintadas = 0;
if (process.env.VER) {
  const { medir } = await import(`${DISENO}comparar/medir.mjs`);
  const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
  const nav = await pw.chromium.launch(existsSync('/usr/bin/google-chrome') ? { executablePath: '/usr/bin/google-chrome', args: ['--no-first-run', '--disable-background-networking'] } : {});
  const ANCHOS = { tel: [390], pc: [1440, 1366, 1024] }, clave = ([c, t]) => `${c} ${t.replace(/«.*?»/g, '«»')}`;
  const abrir = async (archivo, ancho, foto) => { const ctx = await nav.newContext({ viewport: { width: ancho, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' }), p = await ctx.newPage(), errores = [];
    p.on('pageerror', (e) => errores.push(String(e).slice(0, 200))); await p.goto(`file://${KIT}out/${archivo}.html`); await p.evaluate(() => document.fonts.ready);
    const r = errores.length ? errores.map((e) => ['ERROR', e]) : await p.evaluate(medir, 'body'); if (foto) await p.screenshot({ path: foto, fullPage: true }); await ctx.close(); return r; };
  // what the made-up days do at each width is the design: only what real days add is reported
  const dePaso = { tel: new Map(), pc: new Map() };
  for (const [k, marcos] of [['tel', ['Dia-tel-cerrado', 'Dia-tel-pasado', 'Dia-tel-adelante', 'Dia-tel-vacio']], ['pc', ['Dia-cerrado', 'Dia-pasado', 'Dia-adelante', 'Dia-vacio']]]) for (const w of ANCHOS[k]) { const set = new Set();
    for (const m of marcos) { if (!existsSync(`${KIT}out/${m}.html`)) throw new Error(`falta out/${m}.html: node build.mjs mz-${m}`); for (const x of await abrir(m, w)) set.add(clave(x)); } dePaso[k].set(w, set); }
  const nuevos = new Map(); let pintadas = 0;
  for (const [nombre, estado, k, v] of paginas) { const archivo = `real-${nombre}-${k}`; writeFileSync(`${KIT}out/${archivo}.html`, documento({ css: v.css, html: v.html, meta: { titulo: archivo } }));
    for (const w of ANCHOS[k]) { pintadas++; const r = await abrir(archivo, w, process.env.FOTO ? `${KIT}out/${archivo}-${w}.png` : null), base0 = dePaso[k].get(w);
      const mal = r.filter((x) => !base0.has(clave(x))); if (mal.length) malPintadas++;
      for (const x of mal) { const kk = `${x[0]} [${estado} ${k} @${w}] ${x[1]}`.replace(/«(.*?)»/g, (m, t) => `«${t.slice(0, 24)}»`), k2 = kk.replace(/«.*?»/g, '«»'); if (!nuevos.has(k2)) nuevos.set(k2, { n: 0, ej: kk, donde: nombre }); nuevos.get(k2).n++; } } }
  console.log(`pintadas: ${pintadas} pantallas, ${malPintadas} con algo que los días de muestra no tienen, ${nuevos.size} cosas distintas`);
  for (const [, v] of [...nuevos].sort((a, b) => b[1].n - a[1].n).slice(0, Number(process.env.MAX || 60))) console.log(`  ${String(v.n).padStart(4)}×  ${v.ej}   (p. ej. ${v.donde})`);
  await nav.close();
}
process.exit(fallos || hallazgos.size || malPintadas ? 1 : 0);
