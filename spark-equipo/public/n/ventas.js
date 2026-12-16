// Ventas on real data, in the shape the kit's screens take (kit/fx.js): Ventas del mes, and Semanas y meses.
// Every amount is before taxes (num.js: neto), as on today's Ventas page. A person's month and year come from
// num.js: ventas, so these screens and Inicio say the same number. Pure; what a person typed is escaped here.
import { esc, plural, MES, DIA, DIA3, utc, dias, masDias, corta, buzon, quien } from './vivo.js';
import { GENTE, CASA, neto, peso, sumar, pc, signo, ventas } from './num.js';
import { ZONA, nombreDe } from './inicio.js';
import { rutaCliente } from './cuentas.js';

const may = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s), dm = (d) => `${+d.slice(8, 10)} ${MES[+d.slice(5, 7) - 1].slice(0, 3)}`;
const VENDEN = GENTE.filter((p) => p !== 'Daniel');      // who invoices: Daniel sells through his distributor
/** The page tabs of Ventas on the computer, with how many orders wait to be confirmed, and on the phone. */
// "Por confirmar" counts what waits for the person: the orders nobody has said what they are, and, for whoever verifies, the ones that wait for the last word.
export const pestanas = (D, tel) => { const yo = D.yo, verifica = !!yo.admin && (!!yo.dueno || !yo.persona);
  const n = (D.revision || []).filter((r) => (yo.admin || r.vendedor === yo.persona) && (r.estado === 'pendiente' || (r.estado === 'anotado' && verifica))).length;
  return tel ? ['Ventas del mes', 'Semanas y meses', 'KPIs', 'Por confirmar'] : ['Ventas del mes', 'Semanas y meses', 'KPIs', 'Efectividad', `Por confirmar${n ? ` · ${n}` : ''}`, 'Lo que viene']; };
export const pestanaConfirmar = (D) => pestanas(D, false)[4];

// ---------------- Ventas del mes ----------------
// The month in view: this one unless est.mes names another of this year ('2026-11').
const mesEn = (D, est) => (est.mes && est.mes.slice(0, 4) === D.hoy.slice(0, 4) && est.mes <= D.hoy.slice(0, 7) ? est.mes : D.hoy.slice(0, 7));
/** The month before and the month after the one in view ('' where there is none to go to: before January, after this month). */
export const vecinos = (D, est) => { const ym = mesEn(D, est), m = +ym.slice(5, 7), Y = ym.slice(0, 4), de = (k) => `${Y}-${String(k).padStart(2, '0')}`; return [m > 1 ? de(m - 1) : '', ym < D.hoy.slice(0, 7) ? de(m + 1) : '']; };

// What one person, or several, sold in a month: the amount, the goal, the same days of last year, the orders, and what is not invoiced or not paid.
function cifras(D, ym, quienes) {
  const hoy = D.hoy, Y = ym.slice(0, 4), m = +ym.slice(5, 7), enCurso = ym === hoy.slice(0, 7), dMes = new Date(+Y, m, 0).getDate(), paso = enCurso ? +hoy.slice(8) / dMes : 1;
  const P = D.presupuesto || {}, M = (p) => (String(P.anio) === Y && ((P.meses || {})[p] || []).length === 12 ? P.meses[p] : null), con = quienes.filter(M);
  const O = (D.ordenes || []).filter((o) => quienes.includes(o.vendedor) && o.fecha.slice(0, 7) === ym).sort((x, y) => (x.fecha < y.fecha ? 1 : x.fecha > y.fecha ? -1 : String(y.orden).localeCompare(String(x.orden)))), antes = `${+Y - 1}${ym.slice(4)}`, tope = enCurso ? `${antes}${hoy.slice(7)}` : `${antes}-31`;
  const OA = (D.ordenes || []).filter((o) => quienes.includes(o.vendedor) && o.fecha.slice(0, 7) === antes && o.fecha <= tope), n = (L) => neto(sumar(L, (o) => o.total));
  const sinF = O.filter((o) => o.facturacion !== 'invoiced'), sinP = O.filter((o) => o.facturacion === 'invoiced' && o.pago !== 'paid');
  const rev = (D.revision || []).filter((r) => quienes.includes(r.vendedor) && r.estado === 'pendiente');
  const v = n(O), a = n(OA), meta = sumar(con, (p) => M(p)[m - 1]);
  return { ym, enCurso, paso, O, v, a, cambio: a ? Math.round((v - a) / a * 100) : null, meta, conMeta: con.length > 0, ordenes: O.length, clientes: new Set(O.map((o) => o.cliente)).size,
    sinF, sinFacturar: n(sinF), sinP, sinPagar: n(sinP), rev, porConfirmar: n(rev), deMeses: (p) => M(p) };
}
const FACT = { invoiced: 'Facturada', not_invoiced: 'Sin facturar', partially_invoiced: 'Factura parcial' }, PAGO = { paid: 'Pagada', unpaid: 'Sin pagar', partially_paid: 'Pago parcial' };
const facturada = (o) => o.facturacion === 'invoiced' || o.facturacion === 'partially_invoiced';
const FILTROS = [['Todas', 'n', () => true], ['Sin facturar', 'a', (o) => !facturada(o)], ['Sin pagar', 'a', (o) => facturada(o) && o.pago !== 'paid'], ['Pagadas', 'g', (o) => facturada(o) && o.pago === 'paid']];
// The accounts whose usual order is overdue, the ones that buy most first, with their last order.
function tocaba(D, quienes) {
  const L = (D.pedidos || []).filter((r) => quienes.includes(r.vendedor)).flatMap((r) => r.ya_les_tocaba || []).sort((a, b) => b.total_12m - a.total_12m);
  return L.map((c) => { const u = (D.ordenes || []).filter((o) => o.cliente === c.cliente).sort((a, b) => (a.fecha < b.fecha ? 1 : -1))[0]; return { ...c, ultimoTotal: u ? neto(u.total) : null, ultimaFecha: u ? u.fecha : c.ultima }; });
}
const mesDe = (ym) => MES[+ym.slice(5, 7) - 1], abre = (D, cliente) => rutaCliente(D, cliente);
const contra = (c, ym) => `${may(mesDe(ym)).slice(0, 3).toLowerCase()} ${+ym.slice(0, 4) - 1}`;
// Whose numbers a screen of Ventas shows: the person chosen, or the team (who invoices and has a goal); a rep sees his own.
function alcance(D, est) {
  const yo = D.yo, elegida = yo.admin ? est.persona || '' : yo.persona;
  return { elegida, quienes: elegida ? [elegida] : VENDEN, personas: yo.admin ? ['Equipo', ...GENTE, nombreDe(CASA)] : [], persona: yo.admin ? (elegida ? nombreDe(elegida) : 'Equipo') : '' };
}

