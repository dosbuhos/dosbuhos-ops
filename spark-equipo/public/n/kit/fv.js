// Written by diseno/kit/convierte.py from diseno/kit/fv.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import { band, card, nm, split, table, tr } from './desk.js';
import { filt, hint, mut, pg, sbtn } from './fd.js';
import { AMBL, FIELD, GRNL, REDL, d_stat, p_band, p_block, p_check, p_chips, p_foot, p_hint, p_kv, p_link, p_sheet, p_stat, p_stats, p_tabs, p_top, sheet_head } from './fl.js';
import { camp } from './fp.js';
import { card_vacia } from './fs.js';
import { ACC, AMB, AMBT, GRN, GRNT, GROUND, INK, MUTED, RED, REDT, RULE, SERIF, btn, chip, icon_btn, status_tabs } from './lib.js';
import { lab, seg_btns } from './phone.js';

export const TONO = { n: MUTED, acc: ACC, r: RED, g: GRN };

export function _t(titulo, sub, cuando, tono = 'n', prioridad = 'Normal', campana = '', k = '') {
  return { k: k, titulo: titulo, sub: sub, cuando: cuando, tono: tono, prioridad: prioridad, campana: campana };
}

export const TAREAS_TEL = { buzon: 1, banda: [['Por hacer', '38', '4 son de prioridad alta. Esta semana: 7.', null, null], ['Vencidas', '1', 'La semana pasada: 2.', null, 'r'], ['Hechas a tiempo en diciembre', '4 de 5', '', 80, null]], filtros: [['Por hacer', 38, 'n'], ['Alta', 4, 'acc'], ['Vencidas', 1, 'r'], ['Hechas', 5, 'g']], filtro: 'Por hacer', nota: 'Por fecha. Las de prioridad alta llevan la etiqueta Alta.', vencidas: [_t('Pasar tus clientes a tu correo de la bodega', 'De Eric · era para el lunes 14', 'Vencida 2 días', 'r')], grupos: [['Vence hoy', 1, [_t('Enviar cotización a Casa Olmo', 'De Eric · 12 cajas de Rosado para eventos', 'Hoy', 'a', undefined, 'Seguimientos vencidos')]], ['En siete días', 5, [_t('Nube Baja: propuesta de carta de invierno', 'De Eric · Diane revisa los vinos antes de enviar', 'Vie 18', 'n', 'Alta', 'Crecer 2027'), _t('Lista de 15 restaurantes de lujo en San Miguel', 'De Eric · nombre, comprador y si ya nos conocen', 'Vie 18', 'n', 'Alta', 'Crecer 2027'), _t('Proponer 2 fechas fijas de capacitación en enero', 'De Eric', 'Sáb 19', 'n', undefined, 'Plan Q1 2027'), _t('Llamar a 2 cuentas cerca de la bonificación del 8%', 'De Eric · Fonda Ámbar y Rosa de Sal', 'Lun 21', 'n', undefined, 'Bonificación 8%'), _t('Querétaro: 10 restaurantes para invitar a la bodega', 'De Eric · para la comida de enero', 'Mar 22', 'n', 'Alta', 'Crecer 2027')]], ['Después', 31, [_t('Completar el directorio de tus cuentas', 'De Eric · teléfono, correo y comprador de cada una', 'Lun 28', 'n', 'Baja'), _t('Proponer 2 viajes de venta para el primer trimestre', 'De Eric · destino, fechas y a quién vas a ver', 'Lun 28', 'n', undefined, 'Plan Q1 2027')]]], resto: 'Ver las 29 restantes' };

export function tareas_tel(d = TAREAS_TEL) {
  function fila(t, line = true) {
    return p_check(t['titulo'], t['sub'], t['cuando'], t['tono'], t['prioridad'], t['campana'] ? camp(t['campana']) : '', line, undefined, t['k']);
  }
  function grp(t, n) {
    return `<h2 style="font-size: 14px; font-weight: 700; color: ${MUTED}; padding: 16px 0 0; display: flex; justify-content: space-between;">${t}`
    + `<span class="num">${n}</span></h2>`;
  }
  const band = p_band([p_tabs(['Inicio', 'Tareas'], 'Tareas'), p_stats(d['banda'].map(([l, v, s, pct, tono], i) => p_stat(l, v, s, pct, null, tono, i === 0)).join(''))]);
  const chips = p_chips(d['filtros'].map(([l, n, k]) => [l, n, TONO[k]]), d['filtro']);
  const V = d['vencidas'];
  const G = d['grupos'].filter((g) => g[2].length).map((g) => g);
  const venc = V.length ? p_block('Vencidas', V.length, V.map((t, i) => fila(t, i < V.length - 1)).join('')) : '';
  const lst = '<div style="padding: 0 16px;">' + G.map(([t, n, L], gi) => grp(t, n) + L.map((x, i) => fila(x, !((gi === G.length - 1) && (i === L.length - 1)))).join('')).join('') + (d['resto'] ? p_link(d['resto']) : '') + '</div>';
  const body = p_top(d['buzon']) + band + chips + p_hint(d['nota']) + venc + lst + p_foot('Inicio', undefined, 'Nueva tarea');
  return ['Tareas del vendedor, final', body];
}

