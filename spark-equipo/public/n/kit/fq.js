// Written by diseno/kit/convierte.py from diseno/kit/fq.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import * as mx from './mx.js';
import { TILES, USA, ZLBL, ZN, mini_mx, zmoney } from './fd2.js';
import { AMBL, BR, CHEV, FIELD, REDL, p_band, p_block, p_check, p_chips, p_count, p_foot, p_hint, p_kv, p_link, p_row, p_sec, p_sheet, p_stat, p_stats, p_tabs, p_title, p_top, sbar, sheet_head } from './fl.js';
import { meta } from './fp.js';
import { ACC, ACCT, AMB, AMBT, BAND, BANDMUTED, BANDTXT, CARD, GRN, GROUND, INK, MUTED, RED, REDT, RULE, SERIF, arrows, btn, chip, ic } from './lib.js';
import { lab, seg_btns } from './phone.js';

export const PRT = ['Leads entrantes', 'Zonas y prospectos', 'Distribuidores'];

export const PT_REP = ['Eventos', 'Promociones y estrategia'];

export const PT_DIR = ['Lunes', '90 días', 'Eventos', 'Promociones'];

export const ZT = ['Zonas', 'Prospectos', 'Estados Unidos'];

export function p_seg_dark(items, active) {
  return '<div role="group" aria-label="Vista" style="display: flex; padding: 3px; border-radius: 12px; border: 1px solid #6b6862;">' + items.map((t) => `<button type="button" ${(t === active) ? 'aria-pressed="true" ' : ''}`
    + `style="flex: 1 1 auto; min-height: 44px; padding: 0 6px; border: 0; border-radius: 9px; background: ${(t === active) ? BANDTXT : 'transparent'}`
    + `; color: ${(t === active) ? INK : BANDTXT}; font-weight: 650; font-size: 14.5px; white-space: nowrap;">${t}</button>`).join('') + '</div>';
}

export function back(t) {
  return `<a href="#" style="display: inline-flex; align-items: center; gap: 2px; min-height: 44px; margin: -8px 0 -6px -4px; color: ${BANDMUTED}`
    + `; font-weight: 650; text-decoration: none;">${ic('left', 18)}${t}</a>`;
}

export function mx_one(w, sel) {
  const k = w / ((-86.5 - mx.LON0) * mx.KX);
  const h = py.round((mx.LAT1 - 14.3) * k);
  const out = mx.paths(k, { [sel]: '#9fd0a8' }, BAND, 0.6, undefined, '#5c5b57') + mx.paths(k, { [sel]: 'none' }, BANDTXT, 1.4, new Set([sel]), 'none');
  return `<svg viewBox="-4 -4 ${w + 8} ${h + 8}" width="${w}" height="${h}`
    + `" style="display: block; flex: none;" role="img" aria-label="México, con tu zona marcada">${out}</svg>`;
}

export function usa_tiles_p(sel = 'TX', t = 27, g = 4) {
  let bg, fg, out, x, y;
  const cov = Object.fromEntries(USA.map((u) => [u[0], u[2]]));
  const col = { g: ['#9fd0a8', INK], a: ['#e8c37a', INK] };
  out = '';
  for (const [st, [cx, cy]] of Object.entries(TILES)) {
    [bg, fg] = (col[(cov[st] ?? null)] ?? ['#55544f', '#d5d0c4']);
    [x, y] = [cx * (t + g), cy * (t + g)];
    out += `<rect x="${x}" y="${y}" width="${t}" height="${t}" rx="4" fill="${bg}"` + ((st === sel) ? ` stroke="${BANDTXT}" stroke-width="2"` : '') + `></rect><text x="${x + t / 2}" y="${y + t / 2 + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="${fg}">${st}</text>`;
  }
  const [w, h] = [11 * (t + g) - g, 8 * (t + g) - g];
  return `<svg viewBox="-2 -2 ${w + 4} ${h + 4}" width="${w + 4}" height="${h + 4}`
    + `" style="display: block; max-width: 100%; height: auto; font-family: inherit;" role="img" aria-label="Estados Unidos por estado: dónde hay distribuidor y cuentas">`
    + `${out}</svg>`;
}

export function money(v, col = INK) {
  return `<span class="num" style="font-weight: 700; white-space: nowrap; color: ${col};">${v}</span>`;
}

export function when(t) {
  return `<span style="font-size: 13px; color: ${MUTED}; white-space: nowrap;">${t}</span>`;
}

export function note_card(text, link) {
  return `<div style="margin: 16px 16px 0; padding: 4px 14px; border-radius: 12px; background: ${CARD}; border: 1px solid ${RULE}`
    + `; display: flex; justify-content: space-between; align-items: center; gap: 10px;"><p style="font-size: 14.5px;">${text}`
    + `</p><span style="white-space: nowrap;">${p_link(link)}</span></div>`;
}

export function rows(r = []) {
  return '<div style="padding: 2px 16px 0;">' + r.join('') + '</div>';
}