// A person's card: the month against its goal and the year against its goal.
function tarjeta(D, ym, p) {
  const c = cifras(D, ym, [p]), V = ventas(D, p), Y = ym.slice(0, 4), mes = may(mesDe(ym)), casa = p === CASA;
  const celdas = [[`Contra ${contra(c, ym)}`, c.cambio == null ? '—' : signo(c.cambio), c.cambio == null ? '' : c.cambio >= 0 ? 'g' : 'r'], ['Órdenes', String(c.ordenes), ''], ['Clientes', String(c.clientes), ''],
    ['Sin facturar', peso(c.sinFacturar), ''], ['Facturado sin pagar', peso(c.sinPagar), ''], ['Por confirmar', peso(c.porConfirmar), c.porConfirmar ? 'a' : '']];
  if (casa || !c.conMeta) {      // no goal: the amounts alone
    const E = casa ? sumar(D.eric || [], (e) => e.actual) : 0, pasado = neto(sumar((D.ordenes || []).filter((o) => o.vendedor === p && o.fecha.slice(0, 4) === String(+Y - 1) && o.fecha.slice(5) <= D.hoy.slice(5)), (o) => o.total));
    return { nombre: nombreDe(p), rol: casa ? 'Las cuentas que llevan Eric y Diane. No entra en el total del equipo.' : ZONA[p] || '', tag: ['Sin meta', 'n'], mes: [mes, peso(c.v), '', null, null, '', ''], celdas,
      anio: [`Año ${Y}`, peso(V.anio), '', null, null, [E ? `Con el importador de Texas: ${peso(E)}.` : '', `En ${+Y - 1}, a la misma fecha: ${peso(pasado)}.`].filter(Boolean).join(' '), ''] };
  }
  const ritmo = Math.round(c.meta * c.paso), d = c.v - ritmo, pm = pc(c.v, c.meta) || 0, da = V.anio - V.aFecha, pa = pc(V.anio, V.anual) || 0;
  const tag = c.enCurso ? (d >= 0 ? ['Arriba del ritmo', 'g'] : ['Abajo del ritmo', c.v < ritmo * .8 ? 'r' : 'a']) : c.v >= c.meta ? ['Cumplió la meta', 'g'] : ['No llegó a la meta', 'a'];
  const linea = c.enCurso ? `Va ${peso(Math.abs(d))} ${d >= 0 ? 'arriba' : 'abajo'} del ritmo del mes (la raya).` : c.v >= c.meta ? `Cerró ${peso(c.v - c.meta)} arriba de la meta.` : `Le faltaron ${peso(c.meta - c.v)} para la meta.`;
  return { nombre: p, rol: ZONA[p] || '', tag, mes: [mes, peso(c.v), `${pm}% de ${peso(c.meta)}`, pm, c.enCurso ? Math.round(c.paso * 100) : null, linea, tag[1] === 'g' ? 'g' : tag[1]], celdas,
    anio: [`Meta de ventas ${Y}`, peso(V.anio), `${pa}% de ${peso(V.anual)}`, pa, pc(V.aFecha, V.anual), `Meta a la fecha: ${peso(V.aFecha)}. ${da >= 0 ? `Va ${peso(da)} arriba.` : `Le faltan ${peso(-da)}.`}`, da >= 0 ? 'g' : 'a'] };
}
// The team's card, for a rep: what everybody with a goal has sold against the goal of all of them.
function tarjetaEquipo(D, ym) {
  const c = cifras(D, ym, VENDEN), V = ventas(D, VENDEN), Y = ym.slice(0, 4), d = c.v - Math.round(c.meta * c.paso), pm = pc(c.v, c.meta) || 0, da = V.anio - V.aFecha, pa = pc(V.anio, V.anual) || 0;
  if (!c.conMeta) return null;
  return { nombre: 'El equipo', rol: VENDEN.join(' y '), tag: c.enCurso ? (d >= 0 ? ['Arriba del ritmo', 'g'] : ['Abajo del ritmo', 'a']) : c.v >= c.meta ? ['Cumplió la meta', 'g'] : ['No llegó a la meta', 'a'],
    mes: [may(mesDe(ym)), peso(c.v), `${pm}% de ${peso(c.meta)}`, pm, c.enCurso ? Math.round(c.paso * 100) : null, c.enCurso ? `Va ${peso(Math.abs(d))} ${d >= 0 ? 'arriba' : 'abajo'} del ritmo del mes (la raya).` : c.v >= c.meta ? `Cerró ${peso(c.v - c.meta)} arriba de la meta.` : `Le faltaron ${peso(c.meta - c.v)} para la meta.`, d >= 0 ? 'g' : 'a'],
    celdas: [], anio: [`Meta de ventas ${Y}`, peso(V.anio), `${pa}% de ${peso(V.anual)}`, pa, pc(V.aFecha, V.anual), `Meta a la fecha: ${peso(V.aFecha)}. ${da >= 0 ? `Va ${peso(da)} arriba.` : `Le faltan ${peso(-da)}.`}`, da >= 0 ? 'g' : 'a'] };
}
// Month by month: each person with a goal, the goal against what was sold, and the team.
function porMes(D, gente) {
  const hoy = D.hoy, Y = hoy.slice(0, 4), mH = +hoy.slice(5, 7), P = D.presupuesto || {}, G = gente.filter((p) => String(P.anio) === Y && ((P.meses || {})[p] || []).length === 12);
  if (!G.length) return null;
  const real = (p, m) => neto(sumar((D.ordenes || []).filter((o) => o.vendedor === p && o.fecha.slice(0, 4) === Y && +o.fecha.slice(5, 7) === m), (o) => o.total));
  const tono = (v, meta, cur) => (cur ? 'n' : !meta ? 'n' : v / meta >= 1 ? 'g' : v / meta >= .9 ? 'a' : 'r'), por = (v, meta) => (meta ? `${Math.round(v / meta * 100)}%` : '—');
  const filas = [], tot = G.map(() => [0, 0]);
  for (let m = 1; m <= mH; m++) { const cur = m === mH, R = G.map((p) => [P.meses[p][m - 1], real(p, m)]); R.forEach(([meta, v], i) => { tot[i][0] += meta; tot[i][1] += v; });
    const e = [sumar(R, (r) => r[0]), sumar(R, (r) => r[1])];
    filas.push([`${may(MES[m - 1])}${cur ? `, al ${+hoy.slice(8)}` : ''}`, cur, R.map(([meta, v]) => [peso(meta), peso(v), por(v, meta), tono(v, meta, cur)]), [peso(e[1]), por(e[1], e[0]), tono(e[1], e[0], cur)]]); }
  const anual = G.map((p) => sumar(P.meses[p], (x) => x)), vend = sumar(tot, (t) => t[1]);
  return { nota: `Meta ${Y}: ${peso(sumar(anual, (x) => x))}`, gente: G, filas, anio: [G.map((p, i) => [peso(anual[i]), peso(tot[i][1]), por(tot[i][1], anual[i]), 'n']), [peso(vend), por(vend, sumar(anual, (x) => x)), 'n']],
    pie: 'Vendido: pedidos de Zoho sin impuestos, sin muestras ni la cuenta de la casa. Verde: 100% o más. Ámbar: de 90 a 99%. Rojo: menos de 90%. El año compara lo vendido contra la meta de los doce meses.' };
}

