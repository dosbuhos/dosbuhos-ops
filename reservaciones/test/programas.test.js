import test from 'node:test';
import assert from 'node:assert/strict';
import { propia, growth, reserva, ms } from './d1.js';
import { programas, guardarPrograma, desdeExperiencia, cambiarEstado, descartar, proponer, guardarIdeas, escribir, ventana, contexto, api } from '../src/programas.js';
import { CATALOGO, delMes, estimar } from '../src/catalogo.js';

const HOY = '2026-12-17', AHORA = Date.parse('2026-12-17T16:00:00Z');
const orden = (db, uuid, fecha, total, desc = 0) => db.prepare(`INSERT INTO pos_orders (uuid, store_uuid, created_at, local_date, status, total_minor, taxes_minor, discounts_minor, fetched_at) VALUES (?, 's', 0, ?, 'FINISHED', ?, 0, ?, 0)`).run(uuid, fecha, total, desc);
const item = (db, uuid, ord, fecha, nombre, q, total) => db.prepare(`INSERT INTO pos_items (uuid, order_uuid, local_date, item_name, quantity, total_minor, subtotal_minor, status, fetched_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', 0)`).run(uuid, ord, fecha, nombre, q, total, total);
const exp = (mes, c) => delMes(mes, HOY).find((x) => x.c === c);

test('every experience of the catalog is complete, and no dated one falls on a closed day', () => {
  const claves = new Set();
  for (const x of CATALOGO) {
    assert.ok(!claves.has(x.c), x.c); claves.add(x.c);
    assert.ok(x.t && x.g && x.e && x.fmt && x.med && x.obj.length, x.c);
    assert.ok(x.f || (x.m && x.m.length), x.c);
    if (x.f) assert.ok(![1, 2].includes(new Date(`${x.f}T12:00:00Z`).getUTCDay()), `${x.c} cae en lunes o martes`);
    if (x.dia != null) assert.ok(![1, 2].includes(x.dia), x.c);
    assert.ok(estimar(x).personas > 0, x.c);
  }
});

test('the month: the seeded programs, the experiences that fit it (dated ones announced ahead), and none for a past month', async () => {
  const { d1 } = propia(), g = growth();
  const r = await programas({ DB: d1, GROWTH: g.d1 }, HOY, { dinero: true });
  assert.equal(r.mes, '2026-12'); assert.deepEqual([r.anterior, r.siguiente], ['2026-11', '2027-01']);
  assert.deepEqual(r.programas.map((p) => p.titulo).sort(), ['Catas Contrapunto', 'Eventos del Círculo', 'Tarjeta VIP San Miguel']);
  assert.deepEqual(r.programas.find((p) => p.titulo === 'Catas Contrapunto').objetivos, ['dias-flojos', 'vender-vino']);
  const s = r.sugerencias.map((x) => x.titulo);
  assert.ok(s.includes('Brindis temprano') && s.includes('Rosca, vino y el niño') && s.includes('Jueves de huerta'));
  assert.ok(r.sugerencias.find((x) => x.titulo === 'Rosca, vino y el niño').prepara);
  assert.ok(!r.sugerencias.some((x) => x.f && x.f < HOY));
  assert.ok(r.sugerencias.every((x) => x.estimado.personas > 0 && x.estimado.pesos >= 0 && x.precio >= 0));
  const enero = await programas({ DB: d1, GROWTH: g.d1 }, HOY, { mes: '2027-01' });
  assert.ok(enero.sugerencias.some((x) => x.titulo === 'Poda de invierno') && !enero.sugerencias.some((x) => x.titulo === 'Brindis temprano'));
  assert.equal((await programas({ DB: d1, GROWTH: g.d1 }, HOY, { mes: '2026-11' })).sugerencias.length, 0);
});

