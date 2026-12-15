// Written by diseno/kit/convierte.py from diseno/kit/fd.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import { band, card, lnk, nm, pbar, split, table, tr, urg_block, urg_item, wrap } from './desk.js';
import { AMBL, BR, FIELD, GRNL, REDL, d_stat, d_top, ddoc, sbar } from './fl.js';
import { ACC, ACCT, AMB, AMBT, BAND, BANDMUTED, BANDTXT, GRN, GRNT, INK, MUTED, RED, REDT, ROSE, RULE, SERIF, btn, chip, h2, ic, icon_btn, serif_h1, status_tabs, tabs } from './lib.js';
import { head_card } from './r3.js';

export const CT = ['Seguimiento', 'Cómo va cada una', 'Directorio', 'Cobranza'];

export const VT = ['Ventas del mes', 'Semanas y meses', 'KPIs', 'Efectividad', 'Por confirmar · 2'];

export const PT = ['Revisión del lunes', 'Plan de 90 días', 'Eventos', 'Promociones y estrategia'];

export const PRT = ['Leads entrantes', 'Zonas y prospectos', 'Distribuidores'];

export function pg(title, nav, band_html, body) {
  return ddoc(title, d_top(nav) + band_html + wrap(body));
}

export function people(active = 'Equipo', casa = false) {
  const names = [...['Equipo', 'José Luis', 'Carlos', 'Daniel'], ...(casa ? ['Tito · casa'] : [])];
  return status_tabs(names.map((n) => [n, '', 'n']), active);
}

export function filt(groups = []) {
  return `<div style="display: flex; flex-wrap: wrap; gap: 10px 28px; align-items: center; margin-bottom: 12px;">${groups.join('')}</div>`;
}

export function nw(t) {
  return `<span style="white-space: nowrap;">${t}</span>`;
}

export function acts(secs, pri) {
  const row = secs.map(([t, i]) => btn(t, i, 'sec', true)).join('');
  return `<div style="display: flex; flex-direction: column; gap: 8px;"><div style="display: flex; gap: 8px;">${row}</div><div style="display: flex;">`
    + `${btn(pri[0], pri[1], 'pri', true)}</div></div>`;
}

export function hint(t) {
  return `<p style="font-size: 13.5px; color: ${MUTED}; margin-bottom: 4px;">${t}</p>`;
}

export function sbtn(t, pri = false, icon = null) {
  const st = pri ? `background: ${ACC}; color: #fff; border: 0;` : `background: transparent; color: ${INK}; border: 1px solid ${FIELD};`;
  const i = icon ? ic(icon, 16) : '';
  return `<button type="button" style="${st}`
    + ` min-height: 36px; padding: 0 12px; border-radius: 8px; font-weight: 650; font-size: 14px; white-space: nowrap; display: inline-flex; align-items: center; gap: 6px;">`
    + `${i}${t}</button>`;
}

export function kvd(k, v, w = 120) {
  return `<div style="display: grid; grid-template-columns: ${w}px 1fr; gap: 8px; padding: 7px 0; border-bottom: 1px solid ${RULE}`
    + `; font-size: 14.5px;"><span style="color: ${MUTED};">${k}</span><span>${v}</span></div>`;
}

export function mut(t) {
  return `<span style="color: ${MUTED};">${t}</span>`;
}

export function num(t, bold = true) {
  return `<span class="num" style="font-weight: ${bold ? 650 : 400}; white-space: nowrap;">${t}</span>`;
}

export function tint_block(title, n, items, kind = 'g') {
  const [bg, bd, k] = (kind === 'g') ? [GRNT, GRNL, 'g'] : [AMBT, AMBL, 'a'];
  return `<section style="border: 1px solid ${bd}; background: ${bg}`
    + `; border-radius: 14px; padding: 14px 18px 4px;"><h2 style="font-size: 17px; font-weight: 700; display: flex; gap: 8px; align-items: center;">${title} `
    + `${chip(String(n), k)}</h2>${items.join('')}</section>`;
}

export function t_item(title, sub, tag, action = '', rule = GRNL) {
  return `<div style="display: flex; gap: 14px; align-items: flex-start; padding: 12px 0; border-bottom: 1px solid ${rule}`
    + `;"><div style="flex: 1; min-width: 0;"><p style="font-weight: 700;">${title}</p><p style="font-size: 14px; color: ${MUTED};">${sub}`
    + `</p></div><div style="padding-top: 2px; display: flex; gap: 8px; align-items: center;">${tag}${action}</div></div>`;
}

export function segl(items, active, h = 38) {
  return '<div role="group" aria-label="Vista" style="display: inline-flex; padding: 3px; border-radius: 10px; border: 1px solid #b9b2a4;">' + items.map((t) => `<button type="button" ${(t === active) ? 'aria-pressed="true" ' : ''}style="min-height: ${h}`
    + `px; padding: 0 14px; border: 0; border-radius: 7px; background: ${(t === active) ? INK : 'transparent'}; color: ${(t === active) ? '#f6f4ee' : INK}`
    + `; font-weight: 650; font-size: 14.5px;">${t}</button>`).join('') + '</div>';
}

export function sec_h(text, right = '') {
  return `<div style="margin-bottom: 6px;">${h2(text, right)}</div>`;
}

