import test from 'node:test';
import assert from 'node:assert/strict';
import { propia, velada } from './d1.js';
import { calcular, faltantes, comisionDe, ultimoHabil, semanasDe, mismoCliente, mesDe, api, puedeAprobarKpis } from '../src/kpis.js';
import { firmarLista, listaApp } from '../src/lista-publica.js';

const T = (f, h = '12:00') => Date.parse(`${f}T${h}:00-06:00`), utc = (ms) => new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
const LLENO = { ventas: 160_000, prospectos: 10, cotizaciones: 8, visitas: 4, aTiempo: 5, consultas: 5, movimientos: 8, movimientosMeta: 8, reporte: 100, vino: 0, conducta: true, incidencias: 0 };

test('Anexo B: $160,000 with everything met is 100 points; the reference months land in their level', () => {
  assert.equal(calcular(LLENO).total, 100); assert.equal(calcular(LLENO).nivel, 'Sobresaliente');
  for (const [v, t] of [[224_000, 122], [500_000, 122], [120_000, 86.3], [80_000, 72.5], [40_000, 58.8], [39_999, 45]]) assert.equal(calcular({ ...LLENO, ventas: v }).total, t, String(v));
  // the guide's worked example: $145,000, half the visits
  const e = calcular({ ...LLENO, ventas: 145_000, visitas: 2 }); assert.equal(e.puntos.ventas, 50.1); assert.equal(e.total, 89.6); assert.equal(e.nivel, 'Progresando');
  // two parts averaged: 12 leads (100) and 6 of 8 quotes (75) is 88 of 13 points
  assert.equal(calcular({ ...LLENO, prospectos: 12, cotizaciones: 6 }).calif.cotizaciones, 88);
});
test('the wine bonus, the incidents and conduct', () => {
  assert.equal(calcular({ ...LLENO, vino: 15_000 }).total, 105); assert.equal(calcular({ ...LLENO, vino: 14_999 }).total, 100);
  assert.equal(calcular({ ...LLENO, incidencias: 1 }).total, 90); assert.equal(calcular({ ...LLENO, incidencias: 5 }).total, 80); assert.equal(calcular({ ...LLENO, conducta: false }).total, 96);
});
test('commission: nothing up to $80,000, then the rate of the whole month', () => {
  for (const [v, p, m] of [[80_000, 0, 0], [80_001, 3, 2400.03], [150_000, 3, 4500], [210_000, 4, 8400], [250_001, 5, 12500.05]]) assert.deepEqual(comisionDe(v), { pct: p, monto: m });
});
test('what is left to gain is what the score would really move', () => {
  const h = { ...LLENO, ventas: 0, visitas: 3, reporte: 0 }, f = faltantes(h), hoy = calcular(h).total;
  assert.deepEqual(f.map((x) => x.que).sort(), ['reporte', 'ventas', 'vino', 'visita']);
  assert.equal(f.find((x) => x.que === 'visita').puntos, Math.round((calcular({ ...h, visitas: 4 }).total - hoy) * 10) / 10); assert.ok(f[0].puntos >= f[1].puntos);
});
test('dates: the last business day, the weeks of a month; the same client written twice', () => {
  assert.equal(ultimoHabil('2026-12'), '2026-12-31'); assert.equal(ultimoHabil('2027-01'), '2027-01-29'); assert.equal(ultimoHabil('2027-02'), '2027-02-26');
  assert.deepEqual(semanasDe('2027-01'), ['2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25']); assert.equal(semanasDe('2026-12').length, 5);
  assert.ok(mismoCliente('Octavio Ferrán · Club', 'octavio ferran')); assert.ok(!mismoCliente('Ana', 'Ana López')); assert.ok(!mismoCliente('María Ruiz', 'María Ruizesparza'));
});

