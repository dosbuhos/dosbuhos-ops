// The day in two (Eric, 19 Dec 2026: "two numbers next to each other... tourism on one side and restaurant on the
// other"; "I want to be able to see back and forwards the same way... apples to apples").
//   Recorridos y catas (t): the tours and the tastings.
//   Restaurante (r): what the kitchen cooks for: the restaurant's tables, the maridaje menu and the picnics ("picnics
//     and maridaje count as restaurant for sure"). Only this side is held against the kitchen's capacity.
// Days gone: who came on each side. Days ahead: who is booked on each side (walk-ins come on top, as before).
//   vinieronPartido(g, desde, hasta, ayer) -> Map(date -> { r: { n, estimado, ... }, t: { n, estimado, rec, cat } })
//     r: restaurantePorDia (src/mes.js), plus the prepaid picnics and maridaje menus Parrot never rang; on Parrot's days
//        before COMENSALES_DESDE (it kept 1 person per check) estimated: its restaurant checks times the people per
//        check of that weekday since it counts (personasPorCuenta), plus the picnics and maridaje rung to go.
//     t: Parrot's tour and tasting tickets with the prepaid ones never rung (src/recorridos.js); before Parrot (10 Aug
//        2026), src/historia-datos.js: from 1 Jan 2024 to 2 May 2026 Wansoft's tour and tasting units that day plus
//        Rezdy's prepaid visits it did not ring (estimated only when there are such); otherwise Rezdy's prepaid visits
//        plus the walk-ins Wansoft's reports put in that period (estimated).
//   reservadosPartido(g, desde, hasta) -> { dias: Map(date -> { r, t, rec, cat, mesas, maridaje, picnic }),
//     clase: Map(confirmation_id -> 'r' | 't') }: each OpenTable booking by its table (REC… a tour, PIC… a picnic) or
//     the prepayment it carries (src/experiencias.js), a prepayment with no booking on its own, and Rezdy's last visits.
import { sumarDias, diaSemana, horaLocal } from './fechas.js';
import { COMENSALES_DESDE } from './ventas.js';
import { comensalesSql } from './comensales.js';
import { restaurantePorDia } from './mes.js';
import { diasRecorridos, DESDE_DATOS, soloRecorridosSql, esCocinaSql, personasCocinaSql } from './recorridos.js';
import { casar } from './experiencias.js';
import { REZDY, RECORRIDOS_ANTES } from './historia-datos.js';

const todos = async (db, sql, ...b) => (await db.prepare(sql).bind(...b).all()).results || [];
const RESERVADO = "status NOT IN ('cancelled', 'no_show') AND IFNULL(origin, '') <> 'walk-in'";

/** People per restaurant check by weekday, from the days Parrot counts (COMENSALES_DESDE on, the last 16 weeks): its
 *  restaurant guests (restaurantePorDia) over its restaurant checks (a table with only tours or tastings left out).
 *  Map(weekday -> people per check); a weekday with under 3 such days takes the overall figure. For estimating the
 *  days Parrot kept 1 person per check. */
export async function personasPorCuenta(g, ayer) {
  const d0 = sumarDias(ayer, -112) > COMENSALES_DESDE ? sumarDias(ayer, -112) : COMENSALES_DESDE;
  if (d0 > ayer) return null;
  const [gente, cuentas] = await Promise.all([restaurantePorDia(g, d0, ayer), todos(g, `SELECT o.local_date AS f, COUNT(*) AS m FROM pos_orders o
    WHERE o.status = 'FINISHED' AND o.order_type = 'DINE_IN' AND o.local_date BETWEEN ? AND ? AND NOT ${soloRecorridosSql('o')} GROUP BY o.local_date`, d0, ayer)]);
  const s = Array(7).fill(0), m = Array(7).fill(0), n = Array(7).fill(0);
  for (const x of cuentas) { const p = gente.get(x.f), w = diaSemana(x.f); if (!(p > 0) || !(x.m > 0)) continue; s[w] += p; m[w] += Number(x.m); n[w] += 1; }
  const todo = m.reduce((a, b) => a + b, 0), total = todo ? s.reduce((a, b) => a + b, 0) / todo : null;
  if (!total) return null;
  // a table's check holds 1 to 6 people in practice: a figure outside that is bad data, not a busy day
  return new Map([0, 1, 2, 3, 4, 5, 6].map((w) => [w, Math.round(Math.min(6, Math.max(1, n[w] >= 3 ? s[w] / m[w] : total)) * 100) / 100]));
}

