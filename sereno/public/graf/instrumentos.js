// The instruments: each one a plain SVG drawn in a 220-unit square that scales with its tile. Faces, ticks and
// lettering take their colours from the theme (app.css, .ins-*); what they point at takes the measure's own colour.
import { tiene, n0, n1, grados, colorTemp, paradasTemp, colorUv, esc, enF, verT } from '../lib/fmt.js';
import { discoLuna } from './cielo.js';

const C = 110, R = Math.PI / 180;
const r1 = (n) => Math.round(n * 10) / 10;
/** A point at radius r and bearing g (0 = up, clockwise). */
const p = (r, g, cx = C, cy = C) => [r1(cx + r * Math.sin(g * R)), r1(cy - r * Math.cos(g * R))];
const linea = (r0, r1_, g, cls, extra = '') => { const a = p(r0, g), b = p(r1_, g); return `<line class="${cls}" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"${extra}/>`; };
const arco = (r, g0, g1) => { const a = p(r, g0), b = p(r, g1); return `M${a[0]} ${a[1]}A${r} ${r} 0 ${Math.abs(g1 - g0) > 180 ? 1 : 0} ${g1 > g0 ? 1 : 0} ${b[0]} ${b[1]}`; };
const cuna = (r0, r1_, g0, g1) => { const a = p(r0, g0), b = p(r1_, g0), c = p(r1_, g1), d = p(r0, g1); return `M${a[0]} ${a[1]}L${b[0]} ${b[1]}A${r1_} ${r1_} 0 0 1 ${c[0]} ${c[1]}L${d[0]} ${d[1]}A${r0} ${r0} 0 0 0 ${a[0]} ${a[1]}z`; };
const marco = (cuerpo, titulo) => `<svg viewBox="0 0 220 220" role="img" aria-label="${esc(titulo)}">${cuerpo}</svg>`;
const cara = '<circle class="ins-cara" cx="110" cy="110" r="102"/>';
const lectura = (valor, unidad, y = 122, extra = '') => `<text class="ins-valor" x="110" y="${y}" text-anchor="middle">${esc(valor)}</text><text class="ins-unidad" x="110" y="${y + 17}" text-anchor="middle">${esc(unidad)}</text>${extra}`;

/**
 * The wind: a pointer on the rim where it comes from, petals for how the last 24 hours were shared among the 16
 * directions, and streaks that drift downwind as fast as it blows.
 */
export function brujula({ dir, kmh, letras, rosa }) {
  let s = cara;
  for (let g = 0; g < 360; g += 10) s += linea(g % 90 === 0 ? 86 : g % 30 === 0 ? 89 : 93, 97, g, 'ins-marca');
  for (const [t, g] of [['N', 0], ['E', 90], ['S', 180], ['O', 270]]) { const q = p(75, g); s += `<text class="ins-letra${t === 'N' ? ' norte' : ''}" x="${q[0]}" y="${q[1] + 4.5}" text-anchor="middle">${t}</text>`; }
  if (rosa?.sectores) { const tope = Math.max(8, ...rosa.sectores); rosa.sectores.forEach((v, i) => { if (v > 0.4) s += `<path class="ins-petalo" d="${cuna(40, 40 + (v / tope) * 24, i * 22.5 - 8.5, i * 22.5 + 8.5)}"/>`; }); }
  const sopla = tiene(dir) && tiene(kmh) && kmh >= 1;
  if (sopla) {
    const dur = Math.max(1.1, Math.min(14, 26 / (kmh + 1)));
    s += `<g class="ins-flujo" transform="rotate(${Math.round(dir)} 110 110)" style="--dur:${dur.toFixed(1)}s"><clipPath id="ins-b"><path d="M110 8a102 102 0 1 0 0.1 0zM110 72a38 38 0 1 1 -0.1 0z" clip-rule="evenodd"/></clipPath><g clip-path="url(#ins-b)">${[-66, -40, -14, 14, 40, 66].map((dx, i) => `<line x1="${110 + dx}" x2="${110 + dx}" y1="-10" y2="230" style="animation-delay:${(-i * dur * 0.23).toFixed(2)}s"/>`).join('')}</g></g>`;
    const a = p(101, dir - 6), b = p(101, dir + 6), c = p(80, dir);
    s += `<path class="ins-puntero" d="M${a[0]} ${a[1]}L${c[0]} ${c[1]}L${b[0]} ${b[1]}z"/>`;
  }
  s += `<circle class="ins-centro" cx="110" cy="110" r="37"/>`;
  s += tiene(kmh) ? lectura(kmh < 1 ? '0' : n0(kmh), 'km/h', 126) + (sopla && letras ? `<text class="ins-letra" x="110" y="88" text-anchor="middle">${esc(letras)}</text>` : '') : '<text class="ins-unidad" x="110" y="114" text-anchor="middle">sin dato</text>';
  return marco(s, 'Viento');
}

