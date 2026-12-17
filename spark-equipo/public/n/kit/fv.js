// Written by diseno/kit/convierte.py from diseno/kit/fv.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import * as fd from './fd.js';
import * as ff from './ff.js';
import { band, card, lnk, nm, pbar, split, table, tr, urg_block, urg_item } from './desk.js';
import { acts, filt, hint, kvd, mut, num, nw, people, pg, sbtn, segl } from './fd.js';
import { AMBL, CHEV, FIELD, GRNL, REDL, clientes_bloque, d_filtro, d_stat, mezcla_bloque, notas_bloque, p_band, p_bars, p_block, p_check, p_chips, p_count, p_foot, p_h2, p_hint, p_kv, p_link, p_row, p_sec, p_seg, p_sheet, p_stat, p_stats, p_tabs, p_title, p_top, p_yr, sbar, sheet_head } from './fl.js';
import { CT, camp, meta } from './fp.js';
import { card_vacia } from './fs.js';
import { ACC, ACCT, AMB, AMBT, CARD, GRN, GRNT, GROUND, INK, MUTED, RED, REDT, RULE, SERIF, btn, chip, h2, ic, icon_btn, status_tabs } from './lib.js';
import { lab, seg_btns } from './phone.js';
import { head_card } from './r3.js';

export const TONO = { n: MUTED, acc: ACC, r: RED, g: GRN, a: AMB };

export const _Q = '"';

export function ir(html, a = '') {
  return a ? html.replace('>', () => ` data-ir="${a}">`) : html;
}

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

export const TAREAS_COMP = { panel: '', buzon: 4, quien: 'Eric · Dirección', banda: [['Por hacer', '68', 'José Luis 38 · Carlos 30. De prioridad alta: 9.', null, null], ['Vencidas', '5', 'La semana pasada: 3. La más vieja: 6 días.', null, 'r'], ['Vencen en siete días', '14', '6 son de la campaña Crecer 2027.', null, null], ['Hechas a tiempo en diciembre', '82%', '9 de 11. Noviembre: 64%.', 82, null]], personas: [['Todos', '', 'n'], ['José Luis', 38, 'n'], ['Carlos', 30, 'n'], ['Daniel', 0, 'n']], persona: 'Todos', estados: [['Por hacer', 68, 'n'], ['Alta', 9, 'n'], ['Vencidas', 5, 'r'], ['Hechas', 11, 'g']], estado: 'Por hacer', campanas: ['Todas las campañas', 'Crecer 2027 · 21', 'Plan Q1 2027 · 9', 'Catas virtuales · 3', 'Bonificación 8% · 6', 'Recuperar 2027 · 2', 'Seguimientos vencidos · 7'], campana: 'Todas las campañas', nota: 'Por fecha. La prioridad alta va marcada y tiene su filtro.', filas: [_f('Vencida 2 días', 'r', 'Monterrey: cata para restaurantes con Norvin', 'Carlos', 'Crecer 2027', 'Alta', true), _f('Vencida 2 días', 'r', 'Pasar sus clientes a su correo de la bodega', 'José Luis', '', 'Normal'), _f('Hoy', 'a', 'Enviar cotización a Casa Olmo', 'José Luis', 'Seguimientos vencidos', 'Normal'), _f('Vie 18', 'n', '3 catas virtuales: elegir vinos y enviar', 'Carlos', 'Catas virtuales', 'Alta'), _f('Vie 18', 'n', 'Nube Baja: propuesta de carta de invierno', 'José Luis', 'Crecer 2027', 'Alta'), _f('Vie 18', 'n', 'Lista de 15 restaurantes de lujo en San Miguel', 'José Luis', 'Crecer 2027', 'Alta'), _f('Sáb 19', 'n', 'Proponer cierres de inicio de año', 'Carlos', 'Plan Q1 2027', 'Normal'), _f('Lun 21', 'n', 'Llamar a 3 cuentas cerca de la bonificación del 8%', 'Carlos', 'Bonificación 8%', 'Normal'), _f('Lun 28', 'n', 'Completar el directorio de sus cuentas', 'Los tres', '', 'Baja')], ficha: { antes: 'Carlos · Crecer 2027 · la pidió Eric el 11 dic', titulo: 'Monterrey: cata para restaurantes con Norvin', detalle: 'Proponer a Norvin una cata en enero para 8 grupos de restaurantes de San Pedro, con muestras de nuestra parte.', aviso: ['r', 'Vencida', 'Era para el lunes 14', 'Último contacto de Carlos con Norvin: ayer, llamada. "Acepta la cata; propone el 21 de enero."'], prioridad: 'Alta', principal: 'Marcar hecha', admin: true, cuenta: true, cierre: null, notas: [['Carlos, ayer:', 'Norvin confirma interés; falta lista de restaurantes y fecha.']] } };

export const AVISO = { r: [REDT, REDL, RED], a: [AMBT, AMBL, AMB], g: [GRNT, GRNL, GRN], n: ['#ebe6da', RULE, MUTED] };

