import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mes } from '../src/mes.js';
import { growth, propia, reserva, cuenta, ms } from './d1.js';

const YO = { nombre: 'Prueba', rol: 'viewer', ventas: false };
const historia = (db, fecha, guests) => db.prepare("INSERT INTO pos_daily_history (local_date, source, orders, guests, net_minor, total_minor, loaded_at) VALUES (?, 'wansoft', 10, ?, 0, 0, 0)").run(fecha, guests);

test('a month in detail: its days, the year, the weeks ahead, the hours and how people come', async () => {
  const G = growth(), env = { GROWTH: G.d1, DB: propia().d1 }, hoy = '2026-12-16';
  // served days of December: Parrot's counts, bookings that came, one that did not, one cancelled
  for (const [f, mesas] of [['2026-12-02', 30], ['2026-12-05', 60], ['2026-12-09', 34], ['2026-12-12', 70], ['2026-12-13', 80]]) cuenta(G.db, { fecha: f, hora: '13:20', comensales: mesas });
  cuenta(G.db, { fecha: '2026-12-12', hora: '11:05', tipo: 'TAKE_OUT', items: [{ nombre: 'Tour con Degustación de 4 Vinos', categoria: 'Enoturismo', cantidad: 6, total: 420000 }] });
  reserva(G.db, { fecha: '2026-12-12', personas: 10, estado: 'completed', mesa: 'M2', origen: 'web', creada: ms('2026-12-01') });
  reserva(G.db, { fecha: '2026-12-12', personas: 4, estado: 'completed', mesa: 'M3', origen: 'phone', creada: ms('2026-12-12', '09:00') });
  reserva(G.db, { fecha: '2026-12-12', personas: 2, estado: 'no_show', mesa: 'M4', creada: ms('2026-12-10') });
  reserva(G.db, { fecha: '2026-12-13', personas: 3, estado: 'cancelled', mesa: 'M4' });
  // from today on: booked, one of them not confirmed
  reserva(G.db, { fecha: '2026-12-16', personas: 5, estado: 'created', mesa: 'M1' });
  reserva(G.db, { fecha: '2026-12-19', personas: 4, estado: 'confirmed', mesa: 'M1' });
  reserva(G.db, { fecha: '2026-12-26', personas: 7, estado: 'confirmed', mesa: 'M5', creada: ms('2026-12-10') });   // next week
  reserva(G.db, { fecha: '2027-01-09', personas: 2, estado: 'confirmed', mesa: 'M1' });                              // three weeks on
  // the year: Wansoft counted December 2025 and March 2026; Parrot's October 2026 is before its counts can be trusted
  for (let d = 3; d <= 28; d++) { historia(G.db, `2025-12-${String(d).padStart(2, '0')}`, 20); historia(G.db, `2026-03-${String(d).padStart(2, '0')}`, 30); }
  cuenta(G.db, { fecha: '2026-10-10', comensales: 1 });
  const r = await mes(env, YO, '2026-12', hoy, Date.parse('2026-12-16T18:00:00Z'));
  assert.equal(r.desde, '2026-11-30'); assert.equal(r.hasta, '2027-01-03'); assert.equal(r.dias.length, 35);
  const dia = (f) => r.dias.find((x) => x.fecha === f);
  // a served day: everyone who came (76 at tables and tours, 14 of them booked), the no-show apart
  assert.deepEqual(dia('2026-12-12').vinieron, { total: 76, conReserva: 14, sinReserva: 62 });
  assert.equal(dia('2026-12-12').noLlegaron, 1); assert.equal(dia('2026-12-12').reservas, 2); assert.equal(dia('2026-12-13').canceladas, 1);
  // today and later: what is booked, what is not confirmed, the usual walk-ins of that weekday when there are samples
  assert.equal(dia('2026-12-16').reservadas, 5); assert.equal(dia('2026-12-16').sinConfirmar, 1); assert.equal(dia('2026-12-16').vinieron, null);
  assert.equal(dia('2026-12-19').sinReservar, Math.round((60 + (70 - 14 + 6)) / 2));                       // the two Saturdays counted
  assert.deepEqual(dia('2026-12-19').normal, { total: Math.round((60 + 76) / 2), muestras: 2 });
  assert.equal(dia('2026-12-02').sinConfirmar, undefined);
  // twelve months ending in this one: counted months only; the same month a year earlier beside each
  assert.equal(r.anio.length, 12); assert.equal(r.anio[0].mes, '2026-01'); assert.equal(r.anio[11].mes, '2026-12');
  assert.equal(r.anio[2].personas, 26 * 30); assert.equal(r.anio[9].personas, null);                       // March counted; October not trusted
  assert.equal(r.anio[11].personas, 30 + 60 + 34 + 70 + 80); assert.equal(r.anio[11].antes, 26 * 20);
  // against a year ago: each served day with a count beside the same weekday 52 weeks before, only where both have one
  assert.deepEqual(r.contraAnio, { hasta: '2026-12-15', este: 274, antes: 5 * 20, dias: 5 });
  // a Saturday ahead: of the 14 who came booked on the 12th, the 4 who booked that morning are the kind still to come
  assert.equal(dia('2026-12-19').porReservar, Math.round(4 / 2)); assert.equal(dia('2026-12-16').porReservar, 0); assert.equal(dia('2026-12-18').porReservar, null);
  // the weeks ahead: what is booked, what is usually booked by now (a usual Saturday's 7 less the 2 who book late), and
  // nothing to compare with a year ago while the feed is younger than a year
  assert.equal(r.ritmo.length, 7); assert.deepEqual(r.ritmo[0], { desde: '2026-12-21', hasta: '2026-12-27', reservadas: 7, usual: 5, antes: null });
  assert.equal(r.primero, '2026-11'); assert.equal(r.anterior, '2026-11');
  assert.equal(r.ritmo[2].reservadas, 2);
  // a usual Saturday by the hour: 12 Dec had 70 at 13:00 and 6 tour tickets at 11:00, 5 Dec had 60 at 13:00
  const sab = r.horas.dias.find((x) => x.dia === 6); assert.equal(sab.muestras, 2); assert.equal(sab.personas[3], 65); assert.equal(sab.personas[1], 3);
  // how they came: 350 people in the window, 14 with a booking (10 on line, 4 by phone)
  assert.equal(r.comoLlegan.sinReserva, 30 + 60 + 34 + 62 + 80); assert.equal(r.comoLlegan.enLinea, 10); assert.equal(r.comoLlegan.telefono, 4);
  // how far ahead: one the same day, three within three days... counted on bookings not cancelled
  assert.equal(r.anticipacion.mismo, 1); assert.equal(r.anticipacion.de4a14 + r.anticipacion.de1a3 + r.anticipacion.mas14, 2);
  assert.equal(JSON.stringify(r).includes('telefono":"'), false);                                           // no contact in this answer
  assert.deepEqual(r.yo, { nombre: 'Prueba', rol: 'viewer', ventas: false, gerencia: false, admin: false });
});

test('another month than the current one: a past month is all served, and the first counted month has none before it', async () => {
  const G = growth(), env = { GROWTH: G.d1, DB: propia().d1 };
  cuenta(G.db, { fecha: '2026-11-21', comensales: 50 });
  const r = await mes(env, YO, '2026-11', '2026-12-16', Date.parse('2026-12-16T18:00:00Z'));
  assert.equal(r.contraAnio, null);                                    // no count a year before: nothing to set beside it
  assert.equal(r.anterior, null); assert.equal(r.siguiente, '2026-12');   // nothing before the first month with counts
  assert.equal(r.dias.find((x) => x.fecha === '2026-11-21').vinieron.total, 50);
  assert.equal(r.dias.every((x) => x.sinConfirmar === undefined), true);
});
