// One month in detail, for the Meses page of the redesign: its days (who came, who is booked, who usually still books
// and who usually walks in, a usual day), the last twelve months, the month beside the same days a year before, the
// weeks ahead, when people arrive, how they come and how far ahead they book.
// Counts of people and bookings only: no guest's name or contact, and no money, so every role may read it.
// Three sources, each with its limits, said in the answer instead of papered over:
//   - Parrot's checks: restaurant guests and tour tickets, trusted since COMENSALES_DESDE.
//   - Wansoft's daily history: restaurant guests per day until August 2026 (no tour tickets).
//   - OpenTable's bookings: since FEED_DESDE, so nothing can be compared with "a year ago" before September 2027.
import { sumarDias, diaSemana, lunesDe, rango, finDeMes, OFFSET_S } from './fechas.js';
import { vinieron, pronostico, normales } from './pronostico.js';
import { diasAbiertos, COMENSALES_DESDE } from './ventas.js';
import { gruposSinTelefono, FEED_DESDE } from './manifiesto.js';
import { comensalesSql } from './comensales.js';
import { soloRecorridosSql, esCocinaSql, personasCocinaSql } from './recorridos.js';

const todos = (db, sql, ...b) => db.prepare(sql).bind(...b).all().then((r) => r.results || []);
const mesMas = (m, n) => { const [y, x] = m.split('-').map(Number); return new Date(Date.UTC(y, x - 1 + n, 1)).toISOString().slice(0, 7); };
const ANIO = 364, VENTANA = 90, PRIMERO = COMENSALES_DESDE.slice(0, 7), SEMANAS_HORA = 8, HORAS = [10, 11, 12, 13, 14, 15, 16, 17, 18];
const RESERVADO = "status NOT IN ('cancelled', 'no_show') AND IFNULL(origin, '') <> 'walk-in'";
const TOURS = "i.category = 'Enoturismo' AND i.item_name LIKE 'Tour%'";

/** Restaurant guests by month, from both points of sale: Map(YYYY-MM -> { personas, dias, contados }). `dias` are the
 *  days with sales; `contados` the ones whose guest count can be trusted. */
export async function restaurantePorMes(db, desde, hasta) {
  const [w, p] = await Promise.all([
    todos(db, `SELECT substr(local_date, 1, 7) AS m, COUNT(*) AS dias, SUM(CASE WHEN guests > 0 THEN 1 ELSE 0 END) AS contados, SUM(CASE WHEN guests > 0 THEN guests ELSE 0 END) AS p
      FROM pos_daily_history WHERE local_date BETWEEN ? AND ? GROUP BY m`, desde, hasta),
    todos(db, `SELECT substr(local_date, 1, 7) AS m, COUNT(DISTINCT local_date) AS dias, COUNT(DISTINCT CASE WHEN local_date >= ? THEN local_date END) AS contados,
      SUM(CASE WHEN local_date >= ? AND order_type = 'DINE_IN' THEN ${comensalesSql()} ELSE 0 END) AS p FROM pos_orders WHERE status = 'FINISHED' AND local_date BETWEEN ? AND ? GROUP BY m`, COMENSALES_DESDE, COMENSALES_DESDE, desde, hasta),
  ]);
  const out = new Map();
  for (const x of [...w, ...p]) { const o = out.get(x.m) || { personas: 0, dias: 0, contados: 0 }; o.personas += Number(x.p) || 0; o.dias += Number(x.dias) || 0; o.contados += Number(x.contados) || 0; out.set(x.m, o); }
  return out;
}
/** The restaurant's guests day by day, both points of sale: Map(date -> guests), only the days whose count can be
 *  trusted. The restaurant side of the day in two (Eric, 19 Dec 2026): what the kitchen cooks for ("picnics and
 *  maridaje count as restaurant for sure"), not the tours and tastings.
 *  Wansoft: its seated guests (a day with orders and 0 guests is "no data"; its picnics cannot be told apart).
 *  Parrot (every day with closed checks since COMENSALES_DESDE): the guests at its tables, leaving out a table with only
 *  tours or tastings on it, plus the picnics and maridaje menus rung to go. */
