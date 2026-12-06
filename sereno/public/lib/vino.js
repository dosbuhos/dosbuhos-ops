// Viticulture indices from monthly normals, each region measured over its own cycle: the seven months that end with
// its usual harvest (budbreak to harvest), so a southern-hemisphere region or a Mexican one with an August harvest is
// compared fairly with Bordeaux. The ripening period is the last two months; the cool night index is the harvest
// month's mean low (Tonietto & Carbonneau 2004). These follow the indices used to classify wine regions worldwide:
// growing-season and ripening temperature, heat summation (Winkler, Huglin), diurnal range in ripening, night
// temperature at harvest, rain in the season and at harvest, radiation (Jones; Tonietto & Carbonneau; Puga et al.).
const DM = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const FRIO = [-4, -3, -2, -1, 0, 1, 2, 3, 4], CALOR = [26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38];
const media = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const tiene = (v) => v !== null && v !== undefined && Number.isFinite(v);
const huglinK = (lat) => { const a = Math.abs(lat); return a < 40 ? 1 : a < 42 ? 1.02 : a < 44 ? 1.03 : a < 46 ? 1.04 : a < 48 ? 1.05 : 1.06; };

/**
 * Days a year with a low at or below `u` in month m, or a high at or above it. `d` moves the month first (the
 * vineyard's offset from the area): a low of u at the vineyard is a low of u − d in the area's figures.
 */
const cuenta = (tabla, umbrales, m, u, d = 0) => {
  if (!tabla?.[m]) return null;
  const objetivo = u - d; let k = umbrales.findIndex((x) => x >= objetivo - 0.5);
  if (k < 0) k = umbrales.length - 1;
  return tabla[m][Math.min(umbrales.length - 1, Math.max(0, k))];
};

/**
 * r: { lat, tmax[12], tmin[12], rain[12] (mm/day), sun[12] (kWh/m²/day), uv?[12], frio?, calor?, dlluvia? }
 * cosecha 1..12 · dmin/dmax: optional month offsets already applied to tmin/tmax (to read the day counts right).
 */
export function indices(r, cosecha, dmin = null, dmax = null) {
  const h = cosecha - 1, meses = (n) => Array.from({ length: n }, (_, k) => (h - (n - 1) + k + 24) % 12);
  const tm = (m) => (r.tmax[m] + r.tmin[m]) / 2, temporada = meses(7), seis = meses(6), madurez = meses(2), todo = Array.from({ length: 12 }, (_, m) => m);
  const sumaMeses = (lista, f) => { const v = lista.map(f); return v.some((x) => !tiene(x)) ? null : v.reduce((a, b) => a + b, 0); };
  const heladas = (m) => cuenta(r.frio, FRIO, m, 0, dmin?.[m] ?? 0), calor = (u) => (m) => cuenta(r.calor, CALOR, m, u, dmax?.[m] ?? 0);
  const uv = r.uv && madurez.every((m) => tiene(r.uv[m])) ? media(madurez.map((m) => r.uv[m])) : null;
  return {
    gst: media(temporada.map(tm)),
    gdd: temporada.reduce((s, m) => s + Math.max(0, tm(m) - 10) * DM[m], 0),
    huglin: seis.reduce((s, m) => s + ((tm(m) - 10 + r.tmax[m] - 10) / 2) * DM[m], 0) * huglinK(r.lat),
    madurez: {
      t: media(madurez.map(tm)), max: media(madurez.map((m) => r.tmax[m])), rango: media(madurez.map((m) => r.tmax[m] - r.tmin[m])), noches: r.tmin[h],
      lluvia: madurez.reduce((s, m) => s + r.rain[m] * DM[m], 0), dlluvia: sumaMeses(madurez, (m) => r.dlluvia?.[m]), d30: sumaMeses(madurez, calor(30)),
      sol: media(madurez.map((m) => r.sun[m])), uv,
    },
    lluvia: temporada.reduce((s, m) => s + r.rain[m] * DM[m], 0),
    heladas: sumaMeses(temporada, heladas), heladasAnio: sumaMeses(todo, heladas), d35: sumaMeses(temporada, calor(35)),
    sol: media(temporada.map((m) => r.sun[m])),
    calida: Math.max(...temporada.map(tm)), mesCalido: temporada.reduce((a, m) => (tm(m) > tm(a) ? m : a), temporada[0]),
    temporada, madurezMeses: madurez,
  };
}

