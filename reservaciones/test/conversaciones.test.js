import test from 'node:test';
import assert from 'node:assert/strict';
import { propia } from './d1.js';
import { normalizar, leerChats } from '../src/chatbase.js';
import { leerCalificaciones } from '../src/calificar.js';
import { guardar, calificarPendientes, sincronizarConversaciones, reporte, detalle, marcarAtendida, QUIETA_MS, borradorConversacion, guardarBorrador, temporada } from '../src/conversaciones.js';

const AHORA = Date.parse('2026-12-05T22:00:00Z');
const seg = (ms) => Math.floor(ms / 1000);
const exportada = (id, o = {}) => ({ id, source: 'Instagram', country: 'MX', createdAt: seg(AHORA - 3 * 3600_000), updatedAt: seg(AHORA - 2 * 3600_000), status: 'ended',
  messages: [
    { id: 'a', role: 'user', parts: [{ type: 'text', text: '¿Cuánto cuesta el tour? Soy ana@example.com' }], createdAt: 1 },
    { id: 'b', role: 'assistant', parts: [{ type: 'text', text: 'El tour cuesta $700.' }], metadata: { score: 0.42 }, createdAt: 2 },
  ], ...o });

test('a chat becomes a stored conversation with who spoke, the contact and a signature', () => {
  const c = normalizar(exportada('x1'));
  assert.equal(c.id, 'cb:x1'); assert.equal(c.fuente, 'Instagram'); assert.equal(c.mensajes, 1); assert.equal(c.contacto, 'ana@example.com');
  assert.deepEqual(JSON.parse(c.transcripcion), [{ r: 'u', t: '¿Cuánto cuesta el tour? Soy ana@example.com' }, { r: 'b', t: 'El tour cuesta $700.', s: 0.42 }]);
});

test('dashboard tests and chats where the guest never wrote are skipped', () => {
  assert.equal(normalizar(exportada('p', { source: 'Playground' })), null);
  assert.equal(normalizar(exportada('e', { messages: [{ role: 'assistant', parts: [{ type: 'text', text: 'Hola' }] }] })), null);
});

test('reading follows every page and says plainly when the key is refused', async () => {
  const env = { CHATBASE_API_KEY: 'k', CHATBASE_AGENT_ID: 'ag' }, urls = [];
  const paginas = [{ data: [exportada('a')], pagination: { hasMore: true, cursor: 'c2' } }, { data: [exportada('b')], pagination: { hasMore: false, cursor: null } }];
  const r = await leerChats(env, '2026-12-01', { fetcher: async (u) => { urls.push(u); return new Response(JSON.stringify(paginas[urls.length - 1])); } });
  assert.equal(r.ok, true); assert.equal(r.conversaciones.length, 2); assert.match(urls[0], /conversations\/export\?.*startDate=2026-12-01/); assert.match(urls[1], /cursor=c2/);
  const no = await leerChats(env, '2026-12-01', { fetcher: async () => new Response('nope', { status: 401 }) });
  assert.equal(no.ok, false); assert.match(no.error, /rechazó la clave/);
  assert.match((await leerChats({}, '2026-12-01')).error, /CHATBASE_API_KEY/);
});

test("Claude's grades are read from the tool or from JSON, and junk is dropped", () => {
  const herramienta = { content: [{ type: 'tool_use', input: { calificaciones: [{ i: 0, puntaje: 9, resuelta: true, resultado: 'raro', tema: 'precios', pregunta: 'precio', resumen: 'ok', problemas: [{ tipo: 'largo', cita: 'x', arreglo: 'y' }, { tipo: 'inventado' }], seguimiento: false, motivo: 'z' }, { i: 'no' }] } }] };
  const [n] = leerCalificaciones(herramienta);
  assert.equal(n.puntaje, 5); assert.equal(n.resultado, 'informado'); assert.equal(n.problemas.length, 1); assert.equal(n.motivo, '');
  assert.equal(leerCalificaciones({ content: [{ type: 'text', text: 'Aquí: [{"i":0,"puntaje":2,"resuelta":false,"resultado":"abandono","tema":"otro","pregunta":"p","resumen":"r","problemas":[],"seguimiento":true,"motivo":"llamarle"}]' }] })[0].motivo, 'llamarle');
});

function claude(notas) {
  const llamadas = [];
  const fetcher = async (u, o) => { llamadas.push(JSON.parse(o.body)); return new Response(JSON.stringify({ content: [{ type: 'tool_use', input: { calificaciones: notas(llamadas.length) } }], stop_reason: 'tool_use' })); };
  return { llamadas, fetcher };
}

test('only quiet conversations are graded, and new activity sends one back to be graded again', async () => {
  const { d1 } = propia(), env = { DB: d1, ANTHROPIC_API_KEY: 'k' };
  const vieja = normalizar(exportada('v')), viva = { ...normalizar(exportada('w')), actualizada: AHORA - QUIETA_MS / 2 };
  await guardar(d1, [vieja, viva]);
  const { llamadas, fetcher } = claude(() => [{ i: 0, puntaje: 4, resuelta: true, resultado: 'informado', tema: 'precios', pregunta: 'Precio del tour', resumen: 'Bien', problemas: [], seguimiento: false }]);
  assert.deepEqual(await calificarPendientes(env, AHORA, { datos: 'Tour $700', fetcher }), { calificadas: 1 });
  assert.match(llamadas[0].system, /Tour \$700/);
  assert.match(llamadas[0].messages[0].content, /HUÉSPED: ¿Cuánto cuesta/);
  assert.equal((await detalle(env, 'cb:v')).puntaje, 4);
  // Same chat read again unchanged keeps its grade; with a new message it goes back in line.
  await guardar(d1, [vieja]); assert.equal((await detalle(env, 'cb:v')).calificada, true);
  await guardar(d1, [{ ...vieja, firma: 'otra' }]); assert.equal((await detalle(env, 'cb:v')).calificada, false);
});

