// Written by diseno/kit/convierte.py from diseno/kit/fz.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import { band, card, lnk, nm, split, table, tr, wrap } from './desk.js';
import { PT, hint, mut, num, pg, sbtn, sec_h } from './fd.js';
import { FIELD, GRNL, REDL, d_top, p_band, p_block, p_check, p_chips, p_count, p_foot, p_hint, p_kv, p_link, p_row, p_sec, p_sheet, p_stat, p_stats, p_tabs, p_title, p_top, sbar, sheet_head } from './fl.js';
import { meta } from './fp.js';
import { PT_DIR, PT_REP, rows } from './fq.js';
import { card_vacia } from './fs.js';
import { ir } from './fv.js';
import { _s, _stats, flechas } from './fx.js';
import { ACC, AMB, BANDMUTED, CARD, GRN, GRNT, GROUND, INK, MUTED, RED, REDT, RULE, arrows, btn, chip, doc, h2, ic, status_tabs } from './lib.js';
import { head_card, kv } from './r3.js';

export const _GUARDADO = `<div role="status" style="padding: 10px 14px; border-radius: 12px; background: ${GRNT}; border: 1px solid ${GRNL}; color: ${GRN}; font-weight: 650;">`;

export function _aviso(F) {
  if (F['error']) {
    return `<div role="alert" style="padding: 10px 14px; border-radius: 12px; background: ${REDT}; border: 1px solid ${REDL}; color: ${RED}; font-weight: 650;">`
    + `${F['error']}</div>`;
  }
  return F['guardado'] ? _GUARDADO + F['guardado'] + '</div>' : '';
}

export function _botones(B) {
  return B.length ? `<div style="display: flex; gap: 8px; flex-wrap: wrap;">${B.map(([t, i, k]) => btn(t, i, k)).join('')}</div>` : '';
}

export function _enlaces(E) {
  return E.length ? '<div style="display: flex; gap: 4px 16px; flex-wrap: wrap;">' + E.map(([t, a]) => ir(lnk(t), a)).join('') + '</div>' : '';
}

export function _pagina(d, banda, cuerpo, alto) {
  return doc(d['titulo'], d_top('Plan', d['buzon'], d['quien']) + banda + wrap(cuerpo), 1366, alto, true);
}

export function _c(titulo, quien, mide, cuando, k, sel = false, clave = '') {
  return { titulo: titulo, quien: quien, mide: mide, cuando: cuando, k: k, sel: sel, clave: clave };
}

export const PLAN_COMP = { titulo: 'Plan de 90 días, final', buzon: 4, quien: 'Eric · Dirección', panel: '', pestanas: PT, boton: 'Agregar compromiso', banda: [_s('Compromisos', '46', '1 dic al 28 feb'), _s('Hechos', '18 <span style="font-size: 17px; color: #c9c4b7;">de 46</span>', 'A esta altura el plan pide 16', 39, 35), _s('Vencidos', '3', 'Semana pasada: 5'), _s('Vencen en siete días', '5', '2 son de Dirección')], filtros: [['Vencidos', 3, 'r'], ['Esta semana', 5, 'a'], ['Después', 20, 'n'], ['Hechos', 18, 'g']], filtro: 'Esta semana', personas: ['Todos', 'Dirección', 'José Luis', 'Carlos', 'Daniel'], persona: 'Todos', pista: '', vacio: '', resto: '', filas: [_c('Presupuesto 2027 por persona y plaza', 'Dirección', 'Metas 2027 en Spark antes del 1 de enero', 'Hoy', 'a', true), _c('Lista de restaurantes de lujo en San Miguel', 'José Luis', '15 lugares con comprador', 'Vie 18', 'n'), _c('3 catas virtuales con vino enviado', 'Carlos', '3 catas con fecha y vino entregado', 'Vie 18', 'n'), _c('Propuesta de cierres de inicio de año', 'Carlos', 'Vinos, precio y a quién', 'Sáb 19', 'n'), _c('Separar en Zoho las muestras de CDMX', 'Dirección', 'Almacén CDMX con cada muestra', 'Dom 20', 'n')], ficha: { antes: 'Dirección · Plan de 90 días', nombre: 'Presupuesto 2027 por persona y plaza', guardado: '', error: '', datos: [['Se mide', 'Metas 2027 cargadas en Spark antes del 1 de enero; lista de precios en Materiales'], ['Para cuándo', '<b>Hoy</b>, 16 dic'], ['Avance', 'José Luis y Carlos listos; falta Daniel y la plaza de Querétaro']], botones: [['Marcar hecho', 'check', 'pri'], ['Cambiar fecha', 'cal', 'sec']], nota: ['Notas de la revisión del lunes', '14 dic: se mueve a hoy; Diane revisa precios de exportación.'], enlaces: [] } };

export function plan_ficha_comp(F) {
  const P = [head_card(F['antes'], F['nombre'])];
  const av = _aviso(F);
  if (av) {
    P.push(av);
  }
  P.push(F['datos'].map(([k, v]) => kv(k, v)).join(''));
  if (F['botones'].length) {
    P.push(_botones(F['botones']));
  }
  const N = F['nota'];
  if (py.t(N)) {
    P.push(`<div><p style="font-size: 13px; color: ${MUTED}; font-weight: 650;">${N[0]}</p><p style="font-size: 14.5px; margin-top: 4px;">${N[1]}</p></div>`);
  }
  if (F['enlaces'].length) {
    P.push(_enlaces(F['enlaces']));
  }
  return card(P.join('\n'));
}

export function plan_comp(d = PLAN_COMP) {
  const b = band('Plan de 90 días', d['pestanas'], 'Plan de 90 días', _stats(d['banda']), d['boton'] ? btn(d['boton'], 'plus') : '');
  const quienes = d['personas'].length ? `<span style="width: 1px; height: 28px; background: ${RULE};"></span>${status_tabs(d['personas'].map((n) => [n, '', 'n']), d['persona'])}` : '';
  const f = `<div style="display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; margin-bottom: 12px;">`
    + `${status_tabs(d['filtros'].map(([l, n, k]) => [l, n, k]), d['filtro'])}${quienes}</div>`;
  const filas = d['filas'].map((x) => tr([nm(x['titulo']), x['quien'], `<span style="color: ${MUTED};">${x['mide']}</span>`, chip(x['cuando'], x['k'])], undefined, x['sel'], x['clave']));
  const left = f + (d['pista'] ? hint(d['pista']) : '') + (filas.length ? table(['Compromiso', 'De quién', 'Se mide', 'Para cuándo'], filas) : `<p style="color: ${MUTED}; padding: 18px 0;">${d['vacio']}</p>`) + (d['resto'] ? lnk(d['resto']) : '');
  const right = d['panel'] ? d['panel'] : py.t(d['ficha']) ? plan_ficha_comp(d['ficha']) : card_vacia('Ningún compromiso elegido', 'Elige un compromiso de la lista para ver cómo se mide y marcarlo.');
  return _pagina(d, b, split(left, right), 900);
}

export const _CH = { n: MUTED, a: AMB, g: GRN, r: RED };

