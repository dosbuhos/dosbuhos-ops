// Written by diseno/kit/convierte.py from diseno/kit/fy.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import * as mx from './mx.js';
import { band, card, lnk, nm, split, table, tr } from './desk.js';
import { acts, filt, hint, kvd, mut, num, nw, pg, sbtn } from './fd.js';
import { PAL, PHEAD, rank_table, zmoney } from './fd2.js';
import { AMBL, BR, CHEV, FIELD, GRNL, REDL, notas_bloque, p_band, p_chips, p_foot, p_hint, p_kv, p_link, p_row, p_sheet, p_stat, p_stats, p_tabs, p_title, p_top, sbar, sheet_head } from './fl.js';
import { meta } from './fp.js';
import { PRT, ZT, money, note_card, p_seg_dark, rows } from './fq.js';
import { card_vacia } from './fs.js';
import { ir } from './fv.js';
import { _s, _stats } from './fx.js';
import { ACC, ACCT, AMB, AMBT, BAND, BANDMUTED, BANDTXT, CARD, GRN, GRNT, GROUND, INK, MUTED, RED, REDT, RULE, SERIF, bar, btn, chip, h2, ic, icon_btn, serif_h1, status_tabs, tabs } from './lib.js';
import { lab, seg_btns } from './phone.js';
import { head_card } from './r3.js';

export const _GUARDADO = `<div role="status" style="padding: 10px 14px; border-radius: 12px; background: ${GRNT}; border: 1px solid ${GRNL}`
    + `; display: flex; gap: 10px; align-items: center;">${ic('check', 20, GRN)}<p style="font-size: 14.5px; font-weight: 600;">`;

export function _aviso(F) {
  return (F['guardado'] ? _GUARDADO + F['guardado'] + '</p></div>' : '') + (F['error'] ? `<div role="alert" style="padding: 10px 14px; border-radius: 12px; background: ${REDT}; border: 1px solid ${REDL}`
    + `;"><p style="font-size: 14.5px;"><b>No se guardó.</b> ${F['error']}</p></div>` : '');
}

export function _acciones(secs, pri) {
  if (secs.length && py.t(pri)) {
    return acts(secs.map(([t, i]) => [t, i]), [pri[0], pri[1]]);
  }
  if (py.t(pri)) {
    return `<div style="display: flex;">${btn(pri[0], pri[1], 'pri', true)}</div>`;
  }
  if (secs.length) {
    return '<div style="display: flex; gap: 8px;">' + secs.map(([t, i]) => btn(t, i, 'sec', true)).join('') + '</div>';
  }
  return '';
}

export function _l(llego, nombre, pide, por, valor, dueno, sel = false, k = '') {
  return { llego: llego, nombre: nombre, pide: pide, por: por, valor: valor, dueno: dueno, sel: sel, k: k };
}

export const LEADS_COMP = { titulo: 'Leads entrantes, final', buzon: 4, quien: 'Eric · Dirección', panel: '', pestanas: PRT, boton: 'Nuevo lead', banda: [_s('Sin dueño', '3', 'La semana pasada: 1. El más viejo: 4 días.', undefined, undefined, 'r'), _s('En proceso', '5', 'Con alguien del equipo, ya contactados.'), _s('Valor estimado abierto', '$83,400', 'De los 6 sin avance.'), _s('Primera respuesta', '1.8 días', 'Promedio de diciembre. Noviembre: 3.2.')], filtros: [['Sin avance', 6, 'r'], ['En proceso', 5, 'a'], ['Cerrados', 12, 'g'], ['Todos', 23, 'n']], filtro: 'Sin avance', pista: 'El más viejo primero. Los que tú o el equipo dan de alta entran en la misma lista.', vacio: '', filas: [_l('hace 4 días', 'Grupo Montaña', 'Lista de precios para 4 restaurantes en San Pedro, Monterrey.', 'Correo', '$38,000', ['Sin dueño', 'r'], true), _l('hace 2 días', 'Lucía Benítez', 'Vino para su boda en marzo, 120 invitados.', 'Chat', '$18,000', ['Sin dueño', 'r']), _l('ayer', 'Hotel Faro Azul', 'Distribución en Puerto Vallarta; preguntan por precio de mayoreo.', 'Correo', '$9,500', ['De Carlos', 'a']), _l('ayer', 'Pablo Reyes', 'Comprar 6 cajas para regalos de empresa.', 'Chat', '$4,200', ['Sin dueño', 'r']), _l('hoy', 'Restaurante Nogal', 'Lo trajo Eric: cenó ahí el sábado. El chef quiere probar el Chenin Blanc.', 'Eric', '$12,000', ['De José Luis', 'a']), _l('hoy', 'Andrea Solís', 'Reservar visita con cata para 6 personas el sábado.', 'Chat', '$1,700', ['De José Luis', 'a'])], ficha: { antes: 'Correo · llegó el sábado 12, 18:40', nombre: 'Grupo Montaña', sub: 'Rodrigo Treviño, director de compras · Monterrey', guardado: '', error: '', acciones: [['Correo', 'mail'], ['Llamar', 'tel']], principal: ['Asignar a Carlos', 'users'], pide: 'Lista de precios y condiciones para 4 restaurantes en San Pedro. Les interesan blancos para copeo y un tinto de guarda para la carta.', hacer: 'Asignarlo a Carlos: entra en la iniciativa de Monterrey con Norvin. Mandar la lista de precios hoy y proponer la cata del 21 de enero.', celdas: [['Valor estimado', '$38,000', 'primer pedido', false], ['Sin respuesta', '4 días', 'la meta es 1 día', true]], enlaces: [['Ver la conversación', ''], ['Hacer tarea', ''], ['Pasarlo a cuenta', '']], descartar: 'No aplica' } };

export function lead_ficha_comp(F) {
  const celdas = F['celdas'].map(([k, v, s, rojo]) => `<div><p style="font-size: 12.5px; color: ${MUTED}; font-weight: 600;">${k}</p><p class="num" style="font-size: 19px; font-weight: 700;`
    + `${rojo ? ' color: ' + RED + ';' : ''}">${v}</p><p style="font-size: 12.5px; color: ${MUTED};">${s}</p></div>`).join('');
  const P = [`<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: ${MUTED}; font-weight: 650;">`
    + `${F['antes']}</p>\n<h2 style="font-family: ${SERIF}; font-weight: 500; font-size: 26px; line-height: 1.1;">${F['nombre']}`
    + `</h2>\n<p style="font-size: 14px; color: ${MUTED};">${F['sub']}</p></div>${icon_btn('x', 'Cerrar', undefined, INK)}</div>`];
  const av = _aviso(F);
  if (av) {
    P.push(av);
  }
  const ac = _acciones(F['acciones'], F['principal']);
  if (ac) {
    P.push(ac);
  }
  P.push(`<div><p style="font-size: 13px; font-weight: 700; color: ${MUTED};">Qué pide</p><p>${F['pide']}</p></div>`);
  if (F['hacer']) {
    P.push(`<div style="padding: 12px 14px; border-radius: 12px; background: ${ACCT};"><p style="font-size: 13px; font-weight: 700; color: ${ACC}`
    + `;">Qué hacer</p>\n<p style="margin-top: 4px;">${F['hacer']}</p></div>`);
  }
  if (F['celdas'].length) {
    P.push(`<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; border-top: 1px solid ${RULE}; padding-top: 12px;">\n` + F['celdas'].map(([k, v, s, rojo]) => `<div><p style="font-size: 12.5px; color: ${MUTED}; font-weight: 600;">${k}</p><p class="num" style="font-size: 19px; font-weight: 700;`
    + `${rojo ? ' color: ' + RED + ';' : ''}">${v}</p><p style="font-size: 12.5px; color: ${MUTED};">${s}</p></div>`).join('\n') + '</div>');
  }
  if (F['enlaces'].length || F['descartar']) {
    P.push('<div style="display: flex; gap: 4px 16px; flex-wrap: wrap;">' + F['enlaces'].map(([t, a]) => ir(lnk(t), a)).join('') + (F['descartar'] ? `<a href="#" style="color: ${MUTED}; font-weight: 650; min-height: 44px; display: inline-flex; align-items: center;">${F['descartar']}</a>` : '') + '</div>');
  }
  return card(P.join('\n'));
}

export function leads_comp(d = LEADS_COMP) {
  const b = band('Prospectos', d['pestanas'], 'Leads entrantes', _stats(d['banda']), d['boton'] ? btn(d['boton'], 'plus') : '');
  const f = `<div style="margin-bottom: 14px;">${status_tabs(d['filtros'].map(([l, n, k]) => [l, n, k]), d['filtro'])}</div>`;
  const al = ['left', 'left', 'left', 'right', 'left'];
  const filas = d['filas'].map((x) => tr([`<span style="color: ${MUTED}; white-space: nowrap;">${x['llego']}</span>`, nm(x['nombre'], x['pide']), x['por'], num(x['valor'], false), chip(x['dueno'][0], x['dueno'][1])], al, x['sel'], x['k']));
  const left = f + hint(d['pista']) + (filas.length ? table(['Llegó', 'Quién y qué pide', 'Por', 'Valor', 'Dueño'], filas, al) : `<p style="color: ${MUTED}; padding: 18px 0;">${d['vacio']}</p>`);
  const right = d['panel'] ? d['panel'] : py.t(d['ficha']) ? lead_ficha_comp(d['ficha']) : card_vacia('Ningún lead elegido', 'Elige un lead de la lista para ver qué pide y a quién le toca.');
  return pg(d['titulo'], 'Prospectos', b, split(left, right), d['buzon'], d['quien']);
}

export const _CH = { n: MUTED, a: AMB, g: GRN, r: RED };

