import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recorridos, tipoItem, periodoDe } from '../src/recorridos.js';
import { growth, cuenta, cargo, reserva } from './d1.js';

const tour = (n, precio = 700, nombre = 'Tour con Degustación de 4 Vinos') => ({ nombre, categoria: 'Enoturismo', cantidad: n, total: n * precio * 100 });

test('what a Parrot item is, and how many people one of it is', () => {
  assert.deepEqual(tipoItem('Tour Niño'), ['rec', 1]);
  assert.deepEqual(tipoItem('Degustación 4 vinos'), ['cat', 1]);
  assert.deepEqual(tipoItem('Picnic 2 Personas'), ['otr', 2]);
  assert.equal(tipoItem('Pizza Margarita'), null);
  assert.equal(tipoItem('Pisca de Uva'), null);
});

test('periods: a week from Monday, a month, a year', () => {
  assert.deepEqual(periodoDe('semana', '2026-12-12'), { desde: '2026-12-07', hasta: '2026-12-13', anterior: '2026-11-30', siguiente: '2026-12-14' });
  assert.deepEqual(periodoDe('mes', '2026-12-12'), { desde: '2026-12-01', hasta: '2026-12-31', anterior: '2026-11-01', siguiente: '2027-01-01' });
  assert.equal(periodoDe('anio', '2026-12-12').desde, '2026-01-01');
});

test('tours: paid on site, prepaid and rung again as a transfer (once), prepaid and never rung, a group by transfer', async () => {
  const { db, d1 } = growth(), f = '2026-12-12';
  cuenta(db, { fecha: f, hora: '12:05', items: [tour(3)], total: 210000 });                                           // on site
  cuenta(db, { fecha: f, hora: '13:02', items: [tour(4)], total: 280000, pagos: [{ tipo: 'Transferencia', monto: 280000 }] });
  cargo(db, { fecha: f, hora: '13:00', monto: 280000 });                                                                // the same 4, prepaid
  cargo(db, { fecha: f, hora: '15:00', monto: 140000 });                                                                // 2 prepaid, never rung
  cuenta(db, { fecha: f, hora: '11:10', items: [tour(10, 150, 'Tour Niño')], total: 150000, pagos: [{ tipo: 'Transferencia', monto: 150000 }] }); // a school
  cuenta(db, { fecha: f, hora: '16:20', items: [{ nombre: 'Degustación 4 vinos', categoria: 'Degustaciones', cantidad: 2, total: 88000 }], total: 88000 });
  reserva(db, { fecha: f, hora: '13:00', personas: 6, mesa: 'REC1' });
  const r = await recorridos({ GROWTH: d1 }, { periodo: 'semana', fecha: f, hoy: '2026-12-17', dinero: true, rezdy: [] });
  assert.deepEqual(r.total.rec, { personas: 19, monto: 210000 + 280000 + 140000 + 150000, sitio: 3, prepago: 4, transf: 10, faltan: 2 });
  assert.equal(r.total.cat.personas, 2);
  assert.deepEqual(r.diario, [{ fecha: f, cobrados: 19, opentable: 6 }]);
  assert.equal(r.porSemana.find((x) => x.dia === 6).rec, 19);
  assert.equal(r.porHora.find((x) => x.h === '15').rec, 2);
  const sin = await recorridos({ GROWTH: d1 }, { periodo: 'semana', fecha: f, hoy: '2026-12-17', rezdy: [] });
  assert.equal(sin.total.rec.monto, undefined);
  assert.equal(sin.dias[0].rec.monto, undefined);
});

test('the page draws a period from the API, on a computer and on a phone', async () => {
  const { pagina } = await import('../diseno/app/recorridos.js');
  const { db, d1 } = growth(), f = '2026-12-12';
  cuenta(db, { fecha: f, hora: '12:05', items: [tour(3)], total: 210000 });
  cargo(db, { fecha: f, hora: '15:00', monto: 140000 });
  const r = await recorridos({ GROWTH: d1 }, { periodo: 'mes', fecha: f, hoy: '2026-12-17', dinero: true, rezdy: [] });
  for (const tel of [false, true]) {
    const h = pagina(r, { tel, ruta: (p, d) => `#/ventas/recorridos/${p}/${d}` });
    assert.match(h, /Recorridos y catas/); assert.match(h, /Diciembre de 2026, hasta el 16/); assert.match(h, />5 <span/); assert.match(h, /\$3,500/);
    assert.match(h, /2 de ellos nunca se cobraron en Parrot/);
  }
  const vacio = pagina(await recorridos({ GROWTH: d1 }, { periodo: 'mes', fecha: '2026-07-01', hoy: '2026-12-17', dinero: true, rezdy: [] }), { tel: false, ruta: () => '#' });
  assert.match(vacio, /se cuentan desde el 10 ago de 2026/);
});
