// Instagram and Messenger from Pulso (Eric, 16-17 Dec 2026: the omni inbox). Meta app "Pulso Dos Buhos"
// (1826880298526073, Bodega portfolio) sends every message of the Page and the Instagram account to /meta/webhook.
// Tito (Chatbase) still answers; Pulso only keeps who wrote what, so a person can answer from the conversation's card.
//   verificar(url, env)                      GET /meta/webhook: Meta's one-time check of the address
//   firmaValida(env, cuerpo, cabecera)       X-Hub-Signature-256 with the app secret: nothing unsigned is kept
//   recibir(env, carga, ahora)               keeps the messages, then ties them to Tito's conversations
//   vincular(env, ahora)                     ties Instagram/Messenger conversations of the last week to their person
//   estadoMeta(env, conv, ahora)             { puede, abierta, hasta } for a conversation's card
//   enviarMeta(env, id, texto, quien, ahora) sends the reply where the person wrote; moves it to Contactado
import { anotarEnvio } from './enviar.js';

const GRAPH = 'https://graph.facebook.com/v21.0';
export const VENTANA_MS = 24 * 3_600_000;               // Meta lets a business answer for 24 h after the person's last message
const HUMANO_MS = 7 * 86_400_000;                       // the human-agent tag stretches it to 7 days, once Meta grants it
export const BORRAR_MS = 120 * 86_400_000;
const PLATAFORMA = { Instagram: 'instagram', Messenger: 'messenger' };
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
    out.push({ mid: String(msg.mid), plataforma, persona, cuenta, saliente: eco ? 1 : 0, texto: String(msg.text || '').slice(0, 2000), en: Number(m.timestamp) || Date.now() });
  }
  return out;
}

export async function recibir(env, carga, ahora) {
  const ms = mensajesDe(carga);
  for (const m of ms) await env.DB.prepare('INSERT OR IGNORE INTO meta_mensajes (mid, plataforma, persona, cuenta, saliente, texto, en) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(m.mid, m.plataforma, m.persona, m.cuenta, m.saliente, m.texto, m.en).run();
  if (ms.some((m) => !m.saliente)) await vincular(env, ahora);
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
  if (j.message_id) await db.prepare('INSERT OR IGNORE INTO meta_mensajes (mid, plataforma, persona, cuenta, saliente, texto, en) VALUES (?, ?, ?, ?, 1, ?, ?)').bind(String(j.message_id), PLATAFORMA[red], c.meta_persona, '', t.slice(0, 2000), ahora).run();
  await anotarEnvio(env, id, t, quien, `Le contestamos por ${red} desde Pulso.`, ahora);
  return { ok: true, para: red };
}

/** Health of the Meta link for managers: is the Page token valid, what may it do, which Page and Instagram account,
 *  and what has the webhook kept. Never returns a token. The app token (id|secret) is only used to ask Meta about it. */
export const META_APP_ID = '1826880298526073';
export async function saludMeta(env, fetcher = fetch) {
  const secretos = { app: !!env.META_APP_SECRET, verificacion: !!env.META_VERIFY_TOKEN, pagina: !!env.META_PAGE_TOKEN };
  const guardados = (await env.DB.prepare('SELECT plataforma, saliente, COUNT(*) AS n, MAX(en) AS ultimo FROM meta_mensajes GROUP BY plataforma, saliente').all()).results;
  const out = { secretos, guardados };
  if (!env.META_PAGE_TOKEN) return out;
  try {
    if (env.META_APP_SECRET) {
      const q = new URLSearchParams({ input_token: env.META_PAGE_TOKEN, access_token: `${META_APP_ID}|${env.META_APP_SECRET}` });
      const d = (await (await fetcher(`${GRAPH}/debug_token?${q}`)).json()).data || {};
      out.token = { valido: !!d.is_valid, tipo: d.type || '', permisos: d.scopes || [], vence: d.expires_at || 0, datos_hasta: d.data_access_expires_at || 0, error: d.error?.message || '' };
    }
    const p = await (await fetcher(`${GRAPH}/me?fields=id,name,instagram_business_account{id,username}`, { headers: { authorization: `Bearer ${env.META_PAGE_TOKEN}` } })).json();
    out.pagina = p.error ? { error: String(p.error.message || '').slice(0, 160) } : { id: p.id, nombre: p.name, instagram: p.instagram_business_account?.username || '' };
  } catch (e) { out.error = String(e).slice(0, 160); }
  return out;
}

/** Texts older than 120 days are cleared; the row stays so a retry is still recognized. */
export const purgarMeta = (env, ahora) => env.DB.prepare("UPDATE meta_mensajes SET texto='' WHERE en<? AND texto<>''").bind(ahora - BORRAR_MS).run();
