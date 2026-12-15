// Written by diseno/kit/convierte.py from diseno/kit/fs.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import * as fd from './fd.js';
import * as fp from './fp.js';
import { band, lnk, split, table, tr } from './desk.js';
import { filt, people, pg } from './fd.js';
import { AMBL, BR, FIELD, GRNL, REDL, d_stat, p_band, p_chips, p_count, p_foot, p_hint, p_kv, p_link, p_row, p_sec, p_sheet, p_stat, p_stats, p_tabs, p_title, p_top, sheet_head } from './fl.js';
import { CT, meta } from './fp.js';
import { rows } from './fq.js';
import { AMB, AMBT, CARD, GRN, GRNT, MUTED, RED, REDT, RULE, btn, chip, ic, status_tabs } from './lib.js';

export function cobro_ficha() {
  const two = `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">${btn('WhatsApp', 'wa', 'sec', true)}${btn('Llamar', 'tel', 'sec', true)}`
    + `</div><div style="display: flex; margin-top: 8px;">${btn('Registrar gestión', 'plus', 'pri', true, 48)}</div>`;
  const inner = sheet_head('Cobranza · San Miguel · bar', 'Bar Mezquite', 'Tomás Rivas, dueño · 415 555 0151') + (`<div style="padding: 10px 16px 0; display: flex; gap: 6px; flex-wrap: wrap;">${chip('Más de 90 días', 'r')}${chip('Sin gestión hace 44 días', 'r')}`
    + `</div>`) + `<div style="padding: 14px 16px 0;">${two}</div>` + (`<div style="padding: 10px 16px 0;">${p_kv('Saldo', '$21,500', '1 factura', undefined, RED)}${p_kv('Promete', 'Sin promesa')}`
    + `${p_kv('Compró en 2026', '$58,300', 'último pedido el 10 de septiembre', false)}</div>`) + p_sec('Facturas', p_count('1'), p_kv('A-2318 · 10 sep', '$21,500', '97 días', false, RED), 14) + p_sec('Gestiones', p_count('2'), `<p style="font-size: 14.5px; padding: 8px 0; border-bottom: 1px solid ${RULE}`
    + `;"><b>2 nov, llamada:</b> "Pagan cuando cierre el mes; cambiaron de dueño."</p><p style="font-size: 14.5px; padding: 8px 0;"><b>14 oct, WhatsApp:</b> sin respuesta.</p>`, 14) + `<div style="margin-top: auto; padding: 8px 16px 18px;">${p_link('Abrir la ficha de la cuenta')}</div>`;
  return ['Cobranza de un cliente, etapa 0', p_sheet('Bar Mezquite', inner, 40)];
}

export function dir_evento() {
  const inner = sheet_head('José Luis · lo pidió el lunes 14', 'Cata para el piso de Casa Olmo', 'Jueves 7 de enero, 17:00 · 14 meseros y 2 capitanes') + `<div style="padding: 10px 16px 0; display: flex; gap: 6px; flex-wrap: wrap;">${chip('Por autorizar', 'a')}${chip('Cata o cena maridaje', 'n')}</div>` + (`<div style="padding: 10px 16px 0;">${p_kv('Costo del vino', '$2,400', '8 botellas')}`
    + `${p_kv('Venta esperada', '$18,000', '7.5 veces el costo; el mínimo es 3', undefined, GRN)}${p_kv('Casa Olmo en 2026', '$64,300', 'Catalogado', false)}`
    + `</div>`) + (`<div style="padding: 12px 16px 0;"><p style="font-size: 13px; font-weight: 700; color: ${MUTED}`
    + `;">Vinos</p><p style="margin-top: 2px;">Chenin Blanc, Rosado, Tinto Joven y Tempranillo Gran Reserva.</p><p style="font-size: 13px; font-weight: 700; color: `
    + `${MUTED}; margin-top: 12px;">Para qué</p><p style="margin-top: 2px;">Que el piso venda por copa el Chenin Blanc y el Rosado.</p></div>`) + (`<div style="margin-top: auto; padding: 14px 16px 16px;"><div style="display: flex; flex-direction: column; gap: 8px; border-top: 1px solid ${RULE}`
    + `; padding-top: 12px;"><div style="display: flex;">${btn('Autorizar', 'check', 'pri', true, 52)}`
    + `</div><div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">${btn('Pedir cambios', null, 'sec', true, 48)}`
    + `${btn('No autorizar', null, 'sec', true, 48)}</div></div></div>`);
  return ['Evento por autorizar en teléfono, etapa 0', p_sheet('Cata para el piso de Casa Olmo', inner, 120)];
}