export function dir_leads() {
  const band = p_band([p_title('Prospectos'), p_tabs(PRT, 'Leads entrantes'), p_stats(p_stat('Sin dueño', '3', 'La semana pasada: 1. El más viejo llegó hace 4 días.', undefined, undefined, 'r', true) + p_stat('Valor estimado abierto', '$83,400', 'De los 6 sin avance.') + p_stat('Primera respuesta', '1.8 días', 'Promedio de diciembre. Noviembre: 3.2.'))]);
  const chips = p_chips([['Sin avance', 6, RED], ['En proceso', 5, AMB], ['Cerrados', 12, GRN], ['Todos', 23, MUTED]], 'Sin avance');
  function r(n, q, por, v, own, k, line = true) {
    return p_row(n, q, chip(own, k), line, meta(`${por} · ${v}`));
  }
  const lst = rows([r('Grupo Montaña', 'Lista de precios para 4 restaurantes en San Pedro, Monterrey.', 'Correo · hace 4 días', '$38,000', 'Sin dueño', 'r'), r('Lucía Benítez', 'Vino para su boda en marzo, 120 invitados.', 'Chat · hace 2 días', '$18,000', 'Sin dueño', 'r'), r('Hotel Faro Azul', 'Distribución en Puerto Vallarta; preguntan por precio de mayoreo.', 'Correo · ayer', '$9,500', 'De Carlos', 'a'), r('Pablo Reyes', 'Comprar 6 cajas para regalos de empresa.', 'Chat · ayer', '$4,200', 'Sin dueño', 'r'), r('Restaurante Nogal', 'Lo trajiste tú: el chef quiere probar el Chenin Blanc.', 'Eric · hoy', '$12,000', 'De José Luis', 'a'), r('Andrea Solís', 'Visita con cata para 6 personas el sábado.', 'Chat · hoy', '$1,700', 'De José Luis', 'a', false)]);
  const body = p_top(4) + band + chips + p_hint('El más viejo primero. Toca uno para asignarlo o contestarle.') + lst + p_foot(null);
  return ['Leads entrantes de Dirección en teléfono, etapa 0', body];
}

export function lead_ficha() {
  const two = `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">${btn('Correo', 'mail', 'sec', true)}${btn('Llamar', 'tel', 'sec', true)}`
    + `</div><div style="display: flex; margin-top: 8px;">${btn('Asignar a Carlos', 'users', 'pri', true, 48)}</div>`;
  const links = ['Asignar a otra persona', 'Ver la conversación', 'Hacer tarea', 'Pasarlo a cuenta'].map((t) => `<a href="#" style="display: flex; align-items: center; justify-content: space-between; min-height: 48px; border-bottom: 1px solid ${RULE}; color: `
    + `${INK}; font-weight: 650; text-decoration: none;">${t}${ic('right', 18, CHEV)}</a>`).join('');
  const inner = sheet_head('Correo · llegó el sábado 12, 18:40', 'Grupo Montaña', 'Rodrigo Treviño, director de compras · Monterrey') + `<div style="padding: 10px 16px 0; display: flex; gap: 6px; flex-wrap: wrap;">${chip('Sin dueño', 'r')}${chip('4 días sin respuesta', 'r')}</div>` + `<div style="padding: 14px 16px 0;">${two}</div>` + (`<div style="padding: 16px 16px 0;"><p style="font-size: 13px; font-weight: 700; color: ${MUTED}`
    + `;">Qué pide</p><p style="margin-top: 2px;">Lista de precios y condiciones para 4 restaurantes en San Pedro. Les interesan blancos para copeo y un tinto de guarda para la carta.</p></div>`) + (`<div style="margin: 14px 16px 0; padding: 12px 14px; border-radius: 12px; background: ${ACCT};"><p style="font-size: 13px; font-weight: 700; color: `
    + `${ACC}`
    + `;">Qué hacer</p><p style="margin-top: 4px;">Asignarlo a Carlos: entra en la iniciativa de Monterrey con Norvin. Mandar la lista de precios hoy y proponer la cata del 21 de enero.</p></div>`) + (`<div style="padding: 10px 16px 0;">${p_kv('Valor estimado', '$38,000', 'primer pedido')}`
    + `${p_kv('Sin respuesta', '4 días', 'la meta es 1 día', undefined, RED)}</div>`) + `<div style="padding: 0 16px;">${links}</div>` + (`<div style="margin-top: auto; padding: 8px 16px 18px;"><a href="#" style="display: inline-flex; align-items: center; min-height: 44px; color: ${MUTED}`
    + `; font-weight: 650;">No aplica para ventas</a></div>`);
  return ['Ficha de un lead, etapa 0', p_sheet('Grupo Montaña', inner)];
}

