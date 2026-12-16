// Written by diseno/kit/convierte.py from diseno/kit/r3.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import { INK, MUTED, RULE, SERIF, icon_btn } from './lib.js';

export function kv(k, v) {
  return `<div style="display: grid; grid-template-columns: 120px 1fr; gap: 8px; padding: 7px 0; border-bottom: 1px solid ${RULE}`
    + `; font-size: 14.5px;"><span style="color: ${MUTED};">${k}</span><span>${v}</span></div>`;
}

export function head_card(kicker, title, sub = '') {
  const s = sub ? `<p style="font-size: 14px; color: ${MUTED};">${sub}</p>` : '';
  return `<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: ${MUTED}; font-weight: 650;">${kicker}`
    + `</p><h2 style="font-family: ${SERIF}; font-weight: 500; font-size: 25px; line-height: 1.15;">${title}</h2>${s}</div>`
    + `${icon_btn('x', 'Cerrar', undefined, INK)}</div>`;
}
