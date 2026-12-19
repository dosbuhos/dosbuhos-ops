import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calendarioMes, festivo } from '../src/calendario.js';
import { sumarDias } from '../src/fechas.js';
import { growth, reserva, cuenta, ms } from './d1.js';

// no Rezdy nor Wansoft history in these: only what each test writes
const SIN = { rezdy: [], antes: {} };

test('a month day by day: who came on the days gone, what is booked from today, each against a usual day plus 15%; holidays named, not judged', async () => {
  const G = growth(), hoy = '2026-12-17';
  // open on Wednesdays and Saturdays: eight weeks of checks; each Saturday before, 10 booked three weeks ahead and 10 the day before
  for (let i = 1; i <= 8; i++) {
    const mie = sumarDias('2026-12-16', -7 * i), sab = sumarDias('2026-12-12', -7 * (i - 1));
    cuenta(G.db, { fecha: mie, comensales: 30 });
    if (sab < hoy) { cuenta(G.db, { fecha: sab, comensales: 40 }); reserva(G.db, { fecha: sab, personas: 10, creada: ms(sumarDias(sab, -21)) }); reserva(G.db, { fecha: sab, personas: 10, creada: ms(sumarDias(sab, -1)) }); }
  }
  cuenta(G.db, { fecha: '2026-12-16', comensales: 12 });                                     // a slow Wednesday: 12 against 30
  reserva(G.db, { fecha: '2026-12-19', personas: 2, creada: ms('2026-12-10') });            // Saturday ahead, 2 booked
  reserva(G.db, { fecha: '2026-12-25', personas: 6, creada: ms('2026-12-01') });            // Christmas: booked, on a closed Friday
  const porDia = Promise.resolve([{ dia: 3, p: 30 }, { dia: 6, p: 40 }]);
  const C = await calendarioMes(G.d1, hoy, '2026-12', porDia, ms(hoy, '10:00'), undefined, [], SIN);
  const d = (f) => C.dias.find((x) => x.fecha === f);
  assert.deepEqual(C.columnas.map((c) => c.dia), [3, 5, 6]);                                // Wednesday, Friday (Christmas has bookings), Saturday
  assert.deepEqual(C.columnas.find((c) => c.dia === 3), { dia: 3, p: 30, t: 0 });                  // restaurant 30 a Wednesday, no tours
  assert.deepEqual([d('2026-12-16').paso, d('2026-12-16').n, d('2026-12-16').ref, d('2026-12-16').estado], [true, 12, 35, 'atras']);
  assert.deepEqual([d('2026-12-12').n, d('2026-12-12').ref, d('2026-12-12').estado], [40, 46, 'normal']);   // the usual 40 is under its goal of 46, not behind
  assert.deepEqual([d('2026-12-19').paso, d('2026-12-19').n, d('2026-12-19').ref, d('2026-12-19').estado], [false, 2, 12, 'atras']);
  assert.deepEqual([d('2026-12-25').festivo, d('2026-12-25').n, d('2026-12-25').estado], ['Navidad', 6, 'normal']);
  assert.ok(!d('2026-12-14') && !d('2026-12-18'));                                           // a closed Monday, a Friday with nothing
  assert.equal(festivo('2027-01-01'), 'Año nuevo'); assert.equal(festivo('2027-01-02'), null);
});

test('a month ahead holds only bookings; one gone holds only who came', async () => {
  const G = growth(), hoy = '2026-12-17';
  for (let i = 1; i <= 8; i++) cuenta(G.db, { fecha: sumarDias('2026-12-12', -7 * i), comensales: 40 });
  reserva(G.db, { fecha: '2027-01-09', personas: 4, creada: ms('2026-12-15') });
  const E = await calendarioMes(G.d1, hoy, '2027-01', [], ms(hoy, '10:00'), undefined, [], SIN);
  assert.ok(E.dias.every((x) => !x.paso)); assert.equal(E.dias.find((x) => x.fecha === '2027-01-09').n, 4);
  const N = await calendarioMes(G.d1, hoy, '2026-11', [{ dia: 6, p: 40 }], ms(hoy, '10:00'), undefined, [], SIN);
  assert.ok(N.dias.every((x) => x.paso)); assert.equal(N.dias.find((x) => x.fecha === '2026-11-21').n, 40);
});

test('near the restaurant\'s capacity a day is "casi lleno", whatever its usual', async () => {
  const G = growth(), hoy = '2026-12-17';
  for (let i = 1; i <= 8; i++) cuenta(G.db, { fecha: sumarDias('2026-12-12', -7 * i), comensales: 40 });
  reserva(G.db, { fecha: '2026-12-19', personas: 240, creada: ms('2026-12-01') });
  const C = await calendarioMes(G.d1, hoy, '2026-12', [{ dia: 6, p: 40 }], ms(hoy, '10:00'), undefined, [], SIN);
  assert.equal(C.capacidad, 270); assert.equal(C.crecer, 0.15);
  assert.equal(C.dias.find((x) => x.fecha === '2026-12-19').estado, 'lleno');
});

