// Reseñas: the winery's public reviews (Google first), read by Claude the way Conversaciones reads Tito's chats.
//   importar(env, lote, ahora)         upsert reviews from any source (the Business Profile API, or a copy read from Maps)
//   analizarPendientes(env, ahora)     Claude reads what is new or changed: themes, tone, staff named, where they came from,
//                                      the occasion, and a reply in our voice for reviews still without one
//   reporte(env, rango, ahora)         the screen: rating over time, what we do well and badly, staff, origins, the queue
//   marcar(env, id, {...})             the team's handling: replied, ignore, a note
// Reviews are public text. Nothing here looks a reviewer up anywhere else.
import { secreto } from './chatbase.js';
import { COMENSALES_DESDE } from './ventas.js';
import { comensalesSql } from './comensales.js';

const DIA = 86_400_000;
export const TEMAS_R = ['comida', 'vino', 'servicio', 'visita', 'lugar', 'ambiente', 'precio', 'espera', 'organizacion', 'eventos', 'instalaciones'];
export const OCASIONES = ['cumpleanos', 'aniversario', 'despedida', 'boda', 'luna_de_miel', 'negocios', 'celebracion', 'paseo', ''];
export const GRUPOS = ['pareja', 'familia', 'amigos', 'grupo', 'solo', 'ninos', ''];
const SENT = ['positivo', 'mixto', 'negativo'];
const LOTE = 10, POR_CORRIDA = 60;

// ---------- Dates: Google shows "hace 2 meses"; the API gives the exact time ----------
/** Epoch ms from Google's relative date ("3 weeks ago", "Edited a year ago", "hace 2 meses"). Middle of the window. */
export function fechaRelativa(txt, ahora) {
  const t = String(txt || '').toLowerCase().replace(/^(edited|editado|editada)\s+/, '').trim();
  const m = /(\d+|an?|un|una)\s+(minute|hour|day|week|month|year|minuto|hora|d[ií]a|semana|mes|año|ano)/.exec(t);
  if (!m) return ahora;
  const n = /^\d+$/.test(m[1]) ? Number(m[1]) : 1;
  const u = m[2].startsWith('min') ? 60_000 : m[2].startsWith('h') ? 3_600_000 : /^d/.test(m[2]) ? DIA : /^(week|semana)/.test(m[2]) ? 7 * DIA : /^(month|mes)/.test(m[2]) ? 30.4 * DIA : 365 * DIA;
  return Math.round(ahora - n * u);
}