export async function vinieronPartido(g, desde, hasta, ayer, { rezdy = REZDY, antes = RECORRIDOS_ANTES } = {}) {
  const fin = hasta < ayer ? hasta : ayer, out = new Map();
  if (desde > fin) return out;
  const d0 = desde > DESDE_DATOS ? desde : DESDE_DATOS, e1 = fin < COMENSALES_DESDE ? fin : sumarDias(COMENSALES_DESDE, -1);
  const estima = d0 <= e1;
  const [rest, rec, sin, porCuenta, llegaron] = await Promise.all([
    restaurantePorDia(g, desde, fin),
    d0 <= fin ? diasRecorridos(g, d0, fin, rezdy) : { dias: [] },
    // Parrot's days without a guest count: its restaurant checks, and the picnics and maridaje rung to go
    estima ? todos(g, `SELECT d, SUM(m) AS m, SUM(f) AS f FROM (
        SELECT o.local_date AS d, 1 AS m, 0 AS f FROM pos_orders o WHERE o.status = 'FINISHED' AND o.order_type = 'DINE_IN' AND o.local_date BETWEEN ? AND ? AND NOT ${soloRecorridosSql('o')}
        UNION ALL SELECT i.local_date AS d, 0 AS m, i.quantity * ${personasCocinaSql('i')} AS f FROM pos_items i JOIN pos_orders o ON o.uuid = i.order_uuid
          WHERE o.status = 'FINISHED' AND i.status = 'ACTIVE' AND o.order_type <> 'DINE_IN' AND ${esCocinaSql('i')} AND i.local_date BETWEEN ? AND ?
      ) GROUP BY d`, d0, e1, d0, e1) : [],
    estima ? personasPorCuenta(g, ayer).catch(() => null) : null,
    // never under the people booked at the restaurant's tables who came
    estima ? todos(g, `SELECT service_date AS d, SUM(COALESCE(party_size, 0)) AS p FROM ot_reservations WHERE service_date BETWEEN ? AND ? AND ${RESERVADO}
      AND UPPER(table_name) NOT LIKE 'REC%' GROUP BY service_date`, d0, e1) : [],
  ]);
  const R = new Map(rec.dias.map((d) => [d.fecha, d])), ll = new Map(llegaron.map((x) => [x.d, Number(x.p) || 0]));
  const dia = (f) => out.get(f) || out.set(f, { r: null, t: null }).get(f);
  for (const [f, n] of rest) dia(f).r = { n: n + ((R.get(f) || {}).cocinaFaltan || 0), estimado: false };
  for (const x of sin) {
    const pc = porCuenta && porCuenta.get(diaSemana(x.d)), m = Number(x.m) || 0, fuera = Number(x.f) || 0;
    if (!pc || !m) continue;
    dia(x.d).r = { n: Math.max(ll.get(x.d) || 0, Math.round(m * pc)) + fuera + ((R.get(x.d) || {}).cocinaFaltan || 0), estimado: true, mesas: m, porCuenta: pc, fuera };
  }
  for (const d of rec.dias) dia(d.fecha).t = { n: d.rec.personas + d.cat.personas, estimado: false, rec: d.rec.personas, cat: d.cat.personas };
  // the days before Parrot: what Wansoft rang that day plus the prepaid it did not ring (1 Jan 2024 to 2 May 2026),
  // or Rezdy's prepaid visits plus the period's walk-ins, estimated
  for (const f of Object.keys(antes)) if (f >= desde && f <= fin && f < DESDE_DATOS) {
    const [n, prepago, , rec, cat] = antes[f];
    dia(f).t = rec == null ? { n, estimado: true, prepago } : { n, estimado: n > rec + cat, prepago, rec, cat, wansoft: rec + cat };
  }
  // a day of Parrot's with the restaurant open and no tour nor tasting: none came
  for (const [f, x] of out) if (!x.t && x.r && f >= DESDE_DATOS) x.t = { n: 0, estimado: false, rec: 0, cat: 0 };
  return out;
}

