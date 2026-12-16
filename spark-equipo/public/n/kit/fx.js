// Written by diseno/kit/convierte.py from diseno/kit/fx.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import { band, card, lnk, nm, split, table, tr, urg_block, urg_item } from './desk.js';
import { filt, hint, kvd, mut, num, nw, pg, sbtn, sec_h, t_item, tint_block } from './fd.js';
import { cap, cards3, gauge, lrow, pcard, phead } from './fd2.js';
import { AMBL, BR, CHEV, FIELD, GRNL, REDL, d_stat, p_band, p_bars, p_block, p_chips, p_count, p_foot, p_hero, p_hint, p_kv, p_link, p_row, p_sec, p_stat, p_stats, p_tabs, p_title, p_top, p_yr, sbar } from './fl.js';
import { meta } from './fp.js';
import { back, note_card, p_seg_dark, when } from './fq.js';
import { card_vacia } from './fs.js';
import { ir } from './fv.js';
import { ACC, ACCT, AMB, AMBT, BANDMUTED, BANDTXT, CARD, GRN, GRNT, GROUND, INK, MUTED, RED, REDT, ROSE, RULE, arrows, bar, btn, chip, h2, ic, status_tabs } from './lib.js';
import { head_card } from './r3.js';

export const VT6 = ['Ventas del mes', 'Semanas y meses', 'KPIs', 'Efectividad', 'Por confirmar · 2'];

export const VT4 = ['Ventas del mes', 'Semanas y meses', 'KPIs', 'Por confirmar'];

export const _TONO = { '': INK, g: GRN, a: AMB, r: RED };

export function flechas(antes = true, despues = true) {
  let a;
  if (!antes && !despues) {
    return '';
  }
  a = arrows('');
  if (!antes) {
    a = a.replace('aria-label="Anterior" style="', () => 'aria-label="Anterior" disabled style="opacity: .35; ');
  }
  if (!despues) {
    a = a.replace('aria-label="Siguiente" style="', () => 'aria-label="Siguiente" disabled style="opacity: .35; ');
  }
  return a;
}

export function _s(l, v, t, pct = null, pace = null, tono = null) {
  return { l: l, v: v, t: t, pct: pct, pace: pace, tono: tono };
}

export function _tarjetas(C) {
  if (!C.length) {
    return '';
  }
  return (C.length === 1) ? `<div style="max-width: 560px;">${cards3([...C])}</div>` : cards3([...C]);
}

export function _stats(B) {
  return B.map((s) => d_stat(s['l'], s['v'], s['t'], s['pct'], s['pace'], undefined, undefined, s['tono']));
}

export function _o(dia, cliente, orden, quien, fact, pago, total, a = '') {
  return { dia: dia, cliente: cliente, orden: orden, quien: quien, fact: fact, pago: pago, total: total, ir: a };
}

export const VENTAS_COMP = { titulo: 'Ventas del mes, final', buzon: 4, quien: 'Eric · Dirección', mes: 'Diciembre 2026', pestanas: VT6, antes: true, despues: true, banda: [_s('Vendido en diciembre', '$234,000', '69% de $340,000. Vamos $39,700 arriba del ritmo.', 69, 57), _s('Contra diciembre 2025', '+13%', 'A la misma fecha: $207,400.', undefined, undefined, 'g'), _s('Vendido en el año', '$3,000,900', '94% de $3,200,000. El ritmo pide 95%: faltan $53,400.', 94, 95), _s('Sin facturar', '$18,400', '2 pedidos. Facturado sin pagar: $83,500.'), _s('Por confirmar', '2 pedidos', '$28,600 que no cuentan todavía.', undefined, undefined, 'a')], personas: ['Equipo', 'José Luis', 'Carlos', 'Daniel', 'Tito · casa'], persona: 'Equipo', tarjetas: [{ nombre: 'José Luis', rol: 'San Miguel, Bajío, Querétaro', tag: ['Arriba del ritmo', 'g'], mes: ['Diciembre', '$112,300', '70% de $160,000', 70, 57, 'Va $20,900 arriba del ritmo del mes (la raya).', 'g'], celdas: [['Contra dic 2025', '+16%', 'g'], ['Órdenes', '9', ''], ['Clientes', '9', ''], ['Sin facturar', '$0', ''], ['Facturado sin pagar', '$22,300', ''], ['Por confirmar', '$28,600', 'a']], anio: ['Meta de ventas 2026', '$1,284,600', '95% de $1,350,000', 95, 95, 'Meta a la fecha: $1,281,400. Va $3,200 arriba.', 'g'] }, { nombre: 'Carlos', rol: 'CDMX, Monterrey, Caribe, Los Cabos', tag: ['Arriba del ritmo', 'g'], mes: ['Diciembre', '$121,700', '68% de $180,000', 68, 57, 'Va $18,800 arriba del ritmo del mes (la raya).', 'g'], celdas: [['Contra dic 2025', '+10%', 'g'], ['Órdenes', '14', ''], ['Clientes', '11', ''], ['Sin facturar', '$18,400', ''], ['Facturado sin pagar', '$61,200', ''], ['Por confirmar', '$0', '']], anio: ['Meta de ventas 2026', '$1,716,300', '93% de $1,850,000', 93, 96, 'Meta a la fecha: $1,772,900. Le faltan $56,600.', 'a'] }, { nombre: 'Tito · casa', rol: 'Las cuentas que llevan Eric y Diane. No entra en el total del equipo.', tag: ['Sin meta', 'n'], mes: ['Diciembre', '$34,400', '', null, null, '', ''], celdas: [['Contra dic 2025', '+6%', 'g'], ['Órdenes', '4', ''], ['Clientes', '4', ''], ['Sin facturar', '$0', ''], ['Facturado sin pagar', '$0', ''], ['Por confirmar', '$0', '']], anio: ['Año 2026', '$412,000', '', null, null, 'Con el importador de Texas: $148,000. En 2025, a la misma fecha: $388,700.', ''] }], ordenes: { nota: 'Antes de IEPS e IVA', filtros: [['Todas', 23, 'n'], ['Sin facturar', 2, 'a'], ['Sin pagar', 7, 'a'], ['Pagadas', 14, 'g']], filtro: 'Todas', pista: 'La más reciente primero. Una fila abre el pedido con sus vinos.', resto: 'Ver las 23', vacio: '', filas: [_o('15 dic', 'Rosa de Sal', 'SO-1204', 'José Luis', 'Facturada', 'Sin pagar', '$13,600'), _o('15 dic', 'Bistró Lumbre', 'SO-1203', 'Carlos', 'Sin facturar', '', '$16,900'), _o('14 dic', 'Cantina Los Arcos', 'SO-1201', 'José Luis', 'Facturada', 'Sin pagar', '$8,700'), _o('14 dic', 'Café Olivar', 'SO-1200', 'Carlos', 'Sin facturar', '', '$1,500'), _o('14 dic', 'Hostal Azul', 'SO-1199', 'Carlos', 'Facturada', 'Pagada', '$500'), _o('12 dic', 'Grupo Pinar Polanco', 'SO-1198', 'Carlos', 'Facturada', 'Sin pagar', '$27,400'), _o('11 dic', 'Hacienda Tres Cruces', 'SO-1196', 'José Luis', 'Facturada', 'Pagada', '$21,600'), _o('9 dic', 'Terraza Nopal', 'SO-1189', 'José Luis', 'Facturada', 'Pagada', '$7,900')] }, resolver: ['Por resolver', 8, [['2 pedidos por confirmar', '$28,600 a "Público en general", de José Luis. No cuentan hasta decir qué son.', 'Ventas', 'r', 'Ver', ''], ['Mesón Tula, Condesa · Carlos', 'Sin pedido este mes. Último: 2 nov, $9,700.', '44 días', 'a', 'Abrir', ''], ['Vinoteca Salto · José Luis', 'Sin pedido este mes. Último: 6 nov, $12,900.', '40 días', 'a', 'Abrir', ''], ['Café Arriero · José Luis', 'Sin pedido este mes. Último: 12 nov, $8,400.', '34 días', 'a', 'Abrir', '']], ['Ver las 6 cuentas sin pedido este mes', '']], calma: '', meses: { nota: 'Meta 2026: $3,200,000 · Meta 2027: $3,590,000', gente: ['José Luis', 'Carlos'], filas: [['Enero', false, [['$85,000', '$78,400', '92%', 'a'], ['$120,000', '$109,300', '91%', 'a']], ['$187,700', '92%', 'a']], ['Febrero', false, [['$90,000', '$96,200', '107%', 'g'], ['$130,000', '$124,800', '96%', 'a']], ['$221,000', '100%', 'g']], ['Marzo', false, [['$100,000', '$91,700', '92%', 'a'], ['$140,000', '$131,500', '94%', 'a']], ['$223,200', '93%', 'a']], ['Abril', false, [['$100,000', '$104,300', '104%', 'g'], ['$145,000', '$150,200', '104%', 'g']], ['$254,500', '104%', 'g']], ['Mayo', false, [['$105,000', '$99,800', '95%', 'a'], ['$150,000', '$139,600', '93%', 'a']], ['$239,400', '94%', 'a']], ['Junio', false, [['$100,000', '$88,600', '89%', 'r'], ['$145,000', '$128,400', '89%', 'r']], ['$217,000', '89%', 'r']], ['Julio', false, [['$105,000', '$112,900', '108%', 'g'], ['$150,000', '$147,900', '99%', 'a']], ['$260,800', '102%', 'g']], ['Agosto', false, [['$110,000', '$101,500', '92%', 'a'], ['$155,000', '$151,300', '98%', 'a']], ['$252,800', '95%', 'a']], ['Septiembre', false, [['$125,000', '$131,200', '105%', 'g'], ['$170,000', '$163,800', '96%', 'a']], ['$295,000', '100%', 'g']], ['Octubre', false, [['$130,000', '$127,400', '98%', 'a'], ['$180,000', '$171,200', '95%', 'a']], ['$298,600', '96%', 'a']], ['Noviembre', false, [['$140,000', '$140,300', '100%', 'g'], ['$185,000', '$176,600', '95%', 'a']], ['$316,900', '98%', 'a']], ['Diciembre, al 16', true, [['$160,000', '$112,300', '70%', 'n'], ['$180,000', '$121,700', '68%', 'n']], ['$234,000', '69%', 'n']]], anio: [[['$1,350,000', '$1,284,600', '95%', 'n'], ['$1,850,000', '$1,716,300', '93%', 'n']], ['$3,000,900', '94%', 'n']], pie: 'Vendido: pedidos de Zoho sin impuestos, sin muestras ni la cuenta de la casa. Verde: 100% o más. Ámbar: de 90 a 99%. Rojo: menos de 90%.' } };

export function _dinero(val, label, pct, pace, line, tono) {
  if (pct == null) {
    return `<div><span class="num" style="font-size: 30px; font-weight: 700; letter-spacing: -0.01em;">${val}</span>` + (line ? `<p style="font-size: 13.5px; color: ${MUTED}; margin-top: 6px;">${line}</p>` : '') + '</div>';
  }
  const col = { '': MUTED, g: GRN, a: AMB, r: RED }[tono];
  return `<div><div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;"><span class="num" style="font-size: 30px; font-weight: 700; letter-spacing: -0.01em;">`
    + `${val}</span><span style="font-size: 14px; color: ${MUTED};">${label}</span></div><div style="margin: 8px 0 6px;">`
    + `${sbar(pct, pace, ACC, RULE, 8, INK)}</div><p style="font-size: 13.5px; color: ${col}; font-weight: ${tono ? 650 : 400};">${line}</p></div>`;
}

export function _celdas(items) {
  return `<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px 14px; border-top: 1px solid ${RULE}; border-bottom: 1px solid `
    + `${RULE}; padding: 12px 0;">` + items.map(([k, v, c]) => `<div><p style="font-size: 12.5px; color: ${MUTED}; font-weight: 600; white-space: nowrap;">${k}`
    + `</p><p class="num" style="font-size: 16px; font-weight: 700; color: ${_TONO[c]};">${v}</p></div>`).join('') + '</div>';
}

export function _tarjeta(t) {
  const M = t['mes'];
  const A = t['anio'];
  return pcard(phead(t['nombre'], t['rol'], py.t(t['tag']) ? chip(t['tag'][0], t['tag'][1]) : '') + cap(M[0]) + _dinero(M[1], M[2], M[3], M[4], M[5], M[6]) + (t['celdas'].length ? _celdas(t['celdas']) : '') + cap(A[0]) + _dinero(A[1], A[2], A[3], A[4], A[5], A[6]));
}

export function _pc(p, k) {
  const col = { n: MUTED, g: GRN, a: AMB, r: RED }[k];
  return `<span class="num" style="color: ${col}; font-weight: 650;">${p}</span>`;
}

