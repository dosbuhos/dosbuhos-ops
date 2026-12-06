import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
import { correr } from '../src/colecta.js';
import { resumirDia, resumirHoras, VERSION } from '../src/resumen.js';
import { horasMet, diasDeHoras, diasWu, tipoMet, pronosticar, AGENTE } from '../src/pronostico.js';
import { diasPower, construirClima, indiceDia, leerClima } from '../src/clima.js';
import { estacion, diario, pronostico, alfombra, rosa, clima, ahoraMismo, estado, factorSol, historico } from '../src/consultas.js';
import { et0, bulboHumedo, deltaT, dpv, beaufort, rumbo, gradosDia, diaDelAnio } from '../public/lib/meteo.js';
import { sol, luna, diaSolar, cieloDespejado, energiaDespejada } from '../public/lib/astro.js';
import { base, actual, registro, diaDeRegistros, falsoFetch, seg, ID, curva } from './d1.js';

const LLAVE = '0123456789abcdef0123456789abcdef', LAT = 20.903, LON = -100.681;
const cerca = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} ${a} is not within ${tol} of ${b}`);

// ---- The sky ----
test('the sun over the vineyard on 5 Dec 2026: rises about 7:05, sets about 18:01, tops out near 46.7°', () => {
  const d = diaSolar(seg('2026-12-05', '00:00'), LAT, LON), min = (ts) => (ts - seg('2026-12-05', '00:00')) / 60;
  cerca(min(d.salida), 7 * 60 + 5, 5, 'sunrise'); cerca(min(d.puesta), 18 * 60 + 1, 5, 'sunset'); cerca(min(d.mediodia), 12 * 60 + 33, 4, 'noon');
  cerca(d.altMax, 46.7, 0.4, 'height'); assert.ok(d.alba < d.salida && d.anochecer > d.puesta && d.salida - d.alba < 1800);
  assert.ok(sol(seg('2026-12-05', '00:30'), LAT, LON).alt < -50, 'deep night');
  const tarde = sol(seg('2026-12-05', '17:00'), LAT, LON); assert.ok(tarde.az > 220 && tarde.az < 250, 'the afternoon sun is in the southwest');
});

test('the moon: full on 24 Dec 2026, new on 9 Dec 2026, and the 2000 eclipse', () => {
  const t = (iso) => Date.parse(iso) / 1000;
  const llena = luna(t('2026-12-24T01:28:00Z'), LAT, LON); assert.ok(llena.luz > 0.985); cerca(llena.fase, 0.5, 0.02); assert.equal(llena.nombre, 'Luna llena');
  const nueva = luna(t('2026-12-09T00:52:00Z'), LAT, LON); assert.ok(nueva.luz < 0.015); assert.equal(nueva.nombre, 'Luna nueva');
  cerca(luna(t('2000-01-21T04:44:00Z'), LAT, LON).fase, 0.5, 0.01, 'eclipse');
  const creciente = luna(t('2026-12-16T12:00:00Z'), LAT, LON); assert.ok(creciente.fase > 0.2 && creciente.fase < 0.3 && creciente.nombre === 'Cuarto creciente');
});

test('a cloudless sky: nothing at night, about 800 W/m² at the December noon at 2,000 m, and about 17 MJ over that day', () => {
  assert.equal(cieloDespejado(-3, 2029), 0);
  cerca(cieloDespejado(46.7, 2029), 790, 40);
  cerca(energiaDespejada(seg('2026-12-05', '00:00'), LAT, LON, 2029), 17.5, 2);
  cerca(energiaDespejada(seg('2026-06-21', '00:00'), LAT, LON, 2029), 31, 3, 'the June solstice gives far more');
});

// ---- Worked out numbers ----
test("reference evapotranspiration matches FAO-56's worked example (Brussels, 6 July: 3.9 mm)", () => {
  cerca(et0({ tmax: 21.5, tmin: 12.3, hmax: 84, hmin: 63, viento: 2.078, rs: 22.07, lat: 50.8, elev: 100, doy: 187 }), 3.88, 0.08);
  assert.equal(et0({ tmax: 21.5, tmin: 12.3, hmax: 84, hmin: 63, viento: null, rs: 22.07, lat: 50.8, doy: 187 }), null);
});

test('wet bulb, Delta T, vapour deficit, Beaufort, compass points, degree days', () => {
  cerca(bulboHumedo(20, 100), 20, 0.05); cerca(bulboHumedo(30, 50, 0), 22.3, 0.4, 'sea level'); assert.ok(bulboHumedo(30, 50, 2029) < bulboHumedo(30, 50, 0), 'thinner air cools the wet bulb more');
  cerca(deltaT(25, 40, 2029), 25 - bulboHumedo(25, 40, 2029), 1e-9); cerca(dpv(25, 50), 1.58, 0.03); assert.equal(dpv(null, 50), null);
  assert.deepEqual([beaufort(0).fuerza, beaufort(5.9).fuerza, beaufort(6).fuerza, beaufort(45).nombre, beaufort(130).fuerza], [0, 1, 2, 'Brisa fuerte', 12]);
  assert.deepEqual([rumbo(0).letras, rumbo(225).letras, rumbo(225).palabra, rumbo(350).palabra, rumbo(-90).letras, rumbo(null)], ['N', 'SO', 'suroeste', 'norte', 'O', null]);
  assert.deepEqual([gradosDia(28, 12), gradosDia(12, 2), diaDelAnio('2026-01-01'), diaDelAnio('2026-12-31'), diaDelAnio('2024-12-31')], [10, 0, 1, 365, 366]);
});

// ---- The fuller day summary ----
const fila = (ts, o = {}) => ({ ts, local_date: '2026-12-04', temp_avg_c: 10, temp_high_c: 10.2, temp_low_c: 9.8, dewpt_avg_c: 5, humidity_avg: 60, humidity_high: 61, humidity_low: 59, wind_dir_avg: 90, wind_avg_kmh: 10, wind_high_kmh: 12,
  gust_avg_kmh: 12, gust_high_kmh: 15, pressure_max_hpa: 1015, pressure_min_hpa: 1014, rain_rate_mmh: 0, rain_mm: 0, uv_high: 0, solar_high_wm2: 0, flags: '', ...o });

test('the day row counts hours of frost, chill, heat, damp, rain and bright sun, and adds up the sunlight', () => {
  const t0 = seg('2026-12-04', '00:00');
  const filas = Array.from({ length: 288 }, (_, i) => fila(t0 + i * 300, { temp_avg_c: i < 12 ? -1 : i < 60 ? 5 : i >= 150 && i < 162 ? 31 : 15, humidity_avg: i < 24 ? 95 : 50, rain_mm: i >= 200 && i < 206 ? 1 : 0,
    solar_high_wm2: i >= 96 && i < 216 ? 600 : 0, gust_high_kmh: i === 170 ? 44 : 15 }));
  const d = resumirDia(filas, { lat: LAT, lon: LON, elev_m: 2029 });
  assert.deepEqual([d.frost_h, d.chill_h, d.heat_h, d.wet_h, d.rain_h, d.sun_h, d.covered, d.v], [1, 4, 1, 2, 0.5, 10, 1, VERSION]);
  cerca(d.solar_mj, (600 * 120 * 300) / 1e6, 0.01); cerca(d.clear_mj, 17.5, 2); assert.equal(d.rain_mm, 6);
  assert.equal(d.gust_max_kmh, 44); assert.equal(d.gust_max_at, t0 + 170 * 300); assert.equal(d.wind_dir, 90); cerca(d.wind_run_km, 240, 0.5); assert.equal(d.pressure_avg_hpa, 1014.5);
  assert.equal(resumirDia(filas).clear_mj, null, 'no site, no clear-sky figure');
  const sinSol = resumirDia(filas.map((f) => ({ ...f, solar_high_wm2: null }))); assert.deepEqual([sinSol.solar_mj, sinSol.sun_h], [null, null]);
});

test('a gap in the records is not counted as time, and the wind direction is a true mean across north', () => {
  const t0 = seg('2026-12-04', '00:00');
  const filas = [fila(t0, { wind_dir_avg: 350, temp_avg_c: -2 }), fila(t0 + 300, { wind_dir_avg: 10, temp_avg_c: -2 }), fila(t0 + 7200, { wind_dir_avg: 10, wind_avg_kmh: 0, temp_avg_c: -2 })];
  const d = resumirDia(filas);
  assert.equal(d.wind_dir, 0, '350° and 10° average to north, and the calm record does not vote');
  cerca(d.frost_h, (300 + 300 + 600) / 3600, 0.01, 'the two-hour gap counts as ten minutes at most'); assert.ok(d.covered < 0.02);
});

test('the hour table: one row per local hour with its own extremes, rain and mean wind direction', () => {
  const t0 = seg('2026-12-04', '00:00');
  const filas = [fila(t0 + 60, { temp_avg_c: 8, temp_low_c: 7.5, rain_mm: 1 }), fila(t0 + 1800, { temp_avg_c: 10, temp_high_c: 11, rain_mm: 0.5 }), fila(t0 + 3600 * 13 + 20, { temp_avg_c: 22, solar_high_wm2: 700, uv_high: 6 })];
  const h = resumirHoras(filas);
  assert.deepEqual(h.map((x) => [x.hour, x.records, x.ts]), [[0, 2, t0], [13, 1, t0 + 13 * 3600]]);
  assert.deepEqual([h[0].temp_avg_c, h[0].temp_max_c, h[0].temp_min_c, h[0].rain_mm, h[0].wind_dir, h[1].solar_avg_wm2, h[1].uv_max], [9, 11, 7.5, 1.5, 90, 700, 6]);
});

// ---- The forecast ----
const instante = (iso, temp, extra = {}, tramo = {}) => ({ time: iso, data: { instant: { details: { air_temperature: temp, air_temperature_percentile_10: temp - 1.5, air_temperature_percentile_90: temp + 1.5, relative_humidity: 50, dew_point_temperature: temp - 10, wind_speed: 2, wind_from_direction: 200, air_pressure_at_sea_level: 1015, cloud_area_fraction: 10, ...extra } }, ...tramo } });
/** A MET Norway answer from 6 Dec 2026 00:00 local: 48 hourly steps, then six-hourly to the 12th. `min` sets the low of the 7th. */
function met({ min = 4 } = {}) {
  const serie = [], t0 = Date.parse('2026-12-06T06:00:00Z');
  for (let h = 0; h < 48; h++) {
    const hora = h % 24, temp = hora === 6 && h >= 24 ? min : 12 + 8 * Math.sin(((hora - 9) / 24) * 2 * Math.PI);
    serie.push(instante(new Date(t0 + h * 3600e3).toISOString().replace('.000Z', 'Z'), Math.round(temp * 10) / 10, { wind_speed: hora === 15 ? 6 : 2 },
      { next_1_hours: { summary: { symbol_code: hora >= 7 && hora < 19 ? 'clearsky_day' : 'clearsky_night' }, details: { precipitation_amount: h === 40 ? 2.4 : 0, probability_of_precipitation: h === 40 ? 70 : 2 } }, next_6_hours: { summary: { symbol_code: 'fair_day' }, details: { air_temperature_max: 25, air_temperature_min: 1, precipitation_amount: 0 } } }));
  }
  for (let k = 0; k < 16; k++) serie.push(instante(new Date(t0 + (48 + k * 6) * 3600e3).toISOString().replace('.000Z', 'Z'), k % 4 === 1 ? 6 : 14, {}, { next_6_hours: { summary: { symbol_code: k === 6 ? 'rainshowers_day' : 'partlycloudy_day' }, details: { air_temperature_max: k % 4 === 2 ? 23 : 15, air_temperature_min: k % 4 === 1 ? 5 : 12, precipitation_amount: k === 6 ? 4 : 0, probability_of_precipitation: k === 6 ? 60 : 5 } } }));
  return { type: 'Feature', properties: { meta: { updated_at: '2026-12-06T05:00:00Z', units: {} }, timeseries: serie } };
}
/** Weather Underground's 5-day answer read at 00:10 on the 6th. */
const wu5 = () => ({
  validTimeLocal: ['2026-12-06T07:00:00-0600', '2026-12-07T07:00:00-0600', '2026-12-08T07:00:00-0600'], calendarDayTemperatureMax: [24, 25, 22], calendarDayTemperatureMin: [5, 3, 8], temperatureMax: [24, 25, 22], temperatureMin: [3, 8, 9],
  narrative: ['Soleado. Máxima de 24 °C.', 'Mayormente soleado.', 'Chubascos por la tarde.'], qpf: [0, 0, 3.2],
  daypart: [{ daypartName: ['Hoy', 'Esta noche', 'Mañana', 'Mañana por la noche', 'Martes', 'Martes por la noche'], temperature: [24, 3, 25, 8, 22, 9], precipChance: [0, 5, 10, 10, 60, 40], qpf: [0, 0, 0, 0, 3, 0.2], cloudCover: [5, 10, 20, 30, 70, 80],
    relativeHumidity: [30, 60, 35, 62, 55, 80], windSpeed: [12, 6, 14, 7, 18, 9], windDirection: [220, 200, 230, 210, 90, 80], uvIndex: [8, 0, 8, 0, 6, 0], iconCode: [32, 31, 34, 33, 39, 45],
    wxPhraseLong: ['Soleado', 'Despejado', 'Mayormente soleado', 'Mayormente despejado', 'Chubascos', 'Chubascos'], narrative: ['Cielos soleados.', 'Cielos despejados.', 'x', 'y', 'Chubascos.', 'z'] }],
});

test('MET Norway hour by hour: metres per second become km/h, six-hour steps carry their extremes, symbols become our words', () => {
  const h = horasMet(met());
  assert.equal(h.length, 64); assert.deepEqual([h[0].ts, h[0].span_h, h[48].span_h], [seg('2026-12-06', '00:00'), 1, 6]);
  assert.deepEqual([h[15].wind_kmh, h[0].wind_kmh, h[0].temp_p10_c, h[0].temp_max_c, h[49].temp_min_c, h[40].rain_mm, h[40].rain_prob, h[9].code, h[54].code], [21.6, 7.2, h[0].temp_c - 1.5, null, 5, 2.4, 70, 'despejado', 'lluvia']);
  assert.deepEqual(['clearsky_night', 'lightrainshowers_day', 'heavyrainandthunder', 'fog', 'partlycloudy_polartwilight', 'sleet', ''].map(tipoMet), ['despejado', 'llovizna', 'tormenta', 'niebla', 'medio-nublado', 'nieve', null]);
  assert.deepEqual(horasMet({}), []);
});

test('the forecast by local day: the coldest hour and when, rain added up, the windiest hour, a symbol for the day', () => {
  const d = diasDeHoras(horasMet(met({ min: -1.2 })));
  assert.deepEqual(d.map((x) => x.target_date), ['2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']);
  assert.deepEqual([d[0].whole, d[1].whole, d[2].whole, d[5].whole], [1, 1, 1, 1]);
  assert.deepEqual([d[1].temp_min_c, d[1].temp_min_at, d[1].rain_mm, d[1].rain_prob, d[1].wind_kmh, d[1].code, d[1].phrase], [-1.2, seg('2026-12-07', '06:00'), 2.4, 70, 21.6, 'despejado', 'Despejado']);
  assert.deepEqual([d[3].rain_mm, d[3].code, d[2].temp_max_c, d[2].temp_min_c], [4, 'lluvia', 23, 5]);
  const tarde = diasDeHoras(horasMet(met()).slice(15)); assert.equal(tarde[0].whole, 0, 'read in the afternoon, today is only what is left of it');
});

test("Weather Underground's five days: calendar-day extremes, day and night kept, the sentence in Spanish", () => {
  const d = diasWu(wu5());
  assert.deepEqual(d.map((x) => [x.target_date, x.temp_max_c, x.temp_min_c, x.rain_mm, x.rain_prob, x.wind_kmh, x.code, x.phrase]),
    [['2026-12-06', 24, 5, 0, 5, 12, 'despejado', 'Soleado'], ['2026-12-07', 25, 3, 0, 10, 14, 'poco-nublado', 'Mayormente soleado'], ['2026-12-08', 22, 8, 3.2, 60, 18, 'lluvia', 'Chubascos']]);
  assert.equal(d[0].text, 'Soleado. Máxima de 24 °C.'); assert.equal(JSON.parse(d[2].detail).noche.lluvia_prob, 40);
  const j = wu5(); for (const k of Object.keys(j.daypart[0])) j.daypart[0][k][0] = null; j.temperatureMax[0] = null;
  const tarde = diasWu(j); assert.deepEqual([tarde[0].whole, tarde[0].code, tarde[0].temp_max_c], [0, 'despejado', 24], 'after 3 pm the day half is gone; the night stands in');
  assert.deepEqual(diasWu({}), []);
});

/** A database with five whole days read (1–5 Dec, lows of 2°), as of 6 Dec 00:10, plus the made-up outside sources. */
async function conPronostico({ min = 4, minEstacion = 2 } = {}) {
  const { db, d1 } = base(), t = seg('2026-12-06', '00:10');
  db.prepare('UPDATE stations SET backfill_from = ?').run('2026-12-01');
  const f = falsoFetch((u, o) => {
    if (u.pathname.includes('/daily/') && u.searchParams.get('start') === '20010101') return { body: climatologia(Number(u.searchParams.get('latitude'))) };
    if (u.hostname === 'api.met.no') return o.headers?.['if-modified-since'] ? { status: 304, headers: { expires: 'Sun, 06 Dec 2026 07:40:00 GMT' } } : { body: met({ min }), headers: { expires: 'Sun, 06 Dec 2026 06:40:00 GMT', 'last-modified': 'Sun, 06 Dec 2026 05:10:00 GMT' } };
    if (u.pathname.includes('/forecast/daily/5day')) return { body: wu5() };
    if (u.hostname === 'power.larc.nasa.gov') return { body: power(u.searchParams.get('start'), u.searchParams.get('end')) };
    if (u.pathname.endsWith('/current')) return { body: { observations: [actual(t - 120)] } };
    const d = u.searchParams.get('date'), dia = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`;
    // A record every 5 minutes, as the real archive has: sun from 8:00 to 17:30, the low at 6:30, the high at 15:00.
    return { body: { observations: Array.from({ length: dia === '2026-12-06' ? 1 : 288 }, (_, i) => registro(seg(dia, '00:02') + i * 300, { solarRadiationHigh: i >= 96 && i < 210 ? 650 : 0, metric: curva(i, { lo: minEstacion, iLo: 78, hi: 24, iHi: 180, ancho: 24 }) })) } };
  });
  const env = { DB: d1, WU_API_KEY: LLAVE }, opc = { extras: true, dormir: async () => {} };
  await correr(env, t * 1000, f, opc);
  return { db, d1, t, f, env, opc };
}
/** NASA POWER, made up: a seasonal year that warms 0.02° a year, 600 mm of rain between June and September. */
function power(inicio, fin) {
  const p = { T2M_MAX: {}, T2M_MIN: {}, PRECTOTCORR: {} }, ms = (s) => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(4, 6)) - 1, Number(s.slice(6, 8)));
  for (let t = ms(inicio); t <= ms(fin); t += 86_400e3) {
    const d = new Date(t), k = d.toISOString().slice(0, 10).replaceAll('-', ''), a = d.getUTCFullYear(), n = (t - Date.UTC(a, 0, 1)) / 86_400e3, reciente = t > Date.UTC(2026, 11, 2);
    const onda = Math.cos(((n - 140) / 365) * 2 * Math.PI);
    p.T2M_MAX[k] = reciente ? -999 : Math.round((24 + 4 * onda + (a - 1981) * 0.02) * 100) / 100; p.T2M_MIN[k] = reciente ? -999 : Math.round((9 + 5 * onda) * 100) / 100;
    p.PRECTOTCORR[k] = reciente ? -999 : d.getUTCMonth() >= 5 && d.getUTCMonth() <= 8 && d.getUTCDate() % 3 === 0 ? 15 + (a % 5) : 0;
  }
  return { header: { fill_value: -999 }, properties: { parameter: p } };
}

