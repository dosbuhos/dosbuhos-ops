import test from 'node:test';
import assert from 'node:assert/strict';
import { revisar, lluviaPorRegistro, RANGOS } from '../src/limpieza.js';
import { esFecha, diaLocal, inicioDia, sumarDias, diasEntre, compacta } from '../src/fechas.js';

test('a value inside its range is kept, one outside is left out and named', () => {
  const { valores, fuera } = revisar([['temp_c', 23.3, 'temp'], ['gust_kmh', 239.8, 'gust'], ['uv', 191, 'uv'], ['humidity', '42', 'humidity'], ['solar_wm2', null, 'solar']]);
  assert.deepEqual(valores, { temp_c: 23.3, gust_kmh: null, uv: null, humidity: 42, solar_wm2: null });
  assert.deepEqual(fuera, ['gust_kmh', 'uv']);
});

test('a missing value is not a flag; the edges of a range are inside it', () => {
  const { valores, fuera } = revisar([['a', undefined, 'temp'], ['b', '', 'temp'], ['c', 'x', 'temp'], ['d', RANGOS.uv[1], 'uv'], ['e', 0, 'wind']]);
  assert.deepEqual(valores, { a: null, b: null, c: null, d: 16, e: 0 });
  assert.deepEqual(fuera, []);
});

test('rain per record is the increase of the day counter', () => {
  const { mm, saltos } = lluviaPorRegistro([0, 0, 0.25, 1.78, 1.78, 5.08]);
  assert.deepEqual(mm, [0, 0, 0.25, 1.53, 0, 3.3]);
  assert.deepEqual(saltos, []);
  assert.equal(mm.reduce((a, b) => a + b, 0).toFixed(2), '5.08');
});

test('the first record of a day counts what fell since midnight', () => {
  assert.deepEqual(lluviaPorRegistro([3.8, 4]).mm, [3.8, 0.2]);
});

test('a spike is not rain, and rain after it still counts (20 Nov 2026: the counter stayed at 1,250 mm)', () => {
  const { mm, saltos } = lluviaPorRegistro([0, 0, 624.84, 1249.68, 1249.68, 1250.18, 1252.68]);
  assert.deepEqual(mm, [0, 0, null, null, 0, 0.5, 2.5]);
  assert.deepEqual(saltos, [2, 3]);
});

test('a counter that goes back restarted its count', () => {
  assert.deepEqual(lluviaPorRegistro([2, 2.5, 0, 0.4]).mm, [2, 0.5, 0, 0.4]);
  assert.deepEqual(lluviaPorRegistro([2, 500, 1.2]).mm, [2, null, 1.2], 'back down from a spike');
});

test('a missing counter is unknown rain and does not move the level', () => {
  assert.deepEqual(lluviaPorRegistro([1, null, 1.5, undefined, 1.5]).mm, [1, null, 0.5, null, 0]);
});

test('rounding noise downwards is no rain', () => {
  assert.deepEqual(lluviaPorRegistro([1.27, 1.26, 1.27, 1.52]).mm, [1.27, 0, 0, 0.25]);
});

test('days in San Miguel (UTC-6, no daylight saving)', () => {
  assert.equal(diaLocal(Date.parse('2026-12-05T05:59:59Z') / 1000), '2026-12-04');
  assert.equal(diaLocal(Date.parse('2026-12-05T06:00:00Z') / 1000), '2026-12-05');
  assert.equal(diaLocal(Date.parse('2026-07-01T05:30:00Z') / 1000), '2026-06-30', 'summer too');
  assert.equal(inicioDia('2026-12-05'), Date.parse('2026-12-05T06:00:00Z') / 1000);
  assert.equal(sumarDias('2026-02-28', 1), '2026-03-01');
  assert.equal(sumarDias('2026-01-01', -1), '2025-12-31');
  assert.equal(diasEntre('2025-05-26', '2026-12-05'), 559);
  assert.equal(compacta('2026-12-05'), '20261205');
});

test('only real calendar days pass', () => {
  assert.ok(esFecha('2026-02-28'));
  for (const s of ['2026-02-31', '2026-13-01', '20261205', '2026-1-5', '', null, 20261205]) assert.equal(esFecha(s), false, String(s));
});

import { quitarPicos } from '../src/limpieza.js';
test('spikes: one wild reading, and a sensor stuck on a hot value for half an hour, are thrown out; a real dawn warm-up is not', () => {
  const t0 = 1786520000, fila = (i, t) => ({ ts: t0 + i * 300, temp_avg_c: t, temp_high_c: t + 0.3, temp_low_c: t - 0.3, dewpt_avg_c: 5, heat_index_avg_c: t, fuera: [] });
  const filas = Array.from({ length: 60 }, (_, i) => fila(i, 14 - i * 0.02));
  filas[20].temp_low_c = -18.3;                                         // one low value in an otherwise normal record
  for (let i = 40; i < 47; i++) Object.assign(filas[i], { temp_avg_c: 46.9, temp_high_c: 46.9, temp_low_c: 46.9, heat_index_avg_c: 46.9 });
  quitarPicos(filas);
  assert.equal(filas[20].temp_low_c, null); assert.deepEqual(filas[20].fuera, ['temp_low_c']); assert.equal(filas[20].temp_avg_c, 14 - 0.4);
  for (let i = 40; i < 47; i++) { assert.equal(filas[i].temp_avg_c, null); assert.equal(filas[i].heat_index_avg_c, null); assert.ok(filas[i].fuera.includes('temp_high_c')); }
  assert.ok(filas.filter((f, i) => i !== 20 && (i < 40 || i >= 47)).every((f) => !f.fuera.length));
  // Sunrise: 4° to 16° in two hours is real and stays.
  const manana = Array.from({ length: 40 }, (_, i) => fila(i, 4 + Math.max(0, i - 10) * 0.5));
  quitarPicos(manana); assert.ok(manana.every((f) => !f.fuera.length));
});