export function zonas() {
  const zona = `<div style="display: flex; gap: 14px; align-items: center; border-top: 1px solid ${BR}; padding-top: 12px;">${mx_one(150, 'bajio')}`
    + `<div style="min-width: 0;"><p style="font-size: 13.5px; color: ${BANDMUTED}; font-weight: 600;">Tu zona</p><p style="font-family: ${SERIF}`
    + `; font-size: 28px; line-height: 1.05;">Bajío</p><p style="font-size: 13px; color: ${BANDMUTED}`
    + `; margin-top: 4px; line-height: 1.35;">Guanajuato, Querétaro, San Luis Potosí y Aguascalientes</p></div></div>`;
  const band = p_band([p_title('Prospectos'), p_tabs(PRT, 'Zonas y prospectos'), zona, p_stats(p_stat('Vendido 2026 en la zona', '$1,284,600', '65% del potencial de $1,980,000. Por ganar: $695,400.', 65) + p_stat('Tus prospectos en proceso', '$510,000', 'Lo que valdrían al año los 3, si todos compran.') + p_stat('Lo probable', '$178,500', '35% de lo que está en proceso, por lo que hemos cerrado antes.', undefined, undefined, 'g') + p_stat('Prospectos trabajados', '11 de 14', 'Ya compran 4. Por contactar: 3.', 79), false)]);
  const chips = p_chips([['Por contactar', 3, MUTED], ['En proceso', 3, AMB], ['Ya compran', 4, GRN], ['Rechazados', 4, MUTED]], 'En proceso');
  function r(n, paso, m, v, line = true) {
    return p_row(n, paso, money(v), line, meta(m));
  }
  const lst = rows([r('Bodega Querétaro Gourmet', 'Llevar muestras para su equipo.', 'Distribuidor · Querétaro · hace 4 días', '$180,000'), r('Hotel Casa Alameda', 'Cata con el gerente de alimentos.', 'Hotel · Querétaro · hace 6 días', '$90,000'), r('Selecta Occidente', 'Cita en Guadalajara en enero.', 'Vinaterías · Guadalajara · hace 12 días', '$240,000', false)]);
  const body = p_top() + band + chips + p_hint('El contacto más reciente primero. El valor al año lo estima Spark y tú lo ajustas en la ficha.') + lst + note_card('<b>3 lugares por contactar</b> en tu zona.', 'Verlos') + p_foot(null);
  return ['Zonas y prospectos del vendedor, etapa 0', body];
}

export function dir_zonas() {
  let gap, out;
  const key = [['Fuerte', '#9fd0a8', '#9fd0a8'], ['Débil', '#e8c37a', '#e8c37a'], ['Sin presencia', 'transparent', '#aaa59a']].map(([t, c, bd]) => `<span style="display: inline-flex; align-items: center; gap: 5px;"><span style="width: 10px; height: 10px; border-radius: 2px; background: ${c}`
    + `; border: 1px solid ${bd};"></span>${t}</span>`).join('');
  const mapa = `<div style="display: flex; flex-direction: column; align-items: center; gap: 8px; color: ${BANDMUTED};">${mini_mx(280)}`
    + `<span style="display: flex; gap: 14px; font-size: 12.5px;">${key}</span></div>`;
  const band = p_band([p_title('Prospectos'), p_tabs(PRT, 'Zonas y prospectos'), p_seg_dark(ZT, 'Zonas'), mapa, p_stats(p_stat('Vendido 2026 por el equipo', '$3,000,900', 'En 5 de 9 zonas. La casa vende aparte $412,000.') + p_stat('Brecha más grande', 'CDMX y Centro', '$2.44 millones contra su potencial.', undefined, undefined, 'a') + p_stat('Zonas sin presencia', '4', 'Noroeste, Occidente, Golfo y Pacífico Sur: 41% del mercado.', undefined, undefined, 'r'), false)]);
  const order = py.sorted(Object.entries(ZN), (kv) => kv[1][3] - kv[1][2], true);
  const top = order[0][1][3] - order[0][1][2];
  out = '';
  for (const [i, [z, v]] of py.enumerate(order)) {
    gap = v[3] - v[2];
    out += `<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: ${(i < order.length - 1) ? '1px solid ' + RULE : '0'}`
    + `; background: transparent; color: ${INK}`
    + `; padding: 12px 0; display: block;"><span style="display: flex; justify-content: space-between; align-items: center; gap: 8px;"><span style="font-weight: 700; font-size: 15.5px;">`
    + `${v[0]}</span>${chip(ZLBL[v[1]], v[1])}`
    + `</span><span style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: 14px; margin-top: 8px;"><span>Por ganar</span><span class="num"><b>`
    + `${zmoney(gap)}</b> · vendido $${py.comma(v[2])}</span></span><span style="display: block; margin-top: 5px;">`
    + `${sbar(py.round(gap / top * 100), null, ACC, RULE, 8)}</span><span style="display: block; font-size: 13px; color: ${MUTED}; margin-top: 6px;">${v[4]}`
    + ` del mercado · ${v[5]} clientes activos</span><span style="display: block; font-size: 13px; color: ${MUTED};">Prospectos trabajados: ${v[6]}`
    + ` · último contacto: ${(v[7] === 'Nunca') ? v[7].toLowerCase() : v[7]}</span></button>`;
  }
  const lst = `<section style="padding: 4px 16px 0;">${out}<div style="border-top: 1px solid ${RULE}`
    + `; padding: 12px 0 0; font-size: 14.5px;"><b>Fuera de México:</b> Lone Star Vinos, importador en Texas. Cuenta de la casa: $148,000 en 2026.</div></section>`;
  const body = p_top(4) + band + p_hint('La zona con más venta por ganar primero. Toca una para ver su territorio y sus prospectos.') + lst + p_foot(null);
  return ['Zonas de Dirección en teléfono, etapa 0', body];
}

