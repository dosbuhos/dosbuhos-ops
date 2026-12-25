// Parrot's sales by period: totals, what they are compared with, and the parts only Parrot has.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { ventas, periodoDe, lineaDe, olvidar, COMENSALES_DESDE } from '../src/ventas.js';
import { growth, ms, cuenta, historia, reserva, cargo } from './d1.js';

const HOY = '2026-11-22', AHORA = ms(HOY, '20:00');
beforeEach(() => olvidar());

test('a day and a week look back one week, a month four; steps move by whole periods', () => {
  assert.deepEqual(periodoDe('dia', '2026-11-21'), { desde: '2026-11-21', hasta: '2026-11-21', atras: 7, anterior: '2026-11-20', siguiente: '2026-11-22' });
  assert.deepEqual(periodoDe('semana', '2026-11-19'), { desde: '2026-11-16', hasta: '2026-11-22', atras: 7, anterior: '2026-11-09', siguiente: '2026-11-23' });
  assert.deepEqual(periodoDe('mes', '2026-11-19'), { desde: '2026-11-01', hasta: '2026-11-30', atras: 28, anterior: '2026-10-01', siguiente: '2026-12-01' });
  assert.deepEqual(periodoDe('anio', '2026-11-19'), { desde: '2026-01-01', hasta: '2026-12-31', atras: 364, anterior: '2025-01-01', siguiente: '2027-01-01' });
});

test('a year: twelve months against the same calendar months a year earlier, gaps as gaps', async () => {
  const v = await ventas({ GROWTH: semanaDePrueba().d1, REZDY: [] }, 'anio', '2026-11-19', HOY, AHORA);
  assert.equal(v.enCurso, true); assert.equal(v.serie.length, 0); assert.equal(v.meses.length, 12); assert.equal(v.vs.anterior, null);
  const [ene, , , , , , , ago, , oct, nov, dic] = v.meses;
  assert.deepEqual([ene.neto, ene.anio], [0, null]);                                // recorded and empty; January 2025 nobody was recording yet
  assert.equal(ago.neto, 101);                                                      // Wansoft to 9 Aug, Parrot from 11 Aug: one month, no gap
  assert.deepEqual([oct.mes, oct.anio, oct.parcial], ['2026-10', 1, false]);
  assert.deepEqual([nov.neto, nov.anio, nov.parcial, nov.cuentas], [700000, 400000, true, 4]);   // without the 500,000 event and its check
  assert.deepEqual([dic.futuro, dic.neto], [true, null]);
  assert.deepEqual(v.anioPrevio, { anio: 2025, neto: 400001, completo: false, desde: '2025-10-01' });
});

test('every Parrot category lands in a line of business, and what is new is the restaurant', () => {
  assert.deepEqual(['Eventos', 'Enoturismo', 'Degustaciones', 'Picnics', 'Vino Para Llevar', 'Tienda Alimentos', 'Cava  Wine Library', 'Platos Fuertes', 'Vinos por Copa', 'Sopas del día', ''].map(lineaDe),
    ['eventos', 'experiencias', 'experiencias', 'experiencias', 'tienda', 'tienda', 'tienda', 'restaurante', 'restaurante', 'restaurante', 'restaurante']);
});

