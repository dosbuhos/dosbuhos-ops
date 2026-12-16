import test from 'node:test';
import assert from 'node:assert/strict';
import { modelo, REP, DIR, HOY } from './modelo.js';
import { ventas, contactos, semanal, urgente, tablero, neto, leadsSinAvance, diaDe } from '../public/n/num.js';
import { inicioTel, inicioDirTel, inicioComp, crm, sinContacto } from '../public/n/inicio.js';
import { inicio_tel, inicio_dir_tel, inicio_comp, INICIO_TEL, INICIO_DIR_TEL, INICIO_COMP } from '../public/n/kit/fv.js';
// Inicio as it was measured before Plan had data of its own: the commitments and events added for Plan's screens left out
const previo = (yo) => { const D = modelo(yo); D.plan = D.plan.filter((c) => c.id <= 2); D.eventos = D.eventos.filter((e) => e.id <= 2); return D; };

// Inicio on real data: the arithmetic of today's app (num.js) and the wording of the new screens (inicio.js), on the invented model.
test('sales are before taxes, against the goal and the goal to date, as on today\'s Inicio', () => {
  const D = previo(DIR), jl = ventas(D, 'José Luis'), eq = ventas(D, ['José Luis', 'Carlos', 'Daniel']), tito = ventas(D, 'Tito');
  assert.deepEqual([jl.mes, jl.metaMes, jl.anio, jl.anual, jl.conMeta], [112300, 160000, 1284600, 1397500, true]);
  assert.equal(jl.aFecha, Math.round(11 * 112500 + 160000 * 16 / 31));
  assert.deepEqual([eq.mes, eq.metaMes, eq.anio], [234000, 340000, 3000900], 'the team is whoever has a budget: Daniel and the house are out');
  assert.deepEqual([tito.mes, tito.anio, tito.conMeta, tito.metaMes], [34400, 412000, false, 0]);
  assert.equal(neto(1467.4), 1000);
});

test('contacts: the week against the pace of the day, and the year from the first week on record', () => {
  const D = previo(DIR), k = contactos(D, 'José Luis'), casa = contactos(D, 'Tito');
  assert.deepEqual([k.semana, k.ritmo, k.completa, k.pasada, k.anio, k.metaAnio, k.desde], [14, 18, 30, 31, 310, 468, '2026-08-31']);
  assert.deepEqual([casa.semana, casa.ritmo, casa.completa], [6, 0, 0]);
});

test('the weekly rule comes from regla.js: dates missing and follow-ups more than seven days late', () => {
  const D = previo(DIR), a = semanal(D, 'José Luis').actual, c = crm(D, 'José Luis'), d = crm(D, 'Daniel'), ok = crm(D, 'Carlos');
  assert.deepEqual([a.sin_fecha.length, a.vencidas.length, a.limite], [2, 1, '2026-12-21']);
  assert.deepEqual([c.texto, c.corto, c.tono, c.cierra], ['Faltan 2 fechas', '2 sin fecha, 1 vencida', 'r', 'Cierra el lunes 21 a las 9 pm.']);
  assert.deepEqual([d.texto, d.tono, ok.texto, ok.tono, ok.ok], ['3 vencidas', 'r', 'Al día', 'g', true]);
});

test('what cannot wait for a person, and the health of the book apart', () => {
  const D = previo(DIR), U = urgente(D, 'José Luis');
  assert.deepEqual(U.map((u) => u.tipo), ['preguntas', 'crm', 'tareas', 'leads', 'confirmar', 'seguimiento', 'tocaba', 'saldos']);
  assert.deepEqual(U.filter((u) => u.info).map((u) => u.tipo), ['tocaba', 'saldos']);
  assert.equal(U.find((u) => u.tipo === 'confirmar').total, 28600); assert.equal(U.find((u) => u.tipo === 'tocaba').esperado, 19700); assert.equal(U.find((u) => u.tipo === 'saldos').total, 50100);
  assert.deepEqual(leadsSinAvance(D).map((l) => l.nombre), ['Grupo Montaña', 'Andrea Solís']); assert.equal(diaDe(Date.parse('2026-12-13T03:00:00Z')), '2026-12-12');
  assert.deepEqual(urgente(D, 'Carlos').map((u) => u.tipo), ['tareas', 'tocaba', 'dependencia', 'saldos']);
});

