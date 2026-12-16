// Written by diseno/kit/convierte.py from diseno/kit/fj.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import { band, card, lnk, split } from './desk.js';
import { pg, sec_h } from './fd.js';
import { AMBL, CHEV, d_stat, p_band, p_count, p_foot, p_link, p_row, p_sec, p_sheet, p_tabs, p_title, p_top } from './fl.js';
import { wa_btn } from './fn.js';
import { ir } from './fv.js';
import { ACC, ACCT, AMB, AMBT, CARD, GROUND, INK, MUTED, RULE, SERIF, btn, chip, ic, icon_btn } from './lib.js';

export function kit_tile(x) {
  const falta = x['falta'];
  const [bg, bd] = falta ? [AMBT, AMBL] : [CARD, RULE];
  const pie = falta ? `<p style="font-size: 13.5px; color: ${AMB}; font-weight: 650;">${falta}</p>` : `<div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">${btn('Abrir', 'abrir', 'sec', undefined, 40)}`
    + `${btn('Mandar', 'wa', 'sec', undefined, 40)}${btn(x['copiar'], 'link', 'sec', undefined, 40)}</div>`;
  return `<div data-k="${x['k']}" style="border: 1px solid ${bd}; background: ${bg}`
    + `; border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 10px; min-width: 0;"><div style="display: flex; justify-content: space-between; align-items: flex-start;"><span style="width: 40px; height: 40px; border-radius: 10px; background: `
    + `${falta ? '#fff7e6' : GROUND}; border: 1px solid ${bd}; display: grid; place-items: center; color: ${falta ? AMB : ACC};">${ic(x['icono'], 20)}</span>` + (x['lang'] ? chip(x['lang'], 'n', true) : '') + (`</div><div><p style="font-weight: 700; font-size: 16px;">${x['titulo']}</p><p style="font-size: 14px; color: ${MUTED}; margin-top: 2px;">${x['sub']}`
    + `</p></div>${pie}</div>`);
}

export function _favorito(v, tel = false) {
  if (tel) {
    return ir(`<button type="button" style="width: 100%; display: flex; gap: 12px; align-items: center; border: 0; border-bottom: 1px solid ${RULE}`
    + `; background: transparent; text-align: left; color: ${INK}; padding: 8px 0;"><img src="${v['foto']}`
    + `" alt="" style="width: 44px; height: 62px; object-fit: cover; border-radius: 6px; flex: none;"><span style="flex: 1; min-width: 0;"><b style="display: block; line-height: 1.3;">`
    + `${v['nombre']}</b><span style="font-size: 13.5px; color: ${MUTED};">${v['precio']} · ${v['premio']}</span></span>${ic('right', 18, CHEV)}</button>`, v['ir']);
  }
  return ir(`<button type="button" style="border: 1px solid ${RULE}; background: ${CARD}`
    + `; border-radius: 12px; padding: 10px; display: flex; gap: 12px; align-items: center; text-align: left; color: ${INK}; min-width: 0;"><img src="`
    + `${v['foto']}`
    + `" alt="" style="width: 54px; height: 76px; object-fit: cover; border-radius: 6px; flex: none;"><span style="min-width: 0;"><b style="display: block; font-size: 14.5px; line-height: 1.25;">`
    + `${v['nombre']}</b><span style="font-size: 13px; color: ${MUTED};">${v['precio']} · ${v['premio']}</span></span></button>`, v['ir']);
}