function semanaDePrueba() {
  const G = growth();
  // The old point of sale, a year back, and up to two days before Parrot starts.
  historia(G.db, '2025-10-01', 1); historia(G.db, '2026-08-09', 1);
  historia(G.db, '2025-11-22', 400000, 30, 12);                                   // 52 weeks before Saturday 21 Nov 2026
  // Parrot from 11 Aug 2026.
  cuenta(G.db, { fecha: '2026-08-11', total: 116, iva: 16 });
  // The week before: one check on the Saturday.
  cuenta(G.db, { fecha: '2026-11-14', comensales: 2, total: 232000, iva: 32000 });
  // This week, Saturday 21: a table, the shop, an event, a voided check and a house check at zero.
  cuenta(G.db, { fecha: '2026-11-21', hora: '13:10', comensales: 4, total: 464000, iva: 64000, descuento: 20000,
    items: [{ nombre: 'Tacos de Pato', categoria: 'Platos Fuertes', cantidad: 2, total: 232000 }, { nombre: 'Copa Mosaico', categoria: 'Vinos por Copa', cantidad: 4, total: 232000 }, { nombre: 'Pizza', categoria: 'Pizzas', total: 99999, estado: 'VOIDED' }],
    pagos: [{ tipo: 'Pay TDC', monto: 400000, propina: 46400 }, { tipo: 'Cash', monto: 64000 }, { tipo: 'Cash', monto: 5000, estado: 'VOIDED' }] });
  cuenta(G.db, { fecha: '2026-11-21', hora: '16:40', tipo: 'TAKE_OUT', comensales: 1, total: 116000, iva: 16000, items: [{ nombre: 'Tienda Tempranillo', categoria: 'Vino Para Llevar', cantidad: 2, total: 116000 }], pagos: [{ tipo: 'Pay TDD', monto: 116000 }] });
  cuenta(G.db, { fecha: '2026-11-21', hora: '17:05', tipo: 'TAKE_OUT', comensales: 1, total: 580000, iva: 80000, items: [{ nombre: 'Evento privado', categoria: 'Eventos', total: 580000 }], pagos: [{ tipo: 'Transferencia', monto: 580000 }] });
  cuenta(G.db, { fecha: '2026-11-21', hora: '15:00', estado: 'VOIDED', total: 0, iva: 0, comensales: 9 });
  cuenta(G.db, { fecha: '2026-11-21', hora: '15:30', comensales: 2, total: 0, iva: 0, descuento: 90000, pagos: [] });
  reserva(G.db, { fecha: '2026-11-21', personas: 4 }); reserva(G.db, { fecha: '2026-11-21', personas: 2, estado: 'no_show' });
  return G;
}

test('the week so far: net of IVA, guests from dine-in checks only, tickets, and the money that is not sales', async () => {
  const v = await ventas({ GROWTH: semanaDePrueba().d1, REZDY: [] }, 'semana', '2026-11-19', HOY, AHORA);
  assert.deepEqual({ desde: v.desde, hasta: v.hasta, corte: v.corte, enCurso: v.enCurso, anterior: v.anterior, siguiente: v.siguiente }, { desde: '2026-11-16', hasta: '2026-11-22', corte: '2026-11-22', enCurso: false, anterior: '2026-11-09', siguiente: '2026-11-23' });
  // the figure is the business without the private event; the event, its IVA and its check beside it (Eric, 24 Dec 2026)
  assert.deepEqual(v.total, { neto: 500000, conEventos: 1000000, eventos: 500000, eventosConIva: 580000, eventosCuentas: 1, conIva: 580000, cuentas: 3, comensales: 6, sinConteo: 0, ticketComensal: 66667, ticketCuenta: 166667, descuentos: 110000, sinCobro: 1, propinas: 46400,
    mesas: 2, tickets: 1, ticketMesa: 200000, ticketTicket: 100000 });   // the table and the house check against the shop ticket
  assert.equal(v.serie.length, 7);
  // beside the day's sales: who came (6 at tables, 4 of them booked; the no-show is nobody) and the weather, which is
  // the forecast service's and null when it does not answer
  const { clima: tiempo, ...sabado } = v.serie[5];
  // the day without its private event (500,000 of the 1,000,000) nor its check, the event apart; 2 of its 3 checks tables
  assert.deepEqual(sabado, { fecha: '2026-11-21', futuro: false, neto: 500000, comparable: 500000, eventos: 500000, cuentas: 3, mesas: 2, comensales: 6, anterior: 200000, anio: 400000, vinieron: { total: 6, conReserva: 4, sinReserva: 2 } });
  assert.equal(tiempo === null || typeof tiempo.max === 'number', true); assert.equal(v.serie[0].vinieron, null);
  assert.deepEqual({ neto: v.serie[0].neto, comparable: v.serie[0].comparable, anio: v.serie[0].anio }, { neto: 0, comparable: 0, anio: 0 });                 // Monday: recorded and closed, a zero and not a gap
});

