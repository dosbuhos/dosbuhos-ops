// The winery's old general inbox, bodega.dosbuhos@gmail.com, read in full (gmail.readonly) through a one-time sign-in.
// Each email thread from a real person becomes a row of `conversaciones` (canal 'correo', id 'gm:<threadId>') so it
// shares the follow-up list, tags, no-login links and statuses with Tito's chats. Claude sorts each thread: is it
// business, what do they want, does someone need to answer, how urgent. A reply sent from the inbox marks it
// "En contacto" on its own; a new message from the person after that puts it back in the queue.
//   ligaConexion(env, ahora)          the Google sign-in link (admins open it from Pulso)
//   conectarGmail(request, env, ahora) the page Google returns to: keeps the encrypted refresh token
//   sincronizarBodega(env, ahora)      cron: read new threads, mark replies, sort what is new
import { secreto } from './chatbase.js';
import { nombrePropio } from './texto.js';
import { AREAS, QUIEN, PRIORIDAD } from './calificar.js';

// Read the inbox, and send replies from Pulso (gmail.send: only sending, it cannot read or delete anything more).
const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send';
export const PUEDE_ENVIAR = (cuenta) => /gmail\.send/.test(String(cuenta?.alcance || ''));
const GMAIL = 'https://gmail.googleapis.com/gmail/v1/users/me';
export const BUZON_BODEGA = 'bodega.dosbuhos@gmail.com';
const DIA = 86_400_000, PRIMERA_VEZ_DIAS = 30, MAX_HILOS = 60, LOTE = 5, POR_CORRIDA = 25;
const enc = new TextEncoder(), dec = new TextDecoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64u = (s) => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const redirect = (env) => env.GMAIL_OAUTH_REDIRECT || 'https://reservaciones.dos-buhos.workers.dev/auth/gmail';
const clave = (env) => env.HUB_SECRET || (env.ENVIRONMENT === 'dev' ? 'dev-local' : '');

