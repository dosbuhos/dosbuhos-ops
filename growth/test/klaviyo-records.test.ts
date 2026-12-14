// OpenTable reservations through Klaviyo's Reservation records: what is kept from a record, how a record finds the
// row it belongs to (an OpenTable confirmation, a Guest Center import) or adds one, and how the walk through the list
// resumes. Every reservation here is made up.
import { describe, it, expect } from 'vitest';
import { parseRecord, recordId, syncKlaviyoRecords, RECORDS_STATE } from '../src/connectors/klaviyo-records.ts';
import { syncKlaviyoReservations } from '../src/connectors/klaviyo-reservations.ts';
import { sqliteD1 } from './helpers.ts';

const TZ = 'America/Mexico_City';
const NOW = Date.UTC(2026, 11, 14, 21, 0);
const RID = '1258120';
const rec = (over: Record<string, unknown> = {}) => ({
  id: '1258120-6b20291f621f39e505f56854', ScheduledTime: '2026-12-19T20:00:00Z', RestaurantLocation: 'Restaurante de prueba', State: 'NotConfirmed', PartySize: 2,
  TableNumber: ['ARC3'], Origin: 'Web', CreatedDate: '2026-12-14T17:36:30Z', ArrivedTime: null, SeatedTime: null, DoneTime: null,
  GuestRequest: 'Alergia inventada', VenueNotes: 'Nota inventada', ProfileEmail: 'persona@inventada.mx', ProfilePhone: '+520000000000', RestaurantID: RID, ...over,
});

describe('what is kept from a Reservation record', () => {
  it('keeps the booking facts and nothing about the guest', () => {
    const r = parseRecord(rec(), RID)!;
    expect(r).toEqual({ ref: '1258120-6b20291f621f39e505f56854', status: 'created', createdAt: Date.parse('2026-12-14T17:36:30Z'), scheduledAt: Date.parse('2026-12-19T20:00:00Z'), partySize: 2, origin: 'web', tableName: 'ARC3', arrivedAt: null, seatedAt: null, doneAt: null });
    const out = JSON.stringify(r);
    for (const secret of ['inventad', 'Alergia', 'Nota', '+5200']) expect(out).not.toContain(secret);
  });
  it('maps OpenTable states, walk-ins and phone, and refuses other restaurants', () => {
    expect(parseRecord(rec({ State: 'AssumedDone', Origin: 'Walk-in' }), RID)).toMatchObject({ status: 'completed', origin: 'walk-in' });
    expect(parseRecord(rec({ State: 'NoShow', Origin: 'Phone', TableNumber: ['Pir2', 'M1'] }), RID)).toMatchObject({ status: 'no_show', origin: 'phone', tableName: 'PIR2+M1' });
    expect(parseRecord(rec({ State: 'Seated' }), RID)!.status).toBeNull();
    expect(parseRecord(rec({ RestaurantID: '999' }), RID)).toBeNull();
    expect(parseRecord(rec({ id: 'nope' }), RID)).toBeNull();
    expect(recordId('1258120-F72B9697-F052-419F-8821-BBAF875926C5')).toBe('ko-f72b9697-f052-419f-8821-bbaf875926c5');
  });
});

/** A fake Klaviyo: the object types list, and the records in pages of `size` with a cursor. */
function klaviyo(records: Record<string, unknown>[], size = 2) {
  const calls: string[] = [];
  const fetchFn = (async (url: string) => {
    calls.push(url);
    const u = new URL(url);
    if (u.pathname === '/api/object-types/') return new Response(JSON.stringify({ data: [{ type: 'object-type', id: '01M82AJXGJCXN72RH7VNFM8QK9', attributes: { title: 'Reservation' } }] }));
    const start = Number(u.searchParams.get('page[cursor]') ?? 0);
    const next = start + size < records.length ? `https://a.klaviyo.com/api/object-types/x/object-records/?page%5Bcursor%5D=${start + size}` : null;
    return new Response(JSON.stringify({ data: records.slice(start, start + size).map(p => ({ type: 'object-record', id: `x:::${p.id}`, attributes: { record_properties: p } })), links: { next } }));
  }) as unknown as typeof fetch;
  return { fetchFn, calls };
}
const run = (d1: D1Database, k: ReturnType<typeof klaviyo>, maxPages = 10) => syncKlaviyoRecords(d1, 'pk_test', NOW, TZ, { restaurantId: RID, fetchFn: k.fetchFn, maxPages, sleep: async () => {} });
const rows = (db: import('node:sqlite').DatabaseSync) => db.prepare('SELECT confirmation_id, kv_ref, service_date, party_size, origin, status, table_name FROM ot_reservations ORDER BY confirmation_id').all();

