// Written by diseno/kit/convierte.py from diseno/kit/fa.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import { band, card, lnk, split, table, tr } from './desk.js';
import { hint, kvd, mut, pg, sbtn, sec_h } from './fd.js';
import { FIELD, d_stat, p_band, p_count, p_foot, p_sec, p_stat, p_stats, p_title, p_top } from './fl.js';
import { GROUND, INK, MUTED, RED, RULE, btn, chip, h2 } from './lib.js';

export const AJUSTES_COMP = { titulo: 'Ajustes, etapa 0', buzon: 4, quien: 'Eric · Dirección', boton: 'Sincronizar ahora', error: '', banda: [['Hoja del CRM', 'Hoy, 6:00', 'Diario a las 6:00. 412 renglones.', 'g'], ['Zoho', 'Hoy, 12:00', 'A las 6:00, 12:00 y 18:00. 9 órdenes nuevas en diciembre.', 'g'], ['Siguientes pasos sugeridos', 'Hoy, 6:10', 'Para 14 cuentas con contacto reciente.', 'g'], ['Accesos', '5 personas', '3 del equipo de ventas y 2 de Dirección.', null]], datos: [['Hoja del CRM', 'Lee la hoja de Drive todos los días a las 6:00. Última vez: hoy a las 6:00, 412 renglones.', ['Bien', 'g'], ''], ['Zoho', 'Lee órdenes, facturas y cobranza a las 6:00, 12:00 y 18:00. Última vez: hoy a las 12:00.', ['Bien', 'g'], ''], ['Siguientes pasos sugeridos', 'Después de leer la hoja. Última vez: hoy a las 6:10, para 14 cuentas.', ['Bien', 'g'], ''], ['Reporte del importador de Estados Unidos', 'Se sube a mano. El último, del 13 de noviembre.', null, 'Subir reporte nuevo']], accesos: { enlace: 'Ver el detalle por pantalla', pista: 'Un vendedor ve lo suyo, más el total del equipo contra la meta. Carlos y Dirección ven a todos. Aquí se liga el correo con el que entra cada quien.', filas: [['joseluis@dosbuhos.example', 'José Luis', 'Vendedor: ve lo suyo', ''], ['daniel@dosbuhos.example', 'Daniel', 'Vendedor: ve lo suyo', ''], ['carlos@dosbuhos.example', 'Carlos', 'Director comercial: ve a todos, no da accesos', ''], ['eric@dosbuhos.example', 'Eric', 'Dirección: ve y cambia todo', ''], ['diane@dosbuhos.example', 'Diane', 'Dirección: ve y cambia todo', '']], correo: '', persona: 'José Luis', ops: null, quitar: '' }, reglas: [['Contactos por semana', '30 por persona. Verde: 30 o más. Ámbar: de 15 a 29. Rojo: menos de 15.', null], ['Cierre de la semana', 'El lunes a las 21:00. Queda fija el martes a las 6:00.', null], ['Semana sin el CRM al día', 'Cuesta 5% de la comisión del mes, cada vez.', null], ['Peso de los KPIs', 'Resultados 60, actividad en el CRM 25 y calidad de los contactos 15.', null], ['Eventos', 'La venta esperada debe ser al menos 3 veces el costo, con el vino a $300 por botella.', null], ['Presupuesto 2026 y metas 2027', 'Se cargan en Plan, en Promociones y estrategia.', ['Abrir', '']]], valor: [['Valor al año de un prospecto', 'Spark pone el promedio de lo que nos compran al año las cuentas de ese tipo, y lo marca como Estimado hasta que quien lo lleva lo ajusta.', ['Ver los promedios', '']], ['Lo probable, por etapa', 'Leads 10%, contacto inicial 15% y en proceso 35%: de cada 100 que llegaron ahí, los que terminaron comprando. Se vuelve a calcular cada mes.', ['Ver el historial', '']], ['Próximo pedido de un cliente', 'Su pedido promedio, en la fecha que marca su ritmo. Los que compran por un distribuidor no tienen estimado.', null]], correos: { filas: [['Resumen diario', 'Todos los días a las 7:00, a Eric y Diane. El de hoy salió a las 7:00.'], ['Resumen para la junta', 'Los martes a las 7:30, con la semana ya cerrada.'], ['Aviso al vendedor', 'En el momento, cuando le llega un lead, una tarea o una pregunta.']], enlace: 'Cambiar horas y destinatarios' }, version: [['Spark', 'Versión del 16 de diciembre'], ['Entraste como', 'Eric · Dirección']] };

export function _a(t, a) {
  return a ? `<a href="#" data-ir="${a}" style="font-weight: 650; white-space: nowrap; min-height: 44px; display: inline-flex; align-items: center;">${t}</a>` : lnk(t);
}

