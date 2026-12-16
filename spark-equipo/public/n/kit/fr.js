// Written by diseno/kit/convierte.py from diseno/kit/fr.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import { band, card, lnk, nm, split, table, tr } from './desk.js';
import { DISC, MED, RT, _corto, _lugar, _marca, _peso, _premios, _pts, li, rsearch } from './fc.js';
import { acts, filt, hint, kvd, mut, num, nw, pg, sbtn, sec_h, segl } from './fd.js';
import { CHEV, FIELD, d_stat, p_band, p_chips, p_count, p_foot, p_hint, p_link, p_row, p_sec, p_tabs, p_top } from './fl.js';
import { card_vacia } from './fs.js';
import { ir } from './fv.js';
import { ACC, ACCT, BANDTXT, CARD, GRN, INK, MUTED, RULE, btn, chip, h2, ic, status_tabs } from './lib.js';
import { head_card } from './r3.js';

export function _dk(k) {
  return k ? ` data-k="${py.str(k)}"` : '';
}

export function _busca(d, ph, w = 300) {
  if (d['busca'] == null) {
    return rsearch(ph, w);
  }
  return `<label style="display: flex; align-items: center; gap: 8px; min-height: 44px; min-width: ${w}`
    + `px; border-radius: 10px; background: #5a5852; padding: 0 12px; color: ${BANDTXT};">${ic('search', 18)}<input id="busca-rec" value="${d['busca']}`
    + `" placeholder="${ph}`
    + `" autocomplete="off" style="flex: 1; min-width: 0; min-height: 42px; border: 0; outline: 0; background: transparent; font: inherit; color: ${BANDTXT}`
    + `;"></label>`;
}

export function _rband(d, ph = 'Buscar ficha, vino, precio o premio') {
  const der = !d['boton'] ? _busca(d, ph) : `<div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">${_busca(d, ph)}${btn(d['boton'], 'plus', 'band')}</div>`;
  return band('Recursos', d['pestanas'], d['pestana'], d['banda'].map(([l, v, t, k]) => d_stat(l, v, t, undefined, undefined, undefined, undefined, k)), der);
}

export const _BANDA = [['Materiales', '35', '12 fichas, 2 listas de precios, 3 presentaciones y 18 fotos.', null], ['Compartidos en diciembre', '46', 'El más compartido: la ficha del Chenin Blanc 2024, 14 veces.', null], ['Promoción vigente', 'Bonificación 8%', 'Hasta el 31 de diciembre. 4 cuentas ya la ganaron y 6 están cerca.', null], ['Lista de precios 2027', 'Falta', 'Compromiso de Dirección para el jueves 17.', 'a']];

export const _FILTROS = [['Fichas', 12, 'n'], ['Listas de precios', 2, 'n'], ['Presentaciones', 3, 'n'], ['Fotos', 18, 'n'], ['Dónde nos venden', 14, 'n']];

