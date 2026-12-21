import test from 'node:test';
import assert from 'node:assert/strict';
import { propia } from './d1.js';
import { validar, conCambios, proponer, aplicar, deshacer, estado, puedeEntrenar, FUENTE } from '../src/tito-entrenar.js';

const AHORA = Date.parse('2026-12-21T21:00:00Z'), ERIC = { email: 'cabosari@dosbuhos.com', nombre: 'Eric' }, OTRO = { email: 'diana@dosbuhos.com', nombre: 'Diana' };
const INSTR = 'Eres Tito Alba, de Bodega Dos Búhos.\nContesta breve.\nPara grupos, manda a eventos.';
const chat = (db, id, dias, problemas, o = {}) => db.prepare(`INSERT INTO conversaciones (id, canal, fuente, creada, actualizada, mensajes, transcripcion, firma, calificada, puntaje, resultado, pregunta, problemas)
  VALUES (?, 'chatbase', 'Instagram', ?, ?, 2, '[]', 'f', ?, ?, ?, ?, ?)`).run(id, AHORA - dias * 86_400_000, AHORA - dias * 86_400_000, AHORA - dias * 86_400_000, o.puntaje ?? 2, o.resultado ?? 'no_resuelta', o.pregunta ?? '¿Tienen área infantil?', JSON.stringify(problemas));

// Chatbase and Claude stand-ins: the agent's instructions and sources live here, and every call is recorded.
function falsos(propuesta) {
  const cb = { instr: INSTR, fuentes: {}, llamadas: [] };
  const fetcher = async (u, init = {}) => {
    const url = String(u), cuerpo = init.body ? JSON.parse(init.body) : null;
    if (url.startsWith('https://api.anthropic.com')) { cb.claude = cuerpo; return new Response(JSON.stringify({ content: [{ type: 'tool_use', name: 'arreglos', input: propuesta }] })); }
    cb.llamadas.push(`${init.method || 'GET'} ${url.replace('https://www.chatbase.co/api/v2/agents/ag', '')}`);
    if (url.endsWith('/agents/ag') && (init.method || 'GET') === 'GET') return new Response(JSON.stringify({ data: { id: 'ag', instructions: cb.instr } }));
    if (url.endsWith('/agents/ag') && init.method === 'PUT') { cb.instr = cuerpo.instructions; return new Response(JSON.stringify({ data: { id: 'ag' } })); }
    if (url.endsWith('/sources') && init.method === 'POST') { cb.fuentes.s1 = cuerpo; return new Response(JSON.stringify({ data: { id: 's1', status: 'untrained' } })); }
    const m = url.match(/\/sources\/(\w+)$/); if (m && init.method === 'PUT') { cb.fuentes[m[1]] = cuerpo; return new Response(JSON.stringify({ data: { id: m[1] } })); }
    return new Response('{}', { status: 404 });
  };
  return { cb, fetcher };
}
const PROP = { resumen: 'Tito no supo del área infantil y mandó grupos chicos a eventos.', cambios: [
  { donde: 'instrucciones', tipo: 'reemplazar', antes: 'Para grupos, manda a eventos.', despues: 'De 10 personas o menos, manda a reservaciones; de más de 10, a eventos.', por_que: 'Mandó a eventos a una mesa de 4.', fallas: 2 },
  { donde: 'instrucciones', tipo: 'reemplazar', antes: 'texto que no existe', despues: 'x', por_que: 'inventado', fallas: 1 },
  { donde: 'base', tipo: 'agregar', despues: 'El picnic se sirve de 12 a 5.', por_que: 'No supo el horario del picnic.', fallas: 1 }],
  preguntas: [{ pregunta: '¿Hay área infantil para niños chicos?', ejemplo: 'Sí, junto al jardín.' }] };

test('only the owners can train Tito', () => {
  assert.equal(puedeEntrenar({}, ERIC), true); assert.equal(puedeEntrenar({}, OTRO), false);
  assert.equal(puedeEntrenar({ TITO_ENTRENA: 'diana@dosbuhos.com' }, OTRO), true);
});

test('a change whose text is not in the instructions is dropped; facts and questions are kept', () => {
  const v = validar(PROP, INSTR);
  assert.deepEqual(v.cambios.map((c) => c.id), ['c1', 'c2']); assert.equal(v.descartados, 1);
  assert.equal(v.cambios[1].donde, 'base'); assert.equal(v.preguntas[0].id, 'q1');
  assert.equal(conCambios(INSTR, [v.cambios[0]]), 'Eres Tito Alba, de Bodega Dos Búhos.\nContesta breve.\nDe 10 personas o menos, manda a reservaciones; de más de 10, a eventos.');
});

