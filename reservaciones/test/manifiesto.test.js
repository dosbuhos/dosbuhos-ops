// The week's manifest: reservations with their guests, prepaid experiences as an estimate, the day's sales beside them.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { semana, olvidar, FEED_DESDE } from '../src/manifiesto.js';
import { olvidar as olvidarVentas } from '../src/ventas.js';
import { growth, propia, ms, reserva, cargo, cuenta, huesped } from './d1.js';

const HOY = '2026-11-26', AHORA = ms(HOY, '10:00'), LUNES = '2026-11-23';
beforeEach(() => { olvidar(); olvidarVentas(); });

function datos() {
  const G = growth(), P = propia();
  // Saturdays and Sundays have had sales for weeks: those weekdays count as open.
  for (const f of ['2026-10-31', '2026-11-07', '2026-11-14', '2026-11-21', '2026-11-01', '2026-11-08', '2026-11-15', '2026-11-22']) cuenta(G.db, { fecha: f });
  // Past hours where one reservation met one prepayment: the usual price of the guided visit is 700 a person.
  for (const [f, p] of [['2026-11-14', 2], ['2026-11-15', 4]]) { reserva(G.db, { fecha: f, hora: '11:00', personas: p }); cargo(G.db, { fecha: f, hora: '11:00', monto: p * 70000 }); }
  return { G, P, env: { GROWTH: G.d1, DB: P.d1 } };
}

test('a week is seven days with each reservation, its guest and its totals; cancelled ones do not count as covers', async () => {
  const { G, P, env } = datos();
  const a = reserva(G.db, { fecha: '2026-11-28', hora: '13:00', personas: 4, estado: 'created', mesa: 'ARC2', origen: 'phone' });
  const b = reserva(G.db, { fecha: '2026-11-28', hora: '13:30', personas: 2, estado: 'cancelled' });
  const c = reserva(G.db, { fecha: '2026-11-25', hora: '14:00', personas: 3, estado: 'no_show', mesa: '' });
  huesped(P.db, a, { nombre: 'Ana', apellido: 'Prueba', fecha: '2026-11-28' });
  const s = await semana(env, { nombre: 'Anfitrión', ventas: false, admin: false }, LUNES, HOY, AHORA);
  assert.equal(s.desde, LUNES); assert.equal(s.hasta, '2026-11-29'); assert.equal(s.anterior, '2026-11-16'); assert.equal(s.siguiente, '2026-11-30');
  assert.equal(s.dias.length, 7);
  const sab = s.dias.find((d) => d.fecha === '2026-11-28');
  assert.deepEqual(sab.totales, { reservas: 1, personas: 4, canceladas: 1, noLlegaron: 0, porLlegar: 1 });
  assert.deepEqual(sab.franjas, [{ media: 26, personas: 4 }]);
  const ra = sab.reservas.find((r) => r.id === a);
  assert.deepEqual({ hora: ra.hora, personas: ra.personas, mesa: ra.mesa, origen: ra.origen, estado: ra.estado, cuenta: ra.cuenta }, { hora: '13:00', personas: 4, mesa: 'ARC2', origen: 'phone', estado: 'created', cuenta: null });   // a visit's spend is for everyone (Eric, 17 Dec 2026); this one has no check
  assert.deepEqual(ra.huesped, { nombre: 'Ana Prueba', telefono: '+52 415 555 0100', correo: 'persona@example.com' });
  assert.equal(sab.reservas.find((r) => r.id === b).huesped, null);
  const mie = s.dias.find((d) => d.fecha === '2026-11-25');
  assert.equal(mie.reservas[0].mesa, null); assert.deepEqual(mie.totales, { reservas: 0, personas: 0, canceladas: 0, noLlegaron: 1, porLlegar: 0 });
  assert.deepEqual(s.totales, { reservas: 1, personas: 4, canceladas: 1, noLlegaron: 1, prepagos: 0 });
  assert.equal(s.sinHuesped, 1);                                // the no-show has no guest yet; the cancelled one is not chased
  assert.equal(c.length > 0, true);
});

test('open days and today; with the Guest Center import (from 2 Sep) no day ahead is short any more', async () => {
  const { env } = datos();
  const s = await semana(env, { ventas: false }, LUNES, HOY, AHORA);
  assert.deepEqual(s.dias.map((d) => [d.fecha.slice(8), d.abierto, d.hoy, d.pasado, d.incompleto]), [
    ['23', false, false, true, false], ['24', false, false, true, false], ['25', false, false, true, false], ['26', false, true, false, false],
    ['27', false, false, false, false], ['28', true, false, false, false], ['29', true, false, false, false],
  ]);
  assert.equal(s.feedDesde, FEED_DESDE);
  const lejos = await semana(env, { ventas: false }, '2027-03-01', HOY, AHORA);
  assert.equal(lejos.dias.some((d) => d.incompleto), false);   // far enough ahead, every booking was made after the feed started
});

