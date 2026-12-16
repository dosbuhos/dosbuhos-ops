// Written by diseno/kit/convierte.py from diseno/kit/fd2.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import * as mx from './mx.js';
import * as r3 from './r3.js';
import { band, card, lnk, nm, split, table, tr } from './desk.js';
import { PRT, PT, VT, _fix, acts, filt, hint, kvd, mut, num, nw, people, pg, sbtn, sec_h } from './fd.js';
import { AMBL, BR, FIELD, REDL, d_stat, sbar } from './fl.js';
import { ACC, AMB, AMBT, BAND, BANDMUTED, BANDTXT, CARD, GROUND, INK, MUTED, REDT, RULE, arrows, bar, btn, chip, h2, ic, serif_h1, status_tabs, tabs } from './lib.js';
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

export const ZN = { centro: ['CDMX y Centro', 'a', 1059900, 3500000, '26.1%', '26', '9 de 19', '4 dic', 'Ópalo Distribución · Selecta Puebla (sin compra en 2026)'], noroeste: ['Noroeste', 'r', 0, 795100, '14.5%', '0', '6 de 9', '20 oct', 'Vinos del Pacífico y Autoservicio Sierra, sin compra'], occidente: ['Occidente', 'r', 0, 721200, '13.1%', '0', '7 de 11', '4 dic', 'Selecta Occidente y Costa Vinos, en proceso'], bajio: ['Bajío', 'g', 1284600, 1980000, '9.7%', '22', '11 de 14', '12 dic', 'Venta directa · Bodega Querétaro Gourmet, en proceso'], caribe: ['Caribe y Península', 'a', 286000, 980000, '7.2%', '4', '3 de 6', '28 nov', 'Distribuidora Peninsular, primer pedido en noviembre · Abastos del Caribe, en proceso'], noreste: ['Noreste', 'a', 58400, 673200, '12.3%', '1', '6 de 10', '15 dic', 'Norvin (compra poco)'], golfo: ['Golfo', 'r', 0, 380900, '6.9%', '0', '2 de 8', '27 ago', 'Cava del Golfo, en proceso'], pacsur: ['Pacífico Sur', 'r', 0, 346500, '6.3%', '0', '0 de 4', 'Nunca', 'Sin distribuidor'], cabos: ['Los Cabos y Baja Sur', 'g', 312000, 420000, '3.9%', '5', '2 de 2', '2 dic', 'Cava Los Cabos'] };

export const ZLBL = { g: 'Zona fuerte', a: 'Presencia débil', r: 'Sin presencia' };

export const ZT = ['Zonas', 'Prospectos · 83', 'Estados Unidos'];

export function zmoney(v) {
  return !v ? '$0' : (v >= 1000000.0) ? `$${py.fixed(v / 1000000.0, 2)} M` : `$${py.round(v / 1000)} mil`;
}

export function mini_mx(w, sel = null, dark = true) {
  let base, col, edge, hi, out;
  const k = w / ((-86.5 - mx.LON0) * mx.KX);
  const h = py.round((mx.LAT1 - 14.3) * k);
  if (dark) {
    col = { g: '#9fd0a8', a: '#e8c37a', r: '#55544f' };
    edge = BAND;
    hi = BANDTXT;
    base = '#55544f';
  } else {
    col = { g: '#a9cfa5', a: '#ecd69a', r: '#e6e0d2' };
    edge = CARD;
    hi = INK;
    base = '#e6e0d2';
  }
  const fills = Object.fromEntries(Object.entries(ZN).map(([z, v]) => [z, col[v[1]]]));
  out = mx.paths(k, fills, edge, 0.6, undefined, base);
  if (dark) {
    out += mx.paths(k, Object.fromEntries(Object.keys(ZN).map((z) => [z, 'none'])), '#aaa59a', 0.5, new Set(Object.entries(ZN).filter(([z, v]) => v[1] === 'r').map(([z, v]) => z)), 'none');
  }
  if (sel) {
    if (!dark) {
      out = mx.paths(k, { [sel]: col[ZN[sel][1]] }, edge, 0.6, undefined, base);
    }
    out += mx.paths(k, { [sel]: 'none' }, hi, 1.6, new Set([sel]), 'none');
  }
  return `<svg viewBox="-4 -4 ${w + 8} ${h + 8}" width="${w}" height="${h}`
    + `" style="display: block; max-width: 100%; height: auto;" role="img" aria-label="México por zona: dónde hay presencia">${out}</svg>`;
}

