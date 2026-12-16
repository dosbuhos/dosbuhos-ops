// Prospectos on real data, in the shape the kit's screens take (kit/fy.js): the leads that came in through Pulso, the
// zones with what each could buy, the prospects being worked, the distributors and where the wine is sold in the United
// States. What a place could be worth a year is one number everywhere (valorLugar: what whoever carries it said, or
// Spark's estimate from ../estima.js). Pure; what a person typed is escaped here.
import { esc, plural, MES, dias, corta, buzon, quien, primerTel, pidio, hiloCuenta } from './vivo.js';
import { GENTE, CASA, neto, peso, sumar, pc, leadsSinAvance, diaDe } from './num.js';
import { norm, claveDe } from './cuentas.js';
import { estimados, valorDe } from '../estima.js';

const enc = encodeURIComponent, dm = (d) => `${+d.slice(8, 10)} ${MES[+d.slice(5, 7) - 1].slice(0, 3)}`, may = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s), pct = (x) => Math.round(x * 100);
// Leads entrantes is no longer a tab: leads are the first column of the Embudo, and their page opens from there.
const PRT = ['Embudo', 'Zonas y prospectos', 'Distribuidores'];
const EST = new WeakMap();
/** The company-wide figures the estimates rest on: the worker's, or this model's own when it carries none (the tests). */
export const estimadosDe = (D) => { if (D.estimados) return D.estimados; if (!EST.has(D)) EST.set(D, estimados(D)); return EST.get(D); };
/** What a place that does not buy yet could be worth: a year of purchases and a first order, and who said so when someone did. */
export function valorLugar(D, nombre, clase) {
  const a = (D.valores || {})[norm(nombre)], E = estimadosDe(D), v = valorDe({ clase, valor: a && a.valor > 0 ? a.valor : 0 }, E);
  return { ...v, estimado: valorDe({ clase, valor: 0 }, E).anual, nota: a ? a.nota || '' : '', por: a ? a.por || '' : '', fecha: a ? a.fecha || '' : '' };
}
export const deQue = (clase) => (clase === 'dist' ? 'un distribuidor' : clase === 'horeca' ? 'un restaurante u hotel' : 'una cuenta que no es distribuidor');
const hace = (d) => (d == null ? 'Nunca' : d <= 0 ? 'Hoy' : d === 1 ? 'Ayer' : d <= 30 ? `Hace ${d} días` : `${d} días`), frioDe = (d) => (d == null ? '' : d > 90 ? 'r' : d > 30 ? 'a' : '');
const corto = (n) => String(n || '').split(' (')[0];

