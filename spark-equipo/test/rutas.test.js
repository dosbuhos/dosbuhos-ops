import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The worker answers 404 to anything outside /api/admin/ at one point of its fetch handler. Every route for the team has to be
// handled before that line: once, two of them (marking a commitment done and asking for an event) sat after it and never ran.
test('team routes are handled before the admin-only guard', () => {
  const src = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
  const guard = src.indexOf("if (!p.startsWith('/api/admin/')) return json({ error: 'No existe' }, 404);");
  assert.ok(guard > 0, 'the guard is still in the worker');
  const rutas = [...src.matchAll(/p === '(\/api\/[a-z/]+)'|p\.startsWith\('(\/api\/[a-z/]+)'\) &&/g)].map((m) => ({ ruta: m[1] || m[2], en: m.index }));
  assert.ok(rutas.length > 15, 'routes found');
  for (const r of rutas) {
    if (r.ruta.startsWith('/api/admin/')) assert.ok(r.en > guard, `${r.ruta} is an admin route and must come after the guard`);
    else assert.ok(r.en < guard, `${r.ruta} is a team route and must come before the guard`);
  }
});

// What a place could be worth a year is said by whoever carries it (or Dirección), and an empty value goes back to Spark's
// estimate. A lead added by hand goes to Pulso: from Dirección for whoever, from a rep who holds leads there for himself.
test('a value is saved by who carries the place, and a lead is added by who can hold one', () => {
  const src = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
  const i = src.indexOf("if (p === '/api/cuenta/valor'"), valor = src.slice(i, src.indexOf("if (p === '/api/cuenta' &&", i));
  assert.ok(i > 0 && valor.length < 1500);
  assert.match(valor, /c\.vendedor && c\.vendedor !== yo\.persona/); assert.match(valor, /if \(!valor\) await env\.DB\.prepare\('DELETE FROM valores WHERE clave = \?'\)/); assert.match(valor, /ON CONFLICT\(clave\) DO UPDATE/);
  const j = src.indexOf("if (p === '/api/leads/nuevo'"), alta = src.slice(j, src.indexOf("if (p === '/api/leads' &&", j));
  assert.ok(j > 0 && alta.length < 1500);
  assert.match(alta, /if \(!yo\.admin && !suyo\) return json\(/); assert.match(alta, /de: yo\.admin \? .* : suyo/);
  assert.match(src, /m\.valores = Object\.fromEntries/);
});

// The plan is shown to the team one commitment at a time. A switch for the whole plan (or for one person's part) existed once
// and was removed on purpose: nothing in the worker may flip `visible` on more than one commitment.
test('no route shows several plan commitments to the team at once', () => {
  const src = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
  const cambios = [...src.matchAll(/UPDATE compromisos SET visible = \?([^']*)'/g)].map((m) => m[1].trim());
  assert.ok(cambios.length >= 1, 'the one-at-a-time update is still there');
  for (const c of cambios) assert.equal(c, 'WHERE id = ?', 'visible is only ever set by id');
  const pantalla = readFileSync(new URL('../public/plan.js', import.meta.url), 'utf8');
  assert.ok(!/publicar: '(todos)'|publicar: g\b/.test(pantalla), 'the screen has no bulk control');
});

// Only Carlos (or the owner) applies the month's adjustment, only for a month that is over, and a real close is not redone.
test('the month-end close is guarded: who, which month, and never twice', () => {
  const src = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
  const i = src.indexOf("if (p === '/api/cierre'"), ruta = src.slice(i, src.indexOf('return json({ ok: true, ensayo', i));
  assert.match(ruta, /!yo\.dueno && yo\.persona !== APLICA_AJUSTE/);
  assert.match(ruta, /mes >= HOY\.slice\(0, 7\)/);
  assert.match(ruta, /ya && !ya\.ensayo/);
});

// Questioned orders: out of sales until someone says they are a sale; Contabilidad's verdict overrides the team's note.
test('a questioned order counts only once it is called a sale', async () => {
  const { enDuda, estadoRev } = await import('../src/calc.js');
  const o = { estado: 'confirmed', total: 5000, fecha: '2026-10-14', cliente: 'Publico en general Mercado Libre', facturacion: 'invoiced' };
  assert.ok(enDuda(o, '2026-11-23'), 'no client on it');
  assert.equal(enDuda({ ...o, cliente: 'Restaurante X' }, '2026-11-23'), '', 'an invoiced order to a named client is fine');
  assert.ok(enDuda({ ...o, cliente: 'Restaurante X', facturacion: 'not_invoiced' }, '2026-11-23'), 'no invoice after two weeks');
  assert.equal(enDuda({ ...o, cliente: 'Restaurante X', facturacion: 'not_invoiced', fecha: '2026-11-15' }, '2026-11-23'), '', 'a recent order may still be invoiced');
  assert.equal(enDuda({ ...o, total: 0.5 }, '2026-11-23'), '', 'sample orders at cents never counted and are not listed');
  assert.equal(enDuda({ ...o, fecha: '2026-03-01' }, '2026-11-23'), '', 'before the review period');
  assert.deepEqual(estadoRev(null), { estado: 'pendiente', tipo: '', cuenta: false, cobrar: true });
  assert.equal(estadoRev({ tipo: 'venta', verificado: '' }).cuenta, true);
  assert.equal(estadoRev({ tipo: 'venta', verificado: '2026-11-24', veredicto: 'traspaso' }).cuenta, false);
  assert.equal(estadoRev({ tipo: 'muestra', verificado: '' }).cobrar, false);
});
test('only an admin verifies a questioned order, and only the owner reopens it', () => {
  const src = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
  const i = src.indexOf("p === '/api/admin/revision'"), blk = src.slice(i, i + 1200);
  assert.ok(i > src.indexOf("if (!yo.admin) return json({ error: 'Solo administradores' }, 403);"));
  assert.match(blk, /b\.reabrir\) \{ if \(!yo\.dueno\)/);
});

test('soloSuyo: a rep keeps only their own rows', async () => {
  const { soloSuyo } = await import('../src/calc.js');
  const m = soloSuyo({ contactos: [{ persona: 'Carlos' }, { persona: 'Daniel' }], ordenes: [{ vendedor: 'Daniel' }, { vendedor: 'José Luis' }],
    directorio: [{ clave: 'a', vendedor: 'Daniel' }, { clave: 'b', vendedor: 'Carlos' }, { clave: 'c', vendedor: '', prospecto: true }], cuentas: [{ clave: 'a' }, { clave: 'b' }],
    cobranza: { facturas: [{ vendedor: 'Daniel', cliente: 'A' }, { vendedor: 'Carlos', cliente: 'B' }], gestiones: [{ cliente: 'A' }, { cliente: 'B' }] },
    presupuesto: { anio: 2026, meses: { Carlos: [1], Daniel: [2] } }, eric: [{}], lunes: {}, estrategia: [{}], promociones: [{ avance: [{ vendedor: 'Daniel' }, { vendedor: 'Carlos' }] }] }, 'Daniel');
  assert.equal(m.contactos.length, 1); assert.equal(m.ordenes.length, 1); assert.deepEqual(m.directorio.map((d) => d.clave), ['a', 'c']);
  assert.deepEqual(m.cuentas.map((c) => c.clave), ['a']); assert.equal(m.cobranza.facturas.length, 1); assert.equal(m.cobranza.gestiones.length, 1);
  assert.deepEqual(Object.keys(m.presupuesto.meses), ['Daniel']); assert.equal(m.eric.length, 0); assert.equal(m.lunes, undefined); assert.equal(m.estrategia.length, 0);
  assert.equal(m.promociones[0].avance.length, 1);
});

test('weekly rule: a week is up to date only when every point holds', async () => {
  const { semanaDe, mesSemanal } = await import('../public/regla.js');
  const ok = { persona: 'Daniel', fecha: '2026-11-30', cuenta: 'A', proximo: '2026-12-10', registrado: '2026-12-02' };
  assert.equal(semanaDe([ok], [], 'Daniel', '2026-11-30').al_dia, true);
  assert.equal(semanaDe([], [], 'Daniel', '2026-11-30').al_dia, false);
  assert.equal(semanaDe([{ ...ok, registrado: '2026-12-08' }], [], 'Daniel', '2026-11-30').tarde.length, 1);
  assert.equal(semanaDe([{ ...ok, registrado: '2026-12-07' }], [], 'Daniel', '2026-11-30').al_dia, true);
  assert.equal(semanaDe([{ ...ok, proximo: '' }], [], 'Daniel', '2026-11-30').sin_fecha.length, 1);
  assert.equal(semanaDe([{ ...ok, proximo: '', siguiente_paso: 'Cerrado: no compra' }], [], 'Daniel', '2026-11-30').al_dia, true);
  assert.equal(semanaDe([ok], [{ persona: 'Daniel', estado: 'vencida', dias_vencido: 8, cuenta: 'B' }], 'Daniel', '2026-11-30').al_dia, false);
  const x = mesSemanal([ok], [], [], 'Daniel', '2026-12', '2027-01-05');
  // The rule starts with the week of 7 Dec (announced to the team on 9 Dec): December judges 7, 14, 21 and 28 Dec.
  assert.equal(x.juzgadas, 4); assert.equal(x.malas, 4); assert.equal(x.ajuste, 20); assert.equal(x.completo, true);
  assert.equal(mesSemanal([ok], [], [], 'Daniel', '2026-12', '2026-12-09').juzgadas, 0);
  assert.equal(mesSemanal([ok], [], [], 'Daniel', '2026-12', '2026-12-15').juzgadas, 1);
});

test('sheet next-contact dates typed as text become dates', async () => {
  const { proximoFecha } = await import('../src/sheets.js');
  assert.equal(proximoFecha('3 dic', '2026-11-24'), '2026-12-03');
  assert.equal(proximoFecha('15 ene', '2026-11-24'), '2027-01-15');
  assert.equal(proximoFecha('3/12', '2026-11-24'), '2026-12-03');
  assert.equal(proximoFecha('llamar', '2026-11-24'), 'llamar');
});

test('sheet dates shown as text are read', async () => {
  const { fechaFila, rowsFromValues } = await import('../src/sheets.js');
  assert.equal(fechaFila('Monday 9 November', '2026-12-02'), '2026-11-09');
  assert.equal(fechaFila('lunes 7 de diciembre', '2026-12-02'), '2026-12-07');
  assert.equal(fechaFila('2026-11-03'), '2026-11-03');
  assert.equal(fechaFila('Fecha'), '');
  const r = rowsFromValues('Daniel', [['Fecha'], ['Tuesday 24 November', 'NARVARTE', 'HIERVESAL', '', '', '', '', '', '', '', '', 'ok', 'seguir', 'Tuesday 8 December']], '2026-12-02');
  assert.equal(r[0].fecha, '2026-11-24'); assert.equal(r[0].proximo, '2026-12-08');
});

test('a rep sees only their own tasks', async () => {
  const { soloSuyo } = await import('../src/calc.js');
  const m = soloSuyo({ tareas: [{ persona: 'Daniel', titulo: 'a' }, { persona: 'Carlos', titulo: 'b' }] }, 'Daniel');
  assert.deepEqual(m.tareas.map((t) => t.titulo), ['a']);
});

// The owner's daily summary: per-person week, the weekly rule, tasks and orders, escaped and in Spanish.
test('daily summary email', async () => {
  const { resumenDiario } = await import('../src/resumen.js');
  const hoy = '2026-12-10', ayer = '2026-12-09', sem = '2026-12-07';
  const m = {
    contactos: [
      { persona: 'José Luis', fecha: ayer, cuenta: 'Hotel <A>', actividad: 'Visita', resultado: 'Pidió muestras', proximo: '2026-12-15', registrado: ayer },
      { persona: 'Carlos', fecha: ayer, cuenta: 'Bar B', actividad: 'Llamada', resultado: '', proximo: '', registrado: ayer },
    ],
    semanas: [{ persona: 'José Luis', semana: sem, contactos: 12, meta: 20 }, { persona: 'Carlos', semana: sem, contactos: 3, meta: 20 }, { persona: 'Daniel', semana: sem, contactos: 0, meta: 20 }],
    seguimiento: [], ordenes: [{ fecha: ayer, cliente: 'Bar B', vendedor: 'Carlos', total: 14674 }],
  };
  const tareas = [
    { persona: 'José Luis', titulo: 'Reconectar X', vence: '2026-12-08', estado: 'pendiente' },
    { persona: 'Carlos', titulo: 'Reconectar Y', vence: '2026-12-18', estado: 'hecha', hecha_fecha: ayer, nota: 'Cita el lunes' },
  ];
  const r = resumenDiario({ m, tareas, hoy });
  assert.match(r.asunto, /^Spark · jueves 10 dic · \d+ avisos?$/);
  assert.ok(r.html.includes('Hotel &lt;A&gt;'), 'account names are escaped');
  assert.ok(r.html.includes('12 de 20'), 'week against the goal');
  assert.ok(/Carlos[\s\S]*sin fecha de próximo contacto/.test(r.html), 'the rule says why Carlos is not up to date');
  assert.ok(r.html.includes('Reconectar X') && r.html.includes('Cita el lunes'), 'late and closed tasks');
  assert.ok(r.html.includes('$10,000'), 'orders before tax');
  assert.ok(r.html.includes('Sin contactos ayer') && r.html.includes('Daniel'), 'who logged nothing');
});

// José Luis's sheet: "4 dic" as text, and "7/12" turned into 12 July by a US-format sheet.
test('short and flipped dates from the CRM sheet', async () => {
  const { fechaFila, proximoFecha, corrigeVolteadas } = await import('../src/sheets.js');
  assert.equal(fechaFila('4  dic', '2026-12-14'), '2026-12-04');
  assert.equal(fechaFila('1 dic ', '2026-12-14'), '2026-12-01');
  assert.equal(proximoFecha('12/16/2026', '2026-12-10'), '2026-12-16');
  assert.equal(proximoFecha('8/12/2026', '2026-12-10'), '2026-12-08');
  assert.deepEqual(corrigeVolteadas(['2026-11-30', '2026-12-04', '2026-07-12', '2026-08-12', '2026-10-12', '2026-12-11'], '2026-12-14'),
    ['2026-11-30', '2026-12-04', '2026-12-07', '2026-12-08', '2026-12-10', '2026-12-11']);
  assert.deepEqual(corrigeVolteadas(['2026-09-07', '2026-09-08'], '2026-12-14'), ['2026-09-07', '2026-09-08']);
});

// The Tuesday roll-up: per person, the frozen verdict, quality and tasks; Claude's points listed, never invented.
test('weekly roll-up for the meeting', async () => {
  const { resumenSemanal } = await import('../src/semanal.js');
  const lunes = '2026-12-07';
  const m = { contactos: [{ persona: 'Carlos', fecha: '2026-12-08', cuenta: 'Bar <B>', actividad: 'Capacitación' }], semanas: [{ persona: 'Carlos', semana: lunes, contactos: 1, meta: 30 }],
    ordenes: [{ fecha: '2026-12-09', cliente: 'Bar B', vendedor: 'Carlos', total: 14674 }] };
  const r = resumenSemanal({ m, lunes, hoy: '2026-12-15', congeladas: [{ persona: 'Carlos', semana: lunes, al_dia: false, razones: ['2 contactos sin fecha'] }],
    calidad: [{ persona: 'Carlos', semana: lunes, puntos: 64, razones: ['Pocas citas'] }], tareas: [{ persona: 'Carlos', titulo: 'Cata', estado: 'hecha', hecha_fecha: '2026-12-09', nota: 'Pidió 2 cajas' }],
    puntos: { puntos: [{ titulo: 'Bar B quiere cata', accion: 'Agendar', quien: 'Carlos' }], nota: '' } });
  assert.match(r.asunto, /semana del 7 dic al 13 dic/);
  for (const t of ['No al día: 5%', '2 contactos sin fecha', '64', 'Pidió 2 cajas', 'Bar B quiere cata', '$10,000']) assert.ok(r.html.includes(t), t);
  const vacio = resumenSemanal({ m, lunes, hoy: '2026-12-15', puntos: { puntos: [], nota: 'Falta la llave de Claude.' } });
  assert.ok(vacio.html.includes('Falta la llave de Claude.'));
});

// A task's priority is one of three words, set by Dirección only (the route is under /api/admin/), and the buttons on a task's
// card change nothing else of it.
test('the priority of a task: three values, admin only, and nothing else changes', () => {
  const src = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
  const i = src.indexOf("if (p === '/api/admin/tareas'"), ruta = src.slice(i, src.indexOf("if (p === '/api/admin/", i + 10));
  assert.match(ruta, /\['Alta', 'Normal', 'Baja'\]\.includes\(b\.prioridad\) \? b\.prioridad : null/);
  assert.match(ruta, /b\.id && prioridad && b\.titulo === undefined\) \{ await env\.DB\.prepare\('UPDATE tareas SET prioridad = \? WHERE id = \?'\)/);
  assert.match(ruta, /prioridad = COALESCE\(\?, prioridad\)/, 'an edit that says nothing of the priority keeps it');
  const mig = readFileSync(new URL('../migrations/0022_tareas_prioridad.sql', import.meta.url), 'utf8');
  assert.match(mig, /ADD COLUMN prioridad TEXT NOT NULL DEFAULT 'Normal'/);
});
