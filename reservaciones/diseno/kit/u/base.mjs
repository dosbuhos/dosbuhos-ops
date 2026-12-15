// Pulso, final version: theme tokens (light and dark), the base stylesheet, icons, chrome and the pulse chart.
// Colour carries meaning only (UX.md section 5): red = a person must act now, amber = to tidy up, green = done well,
// muted = closed. Kind colours (restaurante, visita guiada, degustación, picnic) are the live app's and never a status.
// Magnitudes are drawn in one warm ink ramp. Static markup only; charts are computed at build time.
import { IC as IC0, esc, num, pesos } from '../src/kit.mjs';
export { esc, num, pesos };

export const TEMA = {
  claro: {
    modo: 'claro', pagina: '#f3f1ea', hoja: '#fcfbf8', hoja2: '#f1eee6', hoja3: '#e7e3d8', raya: '#e3dfd3', raya2: '#cdc7b8',
    tinta: '#1c1a18', tinta2: '#4a463f', tinta3: '#69635a',
    madera: '#261f1a', papel: '#f1ecdf', papel2: '#b9b2a4', madera2: '#3d332c',
    mal: '#a3301e', malF: '#f7e4df', ok: '#2a6a3c', okF: '#e2eddf', aviso: '#855600', avisoF: '#f6ead0',
    tipo: { restaurante: '#00909e', visita: '#6f52cf', cata: '#c0407c', picnic: '#2f6fd0' },
    d: ['#ece7dc', '#d5cdbc', '#908775', '#5a5346', '#2d2823'],          // ink ramp, light to dark
    primario: '#0a6f7c', sobre: '#ffffff', acento: '#0a6f7c', dato: '#00909e', datoF: '#ddeeef', s: ['#7fb8c0', '#49a8b4', '#2e919f', '#157380', '#085660'], borde: 'rgba(28,26,24,.4)', velo: 'rgba(28,26,24,.46)', sombra: '0 -8px 28px rgba(28,26,24,.16)',
  },
  oscuro: {
    modo: 'oscuro', pagina: '#141110', hoja: '#1e1a17', hoja2: '#292420', hoja3: '#352f2a', raya: '#332d28', raya2: '#4f473f',
    tinta: '#f1ecdf', tinta2: '#d3ccbe', tinta3: '#a9a293',
    madera: '#261f1a', papel: '#f1ecdf', papel2: '#b9b2a4', madera2: '#3d332c',
    mal: '#f39a89', malF: '#3d201a', ok: '#8ccb9a', okF: '#1c2f21', aviso: '#e6b768', avisoF: '#35290f',
    tipo: { restaurante: '#199e9e', visita: '#9085e9', cata: '#d55181', picnic: '#5c7fe0' },
    d: ['#2b2622', '#4a433b', '#8a8273', '#b3ab99', '#f1ecdf'],          // ink ramp, more = lighter
    primario: '#56b5ba', sobre: '#0f1c1c', acento: '#6cc7cb', dato: '#199e9e', datoF: '#1c3335', s: ['#1a575b', '#227276', '#339399', '#46b3b8', '#89cccf'], borde: 'rgba(241,236,223,.4)', velo: 'rgba(0,0,0,.6)', sombra: '0 -8px 28px rgba(0,0,0,.5)',
  },
};
export const TIPOS = { restaurante: 'Restaurante', visita: 'Visita guiada', cata: 'Degustación', picnic: 'Picnic' };

