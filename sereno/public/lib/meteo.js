// Numbers worked out from what a station measures. Temperatures in °C, humidity in %, pressure in kPa unless said.
const tiene = (v) => v !== null && v !== undefined && !Number.isNaN(v);

/** Saturation vapour pressure, kPa (Tetens, as FAO-56 uses it). */
export const presionVapor = (t) => 0.6108 * Math.exp((17.27 * t) / (t + 237.3));

/** Vapour pressure deficit, kPa: how hard the air pulls water out of a leaf. */
export const dpv = (t, h) => (tiene(t) && tiene(h) ? presionVapor(t) * (1 - h / 100) : null);

/** Air pressure at a height, kPa (standard atmosphere). */
export const presionEnAltura = (elev = 0) => 101.3 * ((293 - 0.0065 * elev) / 293) ** 5.26;

/** Wet-bulb temperature: the psychrometer equation solved by halves, at the air pressure of the place. */
export function bulboHumedo(t, h, elev = 0) {
  if (!tiene(t) || !tiene(h)) return null;
  const e = presionVapor(t) * Math.min(100, Math.max(1, h)) / 100, g = 0.000662 * presionEnAltura(elev);
  let a = t - 40, b = t;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (presionVapor(m) - g * (t - m) > e) b = m; else a = m; }
  return (a + b) / 2;
}

/** Delta T: air temperature minus wet bulb. Sprayers use it: 2 to 8 is the comfortable band. */
export const deltaT = (t, h, elev = 0) => { const w = bulboHumedo(t, h, elev); return w === null ? null : t - w; };

/** Growing degree days of one day over a base (10 °C for vines). */
export const gradosDia = (tmax, tmin, base = 10) => (tiene(tmax) && tiene(tmin) ? Math.max(0, (tmax + tmin) / 2 - base) : null);

/** Sunlight above the atmosphere over a whole day, MJ/m² (FAO-56 eq. 21). `doy` is the day of the year, 1..366. */
export function radiacionExtraterrestre(lat, doy) {
  const f = (lat * Math.PI) / 180, dr = 1 + 0.033 * Math.cos((2 * Math.PI * doy) / 365), d = 0.409 * Math.sin((2 * Math.PI * doy) / 365 - 1.39);
  const ws = Math.acos(Math.max(-1, Math.min(1, -Math.tan(f) * Math.tan(d))));
  return ((24 * 60) / Math.PI) * 0.082 * dr * (ws * Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.sin(ws));
}

/**
 * Reference evapotranspiration of one day, mm (FAO-56 Penman-Monteith, eq. 6): what a well-watered lawn would lose.
 *   tmax, tmin °C · hmax, hmin % · viento m/s at 2 m · rs MJ/m² of sunlight that day · lat degrees · elev m · doy 1..366
 * null when a piece is missing.
 */
export function et0({ tmax, tmin, hmax, hmin, viento, rs, lat, elev = 0, doy }) {
  if (![tmax, tmin, hmax, hmin, viento, rs, lat, doy].every(tiene)) return null;
  const tm = (tmax + tmin) / 2, g = 0.000665 * presionEnAltura(elev);
  const es = (presionVapor(tmax) + presionVapor(tmin)) / 2, ea = (presionVapor(tmin) * hmax + presionVapor(tmax) * hmin) / 200;
  const pend = (4098 * presionVapor(tm)) / (tm + 237.3) ** 2;
  const rso = (0.75 + 2e-5 * elev) * radiacionExtraterrestre(lat, doy);
  const rns = 0.77 * rs, cielo = rso > 0 ? Math.min(1, Math.max(0.3, rs / rso)) : 1;
  const rnl = 4.903e-9 * (((tmax + 273.16) ** 4 + (tmin + 273.16) ** 4) / 2) * (0.34 - 0.14 * Math.sqrt(Math.max(0, ea))) * (1.35 * cielo - 0.35);
  const v = (0.408 * pend * (rns - rnl) + g * (900 / (tm + 273)) * viento * (es - ea)) / (pend + g * (1 + 0.34 * viento));
  return Math.max(0, v);
}

const BEAUFORT = [[1, 'Calma'], [6, 'Ventolina'], [12, 'Brisa muy débil'], [20, 'Brisa débil'], [29, 'Brisa moderada'], [39, 'Brisa fresca'], [50, 'Brisa fuerte'], [62, 'Viento fuerte'], [75, 'Temporal'], [89, 'Temporal fuerte'], [103, 'Temporal duro'], [118, 'Borrasca'], [Infinity, 'Huracán']];
/** Beaufort's scale for a wind in km/h: { fuerza 0..12, nombre }. */
export function beaufort(kmh) { const i = BEAUFORT.findIndex(([tope]) => (kmh ?? 0) < tope); return { fuerza: i, nombre: BEAUFORT[i][1] }; }

const R16 = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
const R8 = ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'];
/** Where a wind comes from, in letters (16 points) and in a word (8). */
export const rumbo = (grados) => (tiene(grados) ? { letras: R16[Math.round((((grados % 360) + 360) % 360) / 22.5) % 16], palabra: R8[Math.round((((grados % 360) + 360) % 360) / 45) % 8] } : null);

/** Day of the year (1..366) of a YYYY-MM-DD. */
export const diaDelAnio = (iso) => Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${iso.slice(0, 4)}-01-01T00:00:00Z`)) / 86_400_000) + 1;
