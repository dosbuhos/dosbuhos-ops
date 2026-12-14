// What OpenTable holds about a booking beyond its facts, read from Klaviyo's Reservation records for the Reservaciones
// app (Pulso): what the guest asked for, the venue's own notes on the visit, the occasion tags, and the guest's email
// and phone. The floor staff need them (an allergy, a birthday, "no cobrar aquí") and the events never carried them for
// bookings without a Klaviyo profile. Growth Terminal neither stores nor shows any of it: like the names
// (klaviyo-guests.ts) the rows go straight out through the KlaviyoGuests entrypoint (src/guests.ts) to the one Worker
// that binds it, and the key stays here. Read-only (scope custom-objects:read).
import { KlaviyoError } from './klaviyo-reservations.ts';
import { RECORDS_STATE, fetchRecordPage } from './klaviyo-records.ts';
import { text, emailOf, phoneOf } from './klaviyo-guests.ts';

/** The only record properties ever asked for here. */
export const RECORD_GUEST_PROPS = ['ScheduledTime', 'GuestRequest', 'VenueNotes', 'OpenTableNotes', 'VisitTags', 'ProfileEmail', 'ProfilePhone', 'RestaurantID'];

export interface RecordGuestRow {
  ref: string;                 // the record's id; ot_reservations.kv_ref says which reservation it is
  scheduledAt: number | null;
  request: string;             // what the guest wrote when booking
  notes: string;               // the venue's notes on the visit
  otNotes: string;             // OpenTable's own notes, when it has any
  tags: string[];              // occasion tags (Birthday, Anniversary ...), as OpenTable sends them
  email: string; phone: string;
}
/** `cursor` is the one the previous page returned. */
export interface RecordGuestQuery { cursor?: string | null }
export interface RecordGuestPage {
  ready: boolean;              // false until the reservations sync has found the Reservation object type, or with no key
  rows: RecordGuestRow[];
  records: number;             // records on this page, of this restaurant or not
  cursor: string | null;       // null on the last page
}
export const RECORDS_NOT_READY: RecordGuestPage = { ready: false, rows: [], records: 0, cursor: null };

type Json = Record<string, unknown>;
const time = (v: unknown): number | null => { const t = typeof v === 'string' ? Date.parse(v) : NaN; return Number.isFinite(t) && t > Date.UTC(2015, 0, 1) && t < Date.UTC(2100, 0, 1) ? t : null; };

/** One page of the Reservation records, each reduced to what the guest asked, the notes, the tags and the contact. */
export async function readRecordGuests(db: D1Database, key: string, q: RecordGuestQuery, opts: { restaurantId?: string; fetchFn?: typeof fetch } = {}): Promise<RecordGuestPage> {
  // The reservations sync has already found the object type's id; until it has, there is nothing to read.
  const known = await db.prepare('SELECT metric_id FROM klaviyo_sync_state WHERE metric = ?').bind(RECORDS_STATE).first<{ metric_id: string | null }>();
  const typeId = known?.metric_id ?? '';
  if (!/^[A-Za-z0-9]{10,40}$/.test(typeId)) return RECORDS_NOT_READY;
  // Only the page cursor is taken from the caller: the address and the properties are always the ones above.
  let cursor: string | null = null;
  if (q?.cursor !== undefined && q.cursor !== null) {
    if (typeof q.cursor !== 'string' || !q.cursor || q.cursor.length > 2000) throw new KlaviyoError(400, 'Cursor inválido');
    cursor = q.cursor;
  }
  const p = await fetchRecordPage(key, typeId, RECORD_GUEST_PROPS, cursor, opts.fetchFn ?? fetch);
  const rows: RecordGuestRow[] = [];
  for (const d of p.records) {
    const a: Json = d.props;
    const rid = a.RestaurantID ?? d.ref.split('-')[0];
    if (opts.restaurantId && String(rid) !== opts.restaurantId) continue;
    const tags = (Array.isArray(a.VisitTags) ? a.VisitTags : []).map(t => text(t, 40)).filter(Boolean).slice(0, 8);
    rows.push({ ref: d.ref, scheduledAt: time(a.ScheduledTime), request: text(a.GuestRequest, 600), notes: text(a.VenueNotes, 1000), otNotes: text(a.OpenTableNotes, 600), tags, email: emailOf(a.ProfileEmail), phone: phoneOf(a.ProfilePhone) });
  }
  return { ready: true, rows, records: p.records.length, cursor: p.next };
}