// ---------- Import ----------
const corta = (s, n) => String(s ?? '').trim().slice(0, n);
/** lote: { fuente, promedio, total, liga, resenas: [{ id, autor, autorInfo, estrellas, texto, cuando | fecha, respuesta, respuestaCuando | respuestaFecha, extras }] } */
export async function importar(env, lote, ahora) {
  const fuente = ['google', 'tripadvisor', 'opentable'].includes(lote.fuente) ? lote.fuente : 'google', pre = fuente[0];
  const filas = (Array.isArray(lote.resenas) ? lote.resenas : []).filter((r) => r && r.id && Number(r.estrellas) >= 1 && Number(r.estrellas) <= 5).slice(0, 3000);
  const db = env.DB, stmts = [];
  for (const r of filas) {
    const exacta = Number.isFinite(r.fecha) ? 1 : 0, fecha = exacta ? Number(r.fecha) : fechaRelativa(r.cuando, ahora);
    const rf = Number.isFinite(r.respuestaFecha) ? Number(r.respuestaFecha) : r.respuesta ? fechaRelativa(r.respuestaCuando, ahora) : null;
    const texto = corta(r.texto, 6000), respuesta = corta(r.respuesta, 4000), firma = `${texto.length}|${r.estrellas}|${respuesta.length}`;
    stmts.push(db.prepare(`INSERT INTO resenas (id, fuente, autor, autor_info, estrellas, texto, fecha, fecha_exacta, respuesta, respuesta_fecha, extras, muestra, vista, actualizada, firma)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET autor=excluded.autor, autor_info=excluded.autor_info, estrellas=excluded.estrellas, texto=excluded.texto,
        fecha=CASE WHEN excluded.fecha_exacta=1 OR resenas.fecha_exacta=0 AND excluded.fecha < resenas.fecha - 45*86400000 THEN excluded.fecha ELSE resenas.fecha END,
        fecha_exacta=MAX(resenas.fecha_exacta, excluded.fecha_exacta), respuesta=excluded.respuesta,
        respuesta_fecha=CASE WHEN excluded.respuesta = '' THEN NULL WHEN resenas.respuesta = '' THEN excluded.respuesta_fecha ELSE COALESCE(resenas.respuesta_fecha, excluded.respuesta_fecha) END,
        extras=excluded.extras, actualizada=excluded.actualizada, firma=excluded.firma,
        analizada=CASE WHEN resenas.firma = excluded.firma THEN resenas.analizada ELSE NULL END, intentos=CASE WHEN resenas.firma = excluded.firma THEN resenas.intentos ELSE 0 END,
        estado=CASE WHEN excluded.respuesta <> '' AND resenas.estado = '' THEN 'respondida' ELSE resenas.estado END`)
      .bind(`${pre}:${corta(r.id, 200)}`, fuente, corta(r.autor, 120), corta(r.autorInfo, 120), Number(r.estrellas), texto, fecha, exacta, respuesta, rf,
        JSON.stringify(r.extras && typeof r.extras === 'object' ? r.extras : {}), r.muestra ? 1 : 0, ahora, ahora, firma));
  }
  for (let i = 0; i < stmts.length; i += 50) await db.batch(stmts.slice(i, i + 50));
  // A review that arrives already answered on Google counts as replied.
  await db.prepare("UPDATE resenas SET estado='respondida', estado_por='Google', estado_en=COALESCE(respuesta_fecha, actualizada) WHERE respuesta <> '' AND estado = ''").run();
  if (Number.isFinite(lote.promedio) || Number.isFinite(lote.total)) {
    await db.prepare(`INSERT INTO resenas_fuentes (fuente, promedio, total, liga, ultima, error) VALUES (?,?,?,?,?,'')
      ON CONFLICT(fuente) DO UPDATE SET promedio=excluded.promedio, total=excluded.total, liga=CASE WHEN excluded.liga <> '' THEN excluded.liga ELSE resenas_fuentes.liga END, ultima=excluded.ultima, error=''`)
      .bind(fuente, Number.isFinite(lote.promedio) ? lote.promedio : null, Number.isFinite(lote.total) ? lote.total : null, corta(lote.liga, 500), ahora).run();
  }
  return { ok: true, recibidas: filas.length };
}