test('the cron reads both forecasts, says who it is, and keeps the first forecast of the day for scoring', async () => {
  const { db, f, t } = await conPronostico();
  const iMet = f.pedidos.findIndex((u) => u.includes('api.met.no'));
  assert.match(f.pedidos[iMet], /locationforecast\/2\.0\/complete\?lat=20\.9030&lon=-100\.6810&altitude=2029$/);
  assert.equal(f.opciones[iMet].headers['user-agent'], AGENTE); assert.ok(!f.pedidos[iMet].includes(LLAVE));
  assert.match(f.pedidos.find((u) => u.includes('5day')), /geocode=20\.903,-100\.681&format=json&units=m&language=es-MX&apiKey=/);
  assert.deepEqual(db.prepare('SELECT source, COUNT(*) AS n FROM forecast_days GROUP BY source ORDER BY source').all().map((x) => [x.source, x.n]), [['met', 6], ['wu5', 3]]);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM forecast_hours WHERE source = 'met'").get().n, 64);
  assert.deepEqual(db.prepare("SELECT target_date, lead, temp_min_c FROM forecast_log WHERE source = 'met' ORDER BY target_date LIMIT 2").all().map((x) => [x.target_date, x.lead, x.temp_min_c]), [['2026-12-06', 0, 4], ['2026-12-07', 1, 4]]);
  const s = db.prepare("SELECT * FROM sources WHERE source = 'met'").get();
  assert.ok(s.next_at >= seg('2026-12-06', '00:41') && s.next_at <= seg('2026-12-06', '00:45'), 'not before it expires, plus a minute or four');
  assert.equal(s.last_modified, 'Sun, 06 Dec 2026 05:10:00 GMT'); assert.ok(s.raw.includes('updated_at') && s.ok_at === t);
  assert.deepEqual(db.prepare("SELECT kind, ok, records FROM fetch_log WHERE kind IN ('met', 'wu5') ORDER BY kind").all().map((x) => [x.kind, x.ok, x.records]), [['met', 1, 64], ['wu5', 1, 3]]);
});

