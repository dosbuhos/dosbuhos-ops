import test from 'node:test';
import assert from 'node:assert/strict';
import { propia, velada } from './d1.js';
import { api, estadoDe, ponerAlDia, habiles, semanaDe, cronBuzon, TOPE_PROSPECTOS } from '../src/buzon-eventos.js';
import { mesDe } from '../src/kpis.js';

const T = (f, h = '12:00') => Date.parse(`${f}T${h}:00-06:00`), HOY = T('2027-01-20'), U = new URL('https://x/');
const LUIS = { nombre: 'Luis Quezada', luis: true, dueno: false }, ERIC = { nombre: 'Eric Maycotte', luis: false, dueno: true }, MEL = { nombre: 'Melanie Harris', luis: false, dueno: false };
function armar() {
  const a = propia(), env = { DB: a.d1, VELADA: velada().d1, HUB_SECRET: 's' };
  const lead = (id, f, o = {}) => { a.db.prepare("INSERT INTO conversaciones (id, canal, fuente, creada, actualizada, area, asignado, nombre, pregunta, estado, valor, valor_fijo, seguimiento, contacto, estado_en) VALUES (?, ?, 'Instagram', ?, ?, 'eventos', ?, ?, 'Boda', ?, ?, ?, 1, ?, ?)").run(id, o.canal ?? 'chat', f, f, o.de ?? 'luis', o.nombre ?? id, o.estado ?? '', o.valor ?? null, o.fijo ?? 0, o.contacto ?? '4150000000', o.en ?? null);
    if (o.mov) a.db.prepare("INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES (?, ?, '', 'Luis Quezada', ?)").run(id, o.estado, o.mov); };
  const va = (yo, ruta, cuerpo, ahora = HOY) => api(env, { metodo: cuerpo ? 'POST' : 'GET', ruta, url: U, cuerpo, yo, ahora });
  const abiertas = async (yo = LUIS, ahora = HOY) => (await estadoDe(env, 'luis', yo, ahora)).preguntas.filter((q) => q.abierta);
  return { a, env, lead, va, abiertas };
}

test('Pulso asks about leads that stopped, the biggest first, five at a time, and never twice', async () => {
  const { a, lead, env, abiertas } = armar();
  for (let i = 1; i <= 7; i++) lead(`Prospecto ${i}`, T('2027-01-04'), { estado: 'contactado', valor: i * 10_000, mov: T('2027-01-10') });
  lead('Fresco', T('2027-01-10'), { estado: 'contactado', valor: 999_000, mov: T('2027-01-19') }); lead('De Melanie', T('2027-01-04'), { estado: 'contactado', de: 'melanie', mov: T('2027-01-04') });
  let xs = await abiertas(); assert.equal(xs.length, TOPE_PROSPECTOS); assert.deepEqual(xs.map((q) => q.lead).sort(), ['Prospecto 3', 'Prospecto 4', 'Prospecto 5', 'Prospecto 6', 'Prospecto 7']);
  assert.equal(xs[0].vence, '2027-01-22'); assert.equal((await ponerAlDia(env, 'luis', HOY)).esperan, 2);
  await Promise.all([ponerAlDia(env, 'luis', HOY), ponerAlDia(env, 'luis', HOY)]); assert.equal(a.db.prepare('SELECT count(*) AS n FROM ev_preguntas').get().n, 5);
  // moved in the CRM: its question goes by itself and the next one takes the place
  a.db.prepare("INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES ('Prospecto 7', 'contactado', '', 'Luis Quezada', ?)").run(HOY);
  xs = await abiertas(); assert.deepEqual(xs.map((q) => q.lead).sort(), ['Prospecto 2', 'Prospecto 3', 'Prospecto 4', 'Prospecto 5', 'Prospecto 6']);
  assert.equal(habiles('2027-01-22', 2), '2027-01-26');   // Friday plus two business days
});

