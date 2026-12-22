// Pulso on a weak connection: the host stand keeps working when the Wi-Fi drops. Everything goes to the network first
// (so a deploy or a new booking shows at once); when the network fails, the last copy is served. API answers carry
// x-pulso-copia with the time they were saved, and the page says how old they are. Only GET requests are kept.
const CACHE = 'pulso-v109';
// The page is the new Pulso (its files are in n/); the app before the redesign stays at antes, with its files where they were.
const BASE = ['./', 'n/app.js', 'n/adaptar.js', 'n/dia.js', 'n/programas.js', 'n/calendario.js', 'n/recorridos.js', 'mes', 'mes.js', 'mes.css', 'n/pulso.css', 'n/fonts/archivo-latin-standard-normal.woff2', 'n/fonts/bodoni-moda-latin-standard-normal.woff2',
  'antes', 'app.js', 'app.css', 'v2.css', 'graficas.js', 'reservas.js', 'mensajes.js', 'resenas.js', 'offline.js', 'archivo.woff2', 'logo.svg?v=2', 'favicon-32.png?v=2', 'manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  const api = url.pathname.includes('/api/');
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const r = await fetch(req);
      // Keep good answers only: a login redirect or an error must never replace the last good copy.
      if (r.ok && r.type === 'basic') {
        if (api) {
          // signed out, the Hub answers an API address with its sign-in page (a 200): that is not a copy of the data
          if (!(r.headers.get('content-type') || '').includes('json')) return r;
          const h = new Headers(r.headers); h.set('x-pulso-copia', String(Date.now()));
          c.put(req, new Response(await r.clone().blob(), { status: r.status, headers: h }));
        } else c.put(req, r.clone());
      }
      return r;
    } catch (err) {
      const copia = (await c.match(req)) || (req.mode === 'navigate' ? await c.match('./') : null);
      if (copia) return copia;
      throw err;
    }
  })());
});