// ---------- the refresh token, encrypted at rest with a key derived from the Hub secret ----------
async function llave(env) {
  const raw = await crypto.subtle.digest('SHA-256', enc.encode(`correo:${clave(env)}`));
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
export async function cifrar(env, texto) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return `${b64u(iv)}.${b64u(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await llave(env), enc.encode(texto)))}`;
}
export async function descifrar(env, s) {
  const [iv, c] = String(s || '').split('.');
  return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64u(iv) }, await llave(env), deB64u(c)));
}
async function firma(env, texto) {
  const k = await crypto.subtle.importKey('raw', enc.encode(`oauth:${clave(env)}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', k, enc.encode(texto))).slice(0, 22);
}

/** The Google sign-in link, good for two hours (a tab left open for a while still works: Eric, 16 Dec 2026). */
export async function ligaConexion(env, ahora) {
  if (!env.GMAIL_OAUTH_CLIENT || !clave(env)) return null;
  const exp = Math.floor((ahora + 2 * 3_600_000) / 1000).toString(36);
  const state = `${exp}.${await firma(env, exp)}`;
  const q = new URLSearchParams({ client_id: env.GMAIL_OAUTH_CLIENT, redirect_uri: redirect(env), response_type: 'code', scope: SCOPE,
    access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true', login_hint: BUZON_BODEGA, state });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

const pagina = (titulo, texto, ok) => new Response(`<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${titulo} · Pulso</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f2f4f5;font:17px/1.45 ui-sans-serif,system-ui,sans-serif;color:#141a1e;padding:20px}main{background:#fff;border:1px solid #e1e6e9;border-radius:16px;padding:28px 24px;max-width:440px;text-align:center}h1{font-size:1.3rem;margin:0 0 8px;color:${ok ? '#1d7a46' : '#b42318'}}p{margin:0;color:#5d6870}</style></head>
<body><main><h1>${titulo}</h1><p>${texto}</p></main></body></html>`, { status: ok ? 200 : 400, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });

/** Where Google sends the person back after they approve: trade the code for a refresh token and keep it encrypted. */
export async function conectarGmail(request, env, ahora, fetcher = fetch) {
  const u = new URL(request.url), code = u.searchParams.get('code'), state = u.searchParams.get('state') || '';
  if (u.searchParams.get('error')) return pagina('No se conectó', 'Se canceló el permiso en Google. Puedes intentarlo de nuevo desde Pulso.', false);
  const [exp, f] = state.split('.');
  if (!code || !exp || f !== await firma(env, exp) || parseInt(exp, 36) * 1000 < ahora) return pagina('Liga vencida', 'La liga de conexión ya pasó de dos horas. <a href="https://apps.dosbuhos.com/reservaciones/api/correo/bodega/conectar">Pide una nueva</a> y da permiso otra vez.', false);
  const secret = (await secreto(env.GMAIL_OAUTH_SECRET)).trim();
  const r = await fetcher('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: env.GMAIL_OAUTH_CLIENT, client_secret: secret, redirect_uri: redirect(env), grant_type: 'authorization_code' }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.refresh_token) return pagina('No se conectó', `Google no dio el permiso (${j.error_description || j.error || r.status}).`, false);
  const p = await (await fetcher(`${GMAIL}/profile`, { headers: { authorization: `Bearer ${j.access_token}` } })).json().catch(() => ({}));
  const buzon = String(p.emailAddress || '').toLowerCase();
  if (buzon !== BUZON_BODEGA) return pagina('Cuenta equivocada', `Entraste como ${buzon || 'otra cuenta'}. Vuelve a intentarlo y elige ${BUZON_BODEGA}.`, false);
  await env.DB.prepare(`INSERT INTO cuentas_correo (buzon, token, conectada, error, alcance) VALUES (?,?,?,'',?) ON CONFLICT(buzon) DO UPDATE SET token=excluded.token, conectada=excluded.conectada, error='', alcance=excluded.alcance`)
    .bind(buzon, await cifrar(env, j.refresh_token), ahora, String(j.scope || '')).run();
  return pagina('Correo conectado', /gmail\.send/.test(j.scope || '') ? `Pulso ya lee ${buzon} y puede contestar desde ahí: el botón Enviar aparece en cada conversación con correo.`
    : `Pulso ya lee ${buzon}. Para contestar desde Pulso, conéctalo otra vez y marca también la casilla de enviar correo.`, true);
}

export async function tokenDe(env, cuenta, fetcher) {
  const r = await fetcher('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: env.GMAIL_OAUTH_CLIENT, client_secret: (await secreto(env.GMAIL_OAUTH_SECRET)).trim(), refresh_token: await descifrar(env, cuenta.token), grant_type: 'refresh_token' }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error(j.error === 'invalid_grant' ? 'Google retiró el permiso: vuelve a conectar el correo desde Pulso.' : `Google ${r.status}: ${j.error || ''}`);
  return j.access_token;
}

// ---------- reading a thread ----------
const cabecera = (m, n) => (m.payload?.headers || []).find((h) => h.name.toLowerCase() === n)?.value || '';
const direccion = (h) => (String(h).match(/[\w.+-]+@[\w-]+\.[\w.-]+/) || [''])[0].toLowerCase();
const nombreDe = (h) => String(h).replace(/<[^>]*>/, '').replace(/["']/g, '').trim().replace(/@.*/, '');
function textoDe(payload) {
  const partes = [], visitar = (p) => { if (!p) return; if (p.parts) p.parts.forEach(visitar); else if (p.body?.data) partes.push({ tipo: p.mimeType, data: p.body.data }); };
  visitar(payload);
  const plano = partes.find((p) => p.tipo === 'text/plain') || partes.find((p) => p.tipo === 'text/html');
  if (!plano) return '';
  let t = dec.decode(deB64u(plano.data));
  if (plano.tipo === 'text/html') t = t.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, '').replace(/<br\s*\/?>|<\/p>|<\/div>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;|&quot;/g, "'");
  // Drop the quoted history: only what this message says.
  const corte = t.search(/\n\s*(On .+wrote:|El .+escribi[óo]:|-----Original Message-----|De: .+\n)/);
  if (corte > 0) t = t.slice(0, corte);
  return t.split('\n').filter((l) => !/^\s*>/.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 3000);
}
/** Who wrote a message: 'nuestro' (this inbox or anyone @dosbuhos.com), 'suyo' (a guest, including the website form,
 *  which arrives from our own address with the guest's email inside) or 'sistema' (bounce notices: ignored). */
const NUESTRO_DOMINIO = /@dosbuhos\.com$/;
export function quienEscribe(m) {
  const de = direccion(cabecera(m, 'from')), texto = textoDe(m.payload) || m.snippet || '';
  if (/^(mailer-daemon|postmaster)@/.test(de)) return { tipo: 'sistema' };
  const reenvio = esReenvio(cabecera(m, 'subject'), texto);
  const forma = /(?:^|\n)\s*E-?mail\s*:?\s*\n+\s*([\w.+-]+@[\w-]+\.[\w.-]+)/i.exec(texto);
  // The website form can arrive from our own address, even marked as sent: the guest is the email inside it.
  if (forma && !reenvio && (NUESTRO_DOMINIO.test(de) || de === BUZON_BODEGA)) {
    const nombre = /(?:^|\n)\s*(?:Name|Nombre)\s*:?\s*\n+\s*([^\n]+)/i.exec(texto);
    return { tipo: 'suyo', contacto: forma[1].toLowerCase(), nombre: nombre ? nombrePropio(nombre[1]) : '' };
  }
  if ((m.labelIds || []).includes('SENT') || de === BUZON_BODEGA || NUESTRO_DOMINIO.test(de)) return { tipo: 'nuestro', reenvio, de };
  return { tipo: 'suyo', contacto: de, nombre: nombrePropio(nombreDe(cabecera(m, 'from'))) };
}
// Who on the team answered, by the address the reply went out from.
const QUIEN_RESPONDE = { 'melanie@dosbuhos.com': 'Melanie Harris', 'luis@dosbuhos.com': 'Luis Quezada', 'ventas@dosbuhos.com': 'Carlos Tapia', 'joseluis@dosbuhos.com': 'José Luis Zamora',
  'michael@dosbuhos.com': 'Michael Dunlop', 'marketing@dosbuhos.com': 'Diana González', 'cabosari@dosbuhos.com': 'Eric Maycotte' };
const esReenvio = (asunto, texto) => /^\s*(fwd?|rv|reenv[ií]o?)\s*:/i.test(asunto || '') || /^\s*-{5,}\s*(forwarded message|mensaje reenviado)/i.test(texto || '');
/** True when one of the addresses in To/Cc is outside the team (not @dosbuhos.com, not this inbox). */
const haciaFuera = (para) => (String(para).match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) || []).some((a) => !NUESTRO_DOMINIO.test(a) && a !== BUZON_BODEGA);

/** One Gmail thread as Pulso stores it, or null when no guest wrote in it. Only mail sent TO the guest counts as our
 *  reply: an internal forward ("can someone answer this?") leaves the thread waiting. */
export function hiloAConversacion(h) {
  const msgs = (h.messages || []).map((m) => ({ ...quienEscribe(m), para: `${cabecera(m, 'to')},${cabecera(m, 'cc')}`.toLowerCase(),
    fecha: Number(m.internalDate || 0), asunto: cabecera(m, 'subject'), texto: textoDe(m.payload) || m.snippet || '' })).filter((m) => m.tipo !== 'sistema');
  const suyos = msgs.filter((m) => m.tipo === 'suyo');
  if (!suyos.length) return null;
  const contacto = suyos[0].contacto, nombre = suyos.find((m) => m.nombre)?.nombre || '';
  // Our message counts as a reply when it went to the guest, or at least outside the team and is not a forward.
  const aEl = (m) => m.tipo === 'nuestro' && (m.para.includes(contacto) || (!m.reenvio && haciaFuera(m.para)));
  const relevantes = msgs.filter((m) => m.tipo === 'suyo' || aEl(m)), ultimo = relevantes[relevantes.length - 1];
  // f: when it was sent; d: who sent it (Pulso shows both above the bubble, Eric 20 Dec 2026). The [Interno…] mark stays in
  // the text because Claude's sorting reads it; the cards turn it into a small label.
  const transcripcion = msgs.slice(-8).map((m) => ({ r: m.tipo === 'nuestro' ? 'b' : 'u', t: `${m === msgs[0] && m.asunto ? `Asunto: ${m.asunto}\n` : ''}${m.tipo === 'nuestro' && !aEl(m) ? '[Interno, no le llegó al cliente] ' : ''}${m.texto}`.slice(0, 2000),
    f: m.fecha, d: m.tipo === 'suyo' ? m.contacto : m.de || '' }));
  return { id: `gm:${h.id}`, canal: 'correo', fuente: 'Correo bodega', creada: msgs[0].fecha, actualizada: ultimo.fecha, pais: '', mensajes: suyos.length,
    transcripcion: JSON.stringify(transcripcion), contacto, nombre: nombre.slice(0, 80), firma: `${msgs[msgs.length - 1].fecha}|${msgs.length}`,
    ultimoNuestro: ultimo.tipo === 'nuestro', ultimaNuestra: Math.max(0, ...msgs.filter(aEl).map((m) => m.fecha)), ultimaSuya: Math.max(...suyos.map((m) => m.fecha)), asunto: msgs[0].asunto,
    respondio: QUIEN_RESPONDE[msgs.filter(aEl).pop()?.de] || '' };
}

// ---------- sorting each thread with Claude ----------
const SISTEMA = `Atiendes el correo general de Bodega Dos Búhos (viñedo y bodega orgánica en San Miguel de Allende, con restaurante, visitas, catas, picnic, petanca, eventos, club de vinos y venta de vino a restaurantes y distribuidores). Lees cada hilo de correo y decides si alguien del equipo tiene que atenderlo, para que nada importante se quede sin respuesta.
Para cada hilo entrega:
- negocio: true si lo escribió una persona o empresa con algo real (cliente, prospecto, evento, agencia, restaurante, distribuidor, proveedor que pide algo, prensa). false si es boletín, publicidad, notificación automática, banco, factura automática, redes sociales, spam.
- area: enoturismo (visitas, catas, picnic, petanca), restaurante, eventos (bodas, eventos privados o de empresa, grupos), vino (una persona que compra vino para ella, pedidos de la tienda), mayoreo (restaurante, hotel, tienda, distribuidor o importador que quiere comprar vino para revenderlo o servirlo), club (El Círculo), operador (agencias y operadores de tours), proveedor, prensa, otro.
- nombre: nombre de quien escribe. quien: huesped, evento, operador, proveedor, prensa, otro.
- pregunta: qué quiere, en una línea en español. resumen: cómo va el hilo en una o dos frases (si ya le contestamos, qué le dijimos).
- seguimiento: true SOLO si alguien del equipo debe responder y el hilo es de dinero, ventas o prensa:
  · alguien quiere comprar, reservar, cotizar, hacer un evento, comprar vino por caja o al mayoreo, distribuirnos o vendernos en su restaurante, hotel o tienda;
  · un problema con un pago, un cobro o una factura nuestra;
  · prensa, medios o una alianza que puede traer clientes;
  · la queja de un cliente;
  · o un cliente nos respondió y falta contestarle.
  false para todo lo demás, aunque sea de una persona real: encuestas y tareas de estudiantes, invitaciones institucionales o de gobierno, proveedores que nos ofrecen sus servicios, avisos de envío o rastreo de paquetes, solicitudes de empleo, peticiones de donativos, lo que ya quedó resuelto y lo que solo informa. Esos se quedan en el correo y no entran a Pulso.
- motivo: si seguimiento es true, qué hacer, en una frase concreta. prioridad (si seguimiento): alta = venta grande, evento, boda, grupo, operador, distribuidor, queja o algo urgente; media = cliente con una duda; baja = lo demás.
Los mensajes marcados BODEGA son nuestros; si dicen [Interno, no le llegó al cliente] fueron reenvíos entre el equipo y NO cuentan como respuesta al cliente. Entrega todo con la herramienta guardar_correos, una sola vez, con el mismo "i" de cada hilo.`;
const HERRAMIENTA = { name: 'guardar_correos', description: 'Guarda cómo se clasificó cada hilo.', input_schema: { type: 'object', required: ['hilos'], properties: { hilos: { type: 'array', items: { type: 'object',
  required: ['i', 'negocio', 'area', 'pregunta', 'resumen', 'seguimiento'], properties: { i: { type: 'integer' }, negocio: { type: 'boolean' }, area: { type: 'string', enum: AREAS }, nombre: { type: 'string' },
    quien: { type: 'string', enum: QUIEN }, pregunta: { type: 'string' }, resumen: { type: 'string' }, seguimiento: { type: 'boolean' }, motivo: { type: 'string' }, prioridad: { type: 'string', enum: PRIORIDAD } } } } } } };

export function leerClasificacion(j) {
  const uso = (j.content || []).find((c) => c.type === 'tool_use');
  let lista = uso && Array.isArray(uso.input?.hilos) ? uso.input.hilos : null;
  if (!lista) { const t = (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join(''), a = t.indexOf('['), b = t.lastIndexOf(']'); try { lista = a >= 0 && b > a ? JSON.parse(t.slice(a, b + 1)) : []; } catch { lista = []; } }
  const corta = (s, n) => String(s || '').trim().slice(0, n);
  return lista.filter((x) => x && Number.isInteger(x.i)).map((x) => ({ i: x.i, negocio: !!x.negocio, area: AREAS.includes(x.area) ? x.area : 'otro', nombre: nombrePropio(corta(x.nombre, 80)),
    quien: QUIEN.includes(x.quien) ? x.quien : 'otro', pregunta: corta(x.pregunta, 200), resumen: corta(x.resumen, 400), seguimiento: !!x.negocio && !!x.seguimiento,
    motivo: x.negocio && x.seguimiento ? corta(x.motivo, 240) : '', prioridad: x.negocio && x.seguimiento ? (PRIORIDAD.includes(x.prioridad) ? x.prioridad : 'media') : '' }));
}

async function clasificar(env, lote, fetcher) {
  const key = await secreto(env.ANTHROPIC_API_KEY);
  if (!key) throw new Error('Falta ANTHROPIC_API_KEY.');
  const texto = lote.map((c, i) => `### Hilo ${i} · de ${c.contacto}\n${JSON.parse(c.transcripcion).map((m) => `${m.r === 'b' ? 'BODEGA' : 'PERSONA'}: ${m.t.slice(0, 1500)}`).join('\n')}`).join('\n\n');
  const r = await fetcher('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: env.AI_MODEL || 'claude-sonnet-5-5', max_tokens: 4000, system: SISTEMA, thinking: { type: 'between_tools' }, tools: [HERRAMIENTA], messages: [{ role: 'user', content: texto }] }) });
  if (!r.ok) throw new Error(`Claude ${r.status}: ${(await r.text()).slice(0, 160)}`);
  return leerClasificacion(await r.json()).filter((x) => lote[x.i]);
}

// ---------- the cron's job ----------
export async function sincronizarBodega(env, ahora, { fetcher = fetch } = {}) {
  const db = env.DB, cuenta = await db.prepare('SELECT * FROM cuentas_correo WHERE buzon=?').bind(BUZON_BODEGA).first();
  if (!cuenta?.token || !env.GMAIL_OAUTH_CLIENT) return { ok: true, sinCuenta: true };
  try {
    const token = await tokenDe(env, cuenta, fetcher), h = { authorization: `Bearer ${token}` };
    const desde = cuenta.ultima ? cuenta.ultima - 2 * 3600_000 : ahora - PRIMERA_VEZ_DIAS * DIA;
    const listar = async (busca, max) => {
      const out = []; let page = '';
      do {
        const q = new URLSearchParams({ q: `${busca} after:${Math.floor(desde / 1000)}`, maxResults: '50', ...(page ? { pageToken: page } : {}) });
        const rl = await fetcher(`${GMAIL}/threads?${q}`, { headers: h }), j = await rl.json().catch(() => ({}));
        if (!rl.ok) throw new Error(rl.status === 403 ? 'Google no dio permiso de leer el correo: vuelve a conectar y marca la casilla de Gmail.' : `Gmail ${rl.status}: ${j.error?.message || ''}`);
        for (const t of j.threads || []) out.push(t.id);
        page = j.nextPageToken || '';
      } while (page && out.length < max);
      return out.slice(0, max);
    };
    const ids = await listar('in:inbox -category:promotions -category:social -category:updates -category:forums', MAX_HILOS);
    // Our replies in threads that are no longer in the inbox (answered and archived, Eric 17 Dec 2026: Tracy's reply
    // never showed). A sent-only thread Pulso doesn't know yet still marks the same person's chats as contacted, but
    // does not become a conversation of its own.
    const enBandeja = new Set(ids), enviados = (await listar('in:sent', MAX_HILOS)).filter((id) => !enBandeja.has(id));
    let leidos = 0;
    for (const id of [...ids, ...enviados]) {
      const soloEnviado = !enBandeja.has(id);
      const conocida = soloEnviado ? await db.prepare('SELECT 1 AS x FROM conversaciones WHERE id=?').bind(`gm:${id}`).first() : true;
      const rh = await fetcher(`${GMAIL}/threads/${id}?format=full`, { headers: h });
      if (!rh.ok) continue;
      const c = hiloAConversacion(await rh.json());
      if (!c) continue;
      if (!conocida) {
        if (c.ultimaNuestra && c.contacto) await db.prepare(`UPDATE conversaciones SET estado='contactado', atiende='Correo de bodega@', estado_en=? WHERE canal <> 'correo' AND lower(contacto)=? AND estado IN ('', 'pendiente') AND creada < ?`).bind(c.ultimaNuestra, c.contacto, c.ultimaNuestra).run();
        continue;
      }
      leidos++;
      // A thread the guest wrote in goes back to be sorted; one where we only replied keeps its sorting (Claude is not
      // asked again for our own reply: the status below needs no reading). The team's status follows who wrote last.
      await db.prepare(`INSERT INTO conversaciones (id, canal, fuente, creada, actualizada, pais, mensajes, transcripcion, contacto, firma, nombre) VALUES (?,?,?,?,?,?,?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET actualizada=excluded.actualizada, mensajes=excluded.mensajes, transcripcion=excluded.transcripcion, firma=excluded.firma,
          calificada=CASE WHEN conversaciones.firma = excluded.firma OR ?12 = 1 THEN conversaciones.calificada ELSE NULL END,
          intentos=CASE WHEN conversaciones.firma = excluded.firma OR ?12 = 1 THEN conversaciones.intentos ELSE 0 END`)
        .bind(c.id, c.canal, c.fuente, c.creada, c.actualizada, c.pais, c.mensajes, c.transcripcion, c.contacto, c.firma, c.nombre, c.ultimoNuestro ? 1 : 0).run();
      // Once someone on the team has written to the guest it is "En contacto", and it stays there when the guest writes
      // back: the card says "Escribió de nuevo" instead of sending a conversation a real person is handling back to the
      // queue (Eric, 6 Dec 2026).
      if (c.ultimaNuestra) await db.prepare(`UPDATE conversaciones SET estado='contactado', atiende=?, estado_en=? WHERE id=? AND estado IN ('', 'pendiente')`).bind(c.respondio || 'Respondido desde bodega@', c.ultimaNuestra, c.id).run();
      // A reply further along (from Gmail or Pulso) is the latest touch: the card stops saying the guest wrote again.
      if (c.ultimaNuestra) await db.prepare(`UPDATE conversaciones SET estado_en=? WHERE id=? AND estado IN ('contactado', 'propuesta') AND (estado_en IS NULL OR estado_en < ?)`).bind(c.ultimaNuestra, c.id, c.ultimaNuestra).run();
      // The same person's chats with Tito: answered by email counts as contacted there too.
      if (c.ultimaNuestra && c.contacto) await db.prepare(`UPDATE conversaciones SET estado='contactado', atiende='Correo de bodega@', estado_en=? WHERE canal <> 'correo' AND lower(contacto)=? AND estado IN ('', 'pendiente') AND creada < ?`).bind(c.ultimaNuestra, c.contacto, c.ultimaNuestra).run();
    }
    // Sort what is new or changed, newest first, a few threads per call.
    const pend = (await db.prepare(`SELECT id, contacto, transcripcion FROM conversaciones WHERE canal='correo' AND calificada IS NULL AND intentos < 3 ORDER BY actualizada DESC LIMIT ?`).bind(POR_CORRIDA).all()).results;
    let ordenados = 0, error = '';
    for (let i = 0; i < pend.length; i += LOTE) {
      const lote = pend.slice(i, i + LOTE);
      try {
        const notas = await clasificar(env, lote, fetcher), hechos = new Set(notas.map((n) => lote[n.i].id));
        await db.batch(notas.map((n) => db.prepare(`UPDATE conversaciones SET calificada=?, resultado=?, tema='otro', area=CASE WHEN area_fija=1 THEN area ELSE ? END, nombre=CASE WHEN ? <> '' THEN ? ELSE nombre END, quien=?, pregunta=?, resumen=?, problemas='[]', seguimiento=?, motivo=?, prioridad=CASE WHEN prioridad_fija=1 THEN prioridad ELSE ? END, valor=CASE WHEN valor_fijo=1 THEN valor ELSE NULL END, valor_intentos=0 WHERE id=?`)
          .bind(ahora, n.negocio ? 'informado' : 'fuera_de_tema', n.area, n.nombre, n.nombre, n.quien, n.pregunta, n.resumen, n.seguimiento ? 1 : 0, n.motivo, n.prioridad, lote[n.i].id)));
        ordenados += hechos.size;
        const faltan = lote.filter((c) => !hechos.has(c.id));
        if (faltan.length) await db.batch(faltan.map((c) => db.prepare('UPDATE conversaciones SET intentos = intentos + 1 WHERE id=?').bind(c.id)));
      } catch (e) { error = String(e.message || e).slice(0, 200); await db.batch(lote.map((c) => db.prepare('UPDATE conversaciones SET intentos = intentos + 1 WHERE id=?').bind(c.id))); }
    }
    // Mail that was not business is kept only a while; real threads stay like any conversation.
    await db.prepare(`DELETE FROM conversaciones WHERE canal='correo' AND resultado='fuera_de_tema' AND actualizada < ?`).bind(ahora - 120 * DIA).run();
    await db.prepare("UPDATE cuentas_correo SET ultima=?, error=? WHERE buzon=?").bind(ahora, error, BUZON_BODEGA).run();
    return { ok: !error, leidos, ordenados, ...(error ? { error } : {}) };
  } catch (e) {
    const error = String(e.message || e).slice(0, 200);
    await db.prepare('UPDATE cuentas_correo SET error=? WHERE buzon=?').bind(error, BUZON_BODEGA).run();
    return { ok: false, error };
  }
}
