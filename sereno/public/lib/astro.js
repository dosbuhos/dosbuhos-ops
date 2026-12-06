// The sun and the moon over a place at a moment, from the Astronomical Almanac's low-precision formulas: the sun to
// about a hundredth of a degree, the moon to a few tenths. Enough to draw the sky and to time sunrise to the minute.
// Used by the page (the sky panel, day and night on the charts) and by the Worker (how much sun a clear day gives).
const R = Math.PI / 180;
const sin = (g) => Math.sin(g * R), cos = (g) => Math.cos(g * R), tan = (g) => Math.tan(g * R);
const norm = (g) => ((g % 360) + 360) % 360;

/** Days since 2000-01-01 12:00 UTC for an epoch in seconds. */
const dj = (ts) => ts / 86_400 - 10_957.5;

function ecuatorial(lon, lat, d) {
  const e = 23.439 - 0.00000036 * d;
  return { ra: norm(Math.atan2(sin(lon) * cos(e) - tan(lat) * sin(e), cos(lon)) / R), dec: Math.asin(sin(lat) * cos(e) + cos(lat) * sin(e) * sin(lon)) / R };
}
function horizonte({ ra, dec }, d, lat, lon) {
  const H = norm(280.46061837 + 360.98564736629 * d + lon - ra);
  return { alt: Math.asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(H)) / R, az: norm(Math.atan2(sin(H), cos(H) * sin(lat) - tan(dec) * cos(lat)) / R + 180) };
}
const lonSol = (d) => { const g = norm(357.529 + 0.98560028 * d); return norm(280.459 + 0.98564736 * d + 1.915 * sin(g) + 0.02 * sin(2 * g)); };
function eclLuna(d) {
  const M = norm(134.963 + 13.064993 * d), F = norm(93.272 + 13.22935 * d), D = norm(297.85 + 12.190749 * d), Ms = norm(357.529 + 0.98560028 * d);
  return {
    lon: norm(218.316 + 13.176396 * d + 6.289 * sin(M) + 1.274 * sin(2 * D - M) + 0.658 * sin(2 * D) + 0.214 * sin(2 * M) - 0.186 * sin(Ms) - 0.114 * sin(2 * F)),
    lat: 5.128 * sin(F) + 0.281 * sin(M + F) + 0.278 * sin(M - F),
  };
}

/** Where the sun is: { alt, az } in degrees (az from north, clockwise). No refraction. */
export function sol(ts, lat, lon) { const d = dj(ts); return horizonte(ecuatorial(lonSol(d), 0, d), d, lat, lon); }

const FASES = ['Luna nueva', 'Creciente', 'Cuarto creciente', 'Gibosa creciente', 'Luna llena', 'Gibosa menguante', 'Cuarto menguante', 'Menguante'];
/** The moon: { alt, az, fase (0 new, 0.5 full, towards 1 waning), luz (lit fraction 0..1), nombre }. */
export function luna(ts, lat, lon) {
  const d = dj(ts), m = eclLuna(d), elong = norm(m.lon - lonSol(d));
  return { ...horizonte(ecuatorial(m.lon, m.lat, d), d, lat, lon), fase: elong / 360, luz: (1 - cos(elong)) / 2, nombre: FASES[Math.round(elong / 45) % 8] };
}

/** The moments in [t0, t1] where f crosses `umbral`, each as { ts, sube }. Scans every `paso` seconds and closes in by halves. */
function cruces(f, t0, t1, umbral, paso = 300) {
  const out = []; let a = t0, fa = f(a) - umbral;
  for (let b = t0 + paso; b <= t1; b += paso) {
    const fb = f(b) - umbral;
    if ((fa < 0) !== (fb < 0)) { let x = a, y = b, fx = fa; for (let i = 0; i < 12; i++) { const m = (x + y) / 2, fm = f(m) - umbral; if ((fx < 0) !== (fm < 0)) y = m; else { x = m; fx = fm; } } out.push({ ts: Math.round((x + y) / 2), sube: fa < 0 }); }
    a = b; fa = fb;
  }
  return out;
}

/**
 * The sun's day, for the local day that starts at `medianoche` (epoch seconds): first light and last light (the sun
 * 6° below the horizon), sunrise and sunset (the upper edge on the horizon, with refraction), and the highest point.
 * A time is null when it does not happen that day.
 */
export function diaSolar(medianoche, lat, lon) {
  const alt = (t) => sol(t, lat, lon).alt, fin = medianoche + 86_400;
  const de = (lista, sube) => lista.find((c) => c.sube === sube)?.ts ?? null;
  const h = cruces(alt, medianoche, fin, -0.833), c = cruces(alt, medianoche, fin, -6);
  let mediodia = medianoche, altMax = -90;
  for (let t = medianoche; t <= fin; t += 120) { const a = alt(t); if (a > altMax) { altMax = a; mediodia = t; } }
  const salida = de(h, true), puesta = de(h, false);
  return { alba: de(c, true), salida, mediodia, puesta, anochecer: de(c, false), altMax, duracion: salida !== null && puesta !== null ? puesta - salida : altMax > 0 ? 86_400 : 0 };
}

/** Moonrise and moonset within the 24 hours from `t0` (null when it does not happen). */
export function diaLunar(t0, lat, lon) {
  const c = cruces((t) => luna(t, lat, lon).alt, t0, t0 + 86_400, 0.125, 600);
  return { salida: c.find((x) => x.sube)?.ts ?? null, puesta: c.find((x) => !x.sube)?.ts ?? null };
}

/** Sunlight a cloudless sky gives on flat ground, W/m², for the sun `alt` degrees up at `elev` metres (Haurwitz, thinner air higher up). */
export function cieloDespejado(alt, elev = 0) {
  if (!(alt > 0)) return 0;
  const cz = sin(alt);
  return 1098 * cz * Math.exp(-0.059 / cz) * (1 + 0.035 * (elev / 1000));
}

/** The energy of a whole cloudless day on flat ground, MJ/m². */
export function energiaDespejada(medianoche, lat, lon, elev = 0) {
  let j = 0;
  for (let t = medianoche + 300; t < medianoche + 86_400; t += 600) j += cieloDespejado(sol(t, lat, lon).alt, elev) * 600;
  return j / 1e6;
}
