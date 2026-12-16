// The weather at the winery, day by day, from Open-Meteo (free, no key). Most tables are outside, so the forecast sits
// next to each day's bookings: rain or wind decides staffing and whether to warn guests or seat them under cover.
// Past days come from the same call (past_days), so last week shows what the weather actually was.
const URL_CLIMA = 'https://api.open-meteo.com/v1/forecast?latitude=20.9153&longitude=-100.7436'
  + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max'
  + '&hourly=weather_code,temperature_2m,precipitation_probability,wind_speed_10m'
  + '&timezone=America%2FMexico_City&past_days=31&forecast_days=16';
const VIGENCIA_MS = 60 * 60_000;                             // the forecast changes a few times a day; an hour is plenty

let memo = { at: 0, dias: null };

/** Map(YYYY-MM-DD -> { codigo, servicio, max, min, lluvia, mm, viento, horas }) or an empty Map when the service does not answer. */
export async function clima(ahora = Date.now(), fetcher = fetch) {
  if (memo.dias && ahora - memo.at < VIGENCIA_MS) return memo.dias;
  try {
    const r = await fetcher(URL_CLIMA, { cf: { cacheTtl: 1800 } });
    if (!r.ok) throw new Error(`open-meteo ${r.status}`);
    memo = { at: ahora, dias: leer(await r.json()) };
  } catch (e) {
    console.log('clima', String(e));
    if (!memo.dias) return new Map();                        // never block the manifest on the weather
  }
  return memo.dias;
}

/** Service hours shown hour by hour (the restaurant opens 11:00 and closes around 18:00). */
export const HORAS = [11, 12, 13, 14, 15, 16, 17, 18];

export function leer(j) {
  const d = j?.daily || {}, hh = j?.hourly || {}, out = new Map();
  const porDia = new Map();
  (hh.time || []).forEach((t, i) => {
    const f = String(t).slice(0, 10), h = Number(String(t).slice(11, 13));
    if (!HORAS.includes(h)) return;
    const n = (k) => (Array.isArray(hh[k]) && hh[k][i] != null ? Number(hh[k][i]) : null);
    if (!porDia.has(f)) porDia.set(f, []);
    porDia.get(f).push({ h, codigo: n('weather_code'), temp: n('temperature_2m'), lluvia: n('precipitation_probability'), viento: n('wind_speed_10m') });
  });
  (d.time || []).forEach((f, i) => {
    const n = (k) => (Array.isArray(d[k]) && d[k][i] != null ? Number(d[k][i]) : null);
    const horas = porDia.get(f) || [];
    // codigo is the worst weather of the day's 24 hours; servicio is the sky while the tables are full (see below)
    out.set(f, { codigo: n('weather_code'), servicio: cieloDeServicio(horas), max: n('temperature_2m_max'), min: n('temperature_2m_min'), lluvia: n('precipitation_probability_max'), mm: n('precipitation_sum'), viento: n('wind_speed_10m_max'), horas });
  });
  return out;
}

/**
 * The sky during service as one weather code, from a day's service hours (horas, as leer() gives them): the day's own
 * code is the worst weather of its 24 hours, so a fog at dawn or a drizzle at night names a day that was clear while
 * the tables were full. Rain when it rained two hours or more of service (the worst of them); else the sky most of
 * those hours had (the median of clear 0, mostly clear 1, partly cloudy 2 and overcast 3; fog counts as overcast).
 * Null without hours.
 */
export function cieloDeServicio(horas) {
  const cs = (horas || []).map((x) => x.codigo).filter((c) => c != null); if (!cs.length) return null;
  const lluvia = cs.filter((c) => c >= 51); if (lluvia.length >= 2) return Math.max(...lluvia);
  const cielo = cs.filter((c) => c < 51).map((c) => Math.min(c, 3)).sort((x, y) => x - y);
  return cielo.length ? cielo[Math.floor((cielo.length - 1) / 2)] : Math.max(...lluvia);
}

export function olvidarClima() { memo = { at: 0, dias: null }; }
