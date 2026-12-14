// OpenTable reservations through Klaviyo's Reservation records (custom objects), read with the same read-only key
// (scope custom-objects:read). The reservation events (klaviyo-reservations.ts) only exist for guests with a Klaviyo
// profile and carry the booking as it was when the event fired. The records cover every booking, phone bookings with
// no guest contact and walk-ins included, and always hold its current state: date and time after a guest moves it,
// table, party size, status. Only the reservation's own facts are kept, as with the events: no notes, no requests,
// no email or phone.
// API: https://developers.klaviyo.com/en/reference/get_records_for_object_type (100 a page, no filter or sort,
// 3 requests/s burst, 60/min steady), so every run walks the whole list, a page at a time, from where the last stopped.
import { localDate } from '../domain/time.ts';
import { KLAVIYO_BASE, KlaviyoError, type ReservationStatus } from './klaviyo-reservations.ts';

export const RECORDS_REVISION = '2026-10-15';
/** The state row in klaviyo_sync_state that remembers the object type id and how far the walk through the list got. */
export const RECORDS_STATE = '__reservation_records__';
const RANK: Record<ReservationStatus, number> = { created: 1, confirmed: 2, completed: 3, cancelled: 3, no_show: 3 };
/** OpenTable's states → ours. A state not listed here (Arrived, Seated, PartiallySeated ...) leaves the status alone. */
const STATE: Record<string, ReservationStatus> = {
  notconfirmed: 'created', pending: 'created', confirmed: 'confirmed', reconfirmed: 'confirmed',
  done: 'completed', assumeddone: 'completed', assumedseated: 'completed', finished: 'completed',
  cancelled: 'cancelled', canceled: 'cancelled', noshow: 'no_show',
};
const ORIGIN: Record<string, string> = { web: 'web', phone: 'phone', 'walk-in': 'walk-in', 'walk in': 'walk-in', walkin: 'walk-in' };

type Json = Record<string, unknown>;
const time = (v: unknown): number | null => { const t = typeof v === 'string' ? Date.parse(v) : NaN; return Number.isFinite(t) && t > Date.UTC(2015, 0, 1) && t < Date.UTC(2100, 0, 1) ? t : null; };

export interface RecordRow {
  ref: string; status: ReservationStatus | null; createdAt: number | null; scheduledAt: number | null; partySize: number | null;
  origin: string; tableName: string; arrivedAt: number | null; seatedAt: number | null; doneAt: number | null;
}

/** One Reservation record → the reservation facts in it. Null when it is not usable or belongs to another restaurant. */
export function parseRecord(props: Json | null | undefined, restaurantId?: string): RecordRow | null {
  if (!props) return null;
  const ref = String(props.id ?? '').trim();
  if (!/^[0-9]{1,12}-[A-Za-z0-9-]{6,60}$/.test(ref)) return null;
  const rid = props.RestaurantID ?? ref.split('-')[0];
  if (restaurantId && String(rid) !== restaurantId) return null;
  const tables = (Array.isArray(props.TableNumber) ? props.TableNumber : [props.TableNumber]).map(t => String(t ?? '').trim().toUpperCase()).filter(t => /^[\p{L}\p{N} ._-]{1,12}$/u.test(t));
  const party = Math.round(Number(props.PartySize));
  return {
    ref, status: STATE[String(props.State ?? '').replace(/[\s_-]/g, '').toLowerCase()] ?? null,
    createdAt: time(props.CreatedDate), scheduledAt: time(props.ScheduledTime),
    partySize: Number.isFinite(party) && party >= 1 && party <= 500 ? party : null,
    origin: ORIGIN[String(props.Origin ?? '').trim().toLowerCase()] ?? '',
    tableName: tables.slice(0, 4).join('+'),
    arrivedAt: time(props.ArrivedTime), seatedAt: time(props.SeatedTime), doneAt: time(props.DoneTime),
  };
}

/** The confirmation number used for a booking known only through its record. */
export const recordId = (ref: string) => `ko-${ref.slice(ref.indexOf('-') + 1).toLowerCase()}`.slice(0, 40);

