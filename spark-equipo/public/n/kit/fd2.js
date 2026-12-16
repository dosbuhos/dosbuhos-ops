// Written by diseno/kit/convierte.py from diseno/kit/fd2.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import * as r3 from './r3.js';
import { band, card, lnk, nm, split, table, tr } from './desk.js';
import { PT, VT, _fix, filt, hint, mut, num, nw, people, pg, sbtn, sec_h } from './fd.js';
import { FIELD, REDL, d_stat, sbar } from './fl.js';
import { ACC, AMB, CARD, INK, MUTED, REDT, RULE, arrows, btn, chip, h2, ic, status_tabs } from './lib.js';
import { head_card } from './r3.js';

export function gauge(pct, w = 190) {
  const [r, cx, cy, sw] = [78, 100, 96, 18];
  function arc(a0, a1, col) {
    const x0 = cx - r * Math.cos(Math.PI * a0);
    const y0 = cy - r * Math.sin(Math.PI * a0);
    const x1 = cx - r * Math.cos(Math.PI * a1);
    const y1 = cy - r * Math.sin(Math.PI * a1);
    return `<path d="M${py.fixed(x0, 1)} ${py.fixed(y0, 1)} A${r} ${r} 0 0 1 ${py.fixed(x1, 1)} ${py.fixed(y1, 1)}" stroke="${col}" stroke-width="${sw}`
    + `" fill="none"></path>`;
  }
  const p = Math.max(0, Math.min(pct, 100)) / 100;
  const nx = cx - (r - 4) * Math.cos(Math.PI * p);
  const ny = cy - (r - 4) * Math.sin(Math.PI * p);
  return `<svg viewBox="0 0 200 108" width="${w}" height="${py.round(w * 108 / 200)}" role="img" aria-label="${pct} de 100">` + arc(0, 0.39, '#b3402d') + arc(0.405, 0.69, '#a87a1c') + arc(0.705, 1, '#2f7a45') + (`<line x1="${cx}" y1="${cy}" x2="${py.fixed(nx, 1)}" y2="${py.fixed(ny, 1)}" stroke="${INK}`
    + `" stroke-width="4" stroke-linecap="round"></line><circle cx="${cx}" cy="${cy}" r="6.5" fill="${INK}"></circle></svg>`);
}

export function lrow(k, v) {
  return `<div style="display: flex; justify-content: space-between; gap: 10px; padding: 6px 0; border-bottom: 1px solid ${RULE}`
    + `; font-size: 14.5px;"><span style="color: ${MUTED};">${k}</span><span class="num" style="font-weight: 650; text-align: right;">${v}</span></div>`;
}

export function cards3(cs = []) {
  return '<div style="display: flex; flex-wrap: wrap; gap: 16px; align-items: stretch;">' + cs.map((c) => `<div style="flex: 1 1 340px; min-width: 0; display: flex;">${c}</div>`).join('') + '</div>';
}

export function pcard(inner) {
  return `<section style="border: 1px solid ${RULE}; border-radius: 14px; background: ${CARD}`
    + `; padding: 18px 20px; display: flex; flex-direction: column; gap: 12px; width: 100%;">${inner}</section>`;
}

export function phead(name, role, tag = '') {
  return `<div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;"><div><h2 style="font-size: 18px; font-weight: 700;">`
    + `${name}</h2><p style="font-size: 13.5px; color: ${MUTED};">${role}</p></div>${tag}</div>`;
}

export function cap(t) {
  return `<p style="font-size: 12.5px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; color: ${MUTED};">${t}</p>`;
}