// ---------- Reading each review with Claude ----------
const SISTEMA = (personal) => `Lees reseñas públicas de Bodega Dos Búhos, viñedo y bodega orgánica en San Miguel de Allende con restaurante, visitas guiadas, catas, picnic, petanca, capilla y eventos. Sacas lo que el equipo necesita saber, sin inventar nada que la reseña no diga.
Para cada reseña entrega:
- idioma: código de dos letras (es, en, fr...).
- sentimiento: positivo, mixto o negativo.
- resumen: una línea en español, concreta.
- temas: cada tema que la reseña menciona, con tono pos o neg y una cita textual corta (máximo 12 palabras, en el idioma original). Temas: comida (platillos, cocina), vino (los vinos, la cata como vino), servicio (meseros, atención, trato), visita (recorrido, tour, cata guiada, guía), lugar (viñedo, vistas, jardín, capilla, arquitectura), ambiente (tranquilidad, música, vibra), precio (caro, buen valor), espera (tiempos, lentitud), organizacion (reservas, horarios, cobro, comunicación, acceso), eventos (bodas, fiestas, grupos), instalaciones (baños, estacionamiento, camino, accesibilidad). No repitas un tema.
- personal: personas del equipo nombradas, con tono y cita corta. Usa el nombre como aparece. Equipo conocido: ${personal}. Ojo: Diana es la guía de visitas y catas; Diane Maycotte, a quien a veces también le dicen Diana, es la dueña y enóloga. Si la reseña habla de la dueña, la enóloga, la fundadora o la familia, escribe "Diane"; si habla del recorrido, la cata o la guía, escribe "Diana". Incluye también nombres que no estén en la lista si claramente son del equipo. No incluyas a los propios clientes.
- origen: de dónde viene quien escribe SOLO si la reseña lo dice ("venimos de Monterrey", "visiting from Texas"); si no, vacío. pais: el país de ese origen, en español; vacío si no se sabe. Nunca adivines por el idioma o el nombre.
- ocasion: cumpleanos, aniversario, despedida, boda, luna_de_miel, negocios, celebracion, paseo, o vacío si no se dice.
- grupo: pareja, familia, amigos, grupo, solo, ninos (si vinieron con niños), o vacío si no se dice.
- prioridad: solo si la reseña NO tiene respuesta del dueño. alta = 1 o 2 estrellas o una queja concreta; media = 3 estrellas o algo que hay que aclarar; baja = el resto. Vacío si ya tiene respuesta.
- borrador: solo si NO tiene respuesta del dueño. Respuesta pública en el idioma de la reseña, en la voz de Dos Búhos: cálida, breve (2 a 4 frases), con el nombre de pila de la persona, algo específico de lo que contó, y si nombró a alguien del equipo, decir que le pasamos sus palabras. Ante una queja: agradecer, reconocer lo concreto sin excusas ni discutir, decir qué vamos a revisar e invitar a escribirnos a reservaciones@dosbuhos.com o por WhatsApp al +52 415 124 7583. Sin firmas, sin guiones largos, sin frases de plantilla.
Entrega todo con la herramienta guardar_resenas, una sola vez, con el mismo "i" de cada reseña.`;
const tono = { type: 'string', enum: ['pos', 'neg'] };
const HERRAMIENTA = { name: 'guardar_resenas', description: 'Guarda lo que se leyó en cada reseña.', input_schema: { type: 'object', required: ['resenas'], properties: { resenas: { type: 'array', items: { type: 'object',
  required: ['i', 'sentimiento', 'resumen', 'temas'], properties: { i: { type: 'integer' }, idioma: { type: 'string' }, sentimiento: { type: 'string', enum: SENT }, resumen: { type: 'string' },
    temas: { type: 'array', items: { type: 'object', required: ['tema', 'tono'], properties: { tema: { type: 'string', enum: TEMAS_R }, tono, cita: { type: 'string' } } } },
    personal: { type: 'array', items: { type: 'object', required: ['nombre', 'tono'], properties: { nombre: { type: 'string' }, tono, cita: { type: 'string' } } } },
    origen: { type: 'string' }, pais: { type: 'string' }, ocasion: { type: 'string' }, grupo: { type: 'string' }, prioridad: { type: 'string' }, borrador: { type: 'string' } } } } } } };

