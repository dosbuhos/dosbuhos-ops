// Photos and PDFs on their way to the server. Each one is saved on the phone first, so a dead signal or a closed app never
// loses a ticket: whatever did not arrive goes out again when there is a connection.
import { leeQR } from './qr.js';
import { pide } from './comun.js';
import { envia } from './cambios.js';

export const cola = [];
let avisa = () => {}, alLlegar = async () => {}, corre = false;
const base = () => new Promise((ok) => { let r; try { r = indexedDB.open('timbre', 1); } catch { return ok(null); } r.onupgradeneeded = () => r.result.createObjectStore('fotos', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); });
async function guarda(que, x) { const d = await base(); if (!d) return null; return new Promise((ok) => { const t = d.transaction('fotos', que === 'getAll' ? 'readonly' : 'readwrite').objectStore('fotos'), r = que === 'getAll' ? t.getAll() : t[que](x); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); }

export async function inicia(pinta, llego) {
  avisa = pinta; alLlegar = llego; addEventListener('online', () => vacia());
  for (const x of (await guarda('getAll')) || []) cola.push({ ...x, mas: [...(x.mas || []), ...(x.luego || [])].slice(0, 6), luego: [], borrador: false, url: x.tipo === 'application/pdf' ? '' : URL.createObjectURL(x.blob), paso: 'Esperando señal', espera: true }); if (cola.length) vacia();
}
/** Each file waits as a draft (safe on the phone, not sent) until `suelta`: that is when more photos can still be added.
    `mano`: whoever took it already knows this vendor has no portal. `junta`: all the photos are one long ticket. */
export async function agrega(files, { mano = false, plazo = '' } = {}) {
  const ids = []; for (const f of files) { const x = { id: crypto.randomUUID ? crypto.randomUUID() : `f${Date.now()}${Math.random().toString(36).slice(2)}`, blob: f, tipo: f.type === 'application/pdf' ? f.type : 'foto', en: Date.now(), mano, plazo, mas: [], borrador: true }; await guarda('put', x); cola.unshift({ ...x, url: x.tipo === 'foto' ? URL.createObjectURL(f) : '', paso: 'En fila' }); ids.push(x.id); }
  avisa(); return ids;
}
/** The drafts of the tray, in the order they were taken. */
export const borradores = (ids) => ids.map((id) => cola.find((x) => x.id === id)).filter(Boolean);
/** Several drafts turn out to be one ticket. */
export async function une(ids) { const [a, ...o] = borradores(ids); if (!a) return []; a.mas = [...a.mas, ...o.flatMap((x) => [x.blob, ...x.mas])].slice(0, 6); await anotada(a); for (const x of o) { if (x.url) URL.revokeObjectURL(x.url); await quita(x.id); } return [a.id]; }
/** Takes one photo out of a draft; without the last one, there is no ticket. */
export async function sinFoto(id, n) { const x = cola.find((y) => y.id === id); if (!x) return; if (n > 0) x.mas.splice(n - 1, 1); else if (x.mas.length) { x.blob = x.mas.shift(); if (x.url) URL.revokeObjectURL(x.url); x.url = URL.createObjectURL(x.blob); } else return quita(id); return anotada(x); }
/** Off they go, with what was answered. */
export async function suelta(ids, b = null) { for (const x of borradores(ids)) { x.borrador = false; if (b) x.dice = { ...x.dice, ...b }; await anotada(x); } avisa(); vacia(); }
const subidos = new Map();   // phone id → server id, of what went up since the app opened
/** A close-up of a ticket just taken, wherever it is by now: still here, on its way or already up. */
export async function acerca(id, files) {
  const x = cola.find((y) => y.id === id); if (!x) return subidos.has(id) ? otrasFotos(subidos.get(id), files) : null;
  if (x.sale) (x.luego ||= []).push(...files); else x.mas = [...(x.mas || []), ...files].slice(0, 6); await anotada(x); avisa(); return { despues: true };
}
const anotada = (x) => { const { url, paso, espera, sale, error, ...g } = x; return guarda('put', g); };
const dice = (id, b) => envia(`api/tickets/${id}`, b, 'PUT', { titulo: 'Con qué se pagó' });
const abreFoto = (b) => createImageBitmap(b, { imageOrientation: 'from-image' }).catch(() => { throw Object.assign(new Error('El teléfono no pudo abrir esa foto. Toma otra.'), { fatal: 1 }); });
/** One more photo for a ticket that is already up. */
export async function otraFoto(id, f, sigue = false) { return envia(`api/tickets/${id}/foto${sigue ? '?sigue=1' : ''}`, await lienzo(await abreFoto(f), 2400, 0.84), 'POST', { tipo: 'image/jpeg', titulo: 'Otra foto del ticket' }); }
/** Several: only the last one starts the reading. */
export async function otrasFotos(id, fs) { let r; for (const [i, f] of fs.entries()) r = await otraFoto(id, f, i < fs.length - 1); return r; }
export async function quita(id) { const i = cola.findIndex((x) => x.id === id); if (i >= 0) cola.splice(i, 1); await guarda('delete', id); avisa(); }
export async function vacia() {
  if (corre) return; corre = true;
  try { let x; while ((x = cola.findLast ? cola.findLast((y) => !y.error && !y.borrador) : [...cola].reverse().find((y) => !y.error && !y.borrador))) if (!(await sube(x))) break; } finally { corre = false; avisa(); }
}
export function reintenta(id) { const x = cola.find((y) => y.id === id); if (x) { x.error = ''; vacia(); } }
const lienzo = (img, max, q) => { const e = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * e); c.height = Math.round(img.height * e); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return new Promise((r) => c.toBlob(r, 'image/jpeg', q)); };
// true: went on (sent, or cannot be sent); false: no signal, keep it and stop.
async function sube(x) {
  const paso = (p) => { x.paso = p; avisa(); };
  try {
    x.espera = false;
    let b = x.blob, mini = null, qr = '', tipo = 'application/pdf';
    if (x.tipo === 'foto') {
      paso('Buscando el QR'); const img = await abreFoto(x.blob);
      qr = x.qr ??= await leeQR(img).catch(() => ''); for (const f of x.mas || []) if (!qr) qr = x.qr = await leeQR(await abreFoto(f)).catch(() => ''); b = await lienzo(img, 2400, 0.84); mini = await lienzo(img, 200, 0.7); tipo = 'image/jpeg';
    }
    x.sale = true; paso('Subiendo'); const t = await pide(`api/tickets?${new URLSearchParams({ id: x.id, qr: qr || '', ...(x.mano ? { mano: 1 } : {}), ...(x.plazo ? { plazo: x.plazo } : {}), ...(x.mas?.length ? { parte: 1 } : {}) })}`, { method: 'POST', headers: { 'content-type': tipo }, body: b });
    for (const [i, f] of (x.mas || []).entries()) { paso(`Subiendo la foto ${i + 2} de ${x.mas.length + 1}`); await pide(`api/tickets/${t.id}/foto?n=${i + 1}${i === x.mas.length - 1 ? '&fin=1' : ''}`, { method: 'POST', headers: { 'content-type': 'image/jpeg' }, body: await lienzo(await abreFoto(f), 2400, 0.84) }); }
    if (mini) await pide(`api/tickets/${t.id}/mini`, { method: 'PUT', body: mini }).catch(() => {});
    if (x.url) URL.revokeObjectURL(x.url); subidos.set(x.id, t.id); const l = x.luego || []; await quita(x.id); if (x.dice) await dice(t.id, x.dice).catch(() => {}); if (l.length) await otrasFotos(t.id, l); await alLlegar(t); return true;
  } catch (e) { x.sale = false; if (x.luego?.length) { x.mas = [...(x.mas || []), ...x.luego].slice(0, 6); x.luego = []; } if (e.sinRed || e.sesion || !navigator.onLine) { x.espera = true; paso('Guardado en el teléfono. Se sube solo cuando haya señal.'); setTimeout(vacia, 30_000); return false; } x.error = e.message; avisa(); return true; }
}
