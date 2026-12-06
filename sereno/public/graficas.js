// Charts as plain SVG strings, drawn at the exact width of their container (and redrawn on resize) so text keeps its
// size on a phone. Thin marks, hairline grid; one colour per measure, the same everywhere (temperature is always
// orange, rain always blue). A value is always reachable three ways: the few labels on the marks, the hover readout,
// and the table under the chart. Never two scales on one plot.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r1 = (n) => Math.round(n * 10) / 10;
const tiene = (v) => v !== null && v !== undefined && !Number.isNaN(v);

/** Clean axis steps that cover lo..hi: { min, max, pasos }. `cero` pins the axis to zero. */
export function escala(lo, hi, { cero = false, pasosMin = 4 } = {}) {
  if (!tiene(lo) || !tiene(hi)) { lo = 0; hi = 1; }
  if (cero) lo = Math.min(0, lo);
  if (!(hi > lo)) hi = lo + 1;
  const bruto = (hi - lo) / pasosMin, pot = 10 ** Math.floor(Math.log10(bruto));
  const paso = [1, 2, 2.5, 5, 10].map((m) => m * pot).find((p) => p >= bruto * 0.999);
  const min = Math.floor(lo / paso + 1e-9) * paso, max = Math.ceil(hi / paso - 1e-9) * paso, pasos = [];
  for (let v = min; v <= max + paso * 1e-6; v += paso) pasos.push(Math.round(v * 1e6) / 1e6);
  return { min, max, pasos };
}

const toque = (x, y, w, h, d) => `<rect class="toque" x="${r1(x)}" y="${r1(y)}" width="${r1(Math.max(1, w))}" height="${r1(h)}" tabindex="0" role="img" aria-label="${esc(`${d.t}. ${String(d.s).replaceAll('\n', '. ').replaceAll('|', ' ')}`)}" data-t="${esc(d.t)}" data-s="${esc(d.s)}"/>`;

/**
 * Lines over time, one or two series on the same axis (same unit). A gap in the data is a gap in the line.
 *   series: [{ clase, nombre, puntos: [[ts, v | null]], relleno, max, min }]   marcas: [{ ts, et, fuerte, sinRaya }] for the time axis
 * Returns { svg, geo } — geo lets the page turn a pointer position into a time (the crosshair).
 */
