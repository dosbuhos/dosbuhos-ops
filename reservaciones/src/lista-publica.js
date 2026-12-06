// The no-login follow-up list: one link per tag (eventos, enoturismo, ...) that the person who handles it opens from
// WhatsApp, like the client surveys. It shows that tag's open conversations with everything needed to answer
// (who, what they wanted, what to do, contact, the chat itself) and lets them mark each one with a note and their name.
// The link is the key: it carries the filter (tag, channel, priority) and an expiry, signed with the Hub's secret, so
// nothing else can be read with it. Whoever opens it can change status and priority and leave a note, with their name.
import { AREAS } from './calificar.js';
import { fijarValor } from './valor.js';
import { EQUIPO, EQUIPOS, ETAPAS, etapaTxt, pasarA, nuevaManual, marcarEstado, cambiarPrioridad, cambiarTipo, tipoDe, TIPOS_C, PRIORIDADES, ESTADOS, PIPELINE, CERRADO, notaValida } from './conversaciones.js';
import { fechaLocal } from './fechas.js';

const DIA = 86_400_000, VIGENCIA_DIAS = 60;
const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const AREA_TXT = { enoturismo: 'Enoturismo', restaurante: 'Restaurante', eventos: 'Eventos', vino: 'Vino menudeo', mayoreo: 'Vino mayoreo', club: 'Club', operador: 'Operadores', proveedor: 'Proveedores', prensa: 'Prensa', otro: 'Otro', todo: 'Todo lo abierto' };
const FUENTE_TXT = { 'Widget or Iframe': 'Sitio web', Instagram: 'Instagram', Messenger: 'Messenger', WhatsApp: 'WhatsApp' };
const INBOX = { Instagram: 'https://business.facebook.com/latest/inbox/instagram_direct', Messenger: 'https://business.facebook.com/latest/inbox/messenger' };
const ESTADO_TXT = { pendiente: 'Por atender', '': 'Por atender', contactado: 'Contactado', propuesta: 'Propuesta enviada', ganada: 'Ganada', perdida: 'Perdida', resuelto: 'Resuelta', descartado: 'Ignorada' };
const TIPO_TXT = { venta: 'Venta', reserva: 'Reservación', servicio: 'Duda o servicio', proveedor: 'Proveedor' };

// The tabs follow the pipeline; ignored ones (spam, vendors) sit in a bin at the bottom, out of the way.
const TABS = [['abiertas', 'Por atender'], ['contactados', 'En contacto'], ['propuesta', 'Propuesta'], ['cerradas', 'Cerradas']];
const CIERRES = [['', 'Todas'], ['ganada', 'Ganadas'], ['perdida', 'Perdidas'], ['resuelto', 'Resueltas']];
const tabDeEstado = (e) => (e === 'descartado' ? 'ignoradas' : CERRADO.has(e) ? 'cerradas' : e === 'propuesta' ? 'propuesta' : e === 'contactado' ? 'contactados' : 'abiertas');
const PRIO_TXT = { alta: 'Urgente', media: 'Normal', baja: 'Baja' };
const CANAL_TXT = { chat: 'Chats', correo: 'Correo', manual: 'Agregadas a mano' };

/** A filter as it travels in a link: "eventos", or "eventos~correo~alta~luis~vinos" (tag, channel, priority, person, team;
 *  any part may be empty; "todo" = every tag). A team link ("todo~~~~eventos") opens every tag that team covers. */
export function filtroDe(texto) {
  const [area = 'todo', canal = '', prio = '', persona = '', equipo = ''] = String(texto || '').split('~');
  if (!(area === 'todo' || AREAS.includes(area)) || !['', 'chat', 'correo', 'manual'].includes(canal) || !(prio === '' || PRIORIDADES.includes(prio)) || !(persona === '' || persona in EQUIPO) || !(equipo === '' || equipo in EQUIPOS)) return null;
  return { area, canal, prio, persona, equipo };
}
const textoFiltro = ({ area = 'todo', canal = '', prio = '', persona = '', equipo = '' }) => [area, canal, prio, persona, equipo].join('~').replace(/~+$/, '');
const tituloFiltro = (f) => (f.equipo ? EQUIPOS[f.equipo].nombre : [f.persona ? `Lista de ${EQUIPO[f.persona]}` : '', f.area === 'todo' ? (f.canal || f.prio || f.persona ? '' : AREA_TXT.todo) : AREA_TXT[f.area], CANAL_TXT[f.canal], f.prio ? `${PRIO_TXT[f.prio]}s` : ''].filter(Boolean).join(' · ') || AREA_TXT.todo);
/** The tags a filter covers: one tag, a team's tags, or all of them (null). */
const areasDe = (f) => (f.equipo ? EQUIPOS[f.equipo].areas : f.area === 'todo' ? null : [f.area]);