// ---------- Icons (24 px stroke set; the first kit's plus what the final screens need) ----------
const ic = (d, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const IC = { ...IC0,
  filtro: (s) => ic('<path d="M4 6.500h16M7 12h10M10 17.500h4"/>', s),
  orden: (s) => ic('<path d="M8 5v14M8 19l-3-3M8 19l3-3M16 19V5M16 5l-3 3M16 5l3 3"/>', s),
  compartir: (s) => ic('<path d="M12 15V4M12 4L8 8M12 4l4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>', s),
  imprimir: (s) => ic('<path d="M7 9V4h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><rect x="7" y="14" width="10" height="6" rx="1"/>', s),
  hoja: (s) => ic('<path d="M7 3.500h7l4 4V19a1.500 1.500 0 0 1-1.500 1.500h-9.500A1.500 1.500 0 0 1 5.500 19V5A1.500 1.500 0 0 1 7 3.500z"/><path d="M14 3.500V8h4M9 12.500h6M9 16h4"/>', s),
  lista: (s) => ic('<path d="M8.500 6.500H20M8.500 12H20M8.500 17.500H20M4.500 6.500h.01M4.500 12h.01M4.500 17.500h.01"/>', s),
  mesas: (s) => ic('<rect x="3.500" y="5" width="11" height="4" rx="1.200"/><rect x="9" y="10.500" width="11.500" height="4" rx="1.200"/><rect x="5.500" y="16" width="8" height="4" rx="1.200"/>', s),
  bebe: (s) => ic('<circle cx="12" cy="12.500" r="6.500"/><path d="M9.800 12.200h.01M14.200 12.200h.01M10 15.300c1.200.9 2.800.9 4 0M12 6c0-1.500 1-2.300 2.200-2.300"/>', s),
  perro: (s) => ic('<path d="M5 9l1.500-4L10 7h4l3.500-2L19 9v5a7 7 0 0 1-14 0z"/><path d="M9.500 12.500h.01M14.500 12.500h.01M12 15.200v1.300"/>', s),
  sombra: (s) => ic('<path d="M3.500 12a8.500 8.500 0 0 1 17 0z"/><path d="M12 12v7a2 2 0 0 0 3.800.800"/>', s),
  rueda: (s) => ic('<circle cx="10" cy="15.500" r="5"/><path d="M10 15.500V7.500h4.500M10 11.500h5.500l2.500 6h2M11 4.800h.01"/>', s),
  chispa: (s) => ic('<path d="M12 4l1.700 4.800L18.500 10.500l-4.800 1.700L12 17l-1.700-4.800L5.500 10.500l4.800-1.700z"/>', s),
  candado: (s) => ic('<rect x="5.500" y="10.500" width="13" height="9.500" rx="2"/><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500"/>', s),
  calendario: (s) => ic('<rect x="4" y="5.500" width="16" height="14.500" rx="2"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/>', s),
  info: (s) => ic('<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 7.800v.2"/>', s),
  silla: (s) => ic('<path d="M7 20v-7.500M17 20v-7.500M7 12.500h10M8 12.500V5.500a1.500 1.500 0 0 1 1.500-1.500h5A1.500 1.500 0 0 1 16 5.500v7M7 16.500h10"/>', s),
  alerta: (s) => ic('<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500v5.500M12 16.300v.2"/>', s),
  descargar: (s) => ic('<path d="M12 4v11M12 15l-4-4M12 15l4-4M5 19.500h14"/>', s),
};

// ---------- Small parts ----------
/** A booking's status as a chip: an icon and the status word, never colour alone. */
const ESTADOS = {
  sinconf: ['c-mal', 'equis', 'Sin confirmar'], tarde: ['c-mal', 'reloj', 'Sin marcar'], confirmada: ['c-ok', 'palomita', 'Confirmada'],
  enmesa: ['c-ok', 'punto', 'En mesa'], llego: ['c-ok', 'palomita', 'Ya llegó'], atendida: ['c-gr', 'palomita', 'Atendida'], cancelada: ['c-gr', 'prohibido', 'Cancelada'],
  nollego: ['c-mal', 'alerta', 'No llegó'], sincerrar: ['c-av', 'reloj', 'Sin cerrar'],
};
export const chip = (c, texto) => { const [cls, i, t] = ESTADOS[c]; return `<span class="chip ${cls}">${IC[i](14)}${texto || t}</span>`; };
export const tipo = (T, k, texto) => `<span class="kd"><span class="kd-s" style="background: ${T.tipo[k]}"></span>${texto || TIPOS[k]}</span>`;
export const delta = (a, b, { neutro = false, s = 10 } = {}) => { const p = Math.round(((a - b) / b) * 100), sube = p >= 0;
  return `<span class="dl${neutro ? '' : sube ? ' dl-s' : ' dl-b'}">${sube ? IC.sube(s) : IC.baja(s)}${Math.abs(p)}%</span>`; };

// ---------- Base stylesheet ----------
export const cssBase = (T) => `
* { box-sizing: border-box; }
h1, h2, h3, p { margin: 0; }
button { font: inherit; cursor: pointer; }
a { color: inherit; text-decoration: none; }
table { border-collapse: separate; border-spacing: 0; }
svg { flex: none; }
.pg { font-family: Archivo, "Helvetica Neue", Arial, sans-serif; font-size: 15px; line-height: 1.45; color: ${T.tinta}; background: ${T.pagina}; font-variation-settings: "wdth" 100; -webkit-font-smoothing: antialiased; }
.dsp { font-family: "Bodoni Moda", "Bodoni 72", Didot, serif; font-weight: 500; font-variation-settings: "opsz" 28; letter-spacing: -0.005em; }
.fig { font-stretch: 84%; font-variation-settings: "wdth" 84; font-weight: 700; font-variant-numeric: tabular-nums; }
.tab { font-variant-numeric: tabular-nums; }
.hoy-p { flex: none; padding: 1px 7px 2px; border-radius: 9px; background: ${T.acento}; color: ${T.sobre}; font-size: 12px; font-weight: 700; }
.desl { overflow-x: auto; }
.tit { font-size: 17px; font-weight: 650; line-height: 1.3; }
.sm { font-size: 13px; line-height: 1.4; }
.mut { color: ${T.tinta3}; }
.sec { color: ${T.tinta2}; }
.neg { font-weight: 650; }
.ink { font-weight: 650; color: ${T.tinta}; }

.bt { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 0 16px; border-radius: 10px; border: 1px solid ${T.raya2}; background: ${T.hoja}; color: ${T.tinta}; font-size: 15px; font-weight: 650; white-space: nowrap; }
.bt-p { background: ${T.primario}; border-color: ${T.primario}; color: ${T.sobre}; }
.bt-x { flex: 1 1 0; min-width: 0; }
.bt-d { min-height: 36px; padding: 0 12px; font-size: 14px; border-radius: 8px; gap: 6px; }
.bt-t { border-color: transparent; background: transparent; padding: 0 6px; font-weight: 600; }
.ib { width: 44px; height: 44px; display: grid; place-items: center; border: 0; background: transparent; color: ${T.tinta}; border-radius: 10px; padding: 0; }
.ib-d { width: 36px; height: 36px; border-radius: 8px; }
.fila-bt { display: flex; gap: 8px; }

.chip { display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 8px 0 6px; border-radius: 6px; font-size: 13px; font-weight: 650; white-space: nowrap; }
.c-mal { color: ${T.mal}; background: ${T.malF}; }
.c-ok { color: ${T.ok}; background: ${T.okF}; }
.c-av { color: ${T.aviso}; background: ${T.avisoF}; }
.c-gr { color: ${T.tinta3}; background: ${T.hoja2}; }
.t-mal { color: ${T.mal}; } .t-ok { color: ${T.ok}; } .t-av { color: ${T.aviso}; }
.kd { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
.kd-s { flex: none; width: 9px; height: 9px; border-radius: 3px; display: block; }
.dl { display: inline-flex; align-items: center; gap: 3px; font-weight: 700; white-space: nowrap; }
.dl-s { color: ${T.ok}; } .dl-b { color: ${T.mal}; }
.gr { display: inline-block; min-width: 26px; padding: 0 7px; border-radius: 7px; background: ${T.tinta}; color: ${T.hoja}; text-align: center; }
.enl { font-weight: 650; color: ${T.acento}; text-decoration: underline; text-decoration-color: ${T.s[0]}; text-underline-offset: 3px; }
.seg { display: inline-flex; padding: 3px; border-radius: 10px; background: ${T.hoja2}; border: 1px solid ${T.raya}; }
.seg-b { display: inline-flex; align-items: center; gap: 6px; min-height: 30px; padding: 0 12px; border: 0; border-radius: 7px; background: transparent; color: ${T.tinta2}; font-size: 14px; font-weight: 600; white-space: nowrap; }
.seg-on { background: ${T.hoja}; color: ${T.tinta}; box-shadow: 0 0 0 1px ${T.raya2}; }
.pest { display: flex; gap: 22px; border-bottom: 1px solid ${T.raya}; }
.pest-a { display: inline-flex; align-items: baseline; gap: 6px; padding: 10px 0 11px; font-size: 15px; font-weight: 600; color: ${T.tinta3}; white-space: nowrap; }
.pest-on { color: ${T.tinta}; box-shadow: inset 0 -3px 0 ${T.acento}; }
.pest-n { font-size: 13px; font-weight: 650; }
.eti { font-size: 13px; font-weight: 650; color: ${T.tinta3}; }
.linea { height: 0; border-top: 1px solid ${T.raya}; }
.ley { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 13px; color: ${T.tinta3}; }
.ley-i { display: inline-flex; align-items: center; gap: 6px; }
.sw { flex: none; width: 10px; height: 10px; border-radius: 3px; display: block; box-shadow: inset 0 0 0 1px ${T.borde}; }

.bar { background: ${T.madera}; color: ${T.papel}; }
.marca { display: inline-flex; align-items: center; gap: 9px; }
.marca-n { font-family: "Bodoni Moda", "Bodoni 72", Didot, serif; font-weight: 500; font-variation-settings: "opsz" 20; font-size: 23px; line-height: 1; color: ${T.papel}; }
.seg-m { display: inline-flex; padding: 3px; border-radius: 10px; border: 1px solid ${T.madera2}; }
.seg-mb { min-height: 44px; padding: 0 11px; border: 0; border-radius: 7px; background: transparent; color: ${T.papel2}; font-size: 14px; font-weight: 600; white-space: nowrap; }
.seg-mon { background: ${T.papel}; color: #1c1a18; }
`;

// ---------- Chrome ----------
const SEC = [['reservas', 'Reservas', 'campana'], ['ventas', 'Ventas', 'ventas'], ['mensajes', 'Mensajes', 'chat'], ['resenas', 'Reseñas', 'estrella']];
export const cssCromo = (T) => `
.d-bar-in { max-width: 1366px; margin: 0 auto; padding: 0 24px; min-height: 56px; display: flex; flex-wrap: wrap; align-items: center; gap: 6px 32px; }
.d-nav { display: flex; flex-wrap: wrap; gap: 2px 26px; flex: 1 1 auto; }
.d-nav-a { display: inline-flex; align-items: center; gap: 7px; min-height: 56px; font-size: 15px; font-weight: 600; color: ${T.papel2}; }
.d-nav-on { color: ${T.papel}; box-shadow: inset 0 -2px 0 ${T.papel}; }
.d-nav-n { font-size: 12px; font-weight: 700; background: ${T.madera2}; color: ${T.papel}; border-radius: 9px; padding: 1px 7px; }
.d-busca { display: flex; align-items: center; gap: 8px; width: 300px; flex: 0 1 auto; min-width: 0; max-width: 100%; height: 36px; padding: 0 12px; border-radius: 9px; background: ${T.madera2}; color: ${T.papel2}; font-size: 14px; }
.d-der { display: flex; flex: 0 0 auto; flex-wrap: wrap; align-items: center; gap: 6px 16px; max-width: 100%; padding: 6px 0; }
.d-sync { display: inline-flex; align-items: center; gap: 7px; font-size: 13px; color: ${T.papel2}; white-space: nowrap; }
.d-punto { width: 7px; height: 7px; border-radius: 50%; background: #7fc48f; display: block; }
.d-yo { width: 32px; height: 32px; border-radius: 50%; background: ${T.madera2}; color: ${T.papel}; display: grid; place-items: center; font-size: 13px; font-weight: 700; }
.d-sub { max-width: 1366px; margin: 0 auto; padding: 0 24px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 24px; border-bottom: 1px solid ${T.raya}; }
.d-sub-a { display: inline-flex; align-items: center; gap: 6px; min-height: 48px; font-size: 15px; font-weight: 600; color: ${T.tinta3}; white-space: nowrap; }
.d-sub-on { color: ${T.tinta}; box-shadow: inset 0 -3px 0 ${T.acento}; }
.d-sub-n { display: flex; flex-wrap: wrap; gap: 0 26px; }
.d-sub-d { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 6px 0; }
.p-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 60px; padding: 0 12px 0 16px; }
.p-nav { display: flex; background: ${T.hoja}; border-top: 1px solid ${T.raya}; padding: 4px 6px 10px; }
.p-nav-a { flex: 1; min-height: 50px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; font-size: 12px; font-weight: 600; color: ${T.tinta3}; position: relative; }
.p-nav-on { color: ${T.acento}; font-weight: 700; }
.p-nav-n { position: absolute; top: 2px; left: 50%; margin-left: 7px; min-width: 18px; height: 18px; padding: 0 4px; border-radius: 9px; background: ${T.mal}; color: ${T.hoja}; font-size: 12px; font-weight: 700; display: grid; place-items: center; }
`;
/** Desktop: the wood bar (sections, search, how fresh the data is) and the row under it (the section's own views, its actions). */
export function barraPc(T, actual, { fresco = 'OpenTable, hace 2 min' } = {}) {
  return `<header class="bar"><div class="d-bar-in">
  <div class="marca">${IC.pulso(20, T.papel)}<span class="marca-n">Pulso</span></div>
  <nav class="d-nav" aria-label="Secciones">${SEC.map(([k, t]) => `<a class="d-nav-a${k === actual ? ' d-nav-on' : ''}" href="#${k}"${k === actual ? ' aria-current="page"' : ''}>${t}${k === 'mensajes' ? '<span class="d-nav-n">3</span>' : ''}</a>`).join('')}</nav>
  <div class="d-der"><div class="d-busca" role="search">${IC.lupa(17)}<span>Buscar huésped, teléfono o mesa</span></div><span class="d-sync"><span class="d-punto"></span>${fresco}</span><span class="d-yo" role="img" aria-label="Eric">E</span></div>
</div></header>`;
}
export const subPc = (vistas, actual, derecha = '') => `<div class="d-sub"><nav class="d-sub-n" aria-label="Vistas">${vistas.map((v) => `<a class="d-sub-a${v === actual ? ' d-sub-on' : ''}" href="#${esc(v)}"${v === actual ? ' aria-current="page"' : ''}>${v}</a>`).join('')}</nav><div class="d-sub-d">${derecha}</div></div>`;
/** Phone: the wood bar carries the mark and the section's scope switch; no second row of chrome. */
export function barraTel(T, opciones, actual, aria) {
  return `<header class="bar p-bar"><div class="marca">${IC.pulso(17, T.papel)}<span class="marca-n" style="font-size: 21px">Pulso</span></div><div class="seg-m" role="group" aria-label="${aria}">${opciones.map((o) => `<button class="seg-mb${o === actual ? ' seg-mon' : ''}" type="button"${o === actual ? ' aria-pressed="true"' : ''}>${o}</button>`).join('')}</div></header>`;
}
export const navTel = (actual) => `<nav class="p-nav" aria-label="Secciones">${SEC.map(([k, t, i]) => `<a class="p-nav-a${k === actual ? ' p-nav-on' : ''}" href="#${k}"${k === actual ? ' aria-current="page"' : ''}>${IC[i](22)}<span>${t}</span>${k === 'mensajes' ? '<span class="p-nav-n">3</span>' : ''}</a>`).join('')}</nav>`;

// ---------- The pulse: people arriving per half hour ----------
const r1 = (n) => Math.round(n * 10) / 10;
const col = (x, y, w, h, fill, extra = '') => { if (h <= 0) return ''; const r = Math.min(2.5, w / 2, h);
  return `<path d="M${r1(x)} ${r1(y + h)}V${r1(y + r)}a${r} ${r} 0 0 1 ${r}-${r}h${r1(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}V${r1(y + h)}z" fill="${fill}"${extra}/>`; };
/**
 * bins: [{a (minute of day), res (arrived with a booking), walk (seated without one), falta (booked, not here yet), tipico}].
 * Dark ink = arrived with a booking, mid ink = without one, outline = booked and still to come, pale step = a normal day.
 */
export function pulso(T, { w, h, bins, ahora, cada = 1, fondo }) {
  const pi = 2, pd = 2, top = 34, base = h - 18, alto = base - top, paso = (w - pi - pd) / bins.length, ancho = Math.min(16, paso - 5);
  const max = Math.max(...bins.map((b) => Math.max(b.res + b.walk + b.falta, b.tipico))) || 1, k = alto / max, xa = pi + ((ahora - bins[0].a) / 30) * paso;
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Personas que llegan cada media hora, de 10:00 a 19:00" style="display: block">`;
  let d = `M${pi} ${base}`; bins.forEach((b, i) => { d += `V${r1(base - b.tipico * k)}H${r1(pi + (i + 1) * paso)}`; }); s += `<path d="${d}V${base}z" fill="${T.d[0]}"/>`;
  bins.forEach((b, i) => { const x = pi + i * paso + (paso - ancho) / 2; let y = base;
    if (b.res) { const hh = b.res * k; y -= hh; s += col(x, y, ancho, hh, T.dato); }
    if (b.walk) { const hh = b.walk * k - (b.res ? 1.5 : 0); y -= b.walk * k; s += col(x, y, ancho, hh, T.d[2]); }
    if (b.falta) { const hh = b.falta * k - (b.res || b.walk ? 1.5 : 0); y -= b.falta * k; s += `<rect x="${r1(x + 0.75)}" y="${r1(y + 0.75)}" width="${r1(ancho - 1.5)}" height="${r1(Math.max(2, hh - 1.5))}" rx="2.500" fill="${T.datoF}" stroke="${T.dato}" stroke-width="1.500"/>`; }
    const tot = b.res + b.walk + b.falta; if (tot >= 10) { const cx = x + ancho / 2, cerca = cx >= xa && cx - xa < 16;
      s += `<text x="${r1(cerca ? xa + 5 : cx)}" y="${r1(y - 5)}" text-anchor="${cerca ? 'start' : 'middle'}" font-size="11.500" font-weight="650" fill="${T.tinta}">${tot}</text>`; } });
  s += `<line x1="${pi}" y1="${base + 0.5}" x2="${w - pd}" y2="${base + 0.5}" stroke="${T.raya2}" stroke-width="1"/>`;
  for (let i = 0; i <= bins.length; i += 2 * cada) { const m = bins[0].a + i * 30; s += `<text x="${r1(pi + i * paso)}" y="${h - 3}" text-anchor="${i === 0 ? 'start' : i === bins.length ? 'end' : 'middle'}" font-size="11.500" fill="${T.tinta3}">${Math.floor(m / 60)}:00</text>`; }
  s += `<line x1="${r1(xa)}" y1="16" x2="${r1(xa)}" y2="${base}" stroke="${T.tinta}" stroke-width="1.500"/><text x="${r1(xa)}" y="11" text-anchor="middle" font-size="11.500" font-weight="700" fill="${T.tinta}">ahora</text>`;
  return s + '</svg>';
}

// The first proposal's beige ground (flat, thin rules) for the hybrid; `banda` is its dark header.
// The hybrid's kinds wear the first proposal's colours on every screen and device (Eric, 15 Dec 2026): teal, plum, ochre, brick.
TEMA.beige = { ...TEMA.claro, pagina: '#f6f4ee', hoja: '#f6f4ee', hoja2: '#efece3', hoja3: '#e6e1d5', raya: '#dcd6c8', raya2: '#c9c2b2', banda: '#444340', bandaT: '#f1ecdf', bandaT2: '#c9c4b7', tipo: { restaurante: '#008c99', visita: '#7d5a9c', cata: '#bd8312', picnic: '#b8583c' } };
const lumi = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const razon = (a, b) => { const [x, y] = [lumi(a), lumi(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** The ink that reads best on a fill: the theme's text colour or its sheet colour. */
export const sobreDe = (T, c) => (razon(T.tinta, c) >= razon(T.hoja, c) ? T.tinta : T.hoja);

const hex2 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** `a` mixed into `b`: t = 1 is all `a`, t = 0 is all `b`. */
export const mezcla = (a, b, t) => { const x = hex2(a), y = hex2(b); return `#${x.map((v, i) => Math.round(v * t + y[i] * (1 - t)).toString(16).padStart(2, '0')).join('')}`; };