export function efectividad(e0 = false) {
  const b = band('Efectividad 2026', VT, 'Efectividad', [d_stat('José Luis', '85 <span style="font-size: 17px; color: #c9c4b7;">de 100</span>', 'Crece 24% sin sus cuentas heredadas.', 85), d_stat('Carlos', '62 <span style="font-size: 17px; color: #c9c4b7;">de 100</span>', 'Crece 9% sin heredadas; poca venta de clientes nuevos.', 62), d_stat('Daniel', '73 <span style="font-size: 17px; color: #c9c4b7;">de 100</span>', 'Ópalo compra 2% menos que en 2025.', 73)]);
  function met(rows) {
    return '<div>' + rows.map(([n, v, pts, mx_]) => `<div style="display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; padding: 8px 0; border-bottom: 1px solid ${RULE}`
    + `; font-size: 14.5px;"><span>${n}</span><span class="num" style="font-weight: 700; text-align: right;">${pts} <span style="color: ${MUTED}`
    + `; font-weight: 400;">de ${mx_}</span></span><span style="color: ${MUTED}; font-size: 13.5px;">${v}`
    + `</span><span style="width: 90px; align-self: center;">${sbar(py.round(pts / mx_ * 100), null, (pts / mx_ >= 0.6) ? ACC : AMB, RULE, 6)}</span></div>`).join('') + '</div>';
  }
  function lst(items) {
    return '<div>' + items.map(([n, s, t, k]) => `<div style="display: flex; justify-content: space-between; gap: 8px; padding: 8px 0; border-bottom: 1px solid ${RULE}`
    + `;"><span><b style="font-weight: 650;">${n}</b><br><span style="font-size: 13.5px; color: ${MUTED};">${s}</span></span>${chip(t, k)}</div>`).join('') + '</div>';
  }
  function head(n, role, sc, k) {
    return phead(n, role, chip(`${sc} de 100`, k)) + `<div style="display: flex; justify-content: center;">${gauge(sc, 200)}</div>`;
  }
  const jl = pcard(head('José Luis', 'Ejecutivo comercial', 85, 'g') + met([['Contactos que compran en 30 días', '18%: 5 de 28', 10, 25], ['Crecimiento sin cuentas heredadas', '+24%', 25, 25], ['Venta de clientes nuevos', '14%: $179,300', 20, 20], ['Prospectos que ya compraron', '4 de 11', 15, 15], ['Ventas con contacto previo', '96%', 15, 15]]) + cap('Sin cuentas heredadas') + (`<p style="font-size: 14px; color: ${MUTED}`
    + `;">71% de su venta ($912,000) viene de cuentas heredadas. El resto: $372,600 contra $300,500 el año pasado (+24%).</p>`) + cap('Clientes nuevos (4) y perdidos (1)') + lst([['Rosa de Sal', '$98,400 este año', 'Nuevo', 'g'], ['Casa Olmo', '$64,300 este año', 'Nuevo', 'g'], ['Café del Parque', '$31,200 el año pasado', 'Perdido', 'r']]) + cap('Prospección') + lst([['Rosa de Sal', 'Primera prospección 6 oct · $98,400 después', 'Compró', 'g'], ['Casa Olmo', 'Primera prospección 14 ago · $64,300 después', 'Compró', 'g'], ['Restaurante Nogal', 'Primera prospección hoy', 'Sin compra', 'n']]) + lnk('Ver los 11'));
  const ca = pcard(head('Carlos', 'Ejecutivo comercial', 62, 'a') + met([['Contactos que compran en 30 días', '25%: 6 de 24', 16, 25], ['Crecimiento sin cuentas heredadas', '+9%', 10, 25], ['Venta de clientes nuevos', '8%: $136,900', 8, 20], ['Prospectos que ya compraron', '5 de 9', 13, 15], ['Ventas con contacto previo', '92%', 15, 15]]) + cap('Sin cuentas heredadas') + (`<p style="font-size: 14px; color: ${MUTED}`
    + `;">48% de su venta ($823,800) viene de cuentas heredadas. El resto: $892,500 contra $818,800 el año pasado (+9%).</p>`) + cap('Clientes nuevos (3) y perdidos (0)') + lst([['Casa Ceiba, Tulum', '$81,500 este año', 'Nuevo', 'g'], ['Distribuidora Peninsular', '$34,000 este año', 'Nuevo', 'g'], ['Hostal Azul', '$21,400 este año', 'Nuevo', 'g']]) + cap('Prospección') + lst([['Casa Ceiba, Tulum', 'Primera prospección 21 feb · $81,500 después', 'Compró', 'g'], ['Distribuidora Peninsular', 'Primera prospección 2 oct · $34,000 después', 'Compró', 'g'], ['Grupo Montaña', 'Lead del 12 dic', 'Sin compra', 'n']]) + lnk('Ver los 9'));
  const da = pcard(head('Daniel', 'Embajador de marca', 73, 'g') + met([['Compras de sus distribuidores contra 2025', '−2.1%', 27, 35], ['Cuentas catalogadas o comprando', '4 de 7', 20, 35], ['Catas, capacitaciones y eventos por semana', '1.3', 12, 15], ['Cuentas con contacto en 30 días', '15 de 18', 14, 15]]) + cap('Cómo se mide') + (`<p style="font-size: 14px; color: ${MUTED}`
    + `;">No lleva venta directa. Cuenta lo que compran sus distribuidores, las cuentas que cataloga y el trabajo de marca que registra.</p>`) + cap('Cuentas catalogadas') + lst([['Pulquería Lirio', 'Catalogada el 3 nov · resurte Ópalo', 'Comprando', 'g'], ['Taquería Bruma', 'Carta sugerida enviada', 'En proceso', 'n'], ['Café Mareas', 'Sin respuesta en 5 días', 'En proceso', 'n']]));
  const body = filt([people('Equipo', true)]) + hint(e0 ? 'Dirección ve las tres. Cada vendedor ve solo la suya.' : 'Solo Dirección y los administradores ven esta pantalla.') + cards3([jl, ca, da]);
  return pg(e0 ? 'Efectividad, etapa 0' : 'Efectividad, final', 'Ventas', b, body);
}

