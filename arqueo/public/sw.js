/* Arqueo — service worker. The almacén has patches with no signal, so the app has to open and keep working there.
   - The app itself (page, styles, scripts, fonts, icons): network first, the copy on the phone when the network does
     not answer in a few seconds. Network first means a deploy shows at once and the files never mix versions.
   - Every GET to api/: same, with a longer wait. A copy served from the phone carries x-arqueo-copia (when it was
     saved), so the page can say "sin señal, datos de las 7:40".
   - Photos never change once uploaded: from the phone once seen.
   Writes are not handled here. The page keeps them in its outbox (core.js) and sends them when there is signal.
   Only good answers are kept: a login redirect or an error never replaces the last good copy. */
const SHELL = 'arqueo-app-v2';
const API = 'arqueo-api';       // last answer to each GET, kept across versions
const FOTOS = 'arqueo-fotos';
const ARCHIVOS = ['./', 'app.css', 'app.js', 'core.js', 'guia.js', 'logo.svg', 'manifest.webmanifest', 'icon-192.png',
  'fonts/geist-400.woff2', 'fonts/geist-500.woff2', 'fonts/geist-600.woff2', 'fonts/geist-700.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(SHELL);
    await c.addAll(ARCHIVOS).catch(() => {});
    // The Hub's theme lives outside this folder and does not exist on every host: nice to have, never required.
    await fetch('/theme.css?app=arqueo').then((r) => r.ok && c.put('/theme.css?app=arqueo', r)).catch(() => {});
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('arqueo-') && ![SHELL, API, FOTOS].includes(k)).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const conTiempo = (p, ms) => new Promise((ok, no) => {
  const t = setTimeout(() => no(new Error('tiempo')), ms);
  p.then((r) => { clearTimeout(t); ok(r); }, (e) => { clearTimeout(t); no(e); });
});
const bueno = (r) => r && r.ok && r.type === 'basic';

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const ruta = url.pathname;
  const enApi = ruta.includes('/api/');
  const esTema = ruta === '/theme.css';
  if (!enApi && !esTema && !ruta.startsWith(new URL(self.registration.scope).pathname)) return;
  if (ruta.endsWith('/api/ajustes.csv')) return;   // a download: straight to the network

  if (ruta.includes('/api/foto/')) {
    e.respondWith((async () => {
      const c = await caches.open(FOTOS);
      const hit = await c.match(req);
      if (hit) return hit;
      const r = await fetch(req);
      if (bueno(r)) c.put(req, r.clone());
      return r;
    })());
    return;
  }

  if (enApi) {
    e.respondWith((async () => {
      const red = fetch(req);
      try {
        const r = await conTiempo(red, 9000);
        if (bueno(r)) {
          const h = new Headers(r.headers); h.set('x-arqueo-copia', new Date().toISOString());
          const copia = new Response(await r.clone().blob(), { status: r.status, headers: h });
          caches.open(API).then((c) => c.put(req, copia));
        }
        return r;
      } catch (err) {
        const hit = await (await caches.open(API)).match(req);
        if (hit) {
          // a slow answer may still arrive: keep it for next time
          red.then(async (r) => { if (bueno(r)) { const h = new Headers(r.headers); h.set('x-arqueo-copia', new Date().toISOString()); (await caches.open(API)).put(req, new Response(await r.blob(), { status: r.status, headers: h })); } }).catch(() => {});
          return hit;
        }
        return red;   // nothing kept: fail exactly as it would without us
      }
    })());
    return;
  }

  e.respondWith((async () => {
    const c = await caches.open(SHELL);
    try {
      const r = await conTiempo(fetch(req), 5000);
      if (bueno(r)) c.put(req.mode === 'navigate' ? new URL('./', self.registration.scope).href : req, r.clone());
      return r;
    } catch (err) {
      const hit = req.mode === 'navigate'
        ? await c.match(new URL('./', self.registration.scope).href)
        : (await c.match(req)) || (await c.match(req, { ignoreSearch: true }));
      if (hit) return hit;
      throw err;
    }
  })());
});
