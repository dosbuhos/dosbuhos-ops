import test from 'node:test';
import assert from 'node:assert/strict';
import { etapaDe, agrupaTablero, mezclaPersonas, armaAvisos, ingresoClub, mesesPorCiclo, ETAPAS, UNIDADES, PERSONAS } from '../src/datos.js';

test('the four units Eric chose, and mayoreo rides with vino', () => {
  assert.deepEqual(UNIDADES.map((u) => u.slug), ['eventos', 'enoturismo', 'restaurante', 'vino']);
  const vino = UNIDADES.find((u) => u.slug === 'vino');
  assert.deepEqual(vino.areas, ['vino', 'mayoreo']);
  // Pulso's non-commercial areas stay off the board.
  const areas = UNIDADES.flatMap((u) => u.areas);
  for (const fuera of ['proveedor', 'prensa', 'operador', 'otro']) assert.ok(!areas.includes(fuera), fuera);
});

test('states map to Pulso\'s real four, and an unseen state lands in Resuelto rather than vanishing', () => {
  assert.deepEqual(ETAPAS.map((e) => e.id), ['sin', 'contactado', 'pendiente', 'resuelto']);
  assert.equal(etapaDe(''), 'sin');
  assert.equal(etapaDe(null), 'sin');
  assert.equal(etapaDe('  '), 'sin');
  assert.equal(etapaDe('contactado'), 'contactado');
  assert.equal(etapaDe('Pendiente'), 'pendiente');
  assert.equal(etapaDe('resuelto'), 'resuelto');
  assert.equal(etapaDe('ganada'), 'resuelto');
  assert.equal(etapaDe('propuesta'), 'resuelto');
});

test('grouping sums by unit and keeps wins countable', () => {
  const t = agrupaTablero([
    { area: 'eventos', estado: '', n: 9, valor: 362200, con_dueno: 6, ganadas: 0 },
    { area: 'eventos', estado: 'contactado', n: 4, valor: 948000, con_dueno: 4, ganadas: 0 },
    { area: 'enoturismo', estado: 'ganada', n: 1, valor: 7850, con_dueno: 1, ganadas: 1 },
    { area: 'vino', estado: 'pendiente', n: 2, valor: 2900, con_dueno: 2, ganadas: 0 },
    { area: 'mayoreo', estado: 'contactado', n: 1, valor: 8000, con_dueno: 1, ganadas: 0 },
    { area: 'proveedor', estado: '', n: 27, valor: 0, con_dueno: 7, ganadas: 0 },
  ]);
  const ev = t.find((u) => u.slug === 'eventos');
  assert.equal(ev.total, 13);
  assert.equal(ev.valor, 1310200);
  assert.equal(ev.etapas.sin.n, 9);
  assert.equal(ev.etapas.contactado.valor, 948000);
  assert.equal(ev.con_dueno, 10);

  const en = t.find((u) => u.slug === 'enoturismo');
  assert.equal(en.etapas.resuelto.n, 1, 'ganada counts inside Resuelto');
  assert.equal(en.ganadas, 1, 'and is still tallied on its own');

  // mayoreo folds into vino
  const vi = t.find((u) => u.slug === 'vino');
  assert.equal(vi.total, 3);
  assert.equal(vi.valor, 10900);

  // proveedor is dropped entirely, and every unit is present even with no rows
  assert.equal(t.length, 4);
  assert.equal(t.find((u) => u.slug === 'restaurante').total, 0);
});

test('people: Pulso handles and Zoho names meet in one row; nobody is invented', () => {
  const r = mezclaPersonas(
    [{ asignado: 'joseluis', n: 3, valor: 5000, con_estado: 2, cerrados: 1, quietos: 1 },
     { asignado: 'diana', n: 51, valor: 29800, con_estado: 17, cerrados: 16, quietos: 9 },
     { asignado: 'nadie_conocido', n: 4, valor: 100, con_estado: 0, cerrados: 0, quietos: 0 }],
    [{ vendedor: 'José Luis Zamora', n: 882, total: 7917173, clientes: 40 },
     { vendedor: 'Fulano Que No Existe', n: 5, total: 999, clientes: 1 }],
    []
  );
  const jl = r.find((x) => x.clave === 'joseluis');
  assert.equal(jl.leads, 3, 'leads come from the Pulso handle');
  assert.equal(jl.ventas, 7917173, 'revenue comes from the Zoho name');
  assert.equal(jl.pct_con_estado, 67);
  assert.ok(!r.some((x) => x.clave === undefined), 'unknown handles and vendors are dropped');
  assert.equal(r.length, 2, 'only the two people who actually matched');
  assert.equal(r[0].clave, 'joseluis', 'sorted by money');
});