export function ventas_comp(d = VENTAS_COMP) {
  let al, fila, gh, grp, mes, n, rows, tbl;
  const b = band(d['mes'], d['pestanas'], 'Ventas del mes', _stats(d['banda']), flechas(d['antes'], d['despues']));
  const top = (d['personas'].length ? filt([status_tabs(d['personas'].map((n) => [n, '', 'n']), d['persona'])]) : '') + _tarjetas(d['tarjetas'].map((t) => _tarjeta(t)));
  const O = d['ordenes'];
  const alo = ['left', 'left', 'left', 'left', 'left', 'left', 'right'];
  const orows = O['filas'].map((o) => ir(tr([mut(nw(o['dia'])), nm(o['cliente']), mut(o['orden']), nw(o['quien']), (o['fact'] !== 'Facturada') ? chip(o['fact'], 'a') : mut(o['fact']), o['pago'] ? chip(o['pago'], (o['pago'] === 'Pagada') ? 'g' : 'a') : mut('Falta la factura'), num(o['total'])], alo), o['ir']));
  const ords = `<section>${sec_h('Órdenes del mes', mut(O['nota']))}` + `<div style="margin-bottom: 10px;">${status_tabs(O['filtros'].map(([l, n, k]) => [l, n, k]), O['filtro'])}</div>` + hint(O['pista']) + (orows.length ? table(['Fecha', 'Cliente', 'Orden', 'Vendedor', 'Facturación', 'Pago', 'Total'], orows, alo) : `<p style="color: ${MUTED}; padding: 18px 0;">${O['vacio']}</p>`) + (O['resto'] ? lnk(O['resto']) : '') + '</section>';
  const R = d['resolver'];
  const res = py.t(R) ? urg_block(R[0], R[1], R[2].map(([t, s, tag, k, l, a]) => urg_item(t, s, chip(tag, k), l ? ir(lnk(l), a) : ''))) + (py.t(R[3]) ? ir(lnk(R[3][0]), R[3][1]) : '') : `<section style="border: 1px solid ${RULE}; background: ${CARD}`
    + `; border-radius: 14px; padding: 14px 18px;"><h2 style="font-size: 17px; font-weight: 700;">Por resolver</h2><p style="font-size: 14px; color: ${MUTED}`
    + `; margin-top: 4px;">${d['calma']}</p></section>`;
  const M = d['meses'];
  mes = '';
  if (py.t(M)) {
    n = M['gente'].length;
    al = [...['left'], ...py.mul(['right'], 3 * n + 2)];
    function fila(nombre, cur, P, E, negro = false) {
      let c;
      c = [(cur || negro) ? `<b>${nombre}</b>` : nombre];
      for (const [meta, vend, p, k] of P) {
        c.push(...[num(meta, negro), num(vend), _pc(p, k)]);
      }
      return tr([...c, ...[num(E[0]), _pc(E[1], E[2])]], al, cur);
    }
    rows = [...M['filas'].map(([m, cur, P, E]) => fila(m, cur, P, E)), ...[fila('Año', false, M['anio'][0], M['anio'][1], true)]];
    function gh(t, k) {
      return `<th colspan="${k}" style="padding: 0 12px 0 0;"><div style="margin-left: 36px; border-bottom: 2px solid ${INK}`
    + `; padding: 4px 0 5px; text-align: right; font-size: 14px; font-weight: 700;">${t}</div></th>`;
    }
    grp = '<tr><th></th>' + M['gente'].map((g) => gh(g, 3)).join('') + gh('Equipo', 2) + '</tr>';
    tbl = table([...[...['Mes'], ...py.mul(['Meta', 'Vendido', '%'], n)], ...['Vendido', '%']], rows, al).replace('<thead>', () => '<thead>' + grp);
    mes = `<section style="margin-top: 32px;">${sec_h('Mes por mes: meta contra vendido', mut(M['nota']))}${tbl}<p style="font-size: 13px; color: ${MUTED}`
    + `; margin-top: 8px;">${M['pie']}</p></section>`;
  }
  const body = top + `<div style="margin-top: 30px;">${split(ords, res)}</div>` + mes;
  return pg(d['titulo'], 'Ventas', b, body, d['buzon'], d['quien']);
}

export const VENTAS_TEL = { titulo: 'Ventas del mes del vendedor, etapa 0', buzon: 1, mes: 'Diciembre 2026', pestanas: VT4, antes: true, despues: true, personas: [], persona: '', heroe: ['Vendido al 16 de diciembre', '$112,300', '70% de tu meta de $160,000'], barra: [70, 57, 'La raya es el ritmo del mes: 57%', 'Meta'], banda: [['Contra el ritmo', '+$20,900', 'Si sigues así cierras en $197,000.', null, null, 'g'], ['Contra diciembre 2025', '+16%', 'A la misma fecha llevabas $96,800.', null, null, 'g'], ['Lo que viene en 4 semanas', '$131,200', 'Resurtidos de tus clientes, clientes nuevos y cobranza.', null, null, null], ['El equipo en diciembre', '$234,000', '69% de la meta de $340,000. Va $39,700 arriba del ritmo.', 69, 57, null]], detalle: [['Órdenes', '9', 'de 9 clientes'], ['Sin facturar', '$0', ''], ['Facturado sin pagar', '$22,300', '2 facturas']], resolver: ['Por resolver', 4, [['2 pedidos por confirmar', '$28,600 a "Público en general". No cuentan como venta hasta que digas qué son.', 'Decir qué son', 'r', ''], ['Café Arriero', 'Sin pedido este mes. Último 12 nov · $8,400', '34 días', 'a', ''], ['Vinoteca Salto', 'Sin pedido este mes. Último 6 nov · $12,900', '40 días', 'a', ''], ['Mercado 33', 'Sin pedido este mes. Último 28 oct · $5,600', '49 días', 'a', '']]], plan: ['Meta de ventas 2026', 'Mes por mes', '$1,284,600', 95, 95, [['Meta a la fecha', '$1,281,400', 'Vas $3,200 arriba.', 'g'], ['Meta del año', '$1,350,000', 'Llevas 95%.', ''], ['Meta 2027', '$1,550,000', '+21% sobre 2026', '']]], semanas: { filas: [['1 al 6 dic', 49200], ['7 al 13 dic', 40800], ['14 al 16 dic', 22300]], tope: 49200 }, ordenes: { cuenta: '9 · sin IVA, de Zoho', resto: 'Ver las 9', vacio: '', filas: [['15 dic', 'Rosa de Sal', 'SO-1204 · facturada, sin pagar', '$13,600', ''], ['14 dic', 'Cantina Los Arcos', 'SO-1201 · facturada, sin pagar', '$8,700', ''], ['11 dic', 'Hacienda Tres Cruces', 'SO-1196 · pagada', '$21,600', ''], ['9 dic', 'Terraza Nopal', 'SO-1189 · pagada', '$7,900', ''], ['8 dic', 'Casa Olmo', 'SO-1185 · pagada', '$11,300', '']] } };

export function _gente(d) {
  return d['personas'].length ? p_chips(d['personas'].map((n) => [n, '', MUTED]), d['persona']) : '';
}

export function ventas_tel(d = VENTAS_TEL) {
  const H = d['heroe'];
  const B = d['barra'];
  const barra = py.t(B) ? `<div>${sbar(B[0], B[1], ROSE, BR, 8, BANDTXT)}<p style="display: flex; justify-content: space-between; font-size: 13px; color: ${BANDMUTED}`
    + `; margin-top: 6px;"><span>${B[2]}</span><span>${B[3]}</span></p></div>` : '';
  const band = p_band([p_title(d['mes'], undefined, flechas(d['antes'], d['despues'])), p_tabs(d['pestanas'], 'Ventas del mes'), p_hero(H[0], H[1], H[2]), barra, p_stats(d['banda'].map(([l, v, t, pct, pace, k]) => p_stat(l, v, t, pct, pace, k)).join(''), false)]);
  const D_ = d['detalle'];
  const det = D_.length ? '<section style="padding: 14px 16px 0;"><div>' + D_.map(([k, v, s], i) => p_kv(k, v, s, i < D_.length - 1)).join('') + '</div></section>' : '';
  const R = d['resolver'];
  const res = py.t(R) ? p_block(R[0], R[1], R[2].map(([t, s, tag, k, a], i) => ir(p_row(t, s, chip(tag, k), i < R[2].length - 1, undefined, AMBL), a)).join(''), 'a') : '';
  const P = d['plan'];
  const plan = py.t(P) ? p_sec(P[0], P[1] ? p_link(P[1]) : '', `<div style="padding: 2px 0 4px;"><div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;"><span style="font-size: 14px; color: `
    + `${MUTED};">Vendido en el año</span><span class="num" style="font-weight: 700; font-size: 17px;">${P[2]}</span></div><div style="margin: 8px 0 6px;">`
    + `${sbar(P[3], P[4], ACC, RULE, 8, INK)}</div></div>` + `<div style="border-top: 1px solid ${RULE}; margin-top: 6px;">` + P[5].map(([k, v, s, t], i) => p_kv(k, v, s, i < P[5].length - 1, { '': MUTED, g: GRN, a: AMB, r: RED }[t])).join('') + '</div>') : '';
  const S = d['semanas'];
  const sem = S['filas'].length ? p_sec('Por semana', '', p_bars(S['filas'].map(([a, v]) => [a, v]), S['tope'], '${:,}', 96, 70)) : '';
  const O = d['ordenes'];
  const ped = p_sec('Órdenes del mes', p_count(O['cuenta']), (O['filas'].length ? O['filas'].map(([f, n, st, v, a]) => ir(`<button type="button" style="width: 100%; border: 0; border-bottom: 1px solid ${RULE}; background: transparent; color: ${INK}`
    + `; min-height: 56px; display: flex; align-items: center; gap: 12px; text-align: left; padding: 6px 0;"><span class="num" style="width: 48px; font-size: 13px; color: `
    + `${MUTED}; font-weight: 650;">${f}</span><span style="flex: 1; min-width: 0;"><span style="display: block; font-weight: 600;">${n}`
    + `</span><span style="display: block; font-size: 13px; color: ${MUTED};">${st}</span></span><span class="num" style="font-weight: 650;">${v}`
    + `</span></button>`, a)).join('') : `<p style="color: ${MUTED}; padding: 10px 0 4px;">${O['vacio']}</p>`) + (O['resto'] ? p_link(O['resto']) : ''));
  const body = p_top(d['buzon']) + band + _gente(d) + det + res + plan + sem + ped + p_foot('Ventas');
  return [d['titulo'], body];
}

export const W16 = { 'José Luis': [8, 20, 15, 12, 13, 26, 11, 18, 14, 21, 23, 27, 29, 28, 31, 14], Carlos: [7, 10, 7, 8, 6, 15, 12, 14, 13, 13, 22, 26, 30, 33, 34, 19], Daniel: [16, 20, 18, 15, 21, 18, 15, 20, 19, 22, 18, 21, 20, 24, 22, 9] };

export const M16 = ['sep', '', '', '', '', 'oct', '', '', '', 'nov', '', '', '', 'dic', '', ''];

export function _p(nombre, rol, tag, pct, grande, caja, filas, tend, valores) {
  return { nombre: nombre, rol: rol, tag: tag, pct: pct, grande: grande, caja: caja, filas: filas, tend: tend, valores: valores };
}

export const SEMANAS_COMP = { titulo: 'Semanas y meses, final', buzon: 4, quien: 'Eric · Dirección', cuando: 'Semana del 14 al 20 de diciembre', pestanas: VT6, periodo: 'Semana', antes: true, despues: true, banda: [_s('Contactos del equipo', '42 <span style="font-size: 17px; color: #c9c4b7;">de 90</span>', 'Al miércoles el ritmo pide 54. La semana pasada cerró en 87.', 47, 60), _s('Por persona al día', '4.7', 'La meta es 6. La semana pasada: 5.8.', undefined, undefined, 'a'), _s('Vendido en la semana', '$41,200', '5 órdenes. La semana pasada: $92,000 en 9.'), _s('Trabajo registrado', '22 h de 72 h', 'Estimado: visita 1 h, llamada 10 min, mensaje 5 min.')], personas: ['Equipo', 'José Luis', 'Carlos', 'Daniel', 'Tito · casa'], persona: 'Equipo', bajo: 'contactos al miércoles', tope: 40, tendencia: 'Tendencia, 16 semanas', tarjetas: [_p('José Luis', 'San Miguel, Bajío, Querétaro', ['Regular · en curso', 'a'], 78, '14 de 18', ['4.7 contactos al día en 3 días hábiles. La meta es 6.', 'Trabajo registrado: unas 6 h de 24 h.'], [['Ventas de la semana', '$22,300 · 2 órd.'], ['Cuentas distintas', '11'], ['Visitas en persona', '5'], ['Llamadas', '3'], ['Mensajes (WhatsApp, correo)', '6'], ['Prospección', '2'], ['Catas, capacitaciones, eventos', '1'], ['Cobranza', '1']], [['Subiendo', 'g'], 'De 19 a 29 por semana: las últimas 4 completas contra las 4 anteriores.'], W16['José Luis']), _p('Carlos', 'CDMX, Monterrey', ['Productiva · en curso', 'g'], 100, '19 de 18', ['6.3 contactos al día en 3 días hábiles. La meta es 6.', 'Trabajo registrado: unas 9 h de 24 h.'], [['Ventas de la semana', '$18,900 · 3 órd.'], ['Cuentas distintas', '15'], ['Visitas en persona', '8'], ['Llamadas', '5'], ['Mensajes (WhatsApp, correo)', '6'], ['Prospección', '4'], ['Catas, capacitaciones, eventos', '2'], ['Cobranza', '2']], [['Subiendo', 'g'], 'De 16 a 31 por semana: las últimas 4 completas contra las 4 anteriores.'], W16['Carlos']), _p('Daniel', 'Embajador en CDMX', ['Floja · en curso', 'r'], 50, '9 de 18', ['3 contactos al día en 3 días hábiles. La meta es 6.', 'Trabajo registrado: unas 6 h de 24 h.'], [['Ventas de la semana', 'No lleva venta directa'], ['Cuentas distintas', '8'], ['Visitas en persona', '6'], ['Llamadas', '1'], ['Mensajes (WhatsApp, correo)', '2'], ['Prospección', '1'], ['Catas, capacitaciones, eventos', '2'], ['Cobranza', '0']], [['Estable', 'n'], 'De 20 a 22 por semana: las últimas 4 completas contra las 4 anteriores.'], W16['Daniel'])], semaforo: { nota: 'Verde: 30 o más. Ámbar: de 15 a 29. Rojo: menos de 15. La última va en curso.', meses: M16, filas: ['José Luis', 'Carlos', 'Daniel'].map((n) => [n, W16[n]]), actual: 15, verde: 30, ambar: 15, enCurso: -1, verdeHoy: 30, ambarHoy: 15 }, contactos: { cuenta: '42 esta semana', resto: 'Ver los 42', vacio: '', filas: [['16 dic', 'Carlos', 'Norvin, Monterrey', 'Acepta la cata para restaurantes en enero; propone el 21.', 'Prospección', 'Llamada', '10 min', ''], ['15 dic', 'José Luis', 'Rosa de Sal', 'Hicieron pedido de $13,600. Quieren capacitación en enero.', 'Seguimiento', 'Presencial', '1 h', ''], ['15 dic', 'Carlos', 'Bistró Lumbre', 'Quieren el Chenin Blanc por copa desde enero.', 'Cata / prueba de vino', 'Presencial', '1 h', ''], ['15 dic', 'Daniel', 'Pulquería Lirio', 'Le gustó el Rosado; manda pedido la próxima semana.', 'Seguimiento', 'WhatsApp', '5 min', ''], ['14 dic', 'José Luis', 'Cantina Los Arcos', 'Pidieron Rosado para Navidad; falta confirmar cajas.', 'Seguimiento', 'Presencial', '1 h', '']] }, vendido: { cuenta: '5 órdenes · $41,200', vacio: '', resto: '', filas: [['15 dic · Rosa de Sal · José Luis', '$13,600'], ['15 dic · Bistró Lumbre · Carlos', '$16,900'], ['14 dic · Cantina Los Arcos · José Luis', '$8,700'], ['14 dic · Café Olivar · Carlos', '$1,500'], ['14 dic · Hostal Azul · Carlos', '$500']] } };

