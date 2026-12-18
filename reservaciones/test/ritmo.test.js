import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ritmoReservas, estadoRitmo } from '../src/ritmo.js';
import { premioDe } from '../src/anticipadas.js';
import { sumarDias } from '../src/fechas.js';
import { growth, reserva, cuenta, ms } from './d1.js';

test('the pace: behind or ahead only against what a usual day holds by now, and never on a handful of people', () => {
  assert.equal(estadoRitmo(4, 12), 'atras');
  assert.equal(estadoRitmo(10, 12), 'normal');
  assert.equal(estadoRitmo(20, 12), 'adelante');
  assert.equal(estadoRitmo(0, 3), 'normal');            // a usual day holds 3 by now: too few to say
  assert.equal(estadoRitmo(5, null), 'normal');         // no usual day to compare with
  assert.equal(estadoRitmo(5, 4), 'normal');            // ahead by one person is not ahead
  assert.equal(estadoRitmo(28, 1), 'adelante');         // a usual day holds 1 by now: 28 is ahead
  assert.equal(estadoRitmo(0, 2), 'normal');             // but 0 against 2 is not behind
});

test('the next eight weeks, date by date: booked against a usual day at the same distance, from the recent weeks', async () => {
  const G = growth(), hoy = '2026-12-01';
  // six Saturdays with a count: on each, 10 people booked three weeks ahead and 10 the day before
  for (let i = 1; i <= 6; i++) { const f = sumarDias('2026-12-05', -7 * i);
    cuenta(G.db, { fecha: f, comensales: 40 });
    reserva(G.db, { fecha: f, personas: 10, creada: ms(sumarDias(f, -21)) });
    reserva(G.db, { fecha: f, personas: 10, creada: ms(sumarDias(f, -1)) }); }
  // ahead: the 5th, four days out, already has 18 (a usual Saturday holds 10 by then); behind: the 19th, 18 days out, has 0
  reserva(G.db, { fecha: '2026-12-05', personas: 18, creada: ms('2026-11-20') });
  reserva(G.db, { fecha: '2026-12-12', personas: 4, creada: ms('2026-11-20') });
  reserva(G.db, { fecha: '2026-12-12', personas: 30, estado: 'cancelled', creada: ms('2026-11-20') });     // never counts
  reserva(G.db, { fecha: '2026-12-12', personas: 6, hora: '11:30', creada: ms('2026-11-25') });
  const R = await ritmoReservas(G.d1, hoy, ms(hoy, '10:00'));
  const d = (f) => R.dias.find((x) => x.fecha === f);
  assert.deepEqual([d('2026-12-05').reservadas, d('2026-12-05').esperadas, d('2026-12-05').estado], [18, 10, 'adelante']);
  assert.deepEqual([d('2026-12-12').reservadas, d('2026-12-12').manana, d('2026-12-12').esperadas, d('2026-12-12').estado], [10, 6, 10, 'normal']);
  assert.deepEqual([d('2026-12-19').reservadas, d('2026-12-19').esperadas, d('2026-12-19').estado], [0, 10, 'atras']);
  assert.equal(d('2026-12-26').esperadas, 0);            // 25 days out: a usual Saturday has nothing booked yet
  assert.equal(d('2027-01-23').esperadas, 0);            // eight weeks out nobody has booked a usual Saturday yet
  assert.equal(R.dias.at(-1).fecha <= '2027-01-25', true);
  assert.ok(!R.dias.some((x) => [1, 2].includes(new Date(`${x.fecha}T12:00:00Z`).getUTCDay())));   // closed Mondays and Tuesdays
  assert.ok(R.atras >= 1 && R.adelante === 1);
  const c7 = R.curva.find((x) => x.dias === 7); assert.equal(c7 && c7.parte, 0.5);   // a week out, half of a usual Saturday is booked
});

test('a reward for booking ahead: the running program\'s days, hours and days ahead decide; walk-ins and late bookings never earn it', () => {
  const p = [{ titulo: 'Reserva con tiempo', desde: '2027-01-01', hasta: null, lista: [4, 5], hora_desde: '13:00', hora_hasta: '16:00', anticipacion_min: 14 }];
  const r = (o) => ({ service_date: '2027-01-14', scheduled_at: ms('2027-01-14', '14:00'), created_at: ms('2026-12-28', '20:00'), origin: 'web', status: 'confirmed', ...o });
  assert.deepEqual(premioDe(r({}), p), { programa: 'Reserva con tiempo', dias: 17 });
  assert.equal(premioDe(r({ created_at: ms('2027-01-05') }), p), null);                       // nine days ahead
  assert.equal(premioDe(r({ service_date: '2027-01-16', scheduled_at: ms('2027-01-16', '14:00') }), p), null);   // a Saturday
  assert.equal(premioDe(r({ scheduled_at: ms('2027-01-14', '19:00') }), p), null);             // dinner, out of its hours
  assert.equal(premioDe(r({ origin: 'walk-in' }), p), null);
  assert.equal(premioDe(r({ service_date: '2026-12-31', scheduled_at: ms('2026-12-31', '14:00'), created_at: ms('2026-12-01') }), p), null);   // before it started
});
