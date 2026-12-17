// Shared pieces of the Pulso mock-ups: tokens, the base stylesheet, icons and the small chart builders.
// Everything is static markup (the Design canvas runs no script-built UI); charts are computed here, at build time.

export const C = {
  madera: '#261f1a',        // top bar: the darkest tone of the cellar
  etiqueta: '#444340',      // the band: the Gran Reserva label charcoal
  etiqueta2: '#515049',     // a raised tile on the band (flat, one step lighter)
  etiqueta3: '#5f5d56',     // hairlines on the band
  papel: '#f1ecdf',         // type on the band
  tenue: '#c9c4b7',         // secondary type on the band (5.7:1)
  luna: '#d9900f',          // the crescent: "ahora", nothing else
  pagina: '#f6f4ee',        // page ground
  hoja: '#fdfcf9',          // working surface
  tinta: '#1c1a18',
  tinta2: '#47433c',
  muted: '#655f56',
  raya: '#e4e0d5',
  raya2: '#d2ccbe',
  suave: '#efece3',         // quiet fills (tracks, tags)
  teal: '#008c99', ocre: '#bd8312', ciruela: '#7d5a9c', ladrillo: '#b8583c',   // categorical 1-4, validated in this order
  tealTexto: '#006d78',
  ok: '#2f6b3f', mal: '#a8321f', aviso: '#8a5a00',
  // one hue, light to dark, for magnitudes (heat map)
  r1: '#e3eeee', r2: '#b5d5d8', r3: '#7db6bc', r4: '#3f939c', r5: '#0b6a75',
};
export const TIPO = { restaurante: ['Restaurante', C.teal], visita: ['Visita guiada', C.ciruela], cata: ['Degustación', C.ocre], picnic: ['Picnic', C.ladrillo] };

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const num = (n) => Math.round(n).toLocaleString('es-MX');
export const pesos = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
export const pct = (n, d = 0) => `${n.toFixed(d)}%`;