export function zband(active, stats, sel = null, mapa = null) {
  const toggle = '<div role="group" aria-label="Vista" style="display: inline-flex; padding: 3px; border-radius: 10px; border: 1px solid #6b6862;">' + ZT.map((t) => `<button type="button" ${(t === active) ? 'aria-pressed="true" ' : ''}`
    + `style="min-height: 38px; padding: 0 14px; border: 0; border-radius: 7px; background: ${(t === active) ? BANDTXT : 'transparent'}; color: `
    + `${(t === active) ? INK : BANDTXT}; font-weight: 650;">${t}</button>`).join('') + '</div>';
  const key = [['Fuerte', '#9fd0a8', '#9fd0a8'], ['Débil', '#e8c37a', '#e8c37a'], ['Sin presencia', 'transparent', '#aaa59a']].map(([t, c, bd]) => `<span style="display: inline-flex; align-items: center; gap: 5px;"><span style="width: 10px; height: 10px; border-radius: 2px; background: ${c}`
    + `; border: 1px solid ${bd};"></span>${t}</span>`).join('');
  mapa = mapa || `<a href="#" aria-label="Ver el mapa" style="display: flex; flex-direction: column; align-items: flex-end; gap: 6px; text-decoration: none; color: `
    + `${BANDMUTED};">${mini_mx(232, sel)}<span style="display: flex; gap: 12px; font-size: 12.5px;">${key}</span></a>`;
  const st = stats.map((x) => `<div style="flex: 1 1 190px; min-width: 0;">${x}</div>`).join('');
  return `<section style="background: ${BAND}; color: ${BANDTXT}`
    + `;"><div style="max-width: 1366px; margin: 0 auto; padding: 18px 32px 22px; display: flex; flex-direction: column; gap: 16px;"><div style="display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 12px;"><div>`
    + `${serif_h1('Prospectos', 40)}</div>${toggle}</div>${tabs(PRT, 'Zonas y prospectos', true)}`
    + `<div style="display: flex; flex-wrap: wrap; gap: 20px 36px; border-top: 1px solid ${BR}; padding-top: 16px; align-items: flex-start;">${st}`
    + `<div style="flex: 0 0 auto;">${mapa}</div></div></div></section>`;
}

export function rank_table(head, rows, al) {
  const t = table(head, rows, al);
  const i = t.indexOf('</thead>');
  return t.slice(0, i).replaceAll('white-space: nowrap;">', () => 'white-space: normal; line-height: 1.25; vertical-align: bottom;">') + t.slice(i);
}

