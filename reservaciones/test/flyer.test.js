// The flyer maker (src/flyer.js): the recipe check, the layout guard, the program facts, and the whole run with Claude
// and the image model stood in for (streamed answers like the real APIs), including the routes' permissions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { propia } from './d1.js';
import { faltaReceta, limpiarMaqueta, api, claude, trabajar, falloTrabajo, esDefinitivo, MODELO, ESFUERZO, ESFUERZO_IDEA, ESFUERZO_REVISION, IMAGEN, ideaBase } from '../src/flyer.js';
import { fichaFlyer, fechasFlyer, fechaLarga } from '../src/programas.js';
import { PROMPTS_MUESTRA } from '../src/lechuza-saber.js';

const HOY = '2026-12-19', AHORA = Date.parse('2026-12-19T22:00:00Z');
const lotes = ['enero-1', 'enero-2', 'enero-3', 'enero-4', 'enero-5'].map((l) => JSON.parse(readFileSync(new URL(`../../lechuza/lotes/${l}/prompts.json`, import.meta.url), 'utf8')));

test('Opus 5.5 does the work at high, the last check at medium (xhigh took 14 minutes); the image model is 2.6 Sunburst', () => {
  assert.equal(MODELO, 'claude-opus-5-5'); assert.equal(ESFUERZO_IDEA, 'high'); assert.equal(ESFUERZO, 'high'); assert.equal(ESFUERZO_REVISION, 'medium'); assert.equal(IMAGEN, 'gpt-image-2.6-sunburst');
});

test('the recipe check passes every prompt that made a January ad and stops a thin one', () => {
  for (const l of lotes) for (const [k, p] of Object.entries(l)) assert.deepEqual(faltaReceta(p), [], k);
  const corto = faltaReceta('Make a photograph of a glass of wine on a table.');
  assert.ok(corto.length >= 6);
  assert.ok(corto.some((x) => /escala/.test(x)) && corto.some((x) => /cm/.test(x)) && corto.some((x) => /NEVER/.test(x)));
  // an illustration needs no scale in cm, but still its zones, NEVER and CHECK
  assert.deepEqual(faltaReceta(PROMPTS_MUESTRA.mesa), []);
});

test('a layout from Claude is kept to what the app can draw', () => {
  const m = limpiarMaqueta({ subir: 999, elementos: [
    { id: 'titular', tipo: 'texto', texto: 'Doce *lugares*.', x: 84, y: 210, tam: 150, fuente: 'bodoni', color: '#141210' },
    { id: 'x', tipo: 'video', x: 1, y: 1 },
    { id: 'logo', tipo: 'logo', x: 996, y: 1300, ancho: 2000, color: 'verde' },
    { id: 'caja1', tipo: 'caja', x: 84, y: 1146, w: 912, h: 166, color: 'url(javascript:1)' },
    { id: 'mano1', tipo: 'mano', texto: 'Este año:', x: 600, y: 550, tam: 42, rot: 45 } ] });
  assert.equal(m.subir, 260);
  assert.deepEqual(m.elementos.map((e) => e.id), ['titular', 'logo', 'caja1', 'mano1']);
  assert.equal(m.elementos[1].ancho, 400); assert.equal(m.elementos[1].color, 'negro');
  assert.equal(m.elementos[2].color, '#3e3c3e');
  assert.equal(m.elementos[3].rot, 10);
});

test('a flyer knows the real weekday of every date and never offers a closed day', () => {
  assert.equal(fechaLarga('2027-01-21'), 'jueves 21 de enero de 2027');
  assert.deepEqual(fechasFlyer({ desde: '2027-01-01', hasta: '2027-01-14', dias: '1,2,4' }, HOY), ['jueves 7 de enero de 2027', 'jueves 14 de enero de 2027']);
  assert.deepEqual(fechasFlyer({ desde: '2027-01-01', fechas: JSON.stringify([{ id: 'a', fecha: '2027-01-29', mes: '2027-01', hora: '19:00', que: 'Cena' }]) }, HOY), ['viernes 29 de enero de 2027, 19:00 (Cena)']);
});

