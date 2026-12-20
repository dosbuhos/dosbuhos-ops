import test from 'node:test';
import assert from 'node:assert/strict';
import { propia } from './d1.js';
import { cifrar } from '../src/bodega.js';
import { enviarCorreo, mensaje } from '../src/enviar.js';
import { detalle } from '../src/conversaciones.js';

const AHORA = Date.parse('2026-12-16T18:00:00Z'), B = 'bodega.dosbuhos@gmail.com';
const env0 = (d1) => ({ DB: d1, HUB_SECRET: 'h', GMAIL_OAUTH_CLIENT: 'c', GMAIL_OAUTH_SECRET: 's' });
// the message's headers, its text part and its HTML part (multipart/alternative since 20 Dec 2026)
const desarma = (raw) => { const t = Buffer.from(raw, 'base64url').toString('utf8'), i = t.indexOf('\r\n\r\n'), cab = t.slice(0, i), cuerpo = t.slice(i + 4);
  const lim = (cab.match(/boundary="([^"]+)"/) || [])[1];
  const partes = cuerpo.split(`--${lim}`).filter((p) => /Content-Type/.test(p)).map((p) => { const j = p.indexOf('\r\n\r\n'); return [p.slice(0, j), Buffer.from(p.slice(j + 4).replace(/\r\n/g, ''), 'base64').toString('utf8')]; });
  return { cab, texto: (partes.find(([h]) => /text\/plain/.test(h)) || [])[1], html: (partes.find(([h]) => /text\/html/.test(h)) || [])[1] }; };

test('the message has its headers, an encoded subject and the text intact', () => {
  const { cab, texto } = desarma(mensaje({ de: B, nombreDe: 'Bodega Dos Búhos', para: 'ana@x.com', asunto: 'Re: Menú degustación', texto: 'Hola Ana:\nsí, tenemos carta. ¡Te esperamos!', enRespuestaA: '<m2@x>', referencias: '<m1@x> <m2@x>' }));
  assert.match(cab, /^From: =\?UTF-8\?B\?.+\?= <bodega\.dosbuhos@gmail\.com>\r\nTo: ana@x\.com\r\nSubject: =\?UTF-8\?B\?/);
  assert.match(cab, /In-Reply-To: <m2@x>\r\nReferences: <m1@x> <m2@x>/);
  assert.equal(texto, 'Hola Ana:\r\nsí, tenemos carta. ¡Te esperamos!');
});

test('in the HTML part an OpenTable address reads "Book here" and keeps every parameter; the text keeps the address', () => {
  const ot = 'https://www.opentable.com.mx/booking/experiences-availability?rid=1258120&restref=1258120&lang=es-MX&ot_source=Restaurant%20website&experienceId=796500';
  const { texto, html } = desarma(mensaje({ de: B, nombreDe: 'Bodega Dos Búhos', para: 'don@x.com', asunto: 'Re: Tour', texto: `Hi Don,\n\nThe tour is $700 per adult:\n${ot}\n\nMenu: https://dosbuhos.com/menu/` }));
  assert.ok(texto.includes(ot));
  assert.ok(html.includes(`<a href="${ot.replace(/&/g, '&amp;')}">Book here</a>`), html);
  assert.ok(html.includes('<a href="https://dosbuhos.com/menu/">See the menu</a>'));
  const es = desarma(mensaje({ de: B, nombreDe: 'B', para: 'a@x.com', asunto: 'x', texto: `Hola Ana: la visita cuesta $700 por persona.\n${ot}` })).html;
  assert.match(es, />Reservar aquí</);
});

