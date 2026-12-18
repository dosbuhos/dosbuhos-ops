// The week's reservations, day by day: the manifest. Reservations come from the growth database (ot_reservations, read
// only), the guests from this app's own database, prepaid experiences from Stripe as an estimate, the weather from
// Open-Meteo, and each day carries its Parrot numbers side by side.
import { horaLocal, sumarDias, rango, diaSemana, OFFSET_S } from './fechas.js';
import { casar, preciosPorPersona, nombreExperiencia } from './experiencias.js';
import { ventasDeLaSemana, diasAbiertos } from './ventas.js';
import { estadoSync } from './huespedes.js';
import { nombrePropio, notaLimpia } from './texto.js';
import { clima } from './clima.js';
import { cuentasLigadas, sueltasPorDia, llegadasParrot } from './cuentas.js';
import { perfiles } from './perfiles.js';
import { pronostico, vinieron as quienesVinieron, normales } from './pronostico.js';
import { premiosAnticipados, premioDe } from './anticipadas.js';

/** First day with complete reservations: the Klaviyo feed started on 22 Nov 2026, and the Guest Center imports
 *  (scripts/importar-guestcenter.mjs, 24 Nov to 14 Dec) filled in every booking, walk-in and guest from here on, future
 *  ones included; since 14 Dec Klaviyo's Reservation records bring them all. So the days ahead are not short, and
 *  repeat-guest history reaches back to this day. */
export const FEED_DESDE = '2026-09-02';
/** Nearly every booking is made within a few weeks of the visit; after this many days the warning stops. */
const AVISO_DIAS = 60;

const todos = (db, sql, ...b) => db.prepare(sql).bind(...b).all().then((r) => r.results || []);
const FINALES = ['completed', 'cancelled', 'no_show'];

let precios = { at: 0, mapa: null };
async function preciosConocidos(db, hoy, ahora) {
  if (precios.mapa && ahora - precios.at < 600_000) return precios.mapa;
  const desde = sumarDias(hoy, -180);
  const pares = await todos(db, `WITH r AS (
      SELECT service_date AS d, strftime('%H:%M', scheduled_at / 1000 - ${OFFSET_S}, 'unixepoch') AS t, COUNT(*) AS n, MAX(party_size) AS personas
      FROM ot_reservations WHERE status <> 'cancelled' AND origin <> 'walk-in' AND scheduled_at IS NOT NULL AND service_date >= ? GROUP BY d, t
    ), c AS (
      SELECT service_date AS d, service_time AS t, COUNT(*) AS n, MAX(experience_id) AS e, MAX(amount_minor) AS monto
      FROM stripe_payments WHERE source = 'opentable' AND status = 'succeeded' AND refunded_minor = 0 AND service_time IS NOT NULL AND service_date >= ? GROUP BY d, t
    )
    SELECT c.e AS experiencia, c.monto AS monto, r.personas AS personas FROM c JOIN r ON r.d = c.d AND r.t = c.t WHERE c.n = 1 AND r.n = 1 AND r.personas > 0 AND c.e <> ''`, desde, desde);
  precios = { at: ahora, mapa: preciosPorPersona(pares) };
  return precios.mapa;
}
export function olvidar() { precios = { at: 0, mapa: null }; }

/** Phones compare on their last ten digits, so +52 415 … and 415 … are the same guest. */
const telClave = (t) => { const d = String(t || '').replace(/\D/g, ''); return d.length >= 8 ? d.slice(-10) : ''; };
const correoClave = (c) => String(c || '').trim().toLowerCase();
const enPartes = async (lista, n, fn) => { const out = []; for (let i = 0; i < lista.length; i += n) out.push(...(await fn(lista.slice(i, i + n)))); return out; };

/**
 * Earlier visits of this week's guests, matched by email or phone across the guests kept here (the feed starts on
 * FEED_DESDE, so history is short at first). Returns Map(confirmation_id -> { visitas, faltas, ultima, previas }),
 * previas being the earlier bookings that came or did not show, most recent first: { id, fecha, estado, personas, mesa }.
 */
