// Written by diseno/kit/convierte.py from diseno/kit/fi.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import { band, card, split, table, tr } from './desk.js';
import { hint, pg, segl } from './fd.js';
import { FIELD, d_stat, p_band, p_foot, p_link, p_seg, p_stat, p_stats, p_tabs, p_title, p_top } from './fl.js';
import { _vacio, ir } from './fv.js';
import { CARD, GROUND, INK, MUTED, RULE, btn, chip, h2, ic } from './lib.js';

export const NUEVOS = '#8a8a24';

export const HOY = '#1a7fa8';

export const REAL = '#9b2c45';

export function grafica(G, tel = false) {
  let P, cols, segs;
  const h = tel ? 150 : 200;
  cols = '';
  for (const f of G['filas']) {
    P = [[f['real'], REAL], [f['hoy'], HOY], [f['nuevos'], NUEVOS]].filter((p) => p[0] > 0).map((p) => p);
    segs = P.map(([v, c], i) => `<span style="display: block; height: ${Math.max(2, py.round(v / G['max'] * h))}px; background: ${c}; border-radius: `
    + `${(i === P.length - 1) ? '4px 4px 0 0' : '0'};"></span>`).join('');
    cols += `<div title="${f['mes']}: ${f['etiqueta']}`
    + `" style="display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px; min-width: 0;"><span class="num" style="font-size: `
    + `${tel ? 12 : 13}px; font-weight: 700; color: ${INK}; white-space: nowrap;">${f['etiqueta']}`
    + `</span><span style="display: flex; flex-direction: column-reverse; gap: 2px; width: ${tel ? '70%' : '56px'}; max-width: 56px;">${segs}`
    + `</span><span style="font-size: ${tel ? 12.5 : 13.5}px; font-weight: ${f['ahora'] ? 700 : 550}; color: ${f['ahora'] ? INK : MUTED};">${f['mes']}</span>` + (tel ? '' : `<span style="font-size: 12px; color: ${MUTED};">${f['sub']}</span>`) + '</div>';
  }
  const ley = [['Vendido', REAL], ['Clientes de hoy · estimado', HOY], ['Clientes nuevos · estimado', NUEVOS]].map(([t, c]) => `<span style="display: inline-flex; align-items: center; gap: 6px; font-size: 13.5px; color: ${INK}`
    + `;"><span style="width: 10px; height: 10px; border-radius: 2px; background: ${c};"></span>${t}</span>`).join('');
  return `<div style="display: flex; flex-wrap: wrap; gap: 8px 16px; margin-bottom: 14px;">${ley}`
    + `</div><div role="img" aria-label="Venta real y estimada por mes" style="display: grid; grid-template-columns: repeat(${G['filas'].length}`
    + `, minmax(0, 1fr)); gap: ${tel ? 6 : 12}px; align-items: end; border-bottom: 1px solid ${RULE}; padding-bottom: 6px;">${cols}</div>`;
}

export function atino_card(A) {
  const al = ['left', 'right', 'right', 'right'];
  return card(h2('Cómo le atinamos', '') + (`<p style="font-size: 14px; color: ${MUTED}`
    + `; margin-top: -8px;">Lo que esperábamos de los clientes de hoy en cada cuatro semanas, contra lo que entró.</p>`) + (A['filas'].length ? table(['Semanas', 'Esperábamos', 'Entró', 'Diferencia'], A['filas'].map((r) => tr(r, al)), al) : _vacio('Todavía no hay historia para medirlo.')) + `<p style="font-size: 13.5px; color: ${MUTED};">${A['nota']}</p>`);
}