export function _f(cuando, tono, titulo, quien, campana, prioridad, sel = false, k = '') {
  return { k: k, cuando: cuando, tono: tono, titulo: titulo, quien: quien, campana: campana, prioridad: prioridad, sel: sel };
}

export const TAREAS_COMP = { buzon: 4, quien: 'Eric · Dirección', banda: [['Por hacer', '68', 'José Luis 38 · Carlos 30. De prioridad alta: 9.', null, null], ['Vencidas', '5', 'La semana pasada: 3. La más vieja: 6 días.', null, 'r'], ['Vencen en siete días', '14', '6 son de la campaña Crecer 2027.', null, null], ['Hechas a tiempo en diciembre', '82%', '9 de 11. Noviembre: 64%.', 82, null]], personas: [['Todos', '', 'n'], ['José Luis', 38, 'n'], ['Carlos', 30, 'n'], ['Daniel', 0, 'n']], persona: 'Todos', estados: [['Por hacer', 68, 'n'], ['Alta', 9, 'n'], ['Vencidas', 5, 'r'], ['Hechas', 11, 'g']], estado: 'Por hacer', campanas: ['Todas las campañas', 'Crecer 2027 · 21', 'Plan Q1 2027 · 9', 'Catas virtuales · 3', 'Bonificación 8% · 6', 'Recuperar 2027 · 2', 'Seguimientos vencidos · 7'], campana: 'Todas las campañas', nota: 'Por fecha. La prioridad alta va marcada y tiene su filtro.', filas: [_f('Vencida 2 días', 'r', 'Monterrey: cata para restaurantes con Norvin', 'Carlos', 'Crecer 2027', 'Alta', true), _f('Vencida 2 días', 'r', 'Pasar sus clientes a su correo de la bodega', 'José Luis', '', 'Normal'), _f('Hoy', 'a', 'Enviar cotización a Casa Olmo', 'José Luis', 'Seguimientos vencidos', 'Normal'), _f('Vie 18', 'n', '3 catas virtuales: elegir vinos y enviar', 'Carlos', 'Catas virtuales', 'Alta'), _f('Vie 18', 'n', 'Nube Baja: propuesta de carta de invierno', 'José Luis', 'Crecer 2027', 'Alta'), _f('Vie 18', 'n', 'Lista de 15 restaurantes de lujo en San Miguel', 'José Luis', 'Crecer 2027', 'Alta'), _f('Sáb 19', 'n', 'Proponer cierres de inicio de año', 'Carlos', 'Plan Q1 2027', 'Normal'), _f('Lun 21', 'n', 'Llamar a 3 cuentas cerca de la bonificación del 8%', 'Carlos', 'Bonificación 8%', 'Normal'), _f('Lun 28', 'n', 'Completar el directorio de sus cuentas', 'Los tres', '', 'Baja')], ficha: { antes: 'Carlos · Crecer 2027 · la pidió Eric el 11 dic', titulo: 'Monterrey: cata para restaurantes con Norvin', detalle: 'Proponer a Norvin una cata en enero para 8 grupos de restaurantes de San Pedro, con muestras de nuestra parte.', aviso: ['r', 'Vencida', 'Era para el lunes 14', 'Último contacto de Carlos con Norvin: ayer, llamada. "Acepta la cata; propone el 21 de enero."'], prioridad: 'Alta', principal: 'Marcar hecha', admin: true, cuenta: true, cierre: null, notas: [['Carlos, ayer:', 'Norvin confirma interés; falta lista de restaurantes y fecha.']] } };

export const AVISO = { r: [REDT, REDL, RED], a: [AMBT, AMBL, AMB], g: [GRNT, GRNL, GRN], n: ['#ebe6da', RULE, MUTED] };