export function inicio(e0 = false, vista = 'semana') {
  let al2, c2, dn, gap, hd, na, salud, sl, sub, tb, team, up, yrows;
  const b = band('Miércoles 16 de diciembre', ['Inicio', 'Tareas'], 'Inicio', [d_stat('Venta de diciembre', '$234,000', '69% de $340,000. Vamos $39,700 arriba del ritmo.', 69, 57), d_stat('Venta del año', '$3,000,900', '94% de $3,200,000. El ritmo pide 95%: faltan $53,400.', 94, 95), d_stat('Contactos esta semana', '42 <span style="font-size: 17px; color: #c9c4b7;">de 90</span>', 'Al miércoles el ritmo pide 54. La semana pasada: 87.', 47, 60), d_stat('CRM de la semana', '1 de 3 al día', 'José Luis: 2 sin fecha. Daniel: 3 vencidas.', undefined, undefined, undefined, undefined, 'a'), d_stat('Leads sin dueño', '3', 'El más viejo llegó hace 4 días.', undefined, undefined, undefined, undefined, 'r')], undefined, 'Hola, Eric');
  const urg = urg_block('Urgente', 5, [urg_item('Daniel va atrás: 9 contactos de 18 y 3 cuentas vencidas', 'Si el lunes sigue así, su semana cuesta 5% de la comisión de diciembre.', chip('CRM', 'r'), lnk('Ver su semana')), urg_item('Lead sin dueño: Grupo Montaña, Monterrey', 'Lista de precios para 4 restaurantes en San Pedro. Valor estimado: $38,000.', chip('4 días', 'r'), lnk('Asignar')), urg_item('2 pedidos por confirmar: $28,600 fuera de la venta', 'A "Público en general", de José Luis. Le preguntaste ayer y no ha contestado.', chip('Ventas', 'a'), lnk('Ver los pedidos')), urg_item('2 eventos por autorizar', 'Cata en Casa Olmo (José Luis) y capacitación en Ópalo (Carlos).', chip('Eventos', 'a'), lnk('Revisar')), urg_item('Compromiso vencido: lista de precios 2027', 'Plan de 90 días. Era para el 15 de diciembre.', chip('1 día', 'a'), lnk('Abrir el plan'))]);
  function cell(main, sub, pct = null, pace = null) {
    return `${num(main)} ${mut(sub)}` + ((pct != null) ? pbar(pct, pace) : '');
  }
  const al = ['left', 'left', 'left', 'left', 'left', 'right'];
  const rows = [tr([nm('José Luis', 'San Miguel, Bajío, Querétaro'), cell('14', 'de 18 al ritmo', 47, 60), cell('$112,300', '70% de su meta', 70, 57), chip('Faltan 2 fechas', 'a'), nw(`${num('86')} ${mut('de 100')}`), '1'], al), tr([nm('Carlos', 'CDMX, Monterrey'), cell('19', 'de 18 al ritmo', 63, 60), cell('$121,700', '68% de su meta', 68, 57), chip('Al día', 'g'), nw(`${num('93')} ${mut('de 100')}`), '4'], al), tr([nm('Daniel', 'Embajador en CDMX, cuentas de Ópalo'), cell('9', 'de 18 al ritmo', 30, 60), mut('Sin meta de venta. Ópalo compra 2% menos que en 2025.'), chip('3 vencidas', 'r'), nw(`${num('55')} ${mut('de 100')}`), '0'], al), tr([nm('Tito · casa', 'Eric y Diane'), cell('6', 'sin meta'), cell('$34,400', 'aparte del equipo'), mut('No aplica'), mut('No aplica'), '0'], al)];
  team = `<section style="margin-top: 28px;">${sec_h('El equipo esta semana', lnk('Abrir la revisión del lunes'))}` + table(['Persona', 'Contactos', 'Venta del mes', 'CRM semanal', 'KPIs', 'Tareas vencidas'], rows, al) + '</section>';
  if (e0) {
    up = (t) => `<span class="num" style="color: ${GRN}; font-weight: 700;">${t}</span>`;
    dn = (t) => `<span class="num" style="color: ${RED}; font-weight: 700;">${t}</span>`;
    sub = (t) => `<div style="font-size: 13px; color: ${MUTED};">${t}</div>`;
    na = mut('No aplica');
    al2 = ['left', 'left', 'left', 'left', 'left', 'left'];
    c2 = (main, st, pct = null, pace = null) => num(main) + sub(st) + ((pct != null) ? pbar(pct, pace) : '');
    yrows = [tr([nm('José Luis', 'San Miguel, Bajío, Querétaro'), c2('$1,284,600', '95% de su meta', 95, 95), up('+24%') + sub('las mismas cuentas, sin heredadas'), num('4') + sub(nw('$179,300 este año')), num('1') + sub('Café del Parque'), cell('310', 'de 480', 65)], al2), tr([nm('Carlos', 'CDMX, Monterrey'), c2('$1,716,300', '93% de su meta', 93, 96), up('+9%') + sub('las mismas cuentas, sin heredadas'), num('3') + sub(nw('$136,900 este año')), num('0'), cell('269', 'de 480', 56)], al2), tr([nm('Daniel', 'Embajador en CDMX'), mut('Sin meta de venta'), dn('−2%') + sub('lo que compra Ópalo'), na, na, cell('298', 'de 480', 62)], al2), tr([nm('Tito · casa', 'Eric y Diane'), c2('$412,000', 'aparte del equipo'), na, na, na, cell('88', 'sin meta')], al2)];
    hd = `<div style="display: flex; justify-content: space-between; align-items: center; gap: 10px 18px; flex-wrap: wrap; margin-bottom: 6px;"><h2 style="font-size: 17px; font-weight: 700;">El equipo</h2><div style="display: flex; align-items: center; gap: 18px; flex-wrap: wrap;">`
    + `${segl(['Esta semana', 'El año'], (vista === 'anio') ? 'El año' : 'Esta semana')}${lnk('Abrir la revisión del lunes')}</div></div>`;
    tb = (vista === 'anio') ? table(['Persona', 'Venta del año', 'Crecimiento contra 2025', 'Cuentas nuevas', 'Dejaron de comprar', 'Contactos del año'], yrows, al2) + (`<p style="font-size: 13px; color: ${MUTED}`
    + `; margin-top: 10px;">Los contactos del año cuentan desde el 31 de agosto, la primera semana registrada. La meta es de 30 por semana.</p>`) : table(['Persona', 'Contactos', 'Venta del mes', 'CRM semanal', 'KPIs', 'Tareas vencidas'], rows, al);
    team = `<section style="margin-top: 28px;">${hd}${tb}</section>`;
  }
  function fe(t, who, acc, txt, src) {
    return `<li style="padding: 11px 0; border-bottom: 1px solid ${RULE}`
    + `;"><div style="display: flex; justify-content: space-between; gap: 8px;"><span style="font-size: 13px; color: ${MUTED};"><b style="color: ${INK};">`
    + `${who}</b> · ${t}</span>${chip(src, 'n', true)}</div><p style="font-weight: 650; margin-top: 2px;">${acc}</p><p style="font-size: 14px; color: `
    + `${MUTED};">${txt}</p></li>`;
  }
  const feed = card(`${h2('Ayer', '<span class="num" style="font-size: 14px; color: #655f56;">17 contactos · 2 pedidos</span>')}`
    + `\n<ul style="list-style: none; padding: 0; margin: -6px 0 0;">\n`
    + `${fe('Visita', 'Carlos', 'Bistró Lumbre, Roma Norte', 'Quieren el Chenin Blanc por copa desde enero. Cata el 22.', 'App')}\n`
    + `${fe('Pedido', 'José Luis', 'Rosa de Sal', '$13,600: Tinto Joven y Rosado.', 'Zoho')}\n`
    + `${fe('Llamada', 'Carlos', 'Norvin, Monterrey', 'Acepta la cata para restaurantes en enero; propone el 21.', 'App')}\n`
    + `${fe('Visita', 'José Luis', 'Cantina Los Arcos', 'Pidieron Rosado para Navidad, falta confirmar cajas.', 'Hoja')}\n</ul>${lnk('Ver los 17')}`);
  const promo = card(`${h2('Promociones', lnk('Abrir'))}`
    + `\n<p style="font-size: 14.5px; margin-top: -8px;"><b>Bonificación 8%</b> termina el 31 de diciembre: 4 cuentas ya la ganaron y 6 están cerca.</p>\n<p style="font-size: 14.5px;"><b>Cierres de inicio de año</b> empieza el 5 de enero. Carlos entrega la lista el 19.</p>`);
  if (e0) {
    function sl(t, s, a) {
      return `<li style="padding: 11px 0; border-bottom: 1px solid ${RULE}`
    + `; display: flex; justify-content: space-between; gap: 12px; align-items: flex-start;"><span style="min-width: 0;"><span style="display: block; font-weight: 650;">`
    + `${t}</span><span style="display: block; font-size: 14px; color: ${MUTED};">${s}</span></span><span style="flex: none; white-space: nowrap;">${lnk(a)}`
    + `</span></li>`;
    }
    salud = card(`${h2('Salud de la cartera', '<span class="num" style="font-size: 14px; color: #655f56;">2 avisos</span>')}`
    + `\n<ul style="list-style: none; padding: 0; margin: -6px 0 0;">\n`
    + `${sl('6 clientes ya debían pedir', '$41,300 en pedidos esperados. José Luis 2, Carlos 4.', 'Verlos')}\n`
    + `${sl('6 saldos de más de 90 días', '$186,000. Carlos $135,900, José Luis $50,100.', 'Cobranza')}\n</ul>`);
    gap = '<div style="height: 16px;"></div>';
    return pg((vista === 'anio') ? 'Inicio de Dirección, vista del año, etapa 0' : 'Inicio de Dirección, etapa 0', 'Inicio', b, filt([people('Equipo', true)]) + split(urg + team, feed + gap + salud + gap + promo));
  }
  return pg('Inicio de Dirección, final', 'Inicio', b, split(urg + team, feed + '<div style="height: 16px;"></div>' + promo));
}

