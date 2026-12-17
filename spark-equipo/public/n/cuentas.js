// Cuentas on real data, in the shape the kit's screens take (kit/fv.js: seguimiento_tel, ficha_tel, seguimiento_comp).
// An account is a row of the follow-up list (the CRM), joined with its Zoho client when it has one (seguimiento.cliente,
// set by the worker), its line of the directory, its orders, its balance and its place in a promotion. Pure; what a person
// typed is escaped here. Money of one client is what Zoho invoices (with taxes), as on today's "Cómo va cada una".
import { esc, dias, masDias, plural, corta, MES, DIA, utc, fechaCorta, buzon, quien, cuando, primerTel, hiloCuenta } from './vivo.js';
import { GENTE, CASA, peso, sumar, pc, porConciliar, noEsCliente } from './num.js';

export const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
const dm = (d) => `${+d.slice(8, 10)} ${MES[+d.slice(5, 7) - 1].slice(0, 3)}`, enc = encodeURIComponent, may = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const MEDIO = { presencial: 'Visita', llamada: 'Llamada', whatsapp: 'WhatsApp', correo: 'Correo', videollamada: 'Videollamada', meet: 'Videollamada' };
const medioDe = (c) => MEDIO[String(c.medio || '').toLowerCase()] || c.actividad || 'Contacto';
const etapaDe = (e) => { const t = String(e || '').trim().toLowerCase(); return t ? may(t === 'proceso' ? 'en proceso' : t) : ''; };

// What is looked up over and over about the accounts, built once for each model.
const INDICES = new WeakMap();
function indice(D) {
  if (INDICES.has(D)) return INDICES.get(D);
  const hoy = D.hoy, cli = new Map((D.clientes || []).map((c) => [c.cliente, c])), dir = new Map(), con = new Map(), ord = new Map(), fac = new Map(), toca = new Set(), bono = new Map(), copa = new Map(), enc_ = new Map(), app = new Map();
  for (const d of D.directorio || []) { if (!dir.has(norm(d.nombre))) dir.set(norm(d.nombre), d); }
  for (const c of D.cuentas || []) app.set(norm(c.nombre), c);
  for (const c of D.contactos || []) { const k = `${c.persona}|${norm(c.cuenta)}`; if (!con.has(k)) con.set(k, []); con.get(k).push(c); }
  for (const L of con.values()) L.sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0));
  for (const o of D.ordenes || []) { if (!ord.has(o.cliente)) ord.set(o.cliente, []); ord.get(o.cliente).push(o); }
  for (const L of ord.values()) L.sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
  for (const f of (D.cobranza || {}).facturas || []) if (f.saldo > 0 && !porConciliar(f)) { if (!fac.has(f.cliente)) fac.set(f.cliente, []); fac.get(f.cliente).push(f); }
  for (const p of D.pedidos || []) for (const c of p.ya_les_tocaba || []) toca.add(c.cliente);
  for (const p of D.promociones || []) { if ((p.fin && p.fin < hoy) || (p.inicio && p.inicio > hoy)) continue; for (const a of p.avance || []) if (!bono.has(norm(a.cuenta))) bono.set(norm(a.cuenta), { ...a, promo: p.nombre }); }
  for (const c of D.copeo || []) copa.set(`${c.persona}|${norm(c.cuenta)}`, c);
  for (const e of D.encuestas || []) { const k = norm(e.cliente); if (!enc_.has(k)) enc_.set(k, []); enc_.get(k).push(e); }
  const cuenta = new Map(), unica = new Map();      // a row by its key; and how many people carry an account of that name
  for (const s of D.seguimiento || []) unica.set(norm(s.cuenta), (unica.get(norm(s.cuenta)) || 0) + 1);
  // What has no row in the CRM is an account all the same, with nothing registered yet: the main clients (cobertura) that
  // buy, and every line of the directory (a Zoho client nobody has written about, a prospect typed in Spark, an account in the United States).
  const conFila = new Set((D.seguimiento || []).map((s) => s.cliente).filter(Boolean)), nombres = new Set((D.seguimiento || []).map((s) => norm(s.cuenta)));
  const sint = (o) => ({ ultimo_contacto: null, dias_sin_contacto: null, estado: 'sin fecha', dias_vencido: 0, proximo: null, etapa: '', ultima_nota: '', sugerencia: '', pausa: '', sinCRM: true, ...o });
  const extra = (D.cobertura || []).filter((c) => !conFila.has(c.cliente)).map((c) => sint({ cuenta: c.cliente, cliente: c.cliente, persona: c.vendedor, ultimo_contacto: c.ultimo_contacto || null, dias_sin_contacto: c.dias == null ? null : c.dias, ultima_nota: c.ultima_nota || '' }));
  const ya = new Set(extra.map((s) => norm(s.cuenta)));
  for (const d of D.directorio || []) { if (nombres.has(norm(d.nombre)) || conFila.has(d.nombre) || ya.has(norm(d.nombre))) continue;
    extra.push(sint({ cuenta: d.nombre, cliente: cli.has(d.nombre) ? d.nombre : '', persona: d.vendedor || '', ultimo_contacto: d.ultimo_contacto || null, dias_sin_contacto: d.ultimo_contacto ? dias(d.ultimo_contacto, hoy) : null, pausa: d.pausa || '', fuera: d.pais !== 'México' })); }
  const I = { cli, dir, con, ord, fac, toca, bono, copa, enc: enc_, app, cuenta, unica, extra };
  INDICES.set(D, I); return I;
}
/** The key of an account in a route: its name, with who carries it in front when two people carry one of that name. */
export const claveDe = (D, s) => (indice(D).unica.get(norm(s.cuenta)) > 1 ? `${s.persona}~${s.cuenta}` : s.cuenta);
/** The follow-up row a key names, among the accounts this person may see. */
// What the oldest unpaid invoice says: overdue by n days, or not due yet (Cobranza's dias is negative until it is due).
const venceDice = (n) => (n > 0 ? `la más vieja, vencida hace ${n} ${n === 1 ? 'día' : 'días'}` : n === 0 ? 'la más vieja vence hoy' : `nada vencido; la próxima vence en ${-n} ${n === -1 ? 'día' : 'días'}`);
export function cuentaDe(D, clave) {
  const [a, b] = String(clave || '').includes('~') ? String(clave).split('~') : ['', clave], k = norm(b), yo = D.yo;
  const es = (s) => norm(s.cuenta) === k && (!a || s.persona === a) && (yo.admin || s.persona === yo.persona || (s.sinCRM && !s.persona));      // a prospect nobody carries yet is open to all
  return (D.seguimiento || []).find(es) || indice(D).extra.find(es) || null;
}
/** Where else a contact lands: the rep's tab of the CRM sheet in Drive. The house account has none. ya: it was just saved. */
export const enHoja = (D, persona, ya) => (!GENTE.includes(persona) ? '' : `También ${ya ? 'quedó' : 'queda'} en ${D.yo.admin ? `la hoja de Drive de ${esc(persona)}` : 'tu hoja de Drive'}.`);
const puede = (D, p) => !!D.yo.admin || D.yo.persona === p || !p, deQuien = (p) => (p === CASA ? 'Tito · casa' : p);      // the house account goes by this name on the screens