/** A January with leads, deals and quotes. */
async function enero() {
  const a = propia(), v = velada(), env = { DB: a.d1, VELADA: v.d1, HUB_SECRET: 's', ASSETS: { fetch: async (r) => new Response(`asset ${new URL(r.url).pathname}`) } };
  const conv = (id, f, o = {}) => a.db.prepare(`INSERT INTO conversaciones (id, canal, fuente, creada, actualizada, area, asignado, nombre, pregunta, estado, valor, valor_fijo, tipo, ruta_en) VALUES (?, ?, 'Instagram', ?, ?, ?, ?, ?, 'Un evento', ?, ?, ?, ?, ?)`)
    .run(id, o.canal ?? 'chat', f, f, o.area ?? 'eventos', o.de ?? 'luis', o.nombre ?? id, o.estado ?? '', o.valor ?? null, o.fijo ?? 0, o.tipo ?? '', o.ruta ?? null);
  const h = (id, estado, f, quien = 'Luis Quezada (liga)') => a.db.prepare("INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES (?, ?, '', ?, ?)").run(id, estado, quien, f);
  conv('Ana Ríos', T('2027-01-05'), { estado: 'ganada', valor: 116_000, fijo: 1 }); h('Ana Ríos', 'contactado', T('2027-01-05', '18:00')); h('Ana Ríos', 'propuesta', T('2027-01-07')); h('Ana Ríos', 'ganada', T('2027-01-13'));
  conv('Beto Sanz', T('2027-01-06'), { estado: 'ganada', valor: 300_000 }); h('Beto Sanz', 'contactado', T('2027-01-09')); h('Beto Sanz', 'ganada', T('2027-01-20'));   // late reply; the value is only Claude's estimate
  conv('Carla Díaz', T('2027-01-10')); conv('Recién Llegada', T('2027-01-31', '10:00')); conv('Spam', T('2027-01-10'), { estado: 'descartado' }); conv('De Melanie', T('2027-01-10'), { de: 'melanie' });
  // Diana handed it over two days later: his clock starts there
  conv('Pasada Tarde', T('2027-01-11'), { ruta: T('2027-01-13'), estado: 'contactado' }); h('Pasada Tarde', 'contactado', T('2027-01-13', '20:00'));
  conv('Octavio Ferran', T('2027-01-02'), { estado: 'ganada', valor: 80_000, fijo: 1, canal: 'manual' }); h('Octavio Ferran', 'propuesta', T('2027-01-15')); h('Octavio Ferran', 'ganada', T('2027-01-16'));
  const q = (id, por, cliente, neto) => v.db.prepare("INSERT INTO quotes (id, por, cliente, evento, pax, total, estado, data) VALUES (?, ?, ?, 'Cena', 40, 99999, 'borrador', ?)").run(id, por, cliente, JSON.stringify({ _calc: { baseComision: neto } }));
  const pasa = (id, estado, f) => { v.db.prepare('UPDATE quotes SET estado = ? WHERE id = ?').run(estado, id); v.db.prepare('UPDATE quote_hitos SET en = ? WHERE quote_id = ? AND estado = ?').run(utc(f), id, estado); };
  q('q1', 'Luis Alberto Quezada', 'Octavio Ferrán · Club', 60_000); pasa('q1', 'enviada', T('2027-01-15')); pasa('q1', 'confirmada', T('2027-01-16'));
  q('q2', 'Melanie', 'Otro Cliente', 500_000); pasa('q2', 'confirmada', T('2027-01-16'));
  q('q3', 'Luis Quezada', 'Febrero SA', 90_000); pasa('q3', 'enviada', T('2027-01-28')); pasa('q3', 'confirmada', T('2027-02-01', '09:00'));
  return { a, v, env };
}

test('a month from the CRM and Velada: no sale twice, no estimate as a sale, only this person and this month', async () => {
  const { env } = await enero(), D = await mesDe(env, 'luis', '2027-01', T('2027-01-31', '20:00')), h = D.hechos;
  assert.deepEqual(D.detalle.ventas.map((x) => [x.ref, x.monto]), [['ve:q1', 60_000], ['cr:Ana Ríos', 100_000]]); assert.equal(h.ventas, 160_000);
  assert.deepEqual(D.detalle.sinMonto.map((x) => x.cliente), ['Beto Sanz']);
  assert.deepEqual(D.detalle.prospectos.map((x) => x.cliente).sort(), ['Ana Ríos', 'Beto Sanz', 'Octavio Ferran', 'Pasada Tarde']);
  assert.deepEqual(D.detalle.cotizaciones.map((x) => x.cliente).sort(), ['Ana Ríos', 'Febrero SA', 'Octavio Ferrán · Club']);
  // Beto (three days) and Carla (never) are late; the one from this morning is not judged yet
  assert.equal(h.consultas, 4); assert.equal(h.aTiempo, 2); assert.deepEqual(D.detalle.respuestas.filter((x) => !x.aTiempo).map((x) => [x.cliente, x.sin]), [['Beto Sanz', false], ['Carla Díaz', true]]);
  assert.deepEqual(D.detalle.porSemana.map((x) => x.dias), [2, 2, 1, 0]); assert.equal((await mesDe(env, 'luis', '2027-02', T('2027-02-03'))).hechos.ventas, 90_000);
});