export function chispa(vals, w = 300, h = 72, top = 40, verde = 30, ambar = 15, que = 'Contactos por semana, 16 semanas') {
  const n = vals.length;
  const sx = (w - 8) / Math.max(1, n - 1);
  function y(v) {
    return h - 5 - Math.min(v, top) / top * (h - 10);
  }
  const pts = vals.map((v, i) => `${py.fixed(4 + i * sx, 1)},${py.fixed(y(v), 1)}`).join(' ');
  function bnd(a, c, col) {
    return `<rect x="0" y="${py.fixed(y(c), 1)}" width="${w}" height="${py.fixed(y(a) - y(c), 1)}" fill="${col}"></rect>`;
  }
  return `<svg viewBox="0 0 ${w} ${h}" style="display: block; width: 100%; height: auto;" role="img" aria-label="${que}">` + bnd(verde, top, GRNT) + bnd(ambar, verde, AMBT) + bnd(0, ambar, REDT) + `<polyline points="${pts}" fill="none" stroke="${ACC}" stroke-width="2" stroke-linejoin="round"></polyline>` + (`<circle cx="${py.fixed(4 + (n - 1) * sx, 1)}" cy="${py.fixed(y(vals.at(-1)), 1)}" r="3.5" fill="${ACC}" stroke="${GROUND}`
    + `" stroke-width="1.5"></circle></svg>`);
}

export function _luz(v, verde, ambar) {
  return (v >= verde) ? [GRNT, GRN] : (v >= ambar) ? [AMBT, AMB] : [REDT, RED];
}

export function _semaforo(S) {
  function cell(v, cur, hoy) {
    const [bg, fg] = _luz(v, hoy ? S['verdeHoy'] : S['verde'], hoy ? S['ambarHoy'] : S['ambar']);
    return `<td style="padding: 3px;"><div class="num" style="height: 34px; min-width: 34px; border-radius: 7px; background: ${bg}; color: ${fg}`
    + `; font-weight: 700; display: grid; place-items: center; border: 2px solid ${cur ? INK : bg};">${v}</div></td>`;
  }
  const head = '<tr><th></th>' + S['meses'].map((m) => `<th style="font-size: 12.5px; font-weight: 600; color: ${MUTED}; text-align: left; padding: 0 3px 4px;">${m}</th>`).join('') + '</tr>';
  const body = S['filas'].map(([n, vs]) => `<tr><th scope="row" style="text-align: left; font-weight: 650; font-size: 14.5px; padding-right: 12px; white-space: nowrap;">${n}</th>` + vs.map((v, i) => cell(v, i === S['actual'], i === S['enCurso'])).join('') + '</tr>').join('');
  return `<div style="overflow-x: auto;"><table style="border-collapse: collapse; width: 100%;"><thead>${head}</thead><tbody>${body}</tbody></table></div>`;
}

export function _periodo(activo, antes, despues) {
  function b(t) {
    const on = t === activo;
    return `<button type="button" ${on ? 'aria-pressed="true" ' : ''}style="min-height: 38px; padding: 0 14px; border: 0; border-radius: 7px; background: `
    + `${on ? BANDTXT : 'transparent'}; color: ${on ? INK : BANDTXT}; font-weight: 650;">${t}</button>`;
  }
  return `<div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;"><div role="group" aria-label="Periodo" style="display: inline-flex; padding: 3px; border-radius: 10px; border: 1px solid #6b6862;">`
    + `${b('Semana')}${b('Mes')}</div>${flechas(antes, despues)}</div>`;
}

export function semanas_comp(d = SEMANAS_COMP) {
  const b = band(d['cuando'], d['pestanas'], 'Semanas y meses', _stats(d['banda']), _periodo(d['periodo'], d['antes'], d['despues']));
  function person(t) {
    const k = t['tag'][1];
    const box = { g: [GRNT, GRNL], a: [AMBT, AMBL], r: [REDT, REDL], n: [CARD, RULE] }[k];
    const T = t['tend'];
    return pcard(phead(t['nombre'], t['rol'], chip(t['tag'][0], k)) + (`<div style="display: flex; align-items: center; gap: 16px; flex-wrap: wrap;">${gauge(t['pct'], 170)}`
    + `<div><p class="num" style="font-size: 34px; font-weight: 700; line-height: 1;">${t['grande']}</p><p style="font-size: 14px; color: ${MUTED};">`
    + `${d['bajo']}</p></div></div>`) + (`<div style="padding: 10px 12px; border-radius: 10px; background: ${box[0]}; border: 1px solid ${box[1]}; font-size: 14.5px;"><b>${t['caja'][0]}`
    + `</b><br>${t['caja'][1]}</div>`) + '<div>' + t['filas'].map(([a, c]) => lrow(a, c)).join('') + '</div>' + (py.t(T) ? `<div><div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">${cap(d['tendencia'])}`
    + `${chip(T[0][0], T[0][1])}</div>${chispa(t['valores'], 300, 72, d['tope'])}<p style="font-size: 13px; color: ${MUTED}; margin-top: 6px;">${T[1]}`
    + `</p></div>` : ''));
  }
  const c3 = _tarjetas(d['tarjetas'].map((t) => person(t)));
  const S = d['semaforo'];
  const sem = py.t(S) ? `<section style="margin-top: 28px;">${sec_h('Semáforo', mut(S['nota']))}${_semaforo(S)}</section>` : '';
  const C = d['contactos'];
  const al = ['left', 'left', 'left', 'left', 'left', 'right'];
  const rows = C['filas'].map(([f, q, a, r, act, md, t, go]) => ir(tr([mut(nw(f)), nw(q), nm(a, r), act, mut(md), num(t, false)], al), go));
  const quien = `<section style="margin-top: 28px;">${sec_h('A quién contactaron', mut(C['cuenta']))}` + (rows.length ? table(['Fecha', 'Quién', 'Cuenta y resultado', 'Actividad', 'Medio', 'Tiempo'], rows, al) : `<p style="color: ${MUTED}; padding: 18px 0;">${C['vacio']}</p>`) + (C['resto'] ? lnk(C['resto']) : '') + '</section>';
  const V = d['vendido'];
  const vend = card(h2('Qué vendieron', mut(V['cuenta'])) + (V['filas'].length ? '<div style="margin-top: -10px;">' + V['filas'].map(([a, v]) => lrow(a, v)).join('') + '</div>' : `<p style="font-size: 14.5px; color: ${MUTED}; margin-top: -8px;">${V['vacio']}</p>`) + (V['resto'] ? `<p style="font-size: 13.5px; color: ${MUTED};">${V['resto']}</p>` : ''));
  const body = filt([status_tabs(d['personas'].map((n) => [n, '', 'n']), d['persona'])]) + c3 + sem + split(quien, `<div style="margin-top: 28px;">${vend}</div>`);
  return pg(d['titulo'], 'Ventas', b, body, d['buzon'], d['quien']);
}

export const SEMANAS_TEL = { titulo: 'Semanas y meses del vendedor, etapa 0', buzon: 1, cuando: '14 al 20 dic', antetitulo: 'Semana', pestanas: VT4, periodo: 'Semana', antes: true, despues: true, personas: [], persona: '', banda: [['Contactos', '14 de 30', 'Al miércoles el ritmo pide 18: te faltan 4. Vas en 4.7 al día y la meta es 6.', 47, 60, null], ['Vendido en la semana', '$22,300', '2 órdenes. La semana pasada: $40,800.', null, null, null], ['Trabajo registrado', '6 h de 24 h', 'Estimado: visita 1 h, llamada 10 min, mensaje 5 min.', null, null, null]], nivel: [['Regular · en curso', 'a'], 'Verde: 30 contactos o más. Ámbar: de 15 a 29. Rojo: menos de 15.'], hecho: { titulo: 'Qué hiciste', cuenta: '14 contactos · 11 cuentas', barras: [['Mensajes', 6], ['Visitas', 5], ['Llamadas', 3]], tope: 6, filas: [['Prospección', '2'], ['Catas, capacitaciones y eventos', '1'], ['Cobranza', '1']] }, tend: ['Tendencia, 16 semanas', ['Subiendo', 'g'], 'De 19 a 29 por semana: las últimas 4 completas contra las 4 anteriores.', W16['José Luis'], 40], semaforo: { filas: [['Del 31 de agosto al 25 de octubre', W16['José Luis'].slice(0, 8)], ['Del 26 de octubre al 20 de diciembre. La última va en curso.', W16['José Luis'].slice(8)]], actual: 15, verde: 30, ambar: 15, enCurso: -1, verdeHoy: 30, ambarHoy: 15 }, contactos: { titulo: 'A quién contactaste', cuenta: '14 esta semana', resto: 'Ver los 14', vacio: '', filas: [['15 dic', 'Rosa de Sal', 'Seguimiento · presencial · 1 h', 'Hicieron pedido de $13,600. Quieren capacitación en enero.', ''], ['14 dic', 'Cantina Los Arcos', 'Seguimiento · presencial · 1 h', 'Pidieron Rosado para Navidad; falta confirmar cajas.', ''], ['14 dic', 'Bistró Corredor', 'Seguimiento · llamada · 10 min', 'Llegó su primer pedido. Piden las fichas técnicas.', '']] }, vendido: { titulo: 'Qué vendiste', cuenta: '2 órdenes · $22,300', vacio: '', filas: [['15 dic · Rosa de Sal', '$13,600'], ['14 dic · Cantina Los Arcos', '$8,700']] } };