test('MET Norway is not asked again before its answer expires, then asked with If-Modified-Since; a 304 keeps the forecast', async () => {
  const { db, f, env, opc, t } = await conPronostico();
  const llamadas = () => f.pedidos.filter((u) => u.includes('api.met.no')).length;
  await correr(env, (t + 300) * 1000, f, opc); await correr(env, (t + 1500) * 1000, f, opc);
  assert.equal(llamadas(), 1, 'still fresh');
  await correr(env, (t + 2400) * 1000, f, opc);
  assert.equal(llamadas(), 2); assert.equal(f.opciones.at(f.pedidos.findLastIndex((u) => u.includes('api.met.no'))).headers['if-modified-since'], 'Sun, 06 Dec 2026 05:10:00 GMT');
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM forecast_hours WHERE source = 'met'").get().n, 64, 'unchanged: the forecast stays');
  assert.ok(db.prepare("SELECT next_at FROM sources WHERE source = 'met'").get().next_at > seg('2026-12-06', '01:40'));
  assert.equal(f.pedidos.filter((u) => u.includes('5day')).length, 1, 'Weather Underground waits three hours');
  await correr(env, (t + 3 * 3600) * 1000, f, opc);
  assert.equal(f.pedidos.filter((u) => u.includes('5day')).length, 2);
});

