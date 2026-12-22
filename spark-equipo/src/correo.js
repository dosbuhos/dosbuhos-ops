// The look of Spark's emails (the daily summary and the Tuesday roll-up): Spark's own colours on a beige ground, a dark
// band with the day's numbers, and sections of cards. Built with tables and inline styles, which is what mail apps read
// (Gmail on the phone and on the computer, Apple Mail, Outlook). Headings use the Bodoni that Apple devices carry, with
// Georgia where there is none. One column, so it reads the same on a phone. No ground around the message (Eric, 22 Dec:
// on a phone the beige margin wasted the screen): 16 px sides inline, 28 px from 700 px wide where the client reads <style>.
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const C = { pagina: '#e9e4d8', top: '#261f1a', banda: '#444340', bandaTxt: '#f1ecdf', bandaMute: '#c9c4b7', bandaRegla: '#5c5b57', fondo: '#f6f4ee', tarjeta: '#f1ecdf',
  tinta: '#1c1a18', mute: '#655f56', regla: '#dcd6c8', vino: '#7a1f33', rojo: '#a3301e', rojoT: '#f7e4df', rojoL: '#e3c6bd', ambar: '#855600', ambarT: '#f5e8cc', ambarL: '#e8d3a8',
  verde: '#2a6a3c', verdeT: '#e2eddf', verdeL: '#c9dcc4' };
const SERIF = "'Bodoni 72', Didot, 'Bodoni Moda', Georgia, 'Times New Roman', serif", SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif";
// The tones of a number on the dark band (as in the app) and of a tag on the light ground.
const EN_BANDA = { r: '#f2a493', a: '#e8c37a', g: '#9fd0a8' };
const TAG = { r: [C.rojo, C.rojoT], a: [C.ambar, C.ambarT], g: [C.verde, C.verdeT], n: [C.mute, '#ebe6da'], v: [C.vino, '#f3e4e6'] };

export const tag = (t, k = 'n') => `<span style="display:inline-block;padding:2px 9px;border-radius:999px;font-size:12px;line-height:18px;font-weight:700;color:${TAG[k][0]};background:${TAG[k][1]};white-space:nowrap">${esc(t)}</span>`;
/** A bar out of 100 (capped), in the tone of what it measures. */
export function barra(pct, k = 'v') {
  const p = Math.max(0, Math.min(100, Math.round(pct || 0))), col = { v: C.vino, r: C.rojo, a: '#a87410', g: C.verde }[k];
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate"><tr><td style="background:${C.regla};border-radius:4px;height:8px;line-height:8px;font-size:0">`
    + (p ? `<table role="presentation" width="${p}%" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:${col};border-radius:4px;height:8px;line-height:8px;font-size:0">&nbsp;</td></tr></table>` : '&nbsp;')
    + '</td></tr></table>';
}
/** A heading of a section, with what it covers on the right. */
export const seccion = (t, extra = '') => `<tr><td style="padding:28px 0 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>`
  + `<td style="font-family:${SERIF};font-size:22px;line-height:26px;color:${C.tinta}">${esc(t)}</td>`
  + (extra ? `<td align="right" style="font-size:13px;color:${C.mute};white-space:nowrap">${extra}</td>` : '') + '</tr></table></td></tr>';
/** A card: tone '' (beige), 'r' (needs someone now), 'g' (all good). */
export const tarjeta = (html, k = '') => { const [bg, bd] = k === 'r' ? [C.rojoT, C.rojoL] : k === 'g' ? [C.verdeT, C.verdeL] : k === 'a' ? [C.ambarT, C.ambarL] : k === 'v' ? ['#f3e4e6', '#ecc9d0'] : [C.tarjeta, C.regla];
  return `<tr><td style="padding:0 0 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${bg};border:1px solid ${bd};border-radius:12px;border-collapse:separate"><tr><td style="padding:12px 14px">${html}</td></tr></table></td></tr>`; };