export function tareas_comp(d = TAREAS_COMP) {
  let otros, principal;
  const b = band('Tareas', ['Inicio', 'Tareas'], 'Tareas', d['banda'].map(([l, v, s, pct, tono]) => d_stat(l, v, s, pct, undefined, undefined, undefined, tono)), btn('Agregar tarea', 'plus'));
  const f = filt([status_tabs(d['personas'], d['persona']), status_tabs(d['estados'], d['estado'])]);
  const camps = d_filtro('Campaña', d['campanas'], d['campana']);
  const pr = { Alta: chip('Alta', 'acc'), Normal: mut('Normal'), Baja: chip('Baja', 'n') };
  const rows = d['filas'].map((x) => tr([chip(x['cuando'], x['tono']), nm(x['titulo']), x['quien'], mut(x['campana']), pr[x['prioridad']]], undefined, x['sel'], x['k']));
  const left = f + camps + hint(d['nota']) + table(['Para cuándo', 'Tarea', 'De quién es', 'Campaña', 'Prioridad'], rows);
  const F = d['ficha'];
  if (d['panel']) {
    return pg('Tareas de Dirección, final', 'Inicio', b, split(left, d['panel']), d['buzon'], d['quien']);
  }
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
  if ((F['extra'] ?? null)) {
    partes.push(F['extra']);
  }
  partes.push(`<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Prioridad</p>` + (F['admin'] ? '<div style="display: flex; gap: 8px;">' + ['Alta', 'Normal', 'Baja'].map((p) => sbtn(p, p === F['prioridad'])).join('') + '</div>' : `<p>${F['prioridad']}</p>`) + '</div>');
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
  if (py.t((F['hilo'] ?? null))) {
    partes.push(notas_bloque(F['hilo']));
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
  if ((d['extra'] ?? null)) {
    L.push(d['extra']);
  }
  L.push(`<div style="border-top: 1px solid ${RULE};">${kv}</div>`);
  if (d['admin']) {
    L.push(`<div>${lab('Prioridad')}${seg_btns(['Alta', 'Normal', 'Baja'], d['prioridad'])}</div>`);
  }
  if (d['hecha']) {
    L.push(`<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué resultó</p><p>${d['nota']}</p></div>`);
  } else {
    L.push('<div><label for="res" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué resultó</label>');
    L.push(`<textarea id="res" rows="3" placeholder="Lo que hiciste y en qué quedó" style="width: 100%; border: 1px solid ${FIELD}`
    + `; border-radius: 10px; background: ${GROUND}; padding: 10px 12px; font: inherit; color: ${INK}; resize: none;">${d['nota']}</textarea>` + (d['error'] ? `<p role="alert" style="font-size: 13px; color: ${RED}; margin-top: 6px;">${d['error']}</p>` : '') + '</div>');
  }
  const otros = [...((d['cuenta'] && !d['hecha']) ? [`<div style="display: flex;">${btn('Registrar contacto con ' + d['cuenta_corta'], 'plus', 'sec', true)}</div>`] : []), ...((d['admin'] && !d['hecha']) ? [`<div style="display: flex;">${btn('Cambiar fecha', 'cal', 'sec', true)}</div>`] : [])];
  if (otros.length) {
    L.push(`<div style="display: flex; flex-direction: column; gap: 8px;">${otros.join('')}</div>`);
  }
  if (py.t((d['hilo'] ?? null))) {
    L.push(notas_bloque(d['hilo']));
  }
  L.push('</div>');
  const principal = d['hecha'] ? btn('Reabrir', null, 'sec', true, 52) : btn('Marcar hecha', 'check', 'pri', true, 52);
  L.push(`<div style="margin-top: auto; padding: 14px 16px 18px;"><div style="display: flex; border-top: 1px solid ${RULE}; padding-top: 14px;">${principal}`
    + `</div></div>`);
  return ['Tarea abierta, final', p_sheet('Tarea', sheet_head(d['antes'], d['titulo']) + L.join('\n'))];
}

export const _ANIO_JL = [['Venta del año', '$1,284,600', '95% de $1,350,000. Vas $3,200 arriba de la meta a la fecha.', 95, 95, null, ''], ['Crecimiento', '+24%', 'Las mismas cuentas contra 2025, sin las heredadas.', null, null, 'g', ''], ['Cuentas nuevas', '4', '$179,300 este año. 3 ya volvieron a pedir.', null, null, null, ''], ['Dejaron de comprar', '1', 'Café del Parque: $31,200 en 2025 y nada este año.', null, null, null, ''], ['Contactos del año', '310 de 480', 'Desde el 31 de agosto. La meta es de 30 por semana.', 65, null, null, '']];

export const INICIO_TEL = { titulo: 'Inicio del vendedor, etapa 0', buzon: 1, fecha: 'Miércoles 16 de diciembre', hola: 'Hola, José Luis', banda: [['Contactos esta semana', '14 de 30', 'Al miércoles el ritmo pide 18. Te faltan 4.', 47, 60, null, ''], ['Venta de diciembre', '$112,300', '70% de $160,000. Vas $20,900 arriba del ritmo.', 70, 57, null, ''], ['CRM de la semana', 'Faltan 2 fechas', 'Cierra el lunes 21 a las 9 pm.', null, null, 'a', '']], urgente: [['Hotel Piedra Viva', 'Seguimiento vencido hace 9 días: llevar muestras del Tempranillo Gran Reserva.', '9 días', 'r', ''], ['Pregunta de Eric sin responder', 'Sobre los $28,600 a "Público en general": ¿ventas o muestras?', 'Buzón', 'r', ''], ['2 contactos sin próxima fecha', 'Bistró Corredor y Café Arriero. Si el lunes siguen así, la semana cuesta 5% de tu comisión.', 'CRM', 'a', ''], ['Tarea vencida: pasar tus clientes a tu correo', 'Era para el lunes 14.', '2 días', 'r', '']], calma: '', hoy: { cuenta: '4 cuentas', vacio: '', enlace: '', ir: '', filas: [['La Mezcalera del Jardín', 'Confirmar fecha de la cata con el equipo de piso.', '', '', ''], ['Vinoteca Salto', 'Ofrecer el resurtido antes de Navidad.', 'Ya le tocaba pedir', 'a', ''], ['Rosa de Sal', 'Agradecer el pedido y ofrecer la capacitación de enero.', '', '', ''], ['Fonda Ámbar', 'Llevar la lista de precios 2027.', 'Le faltan $4,200 para el 8%', 'g', '']] }, tareas: { enlace: 'Ver las 7', ir: '', vacio: '', filas: [_t('Enviar cotización a Casa Olmo', 'De Eric', 'Hoy', 'a'), _t('Nube Baja: propuesta de carta de invierno', 'De Eric', 'Vie 18', 'n', 'Alta'), _t('Lista de 15 restaurantes de lujo en San Miguel', 'De Eric', 'Vie 18', 'n', 'Alta')] }, anio: _ANIO_JL, anio_titulo: 'Tu año', salud: { cuenta: '2 avisos', vacio: '', filas: [['Vinoteca Salto y Café Arriero ya debían pedir', 'Pedidos esperados por $19,700.', ''], ['3 saldos de más de 90 días', '$50,100: Bar Mezquite, La Barra de Ana y Hostal Cuatro Vientos.', '']] } };

export const INICIO_TEL_OK = { titulo: 'Inicio del vendedor sin pendientes, etapa 0', buzon: 0, fecha: 'Miércoles 16 de diciembre', hola: 'Hola, José Luis', banda: [['Contactos esta semana', '18 de 30', 'Vas al ritmo del miércoles.', 60, 60, null, ''], ['Venta de diciembre', '$112,300', '70% de $160,000. Vas $20,900 arriba del ritmo.', 70, 57, null, ''], ['CRM de la semana', 'Al día', 'Cierra el lunes 21 a las 9 pm.', null, null, 'g', '']], urgente: [], calma: 'Sin seguimientos vencidos ni preguntas pendientes, y tu CRM está al día.', hoy: { cuenta: '0 cuentas', vacio: 'Hoy no toca ninguna cuenta. Mañana tocan 3.', enlace: 'Ver las de mañana', ir: '', filas: [] }, tareas: { enlace: 'Ver las 6', ir: '', vacio: '', filas: [_t('Nube Baja: propuesta de carta de invierno', 'De Eric', 'Vie 18', 'n', 'Alta'), _t('Proponer 2 fechas fijas de capacitación en enero', 'De Eric', 'Sáb 19', 'n')] }, anio: _ANIO_JL, anio_titulo: 'Tu año', salud: { cuenta: 'Sin avisos', vacio: 'Nadie pasó su fecha de pedido y no hay saldos de más de 90 días.', filas: [] } };

export function _fila(t, line = true) {
  return p_check(t['titulo'], t['sub'], t['cuando'], t['tono'], t['prioridad'], t['campana'] ? camp(t['campana']) : '', line, undefined, t['k']);
}

export function _vacio(t) {
  return `<p style="padding: 6px 0 0; color: ${MUTED};">${t}</p>`;
}

export function _banda_tel(B) {
  return p_stats(B.map(([l, v, s, pct, pace, tono, a], i) => ir(p_stat(l, v, s, pct, pace, tono, i === 0), a)).join(''));
}

export function _urgente_tel(U, calma) {
  if (U.length) {
    return p_block('Urgente', U.length, U.map(([t, s, tag, k, a], i) => ir(p_row(t, s, chip(tag, k), i < U.length - 1, undefined, REDL), a)).join(''));
  }
  return `<section style="margin: 16px 16px 0; border: 1px solid ${GRNL}; background: ${GRNT}`
    + `; border-radius: 12px; padding: 14px; display: flex; gap: 12px; align-items: center;"><span style="width: 36px; height: 36px; border-radius: 50%; background: `
    + `${GRN}; color: #fff; display: grid; place-items: center; flex: none;">${ic('check', 20)}`
    + `</span><div><h2 style="font-size: 16px; font-weight: 700;">Nada urgente</h2><p style="font-size: 14px; color: ${MUTED};">${calma}</p></div></section>`;
}

export function _salud_tel(S) {
  const F = S['filas'];
  return p_sec('Salud de la cartera', p_count(S['cuenta']), F.length ? F.map(([t, s, a], i) => ir(p_row(t, s, '', i < F.length - 1), a)).join('') : _vacio(S['vacio']), 22);
}

export function inicio_tel(d = INICIO_TEL) {
  const band = p_band([p_title(d['fecha'], d['hola']), p_tabs(['Inicio', 'Tareas'], 'Inicio'), _banda_tel(d['banda'])]);
  const H = d['hoy'];
  const T = d['tareas'];
  const A = d['anio'];
  const hoy = p_sec('Contactar hoy', p_count(H['cuenta']), H['filas'].length ? H['filas'].map(([t, s, tag, k, a], i) => ir(p_row(t, s, undefined, i < H['filas'].length - 1, tag ? `<span style="margin-top: 4px;">${chip(tag, k)}</span>` : ''), a)).join('') : _vacio(H['vacio']) + (H['enlace'] ? ir(p_link(H['enlace']), H['ir']) : ''));
  const tar = p_sec('Tareas de la semana', T['enlace'] ? ir(p_link(T['enlace']), T['ir']) : '', T['filas'].length ? T['filas'].map((t, i) => _fila(t, i < T['filas'].length - 1)).join('') : _vacio(T['vacio']));
  const anio = p_sec(d['anio_titulo'], '', A.map(([l, v, s, pct, pace, tono, a], i) => ir(p_yr(l, v, s, pct, pace, tono, i < A.length - 1), a)).join(''), 22);
  const body = p_top(d['buzon']) + band + _urgente_tel(d['urgente'], d['calma']) + hoy + tar + anio + _salud_tel(d['salud']) + p_foot('Inicio', undefined, 'Registrar');
  return [d['titulo'], body];
}

export function _p(nombre, zona, contactos, ritmo, pct, paso, venta, vpct, vpaso, crm, tono, nota = '', a = '') {
  return { nombre: nombre, zona: zona, contactos: contactos, ritmo: ritmo, pct: pct, paso: paso, venta: venta, vpct: vpct, vpaso: vpaso, crm: crm, tono: tono, nota: nota, ir: a };
}

export const INICIO_DIR_TEL = { titulo: 'Inicio de Dirección en teléfono, etapa 0', buzon: 4, fecha: 'Miércoles 16 de diciembre', hola: 'Hola, Eric', banda: [['Venta de diciembre', '$234,000', '69% de $340,000. Vamos $39,700 arriba del ritmo.', 69, 57, null, ''], ['Contactos esta semana', '42 de 90', 'Al miércoles el ritmo pide 54. La semana pasada: 87.', 47, 60, null, ''], ['CRM de la semana', '1 de 3 al día', 'José Luis: 2 sin fecha. Daniel: 3 vencidas.', null, null, 'a', ''], ['Leads sin dueño', '3', 'El más viejo llegó hace 4 días.', null, null, 'r', '']], urgente: [['Daniel va atrás', '9 contactos de 18 y 3 cuentas vencidas. El lunes le cuesta 5% de su comisión.', 'CRM', 'r', ''], ['Lead sin dueño: Grupo Montaña', 'Monterrey. Lista de precios para 4 restaurantes. $38,000.', '4 días', 'r', ''], ['2 pedidos por confirmar', '$28,600 de José Luis que no cuentan todavía.', 'Ventas', 'a', ''], ['2 eventos por autorizar', 'Cata en Casa Olmo y capacitación en Ópalo.', 'Eventos', 'a', ''], ['Compromiso vencido: lista de precios 2027', 'Plan de 90 días. Era para ayer.', '1 día', 'a', '']], calma: '', vista: 'semana', mes: 'Diciembre', lunes: '', semana: [_p('José Luis', 'San Miguel, Bajío, Querétaro', 14, 18, 47, 60, '$112,300', 70, 57, 'Faltan 2 fechas', 'a'), _p('Carlos', 'CDMX, Monterrey', 19, 18, 63, 60, '$121,700', 68, 57, 'Al día', 'g'), _p('Daniel', 'Embajador en CDMX, cuentas de Ópalo', 9, 18, 30, 60, '', 0, 57, '3 vencidas', 'r', 'Sin meta de venta. Ópalo compra 2% menos que en 2025.')], anio: [['José Luis', 'San Miguel, Bajío, Querétaro', [['Venta del año', '$1,284,600', '95% de su meta', 95, 95, null], ['Crecimiento contra 2025', '+24%', 'sin heredadas', null, null, 'g'], ['Cuentas nuevas', '4', '$179,300', null, null, null], ['Dejaron de comprar', '1', 'Café del Parque', null, null, null], ['Contactos del año', '310', 'de 480', 65, null, null]], ''], ['Carlos', 'CDMX, Monterrey', [['Venta del año', '$1,716,300', '93% de su meta', 93, 96, null], ['Crecimiento contra 2025', '+9%', 'sin heredadas', null, null, 'g'], ['Cuentas nuevas', '3', '$136,900', null, null, null], ['Dejaron de comprar', '0', '', null, null, null], ['Contactos del año', '269', 'de 480', 56, null, null]], ''], ['Daniel', 'Embajador en CDMX, cuentas de Ópalo', [['Lo que compra Ópalo contra 2025', '−2%', '', null, null, 'r'], ['Contactos del año', '298', 'de 480', 62, null, null]], ''], ['Tito · casa', 'Eric y Diane', [['Venta del año', '$412,000', 'aparte del equipo', null, null, null], ['Contactos del año', '88', 'sin meta', null, null, null]], '']], anio_nota: 'Los contactos del año cuentan desde el 31 de agosto. La meta es de 30 por semana.', salud: { cuenta: '2 avisos', vacio: '', filas: [['6 clientes ya debían pedir', '$41,300 en pedidos esperados. José Luis 2, Carlos 4.', ''], ['6 saldos de más de 90 días', '$186,000. Carlos $135,900, José Luis $50,100.', '']] }, ayer: ['Ayer', '17 contactos y 2 pedidos.', ''] };

export const INICIO_DIR_TEL_ANIO = { ...INICIO_DIR_TEL, titulo: 'Inicio de Dirección en teléfono, vista del año, etapa 0', vista: 'anio' };

export function inicio_dir_tel(d = INICIO_DIR_TEL) {
  const band = (d['arriba'] ?? null) ? p_band([p_title(d['fecha'], d['hola']), p_stats(d['banda'].map(([l, v, s, pct, pace, tono, a], i) => ir(p_stat(l, v, s, pct, pace, tono, i === 0), a)).join(''), false)], 8) : p_band([p_title(d['fecha'], d['hola']), p_tabs(['Inicio', 'Tareas'], 'Inicio'), _banda_tel(d['banda'])]);
  function person(x, line = true) {
    const venta = x['venta'] ? `<span style="display: flex; justify-content: space-between; font-size: 14px; margin-top: 8px;"><span>${d['mes']}</span><span class="num"><b>`
    + `${x['venta']}</b> · ${x['vpct']}% de su meta</span></span><span style="display: block; margin-top: 5px;">${sbar(x['vpct'], x['vpaso'])}</span>` : `<span style="display: block; font-size: 14px; color: ${MUTED}; margin-top: 8px;">${x['nota']}</span>`;
    return ir(`<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: ${line ? '1px solid ' + RULE : '0'}`
    + `; background: transparent; color: ${INK}`
    + `; padding: 12px 0; display: block;"><span style="display: flex; justify-content: space-between; align-items: center; gap: 8px;"><span style="font-weight: 700; font-size: 15.5px;">`
    + `${x['nombre']}</span>${chip(x['crm'], x['tono'])}</span><span style="display: block; font-size: 13px; color: ${MUTED};">${x['zona']}`
    + `</span><span style="display: flex; justify-content: space-between; font-size: 14px; margin-top: 8px;"><span>Contactos</span><span class="num"><b>`
    + `${x['contactos']}</b> de ${x['ritmo']} al ritmo</span></span><span style="display: block; margin-top: 5px;">${sbar(x['pct'], x['paso'])}</span>`
    + `${venta}</button>`, x['ir']);
  }
  function kv(k, v, s = '', pct = null, pace = null, tone = null) {
    const col = { null: INK, g: GRN, r: RED }[tone];
    return `<span style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: 14px; margin-top: 8px;"><span>${k}`
    + `</span><span class="num" style="text-align: right;"><b style="color: ${col};">${v}</b>${s ? ' · ' + s : ''}</span></span>` + ((pct != null) ? `<span style="display: block; margin-top: 5px;">${sbar(pct, pace)}</span>` : '');
  }
  function pyear(n, zone, rows, line = true, a = '') {
    return ir(`<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: ${line ? '1px solid ' + RULE : '0'}`
    + `; background: transparent; color: ${INK}`
    + `; padding: 12px 0; display: block;"><span style="display: flex; justify-content: space-between; align-items: center; gap: 8px;"><span style="font-weight: 700; font-size: 15.5px;">`
    + `${n}</span>${ic('right', 18, CHEV)}</span><span style="display: block; font-size: 13px; color: ${MUTED};">${zone}</span>${rows}</button>`, a);
  }
  const S = d['semana'];
  const A = d['anio'];
  const anio = A.map(([n, z, R, a], i) => pyear(n, z, R.map(([k, v, s, pct, pace, tone]) => kv(k, v, s, pct, pace, tone)).join(''), i < A.length - 1, a)).join('') + `<p style="font-size: 13px; color: ${MUTED}; margin-top: 8px;">${d['anio_nota']}</p>`;
  const semana = S.map((x, i) => person(x, i < S.length - 1)).join('');
  const team = p_sec('El equipo', ir(p_link('Revisión del lunes'), d['lunes']), p_seg(['Esta semana', 'El año'], (d['vista'] === 'anio') ? 'El año' : 'Esta semana') + ((d['vista'] === 'anio') ? anio : semana));
  const Y = d['ayer'];
  const ayer = `<div style="margin: 14px 16px 0; padding: 4px 14px; border-radius: 12px; background: ${CARD}; border: 1px solid ${RULE}`
    + `; display: flex; justify-content: space-between; align-items: center; gap: 10px;"><p style="font-size: 14.5px;"><b>${Y[0]}:</b> ${Y[1]}</p>`
    + `${ir(p_link('Verlos'), Y[2])}</div>`;
  const body = p_top(d['buzon']) + band + ((d['arriba'] ?? null) ? d['arriba'] : '') + _urgente_tel(d['urgente'], d['calma']) + team + _salud_tel(d['salud']) + ayer + p_foot('Inicio', undefined, 'Registrar');
  return [d['titulo'], body];
}

export function _ps(nombre, zona, contactos, venta, crm, kpis, vencidas, nota = '', a = '') {
  return { nombre: nombre, zona: zona, contactos: contactos, venta: venta, nota: nota, crm: crm, kpis: kpis, vencidas: vencidas, ir: a };
}

export function _pa(nombre, zona, venta, crec, nuevas, perdidas, contactos, nota = '', a = '') {
  return { nombre: nombre, zona: zona, venta: venta, nota: nota, crec: crec, nuevas: nuevas, perdidas: perdidas, contactos: contactos, ir: a };
}

export const INICIO_COMP = { titulo: 'Inicio de Dirección, etapa 0', buzon: 4, quien: 'Eric · Dirección', fecha: 'Miércoles 16 de diciembre', hola: 'Hola, Eric', banda: [['Venta de diciembre', '$234,000', '', '69% de $340,000. Vamos $39,700 arriba del ritmo.', 69, 57, null, ''], ['Venta del año', '$3,000,900', '', '94% de $3,200,000. El ritmo pide 95%: faltan $53,400.', 94, 95, null, ''], ['Contactos esta semana', '42', 'de 90', 'Al miércoles el ritmo pide 54. La semana pasada: 87.', 47, 60, null, ''], ['CRM de la semana', '1 de 3 al día', '', 'José Luis: 2 sin fecha. Daniel: 3 vencidas.', null, null, 'a', ''], ['Leads sin dueño', '3', '', 'El más viejo llegó hace 4 días.', null, null, 'r', '']], personas: ['Equipo', 'José Luis', 'Carlos', 'Daniel', 'Tito · casa'], persona: 'Equipo', urgente: [['Daniel va atrás: 9 contactos de 18 y 3 cuentas vencidas', 'Si el lunes sigue así, su semana cuesta 5% de la comisión de diciembre.', 'CRM', 'r', 'Ver su semana', ''], ['Lead sin dueño: Grupo Montaña, Monterrey', 'Lista de precios para 4 restaurantes en San Pedro. Valor estimado: $38,000.', '4 días', 'r', 'Asignar', ''], ['2 pedidos por confirmar: $28,600 fuera de la venta', 'A "Público en general", de José Luis. Le preguntaste ayer y no ha contestado.', 'Ventas', 'a', 'Ver los pedidos', ''], ['2 eventos por autorizar', 'Cata en Casa Olmo (José Luis) y capacitación en Ópalo (Carlos).', 'Eventos', 'a', 'Revisar', ''], ['Compromiso vencido: lista de precios 2027', 'Plan de 90 días. Era para el 15 de diciembre.', '1 día', 'a', 'Abrir el plan', '']], calma: '', vista: 'semana', lunes: '', equipo: 'El equipo', semana: [_ps('José Luis', 'San Miguel, Bajío, Querétaro', ['14', 'de 18 al ritmo', 47, 60], ['$112,300', '70% de su meta', 70, 57], ['Faltan 2 fechas', 'a'], '86', '1'), _ps('Carlos', 'CDMX, Monterrey', ['19', 'de 18 al ritmo', 63, 60], ['$121,700', '68% de su meta', 68, 57], ['Al día', 'g'], '93', '4'), _ps('Daniel', 'Embajador en CDMX, cuentas de Ópalo', ['9', 'de 18 al ritmo', 30, 60], null, ['3 vencidas', 'r'], '55', '0', 'Sin meta de venta. Ópalo compra 2% menos que en 2025.'), _ps('Tito · casa', 'Eric y Diane', ['6', 'sin meta', null, null], ['$34,400', 'aparte del equipo', null, null], null, null, '0')], anio: [_pa('José Luis', 'San Miguel, Bajío, Querétaro', ['$1,284,600', '95% de su meta', 95, 95], ['+24%', 'las mismas cuentas, sin heredadas', 'g'], ['4', '$179,300 este año'], ['1', 'Café del Parque'], ['310', 'de 480', 65]), _pa('Carlos', 'CDMX, Monterrey', ['$1,716,300', '93% de su meta', 93, 96], ['+9%', 'las mismas cuentas, sin heredadas', 'g'], ['3', '$136,900 este año'], ['0', ''], ['269', 'de 480', 56]), _pa('Daniel', 'Embajador en CDMX', null, ['−2%', 'lo que compra Ópalo', 'r'], null, null, ['298', 'de 480', 62], 'Sin meta de venta'), _pa('Tito · casa', 'Eric y Diane', ['$412,000', 'aparte del equipo', null, null], null, null, null, ['88', 'sin meta', null])], anio_nota: 'Los contactos del año cuentan desde el 31 de agosto, la primera semana registrada. La meta es de 30 por semana.', ayer: { titulo: 'Ayer', resumen: '17 contactos · 2 pedidos', enlace: 'Ver los 17', ir: '', vacio: '', filas: [['Visita', 'Carlos', 'Bistró Lumbre, Roma Norte', 'Quieren el Chenin Blanc por copa desde enero. Cata el 22.', 'App'], ['Pedido', 'José Luis', 'Rosa de Sal', '$13,600: Tinto Joven y Rosado.', 'Zoho'], ['Llamada', 'Carlos', 'Norvin, Monterrey', 'Acepta la cata para restaurantes en enero; propone el 21.', 'App'], ['Visita', 'José Luis', 'Cantina Los Arcos', 'Pidieron Rosado para Navidad, falta confirmar cajas.', 'Hoja']] }, salud: { cuenta: '2 avisos', vacio: '', filas: [['6 clientes ya debían pedir', '$41,300 en pedidos esperados. José Luis 2, Carlos 4.', 'Verlos', ''], ['6 saldos de más de 90 días', '$186,000. Carlos $135,900, José Luis $50,100.', 'Cobranza', '']] }, promos: [['Bonificación 8%', 'termina el 31 de diciembre: 4 cuentas ya la ganaron y 6 están cerca.'], ['Cierres de inicio de año', 'empieza el 5 de enero. Carlos entrega la lista el 19.']], promos_ir: '' };

export const INICIO_COMP_ANIO = { ...INICIO_COMP, titulo: 'Inicio de Dirección, vista del año, etapa 0', vista: 'anio' };

export function inicio_comp(d = INICIO_COMP) {
  const b = band(d['fecha'], (d['arriba'] ?? null) ? null : ['Inicio', 'Tareas'], 'Inicio', d['banda'].map(([l, v, de, s, pct, pace, tono, a]) => ir(d_stat(l, de ? `${v} <span style="font-size: 17px; color: #c9c4b7;">${de}</span>` : v, s, pct, pace, undefined, undefined, tono), a)), undefined, d['hola']);
  const U = d['urgente'];
  const urg = U.length ? urg_block('Urgente', U.length, U.map(([t, s, tag, k, ac, a]) => urg_item(t, s, chip(tag, k), ir(lnk(ac), a)))) : `<section style="border: 1px solid ${GRNL}; background: ${GRNT}`
    + `; border-radius: 14px; padding: 14px 18px; display: flex; gap: 12px; align-items: center;"><span style="width: 36px; height: 36px; border-radius: 50%; background: `
    + `${GRN}; color: #fff; display: grid; place-items: center; flex: none;">${ic('check', 20)}`
    + `</span><div><h2 style="font-size: 17px; font-weight: 700;">Nada urgente</h2><p style="font-size: 14px; color: ${MUTED};">${d['calma']}`
    + `</p></div></section>`;
  function cell(main, sub, pct = null, pace = null) {
    return `${num(main)} ${mut(sub)}` + ((pct != null) ? pbar(pct, pace) : '');
  }
  const na = mut('No aplica');
  const al = ['left', 'left', 'left', 'left', 'left', 'right'];
  const rows = d['semana'].map((x) => tr([ir(nm(x['nombre'], x['zona']), x['ir']), cell(...x['contactos']), py.t(x['venta']) ? cell(...x['venta']) : mut(x['nota']), py.t(x['crm']) ? chip(x['crm'][0], x['crm'][1]) : na, x['kpis'] ? nw(`${num(x['kpis'])} ${mut('de 100')}`) : na, x['vencidas']], al));
  const up = (t) => `<span class="num" style="color: ${GRN}; font-weight: 700;">${t}</span>`;
  const dn = (t) => `<span class="num" style="color: ${RED}; font-weight: 700;">${t}</span>`;
  const sub = (t) => `<div style="font-size: 13px; color: ${MUTED};">${t}</div>`;
  const al2 = ['left', 'left', 'left', 'left', 'left', 'left'];
  const c2 = (main, st, pct = null, pace = null) => num(main) + sub(st) + ((pct != null) ? pbar(pct, pace) : '');
  const yrows = d['anio'].map((x) => tr([ir(nm(x['nombre'], x['zona']), x['ir']), py.t(x['venta']) ? c2(...x['venta']) : mut(x['nota']), py.t(x['crec']) ? ((x['crec'][2] === 'g') ? up(x['crec'][0]) : dn(x['crec'][0])) + sub(x['crec'][1]) : na, py.t(x['nuevas']) ? num(x['nuevas'][0]) + (x['nuevas'][1] ? sub(nw(x['nuevas'][1])) : '') : na, py.t(x['perdidas']) ? num(x['perdidas'][0]) + (x['perdidas'][1] ? sub(x['perdidas'][1]) : '') : na, cell(...x['contactos'])], al2));
  const hd = `<div style="display: flex; justify-content: space-between; align-items: center; gap: 10px 18px; flex-wrap: wrap; margin-bottom: 6px;"><h2 style="font-size: 17px; font-weight: 700;">`
    + `${d['equipo']}</h2><div style="display: flex; align-items: center; gap: 18px; flex-wrap: wrap;">`
    + `${segl(['Esta semana', 'El año'], (d['vista'] === 'anio') ? 'El año' : 'Esta semana')}`
    + `${d['personas'].length ? ir(lnk('Abrir la revisión del lunes'), d['lunes']) : ''}</div></div>`;
  const tb = (d['vista'] === 'anio') ? table(['Persona', 'Venta del año', 'Crecimiento contra 2025', 'Cuentas nuevas', 'Dejaron de comprar', 'Contactos del año'], yrows, al2) + `<p style="font-size: 13px; color: ${MUTED}; margin-top: 10px;">${d['anio_nota']}</p>` : table(['Persona', 'Contactos', 'Venta del mes', 'CRM semanal', 'KPIs', 'Tareas vencidas'], rows, al);
  const team = `<section style="margin-top: 28px;">${hd}${tb}</section>`;
  function fe(t, who, acc, txt, src) {
    return `<li style="padding: 11px 0; border-bottom: 1px solid ${RULE}`
    + `;"><div style="display: flex; justify-content: space-between; gap: 8px;"><span style="font-size: 13px; color: ${MUTED};"><b style="color: ${INK};">`
    + `${who}</b> · ${t}</span>${chip(src, 'n', true)}</div><p style="font-weight: 650; margin-top: 2px;">${acc}</p><p style="font-size: 14px; color: `
    + `${MUTED};">${txt}</p></li>`;
  }
  function sl(t, s, a, to) {
    return `<li style="padding: 11px 0; border-bottom: 1px solid ${RULE}`
    + `; display: flex; justify-content: space-between; gap: 12px; align-items: flex-start;"><span style="min-width: 0;"><span style="display: block; font-weight: 650;">`
    + `${t}</span><span style="display: block; font-size: 14px; color: ${MUTED};">${s}</span></span><span style="flex: none; white-space: nowrap;">`
    + `${ir(lnk(a), to)}</span></li>`;
  }
  const cnt = (t) => `<span class="num" style="font-size: 14px; color: #655f56;">${t}</span>`;
  const ul = '<ul style="list-style: none; padding: 0; margin: -6px 0 0;">';
  const txt = (t) => `<p style="font-size: 14.5px; margin-top: -8px; color: ${MUTED};">${t}</p>`;
  const Y = d['ayer'];
  const S = d['salud'];
  const P = d['promos'];
  const feed = card(h2(Y['titulo'], cnt(Y['resumen'])) + (Y['filas'].length ? `\n${ul}\n` + Y['filas'].map((f) => fe(...f)).join('\n') + '\n</ul>' + (Y['enlace'] ? ir(lnk(Y['enlace']), Y['ir']) : '') : '\n' + txt(Y['vacio'])));
  const salud = card(h2('Salud de la cartera', cnt(S['cuenta'])) + '\n' + (S['filas'].length ? ul + '\n' + S['filas'].map((f) => sl(...f)).join('\n') + '\n</ul>' : txt(S['vacio'])));
  const promo = card(h2('Promociones', ir(lnk('Abrir'), d['promos_ir'])) + '\n' + (P.length ? P.map(([n, t], i) => `<p style="font-size: 14.5px;${(i === 0) ? ' margin-top: -8px;' : ''}"><b>${n}</b> ${t}</p>`).join('\n') : txt('Ninguna promoción vigente.')));
  const gap = '<div style="height: 16px;"></div>';
  return pg(d['titulo'], 'Inicio', b, (d['personas'].length ? filt([people(d['persona'], true, d['personas'])]) : '') + split(((d['arriba'] ?? null) ? d['arriba'] + '<div style="height: 28px;"></div>' : '') + urg + team, ((d['lado'] ?? null) ? d['lado'] + gap : '') + ((d['sin_ayer'] ?? null) ? '' : feed + gap) + salud + gap + promo), d['buzon'], d['quien']);
}

export const BUZON_TEL = { buzon: 1, nueva: false, banda: ['Por responder', '1', 'Pregunta de Eric, de ayer.', 'r'], abiertas: [{ k: '', de: 'Pregunta de Eric · ayer', texto: 'En Zoho hay $28,600 en pedidos a "Público en general" a tu nombre. ¿Son ventas o muestras? ¿A qué clientes van?', valor: '', error: '' }], filtros: [['Todo', 6, 'n'], ['Preguntas', 1, 'r'], ['Notas', 3, 'n'], ['Avisos', 2, 'n']], filtro: 'Todo', filas: [['Bien: Rosa de Sal pidió $13,600', 'Nota de Eric · hoy', 'Nota', 'g', ''], ['Hotel Piedra Viva lleva 9 días vencido', 'Aviso de Spark · hoy', 'Aviso', 'a', ''], ['Esta semana: 14 contactos de 18 al ritmo', 'Aviso de Spark · hoy', 'Aviso', 'a', ''], ['La propuesta de Nube Baja la revisa Diane antes', 'Nota de Eric · lunes', 'Nota', 'n', ''], ['Semana del 7 al 13: tu CRM quedó al día', 'Nota de Eric · lunes', 'Nota', 'g', '']], vacio: '' };

export function buzon_tel(d = BUZON_TEL) {
  const B = d['banda'];
  const band = p_band([p_title('Buzón'), p_stats(p_stat(B[0], B[1], B[2], undefined, undefined, B[3]), false)]);
  const q = d['abiertas'].map((x, i) => `<section${x['k'] ? ' data-k=' + _Q + String(x['k']) + _Q : ''} style="margin: 16px 16px 0; border: 1px solid ${REDL}; background: ${REDT}`
    + `; border-radius: 12px; padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 10px;"><div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><span style="font-size: 13px; font-weight: 700; color: `
    + `${RED};">${x['de']}</span>${chip('Por responder', 'r')}</div><p style="font-weight: 600;">${x['texto']}</p><label for="r${i + 1}`
    + `" style="font-size: 14px; font-weight: 700;">Tu respuesta</label><textarea id="r${i + 1}" rows="3" style="width: 100%; border: 1px solid ${FIELD}`
    + `; border-radius: 10px; background: ${GROUND}; padding: 10px 12px; font: inherit; resize: none;">${x['valor']}</textarea>` + (x['error'] ? `<p role="alert" style="font-size: 13px; color: ${RED}; margin-top: -4px;">${x['error']}</p>` : '') + `<div style="display: flex;">${btn('Responder', null, 'pri', true)}</div></section>`).join('');
  const chips = p_chips(d['filtros'].map(([l, n, k]) => [l, n, TONO[k]]), d['filtro'], '18px 16px 2px');
  const F = d['filas'];
  const lst = '<div style="padding: 2px 16px 0;">' + (F.length ? F.map(([t, s, tag, k, a], i) => ir(p_row(t, s, chip(tag, k), i < F.length - 1), a)).join('') : _vacio(d['vacio'])) + '</div>';
  const nueva = d['nueva'] ? `<div style="display: flex; padding: 16px 16px 0;">${btn('Nueva pregunta', 'plus', 'sec', true)}</div>` : '';
  const body = p_top(d['buzon']) + band + nueva + q + ((d['arriba'] ?? null) ? d['arriba'] : '') + chips + lst + p_foot(null);
  return ['Buzón del vendedor, final', body];
}

export function _m(cuando, quien, texto, que, tag, tono, sel = false, k = '') {
  return { k: k, cuando: cuando, quien: quien, texto: texto, que: que, tag: tag, tono: tono, sel: sel };
}

export const BUZON_COMP = { panel: '', titulo: 'Buzón de Dirección, etapa 0', buzon: 4, quien: 'Eric · Dirección', banda: [['Preguntas sin responder', '1', 'José Luis, desde ayer: los $28,600 a "Público en general".', 'r'], ['Avisos de hoy', '2', 'Daniel va atrás y hay un lead sin dueño hace 4 días.', 'a'], ['Respuesta a tus preguntas', '1.3 días', 'Promedio de diciembre. Noviembre: 2.6.', null], ['Notas que escribiste', '4', 'Esta semana. 3 para José Luis y 1 para Carlos.', null]], nueva: true, personas: ['Equipo', 'José Luis', 'Carlos', 'Daniel'], persona: 'Equipo', filtros: [['Todo', 9, 'n'], ['Preguntas', 3, 'r'], ['Notas', 4, 'n'], ['Avisos', 2, 'a']], filtro: 'Todo', nota: 'Lo que falta por responder primero; después, lo más reciente.', cabeza: 'De quién o para quién', vacio: '', filas: [_m('Ayer', 'José Luis', '¿Los $28,600 a "Público en general" son ventas o muestras?', 'Pregunta tuya', 'Sin responder', 'r', true), _m('Hoy', 'Daniel', 'Va atrás: 9 contactos de 18 y 3 cuentas vencidas', 'Aviso de Spark', 'Aviso', 'a'), _m('Hoy', 'Sin dueño', 'Lead sin dueño hace 4 días: Grupo Montaña, Monterrey', 'Aviso de Spark', 'Aviso', 'a'), _m('Hoy', 'José Luis', 'Bien: Rosa de Sal pidió $13,600', 'Nota tuya', 'Nota', 'g'), _m('Ayer', 'Carlos', 'Bien: Bistró Lumbre quiere el Chenin Blanc por copa', 'Nota tuya', 'Nota', 'g'), _m('Lunes', 'Carlos', '¿Qué vinos van en los cierres de inicio de año?', 'Pregunta tuya', 'Respondida', 'g'), _m('Lunes', 'Daniel', '¿Por qué 3 cuentas quedaron sin próxima fecha?', 'Pregunta tuya', 'Respondida', 'g'), _m('Lunes', 'José Luis', 'La propuesta de Nube Baja la revisa Diane antes', 'Nota tuya', 'Nota', 'n'), _m('Lunes', 'José Luis', 'Semana del 7 al 13: tu CRM quedó al día', 'Nota tuya', 'Nota', 'g')], ficha: { antes: 'Pregunta para José Luis · ayer, 17:20', titulo: 'Público en general', sub: 'Para hoy. Sin respuesta desde hace 1 día.', bloque: ['r', 'Tu pregunta', 'En Zoho hay $28,600 en pedidos a "Público en general" a tu nombre. ¿Son ventas o muestras? ¿A qué clientes van?'], respuesta: null, secs: ['Ver los 2 pedidos', 'Cambiar la pregunta'], principal: ['Recordarle por WhatsApp', 'wa'], datos: [['La vio', 'Ayer a las 18:05, en el teléfono'], ['Cuenta en', 'Revisión del lunes: preguntas sin responder']], nota: { valor: '', error: '' }, responder: null, enlaces: ['Ver todo lo de José Luis', 'Quitar la pregunta'] } };

export const _TINTE = { r: [REDT, REDL, RED], g: [GRNT, GRNL, GRN], a: [AMBT, AMBL, AMB], n: [GROUND, RULE, MUTED] };

export function buzon_comp(d = BUZON_COMP) {
  let E, P, blk, campo, right;
  const b = band('Buzón', null, null, d['banda'].map(([l, v, s, t]) => d_stat(l, v, s, undefined, undefined, undefined, undefined, t)), d['nueva'] ? btn('Nueva pregunta', 'plus') : '');
  const f = filt([d['personas'].length ? people(d['persona'], false, d['personas']) : '', status_tabs(d['filtros'].map(([l, n, k]) => [l, n, k]), d['filtro'])]);
  const al = ['left', 'left', 'left', 'left'];
  const rows = d['filas'].map((x) => tr([mut(nw(x['cuando'])), nw(x['quien']), nm(x['texto'], x['que']), chip(x['tag'], x['tono'])], al, x['sel'], x['k']));
  const left = ((d['arriba'] ?? null) ? d['arriba'] : '') + f + hint(d['nota']) + (rows.length ? table(['Cuándo', d['cabeza'], 'Mensaje', 'Estado'], rows, al) : `<p style="color: ${MUTED}; padding: 18px 0;">${d['vacio']}</p>`);
  const F = d['ficha'];
  if (py.t(F)) {
    function blk(B) {
      const [bg, bd, col] = _TINTE[B[0]];
      return `<div style="padding: 12px 14px; border-radius: 12px; background: ${bg}; border: 1px solid ${bd};"><p style="font-size: 13px; font-weight: 700; color: `
    + `${col};">${B[1]}</p>\n<p style="margin-top: 4px; font-weight: 600;">${B[2]}</p></div>`;
    }
    function campo(i, rot, C, ph, boton, kind) {
      return `<div><label for="${i}" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">${rot}</label>\n<textarea id="${i}" rows="3"`
    + `${ph ? ' placeholder=' + _Q + ph + _Q : ''} style="width: 100%; border: 1px solid ${FIELD}; border-radius: 10px; background: ${GROUND}`
    + `; padding: 10px 12px; font: inherit; color: ${INK}; resize: none;">${C['valor']}</textarea>` + (C['error'] ? `<p role="alert" style="font-size: 13px; color: ${RED}; margin-top: 6px;">${C['error']}</p>` : '') + `\n<div style="display: flex; margin-top: 8px;">${btn(boton, null, kind, true)}</div></div>`;
    }
    P = [head_card(F['antes'], F['titulo'], F['sub']), blk(F['bloque'])];
    if (py.t(F['respuesta'])) {
      P.push(blk(F['respuesta']));
    }
    if (py.t(F['responder'])) {
      P.push(campo('r1', 'Tu respuesta', F['responder'], '', 'Responder', 'pri'));
    }
    if (py.t(F['principal'])) {
      P.push(acts(F['secs'].map((t) => [t, null]), [F['principal'][0], F['principal'][1]]));
    } else {
      if (F['secs'].length) {
        P.push('<div style="display: flex; gap: 8px;">' + F['secs'].map((t) => btn(t, null, 'sec', true)).join('') + '</div>');
      }
    }
    if (F['datos'].length) {
      P.push('<div>' + F['datos'].map(([k, v]) => kvd(k, v)).join('') + '</div>');
    }
    if (py.t(F['nota'])) {
      P.push(campo('nt', 'Escribirle una nota', F['nota'], 'Lo que quieres que sepa', 'Mandar nota', 'sec'));
    }
    E = F['enlaces'];
    if (E[0] || E[1]) {
      P.push('<div style="display: flex; gap: 4px 18px; flex-wrap: wrap;">' + (E[0] ? lnk(E[0]) : '') + (E[1] ? `<a href="#" style="color: ${MUTED}; font-weight: 650; min-height: 44px; display: inline-flex; align-items: center;">${E[1]}</a>` : '') + '</div>');
    }
    right = card(P.join('\n'));
  } else {
    right = card_vacia('Ningún mensaje elegido', 'Elige un mensaje de la lista para verlo aquí.');
  }
  return pg(d['titulo'], null, b, split(left, d['panel'] ? d['panel'] : right), d['buzon'], d['quien']);
}

export const SEG_TEL = { buzon: 1, banda: [['Vencidas', '3', 'La semana pasada: 2. La más vieja: 9 días.', null, 'r'], ['Sin próxima fecha', '2', 'Cuentan para la regla del lunes.', null, 'a'], ['Seguimientos a tiempo en diciembre', '88%', 'Noviembre: 79%.', 88, null]], filtros: [['Vencidas', 3, 'r'], ['Al día', 21, 'g'], ['Sin fecha', 2, 'a'], ['Principales', 15, 'n'], ['Todas', 26, 'n']], filtro: 'Vencidas', nota: 'La más atrasada primero. Toca una cuenta para abrir su ficha.', filas: [['Hotel Piedra Viva', 'Llevar muestras del Tempranillo Gran Reserva.', 'Último contacto hace 16 días · próximo pedido ~$14,800', '9 días', 'r', ''], ['Cantina Los Arcos', 'Confirmar el Rosado para Navidad.', 'Último contacto hace 12 días · próximo pedido ~$8,200', '4 días', 'r', ''], ['Hacienda Tres Cruces', 'Cerrar el vino de la boda del 9 de enero.', 'Último contacto hace 8 días · próximo pedido ~$10,700', '1 día', 'r', '']], vacio: '', resto: '', aparte: ['Hoy tocan 4 cuentas más.', 'Están en Al día.', 'Verlas', ''] };

export function seguimiento_tel(d = SEG_TEL) {
  const band = p_band([p_tabs(CT, 'Seguimiento'), p_stats(d['banda'].map(([l, v, t, pct, k], i) => p_stat(l, v, t, pct, undefined, k, i === 0)).join(''))]);
  const chips = p_chips(d['filtros'].map(([l, n, k]) => [l, n, TONO[k]]), d['filtro']);
  const F = d['filas'];
  const lst = '<div style="padding: 2px 16px 0;">' + (F.length ? F.map(([n, nxt, m, due, k, a], i) => ir(p_row(n, nxt, '', i < F.length - 1, (due || m) ? `<span style="display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin-top: 4px;">${due ? chip(due, k) : ''}${m ? meta(m) : ''}</span>` : ''), a)).join('') : _vacio(d['vacio'])) + (d['resto'] ? p_link(d['resto']) : '') + '</div>';
  const A = d['aparte'];
  const nxt = py.t(A) ? `<div style="margin: 14px 16px 0; padding: 4px 14px; border-radius: 12px; background: ${CARD}; border: 1px solid ${RULE}`
    + `; display: flex; justify-content: space-between; align-items: center; gap: 10px;"><p style="font-size: 14.5px;"><b>${A[0]}</b> ${A[1]}</p>`
    + `${ir(p_link(A[2]), A[3])}</div>` : '';
  const mz = (py.t((d['mezcla'] ?? null)) ? mezcla_bloque((d['mezcla'] ?? null)) : '') + (py.t((d['clientes'] ?? null)) ? clientes_bloque((d['clientes'] ?? null)) : '');
  const body = p_top(d['buzon']) + band + mz + chips + p_hint(d['nota']) + lst + nxt + p_foot('Cuentas');
  return ['Seguimiento del vendedor, final', body];
}

export const _HIST = [['2 dic · Pedido · Zoho', '$14,800: 24 Chenin Blanc y 12 Rosado.'], ['30 nov · Visita · José Luis', 'Con Mariana y el chef. Quieren un tinto con más cuerpo para el menú de invierno; pidieron muestras.']];

export const FICHA_TEL = { titulo: 'Ficha de cuenta, final', nombre: 'Hotel Piedra Viva', sub: 'San Miguel · Mariana Ruiz, compras', etiquetas: [['Catalogado', 'n'], ['Copeo: Rosado', 'acc'], ['Encuesta: le toca', 'a']], acciones: [['WhatsApp', 'wa'], ['Llamar', 'tel']], registrar: true, sigue: ['r', 'Vencido desde el 7 dic', 'Llevar muestras del Tempranillo Gran Reserva para la carta de invierno.'], promo: '<b>Bonificación 8%:</b> ya la ganó este trimestre. En enero ofrécele los cierres de inicio de año.', numeros: [['Venta 2026', '$186,400', '+22% contra 2025', 'g'], ['Último pedido', '2 dic · $14,800', '', ''], ['Próximo pedido', '~$14,800', 'Hacia el 27 dic · pide cada 25 días', ''], ['Por cobrar', 'Al corriente', '', '']], historial: [..._HIST, ...[['18 nov · WhatsApp · José Luis', 'Confirmó que el Rosado se vende bien en la terraza.']]], historial_mas: 'Ver los 14 contactos', compra: { cuenta: 'botellas en 2026', filas: [['Chenin Blanc', 96], ['Rosado', 60], ['Tinto Joven', 24]], tope: 96, fmt: '{}', w3: 36 }, directorio: [['Compras', 'Mariana Ruiz', '', ''], ['Teléfono', '415 555 0100', '', ''], ['Correo', 'Falta', '', 'a'], ['Encuesta', 'Le toca', 'La última, el 14 sep: contenta', '']], editar: true, pie: [['Enviar encuesta', 'mail'], ['Compartir ficha o lista de precios', 'wa']], guardado: null };

export const FICHA_TEL_OK = { ...FICHA_TEL, titulo: 'Contacto guardado, final', sigue: ['g', 'Viernes 18', 'Cata con el chef: llevar 2 tintos.'], promo: '', numeros: [], historial: [...[['Hoy · WhatsApp · José Luis', 'Mariana confirma la cata el viernes con el chef. Llevo Tempranillo Gran Reserva y Tinto Joven Syrah.']], ..._HIST], historial_mas: 'Ver los 15 contactos', compra: null, directorio: [], pie: [], guardado: { texto: 'Contacto guardado. También quedó en tu hoja de Drive.', deshacer: true, fijo: false } };

export function ficha_tel(d = FICHA_TEL) {
  let bd, bg, col, nxt;
  const head = sheet_head('', d['nombre'], d['sub'], 26);
  const tags = d['etiquetas'].length ? `<div style="padding: 8px 16px 0; display: flex; flex-wrap: wrap; gap: 6px;">` + d['etiquetas'].map(([t, k]) => chip(t, k)).join('') + '</div>' : '';
  const acts = (d['acciones'].length ? `<div style="padding: 12px 16px 0; display: flex; gap: 8px;">` + d['acciones'].map(([t, i]) => btn(t, i, 'sec', true)).join('') + '</div>' : '') + (d['registrar'] ? `<div style="padding: 8px 16px 0; display: flex;">${btn('Registrar contacto', 'plus', 'pri', true, 48)}</div>` : '');
  const S = d['sigue'];
  if (py.t(S)) {
    [bg, bd, col] = _TINTE[S[0]];
    nxt = `<div style="margin: 14px 16px 0; padding: 12px 14px; border-radius: 12px; background: ${bg}; border: 1px solid ${bd}`
    + `;"><div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><span style="font-size: 13px; font-weight: 700; color: `
    + `${col};">Siguiente paso</span>${chip(S[1], S[0])}</div><p style="margin-top: 6px; font-weight: 600;">${S[2]}</p></div>`;
  } else {
    nxt = '';
  }
  const promo = d['promo'] ? `<div style="margin: 10px 16px 0; padding: 10px 14px; border-radius: 12px; background: ${GRNT}; border: 1px solid ${GRNL}`
    + `; display: flex; gap: 10px; align-items: flex-start;">${ic('sparkle', 20, GRN)}<p style="font-size: 14.5px;">${d['promo']}</p></div>` : '';
  const N = d['numeros'];
  const nums = N.length ? `<div style="margin: 14px 16px 0; border-top: 1px solid ${RULE};">` + N.map(([k, v, t, c]) => p_kv(k, v, t, undefined, { g: GRN, r: RED, '': MUTED }[c])).join('') + '</div>' : '';
  function ev(m, t) {
    return `<li style="padding: 10px 0; border-bottom: 1px solid ${RULE};"><p style="font-size: 13px; color: ${MUTED}; font-weight: 650;">${m}`
    + `</p><p style="font-size: 14.5px; margin-top: 1px;">${t}</p></li>`;
  }
  const H = d['historial'];
  const hist = `<section style="padding: 16px 16px 0;">${p_h2('Historial')}` + (H.length ? `<ul style="list-style: none; padding: 0;">${H.map(([m, t]) => ev(m, t)).join('')}</ul>` : _vacio('Sin contactos registrados todavía.')) + (d['historial_mas'] ? p_link(d['historial_mas']) : '') + '</section>';
  const G = d['guardado'];
  const toast = py.t(G) ? `<div style="margin: auto 16px 14px; padding: 6px 4px 6px 14px; border-radius: 12px; background: ${INK}`
    + `; color: #f6f4ee; display: flex; align-items: center; gap: 10px; box-shadow: 0 6px 18px rgba(38,31,26,.3);`
    + `${G['fijo'] ? ' position: sticky; bottom: 14px; min-height: 56px;' : ''}">${ic('check', 20, '#9fd0a8')}<p style="flex: 1; font-size: 14.5px;">`
    + `${G['texto']}</p>` + (G['deshacer'] ? '<button type="button" style="min-height: 44px; padding: 0 10px; border: 0; background: transparent; color: #f6f4ee; font-weight: 700; text-decoration: underline;">Deshacer</button>' : '') + '</div>' : '';
  const C = d['compra'];
  const compra = py.t(C) ? `<section style="padding: 8px 16px 0;">${p_h2('Lo que compra', p_count(C['cuenta']))}` + p_bars(C['filas'].map(([n, v]) => [n, v]), C['tope'], C['fmt'], 110, C['w3']) + '</section>' : '';
  const DI = d['directorio'];
  const datos = DI.length ? `<section style="padding: 16px 16px 0;">${p_h2('Directorio', d['editar'] ? p_link('Editar') : '')}<div style="border-top: 1px solid ${RULE};">` + DI.map(([k, v, t, c], i) => p_kv(k, (c === 'a') ? `<span style="color: ${AMB};">${v}</span>` : v, t, i < DI.length - 1)).join('') + '</div></section>' : '';
  const P = d['pie'];
  const share = P.length ? '<div style="padding: 10px 16px 22px; display: flex; flex-direction: column; gap: 8px;">' + P.map(([t, i]) => `<div style="display: flex;">${btn(t, i, 'sec', true)}</div>`).join('') + '</div>' : '';
  if (py.t(G) && !G['fijo']) {
    return [d['titulo'], p_sheet(d['nombre'], head + tags + acts + nxt + hist + toast)];
  }
  return [d['titulo'], p_sheet(d['nombre'], head + tags + acts + (py.t((d['hilo'] ?? null)) ? notas_bloque(d['hilo']) : '') + nxt + promo + nums + hist + compra + datos + share + toast)];
}

export function _s(cuenta, persona, etapa, ultimo, sigue, pedido, estado, sel = false, k = '') {
  return { k: k, cuenta: cuenta, persona: persona, etapa: etapa, ultimo: ultimo, sigue: sigue, pedido: pedido, estado: estado, sel: sel };
}

export const SEG_COMP = { panel: '', titulo: 'Seguimiento con la ficha abierta, final', buzon: 4, quien: 'Eric · Dirección', banda: [['Cuentas del equipo', '75', 'José Luis 26 · Carlos 31 · Daniel 18.', null, null], ['Vencidas', '7', 'La semana pasada: 4. La más atrasada: 9 días.', null, 'r'], ['Sin próxima fecha', '5', 'Cuentan para la regla del lunes.', null, 'a'], ['En juego en las vencidas', '$43,500', 'Pedidos que tocan antes de un mes en 4 de las 7. De las otras 3, 2 aún no compran y 1 compra por Ópalo.', null, 'a'], ['Seguimientos a tiempo', '86%', 'En diciembre. Noviembre: 79%.', 86, null]], personas: ['Equipo', 'José Luis', 'Carlos', 'Daniel'], persona: 'Equipo', filtros: [['Vencidas', 7, 'r'], ['Al día', 63, 'g'], ['Sin fecha', 5, 'a'], ['Principales', 15, 'n'], ['Todas', 75, 'n']], filtro: 'Vencidas', nota: 'La más atrasada primero. El próximo pedido sale de su ritmo y de su pedido promedio.', vacio: '', filas: [_s('Hotel Piedra Viva', 'José Luis', 'Catalogado', 'hace 16 días · Visita', 'Llevar muestras del Tempranillo Gran Reserva.', ['~$14,800', 'hacia el 27 dic', ''], ['Vencida 9 días', 'r'], true), _s('Taquería Bruma', 'Daniel', 'Contacto inicial', 'hace 14 días · WhatsApp', 'Mandar la carta de vinos sugerida.', ['', 'aún no compra', ''], ['Vencida 7 días', 'r']), _s('Cantina Los Arcos', 'José Luis', 'Compra regular', 'hace 12 días · Visita', 'Confirmar el Rosado para Navidad.', ['~$8,200', 'hacia el 4 ene', ''], ['Vencida 4 días', 'r']), _s('Café Mareas', 'Daniel', 'En proceso', 'hace 5 días · WhatsApp', 'Volver a intentar; no contestó.', ['', 'aún no compra', ''], ['Vencida 3 días', 'r']), _s('Comedor Arena', 'Daniel', 'Catalogado', 'hace 11 días · Llamada', 'Revisar por qué Ópalo no ha resurtido.', ['', 'compra por Ópalo', ''], ['Vencida 2 días', 'r']), _s('Hacienda Tres Cruces', 'José Luis', 'Compra regular', 'hace 8 días · Llamada', 'Cerrar el vino de la boda del 9 de enero.', ['~$10,700', 'hacia el 29 dic', ''], ['Vencida 1 día', 'r']), _s('Mesón Tula, Condesa', 'Carlos', 'Catalogado', 'hace 9 días · Llamada', 'Enviar cotización de Chenin Blanc por caja.', ['~$9,800', 'ya le tocaba', 'a'], ['Vencida 1 día', 'r'])], ficha: { antes: 'José Luis · San Miguel', nombre: 'Hotel Piedra Viva', sub: 'Mariana Ruiz, compras · 415 555 0100', etiquetas: [['Catalogado', 'n'], ['Copeo: Rosado', 'acc'], ['Encuesta: le toca', 'a']], acciones: [['WhatsApp', 'wa'], ['Llamar', 'tel']], registrar: true, sigue: ['r', 'Vencido desde el 7 dic', 'Llevar muestras del Tempranillo Gran Reserva para la carta de invierno.'], promo: '<b>Bonificación 8%:</b> ya la ganó este trimestre.', numeros: [['Venta 2026', '$186,400', '+22% contra 2025', 'g'], ['Último pedido', '$14,800', '2 dic', ''], ['Próximo pedido', '~$14,800', 'hacia el 27 dic · pide cada 25 días', '']], historial: [['2 dic · Pedido · Zoho', '$14,800: 24 Chenin Blanc y 12 Rosado.'], ['30 nov · Visita · José Luis', 'Quieren un tinto con más cuerpo para el menú de invierno; pidieron muestras.'], ['14 sep · Encuesta · Dirección', 'Contenta. "Quisiéramos más capacitación al piso."']], historial_mas: 'Ver los 14 contactos', enlaces: ['Ver su directorio', 'Cómo va la cuenta', 'Hacerle una tarea a José Luis'], guardado: '' } };

export function ficha_comp(F) {
  let bd, bg, col;
  function ev(m, t) {
    return `<li style="padding: 9px 0; border-bottom: 1px solid ${RULE};"><p style="font-size: 13px; color: ${MUTED};">${m}</p><p style="font-size: 14.5px;">${t}`
    + `</p></li>`;
  }
  const P = [`<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: ${MUTED}; font-weight: 650;">`
    + `${F['antes']}</p>\n<h2 style="font-family: ${SERIF}; font-weight: 500; font-size: 26px; line-height: 1.1;">${F['nombre']}`
    + `</h2>\n<p style="font-size: 14px; color: ${MUTED};">${F['sub']}</p>\n<div style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px;">`
    + `${F['etiquetas'].map(([t, k]) => chip(t, k)).join('')}</div></div>${icon_btn('x', 'Cerrar', undefined, INK)}</div>`];
  if (F['guardado']) {
    P.push(`<div role="status" style="padding: 10px 14px; border-radius: 12px; background: ${GRNT}; border: 1px solid ${GRNL}`
    + `; display: flex; gap: 10px; align-items: center;">${ic('check', 20, GRN)}<p style="font-size: 14.5px; font-weight: 600;">${F['guardado']}</p></div>`);
  }
  if (F['registrar']) {
    P.push(acts(F['acciones'].map(([t, i]) => [t, i]), ['Registrar contacto', 'plus']));
  } else {
    if (F['acciones'].length) {
      P.push('<div style="display: flex; gap: 8px;">' + F['acciones'].map(([t, i]) => btn(t, i, 'sec', true)).join('') + '</div>');
    }
  }
  if ((F['hilo'] ?? null)) {
    P.push(notas_bloque(F['hilo']));
  }
  const S = F['sigue'];
  if (py.t(S)) {
    [bg, bd, col] = _TINTE[S[0]];
    P.push(`<div style="padding: 12px 14px; border-radius: 12px; background: ${bg}; border: 1px solid ${bd}`
    + `;"><div style="display: flex; justify-content: space-between; gap: 8px;"><span style="font-size: 13px; font-weight: 700; color: ${col}`
    + `;">Siguiente paso</span>${chip(S[1], S[0])}</div>\n<p style="margin-top: 6px; font-weight: 600;">${S[2]}</p></div>`);
  }
  if (F['promo']) {
    P.push(`<div style="padding: 10px 14px; border-radius: 12px; background: ${GRNT}; border: 1px solid ${GRNL}`
    + `; display: flex; gap: 10px; align-items: flex-start;">${ic('sparkle', 20, GRN)}<p style="font-size: 14.5px;">${F['promo']}</p></div>`);
  }
  if (F['numeros'].length) {
    P.push(`<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; border-top: 1px solid ${RULE}; border-bottom: 1px solid `
    + `${RULE}; padding: 12px 0;">\n` + F['numeros'].map(([k, v, t, c]) => `<div><p style="font-size: 12.5px; color: ${MUTED}; font-weight: 600;">${k}</p><p class="num" style="font-size: 19px; font-weight: 700;">${v}</p>` + (c ? `<p style="font-size: 12.5px; color: ${(c === 'g') ? GRN : RED}; font-weight: 650;">${t}</p>` : `<p style="font-size: 12.5px; color: ${MUTED};">${t}</p>`) + '</div>').join('\n') + '</div>');
  }
  const H = F['historial'];
  P.push(`<div>${h2('Historial')}` + (H.length ? '<ul style="list-style: none; padding: 0; margin: 4px 0 0;">\n' + H.map(([m, t]) => ev(m, t)).join('\n') + '</ul>' : `<p style="font-size: 14.5px; color: ${MUTED};">Sin contactos registrados todavía.</p>`) + (F['historial_mas'] ? lnk(F['historial_mas']) : '') + '</div>');
  if (F['enlaces'].length) {
    P.push('<div style="display: flex; flex-wrap: wrap; gap: 4px 18px;">' + F['enlaces'].map((t) => lnk(t)).join('') + '</div>');
  }
  return card(P.join('\n'));
}

export function seguimiento_comp(d = SEG_COMP) {
  const b = band('Cuentas', CT, 'Seguimiento', d['banda'].map(([l, v, t, pct, k]) => d_stat(l, v, t, pct, undefined, undefined, undefined, k)));
  const f = filt([d['personas'].length ? people(d['persona'], false, d['personas']) : '', status_tabs(d['filtros'].map(([l, n, k]) => [l, n, k]), d['filtro'])]);
  const al = ['left', 'left', 'left', 'left', 'right', 'left'];
  const rows = d['filas'].map((x) => tr([nm(x['cuenta'], x['etapa']), nw(x['persona']), mut(x['ultimo']), x['sigue'], (x['pedido'][0] ? num(x['pedido'][0]) : '') + `<div style="font-size: 13px; color: ${(x['pedido'][2] === 'a') ? AMB : MUTED}; white-space: nowrap;">${x['pedido'][1]}</div>`, chip(x['estado'][0], x['estado'][1])], al, x['sel'], x['k']));
  const mz = (py.t((d['mezcla'] ?? null)) ? mezcla_bloque((d['mezcla'] ?? null)) : '') + (py.t((d['clientes'] ?? null)) ? clientes_bloque((d['clientes'] ?? null)) : '');
  const left = mz + f + hint(d['nota']) + (rows.length ? table(['Cuenta', 'Vendedor', 'Último contacto', 'Siguiente paso', 'Próximo pedido', 'Próximo contacto'], rows, al) : `<p style="color: ${MUTED}; padding: 18px 0;">${d['vacio']}</p>`);
  const right = d['panel'] ? d['panel'] : py.t(d['ficha']) ? ficha_comp(d['ficha']) : card_vacia('Ninguna cuenta elegida', 'Elige una cuenta de la lista para ver su ficha.');
  return pg(d['titulo'], 'Cuentas', b, split(left, right), d['buzon'], d['quien']);
}

export const MEDIOS = ['WhatsApp', 'Llamada', 'Visita', 'Correo'];

export const QUEDO = ['Hizo pedido', 'Quiere muestra o cata', 'Lo va a pensar', 'No contestó', 'No por ahora'];

export const PROXIMOS = ['Mañana', 'Viernes 18', 'En una semana', 'En dos semanas', 'Otra fecha', 'Cerrar la cuenta'];

export const ETAPAS = ['Sin cambio', 'Contacto inicial', 'En proceso', 'Catalogado', 'Compra regular'];

export const _MAS = 'Más detalles: tipo de visita, etapa, botellas, tiempo';

export const CONTACTO_TEL = { titulo: 'Registrar contacto, final', cuenta: 'Hotel Piedra Viva', vivo: false, error: '', antes: '', cuando: 'Hoy, 11:40', medio: 'WhatsApp', quedo: 'Quiere muestra o cata', nota: 'Mariana confirma la cata el viernes con el chef. Llevo Tempranillo Gran Reserva y Tinto Joven Syrah.', falta: '', proximos: PROXIMOS, proximo: 'Viernes 18', otra: '', pista: 'Sin fecha, este contacto cuenta contra tu CRM de la semana.', sigue: 'Cata con el chef: llevar 2 tintos', mas: null, pie: 'También queda en tu hoja de Drive.' };

export const CONTACTO_TEL_ERR = { ...CONTACTO_TEL, titulo: 'Registrar contacto sin conexión, final', error: 'red' };

export const _MAS_M = { actividad: 'Cata / prueba de vino', actividades: null, etapa: 'Sin cambio', botellas: '', minutos: '', pausa: 'No', estimado: ['5', 'Si lo dejas vacío, Spark pone 5 min por un mensaje.'] };

export const CONTACTO_TEL_MAS = { ...CONTACTO_TEL, titulo: 'Registrar contacto con más detalles, etapa 0', mas: _MAS_M };

export function _campo(d, k, html) {
  return d['vivo'] ? html.replace('<div', () => `<div data-campo="${k}"`) : html;
}

export function _mas(d, comp = false) {
  const M = d['mas'];
  if (!py.t(M)) {
    return `<button type="button" style="align-self: flex-start; border: 0; background: transparent; min-height: 44px; padding: 0; color: ${INK}`
    + `; font-weight: 650; display: inline-flex; align-items: center; gap: 6px; text-align: left;">${ic('down', 18)}${_MAS}</button>`;
  }
  return `<button type="button" aria-expanded="true" style="align-self: flex-start; border: 0; background: transparent; min-height: 44px; padding: 0; color: `
    + `${INK}`
    + `; font-weight: 650; display: inline-flex; align-items: center; gap: 6px; text-align: left;"><span style="display: inline-flex; transform: rotate(180deg);">`
    + `${ic('down', 18)}</span>Menos detalles</button>` + _campo(d, 'actividad', ff.select('Qué fue', M['actividad'], false, '', M['actividades'])) + _campo(d, 'etapa', ff.seg('Etapa de la cuenta', ETAPAS, M['etapa'])) + _campo(d, 'botellas', ff.num('Botellas al mes que podría comprar', M['botellas'], 'botellas', 'Tu estimado', true)) + _campo(d, 'minutos', ff.num('Tiempo que te tomó, con el traslado', M['minutos'], 'min', M['estimado'][0], true, M['estimado'][1])) + _campo(d, 'pausa', ff.seg('Envíos pausados por cobranza', ['No', 'Sí, hasta que paguen'], M['pausa']));
}

export function _alerta(t) {
  return t ? `<p role="alert" style="font-size: 13px; color: ${RED}; margin-top: 8px;">${t}</p>` : '';
}

export function contacto_tel(d = CONTACTO_TEL) {
  let err;
  err = '';
  if (d['error'] === 'red') {
    err = `<div style="margin: 12px 16px 0; padding: 12px 14px; border-radius: 12px; background: ${REDT}; border: 1px solid ${REDL}`
    + `; display: flex; gap: 10px; align-items: flex-start;">${ic('nowifi', 20, RED)}`
    + `<p style="font-size: 14.5px;"><b>Sin conexión. No se guardó.</b> Tu nota sigue aquí y se manda sola cuando vuelva la señal.</p></div>`;
  } else {
    if (d['error']) {
      err = `<div role="alert" style="margin: 12px 16px 0; padding: 12px 14px; border-radius: 12px; background: ${REDT}; border: 1px solid ${REDL}`
    + `;"><p style="font-size: 14.5px;"><b>No se guardó.</b> ${d['error']}</p></div>`;
    }
  }
  const cuando = `<span style="font-size: 13px; color: ${MUTED};">${d['cuando']}`
    + ` · <a href="#" style="display: inline-block; padding: 15px 4px; margin: -15px -4px;">cambiar</a></span>`;
  const inner = sheet_head('Registrar contacto', d['cuenta']) + err + (`<div style="padding: 14px 16px 0; display: flex; flex-direction: column; gap: 18px;">\n${d['antes']}`
    + `${_campo(d, 'medio', `<div>${lab('Cómo', cuando)}${seg_btns(MEDIOS, d['medio'])}</div>`)}\n`
    + `${_campo(d, 'quedo', `<div>${lab('Cómo quedó')}${seg_btns(QUEDO, d['quedo'])}</div>`)}\n`
    + `${_campo(d, 'nota', `<div><label for="nota" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué pasó</label>`)}`
    + `\n<div style="position: relative;"><textarea id="nota" rows="3" style="width: 100%; border: 1px solid ${FIELD}; border-radius: 10px; background: `
    + `${GROUND}; padding: 10px 48px 10px 12px; font: inherit; color: ${INK}; resize: none;">${d['nota']}`
    + `</textarea>\n<button type="button" aria-label="Dictar" style="position: absolute; right: 2px; top: 2px; width: 44px; height: 44px; border: 0; background: transparent; color: `
    + `${ACC}; display: grid; place-items: center;">${ic('mic', 20)}</button></div>${_alerta(d['falta'])}</div>\n`
    + `${_campo(d, 'proximo', `<div>${lab('Próximo contacto')}${seg_btns(d['proximos'], d['proximo'])}`)}\n<p style="font-size: 13px; color: ${MUTED}`
    + `; margin-top: 8px;">${d['pista']}</p></div>${d['otra']}\n`
    + `${_campo(d, 'sigue', `<div><label for="sig" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué sigue</label>`)}`
    + `\n<input id="sig" value="${d['sigue']}" style="width: 100%; min-height: 46px; border: 1px solid ${FIELD}; border-radius: 10px; background: ${GROUND}`
    + `; padding: 0 12px; font: inherit; color: ${INK};"></div>\n${_mas(d)}`
    + `\n</div>\n<div style="margin-top: auto; padding: 12px 16px 16px;"><div style="display: flex; border-top: 1px solid ${RULE}; padding-top: 12px;">`
    + `${btn((d['error'] === 'red') ? 'Reintentar' : 'Guardar', 'check', 'pri', true, 52)}</div>\n<p style="font-size: 13px; color: ${MUTED}`
    + `; text-align: center; margin-top: 8px;">${d['pie']}</p></div>`);
  return [d['titulo'], p_sheet('Registrar contacto', inner)];
}

export const CONTACTO_COMP = { ...CONTACTO_TEL, medio: 'Llamada', nota: 'Mariana confirma la cata el viernes con el chef. José Luis lleva Tempranillo Gran Reserva y Tinto Joven Syrah.', pista: 'Sin fecha, este contacto cuenta contra su CRM de la semana.', pie: 'También queda en la hoja de Drive de José Luis.', persona: 'José Luis', personas: null };

export function contacto_comp(d = CONTACTO_COMP) {
  const inp = `width: 100%; min-height: 44px; border: 1px solid ${FIELD}; border-radius: 10px; background: ${GROUND}; padding: 0 12px; font: inherit; color: ${INK};`;
  const ops = py.t(d['personas']) ? d['personas'].map((x) => `<option${(x === d['persona']) ? ' selected' : ''}>${x}</option>`).join('') : `<option>${d['persona']}</option>`;
  const quien = d['persona'] ? _campo(d, 'persona', `<div><label for="q0" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">A nombre de</label><select id="q0" style="${inp}">`
    + `${ops}</select></div>`) + '\n' : '';
  const err = d['error'] ? `<div role="alert" style="padding: 12px 14px; border-radius: 12px; background: ${REDT}; border: 1px solid ${REDL}`
    + `;"><p style="font-size: 14.5px;"><b>No se guardó.</b> `
    + `${(d['error'] === 'red') ? 'Sin conexión. Tu nota sigue aquí y se manda sola cuando vuelva la señal.' : d['error']}</p></div>\n` : '';
  const cuando = `<span style="font-size: 13px; color: ${MUTED};">${d['cuando']} · <a href="#">cambiar</a></span>`;
  return card(`<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: ${MUTED}`
    + `; font-weight: 650;">Registrar contacto</p>\n<h2 style="font-family: ${SERIF}; font-weight: 500; font-size: 26px; line-height: 1.1;">${d['cuenta']}`
    + `</h2></div>${icon_btn('x', 'Cerrar sin guardar', undefined, INK)}</div>\n${err}${quien}${d['antes']}`
    + `${_campo(d, 'medio', `<div>${lab('Cómo', cuando)}${seg_btns(MEDIOS, d['medio'])}</div>`)}\n`
    + `${_campo(d, 'quedo', `<div>${lab('Cómo quedó')}${seg_btns(QUEDO, d['quedo'])}</div>`)}\n`
    + `${_campo(d, 'nota', `<div><label for="q1" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué pasó</label>`)}`
    + `\n<textarea id="q1" rows="3" style="width: 100%; border: 1px solid ${FIELD}; border-radius: 10px; background: ${GROUND}`
    + `; padding: 10px 12px; font: inherit; color: ${INK}; resize: none;">${d['nota']}</textarea>${_alerta(d['falta'])}</div>\n`
    + `${_campo(d, 'proximo', `<div>${lab('Próximo contacto')}${seg_btns(d['proximos'], d['proximo'])}`)}\n<p style="font-size: 13px; color: ${MUTED}`
    + `; margin-top: 8px;">${d['pista']}</p></div>${d['otra']}\n`
    + `${_campo(d, 'sigue', `<div><label for="q2" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué sigue</label><input id="q2" value="`
    + `${d['sigue']}" style="${inp}"></div>`)}`
    + `\n${_mas(d, true)}\n<div style="display: flex; gap: 8px; border-top: 1px solid ${RULE}; padding-top: 14px;">`
    + `${btn((d['error'] === 'red') ? 'Reintentar' : 'Guardar', 'check', 'pri', true, 48)}${btn('Cancelar', null, 'sec', false, 48)}`
    + `</div>\n<p style="font-size: 13px; color: ${MUTED}; text-align: center; margin-top: -6px;">${d['pie']}</p>`);
}

export const _OTRAS = [['plus', 'Cliente o prospecto nuevo', 'Un lugar que vas a trabajar tú', false, ''], ['pin', 'Lead para alguien del equipo', 'Un lugar que conociste y quieres que otro siga', true, ''], ['cal', 'Evento', 'Una cata, capacitación o cena por autorizar', false, '']];

export const REGMENU_TEL = { titulo: 'Registrar, final', bajo: 120, vivo: false, busca: '', rotulo: 'Te tocan hoy', cuentas: [['La Mezcalera del Jardín', 'Confirmar fecha de la cata con el equipo de piso.', ''], ['Vinoteca Salto', 'Ofrecer el resurtido antes de Navidad.', ''], ['Rosa de Sal', 'Agradecer el pedido y ofrecer la capacitación de enero.', '']], vacio: '', otras: _OTRAS };

export const _CUENTAS_DIR = [['Mesón Tula, Condesa', 'Carlos · seguimiento vencido hace 1 día', ''], ['Hotel Piedra Viva', 'José Luis · seguimiento vencido hace 9 días', ''], ['Lone Star Vinos', 'Tito · casa · importador en Texas', '']];

export const _OTRAS_DIR = [...[['check', 'Tarea para alguien del equipo', 'Qué, quién y para cuándo', false, '']], ..._OTRAS];

export const REGMENU_TEL_DIR = { ...REGMENU_TEL, titulo: 'Registrar de Dirección, final', bajo: 60, rotulo: 'Las últimas que abriste', cuentas: _CUENTAS_DIR, otras: _OTRAS_DIR };

export function _busca(d, alto) {
  const campo = d['vivo'] ? `<input id="busca" value="${d['busca']}" placeholder="Buscar cuenta" autocomplete="off" style="flex: 1; min-width: 0; min-height: ${alto - 2}`
    + `px; border: 0; outline: 0; background: transparent; font: inherit; color: ${INK};">` : '<span>Buscar cuenta</span>';
  return `<label style="display: flex; align-items: center; gap: 8px; min-height: ${alto}px; border: 1px solid ${FIELD}`
    + `; border-radius: 10px; padding: 0 12px; color: ${MUTED};">${ic('search', 18)}${campo}</label>`;
}

