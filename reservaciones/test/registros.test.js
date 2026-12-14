// What OpenTable holds about each booking (request, notes, occasion, missing contact), read from Klaviyo's Reservation
// records through the growth Worker: what is written, what is left alone, and how the walk resumes. Every person here
// is made up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sincronizarRegistros, limpio, mezclar, ocasionDe, ESTADO } from '../src/registros.js';
import { sincronizar } from '../src/huespedes.js';
import { growth, propia, reserva, huesped, ms } from './d1.js';

const AHORA = ms('2026-12-14', '15:00');
const reg = (ref, o = {}) => ({ ref: `1258120-${ref}`, scheduledAt: ms('2026-12-19', '14:00'), request: '', notes: '', otNotes: '', tags: [], email: '', phone: '', ...o });

/** A stand-in for the KlaviyoGuests entrypoint's records(): pages of `size` with a cursor. */
function entrada(filas, size = 2, { falla = null } = {}) {
  const llamadas = [];
  return { llamadas, async records({ cursor }) {
    llamadas.push(cursor ?? null);
    if (falla && falla(cursor)) throw new Error('Klaviyo 400: cursor vencido');
    const desde = Number(cursor || 0);
    return { ready: true, rows: filas.slice(desde, desde + size), records: Math.min(size, filas.length - desde), cursor: desde + size < filas.length ? String(desde + size) : null };
  } };
}
/** Two databases and, in growth, bookings tied to their records. */
function mundo(reservas) {
  const G = growth(), P = propia();
  for (const [ref, o] of reservas) { const id = reserva(G.db, { fecha: '2026-12-19', hora: '14:00', estado: 'created', ...o }); G.db.prepare('UPDATE ot_reservations SET kv_ref = ? WHERE confirmation_id = ?').run(`1258120-${ref}`, id); }
  return { G, P, env: (GUESTS) => ({ DB: P.d1, GROWTH: G.d1, GUESTS }) };
}
const guardados = (db) => db.prepare('SELECT confirmation_id AS id, first_name, email, phone, notes, occasion, request FROM guests ORDER BY confirmation_id').all().map((x) => ({ ...x }));
const quieto = { dormir: async () => {} };

test('occasion tags read as Guest Center shows them; anything else stays as typed', () => {
  assert.equal(ocasionDe(['Birthday']), 'Cumpleaños');
  assert.equal(ocasionDe(['Anniversary', 'Date', 'Special occasion', 'Business Meal']), 'Aniversario, Noche de cita, Ocasión especial, Comida de negocios');
  assert.equal(ocasionDe(['Birthday', 'birthday', ' VIP ', '', null]), 'Cumpleaños, VIP');
  assert.equal(ocasionDe(null), '');
  assert.equal(ocasionDe(['Update the table']), 'Update the table');           // "date" inside another word is not an occasion
});

test('what crosses from growth is checked again', () => {
  assert.equal(limpio({ ref: 'no' }), null);
  assert.equal(limpio(null), null);
  assert.deepEqual(limpio(reg('aaaa1111-0000', { request: '  Mesa en\n sombra ', notes: 'Rezdy R1 - Visita (Persona). Ver pago en Rezdy; no cobrar aquí.', otNotes: 'VIP', tags: ['Birthday'], email: 'Persona@Example.com', phone: 'llamar' })),
    { ref: '1258120-aaaa1111-0000', scheduledAt: ms('2026-12-19', '14:00'), request: 'Mesa en sombra', notes: 'Rezdy R1 - Visita (Persona). Ver pago en Rezdy; no cobrar aquí. · VIP', occasion: 'Cumpleaños', email: 'persona@example.com', phone: '' });
  // OpenTable's note is not repeated when it only says what the guest asked or what the venue already wrote.
  assert.equal(limpio(reg('aaaa1111-0000', { request: 'Sin gluten', notes: 'Mesa larga', otNotes: 'Sin gluten' })).notes, 'Mesa larga');
});

