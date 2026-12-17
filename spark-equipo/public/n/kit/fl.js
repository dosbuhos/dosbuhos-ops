// Written by diseno/kit/convierte.py from diseno/kit/fl.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import { ACC, ACCT, AMB, AMBT, BAND, BANDMUTED, BANDTXT, CARD, GRN, GRNT, GROUND, ICONS, INK, MUTED, RED, REDT, ROSE, RULE, SERIF, TOP, btn, chip, ic, icon_btn, logo, serif_h1 } from './lib.js';

Object.assign(ICONS, { menu: 'M4 7h16M4 12h16M4 17h16', plan: 'M9 11.5l2.2 2.2L15.5 9.4M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z', nowifi: 'M4 4l16 16M8.5 12.8a5.5 5.5 0 0 1 3-1.2M5 9.4a11 11 0 0 1 3.4-2.2M12 7a11 11 0 0 1 7 2.4M14.6 11.9a5.5 5.5 0 0 1 1 .9M12 17h.01' });

export const BR = '#5c5b57';

export const GRNL = '#c5dcc2';

export const REDL = '#e3c6bd';

export const AMBL = '#e8d3a8';

export const CHEV = '#8d877b';

export const BCHEV = '#aaa59a';

export const FIELD = '#b9b2a4';

export const TPL = '<!doctype html>\n<html lang="es">\n<head>\n<meta charset="utf-8">\n<title>%(title)s</title>\n<script src="./support.js"></script>\n</head>\n<body>\n<x-dc>\n<helmet>\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&amp;family=Bodoni+Moda:opsz,wght@6..96,400..900&amp;display=swap">\n<style>\nbody{margin:0}\n*{box-sizing:border-box}\nh1,h2,h3,p,ul,ol{margin:0}\nbutton{font:inherit;cursor:pointer}\na{color:%(acc)s}a:hover{color:#5a1626}\nsvg{flex:none}\n.num{font-variant-numeric:tabular-nums}\n::placeholder{color:#655f56;opacity:1}\n</style>\n</helmet>\n<div style="%(root)s">\n%(body)s\n</div>\n</x-dc>\n<script type="text/x-dc" data-dc-script data-props=\'{"$preview":{"width":%(w)s,"height":__PH__}}\'>\nclass Component extends DCLogic {\nrenderVals() {\nreturn {};\n}\n}\n</script>\n</body>\n</html>\n';

export const BASE = `font-family: Archivo, 'Helvetica Neue', Arial, sans-serif; font-size: 15px; line-height: 1.45; color: ${INK}; background: ${GROUND}`
    + `; font-variation-settings: 'wdth' 100; -webkit-font-smoothing: antialiased;`;

export function ddoc(title, body, w = 1366) {
  const root = BASE + ' width: 100%; min-height: 100%;';
  return py.mod(TPL, { title: title, acc: ACC, root: root, body: body, w: w });
}

export function sbar(pct, pace = null, color = ACC, track = RULE, h = 6, pace_color = INK) {
  const p = (pace != null) ? `<span style="position: absolute; left: ${pace}%; top: -3px; bottom: -3px; width: 2px; background: ${pace_color};"></span>` : '';
  return `<span style="display: block; position: relative; height: ${h}px; border-radius: 3px; background: ${track};"><span style="display: block; width: `
    + `${Math.min(pct, 100)}%; height: 100%; border-radius: 3px; background: ${color};"></span>${p}</span>`;
}

export function p_top(buzon = 1) {
  const right = icon_btn('search', 'Buscar cuenta o material') + icon_btn('bell', 'Buzón', buzon) + icon_btn('menu', 'Más secciones');
  return `<header style="background: ${TOP}; color: ${BANDTXT}`
    + `; display: flex; align-items: center; justify-content: space-between; min-height: 56px; padding: 0 4px 0 16px;">${logo(21)}`
    + `<div style="display: flex; align-items: center;">${right}</div></header>`;
}

export function p_nav(active, role = 'rep') {
  const items = [['Inicio', 'home'], ['Cuentas', 'users'], ['Ventas', 'chart'], (role === 'rep') ? ['Recursos', 'doc'] : ['Plan', 'plan']];
  const out = items.map(([n, i]) => `<a href="#" ${(n === active) ? 'aria-current="page" ' : ''}`
    + `style="flex: 1; min-height: 56px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; color: `
    + `${(n === active) ? ACC : MUTED}; font-size: 12.5px; font-weight: ${(n === active) ? 700 : 550}; text-decoration: none;">${ic(i, 22)}${n}</a>`).join('');
  return `<nav aria-label="Secciones" style="display: flex; background: ${GROUND}; border-top: 1px solid ${RULE}; padding: 4px 6px 10px;">${out}</nav>`;
}

export function p_foot(active, role = 'rep', fab = true) {
  let f;
  f = '';
  if (fab) {
    f = `<div style="display: flex; justify-content: flex-end; padding: 0 16px 10px; pointer-events: none;"><button type="button" aria-label="Registrar" style="pointer-events: auto; width: 56px; height: 56px; border-radius: 50%; border: 0; background: `
    + `${ACC}; color: #fff; display: grid; place-items: center; box-shadow: 0 4px 14px rgba(38,31,26,.28);">${ic('plus', 26, '#fff', 2.2)}</button></div>`;
  }
  return `<div style="margin-top: auto; position: sticky; bottom: 0; padding-top: 14px;">${f}${p_nav(active, role)}</div>`;
}

export function p_band(parts = [], pb = 4) {
  return `<section style="background: ${BAND}; color: ${BANDTXT}; padding: 12px 16px ${pb}px; display: flex; flex-direction: column; gap: 10px;">`
    + `${parts.join('')}</section>`;
}

