// What OpenTable holds about each booking beyond the guest's name, kept in this app's guests table: what the guest asked
// for, the host's notes on the visit, the occasion, and the phone or email when no event ever brought them. They come
// from Klaviyo's Reservation records through the growth Worker's KlaviyoGuests entrypoint (records()), which holds the
// key; nothing here talks to Klaviyo. Unlike the events (huespedes.js) the records cover every booking, phone bookings
// with no contact and walk-ins included, and each one is the booking as it stands now. Klaviyo cannot filter or sort
// them, so a lap walks the whole list (100 records a page), on the quarter-hour cron.
//
// A record says which booking it is through its id (ot_reservations.kv_ref in growth). The rules:
//   - A booking that is not a walk-in always gets a row here, even an empty one: "OpenTable has no phone for this guest"
//     is something the host must see, and it is not the same as "not read yet".
//   - The record is the booking as it stands: the request, the notes and the occasion follow it, also when someone
//     removes them. The exception is a booking that came through a Guest Center import (gc-): the import wrote its
//     notes, so an empty record never erases them.
//   - Phone and email only fill what is missing: what the events brought, or what the host typed, stays.
//   - Names never come from here: a record has none.
import { fechaLocal } from './fechas.js';

/** The row in guest_sync that remembers how far the walk through the records got. */
export const ESTADO = '__registros__';

const texto = (v, max) => (typeof v === 'string' ? v : '').replace(/\s+/g, ' ').trim().slice(0, max);
/** OpenTable's occasion tags arrive in English; the staff read them as Guest Center shows them. Any other tag stays as
 *  it was typed. */
const OCASIONES = [[/^birthday$/i, 'Cumpleaños'], [/^anniversary$/i, 'Aniversario'], [/^date(\s+night)?$/i, 'Noche de cita'],
  [/^business(\s+(meal|lunch|dinner))?$/i, 'Comida de negocios'], [/^(special\s+occasion|celebration)$/i, 'Ocasión especial']];
export const ocasionDe = (tags) => [...new Set((Array.isArray(tags) ? tags : []).map((t) => texto(t, 40)).filter(Boolean)
  .map((t) => OCASIONES.find(([re]) => re.test(t))?.[1] ?? t))].join(', ').slice(0, 200);

/** What the entrypoint sent, checked again: the other Worker is ours, but what crosses a boundary is still validated. */
export function limpio(x) {
  const ref = texto(String(x?.ref ?? ''), 80);
  if (!/^[0-9]{1,12}-[A-Za-z0-9-]{6,60}$/.test(ref)) return null;
  const request = texto(x.request, 600), venue = texto(x.notes, 1000), ot = texto(x.otNotes, 600);
  // OpenTable's own note is added to the venue's when it says something else.
  const notes = [venue, ot && ot !== request && !venue.includes(ot) ? ot : ''].filter(Boolean).join(' · ');
  const email = texto(x.email, 200).toLowerCase(), phone = texto(x.phone, 40);
  return { ref, scheduledAt: Number.isFinite(Number(x.scheduledAt)) && x.scheduledAt !== null ? Number(x.scheduledAt) : null, request, notes, occasion: ocasionDe(x.tags),
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '', phone: /^\+?[0-9][0-9 ()\-.]{5,30}$/.test(phone) ? phone : '' };
}

/** What the booking's row should hold after this record, or null when nothing is to be written. `actual` is the row
 *  as it is (undefined when there is none), `id` its confirmation number, `origen` how it was booked. */
export function mezclar(actual, r, id, origen) {
  const importada = id.startsWith('gc-');
  const sigue = (nuevo, viejo) => (importada && !nuevo ? viejo || '' : nuevo);
  const fin = { email: actual?.email || r.email, phone: actual?.phone || r.phone,
    notes: sigue(r.notes, actual?.notes), occasion: sigue(r.occasion, actual?.occasion), request: sigue(r.request, actual?.request) };
  const algo = fin.email || fin.phone || fin.notes || fin.occasion || fin.request;
  if (!actual) return origen === 'walk-in' && !algo ? null : fin;
  return ['email', 'phone', 'notes', 'occasion', 'request'].some((k) => (actual[k] || '') !== fin[k]) ? fin : null;
}

