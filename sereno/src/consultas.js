// What the page and the downloads read. SELECT only.
import { DESFASE_S, diaLocal, inicioDia, sumarDias, diasEntre } from './fechas.js';
import { TOPE_LLUVIA_MM } from './limpieza.js';
import { et0, gradosDia, diaDelAnio } from '../public/lib/meteo.js';

const LECTURA = 'ts, local_date, temp_c, dewpt_c, humidity, wind_dir, wind_kmh, gust_kmh, pressure_hpa, rain_rate_mmh, rain_day_mm, uv, solar_wm2, heat_index_c, wind_chill_c, flags';
const tiene = (v) => v !== null && v !== undefined;
const menor = (...v) => { const x = v.filter(tiene); return x.length ? Math.min(...x) : null; };
const mayor = (...v) => { const x = v.filter(tiene); return x.length ? Math.max(...x) : null; };
const r1 = (v) => (tiene(v) ? Math.round(v * 10) / 10 : null), r2 = (v) => (tiene(v) ? Math.round(v * 100) / 100 : null);

export async function estaciones(db) {
  return (await db.prepare('SELECT id, name, active, backfill_from, lat, lon, elev_m FROM stations ORDER BY active DESC, id').all()).results;
}

/** The station asked for, or the first active one. null when it does not exist. */
export async function estacion(db, id) {
  const todas = await estaciones(db);
  return id ? todas.find((e) => e.id === id) || null : todas.find((e) => e.active) || todas[0] || null;
}

/**
 * How much of a cloudless sky the station's sun sensor reports on its clearest days (1 = it agrees with the model).
 * A cheap sensor often reads low; dividing by this puts its numbers on the model's footing. 1 until 20 good days exist.
 */
export async function factorSol(db, id) {
  const r = (await db.prepare('SELECT solar_mj / clear_mj AS r FROM daily WHERE station_id = ? AND covered >= 0.95 AND clear_mj > 5 AND solar_mj IS NOT NULL ORDER BY r').bind(id).all()).results.map((x) => x.r);
  if (r.length < 20) return { k: 1, dias: r.length };
  return { k: Math.round(Math.min(1.15, Math.max(0.5, r[Math.floor((r.length - 1) * 0.9)])) * 100) / 100, dias: r.length };
}

