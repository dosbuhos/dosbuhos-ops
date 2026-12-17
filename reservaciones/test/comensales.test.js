// Parrot's guest count with split bills counted once (src/comensales.js), as every count of people in Pulso reads it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { comensalesSql } from '../src/comensales.js';
import { vinieron } from '../src/pronostico.js';
import { growth, cuenta, reserva } from './d1.js';

const suma = async (g, fecha) => (await g.d1.prepare(`SELECT SUM(${comensalesSql()}) AS n FROM pos_orders WHERE status = 'FINISHED' AND order_type = 'DINE_IN' AND local_date = ?`).bind(fecha).first()).n;

test('a split bill counts its table once; parties that sit down together and a single odd count are left as typed', async () => {
  const g = growth(), F = '2026-12-16';
  // one group's bill split in six between 15:17 and 15:21, each part one person's dish and "7 guests"
  for (const [h, neto] of [['15:17', 86200], ['15:17', 44800], ['15:18', 62500], ['15:18', 46100], ['15:20', 44400], ['15:21', 36600]]) cuenta(g.db, { fecha: F, hora: h, mesa: 'SAL1', comensales: 7, total: Math.round(neto * 1.16), iva: Math.round(neto * 0.16) });
  assert.equal(await suma(g, F), 7);
  // two parties of 4 at the same time spend like tables of 4: both count
  for (const h of ['13:00', '13:04', '13:06']) cuenta(g.db, { fecha: F, hora: h, mesa: 'M1', comensales: 4, total: 232000, iva: 32000 });
  assert.equal(await suma(g, F), 7 + 12);
  // a single check of 7 for one glass and a salad: nothing says how many sat there, so it stays 7
  cuenta(g.db, { fecha: F, hora: '13:30', mesa: 'ARC2', comensales: 7, total: 36900, iva: 5100 });
  assert.equal(await suma(g, F), 7 + 12 + 7);
  // two parts only are not enough to call it a split bill
  const G = growth();
  for (const h of ['15:17', '15:19']) cuenta(G.db, { fecha: F, hora: h, mesa: 'SAL1', comensales: 7, total: 52200, iva: 7200 });
  assert.equal(await suma(G, F), 14);
});

test('who came on a day reads the corrected count: Wednesday 16 Dec 2026 as it happened', async () => {
  const g = growth(), F = '2026-12-16';
  reserva(g.db, { fecha: F, hora: '15:00', personas: 10, mesa: 'M9', estado: 'completed' });
  reserva(g.db, { fecha: F, hora: '14:00', personas: 5, mesa: 'ARC3', estado: 'completed' });
  for (const [h, neto] of [['15:17', 86200], ['15:17', 44800], ['15:18', 62500], ['15:18', 46100], ['15:20', 44400], ['15:21', 36600]]) cuenta(g.db, { fecha: F, hora: h, mesa: 'SAL1', comensales: 7, total: Math.round(neto * 1.16), iva: Math.round(neto * 0.16) });
  for (let i = 0; i < 6; i++) cuenta(g.db, { fecha: F, hora: '13:00', mesa: `M${i + 1}`, comensales: 5, total: 580000, iva: 80000 });
  const v = (await vinieron(g.d1, F, F, '2026-12-17')).get(F);
  // 7 + 30 restaurant guests by Parrot, 15 of them booked: 22 more came without a booking
  assert.deepEqual({ total: v.total, mesas: v.mesas, sinRest: v.sinRest }, { total: 37, mesas: 37, sinRest: 22 });
});
