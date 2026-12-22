import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VACIO, filtra, agrupa, suma, enPeriodo, mesMas } from '../public/datos.js';
const t = (id, o) => ({ id, creado: Date.UTC(2026, 11, 20), fecha: '2026-12-10', comercio: 'Tienda', nombre: 'Eric', categoria: 'comidas', estado: 'facturado', total: 100, moneda: 'MXN', parte: 0, personal: false, ...o });
const L = [t(1), t(2, { comercio: 'Café Ñandú', fecha: '2026-11-30', total: 40, nombre: 'Melanie' }), t(3, { personal: true, total: 900 }), t(4, { parte: 30, categoria: 'eventos' }), t(5, { total: 10, moneda: 'USD', canal: 'eeuu', estado: 'recibo' })];
const ids = (x) => x.map((y) => y.id);
test('busca sin acentos, por monto y por persona', () => { const b = (q) => ids(filtra(L, { ...VACIO, q }, 'todo')); assert.deepEqual(b('nandu'), [2]); assert.deepEqual(b('900'), [3]); assert.deepEqual(b('cafe melanie'), [2]); });
test('filtra por fechas, persona, categoría, factura y tipo', () => {
  assert.deepEqual(ids(filtra(L, VACIO, '2026-11')), [2]); assert.ok(enPeriodo('2026-12-10', '2026-12-10_2026-12-10')); assert.ok(!enPeriodo('2026-12-11', '_2026-12-10')); assert.equal(mesMas('2027-01', -1), '2026-12');
  assert.deepEqual(ids(filtra(L, { ...VACIO, quien: ['Melanie'] }, 'todo')), [2]); assert.deepEqual(ids(filtra(L, { ...VACIO, tipo: 'personal' }, 'todo')), [3, 4]); assert.deepEqual(ids(filtra(L, { ...VACIO, fac: ['na'] }, 'todo')), [5]); assert.deepEqual(ids(filtra(L, { ...VACIO, min: '50', max: '200' }, 'todo')), [1, 4]);
});
test('ordena y agrupa', () => { assert.deepEqual(agrupa(L, 'quien').map((g) => [g.titulo, g.ts.length]), [['Eric', 4], ['Melanie', 1]]); assert.equal(agrupa(L, 'monto')[0].ts[0].id, 3); assert.equal(agrupa(L, '-fecha')[0].clave, '2026-11-30'); });
test('lo personal no cuenta como gasto de la empresa', () => assert.deepEqual(suma(L), [['MXN', 210], ['USD', 10]]));
