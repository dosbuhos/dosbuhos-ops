import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clima, leer, olvidarClima } from '../src/clima.js';

test('Open-Meteo daily arrays become one object per date', () => {
  const m = leer({ daily: { time: ['2026-12-05', '2026-12-06'], weather_code: [3, 61], temperature_2m_max: [24.4, 19], temperature_2m_min: [8, 9.5], precipitation_probability_max: [5, 70], precipitation_sum: [0, 4.2], wind_speed_10m_max: [12, 35] } });
  assert.deepEqual(m.get('2026-12-06'), { codigo: 61, max: 19, min: 9.5, lluvia: 70, mm: 4.2, viento: 35, horas: [] });
  assert.equal(leer(null).size, 0);
});

test('service hours come hour by hour; the rest of the day is left out', () => {
  const m = leer({ daily: { time: ['2026-12-05'], temperature_2m_max: [24] }, hourly: { time: ['2026-12-05T09:00', '2026-12-05T13:00', '2026-12-05T20:00'], weather_code: [0, 61, 0], temperature_2m: [12, 21.4, 15], precipitation_probability: [0, 60, 0], wind_speed_10m: [3, 18, 4] } });
  assert.deepEqual(m.get('2026-12-05').horas, [{ h: 13, codigo: 61, temp: 21.4, lluvia: 60, viento: 18 }]);
});

test('weather never blocks the manifest: a failing service gives an empty map, a later success is kept an hour', async () => {
  olvidarClima();
  assert.equal((await clima(1, async () => { throw new Error('offline'); })).size, 0);
  const ok = async () => ({ ok: true, json: async () => ({ daily: { time: ['2026-12-05'], weather_code: [0], temperature_2m_max: [25] } }) });
  assert.equal((await clima(2, ok)).get('2026-12-05').max, 25);
  assert.equal((await clima(3, async () => { throw new Error('offline'); })).get('2026-12-05').max, 25);
  olvidarClima();
});
