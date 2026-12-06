// The page with made-up weather, for working on the screen without a key or a Cloudflare login:
//   node scripts/demo.mjs            then open http://localhost:8788/
//   node scripts/demo.mjs 2026-12-05T23:10   pretends it is that local time (default: now)
// It runs the real collector against a made-up Weather Underground (a dry, cool December after a wet November, a
// rain spike on 20 Nov, two days of 240 km/h "wind", a day the station was off) into an in-memory database, then
// serves public/ and answers /api/* with the real Worker.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import worker from '../src/worker.js';
import { correr } from '../src/colecta.js';
import { diaLocal, inicioDia, sumarDias } from '../src/fechas.js';
import { base, falsoFetch, ID } from '../test/d1.js';
import { REGIONES, leerRegiones } from '../src/regiones.js';
import { filas as FILAS_DEMO } from './regiones-demo.mjs';

const PUERTO = Number(process.env.PORT || 8788), DIAS = Number(process.env.DIAS || 560);
const fingida = process.argv[2] ? Date.parse(`${process.argv[2]}:00-06:00`) / 1000 : Math.floor(Date.now() / 1000);
const reales = Date.now.bind(Date), arranque = reales();
const reloj = () => fingida + Math.floor((reales() - arranque) / 1000);

// A small seeded generator, so the made-up weather is the same on every run.
let semilla = 20261205;
const azar = () => { semilla = (semilla * 1664525 + 1013904223) % 4294967296; return semilla / 4294967296; };
const r1 = (n) => Math.round(n * 10) / 10, r2 = (n) => Math.round(n * 100) / 100;

/** The weather of one local day, a record every 5 minutes up to `hasta` (epoch), shaped like history/all. */
const cache = new Map();
function dia(fecha, hasta) {
  if (!cache.has(fecha)) {
    const t0 = inicioDia(fecha), n = Math.round((Date.parse(fecha) - Date.parse('2026-01-01')) / 86_400_000);
    const estacion = Math.cos(((n - 140) / 365) * 2 * Math.PI);                    // warm in May, cool in December
    const tmin = 8 + 5 * estacion + (azar() - 0.5) * 6, tmax = 25 + 4 * estacion + (azar() - 0.5) * 5, nubes = azar();
    const mes = Number(fecha.slice(5, 7)), llueve = (mes >= 6 && mes <= 10 ? azar() < 0.45 : azar() < 0.1) || fecha === '2026-11-26' || fecha === '2026-11-27';
    const horaLluvia = 14 + azar() * 6, cuanto = llueve ? 2 + azar() * 28 : 0, apagada = fecha === '2026-11-12', frio = fecha === '2026-11-30' ? -6 : fecha === '2026-12-02' ? -4 : fecha === sumarDias(diaLocal(fingida), 2) ? -7 : fecha === sumarDias(diaLocal(fingida), 3) ? -3 : 0;
    const filas = []; let acum = 0, viento = 4;
    for (let i = 0; i < 288; i++) {
      const ts = t0 + i * 300 + 200 + Math.floor(azar() * 60), h = (i * 5) / 60;
      if (apagada && h > 3 && h < 21) continue;
      if (azar() < 0.03) continue;                                                 // the odd record that never arrives
      const sol = h > 7 && h < 18.3 ? Math.sin(((h - 7) / 11.3) * Math.PI) : 0;
      const fase = h < 6.7 ? (h + 24 - 15.5) / 15.2 : h < 15.5 ? 1 - (h - 6.7) / 8.8 : (h - 15.5) / 15.2;   // 0 at the high, 1 at the low
      const temp = tmax + frio / 2 - (tmax - tmin - frio / 2) * (0.5 - 0.5 * Math.cos(fase * Math.PI)) + (azar() - 0.5) * 0.5;
      const hum = Math.max(18, Math.min(99, 96 - (temp - tmin - frio) * 3.6 + (azar() - 0.5) * 4)), rocio = temp - (100 - hum) / 5;
      viento = Math.max(0, viento * 0.8 + (2 + sol * 9 + (azar() - 0.5) * 6) * 0.2);
      const racha = viento * (1.2 + azar() * 0.9), pres = 1015 + 3 * Math.sin((n + h / 24) / 3) - 1.8 * Math.sin(((h - 4) / 12) * Math.PI);
      const cae = llueve && h >= horaLluvia && h < horaLluvia + 2.5 ? (cuanto / 30) * (0.4 + azar() * 1.2) : 0;
      acum += cae;
      let total = acum, uv = Math.round(sol * (11 - 2 * estacion) * (1 - nubes * 0.5)), vHigh = viento * 1.25, rHigh = racha, tasa = cae * 12;
      if (fecha === '2026-11-20' && h >= 7.05) { total = acum + (h < 7.3 ? 624.84 : 1249.68); if (h < 7.4) { tasa = 3749.3; uv = 191; } }
      if ((fecha === '2026-11-23' || fecha === '2026-11-24') && i === 170) { vHigh = 239.8; rHigh = 239.8; }
      filas.push({
        stationID: ID, tz: 'America/Mexico_City', obsTimeUtc: new Date(ts * 1000).toISOString().slice(0, 19) + 'Z', obsTimeLocal: new Date((ts - 21_600) * 1000).toISOString().slice(0, 19).replace('T', ' '),
        epoch: ts, lat: 20.903054, lon: -100.681054, solarRadiationHigh: r1(sol * 980 * (1 - nubes * 0.55) * (0.9 + azar() * 0.1)), uvHigh: uv, winddirAvg: Math.round((200 + 120 * Math.sin(h / 3.8) + azar() * 40) % 360),
        humidityHigh: Math.round(Math.min(99, hum + 1)), humidityLow: Math.round(hum - 1), humidityAvg: r1(hum), qcStatus: -1,
        metric: { tempHigh: r1(temp + 0.3), tempLow: r1(temp - 0.3), tempAvg: r1(temp), windspeedHigh: r1(vHigh), windspeedLow: r1(viento * 0.5), windspeedAvg: r1(viento), windgustHigh: r1(rHigh), windgustLow: r1(viento * 0.6), windgustAvg: r1(racha * 0.8),
          dewptHigh: r1(rocio + 0.3), dewptLow: r1(rocio - 0.3), dewptAvg: r1(rocio), windchillHigh: r1(temp + 0.3), windchillLow: r1(temp - 0.3), windchillAvg: r1(temp), heatindexHigh: r1(temp + 0.3), heatindexLow: r1(temp - 0.3), heatindexAvg: r1(temp),
          pressureMax: r2(pres + 0.1), pressureMin: r2(pres - 0.1), pressureTrend: 0, precipRate: r2(tasa), precipTotal: r2(total) },
      });
    }
    cache.set(fecha, filas);
  }
  return cache.get(fecha).filter((o) => o.epoch <= hasta);
}