// Contact is decided again in the statement: the guests read (huespedes.js) can write the same row at the same time.
const guardar = (db, id, fin, r, ahora) => db.prepare(`INSERT INTO guests (confirmation_id, first_name, last_name, email, phone, service_date, event_at, updated_at, notes, occasion, request)
    VALUES (?, '', '', ?, ?, ?, 0, ?, ?, ?, ?)
    ON CONFLICT(confirmation_id) DO UPDATE SET email = CASE WHEN guests.email <> '' THEN guests.email ELSE excluded.email END, phone = CASE WHEN guests.phone <> '' THEN guests.phone ELSE excluded.phone END,
      notes = excluded.notes, occasion = excluded.occasion, request = excluded.request, updated_at = excluded.updated_at`)
  .bind(id, fin.email, fin.phone, fechaLocal(r.scheduledAt ?? ahora), ahora, fin.notes, fin.occasion, fin.request);

/**
 * One run: up to `maxPaginas` pages of records, continuing where the last run stopped; after the last page the next run
 * starts a new lap. Returns { ok, error, registros, escritos, vuelta }.
 */
export async function sincronizarRegistros(env, ahora, { maxPaginas = 15, pausaMs = 450, dormir = (ms) => new Promise((res) => setTimeout(res, ms)) } = {}) {
  const db = env.DB;
  let registros = 0, escritos = 0, vuelta = false, error = '';
  const anotar = (cursor, hecha) => db.prepare('INSERT INTO guest_sync (metric, cursor, done, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(metric) DO UPDATE SET cursor = excluded.cursor, done = MAX(guest_sync.done, excluded.done), updated_at = excluded.updated_at')
    .bind(ESTADO, cursor, hecha ? 1 : 0, ahora);
  try {
    if (!env.GUESTS) throw new Error('Falta la conexión con Growth (binding GUESTS)');
    const s = await db.prepare('SELECT cursor FROM guest_sync WHERE metric = ?').bind(ESTADO).first();
    // Which booking each record is, and what each booking's row holds now: read once, so a record that changes nothing
    // costs no statement.
    const reservas = new Map(), actuales = new Map();
    for (const r of (await env.GROWTH.prepare('SELECT confirmation_id, kv_ref, origin FROM ot_reservations WHERE kv_ref IS NOT NULL').all()).results || []) reservas.set(r.kv_ref, r);
    for (const g of (await db.prepare('SELECT confirmation_id, email, phone, notes, occasion, request FROM guests').all()).results || []) actuales.set(g.confirmation_id, g);
    let cursor = s?.cursor || null;
    for (let i = 0; i < maxPaginas; i++) {
      if (i > 0) await dormir(pausaMs);
      let p;
      try { p = await env.GUESTS.records({ cursor }); }
      catch (e) {
        // A saved place in the list can expire: the next run starts the lap over instead of failing every time.
        if (cursor) await anotar(null, false).run();
        throw e;
      }
      if (!p || !p.ready) break;                               // growth has not found the records yet (or has no key): next run
      const lote = [];
      for (const x of Array.isArray(p.rows) ? p.rows : []) {
        registros++;
        const r = limpio(x); if (!r) continue;
        const res = reservas.get(r.ref); if (!res) continue;   // growth has not stored this booking yet: next lap
        const id = res.confirmation_id, fin = mezclar(actuales.get(id), r, id, res.origin);
        if (!fin) continue;
        lote.push(guardar(db, id, fin, r, ahora)); escritos++;
        actuales.set(id, { confirmation_id: id, ...fin });
      }
      cursor = typeof p.cursor === 'string' && p.cursor ? p.cursor : null;
      vuelta = !cursor;
      // The page and the note of how far it reached are saved together.
      lote.push(anotar(cursor, vuelta));
      for (let j = 0; j < lote.length; j += 50) await db.batch(lote.slice(j, j + 50));
      if (vuelta) break;
    }
    if (vuelta) {
      // A booking first known by its record alone (ko-) takes its confirmation number once OpenTable sends it; its
      // details were just written under that number, so the row under the old one goes.
      const vivas = new Set(((await env.GROWTH.prepare("SELECT confirmation_id FROM ot_reservations WHERE confirmation_id LIKE 'ko-%'").all()).results || []).map((r) => r.confirmation_id));
      const sobran = [...actuales.keys()].filter((id) => id.startsWith('ko-') && !vivas.has(id));
      for (let j = 0; j < sobran.length; j += 50) { const parte = sobran.slice(j, j + 50); await db.prepare(`DELETE FROM guests WHERE confirmation_id IN (${parte.map(() => '?').join(',')})`).bind(...parte).run(); }
    }
  } catch (e) {
    error = String((e && e.message) || e).slice(0, 200);
  }
  return { ok: !error, error, registros, escritos, vuelta };
}