test('a closed day says so: an open weekday gone by with no sales, a holiday the winery closes with nothing booked; days ahead carry their goal', async () => {
  const G = growth(), hoy = '2026-12-17';
  for (let i = 1; i <= 8; i++) { const sab = sumarDias('2026-12-12', -7 * (i - 1)); if (i !== 2) cuenta(G.db, { fecha: sumarDias('2026-12-16', -7 * i), comensales: 30 });   // nothing sold on Wednesday 2 Dec
    if (sab < hoy) { cuenta(G.db, { fecha: sab, comensales: 40 }); reserva(G.db, { fecha: sab, personas: 10, creada: ms(sumarDias(sab, -21)) }); reserva(G.db, { fecha: sab, personas: 10, creada: ms(sumarDias(sab, -1)) }); } }
  reserva(G.db, { fecha: '2026-12-19', personas: 2, creada: ms('2026-12-10') });
  const C = await calendarioMes(G.d1, hoy, '2026-12', [{ dia: 3, p: 30 }, { dia: 6, p: 40 }], ms(hoy, '10:00'), undefined, [], SIN);
  const d = (f) => C.dias.find((x) => x.fecha === f);
  assert.deepEqual([d('2026-12-09').cerrado, d('2026-12-09').n], [false, 30]);
  assert.deepEqual([d('2026-12-02').cerrado, d('2026-12-02').n], [true, null]);              // a Wednesday gone with nothing sold
  assert.equal(d('2026-12-16').cerrado, false);                                               // yesterday with nothing yet: not judged closed (the sync may be behind)
  assert.deepEqual([d('2026-12-19').cerrado, d('2026-12-19').suelen, d('2026-12-19').metaDia], [false, 20, 23]);   // a usual Saturday ends with 20 booked; plus 15%
  const E = await calendarioMes(G.d1, hoy, '2027-01', [], ms(hoy, '10:00'), undefined, [], SIN);
  const ene1 = E.dias.find((x) => x.fecha === '2027-01-01');
  assert.ok(!ene1 || ene1.cerrado);                                                           // Año nuevo with nothing booked is closed
});

test('a day gone that was open but uncounted (Parrot before 4 Nov 2026) is "sin conteo", not "cerrado": its checks and the people booked instead', async () => {
  const G = growth(), hoy = '2026-12-17';
  cuenta(G.db, { fecha: '2026-10-10', comensales: 1 }); cuenta(G.db, { fecha: '2026-10-10', comensales: 1 });   // a Saturday in October: 2 paid checks, 1 "person" each
  reserva(G.db, { fecha: '2026-10-10', personas: 6, creada: ms('2026-10-01') });
  const C = await calendarioMes(G.d1, hoy, '2026-10', [{ dia: 6, p: 40 }], ms(hoy, '10:00'), undefined, [], SIN);
  const d = (f) => C.dias.find((x) => x.fecha === f);
  assert.deepEqual([d('2026-10-10').cerrado, d('2026-10-10').n, d('2026-10-10').sinConteo, d('2026-10-10').cuentas, d('2026-10-10').conReserva], [false, null, true, 2, 6]);
  assert.deepEqual([d('2026-10-17').cerrado, d('2026-10-17').sinConteo], [true, undefined]);   // a Saturday with nothing sold is still closed
});

test('version A of the colours: a day is far, close, at or well over its goal; nearly full whatever the goal', async () => {
  const { nivelDe } = await import('../src/calendario.js');
  // Wednesdays of November 2026 against a goal of 37, and the kitchen's 150
  assert.deepEqual([29, 37, 40, 47, 65, 24].map((n) => nivelDe(n, 37, 150)), ['cerca', 'meta', 'meta', 'arriba', 'arriba', 'lejos']);
  assert.equal(nivelDe(156, 87, 150), 'lleno');                  // the long weekend's Sunday
  assert.deepEqual([nivelDe(0, 1, 150), nivelDe(1, 1, 150), nivelDe(3, 1, 150), nivelDe(4, 1, 150)], ['cerca', 'meta', 'meta', 'arriba']);   // a tiny goal is never "lejos"; "arriba" needs 3 people more
  assert.deepEqual([nivelDe(null, 37, 150), nivelDe(10, null, 150), nivelDe(0, 0, 150)], [null, null, null]);
});

test('an uncounted day is estimated: its restaurant checks times the people per check Parrot counts that weekday since 4 Nov', async () => {
  const G = growth(), hoy = '2026-12-17';
  for (const f of ['2026-11-07', '2026-11-14', '2026-11-21', '2026-11-28']) for (let i = 0; i < 10; i++) cuenta(G.db, { fecha: f, comensales: 3, hora: `1${i % 6}:0${i % 9}` });   // Saturdays: 3 per check
  for (let i = 0; i < 8; i++) cuenta(G.db, { fecha: '2026-10-10', comensales: 1, hora: `1${i % 6}:1${i % 9}` });   // a Saturday in October: 8 checks of "1"
  cuenta(G.db, { fecha: '2026-10-10', comensales: 1, tipo: 'TAKE_OUT' });                                       // a sale to take away: not a table
  reserva(G.db, { fecha: '2026-10-10', personas: 6, creada: ms('2026-10-01') });
  const C = await calendarioMes(G.d1, hoy, '2026-10', [{ dia: 6, p: 20 }], ms(hoy, '10:00'), undefined, [], SIN);
  const d = C.dias.find((x) => x.fecha === '2026-10-10');
  assert.deepEqual([d.n, d.estimado, d.mesas, d.porCuenta, d.sinConteo, d.cuentas, d.conReserva, d.nivel], [24, true, 8, 3, true, 9, 6, 'meta']);
});
