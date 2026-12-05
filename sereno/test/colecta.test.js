import test from 'node:test';
import assert from 'node:assert/strict';
import { correr, leerDia, llave, POR_VUELTA, MAX_INTENTOS } from '../src/colecta.js';
import { sumarDias } from '../src/fechas.js';
import { base, actual, diaDeRegistros, falsoFetch, seg, ID } from './d1.js';

const LLAVE = '0123456789abcdef0123456789abcdef';
const env = (d1, key = LLAVE) => ({ DB: d1, WU_API_KEY: key });
const ms = (fecha, hora) => seg(fecha, hora) * 1000;

/** The source: a current observation at the time asked, and for each day a full archive (or what `dias` says). */
function fuente({ dias = {}, actualDe = (ts) => actual(ts) } = {}) {
  let ahora = 0;
  const f = falsoFetch((u) => {
    if (u.pathname.endsWith('/observations/current')) { const o = actualDe(ahora); return o ? { body: { observations: [o] } } : { status: 204 }; }
    const d = u.searchParams.get('date'), dia = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`;
    if (dia in dias) return dias[dia];
    return { body: { observations: diaDeRegistros(dia) } };
  });
  f.a = (s) => { ahora = s; return f; };
  f.dias = () => f.pedidos.filter((p) => p.includes('/history/all')).map((p) => new URL(p).searchParams.get('date'));
  return f;
}
const acortar = (db, desde) => db.prepare('UPDATE stations SET backfill_from = ?').run(desde);
const diasDe = (db) => Object.fromEntries(db.prepare('SELECT local_date, status FROM history_days ORDER BY local_date').all().map((r) => [r.local_date, r.status]));

test('the key comes from the Secrets Store binding, or a plain string in local dev', async () => {
  assert.equal(await llave({ WU_API_KEY: { get: async () => ` ${LLAVE}\n` } }), LLAVE);
  assert.equal(await llave({ WU_API_KEY: LLAVE }), LLAVE);
  assert.equal(await llave({}), null);
  assert.equal(await llave({ WU_API_KEY: { get: async () => { throw new Error('no'); } } }), null);
});

test('without the key nothing is called and the reason is written down', async () => {
  const { db, d1 } = base(), f = fuente();
  const r = await correr(env(d1, ''), ms('2026-12-05', '17:05'), f);
  assert.equal(r.ok, false); assert.equal(f.pedidos.length, 0);
  assert.match(db.prepare('SELECT error FROM fetch_log').get().error, /WU_API_KEY/);
});

test('the first run stores the live reading, reads today and starts filling the archive, newest first', async () => {
  const { db, d1 } = base(), f = fuente(), ahora = seg('2026-12-05', '17:05');
  const r = await correr(env(d1), ahora * 1000, f.a(ahora));
  assert.equal(r.ok, true);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM history_days').get().n, 559, 'every day since 26 May 2025');
  assert.equal(db.prepare('SELECT MIN(local_date) AS d FROM history_days').get().d, '2025-05-26');
  assert.deepEqual(f.dias(), ['20261205', ...Array.from({ length: POR_VUELTA }, (_, i) => sumarDias('2026-12-04', -i).replaceAll('-', ''))]);
  const lec = db.prepare('SELECT * FROM readings').all();
  assert.equal(lec.length, 1); assert.equal(lec[0].ts, ahora); assert.equal(lec[0].temp_c, 23.3);
  const dias = diasDe(db);
  assert.equal(dias['2026-12-05'], 'partial', 'today is still running');
  assert.equal(dias['2026-12-04'], 'done');
  assert.equal(dias[sumarDias('2026-12-04', -POR_VUELTA)], 'pending');
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM history WHERE local_date = '2026-12-04'").get().n, 96);
  const d = db.prepare("SELECT * FROM daily WHERE local_date = '2026-12-04'").get();
  assert.deepEqual([d.records, d.flagged, d.temp_min_c, d.temp_max_c, d.temp_avg_c, d.rain_mm], [96, 0, 9.2, 9.6, 9.4, 0]);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM fetch_log WHERE ok = 1').get().n, 2 + POR_VUELTA);
  assert.ok(f.pedidos.every((p) => !db.prepare('SELECT 1 FROM fetch_log WHERE error LIKE ?').get(`%${LLAVE}%`)));
});

test('five minutes later only the live reading and more past days are read; today waits an hour', async () => {
  const { db, d1 } = base(), f = fuente(), t0 = seg('2026-12-05', '17:05');
  await correr(env(d1), t0 * 1000, f.a(t0));
  f.pedidos.length = 0;
  await correr(env(d1), (t0 + 300) * 1000, f.a(t0 + 300));
  assert.equal(f.dias().includes('20261205'), false);
  assert.equal(f.dias().length, POR_VUELTA);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM readings').get().n, 2);
  f.pedidos.length = 0;
  await correr(env(d1), (t0 + 3600) * 1000, f.a(t0 + 3600));
  assert.equal(f.dias()[0], '20261205', 'an hour later today is read again');
});

test('the archive fills up and then the runs settle to one call, plus today once an hour', async () => {
  const { db, d1 } = base(), f = fuente();
  acortar(db, '2026-11-20');
  let t = seg('2026-12-05', '17:05');
  for (let i = 0; i < 4; i++, t += 300) await correr(env(d1), t * 1000, f.a(t));
  const dias = diasDe(db);
  assert.equal(Object.keys(dias).length, 16);
  assert.ok(Object.entries(dias).every(([d, s]) => s === (d === '2026-12-05' ? 'partial' : 'done')), JSON.stringify(dias));
  f.pedidos.length = 0;
  await correr(env(d1), t * 1000, f.a(t));
  assert.equal(f.pedidos.length, 1);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM daily').get().n, 16);
});

test('yesterday is read again after midnight until it is complete, then left alone', async () => {
  const { db, d1 } = base(), f = fuente();
  acortar(db, '2026-12-05');
  let t = seg('2026-12-05', '23:50');
  await correr(env(d1), t * 1000, f.a(t));
  t = seg('2026-12-06', '00:05'); f.pedidos.length = 0;
  await correr(env(d1), t * 1000, f.a(t));
  assert.deepEqual(f.dias(), ['20261206'], 'the 5th was read 15 minutes ago');
  t = seg('2026-12-06', '00:50'); f.pedidos.length = 0;
  await correr(env(d1), t * 1000, f.a(t));
  assert.deepEqual(f.dias(), ['20261205']);
  assert.equal(diasDe(db)['2026-12-05'], 'partial', 'too soon after midnight to call it complete');
  t = seg('2026-12-06', '02:10'); f.pedidos.length = 0;
  await correr(env(d1), t * 1000, f.a(t));
  assert.deepEqual(f.dias().sort(), ['20261205', '20261206']);
  assert.equal(diasDe(db)['2026-12-05'], 'done');
  t = seg('2026-12-06', '03:20'); f.pedidos.length = 0;
  await correr(env(d1), t * 1000, f.a(t));
  assert.deepEqual(f.dias(), ['20261206']);
});

test('a refused key stops the run and leaves the days as they were', async () => {
  const { db, d1 } = base();
  const f = falsoFetch(() => ({ status: 401, body: { errors: [{ error: { message: 'Invalid apiKey.' } }] } }));
  const r = await correr(env(d1), ms('2026-12-05', '17:05'), f);
  assert.equal(r.ok, false);
  assert.equal(f.pedidos.length, 1, 'no archive calls after the key is refused');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM history_days').get().n, 0);
  assert.match(db.prepare('SELECT error FROM fetch_log').get().error, /rechazó la llave \(401\)/);
});

test('the daily limit reached halfway stops the run; the day stays pending', async () => {
  const { db, d1 } = base();
  acortar(db, '2026-12-01');
  const f = fuente({ dias: { '2026-12-03': { status: 429 } } }), t = seg('2026-12-05', '17:05');
  const r = await correr(env(d1), t * 1000, f.a(t));
  assert.equal(r.ok, false);
  assert.deepEqual(f.dias(), ['20261205', '20261204', '20261203']);
  const dias = diasDe(db);
  assert.deepEqual([dias['2026-12-04'], dias['2026-12-03'], dias['2026-12-02']], ['done', 'pending', 'pending']);
  assert.equal(db.prepare("SELECT attempts FROM history_days WHERE local_date = '2026-12-03'").get().attempts, 0);
});

test('a day the source has nothing for is empty, not an error', async () => {
  const { db, d1 } = base();
  acortar(db, '2026-12-03');
  const f = fuente({ dias: { '2026-12-03': { status: 204 }, '2026-12-04': { body: { observations: [] } } } }), t = seg('2026-12-05', '17:05');
  await correr(env(d1), t * 1000, f.a(t));
  const dias = diasDe(db);
  assert.deepEqual([dias['2026-12-03'], dias['2026-12-04']], ['empty', 'empty']);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM daily WHERE local_date < '2026-12-05'").get().n, 0);
});

test('a day that fails is tried again an hour later, five times at most', async () => {
  const { db, d1 } = base();
  acortar(db, '2026-12-04');
  const f = fuente({ dias: { '2026-12-04': { status: 500, body: { error: 'boom' } } } });
  let t = seg('2026-12-05', '17:05');
  await correr(env(d1), t * 1000, f.a(t));
  let d = db.prepare("SELECT * FROM history_days WHERE local_date = '2026-12-04'").get();
  assert.deepEqual([d.status, d.attempts], ['error', 1]); assert.match(d.error, /^HTTP 500/);
  f.pedidos.length = 0; t += 300;
  await correr(env(d1), t * 1000, f.a(t));
  assert.equal(f.dias().includes('20261204'), false, 'not again right away');
  for (let i = 0; i < 8; i++) { t += 3600; await correr(env(d1), t * 1000, f.a(t)); }
  d = db.prepare("SELECT * FROM history_days WHERE local_date = '2026-12-04'").get();
  assert.deepEqual([d.status, d.attempts], ['error', MAX_INTENTOS]);
});

test('reading a day again replaces its records and its summary', async () => {
  const { db, d1 } = base(), t = seg('2026-12-06', '09:00');
  db.prepare("INSERT INTO history_days (station_id, local_date) VALUES (?, '2026-12-05')").run(ID);
  await leerDia(d1, ID, '2026-12-05', LLAVE, t, fuente());
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM history').get().n, 96);
  const menos = fuente({ dias: { '2026-12-05': { body: { observations: diaDeRegistros('2026-12-05', () => ({ metric: { tempHigh: 30, tempAvg: 20, tempLow: 10 } }), 40) } } } });
  const r = await leerDia(d1, ID, '2026-12-05', LLAVE, t + 60, menos);
  assert.deepEqual(r, { ok: true, parar: false, records: 40 });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM history').get().n, 40);
  const d = db.prepare('SELECT * FROM daily').get();
  assert.deepEqual([d.records, d.temp_min_c, d.temp_max_c, d.temp_avg_c], [40, 10, 30, 20]);
});

test('a station that stopped reporting gives no reading but the archive still runs', async () => {
  const { db, d1 } = base();
  acortar(db, '2026-12-05');
  const f = fuente({ actualDe: () => null }), t = seg('2026-12-05', '17:05');
  const r = await correr(env(d1), t * 1000, f.a(t));
  assert.equal(r.ok, true);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM readings').get().n, 0);
  assert.equal(diasDe(db)['2026-12-05'], 'partial');
});

test('calls older than two weeks are forgotten on the hour', async () => {
  const { db, d1 } = base();
  acortar(db, '2026-12-05');
  const t = seg('2026-12-05', '17:02');
  db.prepare("INSERT INTO fetch_log (at, station_id, kind, ok) VALUES (?, ?, 'current', 1), (?, ?, 'current', 1)").run(t - 15 * 86_400, ID, t - 13 * 86_400, ID);
  await correr(env(d1), t * 1000, fuente().a(t));
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM fetch_log WHERE at < ?').get(t - 14 * 86_400).n, 0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM fetch_log WHERE at = ?').get(t - 13 * 86_400).n, 1);
});
