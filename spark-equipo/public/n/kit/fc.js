// Written by diseno/kit/convierte.py from diseno/kit/fc.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import * as datos from './datos.js';
import * as fd from './fd.js';
import { band, card, lnk, nm, split, table, tr } from './desk.js';
import { acts, filt, hint, kvd, mut, num, nw, people, pg, sbtn, sec_h, segl } from './fd.js';
import { CHEV, FIELD, REDL, d_stat } from './fl.js';
import { ACC, ACCT, BANDTXT, CARD, GROUND, INK, MUTED, RED, REDT, RULE, SERIF, btn, chip, h2, ic, icon_btn, status_tabs } from './lib.js';
import { lab, seg_btns } from './phone.js';
import { head_card } from './r3.js';

export const RT = ['Materiales de venta', 'Premios'];

export function rsearch(ph, w = 300) {
  return `<label style="display: flex; align-items: center; gap: 8px; min-height: 44px; min-width: ${w}`
    + `px; border-radius: 10px; background: #5a5852; padding: 0 12px; color: ${BANDTXT};">${ic('search', 18)}<span>${ph}</span></label>`;
}

export function rright(admin_btn) {
  return `<div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">${rsearch('Buscar ficha, vino, precio o premio')}`
    + `${btn(admin_btn, 'plus', 'band')}</div>`;
}

export function rband(active) {
  return band('Recursos', RT, active, [d_stat('Materiales', '35', '12 fichas, 2 listas de precios, 3 presentaciones y 18 fotos.'), d_stat('Compartidos en diciembre', '46', 'El más compartido: la ficha del Chenin Blanc 2024, 14 veces.'), d_stat('Promoción vigente', 'Bonificación 8%', 'Hasta el 31 de diciembre. 4 cuentas ya la ganaron y 6 están cerca.'), d_stat('Lista de precios 2027', 'Falta', 'Compromiso de Dirección para el jueves 17.', undefined, undefined, undefined, undefined, 'a')], rright('Agregar material'));
}

export function rchips(active) {
  return status_tabs([['Fichas', 12, 'n'], ['Listas de precios', 2, 'n'], ['Presentaciones', 3, 'n'], ['Fotos', 18, 'n'], ['Dónde nos venden', 14, 'n']], active);
}

export function li(n, s2, right = '') {
  return `<li style="display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 9px 0; border-bottom: 1px solid ${RULE}`
    + `;"><span style="min-width: 0;"><b style="font-weight: 650;">${n}</b><br><span style="font-size: 13px; color: ${MUTED};">${s2}</span></span>${right}`
    + `</li>`;
}