export function zonas() {
  const b = zband('Zonas', [d_stat('Vendido 2026 por el equipo', '$3,000,900', 'En 5 de 9 zonas. La casa vende aparte $412,000.'), d_stat('Brecha más grande', 'CDMX y Centro', '$2.44 millones contra su potencial.', undefined, undefined, undefined, undefined, 'a'), d_stat('Zonas sin presencia', '4', 'Noroeste, Occidente, Golfo y Pacífico Sur: 41% del mercado.', undefined, undefined, undefined, undefined, 'r'), d_stat('Prospectos trabajados', '46 <span style="font-size: 17px; color: #c9c4b7;">de 83</span>', 'Ya compran 9. Por contactar: 37.', 55)], 'noreste');
  const order = py.sorted(Object.entries(ZN), (kv) => kv[1][3] - kv[1][2], true);
  const top = order[0][1][3] - order[0][1][2];
  const al = ['left', 'left', 'right', 'right', 'left', 'right', 'right', 'left'];
  const rows = order.map(([z, v]) => tr([nm(v[0], v[8]), chip(ZLBL[v[1]], v[1]), num(v[4], false), `${num(`$${py.comma(v[2])}`)}<div class="num" style="font-size: 13px; color: ${MUTED}; white-space: nowrap;">de $${py.comma(v[3])}</div>`, `<div style="display: flex; align-items: center; gap: 8px;"><div style="width: 56px;">${bar(py.round((v[3] - v[2]) / top * 100), null, ACC, RULE, 8)}`
    + `</div>${num(zmoney(v[3] - v[2]), false)}</div>`, num(v[5], false), num(v[6], false), mut(nw(v[7]))], al, z === 'noreste'));
  const head = ['Zona y distribuidores', 'Estado', '% del<br>mercado', 'Vendido 2026<br>y potencial', 'Brecha', 'Clientes<br>activos', 'Prospectos<br>trabajados', 'Último<br>contacto'];
  const rank = hint('La zona con más venta por ganar primero. Una fila abre la zona con su territorio y sus prospectos.') + rank_table(head, rows, al) + (`<div style="border-bottom: 1px solid ${RULE}`
    + `; padding: 12px 0; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 16px; font-size: 14.5px;"><span><b>Fuera de México:</b> Lone Star Vinos, importador en Texas. Cuenta de la casa.</span><span class="num" style="font-weight: 650;">$148,000 en 2026</span></div>`) + (`<p style="font-size: 13px; color: ${MUTED}`
    + `; margin-top: 10px;">El peso de cada zona es una estimación: 65% economía (PIB estatal, INEGI) y 35% turismo (cuartos de hotel, DataTur). Vendido: lo facturado en Zoho a clientes de José Luis y Carlos.</p>`);
  const pr = [['Grupo Montaña', 'Grupo de 4 restaurantes · lead del 12 dic, sin dueño', 'Lead nuevo', 'r'], ['Restaurante Ébano', 'Carlos · último contacto ayer', 'En proceso', 'a'], ['Hotel Valle Oriente', 'Sin primer contacto', 'Por contactar', 'n']];
  const right = card(`${head_card('Zona · la lleva Carlos', 'Noreste', 'Nuevo León, Coahuila y Tamaulipas')}\n<div style="border: 1px solid ${RULE}`
    + `; border-radius: 12px; background: ${GROUND}; padding: 12px; display: flex; justify-content: center;">${mini_mx(300, 'noreste', false)}`
    + `</div>\n<div style="display: flex; gap: 6px; flex-wrap: wrap;">${chip('Presencia débil', 'a')}${chip('12.3% del mercado', 'n')}`
    + `</div>\n<div><div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;"><span class="num" style="font-size: 28px; font-weight: 700;">$58,400</span><span style="font-size: 14px; color: `
    + `${MUTED};">9% de $673,200 de potencial</span></div>\n<div style="margin-top: 8px;">${sbar(9, null, ACC, RULE, 8)}</div></div>\n<div>`
    + `${kvd('Brecha', '<b>$614,800</b> al año')}${kvd('Distribuidores', 'Norvin, Monterrey. Compra poco: 2 pedidos en 2026.')}`
    + `${kvd('En marcha', 'Cata con Norvin para 8 grupos de San Pedro, el 21 de enero.')}</div>\n<div>`
    + `${h2('Prospectos de la zona', mut('6 de 10 trabajados'))}<ul style="list-style: none; padding: 0; margin: 4px 0 0;">\n`
    + `${pr.map(([n, s2, s, kk]) => `<li style="display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 9px 0; border-bottom: 1px solid ${RULE}`
    + `;"><span style="min-width: 0;"><b style="font-weight: 650;">${n}</b><br><span style="font-size: 13px; color: ${MUTED};">${s2}</span></span>`
    + `${chip(s, kk)}</li>`).join('')}`
    + `\n</ul><div style="display: flex; gap: 4px 18px; flex-wrap: wrap;">${lnk('Ver los 10')}${lnk('Prospecto nuevo en esta zona')}</div></div>`);
  return pg('Zonas y prospectos, final', 'Prospectos', b, split(rank, right));
}

export const PAL = ['left', 'left', 'left', 'left', 'right', 'left', 'left'];

export const PHEAD = ['Zona', 'Avance', 'Último contacto', 'Valor al año', 'Siguiente paso', 'Quién lo lleva'];

export const VAL = { 'Restaurante Ébano': '$60,000', 'Bodega Querétaro Gourmet': '$180,000', 'Hotel Casa Alameda': '$90,000', 'Selecta Occidente': '$240,000', 'Abastos del Caribe': '$200,000', 'La Vinatería de Coyoacán': '$35,000', 'Cava del Golfo': '$150,000', 'Costa Vinos': '$160,000', 'Vinos del Pacífico': '$220,000', 'Autoservicio Sierra': '$300,000', 'Selecta Puebla': '$140,000' };

export function prow(name, sub, zona, estado, k, ult, cold, paso, quien, sel = false, val = '') {
  val = val || (VAL[name] ?? '');
  const u = cold ? chip(ult, (cold === 'r') ? 'r' : 'a') : mut(nw(ult));
  return tr([nm(name, sub), zona, chip(estado, k), u, num(val), paso, nw(quien)], PAL, sel);
}

export function pcard_prospecto(kicker, title, sub, estado, contacto, linea, paso, hist, extra = '', valor = ['', '']) {
  const states = ['Por contactar', 'En proceso', 'Catalogado', 'Rechazado'];
  const seg = states.map((s_) => sbtn(s_, s_ === estado)).join('');
  return card(`${head_card(kicker, title, sub)}\n${acts([['WhatsApp', 'wa'], ['Llamar', 'tel']], ['Registrar contacto', 'plus'])}`
    + `\n<div style="padding: 12px 14px; border-radius: 12px; background: ${AMBT}; border: 1px solid ${AMBL}`
    + `;"><div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><span style="font-size: 13px; font-weight: 700; color: `
    + `${AMB};">Siguiente paso</span>${paso[1]}</div>\n<p style="margin-top: 6px; font-weight: 600;">${paso[0]}</p></div>\n<div style="border: 1px solid `
    + `${RULE}`
    + `; border-radius: 12px; padding: 10px 14px; display: flex; justify-content: space-between; align-items: center; gap: 10px;">\n<div><p style="font-size: 12.5px; color: `
    + `${MUTED}; font-weight: 600;">Valor estimado</p><p class="num" style="font-size: 19px; font-weight: 700;">${valor[0]}`
    + ` <span style="font-size: 13.5px; font-weight: 400; color: ${MUTED};">al año</span></p>\n<p style="font-size: 13px; color: ${MUTED};">${valor[1]}`
    + `</p></div>${sbtn('Ajustar')}</div>\n<div>${kvd('Contacto', contacto, 86)}${kvd('Línea', linea, 86)}`
    + `</div>\n<div><p style="font-size: 14px; font-weight: 700; margin-bottom: 8px;">Estado</p><div style="display: flex; gap: 6px; flex-wrap: wrap;">${seg}`
    + `</div></div>\n<div><p style="font-size: 13px; color: ${MUTED}; font-weight: 650;">Qué pasó</p>${hist}</div>${extra}`);
}