test('Luis logs and turns in; only the owner approves, and an approved month no longer moves', async () => {
  const { a, env } = await enero(), luis = { persona: 'luis' }, eric = { dueno: true, nombre: 'Eric' };
  const post = (ruta, cuerpo, quien, ahora) => api(env, { metodo: 'POST', ruta: `/kpis${ruta}`, url: new URL('https://x/'), cuerpo, quien, ahora }), V = { tipo: 'visita', quien: 'Hotel Rosa', contacto: 'Ema Paz', clase: 'Hotel o concierge', para: 'aliado', siguiente: 'Mandar tarifas', fecha: '2027-01-20', nota: 'Quiere tarifas.' };
  let r = await post('/registro', V, luis, T('2027-01-20')); assert.equal(r.cuerpo.hechos.visitas, 1);
  assert.equal((await post('/registro', V, luis, T('2027-01-20') + 5000)).cuerpo.hechos.visitas, 1);                         // a double tap
  assert.equal((await post('/registro', { ...V, fecha: '2027-01-25' }, luis, T('2027-01-20'))).status, 400);                 // tomorrow
  assert.equal((await post('/registro', { tipo: 'vino', quien: 'Eva', monto: '$15,000', fecha: '2027-01-20' }, luis, T('2027-01-20'))).cuerpo.bono, 5);
  assert.equal((await post('/entregar', { m: '2027-01' }, luis, T('2027-01-20'))).status, 400);
  r = await post('/entregar', { m: '2027-01' }, luis, T('2027-01-29', '21:00')); assert.equal(r.cuerpo.hechos.reporte, 100); assert.equal(r.cuerpo.entregado, '2027-01-29');
  for (const ruta of ['/aprobar', '/reabrir', '/venta', '/venta/cuenta']) assert.equal((await post(ruta, { m: '2027-01', cliente: 'X', monto: 1e6 }, luis, T('2027-02-01'))).status, 403, ruta);
  assert.equal((await post('/aprobar', { m: '2027-01' }, eric, T('2027-01-31'))).status, 400); assert.equal((await post('/aprobar', { m: '2026-12' }, eric, T('2027-01-02'))).status, 400);
  // the owner takes one sale out and adds one
  assert.equal((await post('/venta/cuenta', { m: '2027-01', ref: 've:q1', si: false }, eric, T('2027-02-01'))).cuerpo.hechos.ventas, 100_000);
  assert.equal((await post('/venta', { m: '2027-01', cliente: 'Beto Sanz', monto: '50,000' }, eric, T('2027-02-01'))).cuerpo.hechos.ventas, 150_000);
  r = await post('/aprobar', { m: '2027-01', conducta: true, incidencias: 1, nota: 'Buen mes.' }, eric, T('2027-02-01')); const t = r.cuerpo.total; assert.equal(r.cuerpo.resta, 10); assert.equal(r.cuerpo.nota, 'Buen mes.');
  a.db.exec("DELETE FROM conversaciones"); assert.equal((await mesDe(env, 'luis', '2027-01', T('2027-02-09'))).total, t);
  assert.equal((await post('/registro', V, luis, T('2027-02-02'))).status, 400); assert.equal((await post('/venta', { m: '2027-01', cliente: 'X', monto: 5 }, eric, T('2027-02-02'))).status, 400);
  assert.equal((await post('/reabrir', { m: '2027-01' }, eric, T('2027-02-02'))).cuerpo.aprobado, null);
});

test('the note stays hidden from him until the month is approved, and a late report is worth half', async () => {
  const { env } = await enero(), r = await api(env, { metodo: 'POST', ruta: '/kpis/entregar', url: new URL('https://x/'), cuerpo: { m: '2027-01' }, quien: { persona: 'luis' }, ahora: T('2027-02-01') });
  assert.equal(r.cuerpo.hechos.reporte, 50); assert.equal(r.cuerpo.nota, ''); assert.equal(r.cuerpo.dueno, false);
});

