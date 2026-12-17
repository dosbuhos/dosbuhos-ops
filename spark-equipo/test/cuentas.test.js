import test from 'node:test';
import assert from 'node:assert/strict';
import { modelo, REP, DIR, HOY } from './modelo.js';
import { claveDe, cuentaDe, lista, proximoPedido, aTiempo, segTel, fichaTel, segComp, menuRegistrar, enHoja, mezclaDe, mezcla, clientesDe } from '../public/n/cuentas.js';
import { seguimiento_tel, ficha_tel, seguimiento_comp, registrar_menu_tel, registrar_menu_comp, SEG_TEL, FICHA_TEL, SEG_COMP } from '../public/n/kit/fv.js';
import { FORMAS } from '../public/n/formas.js';
import { hojaTel, panelComp, falta, abreForma } from '../public/n/forma.js';

// Cuentas on real data: the follow-up list, the card of an account, the Registrar menu and the contact form, on the invented model.
const GENTE = ['José Luis', 'Carlos', 'Daniel'];
const fila = (cuenta, persona, mas = {}) => ({ cuenta, persona, cliente: '', ultimo_contacto: '2026-12-01', dias_sin_contacto: 15, proximo: '2026-12-20', dias_vencido: 0, estado: 'al día', etapa: '', ultima_nota: '', sugerencia: '', ...mas });

test('an account is named in a route by its name, and by who carries it when two people carry one of that name', () => {
  const D = modelo(DIR), R = modelo(REP);
  assert.equal(claveDe(D, D.seguimiento[0]), 'Hotel Piedra Viva');
  assert.equal(cuentaDe(D, 'hotel piedra  VIVA').cuenta, 'Hotel Piedra Viva', 'case, accents and spaces do not matter');
  assert.equal(cuentaDe(D, 'opalo polanco').persona, 'Daniel');
  assert.equal(cuentaDe(R, 'Ópalo Polanco'), null, 'a rep opens only his own accounts');
  assert.equal(cuentaDe(D, 'No existe'), null); assert.equal(cuentaDe(D, ''), null);
  const X = modelo(DIR); X.seguimiento.push(fila('Casa Olmo', 'José Luis'));
  assert.deepEqual(X.seguimiento.filter((s) => s.cuenta === 'Casa Olmo').map((s) => claveDe(X, s)), ['Carlos~Casa Olmo', 'José Luis~Casa Olmo']);
  assert.equal(cuentaDe(X, 'José Luis~Casa Olmo').persona, 'José Luis'); assert.equal(cuentaDe(X, 'Carlos~Casa Olmo').persona, 'Carlos');
  // a client that buys and has no row in the CRM is an account all the same
  const L = cuentaDe(D, 'Lone Star Vinos');
  assert.deepEqual([L.persona, L.sinCRM, L.estado, claveDe(D, L)], ['Tito', true, 'sin fecha', 'Lone Star Vinos']);
  assert.equal(cuentaDe(R, 'Lone Star Vinos'), null);
});

test('the lists: overdue first by days, on time by date, the main clients also when the CRM has nothing on them', () => {
  const D = modelo(DIR), n = (P, f) => lista(D, P, f).map((s) => s.cuenta);
  assert.deepEqual(n(GENTE, 'Vencidas'), ['Hotel Piedra Viva', 'Ópalo Polanco', 'Ópalo Condesa', 'Ópalo Roma', 'Hostal Cuatro Vientos']);
  assert.deepEqual(n(['José Luis'], 'Al día'), ['La Mezcalera del Jardín', 'Vinoteca Salto', 'Rosa de Sal', 'Fonda Ámbar', 'Bar Mezquite']);
  assert.deepEqual(n(['José Luis'], 'Sin fecha'), ['Bistró Corredor']);
  assert.deepEqual(n([...GENTE, 'Tito'], 'Principales'), ['Lone Star Vinos', 'Hotel Piedra Viva', 'Casa Olmo'], 'the one nobody has contacted first');
  assert.deepEqual(n(['José Luis'], 'Principales'), ['Hotel Piedra Viva']);
  assert.deepEqual(n(['Carlos'], 'Todas'), ['Norvin', 'Casa Olmo'], 'the one that is due first');
  assert.equal(n(GENTE, 'Todas').length, 14);
  const X = modelo(DIR); X.seguimiento.find((s) => s.cuenta === 'Casa Olmo').estado = 'cerrada';
  assert.deepEqual(lista(X, ['Carlos'], 'Todas').map((s) => s.cuenta), ['Norvin'], 'a closed account leaves the lists');
  assert.deepEqual(lista(X, ['Carlos'], 'Principales').map((s) => s.cuenta), ['Casa Olmo'], 'but not the list of the clients that buy the most');
});