test('a failing grade is retried at most three times', async () => {
  const { d1 } = propia(), env = { DB: d1, ANTHROPIC_API_KEY: 'k' };
  await guardar(d1, [normalizar(exportada('f'))]);
  const roto = async () => new Response('boom', { status: 500 });
  for (let i = 0; i < 4; i++) await calificarPendientes(env, AHORA, { datos: '', fetcher: roto });
  assert.equal((await d1.prepare('SELECT intentos FROM conversaciones').first()).intentos, 3);
});

test('the report adds up scores, fixes and follow-ups; marking one done takes it off the list', async () => {
  const { d1 } = propia(), env = { DB: d1, ANTHROPIC_API_KEY: 'k' };
  await guardar(d1, ['a', 'b', 'c'].map((id) => normalizar(exportada(id))));
  const { fetcher } = claude(() => [
    { i: 0, puntaje: 5, resuelta: true, resultado: 'reservo_liga', tema: 'reservas', pregunta: 'Reservar tour', resumen: 'Bien', problemas: [], seguimiento: false },
    { i: 1, puntaje: 2, resuelta: false, resultado: 'abandono', tema: 'eventos', pregunta: 'Boda de 80', resumen: 'No supo', problemas: [{ tipo: 'no_escalo', cita: 'No tengo esa información', arreglo: 'Bodas: mandar al WhatsApp de eventos' }], seguimiento: true, motivo: 'Mandarle el paquete de bodas' },
    { i: 2, puntaje: 3, resuelta: true, resultado: 'fuera_de_tema', tema: 'otro', pregunta: 'Hola', resumen: 'Saludo', problemas: [], seguimiento: false },
  ]);
  await calificarPendientes(env, AHORA, { datos: '', fetcher });
  const r = await reporte(env, 30, AHORA);
  assert.equal(r.resumen.total, 3); assert.equal(r.resumen.calificadas, 2); assert.equal(r.resumen.puntaje, 3.5); assert.equal(r.resumen.resueltas, 50); assert.equal(r.resumen.malas, 1);
  assert.equal(r.arreglos[0].tipo, 'no_escalo'); assert.equal(r.arreglos[0].ejemplos[0].arreglo, 'Bodas: mandar al WhatsApp de eventos');
  assert.equal(r.seguimiento.length, 1); assert.equal(r.seguimiento[0].contacto, 'ana@example.com');
  assert.equal(r.tendencia.length, 12); assert.equal(r.tendencia.at(-1).n, 2);
  // the inbox's weeks: the chat that needed someone and the one Tito closed alone; the greeting counts for neither
  assert.equal(r.semanas.length, 12); assert.deepEqual([r.semanas.at(-1).equipo, r.semanas.at(-1).tito], [1, 1]); assert.equal(r.resumen.titoSolo, 1);
  assert.ok(await marcarAtendida(env, r.seguimiento[0].id, AHORA));
  assert.equal((await reporte(env, 30, AHORA)).seguimiento.length, 0);
});

test('the run reads 90 days the first time, then 3, and records what happened', async () => {
  const { d1 } = propia(), urls = [];
  const env = { DB: d1, CHATBASE_API_KEY: 'k', CHATBASE_AGENT_ID: 'ag', ANTHROPIC_API_KEY: 'k' };
  const fetcher = async (u) => { urls.push(u);
    if (u.includes('api.anthropic.com')) return new Response(JSON.stringify({ content: [{ type: 'tool_use', input: { calificaciones: [{ i: 0, puntaje: 4, resuelta: true, resultado: 'informado', tema: 'precios', pregunta: 'p', resumen: 'r', problemas: [], seguimiento: false }] } }] }));
    if (u.includes('/export')) return new Response(JSON.stringify({ data: [exportada('z')], pagination: { hasMore: false } }));
    return new Response(JSON.stringify({ instructions: 'Tour $700' })); };
  const r = await sincronizarConversaciones(env, AHORA, { fetcher });
  assert.deepEqual(r, { ok: true, leidas: 1, calificadas: 1 });
  assert.match(urls.find((u) => u.includes('/export')), /startDate=2026-09-06/);
  urls.length = 0; await sincronizarConversaciones(env, AHORA, { fetcher });
  assert.match(urls.find((u) => u.includes('/export')), /startDate=2026-12-02/);
  const est = await d1.prepare("SELECT * FROM conv_sync WHERE canal='chat'").first();
  assert.equal(est.historia, 1); assert.equal(est.last_error, '');
});

test('old conversations keep their transcript and contact: a lead who comes back months later is known', async () => {
  const { d1 } = propia(), env = { DB: d1, CHATBASE_API_KEY: 'k', CHATBASE_AGENT_ID: 'ag' };
  await guardar(d1, [{ ...normalizar(exportada('old')), creada: AHORA - 130 * 86_400_000 }]);
  await sincronizarConversaciones(env, AHORA, { fetcher: async () => new Response(JSON.stringify({ data: [], pagination: { hasMore: false } })) });
  const c = await detalle(env, 'cb:old');
  assert.equal(c.borrada, false); assert.notEqual(c.contacto, ''); assert.ok(c.mensajes.length > 0);
});

