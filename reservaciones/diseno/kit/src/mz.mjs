// Shared pieces for the rest of the hybrid (Eric, 15 Dec: "apply the hybrid to the rest of the sections so it's unified,
// including Mensajes and Reseñas"). Every page keeps the wood bar, the dark header with that page's numbers and views,
// the beige ground, a list with status tabs, and the card of the selected row on the right (a sheet on the phone).
import { C, IC } from './kit.mjs';
import { barra } from './comun.mjs';
import { css as cssHD, enLinea, BEIGE } from './hibrido-d.mjs';
import { IC as IC2, cssBase, cssCromo } from '../u/base.mjs';
import { cssR, cssRpc } from '../u/r-partes.mjs';
import { cssPc as cssVpc } from '../u/v-pc.mjs';

export const T = BEIGE;
export { C, IC, IC2, enLinea, barra };
export const r1 = (n) => Math.round(n * 10) / 10;
export const mil = (n) => (n >= 1e6 ? `$${(n / 1e6).toFixed(2)} M` : n >= 1000 ? `$${Math.round(n / 1000)} mil` : `$${n}`);
export const pesos = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------- page styles added to the first proposal's kit ----------
export const cssZ = `
.z-bus { display: inline-flex; align-items: center; gap: 8px; width: 280px; max-width: 100%; height: 36px; padding: 0 12px; border-radius: 9px; background: ${C.etiqueta2}; color: ${C.tenue}; font-size: 14px; }
.z-per { display: inline-flex; flex: none; padding: 3px; border-radius: 10px; background: ${C.etiqueta2}; }
.z-fecha { font-size: 18px; line-height: 1.25; color: ${C.tinta}; white-space: nowrap; }
.z-q { font-size: 14.5px; line-height: 1.4; color: ${C.tinta2}; }
.z-due { font-size: 14.5px; font-weight: 600; line-height: 1.45; }
.z-val { font-size: 15px; font-weight: 650; line-height: 1.4; }
.z-av { color: ${C.aviso}; font-weight: 650; }
.z-rj { color: ${C.mal}; font-weight: 650; }
.z-mas { display: flex; padding: 12px 0 0; }
.z-est { color: #a26f0b; letter-spacing: 1px; font-size: 15px; white-space: nowrap; }
.z-est-v { color: ${C.raya2}; }
.z-tag { display: inline-flex; align-items: center; gap: 5px; height: 22px; padding: 0 8px; margin: 4px 6px 0 0; border-radius: 11px; background: ${C.suave}; font-size: 12.5px; font-weight: 600; color: ${C.tinta2}; white-space: nowrap; }
.z-tag-m { color: ${C.mal}; background: #f3e3dd; }
.z-heroe-u { font-size: 30px; font-weight: 650; letter-spacing: 0; margin-left: 6px; }
.z-hoja { max-width: 1440px; margin: 0 auto; padding: 32px 40px 48px; display: flex; flex-direction: column; gap: 16px; }
.z-pie { font-size: 13px; color: ${C.muted}; max-width: 980px; padding: 0 4px; }
.m0 { width: 8%; } .m1 { width: 17%; } .m2 { width: 25%; } .m3 { width: 13%; } .m4 { width: 9%; } .m5 { width: 8%; } .m6 { width: 17%; } .m7 { width: 3%; padding-right: 0; }
.e0 { width: 11%; } .e1 { width: 11%; } .e2 { width: 19%; } .e3 { width: 32%; } .e4 { width: 9%; } .e5 { width: 15%; } .e6 { width: 3%; padding-right: 0; }
`;
export const css = cssHD + cssZ;