export function registrar_menu_tel(d = REGMENU_TEL) {
  function opt(icon, title, sub, new_ = false, line = true) {
    const tag = new_ ? chip('Nuevo', 'acc') : '';
    return `<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: ${line ? '1px solid ' + RULE : '0'}`
    + `; background: transparent; color: ${INK}`
    + `; padding: 12px 0; display: flex; align-items: center; gap: 12px; min-height: 60px;"><span style="width: 40px; height: 40px; border-radius: 10px; background: `
    + `${ACCT}; color: ${ACC}; display: grid; place-items: center; flex: none;">${ic(icon, 20)}`
    + `</span><span style="flex: 1; min-width: 0;"><span style="display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 15.5px;">${title}`
    + `${tag}</span><span style="display: block; font-size: 13.5px; color: ${MUTED};">${sub}</span></span>${ic('right', 18, CHEV)}</button>`;
  }
  const C = d['cuentas'];
  const O = d['otras'];
  const inner = sheet_head('', 'Registrar') + `<div style="padding: 12px 16px 0;"><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Contacto con una cuenta</p>` + _busca(d, 46) + `<p style="font-size: 13px; color: ${MUTED}; font-weight: 650; margin-top: 12px;">${d['rotulo']}</p>` + (C.length ? C.map(([n, t, a], i) => ir(p_row(n, t, '', i < C.length - 1), a)).join('') : _vacio(d['vacio'])) + '</div>' + (O.length ? `<div style="margin-top: 14px; padding: 14px 16px 18px; border-top: 1px solid ${RULE};"><p style="font-size: 14px; font-weight: 700;">Otra cosa</p>` + O.map(([i, t, u, n, a], k) => ir(opt(i, t, u, n, k < O.length - 1), a)).join('') + '</div>' : '');
  return [d['titulo'], p_sheet('Registrar', inner, d['bajo'])];
}

