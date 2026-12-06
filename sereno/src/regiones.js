// Well-known wine regions, to compare the vineyard's climate with. For each, monthly normals at its coordinates worked
// out from NASA POWER's daily values for 2001-2020 (power.larc.nasa.gov): the mean of the daily highs, of the daily
// lows, rain and sunlight. (The climatology endpoint gives the month's extremes for T2M_MAX/T2M_MIN, not their mean.) The same source for every
// region and for the station's spot, so the comparison is like with like. Read a few per cron run, then once a year.
import { pedirJson } from './pronostico.js';

// [id, name, lat, lon, usual harvest month, typical vineyard elevation (m)]. NASA's grid cell (about 50 km) has its own
// mean height, far off in the mountains (Cafayate's cell sits near 3,400 m, its vineyards near 1,700 m), so every
// temperature is moved to the vineyards' height with the standard lapse rate before anything is worked out.
export const REGIONES = [
  ['bordeaux', 'Burdeos (Médoc)', 45.2, -0.75, 9, 15], ['borgona', 'Borgoña (Côte de Beaune)', 47.02, 4.84, 9, 280], ['champagne', 'Champaña', 49.04, 3.96, 9, 150],
  ['sancerre', 'Loira: Sancerre', 47.33, 2.84, 9, 250], ['saumur', 'Loira: Anjou-Saumur', 47.26, -0.08, 10, 60], ['vouvray', 'Loira: Vouvray', 47.41, 0.8, 10, 90],
  ['rodano_n', 'Ródano norte', 45.07, 4.83, 9, 200], ['rodano_s', 'Ródano sur', 44.06, 4.83, 9, 100], ['alsacia', 'Alsacia', 48.08, 7.36, 10, 250], ['mosela', 'Mosela', 49.92, 7.0, 10, 150],
  ['rioja', 'Rioja', 42.47, -2.45, 10, 500], ['ribera', 'Ribera del Duero', 41.63, -3.95, 10, 850], ['priorat', 'Priorat', 41.2, 0.8, 10, 450], ['douro', 'Douro', 41.17, -7.54, 9, 300],
  ['barolo', 'Piamonte (Barolo)', 44.61, 7.94, 10, 350], ['chianti', 'Toscana (Chianti)', 43.47, 11.25, 10, 400], ['etna', 'Etna', 37.78, 15.0, 10, 700], ['campania', 'Campania (Taurasi)', 41.02, 14.95, 10, 450],
  ['napa', 'Napa', 38.5, -122.4, 9, 60], ['willamette', 'Willamette', 45.2, -123.1, 10, 100], ['paso', 'Paso Robles', 35.63, -120.69, 9, 300], ['texas', 'Texas Hill Country', 30.27, -98.87, 8, 450],
  ['guadalupe', 'Valle de Guadalupe', 32.08, -116.62, 8, 350], ['parras', 'Parras', 25.44, -102.18, 8, 1500], ['queretaro', 'Querétaro (Ezequiel Montes)', 20.66, -99.9, 8, 1950],
  ['mendoza', 'Mendoza (Luján de Cuyo)', -33.04, -68.88, 3, 950], ['uco', 'Valle de Uco', -33.6, -69.2, 4, 1100], ['cafayate', 'Salta (Cafayate)', -26.07, -65.98, 3, 1700], ['maipo', 'Maipo', -33.6, -70.6, 4, 650],
  ['barossa', 'Barossa', -34.53, 138.95, 3, 270], ['margaret', 'Margaret River', -33.95, 115.07, 3, 50], ['marlborough', 'Marlborough', -41.5, 173.9, 4, 50], ['stellenbosch', 'Stellenbosch', -33.93, 18.86, 3, 150],
];
const POR_VUELTA = 6, ANIO = 365 * 86_400, VERSION = 3, GRADIENTE = 0.0065;
const MESES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
// Thresholds kept for the day counts, so the vineyard's own offset can pick the right one later: lows at or below
// -4..4 °C, highs at or above 26..38 °C.
export const FRIO = [-4, -3, -2, -1, 0, 1, 2, 3, 4], CALOR = [26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38];
export const urlClimatologia = (lat, lon) => `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M_MAX,T2M_MIN,PRECTOTCORR,ALLSKY_SFC_SW_DWN&community=AG&longitude=${Number(lon).toFixed(3)}&latitude=${Number(lat).toFixed(3)}&start=20010101&end=20201231&format=JSON`;
export const urlUv = (lat, lon) => `https://power.larc.nasa.gov/api/temporal/climatology/point?parameters=ALLSKY_SFC_UV_INDEX&community=AG&longitude=${Number(lon).toFixed(3)}&latitude=${Number(lat).toFixed(3)}&format=JSON`;

/**
 * NASA's daily answer → monthly means { tmax, tmin, rain (mm/day), sun (kWh/m²/day) }, day counts per month (mean days
 * a year: lows ≤ each FRIO threshold, highs ≥ each CALOR threshold, days with 1 mm of rain or more) and the grid
 * cell's height. `alto` is the vineyard's height: temperatures are moved there from the cell's. null if incomplete.
 */
