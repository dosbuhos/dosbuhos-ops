// One month of Programas, day by day (Eric, 18 Dec 2026, V9: "see the slow spots" and make sure a program is in
// place on the dates that need it). Each open day carries two numbers (the day in two, 19 Dec 2026, src/partido.js):
// n, the restaurant (what the kitchen cooks for), and t.n, the tours and tastings. On the days gone, who came; from
// today on, who is booked (walk-ins aside). The restaurant's fields stay at the top level (n, ref, estado, nivel…);
// t carries the same for the tours and tastings. Each
// is set against a usual day plus the year's growth goal (CRECER): a day gone against that weekday's average guests over
// the last six months, a day ahead against what is usually already booked for it at this distance (pronostico).
// Holidays are named and not judged; a day near the restaurant's capacity is "casi lleno". A closed day says so (V10,
// Eric: "if we're closed one day... put cerrado"): an open weekday gone by with nothing in the points of sale, or a
// holiday the winery closes (Navidad and Año nuevo: no sales on 25 Dec and 1 Jan in 2024 and 2025) with nothing booked.
//   calendarioMes(g, hoy, mes, porDiaP, ahora, cap, extrasP, historia) -> { mes, capacidad, crecer, columnas: [{ dia, p, t }],
//     dias: [{ fecha, paso, n, ref, estado, nivel, festivo, cerrado, metaDia?, suelen?, sinConteo?, cuentas?, conReserva?,
//       enMesas?, maridaje?, picnic? (ahead: the people booked at tables, for the maridaje, for picnics), t: { n, ref, estado, nivel, estimado, rec, cat, prepago?, wansoft?, metaDia?, suelen? } }] }
//   historia: { rezdy, antes } in place of src/historia-datos.js (tests).
// estado (atras, normal, adelante, lleno) drives the band's counts; nivel (lejos, cerca, meta, arriba, lleno, null) the
// colours. Only the restaurant can be "lleno": the kitchen's capacity is for it alone.
// sinConteo (days gone): open, with sales, but no trustworthy guest count (Parrot before 4 Nov 2026 kept 1 per check);
// cuentas, Parrot's paid checks that day (null on Wansoft days); conReserva, the people booked in OpenTable that day.
// estimado (Eric, 18 Dec 2026: "October and old months are still broken"): such a day with restaurant checks gets n
// estimated, its dine-in checks (mesas) times the people per check of that weekday since Parrot counts (porCuenta),
// never under the people booked; it is judged like any day, and the app marks it "≈".
// metaDia (days ahead): what the day should end with, the bookings a usual such day ends with (suelen) plus CRECER.
// porDiaP: the month context's per-weekday guests ([{ dia, p }]), or a promise of it (it is read in parallel).
// extrasP: dates to show whatever the weekday (a private event's), or a promise of them.
import { sumarDias, diaSemana, rango } from './fechas.js';
import { pronostico } from './pronostico.js';
import { diasAbiertos } from './ventas.js';
import { vinieronPartido, reservadosPartido } from './partido.js';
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
// How far from its goal a day is (Eric, 18 Dec 2026, version A of the colours: "Gray seems worse than yellow"): green
// as soon as it reaches the goal, deeper green with an arrow a quarter over it (and 3 people more), amber when close,
// red-coral when under three quarters of it and the goal is MINIMO people or more (0 against 2 says nothing). Nearly
// full for the kitchen says so whatever the goal; no goal, a holiday, a closed or uncounted day: no level.
const MINIMO = 4;
export const nivelDe = (n, ref, cap) => (n == null ? null : n >= LLENO * cap ? 'lleno' : ref == null || ref < 1 ? null
  : n >= ref ? (n >= 1.25 * ref && n - ref >= 3 ? 'arriba' : 'meta') : ref >= MINIMO && n < 0.75 * ref ? 'lejos' : 'cerca');
const FESTIVOS = { '12-24': 'Nochebuena', '12-25': 'Navidad', '12-31': 'Fin de año', '01-01': 'Año nuevo' };
export const festivo = (f) => FESTIVOS[f.slice(5)] || null;
// The days with a tie-in (Eric, 18 Dec 2026: February showed none, "it should show those important days on the calendar,
// like Valentine's Day and Candelaria and Mother's Day", so a day with a hook and no program stands out). Unlike the
// holidays above they are ordinary service days: their pace is still compared. A long weekend is marked on its Sunday
// (the Monday is closed).
const dd = (n) => new Date(n).toISOString().slice(0, 10);
const enesimo = (a, mes, wd, n) => { const p = Date.UTC(a, mes - 1, 1, 12), w = new Date(p).getUTCDay(); return dd(p + (((wd - w + 7) % 7) + 7 * (n - 1)) * 86_400_000); };
/** Easter Sunday (the anonymous Gregorian algorithm, Meeus/Jones/Butcher). */
export function pascua(Y) {
  const a = Y % 19, b = Math.floor(Y / 100), c = Y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return dd(Date.UTC(Y, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1, 12));
}
const menos = (f, n) => dd(Date.parse(`${f}T12:00:00Z`) - n * 86_400_000);
const SENALADOS = { '01-06': 'Reyes', '02-02': 'Candelaria', '02-14': 'San Valentín', '04-30': 'Día del Niño', '05-01': 'Día del Trabajo', '05-10': 'Día de las Madres',
  '09-15': 'Noche del Grito', '09-16': 'Independencia', '09-29': 'San Miguel Arcángel', '11-01': 'Todos Santos', '11-02': 'Día de Muertos', '12-12': 'Guadalupe' };
