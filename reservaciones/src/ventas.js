// Sales as Parrot rang them up, read from the growth database (pos_orders, pos_items, pos_payments), plus the old
// point of sale's daily totals (pos_daily_history, Wansoft) for the same weeks a year earlier. Read-only.
//
// Definitions, the same as Growth Terminal so both apps show the same numbers (growth/src/read/sales.ts):
//   venta neta      finished checks, total minus IVA, after discounts
//   comensales      customers on dine-in checks ("Comer aquí"), trusted from COMENSALES_DESDE on; never from take-out
//                   checks (the shop and the counter ring one "customer" per check)
//   comparable      net without private events (an event check's money, eventosSql). It is the figure every screen shows
//                   and compares, against last week and last year alike (Eric, 24 Dec 2026: events are a business of
//                   their own, said apart with the total that includes them); Wansoft never had the events either
//   un año antes    52 weeks back (364 days), so every day is compared with the same weekday
//   prepagos        what was paid ahead online (OpenTable in Stripe, Rezdy before it) is income of the day of the visit,
//                   in every figure and comparison, here and in Growth Terminal (Eric, 20 Dec 2026). Recorridos matches
//                   each prepayment to the Parrot check that re-rang it, so only the money no check holds is added
//                   (without IVA); before Parrot, the Rezdy money Wansoft's transfers and PayPal do not cover
import { sumarDias, rango, lunesDe, primeroDelMes, finDeMes, diasEntre, diaSemana, menor, OFFSET_S } from './fechas.js';
import { cuentasLigadas, porCanal, cobroRed, diferenciasPersonas, mejoresClientes } from './cuentas.js';
import { clima, cieloDeServicio } from './clima.js';
import { vinieron } from './pronostico.js';
import { comensalesSql } from './comensales.js';
import { prepagosPorDia } from './recorridos.js';

export const COMENSALES_DESDE = '2026-11-04';
export const CATEGORIA_EVENTOS = 'Eventos';
const ANIO = 364;
/** The first of the month n months before the month of d ("2026-12-01", 11 → "2026-01-01"). */
const mesesAtras = (d, n) => { const y = Number(d.slice(0, 4)), m = Number(d.slice(5, 7)) - 1 - n, yy = y + Math.floor(m / 12), mm = ((m % 12) + 12) % 12 + 1;
  return `${yy}-${String(mm).padStart(2, '0')}-01`; };
/** The same calendar day a year earlier; null for 29 February. */
/** A month row's guests only when every day with checks counted them: a sum of the counted days alone reads as the month's
 *  (Eric, 24 Dec 2026: August said 458 guests, only 1–9 August from Wansoft; Parrot's counts before COMENSALES_DESDE are
 *  one per table, so those days carry none). */
const contados = (S, fechas, campo = 'comensales') => { const dia = (d) => S.dias.get(d), con = fechas.filter((d) => (dia(d)?.cuentas || 0) > 0);
  return con.length && con.every((d) => dia(d)[campo] != null) ? con.reduce((a, d) => a + dia(d)[campo], 0) : null; };
/** Tables (Parrot's dine-in checks) and the other tickets (shop, tours at the counter), with what each averaged. */
const mesasYTickets = (S, fechas, cuentas, netoParrot) => {
  const mesas = contados(S, fechas, 'mesas'); if (mesas === null) return { mesas: null, tickets: null };
  const netoMesas = contados(S, fechas, 'netoMesas') || 0, tickets = Math.max(0, cuentas - mesas);
  return { mesas, tickets, ticketMesa: mesas ? Math.round(netoMesas / mesas) : null, ticketTicket: tickets ? Math.round(Math.max(0, netoParrot - netoMesas) / tickets) : null };
};
const unAnioAntes = (d) => (d.slice(5) === '02-29' ? null : `${Number(d.slice(0, 4)) - 1}${d.slice(4)}`);
/** Closed days (Monday and Tuesday) may sit between the last Wansoft day and the first Parrot day. */
const HUECO_MAX = 4;

const todos = (db, sql, ...b) => db.prepare(sql).bind(...b).all().then((r) => r.results || []);
const n = (v) => Number(v) || 0;

// ---------- The lines of business, from Parrot's item categories ----------
// Anything not listed is the kitchen and the bar, so a new menu section lands in Restaurante; the screen lists the
// categories inside each line, so nothing is filed out of sight.
export const LINEAS = [
  { id: 'restaurante', nombre: 'Restaurante' },
  { id: 'experiencias', nombre: 'Tours y degustaciones' },
  { id: 'tienda', nombre: 'Tienda y vino para llevar' },
  { id: 'eventos', nombre: 'Eventos' },
];
export function lineaDe(categoria) {
  const c = String(categoria || '').trim().toLowerCase();
  if (c === 'eventos') return 'eventos';
  if (['enoturismo', 'degustaciones', 'picnics'].includes(c)) return 'experiencias';
  if (c.startsWith('tienda') || c === 'vino para llevar' || c.includes('wine library')) return 'tienda';
  return 'restaurante';
}

