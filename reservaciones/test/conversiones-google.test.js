import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { growth, propia, reserva, ms } from './d1.js';
import { pendientes, marcar, telefonoE164, correoGoogle, horaGoogle, ACCION } from '../src/conversiones-google.js';

const h = (t) => createHash('sha256').update(t).digest('hex');
const AHORA = ms('2026-12-22', '10:00');

test("Google's normal forms: +E.164 phones, gmail without dots, San Miguel time", () => {
  assert.equal(telefonoE164('415 123 4567'), '+524151234567');
  assert.equal(telefonoE164('+52 1 415 123 4567'), '+524151234567');
  assert.equal(telefonoE164('12'), '');
  assert.equal(correoGoogle(' Ana.Maria@Gmail.com '), 'anamaria@gmail.com');
  assert.equal(correoGoogle('ana.maria@dosbuhos.com'), 'ana.maria@dosbuhos.com');
  assert.equal(horaGoogle(ms('2026-12-21', '13:05')), '2026-12-21 13:05:00-06:00');
});

test('off until activated; then each booking and visit once, hashed, and marked when uploaded', async () => {
  const g = growth(), p = propia();
  const env = { DB: p.d1, GROWTH: g.d1 };
  const guest = (id, email = 'Jose.P@gmail.com', phone = '415 123 4567') => p.db.prepare('INSERT INTO guests (confirmation_id, first_name, last_name, email, phone, service_date, event_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 0, 0)').run(id, 'José', 'Pérez', email, phone, '2026-12-24');
  const web = reserva(g.db, { fecha: '2026-12-20', estado: 'completed', creada: ms('2026-12-18'), salio: ms('2026-12-20', '15:00'), personas: 3 });
  const walk = reserva(g.db, { fecha: '2026-12-21', estado: 'completed', origen: 'walk-in', creada: ms('2026-12-21', '13:00'), salio: ms('2026-12-21', '15:00') });
  const sinDatos = reserva(g.db, { fecha: '2026-12-26', estado: 'confirmed', creada: ms('2026-12-21') });
  guest(web); guest(walk, '', '+1 512 704 2059'); void sinDatos;

  assert.deepEqual(await pendientes(env, AHORA), []);
  const on = { ...env, GOOGLE_CONV_ACTIVO: '1' };
  const rows = await pendientes(on, AHORA);
  assert.deepEqual(rows.map((r) => r.id).sort(), [`${walk}-visita`, `${web}-reserva`, `${web}-visita`].sort());
  const r0 = rows.find((r) => r.id === `${web}-reserva`);
  assert.equal(r0.accion, ACCION.reserva);
  assert.equal(r0.em, h('josep@gmail.com')); assert.equal(r0.ph, h('+524151234567'));
  assert.equal(r0.at, '2026-12-18 12:00:00-06:00'); assert.equal(r0.valor, 1830);
  assert.equal(rows.find((r) => r.id === `${walk}-visita`).em, '');
  assert.equal(JSON.stringify(rows).includes('gmail'), false);

  await marcar(on, [`${web}-reserva`, `${web}-visita`, 'DROP TABLE x'], AHORA);
  assert.deepEqual((await pendientes(on, AHORA + 60_000)).map((r) => r.id), [`${walk}-visita`]);
});