export function mandar_comp(d) {
  const b = band('Recursos', d['pestanas'], 'Para mandar', d['banda'].map(([l, v, s, k]) => d_stat(l, v, s, undefined, undefined, undefined, undefined, k)));
  const grid = (html) => `<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 12px;">${html}</div>`;
  const kit = `<section>`
    + `${sec_h('Lo que más se manda', `<span style="font-size: 13.5px; color: ${MUTED};">Lo mismo que trae la tarjeta QR, en el orden en que se pide</span>`)}`
    + `${grid(d['kit'].map((x) => kit_tile(x)).join(''))}</section>`;
  const vinos = `<section style="margin-top: 28px;">${sec_h('Los vinos que más se piden', ir(lnk(d['ver_vinos']), '#/recursos/vinos'))}`
    + `${grid(d['favoritos'].map((v) => _favorito(v)).join(''))}</section>`;
  const bodega = `<section style="margin-top: 28px;">${sec_h('La bodega: para invitar')}` + grid(d['bodega'].map(([k, i, t, s]) => `<div data-k="${k}" style="border: 1px solid ${RULE}`
    + `; border-radius: 12px; padding: 12px 14px; display: flex; gap: 12px; align-items: center; min-width: 0;"><span style="color: ${ACC};">${ic(i, 22)}`
    + `</span><div style="flex: 1; min-width: 0;"><p style="font-weight: 700;">${t}</p><p style="font-size: 13.5px; color: ${MUTED};">${s}</p></div>`
    + `${wa_btn('Mandar: ' + t)}</div>`).join('')) + '</section>';
  const equipo = `<section style="margin-top: 28px;">${sec_h('Para el equipo')}` + d['equipo'].map(([t, s, a]) => ir(`<a href="#" style="display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid ${RULE}`
    + `; color: ${INK}; text-decoration: none;"><span><span style="display: block; font-weight: 650;">${t}`
    + `</span><span style="display: block; font-size: 14px; color: ${MUTED};">${s}</span></span>${ic('right', 18, CHEV)}</a>`, a)).join('') + '</section>';
  return pg('Recursos', 'Recursos', b, kit + vinos + bodega + equipo, d['buzon'], d['quien']);
}

export function vcard(v) {
  return `<button type="button" data-k="${v['slug']}" style="border: 1px solid ${v['sel'] ? '#e3c4cb' : RULE}; background: ${v['sel'] ? ACCT : CARD}`
    + `; border-radius: 12px; padding: 10px; display: flex; gap: 12px; text-align: left; color: ${INK}; min-width: 0; align-items: flex-start;"><img src="`
    + `${v['foto']}`
    + `" alt="" style="width: 64px; height: 92px; object-fit: cover; border-radius: 6px; flex: none;"><span style="min-width: 0; display: flex; flex-direction: column; gap: 4px;"><b style="font-size: 15px; line-height: 1.25;">`
    + `${v['nombre']}</b><span style="font-size: 13.5px; color: ${MUTED};">${v['tipo']} · <span class="num">${v['precio']}`
    + `</span></span><span style="display: flex; flex-wrap: wrap; gap: 4px;">${v['premios'].map(([a, k]) => chip(a, k, true)).join('')}`
    + `</span></span></button>`;
}

export function vino_ficha(F, tel = false) {
  const img = `<img src="${F['foto']}" alt="Botella de ${F['nombre']}" style="width: ${tel ? 96 : 120}px; height: ${tel ? 138 : 172}`
    + `px; object-fit: cover; border-radius: 8px; flex: none;${tel ? ' margin-top: 10px;' : ''}">`;
  const cab = `<div style="display: flex; gap: 16px; align-items: flex-start;">${img}`
    + `<div style="flex: 1; min-width: 0;"><div style="display: flex; justify-content: space-between; gap: 6px;"><p style="font-size: 13px; color: ${MUTED}`
    + `; font-weight: 650;${tel ? ' padding-top: 12px;' : ''}">${F['tipo']}</p>${icon_btn('x', 'Cerrar', undefined, INK)}</div><h2 style="font-family: `
    + `${SERIF}; font-weight: 500; font-size: ${tel ? 25 : 28}px; line-height: 1.1;">${F['nombre']}</h2><p style="font-size: 14px; color: ${MUTED}`
    + `; margin-top: 4px;">${F['uva']}</p><p class="num" style="font-size: 20px; font-weight: 700; margin-top: 6px;">${F['precio']}</p></div></div>`;
  return cab + `<p style="line-height: 1.5;">${F['nota']}</p>` + (F['premios'].length ? `<div style="display: flex; flex-wrap: wrap; gap: 6px;">${F['premios'].map(([a, k]) => chip(a, k)).join('')}</div>` : '') + (`<div style="display: flex; flex-direction: column; gap: 8px;">${btn('Mandar este vino por WhatsApp', 'wa', 'pri', true, tel ? 48 : 44)}`
    + `<div style="display: flex; gap: 8px; flex-wrap: wrap;">${btn('Ficha técnica', 'doc', 'sec', true)}${btn('Foto', 'img', 'sec', true)}`
    + `${btn('En la tienda', 'store', 'sec', true)}</div></div><p style="font-size: 13.5px; color: ${MUTED}`
    + `;">El mensaje lleva el nombre, la nota de cata, los premios y la liga a la tienda.</p>`);
}