test('his answer moves the lead\'s card, signed by him, and "later" waits for its day', async () => {
  const { a, lead, va, abiertas } = armar(); lead('Ana Ríos', T('2027-01-04'), { estado: 'contactado', mov: T('2027-01-10') }); lead('Beto Sanz', T('2027-01-15'), {});
  const xs = await abiertas(), ana = xs.find((q) => q.lead === 'Ana Ríos'), beto = xs.find((q) => q.lead === 'Beto Sanz'); assert.equal(beto.tipo, 'sin');
  assert.equal((await va(LUIS, '/ev/responder', { id: beto.id, opcion: 'contactado', nota: 'si' })).status, 400);
  assert.equal((await va(ERIC, '/ev/responder', { id: beto.id, opcion: 'contactado', nota: 'Le mandé fechas.' })).status, 403);
  assert.ok(!(await va(LUIS, '/ev/responder', { id: beto.id, opcion: 'contactado', nota: 'Le mandé fechas.' })).status); assert.deepEqual({ ...a.db.prepare("SELECT estado, atiende, nota FROM conversaciones WHERE id = 'Beto Sanz'").get() }, { estado: 'contactado', atiende: 'Luis Quezada', nota: 'Le mandé fechas.' });
  assert.equal((await va(LUIS, '/ev/responder', { id: beto.id, opcion: 'contactado', nota: 'Otra vez lo mismo.' })).status, 409);
  assert.equal((await va(LUIS, '/ev/responder', { id: ana.id, opcion: 'despues', fecha: '2027-01-20' })).status, 400);
  await va(LUIS, '/ev/responder', { id: ana.id, opcion: 'despues', fecha: '2027-02-10', nota: 'Regresa de viaje.' });
  assert.equal((await abiertas(LUIS, T('2027-02-09'))).filter((q) => q.lead === 'Ana Ríos').length, 0); assert.equal((await abiertas(LUIS, T('2027-02-10'))).filter((q) => q.lead === 'Ana Ríos').length, 1);
});

test('what moves his sales waits for Eric: accepted it counts, sent back it is asked again', async () => {
  const { a, lead, env, va, abiertas } = armar(); lead('Carla Díaz', T('2027-01-04'), { estado: 'ganada', valor: 50_000, mov: T('2027-01-12'), en: T('2027-01-12') });
  const q = (await abiertas()).find((x) => x.tipo === 'monto'), ventas = async () => (await mesDe(env, 'luis', '2027-01', HOY)).hechos.ventas; assert.equal(await ventas(), 0);
  await va(LUIS, '/ev/responder', { id: q.id, opcion: 'monto', monto: '$116,000' }); assert.equal(await ventas(), 0);
  assert.equal((await va(MEL, '/ev/decidir', { id: q.id, si: true })).status, 403); assert.equal((await va(LUIS, '/ev/decidir', { id: q.id, si: true })).status, 403); assert.equal((await va(ERIC, '/ev/decidir', { id: q.id, si: false })).status, 400);
  assert.equal((await va(ERIC, '/ev/cuenta')).cuerpo.n, 1); assert.equal((await va(MEL, '/ev/cuenta')).cuerpo.n, 0);
  await va(ERIC, '/ev/decidir', { id: q.id, si: false, nota: 'El contrato dice otra cosa.' });
  const otra = (await abiertas()).find((x) => x.tipo === 'monto'); assert.equal(otra.id, q.id); assert.equal(otra.notaDir, 'El contrato dice otra cosa.');
  await va(LUIS, '/ev/responder', { id: q.id, opcion: 'monto', monto: '92,800' }); await va(ERIC, '/ev/decidir', { id: q.id, si: true }); assert.equal(await ventas(), 80_000);
  assert.equal((await va(ERIC, '/ev/decidir', { id: q.id, si: true })).status, 409); assert.equal((await abiertas()).length, 0);
});

test('a flagged sale: accepted as new it is no longer in doubt; as the same one it stops counting', async () => {
  for (const [opcion, cuenta] of [['nuevo', 80_000], ['mismo', 0]]) {
    const { a, lead, env, va, abiertas } = armar(); a.db.prepare("INSERT INTO kpi_tratos (persona, cliente, detalle, fecha, monto) VALUES ('luis', 'Yanira y Omar', 'Boda', '2026-08-10', 90000)").run();
    lead('Yanira Robles', T('2027-01-04'), { estado: 'ganada', valor: 92_800, fijo: 1, mov: T('2027-01-12'), en: T('2027-01-12') });
    const q = (await abiertas()).find((x) => x.tipo === 'venta'); assert.match(q.texto, /Yanira y Omar/);
    await va(LUIS, '/ev/responder', { id: q.id, opcion, nota: 'Son otras personas.' }); await va(ERIC, '/ev/decidir', { id: q.id, si: true });
    const D = await mesDe(env, 'luis', '2027-01', HOY); assert.equal(D.hechos.ventas, cuenta); assert.equal(D.hechos.porRevisar, 0);
  }
});

