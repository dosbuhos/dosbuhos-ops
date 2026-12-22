// Gmail for dosbuhos.com mailboxes, through the same service account as Sheets (secret GOOGLE_SA_JSON).
// Needs domain-wide delegation in the Workspace Admin console for the account's client ID with the scopes
// https://www.googleapis.com/auth/gmail.readonly and https://www.googleapis.com/auth/gmail.send, and the Gmail API enabled
// in Google Cloud project dos-buhos. Reading goes through the GmailRead entrypoint; sending through GmailSend, which only
// sends from SEND_FROM to dosbuhos.com addresses, and FacturasPide, which writes to vendors only from the facturación mailbox. Nothing here is exposed on the internet.

const toks = new Map(); // mailbox|scope -> { access, exp }
const READ = 'https://www.googleapis.com/auth/gmail.readonly', SEND = 'https://www.googleapis.com/auth/gmail.send';
// The one mailbox reports are sent from (it sends to itself and to other dosbuhos.com addresses only).
export const SEND_FROM = 'cabosari@dosbuhos.com';
const b64u = (s) => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64uBuf = (buf) => b64u(String.fromCharCode(...new Uint8Array(buf)));
const API = 'https://gmail.googleapis.com/gmail/v1/users/';
const okBox = (m) => /^[a-z0-9._-]+@dosbuhos\.com$/.test(m);

async function token(env, mailbox, scope = READ) {
  const t = toks.get(mailbox + '|' + scope);
  if (t && t.exp > Date.now() + 60000) return t.access;
  const sa = JSON.parse(env.GOOGLE_SA_JSON);
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  // `sub` is the mailbox the service account acts for.
  const claim = b64u(JSON.stringify({ iss: sa.client_email, sub: mailbox, scope, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(head + '.' + claim));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: head + '.' + claim + '.' + b64uBuf(sig) }) });
  const j = await r.json();
  if (!r.ok) throw new Error('Gmail sign-in failed: ' + (j.error_description || j.error || r.status));
  toks.set(mailbox + '|' + scope, { access: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 });
  return j.access_token;
}

async function get(env, mailbox, path) {
  const r = await fetch(API + encodeURIComponent(mailbox) + path, { headers: { authorization: 'Bearer ' + await token(env, mailbox) } });
  const j = await r.json();
  if (!r.ok) throw new Error('Gmail: ' + (j.error && j.error.message || r.status));
  return j;
}

const hdr = (m, n) => ((m.payload && m.payload.headers || []).find((h) => h.name.toLowerCase() === n) || {}).value || '';

// One page of messages (headers and snippet only). max is capped so one call stays under the subrequest limit.
export async function gmailList(env, mailbox, q, pageToken, max) {
  mailbox = String(mailbox || '').toLowerCase();
  if (!okBox(mailbox)) throw new Error('Only dosbuhos.com mailboxes');
  const n = Math.min(Math.max(Number(max) || 40, 1), 40);
  const qs = new URLSearchParams({ maxResults: String(n) });
  if (q) qs.set('q', q);
  if (pageToken) qs.set('pageToken', pageToken);
  const l = await get(env, mailbox, '/messages?' + qs);
  const rows = await Promise.all((l.messages || []).map(async (x) => {
    const m = await get(env, mailbox, '/messages/' + x.id + '?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Cc&metadataHeaders=Subject');
    return { id: m.id, hilo: m.threadId, ms: Number(m.internalDate), de: hdr(m, 'from'), para: hdr(m, 'to'), cc: hdr(m, 'cc'), asunto: hdr(m, 'subject'), etiquetas: m.labelIds || [], extracto: m.snippet || '' };
  }));
  return { mensajes: rows, siguiente: l.nextPageToken || null, estimado: l.resultSizeEstimate || 0 };
}

const decode = (d) => { try { return new TextDecoder().decode(Uint8Array.from(atob(d.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))); } catch { return ''; } };
function plain(p) {
  if (!p) return '';
  if (p.mimeType === 'text/plain' && p.body && p.body.data) return decode(p.body.data);
  return (p.parts || []).map(plain).filter(Boolean).join('\n');
}

