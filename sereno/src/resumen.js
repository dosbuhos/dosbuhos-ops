// The day in one row (`daily`), computed from that day's archive records after their values were checked.

const r1 = (n) => (n === null ? null : Math.round(n * 10) / 10);
const r2 = (n) => (n === null ? null : Math.round(n * 100) / 100);
const tiene = (v) => v !== null && v !== undefined;

/** rows of `history` for one station and day, in time order → the columns of `daily` (null when there are no rows). */
export function resumirDia(filas) {
  if (!filas || !filas.length) return null;
  const col = (k, alt) => filas.map((f) => (tiene(f[k]) ? f[k] : alt ? f[alt] : null)).filter(tiene);
  const min = (v) => (v.length ? Math.min(...v) : null), max = (v) => (v.length ? Math.max(...v) : null);
  const avg = (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
  const cuando = (k, alt, valor) => { if (valor === null) return null; const f = filas.find((x) => (tiene(x[k]) ? x[k] : x[alt]) === valor); return f ? f.ts : null; };

  const tMin = min(col('temp_low_c', 'temp_avg_c')), tMax = max(col('temp_high_c', 'temp_avg_c'));
  const lluvia = col('rain_mm');
  return {
    records: filas.length,
    flagged: filas.filter((f) => f.flags).length,
    temp_min_c: tMin, temp_max_c: tMax, temp_avg_c: r1(avg(col('temp_avg_c'))),
    temp_min_at: cuando('temp_low_c', 'temp_avg_c', tMin), temp_max_at: cuando('temp_high_c', 'temp_avg_c', tMax),
    dewpt_min_c: min(col('dewpt_low_c', 'dewpt_avg_c')), dewpt_max_c: max(col('dewpt_high_c', 'dewpt_avg_c')),
    humidity_min: min(col('humidity_low', 'humidity_avg')), humidity_max: max(col('humidity_high', 'humidity_avg')), humidity_avg: r1(avg(col('humidity_avg'))),
    wind_avg_kmh: r1(avg(col('wind_avg_kmh'))), wind_max_kmh: max(col('wind_high_kmh', 'wind_avg_kmh')), gust_max_kmh: max(col('gust_high_kmh', 'gust_avg_kmh')),
    pressure_min_hpa: min(col('pressure_min_hpa')), pressure_max_hpa: max(col('pressure_max_hpa')),
    rain_mm: lluvia.length ? r2(lluvia.reduce((a, b) => a + b, 0)) : null,
    rain_rate_max_mmh: max(col('rain_rate_mmh')),
    uv_max: max(col('uv_high')),
    solar_max_wm2: max(col('solar_high_wm2')),
  };
}

export const COLUMNAS_DIA = ['records', 'flagged', 'temp_min_c', 'temp_max_c', 'temp_avg_c', 'temp_min_at', 'temp_max_at', 'dewpt_min_c', 'dewpt_max_c',
  'humidity_min', 'humidity_max', 'humidity_avg', 'wind_avg_kmh', 'wind_max_kmh', 'gust_max_kmh', 'pressure_min_hpa', 'pressure_max_hpa',
  'rain_mm', 'rain_rate_max_mmh', 'uv_max', 'solar_max_wm2'];

/** Rebuild the `daily` row of one station and day from what `history` holds for it. */
export async function guardarResumen(db, estacion, dia, ahora) {
  const filas = (await db.prepare('SELECT * FROM history WHERE station_id = ? AND local_date = ? ORDER BY ts').bind(estacion, dia).all()).results;
  const d = resumirDia(filas);
  if (!d) { await db.prepare('DELETE FROM daily WHERE station_id = ? AND local_date = ?').bind(estacion, dia).run(); return null; }
  await db.prepare(`INSERT OR REPLACE INTO daily (station_id, local_date, ${COLUMNAS_DIA.join(', ')}, updated_at) VALUES (?, ?, ${COLUMNAS_DIA.map(() => '?').join(', ')}, ?)`)
    .bind(estacion, dia, ...COLUMNAS_DIA.map((k) => d[k]), ahora).run();
  return d;
}