test('money and prices: pesos only for the owners, prices not for hosts', async () => {
  const { d1 } = propia(), g = growth(), env = { DB: d1, GROWTH: g.d1 };
  await guardarPrograma(env, desdeExperiencia(exp('2026-12', 'brindis-31'), '2026-12', HOY), 'Eric', AHORA);
  const sin = await programas(env, HOY, { dinero: false }), anf = await programas(env, HOY, { dinero: false, precios: false });
  const p = sin.programas.find((x) => x.titulo === 'Brindis temprano');
  assert.ok(!('metaPesos' in p) && !('presupuesto' in p) && !('pesos' in p.estimado) && p.precio === 650 && p.metaPersonas === 48);
  assert.ok(sin.sugerencias.every((x) => !('presupuesto' in x) && !('pesos' in x.estimado)));
  assert.ok(anf.programas.every((x) => !('precio' in x)) && anf.sugerencias.every((x) => !('precio' in x)));
});

test('programming an experience: a dated one from three weeks before its date, a weekly one through its season, once', async () => {
  const { d1 } = propia(), env = { DB: d1 };
  const v = desdeExperiencia(exp('2027-01', 'hilera-para-dos'), '2027-01', HOY);
  assert.deepEqual([v.tipo, v.desde, v.hasta, v.meta_personas, v.cuando], ['promocion', '2027-01-24', '2027-02-14', 48, '14 de febrero']);
  const poda = desdeExperiencia(exp('2027-01', 'poda'), '2027-01', HOY);
  assert.deepEqual([poda.tipo, poda.desde, poda.hasta, poda.dia_semana, poda.cuando], ['continuo', '2027-01-01', '2027-02-28', 6, 'Cada sábado']);
  const huerta = desdeExperiencia(exp('2026-12', 'jueves-huerta'), '2026-12', HOY);
  assert.deepEqual([huerta.tipo, huerta.desde, huerta.hasta], ['continuo', HOY, null]);
  const r = await guardarPrograma(env, v, 'Eric', AHORA);
  assert.equal(r.ok, true);
  assert.match((await guardarPrograma(env, v, 'Eric', AHORA)).error, /ya está/);
  const p = await d1.prepare('SELECT * FROM programas WHERE id=?').bind(r.id).first();
  assert.deepEqual([p.objetivos, p.precio, JSON.parse(p.estimado).personas], ['llenar-mes,marca,vender-vino', 1900, 48]);
  const g = growth(), ene = await programas({ DB: d1, GROWTH: g.d1 }, HOY, { mes: '2027-01' });
  assert.ok(!ene.sugerencias.some((x) => x.titulo === 'Una hilera para dos') && ene.programas.some((x) => x.titulo === 'Una hilera para dos'));
});

test('a promotion needs a name and sane dates; a standing one may end with its season; pause, end, discard', async () => {
  const { d1 } = propia(), env = { DB: d1 };
  assert.match((await guardarPrograma(env, { titulo: 'x', desde: HOY, hasta: HOY }, 'E', AHORA)).error, /nombre/);
  assert.match((await guardarPrograma(env, { titulo: 'Posadas', desde: HOY }, 'E', AHORA)).error, /termina/);
  assert.match((await guardarPrograma(env, { titulo: 'Posadas', desde: HOY, hasta: '2026-12-01' }, 'E', AHORA)).error, /antes de empezar/);
  assert.equal((await guardarPrograma(env, { titulo: 'Una idea suelta', estado: 'idea', desde: HOY }, 'E', AHORA)).ok, true);   // an idea needs no end
  const r = await guardarPrograma(env, { titulo: 'Brunch dominical', tipo: 'continuo', desde: HOY, hasta: '2027-01-31', dia_semana: '0', objetivos: ['comunidad', 'otra'], meta_personas: '40', precio: '$1,200' }, 'E', AHORA);
  let p = await d1.prepare('SELECT * FROM programas WHERE id=?').bind(r.id).first();
  assert.deepEqual([p.hasta, p.dia_semana, p.objetivos, p.meta_personas, p.precio], ['2027-01-31', 0, 'comunidad', 40, 1200]);
  await guardarPrograma(env, { id: r.id, solo_efectivo: '1' }, 'E', AHORA); assert.equal((await d1.prepare('SELECT solo_efectivo FROM programas WHERE id=?').bind(r.id).first()).solo_efectivo, 1);
  await guardarPrograma(env, { id: r.id, solo_efectivo: '0' }, 'E', AHORA); assert.equal((await d1.prepare('SELECT solo_efectivo FROM programas WHERE id=?').bind(r.id).first()).solo_efectivo, 0);
  assert.equal((await cambiarEstado(env, r.id, 'pausado', HOY, 'E', AHORA)).ok, true);
  assert.equal((await cambiarEstado(env, r.id, 'terminado', HOY, 'E', AHORA)).ok, true);
  p = await d1.prepare('SELECT estado, hasta FROM programas WHERE id=?').bind(r.id).first();
  assert.deepEqual([p.estado, p.hasta], ['terminado', HOY]);
  assert.match((await cambiarEstado(env, r.id, 'idea', HOY, 'E', AHORA)).error, /No sé/);
  assert.equal((await descartar(env, { id: r.id }, HOY, 'E', AHORA)).ok, true);
  assert.equal((await descartar(env, { sugerencia: exp('2026-12', 'sobremesa').clave, mes: '2026-12' }, HOY, 'E', AHORA)).ok, true);
  const g = growth(), dic = await programas({ DB: d1, GROWTH: g.d1 }, HOY, {});
  assert.ok(!dic.programas.some((x) => x.titulo === 'Brunch dominical') && !dic.sugerencias.some((x) => x.titulo === 'Sobremesa de residentes'));
  assert.ok((await programas({ DB: d1, GROWTH: g.d1 }, HOY, { mes: '2027-01' })).sugerencias.some((x) => x.titulo === 'Sobremesa de residentes'));   // only that month
});