export function recursos() {
  function promo(t, d, when, k, mine) {
    return `<div style="flex: 1 1 320px; min-width: 0; padding: 12px 16px; border-radius: 12px; border: 1px solid ${RULE}; background: ${CARD}`
    + `;"><div style="display: flex; justify-content: space-between; gap: 8px; align-items: flex-start;"><b>${t}</b>${chip(when, k)}`
    + `</div><p style="font-size: 14.5px; margin-top: 4px;">${d}</p><p style="font-size: 13.5px; color: ${MUTED}; margin-top: 4px;">${mine}</p></div>`;
  }
  const promos = sec_h('Promociones', lnk('Abrir en Plan')) + '<div style="display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 26px;">' + promo('Bonificación 8%', 'El cliente que sube 20% su compra del trimestre recibe 8% en vino.', 'Hasta el 31 dic', 'g', '4 cuentas ya la ganaron y 6 están cerca.') + promo('Cierres de inicio de año', 'Grenache 2021 y Malbec 2020 a precio especial, hasta agotar.', 'Empieza el 5 ene', 'n', 'Carlos entrega la lista de vinos y precios el 19 dic.') + '</div>';
  const wa = `<button type="button" aria-label="Mandar por WhatsApp" style="width: 40px; height: 40px; border-radius: 10px; border: 1px solid ${FIELD}`
    + `; background: transparent; color: ${INK}; display: inline-grid; place-items: center;">${ic('wa', 18)}</button>`;
  const al = ['left', 'left', 'left', 'right', 'right'];
  const R = [['Chenin Blanc 2024', 'Ficha técnica y nota de cata', 'PDF · 2 páginas', 'Español e inglés', '14', true], ['Rosado 2025', 'Ficha técnica', 'PDF · 2 páginas', 'Español e inglés', '9', false], ['Grenache Gran Reserva 2019', 'Ficha técnica · Gran Oro en Bruselas 2024', 'PDF · 2 páginas', 'Español', '7', false], ['Tinto Joven Syrah 2023', 'Ficha técnica', 'PDF · 2 páginas', 'Español', '5', false], ['Sauvignon Blanc 2024', 'Ficha técnica y nota de cata', 'PDF · 2 páginas', 'Español e inglés', '4', false], ['Tempranillo Gran Reserva 2022', 'Ficha técnica', 'PDF · 2 páginas', 'Español', '3', false]];
  const rows = R.map(([t, d, f, i, c, s]) => tr([nm(t, d), mut(nw(f)), mut(nw(i)), num(c, false), wa], al, s));
  const reglas = `<a href="#" style="display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 22px; padding: 12px 0; border-top: 1px solid `
    + `${RULE}; border-bottom: 1px solid ${RULE}; color: ${INK}`
    + `; text-decoration: none;"><span><b style="font-weight: 700;">Reglas del equipo</b><br><span style="font-size: 14px; color: ${MUTED}`
    + `;">CRM semanal, comisión y KPIs: cómo se mide el trabajo</span></span>${ic('right', 18, CHEV)}</a>`;
  const left = promos + filt([rchips('Fichas')]) + hint('La más compartida del mes primero. Una fila abre el material; el botón lo manda por WhatsApp sin abrirlo.') + table(['Material', 'Formato', 'Idioma', 'Compartido en dic', ''], rows, al) + lnk('Ver las 12 fichas') + reglas;
  const right = card(`${head_card('Ficha técnica y nota de cata · PDF', 'Chenin Blanc 2024', '2 páginas · español e inglés · actualizada el 3 de noviembre')}\n`
    + `${acts([['Abrir', 'doc'], ['Copiar liga', null]], ['Mandar por WhatsApp', 'wa'])}\n<div>${h2('Compartida en diciembre', mut('14 veces'))}`
    + `<div style="margin-top: 4px;">${kvd('José Luis', '8')}${kvd('Carlos', '4')}${kvd('Daniel', '2')}</div></div>\n<div>${h2('A quién se le mandó')}`
    + `<ul style="list-style: none; padding: 0; margin: 4px 0 0;">\n${li('Restaurante Ébano', 'Carlos · ayer, por WhatsApp')}`
    + `${li('Bodega Querétaro Gourmet', 'José Luis · 12 dic, por WhatsApp')}${li('Rosa de Sal', 'José Luis · 10 dic, por correo')}</ul>${lnk('Ver los 14')}`
    + `</div>\n<div style="display: flex; gap: 4px 18px; flex-wrap: wrap; border-top: 1px solid ${RULE}; padding-top: 8px;">${lnk('Cambiar el archivo')}`
    + `<a href="#" style="color: ${MUTED}; font-weight: 650; min-height: 44px; display: inline-flex; align-items: center;">Quitar</a></div>`);
  return pg('Recursos, materiales de venta, etapa 0', 'Recursos', rband('Materiales de venta'), split(left, right));
}