test('a forecast source that fails is written down, retried in half an hour, and never stops the station from being read', async () => {
  const { db, d1 } = base(), t = seg('2026-12-06', '00:10');
  const f = falsoFetch((u) => {
    if (u.hostname === 'api.met.no') return { status: 403, body: { error: 'IllegalUserAgent' } };
    if (u.pathname.includes('5day')) throw new Error('sin red');
    if (u.hostname === 'power.larc.nasa.gov') return { status: 502 };
    if (u.pathname.endsWith('/current')) return { body: { observations: [actual(t - 120)] } };
    return { body: { observations: diaDeRegistros('2026-12-06', () => ({}), 1) } };
  });
  db.prepare('UPDATE stations SET backfill_from = ?').run('2026-12-06');
  const r = await correr({ DB: d1, WU_API_KEY: LLAVE }, t * 1000, f, { extras: true, dormir: async () => {} });
  assert.equal(r.ok, true); assert.equal(r.estaciones[0].lectura, true);
  assert.deepEqual(db.prepare('SELECT source, status, next_at - ? AS espera, error IS NOT NULL AS e FROM sources ORDER BY source').all(t).map((x) => [x.source, x.status, x.espera, x.e]), [['met', 403, 1800, 1], ['power', 502, 3600, 1], ['wu5', null, 3600, 1]]);
  assert.equal((await estado(d1, t)).estaciones[0].llamadas.error, null, 'the station itself is fine');
});