export function semanas_tel(d = SEMANAS_TEL) {
  let cap_, cell, i, off, partes, sem, t, vals;
  const band = p_band([p_title(d['cuando'], d['antetitulo'], flechas(d['antes'], d['despues'])), p_tabs(d['pestanas'], 'Semanas y meses'), p_seg_dark(['Semana', 'Mes'], d['periodo']), p_stats(d['banda'].map(([l, v, t, pct, pace, k], i) => p_stat(l, v, t, pct, pace, k, i === 0)).join(''), false)]);
  const N = d['nivel'];
  const nivel = py.t(N) ? `<div style="padding: 14px 16px 0; display: flex; gap: 8px; align-items: flex-start;">${chip(N[0][0], N[0][1])}<span style="font-size: 13.5px; color: `
    + `${MUTED};">${N[1]}</span></div>` : '';
  const Q = d['hecho'];
  const que = p_sec(Q['titulo'], p_count(Q['cuenta']), p_bars(Q['barras'].map(([a, v]) => [a, v]), Q['tope'], '{}', 104, 28) + '<div style="margin-top: 10px;">' + Q['filas'].map(([k, v], i) => p_kv(k, v, undefined, i < Q['filas'].length - 1)).join('') + '</div>');
  const T = d['tend'];
  const ten = py.t(T) ? p_sec(T[0], chip(T[1][0], T[1][1]), `<div style="margin-top: 4px;">${chispa(T[3], 358, 84, T[4])}</div><p style="font-size: 13px; color: ${MUTED}; margin-top: 6px;">${T[2]}</p>`, 22) : '';
  const S = d['semaforo'];
  sem = '';
  if (py.t(S)) {
    function cell(v, cur, hoy) {
      const [bg, fg] = _luz(v, hoy ? S['verdeHoy'] : S['verde'], hoy ? S['ambarHoy'] : S['ambar']);
      return `<span class="num" style="height: 36px; border-radius: 7px; background: ${bg}; color: ${fg}`
    + `; font-weight: 700; display: grid; place-items: center; border: 2px solid ${cur ? INK : bg};">${v}</span>`;
    }
    cap_ = `font-size: 13px; color: ${MUTED};`;
    partes = '';
    off = 0;
    for ([i, [t, vals]] of py.enumerate(S['filas'])) {
      partes += `<p style="${cap_} ${(i === 0) ? 'margin-bottom: 6px;' : 'margin: 12px 0 6px;'}">${t}`
    + `</p><div style="display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 5px;">` + vals.map((x, j) => cell(x, off + j === S['actual'], off + j === S['enCurso'])).join('') + '</div>';
      off += vals.length;
    }
    sem = p_sec('Semáforo', '', partes, 22);
  }
  const C = d['contactos'];
  const quien = p_sec(C['titulo'], p_count(C['cuenta']), (C['filas'].length ? C['filas'].map(([f, n, act, res, go], i) => ir(p_row(n, res, when(f), i < C['filas'].length - 1, meta(act)), go)).join('') : `<p style="color: ${MUTED}; padding: 10px 0 4px;">${C['vacio']}</p>`) + (C['resto'] ? p_link(C['resto']) : ''), 22);
  const V = d['vendido'];
  const vend = p_sec(V['titulo'], p_count(V['cuenta']), V['filas'].length ? V['filas'].map(([a, v], i) => p_kv(a, v, undefined, i < V['filas'].length - 1)).join('') : `<p style="color: ${MUTED}; padding: 10px 0 4px;">${V['vacio']}</p>`, 14);
  const body = p_top(d['buzon']) + band + _gente(d) + nivel + que + ten + sem + quien + vend + p_foot('Ventas');
  return [d['titulo'], body];
}

export function _de100(n) {
  return `${n} <span style="font-size: 17px; color: #c9c4b7;">de 100</span>`;
}

export const KPIS_COMP = { titulo: 'KPIs, final', buzon: 4, quien: 'Eric · Dirección', mes: 'Diciembre 2026', pestanas: VT6, antes: true, despues: true, banda: [_s('José Luis · Ejecutivo comercial', _de100(86), 'Noviembre: 71. Variable: en riesgo por el CRM de esta semana.', 86), _s('Carlos · Ejecutivo comercial', _de100(93), 'Noviembre: 82. Variable: cumple.', 93), _s('Carlos · Dirección comercial', _de100(68), 'Noviembre: 61. Spark mide 75% del tablero.', 68), _s('Daniel · Embajador de marca', _de100(55), 'Noviembre: 58. Falta el reporte de Ópalo por cuenta.', 55)], tableros: [['José Luis', 86, 'n'], ['Carlos · ejecutivo', 93, 'n'], ['Carlos · dirección', 68, 'n'], ['Daniel', 55, 'n']], tablero: 'José Luis', principal: { titulo: 'Tablero de José Luis', nota: 'Toca un indicador para ver cómo se calcula y qué cuentas lo mueven', bloques: [['Resultados · 60', 53, [['Ventas contra presupuesto', 45, 'Proyecta 123% de la meta de diciembre: $197,000 de $160,000', 45], ['Cuentas nuevas calificadas', 10, '1 del mes con $3,500 o más; la meta son 2', 5], ['Copeos activos', 5, '2 de 3', 3]]], ['Actividad en el CRM · 25', 21, [['Contactos del mes', 8, '73 de 72 al ritmo (30 por semana)', 8], ['Capacitaciones del mes', 5, '1 de 2', 3], ['Seguimientos al día', 6, '23 de 26 cuentas sin fecha vencida', 5], ['Tareas a tiempo', 6, '4 de 5 cerradas a tiempo', 5]]], ['Calidad · 15', 12, [['Calidad de los contactos', 15, '78 de 100. La califica Spark cada martes; Dirección puede corregirla', 12]]]], total: ['Estimado al 16 de diciembre. No sustituye el cálculo de comisiones.', '86'] }, otros: [{ titulo: 'Carlos · Dirección comercial', sub: 'Su segundo tablero, por el equipo.', total: 68, filas: [['Venta del equipo contra presupuesto', 35, 33], ['Distribuidores activados y recomprando', 25, 10], ['Cuentas clave ganadas', 20, 12], ['Cartera del equipo al corriente', 10, 5], ['Productividad por ejecutivo', 5, 4], ['Apoyo en construcción de marca', 5, 4]] }, { titulo: 'Daniel · Embajador de marca', sub: 'Se mide por lo que Ópalo coloca y resurte.', total: 55, filas: [['Mantener catalogación y recompra', 50, 30], ['Catalogaciones nuevas con pedido', 20, 10], ['Colocaciones a copeo', 15, 6], ['Mezcla premium', 5, 3], ['Tasa de resurtido', 5, 3], ['Apoyo en construcción de marca', 5, 3]] }], variable: ['Filtros para cobrar el variable', 1, [['Semanas con el CRM al día', '2 de 2 este mes. Esta semana le faltan 2 fechas: si el lunes sigue así, 5% menos.', 'En riesgo', 'a'], ['CRM al día la semana pasada', 'Semana del 7 al 13: al día.', 'Cumple', 'g'], ['Cartera al corriente', 'Nada con más de 30 días de vencido.', 'Cumple', 'g']]], cierre: { titulo: 'Cierre del mes: ajuste por CRM al día', nota: 'Cada semana que no está al día cuesta 5% de la comisión del mes, hasta 20%. Al cerrar el mes, Dirección corre el ajuste y cada quien ve el suyo.', filas: [['José Luis · 2 de 2 semanas al día', 'Sin ajuste'], ['Carlos · 2 de 2', 'Sin ajuste'], ['Daniel · 1 de 2', '5% menos']], botones: ['Correr el ensayo de diciembre'], principal: true }, calidad: { titulo: 'Calidad de los contactos, semana por semana', nota: '', filas: [['7 al 13 dic · notas claras; faltan siguientes pasos con fecha', '78'], ['30 nov al 6 dic', '74'], ['23 al 29 nov', '69']], botones: ['Corregir', 'Calificar la semana pasada ahora'], principal: false }, viajes: { titulo: 'Viajes de venta y servicio', nota: 'Meta: entre 6 y 12 viajes de venta al año. Lleva 7.', filas: [['Catas', '10'], ['Capacitaciones', '1'], ['Visitas a la bodega', '0'], ['Detalles o Magnums', '0']], botones: [], principal: false } };

export function _lado(c) {
  let bot, mas, mb;
  const nota = c['nota'] ? `<p style="font-size: 14px; color: ${MUTED}; margin-top: -8px;">${c['nota']}</p>` : '';
  const filas = c['filas'].length ? '<div' + (c['nota'] ? '' : ' style="margin-top: -8px;"') + '>' + c['filas'].map(([k, v]) => lrow(k, v)).join('') + '</div>' : '';
  const B = c['botones'];
  bot = '';
  if (B.length && c['principal']) {
    bot = `<div>${sbtn(B[0], true)}</div>`;
  } else {
    if (B.length) {
      bot = '<div style="display: flex; gap: 8px; flex-wrap: wrap;">' + B.map((t) => sbtn(t)).join('') + '</div>';
    }
  }
  const M = (c['mas'] ?? null);
  mas = '';
  if (py.t(M)) {
    mb = M['botones'].length ? '<div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px;">' + M['botones'].map((t, i) => sbtn(t, M['pri'] && i === 0)).join('') + '</div>' : '';
    mas = `<div style="${M['arriba'] ? '' : `border-top: 1px solid ${RULE}; padding-top: 14px;`}"><p style="font-size: 14px; color: ${MUTED}`
    + `; margin-bottom: 4px;">${M['nota']}</p>` + M['filas'].map(([k, v]) => lrow(k, v)).join('') + mb + '</div>';
  }
  const partes = py.t(M) && M['arriba'] ? [mas, nota, filas, bot] : [nota, filas, bot, mas];
  return card(h2(c['titulo']) + partes.filter((x) => x).map((x) => x).join('\n'));
}

export function kpis_comp(d = KPIS_COMP) {
  let n, p, pct, pts, pun, res;
  const b = band(d['mes'], d['pestanas'], 'KPIs', _stats(d['banda']), flechas(d['antes'], d['despues']));
  const f = filt([status_tabs(d['tableros'].map(([n, p, k]) => [n, p, k]), d['tablero'])]);
  const P = d['principal'];
  const al = ['left', 'right', 'left', 'right'];
  const rows = [];
  for (const [blk, sub, items] of P['bloques']) {
    rows.push(`<tr><td colspan="4" style="padding: 16px 0 6px; font-weight: 700; color: ${MUTED}; border-bottom: 1px solid ${RULE};">${blk}`
    + ` <span class="num" style="float: right; color: ${INK};">${sub}</span></td></tr>`);
    for ([n, p, res, pts] of items) {
      if (pts == null) {
        pun = `<span style="color: ${MUTED}; white-space: nowrap;">Sin dato</span>`;
      } else {
        pct = py.round(pts / p * 100);
        pun = `<div style="display: flex; align-items: center; gap: 10px; justify-content: flex-end;"><div style="width: 110px;">`
    + `${bar(pct, null, (pct >= 60) ? ACC : AMB, RULE, 6)}</div><span class="num" style="font-weight: 700; width: 24px; text-align: right;">${pts}`
    + `</span></div>`;
      }
      rows.push(tr([`<a href="#" style="color: ${INK}; font-weight: 650; text-decoration: none;">${n}</a>`, num(`${p}%`, false), mut(res), pun], al));
    }
  }
  rows.push(tr(['<b>Total</b>', num('100%'), mut(P['total'][0]), `<span class="num" style="font-size: 20px; font-weight: 700;">${P['total'][1]}</span>`], al));
  const board = sec_h(P['titulo'], mut(P['nota'])) + table(['Indicador', 'Peso', 'Resultado', 'Puntos'], rows, al);
  function mini(o) {
    function fila(n, p, v) {
      if (v == null) {
        return `<div style="display: grid; grid-template-columns: 1fr 40px 90px 26px; gap: 10px; align-items: center; padding: 7px 0; border-bottom: 1px solid ${RULE}`
    + `; font-size: 14px;"><span>${n}</span><span class="num" style="color: ${MUTED}; text-align: right;">${p}`
    + `%</span><span style="grid-column: span 2; color: ${MUTED}; text-align: right; white-space: nowrap;">Sin dato</span></div>`;
      }
      return `<div style="display: grid; grid-template-columns: 1fr 40px 90px 26px; gap: 10px; align-items: center; padding: 7px 0; border-bottom: 1px solid ${RULE}`
    + `; font-size: 14px;"><span>${n}</span><span class="num" style="color: ${MUTED}; text-align: right;">${p}%</span>`
    + `${sbar(py.round(v / p * 100), null, (v / p >= 0.6) ? ACC : AMB, RULE, 6)}<span class="num" style="font-weight: 700; text-align: right;">${v}`
    + `</span></div>`;
    }
    return card(h2(o['titulo'], `<span class="num" style="font-size: 18px; font-weight: 700;">${o['total']}</span>`) + `<p style="font-size: 13.5px; color: ${MUTED}; margin-top: -10px;">${o['sub']}</p><div>` + o['filas'].map(([n, p, v]) => fila(n, p, v)).join('') + '</div>');
  }
  const others = d['otros'].length ? '<div style="display: flex; flex-wrap: wrap; gap: 16px; margin-top: 26px;">' + d['otros'].map((o) => `<div style="flex: 1 1 360px; min-width: 0;">${mini(o)}</div>`).join('') + '</div>' : '';
  const V = d['variable'];
  const var_ = py.t(V) ? tint_block(V[0], V[1], V[2].map(([t, s, tag, k]) => t_item(t, s, chip(tag, k), undefined, AMBL)), 'a') : '';
  const gap = '<div style="height: 16px;"></div>';
  const right = [...[var_], ...['cierre', 'calidad', 'viajes'].filter((k) => py.t(d[k])).map((k) => _lado(d[k]))].filter((x) => x).map((x) => x).join(gap);
  return pg(d['titulo'], 'Ventas', b, f + split(board + others, right), d['buzon'], d['quien']);
}