// ---- The made-up outside sources, drawn from the same weather so past and forecast join up ----
const hora = (t) => { const f = diaLocal(t), filas = dia(f, Infinity); return filas.reduce((a, b) => (!a || Math.abs(b.epoch - t) < Math.abs(a.epoch - t) ? b : a), null) || dia(sumarDias(f, 1), Infinity)[0]; };
const lluviaEntre = (a, b) => { let mm = 0; for (let f = diaLocal(a); f <= diaLocal(b); f = sumarDias(f, 1)) { const filas = dia(f, Infinity); for (let i = 1; i < filas.length; i++) if (filas[i].epoch > a && filas[i].epoch <= b) mm += Math.max(0, filas[i].metric.precipTotal - filas[i - 1].metric.precipTotal); } return mm > 100 ? 0 : r1(mm); };
/** MET Norway: hourly for 54 hours, then six-hourly to nine days. It runs 2.5° warm at night, as a forecast does for a cold hollow. */
function met(ahora) {
  const t0 = Math.floor(ahora / 3600) * 3600, serie = [];
  const paso = (t, tramo) => {
    const o = hora(t), h = ((t - 21_600) % 86_400) / 3600, lejos = (t - t0) / 86_400, noche = h < 8 || h >= 20, temp = o.metric.tempAvg + (noche ? 2.5 : 0.6), mm = lluviaEntre(t, t + tramo * 3600);
    const nubes = Math.round(Math.min(100, (h > 8 && h < 17 ? Math.max(0, 1 - o.solarRadiationHigh / (980 * Math.sin(((h - 7) / 11.3) * Math.PI))) * 130 : 20) + (mm > 0 ? 50 : 0)));
    const simbolo = mm > 6 ? 'heavyrain' : mm > 1 ? 'rainshowers' : mm > 0 ? 'lightrainshowers' : nubes > 75 ? 'cloudy' : nubes > 40 ? 'partlycloudy' : nubes > 15 ? 'fair' : 'clearsky';
    const det = { precipitation_amount: mm, precipitation_amount_min: r1(mm * 0.4), precipitation_amount_max: r1(mm * 1.8), probability_of_precipitation: mm > 0 ? Math.min(95, Math.round(35 + mm * 6)) : nubes > 60 ? 12 : 1, probability_of_thunder: mm > 6 ? 40 : 0 };
    const p = { time: new Date(t * 1000).toISOString().replace('.000Z', 'Z'), data: { instant: { details: { air_temperature: r1(temp), air_temperature_percentile_10: r1(temp - 1 - lejos * 0.5), air_temperature_percentile_90: r1(temp + 1 + lejos * 0.5),
      relative_humidity: o.humidityAvg, dew_point_temperature: o.metric.dewptAvg, wind_speed: r1(o.metric.windspeedAvg / 3.6 + 0.5), wind_speed_of_gust: r1(o.metric.windgustHigh / 3.6 + 1), wind_from_direction: o.winddirAvg, air_pressure_at_sea_level: o.metric.pressureMax, cloud_area_fraction: nubes, ultraviolet_index_clear_sky: o.uvHigh } } } };
    const resumen = { summary: { symbol_code: `${simbolo}${['cloudy', 'heavyrain'].includes(simbolo) ? '' : noche ? '_night' : '_day'}` }, details: det };
    if (tramo === 1) p.data.next_1_hours = resumen;
    else { const dentro = [0, 1, 2, 3, 4, 5].map((k) => hora(t + k * 3600).metric.tempAvg); p.data.next_6_hours = { ...resumen, details: { ...det, air_temperature_max: r1(Math.max(...dentro) + 0.6), air_temperature_min: r1(Math.min(...dentro) + 2) } }; }
    return p;
  };
  for (let k = 0; k < 54; k++) serie.push(paso(t0 + k * 3600, 1));
  const seis = Math.ceil((t0 + 54 * 3600) / 21_600) * 21_600;
  for (let t = seis; t < t0 + 9 * 86_400; t += 21_600) serie.push(paso(t, 6));
  return { type: 'Feature', properties: { meta: { updated_at: new Date(t0 * 1000).toISOString() }, timeseries: serie } };
}
/** Weather Underground's five days, with its sentences. */
function wu5(ahora) {
  const hoy = diaLocal(ahora), j = { validTimeLocal: [], calendarDayTemperatureMax: [], calendarDayTemperatureMin: [], temperatureMax: [], temperatureMin: [], narrative: [], qpf: [], daypart: [{ daypartName: [], temperature: [], precipChance: [], qpf: [], cloudCover: [], relativeHumidity: [], windSpeed: [], windDirection: [], uvIndex: [], iconCode: [], wxPhraseLong: [], narrative: [] }] }, p = j.daypart[0];
  const NOMBRES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  for (let i = 0; i < 6; i++) {
    const f = sumarDias(hoy, i), filas = dia(f, Infinity), tx = Math.max(...filas.map((o) => o.metric.tempHigh)), tn = Math.min(...filas.map((o) => o.metric.tempLow)) + 2, mm = lluviaEntre(inicioDia(f), inicioDia(f) + 86_400);
    const nubes = Math.round(100 - (Math.max(...filas.map((o) => o.solarRadiationHigh)) / 980) * 100), nombre = i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : NOMBRES[new Date(`${f}T12:00:00Z`).getUTCDay()], frase = mm > 2 ? 'Chubascos por la tarde' : nubes > 45 ? 'Parcialmente nublado' : 'Soleado';
    j.validTimeLocal.push(`${f}T07:00:00-0600`); j.calendarDayTemperatureMax.push(Math.round(tx)); j.calendarDayTemperatureMin.push(Math.round(tn)); j.temperatureMax.push(Math.round(tx)); j.temperatureMin.push(Math.round(tn)); j.qpf.push(r1(mm));
    j.narrative.push(`${frase}. Máxima de ${Math.round(tx)} °C y mínima de ${Math.round(tn)} °C.${tn <= 3 ? ' Posibles heladas al amanecer.' : ''}`);
    for (const noche of [0, 1]) {
      p.daypartName.push(noche ? `${nombre} por la noche` : nombre); p.temperature.push(Math.round(noche ? tn : tx)); p.precipChance.push(mm > 2 ? (noche ? 30 : 60) : 5); p.qpf.push(noche ? 0 : r1(mm)); p.cloudCover.push(noche ? Math.round(nubes / 2) : nubes);
      p.relativeHumidity.push(noche ? 70 : 35); p.windSpeed.push(noche ? 6 : 14); p.windDirection.push(noche ? 80 : 220); p.uvIndex.push(noche ? 0 : 8); p.iconCode.push(mm > 2 ? (noche ? 45 : 39) : nubes > 45 ? (noche ? 29 : 30) : noche ? 31 : 32);
      p.wxPhraseLong.push(noche ? (mm > 2 ? 'Chubascos' : 'Despejado') : frase); p.narrative.push(noche ? `Cielos despejados. Mínima de ${Math.round(tn)} °C. Vientos del E de 5 a 10 km/h.` : `${frase}. Máxima de ${Math.round(tx)} °C. Vientos del SO de 10 a 15 km/h.`);
    }
  }
  return j;
}
/** NASA POWER: 45 made-up years that warm a little, wet from June to October, with good and bad years. */
function power(inicio, fin, ahora) {
  const p = { T2M_MAX: {}, T2M_MIN: {}, PRECTOTCORR: {} }, ms = (c) => Date.UTC(Number(c.slice(0, 4)), Number(c.slice(4, 6)) - 1, Number(c.slice(6, 8)));
  const ruido = (k) => ((Math.imul(k, 2654435761) ^ (k >>> 7)) >>> 0) % 10_000 / 10_000;
  for (let t = ms(inicio); t <= ms(fin); t += 86_400e3) {
    const d = new Date(t), k = d.toISOString().slice(0, 10).replaceAll('-', ''), a = d.getUTCFullYear(), n = (t - Date.UTC(a, 0, 1)) / 86_400e3, tarde = t / 1000 > ahora - 4 * 86_400, c = Number(k);
    const onda = Math.cos(((n - 140) / 365) * 2 * Math.PI), m = d.getUTCMonth(), humedo = m >= 5 && m <= 9, anio = 0.6 + ruido(a * 13) * 0.9;
    p.T2M_MAX[k] = tarde ? -999 : r2(23.4 + 4.2 * onda + (a - 1981) * 0.028 + (ruido(c) - 0.5) * 7 - (humedo ? 1.5 : 0));
    p.T2M_MIN[k] = tarde ? -999 : r2(8.2 + 5.2 * onda + (a - 1981) * 0.03 + (ruido(c * 3) - 0.5) * 5);
    p.PRECTOTCORR[k] = tarde ? -999 : ruido(c * 7) < (humedo ? 0.42 : 0.05) ? r2((1 + ruido(c * 11) ** 2 * 34) * anio) : 0;
  }
  return { header: { fill_value: -999 }, geometry: { coordinates: [-100.681, 20.903, 2042.39] }, properties: { parameter: p } };
}

