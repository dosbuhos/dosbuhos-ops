// Charts by the day, the month and the year: temperature ranges painted by temperature, columns from a baseline,
// lines over a shared x, the wind rose and the stripes. Plain SVG strings drawn at the width of their box. Every mark
// that can be read has a hit area with class "toque" (data-t the title, data-s the lines) for the page's readout.
import { tiene, esc, n0, n1, grados, colorTemp, paradasTemp } from '../lib/fmt.js';
import { escala } from './tira.js';

const r1 = (n) => Math.round(n * 10) / 10;
let serial = 0;
const toque = (x, y, w, h, t, s) => `<rect class="toque" x="${r1(x)}" y="${r1(y)}" width="${r1(Math.max(1, w))}" height="${r1(h)}" tabindex="0" role="img" aria-label="${esc(`${t}. ${String(s).replaceAll('\n', '. ').replace(/\|[^.\n]*#[0-9a-f]{6}/g, '').replaceAll('|', ' ')}`)}" data-t="${esc(t)}" data-s="${esc(s)}"/>`;

/**
 * A floating bar per item from its low to its high, painted by temperature, over what is normal and what is the record.
 *   datos: [{ et, lo, hi, nlo, nhi (normal), rlo, rhi (records), plo, phi (what a forecast said), t, s, fuerte, futuro, helada }]
 * The highest high and the lowest low are labelled. Frost (0° and below) is tinted.
 */
export function rangos({ ancho, datos, alto = 210, minimo = null, maximo = null, sinDato = 'Sin dato', cada = 1, etiquetas = true }) {
  const id = `rg${++serial}`, ml = 34, mr = 6, mt = 18, mb = 24, w = Math.max(160, ancho) - ml - mr, h = alto - mt - mb, n = Math.max(1, datos.length);
  const con = datos.filter((d) => tiene(d.lo) && tiene(d.hi)), todos = datos.flatMap((d) => [d.lo, d.hi, d.nlo, d.nhi, d.rlo, d.rhi, d.plo, d.phi]).filter(tiene);
  const lo0 = Math.min(...(todos.length ? todos : [0]), ...(tiene(minimo) ? [minimo] : [])), hi0 = Math.max(...(todos.length ? todos : [30]), ...(tiene(maximo) ? [maximo] : []));
  const e = escala(lo0 - (hi0 - lo0) * (16 / h), hi0 + (hi0 - lo0) * (6 / h), 4), y = (v) => mt + h - ((v - e.min) / (e.max - e.min)) * h, banda = w / n, bw = Math.max(1.6, Math.min(16, banda - Math.max(1, Math.min(4, banda * 0.28))));
  const alta = con.length ? con.reduce((a, b) => (b.hi > a.hi ? b : a)) : null, baja = con.length ? con.reduce((a, b) => (b.lo < a.lo ? b : a)) : null;
  let s = `<svg width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" role="group" aria-label="Mínimas y máximas"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${r1(y(e.max))}" y2="${r1(y(e.min))}">${paradasTemp(e.min, e.max)}</linearGradient></defs>`;
  if (e.min < 0) s += `<rect class="tira-helada" x="${ml}" y="${r1(y(0))}" width="${w}" height="${r1(mt + h - y(0))}"/>`;
  for (const v of e.pasos) s += `<line class="${v === 0 ? 'tira-cero' : 'tira-rej'}" x1="${ml}" x2="${ml + w}" y1="${r1(y(v))}" y2="${r1(y(v))}"/><text class="tira-eje${v === 0 ? ' helada' : ''}" x="${ml - 6}" y="${r1(y(v) + 3.5)}" text-anchor="end">${n0(v).replace('-', '−')}°</text>`;
  // Records, then the normal band, as stepped areas behind the bars.
  const escalon = (ka, kb, cls) => { let d = '', abierto = false; const arriba = [], abajo = []; datos.forEach((x, i) => { if (tiene(x[ka]) && tiene(x[kb])) { arriba.push([ml + banda * i, y(x[kb])], [ml + banda * (i + 1), y(x[kb])]); abajo.push([ml + banda * i, y(x[ka])], [ml + banda * (i + 1), y(x[ka])]); abierto = true; } else if (abierto) { d += cerrar(arriba, abajo); arriba.length = 0; abajo.length = 0; abierto = false; } }); if (abierto) d += cerrar(arriba, abajo); return d ? `<path class="${cls}" d="${d}"/>` : ''; };
  const cerrar = (arriba, abajo) => `M${arriba.map((p) => `${r1(p[0])} ${r1(p[1])}`).join('L')}L${[...abajo].reverse().map((p) => `${r1(p[0])} ${r1(p[1])}`).join('L')}z`;
  s += escalon('rlo', 'rhi', 'rg-record') + escalon('nlo', 'nhi', 'rg-normal');
  datos.forEach((d, i) => {
    const cx = ml + banda * (i + 0.5), ok = tiene(d.lo) && tiene(d.hi);
    if (d.et && i % cada === 0) s += `<text class="tira-eje${d.fuerte ? ' fuerte' : ''}" x="${r1(cx)}" y="${alto - 7}" text-anchor="middle">${esc(d.et)}</text>`;
    if (d.futuro && !ok) return;
    if (ok) {
      const y1 = y(d.hi), alt = Math.max(Math.min(bw, 3), y(d.lo) - y1);
      s += `<rect class="rg-barra${d.futuro ? ' pron' : ''}" fill="url(#${id})" x="${r1(cx - bw / 2)}" y="${r1(y1)}" width="${r1(bw)}" height="${r1(alt)}" rx="${r1(Math.min(3.5, bw / 2))}"/>`;
      if (tiene(d.lo) && d.lo <= 0 && bw >= 4) s += `<circle class="rg-helada" cx="${r1(cx)}" cy="${r1(y(d.lo) + 5)}" r="1.800"/>`;
    } else if (!d.futuro) s += `<line class="rg-hueco" x1="${r1(cx - Math.min(3, bw / 2))}" x2="${r1(cx + Math.min(3, bw / 2))}" y1="${mt + h + 3}" y2="${mt + h + 3}"/>`;
    for (const [k, arriba] of [['phi', true], ['plo', false]]) if (tiene(d[k])) s += `<path class="rg-pron" d="M${r1(cx - Math.max(3, bw / 2 + 1.5))} ${r1(y(d[k]))}h${r1(Math.max(6, bw + 3))}"/>`;
  });
  if (etiquetas && alta) { const i = datos.indexOf(alta), cx = Math.min(Math.max(ml + banda * (i + 0.5), ml + 14), ml + w - 14); s += `<text class="tira-valor" x="${r1(cx)}" y="${r1(Math.max(y(alta.hi) - 6, 11))}" text-anchor="middle">${grados(alta.hi)}</text>`; }
  if (etiquetas && baja && baja !== alta) { const i = datos.indexOf(baja), cx = Math.min(Math.max(ml + banda * (i + 0.5), ml + 14), ml + w - 14); s += `<text class="tira-valor${baja.lo <= 0 ? ' helada' : ''}" x="${r1(cx)}" y="${r1(Math.min(y(baja.lo) + 14, mt + h + 12))}" text-anchor="middle">${grados(baja.lo)}</text>`; }
  datos.forEach((d, i) => { if (!d.futuro || tiene(d.lo)) s += toque(ml + banda * i, mt - 8, banda, h + 8 + mb, d.t, tiene(d.lo) && tiene(d.hi) ? d.s : sinDato); });
  return `${s}</svg>`;
}

/**
 * Columns from a zero baseline. datos: [{ et, v, n (a normal to mark), color, t, s, fuerte, futuro }]
 * `topeMin` keeps a drizzle from filling the plot.
 */
export function columnas({ ancho, datos, alto = 140, clase = 'c-lluvia', formato = (v) => n1(v), topeMin = 1, sinDato = 'Sin dato', cada = 1, unidad = '', ml = 34, normal = null }) {
  const mr = 6, mt = 18, mb = 24, w = Math.max(160, ancho) - ml - mr, h = alto - mt - mb, n = Math.max(1, datos.length);
  const e = escala(0, Math.max(topeMin, normal ?? 0, ...datos.flatMap((d) => [d.v ?? 0, d.n ?? 0])), 3, true), y = (v) => mt + h - (v / e.max) * h, banda = w / n, bw = Math.max(1.6, Math.min(26, banda - Math.max(1, Math.min(5, banda * 0.26))));
  const mayor = datos.reduce((m, d, i) => ((d.v ?? 0) > (datos[m]?.v ?? 0) ? i : m), 0);
  let s = `<svg width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" role="group" aria-label="Columnas">`;
  for (const v of e.pasos) s += `<line class="${v === 0 ? 'tira-base' : 'tira-rej'}" x1="${ml}" x2="${ml + w}" y1="${r1(y(v))}" y2="${r1(y(v))}"/><text class="tira-eje" x="${ml - 6}" y="${r1(y(v) + 3.5)}" text-anchor="end">${n0(v)}</text>`;
  if (unidad) s += `<text class="tira-eje" x="${ml + 2}" y="${mt - 7}">${esc(unidad)}</text>`;
  datos.forEach((d, i) => {
    const cx = ml + banda * (i + 0.5);
    if (d.et && i % cada === 0) s += `<text class="tira-eje${d.fuerte ? ' fuerte' : ''}" x="${r1(cx)}" y="${alto - 7}" text-anchor="middle">${esc(d.et)}</text>`;
    if (tiene(d.v) && d.v > 0) { const r = Math.min(3.5, bw / 2, mt + h - y(d.v)); s += `<path class="col ${d.futuro ? 'pron' : clase}"${d.color ? ` style="fill:${d.color}"` : ''} d="M${r1(cx - bw / 2)} ${mt + h}V${r1(y(d.v) + r)}a${r1(r)} ${r1(r)} 0 0 1 ${r1(r)} ${r1(-r)}h${r1(bw - 2 * r)}a${r1(r)} ${r1(r)} 0 0 1 ${r1(r)} ${r1(r)}V${mt + h}z"/>`; }
    else if (!tiene(d.v) && !d.futuro) s += `<line class="rg-hueco" x1="${r1(cx - Math.min(3, bw / 2))}" x2="${r1(cx + Math.min(3, bw / 2))}" y1="${mt + h + 3}" y2="${mt + h + 3}"/>`;
    if (tiene(d.n)) s += `<path class="col-normal" d="M${r1(cx - Math.max(4, bw / 2 + 2))} ${r1(y(d.n))}h${r1(Math.max(8, bw + 4))}"/>`;
    if (i === mayor && tiene(d.v) && d.v > 0) s += `<text class="tira-valor" x="${r1(Math.min(Math.max(cx, ml + 16), ml + w - 16))}" y="${r1(Math.max(y(d.v) - 6, 11))}" text-anchor="middle">${esc(formato(d.v))}</text>`;
    if (!d.futuro || tiene(d.v)) s += toque(ml + banda * i, mt - 8, banda, h + 8 + mb, d.t, tiene(d.v) ? d.s : sinDato);
  });
  if (tiene(normal)) s += `<line class="col-normal-l" x1="${ml}" x2="${ml + w}" y1="${r1(y(normal))}" y2="${r1(y(normal))}"/><text class="tira-valor pron" x="${ml + 4}" y="${r1(y(normal) - 4)}">normal ${esc(formato(normal))}</text>`;
  return `${s}</svg>`;
}

/**
 * Lines over a shared x that is just a number (a day of the year, a year…).
 *   series: [{ puntos: [[x, v | null]], clase, fino, fondo (a faint line in a crowd), relleno, nombre }]
 *   marcas: [{ x, et }] for the x axis · fin: label the last value of each series that is not `fondo`
 */
export function lineas({ ancho, alto = 220, series, x0, x1, marcas = [], cero = false, formato = (v) => n0(v), unidad = '', ml = 40, mr = 44 }) {
  const mt = 18, mb = 24, w = Math.max(160, ancho) - ml - mr, h = alto - mt - mb, vals = series.flatMap((s) => s.puntos.map((p) => p[1])).filter(tiene);
  const e = escala(vals.length ? Math.min(...vals) : 0, vals.length ? Math.max(...vals) : 1, 4, cero), x = (v) => ml + ((v - x0) / (x1 - x0)) * w, y = (v) => mt + h - ((v - e.min) / (e.max - e.min)) * h;
  let s = `<svg width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" role="group" aria-label="Líneas">`;
  for (const v of e.pasos) s += `<line class="${v === 0 ? 'tira-base' : 'tira-rej'}" x1="${ml}" x2="${ml + w}" y1="${r1(y(v))}" y2="${r1(y(v))}"/><text class="tira-eje" x="${ml - 6}" y="${r1(y(v) + 3.5)}" text-anchor="end">${esc(formato(v))}</text>`;
  if (unidad) s += `<text class="tira-eje" x="${ml + 2}" y="${mt - 7}">${esc(unidad)}</text>`;
  for (const m of marcas) { s += `<line class="tira-dia" x1="${r1(x(m.x))}" x2="${r1(x(m.x))}" y1="${mt}" y2="${mt + h}"/>`; if (m.et) s += `<text class="tira-eje" x="${r1(x(m.xt ?? m.x))}" y="${alto - 7}" text-anchor="middle">${esc(m.et)}</text>`; }
  const finales = [];
  for (const sr of series) {
    let d = '', abierto = false, ultimo = null;
    for (const [px, v] of sr.puntos) { if (!tiene(v)) { abierto = false; continue; } d += `${abierto ? 'L' : 'M'}${r1(x(px))} ${r1(y(v))}`; abierto = true; ultimo = [px, v]; }
    if (!d) continue;
    if (sr.relleno && ultimo) s += `<path class="tira-area ${sr.clase}" d="${d}L${r1(x(ultimo[0]))} ${r1(y(e.min))}L${r1(x(sr.puntos.find((p) => tiene(p[1]))[0]))} ${r1(y(e.min))}z"/>`;
    s += `<path class="tira-linea ${sr.clase}${sr.fino ? ' fina' : ''}${sr.fondo ? ' fondo' : ''}${sr.rayas ? ' pron' : ''}" d="${d}"/>`;
    if (!sr.fondo && ultimo) finales.push({ x: x(ultimo[0]), y: y(ultimo[1]), v: ultimo[1], clase: sr.clase, et: sr.fin });
  }
  finales.sort((a, b) => a.y - b.y);
  for (let i = 1; i < finales.length; i++) if (finales[i].y - (finales[i - 1].ye ?? finales[i - 1].y) < 13) finales[i].ye = (finales[i - 1].ye ?? finales[i - 1].y) + 13;
  for (const f of finales) s += `<circle class="tira-punto ${f.clase}" cx="${r1(f.x)}" cy="${r1(f.y)}" r="3.200"/><text class="tira-valor" x="${r1(Math.min(f.x + 7, ml + w + 6))}" y="${r1((f.ye ?? f.y) + 4)}">${esc(f.et ?? formato(f.v))}</text>`;
  return { svg: `${s}</svg>`, geo: { x, y, ml, mt, w, h, x0, x1 } };
}

/**
 * The wind rose: 16 directions, each petal as long as the share of hours the wind came from there, built in rings
 * from the lightest wind (inside) to the strongest (outside). `cuenta[dir][clase]` is hours.
 */
export function rosaVientos({ tam = 300, cuenta, clases, calma = 0, horas = 0, colores }) {
  const c = tam / 2, R = c - 26, r0 = 20, total = Math.max(1, horas), porDir = cuenta.map((f) => f.reduce((a, b) => a + b, 0)), tope = Math.max(0.04, ...porDir.map((v) => v / total));
  const topeBonito = [0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.75, 1].find((t) => t >= tope) || 1, rad = (f) => r0 + (f / topeBonito) * (R - r0), p = (r, g) => [r1(c + r * Math.sin((g * Math.PI) / 180)), r1(c - r * Math.cos((g * Math.PI) / 180))];
  let s = `<svg width="${tam}" height="${tam}" viewBox="0 0 ${tam} ${tam}" role="group" aria-label="Rosa de los vientos">`;
  for (const f of [0.25, 0.5, 0.75, 1]) { s += `<circle class="rosa-anillo" cx="${c}" cy="${c}" r="${r1(rad(topeBonito * f))}"/>`; if (f === 0.5 || f === 1) s += `<text class="tira-eje" x="${c + 3}" y="${r1(c - rad(topeBonito * f) + 11)}">${n0(topeBonito * f * 100)} %</text>`; }
  for (let g = 0; g < 360; g += 45) { const a = p(r0, g), b = p(R, g); s += `<line class="rosa-anillo" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`; }
  for (const [t, g] of [['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SO', 225], ['O', 270], ['NO', 315]]) { const q = p(R + 13, g); s += `<text class="ins-letra${t === 'N' ? ' norte' : ''}" x="${q[0]}" y="${q[1] + 4.5}" text-anchor="middle">${t}</text>`; }
  const NOMBRES = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
  cuenta.forEach((f, i) => {
    let acum = 0; const g0 = i * 22.5 - 9, g1 = i * 22.5 + 9;
    f.forEach((n, k) => { if (!n) return; const ra = rad(acum / total), rb = rad((acum + n) / total), a = p(ra, g0), b = p(rb, g0), cc = p(rb, g1), d = p(ra, g1); s += `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}A${r1(rb)} ${r1(rb)} 0 0 1 ${cc[0]} ${cc[1]}L${d[0]} ${d[1]}A${r1(ra)} ${r1(ra)} 0 0 0 ${a[0]} ${a[1]}z" fill="${colores[k]}" class="rosa-petalo"/>`; acum += n; });
    if (porDir[i]) { const a = p(r0, g0 - 2), b = p(R, g0 - 2), cc = p(R, g1 + 2), d = p(r0, g1 + 2), lim = [0, ...clases]; s += `<path class="toque" tabindex="0" role="img" aria-label="${NOMBRES[i]}: ${n1((porDir[i] / total) * 100)} por ciento del tiempo" d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}A${R} ${R} 0 0 1 ${cc[0]} ${cc[1]}L${d[0]} ${d[1]}z" data-t="Del ${NOMBRES[i]}" data-s="${esc([`${n1((porDir[i] / total) * 100)} %|del tiempo`, ...f.map((n, k) => (n ? `${n0(n)} h|${k < clases.length ? `de ${lim[k] || 1} a ${clases[k]} km/h` : `de ${clases.at(-1)} km/h o más`}|${colores[k]}` : null)).filter(Boolean)].join('\n'))}"/>`; }
  });
  s += `<circle class="ins-centro" cx="${c}" cy="${c}" r="${r0 - 1}"/><text class="tira-valor" x="${c}" y="${c + 1}" text-anchor="middle">${n0((calma / total) * 100)} %</text><text class="tira-eje" x="${c}" y="${c + 12}" text-anchor="middle">calma</text>`;
  return `${s}</svg>`;
}

/** Stripes: one bar per item coloured by its value (a year's temperature against the long mean, say). */
export function franjas({ ancho, alto = 120, datos, color, cada = 5 }) {
  const mb = 22, n = Math.max(1, datos.length), bw = ancho / n;
  let s = `<svg width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" role="group" aria-label="Franjas">`;
  datos.forEach((d, i) => {
    s += `<rect x="${r1(i * bw)}" y="0" width="${r1(bw + 0.6)}" height="${alto - mb}" fill="${tiene(d.v) ? color(d.v) : 'var(--raya)'}"/>`;
    if (d.et && (i % cada === 0 || i === n - 1) && !(i % cada !== 0 && n - 1 - Math.floor((n - 1) / cada) * cada < 2)) s += `<text class="tira-eje" x="${r1((i + 0.5) * bw)}" y="${alto - 6}" text-anchor="middle">${esc(d.et)}</text>`;
    s += toque(i * bw, 0, bw, alto, d.t, d.s);
  });
  return `${s}</svg>`;
}

/**
 * Bars up or down from zero: how far each item sits from normal. Warm above, cool below.
 *   datos: [{ et, v, fuerte, t, s }]
 */
export function desvios({ ancho, datos, alto = 130, formato = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${n1(Math.abs(v))}°`, unidad = '', cada = 1, ml = 34 }) {
  const mr = 6, mt = 16, mb = 22, w = Math.max(160, ancho) - ml - mr, h = alto - mt - mb, n = Math.max(1, datos.length), tope = Math.max(0.5, ...datos.map((d) => Math.abs(d.v ?? 0)));
  const e = escala(-tope, tope, 2), y = (v) => mt + h - ((v - e.min) / (e.max - e.min)) * h, banda = w / n, bw = Math.max(1.6, Math.min(22, banda - Math.max(1, Math.min(4, banda * 0.26))));
  let s = `<svg width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" role="group" aria-label="Diferencia con lo normal">`;
  for (const v of e.pasos) s += `<line class="${v === 0 ? 'tira-base' : 'tira-rej'}" x1="${ml}" x2="${ml + w}" y1="${r1(y(v))}" y2="${r1(y(v))}"/><text class="tira-eje" x="${ml - 6}" y="${r1(y(v) + 3.5)}" text-anchor="end">${v === 0 ? '0' : esc(formato(v))}</text>`;
  if (unidad) s += `<text class="tira-eje" x="${ml + 2}" y="${mt - 5}">${esc(unidad)}</text>`;
  datos.forEach((d, i) => {
    const cx = ml + banda * (i + 0.5);
    if (d.et && i % cada === 0) s += `<text class="tira-eje${d.fuerte ? ' fuerte' : ''}" x="${r1(cx)}" y="${alto - 6}" text-anchor="middle">${esc(d.et)}</text>`;
    if (tiene(d.v) && d.v !== 0) { const a = y(Math.max(0, d.v)), b = y(Math.min(0, d.v)); s += `<rect class="desvio ${d.v > 0 ? 'calido' : 'fresco'}${d.fuerte ? ' fuerte' : ''}" x="${r1(cx - bw / 2)}" y="${r1(a)}" width="${r1(bw)}" height="${r1(Math.max(1, b - a))}" rx="${r1(Math.min(2, bw / 2))}"/>`; }
    s += toque(ml + banda * i, mt - 6, banda, h + 6 + mb, d.t, d.s);
  });
  return `${s}</svg>`;
}

export { toque, colorTemp };
