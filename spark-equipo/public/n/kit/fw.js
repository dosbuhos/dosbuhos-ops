// Written by diseno/kit/convierte.py from diseno/kit/fw.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import { band, card, lnk, nm, split, table, tr, urg_block, urg_item } from './desk.js';
import { acts, filt, hint, kvd, mut, num, nw, people, pg, sbtn, sec_h, t_item, tint_block } from './fd.js';
import { BR, FIELD, GRNL, REDL, d_stat, d_stat_chart, mes_bars, notas_bloque, p_band, p_bars, p_block, p_chips, p_count, p_foot, p_hero, p_hint, p_kv, p_link, p_row, p_sec, p_sheet, p_stat, p_stat_x, p_stats, p_tabs, p_top, sbar, sheet_head } from './fl.js';
import { CT, meta } from './fp.js';
import { card_vacia } from './fs.js';
import { TONO, _vacio, ir } from './fv.js';
import { ACC, AMB, BAND, BANDMUTED, BANDTXT, CARD, GRN, GRNT, INK, MUTED, RED, REDT, ROSE, RULE, SERIF, btn, chip, h2, ic, icon_btn, serif_h1, status_tabs, tabs } from './lib.js';
import { head_card } from './r3.js';

export const GENTE4 = ['Equipo', 'José Luis', 'Carlos', 'Daniel'];

export function _c(cliente, persona, facturas, saldo, vieja, gestion, pronostico, sel = false, k = '') {
  return { k: k, cliente: cliente, persona: persona, facturas: facturas, saldo: saldo, vieja: vieja, gestion: gestion, pronostico: pronostico, sel: sel };
}

export const COBRANZA_COMP = { titulo: 'Cobranza, final', panel: '', buzon: 4, quien: 'Eric · Dirección', banda: [['Por cobrar', '$320,920', '32 facturas de 18 clientes. Hace un mes: $371,800.', null], ['Vencido de más de 90 días', '$186,000', '58% del saldo. Hace un mes: 65%.', 'r'], ['Se espera cobrar en diciembre', '$141,700', 'Según lo que prometió cada cliente. Gestiones del mes: 14.', null]], edades: [['Hasta 30 días', 33, '$61,400', false], ['31 a 60', 26, '$48,700', false], ['61 a 90', 13, '$24,820', false], ['Más de 90', 100, '$186,000', true]], urgente: ['Sin gestión en 30 días', [['Distribuidora Altiplano · Carlos', '$78,300 en 3 facturas. La más vieja, de 142 días. Envíos pausados.', '31 días', 'Abrir', ''], ['Bar Mezquite · José Luis', '$21,500 en 1 factura de 97 días.', '44 días', 'Abrir', '']], 2, ''], personas: GENTE4, persona: 'Equipo', filtros: [['Más de 90 días', 6, 'r'], ['61 a 90', 3, 'a'], ['31 a 60', 4, 'n'], ['Todas', 18, 'n']], filtro: 'Más de 90 días', nota: 'La factura más vieja primero.', vacio: '', mes: 'dic', filas: [_c('Distribuidora Altiplano', 'Carlos', '3', '$78,300', ['142 días', 'r'], 'Hace 31 días. "Pago parcial en enero."', '$25,000', true), _c('Vinos del Puerto', 'Carlos', '2', '$34,900', ['118 días', 'r'], 'Hace 6 días. Plan de pagos.', '$12,000'), _c('Terraza Olivo', 'Carlos', '1', '$22,700', ['104 días', 'r'], 'Hace 9 días. Promete el 20.', '$22,700'), _c('Bar Mezquite', 'José Luis', '1', '$21,500', ['97 días', 'r'], 'Hace 44 días.', 'Sin promesa'), _c('La Barra de Ana', 'José Luis', '2', '$16,200', ['95 días', 'r'], 'Hace 2 días. Paga el 19.', '$16,200'), _c('Hostal Cuatro Vientos', 'José Luis', '1', '$12,400', ['91 días', 'r'], 'Hace 8 días. Transferencia.', '$12,400')], ficha: { antes: 'Carlos · CDMX · distribuidor', nombre: 'Distribuidora Altiplano', sub: 'Envíos pausados desde el 12 nov', acciones: [['Llamar', 'tel'], ['WhatsApp', 'wa']], numeros: [['Saldo', '$78,300', '', 'r'], ['Promete', '$25,000', 'en enero', ''], ['Compró 2026', '$96,500', '', '']], facturas: [['A-2291 · 27 jul', '$38,100 · 142 días'], ['A-2354 · 23 ago', '$27,600 · 115 días'], ['A-2402 · 12 sep', '$12,600 · 95 días']], gestiones: [['15 nov, llamada (Carlos):', '"Pago parcial en enero, piden quitar recargos."']], enlaces: [] } };

export function cobro_ficha_comp(F) {
  let P, Q, i, x;
  P = [head_card(F['antes'], F['nombre'], F['sub'])];
  P.push(F['acciones'].length ? acts(F['acciones'].map(([t, i]) => [t, i]), ['Registrar gestión', 'plus']) : `<div style="display: flex;">${py.str(btn('Registrar gestión', 'plus', 'pri', true))}</div>`);
  P.push(`<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; border-top: 1px solid ${RULE}; border-bottom: 1px solid `
    + `${RULE}; padding: 12px 0;">\n` + F['numeros'].map(([k, v, t, c]) => `<div><p style="font-size: 12.5px; color: ${MUTED}; font-weight: 600;">${k}</p><p class="num" style="font-size: 19px; font-weight: 700;`
    + `${(c === 'r') ? ' color: ' + RED + ';' : ''}">${v}</p>` + (t ? `<p style="font-size: 12.5px; color: ${MUTED};">${t}</p>` : '') + '</div>').join('\n') + '</div>');
  const Fa = F['facturas'];
  P.push(`<div>${h2('Facturas')}<div style="margin-top: 4px;">${Fa.map(([k, v]) => kvd(k, v)).join('')}</div></div>`);
  const G = F['gestiones'];
  P.push(`<div>${h2('Gestiones')}` + (G.length ? G.map(([b, t], i) => `<p style="font-size: 14.5px; margin-top: ${(i === 0) ? 4 : 10}px;"><b>${b}</b> ${t}</p>`).join('') : `<p style="font-size: 14.5px; color: ${py.str(MUTED)}; margin-top: 4px;">Sin gestiones registradas.</p>`) + '</div>');
  if (F['enlaces'].length) {
    P.push('<div style="display: flex; flex-wrap: wrap; gap: 4px 18px;">' + py.iter(F['enlaces']).map((t) => lnk(t)).join('') + '</div>');
  }
  if ((F['hilo'] ?? null)) {
    Q = [P[0], P[1], notas_bloque(F['hilo'])];
    for ([i, x] of py.enumerate(py.iter(P))) {
      if (i >= 2) {
        Q.push(x);
      }
    }
    P = Q;
  }
  return card(P.join('\n'));
}

