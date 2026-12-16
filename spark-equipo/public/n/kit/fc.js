// Written by diseno/kit/convierte.py from diseno/kit/fc.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import * as datos from './datos.js';
import { BANDTXT, MUTED, RULE, ic } from './lib.js';

export const RT = ['Materiales de venta', 'Premios'];

export function rsearch(ph, w = 300) {
  return `<label style="display: flex; align-items: center; gap: 8px; min-height: 44px; min-width: ${w}`
    + `px; border-radius: 10px; background: #5a5852; padding: 0 12px; color: ${BANDTXT};">${ic('search', 18)}<span>${ph}</span></label>`;
}

export function li(n, s2, right = '') {
  return `<li style="display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 9px 0; border-bottom: 1px solid ${RULE}`
    + `;"><span style="min-width: 0;"><b style="font-weight: 650;">${n}</b><br><span style="font-size: 13px; color: ${MUTED};">${s2}</span></span>${right}`
    + `</li>`;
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
