// Plan on real data, in the shape the kit's screens take (kit/fz.js): the Monday review, the 90-day plan, the events and
// what Dirección shares (promotions, goals, the budget, documents). Dirección sees the four pages; a rep, his events and
// the promotions (the worker sends him no plan and no review). Pure; what a person typed is escaped here.
import { esc, plural, MES, DIA, utc, dias, corta, buzon, quien, fechaCorta, haceCuanto, parrafos } from './vivo.js';
import { GENTE, CASA, neto, peso, sumar, pc, ventas, semanal, semDe, abiertasDe } from './num.js';
import { lunesDe, sumaDias, SEMANA_PCT } from '../regla.js';
import { cuentaLunes } from './pide.js';

const dm = (d) => `${+d.slice(8, 10)} ${MES[+d.slice(5, 7) - 1].slice(0, 3)}`, may = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const diaMes = (d) => `${+d.slice(8, 10)} de ${MES[+d.slice(5, 7) - 1]}`, larga = (d) => `${may(DIA[utc(d).getUTCDay()])} ${diaMes(d)}`;
const esF = (d) => /^\d{4}-\d\d-\d\d$/.test(d || ''), enc = encodeURIComponent;
// Plan opens on the 90-day plan (its initiatives, everyone's); the Monday review is the last page, for administrators.
const PT = ['Plan de 90 días', 'Promociones y estrategia', 'Eventos', 'Revisión del lunes'], PT_DIR = ['90 días', 'Promociones', 'Eventos', 'Lunes'], PT_REP = ['Plan de 90 días', 'Promociones y estrategia', 'Eventos'];
/** Whether this person has the Monday review: an administrator, once the worker sends it (the owner always; the others when the plan is shown). */
export const hayLunes = (D) => !!D.yo.admin && !!D.lunes;
/** The pages of Plan for whoever is signed in. */
export const pestanasPlan = (D, tel) => (D.yo.admin ? (tel ? PT_DIR : PT).slice(0, hayLunes(D) ? 4 : 3) : PT_REP);
const base = (D, tel) => (tel ? { buzon: buzon(D), pestanas: pestanasPlan(D, true) } : { buzon: buzon(D), quien: quien(D.yo).etiqueta, panel: '', pestanas: pestanasPlan(D, false) });
const QUITAR = 'Toca otra vez para quitar', lista = (A) => (A.length <= 1 ? A.join('') : `${A.slice(0, -1).join(', ')} y ${A[A.length - 1]}`);

// ---------------- Plan de 90 días ----------------
const GRUPOS = [['Vencidos', 'r'], ['Esta semana', 'a'], ['Después', 'n'], ['Hechos', 'g']];
const grupoDe = (c, hoy) => (c.estado === 'hecho' ? 'Hechos' : !esF(c.fecha) ? 'Después' : c.fecha < hoy ? 'Vencidos' : dias(hoy, c.fecha) <= 7 ? 'Esta semana' : 'Después');
const cuandoDe = (c, hoy) => { if (c.estado === 'hecho') return [esF(c.hecho_fecha) ? `Hecho ${fechaCorta(c.hecho_fecha, hoy).toLowerCase()}` : 'Hecho', 'g']; if (!esF(c.fecha)) return ['Sin fecha', 'n'];
  const d = dias(hoy, c.fecha); return d < 0 ? [`Vencido ${plural(-d, 'día', 'días')}`, 'r'] : d === 0 ? ['Hoy', 'a'] : [fechaCorta(c.fecha, hoy), 'n']; };