// ---- the whole run, with the APIs stood in for ----
const sse = (eventos) => new Response(new ReadableStream({ start(c) { const e = new TextEncoder(); for (const x of eventos) c.enqueue(e.encode(`event: ${x.type}\ndata: ${JSON.stringify(x)}\n\n`)); c.close(); } }), { headers: { 'content-type': 'text/event-stream' } });
const herramienta = (nombre, input) => { const j = JSON.stringify(input), mitad = Math.floor(j.length / 2);
  return sse([{ type: 'message_start', message: {} }, { type: 'content_block_start', index: 0, content_block: { type: 'thinking' } }, { type: 'content_block_delta', index: 0, delta: { type: 'thinking_delta', thinking: '…' } },
    { type: 'content_block_start', index: 1, content_block: { type: 'tool_use', name: nombre, id: 't1', input: {} } },
    { type: 'content_block_delta', index: 1, delta: { type: 'input_json_delta', partial_json: j.slice(0, mitad) } }, { type: 'content_block_delta', index: 1, delta: { type: 'input_json_delta', partial_json: j.slice(mitad) } },
    { type: 'message_delta', delta: { stop_reason: 'tool_use' } }, { type: 'message_stop' }]); };
const DIR = { notas: 'Un plano a lápiz de la cava.', idea: 'Doce sillas y una mancha de vino.', truco: 'Lámina', voz: 'editorial', foto: '', titular: 'Doce *lugares*.', subtitulo: 'Una comida larga en la cava.',
  datos: ['JUEVES 21 DE ENERO · 14:00 A 17:00'], precio: '$3,200', precio_nota: 'POR PERSONA · 12 LUGARES', alcohol: true, prompt: PROMPTS_MUESTRA.mesa };
const MAQ = { subir: 120, elementos: [{ id: 'titular', nombre: 'Titular', tipo: 'texto', texto: 'Doce *lugares*.', x: 84, y: 200, tam: 150, fuente: 'bodoni', color: '#141210' },
  { id: 'cierre', nombre: 'Cierre', tipo: 'texto', texto: 'DOSBUHOS.COM · WHATSAPP 415 124 7583 · @VINEDODOSBUHOS · EVITE EL EXCESO', x: 98, y: 1296, tam: 13, fuente: 'archivo-datos', espaciado: 0.14, mayusculas: true }, { id: 'logo', tipo: 'logo', x: 996, y: 1300, ancho: 110 }] };

function falsos() {
  const vistos = [], b64 = Buffer.from('jpeg falso '.repeat(300)).toString('base64');
  const fetcher = async (url, init = {}) => {
    const u = String(url);
    if (u.startsWith('https://api.anthropic.com/')) {
      const b = JSON.parse(init.body), t = b.tools[0].name; vistos.push({ api: 'claude', t, b });
      if (t === 'direccion') return herramienta('direccion', vistos.filter((x) => x.t === 'direccion').length === 1 ? { ...DIR, prompt: 'Make a photograph of a cellar.' } : DIR);
      if (t === 'maqueta') return herramienta('maqueta', { revision: { ok: false, problemas: ['La mancha tapa una silla.'], arreglo: 'Edit the last image. Change only the stain.' }, ...MAQ });
      if (t === 'revision') return herramienta('revision', vistos.filter((x) => x.t === 'revision').length === 1 ? { ok: false, problemas: ['Subí el titular 10 px.'], subir: 120, elementos: MAQ.elementos.map((e) => (e.id === 'titular' ? { ...e, y: 190 } : e)) } : { ok: true, problemas: [], subir: 120, elementos: MAQ.elementos });
      if (t === 'cambio') return herramienta('cambio', { que: 'imagen', explicacion: 'Muevo la copa.', arreglo: 'Edit the last image. Change only the glass.' });
    }
    if (u.startsWith('https://api.openai.com/v1/images/')) { vistos.push({ api: 'openai', ruta: u.split('/').pop(), init }); return new Response(JSON.stringify({ data: [{ b64_json: b64 }] }), { headers: { 'content-type': 'application/json' } }); }
    throw new Error(`fetch inesperado: ${u}`);
  };
  return { vistos, fetcher, b64 };
}
async function lineas(res) { const t = await res.text(); return t.trim().split('\n').map((l) => JSON.parse(l)); }
const pedir = (ruta, cuerpo, metodo = 'POST') => new Request(`https://pulso.local/api${ruta}`, { method: metodo, headers: { 'content-type': 'application/json' }, ...(metodo === 'POST' ? { body: JSON.stringify(cuerpo) } : {}) });

