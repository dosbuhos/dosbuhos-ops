// Words, numbers, dates and colours the whole page shares. Times are San Miguel de Allende's (UTC-6 all year),
// whatever the phone's own time zone is.
export const DESFASE = 21_600;
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const MES3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const DIA3 = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

export const tiene = (v) => v !== null && v !== undefined && !Number.isNaN(v);
export const dos = (n) => String(n).padStart(2, '0');
/** A local date read with getUTC*. */
export const loc = (ts) => new Date((ts - DESFASE) * 1000);
export const hhmm = (ts) => { const d = loc(ts); return `${d.getUTCHours()}:${dos(d.getUTCMinutes())}`; };
export const isoDe = (ts) => loc(ts).toISOString().slice(0, 10);
export const medianoche = (iso) => Date.parse(`${iso}T00:00:00Z`) / 1000 + DESFASE;
export const sumarDias = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
export const fechaDe = (iso) => { const [a, m, d] = iso.split('-').map(Number); return { a, m, d, sem: new Date(Date.UTC(a, m - 1, d)).getUTCDay() }; };
export const diasDelMes = (a, m) => new Date(Date.UTC(a, m, 0)).getUTCDate();
export const diaCorto = (ts) => { const d = loc(ts); return `${DIA3[d.getUTCDay()]} ${d.getUTCDate()}`; };
export const fechaCorta = (iso) => { const f = fechaDe(iso); return `${f.d} ${MES3[f.m - 1]}`; };
export const fechaMedia = (iso) => { const f = fechaDe(iso); return `${DIA3[f.sem]} ${f.d} ${MES3[f.m - 1]}`; };
export const fechaLarga = (iso) => { const f = fechaDe(iso); return `${DIAS[f.sem]} ${f.d} de ${MESES[f.m - 1]}${f.a ? ` de ${f.a}` : ''}`; };
export const mayus = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export const n0 = (v) => (tiene(v) ? (Math.round(v) + 0).toLocaleString('es-MX') : '—');
export const n1 = (v) => (tiene(v) ? (Math.round(v * 10) / 10 + 0).toLocaleString('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '—');
export const n2 = (v) => (tiene(v) ? (Math.round(v * 100) / 100 + 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—');
// ---- Celsius or Fahrenheit ----
// Everything is stored and worked out in °C; only what is shown changes. The choice is kept on the phone.
let unidad = 'C';
try { if (localStorage.getItem('sereno-unidad') === 'F') unidad = 'F'; } catch { /* private mode */ }
export const enF = () => unidad === 'F';
export const unidadTemp = () => `°${unidad}`;
export function ponerUnidad(u) { unidad = u === 'F' ? 'F' : 'C'; try { if (unidad === 'F') localStorage.setItem('sereno-unidad', 'F'); else localStorage.removeItem('sereno-unidad'); } catch { /* private mode */ } }
/** A temperature in the unit shown. */
export const verT = (c) => (tiene(c) ? (unidad === 'F' ? c * 1.8 + 32 : c) : c);
/** A temperature difference in the unit shown. */
export const verD = (c) => (tiene(c) ? (unidad === 'F' ? c * 1.8 : c) : c);
const deT = (v) => (unidad === 'F' ? (v - 32) / 1.8 : v);
/** Degrees with the minus as a real minus sign. Fahrenheit is shown without decimals. */
export const grados = (v, dec = 1) => { if (!tiene(v)) return '—'; const x = verT(v); return `${(dec && unidad === 'C' ? n1(x) : n0(x)).replace('-', '−')}°`; };
/** A difference in degrees, unsigned. */
export const gradosD = (v, dec = 1) => (tiene(v) ? `${dec && unidad === 'C' ? n1(verD(v)) : n0(verD(v))}°` : '—');
/** A signed difference in degrees, without the degree sign. */
export const signoD = (v, dec = 1) => signo(verD(v), unidad === 'F' ? 0 : dec);
/**
 * Axis ticks for a temperature chart: round numbers in the unit shown, returned as °C positions so the chart's
 * own geometry never changes. `escala` is the chart's tick function; `pasos` are °C values, `etiqueta(v)` their text.
 */
export function escalaT(escala, lo, hi, n = 4) {
  if (unidad === 'C') { const e = escala(lo, hi, n); return { ...e, etiqueta: (v) => `${n0(v).replace('-', '−')}°` }; }
  const e = escala(verT(lo), verT(hi), n), r = (v) => Math.round(deT(v) * 1e6) / 1e6;
  return { min: r(e.min), max: r(e.max), pasos: e.pasos.map(r), etiqueta: (v) => `${n0(verT(v)).replace('-', '−')}°` };
}
export const signo = (v, dec = 1) => (tiene(v) ? `${v > 0 ? '+' : v < 0 ? '−' : ''}${(dec ? n1(Math.abs(v)) : n0(Math.abs(v)))}` : '—');
export const plural = (n, uno, varios) => `${n.toLocaleString('es-MX')} ${n === 1 ? uno : varios}`;
export const horasMin = (h) => { if (!tiene(h)) return '—'; const m = Math.round(h * 60); return `${Math.floor(m / 60)} h ${dos(m % 60)}`; };
export const hace = (s) => (s < 90 ? 'hace un minuto' : s < 3600 ? `hace ${Math.round(s / 60)} min` : s < 86_400 ? `hace ${plural(Math.round(s / 3600), 'hora', 'horas')}` : `hace ${plural(Math.round(s / 86_400), 'día', 'días')}`);

/** An element with text and children; text always goes in as text, never as markup. */
export function el(tag, attrs = {}, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) { if (v === null || v === undefined || v === false) continue; if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v === true ? '' : v); }
  for (const h of hijos.flat(3)) if (h !== null && h !== undefined && h !== false) e.append(h);
  return e;
}
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---- Colour that means something ----
const mezcla = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
const porTramos = (paradas, v) => { if (v <= paradas[0][0]) return paradas[0][1]; for (let i = 1; i < paradas.length; i++) if (v <= paradas[i][0]) return mezcla(paradas[i - 1][1], paradas[i][1], (v - paradas[i - 1][0]) / (paradas[i][0] - paradas[i - 1][0])); return paradas.at(-1)[1]; };
export { mezcla, porTramos };

// Temperature: blue as it nears freezing, a quiet grey around 15°, orange to red in the heat. Frost has its own
// colour, violet, with a break at 0° so that below zero can never be mistaken for merely cold.
const T_NOCHE = [[0, '#3f83f8'], [5, '#62a8fb'], [10, '#9cc8fb'], [15, '#c9d0e2'], [20, '#fbcf8f'], [25, '#fb9a4b'], [30, '#f2603c'], [37, '#d6293f']];
const T_DIA = [[0, '#1f5fe0'], [5, '#3d86ee'], [10, '#7fb0f0'], [15, '#aab3c6'], [20, '#eeb264'], [25, '#ee8a2e'], [30, '#de5328'], [37, '#bd1e34']];
const H_NOCHE = [[-10, '#d4c2ff'], [0, '#9a7bfa']], H_DIA = [[-10, '#5b2fd0'], [0, '#8757f2']];
export const esNoche = () => document.documentElement.dataset.tema === 'noche';
/** The colour of a temperature in the current theme. */
export function colorTemp(t) { if (!tiene(t)) return 'var(--tenue)'; const n = esNoche(); return t <= 0 ? porTramos(n ? H_NOCHE : H_DIA, t) : porTramos(n ? T_NOCHE : T_DIA, t); }
/** Stops for a vertical gradient that paints a line or a bar by temperature between two values (top = max). */
export function paradasTemp(min, max) {
  const cortes = [-10, -0.01, 0, 5, 10, 15, 20, 25, 30, 37].filter((c) => c > min && c < max), todas = [max, ...cortes.reverse(), min], tramo = max - min || 1;
  return todas.map((v) => `<stop offset="${(((max - v) / tramo) * 100).toFixed(2)}%" stop-color="${colorTemp(v)}"/>`).join('');
}
/** Rain: more is deeper by day and brighter by night. */
export function colorLluvia(mm, tope = 30) { const t = Math.max(0, Math.min(1, Math.sqrt(mm / tope))); return esNoche() ? porTramos([[0, '#22305f'], [0.5, '#3f7ff0'], [1, '#bcd7ff']], t) : porTramos([[0, '#dbe8fb'], [0.5, '#4f8fea'], [1, '#143f9e']], t); }
/** A quantity from little to much in one hue (wind, sun). `tono` is 'viento' or 'sol'. */
export function colorCantidad(t, tono) {
  const x = Math.max(0, Math.min(1, t)), n = esNoche();
  if (tono === 'sol') return n ? porTramos([[0, '#2a2a45'], [0.5, '#b8862b'], [1, '#ffd978']], x) : porTramos([[0, '#f3ead3'], [0.5, '#e3a92c'], [1, '#9a6200']], x);
  return n ? porTramos([[0, '#1d3340'], [0.5, '#2fa37f'], [1, '#a5f0cf']], x) : porTramos([[0, '#dcefe6'], [0.5, '#3aa27d'], [1, '#0d5e44']], x);
}
/** The WHO's colours for the UV index. */
export const colorUv = (v) => (v >= 11 ? '#9b5de5' : v >= 8 ? '#e5383b' : v >= 6 ? '#f48c06' : v >= 3 ? '#e9c400' : '#4caf50');
export const nombreUv = (v) => (v >= 11 ? 'Extremo' : v >= 8 ? 'Muy alto' : v >= 6 ? 'Alto' : v >= 3 ? 'Moderado' : 'Bajo');

/** The same temperature colours as a CSS gradient from left (lo) to right (hi), for a range bar. */
export function gradienteTemp(lo, hi) {
  const cortes = [-10, -0.01, 0, 5, 10, 15, 20, 25, 30, 37].filter((c) => c > lo && c < hi), todas = [lo, ...cortes, hi], tramo = hi - lo || 1;
  return `linear-gradient(90deg, ${todas.map((v) => `${colorTemp(v)} ${(((v - lo) / tramo) * 100).toFixed(1)}%`).join(', ')})`;
}

/** Put children in a box, replacing what was there. Arrays are flattened; null and false are skipped. */
export const poner = (caja, ...hijos) => caja.replaceChildren(...hijos.flat(4).filter((x) => x !== null && x !== undefined && x !== false));
