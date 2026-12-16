// Written by diseno/kit/convierte.py from diseno/kit/fn.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import { FIELD } from './fl.js';
import { ACC, BANDMUTED, BANDTXT, ICONS, INK, MUTED, RULE, ic } from './lib.js';

Object.assign(ICONS, { abrir: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5', orden: 'M4 7h10M4 12h7M4 17h4M17 5v14M14 16l3 3 3-3', copy: 'M9 9h10v10H9zM5 15V5h10', link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1', eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', flag: 'M5 21V4M5 4h11l-2 4 2 4H5', img: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9.5a1.5 1.5 0 1 0 0-.01', glass: 'M8 3h8l-1 7a3 3 0 0 1-6 0zM12 13v7M8.5 20h7', award: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 13.5L7 21l5-3 5 3-1.5-7.5', store: 'M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6' });

export function p_orden(texto) {
  return `<button type="button" style="width: 100%; min-height: 44px; display: flex; align-items: center; gap: 10px; padding: 0 12px; border-radius: 10px; border: 1px solid `
    + `${FIELD}; background: transparent; color: ${INK}; text-align: left;">${ic('orden', 18, MUTED)}`
    + `<span style="flex: 1; min-width: 0; font-size: 14.5px;"><b style="font-weight: 650;">Ordenar y filtrar</b> <span style="color: ${MUTED};">· ${texto}`
    + `</span></span>${ic('down', 18, MUTED)}</button>`;
}

export function d_drop(label, valor, dark = false) {
  const [col, bd, mu] = dark ? [BANDTXT, '#6b6862', BANDMUTED] : [INK, FIELD, MUTED];
  return `<button type="button" style="min-height: 40px; padding: 0 10px 0 12px; border-radius: 10px; border: 1px solid ${bd}; background: transparent; color: `
    + `${col}; display: inline-flex; align-items: center; gap: 6px; font-size: 14.5px; white-space: nowrap;"><span style="color: ${mu};">${label}`
    + `</span><b style="font-weight: 650;">${valor}</b>${ic('down', 16, mu)}</button>`;
}

export function d_controles(drops, derecha = '') {
  return `<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 10px;">${drops.join('')}<span style="flex: 1;"></span>`
    + `${derecha}</div>`;
}

export function quien_pidio(n) {
  const c = (n === 'Eric') ? ACC : INK;
  return `<span aria-hidden="true" style="width: 22px; height: 22px; border-radius: 50%; background: ${c}`
    + `; color: #fff; font-size: 11.5px; font-weight: 700; display: inline-grid; place-items: center; flex: none;">${n[0]}</span>`;
}

export function p_grupo(t, n = '') {
  return `<p style="display: flex; justify-content: space-between; font-size: 13px; font-weight: 700; color: ${MUTED}`
    + `; text-transform: uppercase; letter-spacing: .04em; padding: 14px 0 2px;"><span>${t}</span><span class="num">${n}</span></p>`;
}

export function opcion(t, sel = false, sub = '') {
  const s = sub ? `<span style="display: block; font-size: 13.5px; color: ${MUTED};">${sub}</span>` : '';
  return `<button type="button" role="menuitemradio" aria-checked="${sel ? 'true' : 'false'}`
    + `" style="width: 100%; min-height: 48px; display: flex; align-items: center; gap: 10px; border: 0; border-bottom: 1px solid ${RULE}`
    + `; background: transparent; color: ${INK}; text-align: left; padding: 6px 0;"><span style="flex: 1;"><span style="font-weight: ${sel ? 700 : 550};">`
    + `${t}</span>${s}</span>${sel ? ic('check', 20, ACC) : ''}</button>`;
}

export function wa_btn(label = 'Mandar por WhatsApp') {
  return `<button type="button" aria-label="${label}" style="width: 44px; height: 44px; border-radius: 10px; border: 1px solid ${FIELD}`
    + `; background: transparent; color: ${INK}; display: grid; place-items: center; flex: none;">${ic('wa', 20)}</button>`;
}

export function tipo_btns(sel = '') {
  const ops = ['Sí es venta', 'Muestra o cortesía', 'Traspaso', 'No es venta'];
  return '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 8px;">' + ops.map((o) => `<button type="button" ${(o === sel) ? 'aria-pressed="true" ' : ''}style="min-height: 44px; padding: 0 12px; border-radius: 10px; border: 1px solid `
    + `${(o === sel) ? INK : FIELD}; background: ${(o === sel) ? INK : 'transparent'}; color: ${(o === sel) ? '#f6f4ee' : INK}`
    + `; font-weight: 650; font-size: 14.5px;">${o}</button>`).join('') + '</div>';
}