/** Whether the person may mark a commitment done: Dirección, or whose it is. Only the owner changes the plan itself. */
export const puedeCerrar = (D, c) => !!D.yo.admin || c.persona === D.yo.persona;
export const compromisoDe = (D, id) => (D.plan || []).find((c) => String(c.id) === String(id)) || null;
/** Whose a commitment may be: Dirección and the team first, then whoever else the plan names. */
export const gentePlan = (D) => { const P = D.plan || [], R = (D.reglas || {}).plan_gente || [], B = ['Dirección', ...GENTE]; return [...B, ...R.filter((g) => !B.includes(g) && P.some((c) => c.persona === g))]; };
// The commitments in view: of the person chosen, in the group chosen, the one due first on top (the done ones, the latest first).
function vistaPlan(D, est) {
  const hoy = D.hoy, P = D.plan || [], gente = [...new Set([...gentePlan(D), ...P.map((c) => c.persona)])].filter((g) => P.some((c) => c.persona === g));
  const persona = gente.includes(est.persona) ? est.persona : '', L = P.filter((c) => !persona || c.persona === persona);
  const G = GRUPOS.map(([g, k]) => [g, L.filter((c) => grupoDe(c, hoy) === g), k]);
  for (const [g, X] of G) X.sort((a, b) => (g === 'Hechos' ? (a.hecho_fecha < b.hecho_fecha ? 1 : a.hecho_fecha > b.hecho_fecha ? -1 : b.id - a.id) : (a.fecha || '9') < (b.fecha || '9') ? -1 : (a.fecha || '9') > (b.fecha || '9') ? 1 : a.id - b.id));
  const filtro = G.some(([g]) => g === est.filtro) ? est.filtro : G[1][1].length ? 'Esta semana' : G[0][1].length ? 'Vencidos' : G[2][1].length ? 'Después' : G[3][1].length ? 'Hechos' : 'Esta semana';
  return { hoy, P, L, G, gente, persona, filtro, ver: G.find(([g]) => g === filtro)[1], ocultos: P.filter((c) => !c.visible).length };
}
function bandaPlan(V) {
  const { L, G, hoy } = V, he = G[3][1].length, ve = G[0][1], se = G[1][1], F = L.filter((c) => esF(c.fecha)).map((c) => c.fecha).sort(), piden = L.filter((c) => esF(c.fecha) && c.fecha <= hoy).length, dir = se.filter((c) => c.persona === 'Dirección').length;
  return [['Compromisos', String(L.length), F.length ? `${dm(F[0])} al ${dm(F[F.length - 1])}` : 'Ninguno todavía', null, null, null],
    ['Hechos', [he, L.length], L.length ? `A esta altura el plan pide ${piden}` : 'Sin compromisos', L.length ? pc(he, L.length) : null, L.length ? pc(piden, L.length) : null, null],
    ['Vencidos', String(ve.length), ve.length ? `El más viejo, del ${dm(ve[0].fecha)}` : 'Nada vencido', null, null, ve.length ? 'r' : null],
    ['Vencen en siete días', String(se.length), se.length ? (dir ? `${dir} ${dir === 1 ? 'es' : 'son'} de Dirección` : `El primero, ${dias(hoy, se[0].fecha) === 0 ? 'hoy' : `el ${dm(se[0].fecha)}`}`) : 'Nada esta semana', null, null, se.length ? 'a' : null]];
}
// What the card and the sheet say of a commitment.
function fichaC(D, c, est) {
  const yo = D.yo, hoy = D.hoy, [t, k] = cuandoDe(c, hoy), hecho = c.estado === 'hecho', quita = est.quitar === c.id;
  const cuando = !esF(c.fecha) ? 'Sin fecha' : hecho ? `Era para el ${dm(c.fecha)}` : k === 'r' ? `<b>${t}</b>: era para el ${dm(c.fecha)}` : k === 'a' ? `<b>Hoy</b>, ${dm(c.fecha)}` : `<b>${larga(c.fecha)}</b>`;
  return { antes: `${esc(c.persona)} · Plan de 90 días`, nombre: esc(c.titulo), guardado: est.guardado ? 'Guardado.' : '', error: esc(est.error || ''), etiquetas: [[t, k], ...(yo.dueno && !c.visible ? [['Solo tú', 'n']] : [])],
    datos: [['Se mide', esc(c.medida) || 'Sin medida escrita'], ['Para cuándo', cuando], ...(c.etapa ? [['Etapa', esc(c.etapa)]] : []), ...(hecho ? [['Hecho', `${esF(c.hecho_fecha) ? `El ${dm(c.hecho_fecha)}` : 'Sí'}${c.hecho_por ? `, por ${esc(c.hecho_por)}` : ''}`]] : []),
      ...(yo.dueno ? [['Quién lo ve', c.visible ? 'Todo el equipo' : 'Solo tú']] : [])],
    botones: [...(puedeCerrar(D, c) ? [hecho ? ['Reabrir', null, 'sec'] : ['Marcar hecho', 'check', 'pri']] : []), ...(yo.dueno && !hecho ? [['Cambiar fecha', 'cal', 'sec']] : [])],
    nota: hecho && c.nota ? ['Qué quedó hecho y dónde se ve', parrafos(c.nota)] : null,
    enlaces: yo.dueno ? [['Editar', ''], [c.visible ? 'Ocultar al equipo' : 'Mostrar al equipo', ''], [quita ? `${QUITAR}lo` : 'Quitar', '']] : [], id: c.id, visible: !!c.visible };
}
/** The 90-day plan on the computer (kit: fz.plan_comp). est: { filtro, persona, elegido: an id or null, todos, quitar } */
export function planComp(D, est = {}) {
  const yo = D.yo, V = vistaPlan(D, est), B = bandaPlan(V), n = est.todos ? 999 : 30, el = est.elegido === null ? null : V.P.find((c) => String(c.id) === String(est.elegido)) || V.ver[0] || null, f = el ? fichaC(D, el, est) : null;
  const mixto = V.ocultos > 0 && V.ocultos < V.P.length;
  return { ...base(D, false), titulo: 'Plan de 90 días', boton: yo.dueno ? 'Agregar compromiso' : '',
    banda: B.map(([l, v, t, p, pace, k]) => ({ l, v: Array.isArray(v) ? `${v[0]} <span style="font-size: 17px; color: #c9c4b7;">de ${v[1]}</span>` : v, t, pct: p, pace, tono: k })),
    filtros: V.G.map(([g, X, k]) => [g, X.length, k]), filtro: V.filtro, personas: V.gente.length > 1 ? ['Todos', ...V.gente.map(esc)] : [], persona: esc(V.persona) || 'Todos',
    pista: yo.dueno && V.P.length && V.ocultos === V.P.length ? 'Por ahora solo tú ves este plan: el equipo ve un compromiso cuando lo muestras.' : '', vacio: V.P.length ? 'Ningún compromiso en esta lista.' : yo.dueno ? 'Todavía no hay compromisos.' : 'Dirección todavía no muestra compromisos del plan.',
    resto: V.ver.length > n ? `Ver los ${V.ver.length}` : '',
    filas: V.ver.slice(0, n).map((c) => { const [t, k] = cuandoDe(c, V.hoy); return { titulo: esc(c.titulo) + (yo.dueno && mixto && !c.visible ? ' <span style="font-weight: 400; color: #655f56;">· solo tú</span>' : ''), quien: esc(c.persona), mide: esc(corta(c.medida, 90)), cuando: t, k, sel: !!el && el.id === c.id, clave: String(c.id) }; }),
    ficha: f ? { antes: f.antes, nombre: f.nombre, guardado: f.guardado, error: f.error, datos: f.datos, botones: f.botones, nota: f.nota, enlaces: f.enlaces } : null, elegido: el ? el.id : '', visible: f ? f.visible : false };
}
/** The plan on the phone (kit: fz.plan_tel). est: { filtro, persona, todos } */
export function planTel(D, est = {}) {
  const yo = D.yo, V = vistaPlan(D, est), B = bandaPlan(V), n = est.todos ? 999 : 30, F = V.L.filter((c) => esF(c.fecha)).map((c) => c.fecha).sort();
  return { ...base(D, true), titulo: 'Plan de 90 días', periodo: F.length ? `${diaMes(F[0])} al ${diaMes(F[F.length - 1])}` : '',
    banda: B.slice(1).map(([l, v, t, p, pace, k]) => [l, Array.isArray(v) ? `${v[0]} de ${v[1]}` : v, `${t}.`, p, pace, k]), filtros: V.G.map(([g, X, k]) => [g, X.length, k]), filtro: V.filtro,
    personas: V.gente.length > 1 ? ['Todos', ...V.gente.map(esc)] : [], persona: esc(V.persona) || 'Todos', pista: V.ver.length ? 'El que vence primero arriba. El círculo lo marca hecho; el texto abre el compromiso.' : '',
    vacio: V.P.length ? 'Ningún compromiso en esta lista.' : yo.dueno ? 'Todavía no hay compromisos.' : 'Dirección todavía no muestra compromisos del plan.',
    boton: yo.dueno ? 'Agregar compromiso' : '', filas: V.ver.slice(0, n).map((c) => { const [t, k] = cuandoDe(c, V.hoy); return [esc(c.titulo), `${esc(c.persona)}${c.medida ? ` · se mide: ${esc(corta(c.medida, 80))}` : ''}`, t, k, String(c.id)]; }) };
}
/** One commitment as a sheet (kit: fz.ficha_tel). */
export function compromisoTel(D, id, est = {}) {
  const c = compromisoDe(D, id); if (!c) return null;
  const f = fichaC(D, c, est);
  return { titulo: 'Compromiso', antes: f.antes, nombre: f.nombre, sub: '', guardado: f.guardado, error: f.error, etiquetas: f.etiquetas, botones: f.botones, celdas: [], datos: f.datos, nota: f.nota, enlaces: f.enlaces, id: c.id, visible: f.visible };
}

// ---------------- Eventos ----------------
export const FILTRO = 3;      // the sale expected in 60 days has to be at least this many times what the event costs, wine included
export const TIPOS_EVENTO = ['Feria o festival', 'Cata o cena maridaje', 'Capacitación', 'Visita de clientes a la bodega', 'Gira con distribuidor', 'Otro'];
export const reglasEv = (D) => ({ vino: (D.reglas || {}).botella_muestra || 200, tope: (D.reglas || {}).evento_tope || 10000 });
const GRUPOS_E = [['Por autorizar', 'a'], ['Autorizados', 'n'], ['Por reportar', 'r'], ['Cerrados', 'g'], ['No autorizados', 'n']];
const grupoE = (e, hoy) => (e.estado === 'solicitado' ? 'Por autorizar' : e.estado === 'rechazado' ? 'No autorizados' : e.estado === 'cerrado' ? 'Cerrados' : e.fecha < hoy ? 'Por reportar' : 'Autorizados');
export const veces = (a, b) => (b ? Math.round(a / b * 10) / 10 : 0);
const suyo = (D, e) => !!D.yo.persona && e.persona === D.yo.persona;
/** An event of the list this person sees (a rep, only the ones he asked for). */
export const eventoDe = (D, id) => (D.eventos || []).find((e) => String(e.id) === String(id) && (D.yo.admin || suyo(D, e))) || null;
/** What the person may do with an event: decide on it (never one's own, unless the owner; over the limit only the owner), close it, remove it. */
export function puedeEvento(D, e) {
  const yo = D.yo, R = reglasEv(D), total = (e.costo || 0) + (e.botellas || 0) * R.vino, abierto = e.estado === 'solicitado';
  return { decide: !!yo.admin && abierto && (!!yo.dueno || (!suyo(D, e) && total <= R.tope)), deDireccion: !!yo.admin && !yo.dueno && abierto && (suyo(D, e) || total > R.tope),
    cierra: ['aprobado', 'cerrado'].includes(e.estado) && (!!yo.admin || suyo(D, e)) && e.fecha <= D.hoy, quita: !!yo.dueno || (!!yo.admin && !suyo(D, e)) };
}
export const pasosEvento = (D) => { const R = reglasEv(D); return ['Se pide con números, 15 días antes: a quién vamos a ver, cuánto cuesta, cuántas botellas y qué venta se espera en 60 días.',
  `El filtro: venta esperada de al menos ${FILTRO} veces el costo, contando el vino a ${peso(R.vino)} por botella.`, `Quién decide: hasta ${peso(R.tope)} con el vino, la dirección comercial; más, Dirección.`,
  'Se cierra en 7 días: contactos con nombre, botellas usadas y venta. Sin cierre no se autoriza el siguiente.']; };
