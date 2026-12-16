import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { puerta } from '../src/previa.js';

// Since the switch the redesign (/n/) is Spark: the address the team knows sends there, and today's app stays at /?hoy=1
// for two weeks. Redirects are written from the app's root: the Hub puts its prefix in front.
const ASSETS = { fetch: async (r) => new Response(new URL(r.url).pathname.startsWith('/n/') ? '<html>nueva</html>' : '<html>de hoy</html>', { headers: { 'content-type': 'text/html', 'cache-control': 'public, max-age=0' } }) };
const pide = (ruta) => new Request('https://x' + ruta, { headers: { 'X-DB-Prefix': '/spark' } });

test('the address the team knows opens the new app, for everyone', async () => {
  for (const p of ['/', '/index.html']) {
    const r = await puerta(pide(p), { ASSETS }, p);
    assert.equal(r.status, 302); assert.equal(r.headers.get('location'), '/n/');
  }
  const r = await puerta(pide('/n/'), { ASSETS }, '/n/');
  assert.equal(r.status, 200); assert.match(await r.text(), /nueva/); assert.equal(r.headers.get('cache-control'), 'private, no-store');
});

test('today\'s app stays at /?hoy=1', async () => {
  let r = await puerta(pide('/?hoy=1'), { ASSETS }, '/');
  assert.equal(r.status, 200); assert.match(await r.text(), /de hoy/);
  r = await puerta(pide('/index.html?hoy=1'), { ASSETS }, '/index.html');
  assert.equal(r.status, 302); assert.equal(r.headers.get('location'), '/?hoy=1');
});

test('the page is asked for with its trailing slash, so its relative files resolve under the Hub', async () => {
  for (const p of ['/n', '/n/index.html']) {
    const r = await puerta(pide(p), { ASSETS }, p);
    assert.equal(r.status, 302); assert.equal(r.headers.get('location'), '/n/', 'from the app root: the Hub re-roots it, a prefix here would double');
  }
});

test('the worker answers these addresses before it serves any file', () => {
  const src = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
  const guarda = src.indexOf("if (p === '/' || p === '/index.html' || p === '/n' || p === '/n/' || p === '/n/index.html') return puerta(request, env, p);");
  assert.ok(guarda > 0 && guarda < src.indexOf("if (!p.startsWith('/api/')) return env.ASSETS.fetch(request);"));
  const cfg = readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
  for (const ruta of ['"/"', '"/index.html"', '"/n"', '"/n/"', '"/n/index.html"']) assert.ok(cfg.slice(cfg.indexOf('run_worker_first')).split(']')[0].includes(ruta), `${ruta} runs the worker first`);
});