export const RECURSOS_COMP = { titulo: 'Recursos, materiales de venta, etapa 0', buzon: 4, quien: 'Eric · Dirección', panel: '', pestanas: RT, pestana: 'Materiales de venta', busca: null, boton: 'Agregar material', banda: _BANDA, promos: { enlace: ['Abrir en Plan', ''], filas: [['Bonificación 8%', 'El cliente que sube 20% su compra del trimestre recibe 8% en vino.', 'Hasta el 31 dic', 'g', '4 cuentas ya la ganaron y 6 están cerca.'], ['Cierres de inicio de año', 'Grenache 2021 y Malbec 2020 a precio especial, hasta agotar.', 'Empieza el 5 ene', 'n', 'Carlos entrega la lista de vinos y precios el 19 dic.']] }, filtros: _FILTROS, filtro: 'Fichas', pista: 'La más compartida del mes primero. Una fila abre el material; el botón lo manda por WhatsApp sin abrirlo.', columnas: [['Material', 'left'], ['Formato', 'left'], ['Idioma', 'left'], ['Compartido en dic', 'right'], ['', 'right']], filas: [{ t: 'Chenin Blanc 2024', d: 'Ficha técnica y nota de cata', muts: ['PDF · 2 páginas', 'Español e inglés'], nums: ['14'], sel: true, clave: '' }, { t: 'Rosado 2025', d: 'Ficha técnica', muts: ['PDF · 2 páginas', 'Español e inglés'], nums: ['9'], sel: false, clave: '' }, { t: 'Grenache Gran Reserva 2019', d: 'Ficha técnica · Gran Oro en Bruselas 2024', muts: ['PDF · 2 páginas', 'Español'], nums: ['7'], sel: false, clave: '' }, { t: 'Tinto Joven Syrah 2023', d: 'Ficha técnica', muts: ['PDF · 2 páginas', 'Español'], nums: ['5'], sel: false, clave: '' }, { t: 'Sauvignon Blanc 2024', d: 'Ficha técnica y nota de cata', muts: ['PDF · 2 páginas', 'Español e inglés'], nums: ['4'], sel: false, clave: '' }, { t: 'Tempranillo Gran Reserva 2022', d: 'Ficha técnica', muts: ['PDF · 2 páginas', 'Español'], nums: ['3'], sel: false, clave: '' }], vacio: '', resto: 'Ver las 12 fichas', reglas: true, ficha: { antes: 'Ficha técnica y nota de cata · PDF', nombre: 'Chenin Blanc 2024', sub: '2 páginas · español e inglés · actualizada el 3 de noviembre', guardado: '', acciones: [['Abrir', 'doc'], ['Copiar liga', null]], principal: ['Mandar por WhatsApp', 'wa'], compartida: ['14 veces', [['José Luis', '8'], ['Carlos', '4'], ['Daniel', '2']]], enviados: [[['Restaurante Ébano', 'Carlos · ayer, por WhatsApp'], ['Bodega Querétaro Gourmet', 'José Luis · 12 dic, por WhatsApp'], ['Rosa de Sal', 'José Luis · 10 dic, por correo']], 'Ver los 14'], reglas: [], enlaces: [['Cambiar el archivo', ''], ['Quitar', '']] } };

export function ficha_material(F) {
  const P = [head_card(F['antes'], F['nombre'], F['sub'])];
  if (F['guardado']) {
    P.push(`<p role="status" style="font-size: 14px; color: ${GRN}; font-weight: 650;">${F['guardado']}</p>`);
  }
  if (py.t(F['principal'])) {
    P.push(acts(F['acciones'], F['principal']));
  }
  const C = F['compartida'];
  if (py.t(C)) {
    P.push(`<div>${h2('Compartida en diciembre', mut(C[0]))}<div style="margin-top: 4px;">${C[1].map(([n, v]) => kvd(n, v)).join('')}</div></div>`);
  }
  const E = F['enviados'];
  if (py.t(E)) {
    P.push(`<div>${h2('A quién se le mandó')}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">\n${E[0].map(([n, s]) => li(n, s)).join('')}</ul>`
    + `${lnk(E[1])}</div>`);
  }
  if (F['reglas'].length) {
    P.push(`<ul style="list-style: none; padding: 0; margin: -8px 0 0;">${F['reglas'].map(([n, s]) => li(n, s)).join('')}</ul>`);
  }
  const L = F['enlaces'];
  if (L.length) {
    P.push(`<div style="display: flex; gap: 4px 18px; flex-wrap: wrap; border-top: 1px solid ${RULE}; padding-top: 8px;">` + L.map(([t, a]) => ir((t.startsWith('Quitar') || t.startsWith('Toca otra vez')) ? `<a href="#" style="color: ${MUTED}; font-weight: 650; min-height: 44px; display: inline-flex; align-items: center;">${t}</a>` : lnk(t), a)).join('') + '</div>');
  }
  return card(P.join('\n'));
}

export function _wa(t) {
  return `<button type="button" aria-label="Mandar por WhatsApp" style="width: 40px; height: 40px; border-radius: 10px; border: 1px solid ${FIELD}`
    + `; background: transparent; color: ${INK}; display: inline-grid; place-items: center;">${ic('wa', 18)}</button>`;
}