export const PLAN_TEL = { titulo: 'Plan de 90 días en teléfono, etapa 0', buzon: 4, pestanas: PT_DIR, periodo: '1 de diciembre al 28 de febrero', banda: [['Hechos', '18 de 46', 'A esta altura el plan pide 16.', 39, 35, null], ['Vencidos', '3', 'La semana pasada: 5.', null, null, 'r'], ['Vencen en siete días', '5', '2 son de Dirección.', null, null, 'a']], filtros: [['Vencidos', 3, 'r'], ['Esta semana', 5, 'a'], ['Después', 20, 'n'], ['Hechos', 18, 'g']], filtro: 'Esta semana', personas: ['Todos', 'Dirección', 'José Luis', 'Carlos', 'Daniel'], persona: 'Todos', pista: 'El que vence primero arriba. El círculo lo marca hecho; el texto abre el compromiso.', vacio: '', boton: 'Agregar compromiso', filas: [['Presupuesto 2027 por persona y plaza', 'Dirección · se mide: metas 2027 en Spark antes del 1 de enero', 'Hoy', 'a', ''], ['Lista de restaurantes de lujo en San Miguel', 'José Luis · se mide: 15 lugares con comprador', 'Vie 18', 'n', ''], ['3 catas virtuales con vino enviado', 'Carlos · se mide: 3 catas con fecha y vino entregado', 'Vie 18', 'n', ''], ['Propuesta de cierres de inicio de año', 'Carlos · se mide: vinos, precio y a quién', 'Sáb 19', 'n', ''], ['Separar en Zoho las muestras de CDMX', 'Dirección · se mide: almacén CDMX con cada muestra', 'Dom 20', 'n', '']] };

export function plan_tel(d = PLAN_TEL) {
  const band_ = p_band([p_title('Plan de 90 días', d['periodo']), p_tabs(d['pestanas'], '90 días'), p_stats(d['banda'].map(([l, v, t, pct, pace, k], i) => p_stat(l, v, t, pct, pace, k, i === 0)).join(''))]);
  const chips = p_chips(d['filtros'].map(([l, n, k]) => [l, n, _CH[k]]), d['filtro']) + (d['personas'].length ? p_chips(d['personas'].map((n) => [n, '', MUTED]), d['persona'], '6px 16px 2px') : '');
  const L = d['filas'];
  const lst = L.length ? rows([...L.map(([t, s, due, k, c], i) => p_check(t, s, due, k, undefined, undefined, i < L.length - 1, undefined, c))]) : `<p style="color: ${MUTED}; padding: 18px 16px 0;">${d['vacio']}</p>`;
  const add = d['boton'] ? `<div style="padding: 14px 16px 0; display: flex;">${btn(d['boton'], 'plus', 'sec', true, 48)}</div>` : '';
  const body = p_top(d['buzon']) + band_ + chips + p_hint(d['pista']) + lst + add + p_foot(null);
  return [d['titulo'], body];
}

export function _e(nombre, pide, fecha, costo, venta, sel = false, clave = '') {
  return { nombre: nombre, pide: pide, fecha: fecha, costo: costo, venta: venta, sel: sel, clave: clave };
}

export const PASOS_EV = ['Se pide con números, 15 días antes: a quién va, cuántos, botellas y venta esperada.', 'Venta esperada de al menos 3 veces el costo del vino.', 'Dirección autoriza; las botellas salen como pedido en $0 en Zoho.', 'A los 7 días: nombres, fotos, botellas usadas y pedidos que salieron.'];

export const EVENTOS_COMP = { titulo: 'Eventos, final', buzon: 4, quien: 'Eric · Dirección', panel: '', pestanas: PT, boton: 'Pedir un evento', banda: [_s('Por autorizar', '2', 'La más vieja: hace 2 días'), _s('Botellas en eventos, diciembre', '54', 'Presupuesto del mes: 72', 75, 52), _s('Venta atribuida a eventos', '$86,200', '2026. Por cada $1 en vino de evento: $4.10 en venta'), _s('Sin resultado reportado', '1', 'Se reporta 7 días después')], filtros: [['Por autorizar', 2, 'a'], ['Autorizados', 3, 'n'], ['Por reportar', 1, 'r'], ['Cerrados', 14, 'g']], filtro: 'Por autorizar', vacio: '', filas: [_e('Cata para el piso de Casa Olmo', 'José Luis', 'Jue 7 ene', '8 botellas · $2,400', '$18,000', true), _e('Capacitación en Ópalo para 3 restaurantes', 'Carlos', 'Mar 12 ene', '12 botellas · $3,600', '$42,000')], pasos: PASOS_EV, ficha: { antes: 'José Luis · pidió el lunes 14', nombre: 'Cata para el piso de Casa Olmo', sub: 'Jueves 7 de enero, 17:00 · 14 meseros y 2 capitanes', guardado: '', error: '', celdas: [['Costo del vino', '$2,400', '8 botellas', ''], ['Venta esperada', '$18,000', '7.5 veces el costo', 'g'], ['Casa Olmo 2026', '$64,300', 'Catalogado', '']], datos: [['Vinos', 'Chenin Blanc, Rosado, Tinto Joven, Tempranillo Gran Reserva'], ['Objetivo', 'Que el piso venda por copa el Chenin Blanc y el Rosado']], botones: [['Autorizar', 'check', 'pri'], ['Pedir cambios', null, 'sec'], ['No autorizar', null, 'sec']], enlaces: [] } };

export const _TONO_C = { g: GRN, r: RED };

export function _celda_ev(l, v, s, k) {
  const col = k ? `${_TONO_C[k]}; font-weight: 650` : MUTED;
  return `<div><p style="font-size: 12.5px; color: ${MUTED}; font-weight: 600;">${l}</p><p class="num" style="font-size: 19px; font-weight: 700;">${v}`
    + `</p><p style="font-size: 12.5px; color: ${col};">${s}</p></div>`;
}

export function evento_ficha_comp(F) {
  const P = [head_card(F['antes'], F['nombre'], F['sub'])];
  const av = _aviso(F);
  if (av) {
    P.push(av);
  }
  if (F['celdas'].length) {
    P.push(`<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; border-top: 1px solid ${RULE}; border-bottom: 1px solid `
    + `${RULE}; padding: 12px 0;">\n` + F['celdas'].map(([l, v, s_, k]) => _celda_ev(l, v, s_, k)).join('\n') + '</div>');
  }
  if (F['datos'].length) {
    P.push(F['datos'].map(([k, v]) => kv(k, v)).join(''));
  }
  if (F['botones'].length) {
    P.push(_botones(F['botones']));
  }
  if (F['enlaces'].length) {
    P.push(_enlaces(F['enlaces']));
  }
  return card(P.join('\n'));
}

export function _pasos_comp(L) {
  const lis = L.map((t, i) => ((i % 2 === 0) ? '\n' : '') + `<li>${t}</li>`).join('');
  return `<section style="margin-top: 26px;">${h2('Cómo se autoriza un evento')}\n<ol style="margin: 8px 0 0; padding-left: 20px; font-size: 14.5px; color: `
    + `${MUTED}; display: flex; flex-direction: column; gap: 4px;">${lis}</ol></section>`;
}

