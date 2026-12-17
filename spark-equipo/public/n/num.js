// What today's app works out on the screen (public/app.js: marcador, titular, urgente, kpis), with the model as an argument,
// so a new screen shows the same number as today's. Nothing here draws.
import { semanaDe, mesSemanal, lunesDe, sumaDias, SEMANAL_DESDE } from '../regla.js';
import { dias } from './vivo.js';

export const GENTE = ['José Luis', 'Carlos', 'Daniel'], CASA = 'Tito';
// Sales before taxes: Zoho totals carry IEPS and IVA.
export const neto = (n) => Math.round(n / 1.4674);
export const peso = (n) => (n == null ? '—' : '$' + Math.round(n).toLocaleString('en-US'));
export const sumar = (L, f) => L.reduce((t, x) => t + (f(x) || 0), 0);
export const pc = (a, b) => (b ? Math.round(a / b * 100) : null);
export const signo = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n) + '%';

// The month and the year of one person or of several: what was sold, the goal, the goal to date and the share of the month gone.
// For several people only those with a budget count, as on today's Inicio.
export function ventas(D, quien) {
  const Y = D.hoy.slice(0, 4), mH = +D.hoy.slice(5, 7), dH = +D.hoy.slice(8), dMes = new Date(+Y, mH, 0).getDate(), P = D.presupuesto || { meses: {} };
  const M = (p) => (String(P.anio) === Y && (P.meses[p] || []).length === 12 ? P.meses[p] : null);
  const vDe = (p, m) => neto(sumar(D.ordenes.filter((o) => o.vendedor === p && o.fecha.slice(0, 4) === Y && +o.fecha.slice(5, 7) === m), (o) => o.total));
  const varios = Array.isArray(quien), G = varios ? quien.filter(M) : [quien];
  const mes = sumar(G, (p) => vDe(p, mH)), anio = sumar(G, (p) => sumar([...Array(mH).keys()], (i) => vDe(p, i + 1)));
  const con = G.filter(M), metaMes = sumar(con, (p) => M(p)[mH - 1]), anual = sumar(con, (p) => sumar(M(p), (x) => x));
  const aFecha = sumar(con, (p) => Math.round(sumar(M(p).slice(0, mH - 1), (x) => x) + M(p)[mH - 1] * dH / dMes));
  return { mes, anio, metaMes, anual, aFecha, paso: dH / dMes, conMeta: con.length > 0, mH };
}

// Contacts: this week's row of a person, and the sums of the month and of the year (from the first week with records).
export const semDe = (D, w, p) => D.semanas.find((r) => r.semana === w && r.persona === p);
export function contactos(D, p) {
  const Y = D.hoy.slice(0, 4), ym = D.hoy.slice(0, 7), w = semDe(D, D.semana_actual, p);
  const ws = D.semanas.filter((r) => r.persona === p && r.veredicto !== 'Sin datos' && r.semana.slice(0, 4) === Y), wm = ws.filter((r) => r.semana.slice(0, 7) === ym);
  const porDia = w && w.habiles && w.meta ? w.meta / w.habiles : p === CASA ? 0 : 6, ant = semDe(D, sumaDias(D.semana_actual, -7), p);
  return { semana: w ? w.contactos : 0, ritmo: w ? w.meta : 0, completa: Math.round(porDia * 5), pasada: ant ? ant.contactos : 0,
    mes: sumar(wm, (r) => r.contactos), metaMes: sumar(wm, (r) => r.meta), anio: sumar(ws, (r) => r.contactos), metaAnio: sumar(ws, (r) => r.meta),
    desde: ws.reduce((m, r) => (!m || r.semana < m ? r.semana : m), '') };
}

