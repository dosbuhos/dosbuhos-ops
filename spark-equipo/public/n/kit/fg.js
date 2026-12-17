// Written by diseno/kit/convierte.py from diseno/kit/fg.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import * as fv from './fv.js';
import { card, lnk, table, tr } from './desk.js';
import { hint, mut, nw, sbtn, sec_h } from './fd.js';
import { AMBL, FIELD, GRNL, REDL, notas_bloque, p_band, p_count, p_foot, p_kv, p_link, p_row, p_sec, p_sheet, p_stat, p_stats, p_title, p_top, p_yr, sbar, sheet_head } from './fl.js';
import { d_controles, d_drop, opcion, p_grupo, p_orden, quien_pidio, tipo_btns } from './fn.js';
import { _fila, _salud_tel, _urgente_tel, _vacio, ir } from './fv.js';
import { ACC, AMB, AMBT, CARD, GRN, GRNT, GROUND, INK, MUTED, RED, REDT, RULE, btn, chip, h2, ic } from './lib.js';

export function pedido_fila(t, line = true, rule = RULE) {
  const dk = t['k'] ? ` data-k="${py.str(t['k'])}"` : '';
  const ring = (t['prio'] === 'Alta') ? ACC : '#8d877b';
  const pr = (t['prio'] === 'Alta') ? chip('Alta', 'acc') : (t['prio'] === 'Baja') ? chip('Baja', 'n') : '';
  const dot = t['nueva'] ? `<span style="display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; font-weight: 700; color: ${ACC}`
    + `; margin-bottom: 2px;"><span style="width: 8px; height: 8px; border-radius: 50%; background: ${ACC};"></span>Nueva</span>` : '';
  return `<div${dk} style="display: flex; align-items: flex-start; gap: 6px; border-bottom: ${line ? '1px solid ' + rule : '0'}`
    + `; padding: 8px 0;"><button type="button" aria-label="Marcar hecha: ${t['titulo']}`
    + `" style="width: 44px; height: 44px; margin: -4px 0 0 -10px; border: 0; background: transparent; display: grid; place-items: center; flex: none;"><span style="width: 24px; height: 24px; border-radius: 50%; border: 2px solid `
    + `${ring}`
    + `; display: block;"></span></button><button type="button" style="flex: 1; min-width: 0; border: 0; background: transparent; text-align: left; padding: 4px 0 2px; color: `
    + `${INK}; min-height: 44px;">${dot}<span style="display: block; font-weight: 650; font-size: 15.5px; line-height: 1.3;">${t['titulo']}`
    + `</span><span style="display: flex; align-items: center; gap: 6px; font-size: 13.5px; color: ${MUTED}; margin-top: 4px;">${quien_pidio(t['de'])}`
    + `<span>Te la pidió <b style="color: ${INK}; font-weight: 650;">${t['de']}</b> · ${t['cuando']}`
    + `</span></span><span style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 7px;">${pr}${chip(t['due'], t['tono'])}`
    + `${t['ini'] ? chip(t['ini'], 'n') : ''}${py.t(t['extra']) ? chip(t['extra'][0], t['extra'][1]) : ''}</span></button></div>`;
}

export function pide_tel(P) {
  let L, filas, lista;
  const G = P['grupos'];
  lista = '';
  for (const [gi, g] of py.enumerate(G)) {
    L = g[2];
    filas = L.map((t, i) => pedido_fila(t, i < L.length - 1, (g[0] === 'Vencida') ? REDL : RULE)).join('');
    if (g[0] === 'Vencida') {
      lista += `<div style="background: ${REDT}; border: 1px solid ${REDL}; border-radius: 10px; padding: 0 10px; margin: 10px 0 0;">` + p_grupo(g[0], String(g[1])).replace(MUTED, () => RED) + filas + '</div>';
    } else {
      lista += p_grupo(g[0], String(g[1])) + filas;
    }
  }
  if (!G.length) {
    lista = _vacio(P['vacio']);
  }
  const pie = `<div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid ${RULE}`
    + `; margin-top: 2px;"><span style="font-size: 14px; color: ${MUTED};">${P['hechas']}</span>${P['ver'] ? ir(p_link(P['ver']), P['ir']) : ''}</div>`;
  return `<section style="margin: 16px 16px 0; border: 1px solid ${RULE}; border-top: 4px solid ${ACC}; background: ${CARD}`
    + `; border-radius: 12px; padding: 12px 14px 6px;"><div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px;"><h2 style="font-size: 18px; font-weight: 700;">Lo que te pide Dirección</h2>`
    + `${p_count(P['cuenta'])}</div><p style="font-size: 14px; color: ${MUTED}; margin: 2px 0 10px;">${P['nota']}</p>${G.length ? p_orden(P['orden']) : ''}`
    + `${lista}${pie}</section>`;
}