// The order an account is likely to place next: about how much (its average order of the last twelve months) and about when
// (its last order plus its rhythm). Nothing when it has not bought or has no rhythm yet.
export function proximoPedido(D, s) {
  const I = indice(D), c = I.cli.get(s.cliente), O = (I.ord.get(s.cliente) || []), hoy = D.hoy;
  if (!c) return { v: 0, cuando: s.persona === 'Daniel' ? 'por distribuidor' : 'aún no compra', tono: '', fecha: '' };
  const en12 = O.filter((o) => dias(o.fecha, hoy) <= 365 && o.total > 0), prom = en12.length ? Math.round(sumar(en12, (o) => o.total) / en12.length / 100) * 100 : 0, ult = O[0] ? O[0].fecha : c.ultima_factura;
  if (!c.cada_dias || !ult) return { v: prom, cuando: c.ritmo === 'Inactivo' ? 'inactivo' : 'sin ritmo todavía', tono: '', fecha: '' };
  const f = masDias(ult, c.cada_dias), tarde = c.ritmo === 'Ya le tocaba' || f < hoy;
  return { v: prom, cuando: tarde ? 'ya le tocaba' : `hacia el ${dm(f)}`, tono: tarde ? 'a' : '', fecha: f, cada: c.cada_dias };
}

// Of the follow-ups that fell due in a month, how many were made by their date: the next contact with that account came on
// or before the day that had been set. null when none fell due.
export function aTiempo(D, P, mes) {
  const I = indice(D), hoy = D.hoy; let n = 0, ok = 0;
  for (const p of P) for (const [k, L] of I.con) { if (!k.startsWith(`${p}|`)) continue;
    for (let i = L.length - 1; i >= 0; i--) { const c = L[i]; if (!/^\d{4}-\d\d-\d\d$/.test(c.proximo || '') || c.proximo.slice(0, 7) !== mes || c.proximo >= hoy || c.proximo < c.fecha) continue;
      const sig = L.slice(0, i).reverse().find((x) => x.fecha > c.fecha); n++; if (sig && sig.fecha <= c.proximo) ok++; } }
  return n ? Math.round(ok / n * 100) : null;
}
const mesAntes = (m) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 2, 1)).toISOString().slice(0, 7), Mes = (m) => MES[+m.slice(5, 7) - 1];

