// Viticulture indices from monthly normals, each region measured over its own cycle: the seven months that end with
// its usual harvest (budbreak to harvest), so a southern-hemisphere region or a Mexican one with an August harvest is
// compared fairly with Bordeaux.
const DM = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const media = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const huglinK = (lat) => { const a = Math.abs(lat); return a < 40 ? 1 : a < 42 ? 1.02 : a < 44 ? 1.03 : a < 46 ? 1.04 : a < 48 ? 1.05 : 1.06; };

/** r: { lat, tmax[12], tmin[12], rain[12] (mm/day), sun[12] (kWh/m²/day) } · cosecha 1..12 */
export function indices(r, cosecha) {
  const h = cosecha - 1, meses = (n) => Array.from({ length: n }, (_, k) => (h - (n - 1) + k + 24) % 12);
  const tm = (m) => (r.tmax[m] + r.tmin[m]) / 2, temporada = meses(7), seis = meses(6), madurez = meses(2);
  return {
    gst: media(temporada.map(tm)),
    gdd: temporada.reduce((s, m) => s + Math.max(0, tm(m) - 10) * DM[m], 0),
    huglin: seis.reduce((s, m) => s + ((tm(m) - 10 + r.tmax[m] - 10) / 2) * DM[m], 0) * huglinK(r.lat),
    madurez: { t: media(madurez.map(tm)), rango: media(madurez.map((m) => r.tmax[m] - r.tmin[m])), noches: r.tmin[h], lluvia: madurez.reduce((s, m) => s + r.rain[m] * DM[m], 0) },
    lluvia: temporada.reduce((s, m) => s + r.rain[m] * DM[m], 0),
    sol: media(temporada.map((m) => r.sun[m])),
    temporada,
  };
}

/** Gregory Jones' classes for the growing-season mean temperature. */
export const claseGst = (t) => (t < 13 ? 'Demasiado frío' : t < 15 ? 'Fresco' : t < 17 ? 'Intermedio' : t < 19 ? 'Cálido' : t < 21 ? 'Caluroso' : t < 24 ? 'Muy caluroso' : 'Extremo');
/** Winkler's regions for degree days (°C·días). */
export const claseWinkler = (g) => (g < 1389 ? 'Región I' : g < 1667 ? 'Región II' : g < 1945 ? 'Región III' : g < 2222 ? 'Región IV' : 'Región V');

/**
 * How alike two climates are, 0..100: standardized distance over the season's warmth, the ripening months' warmth,
 * their day-night swing, their rain and the season's sunlight. `escala` holds each feature's spread across all regions.
 */
export const rasgos = (x) => [x.gst, x.madurez.t, x.madurez.rango, Math.sqrt(x.madurez.lluvia), x.sol];
export function escalas(lista) { return rasgos(lista[0]).map((_, k) => { const v = lista.map((x) => rasgos(x)[k]), m = media(v); return Math.sqrt(media(v.map((y) => (y - m) ** 2))) || 1; }); }
export const distancia = (a, b, esc) => { const ra = rasgos(a), rb = rasgos(b); return Math.sqrt(ra.reduce((s, v, k) => s + ((v - rb[k]) / esc[k]) ** 2, 0)); };
/** 0..100 within the set: 100 would be the same climate, 0 the least alike of all the regions. */
export function parecidos(aqui, lista, esc) { const d = lista.map((x) => distancia(aqui, x, esc)), max = Math.max(...d) || 1; return d.map((v) => Math.round(100 * (1 - v / max))); }
