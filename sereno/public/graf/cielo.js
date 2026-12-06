// The sky over the station today, as a diagram: left to right is midnight to midnight. The background at each hour
// is the colour of the sky at that hour (greyer where the station saw cloud), the warm curve is the sun's height,
// the dotted one the moon's, and a hairline marks now.
import { sol, luna, diaSolar, diaLunar } from '../lib/astro.js';
import { mezcla, porTramos, hhmm, tiene } from '../lib/fmt.js';

const CENIT = [[-18, '#050818'], [-12, '#0a0f2c'], [-6, '#172259'], [0, '#284896'], [6, '#2e66c6'], [20, '#2f6fd3'], [90, '#2a62c4']];
const BORDE = [[-18, '#0b1030'], [-12, '#191c4b'], [-6, '#5a3a78'], [-2, '#d6705b'], [0, '#f3a56b'], [4, '#f5cf9b'], [10, '#cfe2f6'], [30, '#bcd9f5'], [90, '#b4d3f2']];
const r1 = (n) => Math.round(n * 10) / 10;

/** The two colours of the sky for a sun `alt` degrees up, greyed by `nubes` (0 clear to 1 overcast). */
export function colorCielo(alt, nubes = 0) {
  const gris = Math.max(0, Math.min(1, nubes)) * (alt > -4 ? 0.85 : 0.35);
  return { cenit: mezcla(porTramos(CENIT, alt), alt > 0 ? '#8591a8' : '#1c2238', gris), borde: mezcla(porTramos(BORDE, alt), alt > 0 ? '#c9ced8' : '#262b45', gris) };
}

/** What the sun and the moon do today, for the lines under the diagram. */
export function datosCielo(ahora, medianoche, lat, lon) {
  const hoy = diaSolar(medianoche, lat, lon), ayer = diaSolar(medianoche - 86_400, lat, lon), l = luna(ahora, lat, lon), s = sol(ahora, lat, lon);
  return { ...hoy, cambio: hoy.duracion - ayer.duracion, sol: s, luna: { ...l, ...diaLunar(medianoche, lat, lon) } };
}

/** A moon disc lit as the phase says (0 new, 0.5 full): the dark side is drawn over a bright disc. */
export function discoLuna(cx, cy, r, fase, claro = '#f4f1e4', oscuro = '#232a4d') {
  const k = Math.cos(fase * 2 * Math.PI), crece = fase < 0.5;                          // k: 1 new … -1 full
  // The terminator is half an ellipse of half-width |k|·r; the shadow lies on the left while the moon waxes.
  const lado = crece ? 0 : 1, sombra = `M${r1(cx)} ${r1(cy - r)}A${r} ${r} 0 0 ${lado} ${r1(cx)} ${r1(cy + r)}A${r1(Math.abs(k) * r)} ${r} 0 0 ${k > 0 ? lado : 1 - lado} ${r1(cx)} ${r1(cy - r)}z`;
  return `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r}" fill="${claro}"/><path d="${sombra}" fill="${oscuro}"/><circle class="luna-borde" cx="${r1(cx)}" cy="${r1(cy)}" r="${r}" fill="none" stroke="rgba(255,255,255,.35)" stroke-width=".8"/>`;
}

const buho = (x, y, s = 1) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${s})"><path d="M-6 0c-1.6-4-1.4-9.5 0-13l2.2 2.3c2.3-1 5.3-1 7.6 0L6-13c1.4 3.500 1.600 9 0 13z" fill="#070a1a"/><circle cx="-2.400" cy="-8" r="1.150" fill="#f4b544"/><circle cx="2.400" cy="-8" r="1.150" fill="#f4b544"/></g>`;

/**
 * The diagram. `nubes(ts)` gives the cloudiness the station saw (or the forecast expects) at a moment, 0..1 or null.
 * Returns the SVG and the x of each moment, so the page can put labels next to it.
 */
