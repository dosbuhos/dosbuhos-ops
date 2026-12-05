import test from 'node:test';
import assert from 'node:assert/strict';
import { pedir, urlActual, urlDia, lectura, registros } from '../src/wu.js';
import { actual, registro, diaDeRegistros, falsoFetch, seg, ID } from './d1.js';

const LLAVE = '0123456789abcdef0123456789abcdef';

test('the URLs ask for metric, decimals and the local day', () => {
  const a = new URL(urlActual(ID, LLAVE)), d = new URL(urlDia(ID, '2026-12-04', LLAVE));
  assert.equal(a.pathname, '/v2/pws/observations/current');
  assert.equal(d.pathname, '/v2/pws/history/all');
  for (const u of [a, d]) {
    assert.equal(u.host, 'api.weather.com');
    assert.equal(u.searchParams.get('stationId'), ID);
    assert.equal(u.searchParams.get('units'), 'm');
    assert.equal(u.searchParams.get('format'), 'json');
    assert.equal(u.searchParams.get('numericPrecision'), 'decimal');
    assert.equal(u.searchParams.get('apiKey'), LLAVE);
  }
  assert.equal(d.searchParams.get('date'), '20261204');
});

test('a good answer gives its observations; no content is a good answer with none', async () => {
  const bien = await pedir('https://x/', falsoFetch(() => ({ body: { observations: [actual(seg('2026-12-05', '17:07'))] } })));
  assert.equal(bien.ok, true); assert.equal(bien.obs.length, 1);
  const nada = await pedir('https://x/', falsoFetch(() => ({ status: 204 })));
  assert.deepEqual([nada.ok, nada.status, nada.obs.length], [true, 204, 0]);
});

test('a refused key, a reached limit and a broken answer are errors said in Spanish, never with the key', async () => {
  const no = await pedir(urlActual(ID, LLAVE), falsoFetch(() => ({ status: 401, body: { errors: [{ error: { message: `Invalid apiKey ${LLAVE}.` } }] } })));
  assert.equal(no.ok, false); assert.equal(no.status, 401); assert.match(no.error, /rechazó la llave/);
  const lim = await pedir('https://x/', falsoFetch(() => ({ status: 429 })));
  assert.match(lim.error, /Límite/);
  const otro = await pedir('https://x/', falsoFetch(() => ({ status: 500, body: { m: `fallo con ${LLAVE}` } })));
  assert.match(otro.error, /^HTTP 500/); assert.ok(!otro.error.includes(LLAVE));
  const roto = await pedir('https://x/', falsoFetch(() => ({ body: { nada: 1 } })));
  assert.equal(roto.ok, false); assert.match(roto.error, /sin observaciones/);
  const caido = await pedir(urlActual(ID, LLAVE), async () => { throw new Error(`fetch failed for ${urlActual(ID, LLAVE)}`); });
  assert.deepEqual([caido.ok, caido.status], [false, null]); assert.ok(!caido.error.includes(LLAVE));
});

test('the current observation becomes a reading in metric, with its local day', () => {
  const ts = seg('2026-12-05', '17:07'), f = lectura(actual(ts), ID, ts + 30);
  assert.equal(f.station_id, ID); assert.equal(f.ts, ts); assert.equal(f.local_date, '2026-12-05');
  assert.deepEqual([f.temp_c, f.dewpt_c, f.humidity, f.wind_dir, f.wind_kmh, f.gust_kmh, f.pressure_hpa, f.rain_rate_mmh, f.rain_day_mm, f.uv, f.solar_wm2],
    [23.3, 9.7, 42, 216, 8, 8.7, 1013.9, 0, 0, 0, 43.7]);
  assert.equal(f.flags, ''); assert.equal(f.qc, 1); assert.equal(f.fetched_at, ts + 30);
  assert.equal(JSON.parse(f.raw).metric.temp, 23.3, 'the original is kept');
});

test('a reading just before local midnight belongs to the day that is ending', () => {
  assert.equal(lectura(actual(seg('2026-12-05', '23:58')), ID, 0).local_date, '2026-12-05');
  assert.equal(lectura(actual(seg('2026-12-06', '00:01')), ID, 0).local_date, '2026-12-06');
});