const escalaArco = (v, min, max) => -125 + ((Math.max(min, Math.min(max, v)) - min) / (max - min)) * 250;

/** The barometer: the needle now, a ghost of where it stood three hours ago, and the stretch the last 24 hours covered. */
export function barometro({ hpa, antes, min24, max24 }) {
  const centro = tiene(hpa) ? Math.round(hpa / 5) * 5 : 1015, lo = Math.min(centro - 15, Math.floor(((tiene(min24) ? min24 : centro) - 2) / 5) * 5), hi = Math.max(centro + 15, Math.ceil(((tiene(max24) ? max24 : centro) + 2) / 5) * 5);
  let s = cara + `<path class="ins-pista" d="${arco(92, -125, 125)}"/>`;
  for (let v = lo; v <= hi; v++) { const g = escalaArco(v, lo, hi); s += linea(v % 10 === 0 ? 82 : v % 5 === 0 ? 85 : 88, 92, g, 'ins-marca'); if (v % 10 === 0 && v !== lo && v !== hi) { const q = p(69, g); s += `<text class="ins-num" x="${q[0]}" y="${q[1] + 4}" text-anchor="middle">${v}</text>`; } }
  if (tiene(min24) && tiene(max24) && max24 > min24) s += `<path class="ins-rango c-presion" d="${arco(98, escalaArco(min24, lo, hi), escalaArco(max24, lo, hi))}"/>`;
  if (tiene(antes)) s += linea(18, 78, escalaArco(antes, lo, hi), 'ins-fantasma');
  if (tiene(hpa)) s += linea(-14, 84, escalaArco(hpa, lo, hi), 'ins-aguja c-presion') + '<circle class="ins-eje" cx="110" cy="110" r="5"/>';
  s += lectura(tiene(hpa) ? n1(hpa) : '—', 'hPa', 168);
  return marco(s, 'Presión');
}

/** The hygrometer: 0 to 100 %, with the dry, comfortable, damp and soaked stretches marked on the rim. */
export function higrometro({ humedad }) {
  let s = cara;
  for (const [a, b, cls] of [[0, 30, 'z-seco'], [30, 60, 'z-bien'], [60, 85, 'z-humedo'], [85, 100, 'z-mojado']]) s += `<path class="ins-zona ${cls}" d="${arco(95, escalaArco(a, 0, 100) + 1, escalaArco(b, 0, 100) - 1)}"/>`;
  for (let v = 0; v <= 100; v += 5) { const g = escalaArco(v, 0, 100); s += linea(v % 10 === 0 ? 80 : 84, 89, g, 'ins-marca'); if (v % 20 === 0 && v > 0 && v < 100) { const q = p(67, g); s += `<text class="ins-num" x="${q[0]}" y="${q[1] + 4}" text-anchor="middle">${v}</text>`; } }
  if (tiene(humedad)) s += linea(-14, 82, escalaArco(humedad, 0, 100), 'ins-aguja c-humedad') + '<circle class="ins-eje" cx="110" cy="110" r="5"/>';
  s += lectura(tiene(humedad) ? n0(humedad) : '—', '% de humedad', 168);
  return marco(s, 'Humedad');
}

/** The rain gauge: a glass that fills with today's rain. Its scale grows with the rain, so a drizzle still shows. */
export function pluviometro({ mm, llueve }) {
  const v = tiene(mm) ? mm : 0, tope = [5, 10, 20, 40, 80, 160].find((t) => v <= t * 0.92) || 320, x0 = 34, x1 = 98, y0 = 26, y1 = 190, alto = y1 - y0, nivel = y1 - (Math.min(v, tope) / tope) * alto;
  let s = `<clipPath id="ins-v"><path d="M${x0} ${y0}V${y1 - 14}a14 14 0 0 0 14 14h${x1 - x0 - 28}a14 14 0 0 0 14 -14V${y0}z"/></clipPath>`;
  s += `<g clip-path="url(#ins-v)"><rect class="ins-vidrio" x="${x0}" y="${y0}" width="${x1 - x0}" height="${alto}"/>${v > 0 ? `<path class="ins-agua${llueve ? ' llueve' : ''}" d="M${x0 - 20} ${r1(nivel)}q10 -4 20 0t20 0t20 0t20 0t20 0V${y1}H${x0 - 20}z"/>` : ''}</g>`;
  s += `<path class="ins-borde" d="M${x0} ${y0 - 6}V${y1 - 14}a14 14 0 0 0 14 14h${x1 - x0 - 28}a14 14 0 0 0 14 -14V${y0 - 6}"/>`;
  for (let i = 0; i <= 4; i++) { const yy = y1 - (i / 4) * alto; s += `<line class="ins-marca" x1="${x1 + 5}" x2="${x1 + (i % 2 ? 10 : 14)}" y1="${r1(yy)}" y2="${r1(yy)}"/>`; if (i % 2 === 0) s += `<text class="ins-num" x="${x1 + 18}" y="${r1(yy + 4)}">${(tope * i) / 4}</text>`; }
  s += `<text class="ins-valor" x="163" y="104" text-anchor="middle">${tiene(mm) ? n1(mm) : '—'}</text><text class="ins-unidad" x="163" y="121" text-anchor="middle">mm hoy</text>`;
  return marco(s, 'Lluvia de hoy');
}

