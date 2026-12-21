// Programas (Eric, 17 Dec 2026): what Dos Búhos runs each month to bring people in, and whether it is working.
// A program is an experience or a promotion with what it is for (objetivos), a goal in people (and in pesos, for the
// owners), what it costs to put on, and the one number that says whether it worked. The page of a month shows what runs
// in it, the experiences that fit it (src/catalogo.js), ideas the team or Claude wrote, and the month's context: whether
// it is low season and which weekdays are slow, from the house's own guest counts.
//   api(env, { metodo, ruta, url, cuerpo, yo, hoy, ahora })   every /api/programa* route (src/worker.js and the tests)
//   programas(env, hoy, { mes, dinero, precios })               the month's page
//   guardarPrograma, desdeExperiencia, cambiarEstado, descartar, proponer, escribir
// A program's number comes from what the house already records: the Parrot item whose name holds `producto` (units, and
// pesos for those who see money), the checks closed at its discount %, and, when it runs on a weekday, the people booked
// in OpenTable that weekday, each against the same dates a year before; with no record then, the card says so.
// Money (pesos, budgets, goals in pesos) goes only to those who see sales; prices per person not to hosts.
import { OBJETIVOS, OBJETIVO, delMes, estimar, AVISO, adelantoDe, porClave } from './catalogo.js';
import { PRINCIPIOS, adelanto } from './difusion.js';
import { restaurantePorMes, restaurantePorDia } from './mes.js';
import { OFFSET_S } from './fechas.js';
import { diaPrograma } from './programa-dia.js';
import { leerRecursos, leerEsfuerzo, leerPasos, leerAssets, leerFechas, recursosDe, esfuerzoDe, planSugerido, assetsSugeridos } from './plan.js';
import { calendarioMes, LLENO, CIERRA } from './calendario.js';
import { leerCapacidad, revisarCapacidad } from './capacidad.js';
import { comensalesSql } from './comensales.js';
import { COMENSALES_DESDE } from './ventas.js';
import { secreto } from './chatbase.js';
import { pedirImagen, armarImagen, trucoDe } from './lechuza.js';
import { leerDatos, textoDatos } from './flyer-datos.js';
import { eventosEntre, guardarEvento, quitarEvento } from './eventos.js';

const todos = async (db, sql, ...b) => (await db.prepare(sql).bind(...b).all()).results || [];
const DIA = 86_400_000;
export const TIPOS = ['promocion', 'continuo'], ESTADOS = ['activo', 'pausado', 'terminado', 'idea', 'descartado'];
const esFecha = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
const esMes = (s) => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(s || ''));
const sumar = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * DIA).toISOString().slice(0, 10);
const anioAntes = (f) => `${Number(f.slice(0, 4)) - 1}${f.slice(4)}`;
export const finDe = (mes) => new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5)), 0)).toISOString().slice(0, 10);
export const mesMas = (mes, n) => { const [y, m] = mes.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); };
const mayor = (a, b) => (a > b ? a : b), menor = (a, b) => (a < b ? a : b);
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const entero = (v) => { if (v === '' || v == null) return null; const n = Math.round(Number(String(v).replace(/[$,\s]/g, ''))); return Number.isFinite(n) && n >= 0 ? n : null; };
const esHora = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(s || ''));
/** The weekdays a program runs: its list, else its one weekday, else none (every open day). */
export const diasDe = (p) => { const l = String(p.dias ?? '').split(',').map((x) => x.trim()).filter((x) => /^[0-6]$/.test(x)).map(Number);
  return l.length ? [...new Set(l)].sort() : p.dia_semana != null && p.dia_semana !== '' && Number(p.dia_semana) >= 0 && Number(p.dia_semana) <= 6 ? [Number(p.dia_semana)] : []; };
const listaDias = (ds) => (ds.length < 2 ? ds.map((d) => DIAS[d]).join('') : `${ds.slice(0, -1).map((d) => DIAS[d]).join(', ')} y ${DIAS[ds[ds.length - 1]]}`);
const objetivosDe = (v) => [...new Set((Array.isArray(v) ? v : String(v || '').split(',')).map((x) => String(x).trim()).filter((x) => OBJETIVO[x]))];

/** The window a program is measured over: a promotion from its start to today (or its end); a standing one, the month in
 *  view up to today (its goal is per month). */
export function ventana(p, hoy, mes = hoy.slice(0, 7)) {
  if (p.tipo === 'continuo') {
    // a month still ahead has nothing sold yet: show how the program did in the last 30 days (Eric, 18 Dec: VIP and
    // Contrapunto read "Sin meta" in January though Parrot counts both)
    if (mes > hoy.slice(0, 7)) { const desde = mayor(p.desde, sumar(hoy, -29)), hasta = p.hasta ? menor(p.hasta, hoy) : hoy;
      return hasta < desde ? null : { desde, hasta, texto: 'en los últimos 30 días' }; }
    const ini = `${mes}-01`, desde = mayor(p.desde, ini), hasta = [finDe(mes), hoy, p.hasta].filter(Boolean).reduce(menor);
    return hasta < desde ? null : { desde, hasta, texto: mes === hoy.slice(0, 7) ? 'en lo que va del mes' : `en ${MESES[Number(mes.slice(5)) - 1]}` };
  }
  const hasta = p.hasta && p.hasta < hoy ? p.hasta : hoy;
  return hasta < p.desde ? null : { desde: p.desde, hasta, texto: p.hasta && p.hasta <= hoy ? 'toda la promoción' : 'desde que empezó' };
}

async function medir(env, p, hoy, mes) {
  const v = ventana(p, hoy, mes); if (!v) return { ventana: null };
  const g = env.GROWTH, a = { desde: anioAntes(v.desde), hasta: anioAntes(v.hasta) }, out = { ventana: v.texto, desde: v.desde, hasta: v.hasta };
  // the Parrot name it sells under; several names go separated by commas ("cata comparativa, cata viernes")
  const palabras = String(p.producto || '').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean);
  if (palabras.length) {
    const q = `SELECT SUM(i.quantity) AS u, SUM(COALESCE(i.subtotal_minor, CAST(ROUND(i.total_minor / 1.16) AS INTEGER))) AS neto FROM pos_items i JOIN pos_orders o ON o.uuid = i.order_uuid
      WHERE o.status = 'FINISHED' AND i.status = 'ACTIVE' AND i.local_date BETWEEN ? AND ? AND (${palabras.map(() => 'lower(i.item_name) LIKE ?').join(' OR ')})`;
    const [x, y, hubo] = await Promise.all([g.prepare(q).bind(v.desde, v.hasta, ...palabras.map((w) => `%${w}%`)).first(), g.prepare(q).bind(a.desde, a.hasta, ...palabras.map((w) => `%${w}%`)).first(),
      g.prepare("SELECT 1 AS x FROM pos_orders WHERE status = 'FINISHED' AND local_date BETWEEN ? AND ? LIMIT 1").bind(a.desde, a.hasta).first()]);
    out.vendido = { u: Math.round(x?.u || 0), neto: Math.round((x?.neto || 0) / 100), antes: hubo ? { u: Math.round(y?.u || 0), neto: Math.round((y?.neto || 0) / 100) } : null };
    out.compras = await compras(g, palabras, v).catch(() => null);
  }
  // a discount program: the checks closed at that % off, what was given away, and their average check against the rest
  const pct = Number(p.descuento) || 0;
  if (pct > 0 && pct < 100) {
    const q = `SELECT COUNT(*) AS n, SUM(discounts_minor) AS d, AVG(total_minor - taxes_minor) AS prom FROM pos_orders WHERE status = 'FINISHED' AND local_date BETWEEN ? AND ?
      AND discounts_minor > 0 AND ROUND(100.0 * discounts_minor / (total_minor + discounts_minor)) = ?`;
    const [x, todas] = await Promise.all([g.prepare(q).bind(v.desde, v.hasta, pct).first(),
      g.prepare("SELECT COUNT(*) AS n, AVG(total_minor - taxes_minor) AS prom FROM pos_orders WHERE status = 'FINISHED' AND local_date BETWEEN ? AND ? AND discounts_minor = 0 AND total_minor > 0").bind(v.desde, v.hasta).first()]);
    // the checks at that % paid by card (credit or debit): a cash-only discount should have none
    const t = await g.prepare(`SELECT COUNT(*) AS n, SUM(d) AS d FROM (SELECT o.uuid, o.discounts_minor AS d, MAX(CASE WHEN p.payment_type LIKE 'Pay TD%' THEN 1 ELSE 0 END) AS tarjeta
      FROM pos_orders o JOIN pos_payments p ON p.order_uuid = o.uuid AND p.status <> 'CANCELLED' WHERE o.status = 'FINISHED' AND o.local_date BETWEEN ? AND ? AND o.discounts_minor > 0
      AND ROUND(100.0 * o.discounts_minor / (o.total_minor + o.discounts_minor)) = ? GROUP BY o.uuid) WHERE tarjeta = 1`).bind(v.desde, v.hasta, pct).first();
    out.descuento = { pct, cuentas: x?.n || 0, regalado: Math.round((x?.d || 0) / 100), promedio: Math.round((x?.prom || 0) / 100), promedioResto: Math.round((todas?.prom || 0) / 100), cuentasResto: todas?.n || 0,
      conTarjeta: t?.n || 0, regaladoTarjeta: Math.round((t?.d || 0) / 100) };
  }
  const ds = diasDe(p);
  if (ds.length) {
    const q = `SELECT SUM(COALESCE(party_size, 0)) AS p, COUNT(DISTINCT service_date) AS d FROM ot_reservations WHERE service_date BETWEEN ? AND ?
      AND strftime('%w', service_date) IN (${ds.map(() => '?').join(',')}) AND status NOT IN ('cancelled', 'no_show')`;
    const [x, y] = await Promise.all([g.prepare(q).bind(v.desde, v.hasta, ...ds.map(String)).first(), g.prepare(q).bind(a.desde, a.hasta, ...ds.map(String)).first()]);
    out.personas = { n: x?.p || 0, dias: x?.d || 0, antes: y?.d ? { n: y.p || 0, dias: y.d } : null, dia: listaDias(ds) };
  }
  if (ds.length || esHora(p.hora_desde)) out.horario = await enSuHorario(g, p, v).catch(() => null);
  return out;
}

// ---- what the program's guests spent (Eric, 20 Dec 2026: "track the total purchases ... if they did other purchases,
// like wine purchases, that those count towards that program's numbers") ----
const ES_VINO = (c) => { c = String(c || '').trim().toLowerCase(); return c === 'vinos por botella' || c === 'vinos por copa' || c === 'vino para llevar' || c.startsWith('tienda') || c.includes('wine library'); };
const TARJETA = { 'Pay TDC': 'Crédito', 'Pay TDD': 'Débito' };
/** The checks that rang the program, everything on them (the program, wine, the rest), how they paid, and the same
 *  party's other checks, which count toward the program too: the same table within three hours and, where Parrot gives
 *  a card's last four digits, the same card that day. Money in whole pesos without IVA. Owners only (programas() strips it for the rest). */