export function prospectos() {
  function sel(label, value) {
    return `<button type="button" aria-haspopup="listbox" style="min-height: 44px; padding: 0 10px 0 12px; border-radius: 10px; border: 1px solid ${FIELD}`
    + `; background: transparent; color: ${INK}`
    + `; font-size: 14.5px; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;"><span style="color: ${MUTED};">${label}`
    + `</span><b style="font-weight: 650;">${value}</b>${ic('down', 16, MUTED)}</button>`;
  }
  const f = `<div style="display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: center; justify-content: space-between; margin-bottom: 12px;">` + status_tabs([['Por contactar', 37, 'n'], ['En proceso', 20, 'a'], ['Ya compran', 9, 'g'], ['Rechazados', 17, 'n']], 'En proceso') + `<div style="display: flex; gap: 8px;">${sel('Tipo', 'Todos')}${sel('Zona', 'Todas')}</div></div>`;
  const zf = '';
  const rows = [prow('Restaurante Ébano', 'Restaurante · San Pedro, Monterrey', 'Noreste', 'En proceso', 'a', 'Ayer', '', 'Mandar carta sugerida y precios.', 'Carlos', true), prow('Bodega Querétaro Gourmet', 'Distribuidor con tienda · Querétaro', 'Bajío', 'En proceso', 'a', 'Hace 4 días', '', 'Llevar muestras para su equipo.', 'José Luis'), prow('Hotel Casa Alameda', 'Hotel boutique · Querétaro', 'Bajío', 'En proceso', 'a', 'Hace 6 días', '', 'Cata con el gerente de alimentos.', 'José Luis'), prow('Selecta Occidente', 'Cadena de vinaterías · Guadalajara', 'Occidente', 'En proceso', 'a', 'Hace 12 días', '', 'Cita en Guadalajara en enero.', 'José Luis'), prow('Abastos del Caribe', 'Distribuidor de hoteles · Cancún', 'Caribe y Península', 'En proceso', 'a', 'Hace 21 días', '', 'Volver a llamar.', 'Carlos'), prow('La Vinatería de Coyoacán', 'Tienda · CDMX', 'CDMX y Centro', 'En proceso', 'a', '44 días', 'a', 'Dejar muestras de Rosado.', 'Daniel'), prow('Cava del Golfo', 'Distribuidor · Veracruz', 'Golfo', 'En proceso', 'a', '111 días', 'r', 'Mandar la lista de precios.', 'Carlos'), prow('Costa Vinos', 'Distribuidor · Puerto Vallarta', 'Occidente', 'En proceso', 'a', '144 días', 'r', 'Reintentar por WhatsApp.', 'Carlos')];
  const left = f + zf + hint('El contacto más reciente primero. El valor lo estima Spark por tipo de cuenta y quien lo lleva puede ajustarlo.') + table([...['Prospecto'], ...PHEAD], rows, PAL) + lnk('Ver los 20');
  const hist = `<p style="font-size: 14.5px; margin-top: 4px;"><b>Ayer, visita (Carlos):</b> probaron Chenin Blanc y Tempranillo. Quieren el blanco por copa.</p><p style="font-size: 14.5px; margin-top: 6px;"><b>3 dic, llamada (Carlos):</b> primer contacto, por recomendación de Norvin.</p>`;
  const extra = `<div style="display: flex; gap: 4px 16px; flex-wrap: wrap;">${lnk('Pasarlo a cuenta')}${lnk('Hacerle tarea a Carlos')}${lnk('Ver la zona')}</div>`;
  const right = pcard_prospecto('Carlos · Noreste · restaurante', 'Restaurante Ébano', 'San Pedro Garza García, Monterrey', 'En proceso', 'Sergio Leal, sommelier<br>81 5555 0109<br>sergio@ebano.example', 'Clásicos por copa; Tempranillo Gran Reserva en carta', ['Mandar carta sugerida y lista de precios.', chip('Para el vie 18', 'n')], hist, extra, ['$60,000', 'Lo estimó Spark: restaurante en plaza nueva.']);
  const b = zband('Prospectos · 83', [d_stat('En proceso', '$2,140,000', 'Valor al año de los 20 prospectos en proceso, si todos compraran.'), d_stat('Lo probable', '$749,000', 'De los que ya se decidieron, 35% compró: 9 de 26.', undefined, undefined, undefined, undefined, 'g'), d_stat('Ya compran', '9', '$316,200 vendidos en 2026 a prospectos de este año.'), d_stat('Prospectos trabajados', '46 <span style="font-size: 17px; color: #c9c4b7;">de 83</span>', 'Por contactar: 37.', 55)]);
  return pg('Zonas y prospectos, la lista de prospectos, final', 'Prospectos', b, split(left, right));
}

