import test from 'node:test';
import assert from 'node:assert/strict';
import { modelo, REP, DIR } from './modelo.js';
import { ventasComp, ventasTel, vecinos, semanasComp, semanasTel, vecinosSem, pestanas } from '../public/n/ventas.js';
import { kpisComp, kpisTel, efectComp, efectTel } from '../public/n/kpis.js';
import { confirmarComp, confirmarTel, pedidoDe, puedeDecir, verifica, preguntaDe, textoPregunta } from '../public/n/confirmar.js';
import { vieneComp, vieneTel, vieneEn4, semanas } from '../public/n/viene.js';
import { FORMAS } from '../public/n/formas.js';
import { falta } from '../public/n/forma.js';
import * as fx from '../public/n/kit/fx.js';

// Ventas on real data (the invented model): each screen's figures, who sees what, and that the kit draws what the adapters give.
const CARLOS = { admin: true, dueno: false, persona: 'Carlos', nombre: 'Carlos Tapia' };
const pesos = (s) => Number(String(s).replace(/[^\d-]/g, ''));

test('the canvas samples still draw their frames', () => {
  for (const [f, S] of [['ventas_comp', 'VENTAS_COMP'], ['semanas_comp', 'SEMANAS_COMP'], ['kpis_comp', 'KPIS_COMP'], ['efect_comp', 'EFECT_COMP'], ['confirmar_comp', 'CONFIRMAR_COMP'], ['viene_comp', 'VIENE_COMP']]) assert.equal(fx[f](fx[S]), fx[f]());
  for (const [f, S] of [['ventas_tel', 'VENTAS_TEL'], ['semanas_tel', 'SEMANAS_TEL'], ['kpis_tel', 'KPIS_TEL'], ['efect_tel', 'EFECT_TEL'], ['confirmar_tel', 'CONFIRMAR_TEL'], ['viene_tel', 'VIENE_TEL']]) assert.equal(fx[f](fx[S])[1], fx[f]()[1]);
});

test('Ventas del mes for Dirección: the team against its goal, each person\'s card, the orders and what is to be resolved', () => {
  const D = modelo(DIR), d = ventasComp(D);
  assert.deepEqual(d.banda.map((b) => [b.l, b.v, b.pct, b.pace, b.tono]), [['Vendido en diciembre', '$234,000', 69, 52, null], ['Contra diciembre 2025', '+13%', null, null, 'g'], ['Vendido en el año', '$3,000,900', 92, 95, null],
    ['Sin facturar', '$121,700', null, null, null], ['Por confirmar', '2 pedidos', null, null, 'a']]);
  // the tab counts the house's orders too, so the band says there are more than the team's
  const H = modelo(DIR); H.revision.push({ ...H.revision[0], numero: 'SO-9001', vendedor: 'Tito' });
  assert.deepEqual([d.banda[4].t.includes('La casa'), ventasComp(H).banda[4].t.endsWith(' todavía. La casa tiene 1 más.'), ventasComp(H, { persona: 'Carlos' }).banda[4].t.includes('La casa')], [false, true, false]);
  assert.equal(d.banda[0].t, '69% de $340,000. Vamos $58,516 arriba del ritmo.');
  assert.deepEqual(d.tarjetas.map((t) => [t.nombre, t.tag[0], t.mes[1], t.mes[2], t.anio[1]]), [['José Luis', 'Arriba del ritmo', '$112,300', '70% de $160,000', '$1,284,600'], ['Carlos', 'Arriba del ritmo', '$121,700', '68% de $180,000', '$1,716,300'],
    ['Tito · casa', 'Sin meta', '$34,400', '', '$412,000']]);
  assert.deepEqual([d.pestanas, d.personas, d.persona, d.antes, d.despues], [['Ventas del mes', 'Semanas y meses', 'KPIs', 'Efectividad', 'Por confirmar · 3', 'Lo que viene'], ['Equipo', 'José Luis', 'Carlos', 'Daniel', 'Tito · casa'], 'Equipo', true, false]);
  assert.deepEqual(d.ordenes.filas.map((f) => [f.dia, f.cliente, f.orden, f.fact, f.pago, f.total]), [['15 dic', 'Norvin', 'SO-1202', 'Facturada', 'Pagada', '$0'], ['15 dic', 'Rosa de Sal', 'SO-1200', 'Facturada', 'Sin pagar', '$13,600'],
    ['14 dic', 'Cantina Los Arcos', 'SO-1201', 'Sin facturar', '', '$8,700'], ['10 dic', 'Casa Olmo', 'SO-1192', 'Sin facturar', '', '$113,000'], ['9 dic', 'Fonda Ámbar', 'SO-1190', 'Facturada', 'Pagada', '$98,700']]);
  assert.deepEqual(d.ordenes.filtros, [['Todas', 5, 'n'], ['Sin facturar', 2, 'a'], ['Sin pagar', 1, 'a'], ['Pagadas', 2, 'g']]);
  assert.deepEqual(ventasComp(D, { filtro: 'Sin pagar' }).ordenes.filas.map((f) => f.orden), ['SO-1200']);
  assert.deepEqual(d.resolver[2].map((r) => [r[0], r[2], r[5]]), [['2 pedidos por confirmar', 'Ventas', '#/ventas/confirmar'], ['Casa Olmo · Carlos', '50 días', '#/cuentas/seguimiento/Casa%20Olmo'],
    ['Vinoteca Salto · José Luis', '70 días', '#/cuentas/seguimiento/Vinoteca%20Salto'], ['Café Arriero · José Luis', '95 días', '']]);
  assert.match(fx.ventas_comp(d), /Vendido en diciembre/);
  // another month of this year, and no further than this month or before January
  assert.deepEqual(ventasComp(D, { mes: '2026-11' }).banda.slice(0, 2).map((b) => [b.l, b.v]), [['Vendido en noviembre', '$10,000'], ['Contra noviembre 2025', '—']]);
  assert.deepEqual([vecinos(D, {}), vecinos(D, { mes: '2026-01' }), vecinos(D, { mes: '2027-03' })], [['2026-11', ''], ['', '2026-02'], ['2026-11', '']]);
  // who does not invoice has no card of money
  assert.deepEqual(ventasComp(D, { persona: 'Daniel' }).tarjetas, []);
});

