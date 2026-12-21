// A flyer's official facts (Eric, 20 Dec 2026: generic by default, "a place where the dates can be filled in and it can be
// recreated with the official dates and prices"), and an ad from the chat made editable (tipo 'rehacer').
import test from 'node:test';
import assert from 'node:assert/strict';
import { propia } from './d1.js';
import { api, trabajar } from '../src/flyer.js';
import { fichaFlyer } from '../src/programas.js';

const HOY = '2026-12-19', AHORA = Date.parse('2026-12-19T22:00:00Z');
const YO = { rol: 'Administración', admin: true, email: 'eric@dosbuhos.com', nombre: 'Eric' };
const sse = (eventos) => new Response(new ReadableStream({ start(c) { const e = new TextEncoder(); for (const x of eventos) c.enqueue(e.encode(`event: ${x.type}\ndata: ${JSON.stringify(x)}\n\n`)); c.close(); } }), { headers: { 'content-type': 'text/event-stream' } });
const herramienta = (nombre, input) => sse([{ type: 'message_start', message: {} }, { type: 'content_block_start', index: 0, content_block: { type: 'tool_use', name: nombre, id: 't1', input: {} } },
  { type: 'content_block_delta', index: 0, delta: { type: 'input_json_delta', partial_json: JSON.stringify(input) } }, { type: 'message_delta', delta: { stop_reason: 'tool_use' } }, { type: 'message_stop' }]);
const MAQ = { subir: 120, elementos: [{ id: 'titular', nombre: 'Titular', tipo: 'texto', texto: 'Doce *lugares*.', x: 84, y: 200, tam: 150, fuente: 'bodoni', color: '#141210' },
  { id: 'datos', nombre: 'Datos', tipo: 'texto', texto: 'VIERNES 9 DE ENERO · 7 PM', x: 84, y: 1100, tam: 30, fuente: 'archivo-datos', color: '#141210' }, { id: 'logo', tipo: 'logo', x: 996, y: 1300, ancho: 110 }] };
function falsos() {
  const vistos = [], b64 = Buffer.from('jpeg falso '.repeat(300)).toString('base64');
  const fetcher = async (url, init = {}) => {
    const u = String(url);
    if (u.startsWith('https://api.anthropic.com/')) { const b = JSON.parse(init.body), t = b.tools[0].name; vistos.push({ api: 'claude', t, b });
      if (t === 'anuncio') return herramienta('anuncio', { titular: 'Barrica *abierta*.', idea: 'La barrica como mesa.', textos: 'BARRICA ABIERTA\nSÁBADOS DE ENERO' });
      if (t === 'maqueta') return herramienta('maqueta', { revision: { ok: true, problemas: [], arreglo: '' }, ...MAQ });
      if (t === 'revision') return herramienta('revision', { ok: true, problemas: [], subir: 120, elementos: MAQ.elementos }); }
    if (u.startsWith('https://api.openai.com/v1/images/')) { vistos.push({ api: 'openai', ruta: u.split('/').pop() }); return new Response(JSON.stringify({ data: [{ b64_json: b64 }] })); }
    throw new Error(`fetch inesperado: ${u}`);
  };
  return { vistos, fetcher, b64 };
}
const pedir = (ruta, cuerpo, metodo = 'POST') => new Request(`https://pulso.local/api${ruta}`, { method: metodo, headers: { 'content-type': 'application/json' }, ...(metodo === 'POST' ? { body: JSON.stringify(cuerpo || {}) } : {}) });
const llamar = (env, ruta, cuerpo, fetcher, metodo = 'POST', q = '') => api(pedir(ruta + q, cuerpo, metodo), env, { yo: YO, hoy: HOY, ahora: AHORA, fetcher, ruta, url: new URL(`https://pulso.local/api${ruta}${q}`) });
async function programa(d1) {
  return `p:${(await d1.prepare("INSERT INTO programas (titulo, tipo, estado, desde, hasta, dias, precio, idea, meta_personas, hora_desde, hora_hasta, creada, actualizada) VALUES ('Barrica abierta', 'promocion', 'activo', '2027-01-01', '2027-01-31', '6', 650, 'Vino de barrica en la cava', 12, '13:00', '15:00', 1, 1)").run()).meta.last_row_id}`;
}

