import test from 'node:test';
import assert from 'node:assert/strict';
import { telefonos, propio, correoDe, nombreDe, busqueda, buscaCuenta } from '../src/correos.js';

test('phones in a signature, not in the quoted reply, not ours', () => {
  const t = 'Hola, va el pedido.\n\nSaludos\nGerardo Ruiz\nGerente de compras\nTel. +52 1 (415) 123 4567 | Cel 55.9876.5432\n\nEl lun, 14 dic 2026 a las 10:00, José Luis <joseluis@dosbuhos.com> escribió:\n> Tel 415 152 7013\n> 415 222 3333';
  assert.deepEqual(telefonos(t), ['4151234567', '5598765432']);
  assert.ok(!propio(t).includes('escribió'));
  assert.deepEqual(telefonos('Llámame al 415 152 7013 o al 000 000 0000'), []);
});

test('who wrote, and what to search for', () => {
  assert.equal(correoDe('"Gerardo Ruiz" <Gerardo@LaCava.mx>'), 'gerardo@lacava.mx');
  assert.equal(nombreDe('"Gerardo Ruiz" <gerardo@lacava.mx>'), 'Gerardo Ruiz');
  assert.equal(nombreDe('gerardo@lacava.mx'), '');
  assert.equal(busqueda('compras@lacava.mx'), 'from:@lacava.mx');
  assert.equal(busqueda('gerardo@gmail.com'), 'from:gerardo@gmail.com');
  assert.equal(busqueda('ventas@dosbuhos.com'), '');
  assert.equal(busqueda(''), '');
});

test('one account: the sender\'s name, the phones and a buyer address over a billing one', async () => {
  const env = { GMAIL: {
    list: async (b, q) => ({ mensajes: q.startsWith('from:@lacava.mx') ? [{ hilo: 'a1' }] : [] }),
    thread: async () => [{ de: '"Gerardo Ruiz" <gerardo@lacava.mx>', ms: Date.parse('2026-12-10'), texto: 'Listo.\nGerardo Ruiz\nCel 415 123 4567' },
      { de: 'José Luis <joseluis@dosbuhos.com>', ms: Date.parse('2026-12-11'), texto: 'Gracias\n415 999 8888' }] } };
  const S = await buscaCuenta(env, ['joseluis@dosbuhos.com'], { clave: 'la cava', nombre: 'La Cava', email: 'facturacion@lacava.mx', telefono: '', contacto: '' });
  assert.deepEqual(S.map((x) => [x.campo, x.valor]), [['telefono', '415 123 4567'], ['contacto', 'Gerardo Ruiz'], ['email', 'gerardo@lacava.mx']]);
  assert.match(S[0].fuente, /^Gerardo Ruiz <gerardo@lacava\.mx> · correo a joseluis del 2026-12-10$/);
});