// The months as lines of the phone's plan: the month, what was sold, and the share of its goal.
function mesesTel(D, gente) {
  const M = porMes(D, gente); if (!M) return [];
  return M.filas.map(([m, cur, , E]) => [m, E[0], cur ? `${E[1]} de la meta, en curso` : `${E[1]} de la meta`, E[2] === 'n' ? '' : E[2]]);
}

// ---------------- Ventas del mes, computer (kit: fx.ventas_comp). est: { mes, persona, filtro, todas } ----------------
export function ventasComp(D, est = {}) {
  const yo = D.yo, ym = mesEn(D, est), A = alcance(D, est), c = cifras(D, ym, A.quienes), mes = mesDe(ym), Y = ym.slice(0, 4), [antes, despues] = vecinos(D, est);
  const V = ventas(D, A.elegida || VENDEN), ritmo = Math.round(c.meta * c.paso), d = c.v - ritmo, pm = pc(c.v, c.meta), da = V.anio - V.aFecha, uno = !!A.elegida, daniel = A.elegida === 'Daniel';
  const deCasa = yo.admin && !A.elegida ? (D.revision || []).filter((r) => r.vendedor === CASA && r.estado === 'pendiente').length : 0;
  const banda = [
    c.conMeta ? { l: `Vendido en ${mes}`, v: peso(c.v), t: c.enCurso ? `${pm}% de ${peso(c.meta)}. ${uno ? 'Va' : 'Vamos'} ${peso(Math.abs(d))} ${d >= 0 ? 'arriba' : 'abajo'} del ritmo.` : `${pm}% de ${peso(c.meta)}.`, pct: pm, pace: c.enCurso ? Math.round(c.paso * 100) : null, tono: null }
      : { l: `Vendido en ${mes}`, v: peso(c.v), t: daniel ? 'Daniel no factura: vende por su distribuidor.' : 'Sin meta para este mes.', pct: null, pace: null, tono: null },
    { l: `Contra ${mes} ${+Y - 1}`, v: c.cambio == null ? '—' : signo(c.cambio), t: c.a ? `${c.enCurso ? 'A la misma fecha' : 'Todo el mes'}: ${peso(c.a)}.` : `Sin venta en ${mes} de ${+Y - 1}.`, pct: null, pace: null, tono: c.cambio == null ? null : c.cambio >= 0 ? 'g' : 'r' },
    V.conMeta ? { l: 'Vendido en el año', v: peso(V.anio), t: `${pc(V.anio, V.anual)}% de ${peso(V.anual)}. El ritmo pide ${pc(V.aFecha, V.anual)}%: ${da >= 0 ? `${uno ? 'va' : 'vamos'} ${peso(da)} arriba` : `faltan ${peso(-da)}`}.`, pct: pc(V.anio, V.anual), pace: pc(V.aFecha, V.anual), tono: null }
      : { l: 'Vendido en el año', v: peso(V.anio), t: `Sin metas cargadas para ${Y}.`, pct: null, pace: null, tono: null },
    { l: 'Sin facturar', v: peso(c.sinFacturar), t: `${plural(c.sinF.length, 'pedido', 'pedidos')}. Facturado sin pagar: ${peso(c.sinPagar)}.`, pct: null, pace: null, tono: null },
    // the team's own; the house's wait apart, and the tab counts them all, so the band says how many more there are
    { l: 'Por confirmar', v: plural(c.rev.length, 'pedido', 'pedidos'), t: `${c.rev.length ? `${peso(c.porConfirmar)} que no ${c.rev.length === 1 ? 'cuenta' : 'cuentan'} todavía.` : 'Nada espera que digan qué es.'}${deCasa ? ` La casa tiene ${deCasa} más.` : ''}`, pct: null, pace: null, tono: c.rev.length ? 'a' : null }];
  // the cards: Dirección sees who invoices and the house (or the one chosen); a rep, his own and the team's
  const T = daniel ? [] : yo.admin ? (A.elegida ? [tarjeta(D, ym, A.elegida)] : [...VENDEN, CASA].map((p) => tarjeta(D, ym, p))) : [tarjeta(D, ym, yo.persona), tarjetaEquipo(D, ym)].filter(Boolean);
  const F = FILTROS.map(([t, k, es]) => [t, k, c.O.filter(es)]), filtro = F.some(([t]) => t === est.filtro) ? est.filtro : 'Todas', L = F.find(([t]) => t === filtro)[2], ver = est.todas ? L : L.slice(0, 12);
  // the owner (or an administrator with no accounts) credits an order to someone else from its seller: only Spark changes
  const mueve = !!yo.dueno || (yo.admin && !yo.persona);
  const ordenes = { nota: 'Antes de IEPS e IVA', filtros: F.map(([t, k, X]) => [t, X.length, k]), filtro, pista: `La más reciente primero. Una fila abre la ficha de la cuenta${mueve ? '; el nombre del vendedor cambia de quién es la venta' : ''}.`, resto: L.length > ver.length ? `Ver las ${L.length}` : '',
    vacio: daniel ? 'Daniel no factura: sus números están en Semanas y meses y en Seguimiento.' : filtro === 'Todas' ? `Todavía no hay órdenes en ${mes}.` : 'Ninguna orden en esta lista.',
    filas: ver.map((o) => ({ dia: dm(o.fecha), cliente: esc(o.cliente), orden: esc(o.orden), quien: mueve ? `<a href="#" data-ir="#/ventas/mes/${encodeURIComponent(o.orden)}/+reasignar" title="De quién es la venta" style="font-weight: 650;">${esc(nombreDe(o.vendedor))}</a>` : esc(nombreDe(o.vendedor)), fact: FACT[o.facturacion] || 'Sin facturar', pago: facturada(o) ? PAGO[o.pago] || 'Sin pagar' : '', total: peso(neto(o.total)), ir: abre(D, o.cliente) })) };
  // what needs a person, this month only: the orders nobody has said what they are, and the accounts whose order is overdue
  const Tc = c.enCurso ? tocaba(D, A.quienes) : [], R = [];
  if (c.rev.length) R.push([`${plural(c.rev.length, 'pedido', 'pedidos')} por confirmar`, `${peso(c.porConfirmar)}${uno || !yo.admin ? '' : `, de ${[...new Set(c.rev.map((r) => r.vendedor))].join(' y ')}`}. No ${c.rev.length === 1 ? 'cuenta' : 'cuentan'} hasta decir qué ${c.rev.length === 1 ? 'es' : 'son'}.`, 'Ventas', 'r', 'Ver', '#/ventas/confirmar']);
  for (const t of Tc.slice(0, 3)) R.push([esc(t.cliente) + (uno || !yo.admin ? '' : ` · ${esc(nombreDe(t.vendedor))}`), `Ya le tocaba: pide cada ${t.cada_dias} días. Último: ${dm(t.ultimaFecha)}${t.ultimoTotal ? `, ${peso(t.ultimoTotal)}` : ''}.`, plural(t.dias_sin_pedir, 'día', 'días'), 'a', abre(D, t.cliente) ? 'Abrir' : '', abre(D, t.cliente)]);
  return { titulo: 'Ventas del mes', buzon: buzon(D), quien: quien(yo).etiqueta, mes: `${may(mes)} ${Y}`, pestanas: pestanas(D, false), antes: !!antes, despues: !!despues, banda, personas: A.personas, persona: A.persona, tarjetas: T, ordenes,
    resolver: R.length ? ['Por resolver', c.rev.length + Tc.length, R, Tc.length > 3 ? [`Ver las ${Tc.length} cuentas que ya les tocaba pedir`, '#/cuentas/comova'] : null] : null,
    calma: c.enCurso ? 'Nada por confirmar, y ninguna cuenta se ha pasado de su fecha de pedido.' : 'Lo que hay que resolver se ve en el mes en curso.', meses: daniel ? null : porMes(D, A.elegida ? [A.elegida] : VENDEN), ym };
}

