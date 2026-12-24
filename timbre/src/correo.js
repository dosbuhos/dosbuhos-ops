// Facturas that vendors email to the facturación mailbox: read through the cellar Worker (read-only, that mailbox only),
// matched to the purchase that was waiting for them. What matches nothing is only noted (it also feeds the card audit).
import { parseCFDI } from './cfdi.js';
import { clasifica } from './robot.js';
import { unzip } from './zip.js';
import { guardaXML, guardaPDF } from './proceso.js';
import { all, one, run, ajustes, anota, cambia, conocido } from './comun.js';

export const BUZON = 'facturacion@dosbuhos.com';
const DIA = 86_400_000, dias = (a, b) => Math.round((Date.parse(a + 'T12:00:00Z') - Date.parse(b + 'T12:00:00Z')) / DIA);
const VACIAS = new Set(['para', 'grupo', 'servicio', 'servicios', 'comercial', 'comercializadora', 'operadora', 'mexico', 'mexicana', 'nacional', 'restaurante', 'restaurantes', 'tienda', 'tiendas', 'empresa', 'compania', 'capital', 'variable', 'sociedad', 'anonima', 'miguel', 'allende']);
const palabras = (s) => new Set(String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !VACIAS.has(w)));
/** Two names of the same vendor: a word in common, or the same known company (Volaris bills as Concesionaria Vuela). */
export function mismoVendedor(a, b) { const ca = conocido({ comercio: a, url: '', qr: '' }), cb = conocido({ comercio: b, url: '', qr: '' }); if (ca && ca === cb) return true; const pb = palabras(b); return [...palabras(a)].some((w) => pb.has(w)); }

/** The one purchase this factura belongs to, or null when it is not clear. A wrong match is worse than none. */
export function pareja(f, tickets) {
  const c = tickets.filter((t) => { if (t.total == null || t.moneda !== f.moneda || Math.abs(t.total - f.total) > 1) return false;
    if (t.fecha) { const d = dias(f.fecha, t.fecha); if (d < -1 || d > 75) return false; } else if (Date.parse(f.fecha + 'T23:59:59Z') < t.creado - 3 * DIA) return false;
    return !(t.rfc_emisor && f.emisor_rfc && t.rfc_emisor !== f.emisor_rfc); });
  const claras = c.filter((t) => t.rfc_emisor && t.rfc_emisor === f.emisor_rfc || mismoVendedor(`${t.comercio}`, f.emisor_nombre)); // Several of the same thing (three packs of glasses in one order, a factura each) are interchangeable: the first one still waiting.
  if (claras.length) return claras.every((t) => t.comercio === claras[0].comercio && t.fecha === claras[0].fecha && t.total === claras[0].total) && (claras.length === 1 || claras[0].rfc_emisor) ? claras[0] : null;
  // The legal name often has nothing to do with the sign on the door: same cents, already asked for, and only one like it.
  const pedidas = c.filter((t) => ['enviada', 'pedida'].includes(t.estado) && Math.abs(t.total - f.total) < 0.005); return c.length === 1 && pedidas.length === 1 ? pedidas[0] : null;
}
async function archivos(env, id) {
  const o = []; for (const a of await env.CORREO.adjuntos(BUZON, id)) { const b = new Uint8Array(a.bytes), k = clasifica(b); if (k === 'zip') { try { for await (const f of unzip(b, (n) => /\.(xml|pdf)$/i.test(n))) if (f.bytes) o.push({ nombre: f.name, k: clasifica(f.bytes), bytes: f.bytes }); } catch { /* a broken zip */ } } else if (k) o.push({ nombre: a.nombre, k, bytes: b }); }
  return o;
}
const base = (n) => String(n).split('/').pop().replace(/\.\w+$/, '').toLowerCase();

