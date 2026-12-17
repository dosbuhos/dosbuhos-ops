import test from 'node:test';
import assert from 'node:assert/strict';
import { propia, growth } from './d1.js';
import { programas, guardarPrograma, sugerencias, desdeSugerencia, escribir, ventana } from '../src/programas.js';

const HOY = '2026-12-17', AHORA = Date.parse('2026-12-17T16:00:00Z');
const orden = (db, uuid, fecha, total, desc = 0) => db.prepare(`INSERT INTO pos_orders (uuid, store_uuid, created_at, local_date, status, total_minor, taxes_minor, discounts_minor, fetched_at) VALUES (?, 's', 0, ?, 'FINISHED', ?, 0, ?, 0)`).run(uuid, fecha, total, desc);
const item = (db, uuid, ord, fecha, nombre, q, total) => db.prepare(`INSERT INTO pos_items (uuid, order_uuid, local_date, item_name, quantity, total_minor, subtotal_minor, status, fetched_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', 0)`).run(uuid, ord, fecha, nombre, q, total, total);

test('the three running programs come seeded, and the calendar suggests what is not running yet', async () => {
  const { d1 } = propia(), g = growth();
  const r = await programas({ DB: d1, GROWTH: g.d1 }, HOY, { dinero: true });
  assert.deepEqual(r.programas.map((p) => p.titulo).sort(), ['Catas Contrapunto', 'Eventos del Círculo', 'Tarjeta VIP San Miguel']);
  assert.ok(r.sugerencias.some((s) => s.t === 'Fin de año'));
  assert.ok(r.sugerencias.some((s) => s.t === 'San Valentín en el viñedo'));
  assert.ok(!r.sugerencias.some((s) => s.f && s.f < HOY));                       // nothing already past
  assert.ok(r.sugerencias.every((s) => s.mes >= '2026-12' && s.mes <= '2027-02'));
});

test('activating a suggestion makes a promotion around its date, once', async () => {
  const { d1 } = propia(), s = sugerencias(HOY).find((x) => x.t === 'San Valentín en el viñedo'), d = desdeSugerencia(s, HOY);
  assert.deepEqual([d.desde, d.hasta, d.tipo], ['2027-01-31', '2027-02-15', 'promocion']);
  const r = await guardarPrograma({ DB: d1 }, d, 'Eric', AHORA);
  assert.equal(r.ok, true);
  assert.match((await guardarPrograma({ DB: d1 }, d, 'Eric', AHORA)).error, /ya está activa/);
  assert.ok(!sugerencias(HOY, (await d1.prepare('SELECT origen FROM programas').all()).results).some((x) => x.t === 'San Valentín en el viñedo'));
  // a whole-month idea runs from today (or the 1st) to the month's end
  const m = desdeSugerencia({ t: 'Enero de residentes', idea: 'x', medir: 'y', mes: '2027-01', clave: 'k' }, HOY);
  assert.deepEqual([m.desde, m.hasta], ['2027-01-01', '2027-01-31']);
});

test('a promotion needs a name and sane dates; a standing program has no end', async () => {
  const { d1 } = propia(), env = { DB: d1 };
  assert.match((await guardarPrograma(env, { titulo: 'x', desde: HOY, hasta: HOY }, 'E', AHORA)).error, /nombre/);
  assert.match((await guardarPrograma(env, { titulo: 'Posadas', desde: HOY }, 'E', AHORA)).error, /termina/);
  assert.match((await guardarPrograma(env, { titulo: 'Posadas', desde: HOY, hasta: '2026-12-01' }, 'E', AHORA)).error, /antes de empezar/);
  const r = await guardarPrograma(env, { titulo: 'Brunch dominical', tipo: 'continuo', desde: HOY, hasta: '2027-01-01', dia_semana: '0' }, 'E', AHORA);
  const p = await d1.prepare('SELECT hasta, dia_semana FROM programas WHERE id=?').bind(r.id).first();
  assert.deepEqual([p.hasta, p.dia_semana], [null, 0]);
  assert.equal((await guardarPrograma(env, { id: r.id, estado: 'pausado' }, 'E', AHORA)).ok, true);
  assert.equal((await d1.prepare('SELECT estado FROM programas WHERE id=?').bind(r.id).first()).estado, 'pausado');
});

test('the numbers: units of its Parrot item against last year, and the discount it cost; no pesos without money', async () => {
  const { d1 } = propia(), g = growth();
  await d1.prepare("UPDATE programas SET descuento=10 WHERE titulo='Tarjeta VIP San Miguel'").run();
  orden(g.db, 'o1', '2026-12-11', 116000); item(g.db, 'i1', 'o1', '2026-12-11', 'Cata Comparativa Viernes', 4, 116000);
  orden(g.db, 'o0', '2025-12-12', 58000); item(g.db, 'i0', 'o0', '2025-12-12', 'CATA COMPARATIVA VIERNES', 2, 58000);
  orden(g.db, 'o2', '2026-12-12', 90000, 10000); orden(g.db, 'o3', '2026-12-13', 50000, 0);
  const r = await programas({ DB: d1, GROWTH: g.d1 }, HOY, { dinero: true });
  const c = r.programas.find((p) => p.titulo === 'Catas Contrapunto'), v = r.programas.find((p) => p.titulo === 'Tarjeta VIP San Miguel');
  assert.deepEqual(c.numeros.vendido, { u: 4, neto: 1160, antes: { u: 2, neto: 580 } });
  assert.equal(c.numeros.ventana, 'últimas 4 semanas');
  assert.deepEqual([v.numeros.descuento.cuentas, v.numeros.descuento.regalado], [1, 100]);
  const h = await programas({ DB: d1, GROWTH: g.d1 }, HOY, { dinero: false });
  assert.deepEqual(h.programas.find((p) => p.titulo === 'Catas Contrapunto').numeros.vendido, { u: 4, antes: { u: 2 } });
  assert.deepEqual(h.programas.find((p) => p.titulo === 'Tarjeta VIP San Miguel').numeros.descuento, { pct: 10, cuentas: 1 });
});

test('a promotion is measured from its start to today, and not at all before it starts', () => {
  assert.deepEqual(ventana({ tipo: 'promocion', desde: '2026-12-10', hasta: '2026-12-31' }, HOY), { desde: '2026-12-10', hasta: HOY, texto: 'desde que empezó' });
  assert.equal(ventana({ tipo: 'promocion', desde: '2027-01-31', hasta: '2027-02-15' }, HOY), null);
});

test('Claude writes the brief and the image prompt, and they are kept', async () => {
  const { d1 } = propia(); let pedido = '';
  const fetcher = async (u, o) => { pedido = JSON.parse(o.body).messages[0].content; return new Response(JSON.stringify({ content: [{ type: 'text', text: 'Qué es: la cata de los viernes.' }] })); };
  const env = { DB: d1, ANTHROPIC_API_KEY: 'k' };
  const r = await escribir(env, 1, 'brief', AHORA, fetcher);
  assert.equal(r.ok, true); assert.match(pedido, /Catas Contrapunto/); assert.match(pedido, /\[definir\]/);
  assert.equal((await d1.prepare('SELECT brief FROM programas WHERE id=1').first()).brief, 'Qué es: la cata de los viernes.');
  await escribir(env, 1, 'imagen', AHORA, fetcher); assert.match(pedido, /image generator/);
  assert.match((await escribir(env, 1, 'otra', AHORA, fetcher)).error, /No sé/);
});