export const KPIS_TEL = { titulo: 'KPIs del vendedor, etapa 0', buzon: 1, mes: 'Diciembre 2026', pestanas: VT4, antes: true, despues: true, personas: [], persona: '', puntos: ['86', 'de 100, estimado al 16 dic.', 'Ejecutivo comercial. Noviembre: 71.'], banda: [['Resultados', '53 de 60', 88], ['Actividad en el CRM', '21 de 25', 84], ['Calidad de los contactos', '12 de 15', 80]], variable: ['Filtros para cobrar el variable', [['Semanas con el CRM al día', '2 de 2 este mes. Esta semana te faltan 2 fechas: si el lunes sigue así, baja 5%.', 'En riesgo', 'a'], ['CRM al día la semana pasada', 'Semana del 7 al 13: al día.', 'Cumple', 'g'], ['Cartera al corriente', 'Nada con más de 30 días de vencido.', 'Cumple', 'g']]], bloques: [['Resultados · 60', [['Ventas contra presupuesto', 45, 'Proyectas 123% de la meta del mes.', 45], ['Cuentas nuevas calificadas', 10, '1 de 2 del mes, con $3,500 o más.', 5], ['Copeos activos', 5, '2 de 3.', 3]]], ['Actividad en el CRM · 25', [['Contactos del mes', 8, '73 de 72 al ritmo (30 por semana).', 8], ['Capacitaciones del mes', 5, '1 de 2.', 3], ['Seguimientos al día', 6, '23 de 26 cuentas sin fecha vencida.', 5], ['Tareas a tiempo', 6, '4 de 5 cerradas a tiempo.', 5]]], ['Calidad · 15', [['Calidad de los contactos', 15, '78 de 100. Notas claras; faltan siguientes pasos con fecha.', 12]]]], pie: 'Toca un indicador para ver cómo se calcula y qué cuentas lo mueven.', viajes: ['Meta: entre 6 y 12 viajes de venta al año. Llevas 7.', [['Catas', '10'], ['Capacitaciones', '1'], ['Visitas a la bodega', '0'], ['Detalles o Magnums', '0']]], efectividad: ['Efectividad 2026', ['Tu efectividad en el año', '85 de 100', 'Cuánto de tu trabajo se vuelve venta: crecimiento, clientes nuevos y contactos que compran.', 85], ''] };

export function _indicador(n, p, note, pts, line = true) {
  const de = (pts != null) ? `${pts} <span style="color: ${MUTED}; font-weight: 500;">de ${p}</span>` : `<span style="color: ${MUTED}; font-weight: 500;">Sin dato · ${p}</span>`;
  const barra = (pts != null) ? `<span style="display: block; margin: 7px 0 5px;">${sbar(py.round(pts / p * 100), null, (py.round(pts / p * 100) >= 60) ? ACC : AMB, RULE, 6)}</span>` : '<span style="display: block; height: 5px;"></span>';
  return `<button type="button" style="width: 100%; border: 0; border-bottom: ${line ? '1px solid ' + RULE : '0'}; background: transparent; color: ${INK}`
    + `; padding: 11px 0; text-align: left; display: block; min-height: 60px;"><span style="display: flex; justify-content: space-between; gap: 10px;"><span style="font-weight: 650;">`
    + `${n}</span><span class="num" style="font-weight: 700; white-space: nowrap;">${de}</span></span>${barra}`
    + `<span style="display: block; font-size: 13.5px; color: ${MUTED};">${note}</span></button>`;
}

export function kpis_tel(d = KPIS_TEL) {
  let rows;
  const U = d['puntos'];
  const band = p_band([p_title(d['mes'], undefined, flechas(d['antes'], d['despues'])), p_tabs(d['pestanas'], 'KPIs'), `<div style="display: flex; align-items: flex-end; gap: 12px;"><p class="num" style="font-size: 52px; font-weight: 700; line-height: 1;">${U[0]}`
    + `</p><p style="font-size: 14px; color: ${BANDMUTED}; padding-bottom: 5px;">${U[1]}<br>${U[2]}</p></div>`, p_stats(d['banda'].map(([l, v, pct]) => p_stat(l, v, undefined, pct)).join(''), false)]);
  const V = d['variable'];
  const var_ = py.t(V) ? `<section style="margin: 16px 16px 0; border: 1px solid ${AMBL}; background: ${AMBT}`
    + `; border-radius: 12px; padding: 10px 14px 2px;"><h2 style="font-size: 16px; font-weight: 700;">${V[0]}</h2>` + V[1].map(([t, s, tag, k], i) => (i < V[1].length - 1) ? p_row(t, s, chip(tag, k), undefined, undefined, AMBL) : p_row(t, s, chip(tag, k), false)).join('') + '</section>' : '';
  rows = '';
  for (const [blk, items] of d['bloques']) {
    rows += `<h3 style="font-size: 14px; font-weight: 700; color: ${MUTED}; padding: 16px 0 2px;">${blk}</h3>`;
    for (const [n, p, note, pts] of items) {
      rows += _indicador(n, p, note, pts);
    }
  }
  const J = d['viajes'];
  const viajes = py.t(J) ? p_sec('Viajes de venta y servicio', '', `<p style="font-size: 14.5px; color: ${MUTED};">${J[0]}</p>` + J[1].map(([k, v], i) => p_kv(k, v, undefined, i < J[1].length - 1)).join(''), 16) : '';
  const E = d['efectividad'];
  const efe = py.t(E) ? p_sec(E[0], '', ir(p_yr(E[1][0], E[1][1], E[1][2], E[1][3], undefined, undefined, false), E[2]), 22) : '';
  const body = p_top(d['buzon']) + band + _gente(d) + var_ + `<section style="padding: 2px 16px 0;">${rows}<p style="font-size: 13px; color: ${MUTED}; margin-top: 10px;">${d['pie']}</p></section>` + viajes + efe + p_foot('Ventas');
  return [d['titulo'], body];
}

export function _e(nombre, rol, puntos, tono, medidas, secciones, resto = '') {
  return { nombre: nombre, rol: rol, puntos: puntos, tono: tono, medidas: medidas, secciones: secciones, resto: resto };
}

export const EFECT_COMP = { titulo: 'Efectividad, etapa 0', buzon: 4, quien: 'Eric · Dirección', anio: 'Efectividad 2026', pestanas: VT6, banda: [_s('José Luis', _de100(85), 'Crece 24% sin sus cuentas heredadas.', 85), _s('Carlos', _de100(62), 'Crece 9% sin heredadas; poca venta de clientes nuevos.', 62), _s('Daniel', _de100(73), 'Ópalo compra 2% menos que en 2025.', 73)], personas: ['Equipo', 'José Luis', 'Carlos', 'Daniel', 'Tito · casa'], persona: 'Equipo', pista: 'Dirección ve las tres. Cada vendedor ve solo la suya.', tarjetas: [_e('José Luis', 'Ejecutivo comercial', 85, 'g', [['Contactos que compran en 30 días', '18%: 5 de 28', 10, 25], ['Crecimiento sin cuentas heredadas', '+24%', 25, 25], ['Venta de clientes nuevos', '14%: $179,300', 20, 20], ['Prospectos que ya compraron', '4 de 11', 15, 15], ['Ventas con contacto previo', '96%', 15, 15]], [['Sin cuentas heredadas', '71% de su venta ($912,000) viene de cuentas heredadas. El resto: $372,600 contra $300,500 el año pasado (+24%).', []], ['Clientes nuevos (4) y perdidos (1)', '', [['Rosa de Sal', '$98,400 este año', 'Nuevo', 'g'], ['Casa Olmo', '$64,300 este año', 'Nuevo', 'g'], ['Café del Parque', '$31,200 el año pasado', 'Perdido', 'r']]], ['Prospección', '', [['Rosa de Sal', 'Primera prospección 6 oct · $98,400 después', 'Compró', 'g'], ['Casa Olmo', 'Primera prospección 14 ago · $64,300 después', 'Compró', 'g'], ['Restaurante Nogal', 'Primera prospección hoy', 'Sin compra', 'n']]]], 'Ver los 11'), _e('Carlos', 'Ejecutivo comercial', 62, 'a', [['Contactos que compran en 30 días', '25%: 6 de 24', 16, 25], ['Crecimiento sin cuentas heredadas', '+9%', 10, 25], ['Venta de clientes nuevos', '8%: $136,900', 8, 20], ['Prospectos que ya compraron', '5 de 9', 13, 15], ['Ventas con contacto previo', '92%', 15, 15]], [['Sin cuentas heredadas', '48% de su venta ($823,800) viene de cuentas heredadas. El resto: $892,500 contra $818,800 el año pasado (+9%).', []], ['Clientes nuevos (3) y perdidos (0)', '', [['Casa Ceiba, Tulum', '$81,500 este año', 'Nuevo', 'g'], ['Distribuidora Peninsular', '$34,000 este año', 'Nuevo', 'g'], ['Hostal Azul', '$21,400 este año', 'Nuevo', 'g']]], ['Prospección', '', [['Casa Ceiba, Tulum', 'Primera prospección 21 feb · $81,500 después', 'Compró', 'g'], ['Distribuidora Peninsular', 'Primera prospección 2 oct · $34,000 después', 'Compró', 'g'], ['Grupo Montaña', 'Lead del 12 dic', 'Sin compra', 'n']]]], 'Ver los 9'), _e('Daniel', 'Embajador de marca', 73, 'g', [['Compras de sus distribuidores contra 2025', '−2.1%', 27, 35], ['Cuentas catalogadas o comprando', '4 de 7', 20, 35], ['Catas, capacitaciones y eventos por semana', '1.3', 12, 15], ['Cuentas con contacto en 30 días', '15 de 18', 14, 15]], [['Cómo se mide', 'No lleva venta directa. Cuenta lo que compran sus distribuidores, las cuentas que cataloga y el trabajo de marca que registra.', []], ['Cuentas catalogadas', '', [['Pulquería Lirio', 'Catalogada el 3 nov · resurte Ópalo', 'Comprando', 'g'], ['Taquería Bruma', 'Carta sugerida enviada', 'En proceso', 'n'], ['Café Mareas', 'Sin respuesta en 5 días', 'En proceso', 'n']]]])] };

export function efect_comp(d = EFECT_COMP) {
  const b = band(d['anio'], d['pestanas'], 'Efectividad', _stats(d['banda']));
  function met(rows) {
    return '<div>' + rows.map(([n, v, pts, mx_]) => `<div style="display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; padding: 8px 0; border-bottom: 1px solid ${RULE}`
    + `; font-size: 14.5px;"><span>${n}</span><span class="num" style="font-weight: 700; text-align: right;">${pts} <span style="color: ${MUTED}`
    + `; font-weight: 400;">de ${mx_}</span></span><span style="color: ${MUTED}; font-size: 13.5px;">${v}`
    + `</span><span style="width: 90px; align-self: center;">${sbar(py.round(pts / mx_ * 100), null, (pts / mx_ >= 0.6) ? ACC : AMB, RULE, 6)}</span></div>`).join('') + '</div>';
  }
  function lst(items) {
    return '<div>' + items.map(([n, t, tag, k]) => `<div style="display: flex; justify-content: space-between; gap: 8px; padding: 8px 0; border-bottom: 1px solid ${RULE}`
    + `;"><span><b style="font-weight: 650;">${n}</b><br><span style="font-size: 13.5px; color: ${MUTED};">${t}</span></span>${chip(tag, k)}</div>`).join('') + '</div>';
  }
  function tarjeta(t) {
    const cuerpo = t['secciones'].map(([h, p, L]) => cap(h) + (p ? `<p style="font-size: 14px; color: ${MUTED};">${p}</p>` : '') + (L.length ? lst(L) : '')).join('');
    return pcard(phead(t['nombre'], t['rol'], chip(`${t['puntos']} de 100`, t['tono'])) + `<div style="display: flex; justify-content: center;">${gauge(t['puntos'], 200)}</div>` + met(t['medidas']) + cuerpo + (t['resto'] ? lnk(t['resto']) : ''));
  }
  const gente = d['personas'].length ? filt([status_tabs(d['personas'].map((n) => [n, '', 'n']), d['persona'])]) : '';
  const body = gente + hint(d['pista']) + _tarjetas(d['tarjetas'].map((t) => tarjeta(t)));
  return pg(d['titulo'], 'Ventas', b, body, d['buzon'], d['quien']);
}

export const EFECT_TEL = { titulo: 'Efectividad del vendedor, etapa 0', buzon: 1, atras: 'KPIs', anio: 'Efectividad 2026', personas: [], persona: '', puntos: ['85', 'de 100, al 16 de diciembre.', 'Ejecutivo comercial.'], frase: 'Cuánto de tu trabajo se vuelve venta. Creces 24% sin tus cuentas heredadas.', medidas: [['Contactos que compran en 30 días', '18%: 5 de 28', 10, 25], ['Crecimiento sin cuentas heredadas', '+24%', 25, 25], ['Venta de clientes nuevos', '14%: $179,300', 20, 20], ['Prospectos que ya compraron', '4 de 11', 15, 15], ['Ventas con contacto previo', '96%', 15, 15]], secciones: [['Sin cuentas heredadas', '', '71% de tu venta ($912,000) viene de cuentas heredadas. El resto: $372,600 contra $300,500 el año pasado, +24%.', [], ''], ['Clientes nuevos y perdidos', '4 nuevos · 1 perdido', '', [['Rosa de Sal', '$98,400 este año', 'Nuevo', 'g'], ['Casa Olmo', '$64,300 este año', 'Nuevo', 'g'], ['Bistró Corredor', '$9,400 este año', 'Nuevo', 'g'], ['Mercado 33', '$7,200 este año', 'Nuevo', 'g'], ['Café del Parque', '$31,200 el año pasado y nada este año', 'Perdido', 'r']], ''], ['Prospección', '4 de 11 ya compraron', '', [['Rosa de Sal', 'Primera prospección 6 oct · $98,400 después', 'Compró', 'g'], ['Casa Olmo', 'Primera prospección 14 ago · $64,300 después', 'Compró', 'g'], ['Restaurante Nogal', 'Primera prospección hoy', 'Sin compra', 'n']], 'Ver los 11']] };

