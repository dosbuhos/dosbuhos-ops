// Velada event documents as print pages (Letter). The event page builds the body (tables, key-value blocks) and posts it;
// this wraps it with the house fonts, the logo and a header so every document prints the same way.
import { FONT_CSS, LOGO_DARK } from './assets.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function docHTML(d) {
  const land = !!d.landscape;
  const hoy = new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Mexico_City' });
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc(d.title)}</title><style>
${FONT_CSS}
@page{size:letter ${land ? 'landscape' : 'portrait'};margin:.5in .55in .55in}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Lato,system-ui,sans-serif;font-weight:300;color:#2b2420;font-size:9.5pt;line-height:1.4;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:1px solid #a0783a;padding-bottom:8px;margin-bottom:12px}
.hd img{height:24px}
.hd .r{text-align:right;font-size:7.5pt;letter-spacing:.2em;text-transform:uppercase;color:#7d7466}
h1{font-family:"Cormorant Garamond",Georgia,serif;font-weight:500;font-size:22pt;color:#5c1e33;line-height:1.05}
.sub{font-size:10pt;color:#7d7466;margin:3px 0 10px}
h2{font-size:7.5pt;letter-spacing:.22em;text-transform:uppercase;color:#a0783a;font-weight:400;margin:14px 0 5px;break-after:avoid}
table{width:100%;border-collapse:collapse;break-inside:auto}
tr{break-inside:avoid}
th{font-size:7pt;letter-spacing:.12em;text-transform:uppercase;color:#7d7466;font-weight:400;text-align:left;border-bottom:1px solid #a0783a;padding:4px 6px}
td{padding:4px 6px;border-bottom:1px solid #e4dccb;vertical-align:top}
th.n,td.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
tr.tot td{background:#f1ebdd;font-weight:400;color:#5c1e33}
tr.sub td{color:#7d7466}
.kv{display:grid;grid-template-columns:${land ? '1fr 1fr 1fr' : '1fr 1fr'};gap:0 18px}
.kv div{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid #e4dccb;padding:4px 0}
.kv b{font-weight:400;color:#7d7466}
/* Phone preview (18 dic 2026): no sideways scrolling. Each table row becomes a block; the first cell is the title, the
   rest stack below it, each with its column name. Amounts sit right-aligned under the concept. Print and PDF unchanged. */
@media screen and (max-width:640px){
  table,tbody,tr,td{display:block;width:auto}
  tr:has(th){display:none}
  tr{border-bottom:1px solid #e4dccb;padding:6px 0}
  td{border:0;padding:1px 0;white-space:normal}
  td:empty{display:none}
  td+td[data-l]:before{content:attr(data-l) "  ";color:#7d7466;font-size:.85em}
  td.n{text-align:right;white-space:nowrap}
  td.n[data-l]:before{float:left}
  td+td[data-l="Importe"]:before,td+td[data-l="Monto"]:before{content:none}
  td+td[data-l="Importe"],td+td[data-l="Monto"]{margin-top:-2px}
  tr.tot{background:#f1ebdd;padding:6px 8px}
  tr.tot td{background:none}
  .kv{grid-template-columns:1fr}
}
.kv span{text-align:right}
.box{border:1px solid #e4dccb;background:#fffef8;padding:7px 10px;margin-top:6px;white-space:pre-line}
.note{font-size:8.5pt;color:#7d7466;margin-top:5px}
.chk{display:inline-block;width:9px;height:9px;border:1px solid #5c1e33;margin-right:5px;vertical-align:-1px}
.chk.on{background:#5c1e33}
.bar{display:inline-block;height:6px;background:#a0783a;vertical-align:middle;margin-right:4px}
.sig{display:grid;grid-template-columns:1fr 1fr;gap:28px;margin-top:26px}
.sig div{border-top:1px solid #2b2420;padding-top:4px;font-size:8pt;color:#7d7466}
.warn{border:1px solid #ead9b3;background:#fbf3e3;color:#7a5a1e;padding:6px 9px;margin-top:6px}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:18px}
/* on-screen preview on a phone (Velada's document tabs): one column; wide tables scroll sideways. Print is unchanged. */
@media screen{body{padding:14px 16px}}
@media screen and (max-width:640px){.kv,.cols,.sig{grid-template-columns:1fr}table{display:block;overflow-x:auto;white-space:nowrap}td,th{white-space:nowrap}}
</style></head><body>
<div class="hd"><img src="${LOGO_DARK}" alt="Dos Búhos"><div class="r">${esc(d.kind || 'Velada')}<br>${esc(hoy)}</div></div>
<h1>${esc(d.title)}</h1>${d.sub ? `<div class="sub">${esc(d.sub)}</div>` : ''}
${d.body || ''}
</body></html>`;
}
