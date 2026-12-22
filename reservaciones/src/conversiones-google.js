// Reservations to Google Ads (Eric, 22 Dec 2026), the twin of src/conversiones-meta.js: Google's "enhanced conversions
// for leads". Each OpenTable booking made on the web or by phone, and each visit, goes to Google Ads as an offline
// conversion with the guest's email and phone hashed (SHA-256), so Google can tie it to the person who clicked an ad
// and bid for people who really book and come, not for clicks on "reservar". Nothing readable leaves this app.
// Growth Terminal's Google Ads script uploads them (it has no developer token: scripts upload files): it reads the
// pending rows through the ConversionesGoogle entrypoint (src/conversiones-google-rpc.js, bound in growth as PULSO_CONV) and confirms what it uploaded.
//   pendientes(env, ahora) -> [{ id, accion, em, ph, at, valor }]   (at: "yyyy-MM-dd HH:mm:ss-06:00")
//   marcar(env, ids, ahora)
// Off until GOOGLE_CONV_ACTIVO = "1" (a plain var): the conversion actions have to exist in Google Ads first.
import { sha, correo, VALOR_PERSONA } from './conversiones-meta.js';

export const VENTANA_MS = 30 * 86_400_000;               // Google takes them up to 90 days after the click; a month is plenty
export const ACCION = { reserva: 'Reservación (OpenTable)', visita: 'Visita (restaurante)' };
const LIMITE = 500;

/** Google's normal form: E.164 with "+". A 10-digit number is Mexican; Mexico's old mobile "1" after 52 goes. */
export function telefonoE164(t) {
  let d = String(t || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 10) d = `52${d}`;
  if (d.length === 13 && d.startsWith('521')) d = `52${d.slice(3)}`;
  return d.length >= 11 && d.length <= 15 ? `+${d}` : '';
}
/** Google asks for gmail.com addresses without the dots before the @. */
export function correoGoogle(t) {
  const e = correo(t);
  if (!e) return '';
  const [u, dom] = e.split('@');
  return dom === 'gmail.com' || dom === 'googlemail.com' ? `${u.replace(/\./g, '')}@${dom}` : e;
}
/** San Miguel time (UTC-6 all year) as Google's upload wants it. */
export const horaGoogle = (msTime) => `${new Date(msTime - 6 * 3_600_000).toISOString().slice(0, 19).replace('T', ' ')}-06:00`;

export async function pendientes(env, ahora = Date.now()) {
  if (env.GOOGLE_CONV_ACTIVO !== '1' || !env.GROWTH) return [];
  const desde = ahora - VENTANA_MS;
  const reservas = (await env.GROWTH.prepare(`SELECT confirmation_id, created_at, scheduled_at, party_size, origin, status, arrived_at, seated_at, done_at, pos_total_minor
    FROM ot_reservations WHERE (created_at >= ?1 OR scheduled_at >= ?1) AND scheduled_at <= ?2`).bind(desde, ahora + 120 * 86_400_000).all()).results || [];
  const ya = new Set(((await env.DB.prepare('SELECT evento_id FROM google_conversiones WHERE enviado_at >= ?').bind(ahora - 2 * VENTANA_MS).all()).results || []).map((x) => x.evento_id));
  const out = [];
  for (const r of reservas) {
    if (out.length >= LIMITE) break;
    const g = await env.DB.prepare('SELECT email, phone FROM guests WHERE confirmation_id = ?').bind(r.confirmation_id).first();
    if (!g) continue;
    const e = correoGoogle(g.email), p = telefonoE164(g.phone);
    if (!e && !p) continue;
    const em = e ? await sha(e) : '', ph = p ? await sha(p) : '';
    const personas = Math.max(1, Number(r.party_size) || 1);
    const id = `${r.confirmation_id}-reserva`;
    if (!ya.has(id) && r.created_at && r.created_at >= desde && r.created_at <= ahora && (r.origin === 'web' || r.origin === 'phone') && r.status !== 'cancelled') {
      out.push({ id, accion: ACCION.reserva, em, ph, at: horaGoogle(r.created_at), valor: personas * VALOR_PERSONA });
    }
    const vid = `${r.confirmation_id}-visita`, en = r.done_at || r.seated_at || r.arrived_at;
    if (!ya.has(vid) && (r.status === 'completed' || en) && en && en >= desde && en <= ahora) {
      out.push({ id: vid, accion: ACCION.visita, em, ph, at: horaGoogle(en), valor: r.pos_total_minor ? Math.round(r.pos_total_minor / 116) : personas * VALOR_PERSONA });
    }
  }
  return out;
}

export async function marcar(env, ids, ahora = Date.now()) {
  const limpios = (Array.isArray(ids) ? ids : []).map(String).filter((x) => /^[\w.-]{1,80}-(reserva|visita)$/.test(x)).slice(0, 1000);
  for (let i = 0; i < limpios.length; i += 50) {
    const parte = limpios.slice(i, i + 50);
    await env.DB.batch(parte.map((id) => env.DB.prepare('INSERT INTO google_conversiones (evento_id, enviado_at) VALUES (?, ?) ON CONFLICT(evento_id) DO NOTHING').bind(id, ahora)));
  }
  return { marcados: limpios.length };
}