test('the follow-up list works like a small CRM: tags, staff status with note and who, manual flags, and who handles each tag', async () => {
  const { d1 } = propia(), env = { DB: d1, ANTHROPIC_API_KEY: 'k' };
  const { marcarEstado, guardarResponsable } = await import('../src/conversaciones.js');
  const boda = normalizar(exportada('b')), buena = { ...normalizar(exportada('g')), actualizada: AHORA - 3 * 3600_000 };   // graded newest first: the wedding is i=0
  await guardar(d1, [boda, buena]);
  const { fetcher } = claude(() => [
    { i: 0, puntaje: 2, resuelta: false, resultado: 'a_humano', tema: 'eventos', area: 'eventos', quien: 'evento', pregunta: 'Boda para 120', resumen: 'r', problemas: [], seguimiento: true, motivo: 'Mandar paquete', prioridad: 'alta' },
    { i: 1, puntaje: 5, resuelta: true, resultado: 'informado', tema: 'precios', quien: 'huesped', pregunta: 'Precio del tour', resumen: 'r', problemas: [], seguimiento: false },
  ]);
  await calificarPendientes(env, AHORA, { datos: 'x', fetcher });
  let r = await reporte(env, 30, AHORA);
  assert.equal(r.seguimiento.length, 1); assert.equal(r.seguimiento[0].area, 'eventos'); assert.equal(r.seguimiento[0].estado, 'nuevo');
  assert.equal(r.conversaciones.find((x) => x.id === 'cb:g').area, 'enoturismo');           // no tag from Claude: taken from the topic
  assert.equal(r.resumen.bien, 1); assert.equal(r.resumen.malas, 1);
  // In contact, with a note and who did it: still in the list, under "En contacto".
  assert.equal(await marcarEstado(env, 'cb:b', { estado: 'contactado', nota: 'Le mandé el paquete', quien: 'Melanie' }, AHORA), true);
  r = await reporte(env, 30, AHORA);
  assert.equal(r.resumen.contactados, 1); assert.equal(r.resumen.porAtender, 0);
  assert.deepEqual([r.seguimiento[0].nota, r.seguimiento[0].atiende], ['Le mandé el paquete', 'Melanie']);
  // Resolved leaves the list and shows under closed; a good chat flagged by hand joins the list.
  await marcarEstado(env, 'cb:b', { estado: 'resuelto', quien: 'Melanie' }, AHORA);
  await marcarEstado(env, 'cb:g', { estado: 'pendiente', quien: 'Eric' }, AHORA);
  r = await reporte(env, 30, AHORA);
  assert.deepEqual(r.seguimiento.map((x) => x.id), ['cb:g']); assert.equal(r.cerradas[0].id, 'cb:b'); assert.equal(r.cerradas[0].nota, 'Le mandé el paquete');
  assert.equal(await marcarEstado(env, 'cb:g', { estado: 'raro' }, AHORA), false);
  // Who handles a tag.
  assert.equal(await guardarResponsable(env, { area: 'eventos', nombre: 'Melanie', telefono: '415 139 0978' }, AHORA), true);
  assert.equal(await guardarResponsable(env, { area: 'inventado', nombre: 'x' }, AHORA), false);
  assert.deepEqual((await reporte(env, 30, AHORA)).responsables.map((x) => ({ ...x })), [{ area: 'eventos', nombre: 'Melanie', telefono: '4151390978' }]);
});

test('the no-login list link opens only its tag, expires, and records who marked what', async () => {
  const { d1 } = propia(), env = { DB: d1, HUB_SECRET: 's3cret' };
  const { firmarLista, leerLista, listaPublica } = await import('../src/lista-publica.js');
  const { marcarEstado } = await import('../src/conversaciones.js');
  await guardar(d1, [normalizar(exportada('ev')), normalizar(exportada('vi'))]);
  await d1.prepare("UPDATE conversaciones SET calificada=1, seguimiento=1, area=CASE id WHEN 'cb:ev' THEN 'eventos' ELSE 'enoturismo' END, pregunta='Boda' ").run();
  const t = await firmarLista(env, 'eventos', AHORA);
  assert.deepEqual(await leerLista(env, t, AHORA), { area: 'eventos', canal: '', prio: '', persona: '', equipo: '' });
  assert.equal(await leerLista(env, t, AHORA + 61 * 86_400_000), null);                       // expired
  assert.equal(await leerLista(env, t.replace('eventos', 'todo'), AHORA), null);              // tag swapped: signature fails
  assert.equal(await leerLista({ ...env, HUB_SECRET: 'otro' }, t, AHORA), null);
  const html = await (await listaPublica(new Request(`https://x/s/${t}`), env, t, AHORA)).text();
  assert.match(html, /cb:ev/); assert.doesNotMatch(html, /cb:vi/);
  const post = (id) => { const f = new FormData(); f.set('id', id); f.set('estado', 'contactado'); f.set('quien', 'Luis'); f.set('nota', 'Le escribí'); return new Request(`https://x/s/${t}`, { method: 'POST', body: f }); };
  const r = await listaPublica(post('cb:vi'), env, t, AHORA);                                   // another tag's conversation: refused
  assert.match(r.headers.get('location'), /ok=0/);
  const ok = await listaPublica(post('cb:ev'), env, t, AHORA);
  assert.match(ok.headers.get('location'), /ok=1/); assert.match(ok.headers.get('set-cookie'), /quien=Luis/);
  const d = await detalle(env, 'cb:ev');
  assert.deepEqual([d.estado, d.nota, d.atiende], ['contactado', 'Le escribí', 'Luis (liga)']);
  void marcarEstado;
});

test('a filtered link (tag + channel + priority) shows and changes only what is inside it, priority included', async () => {
  const { d1 } = propia(), env = { DB: d1, HUB_SECRET: 's3cret' };
  const { ligaFiltro, listaPublica } = await import('../src/lista-publica.js');
  await guardar(d1, [normalizar(exportada('a')), normalizar(exportada('b')), normalizar(exportada('c'))]);
  await d1.prepare("UPDATE conversaciones SET calificada=1, seguimiento=1, area='eventos', pregunta='Boda', prioridad=CASE id WHEN 'cb:a' THEN 'alta' ELSE 'media' END, canal=CASE id WHEN 'cb:c' THEN 'correo' ELSE 'chat' END").run();
  const liga = await ligaFiltro(env, 'https://x', { area: 'eventos', canal: 'chat', prio: 'alta' }, AHORA);
  const t = liga.split('/s/')[1];
  assert.match(t, /^eventos-chat-alta\./);                                       // no "~": chat apps strike it through and cut the link
  // a link made before, with "~", still opens the same list
  const { firmarLista } = await import('../src/lista-publica.js'), viejo = await firmarLista(env, 'eventos~chat~alta', AHORA);
  assert.match(await (await listaPublica(new Request(`https://x/s/${viejo}`), env, viejo, AHORA)).text(), /cb:a/);
  assert.equal(await ligaFiltro(env, 'https://x', { area: 'inventado' }, AHORA), '');
  const html = await (await listaPublica(new Request(liga), env, t, AHORA)).text();
  assert.match(html, /cb:a/); assert.doesNotMatch(html, /cb:b|cb:c/); assert.match(html, /Eventos · Chats · Urgentes/);
  const post = (id, prioridad) => { const f = new FormData(); f.set('id', id); f.set('estado', 'contactado'); f.set('prioridad', prioridad); f.set('quien', 'Mel'); f.set('nota', 'Llamé'); return new Request(liga, { method: 'POST', body: f }); };
  assert.match((await listaPublica(post('cb:c', 'baja'), env, t, AHORA)).headers.get('location'), /ok=0/);   // email: outside a chats link
  assert.match((await listaPublica(post('cb:a', 'baja'), env, t, AHORA)).headers.get('location'), /ok=1/);
  const d = await d1.prepare("SELECT estado, prioridad, prioridad_fija, nota FROM conversaciones WHERE id='cb:a'").first();
  assert.deepEqual({ ...d }, { estado: 'contactado', prioridad: 'baja', prioridad_fija: 1, nota: 'Llamé' });
});