test('compared with the week before and, without private events, with the same weekdays a year earlier', async () => {
  const v = await ventas({ GROWTH: semanaDePrueba().d1, REZDY: [] }, 'semana', '2026-11-19', HOY, AHORA);
  assert.deepEqual(v.vs.anterior, { antes: 200000, pct: 150 });                                             // without events on both sides too
  assert.deepEqual(v.vs.anio, { antes: 400000, pct: 25 });                                                   // (1,000,000 − 500,000 of events) against 400,000
  assert.deepEqual(v.vs.comensales, { antes: 2, pct: 200 });
  const t = v.tendencia; assert.equal(t.length, 12); assert.equal(t[11].semana, '2026-11-16'); assert.equal(t[11].neto, 500000); assert.equal(t[11].anio, 400000); assert.equal(t[10].neto, 200000); assert.equal(t[11].parcial, false);
});

test('hours, lines, products and payments come from finished checks; voided items and payments are left out', async () => {
  const v = await ventas({ GROWTH: semanaDePrueba().d1, REZDY: [] }, 'dia', '2026-11-21', HOY, AHORA);
  assert.deepEqual(v.horas, [{ fecha: '2026-11-21', hora: 13, cuentas: 1, neto: 400000 }, { fecha: '2026-11-21', hora: 15, cuentas: 1, neto: 0 }, { fecha: '2026-11-21', hora: 16, cuentas: 1, neto: 100000 }]);   // the event check is not an hour of service
  assert.deepEqual(v.lineas.map((l) => [l.id, l.neto, l.categorias.map((c) => c.nombre)]), [['restaurante', 400000, ['Platos Fuertes', 'Vinos por Copa']], ['experiencias', 0, []], ['tienda', 100000, ['Vino Para Llevar']], ['eventos', 500000, ['Eventos']]]);
  assert.deepEqual(v.productos.map((p) => [p.nombre, p.linea, p.cantidad, p.neto]), [['Evento privado', 'eventos', 1, 500000], ['Copa Mosaico', 'restaurante', 4, 200000], ['Tacos de Pato', 'restaurante', 2, 200000], ['Tienda Tempranillo', 'tienda', 2, 100000]]);
  assert.equal(v.productosTotal, v.productos.length);                                                        // the list is whole: it is ordered by pieces too, and the wine by label comes from it
  assert.deepEqual(v.pagos, [{ tipo: 'Transferencia', pagos: 1, monto: 580000, propina: 0 }, { tipo: 'Pay TDC', pagos: 1, monto: 400000, propina: 46400 }, { tipo: 'Pay TDD', pagos: 1, monto: 116000, propina: 0 }, { tipo: 'Cash', pagos: 1, monto: 64000, propina: 0 }]);
  assert.deepEqual(v.reservas, [{ estado: 'completed', reservas: 1, personas: 4 }, { estado: 'no_show', reservas: 1, personas: 2 }]);
  assert.deepEqual(v.vs.anterior, { antes: 200000, pct: 150 });                                              // the same weekday a week before, without the event
});