test('only his own link opens his month: not the team\'s, not another person\'s', async () => {
  const { env } = await enero(), ahora = T('2027-01-31'), pide = async (filtro, resto) => { const t = await firmarLista(env, filtro, ahora); return listaApp(new Request(`https://x/s/${t}/${resto}`), env, t, resto, ahora); };
  assert.equal((await pide({ persona: 'luis' }, 'api/kpis')).status, 200); assert.equal(await (await pide({ persona: 'luis' }, 'mes')).text(), 'asset /mes');
  for (const f of [{ equipo: 'eventos' }, { persona: 'melanie' }, 'eventos']) { assert.equal((await pide(f, 'api/kpis')).status, 404); assert.equal((await pide(f, 'mes')).status, 302); }
  assert.equal((await listaApp(new Request('https://x/s/falso/api/kpis'), env, 'falso', 'api/kpis', ahora)).status, 410);
  assert.ok(puedeAprobarKpis({ KPI_APROBAR: 'eric@x.com' }, { email: 'Eric@x.com' })); assert.ok(!puedeAprobarKpis({ KPI_APROBAR: 'eric@x.com' }, { email: 'melanie@x.com' })); assert.ok(!puedeAprobarKpis({}, { email: '' }));
});

test('small sales count once, the restaurant is flagged, and his two answers travel with the report', async () => {
  const { env } = await enero(), luis = { persona: 'luis' }, eric = { dueno: true, nombre: 'Eric' }, hoy = T('2027-01-29');
  const post = (ruta, cuerpo, quien = luis, ahora = hoy) => api(env, { metodo: 'POST', ruta: `/kpis${ruta}`, url: new URL('https://x/'), cuerpo, quien, ahora }), V = (quien, clase, monto) => post('/registro', { tipo: 'venta', quien, clase, monto, fecha: '2027-01-20' });
  assert.equal((await V('Julio Cabrales', 'Pedida de mano', 1400)).cuerpo.hechos.ventas, 161_400);
  let r = (await V('Lidia Vergara', 'Restaurante', 3452)).cuerpo; assert.equal(r.hechos.ventas, 164_852); assert.equal(r.hechos.porRevisar, 3452); assert.equal(r.hechos.vino, 0);
  assert.equal((await V('Ana Ríos', 'Recorrido privado', 9000)).status, 409);   // already won in the CRM
  const lara = r.detalle.ventas.find((v) => v.revisar).ref; r = (await post('/venta/cuenta', { m: '2027-01', ref: lara, si: false }, eric)).cuerpo; assert.equal(r.hechos.ventas, 161_400); assert.equal(r.hechos.porRevisar, 0);
  assert.equal((await post('/registro', { tipo: 'visita', para: 'aliado', clase: 'Hotel o concierge', siguiente: 'Mandar tarifas', quien: 'Hotel Rosa', fecha: '2027-01-20', nota: 'Quiere tarifas.' })).status, 400);   // no contact, not a valid visit
  await post('/entregar', { m: '2027-01', obstaculos: 'Falta plan de datos.', plan: 'Cuatro hoteles.' });
  r = (await post('/entregar', { m: '2027-01', obstaculos: 'Falta plan de datos y iPad.', plan: 'Cuatro hoteles.' }, luis, T('2027-02-03'))).cuerpo;
  assert.equal(r.obstaculos, 'Falta plan de datos y iPad.'); assert.equal(r.entregado, '2027-01-29'); assert.equal(r.hechos.reporte, 100);   // editing later is not late
});

test('two versions of the same proposal are one quote', async () => {
  const { v, env } = await enero(), antes = (await mesDe(env, 'luis', '2027-01', T('2027-01-31'))).hechos.cotizaciones;
  v.db.exec("INSERT INTO quotes (id, por, cliente, evento, estado, data) VALUES ('v2', 'Luis Quezada', 'Febrero SA', 'Cena', 'enviada', '{}'), ('v3', 'Luis Quezada', 'Febrero SA', 'Posada', 'enviada', '{}')"); v.db.exec("UPDATE quote_hitos SET en = '2027-01-28 18:00:00' WHERE quote_id IN ('v2', 'v3')");
  assert.equal((await mesDe(env, 'luis', '2027-01', T('2027-01-31'))).hechos.cotizaciones, antes + 1);
});