export function donde() {
  function grupo(t, n, body) {
    const cnt = `<span class="num" style="font-size: 14px; color: ${MUTED}; font-weight: 500;">${n}</span>`;
    return `<section style="margin-top: 22px;">${sec_h(t + ' ' + cnt, sbtn('Copiar lista'))}${body}</section>`;
  }
  const al = ['left', 'left', 'left'];
  const D = [['Ciudad de México y Centro', 'Ópalo Distribución', 'Renata Solís, ventas · 55 5555 0131'], ['Monterrey', 'Norvin', 'Héctor Garza, compras · 81 5555 0132'], ['Los Cabos', 'Cava Los Cabos', 'Paula Meza, ventas · 624 555 0133'], ['Cancún y Riviera Maya', 'Distribuidora Peninsular', 'Iván Cetina, ventas · 998 555 0134']];
  const dist = table(['Plaza', 'Distribuidor', 'Para pedir'], D.map(([p, d, c]) => tr([`<b style="font-weight: 650;">${p}</b>`, d, mut(c)], al)), al);
  const S = [['San Miguel de Allende', 'Hacienda Tres Cruces · Hotel Piedra Viva · La Mezcalera del Jardín · Cantina Los Arcos · Rosa de Sal'], ['Ciudad de México', 'Grupo Pinar Polanco · Bistró Lumbre · Mesón Tula, Condesa'], ['Querétaro', 'Casa Olmo'], ['Tulum', 'Casa Ceiba']];
  const sirven = table(['Plaza', 'Restaurantes y hoteles'], S.map(([p, l]) => tr([`<b style="font-weight: 650;">${nw(p)}</b>`, l])));
  const U = [['Texas', 'Hill Country Wine Co. · Gulf Coast Spirits'], ['California', 'Pacific Cellars · Bay Wine Merchants · Sierra Imports'], ['Colorado', 'Front Range Beverage'], ['Illinois', 'Prairie Wine Partners'], ['Arizona', 'Sonoran Spirits'], ['Georgia', 'Peachtree Imports'], ['Nueva York', 'Hudson Selections']];
  const usa = table(['Estado', 'Distribuidores'], U.map(([p, l]) => tr([`<b style="font-weight: 650;">${nw(p)}</b>`, l]))) + (`<p style="font-size: 14.5px; padding: 12px 0; border-bottom: 1px solid ${RULE}`
    + `;"><b>Cuentas en Texas:</b> Casa Ribera, Houston · Bodega Álamo, San Antonio · Hotel Pecos, Austin · La Loma Cantina, Austin · Mesa Verde Kitchen, Dallas · Riverbend Wine Bar, San Antonio · Casa Lirio, Houston · The Copper Oak, Dallas · Olmo &amp; Vine, Austin.</p>`);
  const left = filt([rchips('Dónde nos venden')]) + hint('A quién mandar a un cliente que pregunta dónde comprar. En el Bajío y Querétaro vende directo la bodega.') + grupo('México: distribuidores', 4, dist) + grupo('México: dónde nos sirven', 10, sirven) + grupo('Estados Unidos: importador Lone Star Vinos', '10 distribuidores en 7 estados', usa);
  const right = card(`${head_card('La lista de la tarjeta QR', 'Dónde nos venden', 'México y Estados Unidos. Es la misma del kit de prensa.')}\n`
    + `${acts([['Copiar todo', null], ['Abrir la tarjeta', null]], ['Mandar por WhatsApp', 'wa'])}\n<div>`
    + `${kvd('Distribuidores', '14: 4 en México y 10 en Estados Unidos', 130)}${kvd('Restaurantes y hoteles', '10 en México y 9 en Texas', 130)}`
    + `${kvd('Se actualizó', 'el 13 de noviembre, con el reporte del importador', 130)}`
    + `</div>\n<div style="padding: 12px 14px; border-radius: 12px; background: ${ACCT};"><p style="font-size: 13px; font-weight: 700; color: ${ACC}`
    + `;">De dónde sale</p>\n<p style="margin-top: 4px;">De Prospectos: los distribuidores catalogados y, en Estados Unidos, lo que está marcado para mostrarse en la tarjeta. Lo que cambies allá cambia aquí.</p></div>\n<div style="display: flex; gap: 4px 18px; flex-wrap: wrap;">`
    + `${lnk('Abrir Distribuidores')}${lnk('Abrir Estados Unidos')}</div>`);
  return pg('Recursos, dónde nos venden, etapa 0', 'Recursos', rband('Materiales de venta'), split(left, right));
}

export const MED = { gg: ['Gran Oro', 4], g: ['Oro', 3], s: ['Plata', 2], b: ['Bronce', 1], m: ['Mérito', 0] };

export const FAMILIA = [['Moscato Giallo Pet Nat', 'Espontáneo Pet Nat'], ['Moscato Giallo', '1524 Moscato Giallo'], ['Anaranjado', 'Espontáneo Anaranjado'], ['Grenache', 'Grenache Gran Reserva'], ['Aglianico', 'Aglianico Gran Reserva'], ['Tempranillo', 'Tempranillo Gran Reserva'], ['Cabernet Franc', 'Cabernet Franc Gran Reserva'], ['Cabernet Sauvignon', 'Cabernet Sauvignon Gran Reserva'], ['Sauvignon Blanc', 'Sauvignon Blanc'], ['Chenin Blanc', 'Chenin Blanc'], ['Espumoso Ros', '1524 Espumoso Rosé'], ['Espumoso Blanco', '1524 Espumoso Blanco'], ['Mosaico Tinto', '1524 Mosaico Tinto'], ['Selección Especial', 'Selección Especial'], ['Chardonnay', 'Chardonnay']];

export const DISC = { gg: '#a67c00', g: '#a67c00', s: '#868682', b: '#96592b', m: 'transparent' };

export function _pts(m) {
  return (m.includes('pts')) ? py.int(m.split(' ')[0]) : 0;
}

export function _corto(c) {
  c = c.replaceAll('Concours Mondial de Bruxelles', () => 'Bruselas').replaceAll('Los Angeles International Wine Competition', () => 'Los Ángeles').replaceAll('Los Angeles International · Label Design', () => 'Los Ángeles');
  return py.re_sub('Guía Catadores.*', 'Guía Catadores', py.re_sub('Bacchus.*', 'Bacchus', c));
}

export function _premios() {
  let fam, y;
  const P = datos.premios();
  const todos = [];
  for (const p of P) {
    for (const [v, m] of p['vinos']) {
      y = py.re_search('(?:19|20)\\d{2}', v);
      fam = py.next(FAMILIA.filter((f) => v.includes(f[0])).map((f) => f), [v, v]);
      todos.push({ vino: v, m: m, p: p, cosecha: py.t(y) ? y.group(0) : '', fam: fam[1], etq: p['concurso'].includes('Label Design') });
    }
  }
  return [P, todos];
}