export function dir_usa() {
  let a_, c, d, i, k, n, out, st, t_, u_;
  const key = [['Con cuentas', '#9fd0a8'], ['Solo distribuidor', '#e8c37a'], ['Sin cobertura', '#6b6862']].map(([t, c]) => `<span style="display: inline-flex; align-items: center; gap: 5px;"><span style="width: 10px; height: 10px; border-radius: 2px; background: ${c}`
    + `;"></span>${t}</span>`).join('');
  const mapa = `<div style="display: flex; flex-direction: column; align-items: center; gap: 8px; color: ${BANDMUTED};">${usa_tiles_p()}`
    + `<span style="display: flex; gap: 12px; font-size: 12.5px; flex-wrap: wrap; justify-content: center;">${key}</span></div>`;
  const band = p_band([p_title('Prospectos'), p_tabs(PRT, 'Zonas y prospectos'), p_seg_dark(ZT, 'Estados Unidos'), mapa, p_stats(p_stat('Cajas enviadas en 2026', '170', 'Del reporte del importador, Lone Star Vinos. En 2025: 151.', undefined, undefined, 'g') + p_stat('Estados con distribuidor', '9', '12 distribuidores. 8 recompraron este año.') + p_stat('Cuentas conocidas', '13', 'Todas en Texas. En los otros 8 estados no sabemos dónde se vende.', undefined, undefined, 'a') + p_stat('En la tarjeta QR', '10 y 9', 'Distribuidores y cuentas que se muestran al público.'), false)]);
  const lab_ = { g: 'Con cuentas', a: 'Solo distribuidor' };
  out = '';
  for ([i, [st, n, k, d, c, a_, u_, t_]] of py.enumerate(USA)) {
    out += `<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: ${(i < USA.length - 1) ? '1px solid ' + RULE : '0'}`
    + `; background: transparent; color: ${INK}`
    + `; padding: 12px 0; display: block;"><span style="display: flex; justify-content: space-between; align-items: center; gap: 8px;"><span style="font-weight: 700; font-size: 15.5px;">`
    + `${n}</span>${chip(lab_[k], k)}</span><span style="display: block; font-size: 14px; color: ${MUTED}; margin-top: 2px;">${d}`
    + `</span><span style="display: grid; grid-template-columns: 1fr 76px; gap: 10px; align-items: center; margin-top: 8px;">`
    + `${sbar(py.round(c / 60 * 100), null, ACC, RULE, 8)}<span class="num" style="text-align: right; font-size: 14px;"><b>${c}`
    + `</b> cajas</span></span><span style="display: block; font-size: 13px; color: ${MUTED}; margin-top: 6px;">`
    + `${a_ ? String(a_) + ' cuentas conocidas' : 'Sin cuentas conocidas'} · último envío en ${u_} · `
    + `${(t_ === 'Sí') ? 'en la tarjeta' : 'no está en la tarjeta'}</span></button>`;
  }
  const lst = `<section style="padding: 4px 16px 0;">${out}<div style="border-top: 1px solid ${RULE}`
    + `; padding: 12px 0 0; font-size: 14.5px;"><b>Sin cobertura:</b> 41 estados y Washington D. C.</div><p style="font-size: 13px; color: ${MUTED}`
    + `; margin-top: 10px;">La tarjeta QR toma de aquí su lista de dónde nos venden: lo que cambies aquí cambia allá.</p></section>`;
  const body = p_top(4) + band + p_hint('El estado con más cajas primero. Toca uno para ver sus distribuidores y sus cuentas.') + lst + p_foot(null);
  return ['Estados Unidos en teléfono, etapa 0', body];
}