async function historial(env, reservas, huespedes) {
  const correos = [...new Set([...huespedes.values()].map((h) => correoClave(h.email)).filter(Boolean))];
  const tels = [...new Set([...huespedes.values()].map((h) => telClave(h.phone)).filter(Boolean))];
  const out = new Map();
  if (!correos.length && !tels.length) return out;
  const otros = [
    ...(await enPartes(correos, 80, (p) => todos(env.DB, `SELECT confirmation_id, email, phone FROM guests WHERE lower(email) IN (${p.map(() => '?').join(',')})`, ...p))),
    ...(await enPartes(tels, 80, (p) => todos(env.DB, `SELECT confirmation_id, email, phone FROM guests WHERE substr(replace(replace(replace(replace(phone, ' ', ''), '-', ''), '+', ''), '.', ''), -10) IN (${p.map(() => '?').join(',')})`, ...p))),
  ];
  const ids = [...new Set(otros.map((o) => o.confirmation_id))];
  const estados = new Map((await enPartes(ids, 80, (p) => todos(env.GROWTH, `SELECT confirmation_id, status, service_date, party_size, table_name FROM ot_reservations WHERE confirmation_id IN (${p.map(() => '?').join(',')})`, ...p))).map((r) => [r.confirmation_id, r]));
  for (const r of reservas) {
    const h = huespedes.get(r.confirmation_id); if (!h) continue;
    const ce = correoClave(h.email), ct = telClave(h.phone), vistos = new Set(), previas = [];
    let visitas = 0, faltas = 0, ultima = null;
    for (const o of otros) {
      if (o.confirmation_id === r.confirmation_id || vistos.has(o.confirmation_id)) continue;
      if (!((ce && correoClave(o.email) === ce) || (ct && telClave(o.phone) === ct))) continue;
      vistos.add(o.confirmation_id);
      const e = estados.get(o.confirmation_id); if (!e || !(e.service_date < r.service_date)) continue;
      if (e.status === 'completed') { visitas++; if (!ultima || e.service_date > ultima) ultima = e.service_date; }
      else if (e.status === 'no_show') faltas++;
      else continue;
      previas.push({ id: o.confirmation_id, fecha: e.service_date, estado: e.status, personas: e.party_size ?? null, mesa: e.table_name || null });
    }
    previas.sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0));
    if (visitas || faltas) out.set(r.confirmation_id, { visitas, faltas, ultima, previas });
  }
  return out;
}

/** A visit's matched checks as the page shows them (without Parrot's check ids). */
const cuentaDe = (a) => (a ? { neto: a.neto, total: a.total, cuentas: a.cuentas, comensales: a.comensales } : null);
/** A booking's history for the page: the counts, and the last `max` earlier bookings, each with what it spent when
 *  Parrot has its check. */
function historialDe(h, consumo, max) {
  if (!h) return null;
  const neto = consumo ? consumo.porVisita : new Map();
  return { visitas: h.visitas, faltas: h.faltas, ultima: h.ultima,
    antes: h.previas.slice(0, max).map((v) => ({ fecha: v.fecha, personas: v.personas, mesa: v.mesa, estado: v.estado, ...(neto.has(v.id) ? { neto: neto.get(v.id) } : {}) })) };
}

/** Groups of this size or more, booked beyond the week on screen, get one notice when nobody can call them. */
const GRUPO = 6;
const GRUPOS_DIAS = 60;
/**
 * Groups booked after `hasta` (up to GRUPOS_DIAS ahead) that are still unconfirmed and have no phone on file: the page
 * lists them once under "Por resolver" while there is time to find the number. The week on screen flags its own.
 */
export async function gruposSinTelefono(env, hasta, hoy) {
  const filas = await todos(env.GROWTH, `SELECT confirmation_id, service_date, scheduled_at, party_size FROM ot_reservations
    WHERE service_date > ? AND service_date <= ? AND status = 'created' AND IFNULL(origin, '') <> 'walk-in' AND party_size >= ? ORDER BY scheduled_at, confirmation_id`, hasta, sumarDias(hoy, GRUPOS_DIAS), GRUPO);
  if (!filas.length) return [];
  const hs = await huespedesDe(env.DB, filas.map((r) => r.confirmation_id));
  const out = [];
  // Only once the guest's data has arrived: a booking read a minute ago is not "without a phone" yet.
  for (const r of filas) {
    const h = hs.get(r.confirmation_id); if (!h || telClave(h.phone)) continue;
    const nombre = nombrePropio(`${h.first_name || ''} ${h.last_name || ''}`) || null;
    // One group with two bookings that day (the visit, then lunch) is one group to call: the larger count stands.
    const misma = nombre && out.find((x) => x.fecha === r.service_date && x.nombre === nombre);
    if (misma) { misma.personas = Math.max(misma.personas || 0, r.party_size || 0); continue; }
    out.push({ id: r.confirmation_id, fecha: r.service_date, hora: r.scheduled_at === null ? null : horaLocal(r.scheduled_at), personas: r.party_size, nombre, correo: !!correoClave(h.email) });
  }
  return out;
}