/** The sun: the UV index on the World Health Organization's scale around the rim, and inside it how much of a cloudless sky's light is arriving. */
export function solar({ uv, wm2, posible }) {
  let s = cara;
  for (let i = 0; i < 12; i++) s += `<path class="ins-uv${tiene(uv) && Math.round(uv) >= i ? ' on' : ''}" style="stroke:${colorUv(i)}" d="${arco(93, -125 + i * (250 / 12) + 1.4, -125 + (i + 1) * (250 / 12) - 1.4)}"/>`;
  for (const [t, i] of [['0', 0], ['3', 3], ['6', 6], ['8', 8], ['11+', 11]]) { const q = p(77, -125 + (i + 0.5) * (250 / 12)); s += `<text class="ins-num" x="${q[0]}" y="${q[1] + 4}" text-anchor="middle">${t}</text>`; }
  const parte = tiene(wm2) && posible > 20 ? Math.max(0, Math.min(1, wm2 / posible)) : null;
  s += `<path class="ins-pista" d="${arco(58, -125, 125)}"/>` + (parte !== null && parte > 0.01 ? `<path class="ins-rango c-solar" d="${arco(58, -125, -125 + parte * 250)}"/>` : '');
  s += lectura(tiene(uv) ? n0(uv) : '—', 'índice UV', 116) + `<text class="ins-unidad" x="110" y="172" text-anchor="middle">${tiene(wm2) ? `${n0(wm2)} W/m²` : ''}</text>`;
  return marco(s, 'Sol');
}

/**
 * The thermometer: the column is painted by temperature (violet below zero, blue near it, red in the heat). To its
 * right, today's low and high; to its left, the band that is normal for the date and the station's own records.
 */
export function termometro({ temp, min, max, normalMin, normalMax, recMin, recMax }) {
  const lo = Math.min(-5, Math.floor(((tiene(recMin) ? recMin : 0) - 2) / 5) * 5), hi = Math.max(35, Math.ceil(((tiene(recMax) ? recMax : 30) + 2) / 5) * 5), y0 = 22, y1 = 178, x = 110;
  const y = (v) => y1 - ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (y1 - y0);
  let s = `<defs><linearGradient id="ins-t" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${y0}" y2="${y1}">${paradasTemp(lo, hi)}</linearGradient></defs>`;
  if (lo < 0) s += `<rect class="ins-helada" x="${x - 34}" y="${r1(y(0))}" width="68" height="${r1(y1 - y(0) + 4)}" rx="3"/>`;
  // Marks every 5 °C (labelled every 10), or every 10 °F (labelled every 20); positions stay in °C.
  const fF = enF(), paso = fF ? 10 : 5, cada = fF ? 20 : 10, aC = (u) => (fF ? (u - 32) / 1.8 : u);
  for (let u = Math.ceil(verT(lo) / paso) * paso; u <= verT(hi) + 1e-9; u += paso) { const v = aC(u), cero = Math.abs(v) < 1e-6; s += `<line class="ins-marca${cero ? ' helada' : ''}" x1="${x - 22}" x2="${x - (u % cada === 0 ? 34 : 28)}" y1="${r1(y(v))}" y2="${r1(y(v))}"/>`; if (u % cada === 0) s += `<text class="ins-num${v <= 1e-6 ? ' helada' : ''}" x="${x - 38}" y="${r1(y(v) + 4)}" text-anchor="end">${String(u).replace('-', '−')}°</text>`; }
  if (tiene(normalMin) && tiene(normalMax)) s += `<rect class="ins-normal" x="${x - 19}" y="${r1(y(normalMax))}" width="5" height="${r1(Math.max(2, y(normalMin) - y(normalMax)))}" rx="2.5"/>`;
  s += `<rect class="ins-tubo" x="${x - 9}" y="${y0 - 8}" width="18" height="${y1 - y0 + 16}" rx="9"/><circle class="ins-tubo" cx="${x}" cy="${y1 + 18}" r="17"/>`;
  if (tiene(temp)) s += `<rect x="${x - 4.5}" y="${r1(y(temp))}" width="9" height="${r1(y1 - y(temp) + 12)}" rx="4.5" fill="url(#ins-t)"/><circle cx="${x}" cy="${y1 + 18}" r="12" fill="${colorTemp(Math.max(lo, temp))}"/>`;
  if (tiene(recMin)) s += `<line class="ins-record" x1="${x - 14}" x2="${x - 22}" y1="${r1(y(recMin))}" y2="${r1(y(recMin))}"/>`;
  if (tiene(recMax)) s += `<line class="ins-record" x1="${x - 14}" x2="${x - 22}" y1="${r1(y(recMax))}" y2="${r1(y(recMax))}"/>`;
  const marca = (v, texto, dy) => (tiene(v) ? `<path d="M${x + 13} ${r1(y(v))}l7 -4v8z" fill="${colorTemp(v)}"/><text class="ins-nota" x="${x + 24}" y="${r1(y(v) + dy)}">${texto} ${grados(v)}</text>` : '');
  const junto = tiene(min) && tiene(max) && y(min) - y(max) < 16;
  s += marca(max, 'máx', junto ? -2 : 4) + marca(min, 'mín', junto ? 10 : 4);
  return marco(s, 'Temperatura');
}