export function _peso(x) {
  return _pts(x['m']) ? _pts(x['m']) / 10 - 6 : MED[x['m']][1] + 0.5;
}

export function _frase(x) {
  const a = _pts(x['m']) ? `${py.str(_pts(x['m']))} puntos` : MED[x['m']][0] + (x['etq'] ? ' al diseño de etiqueta' : '');
  return a + ` · ${_corto(x['p']['concurso'])}` + (x['p']['anio'] ? ` ${x['p']['anio']}` : '');
}

export function _lugar(x) {
  return _pts(x['m']) ? _corto(x['p']['concurso']) + (x['p']['anio'] ? ` ${x['p']['anio']}` : '') : _frase(x);
}

export function _marca(m, size = 16) {
  if (_pts(m)) {
    return `<b class="num" style="font-weight: 700; white-space: nowrap;">${_pts(m)} <span style="font-size: 12.5px; font-weight: 500; color: ${MUTED}`
    + `;">pts</span></b>`;
  }
  return `<span style="display: inline-block; width: ${size}px; height: ${size}px; border-radius: 50%; background: ${DISC[m]}; border: 1.5px solid `
    + `${(m === 'm') ? '#8d877b' : DISC[m]}; vertical-align: -3px;"></span>`;
}

export function premios() {
  let x;
  const [P, todos] = _premios();
  const cuenta = (k) => py.sum(todos.filter((x) => (x['m'] === k) && !x['etq']).map((x) => 1));
  const mejor = py.max_por(todos, (x) => _pts(x['m']));
  const n90 = new Set(todos.filter((x) => _pts(x['m']) >= 90).map((x) => x['vino'])).size;
  const b = band('Recursos', RT, 'Premios', [d_stat('Gran Medalla de Oro', String(cuenta('gg')), 'Grenache 2019 · Bruselas 2024.'), d_stat('Medallas de oro', String(cuenta('g')), 'Bacchus 2026 y Los Ángeles 2025.'), d_stat('Medallas de plata', String(cuenta('s')), 'Bruselas y Los Ángeles, de 2021 a 2026.'), d_stat('Puntaje más alto', String(_pts(mejor['m'])), `${mejor['vino']} · Guía Catadores 2027.`), d_stat('Vinos con 90 puntos o más', String(n90), 'Guía Catadores del Vino Mexicano.')], rsearch('Buscar vino'));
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
  const G = {};
  for (x of todos) {
    (G[x['fam']] ??= []).push(x);
  }
  const fam = py.sorted(Object.entries(G).map(([k, L]) => ({ n: k, L: py.sorted(L, (x) => [-_peso(x), -(x['p']['anio'] || 0)]) })), (g) => [-_peso(g['L'][0]), -g['L'].length]);
  const al = ['left', 'left', 'right', 'left'];
  const rows = fam.slice(0, 8).map((g, i) => tr([`<b style="font-weight: 700;">${g['n']}</b>`, `${_marca(g['L'][0]['m'])} <span style="margin-left: 6px;">${_lugar(g['L'][0])}</span>`, num(String(g['L'].length), false), mut(py.sorted([...new Set(g['L'].filter((x) => x['cosecha']).map((x) => x['cosecha']))], undefined, true).slice(0, 4).join(', '))], al, i === 0));
  const lista = `<div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 8px;">`
    + `${h2('Todos los reconocimientos')}${segl(['Por vino', 'Por concurso'], 'Por vino')}</div>` + hint('El vino con el premio más alto primero. Una fila abre todo lo que ha ganado, listo para copiar.') + table(['Vino', 'Lo mejor', 'Reconocimientos', 'Cosechas premiadas'], rows, al) + lnk(`Ver los ${fam.length} vinos`);
  const g0 = fam[0];
  const items = g0['L'].map((x) => `<li style="display: flex; gap: 10px; align-items: baseline; padding: 9px 0; border-bottom: 1px solid ${RULE};"><span style="flex: 0 0 58px;">`
    + `${_marca(x['m'])}</span><span style="flex: 1; min-width: 0;">${_lugar(x)}</span><span style="font-size: 13px; color: ${MUTED}; white-space: nowrap;">`
    + `${x['cosecha'] ? 'Cosecha ' + x['cosecha'] : ''}</span></li>`).join('');
  const right = card(`${head_card('Vino · ' + String(g0['L'].length) + ' reconocimientos', g0['n'], 'Del más alto al más reciente')}\n`
    + `${acts([['Copiar', null], ['Ver la ficha', 'doc']], ['Mandar por WhatsApp', 'wa'])}\n<ul style="list-style: none; padding: 0; margin: 0;">${items}`
    + `</ul>\n<div>${h2('Para mandar')}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">`
    + `${li('Premios y puntajes (español)', 'PDF · 1 página · una hoja para mandar o imprimir', sbtn('Copiar liga'))}`
    + `${li('Awards and scores (English)', 'PDF · 1 página', sbtn('Copiar liga'))}</ul></div>\n<p style="font-size: 13px; color: ${MUTED}`
    + `;">Fuente: la hoja de premios de Dos Búhos y la Guía Catadores del Vino Mexicano de Rodolfo Gerschman. Es la misma lista de la tarjeta QR y el kit de prensa.</p>`);
  return pg('Recursos, premios, etapa 0', 'Recursos', b, split(abrir + lista, right));
}

