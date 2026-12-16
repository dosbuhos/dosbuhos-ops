// Written by diseno/kit/convierte.py from diseno/kit/fq.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import { p_link } from './fl.js';
import { BANDMUTED, BANDTXT, CARD, INK, MUTED, RULE, ic } from './lib.js';

export const PRT = ['Leads entrantes', 'Zonas y prospectos', 'Distribuidores'];

export const PT_REP = ['Eventos', 'Promociones y estrategia'];

export const PT_DIR = ['Lunes', '90 días', 'Eventos', 'Promociones'];

export const ZT = ['Zonas', 'Prospectos', 'Estados Unidos'];

export function p_seg_dark(items, active) {
  return '<div role="group" aria-label="Vista" style="display: flex; padding: 3px; border-radius: 12px; border: 1px solid #6b6862;">' + items.map((t) => `<button type="button" ${(t === active) ? 'aria-pressed="true" ' : ''}`
    + `style="flex: 1 1 auto; min-height: 44px; padding: 0 6px; border: 0; border-radius: 9px; background: ${(t === active) ? BANDTXT : 'transparent'}`
    + `; color: ${(t === active) ? INK : BANDTXT}; font-weight: 650; font-size: 14.5px; white-space: nowrap;">${t}</button>`).join('') + '</div>';
}

export function back(t) {
  return `<a href="#" style="display: inline-flex; align-items: center; gap: 2px; min-height: 44px; margin: -8px 0 -6px -4px; color: ${BANDMUTED}`
    + `; font-weight: 650; text-decoration: none;">${ic('left', 18)}${t}</a>`;
}

export function money(v, col = INK) {
  return `<span class="num" style="font-weight: 700; white-space: nowrap; color: ${col};">${v}</span>`;
}

export function when(t) {
  return `<span style="font-size: 13px; color: ${MUTED}; white-space: nowrap;">${t}</span>`;
}

export function note_card(text, link) {
  return `<div style="margin: 16px 16px 0; padding: 4px 14px; border-radius: 12px; background: ${CARD}; border: 1px solid ${RULE}`
    + `; display: flex; justify-content: space-between; align-items: center; gap: 10px;"><p style="font-size: 14.5px;">${text}`
    + `</p><span style="white-space: nowrap;">${p_link(link)}</span></div>`;
}

export function rows(r = []) {
  return '<div style="padding: 2px 16px 0;">' + r.join('') + '</div>';
}