// The accounts of one list, in its order. P: whose.
const ORDEN = { vencida: 0, 'sin fecha': 1, 'al día': 2 };
export function lista(D, P, filtro) {
  const S = (D.seguimiento || []).filter((s) => P.includes(s.persona) && s.estado !== 'cerrada');
  if (filtro === 'Vencidas') return S.filter((s) => s.estado === 'vencida').sort((a, b) => b.dias_vencido - a.dias_vencido);
  if (filtro === 'Al día') return S.filter((s) => s.estado === 'al día').sort((a, b) => (a.proximo < b.proximo ? -1 : a.proximo > b.proximo ? 1 : 0));
  if (filtro === 'Sin fecha') return S.filter((s) => s.estado === 'sin fecha').sort((a, b) => b.dias_sin_contacto - a.dias_sin_contacto);
  if (filtro === 'Principales') { const T = (D.seguimiento || []).filter((s) => P.includes(s.persona)), X = indice(D).extra;      // also when its follow-up is closed: it is one of the clients that buy the most
    return (D.cobertura || []).filter((c) => P.includes(c.vendedor)).sort((a, b) => (b.dias == null ? 1e6 : b.dias) - (a.dias == null ? 1e6 : a.dias))
      .map((c) => T.find((s) => s.cliente === c.cliente && s.persona === c.vendedor) || T.find((s) => s.cliente === c.cliente) || X.find((s) => s.cliente === c.cliente)).filter(Boolean); }
  return [...S].sort((a, b) => ORDEN[a.estado] - ORDEN[b.estado] || b.dias_vencido - a.dias_vencido || ((a.proximo || '') < (b.proximo || '') ? -1 : 1));
}
const FILTROS = [['Vencidas', 'r'], ['Al día', 'g'], ['Sin fecha', 'a'], ['Principales', 'n'], ['Todas', 'n']];
const estadoDe = (s, hoy) => (s.sinCRM ? ['Sin registro', 'a'] : s.estado === 'vencida' ? [plural(s.dias_vencido, 'día', 'días'), 'r'] : s.estado === 'al día' ? (s.proximo === hoy ? ['Hoy', 'a'] : [fechaCorta(s.proximo, hoy), 'g']) : ['Sin fecha', 'a']);
const sinContacto = (s) => (s.dias_sin_contacto == null ? 'Sin contacto registrado' : s.dias_sin_contacto === 0 ? 'Último contacto hoy' : `Último contacto hace ${plural(s.dias_sin_contacto, 'día', 'días')}`);
const quienes = (D, persona) => (D.yo.admin ? (persona ? [persona] : [...GENTE, CASA]) : [D.yo.persona]);
const NOTA = { Vencidas: 'La más atrasada primero.', 'Al día': 'La que toca antes, primero.', 'Sin fecha': 'La que lleva más tiempo sin contacto, primero.', Principales: 'Las que más compran; primero las que llevan más tiempo sin contacto.', Todas: 'Primero las vencidas, luego las que no tienen fecha.' };

// ---------------- Prospección vs servicio (Eric, 17 Dec): of the month's CRM contacts with clients, how many went to opening new
// accounts. By the activity the rep chose: "Prospección" is prospección; internal work (Administrativo, Junta interna, Interno,
// Otro, none) is left out; everything else (Seguimiento, Cobranza, Entrega, Cata, Capacitación, Evento, Visita...) is servicio.
const INTERNO = /^(administrativo|junta interna|interno|otro|)$/;
const nA = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
export function mezclaDe(D, P, mes) {
  const K = (D.contactos || []).filter((k) => P.includes(k.persona) && String(k.fecha || '').startsWith(mes) && !INTERNO.test(nA(k.actividad)));
  const pn = K.filter((k) => nA(k.actividad).startsWith('prospec')).length, sn = K.length - pn;
  return { n: K.length, pn, sn, p: K.length ? Math.round((pn / K.length) * 100) : 0 };
}
export function mezcla(D, persona, tel) {
  const mes = D.hoy.slice(0, 7), antes = mesAntes(mes), P = quienes(D, persona), equipo = D.yo.admin && !persona;
  const fila = (quien, M) => ({ quien: esc(quien), n: plural(M.n, 'contacto', 'contactos'), p: M.p, s: M.n ? 100 - M.p : 0, pn: M.pn, sn: M.sn });
  const T = mezclaDe(D, P, mes), A = mezclaDe(D, P, antes);
  const filas = [fila(equipo ? 'Equipo' : persona || D.yo.persona, T)];
  if (equipo) for (const g of [...GENTE, CASA]) { const M = mezclaDe(D, [g], mes); if (M.n) filas.push(fila(g === CASA ? 'Tito · casa' : g, M)); }
  return { tel, titulo: `Prospección vs servicio · ${Mes(mes)}`, filas,
    nota: `Contactos del CRM según la actividad registrada.${A.n ? ` ${may(Mes(antes))}: ${A.p}% prospección.` : ''}` };
}