// ---------------- Ventas del mes, phone (kit: fx.ventas_tel). est: { mes, persona, todas } ----------------
export function ventasTel(D, est = {}, viene = null) {
  const yo = D.yo, ym = mesEn(D, est), A = alcance(D, est), c = cifras(D, ym, A.quienes), mes = mesDe(ym), Y = ym.slice(0, 4), [antes, despues] = vecinos(D, est), hoy = D.hoy;
  const V = ventas(D, A.elegida || VENDEN), ritmo = Math.round(c.meta * c.paso), d = c.v - ritmo, pm = pc(c.v, c.meta), da = V.anio - V.aFecha, tu = !yo.admin, uno = !!A.elegida, E = cifras(D, ym, VENDEN);
  const cierra = c.enCurso && c.paso ? Math.round(c.v / c.paso) : 0, dEq = E.v - Math.round(E.meta * E.paso);
  const banda = [
    ...(c.conMeta && c.enCurso ? [['Contra el ritmo', `${d >= 0 ? '+' : '−'}${peso(Math.abs(d))}`, `${tu ? 'Si sigues así cierras' : 'A este paso el mes cierra'} en ${peso(cierra)}.`, null, null, d >= 0 ? 'g' : 'a']] : []),
    [`Contra ${mes} ${+Y - 1}`, c.cambio == null ? '—' : signo(c.cambio), c.a ? `${c.enCurso ? 'A la misma fecha' : 'En todo el mes'} ${tu ? 'llevabas' : 'se llevaban'} ${peso(c.a)}.` : `Sin venta en ${mes} de ${+Y - 1}.`, null, null, c.cambio == null ? null : c.cambio >= 0 ? 'g' : 'r'],
    ...(viene && c.enCurso ? [['Lo que viene en 4 semanas', viene[0], viene[1], null, null, null]] : []),
    ...(tu && E.conMeta ? [[`El equipo en ${mes}`, peso(E.v), `${pc(E.v, E.meta)}% de la meta de ${peso(E.meta)}.${E.enCurso ? ` Va ${peso(Math.abs(dEq))} ${dEq >= 0 ? 'arriba' : 'abajo'} del ritmo.` : ''}`, pc(E.v, E.meta), E.enCurso ? Math.round(E.paso * 100) : null, null]] : [])];
  const Tc = c.enCurso ? tocaba(D, A.quienes) : [], R = [];
  if (c.rev.length) R.push([`${plural(c.rev.length, 'pedido', 'pedidos')} por confirmar`, `${peso(c.porConfirmar)}. No ${c.rev.length === 1 ? 'cuenta' : 'cuentan'} como venta hasta que ${tu ? 'digas' : 'digan'} qué ${c.rev.length === 1 ? 'es' : 'son'}.`, 'Decir qué son', 'r', '#/ventas/confirmar']);
  for (const t of Tc.slice(0, 3)) R.push([esc(t.cliente), `Ya le tocaba: pide cada ${t.cada_dias} días. Último ${dm(t.ultimaFecha)}${t.ultimoTotal ? ` · ${peso(t.ultimoTotal)}` : ''}`, plural(t.dias_sin_pedir, 'día', 'días'), 'a', abre(D, t.cliente)]);
  // week by week: the weeks of the month, Monday to Sunday, up to today
  const S = [], ult = c.enCurso ? hoy : `${ym}-${new Date(+Y, +ym.slice(5, 7), 0).getDate()}`;
  for (let a = `${ym}-01`; a <= ult;) { const dow = (utc(a).getUTCDay() + 6) % 7, fin = masDias(a, 6 - dow), b = fin > ult ? ult : fin; S.push([`${+a.slice(8)} al ${+b.slice(8)} ${mes.slice(0, 3)}`, neto(sumar(c.O.filter((o) => o.fecha >= a && o.fecha <= b), (o) => o.total))]); a = masDias(b, 1); }
  const ver = est.todas ? c.O : c.O.slice(0, 5), estado = (o) => (!facturada(o) ? 'sin facturar' : o.pago === 'paid' ? 'pagada' : `facturada, ${o.pago === 'partially_paid' ? 'pago parcial' : 'sin pagar'}`);
  return { titulo: 'Ventas del mes', buzon: buzon(D), mes: `${may(mes)} ${Y}`, pestanas: pestanas(D, true), antes: !!antes, despues: !!despues,
    heroe: [c.enCurso ? `Vendido al ${+hoy.slice(8)} de ${mes}` : `Vendido en ${mes}`, peso(c.v), c.conMeta ? `${pm}% de ${tu ? 'tu' : 'la'} meta de ${peso(c.meta)}` : A.elegida === 'Daniel' ? 'Daniel no factura: vende por su distribuidor.' : 'Sin meta para este mes'],
    barra: c.conMeta ? [pm, c.enCurso ? Math.round(c.paso * 100) : null, c.enCurso ? `La raya es el ritmo del mes: ${Math.round(c.paso * 100)}%` : 'Mes cerrado', 'Meta'] : null, banda,
    personas: A.personas, persona: A.persona,
    detalle: [['Órdenes', String(c.ordenes), `de ${plural(c.clientes, 'cliente', 'clientes')}`], ['Sin facturar', peso(c.sinFacturar), c.sinF.length ? plural(c.sinF.length, 'pedido', 'pedidos') : ''], ['Facturado sin pagar', peso(c.sinPagar), c.sinP.length ? plural(c.sinP.length, 'factura', 'facturas') : '']],
    resolver: R.length ? ['Por resolver', c.rev.length + Tc.length, R] : null,
    plan: V.conMeta ? [`Meta de ventas ${Y}`, est.meses ? 'Ocultar los meses' : 'Mes por mes', peso(V.anio), pc(V.anio, V.anual), pc(V.aFecha, V.anual), [['Meta a la fecha', peso(V.aFecha), da >= 0 ? `${tu ? 'Vas' : uno ? 'Va' : 'Van'} ${peso(da)} arriba.` : `${tu ? 'Te faltan' : 'Faltan'} ${peso(-da)}.`, da >= 0 ? 'g' : 'a'],
      ['Meta del año', peso(V.anual), `${tu ? 'Llevas' : uno ? 'Lleva' : 'Llevan'} ${pc(V.anio, V.anual)}%.`, ''], ...(est.meses ? mesesTel(D, A.elegida ? [A.elegida] : VENDEN) : [])]] : null,
    semanas: { filas: S, tope: Math.max(1, ...S.map((s) => s[1])) },
    ordenes: { cuenta: `${c.ordenes} · sin IVA, de Zoho`, resto: c.O.length > ver.length ? `Ver las ${c.O.length}` : '', vacio: A.elegida === 'Daniel' ? 'Daniel no factura.' : `Todavía no hay órdenes en ${mes}.`,
      filas: ver.map((o) => [dm(o.fecha), esc(o.cliente), `${esc(o.orden)} · ${estado(o)}${yo.admin && !uno ? ` · ${esc(nombreDe(o.vendedor))}` : ''}`, peso(neto(o.total)), abre(D, o.cliente)]) }, ym };
}

