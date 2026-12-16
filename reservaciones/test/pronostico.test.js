import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pronostico } from '../src/pronostico.js';
import { growth, reserva, cuenta } from './d1.js';

test('expected walk-ins: dine-in guests minus seated reserved guests, averaged over recent same weekdays', async () => {
  const G = growth();
  // Two recent Saturdays: 30 and 20 dine-in guests, 10 of them reserved each time -> 20 and 10 walk-ins -> 15.
  for (const [f, gente] of [['2026-11-21', 30], ['2026-11-28', 20]]) {
    cuenta(G.db, { fecha: f, comensales: gente });
    reserva(G.db, { fecha: f, personas: 10, estado: 'completed' });
  }
  reserva(G.db, { fecha: '2026-11-28', personas: 50, estado: 'cancelled' });          // cancelled bookings never count
  G.db.prepare("INSERT INTO pos_daily_history (local_date, source, orders, guests, net_minor, total_minor, loaded_at) VALUES ('2025-12-06', 'wansoft', 10, 41, 0, 0, 0)").run();
  const p = await pronostico(G.d1, ['2026-12-05', '2026-12-06'], '2026-12-01');
  assert.deepEqual(p.get('2026-12-05'), { sinReservar: 15, muestras: 2, anio: 41 });    // 364 days back is the same weekday
  assert.deepEqual(p.get('2026-12-06'), { sinReservar: null, muestras: 0, anio: null });
});

test('who came, by Parrot: restaurant guests and tour tickets, each side minus its own reserved guests', async () => {
  const { llegadas, sinReserva } = await import('../src/pronostico.js');
  const G = growth();
  const f = '2026-12-06';
  cuenta(G.db, { fecha: f, comensales: 40 });
  cuenta(G.db, { fecha: f, comensales: 36, items: [{ nombre: 'Degustación 4 vinos', categoria: 'Degustaciones', cantidad: 5, total: 220000 }] });
  // The store register: 28 + 6 + 2 tour tickets are visitors; a bottle to go is nobody new; a voided ticket is nobody.
  cuenta(G.db, { fecha: f, tipo: 'TAKE_OUT', comensales: 1, items: [{ nombre: 'Tour con Degustación de 4 Vinos', categoria: 'Enoturismo', cantidad: 28, total: 1960000 }, { nombre: 'Tour Adulto', categoria: 'Enoturismo', cantidad: 6, total: 150000 }] });
  cuenta(G.db, { fecha: f, tipo: 'TAKE_OUT', comensales: 1, items: [{ nombre: 'Tour Niño', categoria: 'Enoturismo', cantidad: 2, total: 30000 }, { nombre: 'Tinto Joven', categoria: 'Vino Para Llevar', cantidad: 3, total: 90000 }] });
  cuenta(G.db, { fecha: f, tipo: 'TAKE_OUT', comensales: 1, items: [{ nombre: 'Tour Adulto', categoria: 'Enoturismo', cantidad: 4, total: 100000, estado: 'VOIDED' }] });
  cuenta(G.db, { fecha: f, tipo: 'TAKE_OUT', comensales: 1, estado: 'VOIDED', items: [{ nombre: 'Tour Adulto', categoria: 'Enoturismo', cantidad: 9, total: 225000 }] });
  const p = (await llegadas(G.d1, '2026-12-02', f)).get(f);
  assert.deepEqual(p, { mesas: 76, tours: 36 });
  assert.equal(sinReserva(p, 10, 15), 66 + 21);
  assert.equal(sinReserva(p, 90, 40), 0);                  // more reserved than counted: never negative
  assert.equal((await llegadas(G.d1, '2026-10-01', '2026-11-03')).size, 0);   // guest counts before 4 Nov are not trusted
});

test('expected walk-ins count tour walk-ins too, and tour bookings are not taken off the restaurant', async () => {
  const G = growth();
  for (const f of ['2026-11-22', '2026-11-29']) {
    cuenta(G.db, { fecha: f, comensales: 30 });
    cuenta(G.db, { fecha: f, tipo: 'TAKE_OUT', items: [{ nombre: 'Tour con Degustación de 4 Vinos', categoria: 'Enoturismo', cantidad: 12, total: 840000 }] });
    reserva(G.db, { fecha: f, personas: 10, estado: 'completed', mesa: 'M2' });
    reserva(G.db, { fecha: f, personas: 8, estado: 'completed', mesa: 'REC1' });
  }
  const p = await pronostico(G.d1, ['2026-12-06'], '2026-12-01');
  assert.equal(p.get('2026-12-06').sinReservar, 20 + 4);
});

test('days already served: everyone who came, split into booked, restaurant walk-ins and tour walk-ins', async () => {
  const { vinieron } = await import('../src/pronostico.js');
  const { calendario } = await import('../src/manifiesto.js');
  const G = growth();
  const f = '2026-12-06';
  cuenta(G.db, { fecha: f, comensales: 76 });
  cuenta(G.db, { fecha: f, tipo: 'TAKE_OUT', items: [{ nombre: 'Tour con Degustación de 4 Vinos', categoria: 'Enoturismo', cantidad: 36, total: 2520000 }] });
  reserva(G.db, { fecha: f, personas: 10, estado: 'completed', mesa: 'M2' });
  reserva(G.db, { fecha: f, personas: 15, estado: 'completed', mesa: 'REC1' });
  reserva(G.db, { fecha: f, personas: 6, estado: 'no_show', mesa: 'M3' });            // never came: not counted
  reserva(G.db, { fecha: '2026-12-09', personas: 4, estado: 'confirmed' });             // ahead: booked
  const v = (await vinieron(G.d1, '2026-12-01', '2026-12-31', '2026-12-07')).get(f);
  assert.deepEqual(v, { total: 112, conReserva: 25, sinRest: 66, sinTours: 21, mesas: 76, tours: 36 });
  const c = await calendario({ GROWTH: G.d1 }, '2026-12', '2026-12-07', Date.parse('2026-12-07T14:00:00Z'));
  const dia = (x) => c.dias.find((d) => d.fecha === x);
  assert.equal(dia(f).personas, 112);
  assert.equal(dia(f).vinieron.conReserva, 25);
  assert.equal(dia('2026-12-09').personas, 4);
  assert.equal(dia('2026-12-09').vinieron, undefined);
});

test('a usual day of each weekday: the average of who came on the counted days of the last three months', async () => {
  const { normales } = await import('../src/pronostico.js');
  const { diaSemana } = await import('../src/fechas.js');
  const G = growth();
  // three Saturdays with Parrot's count, one of them with booked guests seated; a Saturday too old to count; a Sunday
  cuenta(G.db, { fecha: '2026-11-21', comensales: 60 });
  cuenta(G.db, { fecha: '2026-11-28', comensales: 80 });
  reserva(G.db, { fecha: '2026-11-28', personas: 10, estado: 'completed', mesa: 'M2' });   // among the 80 at tables
  cuenta(G.db, { fecha: '2026-12-05', comensales: 71 });
  cuenta(G.db, { fecha: '2026-08-01', comensales: 500 });
  cuenta(G.db, { fecha: '2026-12-06', comensales: 40 });
  const n = await normales(G.d1, '2026-12-09');
  assert.deepEqual(n.get(diaSemana('2026-12-12')), { total: Math.round((60 + 80 + 71) / 3), muestras: 3 });
  assert.deepEqual(n.get(diaSemana('2026-12-13')), { total: 40, muestras: 1 });
  assert.equal(n.get(diaSemana('2026-12-09')), undefined);                               // no Wednesday was counted
});