export function eventos_comp(d = EVENTOS_COMP) {
  const b = band('Eventos', d['pestanas'], 'Eventos', _stats(d['banda']), d['boton'] ? btn(d['boton'], 'plus') : '');
  const f = `<div style="margin-bottom: 12px;">${status_tabs(d['filtros'].map(([l, n, k]) => [l, n, k]), d['filtro'])}</div>`;
  const al = ['left', 'left', 'left', 'left', 'right'];
  const filas = d['filas'].map((x) => tr([nm(x['nombre']), x['pide'], x['fecha'], `<span class="num">${x['costo']}</span>`, `<span class="num">${x['venta']}</span>`], al, x['sel'], x['clave']));
  const left = f + (filas.length ? table(['Evento', 'Pide', 'Fecha', 'Vino y costo', 'Venta esperada'], filas) : `<p style="color: ${MUTED}; padding: 18px 0;">${d['vacio']}</p>`) + (d['pasos'].length ? _pasos_comp(d['pasos']) : '');
  const right = d['panel'] ? d['panel'] : py.t(d['ficha']) ? evento_ficha_comp(d['ficha']) : card_vacia('Ningún evento elegido', 'Elige un evento de la lista para ver qué pide y qué se espera de él.');
  return _pagina(d, b, split(left, right), 1000);
}

export const EVENTOS_TEL = { titulo: 'Eventos del vendedor, etapa 0', buzon: 1, pestanas: PT_REP, banda: [['Por autorizar', '1', 'La pediste el lunes 14. Dirección contesta en 2 días.', null, 'a'], ['Botellas en eventos, diciembre', '18 de 24', 'Tu presupuesto del mes.', 75, null], ['Venta atribuida a tus eventos', '$31,400', 'En 2026. Por cada $1 en vino de evento: $4.30 en venta.', null, null]], resolver: [['Falta el resultado de la capacitación en Hacienda Tres Cruces', 'Fue el 4 de diciembre. Se reporta a los 7 días: quiénes fueron, fotos, botellas y pedidos.', ['5 días tarde', 'r'], '']], filtros: [['Por autorizar', 1, 'a'], ['Autorizados', 1, 'n'], ['Por reportar', 1, 'r'], ['Cerrados', 5, 'g']], filtro: 'Por autorizar', vacio: '', filas: [['Cata para el piso de Casa Olmo', 'Jue 7 ene · 8 botellas · $2,400', ['Por autorizar', 'a'], 'Venta esperada $18,000: 7.5 veces el costo', '']], boton: 'Pedir un evento', pasos: PASOS_EV };

export function eventos_tel(d = EVENTOS_TEL) {
  const band_ = p_band([p_title('Plan'), p_tabs(d['pestanas'], 'Eventos'), p_stats(d['banda'].map(([l, v, t, pct, k], i) => p_stat(l, v, t, pct, undefined, k, i === 0)).join(''))]);
  const R = d['resolver'];
  const urg = R.length ? p_block('Por resolver', R.length, R.map(([t, s_, c, a], i) => ir(p_row(t, s_, chip(c[0], c[1]), i < R.length - 1), a)).join('')) : '';
  const chips = p_chips(d['filtros'].map(([l, n, k]) => [l, n, _CH[k]]), d['filtro']);
  const L = d['filas'];
  const lst = L.length ? rows([...L.map(([t, s_, c, x, a], i) => ir(p_row(t, s_, chip(c[0], c[1]), i < L.length - 1, x ? meta(x) : ''), a))]) : `<p style="color: ${MUTED}; padding: 18px 16px 0;">${d['vacio']}</p>`;
  const pasos = d['pasos'].map((t) => `<li>${t}</li>`).join('');
  const como = d['pasos'].length ? p_sec('Cómo se autoriza un evento', '', `<ol style="margin: 4px 0 0; padding-left: 20px; font-size: 14.5px; color: ${MUTED}; display: flex; flex-direction: column; gap: 6px;">${pasos}</ol>`, 22) : '';
  const pedir = d['boton'] ? `<div style="padding: 16px 16px 0; display: flex;">${btn(d['boton'], 'plus', 'sec', true, 48)}</div>` : '';
  const body = p_top(d['buzon']) + band_ + urg + chips + lst + pedir + como + p_foot(null);
  return [d['titulo'], body];
}

export const ESTRATEGIA_COMP = { titulo: 'Promociones y estrategia, final', buzon: 4, quien: 'Eric · Dirección', panel: '', pestanas: PT, banda: [_s('Promociones e iniciativas', '1 y 4', 'Bonificación 8% hasta el 31 dic. Iniciativas: copeo, catas virtuales, Monterrey y Querétaro.'), _s('Presupuesto de ventas 2026', '$3,000,900', '94% de $3,200,000. El ritmo pide 95%.', 94, 95), _s('Metas 2027 cargadas', '2 de 2', 'José Luis y Carlos. Suman $3,590,000: +20%.', 100)], promos: { boton: 'Agregar promoción', vacio: '', filas: [['Bonificación 8%', 'El cliente que sube 20% su compra del trimestre recibe 8% en vino.', '1 oct al 31 dic · la autorizó Eric el 28 sep · 4 cuentas ya la ganaron y 6 están cerca', ['Ver los términos'], ['Vigente', 'g'], ''], ['Cierres de inicio de año', 'Precio especial en vinos de fin de existencia: Grenache 2021 y Malbec 2020.', '5 ene al 15 feb · por autorizar · Carlos propone la lista el 19 dic', ['Ver los términos'], ['En preparación', 'a'], '']] }, iniciativas: { boton: 'Agregar iniciativa', filas: [['Copeo: que nos sirvan por copa', 'Meta: 20 cuentas al 31 de marzo. Hoy 14 nos sirven, 5 están propuestas y 2 lo mencionaron en una nota y falta confirmar.', 'José Luis 6 · Carlos 5 · Daniel 3', ['Ver cuentas y tareas'], '14 de 20', 70, ''], ['Catas virtuales', 'Carlos: 3 catas con el vino enviado antes del 31 de diciembre.', 'Carlos', ['Ver cuentas y tareas'], '1 de 3', 33, ''], ['Monterrey con Norvin', 'Cata para 8 grupos de restaurantes de San Pedro, el 21 de enero.', 'Carlos', ['Ver cuentas y tareas'], 'En marcha', 50, ''], ['Querétaro: distribuidor y 10 restaurantes', 'Comida en la bodega en enero y un distribuidor en la plaza al 31 de marzo.', 'José Luis', ['Ver cuentas y tareas'], 'En marcha', 25, '']] }, metas: { boton: 'Agregar meta', vacio: '', filas: [['3 distribuidores nuevos con pedido', ['1 de 3 · 31 ene', 'a'], ''], ['9 lugares de primer nivel en San Miguel', ['6 de 9 · 28 feb', 'n'], ''], ['Un distribuidor en Querétaro', ['En proceso · 31 mar', 'n'], '']] }, presupuesto: { titulo: 'Presupuesto 2027 por persona', enlace: ['Ver 2026 mes por mes en Ventas', ''], titulos: ['Persona', 'Meta 2027', 'Vendido 2026', 'Crecimiento'], filas: [['José Luis', 'San Miguel, Bajío, Querétaro', '$1,550,000', '$1,284,600', ['+21%', 'g']], ['Carlos', 'CDMX, Monterrey, Caribe, Los Cabos', '$2,040,000', '$1,716,300', ['+19%', 'g']], ['Tito · casa', 'Eric y Diane', 'Sin meta', '$412,000', ['Aparte', 'n']]] }, docs: { boton: 'Agregar documento', vacio: '', nota: 'Cada documento nace visible solo para Dirección; tú decides cuál ve el equipo.', filas: [['Diagnóstico del equipo de ventas', 'Estructura y ruta · nov 2026', ''], ['Reglas de comisión y del CRM', 'Vigente desde el 7 dic · visible para el equipo', ''], ['Plan comercial 2027', 'Borrador · solo Dirección', '']] } };