// A whole thread as plain text, each message trimmed.
export async function gmailThread(env, mailbox, id) {
  mailbox = String(mailbox || '').toLowerCase();
  if (!okBox(mailbox) || !/^[0-9a-f]+$/.test(String(id))) throw new Error('Bad request');
  const t = await get(env, mailbox, '/threads/' + id + '?format=full');
  return (t.messages || []).map((m) => ({ ms: Number(m.internalDate), de: hdr(m, 'from'), para: hdr(m, 'to'), asunto: hdr(m, 'subject'),
    adjuntos: JSON.stringify(m.payload || {}).match(/"filename":"[^"]+"/g)?.map((s) => s.slice(12, -1)) || [], texto: plain(m.payload).slice(0, 4000) }));
}

// The XML, PDF and zip files of one message: [{ nombre, bytes }]. Up to 10 files of 6 MB.
export async function gmailAdjuntos(env, mailbox, id) {
  if (!okBox(mailbox) || !/^[0-9a-f]+$/.test(String(id))) throw new Error('Bad request');
  const m = await get(env, mailbox, '/messages/' + id + '?format=full'), partes = [];
  const anda = (p) => { if (p.filename && /\.(xml|pdf|zip)$/i.test(p.filename) && p.body && (p.body.size || 0) < 6e6) partes.push(p); (p.parts || []).forEach(anda); };
  anda(m.payload || {});
  return Promise.all(partes.slice(0, 10).map(async (p) => {
    const d = p.body.data || (await get(env, mailbox, '/messages/' + id + '/attachments/' + p.body.attachmentId)).data || '';
    return { nombre: p.filename, bytes: Uint8Array.from(atob(d.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)) };
  }));
}

// UTF-8 text to base64, in chunks so a long email does not overflow the argument list.
const b64Text = (s) => { const u = new TextEncoder().encode(s); let b = ''; for (let i = 0; i < u.length; i += 8192) b += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(b); };
// One plain email to a vendor from the mailbox where facturas arrive, with the ticket and the constancia attached, so the answer
// lands in that same inbox. `adjuntos`: [{ nombre, tipo, bytes }]. Returns { id, hilo }.
export async function gmailPide(env, mailbox, to, subject, texto, adjuntos = []) {
  const para = String(to || '').trim().toLowerCase(); if (!okBox(mailbox)) throw new Error('Only dosbuhos.com mailboxes');
  if (!/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(para)) throw new Error('Ese correo no está bien escrito.');
  const as = adjuntos.slice(0, 9), pesa = as.reduce((n, a) => n + a.bytes.byteLength, 0); if (pesa > 18e6) throw new Error('Los archivos pesan demasiado.');
  const b64 = (u) => { let b = ''; for (let i = 0; i < u.length; i += 8190) b += btoa(String.fromCharCode(...u.subarray(i, i + 8190))); return b.replace(/.{76}/g, '$&\r\n'); };
  const asunto = `=?UTF-8?B?${b64Text(String(subject).replace(/[\r\n]+/g, ' ').slice(0, 150))}?=`, linde = 'db' + crypto.randomUUID().replace(/-/g, '');
  const raw = [`From: =?UTF-8?B?${b64Text('Facturación Dos Búhos')}?= <${mailbox}>`, `To: ${para}`, `Subject: ${asunto}`, 'MIME-Version: 1.0', `Content-Type: multipart/mixed; boundary="${linde}"`, '',
    `--${linde}`, 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', b64Text(texto).replace(/.{76}/g, '$&\r\n'),
    ...as.flatMap((a) => { const n = String(a.nombre).replace(/[^\w .-]/g, '').slice(0, 80) || 'archivo', tipo = /^[\w.+-]+\/[\w.+-]+$/.test(a.tipo) ? a.tipo : 'application/octet-stream'; return [`--${linde}`, `Content-Type: ${tipo}; name="${n}"`, 'Content-Transfer-Encoding: base64', `Content-Disposition: attachment; filename="${n}"`, '', b64(new Uint8Array(a.bytes))]; }), `--${linde}--`, ''].join('\r\n');
  const r = await fetch(`https://gmail.googleapis.com/upload/gmail/v1/users/${encodeURIComponent(mailbox)}/messages/send?uploadType=media`, { method: 'POST', headers: { authorization: 'Bearer ' + await token(env, mailbox, SEND), 'content-type': 'message/rfc822' }, body: raw });
  const j = await r.json(); if (!r.ok) throw new Error('Gmail: ' + (j.error && j.error.message || r.status));
  return { id: j.id, hilo: j.threadId };
}
// Sends one HTML email from SEND_FROM. Recipients must be dosbuhos.com addresses.
export async function gmailSend(env, to, subject, html, nombre = 'Spark') {
  const de = String(nombre).replace(/[^\w .-]/g, '').slice(0, 40) || 'Spark';   // the sender name shown: which app wrote it
  const list = (Array.isArray(to) ? to : String(to).split(',')).map((x) => x.trim().toLowerCase()).filter(Boolean);
  if (!list.length || !list.every(okBox)) throw new Error('Solo se envía a correos @dosbuhos.com');
  const raw = [`From: ${de} <${SEND_FROM}>`, `To: ${list.join(', ')}`, `Subject: =?UTF-8?B?${b64Text(subject)}?=`,
    'MIME-Version: 1.0', 'Content-Type: text/html; charset=UTF-8', 'Content-Transfer-Encoding: base64', '',
    b64Text(html).replace(/.{76}/g, '$&\r\n')].join('\r\n');
  const r = await fetch(API + encodeURIComponent(SEND_FROM) + '/messages/send', { method: 'POST',
    headers: { authorization: 'Bearer ' + await token(env, SEND_FROM, SEND), 'content-type': 'application/json' }, body: JSON.stringify({ raw: b64Text(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }) });
  const j = await r.json();
  if (!r.ok) throw new Error('Gmail: ' + (j.error && j.error.message || r.status));
  return { id: j.id };
}