export function ajustes_comp(d = AJUSTES_COMP) {
  let alta;
  const b = band('Ajustes', null, null, d['banda'].map(([l, v, t, k]) => d_stat(l, v, t, undefined, undefined, undefined, undefined, k)), d['boton'] ? btn(d['boton'], null, 'band') : '');
  function row(t, x, right) {
    return `<div style="display: flex; justify-content: space-between; align-items: center; gap: 14px; padding: 12px 0; border-bottom: 1px solid ${RULE}`
    + `;"><div style="min-width: 0;"><p style="font-weight: 700;">${t}</p><p style="font-size: 14px; color: ${MUTED};">${x}`
    + `</p></div><div style="display: flex; gap: 8px; align-items: center; flex: none;">${right}</div></div>`;
  }
  const err = d['error'] ? `<p role="alert" style="color: ${RED}; font-weight: 650; margin-bottom: 8px;">${d['error']}</p>` : '';
  const datos = `<section>${sec_h('Datos')}${err}` + d['datos'].map(([t, x, c, bt]) => row(t, x, py.t(c) ? chip(c[0], c[1]) : bt ? sbtn(bt) : '')).join('') + '</section>';
  const A = d['accesos'];
  const al = ['left', 'left', 'left', 'right'];
  function quita(k) {
    return `<a href="#"${k ? ` data-k="${k}"` : ''} style="color: ${MUTED}; font-weight: 650;">`
    + `${(k && (k === A['quitar'])) ? 'Toca otra vez para quitarlo' : 'Quitar'}</a>`;
  }
  const inp = `min-height: 44px; border: 1px solid ${FIELD}; border-radius: 10px; background: ${GROUND}; padding: 0 12px; font: inherit; color: ${INK};`;
  const ops = py.t(A['ops']) ? A['ops'].map((o) => `<option${(o === A['persona']) ? ' selected' : ''}>${o}</option>`).join('') : `<option>${A['persona']}</option>`;
  alta = `<div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: flex-end; margin-top: 12px;"><div style="flex: 2 1 240px; min-width: 0;"><label for="a1" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 6px;">Correo con el que entra al Hub</label><input id="a1" placeholder="nombre@dosbuhos.com" style="width: 100%; `
    + `${inp}`
    + `"></div><div style="flex: 1 1 150px; min-width: 0;"><label for="a2" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 6px;">Quién es</label><select id="a2" style="width: 100%; `
    + `${inp}">${ops}</select></div>${btn('Dar acceso', null, 'sec')}</div>`;
  if (A['correo']) {
    alta = alta.replace('<input id="a1" placeholder=', () => `<input id="a1" value="${A['correo']}" placeholder=`);
  }
  const accesos = `<section style="margin-top: 28px;">${sec_h('Quién ve qué', A['enlace'] ? lnk(A['enlace']) : '')}` + hint(A['pista']) + table(['Correo', 'Persona', 'Qué ve', ''], A['filas'].map(([c, p, q, k]) => tr([`<b style="font-weight: 650;">${c}</b>`, p, mut(q), quita(k)], al)), al) + alta + '</section>';
  const reglas = `<section style="margin-top: 28px;">${sec_h('Metas y reglas')}` + d['reglas'].map(([t, x, e]) => row(t, x, py.t(e) ? _a(e[0], e[1]) : '')).join('') + '</section>';
  const valor = `<section style="margin-top: 28px;">${sec_h('Valor al año y lo probable')}` + d['valor'].map(([t, x, e]) => row(t, x, py.t(e) ? _a(e[0], e[1]) : '')).join('') + '</section>';
  const C = d['correos'];
  const correos = card(h2('Resúmenes por correo') + '<div style="margin-top: -8px;">' + C['filas'].map(([t, x]) => `<div style="padding: 10px 0; border-bottom: 1px solid ${RULE};"><p style="font-weight: 650;">${t}</p><p style="font-size: 13.5px; color: ${MUTED};">`
    + `${x}</p></div>`).join('') + '</div>' + (C['enlace'] ? `<div style="display: flex;">${lnk(C['enlace'])}</div>` : ''));
  const hoy = (d['hoy'] ?? null);
  const version = card(h2('Esta versión') + `<div style="margin-top: -6px;">${d['version'].map(([k, v]) => kvd(k, v)).join('')}</div>` + (py.t(hoy) ? `<a href="${hoy[1]}" style="font-weight: 650; min-height: 44px; display: inline-flex; align-items: center;">${hoy[0]}</a>` : ''));
  return pg(d['titulo'], null, b, split(datos + accesos + reglas + valor, correos + '<div style="height: 16px;"></div>' + version), d['buzon'], d['quien']);
}