test('the numbers: units of its Parrot item against last year (a standing one, in the month), and the discount it cost', async () => {
  const { d1 } = propia(), g = growth();
  await d1.prepare("UPDATE programas SET descuento=10 WHERE titulo='Tarjeta VIP San Miguel'").run();
  orden(g.db, 'o1', '2026-12-11', 116000); item(g.db, 'i1', 'o1', '2026-12-11', 'Cata Comparativa Viernes', 4, 116000);
  orden(g.db, 'o0', '2025-12-12', 58000); item(g.db, 'i0', 'o0', '2025-12-12', 'CATA COMPARATIVA VIERNES', 2, 58000);
  orden(g.db, 'oN', '2026-11-20', 58000); item(g.db, 'iN', 'oN', '2026-11-20', 'Cata Comparativa Viernes', 3, 58000);
  orden(g.db, 'o2', '2026-12-12', 90000, 10000); orden(g.db, 'o3', '2026-12-13', 50000, 0); orden(g.db, 'o4', '2026-12-14', 45000, 5000);
  const pago = (uuid, ord, tipo) => g.db.prepare("INSERT INTO pos_payments (uuid, order_uuid, local_date, status, payment_type, amount_minor, fetched_at) VALUES (?, ?, '2026-12-12', 'PAID', ?, 1000, 0)").run(uuid, ord, tipo);
  pago('p2', 'o2', 'Pay TDC'); pago('p4', 'o4', 'Cash');                               // the VIP card is cash only (migration 0020)
  const r = await programas({ DB: d1, GROWTH: g.d1 }, HOY, { dinero: true });
  const c = r.programas.find((p) => p.titulo === 'Catas Contrapunto'), v = r.programas.find((p) => p.titulo === 'Tarjeta VIP San Miguel');
  assert.deepEqual(c.numeros.vendido, { u: 4, neto: 1160, antes: { u: 2, neto: 580 } });
  assert.equal(c.numeros.ventana, 'en lo que va del mes'); assert.equal(c.logrado, 4);
  assert.deepEqual([v.numeros.descuento.cuentas, v.numeros.descuento.regalado, v.numeros.descuento.conTarjeta, v.numeros.descuento.regaladoTarjeta, v.soloEfectivo], [2, 150, 1, 100, true]);
  const h = await programas({ DB: d1, GROWTH: g.d1 }, HOY, { dinero: false });
  assert.deepEqual(h.programas.find((p) => p.titulo === 'Catas Contrapunto').numeros.vendido, { u: 4, antes: { u: 2 } });
  assert.deepEqual(h.programas.find((p) => p.titulo === 'Tarjeta VIP San Miguel').numeros.descuento, { pct: 10, cuentas: 2, conTarjeta: 1 });
});