export function _promos_comp(PR) {
  if (!py.t(PR)) {
    return '';
  }
  function promo(t, d, when, k, mine) {
    return `<div style="flex: 1 1 320px; min-width: 0; padding: 12px 16px; border-radius: 12px; border: 1px solid ${RULE}; background: ${CARD}`
    + `;"><div style="display: flex; justify-content: space-between; gap: 8px; align-items: flex-start;"><b>${t}</b>${chip(when, k)}`
    + `</div><p style="font-size: 14.5px; margin-top: 4px;">${d}</p><p style="font-size: 13.5px; color: ${MUTED}; margin-top: 4px;">${mine}</p></div>`;
  }
  return sec_h('Promociones', ir(lnk(PR['enlace'][0]), PR['enlace'][1])) + '<div style="display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 26px;">' + PR['filas'].map(([t, x, w, k, m]) => promo(t, x, w, k, m)).join('') + '</div>';
}

export function _reglas_comp() {
  return `<a href="#" style="display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 22px; padding: 12px 0; border-top: 1px solid `
    + `${RULE}; border-bottom: 1px solid ${RULE}; color: ${INK}`
    + `; text-decoration: none;"><span><b style="font-weight: 700;">Reglas del equipo</b><br><span style="font-size: 14px; color: ${MUTED}`
    + `;">CRM semanal, comisión y KPIs: cómo se mide el trabajo</span></span>${ic('right', 18, CHEV)}</a>`;
}

export function recursos_comp(d = RECURSOS_COMP) {
  const al = d['columnas'].map(([, a]) => a);
  const rows = d['filas'].map((x) => tr([...[...[...[nm(x['t'], x['d'])], ...x['muts'].map((m) => mut(nw(m)))], ...x['nums'].map((c) => num(c, false))], ...[_wa(x['t'])]], al, x['sel'], x['clave']));
  const lista = rows.length ? table(d['columnas'].map(([t]) => t), rows, al) : `<p style="color: ${MUTED}; padding: 18px 0;">${d['vacio']}</p>`;
  const left = _promos_comp(d['promos']) + filt([status_tabs(d['filtros'].map(([l, n, k]) => [l, n, k]), d['filtro'])]) + (d['pista'] ? hint(d['pista']) : '') + lista + (d['resto'] ? lnk(d['resto']) : '') + (d['reglas'] ? _reglas_comp() : '');
  const right = d['panel'] ? d['panel'] : py.t(d['ficha']) ? ficha_material(d['ficha']) : card_vacia('Ningún material elegido', 'Elige uno de la lista para abrirlo, copiar su liga o mandarlo.');
  return pg(d['titulo'], 'Recursos', _rband(d), split(left, right), d['buzon'], d['quien']);
}