/**
 * NASA's daily answer for a region, built from the real monthly means in regiones-demo.mjs: two decades of days
 * that wander around each month's mean, so the frost, heat and rain-day counts come out plausible.
 */
function normalesDemo(lat, lon) {
  const fila = Object.entries(FILAS_DEMO).find(([id]) => { const r = REGIONES.find((x) => x[0] === id); return r ? Math.abs(r[2] - lat) < 0.01 && Math.abs(r[3] - lon) < 0.01 : Math.abs(lat - 20.903) < 0.05; });
  const [celda, , tmax, tmin, rain, sun] = fila ? fila[1] : FILAS_DEMO['est:ISANMI180'], p = { T2M_MAX: {}, T2M_MIN: {}, PRECTOTCORR: {}, ALLSKY_SFC_SW_DWN: {} };
  let semilla = Math.round(Math.abs(lat * 1000 + lon * 10)) || 7; const az = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
  const normal = () => Math.sqrt(-2 * Math.log(az() + 1e-9)) * Math.cos(2 * Math.PI * az());
  for (let a = 2001; a <= 2020; a++) for (let m = 0; m < 12; m++) for (let d = 1; d <= 28; d++) {
    const f = `${a}${String(m + 1).padStart(2, '0')}${String(d).padStart(2, '0')}`, ola = normal() * 2.4, lluvia = az() < Math.min(0.9, rain[m] / 6 + 0.05);
    p.T2M_MAX[f] = r2(tmax[m] + ola + normal() * 1.2); p.T2M_MIN[f] = r2(tmin[m] + ola * 0.8 + normal() * 1.4);
    p.PRECTOTCORR[f] = lluvia ? r2((rain[m] / Math.min(0.9, rain[m] / 6 + 0.05)) * (0.4 + az() * 1.2)) : 0; p.ALLSKY_SFC_SW_DWN[f] = r2(sun[m] * 3.6 * (0.85 + az() * 0.3));
  }
  return { header: { fill_value: -999 }, parameters: { ALLSKY_SFC_SW_DWN: { units: 'MJ/m^2/day' } }, geometry: { coordinates: [lon, lat, celda] }, properties: { parameter: p } };
}
/** NASA's UV index climatology, roughly: higher toward the tropics and with height. */
function uvDemo(lat, lon) {
  const fila = Object.entries(FILAS_DEMO).find(([id]) => { const r = REGIONES.find((x) => x[0] === id); return r && Math.abs(r[2] - lat) < 0.01 && Math.abs(r[3] - lon) < 0.01; }), alto = fila ? REGIONES.find((x) => x[0] === fila[0])[5] : 2029, nubes = fila ? fila[1][5] : FILAS_DEMO['est:ISANMI180'][5];
  const MESES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], u = {};
  MESES.forEach((k, m) => { const decl = 23.4 * Math.sin((2 * Math.PI * (m * 30.4 + 15 - 80)) / 365), cz = Math.max(0.05, Math.cos(((lat - decl) * Math.PI) / 180)); u[k] = r2(12.5 * cz ** 2.2 * (1 + alto / 1000 * 0.07) * Math.min(1, nubes[m] / 7) * 0.62); });
  return { properties: { parameter: { ALLSKY_SFC_UV_INDEX: u } } };
}