export function p_title(text, kicker = '', right = '', size = 27) {
  const k = kicker ? `<p style="font-size: 14px; color: ${BANDMUTED};">${kicker}</p>` : '';
  return `<div style="display: flex; justify-content: space-between; align-items: flex-end; gap: 8px;"><div style="min-width: 0;">${k}${serif_h1(text, size)}`
    + `</div>${right}</div>`;
}

export function p_tabs(items, active) {
  const out = items.map((t) => `<button type="button" ${(t === active) ? 'aria-current="page" ' : ''}`
    + `style="flex: none; min-height: 44px; min-width: 44px; padding: 0 1px; border: 0; border-bottom: 3px solid ${(t === active) ? BANDTXT : 'transparent'}`
    + `; background: transparent; color: ${(t === active) ? BANDTXT : '#b9b2a4'}; font-weight: ${(t === active) ? 700 : 550}`
    + `; font-size: 14.5px; font-variation-settings: 'wdth' 88; white-space: nowrap;">${t}</button>`).join('');
  return `<div><nav class="pestanas" style="display: flex; gap: 22px; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch;">${out}`
    + `</nav><div style="border-top: 1px solid ${BR};"></div></div>`;
}

export function p_stats(rows, flush = true) {
  return `<div style="margin-top: ${flush ? '-10px' : '0'};">${rows}</div>`;
}

export function p_stat(label, value, sub = '', pct = null, pace = null, tone = null, first = false) {
  const col = { r: '#f2a493', a: '#e8c37a', g: '#9fd0a8', null: BANDTXT }[tone];
  const b = (pct != null) ? `<span style="display: block; margin-top: 8px;">${sbar(pct, pace, ROSE, BR, 5, BANDTXT)}</span>` : '';
  const s = sub ? `<span style="display: block; font-size: 13.5px; color: ${BANDMUTED}; margin-top: 5px; line-height: 1.35;">${sub}</span>` : '';
  return `<button type="button" style="display: block; width: 100%; text-align: left; border: 0; border-top: ${first ? '0' : '1px solid ' + BR}`
    + `; background: transparent; color: ${BANDTXT}`
    + `; padding: 10px 0 11px; min-height: 48px;"><span style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;"><span style="font-size: 14px; color: `
    + `${BANDMUTED}; font-weight: 600;">${label}`
    + `</span><span style="display: inline-flex; align-items: center; gap: 2px; white-space: nowrap;"><span class="num" style="font-size: 20px; font-weight: 700; line-height: 1.1; color: `
    + `${col};">${value}</span>${ic('right', 16, BCHEV)}</span></span>${b}${s}</button>`;
}

export function p_hero(label, value, sub = '') {
  return `<div><p style="font-size: 13.5px; color: ${BANDMUTED}; font-weight: 600;">${label}`
    + `</p><p class="num" style="font-size: 42px; font-weight: 700; line-height: 1.05; letter-spacing: -0.015em;">${value}</p>` + (sub ? `<p style="font-size: 14px; color: ${BANDMUTED}; margin-top: 3px;">${sub}</p>` : '') + '</div>';
}

export function p_h2(text, right = '') {
  return `<div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 36px;"><h2 style="font-size: 17px; font-weight: 700; display: flex; align-items: center; gap: 8px;">`
    + `${text}</h2>${right}</div>`;
}

export function p_count(t) {
  return `<span class="num" style="color: ${MUTED}; font-size: 14px;">${t}</span>`;
}

export function p_link(t) {
  return `<a href="#" style="display: inline-flex; align-items: center; justify-content: flex-end; min-height: 44px; min-width: 44px; font-weight: 650;">${t}`
    + `</a>`;
}

export function p_sec(title, right = '', body = '', top = 18) {
  return `<section style="padding: ${top}px 16px 0;">${p_h2(title, right)}<div>${body}</div></section>`;
}

export function p_row(title, sub = '', right = '', line = true, extra = '', rule = RULE) {
  return `<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: ${line ? '1px solid ' + rule : '0'}`
    + `; background: transparent; color: ${INK}`
    + `; padding: 11px 0; display: flex; align-items: flex-start; gap: 10px; min-height: 56px;"><span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; align-items: flex-start;"><span style="font-weight: 700; font-size: 15.5px; line-height: 1.3;">`
    + `${title}</span>` + (sub ? `<span style="color: ${MUTED}; font-size: 14px; line-height: 1.38;">${sub}</span>` : '') + extra + `</span><span style="display: flex; align-items: center; gap: 2px; padding-top: 1px;">${right}${ic('right', 18, CHEV)}</span></button>`;
}

export function p_block(title, n, rows, kind = 'r', note = '') {
  const [bg, bd] = (kind === 'r') ? [REDT, REDL] : [AMBT, AMBL];
  const nt = note ? `<p style="font-size: 13.5px; color: ${MUTED}; margin-top: 2px;">${note}</p>` : '';
  return `<section style="margin: 16px 16px 0; border: 1px solid ${bd}; background: ${bg}`
    + `; border-radius: 12px; padding: 10px 14px 2px;"><h2 style="font-size: 16px; font-weight: 700; display: flex; align-items: center; gap: 8px;">${title} `
    + `${chip(String(n), kind)}</h2>${nt}${rows}</section>`;
}

