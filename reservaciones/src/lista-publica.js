// The no-login follow-up list: one link per tag (eventos, enoturismo, ...) that the person who handles it opens from
// WhatsApp, like the client surveys. It shows that tag's open conversations with everything needed to answer
// (who, what they wanted, what to do, contact, the chat itself) and lets them mark each one with a note and their name.
// The link is the key: it carries the filter (tag, channel, priority) and an expiry, signed with the Hub's secret, so
// nothing else can be read with it. Whoever opens it can change status and priority and leave a note, with their name.
import { AREAS } from './calificar.js';
import { fijarValor } from './valor.js';
import { EQUIPO, EQUIPOS, ETAPAS, etapaTxt, pasarA, asignar, nuevaManual, marcarEstado, cambiarPrioridad, cambiarTipo, tipoDe, TIPOS_C, PRIORIDADES, ESTADOS, PIPELINE, CERRADO, notaValida, reporte, detalle, borradorConversacion, guardarBorrador } from './conversaciones.js';
import { enviarCorreo } from './enviar.js';
import { enviarMeta } from './meta.js';
import { fechaLocal } from './fechas.js';
import { nombrePropio } from './texto.js';
import { api as apiKpis, PERSONAS as CON_KPIS } from './kpis.js';
import { api as apiEv } from './buzon-eventos.js';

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

/** A filter as it travels in a link: "eventos", or "eventos-correo-alta-luis-vinos" (tag, channel, priority, person, team;
 *  any part may be empty; "todo" = every tag). A team link ("todo----eventos") opens every tag that team covers.
 *  Links made before 16 Dec 2026 used "~", which WhatsApp and chat apps read as strikethrough and cut the link at:
 *  they are still read. */
export function filtroDe(texto) {
  const [area = 'todo', canal = '', prio = '', persona = '', equipo = ''] = String(texto || '').split(/[~-]/);
  if (!(area === 'todo' || AREAS.includes(area)) || !['', 'chat', 'correo', 'manual'].includes(canal) || !(prio === '' || PRIORIDADES.includes(prio)) || !(persona === '' || persona in EQUIPO) || !(equipo === '' || equipo in EQUIPOS)) return null;
  return { area, canal, prio, persona, equipo };
}
const textoFiltro = ({ area = 'todo', canal = '', prio = '', persona = '', equipo = '' }) => [area, canal, prio, persona, equipo].join('-').replace(/-+$/, '');
const tituloFiltro = (f) => (f.equipo ? EQUIPOS[f.equipo].nombre : [f.persona ? `Lista de ${EQUIPO[f.persona]}` : '', f.area === 'todo' ? (f.canal || f.prio || f.persona ? '' : AREA_TXT.todo) : AREA_TXT[f.area], CANAL_TXT[f.canal], f.prio ? `${PRIO_TXT[f.prio]}s` : ''].filter(Boolean).join(' · ') || AREA_TXT.todo);
/** The tags a filter covers: one tag, a team's tags, or all of them (null). */
const areasDe = (f) => (f.equipo ? EQUIPOS[f.equipo].areas : f.area === 'todo' ? null : [f.area]);

