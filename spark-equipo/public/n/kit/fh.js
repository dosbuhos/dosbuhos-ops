// Written by diseno/kit/convierte.py from diseno/kit/fh.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import * as py from './py.js';
import { band, card, lnk, split } from './desk.js';
import { hint, pg } from './fd.js';
import { lrow } from './fd2.js';
import { d_stat, p_band, p_count, p_foot, p_row, p_sec, p_sheet, p_stat, p_stats, p_tabs, p_title, p_top, sbar } from './fl.js';
import { d_controles, d_drop } from './fn.js';
import { card_vacia } from './fs.js';
import { _vacio, ir } from './fv.js';
import { ACC, ACCT, AMB, CARD, GRN, INK, MUTED, RED, RULE, SERIF, btn, chip, ic, icon_btn } from './lib.js';

export function ini_fila(x) {
  const bg = x['sel'] ? `background: ${ACCT}; border-color: #e3c4cb;` : `background: transparent; border-color: ${RULE};`;
  const pct = x['t'] ? py.round(x['h'] / x['t'] * 100) : 0;
  const tarde = py.t(x['tarde']) ? ` <span style="color: ${(x['tarde'][1] === 'a') ? AMB : RED}; font-weight: 650;">· ${x['tarde'][0]}</span>` : '';
  return `<button type="button" data-k="${x['k']}" style="width: 100%; text-align: left; border: 1px solid; ${bg}`
    + ` border-radius: 12px; padding: 14px 16px; color: ${INK}`
    + `; display: flex; flex-direction: column; gap: 8px;"><span style="display: flex; justify-content: space-between; align-items: center; gap: 10px;"><span style="font-weight: 700; font-size: 16.5px;">`
    + `${x['nombre']}</span>${chip(x['estado'], x['tono'])}</span><span style="font-size: 14.5px; color: ${MUTED}; line-height: 1.4;">${x['porque']}`
    + `</span><span style="display: grid; grid-template-columns: 1fr 150px; gap: 16px; align-items: center;"><span style="font-size: 14px;"><span style="color: `
    + `${MUTED};">Siguiente:</span> ${x['sig']}${tarde}</span><span><span class="num" style="display: block; font-size: 13px; color: ${MUTED}`
    + `; text-align: right; margin-bottom: 4px;">${x['h']} de ${x['t']} tareas</span>${sbar(pct, null, ACC, RULE, 6)}`
    + `</span></span><span style="font-size: 13.5px; color: ${MUTED};">${x['lleva']} · ${x['limite']}</span></button>`;
}

export function _tarea(t, line = true) {
  return `<div style="display: flex; gap: 10px; align-items: flex-start; padding: 10px 0; border-bottom: ${line ? '1px solid ' + RULE : '0'}`
    + `;"><span style="width: 22px; height: 22px; border-radius: 50%; flex: none; margin-top: 1px; display: grid; place-items: center; `
    + `${t['hecha'] ? 'background: ' + GRN + '; color: #fff;' : 'border: 2px solid #8d877b;'}">${t['hecha'] ? ic('check', 14, '#fff', 2.4) : ''}</span>` + ir(`<div style="flex: 1; min-width: 0;"><p style="font-weight: 650; ${t['hecha'] ? 'color: ' + MUTED + '; text-decoration: line-through;' : ''}">`
    + `${t['titulo']}</p><p style="font-size: 13.5px; color: ${MUTED};">${t['quien']} · ${t['cuando']}</p>` + (t['chips'].length ? `<p style="display: flex; gap: 6px; margin-top: 6px;">${t['chips'].map(([c, k]) => chip(c, k)).join('')}</p>` : '') + '</div>', t['ir']) + '</div>';
}