export const REGMENU_COMP = { ...REGMENU_TEL, rotulo: 'Las últimas que abriste', cuentas: _CUENTAS_DIR, otras: _OTRAS_DIR, derecha: 24 };

export function registrar_menu_comp(d = REGMENU_COMP) {
  function acc(n, t, line = true) {
    return `<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: ${line ? '1px solid ' + RULE : '0'}`
    + `; background: transparent; color: ${INK}`
    + `; padding: 9px 0; display: flex; justify-content: space-between; align-items: center; gap: 10px; min-height: 52px;"><span style="min-width: 0;"><b style="display: block; font-weight: 700;">`
    + `${n}</b><span style="display: block; font-size: 13.5px; color: ${MUTED};">${t}</span></span>${ic('right', 18, CHEV)}</button>`;
  }
  function opt(icon, title, sub, new_ = false, line = true) {
    const tag = new_ ? chip('Nuevo', 'acc') : '';
    return `<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: ${line ? '1px solid ' + RULE : '0'}`
    + `; background: transparent; color: ${INK}`
    + `; padding: 10px 0; display: flex; align-items: center; gap: 12px; min-height: 56px;"><span style="width: 36px; height: 36px; border-radius: 10px; background: `
    + `${ACCT}; color: ${ACC}; display: grid; place-items: center; flex: none;">${ic(icon, 18)}`
    + `</span><span style="flex: 1; min-width: 0;"><span style="display: flex; align-items: center; gap: 8px; font-weight: 700;">${title}${tag}`
    + `</span><span style="display: block; font-size: 13.5px; color: ${MUTED};">${sub}</span></span>${ic('right', 18, CHEV)}</button>`;
  }
  const C = d['cuentas'];
  const O = d['otras'];
  return `<div style="position: relative; height: 0; z-index: 5;"><section role="dialog" aria-label="Registrar" style="position: absolute; top: -4px; right: `
    + `${d['derecha']}px; width: 400px; background: ${GROUND}; border: 1px solid ${RULE}`
    + `; border-radius: 14px; box-shadow: 0 14px 36px rgba(28,26,24,.3); padding: 16px 18px 8px;"><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Contacto con una cuenta</p>` + _busca(d, 44) + `<p style="font-size: 13px; color: ${MUTED}; font-weight: 650; margin-top: 12px;">${d['rotulo']}</p>` + (C.length ? C.map(([n, t, a], i) => ir(acc(n, t, i < C.length - 1), a)).join('') : _vacio(d['vacio'])) + (O.length ? `<p style="font-size: 14px; font-weight: 700; margin-top: 14px; padding-top: 12px; border-top: 1px solid ${RULE};">Otra cosa</p>` + O.map(([i, t, u, n, a], k) => ir(opt(i, t, u, n, k < O.length - 1), a)).join('') : '') + '</section></div>';
}