export function distribuidores() {
  const b = band('Prospectos', PRT, 'Distribuidores', [d_stat('En proceso', '16', '13 fríos: sin contacto en más de 30 días. Los 16 valen $1,910,000 al año.', undefined, undefined, undefined, undefined, 'a'), d_stat('Catalogados', '1 <span style="font-size: 17px; color: #c9c4b7;">de 3</span>', 'Distribuidora Peninsular. Meta: 3 con pedido al 31 de enero.', 33), d_stat('Por contactar', '9', 'Identificados, sin primer contacto.'), d_stat('Rechazados', '17', '3 por decisión nuestra.')], btn('Nuevo distribuidor', 'plus'));
  const solo = `<button type="button" aria-pressed="false" style="min-height: 44px; padding: 0 12px; border-radius: 10px; border: 1px solid ${AMBL}; background: `
    + `${AMBT}; color: ${AMB}`
    + `; font-weight: 650; font-size: 14.5px; display: inline-flex; align-items: center; gap: 7px;">Solo fríos <span class="num" style="font-weight: 700;">13</span></button>`;
  const f = filt([status_tabs([['Por contactar', 9, 'n'], ['En proceso', 16, 'a'], ['Catalogados', 1, 'g'], ['Rechazados', 17, 'n']], 'En proceso'), solo]);
  const rows = [prow('Vinos del Pacífico', 'Distribuidor · Mazatlán', 'Noroeste', 'En proceso', 'a', '272 días', 'r', 'Buscar cita presencial.', 'Carlos', true), prow('Autoservicio Sierra', 'Cadena de autoservicio · Chihuahua', 'Noroeste', 'En proceso', 'a', '244 días', 'r', 'Investigar más sobre el cliente.', 'Carlos'), prow('Selecta Puebla', 'Distribuidor con tienda · Puebla', 'CDMX y Centro', 'En proceso', 'a', '232 días', 'r', 'Buscar cita presencial.', 'Carlos'), prow('Costa Vinos', 'Distribuidor · Puerto Vallarta', 'Occidente', 'En proceso', 'a', '144 días', 'r', 'Reintentar por WhatsApp.', 'Carlos'), prow('Cava del Golfo', 'Distribuidor · Veracruz', 'Golfo', 'En proceso', 'a', '111 días', 'r', 'Mandar la lista de precios.', 'Carlos'), prow('Abastos del Caribe', 'Distribuidor de hoteles · Cancún', 'Caribe y Península', 'En proceso', 'a', 'Hace 21 días', '', 'Volver a llamar.', 'Carlos'), prow('Selecta Occidente', 'Cadena de vinaterías · Guadalajara', 'Occidente', 'En proceso', 'a', 'Hace 12 días', '', 'Cita en Guadalajara en enero.', 'José Luis'), prow('Bodega Querétaro Gourmet', 'Distribuidor con tienda · Querétaro', 'Bajío', 'En proceso', 'a', 'Hace 4 días', '', 'Llevar muestras para su equipo.', 'José Luis')];
  const left = f + hint('El que lleva más tiempo sin contacto primero. <a href="#">De dónde sale esta lista</a>') + table([...['Distribuidor'], ...PHEAD], rows, PAL) + lnk('Ver los 16');
  const hist = `<p style="font-size: 14.5px; margin-top: 4px;"><b>19 mar, correo (Carlos):</b> en depuración de catálogo; esperan el visto bueno de compras para catalogar.</p><p style="font-size: 14.5px; margin-top: 6px;"><b>2 mar, visita (Carlos):</b> presentó la propuesta y dejó muestras de los Clásicos.</p>`;
  const extra = `<div style="display: flex; gap: 4px 16px; flex-wrap: wrap;">${lnk('Hacerle tarea a Carlos')}${lnk('Ver la zona Noroeste')}</div>`;
  const right = pcard_prospecto('Carlos · Noroeste · distribuidor', 'Vinos del Pacífico', 'Mazatlán, Sinaloa. Sin compra en 2026.', 'En proceso', 'Guillermo Vera, compras<br>669 555 0110<br>guillermo@vinospacifico.example', 'Clásicos: Chenin Blanc, Rosado y Tinto Joven', ['Buscar cita presencial.', chip('Frío · 272 días', 'r')], hist, extra, ['$220,000', 'Lo estimó Spark: distribuidor regional.']);
  return pg('Distribuidores, final', 'Prospectos', b, split(left, right));
}