test('a reply goes out in the guest\'s thread, moves it to Contactado, and needs the send permission', async () => {
  const { d1 } = propia(), env = env0(d1);
  await d1.prepare("INSERT INTO conversaciones (id, canal, fuente, creada, actualizada, mensajes, transcripcion, contacto, firma, seguimiento, estado, borrador) VALUES ('gm:t1', 'correo', 'Correo bodega', ?, ?, 1, '[]', 'ana@x.com', 'x', 1, '', 'borrador')").bind(AHORA - 3600_000, AHORA - 3600_000).run();
  await d1.prepare('INSERT INTO cuentas_correo (buzon, token, conectada, alcance) VALUES (?, ?, 1, ?)').bind(B, await cifrar(env, 'r'), 'https://www.googleapis.com/auth/gmail.readonly').run();
  let enviado = null;
  const fetcher = async (u, o = {}) => {
    if (u.includes('oauth2')) return new Response(JSON.stringify({ access_token: 't' }));
    if (u.includes('/threads/t1')) return new Response(JSON.stringify({ messages: [{ payload: { headers: [{ name: 'Subject', value: 'Menú degustación' }, { name: 'Message-ID', value: '<m1@x>' }] } }, { payload: { headers: [{ name: 'Message-ID', value: '<m2@x>' }] } }] }));
    if (u.endsWith('/messages/send')) { enviado = JSON.parse(o.body); return new Response(JSON.stringify({ id: 's1' })); }
    throw new Error(u);
  };
  assert.match((await enviarCorreo(env, 'gm:t1', 'Hola Ana: sí tenemos carta.', 'Eric Maycotte', AHORA, fetcher)).error, /permiso de enviar/);
  assert.equal(enviado, null);
  await d1.prepare('UPDATE cuentas_correo SET alcance=? WHERE buzon=?').bind('https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send', B).run();
  assert.match((await enviarCorreo(env, 'gm:t1', '', 'Eric Maycotte', AHORA, fetcher)).error, /Escribe la respuesta/);
  const r = await enviarCorreo(env, 'gm:t1', 'Hola Ana: sí tenemos carta.', 'Eric Maycotte', AHORA, fetcher);
  assert.deepEqual(r, { ok: true, para: 'ana@x.com' });
  assert.equal(enviado.threadId, 't1');
  const { cab, texto } = desarma(enviado.raw);
  assert.match(cab, /In-Reply-To: <m2@x>/); assert.match(cab, /To: ana@x\.com/); assert.equal(texto, 'Hola Ana: sí tenemos carta.');
  const d = await detalle(env, 'gm:t1');
  assert.deepEqual([d.estado, d.atiende, d.borrador], ['contactado', 'Eric Maycotte', '']);
  // further along, a reply keeps the stage
  await d1.prepare("UPDATE conversaciones SET estado='propuesta' WHERE id='gm:t1'").run();
  await enviarCorreo(env, 'gm:t1', 'Te mando la propuesta otra vez.', 'Eric Maycotte', AHORA + 1, fetcher);
  assert.equal((await detalle(env, 'gm:t1')).estado, 'propuesta');
  // the reply is in the thread right away, and a guest who wrote again is answered: no "Escribió de nuevo"
  const { reporte } = await import('../src/conversaciones.js');
  await d1.prepare("UPDATE conversaciones SET estado='contactado', estado_en=?, actualizada=?, calificada=1 WHERE id='gm:t1'").bind(AHORA - 86_400_000, AHORA - 3600_000).run();
  assert.equal((await reporte(env, 7, AHORA)).seguimiento.find((x) => x.id === 'gm:t1').escribio, 1);
  await enviarCorreo(env, 'gm:t1', 'Confirmada tu mesa a las 14:00.', 'Eric Maycotte', AHORA + 2, fetcher);
  const d2 = await detalle(env, 'gm:t1');
  assert.deepEqual(d2.mensajes.at(-1), { r: 'b', t: 'Confirmada tu mesa a las 14:00.' });
  assert.deepEqual([d2.estado, d2.atiende], ['contactado', 'Eric Maycotte']);
  assert.equal((await reporte(env, 7, AHORA + 2)).seguimiento.find((x) => x.id === 'gm:t1').escribio, 0);
});