export const DONDE_COMP = { titulo: 'Recursos, dónde nos venden, etapa 0', buzon: 4, quien: 'Eric · Dirección', pestanas: RT, pestana: 'Materiales de venta', busca: null, boton: 'Agregar material', banda: _BANDA, filtros: _FILTROS, filtro: 'Dónde nos venden', pista: 'A quién mandar a un cliente que pregunta dónde comprar. En el Bajío y Querétaro vende directo la bodega.', grupos: [{ titulo: 'México: distribuidores', cuenta: '4', titulos: ['Plaza', 'Distribuidor', 'Para pedir'], al: ['left', 'left', 'left'], nw: false, mut: true, nota: '', filas: [['Ciudad de México y Centro', 'Ópalo Distribución', 'Renata Solís, ventas · 55 5555 0131'], ['Monterrey', 'Norvin', 'Héctor Garza, compras · 81 5555 0132'], ['Los Cabos', 'Cava Los Cabos', 'Paula Meza, ventas · 624 555 0133'], ['Cancún y Riviera Maya', 'Distribuidora Peninsular', 'Iván Cetina, ventas · 998 555 0134']] }, { titulo: 'México: dónde nos sirven', cuenta: '10', titulos: ['Plaza', 'Restaurantes y hoteles'], al: null, nw: true, mut: false, nota: '', filas: [['San Miguel de Allende', 'Hacienda Tres Cruces · Hotel Piedra Viva · La Mezcalera del Jardín · Cantina Los Arcos · Rosa de Sal'], ['Ciudad de México', 'Grupo Pinar Polanco · Bistró Lumbre · Mesón Tula, Condesa'], ['Querétaro', 'Casa Olmo'], ['Tulum', 'Casa Ceiba']] }, { titulo: 'Estados Unidos: importador Lone Star Vinos', cuenta: '10 distribuidores en 7 estados', titulos: ['Estado', 'Distribuidores'], al: null, nw: true, mut: false, nota: '<b>Cuentas en Texas:</b> Casa Ribera, Houston · Bodega Álamo, San Antonio · Hotel Pecos, Austin · La Loma Cantina, Austin · Mesa Verde Kitchen, Dallas · Riverbend Wine Bar, San Antonio · Casa Lirio, Houston · The Copper Oak, Dallas · Olmo &amp; Vine, Austin.', filas: [['Texas', 'Hill Country Wine Co. · Gulf Coast Spirits'], ['California', 'Pacific Cellars · Bay Wine Merchants · Sierra Imports'], ['Colorado', 'Front Range Beverage'], ['Illinois', 'Prairie Wine Partners'], ['Arizona', 'Sonoran Spirits'], ['Georgia', 'Peachtree Imports'], ['Nueva York', 'Hudson Selections']] }], vacio: '', ficha: { antes: 'La lista de la tarjeta QR', nombre: 'Dónde nos venden', sub: 'México y Estados Unidos. Es la misma del kit de prensa.', guardado: '', acciones: [['Copiar todo', null], ['Abrir la tarjeta', null]], principal: ['Mandar por WhatsApp', 'wa'], datos: [['Distribuidores', '14: 4 en México y 10 en Estados Unidos'], ['Restaurantes y hoteles', '10 en México y 9 en Texas'], ['Se actualizó', 'el 13 de noviembre, con el reporte del importador']], origen: 'De Prospectos: los distribuidores catalogados y, en Estados Unidos, lo que está marcado para mostrarse en la tarjeta. Lo que cambies allá cambia aquí.', enlaces: [['Abrir Distribuidores', ''], ['Abrir Estados Unidos', '']] } };

export function _grupo(g) {
  const cnt = `<span class="num" style="font-size: 14px; color: ${MUTED}; font-weight: 500;">${g['cuenta']}</span>`;
  function celdas(F) {
    const n = F.length;
    return [...[`<b style="font-weight: 650;">${g['nw'] ? nw(F[0]) : F[0]}</b>`], ...F.slice(1).map((x, i) => (g['mut'] && (i === n - 2)) ? mut(x) : x)];
  }
  const body = (g['filas'].length ? table(g['titulos'], g['filas'].map((F) => tr(celdas(F), g['al'])), g['al']) : '') + (g['nota'] ? `<p style="font-size: 14.5px; padding: 12px 0; border-bottom: 1px solid ${RULE};">${g['nota']}</p>` : '');
  return `<section style="margin-top: 22px;">${sec_h(g['titulo'] + ' ' + cnt, sbtn('Copiar lista'))}${body}</section>`;
}

export function donde_comp(d = DONDE_COMP) {
  const F = d['ficha'];
  const gs = d['grupos'].length ? d['grupos'].map((g) => _grupo(g)).join('') : `<p style="color: ${MUTED}; padding: 18px 0;">${d['vacio']}</p>`;
  const left = filt([status_tabs(d['filtros'].map(([l, n, k]) => [l, n, k]), d['filtro'])]) + (d['pista'] ? hint(d['pista']) : '') + gs;
  const right = card(`${head_card(F['antes'], F['nombre'], F['sub'])}\n${acts(F['acciones'], F['principal'])}\n<div>${F['datos'].map(([k, v]) => kvd(k, v, 130)).join('')}`
    + `</div>\n<div style="padding: 12px 14px; border-radius: 12px; background: ${ACCT};"><p style="font-size: 13px; font-weight: 700; color: ${ACC}`
    + `;">De dónde sale</p>\n<p style="margin-top: 4px;">${F['origen']}</p></div>\n<div style="display: flex; gap: 4px 18px; flex-wrap: wrap;">`
    + `${F['enlaces'].map(([t, a]) => ir(lnk(t), a)).join('')}</div>`);
  return pg(d['titulo'], 'Recursos', _rband(d), split(left, right), d['buzon'], d['quien']);
}