export function senalado(f) {
  if (festivo(f)) return null;
  const a = Number(f.slice(0, 4)), p = pascua(a);
  if (f === p) return 'Pascua';
  if (f === menos(p, 3) || f === menos(p, 2) || f === menos(p, 1)) return 'Semana Santa';
  if (f === enesimo(a, 6, 0, 3)) return 'Día del Padre';
  if (f === enesimo(a, 11, 4, 4)) return 'Thanksgiving';
  // the Sunday of a long weekend: Constitución (1st Mon Feb), Benito Juárez (3rd Mon Mar), Revolución (3rd Mon Nov)
  if ([enesimo(a, 2, 1, 1), enesimo(a, 3, 1, 3), enesimo(a, 11, 1, 3)].some((l) => menos(l, 1) === f)) return 'Puente';
  return SENALADOS[f.slice(5)] || null;
}
export const CIERRA = new Set(['12-25', '01-01']);       // closed whatever the weekday (flyers skip them too)
const finDe = (mes) => new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5)), 0)).toISOString().slice(0, 10);
// the week from Monday: the order of the calendar's columns
const ORDEN = [1, 2, 3, 4, 5, 6, 0];

// how many people a restaurant check holds by weekday, for the days Parrot kept 1 per check (src/partido.js)
export { personasPorCuenta } from './partido.js';

