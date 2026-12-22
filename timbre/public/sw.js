// Opens Timbre without signal: the app itself, the last list, everything about each expense and its photos. The network goes
// first, so a deploy or a change by somebody else is never hidden behind an old copy; photos never change, so those come from
// the phone. Changes and new photos wait in their own queues (cambios.js, fotos.js).
const APP = 'timbre-app', DATOS = 'timbre-datos', TOPES = { mini: 500, foto: 60 };
const BASE = ['./', 'app.css', 'timbre.css', 'app.js', 'comun.js', 'datos.js', 'fotos.js', 'cambios.js', 'reglas.js', 'qr.js', 'logo.svg', 'zxing/zxing.js', 'zxing/zxing_reader.wasm', ...[400, 500, 600, 700].map((n) => `fonts/geist-${n}.woff2`)];
const raiz = new URL('./', self.location).pathname, inicio = new URL('./', self.location).href;
let lenta = 0;                                                                                  // after one failure, the next requests do not wait long
const tope = (ms, corto) => (Date.now() - lenta < 30_000 ? Math.min(ms, corto) : ms);
const conTope = (p, ms, corto) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('lento')), tope(ms, corto)))]).then((r) => { lenta = 0; return r; }, (e) => { lenta = Date.now(); throw e; });
/** Is this really the file that was asked for? Signed out, the Hub answers every address with its sign-in page. */
async function sirve(r, url) {
  if (!r.ok || r.redirected || r.type !== 'basic') return false; const t = r.headers.get('content-type') || '';
  if (url === inicio) return /html/.test(t) && (await r.clone().text()).includes('src="app.js"'); return !/html/.test(t) && (!/\.js$/.test(url) || /javascript/.test(t)) && (!/\.css$/.test(url) || /css/.test(t));
}
self.addEventListener('install', (e) => e.waitUntil(caches.open(APP).then((c) => Promise.all(BASE.map(async (u) => { const h = new URL(u, self.location).href; try { const r = await fetch(h, { cache: 'reload' }); if (await sirve(r, h)) await c.put(h, r); } catch { /* next time */ } }))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.open(DATOS).then(async (c) => { for (const k of await c.keys()) if (/\/api\/tickets\/\d+$/.test(k.url)) await c.delete(k); }).then(() => self.clients.claim())));
const con = async (r, k, v) => { const h = new Headers(r.headers); h.set(k, v); return new Response(await r.blob(), { status: r.status, headers: h }); };
async function datos(req) {
  const c = await caches.open(DATOS), red = fetch(req); red.catch(() => {});
  try {
    const r = await conTope(red, 8000, 4000), t = r.headers.get('content-type') || '';
    if (r.status === 401 || r.status === 403 || r.redirected || /html/.test(t)) await caches.delete(DATOS);        // signed out: nothing stays on this phone
    else if (r.ok) await con(r.clone(), 'x-guardado-en', String(Date.now())).then((x) => c.put(req.url, x)).catch(() => {});
    return r;
  } catch (e) { const g = await c.match(req.url); return g ? con(g, 'x-guardado', g.headers.get('x-guardado-en') || '1') : red; }
}
async function imagen(req, tipo) {
  const c = await caches.open(DATOS), g = await c.match(req.url); if (g) return g;
  const r = await fetch(req); if (r.ok && /^image\//.test(r.headers.get('content-type') || '')) { const k = r.clone(); c.put(req.url, k).then(async () => { const l = (await c.keys()).filter((x) => new RegExp(`/${tipo}(\\?|$)`).test(x.url)); for (const x of l.slice(0, Math.max(0, l.length - TOPES[tipo]))) await c.delete(x); }).catch(() => {}); }
  return r;
}
async function app(req, llave) {
  const c = await caches.open(APP), red = fetch(req); red.catch(() => {});
  try { const r = await conTope(red, 4000, 900); if (await sirve(r, llave)) c.put(llave, r.clone()).catch(() => {}); return r; }
  catch { return (await c.match(llave)) || red; }
}
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(raiz)) return;
  const p = u.pathname.slice(raiz.length); if (p.startsWith('b/')) return;
  if (p.startsWith('api/')) { const i = p.match(/^api\/tickets\/\d+\/(mini|foto)$/); if (i) e.respondWith(imagen(q, i[1])); else if (/^api\/(estado|respaldo)$/.test(p)) e.respondWith(datos(q)); return; }
  if (q.mode === 'navigate') { if (!p || p === 'index.html') e.respondWith(app(q, inicio)); return; }
  e.respondWith(app(q, u.origin + u.pathname));
});
