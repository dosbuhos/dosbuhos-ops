// Written by diseno/kit/convierte.py from diseno/kit/fv.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import { p_band, p_block, p_check, p_chips, p_foot, p_hint, p_link, p_stat, p_stats, p_tabs, p_top } from './fl.js';
import { camp } from './fp.js';
import { ACC, GRN, MUTED, RED } from './lib.js';

export const TONO = { n: MUTED, acc: ACC, r: RED, g: GRN };

export function _t(titulo, sub, cuando, tono = 'n', prioridad = 'Normal', campana = '', k = '') {
  return { k: k, titulo: titulo, sub: sub, cuando: cuando, tono: tono, prioridad: prioridad, campana: campana };
}

export const TAREAS_TEL = { buzon: 1, banda: [['Por hacer', '38', '4 son de prioridad alta. Esta semana: 7.', null, null], ['Vencidas', '1', 'La semana pasada: 2.', null, 'r'], ['Hechas a tiempo en diciembre', '4 de 5', '', 80, null]], filtros: [['Por hacer', 38, 'n'], ['Alta', 4, 'acc'], ['Vencidas', 1, 'r'], ['Hechas', 5, 'g']], filtro: 'Por hacer', nota: 'Por fecha. Las de prioridad alta llevan la etiqueta Alta.', vencidas: [_t('Pasar tus clientes a tu correo de la bodega', 'De Eric · era para el lunes 14', 'Vencida 2 días', 'r')], grupos: [['Vence hoy', 1, [_t('Enviar cotización a Casa Olmo', 'De Eric · 12 cajas de Rosado para eventos', 'Hoy', 'a', undefined, 'Seguimientos vencidos')]], ['En siete días', 5, [_t('Nube Baja: propuesta de carta de invierno', 'De Eric · Diane revisa los vinos antes de enviar', 'Vie 18', 'n', 'Alta', 'Crecer 2027'), _t('Lista de 15 restaurantes de lujo en San Miguel', 'De Eric · nombre, comprador y si ya nos conocen', 'Vie 18', 'n', 'Alta', 'Crecer 2027'), _t('Proponer 2 fechas fijas de capacitación en enero', 'De Eric', 'Sáb 19', 'n', undefined, 'Plan Q1 2027'), _t('Llamar a 2 cuentas cerca de la bonificación del 8%', 'De Eric · Fonda Ámbar y Rosa de Sal', 'Lun 21', 'n', undefined, 'Bonificación 8%'), _t('Querétaro: 10 restaurantes para invitar a la bodega', 'De Eric · para la comida de enero', 'Mar 22', 'n', 'Alta', 'Crecer 2027')]], ['Después', 31, [_t('Completar el directorio de tus cuentas', 'De Eric · teléfono, correo y comprador de cada una', 'Lun 28', 'n', 'Baja'), _t('Proponer 2 viajes de venta para el primer trimestre', 'De Eric · destino, fechas y a quién vas a ver', 'Lun 28', 'n', undefined, 'Plan Q1 2027')]]], resto: 'Ver las 29 restantes' };

export function tareas_tel(d = TAREAS_TEL) {
  function fila(t, line = true) {
    return p_check(t['titulo'], t['sub'], t['cuando'], t['tono'], t['prioridad'], t['campana'] ? camp(t['campana']) : '', line, undefined, t['k']);
  }
  function grp(t, n) {
    return `<h2 style="font-size: 14px; font-weight: 700; color: ${MUTED}; padding: 16px 0 0; display: flex; justify-content: space-between;">${t}`
    + `<span class="num">${n}</span></h2>`;
  }
  const band = p_band([p_tabs(['Inicio', 'Tareas'], 'Tareas'), p_stats(d['banda'].map(([l, v, s, pct, tono], i) => p_stat(l, v, s, pct, null, tono, i === 0)).join(''))]);
  const chips = p_chips(d['filtros'].map(([l, n, k]) => [l, n, TONO[k]]), d['filtro']);
  const V = d['vencidas'];
  const G = d['grupos'].filter((g) => g[2].length).map((g) => g);
  const venc = V.length ? p_block('Vencidas', V.length, V.map((t, i) => fila(t, i < V.length - 1)).join('')) : '';
  const lst = '<div style="padding: 0 16px;">' + G.map(([t, n, L], gi) => grp(t, n) + L.map((x, i) => fila(x, !((gi === G.length - 1) && (i === L.length - 1)))).join('')).join('') + (d['resto'] ? p_link(d['resto']) : '') + '</div>';
  const body = p_top(d['buzon']) + band + chips + p_hint(d['nota']) + venc + lst + p_foot('Inicio', undefined, 'Nueva tarea');
  return ['Tareas del vendedor, final', body];
}