export function inicio_pide_tel(d) {
  const band_ = p_band([p_title(d['fecha'], d['hola']), p_stats(d['banda'].map(([l, v, s, pct, pace, tono, a], i) => ir(p_stat(l, v, s, pct, pace, tono, i === 0), a)).join(''), false)], 8);
  const H = d['hoy'];
  const M = d['mias'];
  const A = d['anio'];
  const hoy = p_sec('Contactar hoy', p_count(H['cuenta']), H['filas'].length ? H['filas'].map(([t, s, tag, k, a], i) => ir(p_row(t, s, undefined, i < H['filas'].length - 1, tag ? `<span style="margin-top: 4px;">${chip(tag, k)}</span>` : ''), a)).join('') : _vacio(H['vacio']) + (py.t(H['enlace']) ? ir(p_link(H['enlace']), H['ir']) : ''));
  const mias = M['filas'].length ? p_sec('Tus pendientes', M['enlace'] ? ir(p_link(M['enlace']), M['ir']) : '', M['filas'].map((t, i) => _fila(t, i < M['filas'].length - 1)).join('')) : '';
  const anio = p_sec(d['anio_titulo'], '', A.map(([l, v, s, pct, pace, tono, a], i) => ir(p_yr(l, v, s, pct, pace, tono, i < A.length - 1), a)).join(''), 22);
  const body = p_top(d['buzon']) + band_ + pide_tel(d['pide']) + ((d['logros'] ?? null) || '') + ((d['seg'] ?? null) || '') + _urgente_tel(d['urgente'], d['calma']) + hoy + mias + anio + _salud_tel(d['salud']) + p_foot('Inicio', undefined, 'Registrar');
  return [d['titulo'], body];
}

export function pedido_hoja(d) {
  let Q;
  const [fondo, borde, tinta] = { r: [REDT, REDL, RED], a: [AMBT, AMBL, AMB], g: [GRNT, GRNL, GRN], n: [CARD, RULE, INK] }[d['cuando'][2]];
  const L = [`<div style="border: 1px solid ${borde}; background: ${fondo}`
    + `; border-radius: 10px; padding: 10px 12px; display: flex; justify-content: space-between; gap: 10px;"><b style="color: ${tinta};">${d['cuando'][0]}`
    + `</b><span style="color: ${tinta}; font-weight: 650;">${d['cuando'][1]}</span></div>`];
  if (d['detalle']) {
    L.push(`<div><p style="font-size: 13px; font-weight: 700; color: ${MUTED}`
    + `; text-transform: uppercase; letter-spacing: .04em;">Lo que pide</p><p style="margin-top: 4px;">${d['detalle']}</p></div>`);
  }
  if (py.t(d['ini'])) {
    L.push(`<div style="border: 1px solid ${RULE}; border-radius: 10px; padding: 10px 12px;"><p style="font-size: 13px; color: ${MUTED}`
    + `; font-weight: 650;">Iniciativa</p><p style="font-weight: 700; margin-top: 2px;">${d['ini']['nombre']}</p><p style="font-size: 14px; color: ${MUTED}`
    + `; margin-top: 2px;">${d['ini']['texto']}</p></div>`);
  }
  if (d['pide']) {
    L.push(`<p style="padding: 10px 12px; border-radius: 10px; background: ${py.str(AMBT)}; border: 1px solid ${py.str(AMBL)}; font-size: 14.5px;">`
    + `${py.str(d['pide'][0])}</p>`);
  }
  if (d['pregunta']) {
    Q = d['pregunta'];
    L.push(`<div style="padding: 10px 12px; border-radius: 10px; border: 1px solid ${py.str(RULE)};"><p style="font-size: 13px; color: ${py.str(MUTED)}`
    + `; font-weight: 650;">Tu pregunta</p><p style="margin-top: 2px;">${py.str(Q[0])}</p><p style="font-size: 14px; margin-top: 6px; color: `
    + `${py.str(!py.t(Q[1]) ? MUTED : INK)};">${py.str(py.t(Q[1]) ? '<b>' + d['de'] + ':</b> ' + Q[1] : 'Sin respuesta todavía.')}</p></div>`);
  }
  const kv = p_kv('Prioridad', (d['prio'] === 'Alta') ? chip('Alta', 'acc') : d['prio']) + p_kv('Cuenta', d['cuenta']) + p_kv(d['ve'][0], d['ve'][1], undefined, false);
  L.push(`<div>${kv}</div>`);
  if (d['hecha']) {
    L.push(`<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 4px;">Qué resultó</p><p>${py.str(d['nota'])}</p></div><div style="display: flex;">`
    + `${py.str(btn('Reabrir', null, 'sec', true, 48))}</div>`);
  } else {
    if (d['cierre']) {
      L.push(`<div><label for="res" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué resultó</label><textarea id="res" rows="3" placeholder="Lo que hiciste y en qué quedó" style="width: 100%; border: 1px solid `
    + `${py.str(FIELD)}; border-radius: 10px; background: ${py.str(GROUND)}; padding: 10px 12px; font: inherit; color: ${py.str(INK)}; resize: none;">`
    + `${py.str(d['nota'])}</textarea>` + (py.t(d['error']) ? `<p role="alert" style="font-size: 13px; color: ${py.str(RED)}; margin-top: 6px;">${py.str(d['error'])}</p>` : '') + '</div>');
    }
    L.push(`<div style="display: flex; flex-direction: column; gap: 8px; margin-top: 4px;">${btn('Marcar hecha', 'check', 'pri', true, 48)}`
    + `<div style="display: flex; gap: 8px;">${btn('Pedir otra fecha', 'cal', 'sec', true)}${btn('Preguntar a ' + d['de'], 'mail', 'sec', true)}`
    + `</div><p style="font-size: 13.5px; color: ${MUTED};">"Pedir otra fecha" le llega a ${d['de']}`
    + ` con tu motivo; la fecha cambia cuando la acepta.</p></div>`);
  }
  if (py.t((d['hilo'] ?? null))) {
    L.push(notas_bloque({ ...d['hilo'], tel: false }));
  }
  const inner = sheet_head(d['kicker'], d['titulo']) + `<div style="padding: 10px 16px 18px; display: flex; flex-direction: column; gap: 14px;">${L.join('')}</div>`;
  return [d['titulo'], p_sheet('Tarea de ' + d['de'], inner, 56)];
}