// ---------------- Leads entrantes ----------------
// How a lead came in, in Pulso's words: by the site's chat, by the winery's mail, or added by hand (there, or here with "Nuevo lead").
const CANAL = { chat: 'Chat', correo: 'Correo', manual: 'A mano', telefono: 'Teléfono' };
const canalDe = (l) => CANAL[String(l.canal || '').toLowerCase()] || ({ cb: 'Chat', gm: 'Correo', mn: 'A mano' })[String(l.id || '').split(':')[0]] || may(String(l.canal || 'Lead'));
/** Who may add a lead by hand: Dirección, and the reps who can hold leads in Pulso. */
export const puedeAgregarLead = (D) => !!D.yo.admin || ['José Luis', 'Carlos'].includes(D.yo.persona);
/** The lead's conversation in Pulso, for Dirección. */
export const enPulso = (id) => `https://apps.dosbuhos.com/reservaciones/#c/30/conv/${encodeURIComponent(id)}`;
/** The open leads the person may see, the oldest first, each with what the screens say of it. */
export function leads(D) {
  const yo = D.yo, hoy = D.hoy, sin = new Set(leadsSinAvance(D).map((l) => l.id)), E = estimadosDe(D);
  return (D.leads || []).filter((l) => yo.admin || l.de === yo.persona).map((l) => { const llego = diaDe(l.creada), d = Math.max(0, dias(llego, hoy)), tarea = (D.tareas || []).find((t) => t.lead === l.id && t.estado !== 'hecha') || null;
    const c = String(l.contacto || '').trim(), mail = (c.match(/[^\s<>,;]+@[^\s<>,;]+/) || [''])[0], tel = mail ? primerTel(c.replace(mail, '')) : primerTel(c);
    return { l, id: l.id, nombre: l.nombre || c || 'Sin nombre', pide: l.pregunta || l.resumen || '', canal: canalDe(l), llego, dias: d, de: GENTE.includes(l.de) ? l.de : '', sinAvance: sin.has(l.id), contactado: l.estado === 'contactado', tarea,
      valor: l.valor > 0 ? l.valor : E.primer.todos, dePulso: l.valor > 0, mail, tel: /\d{7}/.test(tel) ? tel : '', contacto: c }; })
    .sort((a, b) => (a.llego < b.llego ? -1 : a.llego > b.llego ? 1 : 0));
}
const haceDias = (d) => (d <= 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`);
const duenoDe = (x, yo) => (x.de ? [yo && !yo.admin && x.de === yo.persona ? 'Tuyo' : `De ${x.de}`, 'a'] : ['Sin dueño', 'r']);
const FILTROS_L = [['Sin avance', (x) => x.sinAvance, 'r'], ['En proceso', (x) => !x.sinAvance, 'a'], ['Todos', () => true, 'n']];
/** Whether the person may answer for a lead: Dirección, or the rep Pulso gave it to. */
export const puedeLead = (D, x) => !!D.yo.admin || (!!x.de && x.de === D.yo.persona);
export const leadDe = (D, id) => leads(D).find((x) => x.id === id) || null;
function bandaLeads(D, L) {
  const sinDueno = L.filter((x) => !x.de && x.sinAvance), SA = L.filter((x) => x.sinAvance), viejo = SA.reduce((m, x) => Math.max(m, x.dias), 0), tu = !D.yo.admin;
  return [[tu ? 'Tus leads sin avance' : 'Sin dueño', String(tu ? SA.length : sinDueno.length), (tu ? SA : sinDueno).length ? `El más viejo llegó ${haceDias((tu ? SA : sinDueno).reduce((m, x) => Math.max(m, x.dias), 0))}.` : tu ? 'Ninguno espera tu respuesta.' : 'Todos tienen quién los atienda.', (tu ? SA : sinDueno).length ? 'r' : null],
    ['En proceso', String(L.length - SA.length), tu ? 'Ya los contactaste o tienen tarea.' : 'Con tarea para alguien del equipo, o ya contactados.', null],
    ['Valor estimado abierto', peso(sumar(SA, (x) => x.valor)), SA.length ? (SA.length === 1 ? 'Del que no tiene avance.' : `De los ${SA.length} sin avance.`) : 'Nada sin avance.', null],
    ['Sin respuesta', SA.length ? plural(viejo, 'día', 'días') : '—', SA.length ? 'El que más lleva esperando. La meta es contestar en 1 día.' : 'Nadie espera respuesta.', viejo > 1 ? 'r' : null]];
}
// What both the card and the sheet say of a lead.
function fichaLead(D, x, est, tel) {
  const yo = D.yo, puede = puedeLead(D, x), t = x.tarea;
  const acciones = [...(x.mail ? [['Correo', 'mail']] : []), ...(x.tel ? [['Llamar', 'tel']] : [])];
  const principal = !puede ? null : yo.admin ? (t ? null : ['Asignar a alguien', 'users']) : [x.contactado ? 'Anotar otro contacto' : 'Ya lo contacté', 'check'];
  const dijo = est.guardado ? (est.guardadoDe === 'lead_contacte' ? 'Guardado. El lead pasó a "En proceso".' : 'Guardado.') : '';
  return { antes: `${x.canal} · llegó el ${dm(x.llego)}`, nombre: esc(x.nombre), sub: esc(x.contacto && x.contacto !== x.nombre ? x.contacto : ''), guardado: dijo, error: esc(est.error || ''), acciones, principal,
    etiquetas: [duenoDe(x, yo), ...(x.sinAvance ? [[x.dias <= 0 ? 'Llegó hoy' : `${plural(x.dias, 'día', 'días')} sin respuesta`, x.dias > 1 ? 'r' : 'n']] : [[x.contactado ? 'Contactado' : 'Con tarea', 'a']])],
    pide: esc(x.pide) || 'No dijo qué busca.', hacer: t ? `Tarea de ${esc(t.persona)} para el ${dm(t.vence)}: ${esc(t.titulo)}` : x.l.motivo ? esc(x.l.motivo) : '',
    celdas: [['Valor estimado', peso(x.valor), x.dePulso ? 'según Pulso' : 'un primer pedido típico', false], x.sinAvance ? ['Sin respuesta', plural(x.dias, 'día', 'días'), 'la meta es 1 día', x.dias > 1] : ['Estado', x.contactado ? 'Contactado' : 'Con tarea', t ? `para el ${dm(t.vence)}` : '', false]],
    enlaces: !puede ? [] : [...(yo.admin ? [[x.contactado ? 'Anotar otro contacto' : 'Ya lo contacté', ''], ['Ver la conversación', '']] : []), ['Pasarlo a cuenta', '']], descartar: puede ? (tel ? 'No aplica para ventas' : 'No aplica') : '', tel: x.tel, mail: x.mail, id: x.id };
}

// ---------------- Leads, computer (kit: fy.leads_comp). est: { filtro, elegido: a lead's id or null, guardado, error } ----------------
export function leadsComp(D, est = {}) {
  const yo = D.yo, L = leads(D), F = FILTROS_L.map(([t, f, k]) => [t, L.filter(f), k]), filtro = F.some(([t]) => t === est.filtro) ? est.filtro : F[0][1].length ? 'Sin avance' : 'Todos', ver = F.find(([t]) => t === filtro)[1];
  const el = est.elegido === null ? null : (est.elegido && L.find((x) => x.id === est.elegido)) || ver[0] || null, f = el ? fichaLead(D, el, est, false) : null;
  return { titulo: 'Leads entrantes', buzon: buzon(D), quien: quien(yo).etiqueta, panel: '', pestanas: PRT, boton: puedeAgregarLead(D) ? 'Nuevo lead' : '',
    banda: bandaLeads(D, L).map(([l, v, t, k]) => ({ l, v, t, pct: null, pace: null, tono: k })), filtros: F.map(([t, X, k]) => [t, X.length, k]), filtro,
    pista: yo.admin ? 'El más viejo primero. Llegan de Pulso (el chat del sitio y el correo de la bodega) o los da de alta el equipo.' : 'Los tuyos, el más viejo primero.', vacio: filtro === 'Todos' ? 'No hay leads abiertos.' : 'Ningún lead en esta lista.',
    filas: ver.map((x) => ({ llego: haceDias(x.dias), nombre: esc(x.nombre), pide: esc(corta(x.pide, 140)), por: x.canal, valor: peso(x.valor), dueno: duenoDe(x, yo), sel: !!el && el.id === x.id, k: esc(x.id) })),
    ficha: f ? { antes: f.antes, nombre: f.nombre, sub: f.sub, guardado: f.guardado, error: f.error, acciones: f.acciones, principal: f.principal, pide: f.pide, hacer: f.hacer, celdas: f.celdas, enlaces: f.enlaces, descartar: f.descartar } : null,
    elegido: el ? el.id : '', tel: f ? f.tel : '', mail: f ? f.mail : '', lead: el ? { nombre: el.nombre, tel: el.tel, mail: el.mail, de: el.de } : null };
}
// ---------------- Leads, phone (kit: fy.leads_tel, fy.lead_ficha_tel) ----------------
export function leadsTel(D, est = {}) {
  const yo = D.yo, L = leads(D), F = FILTROS_L.map(([t, f, k]) => [t, L.filter(f), k]), filtro = F.some(([t]) => t === est.filtro) ? est.filtro : F[0][1].length ? 'Sin avance' : 'Todos', ver = F.find(([t]) => t === filtro)[1], B = bandaLeads(D, L);
  return { titulo: 'Leads entrantes', buzon: buzon(D), pestanas: PRT, pie: null, banda: [B[0], B[2], B[3]], filtros: F.map(([t, X, k]) => [t, X.length, k]), filtro,
    pista: yo.admin ? 'El más viejo primero. Toca uno para asignarlo o contestarle.' : 'Los tuyos, el más viejo primero. Toca uno para decir qué pasó.', vacio: filtro === 'Todos' ? 'No hay leads abiertos.' : 'Ningún lead en esta lista.',
    filas: ver.map((x) => [esc(x.nombre), esc(corta(x.pide, 120)), `${x.canal} · ${haceDias(x.dias)} · ${peso(x.valor)}`, duenoDe(x, yo), `#/prospectos/leads/${enc(x.id)}`]) };
}
export function leadFichaTel(D, id, est = {}) {
  const x = leadDe(D, id); if (!x) return null;
  const f = fichaLead(D, x, est, true);
  return { titulo: 'Lead', antes: f.antes, nombre: f.nombre, sub: f.sub, guardado: f.guardado, error: f.error, etiquetas: f.etiquetas, acciones: f.acciones, principal: f.principal, pide: f.pide, hacer: f.hacer, celdas: f.celdas,
    enlaces: f.enlaces, descartar: f.descartar, tel: f.tel, mail: f.mail, id: x.id, lead: { nombre: x.nombre, tel: x.tel, mail: x.mail, de: x.de } };
}

