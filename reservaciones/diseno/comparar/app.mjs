// Opens every reference frame in the app's shell (../app), painted by a real browser from the bundled kit code and the
// single stylesheet, and compares it with ../ref: same text, same boxes, no pixel apart.
//   node app.mjs [frame ...]        DETALLE=1 prints the first differences and writes ../app/dif-<frame>.png
//   SERVIR=1 node app.mjs           only serves the shell, to look at it by hand (prints the address)
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { comparar } from './compara.mjs';
const DISENO = new URL('..', import.meta.url).pathname, REF = `${DISENO}ref/`;
await import('../kit/empaca.mjs');   // the bundle is rebuilt from the kit every time: it is never out of date
// the shell's own files first; the stylesheet and the fonts come from where they are generated and kept
const RAICES = [`${DISENO}app/`, `${DISENO}unido/`, REF], TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const rel = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^[/\\]+/, '') || 'index.html';
  for (const raiz of RAICES) { const f = join(raiz, rel); if (f.startsWith(raiz) && existsSync(f) && statSync(f).isFile()) { r.writeHead(200, { 'content-type': TIPOS[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(readFileSync(f)); return; } }
  r.writeHead(404); r.end(); });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const base = `http://127.0.0.1:${srv.address().port}/`;
if (process.env.SERVIR) { console.log(base); await new Promise(() => {}); }
const marcos = JSON.parse(readFileSync(`${REF}marcos.json`, 'utf8')), cuales = process.argv.slice(2).length ? process.argv.slice(2) : marcos.map((m) => m.marco); let bien = 0;
for (const a of cuales) { const m = marcos.find((x) => x.marco === a); if (!m) { console.log(`NO ${a}: no existe en ref/marcos.json`); continue; }
  const r = await comparar({ referencia: `${REF}${a}.html`, vivo: `${base}#/marco/${a}`, ancho: m.ancho, salida: process.env.DETALLE ? `${DISENO}app/dif-${a}.png` : undefined });
  if (r.todo) { bien++; continue; }
  if (process.env.DETALLE) console.log(JSON.stringify({ textosSoloRef: r.textos.soloReferencia.slice(0, 6), textosSoloVivo: r.textos.soloVivo.slice(0, 6), porDesfase: r.cajas.porDesfase, primeras: r.cajas.primeras.slice(0, 5), cajasSoloRef: r.cajas.soloReferencia, cajasSoloVivo: r.cajas.soloVivo }).slice(0, 2200));
  console.log(`NO ${a} @${m.ancho}: textos ${r.pasa.textos ? 'ok' : 'x'} | cajas ${r.cajas.fuera}/${r.cajas.emparejadas} (ref ${r.cajas.referencia}, vivo ${r.cajas.vivo}) | pixeles ${(r.pixeles.parte * 100).toFixed(3)}% alto ${r.pixeles.altoReferencia}/${r.pixeles.altoVivo}`); }
console.log(`la app pinta igual que su referencia: ${bien} de ${cuales.length}`);
srv.close(); process.exit(bien === cuales.length ? 0 : 1);