function vistaEventos(D, est) {
  const hoy = D.hoy, yo = D.yo, R = reglasEv(D), E = (D.eventos || []).filter((e) => yo.admin || suyo(D, e)).map((e) => ({ ...e, total: (e.costo || 0) + (e.botellas || 0) * R.vino }));
  const G = GRUPOS_E.map(([g, k]) => [g, E.filter((e) => grupoE(e, hoy) === g).sort((a, b) => (g === 'Cerrados' || g === 'No autorizados' ? (a.fecha < b.fecha ? 1 : -1) : a.fecha < b.fecha ? -1 : 1)), k]).filter(([g, X]) => g !== 'No autorizados' || X.length);
  const filtro = G.some(([g]) => g === est.filtro) ? est.filtro : (G.find(([, X]) => X.length) || G[0])[0];
  return { hoy, R, E, G, filtro, ver: G.find(([g]) => g === filtro)[1] };
}
const hace = (n, de) => (n <= 0 ? (de ? 'de hoy' : 'hoy') : n === 1 ? (de ? 'de ayer' : 'ayer') : `hace ${n} días`);
function bandaEventos(D, V) {
  const { hoy, E, G, R } = V, tu = !D.yo.admin, ym = hoy.slice(0, 7), Y = hoy.slice(0, 4), PA = G[0][1], PR = G[2][1], mes = MES[+ym.slice(5) - 1];
  const delMes = E.filter((e) => ['aprobado', 'cerrado'].includes(e.estado) && e.fecha.slice(0, 7) === ym), bot = sumar(delMes, (e) => e.botellas_aprobadas || 0);
  const C = E.filter((e) => e.estado === 'cerrado' && e.fecha.slice(0, 4) === Y), venta = sumar(C, (e) => e.venta_real || 0), enVino = sumar(C, (e) => (e.botellas_usadas || 0) * R.vino);
  const vieja = PA.length ? Math.max(...PA.map((e) => (esF(e.creado) ? dias(e.creado, hoy) : 0))) : 0, tarde = PR.length ? Math.max(...PR.map((e) => dias(e.fecha, hoy))) : 0;
  return [['Por autorizar', String(PA.length), PA.length ? (tu ? `La más vieja la pediste ${hace(vieja, false)}` : `La más vieja: ${hace(vieja, true)}`) : tu ? 'Nada espera respuesta' : 'Nada espera tu respuesta', null, PA.length ? 'a' : null],
    [`Botellas en eventos, ${mes}`, String(bot), delMes.length ? `Autorizadas para ${plural(delMes.length, 'evento', 'eventos')} del mes` : 'Ningún evento autorizado este mes', null, null],
    [tu ? 'Venta atribuida a tus eventos' : 'Venta atribuida a eventos', peso(venta), C.length ? `${Y}. ${enVino ? `Por cada $1 en vino de evento: $${(venta / enVino).toFixed(2)} en venta` : plural(C.length, 'evento cerrado', 'eventos cerrados')}` : `Ningún evento cerrado en ${Y}`, null, null],
    ['Sin resultado reportado', String(PR.length), PR.length ? `El más viejo fue hace ${plural(tarde, 'día', 'días')}. Se reporta a los 7` : 'Se reporta 7 días después', null, tarde > 7 ? 'r' : null]];
}
const estadoE = (e, hoy) => { const g = grupoE(e, hoy), d = dias(e.fecha, hoy); return g === 'Por reportar' ? [d > 7 ? `${plural(d - 7, 'día', 'días')} tarde` : 'Por reportar', d > 7 ? 'r' : 'a'] : g === 'Por autorizar' ? [g, 'a'] : g === 'Cerrados' ? ['Cerrado', 'g'] : g === 'Autorizados' ? ['Autorizado', 'n'] : ['No autorizado', 'n']; };
// What the card and the sheet say of an event.
function fichaE(D, e, V, est) {
  const hoy = D.hoy, R = V.R, x = veces(e.venta_esperada || 0, e.total), P = puedeEvento(D, e), quita = est.quitar === e.id, real = (e.costo_aprobado || 0) + (e.botellas_usadas || 0) * R.vino;
  const tercera = e.estado === 'cerrado' ? ['Venta a la fecha', peso(e.venta_real || 0), real ? `${veces(e.venta_real || 0, real)} veces lo invertido` : 'Sin gasto registrado', real && (e.venta_real || 0) >= FILTRO * real ? 'g' : '']
    : e.estado === 'aprobado' ? ['Autorizado', plural(e.botellas_aprobadas || 0, 'botella', 'botellas'), `y ${peso(e.costo_aprobado || 0)} de gasto`, '']
      : e.estado === 'rechazado' ? ['No autorizado', esF(e.decidido) ? dm(e.decidido) : '—', e.decidio ? `por ${esc(e.decidio)}` : '', '']
        : ['Lo decide', e.total > R.tope ? 'Dirección' : 'Dir. comercial', e.total > R.tope ? `pasa de ${peso(R.tope)} con el vino` : `hasta ${peso(R.tope)} con el vino`, ''];
  return { antes: `${esc(e.persona)}${esF(e.creado) ? ` · lo pidió ${haceCuanto(e.creado, hoy)}` : ''}`, nombre: esc(e.nombre), sub: esc([larga(e.fecha), e.lugar, e.tipo].filter(Boolean).join(' · ')), guardado: est.guardado ? 'Guardado.' : '', error: esc(est.error || ''),
    etiquetas: [estadoE(e, hoy)],
    celdas: [['Costo con el vino', peso(e.total), `${plural(e.botellas || 0, 'botella', 'botellas')}${e.costo ? ` y ${peso(e.costo)} de gasto` : ''}`, ''], ['Venta esperada', peso(e.venta_esperada || 0), x >= FILTRO ? `${x} veces el costo` : `${x} veces: el filtro pide ${FILTRO}`, x >= FILTRO ? 'g' : 'r'], tercera],
    datos: [...(e.objetivo ? [['Objetivo', parrafos(e.objetivo)]] : []), ...(e.cuentas_objetivo ? [['A quién vamos a ver', parrafos(e.cuentas_objetivo)]] : []), ...(e.distribuidor ? [['Quién surte', esc(e.distribuidor)]] : []),
      ...(e.decidio && e.estado !== 'solicitado' ? [[e.estado === 'rechazado' ? 'No lo autorizó' : 'Lo autorizó', `${esc(e.decidio)}${esF(e.decidido) ? ` el ${dm(e.decidido)}` : ''}${e.nota_decision ? `: ${esc(e.nota_decision)}` : ''}`]] : []),
      ...(e.estado === 'cerrado' ? [['Resultado', `${plural(e.contactos || 0, 'contacto', 'contactos')} y ${plural(e.cuentas_nuevas || 0, 'cuenta que ya compró', 'cuentas que ya compraron')}; ${plural(e.botellas_usadas || 0, 'botella usada', 'botellas usadas')}.${e.reporte ? ` ${parrafos(e.reporte)}` : ''}`]] : []),
      ...(P.deDireccion ? [['Decisión', suyo(D, e) ? 'Tu propio evento lo decide Dirección.' : `Con el vino pasa de ${peso(R.tope)}: lo decide Dirección.`]] : [])],
    botones: [...(P.decide ? [['Autorizar', 'check', 'pri'], ['No autorizar', null, 'sec']] : []), ...(P.cierra ? [[e.estado === 'cerrado' ? 'Actualizar resultado' : 'Cerrar evento', 'check', e.estado === 'cerrado' ? 'sec' : 'pri']] : [])],
    enlaces: P.quita ? [[quita ? `${QUITAR}lo` : (e.estado === 'solicitado' ? 'Quitar la solicitud' : 'Quitar el evento'), '']] : [], id: e.id };
}
/** Eventos on the computer (kit: fz.eventos_comp). est: { filtro, elegido: an id or null, quitar } */
export function eventosComp(D, est = {}) {
  const V = vistaEventos(D, est), el = est.elegido === null ? null : V.E.find((e) => String(e.id) === String(est.elegido)) || V.ver[0] || null, f = el ? fichaE(D, el, V, est) : null;
  return { ...base(D, false), titulo: 'Eventos', boton: 'Pedir un evento', banda: bandaEventos(D, V).map(([l, v, t, p, k]) => ({ l, v, t, pct: p, pace: null, tono: k })), filtros: V.G.map(([g, X, k]) => [g, X.length, k]), filtro: V.filtro,
    vacio: V.E.length ? 'Ningún evento en esta lista.' : 'Todavía no hay solicitudes. La primera puede ser el próximo evento que ya tengas en mente.', pasos: pasosEvento(D),
    filas: V.ver.map((e) => ({ nombre: esc(e.nombre), pide: esc(e.persona), fecha: fechaCorta(e.fecha, V.hoy), costo: `${plural(e.botellas || 0, 'botella', 'botellas')} · ${peso(e.total)}`, venta: peso(e.venta_esperada || 0), sel: !!el && el.id === e.id, clave: String(e.id) })),
    ficha: f ? { antes: f.antes, nombre: f.nombre, sub: f.sub, guardado: f.guardado, error: f.error, celdas: f.celdas, datos: f.datos, botones: f.botones, enlaces: f.enlaces } : null, elegido: el ? el.id : '' };
}
/** Eventos on the phone (kit: fz.eventos_tel). est: { filtro } */
export function eventosTel(D, est = {}) {
  const V = vistaEventos(D, est), B = bandaEventos(D, V), PR = V.G[2][1], ir = (e) => `#/plan/eventos/${e.id}`;
  return { ...base(D, true), titulo: 'Eventos', banda: [B[0], B[1], B[2]].map(([l, v, t, p, k]) => [l, v, `${t}.`, p, k]),
    resolver: PR.map((e) => [`Falta el resultado de ${esc(e.nombre)}`, `Fue el ${diaMes(e.fecha)}. Se reporta a los 7 días: contactos con nombre, botellas usadas y venta.`, estadoE(e, V.hoy), ir(e)]),
    filtros: V.G.map(([g, X, k]) => [g, X.length, k]), filtro: V.filtro, vacio: V.E.length ? 'Ninguno en esta lista.' : 'Todavía no hay solicitudes.',
    filas: V.ver.map((e) => { const x = veces(e.venta_esperada || 0, e.total); return [esc(e.nombre), `${fechaCorta(e.fecha, V.hoy)} · ${plural(e.botellas || 0, 'botella', 'botellas')} · ${peso(e.total)}${D.yo.admin ? ` · ${esc(e.persona)}` : ''}`, estadoE(e, V.hoy), `Venta esperada ${peso(e.venta_esperada || 0)}: ${x} veces el costo`, ir(e)]; }),
    boton: 'Pedir un evento', pasos: pasosEvento(D) };
}
/** One event as a sheet (kit: fz.ficha_tel). */
export function eventoTel(D, id, est = {}) {
  const V = vistaEventos(D, est), e = V.E.find((x) => String(x.id) === String(id)); if (!e) return null;
  const f = fichaE(D, e, V, est);
  return { titulo: 'Evento', antes: f.antes, nombre: f.nombre, sub: f.sub, guardado: f.guardado, error: f.error, etiquetas: f.etiquetas, botones: f.botones, celdas: f.celdas, datos: f.datos, nota: null, enlaces: f.enlaces, id: e.id };
}