test('frost ahead: before the forecast has been scored the call is cautious; once scored it takes the forecast error off', async () => {
  const { d1, db, t } = await conPronostico({ min: 3.5 });
  const e = await estacion(d1), p = await pronostico(d1, e, t);
  assert.deepEqual([p.ajuste.listo, p.ajuste.noches], [false, 0]);
  assert.deepEqual(p.heladas.map((h) => [h.fecha, h.nivel, h.min, h.a_las]), [['2026-12-06', 'riesgo', 4, seg('2026-12-06', '03:00')], ['2026-12-07', 'riesgo', 3.5, seg('2026-12-07', '06:00')]], 'lows of 4° and 3.5° are a risk while the error is unknown; 5° is not');
  assert.deepEqual([p.heladas[1].viento, p.heladas[1].nubes], [7.2, 10], 'with the wind and the cloud of that hour');
  // Five scored nights on which the forecast ran 3° warm (it said 5°, the station read 2°).
  for (let i = 1; i <= 5; i++) db.prepare("INSERT OR REPLACE INTO forecast_log (station_id, source, issued_date, target_date, lead, temp_max_c, temp_min_c, rain_mm) VALUES (?, 'met', ?, ?, 1, 25, 5, 0)").run(ID, i === 1 ? '2026-11-30' : `2026-12-0${i - 1}`, `2026-12-0${i}`);
  const q = await pronostico(d1, e, t);
  assert.deepEqual([q.ajuste.listo, q.ajuste.noches, q.ajuste.sesgo_min], [true, 5, 3]);
  const lunes = q.heladas.find((h) => h.fecha === '2026-12-07');
  assert.deepEqual([lunes.nivel, lunes.min, lunes.min_modelo], ['riesgo', 0.5, 3.5], '3.5° forecast minus 3° of error is 0.5°: frost risk');
  assert.deepEqual([q.puntaje[0].fuente, q.puntaje[0].dias, q.puntaje[0].n, q.puntaje[0].error_min, q.puntaje[0].sesgo_min, q.puntaje[0].error_max, q.puntaje[0].lluvia_bien], ['met', 1, 5, 3, 3, 1, 5]);
  assert.equal(q.pares.length, 5); assert.deepEqual([q.pares[0].min_p, q.pares[0].min_m], [5, 2]);
  const frio = await conPronostico({ min: -2 });
  assert.equal((await pronostico(frio.d1, await estacion(frio.d1), frio.t)).heladas.find((h) => h.fecha === '2026-12-07').nivel, 'helada');
});