test('Ventas del mes for a rep: his month in his voice, his card beside the team\'s, and what comes in four weeks', () => {
  const R = modelo(REP), t = ventasTel(R, {}, vieneEn4(R)), c = ventasComp(R);
  assert.deepEqual([t.heroe, t.barra, t.personas], [['Vendido al 16 de diciembre', '$112,300', '70% de tu meta de $160,000'], [70, 52, 'La raya es el ritmo del mes: 52%', 'Meta'], []]);
  assert.deepEqual(t.banda.map((b) => [b[0], b[1], b[2]]), [['Contra el ritmo', '+$29,719', 'Si sigues así cierras en $217,581.'], ['Contra diciembre 2025', '+16%', 'A la misma fecha llevabas $96,800.'],
    ['Lo que viene en 4 semanas', '$37,325', '2 clientes a los que les toca pedir y 1 promesa de pago.'], ['El equipo en diciembre', '$234,000', '69% de la meta de $340,000. Va $58,516 arriba del ritmo.']]);
  assert.deepEqual(t.semanas, { filas: [['1 al 6 dic', 0], ['7 al 13 dic', 98700], ['14 al 16 dic', 13600]], tope: 98700 });
  assert.deepEqual(t.ordenes.filas.map((f) => [f[0], f[1], f[2], f[3]]), [['15 dic', 'Rosa de Sal', 'SO-1200 · facturada, sin pagar', '$13,600'], ['9 dic', 'Fonda Ámbar', 'SO-1190 · pagada', '$98,700']]);
  assert.deepEqual(t.plan.slice(0, 5), ['Meta de ventas 2026', 'Mes por mes', '$1,284,600', 92, 94]);
  assert.equal(ventasTel(R, { meses: true }).plan[5].length, 2 + 12, 'the months open under the year\'s goal');
  assert.deepEqual([c.tarjetas.map((x) => x.nombre), c.personas, c.pestanas[4]], [['José Luis', 'El equipo'], [], 'Por confirmar · 2']);
  assert.match(fx.ventas_tel(t)[1], /Lo que viene en 4 semanas/);
  assert.ok(fx.ventas_comp(c));
});

test('Semanas y meses: the week in course against its own pace, the month with the same layout, one person at a time on Dirección\'s phone', () => {
  const D = modelo(DIR), R = modelo(REP), s = semanasComp(D), m = semanasComp(D, { periodo: 'Mes' }), t = semanasTel(R);
  assert.deepEqual([s.cuando, s.periodo, s.antes, s.despues, s.banda[0].pct, s.banda[0].pace], ['Semana del 14 al 20 de diciembre', 'Semana', true, false, 47, 60]);
  assert.deepEqual([s.tarjetas[0].nombre, s.tarjetas[0].tag, s.tarjetas[0].grande, s.tarjetas[0].tend[0]], ['José Luis', ['A medias · en curso', 'a'], '14 de 18', ['Subiendo', 'g']]);
  assert.deepEqual([m.tarjetas[0].tag, m.tarjetas[0].grande, m.tarjetas[0].caja[1]], [['Productivo · en curso', 'g'], '73 de 72', 'Semanas: 1 productiva, 2 a medias, 0 flojas y 0 en cero.']);
  assert.deepEqual(m.tarjetas[0].filas.slice(-2), [['Clientes en caída sin contacto', '1'], ['Seguimientos que no se hicieron', '2']]);
  assert.deepEqual([vecinosSem(D, {}), vecinosSem(D, { periodo: 'Mes' })], [['2026-12-07', ''], ['2026-11', '']]);
  assert.deepEqual([t.cuando, t.personas, t.nivel[0], t.banda[0].slice(0, 2), t.quienEs], ['14 al 20 dic', [], ['A medias · en curso', 'a'], ['Contactos', '14 de 30'], 'José Luis']);
  assert.match(t.contactos.filas[1][3], /&lt;visita&gt;/, 'what a person typed is escaped');
  assert.equal(semanasTel(D).quienEs, 'José Luis', 'Dirección sees one person at a time on the phone, the first to start');
  assert.equal(semanasTel(D, { persona: 'Carlos' }).quienEs, 'Carlos');
  for (const x of [s, m, semanasComp(R)]) assert.ok(fx.semanas_comp(x));
  for (const x of [t, semanasTel(D), semanasTel(R, { periodo: 'Mes' })]) assert.ok(fx.semanas_tel(x)[1]);
});

