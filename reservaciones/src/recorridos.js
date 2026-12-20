// Recorridos y catas (Eric, 18 Dec 2026: "build it so that my tour and tasting information is accurate"; "be able to
// separate" them from the restaurant, "seeing when we get the tours, because that behavior is probably different").
//
// Who came on a tour or to a tasting, from what was paid, not from the booking diary (OpenTable holds about half):
//   - Parrot: everything rung at the winery, by item (from 10 Aug 2026; the point of sale before kept only daily totals).
//     A check paid by "Transferencia" is a tour paid ahead (the online prepayment, rung when the guest arrives) or a
//     group's bank transfer; a check of $0 is a prepaid visit rung as a courtesy.
//   - The prepayments: OpenTable's in Stripe (from September 2026), by experience and the day of the visit, and Rezdy's
//     (Eric, 19 Dec 2026: "Stripe has a Rezdy reservations code"; its export gives each booking's visit day and people,
//     src/historia-datos.js). Many are rung again in Parrot; many never reach it.
// So each prepayment is matched, on its day and kind, to a check paid ahead: first one for about its amount (6%), then
// a group's transfer for about the sum of several, then one with its number of people. Matched, the people are Parrot's;
// unmatched, they are added (Stripe's: people = amount ÷ the experience's price; Rezdy's: its people).
//   recorridos(env, { periodo, fecha, hoy, dinero, rezdy }) -> the period day by day (by month for a year), its totals against
//   the period before, by weekday and by hour, how they paid, and the days OpenTable's tour tables fall short.
// The picnics and the maridaje menu are "otras experiencias" here and the restaurant's in Programas (Eric, 19 Dec 2026:
// "picnics and maridaje count as restaurant for sure"): cocina says which of them the kitchen cooks for.
import { sumarDias, diaSemana, lunesDe } from './fechas.js';
import { REZDY, PREPAGO_ANTES } from './historia-datos.js';

const todos = async (db, sql, ...b) => (await db.prepare(sql).bind(...b).all()).results || [];
export const DESDE_DATOS = '2026-08-10';
/** What a Parrot item is, and how many people one of it is. */
export function tipoItem(nombre) {
  const n = String(nombre || '');
  if (/^tour\b/i.test(n)) return ['rec', 1];
  if (/^degustaci[oó]n \d vinos|^primer vuelo|^selecci[oó]n de la en[oó]loga|^cata /i.test(n)) return ['cat', 1];
  if (/^picnic 2 personas/i.test(n)) return ['otr', 2];
  if (/^paquete familiar 4/i.test(n)) return ['otr', 4];
  if (/^maridaje|^picnic/i.test(n)) return ['otr', 1];
  if (/^servicio de petanque/i.test(n)) return ['otr', 1];
  return null;
}
/** Whether the kitchen cooks for it: the picnics, the maridaje menu and the family package (not petanque). */
export const esCocina = (nombre) => /^picnic|^maridaje|^paquete familiar/i.test(String(nombre || ''));
// The same in SQL, on a pos_items alias: a tour, a tasting or petanque (an experience the kitchen does not cook for);
// a check with only those on it (no table for the kitchen); what the kitchen cooks for, and its people per item.
export const esRecorridoSql = (i = 'i') => `(${i}.item_name LIKE 'Tour%' OR ${i}.item_name LIKE 'Degustaci_n _ vinos%' OR ${i}.item_name LIKE 'Primer vuelo%' OR ${i}.item_name LIKE 'Selecci_n de la en_loga%' OR ${i}.item_name LIKE 'Cata %' OR ${i}.item_name LIKE 'Servicio de Petanque%')`;
export const soloRecorridosSql = (o = 'o') => `(EXISTS (SELECT 1 FROM pos_items x WHERE x.order_uuid = ${o}.uuid AND x.status = 'ACTIVE') AND NOT EXISTS (SELECT 1 FROM pos_items x WHERE x.order_uuid = ${o}.uuid AND x.status = 'ACTIVE' AND NOT ${esRecorridoSql('x')}))`;
export const esCocinaSql = (i = 'i') => `(${i}.item_name LIKE 'Picnic%' OR ${i}.item_name LIKE 'Maridaje%' OR ${i}.item_name LIKE 'Paquete Familiar%')`;
export const personasCocinaSql = (i = 'i') => `(CASE WHEN ${i}.item_name LIKE 'Picnic 2%' THEN 2 WHEN ${i}.item_name LIKE 'Paquete Familiar 4%' THEN 4 ELSE 1 END)`;
// OpenTable's experiences (src/experiencias.js), what each is here, its price per person (Dec 2026), and whether the
// kitchen cooks for it
const EXP = { 796500: ['rec', 700], 842882: ['cat', 440], 793495: ['otr', 1950, true], 793530: ['otr', 850, true], 796410: ['otr', 400] };
// Rezdy's kinds (src/historia-datos.js) here; its restaurant tables and events are not experiences
const REZ = { rec: ['rec'], cat: ['cat'], mar: ['otr', true], pic: ['otr', true], pet: ['otr'] };
// Where a prepaid visit no Parrot check holds goes in Ventas: the item and category Parrot files the same visit under,
// never a category of its own (Eric, 20 Dec 2026: "don't make it a category. Put it into tourism or put it into
// restaurant"). By Rezdy's kinds; OpenTable's experiences point at them through PROD_OT.
export const PROD = { rec: ['Tour con Degustación de 4 Vinos', 'Enoturismo'], cat: ['Degustación 4 vinos', 'Degustaciones'], mar: ['Maridaje', 'Degustaciones'],
  pic: ['Picnic por Persona', 'Picnics'], pet: ['Servicio de Petanque', 'Enoturismo'] };
