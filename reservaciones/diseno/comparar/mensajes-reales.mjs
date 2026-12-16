// Runs the Mensajes pages over the real conversations (conv-real.mjs: what the app's database held on 16 Dec 2026,
// without names, contacts or texts) for the three periods, each tab, a team filter, what needs a person, with a
// conversation open of each kind, as a host, and with pieces missing (nothing waiting, nothing at all). For each: the
// adapter and construir() must not fail, and no view may print nonsense (undefined, NaN, "1 conversaciones", a hole).
//   node mensajes-reales.mjs           the build check
//   VER=1 node mensajes-reales.mjs     also paints them at the widths people use and reports what does not fit, setting
//                                      aside what the sample itself does                       FOTO=1: keeps ../app/men-*.png
//   DICE=1 node mensajes-reales.mjs    prints what each case says (DICE=tel, conv: the phone's pages)
import { writeFileSync } from 'node:fs';
import { servir, DISENO } from './servir.mjs';
import { conversacionesReales, envConv, detalleReal } from './conv-real.mjs';
import { adaptar, adaptarConversaciones } from '../app/adaptar.js';
import { medir } from './medir.mjs';
await import('../kit/empaca.mjs');
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const { base, cerrar } = await servir(), nav = await pw.chromium.launch();
const PC = process.env.ANCHOS ? process.env.ANCHOS.split(',').map(Number) : [1440, 1366, 1024], TEL = [390, 360, 430];
const VISTAS = { 'Hibrido-mensajes': PC, 'Hibrido-tel-mensajes': TEL, 'Hibrido-tel-conversacion': TEL };
const MUESTRA_DE = {};
const DICE_DE = { 1: 'Hibrido-mensajes', tel: 'Hibrido-tel-mensajes', conv: 'Hibrido-tel-conversacion' };
const AHORA = Date.parse('2026-12-16T14:30:00Z'), HOY = '2026-12-16';
const masDias = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const lunes = (f) => masDias(f, -((new Date(`${f}T12:00:00Z`).getUTCDay() + 6) % 7));
// the week that has today, as the API answers one with nothing booked: the bar above the page is said from it
const semanaDe = (hoy, ahora) => { const desde = lunes(hoy);
  return { hoy, desde, hasta: masDias(desde, 6), anterior: masDias(desde, -7), siguiente: masDias(desde, 7), feedDesde: '2026-09-02', fresco: { reservas: ahora - 240000, huespedes: true, errorHuespedes: '' }, sinTelefono: [], sinHuesped: 0, yo: { nombre: 'Prueba', ventas: true },
    dias: [0, 1, 2, 3, 4, 5, 6].map((k) => { const fecha = masDias(desde, k); return { fecha, hoy: fecha === hoy, pasado: fecha < hoy, abierto: k >= 2, totales: { reservas: 0, personas: 0, canceladas: 0, noLlegaron: 0, porLlegar: 0 }, reservas: [], sinReservar: null, vinieron: null, pronostico: null, clima: null, normal: null }; }) }; };
const ENV = envConv(AHORA), YO = (ventas) => ({ nombre: 'Prueba Uno', rol: ventas ? 'admin' : 'viewer', ventas, gerencia: ventas, admin: ventas });
const C30 = await conversacionesReales(30, AHORA, YO(true), ENV), C7 = await conversacionesReales(7, AHORA, YO(true), ENV), C90 = await conversacionesReales(90, AHORA, YO(true), ENV);
const con = (r, f) => { const x = structuredClone(r); f(x); return x; };
const caso = async (r, opts = {}) => { const det = opts.sel ? await detalleReal(ENV, opts.sel) : null; return [r, det, { ahora: AHORA, ...opts }]; };
const id = (xs, f) => (xs.find(f) || {}).id;
const PIPE = ['contactado', 'propuesta'];
const casos = [
  ['30 días, como se leyó', await caso(C30, { sel: id(C30.seguimiento, (x) => !PIPE.includes(x.estado)) })],
  ['30 días, por atender', await caso(C30, { pestana: 'Por atender', sel: id(C30.seguimiento, (x) => x.sinRespuesta) })],
  ['30 días, en contacto, una sin movimiento', await caso(C30, { pestana: 'En contacto', sel: id(C30.seguimiento, (x) => x.sinMovimiento) })],
  ['30 días, cerradas', await caso(C30, { pestana: 'Cerradas', sel: id(C30.cerradas, (x) => x.estado === 'ganada') || id(C30.cerradas, () => true) })],
  ['7 días', await caso(C7, { sel: id(C7.seguimiento, () => true) })], ['90 días', await caso(C90, { sel: id(C90.cerradas, (x) => x.estado === 'descartado') })],
  ['30 días, equipo Eventos', await caso(C30, { equipo: 'eventos', sel: id(C30.seguimiento, (x) => x.area === 'eventos') })],
  ['30 días, por resolver', await caso(C30, { resolver: true })],
  ['30 días, un anfitrión', await caso({ ...C30, yo: YO(false) }, { sel: id(C30.seguimiento, (x) => x.valor) })],
  ['30 días, un correo abierto', await caso(C30, { sel: id(C30.seguimiento, (x) => x.canal === 'correo') })],
  ['30 días, uno con teléfono', await caso(C30, { sel: id([...C30.seguimiento, ...C30.cerradas], (x) => /\d{4}$/.test(x.contacto || '')) })],
  ['30 días, uno sin nadie asignado', await caso(con(C30, (r) => { const x = r.seguimiento.find((y) => !PIPE.includes(y.estado)); x.asignado = ''; }), { sel: id(C30.seguimiento, (x) => !PIPE.includes(x.estado)) })],
  ['30 días, nadie espera', await caso(con(C30, (r) => { r.seguimiento = r.seguimiento.filter((x) => PIPE.includes(x.estado)); r.resumen.porAtender = 0; }))],
  ['nada en el periodo', await caso(con(C30, (r) => { r.seguimiento = []; r.cerradas = []; r.conversaciones = []; r.semanas = r.semanas.map((x) => ({ ...x, equipo: 0, tito: 0 }));
    Object.assign(r.resumen, { total: 0, calificadas: 0, titoSolo: 0, porAtender: 0, contactados: 0, cerradas: 0, ganadas: 0, perdidas: 0, sinMovimiento: 0 }); r.resumen.correo.otros = 0; r.estado = { ultima: null }; r.resumen.correo.ultima = null; }))],
];
const datosDe = ([r, det, opts]) => ({ ...adaptar(semanaDe(HOY, AHORA), { fecha: HOY, ahora: AHORA }), ...adaptarConversaciones(r, det, opts) });