export function efect_tel(d = EFECT_TEL) {
  const back = `<a href="#" style="display: inline-flex; align-items: center; gap: 2px; min-height: 44px; margin: -8px 0 -6px -4px; color: ${BANDMUTED}`
    + `; font-weight: 650; text-decoration: none;">${ic('left', 18)}${d['atras']}</a>`;
  const U = d['puntos'];
  const band_ = p_band([back, p_title(d['anio']), `<div style="display: flex; align-items: flex-end; gap: 12px;"><p class="num" style="font-size: 52px; font-weight: 700; line-height: 1;">${U[0]}`
    + `</p><p style="font-size: 14px; color: ${BANDMUTED}; padding-bottom: 5px;">${U[1]}<br>${U[2]}</p></div>`, `<p style="font-size: 14px; color: ${BANDMUTED}; border-top: 1px solid ${BR}; padding: 10px 0 8px;">${d['frase']}</p>`]);
  const M = d['medidas'];
  const rows = M.map(([n, v, pts, mx_], i) => `<button type="button" style="width: 100%; border: 0; border-bottom: ${(i < M.length - 1) ? '1px solid ' + RULE : '0'}`
    + `; background: transparent; color: ${INK}`
    + `; padding: 11px 0; text-align: left; display: block; min-height: 60px;"><span style="display: flex; justify-content: space-between; gap: 10px;"><span style="font-weight: 650;">`
    + `${n}</span><span class="num" style="font-weight: 700; white-space: nowrap;">${pts} <span style="color: ${MUTED}; font-weight: 500;">de ${mx_}`
    + `</span></span></span><span style="display: block; margin: 7px 0 5px;">`
    + `${sbar(py.round(pts / mx_ * 100), null, (pts / mx_ >= 0.6) ? ACC : AMB, RULE, 6)}</span><span style="display: block; font-size: 13.5px; color: `
    + `${MUTED};">${v}</span></button>`).join('');
  const secs = d['secciones'].map(([h, c, p, L, r]) => p_sec(h, c ? p_count(c) : '', (p ? `<p style="font-size: 14.5px; color: ${MUTED};">${p}</p>` : '') + L.map(([n, t, tag, k], i) => (i < L.length - 1) ? p_row(n, t, chip(tag, k)) : p_row(n, t, chip(tag, k), false)).join('') + (r ? p_link(r) : ''), 22)).join('');
  const body = p_top(d['buzon']) + band_ + _gente(d) + `<section style="padding: 6px 16px 0;">${rows}</section>` + secs + p_foot('Ventas');
  return [d['titulo'], body];
}

export function _r(cliente, orden, quien, porque, monto, estado, boton = '', sel = false, k = '') {
  return { k: k, cliente: cliente, orden: orden, quien: quien, porque: porque, monto: monto, estado: estado, boton: boton, sel: sel };
}

export const CONFIRMAR_COMP = { titulo: 'Pedidos por confirmar, etapa 0', buzon: 4, quien: 'Eric · Dirección', panel: '', pestanas: VT6, pestana: 'Por confirmar · 2', imprimir: 'Imprimir o guardar en PDF', banda: [_s('Por decir qué son', '2', '$28,600 fuera de la venta.', undefined, undefined, 'a'), _s('Esperan verificación', '1', '$9,400. Dirección da la verificación final.'), _s('Verificados en diciembre', '3', '$41,200 sí fueron venta; $6,100 eran muestras.')], porque: 'Zoho guarda como pedido cosas que no son venta: muestras, traspasos y ventas sin cliente. Spark aparta los que van a "Público en general" y los que llevan más de 14 días sin factura. Quien hizo el pedido dice qué es; mientras tanto no cuenta en ninguna cifra.', personas: ['Equipo', 'José Luis', 'Carlos', 'Daniel', 'Tito · casa'], persona: 'Equipo', filtros: [['Por decir qué son', 2, 'a'], ['Esperan verificación', 1, 'n'], ['Verificados', 3, 'g'], ['Todos', 6, 'n']], filtro: 'Todos', vacio: '', grupos: [['Por decir qué son', 2, [_r('Público en general', 'SO-1187 · 9 dic', 'José Luis', 'A nombre de "Público en general"', '$17,200', ['Falta decir', 'a'], undefined, true), _r('Público en general', 'SO-1193 · 12 dic', 'José Luis', 'A nombre de "Público en general"', '$11,400', ['Falta decir', 'a'])]], ['Esperan verificación', 1, [_r('Hotel Faro Azul', 'SO-1176 · 2 dic', 'Carlos', 'Sin factura a más de 14 días. Carlos dice: muestras para su cata.', '$9,400', null, 'Verificar')]], ['Verificados', 3, [_r('Grupo Pinar Polanco', 'SO-1158 · 21 nov', 'Carlos', 'Sí fue venta. Verificó Eric el 4 dic.', '$24,100', ['Venta', 'g'])]]], ficha: { antes: 'SO-1187 · 9 dic · José Luis', nombre: 'Público en general', sub: '24 Chenin Blanc, 12 Rosado y 12 Tinto Joven', celdas: [['Antes de impuestos', '$17,200', true], ['Factura', 'Sin factura', false]], dicho: [], guardado: '', error: '', acciones: [], forma: { tipos: ['Sí es venta', 'Muestra o cortesía', 'Traspaso de inventario', 'No es venta'], cuenta: 'Buscar la cuenta', nota: 'A quién se le vendió, o para qué salió el vino', boton: 'Guardar y mandar a verificar', pie: ['Eric le preguntó ayer en el Buzón. José Luis no ha contestado.', 'Recordarle'] } } };

export function confirmar_ficha_comp(F) {
  const P = [head_card(F['antes'], F['nombre'], F['sub'])];
  if (F['guardado']) {
    P.push(`<div role="status" style="padding: 10px 14px; border-radius: 12px; background: ${GRNT}; border: 1px solid ${GRNL}`
    + `; display: flex; gap: 10px; align-items: center;">${ic('check', 20, GRN)}<p style="font-size: 14.5px; font-weight: 600;">${F['guardado']}</p></div>`);
  }
  if (F['error']) {
    P.push(`<div role="alert" style="padding: 10px 14px; border-radius: 12px; background: ${REDT}; border: 1px solid ${REDL}`
    + `;"><p style="font-size: 14.5px;"><b>No se guardó.</b> ${F['error']}</p></div>`);
  }
  if (F['celdas'].length) {
    P.push(`<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; border-top: 1px solid ${RULE}; border-bottom: 1px solid `
    + `${RULE}; padding: 12px 0;">\n` + F['celdas'].map(([k, v, n]) => `<div><p style="font-size: 12.5px; color: ${MUTED}; font-weight: 600;">${k}</p><p${n ? ' class="num"' : ''} style="font-size: 19px; font-weight: 700;">`
    + `${v}</p></div>`).join('\n') + '</div>');
  }
  if (F['dicho'].length) {
    P.push('<div>' + F['dicho'].map(([k, v]) => kvd(k, v, 110)).join('') + '</div>');
  }
  const M = F['forma'];
  if (py.t(M)) {
    P.push(`<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">¿Qué es?</p><div style="display: flex; flex-wrap: wrap; gap: 8px;">`
    + `${M['tipos'].map((t, i) => sbtn(t, i === 0)).join('')}</div></div>`);
    P.push(`<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">A qué cuenta va</p>\n<label style="display: flex; align-items: center; gap: 8px; min-height: 44px; border: 1px solid `
    + `${FIELD}; border-radius: 10px; padding: 0 12px; color: ${MUTED};">${ic('search', 18)}<span>${M['cuenta']}</span></label></div>`);
    P.push(`<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Nota</p>\n<div style="min-height: 64px; border: 1px solid ${FIELD}`
    + `; border-radius: 10px; padding: 10px 12px; color: ${MUTED};">${M['nota']}</div></div>`);
    P.push(`<div style="display: flex; gap: 8px; flex-wrap: wrap;">${btn(M['boton'], 'check')}</div>`);
    if (py.t(M['pie'])) {
      P.push(`<div style="border-top: 1px solid ${RULE}`
    + `; padding-top: 12px; display: flex; justify-content: space-between; gap: 10px; align-items: center;"><p style="font-size: 14px; color: ${MUTED};">`
    + `${M['pie'][0]}</p>${sbtn(M['pie'][1])}</div>`);
    }
  }
  if (F['acciones'].length) {
    P.push('<div style="display: flex; gap: 8px; flex-wrap: wrap;">' + F['acciones'].map(([t, p]) => btn(t, p ? 'check' : null, p ? 'pri' : 'sec')).join('') + '</div>');
  }
  return card(P.join('\n'));
}

export function confirmar_comp(d = CONFIRMAR_COMP) {
  let L, i, n, t;
  const b = band('Pedidos por confirmar', d['pestanas'], d['pestana'], _stats(d['banda']), d['imprimir'] ? btn(d['imprimir'], null, 'band') : '');
  const why = `<p style="font-size: 14.5px; color: ${MUTED}; margin-bottom: 14px; max-width: 880px;">${d['porque']}</p>`;
  const gente = d['personas'].length ? status_tabs(d['personas'].map((n) => [n, '', 'n']), d['persona']) : '';
  const f = filt([gente, status_tabs(d['filtros'].map(([l, n, k]) => [l, n, k]), d['filtro'])]);
  const al = ['left', 'left', 'left', 'right', 'left'];
  const rows = [];
  for ([i, [t, n, L]] of py.enumerate(d['grupos'])) {
    rows.push(`<tr><td colspan="5" style="padding: ${(i === 0) ? 14 : 18}px 0 6px; font-weight: 700; border-bottom: 1px solid ${RULE};">${t}`
    + ` <span class="num" style="color: ${MUTED}; font-weight: 500;">${n}</span></td></tr>`);
    for (const x of L) {
      rows.push(tr([nm(x['cliente'], x['orden']), (x['quien'].includes(' ')) ? nw(x['quien']) : x['quien'], mut(x['porque']), num(x['monto']), x['boton'] ? sbtn(x['boton'], true) : chip(x['estado'][0], x['estado'][1])], al, x['sel'], x['k']));
    }
  }
  const left = why + f + (rows.length ? table(['Pedido', 'Vendedor', 'Por qué está aquí', 'Monto', 'Estado'], rows, al) : `<p style="color: ${MUTED}; padding: 18px 0;">${d['vacio']}</p>`);
  const right = d['panel'] ? d['panel'] : py.t(d['ficha']) ? confirmar_ficha_comp(d['ficha']) : card_vacia('Ningún pedido elegido', 'Elige un pedido de la lista para ver qué es y quién lo verificó.');
  return pg(d['titulo'], 'Ventas', b, split(left, right), d['buzon'], d['quien']);
}

export const CONFIRMAR_TEL = { titulo: 'Por confirmar del vendedor, etapa 0', buzon: 1, mes: 'Diciembre 2026', pestanas: VT4, antes: true, despues: true, personas: [], persona: '', banda: [['Por decir qué son', '2', '$28,600 que todavía no cuentan en tu venta.', 'a'], ['Esperan verificación', '0', 'Dirección da la verificación final.', null], ['Verificados en diciembre', '1', '$6,100 eran muestras.', null]], porque: 'Zoho guarda como pedido cosas que no son venta: muestras, traspasos y ventas sin cliente. Di qué es cada uno; mientras tanto no cuenta en ninguna cifra.', filtros: [['Todos', 3, 'n'], ['Por decir qué son', 2, 'a'], ['Esperan verificación', 0, 'n'], ['Verificados', 1, 'g']], filtro: 'Todos', vacio: '', pendientes: ['Por decir qué son', 2, [['SO-1187 · $17,200', '9 dic, a nombre de "Público en general". 24 Chenin Blanc, 12 Rosado y 12 Tinto Joven.', 'Falta decir', 'a', ''], ['SO-1193 · $11,400', '12 dic, a nombre de "Público en general". 12 Tempranillo Gran Reserva y 12 Rosado.', 'Falta decir', 'a', '']]], grupos: [['Verificados', '1', [['SO-1171 · $6,100', '28 nov, Casa Olmo. Eran muestras para la cata del piso. Verificó Eric el 3 dic.', 'Muestras', 'n', '']]]], aviso: ['<b>Eric te preguntó ayer</b> por los dos.', 'Abrir el Buzón', ''] };

export const _CH = { n: MUTED, a: AMB, g: GRN, r: RED, acc: ACC };

export function confirmar_tel(d = CONFIRMAR_TEL) {
  const band = p_band([p_title(d['mes'], undefined, flechas(d['antes'], d['despues'])), p_tabs(d['pestanas'], 'Por confirmar'), p_stats(d['banda'].map(([l, v, t, k], i) => p_stat(l, v, t, undefined, undefined, k, i === 0)).join(''))]);
  const why = p_hint(d['porque']);
  const chips = p_chips(d['filtros'].map(([l, n, k]) => [l, n, _CH[k]]), d['filtro'], '12px 16px 2px');
  const P = d['pendientes'];
  const pend = py.t(P) ? p_block(P[0], P[1], P[2].map(([t, s, tag, k, a], i) => ir((i < P[2].length - 1) ? p_row(t, s, chip(tag, k), undefined, undefined, AMBL) : p_row(t, s, chip(tag, k), false), a)).join(''), 'a') : '';
  const grupos = d['grupos'].map(([h, c, L]) => p_sec(h, p_count(c), L.map(([t, s, tag, k, a], i) => ir(p_row(t, s, chip(tag, k), i < L.length - 1), a)).join(''), 22)).join('');
  const nada = (d['vacio'] && !P && !d['grupos'].length) ? `<p style="color: ${MUTED}; padding: 18px 16px 0;">${d['vacio']}</p>` : '';
  const A = d['aviso'];
  const body = p_top(d['buzon']) + band + _gente(d) + why + chips + pend + grupos + nada + (py.t(A) ? ir(note_card(A[0], A[1]), A[2]) : '') + p_foot('Ventas');
  return [d['titulo'], body];
}

