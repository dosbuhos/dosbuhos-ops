import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { growth, propia, reserva, ms } from './d1.js';
import { enviarConversiones, eventosDe, telefono, correo } from '../src/conversiones-meta.js';

const h = (t) => createHash('sha256').update(t).digest('hex');
const AHORA = ms('2026-12-22', '10:00');
function montar() {
  const g = growth(), p = propia();
  const env = { DB: p.d1, GROWTH: g.d1, META_CAPI_TOKEN: 'SECRETO-xyz', META_CAPI_ACTIVO: '1' };
  const guest = (id, o = {}) => p.db.prepare('INSERT INTO guests (confirmation_id, first_name, last_name, email, phone, service_date, event_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 0, 0)')
    .run(id, o.fn ?? 'José', o.ln ?? 'Pérez', o.email ?? ' Jose@Example.com ', o.phone ?? '(415) 123 4567', '2026-12-24');
  return { g, p, env, guest };
}
const fetchQue = (log, status = 200, body = { events_received: 1 }) => async (url, init) => { log.push({ url, body: JSON.parse(init.body) }); return { ok: status === 200, status, json: async () => body }; };

test('phones and emails go in Meta\'s normal form', () => {
  assert.equal(telefono('415 123 4567'), '524151234567');
  assert.equal(telefono('+52 1 415 123 4567'), '524151234567');
  assert.equal(telefono('+1 (512) 704-2059'), '15127042059');
  assert.equal(telefono('123'), '');
  assert.equal(correo(' Ana@Mail.COM '), 'ana@mail.com');
  assert.equal(correo('sin arroba'), '');
});

test('a web booking becomes a Schedule, a visit a Purchase, everything hashed', async () => {
  const ev = await eventosDe({ confirmation_id: 'A1', created_at: ms('2026-12-20'), scheduled_at: ms('2026-12-21'), party_size: 4, origin: 'web', status: 'completed', done_at: ms('2026-12-21', '15:00'), pos_total_minor: 348000 },
    { first_name: 'José', last_name: 'Pérez', email: ' Jose@Example.com ', phone: '415 123 4567' });
  assert.deepEqual(ev.map((e) => e.event_name), ['Schedule', 'Purchase']);
  assert.equal(ev[0].action_source, 'website');
  assert.deepEqual(ev[0].user_data, { em: [h('jose@example.com')], ph: [h('524151234567')], fn: [h('jose')], ln: [h('perez')] });
  assert.equal(ev[0].custom_data.value, 2440);
  assert.equal(ev[1].action_source, 'physical_store');
  assert.equal(ev[1].custom_data.value, 3000);                 // the matched check without IVA
  assert.equal(JSON.stringify(ev).includes('Jose'), false);    // nothing readable
});

test('walk-ins send only the visit; cancelled bookings and guests with only a name send nothing', async () => {
  const walk = await eventosDe({ confirmation_id: 'W', created_at: 1, scheduled_at: 2, party_size: 2, origin: 'walk-in', status: 'completed', done_at: 3 }, { email: 'a@b.co' });
  assert.deepEqual(walk.map((e) => e.event_name), ['Purchase']);
  assert.deepEqual(await eventosDe({ confirmation_id: 'C', created_at: 1, party_size: 2, origin: 'web', status: 'cancelled' }, { email: 'a@b.co' }), []);
  assert.deepEqual(await eventosDe({ confirmation_id: 'N', created_at: 1, party_size: 2, origin: 'web', status: 'created' }, { first_name: 'Ana' }), []);
});

test('sends the last 7 days once, test events apart, and keeps Meta\'s error without the token', async () => {
  const { g, env, guest } = montar();
  const nueva = reserva(g.db, { fecha: '2026-12-26', estado: 'confirmed', creada: ms('2026-12-21') });
  const vieja = reserva(g.db, { fecha: '2026-12-10', estado: 'completed', creada: ms('2026-12-01'), salio: ms('2026-12-10', '15:00') });
  const sinGuest = reserva(g.db, { fecha: '2026-12-27', estado: 'confirmed', creada: ms('2026-12-21') });
  guest(nueva); guest(vieja); void sinGuest;

  const log = [];
  assert.equal((await enviarConversiones({ ...env, META_CAPI_ACTIVO: '' }, AHORA, { fetchFn: () => { throw new Error('no'); } })).apagado, true);
  let r = await enviarConversiones({ ...env, META_CAPI_ACTIVO: '', META_TEST_EVENT_CODE: 'TEST1' }, AHORA, { fetchFn: fetchQue(log) });
  assert.deepEqual([r.enviados, r.sinDatos], [1, 1]);
  assert.equal(log[0].body.test_event_code, 'TEST1');
  assert.equal(log[0].url, 'https://graph.facebook.com/v21.0/479379770187878/events');
  assert.deepEqual(log[0].body.data.map((e) => e.event_id), [`${nueva}-reserva`]);

  r = await enviarConversiones(env, AHORA, { fetchFn: fetchQue(log) });       // test mode off: sent again, for real
  assert.equal(r.enviados, 1); assert.equal(log[1].body.test_event_code, undefined);
  r = await enviarConversiones(env, AHORA + 300_000, { fetchFn: fetchQue(log) });
  assert.equal(r.enviados, 0); assert.equal(log.length, 2);                  // never twice

  const otra = reserva(g.db, { fecha: '2026-12-28', estado: 'confirmed', creada: ms('2026-12-21', '18:00') }); guest(otra);
  r = await enviarConversiones(env, AHORA + 600_000, { fetchFn: fetchQue(log, 400, { error: { message: 'Invalid OAuth access token' } }) });
  assert.equal(r.ok, false);
  const est = await env.DB.prepare('SELECT error FROM meta_conversiones_estado').first();
  assert.match(est.error, /Invalid OAuth/); assert.equal(est.error.includes('SECRETO'), false);
});

test('without the token nothing is read or sent', async () => {
  const { env } = montar();
  const r = await enviarConversiones({ ...env, META_CAPI_TOKEN: '' }, AHORA, { fetchFn: () => { throw new Error('no'); } });
  assert.equal(r.apagado, true);
});