export const PREMIOS_COMP = { titulo: 'Recursos, premios, etapa 0', buzon: 4, quien: 'Eric · Dirección', pestanas: RT, busca: null, elegido: 0, modo: 'Por vino', todos: false, guardado: '' };

export function premios_familias(busca = '') {
  let x;
  const [P, todos] = _premios();
  const G = {};
  for (x of todos) {
    (G[x['fam']] ??= []).push(x);
  }
  const fam = py.sorted(Object.entries(G).map(([k, L]) => ({ n: k, L: py.sorted(L, (x) => [-_peso(x), -(x['p']['anio'] || 0)]) })), (g) => [-_peso(g['L'][0]), -g['L'].length]);
  return fam;
}

export function premios_comp(d = PREMIOS_COMP) {
  let V, al, alc, cuerpo, rows;
  const [P, todos] = _premios();
  const cuenta = (k) => py.sum(todos.filter((x) => (x['m'] === k) && !x['etq']).map((x) => 1));
  const mejor = py.max_por(todos, (x) => _pts(x['m']));
  const n90 = new Set(todos.filter((x) => _pts(x['m']) >= 90).map((x) => x['vino'])).size;
  const b = band('Recursos', d['pestanas'], 'Premios', [d_stat('Gran Medalla de Oro', String(cuenta('gg')), 'Grenache 2019 · Bruselas 2024.'), d_stat('Medallas de oro', String(cuenta('g')), 'Bacchus 2026 y Los Ángeles 2025.'), d_stat('Medallas de plata', String(cuenta('s')), 'Bruselas y Los Ángeles, de 2021 a 2026.'), d_stat('Puntaje más alto', String(_pts(mejor['m'])), `${mejor['vino']} · Guía Catadores 2027.`), d_stat('Vinos con 90 puntos o más', String(n90), 'Guía Catadores del Vino Mexicano.')], _busca(d, 'Buscar vino'));
  const dest = [...[py.next(todos.filter((x) => x['m'] === 'gg').map((x) => x)), mejor], ...todos.filter((x) => x['m'] === 'g').map((x) => x)];
  function tile(x) {
    const big = _pts(x['m']) ? `<span class="num" style="font-size: 26px; font-weight: 700; line-height: 1;">${_pts(x['m'])}</span>` : `<span style="width: 26px; height: 26px; border-radius: 50%; background: ${DISC[x['m']]}; display: block;"></span>`;
    const t = _pts(x['m']) ? `${_pts(x['m'])} puntos` : (x['m'] === 'gg') ? 'Gran Medalla de Oro' : 'Medalla de ' + MED[x['m']][0].toLowerCase();
    return `<div style="flex: 1 1 250px; min-width: 0; border: 1px solid ${RULE}; background: ${CARD}`
    + `; border-radius: 12px; padding: 12px 14px; display: flex; gap: 12px; align-items: center;"><span style="flex: none; width: 34px; display: grid; place-items: center;">`
    + `${big}</span><span style="min-width: 0;"><b style="display: block; font-weight: 700; font-size: 14.5px;">${t}`
    + `</b><span style="display: block; font-size: 14px;">${x['vino']}</span><span style="display: block; font-size: 13px; color: ${MUTED};">`
    + `${_corto(x['p']['concurso'])} ${x['p']['anio'] || ''}</span></span></div>`;
  }
  const abrir = sec_h('Para abrir la conversación') + `<div style="display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 26px;">${dest.slice(0, 5).map((x) => tile(x)).join('')}</div>`;
  const fam = premios_familias();
  const q = (d['busca'] || '').toLowerCase();
  const ver = fam.filter((g) => !q || (g['n'].toLowerCase().includes(q))).map((g) => g);
  const n = d['todos'] ? ver.length : 8;
  if (d['modo'] === 'Por concurso') {
    alc = ['left', 'left', 'right', 'left'];
    rows = [];
    for (const [i, p] of py.enumerate(P)) {
      V = py.sorted(p['vinos'], (v) => -(_pts(v[1]) ? _pts(v[1]) / 10 - 6 : MED[v[1]][1] + 0.5));
      rows.push(tr([`<b style="font-weight: 700;">${p['concurso']}</b>`, mut(p['anio'] ? String(p['anio']) : 'Ediciones anteriores'), num(String(p['vinos'].length), false), `${_marca(V[0][1])} <span style="margin-left: 6px;">${V[0][0]}</span>`], alc));
    }
    cuerpo = table(['Concurso', 'Edición', 'Vinos premiados', 'Lo mejor'], rows, alc);
  } else {
    al = ['left', 'left', 'right', 'left'];
    rows = ver.slice(0, n).map((g) => tr([`<b style="font-weight: 700;">${g['n']}</b>`, `${_marca(g['L'][0]['m'])} <span style="margin-left: 6px;">${_lugar(g['L'][0])}</span>`, num(String(g['L'].length), false), mut(py.sorted([...new Set(g['L'].filter((x) => x['cosecha']).map((x) => x['cosecha']))], undefined, true).slice(0, 4).join(', '))], al, fam.indexOf(g) === d['elegido'], (d['busca'] != null) ? `v${fam.indexOf(g)}` : ''));
    cuerpo = rows.length ? table(['Vino', 'Lo mejor', 'Reconocimientos', 'Cosechas premiadas'], rows, al) : `<p style="color: ${MUTED}; padding: 18px 0;">Ningún vino premiado con ese nombre.</p>`;
  }
  const lista = `<div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 8px;">`
    + `${h2('Todos los reconocimientos')}${segl(['Por vino', 'Por concurso'], d['modo'])}</div>` + hint((d['modo'] === 'Por vino') ? 'El vino con el premio más alto primero. Una fila abre todo lo que ha ganado, listo para copiar.' : 'Cada concurso con los vinos que premió.') + cuerpo + (((d['modo'] === 'Por vino') && (ver.length > n)) ? lnk(`Ver los ${ver.length} vinos`) : '');
  const g0 = ((d['elegido'] != null) && (d['elegido'] < fam.length)) ? fam[d['elegido']] : ver.length ? ver[0] : fam[0];
  const items = g0['L'].map((x) => `<li style="display: flex; gap: 10px; align-items: baseline; padding: 9px 0; border-bottom: 1px solid ${RULE};"><span style="flex: 0 0 58px;">`
    + `${_marca(x['m'])}</span><span style="flex: 1; min-width: 0;">${_lugar(x)}</span><span style="font-size: 13px; color: ${MUTED}; white-space: nowrap;">`
    + `${x['cosecha'] ? 'Cosecha ' + x['cosecha'] : ''}</span></li>`).join('');
  const right = card(`${head_card('Vino · ' + String(g0['L'].length) + ' reconocimientos', g0['n'], 'Del más alto al más reciente')}${d['guardado']}\n`
    + `${acts([['Copiar', null], ['Ver la ficha', 'doc']], ['Mandar por WhatsApp', 'wa'])}\n<ul style="list-style: none; padding: 0; margin: 0;">${items}`
    + `</ul>\n<div>${h2('Para mandar')}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">`
    + `${li('Premios y puntajes (español)', 'PDF · 1 página · una hoja para mandar o imprimir', sbtn('Copiar liga'))}`
    + `${li('Awards and scores (English)', 'PDF · 1 página', sbtn('Copiar liga'))}</ul></div>\n<p style="font-size: 13px; color: ${MUTED}`
    + `;">Fuente: la hoja de premios de Dos Búhos y la Guía Catadores del Vino Mexicano de Rodolfo Gerschman. Es la misma lista de la tarjeta QR y el kit de prensa.</p>`);
  return pg(d['titulo'], 'Recursos', b, split(abrir + lista, right), d['buzon'], d['quien']);
}