export function tareas() {
  const b = band('Tareas', ['Inicio', 'Tareas'], 'Tareas', [d_stat('Por hacer', '68', 'José Luis 38 · Carlos 30. De prioridad alta: 9.'), d_stat('Vencidas', '5', 'La semana pasada: 3. La más vieja: 6 días.', undefined, undefined, undefined, undefined, 'r'), d_stat('Vencen en siete días', '14', '6 son de la campaña Crecer 2027.'), d_stat('Hechas a tiempo en diciembre', '82%', '9 de 11. Noviembre: 64%.', 82)], btn('Agregar tarea', 'plus'));
  const f = filt([status_tabs([['Todos', '', 'n'], ['José Luis', 38, 'n'], ['Carlos', 30, 'n'], ['Daniel', 0, 'n']], 'Todos'), status_tabs([['Por hacer', 68, 'n'], ['Alta', 9, 'n'], ['Vencidas', 5, 'r'], ['Hechas', 11, 'g']], 'Por hacer')]);
  const camps = '<div style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; align-items: center;">' + ['Todas las campañas', 'Crecer 2027 · 21', 'Plan Q1 2027 · 9', 'Catas virtuales · 3', 'Bonificación 8% · 6', 'Recuperar 2027 · 2', 'Seguimientos vencidos · 7'].map((t, i) => `<button type="button" style="min-height: 36px; padding: 0 12px; border-radius: 18px; border: 1px solid ${(i === 0) ? INK : RULE}; background: `
    + `${(i === 0) ? INK : 'transparent'}; color: ${(i === 0) ? '#f6f4ee' : INK}; font-size: 13.5px; font-weight: 600;">${t}</button>`).join('') + '</div>';
  const R = [['Vencida 2 días', 'r', 'Monterrey: cata para restaurantes con Norvin', 'Carlos', 'Crecer 2027', 'Alta', true], ['Vencida 2 días', 'r', 'Pasar sus clientes a su correo de la bodega', 'José Luis', '', 'Normal', false], ['Hoy', 'a', 'Enviar cotización a Casa Olmo', 'José Luis', 'Seguimientos vencidos', 'Normal', false], ['Vie 18', 'n', '3 catas virtuales: elegir vinos y enviar', 'Carlos', 'Catas virtuales', 'Alta', false], ['Vie 18', 'n', 'Nube Baja: propuesta de carta de invierno', 'José Luis', 'Crecer 2027', 'Alta', false], ['Vie 18', 'n', 'Lista de 15 restaurantes de lujo en San Miguel', 'José Luis', 'Crecer 2027', 'Alta', false], ['Sáb 19', 'n', 'Proponer cierres de inicio de año', 'Carlos', 'Plan Q1 2027', 'Normal', false], ['Lun 21', 'n', 'Llamar a 3 cuentas cerca de la bonificación del 8%', 'Carlos', 'Bonificación 8%', 'Normal', false], ['Lun 28', 'n', 'Completar el directorio de sus cuentas', 'Los tres', '', 'Baja', false]];
  const pr = { Alta: chip('Alta', 'acc'), Normal: mut('Normal'), Baja: chip('Baja', 'n') };
  const rows = R.map(([d, k, t, q, c, p, s]) => tr([chip(d, k), nm(t), q, mut(c), pr[p]], undefined, s));
  const left = f + camps + hint('Por fecha. La prioridad alta va marcada y tiene su filtro.') + table(['Para cuándo', 'Tarea', 'De quién es', 'Campaña', 'Prioridad'], rows);
  const right = card(`<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: ${MUTED}`
    + `; font-weight: 650;">Carlos · Crecer 2027 · la pidió Eric el 11 dic</p>\n<h2 style="font-family: ${SERIF}`
    + `; font-weight: 500; font-size: 25px; line-height: 1.15;">Monterrey: cata para restaurantes con Norvin</h2></div>`
    + `${icon_btn('x', 'Cerrar', undefined, INK)}`
    + `</div>\n<p>Proponer a Norvin una cata en enero para 8 grupos de restaurantes de San Pedro, con muestras de nuestra parte.</p>\n<div style="padding: 12px 14px; border-radius: 12px; background: `
    + `${REDT}; border: 1px solid ${REDL}`
    + `;"><div style="display: flex; justify-content: space-between; gap: 8px;"><span style="font-size: 13px; font-weight: 700; color: ${RED}`
    + `;">Vencida</span>${chip('Era para el lunes 14', 'r')}`
    + `</div>\n<p style="margin-top: 6px;">Último contacto de Carlos con Norvin: ayer, llamada. "Acepta la cata; propone el 21 de enero."</p></div>\n<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Prioridad</p><div style="display: flex; gap: 8px;">`
    + `${sbtn('Alta', true)}${sbtn('Normal')}${sbtn('Baja')}`
    + `</div></div>\n<div style="display: flex; flex-direction: column; gap: 8px;"><div style="display: flex;">${btn('Marcar hecha', 'check', 'pri', true)}`
    + `</div>\n<div style="display: flex; flex-wrap: wrap; gap: 6px;">${sbtn('Registrar contacto', undefined, 'plus')}`
    + `${sbtn('Cambiar fecha', undefined, 'cal')}${sbtn('Editar')}</div></div>\n<div style="border-top: 1px solid ${RULE}`
    + `; padding-top: 12px;"><p style="font-size: 13px; color: ${MUTED}`
    + `; font-weight: 650;">Notas</p>\n<p style="font-size: 14.5px; margin-top: 4px;"><b>Carlos, ayer:</b> Norvin confirma interés; falta lista de restaurantes y fecha.</p></div>`);
  return pg('Tareas de Dirección, final', 'Inicio', b, split(left, right));
}