export function distribuidores() {
  const band = p_band([p_title('Prospectos'), p_tabs(PRT, 'Distribuidores'), p_stats(p_stat('Los que llevas, en proceso', '2', 'Valen $420,000 al año si compran.', undefined, undefined, 'a', true) + p_stat('Catalogados', '0', 'Meta del equipo: 3 con pedido al 31 de enero. Va 1.') + p_stat('Distribuidor en Querétaro', 'En proceso', 'Meta al 31 de marzo. Tu candidato: Bodega Querétaro Gourmet.'))]);
  const chips = p_chips([['Por contactar', 1, MUTED], ['En proceso', 2, AMB], ['Catalogados', 0, GRN], ['Rechazados', 1, MUTED]], 'En proceso');
  function r(n, paso, m, v, line = true) {
    return p_row(n, paso, money(v), line, meta(m));
  }
  const lst = rows([r('Selecta Occidente', 'Cita en Guadalajara en enero.', 'Vinaterías · Guadalajara · hace 12 días', '$240,000'), r('Bodega Querétaro Gourmet', 'Llevar muestras para su equipo.', 'Distribuidor · Querétaro · hace 4 días', '$180,000', false)]);
  const body = p_top() + band + chips + p_hint('Solo los distribuidores que llevas tú. El que lleva más tiempo sin contacto primero.') + lst + p_foot(null);
  return ['Distribuidores del vendedor, etapa 0', body];
}

export function prospecto_ficha() {
  const seg = seg_btns(['Por contactar', 'En proceso', 'Catalogado', 'Rechazado'], 'En proceso');
  const two = `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">${btn('WhatsApp', 'wa', 'sec', true)}${btn('Llamar', 'tel', 'sec', true)}`
    + `</div><div style="display: flex; margin-top: 8px;">${btn('Registrar contacto', 'plus', 'pri', true, 48)}</div>`;
  const inner = sheet_head('Distribuidor con tienda · Bajío', 'Bodega Querétaro Gourmet', 'Querétaro, Qro. · Laura Mendiola, compras') + `<div style="padding: 10px 16px 0; display: flex; gap: 6px; flex-wrap: wrap;">${chip('En proceso', 'a')}${chip('Distribuidor', 'n')}</div>` + `<div style="padding: 14px 16px 0;">${two}</div>` + (`<div style="margin: 14px 16px 0; padding: 12px 14px; border-radius: 12px; background: ${AMBT}; border: 1px solid ${AMBL}`
    + `;"><div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><span style="font-size: 13px; font-weight: 700; color: `
    + `${AMB};">Siguiente paso</span>${chip('Para el vie 18', 'n')}`
    + `</div><p style="margin-top: 6px; font-weight: 600;">Llevar muestras para su equipo.</p></div>`) + (`<div style="margin: 12px 16px 0; border: 1px solid ${RULE}`
    + `; border-radius: 12px; padding: 10px 14px; display: flex; justify-content: space-between; align-items: center; gap: 10px;"><div><p style="font-size: 13px; color: `
    + `${MUTED}`
    + `; font-weight: 600;">Valor estimado</p><p class="num" style="font-size: 19px; font-weight: 700;">$180,000 <span style="font-size: 13.5px; font-weight: 400; color: `
    + `${MUTED};">al año</span></p><p style="font-size: 13px; color: ${MUTED};">Lo ajustaste tú el 12 de diciembre. Spark estimaba $150,000.</p></div>`
    + `${btn('Ajustar', null, 'sec')}</div>`) + (`<div style="padding: 8px 16px 0;">${p_kv('Teléfono', '442 555 0121')}${p_kv('Correo', 'laura@bqgourmet.example')}`
    + `${p_kv('Línea', 'Clásicos y Tempranillo Gran Reserva', undefined, false)}</div>`) + `<div style="padding: 12px 16px 0;">${lab('Estado')}${seg}</div>` + (`<div style="padding: 16px 16px 0;"><p style="font-size: 13px; color: ${MUTED}`
    + `; font-weight: 650;">Qué pasó</p><p style="font-size: 14.5px; margin-top: 4px;"><b>12 dic, visita (José Luis):</b> les gustó el Chenin Blanc. Piden muestras para que su equipo de piso las pruebe.</p><p style="font-size: 14.5px; margin-top: 6px;"><b>28 nov, llamada (José Luis):</b> primer contacto. Venden a 30 restaurantes de Querétaro.</p></div>`) + (`<div style="margin-top: auto; padding: 10px 16px 18px; display: flex; gap: 4px 18px; flex-wrap: wrap;">${p_link('Pasarlo a cuenta')}`
    + `${p_link('Ver la zona')}</div>`);
  return ['Ficha de un prospecto, etapa 0', p_sheet('Bodega Querétaro Gourmet', inner, 40)];
}

