// What a program's guests bought (Eric, 20 Dec 2026): everything on the checks that rang the program, wine apart, and
// (where Parrot gives a card's last four digits) the same day's other checks paid with that card.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { growth, cuenta } from './d1.js';
import { compras } from '../src/programas.js';

const V = { desde: '2026-12-18', hasta: '2026-12-19' };
function dia(db) {
  // the program's check: two people at the tasting, a bottle and a cheese board
  cuenta(db, { id: 'c1', fecha: '2026-12-18', hora: '19:10', mesa: 'Barra 2', total: 348000, iva: 48000, items: [
    { nombre: 'Cata Comparativa Viernes', categoria: 'Eventos', cantidad: 2, total: 116000 },
    { nombre: 'Botella Mosaico Tinto 2022', categoria: 'Vinos por Botella', cantidad: 1, total: 174000 },
    { nombre: 'Tabla de quesos', categoria: 'Entradas', cantidad: 1, total: 58000 }], pagos: [{ tipo: 'Pay TDC', monto: 348000 }] });
  // the same guests at the shop afterwards, on their own check
  cuenta(db, { id: 'c2', fecha: '2026-12-18', hora: '20:05', tipo: 'TAKE_OUT', total: 232000, iva: 32000, items: [{ nombre: 'Tienda Rosé 1524', categoria: 'Tienda', cantidad: 2, total: 232000 }], pagos: [{ tipo: 'Pay TDC', monto: 232000 }] });
  // someone else that night
  cuenta(db, { id: 'c3', fecha: '2026-12-18', hora: '20:30', total: 116000, iva: 16000, items: [{ nombre: 'Pizza', categoria: 'Pizzas', total: 116000 }], pagos: [{ tipo: 'Pay TDC', monto: 116000 }] });
}

test('without the digits, the program check counts whole, wine apart', async () => {
  const { db, d1 } = growth(); dia(db);
  const c = await compras(d1, ['cata comparativa'], V);
  assert.equal(c.cuentas, 1); assert.equal(c.personas, 2); assert.equal(c.digitos, false);
  assert.deepEqual([c.programa, c.vino, c.otros, c.total], [1000, 1500, 500, 3000]);
  assert.equal(c.porPersona, 1500);
  assert.deepEqual(c.lista[0], { f: '2026-12-18', hora: '19:10', mesa: 'Barra 2', personas: 2, pago: 'Crédito', neto: 3000, vino: 1500, ligadas: 0, ligadasNeto: 0, ligadasVino: 0 });
});

test('with the last four digits, the same card the same day counts toward the program', async () => {
  const { db, d1 } = growth(); dia(db);
  db.exec("ALTER TABLE pos_payments ADD COLUMN card_last4 TEXT NOT NULL DEFAULT ''");
  db.exec("UPDATE pos_payments SET card_last4 = CASE order_uuid WHEN 'c1' THEN '4821' WHEN 'c2' THEN '4821' ELSE '1234' END");
  const c = await compras(d1, ['cata comparativa'], V);
  assert.equal(c.digitos, true);
  assert.deepEqual(c.ligadas, { cuentas: 1, neto: 2000, vino: 2000 });
  assert.equal(c.total, 5000); assert.equal(c.vinoTotal, 3500);
  assert.equal(c.lista[0].pago, 'Crédito •• 4821'); assert.equal(c.lista[0].ligadas, 1);
});

test('a second check at the same table within three hours is the same party', async () => {
  const { db, d1 } = growth(); dia(db);
  cuenta(db, { id: 'c4', fecha: '2026-12-18', hora: '21:00', mesa: 'Barra 2', total: 116000, iva: 16000, items: [{ nombre: 'Copa Rosé', categoria: 'Vinos por Copa', total: 116000 }], pagos: [{ tipo: 'Cash', monto: 116000 }] });
  cuenta(db, { id: 'c5', fecha: '2026-12-18', hora: '23:30', mesa: 'Barra 2', total: 116000, iva: 16000, items: [{ nombre: 'Copa Rosé', categoria: 'Vinos por Copa', total: 116000 }] });
  const c = await compras(d1, ['cata comparativa'], V);
  assert.deepEqual(c.ligadas, { cuentas: 1, neto: 1000, vino: 1000 });
  assert.equal(c.total, 4000); assert.equal(c.lista[0].ligadas, 1);
});

