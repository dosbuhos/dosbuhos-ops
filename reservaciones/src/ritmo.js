// The booking pace of the next eight weeks, day by day (Eric, 18 Dec 2026, from the promotions strategy: manage the
// calendar like a hotel; every Monday look eight weeks ahead, push the dates that are behind and stop pushing the ones
// that fill on their own). A date is compared with itself on a usual day, not with a target: what is usually already
// booked for that weekday at this distance from it (pronostico: the usual bookings less the ones that usually still
// come). OpenTable bookings only, walk-ins aside; a reward for booking ahead should move these numbers first.
//   ritmoReservas(g, hoy, ahora) -> { desde, hasta, dias: [...], curva: [{ dias, parte }], atras, adelante } | null
import { sumarDias, diaSemana, rango, OFFSET_S } from './fechas.js';
import { pronostico } from './pronostico.js';
import { diasAbiertos } from './ventas.js';

const todos = (db, sql, ...b) => db.prepare(sql).bind(...b).all().then((r) => r.results || []);
export const SEMANAS_RITMO = 8;
const MINIMO = 4;                          // a date usually holding fewer people by now says nothing either way
// "Behind": a quarter under what is usually booked by now, only when that is MINIMO people or more (0 against 2 says
// nothing). "Ahead": a quarter over and three people more, whatever the usual (Eric, 18 Dec 2026: 28 booked where a
// usual day holds 1 is ahead).
export const estadoRitmo = (reservadas, esperadas) => (esperadas == null ? 'normal'
  : esperadas >= MINIMO && reservadas < 0.75 * esperadas ? 'atras' : reservadas >= 1.25 * esperadas && reservadas - esperadas >= 3 ? 'adelante' : 'normal');

export async function ritmoReservas(g, hoy, ahora = Date.now()) {
  const hasta = sumarDias(hoy, 7 * SEMANAS_RITMO - 1);
  const [abiertos, filas] = await Promise.all([
    diasAbiertos(g, hoy, ahora).catch(() => new Set([0, 3, 4, 5, 6])),
    // people booked per date, and those booked before 13:00 (the morning the strategy wants filled)
    todos(g, `SELECT service_date AS f, SUM(COALESCE(party_size, 0)) AS p,
        SUM(CASE WHEN scheduled_at IS NOT NULL AND CAST(strftime('%H', scheduled_at / 1000 - ${OFFSET_S}, 'unixepoch') AS INTEGER) < 13 THEN COALESCE(party_size, 0) ELSE 0 END) AS am
      FROM ot_reservations WHERE service_date BETWEEN ? AND ? AND status NOT IN ('cancelled', 'no_show') AND IFNULL(origin, '') <> 'walk-in' GROUP BY service_date`, hoy, hasta),
  ]);
  const por = new Map(filas.map((x) => [x.f, x]));
  const fechas = rango(hoy, hasta).filter((f) => abiertos.has(diaSemana(f)) || por.has(f));
  const usual = await pronostico(g, fechas, hoy, ahora);
  const dias = fechas.map((f) => {
    const x = por.get(f), u = usual.get(f) || {}, reservadas = Number(x?.p) || 0;
    const suelen = u.suelenReservar ?? null, esperadas = suelen == null ? null : Math.max(0, suelen - (u.porReservar || 0));
    return { fecha: f, reservadas, manana: Number(x?.am) || 0, esperadas, suelen, estado: estadoRitmo(reservadas, esperadas) };
  });
  if (!dias.some((d) => d.suelen != null)) return null;
  // the share of a usual day's bookings already made at each distance, from the dates themselves (people-weighted)
  const curva = [56, 30, 14, 7, 1].map((n) => {
    const cerca = dias.filter((d) => d.suelen > 0 && Math.abs((Date.parse(d.fecha) - Date.parse(hoy)) / 86_400_000 - n) <= Math.max(3, Math.round(n / 8)));
    const s = cerca.reduce((a, d) => a + d.suelen, 0), e = cerca.reduce((a, d) => a + d.esperadas, 0);
    return { dias: n, parte: s ? e / s : null };
  }).filter((c) => c.parte != null);
  return { desde: hoy, hasta, dias, curva, atras: dias.filter((d) => d.estado === 'atras').length, adelante: dias.filter((d) => d.estado === 'adelante').length };
}
