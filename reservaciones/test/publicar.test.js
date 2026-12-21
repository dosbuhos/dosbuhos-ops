// Posting a finished flyer to Facebook and Instagram (Eric, 20 Dec 2026): only managers, only an approved flyer with its
// picture, each network on its own, and the picture Meta fetches is public only by its unguessable name, for two days.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { propia } from './d1.js';
import { publicar, imagenPublica, estado, PAGE_ID } from '../src/publicar.js';

const AHORA = Date.parse('2026-12-20T18:00:00-06:00');
function base() {
  const { db, d1 } = propia();
  db.prepare("INSERT INTO flyers (id, llave, titulo, mes, estado, creado, actualizado) VALUES (7, 'p:3', 'Cata comparativa', '2026-12', 'aprobado', 1, 1)").run();
  db.prepare("INSERT INTO flyer_finales (flyer_id, parte, datos, creado) VALUES (7, 0, ?, 1)").run(btoa('JPEGDATA'));
  return { db, env: { DB: d1, META_PAGE_TOKEN: 'tok', META_APP_SECRET: 's', PULSO_ORIGEN: 'https://pulso.example' } };
}
function meta(log, { igFalla = false } = {}) {
  return async (u, o = {}) => {
    const url = String(u), body = o.body ? Object.fromEntries(new URLSearchParams(String(o.body))) : null; log.push([o.method || 'GET', url.replace('https://graph.facebook.com/v21.0/', ''), body]);
    const r = (j) => ({ ok: true, json: async () => j });
    if (url.includes('fields=access_token')) return r({ access_token: 'pagetok', instagram_business_account: { id: 'IG1' } });
    if (url.endsWith(`${PAGE_ID}/photos`)) return r({ id: '55', post_id: `${PAGE_ID}_99` });
    if (url.endsWith('IG1/media')) return igFalla ? r({ error: { code: 10, message: 'Application does not have permission' } }) : r({ id: 'C1' });
    if (url.includes('C1?fields=status_code')) return r({ status_code: 'FINISHED' });
    if (url.endsWith('IG1/media_publish')) return r({ id: 'M1' });
    if (url.includes('M1?fields=permalink')) return r({ permalink: 'https://www.instagram.com/p/abc/' });
    return r({});
  };
}
const GER = { gerencia: true, nombre: 'Eric' };

test('a manager posts an approved flyer to both, with the caption, and Meta fetches the public copy', async () => {
  const { db, env } = base(), log = [];
  const r = await publicar(env, { id: 7, texto: 'Cata comparativa el viernes.\nReserva en dosbuhos.com', redes: ['facebook', 'instagram'] }, GER, AHORA, meta(log));
  assert.equal(r.ok, true); assert.deepEqual(r.errores, []);
  assert.equal(r.facebook.enlace, `https://www.facebook.com/${PAGE_ID}_99`); assert.equal(r.instagram.enlace, 'https://www.instagram.com/p/abc/');
  const foto = log.find((x) => x[1].endsWith('/photos'))[2];
  assert.match(foto.url, /^https:\/\/pulso\.example\/pub\/[0-9a-f]{36}\.jpg$/); assert.equal(foto.caption, 'Cata comparativa el viernes.\nReserva en dosbuhos.com');
  const llave = foto.url.match(/pub\/(.+)\.jpg/)[1];
  const img = await imagenPublica(env, llave, AHORA + 3600e3);
  assert.equal(img.status, 200); assert.equal(new TextDecoder().decode(await img.arrayBuffer()), 'JPEGDATA');
  assert.equal((await imagenPublica(env, llave, AHORA + 3 * 86_400_000)).status, 404);     // gone after two days
  assert.equal((await imagenPublica(env, 'f'.repeat(36), AHORA)).status, 404);
  const e = await estado(env, 7, GER, async () => ({ json: async () => ({ data: { is_valid: true, scopes: ['pages_manage_posts', 'pages_read_engagement', 'instagram_content_publish'] } }) }));
  assert.equal(e.listo, true); assert.equal(e.hechas.length, 1); assert.equal(e.hechas[0].instagram, 'https://www.instagram.com/p/abc/');
  db.close();
});

test('one network failing does not stop the other, and says why in words', async () => {
  const { env } = base(), log = [];
  const r = await publicar(env, { id: 7, texto: 'Hola', redes: ['facebook', 'instagram'] }, GER, AHORA, meta(log, { igFalla: true }));
  assert.equal(r.ok, true); assert.ok(r.facebook); assert.equal(r.instagram, null);
  assert.match(r.errores[0], /Instagram.*permiso/);
});

test('only managers, only approved flyers, never without a caption or a network', async () => {
  const { db, env } = base(), log = [];
  assert.match((await publicar(env, { id: 7, texto: 'x', redes: ['facebook'] }, { gerencia: false }, AHORA, meta(log))).error, /gerencia/);
  assert.match((await publicar(env, { id: 7, texto: '', redes: ['facebook'] }, GER, AHORA, meta(log))).error, /texto/);
  assert.match((await publicar(env, { id: 7, texto: 'x', redes: [] }, GER, AHORA, meta(log))).error, /Elige/);
  db.prepare("UPDATE flyers SET estado='borrador' WHERE id=7").run();
  assert.match((await publicar(env, { id: 7, texto: 'x', redes: ['facebook'] }, GER, AHORA, meta(log))).error, /aprobado/);
  assert.equal(log.length, 0);
  const e = await estado(env, 7, { gerencia: false });
  assert.equal(e.puede, false); assert.equal(e.listo, undefined);
});
