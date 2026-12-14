// OpenTable reservations through Klaviyo's Reservation records: what is kept from a record, how a record finds the
// row it belongs to (an OpenTable confirmation, a Guest Center import) or adds one, and how the walk through the list
// resumes. Every reservation here is made up.
import { describe, it, expect } from 'vitest';
import { parseRecord, recordId, syncKlaviyoRecords, RECORDS_STATE, RECORD_FACTS } from '../src/connectors/klaviyo-records.ts';
import { readRecordGuests, RECORD_GUEST_PROPS } from '../src/connectors/klaviyo-record-guests.ts';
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
function klaviyo(records: Record<string, unknown>[], size = 2, opts: { refuseFields?: boolean } = {}) {
  const calls: string[] = [];
  const fetchFn = (async (url: string) => {
    calls.push(url);
    const u = new URL(url);
    if (u.pathname === '/api/object-types/') return new Response(JSON.stringify({ data: [{ type: 'object-type', id: '01M82AJXGJCXN72RH7VNFM8QK9', attributes: { title: 'Reservation' } }] }));
    if (opts.refuseFields && u.searchParams.has('fields[object-record]')) return new Response(JSON.stringify({ errors: [{ detail: 'Invalid field' }] }), { status: 400 });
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
    const moved = [{ confirmation_id: '929', kv_ref: '1258120-6b20291f621f39e505f56854', service_date: '2026-12-19', party_size: 2, origin: 'phone', status: 'created', table_name: 'ARC3' }];
    expect(rows(db)).toEqual(moved);
    // Reading the booking's old event again (every run re-reads two days) does not move it back to the 16th.
    await syncKlaviyoReservations(d1, 'pk_test', NOW + 300_000, TZ, { restaurantId: RID, fetchFn });
    expect(rows(db)).toEqual(moved);
  });

  it('keeps the visit as the record has it when the event of a visit closed by mistake is read again', async () => {
    const { db, d1 } = sqliteD1();
    // The host marked the party done 27 seconds after seating it at ARC1, then seated it again at M3: the "completed"
    // event carries the mistake, the record the real visit.
    const record = rec({ id: '1258120-6b16f433266e14d29bdf65c1', State: 'Done', PartySize: 3, ScheduledTime: '2026-12-13T19:30:00Z', CreatedDate: '2026-12-07T18:00:00Z', TableNumber: ['M3'],
      ArrivedTime: '2026-12-13T19:27:21Z', SeatedTime: '2026-12-13T19:27:21Z', DoneTime: '2026-12-13T21:31:41Z' });
    db.prepare("INSERT INTO klaviyo_sync_state (metric, metric_id, cursor, done, updated_at) VALUES ('Completed Reservation', 'COM', NULL, 0, 0)").run();
    const ev = { 'Confirmation ID': 871, 'Created Date': '2026-12-07T18:00:00Z', 'Scheduled Time': '2026-12-13T19:30:00Z', 'Party Size': 3, 'Table Number': ['ARC1'], 'Reservation Origin': 'Web', 'Restaurant ID': 1258120,
      'Arrived Time': '2026-12-13T18:43:08Z', 'Seated Time': '2026-12-13T18:43:08Z', 'Done Time': '2026-12-13T18:43:35Z', $event_id: '1258120-6b16f433266e14d29bdf65c1' };
    const fetchFn = (async (url: string) => {
      const u = new URL(url);
      if (u.pathname === '/api/metrics/') return new Response(JSON.stringify({ data: [{ type: 'metric', id: 'COM', attributes: { name: 'Completed Reservation', integration: { name: 'OpenTable' } } }], links: { next: null } }));
      return new Response(JSON.stringify({ data: /COM/.test(u.searchParams.get('filter') ?? '') ? [{ id: 'e1', attributes: { datetime: '2026-12-13T18:43:35Z', event_properties: ev } }] : [], links: { next: null } }));
    }) as unknown as typeof fetch;
    const visit = () => db.prepare('SELECT confirmation_id, table_name, arrived_at, seated_at, done_at, status FROM ot_reservations').all().map(r => ({ ...(r as object) }));
    // The event comes first and fills the row; the record then corrects it.
    await syncKlaviyoReservations(d1, 'pk_test', NOW, TZ, { restaurantId: RID, fetchFn });
    expect(visit()).toEqual([{ confirmation_id: '871', table_name: 'ARC1', arrived_at: Date.parse('2026-12-13T18:43:08Z'), seated_at: Date.parse('2026-12-13T18:43:08Z'), done_at: Date.parse('2026-12-13T18:43:35Z'), status: 'completed' }]);
    await run(d1, klaviyo([record]));
    const real = [{ confirmation_id: '871', table_name: 'M3', arrived_at: Date.parse('2026-12-13T19:27:21Z'), seated_at: Date.parse('2026-12-13T19:27:21Z'), done_at: Date.parse('2026-12-13T21:31:41Z'), status: 'completed' }];
    expect(visit()).toEqual(real);
    // Every run reads the last two days of events again: the visit stays as the record has it, and the next lap of
    // records finds nothing to put right.
    await syncKlaviyoReservations(d1, 'pk_test', NOW + 300_000, TZ, { restaurantId: RID, fetchFn });
    expect(visit()).toEqual(real);
    expect((await run(d1, klaviyo([record]))).written).toBe(0);
    // Should the records stop being read (four hours without a saved page), the events decide again, as before.
    await syncKlaviyoReservations(d1, 'pk_test', NOW + 4 * 3_600_000, TZ, { restaurantId: RID, fetchFn });
    expect(visit()[0]).toMatchObject({ table_name: 'ARC1', done_at: Date.parse('2026-12-13T18:43:35Z') });
  });

  it('asks Klaviyo only for the booking facts, and never keeps what the guest wrote or how to reach them', async () => {
    const { db, d1 } = sqliteD1();
    const k = klaviyo([rec()]);
    await run(d1, k);
    const asked = new URL(k.calls.find(c => c.includes('object-records'))!).searchParams.get('fields[object-record]')!.split(',');
    expect(asked).toEqual(RECORD_FACTS.map(f => `record_properties.${f}`));
    for (const secret of ['GuestRequest', 'VenueNotes', 'ProfileEmail', 'ProfilePhone', 'OpenTableNotes', 'VisitTags']) expect(asked.join(',')).not.toContain(secret);
    const dump = JSON.stringify(db.prepare('SELECT * FROM ot_reservations').all());
    for (const secret of ['inventad', 'Alergia', 'Nota', '+5200']) expect(dump).not.toContain(secret);
  });

  it('still works if Klaviyo refuses the list of properties: reads the record and keeps the facts alone', async () => {
    const { db, d1 } = sqliteD1();
    const k = klaviyo([rec({ Origin: 'Phone' })], 2, { refuseFields: true });
    expect(await run(d1, k)).toMatchObject({ ready: true, records: 1, lapDone: true });
    expect(rows(db)).toEqual([{ confirmation_id: 'ko-6b20291f621f39e505f56854', kv_ref: '1258120-6b20291f621f39e505f56854', service_date: '2026-12-19', party_size: 2, origin: 'phone', status: 'created', table_name: 'ARC3' }]);
  });

  it('counts what changed: a lap that finds nothing new writes nothing', async () => {
    const { d1 } = sqliteD1();
    const first = await run(d1, klaviyo([rec(), rec({ id: '1258120-AAAA1111-0000', CreatedDate: '2026-12-12T20:22:35Z' })]));
    expect(first.written).toBe(2);
    expect((await run(d1, klaviyo([rec(), rec({ id: '1258120-AAAA1111-0000', CreatedDate: '2026-12-12T20:22:35Z' })]))).written).toBe(0);
    expect((await run(d1, klaviyo([rec({ State: 'Cancelled' }), rec({ id: '1258120-AAAA1111-0000', CreatedDate: '2026-12-12T20:22:35Z' })]))).written).toBe(1);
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

describe('what the records hand to Pulso through the entrypoint', () => {
  const ready = (d1: D1Database) => syncKlaviyoRecords(d1, 'pk_test', NOW, TZ, { restaurantId: RID, fetchFn: klaviyo([]).fetchFn, sleep: async () => {} });

  it('is not ready until the reservations sync has found the Reservation object', async () => {
    const { d1 } = sqliteD1();
    const k = klaviyo([rec()]);
    expect(await readRecordGuests(d1, 'pk_test', {}, { restaurantId: RID, fetchFn: k.fetchFn })).toEqual({ ready: false, rows: [], records: 0, cursor: null });
    expect(k.calls).toEqual([]);
  });

  it('returns the request, the notes, the tags and the contact of every booking, tidy, a page at a time', async () => {
    const { d1 } = sqliteD1();
    await ready(d1);
    const k = klaviyo([
      rec({ GuestRequest: '  Alergia al\ttomate\nrojo ', VenueNotes: 'Mesa larga', OpenTableNotes: null, VisitTags: ['Birthday', '', 7], ProfileEmail: 'Persona@Inventada.MX', ProfilePhone: '+52 415 000 0000' }),
      rec({ id: '1258120-AAAA1111-0000', GuestRequest: null, VenueNotes: null, VisitTags: null, ProfileEmail: 'no es correo', ProfilePhone: 'llamar' }),
      rec({ id: '999-BBBB2222-0000', RestaurantID: '999' }),
    ], 2);
    const p1 = await readRecordGuests(d1, 'pk_test', {}, { restaurantId: RID, fetchFn: k.fetchFn });
    expect(p1).toEqual({ ready: true, records: 2, cursor: '2', rows: [
      { ref: '1258120-6b20291f621f39e505f56854', scheduledAt: Date.parse('2026-12-19T20:00:00Z'), request: 'Alergia al tomate rojo', notes: 'Mesa larga', otNotes: '', tags: ['Birthday'], email: 'persona@inventada.mx', phone: '+52 415 000 0000' },
      { ref: '1258120-AAAA1111-0000', scheduledAt: Date.parse('2026-12-19T20:00:00Z'), request: '', notes: '', otNotes: '', tags: [], email: '', phone: '' },
    ] });
    const asked = new URL(k.calls[0]!).searchParams.get('fields[object-record]')!;
    expect(asked.split(',')).toEqual(RECORD_GUEST_PROPS.map(f => `record_properties.${f}`));
    const p2 = await readRecordGuests(d1, 'pk_test', { cursor: p1.cursor }, { restaurantId: RID, fetchFn: k.fetchFn });
    expect(p2).toEqual({ ready: true, records: 1, cursor: null, rows: [] });                 // another restaurant's record is dropped
    expect(new URL(k.calls[1]!).searchParams.get('page[cursor]')).toBe('2');
    await expect(readRecordGuests(d1, 'pk_test', { cursor: 5 as unknown as string }, { fetchFn: k.fetchFn })).rejects.toThrow('Cursor inválido');
  });
});