export function cobranza_comp(d = COBRANZA_COMP) {
  const ag = d['edades'].map(([n, pct, v, viejo]) => `<div style="display: grid; grid-template-columns: 110px 1fr 84px; gap: 12px; align-items: center; font-size: 14px;"><span style="color: ${BANDMUTED}`
    + `;">${n}</span>${sbar(pct, null, ROSE, BR, 10)}<span class="num" style="text-align: right; font-weight: 700; color: ${viejo ? '#f2a493' : BANDTXT};">`
    + `${v}</span></div>`).join('');
  const aging = `<div style="flex: 2 1 420px; min-width: 0;"><p style="font-size: 13px; color: ${BANDMUTED}`
    + `; font-weight: 600; margin-bottom: 10px;">Antigüedad del saldo</p><div style="display: flex; flex-direction: column; gap: 9px;">${ag}</div></div>`;
  const stats = d['banda'].map(([l, v, t, k]) => d_stat(l, v, t, undefined, undefined, undefined, undefined, k)).map((s) => `<div style="flex: 1 1 190px; min-width: 0;">${s}</div>`).join('');
  const b = `<section style="background: ${BAND}; color: ${BANDTXT}`
    + `;"><div style="max-width: 1366px; margin: 0 auto; padding: 18px 32px 24px; display: flex; flex-direction: column; gap: 16px;">`
    + `${serif_h1('Cuentas', 40)}${tabs(CT, 'Cobranza', true)}<div style="display: flex; flex-wrap: wrap; gap: 20px 40px; border-top: 1px solid ${BR}`
    + `; padding-top: 16px;">${stats}${aging}</div></div></section>`;
  const U = d['urgente'][1];
  const urg = U.length ? urg_block(d['urgente'][0], d['urgente'][2], [...U.map(([t, s, tag, e, a]) => urg_item(t, s, chip(tag, 'r'), ir(lnk(e), a))), ...(d['urgente'][3] ? [`<p style="font-size: 13.5px; color: ${MUTED}; padding: 10px 0 12px;">${d['urgente'][3]}</p>`] : [])]) + '<div style="height: 22px;"></div>' : '';
  const f = filt([py.t(d['personas']) ? people(d['persona'], false, d['personas']) : '', status_tabs(d['filtros'].map(([l, n, k]) => [l, n, k]), d['filtro'])]);
  const al = ['left', 'left', 'right', 'right', 'left', 'left', 'right'];
  const rows = d['filas'].map((x) => tr([nm(x['cliente']), nw(x['persona']), num(x['facturas'], false), num(x['saldo']), chip(x['vieja'][0], x['vieja'][1]), mut(x['gestion']), num(x['pronostico'], false)], al, x['sel'], x['k']));
  const left = urg + f + hint(d['nota']) + (rows.length ? table(['Cliente', 'Vendedor', 'Facturas', 'Saldo', 'Más antigua', 'Última gestión', `Pronóstico ${d['mes']}`], rows, al) : `<p style="color: ${MUTED}; padding: 18px 0;">${d['vacio']}</p>`);
  const right = d['panel'] ? d['panel'] : py.t(d['ficha']) ? cobro_ficha_comp(d['ficha']) : card_vacia('Ningún cliente elegido', 'Elige un cliente de la lista para ver sus facturas y sus gestiones.');
  return pg(d['titulo'], 'Cuentas', b, split(left, right), d['buzon'], d['quien']);
}

export const COBRANZA_TEL = { titulo: 'Cobranza del vendedor, etapa 0', buzon: 1, hero: ['Por cobrar de tus cuentas', '$90,700', '8 facturas de 7 clientes'], banda: [['Vencido de más de 90 días', '$50,100', '55% de tu saldo, en 3 clientes.', 'r'], ['Prometido', '$46,900', '4 clientes dijeron cuándo pagan.', null]], urgente: ['Sin gestión en 30 días', [['Bar Mezquite', '$21,500 en 1 factura de 97 días. Sin promesa de pago.', '44 días', '']], 1, ''], filtros: [['Más de 90 días', 3, 'r'], ['61 a 90', 0, 'a'], ['31 a 60', 2, 'n'], ['Todas', 7, 'n']], filtro: 'Más de 90 días', nota: 'La factura más vieja primero. Toca un cliente para ver sus facturas y registrar la gestión.', filas: [['Bar Mezquite', '$21,500', '1 factura', '97 días', 'r', 'Última gestión hace 44 días · sin promesa', ''], ['La Barra de Ana', '$16,200', '2 facturas', '95 días', 'r', 'Gestión hace 2 días · paga el 19 de diciembre', ''], ['Hostal Cuatro Vientos', '$12,400', '1 factura', '91 días', 'r', 'Gestión hace 8 días · prometió transferencia', '']], vacio: '', resto: '', edades: { total: '$90,700', filas: [['Hasta 30 días', 22300], ['31 a 60', 18300], ['61 a 90', 0], ['Más de 90', 50100]], tope: 50100 } };