// ---------- styles for what is written with the final version's classes and then inlined ----------
export const cssZf = (X) => `
.zf-q { font-size: 16px; line-height: 1.45; color: ${X.tinta}; }
.zf-sel { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 40px; padding: 0 12px; border: 1px solid ${X.raya2}; border-radius: 9px; font-weight: 600; }
.zf-in { display: flex; align-items: center; min-height: 40px; padding: 0 12px; border: 1px solid ${X.raya2}; border-radius: 9px; color: ${X.tinta3}; }
.zf-area { min-height: 132px; padding: 10px 12px; border: 1px solid ${X.raya2}; border-radius: 9px; color: ${X.tinta}; line-height: 1.5; }
.zf-fila { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.zf-chat { display: flex; flex-direction: column; gap: 10px; padding-top: 4px; }
.zf-m { display: flex; flex-direction: column; gap: 3px; max-width: 88%; }
.zf-m-n { align-self: flex-end; align-items: flex-end; }
.zf-b { padding: 8px 12px; border-radius: 12px; background: ${X.hoja2}; color: ${X.tinta}; }
.zf-b-n { background: ${X.datoF}; }
.zf-kv { display: flex; flex-direction: column; gap: 2px; }
.zf-est { color: #a26f0b; letter-spacing: 1.5px; font-size: 19px; white-space: nowrap; }
.zf-est-v { color: ${X.raya2}; }
.zf-tags { display: flex; flex-wrap: wrap; gap: 6px; }
.zf-tag { display: inline-flex; align-items: center; gap: 5px; height: 24px; padding: 0 9px; border-radius: 12px; background: ${X.hoja2}; font-size: 13px; font-weight: 600; color: ${X.tinta2}; white-space: nowrap; }
.zf-tag-m { color: ${X.mal}; background: ${X.malF}; }
.zf-tag-b { color: ${X.ok}; background: ${X.okF}; }
.c-pr { color: ${X.acento}; background: ${X.datoF}; }
.zf-bar { display: flex; align-items: center; gap: 10px; padding: 7px 0; border-top: 1px solid ${X.raya}; }
.zf-bar-e { flex: none; width: 34%; color: ${X.tinta2}; }
.zf-bar-t { flex: 1; height: 12px; display: flex; gap: 2px; }
.zf-bar-b { display: block; height: 12px; border-radius: 3px; }
.zf-bar-v { flex: none; width: 64px; text-align: right; font-weight: 650; }
.zf-div { display: flex; align-items: center; gap: 12px; padding: 9px 0; border-top: 1px solid ${X.raya}; }
.zf-div-e { flex: none; width: 30%; }
.zf-div-t { flex: 1; display: flex; align-items: center; height: 14px; }
.zf-div-n { flex: 1; display: flex; justify-content: flex-end; }
.zf-div-p { flex: 1; display: flex; }
.zf-div-0 { flex: none; width: 0; height: 22px; border-left: 1.5px solid ${X.tinta3}; }
.zf-div-v { flex: none; width: 92px; text-align: right; }
.zf-num { font-size: 26px; line-height: 1.15; }
.zf-cita { padding: 10px 0; border-top: 1px solid ${X.raya}; display: flex; flex-direction: column; gap: 4px; }
.zf-fix { padding: 8px 12px; border-radius: 9px; background: ${X.hoja2}; color: ${X.tinta2}; }
`;
export const cssF = (X = T) => cssVpc(X) + cssR(X) + cssRpc(X) + cssZf(X);
/** Final-version markup, with its styles written onto each element (so the two kits never meet). */
export const lin = (html, X = T) => enLinea(html, cssF(X));

// ---------- the dark header ----------
export const vistasNav = (vistas, actual, derecha = '', aria = 'Vistas') => `  <div class="hb-nav">
    <nav class="hb-vistas" aria-label="${aria}">${vistas.map((v) => { const [t, n] = Array.isArray(v) ? v : [v]; return `<a class="hb-v${t === actual ? ' hb-v-on' : ''}" href="#${esc(t)}"${t === actual ? ' aria-current="page"' : ''}>${t}${n ? `<span class="hb-n tab" style="margin-left: 7px">${n}</span>` : ''}</a>`; }).join('')}</nav>
    <div class="hb-acc">${derecha}</div>
  </div>`;