export const VT7 = [...VT6, ...['Lo que viene']];

export const VIENE_COMP = { titulo: 'Lo que viene, semana por semana, idea nueva', buzon: 4, quien: 'Eric · Dirección', panel: '', pestanas: VT7, vista: 'Semana por semana', vivo_k: false, banda: [_s('Próximas 4 semanas', '$379,100', 'Lo que debería entrar del 17 de diciembre al 14 de enero.'), _s('Resurtidos esperados', '$159,400', '31 clientes a los que les toca pedir, por su ritmo y su pedido promedio.'), _s('Primeros pedidos de clientes nuevos', '$34,400', 'De 11 prospectos y leads, por la probabilidad de su etapa.'), _s('Cobranza prometida', '$185,300', 'Lo que 14 clientes dijeron que pagan en estas fechas.')], personas: ['Equipo', 'José Luis', 'Carlos', 'Daniel', 'Tito · casa'], persona: 'Equipo', semanas: { nota: 'Antes de IEPS e IVA', cols: ['17 al 23 dic', '24 al 31 dic', '1 al 7 ene', '8 al 14 ene'], tope: 76300, filas: [['Resurtidos esperados', [58100, 56900, 27900, 16500]], ['Primeros pedidos de clientes nuevos', [6300, 4100, 9800, 14200]], ['Cobranza prometida', [76300, 65400, 25000, 18600]]] }, grande: { nota: 'Por fecha', resto: 'Ver los 56', vacio: '', filas: [['Ya le tocaba', true, 'Resurtido', 'acc', 'Mesón Tula, Condesa', 'Pide cada 33 días y lleva 44. Tiene seguimiento vencido.', 'Carlos', '~$9,800', ''], ['Sáb 19', false, 'Cobranza', 'n', 'La Barra de Ana', 'Prometió pagar ese día.', 'José Luis', '$16,200', ''], ['Dom 20', false, 'Cobranza', 'n', 'Terraza Olivo', 'Prometió pagar ese día.', 'Carlos', '$22,700', ''], ['Hacia el 26 dic', false, 'Resurtido', 'acc', 'Grupo Pinar Polanco', 'Pide cada 14 días.', 'Carlos', '~$15,500', ''], ['Hacia el 27 dic', false, 'Resurtido', 'acc', 'Hotel Piedra Viva', 'Pide cada 25 días. Tiene seguimiento vencido.', 'José Luis', '~$14,800', ''], ['Hacia el 29 dic', false, 'Resurtido', 'acc', 'Hacienda Tres Cruces', 'Pide cada 18 días.', 'José Luis', '~$10,700', ''], ['Hacia el 5 ene', false, 'Cliente nuevo', 'a', 'Restaurante Ébano', 'Primer pedido de $7,500 con 35% de probabilidad.', 'Carlos', '~$2,600', ''], ['Enero', false, 'Cobranza', 'n', 'Distribuidora Altiplano', 'Pago parcial prometido; envíos pausados.', 'Carlos', '$25,000', '']] }, porpersona: [['José Luis', '$131,200'], ['Carlos', '$223,400'], ['Tito · casa', '$24,500']], como: [['Resurtido:', 'el pedido promedio del cliente, en la fecha que marca su ritmo de compra. Los que ya se pasaron cuentan en la primera semana.'], ['Clientes nuevos:', 'el primer pedido que estima Spark por tipo de cuenta, por la probabilidad de su etapa. Quien lleva la cuenta puede ajustarlo.'], ['Cobranza:', 'lo que cada cliente prometió y para cuándo.']], atino: 'Para noviembre esperaba $412,000 y entraron $389,500: 95%.' };

export function _lado_e(antes, nombre, sub, chips, aviso, quienes, resto, pie) {
  return { antes: antes, nombre: nombre, sub: sub, chips: chips, aviso: aviso, quienes: quienes, resto: resto, pie: pie };
}

export const VIENE_EMB_COMP = { titulo: 'Lo que viene, el embudo en dinero, idea nueva', buzon: 4, quien: 'Eric · Dirección', panel: '', pestanas: VT7, vista: 'Embudo', vivo_k: false, banda: [_s('Les toca pedir', '$159,400', '31 clientes en las próximas 4 semanas. 6 ya se pasaron de su fecha.'), _s('Clientes nuevos, al año', '$3,143,400', '51 en el embudo, si todos compran.'), _s('Lo probable de los nuevos', '$1,003,340', 'Al año, por lo que ha cerrado antes cada etapa.'), _s('Próximas 4 semanas', '$379,100', 'Resurtidos, primeros pedidos y cobranza: está en Semana por semana.')], personas: ['Equipo', 'José Luis', 'Carlos', 'Daniel', 'Tito · casa'], persona: 'Equipo', pista: 'Elige una barra para ver quién está ahí.', tocan: { nota: 'Su pedido promedio, en la fecha de su ritmo', total: ['31', '$159,400'], filas: [['Ya les tocaba', true, '6', '$41,300', 73, false], ['17 al 23 dic', false, '6', '$16,800', 30, false], ['24 al 31 dic', false, '6', '$56,900', 100, false], ['1 al 7 ene', false, '7', '$27,900', 49, false], ['8 al 14 ene', false, '6', '$16,500', 29, false]] }, embudo: { nota: 'Lo que valdrían al año si compran', total: ['51', '$3,143,400', '$1,003,340'], filas: [['Leads sin avance', '6', '$83,400', '$8,340', 3, false], ['Contacto inicial', '11', '$380,000', '$57,000', 14, false], ['En proceso', '34', '$2,680,000', '$938,000', 100, true]], pie: 'El valor lo estima Spark por tipo de cuenta, y quien la lleva lo ajusta en la ficha. Los 37 prospectos por contactar no suman: todavía no hay un primer contacto.' }, persigue: [['José Luis', ['9 clientes', '$74,600'], '', ['10 lugares', '$746,000'], '$241,900'], ['Carlos', ['22 clientes', '$84,800'], '', ['28 lugares', '$2,165,000'], '$711,750'], ['Daniel', null, 'Compra por Ópalo', ['7 lugares', '$149,000'], '$41,350'], ['Leads sin avance', null, 'No aplica', ['6 lugares', '$83,400'], '$8,340']], ficha: _lado_e('Clientes nuevos · etapa', 'En proceso', '34 lugares: 14 cuentas y 20 prospectos', [['$2,680,000 al año', 'n'], ['Lo probable $938,000', 'g']], ['13 distribuidores llevan más de 30 días sin contacto.', 'Valen $1,290,000 al año.', 'Verlos en Distribuidores', ''], [['Autoservicio Sierra', 'Cadena de autoservicio · Chihuahua', 'Carlos · 244 días sin contacto', true, '$300,000', 'Estimado', ''], ['Selecta Occidente', 'Cadena de vinaterías · Guadalajara', 'José Luis · contacto hace 12 días', false, '$240,000', 'Ajustado', ''], ['Vinos del Pacífico', 'Distribuidor · Mazatlán', 'Carlos · 272 días sin contacto', true, '$220,000', 'Estimado', ''], ['Abastos del Caribe', 'Distribuidor de hoteles · Cancún', 'Carlos · contacto hace 21 días', false, '$200,000', 'Ajustado', ''], ['Bodega Querétaro Gourmet', 'Distribuidor con tienda · Querétaro', 'José Luis · contacto hace 4 días', false, '$180,000', 'Ajustado', ''], ['Costa Vinos', 'Distribuidor · Puerto Vallarta', 'Carlos · 144 días sin contacto', true, '$160,000', 'Estimado', ''], ['Cava del Golfo', 'Distribuidor · Veracruz', 'Carlos · 111 días sin contacto', true, '$150,000', 'Estimado', ''], ['Selecta Puebla', 'Distribuidor con tienda · Puebla', 'Carlos · 232 días sin contacto', true, '$140,000', 'Estimado', ''], ['Hotel Casa Alameda', 'Hotel boutique · Querétaro', 'José Luis · contacto hace 6 días', false, '$90,000', 'Estimado', ''], ['Restaurante Ébano', 'Restaurante · Monterrey', 'Carlos · contacto ayer', false, '$60,000', 'Estimado', '']], 'Ver los 34', 'Abre uno para ajustar su valor.') };

export const _VV = ['Embudo', 'Semana por semana'];

export function _vistas(activa) {
  return '<div role="group" aria-label="Vista" style="display: inline-flex; padding: 3px; border-radius: 10px; border: 1px solid #6b6862;">' + _VV.map((t) => `<button type="button" ${(t === activa) ? 'aria-pressed="true" ' : ''}`
    + `style="min-height: 38px; padding: 0 14px; border: 0; border-radius: 7px; background: ${(t === activa) ? BANDTXT : 'transparent'}; color: `
    + `${(t === activa) ? INK : BANDTXT}; font-weight: 650;">${t}</button>`).join('') + '</div>';
}

export function _barras(cols, head, rows, total) {
  let out;
  const g = `display: grid; grid-template-columns: ${cols}; gap: 10px; align-items: center;`;
  const hd = `<div style="${g} padding: 0 10px 8px; border-bottom: 1px solid ${RULE}; font-size: 13px; font-weight: 650; color: ${MUTED};">` + head.map(([t, a]) => `<span style="text-align: ${a};">${t}</span>`).join('') + '</div>';
  out = '';
  for (const [label, pct, cells, sel, k] of rows) {
    out += `<button type="button" ${sel ? 'aria-pressed="true" ' : ''}${k ? `data-k="${k}" ` : ''}style="${g}`
    + ` width: 100%; min-height: 52px; padding: 6px 10px; border: 0; border-bottom: 1px solid ${RULE}; background: ${sel ? ACCT : 'transparent'}; color: `
    + `${INK}; text-align: left; font-size: 14.5px;"><span style="font-weight: 650;">${label}</span><span>${bar(pct, null, ACC, sel ? '#e3d2d6' : RULE, 12)}`
    + `</span>` + cells.map(([c, w]) => `<span class="num" style="text-align: right; font-weight: ${w}; white-space: nowrap;">${c}</span>`).join('') + `<span style="display: grid; place-items: center; color: ${CHEV};">${ic('right', 16)}</span></button>`;
  }
  const tot = `<div style="${g} padding: 12px 10px 0; font-size: 14.5px;"><span style="font-weight: 700;">Total</span><span></span>` + total.map((c) => `<span class="num" style="text-align: right; font-weight: 700; white-space: nowrap;">${c}</span>`).join('') + '<span></span></div>';
  return `<div>${hd}${out}${tot}</div>`;
}

export function viene_ficha_comp(F) {
  const A = F['aviso'];
  const who = F['quienes'].map(([n, sub, last, cold, v, src, a]) => `<li style="display: flex; justify-content: space-between; gap: 10px; padding: 10px 0; border-bottom: 1px solid ${RULE};"><span style="min-width: 0;">` + ir(`<a href="#" style="color: ${INK}; font-weight: 700; text-decoration: none;">${n}</a>`, a) + (`<span style="display: block; font-size: 13px; color: ${MUTED};">${sub}</span><span style="display: block; font-size: 13px; margin-top: 2px; color: `
    + `${cold ? RED : MUTED}; font-weight: ${cold ? 650 : 400};">${last}`
    + `</span></span><span style="text-align: right; flex: none;"><span class="num" style="font-weight: 700;">${v}`
    + `</span><span style="display: block; font-size: 12.5px; color: ${MUTED};">${src}</span></span></li>`)).join('');
  const P = [head_card(F['antes'], F['nombre'], F['sub'])];
  if (F['chips'].length) {
    P.push('<div style="display: flex; gap: 6px; flex-wrap: wrap;">' + F['chips'].map(([t, k]) => chip(t, k)).join('') + '</div>');
  }
  if (py.t(A)) {
    P.push(`<div style="border: 1px solid ${AMBL}; background: ${AMBT}; border-radius: 12px; padding: 12px 14px;"><p style="font-size: 14.5px;"><b>${A[0]}</b> `
    + `${A[1]}</p>\n<p style="margin-top: 4px;">${ir(lnk(A[2]), A[3])}</p></div>`);
  }
  P.push(`<div>${h2('Quién está aquí', mut('El de más valor primero'))}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">${who}`
    + `</ul>\n<div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;">`
    + `${F['resto'] ? lnk(F['resto']) : '<span></span>'}<span style="font-size: 13px; color: ${MUTED};">${F['pie']}</span></div></div>`);
  return card(P.join('\n'));
}