export const RECURSOS_TEL = { titulo: 'Recursos del vendedor, final', buzon: 1, pestanas: RT, pestana: 'Materiales de venta', busca: null, promos: { cuenta: '1 vigente · 1 por empezar', filas: [['Bonificación 8%', 'El cliente que sube 20% su compra del trimestre recibe 8% en vino.', 'Hasta el 31 dic', 'g', 'Tus cuentas cerca: Fonda Ámbar y Rosa de Sal.'], ['Cierres de inicio de año', 'Grenache 2021 y Malbec 2020 a precio especial, hasta agotar.', 'Empieza el 5 ene', 'n', 'La lista de vinos y precios llega el 19 dic.']] }, filtros: [['Fichas', 12], ['Listas de precios', 2], ['Presentaciones', 3], ['Fotos', 18], ['Dónde nos venden', 14]], filtro: 'Fichas', filas: [['Chenin Blanc 2024', 'Ficha técnica y nota de cata · la más compartida del mes', ''], ['Rosado 2025', 'Ficha técnica · español e inglés', ''], ['Grenache Gran Reserva 2019', 'Ficha técnica · Gran Oro en Bruselas 2024', ''], ['Tinto Joven Syrah 2023', 'Ficha técnica · español', '']], grupos: [], vacio: '', resto: 'Ver las 12 fichas', boton: '', reglas: true };