export function ini_ficha(F, tel = false) {
  const T = F['tareas'];
  const cab = `<div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;"><div><p style="font-size: 13px; color: ${MUTED}`
    + `; font-weight: 650;">${F['kicker']}</p><h2 style="font-family: ${SERIF}; font-weight: 500; font-size: 28px; line-height: 1.12; margin-top: 2px;">`
    + `${F['nombre']}</h2></div>${tel ? '' : icon_btn('x', 'Cerrar', undefined, INK)}</div>`;
  const aviso = py.t(F['aviso']) ? `<div style="margin-top: -6px;">${chip(F['aviso'][0], F['aviso'][1])}</div>` : '';
  const porque = `<div><p style="font-size: 13px; font-weight: 700; color: ${MUTED}; text-transform: uppercase; letter-spacing: .04em;">Por qué</p>` + (F['porque'] ? `<p style="margin-top: 4px;">${F['porque']}</p>` : `<p style="margin-top: 4px; color: ${py.str(AMB)}; font-weight: 600;">Falta decir por qué importa. El equipo lo lee aquí.</p>`) + '</div>';
  const datos = '<div>' + F['datos'].map(([k, v]) => lrow(k, v)).join('') + '</div>';
  const tareas = `<div><p style="font-size: 13px; font-weight: 700; color: ${MUTED}; text-transform: uppercase; letter-spacing: .04em;">Tareas · ${F['cuenta']}</p>` + (T.length ? T.map((t, i) => _tarea(t, i < T.length - 1)).join('') : _vacio('Todavía no tiene tareas. Pide la primera.')) + (F['resto'] ? ir(lnk(F['resto']), F['ir_resto']) : '') + '</div>';
  const botones = F['admin'] ? `<div style="display: flex; flex-direction: column; gap: 8px;">${btn('Pedir algo para esta iniciativa', 'plus', 'pri', true)}`
    + `<div style="display: flex; gap: 8px;">${btn(F['porque'] ? 'Editar' : 'Escribir su porqué', null, 'sec', true)}`
    + `${btn(F['visible'] ? 'Ocultar al equipo' : 'Mostrar al equipo', null, 'sec', true)}</div></div>` : '';
  return cab + aviso + porque + datos + tareas + botones;
}

export function plan90_comp(d) {
  const b = band(d['titulo'], d['pestanas'], 'Plan de 90 días', d['banda'].map(([l, v, s, pct, pace, k]) => d_stat(l, v, s, pct, pace, undefined, undefined, k)), d['boton'] ? btn(d['boton'], 'plus', 'pri') : '', d['kicker']);
  const F = d['filas'];
  const left = d_controles(d['controles'].map(([l, v]) => d_drop(l + ':', v))) + hint(d['nota']) + (F.length ? `<div style="display: flex; flex-direction: column; gap: 10px; margin-top: 6px;">${F.map((x) => ini_fila(x)).join('')}</div>` : _vacio(d['vacio'])) + (d['hechas'].length ? `<div style="display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid ${RULE}`
    + `; margin-top: 8px;"><span style="font-weight: 650;">${d['hechas'][0]} <span class="num" style="color: ${MUTED}; font-weight: 500;">${d['hechas'][1]}`
    + `</span></span>${lnk('Ver')}</div>` : '') + (d['compromisos'].length ? `<div style="display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid ${RULE}`
    + `;"><span style="font-size: 14.5px; color: ${MUTED};">${d['compromisos'][0]}</span>${ir(lnk('Abrir'), d['compromisos'][1])}</div>` : '');
  const right = d['panel'] ? d['panel'] : py.t(d['ficha']) ? card(ini_ficha(d['ficha'])) : card_vacia('Ninguna iniciativa elegida', 'Elige una de la lista para ver su porqué y sus tareas.');
  return pg(d['titulo'], 'Plan', b, split(left, right), d['buzon'], d['quien']);
}

