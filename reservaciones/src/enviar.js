// Sending a reply by email from Pulso (Eric, 16 Dec 2026: an omni inbox, starting with email). It goes out from
// bodega@ (the inbox the team already answers from), inside the guest's own Gmail thread when the conversation came by
// email, and the conversation moves to Contactado with who sent it.
//   enviarCorreo(env, id, texto, quien, ahora)   -> { ok, para } | { error }
import { tokenDe, BUZON_BODEGA, PUEDE_ENVIAR } from './bodega.js';
import { marcarEstado } from './conversaciones.js';
import { htmlConLigas } from './ligas.js';

const GMAIL = 'https://gmail.googleapis.com/gmail/v1/users/me';
const enc = new TextEncoder();
const b64 = (bytes) => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s); };
const b64u = (bytes) => b64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
/** A header value outside ASCII, as RFC 2047 asks. */
const palabra = (t) => (/^[\x20-\x7e]*$/.test(t) ? t : `=?UTF-8?B?${b64(enc.encode(t))}?=`);
const lineas = (s) => s.replace(/(.{76})/g, '$1\r\n');

/** The message, ready for Gmail's raw field. */
// Text and HTML (Eric, 20 Dec 2026): the guest's mail shows the HTML, where an OpenTable address reads "Book here"
// and keeps every parameter; a mail app without HTML shows the text with the whole address.
export function mensaje({ de, nombreDe, para, asunto, texto, enRespuestaA = '', referencias = '' }) {
  const limite = `pulso-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  const parte = (tipo, cuerpo) => [`--${limite}`, `Content-Type: ${tipo}; charset=UTF-8`, 'Content-Transfer-Encoding: base64', '', lineas(b64(enc.encode(cuerpo.replace(/\r?\n/g, '\r\n'))))].join('\r\n');
  const hs = [`From: ${palabra(nombreDe)} <${de}>`, `To: ${para}`, `Subject: ${palabra(asunto)}`, 'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${limite}"`,
    ...(enRespuestaA ? [`In-Reply-To: ${enRespuestaA}`, `References: ${referencias || enRespuestaA}`] : [])];
  return b64u(enc.encode(`${hs.join('\r\n')}\r\n\r\n${parte('text/plain', texto)}\r\n${parte('text/html', htmlConLigas(texto))}\r\n--${limite}--\r\n`));
}

export async function enviarCorreo(env, id, texto, quien, ahora, fetcher = fetch) {
  const db = env.DB, c = await db.prepare('SELECT id, canal, contacto, nombre, estado FROM conversaciones WHERE id=?').bind(id).first();
  if (!c) return { error: 'No existe esa conversación.' };
  const para = String(c.contacto || '').trim().toLowerCase();
  if (!/^[^\s@<>,]+@[^\s@<>,]+\.[^\s@<>,]+$/.test(para)) return { error: 'Esta conversación no tiene correo para contestar.' };
  const t = String(texto || '').trim(); if (t.length < 5) return { error: 'Escribe la respuesta antes de mandarla.' };
  const cuenta = await db.prepare('SELECT * FROM cuentas_correo WHERE buzon=?').bind(BUZON_BODEGA).first();
  if (!cuenta?.token || !PUEDE_ENVIAR(cuenta)) return { error: 'Falta dar permiso de enviar desde bodega@: un administrador lo conecta otra vez.' };
  const h = { authorization: `Bearer ${await tokenDe(env, cuenta, fetcher)}` };
  // in its own thread: the same subject, answering its last message
  let asunto = 'Tu mensaje a Bodega Dos Búhos', enRespuestaA = '', referencias = '', threadId = '';
  if (c.canal === 'correo' && /^gm:/.test(c.id)) {
    threadId = c.id.slice(3);
    const r = await fetcher(`${GMAIL}/threads/${threadId}?format=metadata&metadataHeaders=Subject&metadataHeaders=Message-ID`, { headers: h });
    const j = await r.json().catch(() => ({})), ms = j.messages || [];
    if (!r.ok || !ms.length) return { error: 'No se encontró el hilo en Gmail.' };
    const hd = (m, n) => ((m.payload?.headers || []).find((x) => x.name.toLowerCase() === n) || {}).value || '';
    const s0 = hd(ms[0], 'subject').trim(); asunto = s0 ? (/^re:/i.test(s0) ? s0 : `Re: ${s0}`) : asunto;
    const ids = ms.map((m) => hd(m, 'message-id')).filter(Boolean); enRespuestaA = ids[ids.length - 1] || ''; referencias = ids.slice(-10).join(' ');
  }
  const raw = mensaje({ de: BUZON_BODEGA, nombreDe: 'Bodega Dos Búhos', para, asunto, texto: t, enRespuestaA, referencias });
  const r = await fetcher(`${GMAIL}/messages/send`, { method: 'POST', headers: { ...h, 'content-type': 'application/json' }, body: JSON.stringify({ raw, ...(threadId ? { threadId } : {}) }) });
  if (!r.ok) { const j = await r.json().catch(() => ({})); return { error: r.status === 403 ? 'Google no dio permiso de enviar: conecta otra vez bodega@ y marca enviar.' : `Gmail ${r.status}: ${(j.error?.message || '').slice(0, 100)}` }; }
  await anotarEnvio(env, id, t, quien, 'Le contestamos por correo desde Pulso.', ahora);
  return { ok: true, para };
}

/** What Pulso sent, on the card right away (Eric, 17 Dec 2026: not after the next read): the reply joins the thread,
 *  a first reply moves it to Contactado, a later one keeps its stage, and either way the touch is now, so the card
 *  stops saying the guest wrote again. The history keeps who sent it. */
export async function anotarEnvio(env, id, texto, quien, nota, ahora) {
  const db = env.DB, c = await db.prepare('SELECT estado, transcripcion FROM conversaciones WHERE id=?').bind(id).first();
  if (!c) return;
  let msgs = []; try { msgs = JSON.parse(c.transcripcion || '[]'); } catch { msgs = []; }
  msgs.push({ r: 'b', t: String(texto).slice(0, 2000) });
  const nuevo = ['', 'pendiente'].includes(c.estado || '');
  if (nuevo) await marcarEstado(env, id, { estado: 'contactado', nota, quien }, ahora);
  else await db.prepare('INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES (?, ?, ?, ?, ?)').bind(id, c.estado, nota, String(quien).slice(0, 80), ahora).run().catch(() => {});
  await db.prepare("UPDATE conversaciones SET transcripcion=?, actualizada=?, estado_en=?, atiende=?, borrador='', borrador_en=? WHERE id=?")
    .bind(JSON.stringify(msgs), ahora, ahora, String(quien).slice(0, 80), ahora, id).run();
}