export function recursos_tel(d = RECURSOS_TEL) {
  let lst;
  const busca = (d['busca'] == null) ? '<span>Buscar ficha, vino, precio o premio</span>' : `<input id="busca-rec" value="${d['busca']}`
    + `" placeholder="Buscar ficha, lugar o vino" autocomplete="off" style="flex: 1; min-width: 0; min-height: 46px; border: 0; outline: 0; background: transparent; font: inherit; color: `
    + `${BANDTXT};">`;
  const band_ = p_band([p_tabs(d['pestanas'], d['pestana']), `<label style="display: flex; align-items: center; gap: 8px; min-height: 48px; border-radius: 12px; background: #5a5852; padding: 0 12px; color: `
    + `${BANDTXT}; margin-bottom: 12px;">${ic('search', 20)}${busca}</label>`]);
  const PR = d['promos'];
  function promo(t, x, when, k, mine) {
    return `<div style="padding: 12px 14px; border-radius: 12px; border: 1px solid ${RULE}; background: ${CARD}`
    + `; margin-top: 8px;"><div style="display: flex; justify-content: space-between; gap: 8px; align-items: flex-start;"><b>${t}</b>${chip(when, k)}`
    + `</div><p style="font-size: 14.5px; margin-top: 4px;">${x}</p><p style="font-size: 13.5px; color: ${MUTED}; margin-top: 4px;">${mine}</p></div>`;
  }
  const promos = py.t(PR) ? p_sec('Promociones', p_count(PR['cuenta']), PR['filas'].map(([t, x, w, k, m]) => promo(t, x, w, k, m)).join(''), 16) : '';
  const chips = p_chips(d['filtros'].map(([l, n]) => [l, n, MUTED]), d['filtro'], '18px 16px 2px');
  function item(t, x, k) {
    return `<div${_dk(k)} style="display: flex; gap: 12px; align-items: center; padding: 10px 0; border-bottom: 1px solid ${RULE}`
    + `;"><span style="width: 40px; height: 50px; border-radius: 6px; background: ${CARD}; border: 1px solid ${RULE}`
    + `; display: grid; place-items: center; color: ${ACC}; flex: none;">${ic('doc', 20)}`
    + `</span><div style="flex: 1; min-width: 0;"><p style="font-weight: 650;">${t}</p><p style="font-size: 13px; color: ${MUTED};">${x}`
    + `</p></div><button type="button" aria-label="Compartir ${t} por WhatsApp" style="width: 44px; height: 44px; border-radius: 10px; border: 1px solid `
    + `${FIELD}; background: transparent; color: ${INK}; display: grid; place-items: center; flex: none;">${ic('wa', 20)}</button></div>`;
  }
  const G = d['grupos'];
  if (G.length) {
    lst = G.map((g) => p_sec(g['titulo'], p_count(g['cuenta']), g['filas'].map(([c, x], i) => p_row(c || g['titulo'], x, '', i < g['filas'].length - 1)).join(''), 14)).join('');
  } else {
    lst = '<section style="padding: 2px 16px 0;">' + (d['filas'].length ? d['filas'].map(([t, x, k]) => item(t, x, k)).join('') : `<p style="color: ${MUTED}; padding: 14px 0;">${d['vacio']}</p>`) + (d['resto'] ? p_link(d['resto']) : '') + '</section>';
  }
  const add = d['boton'] ? `<div style="padding: 14px 16px 0; display: flex;">${btn(d['boton'], 'plus', 'sec', true, 48)}</div>` : '';
  const reglas = d['reglas'] ? `<div style="padding: 4px 16px 0;"><div style="border-top: 1px solid ${RULE};">` + p_row('Reglas del equipo', 'CRM semanal, comisión y KPIs: cómo se mide tu trabajo', undefined, false) + '</div></div>' : '';
  const body = p_top(d['buzon']) + band_ + promos + chips + lst + add + reglas + p_foot('Recursos');
  return [d['titulo'], body];
}

