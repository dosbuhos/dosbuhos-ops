import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { propia } from './d1.js';
import { verificar, firmaValida, recibir, vincular, enviarMeta, estadoMeta, mensajesDe, purgarMeta, saludMeta, armarHilos, traerMeta, hiloId } from '../src/meta.js';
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
    return new Response(JSON.stringify({ data: { is_valid: true, type: 'PAGE', profile_id: '197', scopes: ['pages_messaging', 'instagram_manage_messages'], expires_at: 0,
      granular_scopes: [{ scope: 'pages_messaging', target_ids: ['197'] }, { scope: 'instagram_manage_messages', target_ids: ['178'] }] } }));
  };
  const r = await saludMeta(env0(d1), fetcher);
  assert.deepEqual(r.secretos, { app: true, verificacion: true, pagina: true });
  assert.equal(r.token.valido, true);
  assert.ok(r.token.permisos.includes('instagram_manage_messages'));
  assert.equal(r.token.pagina, '197');
  assert.deepEqual(r.alcance, { messenger: ['197'], instagram: ['178'] });
  assert.equal(r.guardados[0].n, 1);
  assert.ok(!JSON.stringify(r).includes('"pt"') && !JSON.stringify(r).includes('|sec'), 'no token in the answer');
  assert.ok(pedidas[0][0].includes('access_token=1826880298526073%7Csec'));
  assert.equal(pedidas.length, 1);
  const sin = await saludMeta(env0(d1, { META_PAGE_TOKEN: '' }), async () => { throw new Error('no'); });
  assert.equal(sin.secretos.pagina, false); assert.equal(sin.token, undefined);
});


const igEco = (persona, texto, en, mid, app) => { const c = ig(persona, texto, en, mid, true); c.entry[0].messaging[0].message.app_id = app; return c; };
const fila = (d1, id) => d1.prepare('SELECT * FROM conversaciones WHERE id=?').bind(id).first();

test("each person who writes gets a card from Meta's messages: Tito's replies as Tito, the team's as the team, and it can be answered", async () => {
  const { d1 } = propia(), env = env0(d1), t0 = AHORA - 600_000;
  await recibir(env, ig('111', '¿Tienen mesa para 6 el sábado? Mi correo es ana@ejemplo.com', t0, 'm1'), AHORA);
  await recibir(env, igEco('111', 'Claro, ¿a qué hora?', t0 + 5_000, 'm2', 237594556096384), AHORA);
  await recibir(env, igEco('111', 'Te esperamos, Ana.', t0 + 60_000, 'm3', 263902037430900), AHORA);
  const id = hiloId('instagram', '111'), f = await fila(d1, id);
  assert.equal(id, 'mt:instagram:111');
  assert.deepEqual([f.canal, f.fuente, f.meta_persona, f.mensajes, f.contacto, f.creada, f.actualizada], ['chat', 'Instagram', '111', 1, 'ana@ejemplo.com', t0, t0 + 60_000]);
  assert.deepEqual(JSON.parse(f.transcripcion).map((m) => m.r), ['u', 'b', 'a']);
  assert.equal(f.calificada, null);                                     // graded like any chat
  assert.equal((await estadoMeta(env, f, AHORA)).abierta, true);
  // a person only we wrote to has no card; a photo alone still counts as written
  await recibir(env, igEco('999', 'Hola', t0, 'm4', 1), AHORA);
  assert.equal(await fila(d1, hiloId('instagram', '999')), null);
  await recibir(env, ig('333', '', t0, 'm5'), AHORA);
  assert.match(JSON.parse((await fila(d1, hiloId('instagram', '333'))).transcripcion)[0].t, /foto/);
});

test("Tito's chat with the same person joins the card, keeping its status, owner and history; a closed card opens when they write again", async () => {
  const { d1 } = propia(), env = env0(d1), t0 = AHORA - 3_600_000;
  await conv(d1, 'cb:a', 'Instagram', t0, ['Hola', 'Quiero cotizar una boda para 120 personas']);
  await d1.prepare("UPDATE conversaciones SET estado='contactado', estado_en=?, asignado='luis', area='eventos', area_fija=1, nota='Le mandé el paquete' WHERE id='cb:a'").bind(t0 + 300_000).run();
  await d1.prepare("INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES ('cb:a', 'contactado', 'Le mandé el paquete', 'Luis', ?)").bind(t0 + 300_000).run();
  await recibir(env, ig('111', 'Hola', t0 + 5_000, 'm1'), AHORA);
  await recibir(env, ig('111', 'Quiero cotizar una boda para 120 personas', t0 + 30_000, 'm2'), AHORA);
  const id = hiloId('instagram', '111'), f = await fila(d1, id);
  assert.deepEqual([f.estado, f.asignado, f.area, f.area_fija, f.nota], ['contactado', 'luis', 'eventos', 1, 'Le mandé el paquete']);
  assert.equal((await fila(d1, 'cb:a')).unida_a, id);
  assert.equal((await d1.prepare('SELECT conv FROM conv_historial').first()).conv, id);
  // closed as done; they write the next day: open again, with a line in its history
  await d1.prepare("UPDATE conversaciones SET estado='resuelto', estado_en=? WHERE id=?").bind(AHORA, id).run();
  await recibir(env, ig('111', '¿Siguen teniendo la fecha?', AHORA + 86_400_000, 'm3'), AHORA + 86_400_000);
  assert.equal((await fila(d1, id)).estado, '');
  assert.match((await d1.prepare('SELECT nota FROM conv_historial ORDER BY id DESC').first()).nota, /Volvió a escribir por Instagram/);
});