export function orden_hoja(d) {
  const sec = (t) => `<p style="font-size: 13px; font-weight: 700; color: ${MUTED}; text-transform: uppercase; letter-spacing: .04em; padding: 16px 0 2px;">${t}</p>`;
  const I = d['iniciativas'];
  const inner = sheet_head('', 'Ordenar y filtrar', d['sub'], 24) + '<div style="padding: 0 16px 16px;">' + sec('Ordenar por') + d['ordenes'].map(([t, sub, s]) => opcion(t, s, sub)).join('') + sec('Mostrar') + d['mostrar'].map(([t, sub, s]) => opcion(t, s, sub)).join('') + ((I.length > 1) ? sec((d['titulo_ini'] ?? null) || 'Iniciativa') + I.map(([t, s]) => opcion(t, s)).join('') : '') + `<div style="display: flex; padding-top: 16px;">${btn(d['ver'], null, 'pri', true, 48)}</div></div>`;
  return ['Ordenar y filtrar', p_sheet('Ordenar y filtrar', inner, 40)];
}

export function pedidos_comp(P) {
  let quien, tt, vio;
  const al = P['dir'] ? ['left', 'left', 'left', 'left', 'left', 'left'] : ['left', 'left', 'left', 'left'];
  const pr = (p) => (p === 'Alta') ? chip('Alta', 'acc') : mut(p);
  const rows = [];
  for (const x of P['filas']) {
    tt = `<b style="font-weight: 650;">${x['titulo']}</b>` + (x['ini'] ? `<div style="font-size: 13.5px; color: ${MUTED};">${x['ini']}</div>` : '');
    quien = `<span style="display: inline-flex; align-items: center; gap: 6px;">${quien_pidio(x['de'])}${x['de']}</span>`;
    vio = (x['vio'][1] !== 'n') ? chip(x['vio'][0], x['vio'][1]) : mut(nw(x['vio'][0]));
    rows.push(tr(P['dir'] ? [chip(x['due'], x['tono']), tt, nw(x['para']), nw(quien), vio, pr(x['prio'])] : [chip(x['due'], x['tono']), tt, nw(quien), pr(x['prio'])], al, undefined, x['k']));
  }
  const cab = P['dir'] ? ['Para cuándo', 'Lo que pediste', 'Para', 'La pidió', 'La vio', 'Prioridad'] : ['Para cuándo', 'Lo que te piden', 'La pidió', 'Prioridad'];
  const cuerpo = rows.length ? table(cab, rows, al) : _vacio(P['vacio']);
  const cnt = `<span class="num" style="font-size: 15px; color: ${MUTED}; font-weight: 600;">${P['cuenta']}</span>`;
  return `<section>${sec_h(P['titulo'] + ' ' + cnt, '')}` + d_controles(P['controles'].map(([l, v]) => d_drop(l + ':', v)), P['pedir'] ? btn('Pedir algo', 'plus', 'pri', undefined, 40) : '') + hint(P['nota']) + cuerpo + (`<div style="display: flex; justify-content: space-between; align-items: center; padding-top: 6px;"><span style="font-size: 14px; color: ${MUTED};">`
    + `${P['pie']}</span>${P['ver'] ? ir(lnk(P['ver']), P['ir']) : ''}</div></section>`);
}

