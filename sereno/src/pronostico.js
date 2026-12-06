// The forecast for each station's spot, from two sources:
//   met   MET Norway's Locationforecast (api.met.no): hour by hour for about two days, then every six hours out to
//         nine. Free under CC BY 4.0. Their terms, which Eric accepted: say who is asking in User-Agent, never ask
//         again before the answer expires, send If-Modified-Since, and do not call on the stroke of the hour.
//   wu5   Weather Underground's 5-day forecast (the station owner's key): day and night, with a sentence in Spanish.
// The newest forecast replaces the one before. The first one read on each local day is also kept (`forecast_log`),
// to be compared later with what the station measured.
import { diaLocal, inicioDia, diasEntre, esFecha } from './fechas.js';

export const AGENTE = 'Sereno/1.0 https://dosbuhos.com';
const tiene = (v) => v !== null && v !== undefined && !Number.isNaN(v);
const num = (v) => { if (v === null || v === undefined || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
const r1 = (v) => (tiene(v) ? Math.round(v * 10) / 10 : null);
const sinLlave = (s) => String(s || '').replace(/[0-9a-f]{32}/gi, '…').replace(/\s+/g, ' ').trim().slice(0, 180);

export const urlMet = (e) => `https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${Number(e.lat).toFixed(4)}&lon=${Number(e.lon).toFixed(4)}${tiene(e.elev_m) ? `&altitude=${Math.round(e.elev_m)}` : ''}`;
export const urlWu5 = (e, key) => `https://api.weather.com/v3/wx/forecast/daily/5day?geocode=${Number(e.lat).toFixed(3)},${Number(e.lon).toFixed(3)}&format=json&units=m&language=es-MX&apiKey=${encodeURIComponent(key)}`;

/** One call for JSON. Never throws. { ok, status, json?, igual? (304), expira, modificado, ms, error? } */
export async function pedirJson(url, opciones = {}, fetcher = fetch) {
  const t0 = Date.now();
  try {
    const r = await fetcher(url, opciones), cab = (k) => r.headers?.get?.(k) ?? null;
    const base = { status: r.status, ms: Date.now() - t0, expira: cab('expires'), modificado: cab('last-modified') };
    if (r.status === 304) return { ok: true, igual: true, ...base };
    if (!r.ok) return { ok: false, ...base, error: sinLlave(`HTTP ${r.status} ${await r.text().catch(() => '')}`) };
    const j = await r.json().catch(() => null);
    return j ? { ok: true, json: j, ...base } : { ok: false, ...base, error: 'Respuesta ilegible' };
  } catch (e) {
    return { ok: false, status: null, ms: Date.now() - t0, error: sinLlave((e && e.message) || e) || 'Sin respuesta' };
  }
}

// ---- What the sky will do, in ten words both sources can be read into ----
export const TIPOS = ['despejado', 'poco-nublado', 'medio-nublado', 'nublado', 'niebla', 'viento', 'llovizna', 'lluvia', 'aguacero', 'nieve', 'tormenta'];   // mildest first
const FRASES = { despejado: 'Despejado', 'poco-nublado': 'Poco nublado', 'medio-nublado': 'Medio nublado', nublado: 'Nublado', niebla: 'Niebla', viento: 'Ventoso', llovizna: 'Llovizna', lluvia: 'Lluvia', aguacero: 'Aguacero', nieve: 'Nieve', tormenta: 'Tormenta' };
const MOJADOS = ['llovizna', 'lluvia', 'aguacero', 'nieve', 'tormenta'];

/** MET Norway's symbol (clearsky_day, lightrainshowers_night, rainandthunder…) as one of TIPOS. */
export function tipoMet(simbolo) {
  const s = String(simbolo || '').split('_')[0];
  if (!s) return null;
  if (s.includes('thunder')) return 'tormenta';
  if (s.includes('snow') || s.includes('sleet')) return 'nieve';
  if (s.startsWith('heavyrain')) return 'aguacero';
  if (s.startsWith('lightrain')) return 'llovizna';
  if (s.startsWith('rain')) return 'lluvia';
  return { fog: 'niebla', cloudy: 'nublado', partlycloudy: 'medio-nublado', fair: 'poco-nublado', clearsky: 'despejado' }[s] || null;
}

// The Weather Company's icon codes (0..47).
const WU = { 0: 'tormenta', 1: 'tormenta', 2: 'tormenta', 3: 'tormenta', 4: 'tormenta', 5: 'nieve', 6: 'nieve', 7: 'nieve', 8: 'llovizna', 9: 'llovizna', 10: 'lluvia', 11: 'lluvia', 12: 'lluvia',
  13: 'nieve', 14: 'nieve', 15: 'nieve', 16: 'nieve', 17: 'tormenta', 18: 'nieve', 19: 'niebla', 20: 'niebla', 21: 'niebla', 22: 'niebla', 23: 'viento', 24: 'viento', 25: 'despejado',
  26: 'nublado', 27: 'nublado', 28: 'nublado', 29: 'medio-nublado', 30: 'medio-nublado', 31: 'despejado', 32: 'despejado', 33: 'poco-nublado', 34: 'poco-nublado', 35: 'tormenta',
  36: 'despejado', 37: 'tormenta', 38: 'tormenta', 39: 'lluvia', 40: 'aguacero', 41: 'nieve', 42: 'nieve', 43: 'nieve', 45: 'lluvia', 46: 'nieve', 47: 'tormenta' };
export const tipoWu = (codigo) => WU[codigo] || null;

/** MET Norway's answer as rows of `forecast_hours` (without station, source and fetched_at), oldest first. */
export function horasMet(j) {
  const serie = j?.properties?.timeseries;
  if (!Array.isArray(serie)) return [];
  const kmh = (ms) => (tiene(num(ms)) ? Math.round(num(ms) * 36) / 10 : null);
  return serie.map((p) => {
    const ts = Math.round(Date.parse(p?.time) / 1000), d = p?.data || {}, i = d.instant?.details || {}, tramo = d.next_1_hours || d.next_6_hours || null, det = tramo?.details || {}, seis = !d.next_1_hours && d.next_6_hours;
    if (!Number.isFinite(ts)) return null;
    return {
      ts, span_h: d.next_1_hours ? 1 : d.next_6_hours ? 6 : null,
      temp_c: num(i.air_temperature), temp_p10_c: num(i.air_temperature_percentile_10), temp_p90_c: num(i.air_temperature_percentile_90),
      temp_max_c: seis ? num(det.air_temperature_max) : null, temp_min_c: seis ? num(det.air_temperature_min) : null,
      dewpt_c: num(i.dew_point_temperature), humidity: num(i.relative_humidity),
      wind_kmh: kmh(i.wind_speed), gust_kmh: kmh(i.wind_speed_of_gust), wind_dir: num(i.wind_from_direction),
      pressure_hpa: num(i.air_pressure_at_sea_level), cloud: num(i.cloud_area_fraction),
      rain_mm: num(det.precipitation_amount), rain_min_mm: num(det.precipitation_amount_min), rain_max_mm: num(det.precipitation_amount_max),
      rain_prob: num(det.probability_of_precipitation), thunder_prob: num(det.probability_of_thunder),
      uv: num(i.ultraviolet_index_clear_sky), code: tipoMet(tramo?.summary?.symbol_code || d.next_12_hours?.summary?.symbol_code),
    };
  }).filter(Boolean).sort((a, b) => a.ts - b.ts);
}

/** Hour rows grouped by local day → rows of `forecast_days` (without station, source and fetched_at). */
export function diasDeHoras(horas) {
  const porDia = new Map();
  for (const h of horas) { const d = diaLocal(h.ts); if (!porDia.has(d)) porDia.set(d, []); porDia.get(d).push(h); }
  return [...porDia].map(([dia, g]) => {
    const t0 = inicioDia(dia), de = (k) => g.map((h) => h[k]).filter(tiene), max = (v) => (v.length ? Math.max(...v) : null), prom = (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
    const temps = g.flatMap((h) => [h.temp_c, h.temp_max_c, h.temp_min_c]).filter(tiene);
    const fria = g.filter((h) => tiene(h.temp_c)).reduce((a, b) => (!a || b.temp_c < a.temp_c ? b : a), null), ventosa = g.filter((h) => tiene(h.wind_kmh)).reduce((a, b) => (!a || b.wind_kmh > a.wind_kmh ? b : a), null);
    const deDia = g.filter((h) => { const x = (h.ts - t0) / 3600; return x >= 7 && x < 19; }), lluvia = de('rain_mm');
    const mm = lluvia.length ? Math.round(lluvia.reduce((a, b) => a + b, 0) * 10) / 10 : null;
    // The day's symbol: the worst wet one when it should rain, otherwise the commonest sky of the daylight hours.
    const tipos = (deDia.length ? deDia : g).map((h) => h.code).filter(Boolean), mojados = g.map((h) => h.code).filter((c) => MOJADOS.includes(c));
    const cuenta = tipos.reduce((m, c) => m.set(c, (m.get(c) || 0) + 1), new Map());
    const comun = [...cuenta].sort((a, b) => b[1] - a[1] || TIPOS.indexOf(b[0]) - TIPOS.indexOf(a[0]))[0]?.[0] || null;
    const code = mojados.length && ((mm ?? 0) >= 0.5 || mojados.length >= 2) ? mojados.sort((a, b) => TIPOS.indexOf(b) - TIPOS.indexOf(a))[0] : comun;
    return {
      target_date: dia, whole: (g[0].ts - t0) / 3600 <= 1.01 && g.reduce((s, h) => s + (h.span_h || 1), 0) >= 22 ? 1 : 0,
      temp_max_c: temps.length ? Math.max(...temps) : null, temp_min_c: temps.length ? Math.min(...temps) : null, temp_min_at: fria ? fria.ts : null,
      rain_mm: mm, rain_prob: max(de('rain_prob')), wind_kmh: ventosa ? ventosa.wind_kmh : null, gust_kmh: max(de('gust_kmh')), wind_dir: ventosa ? ventosa.wind_dir : null,
      cloud: r1(prom((deDia.length ? deDia : g).map((h) => h.cloud).filter(tiene))), humidity: r1(prom(de('humidity'))), uv: max(de('uv')),
      code, phrase: code ? FRASES[code] : null, text: null, detail: null,
    };
  });
}

/** Weather Underground's 5-day answer as rows of `forecast_days`. Day and night go into `detail` as they came. */
export function diasWu(j) {
  const fechas = Array.isArray(j?.validTimeLocal) ? j.validTimeLocal : [], p = j?.daypart?.[0] || {}, out = [];
  fechas.forEach((valida, i) => {
    const dia = String(valida || '').slice(0, 10);
    if (!esFecha(dia)) return;
    const parte = (k) => {
      const x = 2 * i + k;
      if (!tiene(num(p.temperature?.[x])) && !p.daypartName?.[x]) return null;   // after 3 pm today's day half is gone
      return { nombre: p.daypartName?.[x] ?? null, temp: num(p.temperature?.[x]), lluvia_prob: num(p.precipChance?.[x]), lluvia_mm: num(p.qpf?.[x]), nubes: num(p.cloudCover?.[x]), humedad: num(p.relativeHumidity?.[x]),
        viento: num(p.windSpeed?.[x]), viento_dir: num(p.windDirection?.[x]), uv: num(p.uvIndex?.[x]), tipo: tipoWu(num(p.iconCode?.[x])), frase: p.wxPhraseLong?.[x] ?? null, texto: p.narrative?.[x] ?? null };
    };
    const d = parte(0), n = parte(1), partes = [d, n].filter(Boolean), de = (k) => partes.map((x) => x[k]).filter(tiene), max = (v) => (v.length ? Math.max(...v) : null);
    const lider = d || n;
    out.push({
      target_date: dia, whole: d ? 1 : 0,
      temp_max_c: num(j.calendarDayTemperatureMax?.[i]) ?? num(j.temperatureMax?.[i]), temp_min_c: num(j.calendarDayTemperatureMin?.[i]) ?? num(j.temperatureMin?.[i]), temp_min_at: null,
      rain_mm: num(j.qpf?.[i]), rain_prob: max(de('lluvia_prob')), wind_kmh: max(de('viento')), gust_kmh: null, wind_dir: lider?.viento_dir ?? null,
      cloud: de('nubes').length ? r1(de('nubes').reduce((a, b) => a + b, 0) / de('nubes').length) : null, humidity: de('humedad').length ? r1(de('humedad').reduce((a, b) => a + b, 0) / de('humedad').length) : null, uv: d?.uv ?? null,
      code: lider?.tipo ?? null, phrase: lider?.frase ?? null, text: typeof j.narrative?.[i] === 'string' ? j.narrative[i] : null,
      detail: JSON.stringify({ dia: d, noche: n }),
    });
  });
  return out;
}

const COLS_H = ['ts', 'span_h', 'temp_c', 'temp_p10_c', 'temp_p90_c', 'temp_max_c', 'temp_min_c', 'dewpt_c', 'humidity', 'wind_kmh', 'gust_kmh', 'wind_dir', 'pressure_hpa', 'cloud', 'rain_mm', 'rain_min_mm', 'rain_max_mm', 'rain_prob', 'thunder_prob', 'uv', 'code'];
const COLS_D = ['target_date', 'whole', 'temp_max_c', 'temp_min_c', 'temp_min_at', 'rain_mm', 'rain_prob', 'wind_kmh', 'gust_kmh', 'wind_dir', 'cloud', 'humidity', 'uv', 'code', 'phrase', 'text', 'detail'];

/** Replace a source's forecast with a new one, and keep the day's first forecast for scoring. */
export async function guardar(db, estacion, fuente, { horas = null, dias }, ahora) {
  const hoy = diaLocal(ahora), pasos = [];
  if (horas) {
    pasos.push(db.prepare('DELETE FROM forecast_hours WHERE station_id = ? AND source = ?').bind(estacion, fuente));
    const sql = `INSERT OR REPLACE INTO forecast_hours (station_id, source, ${COLS_H.join(', ')}, fetched_at) VALUES (?, ?, ${COLS_H.map(() => '?').join(', ')}, ?)`;
    for (const h of horas) pasos.push(db.prepare(sql).bind(estacion, fuente, ...COLS_H.map((k) => h[k] ?? null), ahora));
  }
  pasos.push(db.prepare('DELETE FROM forecast_days WHERE station_id = ? AND source = ?').bind(estacion, fuente));
  const sqlD = `INSERT OR REPLACE INTO forecast_days (station_id, source, ${COLS_D.join(', ')}, fetched_at) VALUES (?, ?, ${COLS_D.map(() => '?').join(', ')}, ?)`;
  for (const d of dias) {
    pasos.push(db.prepare(sqlD).bind(estacion, fuente, ...COLS_D.map((k) => d[k] ?? null), ahora));
    if (d.whole && d.target_date >= hoy) pasos.push(db.prepare('INSERT OR IGNORE INTO forecast_log (station_id, source, issued_date, target_date, lead, temp_max_c, temp_min_c, rain_mm, rain_prob) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(estacion, fuente, hoy, d.target_date, diasEntre(hoy, d.target_date) - 1, d.temp_max_c ?? null, d.temp_min_c ?? null, d.rain_mm ?? null, d.rain_prob ?? null));
  }
  for (let i = 0; i < pasos.length; i += 40) await db.batch(pasos.slice(i, i + 40));
}

async function anotar(db, ahora, estacion, tipo, r, n = 0) {
  await db.prepare('INSERT INTO fetch_log (at, station_id, kind, day, status, ok, records, ms, error) VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?)')
    .bind(ahora, estacion, tipo, r.status ?? null, r.ok ? 1 : 0, n, r.ms ?? null, r.error || null).run();
}
const marcar = (db, estacion, fuente, c) => db.prepare(`INSERT INTO sources (station_id, source, fetched_at, ok_at, next_at, last_modified, status, error, raw) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
  ON CONFLICT (station_id, source) DO UPDATE SET fetched_at = ?3, ok_at = COALESCE(?4, ok_at), next_at = ?5, last_modified = COALESCE(?6, last_modified), status = ?7, error = ?8, raw = COALESCE(?9, raw)`)
  .bind(estacion, fuente, c.ahora, c.bien ? c.ahora : null, c.sigue, c.modificado ?? null, c.status ?? null, c.error ?? null, c.raw ?? null).run();

/**
 * Read whichever forecast is due for one station. MET Norway says when its answer expires; Weather Underground is
 * asked every three hours. `dormir` waits a few seconds before MET, so the call never lands on the minute.
 */
export async function pronosticar(env, e, ahora, key, fetcher = fetch, dormir = (ms) => new Promise((r) => setTimeout(r, ms))) {
  const db = env.DB, out = {};
  if (!tiene(e.lat) || !tiene(e.lon)) return out;
  const f = Object.fromEntries((await db.prepare("SELECT source, next_at, last_modified FROM sources WHERE station_id = ? AND source IN ('met', 'wu5')").bind(e.id).all()).results.map((s) => [s.source, s]));

  if (!(f.met?.next_at > ahora)) {
    await dormir(2000 + Math.floor(Math.random() * 20_000));
    const r = await pedirJson(urlMet(e), { headers: { 'user-agent': AGENTE, accept: 'application/json', ...(f.met?.last_modified ? { 'if-modified-since': f.met.last_modified } : {}) } }, fetcher);
    const vence = r.expira ? Math.round(Date.parse(r.expira) / 1000) : NaN, sigue = (Number.isFinite(vence) && vence > ahora ? vence : ahora + 3600) + 60 + Math.floor(Math.random() * 180);
    let n = 0;
    if (r.ok && !r.igual) {
      const horas = horasMet(r.json);
      n = horas.length;
      if (!n) { r.ok = false; r.error = 'El pronóstico llegó sin horas'; }
      else await guardar(db, e.id, 'met', { horas, dias: diasDeHoras(horas) }, ahora);
    }
    await anotar(db, ahora, e.id, 'met', r, n);
    await marcar(db, e.id, 'met', { ahora, bien: r.ok, sigue: r.ok ? sigue : ahora + 1800, modificado: r.ok ? r.modificado : null, status: r.status, error: r.ok ? null : r.error,
      raw: r.ok && !r.igual ? JSON.stringify({ meta: r.json?.properties?.meta ?? null, muestra: (r.json?.properties?.timeseries || []).slice(0, 2) }).slice(0, 20_000) : null });
    out.met = r.ok ? (r.igual ? 'igual' : n) : r.error;
  }

  if (key && !(f.wu5?.next_at > ahora)) {
    const r = await pedirJson(urlWu5(e, key), { headers: { accept: 'application/json' } }, fetcher);
    let n = 0;
    if (r.ok) {
      const dias = diasWu(r.json);
      n = dias.length;
      if (!n) { r.ok = false; r.error = 'El pronóstico llegó sin días'; }
      else await guardar(db, e.id, 'wu5', { dias }, ahora);
    }
    await anotar(db, ahora, e.id, 'wu5', r, n);
    await marcar(db, e.id, 'wu5', { ahora, bien: r.ok, sigue: ahora + (r.ok ? 3 * 3600 - 120 : 3600), status: r.status, error: r.ok ? null : r.error, raw: r.ok ? JSON.stringify(r.json).slice(0, 60_000) : null });
    out.wu5 = r.ok ? n : r.error;
  }
  return out;
}