test('one deal, one sale: a payment never comes in, a shared name is asked, and only something added counts, marked', async () => {
  const { a, env } = await enero(), luis = { persona: 'luis' };
  a.db.exec("INSERT INTO kpi_tratos (persona, cliente, detalle, fecha, monto) VALUES ('luis', 'Petra y Mauro', 'Boda', '2026-05-09', 100000)");
  const post = (o) => api(env, { metodo: 'POST', ruta: '/kpis/registro', url: new URL('https://x/'), cuerpo: { tipo: 'venta', clase: 'Evento pequeño', monto: 25_000, fecha: '2027-01-20', ...o }, quien: luis, ahora: T('2027-01-20') });
  const antes = (await mesDe(env, 'luis', '2027-01', T('2027-01-20'))).hechos.ventas;
  let r = await post({ quien: 'petra y mauro' }); assert.equal(r.status, 409); assert.match(r.cuerpo.error, /mayo de 2026/);
  r = await post({ quien: 'Boda Petra' }); assert.equal(r.status, 409); assert.equal(r.cuerpo.cerca.length, 1);                      // asks
  assert.equal((await post({ quien: 'Otro Cliente' })).status, 409);                                                                 // Melanie's, in Velada
  const lista = (await api(env, { metodo: 'GET', ruta: '/kpis/tratos', url: new URL('https://x/'), quien: luis, ahora: T('2027-01-20') })).cuerpo.tratos;
  assert.ok(!lista.some((x) => x.cliente === 'Otro Cliente')); const petra = lista.find((x) => x.cliente === 'Petra y Mauro').ref;
  assert.equal((await post({ trato: petra, que: 'pago' })).status, 400); assert.equal((await post({ trato: 've:q2', que: 'extra', nota: 'Tornaboda' })).status, 400);
  assert.equal((await mesDe(env, 'luis', '2027-01', T('2027-01-20'))).hechos.ventas, antes);
  r = await post({ trato: petra, que: 'extra', nota: 'Tornaboda del domingo', monto: 7000 }); assert.equal(r.cuerpo.hechos.ventas, antes + 7000); assert.equal(r.cuerpo.hechos.porRevisar, 7000);
  r = await post({ quien: 'Petra Lozano', otro: true, monto: 2000 }); assert.equal(r.cuerpo.hechos.porRevisar, 9000);
});

test('an old deal put in Velada now does not count again', async () => {
  const { a, env } = await enero(); a.db.exec("INSERT INTO kpi_tratos (persona, cliente, fecha) VALUES ('luis', 'Octavio Ferrán', '2026-06-01')");
  const D = await mesDe(env, 'luis', '2027-01', T('2027-01-31')); assert.equal(D.hechos.ventas, 100_000); assert.equal(D.detalle.ventas[0].repetida, 'antes');
});