test('KPIs: each board as it stands today, what Spark cannot measure says so, and a rep sees only his own', () => {
  const D = modelo(DIR), R = modelo(REP), d = kpisComp(D), t = kpisTel(R);
  assert.deepEqual(d.tableros, [['José Luis', 74, 'n'], ['Carlos · ejecutivo', 72, 'n'], ['Carlos · dirección', 39, 'n'], ['Daniel', '', 'n']]);
  assert.deepEqual(d.banda.map((b) => [b.l, b.v.replace(/<[^>]+>/g, ''), b.pct]), [['José Luis · Ejecutivo comercial', '74 de 100', 74], ['Carlos · Ejecutivo comercial', '72 de 100', 72], ['Carlos · Dirección comercial', '39 de 100', 39],
    ['Daniel · Embajador de marca', 'Sin dato', null]]);
  assert.deepEqual(d.principal.bloques.map((b) => [b[0], b[1], b[2].map((f) => f[3])]), [['Resultados · 60', 45, [44, 1, null]], ['Actividad en el CRM · 25', 16, [8, 3, 5, 2]], ['Calidad · 15', 13, [13]]]);
  assert.equal(d.principal.bloques[0][2][2][2], '1 confirmado en su ficha. Falta fijar la meta para que sume.');
  assert.deepEqual([d.principal.total[1], d.antes, d.despues, d.otros.map((o) => [o.titulo, o.total])], ['74', false, false, [['Carlos · Ejecutivo comercial', 72], ['Carlos · Dirección comercial', 39], ['Daniel · Embajador de marca', '—']]]);
  assert.deepEqual(d.variable[2].map((f) => [f[0], f[2], f[3]]), [['Semanas con el CRM al día', 'No cumple', 'r'], ['CRM al día la semana pasada', 'No cumple', 'r'], ['Cartera al corriente', 'No cumple', 'r']]);
  assert.deepEqual(d.cierre.filas, [['José Luis · 0 de 1 semana al día', '5% menos'], ['Carlos · 0 de 1 semana al día', '5% menos'], ['Daniel · 0 de 1 semana al día', '5% menos']]);
  const carlos = kpisComp(D, { tablero: 'Carlos|d' }), daniel = kpisComp(D, { tablero: 'Daniel|a' });
  assert.deepEqual([carlos.tablero, carlos.variable, carlos.principal.bloques.length, carlos.principal.total[1]], ['Carlos · dirección', null, 1, '39']);
  assert.deepEqual([daniel.principal.total[1], daniel.principal.bloques[0][2].every((f) => f[3] === null)], ['—', true], 'a board with nothing measured has no score');
  assert.deepEqual([t.puntos, t.personas, t.banda, t.efectividad[1][1]], [['74', 'de 100, estimado al 16 dic.', 'Ejecutivo comercial. Spark mide 95%.'], [], [['Resultados', '45 de 60', 75], ['Actividad en el CRM', '16 de 25', 64], ['Calidad de los contactos', '13 de 15', 87]], '85 de 100']);
  assert.match(t.variable[1][0][1], /Esta semana te falta/);
  assert.deepEqual(kpisComp(R).tableros, [], 'a rep has one board: nothing to choose');
  assert.deepEqual(kpisTel(D).personas, ['José Luis', 'Carlos · ejecutivo', 'Carlos · dirección', 'Daniel']);
  for (const x of [d, carlos, daniel, kpisComp(R)]) assert.ok(fx.kpis_comp(x));
  for (const x of [t, kpisTel(D), kpisTel(D, { tablero: 'Daniel|a' })]) assert.ok(fx.kpis_tel(x)[1]);
  assert.equal(fx.flechas(false, false), '', 'KPIs have no month to go to: no arrows');
});

