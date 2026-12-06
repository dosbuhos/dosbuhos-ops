// How many people to expect on the days ahead: what is booked, plus the people who usually come without a reservation
// on that weekday, beside the same weekday a year ago. It is the staffing number, so it is plain arithmetic a manager
// can check: walk-ins = Parrot's dine-in guests minus the reserved guests seated that day, averaged over the last six
// of that weekday.
import { sumarDias, diaSemana } from './fechas.js';
import { COMENSALES_DESDE } from './ventas.js';

const todos = (db, sql, ...b) => db.prepare(sql).bind(...b).all().then((r) => r.results || []);
const SEMANAS = 6;
const ANIO = 364;

/** Map(date -> { sinReservar, muestras, anio }) for the given future dates. */
export async function pronostico(db, fechas, hoy) {
  const out = new Map();
  if (!fechas.length) return out;
  const desde = sumarDias(hoy, -7 * SEMANAS), ayer = sumarDias(hoy, -1);
  const [comensales, reservados, anio] = await Promise.all([
    todos(db, "SELECT local_date AS d, SUM(customers) AS n FROM pos_orders WHERE status = 'FINISHED' AND order_type = 'DINE_IN' AND local_date BETWEEN ? AND ? GROUP BY local_date", desde, ayer),
    todos(db, "SELECT service_date AS d, SUM(COALESCE(party_size, 0)) AS n FROM ot_reservations WHERE status = 'completed' AND origin <> 'walk-in' AND service_date BETWEEN ? AND ? GROUP BY service_date", desde, ayer),
    todos(db, `SELECT local_date AS d, guests AS n FROM pos_daily_history WHERE local_date IN (${fechas.map(() => '?').join(',')})`, ...fechas.map((f) => sumarDias(f, -ANIO))),
  ]);
  const res = new Map(reservados.map((r) => [r.d, Number(r.n) || 0]));
  const porDia = new Map();                                   // weekday -> [walk-ins of each recent day]
  for (const c of comensales) {
    if (c.d < COMENSALES_DESDE || c.n == null) continue;      // guest counts before this date are not trusted
    const w = diaSemana(c.d), v = Math.max(0, (Number(c.n) || 0) - (res.get(c.d) || 0));
    if (!porDia.has(w)) porDia.set(w, []); porDia.get(w).push(v);
  }
  // Wansoft did not always record guests: a day with orders and 0 guests is "no data", never "nobody came".
  const hace = new Map(anio.map((r) => [r.d, r.n == null || !(Number(r.n) > 0) ? null : Number(r.n)]));
  for (const f of fechas) {
    const m = porDia.get(diaSemana(f)) || [];
    out.set(f, { sinReservar: m.length ? Math.round(m.reduce((a, b) => a + b, 0) / m.length) : null, muestras: m.length, anio: hace.get(sumarDias(f, -ANIO)) ?? null });
  }
  return out;
}