export function cumple_card(Q) {
  const F = Q['filas'];
  return card(h2('Quién cumple', `<span style="font-size: 13.5px; color: ${MUTED};">Hechas a tiempo en ${Q['mes']}</span>`) + '<div style="display: flex; flex-direction: column; gap: 14px; margin-top: -4px;">' + F.map(([p, a, t, n, k]) => `<div><div style="display: flex; justify-content: space-between; gap: 8px;"><b>${p}</b><span class="num" style="font-weight: 650;">${a} de ${t}`
    + `</span></div><div style="margin-top: 6px;">${sbar(t ? py.round(a / t * 100) : 0, null, ACC, RULE, 8)}</div><p style="font-size: 13.5px; color: `
    + `${(k === 'r') ? RED : (k === 'g') ? GRN : MUTED}; margin-top: 4px; font-weight: 600;">${n}</p></div>`).join('') + '</div>' + `<p style="font-size: 13.5px; color: ${MUTED};">${Q['nota']}</p>`);
}

export function pediste_tel(P) {
  const F = P['filas'];
  function fila(x, line) {
    const dk = x['k'] ? ` data-k="${py.str(x['k'])}"` : '';
    const vio = (x['vio'][1] !== 'n') ? chip(x['vio'][0], x['vio'][1]) : '';
    return `<button type="button"${dk} style="width: 100%; text-align: left; border: 0; border-bottom: ${line ? '1px solid ' + RULE : '0'}`
    + `; background: transparent; color: ${INK}`
    + `; padding: 10px 0; display: block; min-height: 56px;"><span style="display: block; font-weight: 650; font-size: 15.5px; line-height: 1.3;">`
    + `${x['titulo']}</span><span style="display: block; font-size: 13.5px; color: ${MUTED}; margin-top: 2px;">Para ${x['para']}`
    + `</span><span style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px;">${(x['prio'] === 'Alta') ? chip('Alta', 'acc') : ''}`
    + `${chip(x['due'], x['tono'])}${vio}</span></button>`;
  }
  const lista = F.length ? F.map((x, i) => fila(x, i < F.length - 1)).join('') : _vacio(P['vacio']);
  return `<section style="margin: 16px 16px 0; border: 1px solid ${RULE}; border-top: 4px solid ${ACC}; background: ${CARD}`
    + `; border-radius: 12px; padding: 12px 14px 6px;"><div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px;"><h2 style="font-size: 18px; font-weight: 700;">`
    + `${(P['titulo'] ?? null) || 'Lo que pediste'}</h2>${p_count(P['cuenta'])}</div><p style="font-size: 14px; color: ${MUTED}; margin: 2px 0 4px;">`
    + `${P['nota']}</p>${lista}<div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid ${RULE}`
    + `; margin-top: 2px;">${(P['sin_pedir'] ?? null) ? '<span></span>' : ir(p_link('Pedir algo'), P['pedir'])}`
    + `${P['ver'] ? ir(p_link(P['ver']), P['ir']) : ''}</div></section>`;
}

export function respuesta_pide(R) {
  let Q, resp;
  const L = [];
  if (py.t(R['fecha'])) {
    L.push(`<div style="padding: 12px 14px; border-radius: 12px; background: ${AMBT}; border: 1px solid ${AMBL};"><p style="font-weight: 650;">${R['fecha'][0]}`
    + `</p><p style="font-size: 14px; color: ${MUTED}; margin-top: 2px;">${R['fecha'][1]}`
    + `</p><div style="display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap;">${btn('Aceptar la fecha', 'check', 'pri', false, R['h'])}`
    + `${btn('Dejar la fecha', null, 'sec', false, R['h'])}</div></div>`);
  }
  if (py.t(R['pregunta'])) {
    Q = R['pregunta'];
    resp = Q[2] ? `<p style="font-size: 14px; margin-top: 6px;"><b>Respuesta:</b> ${py.str(Q[2])}</p>` : `<label for="resp" style="display: block; font-size: 14px; font-weight: 700; margin: 10px 0 6px;">Tu respuesta</label><textarea id="resp" rows="2" style="width: 100%; border: 1px solid `
    + `${FIELD}; border-radius: 10px; background: ${GROUND}; padding: 10px 12px; font: inherit; color: ${INK}; resize: none;">${R['texto']}</textarea>` + (R['error'] ? `<p role="alert" style="font-size: 13px; color: ${py.str(RED)}; margin-top: 6px;">${py.str(R['error'])}</p>` : '') + `<div style="display: flex; margin-top: 8px;">${btn('Responder', null, 'pri', false, R['h'])}</div>`;
    L.push(`<div style="padding: 12px 14px; border-radius: 12px; border: 1px solid ${RULE};"><p style="font-size: 13px; color: ${MUTED}; font-weight: 650;">`
    + `${Q[0]}</p><p style="margin-top: 2px;">${Q[1]}</p>${resp}</div>`);
  }
  return L.join('');
}