function clave(env) {
  const s = env.HUB_SECRET || (env.ENVIRONMENT === 'dev' ? 'dev-local' : '');
  return s ? crypto.subtle.importKey('raw', enc.encode(`lista:${s}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']) : null;
}
/** A link token for one filter (a tag name, or "tag~channel~priority"), good for 60 days. */
export async function firmarLista(env, filtro, ahora) {
  const k = await clave(env); if (!k) return '';
  const cuerpo = `${typeof filtro === 'string' ? filtro : textoFiltro(filtro)}.${Math.floor((ahora + VIGENCIA_DIAS * DIA) / 1000).toString(36)}`;
  return `${cuerpo}.${b64u(await crypto.subtle.sign('HMAC', k, enc.encode(cuerpo))).slice(0, 22)}`;
}
/** The filter a token opens, or null when it is forged, malformed or expired. */
export async function leerLista(env, token, ahora) {
  const [texto, exp, firma] = String(token || '').split('.');
  const f = filtroDe(texto);
  if (!firma || !f) return null;
  if (parseInt(exp, 36) * 1000 < ahora) return null;
  const k = await clave(env); if (!k) return null;
  const bien = b64u(await crypto.subtle.sign('HMAC', k, enc.encode(`${texto}.${exp}`))).slice(0, 22);
  return bien === firma ? f : null;
}
/** The no-login link to exactly the list on screen: tag, channel and priority. */
export async function ligaFiltro(env, origen, filtro, ahora) {
  const f = filtroDe(textoFiltro(filtro)); if (!f) return '';
  const t = await firmarLista(env, f, ahora);
  return t ? `${origen}/s/${t}` : '';
}
/** Every team's link (Eventos, Vino y mayoreo...), for the Equipos screen to copy or send. */
export async function ligasEquipos(env, origen, ahora) {
  const out = {};
  for (const e of Object.keys(EQUIPOS)) { const t = await firmarLista(env, { equipo: e }, ahora); if (t) out[e] = `${origen}/s/${t}`; }
  return out;
}
/** Every tag's link, for the staff screen to copy or send. */
export async function ligasListas(env, origen, ahora) {
  const out = {};
  for (const a of ['todo', ...AREAS]) { const t = await firmarLista(env, a, ahora); if (t) out[a] = `${origen}/s/${t}`; }
  return out;
}

const pesos = (n) => `$${Math.round(n || 0).toLocaleString('en-US')}`;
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
.tabs{display:grid;grid-template-columns:repeat(4,1fr);background:#fff;border:1px solid #e1e6e9;border-radius:14px;overflow:hidden}
.tabs a{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:4px 6px;min-height:48px;padding:6px 4px;text-align:center;color:#5d6870;font-weight:700;font-size:.9rem;text-decoration:none;border-bottom:3px solid transparent}
.tabs a[aria-current]{color:#141a1e;border-bottom-color:#0a6f7c}.tabs .n{min-width:22px;height:20px;padding:0 6px;border-radius:10px;background:#eef2f3;font-size:.76rem;display:inline-grid;place-items:center}.tabs .n.rojo{background:#b42318;color:#fff}
.valor{display:grid;grid-template-columns:repeat(3,1fr);background:#fff;border:1px solid #e1e6e9;border-radius:14px;padding:12px;gap:8px}.valor span{display:block;font-size:.74rem;font-weight:700;color:#5d6870}.valor b{font-size:1.05rem}
.v{margin:0;font-size:.88rem;color:#5d6870}.v b{color:#1d7a46;font-size:1rem;margin-right:4px}
.agregar{justify-self:start;min-height:44px}dialog.nueva{border:0;border-radius:16px;padding:16px;width:min(520px,calc(100vw - 24px));max-height:calc(100vh - 32px);box-sizing:border-box}dialog.nueva::backdrop{background:rgba(7,22,30,.5)}.dlg-cab{display:flex;justify-content:space-between;align-items:center}.dlg-cab b{font-size:1.1rem}.x{border:0;background:none;font-size:1.2rem;min-width:44px;min-height:44px;cursor:pointer;color:#5d6870}.nueva form{display:grid;gap:10px;margin-top:10px}.nueva form>*{min-width:0}.nueva input,.nueva select,.nueva textarea{font-weight:400;color:#141a1e}
.nueva label,.sel label{display:grid;gap:4px;font-size:.78rem;font-weight:700;color:#5d6870}.nueva input,.sel input{min-height:44px;border:1px solid #c9d1d6;border-radius:10px;padding:0 10px;font:inherit;font-size:.95rem;width:100%}
.nueva select{min-height:44px;border:1px solid #c9d1d6;border-radius:10px;padding:0 10px;font:inherit;background:#fff}
.sub{display:flex;flex-wrap:wrap;gap:6px}.sub a{display:inline-flex;gap:6px;align-items:center;min-height:36px;padding:0 12px;border-radius:999px;border:1px solid #c9d1d6;background:#fff;color:#141a1e;text-decoration:none;font-size:.86rem;font-weight:650}.sub a[aria-current]{background:#0a6f7c;border-color:#0a6f7c;color:#fff}.sub b{font-weight:800}
.papelera{text-align:center;margin:8px 0}.papelera a{color:#5d6870;font-weight:650}.nota-p{margin:0;color:#5d6870;font-size:.9rem}
.quien b{font-size:1.02rem}.quien small{display:block;color:#5d6870;font-size:.8rem}.cab:empty{display:none}
.v{display:flex;gap:8px;align-items:baseline}.v small{color:#5d6870;font-size:.76rem}.hecho small{color:#5d6870;font-size:.76rem}.hacer{color:#0a6f7c}
details.act>summary{list-style:none;display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid #e1e6e9;padding-top:10px;cursor:pointer}details.act>summary::-webkit-details-marker{display:none}
.abre{min-height:44px;padding:0 18px}details.act[open] .abre{background:#fff;color:#5d6870;border-color:#c9d1d6}details.act[open] .abre::after{content:" ▲";font-size:.7rem}
.valor-in{min-width:0;box-sizing:border-box}.valor-in input{width:100%;min-width:0}.campo.pasar{display:none}.upd.pasando .campo.pasar{display:grid}.upd,.campo,.dos>*{min-width:0}.campo select,.campo input,.campo textarea{max-width:100%;min-width:0;box-sizing:border-box}.dos{display:grid;grid-template-columns:1fr 1fr;gap:10px}.nv{color:#5d6870;font-size:.76rem;margin-top:-4px}.campo select{min-height:44px;border:1px solid #c9d1d6;border-radius:10px;padding:0 10px;font:inherit;font-weight:400;background:#fff;color:#141a1e;width:100%}.pasar select,.fecha input{min-height:44px;border:1px solid #c9d1d6;border-radius:10px;padding:0 10px;font:inherit;background:#fff;color:#141a1e;width:100%}.fecha input{font-weight:400}
.upd fieldset{border:0;margin:0;padding:0;min-width:0}.upd legend,.campo{font-size:.78rem;font-weight:700;color:#5d6870}.campo{display:grid;gap:6px}.campo em{font-style:normal;font-weight:500}
.etapas{display:grid;gap:8px;margin-top:6px}.grp{display:grid;gap:4px}.grp>span{font-size:.72rem;color:#5d6870;font-weight:500}
.op{display:flex;align-items:center;gap:12px;min-height:48px;padding:8px 12px;border:1px solid #c9d1d6;border-radius:12px;cursor:pointer;color:#141a1e;font-weight:400}.op input{width:20px;height:20px;accent-color:#0a6f7c;margin:0}.op span{display:grid}.op b{font-size:.95rem}.op small{color:#5d6870;font-size:.8rem}
.op:has(input:checked){border-color:#0a6f7c;background:#e3f1f3}
.seg{display:grid;grid-template-columns:repeat(auto-fit,minmax(84px,1fr));gap:6px}.seg label{position:relative}.seg input{position:absolute;opacity:0;inset:0}.seg span{display:grid;place-items:center;min-height:44px;border:1px solid #c9d1d6;border-radius:10px;color:#141a1e;font-weight:650;font-size:.88rem;text-align:center;padding:0 6px}.seg input:checked+span{background:#0a6f7c;border-color:#0a6f7c;color:#fff}
.valor-in{display:flex;align-items:center;gap:6px;border:1px solid #c9d1d6;border-radius:12px;padding:0 12px;min-height:48px;color:#141a1e}.valor-in input{border:0;flex:1;min-width:0;font:inherit;font-size:1.05rem;font-weight:700;outline:none}
.campo small{font-weight:400}.campo textarea{font-weight:400;color:#141a1e}.tabs a{justify-content:flex-end;line-height:1.15}.pie{display:flex;justify-content:flex-end}.pie .b{min-height:48px;padding:0 28px}
.upd{display:grid;gap:8px;border-top:1px solid #e1e6e9;padding-top:10px}.hecho b{color:#141a1e}
.card.propuesta,.card.contactado{border-left-color:#0a6f7c}.card.ganada{border-left-color:#1d7a46}.card.perdida,.card.descartado,.card.resuelto{border-left-color:#9aa5ab}
.sel{display:grid;grid-template-columns:1fr 1fr;gap:8px}.sel .todo{grid-column:1/-1}.sel label{display:grid;gap:4px;font-size:.78rem;font-weight:700;color:#5d6870}
.sel select{min-height:44px;border:1px solid #c9d1d6;border-radius:10px;padding:0 10px;font:inherit;font-size:.95rem;color:#141a1e;background:#fff;width:100%}
.hecho{color:#5d6870;font-size:.85rem;margin:0}.vacio{background:#fff;border:1px solid #e1e6e9;border-radius:14px;padding:24px;text-align:center;color:#1d7a46}
.ok-msg{background:#e7f5ec;color:#1d7a46;border-radius:12px;padding:10px 12px;font-weight:650}
</style></head><body><header class="top"><b>Pulso · Dos Búhos</b><span>Seguimiento de chats y correos</span></header><main>${body}</main></body></html>`,
  { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer' } });

/** GET shows the list (three tabs, like Pulso); POST records one update and comes back to the same tab. */
export async function listaPublica(request, env, token, ahora) {
  const filtro = await leerLista(env, token, ahora);
  if (!filtro) return page('Liga vencida', '<div class="vacio" style="color:#141a1e"><b>Esta liga ya no sirve</b><p>Pídele una nueva a quien te la mandó.</p></div>');
  const url = new URL(request.url), pt = url.searchParams.get('t'), pestana = TABS.some(([k]) => k === pt) || pt === 'ignoradas' ? pt : 'abiertas', cierre = CIERRES.some(([k]) => k && k === url.searchParams.get('c')) ? url.searchParams.get('c') : '';
  if (request.method === 'POST') {
    const f = await request.formData().catch(() => null);
    const firma = String(f?.get('quien') || '').trim().slice(0, 60);
    // A client added by hand from the link: it lands in this link's tag (or the one picked when the link is "todo").
    if (f?.get('accion') === 'nueva') {
      const deEq = areasDe(filtro), area = deEq ? (deEq.includes(String(f.get('area'))) ? String(f.get('area')) : deEq[0]) : String(f.get('area') || 'otro'), estado = String(f.get('estado') || 'pendiente'), nota = String(f.get('nota') || '').trim();
      const okN = estado !== 'pendiente' && !notaValida(nota) ? 2 : (await nuevaManual(env, { nombre: f.get('nombre'), contacto: f.get('contacto'), pregunta: f.get('pregunta'), area, estado, nota, valor: f.get('valor') || null, asignado: filtro.persona || (filtro.equipo ? EQUIPOS[filtro.equipo].primero : '') }, `${firma || 'Sin nombre'} (liga)`, ahora)) ? 1 : 0;
      const tab = okN === 1 ? tabDeEstado(estado) : pestana;
      const h = new Headers({ location: `${url.pathname}?t=${tab}&ok=${okN}` });
      if (firma) h.append('set-cookie', `quien=${encodeURIComponent(firma)}; Path=/s/; Max-Age=31536000; Secure; SameSite=Lax`);
      return new Response(null, { status: 303, headers: h });
    }
    const id = String(f?.get('id') || ''), estado = String(f?.get('estado') || ''), prio = String(f?.get('prioridad') || ''), tipo = String(f?.get('tipo') || ''), quien = String(f?.get('quien') || '').trim().slice(0, 60), nota = String(f?.get('nota') ?? '').trim();
    // Only a conversation inside this link's filter can be changed through it.
    const fila = await env.DB.prepare('SELECT area, canal, prioridad, estado, tipo, valor, asignado FROM conversaciones WHERE id=?').bind(id).first();
    const dentro = fila && (!areasDe(filtro) || areasDe(filtro).includes(fila.area)) && (!filtro.canal || (filtro.canal === 'correo') === (fila.canal === 'correo')) && (!filtro.persona || fila.asignado === filtro.persona);
    // "Pasar a otra persona": a hand-off with the reason; the stage stays as it was.
    if (dentro && estado === 'pasar') {
      const okP = (await pasarA(env, id, String(f.get('pasar_a') || ''), { nota, quien: `${quien || 'Sin nombre'} (liga)` }, ahora)) ? 1 : 3;
      const hp = new Headers({ location: `${url.pathname}?${new URLSearchParams({ t: pestana, ok: String(okP) })}` });
      if (quien) hp.append('set-cookie', `quien=${encodeURIComponent(quien)}; Path=/s/; Max-Age=31536000; Secure; SameSite=Lax`);
      return new Response(null, { status: 303, headers: hp });
    }
    const mueve = estado !== (fila?.estado || 'pendiente') && !(estado === 'pendiente' && !fila?.estado);
    let ok = dentro && ESTADOS.includes(estado) && estado !== '' ? 1 : 0;
    if (ok && mueve && estado !== 'pendiente' && !notaValida(nota)) ok = 2;          // moved without saying what happened
    if (ok === 1 && (mueve || nota)) ok = (await marcarEstado(env, id, { estado, nota: nota || null, quien: `${quien || 'Sin nombre'} (liga)`, cuando: String(f.get('fecha') || '') || null }, ahora)) ? 1 : 0;
    if (ok === 1 && prio && prio !== fila.prioridad) ok = (await cambiarPrioridad(env, id, prio)) ? 1 : 0;
    const valor = String(f?.get('valor') ?? '').replace(/[^\d]/g, '');
    if (ok === 1 && valor !== '' && Number(valor) !== fila.valor) ok = (await fijarValor(env, id, Number(valor), `${quien || 'Sin nombre'} (liga)`)) ? 1 : 0;
    if (ok === 1 && TIPOS_C.includes(tipo) && tipo !== (fila.tipo || tipoDe(fila.area))) ok = (await cambiarTipo(env, id, tipo)) ? 1 : 0;
    const vuelve = new URLSearchParams({ t: ok === 1 ? tabDeEstado(estado) : pestana, ok: String(ok) });
    const h = new Headers({ location: `${url.pathname}?${vuelve}#c-${encodeURIComponent(id)}` });
    if (quien) h.append('set-cookie', `quien=${encodeURIComponent(quien)}; Path=/s/; Max-Age=31536000; Secure; SameSite=Lax`);
    return new Response(null, { status: 303, headers: h });
  }
  const filas = (await env.DB.prepare(`SELECT id, canal, fuente, actualizada, nombre, quien, area, prioridad, pregunta, resumen, motivo, contacto, transcripcion, estado, nota, atiende, estado_en, tipo, valor, valor_base, asignado
      FROM conversaciones WHERE creada >= ? AND (seguimiento = 1 OR estado <> '')
      ${areasDe(filtro) ? `AND area IN (${areasDe(filtro).map(() => '?').join(',')})` : ''} AND unida_a = '' ${filtro.canal === 'correo' || filtro.canal === 'manual' ? `AND canal = '${filtro.canal}'` : filtro.canal === 'chat' ? "AND canal NOT IN ('correo','manual')" : ''} ${filtro.prio ? 'AND prioridad = ?' : ''} ${filtro.persona ? 'AND asignado = ?' : ''}
      ORDER BY CASE prioridad WHEN 'alta' THEN 0 WHEN 'media' THEN 1 ELSE 2 END, actualizada DESC`)
    .bind(ahora - 90 * DIA, ...(areasDe(filtro) || []), ...(filtro.prio ? [filtro.prio] : []), ...(filtro.persona ? [filtro.persona] : [])).all()).results;
  const tabDe = (x) => tabDeEstado(x.estado);
  const cuenta = Object.fromEntries([...TABS, ['ignoradas']].map(([k]) => [k, filas.filter((x) => tabDe(x) === k).length]));
  const lista = filas.filter((x) => tabDe(x) === pestana && (!cierre || x.estado === cierre));
  const area = filtro.area, yo = nombreDe(request), t = tituloFiltro(filtro);
  const hoyLocal = fechaLocal(ahora);
  const opciones = (lista, actual) => Object.entries(lista).map(([v, n]) => `<option value="${v}"${v === actual ? ' selected' : ''}>${n}</option>`).join('');
  const selEstado = (actual, tipo = 'venta') => [...ETAPAS[tipo] || ETAPAS.venta, ...(!(ETAPAS[tipo] || ETAPAS.venta).some(([, xs]) => xs.some(([v]) => v === actual)) && actual ? [['Actual', [[actual, ESTADO_TXT[actual] || actual]]]] : [])].map(([g, xs]) => `<optgroup label="${g}">${xs.map(([v, n]) => `<option value="${v}"${v === actual ? ' selected' : ''}>${n}</option>`).join('')}</optgroup>`).join('');
  // Stage as tappable rows (only those that fit the type); same design as Pulso's update sheet (UX.md).
  const radios = (tipo, actual) => (ETAPAS[tipo] || ETAPAS.venta).map(([g, xs]) => `<div class="grp">${xs.length === 1 && xs[0][1].split(':')[0] === g ? '' : `<span>${g}</span>`}${xs.map(([v, n]) => {
    const [t, d] = n.split(': ');
    const op = `<label class="op"><input type="radio" name="estado" value="${v}"${v === actual ? ' checked' : ''}><span><b>${esc(t)}</b>${d ? `<small>${esc(d)}</small>` : ''}</span></label>`;
    return v === 'pasar' ? `${op}<label class="pasar"><select name="pasar_a"><option value="">¿A quién?</option>${Object.entries(EQUIPO).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</select></label>` : op; }).join('')}</div>`).join('');
  const seg = (name, o, actual) => `<div class="seg">${Object.entries(o).map(([v, n]) => `<label><input type="radio" name="${name}" value="${v}"${v === actual ? ' checked' : ''}><span>${esc(n)}</span></label>`).join('')}</div>`;
  // A card is for scanning: who, what they want, the money, the last thing that happened, then contact and Actualizar.
  const tarjeta = (x) => {
    const tipo = x.tipo || tipoDe(x.area);
    const chat = JSON.parse(x.transcripcion || '[]'), est = x.estado || 'pendiente', dias = x.estado_en ? Math.floor((ahora - x.estado_en) / DIA) : 0;
    const frio = PIPELINE.has(est) && dias >= 5 ? `<span class="tag alta">Sin movimiento · ${dias} días</span>` : '';
    const quienV = String(x.valor_base || '').startsWith('Puesto por') ? x.valor_base : 'Estimado por Claude';
    const ult = x.estado_en && (x.atiende || x.nota) ? `<p class="hecho">${x.nota ? `“${esc(x.nota)}”` : `<b>${esc(etapaTxt(est, tipo))}</b>`} <small>${x.atiende ? `${esc(x.atiende)}, ` : ''}${cuando(x.estado_en)}</small></p>`
      : x.motivo && !CERRADO.has(est) && !PIPELINE.has(est) ? `<p class="hecho"><b class="hacer">Qué hacer:</b> ${esc(x.motivo)}</p>` : '';
    return `<article class="card ${esc(x.prioridad)} ${esc(est)}" id="c-${esc(x.id)}">
      <div class="cab">${area === 'todo' ? `<span class="tag">${esc(AREA_TXT[x.area] || x.area)}</span>` : ''}${PIPELINE.has(est) || CERRADO.has(est) ? `<span class="tag est">${esc(etapaTxt(est, tipo))}</span>` : ''}${x.prioridad === 'alta' && !CERRADO.has(est) ? '<span class="tag alta">Urgente</span>' : ''}${frio}</div>
      <div class="quien"><b>${esc(x.nombre || 'Sin nombre')}</b><small>${x.canal === 'correo' ? 'Correo' : esc(FUENTE_TXT[x.fuente] || x.fuente || '')} · ${cuando(x.actualizada)}${x.asignado && !filtro.persona ? ` · ${esc(EQUIPO[x.asignado] || '')}` : ''}${x.contacto ? ` · ${esc(x.contacto)}` : ''}</small></div>
      <p class="q">${esc(x.pregunta || 'Conversación')}</p>
      ${x.valor ? `<p class="v"><b>${pesos(x.valor)}</b><small>${esc(quienV)}</small></p>` : ''}${ult}
      ${chat.length ? `<details class="conv"><summary>Ver la conversación (${chat.length} mensajes)</summary><div class="chat">${chat.map((m) => `<p class="${m.r === 'u' ? 'u' : 't'}">${esc(m.t)}</p>`).join('')}</div></details>` : ''}
      <details class="act"><summary><span class="acc">${CERRADO.has(est) ? '' : contactos(x)}</span><span class="b ok abre">Actualizar</span></summary>
      <form method="post" class="upd"><input type="hidden" name="id" value="${esc(x.id)}"><input type="hidden" name="quien" value="${esc(yo)}" class="q-n"><input type="hidden" name="antes" value="${esc(est)}">
        <label class="campo">Estado<select name="estado">${selEstado(est, tipo)}</select></label>
        <label class="campo pasar">Pasar a<select name="pasar_a"><option value="">¿A quién?</option>${Object.entries(EQUIPO).filter(([k]) => k !== x.asignado).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</select></label>
        <label class="campo">¿Qué pasó? <em>obligatorio si cambias el estado o la pasas</em><textarea name="nota" maxlength="500" placeholder="Ej.: Le mandé la cotización, contesta el lunes"></textarea></label>
        <div class="dos"><label class="campo fecha">¿Cuándo pasó?<input type="date" name="fecha" value="${hoyLocal}" max="${hoyLocal}"></label>
          <div class="campo">Valor<div class="valor-in"><b>$</b><input name="valor" inputmode="numeric" value="${x.valor ?? ''}"></div></div></div>
        ${x.valor != null ? `<small class="nv">${esc(quienV)}${quienV === 'Estimado por Claude' && x.valor_base ? `: ${esc(x.valor_base)}` : ''}. Cámbialo si sabes más.</small>` : ''}
        <div class="dos"><label class="campo">Tipo<select name="tipo">${opciones(TIPO_TXT, tipo)}</select></label>
          <label class="campo">Prioridad<select name="prioridad">${opciones(PRIO_TXT, x.prioridad || 'media')}</select></label></div>
        <div class="pie"><button class="b ok">Guardar</button></div></form></details>
    </article>`;
  };
  const ok = url.searchParams.get('ok'), liga = (k) => `${url.pathname}?t=${k}`;
  const vacio = { abiertas: '<b>Nadie por atender.</b><p>Todos ya tienen respuesta.</p>', contactados: '<b>Nada en contacto.</b><p>Lo que contactes aparece aquí hasta mandar propuesta o cerrarlo.</p>', propuesta: '<b>Ninguna propuesta pendiente.</b>', cerradas: '<b>Nada cerrado todavía.</b>', ignoradas: '<b>La papelera está vacía.</b>' }[pestana];
  return page(t, `<section class="intro"><h1>${esc(t)}</h1>
    <p>Conversaciones de Dos Búhos (chat del sitio, Instagram, Messenger y correo) que necesitan a una persona. Contesta primero lo de <b>Por atender</b>. Cada vez que avances una (contactado, propuesta enviada, ganada, perdida, resuelta), escribe en pocas palabras qué pasó; queda registrado con tu nombre.</p>
    <label>Tu nombre<input id="quien" list="equipo" value="${esc(yo)}" placeholder="Elige o escribe tu nombre" autocomplete="name" maxlength="60"></label><datalist id="equipo">${Object.values(EQUIPO).map((n) => `<option value="${esc(n)}">`).join('')}</datalist></section>
    ${(() => { const s = (k) => filas.filter((x) => tabDe(x) === k).reduce((a, x) => a + (x.valor || 0), 0);
      return `<section class="valor"><div><span>Por atender</span><b>${pesos(s('abiertas'))}</b></div><div><span>En contacto</span><b>${pesos(s('contactados'))}</b></div><div><span>Ganado</span><b>${pesos(filas.filter((x) => x.estado === 'ganada').reduce((a, x) => a + (x.valor || 0), 0))}</b></div></section>`; })()}
    <button type="button" class="b agregar" onclick="document.getElementById('nueva').showModal()">+ Agregar un cliente</button>
    <dialog id="nueva" class="nueva"><div class="dlg-cab"><b>Agregar un cliente</b><button type="button" class="x" aria-label="Cerrar" onclick="this.closest('dialog').close()">✕</button></div><p class="nv">Para lo que llegó por WhatsApp, teléfono o en persona.</p><form method="post"><input type="hidden" name="accion" value="nueva"><input type="hidden" name="asignado" value="${esc(filtro.persona)}"><input type="hidden" name="quien" value="${esc(yo)}" class="q-n">
      <label>Nombre<input name="nombre" required maxlength="80"></label><label>Teléfono o correo<input name="contacto" maxlength="120"></label>
      <label>Qué quiere<input name="pregunta" required maxlength="240" placeholder="Ej. Boda de 150 en abril"></label>
      ${area === 'todo' ? `<label>Tema<select name="area">${opciones(Object.fromEntries(AREAS.map((a) => [a, AREA_TXT[a]])), 'eventos')}</select></label>` : ''}
      <div class="sel"><label>Estado<select name="estado">${selEstado('contactado', 'venta')}</select></label><label>Valor (pesos)<input name="valor" inputmode="numeric" placeholder="Opcional"></label></div>
      <textarea name="nota" maxlength="500" placeholder="¿Qué pasó? Ej.: Me escribió por WhatsApp, le mandé el paquete de bodas"></textarea>
      <div class="acc"><button class="b ok">Agregar</button></div></form></dialog>
    <nav class="tabs">${TABS.map(([k, n]) => `<a href="${liga(k)}"${k === pestana ? ' aria-current="page"' : ''}>${n}<span class="n${k === 'abiertas' && cuenta[k] ? ' rojo' : ''}">${cuenta[k]}</span></a>`).join('')}</nav>
    ${ok === '1' ? '<p class="ok-msg">Listo, quedó guardado.</p>' : ok === '2' ? '<p class="ok-msg" style="background:#fbe9e7;color:#b42318">Escribe en pocas palabras qué pasó antes de cambiar el estado.</p>' : ok === '3' ? '<p class="ok-msg" style="background:#fbe9e7;color:#b42318">Para pasarla, elige a otra persona y escribe por qué.</p>' : ok === '0' ? '<p class="ok-msg" style="background:#fbe9e7;color:#b42318">No se pudo guardar. Intenta de nuevo.</p>' : ''}
    ${pestana === 'cerradas' ? `<nav class="sub">${CIERRES.map(([k, n]) => `<a href="${liga('cerradas')}${k ? `&c=${k}` : ''}"${k === cierre ? ' aria-current="page"' : ''}>${n}<b>${k ? filas.filter((x) => x.estado === k).length : cuenta.cerradas}</b></a>`).join('')}</nav>` : ''}
    ${pestana === 'ignoradas' ? '<p class="nota-p">Papelera: lo marcado como ignorar (spam, proveedores, no aplica). Si algo no debía estar aquí, cámbiale el estado.</p>' : ''}
    ${lista.length ? lista.map(tarjeta).join('') : `<div class="vacio">${vacio}</div>`}
    ${pestana !== 'ignoradas' && cuenta.ignoradas ? `<p class="papelera"><a href="${liga('ignoradas')}">Papelera (${cuenta.ignoradas})</a></p>` : pestana === 'ignoradas' ? `<p class="papelera"><a href="${liga('abiertas')}">Volver a Por atender</a></p>` : ''}
    <script>const ET=${JSON.stringify(ETAPAS)},EQ=${JSON.stringify(Object.entries(EQUIPO))};document.addEventListener('change',e=>{const t=e.target;if(!t.form)return;if(t.name==='estado')t.form.classList.toggle('pasando',t.value==='pasar');if(t.name!=='tipo')return;const s=t.form.estado,v=s.value;s.innerHTML=ET[t.value].map(([g,xs])=>'<optgroup label="'+g+'">'+xs.map(([k,n])=>'<option value="'+k+'"'+(k===v?' selected':'')+'>'+n+'</option>').join('')+'</optgroup>').join('');});
    const q=document.getElementById('quien');const f=()=>document.querySelectorAll('.q-n').forEach(i=>i.value=q.value);q.addEventListener('input',f);f();
    document.addEventListener('submit',e=>{if(!q.value.trim()){e.preventDefault();q.focus();q.placeholder='Escribe tu nombre primero';return;}
      const fm=e.target;if(!fm.classList.contains('upd'))return;const s=fm.estado,n=fm.nota,antes=fm.antes.value;if(s.value==='pasar'&&!fm.pasar_a.value){e.preventDefault();fm.pasar_a.focus();return;}if((s.value!==antes&&s.value!=='pendiente'||s.value==='pasar')&&n.value.trim().length<5){e.preventDefault();n.focus();n.placeholder='Escribe qué pasó: es obligatorio al cambiar el estado';n.style.borderColor='#b42318';}});</script>`);
}