// Icons: 24px stroke set, the app's own drawings where it has them.
const ic = (d, s = 20, extra = '') => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${d}</svg>`;
export const IC = {
  pulso: (s = 26, color = C.papel) => `<svg viewBox="0 0 64 40" width="${Math.round(s * 1.6)}" height="${s}" fill="none" aria-hidden="true"><path d="M3 22h14l5-9 8 21 8-30 6 18h17" stroke="${color}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  luna: (s = 14, color = C.luna) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true"><path d="M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5a8.6 8.6 0 1 0 10.7 10.7z" fill="${color}"/></svg>`,
  chat: (s) => ic('<path d="M4.500 19.500l1.300-3.800A8 8 0 1 1 8.600 18.400z"/>', s),
  tel: (s) => ic('<path d="M6.500 4h3l1.500 4-2 1.500a11 11 0 0 0 5.500 5.500l1.500-2 4 1.500v3a2 2 0 0 1-2 2A15 15 0 0 1 4.500 6a2 2 0 0 1 2-2z"/>', s),
  correo: (s) => ic('<rect x="3.500" y="5.500" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>', s),
  alerta: (s) => ic('<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500v5.500M12 16.300v.2"/>', s),
  palomita: (s) => ic('<path d="M5 12.500l4.500 4.500L19 7.500"/>', s),
  equis: (s) => ic('<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>', s),
  reloj: (s) => ic('<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>', s),
  punto: (s) => ic('<circle cx="12" cy="12" r="4.500" fill="currentColor" stroke="none"/>', s),
  prohibido: (s) => ic('<circle cx="12" cy="12" r="8.500"/><path d="M6 6l12 12"/>', s),
  mas: (s) => ic('<path d="M12 5v14M5 12h14"/>', s),
  giro: (s) => ic('<path d="M20 11a8 8 0 1 0-2.300 5.700M20 4v7h-7"/>', s),
  abajo: (s) => ic('<path d="M6 9l6 6 6-6"/>', s),
  arriba: (s) => ic('<path d="M6 15l6-6 6 6"/>', s),
  izq: (s) => ic('<path d="M14.500 6l-6 6 6 6"/>', s),
  der: (s) => ic('<path d="M9.500 6l6 6-6 6"/>', s),
  lupa: (s) => ic('<circle cx="11" cy="11" r="7"/><path d="m20 20-4.200-4.200"/>', s),
  externo: (s) => ic('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>', s),
  sol: (s) => ic('<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300l1.800 1.800M16.900 16.900l1.800 1.800M5.300 18.700l1.800-1.800M16.900 7.100l1.800-1.800"/>', s),
  nube: (s) => ic('<path d="M7 18.500a4.500 4.500 0 0 1-.600-8.960 6 6 0 0 1 11.500 1.300A3.900 3.900 0 0 1 17 18.500z"/>', s),
  solnube: (s) => ic('<path d="M8 6.500V5M3.800 8.800l-1-1M12.200 8.800l1-1M2.500 13H1"/><path d="M5.200 12.800A3.500 3.500 0 0 1 11 9.700"/><path d="M10 19.500a3.800 3.800 0 0 1-.500-7.560 5 5 0 0 1 9.600 1.100A3.300 3.300 0 0 1 18.500 19.500z"/>', s),
  campana: (s) => ic('<path d="M5 17a7 7 0 0 1 14 0z"/><path d="M3 17h18M12 10V8.500M10 7h4"/>', s),
  ventas: (s) => ic('<path d="M5 20V11M10 20V5M15 20v-6M20 20V8"/>', s),
  estrella: (s) => ic('<path d="M12 3.800l2.500 5.100 5.600.8-4 3.900.9 5.600-5-2.600-5 2.600.9-5.600-4-3.900 5.600-.8z"/>', s),
  pastel: (s) => ic('<path d="M4 20h16M5 20v-6.500a1.500 1.500 0 0 1 1.500-1.500h11a1.500 1.500 0 0 1 1.500 1.500V20M5 16c1.200 1 2.300 1 3.500 0s2.300-1 3.500 0 2.300 1 3.500 0 2.300-1 3.500 0M12 12V8.500M12 5.500v.2"/>', s),
  alergia: (s) => ic('<path d="M12 3.500l8.500 15h-17z"/><path d="M12 10v4M12 16.800v.2"/>', s),
  corazon: (s) => ic('<path d="M12 19.500s-7-4.300-7-9.300A3.900 3.900 0 0 1 12 8a3.900 3.900 0 0 1 7 2.200c0 5-7 9.300-7 9.300z"/>', s),
  grupo: (s) => ic('<circle cx="9" cy="8.500" r="3"/><circle cx="16.500" cy="9.500" r="2.300"/><path d="M3.500 19a5.500 5.500 0 0 1 11 0M14.500 14.300A4.500 4.500 0 0 1 20.500 18.500"/>', s),
  mundo: (s) => ic('<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c2.500 2.300 3.700 5.200 3.700 8.500s-1.200 6.200-3.700 8.500c-2.500-2.300-3.700-5.200-3.700-8.500s1.200-6.200 3.700-8.500z"/>', s),
  pesos: (s) => ic('<path d="M12 3.5v17M16.5 7.5c-.8-1.300-2.400-2-4.300-2-2.500 0-4.200 1.300-4.200 3.100 0 4.300 8.800 2.300 8.800 6.700 0 1.900-1.800 3.200-4.500 3.200-2.100 0-3.800-.8-4.700-2.200"/>', s),
  boleto: (s) => ic('<path d="M4 8.500A1.500 1.500 0 0 1 5.500 7h13A1.500 1.500 0 0 1 20 8.500v2a1.500 1.500 0 0 0 0 3v2a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 15.500v-2a1.500 1.500 0 0 0 0-3z"/><path d="M14 7v10"/>', s),
  copa: (s) => ic('<path d="M7.500 3.500h9l-.6 5.200a3.900 3.900 0 0 1-7.800 0zM12 13v7M8.500 20.500h7"/>', s),
  botella: (s) => ic('<path d="M10 3h4v4.200c0 1 2 1.800 2 4.300V20a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-8.500c0-2.500 2-3.300 2-4.300zM8 14.500h8"/>', s),
  sube: (s = 10) => `<svg viewBox="0 0 12 12" width="${s}" height="${s}" aria-hidden="true"><path d="M6 2l5 8H1z" fill="currentColor"/></svg>`,
  baja: (s = 10) => `<svg viewBox="0 0 12 12" width="${s}" height="${s}" aria-hidden="true"><path d="M6 10L1 2h10z" fill="currentColor"/></svg>`,
};

// ---------- Charts ----------
const r1 = (n) => Math.round(n * 10) / 10;

/** A column with a rounded data end and a square foot. */
const columna = (x, y, w, h, fill, extra = '') => { if (h <= 0) return ''; const r = Math.min(3, w / 2, h);
  return `<path d="M${r1(x)} ${r1(y + h)}V${r1(y + r)}a${r} ${r} 0 0 1 ${r}-${r}h${r1(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}V${r1(y + h)}z" fill="${fill}"${extra}/>`; };

/**
 * The day's pulse: people arriving per half hour, 10:00 to 19:00. Solid = arrived with a reservation, soft = seated
 * without one, outlined = booked and not here yet (late before "ahora", expected after it). A hairline step shows a
 * normal day of that weekday. One amber crescent marks now.
 */
export function pulso({ w, h, bins, ahoraMin, oscuro = true, etiqueta = `ahora ${Math.floor(ahoraMin / 60)}:${String(ahoraMin % 60).padStart(2, '0')}`, compacto = false }) {
  const pi = compacto ? 4 : 8, pd = compacto ? 4 : 8, top = 40, base = h - 22, alto = base - top;
  const n = bins.length, paso = (w - pi - pd) / n, ancho = Math.min(compacto ? 11 : 18, paso - 6);
  const max = (Math.max(...bins.map((b) => Math.max(b.res + b.walk + b.falta, b.tipico))) || 1) * 1.08;
  const y = (v) => base - (v / max) * alto;
  const fg = oscuro ? C.papel : C.tinta, suave = oscuro ? 'rgba(241,236,223,.42)' : 'rgba(28,26,24,.32)', linea = oscuro ? C.etiqueta3 : C.raya2, texto = oscuro ? C.tenue : C.muted;
  const xAhora = pi + ((ahoraMin - 600) / 30) * paso;
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Personas que llegan cada media hora, de 10:00 a 19:00" style="display:block">`;
  s += `<line x1="${pi}" y1="${base + 0.5}" x2="${w - pd}" y2="${base + 0.5}" stroke="${linea}" stroke-width="1"/>`;
  // a normal day of that weekday: a quiet silhouette behind the columns
  let d = `M${pi} ${base}`;
  bins.forEach((b, i) => { const x0 = pi + i * paso, yy = r1(y(b.tipico)); d += `L${r1(x0)} ${yy}H${r1(x0 + paso)}`; });
  s += `<path d="${d}L${r1(pi + n * paso)} ${base}z" fill="${oscuro ? 'rgba(241,236,223,.09)' : 'rgba(28,26,24,.06)'}"/>`;
  bins.forEach((b, i) => {
    const x = pi + i * paso + (paso - ancho) / 2; let yy = base;
    // stacked from the baseline: arrived with reservation, then walk-ins, then booked and not here (outline)
    if (b.res) { const hh = (b.res / max) * alto; yy -= hh; s += columna(x, yy, ancho, hh, fg); }
    if (b.walk) { const hh = (b.walk / max) * alto; yy -= hh + (b.res ? 2 : 0); s += columna(x, yy, ancho, hh, suave); }
    if (b.falta) { const hh = (b.falta / max) * alto; yy -= hh + (b.res || b.walk ? 2 : 0); const r = Math.min(3, ancho / 2, hh);
      s += `<path d="M${r1(x + 0.75)} ${r1(yy + hh)}V${r1(yy + r)}a${r} ${r} 0 0 1 ${r}-${r}h${r1(ancho - 1.5 - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}V${r1(yy + hh)}z" fill="none" stroke="${fg}" stroke-width="1.5"/>`; }
    if (b.rotulo) { const cx = x + ancho / 2, cerca = Math.abs(cx - xAhora) < 15 && cx >= xAhora;
      s += `<text x="${r1(cerca ? xAhora + 5 : cx)}" y="${r1(yy - 6)}" text-anchor="${cerca ? 'start' : 'middle'}" font-size="12" font-weight="650" fill="${fg}">${b.rotulo}</text>`; }
  });
  // hours along the foot
  for (let hr = 10; hr <= 19; hr++) { const x = pi + ((hr - 10) * 2) * paso; if (compacto && hr % 2) continue; s += `<text x="${r1(x)}" y="${h - 5}" font-size="12" fill="${texto}" text-anchor="${hr === 10 ? 'start' : hr === 19 ? 'end' : 'middle'}">${hr}:00</text>`; }
  // now
  const xa = pi + ((ahoraMin - 600) / 30) * paso;
  if (ahoraMin < 600 || ahoraMin > 1140) return s + '</svg>';
  s += `<line x1="${r1(xa)}" y1="20" x2="${r1(xa)}" y2="${base}" stroke="${C.luna}" stroke-width="1.5"/>`;
  s += `<g transform="translate(${r1(xa - 7)} 2)"><path d="M12.300 8.500A5.200 5.200 0 0 1 5.900 2.100a5.200 5.200 0 1 0 6.400 6.400z" fill="${C.luna}"/></g>`;
  s += xa > w - pd - 84 ? `<text x="${r1(xa - 11)}" y="14" text-anchor="end" font-size="12" font-weight="650" fill="${fg}">${etiqueta}</text>` : `<text x="${r1(xa + 11)}" y="14" font-size="12" font-weight="650" fill="${fg}">${etiqueta}</text>`;
  return s + '</svg>';
}