test('the board of a sales executive scores what Spark can measure', () => {
  const t = tablero(previo(DIR), 'José Luis');
  assert.deepEqual(t.filas.map((f) => f[0]).slice(0, 3), ['Ventas contra presupuesto', 'Cuentas nuevas calificadas', 'Copeos activos']);
  assert.equal(t.filas[2][3], null); assert.equal(t.mide, 95); assert.equal(t.puntos, 74);
});

test('a rep\'s Inicio: his numbers, in his voice, with everything typed escaped', () => {
  const d = inicioTel(previo(REP));
  assert.deepEqual([d.hola, d.fecha, d.buzon, d.anio_titulo], ['Hola, José Luis', 'Miércoles 16 de diciembre', 4, 'Tu año']);
  assert.deepEqual(d.banda.map((b) => [b[0], b[1], b[3], b[4], b[5]]), [['Contactos esta semana', '14 de 30', 47, 60, null], ['Venta de diciembre', '$112,300', 70, 52, null], ['CRM de la semana', 'Faltan 2 fechas', null, null, 'r']]);
  assert.equal(d.banda[0][2], 'Al miércoles el ritmo pide 18. Te faltan 4.'); assert.equal(d.banda[2][2], 'Y 1 vencida. Cierra el lunes 21 a las 9 pm.');
  assert.deepEqual(d.urgente.map((u) => [u[0], u[2], u[3], u[4]]), [['Pregunta de Eric sin responder', 'Buzón', 'r', '#/buzon'], ['2 contactos sin próxima fecha y 1 cuenta vencida', 'CRM', 'a', '#/cuentas/seguimiento'],
    ['Tarea vencida: Pasar tus clientes a tu correo de la bodega', '2 días', 'r', '#/tareas/1'], ['1 lead por contactar', '1 día', 'a', '#/prospectos/leads'], ['2 pedidos por confirmar', 'Ventas', 'a', '#/buzon'],
    ['Hotel Piedra Viva', '20 días', 'r', '#/cuentas/seguimiento/Hotel%20Piedra%20Viva']]);
  assert.equal(d.urgente[0][1], 'Sobre los $28,600 a &quot;Público en general&quot;: ¿ventas o muestras?');
  assert.deepEqual(d.hoy.filas.map((f) => [f[0], f[2], f[3]]), [['La Mezcalera del Jardín', '', ''], ['Vinoteca Salto', 'Ya le tocaba pedir', 'a'], ['Rosa de Sal', '', ''], ['Fonda Ámbar', 'Le faltan $4,200 para el 8%', 'g']]);
  assert.deepEqual([d.hoy.cuenta, d.tareas.enlace, d.tareas.filas.map((t) => t.k)], ['4 cuentas', 'Ver todas', [1, 3, 4]]);
  assert.deepEqual(d.anio.map((f) => [f[0], f[1]]), [['Venta del año', '$1,284,600'], ['Crecimiento', '+24%'], ['Cuentas nuevas', '2'], ['Dejaron de comprar', '1'], ['Contactos del año', '310 de 468']]);
  assert.deepEqual(d.salud.filas.map((f) => f[0]), ['Vinoteca Salto y Café Arriero ya debían pedir', '3 saldos de más de 90 días', '3 clientes compran y nadie los contacta']);
  const html = inicio_tel(d)[1];
  assert.ok(html.includes('data-ir="#/tareas"') && html.includes('data-k="3"') && html.includes('Tu año') && !html.includes('<visita>'));
  assert.equal(inicio_tel(INICIO_TEL)[1], inicio_tel()[1]);
});

