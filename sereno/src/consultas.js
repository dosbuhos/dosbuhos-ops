// What the page and the downloads read. SELECT only.
import { DESFASE_S, diaLocal, inicioDia, sumarDias, diasEntre } from './fechas.js';
import { TOPE_LLUVIA_MM } from './limpieza.js';

const LECTURA = 'ts, local_date, temp_c, dewpt_c, humidity, wind_dir, wind_kmh, gust_kmh, pressure_hpa, rain_rate_mmh, rain_day_mm, uv, solar_wm2, heat_index_c, wind_chill_c, flags';
const tiene = (v) => v !== null && v !== undefined;
const menor = (...v) => { const x = v.filter(tiene); return x.length ? Math.min(...x) : null; };
const mayor = (...v) => { const x = v.filter(tiene); return x.length ? Math.max(...x) : null; };

export async function estaciones(db) {
  return (await db.prepare('SELECT id, name, active, backfill_from, lat, lon FROM stations ORDER BY active DESC, id').all()).results;
}

/** The station asked for, or the first active one. null when it does not exist. */
export async function estacion(db, id) {
  const todas = await estaciones(db);
  return id ? todas.find((e) => e.id === id) || null : todas.find((e) => e.active) || todas[0] || null;
}

/** How the collector is doing: the last reading, the last calls and how far the archive got, per station. */
export async function estado(db, ahora) {
  const hoy = diaLocal(ahora), out = [];
  for (const e of await estaciones(db)) {
    const ultima = await db.prepare(`SELECT ${LECTURA} FROM readings WHERE station_id = ? ORDER BY ts DESC LIMIT 1`).bind(e.id).first();
    const porEstado = Object.fromEntries((await db.prepare('SELECT status, COUNT(*) AS n FROM history_days WHERE station_id = ? GROUP BY status').bind(e.id).all()).results.map((r) => [r.status, r.n]));
    const tot = await db.prepare('SELECT COUNT(*) AS dias, SUM(records) AS registros, SUM(flagged) AS descartados, SUM(flagged > 0) AS dias_descartes, MIN(local_date) AS primero, MAX(local_date) AS ultimo FROM daily WHERE station_id = ?').bind(e.id).first();
    const error = await db.prepare('SELECT at, kind, day, status, error FROM fetch_log WHERE station_id = ? AND ok = 0 ORDER BY id DESC LIMIT 1').bind(e.id).first();
    const bien = await db.prepare('SELECT at, kind FROM fetch_log WHERE station_id = ? AND ok = 1 ORDER BY id DESC LIMIT 1').bind(e.id).first();
    const llamadas = await db.prepare('SELECT COUNT(*) AS n FROM fetch_log WHERE station_id = ? AND at >= ?').bind(e.id, inicioDia(hoy)).first();
    const n = (k) => porEstado[k] || 0;
    const total = Object.values(porEstado).reduce((a, b) => a + b, 0);
    out.push({
      id: e.id, nombre: e.name, activa: !!e.active, desde: e.backfill_from,
      ultima: ultima ? { ...ultima, hace_s: Math.max(0, ahora - ultima.ts) } : null,
      llamadas: {
        hoy: llamadas?.n || 0,
        ultima_buena: bien?.at || null,
        // An error only matters while no later call has worked.
        error: error && (!bien || error.at >= bien.at) ? { at: error.at, tipo: error.kind, dia: error.day, status: error.status, texto: error.error } : null,
      },
      archivo: {
        dias: total, leidos: n('done') + n('empty') + n('partial'), pendientes: n('pending'), sin_datos: n('empty'), con_error: n('error'),
        con_datos: tot?.dias || 0, registros: tot?.registros || 0, descartados: tot?.descartados || 0, dias_con_descartes: tot?.dias_descartes || 0,
        primero: tot?.primero || null, ultimo: tot?.ultimo || null,
      },
    });
  }
  return { ahora, hoy, estaciones: out };
}

