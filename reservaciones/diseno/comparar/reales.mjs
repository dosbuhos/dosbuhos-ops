// Runs the new day page over real service days (dias-reales.txt): every open day at each half hour of service, the way
// /api/semana answers today and again with the five fields it is still to gain, and once per booking with that booking
// open in the card. For each: adaptar() and construir() must not fail and no view may print nonsense (undefined, NaN, a
// negative wait, "1 personas", a "Mesa" with nothing after it).
//   node reales.mjs                       the build check
//   VER=1 node reales.mjs                 also paints three clocks of each day through the shell, at the widths people
//                                         use, and audits the layout against what the sample itself does
//   DIA=2026-11-28 HORA=14:30 node ...    one day, one clock       FOTO=1 with VER: writes ../app/real-*.png to look at
import { writeFileSync } from 'node:fs';
import { servir, DISENO } from './servir.mjs';
import { semanasReales, enElMomento, momento } from './dias-reales.mjs';
import { adaptar } from '../app/adaptar.js';
await import('../kit/empaca.mjs');
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const { base, cerrar } = await servir(), nav = await pw.chromium.launch();
const VISTAS = { 'Hibrido-reservas': [1440, 1366, 1024], 'Hibrido-reservas-mesas': [1440, 1366, 1024], 'Hibrido-tel-reservas': [390, 360, 430], 'Hibrido-tel-ficha': [390, 360, 430], 'Hibrido-tel-resumen': [390, 360, 430] };
const semanas = semanasReales(), dias = semanas.flatMap((s) => s.dias.filter((d) => d.abierto && (!process.env.DIA || d.fecha === process.env.DIA)).map((d) => [s, d.fecha]));
const RELOJES = process.env.HORA ? [process.env.HORA] : Array.from({ length: 18 }, (_, i) => `${String(10 + Math.floor((i + 1) / 2)).padStart(2, '0')}:${i % 2 ? '00' : '30'}`);

