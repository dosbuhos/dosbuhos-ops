// Google Business Profile: the official review feed and the way to publish replies, once Google grants the API
// (requested Dec 5 2026; the project's quota was 0 until then). Until then reviews come in through /importar/resenas.
//   ligaNegocio(env, ahora)            the one-time Google sign-in of the Business Profile owner (scope business.manage)
//   conectarNegocio(request, env, ahora)  Google returns here: keep the encrypted refresh token, find the location
//   sincronizarGoogle(env, ahora)      cron: every review with its exact time and the owner's reply → importar()
//   publicarRespuesta(env, id, texto)  post (or replace) the public reply to one review
// The token row lives in cuentas_correo under buzon 'negocio:google' (same encryption as the bodega inbox).
import { secreto } from './chatbase.js';
import { cifrar, descifrar } from './bodega.js';
import { importar } from './resenas.js';

const SCOPE = 'https://www.googleapis.com/auth/business.manage';
const CUENTA = 'negocio:google';
const ESTRELLAS = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };
const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const redirect = (env) => env.GBP_OAUTH_REDIRECT || 'https://reservaciones.dos-buhos.workers.dev/auth/google-negocio';
async function firma(env, t) {
  const k = await crypto.subtle.importKey('raw', enc.encode(`gbp:${env.HUB_SECRET || (env.ENVIRONMENT === 'dev' ? 'dev-local' : '')}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', k, enc.encode(t))).slice(0, 22);
}

export async function ligaNegocio(env, ahora) {
  if (!env.GMAIL_OAUTH_CLIENT) return null;
  const exp = Math.floor((ahora + 20 * 60_000) / 1000).toString(36);
  const q = new URLSearchParams({ client_id: env.GMAIL_OAUTH_CLIENT, redirect_uri: redirect(env), response_type: 'code', scope: SCOPE, access_type: 'offline', prompt: 'consent', state: `${exp}.${await firma(env, exp)}` });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

const pagina = (titulo, texto, ok) => new Response(`<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${titulo} · Pulso</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f2f4f5;font:17px/1.45 ui-sans-serif,system-ui,sans-serif;color:#141a1e;padding:20px}main{background:#fff;border:1px solid #e1e6e9;border-radius:16px;padding:28px 24px;max-width:460px;text-align:center}h1{font-size:1.3rem;margin:0 0 8px;color:${ok ? '#1d7a46' : '#b42318'}}p{margin:0;color:#5d6870}</style></head>
<body><main><h1>${titulo}</h1><p>${texto}</p></main></body></html>`, { status: ok ? 200 : 400, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });

async function token(env, refresh, fetcher) {
  const r = await fetcher('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: env.GMAIL_OAUTH_CLIENT, client_secret: (await secreto(env.GMAIL_OAUTH_SECRET)).trim(), refresh_token: refresh, grant_type: 'refresh_token' }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error(j.error === 'invalid_grant' ? 'Google retiró el permiso del perfil de negocio: vuelve a conectarlo desde Pulso.' : `Google ${r.status}: ${j.error || ''}`);
  return j.access_token;
}
const gget = async (url, t, fetcher) => { const r = await fetcher(url, { headers: { authorization: `Bearer ${t}` } }); const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(r.status === 429 || /quota/i.test(j.error?.message || '') ? 'Google todavía no aprueba el acceso a la API del perfil de negocio (cuota 0).' : `Google ${r.status}: ${j.error?.message || ''}`); return j; };

/** The account and location of Bodega Dos Búhos, found once after sign-in. */
async function ubicacion(t, fetcher) {
  const cuentas = (await gget('https://mybusinessaccountmanagement.googleapis.com/v1/accounts', t, fetcher)).accounts || [];
  for (const c of cuentas) {
    const locs = (await gget(`https://mybusinessbusinessinformation.googleapis.com/v1/${c.name}/locations?readMask=name,title&pageSize=100`, t, fetcher)).locations || [];
    const l = locs.find((x) => /dos b[uú]hos/i.test(x.title || '')) || (locs.length === 1 ? locs[0] : null);
    if (l) return `${c.name}/${l.name}`;                                        // accounts/123/locations/456
  }
  return null;
}

export async function conectarNegocio(request, env, ahora, fetcher = fetch) {
  const u = new URL(request.url), code = u.searchParams.get('code'), [exp, f] = (u.searchParams.get('state') || '').split('.');
  if (u.searchParams.get('error')) return pagina('No se conectó', 'Se canceló el permiso en Google.', false);
  if (!code || !exp || f !== await firma(env, exp) || parseInt(exp, 36) * 1000 < ahora) return pagina('Liga vencida', 'Vuelve a pedir la liga en Pulso → Reseñas.', false);
  const r = await fetcher('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: env.GMAIL_OAUTH_CLIENT, client_secret: (await secreto(env.GMAIL_OAUTH_SECRET)).trim(), redirect_uri: redirect(env), grant_type: 'authorization_code' }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.refresh_token) return pagina('No se conectó', `Google no dio el permiso (${j.error_description || j.error || r.status}).`, false);
  let loc = null, aviso = '';
  try { loc = await ubicacion(j.access_token, fetcher); } catch (e) { aviso = String(e.message || e); }
  await env.DB.prepare(`INSERT INTO cuentas_correo (buzon, token, conectada, error) VALUES (?,?,?,?) ON CONFLICT(buzon) DO UPDATE SET token=excluded.token, conectada=excluded.conectada, error=excluded.error`)
    .bind(CUENTA, `${await cifrar(env, j.refresh_token)}|${loc || ''}`, ahora, aviso).run();
  return pagina('Perfil de Google conectado', loc ? 'Pulso ya lee las reseñas de Google y puede publicar respuestas.' : `Quedó el permiso; falta que Google abra la API. ${aviso}`, true);
}

async function cuenta(env, fetcher) {
  const c = await env.DB.prepare('SELECT token FROM cuentas_correo WHERE buzon=?').bind(CUENTA).first();
  if (!c?.token) return null;
  const [cif, loc] = c.token.split('|');
  const t = await token(env, await descifrar(env, cif), fetcher);
  return { t, loc: loc || await ubicacion(t, fetcher) };
}

/** Every review of the location, newest first, with exact times; then the listing's average and count. */
/** The review as its author wrote it. Google adds its translation to a review written in another language than the
 *  account's, in one of two shapes: "(Translated by Google) <translation>\n\n(Original)\n<original>" (the original
 *  last), or "<original>\n\n(Translated by Google)\n<translation>". Until 16 Dec 2026 only the second was handled, and
 *  the first lost the whole text: every review in Spanish arrived empty. */
export function textoOriginal(comment) {
  const s = String(comment || ''), o = s.indexOf('(Original)');
  if (o >= 0) return s.slice(o + '(Original)'.length).trim();
  return s.replace(/\(Translated by Google\)[\s\S]*$/, '').trim();
}

export async function sincronizarGoogle(env, ahora, { fetcher = fetch } = {}) {
  try {
    const c = await cuenta(env, fetcher);
    if (!c) return { ok: true, sinCuenta: true };
    if (!c.loc) throw new Error('No se encontró la ubicación de Dos Búhos en el perfil de negocio.');
    const resenas = []; let page = '', promedio = null, total = null;
    do {
      const j = await gget(`https://mybusiness.googleapis.com/v4/${c.loc}/reviews?pageSize=50&orderBy=updateTime%20desc${page ? `&pageToken=${page}` : ''}`, c.t, fetcher);
      promedio = j.averageRating ?? promedio; total = j.totalReviewCount ?? total;
      for (const r of j.reviews || []) resenas.push({ id: r.reviewId, autor: r.reviewer?.displayName || '', autorInfo: '', estrellas: ESTRELLAS[r.starRating] || 0,
        texto: textoOriginal(r.comment), fecha: Date.parse(r.createTime),
        respuesta: r.reviewReply?.comment || '', respuestaFecha: r.reviewReply?.updateTime ? Date.parse(r.reviewReply.updateTime) : undefined });
      page = j.nextPageToken || '';
    } while (page && resenas.length < 3000);
    const r = await importar(env, { fuente: 'google', promedio, total, resenas }, ahora);
    await env.DB.prepare("UPDATE cuentas_correo SET ultima=?, error='' WHERE buzon=?").bind(ahora, CUENTA).run();
    return { ok: true, ...r };
  } catch (e) {
    const error = String(e.message || e).slice(0, 200);
    await env.DB.prepare('UPDATE cuentas_correo SET error=? WHERE buzon=?').bind(error, CUENTA).run();
    return { ok: false, error };
  }
}

/** Publish the reply on Google; on success the review counts as answered with that text. */
export async function publicarRespuesta(env, id, texto, quien, ahora, fetcher = fetch) {
  const c = await cuenta(env, fetcher);
  if (!c?.loc) return { ok: false, error: 'El perfil de Google no está conectado.' };
  const reviewId = String(id).replace(/^g:/, '');
  const r = await fetcher(`https://mybusiness.googleapis.com/v4/${c.loc}/reviews/${encodeURIComponent(reviewId)}/reply`, { method: 'PUT', headers: { authorization: `Bearer ${c.t}`, 'content-type': 'application/json' }, body: JSON.stringify({ comment: texto }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return { ok: false, error: `Google ${r.status}: ${j.error?.message || ''}` };
  await env.DB.prepare("UPDATE resenas SET respuesta=?, respuesta_fecha=?, estado='respondida', estado_por=?, estado_en=? WHERE id=?").bind(texto, ahora, quien, ahora, id).run();
  return { ok: true };
}

export async function estadoNegocio(env) {
  const c = await env.DB.prepare('SELECT conectada, ultima, error FROM cuentas_correo WHERE buzon=?').bind(CUENTA).first();
  return { conectada: c?.conectada || null, ultima: c?.ultima || null, error: c?.error || '' };
}