export function dir_ajustes() {
  const band_ = p_band([p_title('Ajustes'), p_stats(p_stat('Hoja del CRM', 'Hoy, 6:00', 'Diario a las 6:00. 412 renglones.', undefined, undefined, 'g') + p_stat('Zoho', 'Hoy, 12:00', 'A las 6:00, 12:00 y 18:00.', undefined, undefined, 'g') + p_stat('Siguientes pasos sugeridos', 'Hoy, 6:10', 'Para 14 cuentas con contacto reciente.', undefined, undefined, 'g'), false), `<div style="display: flex; padding-bottom: 12px;">${btn('Sincronizar ahora', null, 'band', true, 48)}</div>`]);
  function r(t, d, right = '', line = true) {
    return `<div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; padding: 11px 0; border-bottom: `
    + `${line ? '1px solid ' + RULE : '0'};"><div style="min-width: 0;"><p style="font-weight: 700;">${t}</p><p style="font-size: 14px; color: ${MUTED};">`
    + `${d}</p></div>${right}</div>`;
  }
  const quita = `<a href="#" style="color: ${MUTED}`
    + `; font-weight: 650; min-height: 44px; min-width: 44px; display: inline-flex; align-items: center; justify-content: flex-end; flex: none;">Quitar</a>`;
  const acc = p_sec('Quién ve qué', p_count('5 personas'), r('José Luis', 'joseluis@dosbuhos.example · vendedor: ve lo suyo', quita) + r('Daniel', 'daniel@dosbuhos.example · vendedor: ve lo suyo', quita) + r('Carlos', 'carlos@dosbuhos.example · director comercial: ve a todos', quita) + r('Eric', 'eric@dosbuhos.example · Dirección', quita) + r('Diane', 'diane@dosbuhos.example · Dirección', quita, false) + `<div style="display: flex; margin-top: 10px;">${btn('Dar acceso', 'plus', 'sec', true, 48)}</div>`, 18);
  const reglas = p_sec('Metas y reglas', '', r('Contactos por semana', '30 por persona. Verde: 30 o más. Ámbar: de 15 a 29. Rojo: menos de 15.') + r('Cierre de la semana', 'El lunes a las 21:00. Queda fija el martes a las 6:00.') + r('Semana sin el CRM al día', 'Cuesta 5% de la comisión del mes, cada vez.') + r('Peso de los KPIs', 'Resultados 60, actividad en el CRM 25 y calidad de los contactos 15.') + r('Eventos', 'La venta esperada debe ser al menos 3 veces el costo, con el vino a $300 por botella.', undefined, false), 22);
  const valor = p_sec('Valor al año y lo probable', '', r('Valor al año de un prospecto', 'El promedio de lo que nos compran al año las cuentas de ese tipo. Dice Estimado hasta que quien lo lleva lo ajusta.') + r('Lo probable, por etapa', 'Leads 10%, contacto inicial 15% y en proceso 35%. Se vuelve a calcular cada mes.') + r('Próximo pedido de un cliente', 'Su pedido promedio, en la fecha que marca su ritmo.', undefined, false), 22);
  const correos = p_sec('Resúmenes por correo', '', r('Resumen diario', 'Todos los días a las 7:00, a Eric y Diane.') + r('Resumen para la junta', 'Los martes a las 7:30, con la semana ya cerrada.') + r('Aviso al vendedor', 'En el momento, cuando le llega un lead, una tarea o una pregunta.', undefined, false), 22);
  const body = p_top(4) + band_ + acc + reglas + valor + correos + p_foot(null, undefined, false);
  return ['Ajustes en teléfono, etapa 0', body];
}

export function sk(w, h = 14, dark = false, r = 6, mt = 0) {
  return `<span aria-hidden="true" style="display: block; width: ${w}; height: ${h}px; border-radius: ${r}px; background: ${dark ? '#5c5b57' : RULE}`
    + `; margin-top: ${mt}px;"></span>`;
}

export function seg_band(stats) {
  return p_band([p_tabs(CT, 'Seguimiento'), stats]);
}