test('a flyer runs end to end: idea (a thin prompt goes back once), picture, layout with one fix, the check, a change, approval', async () => {
  const { d1 } = propia(), { vistos, fetcher, b64 } = falsos();
  const pid = (await d1.prepare("INSERT INTO programas (titulo, tipo, estado, desde, hasta, dias, precio, idea, creada, actualizada) VALUES ('La mesa de la enóloga', 'promocion', 'activo', '2027-01-01', '2027-01-31', '4', 3200, 'Comida de cinco tiempos en la cava', 1, 1)").run()).meta.last_row_id, llave = `p:${pid}`;
  const env = { DB: d1, ANTHROPIC_API_KEY: 'k', OPENAI_API_KEY: 'o' }, yo = { email: 'cabosari@dosbuhos.com', nombre: 'Eric', rol: 'Administración', admin: true };
  const o = { yo, hoy: HOY, ahora: AHORA, fetcher }, llamar = (ruta, cuerpo, metodo) => api(pedir(ruta, cuerpo, metodo), env, { ...o, ruta, url: new URL(`https://pulso.local/api${ruta}`) });

  const n = await lineas(await llamar('/flyer/nuevo', { llave, pedido: 'algo con la cava' }));
  const fin = n.at(-1); assert.ok(fin.fin && !fin.error, fin.error);
  assert.ok(n.some((x) => x.a === 'reescribiendo'), 'the thin prompt went back');
  const dirs = vistos.filter((x) => x.t === 'direccion');
  assert.equal(dirs.length, 2);
  assert.equal(dirs[0].b.model, 'claude-opus-5-5'); assert.equal(dirs[0].b.output_config.effort, 'high'); assert.ok(dirs[0].b.stream);
  assert.equal(dirs[0].b.max_tokens, 128000); assert.deepEqual(dirs[0].b.thinking, { type: 'adaptive', display: 'summarized' });
  const texto = dirs[0].b.messages[0].content.map((c) => c.text || '').join('');
  assert.ok(texto.includes('jueves 7 de enero de 2027') && texto.includes('algo con la cava') && texto.includes('3200'));
  assert.ok(dirs[0].b.system[0].text.includes('## 3. The image prompt recipe') && dirs[0].b.system[0].text.includes('Change only the glass wine thief'));
  const id = fin.flyer.id; assert.equal(fin.flyer.direccion.titular, 'Doce *lugares*.');

  const im = (await lineas(await llamar('/flyer/imagen', { id }))).at(-1); assert.ok(!im.error, im.error);
  assert.equal(im.flyer.version, 1);
  const gen = vistos.find((x) => x.api === 'openai'); const gb = JSON.parse(gen.init.body);
  assert.equal(gb.model, 'gpt-image-2.6-sunburst'); assert.equal(gb.size, '1088x1360'); assert.equal(gb.quality, 'high'); assert.equal(gb.prompt, PROMPTS_MUESTRA.mesa);

  const mq = (await lineas(await llamar('/flyer/maquetar', { id }))).at(-1); assert.ok(!mq.error, mq.error);
  assert.equal(mq.revision.arreglo, 'Edit the last image. Change only the stain.'); assert.equal(mq.flyer.maqueta.subir, 120);
  assert.equal(vistos.filter((x) => x.t === 'maqueta')[0].b.output_config.effort, 'high');
  const ed = (await lineas(await llamar('/flyer/editar', { id, arreglo: mq.revision.arreglo }))).at(-1); assert.equal(ed.flyer.version, 2);
  const edicion = vistos.filter((x) => x.api === 'openai')[1]; assert.equal(edicion.ruta, 'edits'); assert.ok(edicion.init.body instanceof FormData);
  assert.equal(edicion.init.body.get('prompt'), 'Edit the last image. Change only the stain.');

  const rv = (await lineas(await llamar('/flyer/revisar', { id, render: `data:image/jpeg;base64,${b64}`, cajas: { titular: [84, 90, 700, 230] } }))).at(-1);
  assert.equal(rv.revision.ok, false); assert.equal(rv.flyer.maqueta.elementos[0].y, 190);
  assert.ok(vistos.filter((x) => x.t === 'revision')[0].b.messages[0].content.some((c) => c.type === 'text' && c.text.includes('"titular":[84,90,700,230]')));

  const cb = (await lineas(await llamar('/flyer/cambiar', { id, pedido: 'la copa más a la izquierda' }))).at(-1);
  assert.equal(cb.que, 'imagen'); assert.equal(cb.flyer.version, 3); assert.equal(cb.flyer.versiones.at(-1).pedido, 'la copa más a la izquierda');

  const img = await llamar('/flyer/img', null, 'GET').catch(() => null); void img;
  const g = await api(new Request(`https://pulso.local/api/flyer/img?id=${id}&n=3`), env, { ...o, ruta: '/flyer/img', url: new URL(`https://pulso.local/api/flyer/img?id=${id}&n=3`) });
  assert.equal(g.headers.get('content-type'), 'image/jpeg'); assert.equal(Buffer.from(await g.arrayBuffer()).toString('base64'), b64);

  // the team's words are saved; only Eric or Diana approve
  const m2 = { ...cb.flyer.maqueta, elementos: cb.flyer.maqueta.elementos.map((e) => (e.id === 'titular' ? { ...e, texto: 'Doce *sillas*.' } : e)) };
  assert.equal((await (await llamar('/flyer/guardar', { id, maqueta: m2 })).json()).ok, true);
  const host = await api(pedir('/flyer/aprobar', { id, calificacion: 'A' }), env, { ...o, yo: { email: 'luis@dosbuhos.com', rol: 'Gerencia' }, ruta: '/flyer/aprobar', url: new URL('https://pulso.local/api/flyer/aprobar') });
  assert.equal(host.status, 403);
  const diana = await api(pedir('/flyer/aprobar', { id, calificacion: 'A-', nota: 'Muy bien la mancha', render: `data:image/jpeg;base64,${b64}` }), env, { ...o, yo: { email: 'marketing@dosbuhos.com', nombre: 'Diana', rol: 'Gerencia' }, ruta: '/flyer/aprobar', url: new URL('https://pulso.local/api/flyer/aprobar') });
  const a = await diana.json(); assert.equal(a.flyer.estado, 'aprobado'); assert.equal(a.flyer.calificacion, 'A-'); assert.ok(a.flyer.final);
  assert.equal(a.flyer.maqueta.elementos[0].texto, 'Doce *sillas*.');

  // the next flyer reads the grade
  vistos.length = 0;
  await lineas(await llamar('/flyer/nuevo', { llave }));
  const t2 = vistos.find((x) => x.t === 'direccion').b.messages[0].content.map((c) => c.text || '').join('');
  assert.ok(t2.includes('A-') && t2.includes('Muy bien la mancha') && t2.includes('Trucos ya usados en otros flyers de este mes: Lámina'));
  assert.ok(t2.includes('no las repitas'));

  const lista = await (await api(new Request(`https://pulso.local/api/flyer?llave=${llave}`), env, { ...o, ruta: '/flyer', url: new URL(`https://pulso.local/api/flyer?llave=${llave}`) })).json();
  assert.equal(lista.flyers.length, 2); assert.equal(lista.aprueba, true);
});

