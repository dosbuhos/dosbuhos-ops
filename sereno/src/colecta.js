// The collector, run by the cron every 5 minutes. For each active station:
//   1. the live reading (observations/current) into `readings`;
//   2. today's archive (history/all) into `history`, once an hour;
//   3. past days still to read, newest first, a few per run: the first run starts filling the archive back to the
//      station's first day, and yesterday is read again until it is complete.
//   4. with `extras` (the cron sets it): day summaries written by an older version are rebuilt from the archive, a
//      few per run; the forecast is read when it is due (src/pronostico.js); and the area's climate since 1981 is
//      read a block per run until it is whole, then once a week (src/clima.js).
// Calls a day to Weather Underground once the archive is full: 288 live + about 26 of archive + 8 of forecast,
// against a limit of 1,500.
import { pedir, urlActual, urlDia, lectura, registros, PARAR } from './wu.js';
import { diaLocal, inicioDia, sumarDias } from './fechas.js';
import { guardarResumen, VERSION } from './resumen.js';
import { pronosticar } from './pronostico.js';
import { PICO } from './limpieza.js';
import { leerClima } from './clima.js';
import { leerRegiones } from './regiones.js';

export const POR_VUELTA = 10;             // past days read per run (559 days fill in about five hours)
export const REFRESCO_S = 55 * 60;        // a day still open is read again when its last read is this old
export const CIERRE_S = 2 * 3600;         // a day counts as complete when read this long after its midnight
export const MAX_INTENTOS = 5;            // failed reads of a past day before it is left as "error"
export const GUARDAR_LOG_S = 14 * 86_400;
export const REHACER = 25;                // day summaries of an older version rebuilt per run

const COLS_LECTURA = ['station_id', 'ts', 'local_date', 'temp_c', 'dewpt_c', 'humidity', 'wind_dir', 'wind_kmh', 'gust_kmh', 'pressure_hpa',
  'rain_rate_mmh', 'rain_day_mm', 'uv', 'solar_wm2', 'heat_index_c', 'wind_chill_c', 'qc', 'flags', 'raw', 'fetched_at'];
const COLS_REGISTRO = ['station_id', 'ts', 'local_date', 'temp_avg_c', 'temp_high_c', 'temp_low_c', 'dewpt_avg_c', 'dewpt_high_c', 'dewpt_low_c',
  'humidity_avg', 'humidity_high', 'humidity_low', 'wind_dir_avg', 'wind_avg_kmh', 'wind_high_kmh', 'wind_low_kmh', 'gust_avg_kmh', 'gust_high_kmh', 'gust_low_kmh',
  'pressure_max_hpa', 'pressure_min_hpa', 'pressure_trend', 'rain_rate_mmh', 'rain_day_mm', 'rain_mm', 'uv_high', 'solar_high_wm2',
  'heat_index_avg_c', 'heat_index_high_c', 'heat_index_low_c', 'wind_chill_avg_c', 'wind_chill_high_c', 'wind_chill_low_c', 'qc', 'flags', 'raw', 'fetched_at'];
const insertar = (tabla, cols) => `INSERT OR REPLACE INTO ${tabla} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`;
const SQL_LECTURA = insertar('readings', COLS_LECTURA), SQL_REGISTRO = insertar('history', COLS_REGISTRO);
const nulo = (v) => (v === undefined ? null : v);

/** The key: a Secrets Store binding in production, a plain string in local dev (.dev.vars) and tests. */
export async function llave(env) {
  const b = env.WU_API_KEY;
  if (!b) return null;
  if (typeof b === 'string') return b.trim() || null;
  try { return String(await b.get() || '').trim() || null; } catch (e) { console.log('secrets store: WU_API_KEY', String(e)); return null; }
}

