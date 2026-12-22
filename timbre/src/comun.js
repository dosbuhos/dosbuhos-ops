// Shared pieces: database helpers, categories, dates, and the public view of a ticket.
export const all = (env, sql, ...b) => env.DB.prepare(sql).bind(...b).all().then((r) => r.results);
export const one = (env, sql, ...b) => env.DB.prepare(sql).bind(...b).first();
export const run = (env, sql, ...b) => env.DB.prepare(sql).bind(...b).run();

export const CATEGORIAS = [
  ['comidas', 'Comidas y restaurantes'], ['vuelos', 'Vuelos'], ['hospedaje', 'Hospedaje'], ['transporte', 'Taxi, Uber y transporte'],
  ['gasolina', 'Gasolina'], ['casetas', 'Casetas y estacionamiento'], ['insumos', 'Insumos de restaurante'], ['bodega', 'Bodega y viñedo'],
  ['mantenimiento', 'Mantenimiento y ferretería'], ['oficina', 'Oficina y papelería'], ['software', 'Software y suscripciones'],
  ['mercadotecnia', 'Mercadotecnia'], ['eventos', 'Eventos'], ['otros', 'Otros'],
];
export const esCategoria = (c) => CATEGORIAS.some(([k]) => k === c);

// Portals we know: where to go, how many days they give, who answers by email, and whether they always ask for a human check
// (those go straight to a person: no point opening a browser to find it out again).
export const CONOCIDOS = [
  { re: /viva\s*aerobus|vivaaerobus|aeroenlaces/i, url: 'https://facturacion.vivaaerobus.com/', dias: 30, correo: 'facturacion.electronica@vivaaerobus.com', captcha: true },
  { re: /volaris|concesionaria vuela/i, url: 'https://factura.volaris.com/', dias: 30, captcha: true },
  { re: /corntech|luka pokes/i, dias: 7 },
];
export const conocido = (t) => CONOCIDOS.find((c) => c.re.test(`${t.comercio} ${t.url} ${t.qr}`)) || null;

/** Straight to the form when the QR lands on a menu first. */
export function atajo(url) {
  try {
    const u = new URL(url);
    if (u.hostname === 'portal-corntech.web.app' && u.searchParams.get('codigo')) return `https://corntech-facturacion.web.app/view2?codigo=${encodeURIComponent(u.searchParams.get('codigo'))}`;
  } catch { /* not an address */ }
  return url;
}

/** A public web address, or ''. Never an internal host: the address comes from a ticket anyone could print. */
export function urlSegura(s) {
  let t = String(s || '').trim(); if (!t) return '';
  if (!/^https?:\/\//i.test(t)) { if (!/^[\w-]+(\.[\w-]+)+(\/|$|\?)/.test(t)) return ''; t = 'https://' + t; }
  try {
    const u = new URL(t), h = u.hostname.toLowerCase();
    if (!/^https?:$/.test(u.protocol) || u.username || u.password) return '';
    if (!h.includes('.') || /^[\d.]+$/.test(h) || h.includes(':') || /(^|\.)(localhost|local|internal|test)$/.test(h)) return '';
    return u.href;
  } catch { return ''; }
}

export const hoy = (ms = Date.now()) => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });
export const masDias = (f, n) => { const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/** Last day to ask: what the vendor publishes, or the end of the purchase month (what most of them apply). */
export function limiteDe(t, diasTicket) {
  if (!/^\d{4}-\d\d-\d\d$/.test(t.fecha || '')) return '';
  const dias = Number(diasTicket) > 0 ? Number(diasTicket) : conocido(t)?.dias;
  if (dias) return masDias(t.fecha, dias);
  const [a, m] = t.fecha.split('-').map(Number);
  return new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10);
}

