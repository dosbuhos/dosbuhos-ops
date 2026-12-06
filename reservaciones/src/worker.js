// Reservaciones — the week's reservations as a manifest (with the guest behind each one) and Parrot's sales beside them.
// Served behind the Hub at /reservaciones/. It reads the growth database and writes only its own (guests).
//   GET  /api/semana?d=YYYY-MM-DD            the week that day falls in (Monday to Sunday)
//   GET  /api/ventas?p=dia|semana|mes&d=...  sales of that period (Hub roles editor and admin only)
//   POST /api/sincronizar                    read guests from Klaviyo now (admins)
//   GET  /api/conversaciones?dias=7|30|90    the bots' conversations, graded, and the follow-up list (everyone in Pulso)
//   GET  /api/conversacion?id=...            one conversation with its transcript (everyone in Pulso)
//   POST /api/conversacion/atendida          {id, si} follow-up done or not (managers)
//   POST /api/conversacion/estado            {id, estado, nota} pendiente|contactado|resuelto|descartado (everyone in Pulso)
//   POST /api/conversacion/area              {id, area} move a conversation to another tag (everyone in Pulso)
//   GET  /s/<token>                          no-login follow-up list of one tag, from a signed link (POST marks one)
//   POST /api/conversaciones/correo          check the team inboxes' sent mail now (admins)
//   POST /api/responsable                    {area, nombre, telefono} who gets each tag's list by WhatsApp (managers)
//   POST /api/conversaciones/sincronizar     read and grade now (admins)
//   GET  /api/correo/bodega                  bodega@ inbox status and its Google sign-in link (admins)
//   POST /api/correo/bodega                  read the bodega@ inbox now (admins)
//   GET  /auth/gmail                         where Google returns after the one-time bodega@ sign-in
//   GET  /api/resenas?r=90|365|todo           reviews: rating over time, themes, staff, origins, the reply queue (everyone)
//   POST /api/resena/estado                  {id, estado: ''|respondida|ignorar, nota?, borrador?}
//   POST /api/resena/borrador                {id, tono?: breve|detalle}: a new suggested reply
//   POST /api/personal                       {nombre, rol, alias, activo}: the staff roster reviews are matched to (editor, admin)
//   POST /api/resenas/analizar               read pending reviews with Claude now (admins)
//   GET  /api/resenas/token                  a 30-minute link to import reviews read from Google Maps (admins)
//   GET  /api/resenas/google                 Business Profile connection status and its sign-in link (admins)
//   POST /api/resenas/google                 sync reviews from the Business Profile API now (admins)
//   POST /api/resena/publicar                {id, texto}: publish the reply on Google (editor, admin; needs the API)
//   GET  /auth/google-negocio                where Google returns after the Business Profile sign-in
//   POST /importar/resenas?t=<token>         the import itself (no Hub login; the signed token is the key; CORS for google.com)
import { hubUser } from './hub-auth.js';
import { withHubSecret } from './hub-secret.js';
import { listaPublica, ligasListas } from './lista-publica.js';
import { revisarCorreo } from './correo.js';
import { ligaConexion, conectarGmail, sincronizarBodega, BUZON_BODEGA } from './bodega.js';
import { ligaNegocio, conectarNegocio, sincronizarGoogle, publicarRespuesta, estadoNegocio } from './gbp.js';
import { importar as importarResenas, analizarPendientes as analizarResenas, reporte as reporteResenas, marcar as marcarResena, nuevoBorrador, guardarPersonal, tokenImportar, tokenValido, RANGOS } from './resenas.js';
import { esFecha, fechaLocal, lunesDe } from './fechas.js';
import { semana } from './manifiesto.js';
import { ventas, PERIODOS } from './ventas.js';
import { sincronizar } from './huespedes.js';
import { sincronizarConversaciones, reporte, detalle, marcarAtendida, marcarEstado, guardarResponsable, cambiarArea } from './conversaciones.js';

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff' } });
const mal = (msg, status = 400) => json({ error: msg }, status);
const lista = (s) => (s || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
/** The manifest asks for the guests again when a reservation has none, but not more often than this. */
const ESPERA_SYNC_MS = 3 * 60_000;

// Who is asking, and what they may see. Fails closed: without the Hub's signature nothing is served (the workers.dev
// address is public). Everyone the Hub lets in sees the manifest with the guests' names and contact details; sales are
// for the Hub roles "editor" and "admin" (and Hub admins), so a host with "viewer" sees reservations only.
async function quien(request, env) {
  let who = null;
  if (env.ENVIRONMENT === 'dev' && env.DEV_USER) who = { email: env.DEV_USER, name: env.DEV_NAME || 'Dev', role: env.DEV_ROLE || 'admin', hubAdmin: env.DEV_ADMIN === '1' };
  else if (env.HUB_SECRET) who = await hubUser(request, env);
  if (!who) return null;
  const email = String(who.email).toLowerCase();
  const admin = !!who.hubAdmin || who.role === 'admin' || lista(env.ADMIN_EMAILS).includes(email);
  return { email, nombre: who.name || email, admin, ventas: admin || who.role === 'editor', rol: admin ? 'Administración' : who.role === 'editor' ? 'Gerencia' : 'Anfitrión' };
}

async function api(request, env, ctx, url, yo) {
  const p = url.pathname.replace(/^\/api/, ''), M = request.method, ahora = Date.now();
  // Local dev can pretend it is another day (?hoy=2026-11-21) to look at a service day; never outside dev.
  const fingido = env.ENVIRONMENT === 'dev' ? url.searchParams.get('hoy') : null;
  const hoy = fingido && esFecha(fingido) ? fingido : fechaLocal(ahora);
  const d = url.searchParams.get('d');
  if (d !== null && !esFecha(d)) return mal('Fecha inválida');

  if (M === 'GET' && p === '/semana') {
    const s = await semana(env, yo, lunesDe(d || hoy), hoy, ahora);
    // A reservation without its guest usually means it was booked since the last run: read again, quietly.
    if (s.sinHuesped > 0 && (!s.syncCorrio || ahora - s.syncCorrio > ESPERA_SYNC_MS)) ctx.waitUntil(sincronizar(env, ahora, { maxPaginas: 6 }).catch(() => {}));
    delete s.syncCorrio;
    return json(s);
  }
  if (M === 'GET' && p === '/ventas') {
    if (!yo.ventas) return mal('Las ventas son para gerencia. Pide acceso a quien administra el Hub.', 403);
    const periodo = url.searchParams.get('p') || 'semana';
    if (!PERIODOS.includes(periodo)) return mal('Periodo inválido');
    return json({ ...(await ventas(env, periodo, d || hoy, hoy, ahora)), yo: { nombre: yo.nombre, email: yo.email, rol: yo.rol, ventas: true, admin: yo.admin } });
  }
  if (M === 'POST' && p === '/sincronizar') {
    if (!yo.admin) return mal('Solo administradores', 403);
    return json(await sincronizar(env, ahora));
  }
  // Follow-up is the whole team's job: everyone in Pulso already sees guests' contacts on the manifest.
  if (p === '/responsable' && M === 'POST') {
    if (!yo.ventas) return mal('Solo gerencia asigna responsables', 403);
    const b = await request.json().catch(() => ({}));
    return (await guardarResponsable(env, b, ahora)) ? json({ ok: true }) : mal('Tema inválido');
  }
  if (M === 'GET' && p === '/resenas') {
    const r = url.searchParams.get('r') || '365';
    if (!(r in RANGOS)) return mal('Periodo inválido');
    return json({ ...(await reporteResenas(env, r, ahora)), google: await estadoNegocio(env), yo: { nombre: yo.nombre, email: yo.email, rol: yo.rol, ventas: yo.ventas, admin: yo.admin } });
  }
  if (M === 'POST' && p === '/resena/estado') {
    const b = await request.json().catch(() => ({}));
    return (await marcarResena(env, String(b.id || ''), { estado: typeof b.estado === 'string' ? b.estado : null, nota: typeof b.nota === 'string' ? b.nota : null, borrador: typeof b.borrador === 'string' ? b.borrador : null, quien: yo.nombre }, ahora)) ? json({ ok: true }) : mal('No existe esa reseña o el estado no es válido', 404);
  }
  if (M === 'POST' && p === '/resena/borrador') {
    const b = await request.json().catch(() => ({}));
    const t = await nuevoBorrador(env, String(b.id || ''), { tono: String(b.tono || '') });
    return t ? json({ ok: true, borrador: t }) : mal('No se pudo escribir otra respuesta. Intenta de nuevo.', 502);
  }
  if (M === 'POST' && p === '/personal') {
    if (!yo.ventas) return mal('Solo gerencia edita el equipo', 403);
    return (await guardarPersonal(env, await request.json().catch(() => ({})))) ? json({ ok: true }) : mal('Falta el nombre');
  }
  if (p === '/resenas/google') {
    if (!yo.admin) return mal('Solo administradores', 403);
    if (M === 'POST') return json(await sincronizarGoogle(env, ahora));
    return json({ ...(await estadoNegocio(env)), liga: await ligaNegocio(env, ahora) });
  }
  if (M === 'POST' && p === '/resena/publicar') {
    if (!yo.ventas) return mal('Solo gerencia publica respuestas', 403);
    const b = await request.json().catch(() => ({})), texto = String(b.texto || '').trim();
    if (texto.length < 2) return mal('Escribe la respuesta');
    const r = await publicarRespuesta(env, String(b.id || ''), texto.slice(0, 4000), yo.nombre, ahora);
    return r.ok ? json(r) : mal(r.error, 502);
  }
  if (M === 'POST' && p === '/resenas/analizar') {
    if (!yo.admin) return mal('Solo administradores', 403);
    return json(await analizarResenas(env, ahora));
  }
  if (M === 'GET' && p === '/resenas/token') {
    if (!yo.admin) return mal('Solo administradores', 403);
    return json({ token: await tokenImportar(env, ahora) });
  }
  if (p === '/correo/bodega') {
    if (!yo.admin) return mal('Solo administradores', 403);
    if (M === 'POST') return json(await sincronizarBodega(env, ahora));
    const c = await env.DB.prepare('SELECT conectada, ultima, error FROM cuentas_correo WHERE buzon=?').bind(BUZON_BODEGA).first();
    return json({ buzon: BUZON_BODEGA, conectada: c?.conectada || null, ultima: c?.ultima || null, error: c?.error || '', liga: await ligaConexion(env, ahora) });
  }
  if (p.startsWith('/conversacion')) {
    if (M === 'GET' && p === '/conversaciones') {
      const dias = Number(url.searchParams.get('dias') || 30);
      if (![7, 30, 90].includes(dias)) return mal('Periodo inválido');
      const origen = env.ENVIRONMENT === 'dev' ? url.origin : (env.LISTA_ORIGIN || 'https://reservaciones.dos-buhos.workers.dev');
      return json({ ...(await reporte(env, dias, ahora)), ligas: await ligasListas(env, origen, ahora), hoy, yo: { nombre: yo.nombre, email: yo.email, rol: yo.rol, ventas: yo.ventas, admin: yo.admin } });
    }
    if (M === 'GET' && p === '/conversacion') {
      const c = await detalle(env, String(url.searchParams.get('id') || ''));
      return c ? json(c) : mal('No existe esa conversación', 404);
    }
    if (M === 'POST' && p === '/conversacion/atendida') {
      const b = await request.json().catch(() => ({}));
      return (await marcarAtendida(env, String(b.id || ''), ahora, b.si !== false, yo.nombre)) ? json({ ok: true }) : mal('No existe esa conversación', 404);
    }
    if (M === 'POST' && p === '/conversacion/area') {
      const b = await request.json().catch(() => ({}));
      return (await cambiarArea(env, String(b.id || ''), String(b.area || ''))) ? json({ ok: true }) : mal('Tema inválido o conversación inexistente');
    }
    if (M === 'POST' && p === '/conversacion/estado') {
      const b = await request.json().catch(() => ({}));
      const nota = typeof b.nota === 'string' ? b.nota : null;
      return (await marcarEstado(env, String(b.id || ''), { estado: String(b.estado ?? ''), nota, quien: yo.nombre || '' }, ahora)) ? json({ ok: true, atiende: yo.nombre || '', estadoEn: ahora }) : mal('No existe esa conversación o el estado no es válido', 404);
    }
    if (M === 'POST' && p === '/conversaciones/correo') {
      if (!yo.admin) return mal('Solo administradores', 403);
      return json(await revisarCorreo(env, ahora));
    }
    if (M === 'POST' && p === '/conversaciones/sincronizar') {
      if (!yo.admin) return mal('Solo administradores', 403);
      return json(await sincronizarConversaciones(env, ahora));
    }
  }
  return mal('No existe', 404);
}

export default {
  async fetch(request, env, ctx) {
    env = await withHubSecret(env);
    const url = new URL(request.url);
    // The no-login follow-up list for one tag (src/lista-publica.js): the signed link is the key.
    if (url.pathname.startsWith('/s/')) { try { return await listaPublica(request, env, url.pathname.slice(3).replace(/\/$/, ''), Date.now()); } catch (e) { console.log('lista', String(e)); return new Response('Algo falló', { status: 500 }); } }
    // Reviews read from Google Maps in an admin's browser (src/resenas.js): a signed, short-lived token is the key.
    if (url.pathname === '/importar/resenas') {
      const cors = { 'access-control-allow-origin': 'https://www.google.com', 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '600' };
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
      const ok = request.method === 'POST' && await tokenValido(env, url.searchParams.get('t'), Date.now()).catch(() => false);
      if (!ok) return new Response(JSON.stringify({ error: 'Liga vencida' }), { status: 403, headers: { ...cors, 'content-type': 'application/json' } });
      const r = await importarResenas(env, await request.json().catch(() => ({})), Date.now());
      return new Response(JSON.stringify(r), { headers: { ...cors, 'content-type': 'application/json' } });
    }
    if (url.pathname === '/auth/google-negocio') { try { return await conectarNegocio(request, env, Date.now()); } catch (e) { console.log('gbp', String(e)); return new Response('Algo falló', { status: 500 }); } }
    // Google's return from the one-time bodega@ sign-in (src/bodega.js): the signed state is the key.
    if (url.pathname === '/auth/gmail') { try { return await conectarGmail(request, env, Date.now()); } catch (e) { console.log('gmail', String(e)); return new Response('Algo falló', { status: 500 }); } }
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    const yo = await quien(request, env);
    if (!yo) return mal('Abre Reservaciones desde el Hub: apps.dosbuhos.com', 401);
    try { return await api(request, env, ctx, url, yo); } catch (e) { console.log('api', url.pathname, String((e && e.stack) || e)); return mal('Algo falló. Intenta de nuevo.', 500); }
  },
  async scheduled(c, env, ctx) {
    env = await withHubSecret(env);              // the bodega token and signed links derive their keys from the Hub secret
    ctx.waitUntil(sincronizar(env, Date.now()).then((r) => { if (!r.ok) console.log('huespedes', r.error); }));
    // Conversations: read Chatbase once an hour (the :04 run); every run grades whatever is still waiting.
    const leer = new Date(c?.scheduledTime || Date.now()).getUTCMinutes() < 15;
    ctx.waitUntil(sincronizarConversaciones(env, Date.now(), { leer }).then((r) => { if (r.error) console.log('conversaciones', r.error); }).catch((e) => console.log('conversaciones', String(e))));
    // Replies sent from the team inboxes mark the matching conversations "En contacto" (src/correo.js); hourly is enough.
    // The Business Profile API, hourly, once it is connected (no-op before): exact dates and owner replies.
    if (leer) ctx.waitUntil(sincronizarGoogle(env, Date.now()).then((r) => { if (r.error) console.log('gbp', r.error); }).catch((e) => console.log('gbp', String(e))));
    // New or changed reviews get read by Claude on every run (a handful at a time).
    ctx.waitUntil(analizarResenas(env, Date.now(), { max: 30 }).then((r) => { if (r.error) console.log('resenas', r.error); }).catch((e) => console.log('resenas', String(e))));
    // The bodega@ Gmail inbox, read in full and sorted into the follow-up list (src/bodega.js).
    if (leer) ctx.waitUntil(sincronizarBodega(env, Date.now()).then((r) => { if (r.error) console.log('bodega', r.error); }).catch((e) => console.log('bodega', String(e))));
    if (leer) ctx.waitUntil(revisarCorreo(env, Date.now()).then((r) => { if (r.error) console.log('correo', r.error); }).catch((e) => console.log('correo', String(e))));
  },
};
