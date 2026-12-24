// The front door of Velada, against a running copy: put HUB_SECRET=prueba-local in .dev.vars, start
// `npx wrangler dev --port 8799 --local`, apply the migrations locally, then `node test/sesion.test.mjs`.
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const B = process.env.BASE || 'http://localhost:8799', KEY = 'prueba-local';
const hub = (app, role, email, adm = false, key = KEY) => { const j = JSON.stringify({ email, name: email.split('@')[0], role, hubAdmin: adm }), ts = String(Math.floor(Date.now() / 1000));
  return { 'X-DB-App': app, 'X-DB-User': Buffer.from(j).toString('base64url'), 'X-DB-Ts': ts, 'X-DB-Sig': crypto.createHmac('sha256', key).update(`${ts}.${j}`).digest('base64url') }; };
const g = (p, h = {}, o = {}) => fetch(B + p, { headers: h, redirect: 'manual', ...o });
const st = async (p, h, o) => (await g(p, h, o)).status;
const entrar = async (h) => { const l = new URL((await g('/', h)).headers.get('location')), r = await g(l.pathname + l.search); return { cookie: (r.headers.get('set-cookie') || '').split(';')[0], pase: l.searchParams.get('p') }; };
// Signed out: pages go to the sign-in, data answers 401, invented file names don't show the app.
for (const p of ['/', '/index.html', '/guia', '/evento', '/ajustes', '/pdf/q/abc/x.pdf']) assert.equal(await st(p), 302, p);
for (const p of ['/me', '/precios.js', '/api/quotes', '/api/settings', '/api/settings?scope=quote', '/api/revisar', '/api/events/abc', '/api/supuestos', '/api/cambios']) assert.equal(await st(p), 401, p);
assert.equal(await st('/api/quotes', {}, { method: 'POST', body: '{}' }), 401);
assert.equal(await st('/api/quotes/abc', {}, { method: 'DELETE' }), 401);
for (const p of ['/img/nada', '/fonts/nada', '/icons/index.html', '/faviconx']) assert.equal(await st(p), 404, p);
for (const p of ['/equipo', '/api/equipo', '/icons/icon-192.png']) assert.equal(await st(p), 200, p);
assert.doesNotMatch(await (await g('/reglas.js')).text(), /salarioDiario|margenOperacion|comision|rentaMelanie|luisTramos|costoNomina|melanieIncluido/);
// A header signed with another key is nobody.
for (const app of ['velada', 'cotizador', 'personal']) assert.equal(await st('/api/quotes', hub(app, 'admin', 'x@x.com', true, 'otra')), 401, app);
// Eric and Melanie: everything.
for (const h of [hub('cotizador', 'admin', 'eric@x.com', true), hub('cotizador', 'admin', 'mel@x.com')]) {
  const { cookie, pase } = await entrar(h);
  for (const p of ['/', '/api/quotes', '/api/settings', '/guia']) assert.equal(await st(p, { cookie }), 200, p);
  assert.equal((await (await g('/me', { cookie })).json()).admin, true);
  assert.equal(await st('/me', { cookie: 'vs=' + pase }), 401);   // the one-minute pass is not a session
  assert.equal(await st('/me', { cookie: cookie.slice(0, -2) + 'xx' }), 401);
}
// Never sends anyone to another site.
assert.match((await g('/?a=' + encodeURIComponent('//malo.com'), hub('cotizador', 'admin', 'e@x.com'))).headers.get('location'), /&a=%2F$/);
// The event pages through the Hub, as before.
for (const p of ['/', '/evento?id=1', '/ajustes', '/api/quotes', '/api/settings']) assert.equal(await st(p, hub('velada', 'editor', 'mel@x.com')), 200, p);
assert.equal(await st('/', hub('personal', 'editor', 'mel@x.com')), 200);
console.log('sesión: todo bien');
