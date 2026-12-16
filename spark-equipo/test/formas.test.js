import test from 'node:test';
import assert from 'node:assert/strict';
import { modelo, DIR, REP, HOY } from './modelo.js';
import { PHONES } from '../public/n/kit/marcos.js';
import { FORMAS } from '../public/n/formas.js';
import { cuandos, fechaDe, pickDe, hojaTel, panelComp, abreForma, falta } from '../public/n/forma.js';

// A form of the live app is its frame of the canvas: fed the values drawn there, it gives the frame's own markup. What differs
// and why: the ids the kit numbers its fields with, the mark each field carries in the app, and one sentence listed below.
const NO_ES_CIERTO = [['Le llega a su Inicio y a su correo.', 'Le llega a su Inicio.'],      // Spark sends the team no mail
  ['14 de septiembre: contenta.', '14 de septiembre: contento.'],      // the survey has two answers: contento, no contento
  ['Así la venta queda en la cuenta y no en "Público en general".', 'Queda escrita en la nota del pedido, para que Dirección sepa de quién es.'],      // Spark cannot move an order to another client: the account goes in the note
  ['Queda en la ficha de la cuenta y cuenta como contacto de cobranza.', 'Queda en la cobranza del cliente, a la vista de Dirección.'],      // a collection follow-up is not a CRM contact: it would count against the week when it has no next date
  ['Spark estima $150,000 al año: lo que nos compra en promedio un distribuidor con tienda.', 'Spark estima $341,211 al año: lo que nos compra en promedio un distribuidor.'],      // Spark estimates by three kinds of account (distributor, restaurant or hotel, any other), from the orders it has: here the model's
  ['Cuesta $2,400 con el vino a $300 por botella. La venta esperada es 7.5 veces el costo', 'Cuesta $1,600 con el vino a $200 por botella. La venta esperada es 11.3 veces el costo'],      // a sample bottle is valued at what the rules say ($200), not the canvas's $300
  ['Carlos lo ve en su Inicio con tu motivo.', 'Carlos lo ve en Eventos con tu motivo.']];      // a refused event shows on Eventos, not on Inicio      // Spark estimates by three kinds of account (distributor, restaurant or hotel, any other), from the orders it has: here the model's
const elegida = (h) => h.replace(/<option>[^<]*<\/option>/g, '').replace(/<option selected>/g, '<option>');      // the canvas draws only the choice of a list that is chosen
const limpio = (h) => h.replace(/\b(id|for)="c\d+"/g, '$1="c"').replace(/ data-campo="[\w_]+"/g, '');
test('each form with a frame draws that frame', () => {
  let n = 0;
  for (const [id, def] of Object.entries(FORMAS)) { if (!def.marco) continue; n++;
    let marco = limpio(PHONES[def.marco]()[1]); for (const [a, b] of NO_ES_CIERTO) marco = marco.replace(a, b);
    const D = modelo(def.muestraDe === 'rep' ? REP : DIR), ctx = def.muestraCtx || {}, v = { ...def.inicial(D, ctx), ...def.muestra };
    assert.equal(limpio(elegida(hojaTel(def.arma(D, ctx, v), v))), marco, `${id} is not ${def.marco}`); }
  assert.ok(n >= 13);
});

test('the quick picks of a date follow the week', () => {
  assert.deepEqual(cuandos('2026-12-16'), [['Mañana', '2026-12-17'], ['Viernes 18', '2026-12-18'], ['En una semana', '2026-12-23'], ['Otra fecha', '']]);
  assert.deepEqual(['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21'].map((d) => cuandos(d)[1]), [['Lunes 21', '2026-12-21'], ['Lunes 21', '2026-12-21'], ['Viernes 25', '2026-12-25'], ['Viernes 25', '2026-12-25'], ['Viernes 25', '2026-12-25']]);
  assert.equal(fechaDe(HOY, 'Mañana', ''), '2026-12-17'); assert.equal(fechaDe(HOY, 'Otra fecha', '2027-01-09'), '2027-01-09'); assert.equal(fechaDe(HOY, 'Otra fecha', ''), '');
  assert.equal(pickDe(HOY, '2026-12-23'), 'En una semana'); assert.equal(pickDe(HOY, '2026-12-30'), 'Otra fecha');
});

