// Conversaciones: reads the bots' conversations, has Claude grade the finished ones, and answers the screen that shows
// how they are doing, what to fix in them and who the team should get back to.
//   sincronizarConversaciones(env, ahora)   cron: read new chats, grade a few, clear old transcripts
//   reporte(env, dias, ahora)               the screen's data for the last `dias` days
//   detalle(env, id)                        one conversation with its transcript and grade
import { leerChats, instruccionesTito, preguntarTito, secreto } from './chatbase.js';
import { LIGAS } from './ligas.js';
import { nombrePropio } from './texto.js';
import { calificarLote, TIPOS, AREAS } from './calificar.js';
import { fechaLocal } from './fechas.js';
import { estadoMeta } from './meta.js';

const DIA = 86_400_000;
/** A conversation is graded once it has been quiet this long (people come back to a chat a few minutes later). */
export const QUIETA_MS = 45 * 60_000;
/** Instagram/Messenger cards built from Meta (id 'mt:') are graded sooner: Meta gives 24 hours to answer from Pulso. */
export const QUIETA_META_MS = 15 * 60_000;
const HISTORIA_DIAS = 90, POR_CORRIDA = 25, LOTE = 5;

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
    WHERE calificada IS NULL AND intentos < 3 AND transcripcion <> '' AND canal <> 'correo' AND actualizada < ? - (CASE WHEN id LIKE 'mt:%' THEN ? ELSE ? END) ORDER BY actualizada DESC LIMIT ?`, ahora, QUIETA_META_MS, QUIETA_MS, max);
  if (!cola.length) return { calificadas: 0 };
  const instrucciones = datos ?? (await instruccionesTito(env, fetcher));
  let calificadas = 0, error = '';
  for (let i = 0; i < cola.length; i += LOTE) {
    const lote = cola.slice(i, i + LOTE);
    try {
      const notas = await calificarLote(env, lote, instrucciones, fetcher);
      const hechas = new Set();
      await env.DB.batch(notas.map((n) => { hechas.add(lote[n.i].id); return env.DB.prepare(`UPDATE conversaciones SET calificada=?, puntaje=?, resuelta=?, resultado=?, tema=?, pregunta=?, resumen=?, problemas=?, seguimiento=?, motivo=?, nombre=COALESCE(NULLIF(?, ''), nombre), quien=?, prioridad=CASE WHEN prioridad_fija=1 THEN prioridad ELSE ? END, area=CASE WHEN area_fija=1 THEN area ELSE ? END, valor=CASE WHEN valor_fijo=1 THEN valor ELSE NULL END, valor_intentos=0 WHERE id=?`)
        .bind(ahora, n.puntaje, n.resuelta ? 1 : 0, n.resultado, n.tema, n.pregunta, n.resumen, JSON.stringify(n.problemas), n.seguimiento ? 1 : 0, n.motivo, nombrePropio(n.nombre), n.quien, n.prioridad, n.area, lote[n.i].id); }));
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
  // Conversations and their contact are kept for good (Eric, 6 Dec 2026): a lead who comes back months later is known.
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
export async function reporte(env, dias, ahora, { dentro = null } = {}) {
  const db = env.DB, desde = ahora - dias * DIA;
  const filas = await todos(db, `SELECT id, canal, fuente, creada, actualizada, mensajes, contacto, calificada, puntaje, resuelta, resultado, tema, pregunta, resumen, problemas, seguimiento, motivo, atendida, nombre, quien, prioridad, area, estado, nota, atiende, estado_en, tipo, valor, valor_base, valor_fijo, asignado, ruta_en, ruta_por, unida_a
    FROM conversaciones WHERE creada >= ? OR (estado NOT IN ('ganada', 'perdida', 'resuelto', 'descartado') AND (seguimiento = 1 OR estado <> ''))
    ORDER BY creada DESC`, Math.min(desde, ahora - 84 * DIA));
  // Anything still open stays on the lists however old it is (Eric, 6 Dec 2026: nothing falls off after 90 days).
  // Email threads count by their last message (a thread from last month answered today is current); chats by when they started.
  const periodo = filas.filter((f) => (f.canal === 'correo' ? f.actualizada : f.creada) >= desde && !(f.canal === 'correo' && f.resultado === 'fuera_de_tema'));
  // Tito's report card counts his chats only; emails (canal 'correo') join the follow-up list but are not graded as the bot.
  // Instagram/Messenger cards built from Meta ('mt:') hold the team's replies too: they are leads, not Tito's chats
  const deTito = (f) => !String(f.id).startsWith('mt:');
  const cal = periodo.filter((f) => f.canal !== 'correo' && f.canal !== 'manual' && f.calificada && f.resultado !== 'fuera_de_tema' && deTito(f));
  const est = (await uno(db, "SELECT * FROM conv_sync WHERE canal='chat'")) || {};
  const pendientes = (await uno(db, 'SELECT COUNT(*) AS n FROM conversaciones WHERE calificada IS NULL AND intentos < 3 AND canal <> \'correo\' AND transcripcion <> \'\''))?.n || 0;

  // Weekly trend: the score and the share resolved, so a fix to the bot shows up as a step.
  const semanas = new Map();
  for (const f of filas) if (f.creada >= ahora - 84 * DIA && f.canal !== 'correo' && f.calificada && f.resultado !== 'fuera_de_tema' && deTito(f)) { const k = lunes(f.creada), s = semanas.get(k) || []; s.push(f); semanas.set(k, s); }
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
  // A conversation joined into another (same person, same request) shows only through the one it joined.
  const unidas = new Map();
  for (const f of filas) if (f.unida_a) unidas.set(f.unida_a, (unidas.get(f.unida_a) || 0) + 1);
  const vigentes = filas.filter((f) => !f.unida_a && !(f.canal === 'correo' && f.resultado === 'fuera_de_tema'));
  // The same person with two open conversations (wrote by chat and by email): offer to join them.
  const abiertasDe = new Map();
  for (const f of vigentes) { const k = enCola(f) ? claveContacto(f.contacto) : ''; if (k) abiertasDe.set(k, [...(abiertasDe.get(k) || []), f]); }
  const duplicadoDe = (f) => { const otras = (abiertasDe.get(claveContacto(f.contacto)) || []).filter((o) => o.id !== f.id).sort((a, b) => a.creada - b.creada);
    const o = otras[0]; return o ? { id: o.id, nombre: nombrePropio(o.nombre), canal: o.canal === 'correo' || o.canal === 'manual' ? o.canal : 'chat', fecha: o.actualizada, estado: o.estado || 'nuevo', asignado: o.asignado || '', area: o.area || 'otro' } : null; };
  const tarjeta = (f) => ({ id: f.id, fuente: f.fuente, fecha: f.actualizada, nombre: nombrePropio(f.nombre), quien: f.quien, area: f.area || 'otro', prioridad: f.prioridad || 'media',
    pregunta: f.pregunta, resumen: f.resumen, motivo: f.motivo, contacto: f.contacto, puntaje: f.puntaje,
    estado: f.estado || 'nuevo', nota: f.nota, atiende: f.atiende, estadoEn: f.estado_en, manual: !f.seguimiento, tipo: f.tipo || tipoDe(f.area), canal: f.canal === 'correo' || f.canal === 'manual' ? f.canal : 'chat',
    valor: f.valor, valorBase: f.valor_base, valorFijo: !!f.valor_fijo, asignado: f.asignado || '',
    // Routing: the team its tag belongs to, and whether a person confirmed it (until then it waits in "Por repartir").
    creada: f.creada, equipo: equipoDe(f.area), rutaEn: f.ruta_en || null, rutaPor: f.ruta_por || '', duplicado: duplicadoDe(f), unidas: unidas.get(f.id) || 0,
    // Nobody has written back a day after the person last wrote: it may be falling through the cracks.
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
    resultado: f.resultado, tema: f.tema, area: f.area || '', pregunta: f.pregunta, nombre: nombrePropio(f.nombre), seguimiento: enCola(f), estado: f.estado || '',
    problemas: JSON.parse(f.problemas || '[]').length, calificada: !!f.calificada, fueraDeTema: f.resultado === 'fuera_de_tema', asignado: f.asignado || '', actualizada: f.actualizada });
  const areas = new Map();
  for (const f of periodo) if (f.calificada && f.resultado !== 'fuera_de_tema') { const k = f.area || 'otro', x = areas.get(k) || { area: k, n: 0, cola: 0 }; x.n++; if (enCola(f)) x.cola++; areas.set(k, x); }
  const responsables = await todos(db, 'SELECT area, nombre, telefono FROM responsables');
  // Twelve weeks of what came in, for the inbox's chart: what needed someone from the team (every business email, and the
  // chats that were followed up or moved by a person) and the chats Tito closed alone. Email counts by its last message.
  const llegadas = []; for (let i = 11; i >= 0; i--) llegadas.push({ semana: lunes(ahora - i * 7 * DIA), equipo: 0, tito: 0 });
  const enSemana = new Map(llegadas.map((x, i) => [x.semana, i]));
  for (const f of filas) { if (f.unida_a || f.resultado === 'fuera_de_tema') continue;
    const i = enSemana.get(lunes(f.canal === 'correo' ? f.actualizada : f.creada)); if (i == null) continue;
    if (f.canal !== 'chat' || f.seguimiento || f.estado) llegadas[i].equipo++; else if (f.calificada && deTito(f)) llegadas[i].tito++; }
  // The funnel of the period (Eric, 16 Dec 2026: the header shows how far the leads that came in got, not Tito's share).
  // A lead is a conversation of the period that needed someone (followed up, or moved by a person), not spam. Each one
  // counts in every stage up to the furthest it ever reached, by its status now and its history: won passes through all.
  const leads = vigentes.filter((f) => enPeriodo(f) && (f.seguimiento || f.estado) && f.estado !== 'descartado' && (!dentro || dentro(f)));
  const alcanzo = new Map(leads.map((f) => [f.id, NIVEL[f.estado] || 0])), primeraEn = new Map();
  if (leads.length) { const desdeH = Math.min(...leads.map((f) => f.creada || ahora));
    for (const h of await todos(db, "SELECT conv, estado, en FROM conv_historial WHERE en >= ? AND estado IN ('contactado', 'propuesta', 'ganada', 'perdida', 'resuelto')", desdeH).catch(() => []))
      if (alcanzo.has(h.conv)) { alcanzo.set(h.conv, Math.max(alcanzo.get(h.conv), NIVEL[h.estado] || 0)); if (!primeraEn.has(h.conv) || h.en < primeraEn.get(h.conv)) primeraEn.set(h.conv, h.en); } }
  const etapa = (n) => { const xs = leads.filter((f) => alcanzo.get(f.id) >= n); return { n: xs.length, valor: suma(xs) }; };
  const embudo = { llegaron: etapa(0), contactadas: etapa(1), propuesta: etapa(2), ganadas: etapa(3) };
  // Per team, the median hours from a lead arriving to its first contact (the first status a person gave it), for
  // Mensajes → Equipos; and per channel what came in and how much of it needed someone.
  const mediana = (xs) => { if (!xs.length) return null; const o = [...xs].sort((a, b) => a - b), m = o.length >> 1; return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2; };
  const horasPor = new Map(); for (const f of leads) { const en = primeraEn.get(f.id); if (en && f.creada && en >= f.creada) { const k = equipoDe(f.area || 'otro') || 'general'; horasPor.set(k, [...(horasPor.get(k) || []), (en - f.creada) / 3_600_000]); } }
  const primera = Object.fromEntries([...horasPor].map(([k, xs]) => [k, { horas: Math.round(mediana(xs) * 10) / 10, n: xs.length }]));
  const canalesM = new Map(); for (const f of periodo) { const k = f.canal === 'correo' ? 'Correo' : f.canal === 'manual' ? 'Agregada a mano' : f.fuente || 'Chat'; const x = canalesM.get(k) || { canal: k, total: 0, equipo: 0 }; x.total++; canalesM.set(k, x); }
  for (const f of leads) { const k = f.canal === 'correo' ? 'Correo' : f.canal === 'manual' ? 'Agregada a mano' : f.fuente || 'Chat'; const x = canalesM.get(k); if (x) x.equipo++; }
  const canales = [...canalesM.values()].sort((a, b) => b.total - a.total);
  // Chats Tito resolved with nobody from the team in them, in the period.
  const titoSolo = cal.filter((f) => f.canal === 'chat' && f.resuelta && !f.seguimiento && !f.estado).length;
  // The bodega inbox's health: of the business emails, how many already have a person on them, and how many are waiting.
  const correos = periodo.filter((f) => f.canal === 'correo' && f.calificada && f.resultado !== 'fuera_de_tema');
  const correoCola = correos.filter(enCola);
  const cuentaCorreo = await uno(db, "SELECT conectada, ultima, error, alcance FROM cuentas_correo WHERE buzon='bodega.dosbuhos@gmail.com'").catch(() => null);
  return {
    dias, desde: fechaLocal(desde), hasta: fechaLocal(ahora), responsables,
    estado: { ultima: est.last_ok_at || null, intento: est.last_run_at || null, error: est.last_error || '', pendientes, historia: !!est.historia },
    resumen: { total: periodo.length, calificadas: cal.length, puntaje: promedio(cal.map((f) => f.puntaje)), resueltas: pctDe(cal.filter((f) => f.resuelta).length, cal.length),
      conProblemas: pctDe(cal.filter((f) => f.problemas !== '[]').length, cal.length), malas: cal.filter((f) => f.puntaje <= 2).length,
      titoSolo, conEquipo: cal.filter((f) => f.seguimiento || f.estado).length, bien: cal.filter((f) => f.puntaje >= 4).length, regular: cal.filter((f) => f.puntaje === 3).length,
      seguimiento: cola.length, porAtender: cola.filter((f) => !PIPELINE.has(f.estado)).length, contactados: cola.filter((f) => PIPELINE.has(f.estado)).length, cerradas: cerradas.length,
      // The online channel's pipeline in pesos: open (and how much of it is waiting too long for a first reply), in contact, won.
      valor: { porAtender: suma(cola.filter((f) => !PIPELINE.has(f.estado))), enRiesgo: suma(cola.filter((f) => !PIPELINE.has(f.estado) && ahora - f.actualizada > SIN_RESPUESTA_MS)),
        enContacto: suma(cola.filter((f) => PIPELINE.has(f.estado))), ganado: suma(cerradas.filter((f) => f.estado === 'ganada')), perdido: suma(cerradas.filter((f) => f.estado === 'perdida')),
        porEstimar: cola.filter((f) => f.valor == null).length },
      ganadas: cerradas.filter((f) => f.estado === 'ganada').length, perdidas: cerradas.filter((f) => f.estado === 'perdida').length, sinMovimiento: cola.filter((f) => PIPELINE.has(f.estado) && f.estado_en && ahora - f.estado_en > SIN_MOVIMIENTO_MS).length,
      correo: { negocio: correos.length, porAtender: correoCola.filter((f) => !PIPELINE.has(f.estado)).length, atendidos: correos.filter((f) => !enCola(f) || PIPELINE.has(f.estado)).length,
        sinRespuesta: correoCola.filter((f) => (!f.estado || f.estado === 'pendiente') && ahora - f.actualizada > SIN_RESPUESTA_MS).length,
        conectado: !!cuentaCorreo?.conectada, envia: /gmail\.send/.test(String(cuentaCorreo?.alcance || '')), ultima: cuentaCorreo?.ultima || null, error: cuentaCorreo?.error || '',
        // emails of the period that asked for nothing (notices, invoices, advertising)
        otros: filas.filter((f) => f.canal === 'correo' && f.actualizada >= desde && f.resultado === 'fuera_de_tema').length } },
    fuentes: [...porFuente].map(([fuente, n]) => ({ fuente, n })).sort((a, b) => b.n - a.n),
    temas: [...temas].map(([tema, xs]) => ({ tema, n: xs.length, puntaje: promedio(xs.map((x) => x.puntaje)), resueltas: pctDe(xs.filter((x) => x.resuelta).length, xs.length) })).sort((a, b) => b.n - a.n),
    areas: [...areas.values()].sort((a, b) => b.cola - a.cola || b.n - a.n),
    tendencia, arreglos, semanas: llegadas, embudo, primera, canales,
    // Most urgent first, then the ones nobody has touched, then newest.
    seguimiento: cola.sort((a, b) => (RANGO[a.prioridad] ?? 1) - (RANGO[b.prioridad] ?? 1) || PIPELINE.has(a.estado) - PIPELINE.has(b.estado) || b.actualizada - a.actualizada).map(tarjeta),
    cerradas: cerradas.sort((a, b) => (b.estado_en || 0) - (a.estado_en || 0)).slice(0, 150).map(tarjeta),
    conversaciones: periodo.filter((f) => !f.unida_a).sort((a, b) => b.actualizada - a.actualizada).slice(0, 200).map(lista),
  };
}

export async function detalle(env, id, ahora = Date.now()) {
  const f = await uno(env.DB, 'SELECT * FROM conversaciones WHERE id=?', id);
  if (!f) return null;
  return { id: f.id, canal: f.canal, fuente: f.fuente, fecha: f.creada, actualizada: f.actualizada, pais: f.pais, contacto: f.contacto,
    mensajes: f.transcripcion ? JSON.parse(f.transcripcion) : [], borrada: !f.transcripcion,
    calificada: !!f.calificada, puntaje: f.puntaje, resuelta: f.resuelta === null ? null : !!f.resuelta, resultado: f.resultado, tema: f.tema,
    pregunta: f.pregunta, resumen: f.resumen, problemas: JSON.parse(f.problemas || '[]'), seguimiento: !!f.seguimiento, motivo: f.motivo, atendida: f.atendida, nombre: nombrePropio(f.nombre), quien: f.quien, prioridad: f.prioridad,
    area: f.area || '', estado: f.estado || '', nota: f.nota, atiende: f.atiende, estadoEn: f.estado_en, tipo: f.tipo || tipoDe(f.area), valor: f.valor, valorBase: f.valor_base, valorFijo: !!f.valor_fijo, asignado: f.asignado || '',
    borrador: f.borrador || '', borradorEn: f.borrador_en || null, meta: await estadoMeta(env, f, ahora).catch(() => null),
    historial: await todos(env.DB, 'SELECT estado, nota, quien, en FROM conv_historial WHERE conv=? ORDER BY en DESC, id DESC LIMIT 30', id).catch(() => []) };
}

export const SIN_RESPUESTA_MS = 24 * 3_600_000;   // a day without a first reply: late, and the team's boss sees it
export const SIN_MOVIMIENTO_MS = 5 * 86_400_000;
// The light pipeline. Por atender: nobody has written back. En contacto: contacted, proposal sent. Cerradas: booked,
// turned it down, answered (no sale), not applicable.
export const ESTADOS = ['pendiente', 'contactado', 'propuesta', 'ganada', 'perdida', 'resuelto', 'descartado', ''];
export const PIPELINE = new Set(['contactado', 'propuesta']);
export const CERRADO = new Set(['ganada', 'perdida', 'resuelto', 'descartado']);
// How far a lead got: 1 someone talked to them (a lost or answered one was talked to), 2 a proposal went out, 3 won.
const NIVEL = { contactado: 1, resuelto: 1, perdida: 1, propuesta: 2, ganada: 3 };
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
  nombre = nombrePropio(String(nombre || '').slice(0, 80)); pregunta = String(pregunta || '').trim().slice(0, 240);
  if (!nombre || !pregunta || !AREAS.includes(area) || !ESTADOS.includes(estado) || estado === '') return null;
  const id = `mn:${ahora.toString(36)}${Math.random().toString(36).slice(2, 6)}`, v = valor === null || valor === '' ? null : Math.round(Number(valor));
  await env.DB.prepare(`INSERT INTO conversaciones (id, canal, fuente, creada, actualizada, contacto, firma, calificada, resultado, tema, pregunta, resumen, seguimiento, motivo, nombre, quien, prioridad, area, area_fija, estado, nota, atiende, estado_en, atendida, valor, valor_base, valor_fijo)
      VALUES (?, 'manual', 'Agregada a mano', ?, ?, ?, 'manual', ?, 'a_humano', 'otro', ?, '', 1, '', ?, 'otro', 'media', ?, 1, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(id, ahora, ahora, String(contacto || '').trim().slice(0, 120), ahora, pregunta, nombre, area, estado, String(nota).slice(0, 500), String(quien).slice(0, 80), ahora,
      CERRADO.has(estado) ? ahora : null, Number.isFinite(v) && v >= 0 ? v : null, Number.isFinite(v) && v >= 0 ? `Puesto por ${String(quien).slice(0, 60)}` : '', Number.isFinite(v) && v >= 0 ? 1 : 0).run();
  if (asignado in EQUIPO) await asignar(env, id, asignado, { por: quien, ahora });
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
// The teams the inbox routes to: the tags each one covers, who is on it, who takes new ones (first line) and who can take
// any of them over (the boss). Proveedores has nobody yet: Diana hands each one to a person.
export const EQUIPOS = {
  eventos: { nombre: 'Eventos', areas: ['eventos'], gente: ['luis', 'melanie'], primero: 'luis', jefe: 'melanie' },
  visitas: { nombre: 'Visitas y operadores', areas: ['enoturismo', 'operador'], gente: ['diana'], primero: 'diana', jefe: '' },
  reservas: { nombre: 'Reservas', areas: ['restaurante'], gente: ['diana'], primero: 'diana', jefe: '' },     // Diana, not Michael (Eric, 6 Dec 2026)
  // Wine sales leads go to José Luis first; he works them in Spark (Prospectos → Leads entrantes) (Eric, 9 Dec 2026).
  vinos: { nombre: 'Vino y mayoreo', areas: ['vino', 'mayoreo', 'club'], gente: ['joseluis', 'carlos'], primero: 'joseluis', jefe: 'carlos' },
  marketing: { nombre: 'Marketing y prensa', areas: ['prensa'], gente: ['diana'], primero: 'diana', jefe: '' },
  // Everything else and vendor pitches get an owner too, so nothing waits on nobody's list (Eric, 8 Dec 2026).
  general: { nombre: 'Otros', areas: ['otro'], gente: ['diana'], primero: 'diana', jefe: '' },
  proveedores: { nombre: 'Proveedores', areas: ['proveedor'], gente: ['eric'], primero: 'eric', jefe: '' },
};
export const equipoDe = (area) => Object.keys(EQUIPOS).find((k) => EQUIPOS[k].areas.includes(area)) || '';
/** The same person across channels: an email in lower case, or the last 10 digits of a phone. */
export const claveContacto = (c) => { const t = String(c || '').trim().toLowerCase(); if (/@/.test(t)) return t; const d = t.replace(/\D/g, ''); return d.length >= 10 ? d.slice(-10) : ''; };
const ABIERTA = "estado NOT IN ('ganada','perdida','resuelto','descartado')";
// Who already handles this person on the team (a returning client stays with whoever they know).
const DUENO_PREVIO = (areas) => `SELECT o.asignado FROM conversaciones o WHERE o.id <> conversaciones.id AND o.asignado <> '' AND conversaciones.contacto <> ''
  AND lower(o.contacto) = lower(conversaciones.contacto) AND o.area IN (${areas.map(() => '?').join(',')}) ORDER BY o.actualizada DESC LIMIT 1`;
/** A chat that picks up again in Chatbase comes as "<id>@<n>". It belongs to the conversation already open for that
 *  guest (Eric, 9 Dec 2026: the Dec 24 question went to a second row nobody saw): it joins it, the open one moves up
 *  with the new date, and if the new part needs a person, the open one says so. A closed original leaves the new part
 *  on its own, as a new conversation. */
export async function unirContinuaciones(env, ahora = Date.now()) {
  const db = env.DB;
  const filas = (await db.prepare(`SELECT c.id, c.actualizada, c.seguimiento, c.motivo, c.prioridad, c.calificada, p.id AS pid
    FROM conversaciones c JOIN conversaciones p ON p.id = substr(c.id, 1, instr(c.id, '@') - 1)
    WHERE c.id LIKE 'cb:%@%' AND c.unida_a = '' AND c.calificada IS NOT NULL AND p.unida_a = '' AND p.${ABIERTA}`).all()).results;
  if (!filas.length) return 0;
  const st = [];
  for (const f of filas) {
    st.push(db.prepare("UPDATE conversaciones SET unida_a=?, ruta_en=?, ruta_por='Pulso: el mismo chat siguió' WHERE id=?").bind(f.pid, ahora, f.id));
    st.push(db.prepare(`UPDATE conversaciones SET actualizada=MAX(actualizada, ?)${f.seguimiento ? ", seguimiento=1, motivo=?, prioridad=CASE WHEN prioridad_fija=1 THEN prioridad ELSE ? END" : ''} WHERE id=?`)
      .bind(...(f.seguimiento ? [f.actualizada, f.motivo, f.prioridad || 'media', f.pid] : [f.actualizada, f.pid])));
    st.push(db.prepare('INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES (?, ?, ?, ?, ?)').bind(f.pid, '', f.seguimiento ? `Volvió a escribir: ${String(f.motivo).slice(0, 300)}` : 'Volvió a escribir', 'Pulso', ahora));
  }
  await db.batch(st);
  return filas.length;
}
/** Gives each open, unowned conversation an owner as soon as it arrives, so the team sees it before anyone routes it:
 *  the team member already working it (their name is on its last update), else whoever on the team already handles
 *  this person, else the team's first line (Eventos: Luis). One a person deliberately left "Sin asignar" stays so.
 *  Runs with every sync. */
// Instagram and Messenger can only be answered from the Meta inbox, and only Diana has access to it (Luis can't log in,
// Eric, 10 Dec 2026). So she owns every one by default and is the go-between: she asks the team what to say, or gets
// the person's WhatsApp and hands it over. A person can still reassign it by hand.
export const SOLO_META = new Set(['Instagram', 'Messenger']);
export const notaMeta = (fuente, e) => {
  const base = `Asignada a Diana González: ${fuente} solo se contesta desde la bandeja de Meta, y Diana es quien tiene acceso.`;
  const otro = e?.primero && e.primero !== 'diana' ? EQUIPO[e.primero] : '';
  return otro ? `${base} Es de ${e.nombre}: que le pregunte a ${otro} qué responder, o que pida su WhatsApp y se lo pase.` : base;
};
export async function asignarPorArea(env, ahora = Date.now()) {
  const db = env.DB;
  const filas = (await db.prepare(`SELECT id, area, contacto, atiende, fuente FROM conversaciones WHERE asignado = '' AND unida_a = '' AND NOT (ruta_en IS NULL AND ruta_por <> '')
    AND (seguimiento = 1 OR estado <> '') AND ${ABIERTA}`).all()).results;
  const clave = Object.fromEntries(Object.entries(EQUIPO).map(([k, n]) => [n.toLowerCase(), k]));
  const cambios = [];
  for (const f of filas) {
    const e = EQUIPOS[equipoDe(f.area)];
    // Event leads go to Luis even from Instagram/Messenger (Eric, 17 Dec 2026); Diana still relays in the Meta inbox.
    if (SOLO_META.has(f.fuente) && equipoDe(f.area) === 'eventos' && e?.primero) {
      cambios.push(db.prepare("UPDATE conversaciones SET asignado=? WHERE id=? AND asignado=''").bind(e.primero, f.id));
      cambios.push(db.prepare('INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES (?, ?, ?, ?, ?)').bind(f.id, '', `Asignada a ${EQUIPO[e.primero]} (Eventos). ${f.fuente} solo se contesta desde la bandeja de Meta: Diana le pasa el mensaje o consigue su WhatsApp.`, 'Pulso', ahora));
      continue;
    }
    if (SOLO_META.has(f.fuente)) {
      cambios.push(db.prepare("UPDATE conversaciones SET asignado='diana' WHERE id=? AND asignado=''").bind(f.id));
      cambios.push(db.prepare('INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES (?, ?, ?, ?, ?)').bind(f.id, '', notaMeta(f.fuente, e), 'Pulso', ahora));
      continue;
    }
    if (!e?.primero) continue;
    let q = clave[String(f.atiende || '').trim().toLowerCase()] || '';
    if (!e.gente.includes(q)) q = '';
    if (!q && f.contacto) q = (await db.prepare(DUENO_PREVIO(e.areas).replace(/conversaciones\.id/g, '?').replace(/conversaciones\.contacto/g, '?')).bind(f.id, f.contacto, f.contacto, ...e.areas).first())?.asignado || '';
    cambios.push(db.prepare("UPDATE conversaciones SET asignado=? WHERE id=? AND asignado=''").bind(q || e.primero, f.id));
  }
  if (cambios.length) await db.batch(cambios);
  // Someone on the team already answered it (the reply went out from their address, or they updated it): it is theirs
  // and it leaves "Por repartir" on its own (Eric, 6 Dec 2026). A conversation a person sent back to "Sin asignar" is
  // left alone.
  const contestadas = (await db.prepare(`SELECT id, atiende, fuente, area FROM conversaciones WHERE ruta_en IS NULL AND ruta_por = '' AND unida_a = '' AND atiende <> ''
    AND (seguimiento = 1 OR estado <> '') AND ${ABIERTA}`).all()).results;
  const mov = [];
  for (const f of contestadas) {
    const q = clave[String(f.atiende).trim().toLowerCase()]; if (!q) continue;
    if (SOLO_META.has(f.fuente) && q !== 'diana' && !(equipoDe(f.area) === 'eventos' && EQUIPOS.eventos.gente.includes(q))) continue;   // Instagram stays with Diana even if someone else updated it
    mov.push(db.prepare('UPDATE conversaciones SET asignado=?, ruta_en=?, ruta_por=? WHERE id=? AND ruta_en IS NULL').bind(q, ahora, `Pulso: ya contestó ${EQUIPO[q]}`, f.id));
    mov.push(db.prepare('INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES (?, ?, ?, ?, ?)').bind(f.id, '', `Asignada a ${EQUIPO[q]}: ya le contestó`, 'Pulso', ahora));
  }
  if (mov.length) await db.batch(mov);
}
/** A person's call on a conversation waiting in "Por repartir":
 *    atendida someone already took care of it (persona), or it is for nobody (no persona): closes with that said
 *    equipo   send it to a team: its tag moves there; it keeps its owner if that person is on the team, else it goes to
 *             whoever on the team already handles this person, else to the team's first line
 *    persona  give it to one person (tag unchanged)
 *    ignorar  not for anyone (spam, a past event, a survey): closed as ignored
 *    unir     the same person's other open conversation already has it: this one joins that one and closes */
export async function repartir(env, id, { accion = 'equipo', equipo = '', persona = '', con = '', quien = '', estado = '' } = {}, ahora) {
  const db = env.DB, f = await uno(db, 'SELECT id, area, asignado, estado, contacto, nombre, actualizada, unida_a FROM conversaciones WHERE id=?', id);
  if (!f || f.unida_a) return false;
  quien = String(quien || '').slice(0, 80);
  const hist = (estado, nota) => db.prepare('INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES (?, ?, ?, ?, ?)').bind(id, estado, nota.slice(0, 500), quien, ahora).run().catch(() => {});
  const ruta = () => db.prepare('UPDATE conversaciones SET ruta_en=?, ruta_por=? WHERE id=?').bind(ahora, quien, id).run();
  if (accion === 'equipo') {
    const e = EQUIPOS[equipo]; if (!e) return false;
    const area = e.areas.includes(f.area) ? f.area : e.areas[0];
    let dueno = e.gente.includes(f.asignado) ? f.asignado : '';
    if (!dueno && f.contacto) dueno = (await uno(db, `${DUENO_PREVIO(e.areas).replace(/conversaciones\.id/g, '?').replace(/conversaciones\.contacto/g, '?')}`, id, f.contacto, f.contacto, ...e.areas))?.asignado || '';
    dueno = dueno || e.primero;
    await db.prepare('UPDATE conversaciones SET area=?, area_fija=1, asignado=?, ruta_en=?, ruta_por=? WHERE id=?').bind(area, dueno, ahora, quien, id).run();
    await hist(f.estado || 'pendiente', `Mandada a ${e.nombre}${dueno ? ` (${EQUIPO[dueno] || dueno})` : ''}`);
    return true;
  }
  if (accion === 'persona') {
    if (!(persona in EQUIPO) || (estado && !ESTADOS.includes(estado))) return false;
    await db.prepare('UPDATE conversaciones SET asignado=?, ruta_en=?, ruta_por=? WHERE id=?').bind(persona, ahora, quien, id).run();
    await hist(f.estado || 'pendiente', `Mandada a ${EQUIPO[persona]}`);
    // With a stage (Eric, 14 Dec 2026: he answers some himself while handing them out), it also moves there: an open
    // stage keeps it on that person's list, a closed one takes it off.
    if (estado && estado !== 'pendiente' && estado !== (f.estado || 'pendiente')) {
      return marcarEstado(env, id, { estado, nota: null, quien }, ahora);
    }
    return true;
  }
  // Already taken care of outside Pulso (Eric, 6 Dec 2026): it closes saying who did it, or, with nobody, as not
  // applicable; never just thrown away.
  if (accion === 'atendida') {
    if (persona && !(persona in EQUIPO)) return false;
    await db.prepare('UPDATE conversaciones SET asignado=?, ruta_en=?, ruta_por=? WHERE id=?').bind(persona, ahora, quien, id).run();
    return marcarEstado(env, id, persona ? { estado: 'resuelto', nota: `Ya la atendió ${EQUIPO[persona]}`, quien } : { estado: 'descartado', nota: 'No aplica: no era para nadie', quien }, ahora);
  }
  if (accion === 'ignorar') {
    await ruta();
    return marcarEstado(env, id, { estado: 'descartado', nota: 'Ignorada desde la bandeja', quien }, ahora);
  }
  if (accion === 'unir') {
    const o = await uno(db, 'SELECT id, nombre, actualizada, unida_a FROM conversaciones WHERE id=?', con);
    if (!o || o.id === id || o.unida_a) return false;
    await db.prepare('UPDATE conversaciones SET unida_a=?, ruta_en=?, ruta_por=? WHERE id=?').bind(o.id, ahora, quien, id).run();
    // The kept one shows when the person last wrote, on either channel.
    if (f.actualizada > o.actualizada) await db.prepare('UPDATE conversaciones SET actualizada=? WHERE id=?').bind(f.actualizada, o.id).run();
    await db.prepare('INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES (?, ?, ?, ?, ?)').bind(o.id, '', `Se le unió otra conversación de ${nombrePropio(f.nombre) || 'la misma persona'}`, quien, ahora).run().catch(() => {});
    return marcarEstado(env, id, { estado: 'resuelto', nota: `Unida con la otra conversación de ${nombrePropio(o.nombre) || 'la misma persona'}`, quien }, ahora);
  }
  return false;
}
/** Puts a conversation on someone's list from the card's dropdown, or takes it off ('' = "Sin asignar", back to
 *  "Por repartir" and left alone by the automatic assignment). Logged with who did it; no reason needed. */
export async function asignar(env, id, quien, { por = '', ahora = Date.now() } = {}) {
  if (quien !== '' && !(quien in EQUIPO)) return false;
  const f = await uno(env.DB, 'SELECT estado, asignado FROM conversaciones WHERE id=?', id);
  if (!f) return false;
  if ((f.asignado || '') === quien) return true;
  por = String(por || '').slice(0, 80);
  await env.DB.prepare('UPDATE conversaciones SET asignado=?, ruta_en=?, ruta_por=? WHERE id=?').bind(quien, quien ? ahora : null, por || (quien ? '' : 'Sin asignar'), id).run();
  const antes = f.asignado && EQUIPO[f.asignado] ? ` (antes ${EQUIPO[f.asignado]})` : '';
  await env.DB.prepare('INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES (?, ?, ?, ?, ?)')
    .bind(id, f.estado || 'pendiente', quien ? `Asignada a ${EQUIPO[quien]}${antes}` : `Quedó sin asignar${antes}`, por, ahora).run().catch(() => {});
  return true;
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

// ---------- A reply written by Claude (Eric, 16 Dec 2026) ----------
// Tito is asked, as the team, for what he knows about what the person asked (his knowledge in Chatbase is the one kept
// up to date: menus, prices, hours, policies, links); Claude writes the reply in our voice from that and the public
// links, for the channel it goes out on. It is kept as the conversation's draft, which a person edits and sends.
const CANAL_TXT = { correo: 'correo', chat: 'chat', manual: 'mensaje' };
export const SISTEMA_RESPUESTA = `Escribes, como el equipo de Bodega Dos Búhos (San Miguel de Allende), la respuesta a una persona que nos escribió. La revisa y la manda alguien del equipo.
- En el idioma en que escribió la persona. Cálida, directa y concreta; sin frases hechas de publicidad, sin exagerar, sin emojis.
- Primero contesta exactamente lo que preguntó; luego, en una o dos frases, lo que hace especial venir: viñedo orgánico certificado a 2,000 m, la huerta, una cocina de lo que da el rancho y los ranchos cercanos, la comida bajo los mezquites con el viñedo al fondo, cada plato con su vino. Solo lo que venga al caso.
- Usa solo los datos y las reglas de Tito y las ligas que te damos; en a quién se manda cada persona y en contactos, sigue sus reglas al pie de la letra. Nunca inventes precios, platillos, horarios ni políticas; si falta un dato, di que el equipo lo confirma.
- Incluye la liga exacta para reservar lo que le interesa (como URL sola, sin formato) y, si ayuda, la del menú o la de la experiencia. A lo más 3 ligas: solo las que contestan lo que pidió.
- Breve: un correo de no más de 140 palabras; un mensaje de no más de 55. Solo lo que la persona necesita para decidir y reservar: no agregues políticas o detalles que no preguntó (tolerancias, confirmaciones, letra chica).
- Nunca hables de lo que el equipo puede o no puede ver, saber o revisar (sistemas, disponibilidad, "desde aquí", Tito). Si los horarios libres se ven al reservar, basta con la liga.
- De 10 personas o menos no es eventos, aunque pidan visita y comida juntas: se reserva en línea y tú ofreces hacerles la reservación. Nunca ofrezcas transporte ni paquetes que no existen.
- Eventos, bodas y grupos de más de 10: no des precios; di que alguien del equipo de eventos le escribe para conocer la fecha, el número de personas y lo que busca, y ofrece una llamada.
- Correo: empieza con "Hola <nombre>:" (o "Hi <name>," en inglés), de 2 a 4 párrafos cortos, y cierra con "Saludos,\nEquipo Dos Búhos". WhatsApp, Instagram o Messenger: de 2 a 4 líneas cortas, sin asunto, cierra con "— Dos Búhos".
- Para cerrar (Eric, 20 dic 2026: cada respuesta es para que reserve): termina siempre con un solo siguiente paso claro, la liga para reservar o una pregunta que se conteste en una línea ("¿Les apartamos la mesa a la 1:15?"). Ofrece hacerle la reservación nosotros: que conteste con la fecha, la hora, cuántas personas y su nombre. Urgencia solo si es verdad y viene al caso (fin de año, fines de semana, grupos), en una frase y sin presionar. Nada de descuentos ni regalos que no estén en los datos o en las indicaciones del equipo.
- Un poco de romance, sin ser empalagosa (Eric, 20 dic 2026): una frase cálida y concreta de cómo se ve y se siente venir ahora, con lo que dice "Temporada" (el viñedo, la luz, la carta de temporada de la cocina, la comida bajo los mezquites). Que dé ganas de venir; nunca inventes cosechas, platillos ni eventos que no estén en los datos.
- Seguimiento (cuando la etapa dice que ya le contestamos y no ha vuelto a escribir): no repitas lo que ya le dijimos. De 3 a 5 líneas: retoma en una frase lo que quería, la urgencia si es real, las ligas para reservar y la oferta de hacerle la reservación, y cierra con una pregunta. Sin reproches ni "solo quería saber si".
- Texto plano, sin markdown. Entrega la respuesta con la herramienta respuesta.`;
const HERRAMIENTA_R = { name: 'respuesta', description: 'La respuesta lista para mandar', input_schema: { type: 'object', required: ['texto'], properties: { texto: { type: 'string' } } } };

/** What the estate is like this time of year, for the draft's one warm sentence (San Miguel, 2,000 m; harvest in
 *  August and September). Only what is true every year: the draft adds nothing it is not given. */
export function temporada(ahora) {
  const m = new Date(ahora - 6 * 3_600_000).getUTCMonth() + 1;
  if (m === 12 || m <= 2) return 'invierno: días soleados y tardes frescas, el viñedo en reposo, la carta de temporada de la cocina; en diciembre, las fiestas de fin de año';
  if (m <= 5) return 'primavera: el viñedo brotando, días cálidos y luminosos, comer afuera bajo los mezquites';
  if (m <= 7) return 'principios de verano y lluvias: el viñedo verde y las uvas creciendo, tardes frescas después de la lluvia';
  if (m <= 9) return 'vendimia: la cosecha de uva en el viñedo, el viñedo verde y cargado';
  return 'otoño, después de la vendimia: el viñedo cambiando de color, días templados y la carta de temporada de la cocina';
}
// "Otra versión" can carry the team's note (Eric, 20 Dec 2026: "for this client I might suggest to comp their visit"):
// it is followed over the general rules, with the last draft to correct; Claude still invents no fact Tito did not give.
/** mejorar: a short reply the team wrote, to be fleshed out (Eric, 21 Dec 2026: "I can write a brief one, and then Claude
 *  can just flesh it out and make it more persuasive and nice"): its decisions and offers stay, with Tito's facts only. */
export async function borradorConversacion(env, id, ahora, fetcher = fetch, nota = '', mejorar = '') {
  const c = await detalle(env, id); if (!c) return null;
  const key = await secreto(env.ANTHROPIC_API_KEY); if (!key) throw new Error('Falta ANTHROPIC_API_KEY.');
  const msgs = (c.mensajes || []).filter((m) => m && m.t), suyos = msgs.filter((m) => m.r === 'u').slice(-4).map((m) => String(m.t).slice(0, 1500));
  const canal = c.canal === 'correo' ? 'correo' : c.fuente && c.fuente !== 'Widget or Iframe' ? c.fuente : 'el chat del sitio web';
  const pidio = [c.pregunta, c.resumen].filter(Boolean).join('. ');
  // Tito's own rules (who handles what, contacts, policies) ride along with his facts, so drafts and Tito never disagree
  // (Eric, 20 Dec 2026: "we need to be working from the same thing").
  const [datos, reglas] = await Promise.all([preguntarTito(env, `Consulta interna del equipo de Dos Búhos; no es un huésped. Una persona escribió por ${canal}. Lo que pidió: ${pidio || '(sin resumen)'}. Sus palabras: ${suyos.join(' / ').slice(0, 1800)}. Dame todos los datos que tengas para contestarle bien: lo que ofrecemos para eso, precios, días y horarios, políticas y las ligas exactas para reservar o ver más.`, fetcher), instruccionesTito(env, fetcher)]);
  // where the lead stands: a first answer, or a follow-up to someone we already answered who went quiet (the closer's job)
  const ultimo = msgs[msgs.length - 1], yaContestamos = PIPELINE.has(c.estado) || (!!ultimo && ultimo.r !== 'u');
  const callado = yaContestamos && c.estadoEn && ahora - c.estadoEn > 86_400_000 ? Math.floor((ahora - c.estadoEn) / 86_400_000) : 0;
  const etapa = yaContestamos ? `seguimiento: ya le contestamos${callado ? ` hace ${callado} ${callado === 1 ? 'día' : 'días'}` : ''} y no ha vuelto a escribir; escribe un seguimiento corto para que reserve`
    : 'primera respuesta a lo que preguntó';
  const texto = [`Canal de la respuesta: ${c.canal === 'correo' ? 'correo (en el mismo hilo)' : canal === 'el chat del sitio web' ? 'WhatsApp o correo, a su contacto' : canal}`,
    `Etapa: ${etapa}`, `Temporada: ${temporada(ahora)}`,
    `Nombre: ${c.nombre || '(no lo sabemos)'}`, `Tipo de persona: ${c.quien || 'huésped'} · Tema: ${c.area || 'otro'}`, `Lo que pidió (resumen): ${pidio || '(sin resumen)'}`,
    `Conversación (u = la persona, b = ${c.canal === 'correo' ? 'nosotros' : 'Tito, nuestro asistente'}):\n${msgs.slice(-12).map((m) => `${m.r}: ${String(m.t).slice(0, 1500)}`).join('\n')}`,
    `Datos de Tito, nuestra fuente de verdad:\n${datos || '(Tito no contestó: no des precios, horarios ni platillos; di que el equipo confirma los detalles)'}`,
    ...(reglas ? [`Reglas de Tito, las mismas para él y para el equipo (síguelas en datos, contactos, políticas y a quién se manda cada persona; su manera de hablar no):\n${reglas}`] : []),
    `Ligas públicas que puedes usar:\n${LIGAS.map((l) => `- ${l.titulo}: ${l.url}`).join('\n')}`,
    ...(String(mejorar || '').trim() ? [`El equipo escribió esta respuesta, corta y a su manera. Mejórala: el mismo mensaje y lo mismo que decide u ofrece (no lo cambies ni lo contradigas), dicho más completo, cálido y convincente para que reserve, con el largo y el tono que pide el canal. Puedes sumar solo datos de Tito y ligas de la lista; no inventes otros:\n${String(mejorar).trim().slice(0, 3000)}`] : []),
    ...(String(nota || '').trim() ? [`Indicaciones del equipo para esta versión (síguelas; pesan más que las reglas generales, pero no inventes datos que no tenemos): ${String(nota).trim().slice(0, 600)}`,
      ...(c.borrador ? [`La versión anterior, para rehacerla con esas indicaciones:\n${String(c.borrador).slice(0, 3000)}`] : [])] : [])].join('\n\n');
  const r = await fetcher('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    // the same shape as the Reseñas call (this model takes no forced tool_choice: a forced tool returned 400)
    body: JSON.stringify({ model: env.AI_MODEL || 'claude-sonnet-5-5', max_tokens: 8000, system: SISTEMA_RESPUESTA, thinking: { type: 'between_tools' }, tools: [HERRAMIENTA_R], messages: [{ role: 'user', content: texto }] }) });
  if (!r.ok) throw new Error(`Claude ${r.status}: ${(await r.text()).slice(0, 120)}`);
  const j = await r.json(), uso = (j.content || []).find((x) => x.type === 'tool_use');
  const t = String(uso ? uso.input?.texto || '' : (j.content || []).filter((x) => x.type === 'text').map((x) => x.text).join('')).trim().slice(0, 6000);
  if (!t) return null;
  await env.DB.prepare('UPDATE conversaciones SET borrador=?, borrador_en=? WHERE id=?').bind(t, ahora, id).run();
  return t;
}
/** A draft written or changed by a person: kept as is. */
export async function guardarBorrador(env, id, texto, ahora) {
  const r = await env.DB.prepare('UPDATE conversaciones SET borrador=?, borrador_en=? WHERE id=?').bind(String(texto || '').slice(0, 6000), ahora, id).run();
  return !!(r && r.meta && r.meta.changes);
}
