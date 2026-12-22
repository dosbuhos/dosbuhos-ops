import test from 'node:test';
import assert from 'node:assert/strict';
import { modelo, REP, DIR } from './modelo.js';
import { buzon, cuando, momento, RUTA_DE } from '../public/n/vivo.js';
import { buzonTel, buzonComp } from '../public/n/buzon.js';
import { buzon_tel, buzon_comp, BUZON_TEL, BUZON_COMP } from '../public/n/kit/fv.js';

// Buzón on real data: questions, the notes Dirección writes, and what Spark points out, on the invented model.
test('days and moments are said the way people do, in San Miguel\'s hour', () => {
  assert.deepEqual(['2026-12-16', '2026-12-15', '2026-12-14', '2026-12-10', '2026-12-05'].map((d) => cuando(d, '2026-12-16')), ['Hoy', 'Ayer', 'Lunes', 'Jueves', '5 dic']);
  assert.deepEqual(momento('2026-12-16T00:05:00Z'), { dia: '2026-12-15', hora: '18:05' });
  assert.equal(RUTA_DE.clientes, '#/cuentas/comova'); assert.equal(RUTA_DE.revision, '#/ventas/confirmar');
});

test('a rep\'s Buzón: what waits for an answer on top, then notes and notices, the latest first', () => {
  const D = modelo(REP), d = buzonTel(D);
  assert.equal(buzon(D), 4, 'the bell: one question and one note not seen yet, and two orders to say what they are');
  assert.deepEqual(d.banda, ['Por responder', '1', 'Pregunta de Eric, de ayer.', 'r']);
  assert.deepEqual(d.abiertas.map((x) => [x.k, x.de, x.valor]), [['1', 'Pregunta de Eric · ayer · para hoy', '']]);
  assert.equal(d.abiertas[0].texto, 'Sobre los $28,600 a &quot;Público en general&quot;: ¿ventas o muestras?');
  assert.deepEqual(d.filtros, [['Todo', 6, 'n'], ['Preguntas', 1, 'r'], ['Notas', 2, 'n'], ['Avisos', 3, 'n']]);
  assert.deepEqual(d.filas.map((f) => [f[1], f[2], f[3], f[4]]), [['Nota de Eric · hoy', 'Nota', 'g', ''], ['Aviso de Spark · hoy', 'Aviso', 'a', '#/plan/estrategia'], ['Aviso de Spark · hoy', 'Aviso', 'g', '#/cuentas/comova'],
    ['Aviso de Spark · hoy', 'Aviso', 'n', '#/plan/estrategia'], ['Nota de Eric · lunes', 'Nota', 'n', '']]);
  const t = buzonTel(D, { filtro: 'Notas', resp: { 1: 'a <medias>' }, error: { 1: 'Escribe tu respuesta.' } });
  assert.deepEqual([t.filas.length, t.abiertas[0].valor, t.abiertas[0].error], [2, 'a &lt;medias&gt;', 'Escribe tu respuesta.']);
  const html = buzon_tel(t)[1];
  assert.ok(html.includes('data-k="1"') && html.includes('role="alert"') && html.includes('a &lt;medias&gt;</textarea>'));
  assert.equal(buzon_tel(BUZON_TEL)[1], buzon_tel()[1]);
});