// ---------------- Clients in the last 90 days (Eric, 17 Dec): reorder rate and net growth ----------------
// Each client belongs to whoever took its latest order. Recompra: of the clients that ordered 91 to 180 days ago, the share that
// ordered again in the last 90. Nuevos: clients whose first order ever is in the last 90 days. Perdidos: clients that ordered 91
// to 180 days ago and not since. Walk-in sales and Carlos's own samples are no clients.
const fueraDeCuenta = (c) => noEsCliente(c) || /^publico en general/.test(nA(c));
export function clientesDe(D, P, hoy = D.hoy) {
  const por = new Map();
  for (const o of D.ordenes || []) { if (!o.fecha || o.fecha > hoy || fueraDeCuenta(o.cliente)) continue;
    const x = por.get(o.cliente) || { primera: o.fecha, fechas: [], ultima: '', quien: '' };
    if (o.fecha < x.primera) x.primera = o.fecha; x.fechas.push(o.fecha); if (o.fecha >= x.ultima) { x.ultima = o.fecha; x.quien = o.vendedor; } por.set(o.cliente, x); }
  const d90 = masDias(hoy, -90), d180 = masDias(hoy, -180);
  let base = 0, volvieron = 0, nuevos = 0;
  for (const [, x] of por) { if (!P.includes(x.quien)) continue;
    const antes = x.fechas.some((f) => f > d180 && f <= d90), ahora = x.fechas.some((f) => f > d90);
    if (antes) { base++; if (ahora) volvieron++; }
    if (x.primera > d90) nuevos++; }
  return { base, volvieron, rec: base ? Math.round((volvieron / base) * 100) : null, nuevos, perdidos: base - volvieron, neto: nuevos - (base - volvieron) };
}
export function clientes(D, persona, tel) {
  const P = quienes(D, persona), equipo = D.yo.admin && !persona, hoy = D.hoy, A = clientesDe(D, P, masDias(hoy, -30));
  const fila = (quien, K) => ({ quien: esc(quien), rec: K.rec, rect: `${K.volvieron} de ${K.base} volvieron a pedir`, nuevos: K.nuevos, perdidos: K.perdidos,
    neto: K.neto > 0 ? `+${K.neto}` : K.neto < 0 ? `−${-K.neto}` : '0', tono: K.neto > 0 ? 'g' : K.neto < 0 ? 'r' : 'n' });
  const filas = [fila(equipo ? 'Equipo' : persona || D.yo.persona, clientesDe(D, P))];
  if (equipo) for (const g of [...GENTE, CASA]) { const K = clientesDe(D, [g]); if (K.base || K.nuevos) filas.push(fila(g === CASA ? 'Tito · casa' : g, K)); }
  return { tel, titulo: 'Clientes · últimos 90 días', filas,
    nota: `Recompra: de los clientes que pidieron entre 90 y 180 días atrás, cuántos volvieron a pedir.${A.rec == null ? '' : ` Hace un mes: ${A.rec}%.`}` };
}

// ---------------- Seguimiento, phone (kit: fv.seguimiento_tel). est: { filtro, todas } ----------------
export function segTel(D, est = {}) {
  const hoy = D.hoy, P = quienes(D, ''), filtro = est.filtro || 'Vencidas', L = lista(D, P, filtro), ver = est.todas ? L : L.slice(0, 30), S = lista(D, P, 'Todas'), venc = S.filter((s) => s.estado === 'vencida'), sinF = S.filter((s) => s.estado === 'sin fecha');
  const mes = hoy.slice(0, 7), t = aTiempo(D, P, mes), tA = aTiempo(D, P, mesAntes(mes)), tocan = S.filter((s) => s.proximo === hoy).length;
  return { buzon: buzon(D), mezcla: mezcla(D, '', true), clientes: clientes(D, '', true),
    banda: [['Vencidas', String(venc.length), venc.length ? `La más vieja: ${plural(venc[0].dias_vencido, 'día', 'días')}.` : 'Ninguna.', null, venc.length ? 'r' : null],
      ['Sin próxima fecha', String(sinF.length), sinF.length ? 'Cuentan para la regla del lunes.' : 'Todas tienen fecha.', null, sinF.length ? 'a' : null],
      [`Seguimientos a tiempo en ${Mes(mes)}`, t == null ? 'Sin datos' : `${t}%`, tA == null ? '' : `${may(Mes(mesAntes(mes)))}: ${tA}%.`, t, null]],
    filtros: FILTROS.map(([f, k]) => [f, lista(D, P, f).length, k]), filtro, nota: `${NOTA[filtro]} Toca una cuenta para abrir su ficha.`,
    filas: ver.map((s) => { const p = proximoPedido(D, s), e = estadoDe(s, hoy);
      return [esc(s.cuenta), esc(corta(s.sugerencia || s.ultima_nota, 70)), esc([D.yo.admin ? s.persona : '', sinContacto(s), p.v ? `próximo pedido ~${peso(p.v)}` : ''].filter(Boolean).join(' · ')), e[0], e[1], `#/cuentas/seguimiento/${enc(claveDe(D, s))}`]; }),
    vacio: 'No hay cuentas en esta lista.', resto: L.length > ver.length ? `Ver las ${L.length - ver.length} restantes` : '',
    aparte: filtro === 'Vencidas' && tocan ? [`Hoy ${tocan === 1 ? 'toca 1 cuenta' : `tocan ${tocan} cuentas`} más.`, 'Están en Al día.', 'Verlas', ''] : null };
}

/** The account behind a line of the directory: its row in the CRM (by its own name or by the Zoho client it stands for), or the line itself with nothing registered. */
export function deDirectorio(D, d) {
  const k = norm(d.nombre), ve = (s) => D.yo.admin || s.persona === D.yo.persona || (s.sinCRM && !s.persona);
  return (D.seguimiento || []).find((s) => norm(s.cuenta) === k && ve(s)) || (D.seguimiento || []).find((s) => s.cliente === d.nombre && ve(s)) || indice(D).extra.find((s) => norm(s.cuenta) === k && ve(s)) || null;
}
/** Where the card of a Zoho client's account is for the person signed in: its row in the CRM, or the client itself when it has
 *  none. '' when it is not theirs to see. */