export function regmenu_marco() {
  let html;
  html = fd.inicio();
  const i = html.indexOf('</header>') + '</header>'.length;
  html = html.slice(0, i) + registrar_menu_comp() + html.slice(i);
  return html.replaceAll('<title>Inicio de Dirección, final</title>', () => '<title>Registrar en computadora, el menú, etapa 0</title>');
}

export const SEG_COMP_REG = { ...SEG_COMP, titulo: 'Registrar en computadora, el formulario en el lugar de la ficha, etapa 0', panel: contacto_comp() };

export function forma_comp(antes, titulo, sub, campos, principal, nota = '', icono = 'check', segundo = '') {
  const st = sub ? `<p style="font-size: 14px; color: ${MUTED}; margin-top: 2px;">${sub}</p>` : '';
  return card(`<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: ${MUTED}; font-weight: 650;">${antes}`
    + `</p>\n<h2 style="font-family: ${SERIF}; font-weight: 500; font-size: 26px; line-height: 1.1;">${titulo}</h2>${st}</div>`
    + `${icon_btn('x', 'Cerrar sin guardar', undefined, INK)}</div>\n` + campos.join('\n') + (`\n<div style="display: flex; gap: 8px; border-top: 1px solid ${RULE}; padding-top: 14px;">${btn(principal, icono, 'pri', true, 48)}`
    + `${segundo ? btn(segundo, null, 'sec', false, 48) : ''}${btn('Cancelar', null, 'sec', false, 48)}</div>`) + (nota ? `\n<p style="font-size: 13px; color: ${MUTED}; text-align: center; margin-top: -6px;">${nota}</p>` : ''));
}
