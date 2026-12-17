// Lo que pide Dirección on real data: what Eric or Carlos asked of each person (tasks created by someone else), in the shape
// the kit's screens take (kit/fg.js). Pure: the model and what is chosen in, the screen's data out. Text a person typed is
// escaped here.
import { esc, dias, plural, corta, DIA, MES, utc, fechaCorta, pidio, diaLargo, parrafos, momento, hiloTarea } from './vivo.js';
import { GENTE } from './num.js';
import { lunesDe, sumaDias } from '../regla.js';

export const ORDENES = [['Para cuándo', 'Lo vencido primero, luego hoy, esta semana y después.'], ['Prioridad', 'Alta, normal, baja; dentro de cada una, por fecha.'],
  ['Quién la pidió', 'Eric, luego Carlos.'], ['Iniciativa', '']];
const PRIO = { Alta: 0, Normal: 1, Baja: 2 }, mes3 = (s) => `${+s.slice(8, 10)} ${MES[+s.slice(5, 7) - 1].slice(0, 3)}`;
const primer = (n) => String(n || '').trim().split(/\s+/)[0].toLowerCase();
/** Who asked for a task, by first name ('Eric' for the owner's logins). */
export const deQuien = (t) => pidio(t.creada_por);
/** Was this task asked by someone else (and not written by its own person for themself)? */
export const esPedido = (t) => t.tipo !== 'seguimiento' && !!t.creada_por && primer(pidio(t.creada_por)) !== primer(t.persona);
/** A follow-up of one account that Spark drew from the CRM (migration 0028): its own list, never "Lo que pide Dirección". */
export const esSeguimiento = (t) => t.tipo === 'seguimiento';
const cuandoPidio = (t, hoy) => { if (!t.creada) return ''; const d = dias(t.creada, hoy); return d === 0 ? 'hoy' : d === 1 ? 'ayer' : `el ${mes3(t.creada)}`; };
/** The date chip of a task: what it says and its tone. */
export function vence(t, hoy) {
  if (t.estado === 'hecha') return [`Hecha el ${mes3(t.hecha_fecha || t.vence)}`, (t.hecha_fecha || '') <= t.vence ? 'g' : 'a'];
  const d = dias(hoy, t.vence);
  return d < 0 ? [`Vencida ${plural(-d, 'día', 'días')}`, 'r'] : d === 0 ? ['Hoy', 'a'] : [fechaCorta(t.vence, hoy), d === 1 ? 'a' : 'n'];
}
/** When the person opened it, said for Dirección. */
export function vio(t, hoy) {
  if (t.estado === 'hecha') return vence(t, hoy);
  if (t.pide_fecha) return ['Pide otra fecha', 'a'];
  if (t.pregunta && !t.respuesta) return ['Preguntó algo', 'a'];
  if (!t.vista) return ['Sin abrir', 'a'];
  const m = momento(t.vista).dia, d = dias(m, hoy);
  return [d === 0 ? 'Abierta hoy' : d === 1 ? 'Abierta ayer' : `Abierta el ${mes3(m)}`, 'n'];
}
// The group a task falls in, for each way of sorting, in order.
function grupoDe(t, orden, hoy) {
  if (orden === 'Prioridad') return [PRIO[t.prioridad || 'Normal'] ?? 1, t.prioridad || 'Normal'];
  if (orden === 'Quién la pidió') { const q = deQuien(t); return [q === 'Eric' ? 0 : 1, q]; }
  if (orden === 'Iniciativa') return [t.lote ? 0 : 1, t.lote || 'Sin iniciativa'];
  const d = dias(hoy, t.vence), dom = sumaDias(lunesDe(hoy), 6);
  return d < 0 ? [0, 'Vencida'] : d === 0 ? [1, 'Hoy'] : t.vence <= dom ? [2, 'Esta semana'] : [3, 'Después'];
}
const ordena = (L, orden, hoy) => [...L].sort((a, b) => { const x = grupoDe(a, orden, hoy), y = grupoDe(b, orden, hoy);
  return x[0] - y[0] || String(x[1]).localeCompare(String(y[1]), 'es') || (a.vence < b.vence ? -1 : a.vence > b.vence ? 1 : a.id - b.id); });