test('a proposal reads only the chats since the last applied training, and others cannot ask for one', async () => {
  const { db, d1 } = propia(), env = { DB: d1, CHATBASE_API_KEY: 'k', CHATBASE_AGENT_ID: 'ag', ANTHROPIC_API_KEY: 'a' };
  chat(db, 'cb:viejo', 40, [{ tipo: 'Dato', cita: 'x', arreglo: 'y' }]);
  chat(db, 'cb:a', 3, [{ tipo: 'No supo', cita: 'No tengo esa información', arreglo: 'Decir si hay área infantil' }]);
  chat(db, 'cb:bien', 2, [], { puntaje: 5, resultado: 'resuelta' });
  const { cb, fetcher } = falsos(PROP);
  assert.match((await proponer(env, OTRO, AHORA, fetcher)).error, /Solo Eric/);
  const r = await proponer(env, ERIC, AHORA, fetcher);
  assert.equal(r.propuesta.chats, 1); assert.equal(r.propuesta.cambios.length, 2); assert.equal(r.propuesta.preguntas.length, 1);
  const pedido = cb.claude.messages[0].content;
  assert.match(pedido, /área infantil/); assert.doesNotMatch(pedido, /cb:viejo|Dato: «x»/); assert.match(pedido, /Para grupos, manda a eventos/);
  assert.deepEqual(cb.llamadas, ['GET ']);    // proposing changes nothing in Chatbase
  const e = await estado(env, ERIC, AHORA); assert.equal(e.propuesta.id, r.propuesta.id); assert.equal(e.ultima, null);
  assert.equal((await estado(env, OTRO, AHORA)).propuesta, null);
});

test('applying writes the ticked changes and the answers, then the next proposal starts after it; undo restores both', async () => {
  const { db, d1 } = propia(), env = { DB: d1, CHATBASE_API_KEY: 'k', CHATBASE_AGENT_ID: 'ag', ANTHROPIC_API_KEY: 'a' };
  chat(db, 'cb:a', 3, [{ tipo: 'No supo', cita: 'No sé', arreglo: 'Área infantil' }]);
  const { cb, fetcher } = falsos(PROP);
  const { propuesta: P } = await proponer(env, ERIC, AHORA, fetcher);
  assert.match((await aplicar(env, { id: P.id, marcados: [] }, ERIC, AHORA, fetcher)).error, /Marca al menos/);
  const r = await aplicar(env, { id: P.id, marcados: ['c1'], respuestas: { q1: 'Sí, hay un área de juegos junto al jardín.' } }, ERIC, AHORA + 1000, fetcher);
  assert.deepEqual([r.ok, r.cambios, r.datos], [true, 1, 1]);
  assert.match(cb.instr, /De 10 personas o menos/); assert.doesNotMatch(cb.instr, /Para grupos, manda a eventos/);
  assert.equal(cb.fuentes.s1.name, FUENTE); assert.match(cb.fuentes.s1.content, /Pregunta: ¿Hay área infantil[^]*Respuesta: Sí, hay un área de juegos/);
  assert.doesNotMatch(cb.fuentes.s1.content, /picnic/);      // unticked
  const e = await estado(env, ERIC, AHORA + 2000);
  assert.equal(e.ultima.hasta, AHORA); assert.equal(e.nuevos.fallas, 0); assert.equal(e.deshacer, P.id);
  assert.equal((await proponer(env, ERIC, AHORA + 3000, fetcher)).vacio, true);
  // a second training adds to the same source instead of creating another
  chat(db, 'cb:b', -0.5, [{ tipo: 'No supo', cita: 'No sé', arreglo: 'Mascotas' }]);
  const { propuesta: P2 } = await proponer(env, ERIC, AHORA + 86_400_000, fetcher);
  assert.equal(P2.cambios.length, 1);    // the group rule was already replaced, so only the picnic fact is left
  await aplicar(env, { id: P2.id, marcados: [P2.cambios[0].id] }, ERIC, AHORA + 86_400_000 + 1, fetcher);
  assert.match(cb.fuentes.s1.content, /área infantil[^]*picnic se sirve/); assert.equal(cb.llamadas.filter((x) => x === 'POST /sources').length, 1);
  assert.match((await deshacer(env, P.id, ERIC, AHORA, fetcher)).error, /último/);
  await deshacer(env, P2.id, ERIC, AHORA, fetcher);
  assert.doesNotMatch(cb.fuentes.s1.content, /picnic/); assert.match(cb.fuentes.s1.content, /área infantil/);
});

test('nothing is applied when someone edited the instructions in Chatbase after the proposal', async () => {
  const { db, d1 } = propia(), env = { DB: d1, CHATBASE_API_KEY: 'k', CHATBASE_AGENT_ID: 'ag', ANTHROPIC_API_KEY: 'a' };
  chat(db, 'cb:a', 3, [{ tipo: 'No supo', cita: 'No sé', arreglo: 'x' }]);
  const { cb, fetcher } = falsos(PROP);
  const { propuesta: P } = await proponer(env, ERIC, AHORA, fetcher);
  cb.instr += '\nNueva regla escrita a mano.';
  assert.match((await aplicar(env, { id: P.id, marcados: ['c1'] }, ERIC, AHORA, fetcher)).error, /cambiaron/);
  assert.equal(cb.llamadas.filter((x) => x.startsWith('PUT') || x.startsWith('POST')).length, 0);
});
