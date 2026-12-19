// Private events on the Programas calendar (Eric, 18 Dec 2026): a confirmed event (a birthday for 62, a wedding) shows
// on its day in its own colour, beside the bookings, so the month reads how busy the kitchen really is. Typed in by hand
// until Michael's events calendar syncs (README, Roadmap). Counts and a few words only: no client name or contact.
//   eventosEntre(db, desde, hasta) -> [{ id, fecha, hora, personas, que }]
//   guardarEvento(db, b, quien, ahora) -> { ok, id } | { ok: false, error }
//   quitarEvento(db, id) -> { ok } | { ok: false, error }
const todos = async (db, sql, ...b) => (await db.prepare(sql).bind(...b).all()).results || [];
const FECHA = /^\d{4}-\d{2}-\d{2}$/, HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function eventosEntre(db, desde, hasta) {
  const xs = await todos(db, 'SELECT id, fecha, hora, personas, que FROM eventos_privados WHERE fecha BETWEEN ? AND ? ORDER BY fecha, hora, id', desde, hasta);
  return xs.map((x) => ({ id: x.id, fecha: x.fecha, hora: x.hora || '', personas: Number(x.personas) || 0, que: x.que || '' }));
}

export async function guardarEvento(db, b = {}, quien = '', ahora = Date.now()) {
  const fecha = String(b.fecha || ''), hora = String(b.hora || '').trim(), personas = Math.round(Number(b.personas));
  const que = String(b.que || '').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Evento privado';
  if (!FECHA.test(fecha) || Number.isNaN(Date.parse(`${fecha}T12:00:00Z`))) return { ok: false, error: 'Falta la fecha.' };
  if (!(personas >= 1 && personas <= 2000)) return { ok: false, error: 'Pon cuántas personas: de 1 a 2,000.' };
  if (hora && !HORA.test(hora)) return { ok: false, error: 'La hora va así: 15:00.' };
  if (b.id) {
    const r = await db.prepare('UPDATE eventos_privados SET fecha = ?, hora = ?, personas = ?, que = ? WHERE id = ?').bind(fecha, hora, personas, que, Number(b.id)).run();
    return r.meta && r.meta.changes ? { ok: true, id: Number(b.id) } : { ok: false, error: 'Ese evento ya no está.' };
  }
  const r = await db.prepare('INSERT INTO eventos_privados (fecha, hora, personas, que, origen, creado, por) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id')
    .bind(fecha, hora, personas, que, 'manual', ahora, String(quien).slice(0, 80)).first();
  return { ok: true, id: r && r.id };
}

export async function quitarEvento(db, id) {
  const r = await db.prepare('DELETE FROM eventos_privados WHERE id = ?').bind(Number(id)).run();
  return r.meta && r.meta.changes ? { ok: true } : { ok: false, error: 'Ese evento ya no está.' };
}