export function lineas({ ancho, alto = 228, series, desde, hasta, marcas = [], cero = false, tope = null, piso = null, formato = (v) => String(v), formatoEje = formato, hueco = 2700 }) {
  const ml = 40, mr = 46, mt = 16, mb = 26, w = Math.max(140, ancho) - ml - mr, h = alto - mt - mb;
  const todos = series.flatMap((s) => s.puntos.filter((p) => tiene(p[1])).map((p) => p[1]));
  const e = escala(Math.min(...(todos.length ? todos : [0]), ...(tiene(piso) ? [piso] : [])), Math.max(...(todos.length ? todos : [1]), ...(tiene(tope) ? [tope] : [])), { cero, pasosMin: 5 });
  const x = (ts) => ml + ((ts - desde) / (hasta - desde)) * w, y = (v) => mt + h - ((v - e.min) / (e.max - e.min)) * h;
  let s = `<svg width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" role="group" aria-label="Gráfica de líneas">`;
  for (const p of e.pasos) s += `<line class="${p === 0 && e.min <= 0 ? 'base' : 'rej'}" x1="${ml}" x2="${ml + w}" y1="${r1(y(p))}" y2="${r1(y(p))}"/><text class="eje" x="${ml - 7}" y="${r1(y(p) + 3.5)}" text-anchor="end">${esc(formatoEje(p))}</text>`;
  if (e.min > 0 || !e.pasos.includes(0)) s += `<line class="base" x1="${ml}" x2="${ml + w}" y1="${mt + h}" y2="${mt + h}"/>`;
  // Time marks: a hairline at each (unless it only carries a label), and its label when it does not run into the
  // one to its right. The newest labels win, since the right edge is where the reader looks first.
  let libre = Infinity;
  for (const m of [...marcas].reverse()) {
    const mx = x(m.ts);
    if (mx < ml - 0.5 || mx > ml + w + 0.5) continue;
    if (!m.sinRaya) s += `<line class="rej" x1="${r1(mx)}" x2="${r1(mx)}" y1="${mt}" y2="${mt + h}"/>`;
    if (!m.et) continue;
    const medio = m.et.length * (m.fuerte ? 3.3 : 3.1) + 2, cx = Math.min(Math.max(mx, ml + medio - 6), ml + w + mr - medio - 2);
    if (cx + medio > libre - 5) continue;
    libre = cx - medio;
    s += `<text class="eje${m.fuerte ? ' fuerte' : ''}" x="${r1(cx)}" y="${alto - 8}" text-anchor="middle">${esc(m.et)}</text>`;
  }
  const finales = [];
  series.forEach((sr, i) => {
    const tramos = []; let actual = [], previo = null;
    for (const [ts, v] of sr.puntos) {
      if (ts < desde || ts > hasta) continue;
      if (!tiene(v) || (previo !== null && ts - previo > hueco)) { if (actual.length) tramos.push(actual); actual = []; }
      if (tiene(v)) { actual.push([x(ts), y(v), ts, v]); previo = ts; }
    }
    if (actual.length) tramos.push(actual);
    for (const t of tramos) {
      const d = t.map((p, k) => `${k ? 'L' : 'M'}${r1(p[0])} ${r1(p[1])}`).join('');
      if (sr.relleno && t.length > 1) s += `<path class="lavado ${sr.clase}" d="${d}L${r1(t[t.length - 1][0])} ${mt + h}L${r1(t[0][0])} ${mt + h}z"/>`;
      s += t.length > 1 ? `<path class="linea ${sr.clase}" d="${d}"/>` : `<circle class="punto ${sr.clase}" cx="${r1(t[0][0])}" cy="${r1(t[0][1])}" r="2"/>`;
    }
    const plano = tramos.flat();
    if (!plano.length) return;
    const fin = plano[plano.length - 1];
    finales.push({ y: fin[1], x: fin[0], v: fin[3], clase: sr.clase });
    // A series may ask for a quiet label on its highest and/or lowest point; everything else is in the readout and the table.
    if ((sr.max || sr.min) && plano.length > 3) {
      const hi = plano.reduce((a, b) => (b[3] > a[3] ? b : a)), lo = plano.reduce((a, b) => (b[3] < a[3] ? b : a));
      for (const [p, arriba] of [...(sr.max ? [[hi, true]] : []), ...(sr.min ? [[lo, false]] : [])]) {
        if (hi[3] === lo[3] || p[0] > ml + w - 34) continue;
        s += `<circle class="extremo ${sr.clase}" cx="${r1(p[0])}" cy="${r1(p[1])}" r="3"/><text class="marca-v" x="${r1(Math.min(Math.max(p[0], ml + 16), ml + w - 16))}" y="${r1(arriba ? Math.max(p[1] - 8, 10) : Math.min(p[1] + 16, mt + h - 3))}" text-anchor="middle">${esc(formato(p[3]))}</text>`;
      }
    }
  });
  // End values in the right margin; when two would overlap they are pushed apart, each still beside its own dot.
  finales.sort((a, b) => a.y - b.y);
  for (let i = 1; i < finales.length; i++) if (finales[i].y - finales[i - 1].y < 14) { const m = (finales[i].y + finales[i - 1].y) / 2; finales[i - 1].ye = m - 7; finales[i].ye = m + 7; }
  for (const f of finales) s += `<circle class="fin ${f.clase}" cx="${r1(f.x)}" cy="${r1(f.y)}" r="4"/><text class="fin-v" x="${r1(Math.min(f.x + 8, ml + w + 8))}" y="${r1((f.ye ?? f.y) + 4)}">${esc(formato(f.v))}</text>`;
  s += `<line class="mira" id="mira" x1="0" x2="0" y1="${mt}" y2="${mt + h}" visibility="hidden"/><g id="mira-puntos"></g>`;
  s += `<rect class="zona" x="${ml}" y="${mt}" width="${w}" height="${h}" tabindex="0" role="img" aria-label="Valores por hora. Usa las flechas izquierda y derecha."/>`;
  return { svg: `${s}</svg>`, geo: { ml, mt, w, h, desde, hasta, min: e.min, max: e.max } };
}