test('the next order of an account: about how much and about when, from its own orders', () => {
  const D = modelo(DIR), p = (c) => { const x = proximoPedido(D, cuentaDe(D, c)); return [x.v, x.cuando, x.tono]; };
  assert.deepEqual(p('Rosa de Sal'), [20000, 'hacia el 4 ene', ''], 'its last order plus its rhythm; the average order to the hundred');
  assert.deepEqual(p('Hotel Piedra Viva').slice(1), ['ya le tocaba', 'a']);
  assert.deepEqual(p('Vinoteca Salto'), [0, 'ya le tocaba', 'a'], 'late by its rhythm, with no order in twelve months to average');
  assert.deepEqual(p('Bar Mezquite'), [0, 'inactivo', '']);
  assert.deepEqual(p('Hostal Cuatro Vientos'), [0, 'aún no compra', '']);
  assert.deepEqual(p('Ópalo Roma'), [0, 'por distribuidor', ''], 'Daniel\'s accounts buy through the distributor');
});

test('follow-ups on time: of those that fell due in a month, the ones made by their date', () => {
  const D = modelo(DIR);
  assert.equal(aTiempo(D, ['José Luis'], '2026-11'), 50, 'due the 14th, made the 18th: late; due the 30th, made the 30th: on time; the one due the 26th is still open');
  assert.equal(aTiempo(D, ['José Luis'], '2026-12'), null); assert.equal(aTiempo(D, ['Carlos'], '2026-11'), null);
});

test('a rep\'s list on the phone', () => {
  const R = modelo(REP), d = segTel(R);
  assert.deepEqual(d.banda, [['Vencidas', '2', 'La más vieja: 20 días.', null, 'r'], ['Sin próxima fecha', '1', 'Cuentan para la regla del lunes.', null, 'a'], ['Seguimientos a tiempo en diciembre', 'Sin datos', 'Noviembre: 50%.', null, null]]);
  assert.deepEqual(d.filtros, [['Vencidas', 2, 'r'], ['Al día', 5, 'g'], ['Sin fecha', 1, 'a'], ['Principales', 1, 'n'], ['Todas', 8, 'n']]);
  assert.deepEqual(d.filas.map((f) => [f[0], f[3], f[4], f[5]]), [['Hotel Piedra Viva', '20 días', 'r', '#/cuentas/seguimiento/Hotel%20Piedra%20Viva'], ['Hostal Cuatro Vientos', '4 días', 'r', '#/cuentas/seguimiento/Hostal%20Cuatro%20Vientos']]);
  assert.equal(d.filas[0][2], 'Último contacto hace 15 días · próximo pedido ~$1,573,500', 'a rep is not told whose account it is');
  assert.deepEqual(d.aparte, ['Hoy tocan 4 cuentas más.', 'Están en Al día.', 'Verlas', '']);
  const t = segTel(R, { filtro: 'Al día' });
  assert.deepEqual(t.filas.map((f) => [f[0], f[3], f[4]]), [['La Mezcalera del Jardín', 'Hoy', 'a'], ['Vinoteca Salto', 'Hoy', 'a'], ['Rosa de Sal', 'Hoy', 'a'], ['Fonda Ámbar', 'Hoy', 'a'], ['Bar Mezquite', 'Jue 17', 'g']]);
  assert.equal(t.aparte, null);
  // Dirección sees the team's, with whose each one is; a long list shows its first thirty
  const D = modelo(DIR); for (let i = 0; i < 40; i++) D.seguimiento.push(fila(`Cuenta <${i}>`, 'Carlos', { estado: 'vencida', dias_vencido: 1, proximo: '2026-12-15' }));
  const g = segTel(D), todo = segTel(D, { todas: true });
  assert.deepEqual([g.filas.length, g.resto, todo.filas.length, todo.resto], [30, 'Ver las 15 restantes', 45, '']);
  assert.ok(g.filas[0][2].startsWith('José Luis · ') && g.filas[5][0] === 'Cuenta &lt;0&gt;');
  const html = seguimiento_tel(g)[1]; assert.ok(html.includes('Ver las 15 restantes') && html.includes('Cuenta &lt;0&gt;') && !html.includes('Cuenta <0>'));
  assert.equal(seguimiento_tel(SEG_TEL)[1], seguimiento_tel()[1]);
});