export function cobranza_tel(d = COBRANZA_TEL) {
  const H = d['hero'];
  const band = p_band([p_tabs(CT, 'Cobranza'), p_hero(H[0], H[1], H[2]), p_stats(d['banda'].map(([l, v, t, k]) => p_stat(l, v, t, undefined, undefined, k)).join(''), false)]);
  const U = d['urgente'][1];
  const urg = U.length ? p_block(d['urgente'][0], d['urgente'][2], U.map(([n, t, tag, a], i) => ir(p_row(n, t, chip(tag, 'r'), i < U.length - 1, undefined, REDL), a)).join(''), 'r', d['urgente'][3]) : '';
  const chips = p_chips(d['filtros'].map(([l, n, k]) => [l, n, TONO[k]]), d['filtro']);
  const F = d['filas'];
  const lst = '<div style="padding: 2px 16px 0;">' + (F.length ? F.map(([n, saldo, fact, dias, k, g, a], i) => ir(p_row(n, `<b style="color: ${INK};">${saldo}</b> en ${fact}`, chip(dias, k), i < F.length - 1, g ? meta(g) : ''), a)).join('') : _vacio(d['vacio'])) + (d['resto'] ? p_link(d['resto']) : '') + '</div>';
  const E = d['edades'];
  const aging = p_sec('Antigüedad del saldo', p_count(E['total']), p_bars(E['filas'].map(([a, v]) => [a, v]), E['tope']), 22);
  const body = p_top(d['buzon']) + band + urg + chips + p_hint(d['nota']) + lst + aging + p_foot('Cuentas');
  return [d['titulo'], body];
}

export const COBRO_FICHA_TEL = { titulo: 'Cobranza de un cliente, etapa 0', antes: 'Cobranza · San Miguel · bar', nombre: 'Bar Mezquite', sub: 'Tomás Rivas, dueño · 415 555 0151', bajo: 40, etiquetas: [['Más de 90 días', 'r'], ['Sin gestión hace 44 días', 'r']], acciones: [['WhatsApp', 'wa'], ['Llamar', 'tel']], numeros: [['Saldo', '$21,500', '1 factura', 'r'], ['Promete', 'Sin promesa', '', ''], ['Compró en 2026', '$58,300', 'último pedido el 10 de septiembre', '']], facturas: [['A-2318 · 10 sep', '$21,500', '97 días', 'r']], gestiones: [['2 nov, llamada:', '"Pagan cuando cierre el mes; cambiaron de dueño."'], ['14 oct, WhatsApp:', 'sin respuesta.']], enlace: 'Abrir la ficha de la cuenta', ir: '' };

export function cobro_ficha_tel(d = COBRO_FICHA_TEL) {
  const A = d['acciones'];
  const two = A.length ? `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">${A.map(([t, i]) => btn(t, i, 'sec', true)).join('')}`
    + `</div><div style="display: flex; margin-top: 8px;">${btn('Registrar gestión', 'plus', 'pri', true, 48)}</div>` : `<div style="display: flex;">${btn('Registrar gestión', 'plus', 'pri', true, 48)}</div>`;
  const N = d['numeros'];
  const Fa = d['facturas'];
  const G = d['gestiones'];
  const inner = sheet_head(d['antes'], d['nombre'], d['sub']) + (d['etiquetas'].length ? `<div style="padding: 10px 16px 0; display: flex; gap: 6px; flex-wrap: wrap;">${d['etiquetas'].map(([t, k]) => chip(t, k)).join('')}</div>` : '') + `<div style="padding: 14px 16px 0;">${two}</div>` + (py.t((d['hilo'] ?? null)) ? notas_bloque(d['hilo']) : '') + `<div style="padding: 10px 16px 0;">${N.map(([k, v, s, c], i) => p_kv(k, v, s, i < N.length - 1, (c === 'r') ? RED : MUTED)).join('')}</div>` + p_sec('Facturas', p_count(String(Fa.length)), Fa.map(([k, v, s, c], i) => p_kv(k, v, s, i < Fa.length - 1, (c === 'r') ? RED : MUTED)).join(''), 14) + p_sec('Gestiones', p_count(String(G.length)), G.length ? G.map(([b, t], i) => `<p style="font-size: 14.5px; padding: 8px 0;${(i < G.length - 1) ? ' border-bottom: 1px solid ' + RULE + ';' : ''}"><b>${b}</b> ${t}</p>`).join('') : `<p style="font-size: 14.5px; color: ${MUTED}; padding: 8px 0;">Sin gestiones registradas.</p>`, 14) + (d['enlace'] ? `<div style="margin-top: auto; padding: 8px 16px 18px;">${ir(p_link(d['enlace']), d['ir'])}</div>` : '');
  return [d['titulo'], p_sheet(d['nombre'], inner, d['bajo'])];
}

export function _b(l, v, t, de = '', pct = null, tono = null, barras = null, que = '') {
  return { l: l, v: v, de: de, t: t, pct: pct, tono: tono, barras: barras, que: que };
}

export function _y(cliente, persona, todo, pasado, actual, dif, doce, pedidos, cada, ritmo, ultimo, copeo = '', k = '', a = '') {
  return { k: k, cliente: cliente, copeo: copeo, persona: persona, todo: todo, pasado: pasado, actual: actual, dif: dif, doce: doce, pedidos: pedidos, cada: cada, ritmo: ritmo, ultimo: ultimo, ir: a };
}

