import test from 'node:test';
import assert from 'node:assert/strict';
import { porCliente, temporada, resurtidos, atino, estimados, valorDe, claseDe, etapaDe, CUMPLE, PRIOR, PESO_PRIOR } from '../public/estima.js';

// What Spark estimates from the company's own history (public/estima.js), on orders small enough to add up by hand.
const B = 1.4674, o = (fecha, cliente, neto, vendedor = 'Carlos') => ({ fecha, cliente, vendedor, total: neto * B });
const HOY = '2026-12-16';

test('a client\'s history: its rhythm is the median gap and needs three purchases; two orders a day are one purchase', () => {
  const C = porCliente([o('2026-09-01', 'Casa A', 1000), o('2026-10-01', 'Casa A', 3000), o('2026-10-01', 'Casa A', 1000), o('2026-11-15', 'Casa A', 2000), o('2026-11-01', 'Casa B', 500), o('2026-12-01', 'Casa B', 500),
    o('2026-12-01', 'Público en General', 9000), o('2026-12-20', 'Casa A', 7000), { fecha: '2026-12-02', cliente: 'Casa B', vendedor: 'Carlos', total: 0 }], HOY);
  const a = C.find((c) => c.cliente === 'Casa A'), b = C.find((c) => c.cliente === 'Casa B');
  assert.deepEqual([a.compras, a.cada, a.ultima, a.dias, Math.round(a.total12), Math.round(a.prom), Math.round(a.primerPedido)], [3, 38, '2026-11-15', 31, 7000, 2333, 1000]);      // gaps 30 and 45: the median, 37.5
  assert.deepEqual([b.compras, b.cada, Math.round(b.prom)], [2, null, 500], 'two purchases are not a rhythm yet');
  assert.equal(C.length, 2, 'a sale with no client behind it is nobody\'s history, and what comes after the day is not known yet');
});

test('whose client it is: the latest order decides, and a house sale does not take a rep\'s client', () => {
  const de = (L) => porCliente(L, HOY)[0].vendedor;
  assert.equal(de([o('2026-01-01', 'X', 1, 'Carlos'), o('2026-02-01', 'X', 1, 'José Luis')]), 'José Luis');
  assert.equal(de([o('2026-01-01', 'X', 1, 'Carlos'), o('2026-02-01', 'X', 1, 'Tito')]), 'Carlos');
  assert.equal(de([o('2026-01-01', 'X', 1, 'Tito'), o('2026-02-01', 'X', 1, 'Tito')]), 'Tito');
});

test('the season: these four weeks a year ago against the average four weeks of that year, kept between a half and one and a half', () => {
  assert.equal(temporada([o('2025-12-20', 'A', 1200), o('2026-06-01', 'A', 1000)], HOY), 1, 'orders that do not reach a full year back have nothing to compare with');
  // 13,000 in the year, so 1,000 an average four weeks; 1,200 fell in the four weeks after 17 Dec 2025
  const viejo = o('2025-06-01', 'A', 5), L = [viejo, o('2025-12-20', 'A', 1200), o('2026-03-01', 'A', 5800), o('2026-08-01', 'A', 6000)];
  assert.equal(temporada(L, HOY), 1.2);
  assert.equal(temporada([viejo, o('2025-12-20', 'A', 9000), o('2026-08-01', 'A', 4000)], HOY), 1.5, 'never more than half as much again');
  assert.equal(temporada([o('2025-11-01', 'A', 10), o('2026-08-01', 'A', 12990)], HOY), 0.5, 'never less than half');
});