test('the record is the booking as it stands, except for what a Guest Center import wrote', () => {
  const r = limpio(reg('aaaa1111-0000', { request: 'Sin gluten', tags: ['Birthday'], phone: '+52 415 555 0199' }));
  const vacio = limpio(reg('aaaa1111-0000'));
  // No row yet: a booking gets one even when OpenTable has nothing; a walk-in only when there is something to keep.
  assert.deepEqual(mezclar(undefined, vacio, '929', 'phone'), { email: '', phone: '', notes: '', occasion: '', request: '' });
  assert.equal(mezclar(undefined, vacio, 'ko-x', 'walk-in'), null);
  assert.deepEqual(mezclar(undefined, r, 'ko-x', 'walk-in'), { email: '', phone: '+52 415 555 0199', notes: '', occasion: 'Cumpleaños', request: 'Sin gluten' });
  // A row that already says the same is left alone.
  assert.equal(mezclar({ email: '', phone: '+52 415 555 0199', notes: '', occasion: 'Cumpleaños', request: 'Sin gluten' }, r, '929', 'web'), null);
  // The phone the events brought stays; a request the guest removed goes.
  assert.deepEqual(mezclar({ email: 'a@example.com', phone: '+1 555 0100', notes: '', occasion: '', request: 'Mesa afuera' }, vacio, '929', 'web'), { email: 'a@example.com', phone: '+1 555 0100', notes: '', occasion: '', request: '' });
  // An imported booking keeps the notes its import wrote when the record has none, and takes the record's when it has.
  assert.equal(mezclar({ email: '', phone: '', notes: 'Socia del club', occasion: 'Aniversario', request: '' }, vacio, 'gc-abc', 'phone'), null);
  assert.deepEqual(mezclar({ email: '', phone: '', notes: 'Socia del club', occasion: '', request: '' }, r, 'gc-abc', 'phone'), { email: '', phone: '+52 415 555 0199', notes: 'Socia del club', occasion: 'Cumpleaños', request: 'Sin gluten' });
});

test('every booking gets what OpenTable holds about it, names are never touched, and a second lap writes nothing', async () => {
  const { G, P, env } = mundo([['aaaa1111-0000', { id: '929', origen: 'web' }], ['bbbb2222-0000', { id: 'ko-bbbb2222-0000', origen: 'phone', personas: 10 }], ['cccc3333-0000', { id: 'ko-cccc3333-0000', origen: 'walk-in' }], ['dddd4444-0000', { id: 'gc-dddd', origen: 'phone' }]]);
  huesped(P.db, '929', { nombre: 'Abril', apellido: 'Prueba', telefono: '+52 55 5555 0100', correo: 'abril@example.com' });
  P.db.prepare("INSERT INTO guests (confirmation_id, first_name, last_name, email, phone, service_date, event_at, updated_at, notes, occasion, request) VALUES ('gc-dddd', 'Luz', 'Prueba', '', '', '2026-12-19', 1, 1, 'Socia del Club de Vinos', '', '')").run();
  const E = entrada([
    reg('aaaa1111-0000', { request: 'Alergia al tomate rojo', tags: ['Birthday'], phone: '+52 55 0000 0000' }),
    reg('bbbb2222-0000'),                                                          // a phone booking with no contact at all
    reg('cccc3333-0000'),                                                          // a walk-in with nothing typed
    reg('dddd4444-0000', { phone: '+52 415 555 0142' }),                           // imported: its note stays, the phone is new
    reg('eeee5555-0000', { request: 'De otra reservación que growth aún no tiene' }),
  ]);
  const r = await sincronizarRegistros(env(E), AHORA, quieto);
  assert.deepEqual(r, { ok: true, error: '', registros: 5, escritos: 3, vuelta: true });
  assert.deepEqual(guardados(P.db), [
    { id: '929', first_name: 'Abril', email: 'abril@example.com', phone: '+52 55 5555 0100', notes: '', occasion: 'Cumpleaños', request: 'Alergia al tomate rojo' },
    { id: 'gc-dddd', first_name: 'Luz', email: '', phone: '+52 415 555 0142', notes: 'Socia del Club de Vinos', occasion: '', request: '' },
    { id: 'ko-bbbb2222-0000', first_name: '', email: '', phone: '', notes: '', occasion: '', request: '' },
  ]);
  assert.deepEqual(E.llamadas, [null, '2', '4']);
  assert.deepEqual({ ...P.db.prepare('SELECT cursor, done FROM guest_sync WHERE metric = ?').get(ESTADO) }, { cursor: null, done: 1 });
  const antes = P.db.prepare('SELECT MAX(updated_at) AS t FROM guests').get().t;
  assert.deepEqual(await sincronizarRegistros(env(E), AHORA + 900_000, quieto), { ok: true, error: '', registros: 5, escritos: 0, vuelta: true });
  assert.equal(P.db.prepare('SELECT MAX(updated_at) AS t FROM guests').get().t, antes);
  // The guests read (events) and this one share the row: a name arriving later lands on the row made here.
  const eventos = { async page({ metric }) { return metric === 'Created Reservation' ? { ready: true, guests: [{ confirmationId: 'ko-bbbb2222-0000', eventAt: AHORA, scheduledAt: ms('2026-12-19', '14:00'), firstName: 'Grupo', lastName: 'Prueba', email: '', phone: '' }], events: 1, newest: new Date(AHORA).toISOString(), cursor: null } : { ready: false, guests: [], events: 0, newest: null, cursor: null }; } };
  await sincronizar({ DB: P.d1, GUESTS: eventos }, AHORA + 1000);
  assert.equal(guardados(P.db).find((x) => x.id === 'ko-bbbb2222-0000').first_name, 'Grupo');
  assert.equal(G.db.prepare('SELECT COUNT(*) AS n FROM ot_reservations').get().n, 4);            // growth is only read
});

