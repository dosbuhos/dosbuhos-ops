/* Pulso without signal, and Pulso as an app on the phone (Eric, 6 Dec 2026: "like the maintenance app").
   Reading: sw.js keeps the app and the last answer to every GET; app.js says "Sin conexión, mostrando lo guardado".
   A few seconds after opening with signal, every tab's data is read once in the background so all of it is on the
   phone, not only the tabs that were opened.
   Writing: a change to a conversation made without signal (status, owner, assign, a new one) goes to an outbox on the
   phone and the page carries on; it goes out in order when the signal comes back (on "online", on opening the app and
   every 30 s while something waits). A small bar says how many changes are waiting.
   Installing: anyone who has not installed Pulso sees, once a week until they do, a bar to put it on the home screen
   (Android: one tap; iPhone: Compartir, then Agregar a inicio). */
(() => {
  const K = 'pulso-salida', ENCOLAR = /\/api\/conversacion\//, NUNCA = /sincronizar/;
  const leer = () => { try { return JSON.parse(localStorage.getItem(K) || '[]'); } catch { return []; } };
  const guardar = (xs) => { try { localStorage.setItem(K, JSON.stringify(xs)); } catch { /* full or private: lost */ } pintar(); };
  const real = window.fetch.bind(window);
  let enviando = false;

  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url, metodo = (init.method || 'GET').toUpperCase();
    const abs = new URL(url, location.href);
    if (metodo !== 'POST' || !ENCOLAR.test(abs.pathname) || NUNCA.test(abs.pathname)) return real(input, init);
    if (navigator.onLine && !leer().length) {
      try { return await real(input, init); } catch { /* no signal after all: to the outbox */ }
    }
    guardar([...leer(), { url: abs.href, body: init.body || '', en: Date.now() }]);
    setTimeout(vaciar, 1500);
    return new Response(JSON.stringify({ ok: true, enCola: true }), { status: 200, headers: { 'content-type': 'application/json' } });
  };

  async function vaciar() {
    if (enviando || !navigator.onLine) return;
    enviando = true;
    try {
      let xs = leer();
      while (xs.length) {
        let r;
        try { r = await real(xs[0].url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: xs[0].body }); } catch { break; }
        if (r.status >= 500) break;                         // the server is down: try again later
        xs = xs.slice(1); guardar(xs);                      // sent, or refused for good (4xx): never block the rest
      }
      if (!leer().length && window.__pulsoRecargar) window.__pulsoRecargar();
    } finally { enviando = false; }
  }

  // ---------- the bars at the bottom ----------
  const bar = document.createElement('div'); bar.className = 'p-barra'; bar.setAttribute('role', 'status');
  function pintar() {
    const n = leer().length, sin = !navigator.onLine;
    const salida = n ? `<p><b>${n === 1 ? '1 cambio espera' : `${n} cambios esperan`}</b> señal para guardarse.</p>` : sin ? '<p><b>Sin señal.</b> Ves lo último guardado; lo que cambies se guarda al volver la señal.</p>' : '';
    bar.innerHTML = salida || instalar();
    bar.hidden = !bar.innerHTML;
  }

  // Installing
  const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
  let aviso = null;
  const callado = () => { try { return Date.now() - Number(localStorage.getItem('pulso-instalar-no') || 0) < 7 * 864e5; } catch { return false; } };
  function instalar() {
    if (instalada() || callado() || !(aviso || ios)) return '';
    return `<p><b>Pulso como app.</b> ${aviso ? 'Ábrelo desde tu pantalla de inicio; funciona sin señal.' : 'Toca Compartir y luego «Agregar a inicio»; funciona sin señal.'}</p>
      ${aviso ? '<button type="button" class="btn pri" data-instalar>Instalar</button>' : ''}<button type="button" class="p-x" data-instalar-no aria-label="Ahora no">✕</button>`;
  }
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); aviso = e; pintar(); });
  addEventListener('appinstalled', () => { aviso = null; pintar(); });
  bar.addEventListener('click', async (e) => {
    if (e.target.closest('[data-instalar]') && aviso) { aviso.prompt(); await aviso.userChoice.catch(() => {}); aviso = null; pintar(); }
    if (e.target.closest('[data-instalar-no]')) { try { localStorage.setItem('pulso-instalar-no', String(Date.now())); } catch { /* fine */ } pintar(); }
  });

  // Everything on the phone: read every tab once in the background (the service worker keeps the answers).
  function precargar() {
    if (!navigator.onLine) return;
    try { if (Date.now() - Number(localStorage.getItem('pulso-precarga') || 0) < 20 * 60e3) return; localStorage.setItem('pulso-precarga', String(Date.now())); } catch { /* fine */ }
    const hoy = new Date(Date.now() - 6 * 36e5).toISOString().slice(0, 10);
    for (const c of [`api/semana?d=${hoy}`, 'api/conversaciones?dias=30', 'api/resenas?r=365', `api/ventas?p=semana&d=${hoy}`]) real(c, { headers: { accept: 'application/json' } }).catch(() => {});
  }

  addEventListener('online', () => { pintar(); vaciar(); });
  addEventListener('offline', pintar);
  addEventListener('DOMContentLoaded', () => { document.body.append(bar); pintar(); vaciar(); setTimeout(precargar, 5000); });
  setInterval(() => { if (leer().length) vaciar(); }, 30000);
})();