test('the card of an account', () => {
  const R = modelo(REP), f = fichaTel(R, 'Hotel Piedra Viva');
  assert.deepEqual([f.nombre, f.sub, f.registrar, f.tel], ['Hotel Piedra Viva', 'San Miguel · Mariana Ruiz, compras', true, '4155550100']);
  assert.deepEqual(f.etiquetas, [['Compra regular', 'n'], ['Copeo: Rosado', 'acc']], 'confirmed on its record, with the wine');
  assert.deepEqual(fichaTel(R, 'Rosa de Sal').etiquetas, [['Compra regular', 'n'], ['Copeo por confirmar', 'n']], 'only said in the notes'); assert.deepEqual(f.acciones, [['WhatsApp', 'wa'], ['Llamar', 'tel']]);
  assert.deepEqual(f.sigue, ['r', 'Vencido desde el 26 nov', 'Llevar muestras del Tempranillo Gran Reserva.']);
  assert.deepEqual(f.numeros[0], ['Venta 2026', '$300,000', '+22% contra 2025', 'g']); assert.deepEqual(f.numeros[3], ['Por cobrar', 'Al corriente', '', '']);
  assert.deepEqual([f.historial.length, f.historial_mas, f.historial[0][0]], [3, 'Ver los 5 registros', '30 nov · Visita · José Luis']);
  assert.deepEqual([fichaTel(R, 'Hotel Piedra Viva', { todo: true }).historial.length, fichaTel(R, 'Hotel Piedra Viva', { todo: true }).historial_mas], [5, '']);
  assert.deepEqual(f.directorio, [['Compras', 'Mariana Ruiz', '', ''], ['Teléfono', '415 555 0100', '', ''], ['Correo', 'Falta', '', 'a'], ['Encuesta', 'Le toca', 'La última, el 14 sep: contento', 'a']], 'a survey older than 90 days: it is due another');
  assert.deepEqual([f.editar, f.pie], [true, [['Enviar encuesta', 'mail']]]);
  assert.equal(f.guardado, null);
  assert.deepEqual(fichaTel(R, 'Hotel Piedra Viva', { guardado: true }).guardado, { texto: 'Contacto guardado. También quedó en tu hoja de Drive.', deshacer: false, fijo: true });
  assert.equal(fichaTel(R, 'Casa Olmo'), null, 'not his');
  // what a person typed is escaped; an account with nothing says what is missing
  const D = modelo(DIR), o = fichaTel(D, 'Casa Olmo');
  assert.equal(o.sub, 'CDMX · Raúl &lt;Peña&gt;, sommelier'); assert.equal(o.directorio[0][1], 'Raúl &lt;Peña&gt;');
  assert.ok(ficha_tel(o)[1].includes('Raúl &lt;Peña&gt;') && !ficha_tel(o)[1].includes('<Peña>'));
  const Z = modelo(DIR); Z.seguimiento.find((s) => s.cuenta === 'Casa Olmo').cuenta = 'casa olmo cdmx'; Z.seguimiento.find((s) => s.cuenta === 'casa olmo cdmx').cliente = 'Casa Olmo';
  assert.ok(fichaTel(Z, 'casa olmo cdmx').sub.endsWith(' · En Zoho: Casa Olmo') && segComp(Z, { elegida: 'casa olmo cdmx' }).ficha.sub.endsWith(' · En Zoho: Casa Olmo'), 'whose numbers they are, when Zoho knows the account by another name');
  const h = fichaTel(D, 'Hostal Cuatro Vientos');
  assert.deepEqual([h.sub, h.acciones, h.numeros, h.compra, h.directorio[1]], ['José Luis', [], [], null, ['Teléfono', 'Falta', '', 'a']]);
  assert.deepEqual(h.sigue, ['r', 'Vencido desde el 12 dic', 'Sin siguiente paso anotado.']);
  const l = fichaTel(D, 'Lone Star Vinos', { guardado: true });
  assert.deepEqual(l.sigue, ['a', 'Sin registro', 'Esta cuenta compra y no tiene contactos en el CRM.']); assert.equal(l.guardado.texto, 'Contacto guardado.', 'the house account has no sheet');
  assert.equal(ficha_tel(FICHA_TEL)[1], ficha_tel()[1]);
});