export function carta(x) {
  const q = x['quien'];
  return ir(`<button type="button" style="width: 100%; text-align: left; border: 1px solid ${RULE}; background: ${GROUND}`
    + `; border-radius: 10px; padding: 10px 11px; color: ${INK}`
    + `; display: flex; flex-direction: column; gap: 5px;"><span style="display: flex; justify-content: space-between; gap: 6px; align-items: baseline;"><b style="font-size: 14.5px; line-height: 1.25;">`
    + `${x['nombre']}</b><span class="num" style="font-weight: 650; font-size: 14px; white-space: nowrap;">${x['valor']}`
    + `</span></span><span style="font-size: 13px; color: ${MUTED};">${x['tipo']}${x['lugar'] ? ' · ' + x['lugar'] : ''}`
    + `</span><span style="display: flex; justify-content: space-between; align-items: center; gap: 6px;">${chip(x['paso'], x['tono'], true)}<span title="`
    + `${q}" style="width: 24px; height: 24px; border-radius: 50%; border: 1px ${(q === 'Sin dueño') ? 'dashed' : 'solid'} ${FIELD}`
    + `; font-size: 11.5px; font-weight: 700; display: grid; place-items: center; flex: none;">`
    + `${(q === 'Sin dueño') ? '' : q.split(' ').slice(0, 2).filter((w) => w).map((w) => w[0]).join('')}</span></span></button>`, x['ir']);
}

export function embudo_comp(d) {
  const b = band(d['titulo'], d['pestanas'], 'Embudo', d['banda'].map(([l, v, s, pct, pace, k]) => d_stat(l, v, s, pct, pace, undefined, undefined, k)), btn(d['boton'], 'plus', 'pri'));
  const flujo = `<section style="border: 1px solid ${RULE}; border-radius: 14px; background: ${CARD}`
    + `; padding: 18px 20px;"><div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin-bottom: 10px;"><h2 style="font-size: 17px; font-weight: 700;">Lo que entra por mes</h2><span style="font-size: 13.5px; color: `
    + `${MUTED};">Antes de impuestos</span></div>${grafica(d['grafica'])}</section>`;
  const C = d['columnas'];
  const cols = C.map((c) => `<div style="min-width: 0; display: flex; flex-direction: column; gap: 8px; background: ${CARD}; border: 1px solid ${RULE}`
    + `; border-radius: 12px; padding: 10px;"><div style="padding: 2px 2px 6px; border-bottom: 1px solid ${RULE}`
    + `;"><span style="display: flex; justify-content: space-between; gap: 6px;"><b style="font-size: 14.5px;">${c['nombre']}`
    + `</b><span class="num" style="font-size: 13px; color: ${MUTED}; font-weight: 650; white-space: nowrap;">${c['cuenta']}`
    + `</span></span><span class="num" style="display: block; font-size: 20px; font-weight: 700; margin-top: 2px;">${c['valor']}`
    + `</span><span style="display: block; font-size: 12.5px; color: ${MUTED};">${c['sub']}</span></div>` + (c['cartas'].length ? c['cartas'].map((x) => carta(x)).join('') : `<p style="font-size: 13.5px; color: ${MUTED}; padding: 4px 2px;">Nada aquí.</p>`) + ((c['total'] > c['cartas'].length) ? ir(`<a href="#" style="font-size: 14px; font-weight: 650; padding: 4px 2px;">Ver los ${c['total']}</a>`, c['ir']) : '') + '</div>').join('');
  const tablero = `<section style="margin-top: 28px;"><div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 8px;">`
    + `${segl(d['lados'], (d['lado'] === 'hoy') ? d['lados'][0] : d['lados'][1])}</div>` + hint(d['nota']) + `<div style="display: grid; grid-template-columns: repeat(${C.length}, minmax(0, 1fr)); gap: 10px; align-items: start;">${cols}</div></section>`;
  return pg(d['titulo'], 'Prospectos', b, split(flujo, atino_card(d['atino'])) + tablero, d['buzon'], d['quien']);
}