export function pide_acciones(A) {
  let Q;
  const L = [];
  if (A['pide']) {
    L.push(`<p style="padding: 10px 12px; border-radius: 10px; background: ${AMBT}; border: 1px solid ${AMBL}; font-size: 14.5px;">${A['pide']}</p>`);
  }
  if (A['pregunta'].length) {
    Q = A['pregunta'];
    L.push(`<div style="padding: 10px 12px; border-radius: 10px; border: 1px solid ${RULE};"><p style="font-size: 13px; color: ${MUTED}`
    + `; font-weight: 650;">Tu pregunta</p><p style="margin-top: 2px;">${Q[0]}</p><p style="font-size: 14px; margin-top: 6px; color: ${!Q[1] ? MUTED : INK}`
    + `;">${Q[1] ? '<b>' + A['de'] + ':</b> ' + Q[1] : 'Sin respuesta todavía.'}</p></div>`);
  }
  if (!A['hecha']) {
    L.push(`<div style="display: flex; flex-wrap: wrap; gap: 6px;">${sbtn('Pedir otra fecha', undefined, 'cal')}`
    + `${sbtn('Preguntar a ' + A['de'], undefined, 'mail')}</div>`);
  }
  return L.join('');
}

export function _caja(tel, inner, k = '') {
  const dk = k ? ` data-k="${py.str(k)}"` : '';
  return `<section${dk} style="${tel ? 'margin: 12px 16px 0;' : 'margin-bottom: 12px;'} border: 1px solid ${RULE}; background: ${CARD}`
    + `; border-radius: 12px; padding: 12px 14px 14px;">${inner}</section>`;
}

export function por_confirmar(P) {
  const tel = P['tel'];
  const F = P['filas'];
  const cab = `<div style="${tel ? 'padding: 18px 16px 0;' : 'margin-bottom: 8px;'}`
    + ` display: flex; justify-content: space-between; align-items: baseline; gap: 8px;"><h2 style="font-size: ${tel ? 17 : 17}`
    + `px; font-weight: 700;">Pedidos por decir qué son</h2>${p_count(P['cuenta'])}</div>`;
  const cajas = F.map((x) => _caja(tel, `<p style="font-size: 13.5px; color: ${MUTED};"><b style="color: ${INK};">Pedido por confirmar</b> · ${x['cab']}`
    + `</p><p style="font-weight: 650; margin-top: 4px;">${x['titulo']}</p><p style="font-size: 14px; color: ${MUTED};">${x['texto']}</p>`
    + `${tipo_btns(x['elegido'])}`, x['k'])).join('');
  return cab + cajas + `<p style="font-size: 13.5px; color: ${MUTED}; ${tel ? 'padding: 8px 16px 0;' : 'margin: -2px 0 18px;'}">${P['nota']}</p>`;
}

export function piden_tareas(P) {
  const tel = P['tel'];
  const cab = `<div style="${tel ? 'padding: 18px 16px 0;' : 'margin-bottom: 8px;'}`
    + ` display: flex; justify-content: space-between; align-items: baseline; gap: 8px;"><h2 style="font-size: 17px; font-weight: 700;">Lo que te piden en las tareas</h2>`
    + `${p_count(P['cuenta'])}</div>`;
  return cab + P['filas'].map((x) => _caja(tel, `<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin-bottom: 8px;"><p style="font-size: 14px; font-weight: 650;">`
    + `${x['cab']}</p>${ir(lnk('Abrir'), x['ir'])}</div>${x['html']}`, x['k'])).join('');
}

export function _pd(k, titulo, de, cuando, due, tono, prio = 'Normal', ini = '', nueva = false) {
  return { k: k, titulo: titulo, de: de, cuando: cuando, due: due, tono: tono, prio: prio, ini: ini, nueva: nueva, extra: null };
}

