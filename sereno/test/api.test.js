import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
import { correr } from '../src/colecta.js';
import { estado, ahoraMismo, serie, meses, estacion } from '../src/consultas.js';
import { base, actual, diaDeRegistros, falsoFetch, seg, ID, curva } from './d1.js';

const LLAVE = '0123456789abcdef0123456789abcdef';

/** A database with the archive from 1 Dec 2026 and a live reading, as of 5 Dec 2026 17:05. The 3rd had 12.5 mm of rain. */
async function cargada({ lluviaHoy = 0 } = {}) {
  const { db, d1 } = base(), t = seg('2026-12-05', '17:05');
  db.prepare('UPDATE stations SET backfill_from = ?').run('2026-12-01');
  const f = falsoFetch((u) => {
    if (u.pathname.endsWith('/current')) return { body: { observations: [actual(t, { metric: { precipTotal: lluviaHoy } })] } };
    const d = u.searchParams.get('date'), dia = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`;
    if (dia === '2026-12-03') return { body: { observations: diaDeRegistros(dia, (i) => ({ metric: { precipTotal: Math.min(12.5, i * 0.5), ...curva(i, { lo: -1.5, iLo: 20, hi: 24, iHi: 60, ancho: 12 }) } })) } };
    if (dia === '2026-12-05') return { body: { observations: diaDeRegistros(dia, () => ({}), 64) } };   // up to 15:49
    return { body: { observations: diaDeRegistros(dia) } };
  });
  await correr({ DB: d1, WU_API_KEY: LLAVE }, t * 1000, f);
  return { db, d1, t };
}
const pedir = (d1, ruta, init) => worker.fetch(new Request(`https://sereno.test${ruta}`, init), { DB: d1, ASSETS: { fetch: async () => new Response('pagina') } });

test('the status says when the last reading was, how the calls go and how far the archive got', async () => {
  const { d1, t } = await cargada();
  const s = await estado(d1, t + 120), e = s.estaciones[0];
  assert.equal(s.hoy, '2026-12-05');
  assert.deepEqual([e.id, e.nombre, e.activa, e.desde], [ID, 'Estación Dos Búhos', true, '2026-12-01']);
  assert.equal(e.ultima.hace_s, 120); assert.equal(e.ultima.temp_c, 23.3); assert.ok(!('raw' in e.ultima));
  assert.deepEqual(e.llamadas, { hoy: 6, ultima_buena: t, error: null });
  assert.deepEqual(e.archivo, { dias: 5, leidos: 5, pendientes: 0, sin_datos: 0, con_error: 0, con_datos: 5, registros: 96 * 4 + 64, descartados: 0, dias_con_descartes: 0, descartes: {}, primero: '2026-12-01', ultimo: '2026-12-05', temperaturas_raras: [] });
});

test('an error shows only until a later call works', async () => {
  const { db, d1, t } = await cargada();
  db.prepare("INSERT INTO fetch_log (at, station_id, kind, status, ok, error) VALUES (?, ?, 'current', 500, 0, 'HTTP 500')").run(t + 300, ID);
  assert.equal((await estado(d1, t + 301)).estaciones[0].llamadas.error.texto, 'HTTP 500');
  db.prepare("INSERT INTO fetch_log (at, station_id, kind, status, ok) VALUES (?, ?, 'current', 200, 1)").run(t + 600, ID);
  assert.equal((await estado(d1, t + 601)).estaciones[0].llamadas.error, null);
});

test('now: the reading, today from the archive and the live readings together, and yesterday', async () => {
  const { d1, t } = await cargada();
  const a = await ahoraMismo(d1, await estacion(d1), t + 60);
  assert.equal(a.lectura.temp_c, 23.3); assert.equal(a.lectura.hace_s, 60);
  assert.deepEqual([a.dia.fecha, a.dia.temp_min_c, a.dia.temp_max_c], ['2026-12-05', 9.2, 23.3], 'the afternoon high is only in the live reading so far');
  assert.equal(a.dia.lluvia_mm, 0);
  assert.equal(a.ayer.local_date, '2026-12-04'); assert.equal(a.ayer.records, 96);
});

test("today's rain adds what the counter rose after the archive's last record", async () => {
  const { d1, t } = await cargada({ lluviaHoy: 3.5 });
  assert.equal((await ahoraMismo(d1, await estacion(d1), t)).dia.lluvia_mm, 3.5);
});

test('the series is the archive and then the live readings, oldest first', async () => {
  const { d1, t } = await cargada();
  const s = await serie(d1, await estacion(d1), t + 60 - 86_400, t + 60, t + 60);
  assert.equal(s.campos[0], 'ts'); assert.equal(s.campos.length, s.puntos[0].length);
  assert.ok(s.puntos.every((p, i) => i === 0 || p[0] > s.puntos[i - 1][0]));
  assert.equal(s.puntos.at(-1)[0], t); assert.equal(s.puntos.at(-1)[1], 23.3);
  assert.equal(s.puntos.at(-2)[1], 9.4, 'the point before is an archive record');
  assert.ok(s.puntos[0][0] >= t + 60 - 86_400);
});

test('a week is one point per 15 minutes, with the rain of each quarter hour added up', async () => {
  const { db, d1, t } = await cargada();
  // Three more records in one quarter hour on the 4th, raining; the day's own record of that quarter hour (9.4°, dry) is the fourth.
  const base0 = Math.floor(seg('2026-12-04', '10:00') / 900) * 900;
  for (const [i, mm, temp] of [[0, 1, 10], [1, 2, 11], [2, 0.5, 12]]) db.prepare("INSERT OR REPLACE INTO history (station_id, ts, local_date, temp_avg_c, gust_high_kmh, rain_mm, raw, fetched_at) VALUES (?, ?, '2026-12-04', ?, ?, ?, '{}', 0)").run(ID, base0 + 20 + i * 300, temp, 10 + i * 5, mm);
  const s = await serie(d1, await estacion(d1), t - 7 * 86_400, t, t);
  const p = s.puntos.find((x) => x[0] === base0 + 450);
  assert.deepEqual([p[1], p[2], p[7], p[10]], [10.6, 12, 20, 3.5], 'temperature averaged with its true high kept, gust at its highest, rain added');
  assert.ok(s.puntos.every((x, i) => i === 0 || x[0] > s.puntos[i - 1][0]));
  assert.equal(s.puntos.at(-1)[0], t, 'the live reading still closes the line');
});

test('months add up the days: rain, frost days, extremes', async () => {
  const { d1 } = await cargada();
  const [m] = await meses(d1, await estacion(d1));
  assert.deepEqual([m.mes, m.dias, m.rain_mm, m.dias_lluvia, m.temp_min_c, m.temp_max_c, m.dias_helada], ['2026-12', 5, 12.5, 1, -1.5, 24, 1]);
});

test('routes: read only, validated, and everything else is the page', async () => {
  const { d1 } = await cargada();
  assert.equal(await (await pedir(d1, '/')).text(), 'pagina');
  const e = await pedir(d1, '/api/estado');
  assert.equal(e.status, 200); assert.equal(e.headers.get('cache-control'), 'no-store'); assert.equal((await e.json()).estaciones.length, 1);
  assert.equal((await pedir(d1, '/api/estado', { method: 'POST' })).status, 405);
  assert.equal((await pedir(d1, '/api/ahora?e=NOEXISTE')).status, 404);
  assert.equal((await pedir(d1, '/api/ahora')).status, 200, 'no station asked: the first active one');
  assert.equal((await pedir(d1, '/api/serie?dias=16')).status, 400);
  assert.equal((await pedir(d1, '/api/serie?desde=5&hasta=4')).status, 400);
  assert.equal((await pedir(d1, '/api/serie?dias=7')).status, 200);
  assert.equal((await pedir(d1, '/api/dias?desde=2026-12-05&hasta=2026-12-01')).status, 400);
  assert.equal((await pedir(d1, '/api/dias?desde=2020-01-01&hasta=2026-12-01')).status, 400, 'too long');
  assert.equal((await pedir(d1, '/api/dias?desde=2026-02-31')).status, 400);
  assert.equal((await pedir(d1, '/api/csv?t=secretos')).status, 400);
  assert.equal((await pedir(d1, '/api/nada')).status, 404);
  const d = await (await pedir(d1, '/api/dias?desde=2026-12-01&hasta=2026-12-04')).json();
  assert.deepEqual(d.dias.map((x) => x.local_date), ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']);
  assert.equal(d.dias[2].rain_mm, 12.5);
  assert.equal((await (await pedir(d1, '/api/meses')).json()).meses.length, 1);
});

test('downloads: days, the archive and the live readings as CSV, never the raw column', async () => {
  const { d1 } = await cargada();
  const r = await pedir(d1, '/api/csv?t=dias&desde=2026-12-01&hasta=2026-12-05');
  assert.match(r.headers.get('content-type'), /text\/csv/);
  assert.equal(r.headers.get('content-disposition'), `attachment; filename="sereno-${ID}-dias-2026-12-01-a-2026-12-05.csv"`);
  const lineas = (await r.text()).trim().split('\r\n');
  assert.equal(lineas.length, 6);
  assert.match(lineas[0], /^fecha,registros,registros_con_descartes,temp_min_c,temp_max_c/);
  assert.match(lineas[3], /^2026-12-03,96,0,-1\.5,24,/);
  const h = (await (await pedir(d1, '/api/csv?t=historial&desde=2026-12-03&hasta=2026-12-04')).text()).trim().split('\r\n');
  assert.equal(h.length, 1 + 192);
  assert.match(h[1], /^2026-12-03 00:04,\d+,9\.4,/);
  assert.ok(!h[0].includes('raw') && !h[1].includes('stationID'));
  const l = (await (await pedir(d1, '/api/csv?t=lecturas&desde=2026-12-05&hasta=2026-12-05')).text()).trim().split('\r\n');
  assert.equal(l.length, 2); assert.match(l[1], /^2026-12-05 17:05,\d+,23\.3,9\.7,42,216,8,8\.7,1013\.9,/);
  const largo = (await (await pedir(d1, '/api/csv?t=dias&desde=2025-06-01&hasta=2026-12-05')).text()).trim().split('\r\n');
  assert.equal(largo.length, 6, 'a long stretch is read a month at a time and still comes out whole');
});
