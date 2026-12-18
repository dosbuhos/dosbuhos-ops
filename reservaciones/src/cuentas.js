// Parrot's checks matched to OpenTable's visits. OpenTable and Parrot are not connected, but both use the same table
// names (PIR3, M1, ARC2…), so a dine-in check belongs to the visit seated at that table shortly before it was opened.
// That gives what neither system has alone: spend per person by how the guest booked, the walk-ins the host did not
// log (checks with no visit), head counts that disagree, and the guests who spend the most.
import { rango } from './fechas.js';
import { nombrePropio } from './texto.js';
import { comensalesSql } from './comensales.js';

const MIN = 60_000;
/** A check is opened from a little before the guests sit (the bar, an aperitif) until well into the meal. */
export const ANTES_MS = 30 * MIN;
export const SIN_FIN_MS = 150 * MIN;                         // a visit with no finish time is taken to last this long
const DESPUES_DEL_FIN_MS = 10 * MIN;
const CASTIGO_PERSONAS_MS = 20 * MIN;                        // a different head count makes a candidate look 20 minutes farther

const todos = (db, sql, ...b) => db.prepare(sql).bind(...b).all().then((r) => r.results || []);
const n = (v) => Number(v) || 0;
export const mesasDe = (t) => String(t || '').toUpperCase().split(/\s*[+,]\s*/).map((x) => x.trim()).filter(Boolean);

/**
 * visitas: [{ id, fecha, mesas: ['PIR3'], inicio, fin, personas }]   (inicio: seated, or the booked time)
 * cuentas: [{ id, fecha, mesa, abierta, neto, total, comensales }]
 * Returns { porVisita: Map(id -> { neto, total, cuentas, comensales, ids }), sueltas: [cuenta] } (ids: the checks). Each check goes to one visit
 * (the closest in time, same head count preferred); a visit may get several checks (split bills).
 */
export function ligar(visitas, cuentas) {
  const porMesa = new Map();
  for (const v of visitas) for (const m of v.mesas) { const k = `${v.fecha}|${m}`; if (!porMesa.has(k)) porMesa.set(k, []); porMesa.get(k).push(v); }
  const porVisita = new Map(), sueltas = [];
  for (const c of cuentas) {
    let mejor = null, puntos = Infinity;
    for (const v of porMesa.get(`${c.fecha}|${String(c.mesa || '').toUpperCase()}`) || []) {
      if (v.inicio == null) continue;
      const fin = (v.fin ?? v.inicio + SIN_FIN_MS) + DESPUES_DEL_FIN_MS;
      if (c.abierta < v.inicio - ANTES_MS || c.abierta > fin) continue;
      const p = Math.abs(c.abierta - (v.inicio + 10 * MIN)) + (v.personas && c.comensales && v.personas !== c.comensales ? CASTIGO_PERSONAS_MS : 0);
      if (p < puntos) { puntos = p; mejor = v; }
    }
    if (!mejor) { sueltas.push(c); continue; }
    const a = porVisita.get(mejor.id) || { neto: 0, total: 0, cuentas: 0, comensales: 0, ids: [] };
    a.neto += c.neto; a.total += c.total; a.cuentas++; a.comensales += c.comensales || 0; a.ids.push(c.id);
    porVisita.set(mejor.id, a);
  }
  return { porVisita, sueltas };
}

const VISITAS = `SELECT confirmation_id AS id, service_date AS fecha, table_name AS mesa, COALESCE(seated_at, scheduled_at) AS inicio, done_at AS fin, party_size AS personas,
    origin AS origen, booking_source AS fuente, status AS estado FROM ot_reservations WHERE status NOT IN ('cancelled', 'no_show') AND service_date`;
const CUENTAS = `SELECT uuid AS id, local_date AS fecha, table_name AS mesa, created_at AS abierta, total_minor - taxes_minor AS neto, total_minor AS total, ${comensalesSql()} AS comensales, status AS estado
    FROM pos_orders WHERE order_type = 'DINE_IN' AND status <> 'VOIDED' AND local_date`;
function ligadas(vis, ctas) {
  const visitas = vis.map((v) => ({ ...v, mesas: mesasDe(v.mesa), inicio: v.inicio == null ? null : n(v.inicio), fin: v.fin == null ? null : n(v.fin), personas: v.personas == null ? null : n(v.personas) }));
  const cuentas = ctas.map((c) => ({ ...c, abierta: n(c.abierta), neto: n(c.neto), total: n(c.total), comensales: c.comensales == null ? null : n(c.comensales) }));
  return { visitas, cuentas, ...ligar(visitas, cuentas) };
}

