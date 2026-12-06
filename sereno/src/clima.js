// The area's climate, to set today against: NASA POWER's daily highs, lows and rain for the station's coordinates
// since 1981 (power.larc.nasa.gov; free and open; a reanalysis, i.e. a model fitted to observations on a grid of
// about 50 km, not a station). Read once in blocks of eight years, a block per run, then topped up once a week.
// After each read the 45 years are boiled down to what the page draws: normals and records by day of the year,
// months, years, and each year's rain as it added up.
import { diaLocal, sumarDias, compacta } from './fechas.js';
import { pedirJson } from './pronostico.js';

export const INICIO = '1981-01-01';
const BLOQUE_DIAS = 2922;                 // eight years per call
const SEMANA = 7 * 86_400;
const tiene = (v) => v !== null && v !== undefined && !Number.isNaN(v);
const r1 = (v) => (tiene(v) ? Math.round(v * 10) / 10 : null);

export const urlPower = (e, desde, hasta) => `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M_MAX,T2M_MIN,PRECTOTCORR&community=AG&longitude=${Number(e.lon).toFixed(3)}&latitude=${Number(e.lat).toFixed(3)}&start=${compacta(desde)}&end=${compacta(hasta)}&format=JSON`;

/** NASA POWER's answer as [date, tmax, tmin, rain] rows, oldest first. -999 is its "no value"; days with nothing are left out. */
export function diasPower(j) {
  const p = j?.properties?.parameter || {}, vacio = j?.header?.fill_value ?? -999, out = [];
  const v = (x) => (typeof x === 'number' && x !== vacio && x > -900 ? x : null);
  for (const k of Object.keys(p.T2M_MAX || p.T2M_MIN || p.PRECTOTCORR || {}).sort()) {
    const fila = [`${k.slice(0, 4)}-${k.slice(4, 6)}-${k.slice(6, 8)}`, v(p.T2M_MAX?.[k]), v(p.T2M_MIN?.[k]), v(p.PRECTOTCORR?.[k])];
    if (fila.slice(1).some(tiene)) out.push(fila);
  }
  return out;
}

// ---- 45 years in one object ----
const DIAS_MES = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const INICIO_MES = DIAS_MES.reduce((a, n) => [...a, a[a.length - 1] + n], [0]);
/** Position of a date in a leap year, 0..365 (29 Feb is 59). */
export const indiceDia = (fecha) => INICIO_MES[Number(fecha.slice(5, 7)) - 1] + Number(fecha.slice(8, 10)) - 1;
const cuantil = (orden, q) => { if (!orden.length) return null; const x = (orden.length - 1) * q, a = Math.floor(x); return orden[a] + (orden[Math.min(orden.length - 1, a + 1)] - orden[a]) * (x - a); };
const media = (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);

/**
 * rows [{ date, tmax, tmin, rain }] in date order → what the page draws.
 * Normals are means over 1991-2020 (or every whole year there is), each day pooled with the week either side of it
 * so the curve is smooth; records are over every year, for that exact date.
 */
