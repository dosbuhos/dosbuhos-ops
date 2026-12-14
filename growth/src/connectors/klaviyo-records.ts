// OpenTable reservations through Klaviyo's Reservation records (custom objects), read with the same read-only key
// (scope custom-objects:read). The reservation events (klaviyo-reservations.ts) only exist for guests with a Klaviyo
// profile and carry the booking as it was when the event fired. The records cover every booking, phone bookings with
// no guest contact and walk-ins included, and always hold its current state: date and time after a guest moves it,
// table, party size, status. Only the reservation's own facts are asked for (RECORD_FACTS): the guest's request, the
// venue's notes and the guest's email and phone are on the record too and never reach this sync
// (klaviyo-record-guests.ts hands them to Pulso only).
// API: https://developers.klaviyo.com/en/reference/get_records_for_object_type (100 a page, no filter or sort,
// 3 requests/s burst, 60/min steady), so every run walks the whole list, a page at a time, from where the last stopped.
import { localDate } from '../domain/time.ts';
import { KLAVIYO_BASE, KlaviyoError, RECORDS_STATE, type ReservationStatus } from './klaviyo-reservations.ts';

export const RECORDS_REVISION = '2026-10-15';
/** The state row in klaviyo_sync_state that remembers the object type id and how far the walk through the list got. */
export { RECORDS_STATE };
/** The only record properties this sync asks Klaviyo for. */
export const RECORD_FACTS = ['ScheduledTime', 'State', 'PartySize', 'TableNumber', 'Origin', 'CreatedDate', 'ArrivedTime', 'SeatedTime', 'DoneTime', 'RestaurantID'];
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
const REF = /^[0-9]{1,12}-[A-Za-z0-9-]{6,60}$/;

export interface RecordResource { ref: string; props: Json }
export interface RecordPage { records: RecordResource[]; next: string | null }

async function get(key: string, url: string, fetchFn: typeof fetch): Promise<{ data?: { id?: string; attributes?: Json }[]; links?: { next?: string | null } }> {
  const r = await fetchFn(url, { headers: { authorization: `Klaviyo-API-Key ${key}`, revision: RECORDS_REVISION, accept: 'application/vnd.api+json' } });
  const j = (await r.json().catch(() => null)) as { errors?: { detail?: string; title?: string }[] } | null;
  if (!r.ok) throw new KlaviyoError(r.status, `Klaviyo ${r.status}: ${j?.errors?.[0]?.detail ?? j?.errors?.[0]?.title ?? 'la solicitud falló'}`.slice(0, 200));
  return (j ?? {}) as never;
}

/** The id of the Reservation object type (it comes from the OpenTable app in Klaviyo), or null when there is none. */
export async function findReservationType(key: string, fetchFn: typeof fetch): Promise<string | null> {
  const j = await get(key, `${KLAVIYO_BASE}/object-types/`, fetchFn);
  const t = (j.data ?? []).find(d => String(d.attributes?.title ?? '').toLowerCase() === 'reservation');
  return t?.id && /^[A-Za-z0-9]{10,40}$/.test(t.id) ? t.id : null;
}

/**
 * One page of the Reservation records, each reduced to its id and the properties named: Klaviyo is asked for those
 * alone, and anything else it might send is dropped here. Klaviyo's next link is never followed as it comes: only its
 * page cursor is kept.
 */
export async function fetchRecordPage(key: string, typeId: string, props: string[], cursor: string | null, fetchFn: typeof fetch): Promise<RecordPage> {
  const url = (sparse: boolean) => {
    const p = new URLSearchParams({ 'page[size]': '100' });
    if (sparse) p.set('fields[object-record]', props.map(k => `record_properties.${k}`).join(','));
    if (cursor) p.set('page[cursor]', cursor);
    return `${KLAVIYO_BASE}/object-types/${typeId}/object-records/?${p}`;
  };
  let j;
  try { j = await get(key, url(true), fetchFn); }
  catch (e) {
    // Should Klaviyo ever refuse the list of properties, the whole record is read and only the named ones are kept.
    if (!(e instanceof KlaviyoError) || e.status !== 400) throw e;
    j = await get(key, url(false), fetchFn);
  }
  const keep = new Set(props);
  const records: RecordResource[] = [];
  for (const d of j.data ?? []) {
    const all = (d.attributes?.record_properties as Json | undefined) ?? {};
    // The record's own id ("1258120-<id>") is the part of the resource id after the object type.
    const ref = String(d.id ?? '').split(':::').pop() || String(all.id ?? '');
    if (REF.test(ref)) records.push({ ref, props: Object.fromEntries(Object.entries(all).filter(([k]) => keep.has(k))) });
  }
  const next = typeof j.links?.next === 'string' && j.links.next.startsWith(`${KLAVIYO_BASE}/`) ? new URL(j.links.next).searchParams.get('page[cursor]') : null;
  return { records, next: next || null };
}