export async function compras(g, palabras, v, max = 60) {
  const como = palabras.map(() => 'lower(i.item_name) LIKE ?').join(' OR '), pal = palabras.map((w) => `%${w}%`);
  const cuentas = (await g.prepare(`SELECT o.uuid AS id, o.local_date AS f, o.created_at AS en, o.table_name AS mesa, o.total_minor - o.taxes_minor AS neto FROM pos_orders o
    WHERE o.status = 'FINISHED' AND o.local_date BETWEEN ? AND ? AND EXISTS (SELECT 1 FROM pos_items i WHERE i.order_uuid = o.uuid AND i.status = 'ACTIVE' AND (${como}))
    ORDER BY o.created_at`).bind(v.desde, v.hasta, ...pal).all()).results || [];
  const out = { cuentas: cuentas.length, personas: 0, neto: 0, programa: 0, vino: 0, otros: 0, ligadas: { cuentas: 0, neto: 0, vino: 0 }, conTarjeta: 0, digitos: false, lista: [] };
  if (!cuentas.length) return out;
  const ids = cuentas.map((c) => c.id), lotes = []; for (let i = 0; i < ids.length; i += 80) lotes.push(ids.slice(i, i + 80));
  const q = (sql, ids2) => g.prepare(sql.replace('(?)', `(${ids2.map(() => '?').join(',')})`)).bind(...ids2).all().then((r) => r.results || []);
  // the last four digits, where the copy of Parrot has them (pos_payments.card_last4); without them, only the check counts
  const pagosDe = async (ids2) => q("SELECT order_uuid AS id, payment_type AS t, COALESCE(card_last4, '') AS d FROM pos_payments WHERE status = 'CHARGED' AND order_uuid IN (?)", ids2)
    .catch(() => q("SELECT order_uuid AS id, payment_type AS t, '' AS d FROM pos_payments WHERE status = 'CHARGED' AND order_uuid IN (?)", ids2));
  const partes = async (ids2) => q(`SELECT order_uuid AS id, category AS c, lower(item_name) AS n, SUM(quantity) AS u, SUM(COALESCE(subtotal_minor, CAST(ROUND(total_minor / 1.16) AS INTEGER))) AS m
    FROM pos_items WHERE status = 'ACTIVE' AND order_uuid IN (?) GROUP BY order_uuid, category, item_name`, ids2);
  const [items, pagos] = await Promise.all([Promise.all(lotes.map(partes)).then((x) => x.flat()), Promise.all(lotes.map(pagosDe)).then((x) => x.flat())]);
  const delPrograma = (n) => palabras.some((w) => n.includes(w));
  const por = new Map(cuentas.map((c) => [c.id, { ...c, programa: 0, vino: 0, otros: 0, u: 0, pagos: [], ligadas: [] }]));
  for (const it of items) { const c = por.get(it.id); if (!c) continue; const m = Number(it.m) || 0;
    if (delPrograma(it.n)) { c.programa += m; c.u += Number(it.u) || 0; } else if (ES_VINO(it.c)) c.vino += m; else c.otros += m; }
  for (const p of pagos) { const c = por.get(p.id); if (c) c.pagos.push({ t: p.t, d: /^\d{4}$/.test(p.d) ? p.d : '' }); }
  // the same party's other checks: the same table within three hours (split bills, a second round), and the same card
  // that day where Parrot gives its last four digits (it doesn't yet: Parrot Pay's payments carry no card details)
  const MESA_MS = 3 * 3_600_000, mesas = [...new Set([...por.values()].filter((c) => c.mesa).map((c) => c.f))];
  const vistas = new Set();
  if (mesas.length) {
    const otras = (await g.prepare(`SELECT uuid AS id, local_date AS f, created_at AS en, table_name AS mesa, total_minor - taxes_minor AS neto FROM pos_orders
      WHERE status = 'FINISHED' AND table_name <> '' AND local_date IN (${mesas.map(() => '?').join(',')})`).bind(...mesas).all()).results || [];
    for (const x of otras) {
      if (por.has(x.id) || vistas.has(x.id)) continue;
      const c = [...por.values()].find((c) => c.mesa && c.f === x.f && String(c.mesa).toUpperCase() === String(x.mesa).toUpperCase() && Math.abs(Number(x.en) - Number(c.en)) <= MESA_MS);
      if (c) { vistas.add(x.id); c.ligadas.push({ id: x.id, neto: Number(x.neto) || 0, vino: 0 }); }
    }
  }
  const llaves = new Map();
  for (const c of por.values()) for (const p of c.pagos) if (p.d) llaves.set(`${c.f}|${p.t}|${p.d}`, c);
  if (llaves.size) {
    out.digitos = true;
    const dias = [...new Set([...llaves.keys()].map((k) => k.slice(0, 10)))];
    const otras = (await g.prepare(`SELECT p.order_uuid AS id, p.local_date AS f, p.payment_type AS t, p.card_last4 AS d, o.total_minor - o.taxes_minor AS neto FROM pos_payments p JOIN pos_orders o ON o.uuid = p.order_uuid
      WHERE p.status = 'CHARGED' AND o.status = 'FINISHED' AND p.card_last4 <> '' AND p.local_date IN (${dias.map(() => '?').join(',')})`).bind(...dias).all()).results || [];
    for (const x of otras) { const c = llaves.get(`${x.f}|${x.t}|${x.d}`); if (!c || por.has(x.id) || vistas.has(x.id)) continue; vistas.add(x.id); c.ligadas.push({ id: x.id, neto: Number(x.neto) || 0, vino: 0 }); }
  }
  if (vistas.size) {
    const ligIds = [...vistas], lotes2 = []; for (let i = 0; i < ligIds.length; i += 80) lotes2.push(ligIds.slice(i, i + 80));
    const vinoL = new Map(); for (const it of (await Promise.all(lotes2.map(partes))).flat()) if (ES_VINO(it.c)) vinoL.set(it.id, (vinoL.get(it.id) || 0) + (Number(it.m) || 0));
    for (const c of por.values()) for (const l of c.ligadas) l.vino = vinoL.get(l.id) || 0;
  }
  const peso = (m) => Math.round((Number(m) || 0) / 100), hora = (ms) => new Date(Number(ms) - OFFSET_S * 1000).toISOString().slice(11, 16);
  const pagoT = (p) => (TARJETA[p.t] ? `${TARJETA[p.t]}${p.d ? ` •• ${p.d}` : ''}` : p.t === 'Cash' ? 'Efectivo' : p.t);
  for (const c of por.values()) {
    const lig = c.ligadas.reduce((a, l) => a + l.neto, 0), ligV = c.ligadas.reduce((a, l) => a + l.vino, 0);
    out.personas += c.u; out.neto += Number(c.neto) || 0; out.programa += c.programa; out.vino += c.vino; out.otros += c.otros;
    out.ligadas.cuentas += c.ligadas.length; out.ligadas.neto += lig; out.ligadas.vino += ligV;
    if (c.pagos.some((p) => TARJETA[p.t])) out.conTarjeta++;
    out.lista.push({ f: c.f, hora: hora(c.en), mesa: c.mesa || '', personas: Math.round(c.u), pago: [...new Set(c.pagos.map(pagoT))].join(' + ') || 'Sin pago', neto: peso(c.neto), vino: peso(c.vino),
      ligadas: c.ligadas.length, ligadasNeto: peso(lig), ligadasVino: peso(ligV) });
  }
  out.lista = out.lista.reverse().slice(0, max);
  for (const k of ['neto', 'programa', 'vino', 'otros']) out[k] = peso(out[k]);
  out.ligadas = { cuentas: out.ligadas.cuentas, neto: peso(out.ligadas.neto), vino: peso(out.ligadas.vino) };
  out.personas = Math.round(out.personas); out.total = out.neto + out.ligadas.neto; out.vinoTotal = out.vino + out.ligadas.vino;
  out.porPersona = out.personas ? Math.round(out.total / out.personas) : null;
  return out;
}

const SEMANAS_ANTES = 8;
/**
 * Its slot against comparable weeks (Eric, 18 Dec 2026, from the promotions strategy: measure a morning pilot by its
 * hours, against the same weekdays before it, and check the rest of the day did not drop). Restaurant guests from
 * Parrot (a check opens when the table sits), on days with trusted counts: the average per day in its hours and in the
 * whole day while it runs, and the same in the eight weeks before it started.
 */
async function enSuHorario(g, p, v) {
  const ds = diasDe(p), d0 = esHora(p.hora_desde) ? p.hora_desde : '00:00', d1 = esHora(p.hora_hasta) ? p.hora_hasta : '23:59';
  const base0 = mayor(sumar(p.desde, -7 * SEMANAS_ANTES), COMENSALES_DESDE), base1 = sumar(p.desde, -1);
  const q = `SELECT local_date AS f, SUM(CASE WHEN h >= ? AND h < ? THEN c ELSE 0 END) AS en, SUM(c) AS todo FROM (
      SELECT local_date, ${comensalesSql()} AS c, strftime('%H:%M', created_at / 1000 - ${OFFSET_S}, 'unixepoch') AS h FROM pos_orders
      WHERE status = 'FINISHED' AND order_type = 'DINE_IN' AND local_date BETWEEN ? AND ?${ds.length ? ` AND CAST(strftime('%w', local_date) AS INTEGER) IN (${ds.join(',')})` : ''})
    GROUP BY local_date HAVING SUM(c) > 0`;
  const desde = mayor(v.desde, COMENSALES_DESDE);
  const [ahora, antes] = await Promise.all([desde <= v.hasta ? todos(g, q, d0, d1 === '23:59' ? '24:00' : d1, desde, v.hasta) : [], base0 <= base1 ? todos(g, q, d0, d1 === '23:59' ? '24:00' : d1, base0, base1) : []]);
  const prom = (xs, k) => (xs.length ? Math.round((xs.reduce((s, x) => s + (Number(x[k]) || 0), 0) / xs.length) * 10) / 10 : null);
  return { horas: esHora(p.hora_desde) ? [d0, d1] : null, dias: ahora.length, prom: prom(ahora, 'en'), todoDia: prom(ahora, 'todo'),
    diasBase: antes.length, base: prom(antes, 'en'), todoBase: prom(antes, 'todo') };
}

/** The days a program runs in [desde, hasta] (its weekdays, or the open ones). */
const diasEnVentana = (ds, desde, hasta, abiertos = [0, 3, 4, 5, 6]) => { let n = 0; for (let f = desde; f <= hasta; f = sumar(f, 1)) { const w = new Date(`${f}T12:00:00Z`).getUTCDay(); if ((ds.length ? ds : abiertos).includes(w)) n++; } return n; };
/**
 * How many more guests a day a discount or a gift needs to pay for itself (the strategy's break-even): what it gives to
 * the guests who already came in its slot, plus its budget spread over its days, over what one more guest leaves after
 * the discount and the cost of serving them. Needs the price, what it gives (% or pesos), the cost per guest and a base.
 */
export function equilibrio(p, horario, hoy) {
  const precio = Number(p.precio) || 0, pct = Number(p.descuento) || 0, dar = pct > 0 ? Math.round((precio * pct) / 100) : Number(p.regalo) || 0;
  if (!precio || !dar) return null;
  if (p.costo == null || p.costo === '') return { falta: 'costo' };
  const aporta = precio - dar - Number(p.costo);
  const base = horario && horario.diasBase >= 2 ? horario.base : null;
  const fin = p.hasta || finDe((p.desde > hoy ? p.desde : hoy).slice(0, 7));
  const n = Math.max(1, diasEnVentana(diasDe(p), p.desde, fin));
  const porDia = aporta <= 0 || base == null ? null : Math.ceil((base * dar + (Number(p.presupuesto) || 0) / n) / aporta);
  return { dar, aporta, base, porDia, perdida: aporta <= 0, extra: base != null && horario.dias ? Math.round((horario.prom - base) * 10) / 10 : null, diasMedidos: horario ? horario.dias : 0 };
}

/**
 * What to watch before giving something away (the strategy: no discount where the date fills on its own, and discounts
 * never stack). For a program or a suggestion that gives (a % or a gift): weekdays that usually fill, and the running
 * programs that also give in the same days and hours.
 */