/** A 12-point sparkline: muted line, the last point marked. */
export function chispa(vals, { w = 96, h = 28, color = C.tenue, punto = C.papel } = {}) {
  const hi = Math.max(...vals), lo0 = Math.min(...vals), min = lo0 - (hi - lo0) * 0.35, max = hi, dx = (w - 8) / (vals.length - 1), y = (v) => h - 5 - ((v - min) / (max - min || 1)) * (h - 10);
  const d = vals.map((v, i) => `${i ? 'L' : 'M'}${r1(4 + i * dx)} ${r1(y(v))}`).join('');
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" style="display:block"><path d="${d}" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${r1(4 + (vals.length - 1) * dx)}" cy="${r1(y(vals.at(-1)))}" r="2.800" fill="${punto}"/></svg>`;
}

/** Columns with last year's mark on each: sales by day. */
export function columnas({ w, h, datos, color = C.teal, fmt = (v) => v, suelo = C.raya2, texto = C.muted, tinta = C.tinta, marca = C.tinta2, anchoMax = 24, etiquetas = true }) {
  const pi = 44, pd = 8, top = 22, base = h - 26, alto = base - top;
  const max = nice(Math.max(...datos.flatMap((d) => [d.v, d.ref || 0])));
  const paso = (w - pi - pd) / datos.length, ancho = Math.min(anchoMax, paso - 12), y = (v) => base - (v / max) * alto;
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Venta por día" style="display:block">`;
  for (const t of [0, max / 2, max]) { s += `<line x1="${pi}" y1="${r1(y(t)) + 0.5}" x2="${w - pd}" y2="${r1(y(t)) + 0.5}" stroke="${t ? C.raya : suelo}" stroke-width="1"/><text x="${pi - 8}" y="${r1(y(t) + 4)}" font-size="12" fill="${texto}" text-anchor="end">${t ? fmt(t) : '0'}</text>`; }
  datos.forEach((d, i) => {
    const cx = pi + i * paso + paso / 2, x = cx - ancho / 2, yy = y(d.v);
    s += columna(x, yy, ancho, base - yy, d.color || color);
    if (d.ref) s += `<line x1="${r1(x - 6)}" y1="${r1(y(d.ref))}" x2="${r1(x + ancho + 6)}" y2="${r1(y(d.ref))}" stroke="${marca}" stroke-width="2" stroke-linecap="round"/>`;
    if (etiquetas && d.rotulo) s += `<text x="${r1(cx)}" y="${r1(Math.min(yy, d.ref ? y(d.ref) : yy) - 7)}" text-anchor="middle" font-size="12.5" font-weight="650" fill="${tinta}">${d.rotulo}</text>`;
    s += `<text x="${r1(cx)}" y="${h - 7}" text-anchor="middle" font-size="12.5" fill="${texto}">${d.eje}</text>`;
  });
  return s + '</svg>';
}
function nice(v) { const p = 10 ** Math.floor(Math.log10(v)), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : m <= 7.5 ? 7.5 : 10) * p; }