export function rutaCliente(D, cliente) {
  const ve = (s) => D.yo.admin || s.persona === D.yo.persona, S = D.seguimiento || [], k = norm(cliente);
  const s = S.find((x) => x.cliente === cliente && ve(x)) || S.find((x) => norm(x.cuenta) === k && ve(x)) || indice(D).extra.find((x) => (x.cliente === cliente || norm(x.cuenta) === k) && (ve(x) || !x.persona));
  return s ? `#/cuentas/seguimiento/${encodeURIComponent(claveDe(D, s))}` : '';
}
/** The line of the directory of an account, if it has one. */
export const lineaDe = (D, s) => { const I = indice(D); return I.dir.get(norm(s.cliente || s.cuenta)) || I.dir.get(norm(s.cuenta)) || null; };
const hace90 = (hoy) => masDias(hoy, -90);
/** Whether a client is due a survey: it is in Mexico, it has ordered in the last 180 days and nobody has sent it one in 90 (today's rule). */
export const tocaEncuesta = (D, d) => !!d && d.pais === 'México' && d.dias_sin_pedir != null && d.dias_sin_pedir <= 180 && !(indice(D).enc.get(norm(d.nombre)) || []).some((e) => e.creada >= hace90(D.hoy));
/** What is known of an account's survey: its tag (text and tone, or none), the sentence for its card, and the latest one. */
export function encuestaDe(D, nombre, d = null) {
  const E = [...(indice(D).enc.get(norm(nombre)) || [])].sort((a, b) => (a.creada < b.creada ? 1 : -1)), u = E[0] || null, toca = tocaEncuesta(D, d), hoy = D.hoy;
  const dijo = (e) => (e.respuesta === 'feliz' ? 'contento' : 'no contento'), resp = E.find((e) => e.respondida) || null;
  if (toca) return { tag: ['Le toca', 'a'], frase: `Le toca.${resp ? ` La última, el ${dm(resp.respondida)}: ${dijo(resp)}.` : ''}`, ultima: u, resp };
  if (!u) return { tag: null, frase: 'Sin enviar.', ultima: null, resp: null };
  if (u.respondida) return { tag: [`${may(dijo(u))} · ${dm(u.respondida)}`, u.respuesta === 'feliz' ? 'g' : 'r'], frase: `${may(dijo(u))}, el ${dm(u.respondida)}.${u.comentario ? ` "${esc(corta(u.comentario, 160))}"` : ''}`, ultima: u, resp };
  const n = Math.max(0, dias(u.creada, hoy));
  return { tag: [`Enviada ${n === 0 ? 'hoy' : n === 1 ? 'ayer' : `hace ${n} días`}`, 'n'], frase: `Enviada el ${dm(u.creada)}, sin respuesta.${resp ? ` La anterior, el ${dm(resp.respondida)}: ${dijo(resp)}.` : ''}`, ultima: u, resp };
}

/** Whether an account pours by the glass, as a tag: confirmed on its record (with the wine), proposed, or only said in the notes. */
export function copeoDe(D, s) {
  const I = indice(D), a = I.app.get(norm(s.cuenta)) || I.app.get(norm(s.cliente)) || {};
  if (a.copeo === 'si') return [a.copeo_vino ? `Copeo: ${esc(a.copeo_vino)}` : 'Copeo', 'acc'];
  if (a.copeo === 'propuesto') return ['Copeo propuesto', 'n'];
  if (a.copeo === 'no') return null;
  return I.copa.has(`${s.persona}|${norm(s.cuenta)}`) ? ['Copeo por confirmar', 'n'] : null;
}

// ---------------- The card of an account ----------------
// What a card says right after something was saved on it (est.guardado), by the form it came from (est.guardadoDe).
const aviso = (D, est, persona) => (!est.guardado ? '' : est.guardadoDe === 'cuenta' ? 'Datos guardados.' : est.guardadoDe === 'cuenta_nueva' ? 'Cuenta creada.'
  : est.guardadoDe === 'encuesta' ? 'Encuesta registrada. Falta enviar el mensaje que se abrió.' : ['Contacto guardado.', enHoja(D, persona, true)].filter(Boolean).join(' '));