export function avisosDe(x, ctx, activos) {
  const dar = (Number(x.descuento) || 0) > 0 || (Number(x.regalo) || 0) > 0; if (!dar) return [];
  const out = [], ds = diasDe(x), max = Math.max(0, ...((ctx && ctx.porDia) || []).map((d) => d.p || 0));
  const manana = esHora(x.hora_hasta) && x.hora_hasta <= '13:00';
  if (max && !manana && !x.anticipacion_min) {
    const llenos = ((ctx && ctx.porDia) || []).filter((d) => d.p != null && d.p >= 0.85 * max && (!ds.length || ds.includes(d.dia))).map((d) => d.dia);
    if (llenos.length) out.push({ tipo: 'lleno', texto: `${ds.length ? `Los ${listaDias(llenos)}` : `Corre todos los días, también los ${listaDias(llenos)}, que`} suelen llenarse solos: ahí el descuento se lo lleva quien ya venía.` });
  }
  const cruza = activos.filter((p) => p.id !== x.id && ((Number(p.descuento) || 0) > 0 || (Number(p.regalo) || 0) > 0)
    && p.desde <= (x.hasta || x.fin || '9999') && (!p.hasta || p.hasta >= (x.desde || x.f || '0000'))
    && (() => { const a = diasDe(p); return !a.length || !ds.length || a.some((d) => ds.includes(d)); })()
    && (!esHora(p.hora_desde) || !esHora(x.hora_desde) || (p.hora_desde < (x.hora_hasta || '24:00') && x.hora_desde < (p.hora_hasta || '24:00'))));
  if (cruza.length) out.push({ tipo: 'cruce', texto: `Se cruza con ${cruza.map((p) => `«${p.titulo}»`).join(' y ')}: no se suman, en caja se aplica uno.` });
  return out;
}

/** The month's context from the restaurant's guest counts (both points of sale): its usual guests against the year's
 *  average month (low season below 92%, high above 108%), and the open weekdays well under the weekend. */
export async function contexto(env, hoy, mes) {
  const g = env.GROWTH, ayer = sumar(hoy, -1);
  const [pm, pd] = await Promise.all([restaurantePorMes(g, `${mesMas(hoy.slice(0, 7), -36)}-01`, ayer), restaurantePorDia(g, sumar(hoy, -182), ayer)]);
  const suma = Array(13).fill(0), n = Array(13).fill(0);
  // whole months only: before this one, with most of their days counted (Wansoft's last weeks and Parrot's first ones are not)
  for (const [m, o] of pm) if (m < hoy.slice(0, 7) && o.dias >= 15 && o.contados >= 0.9 * o.dias) { const k = Number(m.slice(5)); suma[k] += o.personas; n[k] += 1; }
  const porMes = MESES.map((_, i) => ({ m: i + 1, p: n[i + 1] ? Math.round(suma[i + 1] / n[i + 1]) : null, anios: n[i + 1] }));
  const con = porMes.filter((x) => x.p != null), promedio = con.length >= 6 ? Math.round(con.reduce((s, x) => s + x.p, 0) / con.length) : null;
  const este = porMes[Number(mes.slice(5)) - 1].p;
  const temporada = este == null || promedio == null ? null : este < 0.92 * promedio ? 'baja' : este > 1.08 * promedio ? 'alta' : 'media';
  const sw = Array(7).fill(0), nw = Array(7).fill(0);
  for (const [d, x] of pd) { if (!(x > 0)) continue; const w = new Date(`${d}T12:00:00Z`).getUTCDay(); sw[w] += x; nw[w] += 1; }
  const porDia = [3, 4, 5, 6, 0].map((w) => ({ dia: w, p: nw[w] >= 4 ? Math.round(sw[w] / nw[w]) : null }));
  const max = Math.max(0, ...porDia.map((x) => x.p || 0)), finde = porDia.filter((x) => (x.dia === 6 || x.dia === 0) && x.p != null);
  const { agenda, anticipacion } = await agendaDe(g, hoy, pm, porMes);
  return { porMes, promedio, este, temporada, porDia, flojos: max ? porDia.filter((x) => x.p != null && x.p < 0.6 * max).map((x) => x.dia) : [],
    finde: finde.length ? Math.round(finde.reduce((s, x) => s + x.p, 0) / finde.length) : null, agenda, anticipacion };
}

/** The agenda's months: this one and the next eleven, the page's month tabs (Eric, 17 Dec 2026: the programming
 *  calendar is planned a year ahead). */
const AGENDA = 12;
/**
 * What is already booked for this month and the next eleven (Eric, 17 Dec 2026: January and February look empty, and
 * programs have to fill them well before the last two weeks, when people usually book), beside the same month a year
 * before, with the day a program has to be announced by to reach each one (AVISO days before the month starts).
 * `anticipacion`: the share of the last 90 days' bookings made within 14 and within 30 days of the visit.
 */
async function agendaDe(g, hoy, pm, porMes) {
  const m0 = hoy.slice(0, 7), meses = Array.from({ length: AGENDA }, (_, i) => mesMas(m0, i));
  const [filas, lead] = await Promise.all([
    todos(g, `SELECT substr(service_date, 1, 7) AS m, SUM(COALESCE(party_size, 0)) AS p, COUNT(*) AS n FROM ot_reservations
      WHERE service_date BETWEEN ? AND ? AND status NOT IN ('cancelled', 'no_show') AND IFNULL(origin, '') <> 'walk-in' GROUP BY m`, hoy, finDe(meses[AGENDA - 1])),
    todos(g, `SELECT SUM(CASE WHEN dd <= 14 THEN 1 ELSE 0 END) AS d14, SUM(CASE WHEN dd <= 30 THEN 1 ELSE 0 END) AS d30, COUNT(*) AS n FROM (
        SELECT julianday(service_date) - julianday(date(created_at / 1000 - ${OFFSET_S}, 'unixepoch')) AS dd FROM ot_reservations
        WHERE service_date BETWEEN ? AND ? AND status <> 'cancelled' AND IFNULL(origin, '') <> 'walk-in' AND created_at IS NOT NULL)`, sumar(hoy, -90), sumar(hoy, -1)),
  ]);
  const por = new Map(filas.map((x) => [x.m, x]));
  const agenda = meses.map((m, i) => {
    const r = por.get(m), a = pm.get(mesMas(m, -12)), entero = a && a.dias >= 15 && a.contados >= 0.9 * a.dias;
    return { mes: m, reservadas: Number(r?.p) || 0, reservas: Number(r?.n) || 0,
      // this month: the restaurant guests who already came (up to yesterday) beside what is booked from today on
      ...(i === 0 ? { servidos: pm.get(m0) ? pm.get(m0).personas : null } : {}),
      anioAntes: entero ? a.personas : null, promedio: porMes[Number(m.slice(5)) - 1].p,
      lanzar: i === 0 ? null : sumar(`${m}-01`, -AVISO) };
  });
  const l = lead[0] || {}, n = Number(l.n) || 0;
  return { agenda, anticipacion: n >= 30 ? { reservas: n, en14: Number(l.d14) / n, en30: Number(l.d30) / n } : null };
}

/** How well an experience fits the month: low season wants what fills it, slow weekdays want what runs on them, and a
 *  date comes once a year. */
function puntos(x, ctx) {
  let s = 0;
  if (ctx?.temporada === 'baja' && x.obj.includes('temporada-baja')) s += 3;
  if ((x.dias || (x.dia != null ? [x.dia] : [])).some((d) => ctx?.flojos?.includes(d))) s += 2;
  if (x.obj.includes('dias-flojos') && ctx?.flojos?.length) s += 1;
  if (ctx?.temporada === 'alta' && x.obj.includes('marca')) s += 1;
  if (x.f) s += 2;
  if (x.con) s += 2;           // built with a partner who brings their own people (Eric, 17 Dec 2026: not alone)
  return s;
}

/** The steps of a promotion plan: one per line in the table, a list on the page. */
const pasos = (t) => (Array.isArray(t) ? t : String(t || '').split('\n')).map((x) => String(x).trim()).filter(Boolean).slice(0, 8);
/** A program as the page reads it. */
function forma(p, m, hoy, { dinero, precios }) {
  const est = (() => { try { return p.estimado ? JSON.parse(p.estimado) : null; } catch { return null; } })();
  if (m.vendido && !dinero) { delete m.vendido.neto; if (m.vendido.antes) delete m.vendido.antes.neto; }
  if (m.descuento && !dinero) m.descuento = { pct: m.descuento.pct, cuentas: m.descuento.cuentas, conTarjeta: m.descuento.conTarjeta };
  const terminada = p.estado === 'activo' && p.hasta && p.hasta < hoy;
  // a program made from a dated experience starts its plan ahead of that date; any other, ahead of its first day
  const [, codigo, fechaExp] = /^exp:([^:]+):(\d{4}-\d{2}-\d{2})?/.exec(p.origen || '') || [], plan = pasos(p.difusion), antes = adelanto(plan) ?? AVISO;
  const lanzar = !['activo', 'idea'].includes(p.estado) ? null : fechaExp ? (fechaExp > hoy ? sumar(fechaExp, -antes) : null) : p.desde && p.desde > hoy ? sumar(p.desde, -antes) : null;
  return { id: p.id, titulo: p.titulo, gancho: p.gancho || '', tipo: p.tipo, estado: terminada ? 'terminado' : p.estado, empieza: p.estado === 'activo' && p.desde > hoy,
    // the day to start its plan by, while it has not started
    lanzar, con: (codigo && porClave(codigo)?.con) || '',
    desde: p.desde, hasta: p.hasta, cuando: p.cuando, formato: p.formato || '', diaSemana: p.dia_semana, producto: p.producto, descuento: p.descuento,
    idea: p.idea, medir: p.medir, responsable: p.responsable, brief: p.brief, imagen: p.prompt_imagen, cocina: p.brief_cocina || '', culinario: culinario(p), objetivos: objetivosDe(p.objetivos), origen: p.origen,
    aliados: p.aliados || '', difusion: plan, dias: diasDe(p), fechas: leerFechas(p.fechas), proxima: leerFechas(p.fechas).find((s) => (s.fecha || `${s.mes}-31`) >= hoy) || null, horaDesde: p.hora_desde || '', horaHasta: p.hora_hasta || '', codigo: p.codigo || '',
    anticipacionMin: p.anticipacion_min ?? null, ...(precios ? { costo: p.costo ?? null, regalo: p.regalo ?? null } : {}),
    equilibrio: (() => { const e = equilibrio(p, m.horario, hoy); if (!e) return null; return dinero ? e : { falta: e.falta, base: e.base, porDia: e.porDia, perdida: e.perdida, extra: e.extra, diasMedidos: e.diasMedidos }; })(),
    metaPersonas: p.meta_personas ?? null, ...(dinero ? { metaPesos: p.meta_pesos ?? null, presupuesto: p.presupuesto ?? null } : {}), ...(precios ? { precio: p.precio ?? null } : {}),
    estimado: est ? { personas: est.personas, razon: est.razon, ...(est.siembra ? { siembra: true } : {}), ...(est.unidad ? { unidad: est.unidad } : {}), ...(dinero ? { pesos: est.pesos } : {}) } : null, soloEfectivo: !!p.solo_efectivo,
    logrado: m.vendido ? m.vendido.u : null, actualizada: p.actualizada, por: p.por, numeros: dinero || !m.compras ? m : { ...m, compras: { cuentas: m.compras.cuentas, personas: m.compras.personas } }, ...lanzamiento(p, fechaExp || p.desde, hoy) };
}
/** What it needs, its effort, its launch plan (each step with its date, worked back from `ref`: the dated experience's
 *  day or the program's first) and its assets. A program with no plan saved gets the suggested one while it has not
 *  started (or started this week); one long running gets none. */
