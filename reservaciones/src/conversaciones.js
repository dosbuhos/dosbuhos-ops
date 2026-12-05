// Conversaciones: reads the bots' conversations, has Claude grade the finished ones, and answers the screen that shows
// how they are doing, what to fix in them and who the team should get back to.
//   sincronizarConversaciones(env, ahora)   cron: read new chats, grade a few, clear old transcripts
//   reporte(env, dias, ahora)               the screen's data for the last `dias` days
//   detalle(env, id)                        one conversation with its transcript and grade
import { leerChats, instruccionesTito } from './chatbase.js';
import { calificarLote, TIPOS } from './calificar.js';
import { fechaLocal } from './fechas.js';

const DIA = 86_400_000;
/** A conversation is graded once it has been quiet this long (people come back to a chat a few minutes later). */
export const QUIETA_MS = 45 * 60_000;
const GUARDAR_DIAS = 120, HISTORIA_DIAS = 90, POR_CORRIDA = 25, LOTE = 5;

const todos = async (db, sql, ...b) => (await db.prepare(sql).bind(...b).all()).results;
const uno = (db, sql, ...b) => db.prepare(sql).bind(...b).first();

/** Writes what was read. A conversation whose activity changed since its grade goes back in line to be graded again. */
export async function guardar(db, convs) {
  if (!convs.length) return 0;
  const stmts = convs.map((c) => db.prepare(`INSERT INTO conversaciones (id, canal, fuente, creada, actualizada, pais, mensajes, transcripcion, contacto, firma)
      VALUES (?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET fuente=excluded.fuente, actualizada=excluded.actualizada, pais=excluded.pais, mensajes=excluded.mensajes,
        transcripcion=excluded.transcripcion, contacto=CASE WHEN excluded.contacto <> '' THEN excluded.contacto ELSE conversaciones.contacto END, firma=excluded.firma,
        calificada=CASE WHEN conversaciones.firma = excluded.firma THEN conversaciones.calificada ELSE NULL END,
        intentos=CASE WHEN conversaciones.firma = excluded.firma THEN conversaciones.intentos ELSE 0 END`)
    .bind(c.id, c.canal, c.fuente, c.creada, c.actualizada, c.pais, c.mensajes, c.transcripcion, c.contacto, c.firma));
  await db.batch(stmts);
  return stmts.length;
}

/** Grades up to `max` finished conversations, oldest first, a few per call to Claude. */
export async function calificarPendientes(env, ahora, { max = POR_CORRIDA, datos = null, fetcher = fetch } = {}) {
  const cola = await todos(env.DB, `SELECT id, canal, fuente, transcripcion, contacto FROM conversaciones
    WHERE calificada IS NULL AND intentos < 3 AND transcripcion <> '' AND actualizada < ? ORDER BY actualizada DESC LIMIT ?`, ahora - QUIETA_MS, max);
  if (!cola.length) return { calificadas: 0 };
  const instrucciones = datos ?? (await instruccionesTito(env, fetcher));
  let calificadas = 0, error = '';
  for (let i = 0; i < cola.length; i += LOTE) {
    const lote = cola.slice(i, i + LOTE);
    try {
      const notas = await calificarLote(env, lote, instrucciones, fetcher);
      const hechas = new Set();
      await env.DB.batch(notas.map((n) => { hechas.add(lote[n.i].id); return env.DB.prepare(`UPDATE conversaciones SET calificada=?, puntaje=?, resuelta=?, resultado=?, tema=?, pregunta=?, resumen=?, problemas=?, seguimiento=?, motivo=?, nombre=?, quien=?, prioridad=? WHERE id=?`)
        .bind(ahora, n.puntaje, n.resuelta ? 1 : 0, n.resultado, n.tema, n.pregunta, n.resumen, JSON.stringify(n.problemas), n.seguimiento ? 1 : 0, n.motivo, n.nombre, n.quien, n.prioridad, lote[n.i].id); }));
      calificadas += hechas.size;
      const faltan = lote.filter((c) => !hechas.has(c.id));
      if (faltan.length) await env.DB.batch(faltan.map((c) => env.DB.prepare('UPDATE conversaciones SET intentos = intentos + 1 WHERE id=?').bind(c.id)));
    } catch (e) {
      error = String(e.message || e).slice(0, 200);
      await env.DB.batch(lote.map((c) => env.DB.prepare('UPDATE conversaciones SET intentos = intentos + 1 WHERE id=?').bind(c.id)));
      if (/ANTHROPIC_API_KEY|401|403/.test(error)) break;   // a missing or refused key will not fix itself in this run
    }
  }
  return { calificadas, ...(error ? { error } : {}) };
}