test('a lap continues over several runs, a failed page starts it over, and a booking that took its number loses the old row', async () => {
  const { G, P, env } = mundo([['aaaa1111-0000', { id: '929' }], ['bbbb2222-0000', { id: '930' }], ['cccc3333-0000', { id: '931' }]]);
  P.db.prepare("INSERT INTO guests (confirmation_id, first_name, last_name, email, phone, service_date, event_at, updated_at, notes, occasion, request) VALUES ('ko-aaaa1111-0000', '', '', '', '', '2026-12-19', 0, 1, '', '', 'Sin gluten')").run();
  const filas = [reg('aaaa1111-0000', { request: 'Sin gluten' }), reg('bbbb2222-0000'), reg('cccc3333-0000')];
  const E = entrada(filas, 1);
  assert.deepEqual(await sincronizarRegistros(env(E), AHORA, { ...quieto, maxPaginas: 2 }), { ok: true, error: '', registros: 2, escritos: 2, vuelta: false });
  assert.equal(P.db.prepare('SELECT cursor FROM guest_sync WHERE metric = ?').get(ESTADO).cursor, '2');
  assert.equal(guardados(P.db).some((x) => x.id === 'ko-aaaa1111-0000'), true);                  // the old row waits for the end of the lap
  assert.deepEqual(await sincronizarRegistros(env(E), AHORA + 1, { ...quieto, maxPaginas: 2 }), { ok: true, error: '', registros: 1, escritos: 1, vuelta: true });
  assert.deepEqual(guardados(P.db).map((x) => [x.id, x.request]), [['929', 'Sin gluten'], ['930', ''], ['931', '']]);
  // Klaviyo forgets the place in the list: the error is told, and the next run starts from the top.
  P.db.prepare('UPDATE guest_sync SET cursor = ? WHERE metric = ?').run('viejo', ESTADO);
  const F = entrada(filas, 3, { falla: (c) => c === 'viejo' });
  const mal = await sincronizarRegistros(env(F), AHORA + 2, quieto);
  assert.equal(mal.ok, false); assert.match(mal.error, /cursor vencido/);
  assert.equal(P.db.prepare('SELECT cursor FROM guest_sync WHERE metric = ?').get(ESTADO).cursor, null);
  assert.equal((await sincronizarRegistros(env(F), AHORA + 3, quieto)).ok, true);
  // Without the binding, or before growth has found the records, nothing happens and nothing breaks.
  assert.match((await sincronizarRegistros({ DB: P.d1, GROWTH: G.d1 }, AHORA, quieto)).error, /GUESTS/);
  assert.deepEqual(await sincronizarRegistros(env({ async records() { return { ready: false, rows: [], records: 0, cursor: null }; } }), AHORA, quieto), { ok: true, error: '', registros: 0, escritos: 0, vuelta: false });
});