test('prepaid experiences are an estimate: on the reservation when it fits, on its own when it does not', async () => {
  const { G, env } = datos();
  const solo = reserva(G.db, { fecha: '2026-11-27', hora: '11:00', personas: 3, estado: 'created' });
  cargo(G.db, { fecha: '2026-11-27', hora: '11:00', monto: 234000, experiencia: '793495' });                      // one reservation at that hour: its own
  const dos = reserva(G.db, { fecha: '2026-11-28', hora: '13:00', personas: 2, estado: 'created' });
  const cuatro = reserva(G.db, { fecha: '2026-11-28', hora: '13:00', personas: 4, estado: 'created' });
  cargo(G.db, { fecha: '2026-11-28', hora: '13:00', monto: 280000 });                                             // four people at 700
  cargo(G.db, { fecha: '2026-11-28', hora: '13:00', monto: 99000 });                                              // fits nobody
  cargo(G.db, { fecha: '2026-11-29', hora: '12:00', monto: 140000 });                                             // no reservation in the feed
  cargo(G.db, { fecha: '2026-11-29', hora: '12:00', monto: 90000, reembolso: 90000 });                            // refunded in full: gone
  const s = await semana(env, { ventas: false }, LUNES, HOY, AHORA);
  const dia = (f) => s.dias.find((d) => d.fecha === f), res = (f, id) => dia(f).reservas.find((r) => r.id === id);
  assert.deepEqual(res('2026-11-27', solo).experiencia, { nombre: 'Menú degustación 5 tiempos', monto: 234000, seguridad: 'unica' });
  assert.deepEqual(res('2026-11-28', cuatro).experiencia, { nombre: 'Visita guiada + degustación', monto: 280000, seguridad: 'personas' });
  assert.equal(res('2026-11-28', dos).experiencia, null);
  assert.deepEqual(dia('2026-11-28').prepagos, [{ hora: '13:00', experiencia: 'Visita guiada + degustación', monto: 99000, personas: null, motivo: 'varias' }]);
  assert.deepEqual(dia('2026-11-29').prepagos, [{ hora: '12:00', experiencia: 'Visita guiada + degustación', monto: 140000, personas: 2, motivo: 'sin_reserva' }]);
  assert.equal(s.totales.prepagos, 2);
});

test('sales sit beside each day only for those who may see them; an old visit without its guest is just missing data', async () => {
  const { G, env } = datos();
  cuenta(G.db, { fecha: '2026-11-25', comensales: 3, total: 232000, iva: 32000 });
  cuenta(G.db, { fecha: '2026-11-25', tipo: 'TAKE_OUT', comensales: 1, total: 58000, iva: 8000 });
  cuenta(G.db, { fecha: '2026-11-25', estado: 'VOIDED', total: 0, iva: 0 });
  const host = await semana(env, { ventas: false }, LUNES, HOY, AHORA);
  assert.equal('ventas' in host.dias[2], false); assert.equal(host.fresco.ventas, undefined); assert.equal(host.yo.ventas, false);
  const jefe = await semana(env, { ventas: true, admin: true, nombre: 'Jefa' }, LUNES, HOY, AHORA);
  // the day's OpenTable prepayment ($6,450, no Parrot check holds it) is income of the day too (Eric, 20 Dec 2026)
  assert.deepEqual(jefe.dias[2].ventas, { neto: 250000 + Math.round(645000 / 1.16), conIva: 290000 + 645000, cuentas: 2, comensales: 3, ticket: 66667 });
  assert.deepEqual(jefe.dias[0].ventas, { neto: 0, conIva: 0, cuentas: 0, comensales: 0, ticket: null });   // a recorded day with no checks: closed, not unknown
  assert.equal(jefe.dias[5].ventas, null);                                                                    // Saturday has not happened: no number, not a zero
  assert.equal(jefe.dias[2].abierto, true);                                                                   // it sold, so it shows
  const viejo = reserva(G.db, { fecha: '2026-08-12', hora: '13:00' });
  const ago = await semana(env, { ventas: false }, '2026-08-10', HOY, AHORA);
  const r = ago.dias[2].reservas.find((x) => x.id === viejo);
  assert.equal(r.huesped, null); assert.equal('huespedBorrado' in r, false); assert.equal(ago.sinHuesped, 1);
});