export function tareas_comp(d = TAREAS_COMP) {
  let otros, principal;
  const b = band('Tareas', ['Inicio', 'Tareas'], 'Tareas', d['banda'].map(([l, v, s, pct, tono]) => d_stat(l, v, s, pct, undefined, undefined, undefined, tono)), btn('Agregar tarea', 'plus'));
  const f = filt([status_tabs(d['personas'], d['persona']), status_tabs(d['estados'], d['estado'])]);
  const camps = '<div style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; align-items: center;">' + d['campanas'].map((t) => `<button type="button" style="min-height: 36px; padding: 0 12px; border-radius: 18px; border: 1px solid ${(t === d['campana']) ? INK : RULE}`
    + `; background: ${(t === d['campana']) ? INK : 'transparent'}; color: ${(t === d['campana']) ? '#f6f4ee' : INK}; font-size: 13.5px; font-weight: 600;">`
    + `${t}</button>`).join('') + '</div>';
  const pr = { Alta: chip('Alta', 'acc'), Normal: mut('Normal'), Baja: chip('Baja', 'n') };
  const rows = d['filas'].map((x) => tr([chip(x['cuando'], x['tono']), nm(x['titulo']), x['quien'], mut(x['campana']), pr[x['prioridad']]], undefined, x['sel'], x['k']));
  const left = f + camps + hint(d['nota']) + table(['Para cuándo', 'Tarea', 'De quién es', 'Campaña', 'Prioridad'], rows);
  const F = d['ficha'];
  if (F == null) {
    return pg('Tareas de Dirección, final', 'Inicio', b, split(left, card_vacia('Ninguna tarea elegida', 'Elige una tarea de la lista para verla aquí.')), d['buzon'], d['quien']);
  }
  const [fondo, borde, tinta] = AVISO[F['aviso'][0]];
  const partes = [`<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: ${MUTED}; font-weight: 650;">`
    + `${F['antes']}</p>\n<h2 style="font-family: ${SERIF}; font-weight: 500; font-size: 25px; line-height: 1.15;">${F['titulo']}</h2></div>`
    + `${icon_btn('x', 'Cerrar', undefined, INK)}</div>`];
  if (F['detalle']) {
    partes.push(`<p>${F['detalle']}</p>`);
  }
  partes.push(`<div style="padding: 12px 14px; border-radius: 12px; background: ${fondo}; border: 1px solid ${borde}`
    + `;"><div style="display: flex; justify-content: space-between; gap: 8px;"><span style="font-size: 13px; font-weight: 700; color: ${tinta};">`
    + `${F['aviso'][1]}</span>${chip(F['aviso'][2], F['aviso'][0])}</div>` + (F['aviso'][3] ? `\n<p style="margin-top: 6px;">${F['aviso'][3]}</p>` : '') + '</div>');
  partes.push(`<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Prioridad</p>` + (F['admin'] ? '<div style="display: flex; gap: 8px;">' + ['Alta', 'Normal', 'Baja'].map((p) => sbtn(p, p === F['prioridad'])).join('') + '</div>' : `<p>${py.str(F['prioridad'])}</p>`) + '</div>');
  if (F['cierre'] != null) {
    partes.push(`<div><label for="res" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué resultó</label>\n<textarea id="res" rows="3" placeholder="Lo que hiciste y en qué quedó" style="width: 100%; border: 1px solid `
    + `${py.str(FIELD)}; border-radius: 10px; background: ${py.str(GROUND)}; padding: 10px 12px; font: inherit; color: ${py.str(INK)}; resize: none;">`
    + `${py.str(F['cierre']['nota'])}</textarea>` + (py.t(F['cierre']['error']) ? `<p role="alert" style="font-size: 13px; color: ${py.str(RED)}; margin-top: 6px;">${py.str(F['cierre']['error'])}</p>` : '') + '</div>');
    partes.push(`<div style="display: flex; gap: 8px;">${py.str(btn('Marcar hecha', 'check', 'pri', true))}${py.str(btn('Cancelar', null, 'sec'))}</div>`);
  } else {
    otros = [...(F['cuenta'] ? [sbtn('Registrar contacto', undefined, 'plus')] : []), ...(F['admin'] ? [sbtn('Cambiar fecha', undefined, 'cal'), sbtn('Editar')] : [])];
    principal = (F['principal'] === 'Reabrir') ? btn(F['principal'], null, 'sec', true) : btn(F['principal'], 'check', 'pri', true);
    partes.push(`<div style="display: flex; flex-direction: column; gap: 8px;"><div style="display: flex;">${principal}</div>` + (otros.length ? `\n<div style="display: flex; flex-wrap: wrap; gap: 6px;">${otros.join('')}</div>` : '') + '</div>');
  }
  if (F['notas'].length) {
    partes.push(`<div style="border-top: 1px solid ${RULE}; padding-top: 12px;"><p style="font-size: 13px; color: ${MUTED}; font-weight: 650;">Notas</p>\n` + F['notas'].map(([a, t]) => `<p style="font-size: 14.5px; margin-top: 4px;"><b>${a}</b> ${t}</p>`).join('\n') + '</div>');
  }
  return pg('Tareas de Dirección, final', 'Inicio', b, split(left, card(partes.join('\n'))), d['buzon'], d['quien']);
}