// ---------------- Semanas y meses ----------------
// What the worker says of each week and month of each person (D.semanas, D.meses: src/calc.js), as the screens say it.
// The words for how a week went are the team's: Productiva, A medias, Floja, En cero, Pendiente de registrar.
const TONO_V = { Productiva: 'g', Productivo: 'g', 'A medias': 'a', Floja: 'r', Flojo: 'r', 'En cero': 'r', Pendiente: 'n', 'Sin datos': 'n', Casa: 'n' };
const veredicto = (r) => [`${r.veredicto === 'Pendiente' ? 'Pendiente de registrar' : r.veredicto}${r.en_curso ? ' · en curso' : ''}`, TONO_V[r.veredicto] || 'n'];
const semanaLarga = (w) => { const f = masDias(w, 6); return w.slice(5, 7) === f.slice(5, 7) ? `Semana del ${+w.slice(8)} al ${+f.slice(8)} de ${MES[+f.slice(5, 7) - 1]}` : `Semana del ${+w.slice(8)} de ${MES[+w.slice(5, 7) - 1]} al ${+f.slice(8)} de ${MES[+f.slice(5, 7) - 1]}`; };
const semanaCorta = (w) => { const f = masDias(w, 6); return w.slice(5, 7) === f.slice(5, 7) ? `${+w.slice(8)} al ${+f.slice(8)} ${MES[+f.slice(5, 7) - 1].slice(0, 3)}` : `${+w.slice(8)} ${MES[+w.slice(5, 7) - 1].slice(0, 3)} al ${+f.slice(8)} ${MES[+f.slice(5, 7) - 1].slice(0, 3)}`; };
const horas = (h) => `${Math.round(h)} h`, tiempo = (min) => (min >= 60 ? `${Math.round(min / 6) / 10} h` : `${min} min`);
const MIN = (r) => (Number(r.min) > 0 ? Number(r.min) : Number(r.minutos) > 0 ? Number(r.minutos) : r.medio === 'Presencial' ? 60 : /llamada|tel[eé]fono/i.test(r.medio || '') ? 10 : 5);
const lunesDe = (d) => masDias(d, -((utc(d).getUTCDay() + 6) % 7));
// The period in view: a week (its Monday) or a month, the one in course unless est names another that has records.
function periodo(D, est) {
  const mes = est.periodo === 'Mes', S = D.semanas || [], Ms = D.meses || [], W = [...new Set(S.map((r) => r.semana))].sort(), M = [...new Set(Ms.map((r) => r.mes))].sort();
  if (mes) { const m = M.includes(est.cual) ? est.cual : D.hoy.slice(0, 7), i = M.indexOf(m); return { mes: true, k: m, antes: i > 0 ? M[i - 1] : '', despues: i >= 0 && i < M.length - 1 ? M[i + 1] : '', W }; }
  const w = W.includes(est.cual) ? est.cual : D.semana_actual, i = W.indexOf(w);
  return { mes: false, k: w, antes: i > 0 ? W[i - 1] : '', despues: i >= 0 && i < W.length - 1 ? W[i + 1] : '', W };
}
export const vecinosSem = (D, est) => { const p = periodo(D, est); return [p.antes, p.despues]; };
// The last sixteen weeks of a person, the one in course last, and what they say of the trend: the last four full weeks against the four before.
function tendencia(D, p, W16) {
  const de = (w) => ((D.semanas || []).find((r) => r.semana === w && r.persona === p) || {}).contactos || 0, v = W16.map(de), llenas = W16.filter((w) => w !== D.semana_actual).map(de);
  if (llenas.length < 8) return { valores: v, tend: null };
  const a = Math.round(sumar(llenas.slice(-8, -4), (x) => x) / 4), b = Math.round(sumar(llenas.slice(-4), (x) => x) / 4);
  return { valores: v, tend: [b - a >= 4 ? ['Subiendo', 'g'] : a - b >= 4 ? ['Bajando', 'r'] : ['Estable', 'n'], `De ${a} a ${b} por semana: las últimas 4 completas contra las 4 anteriores.`] };
}
// Whose weeks a screen shows: the team (the three who carry accounts), one of them, or the house.
function alcanceSem(D, est) {
  const yo = D.yo, elegida = yo.admin ? est.persona || '' : yo.persona;
  return { elegida, quienes: elegida ? [elegida] : GENTE, personas: yo.admin ? ['Equipo', ...GENTE, nombreDe(CASA)] : [], persona: yo.admin ? (elegida ? nombreDe(elegida) : 'Equipo') : '' };
}
// Everything both screens say of a week or a month.
function semanasDe(D, est) {
  const yo = D.yo, hoy = D.hoy, P = periodo(D, est), A = alcanceSem(D, est), filas = (P.mes ? D.meses || [] : D.semanas || []).filter((r) => (P.mes ? r.mes : r.semana) === P.k);
  const de = (p) => filas.find((r) => r.persona === p) || null, R = A.quienes.map(de).filter(Boolean), enCurso = R.some((r) => r.en_curso) || P.k === (P.mes ? hoy.slice(0, 7) : D.semana_actual);
  const antesF = (P.mes ? D.meses || [] : D.semanas || []).filter((r) => (P.mes ? r.mes : r.semana) === P.antes && A.quienes.includes(r.persona));
  const C = (D.contactos || []).filter((r) => A.quienes.includes(r.persona) && (P.mes ? r.fecha.slice(0, 7) === P.k : lunesDe(r.fecha) === P.k)).sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : (b.id || 0) - (a.id || 0)));
  const O = (D.ordenes || []).filter((o) => A.quienes.includes(o.vendedor) && o.vendedor !== 'Daniel' && (P.mes ? o.fecha.slice(0, 7) === P.k : lunesDe(o.fecha) === P.k)).sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
  const W16 = P.W.slice(-16);
  return { yo, hoy, P, A, de, R, enCurso, antesF, C, O, W16, n: sumar(R, (r) => r.contactos), meta: sumar(R, (r) => r.meta), nAntes: sumar(antesF, (r) => r.contactos) };
}
// A person's card: how the week (or month) went.
function tarjetaSem(D, X, p) {
  const r = X.de(p), mes = X.P.mes, casa = p === CASA;
  if (!r) return { nombre: nombreDe(p), rol: ZONA[p] || '', tag: ['Sin datos', 'n'], pct: 0, grande: '0', caja: ['Sin registros en este periodo.', ''], filas: [], tend: null, valores: [] };
  const T = casa ? { valores: [], tend: null } : tendencia(D, p, X.W16), v = r.ventas == null ? null : neto(r.ventas);
  const filas = [[mes ? 'Ventas del mes' : 'Ventas de la semana', v == null ? 'No lleva venta directa' : `${peso(v)} · ${r.ordenes} órd.`], ['Cuentas distintas', String(r.cuentas)], ['Visitas en persona', String(r.presencial)], ['Llamadas', String(r.llamadas)],
    ['Mensajes (WhatsApp, correo)', String(r.mensajes)], ['Prospección', String(r.prospeccion)], ['Catas, capacitaciones, eventos', String(r.catas)], ['Cobranza', String(r.cobranza)],
    ...(mes && !casa ? [['Clientes en caída sin contacto', String((r.descuidados || []).length)], ['Seguimientos que no se hicieron', String((r.promesas || []).length)]] : [])];
  return { nombre: nombreDe(p), rol: casa ? 'Las cuentas que llevan Eric y Diane. Sin meta de contactos.' : ZONA[p] || '', tag: veredicto(r), pct: r.meta ? Math.min(100, Math.round(r.contactos / r.meta * 100)) : 0, grande: r.meta ? `${r.contactos} de ${r.meta}` : String(r.contactos),
    caja: [casa ? `${plural(r.contactos, 'contacto', 'contactos')} en ${plural(r.habiles, 'día hábil', 'días hábiles')}.` : `${r.por_dia} contactos al día en ${plural(r.habiles, 'día hábil', 'días hábiles')}. La meta es 6.`,
      mes && !casa ? `Semanas: ${plural(r.productivas, 'productiva', 'productivas')}, ${r.a_medias} a medias, ${plural(r.flojas, 'floja', 'flojas')} y ${r.en_cero} en cero.` : `Trabajo registrado: unas ${horas(r.horas)} de ${horas(r.horas_habiles)}.`], filas, tend: T.tend, valores: T.valores };
}
const cuandoDice = (X) => (X.P.mes ? `${may(MES[+X.P.k.slice(5, 7) - 1])} ${X.P.k.slice(0, 4)}` : semanaLarga(X.P.k));
const alDia = (X) => (X.enCurso ? `contactos al ${DIA[utc(X.hoy).getUTCDay()]}` : X.P.mes ? 'contactos en el mes' : 'contactos en la semana');