export function construirClima(filas) {
  if (!filas.length) return null;
  const porAnio = new Map();
  for (const f of filas) { const a = Number(f.date.slice(0, 4)); if (!porAnio.has(a)) porAnio.set(a, []); porAnio.get(a).push(f); }
  const todos = [...porAnio.keys()].sort((x, y) => x - y), enteros = todos.filter((a) => porAnio.get(a).filter((f) => tiene(f.tmax)).length >= 360);
  const base = enteros.filter((a) => a >= 1991 && a <= 2020).length >= 20 ? enteros.filter((a) => a >= 1991 && a <= 2020) : enteros;
  if (!base.length) return null;
  const enBase = new Set(base);

  // Values of each day of the year over the base years, and records over all years.
  const col = () => Array.from({ length: 366 }, () => []), vMax = col(), vMin = col(), vLl = col();
  const rec = { max: Array(366).fill(null), maxA: Array(366).fill(null), min: Array(366).fill(null), minA: Array(366).fill(null), ll: Array(366).fill(null), llA: Array(366).fill(null) };
  for (const f of filas) {
    const i = indiceDia(f.date), a = Number(f.date.slice(0, 4));
    if (enBase.has(a)) { if (tiene(f.tmax)) vMax[i].push(f.tmax); if (tiene(f.tmin)) vMin[i].push(f.tmin); if (tiene(f.rain)) vLl[i].push(f.rain); }
    if (tiene(f.tmax) && (rec.max[i] === null || f.tmax > rec.max[i])) { rec.max[i] = f.tmax; rec.maxA[i] = a; }
    if (tiene(f.tmin) && (rec.min[i] === null || f.tmin < rec.min[i])) { rec.min[i] = f.tmin; rec.minA[i] = a; }
    if (tiene(f.rain) && f.rain >= 1 && (rec.ll[i] === null || f.rain > rec.ll[i])) { rec.ll[i] = f.rain; rec.llA[i] = a; }
  }
  const junta = (v, i, ancho) => { const out = []; for (let k = -ancho; k <= ancho; k++) out.push(...v[(i + k + 366) % 366]); return out; };
  const dia = { tmax: [], tmin: [], tmax10: [], tmax90: [], tmin10: [], tmin90: [], lluvia: [], plluvia: [] };
  for (let i = 0; i < 366; i++) {
    const a = junta(vMax, i, 7).sort((x, y) => x - y), b = junta(vMin, i, 7).sort((x, y) => x - y), c = junta(vLl, i, 15);
    dia.tmax.push(r1(media(a))); dia.tmax10.push(r1(cuantil(a, 0.1))); dia.tmax90.push(r1(cuantil(a, 0.9)));
    dia.tmin.push(r1(media(b))); dia.tmin10.push(r1(cuantil(b, 0.1))); dia.tmin90.push(r1(cuantil(b, 0.9)));
    dia.lluvia.push(c.length ? Math.round(media(c) * 100) / 100 : null); dia.plluvia.push(c.length ? Math.round((c.filter((x) => x >= 1).length / c.length) * 100) : null);
  }

  // Years and months.
  const anios = todos.map((a) => {
    const f = porAnio.get(a), meses = Array.from({ length: 12 }, (_, m) => { const d = f.filter((x) => Number(x.date.slice(5, 7)) === m + 1 && tiene(x.rain)); return d.length >= DIAS_MES[m] - 3 ? r1(d.reduce((s, x) => s + x.rain, 0)) : null; });
    const tx = f.map((x) => x.tmax).filter(tiene), tn = f.map((x) => x.tmin).filter(tiene), ll = f.map((x) => x.rain).filter(tiene);
    return { a, n: tx.length, entero: tx.length >= 360, lluvia: ll.length >= 360 ? Math.round(ll.reduce((s, x) => s + x, 0)) : null, tmax: r1(media(tx)), tmin: r1(media(tn)), meses };
  });
  const mes = { lluvia: [], lluvia10: [], lluvia90: [], tmax: [], tmin: [], dias: [] };
  for (let m = 0; m < 12; m++) {
    const deMes = (a) => porAnio.get(a).filter((x) => Number(x.date.slice(5, 7)) === m + 1);
    const sumas = base.map((a) => anios.find((y) => y.a === a).meses[m]).filter(tiene).sort((x, y) => x - y);
    mes.lluvia.push(r1(media(sumas))); mes.lluvia10.push(r1(cuantil(sumas, 0.1))); mes.lluvia90.push(r1(cuantil(sumas, 0.9)));
    mes.tmax.push(r1(media(base.flatMap((a) => deMes(a).map((x) => x.tmax).filter(tiene))))); mes.tmin.push(r1(media(base.flatMap((a) => deMes(a).map((x) => x.tmin).filter(tiene)))));
    mes.dias.push(r1(media(base.map((a) => deMes(a).filter((x) => tiene(x.rain) && x.rain >= 1).length))));
  }

  // Each year's rain as it added up, every fifth day; and the normal year's, every day, ending on the normal total.
  const curvas = { paso: 5, anios: [], acum: [] };
  for (const a of todos) {
    const porDia = Array(366).fill(0); let hay = 0;
    for (const f of porAnio.get(a)) if (tiene(f.rain)) { porDia[indiceDia(f.date)] += f.rain; hay++; }
    if (hay < 60) continue;
    const ultimo = indiceDia(porAnio.get(a).at(-1).date), linea = []; let s = 0;
    for (let i = 0; i < 366; i++) { s += porDia[i]; if (i % 5 === 0 || i === 365) linea.push(i <= ultimo ? Math.round(s) : null); }
    curvas.anios.push(a); curvas.acum.push(linea);
  }
  const totalNormal = mes.lluvia.reduce((s, x) => s + (x ?? 0), 0), bruto = dia.lluvia.reduce((s, x) => s + (x ?? 0), 0) || 1;
  let s = 0; dia.acum = dia.lluvia.map((x) => { s += ((x ?? 0) * totalNormal) / bruto; return r1(s); });

  return { v: 1, fuente: 'NASA POWER', desde: filas[0].date, hasta: filas.at(-1).date, base: [base[0], base.at(-1)], dia: { ...dia, recMax: rec.max.map(r1), recMaxA: rec.maxA, recMin: rec.min.map(r1), recMinA: rec.minA, recLluvia: rec.ll.map(r1), recLluviaA: rec.llA }, mes, anios, curvas };
}

