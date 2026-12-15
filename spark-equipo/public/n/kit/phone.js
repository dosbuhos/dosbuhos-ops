// Written by diseno/kit/convierte.py from diseno/kit/phone.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import { ACC, ACCT, INK, ic } from './lib.js';

export function seg_btns(opts, on, icons = null) {
  let icn, sel;
  const out = [];
  for (const [i, o] of py.enumerate(opts)) {
    sel = o === on;
    icn = icons ? ic(icons[i], 17) : '';
    out.push(`<button type="button" ${sel ? 'aria-pressed="true" ' : ''}style="min-height: 44px; padding: 0 12px; border-radius: 10px; border: 1px solid `
    + `${sel ? ACC : '#b9b2a4'}; background: ${sel ? ACCT : 'transparent'}; color: ${sel ? ACC : INK}`
    + `; font-weight: 650; font-size: 14.5px; display: inline-flex; align-items: center; gap: 6px;">${icn}${o}</button>`);
  }
  return '<div style="display: flex; flex-wrap: wrap; gap: 8px;">' + out.join('') + '</div>';
}

export function lab(t, extra = '') {
  return `<div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 8px;"><span style="font-size: 14px; font-weight: 700;">`
    + `${t}</span>${extra}</div>`;
}