// ---------------- Semanas y meses, computer (kit: fx.semanas_comp). est: { periodo: 'Semana' | 'Mes', cual, persona, todos } ----------------
export function semanasComp(D, est = {}) {
  const X = semanasDe(D, est), { yo, hoy, P, A, R } = X, uno = !!A.elegida, per = P.mes ? 'mes' : 'semana', pasado = P.mes ? 'El mes pasado' : 'La semana pasada';
  const llena = P.mes ? X.meta : sumar(R, (r) => (r.meta && r.habiles ? Math.round(r.meta / r.habiles * 5) : 0)), habiles = R.length ? Math.max(...R.map((r) => r.habiles || 0)) : 0, gente = R.filter((r) => r.meta).length || 1;
  const porDia = habiles ? Math.round(X.n / (gente * habiles) * 10) / 10 : 0, hA = X.antesF.length ? Math.max(...X.antesF.map((r) => r.habiles || 0)) : 0, porDiaA = hA ? Math.round(X.nAntes / ((X.antesF.filter((r) => r.meta).length || 1) * hA) * 10) / 10 : null;
  const v = neto(sumar(X.O, (o) => o.total)), OA = (D.ordenes || []).filter((o) => A.quienes.includes(o.vendedor) && o.vendedor !== 'Daniel' && (P.mes ? o.fecha.slice(0, 7) === P.antes : lunesDe(o.fecha) === P.antes));
  const hrs = sumar(R, (r) => r.horas), hrsH = sumar(R, (r) => r.horas_habiles);
  const banda = [
    { l: uno ? 'Contactos' : 'Contactos del equipo', v: llena ? `${X.n} <span style="font-size: 17px; color: #c9c4b7;">de ${llena}</span>` : String(X.n),
      t: `${X.enCurso && !P.mes ? `Al ${DIA[utc(hoy).getUTCDay()]} el ritmo pide ${X.meta}. ` : X.enCurso ? `A hoy el ritmo pide ${X.meta}. ` : ''}${P.antes ? `${pasado} cerró en ${X.nAntes}.` : ''}`.trim(), pct: llena ? pc(X.n, llena) : null, pace: llena && X.enCurso && !P.mes ? pc(X.meta, llena) : null, tono: null },
    { l: uno ? 'Contactos al día' : 'Por persona al día', v: String(porDia), t: `La meta es 6.${porDiaA != null ? ` ${pasado}: ${porDiaA}.` : ''}`, pct: null, pace: null, tono: porDia >= 6 ? 'g' : porDia >= 3 ? 'a' : 'r' },
    { l: `Vendido en ${P.mes ? 'el mes' : 'la semana'}`, v: A.elegida === 'Daniel' ? '—' : peso(v), t: A.elegida === 'Daniel' ? 'Daniel no lleva venta directa.' : `${plural(X.O.length, 'orden', 'órdenes')}.${P.antes ? ` ${pasado}: ${peso(neto(sumar(OA, (o) => o.total)))} en ${OA.length}.` : ''}`, pct: null, pace: null, tono: null },
    { l: 'Trabajo registrado', v: `${horas(hrs)} de ${horas(hrsH)}`, t: 'Estimado: visita 1 h, llamada 10 min, mensaje 5 min.', pct: null, pace: null, tono: null }];
  const W16 = X.W16, meses = W16.map((w, i) => (i === 0 || w.slice(5, 7) !== W16[i - 1].slice(5, 7) ? MES[+w.slice(5, 7) - 1].slice(0, 3) : ''));
  const act = (D.semanas || []).find((r) => r.semana === D.semana_actual && r.meta), metaHoy = act ? act.meta : 30;
  const ver = est.todos ? X.C : X.C.slice(0, 8);
  return { titulo: 'Semanas y meses', buzon: buzon(D), quien: quien(yo).etiqueta, cuando: cuandoDice(X), pestanas: pestanas(D, false), periodo: P.mes ? 'Mes' : 'Semana', antes: !!P.antes, despues: !!P.despues, banda,
    personas: A.personas, persona: A.persona, bajo: alDia(X), tope: 40, tendencia: `Tendencia, ${W16.length} semanas`, tarjetas: A.quienes.map((p) => tarjetaSem(D, X, p)),
    semaforo: W16.length > 1 ? { nota: `Verde: 30 o más. Ámbar: de 15 a 29. Rojo: menos de 15.${W16[W16.length - 1] === D.semana_actual ? ' La última va en curso y se mide contra su ritmo.' : ''}`, meses, filas: A.quienes.filter((p) => p !== CASA).map((p) => [esc(p), W16.map((w) => ((D.semanas || []).find((r) => r.semana === w && r.persona === p) || {}).contactos || 0)]),
      actual: P.mes ? -1 : W16.indexOf(P.k), verde: 30, ambar: 15, enCurso: W16.indexOf(D.semana_actual), verdeHoy: metaHoy, ambarHoy: Math.round(metaHoy / 2) } : null,
    contactos: { cuenta: `${X.C.length} ${P.mes ? 'este mes' : 'esta semana'}`.replace(/ est[ae] (mes|semana)$/, (m) => (X.enCurso ? m : P.mes ? ' en el mes' : ' en la semana')), resto: X.C.length > ver.length ? `Ver los ${X.C.length}` : '', vacio: `Nadie ha registrado contactos en ${P.mes ? 'este mes' : 'esta semana'}.`,
      filas: ver.map((r) => [dm(r.fecha), esc(r.persona), esc(r.cuenta), esc(corta(r.resultado || '', 150)), esc(r.actividad || ''), esc(r.medio || ''), tiempo(MIN(r)), abre(D, r.cuenta)]) },
    vendido: { cuenta: `${plural(X.O.length, 'orden', 'órdenes')} · ${peso(v)}`, vacio: A.elegida === 'Daniel' ? 'Daniel no lleva venta directa.' : `Sin órdenes en ${P.mes ? 'el mes' : 'la semana'}.`,
      filas: X.O.slice(0, 12).map((o) => [`${dm(o.fecha)} · ${esc(o.cliente)}${uno ? '' : ` · ${esc(nombreDe(o.vendedor))}`}`, peso(neto(o.total))]), resto: X.O.length > 12 ? `Y ${X.O.length - 12} más, en Ventas del mes.` : '' }, cual: P.k };
}