test('missing is missing: guests before the trusted date, days nobody recorded, and a period still to come', async () => {
  const G = semanaDePrueba();
  cuenta(G.db, { fecha: '2026-10-31', comensales: 7, total: 116000, iva: 16000 });
  const oct = await ventas({ GROWTH: G.d1, REZDY: [] }, 'dia', '2026-10-31', HOY, AHORA);
  assert.equal(oct.total.comensales, null); assert.equal(oct.total.ticketComensal, null); assert.equal(oct.total.sinConteo, 1); assert.equal(oct.comensalesDesde, COMENSALES_DESDE);
  assert.equal(oct.vs.comensales, null);
  const viejo = await ventas({ GROWTH: G.d1, REZDY: [] }, 'semana', '2025-09-10', HOY, AHORA);                           // only the old point of sale: daily totals, nothing else
  assert.equal(viejo.conParrot, false); assert.deepEqual(viejo.horas, []); assert.equal(viejo.total.propinas, null); assert.equal(viejo.vs.anio, null);
  const antes = await ventas({ GROWTH: G.d1, REZDY: [] }, 'semana', '2025-09-24', HOY, AHORA);                           // before any record at all
  assert.equal(antes.serie.every((d) => d.neto === null), true); assert.equal(antes.vs.anterior, null);
  const futuro = await ventas({ GROWTH: G.d1, REZDY: [] }, 'semana', '2026-12-10', HOY, AHORA);
  assert.equal(futuro.corte, null); assert.equal(futuro.total.neto, null); assert.equal(futuro.serie.every((d) => d.futuro && d.neto === null), true);
  const mes = await ventas({ GROWTH: G.d1, REZDY: [] }, 'mes', '2026-11-10', HOY, AHORA);
  assert.equal(mes.enCurso, true); assert.equal(mes.corte, HOY); assert.equal(mes.serie.length, 30); assert.equal(mes.total.neto, 700000); assert.equal(mes.atras, 28);
});

// Sunday 20 Dec 2026: Parrot had no morning checks though tables were seated from 10:52 — the screen says so, and names
// today's OpenTable prepayments, instead of reading as a day without sales (Eric: "This is definitely wrong").
test('today: OpenTable prepayments count as the day\'s income, and a Parrot gap is said beside the figure', async () => {
  const { db, d1 } = growth(), env = { GROWTH: d1, REZDY: [] };
  cuenta(db, { fecha: '2026-12-19', hora: '14:00' });
  reserva(db, { fecha: '2026-12-20', hora: '10:45', sentado: ms('2026-12-20', '10:52'), personas: 6 });
  cuenta(db, { fecha: '2026-12-20', hora: '13:28', estado: 'OPEN' });
  cargo(db, { fecha: '2026-12-20', monto: 247500 }); cargo(db, { fecha: '2026-12-20', monto: 247500 });
  const r = await ventas(env, 'dia', '2026-12-20', '2026-12-20', ms('2026-12-20', '14:20'));
  // the prepaid visits are income of the day (without IVA), in the figure and in the tours line (Eric, 20 Dec 2026)
  assert.deepEqual(r.prepagos, { monto: 426724 });
  assert.equal(r.total.neto, 426724);
  assert.equal(r.lineas.find((l) => l.id === 'experiencias').neto, 426724);
  // filed where Parrot files the same visit, people included, never as a category of its own (Eric, 20 Dec 2026)
  assert.deepEqual(r.lineas.find((l) => l.id === 'experiencias').categorias, [{ nombre: 'Enoturismo', neto: 426724 }]);
  assert.ok(!r.lineas.some((l) => l.categorias.some((c) => /prepagad/i.test(c.nombre))));
  assert.deepEqual(r.productos.map((x) => [x.nombre, x.categoria, x.cantidad, x.neto]), [['Tour con Degustación de 4 Vinos', 'Enoturismo', 8, 426724]]);
  assert.deepEqual(r.hueco, { sentadas: '10:52', primera: '13:28' });
  // the first check late but Parrot's checks hold as many people as OpenTable seated: a tour before lunch, nothing missing
  // (20 Dec 2026: the warning said Parrot had no checks before 13:28 on a day where every party had its check)
  cuenta(db, { fecha: '2026-12-20', hora: '13:40', comensales: 4 });
  assert.equal((await ventas(env, 'dia', '2026-12-20', '2026-12-20', ms('2026-12-20', '14:20'))).hueco, null);
  // a check within the hour of the first table: no gap
  cuenta(db, { fecha: '2026-12-20', hora: '11:20' });
  assert.equal((await ventas(env, 'dia', '2026-12-20', '2026-12-20', ms('2026-12-20', '14:20'))).hueco, null);
});

