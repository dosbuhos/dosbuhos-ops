// The weather at the winery, day by day, from Open-Meteo (free, no key). Most tables are outside, so the forecast sits
// next to each day's bookings: rain or wind decides staffing and whether to warn guests or seat them under cover.
// Past days come from the same call (past_days), so last week shows what the weather actually was.
const URL_CLIMA = 'https://api.open-meteo.com/v1/forecast?latitude=20.9153&longitude=-100.7436'
  + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max'
  + '&timezone=America%2FMexico_City&past_days=31&forecast_days=16';
const VIGENCIA_MS = 60 * 60_000;                             // the forecast changes a few times a day; an hour is plenty

let memo = { at: 0, dias: null };

/** Map(YYYY-MM-DD -> { codigo, max, min, lluvia, mm, viento }) or an empty Map when the service does not answer. */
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

export function leer(j) {
  const d = j?.daily || {}, out = new Map();
  (d.time || []).forEach((f, i) => {
    const n = (k) => (Array.isArray(d[k]) && d[k][i] != null ? Number(d[k][i]) : null);
    out.set(f, { codigo: n('weather_code'), max: n('temperature_2m_max'), min: n('temperature_2m_min'), lluvia: n('precipitation_probability_max'), mm: n('precipitation_sum'), viento: n('wind_speed_10m_max') });
  });
  return out;
}

export function olvidarClima() { memo = { at: 0, dias: null }; }
