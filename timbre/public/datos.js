// What the list shows: filters, order and groups. No DOM here, so it can be tested.
export const FACTURA = { con: 'Con factura', resolver: 'Por resolver', camino: 'En camino', sin: 'Sin factura', na: 'No lleva' };
export const factura = (t) => (t.estado === 'facturado' ? 'con' : t.personal || t.estado === 'recibo' ? 'na' : t.estado === 'manual' ? 'resolver' : ['sin_factura', 'duplicado'].includes(t.estado) ? 'sin' : 'camino');
export const VACIO = { q: '', canal: '', quien: [], cat: [], fac: [], tipo: '', pago: '', min: '', max: '' };
export const ORDEN = { fecha: 'Fecha, lo más nuevo', '-fecha': 'Fecha, lo más viejo', subida: 'Subido, lo más nuevo', monto: 'Monto, de mayor a menor', '-monto': 'Monto, de menor a mayor', comercio: 'Comercio, A a Z', cat: 'Categoría', quien: 'Quién lo subió' };
export const fechaDe = (t) => t.fecha || new Date(t.creado).toISOString().slice(0, 10);
export const mesMas = (m, n) => { const [a, b] = m.split('-').map(Number); return new Date(Date.UTC(a, b - 1 + n, 15)).toISOString().slice(0, 7); };
/** A period: 'AAAA-MM', 'AAAA', 'todo', or 'AAAA-MM-DD_AAAA-MM-DD'. */
export function enPeriodo(f, p) { if (p === 'todo') return true; if (p.includes('_')) { const [a, b] = p.split('_'); return (!a || f >= a) && (!b || f <= b); } return f.startsWith(p); }
const plano = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function filtra(ts, f, periodo, nombres = {}) {
  const q = plano(f.q).split(/\s+/).filter(Boolean), min = parseFloat(f.min), max = parseFloat(f.max);
  return ts.filter((t) => {
    if (!enPeriodo(fechaDe(t), periodo) || (f.canal && t.canal !== f.canal)) return false;
    if (f.quien.length && !f.quien.includes(t.nombre || 'Timbre') || f.cat.length && !f.cat.includes(t.categoria || 'otros') || f.fac.length && !f.fac.includes(factura(t))) return false;
    if (f.tipo === 'personal' && !(t.personal || t.parte) || f.tipo === 'negocio' && t.personal) return false;
    if (f.pago === 'persona' && t.pago !== 'persona' || f.pago === 'empresa' && t.pago === 'persona') return false;
    if (min >= 0 && !(t.total >= min) || max >= 0 && !(t.total <= max)) return false;
    if (q.length) { const h = plano([t.comercio, t.folio, t.nombre, t.nota, nombres[t.categoria], t.total, t.total?.toFixed(2), t.a_quien].join(' ')); if (!q.every((w) => h.includes(w))) return false; }
    return true;
  });
}
const porFecha = (a, b) => (fechaDe(a) < fechaDe(b) ? 1 : fechaDe(a) > fechaDe(b) ? -1 : b.id - a.id), alfa = (a, b) => a.localeCompare(b, 'es');
const enPesos = (t) => (t.total == null ? -1 : t.moneda === 'MXN' ? t.total : t.total * 18);   // only to put dollars and pesos in one order
/** → [{ titulo, clave, ts }]: by day, category or person; one untitled group for the other orders. */
export function agrupa(ts, orden, nombres = {}) {
  const v = [...ts], k = orden.replace('-', '');
  if (k === 'monto') v.sort((a, b) => enPesos(b) - enPesos(a) || porFecha(a, b)); else if (k === 'comercio') v.sort((a, b) => alfa(a.comercio || '~', b.comercio || '~') || porFecha(a, b)); else if (k === 'subida') v.sort((a, b) => b.creado - a.creado); else v.sort(porFecha);
  if (orden[0] === '-') v.reverse();
  if (['monto', 'comercio', 'subida'].includes(k)) return v.length ? [{ titulo: '', clave: '', ts: v }] : [];
  const de = k === 'fecha' ? fechaDe : k === 'cat' ? (t) => t.categoria || 'otros' : (t) => t.nombre || 'Timbre', g = new Map(); for (const t of v) { const c = de(t); if (!g.has(c)) g.set(c, []); g.get(c).push(t); }
  const r = [...g].map(([clave, x]) => ({ clave, titulo: k === 'cat' ? nombres[clave] || 'Otros' : clave, ts: x })); return k === 'fecha' ? r : r.sort((a, b) => alfa(a.titulo, b.titulo));
}
/** The company's part of each purchase, by currency. */
export const suma = (ts, de = (t) => (t.personal || t.estado === 'duplicado' ? 0 : t.total - (t.parte || 0))) => { const m = {}; for (const t of ts) if (t.total != null) { const n = de(t); if (n) m[t.moneda] = Math.round(((m[t.moneda] || 0) + n) * 100) / 100; } return Object.entries(m).sort((a) => (a[0] === 'MXN' ? -1 : 1)); };
export const cuantosFiltros = (f) => f.quien.length + f.cat.length + f.fac.length + (f.tipo ? 1 : 0) + (f.pago ? 1 : 0) + (f.min || f.max ? 1 : 0);