// ---------- Private events, apart (Eric, 24 Dec 2026: "make sure that Pulso doesn't add events revenue to restaurant and
// enoturismo revenue... it's kind of a separate business unit. I want it in my total sales") ----------
// A check with an "Eventos" item is an event check, and its event money is the check less anything else rung on it.
// Read from the check, not the item: an open-amount item ("Evento (monto abierto)") comes from Parrot at $0, its amount
// only on the check, so adding up the items missed the $51,750 event Brenda rang up on 24 Dec. Binds: category,
// category, from, to, category.
export const eventosSql = `SELECT o.local_date AS d, COUNT(*) AS cuentas,
    SUM(MAX(0, (o.total_minor - o.taxes_minor) - COALESCE((SELECT SUM(COALESCE(x.subtotal_minor, CAST(ROUND(x.total_minor / 1.16) AS INTEGER))) FROM pos_items x
      WHERE x.order_uuid = o.uuid AND x.status = 'ACTIVE' AND x.category <> ?), 0))) AS neto,
    SUM(MAX(0, o.total_minor - COALESCE((SELECT SUM(x.total_minor) FROM pos_items x WHERE x.order_uuid = o.uuid AND x.status = 'ACTIVE' AND x.category <> ?), 0))) AS con_iva
  FROM pos_orders o WHERE o.status = 'FINISHED' AND o.local_date BETWEEN ? AND ?
    AND EXISTS (SELECT 1 FROM pos_items i WHERE i.order_uuid = o.uuid AND i.status = 'ACTIVE' AND i.category = ?) GROUP BY o.local_date`;

// ---------- Daily totals across both points of sale ----------
let primerParrot = { at: 0, d: null };
/** Tests start from a clean slate. */
export function olvidar() { primerParrot = { at: 0, d: null }; abiertos = { at: 0, dias: null }; }
async function inicioParrot(db, ahora) {
  if (primerParrot.d && ahora - primerParrot.at < 3_600_000) return primerParrot.d;
  const r = await db.prepare('SELECT MIN(local_date) AS d FROM pos_orders').first();
  primerParrot = { at: ahora, d: r?.d ?? null };
  return primerParrot.d;
}