test('a form starts from what it is about, says what is missing, and saves what today\'s routes take', () => {
  const D = modelo(DIR), nueva = abreForma(FORMAS.tarea, 'tarea', D, {}), F = FORMAS.tarea.arma(D, {}, nueva.v);
  assert.deepEqual(nueva.v, { persona: 'José Luis', cuando: 'Viernes 18', cuando_f: '', titulo: '', cuenta: '', detalle: '', prioridad: 'Normal', lote: '' });
  assert.deepEqual(falta(F, nueva.v, FORMAS.tarea, D, {}), { titulo: 'Falta este dato.' });
  const v = { ...nueva.v, titulo: ' Llamar a <Olmo> ', cuando: 'Otra fecha' }, F2 = FORMAS.tarea.arma(D, {}, v);
  assert.deepEqual(F2.campos.map((c) => c.k), ['persona', 'cuando', 'cuando_f', 'titulo', 'cuenta', 'detalle', 'prioridad', 'lote']);
  assert.deepEqual(falta(F2, v, FORMAS.tarea, D, {}), { cuando_f: 'Elige la fecha.' });
  assert.deepEqual(FORMAS.tarea.guarda({ ...v, cuando_f: '2027-01-09' }, D), ['admin/tareas', { persona: 'José Luis', vence: '2027-01-09', titulo: 'Llamar a <Olmo>', cuenta: '', detalle: '', lote: '', prioridad: 'Normal' }]);
  const html = hojaTel(F2, v, { cuando_f: 'Elige la fecha.', _: 'Sin <conexión>' }), panel = panelComp(F2, v);
  assert.ok(html.includes('Llamar a &lt;Olmo&gt;') && html.includes('role="alert"') && html.includes('<b>No se guardó.</b> Sin &lt;conexión&gt;') && html.includes('data-campo="cuando_f"'));
  assert.ok(panel.includes('Cerrar sin guardar') && panel.includes('Cancelar') && !panel.includes('aria-label="Dictar"'), 'on the computer: in the card\'s place, with Cancelar and no microphone');
  const ed = abreForma(FORMAS.editar, 'editar', D, { arg: '3' }), fe = abreForma(FORMAS.fecha, 'fecha', D, { arg: '4' }), ca = abreForma(FORMAS.cambiar, 'cambiar', D, { arg: 'p1' });
  assert.deepEqual([ed.v.titulo, ed.v.cuando, ed.v.prioridad, ed.v.lote], ['Nube Baja: propuesta de carta de invierno', 'Viernes 18', 'Alta', 'Crecer 2027']);
  assert.deepEqual(FORMAS.editar.guarda(ed.v, D, ed.ctx)[1].id, 3);
  assert.deepEqual([fe.v, FORMAS.fecha.guarda({ cuando: 'Mañana', cuando_f: '' }, D, fe.ctx)[1].vence, FORMAS.fecha.guarda({ cuando: 'Mañana' }, D, fe.ctx)[1].titulo.slice(0, 11)], [{ cuando: 'En una semana', cuando_f: '2026-12-23' }, '2026-12-17', 'Lista de 15']);
  assert.deepEqual([ca.v.cuando, FORMAS.cambiar.guarda({ ...ca.v, texto: 'Otra' }, D, ca.ctx)], ['Otra fecha', ['admin/preguntas', { id: 1, texto: 'Otra', fecha: HOY }]]);
  assert.deepEqual(FORMAS.pregunta.guarda({ para: 'Carlos', texto: ' ¿Ya? ', cuando: 'Mañana', cuando_f: '' }, D), ['admin/preguntas', { para: 'Carlos', texto: '¿Ya?', fecha: '2026-12-17' }]);
});
