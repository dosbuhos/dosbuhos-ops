import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { propia } from './d1.js';
import { verificar, firmaValida, recibir, vincular, enviarMeta, estadoMeta, mensajesDe, purgarMeta, saludMeta } from '../src/meta.js';
import { detalle } from '../src/conversaciones.js';
import worker from '../src/worker.js';

const AHORA = Date.parse('2026-12-17T16:00:00Z');
const env0 = (d1, o = {}) => ({ DB: d1, META_APP_SECRET: 'sec', META_VERIFY_TOKEN: 'vt', META_PAGE_TOKEN: 'pt', ...o });
const firma = (cuerpo, s = 'sec') => `sha256=${createHmac('sha256', s).update(cuerpo).digest('hex')}`;
const ig = (persona, texto, en, mid, eco = false) => ({ object: 'instagram', entry: [{ id: '178', time: en, messaging: [{ sender: { id: eco ? '178' : persona }, recipient: { id: eco ? persona : '178' }, timestamp: en, message: { mid, text: texto, ...(eco ? { is_echo: true } : {}) } }] }] });
async function conv(d1, id, fuente, creada, textos, extra = '') {
  await d1.prepare(`INSERT INTO conversaciones (id, canal, fuente, creada, actualizada, mensajes, transcripcion, contacto, firma, seguimiento, estado${extra ? ', meta_persona' : ''}) VALUES (?, 'chat', ?, ?, ?, 1, ?, '', 'x', 1, ''${extra ? ', ?' : ''})`)
    .bind(id, fuente, creada, creada + 120_000, JSON.stringify(textos.flatMap((t) => [{ r: 'u', t }, { r: 'b', t: 'Claro' }])), ...(extra ? [extra] : [])).run();
}

test("Meta's check answers only with the right token", async () => {
  const u = (t) => new URL(`https://x/meta/webhook?hub.mode=subscribe&hub.verify_token=${t}&hub.challenge=123`);
  assert.equal(await verificar(u('vt'), { META_VERIFY_TOKEN: 'vt' }).text(), '123');
  assert.equal(verificar(u('otro'), { META_VERIFY_TOKEN: 'vt' }).status, 403);
  assert.equal(verificar(u(''), {}).status, 403);
});

test('only messages signed with the app secret count', async () => {
  const c = '{"a":1}';
  assert.equal(await firmaValida({ META_APP_SECRET: 'sec' }, c, firma(c)), true);
  assert.equal(await firmaValida({ META_APP_SECRET: 'sec' }, c, firma(c, 'otro')), false);
  assert.equal(await firmaValida({ META_APP_SECRET: 'sec' }, c, ''), false);
  assert.equal(await firmaValida({}, c, firma(c)), false);
});

test('echoes are ours, and the person is the other side', () => {
  const [m] = mensajesDe(ig('555', 'Gracias', AHORA, 'm1', true));
  assert.deepEqual([m.persona, m.cuenta, m.saliente, m.plataforma], ['555', '178', 1, 'instagram']);
  assert.equal(mensajesDe({ object: 'page', entry: [{ messaging: [{ sender: { id: '9' }, recipient: { id: '1' }, timestamp: 1, message: { mid: 'x', text: 'hola' } }] }] })[0].plataforma, 'messenger');
  assert.deepEqual(mensajesDe({ object: 'whatsapp_business_account', entry: [] }), []);
  // a message seen while another app owns the thread comes as standby, and is kept the same
  const [sb] = mensajesDe({ object: 'page', entry: [{ id: '1', standby: [{ sender: { id: '9' }, recipient: { id: '1' }, timestamp: 5, message: { mid: 's1', text: 'Hola, ¿tienen lugar?' } }] }] });
  assert.equal(sb.mid, 's1'); assert.equal(sb.persona, '9'); assert.equal(sb.plataforma, 'messenger'); assert.equal(sb.saliente, 0);
});