export const PIDE_JL = { cuenta: '5 por hacer', nota: 'Eric y Carlos. Ven cuándo la abres y cuándo la terminas.', orden: 'por fecha, todas', grupos: [['Vencida', 1, [_pd('', 'Agendar la cata en Querétaro con 6 restaurantes', 'Eric', 'el 9 dic', 'Vencida 2 días', 'r', 'Alta', 'Querétaro 2027')]], ['Hoy', 1, [_pd('', 'Mandar la lista de 15 restaurantes de lujo de San Miguel', 'Eric', 'ayer', 'Hoy', 'a', 'Alta', 'San Miguel de lujo', true)]], ['Esta semana', 1, [{ ..._pd('', 'Llamar a las 2 cuentas cerca del 8%', 'Carlos', 'el 14 dic', 'Vie 18', 'n', 'Normal', 'Bonificación 8%'), extra: ['Carlos te contestó', 'acc'] }]], ['Después', 2, [_pd('', 'Proponer 2 fechas fijas de capacitación en enero', 'Eric', 'el 11 dic', 'Lun 21', 'n', 'Normal', 'Capacitaciones 2027'), _pd('', 'Completar el directorio de tus cuentas', 'Eric', 'el 1 dic', 'Lun 28', 'n', 'Baja', 'Directorio al día')]]], hechas: '1 hecha esta semana', ver: 'Ver las hechas', ir: '', vacio: 'Dirección no te ha pedido nada por ahora.' };

export const INICIO_PIDE_TEL = { titulo: 'Inicio de José Luis, lo que le pide Dirección arriba', buzon: 1, fecha: 'Miércoles 16 de diciembre', hola: 'Hola, José Luis', banda: [['Contactos esta semana', '14 de 30', 'Al miércoles el ritmo pide 18. Te faltan 4.', 47, 60, null, ''], ['Venta de diciembre', '$112,300', '70% de $160,000. Vas $29,719 arriba del ritmo.', 70, 52, null, ''], ['CRM de la semana', 'Faltan 2 fechas', 'Y 1 vencida. Cierra el lunes 21 a las 9 pm.', null, null, 'r', '']], pide: PIDE_JL, urgente: [['2 contactos sin próxima fecha y 1 cuenta vencida', 'Bistró Corredor, Café Arriero y 1 más. Si el lunes siguen así, la semana cuesta 5% de tu comisión.', 'CRM', 'r', ''], ['1 lead por contactar', 'Andrea Solís. Llegó ayer por correo.', '1 día', 'a', '']], calma: '', hoy: { cuenta: '4 cuentas', vacio: '', enlace: '', ir: '', filas: [['La Mezcalera del Jardín', 'Confirmar fecha de la cata con el equipo de piso.', '', '', ''], ['Vinoteca Salto', 'Ofrecer el resurtido antes de Navidad.', 'Ya le tocaba pedir', 'a', '']] }, mias: { enlace: '', ir: '', filas: [{ k: '', titulo: 'Llevar muestras a Hotel Piedra Viva', sub: 'La agregaste tú', cuando: 'Jue 17', tono: 'n', prioridad: 'Normal', campana: '' }] }, anio: [['Venta del año', '$1,284,600', '92% de $1,397,500. Vas $35,481 abajo de la meta a la fecha.', 92, 94, null, ''], ['Contactos del año', '310 de 468', 'Desde el 31 de agosto. La meta es de 30 por semana.', 66, null, null, '']], anio_titulo: 'Tu año', salud: { cuenta: '1 aviso', vacio: '', filas: [['Vinoteca Salto y Café Arriero ya debían pedir', 'Pedidos esperados por $19,700.', '']] } };

export const PEDIDO_HOJA = { kicker: 'Te la pidió Eric · el 9 de diciembre', titulo: 'Agendar la cata en Querétaro con 6 restaurantes', de: 'Eric', cuando: ['Vencida hace 2 días', 'Era para el lunes 14', 'r'], detalle: 'Invita a 6 restaurantes de Querétaro a una cata en la bodega o en un restaurante que pagamos nosotros. Manda a Eric la fecha y la lista de invitados.', ini: { nombre: 'Querétaro 2027', texto: 'Va en 2 de 6 tareas.' }, prio: 'Alta', cuenta: 'Ninguna en particular', ve: ['Eric la ve', 'Abierta hoy, 9:12'], pide: null, pregunta: null, hecha: false, nota: '', error: '', cierre: false };

export const ORDEN_HOJA = { sub: 'Lo que te pide Dirección', ordenes: [['Para cuándo', 'Lo vencido primero, luego hoy, esta semana y después.', true], ['Prioridad', 'Alta, normal, baja; dentro de cada una, por fecha.', false], ['Quién la pidió', 'Eric, luego Carlos.', false], ['Iniciativa', '', false]], mostrar: [['Por hacer', '5', true], ['Hechas', '1 esta semana', false]], iniciativas: [['Todas', true], ['Querétaro 2027', false], ['San Miguel de lujo', false], ['Bonificación 8%', false], ['Capacitaciones 2027', false]], ver: 'Ver 5 tareas' };