/** How the collector is doing: the last reading, the last calls, how far the archive got and the outside sources, per station. */
export async function estado(db, ahora) {
  const hoy = diaLocal(ahora), out = [];
  for (const e of await estaciones(db)) {
    const ultima = await db.prepare(`SELECT ${LECTURA} FROM readings WHERE station_id = ? ORDER BY ts DESC LIMIT 1`).bind(e.id).first();
    const porEstado = Object.fromEntries((await db.prepare('SELECT status, COUNT(*) AS n FROM history_days WHERE station_id = ? GROUP BY status').bind(e.id).all()).results.map((r) => [r.status, r.n]));
    const tot = await db.prepare('SELECT COUNT(*) AS dias, SUM(records) AS registros, SUM(flagged) AS descartados, SUM(flagged > 0) AS dias_descartes, MIN(local_date) AS primero, MAX(local_date) AS ultimo FROM daily WHERE station_id = ?').bind(e.id).first();
    const error = await db.prepare("SELECT at, kind, day, status, error FROM fetch_log WHERE station_id = ? AND ok = 0 AND kind IN ('current', 'history') ORDER BY id DESC LIMIT 1").bind(e.id).first();
    const bien = await db.prepare("SELECT at, kind FROM fetch_log WHERE station_id = ? AND ok = 1 AND kind IN ('current', 'history') ORDER BY id DESC LIMIT 1").bind(e.id).first();
    const llamadas = await db.prepare("SELECT COUNT(*) AS n FROM fetch_log WHERE station_id = ? AND at >= ? AND kind IN ('current', 'history', 'wu5')").bind(e.id, inicioDia(hoy)).first();
    const fuentes = Object.fromEntries((await db.prepare('SELECT source, fetched_at, ok_at, next_at, cursor, status, error FROM sources WHERE station_id = ?').bind(e.id).all()).results.map((s) => [s.source, s]));
    const clima = await db.prepare('SELECT from_date, to_date, updated_at FROM climate WHERE station_id = ?').bind(e.id).first();
    // Which measures the thrown-out values were in, counted by record (only days that have any are read).
    const descartes = {};
    if (tot?.descartados) for (const x of (await db.prepare("SELECT flags, COUNT(*) AS n FROM history WHERE station_id = ?1 AND flags <> '' AND local_date IN (SELECT local_date FROM daily WHERE station_id = ?1 AND flagged > 0) GROUP BY flags").bind(e.id).all()).results) {
      const familias = new Set(x.flags.split(',').map((f) => (f.startsWith('rain') ? 'lluvia' : f.startsWith('wind') || f.startsWith('gust') ? 'viento' : f.startsWith('uv') ? 'uv' : f.startsWith('solar') ? 'sol' : f.startsWith('humidity') ? 'humedad' : f.startsWith('pressure') ? 'presion' : 'temperatura')));
      for (const f of familias) descartes[f] = (descartes[f] || 0) + x.n;
    }
    // The temperatures thrown out, one line per day with the wildest value, newest first (from the observation as it came).
    const raros = tot?.descartados ? (await db.prepare(`SELECT local_date AS fecha, ts, json_extract(raw, '$.metric.tempLow') AS lo, json_extract(raw, '$.metric.tempHigh') AS hi, json_extract(raw, '$.metric.tempAvg') AS media
      FROM history WHERE station_id = ?1 AND flags LIKE '%temp_%' AND local_date IN (SELECT local_date FROM daily WHERE station_id = ?1 AND flagged > 0) ORDER BY ts`).bind(e.id).all()).results : [];
    const porDia = new Map();
    for (const r of raros) { const v = [r.lo, r.hi, r.media].filter((x) => typeof x === 'number'), loco = v.reduce((a, b) => (Math.abs(b - 12) > Math.abs(a - 12) ? b : a), v[0]); const d = porDia.get(r.fecha); if (!d) porDia.set(r.fecha, { fecha: r.fecha, ts: r.ts, valor: loco, n: 1 }); else { d.n++; if (Math.abs(loco - 12) > Math.abs(d.valor - 12)) Object.assign(d, { ts: r.ts, valor: loco }); } }
    const n = (k) => porEstado[k] || 0, total = Object.values(porEstado).reduce((a, b) => a + b, 0);
    out.push({
      id: e.id, nombre: e.name, activa: !!e.active, desde: e.backfill_from, lat: e.lat, lon: e.lon, elev: e.elev_m,
      ultima: ultima ? { ...ultima, hace_s: Math.max(0, ahora - ultima.ts) } : null,
      llamadas: {
        hoy: llamadas?.n || 0, ultima_buena: bien?.at || null,
        // An error only matters while no later call has worked.
        error: error && (!bien || error.at >= bien.at) ? { at: error.at, tipo: error.kind, dia: error.day, status: error.status, texto: error.error } : null,
      },
      archivo: {
        dias: total, leidos: n('done') + n('empty') + n('partial'), pendientes: n('pending'), sin_datos: n('empty'), con_error: n('error'),
        con_datos: tot?.dias || 0, registros: tot?.registros || 0, descartados: tot?.descartados || 0, dias_con_descartes: tot?.dias_descartes || 0, descartes,
        primero: tot?.primero || null, ultimo: tot?.ultimo || null, temperaturas_raras: [...porDia.values()].reverse().slice(0, 12),
      },
      fuentes: Object.fromEntries(['met', 'wu5', 'power'].map((k) => [k, fuentes[k] ? { leido: fuentes[k].ok_at, intento: fuentes[k].fetched_at, error: fuentes[k].error, avance: fuentes[k].cursor } : null])),
      clima: clima ? { desde: clima.from_date, hasta: clima.to_date } : null,
      sol: await factorSol(db, e.id),
    });
  }
  return { ahora, hoy, estaciones: out };
}

