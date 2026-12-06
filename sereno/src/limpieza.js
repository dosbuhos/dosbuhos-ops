// Checks on what the station reports. The archive has sensor and transmission spikes (20 Nov 2026: 1,250 mm of rain
// and a UV index of 191; 23 and 24 Nov: 240 km/h wind). A value outside its plausible range is left out (NULL) and the
// column is named in the row's flags; the original stays in `raw`.

/** Plausible ranges for San Miguel de Allende at 2,000 m, in the units stored. */
export const RANGOS = {
  temp: [-20, 50],          // °C
  dewpt: [-40, 35],         // °C
  humidity: [1, 100],       // %
  windDir: [0, 360],        // degrees
  wind: [0, 150],           // km/h
  gust: [0, 150],           // km/h
  pressure: [700, 1085],    // hPa: wide enough for station pressure at altitude and for sea-level pressure
  rainRate: [0, 300],       // mm/h
  rainDay: [0, 300],        // mm since midnight
  uv: [0, 16],              // index
  solar: [0, 1500],         // W/m²
  heatIndex: [-20, 60],     // °C
  windChill: [-40, 50],     // °C
};

/** A step of the day counter larger than this between two records is a spike, not rain (the archive has a record about every 5 minutes; 60 mm in one step is beyond any storm here). */
export const TOPE_LLUVIA_MM = 60;

export const num = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const r2 = (n) => Math.round(n * 100) / 100;

/** [[column, value, range name], ...] → { valores: { column: number | null }, fuera: [columns thrown out] } */
export function revisar(campos) {
  const valores = {}, fuera = [];
  for (const [col, v, rango] of campos) {
    const n = num(v);
    if (n === null) { valores[col] = null; continue; }
    const [lo, hi] = RANGOS[rango];
    if (n < lo || n > hi) { valores[col] = null; fuera.push(col); } else valores[col] = n;
  }
  return { valores, fuera };
}

/**
 * Rain per record from the station's day counter (mm since local midnight), in time order, starting a day at 0.
 * The counter only goes up, so the rain of a record is its increase since the record before. Three cases are not rain:
 *   - a jump larger than `tope`: a spike. Nothing is counted and the count goes on from the new level, because the
 *     station keeps the spike in its counter until midnight (20 Nov 2026 stayed at 1,250 mm all day);
 *   - the counter going back: the station restarted its count; what it shows now fell since the restart;
 *   - a missing value: unknown.
 * Returns { mm: [number | null], saltos: [indexes of the records whose jump was thrown out] }.
 */
export function lluviaPorRegistro(acumulados, tope = TOPE_LLUVIA_MM) {
  const mm = [], saltos = [];
  let prev = 0;
  acumulados.forEach((a, i) => {
    const v = num(a);
    if (v === null || v < 0) { mm.push(null); return; }
    const d = v - prev;
    if (d < -0.5) {                                   // the count restarted
      if (v <= tope) mm.push(r2(v)); else { mm.push(null); saltos.push(i); }
      prev = v;
    } else if (d <= 0) {                              // no rain (or rounding noise): keep the higher level
      mm.push(0);
    } else if (d <= tope) {
      mm.push(r2(d)); prev = v;
    } else {                                          // spike: count nothing, go on from the new level
      mm.push(null); saltos.push(i); prev = v;
    }
  });
  return { mm, saltos };
}