test('a rep with nothing pending reads so, and a person seen by Dirección reads in the third person', () => {
  const D = previo(REP); D.preguntas = []; D.tareas = []; D.leads = []; D.revision = []; D.contactos = D.contactos.filter((c) => c.proximo); D.seguimiento = D.seguimiento.filter((s) => s.persona !== 'José Luis' || s.proximo > HOY);
  D.pedidos = []; D.cobranza.facturas = [];
  // the clients who buy were all contacted this month
  for (const c of ['Fonda Ámbar', 'Taberna El Sauce', 'Mercado <Jacaranda>']) D.contactos.push({ ...D.contactos[0], id: 900 + D.contactos.length, cuenta: c, fecha: '2026-12-10', proximo: '2027-02-01' });
  const d = inicioTel(D), html = inicio_tel(d)[1];
  assert.deepEqual([d.urgente, d.hoy.filas, d.tareas.filas, d.salud.filas, d.salud.cuenta, d.tareas.enlace], [[], [], [], [], 'Sin avisos', '']);
  assert.equal(d.hoy.vacio, 'Hoy no toca ninguna cuenta. Mañana toca 1.'); assert.equal(d.banda[2][1], 'Al día');
  assert.ok(html.includes('Nada urgente') && html.includes('Nada vence en estos siete días.') && html.includes('Ver las de mañana'));
  const s = inicioTel(previo(DIR), 'Daniel');
  assert.deepEqual([s.hola, s.anio_titulo, s.banda[1][2], s.anio.map((f) => f[0])], ['Daniel · Embajador en CDMX', 'Su año', 'Sin meta de venta.', ['Contactos del año']]);
  assert.match(s.urgente.find((u) => u[2] === 'CRM')[1], /su comisión/);
});

test('Dirección\'s Inicio on the phone: the team, who is behind, and what needs her', () => {
  const d = inicioDirTel(previo(DIR)), a = inicioDirTel(previo(DIR), { vista: 'anio' });
  assert.deepEqual(d.banda.map((b) => [b[0], b[1], b[5]]), [['Venta de diciembre', '$234,000', null], ['Contactos esta semana', '42 de 90', null], ['CRM de la semana', '1 de 3 al día', 'a'], ['Leads sin dueño', '1', 'r']]);
  assert.equal(d.banda[1][2], 'Al miércoles el ritmo pide 54. La semana pasada: 87.'); assert.equal(d.banda[2][2], 'José Luis: 2 sin fecha, 1 vencida. Daniel: 3 vencidas.');
  assert.deepEqual(d.urgente.map((u) => [u[0], u[2], u[4]]), [['José Luis va atrás', 'CRM', '#/inicio/Jos%C3%A9%20Luis'], ['Daniel va atrás', 'CRM', '#/inicio/Daniel'], ['Lead sin dueño: Grupo Montaña', '4 días', '#/prospectos/leads'],
    ['2 pedidos por confirmar', 'Ventas', '#/ventas/confirmar'], ['2 eventos por autorizar', 'Eventos', '#/plan/eventos'], ['Compromiso vencido: Lista de precios 2027', '1 día', '#/plan/compromisos']]);
  assert.equal(d.urgente[5][1], 'Plan de 90 días. Era para ayer.');
  assert.deepEqual(d.semana.map((x) => [x.nombre, x.contactos, x.ritmo, x.venta, x.crm, x.tono]), [['José Luis', 14, 18, '$112,300', '2 sin fecha, 1 vencida', 'r'], ['Carlos', 19, 18, '$121,700', 'Al día', 'g'], ['Daniel', 9, 18, '', '3 vencidas', 'r']]);
  assert.deepEqual(a.anio.map((x) => [x[0], x[2].length]), [['José Luis', 5], ['Carlos', 5], ['Daniel', 1], ['Tito · casa', 2]]);
  assert.deepEqual([d.ayer, d.salud.cuenta, d.vista, a.vista], [['Ayer', '5 contactos y 2 pedidos.', '#/ventas/semanas'], '4 avisos', 'semana', 'anio']);
  assert.ok(inicio_dir_tel(d)[1].includes('data-ir="#/plan/lunes"') && inicio_dir_tel(a)[1].includes('Crecimiento contra 2025'));
  assert.equal(inicio_dir_tel(INICIO_DIR_TEL)[1], inicio_dir_tel()[1]);
});