// The weekly rule (regla.js): this week as it stands, the last finished week (frozen when it was), and the month.
export function semanal(D, p) {
  const hoy = D.hoy, l = lunesDe(hoy), cong = D.semanas_regla || [], fr = (x) => cong.find((c) => c.semana === x && c.persona === p);
  const ant = sumaDias(l, -7), ultima = ant < SEMANAL_DESDE ? null : fr(ant) || (sumaDias(ant, 7) < hoy ? semanaDe(D.contactos, D.seguimiento, p, ant) : null);
  return { actual: semanaDe(D.contactos, D.seguimiento, p, l), ultima, mes: mesSemanal(D.contactos, D.seguimiento, cong, p, hoy.slice(0, 7), hoy) };
}

export const porConciliar = (f) => !!f.conciliar;
export const abiertasDe = (D, p) => (D.preguntas || []).filter((q) => !q.respondida && q.para === p);
// A lead from Pulso nobody has moved: no contact noted and no task made for it.
export const leadsSinAvance = (D) => (D.leads || []).filter((l) => l.estado !== 'contactado' && !(D.tareas || []).some((t) => t.lead === l.id));
// A timestamp of Pulso (milliseconds) as a day in San Miguel (UTC-6 all year).
export const diaDe = (ms) => new Date(Number(ms) - 6 * 36e5).toISOString().slice(0, 10);

// What cannot wait for one person, as facts (each screen words them). `info` marks the health of the book, which is not for today.
export function urgente(D, p) {
  const U = [], hoy = D.hoy, q = abiertasDe(D, p);
  if (q.length) U.push({ tipo: 'preguntas', L: q });
  if (p !== CASA) { const a = semanal(D, p).actual; if (a.sin_fecha.length || a.vencidas.length) U.push({ tipo: 'crm', a }); }
  // what Dirección asked; the CRM's follow-ups have their own folded list (migration 0028)
  const T = (D.tareas || []).filter((t) => t.persona === p && t.estado !== 'hecha' && t.tipo !== 'seguimiento' && dias(hoy, t.vence) <= 3);
  if (T.length) U.push({ tipo: 'tareas', L: T, venc: T.filter((t) => t.vence < hoy) });
  const C = (D.plan || []).filter((c) => c.persona === p && c.visible && c.estado !== 'hecho' && c.fecha && dias(hoy, c.fecha) <= 3);
  if (C.length) U.push({ tipo: 'plan', L: C, venc: C.filter((c) => c.fecha < hoy) });
  const E = (D.eventos || []).filter((e) => e.persona === p && e.estado === 'aprobado' && e.fecha < hoy);
  if (E.length) U.push({ tipo: 'eventos', L: E, viejo: Math.max(...E.map((e) => dias(e.fecha, hoy))) });
  const L = leadsSinAvance(D).filter((l) => l.de === p);
  if (L.length) U.push({ tipo: 'leads', L });
  const rv = (D.revision || []).filter((r) => r.vendedor === p && r.estado === 'pendiente');
  if (rv.length) U.push({ tipo: 'confirmar', L: rv, total: neto(sumar(rv, (r) => r.total)) });
  const reg = (D.foco || []).find((f) => f.persona === p && f.tipo === 'registrar');
  if (reg) U.push({ tipo: 'registrar', f: reg });
  const venc = D.seguimiento.filter((r) => r.persona === p && r.estado === 'vencida' && r.dias_vencido > 14).sort((a, b) => b.dias_vencido - a.dias_vencido);
  if (venc.length) U.push({ tipo: 'seguimiento', L: venc });
  const toca = ((D.pedidos || []).find((x) => x.vendedor === p) || {}).ya_les_tocaba || [];
  if (toca.length) U.push({ tipo: 'tocaba', info: true, L: toca, esperado: neto(sumar(toca, (c) => (c.pedidos_12m ? c.total_12m / c.pedidos_12m : 0))) });
  const K = D.clientes.filter((c) => c.vendedor === p && c.actual > 0).sort((a, b) => b.actual - a.actual), tot = sumar(K, (c) => c.actual), F = ((D.cobranza || {}).facturas || []);
  if (K.length && tot && K[0].actual / tot > .25) U.push({ tipo: 'dependencia', info: true, cliente: K[0].cliente, pct: Math.round(K[0].actual / tot * 100),
    debe: sumar(F.filter((f) => f.cliente === K[0].cliente && (f.dias || 0) > 90 && !porConciliar(f)), (f) => f.saldo) });
  const viejas = F.filter((f) => f.vendedor === p && (f.dias || 0) > 90 && !porConciliar(f));
  if (viejas.length) U.push({ tipo: 'saldos', info: true, L: viejas, total: sumar(viejas, (f) => f.saldo), clientes: [...new Set(viejas.map((f) => f.cliente))] });
  return U;
}

