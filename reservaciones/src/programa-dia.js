// One day of the Programas calendar, opened from its card (Eric, 18 Dec 2026, V10: "if you touch a day... a pop-up that
// could leverage the equivalent of the resumen de servicio for that day", without sending you to Reservas). Counts only:
// the bookings by time with their people and the prepaid experiences of that time (Stripe), the walk-ins and those who
// did not come once the day is served. No names, no phones, no money.
//   diaPrograma(g, fecha) -> { fecha, horas: [{ hora, reservas, personas, experiencias: [{ nombre, n }] }],
//                              sinReservar: { visitas, personas } | null, noLlegaron, canceladas }
import { horaLocal } from './fechas.js';
import { nombreExperiencia } from './experiencias.js';

const todos = async (db, sql, ...b) => (await db.prepare(sql).bind(...b).all()).results || [];

export async function diaPrograma(g, fecha) {
  const [rs, pagos] = await Promise.all([
    todos(g, `SELECT scheduled_at AS t, COALESCE(party_size, 0) AS p, status AS s, IFNULL(origin, '') AS o FROM ot_reservations WHERE service_date = ?`, fecha),
    todos(g, `SELECT service_time AS h, experience_id AS e, COUNT(*) AS n FROM stripe_payments WHERE service_date = ? AND amount_minor - IFNULL(refunded_minor, 0) > 0 GROUP BY 1, 2`, fecha).catch(() => []),
  ]);
  const horas = new Map(), hora = (h) => { if (!horas.has(h)) horas.set(h, { hora: h, reservas: 0, personas: 0, experiencias: [] }); return horas.get(h); };
  let visitas = 0, sinPersonas = 0, noLlegaron = 0, canceladas = 0;
  for (const r of rs) {
    if (r.s === 'cancelled') { canceladas++; continue; }
    if (r.o === 'walk-in') { visitas++; sinPersonas += Number(r.p) || 0; continue; }
    if (r.s === 'no_show') { noLlegaron++; continue; }
    const x = hora(r.t == null ? '' : horaLocal(Number(r.t))); x.reservas++; x.personas += Number(r.p) || 0;
  }
  // a prepaid experience goes on its hour; one with no booking at that hour still shows, on its own line
  for (const p of pagos) { const x = hora(String(p.h || '').slice(0, 5)); x.experiencias.push({ nombre: nombreExperiencia(p.e), n: Number(p.n) || 0 }); }
  return {
    fecha,
    horas: [...horas.values()].sort((a, b) => (a.hora || '99').localeCompare(b.hora || '99')),
    sinReservar: visitas ? { visitas, personas: sinPersonas } : null,
    noLlegaron, canceladas,
  };
}