/** The made-up sources. The last archive record is also the current observation. */
const fuente = (ahora) => falsoFetch((u) => {
  if (u.hostname === 'api.met.no') return { body: met(ahora), headers: { expires: new Date((ahora + 1800) * 1000).toUTCString(), 'last-modified': new Date(ahora * 1000).toUTCString() } };
  if (u.pathname.includes('/forecast/daily/5day')) return { body: wu5(ahora) };
  if (u.pathname.includes('/temporal/climatology/')) return { body: uvDemo(Number(u.searchParams.get('latitude')), Number(u.searchParams.get('longitude'))) };
  if (u.searchParams.get('start') === '20010101') return { body: normalesDemo(Number(u.searchParams.get('latitude')), Number(u.searchParams.get('longitude'))) };
  if (u.hostname === 'power.larc.nasa.gov') return { body: power(u.searchParams.get('start'), u.searchParams.get('end'), ahora) };
  if (u.pathname.endsWith('/observations/current')) {
    const o = dia(diaLocal(ahora), ahora).at(-1) || dia(sumarDias(diaLocal(ahora), -1), ahora).at(-1), m = o.metric;
    return { body: { observations: [{ stationID: ID, obsTimeUtc: o.obsTimeUtc, obsTimeLocal: o.obsTimeLocal, neighborhood: 'San Miguel de Allende', softwareType: null, country: 'MX', solarRadiation: o.solarRadiationHigh, lon: o.lon, realtimeFrequency: null, epoch: o.epoch, lat: o.lat, uv: o.uvHigh, winddir: o.winddirAvg, humidity: Math.round(o.humidityAvg), qcStatus: -1,
      metric: { temp: m.tempAvg, heatIndex: m.heatindexAvg, dewpt: m.dewptAvg, windChill: m.windchillAvg, windSpeed: m.windspeedAvg, windGust: m.windgustHigh, pressure: m.pressureMax, precipRate: m.precipRate, precipTotal: m.precipTotal, elev: 618.4 } }] } };
  }
  const d = u.searchParams.get('date'), fecha = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`;
  const filas = dia(fecha, ahora);
  return filas.length ? { body: { observations: filas } } : { status: 204 };
});

// The filled database is kept in /tmp, keyed by the pretend hour: the second start is instant.
const archivo = process.env.VACIA ? ':memory:' : `/tmp/sereno-demo-${new Date(fingida * 1000).toISOString().slice(0, 13).replace(/\D/g, '')}-${DIAS}${process.env.A_MEDIAS ? '-medias' : ''}.db`;
const { db, d1 } = base(archivo);
const env = { DB: d1, WU_API_KEY: 'demo', ASSETS: { fetch: async () => new Response('not found', { status: 404 }) } }, extras = { extras: true, dormir: async () => {} };
if (process.env.VACIA) console.log('Base vacía: sin lecturas.');
else if (db.prepare('SELECT COUNT(*) AS n FROM daily').get().n) console.log(`Clima inventado (guardado en ${archivo}).`);
else {
  db.prepare('UPDATE stations SET backfill_from = ?').run(sumarDias(diaLocal(fingida), -(DIAS - 1)));
  // Fill the archive the way production does: one run every 5 minutes of pretend time until nothing is pending, ending now.
  // The last runs also read the forecast and the climate, a block of years each.
  const vueltas = Math.ceil(DIAS / 10) + 3;
  db.exec('BEGIN');
  for (let i = vueltas; i >= 0; i--) { const t = fingida - i * 300; await correr(env, t * 1000, fuente(t), i <= 7 ? extras : {}); }
  // Forecasts of the last three weeks as they would have been kept: 2.6° warm at night, a degree off by day.
  for (let k = 1; k <= 21; k++) for (const lead of [0, 1, 2, 3]) {
    const f = sumarDias(diaLocal(fingida), -k), d = db.prepare('SELECT temp_max_c AS tx, temp_min_c AS tn, rain_mm AS mm FROM daily WHERE local_date = ?').get(f);
    if (d) for (const [src, extra] of [['met', 0], ['wu5', 0.9]]) db.prepare('INSERT OR IGNORE INTO forecast_log (station_id, source, issued_date, target_date, lead, temp_max_c, temp_min_c, rain_mm, rain_prob) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(ID, src, sumarDias(f, -lead), f, lead, r1(d.tx + 0.8 + extra + (azar() - 0.5) * (2 + lead)), r1(d.tn + 2.6 + extra + (azar() - 0.5) * (1.5 + lead)), azar() < 0.8 ? d.mm : 0, d.mm > 1 ? 60 : 5);
  }
  db.exec('COMMIT');
  if (process.env.A_MEDIAS) db.prepare("UPDATE history_days SET status = 'pending' WHERE local_date < ?").run(sumarDias(diaLocal(fingida), -30));
  console.log(`Clima inventado: ${db.prepare('SELECT COUNT(*) AS n FROM history').get().n} registros en ${db.prepare('SELECT COUNT(*) AS n FROM daily').get().n} días, ${db.prepare('SELECT COUNT(*) AS n FROM climate_days').get().n} días de clima, ${db.prepare('SELECT COUNT(*) AS n FROM forecast_hours').get().n} horas de pronóstico.`);
}

// Wine regions in the current version, filled now if the saved database has an older one.
for (let i = 0; i < 12; i++) { const r = await leerRegiones(env, fingida, fuente(fingida)); if (!r || !r.leidas) break; }

const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PUERTO}`);
  try {
    if (url.pathname.startsWith('/api/')) {
      Date.now = () => reloj() * 1000;                                              // the Worker reads the clock; give it the pretend one
      const r = await worker.fetch(new Request(url, { method: req.method }), env).finally(() => { Date.now = reales; });
      res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); return;
    }
    const ruta = url.pathname === '/' ? '/index.html' : url.pathname;
    if (ruta.includes('..')) throw new Error('no');
    const cuerpo = await readFile(new URL(`../public${ruta}`, import.meta.url));
    res.writeHead(200, { 'content-type': TIPOS[extname(ruta)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(cuerpo);
  } catch { res.writeHead(404, { 'content-type': 'text/plain' }); res.end('No existe'); }
}).listen(PUERTO, () => console.log(`Sereno de prueba en http://localhost:${PUERTO}/ (hora fingida: ${new Date((fingida - 21_600) * 1000).toISOString().slice(0, 16).replace('T', ' ')})`));