test('Inicio on the computer: the team for Dirección, one person when chosen, and only his own for a rep', () => {
  const D = previo(DIR), d = inicioComp(D), jl = inicioComp(D, { persona: 'José Luis', vista: 'anio' }), casa = inicioComp(D, { persona: 'Tito · casa' }), rep = inicioComp(previo(REP), { persona: 'Carlos' });
  assert.deepEqual(d.banda.map((b) => [b[0], b[1], b[2]]), [['Venta de diciembre', '$234,000', ''], ['Venta del año', '$3,000,900', ''], ['Contactos esta semana', '42', 'de 90'], ['CRM de la semana', '1 de 3 al día', ''], ['Leads sin dueño', '1', '']]);
  assert.deepEqual([d.personas, d.persona, d.equipo, d.quien], [['Equipo', 'José Luis', 'Carlos', 'Daniel', 'Tito · casa'], 'Equipo', 'El equipo', 'Eric · Dirección']);
  assert.deepEqual(d.semana.map((x) => [x.nombre, x.contactos[0], x.venta && x.venta[0], x.crm && x.crm[0], x.kpis, x.vencidas]), [['José Luis', '14', '$112,300', '2 sin fecha, 1 vencida', '74', '1'], ['Carlos', '19', '$121,700', 'Al día', '72', '1'],
    ['Daniel', '9', null, '3 vencidas', null, '0'], ['Tito · casa', '6', '$34,400', null, null, '0']]);
  assert.deepEqual(d.ayer.filas.map((f) => [f[0], f[1], f[4]]), [['Pedido', 'José Luis', 'Zoho'], ['Pedido', 'Carlos', 'Zoho'], ['Visita', 'José Luis', 'Hoja'], ['Visita', 'José Luis', 'Hoja']]);
  assert.deepEqual([d.ayer.resumen, d.ayer.enlace, d.promos.map((p) => p[0])], ['5 contactos · 2 pedidos', 'Ver los 7', ['Bonificación 8%', 'Cierres de inicio de año']]);
  assert.equal(d.promos[0][1], 'termina el 31 de diciembre: 1 cuenta ya la ganó y 1 está a un pedido.'); assert.equal(d.promos[1][1], 'empieza el 5 de enero. Carlos entrega la lista el 19.');
  assert.deepEqual([jl.persona, jl.equipo, jl.vista, jl.semana.length, jl.anio[0].crec, jl.banda[4][0]], ['José Luis', 'José Luis', 'anio', 1, ['+24%', 'las mismas cuentas, sin heredadas', 'g'], 'Leads por contactar']);
  assert.deepEqual([casa.persona, casa.banda[3][1], casa.semana[0].contactos], ['Tito · casa', 'No aplica', ['6', 'sin meta', null, null]]);
  assert.deepEqual([rep.personas, rep.persona, rep.equipo, rep.semana.map((x) => x.nombre), rep.promos.map((p) => p[0])], [[], 'José Luis', 'Tu avance', ['José Luis'], ['Bonificación 8%']], 'a rep cannot look at someone else');
  const html = inicio_comp(d), solo = inicio_comp(rep);
  assert.ok(html.includes('data-ir="#/inicio/Jos%C3%A9%20Luis"') && html.includes('Abrir la revisión del lunes') && html.includes('&lt;visita&gt;'));
  assert.ok(!solo.includes('Abrir la revisión del lunes') && !solo.includes('>Equipo<') && solo.includes('Tu avance'));
  assert.equal(inicio_comp(INICIO_COMP), inicio_comp());
});

test('a client who buys and nobody contacts: 14 days while the account is new, 30 after', () => {
  const D = modelo(REP), O = [{ cliente: 'Casa Nueva', vendedor: 'José Luis', fecha: '2026-11-01' }, { cliente: 'Casa Vieja', vendedor: 'José Luis', fecha: '2025-03-01' }, { cliente: 'Casa Vieja', vendedor: 'José Luis', fecha: '2026-12-01' }];
  const con = (cuenta, fecha) => ({ ...D.contactos[0], cuenta, fecha });
  const E = { hoy: '2026-12-16', ordenes: O, contactos: [con('Casa Nueva', '2026-11-25'), con('Casa Vieja', '2026-11-25')] };
  assert.deepEqual(sinContacto(E, ['José Luis']).map((z) => [z.cliente, z.d, z.nueva]), [['Casa Nueva', 21, true]]);
  E.contactos = [con('casa nueva', '2026-12-10')];
  assert.deepEqual(sinContacto(E, ['José Luis']).map((z) => [z.cliente, z.d]), [['Casa Vieja', null]]);
  assert.deepEqual(sinContacto(E, ['Carlos']), []);
});

test('walk-in sales ("Público en general") are no account to contact', () => {
  const E = { hoy: '2026-12-16', ordenes: [{ cliente: 'Público en general', vendedor: 'Carlos', fecha: '2026-12-01' }], contactos: [] };
  assert.deepEqual(sinContacto(E, ['Carlos']), []);
});