test('the forecast for the page: hours from now on, both sources side by side for each day', async () => {
  const { d1, t } = await conPronostico();
  const p = await pronostico(d1, await estacion(d1), t);
  assert.equal(p.horas.campos.length, p.horas.filas[0].length); assert.equal(p.horas.filas.length, 64);
  assert.deepEqual(p.dias.slice(0, 3).map((d) => [d.fecha, d.met.tmax, d.wu?.tmax, d.wu?.texto]), [['2026-12-06', 20, 24, 'Soleado. Máxima de 24 °C.'], ['2026-12-07', 20, 25, 'Mayormente soleado.'], ['2026-12-08', 23, 22, 'Chubascos por la tarde.']]);
  assert.equal(p.dias[2].wu.noche.lluvia_prob, 40); assert.equal(p.dias[4].wu, null);
  assert.ok(p.fuentes.met.leido === t && p.fuentes.wu5.leido === t);
});

// ---- The area's climate ----
test("NASA's days: -999 is nothing, and days with nothing at all are left out", () => {
  const d = diasPower(power('20261130', '20261205'));
  assert.deepEqual(d.map((x) => x[0]), ['2026-11-30', '2026-12-01', '2026-12-02']); assert.equal(d[0].length, 4); assert.ok(d[0][1] > 15 && d[0][3] === 0);
  assert.deepEqual(diasPower({}), []); assert.deepEqual([indiceDia('2026-01-01'), indiceDia('2024-02-29'), indiceDia('2026-03-01'), indiceDia('2026-12-31')], [0, 59, 60, 365]);
});

test('45 years boiled down: normals over 1991-2020, records with their year, months, and each year adding up its rain', () => {
  const filas = diasPower(power('19810101', '20261202')).map(([date, tmax, tmin, rain]) => ({ date, tmax, tmin, rain }));
  const c = construirClima(filas);
  assert.deepEqual([c.desde, c.hasta, c.base, c.anios.length, c.dia.tmax.length], ['1981-01-01', '2026-12-02', [1991, 2020], 46, 366]);
  cerca(c.dia.tmax[indiceDia('2026-05-20')], 28.5, 0.3, 'the warm end of the year'); cerca(c.dia.tmin[indiceDia('2026-11-19')], 4.1, 0.3, 'the cold end');
  assert.ok(c.dia.tmax10[100] <= c.dia.tmax[100] && c.dia.tmax[100] <= c.dia.tmax90[100]);
  assert.equal(c.dia.recMaxA[indiceDia('2026-05-20')], 2026, 'the warmest 20 May is the latest, since the made-up years warm'); assert.equal(c.dia.recMinA[10] >= 1981, true);
  assert.deepEqual([c.mes.lluvia[0], c.mes.lluvia[11], c.mes.dias[0]], [0, 0, 0]); assert.ok(c.mes.lluvia[6] > 150 && c.mes.dias[6] === 10 && c.mes.lluvia10[6] <= c.mes.lluvia[6]);
  const a2000 = c.anios.find((x) => x.a === 2000); assert.ok(a2000.entero && a2000.lluvia > 500 && a2000.meses[6] > 100 && a2000.meses[0] === 0);
  assert.equal(c.anios.at(-1).lluvia !== null, false, '2026 is not whole yet'); assert.equal(c.anios.at(-1).meses[11], null);
  const k = c.curvas.anios.indexOf(2000); assert.equal(c.curvas.acum[k].length, 74); assert.equal(c.curvas.acum[k][0], 0); assert.equal(c.curvas.acum[k].at(-1), a2000.lluvia);
  assert.equal(c.curvas.acum.at(-1).at(-1), null, 'the running year stops where its data stops');
  cerca(c.dia.acum.at(-1), c.mes.lluvia.reduce((s, x) => s + x, 0), 0.6, 'the normal year adds up to the normal months'); assert.equal(c.dia.acum[100], 0);
  assert.equal(construirClima([]), null);
});