export function p_check(t, sub, due, k = 'n', p = 'Normal', tags = '', line = true, rule = RULE, key = '') {
  const dk = key ? ` data-k="${key}"` : '';
  const ring = (p === 'Alta') ? ACC : '#8d877b';
  const pr = (p === 'Alta') ? chip('Alta', 'acc') : (p === 'Baja') ? chip('Baja', 'n') : '';
  return `<div${dk} style="display: flex; align-items: flex-start; gap: 6px; border-bottom: ${line ? '1px solid ' + rule : '0'}`
    + `; padding: 8px 0;"><button type="button" aria-label="Marcar hecha: ${t}`
    + `" style="width: 44px; height: 44px; margin: -4px 0 0 -10px; border: 0; background: transparent; display: grid; place-items: center; flex: none;"><span style="width: 24px; height: 24px; border-radius: 50%; border: 2px solid `
    + `${ring}`
    + `; display: block;"></span></button><button type="button" style="flex: 1; min-width: 0; border: 0; background: transparent; text-align: left; padding: 4px 0 2px; color: `
    + `${INK}; min-height: 44px;"><span style="display: block; font-weight: 650; font-size: 15.5px; line-height: 1.3;">${t}</span>` + (sub ? `<span style="display: block; font-size: 13.5px; color: ${MUTED}; margin-top: 2px;">${sub}</span>` : '') + `<span style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px;">${pr}${chip(due, k)}${tags}</span></button></div>`;
}

export function p_chips(items, active, pad = '14px 16px 2px') {
  let c, cc, cn, cur, l, n, quien;
  cur = items[0][0];
  cn = items[0][1];
  cc = items[0][2];
  quien = false;
  for ([l, n, c] of items) {
    if (l === active) {
      cur = l;
      cn = n;
      cc = c;
    }
    if (['Equipo', 'José Luis', 'Carlos', 'Daniel'].includes(l)) {
      quien = true;
    }
  }
  const cap = quien ? 'Persona' : 'Mostrar';
  const opts = items.map(([l, n, c]) => `<button type="button" ${(l === active) ? 'aria-pressed="true" ' : ''}`
    + `style="width: 100%; min-height: 52px; display: flex; align-items: center; gap: 10px; border: 0; border-bottom: 1px solid ${RULE}`
    + `; background: transparent; color: ${INK}; font-size: 16px; font-weight: ${(l === active) ? 700 : 550}`
    + `; text-align: left; padding: 0 2px;"><span style="flex: 1;">${l}</span><span class="num" style="font-size: 14px; font-weight: 700; color: ${c};">${n}`
    + `</span><span style="width: 20px; display: inline-flex;">${(l === active) ? ic('check', 18) : ''}</span></button>`).join('');
  const hoja = `<div data-filtro-hoja style="display: none; position: fixed; inset: 0; z-index: 60; background: rgba(28,26,24,.45); align-items: flex-end;"><div role="dialog" aria-label="`
    + `${cap}" style="width: 100%; max-height: 80vh; overflow: auto; background: ${GROUND}`
    + `; border-radius: 18px 18px 0 0; padding: 6px 16px 28px;"><div style="display: flex; align-items: center; justify-content: space-between; min-height: 52px;"><p style="font-size: 18px; font-weight: 700;">`
    + `${cap}</p><button type="button" data-filtro-cierra aria-label="Cerrar" style="width: 44px; height: 44px; border: 0; background: transparent; color: `
    + `${INK}; display: grid; place-items: center;">${ic('x', 20)}</button></div><div>${opts}</div></div></div>`;
  const abre = `<button type="button" data-filtro-abre aria-haspopup="dialog" style="width: 100%; min-height: 44px; display: flex; align-items: center; gap: 8px; padding: 0 12px; border: 1px solid #c9c2b2; border-radius: 10px; background: transparent; color: `
    + `${INK}; font-size: 15px; text-align: left;"><span style="color: ${MUTED};">${cap}:</span><b style="font-weight: 650;">${cur}`
    + `</b><span class="num" style="font-size: 13px; font-weight: 700; color: ${cc};">${cn}</span><span style="flex: 1;"></span>${ic('down', 18)}</button>`;
  return `<div data-filtro style="padding: ${pad};">${abre}${hoja}</div>`;
}

export function d_filtro(cap, labels, active) {
  const opts = labels.map((l) => `<button type="button" style="width: 100%; min-height: 44px; display: flex; align-items: center; gap: 10px; border: 0; border-bottom: 1px solid ${RULE}`
    + `; background: transparent; color: ${INK}; font-size: 15px; font-weight: ${(l === active) ? 700 : 550}`
    + `; text-align: left; padding: 0 2px;"><span style="flex: 1;">${l}</span><span style="width: 20px; display: inline-flex;">`
    + `${(l === active) ? ic('check', 18) : ''}</span></button>`).join('');
  const hoja = `<div data-filtro-hoja style="display: none; position: fixed; inset: 0; z-index: 60; background: rgba(28,26,24,.45); align-items: center; justify-content: center; padding: 24px;"><div role="dialog" aria-label="`
    + `${cap}" style="width: min(420px, 100%); max-height: 80vh; overflow: auto; background: ${GROUND}`
    + `; border-radius: 18px; padding: 6px 18px 18px;"><div style="display: flex; align-items: center; justify-content: space-between; min-height: 52px;"><p style="font-size: 18px; font-weight: 700;">`
    + `${cap}</p><button type="button" data-filtro-cierra aria-label="Cerrar" style="width: 44px; height: 44px; border: 0; background: transparent; color: `
    + `${INK}; display: grid; place-items: center;">${ic('x', 20)}</button></div><div>${opts}</div></div></div>`;
  const abre = `<button type="button" data-filtro-abre aria-haspopup="dialog" style="min-height: 40px; display: inline-flex; align-items: center; gap: 8px; padding: 0 12px; border: 1px solid #c9c2b2; border-radius: 10px; background: transparent; color: `
    + `${INK}; font-size: 14.5px;"><span style="color: ${MUTED};">${cap}:</span><b style="font-weight: 650;">${active}</b>${ic('down', 16)}</button>`;
  return `<div data-filtro style="margin-bottom: 10px;">${abre}${hoja}</div>`;
}