export function plan90_tel(d) {
  const band_ = p_band([p_title('Plan'), p_tabs(d['pestanas'], d['pestanas'][0]), p_stats(d['banda'].map(([l, v, s, k], i) => p_stat(l, v, s, undefined, undefined, k, i === 0)).join(''), false)], 8);
  function tarj(n) {
    const pct = n['t'] ? py.round(n['h'] / n['t'] * 100) : 0;
    return `<button type="button" data-k="${n['k']}" style="width: 100%; text-align: left; color: ${INK}; border: 1px solid ${RULE}; background: ${CARD}`
    + `; border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px;"><span style="display: flex; justify-content: space-between; gap: 8px; align-items: center;"><b style="font-size: 16.5px;">`
    + `${n['nombre']}</b>${chip(n['estado'], n['tono'])}</span><span style="font-size: 14.5px; color: ${MUTED};">${n['porque']}`
    + `</span><span style="font-size: 14px;"><span style="color: ${MUTED};">${n['quien_sig']}</span> ${n['sig']}` + (py.t(n['tarde']) ? ` <b style="color: ${(n['tarde'][1] === 'a') ? AMB : RED};">· ${n['tarde'][0]}</b>` : '') + (`</span><span style="display: flex; align-items: center; gap: 10px;"><span style="flex: 1;">${sbar(pct, null, ACC, RULE, 6)}`
    + `</span><span class="num" style="font-size: 13px; color: ${MUTED};">${n['h']} de ${n['t']}</span></span><span style="font-size: 13.5px; color: ${MUTED}`
    + `;">La lleva ${n['lleva']} · ${n['limite']}</span></button>`);
  }
  const T = d['tarjetas'];
  const O = d['otros'];
  const body = `<section style="padding: 16px 16px 0; display: flex; flex-direction: column; gap: 10px;">` + (T.length ? T.map((n) => tarj(n)).join('') : _vacio(d['vacio'])) + (d['nota'] ? `<p style="font-size: 13.5px; color: ${MUTED};">${d['nota']}</p>` : '') + '</section>' + (O.length ? p_sec(d['otros_titulo'], p_count(String(O.length)), O.map(([k, n, s], i) => `<div data-k="${k}">${p_row(n, s, undefined, i < O.length - 1)}</div>`).join('')) : '');
  const foot = d['boton'] ? p_foot(null, undefined, 'Nueva iniciativa') : p_foot(null);
  return ['Plan de 90 días', p_top(d['buzon']) + band_ + body + foot];
}

export function ini_hoja(F) {
  return [F['nombre'], p_sheet('Iniciativa', `<div style="padding: 4px 16px 18px; display: flex; flex-direction: column; gap: 14px;"><div style="display: flex; justify-content: flex-end; margin: 0 -12px -18px 0;">`
    + `${icon_btn('x', 'Cerrar', undefined, INK)}</div>${ini_ficha(F, true)}</div>`, 56)];
}

export function _ini(k, nombre, estado, tono, porque, sig, tarde, lleva, limite, h, t, sel = false) {
  return { k: k, nombre: nombre, estado: estado, tono: tono, porque: porque, sig: sig, tarde: tarde, lleva: lleva, limite: limite, h: h, t: t, sel: sel };
}

export const FILAS = [_ini('', 'Monterrey con Vinpar', 'En riesgo', 'a', 'Activar a Vinpar en Monterrey: catas con 3 grupos de restaurantes y su primer pedido de reposición.', 'Agendar la cata con Vinpar · Carlos · vie 18', ['sin abrir', 'a'], 'La lleva Carlos', 'fecha límite 31 ene', 1, 4, true), _ini('', 'Querétaro 2027', 'Atrasada', 'r', 'Abrir Querétaro: un distribuidor y 10 restaurantes comprando en el primer semestre.', 'Agendar la cata con 6 restaurantes · José Luis', ['Vencida 2 días', 'r'], 'La lleva José Luis', 'fecha límite 30 jun', 2, 6), _ini('', 'Catas virtuales', 'En tiempo', 'g', 'Tres catas por videollamada con clientes fuera de San Miguel; el vino les llega antes.', 'Mandar el vino a los 3 clientes · Carlos · sáb 19', null, 'La lleva Carlos', 'fecha límite 31 dic', 1, 3)];