function lanzamiento(p, ref, hoy) {
  const recursos = leerRecursos(p.recursos), guardados = leerPasos(p.pasos), assets = leerAssets(p.assets);
  const sugerir = !guardados.length && ['activo', 'idea'].includes(p.estado) && ref >= sumar(hoy, -7);
  const pasosV = guardados.length ? guardados : sugerir ? planSugerido({ ...p, difusion: pasos(p.difusion), horaDesde: p.hora_desde, assets, unidad: (() => { try { return JSON.parse(p.estimado || '{}').unidad; } catch { return ''; } })() }) : [];
  return { recursos, esfuerzo: leerEsfuerzo(p.esfuerzo), planRef: ref, planSugerido: !guardados.length && pasosV.length > 0,
    plan: pasosV.map((x) => ({ ...x, fecha: sumar(ref, -x.antes) })), assets: assets.length ? assets : sugerir ? assetsSugeridos({ difusion: pasos(p.difusion) }) : [], assetsSugeridos: !assets.length && sugerir };
}
/** The first day an experience of the month runs on or after `desde`: its weekday, else that day. */
function primeraSesion(x, desde) {
  const ds = x.dias || (x.dia != null ? [x.dia] : []); if (!ds.length) return desde;
  for (let i = 0; i < 7; i++) { const f = sumar(desde, i); if (ds.includes(new Date(`${f}T12:00:00Z`).getUTCDay())) return f; }
  return desde;
}

/** An experience of the catalog as the page reads it for the month `mes`: the day to start it by, its plan, what it
 *  needs. ctx: the month's context (null for the year's list: no warnings that need the month). */
function sugerencia(x, mes, hoy, ctx, activos, { dinero, precios }) {
  const ini = `${mes}-01`, fin = finDe(mes);
    const e = estimar(x);
    // the day to start it by: as far ahead of its date as its plan starts, or of the month it fills when that month is ahead
    const lanzar = x.f ? sumar(x.f, -adelantoDe(x)) : mes > hoy.slice(0, 7) ? sumar(ini, -adelantoDe(x)) : null;
    return { clave: x.clave, titulo: x.t, gancho: x.g, idea: x.e, formato: x.fmt, objetivos: x.obj, f: x.f || null, fin: x.fin || null, prepara: x.prepara, agenda: !!x.agenda, lanzar,
      aliados: x.ali || '', difusion: x.dif || [], con: x.con || '', dias: x.dias || (x.dia != null ? [x.dia] : []), horaDesde: x.hi || '', horaHasta: x.hf || '',
      codigo: x.cod || '', descuento: x.desc || null, anticipacionMin: x.ant ?? null, ...(precios ? { costo: x.costo ?? null, regalo: x.regalo ?? null } : {}),
      avisos: avisosDe({ descuento: x.desc, regalo: x.regalo, dias: (x.dias || (x.dia != null ? [x.dia] : [])).join(','), hora_desde: x.hi, hora_hasta: x.hf, anticipacion_min: x.ant,
        desde: x.f || ini, hasta: x.fin || x.f || fin, titulo: x.t }, ctx, activos),
      diaSemana: x.dia ?? null, producto: x.prod, medir: x.med, ...(precios ? { precio: x.pp } : {}), ...(dinero ? { presupuesto: x.pres } : {}),
      estimado: { personas: e.personas, razon: e.razon, ...(e.siembra ? { siembra: true } : {}), ...(e.unidad ? { unidad: e.unidad } : {}), ...(dinero ? { pesos: e.pesos } : {}) }, puntos: puntos(x, ctx),
      culinario: culinario({ clave: x.clave }),
      ...lanzamiento({ estado: 'idea', recursos: recursosDe(x), esfuerzo: esfuerzoDe(x), difusion: (x.dif || []).join('\n'), producto: x.prod, precio: x.pp, medir: x.med, aliados: x.ali, hora_desde: x.hi, descuento: x.desc, estimado: JSON.stringify({ unidad: x.unidad || '' }) },
        x.f || primeraSesion(x, mayor(ini, hoy)), hoy) };
}

/** The month `mes` (YYYY-MM; this one when none): what runs in it, the ideas saved for it, the experiences that fit it
 *  (none for a month already past) and its context. */
export async function programas(env, hoy, { mes, dinero = false, precios = true } = {}) {
  mes = esMes(mes) ? mes : hoy.slice(0, 7);
  const ini = `${mes}-01`, fin = finDe(mes), ver = { dinero, precios };
  const filas = await todos(env.DB, 'SELECT * FROM programas ORDER BY desde, id');
  const usadas = new Set(filas.map((p) => p.origen).filter(Boolean));
  const enMes = filas.filter((p) => ['activo', 'pausado', 'terminado'].includes(p.estado) && p.desde <= fin && (!p.hasta || p.hasta >= ini));
  const ideas = filas.filter((p) => p.estado === 'idea' && p.desde <= fin && (p.hasta || p.desde) >= ini);
  // the month day by day (V9) reads the weekday averages of the context, so it starts with it and waits for it at its end
  const ctxP = contexto(env, hoy, mes).catch(() => null);
  const capP = leerCapacidad(env.DB);
  // private events typed in (src/eventos.js): their days show even on a closed weekday
  const evP = eventosEntre(env.DB, ini, fin).catch(() => []);
  const [ctx, calendario, capacidad] = await Promise.all([ctxP, capP.then((c) => calendarioMes(env.GROWTH, hoy, mes, ctxP.then((x) => (x && x.porDia) || []), Date.now(), c.personasDia, evP.then((xs) => xs.map((x) => x.fecha)))).catch((e) => { console.log('calendario', String(e)); return null; }), capP]);
  const eventos = await evP;
  // a day ahead with a private event is not pushed (no "va atrás" there): the event makes the day; nearly full still says so
  if (calendario) for (const d of calendario.dias) { const e = eventos.filter((x) => x.fecha === d.fecha); if (!e.length) continue;
    d.eventos = e; if (!d.paso) { d.estado = (d.n || 0) + e.reduce((t, x) => t + x.personas, 0) >= LLENO * calendario.capacidad ? 'lleno' : 'normal'; d.nivel = d.estado === 'lleno' ? 'lleno' : null; } }
  const activos = filas.filter((p) => p.estado === 'activo');
  const lista = [];
  for (const p of enMes) lista.push({ ...forma(p, await medir(env, p, hoy, mes).catch(() => ({ ventana: null })), hoy, ver), avisos: avisosDe(p, ctx, activos) });
  for (const p of ideas) lista.push({ ...forma(p, {}, hoy, ver), avisos: avisosDe(p, ctx, activos) });
  const escritos = await textosIdeas(env.DB, mes);
  const sugerencias = mes < hoy.slice(0, 7) ? [] : delMes(mes, hoy).filter((x) => !usadas.has(x.clave)).map((x) => { const t = escritos.get(x.clave) || {}; return { ...sugerencia(x, mes, hoy, ctx, activos, ver), mes, brief: t.brief || '', imagen: t.imagen || '', cocina: t.cocina || '' }; }).sort((a, b) => b.puntos - a.puntos || (a.f || '9').localeCompare(b.f || '9') || b.estimado.personas - a.estimado.personas);
  // a suggestion that gives something: what it needs to pay for itself, from its slot in the last eight weeks
  if (precios) await Promise.all(sugerencias.filter((x) => (x.descuento || x.regalo) && x.precio).map(async (x) => {
    const p = { desde: hoy, hasta: x.fin || x.f || finTemporada(porClave(x.clave.split(':')[1])?.m || [], mes) || fin, dias: x.dias.join(','), hora_desde: x.horaDesde, hora_hasta: x.horaHasta,
      precio: x.precio, descuento: x.descuento, regalo: x.regalo, costo: x.costo, presupuesto: porClave(x.clave.split(':')[1])?.pres };
    const h = await enSuHorario(env.GROWTH, p, { desde: hoy, hasta: sumar(hoy, -1) }).catch(() => null), e = equilibrio(p, h, hoy);
    x.equilibrio = !e ? null : dinero ? e : { falta: e.falta, base: e.base, porDia: e.porDia, perdida: e.perdida, extra: null, diasMedidos: 0 };
  }));
  // what the programs already aim at in each month of the agenda (the active ones that run in it)
  for (const a of (ctx && ctx.agenda) || []) {
    const i0 = `${a.mes}-01`, f0 = finDe(a.mes), ps = filas.filter((p) => p.estado === 'activo' && p.desde <= f0 && (!p.hasta || p.hasta >= i0));
    a.programas = ps.length; a.meta = ps.reduce((s, p) => s + (Number(p.meta_personas) || 0), 0);
  }
  // which ones already have a flyer (src/flyer.js): the card says "Abrir el flyer" instead of "Hacer el flyer"
  // the flyer on each card: 'haciendo' while the background job runs, 'listo' once there is one
  const conFlyer = new Map((await todos(env.DB, "SELECT llave, MAX(trabajo != '') AS haciendo FROM flyers WHERE estado != 'descartado' GROUP BY llave").catch(() => [])).map((x) => [x.llave, x.haciendo ? 'haciendo' : 'listo']));
  for (const x of lista) x.flyer = conFlyer.get(`p:${x.id}`) || '';
  for (const x of sugerencias) x.flyer = conFlyer.get(`s:${x.clave}:${mes}`) || '';
  return { hoy, mes, anterior: mesMas(mes, -1), siguiente: mesMas(mes, 1), contexto: ctx, calendario, capacidad, objetivos: OBJETIVOS, programas: lista, sugerencias };
}

/** The whole year's list (V10, Eric: "sort the programs by month, because we're gonna create some programs just for
 *  certain months"; the list's "Todo el año"): every program and idea that is not over, and the catalog's experiences of
 *  this month and the next eleven, each once, with the months it fits (meses) and the first of them as its month. */
export async function programasAnio(env, hoy, { dinero = false, precios = true } = {}) {
  const ver = { dinero, precios }, m0 = hoy.slice(0, 7), filas = await todos(env.DB, 'SELECT * FROM programas ORDER BY desde, id');
  const usadas = new Set(filas.map((p) => p.origen).filter(Boolean)), activos = filas.filter((p) => p.estado === 'activo');
  const vivos = filas.filter((p) => ['activo', 'pausado', 'idea'].includes(p.estado) && (!p.hasta || p.hasta >= hoy));
  const programas = vivos.map((p) => ({ ...forma(p, {}, hoy, ver), avisos: [] }));
  const porCod = new Map();
  for (let i = 0; i < 12; i++) {
    const mes = mesMas(m0, i);
    for (const x of delMes(mes, hoy)) {
      if (usadas.has(x.clave)) continue;
      const k = x.f ? x.clave : x.c, ya = porCod.get(k);
      if (ya) { if (!ya.meses.includes(mes)) ya.meses.push(mes); continue; }
      porCod.set(k, { ...sugerencia(x, mes, hoy, null, activos, ver), mes: x.f ? x.f.slice(0, 7) : mes, meses: [mes] });
    }
  }
  return { hoy, anio: true, programas, sugerencias: [...porCod.values()] };
}

const limpio = (s, n) => String(s ?? '').replace(/\s+$/g, '').slice(0, n);
const guardaJson = (xs) => (xs.length ? JSON.stringify(xs) : '');
const COLUMNAS = ['titulo', 'tipo', 'estado', 'desde', 'hasta', 'cuando', 'dia_semana', 'producto', 'descuento', 'idea', 'medir', 'responsable', 'brief', 'prompt_imagen', 'origen',
  'objetivos', 'meta_personas', 'meta_pesos', 'presupuesto', 'precio', 'gancho', 'formato', 'estimado', 'solo_efectivo', 'aliados', 'difusion',
  'hora_desde', 'hora_hasta', 'codigo', 'costo', 'regalo', 'anticipacion_min', 'dias', 'recursos', 'esfuerzo', 'pasos', 'assets', 'fechas', 'brief_cocina'];
/** Create (from an experience, an idea or by hand) or change a program. Fields are the table's columns; one not sent
 *  keeps its value. */
