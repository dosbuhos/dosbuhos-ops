import test from 'node:test';
import assert from 'node:assert/strict';
import { propia, growth } from './d1.js';
import { eventosEntre, guardarEvento, quitarEvento } from '../src/eventos.js';
import { programas, api } from '../src/programas.js';

test('a private event is kept with its date, people, time and a few words; bad input is refused in Spanish', async () => {
  const { d1 } = propia();
  assert.deepEqual(await guardarEvento(d1, { fecha: '2027-01-03', personas: 0 }), { ok: false, error: 'Pon cuántas personas: de 1 a 2,000.' });
  assert.deepEqual(await guardarEvento(d1, { fecha: '3 enero', personas: 62 }), { ok: false, error: 'Falta la fecha.' });
  assert.deepEqual(await guardarEvento(d1, { fecha: '2027-01-03', personas: 62, hora: '3pm' }), { ok: false, error: 'La hora va así: 15:00.' });
  const a = await guardarEvento(d1, { fecha: '2027-01-03', personas: 62, que: '  Cumpleaños ' }, 'Eric', 1);
  await guardarEvento(d1, { fecha: '2027-02-14', personas: 20 }, 'Eric', 2);
  assert.deepEqual(await eventosEntre(d1, '2027-01-01', '2027-01-31'), [{ id: a.id, fecha: '2027-01-03', hora: '', personas: 62, que: 'Cumpleaños' }]);
  assert.equal((await eventosEntre(d1, '2027-02-01', '2027-02-28'))[0].que, 'Evento privado');
  assert.deepEqual(await guardarEvento(d1, { id: a.id, fecha: '2027-01-03', personas: 64, hora: '15:00', que: 'Cumpleaños' }), { ok: true, id: a.id });
  assert.equal((await eventosEntre(d1, '2027-01-03', '2027-01-03'))[0].hora, '15:00');
  assert.deepEqual(await quitarEvento(d1, a.id), { ok: true });
  assert.deepEqual(await quitarEvento(d1, a.id), { ok: false, error: 'Ese evento ya no está.' });
});

test('the month carries its private events on their days, a closed weekday included; hosts cannot add one', async () => {
  const { d1 } = propia(), g = growth(), env = { DB: d1, GROWTH: g.d1 }, HOY = '2026-12-17';
  await guardarEvento(d1, { fecha: '2027-01-03', personas: 62, que: 'Cumpleaños' }, 'Eric');   // a Sunday
  await guardarEvento(d1, { fecha: '2027-01-05', personas: 30 }, 'Eric');                       // a Tuesday: closed
  const r = await programas(env, HOY, { mes: '2027-01' }), d = (f) => r.calendario.dias.find((x) => x.fecha === f);
  assert.equal(d('2027-01-03').eventos[0].personas, 62);
  assert.equal(d('2027-01-05').eventos[0].personas, 30);
  const anf = await api(env, { metodo: 'POST', ruta: '/programa/evento', cuerpo: { fecha: '2027-01-10', personas: 8 }, yo: { rol: 'Anfitrión' }, hoy: HOY });
  assert.equal(anf.status, 403);
  const ok = await api(env, { metodo: 'POST', ruta: '/programa/evento', cuerpo: { fecha: '2027-01-10', personas: 8 }, yo: { nombre: 'Eric', rol: 'Administración' }, hoy: HOY, ahora: 1 });
  assert.equal(ok.cuerpo.ok, true);
});

test('a day ahead with a private event is not pushed: no "va atrás" there; with the event it can be nearly full', async () => {
  const { d1 } = propia(), g = growth(), env = { DB: d1, GROWTH: g.d1 }, HOY = '2026-12-17';
  await guardarEvento(d1, { fecha: '2027-01-03', personas: 62 }, 'Eric');
  await guardarEvento(d1, { fecha: '2027-01-10', personas: 260 }, 'Eric');
  const r = await programas(env, HOY, { mes: '2027-01' }), d = (f) => r.calendario.dias.find((x) => x.fecha === f);
  assert.equal(d('2027-01-03').estado, 'normal'); assert.equal(d('2027-01-10').estado, 'lleno');
});