async function anotar(db, ahora, estacion, tipo, dia, r) {
  await db.prepare('INSERT INTO fetch_log (at, station_id, kind, day, status, ok, records, ms, error) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(ahora, estacion, tipo, dia, nulo(r.status), r.ok ? 1 : 0, r.obs ? r.obs.length : 0, nulo(r.ms), r.error || null).run();
}

/** A row in `history_days` for every day from the station's first day (or the last one listed) to today. */
async function sembrarDias(db, e, hoy) {
  const ultimo = (await db.prepare('SELECT MAX(local_date) AS d FROM history_days WHERE station_id = ?').bind(e.id).first())?.d || null;
  const desde = ultimo ? sumarDias(ultimo, 1) : (e.backfill_from && e.backfill_from <= hoy ? e.backfill_from : hoy);
  if (desde > hoy) return;
  await db.prepare(`WITH RECURSIVE d(x) AS (SELECT ?2 UNION ALL SELECT date(x, '+1 day') FROM d WHERE x < ?3)
    INSERT OR IGNORE INTO history_days (station_id, local_date) SELECT ?1, x FROM d`).bind(e.id, desde, hoy).run();
}

/** Days to read on this run: today (and any day read before it was complete) when its last read is old, then pending past days, newest first. */
async function diasPorLeer(db, estacion, hoy, ahora) {
  const viejo = ahora - REFRESCO_S;
  const abiertos = (await db.prepare(`SELECT local_date FROM history_days WHERE station_id = ?1 AND (local_date = ?2 OR status = 'partial')
    AND (fetched_at IS NULL OR fetched_at < ?3) ORDER BY local_date DESC LIMIT 3`).bind(estacion, hoy, viejo).all()).results.map((x) => x.local_date);
  const pasados = (await db.prepare(`SELECT local_date FROM history_days WHERE station_id = ?1 AND local_date < ?2
    AND (status = 'pending' OR (status = 'error' AND attempts < ?3 AND (fetched_at IS NULL OR fetched_at < ?4))) ORDER BY local_date DESC LIMIT ?5`)
    .bind(estacion, hoy, MAX_INTENTOS, viejo, POR_VUELTA).all()).results.map((x) => x.local_date);
  return [...new Set([...abiertos, ...pasados])];
}

/** Read one day's archive, store its records and rebuild the day's summary. Returns { ok, parar, records }. */
export async function leerDia(db, estacion, dia, key, ahora, fetcher = fetch, sitio = null) {
  const r = await pedir(urlDia(estacion, dia, key), fetcher);
  await anotar(db, ahora, estacion, 'history', dia, r);
  if (!r.ok) {
    const parar = PARAR.includes(r.status);
    // A refused key or a reached limit is not the day's fault: leave the day as it was, so it is read when calls work again.
    if (!parar) await db.prepare(`UPDATE history_days SET status = CASE WHEN status = 'pending' THEN 'error' ELSE status END, attempts = attempts + 1, error = ?, fetched_at = ?
      WHERE station_id = ? AND local_date = ?`).bind(r.error || 'Error', ahora, estacion, dia).run();
    return { ok: false, parar, records: 0 };
  }
  const filas = registros(r.obs, estacion, dia, ahora);
  // Replace the day whole, so a record the source corrected or dropped does not linger.
  const pasos = [db.prepare('DELETE FROM history WHERE station_id = ? AND local_date = ?').bind(estacion, dia), ...filas.map((f) => db.prepare(SQL_REGISTRO).bind(...COLS_REGISTRO.map((k) => nulo(f[k]))))];
  for (let i = 0; i < pasos.length; i += 50) await db.batch(pasos.slice(i, i + 50));
  await guardarResumen(db, estacion, dia, ahora, sitio);
  const completo = ahora >= inicioDia(sumarDias(dia, 1)) + CIERRE_S;
  const estado = !completo ? 'partial' : filas.length ? 'done' : 'empty';
  await db.prepare('UPDATE history_days SET status = ?, records = ?, attempts = 0, error = NULL, fetched_at = ? WHERE station_id = ? AND local_date = ?')
    .bind(estado, filas.length, ahora, estacion, dia).run();
  return { ok: true, parar: false, records: filas.length };
}

/** Clean a day again from the observations kept in `raw` (no call to the source), then rebuild its summaries. */
export async function limpiarDeNuevo(db, e, dia, ahora) {
  const obs = (await db.prepare('SELECT raw, fetched_at FROM history WHERE station_id = ? AND local_date = ? ORDER BY ts').bind(e.id, dia).all()).results;
  const filas = registros(obs.map((o) => { try { return JSON.parse(o.raw); } catch { return null; } }).filter(Boolean), e.id, dia, obs[0]?.fetched_at ?? ahora);
  const pasos = [db.prepare('DELETE FROM history WHERE station_id = ? AND local_date = ?').bind(e.id, dia), ...filas.map((f) => db.prepare(SQL_REGISTRO).bind(...COLS_REGISTRO.map((k) => nulo(f[k]))))];
  for (let i = 0; i < pasos.length; i += 50) await db.batch(pasos.slice(i, i + 50));
  await guardarResumen(db, e.id, dia, ahora, e);
}

/**
 * One run of the collector. Never throws for a failed call: every call is written to `fetch_log`.
 * `extras` adds the work that is not the station's own data: rebuilding old summaries, the forecast and the climate.
 */
export async function correr(env, ahoraMs = Date.now(), fetcher = fetch, { extras = false, dormir } = {}) {
  const db = env.DB, ahora = Math.floor(ahoraMs / 1000), hoy = diaLocal(ahora);
  const estaciones = (await db.prepare('SELECT id, backfill_from, lat, lon, elev_m FROM stations WHERE active = 1 ORDER BY id').all()).results;
  const key = await llave(env);
  const out = { ok: true, hoy, estaciones: [] };
  if (!key) {
    for (const e of estaciones) await anotar(db, ahora, e.id, 'current', null, { ok: false, status: null, obs: [], ms: 0, error: 'Falta la llave WU_API_KEY en el Secrets Store' });
    return { ...out, ok: false, error: 'sin llave' };
  }
  for (const e of estaciones) {
    const uno = { id: e.id, lectura: false, dias: 0, registros: 0 };
    const a = await pedir(urlActual(e.id, key), fetcher);
    await anotar(db, ahora, e.id, 'current', null, a);
    if (a.ok && a.obs[0]) {
      const f = lectura(a.obs[0], e.id, ahora);
      // A live reading far from the last few is a spike too: compared with the median of the readings of the last half hour.
      if (f && f.temp_c !== null) {
        const antes = (await db.prepare('SELECT temp_c FROM readings WHERE station_id = ? AND ts < ? AND ts >= ? AND temp_c IS NOT NULL ORDER BY ts DESC LIMIT 6').bind(e.id, f.ts, f.ts - 1800).all()).results.map((x) => x.temp_c).sort((x, y) => x - y);
        if (antes.length >= 3 && Math.abs(f.temp_c - antes[antes.length >> 1]) > PICO.temp_avg_c) { f.temp_c = null; f.heat_index_c = null; f.wind_chill_c = null; f.flags = [f.flags, 'temp_c'].filter(Boolean).join(','); }
      }
      if (f) { await db.prepare(SQL_LECTURA).bind(...COLS_LECTURA.map((k) => nulo(f[k]))).run(); uno.lectura = true; }
    }
    if (!a.ok) { out.ok = false; uno.error = a.error; }
    if (!PARAR.includes(a.status)) {
      await sembrarDias(db, e, hoy);
      for (const dia of await diasPorLeer(db, e.id, hoy, ahora)) {
        const r = await leerDia(db, e.id, dia, key, ahora, fetcher, e);
        if (r.parar) { out.ok = false; break; }
        if (r.ok) { uno.dias++; uno.registros += r.records; }
      }
    }
    if (extras) {
      const viejos = (await db.prepare('SELECT local_date FROM daily WHERE station_id = ? AND v < ? ORDER BY local_date DESC LIMIT ?').bind(e.id, VERSION, REHACER).all()).results;
      for (const d of viejos) await limpiarDeNuevo(db, e, d.local_date, ahora);
      uno.rehechos = viejos.length;
      // Neither the forecast nor the climate may stop the station's own data from being read.
      try { uno.pronostico = await pronosticar(env, e, ahora, PARAR.includes(a.status) ? null : key, fetcher, dormir); } catch (err) { console.log('pronostico', e.id, String((err && err.stack) || err)); }
      try { uno.clima = await leerClima(env, e, ahora, fetcher); } catch (err) { console.log('clima', e.id, String((err && err.stack) || err)); }
    }
    out.estaciones.push(uno);
  }
  if (extras) { try { out.regiones = await leerRegiones(env, ahora, fetcher); } catch (err) { console.log('regiones', String((err && err.stack) || err)); } }
  // Once an hour: forget calls older than two weeks.
  if (new Date(ahoraMs).getUTCMinutes() < 5) await db.prepare('DELETE FROM fetch_log WHERE at < ?').bind(ahora - GUARDAR_LOG_S).run();
  return out;
}