/** The cron's job: read what is new, grade a few, and clear transcripts and contacts past their keeping time. */
export async function sincronizarConversaciones(env, ahora, { fetcher = fetch, leer = true } = {}) {
  const db = env.DB, est = (await uno(db, "SELECT * FROM conv_sync WHERE canal='chat'")) || { historia: 0 };
  // Between hourly reads, runs only grade what is waiting (the backlog clears in a few hours, then this is a no-op).
  if (!leer) { const cal = await calificarPendientes(env, ahora, { fetcher }); if (cal.calificadas) await db.prepare("UPDATE conv_sync SET calificadas = calificadas + ? WHERE canal='chat'").bind(cal.calificadas).run(); return { ok: true, leidas: 0, ...cal }; }
  // First run reads the last 90 days; after that the last 3 days, which covers chats that kept going after they began.
  const desde = fechaLocal(ahora - (est.historia ? 3 : HISTORIA_DIAS) * DIA);
  const r = await leerChats(env, desde, { fetcher });
  const leidas = await guardar(db, r.conversaciones || []);
  const cal = r.ok || leidas ? await calificarPendientes(env, ahora, { fetcher }) : { calificadas: 0 };
  await db.prepare("UPDATE conversaciones SET transcripcion='', contacto='', nombre='' WHERE creada < ? AND transcripcion <> ''").bind(ahora - GUARDAR_DIAS * DIA).run();
  const error = r.ok ? cal.error || '' : r.error;
  await db.prepare(`UPDATE conv_sync SET historia = CASE WHEN ? THEN 1 ELSE historia END, last_run_at=?, last_ok_at = CASE WHEN ? THEN ? ELSE last_ok_at END, last_error=?, leidas=?, calificadas=? WHERE canal='chat'`)
    .bind(r.ok && r.completo ? 1 : 0, ahora, r.ok ? 1 : 0, ahora, error, leidas, cal.calificadas).run();
  return { ok: r.ok, leidas, calificadas: cal.calificadas, ...(error ? { error } : {}) };
}

const RANGO = { alta: 0, media: 1, baja: 2 };
const promedio = (xs) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);
const pctDe = (n, d) => (d ? Math.round((n / d) * 100) : null);
const lunes = (ms) => { const f = fechaLocal(ms), d = new Date(`${f}T12:00:00Z`), w = (d.getUTCDay() + 6) % 7; return new Date(d.getTime() - w * DIA).toISOString().slice(0, 10); };

