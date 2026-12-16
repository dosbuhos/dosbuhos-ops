import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clima, leer, olvidarClima, cieloDeServicio } from '../src/clima.js';

test('Open-Meteo daily arrays become one object per date', () => {
  const m = leer({ daily: { time: ['2026-12-05', '2026-12-06'], weather_code: [3, 61], temperature_2m_max: [24.4, 19], temperature_2m_min: [8, 9.5], precipitation_probability_max: [5, 70], precipitation_sum: [0, 4.2], wind_speed_10m_max: [12, 35] } });
  assert.deepEqual(m.get('2026-12-06'), { codigo: 61, servicio: null, max: 19, min: 9.5, lluvia: 70, mm: 4.2, viento: 35, horas: [] });   // no hours, no sky of service
  assert.equal(leer(null).size, 0);
});

test('service hours come hour by hour; the rest of the day is left out', () => {
  const m = leer({ daily: { time: ['2026-12-05'], temperature_2m_max: [24] }, hourly: { time: ['2026-12-05T09:00', '2026-12-05T13:00', '2026-12-05T20:00'], weather_code: [0, 61, 0], temperature_2m: [12, 21.4, 15], precipitation_probability: [0, 60, 0], wind_speed_10m: [3, 18, 4] } });
  assert.deepEqual(m.get('2026-12-05').horas, [{ h: 13, codigo: 61, temp: 21.4, lluvia: 60, viento: 18 }]);
  // the day's own sky is said from those hours: a day whose 24 hours were at worst fog (45) was clear while open
  const d = leer({ daily: { time: ['2026-12-10'], weather_code: [45], temperature_2m_max: [18.2] }, hourly: { time: [11, 12, 13, 14, 15, 16, 17, 18].map((h) => `2026-12-10T${h}:00`), weather_code: [2, 1, 2, 0, 0, 0, 0, 0] } }).get('2026-12-10');
  assert.deepEqual({ codigo: d.codigo, servicio: d.servicio }, { codigo: 45, servicio: 0 });
});

test('weather never blocks the manifest: a failing service gives an empty map, a later success is kept an hour', async () => {
  olvidarClima();
  assert.equal((await clima(1, async () => { throw new Error('offline'); })).size, 0);
  const ok = async () => ({ ok: true, json: async () => ({ daily: { time: ['2026-12-05'], weather_code: [0], temperature_2m_max: [25] } }) });
  assert.equal((await clima(2, ok)).get('2026-12-05').max, 25);
  assert.equal((await clima(3, async () => { throw new Error('offline'); })).get('2026-12-05').max, 25);
  olvidarClima();
});

test('the sky during service: what most of its hours had, rain only when it rained for two of them', () => {
  const h = (...cs) => cs.map((codigo, i) => ({ h: 11 + i, codigo }));
  assert.equal(cieloDeServicio(h(2, 1, 2, 0, 0, 0, 0, 0)), 0);        // a day whose own code was fog at dawn: clear while open
  assert.equal(cieloDeServicio(h(3, 3, 3, 3, 3, 2, 2, 2)), 3);        // overcast
  assert.equal(cieloDeServicio(h(2, 2, 0, 2, 2, 3, 1, 2)), 2);        // partly cloudy
  assert.equal(cieloDeServicio(h(45, 45, 3, 3, 2, 2, 2, 2)), 2);      // fog counts as overcast, and the median is still partly cloudy
  assert.equal(cieloDeServicio(h(0, 0, 61, 0, 0, 0, 0, 0)), 0);       // one hour of rain does not make a rainy service
  assert.equal(cieloDeServicio(h(0, 51, 63, 61, 0, 0, 0, 0)), 63);    // three hours do: the worst of them
  assert.equal(cieloDeServicio(h(61, 63)), 63); assert.equal(cieloDeServicio(h(61)), 61);
  assert.equal(cieloDeServicio([]), null); assert.equal(cieloDeServicio(undefined), null); assert.equal(cieloDeServicio([{ h: 11, codigo: null }]), null);
});
