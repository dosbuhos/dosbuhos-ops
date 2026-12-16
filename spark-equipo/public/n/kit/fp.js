// Written by diseno/kit/convierte.py from diseno/kit/fp.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import { CHEV, FIELD, GRNL, REDL, p_band, p_block, p_check, p_chips, p_count, p_foot, p_hint, p_link, p_row, p_sec, p_seg, p_sheet, p_stat, p_stats, p_tabs, p_title, p_top, p_yr, sbar, sheet_head } from './fl.js';
import { ACC, AMB, BANDTXT, CARD, GRN, GRNT, INK, MUTED, RED, RULE, chip, ic } from './lib.js';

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

export function directorio() {
  const band = p_band([p_tabs(CT, 'Directorio'), `<label style="display: flex; align-items: center; gap: 8px; min-height: 48px; border-radius: 12px; background: #5a5852; padding: 0 12px; color: `
    + `${BANDTXT}; margin-bottom: 2px;">${ic('search', 20)}<span>Buscar cuenta, persona o teléfono</span></label>`, p_stats(p_stat('Directorio completo', '21 de 26', 'Meta: 26 de 26 el lunes 28.', 81) + p_stat('Sirven por copa', '6', 'En noviembre: 4.'), false)]);
  const chips = p_chips([['Todas', 26, MUTED], ['Incompletas', 5, AMB], ['Con copeo', 6, ACC], ['Les toca encuesta', 3, AMB]], 'Todas');
  function d(n, who, tel, tags, line = true) {
    const t = tags.join('');
    const ex = (tel ? meta(tel) : '') + (t ? `<span style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 5px;">${t}</span>` : '');
    return p_row(n, who, '', line, ex);
  }
  const lst = '<div style="padding: 2px 16px 0;">' + d('Bistró Corredor', 'Iván Soto, gerente', '415 555 0111', [chip('Encuesta: contento', 'g')]) + d('Café Arriero', 'Falta el comprador', '415 555 0112', [chip('Falta comprador', 'a'), chip('Falta correo', 'a')]) + d('Cantina Los Arcos', 'Rubén Lara, dueño', '415 555 0101', [chip('Encuesta: no contento', 'r')]) + d('Casa Olmo', 'Elena Prado, eventos', '415 555 0113', [chip('Encuesta: le toca', 'a')]) + d('Fonda Ámbar', 'Tere Aguilar, dueña', '415 555 0114', [chip('Copeo: Chenin Blanc', 'acc')]) + d('Hacienda Tres Cruces', 'Paola Ibarra, eventos', '415 555 0102', [chip('Copeo: Chenin Blanc', 'acc'), chip('Encuesta: contenta', 'g')]) + d('Hotel Piedra Viva', 'Mariana Ruiz, compras', '415 555 0100', [chip('Copeo: Rosado', 'acc'), chip('Falta correo', 'a')], false) + p_link('Ver las 26') + '</div>';
  const body = p_top() + band + chips + p_hint('Por nombre. Toca una cuenta para ver a su gente, llamar o escribir.') + lst + p_foot('Cuentas', undefined, 'Nueva cuenta');
  return ['Directorio del vendedor, final', body];
}

export function recursos() {
  const band = p_band([p_tabs(['Materiales de venta', 'Premios'], 'Materiales de venta'), `<label style="display: flex; align-items: center; gap: 8px; min-height: 48px; border-radius: 12px; background: #5a5852; padding: 0 12px; color: `
    + `${BANDTXT}; margin-bottom: 12px;">${ic('search', 20)}<span>Buscar ficha, vino, precio o premio</span></label>`]);
  function promo(t, d, when, k, mine) {
    return `<div style="padding: 12px 14px; border-radius: 12px; border: 1px solid ${RULE}; background: ${CARD}`
    + `; margin-top: 8px;"><div style="display: flex; justify-content: space-between; gap: 8px; align-items: flex-start;"><b>${t}</b>${chip(when, k)}`
    + `</div><p style="font-size: 14.5px; margin-top: 4px;">${d}</p><p style="font-size: 13.5px; color: ${MUTED}; margin-top: 4px;">${mine}</p></div>`;
  }
  const promos = p_sec('Promociones', p_count('1 vigente · 1 por empezar'), promo('Bonificación 8%', 'El cliente que sube 20% su compra del trimestre recibe 8% en vino.', 'Hasta el 31 dic', 'g', 'Tus cuentas cerca: Fonda Ámbar y Rosa de Sal.') + promo('Cierres de inicio de año', 'Grenache 2021 y Malbec 2020 a precio especial, hasta agotar.', 'Empieza el 5 ene', 'n', 'La lista de vinos y precios llega el 19 dic.'), 16);
  const chips = p_chips([['Fichas', 12, MUTED], ['Listas de precios', 2, MUTED], ['Presentaciones', 3, MUTED], ['Fotos', 18, MUTED], ['Dónde nos venden', 14, MUTED]], 'Fichas', '18px 16px 2px');
  function item(t, d) {
    return `<div style="display: flex; gap: 12px; align-items: center; padding: 10px 0; border-bottom: 1px solid ${RULE}`
    + `;"><span style="width: 40px; height: 50px; border-radius: 6px; background: ${CARD}; border: 1px solid ${RULE}`
    + `; display: grid; place-items: center; color: ${ACC}; flex: none;">${ic('doc', 20)}`
    + `</span><div style="flex: 1; min-width: 0;"><p style="font-weight: 650;">${t}</p><p style="font-size: 13px; color: ${MUTED};">${d}`
    + `</p></div><button type="button" aria-label="Compartir ${t} por WhatsApp" style="width: 44px; height: 44px; border-radius: 10px; border: 1px solid `
    + `${FIELD}; background: transparent; color: ${INK}; display: grid; place-items: center; flex: none;">${ic('wa', 20)}</button></div>`;
  }
  const lst = '<section style="padding: 2px 16px 0;">' + item('Chenin Blanc 2024', 'Ficha técnica y nota de cata · la más compartida del mes') + item('Rosado 2025', 'Ficha técnica · español e inglés') + item('Grenache Gran Reserva 2019', 'Ficha técnica · Gran Oro en Bruselas 2024') + item('Tinto Joven Syrah 2023', 'Ficha técnica · español') + p_link('Ver las 12 fichas') + '</section>';
  const reglas = `<div style="padding: 4px 16px 0;"><div style="border-top: 1px solid ${RULE};">` + p_row('Reglas del equipo', 'CRM semanal, comisión y KPIs: cómo se mide tu trabajo', undefined, false) + '</div></div>';
  const body = p_top() + band + promos + chips + lst + reglas + p_foot('Recursos');
  return ['Recursos del vendedor, final', body];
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