// ---------------- Promociones y estrategia ----------------
const VENDEN = ['José Luis', 'Carlos'];
const estadoP = (p, hoy) => (esF(p.inicio) && hoy < p.inicio ? ['En preparación', 'a'] : esF(p.fin) && hoy > p.fin ? ['Terminó', 'n'] : ['Vigente', 'g']);
// What the accounts with a goal in a promotion have reached: how much is missing, who has it, who is one order away (90%).
const avanceP = (D, p) => { const A = (p.avance || []).filter((a) => D.yo.admin || a.vendedor === D.yo.persona).map((a) => ({ ...a, falta: Math.max(0, Math.round((a.objetivo || 0) - (a.lleva || 0))), pct: a.objetivo ? Math.round(a.lleva / a.objetivo * 100) : 0 }));
  return { A, g: A.filter((a) => !a.falta).length, c: A.filter((a) => a.falta && a.pct >= 90).length, nada: A.filter((a) => !a.lleva).length }; };
const fechasP = (p) => (esF(p.inicio) && esF(p.fin) ? `${dm(p.inicio)} al ${dm(p.fin)}` : esF(p.fin) ? `Hasta el ${dm(p.fin)}` : esF(p.inicio) ? `Desde el ${dm(p.inicio)}` : 'Sin fechas');
const ganaron = (a, tu) => `${a.g === 1 ? `1 cuenta${tu ? ' tuya' : ''} ya la ganó` : `${a.g} cuentas${tu ? ' tuyas' : ''} ya la ganaron`} y ${a.c === 1 ? '1 está' : `${a.c} están`} a un pedido`;
const promos = (D) => (D.promociones || []).filter((p) => D.yo.admin || p.visible), estrategia = (D) => (D.estrategia || []).filter((e) => D.yo.admin || e.visible);
export const promoDe = (D, id) => promos(D).find((p) => String(p.id) === String(id)) || null;
/** Where a promotion's original document opens (the worker serves it to whoever may see the promotion). */
export const archivoDe = (p) => (p && p.archivo_id ? `../api/archivo/${p.archivo_id}` : '');
// The campaigns of the tasks are the initiatives: what each is called, how many of its tasks are done, and whose they are.
function iniciativas(D) {
  const M = new Map(), de = D.yo.admin ? '' : D.yo.persona;
  for (const t of D.tareas || []) { const l = String(t.lote || '').trim(); if (!l || l === 'Leads' || (de && t.persona !== de)) continue; if (!M.has(l)) M.set(l, []); M.get(l).push(t); }
  return [...M.entries()].map(([lote, T]) => { const h = T.filter((t) => t.estado === 'hecha').length, v = T.filter((t) => t.estado !== 'hecha' && t.vence < D.hoy).length, por = {}; for (const t of T) por[t.persona] = (por[t.persona] || 0) + 1;
    return { lote, n: T.length, h, v, pct: pc(h, T.length) || 0, que: `${plural(T.length, 'tarea', 'tareas')}: ${h === 1 ? '1 hecha' : `${h} hechas`}${v ? ` y ${v === 1 ? '1 vencida' : `${v} vencidas`}` : ''}.`, quien: Object.entries(por).sort((a, b) => b[1] - a[1]).map(([p, n]) => `${esc(p)} ${n}`).join(' · ') }; })
    .sort((a, b) => (a.h === a.n) - (b.h === b.n) || b.n - a.n);
}
/** The initiative a row of the screen stands for (its tasks' campaign). */
export const loteDe = (D, k) => (iniciativas(D).find((x) => `i${x.lote}` === k) || {}).lote || '';
// What the card and the sheet say of a promotion: the offer, its terms, and where each account with a goal stands.
function fichaP(D, p, est) {
  const yo = D.yo, hoy = D.hoy, admin = !!yo.admin, [et, ek] = estadoP(p, hoy), a = avanceP(D, p), quita = est.quitar === `p${p.id}`, queda = esF(p.fin) ? dias(hoy, p.fin) : null;
  const orden = [...a.A.filter((x) => x.falta && x.lleva).sort((x, y) => x.falta - y.falta), ...a.A.filter((x) => !x.lleva).sort((x, y) => y.objetivo - x.objetivo), ...a.A.filter((x) => !x.falta)];
  const lleva = sumar(a.A, (x) => x.lleva), obj = sumar(a.A, (x) => x.objetivo);
  return { antes: `Promoción · ${et.toLowerCase()}`, nombre: esc(p.nombre), sub: `${fechasP(p)}${queda != null && queda >= 0 && et === 'Vigente' ? ` · ${queda === 0 ? 'termina hoy' : `quedan ${plural(queda, 'día', 'días')}`}` : ''}`, guardado: est.guardado ? 'Guardado.' : '', error: esc(est.error || ''), etiquetas: [[et, ek], ...(admin && !p.visible ? [['Solo administradores', 'n']] : [])],
    datos: [...(p.resumen ? [['La oferta', esc(p.resumen)]] : []), ...(p.detalle ? [['Condiciones', parrafos(p.detalle)]] : []), ...(p.aplica ? [['A quién aplica', esc(p.aplica)]] : []),
      ...(p.autorizo ? [['La autorizó', `${esc(p.autorizo)}${esF(p.autorizada) ? ` el ${dm(p.autorizada)}` : ''}`]] : []),
      ...(a.A.length ? [['Avance', `${may(ganaron(a, !admin))}${a.nada ? `; ${a.nada === 1 ? '1 no ha comprado' : `${a.nada} no han comprado`} en el periodo` : ''}. Entre todas llevan ${peso(lleva)} de ${peso(obj)} (${pc(lleva, obj) || 0}%), con impuestos, como en la carta. Quien tenga saldo vencido al cierre la pierde.`]] : [])],
    // each account with a goal: its name, what it has of its goal, what is missing, and a tone (green: it has it; red: it owes past due)
    cuentas: orden.map((x) => [esc(x.cuenta) + (admin ? ` · ${esc(x.vendedor)}` : ''), `${peso(x.lleva)} de ${peso(x.objetivo)}`, x.vencido ? `Debe ${peso(x.vencido)} vencido: si no paga, la pierde` : !x.falta ? 'Ya la ganó' : !x.lleva ? 'Sin compras en el periodo' : `Le faltan ${peso(x.falta)}`, x.vencido ? 'r' : !x.falta ? 'g' : '']),
    botones: p.archivo_id ? [['Ver los términos', 'doc', 'sec']] : [],
    enlaces: admin ? [[p.archivo_id ? 'Cambiar documento' : 'Adjuntar documento', ''], [p.visible ? 'Ocultar al equipo' : 'Mostrar al equipo', ''], [quita ? QUITAR : 'Quitar', '']] : [], id: p.id, visible: !!p.visible };
}
/** A promotion's card for the computer (kit: fz.plan_ficha_comp). */
export function promoComp(D, id, est = {}) {
  const p = promoDe(D, id); if (!p) return null;
  const f = fichaP(D, p, est), TONO = { g: '#2a6a3c', r: '#a3301e' };
  return { antes: f.antes, nombre: f.nombre, guardado: f.guardado, error: f.error, datos: [['Vigencia', f.sub], ...f.datos, ...(D.yo.admin ? [['Quién la ve', p.visible ? 'Todo el equipo' : 'Solo administradores']] : []), ...f.cuentas.map(([n, v, s, k]) => [n, `${v}<br><span style="font-size: 13px; color: ${TONO[k] || '#655f56'};${k ? ' font-weight: 650;' : ''}">${s}</span>`])],
    botones: f.botones, nota: null, enlaces: f.enlaces, id: p.id, visible: f.visible };
}
/** A promotion as a sheet (kit: fz.ficha_tel). */
export function promoTel(D, id, est = {}) {
  const p = promoDe(D, id); if (!p) return null;
  const f = fichaP(D, p, est);
  return { titulo: 'Promoción', antes: f.antes, nombre: f.nombre, sub: f.sub, guardado: f.guardado, error: f.error, etiquetas: f.etiquetas, botones: f.botones, celdas: f.cuentas, datos: f.datos, nota: null, enlaces: f.enlaces, id: p.id, visible: f.visible };
}
const verEq = (e) => (e.visible ? 'Ocultar al equipo' : 'Mostrar al equipo');
/** Promociones y estrategia on the computer (kit: fz.estrategia_comp). est: { quitar: 'p3' | 'e5', elegida: a promotion's id } */
export function estrategiaComp(D, est = {}) {
  const yo = D.yo, hoy = D.hoy, Y = hoy.slice(0, 4), admin = !!yo.admin, P = promos(D), E = estrategia(D), metas = E.filter((e) => e.tipo === 'meta'), docs = E.filter((e) => e.tipo !== 'meta');
  const vig = P.filter((p) => estadoP(p, hoy)[0] === 'Vigente'), V = ventas(D, admin ? VENDEN : yo.persona), pres = D.presupuesto || { meses: {} }, conMeta = [...GENTE, CASA].filter((p) => (pres.meses[p] || []).length === 12 && (admin || p === yo.persona));
  const quita = (k) => (est.quitar === k ? QUITAR : 'Quitar'), liga = (e) => (e.url ? `<a href="${esc(e.url)}" target="_blank" rel="noopener">Abrir documento</a> · ` : '');
  return { ...base(D, false), titulo: 'Promociones y estrategia',
    banda: [{ l: 'Promociones vigentes', v: String(vig.length), t: vig.length ? `${esc(vig.map((p) => p.nombre).slice(0, 2).join(' · '))}${esF(vig[0].fin) ? ` hasta el ${dm(vig[0].fin)}` : ''}.` : 'Ninguna promoción vigente.', pct: null, pace: null, tono: null },
      V.conMeta ? { l: `${admin ? 'Presupuesto de ventas' : 'Tu presupuesto'} ${Y}`, v: peso(V.anio), t: `${pc(V.anio, V.anual)}% de ${peso(V.anual)}. El ritmo pide ${pc(V.aFecha, V.anual)}%.`, pct: pc(V.anio, V.anual), pace: pc(V.aFecha, V.anual), tono: null }
        : { l: `Presupuesto de ventas ${Y}`, v: '—', t: `Sin metas cargadas para ${Y}.`, pct: null, pace: null, tono: null },
      { l: 'Metas escritas', v: String(metas.length), t: metas.length ? 'Además del presupuesto de ventas.' : 'Fuera del presupuesto, ninguna todavía.', pct: null, pace: null, tono: null }],
    promos: { boton: admin ? 'Agregar promoción' : '', vacio: admin ? 'Todavía no hay promociones registradas.' : 'No hay promociones vigentes.',
      filas: P.map((p) => { const a = avanceP(D, p);
        return [esc(p.nombre), esc(p.resumen || corta(p.detalle, 220)), [fechasP(p), p.autorizo ? `la autorizó ${esc(p.autorizo)}${esF(p.autorizada) ? ` el ${dm(p.autorizada)}` : ''}` : '', a.A.length ? ganaron(a, !admin) : '', admin && !p.visible ? 'solo administradores' : ''].filter(Boolean).join(' · '),
          [a.A.length ? `Ver las ${plural(a.A.length, 'cuenta', 'cuentas').replace(/^1 /, '')}`.replace('Ver las cuenta', 'Ver su cuenta') : 'Ver condiciones', ...(p.archivo_id ? ['Ver los términos'] : [])], estadoP(p, hoy), `p${p.id}`]; }) },
    // initiatives live in Plan de 90 días since 16 Dec; this page keeps promotions, goals, budget and documents
    iniciativas: null,
    metas: admin || metas.length ? { boton: admin ? 'Agregar meta' : '', vacio: 'Sin metas escritas todavía, fuera del presupuesto.',
      filas: metas.map((e) => [`<b style="font-weight: 650;">${esc(e.titulo)}</b>${e.nota ? `<br><span style="font-size: 13.5px; color: #655f56;">${parrafos(e.nota)}</span>` : ''}${e.url || admin ? `<br><span style="font-size: 13.5px;">${liga(e).replace(/ · $/, admin ? ' · ' : '')}${admin ? `<a href="#">${verEq(e)}</a> · <a href="#">${quita(`e${e.id}`)}</a>` : ''}</span>` : ''}`,
        [admin && !e.visible ? `${e.anio || Y} · solo administradores` : String(e.anio || Y), 'n'], `e${e.id}`]) } : null,
    presupuesto: conMeta.length ? { titulo: `Presupuesto ${Y} por persona`, enlace: ['Ver el año mes por mes en Ventas', '#/ventas/mes'], titulos: ['Persona', `Meta ${Y}`, `Vendido ${Y}`, 'Avance'],
      filas: [...conMeta.map((p) => { const v = ventas(D, p); return [esc(p), '', peso(v.anual), peso(v.anio), [`${pc(v.anio, v.anual)}%`, v.anio >= v.aFecha ? 'g' : 'a']]; }),
        ...(admin && !conMeta.includes(CASA) ? [['Tito · casa', 'Eric y Diane', 'Sin meta', peso(neto(sumar((D.ordenes || []).filter((o) => o.vendedor === CASA && o.fecha.slice(0, 4) === Y), (o) => o.total))), ['Aparte', 'n']]] : [])] } : null,
    docs: { boton: admin ? 'Agregar documento' : '', vacio: admin ? 'Sin documentos todavía. Se agregan como liga (Drive o PDF).' : 'Dirección no ha compartido documentos aquí.', nota: admin ? 'Cada documento nace visible solo para administradores; tú decides cuál ve el equipo.' : '',
      filas: docs.map((e) => [e.url ? `<a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.titulo)}</a>` : esc(e.titulo),
        `${e.anio || Y}${e.nota ? ` · ${esc(corta(e.nota, 90))}` : ''}${admin ? ` · ${e.visible ? 'lo ve el equipo' : 'solo administradores'}<br><a href="#">${verEq(e)}</a> · <a href="#">${quita(`e${e.id}`)}</a>` : ''}`, `e${e.id}`]) } };
}
/** Promociones y estrategia on the phone (kit: fz.estrategia_tel). */
export function estrategiaTel(D) {
  const yo = D.yo, hoy = D.hoy, Y = hoy.slice(0, 4), admin = !!yo.admin, P = promos(D), E = estrategia(D), metas = E.filter((e) => e.tipo === 'meta'), docs = E.filter((e) => e.tipo !== 'meta');
  const vig = P.filter((p) => estadoP(p, hoy)[0] === 'Vigente'), v0 = vig[0], a0 = v0 ? avanceP(D, v0) : null, V = ventas(D, admin ? VENDEN : yo.persona), tu = !admin;
  const copa = (D.cuentas || []).filter((c) => c.copeo === 'si').length;
  return { ...base(D, true), titulo: 'Promociones y estrategia', pestana: admin ? 'Promociones' : 'Promociones y estrategia',
    banda: [['Promociones vigentes', String(vig.length), v0 ? `${esc(corta(v0.nombre, 70))}${vig.length > 1 ? ` y ${vig.length - 1} más` : ''}. ${esF(v0.fin) ? `Termina el ${diaMes(v0.fin)}. ` : ''}${a0.A.length ? `${may(ganaron(a0, tu))}.` : ''}`.trim() : 'No hay promociones vigentes.', null],
      [`${tu ? 'Tu meta' : 'Presupuesto'} ${Y}`, V.conMeta ? peso(V.anual) : '—', V.conMeta ? `${tu ? 'Llevas' : 'Va'} ${peso(V.anio)}: ${pc(V.anio, V.anual)}%. El ritmo pide ${pc(V.aFecha, V.anual)}%.` : `Sin meta cargada para ${Y}.`, V.conMeta ? pc(V.anio, V.anual) : null],
      ['Nos sirven por copa', String(copa), tu ? 'Cuentas tuyas confirmadas en su ficha.' : 'Cuentas confirmadas en su ficha.', null]],
    promos: { cuenta: P.length ? String(P.length) : '', vacio: 'No hay promociones vigentes.', filas: P.map((p) => [esc(p.nombre), esc(p.resumen || corta(p.detalle, 160)), fechasP(p), estadoP(p, hoy), `#/plan/estrategia/p${p.id}`]) },
    iniciativas: null,
    metas: metas.length ? { cuenta: String(metas.length), filas: metas.map((e) => [esc(e.titulo), esc(corta(e.nota, 120)), [String(e.anio || Y), 'n']]) } : null,
    docs: docs.length || admin ? { cuenta: docs.length ? String(docs.length) : '', filas: docs.map((e) => [esc(e.titulo), `${e.anio || Y}${e.nota ? ` · ${esc(corta(e.nota, 80))}` : ''}`, '']),
      nota: admin ? 'Promociones, metas y documentos se agregan desde la computadora.' : 'Aquí aparece lo que Dirección comparte con el equipo.' } : null };
}
/** A strategy row (a goal or a document) by its key on the screen ('e5'). */
export const estrategiaDe = (D, k) => estrategia(D).find((e) => `e${e.id}` === k) || null;