test('a person\'s priority and tag survive re-grading', async () => {
  const { d1 } = propia(), env = { DB: d1, ANTHROPIC_API_KEY: 'k' };
  const { cambiarPrioridad, cambiarArea } = await import('../src/conversaciones.js');
  await guardar(d1, [normalizar(exportada('p'))]);
  assert.equal(await cambiarPrioridad(env, 'cb:p', 'alta'), true);
  assert.equal(await cambiarPrioridad(env, 'cb:p', 'altísima'), false);
  assert.equal(await cambiarArea(env, 'cb:p', 'eventos'), true);
  const { fetcher } = claude(() => [{ i: 0, puntaje: 3, resuelta: false, resultado: 'a_humano', tema: 'otro', area: 'otro', quien: 'huesped', pregunta: 'Duda', resumen: 'r', problemas: [], seguimiento: true, motivo: 'Escribirle', prioridad: 'baja' }]);
  assert.deepEqual(await calificarPendientes(env, AHORA, { datos: '', fetcher }), { calificadas: 1 });
  const d = await d1.prepare("SELECT prioridad, area, pregunta FROM conversaciones WHERE id='cb:p'").first();
  assert.deepEqual({ ...d }, { prioridad: 'alta', area: 'eventos', pregunta: 'Duda' });
});

test('the light pipeline: moving needs a note, every update is kept, a quiet proposal is flagged, the link has the three tabs', async () => {
  const { d1 } = propia(), env = { DB: d1, HUB_SECRET: 's3cret' };
  const { listaPublica, firmarLista } = await import('../src/lista-publica.js');
  const { marcarEstado } = await import('../src/conversaciones.js');
  await guardar(d1, [normalizar(exportada('x')), normalizar(exportada('y'))]);
  await d1.prepare("UPDATE conversaciones SET calificada=1, seguimiento=1, area='eventos', pregunta='Boda'").run();
  const t = await firmarLista(env, 'eventos', AHORA);
  const post = (id, estado, nota) => { const f = new FormData(); f.set('id', id); f.set('estado', estado); f.set('nota', nota); f.set('quien', 'Luis'); return new Request(`https://x/s/${t}?t=abiertas`, { method: 'POST', body: f }); };
  assert.match((await listaPublica(post('cb:x', 'propuesta', ''), env, t, AHORA)).headers.get('location'), /ok=2/);   // no note: refused
  const r = await listaPublica(post('cb:x', 'propuesta', 'Mandé cotización 40 pax'), env, t, AHORA - 6 * 86_400_000);
  assert.match(r.headers.get('location'), /t=propuesta&ok=1/);
  await marcarEstado(env, 'cb:y', { estado: 'ganada', nota: 'Pagó el anticipo', quien: 'Melanie' }, AHORA);
  const rep = await reporte(env, 30, AHORA);
  assert.deepEqual(rep.seguimiento.map((x) => [x.id, x.estado, x.sinMovimiento]), [['cb:x', 'propuesta', 6]]);
  assert.deepEqual([rep.resumen.contactados, rep.resumen.porAtender, rep.resumen.ganadas, rep.resumen.sinMovimiento], [1, 0, 1, 1]);
  assert.deepEqual(rep.cerradas.map((x) => x.id), ['cb:y']);
  const d = await detalle(env, 'cb:x');
  assert.deepEqual(d.historial.map((h) => [h.estado, h.nota, h.quien]), [['propuesta', 'Mandé cotización 40 pax', 'Luis (liga)']]);
  const html = await (await listaPublica(new Request(`https://x/s/${t}?t=propuesta`), env, t, AHORA)).text();
  assert.match(html, /cb:x/); assert.doesNotMatch(html, /cb:y/); assert.match(html, /Sin movimiento, 6 días/); assert.match(html, /Propuesta enviada/);
  assert.match(await (await listaPublica(new Request(`https://x/s/${t}?t=cerradas`), env, t, AHORA)).text(), /cb:y/);
});