export function eventos() {
  const band = p_band([p_title('Plan'), p_tabs(PT_REP, 'Eventos'), p_stats(p_stat('Por autorizar', '1', 'La pediste el lunes 14. Dirección contesta en 2 días.', undefined, undefined, 'a', true) + p_stat('Botellas en eventos, diciembre', '18 de 24', 'Tu presupuesto del mes.', 75) + p_stat('Venta atribuida a tus eventos', '$31,400', 'En 2026. Por cada $1 en vino de evento: $4.30 en venta.'))]);
  const urg = p_block('Por resolver', 1, p_row('Falta el resultado de la capacitación en Hacienda Tres Cruces', 'Fue el 4 de diciembre. Se reporta a los 7 días: quiénes fueron, fotos, botellas y pedidos.', chip('5 días tarde', 'r'), false));
  const chips = p_chips([['Por autorizar', 1, AMB], ['Autorizados', 1, MUTED], ['Por reportar', 1, RED], ['Cerrados', 5, GRN]], 'Por autorizar');
  const lst = rows([p_row('Cata para el piso de Casa Olmo', 'Jue 7 ene · 8 botellas · $2,400', chip('Por autorizar', 'a'), false, meta('Venta esperada $18,000: 7.5 veces el costo'))]);
  const pasos = ['Se pide con números, 15 días antes: a quién va, cuántos, botellas y venta esperada.', 'Venta esperada de al menos 3 veces el costo del vino.', 'Dirección autoriza; las botellas salen como pedido en $0 en Zoho.', 'A los 7 días: nombres, fotos, botellas usadas y pedidos que salieron.'].map((t) => `<li>${t}</li>`).join('');
  const como = p_sec('Cómo se autoriza un evento', '', `<ol style="margin: 4px 0 0; padding-left: 20px; font-size: 14.5px; color: ${MUTED}; display: flex; flex-direction: column; gap: 6px;">${pasos}</ol>`, 22);
  const pedir = `<div style="padding: 16px 16px 0; display: flex;">${btn('Pedir un evento', 'plus', 'sec', true, 48)}</div>`;
  const body = p_top() + band + urg + chips + lst + pedir + como + p_foot(null);
  return ['Eventos del vendedor, etapa 0', body];
}

export function estrategia() {
  const band = p_band([p_title('Plan'), p_tabs(PT_REP, 'Promociones y estrategia'), p_stats(p_stat('Promoción vigente', 'Bonificación 8%', 'Termina el 31 de diciembre. 2 cuentas tuyas ya la ganaron y 2 están cerca.', undefined, undefined, undefined, true) + p_stat('Tu meta 2027', '$1,550,000', '+21% sobre lo vendido en 2026.') + p_stat('Nos sirven por copa', '14 de 20', 'Meta del equipo al 31 de marzo. 6 son tuyas.', 70))]);
  function promo(t, d, f, e, k, line = true) {
    return p_row(t, d, chip(e, k), line, meta(f));
  }
  const promos = p_sec('Promociones', p_count('2'), promo('Bonificación 8%', 'El cliente que sube 20% su compra del trimestre recibe 8% en vino.', '1 oct al 31 dic', 'Vigente', 'g') + promo('Cierres de inicio de año', 'Precio especial en vinos de fin de existencia: Grenache 2021 y Malbec 2020.', '5 ene al 15 feb · la lista sale el 19 dic', 'En preparación', 'a', false));
  function ini(t, d, pr, pc_, line = true) {
    return `<button type="button" style="width: 100%; text-align: left; border: 0; border-bottom: ${line ? '1px solid ' + RULE : '0'}`
    + `; background: transparent; color: ${INK}`
    + `; padding: 12px 0; display: block;"><span style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;"><span style="font-weight: 700; font-size: 15.5px;">`
    + `${t}</span><span class="num" style="font-weight: 700; white-space: nowrap;">${pr}</span></span><span style="display: block; margin: 7px 0 6px;">`
    + `${sbar(pc_, null, ACC, RULE, 6)}</span><span style="display: block; font-size: 14px; color: ${MUTED};">${d}</span></button>`;
  }
  const inic = p_sec('Iniciativas en las que estás', p_count('2'), ini('Copeo: que nos sirvan por copa', 'Meta: 20 cuentas al 31 de marzo. Hoy nos sirven 14; 6 son tuyas y tienes 2 propuestas.', '14 de 20', 70) + ini('Querétaro: distribuidor y 10 restaurantes', 'Comida en la bodega en enero y un distribuidor en la plaza al 31 de marzo.', 'En marcha', 25, false), 22);
  const metas = p_sec('Metas', p_count('2 tuyas'), p_row('9 lugares de primer nivel en San Miguel', 'Al 28 de febrero.', chip('6 de 9', 'n')) + p_row('Un distribuidor en Querétaro', 'Al 31 de marzo.', chip('En proceso', 'n'), false), 22);
  const docs = p_sec('Documentos', p_count('1'), p_row('Reglas de comisión y del CRM', 'Vigente desde el 7 de diciembre.', '', false) + `<p style="font-size: 13px; color: ${MUTED}; margin-top: 4px;">Aquí aparece lo que Dirección comparte con el equipo.</p>`, 22);
  const body = p_top() + band + promos + inic + metas + docs + p_foot(null);
  return ['Promociones y estrategia del vendedor, etapa 0', body];
}