/** Now: the last reading, today so far (the archive plus the live readings since), yesterday, and what sets them in context. */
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
  // The same hour yesterday and the pressure three hours ago: the archive record nearest to each (within 20 minutes).
  const cerca = async (t) => db.prepare('SELECT ts, temp_avg_c AS temp_c, humidity_avg AS humidity, (pressure_max_hpa + pressure_min_hpa) / 2 AS pressure_hpa FROM history WHERE station_id = ?1 AND ts BETWEEN ?2 - 1200 AND ?2 + 1200 ORDER BY ABS(ts - ?2) LIMIT 1').bind(e.id, t).first();
  const ref = ultima ? ultima.ts : ahora, hace24 = await cerca(ref - 86_400), hace3 = await cerca(ref - 10_800);
  // Rain so far this month and this year, and the last day it rained (1 mm or more).
  const acum = await db.prepare('SELECT SUM(CASE WHEN local_date >= ?2 THEN rain_mm END) AS mes, SUM(CASE WHEN local_date >= ?3 THEN rain_mm END) AS anio, MIN(local_date) AS primero FROM daily WHERE station_id = ?1 AND local_date < ?4').bind(e.id, `${hoy.slice(0, 7)}-01`, `${hoy.slice(0, 4)}-01-01`, hoy).first();
  const ultLluvia = await db.prepare('SELECT local_date AS fecha, rain_mm AS mm FROM daily WHERE station_id = ? AND rain_mm >= 1 AND local_date < ? ORDER BY local_date DESC LIMIT 1').bind(e.id, hoy).first();
  const extremos = await db.prepare('SELECT MIN(temp_min_c) AS min, MAX(temp_max_c) AS max FROM daily WHERE station_id = ?').bind(e.id).first();
  // Where the wind came from over the last 24 hours: share of the time in each of 16 directions, and in a calm.
  const viento = (await db.prepare('SELECT wind_dir_avg AS d, wind_avg_kmh AS v FROM history WHERE station_id = ? AND ts >= ? AND wind_avg_kmh IS NOT NULL').bind(e.id, ref - 86_400).all()).results;
  const rosa = Array(16).fill(0); let calma = 0;
  for (const x of viento) { if (x.v < 1 || !tiene(x.d)) calma++; else rosa[Math.round(x.d / 22.5) % 16]++; }
  const hoyLluvia = tiene(lluvia) ? lluvia : 0;
  return {
    ahora, hoy,
    estacion: { id: e.id, nombre: e.name, lat: e.lat, lon: e.lon, elev: e.elev_m },
    lectura: ultima ? { ...ultima, hace_s: Math.max(0, ahora - ultima.ts) } : null,
    dia: {
      fecha: hoy,
      temp_min_c: menor(d.temp_min_c, vivo?.tmin), temp_max_c: mayor(d.temp_max_c, vivo?.tmax), temp_min_at: d.temp_min_at ?? null, temp_max_at: d.temp_max_at ?? null,
      racha_max_kmh: mayor(d.gust_max_kmh, vivo?.racha), racha_at: d.gust_max_at ?? null, viento_max_kmh: mayor(d.wind_max_kmh, vivo?.viento),
      lluvia_mm: lluvia,
      uv_max: mayor(d.uv_max, vivo?.uv), solar_max_wm2: mayor(d.solar_max_wm2, vivo?.solar), solar_mj: d.solar_mj ?? null, sol_h: d.sun_h ?? null,
      humedad_min: tiene(d.humidity_min) ? d.humidity_min : null, humedad_max: tiene(d.humidity_max) ? d.humidity_max : null,
    },
    ayer: dias[ayer] || null,
    hace24: hace24 ? { temp_c: hace24.temp_c, humidity: hace24.humidity, pressure_hpa: r1(hace24.pressure_hpa) } : null,
    presion_3h: hace3 && tiene(hace3.pressure_hpa) ? r1(hace3.pressure_hpa) : null,
    lluvia: { mes_mm: r1((acum?.mes ?? 0) + hoyLluvia), anio_mm: r1((acum?.anio ?? 0) + hoyLluvia), ultima: hoyLluvia >= 1 ? { fecha: hoy, mm: hoyLluvia } : ultLluvia || null, registro_desde: acum?.primero || null },
    extremos: { min: extremos?.min ?? null, max: extremos?.max ?? null },
    rosa: viento.length ? { sectores: rosa.map((n) => Math.round((n / viento.length) * 1000) / 10), calma: Math.round((calma / viento.length) * 1000) / 10 } : null,
    sol: await factorSol(db, e.id),
  };
}

export const CAMPOS_SERIE = ['ts', 'temp', 'tmax', 'tmin', 'rocio', 'humedad', 'viento', 'racha', 'dir', 'presion', 'lluvia', 'solar', 'uv'];
/**
 * Points for the charts between two moments: the archive and, after its last record, the live readings. Up to three
 * days every archive record is a point (one about every 5 minutes); up to eight days one per 15 minutes, beyond that
 * one per half hour: averages, with the extremes, the gust and the sun at their highest and the rain added up.
 */