/** Two lines over twelve periods: this year and the same periods a year earlier. `osc` draws it for the charcoal band. */
export function lineas({ w, h, a, b, ejes, fmt = (v) => v, osc = false, rot = ['', ''], aria = 'Venta neta por semana, doce semanas', m = false }) {
  const k = osc ? { l: C.papel, l2: '#8d8a80', grid: C.etiqueta3, base: C.etiqueta3, t: C.tenue, tinta: C.papel, fondo: C.etiqueta, area: 'none' }
    : { l: C.teal, l2: C.raya2, grid: C.raya, base: C.raya2, t: C.muted, tinta: C.tinta, fondo: C.hoja, area: 'rgba(0,140,153,.08)' };
  const pi = m ? 2 : 62, pd = m ? 66 : 118, top = m ? 18 : 14, base = h - 26, alto = base - top;
  const max = nice(Math.max(...a, ...b)), min = Math.floor((Math.min(...a, ...b) * 0.85) / 50000) * 50000, dx = (w - pi - pd) / (a.length - 1), y = (v) => base - ((v - min) / (max - min)) * alto, x = (i) => pi + i * dx;
  const d = (xs) => xs.map((v, i) => `${i ? 'L' : 'M'}${r1(x(i))} ${r1(y(v))}`).join('');
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${aria}" style="display:block">`;
  for (const t of [min, (min + max) / 2, max]) s += `<line x1="${pi}" y1="${r1(y(t)) + 0.5}" x2="${w - pd}" y2="${r1(y(t)) + 0.5}" stroke="${t > min ? k.grid : k.base}" stroke-width="1"/>${m ? (t === (min + max) / 2 ? '' : `<text x="${pi}" y="${r1(y(t) - 5)}" font-size="12" fill="${k.t}">${fmt(t)}</text>`) : `<text x="${pi - 8}" y="${r1(y(t) + 4)}" font-size="12" fill="${k.t}" text-anchor="end">${fmt(t)}</text>`}`;
  s += `<path d="${d(a)}L${r1(x(a.length - 1))} ${base}L${pi} ${base}z" fill="${k.area}"/>`;
  s += `<path d="${d(b)}" fill="none" stroke="${k.l2}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += `<path d="${d(a)}" fill="none" stroke="${k.l}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  const xa = x(a.length - 1), ya = y(a.at(-1)), yb = y(b.at(-1)), sep = Math.abs(ya - yb) < 30 ? (ya < yb ? [-6, 14] : [14, -6]) : [4, 4];
  s += `<circle cx="${r1(xa)}" cy="${r1(yb)}" r="3.500" fill="${k.l2}" stroke="${k.fondo}" stroke-width="2"/><circle cx="${r1(xa)}" cy="${r1(ya)}" r="5" fill="${k.l}" stroke="${k.fondo}" stroke-width="2"/>`;
  s += `<text x="${r1(xa + 11)}" y="${r1(ya + sep[0])}" font-size="12.5" font-weight="650" fill="${k.tinta}">${fmt(a.at(-1))}${rot[0] ? ` ${rot[0]}` : ''}</text>`;
  s += `<text x="${r1(xa + 11)}" y="${r1(yb + sep[1])}" font-size="12" fill="${k.t}">${fmt(b.at(-1))}${rot[1] ? ` ${rot[1]}` : ''}</text>`;
  ejes.forEach(([i, t]) => { s += `<text x="${r1(x(i))}" y="${h - 7}" text-anchor="${i === 0 ? 'start' : i === a.length - 1 ? 'end' : 'middle'}" font-size="12" fill="${k.t}">${t}</text>`; });
  return s + '</svg>';
}