test('Seguimiento on the computer: the list, whose it is, and the card of the account chosen', () => {
  const D = modelo(DIR), d = segComp(D);
  assert.deepEqual(d.banda.map((b) => [b[0], b[1]]), [['Cuentas del equipo', '14'], ['Vencidas', '5'], ['Sin próxima fecha', '1'], ['En juego en las vencidas', '$1,573,500'], ['Seguimientos a tiempo', 'Sin datos']]);
  assert.deepEqual([d.personas, d.persona, d.filtro, d.elegida], [['Equipo', ...GENTE], 'Equipo', 'Vencidas', 'Hotel Piedra Viva']);
  assert.deepEqual(d.filas.map((f) => [f.k, f.persona, f.estado, f.sel]), [['Hotel Piedra Viva', 'José Luis', ['Vencida 20 días', 'r'], true], ['Ópalo Polanco', 'Daniel', ['Vencida 15 días', 'r'], false],
    ['Ópalo Condesa', 'Daniel', ['Vencida 13 días', 'r'], false], ['Ópalo Roma', 'Daniel', ['Vencida 11 días', 'r'], false], ['Hostal Cuatro Vientos', 'José Luis', ['Vencida 4 días', 'r'], false]]);
  assert.deepEqual([d.filas[0].ultimo, d.filas[0].pedido, d.filas[1].pedido], ['hace 15 días · Visita', ['~$1,573,500', 'ya le tocaba', 'a'], ['', 'por distribuidor', '']]);
  assert.deepEqual([d.ficha.antes, d.ficha.nombre, d.ficha.sub, d.ficha.enlaces, d.ficha.registrar, d.tel, d.de], ['José Luis · San Miguel', 'Hotel Piedra Viva', 'Mariana Ruiz, compras · 415 555 0100', ['Hacerle una tarea a José Luis'], true, '4155550100', 'José Luis']);
  // one person; a row chosen that is not in the list in view; none chosen
  const c = segComp(D, { persona: 'Carlos', filtro: 'Todas', elegida: 'Norvin' });
  assert.deepEqual([c.banda[0].slice(0, 3), c.persona, c.filas.map((f) => [f.k, f.sel]), c.ficha.nombre], [['Cuentas de Carlos', '2', '2 ya compran.'], 'Carlos', [['Norvin', true], ['Casa Olmo', false]], 'Norvin']);
  assert.equal(segComp(D, { elegida: 'Bar Mezquite' }).ficha.nombre, 'Bar Mezquite'); assert.equal(segComp(D, { elegida: 'Bar Mezquite' }).filas.some((f) => f.sel), false);
  const n = segComp(D, { elegida: null }); assert.deepEqual([n.ficha, n.elegida], [null, '']); assert.ok(seguimiento_comp(n).includes('Ninguna cuenta elegida'));
  assert.ok(seguimiento_comp(segComp(D, { persona: 'Carlos' })).includes('No hay cuentas en esta lista.'));
  // the house account: its name on the screens, no sheet, and nobody to hand a task to
  const p = segComp(D, { filtro: 'Principales' });
  assert.deepEqual(p.filas.map((f) => [f.k, f.persona, f.estado]), [['Lone Star Vinos', 'Tito · casa', ['Sin registro', 'a']], ['Hotel Piedra Viva', 'José Luis', ['Vencida 20 días', 'r']], ['Casa Olmo', 'Carlos', ['Dom 20', 'g']]]);
  assert.deepEqual([p.ficha.antes, p.ficha.enlaces, segComp(D, { filtro: 'Principales', guardado: true }).ficha.guardado], ['Tito · casa · Austin', [], 'Contacto guardado.']);
  assert.equal(segComp(D, { guardado: true }).ficha.guardado, 'Contacto guardado. También quedó en la hoja de Drive de José Luis.');
  // a rep: his accounts only, nobody to choose
  const r = segComp(modelo(REP));
  assert.deepEqual([r.banda[0].slice(0, 3), r.personas, r.filas.length, r.ficha.enlaces], [['Tus cuentas', '8', '5 ya compran.'], [], 2, []]);
  const html = seguimiento_comp(d); assert.ok(html.includes('data-k="Ópalo Polanco"') && html.includes('Hacerle una tarea a José Luis'));
  assert.equal(seguimiento_comp(SEG_COMP), seguimiento_comp());
});

