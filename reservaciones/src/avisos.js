// The red dot on Mensajes (Eric, 19 Dec 2026: "leads that nobody's answered that seem important... a little flashing red
// dot somewhere. Once you see the screen once, it won't show again until there's another thing in the inbox").
// Important: Claude graded it high priority (a possible big sale or something urgent: an event, a wedding, a group, a tour
// operator, a booking that failed, a complaint) or it is worth $10,000 or more. Unanswered: nobody has written back yet,
// or the person wrote again after our last step. The dot shows while one of them arrived after the person last opened
// Mensajes; opening it puts the dot away until the next one.
export const VALOR_IMPORTANTE = 10_000;   // pesos

const IMPORTANTES = `SELECT COUNT(*) AS n, MAX(actualizada) AS ultima FROM conversaciones
  WHERE COALESCE(unida_a, '') = '' AND seguimiento = 1
    AND NOT (canal = 'correo' AND resultado = 'fuera_de_tema')
    AND (prioridad = 'alta' OR COALESCE(valor, 0) >= ?)
    AND (COALESCE(estado, '') IN ('', 'pendiente')
      OR (estado IN ('contactado', 'propuesta') AND estado_en IS NOT NULL AND actualizada > estado_en + 60000))`;

/** What the dot needs for one person: how many important leads wait, when the last one arrived, and whether it is new to them. */
export async function avisoMensajes(db, email) {
  const [r, v] = await Promise.all([db.prepare(IMPORTANTES).bind(VALOR_IMPORTANTE).first(),
    db.prepare("SELECT visto FROM avisos_visto WHERE email = ? AND que = 'mensajes'").bind(String(email || '').toLowerCase()).first()]);
  const n = (r && r.n) || 0, ultima = (r && r.ultima) || 0, visto = (v && v.visto) || 0;
  return { n, ultima, visto, punto: n > 0 && ultima > visto };
}

/** The red dot on Programas (Eric, 20 Dec 2026: flyers made in the background, "come back ... and you'll see it"): a
 *  flyer finished (ready, or stopped with a reason) since the person last opened Programas. Their own flyers; for those
 *  who approve flyers (Eric, Diana), everyone's. */
export async function avisoFlyers(db, email, todos) {
  const e = String(email || '').toLowerCase(); if (!e) return null;
  const v = await db.prepare("SELECT visto FROM avisos_visto WHERE email = ? AND que = 'programas'").bind(e).first(), visto = (v && v.visto) || 0;
  const r = await db.prepare(`SELECT COUNT(*) AS n, MAX(listo) AS ultima FROM flyers WHERE estado != 'descartado' AND trabajo = '' AND listo > ?${todos ? '' : ' AND por_email = ?'}`)
    .bind(...(todos ? [visto] : [visto, e])).first().catch(() => null);
  const n = (r && r.n) || 0;
  return { n, ultima: (r && r.ultima) || 0, visto, punto: n > 0 };
}

/** The person opened the section: its dot goes away until something newer arrives. */
export async function marcarVisto(db, email, que, ahora) {
  if (!['mensajes', 'programas'].includes(que) || !email) return false;
  await db.prepare(`INSERT INTO avisos_visto (email, que, visto) VALUES (?, ?, ?)
    ON CONFLICT(email, que) DO UPDATE SET visto = MAX(visto, excluded.visto)`).bind(String(email).toLowerCase(), que, ahora).run();
  return true;
}