// The board of a sales executive, as today's KPIs screen scores it: [what, weight, result, points or null when Spark cannot measure it].
export function tablero(D, p) {
  const hoy = D.hoy, ym = hoy.slice(0, 7), mH = +hoy.slice(5, 7), V = ventas(D, p), cap = (x) => Math.max(0, Math.min(1, x)), r = V.aFecha ? V.anio / V.aFecha : 0;
  const e = (D.crecimiento || []).find((x) => x.persona === p) || { nuevos: [] }, cal = e.nuevos.filter((c) => neto(c.monto) >= 3500).length, metaN = 2 * mH, K = contactos(D, p);
  const capa = D.contactos.filter((c) => c.persona === p && c.fecha.slice(0, 7) === ym && c.actividad === 'Capacitación').length;
  const seg = D.seguimiento.filter((x) => x.persona === p && x.estado !== 'cerrada'), segOk = seg.length ? seg.filter((x) => x.estado !== 'vencida').length / seg.length : null;
  const T = (D.tareas || []).filter((t) => t.persona === p && t.vence <= hoy), tOk = T.length ? T.filter((t) => t.estado === 'hecha' && t.hecha_fecha <= t.vence).length / T.length : null;
  const Q = (D.calidad || []).filter((x) => x.persona === p && x.semana.slice(0, 7) === ym), qProm = Q.length ? sumar(Q, (x) => (x.ajuste != null ? x.ajuste : x.puntos)) / Q.length : null;
  const pct = (x) => Math.round(x * 100) + '%';
  const filas = [['Ventas contra presupuesto', 45, `${peso(V.anio)} de ${peso(V.aFecha)} a la fecha (${Math.round(r * 100)}%)`, 45 * cap(r)],
    ['Cuentas nuevas calificadas', 10, `${cal} del año con $3,500 o más; meta ${metaN} (2 al mes)`, 10 * cap(cal / metaN)],
    ['Copeos activos', 5, 'El CRM todavía no registra copeos', null],
    ['Contactos del mes', 8, `${K.mes} de ${K.metaMes} (30 por semana)`, K.metaMes ? 8 * cap(K.mes / K.metaMes) : null],
    ['Capacitaciones del mes', 5, `${capa} de 2`, 5 * cap(capa / 2)],
    ['Seguimientos al día', 6, segOk == null ? 'Sin cuentas en seguimiento' : `${pct(segOk)} de ${seg.length} cuentas sin fecha vencida`, segOk == null ? null : 6 * segOk],
    ['Tareas a tiempo', 6, tOk == null ? 'Ninguna tarea ha vencido todavía' : `${pct(tOk)} de ${T.length} cerradas a tiempo`, tOk == null ? null : 6 * tOk],
    ['Calidad de los contactos', 15, qProm == null ? 'Se califica cada martes la semana anterior' : `${Math.round(qProm)} de 100 este mes`, qProm == null ? null : 15 * qProm / 100]];
  const med = filas.filter((f) => f[3] != null);
  return { filas, puntos: Math.round(sumar(med, (f) => f[3])), mide: sumar(med, (f) => f[1]) };
}

// Names in Zoho that are not clients: Carlos Tapia, the head of sales, ordered samples under his own name until December 2026
// (now they ship straight to the account). Left out of the clients' gains and losses and of the contact warnings (Eric, 17 Dec).
const nC = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
export const NO_CLIENTES = new Set(['carlos tapia']);
export const noEsCliente = (n) => NO_CLIENTES.has(nC(n));
