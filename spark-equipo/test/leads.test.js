import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { leadsAbiertos, anotarEnPulso, duenoDe, nuevoLead } from '../src/leads.js';

// The leads live in Pulso's database (Worker reservaciones). What Spark reads from it and writes to it has to fit the
// tables Pulso keeps, so these run against Pulso's own migrations. Without that folder (or without SQLite) they are skipped.
const DIR = new URL('../../reservaciones/migrations/', import.meta.url);
let Sqlite = null; try { ({ DatabaseSync: Sqlite } = await import('node:sqlite')); } catch (e) { /* an older Node */ }
const sin = !Sqlite || !existsSync(DIR);
// A D1 binding over a database in memory: prepare().bind().all() / first() / run(), and batch().
function pulso() {
  const db = new Sqlite(':memory:');
  for (const f of readdirSync(DIR).filter((x) => x.endsWith('.sql')).sort()) db.exec(readFileSync(new URL(f, DIR), 'utf8'));
  const st = (sql, a = []) => ({ bind: (...b) => st(sql, b), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null, run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...a).changes) } }) });
  return { db, env: { PULSO: { prepare: (sql) => st(sql), batch: async (L) => { for (const s of L) await s.run(); } } } };
}
const T = Date.parse('2026-12-16T18:00:00Z');

test('a lead added by hand lands in Pulso as one of its own, and Spark reads it back', { skip: sin }, async () => {
  const { db, env } = pulso();
  const id = await nuevoLead(env, { nombre: ' Restaurante Nogal ', pide: 'El chef quiere probar el Chenin Blanc.', contacto: '415 555 0188', valor: 12000, de: 'José Luis' }, 'Eric Maycotte', T);
  assert.match(id, /^mn:[a-z0-9]+$/);
  const f = db.prepare('SELECT * FROM conversaciones WHERE id = ?').get(id);
  assert.deepEqual([f.canal, f.fuente, f.nombre, f.pregunta, f.contacto, f.area, f.area_fija, f.estado, f.seguimiento, f.asignado, f.ruta_por, f.valor, f.valor_fijo, f.valor_base, f.creada, f.unida_a, f.atendida],
    ['manual', 'Agregada a mano', 'Restaurante Nogal', 'El chef quiere probar el Chenin Blanc.', '415 555 0188', 'mayoreo', 1, 'pendiente', 1, 'joseluis', 'Eric Maycotte', 12000, 1, 'Puesto por Eric Maycotte', T, '', null]);
  assert.deepEqual(db.prepare('SELECT estado, nota, quien FROM conv_historial WHERE conv = ? ORDER BY en').all(id).map((h) => [h.estado, h.nota, h.quien]),
    [['pendiente', 'Agregada en Spark: El chef quiere probar el Chenin Blanc.', 'Eric Maycotte'], ['pendiente', 'Asignada a José Luis Zamora', 'Eric Maycotte']]);
  // Spark's own reading of the open wine leads finds it, with its owner as a Spark person
  const L = await leadsAbiertos(env);
  assert.deepEqual(L.map((l) => [l.id, l.nombre, l.canal, l.de, l.valor, l.pregunta, l.estado]), [[id, 'Restaurante Nogal', 'manual', 'José Luis', 12000, 'El chef quiere probar el Chenin Blanc.', 'pendiente']]);
  assert.equal(await duenoDe(env, id), 'José Luis');
  // what its owner says of it afterwards goes to the same conversation
  await anotarEnPulso(env, id, { nota: 'José Luis (Spark): le mandé precios', quien: 'José Luis', estado: 'contactado' }, T + 5000);
  assert.deepEqual([(await leadsAbiertos(env))[0].estado, db.prepare('SELECT COUNT(*) AS n FROM conv_historial WHERE conv = ?').get(id).n], ['contactado', 3]);
  await anotarEnPulso(env, id, { nota: 'No aplica para ventas', quien: 'Eric Maycotte', estado: 'descartado' }, T + 9000);
  assert.deepEqual(await leadsAbiertos(env), [], 'closed, it leaves the list');
});

test('a lead with no owner and no value is left to Pulso; one that says nothing is not added', { skip: sin }, async () => {
  const { db, env } = pulso();
  const id = await nuevoLead(env, { nombre: 'Lucía', pide: 'Vino para su boda', area: 'vino', de: 'Daniel' }, 'Eric', T);      // Daniel holds no leads in Pulso: nobody's yet
  const f = db.prepare('SELECT asignado, ruta_en, ruta_por, valor, valor_fijo, area FROM conversaciones WHERE id = ?').get(id);
  assert.deepEqual([f.asignado, f.ruta_en, f.ruta_por, f.valor, f.valor_fijo, f.area], ['', null, '', null, 0, 'vino']);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM conv_historial WHERE conv = ?').get(id).n, 1);
  assert.equal((await leadsAbiertos(env))[0].de, '');
  for (const mal of [{ nombre: '', pide: 'x' }, { nombre: 'x', pide: ' ' }, { nombre: 'x', pide: 'y', area: 'eventos' }]) assert.equal(await nuevoLead(env, mal, 'Eric', T), '');
  assert.equal(await nuevoLead({}, { nombre: 'x', pide: 'y' }, 'Eric', T), '', 'with no Pulso there is nowhere to add it');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM conversaciones').get().n, 1);
});