export interface RecordRow {
  ref: string; status: ReservationStatus | null; createdAt: number | null; scheduledAt: number | null; partySize: number | null;
  origin: string; tableName: string; arrivedAt: number | null; seatedAt: number | null; doneAt: number | null;
}

/** One Reservation record → the reservation facts in it. Null when it is not usable or belongs to another restaurant. */
export function parseRecord(props: Json | null | undefined, restaurantId?: string, id?: string): RecordRow | null {
  if (!props) return null;
  const ref = String(id ?? props.id ?? '').trim();
  if (!REF.test(ref)) return null;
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

/** Brings the row that carries the record's ref up to date. The record is the current state, so it wins over what the
 *  events said; the row is only written when something actually changed. */
function updateStatement(db: D1Database, r: RecordRow, tz: string, now: number): D1PreparedStatement {
  const service = r.scheduledAt === null ? null : localDate(r.scheduledAt, tz);
  return db.prepare(
    `UPDATE ot_reservations SET scheduled_at = COALESCE(?2, scheduled_at), service_date = COALESCE(?3, service_date), party_size = COALESCE(?4, party_size),
       origin = CASE WHEN ?5 <> '' THEN ?5 ELSE origin END, table_name = CASE WHEN ?6 <> '' THEN ?6 ELSE table_name END,
       status = COALESCE(?7, status), status_rank = COALESCE(?8, status_rank), status_at = CASE WHEN ?7 IS NOT NULL AND ?7 IS NOT status THEN ?12 ELSE status_at END,
       arrived_at = COALESCE(?9, arrived_at), seated_at = COALESCE(?10, seated_at), done_at = COALESCE(?11, done_at), updated_at = ?12
     WHERE kv_ref = ?1 AND (scheduled_at IS NOT COALESCE(?2, scheduled_at) OR party_size IS NOT COALESCE(?4, party_size)
       OR (?5 <> '' AND origin IS NOT ?5) OR (?6 <> '' AND table_name IS NOT ?6) OR (?7 IS NOT NULL AND status IS NOT ?7)
       OR arrived_at IS NOT COALESCE(?9, arrived_at) OR seated_at IS NOT COALESCE(?10, seated_at) OR done_at IS NOT COALESCE(?11, done_at))`)
    .bind(r.ref, r.scheduledAt, service, r.partySize, r.origin, r.tableName, r.status, r.status ? RANK[r.status] : null, r.arrivedAt, r.seatedAt, r.doneAt, now);
}

/**
 * The statements that bring a record no row carries the ref of yet into ot_reservations, in order:
 * 1. Find the row it belongs to: an OpenTable confirmation (from the events) made at the same second, or a row from a
 *    Guest Center export (gc-, minute precision) with the same party size booked for the same time (walk-ins: seated
 *    within a minute of that) and made within a minute. Older exports had no creation time: such a row matches on time
 *    and party alone, and on the table when both have one.
 * 2. Update that row from the record.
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
  out.push(updateStatement(db, r, tz, now));
  const status = r.status;
  out.push(db.prepare(
    `INSERT INTO ot_reservations (confirmation_id, kv_ref, created_at, created_date, scheduled_at, service_date, party_size, origin, status, status_rank, status_at, table_name, arrived_at, seated_at, done_at, updated_at)
     SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16
     WHERE NOT EXISTS (SELECT 1 FROM ot_reservations WHERE kv_ref = ?2) ON CONFLICT(confirmation_id) DO NOTHING`)
    .bind(recordId(r.ref), r.ref, r.createdAt, r.createdAt === null ? null : localDate(r.createdAt, tz), r.scheduledAt, r.scheduledAt === null ? null : localDate(r.scheduledAt, tz), r.partySize, r.origin,
      status ?? 'created', status ? RANK[status] : 1, now, r.tableName, r.arrivedAt, r.seatedAt, r.doneAt, now));
  return out;
}

interface State { metric_id: string | null; cursor: string | null; done: number; updated_at: number }
/** What a row tied to a record holds now: read once per run, so a record that changes nothing costs no statement. */
interface Known { kv_ref: string; scheduled_at: number | null; party_size: number | null; origin: string; table_name: string; status: string; arrived_at: number | null; seated_at: number | null; done_at: number | null }
const differs = (k: Known, r: RecordRow) =>
  (r.scheduledAt !== null && r.scheduledAt !== k.scheduled_at) || (r.partySize !== null && r.partySize !== k.party_size) || (r.origin !== '' && r.origin !== k.origin)
  || (r.tableName !== '' && r.tableName !== k.table_name) || (r.status !== null && r.status !== k.status)
  || (r.arrivedAt !== null && r.arrivedAt !== k.arrived_at) || (r.seatedAt !== null && r.seatedAt !== k.seated_at) || (r.doneAt !== null && r.doneAt !== k.done_at);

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
    // The Reservation object type's id is looked up once and kept.
    pages++;
    const id = await findReservationType(key, fetchFn);
    if (!id) return { ready: false, pages, records: 0, written: 0, lapDone: false };
    s = { metric_id: id, cursor: null, done: 0, updated_at: now };
    await db.prepare('INSERT INTO klaviyo_sync_state (metric, metric_id, cursor, done, updated_at) VALUES (?, ?, NULL, 0, ?) ON CONFLICT(metric) DO UPDATE SET metric_id = excluded.metric_id, updated_at = excluded.updated_at')
      .bind(RECORDS_STATE, id, now).run();
  }
  const known = new Map<string, Known>();
  for (const k of (await db.prepare('SELECT kv_ref, scheduled_at, party_size, origin, table_name, status, arrived_at, seated_at, done_at FROM ot_reservations WHERE kv_ref IS NOT NULL').all<Known>()).results) known.set(k.kv_ref, k);
  let cursor = s.cursor, records = 0, written = 0, lapDone = false;
  for (let page = 0; page < maxPages; page++) {
    if (pages > 0) await sleep(gapMs);
    pages++;
    let p: RecordPage;
    try { p = await fetchRecordPage(key, s.metric_id!, RECORD_FACTS, cursor, fetchFn); }
    catch (e) {
      // A saved cursor can expire: start the lap over instead of failing every run.
      if (cursor && e instanceof KlaviyoError && e.status === 400) { cursor = null; continue; }
      throw e;
    }
    const stmts: D1PreparedStatement[] = [];
    for (const d of p.records) {
      records++;
      const row = parseRecord(d.props, opts.restaurantId, d.ref);
      if (!row) continue;
      const have = known.get(row.ref);
      if (!have) {
        stmts.push(...recordStatements(db, row, tz, now));
        known.set(row.ref, { kv_ref: row.ref, scheduled_at: row.scheduledAt, party_size: row.partySize, origin: row.origin, table_name: row.tableName, status: row.status ?? 'created', arrived_at: row.arrivedAt, seated_at: row.seatedAt, done_at: row.doneAt });
      } else if (differs(have, row)) {
        stmts.push(updateStatement(db, row, tz, now));
        Object.assign(have, { scheduled_at: row.scheduledAt ?? have.scheduled_at, party_size: row.partySize ?? have.party_size, origin: row.origin || have.origin, table_name: row.tableName || have.table_name,
          status: row.status ?? have.status, arrived_at: row.arrivedAt ?? have.arrived_at, seated_at: row.seatedAt ?? have.seated_at, done_at: row.doneAt ?? have.done_at });
      }
    }
    cursor = p.next; lapDone = !cursor;
    // The page and the note of how far it reached are saved together (the note is not counted as a change).
    const changes = stmts.length;
    stmts.push(db.prepare('UPDATE klaviyo_sync_state SET cursor = ?, done = CASE WHEN ? THEN 1 ELSE done END, updated_at = ? WHERE metric = ?').bind(cursor, lapDone ? 1 : 0, now, RECORDS_STATE));
    for (let i = 0; i < stmts.length; i += 60) {
      const res = await db.batch(stmts.slice(i, i + 60));
      res.forEach((x, j) => { if (i + j < changes) written += Number(x.meta?.changes ?? 0); });
    }
    if (lapDone) break;
  }
  return { ready: true, pages, records, written, lapDone };
}