export const FICHA = { kicker: 'Iniciativa · la lleva Carlos', nombre: 'Monterrey con Vinpar', aviso: ['En riesgo: la siguiente tarea no se ha abierto', 'a'], porque: 'Vinpar es nuestro distribuidor en Monterrey y casi no mueve vino. Con catas a grupos de restaurantes le damos razones para pedir, y vemos si vale la pena seguir con ellos.', datos: [['Cómo se mide', '3 catas y un pedido de $60,000'], ['Fecha límite', '31 de enero'], ['Quién la ve', 'Todo el equipo']], cuenta: '1 de 4', tareas: [{ titulo: 'Mandar muestras a Vinpar', quien: 'Carlos', cuando: 'hecha el 4 dic', hecha: true, chips: [], ir: '' }, { titulo: 'Agendar la cata con Vinpar', quien: 'Carlos', cuando: 'vie 18', hecha: false, chips: [['Alta', 'acc'], ['Sin abrir', 'a']], ir: '' }, { titulo: 'Lista de 3 grupos de restaurantes para la cata', quien: 'Carlos', cuando: 'jue 8 ene', hecha: false, chips: [], ir: '' }], resto: '', ir_resto: '', admin: true, visible: true };

export const PLAN90_COMP = { titulo: 'Plan de 90 días', kicker: '', pestanas: ['Plan de 90 días', 'Promociones y estrategia', 'Eventos', 'Revisión del lunes'], banda: [['Iniciativas', '6', '2 atrasadas y 1 en riesgo. Todas las ve el equipo.', null, null, null], ['Tareas de las iniciativas', '7 de 24', 'Hechas.', 29, null, null], ['Tareas vencidas', '2', 'La más vieja: los vinos de cierre, 6 días.', null, null, 'r'], ['Lo que sigue', 'Vie 18', 'Cata en Monterrey con Vinpar · Carlos. Todavía no la abre.', null, null, null]], boton: 'Nueva iniciativa', controles: [['Persona', 'Todos'], ['Ordenar', 'Lo atrasado primero']], nota: 'Cada iniciativa es lo que Dirección quiere lograr, con su porqué. Sus tareas le llegan a cada quien arriba de su Inicio.', filas: FILAS, hechas: ['Hechas', '2'], vacio: 'Todavía no hay iniciativas.', ficha: FICHA, compromisos: ['Compromisos de Dirección del plan: 69', ''], buzon: 4, quien: 'Eric · Dirección', panel: '' };

export const PLAN90_TEL = { pestanas: ['Plan de 90 días', 'Promociones', 'Eventos'], buzon: 1, boton: '', banda: [['Tus iniciativas', '2', 'Querétaro 2027 y San Miguel de lujo.', null], ['Tus tareas de las iniciativas', '3 por hacer', '1 vencida: la cata en Querétaro.', 'r']], tarjetas: [{ ...FILAS[1], quien_sig: 'Tu siguiente:', sig: 'Agendar la cata con 6 restaurantes' }, { ...FILAS[2], nombre: 'San Miguel de lujo', quien_sig: 'Tu siguiente:', sig: 'Mandar la lista de los 15', lleva: 'José Luis', h: 0, t: 3 }], nota: 'Tus tareas de cada iniciativa están arriba de tu Inicio. Aquí ves para qué son.', vacio: 'Ninguna iniciativa tuya por ahora.', otros_titulo: 'Del resto del equipo', otros: [['', 'Monterrey con Vinpar', 'Carlos · 1 de 4'], ['', 'Catas virtuales', 'Carlos · 1 de 3']] };

export function h_d_plan() {
  return plan90_comp(PLAN90_COMP);
}

export function h_p_plan() {
  return plan90_tel(PLAN90_TEL);
}

export function h_p_ini() {
  return ini_hoja({ ...FICHA, admin: false, aviso: null });
}