test('the reorders of four weeks: on the date of the rhythm, twice for who orders often, once for who is late, nothing for who went quiet', () => {
  const cada = (cliente, fechas, neto) => fechas.map((f) => o(f, cliente, neto));
  const L = [...cada('Cada 35', ['2026-08-04', '2026-09-08', '2026-10-13', '2026-11-17'], 10000), ...cada('Cada 14', ['2026-10-28', '2026-11-11', '2026-11-25', '2026-12-09'], 5000),
    ...cada('Tarde', ['2026-07-20', '2026-08-22', '2026-09-24', '2026-10-27'], 15000), ...cada('Muy tarde', ['2026-08-03', '2026-08-17', '2026-08-31', '2026-09-14'], 20000),
    ...cada('Inactivo', ['2026-01-05', '2026-02-05', '2026-03-05'], 9000), ...cada('Lejos', ['2026-06-01', '2026-09-01', '2026-12-01'], 9000)];
  const R = resurtidos(L, HOY, 1);
  assert.deepEqual(R.map((r) => [r.cliente, r.fecha, r.tarde, r.grupo, r.cada, r.dias, r.prom, r.monto]), [['Cada 35', '2026-12-22', false, 'enFecha', 35, 29, 10000, 6500],
    ['Cada 14', '2026-12-23', false, 'frecuente', 14, 7, 5000, 4250], ['Cada 14', '2027-01-06', false, 'frecuente', 14, 7, 5000, 4250],
    ['Tarde', '2026-11-29', true, 'tarde', 33, 50, 15000, 11250], ['Muy tarde', '2026-09-28', true, 'muyTarde', 14, 93, 20000, 10000]]);
  assert.deepEqual([CUMPLE.enFecha, CUMPLE.frecuente, CUMPLE.tarde, CUMPLE.muyTarde], [0.65, 0.85, 0.75, 0.5]);
  assert.deepEqual(resurtidos(L, HOY, 0.8).map((r) => r.monto), [5200, 3400, 3400, 9000, 8000], 'the season moves every amount alike');
  assert.deepEqual(resurtidos(L, '2026-10-01', 1).map((r) => [r.cliente, r.tarde, r.grupo]), [['Tarde', false, 'enFecha'], ['Muy tarde', true, 'tarde']], 'as of an earlier day it knows only what had happened by then: who had bought twice had no rhythm yet');
});

test('how well it has done: what it expected of each past window against what the clients with a rhythm ordered', () => {
  const L = ['2026-08-11', '2026-09-08', '2026-10-06', '2026-11-03', '2026-12-01'].map((f) => o(f, 'Cada 28', 10000));
  const A = atino(L, HOY, 3);
  // as of 18 Nov the next order was due on 1 Dec: expected 6,500, and 10,000 came; as of 21 Oct, due 3 Nov; as of 23 Sep the client had bought twice: no rhythm yet
  assert.deepEqual(A.ventanas.map((v) => [v.desde, v.hasta, v.esperaba, v.entro]), [['2026-11-19', '2026-12-16', 6500, 10000], ['2026-10-22', '2026-11-18', 6500, 10000]]);
  assert.deepEqual([A.ultima.esperaba, A.desvio], [6500, 35]);
  assert.deepEqual(atino(L, HOY, 3, [1, 2, 1, 1]).ventanas.map((v) => v.esperaba), [13000, 6500], 'with the seasons the worker sends, each window uses its own');
  assert.deepEqual(atino([], HOY), { ventanas: [], ultima: null, desvio: null });
});

test('the kind of place and its stage, from what was typed', () => {
  assert.deepEqual(['Distribuidor', 'Bróker de hoteles', 'Tienda', 'Cadena de vinaterías', 'Restaurante / bar', 'Hotel boutique', 'Particular', ''].map(claseDe), ['dist', 'dist', 'tienda', 'tienda', 'horeca', 'horeca', 'otro', '']);
  assert.deepEqual(['Contacto inicial', 'Contacto Inicial', '', 'Por contactar', 'En proceso', 'Proceso', 'Propuesta', 'Catalogado', 'Compra regular', 'Inactivo'].map(etapaDe), ['inicial', 'inicial', 'inicial', 'inicial', 'proceso', 'proceso', 'proceso', '', '', '']);
});

