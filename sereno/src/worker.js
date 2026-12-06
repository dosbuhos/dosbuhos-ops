// Sereno — the winery's weather stations, kept in our own database.
// The cron reads Weather Underground (src/colecta.js); the page and the downloads read D1. Nothing here writes on a
// request: every route is a GET, and the key is only used by the cron.
//   GET /api/estado                                   how the collector is doing, per station
//   GET /api/ahora?e=ID                               the last reading, today so far and yesterday
//   GET /api/serie?e=ID&dias=1..14                    points for the charts (the archive, then the live readings after it)
//   GET /api/dias?e=ID&desde=YYYY-MM-DD&hasta=...     day summaries (default: the last 30 days)
//   GET /api/meses?e=ID                               month summaries
//   GET /api/csv?e=ID&t=dias|historial|lecturas&desde=...&hasta=...   download
import { correr } from './colecta.js';
import { estado, estacion, ahoraMismo, serie, dias, meses, csv, TABLAS, diasEntre } from './consultas.js';
import { esFecha, diaLocal, sumarDias } from './fechas.js';

const CABECERAS = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...CABECERAS } });
const mal = (msg, status = 400) => json({ error: msg }, status);
const MAX_DIAS = 1100;   // three years of day summaries, or of a download, in one request

async function api(request, env, url) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return mal('Solo lectura', 405);
  const p = url.pathname.replace(/^\/api/, ''), q = url.searchParams, db = env.DB;
  const ahora = Math.floor(Date.now() / 1000), hoy = diaLocal(ahora);

  if (p === '/estado') return json(await estado(db, ahora));

  const e = await estacion(db, q.get('e'));
  if (!e) return mal('No existe esa estación', 404);

  if (p === '/ahora') return json(await ahoraMismo(db, e, ahora));
  if (p === '/serie') {
    const n = Number(q.get('dias') || 1);
    if (!Number.isInteger(n) || n < 1 || n > 14) return mal('Días inválidos (1 a 14)');
    return json(await serie(db, e, n, ahora));
  }
  if (p === '/meses') return json({ estacion: e.id, meses: await meses(db, e) });

  if (p === '/dias' || p === '/csv') {
    const hasta = q.get('hasta') || hoy, desde = q.get('desde') || sumarDias(hasta, -29);
    if (!esFecha(desde) || !esFecha(hasta) || desde > hasta) return mal('Fechas inválidas');
    if (diasEntre(desde, hasta) > MAX_DIAS) return mal(`El periodo no puede pasar de ${MAX_DIAS} días`);
    if (p === '/dias') return json({ estacion: e.id, desde, hasta, dias: await dias(db, e, desde, hasta) });
    const t = q.get('t') || 'dias';
    if (!TABLAS[t]) return mal('Tabla inválida (dias, historial o lecturas)');
    return new Response(csv(db, e, t, desde, hasta), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="sereno-${e.id}-${t}-${desde}-a-${hasta}.csv"`, ...CABECERAS } });
  }
  return mal('No existe', 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try { return await api(request, env, url); } catch (e) { console.log('api', url.pathname, String((e && e.stack) || e)); return mal('Algo falló. Intenta de nuevo.', 500); }
  },
  // Awaited (not waitUntil): while the archive is being filled a run makes a dozen calls and can take longer than waitUntil allows.
  async scheduled(c, env) {
    try {
      const r = await correr(env, c?.scheduledTime || Date.now());
      if (!r.ok) console.log('colecta', JSON.stringify(r));
    } catch (e) { console.log('colecta', String((e && e.stack) || e)); }
  },
};