const hechas = (L) => [...L].sort((a, b) => ((a.hecha_fecha || '') < (b.hecha_fecha || '') ? 1 : -1));
/** What is chosen in the one control: est.pOrden, est.pMostrar, est.pIni. */
export const eleccion = (est) => ({ orden: est.pOrden || 'Para cuándo', mostrar: est.pMostrar || 'Por hacer', ini: est.pIni || '' });
const textoOrden = (e) => `por ${{ 'Para cuándo': 'fecha', Prioridad: 'prioridad', 'Quién la pidió': 'quién la pidió', Iniciativa: 'iniciativa' }[e.orden]}, ${e.mostrar === 'Hechas' ? 'las hechas' : e.ini ? esc(e.ini) : 'todas'}`;

// The asks of one person (or, for Dirección, of everyone or one person).
export function pedidosDe(D, persona) {
  return (D.tareas || []).filter((t) => esPedido(t) && (!persona || t.persona === persona));
}

// ---------------- The person's block on top of Inicio, phone (kit: fg.pide_tel) ----------------
const MAX = 8;
export function pideTel(D, est = {}) {
  const hoy = D.hoy, p = D.yo.persona, e = eleccion(est), T = pedidosDe(D, p), A = T.filter((t) => t.estado !== 'hecha'), H = T.filter((t) => t.estado === 'hecha');
  const L = (e.mostrar === 'Hechas' ? hechas(H) : ordena(A.filter((t) => !e.ini || t.lote === e.ini), e.orden, hoy));
  const fila = (t) => { const [due, tono] = vence(t, hoy);
    return { k: String(t.id), titulo: esc(t.titulo), de: deQuien(t), cuando: cuandoPidio(t, hoy), due, tono, prio: t.prioridad || 'Normal', ini: esc(t.lote || ''), nueva: !t.vista && t.estado !== 'hecha',
      extra: t.respuesta && t.estado !== 'hecha' ? [`${deQuien(t)} te contestó`, 'acc'] : t.pide_fecha && t.estado !== 'hecha' ? ['Pediste otra fecha', 'n'] : null }; };
  const vistas = L.slice(0, MAX), grupos = [];
  for (const t of vistas) { const g = e.mostrar === 'Hechas' ? 'Hechas' : grupoDe(t, e.orden, hoy)[1], n = e.mostrar === 'Hechas' ? L.length : L.filter((x) => grupoDe(x, e.orden, hoy)[1] === g).length;
    const G = grupos.find((x) => x[0] === g); if (G) G[2].push(fila(t)); else grupos.push([g, n, [fila(t)]]); }
  const lunes = lunesDe(hoy), semana = H.filter((t) => (t.hecha_fecha || '') >= lunes).length, quienes = [...new Set(A.map(deQuien))].sort((a, b) => (a === 'Eric' ? -1 : b === 'Eric' ? 1 : 0));
  const faltan = L.length - vistas.length;
  return { cuenta: e.mostrar === 'Hechas' ? plural(H.length, 'hecha', 'hechas') : `${A.length} por hacer`,
    nota: quienes.length ? `${quienes.join(' y ')}. ${quienes.length > 1 ? 'Ven' : 'Ve'} cuándo la abres y cuándo la terminas.` : 'Lo que te pidan Eric o Carlos llega aquí, con su nombre.',
    orden: textoOrden(e), grupos,
    hechas: e.mostrar === 'Hechas' ? 'Las más recientes primero' : semana ? `${plural(semana, 'hecha', 'hechas')} esta semana` : 'Ninguna hecha esta semana',
    ver: faltan > 0 ? `Ver las ${L.length}` : e.mostrar === 'Hechas' ? 'Ver las por hacer' : H.length ? 'Ver las hechas' : '', ir: faltan > 0 ? '#/tareas' : '',
    vacio: e.mostrar === 'Hechas' ? 'Todavía no hay tareas hechas.' : e.ini ? 'Nada por hacer en esa iniciativa.' : 'Dirección no te ha pedido nada por ahora.' };
}