export function embudo_tel(d) {
  const band_ = p_band([p_title('Prospectos'), p_tabs(d['pestanas'], 'Embudo'), p_stats(d['banda'].map(([l, v, s, pct, k], i) => p_stat(l, v, s, pct, null, k, i === 0)).join(''), false)], 8);
  const flujo = `<section style="margin: 16px 16px 0; border: 1px solid ${RULE}; border-radius: 12px; background: ${CARD}`
    + `; padding: 14px;"><h2 style="font-size: 16px; font-weight: 700; margin-bottom: 10px;">Lo que entra por mes</h2>${grafica(d['grafica'], true)}`
    + `</section>`;
  const E = d['etapas'];
  const c = d['columna'];
  const i = d['etapa'];
  const pasos = '<div aria-hidden="true" style="display: flex; gap: 3px; margin-top: 10px;">' + E.map((e, j) => `<span style="flex: 1; height: 5px; border-radius: 3px; background: ${(j === i) ? INK : '#c9c2b2'};"></span>`).join('') + '</div>';
  const nav = `<div style="display: flex; align-items: center; gap: 8px; margin-top: 12px;"><button type="button" aria-label="Etapa anterior" `
    + `${!d['anterior'] ? 'disabled ' : ''}style="width: 44px; height: 44px; border-radius: 10px; border: 1px solid ${FIELD}`
    + `; background: transparent; color: ${d['anterior'] ? INK : '#c9c2b2'}; display: grid; place-items: center; flex: none;">${ic('left', 20)}`
    + `</button><div style="flex: 1; min-width: 0; text-align: center;"><p style="font-weight: 700; font-size: 15.5px;">${c['nombre']}`
    + `</p><p class="num" style="font-size: 13.5px; color: ${MUTED};">${c['cuenta']} · ${c['valor']}`
    + `</p></div><button type="button" aria-label="Etapa siguiente" ${!d['siguiente'] ? 'disabled ' : ''}`
    + `style="width: 44px; height: 44px; border-radius: 10px; border: 1px solid ${FIELD}; background: transparent; color: ${d['siguiente'] ? INK : '#c9c2b2'}`
    + `; display: grid; place-items: center; flex: none;">${ic('right', 20)}</button></div>`;
  const cartas = c['cartas'].length ? c['cartas'].map((x) => `<div style="margin-top: 8px;">${carta(x)}</div>`).join('') : _vacio('Nada en esta etapa.');
  const sig = d['siguiente'] ? `<div style="display: flex; justify-content: flex-end;">${p_link('Siguiente: ' + d['siguiente'])}</div>` : '';
  const tab = `<section style="padding: 18px 16px 0;">${p_seg(d['lados'], (d['lado'] === 'hoy') ? d['lados'][0] : d['lados'][1])}${pasos}${nav}`
    + `<p style="font-size: 13px; color: ${MUTED}; text-align: center; margin-top: 2px;">${c['sub']}</p>${cartas}${sig}</section>`;
  return ['Prospectos: el embudo', p_top(d['buzon']) + band_ + flujo + tab + p_foot('Prospectos')];
}

export function _c(nombre, tipo, lugar, valor, quien, paso, tono = 'n') {
  return { nombre: nombre, tipo: tipo, lugar: lugar, valor: valor, quien: quien, paso: paso, tono: tono, ir: '' };
}

export const GRAFICA = { max: 352000, filas: [{ mes: 'Octubre', real: 327000, hoy: 0, nuevos: 0, total: 327000, ir: '', etiqueta: '$327,000', sub: 'Real', ahora: false }, { mes: 'Noviembre', real: 281000, hoy: 0, nuevos: 0, total: 281000, ir: '', etiqueta: '$281,000', sub: 'Real', ahora: false }, { mes: 'Diciembre', real: 234000, hoy: 106000, nuevos: 0, total: 340000, ir: '', etiqueta: '$340,000', sub: 'Real y lo que falta', ahora: true }, { mes: 'Enero', real: 0, hoy: 171000, nuevos: 64000, total: 235000, ir: '', etiqueta: '$235,000', sub: 'Estimado', ahora: false }, { mes: 'Febrero', real: 0, hoy: 158000, nuevos: 83000, total: 241000, ir: '', etiqueta: '$241,000', sub: 'Estimado', ahora: false }, { mes: 'Marzo', real: 0, hoy: 169000, nuevos: 92000, total: 261000, ir: '', etiqueta: '$261,000', sub: 'Estimado', ahora: false }] };