export const SEG_STATS = p_stat('Vencidas', '3', 'La semana pasada: 2. La más vieja: 9 días.', undefined, undefined, 'r', true) + p_stat('Sin próxima fecha', '2', 'Cuentan para la regla del lunes.', undefined, undefined, 'a') + p_stat('Seguimientos a tiempo en diciembre', '88%', 'Noviembre: 79%.', 88);

export const SEG_CHIPS = [['Vencidas', 3, RED], ['Al día', 21, GRN], ['Sin fecha', 2, AMB], ['Principales', 15, MUTED], ['Todas', 26, MUTED]];

export function st_cargando() {
  function srow(first = false) {
    return `<div style="border-top: ${first ? '0' : '1px solid ' + BR}`
    + `; padding: 12px 0 13px;"><div style="display: flex; justify-content: space-between; align-items: center;">${sk('48%', 14, true)}${sk('18%', 20, true)}`
    + `</div>${sk('72%', 12, true, undefined, 10)}</div>`;
  }
  const band_ = p_band([p_tabs(CT, 'Seguimiento'), `<div role="status" aria-label="Cargando tus cuentas" style="margin-top: -10px;">${srow(true)}${srow()}${srow()}</div>`]);
  const chips = '<div style="display: flex; gap: 6px; padding: 14px 16px 2px;">' + ['30%', '24%', '26%', '20%'].map((w) => sk(w, 44, undefined, 10)).join('') + '</div>';
  function lrow(a, b_, c, line = true) {
    return `<div style="padding: 13px 0; border-bottom: ${line ? '1px solid ' + RULE : '0'}`
    + `;"><div style="display: flex; justify-content: space-between; align-items: center;">${sk(a, 16)}${sk('58px', 24, undefined, 12)}</div>`
    + `${sk(b_, 13, undefined, undefined, 9)}${sk(c, 12, undefined, undefined, 8)}</div>`;
  }
  const lst = '<div aria-hidden="true" style="padding: 8px 16px 0;">' + lrow('52%', '84%', '64%') + lrow('44%', '70%', '58%') + lrow('60%', '78%', '66%') + lrow('38%', '74%', '50%', false) + '</div>';
  const body = p_top() + band_ + chips + lst + p_foot('Cuentas');
  return ['Estado: cargando, etapa 0', body];
}

export function st_vacio() {
  const band_ = seg_band(p_stats(p_stat('Vencidas', '0', 'La semana pasada: 2.', undefined, undefined, 'g', true) + p_stat('Sin próxima fecha', '0', 'Cuentan para la regla del lunes.') + p_stat('Seguimientos a tiempo en diciembre', '94%', 'Noviembre: 79%.', 94)));
  const chips = p_chips([['Vencidas', 0, MUTED], ['Al día', 26, GRN], ['Sin fecha', 0, MUTED], ['Principales', 15, MUTED], ['Todas', 26, MUTED]], 'Vencidas');
  const vacio = `<div style="margin: 16px 16px 0; padding: 22px 18px; border-radius: 12px; border: 1px solid ${GRNL}; background: ${GRNT}`
    + `; display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center;"><span style="width: 40px; height: 40px; border-radius: 50%; background: `
    + `${GRN}; color: #fff; display: grid; place-items: center;">${ic('check', 22, '#fff', 2.2)}`
    + `</span><p style="font-weight: 700; font-size: 16px;">Ninguna cuenta vencida</p><p style="font-size: 14.5px; color: ${MUTED}`
    + `;">Hoy te tocan 4 cuentas. Están en Al día.</p>${p_link('Ver las de hoy')}</div>`;
  const body = p_top(0) + band_ + chips + vacio + p_foot('Cuentas');
  return ['Estado: nada aquí, etapa 0', body];
}

export function st_error() {
  const band_ = p_band([p_tabs(CT, 'Seguimiento'), p_stats(p_stat('Vencidas', 'Sin dato', '', undefined, undefined, undefined, true) + p_stat('Sin próxima fecha', 'Sin dato') + p_stat('Seguimientos a tiempo en diciembre', 'Sin dato'))]);
  const err = `<div role="alert" style="margin: 16px 16px 0; padding: 18px; border-radius: 12px; border: 1px solid ${REDL}; background: ${REDT}`
    + `; display: flex; flex-direction: column; gap: 10px;"><p style="font-weight: 700; font-size: 16px;">No se pudieron cargar tus cuentas</p><p style="font-size: 14.5px;">Spark no respondió. Lo que ya registraste está guardado. Vuelve a intentar en un momento.</p><div style="display: flex;">`
    + `${btn('Reintentar', null, 'pri', true, 48)}</div><p style="font-size: 13px; color: ${MUTED}`
    + `;">Si sigue igual, avísale a Eric. Hora del intento: 11:42.</p></div>`;
  const body = p_top() + band_ + err + p_foot('Cuentas');
  return ['Estado: no se pudo cargar, etapa 0', body];
}