export function normales(j, alto = null) {
  const p = j?.properties?.parameter, vacio = j?.header?.fill_value ?? -999;
  if (!p?.T2M_MAX) return null;
  const celda = j?.geometry?.coordinates?.[2] ?? null, dT = tiene(celda) && tiene(alto) ? (celda - alto) * GRADIENTE : 0;
  const mj = /MJ/i.test(j?.parameters?.ALLSKY_SFC_SW_DWN?.units || 'MJ'), suma = {}, cuenta = {}, anios = new Set();
  for (const k of ['T2M_MAX', 'T2M_MIN', 'PRECTOTCORR', 'ALLSKY_SFC_SW_DWN']) { suma[k] = Array(12).fill(0); cuenta[k] = Array(12).fill(0); }
  const frio = Array.from({ length: 12 }, () => Array(FRIO.length).fill(0)), calor = Array.from({ length: 12 }, () => Array(CALOR.length).fill(0)), lluvia = Array(12).fill(0);
  const ok = (x) => typeof x === 'number' && x !== vacio && x > -900;
  for (const [fecha, v] of Object.entries(p.T2M_MAX)) {
    const m = Number(fecha.slice(4, 6)) - 1, tx = ok(v) ? v + dT : null, tn = ok(p.T2M_MIN?.[fecha]) ? p.T2M_MIN[fecha] + dT : null, ll = p.PRECTOTCORR?.[fecha], sw = p.ALLSKY_SFC_SW_DWN?.[fecha];
    anios.add(fecha.slice(0, 4));
    if (tx !== null) { suma.T2M_MAX[m] += tx; cuenta.T2M_MAX[m]++; CALOR.forEach((u, k) => { if (tx >= u) calor[m][k]++; }); }
    if (tn !== null) { suma.T2M_MIN[m] += tn; cuenta.T2M_MIN[m]++; FRIO.forEach((u, k) => { if (tn <= u) frio[m][k]++; }); }
    if (ok(ll)) { suma.PRECTOTCORR[m] += ll; cuenta.PRECTOTCORR[m]++; if (ll >= 1) lluvia[m]++; }
    if (ok(sw)) { suma.ALLSKY_SFC_SW_DWN[m] += sw; cuenta.ALLSKY_SFC_SW_DWN[m]++; }
  }
  const n = anios.size || 1, r2 = (x) => Math.round(x * 100) / 100, r1 = (x) => Math.round(x * 10) / 10;
  const f = (k, d = 1) => suma[k].map((s, m) => (cuenta[k][m] ? r2(s / cuenta[k][m] / d) : null));
  const x = { v: VERSION, tmax: f('T2M_MAX'), tmin: f('T2M_MIN'), rain: f('PRECTOTCORR'), sun: f('ALLSKY_SFC_SW_DWN', mj ? 3.6 : 1),
    frio: frio.map((fila) => fila.map((c) => r1(c / n))), calor: calor.map((fila) => fila.map((c) => r1(c / n))), dlluvia: lluvia.map((c) => r1(c / n)), celda, alto, ajuste: r2(dT) };
  return x.tmax.some((v) => v === null) ? null : { normales: x, elev: celda };
}
const tiene = (v) => v !== null && v !== undefined && Number.isFinite(v);

/** NASA's monthly UV index climatology → [12] or null. */
export function uvMensual(j) {
  const u = j?.properties?.parameter?.ALLSKY_SFC_UV_INDEX;
  if (!u) return null;
  const v = MESES.map((m) => (typeof u[m] === 'number' && u[m] > -900 ? Math.round(u[m] * 100) / 100 : null));
  return v.every((x) => x === null) ? null : v;
}

/** Read the regions (and the stations' own spots) that are missing or a year old, a few per run. */
export async function leerRegiones(env, ahora, fetcher = fetch) {
  const db = env.DB;
  const estaciones = (await db.prepare('SELECT id, name, lat, lon, elev_m FROM stations WHERE active = 1 AND lat IS NOT NULL').all()).results;
  const todas = [...estaciones.map((e) => [`est:${e.id}`, e.name, e.lat, e.lon, null, e.elev_m ?? null]), ...REGIONES];
  // A row from an older way of working them out counts as missing.
  const hechas = new Map((await db.prepare("SELECT id, updated_at FROM regions WHERE json_extract(json, '$.v') = ?").bind(VERSION).all()).results.map((r) => [r.id, r.updated_at]));
  const toca = todas.filter(([id]) => !(hechas.get(id) > ahora - ANIO)).slice(0, POR_VUELTA);
  let n = 0;
  for (const [id, nombre, lat, lon, cosecha, alto] of toca) {
    const r = await pedirJson(urlClimatologia(lat, lon), { headers: { accept: 'application/json' } }, fetcher);
    const x = r.ok ? normales(r.json, alto) : null;
    await db.prepare('INSERT INTO fetch_log (at, station_id, kind, day, status, ok, records, ms, error) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(ahora, estaciones[0]?.id || '-', 'region', id, r.status ?? null, x ? 1 : 0, x ? 1 : 0, r.ms ?? null, x ? null : r.error || 'Sin normales').run();
    if (!x) continue;
    // UV is a separate, small request: if it fails the region still counts, without UV.
    const u = await pedirJson(urlUv(lat, lon), { headers: { accept: 'application/json' } }, fetcher);
    x.normales.uv = u.ok ? uvMensual(u.json) : null;
    await db.prepare('INSERT OR REPLACE INTO regions (id, name, lat, lon, harvest, elev, json, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(id, nombre, lat, lon, cosecha, x.elev, JSON.stringify(x.normales), ahora).run();
    n++;
  }
  return toca.length ? { leidas: n, pendientes: todas.length - hechas.size - n } : null;
}

export async function regiones(db) {
  return { regiones: (await db.prepare("SELECT id, name, lat, lon, harvest, elev, json FROM regions WHERE json_extract(json, '$.v') = ? ORDER BY name").bind(VERSION).all()).results.map((r) => ({ id: r.id, nombre: r.name, lat: r.lat, lon: r.lon, cosecha: r.harvest, elev: r.elev, ...JSON.parse(r.json) })), total: REGIONES.length, v: VERSION };
}
