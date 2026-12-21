// Training Tito Alba from Pulso (Eric, 21 Dec 2026): "a button there that only I can press that will tweak his training
// script. So if I push it there, it'll tell me what improvements you're going to make. And if I okay it, it would go
// ahead and fix that", and "it would only fix his recent mistakes since the last training update".
//   GET  /tito/entrenar             the last trainings, the open proposal, and what is new since the last one
//   POST /tito/entrenar/proponer    (streamed) Claude reads the graded chats since the last training, Tito's
//                                   instructions and Pulso's corrections, and proposes exact changes and questions
//   POST /tito/entrenar/aplicar     { id, marcados: [change ids], respuestas: { question id: text } }
//   POST /tito/entrenar/descartar   { id }
//   POST /tito/entrenar/deshacer    { id } the last applied one: Tito's instructions and Pulso's corrections as before
// Only the people in TITO_ENTRENA (Eric). Behaviour goes into Tito's instructions (Chatbase agent, PUT, partial); facts
// go into one text source Pulso owns, "Pulso · Correcciones de Tito", so nothing anyone wrote in Chatbase is rewritten.
// Chatbase trains a source as soon as it is written. Nothing changes without the owner pressing "Aplicar".
import { secreto } from './chatbase.js';
import { flujo } from './flyer.js';

const BASE = 'https://www.chatbase.co/api/v2';
export const FUENTE = 'Pulso · Correcciones de Tito';
const MAX_INSTR = 30000;                      // Chatbase's limit on an agent's instructions
const DIA = 86_400_000, PRIMERA_VEZ = 30 * DIA;
const lista = (s) => String(s || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
export const puedeEntrenar = (env, yo) => lista(env.TITO_ENTRENA || 'cabosari@dosbuhos.com,emaycotte@gmail.com').includes(String((yo && yo.email) || '').toLowerCase());
const leer = (t, d) => { try { return JSON.parse(t); } catch { return d; } };
const corto = (s, n) => String(s ?? '').trim().slice(0, n);
export async function firma(t) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(t || ''))); return [...new Uint8Array(h)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join(''); }
const veces = (t, s) => (s ? String(t).split(s).length - 1 : 0);