// The tasks a person wrote for themself (Carlos, who manages and also sells), under "Tus pendientes".
export function mias(D) {
  const hoy = D.hoy, L = (D.tareas || []).filter((t) => t.persona === D.yo.persona && !esPedido(t) && !esSeguimiento(t) && t.estado !== 'hecha').sort((a, b) => (a.vence < b.vence ? -1 : 1));
  return { enlace: '', ir: '', filas: L.slice(0, 5).map((t) => { const [cuando, tono] = vence(t, hoy); return { k: String(t.id), titulo: esc(t.titulo), sub: 'La agregaste tú', cuando, tono, prioridad: t.prioridad || 'Normal', campana: esc(t.lote || '') }; }) };
}

// ---------------- The sort-and-filter sheet (kit: fg.orden_hoja) ----------------
export function ordenHoja(D, est = {}, persona = D.yo.persona) {
  const e = eleccion(est), T = pedidosDe(D, persona), A = T.filter((t) => t.estado !== 'hecha'), H = T.filter((t) => t.estado === 'hecha'), lunes = lunesDe(D.hoy);
  const inis = [...new Set(A.map((t) => t.lote).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
  const n = e.mostrar === 'Hechas' ? H.length : A.filter((t) => !e.ini || t.lote === e.ini).length;
  return { sub: persona === D.yo.persona && !D.yo.dueno ? 'Lo que te pide Dirección' : 'Lo que pediste',
    ordenes: ORDENES.map(([t, s]) => [t, s, e.orden === t]),
    mostrar: [['Por hacer', String(A.length), e.mostrar === 'Por hacer'], ['Hechas', `${H.filter((t) => (t.hecha_fecha || '') >= lunes).length} esta semana`, e.mostrar === 'Hechas']],
    iniciativas: [['Todas', !e.ini], ...inis.map((i) => [esc(i), e.ini === i])], ver: n ? `Ver ${plural(n, 'tarea', 'tareas')}` : 'Cerrar' };
}

// ---------------- One ask, open: the person's sheet (kit: fg.pedido_hoja) ----------------
export function pedidoHoja(D, id, est = {}) {
  const hoy = D.hoy, t = (D.tareas || []).find((x) => x.id === id && x.persona === D.yo.persona);
  if (!t) return null;
  const de = deQuien(t), d = dias(hoy, t.vence), hecha = t.estado === 'hecha', larga = `${DIA[utc(t.vence).getUTCDay()]} ${+t.vence.slice(8, 10)}`;
  const cuando = hecha ? [`Hecha el ${diaLargo(t.hecha_fecha)}`, `Era para el ${larga}`, t.hecha_fecha <= t.vence ? 'g' : 'a']
    : d < 0 ? [`Vencida hace ${plural(-d, 'día', 'días')}`, `Era para el ${larga}`, 'r'] : d === 0 ? ['Vence hoy', `Hoy, ${larga}`, 'a'] : [`En ${plural(d, 'día', 'días')}`, `Para el ${larga}`, d <= 2 ? 'a' : 'n'];
  const mismas = (D.tareas || []).filter((x) => t.lote && x.lote === t.lote), m = t.vista ? momento(t.vista) : null;
  return { hilo: hiloTarea(D, t, est), kicker: `Te la pidió ${de}${t.creada ? ` · el ${+t.creada.slice(8, 10)} de ${MES[+t.creada.slice(5, 7) - 1]}` : ''}`, titulo: esc(t.titulo), de, cuando, detalle: parrafos(t.detalle),
    ini: t.lote ? { nombre: esc(t.lote), texto: `Va en ${mismas.filter((x) => x.estado === 'hecha').length} de ${plural(mismas.length, 'tarea', 'tareas')}.` } : null,
    prio: t.prioridad || 'Normal', cuenta: esc(t.cuenta || 'Ninguna en particular'),
    ve: [`${de} la ve`, m ? `Abierta ${dias(m.dia, hoy) === 0 ? 'hoy' : dias(m.dia, hoy) === 1 ? 'ayer' : `el ${mes3(m.dia)}`}, ${m.hora}` : 'Todavía no la abres'],
    pide: t.pide_fecha && !hecha ? [`Pediste moverla al ${diaLargo(t.pide_fecha)} de ${MES[+t.pide_fecha.slice(5, 7) - 1]}. ${de} todavía no contesta.`, 'a'] : null,
    pregunta: t.pregunta ? [esc(t.pregunta), esc(t.respuesta || '')] : null,
    hecha, nota: hecha ? parrafos(t.nota) : esc(est.nota || ''), error: esc(est.error || ''), cierre: !!est.cierre };
}
// The same, on the computer's card (kit: fg.pide_acciones).
export function pideAcciones(D, t) {
  const de = deQuien(t);
  return { de, pide: t.pide_fecha && t.estado !== 'hecha' ? `Pediste moverla al ${diaLargo(t.pide_fecha)} de ${MES[+t.pide_fecha.slice(5, 7) - 1]}. ${de} todavía no contesta.` : '',
    pregunta: t.pregunta ? [esc(t.pregunta), esc(t.respuesta || '')] : [], hecha: t.estado === 'hecha' };
}
// What the person asked on a task, for Dirección (kit: fg.respuesta_pide). h: the buttons' height (44 on the phone).
export function respuestaPide(D, t, est = {}, h = 40) {
  const cuando = (iso) => { if (!iso) return ''; const m = momento(iso), d = dias(m.dia, D.hoy); return d === 0 ? 'hoy' : d === 1 ? 'ayer' : `el ${mes3(m.dia)}`; };
  return { h, fecha: t.pide_fecha && t.estado !== 'hecha' ? [`${esc(t.persona)} pide moverla al ${diaLargo(t.pide_fecha)} de ${MES[+t.pide_fecha.slice(5, 7) - 1]}`, esc(t.pide_motivo || '')] : null,
    pregunta: t.pregunta ? [`Pregunta de ${esc(t.persona)} · ${cuando(t.pregunta_cuando)}`, esc(t.pregunta), esc(t.respuesta || '')] : null, texto: esc(est.respuesta || ''), error: esc(est.errorResp || '') };
}

// ---------------- Dirección: the table of asks on the computer (kit: fg.pedidos_comp) ----------------
export function pedidosComp(D, est = {}, persona = '') {
  const hoy = D.hoy, dir = !!D.yo.admin && !(persona && persona === D.yo.persona && !D.yo.dueno), e = eleccion(est);
  const quien = dir ? persona : D.yo.persona, T = pedidosDe(D, quien), A = T.filter((t) => t.estado !== 'hecha'), H = T.filter((t) => t.estado === 'hecha');
  const L = e.mostrar === 'Hechas' ? hechas(H) : ordena(A.filter((t) => !e.ini || t.lote === e.ini), e.orden, hoy), N = 8;
  const filas = L.slice(0, N).map((t) => { const [due, tono] = vence(t, hoy); return { k: String(t.id), due, tono, titulo: esc(t.titulo), ini: t.estado === 'hecha' && t.nota ? `Respondió: ${esc(corta(t.nota, 160))}` : esc(t.lote || ''), para: esc(t.persona), de: deQuien(t), vio: vio(t, hoy), prio: t.prioridad || 'Normal' }; });
  const por = GENTE.map((p) => [p, A.filter((t) => t.persona === p).length]).filter(([, n]) => n);
  return { titulo: dir ? 'Lo que pediste' : 'Lo que te pide Dirección', cuenta: String(e.mostrar === 'Hechas' ? H.length : A.length), dir, pedir: dir,
    controles: [['Ordenar', e.orden], ['Iniciativa', e.ini ? esc(e.ini) : 'Todas'], ['Mostrar', e.mostrar]],
    nota: dir ? 'Lo vencido primero. A cada quien le llega arriba de su Inicio, con tu nombre; "La vio" dice si ya la abrió.'
      : 'Lo vencido primero. Eric y Carlos ven cuándo la abres y cuándo la terminas.',
    filas, pie: e.mostrar === 'Hechas' ? `${plural(H.length, 'hecha', 'hechas')} en total` : dir && !quien ? por.map(([p, n], i) => (i ? `${p} ${n}` : `${p} ${n} por hacer`)).join(' · ') || 'Nada por hacer' : `${A.length} por hacer`,
    ver: L.length > N ? `Ver las ${L.length}` : '', ir: L.length > N ? '#/tareas' : '', vacio: dir ? 'No has pedido nada que siga abierto.' : 'Dirección no te ha pedido nada por ahora.' };
}

// Who delivers: of what was due this month until today, how much was done by its date (kit: fg.cumple_card).
export function cumple(D) {
  const hoy = D.hoy, ini = hoy.slice(0, 8) + '01';
  const filas = GENTE.map((p) => {
    const T = pedidosDe(D, p), V = T.filter((t) => t.vence >= ini && t.vence <= hoy), a = V.filter((t) => t.estado === 'hecha' && (t.hecha_fecha || '') <= t.vence).length;
    const venc = T.filter((t) => t.estado !== 'hecha' && t.vence < hoy).length, sin = T.filter((t) => t.estado !== 'hecha' && !t.vista).length;
    const n = [venc && plural(venc, 'vencida', 'vencidas'), sin && `${sin} sin abrir`].filter(Boolean).join(', ');
    return [p, a, V.length, n || 'Al día', n ? (venc ? 'r' : 'a') : 'g'];
  }).filter(([, , t, n]) => t || n !== 'Al día');
  return filas.length ? { mes: MES[+hoy.slice(5, 7) - 1], nota: 'Lo que pide Carlos cuenta igual. La revisión del lunes empieza por aquí.', filas } : null;
}

// Dirección on the phone: what it asked, the next ones first (kit: fg.pediste_tel).
export function pedisteTel(D) {
  const hoy = D.hoy, A = ordena(pedidosDe(D, '').filter((t) => t.estado !== 'hecha'), 'Para cuándo', hoy), venc = A.filter((t) => t.vence < hoy).length, sin = A.filter((t) => !t.vista).length;
  return { cuenta: `${A.length} por hacer`, nota: [venc && plural(venc, 'vencida', 'vencidas'), sin && `${sin} sin abrir`].filter(Boolean).join(' y ').replace(/^./, (c) => c.toUpperCase()) + (venc || sin ? '.' : 'Todo va a tiempo.'),
    pedir: '#/inicio/+pedir', ver: A.length > 5 ? `Ver las ${A.length}` : '', ir: A.length > 5 ? '#/tareas' : '', vacio: 'No has pedido nada que siga abierto.',
    filas: A.slice(0, 5).map((t) => { const [due, tono] = vence(t, hoy); return { k: String(t.id), titulo: esc(t.titulo), para: esc(t.persona), due, tono, vio: vio(t, hoy), prio: t.prioridad || 'Normal' }; }) };
}

// ---------------- The Monday review starts here: what was asked and is late or still unopened ----------------
const atorados = (D) => ordena(pedidosDe(D, '').filter((t) => t.estado !== 'hecha' && (t.vence < D.hoy || !t.vista)), 'Para cuándo', D.hoy);
const totalLunes = (D) => { const A = pedidosDe(D, '').filter((t) => t.estado !== 'hecha'); return { A, venc: A.filter((t) => t.vence < D.hoy).length, sin: A.filter((t) => !t.vista).length }; };
/** Its count for the review's first step. */
export const cuentaLunes = (D) => atorados(D).length;
/** On the computer (kit: fg.pedidos_comp, without its controls). */
export function pedidosLunes(D) {
  const hoy = D.hoy, L = atorados(D), N = 8, { A, venc, sin } = totalLunes(D);
  const por = GENTE.map((p) => [p, L.filter((t) => t.persona === p).length]).filter(([, n]) => n);
  return { titulo: '1. Lo que se pidió: lo vencido y lo sin abrir', cuenta: String(L.length), dir: true, pedir: false, controles: [],
    nota: `De ${plural(A.length, 'cosa por hacer', 'cosas por hacer')} que pidieron Eric y Carlos, ${[venc && plural(venc, 'está vencida', 'están vencidas'), sin && `${sin} sin abrir`].filter(Boolean).join(' y ') || 'nada va tarde'}. Lo más viejo primero.`,
    filas: L.slice(0, N).map((t) => { const [due, tono] = vence(t, hoy); return { k: String(t.id), due, tono, titulo: esc(t.titulo), ini: esc(t.lote || ''), para: esc(t.persona), de: deQuien(t), vio: vio(t, hoy), prio: t.prioridad || 'Normal' }; }),
    pie: por.map(([p, n]) => `${p} ${n}`).join(' · '), ver: 'Ver todo lo que se pidió', ir: '#/inicio', vacio: 'Nada vencido ni sin abrir: todo lo que se pidió va a tiempo.' };
}
/** On the phone (kit: fg.pediste_tel, titled for the review, without "Pedir algo"). */
export function pedidosLunesTel(D) {
  const hoy = D.hoy, L = atorados(D), { A, venc, sin } = totalLunes(D);
  return { titulo: '1. Lo que se pidió', sin_pedir: true, cuenta: `${L.length} de ${A.length}`, pedir: '',
    nota: [venc && plural(venc, 'vencida', 'vencidas'), sin && `${sin} sin abrir`].filter(Boolean).join(' y ').replace(/^./, (c) => c.toUpperCase()) + (venc || sin ? '. Lo más viejo primero.' : 'Todo va a tiempo.'),
    ver: L.length > 5 ? `Ver las ${L.length}` : '', ir: L.length > 5 ? '#/tareas' : '', vacio: 'Nada vencido ni sin abrir.',
    filas: L.slice(0, 5).map((t) => { const [due, tono] = vence(t, hoy); return { k: String(t.id), titulo: esc(t.titulo), para: esc(t.persona), due, tono, vio: vio(t, hoy), prio: t.prioridad || 'Normal' }; }) };
}

// ---------------- Seguimientos del CRM: the follow-ups Spark drew from the CRM, in a folded list (kit: fg.seg_bloque) ----------------
/** For a person (their own) or, for Dirección, the team's (persona ''). est.segAbierto: unfolded. */
// The account under a follow-up's title: its name as the directory writes it ("hotel barbaro" is how the task keeps it), and
// nothing when the title already starts with it ("Hotel Bárbaro: respuesta a la propuesta...").
const nN = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
export function cuentaDe(D, t) {
  const c = nN(t.cuenta); if (!c) return '';
  if (nN(t.titulo).startsWith(c)) return '';
  const d = (D.directorio || []).find((x) => x.clave === c || nN(x.nombre) === c);
  return d ? d.nombre : t.cuenta;
}

export function segBloque(D, est = {}, persona = D.yo.persona, tel = false) {
  const hoy = D.hoy, A = ordena((D.tareas || []).filter((t) => esSeguimiento(t) && t.estado !== 'hecha' && (!persona || t.persona === persona)), 'Para cuándo', hoy);
  if (!A.length) return null;
  const venc = A.filter((t) => t.vence < hoy).length, N = tel ? 8 : 10, equipo = !persona;
  return { tel, abierto: !!est.segAbierto, titulo: 'Seguimientos del CRM', cuenta: String(A.length), tono: venc ? 'r' : 'n',
    nota: `${venc ? `${plural(venc, 'vencido', 'vencidos')}. ` : ''}Spark los sacó del CRM: reconectar, el 8%, cobranza y seguimientos atrasados. No son pedidos de Dirección; cada uno está también en la ficha de su cuenta.`,
    filas: A.slice(0, N).map((t) => { const [due, tono] = vence(t, hoy); return { k: String(t.id), titulo: esc(t.titulo), sub: esc([cuentaDe(D, t), equipo ? t.persona : '', t.lote].filter(Boolean).join(' · ')), due, tono }; }),
    ver: 'Verlos con sus cuentas', ir: '#/cuentas/seguimiento' };
}
