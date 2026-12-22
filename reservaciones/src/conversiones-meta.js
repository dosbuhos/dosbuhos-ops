// Reservations to Meta (Eric, 18 and 22 Dec 2026: "we cannot figure out how to get Facebook to tell us if it's a
// conversion"). Meta's Conversions API: each OpenTable booking is sent to the Dos Búhos pixel as a "Schedule" when it
// is made, and each visit that happened as a "Purchase", with the guest's email, phone and name hashed (SHA-256) so
// Meta can match them to the people who saw or clicked the ads. Nothing readable leaves: only hashes, the date, the
// party size and an estimated value. This app sends it because the guests' details live here (src/huespedes.js); the
// reservations themselves are read from growth's ot_reservations (read-only).
//   enviarConversiones(env, ahora, { fetchFn }) -> { ok, enviados, sinDatos, error? }
//   eventosDe(r, g) -> [{ event_name, event_time, event_id, action_source, user_data, custom_data }]   (tests)
// Needs the Worker secret META_CAPI_TOKEN (Events Manager → the pixel → Settings → Conversions API → Generate access
// token), and then one of two plain vars: META_TEST_EVENT_CODE sends every event to Events Manager's "Test events" tab
// only (counts for nothing); META_CAPI_ACTIVO = "1" sends for real. With neither, nothing is sent.

const GRAPH = 'https://graph.facebook.com/v21.0';
export const PIXEL = '479379770187878';                   // Dos Búhos web pixel (Bodega portfolio)
export const VENTANA_MS = 7 * 86_400_000;                // Meta takes events up to 7 days old
export const VALOR_PERSONA = 610;                        // what a restaurant guest spends, without IVA (Parrot, Nov–Dec 2026)
const ORIGEN = { web: 'website', phone: 'phone_call' };  // where the booking was made, as Meta names it
const LOTE = 100;
const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
export const sha = async (t) => hex(await crypto.subtle.digest('SHA-256', enc.encode(t)));
const quitarAcentos = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Meta's normal form for a phone: digits with the country code. A 10-digit number is Mexican (52); Mexico's old
 *  mobile "1" after 52 goes. */
export function telefono(t) {
  let d = String(t || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 10) d = `52${d}`;
  if (d.length === 13 && d.startsWith('521')) d = `52${d.slice(3)}`;
  return d.length >= 11 && d.length <= 15 ? d : '';
}
export const correo = (t) => { const e = String(t || '').trim().toLowerCase(); return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) ? e : ''; };
const nombre = (t) => quitarAcentos(String(t || '').trim().toLowerCase()).replace(/[^a-zñ]/g, '');

async function datosPersona(g) {
  const u = {}, e = correo(g.email), p = telefono(g.phone), fn = nombre(g.first_name), ln = nombre(g.last_name);
  if (e) u.em = [await sha(e)];
  if (p) u.ph = [await sha(p)];
  if (fn) u.fn = [await sha(fn)];
  if (ln) u.ln = [await sha(ln)];
  return u.em || u.ph ? u : null;                        // a name alone does not match anyone
}

/** The events one reservation can send: the booking ("Schedule") and, once seated or done, the visit ("Purchase"). */
export async function eventosDe(r, g) {
  const user = await datosPersona(g);
  if (!user) return [];
  const personas = Math.max(1, Number(r.party_size) || 1), valor = personas * VALOR_PERSONA;
  const out = [];
  if (r.created_at && ORIGEN[r.origin] && r.status !== 'cancelled') {
    out.push({ event_name: 'Schedule', event_time: Math.floor(r.created_at / 1000), event_id: `${r.confirmation_id}-reserva`, action_source: ORIGEN[r.origin],
      ...(r.origin === 'web' ? { event_source_url: 'https://dosbuhos.com/' } : {}),
      user_data: user, custom_data: { currency: 'MXN', value: valor, num_items: personas, content_name: 'Reservación' } });
  }
  const vino = r.status === 'completed' || r.seated_at || r.arrived_at;
  if (vino) {
    const en = r.done_at || r.seated_at || r.arrived_at || r.scheduled_at;
    const total = r.pos_total_minor ? Math.round(r.pos_total_minor / 116) : valor;   // the check without IVA, when OpenTable matched one
    out.push({ event_name: 'Purchase', event_time: Math.floor(en / 1000), event_id: `${r.confirmation_id}-visita`, action_source: 'physical_store',
      user_data: user, custom_data: { currency: 'MXN', value: total, num_items: personas, content_name: 'Visita' } });
  }
  return out;
}

