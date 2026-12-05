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
