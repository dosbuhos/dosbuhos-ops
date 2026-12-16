// Written by diseno/kit/convierte.py from diseno/kit/fe.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import { BR, p_band, p_count, p_foot, p_link, p_row, p_sec, p_title, p_top, sbar } from './fl.js';
import { ACC, AMB, BANDMUTED, INK, MUTED, RULE, chip, ic } from './lib.js';

export function p_efect() {
  const back = `<a href="#" style="display: inline-flex; align-items: center; gap: 2px; min-height: 44px; margin: -8px 0 -6px -4px; color: ${BANDMUTED}`
    + `; font-weight: 650; text-decoration: none;">${ic('left', 18)}KPIs</a>`;
  const band_ = p_band([back, p_title('Efectividad 2026'), `<div style="display: flex; align-items: flex-end; gap: 12px;"><p class="num" style="font-size: 52px; font-weight: 700; line-height: 1;">85</p><p style="font-size: 14px; color: `
    + `${BANDMUTED}; padding-bottom: 5px;">de 100, al 16 de diciembre.<br>Ejecutivo comercial.</p></div>`, `<p style="font-size: 14px; color: ${BANDMUTED}; border-top: 1px solid ${BR}`
    + `; padding: 10px 0 8px;">Cuánto de tu trabajo se vuelve venta. Creces 24% sin tus cuentas heredadas.</p>`]);
  const M = [['Contactos que compran en 30 días', '18%: 5 de 28', 10, 25], ['Crecimiento sin cuentas heredadas', '+24%', 25, 25], ['Venta de clientes nuevos', '14%: $179,300', 20, 20], ['Prospectos que ya compraron', '4 de 11', 15, 15], ['Ventas con contacto previo', '96%', 15, 15]];
  const rows = M.map(([n, v, pts, mx_], i) => `<button type="button" style="width: 100%; border: 0; border-bottom: ${(i < M.length - 1) ? '1px solid ' + RULE : '0'}`
    + `; background: transparent; color: ${INK}`
    + `; padding: 11px 0; text-align: left; display: block; min-height: 60px;"><span style="display: flex; justify-content: space-between; gap: 10px;"><span style="font-weight: 650;">`
    + `${n}</span><span class="num" style="font-weight: 700; white-space: nowrap;">${pts} <span style="color: ${MUTED}; font-weight: 500;">de ${mx_}`
    + `</span></span></span><span style="display: block; margin: 7px 0 5px;">`
    + `${sbar(py.round(pts / mx_ * 100), null, (pts / mx_ >= 0.6) ? ACC : AMB, RULE, 6)}</span><span style="display: block; font-size: 13.5px; color: `
    + `${MUTED};">${v}</span></button>`).join('');
  const her = p_sec('Sin cuentas heredadas', '', `<p style="font-size: 14.5px; color: ${MUTED}`
    + `;">71% de tu venta ($912,000) viene de cuentas heredadas. El resto: $372,600 contra $300,500 el año pasado, +24%.</p>`, 22);
  const nue = p_sec('Clientes nuevos y perdidos', p_count('4 nuevos · 1 perdido'), p_row('Rosa de Sal', '$98,400 este año', chip('Nuevo', 'g')) + p_row('Casa Olmo', '$64,300 este año', chip('Nuevo', 'g')) + p_row('Bistró Corredor', '$9,400 este año', chip('Nuevo', 'g')) + p_row('Mercado 33', '$7,200 este año', chip('Nuevo', 'g')) + p_row('Café del Parque', '$31,200 el año pasado y nada este año', chip('Perdido', 'r'), false), 22);
  const pro = p_sec('Prospección', p_count('4 de 11 ya compraron'), p_row('Rosa de Sal', 'Primera prospección 6 oct · $98,400 después', chip('Compró', 'g')) + p_row('Casa Olmo', 'Primera prospección 14 ago · $64,300 después', chip('Compró', 'g')) + p_row('Restaurante Nogal', 'Primera prospección hoy', chip('Sin compra', 'n'), false) + p_link('Ver los 11'), 22);
  const body = p_top() + band_ + `<section style="padding: 6px 16px 0;">${rows}</section>` + her + nue + pro + p_foot('Ventas');
  return ['Efectividad del vendedor, etapa 0', body];
}