export const FISCALES = ['razon_social', 'rfc', 'cp', 'regimen', 'regimen_clave', 'uso_cfdi', 'uso_cfdi_clave', 'calle', 'num_ext', 'num_int', 'colonia', 'municipio', 'estado', 'pais', 'correo'];
export async function ajustes(env) { const o = {}; for (const r of await all(env, 'SELECT clave, valor FROM ajustes')) o[r.clave] = r.valor; return o; }
export const fiscales = (aj) => Object.fromEntries(FISCALES.map((k) => [k, aj['f_' + k] || '']));

export async function anota(env, id, texto, quien = 'Timbre') {
  await run(env, 'INSERT INTO historial (ticket_id, en, quien, texto) VALUES (?,?,?,?)', id, Date.now(), quien, String(texto).slice(0, 600));
}
const COLUMNAS = new Set(['estado', 'motivo', 'motivo_texto', 'comercio', 'rfc_emisor', 'correo_vendedor', 'telefono', 'fecha', 'total', 'iva', 'propina', 'moneda', 'tarjeta', 'categoria', 'nota', 'url', 'qr', 'datos', 'limite', 'foto_key', 'pantalla_key', 'xml_key', 'pdf_key', 'uuid', 'factura_total', 'intentos', 'corrida', 'avisado', 'pedida_en', 'personal', 'parte', 'pago', 'cat_manual', 'canal', 'tipo', 'reembolso', 'a_quien', 'pagado_en', 'pagado_como', 'pagado_ref', 'pagado_por']);
export async function cambia(env, id, campos) {
  const ks = Object.keys(campos).filter((k) => COLUMNAS.has(k)); if (!ks.length) return;
  await run(env, `UPDATE tickets SET ${ks.map((k) => k + '=?').join(', ')}, actualizado=? WHERE id=?`, ...ks.map((k) => campos[k] ?? null), Date.now(), id);
}
/** What money has to change hands. Business paid by a person: the company owes them. Personal paid by the company: they owe it. */
export const montoReembolso = (t) => (t.total == null ? 0 : Math.round((t.personal ? t.total : t.pago === 'persona' ? t.total - (t.parte || 0) : t.parte || 0) * 100) / 100);
export const debe = (t) => t.pago !== 'persona';                       // true: the person owes the company
export function reembolsoDe(t) { if (t.reembolso === 'pagado') return 'pagado'; const p = !!t.personal || t.parte > 0; return (t.pago === 'persona' && !t.personal) || (t.pago === 'empresa' && p) ? 'pendiente' : ''; }
/** A personal purchase is only seen by whoever uploaded it and by administrators. */
export const loVe = (yo, t) => !t.personal || yo.admin || (!!t.creado_por && t.creado_por === yo.email);
export const COMO = ['transferencia', 'cheque', 'efectivo'];
export const FOLIO = "'T-' || printf('%04d', (SELECT COALESCE(MAX(id),0)+1 FROM tickets))";
export const datosDe = (t) => { try { return JSON.parse(t.datos || '{}') || {}; } catch { return {}; } };
export const secreto = async (b) => (b && typeof b.get === 'function' ? b.get() : b) || '';

const enc = new TextEncoder();
export async function firma(env, texto) {
  const k = await crypto.subtle.importKey('raw', enc.encode('timbre:' + (env.HUB_SECRET || (env.ENVIRONMENT === 'dev' ? 'dev' : crypto.randomUUID()))), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(texto)))].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 40);
}
export const MOTIVOS = { captcha: 'El portal pide comprobar que es una persona', login: 'El portal pide usuario y contraseña', vencido: 'El portal dice que ya pasó el plazo', datos: 'Falta un dato o el portal no reconoce el ticket',
  sin_portal: 'El ticket no trae página para facturar', sin_archivo: 'Se pidió, pero no llegó el XML', error: 'El portal falló varias veces', no_llego: 'Se pidió y no ha llegado', sin_ticket: 'Salió en el estado de cuenta sin factura. Falta el ticket, o pedirla al comercio.', distinta: 'La factura salió con otros datos' };