async function reconstruir(db, estacion, ahora) {
  const filas = [];
  for (let a = 1980; a <= Number(diaLocal(ahora).slice(0, 4)); a += 10) {
    filas.push(...(await db.prepare('SELECT date, tmax, tmin, rain FROM climate_days WHERE station_id = ? AND date >= ? AND date < ? ORDER BY date').bind(estacion, `${a}-01-01`, `${a + 10}-01-01`).all()).results);
  }
  const c = construirClima(filas);
  if (c) await db.prepare('INSERT OR REPLACE INTO climate (station_id, json, from_date, to_date, updated_at) VALUES (?, ?, ?, ?, ?)').bind(estacion, JSON.stringify(c), c.desde, c.hasta, ahora).run();
  return c;
}

/** One step of the climate read for a station: the next block of years, or the weekly top-up. Returns what it did, or null when nothing was due. */
export async function leerClima(env, e, ahora, fetcher = fetch) {
  const db = env.DB;
  if (!tiene(e.lat) || !tiene(e.lon)) return null;
  const s = await db.prepare("SELECT next_at, cursor FROM sources WHERE station_id = ? AND source = 'power'").bind(e.id).first();
  if (s?.next_at > ahora) return null;
  const hoy = diaLocal(ahora), alDia = s?.cursor && s.cursor >= sumarDias(hoy, -10);
  // Catching up: the block after the cursor. Up to date: the last 45 days again, which fills in the days NASA publishes late.
  const desde = alDia ? sumarDias(hoy, -45) : s?.cursor ? sumarDias(s.cursor, 1) : INICIO, hasta = [sumarDias(desde, BLOQUE_DIAS - 1), hoy].sort()[0];
  const r = await pedirJson(urlPower(e, desde, hasta), { headers: { accept: 'application/json' } }, fetcher);
  let n = 0, cursor = s?.cursor || null, listo = false;
  if (r.ok) {
    const filas = diasPower(r.json);
    n = filas.length;
    const sql = "INSERT OR REPLACE INTO climate_days (station_id, date, tmax, tmin, rain) SELECT ?1, json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]'), json_extract(value, '$[3]') FROM json_each(?2)";
    for (let i = 0; i < filas.length; i += 1000) await db.prepare(sql).bind(e.id, JSON.stringify(filas.slice(i, i + 1000))).run();
    cursor = hasta; listo = hasta >= sumarDias(hoy, -10);
    if (listo) await reconstruir(db, e.id, ahora);
  }
  await db.prepare('INSERT INTO fetch_log (at, station_id, kind, day, status, ok, records, ms, error) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(ahora, e.id, 'power', desde, r.status ?? null, r.ok ? 1 : 0, n, r.ms ?? null, r.error || null).run();
  await db.prepare(`INSERT INTO sources (station_id, source, fetched_at, ok_at, next_at, cursor, status, error) VALUES (?1, 'power', ?2, ?3, ?4, ?5, ?6, ?7)
    ON CONFLICT (station_id, source) DO UPDATE SET fetched_at = ?2, ok_at = COALESCE(?3, ok_at), next_at = ?4, cursor = ?5, status = ?6, error = ?7`)
    .bind(e.id, ahora, r.ok ? ahora : null, !r.ok ? ahora + 3600 : listo ? ahora + SEMANA : ahora + 200, cursor, r.status ?? null, r.ok ? null : r.error).run();
  return r.ok ? { desde, hasta, dias: n, listo } : { error: r.error };
}