export const LEADS_TEL = { titulo: 'Leads entrantes de Dirección en teléfono, etapa 0', buzon: 4, pestanas: PRT, pie: null, banda: [['Sin dueño', '3', 'La semana pasada: 1. El más viejo llegó hace 4 días.', 'r'], ['Valor estimado abierto', '$83,400', 'De los 6 sin avance.', null], ['Primera respuesta', '1.8 días', 'Promedio de diciembre. Noviembre: 3.2.', null]], filtros: [['Sin avance', 6, 'r'], ['En proceso', 5, 'a'], ['Cerrados', 12, 'g'], ['Todos', 23, 'n']], filtro: 'Sin avance', pista: 'El más viejo primero. Toca uno para asignarlo o contestarle.', vacio: '', filas: [['Grupo Montaña', 'Lista de precios para 4 restaurantes en San Pedro, Monterrey.', 'Correo · hace 4 días · $38,000', ['Sin dueño', 'r'], ''], ['Lucía Benítez', 'Vino para su boda en marzo, 120 invitados.', 'Chat · hace 2 días · $18,000', ['Sin dueño', 'r'], ''], ['Hotel Faro Azul', 'Distribución en Puerto Vallarta; preguntan por precio de mayoreo.', 'Correo · ayer · $9,500', ['De Carlos', 'a'], ''], ['Pablo Reyes', 'Comprar 6 cajas para regalos de empresa.', 'Chat · ayer · $4,200', ['Sin dueño', 'r'], ''], ['Restaurante Nogal', 'Lo trajiste tú: el chef quiere probar el Chenin Blanc.', 'Eric · hoy · $12,000', ['De José Luis', 'a'], ''], ['Andrea Solís', 'Visita con cata para 6 personas el sábado.', 'Chat · hoy · $1,700', ['De José Luis', 'a'], '']] };

export function leads_tel(d = LEADS_TEL) {
  const band_ = p_band([p_title('Prospectos'), p_tabs(d['pestanas'], 'Leads entrantes'), p_stats(d['banda'].map(([l, v, t, k], i) => p_stat(l, v, t, undefined, undefined, k, i === 0)).join(''))]);
  const chips = p_chips(d['filtros'].map(([l, n, k]) => [l, n, _CH[k]]), d['filtro']);
  const L = d['filas'];
  const lst = L.length ? rows([...L.map(([n, q, m, own, a], i) => ir(p_row(n, q, chip(own[0], own[1]), i < L.length - 1, meta(m)), a))]) : `<p style="color: ${MUTED}; padding: 18px 16px 0;">${d['vacio']}</p>`;
  const body = p_top(d['buzon']) + band_ + chips + p_hint(d['pista']) + lst + p_foot(d['pie']);
  return [d['titulo'], body];
}

export const LEAD_FICHA_TEL = { titulo: 'Ficha de un lead, etapa 0', antes: 'Correo · llegó el sábado 12, 18:40', nombre: 'Grupo Montaña', sub: 'Rodrigo Treviño, director de compras · Monterrey', guardado: '', error: '', etiquetas: [['Sin dueño', 'r'], ['4 días sin respuesta', 'r']], acciones: [['Correo', 'mail'], ['Llamar', 'tel']], principal: ['Asignar a Carlos', 'users'], pide: 'Lista de precios y condiciones para 4 restaurantes en San Pedro. Les interesan blancos para copeo y un tinto de guarda para la carta.', hacer: 'Asignarlo a Carlos: entra en la iniciativa de Monterrey con Norvin. Mandar la lista de precios hoy y proponer la cata del 21 de enero.', celdas: [['Valor estimado', '$38,000', 'primer pedido', false], ['Sin respuesta', '4 días', 'la meta es 1 día', true]], enlaces: [['Asignar a otra persona', ''], ['Ver la conversación', ''], ['Hacer tarea', ''], ['Pasarlo a cuenta', '']], descartar: 'No aplica para ventas' };

export function lead_ficha_tel(d = LEAD_FICHA_TEL) {
  const S = d['acciones'];
  const pri = d['principal'];
  const two = (S.length ? `<div style="display: grid; grid-template-columns: ${py.mul(['1fr'], S.length).join(' ')}; gap: 8px;">`
    + `${S.map(([t, i]) => btn(t, i, 'sec', true)).join('')}</div>` : '') + (py.t(pri) ? `<div style="display: flex;${S.length ? ' margin-top: 8px;' : ''}">${btn(pri[0], pri[1], 'pri', true, 48)}</div>` : '');
  const links = d['enlaces'].map(([t, a]) => ir(`<a href="#" style="display: flex; align-items: center; justify-content: space-between; min-height: 48px; border-bottom: 1px solid ${RULE}; color: `
    + `${INK}; font-weight: 650; text-decoration: none;">${t}${ic('right', 18, CHEV)}</a>`, a)).join('');
  const av = _aviso(d);
  const inner = sheet_head(d['antes'], d['nombre'], d['sub']) + (d['etiquetas'].length ? `<div style="padding: 10px 16px 0; display: flex; gap: 6px; flex-wrap: wrap;">${d['etiquetas'].map(([t, k]) => chip(t, k)).join('')}</div>` : '') + (av ? `<div style="padding: 12px 16px 0;">${av}</div>` : '') + (two ? `<div style="padding: 14px 16px 0;">${two}</div>` : '') + (`<div style="padding: 16px 16px 0;"><p style="font-size: 13px; font-weight: 700; color: ${MUTED};">Qué pide</p><p style="margin-top: 2px;">${d['pide']}`
    + `</p></div>`) + (d['hacer'] ? `<div style="margin: 14px 16px 0; padding: 12px 14px; border-radius: 12px; background: ${ACCT};"><p style="font-size: 13px; font-weight: 700; color: `
    + `${ACC};">Qué hacer</p><p style="margin-top: 4px;">${d['hacer']}</p></div>` : '') + (d['celdas'].length ? `<div style="padding: 10px 16px 0;">${d['celdas'].map(([k, v, s, rojo]) => rojo ? p_kv(k, v, s, undefined, RED) : p_kv(k, v, s)).join('')}</div>` : '') + (links ? `<div style="padding: 0 16px;">${links}</div>` : '') + (d['descartar'] ? `<div style="margin-top: auto; padding: 8px 16px 18px;"><a href="#" style="display: inline-flex; align-items: center; min-height: 44px; color: ${MUTED}`
    + `; font-weight: 650;">${d['descartar']}</a></div>` : '');
  return [d['titulo'], p_sheet(d['nombre'], inner)];
}

export function _p(nombre, sub, zona, estado, k, ult, frio, paso, quien, valor, sel = false, clave = '') {
  return { nombre: nombre, sub: sub, zona: zona, estado: estado, k: k, ult: ult, frio: frio, paso: paso, quien: quien, valor: valor, sel: sel, clave: clave };
}

export function _prow(x) {
  const u = x['frio'] ? chip(x['ult'], (x['frio'] === 'r') ? 'r' : 'a') : mut(nw(x['ult']));
  return tr([nm(x['nombre'], x['sub']), x['zona'], chip(x['estado'], x['k']), u, num(x['valor']), x['paso'], nw(x['quien'])], PAL, x['sel'], x['clave']);
}

export function _ficha_p(antes, nombre, sub, estado, contacto, linea, paso, historia, enlaces, valor) {
  return { antes: antes, nombre: nombre, sub: sub, estado: estado, estados: ['Por contactar', 'En proceso', 'Catalogado', 'Rechazado'], datos: [['Contacto', contacto], ['Línea', linea]], paso: paso, historia: historia, sinHistoria: '', enlaces: enlaces, valor: valor, acciones: [['WhatsApp', 'wa'], ['Llamar', 'tel']], principal: ['Registrar contacto', 'plus'], guardado: '', error: '' };
}