export async function guardarPrograma(env, d, quien, ahora) {
  const db = env.DB, id = Number(d.id) || 0, previo = id ? await db.prepare('SELECT * FROM programas WHERE id=?').bind(id).first() : null;
  if (id && !previo) return { error: 'No existe ese programa.' };
  const p = { ...(previo || {}), ...Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined)) };
  const titulo = limpio(p.titulo, 120).trim(), tipo = TIPOS.includes(p.tipo) ? p.tipo : 'promocion', estado = ESTADOS.includes(p.estado) ? p.estado : 'activo';
  const suelto = estado === 'idea' || estado === 'descartado';
  if (titulo.length < 3) return { error: 'Ponle un nombre al programa.' };
  if (!esFecha(p.desde)) return { error: 'Falta la fecha en que empieza.' };
  const hasta = esFecha(p.hasta) ? p.hasta : null;
  if (tipo === 'promocion' && !hasta && !suelto) return { error: 'Falta la fecha en que termina.' };
  if (hasta && hasta < p.desde) return { error: 'Termina antes de empezar.' };
  // weekdays: the form's list when sent (d.dias), else the one weekday; one day is also kept as dia_semana
  // (an empty list with a weekday sent beside it keeps the weekday)
  const enviados = d.dias !== undefined ? diasDe({ dias: (Array.isArray(d.dias) ? d.dias : [d.dias]).join(',') }) : null;
  const lista = enviados && enviados.length ? enviados : enviados && !(d.dia_semana != null && d.dia_semana !== '') ? [] : diasDe({ dia_semana: p.dia_semana, dias: enviados ? '' : p.dias });
  const dia = lista.length === 1 ? lista[0] : null;
  if (p.hora_desde && !esHora(p.hora_desde) || p.hora_hasta && !esHora(p.hora_hasta)) return { error: 'La hora va como 11:00.' };
  if (esHora(p.hora_desde) && esHora(p.hora_hasta) && p.hora_hasta <= p.hora_desde) return { error: 'La hora en que termina va después de la que empieza.' };
  const pd = p.descuento === '' || p.descuento == null ? null : Math.round(Number(p.descuento)), desc = pd > 0 && pd < 100 ? pd : null;
  const est = typeof p.estimado === 'object' && p.estimado ? JSON.stringify(p.estimado) : limpio(p.estimado, 400);
  const v = { titulo, tipo, estado, desde: p.desde, hasta, cuando: limpio(p.cuando, 80), dia_semana: dia, producto: limpio(p.producto, 60).trim(), descuento: desc,
    idea: limpio(p.idea, 1500), medir: limpio(p.medir, 400), responsable: limpio(p.responsable, 80), brief: limpio(p.brief, 6000), prompt_imagen: limpio(p.prompt_imagen ?? p.imagen, LARGO_IMAGEN),
    origen: limpio(p.origen, 200), objetivos: objetivosDe(p.objetivos).join(','), meta_personas: entero(p.meta_personas), meta_pesos: entero(p.meta_pesos),
    presupuesto: entero(p.presupuesto), precio: entero(p.precio), gancho: limpio(p.gancho, 240), formato: limpio(p.formato, 240), estimado: est,
    solo_efectivo: [true, 1, '1', 'on', 'si'].includes(p.solo_efectivo) ? 1 : 0,
    aliados: limpio(p.aliados, 800), difusion: pasos(p.difusion).map((x) => x.slice(0, 400)).join('\n'),
    hora_desde: esHora(p.hora_desde) ? p.hora_desde : null, hora_hasta: esHora(p.hora_hasta) ? p.hora_hasta : null, codigo: limpio(p.codigo, 40).trim().toUpperCase(),
    costo: entero(p.costo), regalo: entero(p.regalo), anticipacion_min: entero(p.anticipacion_min) || null, dias: lista.length > 1 ? lista.join(',') : '',
    recursos: guardaJson(leerRecursos(p.recursos)), esfuerzo: leerEsfuerzo(p.esfuerzo), pasos: guardaJson(leerPasos(p.pasos)), assets: guardaJson(leerAssets(p.assets)), fechas: guardaJson(leerFechas(p.fechas)), brief_cocina: limpio(p.brief_cocina ?? '', 6000) };
  const vals = COLUMNAS.map((k) => v[k]);
  if (previo) {
    await db.prepare(`UPDATE programas SET ${COLUMNAS.map((k) => `${k}=?`).join(', ')}, actualizada=?, por=? WHERE id=?`).bind(...vals, ahora, limpio(quien, 80), id).run();
    return { ok: true, id };
  }
  if (v.origen && await db.prepare('SELECT 1 AS x FROM programas WHERE origen=?').bind(v.origen).first()) return { error: 'Esa experiencia ya está en los programas.' };
  const r = await db.prepare(`INSERT INTO programas (${COLUMNAS.join(', ')}, actualizada, por, creada) VALUES (${COLUMNAS.map(() => '?').join(', ')}, ?, ?, ?)`).bind(...vals, ahora, limpio(quien, 80), ahora).run();
  return { ok: true, id: Number(r.meta?.last_row_id) || (await db.prepare('SELECT MAX(id) AS id FROM programas').first()).id };
}

/** The last day of the season `meses` that holds `mes`, or null when the experience fits every month. */
function finTemporada(meses, mes) {
  if (meses.length >= 12) return null;
  let m = mes; for (let i = 0; i < 12 && meses.includes(Number(mesMas(m, 1).slice(5))); i++) m = mesMas(m, 1);
  return finDe(m);
}
const fechaCorta = (f, fin) => `${Number(f.slice(8))}${fin && fin !== f ? ` al ${Number(fin.slice(8))}` : ''} de ${MESES[Number((fin || f).slice(5, 7)) - 1]}`;
/** A program from an experience of the month (src/catalogo.js, as delMes gives it): a dated one is announced from three
 *  weeks before its date; one that runs every week runs through its season; any other, the month. Its goal starts as the
 *  estimate. */
export function desdeExperiencia(x, mes, hoy) {
  const e = estimar(x), ini = mayor(`${mes}-01`, hoy), m = Number(mes.slice(5));
  const base = { titulo: x.t, gancho: x.g, estado: 'activo', formato: x.fmt, dia_semana: x.dia ?? null, producto: x.prod, idea: x.e, medir: x.med, objetivos: x.obj,
    meta_personas: e.personas, meta_pesos: e.pesos, presupuesto: x.pres, precio: x.pp, estimado: e, origen: x.clave || `exp:${x.c}:${x.f || mes}`,
    aliados: x.ali || '', difusion: (x.dif || []).join('\n'), ...(x.dias ? { dias: x.dias.join(',') } : {}), hora_desde: x.hi || null, hora_hasta: x.hf || null, codigo: x.cod || '',
    descuento: x.desc || null, costo: x.costo ?? null, regalo: x.regalo ?? null, anticipacion_min: x.ant ?? null,
    recursos: recursosDe(x), esfuerzo: esfuerzoDe(x),
    pasos: planSugerido({ difusion: x.dif || [], producto: x.prod, precio: x.pp, medir: x.med, aliados: x.ali, horaDesde: x.hi, descuento: x.desc, unidad: x.unidad }), assets: assetsSugeridos({ difusion: x.dif || [] }) };
  if (x.f) return { ...base, tipo: 'promocion', desde: mayor(hoy, sumar(x.f, -adelantoDe(x))), hasta: x.fin || x.f, cuando: fechaCorta(x.f, x.fin) };
  if (x.dia != null && x.ses >= 4) return { ...base, tipo: 'continuo', desde: ini, hasta: finTemporada(x.m, mes), cuando: `Cada ${DIAS[x.dia]}` };
  if (x.dias && x.dias.length && x.ses >= 4) return { ...base, tipo: 'continuo', desde: ini, hasta: finTemporada(x.m, mes), cuando: `Cada ${listaDias(x.dias)}` };
  return { ...base, tipo: 'promocion', desde: ini, hasta: finDe(mes), cuando: x.dia != null ? `Un ${DIAS[x.dia]} de ${MESES[m - 1]}` : `Todo ${MESES[m - 1]}` };
}

/** Pause, resume or end a program. Ending one sets its last day to today (or keeps an earlier one). */
export async function cambiarEstado(env, id, estado, hoy, quien, ahora) {
  if (!['activo', 'pausado', 'terminado'].includes(estado)) return { error: 'No sé qué hacer con ese programa.' };
  const p = await env.DB.prepare('SELECT * FROM programas WHERE id=?').bind(Number(id) || 0).first();
  if (!p) return { error: 'No existe ese programa.' };
  const hasta = estado === 'terminado' ? mayor(p.desde, menor(p.hasta || hoy, hoy)) : p.hasta;
  await env.DB.prepare('UPDATE programas SET estado=?, hasta=?, actualizada=?, por=? WHERE id=?').bind(estado, hasta, ahora, limpio(quien, 80), p.id).run();
  return { ok: true, id: p.id };
}

/** Take a program or an idea off the page; an experience suggested for the month is remembered as discarded there. */
export async function descartar(env, { id, sugerencia, mes }, hoy, quien, ahora) {
  if (id) { const r = await env.DB.prepare("UPDATE programas SET estado='descartado', actualizada=?, por=? WHERE id=?").bind(ahora, limpio(quien, 80), Number(id) || 0).run();
    return r.meta?.changes === 0 ? { error: 'No existe ese programa.' } : { ok: true }; }
  const m = esMes(mes) ? mes : hoy.slice(0, 7), x = delMes(m, hoy).find((s) => s.clave === sugerencia);
  if (!x) return { error: 'Esa experiencia ya no está en las ideas del mes.' };
  return guardarPrograma(env, { titulo: x.t, tipo: 'promocion', estado: 'descartado', desde: `${m}-01`, hasta: finDe(m), origen: x.clave }, quien, ahora);
}

const CASA = `Bodega Dos Búhos: viñedo orgánico certificado a 2,000 m en San Miguel de Allende, Guanajuato. En la finca: el viñedo, la huerta orgánica, los mezquites, una capilla con proyecciones de arte inmersivo (Contemplo), la cava con barricas, el jardín del vino, una cancha de petanque y el restaurante de cocina de temporada con lo de la huerta. Vinos de la casa: Mosaico Blanco y Tinto, Tempranillo 1524, Rosé de Cabernet Franc, Vin d'Orange Amère. Abre de miércoles a domingo (cierra lunes y martes). Precios de referencia por persona con IVA: visita guiada con 4 vinos $705, maridaje $1,950, picnic $930. Clientes: turistas mexicanos y extranjeros, residentes de Estados Unidos y Canadá en San Miguel, grupos y empresas. Canales: Instagram y Facebook, correo a la lista (Klaviyo), WhatsApp de la bodega, OpenTable, hoteles y concierges, dosbuhos.com. Tono: cálido, sencillo, concreto; nada de frases de relleno ni superlativos vacíos.`;
// What the kitchen is building toward (Eric's kitchen guide, Dec 2026), for the kitchen's brief
const COCINA = `La cocina de Dos Búhos (chef: Lalo): un restaurante tipo Isidore (San Antonio) pero del Bajío: cocina regional elevada, de la granja a la mesa, con fuego como técnica y no como tema. Prioridades, en orden: que sea delicioso, que marida con nuestros vinos, identidad regional, la huerta. Cada plato con base, cuerpo y acento; acidez de la casa (nuestro vinagre o verjus), grasas naturales, nuestros vinos y vermut en la cocina, y lo silvestre de la finca (tunas, nopales, aguamiel, verdolagas). Ingredientes de 100 millas a la redonda cuando se pueda, nombrando la fuente: pollo de Rancho Viejo; cerdo y rib eye wagyu de Rancho Las Glorias (Querétaro); cordero de Ex Hacienda El Zoquital; quesos y crema de La Factoría, El Rebaño y Remos; setas de Champiñones San Miguel; café Tal; nuestro aceite de oliva del rancho; pescado del día de Ensenada, con mesura. Sin abusar de la hoja santa ni del xoconostle. Las cartas se escriben al estilo de Rosetta: cada plato en una línea con 2 a 4 componentes unidos por comas e "y" ("Huachinango, puré de piña y xoconostle"), sin descripción. Los eventos: un solo menú fijo para todos (una línea en la cocina), emplatado individual, costo de comida de 30 % del precio sin IVA. Hay horno de pizza de gas y equipo de paella; no hay horno de leña. Cuando un plato usa un producto nuestro, se dice ("nuestro Vin d'Orange Amère").`;
/** The catalog's experiences the kitchen cooks for (a meal, a menu, a basket or a breakfast of ours). */
const COCINA_C = new Set(['mesa-larga', 'jueves-huerta', 'sobremesa', 'poda', 'menu-lluvias', 'visita-once', 'pisca-amanecer', 'posadas', 'comida-25', 'ano-nuevo', 'reyes',
  'candelaria', 'ano-nuevo-chino', 'hilera-para-dos', 'equinoccio', 'semana-santa', 'madres', 'asado-sarmientos', 'cuatro-julio', 'nogada', 'thanksgiving', 'cocina-invitada',
  'comida-escritores', 'mesa-productores', 'mesa-enologa', 'corre-vinedo', 'manana-propositos', 'menu-raiz', 'maridaje-angel-lalo']);