const PROD_OT = { 796500: 'rec', 842882: 'cat', 793495: 'mar', 793530: 'pic', 796410: 'pet' };
const TIPOS = ['rec', 'cat', 'otr'];
const vacio = () => ({ personas: 0, monto: 0, sitio: 0, prepago: 0, transf: 0, faltan: 0 });
const PCT = 0.06;

/** The prepayments of one day and kind matched to its checks paid ahead (a transfer, or $0): by amount, by a group's
 *  transfer for several, then by people. Marks the checks used (usada[k]); returns the prepayments left unmatched. */
export function casarPrepagos(cuentas, pagos, k, PCT_ = PCT) {
  const libres = () => cuentas.filter((c) => (c.transf || c[k][1] === 0) && !c.usada[k] && c[k][0] > 0);
  let resto = [...pagos].sort((a, b) => b.m - a.m);
  // 1. a check for about its amount (the closest)
  resto = resto.filter((s) => {
    const c = libres().filter((c) => c.transf && c[k][1] > 0).sort((a, b) => Math.abs(a[k][1] - s.m) - Math.abs(b[k][1] - s.m))[0];
    if (c && Math.abs(c[k][1] - s.m) <= PCT_ * s.m) { c.usada[k] = true; return false; }
    return true;
  });
  // 2. a group's transfer for about the sum of several (up to 12 prepayments a day and kind are tried)
  for (const c of libres().filter((c) => c.transf && c[k][1] > 0)) {
    if (resto.length < 2) break;
    const xs = resto.slice(0, 12), n = xs.length;
    let mejor = null;
    for (let mask = 3; mask < 1 << n; mask++) {
      if ((mask & (mask - 1)) === 0) continue;
      let m = 0; for (let i = 0; i < n; i++) if (mask & (1 << i)) m += xs[i].m;
      const d = Math.abs(c[k][1] - m);
      if (d <= PCT_ * m && (!mejor || d < mejor.d)) mejor = { mask, d };
    }
    if (mejor) { c.usada[k] = true; const fuera = new Set(xs.filter((_, i) => mejor.mask & (1 << i))); resto = resto.filter((s) => !fuera.has(s)); }
  }
  // 3. a check with its number of people (a negotiated rate, a courtesy). One rung at $0 holds none of the money:
  //    those prepayments are kept apart (ceros) so Ventas still counts what was paid (Eric, 20 Dec 2026).
  const ceros = [];
  resto = resto.filter((s) => {
    const c = libres().find((c) => c[k][0] === s.p);
    if (c) { c.usada[k] = true; if (!c[k][1]) ceros.push(s); return false; }
    return true;
  });
  Object.defineProperty(resto, 'ceros', { value: ceros });
  return resto;
}

/** Day by day, from `desde` to `hasta`: each kind's people and money, and how they paid. cocinaFaltan: the people of
 *  the prepaid picnics and maridaje menus never rung (the restaurant side counts them). sinParrot: the prepaid money
 *  (with IVA, minor units) that no Parrot check holds, unmatched or matched to a $0 check; Ventas adds it. */