test('the measuring window: a promotion from its start to today, a standing one the month in view', () => {
  assert.deepEqual(ventana({ tipo: 'promocion', desde: '2026-12-10', hasta: '2026-12-31' }, HOY), { desde: '2026-12-10', hasta: HOY, texto: 'desde que empezó' });
  assert.equal(ventana({ tipo: 'promocion', desde: '2027-01-31', hasta: '2027-02-15' }, HOY), null);
  assert.deepEqual(ventana({ tipo: 'continuo', desde: '2026-08-01' }, HOY, '2026-11'), { desde: '2026-11-01', hasta: '2026-11-30', texto: 'en noviembre' });
  assert.equal(ventana({ tipo: 'continuo', desde: '2026-08-01' }, HOY, '2027-01'), null);
});

test('the context: low season and slow weekdays from the guest counts', async () => {
  const g = growth(), poner = (f, n) => g.db.prepare('INSERT INTO pos_daily_history (local_date, guests, net_minor, source, orders, total_minor, loaded_at) VALUES (?, ?, 0, ?, 1, 0, 0)').run(f, n, 'wansoft');
  for (let y = 2024; y <= 2025; y++) for (let m = 1; m <= 12; m++) for (let d = 1; d <= 20; d++) poner(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, m === 1 ? 20 : 40);
  for (let i = 0; i < 70; i++) { const f = new Date(Date.parse('2026-06-01T12:00:00Z') + i * 86400000), w = f.getUTCDay(); if (w === 1 || w === 2) continue; poner(f.toISOString().slice(0, 10), w === 3 || w === 4 ? 15 : 60); }
  const c = await contexto({ GROWTH: g.d1 }, '2026-12-17', '2027-01');
  assert.equal(c.temporada, 'baja'); assert.deepEqual(c.flojos, [3, 4]); assert.equal(c.finde, 60);
  assert.equal((await contexto({ GROWTH: g.d1 }, '2026-12-17', '2027-03')).temporada, 'media');
});

test('the agenda: what is booked for this month and the eleven after it, beside the same month a year before, the day to announce by, and how far ahead people book', async () => {
  const { d1 } = propia(), g = growth(), poner = (f, n) => g.db.prepare('INSERT INTO pos_daily_history (local_date, guests, net_minor, source, orders, total_minor, loaded_at) VALUES (?, ?, 0, ?, 1, 0, 0)').run(f, n, 'wansoft');
  // a year before: December 2025 and January 2026 whole (20 days of 38 and of 41), February 2026 with too few days to say
  for (let d = 1; d <= 20; d++) { const dd = String(d).padStart(2, '0'); poner(`2025-12-${dd}`, 38); poner(`2026-01-${dd}`, 41); }
  for (let d = 1; d <= 9; d++) poner(`2026-02-0${d}`, 30);
  // on the books: 4 people this month, 6 + 4 in January (the cancelled 8 and the walk-in do not count), none after
  reserva(g.db, { fecha: '2026-12-20', personas: 4, estado: 'confirmed' });
  reserva(g.db, { fecha: '2027-01-09', personas: 6, estado: 'created' });
  reserva(g.db, { fecha: '2027-01-23', personas: 4, estado: 'confirmed' });
  reserva(g.db, { fecha: '2027-01-16', personas: 8, estado: 'cancelled' });
  reserva(g.db, { fecha: '2027-01-16', personas: 3, estado: 'confirmed', origen: 'walk-in' });
  // the last 90 days: 27 bookings made 3 days ahead, 2 made 20 days ahead, 1 made 40 days ahead
  for (let i = 0; i < 30; i++) { const f = `2026-12-${String(1 + (i % 15)).padStart(2, '0')}`, antes = i < 27 ? 3 : i < 29 ? 20 : 40; reserva(g.db, { fecha: f, estado: 'completed', creada: ms(f) - antes * 86_400_000 }); }
  const r = await programas({ DB: d1, GROWTH: g.d1 }, HOY, { mes: '2027-01' });
  assert.equal(r.contexto.agenda.length, 12); assert.equal(r.contexto.agenda[11].mes, '2027-11');                 // a year ahead
  assert.deepEqual(r.contexto.agenda.slice(0, 4).map((a) => [a.mes, a.reservadas, a.reservas, a.anioAntes, a.lanzar]),
    [['2026-12', 4, 1, 760, null], ['2027-01', 10, 2, 820, '2026-12-11'], ['2027-02', 0, 0, null, '2027-01-11'], ['2027-03', 0, 0, null, '2027-02-08']]);
  assert.equal(r.contexto.agenda[0].servidos, null);                                          // no guest count this month: unknown, not 0
  assert.deepEqual(r.contexto.anticipacion, { reservas: 30, en14: 0.9, en30: 29 / 30 });
  // a seasonal idea for January had to be announced by 11 Dec: the page says "Anunciar ya"; a dated one, three weeks before its date
  const estacional = r.sugerencias.find((x) => !x.f), fechada = r.sugerencias.find((x) => x.f);
  assert.equal(estacional.lanzar, '2026-12-11'); if (fechada) assert.equal(fechada.lanzar, new Date(Date.parse(`${fechada.f}T12:00:00Z`) - 21 * 86_400_000).toISOString().slice(0, 10));
  assert.equal((await programas({ DB: d1, GROWTH: g.d1 }, HOY, { mes: '2026-12' })).sugerencias.filter((x) => !x.f).every((x) => x.lanzar === null), true);   // this month: no deadline
});