/** A program that the kitchen cooks for: from the catalog, the ones above; any other, it needs the kitchen or its name
 *  says a meal. */
export const culinario = (p) => {
  const c = (/^exp:([^:]+)/.exec(p.origen || p.clave || '') || [])[1]; if (c) return COCINA_C.has(c);
  const rec = (() => { try { return JSON.parse(p.recursos || '[]'); } catch { return Array.isArray(p.recursos) ? p.recursos : []; } })();
  return rec.some((r) => r && r.t === 'cocina') || /\b(cena|comida|almuerzo|brunch|desayuno|men[uú]|maridaje|picnic|tapas|antojitos|parrilla|asado|paella|tamales|mole|posada|taquiza|barbacoa|mesa larga|chef)/i.test(p.titulo || '');
};
const PIDE = {
  cocina: () => `Escribe en español el brief creativo de esta experiencia para la cocina de Dos Búhos (Lalo, el chef), para que proponga y pruebe el menú. Secciones con títulos cortos: Qué es y para cuántos (cupo o meta), Fecha y hora (o los días que corre), Precio por persona con IVA y lo que queda para la comida (30 % del precio sin IVA, en pesos por persona), Formato de servicio (tiempos, emplatado o al centro, una sola línea), La idea del menú (de 3 a 5 tiempos propuestos, cada uno en una línea al estilo de la carta y con el vino de la casa que lo acompaña y por qué), Ingredientes y proveedores (de temporada para la fecha, nombrando la fuente), Qué evitar, Fechas para la cocina (prueba del menú unas 3 semanas antes, compras, mise en place) y 3 preguntas para Lalo. Que suene a nuestra cocina, no a banquete de hotel. Si no hay precio, propón uno con su razón. Sin relleno.\n\n${COCINA}`,
  brief: () => `Escribe en español el brief de esta experiencia para el equipo de marketing de Dos Búhos. Secciones con títulos cortos: Qué es (2 o 3 frases), Para quién, Cuándo y cupo, Con quién (los aliados: qué pone cada uno y qué le toca), Cómo difundirlo (parte del plan de abajo si lo hay; canales concretos con fechas relativas: cuántos días antes, qué publica cada quien; primero los canales de los aliados, conserjes, agencias, prensa y creadores, y solo al final anuncios y correos), Texto para Instagram (máximo 60 palabras, sin hashtags de relleno; 3 hashtags al final; para publicarlo como colaboración con el aliado cuando lo haya), Texto para el correo (asunto y 3 o 4 frases), Qué medir. Sin inventar precios ni datos que no estén abajo: donde falte un dato, escribe [definir].`,
  // Writes in Lechuza (src/lechuza.js, 18 Dec 2026): the team's notes, then a zone-by-zone prompt for ChatGPT that names
  // the real photo to attach; with the version already written, another direction
  imagen: (anterior, usados) => pedirImagen(anterior, usados),
};
/**
 * One message to Claude. With `herramienta` the answer is that tool's input (structured, no text to parse): { datos };
 * otherwise { texto }. When the model asked for fails or answers nothing usable, the house model (AI_MODEL) is asked once
 * more; why the first gave nothing goes to the log (17 Dec 2026: Proponer came back empty from the larger model).
 */
