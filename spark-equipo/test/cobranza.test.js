import test from 'node:test';
import assert from 'node:assert/strict';
import { modelo, REP, DIR } from './modelo.js';
import { libro, clienteDe, cobTel, cobFichaTel, cobComp } from '../public/n/cobranza.js';
import { cobranza_tel, cobro_ficha_tel, cobranza_comp, COBRANZA_TEL, COBRO_FICHA_TEL, COBRANZA_COMP } from '../public/n/kit/fw.js';
import { FORMAS } from '../public/n/formas.js';
import { falta, abreForma } from '../public/n/forma.js';

// Cobranza on real data: what each client owes, what was done to collect it and what was promised, on the invented model.
test('the book: by client, the oldest invoice first; what the books have to reconcile is kept apart', () => {
  const D = modelo(DIR), B = libro(D);
  assert.deepEqual(B.L.map((g) => [g.cliente, g.vendedor, g.saldo, g.dias, g.sinGestion]), [['Norvin', 'Carlos', 135900, 140, 31], ['Bar Mezquite', 'José Luis', 21500, 97, 44], ['La Barra de Ana', 'José Luis', 16200, 95, 2],
    ['Hostal Cuatro Vientos', 'José Luis', 12400, 91, null], ['Rosa de Sal', 'José Luis', 9000, 12, null]]);
  assert.deepEqual(B.conciliar.map((g) => [g.cliente, g.saldo]), [['Público en general', 41900]]);
  assert.deepEqual(B.L.map((g) => g.promesa && [g.promesa.fecha, g.promesa.monto, g.promesa.vencida, g.promesa.delMes]), [['2027-01-15', 50000, false, false], null, ['2026-12-19', 16200, false, true], null, null],
    'a promise with no amount is for the whole balance');
  assert.equal(B.gestionesMes, 1);
  assert.deepEqual(libro(D, 'Carlos').L.map((g) => g.cliente), ['Norvin']);
  assert.deepEqual(libro(modelo(REP)).L.map((g) => g.cliente), ['Bar Mezquite', 'La Barra de Ana', 'Hostal Cuatro Vientos', 'Rosa de Sal'], 'a rep: his clients only');
  assert.equal(clienteDe(modelo(REP), 'norvin'), null); assert.equal(clienteDe(D, 'NORVIN').cliente, 'Norvin'); assert.equal(clienteDe(D, 'público en general').saldo, 41900);
  // a promise whose day has gone by is said so, and is no longer expected
  const V = modelo(DIR); V.cobranza.gestiones.find((g) => g.cliente === 'La Barra de Ana').promesa = '2026-12-10';
  assert.deepEqual([libro(V).L[2].promesa.vencida, cobComp(V).banda[2][1], cobComp(V).filas[2].pronostico], [true, '$0', 'Era para el 10 dic']);
});

test('a rep\'s Cobranza on the phone', () => {
  const R = modelo(REP), d = cobTel(R);
  assert.deepEqual(d.hero, ['Por cobrar de tus cuentas', '$59,100', '4 facturas de 4 clientes']);
  assert.deepEqual(d.banda, [['Vencido de más de 90 días', '$50,100', '85% de tu saldo, en 3 clientes.', 'r'], ['Prometido', '$16,200', '1 cliente dijo cuándo paga.', null]]);
  assert.deepEqual(d.urgente, ['Sin gestión en 30 días', [['Bar Mezquite', '$21,500 en 1 factura de 97 días. Sin promesa de pago.', '44 días', '#/cuentas/cobranza/Bar%20Mezquite'],
    ['Hostal Cuatro Vientos', '$12,400 en 1 factura de 91 días. Sin promesa de pago.', 'Sin gestión', '#/cuentas/cobranza/Hostal%20Cuatro%20Vientos']], 2, '']);
  assert.deepEqual(d.filtros, [['Más de 90 días', 3, 'r'], ['61 a 90', 0, 'a'], ['31 a 60', 0, 'n'], ['Todas', 4, 'n'], ['Por conciliar', 1, 'n']]);
  assert.deepEqual(d.filas.map((f) => f.slice(0, 6)), [['Bar Mezquite', '$21,500', '1 factura', '97 días', 'r', 'Última gestión hace 44 días · sin promesa'],
    ['La Barra de Ana', '$16,200', '1 factura', '95 días', 'r', 'Última gestión hace 2 días · paga el 19 de diciembre'], ['Hostal Cuatro Vientos', '$12,400', '1 factura', '91 días', 'r', 'Sin gestión · sin promesa']]);
  assert.deepEqual(d.edades, { total: '$59,100', filas: [['Hasta 30 días', 9000], ['31 a 60', 0], ['61 a 90', 0], ['Más de 90', 50100]], tope: 50100 });
  const t = cobTel(R, { filtro: 'Todas' }); assert.deepEqual(t.filas[3].slice(0, 5), ['Rosa de Sal', '$9,000', '1 factura', '12 días', 'n']);
  const c = cobTel(R, { filtro: 'Por conciliar' }); assert.deepEqual([c.filas.map((f) => f[0]), c.nota.startsWith('Facturas a "Público en general"')], [['Público en general'], true]);
  assert.equal(cobTel(R, { filtro: 'No existe' }).filtro, 'Más de 90 días');
  // nothing owed
  const N = modelo(REP); N.cobranza.facturas = [];
  const v = cobTel(N); assert.deepEqual([v.hero[1], v.hero[2], v.urgente[1], v.filtro, v.filas, v.vacio], ['$0', 'Nadie debe nada.', [], 'Todas', [], 'Nadie debe nada.']);
  assert.ok(cobranza_tel(v)[1].includes('Nadie debe nada.') && !cobranza_tel(v)[1].includes('Sin gestión en 30 días'));
  assert.ok(cobranza_tel(d)[1].includes('data-ir="#/cuentas/cobranza/Bar%20Mezquite"'));
  assert.equal(cobranza_tel(COBRANZA_TEL)[1], cobranza_tel()[1]);
});