export async function serie(db, e, desde, hasta, ahora) {
  const tramo = hasta - desde, caja = tramo <= 3.2 * 86_400 ? 0 : tramo <= 8 * 86_400 ? 900 : 1800;
  const h = (await db.prepare(`SELECT ts, temp_avg_c AS t, COALESCE(temp_high_c, temp_avg_c) AS tx, COALESCE(temp_low_c, temp_avg_c) AS tn, dewpt_avg_c AS d, humidity_avg AS h, wind_avg_kmh AS v, gust_high_kmh AS r, wind_dir_avg AS dir,
      (pressure_max_hpa + pressure_min_hpa) / 2 AS p, rain_mm AS l, solar_high_wm2 AS s, uv_high AS u FROM history WHERE station_id = ? AND ts >= ? AND ts <= ? ORDER BY ts`).bind(e.id, desde, hasta).all()).results;
  const corte = h.length ? h[h.length - 1].ts : desde - 1;
  const v = hasta > corte ? (await db.prepare(`SELECT ts, temp_c AS t, temp_c AS tx, temp_c AS tn, dewpt_c AS d, humidity AS h, wind_kmh AS v, gust_kmh AS r, wind_dir AS dir, pressure_hpa AS p, NULL AS l, solar_wm2 AS s, uv AS u
    FROM readings WHERE station_id = ? AND ts > ? AND ts <= ? ORDER BY ts`).bind(e.id, Math.max(corte, desde - 1), hasta).all()).results : [];
  let filas = h;
  if (caja) {
    const grupos = new Map();
    for (const x of h) { const k = Math.floor(x.ts / caja); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(x); }
    filas = [...grupos].map(([k, g]) => {
      const de = (c) => g.map((x) => x[c]).filter(tiene), prom = (c) => { const a = de(c); return a.length ? a.reduce((s, y) => s + y, 0) / a.length : null; }, ventoso = g.filter((x) => tiene(x.v) && tiene(x.dir)).reduce((a, b) => (!a || b.v > a.v ? b : a), null);
      return { ts: k * caja + caja / 2, t: r1(prom('t')), tx: mayor(...de('tx')), tn: menor(...de('tn')), d: r1(prom('d')), h: tiene(prom('h')) ? Math.round(prom('h')) : null, v: r1(prom('v')), r: mayor(...de('r')), dir: ventoso ? ventoso.dir : null,
        p: prom('p'), l: de('l').length ? r2(de('l').reduce((s, y) => s + y, 0)) : null, s: mayor(...de('s')), u: mayor(...de('u')) };
    });
    // The last box never sits later than its own last record, so the live readings after it stay in time order.
    if (filas.length) filas[filas.length - 1].ts = Math.min(filas[filas.length - 1].ts, corte);
  }
  filas = [...filas, ...v];
  return { estacion: e.id, desde, hasta, ahora, cada: caja || 300, campos: CAMPOS_SERIE, puntos: filas.map((x) => [x.ts, x.t, x.tx, x.tn, x.d, x.h, x.v, x.r, x.dir, r1(x.p), x.l, x.s, x.u]) };
}

export async function dias(db, e, desde, hasta) {
  return (await db.prepare('SELECT * FROM daily WHERE station_id = ? AND local_date BETWEEN ? AND ? ORDER BY local_date').bind(e.id, desde, hasta).all()).results;
}

export const CAMPOS_DIARIO = ['fecha', 'tmin', 'tmax', 'tmed', 'tmin_at', 'tmax_at', 'rocio', 'hmin', 'hmax', 'hmed', 'viento', 'racha', 'racha_at', 'dir', 'recorrido', 'pmin', 'pmax', 'lluvia', 'tasa', 'uv', 'solar', 'energia', 'despejado',
  'sol_h', 'lluvia_h', 'helada_h', 'frio_h', 'calor_h', 'humedo_h', 'cubierto', 'et0', 'gdd', 'descartes'];
/**
 * Every day between two dates as short rows (see CAMPOS_DIARIO), for the month, the year, the records and the vineyard.
 * Two columns are worked out here: growing degree days over 10 °C, and reference evapotranspiration (FAO-56) with the
 * sun sensor put on the clear-sky model's footing (see factorSol).
 */
export async function diario(db, e, desde, hasta) {
  const filas = await dias(db, e, desde, hasta), { k } = await factorSol(db, e.id);
  return {
    estacion: e.id, desde, hasta, campos: CAMPOS_DIARIO, factor_sol: k,
    filas: filas.map((d) => {
      const rs = tiene(d.solar_mj) && tiene(d.clear_mj) ? Math.min(d.solar_mj / k, d.clear_mj * 1.05) : null;
      const agua = (d.covered ?? 0) >= 0.8 && tiene(e.lat) ? et0({ tmax: d.temp_max_c, tmin: d.temp_min_c, hmax: d.humidity_max, hmin: d.humidity_min, viento: tiene(d.wind_avg_kmh) ? d.wind_avg_kmh / 3.6 : null, rs, lat: e.lat, elev: e.elev_m || 0, doy: diaDelAnio(d.local_date) }) : null;
      return [d.local_date, d.temp_min_c, d.temp_max_c, d.temp_avg_c, d.temp_min_at, d.temp_max_at, d.dewpt_avg_c ?? null, d.humidity_min, d.humidity_max, d.humidity_avg, d.wind_avg_kmh, d.gust_max_kmh, d.gust_max_at ?? null, d.wind_dir ?? null, d.wind_run_km ?? null,
        d.pressure_min_hpa, d.pressure_max_hpa, d.rain_mm, d.rain_rate_max_mmh, d.uv_max, d.solar_max_wm2, d.solar_mj ?? null, d.clear_mj ?? null, d.sun_h ?? null, d.rain_h ?? null, d.frost_h ?? null, d.chill_h ?? null, d.heat_h ?? null, d.wet_h ?? null,
        d.covered ?? null, r2(agua), r1(gradosDia(d.temp_max_c, d.temp_min_c)), d.flagged];
    }),
  };
}