export function _dk(k) {
  return k ? ` data-k="${k}"` : '';
}

export function _despues(E) {
  return E.map((t) => ` · <a href="#">${t}</a>`).join('');
}

export function estrategia_comp(d = ESTRATEGIA_COMP) {
  let al, filas, inic, left, metas, promos;
  const b = band('Promociones y estrategia', d['pestanas'], 'Promociones y estrategia', _stats(d['banda']));
  const PR = d['promos'];
  promos = PR['filas'].map(([t, x, f, E, e, c]) => `<div${_dk(c)} style="display: flex; gap: 16px; padding: 14px 0; border-bottom: 1px solid ${RULE}`
    + `; align-items: flex-start;"><div style="flex: 1;"><p style="font-weight: 700;">${t}</p><p style="color: ${MUTED}; font-size: 14.5px;">${x}`
    + `</p><p style="font-size: 13.5px; margin-top: 4px;">${f}${_despues(E)}</p></div>${chip(e[0], e[1])}</div>`).join('');
  if (!PR['filas'].length) {
    promos = `<p style="color: ${MUTED}; padding: 12px 0;">${PR['vacio']}</p>`;
  }
  left = `<section>${sec_h('Promociones', PR['boton'] ? sbtn(PR['boton']) : '')}${promos}</section>`;
  const IN = d['iniciativas'];
  if (py.t(IN)) {
    inic = IN['filas'].map(([t, x, q, E, pr, pc_, c]) => `<div${_dk(c)} style="display: flex; gap: 16px; padding: 13px 0; border-bottom: 1px solid ${RULE}`
    + `; align-items: flex-start;"><div style="flex: 1; min-width: 0;"><p style="font-weight: 700;">${t}</p><p style="color: ${MUTED}; font-size: 14.5px;">`
    + `${x}</p><p style="font-size: 13.5px; margin-top: 4px;">${q}${_despues(E)}`
    + `</p></div><div style="flex: 0 0 150px;"><p class="num" style="font-weight: 700; text-align: right;">${pr}</p><div style="margin-top: 6px;">`
    + `${sbar(pc_, null, ACC, RULE, 6)}</div></div></div>`).join('');
    left += `<section style="margin-top: 28px;">${sec_h('Iniciativas', IN['boton'] ? sbtn(IN['boton']) : '')}${inic}</section>`;
  }
  const ME = d['metas'];
  if (py.t(ME)) {
    metas = ME['filas'].map(([t, e, c]) => `<li${_dk(c)} style="display: flex; justify-content: space-between; gap: 10px; padding: 10px 0; border-bottom: 1px solid ${RULE};"><span>${t}</span>`
    + `${chip(e[0], e[1])}</li>`).join('');
    left += `<section style="margin-top: 28px;">${sec_h('Metas', ME['boton'] ? sbtn(ME['boton']) : '')}` + (ME['filas'].length ? `<ul style="list-style: none; padding: 0;">${metas}</ul>` : `<p style="color: ${MUTED}; padding: 12px 0;">${ME['vacio']}</p>`) + '</section>';
  }
  const PP = d['presupuesto'];
  if (py.t(PP)) {
    al = ['left', 'right', 'right', 'left'];
    filas = PP['filas'].map(([n, z, m, v, c]) => tr([nm(n, z), num(m, false), num(v, false), chip(c[0], c[1])], al));
    left += `<section style="margin-top: 28px;">${sec_h(PP['titulo'], py.t(PP['enlace']) ? ir(lnk(PP['enlace'][0]), PP['enlace'][1]) : '')}` + table(PP['titulos'], filas, al) + '</section>';
  }
  const DO = d['docs'];
  const docs = DO['filas'].map(([t, x, c]) => `<li${_dk(c)} style="padding: 10px 0; border-bottom: 1px solid ${RULE}; display: flex; gap: 10px; align-items: center;">${ic('doc', 20, MUTED)}`
    + `<div style="flex: 1;"><p style="font-weight: 650;">${t}</p><p style="font-size: 13px; color: ${MUTED};">${x}</p></div></li>`).join('');
  const right = card(`${h2('Documentos de estrategia', DO['boton'] ? sbtn(DO['boton']) : '')}` + (DO['filas'].length ? `<ul style="list-style: none; padding: 0; margin: -8px 0 0;">${docs}</ul>` : `<p style="color: ${MUTED};">${DO['vacio']}</p>`) + (DO['nota'] ? `<p style="font-size: 13px; color: ${MUTED};">${DO['nota']}</p>` : ''));
  return pg(d['titulo'], 'Plan', b, split(left, d['panel'] ? d['panel'] : right), d['buzon'], d['quien']);
}

export const ESTRATEGIA_TEL = { titulo: 'Promociones y estrategia del vendedor, etapa 0', buzon: 1, pestanas: PT_REP, pestana: 'Promociones y estrategia', banda: [['Promoción vigente', 'Bonificación 8%', 'Termina el 31 de diciembre. 2 cuentas tuyas ya la ganaron y 2 están cerca.', null], ['Tu meta 2027', '$1,550,000', '+21% sobre lo vendido en 2026.', null], ['Nos sirven por copa', '14 de 20', 'Meta del equipo al 31 de marzo. 6 son tuyas.', 70]], promos: { cuenta: '2', vacio: '', filas: [['Bonificación 8%', 'El cliente que sube 20% su compra del trimestre recibe 8% en vino.', '1 oct al 31 dic', ['Vigente', 'g'], ''], ['Cierres de inicio de año', 'Precio especial en vinos de fin de existencia: Grenache 2021 y Malbec 2020.', '5 ene al 15 feb · la lista sale el 19 dic', ['En preparación', 'a'], '']] }, iniciativas: { titulo: 'Iniciativas en las que estás', cuenta: '2', filas: [['Copeo: que nos sirvan por copa', 'Meta: 20 cuentas al 31 de marzo. Hoy nos sirven 14; 6 son tuyas y tienes 2 propuestas.', '14 de 20', 70], ['Querétaro: distribuidor y 10 restaurantes', 'Comida en la bodega en enero y un distribuidor en la plaza al 31 de marzo.', 'En marcha', 25]] }, metas: { cuenta: '2 tuyas', filas: [['9 lugares de primer nivel en San Miguel', 'Al 28 de febrero.', ['6 de 9', 'n']], ['Un distribuidor en Querétaro', 'Al 31 de marzo.', ['En proceso', 'n']]] }, docs: { cuenta: '1', filas: [['Reglas de comisión y del CRM', 'Vigente desde el 7 de diciembre.', '']], nota: 'Aquí aparece lo que Dirección comparte con el equipo.' } };

export function _ini_tel(t, x, pr, pc_, line = true) {
  return `<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: ${line ? '1px solid ' + RULE : '0'}`
    + `; background: transparent; color: ${INK}`
    + `; padding: 12px 0; display: block;"><span style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;"><span style="font-weight: 700; font-size: 15.5px;">`
    + `${t}</span><span class="num" style="font-weight: 700; white-space: nowrap;">${pr}</span></span><span style="display: block; margin: 7px 0 6px;">`
    + `${sbar(pc_, null, ACC, RULE, 6)}</span><span style="display: block; font-size: 14px; color: ${MUTED};">${x}</span></button>`;
}

