// Velada's own address behind the Hub's Google sign-in (Eric, 24 Dec 2026: "I thought it was behind the Google sign in.
// If it's not, do it"). velada.dosbuhos.com has no sign-in of its own: a visit with no session goes to
// apps.dosbuhos.com/cotizador/, where the Hub signs the person in and checks who has the app; this Worker, reached
// through the Hub, sends them back with a one-minute pass, and the pass becomes a session cookie for this address.
//   rol 'todo'  Eric and Melanie (Hub admin, or role admin on the app)
//   rol 'venta' anyone else the Hub lets in: the salesperson's version
const enc = new TextEncoder(), DIAS = 2;   // short, so taking someone's access away in the Hub takes effect; renewing it is a silent round trip
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const de64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
async function mac(env, texto) {
  const key = await crypto.subtle.importKey('raw', enc.encode(`velada:${env.HUB_SECRET}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', key, enc.encode(texto)));
}
/** A signed pass ('p', one minute) or session ('s', DIAS days). The kind is signed, so one never passes for the other. */
export async function firmar(env, tipo, u, ahora = Date.now()) {
  if (!env.HUB_SECRET) return '';
  const cuerpo = b64u(enc.encode(JSON.stringify({ t: tipo, email: u.email, name: u.name, rol: u.rol, x: ahora + (tipo === 'p' ? 60_000 : DIAS * 864e5) })));
  return `${cuerpo}.${await mac(env, cuerpo)}`;
}
export async function leer(env, tipo, token, ahora = Date.now()) {
  const [cuerpo, firma] = String(token || '').split('.'); if (!cuerpo || !firma || !env.HUB_SECRET) return null;
  if (await mac(env, cuerpo) !== firma) return null;
  try { const o = JSON.parse(de64(cuerpo)); return o.t === tipo && o.x > ahora && o.email && (o.rol === 'todo' || o.rol === 'venta') ? { email: o.email, name: o.name, rol: o.rol } : null; } catch { return null; }
}
/** Full access only when the Hub says admin; everything else is the salesperson's version. */
export const rolDe = (who) => (who.hubAdmin === true || who.role === 'admin' ? 'todo' : 'venta');
/** Only a path of this address: never another site. */
export const rutaSana = (p) => (/^\/(?![\/\\])[^\\\x00-\x1f]*$/.test(String(p || '')) ? String(p) : '/');
export const cookieDe = (request) => (request.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith('vs='))?.slice(3) || '';
export const galleta = (v, segundos = DIAS * 86400) => `vs=${v}; Path=/; Max-Age=${segundos}; HttpOnly; Secure; SameSite=Lax`;
/** Open without a session: what the login page, the staff's rules and the guide need. Nothing with a price or a cost. */
export const ABIERTO = /^\/(fonts\/|img\/|icons\/|manifest\.webmanifest$|sw\.js$|favicon|equipo$|api\/equipo$|robots\.txt$)/;
/** The rules file for a page with no full session: the same code with only the defaults a client or the staff may know.
 *  The pay engine and the margin go with the numbers. */
const VISIBLES = ['propina', 'puntos', 'equipo', 'meseros', 'topeExtra', 'extraDesde', 'montajeAntes', 'montajeDespues', 'garantiaHora', 'linoHora', 'stdMesero', 'stdBarra', 'maxMesero', 'maxBarra', 'maxJefe', 'turnoMinimo', 'jefeDesde', 'linoNombre',
  'sobremesaHoras', 'sobremesaCopa', 'mobiliarioMax', 'deposito', 'minimo', 'minimoPax', 'minimoHoraExtra', 'paxNocheMin', 'menus'];
export function reglasLimpias(texto, DEFAULTS) {
  const d = {}; for (const k of VISIBLES) if (DEFAULTS[k] !== undefined) d[k] = DEFAULTS[k];
  d.tarde = { ...DEFAULTS.tarde }; delete d.tarde.equipo; d.bandas = DEFAULTS.bandas;
  const corta = (s, a, b, por) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`reglas.js: ${a}`); return s.slice(0, i) + por + s.slice(j); };
  let s = corta(texto, '  const DEFAULTS = {', '  const ROL = {', `  const DEFAULTS = ${JSON.stringify(d)};\n`);
  s = corta(s, '  function plantilla(', '  function menuParse(', '  const plantilla = null, pagos = null, linea_ = null;\n');
  return s.slice(s.indexOf('(function (root)')).replace(/^\s*\/\/.*\n/gm, '');
}
