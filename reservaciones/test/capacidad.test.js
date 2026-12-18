import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leerCapacidad, datosCocina, revisarCapacidad, INICIAL } from '../src/capacidad.js';
import { programas } from '../src/programas.js';
import { propia, growth, reserva, cuenta, ms } from './d1.js';

test('the kitchen sets the month\'s capacity, not the seats; Claude keeps a new version only with a usable number', async () => {
  const { d1 } = propia(), g = growth(), env = { DB: d1, GROWTH: g.d1 }, hoy = '2026-12-18', ahora = Date.parse('2026-12-18T19:00:00Z');
  const c = await leerCapacidad(d1);
  assert.equal(c.personasDia, INICIAL.personasDia); assert.ok(c.metodo.length >= 5 && /cocina/.test(c.metodo[0]));
  const M = await programas(env, hoy, { mes: '2026-12' });
  assert.equal(M.calendario.capacidad, 150); assert.equal(M.capacidad.personasDia, 150);
  // the data it reads: dishes per guest and the busiest hour, from Parrot; arrivals, from OpenTable
  const orden = (uuid, f, hora, personas) => g.db.prepare("INSERT INTO pos_orders (uuid, store_uuid, created_at, local_date, status, order_type, customers, total_minor, fetched_at) VALUES (?, 's', ?, ?, 'FINISHED', 'DINE_IN', ?, 0, 0)").run(uuid, Date.parse(`${f}T${hora}:00Z`) + 6 * 3600_000, f, personas);
  const plato = (uuid, o, f, cat, q) => g.db.prepare("INSERT INTO pos_items (uuid, order_uuid, local_date, item_name, category, quantity, total_minor, status, fetched_at) VALUES (?, ?, ?, 'x', ?, ?, 0, 'ACTIVE', 0)").run(uuid, o, f, cat, q);
  orden('a', '2026-12-12', '13:10', 40); plato('a1', 'a', '2026-12-12', 'Pizzas', 20); plato('a2', 'a', '2026-12-12', 'Platos Fuertes', 16); plato('a3', 'a', '2026-12-12', 'Bebidas', 50);
  orden('b', '2026-12-12', '15:20', 20); plato('b1', 'b', '2026-12-12', 'Ensaladas', 18);
  const D = await datosCocina(g.d1, hoy);
  assert.equal(D.platosHoraMax, 36); assert.equal(D.platosPersona, 0.9); assert.equal(D.diasMasPlatos[0].horaPico, '13:00');
  const malo = await revisarCapacidad(env, hoy, 'Eric', ahora, async () => ({ datos: { personas_dia: 'muchas' } }));
  assert.ok(malo.error); assert.equal((await leerCapacidad(d1)).personasDia, 150);
  let visto = '';
  const r = await revisarCapacidad(env, hoy, 'Eric', ahora, async (e, p) => { visto = p; return { datos: { personas_dia: 160, personas_hora: 60, platos_hora: 54, platos_persona: 0.9, parte_pico: 0.37, metodo: ['uno', 'dos', 'tres', 'cuatro'], cambio: 'Sube un poco.' } }; });
  assert.ok(r.ok && r.capacidad.personasDia === 160 && r.capacidad.cambio === 'Sube un poco.' && /Claude, a pedido de Eric/.test(r.capacidad.por) && r.capacidad.datos.platosHoraMax === 36);
  assert.match(visto, /150 personas al día/);
  assert.equal((await programas(env, hoy, { mes: '2026-12' })).calendario.capacidad, 160);
});