test('a returning guest is recognised by email or phone: earlier visits and no-shows, never later ones', async () => {
  const { G, P, env } = datos();
  const hoyR = reserva(G.db, { fecha: '2026-11-28', hora: '13:00', personas: 2, estado: 'confirmed' });
  const antes1 = reserva(G.db, { fecha: '2026-11-14', hora: '13:00', personas: 2, estado: 'completed' });
  const antes2 = reserva(G.db, { fecha: '2026-11-07', hora: '14:00', personas: 4, estado: 'no_show' });
  const despues = reserva(G.db, { fecha: '2026-12-05', hora: '14:00', personas: 4, estado: 'completed' });
  const otro = reserva(G.db, { fecha: '2026-11-15', hora: '14:00', personas: 4, estado: 'completed' });
  huesped(P.db, hoyR, { correo: 'Ana@Example.com', telefono: '+52 415 555 0199', fecha: '2026-11-28' });
  huesped(P.db, antes1, { correo: 'ana@example.com', telefono: '', fecha: '2026-11-14' });
  huesped(P.db, antes2, { correo: 'otra@example.com', telefono: '415 555 0199', fecha: '2026-11-07' });
  huesped(P.db, despues, { correo: 'ana@example.com', fecha: '2026-12-05' });
  huesped(P.db, otro, { correo: 'nadie@example.com', telefono: '+52 415 555 0000', fecha: '2026-11-15' });
  const s = await semana(env, { nombre: 'A', ventas: false }, LUNES, HOY, AHORA);
  const r = s.dias.find((d) => d.fecha === '2026-11-28').reservas.find((x) => x.id === hoyR);
  // the earlier bookings, most recent first; the visit of the 14th has the check opened at its table that afternoon
  assert.deepEqual(r.historial, { visitas: 1, faltas: 1, ultima: '2026-11-14', antes: [
    { fecha: '2026-11-14', personas: 2, mesa: 'M1', estado: 'completed', neto: 100000 },
    { fecha: '2026-11-07', personas: 4, mesa: 'M1', estado: 'no_show' }] });
  // a host sees the profile too: 1,000 for two at that visit (too few checks in the month to rank it against the house)
  assert.equal(r.perfil.visitas, 1); assert.equal(r.perfil.porPersona, 50000); assert.equal(r.perfil.alto, false);
  assert.equal(r.perfil.ultima.fecha, '2026-11-14'); assert.equal(s.consumo, null);
});

test('walk-ins imported from Guest Center are counted per day, never listed as reservations', async () => {
  const { G, env } = datos();
  reserva(G.db, { fecha: '2026-11-28', hora: '13:00', personas: 4, estado: 'confirmed' });
  reserva(G.db, { fecha: '2026-11-28', hora: '13:10', personas: 3, estado: 'completed', origen: 'walk-in', mesa: 'M2' });
  reserva(G.db, { fecha: '2026-11-28', hora: '14:00', personas: 2, estado: 'completed', origen: 'walk-in' });
  const s = await semana(env, { nombre: 'A', ventas: false }, LUNES, HOY, AHORA);
  const sab = s.dias.find((d) => d.fecha === '2026-11-28');
  assert.equal(sab.reservas.length, 1); assert.equal(sab.totales.personas, 4);
  assert.deepEqual({ visitas: sab.sinReservar.visitas, personas: sab.sinReservar.personas, mesas: sab.sinReservar.mesas.length }, { visitas: 2, personas: 5, mesas: 2 });   // each walk-in also comes as a table for the timeline
  assert.equal(s.dias.find((d) => d.fecha === '2026-11-27').sinReservar, null);
});