/** A column standing on the baseline: square below, round above. */
const columna = (x, y, w, h, cls) => { const r = Math.min(4, w / 2, h); return h <= 0 ? '' : `<path class="${cls}" d="M${r1(x)} ${r1(y + h)}V${r1(y + r)}a${r1(r)} ${r1(r)} 0 0 1 ${r1(r)} ${r1(-r)}h${r1(w - 2 * r)}a${r1(r)} ${r1(r)} 0 0 1 ${r1(r)} ${r1(r)}V${r1(y + h)}z"/>`; };

/**
 * Columns for one series from a zero baseline (rain by hour or by day).
 *   datos: [{ et (axis label or ''), v (number | null = not known), t, s, fuerte, futuro (a slot not reached yet) }]
 * `topeMin` keeps a drizzle from filling the plot: the axis never tops out below it.
 */
export function columnas({ ancho, datos, alto = 150, clase = 'c-lluvia', formato = (v) => String(v), formatoEje = formato, topeMin = 1, sinDato = 'Sin dato' }) {
  const ml = 40, mr = 8, mt = 18, mb = 26, w = Math.max(140, ancho) - ml - mr, h = alto - mt - mb, n = Math.max(1, datos.length);
  const max = Math.max(topeMin, ...datos.map((d) => d.v ?? 0));
  const e = escala(0, max, { cero: true, pasosMin: 3 }), y = (v) => mt + h - (v / e.max) * h, banda = w / n, bw = Math.max(1.5, Math.min(24, banda - 2));
  const mayor = datos.reduce((m, d, i) => ((d.v ?? 0) > (datos[m]?.v ?? 0) ? i : m), 0);
  let s = `<svg width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" role="group" aria-label="Gráfica de columnas">`;
  for (const p of e.pasos) s += `<line class="${p === 0 ? 'base' : 'rej'}" x1="${ml}" x2="${ml + w}" y1="${r1(y(p))}" y2="${r1(y(p))}"/><text class="eje" x="${ml - 7}" y="${r1(y(p) + 3.5)}" text-anchor="end">${esc(formatoEje(p))}</text>`;
  datos.forEach((d, i) => {
    const cx = ml + banda * (i + 0.5);
    if (d.futuro) { if (d.et) s += `<text class="eje" x="${r1(cx)}" y="${alto - 8}" text-anchor="middle">${esc(d.et)}</text>`; return; }
    if (tiene(d.v) && d.v > 0) s += columna(cx - bw / 2, y(d.v), bw, mt + h - y(d.v), clase);
    else if (!tiene(d.v)) s += `<line class="hueco" x1="${r1(cx - Math.min(3, bw / 2))}" x2="${r1(cx + Math.min(3, bw / 2))}" y1="${mt + h + 4}" y2="${mt + h + 4}"/>`;
    if (i === mayor && tiene(d.v) && d.v > 0) s += `<text class="marca-v" x="${r1(Math.min(Math.max(cx, ml + 18), ml + w - 18))}" y="${r1(Math.max(y(d.v) - 6, 10))}" text-anchor="middle">${esc(formato(d.v))}</text>`;
    if (d.et) s += `<text class="eje${d.fuerte ? ' fuerte' : ''}" x="${r1(cx)}" y="${alto - 8}" text-anchor="middle">${esc(d.et)}</text>`;
    s += toque(ml + banda * i, mt - 8, banda, h + 8 + mb, { t: d.t, s: tiene(d.v) ? d.s : sinDato });
  });
  return `${s}</svg>`;
}