export const AJUSTES_TEL = { titulo: 'Ajustes en teléfono, etapa 0', buzon: 4, boton: 'Sincronizar ahora', error: '', banda: [['Hoja del CRM', 'Hoy, 6:00', 'Diario a las 6:00. 412 renglones.', 'g'], ['Zoho', 'Hoy, 12:00', 'A las 6:00, 12:00 y 18:00.', 'g'], ['Siguientes pasos sugeridos', 'Hoy, 6:10', 'Para 14 cuentas con contacto reciente.', 'g']], accesos: { cuenta: '5 personas', quitar: '', filas: [['José Luis', 'joseluis@dosbuhos.example · vendedor: ve lo suyo', ''], ['Daniel', 'daniel@dosbuhos.example · vendedor: ve lo suyo', ''], ['Carlos', 'carlos@dosbuhos.example · director comercial: ve a todos', ''], ['Eric', 'eric@dosbuhos.example · Dirección', ''], ['Diane', 'diane@dosbuhos.example · Dirección', '']] }, reglas: [['Contactos por semana', '30 por persona. Verde: 30 o más. Ámbar: de 15 a 29. Rojo: menos de 15.'], ['Cierre de la semana', 'El lunes a las 21:00. Queda fija el martes a las 6:00.'], ['Semana sin el CRM al día', 'Cuesta 5% de la comisión del mes, cada vez.'], ['Peso de los KPIs', 'Resultados 60, actividad en el CRM 25 y calidad de los contactos 15.'], ['Eventos', 'La venta esperada debe ser al menos 3 veces el costo, con el vino a $300 por botella.']], valor: [['Valor al año de un prospecto', 'El promedio de lo que nos compran al año las cuentas de ese tipo. Dice Estimado hasta que quien lo lleva lo ajusta.'], ['Lo probable, por etapa', 'Leads 10%, contacto inicial 15% y en proceso 35%. Se vuelve a calcular cada mes.'], ['Próximo pedido de un cliente', 'Su pedido promedio, en la fecha que marca su ritmo.']], correos: [['Resumen diario', 'Todos los días a las 7:00, a Eric y Diane.'], ['Resumen para la junta', 'Los martes a las 7:30, con la semana ya cerrada.'], ['Aviso al vendedor', 'En el momento, cuando le llega un lead, una tarea o una pregunta.']] };

export function ajustes_tel(d = AJUSTES_TEL) {
  const band_ = p_band([p_title('Ajustes'), p_stats(d['banda'].map(([l, v, t, k]) => p_stat(l, v, t, undefined, undefined, k)).join(''), false), d['boton'] ? `<div style="display: flex; padding-bottom: 12px;">${btn(d['boton'], null, 'band', true, 48)}</div>` : '']);
  function r(t, x, right = '', line = true) {
    return `<div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; padding: 11px 0; border-bottom: `
    + `${line ? '1px solid ' + RULE : '0'};"><div style="min-width: 0;"><p style="font-weight: 700;">${t}</p><p style="font-size: 14px; color: ${MUTED};">`
    + `${x}</p></div>${right}</div>`;
  }
  const A = d['accesos'];
  function quita(k) {
    return `<a href="#"${k ? ` data-k="${k}"` : ''} style="color: ${MUTED}`
    + `; font-weight: 650; min-height: 44px; min-width: 44px; display: inline-flex; align-items: center; justify-content: flex-end; flex: none;">`
    + `${(k && (k === A['quitar'])) ? 'Toca otra vez' : 'Quitar'}</a>`;
  }
  const L = A['filas'];
  const err = d['error'] ? `<p role="alert" style="color: ${RED}; font-weight: 650; padding: 12px 16px 0;">${d['error']}</p>` : '';
  const acc = p_sec('Quién ve qué', p_count(A['cuenta']), L.map(([p, x, k], i) => r(p, x, quita(k), i < L.length - 1)).join('') + `<div style="display: flex; margin-top: 10px;">${btn('Dar acceso', 'plus', 'sec', true, 48)}</div>`, 18);
  function lista(T, L) {
    return p_sec(T, '', L.map(([t, x], i) => r(t, x, undefined, i < L.length - 1)).join(''), 22);
  }
  const hoy = (d['hoy'] ?? null);
  const vuelta = py.t(hoy) ? p_sec('Esta versión', '', `<a href="${hoy[1]}" style="font-weight: 650; min-height: 44px; display: inline-flex; align-items: center;">${hoy[0]}</a>`, 22) : '';
  const body = p_top(d['buzon']) + band_ + err + acc + lista('Metas y reglas', d['reglas']) + lista('Valor al año y lo probable', d['valor']) + lista('Resúmenes por correo', d['correos']) + vuelta + p_foot(null, undefined, false);
  return [d['titulo'], body];
}
