// Wine sales leads from Pulso (Worker reservaciones): conversations by chat or email tagged wine, wholesale or club that
// still need a person. Eric sees them in Spark and turns each into a task for a rep; the task and its result are written
// to the conversation's history in Pulso, so both apps tell the same story (Eric, 9 Dec 2026).
const AREAS = ['vino', 'mayoreo', 'club'];
const CERRADO = "('ganada','perdida','resuelto','descartado')";

/** Open wine leads, newest activity first. Without the Pulso binding (tests, local), none. */
export async function leadsAbiertos(env) {
  if (!env.PULSO) return [];
  const r = await env.PULSO.prepare(`SELECT id, nombre, canal, fuente, creada, actualizada, contacto, pregunta, motivo, resumen, estado, prioridad, valor, area
    FROM conversaciones WHERE area IN (${AREAS.map(() => '?').join(',')}) AND unida_a = '' AND estado NOT IN ${CERRADO} AND (seguimiento = 1 OR estado <> '')
    ORDER BY actualizada DESC LIMIT 100`).bind(...AREAS).all().catch(() => ({ results: [] }));
  return r.results || [];
}

/** One line in the conversation's history in Pulso; with estado, the conversation also moves to that state. */
export async function anotarEnPulso(env, id, { nota, quien, estado = '' }, ahora = Date.now()) {
  if (!env.PULSO || !id) return false;
  const st = [env.PULSO.prepare('INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES (?, ?, ?, ?, ?)').bind(id, estado, String(nota).slice(0, 440), String(quien).slice(0, 80), ahora)];
  if (estado) st.push(env.PULSO.prepare(`UPDATE conversaciones SET estado = ?, estado_en = ?, atiende = ? WHERE id = ? AND estado NOT IN ${CERRADO}`).bind(estado, ahora, String(quien).slice(0, 80), id));
  await env.PULSO.batch(st);
  return true;
}
