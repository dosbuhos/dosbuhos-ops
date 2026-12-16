// Written by diseno/kit/convierte.py from diseno/kit/lib.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';

export const MUTED = '#655f56';

export const INK = '#1c1a18';

export const RULE = '#dcd6c8';

export const CARD = '#f1ecdf';

export const GROUND = '#f6f4ee';

export const BANDTXT = '#f1ecdf';

export const TOP = '#261f1a';

export const BANDMUTED = '#c9c4b7';

export const BAND = '#444340';

export const ACC = '#7a1f33';

export const ACCT = '#f3e4e6';

export const AMBT = '#f5e8cc';

export const AMB = '#855600';

export const REDT = '#f7e4df';

export const RED = '#a3301e';

export const GRNT = '#e2eddf';

export const GRN = '#2a6a3c';

export const ROSE = '#e7a9b5';

export const SERIF = '\'Bodoni Moda\', \'Bodoni 72\', Didot, serif';

export const ICONS = { spark: 'M12 2.5l2.1 6.4 6.4 2.1-6.4 2.1L12 19.5l-2.1-6.4L3.5 11l6.4-2.1z', wa: 'M4 20l1.3-3.9A8 8 0 1 1 8 19.4zM9 9.5c.3 2 1.7 3.6 3.6 4.4l1.1-1.1 1.8.8-.4 1.6c-3 .3-6.7-3-6.6-6.3l1.6-.4.8 1.8z', tel: 'M5 4h3.5l1.8 4.5-2.2 1.4a11 11 0 0 0 6 6l1.4-2.2L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16 16 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z', plus: 'M12 5v14M5 12h14', check: 'M5 12.5l4.5 4.5L19 7.5', right: 'M9 6l6 6-6 6', left: 'M15 6l-6 6 6 6', x: 'M6 6l12 12M18 6L6 18', bell: 'M6 9a6 6 0 0 1 12 0c0 6 2.5 8 2.5 8h-17S6 15 6 9zM10 20.5h4', home: 'M4 10.5L12 4l8 6.5V20h-5.5v-5.5h-5V20H4z', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', chart: 'M4 20V10M10 20V4M16 20v-7M21 20H3', inbox: 'M3 13l3-8h12l3 8v6H3zM3 13h5l1.5 2.5h5L16 13h5', cal: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', info: 'M12 8h.01M11 12h1v5h1M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', mic: 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3', pin: 'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', down: 'M6 9l6 6 6-6', search: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM16.5 16.5L21 21', mail: 'M3 6h18v12H3zM3 7l9 6 9-6', users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M18 14a7 7 0 0 1 4 7', doc: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7', sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z' };

export function ic(name, size = 18, color = 'currentColor', sw = 1.8) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="${sw}`
    + `" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[name]}"></path></svg>`;
}

export function doc(title, body, w = null, h = null, page = false) {
  let root;
  root = `font-family: Archivo, 'Helvetica Neue', Arial, sans-serif; font-size: 15px; line-height: 1.45; color: ${INK}; background: ${GROUND}`
    + `; font-variation-settings: 'wdth' 100; -webkit-font-smoothing: antialiased;`;
  root += page ? ' width: 100%; min-height: 100%;' : ` width: ${py.str(w)}px; position: relative;`;
  return `<!doctype html>\n<html lang="es">\n<head>\n<meta charset="utf-8">\n<title>${title}`
    + `</title>\n<script src="./support.js"></script>\n</head>\n<body>\n<x-dc>\n<helmet>\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&amp;family=Bodoni+Moda:opsz,wght@6..96,400..900&amp;display=swap">\n<style>\nbody{margin:0}\n*{box-sizing:border-box}\nh1,h2,h3,p{margin:0}\nbutton{font:inherit;cursor:pointer}\na{color:`
    + `${ACC}}a:hover{color:#5a1626}\nsvg{flex:none}\n.num{font-variant-numeric:tabular-nums}\n</style>\n</helmet>\n<div style="${root}">\n${body}`
    + `\n</div>\n</x-dc>\n<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}`
    + `}}'>\nclass Component extends DCLogic {\nrenderVals() {\nreturn {};\n}\n}\n</script>\n</body>\n</html>\n`;
}

export function logo(size = 21) {
  return `<div style="display: inline-flex; align-items: center; gap: 8px;">${ic('spark', 20, '#e7a9b5', 1.6)}<span style="font-family: ${SERIF}`
    + `; font-weight: 500; font-size: ${size}px; line-height: 1; color: ${BANDTXT};">Spark</span></div>`;
}

export function chip(text, kind = 'n', small = false) {
  const c = { r: [RED, REDT], a: [AMB, AMBT], g: [GRN, GRNT], n: [MUTED, '#ebe6da'], acc: [ACC, ACCT] }[kind];
  const fs = small ? 12.5 : 13;
  return `<span style="display: inline-flex; align-items: center; height: 24px; padding: 0 9px; border-radius: 999px; background: ${c[1]}; color: ${c[0]}`
    + `; font-size: ${fs}px; font-weight: 650; white-space: nowrap;">${text}</span>`;
}

