// Well-known wine regions, to compare the vineyard's climate with. For each, monthly normals at its coordinates worked
// out from NASA POWER's daily values for 2001-2020 (power.larc.nasa.gov): the mean of the daily highs, of the daily
// lows, rain and sunlight. (The climatology endpoint gives the month's extremes for T2M_MAX/T2M_MIN, not their mean.) The same source for every
// region and for the station's spot, so the comparison is like with like. Read a few per cron run, then once a year.
import { pedirJson } from './pronostico.js';

// [id, name, lat, lon, usual harvest month]
export const REGIONES = [
  ['bordeaux', 'Burdeos (Médoc)', 45.2, -0.75, 9], ['borgona', 'Borgoña (Côte de Beaune)', 47.02, 4.84, 9], ['champagne', 'Champaña', 49.04, 3.96, 9],
  ['sancerre', 'Loira: Sancerre', 47.33, 2.84, 9], ['saumur', 'Loira: Anjou-Saumur', 47.26, -0.08, 10], ['vouvray', 'Loira: Vouvray', 47.41, 0.8, 10],
  ['rodano_n', 'Ródano norte', 45.07, 4.83, 9], ['rodano_s', 'Ródano sur', 44.06, 4.83, 9], ['alsacia', 'Alsacia', 48.08, 7.36, 10], ['mosela', 'Mosela', 49.92, 7.0, 10],
  ['rioja', 'Rioja', 42.47, -2.45, 10], ['ribera', 'Ribera del Duero', 41.63, -3.95, 10], ['priorat', 'Priorat', 41.2, 0.8, 10], ['douro', 'Douro', 41.17, -7.54, 9],
  ['barolo', 'Piamonte (Barolo)', 44.61, 7.94, 10], ['chianti', 'Toscana (Chianti)', 43.47, 11.25, 10], ['etna', 'Etna', 37.78, 15.0, 10], ['campania', 'Campania (Taurasi)', 41.02, 14.95, 10],
  ['napa', 'Napa', 38.5, -122.4, 9], ['willamette', 'Willamette', 45.2, -123.1, 10], ['paso', 'Paso Robles', 35.63, -120.69, 9], ['texas', 'Texas Hill Country', 30.27, -98.87, 8],
  ['guadalupe', 'Valle de Guadalupe', 32.08, -116.62, 8], ['parras', 'Parras', 25.44, -102.18, 8], ['queretaro', 'Querétaro (Ezequiel Montes)', 20.66, -99.9, 8],
  ['mendoza', 'Mendoza (Luján de Cuyo)', -33.04, -68.88, 3], ['uco', 'Valle de Uco', -33.6, -69.2, 4], ['cafayate', 'Salta (Cafayate)', -26.07, -65.98, 3], ['maipo', 'Maipo', -33.6, -70.6, 4],
  ['barossa', 'Barossa', -34.53, 138.95, 3], ['margaret', 'Margaret River', -33.95, 115.07, 3], ['marlborough', 'Marlborough', -41.5, 173.9, 4], ['stellenbosch', 'Stellenbosch', -33.93, 18.86, 3],
];
const POR_VUELTA = 3, ANIO = 365 * 86_400, VERSION = 2;
const MESES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
export const urlClimatologia = (lat, lon) => `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M_MAX,T2M_MIN,PRECTOTCORR,ALLSKY_SFC_SW_DWN&community=AG&longitude=${Number(lon).toFixed(3)}&latitude=${Number(lat).toFixed(3)}&start=20010101&end=20201231&format=JSON`;

/** NASA's daily answer → monthly means { tmax, tmin, rain (mm/day), sun (kWh/m²/day) } and the grid cell's height, or null. */
export function normales(j) {
  const p = j?.properties?.parameter, vacio = j?.header?.fill_value ?? -999;
  if (!p?.T2M_MAX) return null;
  const mj = /MJ/i.test(j?.parameters?.ALLSKY_SFC_SW_DWN?.units || 'MJ'), suma = {}, cuenta = {};
  for (const k of ['T2M_MAX', 'T2M_MIN', 'PRECTOTCORR', 'ALLSKY_SFC_SW_DWN']) { suma[k] = Array(12).fill(0); cuenta[k] = Array(12).fill(0); }
  for (const [fecha, v] of Object.entries(p.T2M_MAX)) {
    const m = Number(fecha.slice(4, 6)) - 1;
    for (const k of Object.keys(suma)) { const x = k === 'T2M_MAX' ? v : p[k]?.[fecha]; if (typeof x === 'number' && x !== vacio && x > -900) { suma[k][m] += x; cuenta[k][m]++; } }
  }
  const f = (k, d = 1) => suma[k].map((s, m) => (cuenta[k][m] ? Math.round((s / cuenta[k][m] / d) * 100) / 100 : null));
  const n = { v: VERSION, tmax: f('T2M_MAX'), tmin: f('T2M_MIN'), rain: f('PRECTOTCORR'), sun: f('ALLSKY_SFC_SW_DWN', mj ? 3.6 : 1) };
  return n.tmax.some((v) => v === null) ? null : { normales: n, elev: j?.geometry?.coordinates?.[2] ?? null };
}

/** Read the regions (and the stations' own spots) that are missing or a year old, a few per run. */
export async function leerRegiones(env, ahora, fetcher = fetch) {
  const db = env.DB;
  const estaciones = (await db.prepare('SELECT id, name, lat, lon FROM stations WHERE active = 1 AND lat IS NOT NULL').all()).results;
  const todas = [...estaciones.map((e) => [`est:${e.id}`, e.name, e.lat, e.lon, null]), ...REGIONES];
  // A row from an older way of working them out counts as missing.
  const hechas = new Map((await db.prepare("SELECT id, updated_at FROM regions WHERE json_extract(json, '$.v') = ?").bind(VERSION).all()).results.map((r) => [r.id, r.updated_at]));
  const toca = todas.filter(([id]) => !(hechas.get(id) > ahora - ANIO)).slice(0, POR_VUELTA);
  let n = 0;
  for (const [id, nombre, lat, lon, cosecha] of toca) {
    const r = await pedirJson(urlClimatologia(lat, lon), { headers: { accept: 'application/json' } }, fetcher);
    const x = r.ok ? normales(r.json) : null;
    await db.prepare('INSERT INTO fetch_log (at, station_id, kind, day, status, ok, records, ms, error) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(ahora, estaciones[0]?.id || '-', 'region', id, r.status ?? null, x ? 1 : 0, x ? 1 : 0, r.ms ?? null, x ? null : r.error || 'Sin normales').run();
    if (!x) continue;
    await db.prepare('INSERT OR REPLACE INTO regions (id, name, lat, lon, harvest, elev, json, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(id, nombre, lat, lon, cosecha, x.elev, JSON.stringify(x.normales), ahora).run();
    n++;
  }
  return toca.length ? { leidas: n, pendientes: todas.length - hechas.size - n } : null;
}

export async function regiones(db) {
  return { regiones: (await db.prepare('SELECT id, name, lat, lon, harvest, elev, json FROM regions ORDER BY name').all()).results.map((r) => ({ id: r.id, nombre: r.name, lat: r.lat, lon: r.lon, cosecha: r.harvest, elev: r.elev, ...JSON.parse(r.json) })), total: REGIONES.length };
}