test('hosts cannot make flyers; a program that is gone says so; a missing OpenAI key is named', async () => {
  const { d1 } = propia(), { fetcher } = falsos(), env = { DB: d1, ANTHROPIC_API_KEY: 'k' };
  const r = await api(pedir('/flyer/nuevo', { llave: 'p:1' }), env, { yo: { rol: 'Anfitrión' }, hoy: HOY, ahora: AHORA, fetcher, ruta: '/flyer/nuevo', url: new URL('https://pulso.local/api/flyer/nuevo') });
  assert.equal(r.status, 403);
  const yo = { rol: 'Administración', admin: true, email: 'cabosari@dosbuhos.com' };
  const no = (await lineas(await api(pedir('/flyer/nuevo', { llave: 'p:99' }), env, { yo, hoy: HOY, ahora: AHORA, fetcher, ruta: '/flyer/nuevo', url: new URL('https://pulso.local/api/flyer/nuevo') }))).at(-1);
  assert.match(no.error, /ya no existe/);
  const ok = (await lineas(await api(pedir('/flyer/nuevo', { llave: 'p:1' }), env, { yo, hoy: HOY, ahora: AHORA, fetcher, ruta: '/flyer/nuevo', url: new URL('https://pulso.local/api/flyer/nuevo') }))).at(-1);
  const sinClave = (await lineas(await api(pedir('/flyer/imagen', { id: ok.flyer.id }), env, { yo, hoy: HOY, ahora: AHORA, fetcher, ruta: '/flyer/imagen', url: new URL('https://pulso.local/api/flyer/imagen') }))).at(-1);
  assert.match(sinClave.error, /OPENAI_API_KEY/);
});

test('a suggested experience of the month can have its flyer before it is programmed', async () => {
  const { d1 } = propia(), { delMes } = await import('../src/catalogo.js');
  const x = delMes('2027-01', HOY).find((e) => e.c === 'mesa-enologa');
  const f = await fichaFlyer({ DB: d1 }, `s:${x.clave}:2027-01`, HOY);
  assert.ok(f && f.titulo && f.datos.includes('Fechas que vienen'));
  assert.equal(await fichaFlyer({ DB: d1 }, 's:nada:2027-01', HOY), null);
});

