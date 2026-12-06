// The timeline: what the station measured and what the forecast expects on one time axis, with "now" in between.
// Stacked tracks share the axis (never two scales in one track): the sky, temperature and dew point, rain, wind,
// pressure. Measured lines are solid, forecast lines dashed, and the forecast's own doubt is a band around it.
import { sol } from '../lib/astro.js';
import { colorCielo } from './cielo.js';
import { tiene, esc, n0, n1, grados, hhmm, diaCorto, loc, DESFASE, paradasTemp, colorTemp, isoDe, medianoche, escalaT, unidadTemp } from '../lib/fmt.js';

const r1 = (n) => Math.round(n * 10) / 10;
/** Clean axis steps that cover lo..hi. */
export function escala(lo, hi, pasosMin = 3, cero = false) {
  if (!tiene(lo) || !tiene(hi) || !Number.isFinite(lo) || !Number.isFinite(hi)) { lo = 0; hi = 1; }
  if (cero) lo = Math.min(0, lo);
  if (!(hi > lo)) hi = lo + 1;
  const bruto = (hi - lo) / pasosMin, pot = 10 ** Math.floor(Math.log10(bruto)), paso = [1, 2, 2.5, 5, 10].map((m) => m * pot).find((p) => p >= bruto * 0.999);
  const min = Math.floor(lo / paso + 1e-9) * paso, max = Math.ceil(hi / paso - 1e-9) * paso, pasos = [];
  for (let v = min; v <= max + paso * 1e-6; v += paso) pasos.push(Math.round(v * 1e6) / 1e6);
  return { min, max, pasos };
}
/** A path through [x, y] pairs; a null y or a jump in time of more than `hueco` seconds breaks the line. */
export function camino(puntos, hueco = 5400) {
  let d = '', previo = null;
  for (const [x, y, t] of puntos) { if (!tiene(y)) { previo = null; continue; } d += `${previo === null || (tiene(t) && t - previo > hueco) ? 'M' : 'L'}${r1(x)} ${r1(y)}`; previo = t ?? 0; }
  return d;
}

// Columns of a measured point (api/serie) and of a forecast hour (api/pronostico).
const O = { ts: 0, temp: 1, tmax: 2, tmin: 3, rocio: 4, humedad: 5, viento: 6, racha: 7, dir: 8, presion: 9, lluvia: 10, solar: 11, uv: 12 };
const P = { ts: 0, horas: 1, temp: 2, p10: 3, p90: 4, tmax: 5, tmin: 6, rocio: 7, humedad: 8, viento: 9, racha: 10, dir: 11, presion: 12, nubes: 13, lluvia: 14, lluvia_max: 15, prob: 16, tormenta: 17, uv: 18, tipo: 19 };
export { O as COL_MEDIDO, P as COL_PRONOSTICO };

/**
 * { ancho, desde, hasta, ahora, medido: [[...]], pronostico: [[...]], lat, lon, normal(iso) → { min, max } | null,
 *   heladas: [{ a_las, min, nivel }], nubes(ts), compacto }
 * Returns { svg, geo } — geo.x(ts) and geo.t(px) turn moments into pixels and back for the readout.
 */