/** One entry per day with sales, between two dates, and what is needed to tell "closed" from "nobody was recording". */
export async function ventasDiarias(db, desde, hasta, ahora = Date.now(), rezdy, antes) {
  const parrotDesde = await inicioParrot(db, ahora);
  const [parrot, eventos, historia, tramo] = await Promise.all([
    todos(db, `SELECT local_date AS d, COUNT(*) AS cuentas, SUM(total_minor - taxes_minor) AS neto, SUM(total_minor) AS con_iva, SUM(discounts_minor) AS descuentos,
        SUM(CASE WHEN total_minor = 0 THEN 1 ELSE 0 END) AS sin_cobro,
        SUM(CASE WHEN order_type = 'DINE_IN' THEN ${comensalesSql()} END) AS comensales, SUM(CASE WHEN order_type = 'DINE_IN' THEN total_minor - taxes_minor ELSE 0 END) AS neto_mesa,
        SUM(CASE WHEN order_type = 'DINE_IN' THEN 1 ELSE 0 END) AS mesas
      FROM pos_orders WHERE status = 'FINISHED' AND local_date BETWEEN ? AND ? GROUP BY local_date`, desde, hasta),
    todos(db, eventosSql, CATEGORIA_EVENTOS, CATEGORIA_EVENTOS, desde, hasta, CATEGORIA_EVENTOS),
    todos(db, 'SELECT local_date AS d, orders AS cuentas, guests AS comensales, net_minor AS neto, total_minor AS con_iva, dine_in_net_minor AS neto_mesa, discounts_minor AS descuentos FROM pos_daily_history WHERE local_date BETWEEN ? AND ?', desde, hasta),
    db.prepare('SELECT MIN(local_date) AS a, MAX(local_date) AS b FROM pos_daily_history').first(),
  ]);
  const dias = new Map();
  for (const r of historia) if (!parrotDesde || r.d < parrotDesde) dias.set(r.d, { neto: n(r.neto), comparable: n(r.neto), conIva: n(r.con_iva), cuentas: n(r.cuentas), comensales: r.comensales === null ? null : n(r.comensales), netoMesa: n(r.neto_mesa), mesas: null, netoMesas: null, descuentos: n(r.descuentos), sinCobro: null, fuente: 'wansoft' });
  const ev = new Map(eventos.map((r) => [r.d, r]));
  for (const r of parrot) {
    const neto = n(r.neto), fiable = r.d >= COMENSALES_DESDE, e = ev.get(r.d), en = Math.min(neto, n(e && e.neto));
    dias.set(r.d, { neto, comparable: neto - en, eventos: en, eventosConIva: n(e && e.con_iva), eventosCuentas: n(e && e.cuentas), conIva: n(r.con_iva), cuentas: n(r.cuentas), mesas: n(r.mesas), netoMesas: n(r.neto_mesa), comensales: fiable && r.comensales !== null ? n(r.comensales) : null,
      netoMesa: fiable ? n(r.neto_mesa) : null, descuentos: n(r.descuentos), sinCobro: n(r.sin_cobro), fuente: 'parrot' });
  }
  // Prepayments, up to today, on every day: the money no Parrot check holds goes into the day and into "comparable",
  // so a year back is compared prepaid with prepaid (see the top; Eric, 20 Dec 2026: "should apply everywhere").
  const hoyL = new Date(ahora - OFFSET_S * 1000).toISOString().slice(0, 10), pb = hasta < hoyL ? hasta : hoyL;
  if (desde <= pb) {
    const pre = await prepagosPorDia(db, desde, pb, ...(rezdy ? [rezdy, antes || {}] : [])).catch(() => new Map());
    for (const [d, x] of pre) {
      const exp = Math.round(n(x.exp) / 1.16), coc = Math.round(n(x.cocina) / 1.16);
      if (!exp && !coc) continue;
      const D = dias.get(d) || { neto: 0, comparable: 0, conIva: 0, cuentas: 0, mesas: parrotDesde && d >= parrotDesde ? 0 : null, netoMesas: parrotDesde && d >= parrotDesde ? 0 : null, comensales: d >= COMENSALES_DESDE ? 0 : null, netoMesa: d >= COMENSALES_DESDE ? 0 : null, descuentos: 0, sinCobro: 0, fuente: parrotDesde && d >= parrotDesde ? 'parrot' : 'wansoft' };
      D.neto += exp + coc; D.comparable += exp + coc; D.conIva += n(x.exp) + n(x.cocina); D.prepagoExp = exp; D.prepagoCocina = coc; D.prepagoItems = x.items || {};
      dias.set(d, D);
    }
  }
  const historiaDesde = tramo?.a ?? null, historiaHasta = tramo?.b ?? null;
  /** True when a day with no row means "closed", not "nobody was recording". */
  const cubierto = (d, hoy) => {
    if (d > hoy) return false;
    if (parrotDesde && d >= parrotDesde) return true;
    if (!historiaDesde || !historiaHasta || d < historiaDesde) return false;
    if (d <= historiaHasta) return true;
    return !!parrotDesde && diasEntre(historiaHasta, parrotDesde) <= HUECO_MAX;
  };
  return { dias, cubierto, parrotDesde };
}

// ---------- The Ventas screen ----------
export const PERIODOS = ['dia', 'semana', 'mes', 'anio'];
/** The dates of a period and how far back its "previous" one sits: a day and a week compare with the week before; a
 *  month compares with four weeks before, so weekdays line up (a calendar month has a different mix of weekends). A year
 *  compares only with the year before (the same days 52 weeks back), so its "previous" is that same comparison. */
export function periodoDe(periodo, fecha) {
  if (periodo === 'anio') { const y = Number(fecha.slice(0, 4)); return { desde: `${y}-01-01`, hasta: `${y}-12-31`, atras: ANIO, anterior: `${y - 1}-01-01`, siguiente: `${y + 1}-01-01` }; }
  if (periodo === 'dia') return { desde: fecha, hasta: fecha, atras: 7, anterior: sumarDias(fecha, -1), siguiente: sumarDias(fecha, 1) };
  if (periodo === 'mes') { const a = primeroDelMes(fecha), b = finDeMes(fecha); return { desde: a, hasta: b, atras: 28, anterior: primeroDelMes(sumarDias(a, -1)), siguiente: sumarDias(b, 1) }; }
  const a = lunesDe(fecha); return { desde: a, hasta: sumarDias(a, 6), atras: 7, anterior: sumarDias(a, -7), siguiente: sumarDias(a, 7) };
}

const cambio = (actual, antes) => (antes > 0 ? { antes, pct: ((actual - antes) / antes) * 100 } : null);