export function st_sinsenal() {
  const [title, html] = fp.inicio();
  const aviso = `<div role="status" style="background: ${AMBT}; border-bottom: 1px solid ${AMBL}`
    + `; padding: 10px 16px; display: flex; gap: 10px; align-items: flex-start;">${ic('nowifi', 20, AMB)}`
    + `<p style="font-size: 14px;"><b>Sin conexión.</b> Ves lo que cargó a las 11:32. Lo que registres se manda solo cuando vuelva la señal. <b>1 contacto por mandar.</b></p></div>`;
  const i = html.indexOf('</header>') + '</header>'.length;
  return ['Estado: sin señal, etapa 0', html.slice(0, i) + aviso + html.slice(i)];
}

export function st_largo() {
  const band_ = seg_band(p_stats(SEG_STATS));
  const chips = p_chips(SEG_CHIPS, 'Vencidas');
  function r(n, nxt, m, due, line = true) {
    return p_row(`<span style="display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${n}</span>`, `<span style="display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;">${nxt}</span>`, chip(due, 'r'), line, meta(m));
  }
  const lst = rows([r('Restaurante y Cantina La Tradicional de San Miguel de Allende, Sucursal Centro Histórico', 'Llevar muestras del Tempranillo Gran Reserva y del Tinto Joven Syrah para la carta de invierno, y confirmar con la gerente de alimentos y bebidas la fecha de la cata con todo el equipo de piso antes del viernes.', 'Último contacto hace 16 días · próximo pedido ~$14,800', '9 días'), r('Hotel Boutique Hacienda de los Fundadores y Spa', 'Confirmar el Rosado para Navidad.', 'Último contacto hace 12 días · próximo pedido ~$108,200', '4 días'), r('Bar Ámbar', 'Ok.', 'Último contacto hace 8 días · aún no compra', '1 día', false)]);
  const body = p_top() + band_ + chips + p_hint('La más atrasada primero. Toca una cuenta para abrir su ficha.') + lst + p_foot('Cuentas');
  return ['Estado: nombres y textos muy largos, etapa 0', body];
}

export const SEG_D = [['Cuentas del equipo', '75', 'José Luis 26 · Carlos 31 · Daniel 18.', null], ['Vencidas', '7', 'La semana pasada: 4. La más atrasada: 9 días.', 'r'], ['Sin próxima fecha', '5', 'Cuentan para la regla del lunes.', 'a'], ['Seguimientos a tiempo', '86%', 'En diciembre. Noviembre: 79%.', null]];

export const SEG_H = ['Cuenta', 'Vendedor', 'Último contacto', 'Siguiente paso', 'Próximo pedido', 'Próximo contacto'];

export function card_vacia(t, s) {
  return `<aside style="border: 1px dashed ${FIELD}`
    + `; border-radius: 14px; padding: 36px 24px; display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; min-height: 260px; justify-content: center;"><p style="font-weight: 700; font-size: 16px;">`
    + `${t}</p><p style="font-size: 14.5px; color: ${MUTED}; max-width: 280px;">${s}</p></aside>`;
}

