import test from 'node:test';
import assert from 'node:assert/strict';
import { propia } from './d1.js';
import { avisoMensajes, marcarVisto } from '../src/avisos.js';

const T = Date.parse('2026-12-19T18:00:00Z');
const conv = (db, id, o = {}) => {
  const c = { canal: 'chat', resultado: 'a_humano', seguimiento: 1, prioridad: 'media', valor: null, estado: '', estado_en: null, unida_a: '', actualizada: T, ...o };
  db.prepare(`INSERT INTO conversaciones (id, canal, fuente, creada, actualizada, contacto, firma, resultado, seguimiento, prioridad, valor, estado, estado_en, unida_a)
    VALUES (?, ?, 'web', ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?)`).run(id, c.canal, c.actualizada, c.actualizada, id, c.resultado, c.seguimiento, c.prioridad, c.valor, c.estado, c.estado_en, c.unida_a);
};

test('only important leads nobody has answered light the dot', async () => {
  const { db, d1 } = propia();
  conv(db, 'media', {});                                                     // a question, not important
  conv(db, 'contestada', { prioridad: 'alta', estado: 'contactado', estado_en: T });   // we already answered
  conv(db, 'cerrada', { prioridad: 'alta', estado: 'resuelto' });
  conv(db, 'unida', { prioridad: 'alta', unida_a: 'otra' });
  conv(db, 'spam', { prioridad: 'alta', canal: 'correo', resultado: 'fuera_de_tema' });
  assert.deepEqual(await avisoMensajes(d1, 'eric@dosbuhos.com'), { n: 0, ultima: 0, visto: 0, punto: false });
  conv(db, 'boda', { prioridad: 'alta', actualizada: T - 3600_000 });       // an event inquiry waiting
  conv(db, 'grupo', { valor: 25_000, estado: 'pendiente', actualizada: T - 7200_000 });   // worth a lot, no reply
  conv(db, 'otra-vez', { prioridad: 'alta', estado: 'propuesta', estado_en: T - 86_400_000, actualizada: T });   // wrote again after our proposal
  const a = await avisoMensajes(d1, 'Eric@dosbuhos.com');
  assert.equal(a.n, 3); assert.equal(a.ultima, T); assert.equal(a.punto, true);
});

test('opening Mensajes puts the dot away until a newer one arrives, for that person only', async () => {
  const { db, d1 } = propia();
  conv(db, 'boda', { prioridad: 'alta', actualizada: T });
  assert.equal(await marcarVisto(d1, 'eric@dosbuhos.com', 'mensajes', T + 1000), true);
  assert.equal((await avisoMensajes(d1, 'eric@dosbuhos.com')).punto, false);
  assert.equal((await avisoMensajes(d1, 'melanie@dosbuhos.com')).punto, true);       // she hasn't looked
  await marcarVisto(d1, 'eric@dosbuhos.com', 'mensajes', T - 5000);                   // an older look never undoes a newer one
  assert.equal((await avisoMensajes(d1, 'eric@dosbuhos.com')).visto, T + 1000);
  conv(db, 'operador', { prioridad: 'alta', actualizada: T + 60_000 });
  const a = await avisoMensajes(d1, 'eric@dosbuhos.com');
  assert.equal(a.punto, true); assert.equal(a.n, 2);
  assert.equal(await marcarVisto(d1, 'eric@dosbuhos.com', 'otra', T), false);
});
