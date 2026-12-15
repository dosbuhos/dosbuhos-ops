// Written by diseno/kit/convierte.py from diseno/kit/r3.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import { band, card, nm, split, table, tr, wrap } from './desk.js';
import { d_stat, d_top } from './fl.js';
import { GRN, INK, MUTED, RULE, SERIF, btn, chip, doc, h2, icon_btn, status_tabs } from './lib.js';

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

export function plan() {
  const b = band('Plan de 90 días', ['Revisión del lunes', 'Plan de 90 días', 'Eventos', 'Promociones y estrategia'], 'Plan de 90 días', [d_stat('Compromisos', '46', '1 dic al 28 feb', null, null), d_stat('Hechos', '18 <span style="font-size: 17px; color: #c9c4b7;">de 46</span>', 'A esta altura el plan pide 16', 39, 35), d_stat('Vencidos', '3', 'Semana pasada: 5', null, null, undefined, 'Ver'), d_stat('Vencen en siete días', '5', '2 son de Dirección', null, null, undefined, 'Ver')], btn('Agregar compromiso', 'plus'));
  const filt = `<div style="display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; margin-bottom: 12px;">`
    + `${status_tabs([['Vencidos', 3, 'r'], ['Esta semana', 5, 'a'], ['Después', 20, 'n'], ['Hechos', 18, 'g']], 'Esta semana')}`
    + `<span style="width: 1px; height: 28px; background: ${RULE};"></span>`
    + `${status_tabs(['Todos', 'Dirección', 'José Luis', 'Carlos', 'Daniel'].map((n) => [n, '', 'n']), 'Todos')}</div>`;
  const R = [['Presupuesto 2027 por persona y plaza', 'Dirección', 'Metas 2027 en Spark antes del 1 de enero', 'Hoy', 'a', true], ['Lista de restaurantes de lujo en San Miguel', 'José Luis', '15 lugares con comprador', 'Vie 18', 'n', false], ['3 catas virtuales con vino enviado', 'Carlos', '3 catas con fecha y vino entregado', 'Vie 18', 'n', false], ['Propuesta de cierres de inicio de año', 'Carlos', 'Vinos, precio y a quién', 'Sáb 19', 'n', false], ['Separar en Zoho las muestras de CDMX', 'Dirección', 'Almacén CDMX con cada muestra', 'Dom 20', 'n', false]];
  const rows = R.map(([t, q, m, d, k, s]) => tr([nm(t), q, `<span style="color: ${MUTED};">${m}</span>`, chip(d, k)], undefined, s));
  const left = filt + table(['Compromiso', 'De quién', 'Se mide', 'Para cuándo'], rows);
  const right = card(`${head_card('Dirección · Plan de 90 días', 'Presupuesto 2027 por persona y plaza')}\n`
    + `${kv('Se mide', 'Metas 2027 cargadas en Spark antes del 1 de enero; lista de precios en Materiales')}${kv('Para cuándo', '<b>Hoy</b>, 16 dic')}`
    + `${kv('Avance', 'José Luis y Carlos listos; falta Daniel y la plaza de Querétaro')}\n<div style="display: flex; gap: 8px; flex-wrap: wrap;">`
    + `${btn('Marcar hecho', 'check')}${btn('Cambiar fecha', 'cal', 'sec')}</div>\n<div><p style="font-size: 13px; color: ${MUTED}`
    + `; font-weight: 650;">Notas de la revisión del lunes</p><p style="font-size: 14.5px; margin-top: 4px;">14 dic: se mueve a hoy; Diane revisa precios de exportación.</p></div>`);
  return doc('Plan de 90 días, propuesta', d_top('Plan') + b + wrap(split(left, right)), 1366, 900, true);
}

