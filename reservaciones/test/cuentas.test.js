import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ligar, mesasDe, porCanal, cobroRed, diferenciasPersonas, sueltasPorDia, cuentasLigadas, mejoresClientes } from '../src/cuentas.js';
import { growth, propia, ms, reserva, cuenta } from './d1.js';

const v = (o) => ({ fecha: '2026-11-29', personas: 2, fin: null, ...o, mesas: mesasDe(o.mesa), inicio: ms('2026-11-29', o.sentada) });
const c = (o) => ({ fecha: '2026-11-29', comensales: 2, neto: 100000, total: 116000, ...o, abierta: ms('2026-11-29', o.hora) });

test('a check goes to the visit seated at its table shortly before; split bills add up; other tables never mix', () => {
  const visitas = [v({ id: 'a', mesa: 'M1', sentada: '12:45' }), v({ id: 'b', mesa: 'M1', sentada: '14:38', personas: 3 }), v({ id: 'g', mesa: 'arc1+ARC2', sentada: '13:00', personas: 7 })];
  const L = ligar(visitas, [c({ id: 1, mesa: 'M1', hora: '12:37' }), c({ id: 2, mesa: 'M1', hora: '14:47', comensales: 3 }), c({ id: 3, mesa: 'M1', hora: '14:50', comensales: 3, neto: 50000 }),
    c({ id: 4, mesa: 'ARC2', hora: '13:10', comensales: 7 }), c({ id: 5, mesa: 'M3', hora: '13:30' }), c({ id: 6, mesa: 'M1', hora: '18:30' })]);
  assert.equal(L.porVisita.get('a').neto, 100000);                         // opened 8 minutes before they sat: still theirs
  assert.deepEqual(L.porVisita.get('b'), { neto: 150000, total: 232000, cuentas: 2, comensales: 6, ids: [2, 3] });
  assert.equal(L.porVisita.get('g').cuentas, 1);                           // a joined table matches on either half
  assert.deepEqual(L.sueltas.map((x) => x.id), [5, 6]);                    // M3 had no visit; 18:30 is long after M1's last
});

test('when two visits could own a check, the closer one with the same head count wins', () => {
  const L = ligar([v({ id: 'x', mesa: 'PIR1', sentada: '13:00', personas: 5 }), v({ id: 'y', mesa: 'PIR1', sentada: '13:20', personas: 2 })], [c({ id: 1, mesa: 'PIR1', hora: '13:25', comensales: 5 })]);
  assert.ok(L.porVisita.has('x')); assert.ok(!L.porVisita.has('y'));
});

test('spend per person by channel, what the network costs, head counts that disagree, and the unlogged walk-ins per day', () => {
  const visitas = [v({ id: 'r', mesa: 'M1', sentada: '13:00', fuente: 'red', origen: 'web', estado: 'completed', personas: 4 }), v({ id: 'w', mesa: 'M2', sentada: '13:00', fuente: 'web', origen: 'web', estado: 'completed' }),
    v({ id: 'k', mesa: 'M3', sentada: '13:00', fuente: '', origen: 'walk-in', estado: 'completed', personas: 6 }), v({ id: 'n', mesa: 'M4', sentada: '13:00', fuente: 'red', origen: 'web', estado: 'completed', personas: 2 })];
  const L = { visitas, ...ligar(visitas, [c({ id: 1, mesa: 'M1', hora: '13:10', comensales: 4, neto: 280000 }), c({ id: 2, mesa: 'M2', hora: '13:05', neto: 90000 }), c({ id: 3, mesa: 'M3', hora: '13:05', comensales: 3, neto: 120000 }), c({ id: 4, mesa: 'BAR1', hora: '15:00', comensales: 1, neto: 40000 })]) };
  const pc = porCanal(L);
  assert.deepEqual(pc.canales.map((x) => [x.id, x.personas, x.porPersona]), [['red', 4, 70000], ['web', 2, 45000], ['walkin', 6, 20000]]);
  assert.deepEqual(pc.sinVisita, { cuentas: 1, personas: 1, neto: 40000, porPersona: 40000 });
  assert.deepEqual(cobroRed(L).red, { visitas: 2, personas: 6, costo: 7200 });   // seated network guests, with or without a check
  assert.deepEqual(diferenciasPersonas(L).map((d) => [d.id, d.opentable, d.parrot]), [['k', 6, 3]]);
  assert.deepEqual(sueltasPorDia(L, '2026-11-29', '2026-11-29').get('2026-11-29'), { cuentas: 1, personas: 1, neto: 40000 });
});