test('out of tokens: one request, a plain message, no paid retries', async () => {
  let llamadas = 0;
  const fetcher = async () => { llamadas++; return sse([{ type: 'message_start', message: {} }, { type: 'content_block_start', index: 0, content_block: { type: 'thinking' } },
    { type: 'content_block_delta', index: 0, delta: { type: 'thinking_delta', thinking: 'mucho' } }, { type: 'message_delta', delta: { stop_reason: 'max_tokens' } }, { type: 'message_stop' }]); };
  const avisos = [];
  await assert.rejects(claude({ ANTHROPIC_API_KEY: 'k' }, { herramienta: { name: 'direccion' }, contenido: 'x', aviso: (a) => avisos.push(a), fetcher }), /se acabó el espacio/);
  assert.equal(llamadas, 1); assert.deepEqual(avisos, ['pensando']);
});

test('"Seguir" on a draft cut off before its idea fills that same draft instead of opening another', async () => {
  const { d1 } = propia(), { fetcher } = falsos(), env = { DB: d1, ANTHROPIC_API_KEY: 'k', OPENAI_API_KEY: 'o' };
  const yo = { rol: 'Administración', admin: true, email: 'cabosari@dosbuhos.com' }, o = { yo, hoy: HOY, ahora: AHORA, fetcher };
  const id = (await d1.prepare("INSERT INTO flyers (llave, titulo, mes, pedido, por, creado, actualizado) VALUES ('p:1', 'Catas', '2027-01', 'la capilla', 'x', 1, 1)").run()).meta.last_row_id;
  const fin = (await lineas(await api(pedir('/flyer/nuevo', { llave: 'p:1', id }), env, { ...o, ruta: '/flyer/nuevo', url: new URL('https://pulso.local/api/flyer/nuevo') }))).at(-1);
  assert.ok(fin.fin && !fin.error, fin.error); assert.equal(fin.flyer.id, id); assert.equal(fin.flyer.pedido, 'la capilla'); assert.ok(fin.flyer.direccion);
  assert.equal((await d1.prepare('SELECT COUNT(*) AS n FROM flyers').first()).n, 1);
  // a draft of another program, or one that already has its idea, is never reused
  const otro = (await lineas(await api(pedir('/flyer/nuevo', { llave: 'p:1', id }), env, { ...o, ruta: '/flyer/nuevo', url: new URL('https://pulso.local/api/flyer/nuevo') }))).at(-1);
  assert.notEqual(otro.flyer.id, id);
});

test('a flyer never lists the days the winery closes whatever the weekday (1 January, 25 December)', () => {
  const v = fechasFlyer({ dias: '5', desde: '2026-12-20', hasta: '2027-01-16' }, '2026-12-20');
  assert.ok(!v.some((x) => /25 de diciembre|1 de enero/.test(x)), v.join(' | '));
  assert.ok(v.some((x) => /8 de enero/.test(x)));
});

test('no credit at OpenAI says so in plain words; a flyer that still says [DEFINIR] cannot be approved', async () => {
  const { d1 } = propia(), env = { DB: d1, ANTHROPIC_API_KEY: 'k', OPENAI_API_KEY: 'o' }, yo = { rol: 'Administración', admin: true, email: 'cabosari@dosbuhos.com' };
  const base = falsos();
  const fetcher = async (url, init) => String(url).startsWith('https://api.openai.com/') ? new Response(JSON.stringify({ error: { message: 'You have no credits remaining. Add credits to continue using the API.' } }), { status: 429 }) : base.fetcher(url, init);
  const o = { yo, hoy: HOY, ahora: AHORA, fetcher }, llamar = (ruta, cuerpo) => api(pedir(ruta, cuerpo), env, { ...o, ruta, url: new URL(`https://pulso.local/api${ruta}`) });
  const n = (await lineas(await llamar('/flyer/nuevo', { llave: 'p:1' }))).at(-1);
  const im = (await lineas(await llamar('/flyer/imagen', { id: n.flyer.id }))).at(-1);
  assert.match(im.error, /sin saldo/); assert.match(im.error, /Billing/);
  await d1.prepare("UPDATE flyers SET maqueta=?, version=1 WHERE id=?").bind(JSON.stringify({ subir: 0, elementos: [{ id: 'datos', tipo: 'texto', texto: 'VIERNES · HORA [DEFINIR]' }] }), n.flyer.id).run();
  const r = await llamar('/flyer/aprobar', { id: n.flyer.id, calificacion: 'A' });
  assert.equal(r.status, 400); assert.match((await r.json()).error, /DEFINIR/);
});