export function seguimiento() {
  const b = band('Cuentas', CT, 'Seguimiento', [d_stat('Cuentas del equipo', '75', 'José Luis 26 · Carlos 31 · Daniel 18.'), d_stat('Vencidas', '7', 'La semana pasada: 4. La más atrasada: 9 días.', undefined, undefined, undefined, undefined, 'r'), d_stat('Sin próxima fecha', '5', 'Cuentan para la regla del lunes.', undefined, undefined, undefined, undefined, 'a'), d_stat('En juego en las vencidas', '$43,500', 'Pedidos que tocan antes de un mes en 4 de las 7. De las otras 3, 2 aún no compran y 1 compra por Ópalo.', undefined, undefined, undefined, undefined, 'a'), d_stat('Seguimientos a tiempo', '86%', 'En diciembre. Noviembre: 79%.', 86)]);
  const f = filt([people(), status_tabs([['Vencidas', 7, 'r'], ['Al día', 63, 'g'], ['Sin fecha', 5, 'a'], ['Principales', 15, 'n'], ['Todas', 75, 'n']], 'Vencidas')]);
  const R = [['Hotel Piedra Viva', 'José Luis', 'Catalogado', 'hace 16 días · Visita', 'Llevar muestras del Tempranillo Gran Reserva.', '9 días', true, '~$14,800', 'hacia el 27 dic'], ['Taquería Bruma', 'Daniel', 'Contacto inicial', 'hace 14 días · WhatsApp', 'Mandar la carta de vinos sugerida.', '7 días', false, '', 'aún no compra'], ['Cantina Los Arcos', 'José Luis', 'Compra regular', 'hace 12 días · Visita', 'Confirmar el Rosado para Navidad.', '4 días', false, '~$8,200', 'hacia el 4 ene'], ['Café Mareas', 'Daniel', 'En proceso', 'hace 5 días · WhatsApp', 'Volver a intentar; no contestó.', '3 días', false, '', 'aún no compra'], ['Comedor Arena', 'Daniel', 'Catalogado', 'hace 11 días · Llamada', 'Revisar por qué Ópalo no ha resurtido.', '2 días', false, '', 'compra por Ópalo'], ['Hacienda Tres Cruces', 'José Luis', 'Compra regular', 'hace 8 días · Llamada', 'Cerrar el vino de la boda del 9 de enero.', '1 día', false, '~$10,700', 'hacia el 29 dic'], ['Mesón Tula, Condesa', 'Carlos', 'Catalogado', 'hace 9 días · Llamada', 'Enviar cotización de Chenin Blanc por caja.', '1 día', false, '~$9,800', 'ya le tocaba']];
  const al = ['left', 'left', 'left', 'left', 'right', 'left'];
  const rows = R.map(([a, p, e, u, s, d, sel, v, w]) => tr([nm(a, e), nw(p), mut(u), s, (v ? num(v) : '') + `<div style="font-size: 13px; color: ${(w === 'ya le tocaba') ? AMB : MUTED}; white-space: nowrap;">${w}</div>`, chip('Vencida ' + d, 'r')], al, sel));
  const left = f + hint('La más atrasada primero. El próximo pedido sale de su ritmo y de su pedido promedio.') + table(['Cuenta', 'Vendedor', 'Último contacto', 'Siguiente paso', 'Próximo pedido', 'Próximo contacto'], rows, al);
  function ev(m, t) {
    return `<li style="padding: 9px 0; border-bottom: 1px solid ${RULE};"><p style="font-size: 13px; color: ${MUTED};">${m}</p><p style="font-size: 14.5px;">${t}`
    + `</p></li>`;
  }
  const right = card(`<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: ${MUTED}`
    + `; font-weight: 650;">José Luis · San Miguel</p>\n<h2 style="font-family: ${SERIF}`
    + `; font-weight: 500; font-size: 26px; line-height: 1.1;">Hotel Piedra Viva</h2>\n<p style="font-size: 14px; color: ${MUTED}`
    + `;">Mariana Ruiz, compras · 415 555 0100</p>\n<div style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px;">${chip('Catalogado', 'n')}`
    + `${chip('Copeo: Rosado', 'acc')}${chip('Encuesta: le toca', 'a')}</div></div>${icon_btn('x', 'Cerrar', undefined, INK)}</div>\n`
    + `${acts([['WhatsApp', 'wa'], ['Llamar', 'tel']], ['Registrar contacto', 'plus'])}\n<div style="padding: 12px 14px; border-radius: 12px; background: `
    + `${REDT}; border: 1px solid ${REDL}`
    + `;"><div style="display: flex; justify-content: space-between; gap: 8px;"><span style="font-size: 13px; font-weight: 700; color: ${RED}`
    + `;">Siguiente paso</span>${chip('Vencido desde el 7 dic', 'r')}`
    + `</div>\n<p style="margin-top: 6px; font-weight: 600;">Llevar muestras del Tempranillo Gran Reserva para la carta de invierno.</p></div>\n<div style="padding: 10px 14px; border-radius: 12px; background: `
    + `${GRNT}; border: 1px solid ${GRNL}; display: flex; gap: 10px; align-items: flex-start;">${ic('sparkle', 20, GRN)}`
    + `<p style="font-size: 14.5px;"><b>Bonificación 8%:</b> ya la ganó este trimestre.</p></div>\n<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; border-top: 1px solid `
    + `${RULE}; border-bottom: 1px solid ${RULE}; padding: 12px 0;">\n<div><p style="font-size: 12.5px; color: ${MUTED}`
    + `; font-weight: 600;">Venta 2026</p><p class="num" style="font-size: 19px; font-weight: 700;">$186,400</p><p style="font-size: 12.5px; color: ${GRN}`
    + `; font-weight: 650;">+22% contra 2025</p></div>\n<div><p style="font-size: 12.5px; color: ${MUTED}`
    + `; font-weight: 600;">Último pedido</p><p class="num" style="font-size: 19px; font-weight: 700;">$14,800</p><p style="font-size: 12.5px; color: `
    + `${MUTED};">2 dic</p></div>\n<div><p style="font-size: 12.5px; color: ${MUTED}`
    + `; font-weight: 600;">Próximo pedido</p><p class="num" style="font-size: 19px; font-weight: 700;">~$14,800</p><p style="font-size: 12.5px; color: `
    + `${MUTED};">hacia el 27 dic · pide cada 25 días</p></div></div>\n<div>${h2('Historial')}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">\n`
    + `${ev('2 dic · Pedido · Zoho', '$14,800: 24 Chenin Blanc y 12 Rosado.')}\n`
    + `${ev('30 nov · Visita · José Luis', 'Quieren un tinto con más cuerpo para el menú de invierno; pidieron muestras.')}\n`
    + `${ev('14 sep · Encuesta · Dirección', 'Contenta. "Quisiéramos más capacitación al piso."')}</ul>${lnk('Ver los 14 contactos')}`
    + `</div>\n<div style="display: flex; flex-wrap: wrap; gap: 4px 18px;">${lnk('Ver su directorio')}${lnk('Cómo va la cuenta')}`
    + `${lnk('Hacerle una tarea a José Luis')}</div>`);
  return pg('Seguimiento con la ficha abierta, final', 'Cuentas', b, split(left, right));
}