export function prospecto_ficha_comp(F) {
  let P, Q, i, x;
  P = [head_card(F['antes'], F['nombre'], F['sub'])];
  const av = _aviso(F);
  if (av) {
    P.push(av);
  }
  const ac = _acciones(F['acciones'], F['principal']);
  if (ac) {
    P.push(ac);
  }
  const S = F['paso'];
  if (S.length) {
    P.push(`<div style="padding: 12px 14px; border-radius: 12px; background: ${AMBT}; border: 1px solid ${AMBL}`
    + `;"><div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><span style="font-size: 13px; font-weight: 700; color: `
    + `${AMB};">Siguiente paso</span>${S[1] ? chip(S[1], S[2]) : ''}</div>\n<p style="margin-top: 6px; font-weight: 600;">${S[0]}</p></div>`);
  }
  const V = F['valor'];
  if (V.length) {
    P.push(`<div style="border: 1px solid ${RULE}`
    + `; border-radius: 12px; padding: 10px 14px; display: flex; justify-content: space-between; align-items: center; gap: 10px;">\n<div><p style="font-size: 12.5px; color: `
    + `${MUTED}; font-weight: 600;">Valor estimado</p><p class="num" style="font-size: 19px; font-weight: 700;">${V[0]}`
    + ` <span style="font-size: 13.5px; font-weight: 400; color: ${MUTED};">al año</span></p>\n<p style="font-size: 13px; color: ${MUTED};">${V[1]}</p></div>`
    + `${V[2] ? sbtn(V[2]) : ''}</div>`);
  }
  if (F['datos'].length) {
    P.push('<div>' + F['datos'].map(([k, v]) => kvd(k, v, 86)).join('') + '</div>');
  }
  if (F['estados'].length) {
    P.push(`<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Estado</p><div style="display: flex; gap: 6px; flex-wrap: wrap;">`
    + `${F['estados'].map((s_) => sbtn(s_, s_ === F['estado'])).join('')}</div></div>`);
  }
  const H = F['historia'];
  const hist = (H.length || F['sinHistoria']) ? `<div><p style="font-size: 13px; color: ${MUTED}; font-weight: 650;">Qué pasó</p>` + (H.length ? H.map(([b_, t], i) => `<p style="font-size: 14.5px; margin-top: ${(i === 0) ? 4 : 6}px;"><b>${b_}</b> ${t}</p>`).join('') : `<p style="font-size: 14.5px; margin-top: 4px; color: ${py.str(MUTED)};">${py.str(F['sinHistoria'])}</p>`) + '</div>' : '';
  const enl = F['enlaces'].length ? '<div style="display: flex; gap: 4px 16px; flex-wrap: wrap;">' + F['enlaces'].map(([t, a]) => ir(lnk(t), a)).join('') + '</div>' : '';
  if (hist || enl) {
    P.push(hist + enl);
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

export const PROSPECTOS_COMP = { titulo: 'Zonas y prospectos, la lista de prospectos, final', buzon: 4, quien: 'Eric · Dirección', panel: '', vistas: ['Zonas', 'Prospectos · 83', 'Estados Unidos'], vista: 'Prospectos · 83', banda: [_s('En proceso', '$2,140,000', 'Valor al año de los 20 prospectos en proceso, si todos compraran.'), _s('Lo probable', '$749,000', 'De los que ya se decidieron, 35% compró: 9 de 26.', undefined, undefined, 'g'), _s('Ya compran', '9', '$316,200 vendidos en 2026 a prospectos de este año.'), _s('Prospectos trabajados', '46 <span style="font-size: 17px; color: #c9c4b7;">de 83</span>', 'Por contactar: 37.', 55)], mapa: { centro: 'a', noroeste: 'r', occidente: 'r', bajio: 'g', caribe: 'a', noreste: 'a', golfo: 'r', pacsur: 'r', cabos: 'g' }, zona: null, filtros: [['Por contactar', 37, 'n'], ['En proceso', 20, 'a'], ['Ya compran', 9, 'g'], ['Rechazados', 17, 'n']], filtro: 'En proceso', elige: [['Tipo', 'Todos', []], ['Zona', 'Todas', []]], pista: 'El contacto más reciente primero. El valor lo estima Spark por tipo de cuenta y quien lo lleva puede ajustarlo.', resto: 'Ver los 20', vacio: '', titulos: [...['Prospecto'], ...PHEAD], filas: [_p('Restaurante Ébano', 'Restaurante · San Pedro, Monterrey', 'Noreste', 'En proceso', 'a', 'Ayer', '', 'Mandar carta sugerida y precios.', 'Carlos', '$60,000', true), _p('Bodega Querétaro Gourmet', 'Distribuidor con tienda · Querétaro', 'Bajío', 'En proceso', 'a', 'Hace 4 días', '', 'Llevar muestras para su equipo.', 'José Luis', '$180,000'), _p('Hotel Casa Alameda', 'Hotel boutique · Querétaro', 'Bajío', 'En proceso', 'a', 'Hace 6 días', '', 'Cata con el gerente de alimentos.', 'José Luis', '$90,000'), _p('Selecta Occidente', 'Cadena de vinaterías · Guadalajara', 'Occidente', 'En proceso', 'a', 'Hace 12 días', '', 'Cita en Guadalajara en enero.', 'José Luis', '$240,000'), _p('Abastos del Caribe', 'Distribuidor de hoteles · Cancún', 'Caribe y Península', 'En proceso', 'a', 'Hace 21 días', '', 'Volver a llamar.', 'Carlos', '$200,000'), _p('La Vinatería de Coyoacán', 'Tienda · CDMX', 'CDMX y Centro', 'En proceso', 'a', '44 días', 'a', 'Dejar muestras de Rosado.', 'Daniel', '$35,000'), _p('Cava del Golfo', 'Distribuidor · Veracruz', 'Golfo', 'En proceso', 'a', '111 días', 'r', 'Mandar la lista de precios.', 'Carlos', '$150,000'), _p('Costa Vinos', 'Distribuidor · Puerto Vallarta', 'Occidente', 'En proceso', 'a', '144 días', 'r', 'Reintentar por WhatsApp.', 'Carlos', '$160,000')], ficha: _ficha_p('Carlos · Noreste · restaurante', 'Restaurante Ébano', 'San Pedro Garza García, Monterrey', 'En proceso', 'Sergio Leal, sommelier<br>81 5555 0109<br>sergio@ebano.example', 'Clásicos por copa; Tempranillo Gran Reserva en carta', ['Mandar carta sugerida y lista de precios.', 'Para el vie 18', 'n'], [['Ayer, visita (Carlos):', 'probaron Chenin Blanc y Tempranillo. Quieren el blanco por copa.'], ['3 dic, llamada (Carlos):', 'primer contacto, por recomendación de Norvin.']], [['Pasarlo a cuenta', ''], ['Hacerle tarea a Carlos', ''], ['Ver la zona', '']], ['$60,000', 'Lo estimó Spark: restaurante en plaza nueva.', 'Ajustar']) };

export function mini_mx(w, zonas, sel = null, dark = true) {
  let base, col, edge, hi, out;
  const k = w / ((-86.5 - mx.LON0) * mx.KX);
  const h = py.round((mx.LAT1 - 14.3) * k);
  if (dark) {
    col = { g: '#9fd0a8', a: '#e8c37a', r: '#55544f' };
    edge = BAND;
    hi = BANDTXT;
    base = '#55544f';
  } else {
    col = { g: '#a9cfa5', a: '#ecd69a', r: '#e6e0d2' };
    edge = CARD;
    hi = INK;
    base = '#e6e0d2';
  }
  const fills = Object.fromEntries(Object.entries(zonas).map(([z, v]) => [z, col[v]]));
  out = mx.paths(k, fills, edge, 0.6, undefined, base);
  if (dark) {
    out += mx.paths(k, Object.fromEntries(Object.keys(zonas).map((z) => [z, 'none'])), '#aaa59a', 0.5, new Set(Object.entries(zonas).filter(([z, v]) => v === 'r').map(([z, v]) => z)), 'none');
  }
  if (sel) {
    if (!dark) {
      out = mx.paths(k, { [sel]: col[zonas[sel]] }, edge, 0.6, undefined, base);
    }
    out += mx.paths(k, { [sel]: 'none' }, hi, 1.6, new Set([sel]), 'none');
  }
  return `<svg viewBox="-4 -4 ${w + 8} ${h + 8}" width="${w}" height="${h}`
    + `" style="display: block; max-width: 100%; height: auto;" role="img" aria-label="México por zona: dónde hay presencia">${out}</svg>`;
}

export function _zband(d, mapa = null) {
  const toggle = '<div role="group" aria-label="Vista" style="display: inline-flex; padding: 3px; border-radius: 10px; border: 1px solid #6b6862;">' + d['vistas'].map((t) => `<button type="button" ${(t === d['vista']) ? 'aria-pressed="true" ' : ''}`
    + `style="min-height: 38px; padding: 0 14px; border: 0; border-radius: 7px; background: ${(t === d['vista']) ? BANDTXT : 'transparent'}; color: `
    + `${(t === d['vista']) ? INK : BANDTXT}; font-weight: 650;">${t}</button>`).join('') + '</div>';
  const key = [['Fuerte', '#9fd0a8', '#9fd0a8'], ['Débil', '#e8c37a', '#e8c37a'], ['Sin presencia', 'transparent', '#aaa59a']].map(([t, c, bd]) => `<span style="display: inline-flex; align-items: center; gap: 5px;"><span style="width: 10px; height: 10px; border-radius: 2px; background: ${c}`
    + `; border: 1px solid ${bd};"></span>${t}</span>`).join('');
  mapa = mapa || `<a href="#" aria-label="Ver el mapa" style="display: flex; flex-direction: column; align-items: flex-end; gap: 6px; text-decoration: none; color: `
    + `${BANDMUTED};">${mini_mx(232, d['mapa'], d['zona'])}<span style="display: flex; gap: 12px; font-size: 12.5px;">${key}</span></a>`;
  const st = _stats(d['banda']).map((x) => `<div style="flex: 1 1 190px; min-width: 0;">${x}</div>`).join('');
  return `<section style="background: ${BAND}; color: ${BANDTXT}`
    + `;"><div style="max-width: 1366px; margin: 0 auto; padding: 18px 32px 22px; display: flex; flex-direction: column; gap: 16px;"><div style="display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 12px;"><div>`
    + `${serif_h1('Prospectos', 40)}</div>${toggle}</div>${tabs(PRT, 'Zonas y prospectos', true)}`
    + `<div style="display: flex; flex-wrap: wrap; gap: 20px 36px; border-top: 1px solid ${BR}; padding-top: 16px; align-items: flex-start;">${st}`
    + `<div style="flex: 0 0 auto;">${mapa}</div></div></div></section>`;
}

export function _elige(label, value, ops) {
  if (ops.length) {
    return `<label style="min-height: 44px; padding: 0 4px 0 12px; border-radius: 10px; border: 1px solid ${FIELD}; color: ${INK}`
    + `; font-size: 14.5px; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;"><span style="color: ${MUTED};">${label}`
    + `</span><select aria-label="${label}" style="min-height: 42px; border: 0; background: transparent; color: ${INK}`
    + `; font: inherit; font-weight: 650; padding-right: 4px; field-sizing: content;">` + ops.map((o) => `<option${(o === value) ? ' selected' : ''}>${o}</option>`).join('') + '</select></label>';
  }
  return `<button type="button" aria-haspopup="listbox" style="min-height: 44px; padding: 0 10px 0 12px; border-radius: 10px; border: 1px solid ${FIELD}`
    + `; background: transparent; color: ${INK}`
    + `; font-size: 14.5px; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;"><span style="color: ${MUTED};">${label}`
    + `</span><b style="font-weight: 650;">${value}</b>${ic('down', 16, MUTED)}</button>`;
}

export function prospectos_comp(d = PROSPECTOS_COMP) {
  const f = `<div style="display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: center; justify-content: space-between; margin-bottom: 12px;">` + status_tabs(d['filtros'].map(([l, n, k]) => [l, n, k]), d['filtro']) + `<div style="display: flex; gap: 8px;">${d['elige'].map(([l, v, o]) => _elige(l, v, o)).join('')}</div></div>`;
  const filas = d['filas'].map((x) => _prow(x));
  const left = f + hint(d['pista']) + (filas.length ? table(d['titulos'], filas, PAL) : `<p style="color: ${MUTED}; padding: 18px 0;">${d['vacio']}</p>`) + (d['resto'] ? lnk(d['resto']) : '');
  const right = d['panel'] ? d['panel'] : py.t(d['ficha']) ? prospecto_ficha_comp(d['ficha']) : card_vacia('Ningún prospecto elegido', 'Elige un prospecto de la lista para ver en qué va y qué sigue.');
  return pg(d['titulo'], 'Prospectos', _zband(d), split(left, right), d['buzon'], d['quien']);
}

export const DISTRIB_COMP = { titulo: 'Distribuidores, final', buzon: 4, quien: 'Eric · Dirección', panel: '', pestanas: PRT, boton: 'Nuevo distribuidor', banda: [_s('En proceso', '16', '13 fríos: sin contacto en más de 30 días. Los 16 valen $1,910,000 al año.', undefined, undefined, 'a'), _s('Catalogados', '1 <span style="font-size: 17px; color: #c9c4b7;">de 3</span>', 'Distribuidora Peninsular. Meta: 3 con pedido al 31 de enero.', 33), _s('Por contactar', '9', 'Identificados, sin primer contacto.'), _s('Rechazados', '17', '3 por decisión nuestra.')], filtros: [['Por contactar', 9, 'n'], ['En proceso', 16, 'a'], ['Catalogados', 1, 'g'], ['Rechazados', 17, 'n']], filtro: 'En proceso', frios: [13, false], pista: 'El que lleva más tiempo sin contacto primero. <a href="#">De dónde sale esta lista</a>', resto: 'Ver los 16', vacio: '', titulos: [...['Distribuidor'], ...PHEAD], filas: [_p('Vinos del Pacífico', 'Distribuidor · Mazatlán', 'Noroeste', 'En proceso', 'a', '272 días', 'r', 'Buscar cita presencial.', 'Carlos', '$220,000', true), _p('Autoservicio Sierra', 'Cadena de autoservicio · Chihuahua', 'Noroeste', 'En proceso', 'a', '244 días', 'r', 'Investigar más sobre el cliente.', 'Carlos', '$300,000'), _p('Selecta Puebla', 'Distribuidor con tienda · Puebla', 'CDMX y Centro', 'En proceso', 'a', '232 días', 'r', 'Buscar cita presencial.', 'Carlos', '$140,000'), _p('Costa Vinos', 'Distribuidor · Puerto Vallarta', 'Occidente', 'En proceso', 'a', '144 días', 'r', 'Reintentar por WhatsApp.', 'Carlos', '$160,000'), _p('Cava del Golfo', 'Distribuidor · Veracruz', 'Golfo', 'En proceso', 'a', '111 días', 'r', 'Mandar la lista de precios.', 'Carlos', '$150,000'), _p('Abastos del Caribe', 'Distribuidor de hoteles · Cancún', 'Caribe y Península', 'En proceso', 'a', 'Hace 21 días', '', 'Volver a llamar.', 'Carlos', '$200,000'), _p('Selecta Occidente', 'Cadena de vinaterías · Guadalajara', 'Occidente', 'En proceso', 'a', 'Hace 12 días', '', 'Cita en Guadalajara en enero.', 'José Luis', '$240,000'), _p('Bodega Querétaro Gourmet', 'Distribuidor con tienda · Querétaro', 'Bajío', 'En proceso', 'a', 'Hace 4 días', '', 'Llevar muestras para su equipo.', 'José Luis', '$180,000')], ficha: _ficha_p('Carlos · Noroeste · distribuidor', 'Vinos del Pacífico', 'Mazatlán, Sinaloa. Sin compra en 2026.', 'En proceso', 'Guillermo Vera, compras<br>669 555 0110<br>guillermo@vinospacifico.example', 'Clásicos: Chenin Blanc, Rosado y Tinto Joven', ['Buscar cita presencial.', 'Frío · 272 días', 'r'], [['19 mar, correo (Carlos):', 'en depuración de catálogo; esperan el visto bueno de compras para catalogar.'], ['2 mar, visita (Carlos):', 'presentó la propuesta y dejó muestras de los Clásicos.']], [['Hacerle tarea a Carlos', ''], ['Ver la zona Noroeste', '']], ['$220,000', 'Lo estimó Spark: distribuidor regional.', 'Ajustar']) };

export function distrib_comp(d = DISTRIB_COMP) {
  const b = band('Prospectos', d['pestanas'], 'Distribuidores', _stats(d['banda']), d['boton'] ? btn(d['boton'], 'plus') : '');
  const FR = d['frios'];
  const solo = py.t(FR) ? `<button type="button" aria-pressed="${FR[1] ? 'true' : 'false'}" style="min-height: 44px; padding: 0 12px; border-radius: 10px; border: 1px solid `
    + `${AMBL}; background: ${AMBT}; color: ${AMB}; font-weight: 650; font-size: 14.5px; display: inline-flex; align-items: center; gap: 7px;`
    + `${FR[1] ? ' box-shadow: inset 0 0 0 1.5px ' + AMB + ';' : ''}">Solo fríos <span class="num" style="font-weight: 700;">${FR[0]}</span></button>` : '';
  const f = filt([status_tabs(d['filtros'].map(([l, n, k]) => [l, n, k]), d['filtro']), solo]);
  const filas = d['filas'].map((x) => _prow(x));
  const left = f + hint(d['pista']) + (filas.length ? table(d['titulos'], filas, PAL) : `<p style="color: ${MUTED}; padding: 18px 0;">${d['vacio']}</p>`) + (d['resto'] ? lnk(d['resto']) : '');
  const right = d['panel'] ? d['panel'] : py.t(d['ficha']) ? prospecto_ficha_comp(d['ficha']) : card_vacia('Ningún distribuidor elegido', 'Elige un distribuidor de la lista para ver en qué va y qué sigue.');
  return pg(d['titulo'], 'Prospectos', b, split(left, right), d['buzon'], d['quien']);
}

export const DISTRIB_TEL = { titulo: 'Distribuidores del vendedor, etapa 0', buzon: 1, pestanas: PRT, pie: null, banda: [['Los que llevas, en proceso', '2', 'Valen $420,000 al año si compran.', 'a'], ['Catalogados', '0', 'Meta del equipo: 3 con pedido al 31 de enero. Va 1.', null], ['Distribuidor en Querétaro', 'En proceso', 'Meta al 31 de marzo. Tu candidato: Bodega Querétaro Gourmet.', null]], filtros: [['Por contactar', 1, 'n'], ['En proceso', 2, 'a'], ['Catalogados', 0, 'g'], ['Rechazados', 1, 'n']], filtro: 'En proceso', pista: 'Solo los distribuidores que llevas tú. El que lleva más tiempo sin contacto primero.', vacio: '', resto: '', filas: [['Selecta Occidente', 'Cita en Guadalajara en enero.', 'Vinaterías · Guadalajara · hace 12 días', '$240,000', ''], ['Bodega Querétaro Gourmet', 'Llevar muestras para su equipo.', 'Distribuidor · Querétaro · hace 4 días', '$180,000', '']] };

export function _lista_p(L, vacio) {
  return L.length ? rows([...L.map(([n, paso, m, v, a], i) => ir(p_row(n, paso, money(v), i < L.length - 1, meta(m)), a))]) : `<p style="color: ${MUTED}; padding: 18px 16px 0;">${vacio}</p>`;
}

export function distrib_tel(d = DISTRIB_TEL) {
  const band_ = p_band([p_title('Prospectos'), p_tabs(d['pestanas'], 'Distribuidores'), p_stats(d['banda'].map(([l, v, t, k], i) => p_stat(l, v, t, undefined, undefined, k, i === 0)).join(''))]);
  const chips = p_chips(d['filtros'].map(([l, n, k]) => [l, n, _CH[k]]), d['filtro']);
  const body = p_top(d['buzon']) + band_ + chips + p_hint(d['pista']) + _lista_p(d['filas'], d['vacio']) + (d['resto'] ? `<div style="padding: 0 16px;">${p_link(d['resto'])}</div>` : '') + p_foot(d['pie']);
  return [d['titulo'], body];
}

export const PROSPECTO_FICHA_TEL = { titulo: 'Ficha de un prospecto, etapa 0', antes: 'Distribuidor con tienda · Bajío', nombre: 'Bodega Querétaro Gourmet', sub: 'Querétaro, Qro. · Laura Mendiola, compras', guardado: '', error: '', etiquetas: [['En proceso', 'a'], ['Distribuidor', 'n']], acciones: [['WhatsApp', 'wa'], ['Llamar', 'tel']], principal: ['Registrar contacto', 'plus'], paso: ['Llevar muestras para su equipo.', 'Para el vie 18', 'n'], valor: ['$180,000', 'Lo ajustaste tú el 12 de diciembre. Spark estimaba $150,000.', 'Ajustar'], datos: [['Teléfono', '442 555 0121'], ['Correo', 'laura@bqgourmet.example'], ['Línea', 'Clásicos y Tempranillo Gran Reserva']], estado: 'En proceso', estados: ['Por contactar', 'En proceso', 'Catalogado', 'Rechazado'], historia: [['12 dic, visita (José Luis):', 'les gustó el Chenin Blanc. Piden muestras para que su equipo de piso las pruebe.'], ['28 nov, llamada (José Luis):', 'primer contacto. Venden a 30 restaurantes de Querétaro.']], sinHistoria: '', enlaces: [['Pasarlo a cuenta', ''], ['Ver la zona', '']] };

export function prospecto_ficha_tel(d = PROSPECTO_FICHA_TEL) {
  const S = d['acciones'];
  const pri = d['principal'];
  const two = (S.length ? `<div style="display: grid; grid-template-columns: ${py.mul(['1fr'], S.length).join(' ')}; gap: 8px;">`
    + `${S.map(([t, i]) => btn(t, i, 'sec', true)).join('')}</div>` : '') + (py.t(pri) ? `<div style="display: flex;${S.length ? ' margin-top: 8px;' : ''}">${btn(pri[0], pri[1], 'pri', true, 48)}</div>` : '');
  const P = d['paso'];
  const V = d['valor'];
  const DT = d['datos'];
  const H = d['historia'];
  const av = _aviso(d);
  const inner = sheet_head(d['antes'], d['nombre'], d['sub']) + (d['etiquetas'].length ? `<div style="padding: 10px 16px 0; display: flex; gap: 6px; flex-wrap: wrap;">${d['etiquetas'].map(([t, k]) => chip(t, k)).join('')}</div>` : '') + (av ? `<div style="padding: 12px 16px 0;">${av}</div>` : '') + (two ? `<div style="padding: 14px 16px 0;">${two}</div>` : '') + (py.t(P) ? `<div style="margin: 14px 16px 0; padding: 12px 14px; border-radius: 12px; background: ${AMBT}; border: 1px solid ${AMBL}`
    + `;"><div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><span style="font-size: 13px; font-weight: 700; color: `
    + `${AMB};">Siguiente paso</span>${P[1] ? chip(P[1], P[2]) : ''}</div><p style="margin-top: 6px; font-weight: 600;">${P[0]}</p></div>` : '') + (py.t(V) ? `<div style="margin: 12px 16px 0; border: 1px solid ${RULE}`
    + `; border-radius: 12px; padding: 10px 14px; display: flex; justify-content: space-between; align-items: center; gap: 10px;"><div><p style="font-size: 13px; color: `
    + `${MUTED}; font-weight: 600;">Valor estimado</p><p class="num" style="font-size: 19px; font-weight: 700;">${V[0]}`
    + ` <span style="font-size: 13.5px; font-weight: 400; color: ${MUTED};">al año</span></p><p style="font-size: 13px; color: ${MUTED};">${V[1]}</p></div>`
    + `${V[2] ? btn(V[2], null, 'sec') : ''}</div>` : '') + (DT.length ? `<div style="padding: 8px 16px 0;">${DT.map(([k, v], i) => (i === DT.length - 1) ? p_kv(k, v, undefined, i < DT.length - 1) : p_kv(k, v)).join('')}`
    + `</div>` : '') + (d['estados'].length ? `<div style="padding: 12px 16px 0;">${lab('Estado')}${seg_btns(d['estados'], d['estado'])}</div>` : '') + (py.t((d['hilo'] ?? null)) ? notas_bloque(d['hilo']) : '') + ((H.length || d['sinHistoria']) ? `<div style="padding: 16px 16px 0;"><p style="font-size: 13px; color: ${MUTED}; font-weight: 650;">Qué pasó</p>` + (H.length ? H.map(([b_, t], i) => `<p style="font-size: 14.5px; margin-top: ${(i === 0) ? 4 : 6}px;"><b>${b_}</b> ${t}</p>`).join('') : `<p style="font-size: 14.5px; margin-top: 4px; color: ${MUTED};">${d['sinHistoria']}</p>`) + '</div>' : '') + (d['enlaces'].length ? `<div style="margin-top: auto; padding: 10px 16px 18px; display: flex; gap: 4px 18px; flex-wrap: wrap;">`
    + `${d['enlaces'].map(([t, a]) => ir(p_link(t), a)).join('')}</div>` : '');
  return [d['titulo'], p_sheet(d['nombre'], inner, 40)];
}

export const ZLBL = { g: 'Zona fuerte', a: 'Presencia débil', r: 'Sin presencia' };

export function _z(k, nombre, dist, estado, peso, vendido, potencial, activos, trabajados, ultimo, sel = false) {
  return { k: k, nombre: nombre, dist: dist, estado: estado, peso: peso, vendido: vendido, potencial: potencial, activos: activos, trabajados: trabajados, ultimo: ultimo, sel: sel };
}

export const _ZN = [_z('centro', 'CDMX y Centro', 'Ópalo Distribución · Selecta Puebla (sin compra en 2026)', 'a', '26.1%', 1059900, 3500000, '26', '9 de 19', '4 dic'), _z('noroeste', 'Noroeste', 'Vinos del Pacífico y Autoservicio Sierra, sin compra', 'r', '14.5%', 0, 795100, '0', '6 de 9', '20 oct'), _z('occidente', 'Occidente', 'Selecta Occidente y Costa Vinos, en proceso', 'r', '13.1%', 0, 721200, '0', '7 de 11', '4 dic'), _z('bajio', 'Bajío', 'Venta directa · Bodega Querétaro Gourmet, en proceso', 'g', '9.7%', 1284600, 1980000, '22', '11 de 14', '12 dic'), _z('noreste', 'Noreste', 'Norvin (compra poco)', 'a', '12.3%', 58400, 673200, '1', '6 de 10', '15 dic', true), _z('caribe', 'Caribe y Península', 'Distribuidora Peninsular, primer pedido en noviembre · Abastos del Caribe, en proceso', 'a', '7.2%', 286000, 980000, '4', '3 de 6', '28 nov'), _z('golfo', 'Golfo', 'Cava del Golfo, en proceso', 'r', '6.9%', 0, 380900, '0', '2 de 8', '27 ago'), _z('pacsur', 'Pacífico Sur', 'Sin distribuidor', 'r', '6.3%', 0, 346500, '0', '0 de 4', 'Nunca'), _z('cabos', 'Los Cabos y Baja Sur', 'Cava Los Cabos', 'g', '3.9%', 312000, 420000, '5', '2 de 2', '2 dic')];

export const _MAPA = { centro: 'a', noroeste: 'r', occidente: 'r', bajio: 'g', caribe: 'a', noreste: 'a', golfo: 'r', pacsur: 'r', cabos: 'g' };

export const ZONAS_COMP = { vivo: false, titulo: 'Zonas y prospectos, final', buzon: 4, quien: 'Eric · Dirección', panel: '', vistas: ['Zonas', 'Prospectos · 83', 'Estados Unidos'], vista: 'Zonas', banda: [_s('Vendido 2026 por el equipo', '$3,000,900', 'En 5 de 9 zonas. La casa vende aparte $412,000.'), _s('Brecha más grande', 'CDMX y Centro', '$2.44 millones contra su potencial.', undefined, undefined, 'a'), _s('Zonas sin presencia', '4', 'Noroeste, Occidente, Golfo y Pacífico Sur: 41% del mercado.', undefined, undefined, 'r'), _s('Prospectos trabajados', '46 <span style="font-size: 17px; color: #c9c4b7;">de 83</span>', 'Ya compran 9. Por contactar: 37.', 55)], mapa: _MAPA, zona: 'noreste', pista: 'La zona con más venta por ganar primero. Una fila abre la zona con su territorio y sus prospectos.', filas: _ZN, fuera: ['<b>Fuera de México:</b> Lone Star Vinos, importador en Texas. Cuenta de la casa.', '$148,000 en 2026'], pie: 'El peso de cada zona es una estimación: 65% economía (PIB estatal, INEGI) y 35% turismo (cuartos de hotel, DataTur). Vendido: lo facturado en Zoho a clientes de José Luis y Carlos.', ficha: { antes: 'Zona · la lleva Carlos', nombre: 'Noreste', sub: 'Nuevo León, Coahuila y Tamaulipas', zona: 'noreste', etiquetas: [['Presencia débil', 'a'], ['12.3% del mercado', 'n']], vendido: '$58,400', de: '9% de $673,200 de potencial', pct: 9, datos: [['Brecha', '<b>$614,800</b> al año'], ['Distribuidores', 'Norvin, Monterrey. Compra poco: 2 pedidos en 2026.'], ['En marcha', 'Cata con Norvin para 8 grupos de San Pedro, el 21 de enero.']], prospectos: { cuenta: '6 de 10 trabajados', vacio: '', filas: [['Grupo Montaña', 'Grupo de 4 restaurantes · lead del 12 dic, sin dueño', 'Lead nuevo', 'r', ''], ['Restaurante Ébano', 'Carlos · último contacto ayer', 'En proceso', 'a', ''], ['Hotel Valle Oriente', 'Sin primer contacto', 'Por contactar', 'n', '']], enlaces: [['Ver los 10', ''], ['Prospecto nuevo en esta zona', '']] } } };

export function zona_ficha_comp(F, mapa) {
  const PR = F['prospectos'];
  const lis = PR['filas'].map(([n, s2, s_, kk, a]) => ir(`<li style="display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 9px 0; border-bottom: 1px solid ${RULE}`
    + `;"><span style="min-width: 0;"><b style="font-weight: 650;">${n}</b><br><span style="font-size: 13px; color: ${MUTED};">${s2}</span></span>`
    + `${chip(s_, kk)}</li>`, a)).join('');
  return card(`${head_card(F['antes'], F['nombre'], F['sub'])}\n<div style="border: 1px solid ${RULE}; border-radius: 12px; background: ${GROUND}`
    + `; padding: 12px; display: flex; justify-content: center;">${mini_mx(300, mapa, F['zona'], false)}`
    + `</div>\n<div style="display: flex; gap: 6px; flex-wrap: wrap;">${F['etiquetas'].map(([t, k]) => chip(t, k)).join('')}`
    + `</div>\n<div><div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;"><span class="num" style="font-size: 28px; font-weight: 700;">`
    + `${F['vendido']}</span><span style="font-size: 14px; color: ${MUTED};">${F['de']}</span></div>\n<div style="margin-top: 8px;">`
    + `${sbar(F['pct'], null, ACC, RULE, 8)}</div></div>\n<div>${F['datos'].map(([k, v]) => kvd(k, v)).join('')}</div>\n<div>`
    + `${h2('Prospectos de la zona', mut(PR['cuenta']))}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">\n`
    + `${lis ? lis : `<li style="padding: 9px 0; color: ${MUTED};">${PR['vacio']}</li>`}\n</ul><div style="display: flex; gap: 4px 18px; flex-wrap: wrap;">`
    + `${PR['enlaces'].map(([t, a]) => ir(lnk(t), a)).join('')}</div></div>`);
}

export function zonas_comp(d = ZONAS_COMP) {
  const Z = d['filas'];
  const top = Math.max(...[...[1], ...Z.map((z) => z['potencial'] - z['vendido'])]);
  const orden = py.sorted(Z, (z) => z['potencial'] - z['vendido'], true);
  const al = ['left', 'left', 'right', 'right', 'left', 'right', 'right', 'left'];
  const filas = orden.map((z) => tr([nm(z['nombre'], z['dist']), chip(ZLBL[z['estado']], z['estado']), num(z['peso'], false), `${num(`$${py.comma(z['vendido'])}`)}<div class="num" style="font-size: 13px; color: ${MUTED}; white-space: nowrap;">de $${py.comma(z['potencial'])}`
    + `</div>`, `<div style="display: flex; align-items: center; gap: 8px;"><div style="width: 56px;">`
    + `${bar(py.round((z['potencial'] - z['vendido']) / top * 100), null, ACC, RULE, 8)}</div>${num(zmoney(z['potencial'] - z['vendido']), false)}</div>`, num(z['activos'], false), num(z['trabajados'], false), mut(nw(z['ultimo']))], al, z['sel'], d['vivo'] ? z['k'] : ''));
  const head = ['Zona y distribuidores', 'Estado', '% del<br>mercado', 'Vendido 2026<br>y potencial', 'Brecha', 'Clientes<br>activos', 'Prospectos<br>trabajados', 'Último<br>contacto'];
  const FU = d['fuera'];
  const rank = hint(d['pista']) + rank_table(head, filas, al) + (py.t(FU) ? `<div style="border-bottom: 1px solid ${RULE}`
    + `; padding: 12px 0; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 16px; font-size: 14.5px;"><span>${FU[0]}`
    + `</span><span class="num" style="font-weight: 650;">${FU[1]}</span></div>` : '') + `<p style="font-size: 13px; color: ${MUTED}; margin-top: 10px;">${d['pie']}</p>`;
  const right = d['panel'] ? d['panel'] : py.t(d['ficha']) ? zona_ficha_comp(d['ficha'], d['mapa']) : card_vacia('Ninguna zona elegida', 'Elige una zona de la lista para ver su territorio y sus prospectos.');
  return pg(d['titulo'], 'Prospectos', _zband(d), split(rank, right), d['buzon'], d['quien']);
}

export function mx_one(w, sel, que = 'México, con tu zona marcada') {
  const k = w / ((-86.5 - mx.LON0) * mx.KX);
  const h = py.round((mx.LAT1 - 14.3) * k);
  const out = mx.paths(k, { [sel]: '#9fd0a8' }, BAND, 0.6, undefined, '#5c5b57') + mx.paths(k, { [sel]: 'none' }, BANDTXT, 1.4, new Set([sel]), 'none');
  return `<svg viewBox="-4 -4 ${w + 8} ${h + 8}" width="${w}" height="${h}" style="display: block; flex: none;" role="img" aria-label="${que}">${out}</svg>`;
}

export const ZONAS_TEL = { titulo: 'Zonas y prospectos del vendedor, etapa 0', buzon: 1, pestanas: PRT, pie: null, vistas: [], vista: '', zona: ['bajio', 'Tu zona', 'Bajío', 'Guanajuato, Querétaro, San Luis Potosí y Aguascalientes'], banda: [['Vendido 2026 en la zona', '$1,284,600', '65% del potencial de $1,980,000. Por ganar: $695,400.', 65, null], ['Tus prospectos en proceso', '$510,000', 'Lo que valdrían al año los 3, si todos compran.', null, null], ['Lo probable', '$178,500', '35% de lo que está en proceso, por lo que hemos cerrado antes.', null, 'g'], ['Prospectos trabajados', '11 de 14', 'Ya compran 4. Por contactar: 3.', 79, null]], filtros: [['Por contactar', 3, 'n'], ['En proceso', 3, 'a'], ['Ya compran', 4, 'g'], ['Rechazados', 4, 'n']], filtro: 'En proceso', pista: 'El contacto más reciente primero. El valor al año lo estima Spark y tú lo ajustas en la ficha.', vacio: '', resto: '', filas: [['Bodega Querétaro Gourmet', 'Llevar muestras para su equipo.', 'Distribuidor · Querétaro · hace 4 días', '$180,000', ''], ['Hotel Casa Alameda', 'Cata con el gerente de alimentos.', 'Hotel · Querétaro · hace 6 días', '$90,000', ''], ['Selecta Occidente', 'Cita en Guadalajara en enero.', 'Vinaterías · Guadalajara · hace 12 días', '$240,000', '']], aviso: ['<b>3 lugares por contactar</b> en tu zona.', 'Verlos', ''] };

export function zonas_tel(d = ZONAS_TEL) {
  const Z = d['zona'];
  const zona = py.t(Z) ? `<div style="display: flex; gap: 14px; align-items: center; border-top: 1px solid ${BR}; padding-top: 12px;">${mx_one(150, Z[0])}`
    + `<div style="min-width: 0;"><p style="font-size: 13.5px; color: ${BANDMUTED}; font-weight: 600;">${Z[1]}</p><p style="font-family: ${SERIF}`
    + `; font-size: 28px; line-height: 1.05;">${Z[2]}</p><p style="font-size: 13px; color: ${BANDMUTED}; margin-top: 4px; line-height: 1.35;">${Z[3]}`
    + `</p></div></div>` : '';
  const st = p_stats(d['banda'].map(([l, v, t, pct, k]) => p_stat(l, v, t, pct, undefined, k)).join(''), false);
  const partes = [...[...[...[p_title('Prospectos'), p_tabs(d['pestanas'], 'Zonas y prospectos')], ...(d['vistas'].length ? [p_seg_dark(d['vistas'], d['vista'])] : [])], ...(zona ? [zona] : [])], ...[st]];
  const band_ = p_band([...partes]);
  const chips = p_chips(d['filtros'].map(([l, n, k]) => [l, n, _CH[k]]), d['filtro']);
  const A = d['aviso'];
  const body = p_top(d['buzon']) + band_ + chips + p_hint(d['pista']) + _lista_p(d['filas'], d['vacio']) + (d['resto'] ? `<div style="padding: 0 16px;">${p_link(d['resto'])}</div>` : '') + (py.t(A) ? ir(note_card(A[0], A[1]), A[2]) : '') + p_foot(d['pie']);
  return [d['titulo'], body];
}

export const ZONAS_DIR_TEL = { vivo: false, titulo: 'Zonas de Dirección en teléfono, etapa 0', buzon: 4, pestanas: PRT, pie: null, vistas: ZT, vista: 'Zonas', mapa: _MAPA, banda: [['Vendido 2026 por el equipo', '$3,000,900', 'En 5 de 9 zonas. La casa vende aparte $412,000.', null], ['Brecha más grande', 'CDMX y Centro', '$2.44 millones contra su potencial.', 'a'], ['Zonas sin presencia', '4', 'Noroeste, Occidente, Golfo y Pacífico Sur: 41% del mercado.', 'r']], pista: 'La zona con más venta por ganar primero. Toca una para ver su territorio y sus prospectos.', filas: _ZN.map((z) => ({ ...z, sel: false })), fuera: '<b>Fuera de México:</b> Lone Star Vinos, importador en Texas. Cuenta de la casa: $148,000 en 2026.' };

export function zonas_dir_tel(d = ZONAS_DIR_TEL) {
  let gap, i, out, z;
  const key = [['Fuerte', '#9fd0a8', '#9fd0a8'], ['Débil', '#e8c37a', '#e8c37a'], ['Sin presencia', 'transparent', '#aaa59a']].map(([t, c, bd]) => `<span style="display: inline-flex; align-items: center; gap: 5px;"><span style="width: 10px; height: 10px; border-radius: 2px; background: ${c}`
    + `; border: 1px solid ${bd};"></span>${t}</span>`).join('');
  const mapa = `<div style="display: flex; flex-direction: column; align-items: center; gap: 8px; color: ${BANDMUTED};">${mini_mx(280, d['mapa'])}`
    + `<span style="display: flex; gap: 14px; font-size: 12.5px;">${key}</span></div>`;
  const band_ = p_band([p_title('Prospectos'), p_tabs(d['pestanas'], 'Zonas y prospectos'), p_seg_dark(d['vistas'], d['vista']), mapa, p_stats(d['banda'].map(([l, v, t, k]) => p_stat(l, v, t, undefined, undefined, k)).join(''), false)]);
  const Z = d['filas'];
  const top = Math.max(...[...[1], ...Z.map((z) => z['potencial'] - z['vendido'])]);
  const orden = py.sorted(Z, (z) => z['potencial'] - z['vendido'], true);
  out = '';
  for ([i, z] of py.enumerate(orden)) {
    gap = z['potencial'] - z['vendido'];
    out += `<button type="button" ${d['vivo'] ? `data-k="${z['k']}" ` : ''}style="width: 100%; text-align: left; border: 0; border-bottom: `
    + `${(i < orden.length - 1) ? '1px solid ' + RULE : '0'}; background: transparent; color: ${INK}`
    + `; padding: 12px 0; display: block;"><span style="display: flex; justify-content: space-between; align-items: center; gap: 8px;"><span style="font-weight: 700; font-size: 15.5px;">`
    + `${z['nombre']}</span>${chip(ZLBL[z['estado']], z['estado'])}`
    + `</span><span style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: 14px; margin-top: 8px;"><span>Por ganar</span><span class="num"><b>`
    + `${zmoney(gap)}</b> · vendido $${py.comma(z['vendido'])}</span></span><span style="display: block; margin-top: 5px;">`
    + `${sbar(py.round(gap / top * 100), null, ACC, RULE, 8)}</span><span style="display: block; font-size: 13px; color: ${MUTED}; margin-top: 6px;">`
    + `${z['peso']} del mercado · ${z['activos']} clientes activos</span><span style="display: block; font-size: 13px; color: ${MUTED}`
    + `;">Prospectos trabajados: ${z['trabajados']} · último contacto: ${(z['ultimo'] === 'Nunca') ? z['ultimo'].toLowerCase() : z['ultimo']}</span></button>`;
  }
  const lst = `<section style="padding: 4px 16px 0;">${out}` + (d['fuera'] ? `<div style="border-top: 1px solid ${RULE}; padding: 12px 0 0; font-size: 14.5px;">${d['fuera']}</div>` : '') + '</section>';
  const body = p_top(d['buzon']) + band_ + p_hint(d['pista']) + lst + p_foot(d['pie']);
  return [d['titulo'], body];
}

export const TILES = { AK: [0, 0], ME: [10, 0], WI: [5, 1], VT: [9, 1], NH: [10, 1], WA: [0, 2], ID: [1, 2], MT: [2, 2], ND: [3, 2], MN: [4, 2], IL: [5, 2], MI: [6, 2], NY: [8, 2], MA: [9, 2], OR: [0, 3], NV: [1, 3], WY: [2, 3], SD: [3, 3], IA: [4, 3], IN: [5, 3], OH: [6, 3], PA: [7, 3], NJ: [8, 3], CT: [9, 3], RI: [10, 3], CA: [0, 4], UT: [1, 4], CO: [2, 4], NE: [3, 4], MO: [4, 4], KY: [5, 4], WV: [6, 4], VA: [7, 4], MD: [8, 4], DE: [9, 4], AZ: [1, 5], NM: [2, 5], KS: [3, 5], AR: [4, 5], TN: [5, 5], NC: [6, 5], SC: [7, 5], DC: [8, 5], OK: [3, 6], LA: [4, 6], MS: [5, 6], AL: [6, 6], GA: [7, 6], HI: [0, 7], TX: [3, 7], FL: [8, 7] };

export function usa_tiles(cob, sel, tel = false) {
  let bg, fg, out, x, y;
  const t = tel ? 27 : 20;
  const g = tel ? 4 : 3;
  const rx = tel ? 4 : 3;
  const fs = tel ? '11' : '8.5';
  const dy = tel ? 4 : 3.2;
  const col = { g: ['#9fd0a8', INK], a: ['#e8c37a', INK] };
  out = '';
  for (const [st, [cx, cy]] of Object.entries(TILES)) {
    [bg, fg] = (col[(cob[st] ?? null)] ?? ['#55544f', '#d5d0c4']);
    [x, y] = [cx * (t + g), cy * (t + g)];
    out += `<rect x="${x}" y="${y}" width="${t}" height="${t}" rx="${rx}" fill="${bg}"` + ((st === sel) ? ` stroke="${BANDTXT}" stroke-width="2"` : '') + `></rect><text x="${py.fstr(x + t / 2)}" y="${y + t / 2 + dy}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="${fg}">${st}</text>`;
  }
  const [w, h] = [11 * (t + g) - g, 8 * (t + g) - g];
  return `<svg viewBox="-2 -2 ${w + 4} ${h + 4}" width="${w + 4}" height="${h + 4}`
    + `" style="display: block; max-width: 100%; height: auto; font-family: inherit;" role="img" aria-label="Estados Unidos por estado: dónde hay distribuidor y cuentas">`
    + `${out}</svg>`;
}

export function _u(k, nombre, cob, dist, cajas, cuentas, ultimo, tarjeta, sel = false) {
  return { k: k, nombre: nombre, cob: cob, dist: dist, cajas: cajas, cuentas: cuentas, ultimo: ultimo, tarjeta: tarjeta, sel: sel };
}

export const _USA = [_u('TX', 'Texas', 'g', 'Hill Country Wine Co. · Gulf Coast Spirits', 60, 13, 'oct', 'Sí', true), _u('CA', 'California', 'a', 'Pacific Cellars · Bay Wine Merchants · Sierra Imports', 30, 0, 'sep', 'Sí'), _u('CO', 'Colorado', 'a', 'Front Range Beverage', 28, 0, 'nov', 'Sí'), _u('IL', 'Illinois', 'a', 'Prairie Wine Partners', 12, 0, 'ago', 'Sí'), _u('AZ', 'Arizona', 'a', 'Sonoran Spirits', 10, 0, 'jun', 'Sí'), _u('MI', 'Michigan', 'a', 'Lakeshore Wine Co.', 9, 0, 'jul', 'No'), _u('GA', 'Georgia', 'a', 'Peachtree Imports', 8, 0, 'may', 'Sí'), _u('FL', 'Florida', 'a', 'Sunshine Beverage', 7, 0, 'abr', 'No'), _u('NY', 'Nueva York', 'a', 'Hudson Selections', 6, 0, 'mar', 'Sí')];

export const _COB = Object.fromEntries(_USA.map((u) => [u['k'], u['cob']]));

export const _UCOL = ['estado', 'cobertura', 'dist', 'cajas', 'cuentas', 'ultimo', 'tarjeta'];

export const USA_COMP = { vivo: false, titulo: 'Zonas y prospectos, Estados Unidos, idea nueva', buzon: 4, quien: 'Eric · Dirección', panel: '', vistas: ['Zonas', 'Prospectos · 83', 'Estados Unidos'], vista: 'Estados Unidos', banda: [_s('Cajas enviadas en 2026', '170', 'Del reporte del importador. En 2025: 151.', undefined, undefined, 'g'), _s('Estados con distribuidor', '9', '12 distribuidores. 8 recompraron este año.'), _s('Cuentas conocidas', '13', 'Todas en Texas. En los otros 8 estados no sabemos dónde se vende.', undefined, undefined, 'a'), _s('En la tarjeta QR', '10 y 9', 'Distribuidores y cuentas que se muestran al público.')], cobertura: _COB, estado: 'TX', pista: 'El estado con más cajas primero. Una fila abre el estado con sus distribuidores y sus cuentas.', columnas: _UCOL, tope: 60, filas: _USA, sin: ['<b>Sin cobertura:</b> 41 estados y Washington D. C.', 'Ver cuáles'], pie: 'Todo sale del reporte del importador, Lone Star Vinos. La tarjeta QR toma de aquí su lista de dónde nos venden: lo que cambies aquí cambia allá.', ficha: { antes: 'Estado · cuenta de la casa', nombre: 'Texas', sub: 'Importador: Lone Star Vinos', etiquetas: [['Con cuentas', 'g'], ['60 cajas en 2026', 'n'], ['+18% contra 2025', 'g']], dist: ['2', [['Hill Country Wine Co.', 'Último envío en octubre', '41 cajas'], ['Gulf Coast Spirits', 'Último envío en agosto', '19 cajas']]], cuentas: ['13', [['Casa Ribera', 'Restaurante · Houston', '9 cajas'], ['Bodega Álamo', 'Tienda · San Antonio', '6 cajas'], ['Hotel Pecos', 'Hotel · Austin', '5 cajas']], ['Ver las 13 en el Directorio', ''], ''], qr: ['Se muestran 2 distribuidores y 9 de las 13 cuentas.', 'Elegir'], reporte: ['Reporte del importador, cargado el 13 nov.', 'Subir reporte nuevo'] } };

export const _ULAB = { g: 'Con cuentas', a: 'Solo distribuidor' };

export function usa_ficha_comp(F) {
  function li(n, s2, right) {
    return `<li style="display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 9px 0; border-bottom: 1px solid ${RULE}`
    + `;"><span style="min-width: 0;"><b style="font-weight: 650;">${n}</b><br><span style="font-size: 13px; color: ${MUTED};">${s2}</span></span>${right}`
    + `</li>`;
  }
  const DI = F['dist'];
  const CU = F['cuentas'];
  const Q = F['qr'];
  const R = F['reporte'];
  const P = [head_card(F['antes'], F['nombre'], F['sub']), `<div style="display: flex; gap: 6px; flex-wrap: wrap;">${F['etiquetas'].map(([t, k]) => chip(t, k)).join('')}</div>`, `<div>${h2('Distribuidores', mut(DI[0]))}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">\n`
    + `${DI[1].map(([n, s2, c]) => li(n, s2, c ? num(c) : '')).join('')}</ul></div>`, `<div>${h2('Cuentas conocidas', mut(CU[0]))}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">\n` + (CU[1].length ? CU[1].map(([n, s2, c]) => li(n, s2, c ? num(c) : '')).join('') : `<li style="padding: 9px 0; color: ${MUTED};">${CU[3]}</li>`) + `</ul>${py.t(CU[2]) ? ir(lnk(CU[2][0]), CU[2][1]) : ''}</div>`];
  if (py.t(Q)) {
    P.push(`<div style="border: 1px solid ${RULE}`
    + `; border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px;">\n<p style="font-size: 13px; font-weight: 700; color: `
    + `${MUTED}`
    + `;">En la tarjeta QR</p>\n<div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><span style="font-size: 14.5px;">`
    + `${Q[0]}</span>${sbtn(Q[1])}</div></div>`);
  }
  if (py.t(R)) {
    P.push(`<div style="display: flex; justify-content: space-between; gap: 10px; align-items: center;"><p style="font-size: 13.5px; color: ${MUTED};">${R[0]}</p>`
    + `${R[1] ? sbtn(R[1]) : ''}</div>`);
  }
  return card(P.join('\n'));
}

export function usa_comp(d = USA_COMP) {
  const key = [['Con cuentas', '#9fd0a8'], ['Solo distribuidor', '#e8c37a'], ['Sin cobertura', '#6b6862']].map(([t, c]) => `<span style="display: inline-flex; align-items: center; gap: 5px;"><span style="width: 10px; height: 10px; border-radius: 2px; background: ${c}`
    + `;"></span>${t}</span>`).join('');
  const mapa = `<div style="display: flex; flex-direction: column; align-items: flex-end; gap: 8px; color: ${BANDMUTED};">${usa_tiles(d['cobertura'], d['estado'])}`
    + `<span style="display: flex; gap: 12px; font-size: 12.5px;">${key}</span></div>`;
  const C = d['columnas'];
  const AL = { estado: 'left', cobertura: 'left', dist: 'left', cajas: 'left', cuentas: 'right', ultimo: 'left', tarjeta: 'left' };
  const TI = { estado: 'Estado', cobertura: 'Cobertura', dist: 'Distribuidores', cajas: 'Cajas 2026', cuentas: 'Cuentas conocidas', ultimo: 'Último envío', tarjeta: 'En la tarjeta' };
  const al = C.map((c) => AL[c]);
  function celda(u, c) {
    if (c === 'estado') {
      return nm(nw(u['nombre']));
    }
    if (c === 'cobertura') {
      return chip(_ULAB[u['cob']], u['cob']);
    }
    if (c === 'dist') {
      return u['dist'];
    }
    if (c === 'cajas') {
      return `<div style="display: flex; align-items: center; gap: 8px;"><div style="width: 70px;">`
    + `${bar(py.round(u['cajas'] / d['tope'] * 100), null, ACC, RULE, 8)}</div>${num(String(u['cajas']))}</div>`;
    }
    if (c === 'cuentas') {
      return u['cuentas'] ? num(String(u['cuentas']), false) : mut('Ninguna');
    }
    if (c === 'ultimo') {
      return mut(u['ultimo']);
    }
    return (u['tarjeta'] === 'Sí') ? chip('Sí', 'g') : mut('No');
  }
  const filas = d['filas'].map((u) => tr(C.map((c) => celda(u, c)), al, u['sel'], d['vivo'] ? u['k'] : ''));
  const SI = d['sin'];
  const left = hint(d['pista']) + table(C.map((c) => TI[c]), filas, al) + (py.t(SI) ? `<div style="border-bottom: 1px solid ${RULE}; padding: 12px 0; display: flex; justify-content: space-between; gap: 12px; font-size: 14.5px;"><span>`
    + `${SI[0]}</span>${SI[1] ? lnk(SI[1]) : ''}</div>` : '') + `<p style="font-size: 13px; color: ${MUTED}; margin-top: 10px;">${d['pie']}</p>`;
  const right = d['panel'] ? d['panel'] : py.t(d['ficha']) ? usa_ficha_comp(d['ficha']) : card_vacia('Ningún estado elegido', 'Elige un estado de la lista para ver sus distribuidores y sus cuentas.');
  return pg(d['titulo'], 'Prospectos', _zband(d, mapa), split(left, right), d['buzon'], d['quien']);
}

export const USA_TEL = { vivo: false, titulo: 'Estados Unidos en teléfono, etapa 0', buzon: 4, pestanas: PRT, pie: null, vistas: ZT, vista: 'Estados Unidos', cobertura: _COB, estado: 'TX', tope: 60, banda: [['Cajas enviadas en 2026', '170', 'Del reporte del importador, Lone Star Vinos. En 2025: 151.', 'g'], ['Estados con distribuidor', '9', '12 distribuidores. 8 recompraron este año.', null], ['Cuentas conocidas', '13', 'Todas en Texas. En los otros 8 estados no sabemos dónde se vende.', 'a'], ['En la tarjeta QR', '10 y 9', 'Distribuidores y cuentas que se muestran al público.', null]], pista: 'El estado con más cajas primero. Toca uno para ver sus distribuidores y sus cuentas.', filas: _USA.map((u) => ({ ...u, sel: false })), abierto: '', dentro: [], sin: '<b>Sin cobertura:</b> 41 estados y Washington D. C.', pie2: 'La tarjeta QR toma de aquí su lista de dónde nos venden: lo que cambies aquí cambia allá.' };

export function usa_tel(d = USA_TEL) {
  let out, resto;
  const key = [['Con cuentas', '#9fd0a8'], ['Solo distribuidor', '#e8c37a'], ['Sin cobertura', '#6b6862']].map(([t, c]) => `<span style="display: inline-flex; align-items: center; gap: 5px;"><span style="width: 10px; height: 10px; border-radius: 2px; background: ${c}`
    + `;"></span>${t}</span>`).join('');
  const mapa = `<div style="display: flex; flex-direction: column; align-items: center; gap: 8px; color: ${BANDMUTED};">`
    + `${usa_tiles(d['cobertura'], d['estado'], true)}<span style="display: flex; gap: 12px; font-size: 12.5px; flex-wrap: wrap; justify-content: center;">`
    + `${key}</span></div>`;
  const band_ = p_band([p_title('Prospectos'), p_tabs(d['pestanas'], 'Zonas y prospectos'), p_seg_dark(d['vistas'], d['vista']), mapa, p_stats(d['banda'].map(([l, v, t, k]) => p_stat(l, v, t, undefined, undefined, k)).join(''), false)]);
  const U = d['filas'];
  out = '';
  for (const [i, u] of py.enumerate(U)) {
    resto = [u['cuentas'] ? String(u['cuentas']) + ((u['cuentas'] === 1) ? ' cuenta conocida' : ' cuentas conocidas') : 'Sin cuentas conocidas', u['ultimo'] ? 'último envío en ' + u['ultimo'] : '', u['tarjeta'] ? ((u['tarjeta'] === 'Sí') ? 'en la tarjeta' : 'no está en la tarjeta') : ''].filter((x) => x).map((x) => x).join(' · ');
    out += `<button type="button" ${d['vivo'] ? `data-k="${u['k']}" ` : ''}style="width: 100%; text-align: left; border: 0; border-bottom: `
    + `${(i < U.length - 1) ? '1px solid ' + RULE : '0'}; background: transparent; color: ${INK}`
    + `; padding: 12px 0; display: block;"><span style="display: flex; justify-content: space-between; align-items: center; gap: 8px;"><span style="font-weight: 700; font-size: 15.5px;">`
    + `${u['nombre']}</span>${chip(_ULAB[u['cob']], u['cob'])}</span><span style="display: block; font-size: 14px; color: ${MUTED}; margin-top: 2px;">`
    + `${u['dist']}</span><span style="display: grid; grid-template-columns: 1fr 76px; gap: 10px; align-items: center; margin-top: 8px;">`
    + `${sbar(py.round(u['cajas'] / d['tope'] * 100), null, ACC, RULE, 8)}<span class="num" style="text-align: right; font-size: 14px;"><b>${u['cajas']}`
    + `</b> cajas</span></span><span style="display: block; font-size: 13px; color: ${MUTED}; margin-top: 6px;">${resto}</span></button>`;
    if ((d['abierto'] === u['k']) && d['dentro'].length) {
      out += `<div style="border-left: 3px solid ${ACC}; margin: 0 0 6px 4px; padding: 2px 0 6px 12px;">` + d['dentro'].map(([n, s2], j) => `<p style="font-size: 14px; padding: 6px 0;${(j < d['dentro'].length - 1) ? ' border-bottom: 1px solid ' + RULE + ';' : ''}`
    + `"><b style="font-weight: 650;">${n}</b><br><span style="font-size: 13px; color: ${MUTED};">${s2}</span></p>`).join('') + '</div>';
    }
  }
  const lst = `<section style="padding: 4px 16px 0;">${out}` + (d['sin'] ? `<div style="border-top: 1px solid ${RULE}; padding: 12px 0 0; font-size: 14.5px;">${d['sin']}</div>` : '') + (d['pie2'] ? `<p style="font-size: 13px; color: ${MUTED}; margin-top: 10px;">${d['pie2']}</p>` : '') + '</section>';
  const body = p_top(d['buzon']) + band_ + p_hint(d['pista']) + lst + p_foot(d['pie']);
  return [d['titulo'], body];
}
