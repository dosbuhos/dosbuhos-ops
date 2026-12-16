// Written by diseno/kit/convierte.py from diseno/kit/fp.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import { CHEV, GRNL, REDL, p_band, p_block, p_check, p_count, p_foot, p_link, p_row, p_sec, p_seg, p_sheet, p_stat, p_stats, p_tabs, p_title, p_top, p_yr, sbar, sheet_head } from './fl.js';
import { CARD, GRN, GRNT, INK, MUTED, RED, RULE, chip, ic } from './lib.js';

export const CT = ['Seguimiento', 'Cómo va cada una', 'Directorio', 'Cobranza'];

export function camp(t) {
  return chip(t, 'n', true);
}

export function meta(t) {
  return `<span style="font-size: 13px; color: ${MUTED};">${t}</span>`;
}

export function inicio(clear = false, e0 = false) {
  let anio, body, hoy, salud, stats, tar, urg;
  if (clear) {
    stats = p_stats(p_stat('Contactos esta semana', '18 de 30', 'Vas al ritmo del miércoles.', 60, 60, undefined, true) + p_stat('Venta de diciembre', '$112,300', '70% de $160,000. Vas $20,900 arriba del ritmo.', 70, 57) + p_stat('CRM de la semana', 'Al día', 'Cierra el lunes 21 a las 9 pm.', undefined, undefined, 'g'));
  } else {
    stats = p_stats(p_stat('Contactos esta semana', '14 de 30', 'Al miércoles el ritmo pide 18. Te faltan 4.', 47, 60, undefined, true) + p_stat('Venta de diciembre', '$112,300', '70% de $160,000. Vas $20,900 arriba del ritmo.', 70, 57) + p_stat('CRM de la semana', 'Faltan 2 fechas', 'Cierra el lunes 21 a las 9 pm.', undefined, undefined, 'a'));
  }
  const band = p_band([p_title('Miércoles 16 de diciembre', 'Hola, José Luis'), p_tabs(['Inicio', 'Tareas'], 'Inicio'), stats]);
  if (clear) {
    urg = `<section style="margin: 16px 16px 0; border: 1px solid ${GRNL}; background: ${GRNT}`
    + `; border-radius: 12px; padding: 14px; display: flex; gap: 12px; align-items: center;"><span style="width: 36px; height: 36px; border-radius: 50%; background: `
    + `${GRN}; color: #fff; display: grid; place-items: center; flex: none;">${ic('check', 20)}`
    + `</span><div><h2 style="font-size: 16px; font-weight: 700;">Nada urgente</h2><p style="font-size: 14px; color: ${MUTED}`
    + `;">Sin seguimientos vencidos ni preguntas pendientes, y tu CRM está al día.</p></div></section>`;
    hoy = p_sec('Contactar hoy', p_count('0 cuentas'), `<p style="padding: 6px 0 0; color: ${MUTED};">Hoy no toca ninguna cuenta. Mañana tocan 3.</p>${p_link('Ver las de mañana')}`);
    tar = p_sec('Tareas de la semana', p_link('Ver las 6'), p_check('Nube Baja: propuesta de carta de invierno', 'De Eric', 'Vie 18', 'n', 'Alta') + p_check('Proponer 2 fechas fijas de capacitación en enero', 'De Eric', 'Sáb 19', 'n', undefined, undefined, false));
  } else {
    urg = p_block('Urgente', 4, p_row('Hotel Piedra Viva', 'Seguimiento vencido hace 9 días: llevar muestras del Tempranillo Gran Reserva.', chip('9 días', 'r'), undefined, undefined, REDL) + p_row('Pregunta de Eric sin responder', 'Sobre los $28,600 a "Público en general": ¿ventas o muestras?', chip('Buzón', 'r'), undefined, undefined, REDL) + p_row('2 contactos sin próxima fecha', 'Bistró Corredor y Café Arriero. Si el lunes siguen así, la semana cuesta 5% de tu comisión.', chip('CRM', 'a'), undefined, undefined, REDL) + p_row('Tarea vencida: pasar tus clientes a tu correo', 'Era para el lunes 14.', chip('2 días', 'r'), false));
    hoy = p_sec('Contactar hoy', p_count('4 cuentas'), p_row('La Mezcalera del Jardín', 'Confirmar fecha de la cata con el equipo de piso.') + p_row('Vinoteca Salto', 'Ofrecer el resurtido antes de Navidad.', undefined, undefined, `<span style="margin-top: 4px;">${chip('Ya le tocaba pedir', 'a')}</span>`) + p_row('Rosa de Sal', 'Agradecer el pedido y ofrecer la capacitación de enero.') + p_row('Fonda Ámbar', 'Llevar la lista de precios 2027.', undefined, false, `<span style="margin-top: 4px;">${chip('Le faltan $4,200 para el 8%', 'g')}</span>`));
    tar = p_sec('Tareas de la semana', p_link('Ver las 7'), p_check('Enviar cotización a Casa Olmo', 'De Eric', 'Hoy', 'a') + p_check('Nube Baja: propuesta de carta de invierno', 'De Eric', 'Vie 18', 'n', 'Alta') + p_check('Lista de 15 restaurantes de lujo en San Miguel', 'De Eric', 'Vie 18', 'n', 'Alta', undefined, false));
  }
  if (e0) {
    anio = p_sec('Tu año', '', p_yr('Venta del año', '$1,284,600', '95% de $1,350,000. Vas $3,200 arriba de la meta a la fecha.', 95, 95) + p_yr('Crecimiento', '+24%', 'Las mismas cuentas contra 2025, sin las heredadas.', undefined, undefined, 'g') + p_yr('Cuentas nuevas', '4', '$179,300 este año. 3 ya volvieron a pedir.') + p_yr('Dejaron de comprar', '1', 'Café del Parque: $31,200 en 2025 y nada este año.') + p_yr('Contactos del año', '310 de 480', 'Desde el 31 de agosto. La meta es de 30 por semana.', 65, undefined, undefined, false), 22);
    if (py.t(clear)) {
      salud = p_sec('Salud de la cartera', p_count('Sin avisos'), `<p style="padding: 6px 0 0; color: ${py.str(MUTED)};">Nadie pasó su fecha de pedido y no hay saldos de más de 90 días.</p>`, 22);
    } else {
      salud = p_sec('Salud de la cartera', p_count('2 avisos'), p_row('Vinoteca Salto y Café Arriero ya debían pedir', 'Pedidos esperados por $19,700.') + p_row('3 saldos de más de 90 días', '$50,100: Bar Mezquite, La Barra de Ana y Hostal Cuatro Vientos.', '', false), 22);
    }
    body = p_top(py.t(clear) ? 0 : 1) + band + urg + hoy + tar + anio + salud + p_foot('Inicio', undefined, 'Registrar');
    return [py.t(clear) ? 'Inicio del vendedor sin pendientes, etapa 0' : 'Inicio del vendedor, etapa 0', body];
  }
  body = p_top(clear ? 0 : 1) + band + urg + hoy + tar + p_foot('Inicio', undefined, 'Registrar');
  return [clear ? 'Inicio del vendedor sin pendientes, final' : 'Inicio del vendedor, final', body];
}