test('the company\'s figures: what each kind of client buys a year, the first order of the new ones and the chance of each stage', () => {
  const dist = ['D1', 'D2', 'D3', 'D4', 'D5'].flatMap((c, i) => [o('2026-03-01', c, 50000 * (i + 1)), o('2026-09-01', c, 50000 * (i + 1))]);      // 100, 200, 300, 400 and 500 thousand a year
  const rest = Array.from({ length: 8 }, (_, i) => o('2026-10-01', `R${i + 1}`, 10000 + 1000 * i));      // 10 to 17 thousand
  const viejo = [o('2024-02-01', 'Viejo', 1000), o('2026-01-10', 'Viejo', 3000)];
  const directorio = [...['D1', 'D2', 'D3', 'D4', 'D5'].map((nombre) => ({ nombre, tipo: 'Distribuidor' })), ...Array.from({ length: 8 }, (_, i) => ({ nombre: `R${i + 1}`, tipo: 'Restaurante' }))];
  // history: four accounts of Carlos seen at "Contacto inicial" long enough ago, one of which bought afterwards; one seen too recently; one that already bought; and one of somebody who does not invoice
  const c = (persona, cuenta, fecha, etapa) => ({ persona, cuenta, fecha, etapa });
  const contactos = [c('Carlos', 'R1', '2026-08-01', 'Contacto inicial'), c('Carlos', 'Nada 1', '2026-08-01', 'Contacto inicial'), c('Carlos', 'Nada 2', '2026-08-01', ''), c('Carlos', 'Nada 3', '2026-09-01', 'Contacto inicial'),
    c('Carlos', 'Reciente', '2026-12-01', 'Contacto inicial'), c('Carlos', 'Viejo', '2026-08-01', 'Contacto inicial'), c('Daniel', 'Por distribuidor', '2026-08-01', 'Contacto inicial'), c('Carlos', 'Nada 1', '2026-09-15', 'En proceso')];
  const seguimiento = [{ persona: 'Carlos', cuenta: 'R1', cliente: 'R1' }, { persona: 'Carlos', cuenta: 'Viejo', cliente: 'Viejo' }];
  const E = estimados({ hoy: HOY, ordenes: [...dist, ...rest, ...viejo], directorio, contactos, seguimiento });
  assert.deepEqual(E.anual, { dist: 300000, horeca: 13500, directo: Math.round((8 * 13500 + 3000) / 9) });
  assert.deepEqual(E.primer, { dist: 150000, horeca: 13500, todos: 16000 }, 'the median first order of the clients who started after the records did');
  assert.deepEqual(E.n, { dist: 5, horeca: 8, directo: 9, nuevos: 13, inicial: [4, 1], proceso: [1, 0] });
  assert.deepEqual(E.prob, { lead: PRIOR.lead, inicial: Math.round((1 + PRIOR.inicial * PESO_PRIOR) / (4 + PESO_PRIOR) * 100) / 100, proceso: Math.round(PRIOR.proceso * PESO_PRIOR / (1 + PESO_PRIOR) * 100) / 100 });
  assert.deepEqual([E.prob.inicial, E.prob.proceso], [0.17, 0.33]);
  assert.equal(E.temporadas.length, 13);
  // too few clients of a kind: every kind takes the average of them all
  const P = estimados({ hoy: HOY, ordenes: [o('2026-10-01', 'D1', 90000), o('2026-10-01', 'R1', 10000)], directorio, contactos: [], seguimiento: [] });
  assert.deepEqual([P.anual, P.prob], [{ dist: 50000, horeca: 50000, directo: 50000 }, { lead: 0.1, inicial: 0.15, proceso: 0.35 }]);
});

test('what a place is worth: the average of its kind, or what whoever carries it says', () => {
  const E = { anual: { dist: 300000, horeca: 40000, directo: 30000 }, primer: { dist: 8000, horeca: 3600, todos: 5000 } };
  assert.deepEqual(valorDe({ clase: 'dist', valor: 0 }, E), { anual: 300000, primer: 8000, ajustado: false });
  assert.deepEqual(valorDe({ clase: 'horeca', valor: 0 }, E), { anual: 40000, primer: 3600, ajustado: false });
  assert.deepEqual(valorDe({ clase: 'tienda', valor: 0 }, E), { anual: 30000, primer: 5000, ajustado: false });
  assert.deepEqual(valorDe({ clase: '', valor: 0 }, E), { anual: 30000, primer: 5000, ajustado: false });
  assert.deepEqual(valorDe({ clase: 'horeca', valor: 80000 }, E), { anual: 80000, primer: 7200, ajustado: true }, 'its first order grows with it');
});
