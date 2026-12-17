import test from 'node:test';
import assert from 'node:assert/strict';
import { propia } from './d1.js';
import { ligaConexion, conectarGmail, sincronizarBodega, hiloAConversacion, cifrar, descifrar, leerClasificacion } from '../src/bodega.js';
import { detalle, reporte } from '../src/conversaciones.js';

const AHORA = Date.parse('2026-12-05T22:00:00Z');
const b64 = (s) => Buffer.from(s).toString('base64url');
const msg = (id, de, texto, horas, sent = false, asunto = 'Boda en mayo', para = '') => ({ id, internalDate: String(AHORA - horas * 3600_000), labelIds: sent ? ['SENT'] : ['INBOX'],
  payload: { headers: [{ name: 'From', value: de }, { name: 'Subject', value: asunto }, { name: 'To', value: para }], mimeType: 'text/plain', body: { data: b64(texto) } } });
const BOD = 'Bodega Dos Búhos <bodega.dosbuhos@gmail.com>';
const env0 = (d1) => ({ DB: d1, HUB_SECRET: 'h', GMAIL_OAUTH_CLIENT: 'cid', GMAIL_OAUTH_SECRET: 'sec', ANTHROPIC_API_KEY: 'k' });

test('the refresh token is stored encrypted and comes back intact', async () => {
  const env = { HUB_SECRET: 'h' }, c = await cifrar(env, '1//refresh');
  assert.ok(!c.includes('refresh')); assert.equal(await descifrar(env, c), '1//refresh');
});

test('a thread keeps only what each message says and knows who wrote last', () => {
  const c = hiloAConversacion({ id: 't1', messages: [msg('1', 'Laura Pérez <laura@x.com>', 'Hola, queremos casarnos en mayo, 120 personas.\n\nOn Mon wrote:\n> viejo', 30), msg('2', BOD, 'Con gusto, le paso a Melanie.', 20, true, 'Re: Boda', 'Laura <laura@x.com>')] });
  assert.equal(c.id, 'gm:t1'); assert.equal(c.contacto, 'laura@x.com'); assert.equal(c.nombre, 'Laura Pérez'); assert.equal(c.ultimoNuestro, true);
  const t = JSON.parse(c.transcripcion);
  assert.deepEqual(t.map((m) => m.r), ['u', 'b']); assert.match(t[0].t, /^Asunto: Boda en mayo\n/); assert.ok(!t[0].t.includes('viejo'));
  assert.equal(hiloAConversacion({ id: 't2', messages: [msg('3', BOD, 'Boletín', 2, true)] }), null);   // only us: nothing to follow up
});