/** Gregory Jones' classes for the growing-season mean temperature. */
export const claseGst = (t) => (t < 13 ? 'Demasiado frío' : t < 15 ? 'Fresco' : t < 17 ? 'Intermedio' : t < 19 ? 'Cálido' : t < 21 ? 'Caluroso' : t < 24 ? 'Muy caluroso' : 'Extremo');
/** Winkler's regions for degree days (°C·días). */
export const claseWinkler = (g) => (g < 1389 ? 'Región I' : g < 1667 ? 'Región II' : g < 1945 ? 'Región III' : g < 2222 ? 'Región IV' : 'Región V');
/** Tonietto & Carbonneau's classes for the cool night index (harvest-month mean low). */
export const claseNoches = (c) => (c <= 12 ? 'noches muy frescas' : c <= 14 ? 'noches frescas' : c <= 18 ? 'noches templadas' : 'noches cálidas');
/** Huglin's classes. */
export const claseHuglin = (v) => (v < 1500 ? 'muy fresco' : v < 1800 ? 'fresco' : v < 2100 ? 'templado' : v < 2400 ? 'templado cálido' : v < 3000 ? 'cálido' : 'muy cálido');

/**
 * Two ways to compare. 'madurez': only what the grapes live through while they ripen, where acidity, colour and
 * aroma are decided (ripening temperature, the nights of the harvest month, the day-night swing, hot afternoons,
 * rain, light and UV). 'temporada': the whole cycle, ripening included. Each feature is standardized by its spread
 * across all regions and weighted; a feature missing on either side is left out of that pair.
 */
const RASGOS = {
  madurez: [[(x) => x.madurez.t, 2], [(x) => x.madurez.noches, 2], [(x) => x.madurez.rango, 1], [(x) => Math.sqrt(x.madurez.lluvia), 1.2], [(x) => x.madurez.d30, 1], [(x) => x.madurez.sol, 0.6], [(x) => x.madurez.uv, 0.6]],
  temporada: [[(x) => x.gst, 1.5], [(x) => x.huglin, 1], [(x) => x.madurez.t, 1.5], [(x) => x.madurez.noches, 1.5], [(x) => x.madurez.rango, 0.8], [(x) => Math.sqrt(x.lluvia), 0.8], [(x) => Math.sqrt(x.madurez.lluvia), 0.8], [(x) => x.heladas, 0.6], [(x) => x.d35, 0.6], [(x) => x.sol, 0.5]],
};
export function escalas(lista, modo = 'madurez') {
  return RASGOS[modo].map(([f]) => { const v = lista.map(f).filter(tiene); if (v.length < 2) return 1; const m = media(v); return Math.sqrt(media(v.map((y) => (y - m) ** 2))) || 1; });
}
export function distancia(a, b, esc, modo = 'madurez') {
  let s = 0, w = 0;
  RASGOS[modo].forEach(([f, peso], k) => { const x = f(a), y = f(b); if (tiene(x) && tiene(y)) { s += peso * ((x - y) / esc[k]) ** 2; w += peso; } });
  return w ? Math.sqrt(s / w) : Infinity;
}
/** 0..100 within the set: 100 would be the same climate, 0 the least alike of all the regions. */
export function parecidos(aqui, lista, esc, modo = 'madurez') { const d = lista.map((x) => distancia(aqui, x, esc, modo)), max = Math.max(...d.filter(Number.isFinite)) || 1; return d.map((v) => (Number.isFinite(v) ? Math.round(100 * (1 - v / max)) : 0)); }