// ---------------- The prospects ----------------
const AVANCE = { 'Sin contactar': 'Por contactar', 'Por contactar': 'Por contactar', 'En proceso': 'En proceso', Catalogado: 'Catalogado', Rechazado: 'Rechazado' };
const TONO = { 'Por contactar': 'n', 'En proceso': 'a', Catalogado: 'g', 'Ya compra': 'g', Rechazado: 'n' };
const LUG = new WeakMap();
/** Every prospect the person may see, with what the screens say of it. */
export function lugares(D) {
  if (LUG.has(D)) return LUG.get(D);
  const yo = D.yo, Z = new Map((D.zonas || []).map((z) => [z.zona, z])), S = (D.seguimiento || []).filter((s) => yo.admin || s.persona === yo.persona);
  const L = (D.prospectos || []).filter((p) => yo.admin || p.responsable === yo.persona).map((p) => { const k = norm(p.nombre), fila = S.find((s) => norm(s.cuenta) === k) || (k.length >= 5 ? S.find((s) => norm(s.cuenta).includes(k)) : null) || null;
    const estado = p.clase === 'cliente' ? 'Ya compra' : AVANCE[p.avance] || 'Por contactar', d = p.dias == null ? null : p.dias;
    return { p, k, nombre: p.nombre, clase: p.clase, tipo: p.tipo || '', ciudad: p.ciudades || p.plaza || '', zona: p.zona, zonaNombre: corto((Z.get(p.zona) || {}).nombre), estado, dias: d, quien: GENTE.includes(p.responsable) ? p.responsable : GENTE.includes(p.contacto_por) ? p.contacto_por : p.de_carlos ? 'Carlos' : '',
      paso: p.siguiente || '', proximo: /^\d{4}-\d\d-\d\d$/.test(p.proximo || '') ? p.proximo : '', valor: valorLugar(D, p.nombre, p.clase), fila, frio: estado === 'En proceso' && (d == null || d > 30) }; });
  LUG.set(D, L); return L;
}
export const lugarDe = (D, nombre) => { const k = norm(nombre); return lugares(D).find((x) => x.k === k) || null; };
/** Whether the person may work a prospect: Dirección, whoever carries it, or anybody when nobody does. */
export const puedeLugar = (D, x) => !!D.yo.admin || !x.quien || x.quien === D.yo.persona;
const filaP = (x, el) => ({ nombre: esc(x.nombre), sub: esc([x.tipo, x.ciudad].filter(Boolean).join(' · ')), zona: esc(x.zonaNombre), estado: x.estado, k: TONO[x.estado], ult: hace(x.dias), frio: x.estado === 'En proceso' ? frioDe(x.dias) : '', paso: esc(corta(x.paso, 70)),
  quien: esc(x.quien), valor: x.estado === 'Ya compra' || x.estado === 'Rechazado' ? '' : peso(x.valor.anual), sel: !!el && el.k === x.k, clave: esc(x.k) });      // the key goes into an attribute: escaped like any text a person typed
// base: the address a prospect opens at, up to its name ('#/prospectos/zonas/p~' or '#/prospectos/distribuidores/')
const filaTel = (x, base) => [esc(x.nombre), esc(corta(x.paso, 90)) || (x.estado === 'Por contactar' ? 'Sin primer contacto.' : 'Sin siguiente paso anotado.'), [corto(x.tipo), x.ciudad, x.dias == null ? '' : hace(x.dias).toLowerCase()].filter(Boolean).map(esc).join(' · '),
  x.estado === 'Ya compra' || x.estado === 'Rechazado' ? '' : peso(x.valor.anual), `${base}${enc(x.nombre)}`];
// What the card and the sheet say of a prospect.
function fichaLugar(D, x, est, tel) {
  const yo = D.yo, p = x.p, puede = puedeLugar(D, x), v = x.valor, hoy = D.hoy, telefono = primerTel(p.telefono || '');
  // its contacts: those of its account when it has one; if not, the ones written under its name (the worker joins them the same way: one name within the other)
  const C = (D.contactos || []).filter((c) => { const n = norm(c.cuenta); return x.fila ? c.persona === x.fila.persona && n === norm(x.fila.cuenta) : n === x.k || (x.k.length >= 5 && (n.includes(x.k) || (n.length >= 5 && x.k.includes(n)))); }).slice(0, 3);
  const historia = C.length ? C.map((c) => [`${dm(c.fecha)}, ${String(c.medio || c.actividad || 'contacto').toLowerCase()} (${esc(c.persona)}):`, esc(corta(c.resultado, 220))]) : p.de_carlos && (p.status || p.paso) ? [['En el archivo de distribuidores:', esc([p.status, p.paso].filter(Boolean).join(' · '))]] : [];
  const vence = x.proximo ? dias(x.proximo, hoy) : null, paso = x.paso ? [esc(x.paso), x.proximo ? (vence > 0 ? `Era para el ${dm(x.proximo)}` : `Para el ${dm(x.proximo)}`) : x.frio && x.dias != null ? `Frío · ${x.dias} días` : '', (x.proximo && vence > 0) || x.frio ? 'r' : 'n'] : [];      // an empty list where there is none: the kit's computer card reads it as a list
  const vivo = x.estado === 'Por contactar' || x.estado === 'En proceso';
  const dijo = est.guardado ? (est.guardadoDe === 'valor' ? 'Valor guardado.' : 'Guardado.') : '';
  return { hilo: hiloCuenta(D, x.nombre, est, tel), antes: [x.quien, x.zonaNombre, corto(x.tipo).toLowerCase()].filter(Boolean).map(esc).join(' · '), nombre: esc(x.nombre), sub: esc(`${x.ciudad ? `${x.ciudad}. ` : ''}${x.estado}.`), estado: x.estado, estados: [], guardado: dijo, error: esc(est.error || ''),
    etiquetas: [[x.estado, TONO[x.estado]], ...(x.frio ? [['Frío', 'r']] : [])], acciones: /\d{7}/.test(telefono) ? [['WhatsApp', 'wa'], ['Llamar', 'tel']] : [], principal: puede && x.estado !== 'Rechazado' ? ['Registrar contacto', 'plus'] : null, paso,
    valor: vivo ? [peso(v.anual), v.ajustado ? `Lo ajustó ${esc(GENTE.find((g) => String(v.por).startsWith(g)) || pidio(v.por))}${v.fecha ? ` el ${dm(v.fecha)}` : ''}. Spark estimaba ${peso(v.estimado)}.${v.nota ? ` "${esc(v.nota)}"` : ''}` : `Lo estima Spark: lo que nos compra en promedio ${deQue(x.clase)}.`, puede ? 'Ajustar' : ''] : [],
    datos: tel ? [...(p.telefono ? [['Teléfono', esc(p.telefono)]] : []), ...(p.email ? [['Correo', esc(p.email)]] : []), ...(p.contacto ? [['Contacto', esc(p.contacto)]] : []), ...(p.linea ? [['Línea', esc(p.linea)]] : [])]
      : [...([p.contacto, p.telefono, p.email].some(Boolean) ? [['Contacto', [p.contacto, p.telefono, p.email].filter(Boolean).map(esc).join('<br>')]] : []), ...(p.linea ? [['Línea', esc(p.linea)]] : [])],
    historia, sinHistoria: x.dias == null ? 'Sin contactos registrados todavía.' : `Último contacto ${hace(x.dias).toLowerCase().replace(/^(\d+ días)$/, 'hace $1')}${x.quien ? `, de ${esc(x.quien)}` : ''}. No hay nota de él en Spark.`,
    enlaces: [...(x.fila ? [['Abrir su cuenta', `#/cuentas/seguimiento/${enc(claveDe(D, x.fila))}`]] : []), ...(!tel && yo.admin && GENTE.includes(x.quien) ? [[`Hacerle tarea a ${x.quien}`, '']] : []), ...(x.zonaNombre ? [[tel ? 'Ver la zona' : `Ver la zona ${x.zonaNombre}`, `#/prospectos/zonas/${enc(`z~${x.zona}`)}`]] : [])],
    tel: /\d{7}/.test(telefono) ? telefono : '', lugar: { nombre: x.nombre, quien: x.quien, cuenta: x.fila ? claveDe(D, x.fila) : '' } };
}
const soloFicha = (f) => ({ hilo: f.hilo, antes: f.antes, nombre: f.nombre, sub: f.sub, estado: f.estado, estados: f.estados, datos: f.datos, paso: f.paso, historia: f.historia, sinHistoria: f.sinHistoria, enlaces: f.enlaces, valor: f.valor, acciones: f.acciones, principal: f.principal, guardado: f.guardado, error: f.error });
/** The sheet of a prospect on the phone (kit: fy.prospecto_ficha_tel). */
export function lugarFichaTel(D, nombre, est = {}) {
  const x = lugarDe(D, nombre); if (!x) return null;
  const f = fichaLugar(D, x, est, true);
  return { hilo: f.hilo, titulo: 'Prospecto', antes: esc([corto(x.tipo), x.zonaNombre].filter(Boolean).join(' · ')), nombre: f.nombre, sub: esc([x.ciudad, x.p.contacto].filter(Boolean).join(' · ')), guardado: f.guardado, error: f.error, etiquetas: f.etiquetas, acciones: f.acciones, principal: f.principal,
    paso: f.paso, valor: f.valor, datos: f.datos.filter(([k]) => k !== 'Contacto'), estado: f.estado, estados: [], historia: f.historia, sinHistoria: f.sinHistoria, enlaces: f.enlaces, tel: f.tel, lugar: f.lugar };
}