test('Efectividad: what the worker says of each person\'s year; Dirección sees the three, a rep his own', () => {
  const D = modelo(DIR), R = modelo(REP), d = efectComp(D), t = efectTel(R);
  assert.deepEqual(d.tarjetas.map((x) => [x.nombre, x.rol, x.puntos, x.tono]), [['José Luis', 'Ejecutivo comercial', 85, 'g'], ['Carlos', 'Ejecutivo comercial', 62, 'a'], ['Daniel', 'Embajador de marca', 73, 'g']]);
  assert.deepEqual(d.tarjetas[0].medidas[1], ['Crecimiento sin cuentas heredadas', '+24%', 25, 25]);
  assert.deepEqual(d.tarjetas[2].medidas[0], ['Compras de sus distribuidores contra 2025', '-2.1%', 27, 35]);
  assert.deepEqual(d.tarjetas[0].secciones.map((s) => [s[0], s[2].length]), [['Sin cuentas heredadas', 0], ['Clientes nuevos (2) y perdidos (1)', 3], ['Prospección', 2]]);
  assert.match(JSON.stringify(d.tarjetas[0].secciones), /Casa &lt;Olmo&gt;/);
  assert.deepEqual([efectComp(D, { persona: 'Carlos' }).tarjetas.map((x) => x.nombre), d.banda.length, d.personas], [['Carlos'], 3, ['Equipo', 'José Luis', 'Carlos', 'Daniel']]);
  assert.deepEqual([t.puntos[0], t.personas, t.atras, t.secciones.map((s) => [s[0], s[1]])], ['85', [], 'KPIs', [['Sin cuentas heredadas', ''], ['Clientes nuevos y perdidos', '2 nuevos · 1 perdido'], ['Prospección', '1 de 2 ya compraron']]]);
  assert.match(t.frase, /^Cuánto de tu trabajo se vuelve venta\. Creces 24% sin tus cuentas heredadas\.$/);
  assert.deepEqual([efectTel(D).persona, efectTel(D, {}, 'Carlos').persona, efectTel(D, { persona: 'Daniel' }).persona], ['José Luis', 'Carlos', 'Daniel']);
  assert.deepEqual(efectComp(R).tarjetas.map((x) => x.nombre), ['José Luis']);
  for (const x of [d, efectComp(R)]) assert.ok(fx.efect_comp(x));
  for (const x of [t, efectTel(D), efectTel(D, { persona: 'Daniel' })]) assert.ok(fx.efect_tel(x)[1]);
});

test('Por confirmar: the orders by where they stand, what each person may do with one, and the question about it', () => {
  const D = modelo(DIR), R = modelo(REP), C = modelo(CARLOS), d = confirmarComp(D);
  assert.deepEqual(d.banda.map((b) => [b.l, b.v, b.t, b.tono]), [['Por decir qué son', '2', '$28,600 fuera de la venta.', 'a'], ['Esperan verificación', '1', '$9,400. Dirección da la verificación final.', null],
    ['Verificados en diciembre', '1', '$24,100 sí fue venta.', null]]);
  assert.deepEqual(d.grupos.map((g) => [g[0], g[1], g[2].map((f) => [f.k, f.monto, f.estado[0], f.boton, f.sel])]), [['Por decir qué son', 2, [['SO-1193', '$11,400', 'Falta decir', '', true], ['SO-1187', '$17,200', 'Falta decir', '', false]]],
    ['Esperan verificación', 1, [['SO-1176', '$9,400', 'Espera verificación', 'Verificar', false]]], ['Verificados', 1, [['SO-1158', '$24,100', 'Venta', '', false]]]]);
  assert.equal(d.grupos[1][2][0].porque, 'Sin factura a más de 14 días. Carlos dice: muestra o cortesía. "Muestras para su cata."');
  assert.match(d.grupos[2][2][0].porque, /^Sí fue venta\. Verificó Eric el 4 dic\.$/);
  // the card of the order in view, and what may be done with it
  const acc = (M, k, est = {}) => { const x = confirmarComp(M, { ...est, elegido: k }); return [x.ficha.acciones.map((a) => a[0]), x.ficha.dicho.map((p) => p[0])]; };
  assert.deepEqual(acc(D, 'SO-1193'), [['Decir qué es', 'Preguntarle a José Luis'], []]);
  assert.deepEqual(acc(D, 'SO-1176'), [['Verificar'], ['Qué es', 'Nota', 'Lo dijo']]);
  assert.deepEqual(acc(D, 'SO-1158'), [['Reabrir la verificación'], ['Qué es', 'Nota', 'Lo dijo', 'Veredicto', 'Verificó']]);
  assert.deepEqual(acc(R, 'SO-1187'), [['Decir qué es'], []]);
  assert.deepEqual(acc(C, 'SO-1176'), [['Cambiar lo que dije'], ['Qué es', 'Nota', 'Lo dijo']], 'an administrator who carries accounts does not verify');
  assert.deepEqual(acc(C, 'SO-1158'), [[], ['Qué es', 'Nota', 'Lo dijo', 'Veredicto', 'Verificó']]);
  assert.match(JSON.stringify(confirmarComp(D, { elegido: 'SO-1158' }).ficha.dicho), /Venta del &lt;grupo&gt;/);
  assert.deepEqual([confirmarComp(D, { elegido: null }).ficha, confirmarComp(D, { filtro: 'Verificados' }).elegido, confirmarComp(D, { persona: 'Daniel' }).vacio], [null, 'SO-1158', 'Ningún pedido está apartado: todo lo de Zoho cuenta como venta.']);
  assert.deepEqual([verifica(D), verifica(C), verifica(R), puedeDecir(R, pedidoDe(R, 'SO-1187')), pedidoDe(R, 'SO-1176'), puedeDecir(D, pedidoDe(D, 'SO-1158'))], [true, false, false, true, null, false]);
  // what was just saved shows on the card, by which form
  assert.equal(confirmarComp(R, { elegido: 'SO-1187', guardado: true, guardadoDe: 'confirmar' }).ficha.guardado, 'Guardado. Dirección lo verifica; mientras tanto no cuenta en ninguna cifra.');
  assert.equal(confirmarComp(D, { elegido: 'SO-1176', guardado: true, guardadoDe: 'verificar' }).ficha.guardado, 'Verificado.');
  // the question Dirección sends about an order names it, so the card finds it afterwards
  const p = pedidoDe(D, 'SO-1187'), q = textoPregunta(p);
  assert.equal(q, 'SO-1187 del 9 dic por $17,200 a nombre de Público en general: ¿es venta, muestras o traspaso? Dilo en Ventas, Por confirmar.');
  const Q = { ...D, preguntas: [{ id: 9, para: 'José Luis', texto: q, creada: '2026-12-15', creada_por: 'Eric Maycotte', respuesta: '', respondida: '' }] }, f = confirmarComp(Q, { elegido: 'SO-1187' }).ficha;
  assert.deepEqual([preguntaDe(Q, p).id, f.dicho, f.acciones.map((a) => a[0])], [9, [['En el Buzón', 'Eric le preguntó el 15 dic. Sin respuesta.']], ['Decir qué es']]);
  // on the phone a row leads straight to its form
  const t = confirmarTel(R), td = confirmarTel(D);
  assert.deepEqual(t.pendientes[2].map((f) => [f[0], f[1], f[2], f[4]]), [['SO-1193 · $11,400', '12 dic, a nombre de "Público en general".', 'Falta decir', '#/ventas/confirmar/SO-1193/+confirmar'],
    ['SO-1187 · $17,200', '9 dic, a nombre de "Público en general".', 'Falta decir', '#/ventas/confirmar/SO-1187/+confirmar']]);
  assert.deepEqual(td.grupos.map((g) => [g[0], g[2].map((f) => [f[1], f[2], f[4]])]), [['Esperan verificación', [['2 dic · Carlos, Hotel Faro Azul. Sin factura a más de 14 días. Carlos dice: muestra o cortesía. "Muestras para su cata."', 'Verificar', '#/ventas/confirmar/SO-1176/+verificar']]],
    ['Verificados', [['21 nov · Carlos, Grupo Pinar Polanco. Sí fue venta. Verificó Eric el 4 dic.', 'Venta', '']]]]);
  assert.deepEqual([t.aviso && t.aviso[2], td.aviso, t.filtros[0], pestanas(R, true)[3]], ['#/buzon', null, ['Todos', 2, 'n'], 'Por confirmar']);
  for (const x of [d, confirmarComp(R), confirmarComp(C), confirmarComp(D, { elegido: null }), confirmarComp(D, { persona: 'Daniel' })]) assert.ok(fx.confirmar_comp(x));
  for (const x of [t, td, confirmarTel(D, { filtro: 'Verificados' })]) assert.ok(fx.confirmar_tel(x)[1]);
});

