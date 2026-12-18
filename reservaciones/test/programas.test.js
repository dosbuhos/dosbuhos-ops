import test from 'node:test';
import assert from 'node:assert/strict';
import { propia, growth, reserva, cuenta, ms } from './d1.js';
import { programas, guardarPrograma, desdeExperiencia, cambiarEstado, descartar, proponer, guardarIdeas, escribir, ventana, contexto, api, equilibrio, diasDe, culinario } from '../src/programas.js';
import { CATALOGO, delMes, estimar, adelantoDe } from '../src/catalogo.js';
import { adelanto } from '../src/difusion.js';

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
    assert.ok(x.siembra ? estimar(x).personas === 0 && estimar(x).siembra : estimar(x).personas > 0, x.c);
    // who with, and how it gets out: never only ads and email (Eric, 17 Dec 2026)
    assert.ok(x.ali && x.ali.length > 20 && Array.isArray(x.dif) && x.dif.length >= 1 && x.dif.every((p) => typeof p === 'string' && p.length > 10), `${x.c} sin aliados o difusión`);
    assert.ok(x.dif.some((p) => !/^(Klaviyo|anuncios)/i.test(p)), x.c);
  }
  assert.ok(CATALOGO.filter((x) => x.con).length >= 8);
});

test('a plan sets how far ahead an experience starts: its earliest «N semanas antes» step', () => {
  assert.equal(adelanto(['Una semana antes: x', '4 meses antes: y', 'Después: z']), 120);
  assert.equal(adelanto(['6 semanas antes: a', '2 semanas antes: b', 'El día: c']), 42);
  assert.equal(adelanto(['Siempre: x', 'Cada mes: y']), null);
  assert.equal(adelanto([]), null);
  assert.equal(adelantoDe(CATALOGO.find((x) => x.c === 'cocina-invitada')), 56);
  assert.equal(adelantoDe(CATALOGO.find((x) => x.c === 'visita-once')), 21);              // no timed step: three weeks
  // a dated experience shows up in the month its plan starts: the writers' lunch of 11 Feb, ten weeks ahead, in December
  assert.ok(exp('2026-12', 'comida-escritores').prepara && !exp('2026-11', 'comida-escritores'));
});