async function chatbase(env, ruta, { metodo = 'GET', cuerpo, fetcher = fetch } = {}) {
  const key = await secreto(env.CHATBASE_API_KEY), agente = env.CHATBASE_AGENT_ID;
  if (!key || !agente) throw new Error('Falta la clave o el agente de Chatbase.');
  const r = await fetcher(`${BASE}/agents/${encodeURIComponent(agente)}${ruta}`, { method: metodo,
    headers: { authorization: `Bearer ${key}`, accept: 'application/json', ...(cuerpo ? { 'content-type': 'application/json' } : {}) }, ...(cuerpo ? { body: JSON.stringify(cuerpo) } : {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Chatbase ${r.status}: ${corto((j.error && (j.error.message || j.error)) || j.message || '', 160)}`);
  return j.data || j;
}
const instrucciones = async (env, fetcher) => String((await chatbase(env, '', { fetcher })).instructions || '');

/** Where things stand: the last applied training, what came in since, the open proposal, the history. */
export async function estado(env, yo, ahora) {
  const db = env.DB, puede = puedeEntrenar(env, yo);
  const ultima = await db.prepare("SELECT id, hasta, aplicado, aplicado_por FROM tito_entrenamientos WHERE estado='aplicada' ORDER BY hasta DESC LIMIT 1").first();
  const desde = ultima ? ultima.hasta : ahora - PRIMERA_VEZ;
  const nuevos = await fallasDesde(db, desde, ahora);
  const abierta = await db.prepare("SELECT * FROM tito_entrenamientos WHERE estado='propuesta' ORDER BY creado DESC LIMIT 1").first();
  const historia = ((await db.prepare("SELECT id, estado, desde, hasta, chats, fallas, aplicados, aplicado, aplicado_por FROM tito_entrenamientos WHERE estado IN ('aplicada','deshecha') ORDER BY aplicado DESC LIMIT 6").all()).results || [])
    .map((r) => ({ id: r.id, estado: r.estado, desde: r.desde, hasta: r.hasta, chats: r.chats, fallas: r.fallas, cambios: (leer(r.aplicados, {}).marcados || []).length, en: r.aplicado, por: r.aplicado_por }));
  return { puede, ultima: ultima ? { en: ultima.aplicado, por: ultima.aplicado_por, hasta: ultima.hasta } : null, desde, nuevos: { chats: nuevos.chats.length, fallas: nuevos.fallas },
    propuesta: abierta && puede ? deFila(abierta) : null, historia, deshacer: puede && historia[0] && historia[0].estado === 'aplicada' ? historia[0].id : null };
}
const deFila = (r) => ({ id: r.id, desde: r.desde, hasta: r.hasta, chats: r.chats, fallas: r.fallas, creado: r.creado, por: r.por, ...leer(r.propuesta, { resumen: '', cambios: [], preguntas: [] }) });

/** Tito's graded chats created in [desde, hasta) that had something wrong, with the grader's quote and suggested fix. */
export async function fallasDesde(db, desde, hasta) {
  const filas = (await db.prepare(`SELECT id, fuente, creada, puntaje, pregunta, resumen, problemas FROM conversaciones
    WHERE creada >= ? AND creada < ? AND calificada IS NOT NULL AND canal NOT IN ('correo', 'manual') AND id NOT LIKE 'mt:%' AND IFNULL(resultado, '') <> 'fuera_de_tema'
    ORDER BY creada DESC LIMIT 400`).bind(desde, hasta).all()).results || [];
  const chats = filas.map((f) => ({ id: f.id, fuente: f.fuente, creada: f.creada, puntaje: f.puntaje, pregunta: corto(f.pregunta || f.resumen, 300), problemas: leer(f.problemas, []) }))
    .filter((f) => f.problemas.length || (f.puntaje != null && f.puntaje <= 2));
  return { chats, fallas: chats.reduce((a, f) => a + f.problemas.length, 0), todos: filas.length };
}

const T_ARREGLOS = { name: 'arreglos', description: 'Los cambios propuestos a Tito y las preguntas para el dueño.', input_schema: { type: 'object', required: ['resumen', 'cambios', 'preguntas'], properties: {
  resumen: { type: 'string', description: 'En dos o tres frases: qué falló desde el último entrenamiento y qué arreglan estos cambios.' },
  cambios: { type: 'array', maxItems: 8, items: { type: 'object', required: ['donde', 'tipo', 'despues', 'por_que', 'fallas'], properties: {
    donde: { type: 'string', enum: ['instrucciones', 'base'], description: 'instrucciones: cómo se porta y a quién manda a cada quien; base: un dato (precio, horario, platillo, política) que Tito debe saber.' },
    tipo: { type: 'string', enum: ['reemplazar', 'agregar'] },
    antes: { type: 'string', description: 'Solo para reemplazar: el texto exacto de las instrucciones de hoy que se cambia, copiado tal cual, y que aparece una sola vez.' },
    tras: { type: 'string', description: 'Opcional, para agregar a las instrucciones: el texto exacto (que aparece una sola vez) después del cual va lo nuevo. Si no, va al final.' },
    despues: { type: 'string', description: 'El texto nuevo, listo para quedar en Tito.' },
    por_que: { type: 'string', description: 'Una frase: qué falla evita, con un ejemplo concreto.' },
    fallas: { type: 'integer', description: 'Cuántas de las fallas de abajo arregla.' } } } },
  preguntas: { type: 'array', maxItems: 8, items: { type: 'object', required: ['pregunta', 'ejemplo'], properties: {
    pregunta: { type: 'string', description: 'Un dato que falta y que solo el equipo sabe (no lo inventes): qué preguntaron los huéspedes y Tito no supo.' },
    ejemplo: { type: 'string', description: 'Cómo se vería la respuesta, para que el dueño solo la corrija.' } } } } } } };
const SISTEMA = `Entrenas a Tito Alba, el asistente de Bodega Dos Búhos (viñedo y bodega orgánica en San Miguel de Allende: restaurante, tours, catas, picnic, eventos) en Chatbase: contesta en el sitio web, Instagram y Messenger. Recibes sus instrucciones de hoy, las correcciones que Pulso ya le agregó a lo que sabe, y las fallas que tuvo con huéspedes reales desde el último entrenamiento, cada una con la cita y el arreglo que sugirió quien calificó el chat. El dueño va a leer tu propuesta y aplicar lo que apruebe.
Reglas:
- Propón los cambios mínimos que eviten que esas fallas se repitan. Junta las fallas parecidas en un solo cambio. Nada de cambios que no vengan de una falla de abajo.
- Lo que es manera de portarse (tono, largo, idioma, a quién manda a cada persona, cuándo pasar con el equipo, qué liga dar) va en "instrucciones". Un dato (precio, horario, platillo, política, contacto) va en "base", escrito como dato claro y fechado si cambia con el tiempo.
- En instrucciones prefiere "reemplazar" un pedazo exacto (copiado tal cual, que aparezca una sola vez) a agregar reglas sueltas; si agregas, di "tras" qué texto exacto va.
- Nunca inventes un dato. Cada cosa que un huésped preguntó y Tito no supo porque no está en las instrucciones ni en las correcciones (si hay área infantil, el precio por persona de una boda) va en "preguntas", para que el dueño la conteste ahí mismo; pon un ejemplo de respuesta. Junta las que preguntan lo mismo.
- No repitas lo que ya dicen las instrucciones o las correcciones: si ya está y aun así falló, refuérzalo donde está.
- Respeta lo que ya decidió el equipo: de 10 personas o menos va a reservaciones (Diana o Michael), de más de 10 o grupos a eventos; no hay transporte propio.
- La voz de Tito se queda: cálida, breve, en el idioma del huésped.
- Si nada amerita un cambio, deja las listas vacías y dilo en el resumen.
Usa la herramienta arreglos.`;

async function pedirClaude(env, contenido, fetcher) {
  const key = await secreto(env.ANTHROPIC_API_KEY); if (!key) throw new Error('Falta la clave de Claude.');
  const r = await fetcher('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: env.TITO_MODEL || 'claude-opus-5-5', max_tokens: 32000, output_config: { effort: 'high' }, thinking: { type: 'adaptive' },
      system: SISTEMA, tools: [T_ARREGLOS], tool_choice: { type: 'auto' }, messages: [{ role: 'user', content: contenido }] }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Claude ${r.status}: ${corto(j.error && j.error.message, 160)}`);
  const uso = (j.content || []).find((x) => x.type === 'tool_use');
  if (!uso) throw new Error('Claude no entregó la propuesta. Intenta de nuevo.');
  return uso.input || {};
}

/** Checks each change against today's instructions: a replace needs its text once; an insert's anchor too, else it goes last. */
export function validar(p, instr) {
  const cambios = [], fuera = [];
  for (const c of (Array.isArray(p.cambios) ? p.cambios : [])) {
    const x = { id: `c${cambios.length + 1}`, donde: c.donde === 'base' ? 'base' : 'instrucciones', tipo: c.tipo === 'reemplazar' ? 'reemplazar' : 'agregar', antes: corto(c.antes, 4000), tras: corto(c.tras, 600),
      despues: corto(c.despues, 4000), por_que: corto(c.por_que, 400), fallas: Math.max(0, Number(c.fallas) || 0) };
    if (!x.despues) continue;
    if (x.donde === 'base') { x.tipo = 'agregar'; x.antes = ''; x.tras = ''; }
    else if (x.tipo === 'reemplazar' && veces(instr, x.antes) !== 1) { fuera.push(x.por_que); continue; }
    else if (x.tipo === 'agregar' && x.tras && veces(instr, x.tras) !== 1) x.tras = '';
    cambios.push(x);
  }
  const preguntas = (Array.isArray(p.preguntas) ? p.preguntas : []).filter((q) => q && q.pregunta).slice(0, 8).map((q, i) => ({ id: `q${i + 1}`, pregunta: corto(q.pregunta, 400), ejemplo: corto(q.ejemplo, 400) }));
  return { resumen: corto(p.resumen, 1200), cambios, preguntas, descartados: fuera.length };
}

/** The open proposal for the chats since the last applied training. One open at a time: a new one replaces it. */
export async function proponer(env, yo, ahora, fetcher = fetch, aviso = async () => {}) {
  if (!puedeEntrenar(env, yo)) return { error: 'Solo Eric entrena a Tito.' };
  const db = env.DB, ultima = await db.prepare("SELECT hasta FROM tito_entrenamientos WHERE estado='aplicada' ORDER BY hasta DESC LIMIT 1").first();
  const desde = ultima ? ultima.hasta : ahora - PRIMERA_VEZ, F = await fallasDesde(db, desde, ahora);
  if (!F.chats.length) return { ok: true, vacio: true, mensaje: `Tito no tuvo fallas en los ${F.todos} chats calificados desde el último entrenamiento. No hay nada que arreglar.` };
  await aviso({ aviso: `Leyendo las instrucciones de Tito y ${F.fallas} fallas en ${F.chats.length} chats…` });
  const instr = await instrucciones(env, fetcher);
  const prev = await db.prepare("SELECT fuente_despues FROM tito_entrenamientos WHERE estado='aplicada' ORDER BY aplicado DESC LIMIT 1").first();
  const fallas = F.chats.slice(0, 80).map((c) => `- ${new Date(c.creada - 6 * 3600e3).toISOString().slice(0, 10)} · ${c.fuente || 'chat'} · ${c.puntaje ?? '?'}/5 · preguntó: ${c.pregunta || '(sin resumen)'}\n${c.problemas.slice(0, 6).map((p) => `   · ${p.tipo}: «${corto(p.cita, 220)}» → sugerido: ${corto(p.arreglo, 300)}`).join('\n')}`).join('\n');
  await aviso({ aviso: 'Claude está proponiendo los cambios (uno o dos minutos)…' });
  const p = await pedirClaude(env, `INSTRUCCIONES DE TITO HOY:\n${instr || '(vacías)'}\n\nCORRECCIONES QUE PULSO YA LE AGREGÓ A LO QUE SABE:\n${(prev && prev.fuente_despues) || '(ninguna todavía)'}\n\nFALLAS DESDE EL ÚLTIMO ENTRENAMIENTO (${F.fallas} en ${F.chats.length} chats de ${F.todos} calificados):\n${fallas}`, fetcher);
  const v = validar(p, instr);
  await db.prepare("UPDATE tito_entrenamientos SET estado='descartada' WHERE estado='propuesta'").run();
  const ins = await db.prepare('INSERT INTO tito_entrenamientos (estado, desde, hasta, chats, fallas, propuesta, firma, por, creado) VALUES (\'propuesta\', ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(desde, ahora, F.chats.length, F.fallas, JSON.stringify(v), await firma(instr), yo.nombre || yo.email || '', ahora).run();
  return { ok: true, propuesta: deFila(await db.prepare('SELECT * FROM tito_entrenamientos WHERE id=?').bind(ins.meta.last_row_id).first()) };
}

/** Tito's instructions with the chosen changes. */
export function conCambios(instr, cambios) {
  let t = String(instr || '');
  for (const c of cambios.filter((x) => x.donde === 'instrucciones')) {
    if (c.tipo === 'reemplazar') { if (veces(t, c.antes) !== 1) throw new Error(`Ya no se encuentra el texto a cambiar: «${corto(c.antes, 80)}». Pide otra propuesta.`); t = t.replace(c.antes, c.despues); }
    else if (c.tras && veces(t, c.tras) === 1) t = t.replace(c.tras, `${c.tras}\n${c.despues}`);
    else t = `${t.replace(/\s+$/, '')}\n\n${c.despues}`;
  }
  return t;
}
const fecha = (ms) => { const d = new Date(ms - 6 * 3600e3); return `${d.getUTCDate()} ${['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][d.getUTCMonth()]} ${d.getUTCFullYear()}`; };

export async function aplicar(env, b, yo, ahora, fetcher = fetch) {
  if (!puedeEntrenar(env, yo)) return { error: 'Solo Eric entrena a Tito.', status: 403 };
  const db = env.DB, fila = await db.prepare("SELECT * FROM tito_entrenamientos WHERE id=? AND estado='propuesta'").bind(Number(b.id) || 0).first();
  if (!fila) return { error: 'Esa propuesta ya no está abierta.' };
  const P = deFila(fila), marcados = new Set(Array.isArray(b.marcados) ? b.marcados : []);
  const elegidos = P.cambios.filter((c) => marcados.has(c.id));
  const respuestas = P.preguntas.map((q) => ({ ...q, r: corto(b.respuestas && b.respuestas[q.id], 1200) })).filter((q) => q.r);
  if (!elegidos.length && !respuestas.length) return { error: 'Marca al menos un cambio o contesta una pregunta.' };
  const instr = await instrucciones(env, fetcher);
  if ((await firma(instr)) !== fila.firma) return { error: 'Las instrucciones de Tito cambiaron desde esta propuesta (alguien las editó en Chatbase). Pide otra propuesta.' };
  const nuevas = conCambios(instr, elegidos);
  if (nuevas.length > MAX_INSTR) return { error: `Las instrucciones pasarían de ${MAX_INSTR} caracteres, el límite de Chatbase. Desmarca algún cambio.` };
  // facts and answers: one dated block in Pulso's own source
  const prev = await db.prepare("SELECT fuente_id, fuente_despues FROM tito_entrenamientos WHERE fuente_id <> '' AND estado IN ('aplicada','deshecha') ORDER BY aplicado DESC LIMIT 1").first();
  const datos = [...elegidos.filter((c) => c.donde === 'base').map((c) => `- ${c.despues}`), ...respuestas.map((q) => `- Pregunta: ${q.pregunta}\n  Respuesta: ${q.r}`)];
  const fuenteAntes = (prev && prev.fuente_despues) || '';
  const fuenteDespues = datos.length ? `${fuenteAntes ? `${fuenteAntes.replace(/\s+$/, '')}\n\n` : `${FUENTE}. Datos confirmados por el equipo de Dos Búhos; si algo de aquí contradice otra fuente, esto es lo vigente.\n\n`}Al ${fecha(ahora)}:\n${datos.join('\n')}` : fuenteAntes;
  let fuenteId = (prev && prev.fuente_id) || '';
  if (nuevas !== instr) await chatbase(env, '', { metodo: 'PUT', cuerpo: { instructions: nuevas }, fetcher });
  if (datos.length) {
    if (fuenteId) await chatbase(env, `/sources/${encodeURIComponent(fuenteId)}`, { metodo: 'PUT', cuerpo: { name: FUENTE, content: fuenteDespues }, fetcher });
    else { const s = await chatbase(env, '/sources', { metodo: 'POST', cuerpo: { type: 'text', name: FUENTE, content: fuenteDespues }, fetcher }); fuenteId = String(s.id || s.sourceId || ''); }
  }
  await db.prepare("UPDATE tito_entrenamientos SET estado='aplicada', aplicados=?, instrucciones_antes=?, fuente_id=?, fuente_antes=?, fuente_despues=?, aplicado=?, aplicado_por=? WHERE id=?")
    .bind(JSON.stringify({ marcados: elegidos.map((c) => c.id), respuestas: respuestas.map((q) => ({ id: q.id, r: q.r })) }), instr, fuenteId, fuenteAntes, fuenteDespues, ahora, yo.nombre || yo.email || '', fila.id).run();
  return { ok: true, instrucciones: nuevas !== instr, datos: datos.length, cambios: elegidos.length };
}

export async function descartar(env, id, yo) {
  if (!puedeEntrenar(env, yo)) return { error: 'Solo Eric entrena a Tito.', status: 403 };
  const r = await env.DB.prepare("UPDATE tito_entrenamientos SET estado='descartada' WHERE id=? AND estado='propuesta'").bind(Number(id) || 0).run();
  return r.meta.changes ? { ok: true } : { error: 'Esa propuesta ya no está abierta.' };
}

/** The last applied training undone: Tito's instructions and Pulso's corrections as they were before it. */
export async function deshacer(env, id, yo, ahora, fetcher = fetch) {
  if (!puedeEntrenar(env, yo)) return { error: 'Solo Eric entrena a Tito.', status: 403 };
  const db = env.DB, ult = await db.prepare("SELECT * FROM tito_entrenamientos WHERE estado='aplicada' ORDER BY aplicado DESC LIMIT 1").first();
  if (!ult || ult.id !== Number(id)) return { error: 'Solo se deshace el último entrenamiento aplicado.' };
  const instr = await instrucciones(env, fetcher);
  if (ult.instrucciones_antes && instr !== ult.instrucciones_antes) await chatbase(env, '', { metodo: 'PUT', cuerpo: { instructions: ult.instrucciones_antes }, fetcher });
  if (ult.fuente_id && ult.fuente_antes !== ult.fuente_despues) await chatbase(env, `/sources/${encodeURIComponent(ult.fuente_id)}`, { metodo: 'PUT', cuerpo: { name: FUENTE, content: ult.fuente_antes || `${FUENTE}. Sin correcciones por ahora.` }, fetcher });
  await db.prepare("UPDATE tito_entrenamientos SET estado='deshecha', fuente_despues=? WHERE id=?").bind(ult.fuente_antes || '', ult.id).run();
  return { ok: true };
}

/** Every /tito/entrenar route; null for any other path. */
export async function api(request, env, { ruta, yo, ahora, fetcher = fetch }) {
  if (!ruta.startsWith('/tito/entrenar')) return null;
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  if (request.method === 'GET' && ruta === '/tito/entrenar') return json(await estado(env, yo, ahora));
  if (request.method !== 'POST') return null;
  if (!puedeEntrenar(env, yo)) return json({ error: 'Solo Eric entrena a Tito.' }, 403);
  const b = await request.json().catch(() => ({}));
  if (ruta === '/tito/entrenar/proponer') return flujo((av) => proponer(env, yo, ahora, fetcher, av));
  const r = ruta === '/tito/entrenar/aplicar' ? await aplicar(env, b, yo, ahora, fetcher).catch((e) => ({ error: String(e.message || e).slice(0, 300) }))
    : ruta === '/tito/entrenar/descartar' ? await descartar(env, b.id, yo)
      : ruta === '/tito/entrenar/deshacer' ? await deshacer(env, b.id, yo, ahora, fetcher).catch((e) => ({ error: String(e.message || e).slice(0, 300) })) : null;
  return r ? json(r, r.status || (r.error ? 400 : 200)) : null;
}