/**
 * The statements that bring one record into ot_reservations, in order:
 * 1. Find the row it belongs to when none carries its ref yet: an OpenTable confirmation (from the events) made at the
 *    same second, or a row from a Guest Center export (gc-, minute precision) with the same party size booked for the
 *    same time (walk-ins: seated within a minute of that) and made within a minute. Older exports had no creation
 *    time: such a row matches on time and party alone, and on the table when both have one.
 * 2. Update that row from the record. The record is the current state, so it wins over what the events said, and
 *    the row is only written when something actually changed.
 * 3. If no row has the ref after that, add one as ko-<id>.
 */
export function recordStatements(db: D1Database, r: RecordRow, tz: string, now: number): D1PreparedStatement[] {
  const out: D1PreparedStatement[] = [];
  if (r.createdAt !== null) out.push(db.prepare(
    `UPDATE ot_reservations SET kv_ref = ?1 WHERE NOT EXISTS (SELECT 1 FROM ot_reservations WHERE kv_ref = ?1) AND confirmation_id = (
       SELECT confirmation_id FROM ot_reservations WHERE kv_ref IS NULL AND (
         (confirmation_id NOT LIKE 'gc-%' AND confirmation_id NOT LIKE 'ko-%' AND created_at = ?2)
         OR (confirmation_id LIKE 'gc-%' AND party_size IS ?3 AND ABS(scheduled_at - ?4) <= 60000
             AND (created_at BETWEEN ?2 - 60000 AND ?2 + 60000 OR (created_at IS NULL AND (table_name = '' OR ?5 = '' OR table_name = ?5)))))
       ORDER BY confirmation_id LIKE 'gc-%', created_at IS NULL, confirmation_id LIMIT 1)`)
    .bind(r.ref, r.createdAt, r.partySize, r.scheduledAt ?? -1, r.tableName));
  const service = r.scheduledAt === null ? null : localDate(r.scheduledAt, tz);
  const status = r.status, rank = status ? RANK[status] : null;
  out.push(db.prepare(
    `UPDATE ot_reservations SET scheduled_at = COALESCE(?2, scheduled_at), service_date = COALESCE(?3, service_date), party_size = COALESCE(?4, party_size),
       origin = CASE WHEN ?5 <> '' THEN ?5 ELSE origin END, table_name = CASE WHEN ?6 <> '' THEN ?6 ELSE table_name END,
       status = COALESCE(?7, status), status_rank = COALESCE(?8, status_rank), status_at = CASE WHEN ?7 IS NOT NULL AND ?7 IS NOT status THEN ?12 ELSE status_at END,
       arrived_at = COALESCE(?9, arrived_at), seated_at = COALESCE(?10, seated_at), done_at = COALESCE(?11, done_at), updated_at = ?12
     WHERE kv_ref = ?1 AND (scheduled_at IS NOT COALESCE(?2, scheduled_at) OR party_size IS NOT COALESCE(?4, party_size)
       OR (?5 <> '' AND origin IS NOT ?5) OR (?6 <> '' AND table_name IS NOT ?6) OR (?7 IS NOT NULL AND status IS NOT ?7)
       OR arrived_at IS NOT COALESCE(?9, arrived_at) OR seated_at IS NOT COALESCE(?10, seated_at) OR done_at IS NOT COALESCE(?11, done_at))`)
    .bind(r.ref, r.scheduledAt, service, r.partySize, r.origin, r.tableName, status, rank, r.arrivedAt, r.seatedAt, r.doneAt, now));
  out.push(db.prepare(
    `INSERT INTO ot_reservations (confirmation_id, kv_ref, created_at, created_date, scheduled_at, service_date, party_size, origin, status, status_rank, status_at, table_name, arrived_at, seated_at, done_at, updated_at)
     SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16
     WHERE NOT EXISTS (SELECT 1 FROM ot_reservations WHERE kv_ref = ?2) ON CONFLICT(confirmation_id) DO NOTHING`)
    .bind(recordId(r.ref), r.ref, r.createdAt, r.createdAt === null ? null : localDate(r.createdAt, tz), r.scheduledAt, service, r.partySize, r.origin,
      status ?? 'created', rank ?? 1, now, r.tableName, r.arrivedAt, r.seatedAt, r.doneAt, now));
  return out;
}

interface State { metric_id: string | null; cursor: string | null; done: number; updated_at: number }