export async function restaurantePorDia(db, desde, hasta) {
  const out = new Map();
  if (desde > hasta) return out;
  const [w, p, f] = await Promise.all([
    todos(db, 'SELECT local_date AS d, guests AS n FROM pos_daily_history WHERE local_date BETWEEN ? AND ? AND guests > 0', desde, hasta),
    todos(db, `SELECT o.local_date AS d, SUM(${comensalesSql('o')}) AS n FROM pos_orders o WHERE o.status = 'FINISHED' AND o.order_type = 'DINE_IN'
      AND o.local_date BETWEEN ? AND ? AND o.local_date >= ? AND NOT ${soloRecorridosSql('o')} GROUP BY o.local_date`, desde, hasta, COMENSALES_DESDE),
    todos(db, `SELECT i.local_date AS d, SUM(i.quantity * ${personasCocinaSql('i')}) AS n FROM pos_items i JOIN pos_orders o ON o.uuid = i.order_uuid
      WHERE o.status = 'FINISHED' AND i.status = 'ACTIVE' AND o.order_type <> 'DINE_IN' AND ${esCocinaSql('i')} AND i.local_date BETWEEN ? AND ? AND i.local_date >= ? GROUP BY i.local_date`, desde, hasta, COMENSALES_DESDE),
  ]);
  for (const x of w) out.set(x.d, Number(x.n) || 0);
  for (const x of p) out.set(x.d, (out.get(x.d) || 0) + (Number(x.n) || 0));
  for (const x of f) if (out.has(x.d)) out.set(x.d, out.get(x.d) + (Number(x.n) || 0));
  return out;
}

