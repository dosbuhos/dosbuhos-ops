import test from 'node:test';
import assert from 'node:assert/strict';
import { logrosDe, logros } from '../public/n/logros.js';

test('wins: a first order ever is a new account; an order after 120 days without one is a client won back', () => {
  const o = (cliente, vendedor, fecha, total = 14674) => ({ cliente, vendedor, fecha, total });
  const D = { hoy: '2026-12-17', yo: { admin: true }, vinos_cuenta: [{ cliente: 'La Cava Ixtapa', vino: 'Mosaico Blanco' }],
    ordenes: [o('La Cava Ixtapa', 'José Luis', '2026-12-16'), o('Vieja', 'Carlos', '2026-05-01'), o('Vieja', 'Carlos', '2026-12-10'), o('Siempre', 'Carlos', '2026-10-20'), o('Siempre', 'Carlos', '2026-12-05'),
      o('Nov', 'Daniel', '2026-11-10'), o('Carlos Tapia', 'Carlos', '2026-12-12'), o('Público en general', 'José Luis', '2026-12-12'), o('Muestra', 'Carlos', '2026-12-12', 0)] };
  const L = logrosDe(D, ['José Luis', 'Carlos', 'Daniel']);
  assert.deepEqual([L.nuevas.map((x) => x.cliente), L.regresos.map((x) => x.cliente), L.mes, L.antes], [['La Cava Ixtapa'], ['Vieja'], 1, 1]);
  const G = logros(D, '', true);
  assert.equal(G.titulo, 'Logros del equipo'); assert.equal(G.cuenta, 1);
  assert.match(G.filas[0].sub, /^José Luis abrió la cuenta · primer pedido \$10,000 · .* · Mosaico Blanco$/);
  assert.equal(logros({ ...D, ordenes: [o('Siempre', 'Carlos', '2026-01-20'), o('Siempre', 'Carlos', '2026-03-05')] }, '', true), null, 'nothing to celebrate, no block');
});