export async function claude(env, prompt, { modelo, max = 1500, herramienta = null, fetcher = fetch } = {}) {
  const key = await secreto(env.ANTHROPIC_API_KEY); if (!key) return { error: 'Falta la clave de Claude.' };
  const pedir = async (model) => {
    // tool_choice stays "auto": a forced tool is refused by models that think first (17 Dec 2026: Claude 400 on Proponer)
    const r = await fetcher('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model, max_tokens: max, messages: [{ role: 'user', content: prompt }], ...(herramienta ? { tools: [herramienta], tool_choice: { type: 'auto' } } : {}) }) })
      .catch((e) => ({ ok: false, status: 0, text: async () => String(e) }));
    if (!r.ok) { const t = await r.text().catch(() => ''); let m = ''; try { m = JSON.parse(t).error.message; } catch { m = t; }
      console.log('claude', model, r.status, String(m).slice(0, 300)); return { mal: `Claude ${r.status}`, status: r.status, detalle: String(m || '').slice(0, 140) }; }
    const j = await r.json().catch(() => ({})), bloques = j.content || [], texto = bloques.filter((c) => c.type === 'text').map((c) => c.text).join('').trim();
    if (herramienta) {
      const uso = bloques.find((c) => c.type === 'tool_use' && c.name === herramienta.name); if (uso && uso.input) return { datos: uso.input };
      // it wrote the JSON instead of calling the tool: take it from the text
      const a = texto.indexOf('{'), b = texto.lastIndexOf('}'); if (a >= 0 && b > a) { try { return { datos: JSON.parse(texto.slice(a, b + 1)) }; } catch { /* not JSON */ } }
    } else if (texto) return { texto };
    console.log('claude vacío', model, j.stop_reason, bloques.map((c) => c.type).join(',') || 'sin bloques');
    return { mal: 'vacío', status: 200 };
  };
  const otro = env.AI_MODEL || 'claude-sonnet-5-5';
  let r = await pedir(modelo || otro);
  if (r.mal && modelo && modelo !== otro && r.status !== 401 && r.status !== 429) r = await pedir(otro);
  if (r.mal) return { error: r.mal === 'vacío' ? 'Claude no escribió nada. Intenta de nuevo.' : `${r.mal}${r.detalle ? ` (${r.detalle})` : ''}. Intenta de nuevo.` };
  return r;
}
/** The tricks the other image texts of a month were written with, so Lechuza rotates instead of repeating one. */
async function trucosDelMes(db, mes, { id = 0, clave = '' } = {}) {
  const a = await db.prepare("SELECT prompt_imagen AS t FROM programas WHERE id != ? AND prompt_imagen != '' AND estado != 'descartado' AND substr(desde, 1, 7) <= ? AND substr(COALESCE(NULLIF(hasta, ''), desde), 1, 7) >= ?")
    .bind(Number(id) || 0, mes, mes).all().then((r) => r.results || []).catch(() => []);
  const b = await db.prepare("SELECT texto AS t FROM textos_ideas WHERE mes = ? AND que = 'imagen' AND clave != ?").bind(mes, clave).all().then((r) => r.results || []).catch(() => []);
  return [...a, ...b].map((x) => trucoDe(x.t)).filter(Boolean);
}
const COL_TEXTO = { brief: 'brief', imagen: 'prompt_imagen', cocina: 'brief_cocina' };
// a Lechuza text is the team's notes plus a prompt of 450–750 words: it needs more room than the old 3,000 characters
const LARGO_IMAGEN = 12000;
// the model thinks before it writes; 4,000 tokens came back empty on the live app (18 Dec 2026), as Proponer did at its size
const MAX_IMAGEN = 12000;
/** The texts written for the catalog's ideas of a month, by key: { brief, imagen, cocina }. */
async function textosIdeas(db, mes) {
  const rs = await db.prepare('SELECT clave, que, texto FROM textos_ideas WHERE mes = ?').bind(mes).all().then((r) => r.results || []).catch(() => []), out = new Map();
  for (const x of rs) { if (!out.has(x.clave)) out.set(x.clave, {}); out.get(x.clave)[x.que] = x.texto; }
  return out;
}
/** Claude writes a text for an idea of the catalog before it is programmed (Eric: "they should be there by default so you
 *  can play around with the design from the start"); kept by its key and month, carried over when it is programmed. */
export async function escribirIdea(env, { sugerencia: clave, mes, que }, hoy, ahora, fetcher = fetch) {
  if (!PIDE[que]) return { error: 'No sé qué escribir.' };
  mes = esMes(mes) ? mes : hoy.slice(0, 7);
  const x = delMes(mes, hoy).find((s) => s.clave === clave); if (!x) return { error: 'Esa experiencia ya no está en las ideas del mes.' };
  const antes = que === 'imagen' ? await env.DB.prepare('SELECT texto FROM textos_ideas WHERE clave=? AND mes=? AND que=?').bind(clave, mes, que).first().then((f) => (f && f.texto) || '').catch(() => '') : '';
  const usados = que === 'imagen' ? await trucosDelMes(env.DB, mes, { clave }) : [];
  const r = await claude(env, `${PIDE[que](antes, usados)}\n\n${datosDe(desdeExperiencia(x, mes, hoy))}`, { fetcher, ...(que === 'imagen' ? { max: MAX_IMAGEN } : {}) });
  if (r.error) return r;
  const texto = que === 'imagen' ? armarImagen(r.texto).slice(0, LARGO_IMAGEN) : r.texto.slice(0, 6000);
  await env.DB.prepare('INSERT INTO textos_ideas (clave, mes, que, texto, actualizada) VALUES (?, ?, ?, ?, ?) ON CONFLICT (clave, mes, que) DO UPDATE SET texto = excluded.texto, actualizada = excluded.actualizada').bind(clave, mes, que, texto, ahora).run();
  return { ok: true, texto };
}
export async function escribir(env, id, que, ahora, fetcher = fetch) {
  if (!PIDE[que]) return { error: 'No sé qué escribir.' };
  const db = env.DB, p = await db.prepare('SELECT * FROM programas WHERE id=?').bind(Number(id) || 0).first();
  if (!p) return { error: 'No existe ese programa.' };
  const datos = datosDe(p);
  const usados = que === 'imagen' ? await trucosDelMes(db, String(p.desde || '').slice(0, 7), { id: p.id }) : [];
  const r = await claude(env, `${PIDE[que](que === 'imagen' ? p.prompt_imagen : '', usados)}\n\n${datos}`, { fetcher, ...(que === 'imagen' ? { max: MAX_IMAGEN } : {}) });
  if (r.error) return r;
  const texto = que === 'imagen' ? armarImagen(r.texto).slice(0, LARGO_IMAGEN) : r.texto.slice(0, 6000);
  await db.prepare(`UPDATE programas SET ${COL_TEXTO[que]}=?, actualizada=? WHERE id=?`).bind(texto, ahora, p.id).run();
  return { ok: true, texto };
}
const datosDe = (p) => `${CASA}\n\nExperiencia: ${p.titulo}${p.meta_personas ? `\nCupo o meta: ${p.meta_personas} personas` : ''}${p.gancho ? `\nEn una línea: ${p.gancho}` : ''}\nTipo: ${p.tipo === 'continuo' ? 'continua, cada semana' : 'con fechas'}\nFechas: ${p.desde}${p.hasta ? ` a ${p.hasta}` : ' en adelante'}${p.cuando ? ` (${p.cuando})` : ''}${p.formato ? `\nFormato: ${p.formato}` : ''}${p.precio ? `\nPrecio por persona: $${p.precio} con IVA` : ''}\nQué es: ${p.idea || '[definir]'}\nCómo se mide: ${p.medir || '[definir]'}${p.aliados ? `\nCon quién: ${p.aliados}` : ''}${pasos(p.difusion).length ? `\nPlan de difusión ya pensado:\n- ${pasos(p.difusion).join('\n- ')}` : ''}`;

// ---- what a flyer gets to know (src/flyer.js) ----
/** A date in words with its real weekday ("jueves 21 de enero de 2027"): the flyer's date line is never guessed. */
export const fechaLarga = (f) => { const d = new Date(`${f}T12:00:00Z`); return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]} de ${d.getUTCFullYear()}`; };
/** The coming dates a program runs on, in words: its own dates if it has them, else its weekdays between its first and
 *  last day (or the next eight weeks), never a Monday or Tuesday (the house is closed), eight at most. */
export function fechasFlyer(p, hoy) {
  const ses = leerFechas(p.fechas);
  if (ses.length) return ses.filter((x) => (x.fecha || `${x.mes}-31`) >= hoy).slice(0, 8)
    .map((x) => `${x.fecha ? fechaLarga(x.fecha) : `${MESES[Number(x.mes.slice(5)) - 1]} de ${x.mes.slice(0, 4)}, día por definir`}${x.hora ? `, ${x.hora}` : ''}${x.que ? ` (${x.que})` : ''}`);
  const ds = diasDe(p), ini = mayor(p.desde || hoy, hoy), fin = p.hasta || sumar(ini, 56), out = [];
  if (!ds.length) return p.hasta && p.hasta === p.desde ? [fechaLarga(p.desde)] : [];
  for (let f = ini; f <= fin && out.length < 8; f = sumar(f, 1)) { const w = new Date(`${f}T12:00:00Z`).getUTCDay(); if (w !== 1 && w !== 2 && ds.includes(w) && !CIERRA.has(f.slice(5))) out.push(fechaLarga(f)); }
  return out;
}
/** Everything a flyer needs to know about one program (llave 'p:<id>') or one of the month's suggested experiences
 *  ('s:<clave>:<YYYY-MM>'), as the house text Claude already gets for the brief, plus the dates with their weekdays and
 *  the hours. Null when it no longer exists. */
export async function fichaFlyer(env, llave, hoy) {
  let p = null, mes = '', cupo = 0;
  const m = /^p:(\d+)$/.exec(String(llave || '')), s = /^s:(.+):(\d{4}-\d{2})$/.exec(String(llave || ''));
  if (m) { p = await env.DB.prepare('SELECT * FROM programas WHERE id=?').bind(Number(m[1])).first(); if (p) mes = String(p.desde || hoy).slice(0, 7); }
  else if (s && esMes(s[2])) { const x = delMes(s[2], hoy).find((e) => e.clave === s[1]); if (x) { p = desdeExperiencia(x, s[2], hoy); mes = s[2]; cupo = Number(x.cupo) || 0; } }
  if (!p) return null;
  const fs = fechasFlyer(p, hoy), hora = p.hora_desde ? `${p.hora_desde}${p.hora_hasta ? ` a ${p.hora_hasta}` : ''}` : '';
  const oficiales = await leerDatos(env.DB, llave);
  const datos = `${datosDe(p)}${fs.length ? `\nFechas que vienen (con su día de la semana, ya revisado): ${fs.join('; ')}` : ''}${hora ? `\nHorario: ${hora}` : ''}${cupo ? `\nLugares por sesión: ${cupo}` : ''}\n\n${textoDatos(oficiales)}`;
  // what the flyer's "Datos oficiales" box offers before anyone types (src/flyer-datos.js)
  const sugeridos = { fechas: fs.slice(0, 4).join('; '), horario: hora, precio: p.precio ? `$${Number(p.precio).toLocaleString('es-MX')} por persona` : '', lugares: cupo ? `${cupo} lugares` : '', reservar: 'dosbuhos.com · WhatsApp 415 124 7583' };
  return { titulo: p.titulo, mes, datos, precio: p.precio ?? null, oficiales, sugeridos };
}

/** The plan and the assets of a program as they stand: the saved ones, else the suggested (kept once touched). */
async function planDe(db, id, hoy) {
  const p = await db.prepare('SELECT * FROM programas WHERE id=?').bind(Number(id) || 0).first(); if (!p) return null;
  const [, , fechaExp] = /^exp:([^:]+):(\d{4}-\d{2}-\d{2})?/.exec(p.origen || '') || [], l = lanzamiento(p, fechaExp || p.desde, hoy);
  return { p, pasos: l.plan.map(({ fecha, ...x }) => x), assets: l.assets };
}
/** Tick or untick a step of the launch plan (Eric: "I love to project manage it there"); the suggested plan is kept then. */
export async function marcarPaso(env, { id, paso, hecho }, hoy, quien, ahora) {
  const x = await planDe(env.DB, id, hoy); if (!x) return { error: 'No existe ese programa.' };
  const s = x.pasos.find((q) => q.id === paso); if (!s) return { error: 'Ese paso ya no está en el plan.' };
  s.hecho = !!hecho; s.por = s.hecho ? limpio(quien, 60) : '';
  await env.DB.prepare('UPDATE programas SET pasos=?, assets=CASE WHEN assets = \'\' THEN ? ELSE assets END, actualizada=? WHERE id=?').bind(JSON.stringify(leerPasos(x.pasos)), guardaJson(x.assets), ahora, x.p.id).run();
  return { ok: true, id: x.p.id };
}
/** Mark an asset made (or not). */
export async function marcarAsset(env, { id, asset, hecho }, hoy, ahora) {
  const x = await planDe(env.DB, id, hoy); if (!x) return { error: 'No existe ese programa.' };
  const a = x.assets.find((q) => q.id === asset); if (!a) return { error: 'Ese asset ya no está.' };
  a.hecho = !!hecho;
  await env.DB.prepare('UPDATE programas SET assets=?, pasos=CASE WHEN pasos = \'\' THEN ? ELSE pasos END, actualizada=? WHERE id=?').bind(JSON.stringify(leerAssets(x.assets)), guardaJson(x.pasos), ahora, x.p.id).run();
  return { ok: true, id: x.p.id };
}
/** Claude writes the copy of one asset, in the house's voice, for its channel; it is kept on the asset. */
export async function escribirAsset(env, { id, asset }, hoy, ahora, fetcher = fetch) {
  const x = await planDe(env.DB, id, hoy); if (!x) return { error: 'No existe ese programa.' };
  const a = x.assets.find((q) => q.id === asset); if (!a) return { error: 'Ese asset ya no está.' };
  const pide = `Escribe en español el texto de esta pieza para dar a conocer la experiencia de abajo: «${a.que}», para ${a.donde || 'el canal que corresponda'}. Solo el texto listo para usar, sin explicaciones. Según la pieza: un reel o historias, el guion corto por toma y el texto en pantalla; un carrusel, el texto de cada lámina y el pie de foto (máximo 60 palabras, 3 hashtags al final); un correo, el asunto, la línea de vista previa y 3 o 4 frases con el llamado a reservar; WhatsApp, un mensaje de 2 o 3 frases; una tarjeta de mesa, un titular de 6 palabras y 2 frases; una nota de agenda, 50 a 80 palabras con fecha, hora, precio y cómo reservar. Sin inventar precios ni datos que no estén abajo: donde falte un dato, escribe [definir].`;
  const r = await claude(env, `${pide}\n\n${datosDe(x.p)}`, { fetcher, max: 900 });
  if (r.error) return r;
  a.texto = r.texto.slice(0, 3000);
  await env.DB.prepare('UPDATE programas SET assets=?, pasos=CASE WHEN pasos = \'\' THEN ? ELSE pasos END, actualizada=? WHERE id=?').bind(JSON.stringify(leerAssets(x.assets)), guardaJson(x.pasos), ahora, x.p.id).run();
  return { ok: true, texto: a.texto };
}

const HOTELES_ALIADOS = "Rosewood, Belmond Casa de Sierra Nevada, Matilda, L'Ôtel y Dos Casas";
/** The shape Claude answers Proponer in: three experiences, each with what the page needs to estimate and track it. */
const PROPUESTA = { name: 'proponer_experiencias', description: 'Las tres experiencias propuestas para el mes.',
  input_schema: { type: 'object', required: ['ideas'], properties: { ideas: { type: 'array', minItems: 3, maxItems: 3, items: { type: 'object',
    required: ['titulo', 'gancho', 'experiencia', 'formato', 'objetivos', 'cupo', 'sesiones', 'llenado', 'precio', 'presupuesto', 'producto', 'medir', 'aliados', 'difusion'],
    properties: {
      titulo: { type: 'string', description: 'Máximo 5 palabras.' }, gancho: { type: 'string', description: 'Una frase de máximo 20 palabras.' },
      experiencia: { type: 'string', description: '2 o 3 frases: qué pasa.' }, formato: { type: 'string', description: 'Cuándo, cuánto dura y cuántos lugares, en una frase.' },
      objetivos: { type: 'array', items: { type: 'string', enum: OBJETIVOS.map((o) => o.k) } },
      dia_semana: { type: ['integer', 'null'], description: '0 domingo a 6 sábado, o null. Nunca 1 ni 2: lunes y martes está cerrado.' },
      cupo: { type: 'integer', description: 'Lugares por sesión.' }, sesiones: { type: 'integer', description: 'Cuántas en el mes.' },
      llenado: { type: 'number', description: 'De 0.4 a 0.9.' }, precio: { type: 'integer', description: 'Pesos por persona con IVA.' },
      presupuesto: { type: 'integer', description: 'Pesos que cuesta montarla en el mes.' }, producto: { type: 'string', description: 'Dos o tres palabras para darla de alta en Parrot.' },
      medir: { type: 'string', description: 'Una frase: el número que dice si funcionó.' },
      aliados: { type: 'string', description: 'Con quién se hace y por qué: un chef de otro restaurante, un hotel, una marca o productor, un festival, creadores. Nombres concretos cuando se pueda.' },
      difusion: { type: 'array', minItems: 3, maxItems: 6, items: { type: 'string' }, description: 'El plan para darla a conocer, paso por paso, del primero al último. Cada paso empieza con cuánto antes de la experiencia, en semanas («6 semanas antes: …», «2 semanas antes: …», «El día: …», «Después: …»), y dice el canal y quién lo hace.' },
      recursos: { type: 'array', maxItems: 6, description: 'Qué necesita de la casa para correr: el sommelier Ángel, la cocina (Lalo), el equipo y su capacitación, diseñar la experiencia, un espacio de la bodega, un descuento o regalo, aliados. Con el detalle en pocas palabras.',
        items: { type: 'object', required: ['tipo', 'detalle'], properties: { tipo: { type: 'string', enum: ['sommelier', 'cocina', 'equipo', 'diseno', 'espacio', 'descuento', 'aliados', 'otro'] }, detalle: { type: 'string' } } } },
      esfuerzo: { type: 'string', enum: ['facil', 'medio', 'trabajo'], description: 'Cuánto trabajo le cuesta a la casa montarla: facil (un descuento, un espacio), medio, trabajo (cocina con aliados, algo nuevo que diseñar).' } } } } } } };

/**
 * Three new experiences for the month, written by Claude to the bar of the catalog. Nothing is saved: the page shows
 * them and the team keeps the ones it wants as ideas (guardarIdeas; Eric, 17 Dec 2026: no ideas added on their own).
 * `pide`: what the team asks for, in its words. Claude is told what is already booked for that month against the same
 * month a year before and the day it has to be announced by.
 */
export async function proponer(env, { mes, objetivo, pide }, hoy, ahora, fetcher = fetch) {
  const m = esMes(mes) ? mes : hoy.slice(0, 7);
  if (m < hoy.slice(0, 7)) return { error: 'Ese mes ya pasó.' };
  const [ctx, filas] = await Promise.all([contexto(env, hoy, m).catch(() => null), todos(env.DB, "SELECT titulo FROM programas WHERE estado <> 'descartado'")]);
  const nombreMes = `${MESES[Number(m.slice(5)) - 1]} de ${m.slice(0, 4)}`, ya = [...new Set([...filas.map((x) => x.titulo), ...delMes(m, hoy).map((x) => x.t)])];
  const temporada = ctx?.temporada ? `${nombreMes} es temporada ${ctx.temporada}: el restaurante suele recibir ${ctx.este} comensales ese mes, contra ${ctx.promedio} en un mes promedio.` : '';
  const flojos = ctx?.flojos?.length ? `Días flojos: ${ctx.flojos.map((d) => `${DIAS[d]} (${ctx.porDia.find((x) => x.dia === d).p} personas en promedio)`).join(', ')}, contra ${ctx.finde} el fin de semana.` : '';
  const a = (ctx?.agenda || []).find((x) => x.mes === m), ref = a ? a.anioAntes ?? a.promedio : null;
  const agenda = !a ? '' : `${m === hoy.slice(0, 7) ? 'Lo que queda del mes' : 'Ese mes'} tiene ${a.reservadas} personas con reservación${ref ? `, contra ${ref} comensales del mismo mes del año pasado` : ''}; casi todos reservan con menos de dos semanas, así que lo que propongas tiene que traer gente con anticipación.${a.lanzar ? ` Para llegar a tiempo se anuncia antes del ${Number(a.lanzar.slice(8))} de ${MESES[Number(a.lanzar.slice(5, 7)) - 1]}${a.lanzar < hoy ? ' (ya pasó: que se pueda anunciar y montar de inmediato)' : ''}.` : ''}`;
  const deseo = String(pide || '').replace(/\s+/g, ' ').trim().slice(0, 300), d0 = new Date(`${hoy}T12:00:00Z`);
  const hoyTexto = `Hoy es ${DIAS[d0.getUTCDay()]} ${d0.getUTCDate()} de ${MESES[d0.getUTCMonth()]} de ${d0.getUTCFullYear()}.`;
  const texto = `Propón tres experiencias nuevas para ${nombreMes} en Bodega Dos Búhos${objetivo && OBJETIVO[objetivo] ? `, pensadas sobre todo para este objetivo: ${OBJETIVO[objetivo]}` : ''}.
