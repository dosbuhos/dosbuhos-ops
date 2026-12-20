// Instagram and Messenger from Pulso (Eric, 16-17 Dec 2026: the omni inbox). Meta app "Pulso Dos Buhos"
// (1826880298526073, Bodega portfolio) sends every message of the Page and the Instagram account to /meta/webhook.
// Tito (Chatbase) still answers; Pulso only keeps who wrote what, so a person can answer from the conversation's card.
//   verificar(url, env)                      GET /meta/webhook: Meta's one-time check of the address
//   firmaValida(env, cuerpo, cabecera)       X-Hub-Signature-256 with the app secret: nothing unsigned is kept
//   recibir(env, carga, ahora)               keeps the messages, then ties them to Tito's conversations
//   vincular(env, ahora)                     ties Instagram/Messenger conversations of the last week to their person
//   armarHilos(env, ahora)                   one card per person from Meta's messages, Tito's tied cards joined into it
//   traerMeta(env, ahora)                    reads Meta's latest conversations: the webhook's backstop and first fill
//   estadoMeta(env, conv, ahora)             { puede, abierta, hasta } for a conversation's card
//   enviarMeta(env, id, texto, quien, ahora) sends the reply where the person wrote; moves it to Contactado
//   saludMeta(env)                           managers' check of the link (never returns a token)
import { anotarEnvio } from './enviar.js';
import { deContacto } from './chatbase.js';

const GRAPH = 'https://graph.facebook.com/v21.0';
export const VENTANA_MS = 24 * 3_600_000;               // Meta lets a business answer for 24 h after the person's last message
const HUMANO_MS = 7 * 86_400_000;                       // the human-agent tag stretches it to 7 days, once Meta grants it
export const BORRAR_MS = 120 * 86_400_000;
const PLATAFORMA = { Instagram: 'instagram', Messenger: 'messenger' };
const FUENTE = { instagram: 'Instagram', messenger: 'Messenger' };
export const META_APP_ID = '1826880298526073';
const CHATBASE_APP = '237594556096384';                 // Tito's replies come through Chatbase's Meta app
export const HILO_MS = 30 * 86_400_000;                 // a person's card is built from their last 30 days
const TRAER_MS = 7 * 86_400_000;                        // the backstop reads conversations active in the last week
const SIN_TEXTO = '[Mandó una foto, un audio o un sticker]';
export const hiloId = (plataforma, persona) => `mt:${plataforma}:${persona}`;
const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
/** Text compared loosely: Chatbase and Meta can differ in spaces, case and accents. */
export const comparable = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

export function verificar(url, env) {
  const q = url.searchParams;
  if (q.get('hub.mode') === 'subscribe' && env.META_VERIFY_TOKEN && q.get('hub.verify_token') === env.META_VERIFY_TOKEN) return new Response(q.get('hub.challenge') || '', { headers: { 'content-type': 'text/plain' } });
  return new Response('No', { status: 403 });
}