// ---- the background job (src/flyer-flujo.js runs trabajar() as a Cloudflare Workflow) ----
function fondo(d1, fetcher) {
  const creados = [], estados = new Map();
  const FLYER_FLUJO = { create: async (o) => { creados.push(o); return { id: o.id }; }, get: async (id) => ({ status: async () => ({ status: estados.get(id) || 'running' }) }) };
  const pasos = [], paso = async (n, fn) => { pasos.push(n); return fn(); };
  const pintados = [], pintar = async (x) => { pintados.push(x); return { jpeg: `data:image/jpeg;base64,${'A'.repeat(4000)}`, cajas: { titular: [84, 84, 900, 230] } }; };
  return { env: { DB: d1, ANTHROPIC_API_KEY: 'k', OPENAI_API_KEY: 'o', FLYER_FLUJO }, creados, estados, pasos, paso, pintados, pintar, fetcher };
}
const YO = { rol: 'Administración', admin: true, email: 'Cabosari@dosbuhos.com', nombre: 'Eric Maycotte' };
const llamar = (env, ruta, cuerpo, fetcher, metodo = 'POST', q = '') => api(pedir(ruta + q, cuerpo, metodo), env, { yo: YO, hoy: HOY, ahora: AHORA, fetcher, ruta, url: new URL(`https://pulso.local/api${ruta}${q}`) });

test('background: "Hacer el flyer" answers at once, the job runs every step with the window closed, and the flyer reads as ready', async () => {
  const { d1 } = propia(), { vistos, fetcher } = falsos(), F = fondo(d1, fetcher);
  const r = await llamar(F.env, '/flyer/hacer', { llave: 'p:1', pedido: 'que se vea la capilla' }, fetcher);
  const { flyer } = await r.json();
  assert.equal(flyer.trabajo, 'idea'); assert.equal(flyer.trabajoDesde, AHORA); assert.equal(flyer.pedido, 'que se vea la capilla');
  assert.equal(F.creados.length, 1); assert.deepEqual(Object.keys(F.creados[0].params).sort(), ['hoy', 'id', 'pedido', 'quien', 'tipo']);
  assert.equal(vistos.length, 0, 'nothing is made while the request is open');
  // a second tap while it runs starts nothing new
  await llamar(F.env, '/flyer/hacer', { llave: 'p:1', id: flyer.id }, fetcher); assert.equal(F.creados.length, 1);
  // the Workflow runs it
  await trabajar(F.env, F.creados[0].params, F);
  assert.deepEqual(F.pasos, ['idea', 'imagen', 'maqueta', 'maqueta-arreglo', 'maqueta-2', 'revision-1', 'revision-2', 'listo']);
  assert.equal(F.pintados.length, 2); assert.ok(F.pintados[0].imagen64.length > 100); assert.ok(F.pintados[0].maqueta.elementos.length);
  const g = await (await llamar(F.env, '/flyer', null, fetcher, 'GET', '?llave=p:1')).json(), f = g.flyers[0];
  assert.equal(f.trabajo, ''); assert.equal(f.trabajoError, ''); assert.equal(f.listo > 0, true); assert.equal(f.version, 2);
  assert.ok(f.revision.problemas.includes('La mancha tapa una silla.')); assert.ok(f.revision.problemas.includes('Subí el titular 10 px.'));
  assert.equal((await d1.prepare('SELECT por_email FROM flyers WHERE id=?').bind(f.id).first()).por_email, 'cabosari@dosbuhos.com');
  // the pedido reached Claude
  assert.ok(JSON.stringify(vistos.find((x) => x.t === 'direccion').b.messages).includes('que se vea la capilla'));
  // a change runs in the background too, and a picture change is checked once more
  const c = await (await llamar(F.env, '/flyer/cambiar', { id: f.id, pedido: 'la copa más a la izquierda' }, fetcher)).json();
  assert.equal(c.flyer.trabajo, 'cambio'); assert.equal(F.creados.at(-1).params.tipo, 'cambio');
  F.pasos.length = 0; await trabajar(F.env, F.creados.at(-1).params, F);
  assert.deepEqual(F.pasos, ['cambio', 'revision-cambio-1', 'listo']);
  const f2 = (await (await llamar(F.env, '/flyer', null, fetcher, 'GET', '?llave=p:1')).json()).flyers[0];
  assert.equal(f2.version, 3); assert.equal(f2.revision.explicacion, 'Muevo la copa.');
});

