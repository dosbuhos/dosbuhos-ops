// Lo que pide Dirección: an ask is a task written by someone else; it is grouped by when it is due, says who asked and
// whether it was opened, and only its own person opens it, asks another date or asks a question.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { modelo, REP, DIR } from './modelo.js';
import { pideTel, pedidosComp, cumple, pedisteTel, esPedido, vio, pedidoHoja, ordenHoja, cuentaDe } from '../public/n/pide.js';

test('the rep\'s block: grouped by date, who asked, new until opened', () => {
  const D = modelo(REP), P = pideTel(D);
  assert.equal(P.cuenta, '4 por hacer', 'a follow-up of the CRM is not an ask of Dirección');
  assert.deepEqual(P.grupos.map((g) => g[0]), ['Vencida', 'Esta semana', 'Después'], 'today\'s one was a follow-up of the CRM');
  const nube = P.grupos.flatMap((g) => g[2]).find((t) => t.titulo.startsWith('Nube Baja'));
  assert.equal(nube.de, 'Eric'); assert.equal(nube.nueva, false, 'opened yesterday'); assert.equal(nube.prio, 'Alta');
  assert.ok(P.grupos[0][2][0].nueva, 'the overdue one was never opened');
  const solo = pideTel(D, { pIni: 'Crecer 2027' });
  assert.deepEqual(solo.grupos.flatMap((g) => g[2]).map((t) => t.titulo), ['Nube Baja: propuesta de carta de invierno']);
  assert.equal(pideTel(D, { pMostrar: 'Hechas' }).grupos[0][0], 'Hechas');
  assert.equal(ordenHoja(D, { pIni: 'Crecer 2027' }).ver, 'Ver 1 tarea');
});

test('Dirección\'s table: who it is for, who asked, and what the person did with it', () => {
  const D = modelo(DIR), P = pedidosComp(D);
  assert.ok(P.dir && P.pedir); assert.equal(P.cuenta, '7');
  const t7 = P.filas.find((x) => x.k === '7'), t10 = P.filas.find((x) => x.k === '10');
  assert.deepEqual(t7.vio, ['Pide otra fecha', 'a']); assert.deepEqual(t10.vio, ['Preguntó algo', 'a']); assert.equal(t10.de, 'Carlos');
  assert.equal(P.filas[0].tono, 'r', 'the overdue ones first');
  assert.match(P.pie, /^José Luis 4 por hacer · Carlos 2 · Daniel 1$/);
  assert.deepEqual(vio({ estado: 'pendiente', vista: '' }, D.hoy), ['Sin abrir', 'a']);
  assert.equal(pedisteTel(D).filas.length, 5);
  const Q = cumple(D); assert.ok(Q.filas.some(([p]) => p === 'José Luis'));
});

test('an ask is written by someone else; a person\'s own note is not one', () => {
  assert.ok(esPedido({ persona: 'José Luis', creada_por: 'Tito Alba' }));
  assert.ok(esPedido({ persona: 'Daniel', creada_por: 'Carlos Tapia' }));
  assert.ok(!esPedido({ persona: 'Carlos', creada_por: 'Carlos Tapia' }));
  const D = modelo(REP); assert.equal(pedidoHoja(D, 6), null, 'a rep does not open someone else\'s');
  assert.match(pedidoHoja(D, 2).kicker, /^Te la pidió Eric/);
});

test('the routes: only its person opens or asks; the date moves only when Dirección accepts', () => {
  const src = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
  const i = src.indexOf("if (p === '/api/tareas/pide'"), ruta = src.slice(i, src.indexOf("if (p === '/api/leads/nuevo'", i));
  assert.match(ruta, /if \(t\.persona !== yo\.persona\)/);
  assert.match(ruta, /if \(!f \|\| f <= HOY\)/);
  assert.ok(!/SET vence/.test(ruta), 'the person never moves the date');
  const a = src.indexOf('b.fecha_pedida !== undefined'), adm = src.slice(src.lastIndexOf("if (p === '/api/admin/tareas'", a), a + 600);
  assert.match(adm, /vence = CASE WHEN \? THEN pide_fecha ELSE vence END/);
});

test('the follow-ups Spark drew from the CRM: their own folded list, never "Lo que pide Dirección"', async () => {
  const { segBloque, esPedido } = await import('../public/n/pide.js');
  const { seg_bloque } = await import('../public/n/kit/fg.js');
  const R = modelo(REP), t2 = R.tareas.find((t) => t.id === 2);
  assert.equal(esPedido(t2), false);
  const S = segBloque(R, {}, R.yo.persona, true);
  assert.deepEqual([S.cuenta, S.abierto, S.filas.map((f) => f.k)], ['1', false, ['2']]);
  assert.ok(!seg_bloque(S).includes('data-k="2"'), 'folded: its rows are not drawn');
  assert.ok(seg_bloque(segBloque(R, { segAbierto: true }, R.yo.persona, true)).includes('data-k="2"'));
  const D = modelo(DIR); assert.ok(segBloque(D, {}, '', false).filas[0].sub.includes('José Luis'), 'Dirección sees whose it is');
  assert.equal(segBloque(modelo(DIR), {}, 'Daniel', true), null, 'nothing to show, no block');
});

test('a follow-up names its account once, as the directory writes it', () => {
  const D = { directorio: [{ clave: 'hotel barbaro', nombre: 'Hotel Bárbaro' }] };
  assert.equal(cuentaDe(D, { cuenta: 'hotel barbaro', titulo: 'Hotel Bárbaro: respuesta a la propuesta' }), '');
  assert.equal(cuentaDe(D, { cuenta: 'hotel barbaro', titulo: 'Mandar la cotización' }), 'Hotel Bárbaro');
  assert.equal(cuentaDe(D, { cuenta: 'Casa Olmo', titulo: 'Enviar cotización' }), 'Casa Olmo');
});