describe('bringing the records into ot_reservations', () => {
  it('adds walk-ins and phone bookings no event ever announced, as ko- rows', async () => {
    const { db, d1 } = sqliteD1();
    await run(d1, klaviyo([rec({ id: '1258120-AAAA1111-0000', Origin: 'Walk-in', State: 'Done', PartySize: 4, CreatedDate: '2026-12-12T20:22:35Z', ScheduledTime: '2026-12-12T20:22:35Z', TableNumber: ['M2'] }),
      rec({ id: '1258120-bbbb2222-0000', Origin: 'Phone', PartySize: 6, CreatedDate: '2026-12-11T14:05:04Z', ScheduledTime: '2027-01-02T20:00:00Z', TableNumber: ['REC4'] })]));
    expect(rows(db)).toEqual([
      { confirmation_id: 'ko-aaaa1111-0000', kv_ref: '1258120-AAAA1111-0000', service_date: '2026-12-12', party_size: 4, origin: 'walk-in', status: 'completed', table_name: 'M2' },
      { confirmation_id: 'ko-bbbb2222-0000', kv_ref: '1258120-bbbb2222-0000', service_date: '2027-01-02', party_size: 6, origin: 'phone', status: 'created', table_name: 'REC4' },
    ]);
  });

  it('moves an OpenTable booking to the date the guest changed it to, without adding a row', async () => {
    const { db, d1 } = sqliteD1();
    db.prepare("INSERT INTO ot_reservations (confirmation_id, created_at, created_date, scheduled_at, service_date, party_size, origin, status, status_rank, status_at, table_name, updated_at) VALUES ('929', ?, '2026-12-14', ?, '2026-12-16', 2, 'web', 'created', 1, 1, 'ARC1', 1)")
      .run(Date.parse('2026-12-14T17:36:30Z'), Date.parse('2026-12-16T20:00:00Z'));
    await run(d1, klaviyo([rec()]));
    expect(rows(db)).toEqual([{ confirmation_id: '929', kv_ref: '1258120-6b20291f621f39e505f56854', service_date: '2026-12-19', party_size: 2, origin: 'web', status: 'created', table_name: 'ARC3' }]);
    // A second lap changes nothing.
    const before = db.prepare('SELECT updated_at FROM ot_reservations').get();
    await run(d1, klaviyo([rec()]));
    expect(db.prepare('SELECT updated_at FROM ot_reservations').get()).toEqual(before);
  });

  it('takes over a Guest Center row (minute precision) instead of counting the booking twice', async () => {
    const { db, d1 } = sqliteD1();
    db.prepare("INSERT INTO ot_reservations (confirmation_id, created_at, created_date, scheduled_at, service_date, party_size, origin, status, status_rank, status_at, table_name, updated_at, booking_source) VALUES ('gc-abc', ?, '2026-12-12', ?, '2026-12-12', 4, 'walk-in', 'completed', 3, 1, 'M2', 1, 'walkin')")
      .run(Date.parse('2026-12-12T20:22:00Z'), Date.parse('2026-12-12T20:22:00Z'));
    await run(d1, klaviyo([rec({ id: '1258120-AAAA1111-0000', Origin: 'Walk-in', State: 'Done', PartySize: 4, CreatedDate: '2026-12-12T20:22:35Z', ScheduledTime: '2026-12-12T20:22:35Z', TableNumber: ['M2'] })]));
    expect(rows(db)).toEqual([{ confirmation_id: 'gc-abc', kv_ref: '1258120-AAAA1111-0000', service_date: '2026-12-12', party_size: 4, origin: 'walk-in', status: 'completed', table_name: 'M2' }]);
  });

  it('also takes over a Guest Center row from an export with no creation time, on time, party and table', async () => {
    const { db, d1 } = sqliteD1();
    const ins = db.prepare("INSERT INTO ot_reservations (confirmation_id, created_at, created_date, scheduled_at, service_date, party_size, origin, status, status_rank, status_at, table_name, updated_at) VALUES (?, NULL, NULL, ?, '2026-12-20', 10, 'phone', 'created', 1, 1, ?, 1)");
    ins.run('gc-q1', Date.parse('2026-12-20T20:00:00Z'), 'M8'); ins.run('gc-q2', Date.parse('2026-12-20T19:00:00Z'), 'REC4');
    await run(d1, klaviyo([rec({ id: '1258120-aaaa0001-0000', Origin: 'Phone', PartySize: 10, ScheduledTime: '2026-12-20T20:00:00Z', TableNumber: ['M8'], CreatedDate: '2026-11-29T16:27:13Z' }),
      rec({ id: '1258120-aaaa0002-0000', Origin: 'Phone', PartySize: 10, ScheduledTime: '2026-12-20T19:00:00Z', TableNumber: ['REC4'], CreatedDate: '2026-11-29T16:25:44Z' })]));
    expect(rows(db).map(r => [r.confirmation_id, r.kv_ref])).toEqual([['gc-q1', '1258120-aaaa0001-0000'], ['gc-q2', '1258120-aaaa0002-0000']]);
  });

  it('gives way to the confirmation number when the booking event arrives later', async () => {
    const { db, d1 } = sqliteD1();
    await run(d1, klaviyo([rec({ Origin: 'Phone' })]));
    expect(rows(db).map(r => r.confirmation_id)).toEqual(['ko-6b20291f621f39e505f56854']);
    db.prepare("INSERT INTO klaviyo_sync_state (metric, metric_id, cursor, done, updated_at) VALUES ('Created Reservation', 'CRE', NULL, 0, 0)").run();
    const ev = { datetime: '2026-12-14T17:36:30Z', p: { 'Confirmation ID': 929, 'Created Date': '2026-12-14T17:36:30Z', 'Scheduled Time': '2026-12-16T20:00:00Z', 'Party Size': 2, 'Table Number': ['ARC1'], 'Reservation Origin': 'Phone', 'Restaurant ID': 1258120, $event_id: '1258120-6b20291f621f39e505f56854' } };
    const fetchFn = (async (url: string) => {
      const u = new URL(url);
      if (u.pathname === '/api/metrics/') return new Response(JSON.stringify({ data: [{ type: 'metric', id: 'CRE', attributes: { name: 'Created Reservation', integration: { name: 'OpenTable' } } }], links: { next: null } }));
      return new Response(JSON.stringify({ data: /CRE/.test(u.searchParams.get('filter') ?? '') ? [{ id: 'e1', attributes: { datetime: ev.datetime, event_properties: ev.p } }] : [], links: { next: null } }));
    }) as unknown as typeof fetch;
    await syncKlaviyoReservations(d1, 'pk_test', NOW, TZ, { restaurantId: RID, fetchFn });
    expect(rows(db).map(r => [r.confirmation_id, r.kv_ref])).toEqual([['929', '1258120-6b20291f621f39e505f56854']]);
    // The next lap of records keeps that row current (the guest moved it to the 19th).
    await run(d1, klaviyo([rec({ Origin: 'Phone' })]));
    expect(rows(db)).toEqual([{ confirmation_id: '929', kv_ref: '1258120-6b20291f621f39e505f56854', service_date: '2026-12-19', party_size: 2, origin: 'phone', status: 'created', table_name: 'ARC3' }]);
  });

  it('walks the list a few pages per run and starts over after the last page', async () => {
    const { db, d1 } = sqliteD1();
    const list = [1, 2, 3, 4, 5].map(i => rec({ id: `1258120-cafe000${i}-0000`, CreatedDate: `2026-12-0${i}T15:00:00Z`, ScheduledTime: `2026-12-1${i}T20:00:00Z` }));
    const k = klaviyo(list, 2);
    const a = await run(d1, k, 2);
    expect(a).toMatchObject({ ready: true, records: 4, lapDone: false });
    const b = await run(d1, k, 2);
    expect(b).toMatchObject({ records: 1, lapDone: true });
    expect(db.prepare('SELECT COUNT(*) AS n FROM ot_reservations').get()).toEqual({ n: 5 });
    expect(db.prepare('SELECT cursor, done FROM klaviyo_sync_state WHERE metric = ?').get(RECORDS_STATE)).toEqual({ cursor: null, done: 1 });
    expect(k.calls.filter(c => c.includes('/object-types/') && !c.includes('object-records')).length).toBe(1);   // the type id is looked up once
  });
});