test('background: a job that stops keeps the flyer with the reason and "Seguir" skips the steps already done', async () => {
  const { d1 } = propia(), base = falsos(); let sinSaldo = true;
  const fetcher = async (u, i) => (String(u).startsWith('https://api.openai.com/') && sinSaldo ? new Response(JSON.stringify({ error: { message: 'You have no credits remaining.' } }), { status: 429 }) : base.fetcher(u, i));
  const F = fondo(d1, fetcher), { flyer } = await (await llamar(F.env, '/flyer/hacer', { llave: 'p:1' }, fetcher)).json();
  let error = null; try { await trabajar(F.env, F.creados[0].params, F); } catch (e) { error = e; }
  assert.ok(error && esDefinitivo(error), 'no credit is not retried'); await falloTrabajo(F.env, flyer.id, error);
  let f = (await (await llamar(F.env, '/flyer', null, fetcher, 'GET', '?llave=p:1')).json()).flyers[0];
  assert.equal(f.trabajo, ''); assert.match(f.trabajoError, /sin saldo/); assert.ok(f.direccion, 'the idea is kept'); assert.equal(f.version, 0);
  sinSaldo = false;
  await llamar(F.env, '/flyer/hacer', { llave: 'p:1', id: flyer.id }, fetcher); assert.equal(F.creados.length, 2); assert.equal(F.creados[1].params.id, flyer.id);
  F.pasos.length = 0; await trabajar(F.env, F.creados[1].params, F);
  assert.equal(base.vistos.filter((x) => x.t === 'direccion').length, 2, 'the idea was not paid for again (2 = the first try and its one rewrite)');
  f = (await (await llamar(F.env, '/flyer', null, fetcher, 'GET', '?llave=p:1')).json()).flyers[0];
  assert.equal(f.trabajo, ''); assert.equal(f.trabajoError, ''); assert.ok(f.maqueta);
  // a Workflow that died without saying so is put right when the flyer is read
  const { flyer: otro } = await (await llamar(F.env, '/flyer/hacer', { llave: 'p:1' }, fetcher)).json();
  F.estados.set(F.creados.at(-1).id, 'errored');
  const leido = (await (await llamar(F.env, '/flyer', null, fetcher, 'GET', '?llave=p:1')).json()).flyers.find((x) => x.id === otro.id);
  assert.equal(leido.trabajo, ''); assert.ok(leido.trabajoError);
});

test('a program holds at most 5 flyers: the sixth asks to remove one first', async () => {
  const { d1 } = propia(), { fetcher } = falsos(), F = fondo(d1, fetcher);
  for (let i = 0; i < 5; i++) assert.equal((await llamar(F.env, '/flyer/hacer', { llave: 'p:1' }, fetcher)).status, 200);
  const r = await llamar(F.env, '/flyer/hacer', { llave: 'p:1' }, fetcher);
  assert.equal(r.status, 409); assert.match((await r.json()).error, /Quita uno/);
  const uno = (await d1.prepare('SELECT id FROM flyers LIMIT 1').first()).id;
  await llamar(F.env, '/flyer/descartar', { id: uno }, fetcher);
  assert.equal((await llamar(F.env, '/flyer/hacer', { llave: 'p:1' }, fetcher)).status, 200);
  // "Seguir" on one of the five is not a new one
  const otro = (await d1.prepare("SELECT id FROM flyers WHERE estado != 'descartado' LIMIT 1").first()).id;
  await d1.prepare("UPDATE flyers SET trabajo='' WHERE id=?").bind(otro).run();
  assert.equal((await llamar(F.env, '/flyer/hacer', { llave: 'p:1', id: otro }, fetcher)).status, 200);
});