test('what the plus offers: the accounts due today to a rep, the last ones opened to Dirección, and a search', () => {
  const R = modelo(REP), D = modelo(DIR), r = menuRegistrar(R);
  assert.deepEqual([r.rotulo, r.otras], ['Te tocan hoy', [['plus', 'Cliente o prospecto nuevo', 'Un lugar que vas a trabajar tú', false, '#/cuentas/directorio/+cuenta_nueva'],
    ['users', 'Lead nuevo', 'Alguien que preguntó por vino y todavía no es cuenta', false, '#/prospectos/leads/+lead_nuevo']]]);      // José Luis holds leads in Pulso, so he may add one
  assert.deepEqual(menuRegistrar(modelo({ ...REP, persona: 'Daniel', nombre: 'Daniel' })).otras.map((o) => o[1]), ['Cliente o prospecto nuevo'], 'Daniel holds none: Dirección adds his');
  assert.deepEqual(r.cuentas, [['La Mezcalera del Jardín', 'Confirmar fecha de la cata con el equipo de piso.', '#/cuentas/seguimiento/La%20Mezcalera%20del%20Jard%C3%ADn/+contacto'],
    ['Vinoteca Salto', 'Ofrecer el resurtido antes de Navidad.', '#/cuentas/seguimiento/Vinoteca%20Salto/+contacto'], ['Rosa de Sal', 'Agradecer el pedido y ofrecer la capacitación de enero.', '#/cuentas/seguimiento/Rosa%20de%20Sal/+contacto']]);
  const d = menuRegistrar(D, '', ['Norvin', 'No existe', 'Hotel Piedra Viva']);
  assert.deepEqual([d.rotulo, d.cuentas.map((c) => c.slice(0, 2)), d.otras.map((o) => [o[1], o[4]])], ['Las últimas que abriste', [['Norvin', 'Carlos · toca el 19 dic'], ['Hotel Piedra Viva', 'José Luis · seguimiento vencido hace 20 días']], [['Tarea para alguien del equipo', '#/tareas/+tarea'], ['Cliente o prospecto nuevo', '#/cuentas/directorio/+cuenta_nueva'], ['Lead nuevo', '#/prospectos/leads/+lead_nuevo']]]);
  assert.deepEqual([menuRegistrar(D).rotulo, menuRegistrar(D).cuentas.length], ['Las más atrasadas', 3], 'with nothing opened yet');
  const b = menuRegistrar(D, 'ÓPA'); assert.deepEqual([b.rotulo, b.busca, b.cuentas.map((c) => c[0])], ['Cuentas', 'ÓPA', ['Ópalo Polanco', 'Ópalo Condesa', 'Ópalo Roma', 'Ópalo Coyoacán']]);
  const x = menuRegistrar(R, '<opa>'); assert.deepEqual([x.rotulo, x.cuentas, x.vacio, x.busca], ['', [], 'Ninguna cuenta con ese nombre.', '&lt;opa&gt;'], 'a rep finds only his own');
  const T = modelo(REP); for (const s of T.seguimiento) if (s.proximo === HOY) s.proximo = '2026-12-18';
  assert.deepEqual([menuRegistrar(T).rotulo, menuRegistrar(T).cuentas.map((c) => c[0])], ['Las más atrasadas', ['Hotel Piedra Viva', 'Hostal Cuatro Vientos']], 'nothing due today: the most overdue ones');
  for (const pinta of [registrar_menu_tel, (m) => ['', registrar_menu_comp({ ...m, derecha: 24 })]]) { const h = pinta({ ...x, bajo: 120 })[1]; assert.ok(h.includes('Ninguna cuenta con ese nombre.') && h.includes('value="&lt;opa&gt;"') && h.includes('Cliente o prospecto nuevo')); }
  assert.ok(registrar_menu_tel({ ...d, bajo: 60 })[1].includes('data-ir="#/tareas/+tarea"'));
});