export function d_st_cargando() {
  const stats = py.range(4).map((_) => `<div role="status" aria-label="Cargando" style="display: flex; flex-direction: column; gap: 8px;">${sk('60%', 13, true)}${sk('42%', 30, true)}`
    + `${sk('86%', 12, true)}</div>`);
  const b = band('Cuentas', fd.CT, 'Seguimiento', stats);
  const f = '<div aria-hidden="true" style="display: flex; gap: 6px; margin-bottom: 16px;">' + ['90px', '104px', '84px', '90px', '120px', '96px', '110px'].map((w) => sk(w, 44, undefined, 10)).join('') + '</div>';
  const al = py.mul(['left'], 6);
  const W = [['62%', '70%', '58%', '80%', '50%', '70px'], ['48%', '60%', '66%', '70%', '44%', '70px'], ['56%', '66%', '52%', '86%', '58%', '70px'], ['44%', '58%', '60%', '64%', '40%', '70px'], ['58%', '64%', '56%', '76%', '52%', '70px']];
  const rows_ = W.map(([a, b_, c, d, e, g]) => tr([sk(a, 15) + sk('40%', 11, undefined, undefined, 7), sk(b_, 14), sk(c, 14), sk(d, 14), sk(e, 14), sk(g, 24, undefined, 12)], al));
  const left = f + table(SEG_H, rows_, al);
  const right = `<aside aria-hidden="true" style="border: 1px solid ${RULE}; border-radius: 14px; background: ${CARD}`
    + `; padding: 20px; display: flex; flex-direction: column; gap: 14px;">${sk('40%', 12)}${sk('70%', 26)}${sk('56%', 13)}`
    + `<div style="display: flex; gap: 8px;">${sk('50%', 44, undefined, 10)}${sk('50%', 44, undefined, 10)}</div>${sk('100%', 44, undefined, 10)}`
    + `${sk('100%', 84, undefined, 12)}${sk('100%', 64, undefined, 12)}</aside>`;
  return pg('Estado en computadora: cargando, etapa 0', 'Cuentas', b, split(left, right));
}

export function d_st_vacio() {
  const b = band('Cuentas', fd.CT, 'Seguimiento', SEG_D.map(([l, v, s, t]) => d_stat(l, (l === 'Vencidas') ? '0' : v, (l === 'Vencidas') ? 'La semana pasada: 4.' : s, undefined, undefined, undefined, undefined, (l === 'Vencidas') ? 'g' : t)));
  const f = filt([people(), status_tabs([['Vencidas', 0, 'n'], ['Al día', 70, 'g'], ['Sin fecha', 5, 'a'], ['Principales', 15, 'n'], ['Todas', 75, 'n']], 'Vencidas')]);
  const vacio = `<div style="margin-top: 8px; padding: 28px 24px; border-radius: 14px; border: 1px solid ${GRNL}; background: ${GRNT}`
    + `; display: flex; align-items: center; gap: 16px;"><span style="width: 44px; height: 44px; border-radius: 50%; background: ${GRN}`
    + `; color: #fff; display: grid; place-items: center; flex: none;">${ic('check', 24, '#fff', 2.2)}`
    + `</span><div style="flex: 1;"><p style="font-weight: 700; font-size: 17px;">Ninguna cuenta vencida</p><p style="font-size: 14.5px; color: ${MUTED}`
    + `;">El equipo está al día. Hoy tocan 11 cuentas; están en Al día.</p></div>${lnk('Ver las de hoy')}</div>`;
  return pg('Estado en computadora: nada aquí y ninguna fila elegida, etapa 0', 'Cuentas', b, split(f + vacio, card_vacia('Ninguna cuenta elegida', 'Elige una cuenta de la lista para ver su ficha aquí.')));
}

export function d_st_error() {
  const b = band('Cuentas', fd.CT, 'Seguimiento', SEG_D.map(([l, v, s, t]) => d_stat(l, 'Sin dato', 'No se pudo cargar.')));
  const err = `<div role="alert" style="padding: 22px 24px; border-radius: 14px; border: 1px solid ${REDL}; background: ${REDT}`
    + `; display: flex; align-items: center; gap: 18px; flex-wrap: wrap;"><div style="flex: 1 1 380px;"><p style="font-weight: 700; font-size: 17px;">No se pudieron cargar las cuentas</p><p style="font-size: 14.5px; margin-top: 4px;">Spark no respondió. Lo que ya se registró está guardado. Vuelve a intentar en un momento.</p><p style="font-size: 13px; color: `
    + `${MUTED}; margin-top: 6px;">Hora del intento: 11:42. Zoho y la hoja del CRM se leyeron bien a las 6:00.</p></div>`
    + `${btn('Reintentar', null, 'pri', false, 48)}</div>`;
  return pg('Estado en computadora: no se pudo cargar, etapa 0', 'Cuentas', b, split(err, card_vacia('Sin ficha que mostrar', 'Cuando carguen las cuentas, elige una para ver su ficha aquí.')));
}