test('Claude writes the brief and the image prompt, and they are kept', async () => {
  const { d1 } = propia(); let pedido = '';
  const fetcher = async (u, o) => { pedido = JSON.parse(o.body).messages[0].content; return new Response(JSON.stringify({ content: [{ type: 'text', text: 'Qué es: la cata de los viernes.' }] })); };
  const env = { DB: d1, ANTHROPIC_API_KEY: 'k' };
  const r = await escribir(env, 1, 'brief', AHORA, fetcher);
  assert.equal(r.ok, true); assert.match(pedido, /Catas Contrapunto/); assert.match(pedido, /La cata comparativa de los viernes/);
  assert.equal((await d1.prepare('SELECT brief FROM programas WHERE id=1').first()).brief, 'Qué es: la cata de los viernes.');
  await escribir(env, 1, 'imagen', AHORA, fetcher); assert.match(pedido, /image generator/);
  assert.match((await escribir(env, 1, 'otra', AHORA, fetcher)).error, /No sé/);
});

test('Claude proposes three experiences for the month without saving them; the team keeps the ones it picks; another model when the first fails or answers nothing', async () => {
  const { d1 } = propia(), g = growth(), modelos = []; let pedido = '', vacio = false;
  const ideas = [1, 2, 3].map((n) => ({ titulo: `Idea ${n}`, gancho: 'g', experiencia: 'e', formato: 'f', objetivos: ['temporada-baja', 'nada'], dia_semana: n === 1 ? 4 : 1, cupo: 20, sesiones: 2, llenado: 0.5, precio: 900, presupuesto: 1000, producto: 'idea', medir: 'm' }));
  const fetcher = async (u, o) => { const b = JSON.parse(o.body); modelos.push(b.model); pedido = b.messages[0].content;
    assert.equal(b.tools[0].name, 'proponer_experiencias'); assert.equal(b.tool_choice.type, 'auto');
    if (b.model === 'claude-opus-5-5') return vacio ? new Response(JSON.stringify({ content: [], stop_reason: 'end_turn' })) : new Response('{}', { status: 404 });
    return new Response(JSON.stringify({ content: [{ type: 'tool_use', name: 'proponer_experiencias', input: { ideas } }] })); };
  const env = { DB: d1, GROWTH: g.d1, ANTHROPIC_API_KEY: 'k' };
  const r = await proponer(env, { mes: '2027-01', objetivo: 'temporada-baja', pide: 'algo para los miércoles, con música' }, HOY, AHORA, fetcher);
  assert.equal(r.ok, true); assert.equal(r.ideas.length, 3); assert.deepEqual(modelos, ['claude-opus-5-5', 'claude-sonnet-5-5']);
  assert.match(pedido, /enero de 2027/); assert.match(pedido, /Temporada baja/); assert.match(pedido, /Poda de invierno/); assert.match(pedido, /para los miércoles, con música/);
  assert.match(pedido, /personas con reservación/); assert.match(pedido, /ya pasó: que se pueda anunciar/);         // January's day to announce was 11 Dec
  assert.deepEqual([r.ideas[0].objetivos, r.ideas[0].diaSemana, r.ideas[0].estimado.personas, r.ideas[1].diaSemana], [['temporada-baja'], 4, 20, null]);   // never a closed day
  assert.equal((await programas(env, HOY, { mes: '2027-01' })).programas.filter((x) => x.estado === 'idea').length, 0);   // nothing kept yet
  // the first model answering nothing is the same as failing
  vacio = true; modelos.length = 0;
  assert.equal((await proponer(env, { mes: '2027-01' }, HOY, AHORA, fetcher)).ok, true); assert.deepEqual(modelos, ['claude-opus-5-5', 'claude-sonnet-5-5']);
  // the team keeps two
  const k = await guardarIdeas(env, { mes: '2027-01', ideas: [r.ideas[0], r.ideas[2]] }, HOY, 'Eric', AHORA);
  assert.equal(k.ok, true); assert.equal(k.ids.length, 2);
  const ene = await programas(env, HOY, { mes: '2027-01', dinero: true }), i1 = ene.programas.find((x) => x.titulo === 'Idea 1');
  assert.deepEqual([i1.estado, i1.objetivos, i1.diaSemana, i1.metaPersonas, i1.estimado.pesos], ['idea', ['temporada-baja'], 4, 20, 18000]);
  assert.equal(ene.programas.some((x) => x.titulo === 'Idea 2'), false);
  assert.match((await guardarIdeas(env, { mes: '2027-01', ideas: [] }, HOY, 'Eric', AHORA)).error, /al menos una/);
  assert.match((await proponer(env, { mes: '2026-11' }, HOY, AHORA, fetcher)).error, /ya pasó/);
});