test('what one client owes: its invoices, what was done and what it promised', () => {
  const R = modelo(REP), f = cobFichaTel(R, 'bar mezquite');
  assert.deepEqual([f.nombre, f.antes, f.etiquetas, f.acciones], ['Bar Mezquite', 'Cobranza', [['Más de 90 días', 'r'], ['Sin gestión hace 44 días', 'r']], []]);
  assert.deepEqual(f.numeros, [['Saldo', '$21,500', '1 factura', 'r'], ['Promete', 'Sin promesa', '', ''], ['Compró en 2026', '$194,600', 'última factura el 1 de agosto', '']]);
  assert.deepEqual(f.facturas, [['F-21500 · 1 ago', '$21,500', '97 días', 'r']]);
  assert.deepEqual(f.gestiones, [['2 nov (José Luis):', 'Pagan cuando cierre el mes; cambiaron de &lt;dueño&gt;.']]);
  assert.deepEqual([f.enlace, f.ir], ['Abrir la ficha de la cuenta', '#/cuentas/seguimiento/Bar%20Mezquite']);
  assert.equal(cobFichaTel(R, 'Norvin'), null);
  const D = modelo(DIR), n = cobFichaTel(D, 'Norvin');
  assert.deepEqual([n.antes, n.numeros[1], n.gestiones[0]], ['Cobranza · Carlos', ['Promete', '$50,000', 'el 15 de enero', ''], ['15 nov (Carlos):', 'Pago parcial en enero, piden quitar recargos. Prometió pagar el 15 ene: $50,000.']]);
  const o = cobFichaTel(D, 'Rosa de Sal'); assert.deepEqual([o.etiquetas, o.facturas[0].slice(1)], [[['Sin gestión', 'n']], ['$9,000', '12 días', '']]);
  const h = cobro_ficha_tel(f)[1]; assert.ok(h.includes('cambiaron de &lt;dueño&gt;') && h.includes('data-ir="#/cuentas/seguimiento/Bar%20Mezquite"') && !h.includes('>WhatsApp<'));
  assert.equal(cobro_ficha_tel(COBRO_FICHA_TEL)[1], cobro_ficha_tel()[1]);
});