export function leerAnalisis(j) {
  const uso = (j.content || []).find((c) => c.type === 'tool_use');
  let lista = uso && Array.isArray(uso.input?.resenas) ? uso.input.resenas : null;
  if (!lista) { const t = (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join(''), a = t.indexOf('['), b = t.lastIndexOf(']'); try { lista = a >= 0 && b > a ? JSON.parse(t.slice(a, b + 1)) : []; } catch { lista = []; } }
  const tn = (x) => (x === 'neg' ? 'neg' : 'pos');
  return lista.filter((x) => x && Number.isInteger(x.i)).map((x) => {
    const vistos = new Set();
    return { i: x.i, idioma: corta(x.idioma, 5).toLowerCase(), sentimiento: SENT.includes(x.sentimiento) ? x.sentimiento : 'positivo', resumen: corta(x.resumen, 300),
      temas: (Array.isArray(x.temas) ? x.temas : []).filter((t) => TEMAS_R.includes(t?.tema) && !vistos.has(t.tema) && vistos.add(t.tema)).map((t) => ({ tema: t.tema, tono: tn(t.tono), cita: corta(t.cita, 160) })),
      personal: (Array.isArray(x.personal) ? x.personal : []).filter((p) => p?.nombre).slice(0, 6).map((p) => ({ nombre: corta(p.nombre, 60), tono: tn(p.tono), cita: corta(p.cita, 160) })),
      origen: corta(x.origen, 80), pais: corta(x.pais, 40), ocasion: OCASIONES.includes(x.ocasion) ? x.ocasion : '', grupo: GRUPOS.includes(x.grupo) ? x.grupo : '',
      prioridad: ['alta', 'media', 'baja'].includes(x.prioridad) ? x.prioridad : '', borrador: corta(x.borrador, 1500) };
  });
}

async function llamarClaude(env, sistema, texto, fetcher) {
  const key = await secreto(env.ANTHROPIC_API_KEY);
  if (!key) throw new Error('Falta ANTHROPIC_API_KEY.');
  const r = await fetcher('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: env.AI_MODEL || 'claude-sonnet-5-5', max_tokens: 8000, system: sistema, thinking: { type: 'between_tools' }, tools: [HERRAMIENTA], messages: [{ role: 'user', content: texto }] }) });
  if (!r.ok) throw new Error(`Claude ${r.status}: ${(await r.text()).slice(0, 160)}`);
  return r.json();
}

const listaPersonal = async (db) => (await db.prepare('SELECT nombre, rol, alias FROM personal WHERE activo=1 ORDER BY nombre').all()).results || [];
const textoPersonal = (ps) => ps.map((p) => `${p.nombre} (${p.rol})`).join(', ') || 'sin lista';

/** Reviews with only stars need no reading: their tone is the stars. */
const deEstrellas = (n) => (n >= 4 ? 'positivo' : n === 3 ? 'mixto' : 'negativo');

export async function analizarPendientes(env, ahora, { fetcher = fetch, max = POR_CORRIDA } = {}) {
  const db = env.DB;
  // What was read in a text that is no longer there goes with it (themes, staff, origin, the occasion).
  await db.prepare(`UPDATE resenas SET analizada=?, sentimiento=CASE WHEN estrellas >= 4 THEN 'positivo' WHEN estrellas = 3 THEN 'mixto' ELSE 'negativo' END,
    prioridad=CASE WHEN respuesta = '' AND estado = '' THEN CASE WHEN estrellas <= 2 THEN 'alta' WHEN estrellas = 3 THEN 'media' ELSE 'baja' END ELSE '' END,
    idioma='', resumen='', temas='[]', personal='[]', origen='', pais='', ocasion='', grupo=''
    WHERE analizada IS NULL AND texto = ''`).bind(ahora).run();
  const cola = (await db.prepare('SELECT id, autor, estrellas, texto, respuesta FROM resenas WHERE analizada IS NULL AND intentos < 3 ORDER BY fecha DESC LIMIT ?').bind(max).all()).results || [];
  if (!cola.length) return { ok: true, analizadas: 0 };
  const sistema = SISTEMA(textoPersonal(await listaPersonal(db)));
  let analizadas = 0, error = '';
  // Batches of ten, three at a time: a scheduled run stays short and well inside its time limit.
  const lotes = []; for (let i = 0; i < cola.length; i += LOTE) lotes.push(cola.slice(i, i + LOTE));
  const uno = async (lote) => {
    const texto = lote.map((r, k) => `### Reseña ${k} · ${r.estrellas} estrellas · de ${r.autor || 'anónimo'}${r.respuesta ? ' · YA TIENE RESPUESTA DEL DUEÑO' : ' · SIN RESPUESTA'}\n${r.texto.slice(0, 3000)}`).join('\n\n');
    try {
      const notas = leerAnalisis(await llamarClaude(env, sistema, texto, fetcher)).filter((n) => lote[n.i]), hechas = new Set();
      if (notas.length) await db.batch(notas.map((n) => { const r = lote[n.i]; hechas.add(r.id);
        return db.prepare(`UPDATE resenas SET analizada=?, idioma=?, sentimiento=?, resumen=?, temas=?, personal=?, origen=?, pais=?, ocasion=?, grupo=?, borrador=?, prioridad=? WHERE id=?`)
          .bind(ahora, n.idioma, n.sentimiento, n.resumen, JSON.stringify(n.temas), JSON.stringify(n.personal), n.origen, n.pais, n.ocasion, n.grupo, r.respuesta ? '' : n.borrador, r.respuesta ? '' : (n.prioridad || (r.estrellas <= 2 ? 'alta' : r.estrellas === 3 ? 'media' : 'baja')), r.id); }));
      analizadas += hechas.size;
      const faltan = lote.filter((r) => !hechas.has(r.id));
      if (faltan.length) await db.batch(faltan.map((r) => db.prepare('UPDATE resenas SET intentos = intentos + 1 WHERE id=?').bind(r.id)));
    } catch (e) { error = String(e.message || e).slice(0, 200); await db.batch(lote.map((r) => db.prepare('UPDATE resenas SET intentos = intentos + 1 WHERE id=?').bind(r.id))); }
  };
  for (let i = 0; i < lotes.length; i += 3) await Promise.all(lotes.slice(i, i + 3).map(uno));
  return { ok: !error, analizadas, faltan: Math.max(0, cola.length - analizadas), ...(error ? { error } : {}) };
}

/** A new suggested reply for one review (another tone, or after the team edited the facts in the note). */
export async function nuevoBorrador(env, id, { tono: estilo = '' } = {}, fetcher = fetch) {
  const r = await env.DB.prepare('SELECT * FROM resenas WHERE id=?').bind(id).first();
  if (!r) return null;
  const pedido = estilo === 'breve' ? 'Hazla de una o dos frases.' : estilo === 'detalle' ? 'Hazla un poco más personal y detallada (4 a 5 frases).' : 'Hazla distinta a la anterior.';
  const sistema = `${SISTEMA(textoPersonal(await listaPersonal(env.DB)))}\nAhora solo necesitamos el borrador de respuesta de esta reseña. ${pedido}${r.nota ? ` Nota del equipo para tomar en cuenta: ${r.nota}` : ''}`;
  const n = leerAnalisis(await llamarClaude(env, sistema, `### Reseña 0 · ${r.estrellas} estrellas · de ${r.autor || 'anónimo'} · SIN RESPUESTA\n${r.texto || '(solo estrellas, sin texto)'}`, fetcher))[0];
  if (!n?.borrador) return null;
  await env.DB.prepare('UPDATE resenas SET borrador=? WHERE id=?').bind(n.borrador, id).run();
  return n.borrador;
}

// ---------- The team's handling ----------
export async function marcar(env, id, { estado, nota, borrador, quien }, ahora) {
  if (estado != null && !['', 'respondida', 'ignorar'].includes(estado)) return false;
  const sets = [], binds = [];
  if (estado != null) { sets.push('estado=?', 'estado_por=?', 'estado_en=?'); binds.push(estado, estado ? corta(quien, 80) : '', estado ? ahora : null); }
  if (nota != null) { sets.push('nota=?'); binds.push(corta(nota, 600)); }
  if (borrador != null) { sets.push('borrador=?'); binds.push(corta(borrador, 1500)); }
  if (!sets.length) return false;
  const r = await env.DB.prepare(`UPDATE resenas SET ${sets.join(', ')} WHERE id=?`).bind(...binds, id).run();
  return r.meta.changes > 0;
}
export async function guardarPersonal(env, { nombre, rol, alias, activo }) {
  const n = corta(nombre, 60);
  if (!n) return false;
  const al = (Array.isArray(alias) ? alias : String(alias || '').split(',')).map((a) => corta(a, 40).toLowerCase()).filter(Boolean).slice(0, 12);
  await env.DB.prepare(`INSERT INTO personal (nombre, rol, alias, activo) VALUES (?,?,?,?) ON CONFLICT(nombre) DO UPDATE SET rol=excluded.rol, alias=excluded.alias, activo=excluded.activo`)
    .bind(n, corta(rol, 60), JSON.stringify(al), activo === false ? 0 : 1).run();
  return true;
}

// ---------- The screen ----------
const sinAcento = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
/** The roster name a written name belongs to, or the written name itself (title case) when it is not on the roster. */
export function quienEs(nombre, roster) {
  let n = sinAcento(nombre);
  for (let k = 0; k < 3; k++) n = n.replace(/^(el|la|nuestro|nuestra|mesero|mesera|chef|sommelier|guia|our|the|server|waiter|waitress|guide)\s+/, '');
  const primero = n.split(/\s+/)[0];
  for (const p of roster) {
    const todos = [sinAcento(p.nombre), ...JSON.parse(p.alias || '[]').map(sinAcento)];
    if (todos.includes(n) || todos.includes(primero) || todos.some((a) => a.split(/\s+/)[0] === primero && primero.length > 2)) return { nombre: p.nombre, rol: p.rol, conocido: true };
  }
  const t = String(nombre || '').trim().split(/\s+/)[0] || '';
  return { nombre: t.charAt(0).toUpperCase() + t.slice(1).toLowerCase(), rol: '', conocido: false };
}

const promedio = (xs) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100) / 100 : null);
const mesDe = (ms) => new Date(ms - 6 * 3_600_000).toISOString().slice(0, 7);
export const RANGOS = { '90': 90, '365': 365, 'todo': 0 };