/** Everything the screen shows for the last `dias` days, plus 12 weeks of trend. */
export async function reporte(env, dias, ahora) {
  const db = env.DB, desde = ahora - dias * DIA;
  const filas = await todos(db, `SELECT id, canal, fuente, creada, actualizada, mensajes, contacto, calificada, puntaje, resuelta, resultado, tema, pregunta, resumen, problemas, seguimiento, motivo, atendida, nombre, quien, prioridad
    FROM conversaciones WHERE creada >= ? ORDER BY creada DESC`, Math.min(desde, ahora - 84 * DIA));
  const periodo = filas.filter((f) => f.creada >= desde), cal = periodo.filter((f) => f.calificada && f.resultado !== 'fuera_de_tema');
  const est = (await uno(db, "SELECT * FROM conv_sync WHERE canal='chat'")) || {};
  const pendientes = (await uno(db, 'SELECT COUNT(*) AS n FROM conversaciones WHERE calificada IS NULL AND intentos < 3 AND transcripcion <> \'\''))?.n || 0;

  // Weekly trend: the score and the share resolved, so a fix to the bot shows up as a step.
  const semanas = new Map();
  for (const f of filas) if (f.calificada && f.resultado !== 'fuera_de_tema') { const k = lunes(f.creada), s = semanas.get(k) || []; s.push(f); semanas.set(k, s); }
  const tendencia = [];
  for (let i = 11; i >= 0; i--) { const k = lunes(ahora - i * 7 * DIA), s = semanas.get(k) || [];
    tendencia.push({ semana: k, n: s.length, puntaje: promedio(s.map((x) => x.puntaje)), resueltas: pctDe(s.filter((x) => x.resuelta).length, s.length) }); }

  // What to fix: problems grouped by kind, most frequent first, with the bot's words and the suggested change.
  const grupos = new Map(TIPOS.map((t) => [t, []]));
  for (const f of cal) for (const p of JSON.parse(f.problemas || '[]')) grupos.get(p.tipo)?.push({ id: f.id, fecha: fechaLocal(f.creada), fuente: f.fuente, tema: f.tema, cita: p.cita, arreglo: p.arreglo });
  const arreglos = [...grupos].filter(([, xs]) => xs.length).map(([tipo, xs]) => ({ tipo, n: xs.length, ejemplos: xs.slice(0, 4) })).sort((a, b) => b.n - a.n);

  const temas = new Map();
  for (const f of cal) { const t = temas.get(f.tema) || []; t.push(f); temas.set(f.tema, t); }
  const porFuente = new Map();
  for (const f of periodo) porFuente.set(f.fuente || 'Otro', (porFuente.get(f.fuente || 'Otro') || 0) + 1);

  const lista = (f) => ({ id: f.id, canal: f.canal, fuente: f.fuente, fecha: f.creada, mensajes: f.mensajes, puntaje: f.puntaje, resuelta: f.resuelta === null ? null : !!f.resuelta,
    resultado: f.resultado, tema: f.tema, pregunta: f.pregunta, nombre: f.nombre, seguimiento: !!f.seguimiento && !f.atendida, problemas: JSON.parse(f.problemas || '[]').length, calificada: !!f.calificada });
  return {
    dias, desde: fechaLocal(desde), hasta: fechaLocal(ahora),
    estado: { ultima: est.last_ok_at || null, intento: est.last_run_at || null, error: est.last_error || '', pendientes, historia: !!est.historia },
    resumen: { total: periodo.length, calificadas: cal.length, puntaje: promedio(cal.map((f) => f.puntaje)), resueltas: pctDe(cal.filter((f) => f.resuelta).length, cal.length),
      conProblemas: pctDe(cal.filter((f) => f.problemas !== '[]').length, cal.length), malas: cal.filter((f) => f.puntaje <= 2).length,
      seguimiento: periodo.filter((f) => f.seguimiento && !f.atendida).length },
    fuentes: [...porFuente].map(([fuente, n]) => ({ fuente, n })).sort((a, b) => b.n - a.n),
    temas: [...temas].map(([tema, xs]) => ({ tema, n: xs.length, puntaje: promedio(xs.map((x) => x.puntaje)), resueltas: pctDe(xs.filter((x) => x.resuelta).length, xs.length) })).sort((a, b) => b.n - a.n),
    tendencia, arreglos,
    // Follow-ups: the team's queue, most urgent first, then newest.
    seguimiento: periodo.filter((f) => f.seguimiento && !f.atendida)
      .sort((a, b) => (RANGO[a.prioridad] ?? 1) - (RANGO[b.prioridad] ?? 1) || b.actualizada - a.actualizada)
      .map((f) => ({ id: f.id, fuente: f.fuente, fecha: f.actualizada, nombre: f.nombre, quien: f.quien, prioridad: f.prioridad || 'media', pregunta: f.pregunta, resumen: f.resumen, motivo: f.motivo, contacto: f.contacto, puntaje: f.puntaje })),
    conversaciones: periodo.slice(0, 80).map(lista),
  };
}

export async function detalle(env, id) {
  const f = await uno(env.DB, 'SELECT * FROM conversaciones WHERE id=?', id);
  if (!f) return null;
  return { id: f.id, canal: f.canal, fuente: f.fuente, fecha: f.creada, actualizada: f.actualizada, pais: f.pais, contacto: f.contacto,
    mensajes: f.transcripcion ? JSON.parse(f.transcripcion) : [], borrada: !f.transcripcion,
    calificada: !!f.calificada, puntaje: f.puntaje, resuelta: f.resuelta === null ? null : !!f.resuelta, resultado: f.resultado, tema: f.tema,
    pregunta: f.pregunta, resumen: f.resumen, problemas: JSON.parse(f.problemas || '[]'), seguimiento: !!f.seguimiento, motivo: f.motivo, atendida: f.atendida, nombre: f.nombre, quien: f.quien, prioridad: f.prioridad };
}

export async function marcarAtendida(env, id, ahora, si = true) {
  const r = await env.DB.prepare('UPDATE conversaciones SET atendida=? WHERE id=?').bind(si ? ahora : null, id).run();
  return r.meta.changes > 0;
}