/** Each month in one row, from the day summaries. */
export async function meses(db, e) {
  return (await db.prepare(`SELECT substr(local_date, 1, 7) AS mes, COUNT(*) AS dias, MIN(temp_min_c) AS temp_min_c, MAX(temp_max_c) AS temp_max_c,
      ROUND(AVG(temp_avg_c), 1) AS temp_avg_c, ROUND(AVG(temp_min_c), 1) AS min_media_c, ROUND(AVG(temp_max_c), 1) AS max_media_c,
      ROUND(SUM(rain_mm), 1) AS rain_mm, SUM(rain_mm >= 1) AS dias_lluvia, MAX(gust_max_kmh) AS gust_max_kmh, SUM(temp_min_c <= 0) AS dias_helada, SUM(flagged) AS descartados
    FROM daily WHERE station_id = ? GROUP BY mes ORDER BY mes`).bind(e.id).all()).results;
}

/** One measure hour by hour for a year: a row of 24 values per day (null where there is none). For the "carpet" charts. */
const DE_ALFOMBRA = { temp: 'temp_avg_c', lluvia: 'rain_mm', viento: 'wind_avg_kmh', sol: 'solar_avg_wm2', humedad: 'humidity_avg', presion: 'pressure_hpa' };
export const MEDIDAS_ALFOMBRA = Object.keys(DE_ALFOMBRA);
export async function alfombra(db, e, desde, hasta, medida) {
  const filas = (await db.prepare(`SELECT local_date AS d, hour AS h, ${DE_ALFOMBRA[medida]} AS v FROM hourly WHERE station_id = ? AND local_date BETWEEN ? AND ? ORDER BY ts`).bind(e.id, desde, hasta).all()).results;
  const porDia = new Map();
  for (const f of filas) { if (!porDia.has(f.d)) porDia.set(f.d, Array(24).fill(null)); porDia.get(f.d)[f.h] = f.v; }
  return { estacion: e.id, desde, hasta, medida, dias: [...porDia.keys()], horas: [...porDia.values()] };
}

export const CLASES_VIENTO = [6, 12, 20, 29, 39];   // km/h: Beaufort 1, 2, 3, 4, 5, and 6 or more
/** A wind rose for a period, from the hour table: hours in each of 16 directions by strength, and hours of calm. */
export async function rosa(db, e, desde, hasta) {
  const filas = (await db.prepare('SELECT wind_dir AS d, wind_avg_kmh AS v FROM hourly WHERE station_id = ? AND local_date BETWEEN ? AND ? AND wind_avg_kmh IS NOT NULL').bind(e.id, desde, hasta).all()).results;
  const cuenta = Array.from({ length: 16 }, () => Array(CLASES_VIENTO.length + 1).fill(0)); let calma = 0;
  for (const x of filas) {
    if (x.v < 1 || !tiene(x.d)) { calma++; continue; }
    const c = CLASES_VIENTO.findIndex((t) => x.v < t);
    cuenta[Math.round(x.d / 22.5) % 16][c < 0 ? CLASES_VIENTO.length : c]++;
  }
  return { estacion: e.id, desde, hasta, clases: CLASES_VIENTO, cuenta, calma, horas: filas.length };
}