test('cancellations: an open month drops the sale; an approved one stays and the month of the cancellation pays, once', async () => {
  const { a, v, env } = await enero(), luis = { persona: 'luis' }, eric = { dueno: true, nombre: 'Eric' };
  const post = (ruta, cuerpo, quien, ahora) => api(env, { metodo: 'POST', ruta: `/kpis${ruta}`, url: new URL('https://x/'), cuerpo, quien, ahora });
  const pasa = (id, estado, f) => { v.db.prepare('UPDATE quotes SET estado = ? WHERE id = ?').run(estado, id); v.db.prepare('UPDATE quote_hitos SET en = ? WHERE id = (SELECT max(id) FROM quote_hitos WHERE quote_id = ?)').run(utc(f), id); };
  const venta = { tipo: 'venta', quien: 'Pilar Montes', clase: 'Recorrido privado', fecha: '2027-01-20', monto: 10_000 };
  let r = await post('/registro', venta, luis, T('2027-01-20')); assert.equal(r.cuerpo.hechos.ventas, 170_000); const rg = r.cuerpo.detalle.ventas.find((x) => x.id).ref;

  // open month: a reason is a must, the sale leaves, and undoing it brings it back
  assert.equal((await post('/cancelar', { m: '2027-01', ref: rg, fecha: '2027-01-22' }, luis, T('2027-01-22'))).status, 400);
  assert.equal((await post('/cancelar', { m: '2027-01', ref: rg, fecha: '2027-01-10', motivo: 'Precio' }, luis, T('2027-01-22'))).status, 400);
  r = await post('/cancelar', { m: '2027-01', ref: rg, fecha: '2027-01-22', motivo: 'Precio' }, luis, T('2027-01-22'));
  assert.equal(r.cuerpo.hechos.ventas, 160_000); assert.equal(r.cuerpo.hechos.canceladas, 0); assert.equal(r.cuerpo.detalle.cancelaciones.length, 1);
  r = await post('/cancelar/quitar', { m: '2027-01', id: r.cuerpo.detalle.cancelaciones[0].id }, luis, T('2027-01-22')); assert.equal(r.cuerpo.hechos.ventas, 170_000);
  // one in Velada is cancelled in Velada, and the CRM's in the CRM
  assert.match((await post('/cancelar', { m: '2027-01', ref: 've:q1', fecha: '2027-01-22', motivo: 'Precio' }, luis, T('2027-01-22'))).cuerpo.error, /Velada/);
  assert.match((await post('/cancelar', { m: '2027-01', ref: 'cr:Ana Ríos', fecha: '2027-01-22', motivo: 'Precio' }, luis, T('2027-01-22'))).cuerpo.error, /CRM/);

  // January approved, then the quote and the logged sale fall through in February
  assert.equal((await post('/aprobar', { m: '2027-01' }, eric, T('2027-02-02'))).cuerpo.hechos.ventas, 170_000);
  pasa('q1', 'cancelada', T('2027-02-10'));
  let F = await mesDe(env, 'luis', '2027-02', T('2027-02-11')); assert.equal(F.hechos.ventas, 90_000); assert.equal(F.hechos.canceladas, 60_000);
  assert.equal(F.calif.ventas, 0, '30,000 net is under the floor'); assert.deepEqual(F.comision, { pct: 3, monto: 2700 }); assert.equal(F.faltan.find((x) => x.que === 'ventas').falta, 10_000);
  assert.equal((await mesDe(env, 'luis', '2027-01', T('2027-02-11'))).hechos.ventas, 170_000);
  // no reason, no report
  assert.match((await post('/entregar', { m: '2027-02' }, luis, T('2027-02-25'))).cuerpo.error, /Octavio/);
  r = await post('/cancelar', { m: '2027-02', ref: 've:q1', motivo: 'Falla nuestra', nota: 'Se cruzaron fechas' }, luis, T('2027-02-25')); assert.equal(r.cuerpo.detalle.cancelaciones[0].motivo, 'Falla nuestra');
  assert.equal((await post('/entregar', { m: '2027-02' }, luis, T('2027-02-25'))).status, undefined);
  // only the owner waives it
  const id = r.cuerpo.detalle.cancelaciones[0].id; assert.equal((await post('/cancelar/perdonar', { m: '2027-02', id, si: true }, luis, T('2027-02-25'))).status, 403);
  assert.equal((await post('/cancelar/perdonar', { m: '2027-02', id, si: true }, eric, T('2027-02-25'))).cuerpo.hechos.canceladas, 0);
  assert.equal((await post('/cancelar/perdonar', { m: '2027-02', id, si: false }, eric, T('2027-02-25'))).cuerpo.hechos.canceladas, 60_000);
  r = await post('/cancelar', { m: '2027-02', ref: rg, fecha: '2027-02-20', motivo: 'Clima' }, luis, T('2027-02-25')); assert.equal(r.cuerpo.hechos.canceladas, 70_000);
  // reopening January does not take it off twice
  await post('/reabrir', { m: '2027-01' }, eric, T('2027-02-26')); assert.equal((await mesDe(env, 'luis', '2027-01', T('2027-02-26'))).hechos.ventas, 170_000);
  await post('/aprobar', { m: '2027-01' }, eric, T('2027-02-26')); assert.equal((await mesDe(env, 'luis', '2027-02', T('2027-02-26'))).hechos.canceladas, 70_000);
  // February approved: March is untouched, and a client who cancelled may buy again, marked
  await post('/aprobar', { m: '2027-02' }, eric, T('2027-03-02')); assert.equal((await mesDe(env, 'luis', '2027-03', T('2027-03-03'))).hechos.canceladas, 0);
  assert.equal((await post('/cancelar', { m: '2027-02', ref: rg, motivo: 'Precio' }, luis, T('2027-03-03'))).status, 400);
  r = await post('/registro', { ...venta, fecha: '2027-03-03' }, luis, T('2027-03-03')); assert.equal(r.cuerpo.hechos.ventas, 10_000); assert.match(r.cuerpo.detalle.ventas[0].aviso, /canceló/);
});