test("a message ties Tito's conversation to its person by what they wrote; two people with the same words are left alone", async () => {
  const { d1 } = propia(), env = env0(d1), t0 = AHORA - 3_600_000;
  await conv(d1, 'cb:a', 'Instagram', t0, ['Hola', '¿Tienen mesa para 6 el sábado en la terraza?']);
  await conv(d1, 'cb:b', 'Instagram', t0, ['hola']);
  await recibir(env, ig('111', 'Hola', t0 + 5_000, 'm1'), AHORA);
  await recibir(env, ig('111', '¿Tienen mesa para 6 el sábado en la  terraza?', t0 + 30_000, 'm2'), AHORA);
  await recibir(env, ig('222', 'hola', t0 + 6_000, 'm3'), AHORA);
  await recibir(env, ig('111', 'Hola', t0 + 5_000, 'm1'), AHORA);           // Meta retries: kept once
  const fila = (id) => d1.prepare('SELECT meta_persona FROM conversaciones WHERE id=?').bind(id).first();
  assert.equal((await fila('cb:a')).meta_persona, '111');
  assert.equal((await fila('cb:b')).meta_persona, '');                       // "hola" from both 111 and 222: a tie
  assert.equal((await d1.prepare('SELECT COUNT(*) AS n FROM meta_mensajes').first()).n, 3);
  assert.deepEqual(await vincular(env, AHORA), { vinculadas: 0 });
});

test('a reply goes out by Instagram inside the 24 hours, moves it to Contactado and clears the draft', async () => {
  const { d1 } = propia(), env = env0(d1);
  await conv(d1, 'cb:a', 'Instagram', AHORA - 7_200_000, ['¿Abren el lunes?'], '111');
  await d1.prepare("INSERT INTO meta_mensajes (mid, plataforma, persona, saliente, texto, en) VALUES ('m1', 'instagram', '111', 0, '¿Abren el lunes?', ?)").bind(AHORA - 7_000_000).run();
  let enviado = null;
  const fetcher = async (u, o) => { enviado = { u, h: o.headers, b: JSON.parse(o.body) }; return new Response(JSON.stringify({ recipient_id: '111', message_id: 'out1' })); };
  assert.match((await enviarMeta(env, 'cb:a', '', 'Diana', AHORA, fetcher)).error, /Escribe la respuesta/);
  assert.deepEqual(await enviarMeta(env, 'cb:a', 'Hola, los lunes cerramos.', 'Diana', AHORA, fetcher), { ok: true, para: 'Instagram' });
  assert.match(enviado.u, /\/me\/messages$/);
  assert.equal(enviado.h.authorization, 'Bearer pt');
  assert.deepEqual(enviado.b, { recipient: { id: '111' }, message: { text: 'Hola, los lunes cerramos.' }, messaging_type: 'RESPONSE' });
  const d = await detalle(env, 'cb:a', AHORA);                 // the 24-hour window is read at the test's own clock
  assert.deepEqual([d.estado, d.atiende], ['contactado', 'Diana']);
  assert.equal(d.meta.abierta, true);
  assert.equal((await d1.prepare("SELECT saliente FROM meta_mensajes WHERE mid='out1'").first()).saliente, 1);
});

test('after 24 hours Pulso says so instead of sending; the human-agent permission stretches it to 7 days', async () => {
  const { d1 } = propia(), env = env0(d1);
  await conv(d1, 'cb:a', 'Messenger', AHORA - 3 * 86_400_000, ['Precio de la cata'], '9');
  await d1.prepare("INSERT INTO meta_mensajes (mid, plataforma, persona, saliente, texto, en) VALUES ('m1', 'messenger', '9', 0, 'Precio de la cata', ?)").bind(AHORA - 2 * 86_400_000).run();
  let llamado = false; const fetcher = async () => { llamado = true; return new Response(JSON.stringify({ message_id: 'o' })); };
  assert.match((await enviarMeta(env, 'cb:a', 'Hola, la cata cuesta…', 'Diana', AHORA, fetcher)).error, /más de 24 horas/);
  assert.equal(llamado, false);
  assert.equal((await estadoMeta(env, { fuente: 'Messenger', meta_persona: '9' }, AHORA)).abierta, false);
  const r = await enviarMeta(env0(d1, { META_HUMAN_AGENT: '1' }), 'cb:a', 'Hola, la cata cuesta…', 'Diana', AHORA, async (u, o) => { llamado = JSON.parse(o.body); return new Response('{}'); });
  assert.equal(r.ok, true); assert.equal(llamado.tag, 'HUMAN_AGENT');
});