test('Dirección\'s Buzón: her questions and notes by person, the team\'s notices, and no field to answer', () => {
  const D = modelo(DIR), tel = buzonTel(D), d = buzonComp(D);
  assert.deepEqual([tel.abiertas, tel.banda[0], tel.banda[1], tel.filas[0].slice(1, 4)], [[], 'Sin responder', '1', ['Para José Luis · ayer', 'Sin responder', 'r']]);
  assert.equal(tel.filas.find((f) => f[2] === 'Respondida')[1], 'Carlos respondió el lunes: Chenin Blanc 2023 y &lt;Rosado&gt; 2024. Mando la lista el 19.');
  assert.deepEqual(d.banda.map((b) => [b[0], b[1], b[3]]), [['Preguntas sin responder', '1', 'r'], ['Avisos de hoy', '6', 'a'], ['Respuesta a tus preguntas', '3 días', null], ['Notas que escribiste', '3', null]]);
  assert.equal(d.banda[1][2], 'José Luis va atrás, Daniel va atrás y 4 más.'); assert.equal(d.banda[3][2], 'Esta semana. 2 para José Luis y 1 para Carlos.');
  assert.deepEqual(d.filas.map((f) => f.k), ['p1', 'n1', 'a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'n3', 'p2', 'n2']);
  assert.deepEqual([d.elegida, d.para, d.ficha.titulo, d.ficha.sub, d.ficha.secs, d.ficha.principal, d.ficha.datos[0]], ['p1', 'José Luis', 'Sin responder', 'Para hoy. Sin respuesta desde hace 1 día.', ['Cambiar la pregunta'], ['Recordarle por WhatsApp', 'wa'], ['La vio', 'Ayer a las 18:05, en el teléfono']]);
  assert.match(d.wa, /^Tienes una pregunta en Spark: "Sobre los \$28,600 a "Público en general"/);
  const p2 = buzonComp(D, { elegida: 'p2', quitar: 'p2' }), n1 = buzonComp(D, { elegida: 'n1' }), a2 = buzonComp(D, { elegida: 'a2' }), c = buzonComp(D, { persona: 'Carlos', filtro: 'Notas' }), nada = buzonComp(D, { elegida: null });
  assert.deepEqual([p2.ficha.titulo, p2.ficha.sub, p2.ficha.respuesta, p2.ficha.secs, p2.ficha.enlaces], ['Respondida', 'Respondida el lunes.', ['g', 'Respuesta de Carlos', 'Chenin Blanc 2023 y &lt;Rosado&gt; 2024.<br>Mando la lista el 19.'], ['Reabrir'], ['Ver todo lo de Carlos', 'Toca otra vez para quitarla']]);
  assert.deepEqual([n1.ficha.antes, n1.ficha.sub, n1.ficha.datos, n1.ficha.enlaces[1]], ['Nota para José Luis · hoy, 09:10', 'Todavía no la ve.', [['La vio', 'Todavía no']], 'Quitar la nota']);
  assert.deepEqual([a2.ir, a2.ficha.secs, a2.ficha.nota, a2.para], ['#/prospectos/leads', ['Asignar'], null, 'Sin dueño']);
  assert.deepEqual([c.persona, c.filas.map((f) => f.k), c.filtros[0], nada.ficha, nada.filas.some((f) => f.sel)], ['Carlos', ['n3'], ['Todo', 2, 'n'], null, false]);
  assert.ok(buzon_comp(d).includes('data-k="p1"') && buzon_comp(nada).includes('Ningún mensaje elegido'));
  assert.equal(buzon_comp(BUZON_COMP), buzon_comp());
});

test('a rep on the computer answers in the card and cannot ask, write notes or look at anyone else', () => {
  const d = buzonComp(modelo(REP), { persona: 'Carlos', resp: { 1: 'x' } }), html = buzon_comp(d);
  assert.deepEqual([d.nueva, d.personas, d.cabeza, d.banda.map((b) => b[0]), d.filas.map((f) => f.k)], [false, [], 'De quién', ['Por responder', 'Avisos de hoy', 'Notas de Dirección'], ['p1', 'n1', 'a0', 'a1', 'a2', 'n2']]);
  assert.deepEqual([d.ficha.responder, d.ficha.nota, d.ficha.secs, d.ficha.enlaces, d.ficha.bloque[1]], [{ valor: 'x', error: '' }, null, [], ['', ''], 'La pregunta']);
  assert.ok(html.includes('Tu respuesta') && !html.includes('Nueva pregunta') && !html.includes('Mandar nota') && !html.includes('>Equipo<'));
});

// The night simulation of 22 Dec: Buzón for one person (Dirección) said "2 · y undefined." under "Avisos de hoy": the
// person's alerts had no short wording. Nothing a screen shows may read "undefined".
test('Buzón never shows "undefined", for the team or for one person', async () => {
  const { buzonComp, buzonTel } = await import('../public/n/buzon.js');
  for (const persona of ['', 'José Luis', 'Carlos', 'Daniel']) {
    const D = modelo(DIR);
    assert.ok(!/undefined/.test(JSON.stringify(buzonComp(D, { persona }))), `computer, ${persona || 'equipo'}`);
    if (buzonTel) assert.ok(!/undefined/.test(JSON.stringify(buzonTel(D, { persona }))), `phone, ${persona || 'equipo'}`);
  }
  assert.ok(!/undefined/.test(JSON.stringify(buzonComp(modelo(REP), {}))), 'a rep');
});