export function _fp(k, due, tono, titulo, ini, para, de, vio, vk, prio) {
  return { k: k, due: due, tono: tono, titulo: titulo, ini: ini, para: para, de: de, vio: [vio, vk], prio: prio };
}

export const PEDISTE_COMP = { titulo: 'Lo que pediste', cuenta: '10', dir: true, pedir: true, controles: [['Ordenar', 'Para cuándo'], ['Iniciativa', 'Todas'], ['Mostrar', 'Por hacer']], nota: 'Lo vencido primero. A cada quien le llega arriba de su Inicio, con tu nombre; "La vio" dice si ya la abrió.', filas: [_fp('', 'Vencida 6 días', 'r', 'Proponer los vinos de cierre de inicio de año', 'Cierres de inicio de año', 'Carlos', 'Eric', 'Abierta el 10 dic', 'n', 'Alta'), _fp('', 'Vencida 2 días', 'r', 'Agendar la cata en Querétaro con 6 restaurantes', 'Querétaro 2027', 'José Luis', 'Eric', 'Abierta hoy', 'n', 'Alta'), _fp('', 'Hoy', 'a', 'Mandar la lista de 15 restaurantes de lujo de San Miguel', 'San Miguel de lujo', 'José Luis', 'Eric', 'Sin abrir', 'a', 'Alta'), _fp('', 'Vie 18', 'n', 'Agendar la cata en Monterrey con Vinpar', 'Monterrey con Vinpar', 'Carlos', 'Eric', 'Pide otra fecha', 'a', 'Alta'), _fp('', 'Vie 18', 'n', 'Llamar a las 2 cuentas cerca del 8%', 'Bonificación 8%', 'José Luis', 'Carlos', 'Abierta ayer', 'n', 'Normal'), _fp('', 'Mar 22', 'n', 'Reporte de venta por cuenta de Ópalo', '', 'Daniel', 'Carlos', 'Preguntó algo', 'a', 'Normal')], pie: 'José Luis 5 por hacer · Carlos 4 · Daniel 1', ver: 'Ver las 10', ir: '', vacio: 'No has pedido nada por ahora.' };

export const CUMPLE = { mes: 'diciembre', nota: 'Lo que pide Carlos cuenta igual. La revisión del lunes empieza por aquí.', filas: [['José Luis', 4, 6, '1 vencida', 'r'], ['Carlos', 2, 5, '1 vencida, 1 sin abrir', 'r'], ['Daniel', 1, 1, 'Al día', 'g']] };

export const PEDISTE_TEL = { cuenta: '10 por hacer', nota: '2 vencidas y 2 sin abrir.', pedir: '', ver: 'Ver las 10', ir: '', vacio: 'No has pedido nada por ahora.', filas: [{ k: '', titulo: 'Proponer los vinos de cierre de inicio de año', para: 'Carlos', due: 'Vencida 6 días', tono: 'r', vio: ['Abierta el 10 dic', 'n'], prio: 'Alta' }, { k: '', titulo: 'Agendar la cata en Querétaro con 6 restaurantes', para: 'José Luis', due: 'Vencida 2 días', tono: 'r', vio: ['Abierta hoy', 'n'], prio: 'Alta' }, { k: '', titulo: 'Mandar la lista de 15 restaurantes de lujo de San Miguel', para: 'José Luis', due: 'Hoy', tono: 'a', vio: ['Sin abrir', 'a'], prio: 'Alta' }] };

export const RESPUESTA = { h: 40, fecha: ['Carlos pide moverla al lunes 21', 'Vinpar cierra por inventario hasta el 19.'], pregunta: null, texto: '', error: '' };

export function g_d_inicio() {
  return fv.inicio_comp({ ...fv.INICIO_COMP, titulo: 'Inicio de Dirección con lo que pediste', arriba: pedidos_comp(PEDISTE_COMP), lado: cumple_card(CUMPLE) });
}

export function g_p_dir_inicio() {
  return fv.inicio_dir_tel({ ...fv.INICIO_DIR_TEL, titulo: 'Inicio de Dirección en teléfono con lo que pediste', arriba: pediste_tel(PEDISTE_TEL) });
}

export function g_d_tarea() {
  return fv.tareas_comp({ ...fv.TAREAS_COMP, ficha: { ...fv.TAREAS_COMP['ficha'], extra: respuesta_pide(RESPUESTA) } });
}

export function g_p_tarea_dir() {
  return fv.tarea_tel({ ...fv.TAREA_TEL, extra: respuesta_pide({ ...RESPUESTA, h: 44, fecha: null, pregunta: ['Pregunta de José Luis · hoy', '¿La cata puede ser en el restaurante y no en la bodega?', ''] }) });
}

