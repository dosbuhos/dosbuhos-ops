// Conversaciones: reads the bots' conversations, has Claude grade the finished ones, and answers the screen that shows
// how they are doing, what to fix in them and who the team should get back to.
//   sincronizarConversaciones(env, ahora)   cron: read new chats, grade a few, clear old transcripts
//   reporte(env, dias, ahora)               the screen's data for the last `dias` days
//   detalle(env, id)                        one conversation with its transcript and grade
import { leerChats, instruccionesTito } from './chatbase.js';
import { calificarLote, TIPOS, AREAS } from './calificar.js';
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
    WHERE calificada IS NULL AND intentos < 3 AND transcripcion <> '' AND canal <> 'correo' AND actualizada < ? ORDER BY actualizada DESC LIMIT ?`, ahora - QUIETA_MS, max);
  if (!cola.length) return { calificadas: 0 };
  const instrucciones = datos ?? (await instruccionesTito(env, fetcher));
  let calificadas = 0, error = '';
  for (let i = 0; i < cola.length; i += LOTE) {
    const lote = cola.slice(i, i + LOTE);
    try {
      const notas = await calificarLote(env, lote, instrucciones, fetcher);
      const hechas = new Set();
      await env.DB.batch(notas.map((n) => { hechas.add(lote[n.i].id); return env.DB.prepare(`UPDATE conversaciones SET calificada=?, puntaje=?, resuelta=?, resultado=?, tema=?, pregunta=?, resumen=?, problemas=?, seguimiento=?, motivo=?, nombre=?, quien=?, prioridad=CASE WHEN prioridad_fija=1 THEN prioridad ELSE ? END, area=CASE WHEN area_fija=1 THEN area ELSE ? END, valor=CASE WHEN valor_fijo=1 THEN valor ELSE NULL END, valor_intentos=0 WHERE id=?`)
        .bind(ahora, n.puntaje, n.resuelta ? 1 : 0, n.resultado, n.tema, n.pregunta, n.resumen, JSON.stringify(n.problemas), n.seguimiento ? 1 : 0, n.motivo, n.nombre, n.quien, n.prioridad, n.area, lote[n.i].id); }));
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
  const filas = await todos(db, `SELECT id, canal, fuente, creada, actualizada, mensajes, contacto, calificada, puntaje, resuelta, resultado, tema, pregunta, resumen, problemas, seguimiento, motivo, atendida, nombre, quien, prioridad, area, estado, nota, atiende, estado_en, tipo, valor, valor_base, valor_fijo, asignado
    FROM conversaciones WHERE creada >= ? ORDER BY creada DESC`, Math.min(desde, ahora - 84 * DIA));
  // Email threads count by their last message (a thread from last month answered today is current); chats by when they started.
  const periodo = filas.filter((f) => (f.canal === 'correo' ? f.actualizada : f.creada) >= desde && !(f.canal === 'correo' && f.resultado === 'fuera_de_tema'));
  // Tito's report card counts his chats only; emails (canal 'correo') join the follow-up list but are not graded as the bot.
  const cal = periodo.filter((f) => f.canal !== 'correo' && f.canal !== 'manual' && f.calificada && f.resultado !== 'fuera_de_tema');
  const est = (await uno(db, "SELECT * FROM conv_sync WHERE canal='chat'")) || {};
  const pendientes = (await uno(db, 'SELECT COUNT(*) AS n FROM conversaciones WHERE calificada IS NULL AND intentos < 3 AND canal <> \'correo\' AND transcripcion <> \'\''))?.n || 0;

  // Weekly trend: the score and the share resolved, so a fix to the bot shows up as a step.
  const semanas = new Map();
  for (const f of filas) if (f.canal !== 'correo' && f.calificada && f.resultado !== 'fuera_de_tema') { const k = lunes(f.creada), s = semanas.get(k) || []; s.push(f); semanas.set(k, s); }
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

  // The team's follow-up list: what the grader flagged plus what staff flagged, until it is closed (won, lost, answered,
  // not applicable). Open ones show whatever the period picked, so nothing in the pipeline drops off the screen.
  const enCola = (f) => (f.seguimiento || f.estado === 'pendiente' || PIPELINE.has(f.estado)) && !CERRADO.has(f.estado);
  const suma = (xs) => xs.reduce((a, f) => a + (f.valor || 0), 0);
  const vigentes = filas.filter((f) => !(f.canal === 'correo' && f.resultado === 'fuera_de_tema'));
  const tarjeta = (f) => ({ id: f.id, fuente: f.fuente, fecha: f.actualizada, nombre: f.nombre, quien: f.quien, area: f.area || 'otro', prioridad: f.prioridad || 'media',
    pregunta: f.pregunta, resumen: f.resumen, motivo: f.motivo, contacto: f.contacto, puntaje: f.puntaje,
    estado: f.estado || 'nuevo', nota: f.nota, atiende: f.atiende, estadoEn: f.estado_en, manual: !f.seguimiento, tipo: f.tipo || tipoDe(f.area), canal: f.canal === 'correo' || f.canal === 'manual' ? f.canal : 'chat',
    valor: f.valor, valorBase: f.valor_base, valorFijo: !!f.valor_fijo, asignado: f.asignado || '',
    // Nobody has touched it for two days since the person last wrote: it may have fallen through the cracks.
    sinRespuesta: (!f.estado || f.estado === 'pendiente') && ahora - f.actualizada > SIN_RESPUESTA_MS ? Math.floor((ahora - f.actualizada) / 86_400_000) : 0,
    // In contact, and the guest wrote after our last update: the ball is in our court.
    escribio: PIPELINE.has(f.estado) && f.estado_en && f.actualizada > f.estado_en + 60_000 ? 1 : 0,
    // In the pipeline with no update for five days: a quote going cold.
    sinMovimiento: PIPELINE.has(f.estado) && f.estado_en && ahora - f.estado_en > SIN_MOVIMIENTO_MS ? Math.floor((ahora - f.estado_en) / 86_400_000) : 0 });
  // Por atender follows the period picked (the red count stays current); anything in contact stays until it is closed.
  const enPeriodo = (f) => (f.canal === 'correo' ? f.actualizada : f.creada) >= desde;
  const cola = vigentes.filter((f) => enCola(f) && (PIPELINE.has(f.estado) || enPeriodo(f)));
  const cerradas = vigentes.filter((f) => CERRADO.has(f.estado) && (f.seguimiento || f.estado_en) && (f.estado_en || 0) >= desde);
  const lista = (f) => ({ id: f.id, canal: f.canal, fuente: f.fuente, fecha: f.creada, mensajes: f.mensajes, puntaje: f.puntaje, resuelta: f.resuelta === null ? null : !!f.resuelta,
    resultado: f.resultado, tema: f.tema, area: f.area || '', pregunta: f.pregunta, nombre: f.nombre, seguimiento: enCola(f), estado: f.estado || '',
    problemas: JSON.parse(f.problemas || '[]').length, calificada: !!f.calificada, fueraDeTema: f.resultado === 'fuera_de_tema' });
  const areas = new Map();
  for (const f of periodo) if (f.calificada && f.resultado !== 'fuera_de_tema') { const k = f.area || 'otro', x = areas.get(k) || { area: k, n: 0, cola: 0 }; x.n++; if (enCola(f)) x.cola++; areas.set(k, x); }
  const responsables = await todos(db, 'SELECT area, nombre, telefono FROM responsables');
  // The bodega inbox's health: of the business emails, how many already have a person on them, and how many are waiting.
  const correos = periodo.filter((f) => f.canal === 'correo' && f.calificada && f.resultado !== 'fuera_de_tema');
  const correoCola = correos.filter(enCola);
  const cuentaCorreo = await uno(db, "SELECT conectada, ultima, error FROM cuentas_correo WHERE buzon='bodega.dosbuhos@gmail.com'").catch(() => null);
  return {
    dias, desde: fechaLocal(desde), hasta: fechaLocal(ahora), responsables,
    estado: { ultima: est.last_ok_at || null, intento: est.last_run_at || null, error: est.last_error || '', pendientes, historia: !!est.historia },
    resumen: { total: periodo.length, calificadas: cal.length, puntaje: promedio(cal.map((f) => f.puntaje)), resueltas: pctDe(cal.filter((f) => f.resuelta).length, cal.length),
      conProblemas: pctDe(cal.filter((f) => f.problemas !== '[]').length, cal.length), malas: cal.filter((f) => f.puntaje <= 2).length,
      bien: cal.filter((f) => f.puntaje >= 4).length, regular: cal.filter((f) => f.puntaje === 3).length,
      seguimiento: cola.length, porAtender: cola.filter((f) => !PIPELINE.has(f.estado)).length, contactados: cola.filter((f) => PIPELINE.has(f.estado)).length, cerradas: cerradas.length,
      // The online channel's pipeline in pesos: open (and how much of it is waiting too long for a first reply), in contact, won.
      valor: { porAtender: suma(cola.filter((f) => !PIPELINE.has(f.estado))), enRiesgo: suma(cola.filter((f) => !PIPELINE.has(f.estado) && ahora - f.actualizada > SIN_RESPUESTA_MS)),
        enContacto: suma(cola.filter((f) => PIPELINE.has(f.estado))), ganado: suma(cerradas.filter((f) => f.estado === 'ganada')), perdido: suma(cerradas.filter((f) => f.estado === 'perdida')),
        porEstimar: cola.filter((f) => f.valor == null).length },
      ganadas: cerradas.filter((f) => f.estado === 'ganada').length, perdidas: cerradas.filter((f) => f.estado === 'perdida').length, sinMovimiento: cola.filter((f) => PIPELINE.has(f.estado) && f.estado_en && ahora - f.estado_en > SIN_MOVIMIENTO_MS).length,
      correo: { negocio: correos.length, porAtender: correoCola.filter((f) => !PIPELINE.has(f.estado)).length, atendidos: correos.filter((f) => !enCola(f) || PIPELINE.has(f.estado)).length,
        sinRespuesta: correoCola.filter((f) => (!f.estado || f.estado === 'pendiente') && ahora - f.actualizada > SIN_RESPUESTA_MS).length,
        conectado: !!cuentaCorreo?.conectada, ultima: cuentaCorreo?.ultima || null, error: cuentaCorreo?.error || '' } },
    fuentes: [...porFuente].map(([fuente, n]) => ({ fuente, n })).sort((a, b) => b.n - a.n),
    temas: [...temas].map(([tema, xs]) => ({ tema, n: xs.length, puntaje: promedio(xs.map((x) => x.puntaje)), resueltas: pctDe(xs.filter((x) => x.resuelta).length, xs.length) })).sort((a, b) => b.n - a.n),
    areas: [...areas.values()].sort((a, b) => b.cola - a.cola || b.n - a.n),
    tendencia, arreglos,
    // Most urgent first, then the ones nobody has touched, then newest.
    seguimiento: cola.sort((a, b) => (RANGO[a.prioridad] ?? 1) - (RANGO[b.prioridad] ?? 1) || PIPELINE.has(a.estado) - PIPELINE.has(b.estado) || b.actualizada - a.actualizada).map(tarjeta),
    cerradas: cerradas.sort((a, b) => (b.estado_en || 0) - (a.estado_en || 0)).slice(0, 150).map(tarjeta),
    conversaciones: periodo.slice(0, 120).map(lista),
  };
}

export async function detalle(env, id) {
  const f = await uno(env.DB, 'SELECT * FROM conversaciones WHERE id=?', id);
  if (!f) return null;
  return { id: f.id, canal: f.canal, fuente: f.fuente, fecha: f.creada, actualizada: f.actualizada, pais: f.pais, contacto: f.contacto,
    mensajes: f.transcripcion ? JSON.parse(f.transcripcion) : [], borrada: !f.transcripcion,
    calificada: !!f.calificada, puntaje: f.puntaje, resuelta: f.resuelta === null ? null : !!f.resuelta, resultado: f.resultado, tema: f.tema,
    pregunta: f.pregunta, resumen: f.resumen, problemas: JSON.parse(f.problemas || '[]'), seguimiento: !!f.seguimiento, motivo: f.motivo, atendida: f.atendida, nombre: f.nombre, quien: f.quien, prioridad: f.prioridad,
    area: f.area || '', estado: f.estado || '', nota: f.nota, atiende: f.atiende, estadoEn: f.estado_en, tipo: f.tipo || tipoDe(f.area), valor: f.valor, valorBase: f.valor_base, valorFijo: !!f.valor_fijo, asignado: f.asignado || '',
    historial: await todos(env.DB, 'SELECT estado, nota, quien, en FROM conv_historial WHERE conv=? ORDER BY en DESC, id DESC LIMIT 30', id).catch(() => []) };
}

export const SIN_RESPUESTA_MS = 48 * 3_600_000;
export const SIN_MOVIMIENTO_MS = 5 * 86_400_000;
// The light pipeline. Por atender: nobody has written back. En contacto: contacted, proposal sent. Cerradas: booked,
// turned it down, answered (no sale), not applicable.
export const ESTADOS = ['pendiente', 'contactado', 'propuesta', 'ganada', 'perdida', 'resuelto', 'descartado', ''];
export const PIPELINE = new Set(['contactado', 'propuesta']);
export const CERRADO = new Set(['ganada', 'perdida', 'resuelto', 'descartado']);
export const NOTA_MIN = 5;   // a status change needs a few words on what happened

/** The team's status on a conversation, with the note and who did it; every change is kept in conv_historial. */
export async function marcarEstado(env, id, { estado, nota, quien = '', cuando = null }, ahora) {
  if (!ESTADOS.includes(estado)) return false;
  const en = cuandoValido(cuando, ahora);   // something that already happened can be dated back
  const r = await env.DB.prepare(`UPDATE conversaciones SET estado=?, nota=CASE WHEN ? IS NULL THEN nota ELSE ? END, atiende=?, estado_en=?, atendida=? WHERE id=?`)
    .bind(estado, nota ?? null, String(nota ?? '').slice(0, 500), String(quien).slice(0, 80), en, CERRADO.has(estado) ? en : null, id).run();
  if (r.meta.changes > 0) await env.DB.prepare('INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES (?, ?, ?, ?, ?)')
    .bind(id, estado, String(nota ?? '').slice(0, 500), String(quien).slice(0, 80), en).run().catch(() => {});
  return r.meta.changes > 0;
}
/** A day the person picked ("2026-12-01") as ms at noon local time; never in the future, at most 120 days back. */
export function cuandoValido(cuando, ahora) {
  if (!cuando) return ahora;
  const ms = typeof cuando === 'number' ? cuando : Date.parse(`${String(cuando).slice(0, 10)}T12:00:00-06:00`);
  if (!Number.isFinite(ms)) return ahora;
  return Math.min(ahora, Math.max(ahora - 120 * DIA, ms));
}
/** Hands a conversation to someone else with the reason; it leaves the old list and lands on theirs, stage unchanged. */
export async function pasarA(env, id, aQuien, { nota, quien = '' }, ahora) {
  if (!(aQuien in EQUIPO) || !notaValida(nota)) return false;
  const f = await env.DB.prepare('SELECT estado, asignado FROM conversaciones WHERE id=?').bind(id).first();
  if (!f || f.asignado === aQuien) return false;
  await env.DB.prepare('UPDATE conversaciones SET asignado=? WHERE id=?').bind(aQuien, id).run();
  await env.DB.prepare('INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES (?, ?, ?, ?, ?)')
    .bind(id, f.estado || 'pendiente', `Pasada a ${EQUIPO[aQuien]}${f.asignado && EQUIPO[f.asignado] ? ` (antes ${EQUIPO[f.asignado]})` : ''}: ${String(nota).trim().slice(0, 440)}`, String(quien).slice(0, 80), ahora).run();
  return true;
}
/** A client the team adds by hand (a WhatsApp, a call, someone at the bar): it joins the same pipeline. */
export async function nuevaManual(env, { nombre, contacto, pregunta, area, estado = 'pendiente', nota = '', valor = null, asignado = '' }, quien, ahora) {
  nombre = String(nombre || '').trim().slice(0, 80); pregunta = String(pregunta || '').trim().slice(0, 240);
  if (!nombre || !pregunta || !AREAS.includes(area) || !ESTADOS.includes(estado) || estado === '') return null;
  const id = `mn:${ahora.toString(36)}${Math.random().toString(36).slice(2, 6)}`, v = valor === null || valor === '' ? null : Math.round(Number(valor));
  await env.DB.prepare(`INSERT INTO conversaciones (id, canal, fuente, creada, actualizada, contacto, firma, calificada, resultado, tema, pregunta, resumen, seguimiento, motivo, nombre, quien, prioridad, area, area_fija, estado, nota, atiende, estado_en, atendida, valor, valor_base, valor_fijo)
      VALUES (?, 'manual', 'Agregada a mano', ?, ?, ?, 'manual', ?, 'a_humano', 'otro', ?, '', 1, '', ?, 'otro', 'media', ?, 1, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(id, ahora, ahora, String(contacto || '').trim().slice(0, 120), ahora, pregunta, nombre, area, estado, String(nota).slice(0, 500), String(quien).slice(0, 80), ahora,
      CERRADO.has(estado) ? ahora : null, Number.isFinite(v) && v >= 0 ? v : null, Number.isFinite(v) && v >= 0 ? `Puesto por ${String(quien).slice(0, 60)}` : '', Number.isFinite(v) && v >= 0 ? 1 : 0).run();
  if (asignado in EQUIPO) await asignar(env, id, asignado);
  await env.DB.prepare('INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES (?, ?, ?, ?, ?)').bind(id, estado, `Agregada: ${String(nota || pregunta).slice(0, 480)}`, String(quien).slice(0, 80), ahora).run().catch(() => {});
  return id;
}
/** A person's update: a status change must say in a few words what happened. */
export const notaValida = (nota) => String(nota || '').trim().length >= NOTA_MIN;