export const COLUMNAS = [{ nombre: 'Ya les tocaba', cuenta: '3 clientes', valor: '$41,300', sub: 'Ya pasó su fecha de pedido.', total: 3, ir: '', cartas: [_c('Casa Olmo', 'Grande', 'pide cada 21 días', '$21,600', 'Carlos', 'Ya le tocaba · 5 días', 'r'), _c('Vinoteca Salto', 'Mediano', 'pide cada 30 días', '$12,400', 'José Luis', 'Ya le tocaba · 8 días', 'r'), _c('Café Arriero', 'Chico', 'pide cada 45 días', '$7,300', 'José Luis', 'Ya le tocaba · 12 días', 'r')] }, { nombre: 'Resto de diciembre', cuenta: '9 clientes', valor: '$64,700', sub: 'Hasta el 31 de diciembre.', total: 9, ir: '', cartas: [_c('Grupo Pinar Polanco', 'Grande', 'pide cada 21 días', '$24,100', 'Carlos', 'Mié 23', 'a'), _c('Terraza Olivo', 'Mediano', 'pide cada 14 días', '$20,000', 'Carlos', 'Mié 23', 'a'), _c('Taberna El Sauce', 'Mediano', 'pide cada 35 días', '$10,000', 'José Luis', 'Lun 21', 'a')] }, { nombre: 'Enero', cuenta: '24 clientes', valor: '$171,000', sub: '27 pedidos esperados.', total: 27, ir: '', cartas: [_c('Norvin', 'Grande', 'pide cada 30 días', '$36,000', 'Carlos', '14 ene'), _c('Hotel Piedra Viva', 'Mediano', 'pide cada 30 días', '$18,200', 'José Luis', '8 ene')] }, { nombre: 'Febrero', cuenta: '22 clientes', valor: '$158,000', sub: '25 pedidos esperados.', total: 25, ir: '', cartas: [_c('Casa Olmo', 'Grande', 'pide cada 21 días', '$21,600', 'Carlos', '2 feb')] }, { nombre: 'Marzo', cuenta: '23 clientes', valor: '$169,000', sub: '26 pedidos esperados.', total: 26, ir: '', cartas: [] }];

export const EMBUDO_COMP = { titulo: 'Prospectos', pestanas: ['Embudo', 'Zonas y prospectos', 'Distribuidores'], boton: 'Nuevo lead', buzon: 4, quien: 'Eric · Dirección', banda: [['Estimado al 31 de marzo', '$855,000', 'Clientes de hoy $604,000 + clientes nuevos $251,000.', null, null, null], ['Diciembre: real contra estimado', '$234,000', 'De $340,000 que esperamos al 31: falta $106,000 de resurtidos.', 69, null, null], ['Ya les tocaba pedir', '$41,300', '3 clientes de hoy ya pasaron su fecha.', null, null, 'r'], ['Ganados en diciembre', '2', 'Primer pedido por $21,400.', null, null, 'g'], ['Sin siguiente paso', '14', 'Lugares nuevos sin fecha de próximo contacto.', null, null, 'r']], grafica: GRAFICA, atino: { filas: [['17 nov al 14 dic', '$214,000', '$198,500', '+8%'], ['20 oct al 16 nov', '$231,000', '$246,200', '−6%'], ['22 sep al 19 oct', '$219,500', '$205,000', '+7%']], nota: 'En promedio, lo que esperamos de los clientes de hoy en cuatro semanas se desvía 7% de lo que entra.' }, lado: 'hoy', lados: ['Clientes de hoy · $604,000', 'Clientes nuevos · $251,000'], nota: 'Lo que cada cliente pide a su ritmo, cuándo le toca y cuánto. Un pedido que ya pasó su fecha va primero.', columnas: COLUMNAS };

