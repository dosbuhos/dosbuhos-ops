import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recursosDe, esfuerzoDe, planSugerido, assetsSugeridos, leerPasos, leerRecursos, leerAssets } from '../src/plan.js';
import { porClave, CATALOGO } from '../src/catalogo.js';
import { propia } from './d1.js';
import { guardarPrograma, marcarPaso, marcarAsset, programas, programasAnio } from '../src/programas.js';
import { growth } from './d1.js';

test('what a catalog experience needs and how much work it is, from its own words or as it says outright', () => {
  const t = (c) => recursosDe(porClave(c)).map((r) => r.t);
  assert.deepEqual(t('ciegas-angel'), ['sommelier', 'cocina', 'diseno']);                   // said outright
  assert.equal(esfuerzoDe(porClave('copa-sommelier')), 'facil');
  assert.equal(esfuerzoDe(porClave('maridaje-angel-lalo')), 'trabajo');
  assert.ok(t('taller-verjus').includes('aliados') && t('taller-verjus').includes('espacio'));   // with a mixologist, at the bar
  for (const x of CATALOGO) assert.ok(['facil', 'medio', 'trabajo'].includes(esfuerzoDe(x)), x.c);
  assert.deepEqual(leerRecursos([{ t: 'nada', d: '' }, { t: 'otro', d: 'Un DJ' }, { t: 'otro', d: 'un dj' }]), [{ t: 'otro', d: 'Un DJ' }]);
});

test('the suggested launch plan works back from the start: decide, assets, setup, its own steps, the start, the measure', () => {
  const x = porClave('taller-verjus'), p = planSugerido({ difusion: x.dif, producto: x.prod, precio: x.pp, medir: x.med, aliados: x.ali, horaDesde: x.hi, responsable: 'Jess' });
  assert.deepEqual(p.map((s) => s.antes), [28, 21, 21, 20, 14, 10, 0, -7]);
  assert.match(p[0].que, /avisar a los aliados/); assert.equal(p[0].quien, 'Jess');
  assert.match(p.find((s) => /^Configurar/.test(s.que)).que, /Parrot «taller verjus» \$750; OpenTable/);
  assert.equal(p.at(-2).que, 'Empieza a las 12:00.'); assert.equal(p.at(-1).quien, 'Pulso');
  assert.ok(new Set(p.map((s) => s.id)).size === p.length);
  const a = assetsSugeridos({ difusion: x.dif }).map((z) => z.que);
  assert.deepEqual(a, ['Reel de 15 s', 'Carrusel 4:5', '3 historias', 'Correo', 'Nota para la agenda', 'Tarjeta de mesa A6']);
  // what the team types in: kept, cleaned, ids given, latest first
  assert.deepEqual(leerPasos([{ que: 'Llamar al mixólogo', antes: '30', quien: 'Eric' }, { que: '' }, { id: 'p1', que: 'Medir', antes: -7 }]).map((s) => [s.id, s.antes, s.que]), [['p2', 30, 'Llamar al mixólogo'], ['p1', -7, 'Medir']]);
  assert.equal(leerAssets('no es json').length, 0);
});

test('a program keeps its plan once a step is ticked, and the year lists each experience once with its months', async () => {
  const { d1 } = propia(), g = growth(), env = { DB: d1, GROWTH: g.d1 }, hoy = '2026-12-18', ahora = Date.parse('2026-12-18T17:00:00Z');
  const r = await guardarPrograma(env, { titulo: 'Cata de prueba', tipo: 'promocion', estado: 'activo', desde: '2027-01-16', hasta: '2027-01-31', producto: 'prueba', precio: 500,
    difusion: '2 semanas antes: Instagram.', recursos: [{ t: 'sommelier', d: 'Ángel' }], esfuerzo: 'medio' }, 'Eric', ahora);
  assert.ok(r.ok);
  let M = await programas(env, hoy, { mes: '2027-01' }), x = M.programas.find((p) => p.id === r.id);
  assert.ok(x.planSugerido && x.plan.length >= 5); assert.deepEqual(x.recursos, [{ t: 'sommelier', d: 'Ángel' }]); assert.equal(x.esfuerzo, 'medio');
  assert.equal(x.plan.find((s) => s.antes === 0).fecha, '2027-01-16');
  const paso = x.plan[1];
  assert.ok((await marcarPaso(env, { id: r.id, paso: paso.id, hecho: true }, hoy, 'Diana', ahora)).ok);
  assert.ok((await marcarAsset(env, { id: r.id, asset: x.assets[0].id, hecho: true }, hoy, ahora)).ok);
  M = await programas(env, hoy, { mes: '2027-01' }); x = M.programas.find((p) => p.id === r.id);
  assert.ok(!x.planSugerido && x.plan.find((s) => s.id === paso.id).hecho && x.plan.find((s) => s.id === paso.id).por === 'Diana' && x.assets[0].hecho);
  // a step taken off the plan by an edit is gone; the plan the form sends replaces the old one
  await guardarPrograma(env, { id: r.id, pasos: [{ que: 'Solo este', antes: 3, quien: 'Jess' }] }, 'Eric', ahora);
  M = await programas(env, hoy, { mes: '2027-01' }); x = M.programas.find((p) => p.id === r.id);
  assert.deepEqual(x.plan.map((s) => [s.que, s.fecha]), [['Solo este', '2027-01-13']]);
  const A = await programasAnio(env, hoy);
  const copa = A.sugerencias.filter((s) => s.titulo === 'La copa del sommelier');
  assert.equal(copa.length, 1); assert.equal(copa[0].meses.length, 12); assert.equal(copa[0].mes, '2026-12');
  assert.ok(A.programas.some((p) => p.id === r.id));
});

test("a program's own dates: a day, or only a month while the day is not set; in date order", async () => {
  const { leerFechas } = await import('../src/plan.js');
  const f = leerFechas(JSON.stringify([{ que: 'El Arte del Ensamblaje', mes: '2027-01' }, { que: 'Una Navidad Entre Búhos', fecha: '2026-12-23', hora: '15:30' }, { que: '' , fecha: '2026-12-01' }, { que: 'Sin fecha' }]));
  assert.deepEqual(f.map((x) => [x.que, x.fecha, x.mes, x.hora]), [['Una Navidad Entre Búhos', '2026-12-23', '2026-12', '15:30'], ['El Arte del Ensamblaje', null, '2027-01', '']]);
  assert.deepEqual(f.map((x) => x.id).sort(), ['f1', 'f2']);
});