export async function ventas(env, periodo, fecha, hoy, ahora = Date.now()) {
  const db = env.GROWTH, P = periodoDe(periodo, fecha);
  const corte = menor(P.hasta, hoy), dias = P.desde <= corte ? rango(P.desde, corte) : [];
  const tendDesde = sumarDias(lunesDe(corte < P.desde ? P.desde : corte), -77);                 // 12 weeks, Monday to Sunday, ending with the current one
  const esAnio = periodo === 'anio', y0 = Number(P.desde.slice(0, 4)) - 1;
  // a month: its row list is the months, this one and the eleven before it (Eric, 24 Dec 2026: "The month view should
  // display stats for the months not days"), each against the same calendar days a year earlier
  const esMes = periodo === 'mes', mes0 = esMes ? mesesAtras(P.desde, 11) : null;
  const [actual, antes, tend, tendAnio, previo, doce, doceAntes] = await Promise.all([
    ventasDiarias(db, sumarDias(P.desde, -P.atras), P.hasta, ahora, env.REZDY),
    ventasDiarias(db, sumarDias(P.desde, -ANIO), sumarDias(P.hasta, -ANIO), ahora, env.REZDY),
    ventasDiarias(db, tendDesde, corte, ahora, env.REZDY),
    ventasDiarias(db, sumarDias(tendDesde, -ANIO), sumarDias(corte, -ANIO), ahora, env.REZDY),
    esAnio ? ventasDiarias(db, `${y0}-01-01`, `${y0}-12-31`, ahora, env.REZDY) : null,
    esMes ? ventasDiarias(db, mes0, P.hasta, ahora, env.REZDY) : null,
    esMes ? ventasDiarias(db, unAnioAntes(mes0), unAnioAntes(P.hasta) || `${Number(P.hasta.slice(0, 4)) - 1}-02-28`, ahora, env.REZDY) : null,
  ]);
  const de = (S, d) => S.dias.get(d);
  const suma = (S, fechas, campo) => fechas.reduce((a, d) => a + (de(S, d)?.[campo] ?? 0), 0);

  // Totals of the period so far.
  const neto = suma(actual, dias, 'neto'), cuentas = suma(actual, dias, 'cuentas');
  const conComensales = dias.filter((d) => de(actual, d) && de(actual, d).comensales !== null);
  const comensales = conComensales.length ? suma(actual, conComensales, 'comensales') : null;
  const netoMesa = conComensales.length ? suma(actual, conComensales, 'netoMesa') : null;
  const sinConteo = dias.filter((d) => de(actual, d) && de(actual, d).comensales === null).length;

  // Against the period before (same weekdays) and the same weekdays a year earlier. Null unless every day of both
  // sides was being recorded, so a gap never passes for a drop.
  const cubiertoTodo = (S, fechas) => fechas.length > 0 && fechas.every((d) => S.cubierto(d, hoy));
  const previas = dias.map((d) => sumarDias(d, -P.atras)), anuales = dias.map((d) => sumarDias(d, -ANIO));
  const comparable = suma(actual, dias, 'comparable');
  const vsAnterior = !esAnio && cubiertoTodo(actual, dias) && cubiertoTodo(actual, previas) ? cambio(comparable, suma(actual, previas, 'comparable')) : null;
  const evConIva = suma(actual, dias, 'eventosConIva'), evCuentas = suma(actual, dias, 'eventosCuentas');
  const vsAnio = cubiertoTodo(actual, dias) && cubiertoTodo(antes, anuales) ? cambio(comparable, suma(antes, anuales, 'comparable')) : null;
  const previasCom = conComensales.map((d) => sumarDias(d, -P.atras));
  const comensalesAntes = conComensales.length && previasCom.every((d) => d >= COMENSALES_DESDE && actual.cubierto(d, hoy)) ? cambio(comensales, suma(actual, previasCom, 'comensales')) : null;

  // A year: one row per calendar month against the same calendar month of the year before (its total, without events,
  // as everywhere a year back is compared). A month counts only when every day of it so far was being recorded.
  const meses = esAnio ? Array.from({ length: 12 }, (_, i) => {
    const mm = String(i + 1).padStart(2, '0'), a = `${P.desde.slice(0, 4)}-${mm}-01`, b = finDeMes(a), fechas = a <= corte ? rango(a, menor(b, corte)) : [];
    const pa = `${y0}-${mm}-01`, pfechas = rango(pa, finDeMes(pa));
    return { mes: a.slice(0, 7), futuro: a > hoy, parcial: fechas.length > 0 && b > corte,
      neto: fechas.length && cubiertoTodo(actual, fechas) ? suma(actual, fechas, 'comparable') : null, cuentas: fechas.length ? suma(actual, fechas, 'cuentas') - suma(actual, fechas, 'eventosCuentas') : null,
      comensales: contados(actual, fechas), mesas: contados(actual, fechas, 'mesas'),
      anio: cubiertoTodo(previo, pfechas) ? suma(previo, pfechas, 'comparable') : null, anioNeto: cubiertoTodo(previo, pfechas) ? suma(previo, pfechas, 'neto') : null };
  }) : null;
  const ultimosMeses = esMes ? Array.from({ length: 12 }, (_, i) => {
    const a = mesesAtras(P.desde, 11 - i), b = finDeMes(a), fechas = a <= corte ? rango(a, menor(b, corte)) : [];
    // a month in course against the same days of it a year earlier; a whole month against the whole month
    const pfechas = fechas.map(unAnioAntes).filter(Boolean);
    return { mes: a.slice(0, 7), parcial: fechas.length > 0 && b > corte,
      neto: fechas.length && cubiertoTodo(doce, fechas) ? suma(doce, fechas, 'comparable') : null,
      cuentas: fechas.length ? suma(doce, fechas, 'cuentas') - suma(doce, fechas, 'eventosCuentas') : null,
      comensales: contados(doce, fechas), sinComensales: contados(doce, fechas) === null && suma(doce, fechas, 'cuentas') > 0, mesas: contados(doce, fechas, 'mesas'),
      anio: pfechas.length && cubiertoTodo(doceAntes, pfechas) ? suma(doceAntes, pfechas, 'comparable') : null };
  }) : null;
  const anioPrevio = esAnio ? (() => { const f = rango(`${y0}-01-01`, `${y0}-12-31`), vistos = f.filter((d) => previo.cubierto(d, hoy));
    return vistos.length ? { anio: y0, neto: suma(previo, vistos, 'comparable'), completo: vistos.length === f.length, desde: vistos[0] } : null; })() : null;

  // Beside each day: its sales without private events (comparable, what a year back is compared with), the weather it
  // had (the last month is all the forecast service keeps; servicio is the sky during service hours, which the day's
  // own code is not) and who came, with and without a booking, as the Reservas pages count them (restaurant guests
  // and tour tickets).
  const [tiempo, vino] = esAnio ? [new Map(), new Map()] : await Promise.all([clima(ahora).catch(() => new Map()), vinieron(db, P.desde, corte, hoy).catch(() => new Map())]);
  const serie = esAnio ? [] : rango(P.desde, P.hasta).map((d) => {
    const x = de(actual, d), y = de(antes, sumarDias(d, -ANIO)), z = de(actual, sumarDias(d, -P.atras));
    const visto = actual.cubierto(d, hoy), t = tiempo.get(d), v = vino.get(d);
    return { fecha: d, futuro: d > hoy, neto: visto ? x?.comparable ?? 0 : null, comparable: visto ? x?.comparable ?? 0 : null, ...(visto && x?.eventos ? { eventos: x.eventos } : {}), cuentas: visto ? (x?.cuentas ?? 0) - (x?.eventosCuentas ?? 0) : null,
      mesas: x ? x.mesas ?? null : visto && actual.parrotDesde && d >= actual.parrotDesde ? 0 : null, comensales: x ? x.comensales : visto && d >= COMENSALES_DESDE ? 0 : null,
      anterior: actual.cubierto(sumarDias(d, -P.atras), hoy) ? z?.comparable ?? 0 : null, anio: antes.cubierto(sumarDias(d, -ANIO), hoy) ? y?.comparable ?? 0 : null,
      clima: t && t.max != null ? { codigo: t.codigo, max: t.max, servicio: t.servicio ?? cieloDeServicio(t.horas) } : null, vinieron: v ? { total: v.total, conReserva: v.conReserva, sinReserva: v.sinRest + v.sinTours } : null };
  });

  // Twelve weeks of weekly sales, with the same weeks a year earlier.
  const tendencia = [];
  for (let w = tendDesde; w <= corte; w = sumarDias(w, 7)) {
    const fechas = rango(w, sumarDias(w, 6)), vistas = fechas.filter((d) => d <= hoy);
    tendencia.push({ semana: w, parcial: vistas.length < 7, neto: vistas.every((d) => tend.cubierto(d, hoy)) ? suma(tend, vistas, 'comparable') : null,
      comensales: vistas.some((d) => de(tend, d)) && vistas.filter((d) => de(tend, d)).every((d) => de(tend, d).comensales !== null) ? suma(tend, vistas, 'comensales') : null,
      anio: vistas.every((d) => tendAnio.cubierto(sumarDias(d, -ANIO), hoy)) ? suma(tendAnio, vistas.map((d) => sumarDias(d, -ANIO)), 'comparable') : null });
  }

  // The parts only Parrot has: hours, products, payments.
  const conParrot = !!actual.parrotDesde && dias.length > 0 && corte >= actual.parrotDesde;
  const [horas, productos, pagos, reservas, fresco] = conParrot ? await Promise.all([
    todos(db, `SELECT local_date AS d, CAST(strftime('%H', created_at / 1000 - ${OFFSET_S}, 'unixepoch') AS INTEGER) AS h, COUNT(*) AS cuentas, SUM(total_minor - taxes_minor) AS neto
      FROM pos_orders o WHERE status = 'FINISHED' AND local_date BETWEEN ? AND ?
        AND NOT EXISTS (SELECT 1 FROM pos_items i WHERE i.order_uuid = o.uuid AND i.status = 'ACTIVE' AND i.category = ?) GROUP BY local_date, h`, P.desde, corte, CATEGORIA_EVENTOS),
    todos(db, `SELECT i.item_name AS nombre, i.category AS categoria, SUM(i.quantity) AS cantidad, SUM(COALESCE(i.subtotal_minor, CAST(ROUND(i.total_minor / 1.16) AS INTEGER))) AS neto
      FROM pos_items i JOIN pos_orders o ON o.uuid = i.order_uuid WHERE o.status = 'FINISHED' AND i.status = 'ACTIVE' AND i.local_date BETWEEN ? AND ? GROUP BY i.item_name, i.category`, P.desde, corte),
    todos(db, `SELECT p.payment_type AS tipo, COUNT(*) AS pagos, SUM(p.amount_minor) AS monto, SUM(p.tip_minor) AS propina FROM pos_payments p JOIN pos_orders o ON o.uuid = p.order_uuid
      WHERE p.status = 'CHARGED' AND o.status = 'FINISHED' AND p.local_date BETWEEN ? AND ? GROUP BY p.payment_type`, P.desde, corte),
    // Walk-ins (imported from Guest Center) are counted apart: they are not reservations.
    todos(db, "SELECT CASE WHEN origin = 'walk-in' THEN 'walk_in' ELSE status END AS estado, COUNT(*) AS reservas, SUM(COALESCE(party_size, 0)) AS personas FROM ot_reservations WHERE service_date BETWEEN ? AND ? AND NOT (origin = 'walk-in' AND status = 'cancelled') GROUP BY 1", P.desde, corte),
    db.prepare('SELECT MAX(fetched_at) AS t FROM pos_orders').first(),
  ]) : [[], [], [], [], null];

  // Checks matched to OpenTable's visits (src/cuentas.js): spend per person by how they booked, what OpenTable's
  // network costs, head counts that disagree; and the best guests of the last 90 days.
  const [ligadas, noventa] = conParrot ? await Promise.all([cuentasLigadas(db, P.desde, corte), cuentasLigadas(db, sumarDias(hoy, -90), hoy)]) : [null, null];
  const vip = noventa && env.DB ? await mejoresClientes(env, noventa) : [];
  const difs = ligadas ? diferenciasPersonas(ligadas) : [];

  // Checks still open today (Eric, 6 Dec 2026: "where the day is going to close"): Parrot's OPEN orders of today,
  // not yet in the totals above, which count only closed ones.
  const abiertas = conParrot && hoy >= P.desde && hoy <= P.hasta
    ? await db.prepare("SELECT COUNT(*) AS cuentas, SUM(total_minor - taxes_minor) AS neto, SUM(COALESCE(customers, 0)) AS comensales, group_concat(NULLIF(table_name, ''), ', ') AS mesas FROM pos_orders WHERE status = 'OPEN' AND local_date = ?").bind(hoy).first()
    : null;

  // Today's OpenTable prepayments, said beside the figure (it counts closed Parrot checks only; Recorridos matches them so
  // nothing is counted twice), and a gap check: tables seated with no Parrot check for over an hour means the terminal
  // did not reach Parrot's cloud, not a day without sales (Eric, 20 Dec 2026: "Sunday is showing no money closed").
  const esHoy = hoy >= P.desde && hoy <= P.hasta;
  const [otS, posP] = esHoy ? await Promise.all([
    db.prepare('SELECT MIN(seated_at) AS s, SUM(party_size) AS p FROM ot_reservations WHERE service_date = ? AND seated_at IS NOT NULL').bind(hoy).first(),
    db.prepare("SELECT MIN(created_at) AS c, SUM(CASE WHEN order_type = 'DINE_IN' THEN COALESCE(customers, 0) ELSE 0 END) AS p FROM pos_orders WHERE local_date = ? AND status <> 'VOIDED'").bind(hoy).first(),
  ]).catch(() => [null, null]) : [null, null];
  const hora = (ms) => new Date(ms - OFFSET_S * 1000).toISOString().slice(11, 16);
  const sentada = n(otS && otS.s), primera = n(posP && posP.c);
  // A table seated well before the first check is common (a tour first, lunch later): it is a gap only when Parrot's
  // checks also hold fewer people than OpenTable seated (20 Dec 2026: first check 13:28, a walk-in seated 12:09, yet
  // 56 people in checks against 46 seated, so nothing was missing and the warning misled).
  const faltanPersonas = n(otS && otS.p) > n(posP && posP.p);
  const hueco = sentada && ahora - sentada > 60 * 60_000 && (!primera || (primera - sentada > 60 * 60_000 && faltanPersonas)) ? { sentadas: hora(sentada), primera: primera ? hora(primera) : null } : null;

  const porLinea = new Map(LINEAS.map((l) => [l.id, { ...l, neto: 0, categorias: new Map() }]));
  const items = productos.map((p) => ({ nombre: String(p.nombre), categoria: String(p.categoria || 'Sin categoría'), linea: lineaDe(p.categoria), cantidad: n(p.cantidad), neto: n(p.neto) })).filter((p) => p.neto > 0 || p.cantidad > 0);
  // The prepaid visits no Parrot check holds go into the item and category Parrot files the same visit under, people
  // included (a tour into "Tour con Degustación de 4 Vinos", Enoturismo), never a category of their own (Eric, 20 Dec
  // 2026: "don't make it a category"). Each day's rounding is settled on its biggest item, so the lines add up. Days
  // before Parrot have no items: their prepayments are in the figure with Wansoft's sales, which have no lines either.
  const prepExp = suma(actual, dias, 'prepagoExp'), prepCoc = suma(actual, dias, 'prepagoCocina');
  const pre = new Map();
  for (const d of dias) {
    const D = de(actual, d), xs = Object.entries(D?.prepagoItems || {});
    if (!xs.length) continue;
    let dia = 0, mayor = null;
    for (const [nombre, x] of xs) {
      const k = `${x.c}\u0000${nombre}`, it = pre.get(k) || { nombre, categoria: x.c, cantidad: 0, neto: 0 }, v = Math.round(n(x.m) / 1.16);
      it.cantidad += n(x.q); it.neto += v; dia += v; pre.set(k, it);
      if (!mayor || n(x.m) > mayor.m) mayor = { it, m: n(x.m) };
    }
    mayor.it.neto += n(D.prepagoExp) + n(D.prepagoCocina) - dia;
  }
  for (const x of pre.values()) {
    const p = items.find((i) => i.nombre === x.nombre && i.categoria === x.categoria);
    if (p) { p.cantidad += x.cantidad; p.neto += x.neto; } else items.push({ ...x, linea: lineaDe(x.categoria) });
  }
  for (const p of items) { if (p.linea === 'eventos') continue; const l = porLinea.get(p.linea); l.neto += p.neto; l.categorias.set(p.categoria, (l.categorias.get(p.categoria) || 0) + p.neto); }
  // events from their checks (an open amount is $0 on its item); their products are left in the list, marked by line
  const eventos = neto - comparable, lEv = porLinea.get('eventos');
  if (eventos > 0) { lEv.neto = eventos; lEv.categorias.set(CATEGORIA_EVENTOS, eventos); }
  const lineas = [...porLinea.values()].map((l) => ({ id: l.id, nombre: l.nombre, neto: l.neto, categorias: [...l.categorias].map(([nombre, neto]) => ({ nombre, neto })).sort((a, b) => b.neto - a.neto || a.nombre.localeCompare(b.nombre, 'es')) }));
  items.sort((a, b) => b.neto - a.neto || a.nombre.localeCompare(b.nombre, 'es'));

  return {
    hoy, periodo, desde: P.desde, hasta: P.hasta, corte: dias.length ? corte : null, anterior: P.anterior, siguiente: P.siguiente, atras: P.atras, enCurso: P.hasta > hoy && P.desde <= hoy,
    parrotDesde: actual.parrotDesde, conParrot, comensalesDesde: COMENSALES_DESDE,
    // the figure is the business without events; the events, with their IVA and checks, beside it, and the total with them
    total: { neto: dias.length ? comparable : null, conEventos: dias.length ? neto : null, eventos, eventosConIva: evConIva, eventosCuentas: evCuentas,
      conIva: suma(actual, dias, 'conIva') - evConIva, cuentas: cuentas - evCuentas, comensales, sinConteo, ticketComensal: comensales ? Math.round(netoMesa / comensales) : null,
      ticketCuenta: cuentas - evCuentas ? Math.round((comparable - prepExp - prepCoc) / (cuentas - evCuentas)) : null,
      // restaurant tables apart from shop and tour tickets (Eric, 24 Dec 2026): Parrot's "Comer aquí" checks against the rest;
      // Wansoft did not tell them apart, so a period with Wansoft days has none
      ...mesasYTickets(actual, dias, cuentas - evCuentas, comparable - prepExp - prepCoc), descuentos: suma(actual, dias, 'descuentos'), sinCobro: conParrot ? suma(actual, dias, 'sinCobro') : null,
      propinas: conParrot ? pagos.reduce((a, p) => a + n(p.propina), 0) : null },
    vs: { anterior: vsAnterior, anio: vsAnio, comensales: comensalesAntes },
    serie, tendencia, ...(esAnio ? { meses, anioPrevio } : {}), ...(esMes ? { meses: ultimosMeses } : {}),
    horas: horas.map((r) => ({ fecha: r.d, hora: n(r.h), cuentas: n(r.cuentas), neto: n(r.neto) })),
    // Every product of the period, heaviest in sales first. Not only the best sellers: the page also orders them by
    // pieces, and a cheap product sold many times is far down by sales (7 to 13 Dec 2026: the fourth by pieces was not
    // among the first 80 by sales); the wine by label is put together from this list too. 500 bounds a year (350 in 2026).
    lineas, productos: items.slice(0, 500), productosTotal: items.length,
    pagos: pagos.map((p) => ({ tipo: String(p.tipo || 'Sin tipo'), pagos: n(p.pagos), monto: n(p.monto), propina: n(p.propina) })).sort((a, b) => b.monto - a.monto),
    reservas: reservas.filter((r) => r.estado !== 'walk_in').map((r) => ({ estado: r.estado, reservas: n(r.reservas), personas: n(r.personas) })),
    sinReserva: (() => { const w = reservas.find((r) => r.estado === 'walk_in'); return w ? { visitas: n(w.reservas), personas: n(w.personas) } : null; })(),
    fresco: fresco?.t ?? null,
    prepagos: prepExp + prepCoc ? { monto: prepExp + prepCoc } : null, hueco,
    abiertas: abiertas?.cuentas ? { cuentas: n(abiertas.cuentas), neto: n(abiertas.neto), comensales: n(abiertas.comensales), mesas: String(abiertas.mesas || '') } : null,
    ...(ligadas ? { canales: porCanal(ligadas), cobroRed: cobroRed(ligadas), diferencias: { total: difs.length, ejemplos: difs.slice(0, 5) }, vip } : {}),
  };
}