/** Now: the last reading, today so far (the archive plus the live readings since) and yesterday. */
export async function ahoraMismo(db, e, ahora) {
  const hoy = diaLocal(ahora), ayer = sumarDias(hoy, -1);
  const ultima = await db.prepare(`SELECT ${LECTURA} FROM readings WHERE station_id = ? ORDER BY ts DESC LIMIT 1`).bind(e.id).first();
  const dias = Object.fromEntries((await db.prepare('SELECT * FROM daily WHERE station_id = ? AND local_date IN (?, ?)').bind(e.id, hoy, ayer).all()).results.map((d) => [d.local_date, d]));
  const vivo = await db.prepare('SELECT MIN(temp_c) AS tmin, MAX(temp_c) AS tmax, MAX(gust_kmh) AS racha, MAX(wind_kmh) AS viento, MAX(uv) AS uv, MAX(solar_wm2) AS solar, COUNT(*) AS n FROM readings WHERE station_id = ? AND local_date = ?').bind(e.id, hoy).first();
  const d = dias[hoy] || {};
  // Today's rain: the archive's checked sum, plus what the station's counter has risen since the archive's last record.
  const contador = ultima && ultima.local_date === hoy && tiene(ultima.rain_day_mm) ? ultima.rain_day_mm : null;
  let lluvia = contador;
  if (tiene(d.rain_mm)) {
    const ult = await db.prepare('SELECT rain_day_mm AS c FROM history WHERE station_id = ? AND local_date = ? AND rain_day_mm IS NOT NULL ORDER BY ts DESC LIMIT 1').bind(e.id, hoy).first();
    const extra = tiene(contador) && ult && contador > ult.c && contador - ult.c <= TOPE_LLUVIA_MM ? contador - ult.c : 0;
    lluvia = Math.round((d.rain_mm + extra) * 100) / 100;
  }
  return {
    ahora, hoy,
    estacion: { id: e.id, nombre: e.name },
    lectura: ultima ? { ...ultima, hace_s: Math.max(0, ahora - ultima.ts) } : null,
    dia: {
      fecha: hoy,
      temp_min_c: menor(d.temp_min_c, vivo?.tmin), temp_max_c: mayor(d.temp_max_c, vivo?.tmax),
      racha_max_kmh: mayor(d.gust_max_kmh, vivo?.racha), viento_max_kmh: mayor(d.wind_max_kmh, vivo?.viento),
      lluvia_mm: lluvia,
      uv_max: mayor(d.uv_max, vivo?.uv), solar_max_wm2: mayor(d.solar_max_wm2, vivo?.solar),
      humedad_min: tiene(d.humidity_min) ? d.humidity_min : null, humedad_max: tiene(d.humidity_max) ? d.humidity_max : null,
    },
    ayer: dias[ayer] || null,
  };
}

/**
 * Points for the charts: the archive and, after its last record, the live readings. Up to three days every archive
 * record is a point (one about every 5 minutes); a week is one point per 15 minutes and two weeks one per half hour
 * (averages, with the gust and the sun at their highest and the rain added up), so a long period stays light on a phone.
 */