export function como_va() {
  const b = band('Cuentas', CT, 'Cómo va cada una', [d_stat('Venta 2026 de las cuentas', '$3,000,900', '+14% contra 2025 a la misma fecha ($2,636,600).', undefined, undefined, undefined, undefined, 'g'), d_stat('Clientes activos', '58 <span style="font-size: 17px; color: #c9c4b7;">de 75</span>', 'Pidieron en los últimos 90 días.', 77), d_stat('Clientes nuevos en diciembre', '2', 'En el año: 7, y 5 ya volvieron a pedir (71%).'), d_stat('Pedido promedio', '$10,200', '23 pedidos en diciembre. Noviembre: $9,400.'), d_stat('Sirven por copa', '14 <span style="font-size: 17px; color: #c9c4b7;">de 20</span>', 'Iniciativa de copeo: meta al 31 de marzo. 2 por confirmar.', 70)]);
  const perd = urg_block('Pérdidas críticas', 3, [t_item('Mesón Tula, Condesa · Carlos', '$119,600 a $88,500. Ya le tocaba pedir: 44 días.', chip('−$31,100', 'r'), undefined, REDL), t_item('Cantina Los Arcos · José Luis', '$149,600 a $122,700. Pide menos Rosado desde septiembre.', chip('−$26,900', 'r'), undefined, REDL), t_item('Vinoteca Salto · José Luis', '$71,300 a $52,900. Sin pedido en 40 días.', chip('−$18,400', 'r'), undefined, REDL)]);
  const gan = tint_block('Ganancias fuertes', 3, [t_item('Grupo Pinar Polanco · Carlos', '$279,200 a $402,100. +44%.', chip('+$122,900', 'g')), t_item('Rosa de Sal · José Luis', 'Cliente nuevo. Último pedido hace 1 día.', chip('+$98,400', 'g')), t_item('Hacienda Tres Cruces · José Luis', '$163,600 a $214,300. +31%.', chip('+$50,700', 'g'))]);
  const two = `<div style="display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 22px;"><div style="flex: 1 1 380px; min-width: 0;">${perd}`
    + `</div><div style="flex: 1 1 380px; min-width: 0;">${gan}</div></div>`;
  const f = filt([people(), status_tabs([['Todas', 75, 'n'], ['Ya les tocaba', 6, 'a'], ['Al corriente', 62, 'g'], ['Inactivas', 7, 'n'], ['Con copeo', 14, 'n']], 'Todas')]);
  const R = [['Grupo Pinar Polanco', 'Carlos', '$279,200', '$402,100', '+$122,900 · +44%', 'g', '26', '14 días', 'Al corriente', 'g', '12 dic', 'Chenin Blanc, Rosado'], ['Hacienda Tres Cruces', 'José Luis', '$163,600', '$214,300', '+$50,700 · +31%', 'g', '20', '18 días', 'Al corriente', 'g', '11 dic', 'Chenin Blanc'], ['Ópalo Distribución', 'Carlos', '$224,800', '$197,800', '−$27,000 · −12%', 'r', '12', '30 días', 'Al corriente', 'g', '9 dic', ''], ['Hotel Piedra Viva', 'José Luis', '$152,800', '$186,400', '+$33,600 · +22%', 'g', '14', '25 días', 'Al corriente', 'g', '2 dic', 'Rosado'], ['Bistró Lumbre', 'Carlos', '$151,100', '$163,200', '+$12,100 · +8%', 'g', '17', '21 días', 'Al corriente', 'g', '15 dic', 'Chenin Blanc'], ['Cantina Los Arcos', 'José Luis', '$149,600', '$122,700', '−$26,900 · −18%', 'r', '15', '21 días', 'Al corriente', 'g', '14 dic', ''], ['Mesón Tula, Condesa', 'Carlos', '$119,600', '$88,500', '−$31,100 · −26%', 'r', '9', '33 días', 'Ya le tocaba', 'a', '2 nov', '']];
  const al = ['left', 'left', 'right', 'right', 'right', 'right', 'left', 'left', 'left'];
  const rows = R.map(([a, p, y5, y6, d, k, n12, cada, rt, rk, ult, cp]) => tr([nm(a, cp ? 'Copeo: ' + cp : ''), nw(p), num(y5, false), num(y6), `<span class="num" style="color: ${(k === 'g') ? GRN : RED}; font-weight: 650; white-space: nowrap;">${d}</span>`, num(n12, false), mut(cada), chip(rt, rk), mut(ult)], al));
  const tbl = sec_h('Año contra año', mut('La que más compra primero')) + table(['Cliente', 'Vendedor', '2025 a la fecha', '2026', 'Diferencia', 'Pedidos 12 m', 'Pide cada', 'Ritmo', 'Último pedido'], rows, al) + lnk('Ver las 75');
  function stage(n, c, v, w, note) {
    return `<div style="padding: 9px 0; border-bottom: 1px solid ${RULE}`
    + `;"><div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px;"><span style="font-weight: 650;">${n}`
    + ` <span class="num" style="color: ${MUTED}; font-weight: 500;">${c}</span></span><span class="num" style="font-weight: 700;">${v}`
    + `</span></div><div style="margin: 6px 0 4px;">${sbar(w, null, ACC, RULE, 8)}</div><p style="font-size: 13px; color: ${MUTED};">${note}</p></div>`;
  }
  const emb = card(`${h2('Embudo', chip('4 sin etapa', 'a'))}\n<p style="font-size: 14px; color: ${MUTED}`
    + `; margin-top: -8px;">Cuántas cuentas hay en cada etapa y cuánto dinero representan.</p>\n<div>`
    + `${stage('Contacto inicial', 11, '$380,000', 16, 'Estimado al año si llegan a comprar.')}`
    + `${stage('En proceso', 14, '$540,000', 23, 'Estimado al año si llegan a comprar.')}${stage('Catalogado', 19, '$612,400', 26, 'Vendido en 2026.')}`
    + `${stage('Compra regular', 27, '$2,388,500', 100, 'Vendido en 2026.')}`
    + `</div>\n<p style="font-size: 14.5px;"><b>Por ganar: $920,000 al año</b> en 25 cuentas que todavía no compran regular.</p>\n${lnk('Ver por persona')}`);
  const cop = '';
  return pg('Cómo va cada una, final', 'Cuentas', b, split(two + f + tbl, emb));
}

