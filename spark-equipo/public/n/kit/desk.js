// Written by diseno/kit/convierte.py from diseno/kit/desk.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import { ACC, ACCT, BAND, BANDMUTED, BANDTXT, CARD, INK, MUTED, REDT, RULE, bar, chip, serif_h1, tabs } from './lib.js';

export function band(title, sub_tabs, active_sub, stats, right = '', kicker = '') {
  const k = kicker ? `<p style="font-size: 14px; color: ${BANDMUTED};">${kicker}</p>` : '';
  const st = stats.map((s) => `<div style="flex: 1 1 200px; min-width: 0;">${s}</div>`).join('');
  const t = py.t(sub_tabs) ? tabs(sub_tabs, active_sub, true) : '';
  return `<section style="background: ${BAND}; color: ${BANDTXT}`
    + `;"><div style="max-width: 1366px; margin: 0 auto; padding: 18px 32px 24px; display: flex; flex-direction: column; gap: 16px;"><div style="display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 12px;"><div>`
    + `${k}${serif_h1(title, 40)}</div>${right}</div>${t}`
    + `<div style="display: flex; flex-wrap: wrap; gap: 20px 40px; border-top: 1px solid #5c5b57; padding-top: 16px;">${st}</div></div></section>`;
}

export function wrap(inner) {
  return `<main style="max-width: 1366px; margin: 0 auto; padding: 24px 32px 48px;">${inner}</main>`;
}

export function split(left, right) {
  return `<div style="display: flex; flex-wrap: wrap; gap: 28px; align-items: flex-start;"><div style="flex: 999 1 560px; min-width: 0;">${left}`
    + `</div><div style="flex: 1 1 380px; min-width: 0;">${right}</div></div>`;
}

export function th(cells, aligns = null) {
  aligns = py.o(aligns, py.mul(['left'], cells.length));
  return '<tr>' + py.zip(cells, aligns).map(([c, a]) => `<th scope="col" style="text-align: ${a}; font-size: 13px; font-weight: 650; color: ${MUTED}; padding: 10px 12px 10px 0; border-bottom: 1px solid `
    + `${RULE}; white-space: nowrap;">${c}</th>`).join('') + '</tr>';
}

export function tr(cells, aligns = null, sel = false, key = '') {
  aligns = py.o(aligns, py.mul(['left'], cells.length));
  const bg = sel ? `background: ${ACCT};` : '';
  const dk = key ? ` data-k="${py.str(key)}"` : '';
  return `<tr${dk} style="${bg}">` + py.zip(cells, aligns).map(([c, a]) => `<td style="text-align: ${a}; padding: 12px 12px 12px 0; border-bottom: 1px solid ${RULE}; vertical-align: top;">${c}</td>`).join('') + '</tr>';
}

export function table(head, rows, aligns = null) {
  return `<div style="overflow-x: auto;"><table style="width: 100%; border-collapse: collapse; font-size: 14.5px;"><thead>${th(head, aligns)}</thead><tbody>`
    + `${rows.join('')}</tbody></table></div>`;
}

export function card(inner) {
  return `<aside style="border: 1px solid ${RULE}; border-radius: 14px; background: ${CARD}; padding: 20px; display: flex; flex-direction: column; gap: 16px;">`
    + `${inner}</aside>`;
}

export function nm(name, sub = '') {
  const s = sub ? `<div style="font-size: 13px; color: ${MUTED};">${sub}</div>` : '';
  return `<a href="#" style="color: ${INK}; font-weight: 700; text-decoration: none;">${name}</a>${s}`;
}

export function pbar(pct, pace, w = 160) {
  return `<div style="width: ${w}px; max-width: 100%; margin-top: 6px;">${bar(pct, pace, ACC, RULE, 6, INK)}</div>`;
}

export function urg_item(title, sub, tag, action) {
  return `<div style="display: flex; gap: 14px; align-items: flex-start; padding: 12px 0; border-bottom: 1px solid #e3c6bd;"><div style="padding-top: 2px;">`
    + `${tag}</div><div style="flex: 1; min-width: 0;"><p style="font-weight: 700;">${title}</p><p style="font-size: 14px; color: ${MUTED};">${sub}</p></div>`
    + `${action}</div>`;
}

export function urg_block(title, n, items) {
  return `<section style="border: 1px solid #e3c6bd; background: ${REDT}`
    + `; border-radius: 14px; padding: 14px 18px 4px;"><h2 style="font-size: 17px; font-weight: 700; display: flex; gap: 8px; align-items: center;">${title} `
    + `${chip(String(n), 'r')}</h2>${items.join('')}</section>`;
}

export function lnk(t) {
  return `<a href="#" style="font-weight: 650; white-space: nowrap; min-height: 44px; display: inline-flex; align-items: center;">${t}</a>`;
}