export const heroe = (n, t, s, { ancho = false } = {}) => `<div class="heroe${ancho ? ' hb-h2' : ''}"${ancho ? ' style="flex-wrap: wrap; row-gap: 14px"' : ''}><div class="heroe-n cif">${n}</div><div><div class="heroe-t">${t}</div><p class="heroe-s">${s}</p></div></div>`;
export const marcha = (xs) => `<div class="marcha">${xs.map(([e, v, u]) => `<div class="marcha-f"><span class="marcha-e">${e}</span><span class="marcha-v cif tab">${v} <span class="marcha-u">${u}</span></span></div>`).join('')}</div>`;
export const banda = ({ nav, icono, linea, titulo, tituloExtra = '', der = '', b2 }) => `<section class="banda"><div class="banda-in">
${nav}
  <div class="b1">
    <div>
      <div class="clima">${icono}<span>${linea}</span></div>
      <div class="titulo"><h1 class="titulo-t bodoni">${titulo}</h1>${tituloExtra}</div>
    </div>
    ${der}
  </div>
  <div class="b2">${b2}</div>
</div></section>`;
export const elegir = (aria) => `<button class="titulo-b" type="button" aria-label="${aria}">${IC.abajo(20)}</button>`;
export const grafica = (titulo, leyenda, svg) => `<div class="pulso"><div class="pulso-c"><span class="pulso-t">${titulo}</span><div class="ley">${leyenda.map(([sw, t]) => `<span class="ley-i"><span class="sw" style="${sw}"></span>${t}</span>`).join('')}</div></div>${svg}</div>`;

const col = (x, y, w, h, fill, extra = '') => { if (h <= 0) return ''; const r = Math.min(2.5, w / 2, h);
  return `<path d="M${r1(x)} ${r1(y + h)}V${r1(y + r)}a${r} ${r} 0 0 1 ${r}-${r}h${r1(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}V${r1(y + h)}z" fill="${fill}"${extra}/>`; };