test('the two forms of Por confirmar: what an order is, with the account in the note, and Dirección\'s verdict', () => {
  const R = modelo(REP), D = modelo(DIR), c = FORMAS.confirmar, v = FORMAS.verificar, ctx = { arg: 'SO-1187' };
  assert.deepEqual(c.guarda({ tipo: 'Muestra o cortesía', cuenta: ' Hacienda Tres Cruces ', nota: 'Para la boda.' }, R, ctx), ['revision', { numero: 'SO-1187', tipo: 'muestra', nota: 'Cuenta: Hacienda Tres Cruces. Para la boda.' }]);
  assert.deepEqual(c.guarda({ tipo: 'Sí es venta', cuenta: '', nota: 'Venta de mostrador.' }, R, ctx)[1], { numero: 'SO-1187', tipo: 'venta', nota: 'Venta de mostrador.' });
  const F = c.arma(R, ctx, c.inicial(R, ctx));
  assert.deepEqual(Object.keys(falta(F, { tipo: '', cuenta: '', nota: '' }, c, R, ctx)), ['tipo', 'nota'], 'the account is not asked for: it may not have one');
  assert.deepEqual(c.valida({}, R, { arg: 'SO-1176' }), { tipo: 'Ese pedido ya no está en revisión.' }, 'somebody else\'s order');
  const cv = { arg: 'SO-1176' };
  assert.deepEqual(v.inicial(D, cv), { veredicto: 'Muestra o cortesía', nota: '' }, 'the verdict starts on what the team said');
  assert.deepEqual([v.valida({ veredicto: 'Sí es venta', nota: '' }, D, cv), v.valida({ veredicto: 'Muestra o cortesía', nota: '' }, D, cv)], [{ nota: 'Escribe por qué no coincide con lo que dijo el equipo.' }, {}]);
  assert.deepEqual(v.guarda({ veredicto: 'No es venta', nota: ' Es traspaso. ' }, D, cv), ['admin/revision', { numero: 'SO-1176', veredicto: 'no_venta', nota: 'Es traspaso.' }]);
  assert.equal(v.admin, true);
});

