// Builds every frame against ONE stylesheet (../unido/pulso.css) and compares each with its reference (../ref).
//   UNIDO=1 node build-u.mjs [frame ...]        (frames to compare; all when none is named; DETALLE=1 prints the first differences)
// DISENO=<path to reservaciones/diseno/> when the kit is run from a copy outside the repo.
import { writeFileSync, mkdirSync, readFileSync, existsSync, symlinkSync } from 'node:fs';
if (!process.env.UNIDO) { console.error('run with UNIDO=1'); process.exit(2); }
const { CSS } = await import('./src/kit.mjs'), U = await import('./src/unido.mjs');
const KIT = new URL('.', import.meta.url).pathname, DISENO = process.env.DISENO || new URL('..', import.meta.url).pathname, SAL = `${DISENO}unido/`;
mkdirSync(SAL, { recursive: true }); if (!existsSync(`${SAL}fonts`)) symlinkSync('../ref/fonts', `${SAL}fonts`);
const { comparar } = await import(`${DISENO}comparar/compara.mjs`);
const REF = `${DISENO}ref/`, marcos = JSON.parse(readFileSync(`${REF}marcos.json`, 'utf8'));
const { roots } = JSON.parse(readFileSync(`${KIT}cierre.json`, 'utf8')), fuentes = readFileSync(`${KIT}build.mjs`, 'utf8').match(/const FUENTES = `([\s\S]*?)`;/)[1], lienzo = readFileSync(`${KIT}build.mjs`, 'utf8').match(/const LIENZO = `([\s\S]*?)`;/)[1];
const pags = []; for (const [f] of roots) { const p = await import(`./${f}`); pags.push({ archivo: p.meta.archivo, seccion: marcos.find((x) => x.marco === p.meta.archivo).seccion, titulo: p.meta.titulo, css: CSS + p.css, html: p.html }); }
// the two phone sheets that are final kit only (u/build.mjs): in the app they open over a hybrid phone page, so here they
// sit in the same shell as the other phone frames, with the phone styles of the first kit
{ const { marco } = await import('./u/build.mjs'), { css: cssRM } = await import('./src/reservas-m.mjs');
  for (const [arg, archivo] of [['r-tel:ficha:beige', 'Hibrido-tel-ficha'], ['r-tel:resumen:beige', 'Hibrido-tel-resumen']]) { const f = await marco(arg);
    pags.push({ archivo, seccion: 'reservas', titulo: f.titulo, css: CSS + cssRM, html: `<div class="pg movil">${U.enLineaU(f.html, f.css)}</div>` }); } }
// the day page on other days (otros-marcos.mjs), built on its made-up days through otro-dia.mjs. After every root, so its
// style sets are named after the approved ones and no approved set changes its name.
{ const { OTROS } = await import('./otros-marcos.mjs');
  for (const o of OTROS) { const p = await import(`./${o.modulo}`); pags.push({ archivo: o.marco, seccion: 'reservas', titulo: p.meta.titulo, css: CSS + p.css, html: p.html }); } }