// ---- 1. build and read ----
const pag = await nav.newPage(); await pag.goto(base);
/* Runs in the page: builds one day and returns what looks wrong in each view. */
const construirYLeer = async ({ semana, fecha, ahora, seleccion }) => {
  const [{ construir }, { adaptar }] = await Promise.all([import('./dia.js'), import('./adaptar.js')]);
  let vistas; try { vistas = construir(adaptar(semana, { fecha, ahora, seleccion, seleccionTel: seleccion || undefined })).vistas; } catch (e) { return { error: String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ').slice(0, 500) }; }
  const SIN_SENTIDO = /undefined|NaN|\bnull\b|\[object|Invalid|Infinity/, NEGATIVO = /(^|[\s(])-\d/, SUELTO = /\s[,.;:](\s|$)|\(\s*\)|,\s*,|\.\s*\.(?!\.)|^[.;:]|^,\s*$/, VACIO = /\bmesa\s+,|\ben la\s*[.,]|\bpara\s*[.,]/;
  const PLURAL = /(^|[^\d.,:])1 (personas|mesas|grupos|reservaciones|canceladas|veces|días|visitas|celebran|alergias)\b|(^|[^\d.,:])0 (min|h)\b/;
  const out = {};
  for (const [k, html] of Object.entries(vistas)) { const e = document.createElement('div'); e.innerHTML = html; const malos = [], nodos = [];
    const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) { if (['STYLE', 'SCRIPT'].includes(n.parentElement.tagName)) continue; const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (t) nodos.push(t); }
    for (const el of e.querySelectorAll('[aria-label]')) nodos.push(`aria: ${el.getAttribute('aria-label')}`);
    for (const t of nodos) { if (SIN_SENTIDO.test(t)) malos.push(['sin sentido', t]); if (NEGATIVO.test(t)) malos.push(['negativo', t]); if (SUELTO.test(t)) malos.push(['puntuación suelta', t]); if (t !== 'Mesa' && VACIO.test(t)) malos.push(['le falta el dato', t]); }
    for (const el of e.querySelectorAll('.fi-meta .neg, .cd-mesa, .c-m, .fl-mesa')) if (/^(Mesa)?\s*$/.test(el.textContent)) malos.push(['le falta el dato', `mesa vacía en .${el.className}`]);
    const todo = nodos.join(' '); for (let m, re = new RegExp(PLURAL.source, 'g'); (m = re.exec(todo));) malos.push(['plural', todo.slice(Math.max(0, m.index - 30), m.index + 30)]);
    const sinEstilo = html.replace(/<style[\s\S]*?<\/style>/g, '');
    for (const m of sinEstilo.matchAll(/[\w-]+(?:="|:\s*)[^";]*(?:NaN|undefined|Infinity)[^";]*/g)) malos.push(['atributo', m[0].slice(0, 80)]);
    for (const m of sinEstilo.matchAll(/(?:\b(?:width|height|flex-basis):\s*|\b(?:width|height|r)=")-[\d.]+/g)) malos.push(['medida negativa', m[0]]);
    out[k] = malos.map(([c, t]) => [c, t.slice(0, 110)]); }
  return { vistas: out };
};
const hallazgos = new Map(); let construidos = 0, fallos = 0;
const anotar = (clase, texto, donde) => { const k = `${clase}: ${texto.replace(/^(aria: [\d:]+, )[^,]+/, '$1Nombre').replace(/\d+/g, '#')}`; if (!hallazgos.has(k)) hallazgos.set(k, { n: 0, donde }); hallazgos.get(k).n++; };
const correr = async (semana, fecha, hhmm, campos, seleccion) => { const ahora = momento(fecha, hhmm), s = enElMomento(semana, fecha, ahora, { campos });
  const r = await pag.evaluate(construirYLeer, { semana: s, fecha, ahora, seleccion }); construidos++;
  const donde = `${fecha} ${hhmm}${campos ? ' +campos' : ''}${seleccion ? ` ficha ${seleccion}` : ''}`;
  if (r.error) { fallos++; anotar('NO CONSTRUYE', r.error, donde); return; }
  for (const [k, malos] of Object.entries(r.vistas)) for (const [c, t] of malos) anotar(`${c} [${k.replace('Hibrido-', '')}]`, t, donde); };
for (const [semana, fecha] of dias) {
  for (const campos of [false, true]) for (const hhmm of RELOJES) await correr(semana, fecha, hhmm, campos);
  // every booking of the day in the card, mid-service
  const hhmm = process.env.HORA || '14:30', d = enElMomento(semana, fecha, momento(fecha, hhmm)).dias.find((x) => x.fecha === fecha);
  for (const r of d.reservas) if (r.estado !== 'cancelled' && r.estado !== 'no_show') await correr(semana, fecha, hhmm, true, r.id);
}
// the day the answers were read: a Tuesday, closed
{ const s = semanas[0], r = await pag.evaluate(construirYLeer, { semana: s, fecha: s.hoy, ahora: momento(s.hoy, '15:42'), seleccion: null }); construidos++;
  if (r.error) { fallos++; anotar('NO CONSTRUYE (día cerrado)', r.error, s.hoy); } else for (const [k, malos] of Object.entries(r.vistas)) for (const [c, t] of malos) anotar(`${c} [${k.replace('Hibrido-', '')}] (día cerrado)`, t, s.hoy); }
await pag.close();
console.log(`días reales: ${dias.length} días, ${construidos} páginas construidas, ${fallos} sin construir, ${hallazgos.size} cosas distintas que se leen mal`);
for (const [k, v] of [...hallazgos].sort((a, b) => b[1].n - a[1].n).slice(0, Number(process.env.MAX || 60))) console.log(`  ${String(v.n).padStart(4)}×  ${k}   (p. ej. ${v.donde})`);

// ---- 2. paint and measure ----
let malPintadas = 0;
if (process.env.VER) {
  /* Runs in the page: what does not fit. Keys carry the element's classes, so the sample's own cases can be set aside. */
  const medir = () => { const W = document.documentElement.clientWidth, out = [], firma = (e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`;
    if (document.documentElement.scrollWidth > W + 1) out.push(['DESBORDA la página', `${document.documentElement.scrollWidth} px en ${W}`]);
    const cajas = [];
    for (const e of document.querySelectorAll('#app *')) { if (e.closest('svg') || !e.getClientRects().length) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden') continue;
      const propio = [...e.childNodes].filter((n) => n.nodeType === 3 && n.nodeValue.trim());
      if (e.scrollWidth > e.clientWidth + 1 && cs.overflowX !== 'visible' && e.textContent.trim()) out.push([cs.textOverflow === 'ellipsis' ? 'puntos suspensivos' : 'cortado a lo ancho', `${firma(e)} «${e.textContent.trim().slice(0, 40)}»`]);
      if (e.scrollHeight > e.clientHeight + 1 && cs.overflowY !== 'visible' && cs.overflowY !== 'auto' && e.textContent.trim() && e.clientHeight > 0) out.push(['cortado a lo alto', `${firma(e)} «${e.textContent.trim().slice(0, 40)}»`]);
      // what shows of a text is what its clipping ancestors let through: a label cut by its block does not touch the next one
      let x0 = -1e9, x1 = 1e9, y0 = -1e9, y1 = 1e9; for (let p = e; p && p !== document.body; p = p.parentElement) { const c = getComputedStyle(p); if (c.overflowX === 'visible' && c.overflowY === 'visible') continue; const r = p.getBoundingClientRect(); x0 = Math.max(x0, r.left); x1 = Math.min(x1, r.right); y0 = Math.max(y0, r.top); y1 = Math.min(y1, r.bottom); }
      for (const n of propio) { const rg = document.createRange(); rg.selectNodeContents(n); for (const q0 of rg.getClientRects()) { const q = { left: Math.max(q0.left, x0), right: Math.min(q0.right, x1), top: Math.max(q0.top, y0), bottom: Math.min(q0.bottom, y1) }; if (q.right - q.left < 1 || q.bottom - q.top < 1) continue;
        if (q.right > W + 1 || q.left < -1) out.push(['texto fuera de la pantalla', `${firma(e)} «${n.nodeValue.trim().slice(0, 40)}»`]);
        cajas.push({ e, q, t: n.nodeValue.trim().slice(0, 28) }); } } }
    for (let i = 0; i < cajas.length; i++) for (let j = i + 1; j < cajas.length; j++) { const a = cajas[i], b = cajas[j]; if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue;
      const x = Math.min(a.q.right, b.q.right) - Math.max(a.q.left, b.q.left), y = Math.min(a.q.bottom, b.q.bottom) - Math.max(a.q.top, b.q.top);
      if (x > 2 && y > 3) out.push(['textos encimados', `${firma(a.e)} «${a.t}» con ${firma(b.e)} «${b.t}»`]); }
    return out; };
  const abrir = async (ruta, ancho, foto) => { const ctx = await nav.newContext({ viewport: { width: ancho, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' }), p = await ctx.newPage(), errores = [];
    p.on('pageerror', (e) => errores.push(String(e).slice(0, 200))); await p.goto(`${base}#${ruta}`);
    await p.waitForFunction((h) => document.documentElement.dataset.listo === h, `#${ruta}`, { timeout: 15000 }).catch(() => errores.push('no terminó de pintar'));
    await p.evaluate(() => document.fonts.ready); const r = errores.length ? errores.map((e) => ['ERROR', e]) : await p.evaluate(medir);
    if (foto) await p.screenshot({ path: foto, fullPage: true }); await ctx.close(); return r; };
  // what the sample itself does at each width is the design: only what real days add is reported
  const dePaso = new Map(); const clave = ([c, t]) => `${c} ${t.replace(/«.*?»/g, '«»')}`;
  for (const [v, anchos] of Object.entries(VISTAS)) for (const w of anchos) dePaso.set(`${v}@${w}`, new Set((await abrir(`/dia/${v}`, w)).map(clave)));
  const nuevos = new Map(); let pintadas = 0;
  for (const [semana, fecha] of dias) for (const hhmm of process.env.HORA ? [process.env.HORA] : ['11:30', '14:30', '17:30']) for (const campos of [true, false]) {
    const ahora = momento(fecha, hhmm), nombre = `real-${fecha}-${hhmm.replace(':', '')}${campos ? '' : '-hoy'}`;
    try { writeFileSync(`${DISENO}app/${nombre}.json`, JSON.stringify(adaptar(enElMomento(semana, fecha, ahora, { campos }), { fecha, ahora }))); } catch (e) { console.log(`  ${nombre}: adaptar falla: ${String(e).slice(0, 200)}`); continue; }
    for (const [v, anchos] of Object.entries(VISTAS)) for (const w of campos ? anchos : anchos.slice(0, 1)) { pintadas++;
      const r = await abrir(`/dia/${v}/${nombre}`, w, process.env.FOTO ? `${DISENO}app/${nombre}-${v.replace('Hibrido-', '')}-${w}.png` : null), base0 = dePaso.get(`${v}@${w}`);
      // as designed: a name too long for its block on the tables timeline ends in dots; the phone sheet's frame shows the page
      // behind it cut off (in the app the sheet lies over the page)
      const mal = r.filter((x) => !base0.has(clave(x)) && !(x[0] === 'puntos suspensivos' && /-ms-n\b/.test(x[1])) && !/-fondo\b/.test(x[1])); if (mal.length) malPintadas++;
      for (const x of mal) { const k = `${x[0]} [${v.replace('Hibrido-', '')} @${w}] ${x[1]}`.replace(/«(.*?)»/g, (m, t) => `«${t.slice(0, 24)}»`), kk = k.replace(/«.*?»/g, '«»'); if (!nuevos.has(kk)) nuevos.set(kk, { n: 0, ej: k, donde: nombre }); nuevos.get(kk).n++; } } }
  console.log(`pintadas: ${pintadas} pantallas, ${malPintadas} con algo que la muestra no tiene, ${nuevos.size} cosas distintas`);
  for (const [, v] of [...nuevos].sort((a, b) => b[1].n - a[1].n).slice(0, Number(process.env.MAX || 60))) console.log(`  ${String(v.n).padStart(4)}×  ${v.ej}   (p. ej. ${v.donde})`);
}
await nav.close(); cerrar(); process.exit(fallos || hallazgos.size || malPintadas ? 1 : 0);