export async function calendarioMes(g, hoy, mes, porDiaP = [], ahora = Date.now(), cap = CAPACIDAD, extrasP = [], historia = {}) {
  const desde = `${mes}-01`, hasta = finDe(mes), ayer = sumarDias(hoy, -1);
  const fin = hasta < ayer ? hasta : ayer, pasado = desde <= ayer, ade0 = desde > hoy ? desde : hoy;
  const [abiertos, partes, reservados, porDia, cuentas, wansoft, conRes, antes, muestra] = await Promise.all([
    diasAbiertos(g, hoy, ahora).catch(() => new Set([0, 3, 4, 5, 6])),
    pasado ? vinieronPartido(g, desde, fin, ayer, historia) : new Map(),
    hasta >= hoy ? reservadosPartido(g, ade0, hasta, historia) : { dias: new Map() },
    Promise.resolve(porDiaP).catch(() => []),
    // the days gone that were open: Parrot's paid checks and Wansoft's days (a day open but uncounted is not "cerrado")
    pasado ? todos(g, 'SELECT local_date AS f, COUNT(*) AS c FROM pos_orders WHERE status = \'FINISHED\' AND local_date BETWEEN ? AND ? GROUP BY local_date', desde, fin) : [],
    pasado ? todos(g, 'SELECT local_date AS f FROM pos_daily_history WHERE local_date BETWEEN ? AND ?', desde, fin) : [],
    pasado ? todos(g, `SELECT service_date AS f, SUM(COALESCE(party_size, 0)) AS p FROM ot_reservations
      WHERE service_date BETWEEN ? AND ? AND status NOT IN ('cancelled', 'no_show') AND IFNULL(origin, '') <> 'walk-in' GROUP BY service_date`, desde, fin) : [],
    // the tours and tastings of the last six months, for each weekday's usual (the days counted, not the estimated)
    vinieronPartido(g, sumarDias(hoy, -182), ayer, ayer, historia).catch(() => new Map()),
    // the bookings of the last six weeks by side, for what is usually still to come on each side of a day ahead
    hasta >= hoy ? reservadosPartido(g, sumarDias(hoy, -42), ayer, historia).then((x) => x.clase).catch(() => null) : null,
  ]);
  const prom = new Map((porDia || []).map((x) => [x.dia, x.p]));
  const st = Array(7).fill(0), nt = Array(7).fill(0);
  for (const [f, x] of antes) if (x.t && !x.t.estimado) { const w = diaSemana(f); st[w] += x.t.n; nt[w] += 1; }
  const promT = new Map([0, 1, 2, 3, 4, 5, 6].map((w) => [w, nt[w] >= 4 ? Math.round(st[w] / nt[w]) : null]));
  const checks = new Map(cuentas.map((x) => [x.f, Number(x.c) || 0])), abrio = new Set([...checks.keys(), ...wansoft.map((x) => x.f)]);
  const llegaron = new Map(conRes.map((x) => [x.f, Number(x.p) || 0]));
  // dates that must show whatever the weekday: a private event's (src/eventos.js)
  const extras = new Set(await Promise.resolve(extrasP).catch(() => []));
  const booked = (f) => { const b = reservados.dias.get(f); return b ? b.r + b.t : 0; };
  // the open weekdays, and any other date that had guests or bookings (an event on a closed day)
  const fechas = rango(desde, hasta).filter((f) => abiertos.has(diaSemana(f)) || booked(f) > 0 || partes.has(f) || abrio.has(f) || extras.has(f));
  const adelante = fechas.filter((f) => f >= hoy), usual = adelante.length ? await pronostico(g, adelante, hoy, ahora, { clase: muestra }) : new Map();
  const lado = (n, ref, estimado, extra = {}, conCap = false, fest = false) => ({ n, ref, estimado: !!estimado, nivel: fest || n == null ? null : nivelDe(n, ref, conCap ? cap : Infinity),
    estado: fest || n == null ? 'normal' : conCap && n >= LLENO * cap ? 'lleno' : estadoRitmo(n, ref), ...extra });
  const dias = fechas.map((f) => {
    const fest = festivo(f), w = diaSemana(f);
    if (f < hoy) {
      const p = partes.get(f) || {}, r = p.r, n = r ? r.n : null, ref = meta(prom.get(w) ?? null);
      const tn = p.t ? p.t.n : null, cerrado = n == null && tn == null && f < ayer && !abrio.has(f);
      // open, but the points of sale kept no guest count: what is known instead
      const sin = (n == null || (r && r.estimado)) && abrio.has(f) ? { sinConteo: true, cuentas: checks.get(f) ?? null, conReserva: llegaron.get(f) || 0 } : {};
      const est = r && r.estimado ? { estimado: true, mesas: r.mesas, porCuenta: r.porCuenta, fuera: r.fuera || 0 } : {};
      const R = lado(n, ref, r && r.estimado, {}, true, fest);
      const t = cerrado ? null : lado(tn, meta(promT.get(w) ?? null), p.t && p.t.estimado, p.t ? { rec: p.t.rec ?? null, cat: p.t.cat ?? null, prepago: p.t.prepago ?? null, wansoft: p.t.wansoft ?? null } : {}, false, fest);
      return { fecha: f, paso: true, n, ref, estado: R.estado, nivel: R.nivel, festivo: fest, senalado: senalado(f), cerrado, ...sin, ...est, t };
    }
    const b = reservados.dias.get(f) || { r: 0, t: 0, rec: 0, cat: 0, mesas: 0, maridaje: 0, picnic: 0 }, u = usual.get(f) || {}, L = u.lados || {};
    const cerrado = !(b.r + b.t) && CIERRA.has(f.slice(5));
    const suelen = (x) => (x && x.suelenReservar != null ? x.suelenReservar : null), ritmo = (x) => (suelen(x) == null ? null : meta(Math.max(0, x.suelenReservar - (x.porReservar || 0))));
    const R = lado(b.r, ritmo(L.r), false, {}, true, fest || cerrado);
    const t = cerrado ? null : lado(b.t, ritmo(L.t), false, { rec: b.rec, cat: b.cat, ...(suelen(L.t) == null ? {} : { suelen: suelen(L.t), metaDia: meta(suelen(L.t)) }) }, false, fest);
    return { fecha: f, paso: false, n: b.r, ref: R.ref, estado: R.estado, nivel: R.nivel, festivo: fest, senalado: senalado(f), cerrado,
      enMesas: b.mesas, maridaje: b.maridaje, picnic: b.picnic, ...(suelen(L.r) == null || cerrado ? {} : { suelen: suelen(L.r), metaDia: meta(suelen(L.r)) }), t };
  });
  const ws = new Set(fechas.map(diaSemana));
  // a day with a tie-in that falls on a closed weekday has no card (Candelaria on a Tuesday): the band still names it
  const fuera = rango(desde, hasta).filter((f) => !fechas.includes(f) && (senalado(f) || festivo(f))).map((f) => ({ fecha: f, nombre: senalado(f) || festivo(f) }));
  return { mes, capacidad: cap, crecer: CRECER, columnas: ORDEN.filter((w) => ws.has(w)).map((w) => ({ dia: w, p: prom.get(w) ?? null, t: promT.get(w) ?? null })), dias, fuera };
}