export function g_d_tarea_rep() {
  return fv.tareas_comp({ ...fv.TAREAS_COMP, ficha: { ...fv.TAREAS_COMP['ficha'], admin: false, extra: pide_acciones({ de: 'Eric', pide: 'Pediste moverla al lunes 21. Eric todavía no contesta.', pregunta: ['¿Los precios van con o sin IVA?', 'Sin IVA, como en la lista 2027.'], hecha: false }) } });
}

export const CONFIRMAR = { cuenta: '2', nota: 'Elige qué es y, si hace falta, escribe a quién se le vendió. Dirección lo verifica después; mientras tanto no cuenta en ninguna cifra.', filas: [{ k: '', cab: 'SO-1193 · 12 dic', titulo: 'Público en general · $11,400', texto: 'Va a nombre de "Público en general". No cuenta como venta hasta que digas qué es.', elegido: '' }, { k: '', cab: 'SO-1187 · 9 dic', titulo: 'Público en general · $17,200', texto: 'Va a nombre de "Público en general". No cuenta como venta hasta que digas qué es.', elegido: '' }] };

export function g_p_buzon() {
  return fv.buzon_tel({ ...fv.BUZON_TEL, arriba: por_confirmar({ ...CONFIRMAR, tel: true }) });
}

export function g_d_buzon() {
  return fv.buzon_comp({ ...fv.BUZON_COMP, arriba: piden_tareas({ tel: false, cuenta: '2', filas: [{ k: '', cab: 'Carlos · Agendar tres catas virtuales', html: respuesta_pide(RESPUESTA), ir: '' }, { k: '', cab: 'Daniel · Reporte de venta por cuenta de Ópalo', html: respuesta_pide({ ...RESPUESTA, fecha: null, pregunta: ['Pregunta de Daniel · ayer', '¿Solo Ópalo Polanco o también Ópalo Roma?', ''] }), ir: '' }] }) });
}

export const SEG = { tel: true, abierto: true, titulo: 'Seguimientos del CRM', cuenta: '3', tono: 'r', nota: '1 vencido. Cuentas que Spark sacó del CRM: reconectar, el 8%, cobranza y seguimientos atrasados. No son pedidos de Dirección.', filas: [{ k: '31', titulo: 'Casa Olmo: cobrar la factura vencida', sub: 'Casa Olmo · Seguimientos vencidos', due: 'Vencida 2 días', tono: 'r' }, { k: '12', titulo: 'Reconectar con Fonda Ámbar: compra menos que hace un año', sub: 'Fonda Ámbar · Reconectar clientes', due: 'Vie 18', tono: 'n' }], ver: 'Ver en Tareas', ir: '#/tareas' };

export function seg_bloque(S = SEG) {
  let filas;
  const F = S['filas'];
  const head = `<button type="button" aria-expanded="${S['abierto'] ? 'true' : 'false'}`
    + `" style="width: 100%; min-height: 52px; display: flex; align-items: center; gap: 10px; border: 0; background: transparent; color: ${INK}`
    + `; text-align: left; padding: 0;"><span style="flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; flex-wrap: wrap;"><span style="font-size: `
    + `${S['tel'] ? 17 : 17.5}px; font-weight: 700;">${S['titulo']}</span>${chip(S['cuenta'], S['tono'])}</span>${ic(S['abierto'] ? 'x' : 'down', 18)}`
    + `</button>`;
  filas = '';
  if (S['abierto']) {
    filas = py.iter(F).map((x) => `<button type="button" data-k="${py.str(x['k'])}" style="width: 100%; display: block; border: 0; border-top: 1px solid ${py.str(RULE)}`
    + `; background: transparent; color: ${py.str(INK)}`
    + `; text-align: left; padding: 10px 0; min-height: 52px;"><span style="display: block; font-weight: 650; line-height: 1.3;">${py.str(x['titulo'])}`
    + `</span><span style="display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin-top: 5px;">${py.str(chip(x['due'], x['tono']))}`
    + `<span style="font-size: 13.5px; color: ${py.str(MUTED)};">${py.str(x['sub'])}</span></span></button>`).join('') + `<div style="border-top: 1px solid ${py.str(RULE)}; padding-top: 8px;">${py.str(ir(lnk(S['ver']), S['ir']))}</div>`;
  }
  return `<section data-seg style="margin: ${S['tel'] ? '16px 16px 0' : '18px 0 0'}; border: 1px solid ${RULE}; background: ${CARD}`
    + `; border-radius: 12px; padding: 4px 14px ${S['abierto'] ? '12px' : '10px'};">${head}<p style="font-size: 13.5px; color: ${MUTED}; margin-top: -4px;">`
    + `${S['nota']}</p>${filas}</section>`;
}