export const TILES = { AK: [0, 0], ME: [10, 0], WI: [5, 1], VT: [9, 1], NH: [10, 1], WA: [0, 2], ID: [1, 2], MT: [2, 2], ND: [3, 2], MN: [4, 2], IL: [5, 2], MI: [6, 2], NY: [8, 2], MA: [9, 2], OR: [0, 3], NV: [1, 3], WY: [2, 3], SD: [3, 3], IA: [4, 3], IN: [5, 3], OH: [6, 3], PA: [7, 3], NJ: [8, 3], CT: [9, 3], RI: [10, 3], CA: [0, 4], UT: [1, 4], CO: [2, 4], NE: [3, 4], MO: [4, 4], KY: [5, 4], WV: [6, 4], VA: [7, 4], MD: [8, 4], DE: [9, 4], AZ: [1, 5], NM: [2, 5], KS: [3, 5], AR: [4, 5], TN: [5, 5], NC: [6, 5], SC: [7, 5], DC: [8, 5], OK: [3, 6], LA: [4, 6], MS: [5, 6], AL: [6, 6], GA: [7, 6], HI: [0, 7], TX: [3, 7], FL: [8, 7] };

export const USA = [['TX', 'Texas', 'g', 'Hill Country Wine Co. · Gulf Coast Spirits', 60, 13, 'oct', 'Sí'], ['CA', 'California', 'a', 'Pacific Cellars · Bay Wine Merchants · Sierra Imports', 30, 0, 'sep', 'Sí'], ['CO', 'Colorado', 'a', 'Front Range Beverage', 28, 0, 'nov', 'Sí'], ['IL', 'Illinois', 'a', 'Prairie Wine Partners', 12, 0, 'ago', 'Sí'], ['AZ', 'Arizona', 'a', 'Sonoran Spirits', 10, 0, 'jun', 'Sí'], ['MI', 'Michigan', 'a', 'Lakeshore Wine Co.', 9, 0, 'jul', 'No'], ['GA', 'Georgia', 'a', 'Peachtree Imports', 8, 0, 'may', 'Sí'], ['FL', 'Florida', 'a', 'Sunshine Beverage', 7, 0, 'abr', 'No'], ['NY', 'Nueva York', 'a', 'Hudson Selections', 6, 0, 'mar', 'Sí']];