test('cancellations: never below zero; a sale that comes back is restored; an old deal and a wrong tap cost nothing', async () => {
  const { a, v, env } = await enero(), eric = { dueno: true, nombre: 'Eric' }, luis = { persona: 'luis' };
  const post = (ruta, cuerpo, quien, ahora) => api(env, { metodo: 'POST', ruta: `/kpis${ruta}`, url: new URL('https://x/'), cuerpo, quien, ahora });
  const crm = (estado, f) => { a.db.prepare('UPDATE conversaciones SET estado = ? WHERE id = ?').run(estado, 'Ana Ríos'); a.db.prepare("INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES ('Ana Ríos', ?, '', 'Luis Quezada (liga)', ?)").run(estado, f); };
  crm('perdida', T('2027-01-13', '12:20')); assert.equal((await mesDe(env, 'luis', '2027-01', T('2027-01-14'))).detalle.cancelaciones.length, 0, 'put right within the hour'); crm('ganada', T('2027-01-13', '12:30'));
  await post('/aprobar', { m: '2027-01' }, eric, T('2027-02-02'));
  crm('perdida', T('2027-03-05')); v.db.prepare("DELETE FROM quotes WHERE id = 'q1'").run();
  let M = await mesDe(env, 'luis', '2027-03', T('2027-03-06')); assert.equal(M.hechos.canceladas, 160_000); assert.equal(M.calif.ventas, 0); assert.equal(M.puntos.ventas, 0);
  crm('ganada', T('2027-03-08')); M = await mesDe(env, 'luis', '2027-03', T('2027-03-09'));
  assert.equal(M.hechos.canceladas, 60_000); assert.equal(M.hechos.ventas, 0, 'it already counted in January'); assert.equal(M.detalle.ventas[0].repetida, 'antes');
  a.db.prepare("INSERT INTO kpi_tratos (persona, cliente, detalle, fecha, monto) VALUES ('luis', 'Rosa Vela', 'Boda', '2026-06-10', 90000)").run();
  const t = (await api(env, { metodo: 'GET', ruta: '/kpis/tratos', url: new URL('https://x/'), quien: luis, ahora: T('2027-03-10') })).cuerpo.tratos.find((x) => x.cliente === 'Rosa Vela'); assert.equal(t.donde, '');
  const r = await post('/cancelar', { m: '2027-03', ref: t.ref, fecha: '2027-03-09', motivo: 'Fecha' }, luis, T('2027-03-10')); assert.equal(r.cuerpo.hechos.canceladas, 60_000); assert.equal(r.cuerpo.detalle.cancelaciones.find((x) => x.ref === t.ref).resta, false);
});

test('cancellations: a deal in both apps falls once, in an open month', async () => {
  const { a, v, env } = await enero(); v.db.prepare("UPDATE quotes SET estado = 'cancelada' WHERE id = 'q1'").run(); v.db.prepare("UPDATE quote_hitos SET en = ? WHERE id = (SELECT max(id) FROM quote_hitos WHERE quote_id = 'q1')").run(utc(T('2027-01-25')));
  let D = await mesDe(env, 'luis', '2027-01', T('2027-01-26')); assert.equal(D.hechos.ventas, 100_000); assert.deepEqual(D.detalle.cancelaciones.map((x) => x.ref), ['ve:q1']);
  a.db.prepare("UPDATE conversaciones SET estado = 'perdida' WHERE id = 'Octavio Ferran'").run(); a.db.prepare("INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES ('Octavio Ferran', 'perdida', '', 'Luis Quezada (liga)', ?)").run(T('2027-01-26'));
  D = await mesDe(env, 'luis', '2027-01', T('2027-01-27')); assert.equal(D.detalle.cancelaciones.length, 1);
});