export function dir_lunes() {
  const band = p_band([p_title('Revisión del lunes', 'Semana del 7 al 13 de diciembre', arrows('')), p_tabs(PT_DIR, 'Lunes'), p_stats(p_stat('Venta de noviembre y diciembre', '$550,900', '83% de $665,000 al 31 dic. El ritmo pide 78%.', 83, 78, undefined, true) + p_stat('Registro al corriente', '2 de 3', 'Meta: 3 de 3 al 31 dic. Falta Daniel.', undefined, undefined, 'a') + p_stat('Vencido de más de 90 días', '$186,000', 'Meta: menos de $100,000. Hace un mes: $243,300.', undefined, undefined, 'r') + p_stat('Distribuidores nuevos con pedido', '1 de 3', 'Meta al 31 ene. Lo actualizas tú.', 33) + p_stat('San Miguel, lugares de primer nivel', '6 de 9', 'Meta al 28 feb. Lo actualizas tú.', 67))]);
  function dec(t, s, tag, a, b_, line = true) {
    return `<div style="padding: 12px 0; border-bottom: ${line ? '1px solid ' + REDL : '0'}`
    + `;"><p style="font-weight: 700; display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">${t} ${tag}</p><p style="font-size: 14px; color: `
    + `${MUTED}; margin-top: 2px;">${s}</p><div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 10px;">`
    + `${btn(a, null, 'pri', true)}${btn(b_, null, 'sec', true)}</div></div>`;
  }
  const decide = `<section style="margin: 16px 16px 0; border: 1px solid ${REDL}; background: ${REDT}`
    + `; border-radius: 12px; padding: 10px 14px 2px;"><h2 style="font-size: 16px; font-weight: 700; display: flex; align-items: center; gap: 8px;">Para decidir `
    + `${chip('3', 'r')}</h2>` + dec('Daniel: la semana no quedó al día', '22 contactos de 30 y 3 cuentas vencidas al cierre del lunes. La regla le descuenta 5% de diciembre.', chip('CRM', 'r'), 'Confirmar el 5%', 'Ver su CRM') + dec('Lista de precios 2027', 'Compromiso de Dirección en el plan. Era para el 15 de diciembre.', chip('Vencido 1 día', 'r'), 'Hecho', 'Mover fecha') + dec('Reglas de custodia firmadas por cada vendedor', 'Compromiso de Dirección, con contador y abogado. Era para el 30 de noviembre.', chip('Vencido 15 días', 'r'), 'Hecho', 'Mover fecha', false) + '</section>';
  const [ok, no] = [chip('Al día', 'g'), chip('No al día', 'r')];
  function person(n, zone, pts, summary = '', open_ = '') {
    const head = `<div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;"><div style="min-width: 0;"><p style="font-weight: 700; font-size: 16px;">`
    + `${n}</p><p style="font-size: 13px; color: ${MUTED};">${zone}</p></div><button type="button" aria-expanded="${open_ ? 'true' : 'false'}`
    + `" style="min-height: 44px; padding: 0 12px; border: 1px solid ${FIELD}; border-radius: 10px; background: transparent; color: ${INK}`
    + `; font-weight: 650; font-size: 14.5px; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;">${pts}`
    + `${ic(open_ ? 'x' : 'down', 16)}</button></div>`;
    const s_ = summary ? `<p style="font-size: 14px; color: ${MUTED}; margin-top: 8px;">${summary}</p>` : '';
    return `<div style="border: 1px solid ${RULE}; border-radius: 12px; background: ${CARD}; padding: 12px 14px; margin-top: 10px;">${head}${s_}${open_}</div>`;
  }
  function point(i, t, s, done = false, line = true) {
    const act = done ? `<div style="margin-top: 8px;">${chip('Ya es tarea de José Luis · vie 18', 'g')}</div>` : `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 10px;">${btn('Hacer tarea', null, 'pri', true)}`
    + `${btn('Visto', null, 'sec', true)}</div>`;
    return `<li style="display: flex; gap: 10px; align-items: flex-start; padding: 12px 0; border-bottom: ${line ? '1px solid ' + RULE : '0'}`
    + `;"><span class="num" style="width: 24px; height: 24px; border-radius: 50%; border: 1.5px solid ${INK}`
    + `; font-size: 13px; font-weight: 700; display: grid; place-items: center; flex: none;">${i}`
    + `</span><div style="flex: 1; min-width: 0;"><p style="font-weight: 700;">${t}</p><p style="font-size: 14px; color: ${MUTED};">${s}</p>${act}</div></li>`;
  }
  const jl = '<div style="margin-top: 6px;">' + p_kv('Contactos', '31 de 30') + p_kv('CRM semanal', ok, '2 de 2 en dic') + p_kv('Calidad', '78', 'faltan siguientes pasos con fecha') + p_kv('Diciembre contra el ritmo', '+$20,900') + p_kv('Capacitaciones', '1 de 2') + p_kv('Tareas', '1 vencida', '4 de 5 a tiempo') + p_kv('Preguntas tuyas', '1', 'sin responder') + '<ol style="list-style: none; padding: 0; margin: 0;">' + point(1, 'Nube Baja pide propuesta de carta', 'Entregarla antes del viernes; Diane revisa los vinos.', true) + point(2, '3 cuentas pidieron en noviembre y no en diciembre', 'Café Arriero, Vinoteca Salto y Mercado 33: llamada esta semana.') + point(3, 'Hotel Piedra Viva lleva 9 días vencido', 'Quedó de llevar muestras del Tempranillo Gran Reserva.', undefined, false) + '</ol></div>';
  const personas = p_sec('Persona por persona', p_count('8 puntos'), person('José Luis', 'San Miguel, Bajío', '3 puntos', undefined, jl) + person('Carlos', 'CDMX, Monterrey', '2 puntos', 'Contactos 34 de 30 · CRM al día · 4 tareas vencidas · +$18,800 contra el ritmo') + person('Daniel', 'Embajador, CDMX', '3 puntos', 'Contactos 22 de 30 · CRM no al día · Ópalo −2% contra 2025'), 22);
  const acuerdos = p_sec('Acuerdos de esta junta', p_count('3'), p_check('Propuesta de carta para Nube Baja', 'José Luis', 'Vie 18', 'n', 'Alta') + p_check('Confirmar con Norvin la cata del 21 de enero', 'Carlos', 'Vie 18') + p_check('Lista de precios 2027 en Materiales', 'Eric', 'Jue 17', 'n', 'Alta', undefined, false) + (`<label for="ac" style="display: block; font-size: 14px; font-weight: 700; margin: 12px 0 8px;">Acuerdo nuevo</label><div style="display: flex; gap: 8px;"><input id="ac" placeholder="Qué, quién y para cuándo" style="flex: 1; min-width: 0; min-height: 46px; border: 1px solid `
    + `${FIELD}; border-radius: 10px; background: ${GROUND}; padding: 0 12px; font: inherit; color: ${INK};">${btn('Agregar', null, 'sec')}</div>`) + `<div style="display: flex; margin-top: 14px;">${btn('Cerrar la junta y mandar el resumen', 'check', 'pri', true, 52)}</div>` + (`<p style="font-size: 13px; color: ${MUTED}`
    + `; text-align: center; margin-top: 8px;">Cada acuerdo queda como tarea de su dueño. El resumen les llega por correo.</p>`), 22);
  const vencen = p_sec('Vencen esta semana en el plan', p_count('5'), p_row('Presupuesto 2027 por persona y plaza', 'Dirección', chip('Hoy', 'a')) + p_row('Lista de restaurantes de lujo', 'José Luis', chip('Vie 18', 'n')) + p_row('3 catas virtuales con vino enviado', 'Carlos', chip('Vie 18', 'n')) + p_row('Propuesta de cierres de inicio de año', 'Carlos', chip('Sáb 19', 'n')) + p_row('Separar en Zoho las muestras de CDMX', 'Dirección', chip('Dom 20', 'n'), false) + p_link('Abrir el plan de 90 días'), 22);
  const body = p_top(4) + band + p_hint('Media hora. Spark la preparó el martes a las 7:30. Arriba, los cinco números del plan.') + decide + personas + acuerdos + vencen + p_foot(null);
  return ['Revisión del lunes en teléfono, etapa 0', body];
}