test('from the databases: visits with their source, dine-in checks only, and the best guests by phone across visits', async () => {
  const G = growth(), P = propia();
  const a = reserva(G.db, { fecha: '2026-11-29', hora: '13:00', mesa: 'M1', sentado: ms('2026-11-29', '13:02'), personas: 2 });
  const b = reserva(G.db, { fecha: '2026-11-22', hora: '13:00', mesa: 'M2', sentado: ms('2026-11-22', '13:00'), personas: 2 });
  G.db.prepare("UPDATE ot_reservations SET booking_source = 'red' WHERE confirmation_id = ?").run(a);
  cuenta(G.db, { fecha: '2026-11-29', hora: '13:15', mesa: 'M1', total: 232000, iva: 32000 });
  cuenta(G.db, { fecha: '2026-11-22', hora: '13:10', mesa: 'M2', total: 116000, iva: 16000 });
  cuenta(G.db, { fecha: '2026-11-29', hora: '13:20', tipo: 'TAKE_OUT', total: 50000, iva: 6900 });
  for (const [id, f] of [[a, '2026-11-29'], [b, '2026-11-22']]) P.db.prepare("INSERT INTO guests (confirmation_id, first_name, last_name, email, phone, service_date, event_at, updated_at) VALUES (?, 'Ana', 'Prueba', '', '+52 415 555 0101', ?, 1, 1)").run(id, f);
  const L = await cuentasLigadas(G.d1, '2026-11-20', '2026-11-30');
  assert.equal(L.cuentas.length, 2);                                       // the take-out check is not a table
  assert.equal(L.visitas.find((x) => x.id === a).fuente, 'red');
  assert.equal(L.porVisita.get(a).neto, 200000);
  const vip = await mejoresClientes({ DB: P.d1 }, L);
  assert.deepEqual(vip.map((q) => [q.nombre, q.visitas, q.neto]), [['Ana Prueba', 2, 300000]]);
});

test('a booking OpenTable has not marked seated is seated by its Parrot check: at its table, or moved, for its head count', async () => {
  const { llegadasParrot } = await import('../src/cuentas.js');
  const T = (h) => Date.parse(`2026-12-18T${h}:00Z`) + 6 * 3600_000;
  const L = { visitas: [], cuentas: [{ id: 'c1', fecha: '2026-12-18', mesa: 'PIR1', abierta: T('12:23'), comensales: 4, estado: 'OPEN' }, { id: 'c2', fecha: '2026-12-18', mesa: 'M3', abierta: T('12:40'), comensales: 2 }, { id: 'c3', fecha: '2026-12-18', mesa: 'ARC1', abierta: T('11:58'), comensales: 6, estado: 'FINISHED' }],
    porVisita: new Map([['r3', { ids: ['c3'] }]]), sueltas: [] };
  L.sueltas = L.cuentas.filter((c) => c.id !== 'c3');
  const r = (id, h, p, extra = {}) => ({ confirmation_id: id, service_date: '2026-12-18', scheduled_at: T(h), party_size: p, status: 'created', origin: 'web', arrived_at: null, seated_at: null, ...extra });
  const m = llegadasParrot(L, [r('r1', '12:00', 4), r('r2', '16:00', 4), r('r3', '12:00', 6), r('r4', '12:30', 2, { status: 'cancelled' }), r('r5', '12:30', 2, { seated_at: T('12:35') })]);
  assert.deepEqual(m.get('r1'), { abierta: T('12:23'), mesa: 'PIR1', pagada: false });   // moved from ARC3: the 4 at PIR1
  assert.equal(m.has('r2'), false);                                          // its time is far from any check
  assert.deepEqual(m.get('r3'), { abierta: T('11:58'), mesa: 'ARC1', pagada: true });   // its own table's check, paid
  assert.equal(m.has('r4') || m.has('r5'), false);                          // cancelled, or already seated by OpenTable
});