test('the climate is read a block of years per run until it is whole, then once a week', async () => {
  const { db, d1, f, env, opc, t } = await conPronostico();
  const nasa = () => f.pedidos.filter((u) => u.includes('/temporal/daily/') && !u.includes('start=20010101'));
  assert.match(nasa()[0], /parameters=T2M_MAX,T2M_MIN,PRECTOTCORR&community=AG&longitude=-100\.681&latitude=20\.903&start=19810101&end=19881231&format=JSON$/);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM climate_days').get().n, 2922); assert.equal(db.prepare('SELECT COUNT(*) AS n FROM climate').get().n, 0);
  for (let i = 1; i <= 6; i++) await correr(env, (t + i * 300) * 1000, f, opc);
  assert.deepEqual(nasa().map((u) => u.match(/start=(\d+)&end=(\d+)/).slice(1).join('-')), ['19810101-19881231', '19890101-19961231', '19970101-20041231', '20050101-20121231', '20130101-20201231', '20210101-20261206']);
  const c = await clima(d1, await estacion(d1));
  assert.deepEqual([c.clima.desde, c.clima.hasta, c.clima.base], ['1981-01-01', '2026-12-02', [1991, 2020]]);
  assert.equal(c.ajuste.dias, 2, 'the 1st and 2nd of December are in both'); assert.equal(c.ajuste.tmax[11], null, 'too few days in common to trust an offset');
  await correr(env, (t + 86_400) * 1000, f, opc); assert.equal(nasa().length, 6, 'a day later: nothing to do');
  await correr(env, (t + 7 * 86_400 + 2100) * 1000, f, opc);
  assert.match(nasa().at(-1), /start=20261029&end=20261213/, 'a week later: the last 45 days again');
});

// ---- What the page asks for ----
test('every day as a short row, with evapotranspiration and degree days worked out', async () => {
  const { d1, t } = await conPronostico();
  const e = await estacion(d1), d = await diario(d1, e, '2026-12-01', '2026-12-06'), col = (k) => d.campos.indexOf(k);
  assert.equal(d.filas.length, 6); assert.equal(d.campos.length, d.filas[0].length); assert.equal(d.factor_sol, 1);
  const uno = d.filas[0];
  assert.deepEqual([uno[col('fecha')], uno[col('tmin')], uno[col('tmax')], uno[col('lluvia')], uno[col('cubierto')]], ['2026-12-01', 2, 24, 0, 1]);
  cerca(uno[col('gdd')], 3, 0.01); assert.ok(uno[col('et0')] > 1 && uno[col('et0')] < 6, `a plausible ${uno[col('et0')]} mm`); assert.ok(uno[col('sol_h')] > 9 && uno[col('energia')] > 15 && uno[col('despejado')] > 15);
  assert.equal(d.filas[5][col('et0')], null, 'a day barely begun has no evapotranspiration yet');
  assert.deepEqual(await factorSol(d1, ID), { k: 1, dias: 5 });
  const a = await ahoraMismo(d1, e, t);
  assert.deepEqual([a.estacion.lat, a.estacion.elev, a.lluvia.mes_mm, a.extremos.min, a.extremos.max, a.rosa.calma], [20.903, 2029, 0, 2, 24, 0]); assert.equal(a.rosa.sectores[8], 100, 'all of it from the south');
  assert.ok(a.hace24 && a.hace24.temp_c === 9.4); assert.equal(a.presion_3h, 1015.1);
});

test('a year hour by hour, and the wind rose of a period', async () => {
  const { d1 } = await conPronostico(), e = await estacion(d1);
  const al = await alfombra(d1, e, '2026-12-01', '2026-12-05', 'temp');
  assert.deepEqual([al.dias.length, al.horas[0].length, al.horas[0][0]], [5, 24, 9.4]);
  const r = await rosa(d1, e, '2026-12-01', '2026-12-05');
  assert.equal(r.horas, 120); assert.equal(r.calma, 0); assert.equal(r.cuenta[8][0], 120, 'a light wind from the south, every hour');
});

test('routes of the new page', async () => {
  const { d1 } = await conPronostico();
  const pedir = (ruta) => worker.fetch(new Request(`https://sereno.test${ruta}`), { DB: d1, ASSETS: { fetch: async () => new Response('pagina') } });
  for (const ruta of ['/api/pronostico', '/api/diario', '/api/clima', '/api/alfombra?m=lluvia', '/api/rosa?desde=2026-12-01&hasta=2026-12-05', '/api/serie?desde=1796500000&hasta=1796600000', '/api/csv?t=horas']) assert.equal((await pedir(ruta)).status, 200, ruta);
  assert.equal((await pedir('/api/alfombra?m=secretos')).status, 400); assert.equal((await pedir('/api/alfombra?desde=2025-01-01&hasta=2026-12-01')).status, 400);
  assert.ok((await (await pedir('/api/diario')).json()).filas.length >= 5, 'no dates: the whole record');
  assert.match((await pedir('/api/clima')).headers.get('cache-control'), /max-age/);
  assert.match(await (await pedir('/api/csv?t=horas&desde=2026-12-01&hasta=2026-12-01')).text(), /^fecha_hora,epoch,registros,temp_prom_c/);
});