// ---------------- Zonas ----------------
const ESTADOS = { AGU: 'Aguascalientes', BCN: 'Baja California', BCS: 'Baja California Sur', CAM: 'Campeche', CHP: 'Chiapas', CHH: 'Chihuahua', COA: 'Coahuila', COL: 'Colima', DIF: 'Ciudad de México', DUR: 'Durango', GUA: 'Guanajuato',
  GRO: 'Guerrero', HID: 'Hidalgo', JAL: 'Jalisco', MEX: 'Estado de México', MIC: 'Michoacán', MOR: 'Morelos', NAY: 'Nayarit', NLE: 'Nuevo León', OAX: 'Oaxaca', PUE: 'Puebla', QUE: 'Querétaro', ROO: 'Quintana Roo', SLP: 'San Luis Potosí',
  SIN: 'Sinaloa', SON: 'Sonora', TAB: 'Tabasco', TAM: 'Tamaulipas', TLA: 'Tlaxcala', VER: 'Veracruz', YUC: 'Yucatán', ZAC: 'Zacatecas' };
const lista = (A) => (A.length <= 1 ? A.join('') : `${A.slice(0, -1).join(', ')} y ${A[A.length - 1]}`);
const KZ = { Fuerte: 'g', 'Presencia débil': 'a', 'Sin presencia': 'r' }, ZL = { g: 'Zona fuerte', a: 'Presencia débil', r: 'Sin presencia' };
const millones = (v) => (v >= 1e6 ? `$${(v / 1e6).toFixed(2)} millones` : peso(v));
/** The zones as the screens say them: sold and potential before taxes, the prospects worked, who carries each. */
export function zonas(D) {
  return (D.zonas || []).map((z) => { const vendido = neto(z.ventas || 0), potencial = Math.max(neto(z.potencial || 0), vendido), n = z.prospectos || 0;
    return { z, k: z.zona, nombre: corto(z.nombre), largo: z.nombre, dist: z.distribuidores || 'Sin distribuidor', estado: KZ[z.estado] || 'r', peso: z.peso || 0, vendido, potencial, brecha: potencial - vendido, activos: z.clientes_activos || 0, n, trabajados: n - (z.sin_contactar || 0),
      ultimo: z.ultimo_prospecto ? dm(z.ultimo_prospecto) : 'Nunca', responsable: z.responsable || '', estados: lista(String(z.estados || '').split(',').map((c) => ESTADOS[c.trim()] || c.trim()).filter(Boolean)) }; });
}
const filaZ = (z, sel) => ({ k: z.k, nombre: esc(z.nombre), dist: esc(z.dist), estado: z.estado, peso: `${z.peso}%`, vendido: z.vendido, potencial: z.potencial, activos: String(z.activos), trabajados: `${z.trabajados} de ${z.n}`, ultimo: z.ultimo, sel });
const mapaDe = (Z) => Object.fromEntries(Z.map((z) => [z.k, z.estado]));
function bandaZonas(D, Z) {
  const L = lugares(D).filter((x) => x.estado !== 'Ya compra'), conVenta = Z.filter((z) => z.vendido > 0).length, mayor = Z.slice().sort((a, b) => b.brecha - a.brecha)[0], sinP = Z.filter((z) => z.estado === 'r'), T = sumar(Z, (z) => z.trabajados), N = sumar(Z, (z) => z.n);
  const compran = lugares(D).filter((x) => x.estado === 'Ya compra' || x.estado === 'Catalogado').length, porContactar = sumar(Z, (z) => z.z.sin_contactar || 0);
  return { L, stats: [['Vendido 2026 en México', peso(sumar(Z, (z) => z.vendido)), `En ${conVenta} de ${plural(Z.length, 'zona', 'zonas')}. Lo facturado, antes de impuestos.`, null, null],
    ['Brecha más grande', mayor ? esc(mayor.nombre) : '—', mayor ? `${millones(mayor.brecha)} contra su potencial.` : '', null, 'a'],
    ['Zonas sin presencia', String(sinP.length), sinP.length ? `${lista(sinP.map((z) => esc(z.nombre)))}: ${Math.round(sumar(sinP, (z) => z.peso))}% del mercado.` : 'Hay presencia en todas.', null, sinP.length ? 'r' : null],
    ['Prospectos trabajados', `${T} <span style="font-size: 17px; color: #c9c4b7;">de ${N}</span>`, `Ya compran ${compran}. Por contactar: ${porContactar}.`, pc(T, N), null]] };
}
// Estados Unidos is the house's account: Dirección's view only.
const VISTAS = (D) => { const n = lugares(D).filter((x) => x.estado !== 'Ya compra').length; return ['Zonas', `Prospectos · ${n}`, ...(D.yo.admin && (D.usa_envios || []).length ? ['Estados Unidos'] : [])]; };
// The potential of a zone is what it would buy at the rhythm of the reference zone (src/calc.js: the Caribbean).
const pieZonas = (Z) => { const ref = Z.find((z) => z.k === 'caribe'); return `El peso de cada zona es una estimación: 65% economía (PIB estatal, INEGI) y 35% turismo (cuartos de hotel, DataTur). Vendido: lo facturado en Zoho a los clientes de la zona, antes de impuestos.${ref ? ` El potencial es lo que la zona compraría al ritmo de ${esc(ref.nombre)}.` : ''}`; };
function fuera(D) { const E = D.eric || [], t = sumar(E, (e) => e.actual); return t > 0 ? [`<b>Fuera de México:</b> ${esc(lista(E.filter((e) => e.actual > 0).slice(0, 2).map((e) => e.cliente)))}, por el importador. Cuenta de la casa.`, `${peso(t)} en ${D.hoy.slice(0, 4)}`] : null; }