test('spikes in a reading are left out and named; the original stays', () => {
  const f = lectura(actual(1_800_000_000, { uv: 191, metric: { windGust: 239.8, precipRate: 3749.3, precipTotal: 1249.7 } }), ID, 0);
  assert.deepEqual([f.uv, f.gust_kmh, f.rain_rate_mmh, f.rain_day_mm], [null, null, null, null]);
  assert.equal(f.flags, 'gust_kmh,rain_rate_mmh,rain_day_mm,uv');
  assert.equal(JSON.parse(f.raw).metric.windGust, 239.8);
  assert.equal(f.temp_c, 23.3, 'the rest of the reading stands');
});

test('an observation without a time is not a reading', () => {
  assert.equal(lectura({ ...actual(1), epoch: null }, ID, 0), null);
  assert.equal(lectura({}, ID, 0), null);
});

test('a day of archive records comes out in time order, once each, with the rain of every interval', () => {
  const obs = diaDeRegistros('2026-11-27', (i) => ({ metric: { precipTotal: i < 4 ? 0 : Math.min(34, (i - 3) * 0.5), precipRate: i >= 4 ? 2 : 0 } }));
  const filas = registros([...obs].reverse().concat(obs[10]), ID, '2026-11-27', 99);
  assert.equal(filas.length, 96);
  assert.ok(filas.every((f, i) => i === 0 || f.ts > filas[i - 1].ts));
  assert.ok(filas.every((f) => f.local_date === '2026-11-27' && f.station_id === ID && f.fetched_at === 99));
  assert.deepEqual(filas.slice(3, 6).map((f) => f.rain_mm), [0, 0.5, 0.5]);
  assert.equal(filas.reduce((a, f) => a + f.rain_mm, 0), 34);
  assert.deepEqual([filas[0].temp_avg_c, filas[0].temp_high_c, filas[0].temp_low_c, filas[0].humidity_avg, filas[0].wind_high_kmh, filas[0].pressure_max_hpa, filas[0].pressure_trend], [9.4, 9.6, 9.2, 90, 4, 1015.2, 0.1]);
  assert.ok(!('crudo' in filas[0]) && !('fuera' in filas[0]));
});

test('20 Nov 2026: the rain spike is thrown out, its records are flagged and later rain still counts', () => {
  const obs = diaDeRegistros('2026-11-20', (i) => {
    if (i < 28) return {};
    if (i === 28) return { uvHigh: 191, metric: { precipRate: 3749.3, precipTotal: 624.84 } };
    if (i === 29) return { metric: { precipRate: 3749.3, precipTotal: 1249.68 } };
    return { metric: { precipTotal: i < 60 ? 1249.68 : 1252.18 } };
  });
  const filas = registros(obs, ID, '2026-11-20', 0);
  assert.equal(filas[28].rain_mm, null); assert.equal(filas[29].rain_mm, null);
  assert.equal(filas[28].flags, 'rain_rate_mmh,rain_day_mm,uv_high,rain_mm');
  assert.equal(filas[40].rain_day_mm, null, 'the counter itself stays unusable until midnight');
  assert.equal(filas[40].rain_mm, 0);
  assert.equal(filas[60].rain_mm, 2.5);
  assert.equal(filas.reduce((a, f) => a + (f.rain_mm || 0), 0), 2.5);
});

test('240 km/h wind (23 Nov 2026) is left out of a record', () => {
  const [f] = registros([registro(seg('2026-11-23', '14:19'), { metric: { windspeedHigh: 239.8, windgustHigh: 239.8 } })], ID, '2026-11-23', 0);
  assert.deepEqual([f.wind_high_kmh, f.gust_high_kmh, f.wind_avg_kmh], [null, null, 2]);
  assert.equal(f.flags, 'wind_high_kmh,gust_high_kmh');
});

test('no observations, no rows', () => {
  assert.deepEqual(registros([], ID, '2026-01-01', 0), []);
  assert.deepEqual(registros(undefined, ID, '2026-01-01', 0), []);
});