export function escenaCielo({ ancho, alto = 250, ahora, medianoche, lat, lon, nubes = () => null, id = 'cielo' }) {
  const W = Math.max(280, Math.floor(ancho)), H = alto, pie = 46, yh = H - pie, cima = 22, fin = medianoche + 86_400;
  const x = (t) => ((t - medianoche) / 86_400) * W;
  const y = (alt) => (alt >= 0 ? yh - (Math.min(alt, 90) / 90) * (yh - cima) : yh + Math.min(1, -alt / 70) * (pie - 20));
  const d = diaSolar(medianoche, lat, lon), sAhora = sol(ahora, lat, lon), lAhora = luna(ahora, lat, lon), xa = x(Math.min(Math.max(ahora, medianoche), fin));

  // The sky hour by hour: two horizontal gradients (overhead and near the horizon), the second fading in downwards.
  let arriba = '', abajo = '';
  for (let k = 0; k <= 72; k++) { const t = medianoche + k * 1200, c = colorCielo(sol(t, lat, lon).alt, nubes(t) ?? 0), o = ((k / 72) * 100).toFixed(2); arriba += `<stop offset="${o}%" stop-color="${c.cenit}"/>`; abajo += `<stop offset="${o}%" stop-color="${c.borde}"/>`; }
  let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="El sol y la luna de hoy, de medianoche a medianoche"><defs>
    <linearGradient id="${id}-a" x1="0" x2="1" y1="0" y2="0">${arriba}</linearGradient><linearGradient id="${id}-b" x1="0" x2="1" y1="0" y2="0">${abajo}</linearGradient>
    <linearGradient id="${id}-v" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset=".45" stop-color="#222"/><stop offset="1" stop-color="#fff"/></linearGradient>
    <mask id="${id}-m"><rect width="${W}" height="${yh}" fill="url(#${id}-v)"/></mask>
    <radialGradient id="${id}-s"><stop offset="0" stop-color="#fff7d6"/><stop offset=".35" stop-color="#ffd76a"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
    <clipPath id="${id}-c"><rect width="${W}" height="${H}" rx="14"/></clipPath></defs><g clip-path="url(#${id}-c)">
    <rect width="${W}" height="${yh}" fill="url(#${id}-a)"/><rect width="${W}" height="${yh}" fill="url(#${id}-b)" mask="url(#${id}-m)"/>`;

  // Stars where the night is deep. The same ones every time.
  let semilla = 7; const azar = () => { semilla = (semilla * 16_807) % 2_147_483_647; return semilla / 2_147_483_647; };
  for (let i = 0; i < 90; i++) { const px = azar() * W, py = 6 + azar() * (yh - 26), a = sol(medianoche + (px / W) * 86_400, lat, lon).alt, brillo = Math.max(0, Math.min(1, (-a - 7) / 9)) * (0.35 + azar() * 0.65) * (1 - (nubes(medianoche + (px / W) * 86_400) ?? 0) * 0.8); if (brillo > 0.05) s += `<circle cx="${r1(px)}" cy="${r1(py)}" r="${azar() < 0.15 ? 1.2 : 0.7}" fill="#fff" opacity="${brillo.toFixed(2)}"/>`; }

  // The ground, and the hours along the horizon.
  s += `<rect y="${yh}" width="${W}" height="${pie}" fill="#070a1a"/><line x1="0" x2="${W}" y1="${yh}" y2="${yh}" stroke="rgba(255,255,255,.5)" stroke-width="1"/>`;
  for (let h = 1; h < 24; h++) { const px = (h / 24) * W, largo = h % 6 === 0 ? 6 : h % 3 === 0 ? 4 : 2; s += `<line x1="${r1(px)}" x2="${r1(px)}" y1="${yh}" y2="${yh + largo}" stroke="rgba(255,255,255,.45)" stroke-width="1"/>`; if (h % 6 === 0) s += `<text class="cielo-h" x="${r1(px)}" y="${H - 8}" text-anchor="middle">${h}:00</text>`; }

  // The sun's path: a solid line above the horizon, dashes below. The moon's: dots.
  const tramo = (f, paso, sobre) => { let dd = '', abierto = false; for (let t = medianoche; t <= fin; t += paso) { const a = f(t); if ((a >= 0) === sobre || Math.abs(a) < 1.2) { dd += `${abierto ? 'L' : 'M'}${r1(x(t))} ${r1(y(a))}`; abierto = true; } else abierto = false; } return dd; };
  const altSol = (t) => sol(t, lat, lon).alt, altLuna = (t) => luna(t, lat, lon).alt;
  s += `<path d="${tramo(altLuna, 900, true)}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.2" stroke-dasharray="1 5" stroke-linecap="round"/>`;
  s += `<path d="${tramo(altSol, 600, false)}" fill="none" stroke="rgba(255,214,120,.38)" stroke-width="1.2" stroke-dasharray="3 4"/><path d="${tramo(altSol, 600, true)}" fill="none" stroke="#ffd98a" stroke-width="1.8" stroke-linecap="round"/>`;

  // Sunrise, the highest point and sunset.
  const marca = (t, texto, ancla) => (t === null ? '' : `<line x1="${r1(x(t))}" x2="${r1(x(t))}" y1="${yh - 5}" y2="${yh + 5}" stroke="#ffd98a" stroke-width="2" stroke-linecap="round"/><text class="cielo-t" x="${r1(Math.min(Math.max(x(t), 24), W - 24))}" y="${yh + 22}" text-anchor="${ancla}">${texto}</text>`);
  s += marca(d.salida, hhmm(d.salida), 'middle') + marca(d.puesta, hhmm(d.puesta), 'middle');
  if (d.altMax > 3 && (Math.abs(xa - x(d.mediodia)) > 64 || sAhora.alt < 0)) s += `<text class="cielo-n" x="${r1(Math.min(Math.max(x(d.mediodia), 40), W - 40))}" y="${r1(Math.max(y(d.altMax) - 9, 12))}" text-anchor="middle">${Math.round(d.altMax)}° a las ${hhmm(d.mediodia)}</text>`;

  // Now: the hairline, the sun where it is, the moon where it is.
  if (ahora >= medianoche && ahora <= fin) {
    s += `<line x1="${r1(xa)}" x2="${r1(xa)}" y1="6" y2="${yh}" stroke="rgba(255,255,255,.55)" stroke-width="1" stroke-dasharray="2 3"/>`;
    if (lAhora.alt > 0) s += discoLuna(xa + (Math.abs(y(lAhora.alt) - y(sAhora.alt)) < 22 ? 22 : 0), y(lAhora.alt), 8, lAhora.fase);
    if (sAhora.alt > -0.8) s += `<circle cx="${r1(xa)}" cy="${r1(y(sAhora.alt))}" r="26" fill="url(#${id}-s)"/><circle cx="${r1(xa)}" cy="${r1(y(sAhora.alt))}" r="8" fill="#fff3c4"/>`;
    else s += `<circle cx="${r1(xa)}" cy="${r1(y(sAhora.alt))}" r="5" fill="#070a1a" stroke="rgba(255,214,120,.7)" stroke-width="1.4"/>`;
  }
  // Two owls keep watch once it is dark.
  if (sAhora.alt < -4) { const bx = xa > W * 0.5 ? W * 0.115 : W * 0.885; s += buho(bx, yh, 1.15) + buho(bx + 15, yh, 0.95); }
  return { svg: `${s}</g></svg>`, x, y, yh, dia: d, sol: sAhora, luna: lAhora };
}

export { tiene };
