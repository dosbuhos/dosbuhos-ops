// Prospectos → Embudo: the reorders of the clients of today at their rhythm, the new places by the chance of their stage,
// and the month's real against what was expected.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { modelo, DIR, REP } from './modelo.js';
import { embudo, embudoComp, embudoTel, reordenes } from '../public/n/embudo.js';

test('the reorders: a late client once, today; the rest at their rhythm; a rep only his own', () => {
  const D = modelo(DIR), X = embudo(D);
  assert.ok(X.R.length && X.R.every((r) => r.monto > 0 && r.fecha >= D.hoy));
  const tarde = X.R.filter((r) => r.tarde); assert.ok(tarde.every((r) => r.fecha === D.hoy));
  assert.ok(new Set(tarde.map((r) => r.cliente)).size === tarde.length, 'a late client counts once');
  const R = reordenes(modelo(REP), X.fin); assert.ok(R.every((r) => r.vendedor === 'José Luis'));
});

test('the month: real so far plus what is still expected; the months ahead, estimated only', () => {
  const D = modelo(DIR), c = embudoComp(D), F = c.grafica.filas;
  assert.equal(F.length, 6); assert.equal(F[2].ahora, true);
  assert.ok(F[0].hoy === 0 && F[0].nuevos === 0, 'a past month is what was sold');
  assert.ok(F[3].real === 0 && F[3].hoy > 0, 'a month ahead is an estimate');
  assert.equal(F[2].total, F[2].real + F[2].hoy + F[2].nuevos);
  assert.match(c.banda[0][0], /^Estimado al 31 de marzo$/);
  assert.deepEqual(embudoComp(D, { lado: 'nuevos' }).columnas.map((x) => x.nombre).slice(0, 4), ['Leads sin avance', 'Por contactar', 'En proceso', 'Catalogados sin pedido']);
  const t = embudoTel(modelo(REP), { etapa: 1 }); assert.equal(t.etapa, 1); assert.equal(t.anterior, 'Ya les tocaba');
});