/**
 * Who has arrived by Parrot (Eric, 18 Dec 2026: OpenTable tells Pulso a table was seated only when it is closed, so a
 * seated party showed "Sin marcar" and the host was told to call them; "is the Parrot sync good enough so that we know
 * when the table's check is opened? That seems like the best route"). A booking not marked arrived or seated gets the
 * time its check was opened: the check already tied to it at its table, or else a check of that day nobody's visit
 * took, opened from 45 minutes before its time to two hours after, for its head count (one more or less), at any table
 * (the host may have moved it), the closest in time. Returns Map(booking id -> { abierta, mesa, pagada }): pagada when
 * every check of it is paid (FINISHED), the guests have left then.
 */
export function llegadasParrot(L, reservas) {
  const out = new Map(); if (!L) return out;
  const porId = new Map(L.cuentas.map((c) => [c.id, c])), libres = L.sueltas.filter((c) => c.comensales != null);
  const pendientes = reservas.filter((r) => ['created', 'confirmed'].includes(r.status) && r.arrived_at == null && r.seated_at == null && r.scheduled_at != null && r.origin !== 'walk-in');
  for (const r of pendientes) {
    const a = L.porVisita.get(r.confirmation_id); if (!a) continue;
    const cs = a.ids.map((id) => porId.get(id)).filter(Boolean).sort((x, y) => x.abierta - y.abierta);
    if (cs.length) out.set(r.confirmation_id, { abierta: cs[0].abierta, mesa: cs[0].mesa || null, pagada: cs.every((c) => c.estado === 'FINISHED') });
  }
  const usadas = new Set();
  for (const r of pendientes.filter((x) => !out.has(x.confirmation_id)).sort((x, y) => x.scheduled_at - y.scheduled_at)) {
    const t = Number(r.scheduled_at), p = Number(r.party_size) || 0;
    const c = libres.filter((c) => !usadas.has(c.id) && c.fecha === r.service_date && c.abierta >= t - 45 * MIN && c.abierta <= t + 120 * MIN && Math.abs(c.comensales - p) <= 1)
      .sort((x, y) => Math.abs(x.abierta - t) - Math.abs(y.abierta - t))[0];
    if (c) { usadas.add(c.id); out.set(r.confirmation_id, { abierta: c.abierta, mesa: c.mesa || null, pagada: c.estado === 'FINISHED' }); }
  }
  return out;
}

/** The visits and dine-in checks of some dates, matched. Visits carry their booking source and origin. */
export async function cuentasLigadas(db, desde, hasta) {
  const [vis, ctas] = await Promise.all([todos(db, `${VISITAS} BETWEEN ? AND ?`, desde, hasta), todos(db, `${CUENTAS} BETWEEN ? AND ?`, desde, hasta)]);
  return ligadas(vis, ctas);
}

/** The same for scattered dates (a guest's earlier visits). Every visit and check of each date takes part, as a check
 *  goes to whichever visit at its table fits it best. D1 takes up to 100 bound values: dates go 80 at a time. */
export async function cuentasDeFechas(db, fechas) {
  const vis = [], ctas = [], lista = [...new Set(fechas)].sort();
  for (let i = 0; i < lista.length; i += 80) {
    const p = lista.slice(i, i + 80), q = p.map(() => '?').join(',');
    const [v, c] = await Promise.all([todos(db, `${VISITAS} IN (${q})`, ...p), todos(db, `${CUENTAS} IN (${q})`, ...p)]);
    vis.push(...v); ctas.push(...c);
  }
  return ligadas(vis, ctas);
}

// ---------- What the Ventas screen shows from it ----------
export const CANALES = [
  { id: 'red', nombre: 'Red de OpenTable', nota: 'opentable.com o la app; se paga por persona sentada' },
  { id: 'web', nombre: 'Su sitio web', nota: 'Liga de dosbuhos.com; gratis' },
  { id: 'enlinea', nombre: 'En línea, sin clasificar', nota: 'Todavía sin la importación de Guest Center' },
  { id: 'telefono', nombre: 'Teléfono o en persona', nota: 'Capturada por el equipo' },
  { id: 'bonnie', nombre: 'Asistente telefónico', nota: 'Reservada por Bonnie' },
  { id: 'walkin', nombre: 'Sin reservación', nota: 'Registrada en Guest Center' },
];
export const canalDe = (v) => (v.fuente && CANALES.some((c) => c.id === v.fuente) ? v.fuente : v.origen === 'walk-in' ? 'walkin' : v.origen === 'phone' ? 'telefono' : 'enlinea');

/** OpenTable's price per seated guest from its network (MX$12 on the November 2026 invoice). */
export const PRECIO_RED_MINOR = 1200;

