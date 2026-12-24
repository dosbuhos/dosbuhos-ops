// Lechuza pictures on request (Eric, 24 Dec 2026: the sparkling-wine flyer, with his Chrome not connected). Claude writes
// a prompt into lechuza_encargos with the D1 tool; every cron run (five minutes) makes the oldest waiting one with the same
// OpenAI model and key as the flyer maker (src/flyer.js) and keeps it in lechuza_encargo_partes, where Claude reads it
// back. The key never leaves Cloudflare. One picture per run, so a run never waits on more than one.
import { generar, editar } from './flyer.js';

const PARTE = 900_000;                       // base64 characters per row (D1 rows stay under 2 MB)
const ATASCADO = 20 * 60_000;                // a picture still "haciendo" after this failed without saying so

export async function leerEncargo(db, id) {
  return ((await db.prepare('SELECT datos FROM lechuza_encargo_partes WHERE encargo_id=? ORDER BY parte').bind(id).all()).results || []).map((r) => r.datos).join('');
}

export async function hacerEncargos(env, ahora, { gen = generar, edit = editar } = {}) {
  const db = env.DB;
  await db.prepare("UPDATE lechuza_encargos SET estado='error', error='Se quedó a medias; vuelve a pedirlo.' WHERE estado='haciendo' AND empezado < ?").bind(ahora - ATASCADO).run();
  const e = await db.prepare("SELECT * FROM lechuza_encargos WHERE estado='pendiente' ORDER BY id LIMIT 1").first();
  if (!e) return { ok: true, hechos: 0 };
  const tomado = await db.prepare("UPDATE lechuza_encargos SET estado='haciendo', empezado=? WHERE id=? AND estado='pendiente'").bind(ahora, e.id).run();
  if (!tomado.meta.changes) return { ok: true, hechos: 0 };   // another run took it
  try {
    let b64;
    if (e.base) {
      const base = await leerEncargo(db, e.base);
      if (!base) throw new Error(`El encargo ${e.base} no tiene imagen que editar.`);
      b64 = await edit(env, base, e.prompt);
    } else b64 = await gen(env, e.prompt);
    const partes = []; for (let i = 0; i < b64.length; i += PARTE) partes.push(b64.slice(i, i + PARTE));
    await db.batch([...partes.map((d, i) => db.prepare('INSERT INTO lechuza_encargo_partes (encargo_id, parte, datos) VALUES (?, ?, ?)').bind(e.id, i, d)),
      db.prepare("UPDATE lechuza_encargos SET estado='listo', listo=? WHERE id=?").bind(Date.now(), e.id)]);
    return { ok: true, hechos: 1, id: e.id };
  } catch (x) {
    const m = String((x && x.message) || x).slice(0, 500);
    await db.prepare("UPDATE lechuza_encargos SET estado='error', error=? WHERE id=?").bind(m, e.id).run();
    return { ok: false, error: m };
  }
}