test('a month in every year: the same days compared, a running month cut where the area data ends', async () => {
  const { d1, env, f, opc, t } = await conPronostico();
  for (let i = 1; i <= 6; i++) await correr(env, (t + i * 300) * 1000, f, opc);
  const e = await estacion(d1);
  const jul = await historico(d1, e, 2020, 7);
  assert.equal(jul.zona.length, 46, '1981 to 2026'); assert.equal(jul.zona[0].a, 1981); assert.equal(jul.largo, 31);
  const a = jul.zona.find((x) => x.a === 2000); assert.equal(a.n, 31); assert.equal(a.dias_lluvia, 10); assert.deepEqual([a.lluvia, a.heladas], [150, 0]);
  const dic = await historico(d1, e, 2026, 12);
  assert.equal(dic.hasta, '02', 'December 2026 runs to the 2nd in the made-up area data'); assert.equal(dic.zona.at(-1).a, 2026); assert.ok(dic.zona.every((x) => x.n === 2));
  assert.deepEqual(dic.propia.map((x) => [x.a, x.n]), [[2026, 2]]);
  const anio = await historico(d1, e, 2026, 0);
  assert.equal(anio.hasta, '12-02'); assert.ok(anio.zona.length >= 45);
  const pedir = (ruta) => worker.fetch(new Request(`https://sereno.test${ruta}`), { DB: d1, ASSETS: { fetch: async () => new Response('') } });
  assert.equal((await pedir('/api/historico?anio=2025&mes=11')).status, 200); assert.equal((await pedir('/api/historico?mes=13')).status, 400); assert.equal((await pedir("/api/historico?mes=0&hasta=x'")).status, 400);
});

/** NASA's daily values for 2001-2020, made up: warmer towards the equator, summer in the hemisphere's summer. Two days a month are enough. */
function climatologia(lat) {
  const p = { T2M_MAX: {}, T2M_MIN: {}, PRECTOTCORR: {}, ALLSKY_SFC_SW_DWN: {} }, base = 30 - Math.abs(lat) * 0.35;
  for (let a = 2001; a <= 2020; a++) for (let m = 0; m < 12; m++) for (const d of ['05', '20']) {
    const k = `${a}${String(m + 1).padStart(2, '0')}${d}`, onda = Math.cos(((m - (lat >= 0 ? 6 : 0)) / 12) * 2 * Math.PI);
    p.T2M_MAX[k] = base + 6 * onda; p.T2M_MIN[k] = base - 12 + 5 * onda; p.PRECTOTCORR[k] = 1 + onda; p.ALLSKY_SFC_SW_DWN[k] = (5 + 2 * onda) * 3.6;
  }
  return { header: { fill_value: -999 }, parameters: { ALLSKY_SFC_SW_DWN: { units: 'MJ/m^2/day' } }, geometry: { coordinates: [0, lat, 300] }, properties: { parameter: p } };
}

test('wine regions: read a few per run with the station spot first, then left alone for a year', async () => {
  const { d1, db, env, f, opc, t } = await conPronostico();
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM regions').get().n, 6);
  assert.ok(db.prepare("SELECT 1 FROM regions WHERE id = 'est:ISANMI180'").get(), 'the station spot goes first');
  for (let i = 1; i <= 12; i++) await correr(env, (t + i * 300) * 1000, f, opc);
  const r = await (await worker.fetch(new Request('https://sereno.test/api/regiones'), { DB: d1, ASSETS: { fetch: async () => new Response('') } })).json();
  assert.equal(r.regiones.length, r.total + 1); const bx = r.regiones.find((x) => x.id === 'bordeaux');
  assert.deepEqual([bx.cosecha, bx.tmax.length, bx.sun.length, bx.elev], [9, 12, 12, 300]); assert.ok(bx.tmax[6] > bx.tmax[0], 'July is warmer than January in Bordeaux'); assert.equal(bx.sun[6], 7, 'sunlight in kWh, not MJ');
  const antes = f.pedidos.filter((u) => u.includes('start=20010101')).length;
  await correr(env, (t + 30 * 86_400) * 1000, f, opc);
  assert.equal(f.pedidos.filter((u) => u.includes('start=20010101')).length, antes, 'a month later: nothing to read');
});

test('regions: temperatures moved to the vineyard height, day counts kept per threshold', async () => {
  const { normales, FRIO, CALOR } = await import('../src/regiones.js');
  const p = { T2M_MAX: {}, T2M_MIN: {}, PRECTOTCORR: {}, ALLSKY_SFC_SW_DWN: {} };
  for (let m = 1; m <= 12; m++) for (let d = 1; d <= 10; d++) { const f = `2010${String(m).padStart(2, '0')}${String(d).padStart(2, '0')}`; p.T2M_MAX[f] = 30; p.T2M_MIN[f] = -1; p.PRECTOTCORR[f] = d <= 3 ? 5 : 0; p.ALLSKY_SFC_SW_DWN[f] = 18; }
  const x = normales({ header: { fill_value: -999 }, geometry: { coordinates: [0, 0, 1000] }, properties: { parameter: p } }, 0).normales;
  assert.equal(x.ajuste, 6.5);
  assert.equal(x.tmax[0], 36.5); assert.equal(x.tmin[0], 5.5);
  assert.equal(x.frio[0][FRIO.indexOf(0)], 0);            // -1 at 1000 m is 5.5 at sea level: no frost
  assert.equal(x.calor[0][CALOR.indexOf(35)], 10);
  assert.equal(x.dlluvia[0], 3);
  const { indices, parecidos, escalas } = await import('../public/lib/vino.js');
  const r = { lat: 47, tmax: Array(12).fill(25), tmin: Array(12).fill(10), rain: Array(12).fill(2), sun: Array(12).fill(5), frio: x.frio, calor: x.calor, dlluvia: x.dlluvia };
  const i = indices(r, 9);
  assert.equal(i.madurez.noches, 10); assert.equal(i.madurez.t, 17.5); assert.equal(i.madurez.dlluvia, 6);
  const otra = indices({ ...r, tmin: Array(12).fill(16) }, 9);
  assert.deepEqual(parecidos(i, [i, otra], escalas([i, i, otra])), [100, 0]);
});