export function buzon() {
  const b = band('Buzón', null, null, [d_stat('Preguntas sin responder', '1', 'José Luis, desde ayer: los $28,600 a "Público en general".', undefined, undefined, undefined, undefined, 'r'), d_stat('Avisos de hoy', '2', 'Daniel va atrás y hay un lead sin dueño hace 4 días.', undefined, undefined, undefined, undefined, 'a'), d_stat('Respuesta a tus preguntas', '1.3 días', 'Promedio de diciembre. Noviembre: 2.6.'), d_stat('Notas que escribiste', '4', 'Esta semana. 3 para José Luis y 1 para Carlos.')], btn('Nueva pregunta', 'plus'));
  const f = filt([people(), status_tabs([['Todo', 9, 'n'], ['Preguntas', 3, 'r'], ['Notas', 4, 'n'], ['Avisos', 2, 'a']], 'Todo')]);
  const al = ['left', 'left', 'left', 'left'];
  const L = [['Ayer', 'José Luis', '¿Los $28,600 a "Público en general" son ventas o muestras?', 'Pregunta tuya', chip('Sin responder', 'r'), true], ['Hoy', 'Daniel', 'Va atrás: 9 contactos de 18 y 3 cuentas vencidas', 'Aviso de Spark', chip('Aviso', 'a'), false], ['Hoy', 'Sin dueño', 'Lead sin dueño hace 4 días: Grupo Montaña, Monterrey', 'Aviso de Spark', chip('Aviso', 'a'), false], ['Hoy', 'José Luis', 'Bien: Rosa de Sal pidió $13,600', 'Nota tuya', chip('Nota', 'g'), false], ['Ayer', 'Carlos', 'Bien: Bistró Lumbre quiere el Chenin Blanc por copa', 'Nota tuya', chip('Nota', 'g'), false], ['Lunes', 'Carlos', '¿Qué vinos van en los cierres de inicio de año?', 'Pregunta tuya', chip('Respondida', 'g'), false], ['Lunes', 'Daniel', '¿Por qué 3 cuentas quedaron sin próxima fecha?', 'Pregunta tuya', chip('Respondida', 'g'), false], ['Lunes', 'José Luis', 'La propuesta de Nube Baja la revisa Diane antes', 'Nota tuya', chip('Nota', 'n'), false], ['Lunes', 'José Luis', 'Semana del 7 al 13: tu CRM quedó al día', 'Nota tuya', chip('Nota', 'g'), false]];
  const rows = L.map(([d, q, t, k, e, s]) => tr([mut(nw(d)), nw(q), nm(t, k), e], al, s));
  const left = f + hint('Lo que falta por responder primero; después, lo más reciente.') + table(['Cuándo', 'De quién o para quién', 'Mensaje', 'Estado'], rows, al);
  const right = card(`${head_card('Pregunta para José Luis · ayer, 17:20', 'Público en general', 'Para hoy. Sin respuesta desde hace 1 día.')}`
    + `\n<div style="padding: 12px 14px; border-radius: 12px; background: ${REDT}; border: 1px solid ${REDL}`
    + `;"><p style="font-size: 13px; font-weight: 700; color: ${RED}`
    + `;">Tu pregunta</p>\n<p style="margin-top: 4px; font-weight: 600;">En Zoho hay $28,600 en pedidos a "Público en general" a tu nombre. ¿Son ventas o muestras? ¿A qué clientes van?</p></div>\n`
    + `${acts([['Ver los 2 pedidos', null], ['Cambiar la pregunta', null]], ['Recordarle por WhatsApp', 'wa'])}\n<div>`
    + `${kvd('La vio', 'Ayer a las 18:05, en el teléfono')}${kvd('Cuenta en', 'Revisión del lunes: preguntas sin responder')}`
    + `</div>\n<div><label for="nt" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Escribirle una nota</label>\n<textarea id="nt" rows="3" placeholder="Lo que quieres que sepa" style="width: 100%; border: 1px solid `
    + `${FIELD}; border-radius: 10px; background: ${GROUND}; padding: 10px 12px; font: inherit; color: ${INK}`
    + `; resize: none;"></textarea>\n<div style="display: flex; margin-top: 8px;">${btn('Mandar nota', null, 'sec', true)}`
    + `</div></div>\n<div style="display: flex; gap: 4px 18px; flex-wrap: wrap;">${lnk('Ver todo lo de José Luis')}<a href="#" style="color: ${MUTED}`
    + `; font-weight: 650; min-height: 44px; display: inline-flex; align-items: center;">Quitar la pregunta</a></div>`);
  return pg('Buzón de Dirección, etapa 0', null, b, split(left, right));
}

