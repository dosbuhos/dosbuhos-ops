// Serves the shell on a free local port: its own files (../app) first, then the stylesheet (../unido) and the fonts
// (../ref) from where they are generated and kept. Nothing is cached, so a rebuilt file is the one a page gets.
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
export const DISENO = new URL('..', import.meta.url).pathname, REF = `${DISENO}ref/`;
const RAICES = [`${DISENO}app/`, `${DISENO}unido/`, REF], TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.json': 'application/json' };
export async function servir() {
  const srv = http.createServer((q, r) => { const rel = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^[/\\]+/, '') || 'index.html';
    for (const raiz of RAICES) { const f = join(raiz, rel); if (f.startsWith(raiz) && existsSync(f) && statSync(f).isFile()) { r.writeHead(200, { 'content-type': TIPOS[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(readFileSync(f)); return; } }
    r.writeHead(404); r.end(); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  return { base: `http://127.0.0.1:${srv.address().port}/`, cerrar: () => srv.close() };
}