export async function diasRecorridos(g, desde, hasta, rezdy = REZDY) {
  const [items, pagos, stripe, ot] = await Promise.all([
    todos(g, `SELECT i.order_uuid AS o, i.local_date AS d, i.item_name AS n, SUM(i.quantity) AS q, SUM(i.total_minor) AS m, strftime('%H', MIN(o.created_at) / 1000 - 6 * 3600, 'unixepoch') AS h
      FROM pos_items i JOIN pos_orders o ON o.uuid = i.order_uuid WHERE i.status = 'ACTIVE' AND o.status = 'FINISHED' AND i.local_date BETWEEN ? AND ?
      AND i.category IN ('Enoturismo', 'Degustaciones', 'Eventos', 'Picnics', 'Paquete Familiar') GROUP BY i.order_uuid, i.item_name`, desde, hasta),
    todos(g, `SELECT DISTINCT p.order_uuid AS o FROM pos_payments p WHERE p.status = 'CHARGED' AND p.payment_type = 'Transferencia' AND p.local_date BETWEEN ? AND ?`, sumarDias(desde, -1), sumarDias(hasta, 1)),
    todos(g, `SELECT service_date AS d, service_time AS t, experience_id AS e, amount_minor - refunded_minor AS m FROM stripe_payments
      WHERE source = 'opentable' AND status = 'succeeded' AND amount_minor > refunded_minor AND service_date BETWEEN ? AND ?`, desde, hasta),
    todos(g, `SELECT service_date AS d, SUM(party_size) AS p FROM ot_reservations WHERE status NOT IN ('cancelled', 'no_show') AND UPPER(table_name) LIKE 'REC%' AND service_date BETWEEN ? AND ? GROUP BY service_date`, desde, hasta),
  ]);
  const transf = new Set(pagos.map((x) => x.o)), porDia = new Map(), horas = new Map();
  const dia = (d) => { if (!porDia.has(d)) porDia.set(d, { fecha: d, rec: vacio(), cat: vacio(), otr: vacio(), ot: 0, cocinaFaltan: 0, sinParrot: { exp: 0, cocina: 0, items: {} }, cuentas: new Map() }); return porDia.get(d); };
  const hora = (h, k, p) => { if (/^\d{2}$/.test(h || '')) { const H = horas.get(h) || { rec: 0, cat: 0, otr: 0 }; H[k] += p; horas.set(h, H); } };
  // the checks: each kind's people and money, and whether it was paid by transfer
  for (const x of items) {
    const t = tipoItem(x.n); if (!t) continue;
    const D = dia(x.d), c = D.cuentas.get(x.o) || { transf: transf.has(x.o), h: x.h, rec: [0, 0], cat: [0, 0], otr: [0, 0], usada: { rec: false, cat: false, otr: false } };
    c[t[0]][0] += (Number(x.q) || 0) * t[1]; c[t[0]][1] += Number(x.m) || 0; D.cuentas.set(x.o, c);
  }
  // the prepayments of each day and kind: OpenTable's (Stripe) and Rezdy's
  const pend = new Map(), pon = (d, s) => { const D = dia(d), k = `${s.k}`; if (!pend.has(D)) pend.set(D, { rec: [], cat: [], otr: [] }); pend.get(D)[k].push(s); };
  // an experience this table does not know cannot be matched: its money is Parrot-less as it is
  // sinP: money no check holds, with the item it would have been (q: people never rung; 0 when a $0 check rang them)
  const sinP = (D, s, q) => {
    D.sinParrot[s.cocina ? 'cocina' : 'exp'] += s.m;
    const [nombre, c] = PROD[s.pr] || [s.nombre || 'Experiencia de OpenTable', 'Enoturismo'], it = D.sinParrot.items[nombre] || (D.sinParrot.items[nombre] = { c, q: 0, m: 0 });
    it.q += q; it.m += s.m;
  };
  for (const s of stripe) { const e = EXP[s.e], m = Number(s.m) || 0; if (!e) { sinP(dia(s.d), { m, nombre: `Experiencia de OpenTable ${s.e}` }, 0); continue; } pon(s.d, { k: e[0], m, p: Math.max(1, Math.round(m / 100 / e[1])), h: String(s.t || '').slice(0, 2), cocina: !!e[2], pr: PROD_OT[s.e] }); }
  for (const [d, t, tipo, p, m] of rezdy) { const e = REZ[tipo]; if (!e || d < desde || d > hasta) continue; pon(d, { k: e[0], m: Number(m) || 0, p: Number(p) || 0, h: String(t || '').slice(0, 2), cocina: !!e[1], pr: tipo }); }
  for (const [D, xs] of pend) for (const k of TIPOS) {
    if (!xs[k].length) continue;
    const resto = casarPrepagos([...D.cuentas.values()], xs[k], k);
    for (const s of resto.ceros) sinP(D, s, 0);
    for (const s of resto) {
      sinP(D, s, s.p);
      const A = D[k]; A.faltan += s.p; A.personas += s.p; A.monto += s.m;
      if (s.cocina) D.cocinaFaltan += s.p;
      hora(s.h, k, s.p);
    }
  }
  for (const D of porDia.values()) {
    for (const c of D.cuentas.values()) for (const k of TIPOS) {
      const [p, m] = c[k]; if (!p && !m) continue;
      const A = D[k]; A.personas += p; A.monto += m;
      if (c.usada[k]) A.prepago += p; else if (c.transf) A.transf += p; else A.sitio += p;
      hora(c.h, k, p);
    }
    delete D.cuentas;
  }
  for (const x of ot) dia(x.d).ot = Number(x.p) || 0;
  return { dias: [...porDia.values()].sort((a, b) => a.fecha.localeCompare(b.fecha)), horas };
}

