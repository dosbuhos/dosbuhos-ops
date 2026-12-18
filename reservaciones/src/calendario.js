// One month of Programas, day by day (Eric, 18 Dec 2026, V9: "see the slow spots" and make sure a program is in
// place on the dates that need it). Each open day carries one number, the people that day: on the days gone, the
// restaurant guests the points of sale counted; from today on, the people booked in OpenTable (walk-ins aside). Each
// is set against a usual day plus the year's growth goal (CRECER): a day gone against that weekday's average guests over
// the last six months, a day ahead against what is usually already booked for it at this distance (pronostico).
// Holidays are named and not judged; a day near the restaurant's capacity is "casi lleno". A closed day says so (V10,
// Eric: "if we're closed one day... put cerrado"): an open weekday gone by with nothing in the points of sale, or a
// holiday the winery closes (Navidad and Año nuevo: no sales on 25 Dec and 1 Jan in 2024 and 2025) with nothing booked.
//   calendarioMes(g, hoy, mes, porDiaP, ahora) -> { mes, capacidad, crecer, columnas: [{ dia, p }],
//     dias: [{ fecha, paso, n, ref, estado, festivo, cerrado, metaDia?, suelen? }] }
// metaDia (days ahead): what the day should end with, the bookings a usual such day ends with (suelen) plus CRECER.
// porDiaP: the month context's per-weekday guests ([{ dia, p }]), or a promise of it (it is read in parallel).
import { sumarDias, diaSemana, rango } from './fechas.js';
import { pronostico } from './pronostico.js';
import { diasAbiertos } from './ventas.js';
import { restaurantePorDia } from './mes.js';
import { estadoRitmo } from './ritmo.js';

const todos = async (db, sql, ...b) => (await db.prepare(sql).bind(...b).all()).results || [];
// The goal and the room (Eric, 18 Dec 2026: "shouldn't this be against our capacity?"; grow 15% a year, "always pushing
// that slight edge"). A day is measured against a usual day plus CRECER, as a hotel measures its pace against budget,
// and against the room there is: the restaurant's seats in OpenTable (Salón 56, Mezquite 48, Pirul 26, Arcos 20, Patio
// 16, Bar 14; Picnic, Degustación, Recorrido and Petanque are for the experiences) over about one and a half seatings
// from 11:00 to 16:30. From LLENO of it a day is "casi lleno": no discounts there.
// The room in OpenTable is not the limit (Eric, 18 Dec 2026: "our capacity is more based on our kitchen capacity"): the
// month is drawn against the kitchen's estimate (src/capacidad.js, passed in as cap); CAPACIDAD is the room, the fallback.
export const CRECER = 0.15, ASIENTOS = 180, VUELTAS = 1.5, CAPACIDAD = Math.round(ASIENTOS * VUELTAS), LLENO = 0.85;
const meta = (x) => (x == null ? null : Math.round(x * (1 + CRECER)));
const FESTIVOS = { '12-24': 'Nochebuena', '12-25': 'Navidad', '12-31': 'Fin de año', '01-01': 'Año nuevo' };
export const festivo = (f) => FESTIVOS[f.slice(5)] || null;
const CIERRA = new Set(['12-25', '01-01']);
const finDe = (mes) => new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5)), 0)).toISOString().slice(0, 10);
// the week from Monday: the order of the calendar's columns
const ORDEN = [1, 2, 3, 4, 5, 6, 0];

export async function calendarioMes(g, hoy, mes, porDiaP = [], ahora = Date.now(), cap = CAPACIDAD) {
  const desde = `${mes}-01`, hasta = finDe(mes), ayer = sumarDias(hoy, -1);
  const [abiertos, vinieron, filas, porDia] = await Promise.all([
    diasAbiertos(g, hoy, ahora).catch(() => new Set([0, 3, 4, 5, 6])),
    desde <= ayer ? restaurantePorDia(g, desde, hasta < ayer ? hasta : ayer) : new Map(),
    hasta >= hoy ? todos(g, `SELECT service_date AS f, SUM(COALESCE(party_size, 0)) AS p FROM ot_reservations
      WHERE service_date BETWEEN ? AND ? AND status NOT IN ('cancelled', 'no_show') AND IFNULL(origin, '') <> 'walk-in' GROUP BY service_date`, desde > hoy ? desde : hoy, hasta) : [],
    Promise.resolve(porDiaP).catch(() => []),
  ]);
  const reservadas = new Map(filas.map((x) => [x.f, Number(x.p) || 0])), prom = new Map((porDia || []).map((x) => [x.dia, x.p]));
  // the open weekdays, and any other date that had guests or bookings (an event on a closed day)
  const fechas = rango(desde, hasta).filter((f) => abiertos.has(diaSemana(f)) || reservadas.get(f) > 0 || vinieron.get(f) > 0);
  const adelante = fechas.filter((f) => f >= hoy), usual = adelante.length ? await pronostico(g, adelante, hoy, ahora) : new Map();
  const dias = fechas.map((f) => {
    const fest = festivo(f);
    if (f < hoy) {
      const n = vinieron.has(f) ? vinieron.get(f) : null, ref = meta(prom.get(diaSemana(f)) ?? null), cerrado = n == null && f < ayer;
      return { fecha: f, paso: true, n, ref, estado: fest || n == null ? 'normal' : n >= LLENO * cap ? 'lleno' : estadoRitmo(n, ref), festivo: fest, cerrado };
    }
    const u = usual.get(f) || {}, suelen = u.suelenReservar ?? null, ref = suelen == null ? null : meta(Math.max(0, suelen - (u.porReservar || 0)));
    const n = reservadas.get(f) || 0, cerrado = !n && CIERRA.has(f.slice(5));
    return { fecha: f, paso: false, n, ref, estado: fest || cerrado ? 'normal' : n >= LLENO * cap ? 'lleno' : estadoRitmo(n, ref), festivo: fest, cerrado,
      ...(suelen == null || cerrado ? {} : { suelen, metaDia: meta(suelen) }) };
  });
  const ws = new Set(fechas.map(diaSemana));
  return { mes, capacidad: cap, crecer: CRECER, columnas: ORDEN.filter((w) => ws.has(w)).map((w) => ({ dia: w, p: prom.get(w) ?? null })), dias };
}