test('the routes: hosts read but change nothing, money is the owners to set', async () => {
  const { d1 } = propia(), g = growth(), env = { DB: d1, GROWTH: g.d1 }, url = new URL('https://x/api/programas?m=2027-01');
  const base = { hoy: HOY, ahora: AHORA, url };
  assert.equal((await api(env, { ...base, metodo: 'GET', ruta: '/programas', yo: { rol: 'Anfitrión' } })).cuerpo.mes, '2027-01');
  assert.equal((await api(env, { ...base, metodo: 'POST', ruta: '/programa/estado', cuerpo: { id: 1, estado: 'pausado' }, yo: { rol: 'Anfitrión' } })).status, 403);
  const s = await api(env, { ...base, metodo: 'POST', ruta: '/programa', cuerpo: { sugerencia: exp('2027-01', 'poda').clave, mes: '2027-01' }, yo: { rol: 'Ventas', nombre: 'Luis' } });
  assert.equal(s.cuerpo.ok, true);
  await api(env, { ...base, metodo: 'POST', ruta: '/programa', cuerpo: { id: s.cuerpo.id, meta_pesos: '1', presupuesto: '2', precio: '1500' }, yo: { rol: 'Ventas', nombre: 'Luis' } });
  const p = await d1.prepare('SELECT meta_pesos, presupuesto, precio, por FROM programas WHERE id=?').bind(s.cuerpo.id).first();
  assert.deepEqual([p.meta_pesos, p.presupuesto, p.precio, p.por], [63000, 2000, 1500, 'Luis']);
  assert.equal((await api(env, { ...base, metodo: 'POST', ruta: '/programa', cuerpo: { sugerencia: 'exp:nada:2027-01', mes: '2027-01' }, yo: { rol: 'Ventas' } })).status, 404);
  assert.equal(await api(env, { ...base, metodo: 'GET', ruta: '/otra', yo: {} }), null);
});
