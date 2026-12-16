import test from 'node:test';
import assert from 'node:assert/strict';
import { propia } from './d1.js';
import { firmarLista, listaApp } from '../src/lista-publica.js';

const AHORA = Date.parse('2026-12-16T19:00:00Z');
const INDEX = '<html><head><script>if (\'serviceWorker\' in navigator) navigator.serviceWorker.register(\'sw.js\');</script></head><body><div id="app"></div><script type="module" src="n/app.js"></script></body></html>';
const conAssets = (d1) => ({ DB: d1, HUB_SECRET: 's3cret', ASSETS: { fetch: async (r) => new Response(new URL(r.url).pathname === '/index.html' ? INDEX : `asset ${new URL(r.url).pathname}`) } });

test('a list link opens the new page set to its list, and answers only for what is inside it, with a name', async () => {
  const { d1 } = propia(), env = conAssets(d1);
  for (const [id, area, asignado] of [['cb:ev', 'eventos', 'luis'], ['cb:tour', 'enoturismo', 'diana']])
    await d1.prepare("INSERT INTO conversaciones (id, canal, fuente, creada, actualizada, mensajes, transcripcion, contacto, firma, seguimiento, calificada, area, asignado, estado, pregunta) VALUES (?, 'chat', 'Instagram', ?, ?, 1, '[]', '', 'x', 1, 1, ?, ?, '', 'Una pregunta')").bind(id, AHORA - 3600_000, AHORA - 3600_000, area, asignado).run();
  const t = await firmarLista(env, { equipo: 'eventos' }, AHORA), req = (path, o) => new Request(`https://x/s/${t}${path}`, o);
  // the page: Pulso's own, with the list's name and people, and no service worker
  const html = await (await listaApp(req('/'), env, t, '', AHORA)).text();
  assert.match(html, /window\.PULSO_LISTA = \{"titulo":"Eventos","equipo":"eventos","persona":"","gente":\["Luis Quezada","Melanie Harris"\]/); assert.doesNotMatch(html, /serviceWorker/);
  assert.equal(await (await listaApp(req('/n/app.js'), env, t, 'n/app.js', AHORA)).text(), 'asset /n/app.js');
  // its data: only Eventos
  const r = await (await listaApp(req('/api/conversaciones?dias=30'), env, t, 'api/conversaciones', AHORA)).json();
  assert.ok(r.seguimiento, JSON.stringify(r).slice(0, 300)); assert.deepEqual(r.seguimiento.map((x) => x.id), ['cb:ev']); assert.equal(r.yo.lista, true);
  assert.equal((await listaApp(req('/api/conversacion?id=cb:tour'), env, t, 'api/conversacion', AHORA)).status, 404);
  // a change needs a name, and carries it
  const post = (p, b) => listaApp(req(`/api/${p}`, { method: 'POST', body: JSON.stringify(b) }), env, t, `api/${p}`, AHORA);
  assert.equal((await post('conversacion/estado', { id: 'cb:ev', estado: 'contactado', nota: 'Le escribí con fechas.' })).status, 400);
  assert.equal((await post('conversacion/estado', { id: 'cb:tour', estado: 'contactado', nota: 'Le escribí con fechas.', quien: 'Melanie Harris' })).status, 404);
  assert.equal((await post('conversacion/estado', { id: 'cb:ev', estado: 'contactado', nota: 'Le escribí con fechas.', quien: 'Melanie Harris' })).status, 200);
  const f = await d1.prepare("SELECT estado, atiende FROM conversaciones WHERE id='cb:ev'").first();
  assert.deepEqual([f.estado, f.atiende], ['contactado', 'Melanie Harris (liga)']);
  // a forged or expired link reads nothing
  assert.equal((await listaApp(req('/api/conversaciones'), env, 'x.y.z', 'api/conversaciones', AHORA)).status, 410);
});
