// Replies by email: reads the SENT folder of the team inboxes (reservaciones@, eventos@ ...) and, when someone wrote to
// the email address a guest left in the chat, marks that open conversation "En contacto" on its own.
// Access is a Google service account with domain-wide delegation and only the gmail.metadata scope: it sees who an
// email went to and when, never the text. The key is the Secrets Store secret GMAIL_SA_KEY (the service account's JSON).
//   revisarCorreo(env, ahora)   cron: check new sent mail since the last run and mark matches
import { secreto } from './chatbase.js';

const SCOPE = 'https://www.googleapis.com/auth/gmail.metadata';
const GMAIL = 'https://gmail.googleapis.com/gmail/v1/users/me';
const DIA = 86_400_000, PRIMERA_VEZ_DIAS = 30, MAX_MENSAJES = 150;
const enc = new TextEncoder();
const b64u = (x) => btoa(typeof x === 'string' ? x : String.fromCharCode(...new Uint8Array(x))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** The inboxes to check: CORREO_BUZONES (comma-separated) or the two team inboxes. */
export const buzones = (env) => (env.CORREO_BUZONES || 'reservaciones@dosbuhos.com,eventos@dosbuhos.com').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);

/** An access token that acts as `buzon`, from the service account key. */
export async function tokenPara(sa, buzon, ahora, fetcher = fetch) {
  const pem = String(sa.private_key || '').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const iat = Math.floor(ahora / 1000);
  const cuerpo = `${b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64u(JSON.stringify({ iss: sa.client_email, sub: buzon, scope: SCOPE, aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 3600 }))}`;
  const jwt = `${cuerpo}.${b64u(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(cuerpo)))}`;
  const r = await fetcher('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${jwt}` });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error(`Google no dio acceso a ${buzon}: ${j.error_description || j.error || r.status}`);
  return j.access_token;
}

/** Addresses in a To/Cc header, lowercased. */
export const direcciones = (h) => [...String(h || '').matchAll(/[\w.+-]+@[\w-]+\.[\w.-]+/g)].map((m) => m[0].toLowerCase());

/** Sent mail of one inbox newer than `desde`: [{ fecha, para: [emails] }], newest first. The metadata scope cannot search, so it pages the SENT label. */
export async function enviados(token, desde, fetcher = fetch) {
  const out = [], h = { authorization: `Bearer ${token}` };
  let page = '', vistos = 0;
  while (vistos < MAX_MENSAJES) {
    const r = await fetcher(`${GMAIL}/messages?labelIds=SENT&maxResults=50${page ? `&pageToken=${page}` : ''}`, { headers: h });
    if (!r.ok) throw new Error(`Gmail ${r.status}`);
    const j = await r.json();
    let viejo = false;
    for (const m of j.messages || []) {
      vistos++;
      const d = await (await fetcher(`${GMAIL}/messages/${m.id}?format=metadata&metadataHeaders=To&metadataHeaders=Cc`, { headers: h })).json();
      const fecha = Number(d.internalDate || 0);
      if (fecha < desde) { viejo = true; break; }
      const hs = d.payload?.headers || [];
      out.push({ fecha, para: direcciones(hs.filter((x) => /^(to|cc)$/i.test(x.name)).map((x) => x.value).join(',')) });
    }
    if (viejo || !j.nextPageToken) break;
    page = j.nextPageToken;
  }
  return out;
}

/** The cron's job. Returns { ok, marcadas, buzones: {buzon: 'ok' | error} } or { ok:false, error }. Without the key it quietly does nothing.
 *  Each inbox keeps its own place (conv_sync 'correo:<buzon>'), so one inbox that fails never holds the others back. */
export async function revisarCorreo(env, ahora, { fetcher = fetch } = {}) {
  const raw = await secreto(env.GMAIL_SA_KEY);
  if (!raw) return { ok: true, marcadas: 0, sinClave: true };
  let sa; try { sa = JSON.parse(raw); } catch { return { ok: false, error: 'GMAIL_SA_KEY no es el JSON de la cuenta de servicio.' }; }
  const db = env.DB, general = await db.prepare("SELECT last_ok_at FROM conv_sync WHERE canal='correo'").first();
  // Open conversations whose contact is an email.
  const abiertas = (await db.prepare(`SELECT id, contacto, creada, estado, estado_en FROM conversaciones WHERE contacto LIKE '%@%'
    AND ((estado IN ('', 'pendiente') AND (seguimiento = 1 OR estado = 'pendiente')) OR estado IN ('contactado', 'propuesta'))`).all()).results;                // however old: a late reply still counts
  // a contact can hold more than one address ("ana@x.com, eventos@x.com")
  const porCorreo = new Map(); for (const x of abiertas) for (const a of direcciones(x.contacto)) porCorreo.set(a, x);
  let marcadas = 0; const estado = {}, errores = [];
  for (const buzon of buzones(env)) {
    const canal = `correo:${buzon}`, est = await db.prepare('SELECT last_ok_at FROM conv_sync WHERE canal=?').bind(canal).first();
    const base = est?.last_ok_at || general?.last_ok_at;
    const desde = base ? base - 60 * 60_000 : ahora - PRIMERA_VEZ_DIAS * DIA;   // an hour of overlap, in case mail arrives late
    let error = '';
    try {
      const token = await tokenPara(sa, buzon, ahora, fetcher);
      for (const m of await enviados(token, desde, fetcher)) for (const a of m.para) {
        const c = porCorreo.get(a);
        if (!c || m.fecha < c.creada) continue;                                 // a reply sent before the chat does not count
        const quien = `Correo de ${buzon.split('@')[0]}@`;
        // Already in conversation (Contactado, Propuesta): a new email is movement. It keeps the stage and resets
        // "sin movimiento" (Eric, 17 Dec 2026: Melanie wrote three times and the lead still read 9 days without movement).
        if (c.estado === 'contactado' || c.estado === 'propuesta') {
          if (m.fecha <= (c.estado_en || 0)) continue;
          const u = await db.prepare('UPDATE conversaciones SET estado_en=? WHERE id=? AND (estado_en IS NULL OR estado_en < ?)').bind(m.fecha, c.id, m.fecha).run();
          if (u.meta.changes) { c.estado_en = m.fecha;
            await db.prepare('INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES (?, ?, ?, ?, ?)').bind(c.id, '', `Le volvieron a escribir por correo desde ${buzon}.`, quien, m.fecha).run().catch(() => {}); }
          continue;
        }
        const r = await db.prepare(`UPDATE conversaciones SET estado='contactado', atiende=?, estado_en=? WHERE id=? AND estado IN ('', 'pendiente')`)
          .bind(quien, m.fecha, c.id).run();
        if (r.meta.changes) {
          marcadas++; for (const [k, v] of porCorreo) if (v === c) porCorreo.delete(k);
          await db.prepare('INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES (?, ?, ?, ?, ?)').bind(c.id, 'contactado', `Le escribieron por correo desde ${buzon}.`, quien, m.fecha).run().catch(() => {});
        }
      }
      estado[buzon] = 'ok';
    } catch (e) { error = String(e.message || e).slice(0, 200); estado[buzon] = error; errores.push(`${buzon}: ${error}`); }
    await db.prepare(`INSERT INTO conv_sync (canal, historia, last_run_at, last_ok_at, last_error) VALUES (?, 1, ?, ?, ?)
      ON CONFLICT(canal) DO UPDATE SET last_run_at=excluded.last_run_at, last_ok_at=COALESCE(excluded.last_ok_at, conv_sync.last_ok_at), last_error=excluded.last_error`)
      .bind(canal, ahora, error ? null : ahora, error).run();
  }
  const error = errores.join(' · ').slice(0, 400);
  await db.prepare(`INSERT INTO conv_sync (canal, historia, last_run_at, last_ok_at, last_error, leidas, calificadas) VALUES ('correo', 1, ?, ?, ?, 0, ?)
    ON CONFLICT(canal) DO UPDATE SET last_run_at=excluded.last_run_at, last_ok_at=CASE WHEN ? = '' THEN excluded.last_run_at ELSE conv_sync.last_ok_at END, last_error=excluded.last_error, calificadas=conv_sync.calificadas + ?`)
    .bind(ahora, error ? null : ahora, error, marcadas, error, marcadas).run();
  return error ? { ok: false, marcadas, error, buzones: estado } : { ok: true, marcadas, buzones: estado };
}