export function usa_tiles(sel = 'TX', t = 20, g = 3) {
  let bg, fg, out, x, y;
  const cov = Object.fromEntries(USA.map((u) => [u[0], u[2]]));
  const col = { g: ['#9fd0a8', INK], a: ['#e8c37a', INK] };
  out = '';
  for (const [st, [cx, cy]] of Object.entries(TILES)) {
    [bg, fg] = (col[(cov[st] ?? null)] ?? ['#55544f', '#d5d0c4']);
    [x, y] = [cx * (t + g), cy * (t + g)];
    out += `<rect x="${x}" y="${y}" width="${t}" height="${t}" rx="3" fill="${bg}"` + ((st === sel) ? ` stroke="${BANDTXT}" stroke-width="2"` : '') + `></rect><text x="${py.fstr(x + t / 2)}" y="${y + t / 2 + 3.2}" text-anchor="middle" font-size="8.5" font-weight="700" fill="${fg}">${st}</text>`;
  }
  const [w, h] = [11 * (t + g) - g, 8 * (t + g) - g];
  return `<svg viewBox="-2 -2 ${w + 4} ${h + 4}" width="${w + 4}" height="${h + 4}`
    + `" style="display: block; max-width: 100%; height: auto; font-family: inherit;" role="img" aria-label="Estados Unidos por estado: dónde hay distribuidor y cuentas">`
    + `${out}</svg>`;
}

