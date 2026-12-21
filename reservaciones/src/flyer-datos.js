// A flyer's official facts (Eric, 20 Dec 2026: "the ads should be created with generic information, with generic
// dates, but there should be a place where the dates can be filled in and it can be recreated with the official dates
// and prices"). Kept per program (the flyers' llave) in flyer_datos; prefilled from the program; given to Claude as
// "DATOS OFICIALES" when there are any, else Claude writes generic wording ("Viernes de enero", "Cupo limitado").
//   GET  /flyer/datos?llave=   { guardados (or null), sugeridos (from the program) }
//   POST /flyer/datos          { llave, datos } saves them; the sheet then asks for the rewrite (a change, or a rebuild)
export const CAMPOS = [['fechas', 'Fechas'], ['horario', 'Horario'], ['precio', 'Precio por persona'], ['lugares', 'Lugares'], ['reservar', 'Cómo reservar']];
const corto = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
export const limpiarDatos = (d) => Object.fromEntries(CAMPOS.map(([k]) => [k, corto(d && d[k], 300)]));
const hay = (d) => !!d && CAMPOS.some(([k]) => d[k]);

export async function leerDatos(db, llave) {
  const r = await db.prepare('SELECT datos FROM flyer_datos WHERE llave=?').bind(String(llave || '')).first().catch(() => null);
  if (!r) return null; try { const d = limpiarDatos(JSON.parse(r.datos)); return hay(d) ? d : null; } catch { return null; }
}
export async function guardarDatos(db, llave, datos, quien, ahora) {
  const d = limpiarDatos(datos);
  if (!hay(d)) { await db.prepare('DELETE FROM flyer_datos WHERE llave=?').bind(String(llave)).run(); return null; }
  await db.prepare('INSERT INTO flyer_datos (llave, datos, por, actualizado) VALUES (?, ?, ?, ?) ON CONFLICT(llave) DO UPDATE SET datos=excluded.datos, por=excluded.por, actualizado=excluded.actualizado')
    .bind(String(llave), JSON.stringify(d), corto(quien, 120), ahora).run();
  return d;
}
/** What Claude reads: the official facts to use as they are, or the rule to stay generic. */
export const textoDatos = (d) => (hay(d)
  ? `DATOS OFICIALES (los escribió el equipo; úsalos tal cual, con estas palabras y números, y no pongas otros):\n${CAMPOS.filter(([k]) => d[k]).map(([k, n]) => `${n}: ${d[k]}`).join('\n')}`
  : 'DATOS OFICIALES: todavía no hay. Escribe el flyer con datos genéricos: el mes o el día de la semana en vez de una fecha ("Viernes de enero", "Todos los sábados"), "Cupo limitado" en vez de un número de lugares, y sin precio ni hora exacta salvo que estén arriba como datos del programa. Nunca escribas [DEFINIR]: el equipo pone los datos oficiales después y el flyer se rehace con ellos.');
/** The change asked of Claude for a flyer laid out in Pulso: the same design and picture, the official facts in the text. */
export const pedidoDatos = (d) => `Pon los datos oficiales en el texto del flyer, cada uno en su lugar, y quita cualquier dato genérico o [DEFINIR] que ya no haga falta. No cambies la imagen ni el diseño (fuentes, colores, posiciones), solo el texto; si una línea queda más larga, ajusta el tamaño para que quepa. Datos oficiales: ${CAMPOS.filter(([k]) => d[k]).map(([k, n]) => `${n}: ${d[k]}`).join('; ')}.`;