export async function firmaValida(env, cuerpo, cabecera) {
  if (!env.META_APP_SECRET || !/^sha256=[0-9a-f]{64}$/.test(String(cabecera || ''))) return false;
  const k = await crypto.subtle.importKey('raw', enc.encode(env.META_APP_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const esperada = hex(await crypto.subtle.sign('HMAC', k, enc.encode(cuerpo)));
  const dada = cabecera.slice(7); let dif = 0;                    // same time whatever the first wrong digit
  for (let i = 0; i < 64; i++) dif |= esperada.charCodeAt(i) ^ dada.charCodeAt(i);
  return dif === 0;
}

/** Messages in one webhook call, normalized. Echoes are what our side wrote. */
export function mensajesDe(carga) {
  const plataforma = carga?.object === 'instagram' ? 'instagram' : carga?.object === 'page' ? 'messenger' : '';
  if (!plataforma) return [];
  const out = [];
  // standby: what the Page receives while another app owns the thread (only once conversation routing is set up; today
  // every connected app gets 'messaging')
  for (const e of carga.entry || []) for (const m of [...(e.messaging || []), ...(e.standby || [])]) {
    const msg = m.message; if (!msg || !msg.mid || msg.is_deleted) continue;
    const eco = !!msg.is_echo, persona = String(eco ? m.recipient?.id : m.sender?.id || ''), cuenta = String(eco ? m.sender?.id : m.recipient?.id || e.id || '');
    if (!persona) continue;
    out.push({ mid: String(msg.mid), plataforma, persona, cuenta, saliente: eco ? 1 : 0, app: eco ? String(msg.app_id || '') : '', texto: String(msg.text || '').slice(0, 2000), en: Number(m.timestamp) || Date.now() });
  }
  return out;
}

const guardarMensaje = (db, m) => db.prepare('INSERT OR IGNORE INTO meta_mensajes (mid, plataforma, persona, cuenta, saliente, app, texto, en) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
  .bind(m.mid, m.plataforma, m.persona, m.cuenta, m.saliente, m.app || '', m.texto, m.en);

export async function recibir(env, carga, ahora, fetcher = fetch) {
  const ms = mensajesDe(carga);
  if (ms.length) await env.DB.batch(ms.map((m) => guardarMensaje(env.DB, m)));
  // every person in this call gets their card now (an echo too: Tito's reply moves the card's transcript)
  const solo = [...new Map(ms.map((m) => [`${m.plataforma}:${m.persona}`, { plataforma: m.plataforma, persona: m.persona }])).values()];
  if (ms.some((m) => !m.saliente)) await vincular(env, ahora);
  // names are looked up by the quarter-hour read (traerMeta), so Meta gets its answer at once
  if (solo.length) await armarHilos(env, ahora, { solo, fetcher, perfiles: 0 });
  return { guardados: ms.length };
}

/** Ties each Instagram/Messenger conversation of the last week without a person to the one whose words match. */
export async function vincular(env, ahora) {
  const db = env.DB;
  const convs = (await db.prepare("SELECT id, fuente, creada, actualizada, transcripcion FROM conversaciones WHERE meta_persona='' AND fuente IN ('Instagram','Messenger') AND actualizada>? AND transcripcion<>''").bind(ahora - 7 * 86_400_000).all()).results;
  let n = 0;
  for (const c of convs) {
    const suyos = new Set((JSON.parse(c.transcripcion || '[]')).filter((m) => m.r === 'u').map((m) => comparable(m.t)).filter((t) => t.length >= 2));
    if (!suyos.size) continue;
    const cand = (await db.prepare("SELECT persona, texto FROM meta_mensajes WHERE plataforma=? AND saliente=0 AND texto<>'' AND en BETWEEN ? AND ?").bind(PLATAFORMA[c.fuente], c.creada - 600_000, c.actualizada + 600_000).all()).results;
    // the person whose messages match most of this conversation's. It takes one message longer than a greeting: a lone
    // "hola" could be anyone, and a tie (two people with the same words) is left alone
    const votos = new Map();
    for (const m of cand) if (suyos.has(comparable(m.texto))) votos.set(m.persona, (votos.get(m.persona) || 0) + (comparable(m.texto).length > 12 ? 3 : 1));
    const orden = [...votos].sort((a, b) => b[1] - a[1]);
    if (!orden.length || orden[0][1] < 3 || (orden[1] && orden[1][1] === orden[0][1])) continue;
    await db.prepare('UPDATE conversaciones SET meta_persona=? WHERE id=?').bind(orden[0][0], c.id).run(); n++;
  }
  return { vinculadas: n };
}

/** One card per person ('mt:<plataforma>:<id>'), built from what Meta sent: their messages, Tito's replies and the
 *  team's. Graded, assigned and valued like any chat. A Tito conversation tied to the same person joins it (its status,
 *  owner, notes and history carry over the first time), so the person has one card. A closed card opens again when they
 *  write after it was closed. */
export async function armarHilos(env, ahora, { solo = null, fetcher = fetch, perfiles = 5 } = {}) {
  const db = env.DB;
  const quienes = solo || (await db.prepare('SELECT plataforma, persona FROM meta_mensajes WHERE saliente=0 GROUP BY plataforma, persona HAVING MAX(en) > ?').bind(ahora - HILO_MS).all()).results;
  let hechos = 0;
  for (const q of quienes) {
    const ms = (await db.prepare('SELECT saliente, app, texto, en FROM meta_mensajes WHERE plataforma=? AND persona=? AND en > ? ORDER BY en DESC LIMIT 60').bind(q.plataforma, q.persona, ahora - HILO_MS).all()).results.reverse();
    const suyos = ms.filter((m) => !m.saliente);
    if (!suyos.length) continue;                       // a person only we wrote to has no card
    const id = hiloId(q.plataforma, q.persona);
    const trans = ms.map((m) => ({ r: !m.saliente ? 'u' : m.app === CHATBASE_APP ? 'b' : 'a', t: (m.texto || (m.saliente ? '' : SIN_TEXTO)).slice(0, 2000), f: m.en })).filter((m) => m.t);
    const contacto = suyos.map((m) => deContacto(m.texto)).find(Boolean) || '';
    const ultimo = ms[ms.length - 1].en, suyoUltimo = suyos[suyos.length - 1].en;
    const antes = await db.prepare('SELECT id, estado, nota, ruta_en FROM conversaciones WHERE id=?').bind(id).first();
    // nobody has worked the card yet (no status, note or confirmed owner): a tied Tito chat's work carries over
    const intacta = !antes || (!antes.estado && !antes.nota && !antes.ruta_en);
    await db.prepare(`INSERT INTO conversaciones (id, canal, fuente, creada, actualizada, pais, mensajes, transcripcion, contacto, firma, meta_persona)
        VALUES (?, 'chat', ?, ?, ?, '', ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET actualizada=MAX(conversaciones.actualizada, excluded.actualizada), mensajes=excluded.mensajes, transcripcion=excluded.transcripcion,
          contacto=CASE WHEN excluded.contacto <> '' THEN excluded.contacto ELSE conversaciones.contacto END, firma=excluded.firma,
          calificada=CASE WHEN conversaciones.firma = excluded.firma THEN conversaciones.calificada ELSE NULL END,
          intentos=CASE WHEN conversaciones.firma = excluded.firma THEN conversaciones.intentos ELSE 0 END`)
      .bind(id, FUENTE[q.plataforma], ms[0].en, ultimo, suyos.length, JSON.stringify(trans), contacto.slice(0, 80), `${ultimo}|${ms.length}`, q.persona).run();
    // Tito's conversations already tied to this person join the card
    const tito = (await db.prepare("SELECT id, estado, estado_en, asignado, area, area_fija, prioridad, prioridad_fija, tipo, valor, valor_fijo, valor_base, nota, atiende, ruta_en, ruta_por, nombre FROM conversaciones WHERE meta_persona=? AND id<>? AND unida_a='' ORDER BY actualizada DESC").bind(q.persona, id).all()).results;
    const st = [];
    if (intacta && tito.length) {
      const t = tito[0];
      // only what Tito's chat has: an empty field there never blanks the card's
      const t_ = (c) => `${c}=COALESCE(NULLIF(?, ''), ${c})`, n_ = (c) => `${c}=COALESCE(?, ${c})`, f_ = (c) => `${c}=MAX(?, ${c})`;
      st.push(db.prepare(`UPDATE conversaciones SET ${[t_('estado'), n_('estado_en'), t_('asignado'), t_('area'), f_('area_fija'), t_('prioridad'), f_('prioridad_fija'), t_('tipo'), n_('valor'), f_('valor_fijo'), t_('valor_base'), t_('nota'), t_('atiende'), n_('ruta_en'), t_('ruta_por'), t_('nombre')].join(', ')} WHERE id=?`)
        .bind(t.estado, t.estado_en, t.asignado, t.area, t.area_fija, t.prioridad, t.prioridad_fija, t.tipo, t.valor, t.valor_fijo, t.valor_base, t.nota, t.atiende, t.ruta_en, t.ruta_por, t.nombre, id));
    }
    for (const t of tito) {
      st.push(db.prepare("UPDATE conversaciones SET unida_a=?, ruta_por=? WHERE id=?").bind(id, `Pulso: la misma persona en ${FUENTE[q.plataforma]}`, t.id));
      st.push(db.prepare('UPDATE conv_historial SET conv=? WHERE conv=?').bind(id, t.id));
    }
    if (st.length) await db.batch(st);
    // they wrote again after the card was closed as done or set aside: it opens again
    const ahoraEs = await db.prepare('SELECT estado, estado_en FROM conversaciones WHERE id=?').bind(id).first();
    if (ahoraEs && ['resuelto', 'descartado'].includes(ahoraEs.estado) && suyoUltimo > (ahoraEs.estado_en || 0)) {
      await db.batch([db.prepare("UPDATE conversaciones SET estado='', estado_en=? WHERE id=?").bind(ahora, id),
        db.prepare('INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES (?, ?, ?, ?, ?)').bind(id, '', `Volvió a escribir por ${FUENTE[q.plataforma]}`, 'Pulso', ahora)]);
    }
    // the person's name on Instagram or Facebook, once, for a card that has none (Meta lets a Page read who wrote to it)
    if (perfiles > 0 && env.META_PAGE_TOKEN) {
      const sinNombre = await db.prepare("SELECT 1 AS si FROM conversaciones WHERE id=? AND nombre=''").bind(id).first();
      if (sinNombre) { perfiles--; const n = await perfil(env, q.plataforma, q.persona, fetcher).catch(() => '');
        if (n) await db.prepare("UPDATE conversaciones SET nombre=? WHERE id=? AND nombre=''").bind(n.slice(0, 80), id).run(); }
    }
    hechos++;
  }
  return { hilos: hechos };
}

async function perfil(env, plataforma, persona, fetcher) {
  const campos = plataforma === 'instagram' ? 'name,username' : 'first_name,last_name';
  const j = await (await fetcher(`${GRAPH}/${encodeURIComponent(persona)}?fields=${campos}`, { headers: { authorization: `Bearer ${env.META_PAGE_TOKEN}` } })).json();
  if (!j || j.error) return '';
  return (j.name || [j.first_name, j.last_name].filter(Boolean).join(' ') || (j.username ? `@${j.username}` : '')).trim();
}

/** Our Page's and Instagram account's ids, from Meta's check of the Page token (needs the app secret). */
async function cuentas(env, fetcher) {
  const q = new URLSearchParams({ input_token: env.META_PAGE_TOKEN, access_token: `${META_APP_ID}|${env.META_APP_SECRET}` });
  const d = (await (await fetcher(`${GRAPH}/debug_token?${q}`)).json()).data || {};
  const para = (perm) => ((d.granular_scopes || []).find((g) => g.scope === perm)?.target_ids) || [];
  return { messenger: new Set([d.profile_id, ...para('pages_messaging')].filter(Boolean).map(String)), instagram: new Set(para('instagram_manage_messages').map(String)) };
}

/** Reads the Page's and the Instagram account's latest conversations: what the webhook missed (it was down, or before
 *  it was connected) comes in, and the cards are built. Runs every quarter hour and when a manager asks. */
export async function traerMeta(env, ahora, fetcher = fetch) {
  if (!env.META_PAGE_TOKEN || !env.META_APP_SECRET) return { ok: false, error: 'Falta conectar Instagram y Messenger con Pulso.' };
  const db = env.DB, nuestras = await cuentas(env, fetcher), out = {};
  for (const plataforma of ['instagram', 'messenger']) {
    let traidos = 0, error = '';
    try {
      // the list first, then each recent conversation's messages: Instagram refuses both in one call ("reduce the amount of data")
      const pedir = async (ruta) => { const j = await (await fetcher(`${GRAPH}/${ruta}`, { headers: { authorization: `Bearer ${env.META_PAGE_TOKEN}` } })).json();
        if (j.error) throw new Error(String(j.error.message || 'Meta no respondió').slice(0, 200)); return j; };
      // after the first fill, only conversations that moved since the last good read (ten minutes of overlap)
      const previa = await db.prepare('SELECT leida_en FROM meta_sync WHERE plataforma=?').bind(plataforma).first();
      const desde = Math.max(ahora - TRAER_MS, ((previa && previa.leida_en) || 0) - 600_000);
      const j = await pedir(`me/conversations?platform=${plataforma}&fields=updated_time,participants&limit=25`);
      j.data = (j.data || []).filter((c) => c.id && Date.parse(c.updated_time) >= desde);
      for (const c of j.data) c.messages = (await pedir(`${encodeURIComponent(c.id)}?fields=messages.limit(20){id,created_time,from,message}`)).messages;
      // our side: the account the token speaks for; with no list (Meta didn't say), the one in every conversation
      let nuestra = nuestras[plataforma];
      if (!nuestra.size) { const cuenta = new Map(); for (const c of j.data || []) for (const p of c.participants?.data || []) cuenta.set(String(p.id), (cuenta.get(String(p.id)) || 0) + 1);
        const [top] = [...cuenta].sort((a, b) => b[1] - a[1]); if (top && top[1] > 1) nuestra = new Set([top[0]]); }
      for (const c of j.data || []) {
        const otro = (c.participants?.data || []).map((p) => String(p.id)).find((x) => !nuestra.has(x));
        if (!otro) continue;
        for (const m of c.messages?.data || []) {
          const en = Date.parse(m.created_time) || 0, saliente = nuestra.has(String(m.from?.id)) ? 1 : 0, texto = String(m.message || '').slice(0, 2000);
          if (!m.id || en < ahora - HILO_MS) continue;
          // the webhook may have kept it already under the same id (INSERT OR IGNORE) or, to be safe, as the same words a second apart
          const ya = await db.prepare('SELECT 1 AS si FROM meta_mensajes WHERE mid=? OR (persona=? AND saliente=? AND texto=? AND ABS(en-?) < 5000)').bind(String(m.id), otro, saliente, texto, en).first();
          if (ya) continue;
          await guardarMensaje(db, { mid: String(m.id), plataforma, persona: otro, cuenta: [...nuestra][0] || '', saliente, app: '', texto, en }).run();
          traidos++;
        }
      }
    } catch (e) { error = String(e.message || e).slice(0, 200); }
    await db.prepare(`INSERT INTO meta_sync (plataforma, leida_en, intento_en, traidos, error) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(plataforma) DO UPDATE SET leida_en=CASE WHEN excluded.error='' THEN excluded.leida_en ELSE meta_sync.leida_en END, intento_en=excluded.intento_en, traidos=excluded.traidos, error=excluded.error`)
      .bind(plataforma, error ? 0 : ahora, ahora, traidos, error).run();
    out[plataforma] = error ? { error } : { traidos };
  }
  await vincular(env, ahora);
  const h = await armarHilos(env, ahora, { fetcher });
  return { ok: true, ...out, ...h };
}

/** Whether the card can send by Instagram or Messenger, and until when. */
export async function estadoMeta(env, c, ahora) {
  if (!c || !c.meta_persona || !PLATAFORMA[c.fuente]) return null;
  const u = await env.DB.prepare('SELECT MAX(en) AS en FROM meta_mensajes WHERE persona=? AND saliente=0').bind(c.meta_persona).first();
  const ultimo = (u && u.en) || 0, humano = env.META_HUMAN_AGENT === '1';
  const hasta = ultimo + (humano ? HUMANO_MS : VENTANA_MS);
  return { puede: !!env.META_PAGE_TOKEN, abierta: ahora < hasta, hasta: ultimo ? hasta : null };
}

export async function enviarMeta(env, id, texto, quien, ahora, fetcher = fetch) {
  const db = env.DB, c = await db.prepare('SELECT id, fuente, estado, meta_persona FROM conversaciones WHERE id=?').bind(id).first();
  if (!c) return { error: 'No existe esa conversación.' };
  const red = c.fuente;
  if (!PLATAFORMA[red] || !c.meta_persona) return { error: 'Esta conversación no se puede contestar desde Pulso: ábrela en la bandeja de Meta.' };
  if (!env.META_PAGE_TOKEN) return { error: 'Falta conectar Instagram y Messenger con Pulso.' };
  const t = String(texto || '').trim(); if (t.length < 2) return { error: 'Escribe la respuesta antes de mandarla.' };
  const u = await db.prepare('SELECT MAX(en) AS en FROM meta_mensajes WHERE persona=? AND saliente=0').bind(c.meta_persona).first(), ultimo = (u && u.en) || 0;
  const dentro = ahora - ultimo < VENTANA_MS, humano = !dentro && env.META_HUMAN_AGENT === '1' && ahora - ultimo < HUMANO_MS;
  if (!dentro && !humano) return { error: `Pasaron más de 24 horas desde su último mensaje y ${red} ya no deja contestarle desde fuera. Escríbele desde la app de ${red}.` };
  const cuerpo = { recipient: { id: c.meta_persona }, message: { text: t.slice(0, 1000) }, ...(humano ? { messaging_type: 'MESSAGE_TAG', tag: 'HUMAN_AGENT' } : { messaging_type: 'RESPONSE' }) };
  const r = await fetcher(`${GRAPH}/me/messages`, { method: 'POST', headers: { authorization: `Bearer ${env.META_PAGE_TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return { error: `${red} no lo aceptó: ${String(j.error?.message || r.status).slice(0, 120)}` };
  if (j.message_id) await guardarMensaje(db, { mid: String(j.message_id), plataforma: PLATAFORMA[red], persona: c.meta_persona, cuenta: '', saliente: 1, app: META_APP_ID, texto: t.slice(0, 2000), en: ahora }).run();
  await anotarEnvio(env, id, t, quien, `Le contestamos por ${red} desde Pulso.`, ahora);
  // a Meta card's transcript is Meta's own messages: rebuilt, the reply shows as the team's
  if (j.message_id && c.id.startsWith('mt:')) await armarHilos(env, ahora, { solo: [{ plataforma: PLATAFORMA[red], persona: c.meta_persona }], fetcher, perfiles: 0 });
  return { ok: true, para: red };
}

/** Health of the Meta link for managers: is the Page token valid, what may it do, which Page and Instagram account,
 *  and what has the webhook kept. Never returns a token. The app token (id|secret) is only used to ask Meta about it. */
export async function saludMeta(env, fetcher = fetch) {
  const secretos = { app: !!env.META_APP_SECRET, verificacion: !!env.META_VERIFY_TOKEN, pagina: !!env.META_PAGE_TOKEN };
  const guardados = (await env.DB.prepare('SELECT plataforma, saliente, COUNT(*) AS n, MAX(en) AS ultimo FROM meta_mensajes GROUP BY plataforma, saliente').all()).results;
  const lecturas = (await env.DB.prepare('SELECT plataforma, leida_en, intento_en, traidos, error FROM meta_sync').all()).results;
  const tarjetas = (await env.DB.prepare("SELECT fuente, COUNT(*) AS n, SUM(unida_a='') AS vigentes FROM conversaciones WHERE id LIKE 'mt:%' GROUP BY fuente").all()).results;
  const out = { secretos, guardados, lecturas, tarjetas };
  if (!env.META_PAGE_TOKEN || !env.META_APP_SECRET) return out;
  try {
    // debug_token alone: reading the Page's name would need pages_read_engagement, which Pulso doesn't ask for
    const q = new URLSearchParams({ input_token: env.META_PAGE_TOKEN, access_token: `${META_APP_ID}|${env.META_APP_SECRET}` });
    const d = (await (await fetcher(`${GRAPH}/debug_token?${q}`)).json()).data || {};
    const para = (perm) => ((d.granular_scopes || []).find((g) => g.scope === perm)?.target_ids) || [];
    out.token = { valido: !!d.is_valid, tipo: d.type || '', pagina: d.profile_id || '', permisos: d.scopes || [], vence: d.expires_at || 0, datos_hasta: d.data_access_expires_at || 0, error: d.error?.message || '' };
    out.alcance = { messenger: para('pages_messaging'), instagram: para('instagram_manage_messages') };
  } catch (e) { out.error = String(e).slice(0, 160); }
  return out;
}

/** Texts older than 120 days are cleared; the row stays so a retry is still recognized. */
export const purgarMeta = (env, ahora) => env.DB.prepare("UPDATE meta_mensajes SET texto='' WHERE en<? AND texto<>''").bind(ahora - BORRAR_MS).run();