export function vinos_comp(d) {
  const b = band('Recursos', d['pestanas'], 'Vinos', d['banda'].map(([l, v, s, k]) => d_stat(l, v, s, undefined, undefined, undefined, undefined, k)));
  const grid = d['familias'].map(([f, L]) => `<section style="margin-bottom: 22px;">${sec_h(f, `<span class="num" style="font-size: 13.5px; color: ${MUTED};">${L.length}</span>`)}`
    + `<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 10px;">${L.map((v) => vcard(v)).join('')}`
    + `</div></section>`).join('');
  const right = py.t(d['ficha']) ? card(`<div style="display: flex; flex-direction: column; gap: 14px;">${vino_ficha(d['ficha'])}</div>`) : '';
  return pg('Recursos: los vinos', 'Recursos', b, split(grid, right), d['buzon'], d['quien']);
}

export function mandar_tel(d) {
  const band_ = p_band([p_title('Recursos'), p_tabs(d['pestanas'], 'Para mandar')], 0);
  const K = d['kit'];
  const fila = (x, line) => `<div data-k="${x['k']}" style="display: flex; align-items: center; gap: 10px; padding: 6px 0; border-bottom: ${line ? '1px solid ' + RULE : '0'};">` + (!x['falta'] ? `<button type="button" data-abrir style="flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; border: 0; background: transparent; color: `
    + `${INK}; text-align: left; padding: 6px 0; min-height: 56px;">` : '<div style="flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; padding: 6px 0;">') + (`<span style="width: 40px; height: 40px; border-radius: 10px; border: 1px solid ${x['falta'] ? AMBL : RULE}; background: ${x['falta'] ? AMBT : CARD}`
    + `; display: grid; place-items: center; color: ${x['falta'] ? AMB : ACC}; flex: none;">${ic(x['icono'], 20)}`
    + `</span><span style="flex: 1; min-width: 0; display: block;"><span style="display: block; font-weight: 700; line-height: 1.3;">${x['titulo']}`
    + `</span><span style="display: block; font-size: 13.5px; color: ${x['falta'] ? AMB : MUTED}; font-weight: ${x['falta'] ? 650 : 400};">`
    + `${x['falta'] ? x['falta'] : x['sub']}</span>`) + (x['falta'] ? '' : `<span style="display: inline-flex; align-items: center; gap: 4px; font-size: 13.5px; font-weight: 650; color: ${ACC}; margin-top: 3px;">`
    + `${ic('abrir', 14)}Abrir</span>`) + '</span>' + (x['falta'] ? '</div>' : '</button>') + (x['falta'] ? '' : wa_btn('Mandar: ' + x['titulo'])) + '</div>';
  const B = d['bodega'];
  const E = d['equipo'];
  const body = p_sec('Lo que más se manda', '', K.map((x, i) => fila(x, i < K.length - 1)).join(''), 14) + p_sec('Los que más se piden', ir(p_link(d['ver_vinos']), '#/recursos/vinos'), d['favoritos'].map((v) => _favorito(v, true)).join('')) + p_sec('La bodega: para invitar', '', B.map(([k, i, t, s], j) => `<div data-k="${k}" style="display: flex; align-items: center; gap: 10px; padding: 4px 0; border-bottom: `
    + `${(j < B.length - 1) ? '1px solid ' + RULE : '0'}`
    + `;"><button type="button" data-abrir style="flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; border: 0; background: transparent; color: `
    + `${INK}; text-align: left; min-height: 56px; padding: 6px 0;"><span style="color: ${ACC}; flex: none;">${ic(i, 22)}`
    + `</span><span style="flex: 1; min-width: 0; display: block;"><span style="display: block; font-weight: 700;">${t}`
    + `</span><span style="display: block; font-size: 13.5px; color: ${MUTED};">${s}</span></span>${ic('abrir', 16, CHEV)}</button>${wa_btn('Mandar: ' + t)}`
    + `</div>`).join('')) + p_sec('Para el equipo', '', E.map(([t, s, a], j) => ir(p_row(t, s, undefined, j < E.length - 1), a)).join(''), 22);
  return ['Recursos', p_top(d['buzon']) + band_ + body + p_foot('Recursos')];
}

export function vinos_tel(d) {
  const band_ = p_band([p_title('Recursos'), p_tabs(d['pestanas'], 'Vinos')], 0);
  const body = d['familias'].map(([f, L]) => p_sec(f, p_count(String(L.length)), L.map((v) => _favorito(v, true)).join(''), 14)).join('');
  return ['Recursos: los vinos', p_top(d['buzon']) + band_ + body + p_foot('Recursos')];
}