/** The area's climate (see src/clima.js) and how far the station runs from it on the days both have. */
export async function clima(db, e) {
  const c = await db.prepare('SELECT json, updated_at FROM climate WHERE station_id = ?').bind(e.id).first();
  if (!c) return { estacion: e.id, clima: null };
  // Station minus area, by calendar month, over the days in common: added to the normals, it sets them at the station's own spot.
  const comun = (await db.prepare(`SELECT CAST(substr(d.local_date, 6, 2) AS INTEGER) AS m, COUNT(*) AS n, AVG(d.temp_max_c - c.tmax) AS dmax, AVG(d.temp_min_c - c.tmin) AS dmin, SUM(d.rain_mm) AS aqui, SUM(c.rain) AS zona
    FROM daily d JOIN climate_days c ON c.station_id = d.station_id AND c.date = d.local_date
    WHERE d.station_id = ? AND d.records >= 200 AND d.temp_max_c IS NOT NULL AND c.tmax IS NOT NULL AND c.tmin IS NOT NULL GROUP BY m`).bind(e.id).all()).results;
  const de = (k) => Array.from({ length: 12 }, (_, i) => { const x = comun.find((y) => y.m === i + 1); return x && x.n >= 10 ? r1(x[k]) : null; });
  const n = comun.reduce((s, x) => s + x.n, 0);
  return { estacion: e.id, clima: JSON.parse(c.json), actualizado: c.updated_at, ajuste: { dias: n, tmax: de('dmax'), tmin: de('dmin'), lluvia_aqui: r1(comun.reduce((s, x) => s + (x.aqui ?? 0), 0)), lluvia_zona: r1(comun.reduce((s, x) => s + (x.zona ?? 0), 0)) } };
}

/**
 * One stretch of the calendar in every year: the area's weather since 1981 (NASA POWER) and the station's own, for
 * the same days. `mes` 1..12 for a month, or 0 for the year from 1 January. The stretch ends on day `hasta` (a
 * month) or date `hasta` MM-DD (a year); when the year asked for is still running it ends where the area's data ends,
 * so every year is compared over the same days.
 */
export async function historico(db, e, anio, mes, hasta) {
  const ultimo = (await db.prepare('SELECT MAX(date) AS d FROM climate_days WHERE station_id = ? AND tmax IS NOT NULL').bind(e.id).first())?.d || null;
  let fin = mes ? String(hasta || 31).padStart(2, '0') : hasta || '12-31';
  if (ultimo && ultimo.slice(0, 4) === String(anio) && (!mes || Number(ultimo.slice(5, 7)) === mes)) fin = mes ? ultimo.slice(8, 10) : [fin, ultimo.slice(5, 10)].sort()[0];
  const filtro = mes ? `substr(DATE, 6, 2) = '${String(mes).padStart(2, '0')}' AND substr(DATE, 9, 2) <= '${fin}'` : `substr(DATE, 6, 5) <= '${fin}'`;
  const agregar = (tabla, fecha, tx, tn, ll) => `SELECT CAST(substr(${fecha}, 1, 4) AS INTEGER) AS a, COUNT(*) AS n, ROUND(AVG(${tx}), 1) AS tmax, ROUND(AVG(${tn}), 1) AS tmin, MAX(${tx}) AS max, MIN(${tn}) AS min,
      ROUND(SUM(${ll}), 1) AS lluvia, SUM(${ll} >= 1) AS dias_lluvia, SUM(${tn} <= 0) AS heladas FROM ${tabla} WHERE station_id = ? AND ${filtro.replaceAll('DATE', fecha)} GROUP BY a ORDER BY a`;
  const zona = (await db.prepare(agregar('climate_days', 'date', 'tmax', 'tmin', 'rain')).bind(e.id).all()).results;
  const estacion = (await db.prepare(agregar('daily', 'local_date', 'temp_max_c', 'temp_min_c', 'rain_mm')).bind(e.id).all()).results;
  const dias = mes ? Number(fin) : null;
  // A year counts only when it covers (nearly) the whole stretch.
  const largo = mes ? dias : Math.round((Date.parse(`2001-${fin}T00:00:00Z`) - Date.parse('2001-01-01T00:00:00Z')) / 86_400_000) + 1;
  return { estacion: e.id, anio, mes, hasta: fin, largo, ultimo_zona: ultimo, zona: zona.filter((x) => x.n >= largo * 0.9), propia: estacion.filter((x) => x.n >= largo * 0.8) };
}

export const CAMPOS_HORAS = ['ts', 'horas', 'temp', 'p10', 'p90', 'tmax', 'tmin', 'rocio', 'humedad', 'viento', 'racha', 'dir', 'presion', 'nubes', 'lluvia', 'lluvia_max', 'prob', 'tormenta', 'uv', 'tipo'];
const SIN_AJUSTE = { helada: 1, riesgo: 4 }, CON_AJUSTE = { helada: 0, riesgo: 2.5 };
/**
 * The forecast: hour by hour (MET Norway), day by day from both sources side by side, how each has done against the
 * station, and the frost nights ahead. A forecast for one point of a 9-km grid usually runs warm for a hollow where
 * cold air pools, so once five forecasts have been scored the frost call uses the low minus that error.
 */