export function tira({ ancho, desde, hasta, ahora, medido = [], pronostico = [], lat, lon, normal = () => null, heladas = [], nubes = () => null, compacto = false }) {
  const W = Math.max(300, Math.floor(ancho)), ml = 34, mr = 10, w = W - ml - mr, x = (t) => ml + ((t - desde) / (hasta - desde)) * w, pxH = (w / (hasta - desde)) * 3600;
  const obs = medido.filter((p) => p[0] >= desde && p[0] <= Math.min(hasta, ahora + 600)), pro = pronostico.filter((p) => p[0] >= ahora - 1800 && p[0] <= hasta), hayPro = pro.length > 0, xa = x(Math.min(Math.max(ahora, desde), hasta));
  const P_TEMP = compacto ? 132 : 156, pistas = [['cielo', 12], ['temp', P_TEMP], ['lluvia', 56], ['viento', 62], ['presion', 46]];
  let yy = 26; const Y = {};
  for (const [k, alto] of pistas) { Y[k] = { y0: yy, y1: yy + alto, h: alto }; yy += alto + 23; }
  const H = yy - 4, pie = Y.presion.y1, cab = (k, texto) => `<text class="tira-cab" x="${ml}" y="${Y[k].y0 - 6}">${esc(texto)}</text>`;
  let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="Lo medido y lo pronosticado en el tiempo"><defs><clipPath id="tira-c"><rect x="${ml}" y="0" width="${w}" height="${H}"/></clipPath>
    <pattern id="tira-p" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line class="tira-trama" x1="0" x2="0" y1="0" y2="5"/></pattern></defs>`;

  // Days: a hairline at each midnight, the day's name over its middle, night shaded faintly through every track.
  const d0 = medianoche(isoDe(desde));
  for (let t = d0; t <= hasta; t += 86_400) {
    if (t > desde) s += `<line class="tira-dia" x1="${r1(x(t))}" x2="${r1(x(t))}" y1="${Y.cielo.y0 - 4}" y2="${pie}"/>`;
    const a = Math.max(t, desde), b = Math.min(t + 86_400, hasta);
    if (b - a > 8 * 3600 || (b - a) * (w / (hasta - desde)) > 44) s += `<text class="tira-fecha${isoDe(t + 60) === isoDe(ahora) ? ' hoy' : ''}" x="${r1(x((a + b) / 2))}" y="13" text-anchor="middle">${isoDe(t + 60) === isoDe(ahora) ? 'hoy' : diaCorto(t + 60)}</text>`;
  }
  let enNoche = null;
  for (let t = desde; t <= hasta + 600; t += 600) { const oscuro = sol(t, lat, lon).alt < -0.8 && t <= hasta; if (oscuro && enNoche === null) enNoche = t; if (!oscuro && enNoche !== null) { s += `<rect class="tira-noche" x="${r1(x(enNoche))}" y="${Y.temp.y0}" width="${r1(x(Math.min(t, hasta)) - x(enNoche))}" height="${pie - Y.temp.y0}"/>`; enNoche = null; } }
  // The forecast side is hatched very lightly, so the two halves never get confused.
  if (hayPro && xa < ml + w - 2) s += `<rect x="${r1(xa)}" y="${Y.temp.y0}" width="${r1(ml + w - xa)}" height="${pie - Y.temp.y0}" fill="url(#tira-p)"/>`;

  // The sky band: day and night, greyed where it was (or should be) cloudy.
  let banda = '';
  const pasoC = Math.max(900, Math.round((hasta - desde) / 160 / 300) * 300);
  for (let t = desde; t < hasta; t += pasoC) { const c = colorCielo(sol(t + pasoC / 2, lat, lon).alt, nubes(t + pasoC / 2) ?? 0); banda += `<rect x="${r1(x(t))}" y="${Y.cielo.y0}" width="${r1(Math.min(x(t + pasoC), ml + w) - x(t) + 0.6)}" height="${Y.cielo.h}" fill="${mezclaCielo(c)}"/>`; }
  s += `<g clip-path="url(#tira-c)"><clipPath id="tira-r"><rect x="${ml}" y="${Y.cielo.y0}" width="${w}" height="${Y.cielo.h}" rx="6"/></clipPath><g clip-path="url(#tira-r)">${banda}</g></g>`;

  // ---- Temperature and dew point ----
  {
    const T = Y.temp, vals = [...obs.flatMap((p) => [p[O.tmax] ?? p[O.temp], p[O.tmin] ?? p[O.temp], p[O.rocio]]), ...pro.flatMap((p) => [p[P.temp], p[P.p10], p[P.p90], p[P.tmax], p[P.tmin]])].filter(tiene);
    const normales = []; for (let t = d0; t <= hasta; t += 86_400) { const n = normal(isoDe(t + 60)); if (n) normales.push([t, n]); }
    const lo0 = vals.length ? Math.min(...vals, ...normales.map(([, n]) => n.min)) : 0, hi0 = vals.length ? Math.max(...vals, ...normales.map(([, n]) => n.max)) : 30;
    const margen = (hi0 - lo0) * (18 / T.h), e = escalaT(escala, lo0 - margen, hi0 + margen * 0.8, 4), y = (v) => T.y1 - ((v - e.min) / (e.max - e.min)) * T.h;
    s += cab('temp', `Temperatura y punto de rocío, ${unidadTemp()}`);
    // Frost: everything at 0° and below is tinted, and the line itself turns violet there.
    if (e.min < 0) s += `<rect class="tira-helada" x="${ml}" y="${r1(y(0))}" width="${w}" height="${r1(T.y1 - y(0))}"/>`;
    for (const v of e.pasos) s += `<line class="${v === 0 ? 'tira-cero' : 'tira-rej'}" x1="${ml}" x2="${ml + w}" y1="${r1(y(v))}" y2="${r1(y(v))}"/><text class="tira-eje${v === 0 ? ' helada' : ''}" x="${ml - 6}" y="${r1(y(v) + 3.5)}" text-anchor="end">${e.etiqueta(v)}</text>`;
    // What is normal for each date: a quiet band from the normal low to the normal high.
    for (const [t, n] of normales) { const a = Math.max(x(t), ml), b = Math.min(x(t + 86_400), ml + w); if (b > a) s += `<rect class="tira-normal" x="${r1(a)}" y="${r1(y(n.max))}" width="${r1(b - a)}" height="${r1(y(n.min) - y(n.max))}"/>`; }
    if (normales.length) { const [, n] = normales.at(-1); s += `<text class="tira-nota" x="${ml + w - 4}" y="${r1(y(n.max) + 11)}" text-anchor="end">normal</text>`; }
    s += `<linearGradient id="tira-t" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${r1(y(e.max))}" y2="${r1(y(e.min))}">${paradasTemp(e.min, e.max)}</linearGradient>`;
    // The forecast's doubt, then the lines.
    const conBanda = pro.filter((p) => tiene(p[P.p10]) && tiene(p[P.p90]));
    if (conBanda.length > 2) s += `<path class="tira-duda" d="${conBanda.map((p, i) => `${i ? 'L' : 'M'}${r1(x(p[0]))} ${r1(y(p[P.p90]))}`).join('')}${[...conBanda].reverse().map((p) => `L${r1(x(p[0]))} ${r1(y(p[P.p10]))}`).join('')}z"/>`;
    s += `<path class="tira-linea c-rocio fina" d="${camino(obs.map((p) => [x(p[0]), tiene(p[O.rocio]) ? y(p[O.rocio]) : null, p[0]]))}"/>`;
    s += `<path class="tira-linea c-rocio fina pron" d="${camino(pro.map((p) => [x(p[0]), tiene(p[P.rocio]) ? y(p[P.rocio]) : null, p[0]]), 30_000)}"/>`;
    s += `<path class="tira-linea" stroke="url(#tira-t)" d="${camino(obs.map((p) => [x(p[0]), tiene(p[O.temp]) ? y(p[O.temp]) : null, p[0]]))}"/>`;
    const union = obs.length && pro.length && tiene(obs.at(-1)[O.temp]) ? [[x(obs.at(-1)[0]), y(obs.at(-1)[O.temp]), pro[0][0]]] : [];
    s += `<path class="tira-linea pron" stroke="url(#tira-t)" d="${camino([...union, ...pro.filter((p) => p[0] > (obs.at(-1)?.[0] ?? 0)).map((p) => [x(p[0]), tiene(p[P.temp]) ? y(p[P.temp]) : null, p[0]])], 30_000)}"/>`;
    // Each day's high and low, measured or expected, labelled once.
    const dias = new Map(), ver = (iso, t, v, tipo, pr) => { if (!tiene(v)) return; if (!dias.has(iso)) dias.set(iso, {}); const d = dias.get(iso); if (!d[tipo] || (tipo === 'max' ? v > d[tipo].v : v < d[tipo].v)) d[tipo] = { t, v, pr }; };
    for (const p of obs) { ver(isoDe(p[0]), p[0], p[O.tmax] ?? p[O.temp], 'max', false); ver(isoDe(p[0]), p[0], p[O.tmin] ?? p[O.temp], 'min', false); }
    for (const p of pro) if (p[0] > ahora) { ver(isoDe(p[0]), p[0], p[P.tmax] ?? p[P.temp], 'max', true); ver(isoDe(p[0]), p[0], p[P.tmin] ?? p[P.temp], 'min', true); }
    let libreMax = -Infinity, libreMin = -Infinity;
    for (const [iso, d] of [...dias].sort()) {
      const ini = medianoche(iso), entero = Math.max(ini, desde) - ini < 5 * 3600 && ini + 86_400 - Math.min(ini + 86_400, hasta) < 7 * 3600;
      for (const [k, arriba] of [['max', true], ['min', false]]) {
        const m = d[k]; if (!m || !entero) continue;
        const cx = Math.min(Math.max(x(m.t), ml + 14), ml + w - 14), libre = arriba ? libreMax : libreMin;
        if (cx - 16 < libre) continue;
        if (arriba) libreMax = cx + 16; else libreMin = cx + 16;
        const fria = !arriba && m.v <= 0;
        s += `<circle cx="${r1(x(m.t))}" cy="${r1(y(m.v))}" r="${fria ? 3.6 : 2.6}" fill="${colorTemp(m.v)}" class="tira-punto"/><text class="tira-valor${m.pr ? ' pron' : ''}${fria ? ' helada' : ''}" x="${r1(cx)}" y="${r1(arriba ? y(m.v) - 7 : y(m.v) + 14)}" text-anchor="middle">${grados(m.v, compacto && pxH < 4 ? 0 : 1)}</text>`;
      }
    }
    // Frost nights ahead, as the corrected forecast calls them.
    for (const h of heladas) if (h.a_las && h.a_las > ahora && h.a_las < hasta) s += `<g class="tira-aviso ${h.nivel}" transform="translate(${r1(x(h.a_las))} ${T.y1 - 9})"><path d="M0 -6V6M-5.200 -3L5.200 3M-5.200 3L5.200 -3"/></g>`;
    Y.temp.y = y; Y.temp.e = e;
  }

  // ---- Rain: millimetres per hour, measured solid, expected outlined ----
  {
    const T = Y.lluvia, caja = pxH >= 4.5 ? 3600 : pxH >= 1.6 ? 3 * 3600 : 6 * 3600, cajas = new Map(), k = (t) => Math.floor((t - DESFASE) / caja) * caja + DESFASE;
    for (const p of obs) if (tiene(p[O.lluvia])) { const c = k(p[0]); cajas.set(c, { ...(cajas.get(c) || {}), m: (cajas.get(c)?.m ?? 0) + p[O.lluvia] }); }
    for (const p of pro) if (tiene(p[P.lluvia]) && p[0] >= ahora - 1800) { const horas = p[P.horas] || 1; for (let i = 0; i < horas; i++) { const c = k(p[0] + i * 3600); if (c < desde - caja || c > hasta) continue; const a = cajas.get(c) || {}; cajas.set(c, { ...a, p: (a.p ?? 0) + p[P.lluvia] / horas, prob: Math.max(a.prob ?? 0, p[P.prob] ?? 0) }); } }
    const porHora = (v) => v / (caja / 3600), tope = Math.max(1, ...[...cajas.values()].map((c) => porHora(Math.max(c.m ?? 0, c.p ?? 0)))), e = escala(0, tope, 2, true), y = (v) => T.y1 - (v / e.max) * T.h, bw = Math.max(1.5, (w / (hasta - desde)) * caja - 1.2);
    s += cab('lluvia', `Lluvia, mm por hora${[...cajas.values()].some((c) => (c.m ?? 0) > 0 || (c.p ?? 0) > 0) ? '' : ' · sin lluvia en estos días'}`);
    for (const v of e.pasos) s += `<line class="${v === 0 ? 'tira-base' : 'tira-rej'}" x1="${ml}" x2="${ml + w}" y1="${r1(y(v))}" y2="${r1(y(v))}"/>${v === e.max || v === 0 ? `<text class="tira-eje" x="${ml - 6}" y="${r1(y(v) + 3.5)}" text-anchor="end">${n0(v)}</text>` : ''}`;
    let g = '';
    for (const [t, c] of cajas) {
      const cx = x(t) + 0.6;
      if ((c.m ?? 0) > 0) g += `<rect class="c-lluvia tira-col" x="${r1(cx)}" y="${r1(y(porHora(c.m)))}" width="${r1(bw)}" height="${r1(T.y1 - y(porHora(c.m)))}" rx="${Math.min(2, bw / 2)}"/>`;
      if ((c.p ?? 0) > 0.02 && t + caja > ahora) g += `<rect class="tira-col pron" x="${r1(cx)}" y="${r1(y(porHora(c.p)))}" width="${r1(bw)}" height="${r1(Math.max(1.5, T.y1 - y(porHora(c.p))))}" rx="${Math.min(2, bw / 2)}"/>`;
    }
    s += `<g clip-path="url(#tira-c)">${g}</g>`;
    Y.lluvia.caja = caja; Y.lluvia.cajas = cajas;
  }

  // ---- Wind: the mean as an area, gusts as a thin line, arrows for where it blows ----
  {
    const T = Y.viento, vals = [...obs.flatMap((p) => [p[O.viento], p[O.racha]]), ...pro.flatMap((p) => [p[P.viento], p[P.racha]])].filter(tiene), e = escala(0, Math.max(20, ...vals), 2, true), y = (v) => T.y1 - (v / e.max) * (T.h - 14) - 14;
    s += cab('viento', 'Viento y rachas, km/h');
    for (const v of e.pasos) s += `<line class="${v === 0 ? 'tira-base' : 'tira-rej'}" x1="${ml}" x2="${ml + w}" y1="${r1(y(v))}" y2="${r1(y(v))}"/>${v === e.max || v === 0 ? `<text class="tira-eje" x="${ml - 6}" y="${r1(y(v) + 3.5)}" text-anchor="end">${n0(v)}</text>` : ''}`;
    const con = obs.filter((p) => tiene(p[O.viento]));
    if (con.length > 1) { let d = '', ini = null, prev = null; const cerrar = (xf) => { d += `L${r1(xf)} ${r1(y(0))}L${r1(ini)} ${r1(y(0))}z`; }; for (const p of con) { if (prev !== null && p[0] - prev[0] > 5400) { cerrar(x(prev[0])); ini = null; } if (ini === null) { ini = x(p[0]); d += `M${r1(ini)} ${r1(y(p[O.viento]))}`; } else d += `L${r1(x(p[0]))} ${r1(y(p[O.viento]))}`; prev = p; } cerrar(x(prev[0])); s += `<path class="tira-area c-viento" d="${d}"/>`; }
    s += `<path class="tira-linea c-racha fina" d="${camino(obs.map((p) => [x(p[0]), tiene(p[O.racha]) ? y(p[O.racha]) : null, p[0]]))}"/>`;
    s += `<path class="tira-linea c-viento pron" d="${camino(pro.map((p) => [x(p[0]), tiene(p[P.viento]) ? y(p[P.viento]) : null, p[0]]), 30_000)}"/><path class="tira-linea c-racha fina pron" d="${camino(pro.map((p) => [x(p[0]), tiene(p[P.racha]) ? y(p[P.racha]) : null, p[0]]), 30_000)}"/>`;
    // Arrows along the bottom: they point the way the wind is going.
    const cada = Math.max(3600, Math.ceil(26 / pxH) * 3600), cercano = (lista, t, col, tol) => { let m = null; for (const p of lista) if (tiene(p[col]) && Math.abs(p[0] - t) <= tol && (!m || Math.abs(p[0] - t) < Math.abs(m[0] - t))) m = p; return m; };
    for (let t = Math.ceil((desde + cada / 2) / cada) * cada; t < hasta - cada / 3; t += cada) {
      const pasado = t <= ahora, p = pasado ? cercano(obs, t, O.dir, cada / 2) : cercano(pro, t, P.dir, Math.max(cada / 2, 3 * 3600)), v = p ? p[pasado ? O.viento : P.viento] : null;
      if (p && tiene(v) && v >= 1) s += `<path class="tira-flecha${pasado ? '' : ' pron'}" transform="translate(${r1(x(t))} ${T.y1 - 5}) rotate(${Math.round(p[pasado ? O.dir : P.dir] + 180)})" d="M0 -5.500L3.200 3.500L0 1.600L-3.200 3.500z"/>`;
    }
  }

  // ---- Pressure ----
  {
    const T = Y.presion, vals = [...obs.map((p) => p[O.presion]), ...pro.map((p) => p[P.presion])].filter(tiene), lo = vals.length ? Math.min(...vals) : 1010, hi = vals.length ? Math.max(...vals) : 1020, e = escala(lo - 0.5, hi + 0.5, 2), y = (v) => T.y1 - ((v - e.min) / (e.max - e.min)) * T.h;
    s += cab('presion', 'Presión, hPa');
    for (const v of e.pasos) s += `<line class="tira-rej" x1="${ml}" x2="${ml + w}" y1="${r1(y(v))}" y2="${r1(y(v))}"/>${v === e.max || v === e.min ? `<text class="tira-eje" x="${ml - 6}" y="${r1(y(v) + 3.5)}" text-anchor="end">${n0(v)}</text>` : ''}`;
    s += `<path class="tira-linea c-presion" d="${camino(obs.map((p) => [x(p[0]), tiene(p[O.presion]) ? y(p[O.presion]) : null, p[0]]))}"/><path class="tira-linea c-presion pron" d="${camino(pro.map((p) => [x(p[0]), tiene(p[P.presion]) ? y(p[P.presion]) : null, p[0]]), 30_000)}"/>`;
  }

  // Hours under the last track, and "now".
  const cadaH = pxH >= 9 ? 6 : pxH >= 4 ? 12 : 24;
  if (cadaH < 24) for (let t = Math.ceil((desde - DESFASE) / (cadaH * 3600)) * cadaH * 3600 + DESFASE; t <= hasta; t += cadaH * 3600) { const h = loc(t).getUTCHours(); if (h !== 0 && Math.abs(x(t) - xa) > 30) s += `<text class="tira-eje" x="${r1(x(t))}" y="${pie + 13}" text-anchor="middle">${h}:00</text>`; }
  if (ahora > desde && ahora < hasta) s += `<line class="tira-ahora" x1="${r1(xa)}" x2="${r1(xa)}" y1="${Y.cielo.y0 - 3}" y2="${pie}"/><text class="tira-ahora-t" x="${r1(Math.min(Math.max(xa, ml + 16), ml + w - 16))}" y="${pie + 13}" text-anchor="middle">ahora</text>`;
  s += `<line class="tira-mira" id="tira-mira" x1="0" x2="0" y1="${Y.cielo.y0}" y2="${pie}" visibility="hidden"/><rect class="zona" id="tira-zona" x="${ml}" y="${Y.cielo.y0}" width="${w}" height="${pie - Y.cielo.y0}" tabindex="0" role="img" aria-label="Valores en el tiempo. Usa las flechas izquierda y derecha."/>`;
  return { svg: `${s}</svg>`, geo: { ml, w, desde, hasta, x, t: (px) => desde + ((px - ml) / w) * (hasta - desde), alto: H } };
}

function mezclaCielo(c) { return c.cenit; }