export const COMOVA_COMP = { titulo: 'Cómo va cada una, etapa 0', buzon: 4, quien: 'Eric · Dirección', banda: [_b('Venta 2026 de las cuentas', '$3,000,900', '+14% contra 2025 a la misma fecha ($2,636,600). Todo 2025: $2,764,300.', undefined, undefined, 'g'), _b('Clientes activos', '58', 'Pidieron en los últimos 90 días.', 'de 75', 77), _b('Clientes nuevos en diciembre', '2', 'En el año: 7, y 5 ya volvieron a pedir (71%).', undefined, undefined, undefined, [0, 1, 0, 0, 0, 0, 0, 1, 0, 3, 0, 2], 'Clientes nuevos por mes en 2026'), _b('Pedido promedio', '$10,200', '23 pedidos en diciembre. Noviembre: $9,400.'), _b('Sirven por copa', '14', 'Iniciativa de copeo: meta al 31 de marzo. 2 por confirmar.', 'de 20', 70)], perdidas: ['Pérdidas críticas', [['Mesón Tula, Condesa · Carlos', '$119,600 a $88,500. Ya le tocaba pedir: 44 días.', '−$31,100', ''], ['Cantina Los Arcos · José Luis', '$149,600 a $122,700. Pide menos Rosado desde septiembre.', '−$26,900', ''], ['Vinoteca Salto · José Luis', '$71,300 a $52,900. Sin pedido en 40 días.', '−$18,400', '']], 3, ''], ganancias: ['Ganancias fuertes', [['Grupo Pinar Polanco · Carlos', '$279,200 a $402,100. +44%.', '+$122,900', ''], ['Rosa de Sal · José Luis', 'Cliente nuevo. Último pedido hace 1 día.', '+$98,400', ''], ['Hacienda Tres Cruces · José Luis', '$163,600 a $214,300. +31%.', '+$50,700', '']], 3, ''], embudo: { sin: '4 sin etapa', ganar: ['Por ganar: $920,000 al año', 'en 25 cuentas que todavía no compran regular.', 'Abrir Lo que viene', ''], etapas: [['Contacto inicial', '11', '$380,000', 16, 'Estimado al año si llegan a comprar.'], ['En proceso', '14', '$540,000', 23, 'Estimado al año si llegan a comprar.'], ['Catalogado', '19', '$612,400', 26, 'Vendido en 2026.'], ['Compra regular', '27', '$2,388,500', 100, 'Vendido en 2026.']] }, personas: GENTE4, persona: 'Equipo', filtros: [['Todas', 75, 'n'], ['Ya les tocaba', 6, 'a'], ['Al corriente', 62, 'g'], ['Inactivas', 7, 'n'], ['Con copeo', 14, 'n']], filtro: 'Todas', orden: 'La que más compra primero', anios: ['2025', '2026'], vacio: '', resto: 'Ver las 75', filas: [_y('Grupo Pinar Polanco', 'Carlos', '$291,800', '$279,200', '$402,100', ['+$122,900 · +44%', 'g'], '$414,700', '26 pedidos', '14 días', ['Al corriente', 'g'], '12 dic', 'Chenin Blanc, Rosado'), _y('Hacienda Tres Cruces', 'José Luis', '$171,900', '$163,600', '$214,300', ['+$50,700 · +31%', 'g'], '$222,600', '20 pedidos', '18 días', ['Al corriente', 'g'], '11 dic', 'Chenin Blanc'), _y('Ópalo Distribución', 'Carlos', '$236,400', '$224,800', '$197,800', ['−$27,000 · −12%', 'r'], '$209,400', '12 pedidos', '30 días', ['Al corriente', 'g'], '9 dic'), _y('Hotel Piedra Viva', 'José Luis', '$159,300', '$152,800', '$186,400', ['+$33,600 · +22%', 'g'], '$192,900', '14 pedidos', '25 días', ['Al corriente', 'g'], '2 dic', 'Rosado'), _y('Bistró Lumbre', 'Carlos', '$158,900', '$151,100', '$163,200', ['+$12,100 · +8%', 'g'], '$171,000', '17 pedidos', '21 días', ['Al corriente', 'g'], '15 dic', 'Chenin Blanc'), _y('Cantina Los Arcos', 'José Luis', '$157,400', '$149,600', '$122,700', ['−$26,900 · −18%', 'r'], '$130,500', '15 pedidos', '21 días', ['Al corriente', 'g'], '14 dic'), _y('Mesón Tula, Condesa', 'Carlos', '$126,100', '$119,600', '$88,500', ['−$31,100 · −26%', 'r'], '$95,000', '9 pedidos', '33 días', ['Ya le tocaba', 'a'], '2 nov')] };

export function _stat_comp(s) {
  const v = s['v'] + (s['de'] ? ` <span style="font-size: 17px; color: #c9c4b7;">${s['de']}</span>` : '');
  if (py.t(s['barras'])) {
    return d_stat_chart(s['l'], v, mes_bars(s['barras'], s['que']), s['t']);
  }
  return d_stat(s['l'], v, s['t'], s['pct'], undefined, undefined, undefined, s['tono']);
}

export function _nadie(titulo, t) {
  return `<section style="border: 1px solid ${RULE}; background: ${CARD}`
    + `; border-radius: 14px; padding: 14px 18px;"><h2 style="font-size: 17px; font-weight: 700;">${titulo}</h2><p style="font-size: 14px; color: ${MUTED}`
    + `; margin-top: 4px;">${t}</p></section>`;
}