test('a conversation without its person, or without the token, is not sent', async () => {
  const { d1 } = propia();
  await conv(d1, 'cb:a', 'Instagram', AHORA, ['hola']);
  assert.match((await enviarMeta(env0(d1), 'cb:a', 'Hola', 'D', AHORA, async () => { throw new Error('no'); })).error, /bandeja de Meta/);
  await d1.prepare("UPDATE conversaciones SET meta_persona='1' WHERE id='cb:a'").run();
  assert.match((await enviarMeta(env0(d1, { META_PAGE_TOKEN: '' }), 'cb:a', 'Hola', 'D', AHORA, async () => { throw new Error('no'); })).error, /Falta conectar/);
});

test('old texts are cleared', async () => {
  const { d1 } = propia();
  await d1.prepare("INSERT INTO meta_mensajes (mid, plataforma, persona, saliente, texto, en) VALUES ('v', 'instagram', '1', 0, 'viejo', ?), ('n', 'instagram', '1', 0, 'nuevo', ?)").bind(AHORA - 121 * 86_400_000, AHORA).run();
  await purgarMeta({ DB: d1 }, AHORA);
  assert.deepEqual((await d1.prepare('SELECT texto FROM meta_mensajes ORDER BY mid').all()).results.map((r) => r.texto), ['nuevo', '']);
});

test('the webhook keeps signed messages and refuses unsigned ones, without a Hub login', async () => {
  const { d1 } = propia(), env = { ...env0(d1), HUB_SESSION_SECRET: { get: async () => 'h' } }, ctx = { waitUntil() {} };
  const cuerpo = JSON.stringify(ig('7', 'hola', AHORA, 'mw'));
  const mal = await worker.fetch(new Request('https://x/meta/webhook', { method: 'POST', body: cuerpo, headers: { 'x-hub-signature-256': firma(cuerpo, 'otro') } }), env, ctx);
  assert.equal(mal.status, 401);
  const bien = await worker.fetch(new Request('https://x/meta/webhook', { method: 'POST', body: cuerpo, headers: { 'x-hub-signature-256': firma(cuerpo) } }), env, ctx);
  assert.equal(bien.status, 200);
  assert.equal((await d1.prepare('SELECT COUNT(*) AS n FROM meta_mensajes').first()).n, 1);
  const v = await worker.fetch(new Request('https://x/meta/webhook?hub.mode=subscribe&hub.verify_token=vt&hub.challenge=42'), env, ctx);
  assert.equal(await v.text(), '42');
});

test("the health check says what the Page token may do and never returns a token", async () => {
  const { d1 } = propia();
  await d1.prepare("INSERT INTO meta_mensajes (mid, plataforma, persona, saliente, texto, en) VALUES ('h1', 'instagram', '1', 0, 'hola', ?)").bind(AHORA).run();
  const pedidas = [];
  const fetcher = async (u, o = {}) => {
    pedidas.push([String(u), o.headers?.authorization || '']);
    if (String(u).includes('/debug_token')) return new Response(JSON.stringify({ data: { is_valid: true, type: 'PAGE', scopes: ['pages_messaging', 'instagram_manage_messages'], expires_at: 0 } }));
    return new Response(JSON.stringify({ id: '197', name: 'Viñedo', instagram_business_account: { id: '178', username: 'vinedodosbuhos' } }));
  };
  const r = await saludMeta(env0(d1), fetcher);
  assert.deepEqual(r.secretos, { app: true, verificacion: true, pagina: true });
  assert.equal(r.token.valido, true);
  assert.ok(r.token.permisos.includes('instagram_manage_messages'));
  assert.deepEqual(r.pagina, { id: '197', nombre: 'Viñedo', instagram: 'vinedodosbuhos' });
  assert.equal(r.guardados[0].n, 1);
  assert.ok(!JSON.stringify(r).includes('"pt"') && !JSON.stringify(r).includes('|sec'), 'no token in the answer');
  assert.ok(pedidas[0][0].includes('access_token=1826880298526073%7Csec'));
  assert.equal(pedidas[1][1], 'Bearer pt');
  const sin = await saludMeta(env0(d1, { META_PAGE_TOKEN: '' }), async () => { throw new Error('no'); });
  assert.equal(sin.secretos.pagina, false); assert.equal(sin.token, undefined);
});