export function viene_comp(d = VIENE_COMP) {
  let E, T, a, al, body, ca, cb, e, per, prow_, right;
  const b = band('Lo que viene', d['pestanas'], 'Lo que viene', _stats(d['banda']), _vistas(d['vista']));
  const gente = d['personas'].length ? filt([status_tabs(d['personas'].map((n) => [n, '', 'n']), d['persona'])]) : '';
  if (d['vista'] === 'Embudo') {
    T = d['tocan'];
    E = d['embudo'];
    ca = '150px minmax(60px, 1fr) 62px 104px 16px';
    a = sec_h('Clientes que ya compran: les toca pedir', mut(T['nota'])) + _barras(ca, [['Cuándo', 'left'], ['', 'left'], ['Clientes', 'right'], ['Pedido esperado', 'right'], ['', 'left']], T['filas'].map(([l, tarde, n, v, pct, sel]) => [tarde ? chip(l, 'a') : l, pct, [[n, 400], [v, 650]], sel, d['vivo_k'] ? `toca:${l}` : '']), T['total']);
    cb = '150px minmax(60px, 1fr) 62px 104px 104px 16px';
    e = '<section style="margin-top: 32px;">' + sec_h('Clientes nuevos: el embudo', mut(E['nota'])) + _barras(cb, [['Etapa', 'left'], ['', 'left'], ['Lugares', 'right'], ['Valor al año', 'right'], ['Lo probable', 'right'], ['', 'left']], E['filas'].map(([l, n, v, p, pct, sel]) => [l, pct, [[n, 400], [v, 650], [p, 400]], sel, d['vivo_k'] ? `etapa:${l}` : '']), E['total']) + `<p style="font-size: 13.5px; color: ${MUTED}; margin-top: 12px;">${E['pie']}</p></section>`;
    al = ['left', 'right', 'right', 'right'];
    prow_ = d['persigue'].map(([n, R, sin, N, pv]) => tr([`<b style="font-weight: 650;">${n}</b>`, py.t(R) ? num(R[1]) + `<div style="font-size: 13px; color: ${MUTED};">${R[0]}</div>` : mut(sin), num(N[1]) + `<div style="font-size: 13px; color: ${MUTED};">${N[0]}</div>`, num(pv, false)], al));
    per = prow_.length ? '<section style="margin-top: 32px;">' + sec_h('Cuánto persigue cada quien') + table(['Quién', 'Les toca pedir', 'Clientes nuevos, al año', 'Lo probable'], prow_, al) + '</section>' : '';
    right = d['panel'] ? d['panel'] : py.t(d['ficha']) ? viene_ficha_comp(d['ficha']) : card_vacia('Ninguna barra elegida', 'Elige una barra para ver quién está ahí y cuánto vale.');
    body = gente + split(hint(d['pista']) + a + e + per, right);
    return pg(d['titulo'], 'Ventas', b, body, d['buzon'], d['quien']);
  }
  const S = d['semanas'];
  const W = S['cols'];
  const n = W.length;
  function cell(v, bold = false) {
    return `<div class="num" style="font-weight: ${bold ? 700 : 650};">$${py.comma(v)}</div>` + (bold ? '' : `<div style="margin-top: 5px; margin-left: auto; width: 100%; max-width: 120px;">${sbar(py.round(v / S['tope'] * 100), null, ACC, RULE, 6)}</div>`);
  }
  al = [...['left'], ...py.mul(['right'], n + 1)];
  const rows = S['filas'].map(([t, vs]) => tr([...[...[`<b style="font-weight: 650;">${t}</b>`], ...vs.map((v) => cell(v))], ...[num(`$${py.comma(py.sum(vs))}`)]], al));
  const tot = py.range(n).map((i) => py.sum(S['filas'].map(([, vs]) => vs[i])));
  rows.push(tr([...[...['<b>Total</b>'], ...tot.map((v) => cell(v, true))], ...[`<span class="num" style="font-size: 17px; font-weight: 700;">$${py.comma(py.sum(tot))}</span>`]], al));
  const sem = sec_h('Semana por semana', mut(S['nota'])) + table([...[...['Qué entra'], ...W], ...['Total']], rows, al);
  const G = d['grande'];
  const al2 = ['left', 'left', 'left', 'left', 'right'];
  const lrows = G['filas'].map(([c, tarde, t, k, a, note, q, v, go]) => ir(tr([tarde ? chip(c, 'a') : mut(nw(c)), chip(t, k), nm(a, note), nw(q), num(v)], al2), go));
  const lst = `<section style="margin-top: 30px;">${sec_h('Lo más grande que viene', mut(G['nota']))}` + (lrows.length ? table(['Cuándo', 'Qué es', 'Cuenta', 'Quién', 'Monto'], lrows, al2) : `<p style="color: ${MUTED}; padding: 18px 0;">${G['vacio']}</p>`) + (G['resto'] ? lnk(G['resto']) : '') + '</section>';
  per = d['porpersona'].length ? card(h2('Por persona') + '<div style="margin-top: -8px;">' + d['porpersona'].map(([a, v]) => lrow(a, v)).join('') + '</div>') : '';
  const C = d['como'];
  const como = card(h2('Cómo se calcula') + C.map(([k, t], i) => `<p style="font-size: 14.5px;${(i === 0) ? ' margin-top: -8px;' : ''}"><b>${k}</b> ${t}</p>`).join('\n') + (d['atino'] ? `\n<div style="border-top: 1px solid ${RULE}; padding-top: 12px;"><p style="font-size: 13px; color: ${MUTED}`
    + `; font-weight: 650;">Qué tan bien atinó</p>\n<p style="font-size: 14.5px; margin-top: 4px;">${d['atino']}</p></div>` : ''));
  right = d['panel'] ? d['panel'] : per + (per ? '<div style="height: 16px;"></div>' : '') + como;
  body = gente + split(sem + lst, right);
  return pg(d['titulo'], 'Ventas', b, body, d['buzon'], d['quien']);
}

export function _bt(label, cuantos, monto, pct, abierta = false, dentro = null, resto = '', k = '') {
  return { label: label, cuantos: cuantos, monto: monto, pct: pct, abierta: abierta, dentro: py.o(dentro, []), resto: resto, k: k };
}

export const VIENE_TEL = { titulo: 'Lo que viene del vendedor, idea nueva', buzon: 1, atras: 'Ventas', dir: false, personas: [], persona: '', heroe: ['Próximas 4 semanas', '$131,200', 'Del 17 de diciembre al 14 de enero'], banda: [['Les toca pedir', '$74,600', '9 clientes. 2 ya se pasaron de su fecha.'], ['Primeros pedidos de clientes nuevos', '$9,700', 'De 3 prospectos, por la probabilidad de su etapa.'], ['Cobranza prometida', '$46,900', '4 clientes dijeron que pagan en estas fechas.']], pista: 'Toca una barra para ver quién está ahí.', tocan: { cuenta: '9 clientes · $74,600', filas: [_bt('Ya les tocaba', '2 clientes', '$19,700', 60, true, [['Vinoteca Salto', 'Pide cada 30 días y lleva 40.', '~$11,600', false, ''], ['Café Arriero', 'Pide cada 28 días y lleva 34.', '~$8,100', false, '']]), _bt('17 al 23 dic', '1 cliente', '$3,200', 10), _bt('24 al 31 dic', '3 clientes', '$33,100', 100), _bt('1 al 7 ene', '2 clientes', '$16,100', 49), _bt('8 al 14 ene', '1 cliente', '$2,500', 8)] }, nuevos: { cuenta: '10 · $746,000 al año', filas: [_bt('Contacto inicial', '3 lugares', '$96,000', 15), _bt('En proceso', '7 lugares', '$650,000', 100)], pie: ['Lo que valdrían al año si compran. Lo probable: ', '$241,900', '. El valor lo estima Spark y tú lo ajustas en la ficha de cada uno.'] }, persigue: [] };

export const VIENE_TEL_DIR = { titulo: 'Lo que viene de Dirección en teléfono, etapa 0', buzon: 4, atras: 'Ventas', dir: true, personas: ['Equipo', 'José Luis', 'Carlos', 'Daniel', 'Tito · casa'], persona: 'Equipo', heroe: ['Próximas 4 semanas', '$379,100', 'Del 17 de diciembre al 14 de enero'], banda: [['Les toca pedir', '$159,400', '31 clientes. 6 ya se pasaron de su fecha.'], ['Primeros pedidos de clientes nuevos', '$34,400', 'Por la probabilidad de cada etapa.'], ['Cobranza prometida', '$185,300', 'Lo que cada cliente dijo que paga en estas fechas.']], pista: 'Toca una barra para ver quién está ahí.', tocan: { cuenta: '31 clientes · $159,400', filas: [_bt('Ya les tocaba', '6 clientes', '$41,300', 73), _bt('17 al 23 dic', '6 clientes', '$16,800', 30), _bt('24 al 31 dic', '6 clientes', '$56,900', 100), _bt('1 al 7 ene', '7 clientes', '$27,900', 49), _bt('8 al 14 ene', '6 clientes', '$16,500', 29)] }, nuevos: { cuenta: '51 · $3,143,400 al año', filas: [_bt('Leads', '6 sin avance', '$83,400', 3), _bt('Contacto inicial', '11 lugares', '$380,000', 14), _bt('En proceso', '34 lugares', '$2,680,000', 100, true, [['Autoservicio Sierra', 'Carlos · 244 días sin contacto', '$300,000', true, ''], ['Selecta Occidente', 'José Luis · contacto hace 12 días', '$240,000', false, ''], ['Vinos del Pacífico', 'Carlos · 272 días sin contacto', '$220,000', true, '']], 'Ver los 34')], pie: ['Lo que valdrían al año si compran. Lo probable: ', '$1,003,340', '. Los 37 prospectos por contactar no suman: todavía no hay un primer contacto.'] }, persigue: [['José Luis', '$746,000', 'lo probable $241,900 · les toca pedir $74,600'], ['Carlos', '$2,165,000', 'lo probable $711,750 · les toca pedir $84,800'], ['Daniel', '$149,000', 'lo probable $41,350 · compra por Ópalo'], ['Leads sin avance', '$83,400', 'lo probable $8,340']] };

export function viene_tel(d = VIENE_TEL) {
  const H = d['heroe'];
  const dr = d['dir'];
  const band = p_band([back(d['atras']), p_title('Lo que viene'), p_hero(H[0], H[1], H[2]), p_stats(d['banda'].map(([l, v, t]) => p_stat(l, v, t)).join(''), false)]);
  const quien = d['personas'].length ? p_chips(d['personas'].map((n) => [n, '', MUTED]), d['persona']) : '';
  function brow(x) {
    const sel = x['abierta'];
    return `<button type="button" ${sel ? 'aria-expanded="true" ' : ''}${x['k'] ? `data-k="${x['k']}" ` : ''}`
    + `style="display: grid; grid-template-columns: 116px 1fr ${dr ? 84 : 78}`
    + `px 16px; gap: 8px; align-items: center; width: 100%; min-height: 56px; padding: 6px 8px; border: 0; border-bottom: 1px solid ${RULE}; background: `
    + `${sel ? ACCT : 'transparent'}; color: ${INK}; text-align: left;"><span><span style="display: block; font-weight: 650; font-size: 14.5px;">`
    + `${x['label']}</span><span class="num" style="display: block; font-size: 13px; color: ${MUTED};">${x['cuantos']}</span></span><span>`
    + `${sbar(x['pct'], null, ACC, sel ? '#e3d2d6' : RULE, 12)}</span><span class="num" style="text-align: right; font-weight: 650;">${x['monto']}`
    + `</span><span style="display: grid; place-items: center; color: ${CHEV};">${ic(sel ? 'down' : 'right', 16)}</span></button>`;
  }
  function inner(n, sub, v, cold, a, line) {
    const col = dr ? `color: ${cold ? RED : MUTED}; font-weight: ${cold ? 650 : 400};` : `color: ${MUTED};`;
    return ir(`<button type="button" style="display: flex; justify-content: space-between; align-items: center; gap: 10px; width: 100%; min-height: 60px; padding: 8px 8px 8px 12px; border: 0; border-bottom: `
    + `${line ? '1px solid ' + RULE : '0'}; background: transparent; color: ${INK}`
    + `; text-align: left;"><span style="min-width: 0;"><span style="display: block; font-weight: 700;">${n}`
    + `</span><span style="display: block; font-size: 13px; ${col}">${sub}</span></span><span class="num" style="font-weight: 650; white-space: nowrap;">${v}`
    + `</span></button>`, a);
  }
  function barras(F) {
    let D_, out;
    out = '';
    for (const x of F) {
      out += brow(x);
      if (x['abierta'] && (x['dentro'].length || x['resto'])) {
        D_ = x['dentro'];
        out += `<div style="border-left: 3px solid ${ACC}; margin: 0 0 4px 8px;">` + D_.map(([n, sub, v, cold, a], i) => inner(n, sub, v, cold, a, i < D_.length - 1)).join('') + (x['resto'] ? `<div style="padding: 0 8px 0 12px;">${p_link(x['resto'])}</div>` : '') + '</div>';
      }
    }
    return out;
  }
  const T = d['tocan'];
  const N = d['nuevos'];
  const res = p_sec('Les toca pedir', p_count(T['cuenta']), barras(T['filas']));
  const nue = p_sec('Clientes nuevos', p_count(N['cuenta']), barras(N['filas']) + (py.t(N['pie']) ? `<p style="font-size: 13.5px; color: ${MUTED}; padding: 10px 0 0;">${N['pie'][0]}<b style="color: ${INK};">${N['pie'][1]}</b>${N['pie'][2]}</p>` : ''), 22);
  const G = d['persigue'];
  const cada = G.length ? p_sec('Cuánto persigue cada quien', '', G.map(([n, v, t], i) => p_kv(n, v, t, i < G.length - 1)).join(''), 22) : '';
  const body = p_top(d['buzon']) + band + quien + p_hint(d['pista']) + res + nue + cada + p_foot('Ventas');
  return [d['titulo'], body];
}