async function get(key: string, url: string, fetchFn: typeof fetch): Promise<{ data?: { id?: string; attributes?: Json }[]; links?: { next?: string | null } }> {
  const r = await fetchFn(url, { headers: { authorization: `Klaviyo-API-Key ${key}`, revision: RECORDS_REVISION, accept: 'application/vnd.api+json' } });
  const j = (await r.json().catch(() => null)) as { errors?: { detail?: string; title?: string }[] } | null;
  if (!r.ok) throw new KlaviyoError(r.status, `Klaviyo ${r.status}: ${j?.errors?.[0]?.detail ?? j?.errors?.[0]?.title ?? 'la solicitud falló'}`.slice(0, 200));
  return (j ?? {}) as never;
}

export interface RecordsSyncResult { ready: boolean; pages: number; records: number; written: number; lapDone: boolean }

/**
 * One run: up to `maxPages` pages of the Reservation records, continuing from where the last run stopped; after the
 * last page the next run starts over (a full lap). Pages are spaced to stay under Klaviyo's 60 requests a minute.
 */
export async function syncKlaviyoRecords(db: D1Database, key: string, now: number, tz: string, opts: { restaurantId?: string; maxPages?: number; gapMs?: number; fetchFn?: typeof fetch; sleep?: (ms: number) => Promise<void> } = {}): Promise<RecordsSyncResult> {
  const fetchFn = opts.fetchFn ?? fetch, maxPages = opts.maxPages ?? 25, gapMs = opts.gapMs ?? 1100;
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>(res => setTimeout(res, ms)));
  let s = await db.prepare('SELECT metric_id, cursor, done, updated_at FROM klaviyo_sync_state WHERE metric = ?').bind(RECORDS_STATE).first<State>();
  let pages = 0;
  if (!s?.metric_id) {
    // The Reservation object type comes from the OpenTable app; its id is looked up once and kept.
    pages++;
    const j = await get(key, `${KLAVIYO_BASE}/object-types/`, fetchFn);
    const t = (j.data ?? []).find(d => String(d.attributes?.title ?? '').toLowerCase() === 'reservation');
    if (!t?.id || !/^[A-Za-z0-9]{10,40}$/.test(t.id)) return { ready: false, pages, records: 0, written: 0, lapDone: false };
    s = { metric_id: t.id, cursor: null, done: 0, updated_at: now };
    await db.prepare('INSERT INTO klaviyo_sync_state (metric, metric_id, cursor, done, updated_at) VALUES (?, ?, NULL, 0, ?) ON CONFLICT(metric) DO UPDATE SET metric_id = excluded.metric_id, updated_at = excluded.updated_at')
      .bind(RECORDS_STATE, t.id, now).run();
  }
  const base = `${KLAVIYO_BASE}/object-types/${s.metric_id}/object-records/?page%5Bsize%5D=100`;
  let cursor = s.cursor, records = 0, written = 0, lapDone = false;
  for (let page = 0; page < maxPages; page++) {
    if (pages > 0) await sleep(gapMs);
    pages++;
    let j;
    try { j = await get(key, cursor ? `${base}&page%5Bcursor%5D=${encodeURIComponent(cursor)}` : base, fetchFn); }
    catch (e) {
      // A saved cursor can expire: start the lap over instead of failing every run.
      if (cursor && e instanceof KlaviyoError && e.status === 400) { cursor = null; continue; }
      throw e;
    }
    const stmts: D1PreparedStatement[] = [];
    for (const d of j.data ?? []) {
      records++;
      const row = parseRecord(d.attributes?.record_properties as Json | undefined, opts.restaurantId);
      if (row) stmts.push(...recordStatements(db, row, tz, now));
    }
    // Klaviyo's next link is never followed as it comes: only its page cursor is kept.
    const next = typeof j.links?.next === 'string' && j.links.next.startsWith(`${KLAVIYO_BASE}/`) ? new URL(j.links.next).searchParams.get('page[cursor]') : null;
    cursor = next || null; lapDone = !cursor;
    stmts.push(db.prepare('UPDATE klaviyo_sync_state SET cursor = ?, done = CASE WHEN ? THEN 1 ELSE done END, updated_at = ? WHERE metric = ?').bind(cursor, lapDone ? 1 : 0, now, RECORDS_STATE));
    for (let i = 0; i < stmts.length; i += 60) {
      const res = await db.batch(stmts.slice(i, i + 60));
      for (const x of res) written += Number(x.meta?.changes ?? 0);
    }
    if (lapDone) break;
  }
  return { ready: true, pages, records, written, lapDone };
}