// ---------------- Zonas, computer (kit: fy.zonas_comp). est: { elegido: a zone's key or null } ----------------
export function zonasComp(D, est = {}) {
  const yo = D.yo, Z = zonas(D), B = bandaZonas(D, Z), orden = Z.slice().sort((a, b) => b.brecha - a.brecha), el = est.elegido === null ? null : Z.find((z) => z.k === est.elegido) || orden[0] || null;
  let ficha = null;
  if (el) { const P = B.L.filter((x) => x.zona === el.k), orden2 = [...P.filter((x) => x.estado === 'En proceso').sort((a, b) => (a.dias == null ? 1e9 : a.dias) - (b.dias == null ? 1e9 : b.dias)), ...P.filter((x) => x.estado === 'Por contactar')];
    ficha = { antes: el.responsable && !/^sin /i.test(el.responsable) ? `Zona · ${esc(el.responsable)}` : 'Zona · sin vendedor', nombre: esc(el.nombre), sub: esc(el.estados), zona: el.k, etiquetas: [[ZL[el.estado], el.estado], [`${el.peso}% del mercado`, 'n']],
      vendido: peso(el.vendido), de: `${pc(el.vendido, el.potencial) || 0}% de ${peso(el.potencial)} de potencial`, pct: Math.min(100, pc(el.vendido, el.potencial) || 0),
      datos: [['Brecha', `<b>${peso(el.brecha)}</b> al año`], ['Distribuidores', esc(el.dist)], ['Clientes activos', String(el.activos)]],
      prospectos: { cuenta: `${el.trabajados} de ${el.n} trabajados`, vacio: 'Ningún prospecto por trabajar en esta zona.', filas: orden2.slice(0, 3).map((x) => [esc(x.nombre), x.estado === 'Por contactar' ? 'Sin primer contacto' : esc(`${x.quien ? `${x.quien} · ` : ''}último contacto ${hace(x.dias).toLowerCase()}`), x.estado, TONO[x.estado], `#/prospectos/zonas/${enc(`p~${x.nombre}`)}`]),
        enlaces: [...(P.length ? [[`Ver los ${P.length}`, '']] : []), ['Prospecto nuevo en esta zona', '']] } }; }
  return { vivo: true, titulo: 'Zonas y prospectos', buzon: buzon(D), quien: quien(yo).etiqueta, panel: '', vistas: VISTAS(D), vista: 'Zonas', banda: B.stats.map(([l, v, t, p, k]) => ({ l, v, t, pct: p, pace: null, tono: k })), mapa: mapaDe(Z), zona: el ? el.k : null,
    pista: 'La zona con más venta por ganar primero. Una fila abre la zona con su territorio y sus prospectos.', filas: Z.map((z) => filaZ(z, !!el && el.k === z.k)), fuera: yo.admin ? fuera(D) : null, pie: pieZonas(Z), ficha, elegido: el ? el.k : '', zonaNombre: el ? el.largo : '', zonaCorta: el ? el.nombre : '' };
}
// ---------------- The list of prospects, computer (kit: fy.prospectos_comp). est: { filtro, tipo, zonaF, elegido, todos } ----------------
const FILTROS_P = [['Por contactar', (x) => x.estado === 'Por contactar', 'n'], ['En proceso', (x) => x.estado === 'En proceso', 'a'], ['Ya compran', (x) => x.estado === 'Ya compra' || x.estado === 'Catalogado', 'g'], ['Rechazados', (x) => x.estado === 'Rechazado', 'n']];
const TIPOS = [['Distribuidores', 'dist'], ['Restaurantes y hoteles', 'horeca'], ['Tiendas', 'tienda']];
const orden = (a, b) => (a.dias == null ? 1e9 : a.dias) - (b.dias == null ? 1e9 : b.dias) || b.valor.anual - a.valor.anual;
function vistaProspectos(D, est) {
  const Z = zonas(D), todos = lugares(D), tipo = TIPOS.find(([t]) => t === est.tipo), zona = Z.find((z) => z.nombre === est.zonaF), L = todos.filter((x) => (!tipo || x.clase === tipo[1]) && (!zona || x.zona === zona.k));
  const F = FILTROS_P.map(([t, f, k]) => [t, L.filter(f).sort(orden), k]), filtro = F.some(([t]) => t === est.filtro) ? est.filtro : F[1][1].length || !F[0][1].length ? 'En proceso' : 'Por contactar', ver = F.find(([t]) => t === filtro)[1], E = estimadosDe(D), EP = F[1][1];
  return { Z, L, F, filtro, ver, E, EP, tipo: tipo ? tipo[0] : 'Todos', zona: zona ? zona.nombre : 'Todas', anual: sumar(EP, (x) => x.valor.anual) };
}
export function prospectosComp(D, est = {}) {
  const yo = D.yo, V = vistaProspectos(D, est), n = est.todos ? 999 : 12, el = est.elegido === null ? null : (est.elegido && V.L.find((x) => x.k === norm(est.elegido))) || V.ver[0] || null, f = el ? fichaLugar(D, el, est, false) : null;
  const trab = V.L.filter((x) => x.estado !== 'Por contactar' && x.estado !== 'Ya compra').length, N = V.L.filter((x) => x.estado !== 'Ya compra').length, tu = !yo.admin;
  return { titulo: 'Zonas y prospectos', buzon: buzon(D), quien: quien(yo).etiqueta, panel: '', vistas: VISTAS(D), vista: VISTAS(D)[1],
    banda: [{ l: 'En proceso', v: peso(V.anual), t: V.EP.length ? `Valor al año de ${V.EP.length === 1 ? 'el prospecto' : `los ${V.EP.length} prospectos`} en proceso, si ${V.EP.length === 1 ? 'comprara' : 'todos compraran'}.` : 'Ningún prospecto en proceso.', pct: null, pace: null, tono: null },
      { l: 'Lo probable', v: peso(Math.round(V.anual * V.E.prob.proceso)), t: `${pct(V.E.prob.proceso)}% de lo que está en proceso, por lo que hemos cerrado antes.`, pct: null, pace: null, tono: 'g' },
      { l: 'Ya compran', v: String(V.F[2][1].length), t: tu ? 'De los prospectos que llevas.' : 'Prospectos de las listas que ya son clientes o nos catalogaron.', pct: null, pace: null, tono: null },
      { l: 'Prospectos trabajados', v: `${trab} <span style="font-size: 17px; color: #c9c4b7;">de ${N}</span>`, t: `Por contactar: ${V.F[0][1].length}.`, pct: pc(trab, N), pace: null, tono: null }],
    mapa: mapaDe(V.Z), zona: null, filtros: V.F.map(([t, X, k]) => [t, X.length, k]), filtro: V.filtro, elige: [['Tipo', V.tipo, ['Todos', ...TIPOS.map(([t]) => t)]], ['Zona', V.zona, ['Todas', ...V.Z.map((z) => z.nombre)]]],
    pista: 'El contacto más reciente primero. El valor lo estima Spark por tipo de cuenta y quien lo lleva puede ajustarlo.', resto: V.ver.length > n ? `Ver los ${V.ver.length}` : '', vacio: 'Ningún prospecto en esta lista.',
    titulos: ['Prospecto', 'Zona', 'Avance', 'Último contacto', 'Valor al año', 'Siguiente paso', 'Quién lo lleva'], filas: V.ver.slice(0, n).map((x) => filaP(x, el)), ficha: f ? soloFicha(f) : null, elegido: el ? el.nombre : '', tel: f ? f.tel : '', lugar: f ? f.lugar : null };
}