export function estrategia_tel(d = ESTRATEGIA_TEL) {
  let L, body;
  const band_ = p_band([p_title('Plan'), p_tabs(d['pestanas'], d['pestana']), p_stats(d['banda'].map(([l, v, t, pct], i) => p_stat(l, v, t, pct, undefined, undefined, i === 0)).join(''))]);
  const PR = d['promos'];
  L = PR['filas'];
  body = p_top(d['buzon']) + band_ + p_sec('Promociones', PR['cuenta'] ? p_count(PR['cuenta']) : '', L.length ? L.map(([t, x, f, e, a], i) => ir(p_row(t, x, chip(e[0], e[1]), i < L.length - 1, f ? meta(f) : ''), a)).join('') : `<p style="color: ${MUTED};">${PR['vacio']}</p>`);
  const IN = d['iniciativas'];
  if (py.t(IN)) {
    L = IN['filas'];
    body += p_sec(IN['titulo'], p_count(IN['cuenta']), L.map(([t, x, pr, pc_], i) => _ini_tel(t, x, pr, pc_, i < L.length - 1)).join(''), 22);
  }
  const ME = d['metas'];
  if (py.t(ME)) {
    L = ME['filas'];
    body += p_sec('Metas', p_count(ME['cuenta']), L.map(([t, x, e], i) => p_row(t, x, chip(e[0], e[1]), i < L.length - 1)).join(''), 22);
  }
  const DO = d['docs'];
  if (py.t(DO)) {
    L = DO['filas'];
    body += p_sec('Documentos', DO['cuenta'] ? p_count(DO['cuenta']) : '', L.map(([t, x, a], i) => ir(p_row(t, x, '', i < L.length - 1), a)).join('') + (DO['nota'] ? `<p style="font-size: 13px; color: ${MUTED}; margin-top: 4px;">${DO['nota']}</p>` : ''), 22);
  }
  return [d['titulo'], body + p_foot(null)];
}

export const _PUNTOS_JL = [['Nube Baja pide propuesta de carta', 'Entregarla antes del viernes; Diane revisa los vinos.', 'Ya es tarea de José Luis · vie 18', []], ['3 cuentas pidieron en noviembre y no en diciembre', 'Café Arriero, Vinoteca Salto y Mercado 33: llamada esta semana.', '', [['Hacer tarea', true], ['Visto', false]]], ['Hotel Piedra Viva lleva 9 días vencido', 'Quedó de llevar muestras del Tempranillo Gran Reserva.', '', [['Hacer tarea', true], ['Visto', false]]]];

export const _DECIDIR = [['Daniel: la semana no quedó al día', '22 contactos de 30 y 3 cuentas vencidas al cierre del lunes. La regla le descuenta 5% de diciembre.', ['CRM', 'r'], [['Confirmar el 5%', true], ['Ver su CRM', false]], ''], ['Lista de precios 2027', 'Compromiso de Dirección en el plan. Era para el 15 de diciembre.', ['Vencido 1 día', 'r'], [['Hecho', true], ['Mover fecha', false]], ''], ['Reglas de custodia firmadas por cada vendedor', 'Compromiso de Dirección, con contador y abogado. Era para el 30 de noviembre.', ['Vencido 15 días', 'r'], [['Hecho', true], ['Mover fecha', false]], '']];

export const _VENCEN = [['Presupuesto 2027 por persona y plaza', 'Dirección', 'Hoy', 'a', ''], ['Lista de restaurantes de lujo', 'José Luis', 'Vie 18', 'n', ''], ['3 catas virtuales con vino enviado', 'Carlos', 'Vie 18', 'n', ''], ['Propuesta de cierres de inicio de año', 'Carlos', 'Sáb 19', 'n', ''], ['Separar en Zoho las muestras de CDMX', 'Dirección', 'Dom 20', 'n', '']];

export const _NUMEROS = [['Venta de noviembre y diciembre', '$550,900', '83% de $665,000 al 31 dic. El ritmo pide 78%.', 83, 78, null], ['Registro al corriente', '2 de 3', 'Meta: 3 de 3 al 31 dic. Falta Daniel.', null, null, 'a'], ['Vencido de más de 90 días', '$186,000', 'Meta: menos de $100,000. Hace un mes: $243,300.', null, null, 'r'], ['Distribuidores nuevos con pedido', '1 de 3', 'Meta al 31 ene. Lo actualizas tú.', 33, null, null], ['San Miguel, lugares de primer nivel', '6 de 9', 'Meta al 28 feb. Lo actualizas tú.', 67, null, null]];

export const LUNES_COMP = { titulo: 'Revisión del lunes, etapa 0', buzon: 4, quien: 'Eric · Dirección', panel: '', pestanas: PT, semana: 'Semana del 7 al 13 dic', antes: true, despues: true, banda: _NUMEROS.map(([l, v, t, pct, pace, k]) => _s(l, v, t, pct, pace, k)), pasos: [['Los números', 0, ''], ['Para decidir', 3, 'r'], ['Persona por persona', 8, 'n'], ['Acuerdos y cierre', 3, 'n']], nota: 'Media hora. Spark la preparó el martes a las 7:30.', decidir: _DECIDIR, personas: { sub: 'Semana del 7 al 13 de diciembre', filas: [{ nombre: 'José Luis', zona: 'San Miguel, Bajío', k: '', puntos: '3 puntos', celdas: [['Contactos', '31 de 30', '', ''], ['CRM semanal', 'Al día', '2 de 2 en dic', 'g'], ['Calidad', '78', '', ''], ['Dic contra ritmo', '+$20,900', '', ''], ['Capacitaciones', '1 de 2', '', ''], ['Tareas', '1 vencida', '4 de 5 a tiempo', ''], ['Preguntas', '1', 'sin responder', '']], abierta: { calidad: ['Calidad 78:', 'notas claras; faltan siguientes pasos con fecha.', 'Corregir'], puntos: _PUNTOS_JL, enlaces: [['Ver sus tareas: 1 vencida, 5 esta semana', ''], ['Ver su semana', '']] } }, { nombre: 'Carlos', zona: 'CDMX, Monterrey', k: '', puntos: '2 puntos', abierta: null, celdas: [['Contactos', '34 de 30', '', ''], ['CRM semanal', 'Al día', '2 de 2 en dic', 'g'], ['Calidad', '84', '', ''], ['Dic contra ritmo', '+$18,800', '', ''], ['Capacitaciones', '2 de 2', '', ''], ['Tareas', '4 vencidas', '5 de 6 a tiempo', ''], ['Preguntas', '0', 'al corriente', '']] }, { nombre: 'Daniel', zona: 'Embajador, CDMX', k: '', puntos: '3 puntos', abierta: null, celdas: [['Contactos', '22 de 30', '', ''], ['CRM semanal', 'No al día', '1 de 2 en dic', 'r'], ['Calidad', '61', '', ''], ['Ópalo contra 2025', '−2%', '', ''], ['Capacitaciones', '0 de 2', '', ''], ['Tareas', '0 vencidas', 'sin tareas en dic', ''], ['Preguntas', '0', 'al corriente', '']] }] }, acuerdos: { cuenta: '3', filas: [['Propuesta de carta para Nube Baja', 'José Luis', 'Vie 18', true, ''], ['Confirmar con Norvin la cata del 21 de enero', 'Carlos', 'Vie 18', false, ''], ['Lista de precios 2027 en Materiales', 'Eric', 'Jue 17', true, '']], campo: 'Qué, quién y para cuándo', agregar: 'Agregar', cerrar: 'Cerrar la junta y mandar el resumen', nota: 'Cada acuerdo queda como tarea de su dueño. El resumen les llega por correo.', vacio: '' }, vencen: { cuenta: '5', filas: _VENCEN, enlace: ['Abrir el plan de 90 días', ''], vacio: '' } };

