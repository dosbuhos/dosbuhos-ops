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

/** The cron's job. Returns { ok, marcadas } or { ok:false, error }. Without the key it quietly does nothing. */
export async function revisarCorreo(env, ahora, { fetcher = fetch } = {}) {
  const raw = await secreto(env.GMAIL_SA_KEY);
  if (!raw) return { ok: true, marcadas: 0, sinClave: true };
  let sa; try { sa = JSON.parse(raw); } catch { return { ok: false, error: 'GMAIL_SA_KEY no es el JSON de la cuenta de servicio.' }; }
  const db = env.DB, est = await db.prepare("SELECT last_ok_at FROM conv_sync WHERE canal='correo'").first();
  const desde = est?.last_ok_at ? est.last_ok_at - 60 * 60_000 : ahora - PRIMERA_VEZ_DIAS * DIA;   // an hour of overlap, in case mail arrives late
  // Open conversations whose contact is an email.
  const abiertas = (await db.prepare(`SELECT id, contacto, creada FROM conversaciones WHERE contacto LIKE '%@%' AND estado IN ('', 'pendiente')
    AND (seguimiento = 1 OR estado = 'pendiente')`).all()).results;                // however old: a late reply still counts
  const porCorreo = new Map(abiertas.map((x) => [x.contacto.trim().toLowerCase(), x]));
  let marcadas = 0, error = '';
  for (const buzon of buzones(env)) {
    try {
      const token = await tokenPara(sa, buzon, ahora, fetcher);
      for (const m of await enviados(token, desde, fetcher)) for (const a of m.para) {
        const c = porCorreo.get(a);
        if (!c || m.fecha < c.creada) continue;                                 // a reply sent before the chat does not count
        const r = await db.prepare(`UPDATE conversaciones SET estado='contactado', atiende=?, estado_en=? WHERE id=? AND estado IN ('', 'pendiente')`)
          .bind(`Correo de ${buzon.split('@')[0]}@`, m.fecha, c.id).run();
        if (r.meta.changes) { marcadas++; porCorreo.delete(a); }
      }
    } catch (e) { error = String(e.message || e).slice(0, 200); }
  }
  await db.prepare(`INSERT INTO conv_sync (canal, historia, last_run_at, last_ok_at, last_error, leidas, calificadas) VALUES ('correo', 1, ?, ?, ?, 0, ?)
    ON CONFLICT(canal) DO UPDATE SET last_run_at=excluded.last_run_at, last_ok_at=CASE WHEN ? = '' THEN excluded.last_run_at ELSE conv_sync.last_ok_at END, last_error=excluded.last_error, calificadas=conv_sync.calificadas + ?`)
    .bind(ahora, error ? null : ahora, error, marcadas, error, marcadas).run();
  return error ? { ok: false, marcadas, error } : { ok: true, marcadas };
}