// What both cards say about an account. est: { todo: the whole history, guardado: something was just saved here, guardadoDe: by which form }.
function ficha(D, s, est = {}) {
  const I = indice(D), hoy = D.hoy, Y = +hoy.slice(0, 4), c = I.cli.get(s.cliente), d = I.dir.get(norm(s.cliente || s.cuenta)) || I.dir.get(norm(s.cuenta)) || {}, a = I.app.get(norm(d.nombre || s.cuenta)) || I.app.get(norm(s.cuenta)) || {};
  const contacto = d.contacto || a.contacto || '', puesto = d.puesto || a.puesto || '', telefono = d.telefono || a.telefono || '', email = d.email || a.email || '', ciudad = d.ciudad || a.ciudad || d.zona_nombre || '';
  const C = I.con.get(`${s.persona}|${norm(s.cuenta)}`) || [], O = I.ord.get(s.cliente) || [], E = I.enc.get(norm(s.cliente || s.cuenta)) || [], F = I.fac.get(s.cliente) || [], p = proximoPedido(D, s), b = I.bono.get(norm(s.cuenta)) || I.bono.get(norm(s.cliente));
  const etiquetas = [];
  if (etapaDe(s.etapa)) etiquetas.push([esc(etapaDe(s.etapa)), 'n']);
  const cp = copeoDe(D, s); if (cp) etiquetas.push(cp);
  if (s.pausa || d.pausa) etiquetas.push(['Envíos pausados', 'r']);
  if (E.some((e) => !e.respondida)) etiquetas.push(['Encuesta enviada', 'a']);
  const paso = esc(corta(s.sugerencia || (C[0] && C[0].siguiente_paso) || '', 220)) || 'Sin siguiente paso anotado.';
  const sinReg = s.fuera ? 'Está en Estados Unidos: no lleva registro en el CRM.' : s.cliente ? 'Esta cuenta compra y no tiene contactos en el CRM.' : 'Todavía no compra y no tiene contactos en el CRM.';
  const sigue = s.sinCRM ? [s.fuera ? 'g' : 'a', 'Sin registro', sinReg] : s.estado === 'vencida' ? ['r', `Vencido desde el ${dm(s.proximo)}`, paso]
    : s.estado === 'al día' ? [s.proximo === hoy ? 'a' : 'g', s.proximo === hoy ? 'Hoy' : `${may(DIA[utc(s.proximo).getUTCDay()])} ${+s.proximo.slice(8)}${Math.abs(dias(hoy, s.proximo)) > 6 ? ` ${MES[+s.proximo.slice(5, 7) - 1].slice(0, 3)}` : ''}`, paso] : ['a', 'Sin fecha', paso];
  const falta = b ? Math.max(0, Math.round(b.objetivo - b.lleva)) : 0;
  const promo = !b ? '' : `<b>${esc(b.promo)}:</b> ${falta ? `lleva ${peso(b.lleva)} de ${peso(b.objetivo)}; le faltan ${peso(falta)}.` : 'ya la ganó.'}${b.vencido ? ` Tiene ${peso(b.vencido)} vencido: si no lo paga antes del cierre, la pierde.` : ''}`;
  const saldo = sumar(F, (f) => f.saldo), viejo = F.length ? Math.max(...F.map((f) => f.dias || 0)) : 0;
  // the history: contacts, orders and surveys, the latest first
  const H = [...C.map((x) => [x.fecha, `${medioDe(x)} · ${esc(x.persona)}`, esc(corta(x.resultado, 400))]), ...O.map((o) => [o.fecha, 'Pedido · Zoho', `${peso(o.total)}.`]),
    ...E.filter((e) => e.respondida).map((e) => [e.respondida, 'Encuesta', esc([e.respuesta, e.comentario && `"${e.comentario}"`].filter(Boolean).join('. '))])].sort((x, y) => (x[0] < y[0] ? 1 : x[0] > y[0] ? -1 : 0));
  const fecha = (f) => { const t = cuando(f, hoy); return /^(Hoy|Ayer)$/.test(t) ? t : dm(f) + (f.slice(0, 4) === String(Y) ? '' : ` ${f.slice(0, 4)}`); };
  const zoho = s.cliente && norm(s.cliente) !== norm(s.cuenta) ? `En Zoho: ${s.cliente.trim()}` : '';      // whose numbers these are, when Zoho knows the account by another name
  return { s, c, p, contacto, puesto, telefono, email, ciudad, etiquetas, sigue, promo, saldo, viejo, encuestas: E, zoho, linea: d.clave ? d : null,
    historial: (est.todo ? H : H.slice(0, 3)).map(([f, como, que]) => [`${fecha(f)} · ${como}`, que]), historial_mas: !est.todo && H.length > 3 ? `Ver los ${H.length} registros` : '',
    ultimo: O[0] || null, anios: c ? [[String(Y), c.actual], [String(Y - 1), c.pasado], [String(Y - 2), c.antepasado]] : null, tel: primerTel(telefono) };
}
// How a client's year compares with last year to the same date: the words and their tone.
const cambio = (c, Y) => (c.cambio_pct == null ? [c.actual > 0 ? 'cliente nuevo' : '', ''] : [`${c.cambio_pct > 0 ? '+' : c.cambio_pct < 0 ? '−' : ''}${Math.abs(c.cambio_pct)}% contra ${Y - 1}`, c.cambio_pct >= 0 ? 'g' : 'r']);

