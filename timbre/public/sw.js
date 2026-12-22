// Opens Timbre without signal: the app itself and the last expenses seen. The network always goes first, so a deploy or a
// change by somebody else is never hidden behind an old copy. Saving needs signal; photos wait in their own queue (fotos.js).
const APP = 'timbre-app', DATOS = 'timbre-datos', TOPE = 400;
const BASE = ['./', 'app.css', 'timbre.css', 'app.js', 'comun.js', 'datos.js', 'fotos.js', 'qr.js', 'logo.svg', 'zxing/zxing.js', 'zxing/zxing_reader.wasm', ...[400, 500, 600, 700].map((n) => `fonts/geist-${n}.woff2`)];
const raiz = new URL('./', self.location).pathname;
self.addEventListener('install', (e) => e.waitUntil(caches.open(APP).then((c) => Promise.all(BASE.map((u) => fetch(u, { cache: 'reload' }).then((r) => (r.ok && !r.redirected ? c.put(new URL(u, self.location).href, r) : null)).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
const marca = async (r) => { const h = new Headers(r.headers); h.set('x-guardado-en', String(Date.now())); return new Response(await r.blob(), { status: r.status, headers: h }); };
const viejo = (r) => { const h = new Headers(r.headers); h.set('x-guardado', h.get('x-guardado-en') || '1'); return new Response(r.body, { status: r.status, headers: h }); };
const conTope = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('lento')), ms))]);
async function datos(req) {
  const c = await caches.open(DATOS), red = fetch(req);
  try {
    const r = await conTope(red, 12_000);
    if (r.status === 401 || r.status === 403 || r.redirected || r.type === 'opaqueredirect') await caches.delete(DATOS);        // signed out: nothing stays on this phone
    else if (r.ok) { const k = r.clone(); marca(k).then(async (x) => { await c.put(req.url, x); const ks = await c.keys(); for (const y of ks.slice(0, Math.max(0, ks.length - TOPE))) if (!y.url.endsWith('/api/estado')) await c.delete(y); }).catch(() => {}); }
    return r;
  } catch (e) { const g = await c.match(req.url); if (g) return viejo(g); return red; }
}
async function app(req, llave) {
  const c = await caches.open(APP), red = fetch(req);
  try { const r = await conTope(red, 5000); if (r.ok && !r.redirected && r.type === 'basic') c.put(llave, r.clone()).catch(() => {}); return r; }
  catch { return (await c.match(llave)) || red; }
}
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(raiz)) return;
  const p = u.pathname.slice(raiz.length); if (p.startsWith('b/')) return;
  if (p.startsWith('api/')) { if (/^api\/(estado|tickets\/\d+(\/(mini|foto))?)$/.test(p)) e.respondWith(datos(q)); return; }
  if (q.mode === 'navigate') { if (!p || p === 'index.html') e.respondWith(app(q, new URL('./', self.location).href)); return; }
  e.respondWith(app(q, u.origin + u.pathname));
});