export function comova_comp(d = COMOVA_COMP) {
  const b = band('Cuentas', CT, 'Cómo va cada una', d['banda'].map((s) => _stat_comp(s)));
  const P = d['perdidas'];
  const G = d['ganancias'];
  const perd = P[1].length ? urg_block(P[0], P[2], P[1].map(([t, s, tag, a]) => ir(t_item(t, s, chip(tag, 'r'), undefined, REDL), a))) : _nadie(P[0], P[3]);
  const gan = G[1].length ? tint_block(G[0], G[2], G[1].map(([t, s, tag, a]) => ir(t_item(t, s, chip(tag, 'g')), a))) : _nadie(G[0], G[3]);
  function stage(n, c, v, w, note) {
    return `<div style="min-width: 0;"><p style="font-weight: 650;">${n} <span class="num" style="color: ${MUTED}; font-weight: 500;">${c}`
    + `</span></p><p class="num" style="font-size: 19px; font-weight: 700; margin-top: 2px;">${v}</p><div style="margin: 7px 0 6px;">`
    + `${sbar(w, null, ACC, RULE, 6)}</div><p style="font-size: 13px; color: ${MUTED};">${note}</p></div>`;
  }
  const E = d['embudo'];
  const W = E['ganar'];
  const emb = `<section style="border: 1px solid ${RULE}; background: ${CARD}`
    + `; border-radius: 14px; padding: 14px 18px 16px; margin-bottom: 22px;"><div style="display: flex; justify-content: space-between; align-items: center; gap: 8px 18px; flex-wrap: wrap; margin-bottom: 12px;"><h2 style="font-size: 17px; font-weight: 700; display: flex; gap: 8px; align-items: center;">Embudo `
    + `${E['sin'] ? chip(E['sin'], 'a') : ''}</h2>` + (py.t(W) ? `<p style="font-size: 14.5px;"><b>${W[0]}</b> ${W[1]} ${ir(lnk(W[2]), W[3])}</p>` : '') + `</div><div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 28px;">` + E['etapas'].map(([n, c, v, w, note]) => stage(n, c, v, w, note)).join('') + '</div></section>';
  const three = `<div style="display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 16px;"><div style="flex: 1 1 380px; min-width: 0;">${perd}`
    + `</div><div style="flex: 1 1 380px; min-width: 0;">${gan}</div></div>` + emb;
  const f = filt([py.t(d['personas']) ? people(d['persona'], false, d['personas']) : '', status_tabs(d['filtros'].map(([l, n, k]) => [l, n, k]), d['filtro'])]);
  const al = ['left', 'left', 'right', 'right', 'right', 'right', 'left', 'left', 'left'];
  function sub(t) {
    return `<div class="num" style="font-size: 13px; color: ${MUTED}; white-space: nowrap;">${t}</div>`;
  }
  const rows = d['filas'].map((x) => ir(tr([nm(x['cliente'], x['copeo'] ? 'Copeo: ' + x['copeo'] : ''), nw(x['persona']), num(x['pasado'], false) + sub(`todo el año ${x['todo']}`), num(x['actual']), `<span class="num" style="color: ${(x['dif'][1] === 'g') ? GRN : (x['dif'][1] === 'r') ? RED : MUTED}; font-weight: 650; white-space: nowrap;">`
    + `${x['dif'][0]}</span>`, num(x['doce'], false) + sub(x['pedidos']), mut(nw(x['cada'])), chip(x['ritmo'][0], x['ritmo'][1]), mut(nw(x['ultimo']))], al, undefined, x['k']), x['ir']));
  const A = d['anios'];
  const tbl = sec_h('Año contra año', mut(d['orden'])) + (rows.length ? table(['Cliente', 'Vendedor', `${A[0]} a la fecha`, A[1], 'Diferencia', 'Últimos 12 meses', 'Pide cada', 'Ritmo', 'Último pedido'], rows, al) : `<p style="color: ${MUTED}; padding: 18px 0;">${d['vacio']}</p>`) + (d['resto'] ? lnk(d['resto']) : '');
  return pg(d['titulo'], 'Cuentas', b, three + f + tbl, d['buzon'], d['quien']);
}

export const COMOVA_TEL = { titulo: 'Cómo va cada una, etapa 0', buzon: 1, hero: ['Tus 26 cuentas, venta 2026 al 16 dic', '$1,284,600', '+18% contra 2025 a la misma fecha ($1,088,600)'], banda: [_b('Clientes activos', '22 de 26', 'Pidieron en los últimos 90 días.', undefined, 85), _b('Clientes nuevos este mes', '1', 'Bistró Corredor. En el año: 4, y 3 volvieron a pedir.', undefined, undefined, undefined, [0, 0, 0, 0, 0, 0, 0, 1, 0, 2, 0, 1], 'Clientes nuevos por mes en 2026'), _b('Pedido promedio', '$12,500', '9 pedidos en diciembre.')], perdidas: ['Pérdidas críticas', [['Cantina Los Arcos', '$149,600 a $122,700. Pide menos Rosado desde septiembre.', '−$26,900', ''], ['Fonda Ámbar', '$89,100 a $79,300. Dejó de pedir el Tinto Joven en octubre.', '−$9,800', '']], 2, ''], ganancias: ['Ganancias fuertes', [['Rosa de Sal', 'Cliente nuevo. Último pedido hace 1 día.', '+$98,400', ''], ['Hacienda Tres Cruces', '$163,600 a $214,300. +31%.', '+$50,700', ''], ['Hotel Piedra Viva', '$152,800 a $186,400. +22%.', '+$33,600', '']], 3, ''], filtros: [['Todas', 26, 'n'], ['Ya les tocaba', 2, 'a'], ['Al corriente', 23, 'g'], ['Inactivas', 1, 'n'], ['Con copeo', 6, 'acc']], filtro: 'Todas', nota: 'La que más compra primero.', anio: '2026', vacio: '', resto: 'Ver las 26', filas: [['Hacienda Tres Cruces', '$214,300', '+31%', 'g', 'Compra regular · cada 18 días · último 11 dic', '2025 completo $171,900 · 12 meses $222,600', [['Copeo: Chenin Blanc', 'acc']], ''], ['Hotel Piedra Viva', '$186,400', '+22%', 'g', 'Catalogado · cada 25 días · último 2 dic', '2025 completo $159,300 · 12 meses $192,900', [['Copeo: Rosado', 'acc']], ''], ['La Mezcalera del Jardín', '$151,900', '+9%', 'g', 'Compra regular · cada 20 días · último 5 dic', '2025 completo $146,000 · 12 meses $158,500', [['Copeo: Rosado', 'acc']], ''], ['Cantina Los Arcos', '$122,700', '−18%', 'r', 'Compra regular · cada 21 días · último 14 dic', '2025 completo $157,400 · 12 meses $130,500', [], ''], ['Terraza Nopal', '$61,200', '+4%', 'g', 'Catalogado · cada 24 días · último 9 dic', '2025 completo $61,900 · 12 meses $64,300', [], '']], embudo: { filas: [['Contacto inicial', 3], ['En proceso', 4], ['Catalogado', 8], ['Compra regular', 11]], tope: 11 } };

