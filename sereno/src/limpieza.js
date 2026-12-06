// Checks on what the station reports. The archive has sensor and transmission spikes (20 Nov 2026: 1,250 mm of rain
// and a UV index of 191; 23 and 24 Nov: 240 km/h wind). A value outside its plausible range is left out (NULL) and the
// column is named in the row's flags; the original stays in `raw`.

/** Plausible ranges for San Miguel de Allende at 2,000 m, in the units stored. */
export const RANGOS = {
  temp: [-12, 42],          // °C: the area's lowest in 45 years is about -6 and its highest about 36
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
  heatIndex: [-12, 50],     // °C
  windChill: [-20, 42],     // °C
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

// ---- Spikes: a value that is possible somewhere but not here and now ----
// The sensor sometimes sends one wild reading, or freezes on one for half an hour (12 Aug 2026: -18.3° at 3 am between
// readings of 14°; 28 Apr 2026: 46.9° for 35 minutes at 11 pm). Each record is compared with the median of the records
// within 90 minutes either side (without itself): air temperature cannot move that far in that time here.
export const VENTANA_S = 90 * 60;
export const PICO = { temp_avg_c: 8, temp_high_c: 10, temp_low_c: 10, dewpt_avg_c: 10, dewpt_high_c: 12, dewpt_low_c: 12 };
const BASE_PICO = { temp_avg_c: 'temp_avg_c', temp_high_c: 'temp_avg_c', temp_low_c: 'temp_avg_c', dewpt_avg_c: 'dewpt_avg_c', dewpt_high_c: 'dewpt_avg_c', dewpt_low_c: 'dewpt_avg_c' };
// What a thrown-out temperature takes with it: values the station works out from it.
const ARRASTRA = { temp_avg_c: ['heat_index_avg_c', 'wind_chill_avg_c'], temp_high_c: ['heat_index_high_c', 'wind_chill_high_c'], temp_low_c: ['heat_index_low_c', 'wind_chill_low_c'] };
const mediana = (v) => { if (!v.length) return null; const o = [...v].sort((a, b) => a - b), m = o.length >> 1; return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2; };

/**
 * rows in time order, each { ts, <columns>, fuera: [] } → the same rows with spikes set to null and named in `fuera`.
 * The median comes from the average columns, which spikes rarely reach all at once; at least 6 neighbours are needed.
 */
export function quitarPicos(filas) {
  const ref = {};
  for (const base of new Set(Object.values(BASE_PICO))) ref[base] = filas.map((f) => f[base]);
  const medianas = {};
  for (const base of Object.keys(ref)) {
    medianas[base] = filas.map((f, i) => {
      const v = [];
      for (let j = i - 1; j >= 0 && f.ts - filas[j].ts <= VENTANA_S; j--) if (ref[base][j] !== null && ref[base][j] !== undefined) v.push(ref[base][j]);
      for (let j = i + 1; j < filas.length && filas[j].ts - f.ts <= VENTANA_S; j++) if (ref[base][j] !== null && ref[base][j] !== undefined) v.push(ref[base][j]);
      return v.length >= 6 ? mediana(v) : null;
    });
  }
  filas.forEach((f, i) => {
    for (const [col, tope] of Object.entries(PICO)) {
      const m = medianas[BASE_PICO[col]][i];
      if (f[col] === null || f[col] === undefined || m === null) continue;
      if (Math.abs(f[col] - m) > tope) { f[col] = null; f.fuera.push(col); for (const otra of ARRASTRA[col] || []) if (f[otra] !== null && f[otra] !== undefined) { f[otra] = null; f.fuera.push(otra); } }
    }
  });
  return filas;
}