export function directorio() {
  const b = band('Cuentas', CT, 'Directorio', [d_stat('Cuentas en el libro', '88', '75 en México · 13 en Estados Unidos.'), d_stat('Con datos completos', '61 <span style="font-size: 17px; color: #c9c4b7;">de 88</span>', 'Meta: 88 de 88 el lunes 28.', 69), d_stat('Sin correo', '19', 'Sin persona de contacto: 8.', undefined, undefined, undefined, undefined, 'a'), d_stat('Encuestas del trimestre', '19 contentos', 'De 22 respuestas. 2 regulares y 1 no contento: hay que llamarle.'), d_stat('Les toca encuesta', '9', 'Clientes activos sin encuesta en 90 días.', undefined, undefined, undefined, undefined, 'a')], btn('Nueva cuenta', 'plus'));
  const falta = `<div style="border: 1px solid ${REDL}; background: ${REDT}`
    + `; border-radius: 12px; padding: 10px 14px; margin-bottom: 14px; display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center;"><p style="flex: 1 1 320px;"><b style="color: `
    + `${RED}`
    + `;">Faltan datos en 27 cuentas.</b> Cada una necesita persona de contacto, teléfono y correo.</p><div style="display: flex; gap: 6px; flex-wrap: wrap;">`
    + `${chip('José Luis: 5', 'r')}${chip('Carlos: 12', 'r')}${chip('Daniel: 10', 'r')}</div></div>`;
  const search = `<label style="flex: 1 1 240px; display: flex; align-items: center; gap: 8px; min-height: 44px; border: 1px solid ${FIELD}`
    + `; border-radius: 10px; padding: 0 12px; color: ${MUTED};">${ic('search', 18)}<span>Buscar cuenta, persona, teléfono o ciudad</span></label>`;
  const f = `<div style="display: flex; flex-wrap: wrap; gap: 10px 14px; align-items: center; margin-bottom: 12px;">${search}` + status_tabs([['Todas', 88, 'n'], ['Incompletas', 27, 'a'], ['México', 75, 'n'], ['Estados Unidos', 13, 'n'], ['Con copeo', 14, 'n'], ['Les toca encuesta', 9, 'a']], 'Todas') + '</div>';
  const miss = `<span style="color: ${AMB}; font-weight: 650;">Falta</span>`;
  const ok = `<span style="color: ${GRN}; font-weight: 650;">Sí</span>`;
  function grp(t, n) {
    return `<tr><td colspan="8" style="padding: 16px 0 6px; font-weight: 700; border-bottom: 1px solid ${RULE};">${t} <span class="num" style="color: ${MUTED}`
    + `; font-weight: 500;">${n}</span></td></tr>`;
  }
  function r(a, tipo, cd, who, tel, mail, at, cp, en, ek, sel = false) {
    return tr([nm(a, `${tipo} · ${cd}`), who, tel ? num(tel, false) : miss, mail ? ok : miss, nw(at), cp ? chip(cp, 'acc') : mut('No'), chip(en, ek)], undefined, sel);
  }
  const rows = [grp('Bajío', 26), r('Cantina Los Arcos', 'Cantina', 'San Miguel', 'Rubén Lara, dueño', '415 555 0101', true, 'José Luis', '', 'No contento · 2 nov', 'r'), r('Hacienda Tres Cruces', 'Hotel', 'San Miguel', 'Paola Ibarra, eventos', '415 555 0102', true, 'José Luis', 'Chenin Blanc', 'Contenta · 12 oct', 'g'), r('Hotel Piedra Viva', 'Hotel', 'San Miguel', 'Mariana Ruiz, compras', '415 555 0100', false, 'José Luis', 'Rosado', 'Le toca', 'a', true), r('La Mezcalera del Jardín', 'Bar', 'San Miguel', 'Sofía Luna, bar', '415 555 0103', true, 'José Luis', 'Rosado', 'Contenta · 5 nov', 'g'), grp('CDMX y Centro', 37), r('Bistró Lumbre', 'Restaurante', 'Roma Norte', 'Renata Cruz, gerente', '55 5555 0104', true, 'Carlos', 'Chenin Blanc', 'Enviada hace 3 días', 'n'), r('Comedor Arena', 'Restaurante', 'Condesa', 'Luis Tapia, dueño', '', true, 'Daniel', '', 'Le toca', 'a'), r('Grupo Pinar Polanco', 'Grupo', 'Polanco', 'Andrés Lozano, sommelier', '55 5555 0105', true, 'Carlos', 'Chenin Blanc, Rosado', 'Contento · 30 sep', 'g'), r('Ópalo Distribución', 'Distribuidor', 'CDMX', 'Jorge Medina, director', '55 5555 0106', false, 'Carlos', '', 'Le toca', 'a'), grp('Estados Unidos · Texas', 13)];
  const US = [['Hill Country Wine Co.', 'Texas', '41'], ['Front Range Beverage', 'Colorado', '28'], ['Gulf Coast Spirits', 'Texas', '19'], ['Prairie Wine Partners', 'Illinois', '12']];
  const usd = `<section style="margin-top: 26px;">${sec_h('Distribuidores en Estados Unidos', mut('Cajas enviadas en 2026, del reporte del importador'))}` + table(['Distribuidor', 'Estado', 'Cajas'], US.map(([n, e, c]) => tr([nm(n), e, num(c)], ['left', 'left', 'right'])), ['left', 'left', 'right']) + lnk('Ver los 12') + '</section>';
  const left = falta + f + hint('Por zona y por nombre. Una fila abre a su gente, su copeo y su encuesta.') + table(['Cuenta', 'Contacto', 'Teléfono', 'Correo', 'Atiende', 'Copeo', 'Encuesta'], rows) + lnk('Ver las 88') + usd;
  function per(n, role, tel, mail) {
    return `<div style="padding: 9px 0; border-bottom: 1px solid ${RULE};"><p style="font-weight: 650;">${n} <span style="font-weight: 400; color: ${MUTED};">· `
    + `${role}</span></p><p style="font-size: 14px;" class="num">${tel} · ${mail}</p></div>`;
  }
  const right = card(`<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: ${MUTED}`
    + `; font-weight: 650;">Hotel · San Miguel · la atiende José Luis</p>\n<h2 style="font-family: ${SERIF}`
    + `; font-weight: 500; font-size: 26px; line-height: 1.1;">Hotel Piedra Viva</h2></div>${icon_btn('x', 'Cerrar', undefined, INK)}`
    + `</div>\n<div style="display: flex; gap: 8px;">${btn('WhatsApp', 'wa', 'sec', true)}${btn('Llamar', 'tel', 'sec', true)}${btn('Editar', null, 'sec')}`
    + `</div>\n<div>${h2('Su gente')}${per('Mariana Ruiz', 'compras', '415 555 0100', miss + ' correo')}`
    + `${per('Darío Peña', 'chef', '415 555 0107', 'sin correo')}${per('Lucía Ortiz', 'cuentas por pagar', '415 555 0108', 'con correo')}</div>\n<div>`
    + `${kvd('Entrega', 'Aldama 53, Centro. Recibe martes y jueves, de 9 a 12.', 90)}`
    + `${kvd('Copeo', 'Rosado, 12 botellas al mes. Lo confirmó José Luis el 2 dic.', 90)}${kvd('Encuesta', 'Le toca. La última, el 14 sep: contenta.', 90)}`
    + `</div>\n<div style="border: 1px solid ${FIELD}`
    + `; border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 10px;">\n<p style="font-size: 13px; font-weight: 700; color: `
    + `${ACC}`
    + `;">Encuesta para Mariana Ruiz</p>\n<p style="font-size: 14.5px;">Hola Mariana, soy Eric, de Dos Búhos. Gracias por tenernos en el hotel este año. ¿Me regalas 20 segundos para decirnos cómo te hemos atendido? Es una carita y un comentario. `
    + `${chip('Liga de la encuesta', 'n', true)}</p>\n<div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">`
    + `${btn('Enviar por WhatsApp', 'wa')}${sbtn('Cambiar el mensaje')}</div>\n<p style="font-size: 13px; color: ${MUTED}`
    + `;">La puede mandar quien lleva la cuenta o Dirección. Queda como contacto de quien la manda; la respuesta también, y si no está contenta les avisa a los dos en Urgente.</p></div>`);
  return pg('Directorio, final', 'Cuentas', b, split(left, right));
}

