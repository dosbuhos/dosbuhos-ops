// Changes made without signal. Each one is saved on the phone, shown at once on top of the last list, and sent in order when
// there is a connection. One the server refuses stays in view with its reason until somebody removes it.
import { pide } from './comun.js';
import { uno, idsDe } from './reglas.js';

export const cambios = [];
const red = { viejo: false, yo: '' }; let alEnviar = async () => {}, avisa = () => {}, busca = () => null, corre = false, reloj, otra, sigue = 0;
/** What the app knows: whether the list on screen is the phone's own copy, and who is signed in. */
export const conRed = (viejo, yo) => { red.viejo = !!viejo; red.yo = yo; };
export const sinSenal = () => red.viejo || !navigator.onLine;
export const porEnviar = () => cambios.filter((x) => !x.error && mio(x));

const base = () => (otra ||= new Promise((ok) => { let r; try { r = indexedDB.open('timbre-cambios', 1); } catch { return ok(null); } r.onupgradeneeded = () => r.result.createObjectStore('cambios', { keyPath: 'n' }); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); }));
async function caja(que, x) { const d = await base(); if (!d) return null; return new Promise((ok) => { try { const t = d.transaction('cambios', que === 'getAll' ? 'readonly' : 'readwrite'), s = t.objectStore('cambios'), r = que === 'getAll' ? s.getAll() : s[que](x); t.oncomplete = () => ok(r.result ?? true); t.onerror = t.onabort = () => ok(null); } catch { ok(null); } }); }
async function lee() { const l = await caja('getAll'); if (l) cambios.splice(0, cambios.length, ...l.sort((a, b) => a.n - b.n)); }
export async function inicia({ pinta, enviado, ticket }) { avisa = pinta; alEnviar = enviado; busca = ticket; await lee(); addEventListener('online', () => vacia()); if (cambios.length) { avisa(); vacia(); } }

const mio = (x) => !x.yo || !red.yo || x.yo === red.yo;
const opciones = (x) => (x.cuerpo instanceof Blob ? { method: x.method, body: x.cuerpo, headers: x.tipo ? { 'content-type': x.tipo } : {} } : { method: x.method, body: JSON.stringify(x.cuerpo ?? {}), headers: { 'content-type': 'application/json' } });
async function guarda(x) {
  for (const id of idsDe(x)) { const t = busca(id); if (t) uno(t, x); }                       // a mistake is told now, not hours later
  if (!cambios.length) navigator.storage?.persist?.().catch(() => {});
  x.n = Math.max(Date.now(), sigue + 1); sigue = x.n; cambios.push(x); await caja('put', x); avisa(); return { ok: true, despues: true };
}
/** Sends a change, or keeps it for later. → what the server said, or { despues: true }. */
export async function envia(ruta, cuerpo, method = 'POST', { titulo = '', tipo = '' } = {}) {
  const x = { ruta, method, cuerpo, tipo, titulo, yo: red.yo };
  if (sinSenal() || porEnviar().length) { const r = await guarda(x); vacia(); return r; }  // in order: nothing overtakes what is waiting
  try { return await pide(ruta, { ...opciones(x), tope: cuerpo instanceof Blob ? 60_000 : 15_000 }); } catch (e) { if (!e.sinRed) throw e; return guarda(x); }
}
export async function descarta(n) { const i = cambios.findIndex((x) => x.n === +n); if (i >= 0) cambios.splice(i, 1); await caja('delete', +n); avisa(); }
export async function vacia() {
  if (corre) return; corre = true; let bien = 0; clearTimeout(reloj);
  const manda = async () => {
    await lee(); let x;
    while ((x = cambios.find((y) => !y.error && mio(y)))) {
      try { await pide(x.ruta, { ...opciones(x), tope: x.cuerpo instanceof Blob ? 60_000 : 15_000 }); }
      catch (e) {
        if (e.sinRed || e.sesion) { if (e.sinRed) reloj = setTimeout(vacia, 30_000); return; }
        if (!(e.estado === 404 && /borrar/.test(JSON.stringify(x.cuerpo) || ''))) { x.error = e.message; await caja('put', x); avisa(); continue; }
      }
      bien++; await caja('delete', x.n); const i = cambios.findIndex((y) => y.n === x.n); if (i >= 0) cambios.splice(i, 1);
    }
  };
  // Two tabs open: only one sends.
  try { if (navigator.locks) await navigator.locks.request('timbre-cambios', { ifAvailable: true }, (l) => (l ? manda() : null)); else await manda(); } finally { corre = false; }
  if (bien) await alEnviar(bien); else avisa();
}

/** The list with everything that is waiting on top. */
export function aplica(ts) {
  const l = porEnviar(); if (!l.length) return ts; const m = new Map(ts.map((t) => [t.id, t]));
  for (const x of l) for (const id of idsDe(x)) { const t = m.get(id); if (!t) continue; let n; try { n = uno(t, x); } catch { n = { ...t, espera: true }; } if (n) m.set(id, n); else m.delete(id); }
  return ts.filter((t) => m.has(t.id)).map((t) => m.get(t.id));
}
export const aplicaA = (t) => aplica([t])[0] || null;
