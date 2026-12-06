// The no-login follow-up list: one link per tag (eventos, enoturismo, ...) that the person who handles it opens from
// WhatsApp, like the client surveys. It shows that tag's open conversations with everything needed to answer
// (who, what they wanted, what to do, contact, the chat itself) and lets them mark each one with a note and their name.
// The link is the key: it carries the tag and an expiry, signed with the Hub's secret, so nothing else can be read with it.
import { AREAS } from './calificar.js';
import { marcarEstado } from './conversaciones.js';
import { fechaLocal } from './fechas.js';

const DIA = 86_400_000, VIGENCIA_DIAS = 60;
const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const AREA_TXT = { enoturismo: 'Enoturismo', restaurante: 'Restaurante', eventos: 'Eventos', vino: 'Venta de vino', club: 'Club', operador: 'Operadores', proveedor: 'Proveedores', prensa: 'Prensa', otro: 'Otro', todo: 'Todo lo abierto' };
const FUENTE_TXT = { 'Widget or Iframe': 'Sitio web', Instagram: 'Instagram', Messenger: 'Messenger', WhatsApp: 'WhatsApp' };
const INBOX = { Instagram: 'https://business.facebook.com/latest/inbox/instagram_direct', Messenger: 'https://business.facebook.com/latest/inbox/messenger' };
const ESTADO_TXT = { pendiente: 'Por atender', '': 'Por atender', contactado: 'En contacto', resuelto: 'Resuelto', descartado: 'No aplica' };