test('Registrar contacto: what it starts with, what it asks for and what it saves', () => {
  const R = modelo(REP), D = modelo(DIR), F = FORMAS.contacto, ctx = { arg: 'Hotel%20Piedra%20Viva', hora: '11:40' };
  const fo = abreForma(F, 'contacto', R, ctx), v = fo.v, arma = (M, c, w) => F.arma(M, c, w);
  assert.deepEqual([v.persona, v.cuenta, v.fecha, v.medio, v.quedo, v.proximo, v.pausa], ['José Luis', 'Hotel Piedra Viva', HOY, 'Visita', '', '', 'No'], 'the way he usually makes contact, to start from');
  assert.deepEqual(falta(arma(R, ctx, v), v, F, R, ctx), { nota: 'Elige cómo quedó o escribe qué pasó.' }, 'the outcome or a note; the next date is not forced');
  const cuerpo = (w, M = R, c = ctx) => F.guarda({ ...v, ...w }, M, c);
  assert.deepEqual(cuerpo({ quedo: 'Hizo pedido', nota: ' 2 cajas de Rosado. ', proximo: 'En una semana', sigue: ' Confirmar entrega ' }), ['actividad', { persona: 'José Luis', cuenta: 'Hotel Piedra Viva', fecha: HOY, medio: 'Presencial', actividad: 'Seguimiento',
    resultado: 'Hizo pedido. 2 cajas de Rosado.', siguiente_paso: 'Confirmar entrega', proximo: '2026-12-23', etapa: '', minutos: '', botellas_mes: '', pausa: '' }]);
  assert.deepEqual([cuerpo({ nota: 'Solo nota' })[1].resultado, cuerpo({ quedo: 'No contestó' })[1].resultado], ['Solo nota', 'No contestó']);
  assert.deepEqual(['Mañana', 'Viernes 18', 'En dos semanas'].map((p) => cuerpo({ quedo: 'x', proximo: p })[1].proximo), ['2026-12-17', '2026-12-18', '2026-12-30']);
  assert.deepEqual(falta(arma(R, ctx, { ...v, quedo: 'x', proximo: 'Otra fecha' }), { ...v, quedo: 'x', proximo: 'Otra fecha' }, F, R, ctx), { proximo_f: 'Elige la fecha.' });
  assert.equal(cuerpo({ quedo: 'x', proximo: 'Otra fecha', proximo_f: '2027-01-08' })[1].proximo, '2027-01-08');
  const c = cuerpo({ quedo: 'No por ahora', proximo: 'Cerrar la cuenta', sigue: 'cambió de dueño' })[1]; assert.deepEqual([c.siguiente_paso, c.proximo], ['Cerrado: cambió de dueño', '']);
  assert.equal(cuerpo({ quedo: 'x', proximo: 'Cerrar la cuenta' })[1].siguiente_paso, 'Cerrado');
  const m = cuerpo({ quedo: 'x', medio: 'WhatsApp', etapa: 'Catalogado', botellas: '24', minutos: '15', pausa: 'Sí, hasta que paguen', actividad: 'Cobranza' })[1];
  assert.deepEqual([m.medio, m.etapa, m.botellas_mes, m.minutos, m.pausa, m.actividad], ['WhatsApp', 'Catalogado', '24', '15', 'si', 'Cobranza']);
  // an account whose shipments are paused starts saying so; "No" lifts the pause, and leaving it alone changes nothing
  const P = modelo(REP); P.seguimiento[0].pausa = true; const vp = abreForma(F, 'contacto', P, ctx).v;
  assert.deepEqual([vp.pausa, F.guarda({ ...vp, quedo: 'x' }, P, ctx)[1].pausa, F.guarda({ ...vp, quedo: 'x', pausa: 'No' }, P, ctx)[1].pausa], ['Sí, hasta que paguen', '', 'no']);
  // Dirección registers in the name of whoever carries the account; the house account by its name, and it has no sheet
  const cd = { arg: 'Casa%20Olmo', hora: '09:05' }, vd = abreForma(F, 'contacto', D, cd).v;
  assert.equal(vd.persona, 'Carlos'); assert.equal(F.guarda({ ...vd, quedo: 'x' }, D, cd)[1].persona, 'Carlos');
  const cl = { arg: 'Lone%20Star%20Vinos' }, vl = abreForma(F, 'contacto', D, cl).v;
  assert.deepEqual([vl.persona, F.guarda({ ...vl, quedo: 'x' }, D, cl)[1].persona, F.guarda({ ...vl, quedo: 'x' }, D, cl)[1].cuenta], ['Tito · casa', 'Tito', 'Lone Star Vinos']);
  assert.ok(panelComp(arma(D, cl, vl), vl).includes('La cuenta de la casa no lleva hoja de Drive: queda en Spark.') && panelComp(arma(D, cd, vd), vd).includes('También queda en la hoja de Drive de Carlos.'));
  assert.deepEqual([enHoja(R, 'José Luis', false), enHoja(D, 'Daniel', true), enHoja(D, 'Tito', true)], ['También queda en tu hoja de Drive.', 'También quedó en la hoja de Drive de Daniel.', '']);
  // with no account given it asks for one of the list
  const s0 = abreForma(F, 'contacto', R, {}).v, f0 = arma(R, {}, s0);
  assert.ok(f0.campos.some((x) => x.k === 'cuenta' && x.tipo === 'buscar' && x.lista.includes('Rosa de Sal') && !x.lista.includes('Casa Olmo')));
  assert.deepEqual(falta(f0, { ...s0, quedo: 'x' }, F, R, {}), { cuenta: 'Falta este dato.' });
  assert.deepEqual(falta(f0, { ...s0, quedo: 'x', cuenta: 'Otra que no está' }, F, R, {}), { cuenta: 'Elige una cuenta de la lista. Si es nueva, dala de alta primero.' });
  assert.deepEqual(falta(f0, { ...s0, quedo: 'x', cuenta: 'rosa de sal' }, F, R, {}), {});
  // the form as it is drawn: what was typed is escaped, the day of the contact in words, the estimate by how it was made
  const w = { ...v, nota: 'Vi a <Mariana>', sigue: '"Llamar"', mas: true, cambia: true, fecha: '2026-12-15', medio: 'Llamada' }, h = hojaTel(arma(R, ctx, w), w);
  assert.ok(h.includes('Vi a &lt;Mariana&gt;</textarea>') && h.includes('value="&quot;Llamar&quot;"') && h.includes('Martes 15 de diciembre') && h.includes('Spark pone 10 min por una llamada.') && h.includes('Menos detalles'));
  assert.ok(hojaTel(arma(R, ctx, v), v).includes('Hoy, 11:40') && !hojaTel(arma(R, ctx, v), v).includes('A nombre de') && panelComp(arma(D, cd, vd), vd).includes('A nombre de'));
  assert.ok(hojaTel(arma(R, ctx, v), v, { _: 'red' }).includes('Sin conexión. No se guardó.') && hojaTel(arma(R, ctx, v), v, { _: 'red' }).includes('Reintentar') && hojaTel(arma(R, ctx, v), v, { _: 'Algo <raro>' }).includes('Algo &lt;raro&gt;'));
});