export function menu(role = 'rep', e0 = false) {
  let rows, who;
  rows = p_row('Prospectos', e0 ? 'Leads entrantes, zonas, prospectos y tus distribuidores' : 'Leads entrantes, zonas y prospectos', chip('2 leads tuyos', 'acc')) + p_row('Plan', 'Eventos y promociones', chip('1 evento por autorizar', 'a'), false);
  who = 'José Luis · joseluis@dosbuhos.example';
  if (role === 'dir') {
    rows = p_row('Prospectos', 'Leads entrantes, zonas, prospectos y distribuidores', chip('3 leads sin dueño', 'r')) + p_row('Plan', 'Revisión del lunes, plan de 90 días, eventos y promociones', chip('2 por decidir', 'a')) + p_row('Ajustes', 'Accesos del equipo, metas y reglas', undefined, false);
    who = 'Eric · Dirección';
  }
  const inner = sheet_head('', 'Más', who) + `<div style="padding: 8px 16px 0;">${rows}</div>` + (`<div style="margin-top: auto; padding: 14px 16px 20px; border-top: 1px solid ${RULE};"><p style="font-size: 13.5px; color: ${MUTED}`
    + `;">Inicio, Cuentas, Ventas y Recursos están siempre abajo. El Buzón se abre con la campana.</p><a href="#" style="display: inline-flex; align-items: center; min-height: 44px; font-weight: 650;">Cerrar sesión</a></div>`);
  return [e0 ? 'Menú Más, etapa 0' : 'Menú Más, final', p_sheet('Más', inner, (role === 'rep') ? 330 : 250)];
}