test('Lo que viene, week by week: the three kinds of money add up to the total, and the biggest things come in date order', () => {
  const D = modelo(DIR), d = vieneComp(D), S = d.semanas;
  assert.deepEqual(semanas(D.hoy), [['2026-12-17', '2026-12-23'], ['2026-12-24', '2026-12-30'], ['2026-12-31', '2027-01-06'], ['2027-01-07', '2027-01-13']]);
  assert.deepEqual(S.cols, ['17 al 23 dic', '24 al 30 dic', '31 dic al 6 ene', '7 al 13 ene']);
  assert.deepEqual(S.filas, [['Resurtidos esperados', [15750, 0, 0, 0]], ['Primeros pedidos de clientes nuevos', [6125, 6125, 0, 0]], ['Cobranza prometida', [16200, 0, 0, 0]]]);
  assert.deepEqual(d.banda.map((b) => [b.l, b.v]), [['Próximas 4 semanas', '$44,200'], ['Resurtidos esperados', '$15,750'], ['Primeros pedidos de clientes nuevos', '$12,250'], ['Cobranza prometida', '$16,200']]);
  assert.equal(pesos(d.banda[0].v), S.filas.reduce((t, f) => t + f[1].reduce((a, b) => a + b, 0), 0));
  assert.equal(d.banda[0].t, 'Lo que debería entrar del 17 de diciembre al 13 de enero.');
  assert.deepEqual(d.grande.filas.map((f) => [f[0], f[1], f[2], f[4], f[6], f[7]]), [['Ya le tocaba', true, 'Resurtido', 'Terraza Olivo', 'Carlos', '~$5,000'], ['Ya le tocaba', true, 'Resurtido', 'Mercado &lt;Jacaranda&gt;', 'José Luis', '~$5,625'],
    ['Ya le tocaba', true, 'Resurtido', 'Enoteca del Parque', 'Tito · casa', '~$1,875'], ['Hoy', false, 'Cliente nuevo', 'La Mezcalera del Jardín', 'José Luis', '~$6,125'], ['Sáb 19', false, 'Cobranza', 'La Barra de Ana', 'José Luis', '$16,200'],
    ['Hacia el 22 dic', false, 'Resurtido', 'Taberna El Sauce', 'José Luis', '~$3,250'], ['Hacia el 29 dic', false, 'Cliente nuevo', 'Selecta Occidente', 'José Luis', '~$6,125']]);
  assert.deepEqual(d.grande.filas.map((f) => f[5]).slice(0, 2), ['Pide cada 14 días y lleva 93.', 'Pide cada 33 días y lleva 50.']);
  assert.deepEqual(d.porpersona, [['José Luis', '$37,325'], ['Carlos', '$5,000'], ['Tito · casa', '$1,875']]);
  assert.equal(d.porpersona.reduce((t, p) => t + pesos(p[1]), 0), pesos(d.banda[0].v));
  assert.match(d.como[0][1], /×0\.5/);
  assert.match(d.atino, /^Para las 4 semanas que terminan hoy esperaba \$[\d,]+ de resurtidos y entraron \$5,000\.$/);
  // one person, and a rep, who sees only his own and no table of people
  const jl = vieneComp(D, { persona: 'José Luis' }), r = vieneComp(modelo(REP));
  assert.deepEqual([jl.banda[0].v, jl.porpersona, jl.persona, r.banda[0].v, r.personas, r.porpersona], ['$37,325', [], 'José Luis', '$37,325', [], []]);
  assert.deepEqual(vieneEn4(modelo(REP)), ['$37,325', '2 clientes a los que les toca pedir y 1 promesa de pago.']);
  assert.deepEqual(vieneComp(D, { persona: 'Daniel' }).grande, { nota: 'Por fecha', resto: '', vacio: 'Nada a la vista en estas cuatro semanas.', filas: [] });
  for (const x of [d, jl, r, vieneComp(D, { persona: 'Daniel' })]) assert.ok(fx.viene_comp(x));
});