// ---------------- Zonas y prospectos, phone ----------------
/** A rep's zone with his prospects (kit: fy.zonas_tel); for Dirección, the list of every prospect under the three views. est: { filtro, zonaF, todos } */
export function zonasTel(D, est = {}) {
  const yo = D.yo, tu = !yo.admin, V = vistaProspectos(D, est), E = V.E, n = est.todos ? 999 : 20, Z = V.Z;
  const mias = tu ? Z.filter((z) => z.responsable.includes(yo.persona)).sort((a, b) => b.vendido - a.vendido) : [], z = mias[0] || null, trab = V.L.filter((x) => x.estado !== 'Por contactar' && x.estado !== 'Ya compra').length, N = V.L.filter((x) => x.estado !== 'Ya compra').length;
  const pc0 = V.F[0][1].length;
  return { titulo: 'Zonas y prospectos', buzon: buzon(D), pestanas: PRT, pie: null, vistas: tu ? [] : VISTAS(D).map((t) => t.split(' · ')[0]), vista: tu ? '' : 'Prospectos',
    zona: z ? [z.k, mias.length > 1 ? 'Tu zona más grande' : 'Tu zona', esc(z.nombre), esc(mias.length > 1 ? `${z.estados}. También llevas ${lista(mias.slice(1).map((m) => m.nombre))}.` : z.estados)] : null,
    banda: [...(z ? [['Vendido 2026 en la zona', peso(z.vendido), `${pc(z.vendido, z.potencial) || 0}% del potencial de ${peso(z.potencial)}. Por ganar: ${peso(z.brecha)}.`, Math.min(100, pc(z.vendido, z.potencial) || 0), null]] : []),
      [tu ? 'Tus prospectos en proceso' : 'En proceso', peso(V.anual), V.EP.length ? `Lo que valdrían al año ${V.EP.length === 1 ? 'el que está' : `los ${V.EP.length}`}, si ${V.EP.length === 1 ? 'compra' : 'todos compran'}.` : 'Ninguno en proceso.', null, null],
      ['Lo probable', peso(Math.round(V.anual * E.prob.proceso)), `${pct(E.prob.proceso)}% de lo que está en proceso, por lo que hemos cerrado antes.`, null, 'g'],
      ['Prospectos trabajados', `${trab} de ${N}`, `Ya compran ${V.F[2][1].length}. Por contactar: ${pc0}.`, pc(trab, N), null]],
    filtros: V.F.map(([t, X, k]) => [t, X.length, k]), filtro: V.filtro, pista: `El contacto más reciente primero. El valor al año lo estima Spark${tu ? ' y tú lo ajustas en la ficha' : ''}.${est.zonaF && V.zona !== 'Todas' ? ` Solo ${esc(V.zona)}.` : ''}`, vacio: 'Ninguno en esta lista.',
    resto: V.ver.length > n ? `Ver los ${V.ver.length}` : '', filas: V.ver.slice(0, n).map((x) => filaTel(x, '#/prospectos/zonas/p~')),
    aviso: tu && pc0 && V.filtro !== 'Por contactar' ? [`<b>${plural(pc0, 'lugar', 'lugares')} por contactar</b>${z ? ' en tu zona' : ''}.`, 'Verlos', ''] : null };
}
/** The zones for Dirección on the phone (kit: fy.zonas_dir_tel). */
export function zonasDirTel(D) {
  const Z = zonas(D), B = bandaZonas(D, Z), f = fuera(D);
  return { vivo: true, titulo: 'Zonas y prospectos', buzon: buzon(D), pestanas: PRT, pie: null, vistas: VISTAS(D).map((t) => t.split(' · ')[0]), vista: 'Zonas', mapa: mapaDe(Z), banda: B.stats.slice(0, 3).map(([l, v, t, , k]) => [l, v, t, k]),
    pista: 'La zona con más venta por ganar primero. Toca una para ver sus prospectos.', filas: Z.map((z) => filaZ(z, false)), fuera: f ? `${f[0].replace(/\.$/, '')}: ${f[1]}.` : '' };
}

// ---------------- Estados Unidos ----------------
const USA = { alabama: 'AL', alaska: 'AK', arizona: 'AZ', arkansas: 'AR', california: 'CA', colorado: 'CO', connecticut: 'CT', delaware: 'DE', florida: 'FL', georgia: 'GA', hawaii: 'HI', idaho: 'ID', illinois: 'IL', indiana: 'IN', iowa: 'IA', kansas: 'KS', kentucky: 'KY',
  louisiana: 'LA', maine: 'ME', maryland: 'MD', massachusetts: 'MA', michigan: 'MI', minnesota: 'MN', mississippi: 'MS', missouri: 'MO', montana: 'MT', nebraska: 'NE', nevada: 'NV', 'new hampshire': 'NH', 'new jersey': 'NJ', 'new mexico': 'NM', 'new york': 'NY',
  'north carolina': 'NC', 'north dakota': 'ND', ohio: 'OH', oklahoma: 'OK', oregon: 'OR', pennsylvania: 'PA', 'rhode island': 'RI', 'south carolina': 'SC', 'south dakota': 'SD', tennessee: 'TN', texas: 'TX', utah: 'UT', vermont: 'VT', virginia: 'VA',
  washington: 'WA', 'west virginia': 'WV', wisconsin: 'WI', wyoming: 'WY', 'district of columbia': 'DC', 'nueva york': 'NY', 'nuevo mexico': 'NM', 'carolina del norte': 'NC', 'carolina del sur': 'SC' };