export function p_hint(t) {
  return `<p style="font-size: 13.5px; color: ${MUTED}; padding: 8px 16px 0;">${t}</p>`;
}

export function p_yr(label, value, sub = '', pct = null, pace = null, tone = null, line = true) {
  const col = { g: GRN, r: RED, null: INK }[tone];
  const b = (pct != null) ? `<span style="display: block; margin-top: 8px;">${sbar(pct, pace, ACC, RULE, 6, INK)}</span>` : '';
  const s = sub ? `<span style="display: block; font-size: 13.5px; color: ${MUTED}; margin-top: 5px; line-height: 1.35;">${sub}</span>` : '';
  return `<button type="button" style="display: block; width: 100%; text-align: left; border: 0; border-bottom: ${line ? '1px solid ' + RULE : '0'}`
    + `; background: transparent; color: ${INK}`
    + `; padding: 11px 0 12px; min-height: 56px;"><span style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;"><span style="font-size: 14px; color: `
    + `${MUTED}; font-weight: 600;">${label}`
    + `</span><span style="display: inline-flex; align-items: center; gap: 2px; white-space: nowrap;"><span class="num" style="font-size: 18px; font-weight: 700; line-height: 1.1; color: `
    + `${col};">${value}</span>${ic('right', 16, CHEV)}</span></span>${b}${s}</button>`;
}

export function p_kv(k, v, sub = '', line = true, sub_color = MUTED) {
  const s = sub ? `<span style="display: block; font-size: 13px; color: ${sub_color}; font-weight: ${(sub_color !== MUTED) ? 650 : 400};">${sub}</span>` : '';
  return `<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 9px 0; border-bottom: `
    + `${line ? '1px solid ' + RULE : '0'};"><span style="font-size: 14px; color: ${MUTED};">${k}</span><span style="text-align: right; font-weight: 650;">`
    + `${v}${s}</span></div>`;
}

export function p_sheet(label, inner, under = 64) {
  return `<div style="background: rgba(28,26,24,.55); flex: 1; display: flex; flex-direction: column;"><div aria-hidden="true" style="height: ${under}`
    + `px;"></div><section role="dialog" aria-label="${label}" style="background: ${GROUND}`
    + `; border-radius: 18px 18px 0 0; flex: 1; display: flex; flex-direction: column;"><div style="display: flex; justify-content: center; padding-top: 8px;"><span style="width: 40px; height: 5px; border-radius: 3px; background: #c9c2b2;"></span></div>`
    + `${inner}</section></div>`;
}

export function sheet_head(kicker, title, sub = '', size = 24) {
  const k = kicker ? `<p style="font-size: 13px; color: ${MUTED}; font-weight: 650;">${kicker}</p>` : '';
  const s = sub ? `<p style="font-size: 14px; color: ${MUTED}; margin-top: 3px;">${sub}</p>` : '';
  return `<div style="padding: 4px 4px 0 16px; display: flex; align-items: flex-start; gap: 8px;"><div style="flex: 1; min-width: 0; padding-top: 8px;">${k}`
    + `<h1 style="font-family: ${SERIF}; font-weight: 500; font-size: ${size}px; line-height: 1.15;">${title}</h1>${s}</div>`
    + `${icon_btn('x', 'Cerrar', undefined, INK)}</div>`;
}

export function p_bars(rows, total, fmt = '${:,}', w1 = 104, w3 = 72) {
  return '<div style="display: flex; flex-direction: column; gap: 10px;">' + rows.map(([a, v]) => `<div style="display: grid; grid-template-columns: ${w1}px 1fr ${w3}px; align-items: center; gap: 10px; font-size: 14px;"><span style="color: ${MUTED}`
    + `;">${a}</span>${sbar(py.round(v / total * 100), undefined, ACC, undefined, 10)}<span class="num" style="text-align: right; font-weight: 650;">`
    + `${py.format(fmt, v)}</span></div>`).join('') + '</div>';
}

export const NAV = ['Inicio', 'Cuentas', 'Prospectos', 'Ventas', 'Plan', 'Recursos'];

export function d_top(active, buzon = 4, quien = 'Eric · Dirección') {
  const nav = NAV.map((n) => `<a href="#" ${(n === active) ? 'aria-current="page" ' : ''}`
    + `style="min-height: 60px; display: inline-flex; align-items: center; padding: 0 2px; border-bottom: 3px solid `
    + `${(n === active) ? BANDTXT : 'transparent'}; color: ${(n === active) ? BANDTXT : '#b9b2a4'}; font-weight: ${(n === active) ? 700 : 550}`
    + `; text-decoration: none; white-space: nowrap;">${n}</a>`).join('');
  const ini = quien.split(' · ')[0].split(' ').slice(0, 2).filter((w) => w).map((w) => w[0]).join('').toUpperCase();
  const cuenta = `<button type="button" aria-label="Cuenta: ${quien}" title="${quien}`
    + `" style="width: 44px; height: 44px; border: 0; background: transparent; display: grid; place-items: center; border-radius: 10px;"><span style="width: 34px; height: 34px; border-radius: 50%; border: 1px solid #6b6862; color: `
    + `${BANDTXT}; font-size: 13.5px; font-weight: 700; display: grid; place-items: center;">${ini}</span></button>`;
  return `<header style="background: ${TOP}; color: ${BANDTXT}`
    + `; display: flex; align-items: center; flex-wrap: wrap; gap: 8px 28px; padding: 0 24px; min-height: 60px;">${logo(22)}`
    + `<nav style="display: flex; gap: 22px; flex: 1; overflow-x: auto;">${nav}</nav><div style="display: flex; align-items: center; gap: 6px;">`
    + `${icon_btn('search', 'Buscar cuenta o material')}${icon_btn('bell', 'Buzón', buzon)}${cuenta}`
    + `<button type="button" style="min-height: 44px; margin-left: 6px; padding: 0 14px; border-radius: 10px; border: 0; background: ${ACC}`
    + `; color: #fff; font-weight: 650; display: inline-flex; align-items: center; gap: 6px;">${ic('plus', 18)}Registrar</button></div></header>`;
}