/**
 * A floating bar per item from its low to its high (each day's temperature). The highest and the lowest are labelled.
 *   datos: [{ et, lo, hi (number | null), t, s, fuerte, futuro }]
 */
export function rangos({ ancho, datos, alto = 176, clase = 'c-temp', formato = (v) => String(v), formatoEje = formato, sinDato = 'Sin dato' }) {
  const ml = 40, mr = 8, mt = 18, mb = 26, w = Math.max(140, ancho) - ml - mr, h = alto - mt - mb, n = Math.max(1, datos.length);
  const con = datos.filter((d) => tiene(d.lo) && tiene(d.hi));
  const e = escala(Math.min(...(con.length ? con.map((d) => d.lo) : [0])), Math.max(...(con.length ? con.map((d) => d.hi) : [1])));
  const y = (v) => mt + h - ((v - e.min) / (e.max - e.min)) * h, banda = w / n, bw = Math.max(2, Math.min(14, banda - 3));
  const alta = con.length ? con.reduce((a, b) => (b.hi > a.hi ? b : a)) : null, baja = con.length ? con.reduce((a, b) => (b.lo < a.lo ? b : a)) : null;
  let s = `<svg width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" role="group" aria-label="Gráfica de mínimas y máximas">`;
  for (const p of e.pasos) s += `<line class="${p === 0 ? 'cero' : 'rej'}" x1="${ml}" x2="${ml + w}" y1="${r1(y(p))}" y2="${r1(y(p))}"/><text class="eje${p === 0 ? ' fuerte' : ''}" x="${ml - 7}" y="${r1(y(p) + 3.5)}" text-anchor="end">${esc(formatoEje(p))}</text>`;
  s += `<line class="base" x1="${ml}" x2="${ml + w}" y1="${mt + h}" y2="${mt + h}"/>`;
  datos.forEach((d, i) => {
    const cx = ml + banda * (i + 0.5), ok = tiene(d.lo) && tiene(d.hi);
    if (d.futuro) { if (d.et) s += `<text class="eje" x="${r1(cx)}" y="${alto - 8}" text-anchor="middle">${esc(d.et)}</text>`; return; }
    if (ok) {
      const y1 = y(d.hi), alt = Math.max(bw, y(d.lo) - y1);
      s += `<rect class="${clase}" x="${r1(cx - bw / 2)}" y="${r1(y1 - (alt - (y(d.lo) - y1)) / 2)}" width="${r1(bw)}" height="${r1(alt)}" rx="${r1(Math.min(4, bw / 2))}"/>`;
      if (d === alta) s += `<text class="marca-v" x="${r1(Math.min(Math.max(cx, ml + 16), ml + w - 16))}" y="${r1(Math.max(y1 - 6, 10))}" text-anchor="middle">${esc(formato(d.hi))}</text>`;
      if (d === baja && alta !== baja) s += `<text class="marca-v" x="${r1(Math.min(Math.max(cx, ml + 16), ml + w - 16))}" y="${r1(Math.min(y(d.lo) + 14, mt + h - 3))}" text-anchor="middle">${esc(formato(d.lo))}</text>`;
    } else s += `<line class="hueco" x1="${r1(cx - Math.min(3, bw / 2))}" x2="${r1(cx + Math.min(3, bw / 2))}" y1="${mt + h + 4}" y2="${mt + h + 4}"/>`;
    if (d.et) s += `<text class="eje${d.fuerte ? ' fuerte' : ''}" x="${r1(cx)}" y="${alto - 8}" text-anchor="middle">${esc(d.et)}</text>`;
    s += toque(ml + banda * i, mt - 8, banda, h + 8 + mb, { t: d.t, s: ok ? d.s : sinDato });
  });
  return `${s}</svg>`;
}
