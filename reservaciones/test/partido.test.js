import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vinieronPartido, reservadosPartido } from '../src/partido.js';
import { calendarioMes } from '../src/calendario.js';
import { casarPrepagos } from '../src/recorridos.js';
import { growth, cuenta, cargo, reserva, historia, ms } from './d1.js';

const tour = (n, precio = 700) => ({ nombre: 'Tour con Degustación de 4 Vinos', categoria: 'Enoturismo', cantidad: n, total: n * precio * 100 });
const comida = (total = 116000) => ({ nombre: 'Rib eye', categoria: 'Cocina', cantidad: 1, total });
const transf = (monto) => [{ tipo: 'Transferencia', monto }];

test('a prepayment finds its check: by amount, a group transfer for several, then by people', () => {
  const c = (p, m, t = true) => ({ transf: t, rec: [p, m], cat: [0, 0], otr: [0, 0], usada: { rec: false, cat: false, otr: false } });
  const checks = [c(4, 280000), c(6, 420000), c(3, 0, false), c(10, 150000)];
  const pagos = [{ m: 280000, p: 4 }, { m: 140000, p: 2 }, { m: 280000, p: 4 }, { m: 210000, p: 3 }, { m: 99000, p: 7 }];
  const resto = casarPrepagos(checks, pagos, 'rec');
  assert.deepEqual(resto, [{ m: 99000, p: 7 }]);                          // 4 by amount; 2 + 4 by the group's 6; 3 by the courtesy's people
  assert.deepEqual(checks.map((x) => x.usada.rec), [true, true, true, false]);
});

test('the day in two, gone: the restaurant without the tour-only tables, plus picnics to go; tours with prepaid ones never rung', async () => {
  const G = growth(), f = '2026-12-12', ayer = '2026-12-16';
  cuenta(G.db, { fecha: f, comensales: 4, items: [comida()] });                                            // a table
  cuenta(G.db, { fecha: f, comensales: 2, items: [tour(2)], total: 140000 });                                // a tour at a table: not the kitchen's
  cuenta(G.db, { fecha: f, comensales: 5, items: [tour(5), comida()], total: 466000 });                      // tour, then lunch: both sides
  cuenta(G.db, { fecha: f, tipo: 'TAKE_OUT', comensales: 1, items: [{ nombre: 'Picnic 2 Personas', categoria: 'Picnics', cantidad: 1, total: 170000 }], total: 170000 });
  cargo(G.db, { fecha: f, hora: '15:00', monto: 140000 });                                                   // 2 on a tour, prepaid, never rung
  const rezdy = [[f, '12:00', 'mar', 2, 390000, 'RX1']];                                                      // a maridaje for 2 paid in Rezdy, never rung
  const P = await vinieronPartido(G.d1, '2026-12-01', '2026-12-31', ayer, { rezdy, antes: {} });
  assert.deepEqual(P.get(f).r, { n: 4 + 5 + 2 + 2, estimado: false });
  assert.deepEqual(P.get(f).t, { n: 2 + 5 + 2, estimado: false, rec: 9, cat: 0 });
});

test('the day in two, before Parrot: Wansoft\'s seated guests; the tours from Wansoft\'s daily items, or estimated', async () => {
  const G = growth();
  historia(G.db, '2025-12-13', 5_000_000, 60);
  historia(G.db, '2025-12-14', 5_000_000, 80);
  historia(G.db, '2025-12-17', 2_000_000, 20);
  const antes = { '2025-12-13': [31, 18, 0, null, null], '2025-12-14': [44, 18, 0, 40, 2], '2025-12-17': [9, 4, 0, 8, 1] };
  const P = await vinieronPartido(G.d1, '2025-12-01', '2025-12-31', '2026-12-16', { rezdy: [], antes });
  assert.deepEqual(P.get('2025-12-13').t, { n: 31, estimado: true, prepago: 18 });                                      // a period's estimate
  assert.deepEqual(P.get('2025-12-14').t, { n: 44, estimado: true, prepago: 18, rec: 40, cat: 2, wansoft: 42 });         // the day's units + 2 prepaid never rung
  assert.deepEqual(P.get('2025-12-17').t, { n: 9, estimado: false, prepago: 4, rec: 8, cat: 1, wansoft: 9 });            // all rung: a count
  assert.deepEqual(P.get('2025-12-13').r, { n: 60, estimado: false });
});

test('the day in two, ahead: each booking by its table or its prepayment, a prepayment without a booking, Rezdy\'s last visits', async () => {
  const G = growth(), f = '2026-12-30';
  reserva(G.db, { fecha: f, hora: '12:00', personas: 4, mesa: 'REC1', estado: 'confirmed' });               // a tour
  reserva(G.db, { fecha: f, hora: '13:00', personas: 6, mesa: 'PIC2', estado: 'confirmed' });               // a picnic: the kitchen's
  const cata = reserva(G.db, { fecha: f, hora: '15:00', personas: 2, mesa: 'B1', estado: 'confirmed' });    // at the bar, with a tasting's prepayment
  cargo(G.db, { fecha: f, hora: '15:00', monto: 88000, experiencia: '842882' });
  reserva(G.db, { fecha: f, hora: '14:00', personas: 5, mesa: 'M3', estado: 'confirmed' });                 // lunch
  cargo(G.db, { fecha: f, hora: '11:00', monto: 210000 });                                                   // 3 on a tour, no booking in OpenTable
  const { dias, clase } = await reservadosPartido(G.d1, '2026-12-19', '2026-12-31', { rezdy: [[f, '16:00', 'mar', 2, 390000, 'RX2']] });
  assert.deepEqual(dias.get(f), { r: 6 + 5 + 2, t: 4 + 2 + 3, rec: 7, cat: 2, mesas: 5, maridaje: 2, picnic: 6 });
  assert.equal(clase.get(cata), 't');
});

test('the calendar: two numbers a day, each with its goal; the kitchen judges only the restaurant', async () => {
  const G = growth(), hoy = '2026-12-17';
  for (let i = 1; i <= 8; i++) { const s = `2026-12-${String(12 - 7 * (i - 1)).padStart(2, '0')}`; if (i <= 2) cuenta(G.db, { fecha: s, comensales: 40, items: [comida()] }); }
  for (let i = 0; i < 6; i++) cuenta(G.db, { fecha: ['2026-11-07', '2026-11-14', '2026-11-21', '2026-11-28', '2026-12-05', '2026-12-12'][i], tipo: 'TAKE_OUT', comensales: 1, items: [tour(10)], total: 700000 });
  reserva(G.db, { fecha: '2026-12-19', hora: '12:00', personas: 200, mesa: 'REC1', estado: 'confirmed', creada: ms('2026-12-01') });   // a huge tour group: not the kitchen's
  const C = await calendarioMes(G.d1, hoy, '2026-12', [{ dia: 6, p: 40 }], ms(hoy, '10:00'), undefined, [], { rezdy: [], antes: {} });
  const d = (f) => C.dias.find((x) => x.fecha === f);
  assert.deepEqual(C.columnas.find((c) => c.dia === 6), { dia: 6, p: 40, t: 10 });
  assert.deepEqual([d('2026-12-12').n, d('2026-12-12').t.n, d('2026-12-12').t.ref], [40, 10, 12]);
  assert.deepEqual([d('2026-12-19').n, d('2026-12-19').t.n, d('2026-12-19').estado], [0, 200, 'normal']);   // 200 on tours, the kitchen not full
});
