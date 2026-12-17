import test from 'node:test';
import assert from 'node:assert/strict';
import { modelo, REP, DIR } from './modelo.js';
import { comovaComp, comovaTel } from '../public/n/comova.js';
import { comova_comp, comova_tel, COMOVA_COMP, COMOVA_TEL } from '../public/n/kit/fw.js';

// Cuentas, "Cómo va cada una" on real data: each client this year against last year, who moved, and where the accounts stand.
test('the team\'s clients on the computer: the band, who moved, the funnel and the year against the year', () => {
  const D = modelo(DIR), d = comovaComp(D);
  assert.deepEqual(d.banda.map((b) => [b.l, b.v, b.de, b.tono]), [['Venta 2026 de las cuentas', '$3,412,900', '', 'g'], ['Clientes activos', '7', 'de 8', null], ['Clientes nuevos en 2026', '4', '', null],
    ['Pedido promedio', '$65,642', '', null], ['Sirven por copa', '1', '', null]]);
  assert.equal(d.banda[0].t, '+28% contra 2025 a la misma fecha ($2,676,000). Todo 2025: $2,676,000.');
  assert.deepEqual([d.banda[2].t, d.banda[2].barras, d.banda[2].que], ['3 ya volvieron a pedir (75%). Diciembre: 1 (Fonda Ámbar).', [0, 0, 0, 0, 0, 0, 0, 1, 0, 2, 0, 1], 'Clientes nuevos por mes en 2026']);
  assert.equal(d.banda[4].t, 'Confirmadas en su ficha. 1 por confirmar: lo dicen las notas.');
  assert.deepEqual(d.perdidas, ['Pérdidas críticas', [['Bar Mezquite · José Luis', '$300,000 a $194,600. Inactivo: 137 días sin pedir.', '−$105,400', '#/cuentas/seguimiento/Bar%20Mezquite']], 1, 'Ningún cliente ha bajado $30,000 o más contra el año pasado.']);
  assert.deepEqual(d.ganancias[1].map((g) => [g[0], g[2]]), [['Lone Star Vinos · la casa', '+$412,000'], ['Fonda Ámbar · José Luis', '+$280,000'], ['Casa Olmo · Carlos', '+$200,000']]);
  assert.deepEqual(d.embudo.etapas.map((e) => [e[0], e[1], e[4]]), [['Contacto inicial', '2', 'Estimado al año si llegan a comprar.'], ['En proceso', '1', 'Estimado al año si llegan a comprar.'], ['Catalogado', '3', 'Vendido en 2026.'], ['Compra regular', '6', 'Vendido en 2026.']]);
  assert.deepEqual([d.embudo.sin, d.embudo.ganar, d.embudo.etapas[3][2], d.embudo.etapas[3][3]], ['2 sin etapa', ['Por ganar: $900,000 al año', 'en 3 cuentas que todavía no compran regular.', 'Abrir Lo que viene', '#/ventas/viene'], '$2,806,300', 100],
    'what does not buy yet is worth what the account in the middle of the book buys from us ($300,000 of 260, 280, 300, 412 and 900 thousand)');
  assert.deepEqual(d.filtros, [['Todas', 8, 'n'], ['Ya les tocaba', 1, 'a'], ['Al corriente', 6, 'g'], ['Inactivas', 1, 'n'], ['Con copeo', 2, 'n']]);
  assert.deepEqual(d.filas.map((f) => [f.k, f.persona, f.pasado, f.actual, f.dif, f.cada, f.ritmo, f.copeo]), [['Casa Olmo', 'Carlos', '$700,000', '$900,000', ['+$200,000 · +29%', 'g'], '30 días', ['Al corriente', 'g'], ''],
    ['Norvin', 'Carlos', '$900,000', '$816,300', ['−$83,700 · −9%', 'r'], '40 días', ['Al corriente', 'g'], ''], ['Lone Star Vinos', 'Tito · casa', '$0', '$412,000', ['+$412,000 · nuevo', 'g'], '—', ['Nuevo', 'acc'], ''],
    ['Hotel Piedra Viva', 'José Luis', '$246,000', '$300,000', ['+$54,000 · +22%', 'g'], '25 días', ['Al corriente', 'g'], 'Rosado'], ['Fonda Ámbar', 'José Luis', '$0', '$280,000', ['+$280,000 · nuevo', 'g'], '30 días', ['Nuevo', 'acc'], ''],
    ['Rosa de Sal', 'José Luis', '$290,000', '$260,000', ['−$30,000 · −10%', 'r'], '20 días', ['Al corriente', 'g'], 'por confirmar'], ['Vinoteca Salto', 'José Luis', '$240,000', '$250,000', ['+$10,000 · +4%', 'g'], '45 días', ['Ya le tocaba', 'a'], ''],
    ['Bar Mezquite', 'José Luis', '$300,000', '$194,600', ['−$105,400 · −35%', 'r'], '—', ['Inactivo', 'n'], '']]);
  assert.deepEqual([d.filas[0].ir, d.filas[2].ir, d.filas[7].ultimo, d.resto], ['#/cuentas/seguimiento/Casa%20Olmo', '', '1 ago', ''], 'a client with an account in the CRM leads to its card');
  const c = comovaComp(D, { persona: 'Carlos', filtro: 'Con copeo' });
  assert.deepEqual([c.banda[0].v, c.persona, c.filtro, c.filas, c.vacio, c.perdidas[1], c.ganancias[1][0][0]], ['$1,716,300', 'Carlos', 'Con copeo', [], 'Ningún cliente en esta lista.', [], 'Casa Olmo'], 'one person: no name after the client');
  const h = comova_comp(c); assert.ok(h.includes('Ningún cliente ha bajado $30,000 o más contra el año pasado.') && h.includes('Ningún cliente en esta lista.'));
  // a long book shows its first twelve and offers the rest
  const M = modelo(DIR); for (let i = 0; i < 20; i++) M.clientes.push({ cliente: `Cliente <${i}>`, vendedor: 'Carlos', antepasado: 0, pasado: 100, pasado_mp: 100, actual: 100 + i, cambio_pct: i, ultima_factura: '2026-12-01', pedidos_12m: 1, cada_dias: null, dias_sin_pedir: 15, ritmo: 'Al corriente' });
  assert.deepEqual([comovaComp(M).filas.length, comovaComp(M).resto, comovaComp(M, { todas: true }).filas.length, comovaComp(M, { todas: true }).resto], [12, 'Ver las 28', 28, '']);
  assert.ok(comova_comp(comovaComp(M, { todas: true })).includes('Cliente &lt;0&gt;') && comova_comp(d).includes('data-ir="#/cuentas/seguimiento/Casa%20Olmo"') && comova_comp(d).includes('Copeo: Rosado'));
  assert.equal(comova_comp(COMOVA_COMP), comova_comp());
});