function clave(env) {
  const s = env.HUB_SECRET || (env.ENVIRONMENT === 'dev' ? 'dev-local' : '');
  return s ? crypto.subtle.importKey('raw', enc.encode(`lista:${s}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']) : null;
}
/** Events are behind a login (Eric, 22 Dec 2026: "Put it behind the eventos login and that Melanie and I can access"):
 *  Luis's list and the events team's open at apps.dosbuhos.com/eventos/ with Google, for whoever the Hub lets into that
 *  app. Any link that would show an events lead answers with where to sign in instead. */
const appEventos = (env) => `${env.HUB_ORIGIN || 'https://apps.dosbuhos.com'}/eventos/`;
export function dondeEntra(env, filtro) {
  if (!filtro) return '';
  if (filtro.persona) return filtro.persona === 'luis' ? appEventos(env) : '';
  const a = areasDe(filtro); return !a ? `${env.HUB_ORIGIN || 'https://apps.dosbuhos.com'}/reservaciones/#/mensajes` : a.includes('eventos') ? `${appEventos(env)}equipo/` : '';
}
/** What apps.dosbuhos.com/eventos/ serves (the Hub sends X-DB-App: eventos): Inicio, Buzón, Tareas and Recursos
 *  (public/eventos.html, src/buzon-eventos.js), the month (mes), Luis's list under prospectos/ and the team's under equipo/.
 *  `quien` is the signed Hub user: their name goes on every change. */
export async function appDeEventos(request, env, ruta, quien, ahora) {
  const lista = (v) => (v || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean), luis = lista(env.EVENTOS_LUIS).includes(quien.email), eric = lista(env.KPI_APROBAR).includes(quien.email), nombre = luis ? EQUIPO.luis : eric ? EQUIPO.eric : quien.nombre;
  const [, donde, dentro] = /^\/(equipo|prospectos)(\/.*)?$/.exec(ruta) || [];
  if (donde && !dentro) return new Response(null, { status: 302, headers: { location: `/${donde}/` } });
  const equipo = donde === 'equipo', resto = (donde ? dentro : ruta).slice(1).replace(/\/$/, '');
  if (!donde && (resto === 'api/ev' || resto.startsWith('api/ev/'))) {
    const r = await apiEv(env, { metodo: request.method, ruta: `/${resto.slice(4)}`, url: new URL(request.url), cuerpo: request.method === 'POST' ? await request.json().catch(() => ({})) : {}, yo: { nombre, luis, dueno: eric }, ahora });
    return jsonR(r.cuerpo, r.status || 200);
  }
  if (!donde && !resto) return env.ASSETS.fetch(new Request(new URL('/eventos', request.url), { headers: request.headers }));
  return listaApp(request, env, '', resto, ahora, { filtro: { area: 'todo', canal: '', prio: '', persona: equipo ? '' : 'luis', equipo: equipo ? 'eventos' : '' }, nombre,
    otra: equipo ? { href: '../prospectos/', texto: 'Ver solo los de Luis' } : { href: '../equipo/', texto: 'Ver los de todo el equipo' },
    // his month: he works it, Eric approves it, anyone else with access only reads it
    kpis: eric ? { dueno: true, nombre: EQUIPO.eric } : { persona: 'luis', mira: !luis } });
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
  for (const e of Object.keys(EQUIPOS)) { const d = dondeEntra(env, filtroDe(textoFiltro({ equipo: e }))); if (d) { out[e] = d; continue; } const t = await firmarLista(env, { equipo: e }, ahora); if (t) out[e] = `${origen}/s/${t}`; }
  return out;
}
/** Every person's own link: only what is assigned to them, any tag, with their name already set (Eric, 7 Dec 2026:
 *  "pre-filtered to them, dummy proof"). Eric is left out: he reads everything in Pulso. */
export async function ligasPersonas(env, origen, ahora) {
  const out = {};
  for (const k of Object.keys(EQUIPO)) { if (k === 'eric') continue; const d = dondeEntra(env, { persona: k }); if (d) { out[k] = d; continue; } const t = await firmarLista(env, { persona: k }, ahora); if (t) out[k] = `${origen}/s/${t}`; }
  return out;
}
/** The people's links as kept in ligas_personas: a link is reused until it is a week old, so what was sent stays the
 *  link Pulso shows. Writes the new ones back. */
export async function ligasGuardadas(env, origen, ahora) {
  const db = env.DB, SEMANA = 7 * DIA;
  const tengo = new Map(((await db.prepare('SELECT persona, liga, creada FROM ligas_personas').all().catch(() => ({ results: [] }))).results || []).map((r) => [r.persona, r]));
  const out = {};
  // People by their key, teams as eq:<team> (a team's shared list, e.g. Luis and Melanie both on Eventos).
  const quienes = [...Object.keys(EQUIPO).filter((k) => k !== 'eric').map((k) => [k, { persona: k }]), ...Object.keys(EQUIPOS).map((e) => [`eq:${e}`, { equipo: e }])];
  for (const [k, filtro] of quienes) {
    const r = tengo.get(k), d = dondeEntra(env, filtroDe(textoFiltro(filtro)));
    if (d) { out[k] = d; if (!r || r.liga !== d) await db.prepare('INSERT INTO ligas_personas (persona, liga, creada) VALUES (?, ?, ?) ON CONFLICT(persona) DO UPDATE SET liga = excluded.liga, creada = excluded.creada').bind(k, d, ahora).run().catch(() => {}); continue; }
    if (r && ahora - r.creada < SEMANA && r.liga.startsWith(`${origen}/s/`) && (await leerLista(env, r.liga.split('/s/')[1], ahora))) { out[k] = r.liga; continue; }
    const t = await firmarLista(env, filtro, ahora); if (!t) continue;
    out[k] = `${origen}/s/${t}`;
    await db.prepare('INSERT INTO ligas_personas (persona, liga, creada) VALUES (?, ?, ?) ON CONFLICT(persona) DO UPDATE SET liga = excluded.liga, creada = excluded.creada').bind(k, out[k], ahora).run().catch(() => {});
  }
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
    const hola = `Hola${x.nombre ? ` ${nombrePropio(x.nombre).split(' ')[0]}` : ''}, te escribimos de Dos Búhos por tu mensaje${x.pregunta ? ` sobre ${x.pregunta.charAt(0).toLowerCase()}${x.pregunta.slice(1)}` : ''}. ¿Te ayudamos?`;
    b.push(`<a class="b wa" href="https://wa.me/${dig.length === 10 ? `52${dig}` : dig}?text=${encodeURIComponent(hola)}" target="_blank" rel="noopener">WhatsApp</a>`);
  }
  if (/^gm:[0-9a-f]+$/i.test(String(x.id || ''))) b.push(`<a class="b" href="https://accounts.google.com/AccountChooser?Email=bodega.dosbuhos%40gmail.com&amp;continue=${encodeURIComponent(`https://mail.google.com/mail/u/?authuser=bodega.dosbuhos@gmail.com#all/${x.id.slice(3)}`)}" target="_blank" rel="noopener">Correo</a>`);   // opens the thread itself
  else if (correo) b.push(`<a class="b" href="https://accounts.google.com/AccountChooser?Email=bodega.dosbuhos%40gmail.com&amp;continue=${encodeURIComponent(`https://mail.google.com/mail/u/?authuser=bodega.dosbuhos@gmail.com&view=cm&fs=1&to=${encodeURIComponent(correo)}&su=${encodeURIComponent('Dos Búhos')}`)}" target="_blank" rel="noopener">Correo</a>`);   // Gmail, from bodega.dosbuhos@gmail.com
  if (INBOX[x.fuente]) b.push(`<a class="b" href="${INBOX[x.fuente]}" target="_blank" rel="noopener">Responder en ${esc(x.fuente)} (solo Diana)</a>`);
  return b.join('');
}

const mxnCorto = (n) => { const x = Math.round(n || 0); return x >= 1e6 ? `$${(x / 1e6).toFixed(x >= 1e7 ? 0 : 1).replace(/\.0$/, '')}M` : x >= 1e4 ? `$${Math.round(x / 1e3)}K` : `$${x.toLocaleString('en-US')}`; };
const LOGO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12h4l2-5 4 10 2-5h8" fill="none" stroke="#2fd3c0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// The team's page, redesigned (Dec 2026, Pulso mockups): readable over compact. Full names and questions on their own
// rows, who has it on its own row, buttons as full-width rows, money in K/M. Works without JavaScript except the
// small helpers at the bottom (your name, the update form's choices).
const page = (titulo, body) => new Response(`<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#07161e"><title>${esc(titulo)} · Pulso</title><style>
:root{--bg:#f2f4f5;--card:#fff;--text:#141a1e;--muted:#5d6870;--rule:#e1e6e9;--rule2:#c9d1d6;--soft:#f3f6f7;--accent:#0a6f7c;--ok:#1d7a46;--bad:#b42318;--warn:#a15c07}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.45 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-text-size-adjust:100%}
a{color:var(--accent)}button,input,select,textarea{font:inherit;color:inherit}
header.top{background:#07161e;color:#fff;padding:10px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px}
.marca{display:inline-flex;align-items:center;gap:8px;font-weight:800;font-size:1.05rem}.marca svg{width:26px;height:26px}
.yo{min-height:40px;padding:0 14px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:none;color:#fff;font-weight:650;cursor:pointer;max-width:60%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
main{max-width:760px;margin:0 auto;padding:16px 16px 96px;display:grid;gap:14px}
.cab h1{margin:0;font-size:1.7rem;line-height:1.1;letter-spacing:-.01em}.cab p{margin:4px 0 0;color:var(--muted)}
.nombre-aviso{background:#fff8ec;border:1px solid #f0d9a8;border-radius:14px;padding:12px 14px;display:grid;gap:10px}.nombre-aviso p{margin:0;font-weight:650}
.gente{display:flex;flex-wrap:wrap;gap:8px}.gente button{min-height:44px;padding:0 14px;border-radius:12px;border:1px solid var(--rule2);background:var(--card);font-weight:650;cursor:pointer}
.etapas{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;background:var(--card);border:1px solid var(--rule);border-radius:16px;padding:6px}
.etapas a{display:grid;gap:1px;align-content:start;min-height:76px;padding:10px 8px 12px;border-radius:12px;text-decoration:none;color:var(--text);position:relative}
.etapas a b{font-size:1.5rem;line-height:1.1;font-variant-numeric:tabular-nums}.etapas a span{font-size:.8rem;font-weight:650;line-height:1.2}.etapas a small{font-size:.78rem;color:var(--muted);font-variant-numeric:tabular-nums}
.etapas a::after{content:"";position:absolute;left:8px;right:8px;bottom:5px;height:4px;border-radius:2px;background:var(--rule)}
.etapas a.e-abiertas::after{background:#e8857a}.etapas a.e-contactados::after{background:#0a6f7c}.etapas a.e-propuesta::after{background:#8a5a9c}.etapas a.e-cerradas::after{background:#1d7a46}
.etapas a[aria-current]{background:#07161e;color:#fff}.etapas a[aria-current] small{color:#b8c7ce}
.sec{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:4px 2px 0}.sec h2{margin:0;font-size:1.15rem}.sec h2 b{display:inline-grid;place-items:center;min-width:26px;height:24px;padding:0 7px;margin-left:6px;border-radius:12px;background:var(--bad);color:#fff;font-size:.8rem;vertical-align:2px}
.card{background:var(--card);border:1px solid var(--rule);border-radius:16px;padding:14px;display:grid;gap:8px;scroll-margin-top:12px}
.card.alta{border-left:4px solid var(--bad)}
.n{font-size:1.08rem;font-weight:750;margin:0;overflow-wrap:anywhere}.meta{margin:0;color:var(--muted);font-size:.86rem;overflow-wrap:anywhere}
.v{margin:0;font-size:.86rem;color:var(--muted)}.v b{color:var(--ok);font-size:1.05rem;margin-right:6px;font-variant-numeric:tabular-nums}
.q{margin:0;font-weight:650;font-size:1rem}
.chips{display:flex;flex-wrap:wrap;gap:6px}.chip{font-size:.78rem;font-weight:700;padding:3px 9px;border-radius:999px;background:var(--soft);color:var(--muted)}.chip.rojo{background:#fbe9e7;color:var(--bad)}.chip.ok{background:#e3f1f3;color:var(--accent)}.chip.amb{background:#fff4e0;color:var(--warn)}
.ult{margin:0;font-size:.9rem;color:#3e4a51}.ult small{color:var(--muted)}.hacer b{color:var(--accent)}
details.conv summary{cursor:pointer;color:var(--accent);font-weight:650;font-size:.92rem;min-height:36px;display:flex;align-items:center}.chat{display:grid;gap:6px;margin-top:6px}.chat p{margin:0;padding:8px 10px;border-radius:10px;max-width:92%;white-space:pre-wrap;font-size:.92rem}.chat .u{background:var(--soft);justify-self:start}.chat .t{background:#e9f4f5;justify-self:end}
.pies{display:grid;gap:8px;margin-top:4px;padding-top:12px;border-top:1px solid var(--rule)}
details.dueno>summary{list-style:none;display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:52px;padding:6px 14px;border:1px solid var(--rule2);border-radius:12px;cursor:pointer}
details.dueno>summary::-webkit-details-marker{display:none}details.dueno>summary span{display:grid;line-height:1.2}details.dueno>summary small{font-size:.72rem;font-weight:700;color:var(--muted)}details.dueno>summary b{font-size:.98rem}
details.dueno>summary::after{content:"";width:9px;height:9px;border-right:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:rotate(45deg) translateY(-3px)}details.dueno[open]>summary{border-color:var(--accent)}details.dueno[open]>summary::after{transform:rotate(225deg)}
details.dueno.nadie>summary{border-color:#e9b75f;background:#fff8ec}details.dueno.nadie>summary small{color:var(--warn)}
.lista-g{display:grid;gap:10px;margin-top:8px;padding:10px;border:1px solid var(--rule2);border-radius:14px;background:var(--soft)}.lista-g div{display:grid;gap:4px}.lista-g span{font-size:.72rem;font-weight:750;color:var(--muted);padding:0 4px}
.lista-g button{display:flex;align-items:center;justify-content:space-between;min-height:44px;padding:0 12px;border:1px solid var(--rule);border-radius:10px;background:var(--card);font-weight:600;text-align:left;cursor:pointer}.lista-g button[aria-pressed="true"]{border-color:var(--accent);background:#e3f1f3}.lista-g button[aria-pressed="true"]::after{content:"✓";color:var(--accent);font-weight:800}
/* Contact buttons wrap to a new row instead of squeezing: a long label ("Responder en Instagram") never spills out. */
.acc{display:flex;flex-wrap:wrap;gap:8px}.acc>.b{flex:1 1 150px}
.b{min-height:48px;padding:8px 14px;border-radius:12px;border:1px solid var(--rule2);background:var(--card);color:var(--text);font-weight:650;display:inline-flex;align-items:center;justify-content:center;gap:6px;text-decoration:none;cursor:pointer;text-align:center;line-height:1.2;min-width:0;overflow-wrap:anywhere}
.b.wa{background:#1f9d57;border-color:#1f9d57;color:#fff}.b.ok{background:var(--accent);border-color:var(--accent);color:#fff}
details.act>summary{list-style:none}details.act>summary::-webkit-details-marker{display:none}details.act>summary.b{width:100%;min-height:52px}details.act[open]>summary.b{background:var(--card);color:var(--muted);border-color:var(--rule2)}
.upd{display:grid;gap:12px;margin-top:10px;padding:14px;border:1px solid var(--rule);border-radius:14px;background:var(--soft)}
.campo{display:grid;gap:6px;font-size:.8rem;font-weight:750;color:var(--muted);min-width:0}.campo em{font-style:normal;font-weight:500}
.campo select,.campo input,.campo textarea{width:100%;min-height:48px;border:1px solid var(--rule2);border-radius:12px;padding:0 12px;background:var(--card);color:var(--text);font-size:1rem;font-weight:500}.campo textarea{min-height:84px;padding:10px 12px}
.campo.pasar{display:none}.upd.pasando .campo.pasar{display:grid}.upd .pie .b{width:100%;min-height:52px}.nv{font-size:.8rem;color:var(--muted);font-weight:500}
.agregar{width:100%;min-height:52px}
dialog{border:0;border-radius:18px;padding:16px;width:min(560px,calc(100vw - 24px));max-height:calc(100vh - 32px)}dialog::backdrop{background:rgba(7,22,30,.5)}
.dlg-cab{display:flex;justify-content:space-between;align-items:center;gap:10px}.dlg-cab b{font-size:1.15rem}.x{width:44px;height:44px;border:0;background:none;font-size:1.3rem;cursor:pointer}
form.nueva{display:grid;gap:12px;margin-top:8px}
.ok-msg{margin:0;border-radius:12px;padding:10px 14px;font-weight:650;background:#e7f5ec;color:var(--ok)}.ok-msg.mal{background:#fbe9e7;color:var(--bad)}
.vacio{background:var(--card);border:1px solid var(--rule);border-radius:16px;padding:22px;text-align:center;color:var(--muted)}.vacio b{display:block;color:var(--text);margin-bottom:4px}
.sub{display:flex;flex-wrap:wrap;gap:6px}.sub a{display:inline-flex;gap:6px;align-items:center;min-height:40px;padding:0 14px;border-radius:999px;border:1px solid var(--rule2);background:var(--card);color:var(--text);text-decoration:none;font-weight:650;font-size:.9rem}.sub a[aria-current]{background:#07161e;border-color:#07161e;color:#fff}
.papelera{text-align:center;margin:6px 0}.papelera a{color:var(--muted);font-weight:650}
@media (min-width:720px){.acc>.b{flex:0 0 auto}.b{padding:0 18px}details.act>summary.b{width:auto}.agregar{width:auto;justify-self:start}}
@media (prefers-reduced-motion:no-preference){details[open] .lista-g,details[open] .upd{animation:abre .14s ease-out}@keyframes abre{from{opacity:0;transform:translateY(-4px)}}}
</style></head><body><header class="top"><span class="marca">${LOGO}Pulso</span><button class="yo" type="button" onclick="document.getElementById('nombre').showModal()" id="yo-b">Tu nombre</button></header><main>${body}</main></body></html>`,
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
    // Who has it, from the card's short list: assigned at once, logged with the name on this phone.
    if (f?.get('accion') === 'asignar') {
      const okA = dentro && (await asignar(env, id, String(f.get('asignado') || ''), { por: `${quien || 'Sin nombre'} (liga)`, ahora })) ? 1 : 0;
      const ha = new Headers({ location: `${url.pathname}?${new URLSearchParams({ t: pestana, ok: String(okA) })}#c-${encodeURIComponent(id)}` });
      if (quien) ha.append('set-cookie', `quien=${encodeURIComponent(quien)}; Path=/s/; Max-Age=31536000; Secure; SameSite=Lax`);
      return new Response(null, { status: 303, headers: ha });
    }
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
      FROM conversaciones WHERE (creada >= ? OR estado NOT IN ('ganada', 'perdida', 'resuelto', 'descartado')) AND (seguimiento = 1 OR estado <> '')
      ${areasDe(filtro) ? `AND area IN (${areasDe(filtro).map(() => '?').join(',')})` : ''} AND unida_a = '' ${filtro.canal === 'correo' || filtro.canal === 'manual' ? `AND canal = '${filtro.canal}'` : filtro.canal === 'chat' ? "AND canal NOT IN ('correo','manual')" : ''} ${filtro.prio ? 'AND prioridad = ?' : ''} ${filtro.persona ? 'AND asignado = ?' : ''}
      ORDER BY CASE prioridad WHEN 'alta' THEN 0 WHEN 'media' THEN 1 ELSE 2 END, actualizada DESC`)
    .bind(ahora - 90 * DIA, ...(areasDe(filtro) || []), ...(filtro.prio ? [filtro.prio] : []), ...(filtro.persona ? [filtro.persona] : [])).all()).results;
  const tabDe = (x) => tabDeEstado(x.estado);
  const cuenta = Object.fromEntries([...TABS, ['ignoradas']].map(([k]) => [k, filas.filter((x) => tabDe(x) === k).length]));
  const dineroDe = (k) => filas.filter((x) => tabDe(x) === k && (k !== 'cerradas' || x.estado === 'ganada')).reduce((a, x) => a + (x.valor || 0), 0);
  const lista = filas.filter((x) => tabDe(x) === pestana && (!cierre || x.estado === cierre));
  const yo = (filtro.persona && EQUIPO[filtro.persona]) || nombreDe(request), t = tituloFiltro(filtro), hoyLocal = fechaLocal(ahora), eq = filtro.equipo ? EQUIPOS[filtro.equipo] : null;
  const opciones = (lista, actual) => Object.entries(lista).map(([v, n]) => `<option value="${v}"${v === actual ? ' selected' : ''}>${n}</option>`).join('');
  const selEstado = (actual, tipo = 'venta') => [...ETAPAS[tipo] || ETAPAS.venta, ...(!(ETAPAS[tipo] || ETAPAS.venta).some(([, xs]) => xs.some(([v]) => v === actual)) && actual ? [['Actual', [[actual, ESTADO_TXT[actual] || actual]]]] : [])].map(([g, xs]) => `<optgroup label="${g}">${xs.map(([v, n]) => `<option value="${v}"${v === actual ? ' selected' : ''}>${n.split(':')[0]}</option>`).join('')}</optgroup>`).join('');
  // The people to hand it to: this team first, then everyone else.
  const deEquipo = eq ? eq.gente : [], otros = Object.keys(EQUIPO).filter((k) => !deEquipo.includes(k));
  const grupos = [...(deEquipo.length ? [[eq.nombre, deEquipo]] : []), [deEquipo.length ? 'Otras personas' : 'Equipo', otros]];
  const dias = (ms) => Math.floor((ahora - ms) / DIA);
  // One card per person: who, how they reached us, what they want (in full), the money, what happened last; then who
  // has it, how to reach them, and Actualizar. Every row full width (Eric, 6 Dec 2026: readable over compact).
  const tarjeta = (x) => {
    const tipo = x.tipo || tipoDe(x.area), chat = JSON.parse(x.transcripcion || '[]'), est = x.estado || 'pendiente';
    const abierta = !PIPELINE.has(est) && !CERRADO.has(est), quieto = PIPELINE.has(est) && x.estado_en ? dias(x.estado_en) : 0;
    const chips = [x.prioridad === 'alta' && !CERRADO.has(est) ? '<span class="chip rojo">Urgente</span>' : '', abierta && dias(x.actualizada) >= 1 ? `<span class="chip rojo">Sin respuesta, ${dias(x.actualizada)} ${dias(x.actualizada) === 1 ? 'día' : 'días'}</span>` : '',
      quieto >= 5 ? `<span class="chip amb">Sin movimiento, ${quieto} días</span>` : '', PIPELINE.has(est) || CERRADO.has(est) ? `<span class="chip ok">${esc(etapaTxt(est, tipo))}</span>` : '',
      !filtro.equipo && filtro.area === 'todo' ? `<span class="chip">${esc(AREA_TXT[x.area] || x.area)}</span>` : ''].filter(Boolean).join('');
    const quienV = String(x.valor_base || '').startsWith('Puesto por') ? x.valor_base : 'Estimado por Claude';
    const ult = x.estado_en && (x.atiende || x.nota) ? `<p class="ult">${x.nota ? `“${esc(x.nota)}”` : `<b>${esc(etapaTxt(est, tipo))}</b>`} <small>${x.atiende ? `${esc(x.atiende)}, ` : ''}${cuando(x.estado_en)}</small></p>`
      : x.motivo && abierta ? `<p class="ult hacer"><b>Qué hacer:</b> ${esc(x.motivo)}</p>` : '';
    const dueno = CERRADO.has(est) ? '' : `<details class="dueno${x.asignado ? '' : ' nadie'}"><summary><span><small>${x.asignado ? 'La tiene' : 'Sin asignar'}</small><b>${x.asignado ? esc(EQUIPO[x.asignado] || x.asignado) : 'Elegir quién'}</b></span></summary>
      <form method="post" class="lista-g"><input type="hidden" name="accion" value="asignar"><input type="hidden" name="id" value="${esc(x.id)}"><input type="hidden" name="quien" value="${esc(yo)}" class="q-n">
        ${grupos.filter(([, g]) => g.length).map(([n, g]) => `<div><span>${esc(n)}</span>${g.map((k) => `<button name="asignado" value="${k}" aria-pressed="${k === x.asignado}">${esc(EQUIPO[k])}</button>`).join('')}</div>`).join('')}
        ${x.asignado ? '<div><button name="asignado" value="">Quitar: sin asignar</button></div>' : ''}</form></details>`;
    const contacto = CERRADO.has(est) ? '' : contactos(x);
    return `<article class="card ${esc(x.prioridad)} ${esc(est)}" id="c-${esc(x.id)}">
      <p class="n">${esc(nombrePropio(x.nombre) || 'Sin nombre')}</p>
      <p class="meta">${x.canal === 'correo' ? 'Correo' : esc(FUENTE_TXT[x.fuente] || x.fuente || '')} · ${cuando(x.actualizada)}${x.contacto ? ` · ${esc(x.contacto)}` : ''}</p>
      <p class="q">${esc(x.pregunta || 'Conversación')}</p>
      ${x.valor ? `<p class="v"><b>${mxnCorto(x.valor)}</b>${esc(quienV)}</p>` : ''}
      ${chips ? `<div class="chips">${chips}</div>` : ''}${ult}
      ${chat.length ? `<details class="conv"><summary>Ver la conversación (${chat.length} mensajes)</summary><div class="chat">${chat.map((m) => `<p class="${m.r === 'u' ? 'u' : 't'}">${esc(m.t)}</p>`).join('')}</div></details>` : ''}
      <div class="pies">${dueno}${contacto ? `<div class="acc">${contacto}</div>` : ''}
      <details class="act"><summary class="b ok">Actualizar</summary>
      <form method="post" class="upd"><input type="hidden" name="id" value="${esc(x.id)}"><input type="hidden" name="quien" value="${esc(yo)}" class="q-n"><input type="hidden" name="antes" value="${esc(est)}">
        <label class="campo">Estado<select name="estado">${selEstado(est, tipo)}</select></label>
        <label class="campo pasar">Pasar a<select name="pasar_a"><option value="">¿A quién?</option>${Object.entries(EQUIPO).filter(([k]) => k !== x.asignado).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</select></label>
        <label class="campo">¿Qué pasó? <em>obligatorio si cambias el estado o la pasas</em><textarea name="nota" maxlength="500" placeholder="Ej.: Le mandé la cotización, contesta el lunes"></textarea></label>
        <label class="campo">¿Cuándo pasó?<input type="date" name="fecha" value="${hoyLocal}" max="${hoyLocal}"></label>
        <label class="campo">Valor en pesos<input name="valor" inputmode="numeric" value="${x.valor ?? ''}"></label>
        ${x.valor != null ? `<small class="nv">${esc(quienV)}${quienV === 'Estimado por Claude' && x.valor_base ? `: ${esc(x.valor_base)}` : ''}. Cámbialo si sabes más.</small>` : ''}
        <label class="campo">Tipo<select name="tipo">${opciones(TIPO_TXT, tipo)}</select></label>
        <label class="campo">Prioridad<select name="prioridad">${opciones(PRIO_TXT, x.prioridad || 'media')}</select></label>
        <div class="pie"><button class="b ok">Guardar</button></div></form></details></div>
    </article>`;
  };
  const ok = url.searchParams.get('ok'), liga = (k) => `${url.pathname}?t=${k}`;
  const titulos = { abiertas: 'Nadie les ha contestado', contactados: 'En contacto', propuesta: 'Propuesta enviada', cerradas: 'Cerradas', ignoradas: 'Papelera' };
  const vacio = { abiertas: '<b>Nadie esperando respuesta.</b>Todo lo nuevo ya tiene contestación.', contactados: '<b>Nada en contacto.</b>Lo que contactes aparece aquí hasta mandar propuesta o cerrarlo.', propuesta: '<b>Ninguna propuesta pendiente.</b>Cuando mandes una cotización, muévela aquí.', cerradas: '<b>Nada cerrado todavía.</b>Aquí se ven las ganadas, las perdidas y las que solo pedían información.', ignoradas: '<b>La papelera está vacía.</b>' }[pestana];
  const gente = eq ? eq.gente : [];
  return page(t, `<section class="cab"><h1>${esc(t)}</h1><p>${eq ? (eq.gente.length ? esc(eq.gente.map((k) => EQUIPO[k]).join(' y ')) : 'Nadie tiene este equipo todavía') : 'Conversaciones que necesitan a una persona'}</p></section>
    ${yo ? '' : `<section class="nombre-aviso"><p>¿Quién eres? Así queda tu nombre en cada cambio.</p><div class="gente">${(gente.length ? gente : Object.keys(EQUIPO)).map((k) => `<button type="button" data-soy="${esc(EQUIPO[k])}">${esc(EQUIPO[k])}</button>`).join('')}<button type="button" onclick="document.getElementById('nombre').showModal()">Otra persona</button></div></section>`}
    ${ok === '1' ? '<p class="ok-msg">Listo, quedó guardado.</p>' : ok === '2' ? '<p class="ok-msg mal">Escribe en pocas palabras qué pasó antes de cambiar el estado.</p>' : ok === '3' ? '<p class="ok-msg mal">Para pasarla, elige a otra persona y escribe por qué.</p>' : ok === '0' ? '<p class="ok-msg mal">No se pudo guardar. Intenta de nuevo.</p>' : ''}
    <nav class="etapas" aria-label="Etapas">${TABS.map(([k, n]) => `<a class="e-${k}" href="${liga(k)}"${k === pestana ? ' aria-current="page"' : ''}><b>${cuenta[k]}</b><span>${n}</span><small>${dineroDe(k) ? mxnCorto(dineroDe(k)) : k === 'cerradas' ? 'ganado: –' : '–'}</small></a>`).join('')}</nav>
    <button type="button" class="b agregar" onclick="document.getElementById('nueva').showModal()">+ Agregar un cliente</button>
    <div class="sec"><h2>${titulos[pestana]}${pestana === 'abiertas' && lista.length ? `<b>${lista.length}</b>` : ''}</h2></div>
    ${pestana === 'cerradas' ? `<nav class="sub">${CIERRES.map(([k, n]) => `<a href="${liga('cerradas')}${k ? `&c=${k}` : ''}"${k === cierre ? ' aria-current="page"' : ''}>${n} ${k ? filas.filter((x) => x.estado === k).length : cuenta.cerradas}</a>`).join('')}</nav>` : ''}
    ${lista.length ? lista.map(tarjeta).join('') : `<div class="vacio">${vacio}</div>`}
    ${pestana !== 'ignoradas' && cuenta.ignoradas ? `<p class="papelera"><a href="${liga('ignoradas')}">Papelera (${cuenta.ignoradas})</a></p>` : pestana === 'ignoradas' ? `<p class="papelera"><a href="${liga('abiertas')}">Volver</a></p>` : ''}
    <dialog id="nueva"><div class="dlg-cab"><b>Agregar un cliente</b><button type="button" class="x" aria-label="Cerrar" onclick="this.closest('dialog').close()">✕</button></div><p class="nv">Para lo que llegó por WhatsApp, teléfono o en persona.</p>
      <form method="post" class="nueva"><input type="hidden" name="accion" value="nueva"><input type="hidden" name="quien" value="${esc(yo)}" class="q-n">
      <label class="campo">Nombre<input name="nombre" required maxlength="80"></label><label class="campo">Teléfono o correo<input name="contacto" maxlength="120"></label>
      <label class="campo">Qué quiere<input name="pregunta" required maxlength="240" placeholder="Ej. Boda de 150 en abril"></label>
      ${filtro.equipo ? (eq.areas.length > 1 ? `<label class="campo">Tema<select name="area">${opciones(Object.fromEntries(eq.areas.map((a) => [a, AREA_TXT[a]])), eq.areas[0])}</select></label>` : '') : filtro.area === 'todo' ? `<label class="campo">Tema<select name="area">${opciones(Object.fromEntries(AREAS.map((a) => [a, AREA_TXT[a]])), 'eventos')}</select></label>` : ''}
      <label class="campo">Estado<select name="estado">${selEstado('contactado', 'venta')}</select></label><label class="campo">Valor en pesos<input name="valor" inputmode="numeric" placeholder="Opcional"></label>
      <label class="campo">¿Qué pasó?<textarea name="nota" maxlength="500" placeholder="Ej.: Me escribió por WhatsApp, le mandé el paquete de bodas"></textarea></label>
      <button class="b ok">Agregar</button></form></dialog>
    <dialog id="nombre"><div class="dlg-cab"><b>Tu nombre</b><button type="button" class="x" aria-label="Cerrar" onclick="this.closest('dialog').close()">✕</button></div>
      <form class="nueva" onsubmit="event.preventDefault();soy(this.n.value)"><label class="campo">Así queda en cada cambio que hagas<input name="n" list="equipo" value="${esc(yo)}" autocomplete="name" maxlength="60" required></label><datalist id="equipo">${Object.values(EQUIPO).map((n) => `<option value="${esc(n)}">`).join('')}</datalist><button class="b ok">Guardar</button></form></dialog>
    <script>const ET=${JSON.stringify(ETAPAS)};const YO=${JSON.stringify(yo)};
    function soy(n){n=String(n||'').trim();if(!n)return;document.cookie='quien='+encodeURIComponent(n)+'; path=/s/; max-age=31536000; secure; samesite=lax';location.reload();}
    document.querySelectorAll('[data-soy]').forEach(b=>b.addEventListener('click',()=>soy(b.dataset.soy)));
    const yb=document.getElementById('yo-b');if(YO)yb.textContent=YO;
    document.addEventListener('change',e=>{const t=e.target;if(!t.form)return;if(t.name==='estado')t.form.classList.toggle('pasando',t.value==='pasar');if(t.name!=='tipo')return;const s=t.form.estado,v=s.value;s.innerHTML=ET[t.value].map(([g,xs])=>'<optgroup label="'+g+'">'+xs.map(([k,n])=>'<option value="'+k+'"'+(k===v?' selected':'')+'>'+n.split(':')[0]+'</option>').join('')+'</optgroup>').join('');});
    document.addEventListener('submit',e=>{if(!YO&&!e.target.closest('#nombre')){e.preventDefault();document.getElementById('nombre').showModal();return;}
      const fm=e.target;if(!fm.classList.contains('upd'))return;const s=fm.estado,n=fm.nota,antes=fm.antes.value;if(s.value==='pasar'&&!fm.pasar_a.value){e.preventDefault();fm.pasar_a.focus();return;}if((s.value!==antes&&s.value!=='pendiente'||s.value==='pasar')&&n.value.trim().length<5){e.preventDefault();n.focus();n.placeholder='Escribe qué pasó: es obligatorio al cambiar el estado';n.style.borderColor='#b42318';}});
    // On a computer, email opens a Gmail draft instead of the mail app.
    if(matchMedia('(min-width: 900px) and (pointer: fine)').matches)document.querySelectorAll('a[href^="mailto:"]').forEach(a=>{const u=new URL(a.href.replace(/^mailto:/,'http://x/?to=').replace('?subject','&su'));a.href='https://mail.google.com/mail/?view=cm&fs=1&to='+encodeURIComponent(u.searchParams.get('to')||'')+'&su='+encodeURIComponent(u.searchParams.get('su')||'');a.target='_blank';a.rel='noopener';});
    // One owner list open at a time.
    document.addEventListener('toggle',e=>{if(e.target.matches?.('details.dueno[open]'))document.querySelectorAll('details.dueno[open]').forEach(d=>{if(d!==e.target)d.open=false;});},true);</script>`);
}

// ---------- The list in the new design (Eric, 16 Dec 2026: "the new design ... rolled out to the whole app") ----------
// The same link opens Pulso's own page (public/index.html and its scripts), set to this link's list: the Mensajes page
// with the list, the conversation card, Claude's reply and sending by email, limited to what the link opens. It reads
// and writes through /s/<token>/api/..., which answer only for conversations inside the link's filter, and every change
// carries the name the person picked on this phone. The page before stays at /s/<token>/antes.
//   listaApp(request, env, token, resto, ahora)
const dentroDe = (filtro, f) => !!f && (!areasDe(filtro) || areasDe(filtro).includes(f.area)) && (!filtro.canal || (filtro.canal === 'correo') === (f.canal === 'correo')) && (!filtro.persona || f.asignado === filtro.persona);
const jsonR = (x, status = 200) => new Response(JSON.stringify(x), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const masDiasL = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * DIA).toISOString().slice(0, 10);
/** A week with no reservations: the page's top bar is drawn from one, and a link opens no reservations. */
function semanaVacia(ahora) {
  const hoy = fechaLocal(ahora), w = (new Date(`${hoy}T12:00:00Z`).getUTCDay() + 6) % 7, desde = masDiasL(hoy, -w);
  return { hoy, desde, hasta: masDiasL(desde, 6), anterior: masDiasL(desde, -7), siguiente: masDiasL(desde, 7), feedDesde: hoy, fresco: { reservas: ahora, huespedes: true, errorHuespedes: '' }, sinTelefono: 0,
    dias: [0, 1, 2, 3, 4, 5, 6].map((k) => { const fecha = masDiasL(desde, k); return { fecha, hoy: fecha === hoy, pasado: fecha < hoy, abierto: k >= 2, totales: { reservas: 0, personas: 0, canceladas: 0, noLlegaron: 0, porLlegar: 0, llegaron: 0 }, reservas: [] }; }) };
}
/** Who the link is for and what it is called, for the page. */
export function datosDeLista(filtro, token, ahora) {
  const gente = filtro.persona ? [filtro.persona] : filtro.equipo ? EQUIPOS[filtro.equipo].gente : [...new Set(Object.values(EQUIPOS).filter((e) => !areasDe(filtro) || e.areas.some((a) => areasDe(filtro).includes(a))).flatMap((e) => e.gente))];
  const exp = parseInt(String(token).split('.')[1] ?? '', 36) * 1000;   // signed in there is no token, and no expiry
  return { titulo: filtro.persona ? `Lista de ${EQUIPO[filtro.persona]}` : tituloFiltro(filtro), equipo: filtro.equipo || '', persona: filtro.persona || '', gente: gente.filter((k) => k !== 'eric').map((k) => EQUIPO[k]), vence: exp ? fechaLocal(exp) : '', mes: !!filtro.persona && !filtro.equipo && filtro.persona in CON_KPIS };
}
export async function listaApp(request, env, token, resto, ahora, sesion = null) {
  const filtro = sesion ? sesion.filtro : await leerLista(env, token, ahora), url = new URL(request.url), M = request.method;
  // The page before the redesign is retired: a GET goes to the new list; a POST from an old open tab still saves.
  if (resto === 'antes') return M === 'POST' && !sesion ? listaPublica(request, env, token, ahora) : new Response(null, { status: 302, headers: { location: './' } });
  // the person's month (mes.html, src/kpis.js): only from a link that is exactly that person's list, never a team's
  const persona = filtro && filtro.persona && !filtro.equipo && filtro.persona in CON_KPIS ? filtro.persona : '';
  if (resto === 'mes' && !persona) return new Response(null, { status: 302, headers: { location: './' } });
  if (!resto.startsWith('api/')) {
    if (resto) return env.ASSETS.fetch(new Request(new URL(`/${resto}${url.search}`, url), request));               // the page's scripts, styles and fonts
    if (!filtro) return listaPublica(request, env, token, ahora);                                                    // "Esta liga ya no sirve"
    const base = await env.ASSETS.fetch(new Request(new URL('/index.html', url))), html = await base.text();
    const datos = JSON.stringify({ ...datosDeLista(filtro, token, ahora), ...(sesion ? { yo: sesion.nombre, otra: sesion.otra } : {}) }).replace(/</g, '\\u003c');
    // the list's page: no service worker (it would take the page over at this address), and the list's own data
    const pagina = html.replace(/<script>if \('serviceWorker'[^<]*<\/script>/, '').replace('<script type="module" src="n/app.js"></script>', `<script>window.PULSO_LISTA = ${datos};</script>\n<script type="module" src="n/app.js"></script>${sesion ? '\n<script type="module" src="ev-nav.js"></script>' : ''}`);
    return new Response(pagina, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer' } });
  }
  if (!filtro) return jsonR({ error: 'Esta liga ya no sirve. Pídele una nueva a quien te la mandó.' }, 410);
  const p = resto.slice(4), yo = { nombre: '', email: '', rol: 'Lista', ventas: true, gerencia: false, admin: false, lista: true };
  if (p === 'kpis' || p.startsWith('kpis/')) {
    if (!persona) return jsonR({ error: 'No existe' }, 404);
    const r = await apiKpis(env, { metodo: M, ruta: `/${p}`, url, cuerpo: M === 'POST' ? await request.json().catch(() => ({})) : {}, quien: sesion ? sesion.kpis : { persona }, ahora });
    return jsonR(r.cuerpo, r.status || 200);
  }
  if (M === 'GET' && p === 'semana') return jsonR({ ...semanaVacia(ahora), yo });
  if (M === 'GET' && p === 'conversaciones') {
    const dias = [7, 30, 90].includes(Number(url.searchParams.get('dias'))) ? Number(url.searchParams.get('dias')) : 30, r = await reporte(env, dias, ahora, { dentro: (f) => dentroDe(filtro, f) });
    const seg = (r.seguimiento || []).filter((x) => dentroDe(filtro, x)), cer = (r.cerradas || []).filter((x) => dentroDe(filtro, x)), valor = (xs) => xs.reduce((a, x) => a + (x.valor || 0), 0);
    const ganadas = cer.filter((x) => x.estado === 'ganada'), perdidas = cer.filter((x) => x.estado === 'perdida');
    return jsonR({ ...r, seguimiento: seg, cerradas: cer, conversaciones: [], semanas: [], areas: [], temas: [], fuentes: [], tendencia: [], arreglos: [],
      resumen: { ...r.resumen, calificadas: 0, titoSolo: 0, ganadas: ganadas.length, perdidas: perdidas.length, valor: { ...r.resumen.valor, ganado: valor(ganadas), perdido: valor(perdidas) } }, lista: datosDeLista(filtro, token, ahora), yo });
  }
  // a conversation, and every change to one: only inside the link's filter
  const id = M === 'GET' ? String(url.searchParams.get('id') || '') : null, b = M === 'POST' ? await request.json().catch(() => ({})) : {};
  const fila = await env.DB.prepare('SELECT area, canal, asignado FROM conversaciones WHERE id=?').bind(id ?? String(b.id || '')).first();
  if (!dentroDe(filtro, fila)) return jsonR({ error: 'Esta conversación no está en esta lista.' }, 404);
  if (M === 'GET' && p === 'conversacion') return jsonR(await detalle(env, id));
  const quien = sesion ? sesion.nombre : String(b.quien || '').trim().slice(0, 60), cId = String(b.id || '');
  if (!quien) return jsonR({ error: 'Elige quién eres arriba: así queda tu nombre en cada cambio.' }, 400);
  const firma = sesion ? quien : `${quien} (liga)`;
  if (M === 'POST' && p === 'conversacion/estado') {
    const nota = typeof b.nota === 'string' ? b.nota : null;
    if (b.estado && b.estado !== 'pendiente' && !notaValida(nota)) return jsonR({ error: 'Escribe en pocas palabras qué pasó (por ejemplo: "Le mandé la cotización, contesta el lunes").' }, 400);
    return (await marcarEstado(env, cId, { estado: String(b.estado ?? ''), nota, quien: firma }, ahora)) ? jsonR({ ok: true }) : jsonR({ error: 'No existe esa conversación' }, 404);
  }
  if (M === 'POST' && p === 'conversacion/asignado') {
    if (b.nota) return (await pasarA(env, cId, String(b.asignado || ''), { nota: String(b.nota), quien: firma }, ahora)) ? jsonR({ ok: true }) : jsonR({ error: 'Elige a quién se la pasas y escribe por qué.' }, 400);
    return (await asignar(env, cId, String(b.asignado ?? ''), { por: firma, ahora })) ? jsonR({ ok: true }) : jsonR({ error: 'Persona inválida' }, 400);
  }
  if (M === 'POST' && p === 'conversacion/valor') return (await fijarValor(env, cId, b.valor, firma)) ? jsonR({ ok: true }) : jsonR({ error: 'Valor inválido' }, 400);
  if (M === 'POST' && p === 'conversacion/borrador') {
    if (typeof b.texto === 'string') return (await guardarBorrador(env, cId, b.texto, ahora)) ? jsonR({ ok: true }) : jsonR({ error: 'No existe esa conversación' }, 404);
    try { const t = await borradorConversacion(env, cId, ahora, fetch, String(b.nota || '')); return t ? jsonR({ ok: true, borrador: t }) : jsonR({ error: 'No se pudo escribir la respuesta. Intenta de nuevo.' }, 502); }
    catch (e) { return jsonR({ error: `No se pudo escribir la respuesta: ${String(e.message || e).slice(0, 80)}` }, 502); }
  }
  if (M === 'POST' && p === 'conversacion/enviar') {
    try { const r = await enviarCorreo(env, cId, b.texto, quien, ahora); return r.ok ? jsonR(r) : jsonR({ error: r.error }, 400); }
    catch (e) { return jsonR({ error: `No se pudo mandar: ${String(e.message || e).slice(0, 100)}` }, 502); }
  }
  if (M === 'POST' && p === 'conversacion/enviar-meta') {
    try { const r = await enviarMeta(env, cId, b.texto, quien, ahora); return r.ok ? jsonR(r) : jsonR({ error: r.error }, 400); }
    catch (e) { return jsonR({ error: `No se pudo mandar: ${String(e.message || e).slice(0, 100)}` }, 502); }
  }
  return jsonR({ error: 'No existe' }, 404);
}
