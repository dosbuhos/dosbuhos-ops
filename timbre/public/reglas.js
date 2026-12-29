// Rules the server and the phone share, so a change made without signal looks the same as it will once it is saved.
export const numero = (v) => { if (v === '' || v == null) return null; const n = Number(String(v).replace(/[$,\s]/g, '')); return Number.isFinite(n) && n >= 0 && n < 1e8 ? Math.round(n * 100) / 100 : null; };
/** devolver: what was really charged to that person's card, when it is not the ticket's total (tip included, or somebody else paid a part). */
export const montoReembolso = (t) => (t.devolver > 0 && t.pago === 'persona' && !t.personal ? t.devolver : t.total == null ? 0 : Math.round((t.personal ? t.total : t.pago === 'persona' ? t.total - (t.parte || 0) : t.parte || 0) * 100) / 100);
export const debe = (t) => t.pago !== 'persona';                       // true: the person owes the company
export function reembolsoDe(t) { if (t.reembolso === 'pagado') return 'pagado'; const p = !!t.personal || t.parte > 0; return (t.pago === 'persona' && !t.personal) || (t.pago === 'empresa' && p) ? 'pendiente' : ''; }
export const MARCAS = { pedida: ['pedida', 'La pidió a mano.'], sin_factura: ['sin_factura', 'Se queda sin factura.'], manual: ['manual', 'La regresó a pendientes.'], espera: ['espera', 'Se deja en espera.'], distinto: ['manual', 'No es repetido.'] };
/** Business, personal or a part of each, and who paid: from those answers comes who owes whom. → { error } or { c, sigue }. */
export function reparto(t, b, nombre) {
  if (t.reembolso === 'pagado') return { error: 'Ese ya se liquidó. Regresa el pago a pendiente antes de cambiarlo.' };
  const c = { personal: 'personal' in b ? (b.personal ? 1 : 0) : t.personal ? 1 : 0, parte: 'parte' in b ? numero(b.parte) || 0 : 'personal' in b ? 0 : t.parte || 0, pago: 'pago' in b ? (['empresa', 'persona'].includes(b.pago) ? b.pago : '') : t.pago || '' };
  if (c.personal) c.parte = 0; if (c.parte && t.total != null && c.parte >= t.total) return { error: 'La parte personal tiene que ser menor que el total.' };
  c.reembolso = reembolsoDe({ ...t, ...c, reembolso: '' }); if (c.reembolso && !t.a_quien) c.a_quien = t.nombre || nombre;
  // A personal purchase needs no factura in the company's name: the search stops. Back to business, it starts again.
  let sigue = false; if (c.personal && !['facturado', 'leyendo', 'nuevo', 'duplicado', 'recibo'].includes(t.estado)) Object.assign(c, { estado: 'sin_factura', motivo: 'personal', motivo_texto: '' });
  else if (!c.personal && t.estado === 'sin_factura' && t.motivo === 'personal') { sigue = t.canal !== 'eeuu'; Object.assign(c, { estado: sigue ? 'tramite' : 'recibo', motivo: '' }); }
  return { c, sigue };
}
/** How long the vendor gives: 'hoy', a number of hours, 'no' (the usual days), or '' if it makes no sense. */
export const plazoDe = (v) => { const s = String(v ?? ''); return ['hoy', 'no'].includes(s) ? s : /^\d{1,3}$/.test(s) && +s > 0 && +s <= 168 ? String(+s) : ''; };
/** When that time runs out (ms; 0 if there is no hurry). Counts from the hour on the ticket, or from when it was uploaded. */
export function venceDe(t, plazo) {
  if (!plazo || plazo === 'no') return 0; const subio = t.creado || Date.now(), dia = new Date(subio - 216e5).toISOString().slice(0, 10), f = t.fecha || dia;   // San Miguel is UTC-6 all year
  if (plazo === 'hoy') return Date.parse(`${f}T23:59:00-06:00`);
  const h = /^\d\d:\d\d$/.test(t.hora || '') ? Date.parse(`${f}T${t.hora}:00-06:00`) : NaN;
  return (Number.isFinite(h) ? Math.min(h, subio) : f < dia ? Date.parse(`${f}T12:00:00-06:00`) : subio) + plazo * 36e5;
}
// ---------- how a waiting change looks ----------
const RUTA = /^api\/tickets\/(\d+)(?:\/(\w+))?$/;
export const idsDe = (x) => { const r = x.ruta.match(RUTA); return r ? [+r[1]] : Array.isArray(x.cuerpo?.ids) ? x.cuerpo.ids.map(Number) : []; };
const digitos = (s) => String(s || '').replace(/\D/g, '');
/** One expense with one change on it: a new object, or null if it was deleted. Throws what the server would refuse. */
export function uno(t, x) {
  const b = x.cuerpo || {}, r = x.ruta.match(RUTA), a = r ? r[2] || '' : x.ruta === 'api/tickets/lote' ? 'lote' : x.ruta === 'api/reembolsos' ? 'reembolsos' : '?', n = { ...t, espera: true };
  if (b.borrar || (r && !a && x.method === 'DELETE')) return null;
  if (a === 'marca') { if (b.que === 'directo') return { ...n, a_mano: 1, ...(['nuevo', 'leyendo'].includes(t.estado) ? {} : { estado: 'manual', motivo: 'directo', motivo_texto: 'Se pide directo al comercio.' }) }; const e = MARCAS[b.que]; return e ? { ...n, estado: e[0], ...(b.que === 'manual' ? {} : { motivo: '', motivo_texto: '' }) } : n; }
  if (a === 'reintentar') return { ...n, estado: 'tramite', motivo: '', motivo_texto: '' };
  if (a === 'reembolsos') return b.deshacer ? { ...n, reembolso: 'pendiente', pagado_en: '', pagado_como: '', pagado_ref: '' } : t.reembolso === 'pendiente' ? { ...n, reembolso: 'pagado', pagado_en: b.en, pagado_como: b.como, pagado_ref: b.ref || '' } : n;
  if (a && a !== 'lote') return n;                                                             // a file on its way: only marked
  for (const k of ['comercio', 'nota', 'fecha', 'categoria', 'a_quien', 'correo_vendedor', 'telefono', 'url', 'datos']) if (k in b) n[k] = b[k];
  if ('plazo' in b) { n.plazo = plazoDe(b.plazo); n.vence = venceDe(n, n.plazo); if (n.vence) n.limite = new Date(n.vence - 216e5).toISOString().slice(0, 10); }
  if ('total' in b) { n.total = numero(b.total); if (b.total && n.total === null) throw new Error('El total no es un número.'); }
  if (['foto', 'todavia'].includes(t.motivo) && t.estado === 'manual' && ['comercio', 'fecha', 'total', 'datos'].some((k) => k in b)) { const d = b.datos || {}; n.dudas = (t.dudas || []).filter((x) => !(x in b) && !(d[x] && d[x] !== t.datos?.[x])); if (!n.dudas.length && n.comercio) Object.assign(n, { estado: 'tramite', motivo: '', motivo_texto: '' }); }
  if ('whatsapp' in b) { const d = digitos(b.whatsapp); if (d && d.length < 10) throw new Error('Ese WhatsApp no está completo. Son 10 dígitos.'); n.whatsapp = d.length === 10 ? '52' + d : d; }
  if ('personal' in b || 'parte' in b || 'pago' in b) { const p = reparto(n, b, ''); if (p.error) throw new Error(p.error); Object.assign(n, p.c, { personal: !!p.c.personal }); }
  n.monto_r = n.reembolso ? montoReembolso(n) : 0; n.debe = !!n.reembolso && debe(n); return n;
}
