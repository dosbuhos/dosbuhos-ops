// Written by diseno/kit/convierte.py from diseno/kit/fq.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import { FIELD, REDL, p_band, p_block, p_check, p_chips, p_count, p_foot, p_hint, p_kv, p_link, p_row, p_sec, p_stat, p_stats, p_tabs, p_title, p_top, sbar } from './fl.js';
import { meta } from './fp.js';
import { ACC, AMB, BANDMUTED, BANDTXT, CARD, GRN, GROUND, INK, MUTED, RED, REDT, RULE, arrows, btn, chip, ic } from './lib.js';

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