/** The card as a sheet on the phone (kit: fv.ficha_tel). null when the key names no account this person may see. */
export function fichaTel(D, clave, est = {}) {
  const s = cuentaDe(D, clave); if (!s) return null;
  const f = ficha(D, s, est), pide = !f.linea || f.linea.pais === 'México';      // what is missing is asked for in Mexico; an account in the United States is listed as it is
  const Y = +D.hoy.slice(0, 4), c = f.c, k = c ? cambio(c, Y) : ['', ''], hay = (v) => (v ? [esc(v), ''] : pide ? ['Falta', 'a'] : ['—', '']), N = encuestaDe(D, s.cliente || s.cuenta, f.linea), E = N.ultima;
  const numeros = c ? [[`Venta ${Y}`, peso(c.actual), k[0], k[1]], ...(f.ultimo ? [['Último pedido', `${dm(f.ultimo.fecha)} · ${peso(f.ultimo.total)}`, '', '']] : []),
    ['Próximo pedido', f.p.v ? `~${peso(f.p.v)}` : '—', f.p.fecha ? `${may(f.p.cuando)} · pide cada ${f.p.cada} días` : may(f.p.cuando), f.p.tono === 'a' ? 'r' : ''], ['Por cobrar', f.saldo ? peso(f.saldo) : 'Al corriente', f.saldo ? may(venceDice(f.viejo)) : '', f.viejo > 30 ? 'r' : '']] : [];
  return { hilo: hiloCuenta(D, s.cuenta, est, true), titulo: esc(s.cuenta), nombre: esc(s.cuenta), sub: esc([f.ciudad, [f.contacto, f.puesto].filter(Boolean).join(', '), f.zoho].filter(Boolean).join(' · ')) || (D.yo.admin ? esc(s.persona) : ''),
    etiquetas: f.etiquetas, acciones: f.tel ? [['WhatsApp', 'wa'], ['Llamar', 'tel']] : [], registrar: puede(D, s.persona), sigue: f.sigue, promo: f.promo, numeros, historial: f.historial, historial_mas: f.historial_mas,
    compra: f.anios && f.anios.some(([, v]) => v > 0) ? { cuenta: 'facturado por año', filas: f.anios, tope: Math.max(1, ...f.anios.map(([, v]) => v)), fmt: '${:,}', w3: 84 } : null,
    directorio: [[esc(may(f.puesto)) || 'Contacto', hay(f.contacto)[0], '', hay(f.contacto)[1]], ['Teléfono', hay(f.telefono)[0], '', hay(f.telefono)[1]], ['Correo', hay(f.email)[0], '', hay(f.email)[1]],
      ...(pide ? [['Encuesta', N.tag && N.tag[0] === 'Le toca' ? 'Le toca' : !E ? 'Sin enviar' : E.respondida ? (E.respuesta === 'feliz' ? 'Contento' : 'No contento') : 'Enviada',
        N.tag && N.tag[0] === 'Le toca' ? (N.resp ? `La última, el ${dm(N.resp.respondida)}: ${N.resp.respuesta === 'feliz' ? 'contento' : 'no contento'}` : '') : E ? (E.respondida ? `El ${dm(E.respondida)}` : `El ${dm(E.creada)}, sin respuesta`) : '', N.tag && N.tag[0] === 'Le toca' ? 'a' : '']] : [])],
    editar: puede(D, s.persona), pie: puede(D, s.persona) && pide ? [['Enviar encuesta', 'mail']] : [], guardado: est.guardado ? { texto: aviso(D, est, s.persona), deshacer: false, fijo: true } : null, tel: f.tel, persona: s.persona };
}

// ---------------- Seguimiento with the card, computer (kit: fv.seguimiento_comp). est: { persona, filtro, elegida: a key or null, todo, guardado } ----------------
export function segComp(D, est = {}) {
  const hoy = D.hoy, yo = D.yo, persona = yo.admin ? (est.persona || '') : yo.persona, P = quienes(D, yo.admin ? persona : ''), filtro = est.filtro || 'Vencidas', L = lista(D, P, filtro), ver = L;
  const S = lista(D, P, 'Todas'), venc = S.filter((s) => s.estado === 'vencida'), sinF = S.filter((s) => s.estado === 'sin fecha'), mes = hoy.slice(0, 7), t = aTiempo(D, P, mes), tA = aTiempo(D, P, mesAntes(mes));
  const enJuego = venc.map((s) => proximoPedido(D, s)).filter((p) => p.v && p.fecha && p.fecha <= masDias(hoy, 30)), el = est.elegida === null ? null : (est.elegida && cuentaDe(D, est.elegida)) || ver[0] || null, I = indice(D);
  const banda = [[yo.admin ? (persona ? `Cuentas de ${persona}` : 'Cuentas del equipo') : 'Tus cuentas', String(S.length), persona || !yo.admin ? `${S.filter((s) => s.cliente).length} ya compran.` : GENTE.map((p) => `${p} ${S.filter((s) => s.persona === p).length}`).join(' · ') + '.', null, null],
    ['Vencidas', String(venc.length), venc.length ? `La más atrasada: ${plural(venc[0].dias_vencido, 'día', 'días')}.` : 'Ninguna.', null, venc.length ? 'r' : null],
    ['Sin próxima fecha', String(sinF.length), sinF.length ? 'Cuentan para la regla del lunes.' : 'Todas tienen fecha.', null, sinF.length ? 'a' : null],
    ['En juego en las vencidas', peso(sumar(enJuego, (p) => p.v)), venc.length ? `Pedidos que tocan antes de un mes en ${enJuego.length} de las ${venc.length}.` : 'Sin cuentas vencidas.', null, enJuego.length ? 'a' : null],
    ['Seguimientos a tiempo', t == null ? 'Sin datos' : `${t}%`, `En ${Mes(mes)}.${tA == null ? '' : ` ${may(Mes(mesAntes(mes)))}: ${tA}%.`}`, t, null]];
  const fila = (s) => { const p = proximoPedido(D, s), e = estadoDe(s, hoy), C = I.con.get(`${s.persona}|${norm(s.cuenta)}`) || [];
    return { k: claveDe(D, s), cuenta: esc(s.cuenta), persona: esc(deQuien(s.persona)), etapa: esc(etapaDe(s.etapa)), ultimo: s.dias_sin_contacto == null ? 'sin registro' : `${s.dias_sin_contacto === 0 ? 'hoy' : `hace ${plural(s.dias_sin_contacto, 'día', 'días')}`}${C[0] ? ` · ${medioDe(C[0])}` : ''}`,
      sigue: esc(corta(s.sugerencia || s.ultima_nota, 64)), pedido: [p.v ? `~${peso(p.v)}` : '', p.cuando, p.tono], estado: s.estado === 'vencida' ? [`Vencida ${e[0]}`, 'r'] : e, sel: !!el && el === s }; };
  let fichaD = null;
  if (el) { const f = ficha(D, el, est), Y = +hoy.slice(0, 4), c = f.c, k = c ? cambio(c, Y) : ['', ''];
    fichaD = { hilo: hiloCuenta(D, el.cuenta, est), antes: esc([deQuien(el.persona), f.ciudad].filter(Boolean).join(' · ')), nombre: esc(el.cuenta), sub: esc([[f.contacto, f.puesto].filter(Boolean).join(', '), f.telefono, f.zoho].filter(Boolean).join(' · ')) || 'Sin contacto en el directorio',
      etiquetas: f.etiquetas, acciones: f.tel ? [['WhatsApp', 'wa'], ['Llamar', 'tel']] : [], registrar: puede(D, el.persona), sigue: f.sigue, promo: f.promo,
      numeros: c ? [[`Venta ${Y}`, peso(c.actual), k[0], k[1]], ['Último pedido', f.ultimo ? peso(f.ultimo.total) : '—', f.ultimo ? dm(f.ultimo.fecha) : 'sin pedidos', ''],
        ['Próximo pedido', f.p.v ? `~${peso(f.p.v)}` : '—', f.p.fecha ? `${f.p.cuando} · pide cada ${f.p.cada} días` : f.p.cuando, f.p.tono === 'a' ? 'r' : ''], ...(f.saldo ? [['Por cobrar', peso(f.saldo), venceDice(f.viejo), f.viejo > 30 ? 'r' : '']] : [])] : [],
      historial: f.historial, historial_mas: f.historial_mas, enlaces: [...(yo.admin && GENTE.includes(el.persona) ? [`Hacerle una tarea a ${el.persona}`] : [])], guardado: aviso(D, est, el.persona) };
    fichaD.tel = f.tel; }
  return { panel: '', titulo: 'Cuentas', buzon: buzon(D), quien: quien(yo).etiqueta, banda, mezcla: mezcla(D, persona, false), clientes: clientes(D, persona, false), personas: yo.admin ? ['Equipo', ...GENTE] : [], persona: persona && yo.admin ? persona : 'Equipo',
    filtros: FILTROS.map(([f, k]) => [f, lista(D, P, f).length, k]), filtro, nota: `${NOTA[filtro]} El próximo pedido sale de su ritmo y de su pedido promedio.`, vacio: 'No hay cuentas en esta lista.',
    filas: ver.map(fila), ficha: fichaD, elegida: el ? claveDe(D, el) : '', tel: fichaD ? fichaD.tel : '', de: el ? el.persona : '', cuenta: el ? el.cuenta : '' };
}