test('Cobranza on the computer: the band, who needs a call, the list and the card', () => {
  const D = modelo(DIR), d = cobComp(D);
  assert.deepEqual(d.banda, [['Por cobrar', '$195,000', '5 facturas de 5 clientes.', null], ['Vencido de más de 90 días', '$186,000', '95% del saldo, en 4 clientes.', 'r'],
    ['Se espera cobrar en diciembre', '$16,200', 'Según lo que prometió cada cliente. Gestiones del mes: 1.', null]]);
  assert.deepEqual(d.edades, [['Hasta 30 días', 5, '$9,000', false], ['31 a 60', 0, '$0', false], ['61 a 90', 0, '$0', false], ['Más de 90', 100, '$186,000', true]]);
  assert.deepEqual(d.urgente[1].map((u) => [u[0], u[2], u[4]]), [['Norvin · Carlos', '31 días', '#/cuentas/cobranza/Norvin'], ['Bar Mezquite · José Luis', '44 días', '#/cuentas/cobranza/Bar%20Mezquite'],
    ['Hostal Cuatro Vientos · José Luis', 'Sin gestión', '#/cuentas/cobranza/Hostal%20Cuatro%20Vientos']]);
  assert.deepEqual(d.filas.map((f) => [f.k, f.persona, f.facturas, f.saldo, f.vieja, f.gestion, f.pronostico, f.sel]), [['Norvin', 'Carlos', '1', '$135,900', ['140 días', 'r'], 'Hace 31 días. Pago parcial en enero, piden quitar recargos.', '$50,000 en ene', true],
    ['Bar Mezquite', 'José Luis', '1', '$21,500', ['97 días', 'r'], 'Hace 44 días. Pagan cuando cierre el mes; cambiaron de &lt;dueño&gt;.', 'Sin promesa', false],
    ['La Barra de Ana', 'José Luis', '1', '$16,200', ['95 días', 'r'], 'Hace 2 días. Paga con transferencia.', '$16,200', false], ['Hostal Cuatro Vientos', 'José Luis', '1', '$12,400', ['91 días', 'r'], 'Sin gestión', 'Sin promesa', false]]);
  assert.deepEqual([d.ficha.antes, d.ficha.nombre, d.ficha.numeros, d.ficha.facturas, d.ficha.enlaces, d.elegida, d.irCuenta], ['Carlos', 'Norvin', [['Saldo', '$135,900', '', 'r'], ['Promete', '$50,000', 'el 15 de enero', ''], ['Compró 2026', '$816,300', '', '']],
    [['F-135900 · 1 ago', '$135,900 · 140 días']], ['Abrir la ficha de la cuenta'], 'Norvin', '#/cuentas/seguimiento/Norvin']);
  const j = cobComp(D, { persona: 'José Luis', filtro: 'Todas', elegida: 'rosa de sal' });
  assert.deepEqual([j.banda[0][1], j.persona, j.filas.length, j.ficha.nombre, j.filas[3].sel, j.urgente[1][0][0]], ['$59,100', 'José Luis', 4, 'Rosa de Sal', true, 'Bar Mezquite']);
  assert.deepEqual([cobComp(D, { elegida: null }).ficha, cobComp(D, { persona: 'Daniel' }).vacio, cobComp(D, { persona: 'Daniel' }).filtro], [null, 'Nadie debe nada.', 'Todas']);
  assert.ok(cobranza_comp(cobComp(D, { elegida: null })).includes('Ningún cliente elegido') && cobranza_comp(cobComp(D, { persona: 'Daniel' })).includes('Nadie debe nada.'));
  const r = cobComp(modelo(REP)); assert.deepEqual([r.personas, r.banda[0][1], r.urgente[1].map((u) => u[0])], [null, '$59,100', ['Bar Mezquite', 'Hostal Cuatro Vientos']]);
  // many who need a call: the three that owe the most, and a line about the rest
  // what the collection file says of a client goes with what it owes when Spark has no follow-up of its own; and a card with no promise says so in small
  const N = modelo(DIR); N.cobranza.facturas.find((f) => f.cliente === 'Hostal Cuatro Vientos').comentario = 'Pagado 13 nov <falta comprobante>';
  const n = cobComp(N, { elegida: 'hostal cuatro vientos' });
  assert.ok(n.urgente[1].some((u) => u[1] === '$12,400 en 1 factura de 91 días. Nota de cobranza: Pagado 13 nov &lt;falta comprobante&gt;.') && !n.urgente[1].some((u) => /Bar Mezquite/.test(u[0]) && /Nota/.test(u[1])));
  assert.deepEqual(n.ficha.numeros[1], ['Promete', '—', 'Sin promesa', '']);
  const M = modelo(DIR); for (let i = 0; i < 5; i++) M.cobranza.facturas.push({ fecha: '2026-06-01', vence: '2026-07-01', factura: `X-${i}`, cliente: `Deudor ${i}`, saldo: 1000 + i, vendedor: 'Carlos', pronostico: 0, comentario: '', dias: 168, conciliar: false });
  const u = cobComp(M).urgente; assert.deepEqual([u[1].length, u[2], u[3]], [3, 8, 'Son los 3 que más deben. Los otros 5 están en la lista.']);
  assert.ok(cobranza_comp(cobComp(M)).includes('Los otros 5 están en la lista.') && cobranza_comp(d).includes('data-k="Bar Mezquite"') && cobranza_comp(d).includes('Pronóstico dic'));
  assert.equal(cobranza_comp(COBRANZA_COMP), cobranza_comp());
});

test('a collection follow-up: what it asks for and what it saves', () => {
  const R = modelo(REP), F = FORMAS.cobro, ctx = { arg: 'Bar%20Mezquite' }, v = abreForma(F, 'cobro', R, ctx).v, f = F.arma(R, ctx, v);
  assert.deepEqual([f.titulo, f.sub, f.campos.map((c) => [c.k, !!c.opc])], ['Bar Mezquite', 'Saldo $21,500 en 1 factura. La más antigua venció hace 97 días.', [['nota', false], ['promesa', true], ['monto', true]]]);
  assert.deepEqual(falta(f, v, F, R, ctx), { nota: 'Falta este dato.' });
  assert.deepEqual(F.guarda({ nota: ' Paga el viernes ', promesa: '2026-12-18', monto: '$10,500.50' }, R, ctx), ['cobros', { cliente: 'Bar Mezquite', nota: 'Paga el viernes', promesa: '2026-12-18', monto: 10500.5 }]);
  assert.deepEqual(F.guarda({ nota: 'x', promesa: '', monto: '' }, R, ctx)[1], { cliente: 'Bar Mezquite', nota: 'x', promesa: '', monto: '' });
  assert.deepEqual(falta(F.arma(R, { arg: 'Nadie' }, v), { ...v, nota: 'x' }, F, R, { arg: 'Nadie' }), { nota: 'Ese cliente ya no debe nada.' });
});
