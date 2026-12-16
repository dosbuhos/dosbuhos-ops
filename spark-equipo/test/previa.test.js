import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { previa, enPrevia } from '../src/previa.js';

// The redesign is built in the open, under /n/, while the team keeps working in today's app. Nobody but the preview list
// may land on it: a rep who finds the address must get today's app, exactly as before.
const env = (extra = {}) => ({ ENVIRONMENT: 'dev', PREVIEW_EMAILS: 'cabosari@dosbuhos.com', ASSETS: { fetch: async () => new Response('<html>nueva</html>', { headers: { 'content-type': 'text/html', 'cache-control': 'public, max-age=0' } }) }, ...extra });
const pide = (ruta, prefijo = '/spark') => new Request('https://x' + ruta, { headers: prefijo ? { 'X-DB-Prefix': prefijo } : {} });

test('only the preview list opens the redesign', async () => {
  let r = await previa(pide('/n/'), env({ DEV_USER: 'vendedor@dosbuhos.com' }), '/n/');
  assert.equal(r.status, 302); assert.equal(r.headers.get('location'), '/', 'a rep lands on the app he knows (the Hub puts its prefix in front)');
  r = await previa(pide('/n/'), env({ DEV_USER: 'cabosari@dosbuhos.com' }), '/n/');
  assert.equal(r.status, 200); assert.match(await r.text(), /nueva/); assert.equal(r.headers.get('cache-control'), 'private, no-store');
  r = await previa(pide('/n/'), env({ DEV_USER: 'Cabosari@DosBuhos.com' }), '/n/');
  assert.equal(r.status, 200, 'the address is compared without case');
});

test('nobody passes without a verified sign-in, and an empty list lets nobody in', async () => {
  let r = await previa(pide('/n/', ''), { PREVIEW_EMAILS: 'cabosari@dosbuhos.com', ASSETS: env().ASSETS }, '/n/');
  assert.equal(r.status, 302); assert.equal(r.headers.get('location'), '/', 'opened directly, with no Hub in front');
  r = await previa(pide('/n/'), env({ DEV_USER: 'cabosari@dosbuhos.com', PREVIEW_EMAILS: '' }), '/n/');
  assert.equal(r.status, 302);
  assert.equal(enPrevia('', { PREVIEW_EMAILS: 'a@b.c' }), false); assert.equal(enPrevia(null, { PREVIEW_EMAILS: '' }), false);
});

test('the page is asked for with its trailing slash, so its relative files resolve under the Hub', async () => {
  for (const p of ['/n', '/n/index.html']) {
    const r = await previa(pide(p), env({ DEV_USER: 'cabosari@dosbuhos.com' }), p);
    assert.equal(r.status, 302); assert.equal(r.headers.get('location'), '/n/', 'from the app root: the Hub re-roots it, a prefix here would double');
  }
});

test('the worker guards the page before it serves any file, and the page never skips the worker', () => {
  const src = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
  const guarda = src.indexOf("if (p === '/n' || p === '/n/' || p === '/n/index.html') return previa(request, env, p);");
  assert.ok(guarda > 0 && guarda < src.indexOf("if (!p.startsWith('/api/')) return env.ASSETS.fetch(request);"));
  const cfg = readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
  for (const ruta of ['"/n"', '"/n/"', '"/n/index.html"']) assert.ok(cfg.slice(cfg.indexOf('run_worker_first')).split(']')[0].includes(ruta), `${ruta} runs the worker first`);
  assert.match(cfg, /"PREVIEW_EMAILS": "cabosari@dosbuhos\.com"/);
});

// The way production works: the Hub signs who is asking. The owner has two logins and both are Hub admins; only one is in
// the list. A rep, signed by the Hub just the same, still lands on today's app.
const firmada = async (ruta, quien, secreto = 'secreto-de-prueba') => {
  const b64u = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const json = JSON.stringify(quien), ts = String(Math.floor(Date.now() / 1000));
  const llave = await crypto.subtle.importKey('raw', new TextEncoder().encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = b64u(await crypto.subtle.sign('HMAC', llave, new TextEncoder().encode(`${ts}.${json}`)));
  return new Request('https://x' + ruta, { headers: { 'X-DB-User': b64u(new TextEncoder().encode(json)), 'X-DB-Ts': ts, 'X-DB-Sig': sig, 'X-DB-Prefix': '/spark' } });
};
test('a Hub admin opens the preview with any of his logins; a signed rep does not', async () => {
  const e = { HUB_SECRET: 'secreto-de-prueba', PREVIEW_EMAILS: 'cabosari@dosbuhos.com', ASSETS: env().ASSETS };
  let r = await previa(await firmada('/n/', { email: 'otro-correo-del-dueno@example.com', name: 'Dueño', hubAdmin: true }), e, '/n/');
  assert.equal(r.status, 200);
  r = await previa(await firmada('/n/', { email: 'vendedor@dosbuhos.com', name: 'Vendedor', hubAdmin: false }), e, '/n/');
  assert.equal(r.status, 302); assert.equal(r.headers.get('location'), '/');
  r = await previa(await firmada('/n/', { email: 'vendedor@dosbuhos.com', name: 'Vendedor', hubAdmin: true }, 'otro-secreto'), e, '/n/');
  assert.equal(r.status, 302, 'a signature made with another secret is nobody');
});
