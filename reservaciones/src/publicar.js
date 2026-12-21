// A finished flyer posted from Pulso to the Dos Búhos Page on Facebook and its Instagram account (Eric, 20 Dec 2026:
// "now that we're connected to Facebook and Instagram directly, can we post it ... directly through the app?").
// Only an approved flyer with its finished picture (flyer_finales), only managers, only when someone presses
// "Publicar" after reading the caption. Nothing here posts on its own.
//   GET  /flyer/publicar?id=      what the sheet needs: can this account post, is Meta ready, what was posted before
//   POST /flyer/publicar/texto    a caption drafted by Claude from the flyer and its program, for the person to edit
//   POST /flyer/publicar          { id, texto, redes: ['facebook', 'instagram'] }: posts, and says where
//   GET  /pub/<llave>.jpg         (no sign-in) the picture Meta fetches; an unguessable name, two days, then gone
// Meta: Graph API with a Page token that may manage posts (pages_manage_posts, pages_read_engagement) and publish to
// Instagram (instagram_content_publish). META_PUBLICAR_TOKEN (a system user's token from Business settings, so it
// never expires and the messaging token is untouched) or, if it already has those permissions, META_PAGE_TOKEN.
import { claude } from './programas.js';
import { secreto } from './chatbase.js';

const GRAPH = 'https://graph.facebook.com/v21.0';
export const PAGE_ID = '197237040383986';                 // Bodega Dos Búhos (debug_token's profile_id, 20 Dec 2026)
const PERMISOS = ['pages_manage_posts', 'pages_read_engagement', 'instagram_content_publish'];
const VIDA_MS = 2 * 86_400_000;
const MAX_TEXTO = 2200;                                   // Instagram's caption limit
const REDES = ['facebook', 'instagram'];
const final64 = async (db, id) => ((await db.prepare('SELECT datos FROM flyer_finales WHERE flyer_id=? ORDER BY parte').bind(id).all()).results || []).map((r) => r.datos).join('');
const deBase64 = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const llaveNueva = () => [...crypto.getRandomValues(new Uint8Array(18))].map((b) => b.toString(16).padStart(2, '0')).join('');

/** What Meta answered, in words someone at the winery can act on. */
function errorMeta(j, red) {
  const e = (j && j.error) || {}, c = Number(e.code) || 0, m = String(e.message || '').slice(0, 200);
  if (c === 10 || c === 200 || /permission/i.test(m)) return `Meta no deja publicar en ${red}: a la llave le falta el permiso. Hay que hacer la llave de publicar (los pasos están en Pulso).`;
  if (c === 190) return 'La llave de Meta ya no sirve (venció o se cambió la contraseña). Hay que hacer una nueva.';
  if (c === 9004 || /download|fetch/i.test(m)) return `${red} no pudo bajar la imagen. Intenta otra vez en un minuto.`;
  if (c === 4 || c === 17 || c === 32 || c === 613) return 'Meta pide esperar: demasiadas publicaciones seguidas. Intenta en unos minutos.';
  return `${red}: ${m || 'Meta no aceptó la publicación.'}`;
}

/** The token to post with and the Page's own token, plus the Instagram account tied to the Page. */
async function llaves(env, fetcher) {
  const t = (await secreto(env.META_PUBLICAR_TOKEN)) || env.META_PAGE_TOKEN || '';
  if (!t) return { error: 'Falta la llave de Meta para publicar.' };
  const j = await (await fetcher(`${GRAPH}/${PAGE_ID}?fields=access_token,instagram_business_account`, { headers: { authorization: `Bearer ${t}` } })).json().catch(() => ({}));
  if (j.error) return { error: errorMeta(j, 'Facebook') };
  return { pagina: j.access_token || t, ig: (j.instagram_business_account && j.instagram_business_account.id) || '' };
}

/** Can the token post? Asked of Meta (debug_token, with the app's own token), never returned. */
export async function listoParaPublicar(env, fetcher = fetch) {
  const t = (await secreto(env.META_PUBLICAR_TOKEN)) || env.META_PAGE_TOKEN || '';
  if (!t || !env.META_APP_SECRET) return { listo: false, faltan: PERMISOS, llave: !!t };
  const q = new URLSearchParams({ input_token: t, access_token: `1826880298526073|${env.META_APP_SECRET}` });
  const d = ((await (await fetcher(`${GRAPH}/debug_token?${q}`)).json().catch(() => ({}))).data) || {};
  const faltan = PERMISOS.filter((p) => !(d.scopes || []).includes(p));
  return { listo: !!d.is_valid && !faltan.length, faltan, llave: true, valida: !!d.is_valid, propia: !!(await secreto(env.META_PUBLICAR_TOKEN)) };
}