test('percentages are null, never 0, when there is nothing to divide', () => {
  const r = mezclaPersonas([], [{ vendedor: 'Carlos Tapia', n: 1, total: 500, clientes: 1 }], []);
  assert.equal(r[0].leads, 0);
  assert.equal(r[0].pct_con_estado, null, 'no leads is not the same as 0% handled');
});

test('every person in the table points at units that exist', () => {
  const slugs = UNIDADES.map((u) => u.slug);
  for (const p of PERSONAS) {
    for (const u of p.unidades || []) assert.ok(slugs.includes(u), `${p.clave} -> ${u}`);
  }
});

test('notices only appear when there is something to do, and each names the action', () => {
  assert.deepEqual(armaAvisos({ pulso: { n: 10, sin_estado: 0, sin_dueno: 0 }, zoho: {}, ini: {}, medidas: {} }), []);
  const a = armaAvisos({
    pulso: { n: 119, sin_estado: 81, sin_dueno: 78 },
    zoho: { sin_vendedor: 1119, monto_sin_vendedor: 14314059 },
    ini: { total: 10, sin_lectura: 10 },
    medidas: { n: 23, sin_meta: 23 },
  });
  assert.equal(a.length, 5);
  assert.equal(a[0].nivel, 'rojo');
  assert.ok(a[0].titulo.includes('81 de 119'));
  for (const x of a) {
    assert.ok(x.accion && x.liga, 'a notice without an action does not belong on screen');
    assert.ok(['rojo', 'ambar'].includes(x.nivel));
  }
  assert.ok(a[2].detalle.includes('$14,314,059'), 'the unattributed money is spelled out');
});

test('a unit whose income source has no money attached gets a notice, not a $0 row', () => {
  const sin = armaAvisos({ pulso: {}, zoho: {}, ini: {}, medidas: {}, eno: { n: 63, pax: 322, sin_monto: true } });
  assert.equal(sin.length, 1);
  assert.equal(sin[0].nivel, 'ambar');
  assert.ok(sin[0].titulo.includes('63 visitas'));
  assert.ok(sin[0].accion.length > 0);

  // once OpenTable starts matching checks the notice disappears on its own
  const con = armaAvisos({ pulso: {}, zoho: {}, ini: {}, medidas: {}, eno: { n: 63, pax: 322, sin_monto: false } });
  assert.deepEqual(con, []);
});

test('club income is normalised to pesos a month, whatever the billing cycle', () => {
  assert.equal(mesesPorCiclo('month', 1), 1);
  assert.equal(mesesPorCiclo('month', 3), 3);
  assert.equal(mesesPorCiclo('year', 1), 12);
  assert.equal(mesesPorCiclo('week', 1), 7 / 30);
  assert.equal(mesesPorCiclo(null, 0), 1, 'a missing interval is treated as monthly, never as zero');

  // The real shape as of Dec 2026: 18 quarterly plus 2 monthly, and one past_due kept apart.
  const filas = [];
  for (let i = 0; i < 18; i++) filas.push({ status: 'active', billing_interval: 'month', billing_interval_count: 3, price_amount: 324167 });
  for (let i = 0; i < 2; i++) filas.push({ status: 'active', billing_interval: 'month', billing_interval_count: 1, price_amount: 320000 });
  filas.push({ status: 'past_due', billing_interval: 'month', billing_interval_count: 1, price_amount: 590000 });

  const r = ingresoClub(filas);
  assert.equal(r.activos, 20, 'past_due is not an active subscription');
  assert.equal(r.mensual, 25850, 'quarterly charges contribute a third each month');
  assert.equal(r.anual, 310200);
  assert.equal(r.en_riesgo, 5900, 'money at risk is reported apart from the run rate');
  assert.equal(r.n_en_riesgo, 1);
});

test('a past_due club subscription raises a red notice', () => {
  const a = armaAvisos({ pulso: {}, zoho: {}, ini: {}, medidas: {}, club: { n_en_riesgo: 1, en_riesgo: 5900 } });
  assert.equal(a.length, 1);
  assert.equal(a[0].nivel, 'rojo');
  assert.ok(a[0].detalle.includes('$5,900'));
});