export function ajustes() {
  const b = band('Ajustes', null, null, [d_stat('Hoja del CRM', 'Hoy, 6:00', 'Diario a las 6:00. 412 renglones.', undefined, undefined, undefined, undefined, 'g'), d_stat('Zoho', 'Hoy, 12:00', 'A las 6:00, 12:00 y 18:00. 9 órdenes nuevas en diciembre.', undefined, undefined, undefined, undefined, 'g'), d_stat('Siguientes pasos sugeridos', 'Hoy, 6:10', 'Para 14 cuentas con contacto reciente.', undefined, undefined, undefined, undefined, 'g'), d_stat('Accesos', '5 personas', '3 del equipo de ventas y 2 de Dirección.')], btn('Sincronizar ahora', null, 'band'));
  function row(t, d, right) {
    return `<div style="display: flex; justify-content: space-between; align-items: center; gap: 14px; padding: 12px 0; border-bottom: 1px solid ${RULE}`
    + `;"><div style="min-width: 0;"><p style="font-weight: 700;">${t}</p><p style="font-size: 14px; color: ${MUTED};">${d}`
    + `</p></div><div style="display: flex; gap: 8px; align-items: center; flex: none;">${right}</div></div>`;
  }
  const datos = `<section>${sec_h('Datos')}` + row('Hoja del CRM', 'Lee la hoja de Drive todos los días a las 6:00. Última vez: hoy a las 6:00, 412 renglones.', chip('Bien', 'g')) + row('Zoho', 'Lee órdenes, facturas y cobranza a las 6:00, 12:00 y 18:00. Última vez: hoy a las 12:00.', chip('Bien', 'g')) + row('Siguientes pasos sugeridos', 'Después de leer la hoja. Última vez: hoy a las 6:10, para 14 cuentas.', chip('Bien', 'g')) + row('Reporte del importador de Estados Unidos', 'Se sube a mano. El último, del 13 de noviembre.', sbtn('Subir reporte nuevo')) + '</section>';
  const al = ['left', 'left', 'left', 'right'];
  const A = [['joseluis@dosbuhos.example', 'José Luis', 'Vendedor: ve lo suyo'], ['daniel@dosbuhos.example', 'Daniel', 'Vendedor: ve lo suyo'], ['carlos@dosbuhos.example', 'Carlos', 'Director comercial: ve a todos, no da accesos'], ['eric@dosbuhos.example', 'Eric', 'Dirección: ve y cambia todo'], ['diane@dosbuhos.example', 'Diane', 'Dirección: ve y cambia todo']];
  const quita = () => `<a href="#" style="color: ${MUTED}; font-weight: 650;">Quitar</a>`;
  const inp = `min-height: 44px; border: 1px solid ${FIELD}; border-radius: 10px; background: ${GROUND}; padding: 0 12px; font: inherit; color: ${INK};`;
  const alta = `<div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: flex-end; margin-top: 12px;"><div style="flex: 2 1 240px; min-width: 0;"><label for="a1" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 6px;">Correo con el que entra al Hub</label><input id="a1" placeholder="nombre@dosbuhos.com" style="width: 100%; `
    + `${inp}`
    + `"></div><div style="flex: 1 1 150px; min-width: 0;"><label for="a2" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 6px;">Quién es</label><select id="a2" style="width: 100%; `
    + `${inp}"><option>José Luis</option></select></div>${btn('Dar acceso', null, 'sec')}</div>`;
  const accesos = `<section style="margin-top: 28px;">${sec_h('Quién ve qué', lnk('Ver el detalle por pantalla'))}` + hint('Un vendedor ve lo suyo, más el total del equipo contra la meta. Carlos y Dirección ven a todos. Aquí se liga el correo con el que entra cada quien.') + table(['Correo', 'Persona', 'Qué ve', ''], A.map(([c, p, q]) => tr([`<b style="font-weight: 650;">${c}</b>`, p, mut(q), quita()], al)), al) + alta + '</section>';
  const reglas = `<section style="margin-top: 28px;">${sec_h('Metas y reglas')}` + row('Contactos por semana', '30 por persona. Verde: 30 o más. Ámbar: de 15 a 29. Rojo: menos de 15.', '') + row('Cierre de la semana', 'El lunes a las 21:00. Queda fija el martes a las 6:00.', '') + row('Semana sin el CRM al día', 'Cuesta 5% de la comisión del mes, cada vez.', '') + row('Peso de los KPIs', 'Resultados 60, actividad en el CRM 25 y calidad de los contactos 15.', '') + row('Eventos', 'La venta esperada debe ser al menos 3 veces el costo, con el vino a $300 por botella.', '') + row('Presupuesto 2026 y metas 2027', 'Se cargan en Plan, en Promociones y estrategia.', lnk('Abrir')) + '</section>';
  const valor = `<section style="margin-top: 28px;">${sec_h('Valor al año y lo probable')}` + row('Valor al año de un prospecto', 'Spark pone el promedio de lo que nos compran al año las cuentas de ese tipo, y lo marca como Estimado hasta que quien lo lleva lo ajusta.', lnk('Ver los promedios')) + row('Lo probable, por etapa', 'Leads 10%, contacto inicial 15% y en proceso 35%: de cada 100 que llegaron ahí, los que terminaron comprando. Se vuelve a calcular cada mes.', lnk('Ver el historial')) + row('Próximo pedido de un cliente', 'Su pedido promedio, en la fecha que marca su ritmo. Los que compran por un distribuidor no tienen estimado.', '') + '</section>';
  const correos = card(h2('Resúmenes por correo') + '<div style="margin-top: -8px;">' + [['Resumen diario', 'Todos los días a las 7:00, a Eric y Diane. El de hoy salió a las 7:00.'], ['Resumen para la junta', 'Los martes a las 7:30, con la semana ya cerrada.'], ['Aviso al vendedor', 'En el momento, cuando le llega un lead, una tarea o una pregunta.']].map(([t, d]) => `<div style="padding: 10px 0; border-bottom: 1px solid ${RULE};"><p style="font-weight: 650;">${t}</p><p style="font-size: 13.5px; color: ${MUTED};">`
    + `${d}</p></div>`).join('') + '</div>' + `<div style="display: flex;">${lnk('Cambiar horas y destinatarios')}</div>`);
  const version = card(h2('Esta versión') + `<div style="margin-top: -6px;">${kvd('Spark', 'Versión del 16 de diciembre')}${kvd('Entraste como', 'Eric · Dirección')}</div>`);
  return pg('Ajustes, etapa 0', null, b, split(datos + accesos + reglas + valor, correos + '<div style="height: 16px;"></div>' + version));
}