export const _NUM = 'class="num" style="width: 24px; height: 24px; border-radius: 50%; border: 1.5px solid ' + INK + '; font-size: 13px; font-weight: 700; display: grid; place-items: center;';

export function _sbtns(B) {
  return B.map(([t, on]) => sbtn(t, on)).join('');
}

export function _semana(d) {
  let a;
  if (!d['antes'] && !d['despues']) {
    return `<span style="color: ${BANDMUTED}; font-size: 14.5px;">${d['semana']}</span>`;
  }
  a = arrows(d['semana']);
  if (!d['antes']) {
    a = a.replace('aria-label="Anterior" style="', () => 'aria-label="Anterior" disabled style="opacity: .35; ');
  }
  if (!d['despues']) {
    a = a.replace('aria-label="Siguiente" style="', () => 'aria-label="Siguiente" disabled style="opacity: .35; ');
  }
  return a;
}

export function lunes_comp(d = LUNES_COMP) {
  let acuerdos, ags, cis, decide, vencen;
  const b = band('Revisión del lunes', d['pestanas'], 'Revisión del lunes', _stats(d['banda']), _semana(d));
  const S = d['pasos'];
  const steps = S.map(([t, n, k], i) => `<a href="#" style="display: inline-flex; align-items: center; gap: 8px; min-height: 40px; color: ${INK}; text-decoration: none;"><span ${_NUM}">`
    + `${i + 1}</span><span style="font-weight: 650; white-space: nowrap;">${t}</span>${n ? chip(String(n), k) : ''}</a>` + ((i < S.length - 1) ? `<span style="width: 22px; height: 1px; background: ${FIELD}; margin: 0 12px;"></span>` : '')).join('');
  const agenda = `<div style="display: flex; flex-wrap: wrap; gap: 6px 16px; align-items: center; justify-content: space-between; margin-bottom: 16px;"><div style="display: flex; flex-wrap: wrap; align-items: center;">`
    + `${steps}</div><span style="font-size: 13.5px; color: ${MUTED};">${d['nota']}</span></div>`;
  const DE = d['decidir'];
  decide = '';
  if (DE.length) {
    decide = `<section style="border: 1px solid ${REDL}; background: ${REDT}`
    + `; border-radius: 14px; padding: 14px 18px 4px;"><h2 style="font-size: 17px; font-weight: 700; display: flex; gap: 8px; align-items: center;">Para decidir `
    + `${chip(String(DE.length), 'r')}</h2>` + DE.map(([t, x, g, B, c]) => `<div${_dk(c)} style="display: flex; gap: 14px; align-items: center; padding: 12px 0; border-bottom: 1px solid ${REDL}`
    + `; flex-wrap: wrap;"><div style="flex: 1 1 320px; min-width: 0;"><p style="font-weight: 700; display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">`
    + `${t} ${chip(g[0], g[1])}</p><p style="font-size: 14px; color: ${MUTED};">${x}</p></div><div style="display: flex; gap: 6px; flex-wrap: wrap;">`
    + `${_sbtns(B)}</div></div>`).join('') + '</section>';
  }
  function mcell(k, v, x, tono) {
    v = tono ? chip(v, tono) : v;
    const sub = x ? `<p style="font-size: 12.5px; color: ${MUTED}; margin-top: 2px; line-height: 1.25; font-variation-settings: 'wdth' 88;">${x}</p>` : '';
    return `<div style="min-width: 0;"><p style="font-size: 12.5px; color: ${MUTED}; font-weight: 600; white-space: nowrap; font-variation-settings: 'wdth' 88;">`
    + `${k}</p><p style="font-size: 15px; font-weight: 700; margin-top: 2px; white-space: nowrap;">${v}</p>${sub}</div>`;
  }
  function point(i, t, x, hecho, B) {
    const act = hecho ? chip(hecho, 'g') : _sbtns(B);
    return `<li style="display: flex; gap: 12px; align-items: center; padding: 11px 0; border-bottom: 1px solid ${RULE}; flex-wrap: wrap;"><span ${_NUM}`
    + ` flex: none;">${i}</span><div style="flex: 1 1 300px; min-width: 0;"><p style="font-weight: 700;">${t}</p><p style="font-size: 14px; color: ${MUTED}`
    + `;">${x}</p></div><div style="display: flex; gap: 6px; flex-wrap: wrap;">${act}</div></li>`;
  }
  function persona(P) {
    let Q, cal, dentro;
    const A = P['abierta'];
    const C = P['celdas'];
    const cols = (C.length === 7) ? '0.85fr 1.05fr 0.6fr 1.05fr 0.95fr 0.95fr 0.85fr' : py.mul(['1fr'], C.length).join(' ');
    const head = `<div style="display: flex; flex-wrap: wrap; gap: 12px 18px; align-items: flex-start; padding: 14px 18px; `
    + `${py.t(A) ? 'border-bottom: 1px solid ' + RULE + ';' : ''}"><div style="flex: 0 0 118px;"><p style="font-weight: 700; font-size: 16.5px;">`
    + `${P['nombre']}</p><p style="font-size: 13px; color: ${MUTED};">${P['zona']}`
    + `</p></div><div style="flex: 1 1 540px; display: grid; grid-template-columns: ${cols}; gap: 10px;">`
    + `${C.map(([k, v, x, tono]) => mcell(k, v, x, tono)).join('')}</div>` + (P['puntos'] ? `<button type="button" aria-expanded="${py.t(A) ? 'true' : 'false'}" style="min-height: 40px; padding: 0 10px; border: 1px solid ${FIELD}`
    + `; border-radius: 8px; background: transparent; color: ${INK}`
    + `; font-weight: 650; font-size: 14px; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;">${P['puntos']}`
    + `${ic(!py.t(A) ? 'down' : 'x', 16)}</button>` : '') + '</div>';
    dentro = '';
    if (py.t(A)) {
      Q = A['calidad'];
      cal = py.t(Q) ? `<p style="font-size: 14px; color: ${MUTED}; padding: 8px 0 2px;"><b style="color: ${INK};">${Q[0]}</b> ${Q[1]}` + (Q[2] ? ` <a href="#">${Q[2]}</a>` : '') + '</p>' : '';
      dentro = `<div style="padding: 6px 18px 14px;">${cal}<ol style="list-style: none; padding: 0;">` + A['puntos'].map(([t, x, h_, B], i) => point(i + 1, t, x, h_, B)).join('') + `</ol><div style="display: flex; gap: 4px 18px; flex-wrap: wrap;">${A['enlaces'].map(([t, a]) => ir(lnk(t), a)).join('')}</div></div>`;
    }
    return `<div${_dk(P['k'])} style="border: 1px solid ${RULE}; border-radius: 14px; background: ${CARD}; margin-top: 12px;">` + head + dentro + '</div>';
  }
  const PE = d['personas'];
  const personas = PE['filas'].length ? `<section style="margin-top: 26px;">${sec_h('Persona por persona', mut(PE['sub']))}` + PE['filas'].map((P) => persona(P)).join('') + '</section>' : '';
  const AC = d['acuerdos'];
  acuerdos = '';
  if (py.t(AC)) {
    ags = AC['filas'].map(([t, w, due, alta, a]) => ir(`<li style="display: flex; gap: 10px; align-items: flex-start; padding: 10px 0; border-bottom: 1px solid ${RULE}`
    + `;"><span style="width: 22px; height: 22px; border-radius: 50%; border: 2px solid ${alta ? ACC : '#8d877b'}`
    + `; flex: none; margin-top: 1px;"></span><div style="flex: 1; min-width: 0;"><p style="font-weight: 650;">${t}`
    + `</p><div style="display: flex; gap: 6px; flex-wrap: wrap; margin-top: 5px;">${chip(w, 'n')}${chip(due, 'n')}${alta ? chip('Alta', 'acc') : ''}`
    + `</div></div></li>`, a)).join('');
    acuerdos = card(h2((AC['titulo'] ?? null) || 'Acuerdos de esta junta', `<span class="num" style="font-size: 14px; color: #655f56;">${AC['cuenta']}</span>`) + (AC['filas'].length ? `<ul style="list-style: none; padding: 0; margin-top: -10px;">${ags}</ul>` : `<p style="color: ${MUTED}; margin-top: -8px;">${AC['vacio']}</p>`) + (AC['campo'] ? `<label style="display: flex; align-items: center; gap: 8px; min-height: 44px; border: 1px solid ${FIELD}`
    + `; border-radius: 10px; padding: 0 6px 0 12px; color: ${MUTED};"><span style="flex: 1;">${AC['campo']}</span>${sbtn(AC['agregar'])}</label>` : AC['agregar'] ? `<div style="display: flex;">${btn(AC['agregar'], 'plus', 'sec', true)}</div>` : '') + (AC['cerrar'] ? `<div style="display: flex;">${btn(AC['cerrar'], 'check', 'pri', true)}</div>` : '') + (AC['nota'] ? `<p style="font-size: 13px; color: ${MUTED};">${AC['nota']}</p>` : ''));
  }
  const VE = d['vencen'];
  vencen = '';
  if (py.t(VE)) {
    cis = VE['filas'].map(([t, w, x, k, a]) => ir(`<li style="display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid ${RULE}`
    + `;"><div><p style="font-weight: 650;">${t}</p><p style="font-size: 13.5px; color: ${MUTED};">${w}</p></div>${chip(x, k)}</li>`, a)).join('');
    vencen = `<section style="margin-top: 22px;">`
    + `${sec_h('Vencen esta semana en el plan', '<span class=&quot;num&quot; style=&quot;font-size: 14px; color: #655f56;&quot;>' + VE['cuenta'] + '</span>')}` + (VE['filas'].length ? `<ul style="list-style: none; padding: 0;">${cis}</ul>` : `<p style="color: ${MUTED};">${VE['vacio']}</p>`) + (py.t(VE['enlace']) ? ir(lnk(VE['enlace'][0]), VE['enlace'][1]) : '') + '</section>';
  }
  const arriba = (d['arriba'] ?? null) ? `<div style="margin-bottom: 26px;">${(d['arriba'] ?? null)}</div>` : '';
  return pg(d['titulo'], 'Plan', b, agenda + split(arriba + decide + personas, d['panel'] ? d['panel'] : acuerdos + vencen), d['buzon'], d['quien']);
}