test('Lo que viene, the funnel in money: who is due an order, the new places by stage each counted once, and the card of a bar', () => {
  const D = modelo(DIR), d = vieneComp(D, { vista: 'Embudo' });
  assert.deepEqual(d.tocan.filas.map((f) => [f[0], f[1], f[2], f[3], f[5]]), [['Ya les tocaba', true, '3', '$12,500', true], ['17 al 23 dic', false, '1', '$3,250', false], ['24 al 30 dic', false, '0', '$0', false],
    ['31 dic al 6 ene', false, '0', '$0', false], ['7 al 13 ene', false, '0', '$0', false]]);
  assert.deepEqual([d.tocan.total, d.embudo.filas.map((f) => [f[0], f[1]]), d.embudo.total[0]], [['4', '$15,750'], [['Leads sin avance', '2'], ['Contacto inicial', '4'], ['En proceso', '4']], '10']);
  assert.equal(pesos(d.embudo.total[1]), d.embudo.filas.reduce((t, f) => t + pesos(f[2]), 0));
  assert.match(d.embudo.pie, /El prospecto por contactar no suma: todavía no hay un primer contacto\. 2 cuentas no tienen etapa en el CRM: cuentan como contacto inicial\.$/);
  assert.deepEqual([d.ficha.nombre, d.ficha.sub, d.ficha.quienes.map((q) => [q[0], q[3], q[5]]), d.barra], ['Ya les tocaba', '3 clientes · $12,500', [['Mercado &lt;Jacaranda&gt;', true, 'Promedio $15,000'], ['Terraza Olivo', true, 'Promedio $20,000'], ['Enoteca del Parque', true, 'Promedio $5,000']], 'toca:Ya les tocaba']);
  const e = vieneComp(D, { vista: 'Embudo', barra: 'etapa:En proceso' });
  // the prospect that is already an account of the CRM is counted once, as that account
  assert.deepEqual([e.ficha.nombre, e.ficha.sub, e.ficha.quienes.map((q) => [q[0], q[1], q[2], q[3], q[5]])], ['En proceso', '4 lugares: 1 cuenta y 3 prospectos', [['La Mezcalera del Jardín', 'Cuenta del CRM', 'José Luis · contacto hace 15 días', false, 'Estimado'],
    ['Vinos del &lt;Pacífico&gt;', 'Distribuidor · Mazatlán', 'Carlos · 272 días sin contacto', true, 'Estimado'], ['Selecta Occidente', 'Cadena de vinaterías · Guadalajara', 'José Luis · contacto hace 12 días', false, 'Estimado'],
    ['Bodega Querétaro Gourmet', 'Distribuidor con tienda · Querétaro, Qro.', 'José Luis · contacto hace 4 días', false, 'Ajustado']]]);      // the last one is worth what José Luis said, not Spark's estimate
  // a lead is worth one purchase (what Pulso reckoned, or a typical first order), and waits since it came in
  const l = vieneComp(D, { vista: 'Embudo', barra: 'etapa:Leads sin avance' }).ficha;
  assert.deepEqual([l.chips[0][0], l.quienes.map((q) => [q[0], q[1], q[2], q[4], q[5], q[6]])], ['$55,500 en primeros pedidos', [['Grupo Montaña', 'Chat', '4 días sin respuesta', '$38,000', 'De Pulso', '#/prospectos/leads/cb%3A1'],
    ['Andrea Solís', 'Correo · Mandar propuesta', 'José Luis · llegó ayer', '$17,500', 'Primer pedido', '#/prospectos/leads/gm%3A2']]]);
  assert.deepEqual(e.ficha.aviso.slice(0, 1).concat(e.ficha.aviso[3]), ['1 distribuidor lleva más de 30 días sin contacto.', '#/prospectos/distribuidores']);
  assert.ok(!JSON.stringify(vieneComp(D, { vista: 'Embudo', barra: 'etapa:Contacto inicial' }).ficha.quienes).includes('Abastos Sierra'), 'a prospect nobody has contacted is not in the funnel');
  assert.deepEqual(d.persigue.map((p) => [p[0], p[1], p[2], p[3][0]]), [['José Luis', ['2 clientes', '$8,875'], 'Nadie por ahora', '6 lugares'], ['Carlos', ['1 cliente', '$5,000'], 'Nadie por ahora', '1 lugar'], ['Daniel', null, 'Vende por su distribuidor', '2 lugares'],
    ['Tito · casa', ['1 cliente', '$1,875'], 'Nadie por ahora', ''], ['Sin dueño', null, 'No aplica', '1 lugar']]);
  assert.deepEqual([vieneComp(D, { vista: 'Embudo', barra: null }).ficha, vieneComp(D, { vista: 'Embudo', persona: 'Carlos' }).persigue], [null, []]);
  for (const x of [d, e, vieneComp(D, { vista: 'Embudo', barra: null }), vieneComp(modelo(REP), { vista: 'Embudo' })]) assert.ok(fx.viene_comp(x));
});

test('Lo que viene on the phone: the bars open in place, and Dirección sees what each one is after', () => {
  const D = modelo(DIR), R = modelo(REP), t = vieneTel(R), a = vieneTel(R, { barra: 'toca:Ya les tocaba' }), td = vieneTel(D, { barra: 'etapa:En proceso' });
  assert.deepEqual([t.heroe, t.dir, t.personas, t.persigue], [['Próximas 4 semanas', '$37,325', 'Del 17 de diciembre al 13 de enero'], false, [], []]);
  assert.deepEqual(t.banda.map((b) => [b[0], b[1]]), [['Les toca pedir', '$8,875'], ['Primeros pedidos de clientes nuevos', '$12,250'], ['Cobranza prometida', '$16,200']]);
  assert.deepEqual(t.tocan.filas.map((f) => [f.label, f.cuantos, f.monto, f.abierta, f.k]).slice(0, 2), [['Ya les tocaba', '1 cliente', '$5,625', false, 'toca:Ya les tocaba'], ['17 al 23 dic', '1 cliente', '$3,250', false, 'toca:17 al 23 dic']]);
  assert.deepEqual([a.tocan.filas[0].abierta, a.tocan.filas[0].dentro], [true, [['Mercado &lt;Jacaranda&gt;', 'Pide cada 33 días y lleva 50.', '~$5,625', true, '']]]);
  assert.deepEqual(td.nuevos.filas.map((f) => [f.label, f.cuantos, f.abierta, f.dentro.length]), [['Leads', '2 sin avance', false, 0], ['Contacto inicial', '4 lugares', false, 0], ['En proceso', '4 lugares', true, 4]]);
  assert.deepEqual([td.dir, td.personas.length, td.persigue.map((p) => p[0])], [true, 5, ['José Luis', 'Carlos', 'Daniel', 'Tito · casa', 'Sin dueño']]);
  assert.match(td.persigue[2][2], /vende por su distribuidor$/);
  for (const x of [t, a, td, vieneTel(D, { persona: 'Daniel' })]) assert.ok(fx.viene_tel(x)[1]);
});