async function huespedesDe(db, ids) {
  const out = new Map();
  for (let i = 0; i < ids.length; i += 80) {
    const parte = ids.slice(i, i + 80);
    for (const g of await todos(db, `SELECT confirmation_id, first_name, last_name, email, phone, notes, occasion, request FROM guests WHERE confirmation_id IN (${parte.map(() => '?').join(',')})`, ...parte)) out.set(g.confirmation_id, g);
  }
  return out;
}

// Which bookings are tour visitors, the same rule as the page's tipoReserva (public/app.js): a picnic first, then a
// tour by its experience or a REC table. The month view, without experiences, goes by table alone (pronostico.js).
const esVisita = (r) => { const e = String(r.experiencia?.nombre || '').toLowerCase(), m = String(r.mesa || '').toUpperCase();
  return !(/picnic/.test(e) || /^PIC/.test(m)) && (/visita|recorrido|tour/.test(e) || /^REC/.test(m)); };
/** Who came on a day of the week, split with the same booking kinds the day's card shows. */
function repartir(v, lista, pasado) {
  if (!v) return null;
  const llegaron = lista.filter((r) => r.estado !== 'cancelled' && r.estado !== 'no_show' && (pasado || r.estado === 'completed' || r.llego || r.sentado));
  const suma = (rs) => rs.reduce((a, r) => a + (r.personas || 0), 0), con = suma(llegaron), vis = suma(llegaron.filter(esVisita));
  const sinRest = Math.max(0, v.mesas - (con - vis)), sinTours = Math.max(0, v.tours - vis);
  return { ...v, total: con + sinRest + sinTours, conReserva: con, sinRest, sinTours };
}

/** yo: { ventas: boolean }. desde: the Monday of the week. */
/** A month at a glance for the date picker: guests booked each day (walk-ins, cancellations and no-shows left out, as
 *  in the week's count) and whether the restaurant opens that day (a weekday with sales most weeks, or anything booked). */
export async function calendario(env, mes, hoy, ahora = Date.now()) {
  const [y, m] = mes.split('-').map(Number), desde = `${mes}-01`, hasta = `${mes}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0')}`;
  const [filas, abiertos, vino] = await Promise.all([
    todos(env.GROWTH, `SELECT service_date AS f, SUM(COALESCE(party_size, 0)) AS p, COUNT(*) AS n FROM ot_reservations
      WHERE service_date BETWEEN ? AND ? AND status NOT IN ('cancelled', 'no_show') AND IFNULL(origin, '') <> 'walk-in' GROUP BY service_date`, desde, hasta),
    diasAbiertos(env.GROWTH, hoy, ahora),
    quienesVinieron(env.GROWTH, desde, sumarDias(hoy, -1), hoy).catch(() => new Map())]);
  const por = new Map(filas.map((x) => [x.f, x]));
  // Days already served show everyone who came (Parrot); the days ahead, what is booked.
  return { mes, hoy, dias: rango(desde, hasta).map((f) => {
    const v = vino.get(f);
    return { fecha: f, personas: v ? v.total : por.get(f)?.p || 0, reservas: por.get(f)?.n || 0, ...(v ? { vinieron: v } : {}), abierto: abiertos.has(diaSemana(f)) || por.has(f) || !!v };
  }) };
}