export const LUNES_TEL = { titulo: 'Revisión del lunes en teléfono, etapa 0', buzon: 4, pestanas: PT_DIR, semana: 'Semana del 7 al 13 de diciembre', antes: true, despues: true, banda: _NUMEROS, pista: 'Media hora. Spark la preparó el martes a las 7:30. Arriba, los cinco números del plan.', decidir: _DECIDIR, personas: { cuenta: '8 puntos', filas: [{ nombre: 'José Luis', zona: 'San Miguel, Bajío', k: '', puntos: '3 puntos', resumen: '', abierta: { datos: [['Contactos', '31 de 30', '', ''], ['CRM semanal', 'Al día', '2 de 2 en dic', 'g'], ['Calidad', '78', 'faltan siguientes pasos con fecha', ''], ['Diciembre contra el ritmo', '+$20,900', '', ''], ['Capacitaciones', '1 de 2', '', ''], ['Tareas', '1 vencida', '4 de 5 a tiempo', ''], ['Preguntas tuyas', '1', 'sin responder', '']], puntos: _PUNTOS_JL } }, { nombre: 'Carlos', zona: 'CDMX, Monterrey', k: '', puntos: '2 puntos', resumen: 'Contactos 34 de 30 · CRM al día · 4 tareas vencidas · +$18,800 contra el ritmo', abierta: null }, { nombre: 'Daniel', zona: 'Embajador, CDMX', k: '', puntos: '3 puntos', resumen: 'Contactos 22 de 30 · CRM no al día · Ópalo −2% contra 2025', abierta: null }] }, acuerdos: { cuenta: '3', filas: [['Propuesta de carta para Nube Baja', 'José Luis', 'Vie 18', 'Alta', ''], ['Confirmar con Norvin la cata del 21 de enero', 'Carlos', 'Vie 18', 'Normal', ''], ['Lista de precios 2027 en Materiales', 'Eric', 'Jue 17', 'Alta', '']], campo: 'Qué, quién y para cuándo', agregar: 'Agregar', cerrar: 'Cerrar la junta y mandar el resumen', nota: 'Cada acuerdo queda como tarea de su dueño. El resumen les llega por correo.', vacio: '' }, vencen: { cuenta: '5', filas: _VENCEN, enlace: ['Abrir el plan de 90 días', ''], vacio: '' } };