// The admin actions today's app had and the new one now has: the month-end close, the quality score, whose sale an order is.
test('KPIs: the month that ended waits for whoever applies it, then shows its frozen figures', async () => {
  const { cierreAntes, mesAntes } = await import('../public/n/kpis.js');
  assert.deepEqual([mesAntes('2026-12-16'), mesAntes('2027-01-04')], ['2026-11', '2026-12']);
  let D = modelo(DIR), c = cierreAntes(D);
  assert.equal(c.mes, '2026-11'); assert.ok(c.arriba && c.pri); assert.deepEqual(c.botones, ['Correr el ensayo de noviembre']);
  assert.match(c.nota, /^Noviembre terminó: falta correr el ensayo, que no descuenta nada\. Así cerraría:$/); assert.equal(c.filas.length, 3);
  const carlos = modelo({ admin: true, dueno: false, persona: 'Carlos', nombre: 'Carlos' });
  assert.deepEqual(cierreAntes(carlos).botones, ['Correr el ensayo de noviembre'], 'Carlos applies it');
  const rep = cierreAntes(modelo(REP)); assert.deepEqual([rep.botones, rep.filas.length], [[], 1]); assert.match(rep.nota, /Lo corre Carlos/);
  D = modelo(DIR); D.cierres = [{ mes: '2026-11', persona: 'José Luis', contactos: 10, tarde: 2, pct: 80, ajuste: 10, ensayo: 1, aplicado: '2026-12-02', aplico: 'Carlos' }];
  c = cierreAntes(D); assert.deepEqual([c.arriba, c.botones, c.filas], [false, ['Volver a correr el ensayo de noviembre'], [['José Luis · 8 de 10 a tiempo', '10% menos']]]);
  assert.equal(c.nota, 'Ensayo de noviembre: no descuenta nada. Lo corrió Carlos el 2 de diciembre.');
  D = modelo(DIR); D.hoy = '2027-01-05'; D.cierres = [{ mes: '2026-12', persona: 'Carlos', contactos: 4, tarde: 1, ajuste: 5, ensayo: 0, aplicado: '2027-01-05', aplico: 'Carlos' }];
  c = cierreAntes(D, { reabrir: true }); assert.deepEqual([c.botones, c.filas], [['Toca otra vez para reabrir'], [['Carlos · 3 de 4 semanas al día', '5% menos']]]);
  assert.match(c.nota, /^Ajuste de diciembre: lo aplicó Carlos el 5 de enero\./);
  assert.equal(cierreAntes(D, { error: 'Ese <mes>' }).nota.slice(0, 53), '<b style="color: #a3301e;">Ese &lt;mes&gt;</b> Ajuste');
});

test('Ventas: the owner moves an order to someone else; the quality score is corrected by the owner', () => {
  const D = modelo(DIR), d = ventasComp(D), f = d.ordenes.filas.find((x) => x.orden === 'SO-1201');
  assert.match(f.quien, /data-ir="#\/ventas\/mes\/SO-1201\/\+reasignar"/); assert.ok(!/data-ir/.test(ventasComp(modelo({ admin: true, dueno: false, persona: 'Carlos', nombre: 'Carlos' })).ordenes.filas[0].quien), 'Carlos carries accounts: not him');
  const ctx = { arg: 'SO-1201' }, v = FORMAS.reasignar.inicial(D, ctx);
  assert.deepEqual(v, { vendedor: 'Carlos', nota: '' });
  assert.deepEqual(FORMAS.reasignar.arma(D, ctx, v).campos[0].ops, ['José Luis', 'Carlos', 'Tito · casa', 'Como está en Zoho: José Luis']);
  assert.deepEqual(FORMAS.reasignar.guarda({ vendedor: 'Como está en Zoho: José Luis', nota: ' Error ' }, D, ctx), ['admin/asignar', { tipo: 'orden', clave: 'SO-1201', vendedor: '', nota: 'Error' }]);
  assert.deepEqual(FORMAS.reasignar.guarda({ vendedor: 'Tito · casa', nota: 'x' }, D, ctx)[1].vendedor, 'Tito');
  const q = { persona: 'José Luis' }, Q = FORMAS.calidad;
  assert.ok(Q.dueno); assert.deepEqual(Q.valida({ puntos: '120' }, D, q), { puntos: 'Un número de 0 a 100.' }); assert.deepEqual(Q.valida({ puntos: '' }, D, q), {});
  assert.equal(Q.guarda({ puntos: '85' }, D, q)[1].persona, 'José Luis');
});
