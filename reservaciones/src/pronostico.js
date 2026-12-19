// How many people to expect on the days ahead: what is booked, plus the people who usually still book for such a day,
// plus the people who usually come without a reservation on that weekday, beside the same weekday a year ago. It is the
// staffing number, so it is plain arithmetic a manager can check: walk-ins = Parrot's restaurant guests and tour tickets
// minus the reserved guests seated in each, averaged over the last six of that weekday; late bookings = the people of
// the bookings made after this same point before each of those days, averaged the same way.
import { sumarDias, diaSemana } from './fechas.js';
import { COMENSALES_DESDE } from './ventas.js';
import { comensalesSql } from './comensales.js';

const todos = (db, sql, ...b) => db.prepare(sql).bind(...b).all().then((r) => r.results || []);
const SEMANAS = 6;
const ANIO = 364;

// Who came, by Parrot (Eric, 7 Dec 2026). The restaurant and the store ring up on two kinds of check: "Comer aquí"
// (DINE_IN) always has a table and the guest count the server typed; "Para llevar" (TAKE_OUT) is the store register,
// where a tour ticket ("Tour …", category Enoturismo) is one visitor and a bottle to go or a shop item is nobody new.
const TOURS = "i.category = 'Enoturismo' AND i.item_name LIKE 'Tour%'";
// A booking at a tour table (REC…) is a tour visitor; every other one sits in the restaurant.
const VISITA = "table_name LIKE 'REC%'";

/** Map(date -> { mesas, tours }) from Parrot's closed checks, for days with trusted guest counts. */
export async function llegadas(db, desde, hasta) {
  const d0 = desde < COMENSALES_DESDE ? COMENSALES_DESDE : desde, out = new Map();
  if (d0 > hasta) return out;
  const [mesas, tours] = await Promise.all([
    todos(db, `SELECT local_date AS d, SUM(${comensalesSql()}) AS n FROM pos_orders WHERE status = 'FINISHED' AND order_type = 'DINE_IN' AND local_date BETWEEN ? AND ? GROUP BY local_date`, d0, hasta),
    todos(db, `SELECT i.local_date AS d, SUM(i.quantity) AS n FROM pos_items i JOIN pos_orders o ON o.uuid = i.order_uuid
      WHERE o.status = 'FINISHED' AND i.status = 'ACTIVE' AND ${TOURS} AND i.local_date BETWEEN ? AND ? GROUP BY i.local_date`, d0, hasta),
  ]);
  const de = (d) => out.get(d) || out.set(d, { mesas: 0, tours: 0 }).get(d);
  for (const r of mesas) de(r.d).mesas = Number(r.n) || 0;
  for (const r of tours) de(r.d).tours = Math.round(Number(r.n) || 0);
  return out;
}

/** People without a booking: restaurant guests beyond the reserved ones seated there, plus tour tickets beyond the
 *  reserved tour visitors. Each side floors at 0, so a late check or a missed check-in never makes the other negative. */
export const sinReserva = (p, rest, vis) => Math.max(0, p.mesas - rest) + Math.max(0, p.tours - vis);

/** Who came on days already served (Eric, 7 Dec 2026: backwards, the useful number is everyone who came). Map(date ->
 *  { total, conReserva, sinRest, sinTours, mesas, tours }) for dates up to today with Parrot's counts. With a booking:
 *  every booking not cancelled and not a no-show on past days; today, only those already arrived. */
export async function vinieron(db, desde, hasta, hoy) {
  const fin = hasta < hoy ? hasta : hoy, out = new Map();
  if (desde > fin) return out;
  const [p, res] = await Promise.all([
    llegadas(db, desde, fin),
    todos(db, `SELECT service_date AS d, SUM(CASE WHEN ${VISITA} THEN 0 ELSE COALESCE(party_size, 0) END) AS rest, SUM(CASE WHEN ${VISITA} THEN COALESCE(party_size, 0) ELSE 0 END) AS vis
      FROM ot_reservations WHERE origin <> 'walk-in' AND status NOT IN ('cancelled', 'no_show') AND service_date BETWEEN ? AND ?
        AND (service_date < ? OR status = 'completed' OR arrived_at IS NOT NULL OR seated_at IS NOT NULL) GROUP BY service_date`, desde, fin, hoy),
  ]);
  const r = new Map(res.map((x) => [x.d, x]));
  for (const [d, x] of p) {
    if (!x.mesas && !x.tours) continue;
    const rest = Number(r.get(d)?.rest) || 0, vis = Number(r.get(d)?.vis) || 0;
    const sinRest = Math.max(0, x.mesas - rest), sinTours = Math.max(0, x.tours - vis);
    out.set(d, { total: rest + vis + sinRest + sinTours, conReserva: rest + vis, sinRest, sinTours, mesas: x.mesas, tours: x.tours });
  }
  return out;
}

const NORMAL_SEMANAS = 13;
/** A usual day of each weekday: everyone who came (vinieron's total: booked or not), averaged over the days of that
 *  weekday in the last three months that have Parrot's count. Map(weekday -> { total, muestras }); a weekday with no
 *  counted day is absent, so the page says nothing about it instead of comparing with zero. */