export function d_stat(label, value, sub, pct = null, pace = null, color = ROSE, link = null, tone = null) {
  const col = { r: '#f2a493', a: '#e8c37a', g: '#9fd0a8', null: BANDTXT }[tone];
  const b = (pct != null) ? `<span style="display: block;">${sbar(pct, pace, color, BR, 6, BANDTXT)}</span>` : '';
  return `<button type="button" style="text-align: left; border: 0; background: transparent; color: ${BANDTXT}`
    + `; padding: 0; display: flex; flex-direction: column; gap: 6px; min-width: 0; width: 100%;"><span style="font-size: 13px; color: ${BANDMUTED}`
    + `; font-weight: 600; display: inline-flex; align-items: center; gap: 3px;">${label}${ic('right', 14, BCHEV)}`
    + `</span><span class="num" style="font-size: 30px; font-weight: 700; line-height: 1.05; letter-spacing: -0.01em; color: ${col};">${value}</span>${b}`
    + `<span style="font-size: 13.5px; color: ${BANDMUTED}; line-height: 1.4;">${sub}</span></button>`;
}

export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export function mes_bars(vals, what = 'Clientes nuevos por mes en 2026', dark = true, h = 26) {
  const mx_ = Math.max(...vals) || 1;
  const [fg, mu, col, base] = dark ? [BANDTXT, BANDMUTED, ROSE, BR] : [INK, MUTED, ACC, RULE];
  const said = py.enumerate(vals).filter(([i, v]) => v).map(([i, v]) => `${MESES[i]} ${v}`).join(', ') || 'ninguno';
  const cols = vals.map((v, i) => `<span style="display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 3px; min-width: 0;"><span class="num" style="font-size: 12px; font-weight: 700; color: `
    + `${fg}; line-height: 1; visibility: ${v ? 'visible' : 'hidden'};">${v}</span><span style="width: 100%; max-width: 12px; height: `
    + `${Math.max(2, py.round(v / mx_ * h))}px; border-radius: 2px 2px 0 0; background: ${v ? col : base};"></span><span style="font-size: 12px; color: ${mu}`
    + `; line-height: 1;">${MESES[i][0].toUpperCase()}</span></span>`).join('');
  return `<span role="img" aria-label="${what}: ${said}`
    + `." style="display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 4px; align-items: end; height: ${h + 32}px;">${cols}</span>`;
}

export function p_stat_x(label, value, sub, extra, first = false) {
  return `<button type="button" style="display: block; width: 100%; text-align: left; border: 0; border-top: ${first ? '0' : '1px solid ' + BR}`
    + `; background: transparent; color: ${BANDTXT}`
    + `; padding: 10px 0 11px; min-height: 48px;"><span style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;"><span style="font-size: 14px; color: `
    + `${BANDMUTED}; font-weight: 600;">${label}`
    + `</span><span style="display: inline-flex; align-items: center; gap: 2px; white-space: nowrap;"><span class="num" style="font-size: 20px; font-weight: 700; line-height: 1.1;">`
    + `${value}</span>${ic('right', 16, BCHEV)}</span></span><span style="display: block; font-size: 13.5px; color: ${BANDMUTED}`
    + `; margin-top: 5px; line-height: 1.35;">${sub}</span><span style="display: block; margin-top: 8px;">${extra}</span></button>`;
}

export function d_stat_chart(label, value, chart, sub) {
  return `<button type="button" style="text-align: left; border: 0; background: transparent; color: ${BANDTXT}`
    + `; padding: 0; display: flex; flex-direction: column; gap: 6px; min-width: 0; width: 100%;"><span style="font-size: 13px; color: ${BANDMUTED}`
    + `; font-weight: 600; display: inline-flex; align-items: center; gap: 3px;">${label}${ic('right', 14, BCHEV)}`
    + `</span><span style="display: flex; align-items: flex-start; gap: 16px;"><span class="num" style="font-size: 30px; font-weight: 700; line-height: 1.05; letter-spacing: -0.01em;">`
    + `${value}</span><span style="flex: 1; min-width: 0; max-width: 200px; margin-top: -8px;">${chart}</span></span><span style="font-size: 13.5px; color: `
    + `${BANDMUTED}; line-height: 1.4;">${sub}</span></button>`;
}

export function p_seg(items, active) {
  return '<div role="group" aria-label="Vista" style="display: flex; padding: 3px; border-radius: 12px; border: 1px solid #b9b2a4; margin-top: 4px;">' + items.map((t) => `<button type="button" ${(t === active) ? 'aria-pressed="true" ' : ''}style="flex: 1 1 0; min-height: 44px; border: 0; border-radius: 9px; background: `
    + `${(t === active) ? INK : 'transparent'}; color: ${(t === active) ? '#f6f4ee' : INK}; font-weight: 650; font-size: 15px;">${t}</button>`).join('') + '</div>';
}

export const NOTAS = { ruta: 'notas/tarea', k: '3', titulo: 'Notas', filas: [{ quien: 'José Luis', cuando: 'Hoy, 11:40', texto: 'Propuesta para Nube Baja: Chenin, Rosado, Tempranillo Crianza y Aglianico.<br>Por copa a $190 los dos primeros.' }, { quien: 'Eric', cuando: 'Ayer, 18:05', texto: 'Que Diane la revise antes de mandarla.' }], valor: '', placeholder: 'Escribe una nota o pega la respuesta', boton: 'Guardar nota', error: '', vacio: '', tel: true };