export async function serie(db, e, dias, ahora) {
  const desde = ahora - dias * 86_400, caja = dias <= 3 ? 0 : dias <= 7 ? 900 : 1800;
  const h = (await db.prepare(caja
    ? `SELECT (ts / ${caja}) * ${caja} + ${caja / 2} AS ts, ROUND(AVG(temp_avg_c), 1) AS t, ROUND(AVG(humidity_avg)) AS h, ROUND(AVG(wind_avg_kmh), 1) AS v, MAX(gust_high_kmh) AS r,
        AVG((pressure_max_hpa + pressure_min_hpa) / 2) AS p, ROUND(SUM(rain_mm), 2) AS l, MAX(solar_high_wm2) AS s, MAX(uv_high) AS u, ROUND(AVG(dewpt_avg_c), 1) AS d
       FROM history WHERE station_id = ? AND ts >= ? GROUP BY ts / ${caja} ORDER BY 1`
    : `SELECT ts, temp_avg_c AS t, humidity_avg AS h, wind_avg_kmh AS v, gust_high_kmh AS r, (pressure_max_hpa + pressure_min_hpa) / 2 AS p, rain_mm AS l, solar_high_wm2 AS s, uv_high AS u, dewpt_avg_c AS d
       FROM history WHERE station_id = ? AND ts >= ? ORDER BY ts`).bind(e.id, desde).all()).results;
  const corte = h.length ? h[h.length - 1].ts : desde;
  const v = (await db.prepare(`SELECT ts, temp_c AS t, humidity AS h, wind_kmh AS v, gust_kmh AS r, pressure_hpa AS p, NULL AS l, solar_wm2 AS s, uv AS u, dewpt_c AS d
    FROM readings WHERE station_id = ? AND ts > ? ORDER BY ts`).bind(e.id, corte).all()).results;
  const fila = (x) => [x.ts, x.t, x.h, x.v, x.r, tiene(x.p) ? Math.round(x.p * 10) / 10 : null, x.l, x.s, x.u, x.d];
  return { estacion: e.id, desde, hasta: ahora, campos: ['ts', 'temp_c', 'humedad', 'viento_kmh', 'racha_kmh', 'presion_hpa', 'lluvia_mm', 'solar_wm2', 'uv', 'rocio_c'], puntos: [...h, ...v].map(fila) };
}

export async function dias(db, e, desde, hasta) {
  return (await db.prepare('SELECT * FROM daily WHERE station_id = ? AND local_date BETWEEN ? AND ? ORDER BY local_date').bind(e.id, desde, hasta).all()).results;
}

/** Each month in one row, from the day summaries. */
export async function meses(db, e) {
  return (await db.prepare(`SELECT substr(local_date, 1, 7) AS mes, COUNT(*) AS dias, MIN(temp_min_c) AS temp_min_c, MAX(temp_max_c) AS temp_max_c,
      ROUND(AVG(temp_avg_c), 1) AS temp_avg_c, ROUND(AVG(temp_min_c), 1) AS min_media_c, ROUND(AVG(temp_max_c), 1) AS max_media_c,
      ROUND(SUM(rain_mm), 1) AS rain_mm, SUM(rain_mm >= 1) AS dias_lluvia, MAX(gust_max_kmh) AS gust_max_kmh, SUM(temp_min_c <= 0) AS dias_helada, SUM(flagged) AS descartados
    FROM daily WHERE station_id = ? GROUP BY mes ORDER BY mes`).bind(e.id).all()).results;
}

// ---- Downloads ----
const horaLocal = (ts) => new Date((ts - DESFASE_S) * 1000).toISOString().slice(0, 16).replace('T', ' ');

