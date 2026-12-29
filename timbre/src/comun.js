// Shared pieces: database helpers, categories, dates, and the public view of a ticket.
import { venceDe } from '../public/reglas.js';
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
  // TotalGas: each station has its own portal; these are the two in San Miguel. The rest are picked on its page.
  // Their portal says it: 72 hours after the purchase, whatever the ticket says (seen 23 dic 2026).
  { re: /picachos/i, url: 'http://picachos.totalgasonline.com:8439/facturacion/', plazo: '72' }, { re: /total\s*gas.*ventanas|ventanas.*total\s*gas/i, url: 'http://ventanas.totalgasonline.com:8439/facturacion/', plazo: '72' }, { re: /total\s*gas/i, url: 'https://www.totalgas.com/facturacion/', plazo: '72' },
  // The QR on its tickets is a survey; this page asks for the branch and opens that branch's portal.
  { re: /maison\s*-?kayser/i, url: 'https://www.maison-kayser.com.mx/general-4', correo: 'facturas@maison-kayser.com.mx' },
  // Asked for inside the buyer's own account, so the robot never tries. What Amazon itself sells it invoices alone; other sellers have to be asked.
  { re: /\bamazon\b/i, cuenta: 'Amazon' }, { re: /mercado\s*libre/i, cuenta: 'Mercado Libre' },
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
const COLUMNAS = new Set(['estado', 'motivo', 'motivo_texto', 'comercio', 'rfc_emisor', 'correo_vendedor', 'telefono', 'whatsapp', 'a_mano', 'sat_estado', 'fotos', 'releer', 'dudas', 'escrito', 'revisar', 'revisiones', 'correo_hilo', 'plazo', 'vence', 'hora', 'devolver', 'avisos_u', 'fecha', 'total', 'iva', 'propina', 'moneda', 'tarjeta', 'categoria', 'nota', 'url', 'qr', 'datos', 'limite', 'foto_key', 'pantalla_key', 'xml_key', 'pdf_key', 'uuid', 'factura_total', 'intentos', 'corrida', 'avisado', 'pedida_en', 'personal', 'parte', 'pago', 'cat_manual', 'canal', 'tipo', 'reembolso', 'a_quien', 'pagado_en', 'pagado_como', 'pagado_ref', 'pagado_por']);
export async function cambia(env, id, campos) {
  const ks = Object.keys(campos).filter((k) => COLUMNAS.has(k)); if (!ks.length) return;
  await run(env, `UPDATE tickets SET ${ks.map((k) => k + '=?').join(', ')}, actualizado=? WHERE id=?`, ...ks.map((k) => campos[k] ?? null), Date.now(), id);
}
/** What money has to change hands. Business paid by a person: the company owes them. Personal paid by the company: they owe it. */
export { montoReembolso, debe, reembolsoDe, plazoDe, venceDe } from '../public/reglas.js';
/** A personal purchase is only seen by whoever uploaded it and by administrators. */
export const loVe = (yo, t) => !t.personal || yo.admin || (!!t.creado_por && t.creado_por === yo.email);
export const COMO = ['transferencia', 'cheque', 'efectivo'];
export const FOLIO = "'T-' || printf('%04d', (SELECT COALESCE(MAX(id),0)+1 FROM tickets))";
/** Every photo of a ticket, in order. */
export const fotosDe = (t) => { let m = []; try { m = JSON.parse(t.fotos || '[]'); } catch { /* none */ } return [t.foto_key, ...(Array.isArray(m) ? m : [])].filter(Boolean); };
export const lista = (s) => { try { const l = JSON.parse(s || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
const NOMBRES = { comercio: 'el nombre del comercio', fecha: 'la fecha', total: 'el total' };
/** "No se lee bien el total y Folio. Toma una foto de cerca de esa parte." */
export const pideCerca = (l) => { const n = l.map((x) => NOMBRES[x] || x); return `No se lee bien ${n.length > 1 ? `${n.slice(0, -1).join(', ')} y ${n.at(-1)}` : n[0]}. Toma una foto de cerca de esa parte.`; };
/** A deadline of hours on a ticket, or back to the usual days. */
export const conPlazo = (t, plazo) => { const vence = venceDe(t, plazo); return { plazo, vence, limite: vence ? hoy(vence) : plazo === 'no' ? limiteDe(t) : t.limite, avisos_u: 0 }; };
export const datosDe = (t) => { try { return JSON.parse(t.datos || '{}') || {}; } catch { return {}; } };
export const secreto = async (b) => (b && typeof b.get === 'function' ? b.get() : b) || '';

const enc = new TextEncoder();
export async function firma(env, texto) {
  const k = await crypto.subtle.importKey('raw', enc.encode('timbre:' + (env.HUB_SECRET || (env.ENVIRONMENT === 'dev' ? 'dev' : crypto.randomUUID()))), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(texto)))].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 40);
}
/** A WhatsApp number as wa.me wants it (country code, digits only), or ''. Ten digits are a Mexican number. */
export function whatsapp(s) {
  let d = String(s || '').replace(/\D/g, '').replace(/^0(44|45|0)/, ''); if (/^521\d{10}$/.test(d)) d = '52' + d.slice(3);
  return d.length === 10 ? '52' + d : d.length >= 11 && d.length <= 15 ? d : '';
}
const verTel = (d) => (/^52\d{10}$/.test(d) ? d.slice(2).replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3') : '+' + d);
export const CORREO = /^[^\s@<>,]+@[^\s@<>,]+\.[a-z]{2,}$/;
/** How this vendor is asked, in words. */
export const comoPedir = (t) => (t.whatsapp ? `Se pide por WhatsApp al ${verTel(t.whatsapp)}.` : t.correo_vendedor ? `Se pide por correo a ${t.correo_vendedor}.` : t.telefono ? `Se pide directo al comercio, tel. ${t.telefono}.` : 'Se pide directo al comercio.');
/** The vendor's WhatsApp, email and phone as somebody typed them: { error } or the fields to save. */
export function contacto(t, b) {
  const c = {}, s = (v, n) => String(v ?? '').trim().slice(0, n);
  if ('whatsapp' in b) { c.whatsapp = whatsapp(b.whatsapp); if (s(b.whatsapp, 40) && !c.whatsapp) return { error: 'Ese WhatsApp no está completo. Son 10 dígitos.' }; }
  if ('correo_vendedor' in b) { c.correo_vendedor = s(b.correo_vendedor, 120).toLowerCase(); if (c.correo_vendedor && !CORREO.test(c.correo_vendedor)) return { error: 'Ese correo no está bien escrito.' }; }
  if ('telefono' in b) c.telefono = s(b.telefono, 30);
  if (Object.keys(c).length && t.estado === 'manual' && ['directo', 'sin_portal'].includes(t.motivo)) c.motivo_texto = comoPedir({ ...t, ...c });
  return c;
}
/** What is already known about this vendor from its other tickets: how to ask, and whether it goes by hand. */
export async function deAntes(env, t) {
  if (!t.comercio && !t.rfc_emisor) return {};
  const q = (campo, no) => one(env, `SELECT ${campo} v FROM tickets WHERE id<>? AND ${campo}<>${no} AND ((rfc_emisor<>'' AND rfc_emisor=?) OR (comercio<>'' AND lower(comercio)=lower(?))) ORDER BY actualizado DESC LIMIT 1`, t.id, t.rfc_emisor || '', t.comercio || '').then((r) => r?.v);
  return { a_mano: (await q('a_mano', '0')) || 0, whatsapp: (await q('whatsapp', "''")) || '', correo: (await q('correo_vendedor', "''")) || '' };
}
export const MOTIVOS = { directo: 'Se pide directo al comercio', foto: 'Falta una foto de cerca', todavia: 'El portal todavía no tiene el ticket', cuenta: 'Se pide desde la cuenta donde se compró', lista: 'La factura ya está lista en la cuenta, falta bajarla', cancelada: 'El comercio canceló la factura en el SAT', captcha: 'El portal pide comprobar que es una persona', login: 'El portal pide usuario y contraseña', vencido: 'El portal dice que ya pasó el plazo', datos: 'Falta un dato o el portal no reconoce el ticket',
  contesto: 'El comercio contestó el correo', sin_portal: 'El ticket no trae página para facturar', sin_archivo: 'Se pidió, pero no llegó el XML', error: 'El portal falló varias veces', no_llego: 'Se pidió y no ha llegado', sin_ticket: 'Salió en el estado de cuenta sin factura. Falta el ticket, o pedirla al comercio.', distinta: 'La factura salió con otros datos' };