function clave(env) {
  const s = env.HUB_SECRET || (env.ENVIRONMENT === 'dev' ? 'dev-local' : '');
  return s ? crypto.subtle.importKey('raw', enc.encode(`lista:${s}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']) : null;
}
/** A link token for one tag ('todo' = every tag), good for 60 days. */
export async function firmarLista(env, area, ahora) {
  const k = await clave(env); if (!k) return '';
  const cuerpo = `${area}.${Math.floor((ahora + VIGENCIA_DIAS * DIA) / 1000).toString(36)}`;
  return `${cuerpo}.${b64u(await crypto.subtle.sign('HMAC', k, enc.encode(cuerpo))).slice(0, 22)}`;
}
/** The tag a token opens, or null when it is forged, malformed or expired. */
export async function leerLista(env, token, ahora) {
  const [area, exp, firma] = String(token || '').split('.');
  if (!firma || !(area === 'todo' || AREAS.includes(area))) return null;
  if (parseInt(exp, 36) * 1000 < ahora) return null;
  const k = await clave(env); if (!k) return null;
  const bien = b64u(await crypto.subtle.sign('HMAC', k, enc.encode(`${area}.${exp}`))).slice(0, 22);
  return bien === firma ? area : null;
}
/** Every tag's link, for the staff screen to copy or send. */
export async function ligasListas(env, origen, ahora) {
  const out = {};
  for (const a of ['todo', ...AREAS]) { const t = await firmarLista(env, a, ahora); if (t) out[a] = `${origen}/s/${t}`; }
  return out;
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cuando = (ms) => { const f = fechaLocal(ms), [y, m, d] = f.split('-'); return `${Number(d)} ${['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][Number(m) - 1]}`; };
const nombreDe = (request) => decodeURIComponent((/(?:^|;\s*)quien=([^;]+)/.exec(request.headers.get('cookie') || '') || [])[1] || '');

function contactos(x) {
  const c = String(x.contacto || ''), b = [], correo = /@/.test(c) ? c : '', dig = c.replace(/\D/g, '');
  if (!correo && dig.length >= 10) {
    const hola = `Hola${x.nombre ? ` ${x.nombre.split(' ')[0]}` : ''}, te escribimos de Dos Búhos por tu mensaje${x.pregunta ? ` sobre ${x.pregunta.charAt(0).toLowerCase()}${x.pregunta.slice(1)}` : ''}. ¿Te ayudamos?`;
    b.push(`<a class="b wa" href="https://wa.me/${dig.length === 10 ? `52${dig}` : dig}?text=${encodeURIComponent(hola)}" target="_blank" rel="noopener">WhatsApp</a>`);
  }
  if (correo) b.push(`<a class="b" href="mailto:${esc(correo)}?subject=${encodeURIComponent('Dos Búhos')}">Correo</a>`);
  if (INBOX[x.fuente]) b.push(`<a class="b" href="${INBOX[x.fuente]}" target="_blank" rel="noopener">Responder en ${esc(x.fuente)}</a>`);
  return b.join('');
}

const page = (titulo, body) => new Response(`<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">
<title>${esc(titulo)} · Pulso</title><style>
*{box-sizing:border-box}body{margin:0;background:#f2f4f5;color:#141a1e;font:16px/1.45 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
header.top{background:#07161e;color:#fff;padding:14px 16px}header.top b{font-size:1.05rem}header.top span{display:block;color:#9fb2bb;font-size:.85rem}
main{max-width:860px;margin:0 auto;padding:14px 12px 40px;display:grid;gap:12px}
.intro{background:#fff;border:1px solid #e1e6e9;border-radius:14px;padding:14px}.intro h1{font-size:1.15rem;margin:0 0 4px}.intro p{margin:0;color:#5d6870;font-size:.9rem}
.intro label{display:grid;gap:4px;margin-top:12px;font-size:.8rem;font-weight:700;color:#5d6870}.intro input{min-height:44px;border:1px solid #c9d1d6;border-radius:10px;padding:0 12px;font:inherit}
.card{background:#fff;border:1px solid #e1e6e9;border-left:4px solid #d4901c;border-radius:14px;padding:14px;display:grid;gap:8px}
.card.alta{border-left-color:#b42318}.card.contactado{border-left-color:#0a6f7c}
.cab{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center}.cab b{font-size:1.02rem}.cab small{color:#5d6870;margin-left:auto;font-size:.8rem}
.tag{font-size:.72rem;font-weight:800;padding:2px 8px;border-radius:999px;background:#eef2f3;color:#5d6870}.tag.alta{background:#fbe9e7;color:#b42318}.tag.est{background:#e3f1f3;color:#0a6f7c}
.q{font-weight:750;margin:0}.r{margin:0;color:#3e4a51;font-size:.92rem}.m{margin:0;background:#eaf2f3;border-radius:10px;padding:8px 10px;font-size:.92rem}.m span{display:block;font-size:.72rem;font-weight:800;color:#0a6f7c}
.c{margin:0;font-weight:650}.acc{display:flex;flex-wrap:wrap;gap:6px}
.b{min-height:40px;padding:0 14px;border-radius:10px;border:1px solid #c9d1d6;background:#fff;color:#141a1e;font:inherit;font-size:.9rem;font-weight:650;display:inline-flex;align-items:center;text-decoration:none;cursor:pointer}
.b.wa{background:#1f9d57;border-color:#1f9d57;color:#fff}.b.ok{background:#1d7a46;border-color:#1d7a46;color:#fff}.b.tenue{color:#5d6870}
details{font-size:.9rem}summary{cursor:pointer;color:#0a6f7c;font-weight:700}.chat{display:grid;gap:6px;margin-top:8px}
.chat p{margin:0;padding:8px 10px;border-radius:10px;max-width:90%;white-space:pre-wrap}.chat .u{background:#eef2f3;justify-self:end}.chat .t{background:#fff8ec;border:1px solid #f0e2c4}
textarea{width:100%;min-height:60px;border:1px solid #c9d1d6;border-radius:10px;padding:8px 10px;font:inherit;font-size:.92rem}
.hecho{color:#5d6870;font-size:.85rem;margin:0}.vacio{background:#fff;border:1px solid #e1e6e9;border-radius:14px;padding:24px;text-align:center;color:#1d7a46}
.ok-msg{background:#e7f5ec;color:#1d7a46;border-radius:12px;padding:10px 12px;font-weight:650}
</style></head><body><header class="top"><b>Pulso · Dos Búhos</b><span>Seguimiento de conversaciones del chat</span></header><main>${body}</main></body></html>`,
  { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer' } });

/** GET shows the list; POST records one status change and comes back to the list. */
export async function listaPublica(request, env, token, ahora) {
  const area = await leerLista(env, token, ahora);
  if (!area) return page('Liga vencida', '<div class="vacio" style="color:#141a1e"><b>Esta liga ya no sirve</b><p>Pídele una nueva a quien te la mandó.</p></div>');
  const url = new URL(request.url);
  if (request.method === 'POST') {
    const f = await request.formData().catch(() => null);
    const id = String(f?.get('id') || ''), estado = String(f?.get('estado') || ''), quien = String(f?.get('quien') || '').trim().slice(0, 60), nota = String(f?.get('nota') ?? '');
    // Only a conversation of this link's tag can be changed through it.
    const fila = await env.DB.prepare('SELECT area FROM conversaciones WHERE id=?').bind(id).first();
    const ok = fila && (area === 'todo' || fila.area === area) && ['contactado', 'resuelto', 'descartado', 'pendiente'].includes(estado)
      && await marcarEstado(env, id, { estado, nota, quien: `${quien || 'Sin nombre'} (liga)` }, ahora);
    const h = new Headers({ location: `${url.pathname}?ok=${ok ? 1 : 0}#c-${encodeURIComponent(id)}` });
    if (quien) h.append('set-cookie', `quien=${encodeURIComponent(quien)}; Path=/s/; Max-Age=31536000; Secure; SameSite=Lax`);
    return new Response(null, { status: 303, headers: h });
  }
  const filas = (await env.DB.prepare(`SELECT id, fuente, actualizada, nombre, quien, area, prioridad, pregunta, resumen, motivo, contacto, transcripcion, estado, nota, atiende, estado_en
      FROM conversaciones WHERE creada >= ? AND (seguimiento = 1 OR estado IN ('pendiente','contactado')) AND estado NOT IN ('resuelto','descartado') ${area === 'todo' ? '' : 'AND area = ?'}
      ORDER BY CASE prioridad WHEN 'alta' THEN 0 WHEN 'media' THEN 1 ELSE 2 END, estado = 'contactado', actualizada DESC`)
    .bind(...[ahora - 90 * DIA, ...(area === 'todo' ? [] : [area])]).all()).results;
  const yo = nombreDe(request), t = AREA_TXT[area] || area;
  const tarjeta = (x) => {
    const chat = JSON.parse(x.transcripcion || '[]');
    return `<article class="card ${esc(x.prioridad)} ${esc(x.estado)}" id="c-${esc(x.id)}">
      <div class="cab">${area === 'todo' ? `<span class="tag">${esc(AREA_TXT[x.area] || x.area)}</span>` : ''}${x.prioridad === 'alta' ? '<span class="tag alta">Alta</span>' : ''}${x.estado === 'contactado' ? '<span class="tag est">En contacto</span>' : ''}<b>${esc(x.nombre || 'Sin nombre')}</b><small>${esc(FUENTE_TXT[x.fuente] || x.fuente || '')} · ${cuando(x.actualizada)}</small></div>
      <p class="q">${esc(x.pregunta || 'Conversación')}</p>${x.resumen ? `<p class="r">${esc(x.resumen)}</p>` : ''}
      ${x.motivo ? `<p class="m"><span>Qué hacer</span>${esc(x.motivo)}</p>` : ''}${x.contacto ? `<p class="c">${esc(x.contacto)}</p>` : ''}
      <div class="acc">${contactos(x)}</div>
      ${chat.length ? `<details><summary>Ver la conversación (${chat.length} mensajes)</summary><div class="chat">${chat.map((m) => `<p class="${m.r === 'u' ? 'u' : 't'}">${esc(m.t)}</p>`).join('')}</div></details>` : ''}
      ${x.estado_en && x.atiende ? `<p class="hecho">${esc(ESTADO_TXT[x.estado] || '')}: ${esc(x.atiende)}, ${cuando(x.estado_en)}</p>` : ''}
      <form method="post" class="acc" style="display:grid;gap:8px"><input type="hidden" name="id" value="${esc(x.id)}"><input type="hidden" name="quien" value="${esc(yo)}" class="q-n">
        <textarea name="nota" maxlength="500" placeholder="Nota: qué le dijiste, qué falta">${esc(x.nota || '')}</textarea>
        <div class="acc">${x.estado === 'contactado' ? '' : '<button class="b" name="estado" value="contactado">Ya le escribí / en contacto</button>'}<button class="b ok" name="estado" value="resuelto">Resuelto</button><button class="b tenue" name="estado" value="descartado">No aplica</button></div></form>
    </article>`;
  };
  const ok = url.searchParams.get('ok');
  return page(t, `<section class="intro"><h1>${esc(t)}: ${filas.length ? `${filas.length} por atender` : 'nada pendiente'}</h1>
    <p>Conversaciones del chat de Dos Búhos (sitio web, Instagram y Messenger) que necesitan a una persona. Escríbele a cada quien y márcalo aquí; queda registrado con tu nombre.</p>
    <label>Tu nombre<input id="quien" value="${esc(yo)}" placeholder="Ej. Luis" autocomplete="name" maxlength="60"></label></section>
    ${ok === '1' ? '<p class="ok-msg">Listo, quedó guardado.</p>' : ok === '0' ? '<p class="ok-msg" style="background:#fbe9e7;color:#b42318">No se pudo guardar. Intenta de nuevo.</p>' : ''}
    ${filas.length ? filas.map(tarjeta).join('') : '<div class="vacio"><b>Todo atendido.</b><p>No hay conversaciones abiertas aquí.</p></div>'}
    <script>const q=document.getElementById('quien');const f=()=>document.querySelectorAll('.q-n').forEach(i=>i.value=q.value);q.addEventListener('input',f);f();
    document.addEventListener('submit',e=>{if(!q.value.trim()){e.preventDefault();q.focus();q.placeholder='Escribe tu nombre primero';}});</script>`);
}
