// Reservaciones — the week's reservations as a manifest (with the guest behind each one) and Parrot's sales beside them.
// Served behind the Hub at /reservaciones/. It reads the growth database and writes only its own (guests).
//   GET  /api/semana?d=YYYY-MM-DD            the week that day falls in (Monday to Sunday)
//   GET  /api/meses                         this month and the next five: booked, last year, promotion ideas
//   GET  /api/calendario?mes=YYYY-MM         guests booked per day of that month and which days open (the date picker)
//   GET  /api/mes?m=YYYY-MM                  one month in detail for the Meses page: counts of people and bookings, no names, no money
//   GET  /api/ventas?p=dia|semana|mes&d=...  sales of that period (owners only)
//   GET  /api/recorridos?p=semana|mes|anio&d=...  tours and tastings of that period, from what was paid (owners only)
//   POST /api/sincronizar                    read guests, and each booking's request and notes, from Klaviyo now (admins)
//   GET  /api/conversaciones?dias=7|30|90    the bots' conversations, graded, and the follow-up list (everyone in Pulso)
//   GET  /api/conversacion?id=...            one conversation with its transcript (everyone in Pulso)
//   POST /api/conversacion/atendida          {id, si} follow-up done or not (managers)
//   POST /api/conversacion/estado            {id, estado, nota} pendiente | contactado|propuesta | ganada|perdida|resuelto|descartado; a note is required to move it (everyone in Pulso)
//   POST /api/conversacion/area              {id, area} move a conversation to another tag (everyone in Pulso)
//   POST /api/conversacion/asignado          {id, asignado: luis|melanie|... or ''} whose list it is on
//   POST /api/conversacion/ruta              {id, accion: equipo|persona|atendida|ignorar|unir, equipo?, persona?, con?, estado?}: where a new one goes
//   POST /api/conversacion/valor             {id, valor}: a person sets the deal value (pesos); the estimator leaves it alone
//   POST /api/conversacion/enviar            {id, texto} send the reply by email from bodega@, in the guest's thread (not hosts)
//   POST /api/conversacion/enviar-meta       {id, texto} send the reply by Instagram or Messenger, within Meta's 24 h (not hosts)
//   POST /api/conversacion/borrador          {id, nota?} a reply written by Claude with what Tito knows (nota: what to change); {id, mejorar} the team's short reply fleshed out by Claude; {id, texto} a person's edit (everyone in Pulso)
//   POST /api/conversacion/nueva             {nombre, contacto, pregunta, area, estado, nota, valor?}: add a client by hand
//   POST /api/conversacion/tipo              {id, tipo: venta|reserva|servicio|proveedor} (everyone in Pulso)
//   POST /api/conversacion/prioridad         {id, prioridad: alta|media|baja} (everyone in Pulso; the grader keeps it)
//   GET  /api/conversaciones/liga?area=&canal=&prio=   the no-login link to exactly the filtered list on screen
//   GET  /s/<token>                          no-login list of one team, person or tag in Pulso's new page (src/lista-publica.js listaApp)
//   *    /s/<token>/api/...                  its data and changes, only inside the link's filter, each with the name picked
//   GET  /s/<token>/antes                    the list's page before the redesign (POST marks one)
//   POST /api/conversaciones/correo          check the team inboxes' sent mail now (admins)
//   POST /api/responsable                    {area, nombre, telefono} who gets each tag's list by WhatsApp (managers)
//   POST /api/conversaciones/valores         estimate deal values now (admins)
//   POST /api/conversaciones/sincronizar     read and grade now (admins)
//   POST /api/respuesta/leer {buzon, desde}  read one inbox's Gmail metadata for the response-time review, a page at a time (admins)
//   GET  /api/respuesta?desde=&hasta=        how fast email inquiries were answered, by month and inbox; numbers only (admins)
//   GET  /api/correo/bodega                  bodega@ inbox status and its Google sign-in link (admins)
//   GET  /api/correo/bodega/conectar         straight to a fresh Google sign-in for bodega@ (admins)
//   POST /api/correo/bodega                  read the bodega@ inbox now (admins)
//   GET  /auth/gmail                         where Google returns after the one-time bodega@ sign-in
//   GET  /api/clientes?r=90|365|todo          who our guests are, as groups: card country, booking window, party size, spend (editor, admin)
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
//   GET  /api/programas?m=YYYY-MM          one month of Programas: what runs, ideas, the experiences that fit it, its context (money for owners)
//   GET  /api/programa/dia?f=YYYY-MM-DD    one day of the Programas calendar: bookings by time, prepaid experiences, walk-ins; counts only
//   GET  /api/programas/anio                the year's list: programs and ideas not over, the catalog's experiences of the next twelve months
//   POST /api/programa/paso                 {id, paso, hecho}: tick a step of the launch plan (not hosts)
//   POST /api/programa/evento               {id?, fecha, personas, hora?, que?}: add or change a private event on the calendar (not hosts)
//   POST /api/programa/evento/quitar        {id}: take a private event off the calendar (not hosts)
//   POST /api/programa/asset                {id, asset, hecho}: mark an asset made (not hosts)
//   POST /api/programa/capacidad            Claude re-reads the kitchen's latest numbers and keeps a new capacity estimate (not hosts)
//   POST /api/programa                      {id?, ...columns} or {sugerencia, mes}: create, program an experience or change one (not hosts)
//   POST /api/programa/estado               {id, estado: activo|pausado|terminado}: pause, resume or end one (not hosts)
//   POST /api/programa/descartar            {id} or {sugerencia, mes}: take a program, an idea or a suggested experience off the page (not hosts)
//   POST /api/programa/escribir             {id, que: brief|imagen|asset, asset?}: Claude writes the brief, the image prompt or one asset's copy (not hosts)
//   POST /api/programa/proponer             {mes, objetivo?, pide?}: Claude proposes three experiences for the month; nothing is saved (not hosts)
//   POST /api/programa/ideas                {mes, ideas: [...]}: keep the proposals the team picked, as ideas of the month (not hosts)
//   GET|POST /meta/webhook                   Meta's check and its messages (no Hub login; the app secret's signature is the key)
//   GET  /api/flyer?llave=p:<id>|s:<clave>:<mes>  a program's flyers (src/flyer.js); /api/flyer/img?id=&n=, /api/flyer/final?id=
//   POST /api/flyer/nuevo|imagen|maquetar|editar|revisar|cambiar   the long steps, streamed as JSON lines
//   POST /api/flyer/guardar|version|descartar|aprobar             the team's edits, a version, approval (Eric or Diana)
//   *    /api/kpis...                        the events seller's month: score, evidence, approval (src/kpis.js; owner only here)
//   POST /importar/resenas?t=<token>         the import itself (no Hub login; the signed token is the key; CORS for google.com)
import { enviarConversiones } from './conversiones-meta.js';
import { hubUser } from './hub-auth.js';
import { withHubSecret } from './hub-secret.js';
import { listaPublica, listaApp, leerLista, dondeEntra, appDeEventos, ligasListas, ligasEquipos, ligasGuardadas, ligaFiltro } from './lista-publica.js';
import { cronBuzon } from './buzon-eventos.js';
import { revisarCorreo } from './correo.js';
import { ligaConexion, conectarGmail, sincronizarBodega, BUZON_BODEGA } from './bodega.js';
import { leerBuzon, medir } from './respuesta.js';
import { enviarCorreo } from './enviar.js';
import { verificar as verificarMeta, firmaValida, recibir as recibirMeta, vincular as vincularMeta, enviarMeta, purgarMeta, saludMeta, traerMeta } from './meta.js';
import { reporte as reporteClientes, RANGOS_C } from './clientes.js';
import { ligaNegocio, conectarNegocio, sincronizarGoogle, publicarRespuesta, estadoNegocio } from './gbp.js';
import { importar as importarResenas, analizarPendientes as analizarResenas, reporte as reporteResenas, marcar as marcarResena, nuevoBorrador, guardarPersonal, tokenImportar, tokenValido, RANGOS } from './resenas.js';
import { esFecha, fechaLocal, lunesDe } from './fechas.js';
import { semana, calendario } from './manifiesto.js';
import { proximosMeses } from './meses.js';
import { mes as unMes } from './mes.js';
import { ventas, PERIODOS } from './ventas.js';
import { recorridos } from './recorridos.js';
import { sincronizar } from './huespedes.js';
import { sincronizarRegistros } from './registros.js';
import { avisoMensajes, avisoFlyers, marcarVisto } from './avisos.js';
import { sincronizarConversaciones, reporte, detalle, marcarAtendida, marcarEstado, guardarResponsable, cambiarArea, cambiarPrioridad, cambiarTipo, notaValida, nuevaManual, asignar, asignarPorArea, unirContinuaciones, pasarA, repartir, EQUIPOS, borradorConversacion, guardarBorrador } from './conversaciones.js';
import { estimarValores, fijarValor } from './valor.js';
import { api as apiProgramas } from './programas.js';
import { api as apiFlyer, puedeAprobar } from './flyer.js';
import { api as apiPublicar, imagenPublica } from './publicar.js';
import { api as apiTito } from './tito-entrenar.js';
import { api as apiKpis, puedeAprobarKpis } from './kpis.js';
import { hacerEncargos } from './encargos.js';

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff' } });
const mal = (msg, status = 400) => json({ error: msg }, status);
const lista = (s) => (s || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
/** The manifest asks for the guests again when a reservation has none, but not more often than this. */
const ESPERA_SYNC_MS = 3 * 60_000;

// Who is asking, and what they may see. Fails closed: without the Hub's signature nothing is served (the workers.dev
// address is public). Everyone the Hub lets in sees the manifest with the guests' names and contact details.
//   gerencia  Hub role "editor" (and admins): the staff list, publishing review replies, who handles each tag
//   ventas    the Ventas tab and every sales figure (Eric, 6 Dec 2026: only the owners see sales; gossip): admins only,
//             until managers get the percentages version (VENTAS_EMAILS)
async function quien(request, env) {
  let who = null;
  if (env.ENVIRONMENT === 'dev' && env.DEV_USER) who = { email: env.DEV_USER, name: env.DEV_NAME || 'Dev', role: env.DEV_ROLE || 'admin', hubAdmin: env.DEV_ADMIN === '1' };
  else if (env.HUB_SECRET) who = await hubUser(request, env);
  if (!who) return null;
  const email = String(who.email).toLowerCase();
  const admin = !!who.hubAdmin || who.role === 'admin' || lista(env.ADMIN_EMAILS).includes(email);
  const gerencia = admin || who.role === 'editor';
  return { email, nombre: who.name || email, admin, gerencia, ventas: admin, rol: admin ? 'Administración' : gerencia ? 'Gerencia' : 'Anfitrión' };
}

async function api(request, env, ctx, url, yo) {
  const p = url.pathname.replace(/^\/api/, ''), M = request.method, ahora = Date.now();
  // Local dev can pretend it is another day (?hoy=2026-11-21) to look at a service day; never outside dev.
  const fingido = env.ENVIRONMENT === 'dev' ? url.searchParams.get('hoy') : null;
  const hoy = fingido && esFecha(fingido) ? fingido : fechaLocal(ahora);
  const d = url.searchParams.get('d');
  if (d !== null && !esFecha(d)) return mal('Fecha inválida');

  // the red dot on Mensajes: managers only (hosts don't answer leads); opening Mensajes puts it away
  // and on Programas: a flyer made in the background is ready (its author; everyone's for those who approve flyers)
  if (M === 'GET' && p === '/avisos') return json({ mensajes: yo.gerencia ? await avisoMensajes(env.DB, yo.email) : null,
    programas: yo.rol !== 'Anfitrión' ? await avisoFlyers(env.DB, yo.email, puedeAprobar(env, yo)).catch(() => null) : null });
  if (M === 'POST' && p === '/avisos/visto') {
    const b = await request.json().catch(() => ({}));
    return (await marcarVisto(env.DB, yo.email, b.que, ahora)) ? json({ ok: true }) : mal('Aviso inválido');
  }
  // the Instagram/Messenger link's health (managers): token valid and allowed what, which Page, what the webhook kept
  if (M === 'GET' && p === '/meta/salud') return yo.gerencia ? json(await saludMeta(env)) : mal('Solo gerencia', 403);
  // read Meta's latest conversations now instead of waiting for the quarter hour (managers)
  if (M === 'POST' && p === '/meta/traer') return yo.gerencia ? json(await traerMeta(env, ahora)) : mal('Solo gerencia', 403);
  if (M === 'GET' && p === '/semana') {
    const s = await semana(env, yo, lunesDe(d || hoy), hoy, ahora);
    // A reservation without its guest usually means it was booked since the last run: read again, quietly.
    if (s.sinHuesped > 0 && (!s.syncCorrio || ahora - s.syncCorrio > ESPERA_SYNC_MS)) ctx.waitUntil(sincronizar(env, ahora, { maxPaginas: 6 }).catch(() => {}));
    delete s.syncCorrio;
    return json(s);
  }
  if (M === 'GET' && p === '/meses') return json(await proximosMeses(env, hoy));
  // a program's flyer (src/flyer.js): the long steps answer as a stream of JSON lines, the pictures as JPEG
  // a finished flyer posted to the Page's Facebook and Instagram (src/publicar.js): managers, after reading it
  // training Tito from his graded chats (src/tito-entrenar.js): Eric proposes, reads, applies or undoes
  // Luis's KPIs (src/kpis.js): only who approves them sees them here; he works his own from his link
  if (p === '/kpis' || p.startsWith('/kpis/')) {
    if (!puedeAprobarKpis(env, yo)) return mal('Los KPIs los ve solo Eric.', 403);
    const r = await apiKpis(env, { metodo: M, ruta: p, url, cuerpo: M === 'POST' ? await request.json().catch(() => ({})) : {}, quien: { dueno: true, nombre: yo.nombre }, ahora });
    return json(r.cuerpo, r.status || 200);
  }
  if (p.startsWith('/tito/entrenar')) { const r = await apiTito(request, env, { ruta: p, yo, ahora }); if (r) return r; }
  if (p.startsWith('/flyer/publicar')) { const r = await apiPublicar(request, env, { ruta: p, url, yo, ahora }); if (r) return r; }
  if (p === '/flyer' || p.startsWith('/flyer/')) { const r = await apiFlyer(request, env, { ruta: p, url, yo, hoy, ahora }); if (r) return r; }
  if (p === '/programas' || p.startsWith('/programa')) {
    const b = M === 'POST' ? await request.json().catch(() => ({})) : {};
    const r = await apiProgramas(env, { metodo: M, ruta: p, url, cuerpo: b, yo, hoy, ahora });
    if (r) return r.status ? mal(r.cuerpo.error, r.status) : json(M === 'GET' ? { ...r.cuerpo, yo: { nombre: yo.nombre, email: yo.email, rol: yo.rol, ventas: yo.ventas, gerencia: yo.gerencia, admin: yo.admin } } : r.cuerpo);
  }
  if (M === 'GET' && p === '/mes') {
    const m = String(url.searchParams.get('m') || hoy.slice(0, 7));
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(m)) return mal('Mes inválido');
    return json(await unMes(env, yo, m, hoy, ahora));
  }
  if (M === 'GET' && p === '/calendario') {
    const mes = String(url.searchParams.get('mes') || hoy.slice(0, 7));
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) return mal('Mes inválido');
    return json(await calendario(env, mes, hoy, ahora));
  }
  if (M === 'GET' && p === '/ventas') {
    if (!yo.ventas) return mal('Ventas es solo para los dueños por ahora.', 403);
    const periodo = url.searchParams.get('p') || 'semana';
    if (!PERIODOS.includes(periodo)) return mal('Periodo inválido');
    return json({ ...(await ventas(env, periodo, d || hoy, hoy, ahora)), yo: { nombre: yo.nombre, email: yo.email, rol: yo.rol, ventas: true, gerencia: yo.gerencia, admin: yo.admin } });
  }
  if (M === 'GET' && p === '/recorridos') {
    if (!yo.ventas) return mal('Recorridos y catas es solo para los dueños por ahora.', 403);
    return json({ ...(await recorridos(env, { periodo: url.searchParams.get('p') || 'mes', fecha: d || hoy, hoy, dinero: true })), yo: { nombre: yo.nombre, email: yo.email, rol: yo.rol, ventas: true, gerencia: yo.gerencia, admin: yo.admin } });
  }
  if (M === 'POST' && p === '/sincronizar') {
    if (!yo.admin) return mal('Solo administradores', 403);
    const r = await sincronizar(env, ahora);
    return json({ ...r, registros: await sincronizarRegistros(env, ahora) });
  }
  // Follow-up is the whole team's job: everyone in Pulso already sees guests' contacts on the manifest.
  if (p === '/responsable' && M === 'POST') {
    if (!yo.gerencia) return mal('Solo gerencia asigna responsables', 403);
    const b = await request.json().catch(() => ({}));
    return (await guardarResponsable(env, b, ahora)) ? json({ ok: true }) : mal('Tema inválido');
  }
  if (M === 'GET' && p === '/clientes') {
    if (!yo.ventas) return mal('Solo gerencia', 403);
    const r = url.searchParams.get('r') || '365';
    if (!(r in RANGOS_C)) return mal('Periodo inválido');
    return json({ ...(await reporteClientes(env, r, ahora)), yo: { nombre: yo.nombre, email: yo.email, rol: yo.rol, ventas: true, gerencia: yo.gerencia, admin: yo.admin } });
  }
  if (M === 'GET' && p === '/resenas') {
    const r = url.searchParams.get('r') || '365';
    if (!(r in RANGOS)) return mal('Periodo inválido');
    return json({ ...(await reporteResenas(env, r, ahora)), google: await estadoNegocio(env), yo: { nombre: yo.nombre, email: yo.email, rol: yo.rol, ventas: yo.ventas, gerencia: yo.gerencia, admin: yo.admin } });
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
    if (!yo.gerencia) return mal('Solo gerencia edita el equipo', 403);
    return (await guardarPersonal(env, await request.json().catch(() => ({})))) ? json({ ok: true }) : mal('Falta el nombre');
  }
  if (p === '/resenas/google') {
    if (!yo.admin) return mal('Solo administradores', 403);
    if (M === 'POST') return json(await sincronizarGoogle(env, ahora));
    return json({ ...(await estadoNegocio(env)), liga: await ligaNegocio(env, ahora) });
  }
  if (M === 'POST' && p === '/resena/publicar') {
    if (!yo.gerencia) return mal('Solo gerencia publica respuestas', 403);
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
  // a fresh Google sign-in for bodega@ in one tap (the "Liga vencida" page links here)
  if (p === '/correo/bodega/conectar' && M === 'GET') {
    if (!yo.admin) return mal('Solo administradores', 403);
    const l = await ligaConexion(env, ahora); return l ? Response.redirect(l, 302) : mal('Falta configurar la conexión de Gmail', 500);
  }
  if (p === '/correo/bodega') {
    if (!yo.admin) return mal('Solo administradores', 403);
    if (M === 'POST') return json(await sincronizarBodega(env, ahora));
    const c = await env.DB.prepare('SELECT conectada, ultima, error FROM cuentas_correo WHERE buzon=?').bind(BUZON_BODEGA).first();
    return json({ buzon: BUZON_BODEGA, conectada: c?.conectada || null, ultima: c?.ultima || null, error: c?.error || '', liga: await ligaConexion(env, ahora) });
  }
  // The response-time review (admins): Gmail metadata of the team inboxes, numbers only
  if (p === '/respuesta/leer' && M === 'POST') {
    if (!yo.admin) return mal('Solo administradores', 403);
    const b = await request.json().catch(() => ({})), buzon = String(b.buzon || '').toLowerCase();
    if (!/^[\w.+-]+@(dosbuhos\.com|gmail\.com)$/.test(buzon)) return mal('Buzón no válido');
    try { return json(await leerBuzon(env, buzon, { ahora, desde: Number(b.desde) || ahora - 183 * 86_400_000, max: Math.min(Number(b.max) || 250, 400) })); }
    catch (e) { await env.DB.prepare("INSERT INTO resp_lectura (buzon, error) VALUES (?, ?) ON CONFLICT(buzon) DO UPDATE SET error=excluded.error").bind(buzon, String(e.message || e).slice(0, 200)).run(); return mal(String(e.message || e).slice(0, 200), 502); }
  }
  if (p === '/respuesta' && M === 'GET') {
    if (!yo.admin) return mal('Solo administradores', 403);
    const desde = Number(url.searchParams.get('desde')) || ahora - 183 * 86_400_000, hasta = Number(url.searchParams.get('hasta')) || ahora;
    return json(await medir(env, { desde, hasta, ahora }));
  }
  if (p.startsWith('/conversacion')) {
    if (M === 'GET' && p === '/conversaciones') {
      const dias = Number(url.searchParams.get('dias') || 30);
      if (![7, 30, 90].includes(dias)) return mal('Periodo inválido');
      const origen = env.ENVIRONMENT === 'dev' ? url.origin : (env.LISTA_ORIGIN || 'https://reservaciones.dos-buhos.workers.dev');
      // Team and personal links come from ligas_personas, so a link already sent stays the one Pulso shows.
      const guardadas = await ligasGuardadas(env, origen, ahora), eqG = Object.fromEntries(Object.entries(guardadas).filter(([k]) => k.startsWith('eq:')).map(([k, v]) => [k.slice(3), v]));
      return json({ ...(await reporte(env, dias, ahora)), ligas: await ligasListas(env, origen, ahora), ligasEq: { ...(await ligasEquipos(env, origen, ahora)), ...eqG },
        ligasP: yo.gerencia ? Object.fromEntries(Object.entries(guardadas).filter(([k]) => !k.startsWith('eq:'))) : {}, equipos: EQUIPOS, hoy, yo: { nombre: yo.nombre, email: yo.email, rol: yo.rol, ventas: yo.ventas, gerencia: yo.gerencia, admin: yo.admin } });
    }
    if (M === 'GET' && p === '/conversacion') {
      const c = await detalle(env, String(url.searchParams.get('id') || ''));
      return c ? json(c) : mal('No existe esa conversación', 404);
    }
    if (M === 'POST' && p === '/conversacion/atendida') {
      const b = await request.json().catch(() => ({}));
      return (await marcarAtendida(env, String(b.id || ''), ahora, b.si !== false, yo.nombre)) ? json({ ok: true }) : mal('No existe esa conversación', 404);
    }
    if (M === 'POST' && p === '/conversacion/asignado') {
      const b = await request.json().catch(() => ({}));
      // With a reason it's a hand-off (kept in the history); without, a plain (re)assignment.
      if (b.nota) return (await pasarA(env, String(b.id || ''), String(b.asignado || ''), { nota: String(b.nota), quien: yo.nombre || '' }, ahora)) ? json({ ok: true }) : mal('Elige a quién se la pasas y escribe por qué.');
      return (await asignar(env, String(b.id || ''), String(b.asignado ?? ''), { por: yo.nombre || '', ahora })) ? json({ ok: true }) : mal('Persona inválida o conversación inexistente');
    }
    if (M === 'POST' && p === '/conversacion/ruta') {
      const b = await request.json().catch(() => ({}));
      const ok = await repartir(env, String(b.id || ''), { accion: String(b.accion || 'equipo'), equipo: String(b.equipo || ''), persona: String(b.persona || ''), con: String(b.con || ''), estado: String(b.estado || ''), quien: yo.nombre || '' }, ahora);
      return ok ? json({ ok: true }) : mal('No se pudo mandar. Recarga e intenta de nuevo.');
    }
    if (M === 'POST' && p === '/conversacion/enviar') {
      if (yo.rol === 'Anfitrión') return mal('Tu cuenta no manda correos desde Pulso', 403);
      const b = await request.json().catch(() => ({}));
      try { const r = await enviarCorreo(env, String(b.id || ''), b.texto, yo.nombre || yo.email || '', ahora); return r.ok ? json(r) : mal(r.error, 400); }
      catch (e) { return mal(`No se pudo mandar: ${String(e.message || e).slice(0, 100)}`, 502); }
    }
    if (M === 'POST' && p === '/conversacion/enviar-meta') {
      if (yo.rol === 'Anfitrión') return mal('Tu cuenta no manda mensajes desde Pulso', 403);
      const b = await request.json().catch(() => ({}));
      try { const r = await enviarMeta(env, String(b.id || ''), b.texto, yo.nombre || yo.email || '', ahora); return r.ok ? json(r) : mal(r.error, 400); }
      catch (e) { return mal(`No se pudo mandar: ${String(e.message || e).slice(0, 100)}`, 502); }
    }
    if (M === 'POST' && p === '/conversacion/borrador') {
      const b = await request.json().catch(() => ({})), id = String(b.id || '');
      if (typeof b.texto === 'string') return (await guardarBorrador(env, id, b.texto, ahora)) ? json({ ok: true }) : mal('No existe esa conversación', 404);
      try { const t = await borradorConversacion(env, id, ahora, fetch, String(b.nota || ''), String(b.mejorar || '')); return t ? json({ ok: true, borrador: t }) : mal('No se pudo escribir la respuesta. Intenta de nuevo.', 502); }
      catch (e) { return mal(`No se pudo escribir la respuesta: ${String(e.message || e).slice(0, 80)}`, 502); }
    }
    if (M === 'POST' && p === '/conversacion/valor') {
      const b = await request.json().catch(() => ({}));
      return (await fijarValor(env, String(b.id || ''), b.valor, yo.nombre)) ? json({ ok: true }) : mal('Valor inválido o conversación inexistente');
    }
    if (M === 'POST' && p === '/conversacion/nueva') {
      const b = await request.json().catch(() => ({}));
      if (b.estado && b.estado !== 'pendiente' && !notaValida(b.nota)) return mal('Escribe en pocas palabras qué pasó.');
      const id = await nuevaManual(env, b, yo.nombre || '', ahora);
      return id ? json({ ok: true, id }) : mal('Falta el nombre, qué quiere o el tema.');
    }
    if (M === 'POST' && p === '/conversacion/tipo') {
      const b = await request.json().catch(() => ({}));
      return (await cambiarTipo(env, String(b.id || ''), String(b.tipo || ''))) ? json({ ok: true }) : mal('Tipo inválido o conversación inexistente');
    }
    if (M === 'POST' && p === '/conversacion/prioridad') {
      const b = await request.json().catch(() => ({}));
      return (await cambiarPrioridad(env, String(b.id || ''), String(b.prioridad || ''))) ? json({ ok: true }) : mal('Prioridad inválida o conversación inexistente');
    }
    if (M === 'GET' && p === '/conversaciones/liga') {
      const q = url.searchParams, origenL = env.ENVIRONMENT === 'dev' ? url.origin : (env.LISTA_ORIGIN || 'https://reservaciones.dos-buhos.workers.dev');
      const liga = await ligaFiltro(env, origenL, { area: q.get('area') || 'todo', canal: q.get('canal') || '', prio: q.get('prio') || '', persona: q.get('persona') || '' }, ahora);
      return liga ? json({ liga }) : mal('Filtro inválido');
    }
    if (M === 'POST' && p === '/conversacion/area') {
      const b = await request.json().catch(() => ({}));
      return (await cambiarArea(env, String(b.id || ''), String(b.area || ''))) ? json({ ok: true }) : mal('Tema inválido o conversación inexistente');
    }
    if (M === 'POST' && p === '/conversacion/estado') {
      const b = await request.json().catch(() => ({}));
      const nota = typeof b.nota === 'string' ? b.nota : null;
      // Moving a conversation along the pipeline needs a short note; reopening and the old note-only save do not.
      if (b.estado && b.estado !== 'pendiente' && !notaValida(nota)) return mal('Escribe en pocas palabras qué pasó (por ejemplo: "Le mandé la cotización, contesta el lunes").');
      return (await marcarEstado(env, String(b.id || ''), { estado: String(b.estado ?? ''), nota, quien: yo.nombre || '', cuando: b.fecha || null }, ahora)) ? json({ ok: true, atiende: yo.nombre || '', estadoEn: ahora }) : mal('No existe esa conversación o el estado no es válido', 404);
    }
    if (M === 'POST' && p === '/conversaciones/correo') {
      if (!yo.admin) return mal('Solo administradores', 403);
      return json(await revisarCorreo(env, ahora));
    }
    if (M === 'POST' && p === '/conversaciones/valores') {
      if (!yo.admin) return mal('Solo administradores', 403);
      return json(await estimarValores(env, ahora, { max: 200 }));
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
    // /s/<token> is the list in Pulso's new page; /s/<token>/antes the page before; /s/<token>/api/... its data.
    // apps.dosbuhos.com/eventos/: the events CRM and nothing else of Pulso. The Hub already checked who has this app and
    // sets X-DB-App itself; without its signature there is no user and nothing is served.
    if (request.headers.get('x-db-app') === 'eventos') {
      const who = await hubUser(request, env); if (!who) return mal('Entra desde apps.dosbuhos.com/eventos/', 401);
      try { return await appDeEventos(request, env, url.pathname, { email: String(who.email).toLowerCase(), nombre: who.name || who.email }, Date.now()); } catch (e) { console.log('eventos', String((e && e.stack) || e)); return mal('Algo falló. Intenta de nuevo.', 500); }
    }
    if (url.pathname.startsWith('/s/')) { try { const [tk, ...rs] = url.pathname.slice(3).split('/');
      // a link made before that would show events leads: sign in instead
      const entrada = dondeEntra(env, await leerLista(env, tk, Date.now()));
      if (entrada) return rs[0] === 'api' ? json({ error: 'Esta lista ahora se abre con tu cuenta de Google en apps.dosbuhos.com/eventos/' }, 410) : new Response(null, { status: 302, headers: { location: entrada, 'cache-control': 'no-store' } });
      return await listaApp(request, env, tk, rs.join('/').replace(/\/$/, ''), Date.now()); } catch (e) { console.log('lista', String(e)); return new Response('Algo falló', { status: 500 }); } }
    // Reviews read from Google Maps in an admin's browser (src/resenas.js): a signed, short-lived token is the key.
    if (url.pathname === '/importar/resenas') {
      const cors = { 'access-control-allow-origin': 'https://www.google.com', 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '600' };
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
      const ok = request.method === 'POST' && await tokenValido(env, url.searchParams.get('t'), Date.now()).catch(() => false);
      if (!ok) return new Response(JSON.stringify({ error: 'Liga vencida' }), { status: 403, headers: { ...cors, 'content-type': 'application/json' } });
      const r = await importarResenas(env, await request.json().catch(() => ({})), Date.now());
      return new Response(JSON.stringify(r), { headers: { ...cors, 'content-type': 'application/json' } });
    }
    // Instagram and Messenger (src/meta.js): Meta's one-time check, then every message, signed with the app secret.
    // the picture Meta fetches when a flyer is posted (src/publicar.js): unguessable name, two days
    if (request.method === 'GET' && url.pathname.startsWith('/pub/')) return imagenPublica(env, url.pathname.slice(5).replace(/\.jpg$/, ''), Date.now());
    if (url.pathname === '/meta/webhook') {
      if (request.method === 'GET') return verificarMeta(url, env);
      if (request.method !== 'POST') return new Response('No', { status: 405 });
      const cuerpo = await request.text();
      if (!(await firmaValida(env, cuerpo, request.headers.get('x-hub-signature-256')))) return new Response('Firma inválida', { status: 401 });
      let carga = null; try { carga = JSON.parse(cuerpo); } catch { return new Response('JSON inválido', { status: 400 }); }
      try { await recibirMeta(env, carga, Date.now()); } catch (e) { console.log('meta', String(e)); return new Response('Algo falló', { status: 500 }); }
      return new Response('ok');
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
    const ahora = Date.now(), log = (k) => (r) => { if (r && (r.error || r.ok === false)) console.log(k, r.error || 'falló'); }, mal = (k) => (e) => console.log(k, String(e));
    // Every five minutes: the guests of new reservations (growth reads the reservations themselves at that pace while
    // the restaurant serves). Everything else keeps to the quarter hours (:04, :19, :34, :49).
    ctx.waitUntil(sincronizar(env, ahora).then(log('huespedes')).catch(mal('huespedes'))
      // then the bookings and visits to Meta's Conversions API, hashed (src/conversiones-meta.js)
      .then(() => enviarConversiones(env, Date.now())).then(log('conversiones-meta')).catch(mal('conversiones-meta')));
    // Lechuza pictures Claude queued in lechuza_encargos (src/encargos.js): one per run.
    ctx.waitUntil(hacerEncargos(env, ahora).then(log('lechuza-encargos')).catch(mal('lechuza-encargos')));
    const minuto = new Date(c?.scheduledTime || ahora).getUTCMinutes();
    if (minuto % 15 !== 4) return;
    // What the guest asked for, the visit notes, the occasion and the missing phones, for every booking (src/registros.js).
    ctx.waitUntil(sincronizarRegistros(env, ahora).then(log('registros')).catch(mal('registros')));
    // Each quarter hour has its own heavier job, so one run never does everything at once:
    //   :04 read Chatbase + team inboxes' sent mail + the Business Profile   :34 and :49 reviews
    //   every quarter hour: the bodega@ inbox, so a reply sent from it shows as Contactado within 15 minutes (Eric,
    //   16 Dec 2026). Reading Gmail costs nothing; Claude only sorts threads the guest wrote in.
    const cuarto = Math.floor(minuto / 15), leer = cuarto === 0;
    // Conversations: every run grades whatever is still waiting; the :04 run also reads Chatbase.
    // Owners are given right after the sync, so a conversation read and graded in this run is assigned in this run too
    // (in parallel it waited for the next quarter hour).
    ctx.waitUntil(sincronizarConversaciones(env, ahora, { leer }).then(log('conversaciones')).catch(mal('conversaciones'))
      .then(() => unirContinuaciones(env, Date.now())).catch(mal('unir'))
      // Instagram/Messenger conversations just read from Chatbase get their person; then Meta's latest conversations
      // are read (what the webhook missed) and each person's card is built, Tito's tied chats joined into it
      .then(() => vincularMeta(env, Date.now())).catch(mal('meta'))
      .then(() => traerMeta(env, Date.now())).then(log('meta-traer')).catch(mal('meta-traer'))
      .then(() => asignarPorArea(env, Date.now())).catch(mal('asignar'))
      // the events Buzón: the questions this hour's leads and sales leave open (src/buzon-eventos.js)
      .then(() => (leer ? cronBuzon(env, Date.now()) : null)).catch(mal('buzon')));
    if (leer) ctx.waitUntil(purgarMeta(env, ahora).catch(mal('meta-purga')));
    // The team's sent mail, every quarter hour (Eric, 17 Dec 2026: a reply from eventos@ or Melanie should show as
    // En contacto without anyone marking it). Metadata only: who it went to and when.
    ctx.waitUntil(revisarCorreo(env, ahora).then(log('correo')).catch(mal('correo')));
    if (leer) {
      ctx.waitUntil(sincronizarGoogle(env, ahora).then(log('gbp')).catch(mal('gbp')));
    }
    ctx.waitUntil(sincronizarBodega(env, ahora).then(log('bodega')).catch(mal('bodega')));
    if (cuarto >= 2) ctx.waitUntil(analizarResenas(env, ahora, { max: 30 }).then(log('resenas')).catch(mal('resenas')));
    // Each person's link, kept in ligas_personas (src/lista-publica.js).
    ctx.waitUntil(ligasGuardadas(env, env.LISTA_ORIGIN || 'https://reservaciones.dos-buhos.workers.dev', ahora).catch(mal('ligas')));
    // Deal values for follow-ups that have none yet (new ones, or ones whose guest wrote again).
    if (cuarto === 1) ctx.waitUntil(estimarValores(env, ahora).then(log('valores')).catch(mal('valores')));
  },
};