export async function pronostico(db, e, ahora) {
  const hoy = diaLocal(ahora);
  const fuentes = Object.fromEntries((await db.prepare("SELECT source, ok_at, error FROM sources WHERE station_id = ? AND source IN ('met', 'wu5')").bind(e.id).all()).results.map((s) => [s.source, { leido: s.ok_at, error: s.error }]));
  const horas = (await db.prepare("SELECT * FROM forecast_hours WHERE station_id = ? AND source = 'met' AND ts >= ? ORDER BY ts").bind(e.id, ahora - 3600).all()).results;
  const porDia = new Map();
  for (const d of (await db.prepare('SELECT * FROM forecast_days WHERE station_id = ? AND target_date >= ? ORDER BY target_date, source').bind(e.id, hoy).all()).results) {
    if (!porDia.has(d.target_date)) porDia.set(d.target_date, { fecha: d.target_date, met: null, wu: null });
    const x = { entero: !!d.whole, tmax: d.temp_max_c, tmin: d.temp_min_c, tmin_at: d.temp_min_at, lluvia: d.rain_mm, prob: d.rain_prob, viento: d.wind_kmh, racha: d.gust_kmh, dir: d.wind_dir, nubes: d.cloud, humedad: d.humidity, uv: d.uv, tipo: d.code, frase: d.phrase, texto: d.text };
    if (d.source === 'met') porDia.get(d.target_date).met = x;
    else { let det = null; try { det = d.detail ? JSON.parse(d.detail) : null; } catch { det = null; } porDia.get(d.target_date).wu = { ...x, dia: det?.dia || null, noche: det?.noche || null }; }
  }
  // How each source has done: forecast minus measured, by days ahead, over the last 60 days scored.
  const puntaje = (await db.prepare(`SELECT f.source AS fuente, f.lead AS dias, COUNT(*) AS n,
      AVG(ABS(f.temp_max_c - d.temp_max_c)) AS error_max, AVG(f.temp_max_c - d.temp_max_c) AS sesgo_max, AVG(ABS(f.temp_min_c - d.temp_min_c)) AS error_min, AVG(f.temp_min_c - d.temp_min_c) AS sesgo_min,
      SUM((COALESCE(f.rain_mm, 0) >= 1) = (COALESCE(d.rain_mm, 0) >= 1)) AS lluvia_bien
    FROM forecast_log f JOIN daily d ON d.station_id = f.station_id AND d.local_date = f.target_date
    WHERE f.station_id = ? AND f.target_date < ? AND f.target_date >= ? AND d.covered >= 0.9 AND f.temp_max_c IS NOT NULL AND f.temp_min_c IS NOT NULL
    GROUP BY f.source, f.lead ORDER BY f.source, f.lead`).bind(e.id, hoy, sumarDias(hoy, -60)).all()).results.map((p) => ({ ...p, error_max: r1(p.error_max), sesgo_max: r1(p.sesgo_max), error_min: r1(p.error_min), sesgo_min: r1(p.sesgo_min) }));
  const pares = (await db.prepare(`SELECT f.target_date AS fecha, f.temp_max_c AS max_p, d.temp_max_c AS max_m, f.temp_min_c AS min_p, d.temp_min_c AS min_m, f.rain_mm AS lluvia_p, d.rain_mm AS lluvia_m
    FROM forecast_log f JOIN daily d ON d.station_id = f.station_id AND d.local_date = f.target_date
    WHERE f.station_id = ? AND f.source = 'met' AND f.lead = 1 AND f.target_date < ? AND d.covered >= 0.9 ORDER BY f.target_date DESC LIMIT 21`).bind(e.id, hoy).all()).results.reverse();
  // The error to take off the forecast low: MET Norway, up to two days ahead, the last 30 nights scored.
  const cal = await db.prepare(`SELECT COUNT(*) AS n, AVG(f.temp_min_c - d.temp_min_c) AS sesgo FROM forecast_log f JOIN daily d ON d.station_id = f.station_id AND d.local_date = f.target_date
    WHERE f.station_id = ? AND f.source = 'met' AND f.lead <= 2 AND f.target_date < ? AND f.target_date >= ? AND d.covered >= 0.9 AND f.temp_min_c IS NOT NULL`).bind(e.id, hoy, sumarDias(hoy, -30)).first();
  const ajustado = (cal?.n || 0) >= 5, sesgo = ajustado ? r1(cal.sesgo) : 0, tope = ajustado ? CON_AJUSTE : SIN_AJUSTE;
  const heladas = [];
  for (const d of porDia.values()) {
    const m = d.met;
    if (!m || !tiene(m.tmin) || (m.tmin_at && m.tmin_at < ahora - 1800)) continue;
    const min = r1(m.tmin - sesgo);
    if (min > tope.riesgo) continue;
    const h = m.tmin_at ? horas.reduce((a, b) => (!a || Math.abs(b.ts - m.tmin_at) < Math.abs(a.ts - m.tmin_at) ? b : a), null) : null;
    heladas.push({ fecha: d.fecha, nivel: min <= tope.helada ? 'helada' : 'riesgo', min, min_modelo: m.tmin, a_las: m.tmin_at, viento: h?.wind_kmh ?? null, nubes: h?.cloud ?? null, rocio: h?.dewpt_c ?? null });
  }
  return {
    ahora, hoy, estacion: e.id, fuentes,
    horas: { campos: CAMPOS_HORAS, filas: horas.map((h) => [h.ts, h.span_h, h.temp_c, h.temp_p10_c, h.temp_p90_c, h.temp_max_c, h.temp_min_c, h.dewpt_c, h.humidity, h.wind_kmh, h.gust_kmh, h.wind_dir, h.pressure_hpa, h.cloud, h.rain_mm, h.rain_max_mm, h.rain_prob, h.thunder_prob, h.uv, h.code]) },
    dias: [...porDia.values()],
    ajuste: { listo: ajustado, noches: cal?.n || 0, sesgo_min: sesgo, topes: tope },
    heladas, puntaje, pares,
  };
}