test('deal values: Claude estimates from our prices, a person\'s value sticks, totals per tab, a client added by hand', async () => {
  const { d1 } = propia(), env = { DB: d1, ANTHROPIC_API_KEY: 'k', HUB_SECRET: 's3cret' };
  const { estimarValores, fijarValor, leerValores } = await import('../src/valor.js');
  const { nuevaManual } = await import('../src/conversaciones.js');
  const { listaPublica, firmarLista } = await import('../src/lista-publica.js');
  await guardar(d1, [normalizar(exportada('e')), normalizar(exportada('r'))]);
  await d1.prepare("UPDATE conversaciones SET calificada=1, seguimiento=1, area=CASE id WHEN 'cb:e' THEN 'eventos' ELSE 'restaurante' END, pregunta=CASE id WHEN 'cb:e' THEN 'Boda de 200' ELSE 'Mesa de 12' END").run();
  let pedido;
  const fetcher = async (u, o) => { pedido = JSON.parse(o.body); return new Response(JSON.stringify({ content: [{ type: 'tool_use', name: 'valores', input: { valores: [{ i: 0, valor: 300000, base: '200 invitados × $1,500' }, { i: 1, valor: 7800, base: 'Mesa de 12 × $650' }, { i: 9, valor: 5, base: 'x' }] } }] })); };
  assert.deepEqual(await estimarValores(env, AHORA, { fetcher }), { estimadas: 2 });
  assert.match(pedido.system, /\$30,000/); assert.match(pedido.messages[0].content, /Boda de 200/);
  assert.equal(await fijarValor(env, 'cb:r', 9500, 'Michael'), true);
  assert.equal(await fijarValor(env, 'cb:r', -3, 'Michael'), false);
  assert.deepEqual(leerValores({ content: [{ type: 'tool_use', name: 'valores', input: { valores: [{ i: 0, valor: -50, base: 'x' }] } }] }, 1), [{ i: 0, valor: 0, base: 'x' }]);
  const id = await nuevaManual(env, { nombre: 'Ana', contacto: '4151234567', pregunta: 'Boda de 80 en abril', area: 'eventos', estado: 'contactado', nota: 'Me escribió por WhatsApp', valor: '120000' }, 'Luis', AHORA);
  assert.match(id, /^mn:/);
  assert.equal(await nuevaManual(env, { nombre: '', pregunta: 'x', area: 'eventos' }, 'Luis', AHORA), null);
  const rep = await reporte(env, 30, AHORA);
  assert.deepEqual([rep.resumen.valor.porAtender, rep.resumen.valor.enContacto], [309500, 120000]);
  const manual = rep.seguimiento.find((x) => x.id === id);
  assert.deepEqual([manual.canal, manual.estado, manual.valor, manual.valorFijo], ['manual', 'contactado', 120000, true]);
  assert.equal(rep.resumen.calificadas, 2);                                   // the hand-added client is not one of Tito's chats
  // from the events link, Luis adds one too
  const t = await firmarLista(env, 'eventos', AHORA), f = new FormData();
  for (const [k, v] of Object.entries({ accion: 'nueva', quien: 'Luis', nombre: 'Corporativo X', pregunta: 'Cena de fin de año, 60', estado: 'propuesta', nota: 'Cotización enviada', valor: '90000' })) f.set(k, v);
  assert.match((await listaPublica(new Request(`https://x/s/${t}`, { method: 'POST', body: f }), env, t, AHORA)).headers.get('location'), /t=propuesta&ok=1/);
  const nueva = await d1.prepare("SELECT area, estado, valor, atiende FROM conversaciones WHERE nombre='Corporativo X'").first();
  assert.deepEqual({ ...nueva }, { area: 'eventos', estado: 'propuesta', valor: 90000, atiende: 'Luis (liga)' });
});

test('hand-off with a reason, and an update dated back to when it happened', async () => {
  const { d1 } = propia(), env = { DB: d1, HUB_SECRET: 's3cret' };
  const { pasarA, marcarEstado, cuandoValido } = await import('../src/conversaciones.js');
  const { listaPublica, firmarLista } = await import('../src/lista-publica.js');
  await guardar(d1, [normalizar(exportada('h')), normalizar(exportada('k'))]);
  await d1.prepare("UPDATE conversaciones SET calificada=1, seguimiento=1, area='eventos', asignado='luis', pregunta='Vino por caja'").run();
  assert.equal(await pasarA(env, 'cb:h', 'carlos', { nota: '', quien: 'Luis' }, AHORA), false);          // no reason: refused
  assert.equal(await pasarA(env, 'cb:h', 'luis', { nota: 'Es mía', quien: 'Luis' }, AHORA), false);      // same person
  assert.equal(await pasarA(env, 'cb:h', 'carlos', { nota: 'Es mayoreo, no evento', quien: 'Luis' }, AHORA), true);
  const d = await detalle(env, 'cb:h');
  assert.equal(d.asignado, 'carlos'); assert.match(d.historial[0].nota, /Pasada a Carlos Tapia \(antes Luis Quezada\): Es mayoreo/);
  // from Luis's own link, he hands one off; it leaves his list
  const t = await firmarLista(env, 'todo~~~luis', AHORA), f = new FormData();
  for (const [k, v] of Object.entries({ id: 'cb:k', estado: 'pasar', pasar_a: 'melanie', nota: 'Es del club', quien: 'Luis' })) f.set(k, v);
  assert.match((await listaPublica(new Request(`https://x/s/${t}`, { method: 'POST', body: f }), env, t, AHORA)).headers.get('location'), /ok=1/);
  assert.equal((await detalle(env, 'cb:k')).asignado, 'melanie');
  // dated back: kept; future or too old: clamped
  await marcarEstado(env, 'cb:h', { estado: 'contactado', nota: 'Le llamé el lunes', quien: 'Carlos', cuando: '2026-12-01' }, AHORA);
  assert.equal((await detalle(env, 'cb:h')).estadoEn, Date.parse('2026-12-01T12:00:00-06:00'));
  assert.equal(cuandoValido('2030-01-01', AHORA), AHORA);
  assert.equal(cuandoValido('2020-01-01', AHORA), AHORA - 120 * 86_400_000);
});