export function premios_tel(buzon = 1, busca = '') {
  const [P, todos] = _premios();
  const mejor = py.max_por(todos, (x) => _pts(x['m']));
  const dest = [...[py.next(todos.filter((x) => x['m'] === 'gg').map((x) => x)), mejor], ...todos.filter((x) => x['m'] === 'g').map((x) => x)];
  const campo = `<label style="display: flex; align-items: center; gap: 8px; min-height: 48px; border-radius: 12px; background: #5a5852; padding: 0 12px; color: `
    + `${BANDTXT}; margin-bottom: 12px;">${ic('search', 20)}<input id="busca-rec" value="${busca}`
    + `" placeholder="Buscar vino" autocomplete="off" style="flex: 1; min-width: 0; min-height: 46px; border: 0; outline: 0; background: transparent; font: inherit; color: `
    + `${BANDTXT};"></label>`;
  const band_ = p_band([p_tabs(RT, 'Premios'), campo]);
  function titulo(x) {
    return _pts(x['m']) ? `${_pts(x['m'])} puntos` : (x['m'] === 'gg') ? 'Gran Medalla de Oro' : 'Medalla de ' + MED[x['m']][0].toLowerCase();
  }
  const abrir = p_sec('Para abrir la conversación', '', dest.slice(0, 5).map((x, i) => p_row(titulo(x), `${x['vino']} · ${_corto(x['p']['concurso'])} ${x['p']['anio'] || ''}`, _marca(x['m'], 20), i < 4)).join(''), 16);
  const q = busca.toLowerCase();
  const fam = premios_familias();
  const ver = py.enumerate(fam).filter(([i, g]) => !q || (g['n'].toLowerCase().includes(q))).map(([i, g]) => [i, g]);
  const lst = ver.map(([i, g], j) => `<div data-k="v${i}">${p_row(g['n'], _lugar(g['L'][0]), chip(String(g['L'].length), 'n'), j < ver.length - 1)}</div>`).join('');
  const todos_ = p_sec('Todos los reconocimientos', p_count(`${ver.length} vinos`), ver.length ? lst : `<p style="color: ${py.str(MUTED)}; padding: 12px 0;">Ningún vino premiado con ese nombre.</p>`, 22);
  const mandar = p_sec('Para mandar', '', p_row('Premios y puntajes (español)', 'PDF · 1 página', '') + p_row('Awards and scores (English)', 'PDF · 1 página', '', false), 22);
  const body = p_top(buzon) + band_ + abrir + todos_ + mandar + p_hint('Fuente: la hoja de premios de Dos Búhos y la Guía Catadores del Vino Mexicano. Es la misma lista de la tarjeta QR y el kit de prensa.') + p_foot('Recursos');
  return ['Premios', body];
}

export function premio_vino(i) {
  const g = premios_familias()[i];
  return { nombre: g['n'], filas: g['L'].map((x) => [(_pts(x['m']) ? `${_pts(x['m'])} puntos` : MED[x['m']][0] + (x['etq'] ? ' al diseño de etiqueta' : '')) + ` · ${_corto(x['p']['concurso'])}` + (x['p']['anio'] ? ` ${x['p']['anio']}` : ''), x['cosecha']]) };
}