/** One line of a list inside a card: what (bold), what it means below; a tag or an amount on the right. */
export const linea = (que, sub = '', der = '', ultima = false) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>`
  + `<td style="padding:8px 0;${ultima ? '' : `border-bottom:1px solid ${C.regla};`}vertical-align:top"><div style="font-size:15px;line-height:21px;font-weight:700;color:${C.tinta}">${que}</div>`
  + (sub ? `<div style="font-size:14px;line-height:20px;color:${C.mute};margin-top:2px">${sub}</div>` : '') + '</td>'
  + (der ? `<td align="right" style="padding:8px 0 8px 12px;${ultima ? '' : `border-bottom:1px solid ${C.regla};`}vertical-align:top;white-space:nowrap;font-size:15px;font-weight:700;color:${C.tinta}">${der}</td>` : '') + '</tr></table>';
export const p = (t, k = 'mute', extra = '') => `<div style="font-size:14px;line-height:20px;color:${k === 'mute' ? C.mute : C.tinta};${extra}">${t}</div>`;

/** The whole message. filas: the band's numbers [label, value, what it means, tone]. cuerpo: rows made with seccion/tarjeta. */
export function sobre({ titulo, kicker, sub, preheader, filas, cuerpo, boton, pie }) {
  const banda = filas.map(([l, v, s, k], i) => `<tr><td style="padding:12px 0;${i ? `border-top:1px solid ${C.bandaRegla};` : ''}">`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="font-size:14px;line-height:20px;color:${C.bandaMute};font-weight:600">${esc(l)}</td>`
    + `<td align="right" style="font-size:24px;line-height:28px;font-weight:700;color:${EN_BANDA[k] || C.bandaTxt};white-space:nowrap">${v}</td></tr></table>`
    + (s ? `<div style="font-size:13.5px;line-height:19px;color:${C.bandaMute};margin-top:3px">${s}</div>` : '') + '</td></tr>').join('');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light"><title>${esc(titulo)}</title>
<style>@media (min-width:700px){.out{padding:24px 0!important}.px{padding-left:28px!important;padding-right:28px!important}}</style></head>
<body style="margin:0;padding:0;background:${C.fondo};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;mso-hide:all">${esc(preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.fondo}"><tr><td align="center" class="out" style="padding:0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="box" style="max-width:640px;background:${C.fondo};overflow:hidden;border-collapse:separate;font-family:${SANS};color:${C.tinta}">
<tr><td class="px" style="background:${C.top};padding:14px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="font-family:${SERIF};font-size:22px;line-height:26px;color:${C.bandaTxt}"><span style="color:#e7a9b5">&#10022;</span> Spark</td>
<td align="right" style="font-size:12.5px;letter-spacing:.06em;text-transform:uppercase;color:${C.bandaMute}">Bodega Dos Búhos</td></tr></table></td></tr>
<tr><td class="px" style="background:${C.banda};padding:22px 16px 10px">
<div style="font-size:13.5px;line-height:18px;color:${C.bandaMute};font-weight:600">${esc(kicker)}</div>
<div style="font-family:${SERIF};font-size:32px;line-height:38px;color:${C.bandaTxt};margin:4px 0 4px">${esc(titulo)}</div>
<div style="font-size:14.5px;line-height:20px;color:${C.bandaMute};margin-bottom:8px">${sub}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${C.bandaRegla}">${banda}</table></td></tr>
<tr><td class="px" style="padding:4px 16px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${cuerpo}</table></td></tr>
<tr><td class="px" align="left" style="padding:14px 16px 30px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:${C.vino};border-radius:10px">
<a href="${esc(boton[1])}" style="display:inline-block;padding:13px 22px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none">${esc(boton[0])} &rarr;</a></td></tr></table></td></tr>
<tr><td class="px" style="background:#ebe6da;padding:16px 16px 20px;font-size:12.5px;line-height:18px;color:${C.mute}">${pie}</td></tr>
</table></td></tr></table></body></html>`;
}