/** Sales of each day of a week, for the manifest: side by side with the reservations, never joined to them. */
export async function ventasDeLaSemana(db, desde, hasta, hoy, ahora = Date.now()) {
  const S = await ventasDiarias(db, desde, hasta, ahora);
  const out = new Map();
  for (const d of rango(desde, hasta)) {
    const x = S.dias.get(d);
    if (!x) { out.set(d, S.cubierto(d, hoy) ? { neto: 0, conIva: 0, cuentas: 0, comensales: d >= COMENSALES_DESDE ? 0 : null, ticket: null } : null); continue; }
    out.set(d, { neto: x.comparable, conIva: x.conIva - n(x.eventosConIva), cuentas: x.cuentas - n(x.eventosCuentas), comensales: x.comensales, ticket: x.comensales ? Math.round(x.netoMesa / x.comensales) : null });
  }
  return out;
}

/** The weekdays the restaurant has been open lately (0 = Sunday), from the checks of the last eight weeks. */
let abiertos = { at: 0, dias: null };
export async function diasAbiertos(db, hoy, ahora = Date.now()) {
  if (abiertos.dias && ahora - abiertos.at < 3_600_000) return abiertos.dias;
  const r = await todos(db, "SELECT DISTINCT local_date AS d FROM pos_orders WHERE status = 'FINISHED' AND local_date >= ?", sumarDias(hoy, -56));
  const cuenta = new Map();
  for (const x of r) cuenta.set(diaSemana(x.d), (cuenta.get(diaSemana(x.d)) || 0) + 1);
  // A weekday counts as open when it had sales in at least three of those weeks (one private event does not open Mondays).
  const dias = new Set([...cuenta].filter(([, c]) => c >= 3).map(([d]) => d));
  abiertos = { at: ahora, dias: dias.size ? dias : new Set([0, 1, 2, 3, 4, 5, 6]) };
  return abiertos.dias;
}