export function notas_bloque(N = NOTAS) {
  let filasV, hall, info, segs;
  const F = N['filas'];
  const S = py.o((N['segs'] ?? null), []);
  const I = (N['info'] ?? null);
  info = '';
  if (py.t(I)) {
    filasV = I['vinos'].map((v) => `<div style="padding: 7px 0; border-top: 1px solid ${RULE}; font-size: 14px;"><span style="display: block; font-weight: 650;">${v['vino']}`
    + `</span><span style="display: block; color: ${MUTED}; font-size: 13.5px;">${v['cuanto']} · último: ${v['cuando']}</span></div>`).join('');
    info = `<div style="margin-bottom: 14px;"><p style="font-size: 14px; font-weight: 700;">Vinos que compra <span style="font-weight: 400; color: ${MUTED}`
    + `;">· 12 meses</span></p>` + ((I['vinos'].length > 0) ? filasV : `<p style="font-size: 14px; color: ${py.str(MUTED)}; margin-top: 4px;">${py.str(I['vinosVacio'])}</p>`) + `<p style="font-size: 14px; font-weight: 700; margin-top: 12px;">En su carta</p>` + (I['carta'] ? `<p style="font-size: 14px; margin-top: 2px;">${py.str(I['carta'])}</p>` : `<p style="font-size: 14px; color: ${AMB}; margin-top: 2px;">${I['cartaVacio']}</p>`) + (`<p style="font-size: 14px; margin-top: 12px; padding: 8px 12px; border-radius: 10px; background: ${(I['bodegaTono'] === 'g') ? GRNT : AMBT}; color: `
    + `${(I['bodegaTono'] === 'g') ? GRN : AMB}; font-weight: 600;">${I['bodega']}</p></div>`);
  }
  const Hh = py.o((N['hallado'] ?? null), []);
  hall = '';
  if (Hh.length > 0) {
    hall = `<div style="border: 1px solid ${RULE}; background: ${GROUND}`
    + `; border-radius: 10px; padding: 8px 12px; margin-bottom: 12px;"><p style="font-size: 13px; font-weight: 700;">Encontrado en los correos</p>` + Hh.map((x, i) => `<div style="padding: 8px 0;${(i > 0) ? ' border-top: 1px solid ' + RULE + ';' : ''}"><p style="font-size: 14.5px;"><span style="color: ${MUTED};">`
    + `${x['campo']}:</span> <b>${x['valor']}</b></p><p style="font-size: 12.5px; color: ${MUTED}; margin-top: 2px;">${x['fuente']}`
    + `</p><div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px;"><button type="button" data-sug="${x['k']}`
    + `" data-acc="usar" style="min-height: 40px; padding: 0 14px; border: 0; border-radius: 10px; background: ${INK}`
    + `; color: #f6f4ee; font-weight: 650;">Usar</button><button type="button" data-sug="${x['k']}`
    + `" data-acc="no" style="min-height: 40px; padding: 0 14px; border: 1px solid ${FIELD}; border-radius: 10px; background: transparent; color: ${INK}`
    + `; font-weight: 650;">No es</button></div></div>`).join('') + `<p style="font-size: 12.5px; color: ${MUTED}; margin-top: 2px;">Spark los leyó en los correos de ventas. Revisa antes de usarlos.</p></div>`;
  }
  segs = '';
  if (S.length > 0) {
    segs = `<div style="border: 1px solid ${AMBL}; background: ${AMBT}`
    + `; border-radius: 10px; padding: 8px 12px; margin-bottom: 12px;"><p style="font-size: 13px; font-weight: 700; color: ${AMB};">Seguimiento del CRM</p>` + S.map((x, i) => `<div style="padding: 8px 0;${(i > 0) ? ' border-top: 1px solid ' + AMBL + ';' : ''}`
    + `"><span style="display: block; font-weight: 650; line-height: 1.3;">${x['titulo']}`
    + `</span><span style="display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; margin-top: 6px;"><button type="button" data-seg-hecho="`
    + `${x['k']}" style="min-height: 40px; padding: 0 12px; border: 1px solid ${FIELD}; border-radius: 10px; background: ${GROUND}; color: ${INK}`
    + `; font-weight: 650;">Hecho</button><span style="font-size: 13px; color: ${MUTED};">${x['sub']}</span></span></div>`).join('') + `<p style="font-size: 12.5px; color: ${MUTED}; margin-top: 2px;">Escribe abajo qué pasó y toca Hecho: queda como su respuesta.</p></div>`;
  }
  const lista = F.map((x) => `<li style="padding: 10px 0; border-top: 1px solid ${RULE};"><p style="font-size: 13px; color: ${MUTED}; font-weight: 650;">${x['quien']} · `
    + `${x['cuando']}</p><p style="font-size: 14.5px; margin-top: 2px; overflow-wrap: anywhere;">${x['texto']}</p></li>`).join('');
  return `<section data-notas="${N['ruta']}" data-nk="${N['k']}" style="${N['tel'] ? 'padding: 14px 16px 0;' : ''}">` + info + hall + segs + `<div style="display: flex; justify-content: space-between; align-items: baseline;"><p style="font-size: 14px; font-weight: 700;">${N['titulo']}</p>` + (F.length ? `<span class="num" style="font-size: 13.5px; color: ${MUTED};">${F.length}</span>` : '') + (`</div><textarea data-nota rows="3" placeholder="${N['placeholder']}" style="width: 100%; margin-top: 8px; border: 1px solid ${FIELD}`
    + `; border-radius: 10px; background: ${GROUND}; padding: 10px 12px; font: inherit; color: ${INK}; resize: vertical;">${N['valor']}</textarea>`) + (N['error'] ? `<p role="alert" style="font-size: 13px; color: ${RED}; margin-top: 6px;">${N['error']}</p>` : '') + `<div style="display: flex; margin-top: 8px;">${btn(N['boton'], 'check', 'sec', true, 44)}</div>` + (F.length ? `<ul style="list-style: none; padding: 0; margin: 10px 0 0;">${lista}</ul>` : N['vacio'] ? `<p style="font-size: 14px; color: ${MUTED}; margin-top: 8px;">${N['vacio']}</p>` : '') + '</section>';
}