export function dir_plan() {
  const band = p_band([p_title('Plan de 90 días', '1 de diciembre al 28 de febrero'), p_tabs(PT_DIR, '90 días'), p_stats(p_stat('Hechos', '18 de 46', 'A esta altura el plan pide 16.', 39, 35, undefined, true) + p_stat('Vencidos', '3', 'La semana pasada: 5.', undefined, undefined, 'r') + p_stat('Vencen en siete días', '5', '2 son de Dirección.', undefined, undefined, 'a'))]);
  const chips = p_chips([['Vencidos', 3, RED], ['Esta semana', 5, AMB], ['Después', 20, MUTED], ['Hechos', 18, GRN]], 'Esta semana') + p_chips(['Todos', 'Dirección', 'José Luis', 'Carlos', 'Daniel'].map((n) => [n, '', MUTED]), 'Todos', '6px 16px 2px');
  const lst = rows([p_check('Presupuesto 2027 por persona y plaza', 'Dirección · se mide: metas 2027 en Spark antes del 1 de enero', 'Hoy', 'a'), p_check('Lista de restaurantes de lujo en San Miguel', 'José Luis · se mide: 15 lugares con comprador', 'Vie 18'), p_check('3 catas virtuales con vino enviado', 'Carlos · se mide: 3 catas con fecha y vino entregado', 'Vie 18'), p_check('Propuesta de cierres de inicio de año', 'Carlos · se mide: vinos, precio y a quién', 'Sáb 19'), p_check('Separar en Zoho las muestras de CDMX', 'Dirección · se mide: almacén CDMX con cada muestra', 'Dom 20', undefined, undefined, undefined, false)]);
  const add = `<div style="padding: 14px 16px 0; display: flex;">${btn('Agregar compromiso', 'plus', 'sec', true, 48)}</div>`;
  const body = p_top(4) + band + chips + p_hint('El que vence primero arriba. El círculo lo marca hecho; el texto abre el compromiso.') + lst + add + p_foot(null);
  return ['Plan de 90 días en teléfono, etapa 0', body];
}