export function confirmar(e0 = false) {
  const b = band('Pedidos por confirmar', VT, 'Por confirmar · 2', [d_stat('Por decir qué son', '2', '$28,600 fuera de la venta.', undefined, undefined, undefined, undefined, 'a'), d_stat('Esperan verificación', '1', '$9,400. Dirección da la verificación final.'), d_stat('Verificados en diciembre', '3', '$41,200 sí fueron venta; $6,100 eran muestras.')], btn('Imprimir o guardar en PDF', null, 'band'));
  const why = `<p style="font-size: 14.5px; color: ${MUTED}`
    + `; margin-bottom: 14px; max-width: 880px;">Zoho guarda como pedido cosas que no son venta: muestras, traspasos y ventas sin cliente. Spark aparta los que van a "Público en general" y los que llevan más de 14 días sin factura. Quien hizo el pedido dice qué es; mientras tanto no cuenta en ninguna cifra.</p>`;
  const f = filt([people('Equipo', true), status_tabs([['Por decir qué son', 2, 'a'], ['Esperan verificación', 1, 'n'], ['Verificados', 3, 'g'], ['Todos', 6, 'n']], 'Todos')]);
  const al = ['left', 'left', 'left', 'right', 'left'];
  const rows = [`<tr><td colspan="5" style="padding: 14px 0 6px; font-weight: 700; border-bottom: 1px solid ${RULE}`
    + `;">Por decir qué son <span class="num" style="color: ${MUTED}; font-weight: 500;">2</span></td></tr>`, tr([nm('Público en general', 'SO-1187 · 9 dic'), nw('José Luis'), mut('A nombre de "Público en general"'), num('$17,200'), chip('Falta decir', 'a')], al, true), tr([nm('Público en general', 'SO-1193 · 12 dic'), nw('José Luis'), mut('A nombre de "Público en general"'), num('$11,400'), chip('Falta decir', 'a')], al), `<tr><td colspan="5" style="padding: 18px 0 6px; font-weight: 700; border-bottom: 1px solid ${RULE}`
    + `;">Esperan verificación <span class="num" style="color: ${MUTED}; font-weight: 500;">1</span></td></tr>`, tr([nm('Hotel Faro Azul', 'SO-1176 · 2 dic'), 'Carlos', mut('Sin factura a más de 14 días. Carlos dice: muestras para su cata.'), num('$9,400'), sbtn('Verificar', true)], al), `<tr><td colspan="5" style="padding: 18px 0 6px; font-weight: 700; border-bottom: 1px solid ${RULE};">Verificados <span class="num" style="color: `
    + `${MUTED}; font-weight: 500;">3</span></td></tr>`, tr([nm('Grupo Pinar Polanco', 'SO-1158 · 21 nov'), 'Carlos', mut('Sí fue venta. Verificó Eric el 4 dic.'), num('$24,100'), chip('Venta', 'g')], al)];
  const left = why + f + table(['Pedido', 'Vendedor', 'Por qué está aquí', 'Monto', 'Estado'], rows, al);
  const right = card(`${head_card('SO-1187 · 9 dic · José Luis', 'Público en general', '24 Chenin Blanc, 12 Rosado y 12 Tinto Joven')}`
    + `\n<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; border-top: 1px solid ${RULE}; border-bottom: 1px solid `
    + `${RULE}; padding: 12px 0;">\n<div><p style="font-size: 12.5px; color: ${MUTED}`
    + `; font-weight: 600;">Antes de impuestos</p><p class="num" style="font-size: 19px; font-weight: 700;">$17,200</p></div>\n<div><p style="font-size: 12.5px; color: `
    + `${MUTED}`
    + `; font-weight: 600;">Factura</p><p style="font-size: 19px; font-weight: 700;">Sin factura</p></div></div>\n<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">¿Qué es?</p><div style="display: flex; flex-wrap: wrap; gap: 8px;">`
    + `${e0 ? sbtn('Sí es venta', true) + sbtn('Muestra o cortesía') + sbtn('Traspaso de inventario') + sbtn('No es venta') : sbtn('Venta a un cliente', true) + sbtn('Muestras') + sbtn('Traspaso de inventario') + sbtn('Venta de mostrador')}`
    + `</div></div>\n<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">A qué cuenta va</p>\n<label style="display: flex; align-items: center; gap: 8px; min-height: 44px; border: 1px solid `
    + `${FIELD}; border-radius: 10px; padding: 0 12px; color: ${MUTED};">${ic('search', 18)}`
    + `<span>Buscar la cuenta</span></label></div>\n<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Nota</p>\n<div style="min-height: 64px; border: 1px solid `
    + `${FIELD}; border-radius: 10px; padding: 10px 12px; color: ${MUTED};">`
    + `${e0 ? 'A quién se le vendió, o para qué salió el vino' : 'Qué fue y a quién se le entregó'}`
    + `</div></div>\n<div style="display: flex; gap: 8px; flex-wrap: wrap;">${btn('Guardar y mandar a verificar', 'check')}`
    + `</div>\n<div style="border-top: 1px solid ${RULE}`
    + `; padding-top: 12px; display: flex; justify-content: space-between; gap: 10px; align-items: center;"><p style="font-size: 14px; color: ${MUTED}`
    + `;">Eric le preguntó ayer en el Buzón. José Luis no ha contestado.</p>${sbtn('Recordarle')}</div>`);
  return pg(e0 ? 'Pedidos por confirmar, etapa 0' : 'Pedidos por confirmar, final', 'Ventas', b, split(left, right));
}