/** Stacked columns on the dark header: `a` solid from the baseline, `b` lighter above it, the total over each one. */
export function pilas({ w = 760, h = 186, datos, aria, ancho0 = 26, rot = (d) => d.a + d.b, pie2 = false }) {
  const pi = 8, pd = 8, top = 30, base = h - (pie2 ? 36 : 22), alto = base - top, n = datos.length, paso = (w - pi - pd) / n, ancho = Math.min(ancho0, paso - 10);
  const max = Math.max(...datos.map((d) => Math.max(d.a + d.b, d.ref || 0))) * 1.06, y = (v) => (v / max) * alto;
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${aria}" style="display:block"><line x1="${pi}" y1="${base + 0.5}" x2="${w - pd}" y2="${base + 0.5}" stroke="${C.etiqueta3}" stroke-width="1"/>`;
  datos.forEach((d, i) => { const cx = pi + i * paso + paso / 2, x = cx - ancho / 2; let yy = base;
    if (d.a) { const hh = y(d.a); yy -= hh; s += col(x, yy, ancho, hh, C.papel); }
    if (d.b) { const hh = y(d.b); yy -= hh + (d.a ? 2 : 0); s += col(x, yy, ancho, hh, 'rgba(241,236,223,.42)'); }
    // the same period a year earlier: a short mark across the column, readable over the column and over the band
    if (d.ref) { const yr = r1(base - y(d.ref)); s += `<line x1="${r1(x - 6)}" y1="${yr}" x2="${r1(x + ancho + 6)}" y2="${yr}" stroke="${C.papel}" stroke-width="5" stroke-linecap="round"/><line x1="${r1(x - 5)}" y1="${yr}" x2="${r1(x + ancho + 5)}" y2="${yr}" stroke="${C.tinta}" stroke-width="2" stroke-linecap="round"/>`; yy = Math.min(yy, base - y(d.ref) - 2); }
    s += `<text x="${r1(cx)}" y="${r1(yy - 6)}" text-anchor="middle" font-size="12" font-weight="650" fill="${C.papel}">${rot(d)}</text>`;
    s += `<text x="${r1(cx)}" y="${base + 16}" text-anchor="middle" font-size="12" font-weight="${d.hoy ? 700 : 400}" fill="${d.hoy ? C.papel : C.tenue}">${d.eje}</text>`;
    if (pie2 && d.eje2) s += `<text x="${r1(cx)}" y="${base + 31}" text-anchor="middle" font-size="12" font-weight="650" fill="${C.papel}">${d.eje2}</text>`; });
  return s + '</svg>';
}
/** One line over twelve points on the dark header (a score from `min` to `max`). */
export function trazo({ w = 760, h = 186, vals, ejes, min, max, fmt = (v) => v, aria }) {
  const pi = 8, pd = 54, top = 22, base = h - 24, alto = base - top, dx = (w - pi - pd) / (vals.length - 1), y = (v) => base - ((v - min) / (max - min)) * alto, x = (i) => pi + i * dx;
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${aria}" style="display:block">`;
  for (const t of [min, (min + max) / 2, max]) s += `<line x1="${pi}" y1="${r1(y(t)) + 0.5}" x2="${w - pd}" y2="${r1(y(t)) + 0.5}" stroke="${C.etiqueta3}" stroke-width="1"/><text x="${w - pd + 8}" y="${r1(y(t) + 4)}" font-size="12" fill="${C.tenue}">${fmt(t)}</text>`;
  s += `<path d="${vals.map((v, i) => `${i ? 'L' : 'M'}${r1(x(i))} ${r1(y(v))}`).join('')}" fill="none" stroke="${C.papel}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += `<circle cx="${r1(x(vals.length - 1))}" cy="${r1(y(vals.at(-1)))}" r="5" fill="${C.papel}" stroke="${C.etiqueta}" stroke-width="2"/><text x="${r1(x(vals.length - 1))}" y="${r1(y(vals.at(-1)) - 11)}" text-anchor="end" font-size="12.5" font-weight="650" fill="${C.papel}">${fmt(vals.at(-1))}</text>`;
  ejes.forEach(([i, t]) => { s += `<text x="${r1(x(i))}" y="${h - 6}" text-anchor="${i === 0 ? 'start' : i === vals.length - 1 ? 'end' : 'middle'}" font-size="12" fill="${C.tenue}">${t}</text>`; });
  return s + '</svg>';
}

// ---------- body pieces ----------
export const tabs = (xs, actual, aria = 'Estado') => `<nav class="tabs" aria-label="${aria}">${xs.map(([t, n]) => `<a class="tab-a${t === actual ? ' tab-on' : ''}" href="#${esc(t)}"${t === actual ? ' aria-current="true"' : ''}>${t}${n == null ? '' : `<span class="tab-n">${n}</span>`}</a>`).join('')}</nav>`;
export const chips = (xs, aria) => `<div class="tipos" role="group" aria-label="${aria}">${xs.map(([color, n, v]) => `<button class="tipo" type="button">${color ? `<span class="sw" style="background: ${color}"></span>` : ''}<span class="tipo-n">${n}</span><span class="tipo-v tab">${v}</span></button>`).join('\n      ')}</div>`;
export const panel = (aria, pestanas, cuerpo) => `<aside class="hb-panel" aria-label="${aria}">
    <nav class="hb-pt" aria-label="Qué muestra el panel">${pestanas.map(([t, n], i) => `<a class="tab-a${i ? '' : ' tab-on'}" href="#${esc(t)}"${i ? '' : ' aria-current="true"'}>${t}${n ? `<span class="hb-n tab">${n}</span>` : ''}</a>`).join('')}</nav>
    ${cuerpo}
  </aside>`;
export const pagina = (cual, opciones, bandaHtml, cuerpo) => `<div class="pg">
${barra(cual, opciones)}

${bandaHtml}

${cuerpo}
</div>`;
/** The ruled report sheet of the final version (Ventas), flat on beige. `filas` are rows of [flex, title, html, link?]. */
export const hoja = (filas, X = T) => lin(`<main class="v-hoja">${filas.map((f, i) => `
  <div class="v-f"${i ? '' : ' style="border-top: 0"'}>${f.map(([flex, t, h, extra = ''], j) => `
    <section class="v-c${j ? ' v-cl' : ''}" style="flex: ${flex}" aria-label="${esc(t)}">${t ? `<div class="v-h"><h2 class="tit">${t}</h2>${extra}</div>` : ''}${h}</section>`).join('')}
  </div>`).join('')}
</main>`, X);
