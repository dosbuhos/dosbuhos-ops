// Facturas that already exist but never reached us: the accountants' base of CFDIs (Requisa's, read-only) closes the purchases
// they belong to. It is also how marketplace orders get closed: a Mercado Libre seller invoices under its own name, so the
// match goes by amount and by what was bought. When in doubt nothing is touched.
import { all, one, cambia, anota, ajustes, datosDe, conocido } from './comun.js';
import { pareja } from './correo.js';

const DIA = 86_400_000, mas = (f, n) => new Date(Date.parse(f + 'T12:00:00Z') + n * DIA).toISOString().slice(0, 10);
const VACIAS = new Set(['para', 'color', 'pack', 'paquete', 'piezas', 'pieza', 'juego', 'tamano', 'negro', 'blanco', 'grande', 'unidades', 'compatible', 'ideal']);
const palabras = (s) => [...new Set(String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !VACIAS.has(w)))];
/** How much of the shorter text the other one repeats, and how many words that is. */
export function parecido(a, b) { const x = palabras(a), y = new Set(palabras(b)), n = x.filter((w) => y.has(w)).length; return { n, r: n / Math.max(1, Math.min(x.length, y.size)) }; }

/** The one factura of `fs` that is this order's, or null. */
export function delPedido(t, fs) {
  const que = datosDe(t).Producto || t.comercio, amazon = /amazon/i.test(t.comercio), ok = fs.filter((f) => {
    const p = Math.max(...String(f.conceptos || '').split(' | ').map((d) => { const x = parecido(que, d); return x.n >= 3 ? x.r : x.n ? Math.min(x.r, 0.5) : 0; }), 0);
    if (t.total == null) return p >= 0.6; if (f.moneda !== t.moneda || Math.abs(f.total - t.total) > 0.05) return false; return p >= 0.3 || (amazon && f.emisor_rfc === 'ANE140618P37'); });
  return ok.length === 1 ? ok[0] : null;
}
async function candidatas(env, t, rfc, pedido) {
  const a = mas(t.fecha, pedido ? -12 : -1), z = mas(t.fecha, pedido ? 45 : 75) + 'T99', base = `SELECT c.uuid, c.emisor_rfc, c.emisor_nombre, substr(c.fecha,1,10) AS fecha, c.total, c.iva_trasladado AS iva, COALESCE(c.moneda,'MXN') AS moneda, (SELECT group_concat(descripcion, ' | ') FROM cfdi_item WHERE uuid=c.uuid) AS conceptos FROM cfdi c WHERE c.tipo='I' AND c.receptor_rfc=? AND c.fecha>=? AND c.fecha<=?`;
  if (t.total != null) return (await env.REQUISA.prepare(base + ' AND ABS(c.total-?)<=1 LIMIT 40').bind(rfc, a, z, t.total).all()).results;
  const w = String(datosDe(t).Producto || '').split(/[^\p{L}\d]+/u).filter((x) => /^[a-z]{5,}$/i.test(x)).sort((x, y) => y.length - x.length).slice(0, 3); if (!w.length) return [];
  return (await env.REQUISA.prepare(`${base} AND c.uuid IN (SELECT uuid FROM cfdi_item WHERE fecha>=? AND fecha<=? AND (${w.map(() => 'descripcion LIKE ?').join(' OR ')})) LIMIT 80`).bind(rfc, a, z, a, z, ...w.map((x) => `%${x}%`)).all()).results;
}
/** Looks for one purchase's factura there. True if it was found and the purchase closed. */
export async function buscaEnContabilidad(env, t) {
  if (!env.REQUISA || !t.fecha || t.canal === 'eeuu' || t.personal) return false; const rfc = (await ajustes(env)).f_rfc; if (!rfc) return false;
  const pedido = !!conocido(t)?.cuenta, fs = []; for (const f of await candidatas(env, t, rfc, pedido)) if (!(await one(env, 'SELECT id FROM tickets WHERE upper(uuid)=?', f.uuid.toUpperCase()))) fs.push(f);
  let f = null; if (pedido) f = delPedido(t, fs); else { const ok = fs.filter((x) => pareja(x, [t])); if (ok.length === 1) f = ok[0]; } if (!f) return false;
  await cambia(env, t.id, { estado: 'facturado', motivo: '', motivo_texto: '', uuid: f.uuid, factura_total: f.total, total: t.total ?? f.total, iva: t.iva ?? f.iva, rfc_emisor: f.emisor_rfc, sat_estado: '' });
  await anota(env, t.id, `La factura ya la tiene contabilidad (${f.emisor_nombre}, $${Number(f.total).toFixed(2)}, ${f.uuid.slice(0, 8)}…).`, 'Contabilidad'); return true;
}
/** Once a day, everything still waiting. */
export async function revisaContabilidad(env) {
  let n = 0; for (const t of await all(env, "SELECT * FROM tickets WHERE canal<>'eeuu' AND personal=0 AND fecha<>'' AND estado IN ('manual','pedida','enviada','espera') ORDER BY fecha DESC LIMIT 80")) if (await buscaEnContabilidad(env, t)) n++; return n;
}