export function lunes_tel(d = LUNES_TEL) {
  let L, acuerdos, decide, vencen;
  const band_ = p_band([p_title('Revisión del lunes', d['semana'], flechas(d['antes'], d['despues'])), p_tabs(d['pestanas'], 'Lunes'), p_stats(d['banda'].map(([l, v, t, pct, pace, k], i) => p_stat(l, v, t, pct, pace, k, i === 0)).join(''))]);
  const DE = d['decidir'];
  decide = '';
  if (DE.length) {
    decide = `<section style="margin: 16px 16px 0; border: 1px solid ${REDL}; background: ${REDT}`
    + `; border-radius: 12px; padding: 10px 14px 2px;"><h2 style="font-size: 16px; font-weight: 700; display: flex; align-items: center; gap: 8px;">Para decidir `
    + `${chip(String(DE.length), 'r')}</h2>` + DE.map(([t, x, g, B, c], i) => `<div${_dk(c)} style="padding: 12px 0; border-bottom: ${(i < DE.length - 1) ? '1px solid ' + REDL : '0'}`
    + `;"><p style="font-weight: 700; display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">${t} ${chip(g[0], g[1])}`
    + `</p><p style="font-size: 14px; color: ${MUTED}; margin-top: 2px;">${x}</p><div style="display: grid; grid-template-columns: `
    + `${py.mul(['1fr'], B.length).join(' ')}; gap: 8px; margin-top: 10px;">${B.map(([bt, on]) => btn(bt, null, on ? 'pri' : 'sec', true)).join('')}`
    + `</div></div>`).join('') + '</section>';
  }
  function point(i, t, x, hecho, B, line) {
    const act = hecho ? `<div style="margin-top: 8px;">${chip(hecho, 'g')}</div>` : B.length ? `<div style="display: grid; grid-template-columns: ${py.mul(['1fr'], B.length).join(' ')}; gap: 8px; margin-top: 10px;">`
    + `${B.map(([bt, on]) => btn(bt, null, on ? 'pri' : 'sec', true)).join('')}</div>` : '';
    return `<li style="display: flex; gap: 10px; align-items: flex-start; padding: 12px 0; border-bottom: ${line ? '1px solid ' + RULE : '0'};"><span ${_NUM}`
    + ` flex: none;">${i}</span><div style="flex: 1; min-width: 0;"><p style="font-weight: 700;">${t}</p><p style="font-size: 14px; color: ${MUTED};">${x}`
    + `</p>${act}</div></li>`;
  }
  function persona(P) {
    let Q, dentro;
    const A = P['abierta'];
    const head = `<div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;"><div style="min-width: 0;"><p style="font-weight: 700; font-size: 16px;">`
    + `${P['nombre']}</p><p style="font-size: 13px; color: ${MUTED};">${P['zona']}</p></div><button type="button" aria-expanded="`
    + `${py.t(A) ? 'true' : 'false'}" style="min-height: 44px; padding: 0 12px; border: 1px solid ${FIELD}`
    + `; border-radius: 10px; background: transparent; color: ${INK}`
    + `; font-weight: 650; font-size: 14.5px; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;">${P['puntos']}`
    + `${ic(py.t(A) ? 'x' : 'down', 16)}</button></div>`;
    const s_ = P['resumen'] ? `<p style="font-size: 14px; color: ${MUTED}; margin-top: 8px;">${P['resumen']}</p>` : '';
    dentro = '';
    if (py.t(A)) {
      Q = A['puntos'];
      dentro = '<div style="margin-top: 6px;">' + A['datos'].map(([k, v, x, tono]) => p_kv(k, tono ? chip(v, tono) : v, x)).join('') + '<ol style="list-style: none; padding: 0; margin: 0;">' + Q.map(([t, x, h_, B], i) => point(i + 1, t, x, h_, B, i < Q.length - 1)).join('') + '</ol></div>';
    }
    return `<div${_dk(P['k'])} style="border: 1px solid ${RULE}; border-radius: 12px; background: ${CARD}; padding: 12px 14px; margin-top: 10px;">${head}${s_}`
    + `${dentro}</div>`;
  }
  const PE = d['personas'];
  const personas = PE['filas'].length ? p_sec('Persona por persona', PE['cuenta'] ? p_count(PE['cuenta']) : '', PE['filas'].map((P) => persona(P)).join(''), 22) : '';
  const AC = d['acuerdos'];
  acuerdos = '';
  if (py.t(AC)) {
    L = AC['filas'];
    acuerdos = p_sec((AC['titulo'] ?? null) || 'Acuerdos de esta junta', p_count(AC['cuenta']), (L.length ? L.map(([t, w, due, pr, c], i) => p_check(t, w, due, 'n', pr, undefined, i < L.length - 1, undefined, c)).join('') : `<p style="color: ${MUTED};">${AC['vacio']}</p>`) + (AC['campo'] ? `<label for="ac" style="display: block; font-size: 14px; font-weight: 700; margin: 12px 0 8px;">Acuerdo nuevo</label><div style="display: flex; gap: 8px;"><input id="ac" placeholder="`
    + `${AC['campo']}" style="flex: 1; min-width: 0; min-height: 46px; border: 1px solid ${FIELD}; border-radius: 10px; background: ${GROUND}`
    + `; padding: 0 12px; font: inherit; color: ${INK};">${btn(AC['agregar'], null, 'sec')}</div>` : AC['agregar'] ? `<div style="display: flex; margin-top: 12px;">${btn(AC['agregar'], 'plus', 'sec', true, 48)}</div>` : '') + (AC['cerrar'] ? `<div style="display: flex; margin-top: 14px;">${btn(AC['cerrar'], 'check', 'pri', true, 52)}</div>` : '') + (AC['nota'] ? `<p style="font-size: 13px; color: ${MUTED}; text-align: center; margin-top: 8px;">${AC['nota']}</p>` : ''), 22);
  }
  const VE = d['vencen'];
  vencen = '';
  if (py.t(VE)) {
    L = VE['filas'];
    vencen = p_sec('Vencen esta semana en el plan', p_count(VE['cuenta']), (L.length ? L.map(([t, w, x, k, a], i) => ir(p_row(t, w, chip(x, k), i < L.length - 1), a)).join('') : `<p style="color: ${MUTED};">${VE['vacio']}</p>`) + (py.t(VE['enlace']) ? ir(p_link(VE['enlace'][0]), VE['enlace'][1]) : ''), 22);
  }
  const body = p_top(d['buzon']) + band_ + p_hint(d['pista']) + ((d['arriba'] ?? null) || '') + decide + personas + acuerdos + vencen + p_foot(null);
  return [d['titulo'], body];
}

export const FICHA_TEL = { titulo: 'Compromiso', antes: 'Dirección · Plan de 90 días', nombre: 'Lista de precios 2027', sub: '', guardado: '', error: '', etiquetas: [['Vencido 1 día', 'r']], botones: [['Marcar hecho', 'check', 'pri'], ['Cambiar fecha', 'cal', 'sec']], celdas: [], datos: [['Se mide', 'Publicada en Materiales, con precio por canal.'], ['Para cuándo', '<b>Vencido 1 día</b>: era para el 15 dic']], nota: null, enlaces: [['Editar', ''], ['Ocultar al equipo', ''], ['Quitar', '']] };

export function ficha_tel(d = FICHA_TEL) {
  const B = d['botones'];
  const av = _aviso(d);
  const C = d['celdas'];
  const N = d['nota'];
  const bot = B.map(([t, icono, k], i) => `<div style="display: flex;${i ? ' margin-top: 8px;' : ''}">${btn(t, icono, k, true, 48)}</div>`).join('');
  const inner = sheet_head(d['antes'], d['nombre'], d['sub']) + (d['etiquetas'].length ? `<div style="padding: 10px 16px 0; display: flex; gap: 6px; flex-wrap: wrap;">${d['etiquetas'].map(([t, k]) => chip(t, k)).join('')}</div>` : '') + (av ? `<div style="padding: 12px 16px 0;">${av}</div>` : '') + (bot ? `<div style="padding: 14px 16px 0;">${bot}</div>` : '') + (C.length ? `<div style="padding: 10px 16px 0;">${C.map(([l, v, x, k]) => k ? p_kv(l, v, x, undefined, _TONO_C[k]) : p_kv(l, v, x)).join('')}</div>` : '') + d['datos'].map(([k, v]) => `<div style="padding: 14px 16px 0;"><p style="font-size: 13px; font-weight: 700; color: ${MUTED};">${k}</p><p style="margin-top: 2px;">${v}</p></div>`).join('') + (py.t(N) ? `<div style="margin: 14px 16px 0; padding: 12px 14px; border-radius: 12px; background: ${GRNT};"><p style="font-size: 13px; font-weight: 700; color: `
    + `${GRN};">${N[0]}</p><p style="margin-top: 4px;">${N[1]}</p></div>` : '') + (d['enlaces'].length ? `<div style="margin-top: auto; padding: 14px 16px 18px; display: flex; gap: 0 18px; flex-wrap: wrap;">` + d['enlaces'].map(([t, a]) => ir(`<a href="#" style="display: inline-flex; align-items: center; min-height: 44px; color: ${MUTED}; font-weight: 650;">${t}</a>`, a)).join('') + '</div>' : '');
  return [d['titulo'], p_sheet(d['nombre'], inner)];
}
