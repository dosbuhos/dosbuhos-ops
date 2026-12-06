// D1 stand-in for tests: Node's SQLite behind the calls the app makes, with this app's migrations applied.
// Also made-up Weather Underground answers (metric), shaped like the real ones.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';

export function base(ruta = ':memory:') {
  const dir = new URL('../migrations/', import.meta.url);
  const db = new DatabaseSync(ruta);
  // A file kept from an earlier run (the demo does this) already has its tables.
  if (!db.prepare("SELECT 1 AS x FROM sqlite_master WHERE name = 'stations'").get()) for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) db.exec(readFileSync(new URL(f, dir), 'utf8'));
  const stmt = (sql, binds = []) => ({
    bind: (...b) => stmt(sql, b),
    all: async () => ({ results: db.prepare(sql).all(...binds) }),
    first: async () => db.prepare(sql).get(...binds) ?? null,
    run: async () => { const r = db.prepare(sql).run(...binds); return { meta: { changes: Number(r.changes) } }; },
  });
  return { db, d1: { prepare: (sql) => stmt(sql), batch: async (list) => { const out = []; for (const s of list) out.push(await s.run()); return out; } } };
}

/** Local time in San Miguel (UTC-6) to epoch seconds. */
export const seg = (fecha, hora = '12:00') => Date.parse(`${fecha}T${hora}:00-06:00`) / 1000;

export const ID = 'ISANMI180';

/** A current observation, as observations/current returns it with units=m. */
export function actual(ts, o = {}) {
  const { metric, ...resto } = o;
  return {
    stationID: ID, obsTimeUtc: new Date(ts * 1000).toISOString().slice(0, 19) + 'Z', obsTimeLocal: new Date((ts - 21_600) * 1000).toISOString().slice(0, 19).replace('T', ' '),
    neighborhood: 'Dos Búhos Station', softwareType: null, country: 'MX', solarRadiation: 43.7, lon: -100.681, realtimeFrequency: null, epoch: ts, lat: 20.903,
    uv: 0, winddir: 216, humidity: 42, qcStatus: 1,
    metric: { temp: 23.3, heatIndex: 22.8, dewpt: 9.7, windChill: 23.3, windSpeed: 8, windGust: 8.7, pressure: 1013.9, precipRate: 0, precipTotal: 0, elev: 618, ...metric },
    ...resto,
  };
}

/** One archive record, as history/all returns it with units=m. */
export function registro(ts, o = {}) {
  const { metric, ...resto } = o;
  return {
    stationID: ID, tz: 'America/Mexico_City', obsTimeUtc: new Date(ts * 1000).toISOString().slice(0, 19) + 'Z', obsTimeLocal: new Date((ts - 21_600) * 1000).toISOString().slice(0, 19).replace('T', ' '),
    epoch: ts, lat: 20.903, lon: -100.681, solarRadiationHigh: 0, uvHigh: 0, winddirAvg: 180, humidityHigh: 91, humidityLow: 89, humidityAvg: 90, qcStatus: 1,
    metric: { tempHigh: 9.6, tempLow: 9.2, tempAvg: 9.4, windspeedHigh: 4, windspeedLow: 0, windspeedAvg: 2, windgustHigh: 5, windgustLow: 0, windgustAvg: 3,
      dewptHigh: 8, dewptLow: 7.6, dewptAvg: 7.8, windchillHigh: 9.6, windchillLow: 9.2, windchillAvg: 9.4, heatindexHigh: 9.6, heatindexLow: 9.2, heatindexAvg: 9.4,
      pressureMax: 1015.2, pressureMin: 1015, pressureTrend: 0.1, precipRate: 0, precipTotal: 0, ...metric },
    ...resto,
  };
}

/** A whole local day of archive records, one every 15 minutes here (the real archive has one every 5), with `cada(i, ts)` returning what changes in record i. */
export function diaDeRegistros(fecha, cada = () => ({}), n = 96) {
  return Array.from({ length: n }, (_, i) => { const ts = seg(fecha, '00:04') + i * 900; return registro(ts, cada(i, ts)); });
}

/** A fetch that answers from `responder(url)`: { status, body } (body is JSON) or throws. Remembers every URL asked. */
export function falsoFetch(responder) {
  const pedidos = [];
  const f = async (url, opciones = {}) => {
    pedidos.push(String(url)); f.opciones.push(opciones);
    const r = await responder(new URL(url), opciones);
    const status = r?.status ?? 200, texto = r?.body === undefined ? '' : JSON.stringify(r.body);
    return { status, ok: status >= 200 && status < 300, text: async () => texto, json: async () => JSON.parse(texto), headers: { get: (k) => r?.headers?.[String(k).toLowerCase()] ?? null } };
  };
  f.pedidos = pedidos; f.opciones = [];
  return f;
}

/**
 * A day's temperature that moves the way air does: 9.4° most of the time, easing down to `lo` around record `iLo` and up
 * to `hi` around record `iHi` (over `ancho` records either side), so the spike filter has nothing to throw out.
 * Returns the metric fields of record i, with the exact low and high on records iLo and iHi.
 */
export function curva(i, { lo, iLo, hi, iHi, ancho = 8 }) {
  const peso = (c) => Math.max(0, 1 - Math.abs(i - c) / ancho);
  const avg = Math.round((9.4 + (lo + 0.3 - 9.4) * peso(iLo) + (hi - 0.3 - 9.4) * peso(iHi)) * 10) / 10;
  return { tempAvg: avg, tempLow: i === iLo ? lo : Math.round((avg - 0.2) * 10) / 10, tempHigh: i === iHi ? hi : Math.round((avg + 0.2) * 10) / 10 };
}