export async function enviarConversiones(env, ahora = Date.now(), { fetchFn = fetch } = {}) {
  // Off until tested: with the token it sends only to Test events (META_TEST_EVENT_CODE) or, once checked there, for
  // real (META_CAPI_ACTIVO = "1").
  if (!env.META_CAPI_TOKEN || !env.GROWTH || !(env.META_TEST_EVENT_CODE || env.META_CAPI_ACTIVO === '1')) return { ok: true, enviados: 0, apagado: true };
  const desde = ahora - VENTANA_MS + 3_600_000;           // an hour of margin before Meta's limit
  const reservas = (await env.GROWTH.prepare(`SELECT confirmation_id, created_at, scheduled_at, party_size, origin, status, arrived_at, seated_at, done_at, pos_total_minor
    FROM ot_reservations WHERE (created_at >= ?1 OR scheduled_at >= ?1) AND scheduled_at <= ?2`).bind(desde, ahora + 120 * 86_400_000).all()).results || [];
  if (!reservas.length) return { ok: true, enviados: 0 };
  // What test mode sent does not count as sent once the real sending starts.
  const prueba = env.META_TEST_EVENT_CODE ? 1 : 0;
  const ya = new Set(((await env.DB.prepare('SELECT evento_id FROM meta_conversiones WHERE enviado_at >= ? AND prueba = ?').bind(ahora - 2 * VENTANA_MS, prueba).all()).results || []).map((x) => x.evento_id));
  const eventos = [];
  let sinDatos = 0;
  for (const r of reservas) {
    const g = await env.DB.prepare('SELECT first_name, last_name, email, phone FROM guests WHERE confirmation_id = ?').bind(r.confirmation_id).first();
    if (!g) { sinDatos++; continue; }
    for (const e of await eventosDe(r, g)) if (!ya.has(e.event_id) && e.event_time * 1000 >= desde && e.event_time * 1000 <= ahora) eventos.push(e);
  }
  let enviados = 0;
  for (let i = 0; i < eventos.length; i += LOTE) {
    const lote = eventos.slice(i, i + LOTE);
    const cuerpo = { data: lote, access_token: env.META_CAPI_TOKEN, ...(env.META_TEST_EVENT_CODE ? { test_event_code: env.META_TEST_EVENT_CODE } : {}) };
    const res = await fetchFn(`${GRAPH}/${env.META_PIXEL_ID || PIXEL}/events`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      // Meta's message only, never the request (it holds the token).
      const error = `Meta ${res.status}: ${String(j?.error?.message || '').slice(0, 200)}`;
      await guardarEstado(env, ahora, error);
      return { ok: false, enviados, error };
    }
    await env.DB.batch(lote.map((e) => env.DB.prepare('INSERT INTO meta_conversiones (evento_id, evento, enviado_at, prueba) VALUES (?, ?, ?, ?) ON CONFLICT(evento_id) DO UPDATE SET enviado_at = excluded.enviado_at, prueba = excluded.prueba').bind(e.event_id, e.event_name, ahora, prueba)));
    enviados += lote.length;
  }
  await guardarEstado(env, ahora, '');
  return { ok: true, enviados, sinDatos };
}

async function guardarEstado(env, ahora, error) {
  await env.DB.prepare(`INSERT INTO meta_conversiones_estado (id, ultimo_at, ok_at, error) VALUES (1, ?1, ?2, ?3)
    ON CONFLICT(id) DO UPDATE SET ultimo_at = ?1, ok_at = COALESCE(?2, ok_at), error = ?3`).bind(ahora, error ? null : ahora, error).run();
}