test('visits: a week later Pulso asks what came of the next step; an odd one is Eric\'s call', async () => {
  const { a, env, va, abiertas } = armar(), v = (quien, fecha, aviso) => Number(a.db.prepare("INSERT INTO kpi_registros (persona, tipo, fecha, quien, clase, nota, siguiente, aviso, creado) VALUES ('luis', 'visita', ?, ?, 'Florista', 'Nos vimos', 'Mandar tarifas', ?, 1)").run(fecha, quien, aviso).lastInsertRowid);
  v('Flores Lucero', '2027-01-12', ''); v('Flores Alba', '2027-01-18', 'Segunda visita al mismo lugar'); let xs = await abiertas(); assert.deepEqual(xs.map((q) => [q.tipo, q.titulo]).sort(), [['sigue', '¿Qué pasó con Flores Lucero?'], ['visita', '¿Para qué fue la visita a Flores Alba?']]);
  const s = xs.find((q) => q.tipo === 'sigue'); await va(LUIS, '/ev/responder', { id: s.id, opcion: 'despues', fecha: '2027-01-25' }); assert.equal((await abiertas(LUIS, T('2027-01-26'))).filter((q) => q.tipo === 'sigue' && /Lucero/.test(q.titulo)).length, 1);
  const o = xs.find((q) => q.tipo === 'visita'); await va(LUIS, '/ev/responder', { id: o.id, opcion: 'explica', nota: 'Llevé las tarifas nuevas.' }); await va(ERIC, '/ev/decidir', { id: o.id, si: false });
  const h = (await mesDe(env, 'luis', '2027-01', HOY)).hechos; assert.deepEqual([h.visitas, h.visitasRevisar], [1, 0]);
});

test('the months before Pulso stay out of his Buzón until Eric shows them', async () => {
  const { a, abiertas, va } = armar(); a.db.prepare("INSERT INTO kpi_historial (persona, mes, reportado, notas, mejorar, visible) VALUES ('luis', '2026-10', 100000, '[]', '[]', 0)").run();
  a.db.prepare("INSERT INTO kpi_historial_lineas (persona, mes, cliente, detalle, monto, cuenta, nota) VALUES ('luis', '2026-10', 'Cena Aurora', '', 33000, 'duda', '')").run();
  assert.equal((await abiertas()).length, 0); a.db.prepare('UPDATE kpi_historial SET visible = 1').run(); const [q] = await abiertas(); assert.equal(q.tipo, 'hist');
  await va(LUIS, '/ev/responder', { id: q.id, opcion: 'no', nota: 'Era el segundo pago.' }); assert.equal(a.db.prepare('SELECT cuenta FROM kpi_historial_lineas').get().cuenta, 'duda');
  await va(ERIC, '/ev/decidir', { id: q.id, si: true }); assert.equal(a.db.prepare('SELECT cuenta FROM kpi_historial_lineas').get().cuenta, 'no');
});

test('questions go both ways, with "seen" marks, and only their author takes them back', async () => {
  const { va, abiertas } = armar(); await va(ERIC, '/ev/pregunta', { texto: '¿Cuándo vas a León?', vence: '2027-01-22' }); await va(ERIC, '/ev/pregunta', { texto: '¿Cuándo vas a León?', vence: '2027-01-22' });
  let [q, ...mas] = await abiertas(); assert.equal(mas.length, 0); assert.equal(q.vista, ''); await va(LUIS, '/ev/visto', { que: 'buzon', tel: true }); [q] = await abiertas(ERIC); assert.deepEqual([q.vista, q.vistaEn], ['2027-01-20', 'telefono']);
  assert.equal((await va(MEL, '/ev/pregunta/quitar', { id: q.id })).status, 403); assert.equal((await va(LUIS, '/ev/cuenta')).cuerpo.n, 1); await va(LUIS, '/ev/responder', { id: q.id, opcion: 'texto', nota: 'El jueves.' });
  assert.equal((await va(ERIC, '/ev/cuenta')).cuerpo.n, 1); await va(ERIC, '/ev/visto', { que: 'buzon' }); assert.equal((await va(ERIC, '/ev/cuenta')).cuerpo.n, 0);
  await va(LUIS, '/ev/pregunta', { texto: '¿Apruebas el 10 % de descuento?' }); q = (await abiertas(MEL)).find((x) => x.para === 'direccion'); assert.equal((await va(MEL, '/ev/cuenta')).cuerpo.n, 1); assert.equal((await va(LUIS, '/ev/responder', { id: q.id, opcion: 'texto', nota: 'Me lo apruebo yo.' })).status, 403);
  await va(MEL, '/ev/responder', { id: q.id, opcion: 'texto', nota: 'Sí, hasta el viernes.' }); assert.equal((await va(LUIS, '/ev/cuenta')).cuerpo.n, 1);
});