// a state as the importer's report or the directory writes it ("California-AL", "Tenesse"): its code, and its name written properly
const USA_MAL = { tenesse: 'TN', tennesse: 'TN', tenessee: 'TN', tejas: 'TX', 'washington dc': 'DC', 'washington d.c.': 'DC' };
const USA_NOMBRE = Object.fromEntries(Object.entries(USA).filter(([n]) => !/^(nueva|nuevo|carolina del)/.test(n)).map(([n, c]) => [c, c === 'DC' ? 'Washington D. C.' : n.replace(/(^| )(\p{L})/gu, (x, a, b) => a + b.toUpperCase())]));
const estadoDe = (s) => { const t = String(s || '').split('-')[0].trim(), n = norm(t), k = USA[n] || USA_MAL[n] || (/^[a-z]{2}$/.test(n) && USA_NOMBRE[n.toUpperCase()] ? n.toUpperCase() : ''); return { nombre: k ? USA_NOMBRE[k] : may(t), k }; };
const cajas = (n) => (Math.round(n * 10) / 10).toLocaleString('en-US');
/** The states where the wine is sold, the one with most cases first: its distributors and the accounts known there. */
export function estadosUsa(D) {
  const M = new Map(), de = (s) => { const e = estadoDe(s), k = e.k || e.nombre; if (!M.has(k)) M.set(k, { k, cod: e.k, nombre: e.nombre, dist: [], cuentas: [], cajas: 0 }); return M.get(k); };
  for (const u of D.usa_envios || []) { const e = de(u.estado); e.dist.push({ nombre: u.cliente, cajas: u.cajas || 0 }); e.cajas += u.cajas || 0; }
  for (const d of (D.directorio || []).filter((x) => x.pais === 'Estados Unidos' && String(x.estado || '').trim())) de(d.estado).cuentas.push(d);      // a line with no state is in the Directorio, not on this map
  return [...M.values()].map((e) => ({ ...e, dist: e.dist.sort((a, b) => b.cajas - a.cajas), cob: e.cuentas.length ? 'g' : 'a' })).sort((a, b) => b.cajas - a.cajas || b.cuentas.length - a.cuentas.length);
}
const filaU = (e, sel) => ({ k: e.k, nombre: esc(e.nombre), cob: e.cob, dist: esc(e.dist.map((d) => d.nombre).join(' · ')) || 'Sin distribuidor en el reporte', cajas: Math.round(e.cajas * 10) / 10, cuentas: e.cuentas.length, ultimo: '', tarjeta: '', sel });
function bandaUsa(D, U) {
  const con = U.filter((e) => e.dist.length), nd = sumar(U, (e) => e.dist.length), cu = U.filter((e) => e.cuentas.length), nc = sumar(U, (e) => e.cuentas.length), Y = D.hoy.slice(0, 4);
  const sinEstado = (D.directorio || []).filter((x) => x.pais === 'Estados Unidos' && !String(x.estado || '').trim()).length, sinD = con.filter((e) => !e.cuentas.length).length;
  return [[`Cajas enviadas en ${Y}`, cajas(sumar(U, (e) => e.cajas)), 'Del reporte del importador.', 'g'], ['Estados con distribuidor', String(con.length), plural(nd, 'distribuidor', 'distribuidores') + '.', null],
    ['Cuentas conocidas', String(nc), `${nc ? `En ${lista(cu.map((e) => esc(e.nombre)))}.${sinD ? ` En ${sinD === 1 ? 'el otro estado' : `los otros ${sinD} estados`} con distribuidor no sabemos dónde se vende.` : ''}` : 'No sabemos en qué lugares se vende.'}${sinEstado ? ` ${sinEstado === 1 ? 'Hay 1 más' : `Hay ${sinEstado} más`} sin estado en el Directorio.` : ''}`, sinD ? 'a' : null]];
}
const sinCobertura = (U) => { const con = new Set(U.map((e) => e.cod).filter(Boolean)), n = 50 - [...con].filter((c) => c !== 'DC').length, dc = !con.has('DC');
  return n > 0 || dc ? `<b>Sin cobertura:</b> ${[n > 0 ? plural(n, 'estado', 'estados') : '', dc ? 'Washington D. C.' : ''].filter(Boolean).join(' y ')}${dc ? '' : '.'}` : ''; };
// ---------------- Estados Unidos, computer (kit: fy.usa_comp). est: { elegido: a state's key or null } ----------------
export function usaComp(D, est = {}) {
  const yo = D.yo, U = estadosUsa(D), el = est.elegido === null ? null : U.find((e) => e.k === est.elegido) || U[0] || null, Z = zonas(D), Y = D.hoy.slice(0, 4);
  const ficha = el ? { antes: 'Estado · cuenta de la casa', nombre: esc(el.nombre), sub: 'Lo atiende el importador', etiquetas: [[el.cob === 'g' ? 'Con cuentas' : 'Solo distribuidor', el.cob], [`${cajas(el.cajas)} cajas en ${Y}`, 'n']],
    dist: [String(el.dist.length), el.dist.map((d) => [esc(d.nombre), '', `${cajas(d.cajas)} cajas`])],
    cuentas: [String(el.cuentas.length), el.cuentas.slice(0, 3).map((c) => [esc(c.nombre), esc([c.tipo, c.ciudad].filter(Boolean).join(' · ')), c.cajas ? `${cajas(c.cajas)} cajas` : '']), el.cuentas.length ? [el.cuentas.length > 3 ? `Ver las ${el.cuentas.length} en el Directorio` : 'Verlas en el Directorio', '#/cuentas/directorio'] : null, 'No sabemos en qué lugares se vende en este estado.'],
    qr: null, reporte: null } : null;
  return { vivo: true, titulo: 'Zonas y prospectos', buzon: buzon(D), quien: quien(yo).etiqueta, panel: '', vistas: VISTAS(D), vista: 'Estados Unidos', banda: bandaUsa(D, U).map(([l, v, t, k]) => ({ l, v, t, pct: null, pace: null, tono: k })),
    mapa: mapaDe(Z), zona: null, cobertura: Object.fromEntries(U.filter((e) => e.cod).map((e) => [e.cod, e.cob])), estado: el ? el.cod : '', pista: 'El estado con más cajas primero. Una fila abre el estado con sus distribuidores y sus cuentas.',
    columnas: ['estado', 'cobertura', 'dist', 'cajas', 'cuentas'], tope: Math.max(1, ...U.map((e) => e.cajas)), filas: U.map((e) => filaU(e, !!el && el.k === e.k)), sin: sinCobertura(U) ? [sinCobertura(U), ''] : null,
    pie: 'Todo sale del reporte del importador. Las cuentas conocidas están en el Directorio, en Estados Unidos.', ficha, elegido: el ? el.k : '' };
}
/** Estados Unidos on the phone (kit: fy.usa_tel). est: { elegido: the state open } */
export function usaTel(D, est = {}) {
  const U = estadosUsa(D), el = U.find((e) => e.k === est.elegido) || null;
  return { vivo: true, titulo: 'Zonas y prospectos', buzon: buzon(D), pestanas: PRT, pie: null, vistas: VISTAS(D).map((t) => t.split(' · ')[0]), vista: 'Estados Unidos', cobertura: Object.fromEntries(U.filter((e) => e.cod).map((e) => [e.cod, e.cob])), estado: el ? el.cod : '',
    tope: Math.max(1, ...U.map((e) => e.cajas)), banda: bandaUsa(D, U), pista: 'El estado con más cajas primero. Toca uno para ver sus distribuidores y sus cuentas.', filas: U.map((e) => filaU(e, false)), abierto: el ? el.k : '',
    dentro: el ? [...el.dist.map((d) => [esc(d.nombre), `Distribuidor · ${cajas(d.cajas)} cajas`]), ...el.cuentas.slice(0, 8).map((c) => [esc(c.nombre), esc([c.tipo, c.ciudad].filter(Boolean).join(' · ')) || 'Cuenta'])] : [],
    sin: sinCobertura(U), pie2: 'Todo sale del reporte del importador.' };
}