/**
 * Spend per person by how the guests booked, for a period. Only visits that got a check count (a tour with no check
 * would pull the average down); checks with no visit are their own row: the walk-ins nobody logged.
 */
export function porCanal(L) {
  const filas = new Map(CANALES.map((c) => [c.id, { ...c, visitas: 0, personas: 0, neto: 0 }]));
  for (const v of L.visitas) {
    const a = L.porVisita.get(v.id); if (!a) continue;
    const f = filas.get(canalDe(v)); f.visitas++; f.personas += v.personas || a.comensales || 0; f.neto += a.neto;
  }
  const out = [...filas.values()].filter((f) => f.visitas > 0).map((f) => ({ ...f, porPersona: f.personas ? Math.round(f.neto / f.personas) : null }));
  const s = L.sueltas.reduce((a, c) => ({ cuentas: a.cuentas + 1, personas: a.personas + (c.comensales || 0), neto: a.neto + c.neto }), { cuentas: 0, personas: 0, neto: 0 });
  return { canales: out, sinVisita: { ...s, porPersona: s.personas ? Math.round(s.neto / s.personas) : null } };
}

/** Seated guests by source in a period: what OpenTable bills (its network) against what is free (the website). */
export function cobroRed(L) {
  const sentadas = L.visitas.filter((v) => v.estado === 'completed' && v.origen !== 'walk-in');
  const de = (id) => sentadas.filter((v) => canalDe(v) === id).reduce((a, v) => ({ visitas: a.visitas + 1, personas: a.personas + (v.personas || 0) }), { visitas: 0, personas: 0 });
  const red = de('red');
  return { red: { ...red, costo: red.personas * PRECIO_RED_MINOR }, web: de('web'), sinClasificar: de('enlinea') };
}

/** Matched visits whose head count differs by two or more between OpenTable and Parrot. */
export function diferenciasPersonas(L) {
  const out = [];
  for (const v of L.visitas) { const a = L.porVisita.get(v.id); if (a && v.personas && a.comensales && Math.abs(v.personas - a.comensales) >= 2) out.push({ id: v.id, fecha: v.fecha, mesa: v.mesa, opentable: v.personas, parrot: a.comensales }); }
  return out.sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
}

/** Per day: the checks with no visit (walk-ins the host did not log), for the manifest. */
export function sueltasPorDia(L, desde, hasta) {
  const out = new Map(rango(desde, hasta).map((d) => [d, { cuentas: 0, personas: 0, neto: 0 }]));
  for (const c of L.sueltas) { const d = out.get(c.fecha); if (d) { d.cuentas++; d.personas += c.comensales || 0; d.neto += c.neto; } }
  return out;
}

/** People who are not guests in this ranking (former consultant, house bookings under her name). Matched by name,
 *  accents and case ignored (Eric, 10 Dec 2026). */
const NO_SON_CLIENTES = ['maureen qualia'];
const sinAcentos = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** The guests who spent the most in the last days, from the checks matched to their visits. Guests are recognised by
 *  phone or email across visits. */
export async function mejoresClientes(env, L, cuantos = 10) {
  const ids = L.visitas.filter((v) => L.porVisita.has(v.id) && v.origen !== 'walk-in').map((v) => v.id);
  const g = new Map();
  for (let i = 0; i < ids.length; i += 80) {
    const p = ids.slice(i, i + 80);
    for (const x of await todos(env.DB, `SELECT confirmation_id, first_name, last_name, email, phone FROM guests WHERE confirmation_id IN (${p.map(() => '?').join(',')})`, ...p)) g.set(x.confirmation_id, x);
  }
  const clave = (h) => { const t = String(h.phone || '').replace(/\D/g, ''); return t.length >= 8 ? `t${t.slice(-10)}` : h.email ? `c${String(h.email).trim().toLowerCase()}` : `n${h.confirmation_id}`; };
  const quien = new Map();
  for (const v of L.visitas) {
    const a = L.porVisita.get(v.id), h = g.get(v.id); if (!a || !h) continue;
    const k = clave(h), q = quien.get(k) || { nombre: '', visitas: 0, personas: 0, neto: 0, ultima: '', id: v.id };
    const nombre = nombrePropio(`${h.first_name || ''} ${h.last_name || ''}`);
    if (nombre && (!q.nombre || v.fecha >= q.ultima)) q.nombre = nombre;
    q.visitas++; q.personas += v.personas || 0; q.neto += a.neto; if (v.fecha >= q.ultima) { q.ultima = v.fecha; q.id = v.id; }
    quien.set(k, q);
  }
  return [...quien.values()].filter((q) => q.nombre && !NO_SON_CLIENTES.includes(sinAcentos(q.nombre))).sort((a, b) => b.neto - a.neto).slice(0, cuantos);
}