test('a reply from a team inbox to the guest\'s email marks the conversation in contact', async () => {
  const { d1 } = propia();
  const { revisarCorreo } = await import('../src/correo.js');
  const kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const pk = Buffer.from(await crypto.subtle.exportKey('pkcs8', kp.privateKey)).toString('base64');
  const env = { DB: d1, GMAIL_SA_KEY: JSON.stringify({ client_email: 'pulso@x.iam.gserviceaccount.com', private_key: `-----BEGIN PRIVATE KEY-----\n${pk}\n-----END PRIVATE KEY-----\n` }), CORREO_BUZONES: 'eventos@dosbuhos.com' };
  await guardar(d1, [normalizar(exportada('m'))]);                                     // contact: ana@example.com
  await d1.prepare("UPDATE conversaciones SET calificada=1, seguimiento=1").run();
  const subs = [];
  const fetcher = async (u, o) => {
    if (u.includes('oauth2')) { const jwt = new URLSearchParams(o.body).get('assertion'); subs.push(JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub); return new Response(JSON.stringify({ access_token: 't' })); }
    if (u.includes('/messages?')) return new Response(JSON.stringify({ messages: [{ id: '1' }, { id: '2' }] }));
    if (u.includes('/messages/1')) return new Response(JSON.stringify({ internalDate: String(AHORA - 3600_000), payload: { headers: [{ name: 'To', value: 'Ana <ANA@example.com>' }] } }));
    return new Response(JSON.stringify({ internalDate: String(AHORA - 40 * 86_400_000), payload: { headers: [] } }));
  };
  // melanie@ fails (no access): eventos@ is still read, and each keeps its own place
  const env2 = { ...env, CORREO_BUZONES: 'melanie@dosbuhos.com,eventos@dosbuhos.com' };
  const fetcher2 = async (u, o) => { if (u.includes('oauth2') && new URLSearchParams(o.body).get('assertion') && subs.length === 0) { subs.push('x'); return new Response(JSON.stringify({ error: 'unauthorized_client' }), { status: 401 }); } return fetcher(u, o); };
  const r = await revisarCorreo(env2, AHORA, { fetcher: fetcher2 });
  assert.equal(r.marcadas, 1); assert.equal(r.ok, false);
  assert.match(r.buzones['melanie@dosbuhos.com'], /unauthorized_client/); assert.equal(r.buzones['eventos@dosbuhos.com'], 'ok');
  assert.deepEqual(subs, ['x', 'eventos@dosbuhos.com']);
  const lugar = (b) => d1.prepare('SELECT last_ok_at FROM conv_sync WHERE canal=?').bind(`correo:${b}`).first();
  assert.equal((await lugar('eventos@dosbuhos.com')).last_ok_at, AHORA);
  assert.equal((await lugar('melanie@dosbuhos.com')).last_ok_at, null);
  const d = await detalle(env, 'cb:m');
  assert.deepEqual([d.estado, d.atiende], ['contactado', 'Correo de eventos@']);
  assert.match(d.historial[0].nota, /desde eventos@dosbuhos\.com/);
  assert.deepEqual(await revisarCorreo({ DB: d1 }, AHORA), { ok: true, marcadas: 0, sinClave: true });   // no key yet: nothing happens
});

test('routing: new ones get the team\'s first line (or whoever knows the person), Diana confirms, ignores or joins duplicates', async () => {
  const { d1 } = propia(), env = { DB: d1, HUB_SECRET: 's3cret' };
  const { asignarPorArea, repartir, EQUIPOS } = await import('../src/conversaciones.js');
  const { listaPublica, firmarLista, ligasEquipos } = await import('../src/lista-publica.js');
  await guardar(d1, ['a', 'b', 'c', 'd', 'v'].map((x) => normalizar(exportada(x, { source: 'Widget or Iframe' }))));   // Instagram ones always go to Diana (own test)
  const pon = (id, sql, ...b) => d1.prepare(`UPDATE conversaciones SET calificada=1, seguimiento=1, ${sql} WHERE id=?`).bind(...b, id).run();
  await pon('cb:a', "area='eventos', contacto='ana@example.com', nombre='Ana'");
  await pon('cb:b', "area='eventos', contacto='ANA@example.com', nombre='Ana', estado='contactado', asignado='melanie'");   // Melanie already knows Ana
  await pon('cb:c', "area='otro', contacto='', nombre='Norberto'");
  await pon('cb:d', "area='vino', contacto='5551234567', nombre='Rosa'");
  await pon('cb:v', "area='eventos', contacto='', nombre='Vieja', estado='ganada'");                                      // closed: left alone
  await asignarPorArea(env);
  const dueno = async (id) => (await detalle(env, id)).asignado;
  assert.deepEqual([await dueno('cb:a'), await dueno('cb:c'), await dueno('cb:d'), await dueno('cb:v')], ['melanie', 'diana', 'joseluis', '']);                 // "otro" goes to Diana (8 Dec 2026)
  // The report: Ana's two open conversations point at each other; none of the new ones is confirmed yet.
  let rep = await reporte(env, 30, AHORA);
  const a = rep.seguimiento.find((x) => x.id === 'cb:a');
  assert.deepEqual([a.equipo, a.rutaEn, a.duplicado?.id], ['eventos', null, 'cb:b']);
  // Diana sends Norberto to wine: tag moves, the first line gets him, it leaves "Por repartir".
  assert.equal(await repartir(env, 'cb:c', { accion: 'equipo', equipo: 'vinos', quien: 'Diana' }, AHORA), true);
  const n = await detalle(env, 'cb:c');
  assert.deepEqual([n.area, n.asignado, n.historial[0].nota], ['vino', 'joseluis', 'Mandada a Vino y mayoreo (José Luis Zamora)']);
  assert.equal(await repartir(env, 'cb:c', { accion: 'equipo', equipo: 'nada' }, AHORA), false);
  // Joining: Ana's chat closes into the conversation Melanie already has; it disappears from every list.
  assert.equal(await repartir(env, 'cb:a', { accion: 'unir', con: 'cb:b', quien: 'Diana' }, AHORA), true);
  rep = await reporte(env, 30, AHORA);
  assert.equal(rep.seguimiento.some((x) => x.id === 'cb:a') || rep.cerradas.some((x) => x.id === 'cb:a'), false);
  assert.equal(rep.seguimiento.find((x) => x.id === 'cb:b').unidas, 1);
  // Ignoring closes it as not applicable, with who did it.
  assert.equal(await repartir(env, 'cb:d', { accion: 'ignorar', quien: 'Diana' }, AHORA), true);
  assert.deepEqual([(await detalle(env, 'cb:d')).estado, (await detalle(env, 'cb:d')).atiende], ['descartado', 'Diana']);
  // "Ya se atendió": closes saying who took care of it; with nobody, as not applicable. Never a one-tap discard.
  await guardar(d1, ['y', 'z'].map((x) => normalizar(exportada(x, { source: 'Widget or Iframe' }))));
  await pon('cb:y', "area='restaurante', contacto='', nombre='Yola'"); await pon('cb:z', "area='otro', contacto='', nombre='Zoe'");
  assert.equal(await repartir(env, 'cb:y', { accion: 'atendida', persona: 'diana', quien: 'Diana' }, AHORA), true);
  const y = await detalle(env, 'cb:y');
  assert.deepEqual([y.estado, y.asignado, y.nota], ['resuelto', 'diana', 'Ya la atendió Diana González']);
  assert.equal(await repartir(env, 'cb:z', { accion: 'atendida', persona: '', quien: 'Diana' }, AHORA), true);
  assert.deepEqual([(await detalle(env, 'cb:z')).estado, (await detalle(env, 'cb:z')).nota], ['descartado', 'No aplica: no era para nadie']);
  assert.equal(await repartir(env, 'cb:z', { accion: 'atendida', persona: 'nadie' }, AHORA), false);
  assert.deepEqual(EQUIPOS.reservas.gente, ['diana']);                                                     // reservations are Diana's
  // The card's dropdown: assigned on the spot and logged; "Sin asignar" stays unassigned (the sync leaves it alone).
  const { asignar } = await import('../src/conversaciones.js');
  await guardar(d1, [normalizar(exportada('m', { source: 'Widget or Iframe' }))]);
  await pon('cb:m', "area='eventos', contacto='', nombre='Mar', estado='contactado', atiende='Melanie Harris'");
  await asignarPorArea(env, AHORA - 1000);
  assert.equal(await dueno('cb:m'), 'melanie');                                                            // she is already working it
  const auto = await detalle(env, 'cb:m');                                                                  // she answered: it left "Por repartir" on its own
  assert.deepEqual([auto.historial[0].nota, auto.historial[0].quien], ['Asignada a Melanie Harris: ya le contestó', 'Pulso']);
  assert.equal((await reporte(env, 30, AHORA)).seguimiento.find((x) => x.id === 'cb:m').rutaEn, AHORA - 1000);
  assert.equal(await asignar(env, 'cb:m', 'luis', { por: 'Diana', ahora: AHORA }), true);
  const m = await detalle(env, 'cb:m');
  assert.deepEqual([m.asignado, m.historial[0].nota, m.historial[0].quien], ['luis', 'Asignada a Luis Quezada (antes Melanie Harris)', 'Diana']);
  assert.equal(await asignar(env, 'cb:m', '', { por: 'Diana', ahora: AHORA }), true);
  await asignarPorArea(env, AHORA + 1000);
  assert.equal(await dueno('cb:m'), '');
  assert.equal(await asignar(env, 'cb:m', 'nadie'), false);
  // A team link opens every tag of the team (Eventos: Luis and Melanie's), and nothing outside it.
  const ligas = await ligasEquipos(env, 'https://x', AHORA);
  assert.deepEqual(Object.keys(ligas), Object.keys(EQUIPOS));
  const t = await firmarLista(env, { equipo: 'eventos' }, AHORA);
  const html = await (await listaPublica(new Request(`https://x/s/${t}`), env, t, AHORA)).text();
  assert.match(html, /<h1>Eventos<\/h1>/); assert.doesNotMatch(html, /Norberto/);
});