export async function reporte(env, rango, ahora) {
  const db = env.DB, dias = RANGOS[rango] ?? 365, desde = dias ? ahora - dias * DIA : 0;
  const fuentes = (await db.prepare('SELECT * FROM resenas_fuentes').all()).results || [];
  const todas = ((await db.prepare('SELECT * FROM resenas ORDER BY fecha DESC').all()).results || []);
  const muestra = todas.some((r) => r.muestra) && !todas.some((r) => !r.muestra);
  const base = todas.filter((r) => !!r.muestra === muestra);
  const periodo = base.filter((r) => r.fecha >= desde), roster = await listaPersonal(db);
  const anteriores = dias ? base.filter((r) => r.fecha >= desde - dias * DIA && r.fecha < desde) : [];
  const leidas = periodo.filter((r) => r.analizada);
  const temasDe = (r) => JSON.parse(r.temas || '[]'), personalDe = (r) => JSON.parse(r.personal || '[]');

  // What we do well and badly: mentions per theme, the share that was positive, and the best quote each way.
  const temas = TEMAS_R.map((t) => {
    const con = leidas.map((r) => ({ r, x: temasDe(r).find((y) => y.tema === t) })).filter((y) => y.x);
    const pos = con.filter((y) => y.x.tono === 'pos'), neg = con.filter((y) => y.x.tono === 'neg');
    const cita = (ys) => ys.filter((y) => y.x.cita).slice(0, 4).map((y) => ({ id: y.r.id, cita: y.x.cita, estrellas: y.r.estrellas, autor: y.r.autor, fecha: y.r.fecha }));
    return { tema: t, menciones: con.length, pos: pos.length, neg: neg.length, pctPos: con.length ? Math.round((pos.length / con.length) * 100) : null, elogios: cita(pos), quejas: cita(neg) };
  }).filter((t) => t.menciones).sort((a, b) => b.menciones - a.menciones);

  // Staff named in reviews, matched to the roster.
  const gente = new Map();
  for (const r of leidas) for (const p of personalDe(r)) {
    const q = quienEs(p.nombre, roster), g = gente.get(q.nombre) || { nombre: q.nombre, rol: q.rol, conocido: q.conocido, menciones: 0, pos: 0, neg: 0, estrellas: [], citas: [], ultima: 0 };
    g.menciones++; g[p.tono === 'neg' ? 'neg' : 'pos']++; g.estrellas.push(r.estrellas); g.ultima = Math.max(g.ultima, r.fecha);
    if (p.cita && g.citas.length < 6) g.citas.push({ id: r.id, cita: p.cita, tono: p.tono, estrellas: r.estrellas, autor: r.autor, fecha: r.fecha });
    gente.set(q.nombre, g);
  }
  const personal = [...gente.values()].map((g) => ({ ...g, estrellas: promedio(g.estrellas) })).sort((a, b) => b.menciones - a.menciones);

  // Who they are: where they came from (only when said), language, occasion, who they came with.
  const cuenta = (xs) => { const m = new Map(); for (const x of xs) if (x) m.set(x, (m.get(x) || 0) + 1); return [...m].map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n); };
  const quienes = { paises: cuenta(leidas.map((r) => r.pais)), origenes: cuenta(leidas.map((r) => r.origen)).slice(0, 15), idiomas: cuenta(leidas.map((r) => r.idioma)),
    ocasiones: cuenta(leidas.map((r) => r.ocasion)), grupos: cuenta(leidas.map((r) => r.grupo)), conOrigen: leidas.filter((r) => r.pais || r.origen).length, leidas: leidas.length };

  // Rating over time: the last 12 months month by month; before that, year by year (Google's dates get coarser).
  const meses = []; for (let k = 11; k >= 0; k--) { const d = new Date(ahora - 6 * 3_600_000); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - k); meses.push(d.toISOString().slice(0, 7)); }
  // altas (4 and 5 stars) and bajas (1 to 3) are the two parts of each month's bar on the screen
  const porMes = meses.map((m) => { const xs = base.filter((r) => mesDe(r.fecha) === m); return { mes: m, n: xs.length, promedio: promedio(xs.map((r) => r.estrellas)), negativas: xs.filter((r) => r.estrellas <= 2).length, altas: xs.filter((r) => r.estrellas >= 4).length, bajas: xs.filter((r) => r.estrellas <= 3).length }; });
  const anios = [...new Set(base.map((r) => mesDe(r.fecha).slice(0, 4)))].sort();
  const porAnio = anios.map((a) => { const xs = base.filter((r) => mesDe(r.fecha).startsWith(a)); return { anio: a, n: xs.length, promedio: promedio(xs.map((r) => r.estrellas)) }; });

  // Next to the restaurant's guests: reviews per 1,000 guests, month by month (from the point of sale in the growth database).
  // Parrot's guest counts are trusted from COMENSALES_DESDE on (src/ventas.js): a month after Parrot began and before
  // then has no guest count, so it shows no rate rather than a rate several times too high.
  let comensales = [];
  if (env.GROWTH) {
    const ini = `${meses[0]}-01`;
    const [h, p, p0] = await Promise.all([
      env.GROWTH.prepare("SELECT substr(local_date,1,7) AS m, SUM(guests) AS g, SUM(net_minor) AS v FROM pos_daily_history WHERE local_date >= ? GROUP BY m").bind(ini).all().catch(() => ({ results: [] })),
      env.GROWTH.prepare(`SELECT substr(local_date,1,7) AS m, SUM(CASE WHEN order_type='DINE_IN' THEN ${comensalesSql()} ELSE 0 END) AS g, SUM(total_minor - taxes_minor) AS v FROM pos_orders WHERE status='FINISHED' AND local_date >= ? GROUP BY m`).bind(ini).all().catch(() => ({ results: [] })),
      env.GROWTH.prepare("SELECT MIN(local_date) AS d FROM pos_orders WHERE status='FINISHED'").first().catch(() => null),
    ]);
    const g = new Map(), v = new Map(), parrot0 = p0 && p0.d ? p0.d.slice(0, 7) : null;
    const fiable = (m) => !parrot0 || m < parrot0 || m >= COMENSALES_DESDE.slice(0, 7);
    for (const x of [...(h.results || []), ...(p.results || [])]) { g.set(x.m, (g.get(x.m) || 0) + (Number(x.g) || 0)); v.set(x.m, (v.get(x.m) || 0) + (Number(x.v) || 0)); }
    comensales = porMes.map((x) => { const n = fiable(x.mes) ? g.get(x.mes) || null : null; return { mes: x.mes, resenas: x.n, comensales: n, venta: v.get(x.mes) || null, porMil: n ? Math.round((x.n / n) * 10000) / 10 : null }; });
  }

  // The queue: reviews without a reply, worst first; and every review for browsing.
  const rango_ = { alta: 0, media: 1, baja: 2, '': 3 };
  const tarjeta = (r) => ({ id: r.id, fuente: r.fuente, autor: r.autor, autorInfo: r.autor_info, estrellas: r.estrellas, texto: r.texto, fecha: r.fecha, exacta: !!r.fecha_exacta,
    respuesta: r.respuesta, respuestaFecha: r.respuesta_fecha, idioma: r.idioma, sentimiento: r.sentimiento, resumen: r.resumen, temas: temasDe(r),
    personal: personalDe(r).map((p) => ({ ...p, ...quienEs(p.nombre, roster), escrito: p.nombre })), origen: r.origen, pais: r.pais, ocasion: r.ocasion, grupo: r.grupo,
    borrador: r.borrador, prioridad: r.prioridad, estado: r.estado, estadoPor: r.estado_por, estadoEn: r.estado_en, nota: r.nota, leida: !!r.analizada });
  const porResponder = base.filter((r) => !r.respuesta && r.estado === '').sort((a, b) => (rango_[a.prioridad] ?? 3) - (rango_[b.prioridad] ?? 3) || b.fecha - a.fecha);
  const conRespuesta = periodo.filter((r) => r.respuesta), tiempos = conRespuesta.filter((r) => r.respuesta_fecha && r.fecha_exacta).map((r) => r.respuesta_fecha - r.fecha);
  const g = fuentes.find((f) => f.fuente === 'google') || {};
  const distribucion = [5, 4, 3, 2, 1].map((e) => ({ estrellas: e, n: periodo.filter((r) => r.estrellas === e).length }));

  return {
    rango: dias ? String(dias) : 'todo', muestra, conectado: { google: !!g.ultima }, fuentes, hoy: new Date(ahora - 6 * 3_600_000).toISOString().slice(0, 10),
    resumen: {
      promedioGoogle: g.promedio ?? null, totalGoogle: g.total ?? null, actualizadoGoogle: g.ultima ?? null,
      n: periodo.length, promedio: promedio(periodo.map((r) => r.estrellas)), antes: anteriores.length ? { n: anteriores.length, promedio: promedio(anteriores.map((r) => r.estrellas)) } : null,
      conTexto: periodo.filter((r) => r.texto).length, leidas: leidas.length, porLeer: base.filter((r) => !r.analizada).length,
      respondidas: periodo.length ? Math.round((periodo.filter((r) => r.respuesta || r.estado === 'respondida').length / periodo.length) * 100) : null,
      respuestaMediana: tiempos.length ? tiempos.sort((a, b) => a - b)[Math.floor(tiempos.length / 2)] : null,
      porResponder: porResponder.length, alertas: porResponder.filter((r) => r.estrellas <= 2).length,
      positivas: periodo.filter((r) => r.estrellas >= 4).length, negativas: periodo.filter((r) => r.estrellas <= 2).length,
    },
    distribucion, temas, personal, quienes, porMes, porAnio, comensales,
    porResponder: porResponder.slice(0, 60).map(tarjeta),
    resenas: periodo.slice(0, 400).map(tarjeta),
    roster: roster.map((p) => ({ nombre: p.nombre, rol: p.rol, alias: JSON.parse(p.alias || '[]') })),
  };
}

// ---------- One-time import link (for reading the reviews from Google Maps in an admin's browser) ----------
const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function firma(env, texto) {
  const clave = env.HUB_SECRET || (env.ENVIRONMENT === 'dev' ? 'dev-local' : '');
  if (!clave) throw new Error('Sin secreto');
  const k = await crypto.subtle.importKey('raw', enc.encode(`resenas:${clave}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', k, enc.encode(texto))).slice(0, 22);
}
export async function tokenImportar(env, ahora) { const exp = Math.floor((ahora + 30 * 60_000) / 1000).toString(36); return `${exp}.${await firma(env, exp)}`; }
export async function tokenValido(env, t, ahora) { const [exp, f] = String(t || '').split('.'); return !!exp && f === await firma(env, exp) && parseInt(exp, 36) * 1000 >= ahora; }