test('prospección vs servicio: by the activity registered, internal work left out', () => {
  const k = (persona, actividad, fecha = '2026-12-10') => ({ persona, actividad, fecha, cuenta: 'x' });
  const D = { hoy: '2026-12-17', yo: { admin: true }, contactos: [k('Carlos', 'Prospección'), k('Carlos', 'PROSPECCIÓN'), k('Carlos', 'Seguimiento'), k('Carlos', 'Cobranza'),
    k('Carlos', 'Administrativo'), k('Carlos', 'Junta interna'), k('Carlos', ''), k('Carlos', 'Prospección', '2026-11-30'), k('José Luis', 'Seguimiento')] };
  assert.deepEqual(mezclaDe(D, ['Carlos'], '2026-12'), { n: 4, pn: 2, sn: 2, p: 50 });
  const m = mezcla(D, '', true);
  assert.deepEqual(m.filas.map((f) => [f.quien, f.p, f.s, f.n]), [['Equipo', 40, 60, '5 contactos'], ['José Luis', 0, 100, '1 contacto'], ['Carlos', 50, 50, '4 contactos']]);
  assert.equal(m.nota, 'Contactos del CRM según la actividad registrada. Noviembre: 100% prospección.');
});

test('clients in the last 90 days: reorder rate, new and lost, by who took the latest order', () => {
  const o = (cliente, vendedor, fecha) => ({ cliente, vendedor, fecha, total: 1000 });
  const D = { hoy: '2026-12-17', ordenes: [o('A', 'Carlos', '2026-08-01'), o('A', 'Carlos', '2026-11-01'), o('B', 'Carlos', '2026-08-15'), o('C', 'Carlos', '2026-12-01'),
    o('D', 'José Luis', '2026-08-20'), o('Carlos Tapia', 'Carlos', '2026-08-01'), o('Público en general', 'Carlos', '2026-08-02'), o('Público en general', 'Carlos', '2026-12-02')] };
  assert.deepEqual(clientesDe(D, ['Carlos']), { base: 2, volvieron: 1, rec: 50, nuevos: 1, perdidos: 1, neto: 0 });
  assert.deepEqual(clientesDe(D, ['José Luis']), { base: 1, volvieron: 0, rec: 0, nuevos: 0, perdidos: 1, neto: -1 });
  assert.equal(clientesDe(D, ['Daniel']).rec, null);
});