export const EMBUDO_TEL = { pestanas: ['Embudo', 'Zonas y prospectos', 'Distribuidores'], buzon: 1, banda: [['Estimado al 31 de marzo', '$303,800', 'Tus clientes $214,000 + nuevos $89,800.', null, null], ['Diciembre: real contra estimado', '$112,300', 'De $152,200 que esperamos.', 74, null], ['Ya les tocaba pedir', '$19,700', '2 clientes.', null, 'r']], grafica: { max: 152200, filas: [{ mes: 'Oct', real: 131000, hoy: 0, nuevos: 0, total: 131000, ir: '', etiqueta: '$131k', sub: 'Real', ahora: false }, { mes: 'Nov', real: 118600, hoy: 0, nuevos: 0, total: 118600, ir: '', etiqueta: '$119k', sub: 'Real', ahora: false }, { mes: 'Dic', real: 112300, hoy: 35600, nuevos: 4300, total: 152200, ir: '', etiqueta: '$152k', sub: 'Real y lo que falta', ahora: true }, { mes: 'Ene', real: 0, hoy: 62400, nuevos: 23000, total: 85400, ir: '', etiqueta: '$85k', sub: 'Estimado', ahora: false }, { mes: 'Feb', real: 0, hoy: 55000, nuevos: 29500, total: 84500, ir: '', etiqueta: '$85k', sub: 'Estimado', ahora: false }, { mes: 'Mar', real: 0, hoy: 61000, nuevos: 33000, total: 94000, ir: '', etiqueta: '$94k', sub: 'Estimado', ahora: false }] }, lado: 'hoy', lados: ['Clientes de hoy', 'Clientes nuevos'], etapa: 0, etapas: [['Ya les tocaba', 2, '$19,700'], ['Resto de diciembre', 2, '$15,900'], ['Enero', 6, '$62,400']], columna: { ...COLUMNAS[0], cuenta: '2 clientes', valor: '$19,700', cartas: COLUMNAS[0]['cartas'].slice(1) }, anterior: '', siguiente: 'Resto de diciembre' };

export function i_d_embudo() {
  return embudo_comp(EMBUDO_COMP);
}

export function i_d_embudo_nuevos() {
  return embudo_comp({ ...EMBUDO_COMP, lado: 'nuevos', nota: 'Lo que valdría cada lugar a tres meses, por lo que hemos cerrado antes en cada etapa.', columnas: [{ nombre: 'Leads sin avance', cuenta: '6 lugares', valor: '$2,100', sub: 'Valen $83,400 al año si todos compran.', total: 6, ir: '', cartas: [_c('Grupo Montaña', 'Lead · chat', 'San Pedro', '$38,000', 'Sin dueño', 'Sin dueño · 4 días', 'r')] }, { nombre: 'Por contactar', cuenta: '11 lugares', valor: '$14,300', sub: 'Valen $380,000 al año si todos compran.', total: 11, ir: '', cartas: [_c('Hacienda El Mirador', 'Hotel', 'San Miguel', '$43,100', 'José Luis', 'Vie 18 · muestras')] }, { nombre: 'En proceso', cuenta: '29 lugares', valor: '$215,900', sub: 'Valen $2,467,000 al año si todos compran.', total: 29, ir: '', cartas: [_c('Vinpar', 'Distribuidor', 'Monterrey', '$341,200', 'Carlos', 'Cata vie 18'), _c('Bajío Norte', 'Distribuidor', 'Querétaro', '$341,200', 'José Luis', 'Sin siguiente paso', 'r')] }, { nombre: 'Catalogados sin pedido', cuenta: '5 lugares', valor: '$18,700', sub: 'Valen $213,000 al año si todos compran.', total: 5, ir: '', cartas: [] }, { nombre: 'Primer pedido en diciembre', cuenta: '2 clientes nuevos', valor: '$21,400', sub: 'Ya compraron: sus resurtidos cuentan en Clientes de hoy.', total: 2, ir: '', cartas: [_c('Casa Olmo', 'Cliente nuevo', '', '$12,600', 'Carlos', 'Pidió el 10 dic', 'g')] }] });
}

export function i_p_embudo() {
  return embudo_tel(EMBUDO_TEL);
}