export function comova_tel(d = COMOVA_TEL) {
  const H = d['hero'];
  const band = p_band([p_tabs(CT, 'Cómo va cada una'), p_hero(H[0], H[1], H[2]), p_stats(d['banda'].map((s) => py.t(s['barras']) ? p_stat_x(s['l'], s['v'], s['t'], mes_bars(s['barras'], s['que'])) : p_stat(s['l'], s['v'], s['t'], s['pct'], undefined, s['tono'])).join(''), false)]);
  const P = d['perdidas'];
  const G = d['ganancias'];
  const perd = P[1].length ? p_block(P[0], P[2], P[1].map(([n, t, tag, a], i) => ir(p_row(n, t, chip(tag, 'r'), i < P[1].length - 1, undefined, REDL), a)).join('')) : `<p style="margin: 16px 16px 0; font-size: 14px; color: ${MUTED};"><b style="color: ${INK};">${P[0]}:</b> ${P[3]}</p>`;
  const gan = G[1].length ? `<section style="margin: 12px 16px 0; border: 1px solid ${GRNL}; background: ${GRNT}`
    + `; border-radius: 12px; padding: 10px 14px 2px;"><h2 style="font-size: 16px; font-weight: 700; display: flex; align-items: center; gap: 8px;">${G[0]} `
    + `${chip(String(G[2]), 'g')}</h2>` + G[1].map(([n, t, tag, a], i) => ir(p_row(n, t, chip(tag, 'g'), i < G[1].length - 1, undefined, GRNL), a)).join('') + '</section>' : `<p style="margin: 12px 16px 0; font-size: 14px; color: ${MUTED};"><b style="color: ${INK};">${G[0]}:</b> ${G[3]}</p>`;
  const chips = p_chips(d['filtros'].map(([l, n, k]) => [l, n, TONO[k]]), d['filtro'], '18px 16px 2px');
  const F = d['filas'];
  function a(n, v, dd, k, m, m2, tags, line) {
    const ex = (m ? meta(m) : '') + (m2 ? meta(m2) : '') + (tags.length ? `<span style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 5px;">${tags.map(([t, c]) => chip(t, c)).join('')}</span>` : '');
    return p_row(n, `<span class="num" style="color: ${INK}; font-weight: 650;">${v}</span> en ${d['anio']}`, dd ? chip(dd, k) : '', line, ex);
  }
  const lst = '<div style="padding: 2px 16px 0;">' + (F.length ? F.map(([n, v, dd, k, m, m2, tags, r], i) => ir(a(n, v, dd, k, m, m2, tags, i < F.length - 1), r)).join('') : _vacio(d['vacio'])) + (d['resto'] ? p_link(d['resto']) : '') + '</div>';
  const E = d['embudo'];
  const emb = p_sec('Embudo: en qué etapa está cada cuenta', '', p_bars(E['filas'].map(([n, c]) => [n, c]), E['tope'], '{}', 118, 28), 16);
  const body = p_top(d['buzon']) + band + perd + gan + chips + p_hint(d['nota']) + lst + emb + p_foot('Cuentas');
  return [d['titulo'], body];
}

export function _d(cuenta, lugar, contacto, tel, correo, atiende, copeo, encuesta, sel = false, k = '', no = 'No', pide = true) {
  return { k: k, cuenta: cuenta, lugar: lugar, contacto: contacto, tel: tel, correo: correo, atiende: atiende, copeo: copeo, no: no, pide: pide, encuesta: encuesta, sel: sel };
}

export const DIRECTORIO_COMP = { titulo: 'Directorio, final', panel: '', buzon: 4, quien: 'Eric · Dirección', vivo: false, busca: '', nueva: true, banda: [_b('Cuentas en el libro', '88', '75 en México · 13 en Estados Unidos.'), _b('Con datos completos', '61', 'Meta: 88 de 88 el lunes 28.', 'de 88', 69), _b('Sin correo', '19', 'Sin persona de contacto: 8.', undefined, undefined, 'a'), _b('Encuestas del trimestre', '19 contentos', 'De 22 respuestas. 2 regulares y 1 no contento: hay que llamarle.'), _b('Les toca encuesta', '9', 'Clientes activos sin encuesta en 90 días.', undefined, undefined, 'a')], falta: ['Faltan datos en 27 cuentas.', 'Cada una necesita persona de contacto, teléfono y correo.', ['José Luis: 5', 'Carlos: 12', 'Daniel: 10']], filtros: [['Todas', 88, 'n'], ['Incompletas', 27, 'a'], ['México', 75, 'n'], ['Estados Unidos', 13, 'n'], ['Con copeo', 14, 'n'], ['Les toca encuesta', 9, 'a']], filtro: 'Todas', nota: 'Por zona y por nombre. Una fila abre a su gente, su copeo y su encuesta.', vacio: '', resto: 'Ver las 88', grupos: [['Bajío', 26, [_d('Cantina Los Arcos', 'Cantina · San Miguel', 'Rubén Lara, dueño', '415 555 0101', true, 'José Luis', null, ['No contento · 2 nov', 'r']), _d('Hacienda Tres Cruces', 'Hotel · San Miguel', 'Paola Ibarra, eventos', '415 555 0102', true, 'José Luis', ['Chenin Blanc', 'acc'], ['Contenta · 12 oct', 'g']), _d('Hotel Piedra Viva', 'Hotel · San Miguel', 'Mariana Ruiz, compras', '415 555 0100', false, 'José Luis', ['Rosado', 'acc'], ['Le toca', 'a'], true), _d('La Mezcalera del Jardín', 'Bar · San Miguel', 'Sofía Luna, bar', '415 555 0103', true, 'José Luis', ['Rosado', 'acc'], ['Contenta · 5 nov', 'g'])]], ['CDMX y Centro', 37, [_d('Bistró Lumbre', 'Restaurante · Roma Norte', 'Renata Cruz, gerente', '55 5555 0104', true, 'Carlos', ['Chenin Blanc', 'acc'], ['Enviada hace 3 días', 'n']), _d('Comedor Arena', 'Restaurante · Condesa', 'Luis Tapia, dueño', '', true, 'Daniel', null, ['Le toca', 'a']), _d('Grupo Pinar Polanco', 'Grupo · Polanco', 'Andrés Lozano, sommelier', '55 5555 0105', true, 'Carlos', ['Chenin Blanc, Rosado', 'acc'], ['Contento · 30 sep', 'g']), _d('Ópalo Distribución', 'Distribuidor · CDMX', 'Jorge Medina, director', '55 5555 0106', false, 'Carlos', null, ['Le toca', 'a'])]], ['Estados Unidos · Texas', 13, []]], usa: { titulo: 'Distribuidores en Estados Unidos', nota: 'Cajas enviadas en 2026, del reporte del importador', filas: [['Hill Country Wine Co.', 'Texas', '41'], ['Front Range Beverage', 'Colorado', '28'], ['Gulf Coast Spirits', 'Texas', '19'], ['Prairie Wine Partners', 'Illinois', '12']], resto: 'Ver los 12' }, ficha: { sin: '', antes: 'Hotel · San Miguel · la atiende José Luis', nombre: 'Hotel Piedra Viva', acciones: [['WhatsApp', 'wa'], ['Llamar', 'tel']], editar: true, gente: [['Mariana Ruiz', 'compras', [['415 555 0100', false], ['correo', true]]], ['Darío Peña', 'chef', [['415 555 0107', false], ['sin correo', false]]], ['Lucía Ortiz', 'cuentas por pagar', [['415 555 0108', false], ['con correo', false]]]], datos: [['Entrega', 'Aldama 53, Centro. Recibe martes y jueves, de 9 a 12.'], ['Copeo', 'Rosado, 12 botellas al mes. Lo confirmó José Luis el 2 dic.'], ['Encuesta', 'Le toca. La última, el 14 sep: contenta.']], encuesta: { para: 'Encuesta para Mariana Ruiz', texto: 'Hola Mariana, soy Eric, de Dos Búhos. Gracias por tenernos en el hotel este año. ¿Me regalas 20 segundos para decirnos cómo te hemos atendido? Es una carita y un comentario.', enviar: 'Enviar por WhatsApp', cambiar: 'Cambiar el mensaje', nota: 'La puede mandar quien lleva la cuenta o Dirección. Queda como contacto de quien la manda; la respuesta también, y si no está contenta les avisa a los dos en Urgente.' }, enlaces: [] } };

