// Opens every reference frame in the app (public/n/, painted by a real browser from the kit's code, the one stylesheet and
// the app's fonts) and compares it with ../ref: same text, same boxes, no pixel apart.
//   node app.mjs [frame ...]      DETALLE=1 prints the first differences and writes dif-<frame>.png
//   PARTE=0 DE=2 node app.mjs     half of the frames, to run two at once
//   SERVIR=1 node app.mjs         only serves the app, to look at it by hand (prints the address)
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { comparar } from './compara.mjs';
const AQUI = new URL('.', import.meta.url).pathname, REF = join(AQUI, '..', 'ref') + '/', PUB = join(AQUI, '..', '..', 'public') + '/';
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };
// DATOS=modelo (Dirección) or DATOS=modelo:rep: the invented model of test/modelo.js; DATOS=<file.json>: any other one.
const DAT = process.env.DATOS || '', GUARDADO = [];
let MODELO = null;
if (/^modelo/.test(DAT)) { const m = await import('../../test/modelo.js'); MODELO = m.modelo(DAT.endsWith(':rep') ? m.REP : m.DIR); } else if (DAT) MODELO = JSON.parse(readFileSync(DAT, 'utf8'));
const srv = http.createServer((q, r) => { let rel = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^[/\\]+/, ''); if (!rel || rel.endsWith('/')) rel += 'index.html';
  // DATOS=<file.json>: what /api/data answers, to look at a live screen by hand with an invented model
  if (rel === 'api/data' && MODELO) { r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify(MODELO)); return; }
  // ...and the saves a live screen makes, applied to that invented model the way the worker applies them, so a flow can be walked
  if (q.method === 'POST' && rel.startsWith('api/') && MODELO) { let c = ''; q.on('data', (d) => { c += d; }); q.on('end', () => { const b = JSON.parse(c || '{}'), t = (MODELO.tareas || []).find((x) => x.id === Number(b.id)); let error = '';
    if (rel === 'api/tareas/hecha') { if (!t) error = 'No existe esa tarea'; else if (b.deshacer) Object.assign(t, { estado: 'pendiente', hecha_fecha: '', nota: '' }); else if (!String(b.nota || '').trim()) error = 'Escribe qué resultó'; else Object.assign(t, { estado: 'hecha', hecha_fecha: MODELO.hoy, nota: b.nota }); }
    else if (rel === 'api/admin/tareas' && t && b.prioridad && b.titulo === undefined) t.prioridad = b.prioridad; else error = 'Ruta sin ensayo';
    GUARDADO.push([rel, b]); r.writeHead(error ? 400 : 200, { 'content-type': 'application/json' }); r.end(JSON.stringify(error ? { error } : { ok: true })); }); return; }
  const f = join(PUB, rel); if (f.startsWith(PUB) && existsSync(f) && statSync(f).isFile()) { r.writeHead(200, { 'content-type': TIPOS[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(readFileSync(f)); return; }
  r.writeHead(404); r.end(); });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const base = `http://127.0.0.1:${srv.address().port}/n/`;
if (process.env.SERVIR) { console.log(base); await new Promise(() => {}); }
const marcos = JSON.parse(readFileSync(`${REF}marcos.json`, 'utf8')), de = Number(process.env.DE || 1), parte = Number(process.env.PARTE || 0);
const cuales = (process.argv.slice(2).length ? process.argv.slice(2) : marcos.map((m) => m.marco)).filter((_, i) => i % de === parte); let bien = 0; const repetidos = [];
for (const a of cuales) { const m = marcos.find((x) => x.marco === a); if (!m) { console.log(`NO ${a}: no existe en ref/marcos.json`); continue; }
  // Chromium draws the rounded corners of a few frames in one of two ways from one run to the next (a reference against
  // itself differs in some 30 pixels half of the time). So when only the pixels differ the comparison is repeated: one
  // run with no pixel apart proves the two pages are the same picture; a real difference never gives one.
  let r, vez = 0;
  do { r = await comparar({ referencia: `${REF}${a}.html`, vivo: `${base}#/marco/${a}`, ancho: m.ancho, salida: process.env.DETALLE ? `${AQUI}dif-${a}.png` : undefined }); vez++; }
  while (!r.todo && r.pasa.textos && r.pasa.cajas && r.pixeles.altoReferencia === r.pixeles.altoVivo && vez < 4);
  if (r.todo) { bien++; if (vez > 1) repetidos.push(`${a} (${vez})`); continue; }
  if (process.env.DETALLE) console.log(JSON.stringify({ textosSoloRef: r.textos.soloReferencia.slice(0, 6), textosSoloVivo: r.textos.soloVivo.slice(0, 6), porDesfase: r.cajas.porDesfase, primeras: (r.cajas.primeras || []).slice(0, 5), cajasSoloRef: r.cajas.soloReferencia, cajasSoloVivo: r.cajas.soloVivo }).slice(0, 2200));
  console.log(`NO ${a} @${m.ancho}: textos ${r.pasa.textos ? 'ok' : 'x'} | cajas ${r.cajas.fuera}/${r.cajas.emparejadas} (ref ${r.cajas.referencia}, vivo ${r.cajas.vivo}) | pixeles ${(r.pixeles.parte * 100).toFixed(3)}% alto ${r.pixeles.altoReferencia}/${r.pixeles.altoVivo}`); }
if (repetidos.length) console.log(`iguales al repetir la medida (marco y veces): ${repetidos.join(', ')}`);
console.log(`la app pinta igual que su referencia: ${bien} de ${cuales.length}`);
srv.close(); process.exit(bien === cuales.length ? 0 : 1);