// ---------------- Revisión del lunes ----------------
/** The campaign the agreements of the meeting are filed under: each one is a task of whoever took it. */
export const ACUERDOS = 'Junta del lunes';
// One of the plan's numbers as it stands today: sales of a period, how many are up to date with the weekly rule, what is
// overdue by more than 90 days, or a number an administrator types in during the review.
function leer(D, n) {
  const hoy = D.hoy, al = esF(n.fecha) ? ` al ${dm(n.fecha)}` : '';
  if (n.tipo === 'venta') { const v = neto(sumar((D.ordenes || []).filter((o) => GENTE.includes(o.vendedor) && o.fecha >= n.desde && o.fecha <= n.hasta), (o) => o.total || 0)), total = esF(n.desde) && esF(n.hasta) ? dias(n.desde, n.hasta) : 0;
    const pace = total > 0 ? Math.max(0, Math.min(100, Math.round(dias(n.desde, hoy) / total * 100))) : null;
    return { v: peso(v), t: `${pc(v, n.meta) || 0}% de ${peso(n.meta)}${al}.${pace != null ? ` El ritmo pide ${pace}%.` : ''}`, pct: pc(v, n.meta), pace, ok: v >= n.meta, a: '#/ventas/mes' }; }
  if (n.tipo === 'registro') { const bien = GENTE.filter((p) => { const u = semanal(D, p).ultima; return !u || u.al_dia; }), faltan = GENTE.filter((p) => !bien.includes(p));
    return { v: `${bien.length} de ${GENTE.length}`, t: `Meta: ${n.meta} de ${GENTE.length}${al}.${faltan.length ? ` ${faltan.length === 1 ? 'Falta' : 'Faltan'} ${lista(faltan)}.` : ''}`, pct: null, pace: null, ok: bien.length >= n.meta, tono: 'a', a: '#/cuentas/seguimiento' }; }
  if (n.tipo === 'vencido') { const v = Math.round(sumar(((D.cobranza || {}).facturas || []).filter((f) => (f.dias || 0) > 90 && !f.conciliar), (f) => f.saldo || 0));
    return { v: peso(v), t: `Meta: menos de ${peso(n.meta)}${al}.`, pct: null, pace: null, ok: v < n.meta, tono: 'r', a: '#/cuentas/cobranza' }; }
  const v = Number(n.valor) || 0;
  return { v: `${v} de ${n.meta}`, t: `Meta${al || `: ${n.meta}`}.${D.yo.admin ? ' Lo actualizas tú.' : ''}`, pct: pc(v, n.meta), pace: null, ok: v >= n.meta, manual: true, a: '' };
}
/** A number of the plan an administrator types in, by its key (the form that updates it). */
export const numeroDe = (D, clave) => (((D.lunes || {}).numeros || []).find((n) => n.clave === clave && n.tipo === 'manual')) || null;
/** The numbers of the review as the band shows them, each with where a tap leads ('' for one typed in by hand: its form). */
export const numerosLunes = (D) => (((D.lunes || {}).numeros) || []).map((n) => { const r = leer(D, n), tarde = esF(n.fecha) && n.fecha < D.hoy;
  return { clave: n.clave, manual: !!r.manual, a: r.a, l: esc(n.titulo), v: r.v, t: r.t, pct: r.pct, pace: r.pace, tono: r.ok ? null : tarde ? 'r' : r.tono || null }; });