test('groups booked beyond this week with no phone are listed once, only while someone can still act', async () => {
  const { G, P, env } = datos();
  const sin = (id, o = {}) => huesped(P.db, id, { telefono: '', correo: '', ...o });
  const a = reserva(G.db, { fecha: '2026-12-05', hora: '13:00', personas: 10, estado: 'created', origen: 'phone' }); sin(a, { nombre: 'Grupo', apellido: 'Uno' });
  // The same group's lunch after its visit: one group to call, not two.
  const a2 = reserva(G.db, { fecha: '2026-12-05', hora: '14:30', personas: 12, estado: 'created', origen: 'phone' }); sin(a2, { nombre: 'Grupo', apellido: 'Uno' });
  const b = reserva(G.db, { fecha: '2026-12-12', hora: '14:00', personas: 6, estado: 'created', origen: 'web' }); sin(b, { nombre: 'Con', apellido: 'Correo', correo: 'con@example.com' });
  // None of these belong: has a phone, already confirmed, a small table, this week's (the day flags its own), too far
  // ahead, cancelled, a walk-in, and one whose guest data has not arrived yet.
  huesped(P.db, reserva(G.db, { fecha: '2026-12-05', hora: '15:00', personas: 8, estado: 'created' }));
  sin(reserva(G.db, { fecha: '2026-12-06', hora: '13:00', personas: 8, estado: 'confirmed' }));
  sin(reserva(G.db, { fecha: '2026-12-06', hora: '13:30', personas: 4, estado: 'created' }));
  sin(reserva(G.db, { fecha: '2026-11-28', hora: '13:00', personas: 9, estado: 'created' }));
  sin(reserva(G.db, { fecha: '2027-02-20', hora: '13:00', personas: 9, estado: 'created' }));
  sin(reserva(G.db, { fecha: '2026-12-06', hora: '14:00', personas: 9, estado: 'cancelled' }));
  sin(reserva(G.db, { fecha: '2026-12-06', hora: '14:30', personas: 9, estado: 'created', origen: 'walk-in' }));
  reserva(G.db, { fecha: '2026-12-06', hora: '15:00', personas: 9, estado: 'created' });
  const s = await semana(env, { nombre: 'Anfitrión', ventas: false, admin: false }, LUNES, HOY, AHORA);
  assert.deepEqual(s.sinTelefono, [
    { id: a, fecha: '2026-12-05', hora: '13:00', personas: 12, nombre: 'Grupo Uno', correo: false },
    { id: b, fecha: '2026-12-12', hora: '14:00', personas: 6, nombre: 'Con Correo', correo: true },
  ]);
  // Another week does not repeat it: the notice lives on the week that has today.
  olvidar();
  assert.deepEqual((await semana(env, { nombre: 'Anfitrión', ventas: false, admin: false }, '2026-11-30', HOY, AHORA)).sinTelefono, []);
});

test('reservations are as fresh as growth\'s last good read of them; Guest Center has no stamp of its own any more', async () => {
  const { G, env } = datos();
  reserva(G.db, { id: 'ko-aaaa', fecha: '2026-11-28', hora: '13:00', personas: 2, estado: 'created', origen: 'phone' });
  G.db.prepare("UPDATE ot_reservations SET updated_at = ? WHERE confirmation_id = 'ko-aaaa'").run(AHORA - 3_600_000);
  const yo = { nombre: 'A', ventas: false, admin: false };
  // Until a good read is on record, the newest row stands in.
  assert.equal((await semana(env, yo, LUNES, HOY, AHORA)).fresco.reservas, AHORA - 3_600_000);
  // A quiet hour changes no row, yet the read two minutes ago is what counts.
  assert.equal(G.db.prepare("UPDATE connections SET last_success_at = ? WHERE id = 'conn_klaviyo'").run(AHORA - 120_000).changes, 1);
  olvidar();
  const s = await semana(env, yo, LUNES, HOY, AHORA);
  assert.equal(s.fresco.reservas, AHORA - 120_000);
  assert.equal('guestcenter' in s.fresco, false);
});

test('a booking made far enough ahead for a running reward says so on the day page (Reserva con tiempo)', async () => {
  const { G, P, env } = datos();
  await P.d1.prepare(`INSERT INTO programas (titulo, tipo, estado, desde, dias, hora_desde, hora_hasta, anticipacion_min, creada, actualizada) VALUES ('Reserva con tiempo', 'continuo', 'activo', '2026-11-01', '4,5', '13:00', '16:00', 14, 0, 0)`).run();
  const si = reserva(G.db, { fecha: '2026-11-27', hora: '13:30', personas: 2, creada: ms('2026-11-06') });
  const tarde = reserva(G.db, { fecha: '2026-11-27', hora: '13:30', personas: 2, creada: ms('2026-11-20') });
  const cena = reserva(G.db, { fecha: '2026-11-27', hora: '19:00', personas: 2, creada: ms('2026-11-06') });
  const s = await semana(env, { ventas: false }, LUNES, HOY, AHORA), dia = s.dias.find((d) => d.fecha === '2026-11-27');
  const de = (id) => dia.reservas.find((r) => r.id === id).anticipada;
  assert.deepEqual(de(si), { programa: 'Reserva con tiempo', dias: 21 });
  assert.equal(de(tarde), undefined); assert.equal(de(cena), undefined);
});