test('a chat that continues ("<id>@1") joins its open conversation and brings its follow-up with it', async () => {
  const { d1 } = propia(), env = { DB: d1 };
  const { unirContinuaciones } = await import('../src/conversaciones.js');
  const fila = (id, act, extra) => d1.prepare(`INSERT INTO conversaciones (id, canal, fuente, creada, actualizada, mensajes, calificada, seguimiento, motivo, prioridad, estado, area) VALUES (?, 'chat', 'Instagram', ?, ?, 2, 1, ?, ?, ?, ?, 'enoturismo')`)
    .bind(id, act, act, ...extra).run();
  await fila('cb:p', 100, [0, '', '', '']);
  await fila('cb:p@1', 900, [1, 'Confirmarle si abren el 24', 'media', '']);
  await fila('cb:q', 100, [1, 'x', 'baja', 'resuelto']);                // closed: its continuation stays on its own
  await fila('cb:q@1', 900, [1, 'Nueva duda', 'media', '']);
  assert.equal(await unirContinuaciones(env, 1000), 1);
  const r = (id) => d1.prepare('SELECT unida_a, seguimiento, motivo, actualizada FROM conversaciones WHERE id=?').bind(id).first();
  assert.deepEqual({ ...(await r('cb:p@1')) }.unida_a, 'cb:p');
  const p = await r('cb:p');
  assert.deepEqual([p.seguimiento, p.motivo, p.actualizada], [1, 'Confirmarle si abren el 24', 900]);
  assert.equal((await r('cb:q@1')).unida_a, '');
  assert.equal(await unirContinuaciones(env, 1000), 0);                // once
});

test('Instagram and Messenger go to Diana by default, but event leads go to Luis with Diana relaying (Eric, 17 Dec 2026)', async () => {
  const { d1 } = propia(), env = { DB: d1 };
  const { asignarPorArea } = await import('../src/conversaciones.js');
  await guardar(d1, ['ig', 'ms', 'wd'].map((x) => normalizar(exportada(x))));
  const pon = (id, sql) => d1.prepare(`UPDATE conversaciones SET calificada=1, seguimiento=1, ${sql} WHERE id=?`).bind(id).run();
  await pon('cb:ig', "area='eventos', fuente='Instagram', nombre='Ivo'");
  await pon('cb:ms', "area='restaurante', fuente='Messenger', nombre='Mia', estado='contactado', atiende='Luis Quezada'");
  await pon('cb:wd', "area='eventos', fuente='Widget or Iframe', nombre='Wes'");
  await asignarPorArea(env, AHORA);
  const ig = await detalle(env, 'cb:ig'), ms = await detalle(env, 'cb:ms'), wd = await detalle(env, 'cb:wd');
  assert.deepEqual([ig.asignado, ms.asignado, wd.asignado], ['luis', 'diana', 'luis']);
  assert.match(ig.historial[0].nota, /Luis Quezada \(Eventos\).*Instagram solo se contesta desde la bandeja de Meta: Diana/);
  assert.doesNotMatch(ms.historial[0].nota, /pregunte/);                    // restaurant is already Diana's team
});