/** Staff correct the tag the grader picked. */
export async function cambiarArea(env, id, area) {
  if (!AREAS.includes(area)) return false;
  return (await env.DB.prepare('UPDATE conversaciones SET area=?, area_fija=1 WHERE id=?').bind(area, id).run()).meta.changes > 0;
}

export const PRIORIDADES = ['alta', 'media', 'baja'];
// What kind of conversation: a sale that can bring money (event, group, wine), a reservation, a question to answer, or
// someone selling to us. Derived from the tag until a person changes it.
export const TIPOS_C = ['venta', 'reserva', 'servicio', 'proveedor'];
// The stages each type can go through: a sale has a proposal, a reservation books or not, a question gets answered, a
// vendor gets passed on or ignored. Same states underneath, so the three tabs work for all of them.
const POR_ATENDER = ['Por atender', [['pendiente', 'Por atender']]];
export const ETAPAS = {
  venta: [POR_ATENDER, ['En contacto', [['contactado', 'Contactado'], ['propuesta', 'Propuesta enviada']]], ['Cerrada', [['ganada', 'Ganada: compró, reservó o pagó'], ['perdida', 'Perdida: no se cerró'], ['resuelto', 'Resuelta: solo era una consulta']]], ['Otra cosa', [['descartado', 'Ignorar: spam, nos quieren vender, no aplica'], ['pasar', 'Pasar a otra persona: no le toca a quien la tiene']]]],
  reserva: [POR_ATENDER, ['En contacto', [['contactado', 'Contactado']]], ['Cerrada', [['ganada', 'Ganada: reservó'], ['perdida', 'Perdida: no reservó'], ['resuelto', 'Resuelta: solo era una consulta']]], ['Otra cosa', [['descartado', 'Ignorar: spam o no aplica'], ['pasar', 'Pasar a otra persona: no le toca a quien la tiene']]]],
  servicio: [POR_ATENDER, ['En contacto', [['contactado', 'En seguimiento']]], ['Cerrada', [['resuelto', 'Resuelta: info enviada o problema resuelto']]], ['Otra cosa', [['descartado', 'Ignorar: spam o no aplica'], ['pasar', 'Pasar a otra persona: no le toca a quien la tiene']]]],
  proveedor: [POR_ATENDER, ['Cerrada', [['resuelto', 'Resuelta: pasado a quien corresponde']]], ['Otra cosa', [['descartado', 'Ignorar: spam o no aplica'], ['pasar', 'Pasar a otra persona: no le toca a quien la tiene']]]],
};
/** The stage's name for this type ("Reservó" for a reservation won), short form. */
export const etapaTxt = (estado, tipo) => ((ETAPAS[tipo] || ETAPAS.venta).flatMap(([, xs]) => xs).find(([v]) => v === (estado || 'pendiente'))?.[1] || '').split(':')[0];
// The people working the follow-up; a conversation is assigned to one of them (key), and each can get a link to their list.
export const EQUIPO = { luis: 'Luis Quezada', melanie: 'Melanie Harris', eric: 'Eric Maycotte', michael: 'Michael Dunlop', diana: 'Diana González', carlos: 'Carlos Tapia', joseluis: 'José Luis Zamora' };
// Who gets a new conversation of each tag until someone moves it. Empty for now: Eventos is a shared inbox for Luis and
// Melanie, and credit goes to whoever actually updates each one (their name is on every change), not to an assignee.
export const ASIGNAR_AREA = {};
/** Gives unassigned conversations to the tag's default person. Runs with every sync. */
export async function asignarPorArea(env) {
  const db = env.DB;
  const reglas = Object.entries(ASIGNAR_AREA); if (!reglas.length) return;
  await db.batch(reglas.map(([a, q]) => db.prepare("UPDATE conversaciones SET asignado=? WHERE asignado='' AND area=?").bind(q, a)));
}
export async function asignar(env, id, quien) {
  if (quien !== '' && !(quien in EQUIPO)) return false;
  return (await env.DB.prepare('UPDATE conversaciones SET asignado=? WHERE id=?').bind(quien, id).run()).meta.changes > 0;
}
export const tipoDe = (area) => (['eventos', 'operador', 'vino', 'mayoreo', 'club'].includes(area) ? 'venta' : ['restaurante', 'enoturismo'].includes(area) ? 'reserva' : area === 'proveedor' ? 'proveedor' : 'servicio');
export async function cambiarTipo(env, id, tipo) {
  if (!TIPOS_C.includes(tipo)) return false;
  return (await env.DB.prepare('UPDATE conversaciones SET tipo=? WHERE id=?').bind(tipo, id).run()).meta.changes > 0;
}
/** Staff raise or lower a conversation's priority; the grader won't change it back. */
export async function cambiarPrioridad(env, id, prioridad) {
  if (!PRIORIDADES.includes(prioridad)) return false;
  return (await env.DB.prepare('UPDATE conversaciones SET prioridad=?, prioridad_fija=1 WHERE id=?').bind(prioridad, id).run()).meta.changes > 0;
}

/** Who handles a tag, to send them its list by WhatsApp. Empty name and phone clears it. */
export async function guardarResponsable(env, { area, nombre, telefono }, ahora) {
  if (!AREAS.includes(area)) return false;
  const n = String(nombre || '').trim().slice(0, 60), t = String(telefono || '').replace(/[^\d+]/g, '').slice(0, 16);
  if (!n && !t) await env.DB.prepare('DELETE FROM responsables WHERE area=?').bind(area).run();
  else await env.DB.prepare('INSERT INTO responsables (area, nombre, telefono, actualizado) VALUES (?,?,?,?) ON CONFLICT(area) DO UPDATE SET nombre=excluded.nombre, telefono=excluded.telefono, actualizado=excluded.actualizado').bind(area, n, t, ahora).run();
  return true;
}

/** Older call ("Listo"): resolved, or back to open. */
export const marcarAtendida = (env, id, ahora, si = true, quien = '') => marcarEstado(env, id, { estado: si ? 'resuelto' : '', quien }, ahora);