export function btn(text, icon = null, kind = 'pri', full = false, h = 44) {
  const st = { pri: `background: ${ACC}; color: #fff; border: 0;`, sec: `background: transparent; color: ${INK}; border: 1px solid #b9b2a4;`, band: `background: transparent; color: ${BANDTXT}; border: 1px solid #6b6862;` }[kind];
  const w = full ? 'flex: 1;' : '';
  const i = icon ? ic(icon, 18) : '';
  return `<button type="button" style="${st} ${w} min-height: ${h}`
    + `px; padding: 0 14px; border-radius: 10px; font-weight: 650; font-size: 15px; display: inline-flex; align-items: center; justify-content: center; gap: 7px; white-space: nowrap;">`
    + `${i}${text}</button>`;
}

export function bar(pct, pace = null, color = ACC, track = RULE, h = 6, pace_color = INK) {
  const p = (pace != null) ? `<span style="position: absolute; left: ${pace}%; top: -3px; bottom: -3px; width: 2px; background: ${pace_color};"></span>` : '';
  return `<div style="position: relative; height: ${h}px; border-radius: 3px; background: ${track};"><div style="width: ${Math.min(pct, 100)}`
    + `%; height: 100%; border-radius: 3px; background: ${color};"></div>${p}</div>`;
}

export function tabs(items, active, dark = false) {
  let bd, col, on;
  const out = [];
  for (const t of items) {
    on = t === active;
    if (dark) {
      col = on ? BANDTXT : '#b9b2a4';
      bd = on ? BANDTXT : 'transparent';
    } else {
      col = py.t(on) ? INK : MUTED;
      bd = py.t(on) ? ACC : 'transparent';
    }
    out.push(`<button type="button" ${on ? 'aria-current="page" ' : ''}`
    + `style="min-height: 44px; padding: 0 2px; margin-right: 18px; border: 0; border-bottom: 3px solid ${bd}; background: transparent; color: ${col}`
    + `; font-weight: ${on ? 700 : 550}; font-size: 15px; white-space: nowrap;">${t}</button>`);
  }
  return '<nav style="display: flex; overflow-x: auto;">' + out.join('') + '</nav>';
}

export function status_tabs(items, active) {
  let badge, on;
  const out = [];
  for (const [lab, n, k] of items) {
    on = lab === active;
    badge = { r: RED, a: AMB, g: GRN, n: MUTED }[k];
    out.push(`<button type="button" ${on ? 'aria-pressed="true" ' : ''}`
    + `style="min-height: 44px; padding: 0 8px; flex: 1 1 auto; justify-content: center; border-radius: 10px; border: 1px solid ${on ? INK : RULE}`
    + `; background: ${on ? INK : 'transparent'}; color: ${on ? '#f6f4ee' : INK}`
    + `; font-weight: 650; font-size: 14.5px; display: inline-flex; align-items: center; gap: 7px; white-space: nowrap;">${lab}`
    + `<span class="num" style="font-size: 13px; color: ${on ? '#f6f4ee' : badge}; font-weight: 700;">${n}</span></button>`);
  }
  return '<div style="display: flex; gap: 6px; flex-wrap: wrap;">' + out.join('') + '</div>';
}

export function icon_btn(name, label, badge = null, color = BANDTXT) {
  const b = badge ? `<span class="num" style="position: absolute; top: 6px; right: 5px; min-width: 18px; height: 18px; border-radius: 9px; background: #d9543f; color: #fff; font-size: 11.5px; font-weight: 700; display: grid; place-items: center; padding: 0 4px;">`
    + `${badge}</span>` : '';
  return `<button type="button" aria-label="${label}" style="position: relative; width: 44px; height: 44px; border: 0; background: transparent; color: ${color}`
    + `; display: grid; place-items: center; border-radius: 10px;">${ic(name, 22)}${b}</button>`;
}

export function arrows(label, dark = true) {
  const col = dark ? BANDTXT : INK;
  const bd = dark ? '#6b6862' : '#b9b2a4';
  function a(n, l) {
    return `<button type="button" aria-label="${l}" style="width: 44px; height: 44px; border-radius: 10px; border: 1px solid ${bd}`
    + `; background: transparent; color: ${col}; display: grid; place-items: center;">${ic(n, 20)}</button>`;
  }
  return `<div style="display: flex; align-items: center; gap: 8px;">${a('left', 'Anterior')}<span style="font-weight: 650; color: ${col}`
    + `; min-width: 0; text-align: center;">${label}</span>${a('right', 'Siguiente')}</div>`;
}

export function h2(text, right = '') {
  return `<div style="display: flex; align-items: baseline; justify-content: space-between; gap: 10px;"><h2 style="font-size: 17px; font-weight: 700;">${text}`
    + `</h2>${right}</div>`;
}

export function serif_h1(text, size = 30) {
  return `<h1 style="font-family: ${SERIF}; font-weight: 500; font-size: ${size}px; line-height: 1.1; letter-spacing: -0.01em;">${text}</h1>`;
}