export const TAREA_TEL = { antes: 'Tarea de Eric · Crecer 2027', titulo: 'Nube Baja: propuesta de carta de invierno', detalle: 'Proponer 4 vinos para la carta de invierno, con precio por botella y por copa. Diane revisa antes de enviar.', cuando: ['Viernes 18 dic', 'En 2 días', 'a'], cuenta: 'Hotel Nube Baja', cuenta_corta: 'Nube Baja', pidio: 'Eric, el 11 dic', prioridad: 'Alta', admin: true, hecha: false, nota: '', error: '' };

export const SUBTONO = { a: AMB, r: RED, g: GRN, '': MUTED };

export function tarea_tel(d = TAREA_TEL) {
  let kv;
  kv = p_kv('Para cuándo', d['cuando'][0], d['cuando'][1], undefined, SUBTONO[d['cuando'][2]]);
  if (d['cuenta']) {
    kv += p_kv('Cuenta', d['cuenta'], '<a href="#" style="display: inline-block; padding: 15px 4px; margin: -15px -4px;">Abrir la ficha</a>');
  }
  if (!d['admin']) {
    kv += p_kv('Prioridad', d['prioridad']);
  }
  kv += p_kv('La pidió', d['pidio'], undefined, false);
  const L = ['<div style="padding: 12px 16px 0; display: flex; flex-direction: column; gap: 16px;">'];
  if (d['detalle']) {
    L.push(`<p>${d['detalle']}</p>`);
  }
  L.push(`<div style="border-top: 1px solid ${RULE};">${kv}</div>`);
  if (d['admin']) {
    L.push(`<div>${lab('Prioridad')}${seg_btns(['Alta', 'Normal', 'Baja'], d['prioridad'])}</div>`);
  }
  if (d['hecha']) {
    L.push(`<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué resultó</p><p>${py.str(d['nota'])}</p></div>`);
  } else {
    L.push('<div><label for="res" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué resultó</label>');
    L.push(`<textarea id="res" rows="3" placeholder="Lo que hiciste y en qué quedó" style="width: 100%; border: 1px solid ${FIELD}`
    + `; border-radius: 10px; background: ${GROUND}; padding: 10px 12px; font: inherit; color: ${INK}; resize: none;">${d['nota']}</textarea>` + (d['error'] ? `<p role="alert" style="font-size: 13px; color: ${py.str(RED)}; margin-top: 6px;">${py.str(d['error'])}</p>` : '') + '</div>');
  }
  const otros = [...((d['cuenta'] && !d['hecha']) ? [`<div style="display: flex;">${btn('Registrar contacto con ' + d['cuenta_corta'], 'plus', 'sec', true)}</div>`] : []), ...((d['admin'] && !d['hecha']) ? [`<div style="display: flex;">${btn('Cambiar fecha', 'cal', 'sec', true)}</div>`] : [])];
  if (otros.length) {
    L.push(`<div style="display: flex; flex-direction: column; gap: 8px;">${otros.join('')}</div>`);
  }
  L.push('</div>');
  const principal = d['hecha'] ? btn('Reabrir', null, 'sec', true, 52) : btn('Marcar hecha', 'check', 'pri', true, 52);
  L.push(`<div style="margin-top: auto; padding: 14px 16px 18px;"><div style="display: flex; border-top: 1px solid ${RULE}; padding-top: 14px;">${principal}`
    + `</div></div>`);
  return ['Tarea abierta, final', p_sheet('Tarea', sheet_head(d['antes'], d['titulo']) + L.join('\n'))];
}