// what each kind of booking is, and the usual price per person of each OpenTable experience (centavos)
const LADO = { rec: 't', cat: 't', rest: 'r', mar: 'r', pic: 'r' };
const EXP = { 796500: 'rec', 842882: 'cat', 793495: 'mar', 793530: 'pic', 796410: 'pet' };
const PRECIOS = new Map([['796500', 70000], ['842882', 44000], ['793495', 195000], ['793530', 85000], ['796410', 40000]]);
const PAGO_JUNTO = 10 * 60 * 1000;

export async function reservadosPartido(g, desde, hasta, { rezdy = REZDY } = {}) {
  const dias = new Map(), clase = new Map();
  if (desde > hasta) return { dias, clase };
  const [res, cargos] = await Promise.all([
    todos(g, `SELECT confirmation_id AS id, service_date AS d, scheduled_at AS s, created_at AS c, party_size AS p, status AS e, UPPER(table_name) AS mesa
      FROM ot_reservations WHERE service_date BETWEEN ? AND ? AND ${RESERVADO}`, desde, hasta),
    todos(g, `SELECT id, created_at AS c, service_date AS d, service_time AS t, experience_id AS e, amount_minor - refunded_minor AS m FROM stripe_payments
      WHERE source = 'opentable' AND status = 'succeeded' AND amount_minor > refunded_minor AND service_date BETWEEN ? AND ?`, sumarDias(desde, -60), sumarDias(hasta, 60)),
  ]);
  const de = (f) => dias.get(f) || dias.set(f, { r: 0, t: 0, rec: 0, cat: 0, mesas: 0, maridaje: 0, picnic: 0 }).get(f);
  const suma = (f, k, p) => { if (f < desde || f > hasta || !LADO[k]) return; const D = de(f); D[LADO[k]] += p; if (k === 'rec' || k === 'cat') D[k] += p; else if (k === 'rest') D.mesas += p; else if (k === 'mar') D.maridaje += p; else D.picnic += p; };
  // a prepayment tied to its booking by the moment it was made (OpenTable charges in the same seconds), then by the hour
  const kind = new Map(), usado = new Set(), pares = [];
  for (const r of res) if (r.c) for (const c of cargos) { const d = Math.abs(Number(c.c) - Number(r.c)); if (c.c && d <= PAGO_JUNTO) pares.push({ r, c, d }); }
  for (const { r, c } of pares.sort((a, b) => a.d - b.d)) if (!kind.has(r.id) && !usado.has(c.id) && EXP[c.e]) { kind.set(r.id, EXP[c.e]); usado.add(c.id); }
  const porDia = new Map();
  for (const r of res) (porDia.get(r.d) || porDia.set(r.d, []).get(r.d)).push(r);
  for (const [f, rs] of porDia) {
    const libres = rs.filter((r) => !kind.has(r.id) && !/^(REC|PIC)/.test(r.mesa || ''));
    const cs = cargos.filter((c) => c.d === f && !usado.has(c.id) && EXP[c.e]).map((c) => ({ id: c.id, hora: c.t, monto: Number(c.m) || 0, experiencia: c.e }));
    const { porReserva, sueltos } = casar(libres.map((r) => ({ id: r.id, hora: r.s == null ? null : horaLocal(Number(r.s)), personas: r.p, estado: r.e })), cs, PRECIOS);
    for (const [id, m] of porReserva) kind.set(id, EXP[m.experiencia]);
    for (const s of sueltos) if (s.motivo === 'sin_reserva' && s.personas) suma(f, EXP[s.experiencia], s.personas);
  }
  for (const r of res) {
    const k = /^REC/.test(r.mesa || '') ? 'rec' : /^PIC/.test(r.mesa || '') ? 'pic' : kind.get(r.id) || 'rest';
    clase.set(r.id, LADO[k] || 'r');
    suma(r.d, k, Number(r.p) || 0);
  }
  // Rezdy's last visits (it was shut down in November): not in OpenTable
  for (const [f, , tipo, p] of rezdy) suma(f, tipo, Number(p) || 0);
  return { dias, clase };
}