async function flyerDe(db, id) {
  const f = await db.prepare('SELECT id, llave, titulo, mes, estado, direccion, maqueta FROM flyers WHERE id=?').bind(Number(id) || 0).first();
  if (!f) return { error: 'Ese flyer ya no existe.' };
  if (f.estado !== 'aprobado') return { error: 'Solo se publica un flyer aprobado.' };
  return { f };
}

export async function estado(env, id, yo, fetcher = fetch) {
  const hechas = ((await env.DB.prepare('SELECT id, redes, facebook, instagram, enlace_fb, enlace_ig, error, por, creado, texto FROM flyer_publicaciones WHERE flyer_id=? ORDER BY creado DESC LIMIT 10').bind(Number(id) || 0).all()).results || [])
    .map((r) => ({ redes: String(r.redes || '').split(',').filter(Boolean), facebook: r.enlace_fb || (r.facebook ? 'si' : ''), instagram: r.enlace_ig || (r.instagram ? 'si' : ''), error: r.error, por: r.por, en: r.creado, texto: r.texto }));
  return { puede: !!yo.gerencia, ...(yo.gerencia ? await listoParaPublicar(env, fetcher).catch(() => ({ listo: false, faltan: PERMISOS })) : {}), hechas };
}

/** A caption for the post: the flyer's facts only, the house voice, a way to book. The person edits it before posting. */
export async function borradorTexto(env, id, fetcher = fetch) {
  const { f, error } = await flyerDe(env.DB, id); if (error) return { error };
  let dir = {}, maq = {}; try { dir = JSON.parse(f.direccion || '{}') || {}; } catch { /* none */ } try { maq = JSON.parse(f.maqueta || '{}') || {}; } catch { /* none */ }
  const textos = (maq.elementos || []).filter((e) => e.texto).map((e) => `${e.nombre || e.id}: ${String(e.texto).replace(/\*/g, '')}`).join('\n');
  let prog = null;
  const m = /^p:(\d+)$/.exec(f.llave || '');
  if (m) prog = await env.DB.prepare('SELECT titulo, gancho, idea, desde, hasta, cuando, hora_desde, hora_hasta, precio, fechas FROM programas WHERE id=?').bind(Number(m[1])).first().catch(() => null);
  const datos = [`Flyer: ${f.titulo}`, dir.titular ? `Titular del flyer: ${dir.titular}` : '', dir.idea || dir.notas ? `La idea: ${dir.idea || dir.notas}` : '', textos ? `Textos del flyer:\n${textos}` : '',
    prog ? `Programa: ${JSON.stringify(prog)}` : ''].filter(Boolean).join('\n');
  const prompt = `Escribe el texto para publicar este flyer en Facebook e Instagram de Bodega Dos Búhos, viñedo orgánico en San Miguel de Allende.
Reglas: en español; de 2 a 5 renglones cortos; la voz de la casa (cálida, sencilla, sin exagerar, sin signos de exclamación seguidos); usa solo los datos de abajo (fecha, hora, precio, qué incluye) y no inventes ninguno; si falta un dato, no lo pongas; termina con cómo reservar: "Reserva en dosbuhos.com"; al final, de 3 a 5 hashtags en un renglón (#DosBuhos #SanMigueldeAllende y los que vengan al caso). Sin comillas, sin títulos, sin emojis de más (uno o dos a lo sumo).
Datos:
${datos}
Contesta solo con el texto.`;
  const r = await claude(env, prompt, { max: 600, fetcher });
  if (!r.texto) return { error: r.error || 'Claude no contestó. Escribe el texto o intenta otra vez.' };
  return { ok: true, texto: r.texto.trim().slice(0, MAX_TEXTO) };
}