/** For each table: [csv header, column or function], how to read a stretch of days (never the `raw` column), and how many days per query. */
export const TABLAS = {
  dias: {
    cols: [['fecha', 'local_date'], ['registros', 'records'], ['registros_con_descartes', 'flagged'], ['temp_min_c', 'temp_min_c'], ['temp_max_c', 'temp_max_c'], ['temp_prom_c', 'temp_avg_c'],
      ['rocio_min_c', 'dewpt_min_c'], ['rocio_max_c', 'dewpt_max_c'], ['humedad_min', 'humidity_min'], ['humedad_max', 'humidity_max'], ['humedad_prom', 'humidity_avg'],
      ['viento_prom_kmh', 'wind_avg_kmh'], ['viento_max_kmh', 'wind_max_kmh'], ['racha_max_kmh', 'gust_max_kmh'], ['presion_min_hpa', 'pressure_min_hpa'], ['presion_max_hpa', 'pressure_max_hpa'],
      ['lluvia_mm', 'rain_mm'], ['lluvia_intensidad_max_mmh', 'rain_rate_max_mmh'], ['uv_max', 'uv_max'], ['solar_max_wm2', 'solar_max_wm2']],
    sql: 'SELECT * FROM daily WHERE station_id = ? AND local_date BETWEEN ? AND ? ORDER BY local_date', tramo: 400,
  },
  historial: {
    cols: [['fecha_hora', (r) => horaLocal(r.ts)], ['epoch', 'ts'], ['temp_prom_c', 'temp_avg_c'], ['temp_max_c', 'temp_high_c'], ['temp_min_c', 'temp_low_c'], ['rocio_prom_c', 'dewpt_avg_c'],
      ['humedad_prom', 'humidity_avg'], ['humedad_max', 'humidity_high'], ['humedad_min', 'humidity_low'], ['viento_dir', 'wind_dir_avg'], ['viento_prom_kmh', 'wind_avg_kmh'], ['viento_max_kmh', 'wind_high_kmh'],
      ['racha_max_kmh', 'gust_high_kmh'], ['presion_max_hpa', 'pressure_max_hpa'], ['presion_min_hpa', 'pressure_min_hpa'], ['lluvia_mm', 'rain_mm'], ['lluvia_del_dia_mm', 'rain_day_mm'],
      ['lluvia_intensidad_mmh', 'rain_rate_mmh'], ['uv_max', 'uv_high'], ['solar_max_wm2', 'solar_high_wm2'], ['descartados', 'flags']],
    sql: `SELECT ts, temp_avg_c, temp_high_c, temp_low_c, dewpt_avg_c, humidity_avg, humidity_high, humidity_low, wind_dir_avg, wind_avg_kmh, wind_high_kmh, gust_high_kmh,
      pressure_max_hpa, pressure_min_hpa, rain_mm, rain_day_mm, rain_rate_mmh, uv_high, solar_high_wm2, flags FROM history WHERE station_id = ? AND local_date BETWEEN ? AND ? ORDER BY ts`, tramo: 10,
  },
  lecturas: {
    cols: [['fecha_hora', (r) => horaLocal(r.ts)], ['epoch', 'ts'], ['temp_c', 'temp_c'], ['rocio_c', 'dewpt_c'], ['humedad', 'humidity'], ['viento_dir', 'wind_dir'], ['viento_kmh', 'wind_kmh'],
      ['racha_kmh', 'gust_kmh'], ['presion_hpa', 'pressure_hpa'], ['lluvia_del_dia_mm', 'rain_day_mm'], ['lluvia_intensidad_mmh', 'rain_rate_mmh'], ['uv', 'uv'], ['solar_wm2', 'solar_wm2'], ['descartados', 'flags']],
    sql: `SELECT ${LECTURA} FROM readings WHERE station_id = ? AND local_date BETWEEN ? AND ? ORDER BY ts`, tramo: 10,
  },
};

const celda = (v) => { if (!tiene(v)) return ''; const s = String(v); return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
export const lineaCsv = (valores) => valores.map(celda).join(',') + '\r\n';

/** The CSV of one table between two days, a stretch at a time (ten days of 5-minute records) so a long period never sits in memory at once. */
export function csv(db, e, tabla, desde, hasta) {
  const t = TABLAS[tabla], enc = new TextEncoder();
  let cursor = desde, encabezado = false;
  return new ReadableStream({
    async pull(c) {
      if (!encabezado) { encabezado = true; c.enqueue(enc.encode(lineaCsv(t.cols.map((x) => x[0])))); return; }
      if (cursor > hasta) { c.close(); return; }
      const fin = [sumarDias(cursor, t.tramo - 1), hasta].sort()[0];
      const filas = (await db.prepare(t.sql).bind(e.id, cursor, fin).all()).results;
      cursor = sumarDias(fin, 1);
      c.enqueue(enc.encode(filas.map((r) => lineaCsv(t.cols.map(([, k]) => (typeof k === 'function' ? k(r) : r[k])))).join('')));
    },
  });
}

export { diasEntre };
