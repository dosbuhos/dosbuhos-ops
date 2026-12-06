// Arqueo — the plumbing every screen shares: talking to the server, working with no signal, and small phone helpers.
//
// Working without signal, in two halves:
//   Reading — sw.js keeps the app and the last answer to every GET on the phone. An answer served from there carries
//   x-arqueo-copia, and `red.copia` remembers the oldest one on screen so the page can say how old the data is.
//   Writing — a count or a movement made with no signal goes to the outbox (IndexedDB, so photos fit) and the person
//   carries on. The outbox goes out in order when the signal comes back: on "online", when the app is opened or brought
//   back to the front, and every 20 s while something waits. Each item carries its own uid, so a retry after a lost
//   answer is recognised by the server instead of being saved twice.

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const n = (v) => Number(v || 0).toLocaleString('es-MX');
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

// ---------- dates, the way people say them ----------
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const local = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const hoyISO = () => local(new Date());
export function corta(iso) {
  const d = String(iso || '').slice(0, 10).split('-');
  return d.length === 3 ? `${Number(d[2])} ${MESES[Number(d[1]) - 1]}` : '';
}
export function relativo(iso) {
  if (!iso) return '';
  // A timestamp is UTC: after 6 pm in San Miguel it is already tomorrow there. Take the phone's own day.
  const dia = String(iso).includes('T') ? local(new Date(iso)) : String(iso).slice(0, 10);
  const dif = Math.round((Date.parse(hoyISO()) - Date.parse(dia)) / 86400000);
  if (dif === 0) return 'hoy';
  if (dif === 1) return 'ayer';
  if (dif > 1 && dif < 7) return `hace ${dif} días`;
  return corta(dia);
}
export const hora = (iso) => (iso ? new Date(iso).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' }) : '');
export function fechaLarga(iso) {
  const d = new Date((iso || hoyISO()) + 'T12:00:00');
  const t = `${DIAS[d.getDay()]} ${d.getDate()} de ${['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][d.getMonth()]}`;
  return t;
}
export const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
export const plural = (k, uno, varios) => `${n(k)} ${k === 1 ? uno : varios}`;

// ---------- the network ----------
// `red` is what the header shows: whether there is signal, whether the session is alive, and how old the data is.
const oyentes = new Set();
export const red = {
  enLinea: navigator.onLine !== false,
  sesion: true,
  copia: null,          // ISO time of the oldest copy from the phone on this screen, null when everything is fresh
  oye(f) { oyentes.add(f); return () => oyentes.delete(f); },
  avisa() { for (const f of oyentes) try { f(); } catch (e) { console.error(e); } },
};

export class ErrorRed extends Error {
  constructor(msg, { sesion = false } = {}) { super(msg); this.red = true; this.sesion = sesion; }
}

// Every server call. GETs wait 15 s, writes 25 s — after that a warehouse with one bar of signal counts as no signal.
// redirect: 'manual' turns an expired Hub session (a redirect to Google) into something the page can recognise.
export async function api(ruta, cuerpo, metodo) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), cuerpo === undefined ? 15000 : 25000);
  let r;
  try {
    r = await fetch(ruta, {
      method: cuerpo === undefined ? 'GET' : (metodo || 'POST'),
      headers: cuerpo === undefined ? {} : { 'content-type': 'application/json' },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      redirect: 'manual', credentials: 'same-origin', signal: ctl.signal,
    });
  } catch {
    red.enLinea = false; red.avisa();
    throw new ErrorRed(navigator.onLine === false ? 'Sin señal' : 'No hay conexión con el servidor');
  } finally { clearTimeout(t); }
  if (r.type === 'opaqueredirect' || r.status === 0 || r.status === 401) {
    red.sesion = false; red.avisa();
    throw new ErrorRed('Tu sesión venció. Vuelve a entrar.', { sesion: true });
  }
  const copia = r.headers.get('x-arqueo-copia');
  const antes = red.enLinea, antesS = red.sesion, antesC = red.copia;
  if (copia) { red.enLinea = false; if (!red.copia || copia < red.copia) red.copia = copia; }
  else { red.enLinea = true; red.sesion = true; }
  if (antes !== red.enLinea || antesS !== red.sesion || antesC !== red.copia) red.avisa();
  const j = await r.json().catch(() => null);
  if (!r.ok || !j) {
    const e = new Error((j && j.error) || `El servidor respondió ${r.status}`);
    e.status = r.status;
    if (r.status >= 500 || r.status === 408 || r.status === 429) e.red = true;
    throw e;
  }
  return j;
}
// A new screen starts fresh: forget how old the last one's data was.
export const pantallaNueva = () => { if (red.copia) { red.copia = null; red.avisa(); } };

export async function subeFoto(blob) {
  const r = await fetch('api/foto', { method: 'POST', headers: { 'content-type': blob.type || 'image/jpeg' }, body: blob, redirect: 'manual', credentials: 'same-origin' });
  if (r.type === 'opaqueredirect' || r.status === 401) throw new ErrorRed('Tu sesión venció', { sesion: true });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || 'No se pudo subir la foto'); e.red = r.status >= 500; throw e; }
  return j.foto;
}

// Phone photos are 3–6 MB. A count only needs to show the stack: 1600 px and JPEG 0.8 is plenty, and it fits a slow line.
export async function achica(file) {
  try {
    const img = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await new Promise((ok) => c.toBlob((b) => ok(b || file), 'image/jpeg', 0.8));
  } catch { return file; }
}