export function cobranza() {
  const seg = [['Hasta 30 días', 61400], ['31 a 60', 48700], ['61 a 90', 24820], ['Más de 90', 186000]];
  const ag = seg.map(([n, v]) => `<div style="display: grid; grid-template-columns: 110px 1fr 84px; gap: 12px; align-items: center; font-size: 14px;"><span style="color: ${BANDMUTED}`
    + `;">${n}</span>${sbar(py.round(v / 186000 * 100), null, ROSE, BR, 10)}<span class="num" style="text-align: right; font-weight: 700; color: `
    + `${(n === 'Más de 90') ? '#f2a493' : BANDTXT};">$${py.comma(v)}</span></div>`).join('');
  const aging = `<div style="flex: 2 1 420px; min-width: 0;"><p style="font-size: 13px; color: ${BANDMUTED}`
    + `; font-weight: 600; margin-bottom: 10px;">Antigüedad del saldo</p><div style="display: flex; flex-direction: column; gap: 9px;">${ag}</div></div>`;
  const stats = [d_stat('Por cobrar', '$320,920', '32 facturas de 18 clientes. Hace un mes: $371,800.'), d_stat('Vencido de más de 90 días', '$186,000', '58% del saldo. Hace un mes: 65%.', undefined, undefined, undefined, undefined, 'r'), d_stat('Se espera cobrar en diciembre', '$141,700', 'Según lo que prometió cada cliente. Gestiones del mes: 14.')].map((s) => `<div style="flex: 1 1 190px; min-width: 0;">${s}</div>`).join('');
  const b = `<section style="background: ${BAND}; color: ${BANDTXT}`
    + `;"><div style="max-width: 1366px; margin: 0 auto; padding: 18px 32px 24px; display: flex; flex-direction: column; gap: 16px;">`
    + `${serif_h1('Cuentas', 40)}${tabs(CT, 'Cobranza', true)}<div style="display: flex; flex-wrap: wrap; gap: 20px 40px; border-top: 1px solid ${BR}`
    + `; padding-top: 16px;">${stats}${aging}</div></div></section>`;
  const urg = urg_block('Sin gestión en 30 días', 2, [urg_item('Distribuidora Altiplano · Carlos', '$78,300 en 3 facturas. La más vieja, de 142 días. Envíos pausados.', chip('31 días', 'r'), lnk('Abrir')), urg_item('Bar Mezquite · José Luis', '$21,500 en 1 factura de 97 días.', chip('44 días', 'r'), lnk('Abrir'))]);
  const f = filt([people(), status_tabs([['Más de 90 días', 6, 'r'], ['61 a 90', 3, 'a'], ['31 a 60', 4, 'n'], ['Todas', 18, 'n']], 'Más de 90 días')]);
  const R = [['Distribuidora Altiplano', 'Carlos', '3', '$78,300', '142 días', 'Hace 31 días. "Pago parcial en enero."', '$25,000', true], ['Vinos del Puerto', 'Carlos', '2', '$34,900', '118 días', 'Hace 6 días. Plan de pagos.', '$12,000', false], ['Terraza Olivo', 'Carlos', '1', '$22,700', '104 días', 'Hace 9 días. Promete el 20.', '$22,700', false], ['Bar Mezquite', 'José Luis', '1', '$21,500', '97 días', 'Hace 44 días.', 'Sin promesa', false], ['La Barra de Ana', 'José Luis', '2', '$16,200', '95 días', 'Hace 2 días. Paga el 19.', '$16,200', false], ['Hostal Cuatro Vientos', 'José Luis', '1', '$12,400', '91 días', 'Hace 8 días. Transferencia.', '$12,400', false]];
  const al = ['left', 'left', 'right', 'right', 'left', 'left', 'right'];
  const rows = R.map(([a, p, fa, s, d, g, pr, sel]) => tr([nm(a), nw(p), num(fa, false), num(s), chip(d, 'r'), mut(g), num(pr, false)], al, sel));
  const left = urg + '<div style="height: 22px;"></div>' + f + hint('La factura más vieja primero.') + table(['Cliente', 'Vendedor', 'Facturas', 'Saldo', 'Más antigua', 'Última gestión', 'Pronóstico dic'], rows, al);
  const right = card(`${head_card('Carlos · CDMX · distribuidor', 'Distribuidora Altiplano', 'Envíos pausados desde el 12 nov')}\n`
    + `${acts([['Llamar', 'tel'], ['WhatsApp', 'wa']], ['Registrar gestión', 'plus'])}`
    + `\n<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; border-top: 1px solid ${RULE}; border-bottom: 1px solid `
    + `${RULE}; padding: 12px 0;">\n<div><p style="font-size: 12.5px; color: ${MUTED}`
    + `; font-weight: 600;">Saldo</p><p class="num" style="font-size: 19px; font-weight: 700; color: ${RED}`
    + `;">$78,300</p></div>\n<div><p style="font-size: 12.5px; color: ${MUTED}`
    + `; font-weight: 600;">Promete</p><p class="num" style="font-size: 19px; font-weight: 700;">$25,000</p><p style="font-size: 12.5px; color: ${MUTED}`
    + `;">en enero</p></div>\n<div><p style="font-size: 12.5px; color: ${MUTED}`
    + `; font-weight: 600;">Compró 2026</p><p class="num" style="font-size: 19px; font-weight: 700;">$96,500</p></div></div>\n<div>${h2('Facturas')}`
    + `<div style="margin-top: 4px;">${kvd('A-2291 · 27 jul', '$38,100 · 142 días')}${kvd('A-2354 · 23 ago', '$27,600 · 115 días')}`
    + `${kvd('A-2402 · 12 sep', '$12,600 · 95 días')}</div></div>\n<div>${h2('Gestiones')}`
    + `<p style="font-size: 14.5px; margin-top: 4px;"><b>15 nov, llamada (Carlos):</b> "Pago parcial en enero, piden quitar recargos."</p></div>`);
  return pg('Cobranza, final', 'Cuentas', b, split(left, right));
}