// ---------------- Distribuidores ----------------
const FILTROS_D = [['Por contactar', (x) => x.estado === 'Por contactar', 'n'], ['En proceso', (x) => x.estado === 'En proceso', 'a'], ['Catalogados', (x) => x.estado === 'Catalogado' || x.estado === 'Ya compra', 'g'], ['Rechazados', (x) => x.estado === 'Rechazado', 'n']];
const masFrio = (a, b) => (b.dias == null ? -1 : b.dias) - (a.dias == null ? -1 : a.dias) || b.valor.anual - a.valor.anual;
function vistaDistrib(D, est) {
  const L = lugares(D).filter((x) => x.clase === 'dist'), F = FILTROS_D.map(([t, f, k]) => [t, L.filter(f).sort(masFrio), k]), filtro = F.some(([t]) => t === est.filtro) ? est.filtro : 'En proceso', EP = F[1][1], frios = EP.filter((x) => x.frio);
  const ver = F.find(([t]) => t === filtro)[1].filter((x) => !est.frios || filtro !== 'En proceso' || x.frio);
  return { L, F, filtro, EP, frios, ver };
}
// ---------------- Distribuidores, computer (kit: fy.distrib_comp). est: { filtro, frios, elegido, todos } ----------------
export function distribComp(D, est = {}) {
  const yo = D.yo, V = vistaDistrib(D, est), n = est.todos ? 999 : 12, el = est.elegido === null ? null : (est.elegido && V.L.find((x) => x.k === norm(est.elegido))) || V.ver[0] || null, f = el ? fichaLugar(D, el, est, false) : null, tu = !yo.admin;
  return { titulo: 'Distribuidores', buzon: buzon(D), quien: quien(yo).etiqueta, panel: '', pestanas: PRT, boton: 'Nuevo distribuidor',
    banda: [{ l: tu ? 'Los que llevas, en proceso' : 'En proceso', v: String(V.EP.length), t: V.EP.length ? `${V.frios.length ? `${plural(V.frios.length, 'frío', 'fríos')}: sin contacto en más de 30 días. ` : ''}${V.EP.length === 1 ? 'Vale' : `Los ${V.EP.length} valen`} ${peso(sumar(V.EP, (x) => x.valor.anual))} al año.` : 'Ninguno en proceso.', pct: null, pace: null, tono: V.frios.length ? 'a' : null },
      { l: 'Catalogados', v: String(V.F[2][1].length), t: V.F[2][1].length ? `${esc(lista(V.F[2][1].slice(0, 2).map((x) => x.nombre)))}${V.F[2][1].length > 2 ? ` y ${V.F[2][1].length - 2} más` : ''}.` : 'Ninguno nos tiene en su catálogo todavía.', pct: null, pace: null, tono: null },
      { l: 'Por contactar', v: String(V.F[0][1].length), t: 'Identificados, sin primer contacto.', pct: null, pace: null, tono: null }, { l: 'Rechazados', v: String(V.F[3][1].length), t: 'Dijeron que no, o no nos convienen.', pct: null, pace: null, tono: null }],
    filtros: V.F.map(([t, X, k]) => [t, X.length, k]), filtro: V.filtro, frios: V.filtro === 'En proceso' && V.frios.length ? [V.frios.length, !!est.frios] : null,
    pista: `El que lleva más tiempo sin contacto primero. Sale de ${D.dist_fuente === 'hoja' ? 'la pestaña Distribuidores de la hoja del CRM' : 'el archivo de distribuidores de Carlos'} y de los contactos registrados.`, resto: V.ver.length > n ? `Ver los ${V.ver.length}` : '', vacio: 'Ningún distribuidor en esta lista.',
    titulos: ['Distribuidor', 'Zona', 'Avance', 'Último contacto', 'Valor al año', 'Siguiente paso', 'Quién lo lleva'], filas: V.ver.slice(0, n).map((x) => filaP(x, el)), ficha: f ? soloFicha(f) : null, elegido: el ? el.nombre : '', tel: f ? f.tel : '', lugar: f ? f.lugar : null };
}
/** Distribuidores on the phone (kit: fy.distrib_tel). est: { filtro, todos } */
export function distribTel(D, est = {}) {
  const yo = D.yo, V = vistaDistrib(D, est), n = est.todos ? 999 : 20, tu = !yo.admin;
  return { titulo: 'Distribuidores', buzon: buzon(D), pestanas: PRT, pie: null,
    banda: [[tu ? 'Los que llevas, en proceso' : 'En proceso', String(V.EP.length), V.EP.length ? `${V.EP.length === 1 ? 'Vale' : 'Valen'} ${peso(sumar(V.EP, (x) => x.valor.anual))} al año si ${V.EP.length === 1 ? 'compra' : 'compran'}.${V.frios.length ? ` ${plural(V.frios.length, 'frío', 'fríos')}.` : ''}` : 'Ninguno en proceso.', V.frios.length ? 'a' : null],
      ['Catalogados', String(V.F[2][1].length), V.F[2][1].length ? 'Ya nos tienen en su catálogo.' : 'Ninguno todavía.', null], ['Por contactar', String(V.F[0][1].length), 'Identificados, sin primer contacto.', null]],
    filtros: V.F.map(([t, X, k]) => [t, X.length, k]), filtro: V.filtro, pista: tu ? 'Solo los distribuidores que llevas tú. El que lleva más tiempo sin contacto primero.' : 'El que lleva más tiempo sin contacto primero.', vacio: 'Ninguno en esta lista.',
    resto: V.ver.length > n ? `Ver los ${V.ver.length}` : '', filas: V.ver.slice(0, n).map((x) => filaTel(x, '#/prospectos/distribuidores/')) };
}