const pw = await import('playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));
const doc = (p, hoja) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${p.titulo}</title><style>${hoja}</style></head><body class="s-${p.seccion} v-${p.archivo.replace('Hibrido-', '')}">${p.html}</body></html>`;
// 1. which first-kit rules reach a page that never loaded them? (the union makes every rule global)
let k = U.hojaPrimerKit(pags); const fugas = new Map();
{ const nav = await pw.chromium.launch(), pag = await nav.newPage();
  for (const p of pags) { await pag.setContent(doc(p, ''));
    const cand = k.lista.filter((r) => r.sel && !r.paginas.has(p.archivo)), hit = await pag.evaluate((sels) => sels.map((s) => { try { return document.querySelector(s.replace(/::?(before|after|placeholder|selection|marker|first-line|first-letter)\b/g, '')) ? 1 : 0; } catch { return 0; } }), cand.map((r) => r.sel));
    cand.forEach((r, i) => { if (hit[i]) { if (!fugas.has(r.t)) fugas.set(r.t, new Set()); fugas.get(r.t).add(p.archivo); } }); }
  await nav.close(); }
// 2. fence those to the pages that loaded them: by section when the pages are whole sections, by view otherwise
const deSeccion = (s) => pags.filter((p) => p.seccion === s).map((p) => p.archivo), corto = (a) => a.replace('Hibrido-', '');
const cercaDe = (t, paginas) => { if (!fugas.has(t)) return ''; const secs = [...new Set(pags.filter((p) => paginas.has(p.archivo)).map((p) => p.seccion))];
  const enteras = secs.every((s) => deSeccion(s).every((a) => paginas.has(a)));
  return `:where(body:is(${(enteras ? secs.map((s) => `.s-${s}`) : [...paginas].map((a) => `.v-${corto(a)}`)).join(',')}))`; };
k = U.hojaPrimerKit(pags, cercaDe);
writeFileSync(`${SAL}fugas.txt`, [...fugas].map(([t, ps]) => `${t.slice(0, 150)}\n     llega a: ${[...ps].map(corto).join(' ')}\n     cerca: ${cercaDe(t, k.lista.find((r) => r.t === t).paginas)}`).join('\n'));
const fuera = [], sets = U.conjuntos().map((s) => U.cssDeConjunto(s, fuera));
for (const c of U.conjuntos()) for (const txt of [k.css, ...U.conjuntos().map((x) => x.css)]) if (new RegExp(`\\.${c.id}(?![\\w-])`).test(txt)) throw new Error(`the set id ${c.id} is also a class of a kit`);
// What the app needs beyond the drawings, on a phone: a frame is drawn 390 px wide and a phone is as wide as it is; on a
// narrow one, a card whose first line does not fit (a long table name such as REC4+REC5) lets its status drop to the next.
const deClase = (c) => U.conjuntos().filter((x) => new RegExp(`\\.${c}\\s*\\{`).test(x.css)).map((x) => `.${x.id}-${c}`).join(', ');
const APP = `@media (max-width: 699px) { .movil, ${deClase('tel')} { width: 100%; } ${deClase('cd-1')} { flex-wrap: wrap; row-gap: 4px; } }`;
const hoja = `${fuentes}\n@layer k {\n${k.css}\n}\n${sets.join('\n')}\n${lienzo}\n${APP}\n`;
writeFileSync(`${SAL}pulso.css`, hoja); { const cs = U.conjuntos().map((c) => ({ id: c.id, huella: U.huella(c.css) })); if (new Set(cs.map((c) => c.huella)).size !== cs.length) throw new Error('two style sets share a fingerprint'); writeFileSync(`${SAL}conjuntos.json`, JSON.stringify(cs)); } writeFileSync(`${SAL}choques.json`, JSON.stringify(k.choques, null, 1)); writeFileSync(`${SAL}fuera.txt`, [...new Set(fuera)].join('\n'));
for (const p of pags) writeFileSync(`${SAL}${p.archivo}.html`, doc(p, '').replace('<style></style>', '<link rel="stylesheet" href="pulso.css">'));
console.log(`hoja ${hoja.length} bytes | primer kit ${k.reglas} reglas, ${k.choques.length} selectores con dos versiones (${k.sinArreglo.length} sin arreglo) | conjuntos del kit final ${sets.length} (${U.conjuntos().map((s) => `${s.id}:${s.css.length}b x${s.usos}`).join(' ')}) | fuera ${new Set(fuera).size} | reglas que llegaban a otra pagina: ${fugas.size} | reglas en orden cruzado: ${k.ciclo.length}`); if (k.ciclo.length) console.log('  ciclo:', k.ciclo.slice(0, 12).join(' || '));
const cuales = process.argv.slice(2).length ? process.argv.slice(2) : pags.map((p) => p.archivo); let bien = 0;
for (const a of cuales) { const m = marcos.find((x) => x.marco === a); const r = await comparar({ referencia: `${REF}${a}.html`, vivo: `${SAL}${a}.html`, ancho: m.ancho, salida: process.env.DETALLE ? `${SAL}dif-${a}.png` : undefined });
  if (r.todo) { bien++; continue; }
  const c = r.cajas.primeras[0]; if (process.env.DETALLE) console.log(JSON.stringify({ porDesfase: r.cajas.porDesfase, primeras: r.cajas.primeras.slice(0, 5), cajasSoloRef: r.cajas.soloReferencia, cajasSoloVivo: r.cajas.soloVivo }, null, 0).slice(0, 1800));
  console.log(`NO ${a}: textos ${r.pasa.textos ? 'ok' : 'x'} | cajas ${r.cajas.fuera}/${r.cajas.emparejadas} (ref ${r.cajas.referencia}, vivo ${r.cajas.vivo}) | pixeles ${(r.pixeles.parte * 100).toFixed(3)}% alto ${r.pixeles.altoReferencia}/${r.pixeles.altoVivo}${c ? ` | 1a: ${c.clave.slice(0, 40)} @${c.en} ${c.lugar.join(' ')} ${c.pinta.slice(0, 3).join('; ')}` : ''}`.slice(0, 420)); }
console.log(`iguales a su referencia: ${bien} de ${cuales.length}`);