/** Posts the flyer where asked. Each network on its own: one failing doesn't stop the other, and each says why. */
export async function publicar(env, b, yo, ahora, fetcher = fetch) {
  if (!yo.gerencia) return { error: 'Solo gerencia publica en Facebook e Instagram.', status: 403 };
  const redes = [...new Set((Array.isArray(b.redes) ? b.redes : []).filter((r) => REDES.includes(r)))];
  const texto = String(b.texto || '').trim();
  if (!redes.length) return { error: 'Elige Facebook, Instagram o los dos.' };
  if (!texto) return { error: 'Escribe el texto de la publicación.' };
  if (texto.length > MAX_TEXTO) return { error: `El texto pasa de ${MAX_TEXTO} caracteres (el límite de Instagram).` };
  const { f, error } = await flyerDe(env.DB, b.id); if (error) return { error };
  if (!(await env.DB.prepare('SELECT 1 AS x FROM flyer_finales WHERE flyer_id=? LIMIT 1').bind(f.id).first())) return { error: 'Este flyer no tiene su imagen final. Apruébalo otra vez para guardarla.' };
  const k = await llaves(env, fetcher); if (k.error) return { error: k.error };
  if (redes.includes('instagram') && !k.ig) return { error: 'La página de Facebook no tiene una cuenta de Instagram de empresa ligada.' };
  const llave = llaveNueva(), quien = yo.nombre || yo.email || '';
  const ins = await env.DB.prepare('INSERT INTO flyer_publicaciones (flyer_id, llave, texto, redes, por, creado, vence) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(f.id, llave, texto, redes.join(','), quien, ahora, ahora + VIDA_MS).run();
  const pubId = ins.meta.last_row_id, url = `${env.PULSO_ORIGEN || 'https://reservaciones.dos-buhos.workers.dev'}/pub/${llave}.jpg`;
  const post = (ruta, campos) => fetcher(`${GRAPH}/${ruta}`, { method: 'POST', headers: { authorization: `Bearer ${k.pagina}`, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(campos) })
    .then((r) => r.json()).catch((e) => ({ error: { message: String(e) } }));
  const get = (ruta) => fetcher(`${GRAPH}/${ruta}`, { headers: { authorization: `Bearer ${k.pagina}` } }).then((r) => r.json()).catch(() => ({}));
  const res = { facebook: null, instagram: null }, errores = [];
  if (redes.includes('facebook')) {
    const j = await post(`${PAGE_ID}/photos`, { url, caption: texto, published: 'true' });
    if (j.post_id || j.id) { const pid = j.post_id || `${PAGE_ID}_${j.id}`; res.facebook = { id: pid, enlace: `https://www.facebook.com/${pid}` }; } else errores.push(errorMeta(j, 'Facebook'));
  }
  if (redes.includes('instagram')) {
    const c = await post(`${k.ig}/media`, { image_url: url, caption: texto });
    if (!c.id) errores.push(errorMeta(c, 'Instagram'));
    else {
      // Instagram fetches the picture before it can be published: wait for it (a few seconds), then publish
      let st = '';
      for (let i = 0; i < 10 && st !== 'FINISHED' && st !== 'ERROR'; i++) { await new Promise((r) => setTimeout(r, i ? 2000 : 1000)); st = (await get(`${c.id}?fields=status_code`)).status_code || ''; }
      if (st === 'ERROR') errores.push('Instagram no pudo procesar la imagen.');
      else {
        const p = await post(`${k.ig}/media_publish`, { creation_id: c.id });
        if (p.id) { const pl = (await get(`${p.id}?fields=permalink`)).permalink || ''; res.instagram = { id: p.id, enlace: pl }; } else errores.push(errorMeta(p, 'Instagram'));
      }
    }
  }
  await env.DB.prepare('UPDATE flyer_publicaciones SET facebook=?, instagram=?, enlace_fb=?, enlace_ig=?, error=? WHERE id=?')
    .bind(res.facebook?.id || '', res.instagram?.id || '', res.facebook?.enlace || '', res.instagram?.enlace || '', errores.join(' '), pubId).run();
  return { ok: !!(res.facebook || res.instagram), ...res, errores };
}

/** The public copy Meta fetches: only while the post is fresh, and only by its unguessable name. */
export async function imagenPublica(env, llave, ahora) {
  if (!/^[0-9a-f]{36}$/.test(llave)) return new Response('No', { status: 404 });
  const r = await env.DB.prepare('SELECT flyer_id, vence FROM flyer_publicaciones WHERE llave=?').bind(llave).first();
  if (!r || r.vence < ahora) return new Response('No', { status: 404 });
  const b64 = await final64(env.DB, r.flyer_id);
  if (!b64) return new Response('No', { status: 404 });
  return new Response(deBase64(b64), { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=3600', 'x-robots-tag': 'noindex' } });
}

/** Every /flyer/publicar route; null when the path is not one of these. */
export async function api(request, env, { ruta, url, yo, ahora, fetcher = fetch }) {
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  if (request.method === 'GET' && ruta === '/flyer/publicar') return json(await estado(env, url.searchParams.get('id'), yo, fetcher));
  if (request.method !== 'POST' || !ruta.startsWith('/flyer/publicar')) return null;
  if (!yo.gerencia) return json({ error: 'Solo gerencia publica en Facebook e Instagram.' }, 403);
  const b = await request.json().catch(() => ({}));
  if (ruta === '/flyer/publicar/texto') { const r = await borradorTexto(env, b.id, fetcher); return json(r, r.error ? 400 : 200); }
  if (ruta === '/flyer/publicar') { const r = await publicar(env, b, yo, ahora, fetcher); return json(r, r.status || (r.error ? 400 : 200)); }
  return null;
}