export const SERV = '#1a7fa8';

export const PROSP = '#8a8a24';

export const MEZCLA = { tel: true, titulo: 'Prospección vs servicio · diciembre', nota: 'Contactos del CRM según su actividad. Noviembre: 21% prospección.', filas: [{ quien: 'Equipo', n: '58 contactos', p: 22, s: 78, pn: 13, sn: 45 }, { quien: 'José Luis', n: '31 contactos', p: 16, s: 84, pn: 5, sn: 26 }] };

export function mezcla_bloque(M = MEZCLA) {
  let barra, filas;
  const ley = `<span style="display: inline-flex; align-items: center; gap: 6px;"><span style="width: 10px; height: 10px; border-radius: 2px; background: ${PROSP}`
    + `;"></span>Prospección</span><span style="display: inline-flex; align-items: center; gap: 6px;"><span style="width: 10px; height: 10px; border-radius: 2px; background: `
    + `${SERV};"></span>Servicio</span>`;
  filas = '';
  for (const [i, f] of py.enumerate(M['filas'])) {
    barra = '';
    if (f['p'] > 0) {
      barra += `<span title="Prospección ${f['p']}%" style="width: ${f['p']}%; background: ${PROSP}; border-radius: 4px 0 0 4px;`
    + `${(f['s'] === 0) ? ' border-radius: 4px;' : ''}"></span>`;
    }
    if (f['s'] > 0) {
      barra += `<span title="Servicio ${f['s']}%" style="flex: 1; background: ${SERV}; border-radius: 0 4px 4px 0;${(f['p'] === 0) ? ' border-radius: 4px;' : ''}`
    + `"></span>`;
    }
    if ((f['p'] === 0) && (f['s'] === 0)) {
      barra = `<span style="flex: 1; background: ${RULE}; border-radius: 4px;"></span>`;
    }
    if (!M['tel']) {
      filas += `<div style="display: grid; grid-template-columns: 110px 1fr 330px; gap: 14px; align-items: center; padding: 7px 0;`
    + `${(i > 0) ? ' border-top: 1px solid ' + RULE + ';' : ''}"><b style="font-size: 14.5px; font-weight: ${(i === 0) ? 750 : 650};">${f['quien']}`
    + `</b><div style="display: flex; gap: 2px; height: ${(i === 0) ? 12 : 8}px;">${barra}</div><p style="font-size: 13.5px;"><b class="num">${f['p']}`
    + `%</b> prospección (${f['pn']}) · <b class="num">${f['s']}%</b> servicio (${f['sn']}) <span style="color: ${MUTED};">· ${f['n']}</span></p></div>`;
      continue;
    }
    filas += `<div style="padding: 9px 0;${(i > 0) ? ' border-top: 1px solid ' + RULE + ';' : ''}`
    + `"><div style="display: flex; justify-content: space-between; gap: 10px; font-size: 14.5px;"><b style="font-weight: ${(i === 0) ? 750 : 650};">`
    + `${f['quien']}</b><span style="color: ${MUTED}; font-size: 13.5px;">${f['n']}</span></div><div style="display: flex; gap: 2px; height: `
    + `${(i === 0) ? 12 : 8}px; margin-top: 6px;">${barra}</div><p style="font-size: 13.5px; margin-top: 5px;"><b class="num">${f['p']}%</b> prospección (`
    + `${f['pn']}) · <b class="num">${f['s']}%</b> servicio (${f['sn']})</p></div>`;
  }
  return `<section data-mezcla style="margin: ${M['tel'] ? '14px 16px 0' : '0 0 14px'}; border: 1px solid ${RULE}; background: ${CARD}`
    + `; border-radius: 12px; padding: 10px 14px 6px;"><h2 style="font-size: 16.5px; font-weight: 700;">${M['titulo']}`
    + `</h2><p style="display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 13px; color: ${MUTED}; margin-top: 4px;">${ley}</p>${filas}`
    + `<p style="font-size: 13px; color: ${MUTED}; padding: 4px 0 6px;">${M['nota']}</p></section>`;
}

export const CLIENTES = { tel: true, titulo: 'Clientes · últimos 90 días', nota: 'Recompra: de los clientes que pidieron entre 90 y 180 días atrás, cuántos volvieron a pedir. Hace un mes: 64%.', filas: [{ quien: 'Equipo', rec: 58, rect: '29 de 50 volvieron a pedir', nuevos: 6, perdidos: 21, neto: '−15', tono: 'r' }, { quien: 'Carlos', rec: 70, rect: '14 de 20 volvieron a pedir', nuevos: 3, perdidos: 6, neto: '−3', tono: 'r' }] };