Cada una es un concepto con un ritual, un lugar y una hora concretos de la finca, algo que el invitado se lleva, y una razón para venir justo ese mes. Al nivel de un estudio de diseño de experiencias de primera: nada genérico ("noche de vinos", "brunch", "noche de jazz"), nada de frases de relleno ni superlativos. Escrito para que el equipo la monte con lo que ya tiene. Que no repitan ninguna de estas: ${ya.join('; ')}.
${hoyTexto} ${temporada} ${flojos} ${agenda}${deseo ? `\nEl equipo pide, en sus palabras: «${deseo}». Tómalo en cuenta.` : ''}
No la hagamos solos: al menos una de las tres se hace con un aliado que pone su público y su nombre (un chef de otro restaurante que cocina con el nuestro, un hotel cuyos conserjes la venden, una marca o un productor, un festival de la ciudad, creadores invitados), y cada una dice con quién (aliados) y cómo se da a conocer (difusion). Los pasos de la difusión se escriben en semanas antes de la experiencia, no con fechas: de ahí la página saca el día para empezar. Si desde hoy ya no da tiempo para el paso más anticipado, que el plan empiece por lo que sí da tiempo. Así se difunde aquí: ${PRINCIPIOS} Aliados posibles que ya conocemos o que existen: hoteles ${HOTELES_ALIADOS}; restaurantes con los que ya hay trato (Quince, Francisca); los productores de la cocina (La Factoría, El Rebaño, Rancho Las Glorias, Champiñones San Miguel, Café Tal); Contemplo, las proyecciones de la capilla; el San Miguel Writers' Conference (febrero) y el Festival Internacional de Jazz y Blues (noviembre); agencias como Traveliz y la red Virtuoso. Ninguno está acordado: proponlos como candidatos.
Responde con la herramienta proponer_experiencias.

${CASA}`;
  const r = await claude(env, texto, { modelo: 'claude-opus-5-5', max: 12000, herramienta: PROPUESTA, fetcher });
  if (r.error) return r;
  const lista = Array.isArray(r.datos && r.datos.ideas) ? r.datos.ideas : [];
  if (!lista.length) return { error: 'Claude no propuso nada. Intenta de nuevo.' };
  return { ok: true, mes: m, ideas: lista.slice(0, 3).map((x) => ideaDe(x, m)) };
}

/** A proposal as the page shows it and as it is kept: the fields of a program plus its estimate. */
function ideaDe(x, m) {
  const dia = [0, 3, 4, 5, 6].includes(Number(x.dia_semana)) && x.dia_semana !== null && x.dia_semana !== '' ? Number(x.dia_semana) : null;
  const e = estimar({ cupo: entero(x.cupo) || 0, ses: entero(x.sesiones) || 1, ll: Math.min(0.95, Math.max(0.1, Number(x.llenado) || 0.6)), pp: entero(x.precio) || 0 });
  return { titulo: limpio(x.titulo, 120).trim(), gancho: limpio(x.gancho, 300).trim(), idea: limpio(x.experiencia ?? x.idea, 1200).trim(), formato: limpio(x.formato, 300).trim(),
    objetivos: objetivosDe(x.objetivos), diaSemana: dia, cupo: entero(x.cupo), sesiones: entero(x.sesiones), llenado: Number(x.llenado) || null, precio: entero(x.precio),
    presupuesto: entero(x.presupuesto), producto: limpio(x.producto, 80).trim(), medir: limpio(x.medir, 300).trim(), mes: m, estimado: e,
    aliados: limpio(x.aliados, 800).trim(), difusion: pasos(x.difusion).map((p) => p.slice(0, 400)),
    recursos: leerRecursos((Array.isArray(x.recursos) ? x.recursos : []).map((r) => (r && r.tipo ? { t: r.tipo, d: r.detalle } : r))), esfuerzo: leerEsfuerzo(x.esfuerzo) };
}

/** Keep the proposals the team picked as ideas of their month (estado idea), each once. */
export async function guardarIdeas(env, { mes, ideas }, hoy, quien, ahora) {
  const m = esMes(mes) ? mes : hoy.slice(0, 7);
  if (m < hoy.slice(0, 7)) return { error: 'Ese mes ya pasó.' };
  const lista = (Array.isArray(ideas) ? ideas : []).slice(0, 6).map((x) => ideaDe({ ...x, experiencia: x.idea ?? x.experiencia, dia_semana: x.diaSemana ?? x.dia_semana }, m)).filter((x) => x.titulo);
  if (!lista.length) return { error: 'Elige al menos una idea.' };
  const ids = [];
  for (const [i, x] of lista.entries()) {
    const g = await guardarPrograma(env, { titulo: x.titulo, gancho: x.gancho, idea: x.idea, formato: x.formato, objetivos: x.objetivos, tipo: 'promocion', estado: 'idea',
      desde: mayor(`${m}-01`, hoy), hasta: finDe(m), cuando: '', dia_semana: x.diaSemana, producto: x.producto, medir: x.medir, precio: x.precio, presupuesto: x.presupuesto,
      meta_personas: x.estimado.personas, meta_pesos: x.estimado.pesos, estimado: x.estimado, origen: `claude:${m}:${ahora}:${i}:${x.titulo.slice(0, 60)}`, responsable: '',
      aliados: x.aliados, difusion: x.difusion, recursos: x.recursos, esfuerzo: x.esfuerzo }, quien, ahora);
    if (g.ok) ids.push(g.id);
  }
  return ids.length ? { ok: true, ids } : { error: 'No se pudieron guardar las ideas.' };
}

/** Every /api/programa* route. Returns { status?, cuerpo } or null when the route is not one of these. */
export async function api(env, { metodo, ruta, url, cuerpo = {}, yo = {}, hoy, ahora, fetcher = fetch }) {
  const dinero = !!yo.ventas, precios = yo.rol !== 'Anfitrión', quien = yo.nombre || yo.email || '';
  if (metodo === 'GET' && ruta === '/programas') return { cuerpo: await programas(env, hoy, { mes: url?.searchParams?.get('m'), dinero, precios }) };
  if (metodo === 'GET' && ruta === '/programas/anio') return { cuerpo: await programasAnio(env, hoy, { dinero, precios }) };
  if (metodo === 'GET' && ruta === '/programa/dia') {
    const f = String(url?.searchParams?.get('f') || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f)) return { status: 400, cuerpo: { error: 'Falta la fecha.' } };
    return { cuerpo: await diaPrograma(env.GROWTH, f) };
  }
  if (metodo !== 'POST' || !/^\/programa(\/|$)/.test(ruta)) return null;
  if (!precios) return { status: 403, cuerpo: { error: 'Tu cuenta no cambia programas' } };
  const b = cuerpo || {}, res = (r, malo = 400) => (r.ok ? { cuerpo: r } : { status: malo, cuerpo: { error: r.error } });
  if (ruta === '/programa') {
    let d = { ...b };
    if (b.sugerencia) { const mes = esMes(b.mes) ? b.mes : hoy.slice(0, 7), x = delMes(mes, hoy).find((s) => s.clave === b.sugerencia);
      if (!x) return { status: 404, cuerpo: { error: 'Esa experiencia ya no está en las ideas del mes.' } }; d = desdeExperiencia(x, mes, hoy);
      const t = (await textosIdeas(env.DB, mes)).get(x.clave) || {}; d = { ...d, brief: t.brief || '', prompt_imagen: t.imagen || '', brief_cocina: t.cocina || '' }; }
    else if (!dinero) { delete d.meta_pesos; delete d.presupuesto; }                   // money is the owners' to set
    if (b.estado === 'descartado') return { status: 400, cuerpo: { error: 'Para quitarlo, usa Descartar.' } };
    return res(await guardarPrograma(env, d, quien, ahora));
  }
  if (ruta === '/programa/evento') return res(await guardarEvento(env.DB, b, quien, ahora));
  if (ruta === '/programa/evento/quitar') return res(await quitarEvento(env.DB, b.id));
  if (ruta === '/programa/estado') return res(await cambiarEstado(env, b.id, String(b.estado || ''), hoy, quien, ahora));
  if (ruta === '/programa/descartar') return res(await descartar(env, b, hoy, quien, ahora));
  if (ruta === '/programa/paso') return res(await marcarPaso(env, b, hoy, quien, ahora));
  if (ruta === '/programa/capacidad') { try { return res(await revisarCapacidad(env, hoy, quien, ahora, (e, p, o) => claude(e, p, { ...o, fetcher })), 502); } catch (e) { return { status: 502, cuerpo: { error: `No se pudo: ${String(e.message || e).slice(0, 80)}` } }; } }
  if (ruta === '/programa/asset') return res(await marcarAsset(env, b, hoy, ahora));
  try {
    if (ruta === '/programa/escribir') return res(b.que === 'asset' ? await escribirAsset(env, b, hoy, ahora, fetcher) : b.sugerencia ? await escribirIdea(env, b, hoy, ahora, fetcher) : await escribir(env, b.id, String(b.que || ''), ahora, fetcher), 502);
    if (ruta === '/programa/proponer') {
      const r = await proponer(env, b, hoy, ahora, fetcher);
      // pesos are the owners': the others see people, price and how it is measured
      if (r.ok && !dinero) r.ideas = r.ideas.map(({ presupuesto, ...x }) => ({ ...x, estimado: { personas: x.estimado.personas, razon: x.estimado.razon } }));
      return res(r, 502);
    }
    if (ruta === '/programa/ideas') {
      const ideas = (Array.isArray(b.ideas) ? b.ideas : []).map((x) => (dinero ? x : { ...x, presupuesto: null }));
      return res(await guardarIdeas(env, { mes: b.mes, ideas }, hoy, quien, ahora));
    }
  } catch (e) { return { status: 502, cuerpo: { error: `No se pudo: ${String(e.message || e).slice(0, 80)}` } }; }
  return null;
}