function revision(D, est) {
  const yo = D.yo, hoy = D.hoy, cfg = D.lunes || { numeros: [], personas: {} }, lunes = lunesDe(hoy), antes = sumaDias(lunes, -7), dom = sumaDias(antes, 6), ym = hoy.slice(0, 7), mes = MES[+ym.slice(5) - 1], mes3 = mes.slice(0, 3), P = D.plan || [], T = D.tareas || [];
  // what waits for a decision: who was not up to date last week, Dirección's own overdue commitments, and the events to authorize
  const decidir = [];
  for (const p of GENTE) { const u = semanal(D, p).ultima; if (u && !u.al_dia) decidir.push([`${p}: la semana no quedó al día`, `${esc((u.razones || []).join('; '))}. Le cuesta ${SEMANA_PCT}% de su comisión de ${mes}; se aplica al cierre del mes.`, ['CRM', 'r'], [['Ver su semana', false]], esc(`crm~${p}`)]); }
  for (const c of P.filter((x) => x.persona === 'Dirección' && x.estado !== 'hecho' && esF(x.fecha) && x.fecha < hoy).sort((a, b) => (a.fecha < b.fecha ? 1 : -1))) decidir.push([esc(c.titulo), `Compromiso de Dirección en el plan. Era para el ${diaMes(c.fecha)}.`, [`Vencido ${plural(dias(c.fecha, hoy), 'día', 'días')}`, 'r'],
    [['Hecho', true], ...(yo.dueno ? [['Mover fecha', false]] : [])], `plan~${c.id}`]);
  for (const e of (D.eventos || []).filter((x) => x.estado === 'solicitado')) decidir.push([`Evento por autorizar: ${esc(e.nombre)}`, `Lo pide ${esc(e.persona)} para el ${diaMes(e.fecha)}.`, ['Evento', 'a'], [['Verlo', true]], `ev~${e.id}`]);
  // person by person: the figures of the week that closed, and the points to go through
  const personas = Object.keys(cfg.personas || {}).filter((p) => GENTE.includes(p)).map((p) => { const eq = GENTE.includes(p), puntos = (cfg.personas[p] || []).map(String), abierta = est.abierta === p;
    const mias = T.filter((t) => t.persona === p && t.tipo !== 'seguimiento'), venc = mias.filter((t) => t.estado !== 'hecha' && t.vence < hoy).length, hechas = mias.filter((t) => t.estado === 'hecha'), aT = hechas.filter((t) => t.hecha_fecha <= t.vence).length, sem = mias.filter((t) => t.estado !== 'hecha' && t.vence >= hoy && dias(hoy, t.vence) <= 7).length;
    const Q = abiertasDe(D, p).length, comp = P.filter((c) => c.persona === p && c.estado !== 'hecho' && esF(c.fecha)), cv = comp.filter((c) => c.fecha < hoy).length;
    const sinAbrir = mias.filter((t) => t.estado !== 'hecha' && !t.vista && t.creada_por && t.creada_por !== t.persona).length;
    const cTareas = ['Tareas', plural(venc, 'vencida', 'vencidas'), [sinAbrir ? `${sinAbrir} sin abrir` : '', hechas.length ? `${aT} de ${hechas.length} a tiempo` : mias.length ? 'ninguna hecha todavía' : 'sin tareas'].filter(Boolean).join(' · '), ''], cPreg = ['Preguntas', String(Q), Q ? 'sin responder' : 'al corriente', ''];
    if (!eq) return { p, eq, puntos, abierta, q: null, venc, sem, celdas: [cTareas, ['Compromisos', cv ? plural(cv, 'vencido', 'vencidos') : comp.length ? plural(comp.length, 'abierto', 'abiertos') : 'Sin pendientes', '', ''], cPreg],
      resumen: [venc ? plural(venc, 'tarea vencida', 'tareas vencidas') : '', cv ? plural(cv, 'compromiso vencido', 'compromisos vencidos') : ''].filter(Boolean).join(' · ') };
    const S = semanal(D, p), u = S.ultima, w = semDe(D, antes, p), V = ventas(D, p), q = (D.calidad || []).find((x) => x.persona === p && x.semana === antes) || null, capa = (D.contactos || []).filter((c) => c.persona === p && c.fecha.slice(0, 7) === ym && c.actividad === 'Capacitación').length;
    const dif = V.conMeta ? V.mes - Math.round(V.metaMes * V.paso) : null, difT = dif == null ? '' : `${dif >= 0 ? '+' : '−'}${peso(Math.abs(dif))}`;
    return { p, eq, puntos, abierta, q, venc, sem,
      celdas: [['Contactos', w ? `${w.contactos} de ${w.meta}` : '—', '', ''], ['CRM semanal', !u ? '—' : u.al_dia ? 'Al día' : 'No al día', S.mes.juzgadas ? `${S.mes.juzgadas - S.mes.malas} de ${S.mes.juzgadas} en ${mes3}` : '', !u ? '' : u.al_dia ? 'g' : 'r'], ['Calidad', q ? String(q.ajuste != null ? q.ajuste : q.puntos) : '—', '', ''],
        [`${may(mes3)} contra ritmo`, dif == null ? 'No factura' : difT, '', ''], ['Capacitaciones', `${capa} de 2`, '', ''], cTareas, cPreg],
      resumen: [w ? `Contactos ${w.contactos} de ${w.meta}` : '', u ? (u.al_dia ? 'CRM al día' : 'CRM no al día') : '', venc ? plural(venc, 'tarea vencida', 'tareas vencidas') : '', dif == null ? '' : `${difT} contra el ritmo`].filter(Boolean).join(' · ') }; });
  // a point that is already someone's task says so
  const yaTarea = (p, texto) => T.find((t) => t.persona === p && t.estado !== 'hecha' && String(t.titulo || '').trim() === texto.trim()) || null;
  const punto = (x, t) => { const ya = yaTarea(x.p, t); return [esc(t), '', ya ? `Ya es tarea de ${esc(x.p)} · ${fechaCorta(ya.vence, hoy).toLowerCase()}` : '', ya || !yo.admin || !x.eq ? [] : [['Hacer tarea', true]]]; };
  const acuerdos = T.filter((t) => t.lote === ACUERDOS && t.estado !== 'hecha').sort((a, b) => (a.vence < b.vence ? -1 : a.vence > b.vence ? 1 : a.id - b.id));
  const vencen = P.filter((c) => c.estado !== 'hecho' && esF(c.fecha) && c.fecha >= hoy && dias(hoy, c.fecha) <= 7).sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : a.id - b.id));
  return { yo, hoy, cfg, antes, dom, decidir, personas, punto, acuerdos, n: sumar(personas, (x) => x.puntos.length),
    vencen: { cuenta: String(vencen.length), filas: vencen.map((c) => { const [t, k] = cuandoDe(c, hoy); return [esc(c.titulo), esc(c.persona), t, k, `#/plan/compromisos/${c.id}`]; }), enlace: ['Abrir los compromisos', '#/plan/compromisos'], vacio: 'Nada vence esta semana.' } };
}
const semanaDice = (a, b, largo) => (a.slice(5, 7) === b.slice(5, 7) ? `Semana del ${+a.slice(8)} al ${+b.slice(8)} ${largo ? `de ${MES[+b.slice(5, 7) - 1]}` : MES[+b.slice(5, 7) - 1].slice(0, 3)}` : `Semana del ${dm(a)} al ${dm(b)}`);
const soloTu = (R) => (R.yo.dueno && !R.cfg.publicado ? ' Por ahora solo tú ves esta pantalla.' : '');
/** The Monday review on the computer (kit: fz.lunes_comp). est: { abierta: the person whose points are open } */
export function lunesComp(D, est = {}) {
  const R = revision(D, est);
  return { ...base(D, false), titulo: 'Revisión del lunes', semana: semanaDice(R.antes, R.dom, false), antes: false, despues: false, banda: numerosLunes(D).map((x) => ({ l: x.l, v: x.v, t: x.t, pct: x.pct, pace: x.pace, tono: x.tono })),
    pasos: [['Lo que se pidió', cuentaLunes(D), 'r'], ['Para decidir', R.decidir.length, 'r'], ['Persona por persona', R.n, 'n'], ['Lo que sale de la junta', R.acuerdos.length, 'n']], nota: `Media hora cada lunes.${soloTu(R)}`, decidir: R.decidir,
    personas: { sub: semanaDice(R.antes, R.dom, true), filas: R.personas.map((x) => ({ nombre: esc(x.p), zona: '', k: esc(x.p), puntos: x.puntos.length ? plural(x.puntos.length, 'punto', 'puntos') : 'Ver', celdas: x.celdas,
      abierta: x.abierta ? { calidad: x.q ? [`Calidad ${x.q.ajuste != null ? x.q.ajuste : x.q.puntos}:`, esc((x.q.razones || []).join('; ')) || 'sin observaciones.', ''] : null, puntos: x.puntos.map((t) => R.punto(x, t)),
        enlaces: [[`Ver sus tareas: ${plural(x.venc, 'vencida', 'vencidas')}, ${x.sem} esta semana`, ''], ...(x.eq ? [['Ver su avance', `#/inicio/${enc(x.p)}`]] : [])] } : null })) },
    acuerdos: R.yo.admin ? { cuenta: String(R.acuerdos.length), filas: R.acuerdos.map((t) => [esc(t.titulo), esc(t.persona), fechaCorta(t.vence, R.hoy), t.prioridad === 'Alta', `#/tareas/${t.id}`]), campo: '', agregar: 'Agregar tarea de la junta', cerrar: '', titulo: 'Lo que sale de esta junta',
      nota: 'Cada punto es una tarea con nombre y fecha, en la campaña "Junta del lunes". Le llega a su dueño arriba de su Inicio y sigue aquí hasta que se hace.', vacio: 'Todavía nada. Lo que se acuerde, que salga como tarea.' } : null,
    vencen: R.vencen, abierta: est.abierta || '' };
}
/** The Monday review on the phone (kit: fz.lunes_tel). est: { abierta } */
export function lunesTel(D, est = {}) {
  const R = revision(D, est);
  return { ...base(D, true), titulo: 'Revisión del lunes', semana: semanaDice(R.antes, R.dom, true), antes: false, despues: false, banda: numerosLunes(D).map((x) => [x.l, x.v, x.t, x.pct, x.pace, x.tono]),
    pista: `Media hora cada lunes. Arriba, los números del plan.${soloTu(R)}`, decidir: R.decidir,
    personas: { cuenta: R.n ? plural(R.n, 'punto', 'puntos') : '', filas: R.personas.map((x) => ({ nombre: esc(x.p), zona: '', k: esc(x.p), puntos: x.puntos.length ? plural(x.puntos.length, 'punto', 'puntos') : 'Ver', resumen: x.abierta ? '' : x.resumen,
      abierta: x.abierta ? { datos: x.celdas, puntos: x.puntos.map((t) => R.punto(x, t)) } : null })) },
    acuerdos: R.yo.admin ? { cuenta: String(R.acuerdos.length), filas: R.acuerdos.map((t) => [esc(t.titulo), esc(t.persona), fechaCorta(t.vence, R.hoy), t.prioridad || 'Normal', String(t.id)]), campo: '', agregar: 'Agregar tarea de la junta', cerrar: '', titulo: 'Lo que sale de esta junta',
      nota: 'Cada punto es una tarea de su dueño; le llega arriba de su Inicio.', vacio: 'Todavía nada.' } : null,
    vencen: R.vencen, abierta: est.abierta || '' };
}