export function eventos() {
  const b = band('Eventos', ['Revisión del lunes', 'Plan de 90 días', 'Eventos', 'Promociones y estrategia'], 'Eventos', [d_stat('Por autorizar', '2', 'La más vieja: hace 2 días', null, null, undefined, 'Ver'), d_stat('Botellas en eventos, diciembre', '54', 'Presupuesto del mes: 72', 75, 52), d_stat('Venta atribuida a eventos', '$86,200', '2026. Por cada $1 en vino de evento: $4.10 en venta', null, null, undefined, 'Cómo se calcula'), d_stat('Sin resultado reportado', '1', 'Se reporta 7 días después', null, null, undefined, 'Ver')], btn('Pedir un evento', 'plus'));
  const filt = `<div style="margin-bottom: 12px;">`
    + `${status_tabs([['Por autorizar', 2, 'a'], ['Autorizados', 3, 'n'], ['Por reportar', 1, 'r'], ['Cerrados', 14, 'g']], 'Por autorizar')}</div>`;
  const R = [['Cata para el piso de Casa Olmo', 'José Luis', 'Jue 7 ene', '8 botellas · $2,400', '$18,000', true], ['Capacitación en Ópalo para 3 restaurantes', 'Carlos', 'Mar 12 ene', '12 botellas · $3,600', '$42,000', false]];
  const rows = R.map(([t, q, d, c, v, s]) => tr([nm(t), q, d, `<span class="num">${c}</span>`, `<span class="num">${v}</span>`], ['left', 'left', 'left', 'left', 'right'], s));
  const left = filt + table(['Evento', 'Pide', 'Fecha', 'Vino y costo', 'Venta esperada'], rows) + (`<section style="margin-top: 26px;">${h2('Cómo se autoriza un evento')}\n<ol style="margin: 8px 0 0; padding-left: 20px; font-size: 14.5px; color: `
    + `${MUTED}`
    + `; display: flex; flex-direction: column; gap: 4px;">\n<li>Se pide con números, 15 días antes: a quién va, cuántos, botellas y venta esperada.</li><li>Venta esperada de al menos 3 veces el costo del vino.</li>\n<li>Dirección autoriza; las botellas salen como pedido en $0 en Zoho.</li><li>A los 7 días: nombres, fotos, botellas usadas y pedidos que salieron.</li></ol></section>`);
  const right = card(`${head_card('José Luis · pidió el lunes 14', 'Cata para el piso de Casa Olmo', 'Jueves 7 de enero, 17:00 · 14 meseros y 2 capitanes')}`
    + `\n<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; border-top: 1px solid ${RULE}; border-bottom: 1px solid `
    + `${RULE}; padding: 12px 0;">\n<div><p style="font-size: 12.5px; color: ${MUTED}`
    + `; font-weight: 600;">Costo del vino</p><p class="num" style="font-size: 19px; font-weight: 700;">$2,400</p><p style="font-size: 12.5px; color: `
    + `${MUTED};">8 botellas</p></div>\n<div><p style="font-size: 12.5px; color: ${MUTED}`
    + `; font-weight: 600;">Venta esperada</p><p class="num" style="font-size: 19px; font-weight: 700;">$18,000</p><p style="font-size: 12.5px; color: ${GRN}`
    + `; font-weight: 650;">7.5 veces el costo</p></div>\n<div><p style="font-size: 12.5px; color: ${MUTED}`
    + `; font-weight: 600;">Casa Olmo 2026</p><p class="num" style="font-size: 19px; font-weight: 700;">$64,300</p><p style="font-size: 12.5px; color: `
    + `${MUTED};">Catalogado</p></div></div>\n${kv('Vinos', 'Chenin Blanc, Rosado, Tinto Joven, Tempranillo Gran Reserva')}`
    + `${kv('Objetivo', 'Que el piso venda por copa el Chenin Blanc y el Rosado')}\n<div style="display: flex; gap: 8px; flex-wrap: wrap;">`
    + `${btn('Autorizar', 'check')}${btn('Pedir cambios', null, 'sec')}${btn('No autorizar', null, 'sec')}</div>`);
  return doc('Eventos, propuesta', d_top('Plan') + b + wrap(split(left, right)), 1366, 1000, true);
}