// ---------------- Semanas y meses, phone (kit: fx.semanas_tel). est: the same ----------------
export function semanasTel(D, est = {}) {
  const X0 = semanasDe(D, est), yo = D.yo, tu = !yo.admin;
  // on the phone one person at a time: Dirección picks who (the first one to start with)
  const X = yo.admin && !X0.A.elegida ? semanasDe(D, { ...est, persona: GENTE[0] }) : X0, { hoy, P, A } = X, p = A.elegida, r = X.de(p), pasado = P.mes ? 'El mes pasado' : 'La semana pasada';
  const a = X.antesF[0] || null, v = neto(sumar(X.O, (o) => o.total)), OA = (D.ordenes || []).filter((o) => o.vendedor === p && (P.mes ? o.fecha.slice(0, 7) === P.antes : lunesDe(o.fecha) === P.antes));
  const llena = r && r.meta && r.habiles ? (P.mes ? r.meta : Math.round(r.meta / r.habiles * 5)) : 0, n = r ? r.contactos : 0, falta = r ? Math.max(0, r.meta - n) : 0, T = p === CASA ? { tend: null, valores: [] } : tendencia(D, p, X.W16);
  const banda = [['Contactos', llena ? `${n} de ${llena}` : String(n), r && r.meta ? `${X.enCurso ? `Al ${DIA[utc(hoy).getUTCDay()]} el ritmo pide ${r.meta}${falta ? `: ${tu ? 'te' : 'le'} faltan ${falta}` : ''}. ` : ''}${tu ? 'Vas' : 'Va'} en ${r.por_dia} al día y la meta es 6.` : 'Sin meta de contactos.', llena ? pc(n, llena) : null, llena && X.enCurso && !P.mes ? pc(r.meta, llena) : null, null],
    [`Vendido en ${P.mes ? 'el mes' : 'la semana'}`, p === 'Daniel' ? '—' : peso(v), p === 'Daniel' ? 'No lleva venta directa.' : `${plural(X.O.length, 'orden', 'órdenes')}.${P.antes ? ` ${pasado}: ${peso(neto(sumar(OA, (o) => o.total)))}.` : ''}`, null, null, null],
    ['Trabajo registrado', r ? `${horas(r.horas)} de ${horas(r.horas_habiles)}` : '0 h', 'Estimado: visita 1 h, llamada 10 min, mensaje 5 min.', null, null, null]];
  const W16 = X.W16, vals = T.valores, mitad = Math.ceil(W16.length / 2), rango = (L) => (L.length ? `Del ${+L[0].slice(8)} de ${MES[+L[0].slice(5, 7) - 1]} al ${+masDias(L[L.length - 1], 6).slice(8)} de ${MES[+masDias(L[L.length - 1], 6).slice(5, 7) - 1]}` : '');
  const act = (D.semanas || []).find((s) => s.semana === D.semana_actual && s.meta), metaHoy = act ? act.meta : 30, ver = est.todos ? X.C : X.C.slice(0, 3);
  return { titulo: 'Semanas y meses', buzon: buzon(D), cuando: P.mes ? `${may(MES[+P.k.slice(5, 7) - 1])} ${P.k.slice(0, 4)}` : semanaCorta(P.k), antetitulo: P.mes ? 'Mes' : 'Semana', pestanas: pestanas(D, true), periodo: P.mes ? 'Mes' : 'Semana', antes: !!P.antes, despues: !!P.despues,
    personas: yo.admin ? [...GENTE, nombreDe(CASA)] : [], persona: yo.admin ? nombreDe(p) : '', banda,
    nivel: r ? [veredicto(r), P.mes ? 'Productivo: llegó a su meta de contactos. A medias: a la mitad o más. Flojo: menos de la mitad.' : 'Verde: 30 contactos o más. Ámbar: de 15 a 29. Rojo: menos de 15.'] : null,
    hecho: { titulo: tu ? 'Qué hiciste' : 'Qué hizo', cuenta: r ? `${plural(n, 'contacto', 'contactos')} · ${plural(r.cuentas, 'cuenta', 'cuentas')}` : '0 contactos',
      barras: r ? [['Mensajes', r.mensajes], ['Visitas', r.presencial], ['Llamadas', r.llamadas]].sort((x, y) => y[1] - x[1]) : [], tope: r ? Math.max(1, r.mensajes, r.presencial, r.llamadas) : 1,
      filas: r ? [['Prospección', String(r.prospeccion)], ['Catas, capacitaciones y eventos', String(r.catas)], ['Cobranza', String(r.cobranza)]] : [] },
    tend: T.tend ? [`Tendencia, ${W16.length} semanas`, T.tend[0], T.tend[1], vals, 40] : null,
    semaforo: p !== CASA && W16.length > 1 ? { filas: [[rango(W16.slice(0, mitad)), vals.slice(0, mitad)], [`${rango(W16.slice(mitad))}.${W16[W16.length - 1] === D.semana_actual ? ' La última va en curso.' : ''}`.replace(/^\./, ''), vals.slice(mitad)]].filter(([, L]) => L.length),
      actual: P.mes ? -1 : W16.indexOf(P.k), verde: 30, ambar: 15, enCurso: W16.indexOf(D.semana_actual), verdeHoy: metaHoy, ambarHoy: Math.round(metaHoy / 2) } : null,
    contactos: { titulo: tu ? 'A quién contactaste' : 'A quién contactó', cuenta: `${X.C.length} ${X.enCurso ? (P.mes ? 'este mes' : 'esta semana') : P.mes ? 'en el mes' : 'en la semana'}`, resto: X.C.length > ver.length ? `Ver los ${X.C.length}` : '',
      vacio: `Sin contactos registrados en ${P.mes ? 'este mes' : 'esta semana'}.`, filas: ver.map((c) => [dm(c.fecha), esc(c.cuenta), esc([c.actividad, String(c.medio || '').toLowerCase(), tiempo(MIN(c))].filter(Boolean).join(' · ')), esc(corta(c.resultado || '', 150)), abre(D, c.cuenta)]) },
    vendido: { titulo: tu ? 'Qué vendiste' : 'Qué vendió', cuenta: p === 'Daniel' ? 'No lleva venta directa' : `${plural(X.O.length, 'orden', 'órdenes')} · ${peso(v)}`, vacio: p === 'Daniel' ? 'Vende por su distribuidor.' : `Sin órdenes en ${P.mes ? 'el mes' : 'la semana'}.`,
      filas: X.O.slice(0, 8).map((o) => [`${dm(o.fecha)} · ${esc(o.cliente)}`, peso(neto(o.total))]) }, cual: P.k, quienEs: p };
}