// ---------- the outbox ----------
// Item: { k, ruta, cuerpo, fotos: { [item_id or '_']: Blob }, titulo, sub, ov_id, at, error }
export const salida = (() => {
  let db = null, cola = [], enviando = false, timer = null, listo = null;
  const abrir = () => new Promise((ok) => {
    if (db) return ok(db);
    let r;
    try { r = indexedDB.open('arqueo', 1); } catch { return ok(null); }
    r.onupgradeneeded = () => r.result.createObjectStore('salida', { keyPath: 'k', autoIncrement: true });
    r.onsuccess = () => { db = r.result; ok(db); };
    r.onerror = () => ok(null);   // private mode: the outbox lives in memory only
  });
  const tx = async (modo, f) => {
    const d = await abrir();
    if (!d) return null;
    return new Promise((ok) => {
      const t = d.transaction('salida', modo);
      const q = f(t.objectStore('salida'));
      t.oncomplete = () => ok(q && q.result);
      t.onerror = () => ok(null);
    });
  };
  const carga = async () => {
    const filas = await tx('readonly', (s) => s.getAll());
    if (filas) cola = filas.sort((a, b) => a.k - b.k);
    red.avisa();
  };
  const pronto = (ms) => { clearTimeout(timer); timer = setTimeout(enviar, ms); };

  async function guarda(it) {
    it.at = it.at || new Date().toISOString();
    const k = await tx('readwrite', (s) => s.add(it));
    it.k = k ?? ((cola.at(-1)?.k || 0) + 1);
    cola.push(it);
    red.avisa();
    pronto(1500);
    return it;
  }
  const actualiza = (it) => tx('readwrite', (s) => s.put(it));
  async function quita(it) {
    cola = cola.filter((x) => x !== it);
    await tx('readwrite', (s) => s.delete(it.k));
    red.avisa();
  }

  async function uno(it) {
    // Photos first, one at a time; each key is written back so a retry never uploads the same photo twice.
    for (const [clave, blob] of Object.entries(it.fotos || {})) {
      if (!blob) continue;
      let key;
      try { key = await subeFoto(blob); }
      catch (e) { return e.red || e.sesion ? 'red' : (it.error = e.message, 'error'); }
      if (clave === '_') it.cuerpo.foto = key;
      else for (const l of it.cuerpo.lineas || []) if (l.item_id === clave) l.foto = key;
      delete it.fotos[clave];
      await actualiza(it);
    }
    try {
      const r = await api(it.ruta, { ...it.cuerpo, diferido: 1 });
      it.resultado = r;
      return 'ok';
    } catch (e) {
      if (e.red || e.sesion) return 'red';
      it.error = e.message;
      return 'error';
    }
  }

  async function enviar() {
    clearTimeout(timer);
    if (enviando) return;
    const toca = cola.filter((x) => !x.error);
    if (!toca.length) return;
    if (navigator.onLine === false) return pronto(20000);
    enviando = true; red.avisa();
    let enviados = 0, porExplicar = 0, fallo = false;
    for (const it of toca) {
      const r = await uno(it);
      if (r === 'red') { fallo = true; break; }
      if (r === 'error') { await actualiza(it); continue; }
      enviados++;
      porExplicar += it.resultado?.por_explicar || 0;
      await quita(it);
    }
    enviando = false; red.avisa();
    if (enviados && listo) listo({ enviados, porExplicar });
    if (cola.some((x) => !x.error)) pronto(fallo ? 20000 : 2000);
  }

  return {
    carga, guarda, enviar,
    get cola() { return cola; },
    get enviando() { return enviando; },
    alEnviar(f) { listo = f; },
    porOv: (id) => cola.find((x) => x.ov_id && String(x.ov_id) === String(id)),
    async reintenta(k) { const it = cola.find((x) => x.k === k); if (it) { delete it.error; await actualiza(it); enviar(); } },
    async descarta(k) { const it = cola.find((x) => x.k === k); if (it) await quita(it); },
  };
})();

// Send it now if there is signal; keep it on the phone if there is not. The caller learns which happened.
// Online, a count still goes through the normal two-pass flow (the server may answer `faltan`); only a count that
// had to wait is sent as diferido, because by then nobody is standing there to say why a number differs.
export async function enviaOGuarda(ruta, cuerpo, meta = {}) {
  cuerpo.uid = cuerpo.uid || uid();
  cuerpo.tomado_at = cuerpo.tomado_at || new Date().toISOString();
  const fotos = meta.fotos || {};
  if (navigator.onLine !== false && !Object.keys(fotos).length) {
    try { return { r: await api(ruta, cuerpo) }; }
    catch (e) { if (!e.red && !e.sesion) throw e; }
  } else if (navigator.onLine !== false) {
    // With photos: upload them first; if any upload fails for lack of signal the whole thing waits together.
    try {
      const c = structuredClone(cuerpo);
      for (const [clave, blob] of Object.entries(fotos)) {
        const key = await subeFoto(blob);
        if (clave === '_') c.foto = key; else for (const l of c.lineas || []) if (l.item_id === clave) l.foto = key;
      }
      return { r: await api(ruta, c) };
    } catch (e) { if (!e.red && !e.sesion) throw e; }
  }
  await salida.guarda({ ruta, cuerpo, fotos, titulo: meta.titulo || '', sub: meta.sub || '', ov_id: meta.ov_id || '' });
  return { guardado: true };
}

// ---------- the phone ----------
// The screen stays on while someone is counting with a box in the other hand.
let candado = null;
export async function despierto(si) {
  try {
    if (si && !candado && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      candado = await navigator.wakeLock.request('screen');
      candado.addEventListener('release', () => { candado = null; });
    } else if (!si && candado) { await candado.release(); candado = null; }
  } catch { candado = null; }
}
export const toque = () => { try { navigator.vibrate?.(8); } catch {} };