test('tasks: a boss gives them, Luis closes them with a note, and another date moves only if accepted', async () => {
  const { va } = armar(), una = async (yo = LUIS) => (await va(yo, '/ev')).cuerpo.tareas[0]; assert.equal((await va(LUIS, '/ev/tarea', { titulo: 'Llamar al hotel', vence: '2027-01-22' })).status, 403);
  assert.equal((await va(ERIC, '/ev/tarea', { titulo: 'Llamar al hotel', vence: '2027-01-10' })).status, 400); await va(ERIC, '/ev/tarea', { titulo: 'Llamar al hotel', vence: '2027-01-22', prioridad: 'Alta' }); let t = await una(); assert.deepEqual([t.de, t.prioridad, t.vista], ['Eric Maycotte', 'Alta', '']);
  await va(LUIS, '/ev/tarea/pide', { id: t.id, fecha: '2027-01-26', motivo: 'El gerente está de viaje.' }); assert.equal((await una()).vence, '2027-01-22'); assert.equal((await va(LUIS, '/ev/tarea/fecha', { id: t.id, si: true })).status, 403); assert.equal((await va(MEL, '/ev/cuenta')).cuerpo.n, 1);
  await va(MEL, '/ev/tarea/fecha', { id: t.id, si: true }); t = await una(); assert.deepEqual([t.vence, t.pideFecha], ['2027-01-26', '']);
  assert.equal((await va(LUIS, '/ev/tarea/hecha', { id: t.id, nota: '' })).status, 400); await va(LUIS, '/ev/tarea/hecha', { id: t.id, nota: 'Nos vemos el martes.' }); assert.equal((await una()).hecha, '2027-01-20');
});

test('the Monday review adds the week up against the one before, for the bosses only', async () => {
  const { lead, env, va } = armar(); lead('Ana Ríos', T('2027-01-04'), { estado: 'ganada', valor: 116_000, fijo: 1, mov: T('2027-01-13'), en: T('2027-01-13') }); lead('Beto Sanz', T('2027-01-04'), { estado: 'contactado', valor: 5000, mov: T('2027-01-12') });
  const w = await semanaDe(env, 'luis', '2027-01-18', HOY); assert.deepEqual([w.esta.vendido, w.pasada.vendido, w.pasada.prospectos], [0, 100_000, 2]); assert.deepEqual(w.parados.map((x) => [x.nombre, x.dias]), [['Beto Sanz', 8]]);
  assert.equal((await va(LUIS, '/ev/lunes')).status, 403); assert.equal((await va(MEL, '/ev/lunes')).cuerpo.lunes, '2027-01-18');
  assert.ok((await cronBuzon(env, HOY)).ok);
});

test('"No sé quién es" leaves the lead unanswered, and the question says where the person wrote', async () => {
  const { a, lead, va, abiertas } = armar(); lead('Juan', T('2027-01-15'), { contacto: '' }); const [q] = await abiertas(); assert.match(q.texto, /Escribió por Instagram el 15 de enero\. No dejó teléfono ni correo\./);
  await va(LUIS, '/ev/responder', { id: q.id, opcion: 'noubico' }); assert.equal(a.db.prepare("SELECT estado FROM conversaciones WHERE id = 'Juan'").get().estado, ''); assert.equal((await abiertas()).length, 0);
});