export async function revisaCorreo(env, ahora = Date.now()) {
  const aj = await ajustes(env), rfc = aj.f_rfc; if (!env.CORREO || !rfc) return { omitido: true };
  const Q = 'has:attachment {filename:xml filename:zip} newer_than:', l = (await env.CORREO.list(BUZON, Q + '4d', null, 40)).mensajes;
  // The first days also walk back through the last 30, one page per run.
  if (aj.correo_atras !== 'listo') { const p = await env.CORREO.list(BUZON, Q + '30d', aj.correo_atras || null, 40); l.push(...p.mensajes); await run(env, "INSERT INTO ajustes (clave, valor) VALUES ('correo_atras', ?) ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor", p.siguiente || 'listo'); }
  let nuevos = 0, casados = 0;
  for (const m of l) {
    if (await one(env, 'SELECT id FROM correos_vistos WHERE id=?', m.id)) continue; nuevos++;
    try { for (const a of await archivos(env, m.id)) { if (a.k !== 'xml') continue; const p = parseCFDI(new TextDecoder().decode(a.bytes)); if (p.error) continue; const h = p.header; if (h.receptor_rfc !== rfc || h.tipo !== 'I' || !h.uuid) continue;
      await run(env, 'INSERT OR IGNORE INTO facturas_correo (uuid, mensaje, archivo, emisor_rfc, emisor_nombre, fecha, total, moneda, recibido) VALUES (?,?,?,?,?,?,?,?,?)', h.uuid, m.id, a.nombre, h.emisor_rfc, h.emisor_nombre || '', String(h.fecha || '').slice(0, 10), h.total, h.moneda, m.ms || ahora); } }
    // Tried again on the next run for a day (Gmail may have hiccuped); after that it is left alone.
    catch (e) { console.log('timbre correo', m.id, String(e).slice(0, 200)); if (ahora - m.ms < DIA) continue; }
    await run(env, 'INSERT OR IGNORE INTO correos_vistos (id, en) VALUES (?,?)', m.id, ahora);
  }
  // Every half hour against what is waiting now: the email may have arrived before the ticket did.
  const libres = await all(env, 'SELECT * FROM facturas_correo WHERE ticket_id IS NULL AND recibido>? ORDER BY recibido', ahora - 75 * DIA);
  for (const f of libres) {
    const espera = await all(env, "SELECT * FROM tickets WHERE canal<>'eeuu' AND personal=0 AND estado IN ('tramite','enviada','manual','pedida','espera')"), t = pareja(f, espera); if (!t) continue;
    const as = await archivos(env, f.mensaje), xs = as.filter((a) => a.k === 'xml'), x = xs.find((a) => parseCFDI(new TextDecoder().decode(a.bytes)).header?.uuid === f.uuid); if (!x) continue;
    const mal = await guardaXML(env, t, x.bytes, 'Correo'); if (mal) { console.log('timbre correo', t.folio, mal); continue; }
    const pdfs = as.filter((a) => a.k === 'pdf'), pdf = pdfs.find((a) => base(a.nombre) === base(x.nombre)) || (xs.length === 1 && pdfs.length === 1 ? pdfs[0] : null); if (pdf) await guardaPDF(env, t, pdf.bytes);
    await run(env, 'UPDATE facturas_correo SET ticket_id=? WHERE uuid=?', t.id, f.uuid); casados++;
  }
  return { nuevos, casados };
}
/** Asked for by hand five days ago and nothing came: back to red, so it goes out again in the roll-up. */
export async function sinRespuesta(env, ahora = Date.now()) {
  const ts = await all(env, "SELECT id FROM tickets WHERE estado='pedida' AND COALESCE(pedida_en, creado)<?", ahora - 5 * DIA);
  for (const t of ts) { await cambia(env, t.id, { estado: 'manual', motivo: 'no_llego', motivo_texto: 'Se pidió hace 5 días y no ha llegado. Hay que insistir.' }); await anota(env, t.id, 'Pasaron 5 días sin que llegara; vuelve a pendientes.'); } return ts.length;
}

/** The company's constancia de situación fiscal, taken from the facturación mailbox (received or sent) and replaced when a newer one
 *  shows up: vendors ask for a recent one. Only the SAT's own file name with our RFC in it, and only from our own people. */
export async function revisaConstancia(env, ahora = Date.now()) {
  const aj = await ajustes(env), rfc = aj.f_rfc; if (!env.CORREO || !rfc || ahora - Number(aj.constancia_visto || 0) < DIA - 3_600_000) return '';
  const pon = (k, v) => run(env, 'INSERT INTO ajustes (clave, valor) VALUES (?, ?) ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor', k, String(v)); await pon('constancia_visto', ahora);
  const l = (await env.CORREO.list(BUZON, `in:anywhere has:attachment filename:pdf {csf constancia "situacion fiscal" ${rfc}} newer_than:365d`, null, 40)).mensajes, desde = Number(aj.constancia_en || 0);
  const nuestros = l.filter((m) => m.ms > desde && /@(dosbuhos\.com|linktey\.com)>?\s*$|<?emaycotte@gmail\.com>?\s*$/i.test(m.de)).sort((a, b) => b.ms - a.ms).slice(0, 15);
  for (const m of nuestros) {
    const a = (await env.CORREO.adjuntos(BUZON, m.id).catch(() => [])).find((x) => new RegExp(`(csf|constancia).*${rfc}|${rfc}.*(csf|constancia)`, 'i').test(x.nombre) && clasifica(new Uint8Array(x.bytes)) === 'pdf'); if (!a) continue;
    await env.ARCHIVO.put('empresa/constancia.pdf', new Uint8Array(a.bytes), { httpMetadata: { contentType: 'application/pdf' } });
    await pon('constancia', new Date(m.ms - 216e5).toISOString().slice(0, 10)); await pon('constancia_en', m.ms); return a.nombre;
  }
  return '';
}