export function lunes(e0 = false) {
  let CC, CD, CJ;
  const b = band('Revisión del lunes', PT, 'Revisión del lunes', [d_stat('Venta de noviembre y diciembre', '$550,900', '83% de $665,000 al 31 dic. El ritmo pide 78%.', 83, 78), d_stat('Registro al corriente', '2 de 3', 'Meta: 3 de 3 al 31 dic. Falta Daniel.', undefined, undefined, undefined, undefined, 'a'), d_stat('Vencido de más de 90 días', '$186,000', 'Meta: menos de $100,000. Hace un mes: $243,300.', undefined, undefined, undefined, undefined, 'r'), d_stat('Distribuidores nuevos con pedido', '1 de 3', 'Meta al 31 ene. Lo actualizas tú.', 33), d_stat('San Miguel, lugares de primer nivel', '6 de 9', 'Meta al 28 feb. Lo actualizas tú.', 67)], arrows('Semana del 7 al 13 dic'));
  const steps = [['Los números', 0, ''], ['Para decidir', 3, 'r'], ['Persona por persona', 8, 'n'], ['Acuerdos y cierre', 3, 'n']].map(([t, n, k], i) => `<a href="#" style="display: inline-flex; align-items: center; gap: 8px; min-height: 40px; color: ${INK}`
    + `; text-decoration: none;"><span class="num" style="width: 24px; height: 24px; border-radius: 50%; border: 1.5px solid ${INK}`
    + `; font-size: 13px; font-weight: 700; display: grid; place-items: center;">${i + 1}</span><span style="font-weight: 650; white-space: nowrap;">${t}`
    + `</span>${n ? chip(String(n), k) : ''}</a>` + ((i < 3) ? `<span style="width: 22px; height: 1px; background: ${FIELD}; margin: 0 12px;"></span>` : '')).join('');
  const agenda = `<div style="display: flex; flex-wrap: wrap; gap: 6px 16px; align-items: center; justify-content: space-between; margin-bottom: 16px;"><div style="display: flex; flex-wrap: wrap; align-items: center;">`
    + `${steps}</div><span style="font-size: 13.5px; color: ${MUTED};">Media hora. Spark la preparó el martes a las 7:30.</span></div>`;
  function dec(t, s, tag, bts) {
    return `<div style="display: flex; gap: 14px; align-items: center; padding: 12px 0; border-bottom: 1px solid ${REDL}`
    + `; flex-wrap: wrap;"><div style="flex: 1 1 320px; min-width: 0;"><p style="font-weight: 700; display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">`
    + `${t} ${tag}</p><p style="font-size: 14px; color: ${MUTED};">${s}</p></div><div style="display: flex; gap: 6px; flex-wrap: wrap;">${bts}</div></div>`;
  }
  const decide = `<section style="border: 1px solid ${REDL}; background: ${REDT}`
    + `; border-radius: 14px; padding: 14px 18px 4px;"><h2 style="font-size: 17px; font-weight: 700; display: flex; gap: 8px; align-items: center;">Para decidir `
    + `${chip('3', 'r')}</h2>` + dec('Daniel: la semana no quedó al día', '22 contactos de 30 y 3 cuentas vencidas al cierre del lunes. La regla le descuenta 5% de diciembre.', chip('CRM', 'r'), sbtn('Confirmar el 5%', true) + sbtn('Ver su CRM')) + dec('Lista de precios 2027', 'Compromiso de Dirección en el plan. Era para el 15 de diciembre.', chip('Vencido 1 día', 'r'), sbtn('Hecho', true) + sbtn('Mover fecha')) + dec('Reglas de custodia firmadas por cada vendedor', 'Compromiso de Dirección, con contador y abogado. Era para el 30 de noviembre.', chip('Vencido 15 días', 'r'), sbtn('Hecho', true) + sbtn('Mover fecha')) + '</section>';
  function mcell(k, v, s = '') {
    const sub = s ? `<p style="font-size: 12.5px; color: ${MUTED}; margin-top: 2px; line-height: 1.25; font-variation-settings: 'wdth' 88;">${s}</p>` : '';
    return `<div style="min-width: 0;"><p style="font-size: 12.5px; color: ${MUTED}; font-weight: 600; white-space: nowrap; font-variation-settings: 'wdth' 88;">`
    + `${k}</p><p style="font-size: 15px; font-weight: 700; margin-top: 2px; white-space: nowrap;">${v}</p>${sub}</div>`;
  }
  function phd(n, zone, cells, pts, open_ = false) {
    const cols = e0 ? '0.85fr 1.05fr 0.6fr 1.05fr 0.95fr 0.95fr 0.85fr' : '0.9fr 1fr 0.7fr 1.15fr 1fr 1fr';
    return `<div style="display: flex; flex-wrap: wrap; gap: 12px 18px; align-items: ${e0 ? 'flex-start' : 'center'}; padding: 14px 18px; `
    + `${open_ ? 'border-bottom: 1px solid ' + RULE + ';' : ''}"><div style="flex: 0 0 ${e0 ? '118px' : '128px'}`
    + `;"><p style="font-weight: 700; font-size: 16.5px;">${n}</p><p style="font-size: 13px; color: ${MUTED};">${zone}`
    + `</p></div><div style="flex: 1 1 540px; display: grid; grid-template-columns: ${cols}; gap: 10px;">${cells.map((c) => mcell(...c)).join('')}`
    + `</div><button type="button" aria-expanded="${open_ ? 'true' : 'false'}" style="min-height: 40px; padding: 0 10px; border: 1px solid ${FIELD}`
    + `; border-radius: 8px; background: transparent; color: ${INK}`
    + `; font-weight: 650; font-size: 14px; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;">${pts}${ic(!open_ ? 'down' : 'x', 16)}`
    + `</button></div>`;
  }
  function point(i, t, s, state) {
    const act = (state === 'done') ? chip('Ya es tarea de José Luis · vie 18', 'g') : sbtn('Hacer tarea', true) + sbtn('Visto');
    return `<li style="display: flex; gap: 12px; align-items: center; padding: 11px 0; border-bottom: 1px solid ${RULE}`
    + `; flex-wrap: wrap;"><span class="num" style="width: 24px; height: 24px; border-radius: 50%; border: 1.5px solid ${INK}`
    + `; font-size: 13px; font-weight: 700; display: grid; place-items: center; flex: none;">${i}`
    + `</span><div style="flex: 1 1 300px; min-width: 0;"><p style="font-weight: 700;">${t}</p><p style="font-size: 14px; color: ${MUTED};">${s}`
    + `</p></div><div style="display: flex; gap: 6px; flex-wrap: wrap;">${act}</div></li>`;
  }
  const [ok, no] = [chip('Al día', 'g'), chip('No al día', 'r')];
  const jl_open = `<div style="padding: 6px 18px 14px;"><p style="font-size: 14px; color: ${MUTED}; padding: 8px 0 2px;"><b style="color: ${INK}`
    + `;">Calidad 78:</b> notas claras; faltan siguientes pasos con fecha. <a href="#">Corregir</a></p><ol style="list-style: none; padding: 0;">` + point(1, 'Nube Baja pide propuesta de carta', 'Entregarla antes del viernes; Diane revisa los vinos.', 'done') + point(2, '3 cuentas pidieron en noviembre y no en diciembre', 'Café Arriero, Vinoteca Salto y Mercado 33: llamada esta semana.', '') + point(3, 'Hotel Piedra Viva lleva 9 días vencido', 'Quedó de llevar muestras del Tempranillo Gran Reserva.', '') + `</ol><div style="display: flex; gap: 4px 18px; flex-wrap: wrap;">${lnk('Ver sus tareas: 1 vencida, 5 esta semana')}${lnk('Ver su semana')}</div></div>`;
  const pan = 'border: 1px solid ' + RULE + '; border-radius: 14px; background: ' + CARD + '; margin-top: 12px;';
  CJ = [['Contactos', '31 de 30'], ['CRM semanal', ok], ['Calidad', '78'], ['Dic contra ritmo', '+$20,900'], ['Capacitaciones', '1 de 2'], ['Tareas vencidas', '1']];
  CC = [['Contactos', '34 de 30'], ['CRM semanal', ok], ['Calidad', '84'], ['Dic contra ritmo', '+$18,800'], ['Capacitaciones', '2 de 2'], ['Tareas vencidas', '4']];
  CD = [['Contactos', '22 de 30'], ['CRM semanal', no], ['Calidad', '61'], ['Ópalo contra 2025', '−2%'], ['Capacitaciones', '0 de 2'], ['Tareas vencidas', '0']];
  if (e0) {
    CJ = [['Contactos', '31 de 30'], ['CRM semanal', ok, '2 de 2 en dic'], ['Calidad', '78'], ['Dic contra ritmo', '+$20,900'], ['Capacitaciones', '1 de 2'], ['Tareas', '1 vencida', '4 de 5 a tiempo'], ['Preguntas', '1', 'sin responder']];
    CC = [['Contactos', '34 de 30'], ['CRM semanal', ok, '2 de 2 en dic'], ['Calidad', '84'], ['Dic contra ritmo', '+$18,800'], ['Capacitaciones', '2 de 2'], ['Tareas', '4 vencidas', '5 de 6 a tiempo'], ['Preguntas', '0', 'al corriente']];
    CD = [['Contactos', '22 de 30'], ['CRM semanal', no, '1 de 2 en dic'], ['Calidad', '61'], ['Ópalo contra 2025', '−2%'], ['Capacitaciones', '0 de 2'], ['Tareas', '0 vencidas', 'sin tareas en dic'], ['Preguntas', '0', 'al corriente']];
  }
  const personas = `<section style="margin-top: 26px;">${sec_h('Persona por persona', mut('Semana del 7 al 13 de diciembre'))}<div style="${pan}">` + phd('José Luis', 'San Miguel, Bajío', CJ, '3 puntos', true) + jl_open + `</div><div style="${pan}">` + phd('Carlos', 'CDMX, Monterrey', CC, '2 puntos') + `</div><div style="${pan}">` + phd('Daniel', 'Embajador, CDMX', CD, '3 puntos') + '</div></section>';
  function ag(t, who, due, alta = false) {
    return `<li style="display: flex; gap: 10px; align-items: flex-start; padding: 10px 0; border-bottom: 1px solid ${RULE}`
    + `;"><span style="width: 22px; height: 22px; border-radius: 50%; border: 2px solid ${alta ? ACC : '#8d877b'}`
    + `; flex: none; margin-top: 1px;"></span><div style="flex: 1; min-width: 0;"><p style="font-weight: 650;">${t}`
    + `</p><div style="display: flex; gap: 6px; flex-wrap: wrap; margin-top: 5px;">${chip(who, 'n')}${chip(due, 'n')}${alta ? chip('Alta', 'acc') : ''}`
    + `</div></div></li>`;
  }
  const acuerdos = card(h2('Acuerdos de esta junta', '<span class="num" style="font-size: 14px; color: #655f56;">3</span>') + '<ul style="list-style: none; padding: 0; margin-top: -10px;">' + ag('Propuesta de carta para Nube Baja', 'José Luis', 'Vie 18', true) + ag('Confirmar con Norvin la cata del 21 de enero', 'Carlos', 'Vie 18') + ag('Lista de precios 2027 en Materiales', 'Eric', 'Jue 17', true) + '</ul>' + (`<label style="display: flex; align-items: center; gap: 8px; min-height: 44px; border: 1px solid ${FIELD}`
    + `; border-radius: 10px; padding: 0 6px 0 12px; color: ${MUTED};"><span style="flex: 1;">Qué, quién y para cuándo</span>${sbtn('Agregar')}</label>`) + `<div style="display: flex;">${btn('Cerrar la junta y mandar el resumen', 'check', 'pri', true)}</div>` + `<p style="font-size: 13px; color: ${MUTED};">Cada acuerdo queda como tarea de su dueño. El resumen les llega por correo.</p>`);
  function ci(t, w, d, k) {
    return `<li style="display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid ${RULE}`
    + `;"><div><p style="font-weight: 650;">${t}</p><p style="font-size: 13.5px; color: ${MUTED};">${w}</p></div>${chip(d, k)}</li>`;
  }
  const vencen = `<section style="margin-top: 22px;">`
    + `${sec_h('Vencen esta semana en el plan', '<span class=&quot;num&quot; style=&quot;font-size: 14px; color: #655f56;&quot;>5</span>')}`
    + `<ul style="list-style: none; padding: 0;">` + ci('Presupuesto 2027 por persona y plaza', 'Dirección', 'Hoy', 'a') + ci('Lista de restaurantes de lujo', 'José Luis', 'Vie 18', 'n') + ci('3 catas virtuales con vino enviado', 'Carlos', 'Vie 18', 'n') + ci('Propuesta de cierres de inicio de año', 'Carlos', 'Sáb 19', 'n') + ci('Separar en Zoho las muestras de CDMX', 'Dirección', 'Dom 20', 'n') + `</ul>${lnk('Abrir el plan de 90 días')}</section>`;
  return pg(e0 ? 'Revisión del lunes, etapa 0' : 'Revisión del lunes, final', 'Plan', b, agenda + split(decide + personas, acuerdos + vencen));
}