test('without official facts the flyer is told to stay generic; once typed, it gets them as they are', async () => {
  const { d1 } = propia(), llave = await programa(d1), { fetcher } = falsos(), env = { DB: d1 };
  const f0 = await fichaFlyer(env, llave, HOY);
  assert.match(f0.datos, /DATOS OFICIALES: todavía no hay/); assert.match(f0.datos, /Nunca escribas \[DEFINIR\]/);
  assert.match(f0.sugeridos.fechas, /sábado 2 de enero de 2027/); assert.equal(f0.sugeridos.horario, '13:00 a 15:00'); assert.equal(f0.sugeridos.precio, '$650 por persona'); assert.equal(f0.sugeridos.lugares, '');   // meta_personas is the month's target, not seats
  const g = await (await llamar(env, '/flyer/datos', null, fetcher, 'GET', `?llave=${llave}`)).json();
  assert.equal(g.guardados, null); assert.equal(g.sugeridos.precio, '$650 por persona'); assert.equal(g.campos.length, 5);
  const p = await (await llamar(env, '/flyer/datos', { llave, datos: { fechas: 'Sábados 9, 16 y 23 de enero', precio: '$650', horario: '' } }, fetcher)).json();
  assert.deepEqual(p.guardados, { fechas: 'Sábados 9, 16 y 23 de enero', horario: '', precio: '$650', lugares: '', reservar: '' });
  assert.match(p.pedido, /No cambies la imagen ni el diseño/); assert.match(p.pedido, /Fechas: Sábados 9, 16 y 23 de enero; Precio por persona: \$650\./);
  const f1 = await fichaFlyer(env, llave, HOY);
  assert.match(f1.datos, /DATOS OFICIALES \(los escribió el equipo/); assert.match(f1.datos, /Fechas: Sábados 9, 16 y 23 de enero/);
  // emptied again, the flyer goes back to generic
  await llamar(env, '/flyer/datos', { llave, datos: {} }, fetcher);
  assert.match((await fichaFlyer(env, llave, HOY)).datos, /todavía no hay/);
});

test('an ad from the chat is rebuilt as editable text over its clean picture, with no image edit when it has one', async () => {
  const { d1 } = propia(), llave = await programa(d1), { vistos, fetcher, b64 } = falsos();
  const creados = [], FLYER_FLUJO = { create: async (o) => { creados.push(o); return { id: o.id }; }, get: async () => ({ status: async () => ({ status: 'running' }) }) };
  const env = { DB: d1, ANTHROPIC_API_KEY: 'k', OPENAI_API_KEY: 'o', FLYER_FLUJO };
  const id = (await d1.prepare("INSERT INTO flyers (llave, titulo, mes, estado, direccion, maqueta, version, instancia, creado, actualizado) VALUES (?, 'Barrica abierta', '2027-01', 'borrador', ?, '{\"elementos\":[]}', 2, 'archivo:barrica', 1, 1)")
    .bind(llave, JSON.stringify({ titular: 'Barrica *abierta*.', idea: 'La barrica.', prompt: 'Make a photograph.' })).run()).meta.last_row_id;
  for (const [n, pedido] of [[1, 'Imagen de ChatGPT, sin texto'], [2, 'Anuncio terminado']]) await d1.prepare('INSERT INTO flyer_imagenes (flyer_id, n, parte, pedido, prompt, datos, creado) VALUES (?, ?, 0, ?, \'\', ?, 1)').bind(id, n, pedido, b64).run();
  // a change is still refused (it would stack text on the painted one); the rebuild starts
  assert.equal((await llamar(env, '/flyer/cambiar', { id, pedido: 'x' }, fetcher)).status, 400);
  const r = await (await llamar(env, '/flyer/rehacer', { id }, fetcher)).json();
  assert.equal(r.flyer.trabajo, 'limpiar'); assert.equal(creados[0].params.tipo, 'rehacer'); assert.equal(r.flyer.delChat, false);
  const pasos = [], paso = async (nombre, fn) => { pasos.push(nombre); return fn(); };
  await trabajar(env, creados[0].params, { paso, fetcher, pintar: async () => ({ jpeg: `data:image/jpeg;base64,${'A'.repeat(4000)}`, cajas: {} }) });
  assert.deepEqual(pasos, ['limpiar', 'leer', 'maqueta', 'revision-1', 'listo']);
  assert.equal(vistos.filter((x) => x.api === 'openai').length, 0, 'the clean picture was used, no edit');
  const f = (await (await llamar(env, '/flyer', null, fetcher, 'GET', `?llave=${llave}`)).json()).flyers[0];
  assert.equal(f.version, 3); assert.equal(f.versiones[2].pedido, 'La foto sin texto, para poner los datos');
  assert.equal(f.direccion.anuncio, 2); assert.equal(f.direccion.deChat, true); assert.equal(f.direccion.titular, 'Barrica *abierta*.'); assert.match(f.direccion.textos, /SÁBADOS DE ENERO/);
  assert.equal(f.maqueta.elementos.length, 3); assert.equal(f.delChat, false); assert.equal(f.trabajo, '');
  // Claude read the finished ad (version 2) and laid out over version 3
  assert.ok(vistos.find((x) => x.t === 'anuncio')); assert.equal(vistos.find((x) => x.t === 'anuncio').b.output_config.effort, 'medium');
  // and once editable, it can't be rebuilt again: the facts go in through a change
  assert.equal((await llamar(env, '/flyer/rehacer', { id }, fetcher)).status, 400);
});

test('an ad with no clean picture gets its letters edited out', async () => {
  const { d1 } = propia(), llave = await programa(d1), { vistos, fetcher, b64 } = falsos();
  const id = (await d1.prepare("INSERT INTO flyers (llave, titulo, mes, estado, direccion, maqueta, version, instancia, creado, actualizado) VALUES (?, 'Barrica', '2027-01', 'borrador', '{}', '', 1, 'flyer-x', 1, 1)").bind(llave).run()).meta.last_row_id;
  await d1.prepare('INSERT INTO flyer_imagenes (flyer_id, n, parte, pedido, prompt, datos, creado) VALUES (?, 1, 0, \'Anuncio terminado\', \'\', ?, 1)').bind(id, b64).run();
  const paso = async (n, fn) => fn();
  await trabajar({ DB: d1, ANTHROPIC_API_KEY: 'k', OPENAI_API_KEY: 'o' }, { id, tipo: 'rehacer', hoy: HOY }, { paso, fetcher, pintar: async () => ({ jpeg: `data:image/jpeg;base64,${'A'.repeat(4000)}`, cajas: {} }) });
  assert.deepEqual(vistos.filter((x) => x.api === 'openai').map((x) => x.ruta), ['edits']);
});