test('a rep\'s clients on the phone', () => {
  const R = modelo(REP), d = comovaTel(R);
  assert.deepEqual(d.hero, ['Tus 5 cuentas, venta 2026 al 16 dic', '$1,284,600', '+19% contra 2025 a la misma fecha ($1,076,000)']);
  assert.deepEqual(d.banda.map((b) => [b.l, b.v, b.t]), [['Clientes activos', '4 de 5', 'Pidieron en los últimos 90 días. Ninguno ha venido a la bodega todavía.'], ['Clientes nuevos en 2026', '4', '3 ya volvieron a pedir (75%). Diciembre: 1 (Fonda Ámbar).'], ['Pedido promedio', '$82,395', '2 pedidos en diciembre.']]);
  assert.deepEqual([d.perdidas[1].map((p) => p[0]), d.ganancias[1].map((p) => p[0])], [['Bar Mezquite'], ['Fonda Ámbar']], 'a rep is not told whose client it is');
  assert.deepEqual(d.filas[0], ['Hotel Piedra Viva', '$300,000', '+22%', 'g', 'Compra regular · cada 25 días · último 10 jun', '2025 completo $246,000 · 12 meses $1,573,493', [['Copeo: Rosado', 'acc']], '#/cuentas/seguimiento/Hotel%20Piedra%20Viva']);
  assert.deepEqual(d.filas.map((f) => [f[0], f[2], f[3]]), [['Hotel Piedra Viva', '+22%', 'g'], ['Fonda Ámbar', 'nuevo', 'acc'], ['Rosa de Sal', '−10%', 'r'], ['Vinoteca Salto', '+4%', 'g'], ['Bar Mezquite', '−35%', 'r']]);
  assert.deepEqual([d.embudo, d.filtros[4], d.resto], [{ filas: [['Contacto inicial', 2], ['En proceso', 1], ['Catalogado', 1], ['Compra regular', 4]], tope: 4 }, ['Con copeo', 2, 'acc'], '']);
  assert.deepEqual(comovaTel(R, { filtro: 'Inactivas' }).filas.map((f) => f[0]), ['Bar Mezquite']);
  // nothing sold yet
  const N = modelo(REP); N.clientes = []; N.pedidos = []; N.ordenes = []; N.embudo = [];
  const v = comovaTel(N); assert.deepEqual([v.hero[0], v.hero[1], v.hero[2], v.filas, v.vacio, v.banda[2].v], ['Tus 0 cuentas, venta 2026 al 16 dic', '$0', 'Sin venta en 2025 a la misma fecha', [], 'Sin clientes facturados.', '—']);
  assert.ok(comova_tel(v)[1].includes('Sin clientes facturados.') && comova_tel(d)[1].includes('Copeo por confirmar'));
  assert.equal(comova_tel(COMOVA_TEL)[1], comova_tel()[1]);
});

test('the active clients who have been to the winery', () => {
  const R = modelo(REP), act = [...new Set((R.ordenes || []).filter((o) => o.fecha >= '2026-09-17' && o.vendedor === R.yo.persona).map((o) => o.cliente))];
  R.contactos.push({ ...R.contactos[0], id: 990, cuenta: act[0], actividad: 'Visita del cliente a la bodega', fecha: '2026-11-20' });
  assert.equal(comovaTel(R).banda[0].t, `Pidieron en los últimos 90 días. 1 de ${act.length} ya vinieron a la bodega.`);
});

test('Carlos Tapia ordering samples under his name is not a client to win or lose', () => {
  const D = modelo(), c = { ...D.clientes[0], cliente: 'Carlos Tapia', anterior: 400000, actual: 0 };
  D.clientes.push(c);
  const d = comovaComp(D);
  assert.ok(!JSON.stringify(d).includes('Carlos Tapia'));
});