// A prepayment re-rung in Parrot as a transfer for about its amount is counted once, by Parrot; one rung at $0 still
// brings its money in.
test('a prepayment Parrot already holds is not counted twice', async () => {
  const { db, d1 } = growth(), env = { GROWTH: d1, REZDY: [] };
  cuenta(db, { fecha: '2026-12-19', hora: '14:00' });
  cargo(db, { fecha: '2026-12-20', monto: 140000 });
  cuenta(db, { fecha: '2026-12-20', hora: '12:00', total: 140000, iva: 19310, items: [{ nombre: 'Tour y degustación', categoria: 'Enoturismo', cantidad: 2, total: 140000 }], pagos: [{ tipo: 'Transferencia', monto: 140000 }] });
  const r = await ventas(env, 'dia', '2026-12-20', '2026-12-20', ms('2026-12-20', '18:00'));
  assert.equal(r.prepagos, null); assert.equal(r.total.neto, 140000 - 19310);
  const { db: db2, d1: g2 } = growth();
  cuenta(db2, { fecha: '2026-12-19', hora: '14:00' });
  cargo(db2, { fecha: '2026-12-20', monto: 140000 });
  cuenta(db2, { fecha: '2026-12-20', hora: '12:00', total: 0, iva: 0, items: [{ nombre: 'Tour y degustación', categoria: 'Enoturismo', cantidad: 2, total: 0 }], pagos: [] });
  const r2 = await ventas({ GROWTH: g2, REZDY: [] }, 'dia', '2026-12-20', '2026-12-20', ms('2026-12-20', '18:00'));
  assert.deepEqual(r2.prepagos, { monto: Math.round(140000 / 1.16) });
});

// Before Parrot, the Rezdy money Wansoft never held (PREPAGO_ANTES) is income of the visit day, in the figure and in what
// a year back is compared with (Eric, 20 Dec 2026: "Prepayments should apply everywhere").
test('a year back: prepaid money Wansoft never held counts, in comparable too', async () => {
  const { db, d1 } = growth();
  historia(db, '2025-12-13', 3000000);
  const { ventasDiarias } = await import('../src/ventas.js');
  const S = await ventasDiarias(d1, '2025-12-13', '2025-12-13', ms('2026-12-20', '18:00'), [], { '2025-12-13': [116000, 23200], '2027-01-01': [1, 1] });
  const d = S.dias.get('2025-12-13');
  assert.equal(d.neto, 3000000 + 100000 + 20000); assert.equal(d.comparable, d.neto); assert.equal(d.prepagoExp, 100000); assert.equal(d.prepagoCocina, 20000);
});

// A prepaid picnic and a tasting menu nobody rang land in Parrot's own Picnics and Degustaciones, next to the ones rung,
// and the lines still add up to the figure.
test('prepaid visits join the item Parrot rings them as, and the lines add up', async () => {
  const { db, d1 } = growth();
  cuenta(db, { fecha: '2026-12-19', hora: '14:00' });
  cuenta(db, { fecha: '2026-12-20', hora: '13:00', total: 98600, iva: 13600, items: [{ nombre: 'Picnic por Persona', categoria: 'Picnics', cantidad: 1, total: 98600 }], pagos: [{ tipo: 'Tarjeta', monto: 98600 }] });
  cargo(db, { fecha: '2026-12-20', hora: '14:00', monto: 170000, experiencia: '793530' });
  cargo(db, { fecha: '2026-12-20', hora: '15:00', monto: 390001, experiencia: '793495' });
  const r = await ventas({ GROWTH: d1, REZDY: [] }, 'dia', '2026-12-20', '2026-12-20', ms('2026-12-20', '18:00'));
  const exp = r.lineas.find((l) => l.id === 'experiencias');
  assert.deepEqual(exp.categorias.map((c) => c.nombre).sort(), ['Degustaciones', 'Picnics']);
  const pic = r.productos.find((x) => x.nombre === 'Picnic por Persona');
  assert.equal(pic.cantidad, 3); assert.equal(pic.neto, 85000 + Math.round(170000 / 1.16));
  assert.equal(r.productos.find((x) => x.nombre === 'Maridaje').cantidad, 2);
  assert.equal(r.lineas.reduce((a, l) => a + l.neto, 0), r.total.neto);
});

