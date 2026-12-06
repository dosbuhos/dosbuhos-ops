// Weather Underground's API for station owners (api.weather.com, 1,500 calls a day and 30 a minute per key).
//   observations/current        the station's latest observation (within the last hour)
//   history/all?date=YYYYMMDD   every archived record of one local day (about one every 5 minutes)
// Asked in metric (units=m): °C, km/h, hPa, mm. The key travels in the URL, so a URL is never logged or returned.
import { compacta, diaLocal } from './fechas.js';
import { revisar, lluviaPorRegistro, num, quitarPicos } from './limpieza.js';

const BASE = 'https://api.weather.com/v2/pws';
const consulta = (id, key, extra = '') => `stationId=${encodeURIComponent(id)}&format=json&units=m&numericPrecision=decimal${extra}&apiKey=${encodeURIComponent(key)}`;

export const urlActual = (id, key) => `${BASE}/observations/current?${consulta(id, key)}`;
export const urlDia = (id, dia, key) => `${BASE}/history/all?${consulta(id, key, `&date=${compacta(dia)}`)}`;

/** Statuses that mean "stop calling for now": the key is refused or the limit is reached. */
export const PARAR = [401, 403, 429];

// Anything shaped like a key is removed from an error text before it is stored or logged.
const sinLlave = (s) => String(s || '').replace(/[0-9a-f]{32}/gi, '…').replace(/\s+/g, ' ').trim().slice(0, 200);

function motivo(status, cuerpo) {
  if (status === 401 || status === 403) return `Weather Underground rechazó la llave (${status})`;
  if (status === 429) return 'Límite de llamadas alcanzado (429)';
  const t = sinLlave(cuerpo);
  return t ? `HTTP ${status}: ${t}` : `HTTP ${status}`;
}

/** One call. Never throws. { ok, status, obs: [...], ms, error? } — a 204 is a good answer with no observations. */
export async function pedir(url, fetcher = fetch) {
  const t0 = Date.now();
  try {
    const r = await fetcher(url, { headers: { accept: 'application/json' } });
    const ms = Date.now() - t0;
    if (r.status === 204) return { ok: true, status: 204, obs: [], ms };
    if (!r.ok) return { ok: false, status: r.status, obs: [], ms, error: motivo(r.status, await r.text().catch(() => '')) };
    const j = await r.json().catch(() => null);
    if (!j || !Array.isArray(j.observations)) return { ok: false, status: r.status, obs: [], ms, error: 'Respuesta sin observaciones' };
    return { ok: true, status: r.status, obs: j.observations, ms };
  } catch (e) {
    return { ok: false, status: null, obs: [], ms: Date.now() - t0, error: sinLlave((e && e.message) || e) || 'Sin respuesta' };
  }
}

const entero = (v) => { const n = num(v); return n === null ? null : Math.round(n); };
const epoca = (o) => { const n = num(o?.epoch); return n !== null && n > 0 ? Math.round(n) : null; };

/** The current observation as a row of `readings`, or null when it carries no time. */
export function lectura(o, estacion, ahora) {
  const ts = epoca(o);
  if (ts === null) return null;
  const m = o.metric || {};
  const { valores, fuera } = revisar([
    ['temp_c', m.temp, 'temp'], ['dewpt_c', m.dewpt, 'dewpt'], ['humidity', o.humidity, 'humidity'],
    ['wind_dir', o.winddir, 'windDir'], ['wind_kmh', m.windSpeed, 'wind'], ['gust_kmh', m.windGust, 'gust'],
    ['pressure_hpa', m.pressure, 'pressure'],
    ['rain_rate_mmh', m.precipRate, 'rainRate'], ['rain_day_mm', m.precipTotal, 'rainDay'],
    ['uv', o.uv, 'uv'], ['solar_wm2', o.solarRadiation, 'solar'],
    ['heat_index_c', m.heatIndex, 'heatIndex'], ['wind_chill_c', m.windChill, 'windChill'],
  ]);
  return { station_id: estacion, ts, local_date: diaLocal(ts), ...valores, qc: entero(o.qcStatus), flags: fuera.join(','), raw: JSON.stringify(o), fetched_at: ahora };
}

/** One archived record as a row of `history` (without rain_mm, which needs the records around it). */
function registro(o, estacion, dia, ahora) {
  const ts = epoca(o);
  if (ts === null) return null;
  const m = o.metric || {};
  const { valores, fuera } = revisar([
    ['temp_avg_c', m.tempAvg, 'temp'], ['temp_high_c', m.tempHigh, 'temp'], ['temp_low_c', m.tempLow, 'temp'],
    ['dewpt_avg_c', m.dewptAvg, 'dewpt'], ['dewpt_high_c', m.dewptHigh, 'dewpt'], ['dewpt_low_c', m.dewptLow, 'dewpt'],
    ['humidity_avg', o.humidityAvg, 'humidity'], ['humidity_high', o.humidityHigh, 'humidity'], ['humidity_low', o.humidityLow, 'humidity'],
    ['wind_dir_avg', o.winddirAvg, 'windDir'],
    ['wind_avg_kmh', m.windspeedAvg, 'wind'], ['wind_high_kmh', m.windspeedHigh, 'wind'], ['wind_low_kmh', m.windspeedLow, 'wind'],
    ['gust_avg_kmh', m.windgustAvg, 'gust'], ['gust_high_kmh', m.windgustHigh, 'gust'], ['gust_low_kmh', m.windgustLow, 'gust'],
    ['pressure_max_hpa', m.pressureMax, 'pressure'], ['pressure_min_hpa', m.pressureMin, 'pressure'],
    ['rain_rate_mmh', m.precipRate, 'rainRate'], ['rain_day_mm', m.precipTotal, 'rainDay'],
    ['uv_high', o.uvHigh, 'uv'], ['solar_high_wm2', o.solarRadiationHigh, 'solar'],
    ['heat_index_avg_c', m.heatindexAvg, 'heatIndex'], ['heat_index_high_c', m.heatindexHigh, 'heatIndex'], ['heat_index_low_c', m.heatindexLow, 'heatIndex'],
    ['wind_chill_avg_c', m.windchillAvg, 'windChill'], ['wind_chill_high_c', m.windchillHigh, 'windChill'], ['wind_chill_low_c', m.windchillLow, 'windChill'],
  ]);
  return { station_id: estacion, ts, local_date: dia, ...valores, pressure_trend: num(m.pressureTrend), rain_mm: null, qc: entero(o.qcStatus), fuera, crudo: num(m.precipTotal), raw: JSON.stringify(o), fetched_at: ahora };
}

/**
 * A day's archive as rows of `history`, in time order, each with the rain of its interval. The rain comes from the
 * day counter as the station sent it (not the checked column), so a spike that stays in the counter does not hide the
 * rain that falls after it.
 */
export function registros(obs, estacion, dia, ahora) {
  const filas = [], vistos = new Set();
  for (const o of obs || []) {
    const f = registro(o, estacion, dia, ahora);
    if (!f || vistos.has(f.ts)) continue;
    vistos.add(f.ts); filas.push(f);
  }
  filas.sort((a, b) => a.ts - b.ts);
  quitarPicos(filas);
  const { mm, saltos } = lluviaPorRegistro(filas.map((f) => f.crudo));
  filas.forEach((f, i) => { f.rain_mm = mm[i]; if (saltos.includes(i)) f.fuera.push('rain_mm'); });
  return filas.map(({ fuera, crudo, ...f }) => ({ ...f, flags: fuera.join(',') }));
}