/** The moon as it looks tonight. */
export function lunaGrande({ fase }) {
  return marco(`<circle class="ins-cara" cx="110" cy="110" r="102"/><circle cx="110" cy="110" r="74" class="ins-halo"/>${discoLuna(110, 110, 62, fase, 'var(--luna-clara)', 'var(--luna-oscura)')}`, 'Luna');
}

/**
 * The synoptic report: the station drawn the way a weather chart draws one. Wind barbs in knots on a shaft pointing
 * where the wind comes from; temperature top left, dew point bottom left, pressure top right (tens, units and tenths
 * of hPa), its change in three hours below it; the circle filled by how much of the sky is covered.
 */
export function sinoptico({ temp, rocio, hpa, cambio, dir, kmh, nubes }) {
  let s = cara;
  const nudos = tiene(kmh) ? kmh / 1.852 : null;
  if (tiene(nudos) && tiene(dir) && nudos >= 2.5) {
    let resto = Math.round(nudos / 5) * 5, r = 86;
    s += `<g transform="rotate(${Math.round(dir)} 110 110)" class="ins-barba"><line x1="110" x2="110" y1="94" y2="${110 - 86}"/>`;
    const y = () => 110 - r;
    while (resto >= 50) { s += `<path d="M110 ${y()}l16 5l-16 5z" class="lleno"/>`; r -= 12; resto -= 50; }
    while (resto >= 10) { s += `<line x1="110" x2="126" y1="${y()}" y2="${y() - 7}"/>`; r -= 8; resto -= 10; }
    if (resto >= 5) { if (r === 86) r -= 8; s += `<line x1="110" x2="118" y1="${y()}" y2="${y() - 3.5}"/>`; }
    s += '</g>';
  } else if (tiene(nudos)) s += '<circle class="ins-barba" cx="110" cy="110" r="21" fill="none"/>';
  const octas = tiene(nubes) ? Math.round(nubes * 8) : null;
  s += '<circle class="ins-nube" cx="110" cy="110" r="15"/>';
  if (octas === 8) s += '<circle class="ins-nube lleno" cx="110" cy="110" r="15"/>';
  else if (octas > 0) { const g = octas * 45, q = p(15, g); s += `<path class="ins-nube lleno" d="M110 110V95A15 15 0 ${g > 180 ? 1 : 0} 1 ${q[0]} ${q[1]}z"/>`; }
  else if (octas === null) s += '<path class="ins-barba" d="M104 104l12 12M116 104l-12 12"/>';
  const t = (x, y, v, cls = '') => `<text class="ins-parte ${cls}" x="${x}" y="${y}" text-anchor="middle">${esc(v)}</text>`;
  if (tiene(temp)) s += t(68, 92, n0(temp).replace('-', '−'), 'c-temp-t');
  if (tiene(rocio)) s += t(68, 144, n0(rocio).replace('-', '−'), 'c-rocio-t');
  if (tiene(hpa)) s += t(156, 92, String(Math.round(hpa * 10) % 1000).padStart(3, '0'));
  if (tiene(cambio)) s += t(156, 122, `${cambio >= 0 ? '+' : '−'}${String(Math.round(Math.abs(cambio) * 10)).padStart(2, '0')}`, 'chico') + `<path class="ins-barba" d="${cambio > 0.3 ? 'M148 140l8 -8h8' : cambio < -0.3 ? 'M148 132l8 8h8' : 'M148 136h16'}"/>`;
  return marco(s, 'Parte sinóptico');
}