/** The day's prepaid income no point of sale holds, with IVA, minor units: { exp, cocina, items } per visit day
 *  (items: from Parrot's first day, by the item Parrot files the visit under, { nombre: { c: category, q, m } }). The one
 *  source for Ventas, Reservas and Growth Terminal (Eric, 20 Dec 2026: "Prepayments should apply everywhere"):
 *  - from Parrot's first day (DESDE_DATOS): matched against its checks (diasRecorridos → sinParrot);
 *  - before it: Rezdy's prepaid money of the day that Wansoft's transfers and PayPal do not cover (PREPAGO_ANTES,
 *    built by scripts/historia_partida.py), so a year back is counted the same way. */
export async function prepagosPorDia(g, desde, hasta, rezdy = REZDY, antes = PREPAGO_ANTES) {
  const out = new Map(), pon = (d, k, m) => { if (!m) return; const x = out.get(d) || { exp: 0, cocina: 0, items: {} }; x[k] += m; out.set(d, x); };
  for (const [d, [e, c]] of Object.entries(antes)) if (d >= desde && d <= hasta && d < DESDE_DATOS) { pon(d, 'exp', e); pon(d, 'cocina', c); }
  if (hasta >= DESDE_DATOS) {
    const R = await diasRecorridos(g, desde > DESDE_DATOS ? desde : DESDE_DATOS, hasta, rezdy);
    for (const x of R.dias) { pon(x.fecha, 'exp', x.sinParrot.exp); pon(x.fecha, 'cocina', x.sinParrot.cocina); if (out.has(x.fecha)) out.get(x.fecha).items = x.sinParrot.items; }
  }
  return out;
}

const finMes = (f) => new Date(Date.UTC(Number(f.slice(0, 4)), Number(f.slice(5, 7)), 0)).toISOString().slice(0, 10);
/** The period that holds `fecha`: a week from Monday, a month, a year. */
export function periodoDe(periodo, fecha) {
  if (periodo === 'semana') { const d = lunesDe(fecha); return { desde: d, hasta: sumarDias(d, 6), anterior: sumarDias(d, -7), siguiente: sumarDias(d, 7) }; }
  if (periodo === 'anio') { const a = Number(fecha.slice(0, 4)); return { desde: `${a}-01-01`, hasta: `${a}-12-31`, anterior: `${a - 1}-01-01`, siguiente: `${a + 1}-01-01` }; }
  const d = `${fecha.slice(0, 7)}-01`, ant = new Date(Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 2, 1)).toISOString().slice(0, 10), sig = sumarDias(finMes(d), 1);
  return { desde: d, hasta: finMes(d), anterior: ant, siguiente: sig };
}
const suma = (dias, k) => dias.reduce((s, d) => { for (const c of Object.keys(s)) s[c] += d[k][c]; return s; }, vacio());

