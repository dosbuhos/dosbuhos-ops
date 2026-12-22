import test from 'node:test';
import assert from 'node:assert/strict';
import { propia, velada } from './d1.js';
import worker from '../src/worker.js';
import { firmarLista, ligasGuardadas, ligasEquipos } from '../src/lista-publica.js';

// Events leads only open signed in at apps.dosbuhos.com/eventos/ (Eric, 22 Dec 2026).
const INDEX = '<html><head></head><body><div id="app"></div><script type="module" src="n/app.js"></script></body></html>';
const enc = new TextEncoder(), b64u = (b) => Buffer.from(b).toString('base64url');
async function firmado(secreto, u) {
  const j = JSON.stringify(u), ts = String(Math.floor(Date.now() / 1000)), k = await crypto.subtle.importKey('raw', enc.encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return { 'x-db-user': b64u(enc.encode(j)), 'x-db-ts': ts, 'x-db-sig': b64u(new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(`${ts}.${j}`)))) };
}
async function armar() {
  const { d1 } = propia(), env = { DB: d1, VELADA: velada().d1, HUB_SECRET: 's3cret', EVENTOS_LUIS: 'eventos@dosbuhos.com', KPI_APROBAR: 'eric@x.com', ASSETS: { fetch: async (r) => new Response(new URL(r.url).pathname === '/index.html' ? INDEX : `asset ${new URL(r.url).pathname}`) } };
  for (const [id, area, asignado] of [['cb:luis', 'eventos', 'luis'], ['cb:mel', 'eventos', 'melanie'], ['cb:tour', 'enoturismo', 'diana']])
    await d1.prepare("INSERT INTO conversaciones (id, canal, fuente, creada, actualizada, mensajes, transcripcion, contacto, firma, seguimiento, calificada, area, asignado, estado, pregunta) VALUES (?, 'chat', 'Instagram', ?, ?, 1, '[]', '', '', 1, 1, ?, ?, 'pendiente', 'Boda')").bind(id, Date.now() - 1000, Date.now() - 1000, area, asignado).run();
  const pide = async (ruta, email, name, o = {}) => worker.fetch(new Request(`https://x${ruta}`, { ...o, headers: { 'x-db-app': 'eventos', ...(email ? await firmado('s3cret', { email, name, role: 'editor' }) : {}), ...(o.headers || {}) } }), env, { waitUntil() {} });
  return { d1, env, pide };
}

test('signed out or forged: nothing; signed in: only the events leads', async () => {
  const { env, pide } = await armar();
  assert.equal((await pide('/')).status, 401); assert.equal((await pide('/api/conversaciones')).status, 401);
  assert.equal((await worker.fetch(new Request('https://x/api/conversaciones', { headers: { 'x-db-app': 'eventos', ...(await firmado('otro', { email: 'eventos@dosbuhos.com', name: 'x' })) } }), env, { waitUntil() {} })).status, 401);
  const ids = async (r) => (await r.json()).seguimiento.map((x) => x.id).sort();
  assert.deepEqual(await ids(await pide('/prospectos/api/conversaciones?dias=30', 'eventos@dosbuhos.com', 'Eventos')), ['cb:luis']);
  assert.deepEqual(await ids(await pide('/equipo/api/conversaciones?dias=30', 'melanie@x.com', 'Melanie Harris')), ['cb:luis', 'cb:mel']);
  assert.equal((await pide('/prospectos/api/conversacion?id=cb:tour', 'eventos@dosbuhos.com', 'Eventos')).status, 404);
  assert.equal(await (await pide('/', 'eventos@dosbuhos.com', 'Eventos')).text(), 'asset /eventos'); assert.equal((await pide('/prospectos', 'eventos@dosbuhos.com', 'Eventos')).headers.get('location'), '/prospectos/');
  assert.equal((await pide('/api/ev')).status, 401); assert.equal((await pide('/equipo/api/ev', 'eventos@dosbuhos.com', 'Eventos')).status, 404);
  assert.match(await (await pide('/prospectos/', 'eventos@dosbuhos.com', 'Eventos')).text(), /"yo":"Luis Quezada"/);
});

test('changes carry the signed-in name, never one sent by the page', async () => {
  const { d1, pide } = await armar(), post = (email, name) => pide('/prospectos/api/conversacion/estado', email, name, { method: 'POST', body: JSON.stringify({ id: 'cb:luis', estado: 'contactado', nota: 'Le escribí con fechas.', quien: 'Otra Persona' }) });
  const firma = async () => (await d1.prepare("SELECT atiende FROM conversaciones WHERE id='cb:luis'").first()).atiende;
  assert.equal((await post('eventos@dosbuhos.com', 'Eventos')).status, 200); assert.equal(await firma(), 'Luis Quezada');
  assert.equal((await post('melanie@x.com', 'Melanie Harris')).status, 200); assert.equal(await firma(), 'Melanie Harris');
});

test('his month: Luis works it, Eric approves it, Melanie only reads it', async () => {
  const { pide } = await armar(), ver = async (e, n) => (await pide('/api/kpis?m=2026-12', e, n)).json();
  const l = await ver('eventos@dosbuhos.com', 'Eventos'), m = await ver('melanie@x.com', 'Melanie Harris'), e = await ver('eric@x.com', 'Eric');
  assert.deepEqual([l.dueno, l.mira, m.dueno, m.mira, e.dueno, e.mira], [false, false, false, true, true, false]);
  assert.equal((await pide('/api/kpis/entregar', 'melanie@x.com', 'Melanie Harris', { method: 'POST', body: '{"m":"2026-12"}' })).status, 403);
});

test('old open links stop showing events; other teams keep theirs', async () => {
  const { env } = await armar(), va = async (f, r = '') => { const t = await firmarLista(env, f, Date.now()); return worker.fetch(new Request(`https://x/s/${t}${r}`), env, { waitUntil() {} }); };
  for (const f of [{ persona: 'luis' }, { equipo: 'eventos' }, 'eventos', 'todo']) {
    const r = await va(f); assert.equal(r.status, 302, JSON.stringify(f)); assert.match(r.headers.get('location'), /^https:\/\/apps\.dosbuhos\.com\//);
    assert.equal((await va(f, '/api/conversaciones')).status, 410); assert.equal((await va(f, '/antes')).status, 302); assert.equal((await va(f, '/mes')).status, 302);
  }
  assert.equal((await va({ persona: 'melanie' }, '/api/conversaciones')).status, 200); assert.equal((await va({ equipo: 'vinos' })).status, 200);
  const g = await ligasGuardadas(env, 'https://x', Date.now()), eq = await ligasEquipos(env, 'https://x', Date.now());
  assert.equal(g.luis, 'https://apps.dosbuhos.com/eventos/'); assert.equal(eq.eventos, 'https://apps.dosbuhos.com/eventos/equipo/'); assert.match(g.joseluis, /\/s\//);
});