test('the chat ads go into the app under their programs, once, with every picture as a version (admins only)', async () => {
  const { d1 } = propia(), { fetcher } = falsos();
  const man = [{ clave: 'a', llave: 'p:1', titulo: 'Catas', titular: 'Sin *etiqueta*.', truco: 'Bodegón', voz: 'Editorial', notas: 'La idea. Eric: «Super good».', idea: 'La idea.', prompt: 'Make a photograph.',
    versiones: [{ archivo: 'a/1.jpg', pedido: 'Imagen de ChatGPT' }, { archivo: 'a/2.jpg', pedido: 'Anuncio terminado' }] }];
  const ASSETS = { fetch: async (rq) => { const p = new URL(rq.url).pathname.replace('/flyer-archivo/', ''); return p === 'manifest.json' ? new Response(JSON.stringify(man)) : /^a\/\d\.jpg$/.test(p) ? new Response(new Uint8Array(3000).fill(7)) : new Response('', { status: 404 }); } };
  const env = { DB: d1, ASSETS }, ir = (yo, cuerpo) => api(pedir('/flyer/archivo', cuerpo), env, { yo, hoy: HOY, ahora: AHORA, fetcher, ruta: '/flyer/archivo', url: new URL('https://pulso.local/api/flyer/archivo') });
  assert.equal((await ir({ rol: 'Ventas', email: 'x@dosbuhos.com' }, {})).status, 403);
  assert.deepEqual((await (await ir(YO, {})).json()).lista, [{ clave: 'a', titulo: 'Catas', hecho: false }]);
  const r = await (await ir(YO, { clave: 'a' })).json(); assert.equal(r.versiones, 2);
  assert.deepEqual(await (await ir(YO, { clave: 'a' })).json(), { ya: true });
  // redone with newer pictures while untouched; refused once someone graded it
  const otra = await (await ir(YO, { clave: 'a', reemplazar: true })).json(); assert.equal(otra.versiones, 2); assert.notEqual(otra.id, r.id);
  assert.equal(((await d1.prepare('SELECT COUNT(*) AS n FROM flyer_imagenes WHERE flyer_id=?').bind(r.id).first()) || {}).n, 0);
  await d1.prepare("UPDATE flyers SET calificacion='A' WHERE id=?").bind(otra.id).run();
  assert.equal((await ir(YO, { clave: 'a', reemplazar: true })).status, 409);
  await d1.prepare("UPDATE flyers SET calificacion='' WHERE id=?").bind(otra.id).run();
  const f = (await (await api(pedir('/flyer?llave=p:1', null, 'GET'), env, { yo: YO, hoy: HOY, ahora: AHORA, fetcher, ruta: '/flyer', url: new URL('https://pulso.local/api/flyer?llave=p:1') })).json()).flyers[0];
  assert.equal(f.version, 2); assert.equal(f.versiones.length, 2); assert.equal(f.versiones[1].pedido, 'Anuncio terminado'); assert.equal(f.direccion.titular, 'Sin *etiqueta*.');
  assert.deepEqual(f.maqueta.elementos, []); assert.equal(f.estado, 'borrador'); assert.equal(f.trabajo, '');
  assert.equal(f.delChat, true);
  // its type is in the picture, so a change or a "Seguir" is refused instead of stacking text on it
  for (const ruta of ['/flyer/cambiar', '/flyer/hacer']) {
    const x = await api(pedir(ruta, { id: f.id, llave: 'p:1', pedido: 'el precio más grande' }), { ...env, FLYER_FLUJO: { create: async () => { throw new Error('no debe empezar'); } } }, { yo: YO, hoy: HOY, ahora: AHORA, fetcher, ruta, url: new URL('https://pulso.local/api' + ruta) });
    assert.equal(x.status, 400); assert.match((await x.json()).error, /chat con Eric/);
  }
});

test("an idea's card also gets the flyers made for the same idea in other months, and no other idea's", async () => {
  const { d1 } = propia(), { fetcher } = falsos(), env = { DB: d1 };
  for (const [llave, mes] of [['s:exp:tarde-vermut:2027-01:2027-01', '2027-01'], ['s:exp:tarde-vermut-x:2027-01:2027-01', '2027-01'], ['s:exp:reyes:2027-01-06:2027-01', '2027-01'], ['p:1', '2026-12']])
    await d1.prepare("INSERT INTO flyers (llave, titulo, mes, pedido, por, creado, actualizado) VALUES (?, 'T', ?, '', 'Eric', ?, ?)").bind(llave, mes, AHORA, AHORA).run();
  const leer = async (llave) => (await api(pedir('/flyer?llave=' + encodeURIComponent(llave), null, 'GET'), env, { yo: YO, hoy: HOY, ahora: AHORA, fetcher, ruta: '/flyer', url: new URL('https://pulso.local/api/flyer?llave=' + encodeURIComponent(llave)) })).json();
  const dic = await leer('s:exp:tarde-vermut:2026-12:2026-12');
  assert.equal(dic.flyers.length, 0); assert.deepEqual(dic.otros.map((x) => [x.llave, x.mes]), [['s:exp:tarde-vermut:2027-01:2027-01', '2027-01']]);
  assert.deepEqual((await leer('s:exp:tarde-vermut:2027-01:2027-01')).otros, []);
  assert.deepEqual((await leer('p:1')).otros, []);
  assert.equal(ideaBase('s:exp:reyes:2027-01-06:2027-01'), 'exp:reyes'); assert.equal(ideaBase('p:4'), '');
});