// ---- Downloads ----
const horaLocal = (ts) => new Date((ts - DESFASE_S) * 1000).toISOString().slice(0, 16).replace('T', ' ');

/** For each table: [csv header, column or function], how to read a stretch of days (never the `raw` column), and how many days per query. */
export const TABLAS = {
  dias: {
    cols: [['fecha', 'local_date'], ['registros', 'records'], ['registros_con_descartes', 'flagged'], ['temp_min_c', 'temp_min_c'], ['temp_max_c', 'temp_max_c'], ['temp_prom_c', 'temp_avg_c'],
      ['hora_min', (r) => (r.temp_min_at ? horaLocal(r.temp_min_at).slice(11) : null)], ['hora_max', (r) => (r.temp_max_at ? horaLocal(r.temp_max_at).slice(11) : null)],
      ['rocio_min_c', 'dewpt_min_c'], ['rocio_max_c', 'dewpt_max_c'], ['humedad_min', 'humidity_min'], ['humedad_max', 'humidity_max'], ['humedad_prom', 'humidity_avg'],
      ['viento_prom_kmh', 'wind_avg_kmh'], ['viento_max_kmh', 'wind_max_kmh'], ['racha_max_kmh', 'gust_max_kmh'], ['viento_dir', 'wind_dir'], ['recorrido_viento_km', 'wind_run_km'],
      ['presion_min_hpa', 'pressure_min_hpa'], ['presion_max_hpa', 'pressure_max_hpa'],
      ['lluvia_mm', 'rain_mm'], ['lluvia_intensidad_max_mmh', 'rain_rate_max_mmh'], ['horas_lluvia', 'rain_h'], ['uv_max', 'uv_max'], ['solar_max_wm2', 'solar_max_wm2'], ['energia_solar_mj', 'solar_mj'], ['horas_sol', 'sun_h'],
      ['horas_helada', 'frost_h'], ['horas_frio', 'chill_h'], ['horas_calor', 'heat_h'], ['horas_humedas', 'wet_h']],
    sql: 'SELECT * FROM daily WHERE station_id = ? AND local_date BETWEEN ? AND ? ORDER BY local_date', tramo: 400,
  },
  horas: {
    cols: [['fecha_hora', (r) => horaLocal(r.ts)], ['epoch', 'ts'], ['registros', 'records'], ['temp_prom_c', 'temp_avg_c'], ['temp_max_c', 'temp_max_c'], ['temp_min_c', 'temp_min_c'], ['rocio_prom_c', 'dewpt_avg_c'], ['humedad_prom', 'humidity_avg'],
      ['viento_prom_kmh', 'wind_avg_kmh'], ['racha_max_kmh', 'gust_max_kmh'], ['viento_dir', 'wind_dir'], ['presion_hpa', 'pressure_hpa'], ['lluvia_mm', 'rain_mm'], ['lluvia_intensidad_max_mmh', 'rain_rate_max_mmh'], ['solar_prom_wm2', 'solar_avg_wm2'], ['uv_max', 'uv_max']],
    sql: 'SELECT * FROM hourly WHERE station_id = ? AND local_date BETWEEN ? AND ? ORDER BY ts', tramo: 120,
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