export function registrar_menu() {
  let html;
  function acc(n, s, line = true) {
    return `<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: ${line ? '1px solid ' + RULE : '0'}`
    + `; background: transparent; color: ${INK}`
    + `; padding: 9px 0; display: flex; justify-content: space-between; align-items: center; gap: 10px; min-height: 52px;"><span style="min-width: 0;"><b style="display: block; font-weight: 700;">`
    + `${n}</b><span style="display: block; font-size: 13.5px; color: ${MUTED};">${s}</span></span>${ic('right', 18, CHEV)}</button>`;
  }
  function opt(icon, title, sub, new_ = false, line = true) {
    const tag = new_ ? chip('Nuevo', 'acc') : '';
    return `<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: ${line ? '1px solid ' + RULE : '0'}`
    + `; background: transparent; color: ${INK}`
    + `; padding: 10px 0; display: flex; align-items: center; gap: 12px; min-height: 56px;"><span style="width: 36px; height: 36px; border-radius: 10px; background: `
    + `${ACCT}; color: ${ACC}; display: grid; place-items: center; flex: none;">${ic(icon, 18)}`
    + `</span><span style="flex: 1; min-width: 0;"><span style="display: flex; align-items: center; gap: 8px; font-weight: 700;">${title}${tag}`
    + `</span><span style="display: block; font-size: 13.5px; color: ${MUTED};">${sub}</span></span>${ic('right', 18, CHEV)}</button>`;
  }
  const menu = `<div style="position: relative; height: 0; z-index: 5;"><section role="dialog" aria-label="Registrar" style="position: absolute; top: -4px; right: 132px; width: 400px; background: `
    + `${GROUND}; border: 1px solid ${RULE}`
    + `; border-radius: 14px; box-shadow: 0 14px 36px rgba(28,26,24,.3); padding: 16px 18px 8px;"><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Contacto con una cuenta</p><label style="display: flex; align-items: center; gap: 8px; min-height: 44px; border: 1px solid `
    + `${FIELD}; border-radius: 10px; padding: 0 12px; color: ${MUTED};">${ic('search', 18)}`
    + `<span>Buscar cuenta</span></label><p style="font-size: 13px; color: ${MUTED}; font-weight: 650; margin-top: 12px;">Las últimas que abriste</p>` + acc('Mesón Tula, Condesa', 'Carlos · seguimiento vencido hace 1 día') + acc('Hotel Piedra Viva', 'José Luis · seguimiento vencido hace 9 días') + acc('Lone Star Vinos', 'Tito · casa · importador en Texas', false) + `<p style="font-size: 14px; font-weight: 700; margin-top: 14px; padding-top: 12px; border-top: 1px solid ${RULE};">Otra cosa</p>` + opt('check', 'Tarea para alguien del equipo', 'Qué, quién y para cuándo') + opt('plus', 'Cliente o prospecto nuevo', 'Un lugar que vas a trabajar tú') + opt('pin', 'Lead para alguien del equipo', 'Un lugar que conociste y quieres que otro siga', true) + opt('cal', 'Evento', 'Una cata, capacitación o cena por autorizar', undefined, false) + '</section></div>';
  html = fd.inicio();
  const i = html.indexOf('</header>') + '</header>'.length;
  html = html.slice(0, i) + menu + html.slice(i);
  return html.replaceAll('<title>Inicio de Dirección, final</title>', () => '<title>Registrar en computadora, el menú, etapa 0</title>');
}