export function leads() {
  const b = band('Prospectos', PRT, 'Leads entrantes', [d_stat('Sin dueño', '3', 'La semana pasada: 1. El más viejo: 4 días.', undefined, undefined, undefined, undefined, 'r'), d_stat('En proceso', '5', 'Con alguien del equipo, ya contactados.'), d_stat('Valor estimado abierto', '$83,400', 'De los 6 sin avance.'), d_stat('Primera respuesta', '1.8 días', 'Promedio de diciembre. Noviembre: 3.2.')], btn('Nuevo lead', 'plus'));
  const f = `<div style="margin-bottom: 14px;">`
    + `${status_tabs([['Sin avance', 6, 'r'], ['En proceso', 5, 'a'], ['Cerrados', 12, 'g'], ['Todos', 23, 'n']], 'Sin avance')}</div>`;
  const L = [['hace 4 días', 'Grupo Montaña', 'Lista de precios para 4 restaurantes en San Pedro, Monterrey.', 'Correo', '$38,000', chip('Sin dueño', 'r'), true], ['hace 2 días', 'Lucía Benítez', 'Vino para su boda en marzo, 120 invitados.', 'Chat', '$18,000', chip('Sin dueño', 'r'), false], ['ayer', 'Hotel Faro Azul', 'Distribución en Puerto Vallarta; preguntan por precio de mayoreo.', 'Correo', '$9,500', chip('De Carlos', 'a'), false], ['ayer', 'Pablo Reyes', 'Comprar 6 cajas para regalos de empresa.', 'Chat', '$4,200', chip('Sin dueño', 'r'), false], ['hoy', 'Restaurante Nogal', 'Lo trajo Eric: cenó ahí el sábado. El chef quiere probar el Chenin Blanc.', 'Eric', '$12,000', chip('De José Luis', 'a'), false], ['hoy', 'Andrea Solís', 'Reservar visita con cata para 6 personas el sábado.', 'Chat', '$1,700', chip('De José Luis', 'a'), false]];
  const al = ['left', 'left', 'left', 'right', 'left'];
  const rows = L.map(([a, n, q, c, v, o, s]) => tr([`<span style="color: ${MUTED}; white-space: nowrap;">${a}</span>`, nm(n, q), c, num(v, false), o], al, s));
  const left = f + hint('El más viejo primero. Los que tú o el equipo dan de alta entran en la misma lista.') + table(['Llegó', 'Quién y qué pide', 'Por', 'Valor', 'Dueño'], rows, al);
  const right = card(`<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: ${MUTED}`
    + `; font-weight: 650;">Correo · llegó el sábado 12, 18:40</p>\n<h2 style="font-family: ${SERIF}`
    + `; font-weight: 500; font-size: 26px; line-height: 1.1;">Grupo Montaña</h2>\n<p style="font-size: 14px; color: ${MUTED}`
    + `;">Rodrigo Treviño, director de compras · Monterrey</p></div>${icon_btn('x', 'Cerrar', undefined, INK)}</div>\n`
    + `${acts([['Correo', 'mail'], ['Llamar', 'tel']], ['Asignar a Carlos', 'users'])}\n<div><p style="font-size: 13px; font-weight: 700; color: ${MUTED}`
    + `;">Qué pide</p><p>Lista de precios y condiciones para 4 restaurantes en San Pedro. Les interesan blancos para copeo y un tinto de guarda para la carta.</p></div>\n<div style="padding: 12px 14px; border-radius: 12px; background: `
    + `${ACCT};"><p style="font-size: 13px; font-weight: 700; color: ${ACC}`
    + `;">Qué hacer</p>\n<p style="margin-top: 4px;">Asignarlo a Carlos: entra en la iniciativa de Monterrey con Norvin. Mandar la lista de precios hoy y proponer la cata del 21 de enero.</p></div>\n<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; border-top: 1px solid `
    + `${RULE}; padding-top: 12px;">\n<div><p style="font-size: 12.5px; color: ${MUTED}`
    + `; font-weight: 600;">Valor estimado</p><p class="num" style="font-size: 19px; font-weight: 700;">$38,000</p><p style="font-size: 12.5px; color: `
    + `${MUTED};">primer pedido</p></div>\n<div><p style="font-size: 12.5px; color: ${MUTED}`
    + `; font-weight: 600;">Sin respuesta</p><p class="num" style="font-size: 19px; font-weight: 700; color: ${RED}`
    + `;">4 días</p><p style="font-size: 12.5px; color: ${MUTED}`
    + `;">la meta es 1 día</p></div></div>\n<div style="display: flex; gap: 4px 16px; flex-wrap: wrap;">${lnk('Ver la conversación')}${lnk('Hacer tarea')}`
    + `${lnk('Pasarlo a cuenta')}<a href="#" style="color: ${MUTED}`
    + `; font-weight: 650; min-height: 44px; display: inline-flex; align-items: center;">No aplica</a></div>`);
  return pg('Leads entrantes, final', 'Prospectos', b, split(left, right));
}

export function _fix(html, pairs = []) {
  for (const [a, c] of pairs) {
    html = html.replaceAll(a, () => c);
  }
  return html.replaceAll(', propuesta</title>', () => ', final</title>');
}
