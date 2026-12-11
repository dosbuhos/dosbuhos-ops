// Google reviews, read from Pulso's database (binding RESENAS, read-only: this file only SELECTs).
// Pulso syncs the Business Profile every 15 minutes and has Claude read each review for the staff it names.
// Rumbo uses three things: the listing's rating, new reviews per day (all and five-star), and the reviews naming Michael.

const NOMBRES = ['michael', 'mike', 'michael dunlop'];
const diaLocal = (ms) => new Date(ms - 6 * 3600e3).toISOString().slice(0, 10);   // San Miguel is UTC-6 all year

export async function resenas(env, desde) {
  if (!env.RESENAS) return null;
  try {
    const desdeMs = Date.parse(desde + 'T06:00:00Z');
    const [f, d, m] = await Promise.all([
      env.RESENAS.prepare("SELECT promedio, total, ultima FROM resenas_fuentes WHERE fuente = 'google'").first(),
      env.RESENAS.prepare('SELECT fecha, estrellas FROM resenas WHERE muestra = 0 AND fecha >= ?').bind(desdeMs).all(),
      env.RESENAS.prepare("SELECT id, autor, estrellas, fecha, texto, personal FROM resenas WHERE muestra = 0 AND (lower(personal) LIKE '%michael%' OR lower(personal) LIKE '%mike%') ORDER BY fecha DESC LIMIT 60").all(),
    ]);
    const dias = {};
    for (const r of d.results) { const k = diaLocal(r.fecha); dias[k] = dias[k] || { n: 0, n5: 0 }; dias[k].n++; if (r.estrellas === 5) dias[k].n5++; }
    const menciones = [];
    for (const r of m.results) {
      let p = []; try { p = JSON.parse(r.personal || '[]'); } catch {}
      const yo = p.find((x) => NOMBRES.includes(String(x.nombre || '').toLowerCase()));
      if (yo) menciones.push({ fecha: diaLocal(r.fecha), estrellas: r.estrellas, autor: r.autor, tono: yo.tono || '', cita: yo.cita || '', texto: String(r.texto || '').slice(0, 600) });
    }
    return { promedio: f && f.promedio != null ? Math.round(f.promedio * 100) / 100 : null, total: f ? f.total : null, ultima: f ? f.ultima : null, dias, menciones };
  } catch (e) { console.log('resenas:', String(e)); return null; }
}
