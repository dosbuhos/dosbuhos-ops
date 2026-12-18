// Recorridos y catas (Eric, 18 Dec 2026: "build it so that my tour and tasting information is accurate"; "be able to
// separate" them from the restaurant, "seeing when we get the tours, because that behavior is probably different").
//
// Who came on a tour or to a tasting, from what was paid, not from the booking diary (OpenTable holds about half):
//   - Parrot: everything rung at the winery, by item (from 10 Aug 2026; the point of sale before kept only daily totals).
//     A check paid by "Transferencia" is a tour paid ahead (the online prepayment, rung when the guest arrives) or a
//     group's bank transfer.
//   - Stripe: what OpenTable charged online (from September 2026), by experience and the day of the visit. About half
//     of these are rung again in Parrot as "Transferencia"; the other half never reach Parrot.
// So each prepayment is matched to a Transferencia check of that day for about its amount (6%); matched, the people are
// Parrot's; unmatched, they are added from Stripe (people = amount ÷ the experience's price). Rezdy's prepayments (until
// October 2026) carry no visit day; that season's Transferencia checks stand for them.
//   recorridos(env, { periodo, fecha, hoy, dinero }) -> the period day by day (by month for a year), its totals against
//   the period before, by weekday and by hour, how they paid, and the days OpenTable's tour tables fall short.
import { sumarDias, diaSemana, lunesDe } from './fechas.js';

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
// OpenTable's experiences (src/experiencias.js), what each is here, and its price per person (Dec 2026)
const EXP = { 796500: ['rec', 700], 842882: ['cat', 440], 793495: ['otr', 1950], 793530: ['otr', 850], 796410: ['otr', 400] };
const TIPOS = ['rec', 'cat', 'otr'];
const vacio = () => ({ personas: 0, monto: 0, sitio: 0, prepago: 0, transf: 0, faltan: 0 });
const PCT = 0.06;

/** Day by day, from `desde` to `hasta`: each kind's people and money, and how they paid. */
export async function diasRecorridos(g, desde, hasta) {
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
  const dia = (d) => { if (!porDia.has(d)) porDia.set(d, { fecha: d, rec: vacio(), cat: vacio(), otr: vacio(), ot: 0, cuentas: new Map() }); return porDia.get(d); };
  // the checks: each kind's people and money, and whether it was paid by transfer
  for (const x of items) {
    const t = tipoItem(x.n); if (!t) continue;
    const D = dia(x.d), c = D.cuentas.get(x.o) || { transf: transf.has(x.o), h: x.h, rec: [0, 0], cat: [0, 0], otr: [0, 0], usada: { rec: false, cat: false, otr: false } };
    c[t[0]][0] += (Number(x.q) || 0) * t[1]; c[t[0]][1] += Number(x.m) || 0; D.cuentas.set(x.o, c);
  }
  // the prepayments: each matched to a transfer check of its kind that day for about its amount, or added
  const pend = new Map();
  for (const s of stripe) { const k = EXP[s.e]; if (!k) continue; const D = dia(s.d); (pend.get(D) || pend.set(D, []).get(D)).push({ ...s, k: k[0], precio: k[1], m: Number(s.m) || 0 }); }
  for (const [D, xs] of pend) for (const s of xs.sort((a, b) => b.m - a.m)) {
    const c = [...D.cuentas.values()].filter((c) => c.transf && !c.usada[s.k] && c[s.k][1] > 0).sort((a, b) => Math.abs(a[s.k][1] - s.m) - Math.abs(b[s.k][1] - s.m))[0];
    if (c && Math.abs(c[s.k][1] - s.m) <= PCT * s.m) { c.usada[s.k] = true; continue; }
    const p = Math.max(1, Math.round(s.m / 100 / s.precio)), A = D[s.k];
    A.faltan += p; A.personas += p; A.monto += s.m;
    const h = String(s.t || '').slice(0, 2); if (/^\d{2}$/.test(h)) { const H = horas.get(h) || { rec: 0, cat: 0, otr: 0 }; H[s.k] += p; horas.set(h, H); }
  }
  for (const D of porDia.values()) {
    for (const c of D.cuentas.values()) for (const k of TIPOS) {
      const [p, m] = c[k]; if (!p && !m) continue;
      const A = D[k]; A.personas += p; A.monto += m;
      if (!c.transf) A.sitio += p; else if (c.usada[k]) A.prepago += p; else A.transf += p;
      if (/^\d{2}$/.test(c.h || '')) { const H = horas.get(c.h) || { rec: 0, cat: 0, otr: 0 }; H[k] += p; horas.set(c.h, H); }
    }
    delete D.cuentas;
  }
  for (const x of ot) dia(x.d).ot = Number(x.p) || 0;
  return { dias: [...porDia.values()].sort((a, b) => a.fecha.localeCompare(b.fecha)), horas };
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

export async function recorridos(env, { periodo = 'mes', fecha, hoy, dinero = false } = {}) {
  periodo = ['semana', 'mes', 'anio'].includes(periodo) ? periodo : 'mes';
  fecha = /^\d{4}-\d{2}-\d{2}$/.test(fecha || '') ? fecha : hoy;
  const P = periodoDe(periodo, fecha), hasta = P.hasta < hoy ? P.hasta : sumarDias(hoy, -1);
  // the period before, as far into it as this one has gone (a month in course against the same days of the last)
  const largo = Math.round((Date.parse(`${hasta}T12:00:00Z`) - Date.parse(`${P.desde}T12:00:00Z`)) / 86_400_000);
  const Pa = periodoDe(periodo, P.anterior), hastaAntes = sumarDias(Pa.desde, largo) < Pa.hasta ? sumarDias(Pa.desde, largo) : Pa.hasta;
  const [este, antes] = await Promise.all([
    hasta >= P.desde ? diasRecorridos(env.GROWTH, P.desde, hasta) : { dias: [], horas: new Map() },
    largo >= 0 ? diasRecorridos(env.GROWTH, Pa.desde, hastaAntes) : { dias: [], horas: new Map() },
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
