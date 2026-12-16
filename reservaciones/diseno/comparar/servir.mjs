// Serves the shell on a free local port. By default its working copy: its own files (../app) first, then the stylesheet
// (../unido) and the fonts (../ref) from where they are generated and kept. With { publico: true } it serves what the
// Worker serves, ../../public, the way its assets do (/antes answers antes.html). `api` stands in for the Worker:
// a function from the request's URL to the answer of /api/*, to nothing for a 404, to { __html } for a page answered
// in its place with a 200 (what the Hub does when the session ended), or to { __status } for a refusal with that
// status (403: sales asked for by someone who is not an owner). A POST's body comes as the second argument,
// { metodo, cuerpo }. Nothing is cached.
// The working copy's page comes without the rules between /* barra fija */ and /* /barra fija */ in app/index.html, which
// pin the phone's section bar to the bottom of the screen: the checks that compare the app with its frames and measure
// the real days see the page as the frames draw it, the bar at its end. flujo.mjs (publico) checks the pinned bar.
const SIN_BARRA_FIJA = (t) => t.replace(/\/\* barra fija \*\/[\s\S]*?\/\* \/barra fija \*\/\n?/, '');
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
export const DISENO = new URL('..', import.meta.url).pathname, REF = `${DISENO}ref/`, PUBLICO = new URL('../../public/', import.meta.url).pathname;
const RAICES = [`${DISENO}app/`, `${DISENO}unido/`, REF], TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
export async function servir({ publico = false, api = null } = {}) {
  const raices = publico ? [PUBLICO] : RAICES;
  const srv = http.createServer(async (q, r) => { const u = new URL(q.url, 'http://x');
    if (api && u.pathname.startsWith('/api/')) { let a = null, cuerpo = null;
      if (q.method === 'POST') { let t = ''; for await (const c of q) t += c; try { cuerpo = JSON.parse(t || '{}'); } catch { cuerpo = {}; } }
      try { a = await api(u, { metodo: q.method, cuerpo }); } catch { /* answered as a failure below */ }
      if (a && a.__html) { r.writeHead(200, { 'content-type': TIPOS['.html'], 'cache-control': 'no-store' }); r.end(a.__html); return; }
      if (a && a.__status) { r.writeHead(a.__status, { 'content-type': TIPOS['.json'], 'cache-control': 'no-store' }); r.end(JSON.stringify({ error: 'no' })); return; }
      r.writeHead(a ? 200 : 404, { 'content-type': TIPOS['.json'], 'cache-control': 'no-store' }); r.end(JSON.stringify(a || { error: 'nada' })); return; }
    const rel = normalize(decodeURIComponent(u.pathname)).replace(/^[/\\]+/, '') || 'index.html';
    for (const raiz of raices) for (const c of publico ? [rel, `${rel}.html`] : [rel]) { const f = join(raiz, c);
      if (f.startsWith(raiz) && existsSync(f) && statSync(f).isFile()) { r.writeHead(200, { 'content-type': TIPOS[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(!publico && c === 'index.html' ? SIN_BARRA_FIJA(readFileSync(f, 'utf8')) : readFileSync(f)); return; } }
    r.writeHead(404); r.end(); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  return { base: `http://127.0.0.1:${srv.address().port}/`, cerrar: () => srv.close() };
}