test('the month: the seeded programs, the experiences that fit it (dated ones announced ahead), and none for a past month', async () => {
  const { d1 } = propia(), g = growth();
  const r = await programas({ DB: d1, GROWTH: g.d1 }, HOY, { dinero: true });
  assert.equal(r.mes, '2026-12'); assert.deepEqual([r.anterior, r.siguiente], ['2026-11', '2027-01']);
  assert.deepEqual(r.programas.map((p) => p.titulo).sort(), ['Catas Contrapunto', 'Eventos del Círculo', 'Tarjeta VIP San Miguel']);
  assert.ok(r.calendario && r.calendario.mes === '2026-12' && Array.isArray(r.calendario.dias) && !('ritmo' in r));   // the band's month day by day (V9)
  assert.deepEqual(r.programas.find((p) => p.titulo === 'Catas Contrapunto').objetivos, ['dias-flojos', 'vender-vino']);
  const s = r.sugerencias.map((x) => x.titulo);
  assert.ok(s.includes('Brindis temprano') && s.includes('Rosca, vino y el niño') && s.includes('Jueves de huerta'));
  assert.ok(r.sugerencias.find((x) => x.titulo === 'Rosca, vino y el niño').prepara);
  assert.ok(!r.sugerencias.some((x) => x.f && x.f < HOY));
  assert.ok(r.sugerencias.every((x) => (x.estimado.siembra || x.estimado.personas > 0) && x.estimado.pesos >= 0 && x.precio >= 0));
  assert.ok(r.sugerencias.every((x) => x.aliados && x.difusion.length));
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

test('programming an experience: a dated one from when its plan starts, a weekly one through its season, once', async () => {
  const { d1 } = propia(), env = { DB: d1 };
  const v = desdeExperiencia(exp('2027-01', 'hilera-para-dos'), '2027-01', HOY);                // its plan starts 6 weeks ahead
  assert.deepEqual([v.tipo, v.desde, v.hasta, v.meta_personas, v.cuando], ['promocion', '2027-01-03', '2027-02-14', 48, '14 de febrero']);
  assert.match(v.aliados, /florista/); assert.equal(v.difusion.split('\n').length, CATALOGO.find((x) => x.c === 'hilera-para-dos').dif.length);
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
  // a month still ahead shows the last 30 days, not an empty window (Eric, 18 Dec)
  assert.equal(ventana({ tipo: 'continuo', desde: '2026-08-01' }, HOY, '2027-01').texto, 'en los últimos 30 días');
  assert.equal(ventana({ tipo: 'continuo', desde: '2026-08-01' }, HOY, '2027-01').hasta, HOY);
  assert.equal(ventana({ tipo: 'continuo', desde: '2027-01-15' }, HOY, '2027-01'), null);   // not begun: nothing to show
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
  const estacional = r.sugerencias.find((x) => !x.f), fechada = r.sugerencias.find((x) => x.f), plan = (x) => adelantoDe(CATALOGO.find((c) => c.c === x.clave.split(':')[1]));
  const antes = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
  assert.equal(estacional.lanzar, antes('2027-01-01', plan(estacional))); if (fechada) assert.equal(fechada.lanzar, antes(fechada.f, plan(fechada)));
  const visita = r.sugerencias.find((x) => x.clave.startsWith('exp:visita-once:')); if (visita) assert.equal(visita.lanzar, '2026-12-11');   // no timed step: three weeks
  assert.equal((await programas({ DB: d1, GROWTH: g.d1 }, HOY, { mes: '2026-12' })).sugerencias.filter((x) => !x.f).every((x) => x.lanzar === null), true);   // this month: no deadline
});

test('Claude writes the brief and the image prompt, and they are kept', async () => {
  const { d1 } = propia(); let pedido = '';
  const fetcher = async (u, o) => { pedido = JSON.parse(o.body).messages[0].content; return new Response(JSON.stringify({ content: [{ type: 'text', text: 'Qué es: la cata de los viernes.' }] })); };
  const env = { DB: d1, ANTHROPIC_API_KEY: 'k' };
  const r = await escribir(env, 1, 'brief', AHORA, fetcher);
  assert.equal(r.ok, true); assert.match(pedido, /Catas Contrapunto/); assert.match(pedido, /La cata comparativa de los viernes/);
  assert.equal((await d1.prepare('SELECT brief FROM programas WHERE id=1').first()).brief, 'Qué es: la cata de los viernes.');
  await escribir(env, 1, 'imagen', AHORA, fetcher); assert.match(pedido, /LECHUZA/); assert.match(pedido, /capilla ·/); assert.doesNotMatch(pedido, /YA EXISTE/);
  await escribir(env, 1, 'imagen', AHORA, fetcher); assert.match(pedido, /YA EXISTE ESTA VERSIÓN/);   // Otra versión: another direction
  // another program of the same month already used a trick: the next image text is steered away from it
  const p1 = await d1.prepare('SELECT desde FROM programas WHERE id=1').first();
  await d1.prepare("INSERT INTO programas (titulo, tipo, estado, desde, hasta, prompt_imagen, creada, actualizada) VALUES ('Otro', 'promocion', 'activo', ?, ?, 'Truco: Escala · Enfoque 1: sin lugar', 1, 1)").bind(p1.desde, p1.desde).run();
  await escribir(env, 1, 'imagen', AHORA, fetcher); assert.match(pedido, /YA USADOS EN OTRAS PIEZAS DEL MES: Escala\./);
  assert.match((await escribir(env, 1, 'otra', AHORA, fetcher)).error, /No sé/);
});

test('Claude proposes three experiences for the month without saving them; the team keeps the ones it picks; another model when the first fails or answers nothing', async () => {
  const { d1 } = propia(), g = growth(), modelos = []; let pedido = '', vacio = false;
  const ideas = [1, 2, 3].map((n) => ({ titulo: `Idea ${n}`, gancho: 'g', experiencia: 'e', formato: 'f', objetivos: ['temporada-baja', 'nada'], dia_semana: n === 1 ? 4 : 1, cupo: 20, sesiones: 2, llenado: 0.5, precio: 900, presupuesto: 1000, producto: 'idea',
    aliados: n === 1 ? 'Un chef de Querétaro que cocina con Lalo.' : '', difusion: n === 1 ? ['6 semanas antes: colaboración de Instagram con el chef.', '  ', 'Conserjes de hotel.'] : [], medir: 'm' }));
  const fetcher = async (u, o) => { const b = JSON.parse(o.body); modelos.push(b.model); pedido = b.messages[0].content;
    assert.equal(b.tools[0].name, 'proponer_experiencias'); assert.equal(b.tool_choice.type, 'auto');
    if (b.model === 'claude-opus-5-5') return vacio ? new Response(JSON.stringify({ content: [], stop_reason: 'end_turn' })) : new Response('{}', { status: 404 });
    return new Response(JSON.stringify({ content: [{ type: 'tool_use', name: 'proponer_experiencias', input: { ideas } }] })); };
  const env = { DB: d1, GROWTH: g.d1, ANTHROPIC_API_KEY: 'k' };
  const r = await proponer(env, { mes: '2027-01', objetivo: 'temporada-baja', pide: 'algo para los miércoles, con música' }, HOY, AHORA, fetcher);
  assert.equal(r.ok, true); assert.equal(r.ideas.length, 3); assert.deepEqual(modelos, ['claude-opus-5-5', 'claude-sonnet-5-5']);
  assert.match(pedido, /enero de 2027/); assert.match(pedido, /Temporada baja/); assert.match(pedido, /Poda de invierno/); assert.match(pedido, /para los miércoles, con música/);
  assert.match(pedido, /personas con reservación/); assert.match(pedido, /ya pasó: que se pueda anunciar/);         // January's day to announce was 11 Dec
  assert.match(pedido, /No la hagamos solos/); assert.match(pedido, /Rosewood/); assert.match(pedido, /conserjes de hotel y agencias/);   // partners and how it gets out
  assert.match(pedido, /Hoy es jueves 17 de diciembre de 2026\./); assert.match(pedido, /en semanas antes de la experiencia/);      // so its steps can set the day to start
  assert.deepEqual([r.ideas[0].aliados, r.ideas[0].difusion], ['Un chef de Querétaro que cocina con Lalo.', ['6 semanas antes: colaboración de Instagram con el chef.', 'Conserjes de hotel.']]);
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
  assert.deepEqual([i1.aliados, i1.difusion, i1.lanzar], ['Un chef de Querétaro que cocina con Lalo.', ['6 semanas antes: colaboración de Instagram con el chef.', 'Conserjes de hotel.'], '2026-11-20']);
  assert.equal(ene.programas.some((x) => x.titulo === 'Idea 2'), false);
  assert.match((await guardarIdeas(env, { mes: '2027-01', ideas: [] }, HOY, 'Eric', AHORA)).error, /al menos una/);
  assert.match((await proponer(env, { mes: '2026-11' }, HOY, AHORA, fetcher)).error, /ya pasó/);
});

test('who with and how it gets out: kept with each program, from the catalog, the form and the seed; partner experiences rank up', async () => {
  const { d1 } = propia(), g = growth(), env = { DB: d1, GROWTH: g.d1 };
  // the three programs that were running got theirs
  const dic = await programas(env, HOY, { mes: '2026-12' }), catas = dic.programas.find((x) => x.titulo === 'Catas Contrapunto');
  assert.match(catas.aliados, /sommelier/i); assert.equal(catas.difusion.length, 5); assert.equal(catas.con, '');   // 0023 added its calendar of themes
  assert.match(catas.difusion[4], /temas de los viernes de los dos meses siguientes/);
  // January: the guest chef and the hotels are offered, with their tag; the travel agents' morning brings no guests that day
  const ene = await programas(env, HOY, { mes: '2027-01' }), s = (c) => ene.sugerencias.find((x) => x.clave.startsWith(`exp:${c}:`));
  assert.equal(s('cocina-invitada').con, 'Con chef invitado'); assert.equal(s('tarde-huespedes').con, 'Con hoteles');
  assert.equal(s('cocina-invitada').lanzar, '2026-11-06');                                    // 8 weeks before January
  assert.deepEqual([s('agentes-viaje').estimado.personas, s('agentes-viaje').estimado.siembra], [0, true]);
  assert.ok(ene.sugerencias.slice(0, 8).some((x) => x.con));                                  // a partner one is near the top
  // programmed: it keeps who with and the plan, its tag, and the day to start by
  const v = desdeExperiencia(exp('2027-01', 'cocina-invitada'), '2027-01', HOY), r = await guardarPrograma(env, v, 'Eric', AHORA);
  let p = (await programas(env, HOY, { mes: '2027-01' })).programas.find((x) => x.id === r.id);
  assert.deepEqual([p.con, p.difusion, p.lanzar], ['Con chef invitado', CATALOGO.find((x) => x.c === 'cocina-invitada').dif, '2026-11-06']);
  assert.match(p.aliados, /Quince, Francisca/);
  // a dated one counts from its date, not from the day it starts running
  const e2 = desdeExperiencia(exp('2027-01', 'comida-escritores'), '2027-01', HOY), r2 = await guardarPrograma(env, e2, 'Eric', AHORA);
  assert.equal(e2.desde, HOY);                                                                 // ten weeks before 11 Feb was 3 Dec
  p = (await programas(env, HOY, { mes: '2027-02' })).programas.find((x) => x.id === r2.id);
  assert.equal(p.lanzar, '2026-12-03');
  // the team's form: one step per line, blank lines dropped; its first timed step sets the day to start
  await guardarPrograma(env, { id: r.id, difusion: '3 semanas antes: Atención San Miguel.\n\n  Conserjes de hotel.  \n', aliados: 'Francisca' }, 'Eric', AHORA);
  p = (await programas(env, HOY, { mes: '2027-01' })).programas.find((x) => x.id === r.id);
  assert.deepEqual([p.aliados, p.difusion, p.lanzar], ['Francisca', ['3 semanas antes: Atención San Miguel.', 'Conserjes de hotel.'], '2026-12-11']);
});

test('its hours against comparable weeks, what a discount needs to pay for itself, and what to watch before giving', async () => {
  const { d1 } = propia(), g = growth(), env = { DB: d1, GROWTH: g.d1 };
  // Thursdays and Fridays: before it started, 4 people at 11:30 and 30 at 14:00; since 10 Dec, 9 at 11:30 and 30 at 14:00
  for (const f of ['2026-11-19', '2026-11-20', '2026-11-26', '2026-11-27', '2026-12-03', '2026-12-04', '2026-12-10', '2026-12-11']) {
    cuenta(g.db, { fecha: f, hora: '11:30', comensales: f >= '2026-12-10' ? 9 : 4 }); cuenta(g.db, { fecha: f, hora: '14:00', comensales: 30 }); }
  const x = desdeExperiencia(exp('2026-12', 'cata-madrugadora'), '2026-12', HOY);
  assert.deepEqual([x.dias, x.hora_desde, x.hora_hasta, x.descuento, x.codigo, x.costo, x.tipo], ['4,5', '11:00', '13:00', 25, 'EARLY25', 120, 'continuo']);
  const r = await guardarPrograma(env, { ...x, desde: '2026-12-10' }, 'Eric', AHORA);
  const ver = await programas(env, HOY, { mes: '2026-12', dinero: true }), p = ver.programas.find((y) => y.id === r.id);
  assert.deepEqual([p.dias, p.horaDesde, p.codigo], [[4, 5], '11:00', 'EARLY25']);
  const h = p.numeros.horario;
  assert.deepEqual([h.dias, h.prom, h.todoDia, h.diasBase, h.base, h.todoBase], [2, 9, 39, 6, 4, 34]);
  // 4 already came at 25% of $705 ($176 each) and one more leaves $705 - $176 - $120 = $409; with $1,500 over its 7 days, 3 more a day
  assert.deepEqual([p.equilibrio.dar, p.equilibrio.aporta, p.equilibrio.porDia, p.equilibrio.extra], [176, 409, 3, 5]);
  const sinDinero = (await programas(env, HOY, { mes: '2026-12' })).programas.find((y) => y.id === r.id).equilibrio;
  assert.equal(sinDinero.dar, undefined); assert.equal(sinDinero.porDia, 3);
  assert.deepEqual(equilibrio({ precio: 500, descuento: 25, costo: 100 }, { diasBase: 4, base: 8, dias: 0 }, HOY).porDia, 4);   // the strategy's example: 8 × 125 / 275, four more
  assert.deepEqual(equilibrio({ precio: 500, descuento: 25 }, null, HOY), { falta: 'costo' });
  assert.equal(equilibrio({ precio: 300, descuento: 50, costo: 200 }, { diasBase: 4, base: 8 }, HOY).perdida, true);
  // a gift on a weekday that fills on its own, and two gifts on the same days and hours
  const lleno = await guardarPrograma(env, { titulo: 'Copa del sábado', tipo: 'promocion', desde: '2026-12-01', hasta: '2026-12-31', dias: ['6'], regalo: 90 }, 'Eric', AHORA);
  const copa = await guardarPrograma(env, desdeExperiencia(exp('2026-12', 'primera-copa'), '2026-12', HOY), 'Eric', AHORA);
  const otra = (await programas(env, HOY, { mes: '2026-12' })).programas.find((y) => y.id === copa.id);
  assert.match(otra.avisos.map((a) => a.texto).join(' '), /Se cruza con «Tarjeta VIP San Miguel» y «Cata madrugadora»: no se suman/);   // the VIP card gives every day
  const ctx = { porDia: [{ dia: 3, p: 10 }, { dia: 4, p: 12 }, { dia: 5, p: 14 }, { dia: 6, p: 40 }, { dia: 0, p: 38 }] };
  const { avisosDe } = await import('../src/programas.js');
  assert.match(avisosDe({ id: lleno.id, descuento: null, regalo: 90, dias: '6', desde: '2026-12-01', hasta: '2026-12-31' }, ctx, [])[0].texto, /Los sábado suelen llenarse solos/);
  assert.deepEqual(avisosDe({ regalo: 90, dias: '4,5', hora_desde: '11:00', hora_hasta: '12:00' }, ctx, []), []);      // the morning: what is empty
  // the suggestions that give: their break-even from the last weeks of their hours
  const s = (await programas(env, HOY, { mes: '2027-01', dinero: true })).sugerencias.find((y) => y.clave.startsWith('exp:aperitivo-vinedos:'));
  assert.deepEqual([s.codigo, s.regalo, s.dias, s.equilibrio.base], ['APERITIVO21', 90, [4, 5], 5.3]);   // (6 × 4 + 2 × 9) / 8
  // an experience on one weekday keeps it when programmed (18 Dec: it was lost); one on two keeps both
  const jh = await guardarPrograma(env, desdeExperiencia(exp('2026-12', 'jueves-huerta'), '2026-12', HOY), 'Eric', AHORA);
  const fila = await d1.prepare('SELECT dia_semana, dias FROM programas WHERE id=?').bind(jh.id).first();
  assert.deepEqual([fila.dia_semana, fila.dias], [4, '']);
  assert.deepEqual(diasDe(await d1.prepare('SELECT * FROM programas WHERE id=?').bind(r.id).first()), [4, 5]);
  // the form sends an empty list to mean every day
  await guardarPrograma(env, { id: jh.id, dias: [] }, 'Eric', AHORA);
  assert.equal((await d1.prepare('SELECT dia_semana FROM programas WHERE id=?').bind(jh.id).first()).dia_semana, null);
  // the form: weekdays as a list, one of them kept as the weekday too; bad hours refused
  const f = await guardarPrograma(env, { id: r.id, dias: ['5'] }, 'Eric', AHORA);
  assert.equal(diasDe(await d1.prepare('SELECT * FROM programas WHERE id=?').bind(f.id).first()).join(), '5');
  assert.match((await guardarPrograma(env, { id: r.id, hora_desde: '11', hora_hasta: '' }, 'Eric', AHORA)).error, /11:00/);
  assert.match((await guardarPrograma(env, { id: r.id, hora_desde: '13:00', hora_hasta: '11:00' }, 'Eric', AHORA)).error, /después/);
});

test('the year-end wine counts purchases, not people', async () => {
  const x = exp('2026-12', 'regala-dos-buhos');
  assert.deepEqual(estimar(x), { personas: 60, pesos: 86400, razon: 'Unas 60 compras de $1,800 en promedio', unidad: 'compras' });
  assert.ok(!exp('2026-12', 'burbujas').prepara);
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

test("an idea of the catalog gets its texts before it is programmed, a meal gets the kitchen's brief, and programming it keeps them", async () => {
  const { d1 } = propia(), g = growth(); let pedido = '';
  const fetcher = async (u, o) => { pedido = JSON.parse(o.body).messages[0].content; return new Response(JSON.stringify({ content: [{ type: 'text', text: `texto ${pedido.length}` }] })); };
  const env = { DB: d1, GROWTH: g.d1, ANTHROPIC_API_KEY: 'k' }, mes = '2027-02';
  const comida = delMes(mes, HOY).find((x) => culinario({ clave: x.clave }));
  assert.ok(comida, 'February has a meal among its ideas');
  const r = await api(env, { metodo: 'POST', ruta: '/programa/escribir', url: new URL('http://x'), cuerpo: { sugerencia: comida.clave, mes, que: 'cocina' }, yo: { nombre: 'Eric', ventas: true, gerencia: true, admin: true }, hoy: HOY, ahora: AHORA, fetcher });
  assert.equal(r.cuerpo.ok, true); assert.match(pedido, /brief creativo/); assert.match(pedido, /Lalo/); assert.match(pedido, new RegExp(comida.t));
  const m = await programas(env, HOY, { mes }), s = m.sugerencias.find((x) => x.clave === comida.clave);
  assert.equal(s.culinario, true); assert.match(s.cocina, /^texto /); assert.equal(s.brief, '');
  const p = await api(env, { metodo: 'POST', ruta: '/programa', url: new URL('http://x'), cuerpo: { sugerencia: comida.clave, mes }, yo: { nombre: 'Eric', ventas: true, gerencia: true, admin: true }, hoy: HOY, ahora: AHORA, fetcher });
  assert.match((await d1.prepare('SELECT brief_cocina FROM programas WHERE id=?').bind(p.cuerpo.id).first()).brief_cocina, /^texto /);
  assert.equal(culinario({ titulo: 'Cata a ciegas con Ángel', recursos: '[]' }), false);
});