/** Tables by the hour: one row per table, one block per party, a small gap between areas. */
export function mesas({ w, filas, ahoraMin, alto = 17, hueco = 4, pi = 46, cada = 1 }) {
  const pd = 4, top = 18, x = (m) => pi + ((m - 600) / 540) * (w - pi - pd), area = (m) => m.replace(/\d+$/, '');
  let yy = top; const ys = filas.map((f, i) => { if (i && area(f.mesa) !== area(filas[i - 1].mesa)) yy += 9; const v = yy; yy += alto + hueco; return v; });
  const h = yy + 2;
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Mesas por hora, de 10:00 a 19:00" style="display:block">`;
  for (let hr = 10; hr <= 19; hr++) { s += `<line x1="${r1(x(hr * 60)) + 0.5}" y1="${top - 4}" x2="${r1(x(hr * 60)) + 0.5}" y2="${h}" stroke="${C.raya}" stroke-width="1"/>`; if ((hr - 10) % cada === 0 && hr < 19) s += `<text x="${r1(x(hr * 60) + 4)}" y="10" font-size="11.5" fill="${C.muted}">${hr}:00</text>`; }
  filas.forEach((f, i) => {
    const y = ys[i];
    s += `<text x="0" y="${y + alto - 4.500}" font-size="11.5" font-weight="600" fill="${C.tinta2}">${f.mesa}</text>`;
    for (const b of f.bloques) { const x0 = x(b.a), x1 = x(Math.min(b.b, 1140)), ww = Math.max(4, x1 - x0 - 2), cw = String(b.n).length > 1 ? 19 : 14;
      if (b.walk) s += `<rect x="${r1(x0)}" y="${y}" width="${r1(ww)}" height="${alto}" rx="3" fill="${C.suave}" stroke="${C.raya2}" stroke-width="1"/>`;
      else if (b.pend) s += `<rect x="${r1(x0 + 0.75)}" y="${y + 0.75}" width="${r1(ww - 1.5)}" height="${alto - 1.5}" rx="3" fill="${C.hoja}" stroke="${b.color}" stroke-width="1.5"/>`;
      else s += `<rect x="${r1(x0)}" y="${y}" width="${r1(ww)}" height="${alto}" rx="3" fill="${b.color}"/>`;
      if (ww > 26) { if (!b.walk && !b.pend) s += `<rect x="${r1(x0 + 3)}" y="${y + 3}" width="${cw}" height="${alto - 6}" rx="2" fill="${C.hoja}"/>`;
        s += `<text x="${r1(x0 + 3 + cw / 2)}" y="${y + alto / 2 + 3.800}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${C.tinta}">${b.n}</text>`; } }
  });
  const xa = x(ahoraMin); s += `<line x1="${r1(xa)}" y1="${top - 6}" x2="${r1(xa)}" y2="${h}" stroke="${C.luna}" stroke-width="1.5"/>`;
  return s + '</svg>';
}

// ---------- Base stylesheet (literal values: it is inlined into the artboards) ----------
export const CSS = `
body { margin: 0; }
.pg { font-family: Archivo, "Helvetica Neue", Arial, sans-serif; font-size: 15px; line-height: 1.45; color: ${C.tinta}; background: ${C.pagina}; font-variation-settings: "wdth" 100; -webkit-font-smoothing: antialiased; }
* { box-sizing: border-box; }
h1, h2, h3, p { margin: 0; }
button { font: inherit; cursor: pointer; }
a { color: inherit; text-decoration: none; }
table { border-collapse: separate; border-spacing: 0; }
svg { flex: none; }
.bodoni { font-family: "Bodoni Moda", "Bodoni 72", Didot, serif; font-weight: 500; letter-spacing: -0.012em; font-variation-settings: "opsz" 28; }
.bodoni-t { font-variation-settings: "opsz" 16; font-weight: 600; letter-spacing: -0.005em; }
.cif { font-stretch: 82%; font-variation-settings: "wdth" 82; font-weight: 700; letter-spacing: -0.01em; }
.tab { font-variant-numeric: tabular-nums; }
.fila { display: flex; align-items: center; }
`;