test("Meta's conversation list fills what the webhook missed, once, with the person's name", async () => {
  const { d1 } = propia(), env = env0(d1), t = (ms) => new Date(ms).toISOString().replace('Z', '+0000');
  await recibir(env, ig('111', 'Hola, ¿abren mañana?', AHORA - 120_000, 'm1'), AHORA);
  const pedidas = [];
  const fetcher = async (u) => {
    u = String(u); pedidas.push(u);
    if (u.includes('/debug_token')) return new Response(JSON.stringify({ data: { is_valid: true, profile_id: '197', granular_scopes: [{ scope: 'instagram_manage_messages', target_ids: ['178'] }] } }));
    if (u.includes('platform=instagram')) return new Response(JSON.stringify({ data: [{ id: 'c1', updated_time: t(AHORA - 60_000), participants: { data: [{ id: '178', username: 'vinedodosbuhos' }, { id: '111', username: 'ana' }] } },
      { id: 'c2', updated_time: t(AHORA - 40 * 86_400_000), participants: { data: [{ id: '178' }, { id: '444' }] } }] }));
    if (u.includes('/c1?fields=messages')) return new Response(JSON.stringify({ messages: { data: [{ id: 'm9', created_time: t(AHORA - 60_000), from: { id: '178' }, message: 'Sí, de 12 a 7.' }, { id: 'm1', created_time: t(AHORA - 120_000), from: { id: '111' }, message: 'Hola, ¿abren mañana?' }] } }));
    if (u.includes('platform=messenger')) return new Response(JSON.stringify({ error: { message: 'Falta un permiso' } }));
    if (u.includes('/111?fields=name,username')) return new Response(JSON.stringify({ name: 'Ana Ruiz', username: 'ana' }));
    throw new Error(`no esperada: ${u}`);
  };
  const r = await traerMeta(env, AHORA, fetcher);
  assert.deepEqual([r.instagram, r.messenger.error], [{ traidos: 1 }, 'Falta un permiso']);
  const f = await fila(d1, hiloId('instagram', '111'));
  assert.deepEqual(JSON.parse(f.transcripcion).map((m) => m.r), ['u', 'a']);
  assert.equal(f.nombre, 'Ana Ruiz');
  assert.equal(await fila(d1, hiloId('instagram', '444')), null);         // older than a week: left alone
  // the next read asks only for conversations that moved since this one
  assert.deepEqual((await traerMeta(env, AHORA, fetcher)).instagram, { traidos: 0 });    // read again: nothing twice
  await d1.prepare("UPDATE meta_sync SET leida_en=? WHERE plataforma='instagram'").bind(AHORA + 3_600_000).run();
  const antes = pedidas.length;
  assert.deepEqual((await traerMeta(env, AHORA + 3_700_000, fetcher)).instagram, { traidos: 0 });
  assert.ok(!pedidas.slice(antes).some((u) => u.includes('/c1?')));
  const sync = (await d1.prepare('SELECT plataforma, leida_en, error FROM meta_sync ORDER BY plataforma').all()).results;
  assert.deepEqual(sync.map((x) => [x.plataforma, !!x.leida_en, x.error]), [['instagram', true, ''], ['messenger', false, 'Falta un permiso']]);
});

test("a reply from Pulso on a Meta card shows in its transcript as the team's", async () => {
  const { d1 } = propia(), env = env0(d1);
  await recibir(env, ig('111', '¿Abren el lunes?', AHORA - 600_000, 'm1'), AHORA);
  const r = await enviarMeta(env, hiloId('instagram', '111'), 'Hola, los lunes cerramos.', 'Diana', AHORA, async () => new Response(JSON.stringify({ message_id: 'out1' })));
  assert.equal(r.ok, true);
  const f = await fila(d1, hiloId('instagram', '111'));
  assert.deepEqual(JSON.parse(f.transcripcion).map((m) => [m.r, m.t]), [['u', '¿Abren el lunes?'], ['a', 'Hola, los lunes cerramos.']]);
  assert.equal(f.estado, 'contactado');
});