export async function normales(db, hoy) {
  const v = await vinieron(db, sumarDias(hoy, -7 * NORMAL_SEMANAS), sumarDias(hoy, -1), hoy), porDia = new Map();
  for (const [d, x] of v) { const w = diaSemana(d); if (!porDia.has(w)) porDia.set(w, []); porDia.get(w).push(x.total); }
  return new Map([...porDia].map(([w, xs]) => [w, { total: Math.round(xs.reduce((a, b) => a + b, 0) / xs.length), muestras: xs.length }]));
}

/** Map(date -> { sinReservar, muestras, anio, porReservar, suelenReservar, lados? }) for the given future dates.
 *  Bookings keep coming until the day itself, so what is booked today is never the whole of it. porReservar: the people
 *  who usually still book for such a day from this moment on. For each recent day of that weekday it counts the people
 *  of the bookings that came and were made later than the moment as far from that day as now is from the date asked;
 *  the average over those days. suelenReservar: the people who usually come with a booking on that weekday.
 *  With clase (Map(confirmation_id -> 'r' | 't'), src/partido.js), lados gives both for each side of the day in two:
 *  { r: { porReservar, suelenReservar }, t: { … } }; a booking clase does not know is the restaurant's. */
export async function pronostico(db, fechas, hoy, ahora = Date.now(), { clase = null } = {}) {
  const out = new Map();
  if (!fechas.length) return out;
  const desde = sumarDias(hoy, -7 * SEMANAS), ayer = sumarDias(hoy, -1);
  const [vinieron, reservados, anio, hechas] = await Promise.all([
    llegadas(db, desde, ayer),
    todos(db, `SELECT service_date AS d, SUM(CASE WHEN ${VISITA} THEN 0 ELSE COALESCE(party_size, 0) END) AS rest, SUM(CASE WHEN ${VISITA} THEN COALESCE(party_size, 0) ELSE 0 END) AS vis
      FROM ot_reservations WHERE status = 'completed' AND origin <> 'walk-in' AND service_date BETWEEN ? AND ? GROUP BY service_date`, desde, ayer),
    todos(db, `SELECT local_date AS d, guests AS n FROM pos_daily_history WHERE local_date IN (${fechas.map(() => '?').join(',')})`, ...fechas.map((f) => sumarDias(f, -ANIO))),
    // the bookings that came on those days (the ones "who came" counts), each with the moment it was made
    todos(db, "SELECT confirmation_id AS id, service_date AS d, COALESCE(party_size, 0) AS p, created_at AS c FROM ot_reservations WHERE origin <> 'walk-in' AND status NOT IN ('cancelled', 'no_show') AND service_date BETWEEN ? AND ?", desde, ayer),
  ]);
  const res = new Map(reservados.map((r) => [r.d, r]));
  const porDia = new Map(), contados = new Map();             // weekday -> [walk-ins of each recent day], [those days]
  for (const [d, p] of vinieron) {
    if (!p.mesas) continue;                                   // no guest count that day (closed, or not synced): no sample
    const r = res.get(d), w = diaSemana(d), v = sinReserva(p, Number(r?.rest) || 0, Number(r?.vis) || 0);
    if (!porDia.has(w)) { porDia.set(w, []); contados.set(w, []); }
    porDia.get(w).push(v); contados.get(w).push(d);
  }
  const deDia = new Map();                                    // date -> [[people, made at]]
  for (const r of hechas) { if (!deDia.has(r.d)) deDia.set(r.d, []); deDia.get(r.d).push([Number(r.p) || 0, r.c == null ? null : Number(r.c), clase ? clase.get(r.id) || 'r' : 'r']); }
  // Wansoft did not always record guests: a day with orders and 0 guests is "no data", never "nobody came".
  const hace = new Map(anio.map((r) => [r.d, r.n == null || !(Number(r.n) > 0) ? null : Number(r.n)]));
  const media = (xs) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length);
  for (const f of fechas) {
    const w = diaSemana(f), m = porDia.get(w) || [], ds = contados.get(w) || [];
    // the same distance back from each sample day: a booking made after that moment is one that, for the date asked, is still to come
    const tarde = (lado) => ds.map((d) => { const corte = ahora - (Date.parse(f) - Date.parse(d)); return (deDia.get(d) || []).reduce((a, [p, c, l]) => a + (c != null && c > corte && (!lado || l === lado) ? p : 0), 0); });
    const todas = (lado) => ds.map((d) => (deDia.get(d) || []).reduce((a, [p, , l]) => a + (!lado || l === lado ? p : 0), 0));
    const lado = (l) => ({ porReservar: ds.length ? media(tarde(l)) : null, suelenReservar: ds.length ? media(todas(l)) : null });
    out.set(f, { sinReservar: m.length ? media(m) : null, muestras: m.length, anio: hace.get(sumarDias(f, -ANIO)) ?? null, ...lado(null),
      ...(clase ? { lados: { r: lado('r'), t: lado('t') } } : {}) });
  }
  return out;
}