export function usa() {
  const key = [['Con cuentas', '#9fd0a8'], ['Solo distribuidor', '#e8c37a'], ['Sin cobertura', '#6b6862']].map(([t, c]) => `<span style="display: inline-flex; align-items: center; gap: 5px;"><span style="width: 10px; height: 10px; border-radius: 2px; background: ${c}`
    + `;"></span>${t}</span>`).join('');
  const mapa = `<div style="display: flex; flex-direction: column; align-items: flex-end; gap: 8px; color: ${BANDMUTED};">${usa_tiles()}`
    + `<span style="display: flex; gap: 12px; font-size: 12.5px;">${key}</span></div>`;
  const b = zband('Estados Unidos', [d_stat('Cajas enviadas en 2026', '170', 'Del reporte del importador. En 2025: 151.', undefined, undefined, undefined, undefined, 'g'), d_stat('Estados con distribuidor', '9', '12 distribuidores. 8 recompraron este año.'), d_stat('Cuentas conocidas', '13', 'Todas en Texas. En los otros 8 estados no sabemos dónde se vende.', undefined, undefined, undefined, undefined, 'a'), d_stat('En la tarjeta QR', '10 y 9', 'Distribuidores y cuentas que se muestran al público.')], undefined, mapa);
  const al = ['left', 'left', 'left', 'left', 'right', 'left', 'left'];
  const lab = { g: 'Con cuentas', a: 'Solo distribuidor' };
  const rows = USA.map(([st, n, k, d, c, a_, u_, t_]) => tr([nm(nw(n)), chip(lab[k], k), d, `<div style="display: flex; align-items: center; gap: 8px;"><div style="width: 70px;">${bar(py.round(c / 60 * 100), null, ACC, RULE, 8)}</div>`
    + `${num(String(c))}</div>`, a_ ? num(String(a_), false) : mut('Ninguna'), mut(u_), (t_ === 'Sí') ? chip('Sí', 'g') : mut('No')], al, st === 'TX'));
  const left = hint('El estado con más cajas primero. Una fila abre el estado con sus distribuidores y sus cuentas.') + table(['Estado', 'Cobertura', 'Distribuidores', 'Cajas 2026', 'Cuentas conocidas', 'Último envío', 'En la tarjeta'], rows, al) + (`<div style="border-bottom: 1px solid ${RULE}`
    + `; padding: 12px 0; display: flex; justify-content: space-between; gap: 12px; font-size: 14.5px;"><span><b>Sin cobertura:</b> 41 estados y Washington D. C.</span>`
    + `${lnk('Ver cuáles')}</div>`) + (`<p style="font-size: 13px; color: ${MUTED}`
    + `; margin-top: 10px;">Todo sale del reporte del importador, Lone Star Vinos. La tarjeta QR toma de aquí su lista de dónde nos venden: lo que cambies aquí cambia allá.</p>`);
  function li(n, s2, right) {
    return `<li style="display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 9px 0; border-bottom: 1px solid ${RULE}`
    + `;"><span style="min-width: 0;"><b style="font-weight: 650;">${n}</b><br><span style="font-size: 13px; color: ${MUTED};">${s2}</span></span>${right}`
    + `</li>`;
  }
  const right = card(`${head_card('Estado · cuenta de la casa', 'Texas', 'Importador: Lone Star Vinos')}\n<div style="display: flex; gap: 6px; flex-wrap: wrap;">`
    + `${chip('Con cuentas', 'g')}${chip('60 cajas en 2026', 'n')}${chip('+18% contra 2025', 'g')}</div>\n<div>${h2('Distribuidores', mut('2'))}`
    + `<ul style="list-style: none; padding: 0; margin: 4px 0 0;">\n${li('Hill Country Wine Co.', 'Último envío en octubre', num('41 cajas'))}`
    + `${li('Gulf Coast Spirits', 'Último envío en agosto', num('19 cajas'))}</ul></div>\n<div>${h2('Cuentas conocidas', mut('13'))}`
    + `<ul style="list-style: none; padding: 0; margin: 4px 0 0;">\n${li('Casa Ribera', 'Restaurante · Houston', num('9 cajas'))}`
    + `${li('Bodega Álamo', 'Tienda · San Antonio', num('6 cajas'))}${li('Hotel Pecos', 'Hotel · Austin', num('5 cajas'))}</ul>`
    + `${lnk('Ver las 13 en el Directorio')}</div>\n<div style="border: 1px solid ${RULE}`
    + `; border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px;">\n<p style="font-size: 13px; font-weight: 700; color: `
    + `${MUTED}`
    + `;">En la tarjeta QR</p>\n<div style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><span style="font-size: 14.5px;">Se muestran 2 distribuidores y 9 de las 13 cuentas.</span>`
    + `${sbtn('Elegir')}`
    + `</div></div>\n<div style="display: flex; justify-content: space-between; gap: 10px; align-items: center;"><p style="font-size: 13.5px; color: ${MUTED}`
    + `;">Reporte del importador, cargado el 13 nov.</p>${sbtn('Subir reporte nuevo')}</div>`);
  return pg('Zonas y prospectos, Estados Unidos, idea nueva', 'Prospectos', b, split(left, right));
}