export async function semana(env, yo, desde, hoy, ahora = Date.now()) {
  const g = env.GROWTH, hasta = sumarDias(desde, 6);
  const [todasLasFilas, cargos, mapaPrecios, abiertos, ventas, frescura, sync, tiempo, ligadas, vinieron, usual] = await Promise.all([
    todos(g, `SELECT confirmation_id, created_at, scheduled_at, service_date, party_size, origin, status, table_name, arrived_at, seated_at, done_at, pos_total_minor
      FROM ot_reservations WHERE service_date BETWEEN ? AND ? ORDER BY scheduled_at, confirmation_id`, desde, hasta),
    todos(g, `SELECT id, created_at, service_date, service_time, amount_minor - refunded_minor AS monto, experience_id, card_country FROM stripe_payments
      WHERE source = 'opentable' AND status = 'succeeded' AND amount_minor > refunded_minor AND service_time IS NOT NULL AND service_date BETWEEN ? AND ?`, desde, hasta),
    preciosConocidos(g, hoy, ahora),
    diasAbiertos(g, hoy, ahora),
    yo.ventas ? ventasDeLaSemana(g, desde, hasta, hoy, ahora) : null,
    // Reservations are as fresh as growth's last good read of Klaviyo (a quiet hour changes no row); until one is on
    // record, the newest row stands in.
    g.prepare("SELECT COALESCE((SELECT last_success_at FROM connections WHERE id = 'conn_klaviyo'), (SELECT MAX(updated_at) FROM ot_reservations)) AS reservas, (SELECT MAX(fetched_at) FROM pos_orders) AS ventas").first(),
    estadoSync(env.DB),
    clima(ahora),
    // Checks matched to visits by table and time: each visit's spend, which everyone sees (Eric, 17 Dec 2026). The
    // checks nobody's visit took are house sales: only those who see Ventas get them (sinRegistro below).
    cuentasLigadas(g, desde, hasta).catch((e) => { console.log('cuentas', String(e)); return null; }),
    // Who came, by Parrot: people at restaurant tables and tour tickets (counts of people, not money: everyone sees them).
    quienesVinieron(g, desde, hasta, hoy).catch((e) => { console.log('vinieron', String(e)); return new Map(); }),
    // A usual day of each weekday (three months of those counts), for "más que un día normal" on the new pages.
    normales(g, hoy).catch((e) => { console.log('normales', String(e)); return new Map(); }),
  ]);
  const sueltas = ligadas && yo.ventas ? sueltasPorDia(ligadas, desde, hasta) : null;
  // Walk-ins (origin walk-in, as the hosts log them in OpenTable) are counted per day, never listed as reservations.
  // One has a guest row only when the host typed a phone or a note for it; with a phone or email it counts as contact
  // captured.
  const vivasTodas = todasLasFilas.filter((r) => r.status !== 'cancelled');
  const huespedes = await huespedesDe(env.DB, vivasTodas.map((r) => r.confirmation_id));
  const alcanzable = (id) => { const h = huespedes.get(id); return !!h && !!(telClave(h.phone) || correoClave(h.email)); };
  const sinReservar = new Map(), contacto = new Map();
  for (const r of vivasTodas) {
    if (r.origin === 'walk-in') { const w = sinReservar.get(r.service_date) || { visitas: 0, personas: 0, mesas: [] }; w.visitas++; w.personas += r.party_size || 0;
      w.mesas.push({ mesa: r.table_name || null, inicio: r.seated_at ?? r.scheduled_at, fin: r.done_at, personas: r.party_size }); sinReservar.set(r.service_date, w); }   // the timeline draws them
    // Contact captured, for the tables the house takes itself: walk-ins and phone bookings (online ones always have it).
    if ((r.origin === 'walk-in' || r.origin === 'phone') && r.status !== 'no_show') {
      const c = contacto.get(r.service_date) || { walkin: [0, 0], telefono: [0, 0] }, k = r.origin === 'walk-in' ? 'walkin' : 'telefono';
      c[k][1]++; if (alcanzable(r.confirmation_id)) c[k][0]++; contacto.set(r.service_date, c);
    }
  }
  const reservas = todasLasFilas.filter((r) => r.origin !== 'walk-in');
  // The days ahead: booked, plus who usually still books and who usually walks in on that weekday, and the same weekday a year ago.
  const futuros = rango(desde, hasta).filter((f) => f >= hoy);
  const esperado = await pronostico(g, futuros, hoy, ahora).catch((e) => { console.log('pronostico', String(e)); return new Map(); });
  const antes = await historial(env, reservas, huespedes);
  // What returning guests spent, drank and ate before (src/perfiles.js): for everyone on the team.
  const consumo = await perfiles(g, antes, hoy).catch((e) => { console.log('perfiles', String(e)); return null; });
  const VISITAS_ANTES = 6;
  // Only the week that has today in it asks about the groups further ahead.
  const grupos = desde <= hoy && hoy <= hasta ? await gruposSinTelefono(env, hasta, hoy).catch((e) => { console.log('grupos', String(e)); return []; }) : [];
  const avisoHasta = sumarDias(FEED_DESDE, AVISO_DIAS);

  // Prepayments tied to their reservation by the moment it was booked: OpenTable charges the card in the same seconds
  // it creates the booking, so a charge made within PAGO_JUNTO of a reservation's creation is that reservation's. This
  // holds when the booking is later moved to another day or hour (Stripe keeps the original date and time), which the
  // hour-by-hour estimate below cannot see. Charges booked for other weeks are read too, for bookings moved into this one.
  const PAGO_JUNTO = 10 * 60 * 1000;
  const creadas = reservas.filter((r) => r.status !== 'cancelled' && r.created_at);
  const extra = creadas.length ? await todos(g, `SELECT id, created_at, service_date, service_time, amount_minor - refunded_minor AS monto, experience_id, card_country FROM stripe_payments
      WHERE source = 'opentable' AND status = 'succeeded' AND amount_minor > refunded_minor AND created_at BETWEEN ? AND ?`,
      Math.min(...creadas.map((r) => r.created_at)) - PAGO_JUNTO, Math.max(...creadas.map((r) => r.created_at)) + PAGO_JUNTO).catch(() => []) : [];
  const todosCargos = new Map([...cargos, ...extra].map((c) => [c.id, c]));
  const porCreacion = new Map(), cargoUsado = new Set();
  const pares = [];
  for (const r of creadas) for (const c of todosCargos.values()) {
    const d = Math.abs(Number(c.created_at) - r.created_at);
    if (c.created_at && d <= PAGO_JUNTO) pares.push({ r, c, d });
  }
  pares.sort((a, b) => a.d - b.d);
  for (const { r, c } of pares) {
    if (porCreacion.has(r.confirmation_id) || cargoUsado.has(c.id)) continue;
    porCreacion.set(r.confirmation_id, { cargos: 1, monto: Number(c.monto) || 0, experiencia: String(c.experience_id), seguridad: 'reserva', ...(c.card_country ? { pais: c.card_country } : {}) });
    cargoUsado.add(c.id);
  }
  const cargosRestantes = cargos.filter((c) => !cargoUsado.has(c.id));

  let sinHuesped = 0;
  const premios = await premiosAnticipados(env.DB, desde, hasta);
  const dias = rango(desde, hasta).map((fecha) => {
    const delDia = reservas.filter((r) => r.service_date === fecha);
    const filas = delDia.map((r) => ({ id: r.confirmation_id, hora: r.scheduled_at === null ? null : horaLocal(r.scheduled_at), personas: r.party_size, estado: r.status }));
    const { porReserva, sueltos } = casar(filas.filter((f) => !porCreacion.has(f.id)), cargosRestantes.filter((c) => c.service_date === fecha).map((c) => ({ id: c.id, hora: c.service_time, monto: Number(c.monto) || 0, experiencia: c.experience_id, pais: c.card_country || '' })), mapaPrecios);
    // a booking OpenTable has not marked seated whose check Parrot shows open: seated then, at that table (cuentas.js)
    const enParrot = fecha <= hoy ? llegadasParrot(ligadas, delDia) : new Map();
    const lista = delDia.map((r, i) => {
      const h = huespedes.get(r.confirmation_id), exp = porCreacion.get(r.confirmation_id) || porReserva.get(r.confirmation_id), pa = enParrot.get(r.confirmation_id);
      const nombre = h ? nombrePropio(`${h.first_name || ''} ${h.last_name || ''}`) : '';
      if (!h && r.status !== 'cancelled') sinHuesped++;
      return {
        id: r.confirmation_id, hora: filas[i].hora, personas: r.party_size, mesa: (pa && pa.mesa) || r.table_name || null, origen: r.origin || null, estado: r.status,
        reservada: r.created_at, llego: r.arrived_at, sentado: r.seated_at ?? (pa ? pa.abierta : null), salio: r.done_at, ...(pa ? { parrot: pa.pagada ? 'pagada' : 'abierta' } : {}),
        ...(ligadas ? { cuenta: cuentaDe(ligadas.porVisita.get(r.confirmation_id)) } : {}),
        huesped: h ? { nombre: nombre || null, telefono: h.phone || null, correo: h.email || null, ...(h.notes ? { nota: notaLimpia(h.notes) } : {}), ...(h.occasion ? { ocasion: notaLimpia(h.occasion) } : {}), ...(h.request ? { solicitud: notaLimpia(h.request) } : {}) } : null,
        experiencia: exp ? { nombre: nombreExperiencia(exp.experiencia), monto: exp.monto, seguridad: exp.seguridad, ...(exp.pais ? { pais: exp.pais } : {}) } : null,
        historial: historialDe(antes.get(r.confirmation_id), consumo, VISITAS_ANTES),
        perfil: (consumo && consumo.porReserva.get(r.confirmation_id)) || null,
        ...(premioDe(r, premios) ? { anticipada: premioDe(r, premios) } : {}),
      };
    });
    const vivas = lista.filter((r) => r.estado !== 'cancelled' && r.estado !== 'no_show');
    // People arriving per half hour, for the day's strip (cancelled and no-shows left out).
    const franjas = new Map();
    for (const r of vivas) if (r.hora) { const [hh, mm] = r.hora.split(':').map(Number), k = hh * 2 + (mm >= 30 ? 1 : 0); franjas.set(k, (franjas.get(k) || 0) + (r.personas || 0)); }
    const v = ventas ? ventas.get(fecha) : undefined;
    return {
      fecha, hoy: fecha === hoy, pasado: fecha < hoy,
      abierto: abiertos.has(diaSemana(fecha)) || lista.length > 0 || sueltos.length > 0 || sinReservar.has(fecha) || (!!v && v.cuentas > 0),
      incompleto: fecha >= hoy && fecha > FEED_DESDE && fecha <= avisoHasta,
      totales: { reservas: vivas.length, personas: vivas.reduce((a, r) => a + (r.personas || 0), 0), canceladas: lista.filter((r) => r.estado === 'cancelled').length, noLlegaron: lista.filter((r) => r.estado === 'no_show').length,
        porLlegar: lista.filter((r) => !FINALES.includes(r.estado)).length },
      franjas: [...franjas].sort((a, b) => a[0] - b[0]).map(([k, personas]) => ({ media: k, personas })),
      reservas: lista,
      sinReservar: sinReservar.get(fecha) || null,
      vinieron: repartir(vinieron.get(fecha), lista, fecha < hoy),
      contacto: fecha <= hoy ? contacto.get(fecha) || null : null,
      ...(sueltas && fecha <= hoy ? { sinRegistro: sueltas.get(fecha) } : {}),
      pronostico: esperado.get(fecha) || null,
      normal: usual.get(diaSemana(fecha)) || null,
      clima: tiempo.get(fecha) || null,
      prepagos: sueltos.map((c) => ({ hora: c.hora, experiencia: nombreExperiencia(c.experiencia), monto: c.monto, personas: c.personas, motivo: c.motivo })),
      ...(yo.ventas ? { ventas: v ?? null } : {}),
    };
  });

  const t = (k) => dias.reduce((a, d) => a + d.totales[k], 0);
  return {
    hoy, desde, hasta, anterior: sumarDias(desde, -7), siguiente: sumarDias(desde, 7),
    yo: { nombre: yo.nombre, email: yo.email || '', rol: yo.rol || '', ventas: !!yo.ventas, gerencia: !!yo.gerencia, admin: !!yo.admin },
    // the house's spend per person, the yardstick of the guests' profiles
    consumo: consumo && consumo.casa ? { porPersona: consumo.casa.porPersona, alto: consumo.casa.alto, desde: consumo.casa.desde, hasta: consumo.casa.hasta } : null,
    totales: { reservas: t('reservas'), personas: t('personas'), canceladas: t('canceladas'), noLlegaron: t('noLlegaron'), prepagos: dias.reduce((a, d) => a + d.prepagos.length, 0) },
    dias,
    feedDesde: FEED_DESDE,
    fresco: { reservas: frescura?.reservas ?? null, ventas: yo.ventas ? frescura?.ventas ?? null : undefined, huespedes: sync.bien, errorHuespedes: yo.admin ? sync.error : sync.error ? 'pendiente' : '' },
    sinTelefono: grupos,
    sinHuesped, syncCorrio: sync.corrio,
  };
}
