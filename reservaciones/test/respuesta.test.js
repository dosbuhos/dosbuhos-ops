import test from 'node:test';
import assert from 'node:assert/strict';
import { propia } from './d1.js';
import { cifrar } from '../src/bodega.js';
import { clasificar, leerBuzon, medir, huella } from '../src/respuesta.js';

const AHORA = Date.parse('2026-12-16T18:00:00Z'), H = 3_600_000, DIA = 24 * H;
const m = (id, horas, o) => ({ id, internalDate: String(AHORA - horas * H), labelIds: o.labels || (o.sent ? ['SENT'] : ['INBOX', 'CATEGORY_PERSONAL']),
  payload: { headers: Object.entries({ From: o.de, To: o.para || '', 'Reply-To': o.resp, 'List-Unsubscribe': o.lista }).filter(([, v]) => v).map(([name, value]) => ({ name, value })) } });
const B = 'bodega.dosbuhos@gmail.com';

test('a message is an inquiry, a reply, or neither: newsletters, notices and the team stay out', () => {
  assert.deepEqual(clasificar(m('1', 1, { de: 'Ana <ana@x.com>' }), B), ['entrada', 'ana@x.com']);
  assert.deepEqual(clasificar(m('2', 1, { de: B, para: 'ana@x.com, luis@dosbuhos.com', sent: true }), B), ['envio', ['ana@x.com'], B]);
  assert.deepEqual(clasificar(m('2b', 1, { de: 'Diana <marketing@dosbuhos.com>', para: 'ana@x.com' }), B), ['envio', ['ana@x.com'], 'marketing@dosbuhos.com']);  // a colleague's reply copied here is hers
  assert.equal(clasificar(m('3', 1, { de: 'Promo <news@shop.com>', lista: '<mailto:u@shop.com>' }), B), null);
  assert.equal(clasificar(m('4', 1, { de: 'OpenTable <reservations@opentable.com>' }), B), null);
  assert.equal(clasificar(m('5', 1, { de: 'Diana <marketing@dosbuhos.com>', para: 'luis@dosbuhos.com' }), B), null);   // between colleagues: neither
  assert.equal(clasificar(m('6', 1, { de: 'Ofertas <x@y.com>', labels: ['INBOX', 'CATEGORY_PROMOTIONS'] }), B), null);
  assert.deepEqual(clasificar(m('7', 1, { de: 'WordPress <wordpress@dosbuhos.com>', resp: 'Lía <lia@z.mx>' }), B), ['entrada', 'lia@z.mx']);  // the website form
});

test('six months of an inbox are read page by page, hashed, and measured by month and by who answered', async () => {
  const { d1 } = propia(), env = { DB: d1, HUB_SECRET: 'h', GMAIL_OAUTH_CLIENT: 'c', GMAIL_OAUTH_SECRET: 's' };
  await d1.prepare('INSERT INTO cuentas_correo (buzon, token, conectada) VALUES (?, ?, 1)').bind(B, await cifrar(env, 'r')).run();
  const todos = [
    m('a1', 30, { de: 'Ana <ana@x.com>' }), m('a2', 28, { de: B, para: 'ana@x.com', sent: true }),           // answered in 2 hours
    m('b1', 100, { de: 'Beto <beto@x.com>' }), m('b2', 60, { de: B, para: 'beto@x.com', sent: true }),       // answered in 40 hours
    m('b3', 99, { de: 'Beto <beto@x.com>' }),                                                                // the same inquiry, written again
    m('c1', 20 * 24, { de: 'Caro <caro@x.com>' }),                                                           // never answered
    m('d1', 5, { de: 'Dani <dani@x.com>' }),                                                                  // too recent to say
    m('z1', 300 * 24, { de: 'Viejo <v@x.com>' }),                                                             // before the window: stops the read
  ];
  let paginas = 0;
  const fetcher = async (u) => {
    if (u.includes('oauth2')) return new Response(JSON.stringify({ access_token: 't' }));
    if (u.includes('/messages?')) { paginas++; const p = new URL(u).searchParams.get('pageToken'); const de = p ? 4 : 0;
      return new Response(JSON.stringify({ messages: todos.slice(de, de + 4).map((x) => ({ id: x.id })), ...(de + 4 < todos.length ? { nextPageToken: 'p2' } : {}) })); }
    const id = u.split('/messages/')[1].split('?')[0]; return new Response(JSON.stringify(todos.find((x) => x.id === id)));
  };
  const desde = AHORA - 183 * DIA;
  const r1 = await leerBuzon(env, B, { ahora: AHORA, desde, max: 3, fetcher });
  assert.equal(r1.terminado, false);
  const r2 = await leerBuzon(env, B, { ahora: AHORA, desde, max: 50, fetcher });
  assert.equal(r2.terminado, true); assert.equal(paginas, 2);
  assert.equal((await leerBuzon(env, B, { ahora: AHORA, desde, fetcher })).terminado, true);                   // done: nothing read again
  // no address is stored, only its hash
  const filas = (await d1.prepare('SELECT de AS x FROM resp_entrada UNION ALL SELECT para FROM resp_envio').all()).results.map((x) => x.x);
  assert.ok(filas.every((x) => /^[0-9a-f]{24}$/.test(x))); assert.ok(filas.includes(await huella('ana@x.com')));
  const r = await medir(env, { desde, hasta: AHORA, ahora: AHORA });
  const t = r.meses.total;
  assert.deepEqual([t.consultas, t.contestadas, t.en4h, t.en24h, t.en72h, t.sinRespuesta, t.pendientes, t.medianaH], [4, 2, 1, 1, 2, 1, 1, 21]);
  assert.deepEqual(r.contesto, { [B]: 2 });
  assert.ok(!JSON.stringify(r).match(/@x\.com|ana@|beto/));                                                   // numbers and domains only
});