// ---------------- What the plus offers: accounts to register a contact with, and the other things that can be registered ----------------
// busca: what is typed in its search; recientes: keys of the accounts this person opened last (kept by the browser).
export function menuRegistrar(D, busca = '', recientes = []) {
  const yo = D.yo, hoy = D.hoy, S = (D.seguimiento || []).filter((s) => s.estado !== 'cerrada' && (yo.admin || s.persona === yo.persona)), q = norm(busca);
  const venc = () => S.filter((s) => s.estado === 'vencida').sort((a, b) => b.dias_vencido - a.dias_vencido);
  let L, rotulo;
  if (q) { L = S.filter((s) => norm(s.cuenta).includes(q)); rotulo = L.length ? 'Cuentas' : ''; }
  else if (!yo.admin) { L = S.filter((s) => s.proximo === hoy); rotulo = 'Te tocan hoy'; if (!L.length) { L = venc(); rotulo = 'Las más atrasadas'; } }
  else { L = recientes.map((k) => cuentaDe(D, k)).filter(Boolean); rotulo = 'Las últimas que abriste'; if (!L.length) { L = venc(); rotulo = 'Las más atrasadas'; } }
  const estado = (s) => (s.estado === 'vencida' ? `seguimiento vencido hace ${plural(s.dias_vencido, 'día', 'días')}` : s.estado === 'al día' ? (s.proximo === hoy ? 'toca hoy' : `toca el ${dm(s.proximo)}`) : 'sin próxima fecha');
  return { titulo: 'Registrar', vivo: true, busca: esc(busca), rotulo, vacio: q ? 'Ninguna cuenta con ese nombre.' : 'Todavía no hay cuentas.',
    cuentas: L.slice(0, q ? 6 : 3).map((s) => [esc(s.cuenta), esc(yo.admin ? `${s.persona} · ${estado(s)}` : corta(s.sugerencia || s.ultima_nota, 80) || may(estado(s))), `#/cuentas/seguimiento/${enc(claveDe(D, s))}/+contacto`]),
    otras: [...(yo.admin ? [['check', 'Tarea para alguien del equipo', 'Qué, quién y para cuándo', false, '#/tareas/+tarea']] : []),
      ['plus', 'Cliente o prospecto nuevo', yo.admin ? 'Un lugar que todavía no compra' : 'Un lugar que vas a trabajar tú', false, '#/cuentas/directorio/+cuenta_nueva'],
      // a lead by hand goes to Pulso: Dirección adds one for whoever, and the reps who hold leads there add their own (src/worker.js: /api/leads/nuevo)
      ...(yo.admin || ['José Luis', 'Carlos'].includes(yo.persona) ? [['users', 'Lead nuevo', 'Alguien que preguntó por vino y todavía no es cuenta', false, '#/prospectos/leads/+lead_nuevo']] : [])] };
}