export async function recorridos(env, { periodo = 'mes', fecha, hoy, dinero = false, rezdy = REZDY } = {}) {
  periodo = ['semana', 'mes', 'anio'].includes(periodo) ? periodo : 'mes';
  fecha = /^\d{4}-\d{2}-\d{2}$/.test(fecha || '') ? fecha : hoy;
  const P = periodoDe(periodo, fecha), hasta = P.hasta < hoy ? P.hasta : sumarDias(hoy, -1);
  // the period before, as far into it as this one has gone (a month in course against the same days of the last)
  const largo = Math.round((Date.parse(`${hasta}T12:00:00Z`) - Date.parse(`${P.desde}T12:00:00Z`)) / 86_400_000);
  const Pa = periodoDe(periodo, P.anterior), hastaAntes = sumarDias(Pa.desde, largo) < Pa.hasta ? sumarDias(Pa.desde, largo) : Pa.hasta;
  const [este, antes] = await Promise.all([
    hasta >= P.desde ? diasRecorridos(env.GROWTH, P.desde, hasta, rezdy) : { dias: [], horas: new Map() },
    largo >= 0 ? diasRecorridos(env.GROWTH, Pa.desde, hastaAntes, rezdy) : { dias: [], horas: new Map() },
  ]);
  const total = Object.fromEntries(TIPOS.map((k) => [k, suma(este.dias, k)])), totalAntes = Object.fromEntries(TIPOS.map((k) => [k, suma(antes.dias, k).personas]));
  const otRec = este.dias.reduce((s, d) => s + d.ot, 0);
  // by weekday: people a day, over the days of that weekday the period has had (open or not, a day with none counts)
  const porSemana = [3, 4, 5, 6, 0].map((w) => {
    let n = 0; for (let f = P.desde; f <= hasta; f = sumarDias(f, 1)) if (diaSemana(f) === w) n++;
    const ds = este.dias.filter((d) => diaSemana(d.fecha) === w);
    return { dia: w, dias: n, rec: n ? ds.reduce((s, d) => s + d.rec.personas, 0) / n : 0, cat: n ? ds.reduce((s, d) => s + d.cat.personas, 0) / n : 0 };
  });
  const porHora = [...este.horas.entries()].map(([h, v]) => ({ h, ...v })).filter((x) => x.h >= '09' && x.h <= '20').sort((a, b) => a.h.localeCompare(b.h));
  // OpenTable's diary against what was paid, for tours: the days it falls 4 or more short, or holds more than was paid
  const diario = este.dias.filter((d) => d.fecha >= '2026-11-18' && (d.rec.personas - d.ot >= 4 || d.ot - d.rec.personas >= 4)).map((d) => ({ fecha: d.fecha, cobrados: d.rec.personas, opentable: d.ot }));
  // a year: by month
  const meses = periodo !== 'anio' ? null : Array.from({ length: 12 }, (_, i) => { const m = `${P.desde.slice(0, 4)}-${String(i + 1).padStart(2, '0')}`, ds = este.dias.filter((d) => d.fecha.startsWith(m));
    return { mes: m, rec: suma(ds, 'rec'), cat: suma(ds, 'cat'), otr: suma(ds, 'otr') }; });
  const sinDinero = (o) => (dinero ? o : Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'object' && v ? (({ monto, ...x }) => x)(v) : v])));
  return {
    hoy, periodo, desde: P.desde, hasta: P.hasta, hastaDatos: hasta, anterior: P.anterior, siguiente: P.siguiente <= hoy ? P.siguiente : null, desdeDatos: DESDE_DATOS,
    total: sinDinero(total), antes: totalAntes, antesDesde: Pa.desde, antesHasta: hastaAntes, otRec,
    dias: periodo === 'anio' ? [] : este.dias.map((d) => ({ fecha: d.fecha, ot: d.ot, ...Object.fromEntries(TIPOS.map((k) => [k, dinero ? d[k] : (({ monto, ...x }) => x)(d[k])])) })),
    meses: meses && meses.map((m) => ({ mes: m.mes, ...Object.fromEntries(TIPOS.map((k) => [k, dinero ? m[k] : (({ monto, ...x }) => x)(m[k])])) })),
    porSemana, porHora, diario,
  };
}
