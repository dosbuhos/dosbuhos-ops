// Lechuza pictures on request: a queued prompt becomes a picture kept in parts; an edit starts from an earlier one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { propia } from './d1.js';
import { hacerEncargos, leerEncargo } from '../src/encargos.js';

test('the oldest waiting prompt becomes a picture, one per run; an edit uses the earlier picture; failures say why', async () => {
  const { d1 } = propia(), env = { DB: d1 }, vistos = [];
  const gen = async (_e, p) => { vistos.push(['gen', p]); return 'A'.repeat(1_900_000); };
  const edit = async (_e, base, p) => { vistos.push(['edit', base.length, p]); return 'B'.repeat(10); };
  await d1.prepare("INSERT INTO lechuza_encargos (prompt, creado) VALUES ('uvas', 1), ('otra', 2)").run();
  assert.deepEqual(await hacerEncargos(env, 1000, { gen, edit }), { ok: true, hechos: 1, id: 1 });
  assert.equal((await leerEncargo(d1, 1)).length, 1_900_000);
  assert.equal((await d1.prepare('SELECT COUNT(*) AS n FROM lechuza_encargo_partes WHERE encargo_id=1').first()).n, 3);
  assert.equal((await d1.prepare('SELECT estado FROM lechuza_encargos WHERE id=2').first()).estado, 'pendiente');
  await d1.prepare("INSERT INTO lechuza_encargos (prompt, base, creado) VALUES ('madera vieja', 1, 3), ('sin base', 99, 4)").run();
  await hacerEncargos(env, 2000, { gen, edit }); await hacerEncargos(env, 3000, { gen, edit });
  assert.deepEqual(vistos, [['gen', 'uvas'], ['gen', 'otra'], ['edit', 1_900_000, 'madera vieja']]);
  const r = await hacerEncargos(env, 4000, { gen, edit });
  assert.equal(r.ok, false); assert.match(r.error, /no tiene imagen/);
  assert.equal((await hacerEncargos(env, 5000, { gen, edit })).hechos, 0);
  // one stuck in "haciendo" for over 20 minutes is let go
  await d1.prepare("INSERT INTO lechuza_encargos (prompt, estado, empezado, creado) VALUES ('colgado', 'haciendo', 0, 5)").run();
  await hacerEncargos(env, 30 * 60_000, { gen, edit });
  assert.equal((await d1.prepare("SELECT estado FROM lechuza_encargos WHERE prompt='colgado'").first()).estado, 'error');
});