// 24 Dec 2026: Brenda rang up the night before's event as "Evento (monto abierto)": Parrot sends the item at $0 and the
// $60,030 only on the check, so adding up the event items found nothing and the event went into the restaurant's day.
test('an open-amount event is read from its check and kept out of the figure', async () => {
  const { db, d1 } = growth();
  cuenta(db, { fecha: '2026-12-23', hora: '14:00', comensales: 2, total: 116000, iva: 16000, items: [{ nombre: 'Pizza', categoria: 'Pizzas', total: 116000 }] });
  cuenta(db, { fecha: '2026-12-24', hora: '14:00', comensales: 2, total: 116000, iva: 16000, items: [{ nombre: 'Pizza', categoria: 'Pizzas', total: 116000 }] });
  cuenta(db, { fecha: '2026-12-24', hora: '13:30', tipo: 'TAKE_OUT', comensales: 1, total: 6003000, iva: 828000, items: [{ nombre: 'Evento (monto abierto)', categoria: 'Eventos', total: 0 }] });
  const v = await ventas({ GROWTH: d1, REZDY: [] }, 'dia', '2026-12-24', '2026-12-24', ms('2026-12-24', '15:00'));
  assert.deepEqual([v.total.neto, v.total.eventos, v.total.conEventos, v.total.eventosConIva, v.total.cuentas], [100000, 5175000, 5275000, 6003000, 1]);
  assert.deepEqual(v.vs.anterior, null);                                     // nothing recorded a week before in this test
  assert.equal(v.lineas.find((l) => l.id === 'eventos').neto, 5175000);
  assert.equal(v.lineas.find((l) => l.id === 'restaurante').neto, 100000);
  assert.deepEqual(v.horas.map((h) => h.hora), [14]);
});

// Eric, 24 Dec 2026: "The month view should display stats for the months not days". A month brings the months, this one
// and the eleven before it, each against the same calendar days a year earlier (a month in course against the same days).
test('a month lists itself and the eleven months before it, each against the same days a year earlier', async () => {
  const G = semanaDePrueba();
  cuenta(G.db, { fecha: '2026-10-05', comensales: 3, total: 348000, iva: 48000 });
  const v = await ventas({ GROWTH: G.d1, REZDY: [] }, 'mes', '2026-11-10', HOY, AHORA);
  assert.equal(v.meses.length, 12); assert.equal(v.meses[0].mes, '2025-12'); assert.equal(v.meses[11].mes, '2026-11');
  const nov = v.meses[11], oct = v.meses[10];
  assert.deepEqual([nov.parcial, nov.neto, nov.cuentas], [true, 700000, 4]);                  // without the 500,000 event, nor its check
  assert.equal(nov.anio, 400000);                                                              // 1–22 Nov 2025: the history row of the 22nd
  assert.deepEqual([oct.parcial, oct.neto, oct.cuentas, oct.comensales], [false, 300000, 1, null]);   // guests counted only from COMENSALES_DESDE
  assert.equal(oct.anio, 1);                                                                   // all of October 2025
  assert.equal(v.meses[0].neto, 0);                                                            // December 2025: recorded and empty (the screen leaves out a month without sales)
});

// Eric, 24 Dec 2026: "How come we had so many customers in July vs August". August said 458 guests: only 1–9 August, the
// Wansoft days; Parrot's days before COMENSALES_DESDE carry no count. A month's guests show only when all of it counted.
test("a month's guests show only when every day with checks counted them", async () => {
  const G = semanaDePrueba();
  cuenta(G.db, { fecha: '2026-11-02', comensales: 2, total: 116000, iva: 16000 });          // before COMENSALES_DESDE: no count
  const v = await ventas({ GROWTH: G.d1, REZDY: [] }, 'mes', '2026-11-10', HOY, AHORA);
  const nov = v.meses[11];
  assert.deepEqual([nov.neto, nov.cuentas, nov.comensales], [800000, 5, null]);
});