export function clientes_bloque(K = CLIENTES) {
  let bar, corto, filas, linea, neto, nv, pd, rec;
  filas = '';
  for (const [i, f] of py.enumerate(K['filas'])) {
    bar = (f['rec'] != null) ? `<div style="display: flex; height: ${(i === 0) ? 12 : 8}px; background: ${RULE}; border-radius: 4px;"><span style="width: ${f['rec']}%; background: `
    + `${SERV}; border-radius: 4px;"></span></div>` : `<p style="font-size: 13.5px; color: ${MUTED};">Sin clientes que comparar.</p>`;
    rec = (f['rec'] != null) ? `<b class="num">${f['rec']}%</b> recompra <span style="color: ${MUTED};">· ${f['rect']}</span>` : '';
    nv = `${f['nuevos']} ${(f['nuevos'] === 1) ? 'nuevo' : 'nuevos'}`;
    pd = `${f['perdidos']} ${(f['perdidos'] === 1) ? 'perdido' : 'perdidos'}`;
    neto = ((f['nuevos'] > 0) ? `<span style="color: ${GRN}; font-weight: 700;">+${nv}</span>` : `<span style="color: ${py.str(MUTED)};">${py.str(nv)}</span>`) + ' · ' + ((f['perdidos'] > 0) ? `<span style="color: ${RED}; font-weight: 700;">−${pd}</span>` : `<span style="color: ${py.str(MUTED)};">${py.str(pd)}</span>`) + ` · <b style="color: ${(f['tono'] === 'g') ? GRN : (f['tono'] === 'r') ? RED : INK};">neto ${f['neto']}</b>`;
    linea = (i > 0) ? `border-top: 1px solid ${RULE};` : '';
    if (!K['tel']) {
      filas += `<div style="display: grid; grid-template-columns: 110px 1fr 300px; gap: 14px; align-items: center; padding: 7px 0; ${linea}`
    + `"><b style="font-size: 14.5px; font-weight: ${(i === 0) ? 750 : 650};">${f['quien']}</b><div><div>${bar}`
    + `</div><p style="font-size: 13.5px; margin-top: 4px;">${rec}</p></div><p style="font-size: 13.5px;">${neto}</p></div>`;
      continue;
    }
    if (i > 0) {
      corto = (f['rec'] != null) ? `<b class="num">${f['rec']}%</b> recompra · ` : '';
      filas += `<div style="padding: 8px 0; ${linea}"><b style="font-size: 14.5px; font-weight: 650;">${f['quien']}</b>` + ((f['rec'] != null) ? `<div style="margin-top: 5px;">${bar}</div>` : '') + `<p style="font-size: 13.5px; margin-top: 4px;">${corto}${neto}</p></div>`;
      continue;
    }
    filas += `<div style="padding: 9px 0; ${linea}"><b style="font-size: 14.5px; font-weight: 750;">${f['quien']}</b><div style="margin-top: 6px;">${bar}`
    + `</div><p style="font-size: 13.5px; margin-top: 5px;">${rec}</p><p style="font-size: 13.5px; margin-top: 3px;">${neto}</p></div>`;
  }
  return `<section data-clientes style="margin: ${K['tel'] ? '14px 16px 0' : '0 0 14px'}; border: 1px solid ${RULE}; background: ${CARD}`
    + `; border-radius: 12px; padding: 10px 14px 6px;"><h2 style="font-size: 16.5px; font-weight: 700;">${K['titulo']}</h2>${filas}`
    + `<p style="font-size: 13px; color: ${MUTED}; padding: 4px 0 6px;">${K['nota']}</p></section>`;
}

export const LOGROS = { tel: true, titulo: 'Logros del equipo', cuenta: 3, estrellas: 3, resumen: '3 cuentas nuevas en diciembre. En noviembre: 2.', mas: '', filas: [{ titulo: 'Casa Olmo', sub: 'José Luis abrió la cuenta · primer pedido $11,700 · ayer · Mosaico Blanco, Tempranillo Reserva', tipo: 'Cuenta nueva' }, { titulo: 'Fonda Ámbar', sub: 'Carlos la recuperó tras 140 días sin pedir · $6,800 · 9 dic', tipo: 'Regresó' }] };

export function logros_bloque(G = LOGROS) {
  const chispa = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" style="flex: none; filter: drop-shadow(0 0 3px rgba(232,184,74,.75));"><defs><linearGradient id="oro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe7a1"/><stop offset=".45" stop-color="#e8b84a"/><stop offset="1" stop-color="#b8860b"/></linearGradient></defs><path fill="url(#oro)" d="M11 3C11.7 8.6 14.4 11.3 20 12C14.4 12.7 11.7 15.4 11 21C10.3 15.4 7.6 12.7 2 12C7.6 11.3 10.3 8.6 11 3Z"/><path fill="url(#oro)" d="M19.5 1C19.8 2.9 20.6 3.7 22.5 4C20.6 4.3 19.8 5.1 19.5 7C19.2 5.1 18.4 4.3 16.5 4C18.4 3.7 19.2 2.9 19.5 1Z"/></svg>';
  const filas = G['filas'].map((x) => `<div style="padding: 9px 0; border-top: 1px solid #ecc9d0;"><div style="display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px;"><span style="display: inline-flex; align-items: center; gap: 6px;">`
    + `${(x['tipo'] === 'Cuenta nueva') ? chispa : ''}<b style="font-size: 15px;">${x['titulo']}</b></span>`
    + `${chip(x['tipo'], (x['tipo'] === 'Cuenta nueva') ? 'g' : 'n')}</div><p style="font-size: 13.5px; color: ${MUTED}; margin-top: 3px;">${x['sub']}`
    + `</p></div>`).join('');
  return `<section data-logros style="margin: ${G['tel'] ? '14px 16px 0' : '0 0 18px'}; border: 1px solid #ecc9d0; background: ${ACCT}`
    + `; border-radius: 12px; padding: 12px 14px 8px;"><h2 style="font-size: 17px; font-weight: 750;">${G['titulo']}`
    + `</h2><p style="font-size: 14px; margin: 3px 0 6px;"><b class="num" style="color: ${ACC}; font-size: 20px;">${G['cuenta']}</b> ${G['resumen']}</p>`
    + `${filas}` + (G['mas'] ? `<p style="font-size: 13px; color: ${MUTED}; padding: 4px 0;">${G['mas']}</p>` : '') + '</section>';
}
