// Sereno — the winery's weather stations, kept in our own database.
// The cron reads Weather Underground, the forecast and the area's climate (src/colecta.js); the page and the
// downloads read D1. Nothing here writes on a request: every route is a GET, and the key is only used by the cron.
//   GET /api/estado                                   how the collector and the outside sources are doing, per station
//   GET /api/ahora?e=ID                               the last reading, today so far, yesterday and their context
//   GET /api/serie?e=ID&dias=N | &desde=EPOCH&hasta=EPOCH   points for the charts (the archive, then the live readings)
//   GET /api/pronostico?e=ID                          hour by hour, day by day from two sources, frost nights, scores
//   GET /api/diario?e=ID&desde=YYYY-MM-DD&hasta=...   every day as a short row (default: the whole record)
//   GET /api/dias?e=ID&desde=...&hasta=...            day summaries as objects (default: the last 30 days)
//   GET /api/meses?e=ID                               month summaries
//   GET /api/historico?e=ID&anio=&mes=0..12&hasta=   one stretch of the calendar in every year since 1981, area and station
//   GET /api/regiones                                 monthly normals of wine regions and of each station's spot
//   GET /api/clima?e=ID                               the area's normals and records since 1981, and the station's offset
//   GET /api/alfombra?e=ID&desde=...&hasta=...&m=temp|lluvia|viento|sol|humedad|presion   one measure hour by hour
//   GET /api/rosa?e=ID&desde=...&hasta=...            wind rose of a period
//   GET /api/csv?e=ID&t=dias|horas|historial|lecturas&desde=...&hasta=...   download
import { correr } from './colecta.js';
import { estado, estacion, ahoraMismo, serie, dias, diario, meses, clima, alfombra, rosa, pronostico, historico, csv, TABLAS, MEDIDAS_ALFOMBRA, diasEntre } from './consultas.js';
import { esFecha, diaLocal, sumarDias } from './fechas.js';
import { regiones } from './regiones.js';

const CABECERAS = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff' };
const json = (o, status = 200, cache = null) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...CABECERAS, ...(cache ? { 'cache-control': cache } : {}) } });
const mal = (msg, status = 400) => json({ error: msg }, status);
const MAX_DIAS = 1100;   // three years of day summaries, or of a download, in one request
const MAX_DIARIO = 3700; // ten years of short day rows
const MAX_SERIE_S = 15 * 86_400;

async function api(request, env, url) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return mal('Solo lectura', 405);
  const p = url.pathname.replace(/^\/api/, ''), q = url.searchParams, db = env.DB;
  const ahora = Math.floor(Date.now() / 1000), hoy = diaLocal(ahora);

  if (p === '/estado') return json(await estado(db, ahora));
  if (p === '/regiones') return json(await regiones(db), 200, 'private, max-age=3600');

  const e = await estacion(db, q.get('e'));
  if (!e) return mal('No existe esa estación', 404);

  if (p === '/ahora') return json(await ahoraMismo(db, e, ahora));
  if (p === '/serie') {
    const hasta = q.has('hasta') ? Number(q.get('hasta')) : ahora, desde = q.has('desde') ? Number(q.get('desde')) : hasta - Number(q.get('dias') || 1) * 86_400;
    if (!Number.isFinite(desde) || !Number.isFinite(hasta) || !(desde < hasta) || hasta - desde > MAX_SERIE_S) return mal('Periodo inválido (hasta 15 días)');
    return json(await serie(db, e, Math.floor(desde), Math.floor(hasta), ahora));
  }
  if (p === '/pronostico') return json(await pronostico(db, e, ahora));
  if (p === '/historico') {
    const anio = Number(q.get('anio') || hoy.slice(0, 4)), mes = Number(q.get('mes') || 0), hasta = q.get('hasta');
    if (!Number.isInteger(anio) || anio < 1981 || anio > 2100 || !Number.isInteger(mes) || mes < 0 || mes > 12 || (hasta && !(mes ? /^\d{1,2}$/ : /^\d{2}-\d{2}$/).test(hasta))) return mal('Periodo inválido');
    return json(await historico(db, e, anio, mes, hasta), 200, 'private, max-age=900');
  }
  if (p === '/clima') return json(await clima(db, e), 200, 'private, max-age=1800');
  if (p === '/meses') return json({ estacion: e.id, meses: await meses(db, e) });

  if (['/dias', '/csv', '/diario', '/alfombra', '/rosa'].includes(p)) {
    const largo = p === '/diario';
    const hasta = q.get('hasta') || hoy, desde = q.get('desde') || (largo ? [e.backfill_from || hoy, sumarDias(hasta, -(MAX_DIARIO - 1))].sort()[1] : sumarDias(hasta, p === '/alfombra' || p === '/rosa' ? -364 : -29));
    if (!esFecha(desde) || !esFecha(hasta) || desde > hasta) return mal('Fechas inválidas');
    const tope = largo ? MAX_DIARIO : p === '/alfombra' ? 366 : p === '/rosa' ? 800 : MAX_DIAS;
    if (diasEntre(desde, hasta) > tope) return mal(`El periodo no puede pasar de ${tope} días`);
    if (p === '/dias') return json({ estacion: e.id, desde, hasta, dias: await dias(db, e, desde, hasta) });
    if (p === '/diario') return json(await diario(db, e, desde, hasta));
    if (p === '/rosa') return json(await rosa(db, e, desde, hasta));
    if (p === '/alfombra') {
      const m = q.get('m') || 'temp';
      if (!MEDIDAS_ALFOMBRA.includes(m)) return mal(`Medida inválida (${MEDIDAS_ALFOMBRA.join(', ')})`);
      return json(await alfombra(db, e, desde, hasta, m));
    }
    const t = q.get('t') || 'dias';
    if (!TABLAS[t]) return mal(`Tabla inválida (${Object.keys(TABLAS).join(', ')})`);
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
      const r = await correr(env, c?.scheduledTime || Date.now(), fetch, { extras: true });
      if (!r.ok) console.log('colecta', JSON.stringify(r));
    } catch (e) { console.log('colecta', String((e && e.stack) || e)); }
  },
};