test('visits are outreach: coordinating a sold event is refused, a next step is a must, and the doubtful ones wait for Eric', async () => {
  const { env } = await enero(), luis = { persona: 'luis' }, eric = { dueno: true, nombre: 'Eric' }, B = { tipo: 'visita', para: 'aliado', clase: 'Wedding planner', quien: 'Bodas Lucero', contacto: 'Nora Lucero', nota: 'Tiene tres bodas.', siguiente: 'Invitarla a comer', fecha: '2027-01-20' };
  const post = (ruta, cuerpo, quien = luis) => api(env, { metodo: 'POST', ruta: `/kpis${ruta}`, url: new URL('https://x/'), cuerpo, quien, ahora: T('2027-01-25') }), V = (o) => post('/registro', { ...B, ...o });
  for (const o of [{ para: 'evento' }, { para: '' }, { siguiente: '' }, { clase: 'DJ' }, { para: 'cliente' }]) assert.equal((await V(o)).status, 400, JSON.stringify(o));
  let r = (await V({})).cuerpo; assert.equal(r.hechos.visitas, 1); assert.equal(r.hechos.visitasRevisar, 0); assert.equal(r.detalle.visitas[0].siguiente, 'Invitarla a comer');
  r = (await V({ fecha: '2027-01-22' })).cuerpo; assert.match(r.detalle.visitas[1].aviso, /Segunda/);
  r = (await V({ clase: 'Otro aliado', quien: 'Sonido Norte', contacto: 'Iker Paz' })).cuerpo; r = (await V({ para: 'cliente', clase: 'Pareja', quien: 'Ana Ríos', contacto: 'Ana Ríos' })).cuerpo;
  assert.equal(r.hechos.visitas, 4); assert.equal(r.hechos.visitasRevisar, 3); const ref = r.detalle.visitas.find((v) => /vendido/.test(v.aviso)).ref;
  assert.equal((await post('/venta/cuenta', { m: '2027-01', ref, si: false })).status, 403);
  r = (await post('/venta/cuenta', { m: '2027-01', ref, si: false }, eric)).cuerpo; assert.equal(r.hechos.visitas, 3); assert.equal(r.hechos.visitasRevisar, 2);
});

test('the history before Pulso: only the owner until shown, doubts stay out of the total, and only he settles them', async () => {
  const { a, env } = await enero(), luis = { persona: 'luis' }, eric = { dueno: true, nombre: 'Eric' }, url = new URL('https://x/'), ahora = T('2027-01-20');
  const ver = (quien) => api(env, { metodo: 'GET', ruta: '/kpis/historial', url, quien, ahora }), post = (r, cuerpo, quien = eric) => api(env, { metodo: 'POST', ruta: `/kpis/historial${r}`, url, cuerpo, quien, ahora });
  assert.equal((await ver(eric)).status, 404); assert.equal((await mesDe(env, 'luis', '2027-01', ahora, true)).historial, false);
  a.db.exec(`INSERT INTO kpi_historial (persona, mes, reportado, notas) VALUES ('luis', '', 0, '["Nota"]'), ('luis', '2026-08', 90000, '[]')`);
  a.db.exec(`INSERT INTO kpi_historial_lineas (persona, mes, cliente, monto, cuenta) VALUES ('luis', '2026-08', 'Rita Sol', 50000, 'si'), ('luis', '2026-08', 'Coro Alba', 7000, 'duda'), ('luis', '2026-08', 'Pago viejo', 25000, 'no'), ('luis', '', 'Iris Mar', 0, 'duda')`);
  assert.equal((await ver(luis)).status, 404); assert.equal((await mesDe(env, 'luis', '2027-01', ahora)).historial, false); assert.equal((await mesDe(env, 'luis', '2027-01', ahora, true)).historial, true);
  let h = (await ver(eric)).cuerpo; assert.deepEqual([h.meses[0].nuevas, h.meses[0].dudas, h.meses[0].reportado, h.retomar.length], [50000, 7000, 90000, 1]);
  const id = h.meses[0].lineas.find((x) => x.cuenta === 'duda').id; assert.equal((await post('/linea', { id, cuenta: 'si' }, luis)).status, 403); assert.equal((await post('/mostrar', { si: true }, luis)).status, 403);
  h = (await post('/linea', { id, cuenta: 'si' })).cuerpo; assert.equal(h.meses[0].nuevas, 57000); assert.equal(h.meses[0].dudas, 0);
  await post('/mostrar', { si: true }); assert.equal((await ver(luis)).cuerpo.dueno, false);
});