export function registrar_panel() {
  let html;
  const inp = `width: 100%; min-height: 44px; border: 1px solid ${FIELD}; border-radius: 10px; background: ${GROUND}; padding: 0 12px; font: inherit; color: ${INK};`;
  const form = card(`<div style="display: flex; justify-content: space-between; gap: 8px;"><div><p style="font-size: 13px; color: ${MUTED}`
    + `; font-weight: 650;">Registrar contacto</p>\n<h2 style="font-family: ${SERIF}`
    + `; font-weight: 500; font-size: 26px; line-height: 1.1;">Hotel Piedra Viva</h2></div>${icon_btn('x', 'Cerrar sin guardar', undefined, INK)}`
    + `</div>\n<div><label for="q0" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">A nombre de</label><select id="q0" style="`
    + `${inp}"><option>José Luis</option></select></div>\n<div>`
    + `${lab('Cómo', `<span style="font-size: 13px; color: ${MUTED};">Hoy, 11:40 · <a href="#">cambiar</a></span>`)}`
    + `${seg_btns(['WhatsApp', 'Llamada', 'Visita', 'Correo'], 'Llamada')}</div>\n<div>${lab('Cómo quedó')}`
    + `${seg_btns(['Hizo pedido', 'Quiere muestra o cata', 'Lo va a pensar', 'No contestó', 'No por ahora'], 'Quiere muestra o cata')}`
    + `</div>\n<div><label for="q1" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué pasó</label>\n<textarea id="q1" rows="3" style="width: 100%; border: 1px solid `
    + `${FIELD}; border-radius: 10px; background: ${GROUND}; padding: 10px 12px; font: inherit; color: ${INK}`
    + `; resize: none;">Mariana confirma la cata el viernes con el chef. José Luis lleva Tempranillo Gran Reserva y Tinto Joven Syrah.</textarea></div>\n<div>`
    + `${lab('Próximo contacto')}${seg_btns(['Mañana', 'Viernes 18', 'En una semana', 'En dos semanas', 'Otra fecha', 'Cerrar la cuenta'], 'Viernes 18')}`
    + `\n<p style="font-size: 13px; color: ${MUTED}`
    + `; margin-top: 8px;">Sin fecha, este contacto cuenta contra su CRM de la semana.</p></div>\n<div><label for="q2" style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Qué sigue</label><input id="q2" value="Cata con el chef: llevar 2 tintos" style="`
    + `${inp}"></div>\n<button type="button" style="align-self: flex-start; border: 0; background: transparent; min-height: 44px; padding: 0; color: ${INK}`
    + `; font-weight: 650; display: inline-flex; align-items: center; gap: 6px; text-align: left;">${ic('down', 18)}`
    + `Más detalles: tipo de visita, etapa, botellas, tiempo</button>\n<div style="display: flex; gap: 8px; border-top: 1px solid ${RULE}`
    + `; padding-top: 14px;">${btn('Guardar', 'check', 'pri', true, 48)}${btn('Cancelar', null, 'sec', false, 48)}</div>\n<p style="font-size: 13px; color: `
    + `${MUTED}; text-align: center; margin-top: -6px;">También queda en la hoja de Drive de José Luis.</p>`);
  html = fd.seguimiento();
  const [i, j] = [html.indexOf('<aside'), html.indexOf('</aside>') + '</aside>'.length];
  html = html.slice(0, i) + form + html.slice(j);
  return html.replaceAll('<title>Seguimiento con la ficha abierta, final</title>', () => '<title>Registrar en computadora, el formulario en el lugar de la ficha, etapa 0</title>');
}