// ---- 1. build and read ----
const pag = await nav.newPage(); await pag.goto(base);
const leer = async (datos) => { const { construir } = await import('./dia.js'); let vistas; try { vistas = construir(datos).vistas; } catch (e) { return { error: String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ').slice(0, 500) }; }
  const SIN_SENTIDO = /undefined|NaN|\bnull\b|\[object|Invalid|Infinity/, NEGATIVO = /(^|[\s(])-\d|\$-|−\$?0\b/, SUELTO = /\s[,.;:](\s|$)|\(\s*\)|,\s*,|\.\s*\.(?!\.)|^[.;:]|^,\s*$/, HUECO = /\bal\s+de\b|\bdel\s+al\b|\bde\s+a\b|\bel\s+y\b|:\s*\.$|\ba\s+\.|,\s*%|\bde\s+\.|\ben\s+\.|\bva\s+\.|contra\s*,|\bde\s*°|,\s*°/;
  const PLURAL = /(^|[^\d.,:$])1 (personas|cuentas|piezas|días|semanas|comensales|visitas|botellas|copas|reservaciones|etiquetas|llegaron|cancelaron|reseñas|menciones|estrellas|conversaciones|chats|correos|abiertas|ganadas|perdidas|resueltas)\b|(^|[^\d.,:$])(?:[02-9]|\d\d+) (persona|cuenta|pieza|comensal|visita|botella|copa|reservación|reseña|mención) /;
  const out = {}, dice = {};
  for (const k of Object.keys(vistas).filter((x) => /mensajes|conversacion/.test(x))) { const html = vistas[k]; if (html == null) { out[k] = [['no hay página', '']]; continue; }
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
console.log(`mensajes reales: ${casos.length} casos, ${Object.keys(VISTAS).length} páginas cada uno, ${fallos} sin construir, ${hallazgos.size} cosas distintas que se leen mal`);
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
  for (const [i, [donde, par]] of casos.entries()) { if (solo && !solo.includes(i + 1)) continue; const nombre = `men-${String(i + 1).padStart(2, '0')}`; writeFileSync(`${DISENO}app/${nombre}.json`, JSON.stringify(datosDe(par)));
    for (const [v, anchos] of Object.entries(VISTAS)) for (const w of anchos) { pintadas++;
      const m = await abrir(`/dia/${v}/${nombre}`, w, process.env.FOTO ? `${DISENO}app/${nombre}-${v.replace('Hibrido-', '')}-${w}.png` : null), base0 = dePaso.get(`${v}@${w}`);
      // as designed: the header's big figure is set with a line shorter than the type (see semanas-reales.mjs)
      const mal = m.filter((x) => !base0.has(clave(x)) && !(x[0] === 'textos encimados' && /\.(m-)?heroe-n\b/.test(x[1]))); if (mal.length) malPintadas++;
      for (const x of mal) { const k = `${x[0]} [${v.replace('Hibrido-', '')} @${w}] ${x[1]}`.replace(/«(.*?)»/g, (q, t) => `«${t.slice(0, 28)}»`), kk = k.replace(/«.*?»/g, '«»'); if (!nuevos.has(kk)) nuevos.set(kk, { n: 0, ej: k, donde }); nuevos.get(kk).n++; } } }
  console.log(`pintadas: ${pintadas} pantallas, ${malPintadas} con algo que la muestra no tiene, ${nuevos.size} cosas distintas`);
  for (const [, v] of [...nuevos].sort((a, b) => b[1].n - a[1].n).slice(0, Number(process.env.MAX || 40))) console.log(`  ${String(v.n).padStart(4)}×  ${v.ej}   (p. ej. ${v.donde})`);
}
await nav.close(); cerrar(); process.exit(fallos || hallazgos.size || malPintadas ? 1 : 0);