export function plan() {
  return _fix(r3.plan(), []);
}

export function eventos() {
  return _fix(r3.eventos(), []);
}

export function estrategia() {
  const b = band('Promociones y estrategia', PT, 'Promociones y estrategia', [d_stat('Promociones e iniciativas', '1 y 4', 'Bonificación 8% hasta el 31 dic. Iniciativas: copeo, catas virtuales, Monterrey y Querétaro.'), d_stat('Presupuesto de ventas 2026', '$3,000,900', '94% de $3,200,000. El ritmo pide 95%.', 94, 95), d_stat('Metas 2027 cargadas', '2 de 2', 'José Luis y Carlos. Suman $3,590,000: +20%.', 100)]);
  const P = [['Bonificación 8%', 'El cliente que sube 20% su compra del trimestre recibe 8% en vino.', '1 oct al 31 dic · la autorizó Eric el 28 sep', '4 cuentas ya la ganaron y 6 están cerca', 'Vigente', 'g'], ['Cierres de inicio de año', 'Precio especial en vinos de fin de existencia: Grenache 2021 y Malbec 2020.', '5 ene al 15 feb · por autorizar', 'Carlos propone la lista el 19 dic', 'En preparación', 'a']];
  const promos = P.map(([t, d, f, s, e, k]) => `<div style="display: flex; gap: 16px; padding: 14px 0; border-bottom: 1px solid ${RULE}`
    + `; align-items: flex-start;"><div style="flex: 1;"><p style="font-weight: 700;">${t}</p><p style="color: ${MUTED}; font-size: 14.5px;">${d}`
    + `</p><p style="font-size: 13.5px; margin-top: 4px;">${f} · ${s} · <a href="#">Ver los términos</a></p></div>${chip(e, k)}</div>`).join('');
  const al = ['left', 'right', 'right', 'left'];
  const M = [['José Luis', 'San Miguel, Bajío, Querétaro', '$1,550,000', '$1,284,600', '+21%', 'g'], ['Carlos', 'CDMX, Monterrey, Caribe, Los Cabos', '$2,040,000', '$1,716,300', '+19%', 'g'], ['Tito · casa', 'Eric y Diane', 'Sin meta', '$412,000', 'Aparte', 'n']];
  const rows = M.map(([n, z, m, v, c, k]) => tr([nm(n, z), num(m, false), num(v, false), chip(c, k)], al));
  const metas = [['3 distribuidores nuevos con pedido', '1 de 3 · 31 ene', 'a'], ['9 lugares de primer nivel en San Miguel', '6 de 9 · 28 feb', 'n'], ['Un distribuidor en Querétaro', 'En proceso · 31 mar', 'n']].map(([t, d, k]) => `<li style="display: flex; justify-content: space-between; gap: 10px; padding: 10px 0; border-bottom: 1px solid ${RULE};"><span>${t}</span>`
    + `${chip(d, k)}</li>`).join('');
  const I = [['Copeo: que nos sirvan por copa', 'Meta: 20 cuentas al 31 de marzo. Hoy 14 nos sirven, 5 están propuestas y 2 lo mencionaron en una nota y falta confirmar.', '14 de 20', 70, 'José Luis 6 · Carlos 5 · Daniel 3'], ['Catas virtuales', 'Carlos: 3 catas con el vino enviado antes del 31 de diciembre.', '1 de 3', 33, 'Carlos'], ['Monterrey con Norvin', 'Cata para 8 grupos de restaurantes de San Pedro, el 21 de enero.', 'En marcha', 50, 'Carlos'], ['Querétaro: distribuidor y 10 restaurantes', 'Comida en la bodega en enero y un distribuidor en la plaza al 31 de marzo.', 'En marcha', 25, 'José Luis']];
  const inic = I.map(([t, d, pr, pc_, q]) => `<div style="display: flex; gap: 16px; padding: 13px 0; border-bottom: 1px solid ${RULE}`
    + `; align-items: flex-start;"><div style="flex: 1; min-width: 0;"><p style="font-weight: 700;">${t}</p><p style="color: ${MUTED}; font-size: 14.5px;">`
    + `${d}</p><p style="font-size: 13.5px; margin-top: 4px;">${q}`
    + ` · <a href="#">Ver cuentas y tareas</a></p></div><div style="flex: 0 0 150px;"><p class="num" style="font-weight: 700; text-align: right;">${pr}`
    + `</p><div style="margin-top: 6px;">${sbar(pc_, null, ACC, RULE, 6)}</div></div></div>`).join('');
  const left = `<section>${sec_h('Promociones', sbtn('Agregar promoción'))}${promos}</section><section style="margin-top: 28px;">`
    + `${sec_h('Iniciativas', sbtn('Agregar iniciativa'))}${inic}</section><section style="margin-top: 28px;">${sec_h('Metas', sbtn('Agregar meta'))}`
    + `<ul style="list-style: none; padding: 0;">${metas}</ul></section><section style="margin-top: 28px;">`
    + `${sec_h('Presupuesto 2027 por persona', lnk('Ver 2026 mes por mes en Ventas'))}` + table(['Persona', 'Meta 2027', 'Vendido 2026', 'Crecimiento'], rows, al) + '</section>';
  const docs = [['Diagnóstico del equipo de ventas', 'Estructura y ruta · nov 2026'], ['Reglas de comisión y del CRM', 'Vigente desde el 7 dic · visible para el equipo'], ['Plan comercial 2027', 'Borrador · solo Dirección']].map(([t, d]) => `<li style="padding: 10px 0; border-bottom: 1px solid ${RULE}; display: flex; gap: 10px; align-items: center;">${ic('doc', 20, MUTED)}`
    + `<div style="flex: 1;"><p style="font-weight: 650;">${t}</p><p style="font-size: 13px; color: ${MUTED};">${d}</p></div></li>`).join('');
  const right = card(`${h2('Documentos de estrategia', sbtn('Agregar documento'))}<ul style="list-style: none; padding: 0; margin: -8px 0 0;">${docs}`
    + `</ul><p style="font-size: 13px; color: ${MUTED};">Cada documento nace visible solo para Dirección; tú decides cuál ve el equipo.</p>`);
  return pg('Promociones y estrategia, final', 'Plan', b, split(left, right));
}

export function zmoney(v) {
  return !v ? '$0' : (v >= 1000000.0) ? `$${py.fixed(v / 1000000.0, 2)} M` : `$${py.round(v / 1000)} mil`;
}

export function rank_table(head, rows, al) {
  const t = table(head, rows, al);
  const i = t.indexOf('</thead>');
  return t.slice(0, i).replaceAll('white-space: nowrap;">', () => 'white-space: normal; line-height: 1.25; vertical-align: bottom;">') + t.slice(i);
}

export const PAL = ['left', 'left', 'left', 'left', 'right', 'left', 'left'];

export const PHEAD = ['Zona', 'Avance', 'Último contacto', 'Valor al año', 'Siguiente paso', 'Quién lo lleva'];