test('a website-form lead keeps the guest\'s email, bounces are ignored, and an internal forward is not a reply', () => {
  const forma = msg('1', 'Bodega Dos Búhos <reservaciones@dosbuhos.com>', 'Name\n\nJessica Hinojosa\n\nEmail\n\nanalee@gmail.com\n\nMensaje\n\nBoda de 250', 50, false, 'New message from "Bodega Dos Búhos"', 'bodega.dosbuhos@gmail.com');
  const reenvio = msg('2', BOD, '---------- Forwarded message ---------\nName\n\nJessica\n\nEmail\n\nanalee@gmail.com', 40, true, 'Fwd: New message', 'marketingthechange@gmail.com, eventos@dosbuhos.com');
  const rebote = msg('3', 'Mail Delivery Subsystem <mailer-daemon@googlemail.com>', 'No se ha completado la entrega', 39);
  const c = hiloAConversacion({ id: 'f', messages: [forma, reenvio, rebote] });
  assert.deepEqual([c.contacto, c.nombre, c.ultimoNuestro, c.ultimaNuestra], ['analee@gmail.com', 'Jessica Hinojosa', false, 0]);
  assert.match(JSON.parse(c.transcripcion)[1].t, /^\[Interno/);
  assert.equal(JSON.parse(c.transcripcion).length, 2);
  // The form can come marked as sent from this inbox; a reply whose To differs from the sender still counts.
  const enviada = { ...forma, labelIds: ['SENT'] };
  assert.equal(hiloAConversacion({ id: 'g', messages: [enviada] }).contacto, 'analee@gmail.com');
  const otro = hiloAConversacion({ id: 'u', messages: [msg('5', 'Luis <mxtraces@uline.com>', '¿Llegó?', 10), msg('6', BOD, 'Sí llegó', 5, true, 'Re: O#', 'Luis R. <luis.r@uline.com>')] });
  assert.equal(otro.ultimoNuestro, true);
  // Mail only among the team is not a lead.
  assert.equal(hiloAConversacion({ id: 'i', messages: [msg('4', 'Michael <michael@dosbuhos.com>', '¿Ya se contestaron?', 5)] }), null);
});

test('the sign-in link is signed, and the return refuses a wrong account or a forged state', async () => {
  const { d1 } = propia(), env = env0(d1);
  const liga = new URL(await ligaConexion(env, AHORA));
  assert.equal(liga.searchParams.get('login_hint'), 'bodega.dosbuhos@gmail.com'); assert.equal(liga.searchParams.get('access_type'), 'offline');
  const state = liga.searchParams.get('state');
  let cuenta = 'otra@gmail.com';
  const fetcher = async (u) => u.includes('oauth2') ? new Response(JSON.stringify({ access_token: 'a', refresh_token: 'r1' })) : new Response(JSON.stringify({ emailAddress: cuenta }));
  const req = (s) => new Request(`https://x/auth/gmail?code=c&state=${s}`);
  assert.equal((await conectarGmail(req('zz.forged'), env, AHORA, fetcher)).status, 400);
  assert.equal((await conectarGmail(req(state), env, AHORA, fetcher)).status, 400);
  assert.equal(await d1.prepare('SELECT * FROM cuentas_correo').first(), null);
  cuenta = 'bodega.dosbuhos@gmail.com';
  assert.equal((await conectarGmail(req(state), env, AHORA, fetcher)).status, 200);
  const fila = await d1.prepare('SELECT * FROM cuentas_correo').first();
  assert.equal(await descifrar(env, fila.token), 'r1');
  assert.equal((await conectarGmail(req(state), env, AHORA + 100 * 60_000, fetcher)).status, 200);  // a tab left open an hour and a half still works
  const vencida = await conectarGmail(req(state), env, AHORA + 121 * 60_000, fetcher);
  assert.equal(vencida.status, 400); assert.match(await vencida.text(), /bodega\/conectar/);           // after two hours: expired, with a way to a new one
});

test('the inbox becomes follow-ups: sorted by Claude, replies mark them in contact, newsletters stay out', async () => {
  const { d1 } = propia(), env = env0(d1);
  await d1.prepare("INSERT INTO cuentas_correo (buzon, token, conectada) VALUES ('bodega.dosbuhos@gmail.com', ?, 1)").bind(await cifrar(env, 'r1')).run();
  const hilos = {
    a: { id: 'a', messages: [msg('1', 'Laura <laura@x.com>', 'Boda en mayo para 120', 10)] },
    b: { id: 'b', messages: [msg('2', 'Hotel Rosewood <ventas@rw.com>', 'Queremos 10 cajas', 30, false, 'Pedido'), msg('3', BOD, 'Le mando precios', 2, true, 'Pedido', 'ventas@rw.com')] },
    c: { id: 'c', messages: [msg('4', 'News <news@promo.com>', '50% off', 5, false, 'Promo')] },
  };
  const llamadas = [];
  const fetcher = async (u, o) => {
    if (u.includes('oauth2')) return new Response(JSON.stringify({ access_token: 'a' }));
    if (u.includes('/threads?')) { llamadas.push(new URL(u).searchParams.get('q')); return new Response(JSON.stringify({ threads: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] })); }
    if (u.includes('/threads/')) return new Response(JSON.stringify(hilos[u.split('/threads/')[1].split('?')[0]]));
    if (u.includes('anthropic')) {
      const texto = JSON.parse(o.body).messages[0].content;
      assert.match(texto, /BODEGA: Le mando precios/);
      const por = {
        'laura@x.com': { negocio: true, area: 'eventos', nombre: 'Laura', quien: 'evento', pregunta: 'Boda en mayo', resumen: 'Pide cotización', seguimiento: true, motivo: 'Pasar a Melanie', prioridad: 'alta' },
        'ventas@rw.com': { negocio: true, area: 'vino', nombre: 'Rosewood', quien: 'otro', pregunta: '10 cajas', resumen: 'Le mandamos precios', seguimiento: true, motivo: 'Confirmar pedido', prioridad: 'alta' },
        'news@promo.com': { negocio: false, area: 'otro', pregunta: 'Promo', resumen: 'Boletín', seguimiento: true } };
      const hilos2 = [...texto.matchAll(/### Hilo (\d+) · de (\S+)/g)].map(([, i, de]) => ({ i: Number(i), ...por[de] }));
      return new Response(JSON.stringify({ content: [{ type: 'tool_use', input: { hilos: hilos2 } }] }));
    }
    throw new Error(u);
  };
  await d1.prepare("INSERT INTO conversaciones (id, canal, fuente, creada, actualizada, mensajes, transcripcion, contacto, firma, seguimiento, estado) VALUES ('cb:rw', 'chat', 'Instagram', ?, ?, 1, '[]', 'ventas@rw.com', 'x', 1, '')").bind(AHORA - 40 * 3600_000, AHORA - 40 * 3600_000).run();
  const r = await sincronizarBodega(env, AHORA, { fetcher });
  assert.deepEqual(r, { ok: true, leidos: 3, ordenados: 3 });
  assert.match(llamadas[0], /^in:inbox -category:promotions -category:social -category:updates -category:forums after:\d+$/);
  const a = await detalle(env, 'gm:a'), b = await detalle(env, 'gm:b'), c = await detalle(env, 'gm:c');
  assert.deepEqual([a.area, a.estado, !!a.seguimiento], ['eventos', '', true]);
  assert.deepEqual([b.area, b.estado, b.atiende], ['vino', 'contactado', 'Respondido desde bodega@']);
  assert.deepEqual([c.resultado, !!c.seguimiento], ['fuera_de_tema', false]);
  const chat = await detalle(env, 'cb:rw');
  assert.deepEqual([chat.estado, chat.atiende], ['contactado', 'Correo de bodega@']);       // answered by email: the chat counts as contacted
  // The guest writes again: it stays "En contacto" (a person is handling it) and the card says they wrote again.
  hilos.b.messages.push(msg('5', 'Hotel Rosewood <ventas@rw.com>', '¿Y el envío?', 1, false, 'Pedido'));
  await sincronizarBodega(env, AHORA + 3600_000, { fetcher: async (u, o) => u.includes('/threads?') ? new Response(JSON.stringify({ threads: [{ id: 'b' }] })) : fetcher(u, o) });
  assert.equal((await detalle(env, 'gm:b')).estado, 'contactado');
  // Mail does not count as Tito's grades.
  const rep = await reporte(env, 7, AHORA + 3600_000);
  assert.equal(rep.resumen.calificadas, 0);                                              // mail is not graded as Tito
  assert.deepEqual([rep.resumen.correo.negocio, rep.resumen.correo.sinRespuesta, rep.resumen.correo.conectado], [2, 0, true]);
  const laura = rep.seguimiento.find((x) => x.id === 'gm:a');
  assert.deepEqual([laura.canal, laura.sinRespuesta], ['correo', 0]);
  const tarde = await reporte(env, 7, AHORA + 3 * 86_400_000);                           // three days later, still untouched
  assert.equal(tarde.seguimiento.find((x) => x.id === 'gm:a').sinRespuesta, 3);          // late after a day: 3 days, 10 hours
  assert.equal(tarde.resumen.correo.sinRespuesta, 1);                                    // the one in contact is not "sin respuesta"...
  assert.equal(tarde.seguimiento.find((x) => x.id === 'gm:b').escribio, 1);              // ...its card says the guest wrote again
  // Our reply to Laura: Contactado on the next read, kept as sorted, without asking Claude again.
  let claude = 0; const cuenta = async (u, o) => { if (u.includes('anthropic')) claude++; return fetcher(u, o); };
  hilos.a.messages.push(msg('6', BOD, 'Con gusto, le mando opciones', 0.5, true, '', 'laura@x.com'));
  await sincronizarBodega(env, AHORA + 2 * 3600_000, { fetcher: async (u, o) => u.includes('/threads?') ? new Response(JSON.stringify({ threads: [{ id: 'a' }] })) : cuenta(u, o) });
  const a2 = await detalle(env, 'gm:a');
  assert.deepEqual([a2.estado, a2.area], ['contactado', 'eventos']);
  assert.equal((await d1.prepare("SELECT calificada FROM conversaciones WHERE id='gm:a'").first()).calificada !== null, true);
  assert.equal(claude, 0);
  // Answered and archived: the thread is no longer in the inbox, only in Sent. Our reply still shows, and a sent-only
  // thread Pulso never knew does not become a conversation.
  hilos.c.messages.push(msg('7', BOD, 'Gracias, no', 0.2, true, '', 'news@promo.com'));
  hilos.d = { id: 'd', messages: [msg('8', BOD, 'Hola Ana, te escribo de Dos Búhos', 0.1, true, 'Hola', 'ana@y.com')] };
  hilos.a.messages.push(msg('9', BOD, 'Le confirmo el sábado', 0.1, true, '', 'laura@x.com'));
  const qs = [];
  await sincronizarBodega(env, AHORA + 3 * 3600_000, { fetcher: async (u, o) => { if (!u.includes('/threads?')) return fetcher(u, o); const q = new URL(u).searchParams.get('q'); qs.push(q);
    return new Response(JSON.stringify({ threads: /^in:sent/.test(q) ? [{ id: 'a' }, { id: 'd' }] : [] })); } });
  assert.equal(qs.length, 2); assert.match(qs[1], /^in:sent after:\d+$/);
  assert.match(JSON.stringify((await detalle(env, 'gm:a')).mensajes), /Le confirmo el sábado/);
  assert.equal(await detalle(env, 'gm:d'), null);
});

test('a reply without the tool still reads the JSON list', () => {
  const r = leerClasificacion({ content: [{ type: 'text', text: 'ok [{"i":0,"negocio":true,"area":"club","pregunta":"x","resumen":"y","seguimiento":false}]' }] });
  assert.deepEqual([r[0].area, r[0].seguimiento, r[0].prioridad], ['club', false, '']);
});

test('without a connected account the cron does nothing', async () => {
  const { d1 } = propia();
  assert.deepEqual(await sincronizarBodega(env0(d1), AHORA), { ok: true, sinCuenta: true });
});

test('the bodega route answers admins through the API', async () => {
  const { d1 } = propia();
  const worker = (await import('../src/worker.js')).default;
  const env = { ...env0(d1), ENVIRONMENT: 'dev', DEV_USER: 'a@dosbuhos.com', DEV_ROLE: 'admin', ASSETS: { fetch: () => new Response('x') } };
  const r = await worker.fetch(new Request('https://x/api/correo/bodega'), env, { waitUntil() {} });
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.conectada, null); assert.match(j.liga, /^https:\/\/accounts\.google\.com\//);
});