export function dir_inicio(e0 = false, vista = 'semana') {
  let anio, body, kv, pyear, salud, semana, team;
  const band = p_band([p_title('Miércoles 16 de diciembre', 'Hola, Eric'), p_tabs(['Inicio', 'Tareas'], 'Inicio'), p_stats(p_stat('Venta de diciembre', '$234,000', '69% de $340,000. Vamos $39,700 arriba del ritmo.', 69, 57, undefined, true) + p_stat('Contactos esta semana', '42 de 90', 'Al miércoles el ritmo pide 54. La semana pasada: 87.', 47, 60) + p_stat('CRM de la semana', '1 de 3 al día', 'José Luis: 2 sin fecha. Daniel: 3 vencidas.', undefined, undefined, 'a') + p_stat('Leads sin dueño', '3', 'El más viejo llegó hace 4 días.', undefined, undefined, 'r'))]);
  const urg = p_block('Urgente', 5, p_row('Daniel va atrás', '9 contactos de 18 y 3 cuentas vencidas. El lunes le cuesta 5% de su comisión.', chip('CRM', 'r'), undefined, undefined, REDL) + p_row('Lead sin dueño: Grupo Montaña', 'Monterrey. Lista de precios para 4 restaurantes. $38,000.', chip('4 días', 'r'), undefined, undefined, REDL) + p_row('2 pedidos por confirmar', '$28,600 de José Luis que no cuentan todavía.', chip('Ventas', 'a'), undefined, undefined, REDL) + p_row('2 eventos por autorizar', 'Cata en Casa Olmo y capacitación en Ópalo.', chip('Eventos', 'a'), undefined, undefined, REDL) + p_row('Compromiso vencido: lista de precios 2027', 'Plan de 90 días. Era para ayer.', chip('1 día', 'a'), false));
  function person(n, zone, c, cp, v, vp, crm, k, line = true, note = '') {
    const venta = v ? `<span style="display: flex; justify-content: space-between; font-size: 14px; margin-top: 8px;"><span>Diciembre</span><span class="num"><b>${v}</b> · `
    + `${vp}% de su meta</span></span><span style="display: block; margin-top: 5px;">${sbar(vp, 57)}</span>` : `<span style="display: block; font-size: 14px; color: ${MUTED}; margin-top: 8px;">${note}</span>`;
    return `<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: ${line ? '1px solid ' + RULE : '0'}`
    + `; background: transparent; color: ${INK}`
    + `; padding: 12px 0; display: block;"><span style="display: flex; justify-content: space-between; align-items: center; gap: 8px;"><span style="font-weight: 700; font-size: 15.5px;">`
    + `${n}</span>${chip(crm, k)}</span><span style="display: block; font-size: 13px; color: ${MUTED};">${zone}`
    + `</span><span style="display: flex; justify-content: space-between; font-size: 14px; margin-top: 8px;"><span>Contactos</span><span class="num"><b>${c}`
    + `</b> de 18 al ritmo</span></span><span style="display: block; margin-top: 5px;">${sbar(cp, 60)}</span>${venta}</button>`;
  }
  team = p_sec('El equipo esta semana', p_link('Revisión del lunes'), person('José Luis', 'San Miguel, Bajío, Querétaro', 14, 47, '$112,300', 70, 'Faltan 2 fechas', 'a') + person('Carlos', 'CDMX, Monterrey', 19, 63, '$121,700', 68, 'Al día', 'g') + person('Daniel', 'Embajador en CDMX, cuentas de Ópalo', 9, 30, '', 0, '3 vencidas', 'r', false, 'Sin meta de venta. Ópalo compra 2% menos que en 2025.'));
  const ayer = `<div style="margin: 14px 16px 0; padding: 4px 14px; border-radius: 12px; background: ${CARD}; border: 1px solid ${RULE}`
    + `; display: flex; justify-content: space-between; align-items: center; gap: 10px;"><p style="font-size: 14.5px;"><b>Ayer:</b> 17 contactos y 2 pedidos.</p>`
    + `${p_link('Verlos')}</div>`;
  if (e0) {
    function kv(k, v, s = '', pct = null, pace = null, tone = null) {
      const col = { null: INK, g: GRN, r: RED }[tone];
      return `<span style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: 14px; margin-top: 8px;"><span>${py.str(k)}`
    + `</span><span class="num" style="text-align: right;"><b style="color: ${py.str(col)};">${py.str(v)}</b>${py.str(py.t(s) ? ' · ' + s : '')}`
    + `</span></span>` + ((pct != null) ? `<span style="display: block; margin-top: 5px;">${py.str(sbar(pct, pace))}</span>` : '');
    }
    function pyear(n, zone, rows, line = true) {
      return `<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: ${py.str(py.t(line) ? '1px solid ' + RULE : '0')}`
    + `; background: transparent; color: ${py.str(INK)}`
    + `; padding: 12px 0; display: block;"><span style="display: flex; justify-content: space-between; align-items: center; gap: 8px;"><span style="font-weight: 700; font-size: 15.5px;">`
    + `${py.str(n)}</span>${py.str(ic('right', 18, CHEV))}</span><span style="display: block; font-size: 13px; color: ${py.str(MUTED)};">${py.str(zone)}`
    + `</span>${py.str(rows)}</button>`;
    }
    anio = pyear('José Luis', 'San Miguel, Bajío, Querétaro', kv('Venta del año', '$1,284,600', '95% de su meta', 95, 95) + kv('Crecimiento contra 2025', '+24%', 'sin heredadas', undefined, undefined, 'g') + kv('Cuentas nuevas', '4', '$179,300') + kv('Dejaron de comprar', '1', 'Café del Parque') + kv('Contactos del año', '310', 'de 480', 65)) + pyear('Carlos', 'CDMX, Monterrey', kv('Venta del año', '$1,716,300', '93% de su meta', 93, 96) + kv('Crecimiento contra 2025', '+9%', 'sin heredadas', undefined, undefined, 'g') + kv('Cuentas nuevas', '3', '$136,900') + kv('Dejaron de comprar', '0') + kv('Contactos del año', '269', 'de 480', 56)) + pyear('Daniel', 'Embajador en CDMX, cuentas de Ópalo', kv('Lo que compra Ópalo contra 2025', '−2%', undefined, undefined, undefined, 'r') + kv('Contactos del año', '298', 'de 480', 62)) + pyear('Tito · casa', 'Eric y Diane', kv('Venta del año', '$412,000', 'aparte del equipo') + kv('Contactos del año', '88', 'sin meta'), false) + (`<p style="font-size: 13px; color: ${py.str(MUTED)}`
    + `; margin-top: 8px;">Los contactos del año cuentan desde el 31 de agosto. La meta es de 30 por semana.</p>`);
    semana = person('José Luis', 'San Miguel, Bajío, Querétaro', 14, 47, '$112,300', 70, 'Faltan 2 fechas', 'a') + person('Carlos', 'CDMX, Monterrey', 19, 63, '$121,700', 68, 'Al día', 'g') + person('Daniel', 'Embajador en CDMX, cuentas de Ópalo', 9, 30, '', 0, '3 vencidas', 'r', false, 'Sin meta de venta. Ópalo compra 2% menos que en 2025.');
    team = p_sec('El equipo', p_link('Revisión del lunes'), p_seg(['Esta semana', 'El año'], (vista === 'anio') ? 'El año' : 'Esta semana') + ((vista === 'anio') ? anio : semana));
    salud = p_sec('Salud de la cartera', p_count('2 avisos'), p_row('6 clientes ya debían pedir', '$41,300 en pedidos esperados. José Luis 2, Carlos 4.') + p_row('6 saldos de más de 90 días', '$186,000. Carlos $135,900, José Luis $50,100.', '', false), 22);
    body = p_top(4) + band + urg + team + salud + ayer + p_foot('Inicio', undefined, 'Registrar');
    return [(vista === 'anio') ? 'Inicio de Dirección en teléfono, vista del año, etapa 0' : 'Inicio de Dirección en teléfono, etapa 0', body];
  }
  body = p_top(4) + band + urg + team + ayer + p_foot('Inicio', undefined, 'Registrar');
  return ['Inicio de Dirección en teléfono, final', body];
}