/** mes: YYYY-MM. hoy: YYYY-MM-DD at the winery. yo: who asks (only its name and roles go back). */
export async function mes(env, yo, m, hoy, ahora = Date.now()) {
  const g = env.GROWTH, primero = `${m}-01`, ultimo = finDeMes(primero), ayer = sumarDias(hoy, -1);
  // whole weeks: from the Monday of the week of the 1st to the Sunday of the week of the last day
  const desde = lunesDe(primero), hasta = sumarDias(lunesDe(ultimo), 6), fechas = rango(desde, hasta), futuros = fechas.filter((f) => f >= hoy);
  const doce = Array.from({ length: 12 }, (_, i) => mesMas(m, i - 11)), servido = ultimo < ayer ? ultimo : ayer;   // the last day of the month already served
  // the weeks ahead: seven of them, from the week after today's
  const lunesSig = sumarDias(lunesDe(hoy), 7), finRitmo = sumarDias(lunesSig, 7 * 7 - 1), hayAnioAtras = sumarDias(hoy, -ANIO) >= FEED_DESDE;
  // every date ahead that needs a forecast: the month's own and the weeks of the pace
  const adelante = [...new Set([...futuros, ...rango(lunesSig, finRitmo)])].sort();
  const v0 = sumarDias(hoy, -VENTANA) < COMENSALES_DESDE ? COMENSALES_DESDE : sumarDias(hoy, -VENTANA), h0 = sumarDias(hoy, -7 * SEMANAS_HORA) < COMENSALES_DESDE ? COMENSALES_DESDE : sumarDias(hoy, -7 * SEMANAS_HORA);
  const [porDia, vino, esperado, usual, abiertos, grupos, porMes, ritmo, ritmoAntes, mesas, tours, vinoVentana, origenes, anticipo, frescura, esteDias, antesDias] = await Promise.all([
    todos(g, `SELECT service_date AS d, SUM(CASE WHEN status NOT IN ('cancelled', 'no_show') THEN COALESCE(party_size, 0) ELSE 0 END) AS personas,
        SUM(CASE WHEN status NOT IN ('cancelled', 'no_show') THEN 1 ELSE 0 END) AS reservas, SUM(CASE WHEN status = 'no_show' THEN 1 ELSE 0 END) AS noLlegaron,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS canceladas, SUM(CASE WHEN status = 'created' THEN 1 ELSE 0 END) AS sinConfirmar
      FROM ot_reservations WHERE service_date BETWEEN ? AND ? AND IFNULL(origin, '') <> 'walk-in' GROUP BY service_date`, desde, hasta),
    vinieron(g, desde, hasta, hoy).catch(() => new Map()),
    pronostico(g, adelante, hoy, ahora).catch(() => new Map()),
    normales(g, hoy).catch(() => new Map()),
    diasAbiertos(g, hoy, ahora),
    // groups with no phone from today on: only their day and size leave this answer
    gruposSinTelefono(env, ayer, hoy).catch(() => []),
    restaurantePorMes(g, `${mesMas(m, -23)}-01`, ultimo < ayer ? ultimo : ayer),
    todos(g, `SELECT service_date AS d, SUM(COALESCE(party_size, 0)) AS p FROM ot_reservations WHERE service_date BETWEEN ? AND ? AND ${RESERVADO} GROUP BY service_date`, lunesSig, finRitmo),
    // the same weeks a year ago, counting only what had been booked this many days ahead (when the feed reaches that far back)
    hayAnioAtras ? todos(g, `SELECT service_date AS d, SUM(COALESCE(party_size, 0)) AS p FROM ot_reservations WHERE service_date BETWEEN ? AND ? AND ${RESERVADO} AND created_at <= ? GROUP BY service_date`,
      sumarDias(lunesSig, -ANIO), sumarDias(finRitmo, -ANIO), ahora - ANIO * 86_400_000) : null,
    // people sitting down per hour (a check is opened when the table sits) and tour tickets per hour, on days with trusted counts
    todos(g, `SELECT local_date AS d, CAST(strftime('%H', created_at / 1000 - ${OFFSET_S}, 'unixepoch') AS INTEGER) AS h, SUM(${comensalesSql()}) AS p FROM pos_orders
      WHERE status = 'FINISHED' AND order_type = 'DINE_IN' AND local_date BETWEEN ? AND ? GROUP BY d, h`, h0, ayer),
    todos(g, `SELECT o.local_date AS d, CAST(strftime('%H', o.created_at / 1000 - ${OFFSET_S}, 'unixepoch') AS INTEGER) AS h, SUM(i.quantity) AS p FROM pos_items i JOIN pos_orders o ON o.uuid = i.order_uuid
      WHERE o.status = 'FINISHED' AND i.status = 'ACTIVE' AND ${TOURS} AND o.local_date BETWEEN ? AND ? GROUP BY d, h`, h0, ayer),
    vinieron(g, v0, ayer, hoy).catch(() => new Map()),
    todos(g, `SELECT IFNULL(origin, '') AS o, SUM(COALESCE(party_size, 0)) AS p FROM ot_reservations WHERE service_date BETWEEN ? AND ? AND ${RESERVADO} GROUP BY o`, v0, ayer),
    // days between the booking and the visit, on the winery's calendar
    todos(g, `SELECT CASE WHEN dd <= 0 THEN 0 WHEN dd <= 3 THEN 1 WHEN dd <= 14 THEN 2 ELSE 3 END AS k, COUNT(*) AS n FROM (
        SELECT julianday(service_date) - julianday(date(created_at / 1000 - ${OFFSET_S}, 'unixepoch')) AS dd FROM ot_reservations
        WHERE service_date BETWEEN ? AND ? AND status <> 'cancelled' AND IFNULL(origin, '') <> 'walk-in' AND created_at IS NOT NULL) GROUP BY k`, sumarDias(hoy, -VENTANA), ayer),
    g.prepare("SELECT COALESCE((SELECT last_success_at FROM connections WHERE id = 'conn_klaviyo'), (SELECT MAX(updated_at) FROM ot_reservations)) AS reservas").first().catch(() => null),
    // the month's restaurant guests day by day, and the days 52 weeks before them (the same weekdays)
    restaurantePorDia(g, primero, servido),
    restaurantePorDia(g, sumarDias(primero, -ANIO), sumarDias(servido, -ANIO)),
  ]);
  const r = new Map(porDia.map((x) => [x.d, x])), gr = new Map();
  for (const x of grupos) { if (!gr.has(x.fecha)) gr.set(x.fecha, []); gr.get(x.fecha).push(x.personas || 0); }
  const dias = fechas.map((fecha) => { const x = r.get(fecha), v = vino.get(fecha), n = usual.get(diaSemana(fecha)), e = esperado.get(fecha), num = (k) => Number(x?.[k]) || 0;
    return { fecha, abierto: abiertos.has(diaSemana(fecha)) || num('reservas') > 0 || !!v,
      vinieron: v ? { total: v.total, conReserva: v.conReserva, sinReserva: v.sinRest + v.sinTours } : null,
      reservadas: num('personas'), reservas: num('reservas'), noLlegaron: num('noLlegaron'), canceladas: num('canceladas'),
      ...(fecha >= hoy ? { sinConfirmar: num('sinConfirmar'), sinReservar: e && e.sinReservar != null ? e.sinReservar : null, porReservar: e && e.porReservar != null ? e.porReservar : null, ...(gr.has(fecha) ? { grupos: gr.get(fecha) } : {}) } : {}),
      normal: n || null }; });
  // twelve months of restaurant guests; a month counts when nine of ten of its days with sales have a trusted count
  const completo = (o) => !!o && o.dias > 0 && o.contados >= 0.9 * o.dias;
  const anio = doce.map((x) => { const o = porMes.get(x), a = porMes.get(mesMas(x, -12));
    return { mes: x, personas: completo(o) || (x === hoy.slice(0, 7) && o && o.contados) ? o.personas : null, antes: completo(a) ? a.personas : null }; });
  const semana = (filas, ini) => { const s = new Map(); for (const x of filas || []) { const k = Math.floor((Date.parse(x.d) - Date.parse(ini)) / (7 * 86_400_000)); s.set(k, (s.get(k) || 0) + (Number(x.p) || 0)); } return s; };
  const rs = semana(ritmo, lunesSig), ra = ritmoAntes ? semana(ritmoAntes, sumarDias(lunesSig, -ANIO)) : null;
  // what is usually booked for a week by this point: each of its days' usual bookings less the ones that usually come later
  const usualA = (ini) => { let n = 0, hay = false; for (const f of rango(ini, sumarDias(ini, 6))) { const e = esperado.get(f); if (!e || e.suelenReservar == null) continue; hay = true; n += Math.max(0, e.suelenReservar - (e.porReservar || 0)); } return hay ? n : null; };
  // against a year ago, like with like: each served day of the month beside the same weekday 52 weeks before, and only
  // the pairs where both days have a count
  let este = 0, antes = 0, pares = 0;
  for (const [f, n] of esteDias) { const a = antesDias.get(sumarDias(f, -ANIO)); if (a == null) continue; este += n; antes += a; pares++; }
  // a usual day of each weekday, hour by hour: the sum of each hour over the counted days of that weekday, divided by them
  const contados = new Map(), porHora = new Map();
  for (const x of [...mesas, ...tours]) { const w = diaSemana(x.d); if (!contados.has(w)) contados.set(w, new Set()); contados.get(w).add(x.d);
    if (!HORAS.includes(x.h)) continue; const k = `${w}|${x.h}`; porHora.set(k, (porHora.get(k) || 0) + (Number(x.p) || 0)); }
  const horas = [...contados].sort((a, b) => ((a[0] + 6) % 7) - ((b[0] + 6) % 7)).map(([w, ds]) => ({ dia: w, muestras: ds.size, personas: HORAS.map((h) => Math.round((porHora.get(`${w}|${h}`) || 0) / ds.size)) }));
  let total = 0, con = 0; for (const x of vinoVentana.values()) { total += x.total; con += x.conReserva; }
  const o = new Map(origenes.map((x) => [x.o, Number(x.p) || 0])), reservado = [...o.values()].reduce((a, b) => a + b, 0), enLinea = o.get('web') || 0, parte = (n) => (reservado ? Math.round((con * n) / reservado) : 0);
  const k = new Map(anticipo.map((x) => [x.k, Number(x.n) || 0]));
  return {
    mes: m, hoy, desde, hasta, primero: PRIMERO, anterior: mesMas(m, -1) >= PRIMERO ? mesMas(m, -1) : null, siguiente: mesMas(m, 1),
    yo: { nombre: yo.nombre, rol: yo.rol || '', ventas: !!yo.ventas, gerencia: !!yo.gerencia, admin: !!yo.admin },
    fresco: { reservas: frescura?.reservas ?? null },
    dias, anio,
    contraAnio: pares ? { hasta: servido, este, antes, dias: pares } : null,
    ritmo: Array.from({ length: 7 }, (_, i) => ({ desde: sumarDias(lunesSig, 7 * i), hasta: sumarDias(lunesSig, 7 * i + 6), reservadas: rs.get(i) || 0, usual: usualA(sumarDias(lunesSig, 7 * i)), antes: ra ? ra.get(i) || 0 : null })),
    horas: { desde: HORAS[0], dias: horas },
    // who came in the window, split by how: the booked ones by the share of each origin among the bookings of those days
    comoLlegan: total ? { desde: v0, hasta: ayer, dias: vinoVentana.size, sinReserva: total - con, enLinea: parte(enLinea), telefono: con - parte(enLinea) } : null,
    anticipacion: k.size ? { desde: sumarDias(hoy, -VENTANA), hasta: ayer, mismo: k.get(0) || 0, de1a3: k.get(1) || 0, de4a14: k.get(2) || 0, mas14: k.get(3) || 0 } : null,
  };
}