export function vino_hoja(F) {
  return [F['nombre'], p_sheet(F['nombre'], `<div style="padding: 4px 16px 18px; display: flex; flex-direction: column; gap: 12px;">${vino_ficha(F, true)}</div>`, 48)];
}

export const FOTO = 'vinos/aglianico.webp';

export const KIT = [{ k: 'sommeliers', icono: 'doc', titulo: 'Presentación para sommeliers 2026', sub: 'La que se manda primero a un restaurante.', lang: 'ES', falta: '', copiar: 'Copiar liga' }, { k: 'fichas', icono: 'glass', titulo: 'Fichas técnicas 2025', sub: 'Los 19 vinos: uva, crianza, maridaje.', lang: 'ES · EN', falta: '', copiar: 'Copiar liga' }, { k: 'precios', icono: 'list', titulo: 'Lista de precios 2027', sub: 'Precio a restaurante, distribuidor y público.', lang: '', falta: 'Falta. Pídela a Dirección.', copiar: 'Copiar liga' }, { k: 'tarjeta', icono: 'spark', titulo: 'Tu tarjeta digital', sub: 'hola.dosbuhos.com/joseluis: tu contacto y todo lo de la bodega.', lang: 'ES · EN', falta: '', copiar: 'Liga copiada' }];

export const FAVS = [{ slug: 'aglianico', nombre: 'Aglianico Gran Reserva', precio: '$1,150', premio: '97 pts', foto: FOTO, ir: '' }, { slug: 'tempranillo-gr', nombre: 'Tempranillo Gran Reserva', precio: '$697', premio: 'Oro · Bacchus 2026', foto: FOTO, ir: '' }];

export const BODEGA = [['visita', 'glass', 'Visita y degustación', 'Mié a dom · OpenTable'], ['eventos', 'users', 'Eventos y bodas', 'WhatsApp de Melanie']];

export const EQUIPO = [['Reglas del equipo', 'CRM semanal, comisión y KPIs: cómo se mide el trabajo.', ''], ['Materiales y fotos', 'Todo lo que se ha subido, por tipo.', '']];

export const BANDA = [['Vinos', '19', 'Cada uno con su botella, nota de cata y premios.', null], ['Promoción vigente', 'Bonificación 8%', 'Hasta el 31 de diciembre.', null]];

export const PEST = ['Para mandar', 'Vinos', 'Materiales de venta', 'Premios'];

export const FICHA = { nombre: 'Aglianico Gran Reserva', tipo: 'Tinto · el insignia', uva: '100% Aglianico · dos barricas al año', precio: '$1,150', foto: FOTO, nota: 'Suelo volcánico, uva volcánica. Fruta negra, cardamomo, clavo, una acidez que no se rinde.', premios: [['97 pts', 'a'], ['Plata · Bruselas 2026', 'n']], para: '' };

export function j_d_mandar() {
  return mandar_comp({ pestanas: PEST, banda: BANDA, kit: KIT, favoritos: FAVS, bodega: BODEGA, equipo: EQUIPO, ver_vinos: 'Ver los 19', buzon: 4, quien: 'Eric · Dirección' });
}

export function j_d_vinos() {
  return vinos_comp({ pestanas: PEST, banda: BANDA, buzon: 4, quien: 'Eric · Dirección', ficha: FICHA, familias: [['Gran Reserva', [{ slug: 'aglianico', nombre: 'Aglianico Gran Reserva', tipo: 'Tinto · el insignia', precio: '$1,150', premios: [['97 pts', 'a']], foto: FOTO, sel: true }, { slug: 'grenache', nombre: 'Grenache Gran Reserva', tipo: 'Tinto · Gran Reserva', precio: '$939', premios: [], foto: FOTO, sel: false }]]] });
}

export function j_p_mandar() {
  return mandar_tel({ pestanas: PEST, kit: KIT, favoritos: FAVS, bodega: BODEGA, equipo: EQUIPO, ver_vinos: 'Ver los 19', buzon: 1 });
}

export function j_p_vinos() {
  return vinos_tel({ pestanas: PEST, buzon: 1, familias: [['Gran Reserva', FAVS]] });
}

export function j_p_vino() {
  return vino_hoja(FICHA);
}