export const _MISS = `<span style="color: ${AMB}; font-weight: 650;">Falta</span>`;

export function directorio_ficha_comp(F) {
  let P, Q, i, x;
  function per(n, role, partes) {
    return `<div style="padding: 9px 0; border-bottom: 1px solid ${RULE};"><p style="font-weight: 650;">` + (role ? `${n} <span style="font-weight: 400; color: ${MUTED};">· ${role}</span>` : n) + `</p><p style="font-size: 14px;" class="num">${partes.map(([t, falta]) => falta ? _MISS + ' ' + t : t).join(' · ')}</p></div>`;
  }
  const A = F['acciones'];
  const E = F['encuesta'];
  P = [`<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: ${MUTED}; font-weight: 650;">`
    + `${F['antes']}</p>\n<h2 style="font-family: ${SERIF}; font-weight: 500; font-size: 26px; line-height: 1.1;">${F['nombre']}</h2></div>`
    + `${icon_btn('x', 'Cerrar', undefined, INK)}</div>`];
  if (A.length || py.t(F['editar'])) {
    P.push(`<div style="display: flex; gap: 8px;">${A.map(([t, i]) => btn(t, i, 'sec', true)).join('')}${F['editar'] ? btn('Editar', null, 'sec') : ''}</div>`);
  }
  const G = F['gente'];
  const nadie = F['sin'] ? `<p style="font-size: 14.5px; margin-top: 4px; color: ${MUTED};">${F['sin']}</p>` : `<p style="font-size: 14.5px; margin-top: 4px;">${_MISS} la persona de contacto.</p>`;
  P.push(`<div>${h2('Su gente')}` + (G.length ? G.map(([n, r, pp]) => per(n, r, pp)).join('') : nadie) + '</div>');
  if (F['datos'].length) {
    P.push('<div>' + F['datos'].map(([k, v]) => kvd(k, v, 90)).join('') + '</div>');
  }
  if (py.t(E)) {
    P.push(`<div style="border: 1px solid ${FIELD}`
    + `; border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 10px;">\n<p style="font-size: 13px; font-weight: 700; color: `
    + `${ACC};">${E['para']}</p>\n<p style="font-size: 14.5px;">${E['texto']} ${chip('Liga de la encuesta', 'n', true)}`
    + `</p>\n<div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">${btn(E['enviar'], 'wa')}${E['cambiar'] ? sbtn(E['cambiar']) : ''}`
    + `</div>\n<p style="font-size: 13px; color: ${MUTED};">${E['nota']}</p></div>`);
  }
  if (F['enlaces'].length) {
    P.push('<div style="display: flex; flex-wrap: wrap; gap: 4px 18px;">' + py.iter(F['enlaces']).map((t) => lnk(t)).join('') + '</div>');
  }
  if ((F['hilo'] ?? null)) {
    Q = [P[0], P[1], notas_bloque(F['hilo'])];
    for ([i, x] of py.enumerate(py.iter(P))) {
      if (i >= 2) {
        Q.push(x);
      }
    }
    P = Q;
  }
  return card(P.join('\n'));
}