test('handing out with a stage: Contactado keeps it on the person\'s list, Resuelta closes it (Eric, 14 Dec 2026)', async () => {
  const { d1 } = propia(), env = { DB: d1 };
  const { repartir } = await import('../src/conversaciones.js');
  await guardar(d1, ['p1', 'p2', 'p3'].map((x) => normalizar(exportada(x, { source: 'Widget or Iframe' }))));
  for (const id of ['cb:p1', 'cb:p2', 'cb:p3']) await d1.prepare("UPDATE conversaciones SET calificada=1, seguimiento=1, area='restaurante' WHERE id=?").bind(id).run();
  assert.equal(await repartir(env, 'cb:p1', { accion: 'persona', persona: 'diana', estado: 'contactado', quien: 'Eric' }, AHORA), true);
  assert.equal(await repartir(env, 'cb:p2', { accion: 'persona', persona: 'diana', estado: 'resuelto', quien: 'Eric' }, AHORA), true);
  assert.equal(await repartir(env, 'cb:p3', { accion: 'persona', persona: 'diana', estado: 'inventado', quien: 'Eric' }, AHORA), false);
  const a = await detalle(env, 'cb:p1'), b = await detalle(env, 'cb:p2');
  assert.deepEqual([a.asignado, a.estado, a.atiende], ['diana', 'contactado', 'Eric']);
  assert.deepEqual([b.asignado, b.estado], ['diana', 'resuelto']);
});

test('a reply is written with what Tito knows, kept, and a person can change it', async () => {
  const { d1 } = propia(), env = { DB: d1, ANTHROPIC_API_KEY: 'k', CHATBASE_API_KEY: 'c', CHATBASE_AGENT_ID: 'ag' };
  await guardar(d1, [normalizar(exportada('r'))]);
  const pedidos = [];
  const fetcher = async (u, o) => { pedidos.push([u, o && o.body ? JSON.parse(o.body) : null]);
    if (/\/agents\/ag$/.test(u)) return new Response(JSON.stringify({ instructions: 'De 10 personas o menos: reservaciones, nunca eventos. No tenemos transporte propio.' }));
    if (u.includes('chatbase')) return new Response(JSON.stringify({ data: { role: 'assistant', parts: [{ type: 'text', text: 'Hay carta a la carta; reserva en https://ot.example/mesa' }] } }));
    return new Response(JSON.stringify({ content: [{ type: 'tool_use', name: 'respuesta', input: { texto: 'Hola Ana: sí tenemos carta. https://ot.example/mesa\n\nSaludos,\nEquipo Dos Búhos' } }] })); };
  const id = (await d1.prepare('SELECT id FROM conversaciones').first()).id;
  const t = await borradorConversacion(env, id, AHORA, fetcher);
  assert.match(t, /^Hola Ana/); assert.equal((await detalle(env, id)).borrador, t);
  // Tito was asked as the team, with stream off, and his answer reached Claude with our public links
  const [uT, bT] = pedidos.find(([u]) => /\/chat$/.test(u)), [, bC] = pedidos.find(([u]) => u.includes('anthropic'));
  // Tito's own rules reach Claude too, so a draft never routes or promises what Tito wouldn't (Eric, 20 Dec 2026)
  assert.match(bC.messages[0].content, /Reglas de Tito[^\n]*\n[^\n]*nunca eventos\. No tenemos transporte propio/); assert.match(bC.system, /De 10 personas o menos no es eventos/);
  assert.match(uT, /\/agents\/ag\/chat$/); assert.equal(bT.stream, false); assert.match(bT.message, /Consulta interna del equipo/);
  assert.match(bC.messages[0].content, /carta a la carta/); assert.match(bC.messages[0].content, /opentable\.com\.mx/); assert.match(bC.system, /Nunca inventes precios/);
  assert.ok(await guardarBorrador(env, id, 'Hola Ana, escrito a mano.', AHORA + 1)); assert.equal((await detalle(env, id)).borrador, 'Hola Ana, escrito a mano.');
  assert.equal(await guardarBorrador(env, 'no-existe', 'x', AHORA), false);
  // "Otra versión" with a note: the note and the last draft reach Claude; without a note neither is added
  pedidos.length = 0; await borradorConversacion(env, id, AHORA + 2, fetcher, 'Ofrécele la visita de cortesía');
  const conNota = pedidos.find(([u]) => u.includes('anthropic'))[1].messages[0].content;
  assert.match(conNota, /Indicaciones del equipo para esta versión[^\n]*Ofrécele la visita de cortesía/); assert.match(conNota, /La versión anterior[\s\S]*escrito a mano/);
  pedidos.length = 0; await borradorConversacion(env, id, AHORA + 3, fetcher);
  assert.doesNotMatch(pedidos.find(([u]) => u.includes('anthropic'))[1].messages[0].content, /Indicaciones del equipo/);
  // "Mejorar con Claude": the team's short reply reaches Claude to be fleshed out, keeping what it decides (21 Dec 2026)
  pedidos.length = 0; await borradorConversacion(env, id, AHORA + 3, fetcher, '', 'sí hay lugar el sábado, te esperamos a las 2, la visita va de cortesía');
  const mej = pedidos.find(([u]) => u.includes('anthropic'))[1].messages[0].content;
  assert.match(mej, /El equipo escribió esta respuesta, corta y a su manera\. Mejórala: el mismo mensaje y lo mismo que decide u ofrece[^\n]*\n[^\n]*la visita va de cortesía/);
  assert.match(mej, /Datos de Tito/);
  // the closer: every draft is asked to end in one next step; one we already answered days ago is a follow-up to close
  assert.match(bC.system, /Para cerrar/); assert.match(bC.system, /Ofrece hacerle la reservación/);
  await d1.prepare("UPDATE conversaciones SET estado='contactado', estado_en=? WHERE id=?").bind(AHORA - 3 * 86_400_000, id).run();
  pedidos.length = 0; await borradorConversacion(env, id, AHORA + 4, fetcher);
  const ultimoP = pedidos.find(([u]) => u.includes('anthropic'))[1];
  assert.match(ultimoP.messages[0].content, /Etapa: seguimiento: ya le contestamos hace 3 días y no ha vuelto a escribir/);
  // a little romance, true to the season it is
  assert.match(ultimoP.system, /Un poco de romance/); assert.match(ultimoP.messages[0].content, /Temporada: /);
  assert.match(temporada(Date.parse('2026-12-20T18:00:00Z')), /^invierno/); assert.match(temporada(Date.parse('2026-08-20T18:00:00Z')), /^vendimia/);
});
