// Wine sales leads from Pulso (Worker reservaciones): conversations by chat or email tagged wine, wholesale or club that
// still need a person. Eric sees them in Spark and turns each into a task for a rep; the task and its result are written
// to the conversation's history in Pulso, so both apps tell the same story (Eric, 9 Dec 2026).
const AREAS = ['vino', 'mayoreo', 'club'];
// Pulso's owner keys and Spark's people. A rep sees the leads Pulso gave him; admins see all of them.
export const DE_PULSO = { joseluis: 'José Luis', carlos: 'Carlos', eric: 'Eric' };
const CERRADO = "('ganada','perdida','resuelto','descartado')";

/** Open wine leads, newest activity first. Without the Pulso binding (tests, local), none. */
export async function leadsAbiertos(env) {
  if (!env.PULSO) return [];
  const r = await env.PULSO.prepare(`SELECT id, nombre, canal, fuente, creada, actualizada, contacto, pregunta, motivo, resumen, estado, prioridad, valor, area, asignado
    FROM conversaciones WHERE area IN (${AREAS.map(() => '?').join(',')}) AND unida_a = '' AND estado NOT IN ${CERRADO} AND (seguimiento = 1 OR estado <> '')
    ORDER BY actualizada DESC LIMIT 100`).bind(...AREAS).all().catch(() => ({ results: [] }));
  return (r.results || []).map((l) => ({ ...l, de: DE_PULSO[l.asignado] || '' }));
}

// The people a lead can belong to, as Pulso names them (reservaciones/src/conversaciones.js: EQUIPO).
const EN_PULSO = { joseluis: 'José Luis Zamora', carlos: 'Carlos Tapia' };
/** A lead someone on the team brings in by hand (a restaurant Eric visited, someone who asked at a tasting). It is added to
 *  Pulso the way Pulso's own "Agregar a mano" adds one (reservaciones/src/conversaciones.js: nuevaManual and asignar), so both
 *  apps keep one list. de: the Spark person it belongs to; '' leaves it to Pulso's own hand-out by area. It answers the
 *  lead's id, or '' when there is no Pulso to add it to. */
export async function nuevoLead(env, { nombre, pide, contacto = '', area = 'mayoreo', valor = 0, de = '' }, quien, ahora = Date.now()) {
  if (!env.PULSO || !AREAS.includes(area) || !String(nombre || '').trim() || !String(pide || '').trim()) return '';
  const id = `mn:${ahora.toString(36)}${Math.random().toString(36).slice(2, 6)}`, v = Math.round(Number(valor) || 0), k = Object.keys(EN_PULSO).find((x) => DE_PULSO[x] === de) || '', por = String(quien || '').slice(0, 80);
  const nota = (texto, en) => env.PULSO.prepare('INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES (?, ?, ?, ?, ?)').bind(id, 'pendiente', texto, por, en);
  await env.PULSO.batch([env.PULSO.prepare(`INSERT INTO conversaciones (id, canal, fuente, creada, actualizada, contacto, firma, calificada, resultado, tema, pregunta, resumen, seguimiento, motivo, nombre, quien, prioridad, area, area_fija, estado, nota, atiende, estado_en, valor, valor_base, valor_fijo, asignado, ruta_en, ruta_por)
      VALUES (?, 'manual', 'Agregada a mano', ?, ?, ?, 'manual', ?, 'a_humano', 'otro', ?, '', 1, '', ?, 'otro', 'media', ?, 1, 'pendiente', '', ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(id, ahora, ahora, String(contacto || '').trim().slice(0, 120), ahora, String(pide).trim().slice(0, 240), String(nombre).trim().slice(0, 80), area, por, ahora, v > 0 ? v : null, v > 0 ? `Puesto por ${por.slice(0, 60)}` : '', v > 0 ? 1 : 0, k, k ? ahora : null, k ? por : ''),
    nota(`Agregada en Spark: ${String(pide).trim().slice(0, 460)}`, ahora), ...(k ? [nota(`Asignada a ${EN_PULSO[k]}`, ahora + 1)] : [])]);
  return id;
}

/** Whose lead this is in Pulso, as a Spark person (or '' if nobody's). */
export async function duenoDe(env, id) {
  if (!env.PULSO) return '';
  const f = await env.PULSO.prepare('SELECT asignado FROM conversaciones WHERE id = ?').bind(id).first();
  return f ? DE_PULSO[f.asignado] || '' : '';
}

/** One line in the conversation's history in Pulso; with estado, the conversation also moves to that state. */
export async function anotarEnPulso(env, id, { nota, quien, estado = '' }, ahora = Date.now()) {
  if (!env.PULSO || !id) return false;
  const st = [env.PULSO.prepare('INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES (?, ?, ?, ?, ?)').bind(id, estado, String(nota).slice(0, 440), String(quien).slice(0, 80), ahora)];
  if (estado) st.push(env.PULSO.prepare(`UPDATE conversaciones SET estado = ?, estado_en = ?, atiende = ? WHERE id = ? AND estado NOT IN ${CERRADO}`).bind(estado, ahora, String(quien).slice(0, 80), id));
  await env.PULSO.batch(st);
  return true;
}