export function directorio_comp(d = DIRECTORIO_COMP) {
  let L, n, t, x;
  const b = band('Cuentas', CT, 'Directorio', d['banda'].map((s) => _stat_comp(s)), d['nueva'] ? btn('Nueva cuenta', 'plus') : '');
  const Fa = d['falta'];
  const falta = py.t(Fa) ? `<div style="border: 1px solid ${REDL}; background: ${REDT}`
    + `; border-radius: 12px; padding: 10px 14px; margin-bottom: 14px; display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center;"><p style="flex: 1 1 320px;"><b style="color: `
    + `${RED};">${Fa[0]}</b> ${Fa[1]}</p><div style="display: flex; gap: 6px; flex-wrap: wrap;">${Fa[2].map((t) => chip(t, 'r')).join('')}</div></div>` : '';
  const campo = d['vivo'] ? `<input id="busca-dir" value="${d['busca']}`
    + `" placeholder="Buscar cuenta, persona, teléfono o ciudad" autocomplete="off" style="flex: 1; min-width: 0; min-height: 42px; border: 0; outline: 0; background: transparent; font: inherit; color: `
    + `${INK};">` : '<span>Buscar cuenta, persona, teléfono o ciudad</span>';
  const search = `<label style="flex: 1 1 240px; display: flex; align-items: center; gap: 8px; min-height: 44px; border: 1px solid ${FIELD}`
    + `; border-radius: 10px; padding: 0 12px; color: ${MUTED};">${ic('search', 18)}${campo}</label>`;
  const f = `<div style="display: flex; flex-wrap: wrap; gap: 10px 14px; align-items: center; margin-bottom: 12px;">${search}` + status_tabs(d['filtros'].map(([l, n, k]) => [l, n, k]), d['filtro']) + '</div>';
  const ok = `<span style="color: ${GRN}; font-weight: 650;">Sí</span>`;
  function grp(t, n) {
    return `<tr><td colspan="8" style="padding: 16px 0 6px; font-weight: 700; border-bottom: 1px solid ${RULE};">${t} <span class="num" style="color: ${MUTED}`
    + `; font-weight: 500;">${n}</span></td></tr>`;
  }
  function r(x) {
    const falta = x['pide'] ? _MISS : mut('—');
    return tr([nm(x['cuenta'], x['lugar']), x['contacto'] ? x['contacto'] : falta, x['tel'] ? num(x['tel'], false) : falta, x['correo'] ? ok : falta, nw(x['atiende']), py.t(x['copeo']) ? chip(x['copeo'][0], x['copeo'][1]) : mut(x['no']), py.t(x['encuesta']) ? chip(x['encuesta'][0], x['encuesta'][1]) : ''], undefined, x['sel'], x['k']);
  }
  const rows = [];
  for ([t, n, L] of d['grupos']) {
    rows.push(grp(t, n));
    for (x of L) {
      rows.push(r(x));
    }
  }
  const U = d['usa'];
  const usd = py.t(U) ? `<section style="margin-top: 26px;">${sec_h(U['titulo'], mut(U['nota']))}` + table(['Distribuidor', 'Estado', 'Cajas'], U['filas'].map(([n, e, c]) => tr([nm(n), e, num(c)], ['left', 'left', 'right'])), ['left', 'left', 'right']) + (U['resto'] ? lnk(U['resto']) : '') + '</section>' : '';
  const left = falta + f + hint(d['nota']) + (rows.length ? table(['Cuenta', 'Contacto', 'Teléfono', 'Correo', 'Atiende', 'Copeo', 'Encuesta'], rows) : `<p style="color: ${MUTED}; padding: 18px 0;">${d['vacio']}</p>`) + (d['resto'] ? lnk(d['resto']) : '') + usd;
  const right = d['panel'] ? d['panel'] : py.t(d['ficha']) ? directorio_ficha_comp(d['ficha']) : card_vacia('Ninguna cuenta elegida', 'Elige una cuenta de la lista para ver a su gente, su copeo y su encuesta.');
  return pg(d['titulo'], 'Cuentas', b, split(left, right), d['buzon'], d['quien']);
}

export const DIRECTORIO_TEL = { titulo: 'Directorio del vendedor, final', buzon: 1, vivo: false, busca: '', banda: [['Directorio completo', '21 de 26', 'Meta: 26 de 26 el lunes 28.', 81, null], ['Sirven por copa', '6', 'En noviembre: 4.', null, null]], filtros: [['Todas', 26, 'n'], ['Incompletas', 5, 'a'], ['Con copeo', 6, 'acc'], ['Les toca encuesta', 3, 'a']], filtro: 'Todas', nota: 'Por nombre. Toca una cuenta para ver a su gente, llamar o escribir.', vacio: '', resto: 'Ver las 26', filas: [['Bistró Corredor', 'Iván Soto, gerente', '415 555 0111', [['Encuesta: contento', 'g']], ''], ['Café Arriero', 'Falta el comprador', '415 555 0112', [['Falta comprador', 'a'], ['Falta correo', 'a']], ''], ['Cantina Los Arcos', 'Rubén Lara, dueño', '415 555 0101', [['Encuesta: no contento', 'r']], ''], ['Casa Olmo', 'Elena Prado, eventos', '415 555 0113', [['Encuesta: le toca', 'a']], ''], ['Fonda Ámbar', 'Tere Aguilar, dueña', '415 555 0114', [['Copeo: Chenin Blanc', 'acc']], ''], ['Hacienda Tres Cruces', 'Paola Ibarra, eventos', '415 555 0102', [['Copeo: Chenin Blanc', 'acc'], ['Encuesta: contenta', 'g']], ''], ['Hotel Piedra Viva', 'Mariana Ruiz, compras', '415 555 0100', [['Copeo: Rosado', 'acc'], ['Falta correo', 'a']], '']] };

export function directorio_tel(d = DIRECTORIO_TEL) {
  const campo = d['vivo'] ? `<input id="busca-dir" value="${d['busca']}`
    + `" placeholder="Buscar cuenta, persona o teléfono" autocomplete="off" style="flex: 1; min-width: 0; min-height: 46px; border: 0; outline: 0; background: transparent; font: inherit; color: `
    + `${BANDTXT};">` : '<span>Buscar cuenta, persona o teléfono</span>';
  const band = p_band([p_tabs(CT, 'Directorio'), `<label style="display: flex; align-items: center; gap: 8px; min-height: 48px; border-radius: 12px; background: #5a5852; padding: 0 12px; color: `
    + `${BANDTXT}; margin-bottom: 2px;">${ic('search', 20)}${campo}</label>`, p_stats(d['banda'].map(([l, v, t, pct, k]) => p_stat(l, v, t, pct, undefined, k)).join(''), false)]);
  const chips = p_chips(d['filtros'].map(([l, n, k]) => [l, n, TONO[k]]), d['filtro']);
  const F = d['filas'];
  function fila(n, who, tel, tags, line) {
    const t = tags.map(([x, k]) => chip(x, k)).join('');
    const ex = (tel ? meta(tel) : '') + (t ? `<span style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 5px;">${t}</span>` : '');
    return p_row(n, who, '', line, ex);
  }
  const lst = '<div style="padding: 2px 16px 0;">' + (F.length ? F.map(([n, who, tel, tags, a], i) => ir(fila(n, who, tel, tags, i < F.length - 1), a)).join('') : _vacio(d['vacio'])) + (d['resto'] ? p_link(d['resto']) : '') + '</div>';
  const body = p_top(d['buzon']) + band + chips + p_hint(d['nota']) + lst + p_foot('Cuentas');
  return [d['titulo'], body];
}
