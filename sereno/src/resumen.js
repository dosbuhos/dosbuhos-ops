// The day in one row (`daily`) and in twenty-four (`hourly`), computed from that day's archive records after their
// values were checked. Both are rebuilt whole every time the day's archive is read.
import { DESFASE_S, inicioDia } from './fechas.js';
import { energiaDespejada } from '../public/lib/astro.js';

/** Bumped when the summary learns something new: rows written by an older version are rebuilt by the collector. */
export const VERSION = 3;   // 3: spikes against the neighbouring records (limpieza.js) — days are re-cleaned from `raw`

const r1 = (n) => (n === null ? null : Math.round(n * 10) / 10);
const r2 = (n) => (n === null ? null : Math.round(n * 100) / 100);
const tiene = (v) => v !== null && v !== undefined;
const min = (v) => (v.length ? Math.min(...v) : null), max = (v) => (v.length ? Math.max(...v) : null);
const avg = (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
const suma = (v) => (v.length ? v.reduce((a, b) => a + b, 0) : null);

/** Seconds each record stands for: the time since the one before it, between 1 and 10 minutes (5 for the first). */
const duraciones = (filas) => filas.map((f, i) => (i ? Math.min(600, Math.max(60, f.ts - filas[i - 1].ts)) : 300));

/** Mean direction the wind came from, each record weighted by its speed. null in a calm. */
function direccionMedia(filas) {
  let x = 0, y = 0;
  for (const f of filas) if (tiene(f.wind_dir_avg) && tiene(f.wind_avg_kmh) && f.wind_avg_kmh >= 1) { x += f.wind_avg_kmh * Math.sin((f.wind_dir_avg * Math.PI) / 180); y += f.wind_avg_kmh * Math.cos((f.wind_dir_avg * Math.PI) / 180); }
  return Math.hypot(x, y) < 1e-6 ? null : Math.round(((Math.atan2(x, y) * 180) / Math.PI + 360) % 360) % 360;
}

/**
 * rows of `history` for one station and day, in time order → the columns of `daily` (null when there are no rows).
 * `sitio` is { lat, lon, elev_m }: with it the row also says how much sun a cloudless day would have given.
 */
export function resumirDia(filas, sitio = null) {
  if (!filas || !filas.length) return null;
  const col = (k, alt) => filas.map((f) => (tiene(f[k]) ? f[k] : alt ? f[alt] : null)).filter(tiene);
  const cuando = (k, alt, valor) => { if (valor === null) return null; const f = filas.find((x) => (tiene(x[k]) ? x[k] : x[alt]) === valor); return f ? f.ts : null; };
  const dt = duraciones(filas), horas = (cond) => r2(filas.reduce((s, f, i) => s + (cond(f) ? dt[i] : 0), 0) / 3600);
  const temp = (f) => f.temp_avg_c, haySol = filas.some((f) => tiene(f.solar_high_wm2)), hayViento = filas.some((f) => tiene(f.wind_avg_kmh));

  const tMin = min(col('temp_low_c', 'temp_avg_c')), tMax = max(col('temp_high_c', 'temp_avg_c')), racha = max(col('gust_high_kmh', 'gust_avg_kmh'));
  const lluvia = col('rain_mm');
  return {
    records: filas.length,
    flagged: filas.filter((f) => f.flags).length,
    temp_min_c: tMin, temp_max_c: tMax, temp_avg_c: r1(avg(col('temp_avg_c'))),
    temp_min_at: cuando('temp_low_c', 'temp_avg_c', tMin), temp_max_at: cuando('temp_high_c', 'temp_avg_c', tMax),
    dewpt_min_c: min(col('dewpt_low_c', 'dewpt_avg_c')), dewpt_max_c: max(col('dewpt_high_c', 'dewpt_avg_c')), dewpt_avg_c: r1(avg(col('dewpt_avg_c'))),
    humidity_min: min(col('humidity_low', 'humidity_avg')), humidity_max: max(col('humidity_high', 'humidity_avg')), humidity_avg: r1(avg(col('humidity_avg'))),
    wind_avg_kmh: r1(avg(col('wind_avg_kmh'))), wind_max_kmh: max(col('wind_high_kmh', 'wind_avg_kmh')), gust_max_kmh: racha, gust_max_at: cuando('gust_high_kmh', 'gust_avg_kmh', racha),
    wind_dir: direccionMedia(filas), wind_run_km: hayViento ? r1(filas.reduce((s, f, i) => s + ((f.wind_avg_kmh ?? 0) * dt[i]) / 3600, 0)) : null,
    pressure_min_hpa: min(col('pressure_min_hpa')), pressure_max_hpa: max(col('pressure_max_hpa')),
    pressure_avg_hpa: r1(avg(filas.filter((f) => tiene(f.pressure_max_hpa) && tiene(f.pressure_min_hpa)).map((f) => (f.pressure_max_hpa + f.pressure_min_hpa) / 2))),
    rain_mm: lluvia.length ? r2(suma(lluvia)) : null,
    rain_rate_max_mmh: max(col('rain_rate_mmh')),
    uv_max: max(col('uv_high')),
    solar_max_wm2: max(col('solar_high_wm2')),
    solar_mj: haySol ? r2(filas.reduce((s, f, i) => s + (f.solar_high_wm2 ?? 0) * dt[i], 0) / 1e6) : null,
    clear_mj: sitio && tiene(sitio.lat) && tiene(sitio.lon) ? r2(energiaDespejada(inicioDia(filas[0].local_date), sitio.lat, sitio.lon, sitio.elev_m || 0)) : null,
    sun_h: haySol ? horas((f) => tiene(f.solar_high_wm2) && f.solar_high_wm2 >= 120) : null,
    rain_h: horas((f) => tiene(f.rain_mm) && f.rain_mm > 0),
    frost_h: horas((f) => tiene(temp(f)) && temp(f) <= 0),
    chill_h: horas((f) => tiene(temp(f)) && temp(f) > 0 && temp(f) <= 7.2),
    heat_h: horas((f) => tiene(temp(f)) && temp(f) >= 30),
    wet_h: horas((f) => tiene(f.humidity_avg) && f.humidity_avg >= 90),
    covered: r2(Math.min(1, dt.reduce((a, b) => a + b, 0) / 86_400)),
    v: VERSION,
  };
}

/** The same rows by local hour → rows of `hourly` (without station_id). */
export function resumirHoras(filas) {
  const grupos = new Map();
  for (const f of filas || []) { const k = Math.floor((f.ts - DESFASE_S) / 3600); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(f); }
  return [...grupos].map(([k, g]) => {
    const col = (c, alt) => g.map((f) => (tiene(f[c]) ? f[c] : alt ? f[alt] : null)).filter(tiene), lluvia = col('rain_mm');
    return {
      ts: k * 3600 + DESFASE_S, local_date: g[0].local_date, hour: ((k % 24) + 24) % 24, records: g.length,
      temp_avg_c: r1(avg(col('temp_avg_c'))), temp_max_c: max(col('temp_high_c', 'temp_avg_c')), temp_min_c: min(col('temp_low_c', 'temp_avg_c')),
      dewpt_avg_c: r1(avg(col('dewpt_avg_c'))), humidity_avg: r1(avg(col('humidity_avg'))),
      wind_avg_kmh: r1(avg(col('wind_avg_kmh'))), gust_max_kmh: max(col('gust_high_kmh', 'gust_avg_kmh')), wind_dir: direccionMedia(g),
      pressure_hpa: r1(avg(g.filter((f) => tiene(f.pressure_max_hpa) && tiene(f.pressure_min_hpa)).map((f) => (f.pressure_max_hpa + f.pressure_min_hpa) / 2))),
      rain_mm: lluvia.length ? r2(suma(lluvia)) : null, rain_rate_max_mmh: max(col('rain_rate_mmh')),
      solar_avg_wm2: r1(avg(col('solar_high_wm2'))), uv_max: max(col('uv_high')),
    };
  });
}

export const COLUMNAS_DIA = ['records', 'flagged', 'temp_min_c', 'temp_max_c', 'temp_avg_c', 'temp_min_at', 'temp_max_at', 'dewpt_min_c', 'dewpt_max_c', 'dewpt_avg_c',
  'humidity_min', 'humidity_max', 'humidity_avg', 'wind_avg_kmh', 'wind_max_kmh', 'gust_max_kmh', 'gust_max_at', 'wind_dir', 'wind_run_km',
  'pressure_min_hpa', 'pressure_max_hpa', 'pressure_avg_hpa', 'rain_mm', 'rain_rate_max_mmh', 'uv_max', 'solar_max_wm2', 'solar_mj', 'clear_mj',
  'sun_h', 'rain_h', 'frost_h', 'chill_h', 'heat_h', 'wet_h', 'covered', 'v'];
export const COLUMNAS_HORA = ['ts', 'local_date', 'hour', 'records', 'temp_avg_c', 'temp_max_c', 'temp_min_c', 'dewpt_avg_c', 'humidity_avg', 'wind_avg_kmh', 'gust_max_kmh', 'wind_dir',
  'pressure_hpa', 'rain_mm', 'rain_rate_max_mmh', 'solar_avg_wm2', 'uv_max'];
// Everything the summaries read from a record; never `raw`, which is most of a row's weight.
const DE_HISTORY = 'ts, local_date, temp_avg_c, temp_high_c, temp_low_c, dewpt_avg_c, dewpt_high_c, dewpt_low_c, humidity_avg, humidity_high, humidity_low, wind_dir_avg, wind_avg_kmh, wind_high_kmh, gust_avg_kmh, gust_high_kmh, pressure_max_hpa, pressure_min_hpa, rain_rate_mmh, rain_mm, uv_high, solar_high_wm2, flags';

/** Rebuild the `daily` row and the `hourly` rows of one station and day from what `history` holds for it. */
export async function guardarResumen(db, estacion, dia, ahora, sitio = null) {
  const filas = (await db.prepare(`SELECT ${DE_HISTORY} FROM history WHERE station_id = ? AND local_date = ? ORDER BY ts`).bind(estacion, dia).all()).results;
  const donde = sitio || await db.prepare('SELECT lat, lon, elev_m FROM stations WHERE id = ?').bind(estacion).first();
  const d = resumirDia(filas, donde), pasos = [db.prepare('DELETE FROM hourly WHERE station_id = ? AND local_date = ?').bind(estacion, dia)];
  if (!d) pasos.push(db.prepare('DELETE FROM daily WHERE station_id = ? AND local_date = ?').bind(estacion, dia));
  else {
    pasos.push(db.prepare(`INSERT OR REPLACE INTO daily (station_id, local_date, ${COLUMNAS_DIA.join(', ')}, updated_at) VALUES (?, ?, ${COLUMNAS_DIA.map(() => '?').join(', ')}, ?)`)
      .bind(estacion, dia, ...COLUMNAS_DIA.map((k) => d[k] ?? null), ahora));
    const sql = `INSERT OR REPLACE INTO hourly (station_id, ${COLUMNAS_HORA.join(', ')}) VALUES (?, ${COLUMNAS_HORA.map(() => '?').join(', ')})`;
    for (const h of resumirHoras(filas)) pasos.push(db.prepare(sql).bind(estacion, ...COLUMNAS_HORA.map((k) => h[k] ?? null)));
  }
  await db.batch(pasos);
  return d;
}
