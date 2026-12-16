// Turns the answers of GET /api/semana (src/manifiesto.js), GET /api/mes (src/mes.js) and GET /api/ventas
// (src/ventas.js) into the input the page code takes; the kit names and explains each piece in kit/datos-sabado.mjs
// and kit/ventas-muestra.mjs. Nothing here draws. It renames, puts times on the winery's clock and
// leaves out what the answer does not have, so a missing piece is an absent line on the page, never a made-up one.
// Fields the answer does not carry yet (diseno/mapa-reservas.md, gaps A to E) are read when present:
//   reservas[].historial.antes, reservas[].confirmada, dias[].normal { total, medias }, dias[].clima.atardece, mesas.
const DESFASE = 6 * 3600_000;                                  // San Miguel de Allende is UTC-6 all year
const dos = (n) => String(n).padStart(2, '0');
const local = (ms) => new Date(ms - DESFASE);
/** A moment as the winery's clock reads it: "13:40", "2026-12-19 13:40". undefined for no moment. */
export const hhmm = (ms) => (ms == null ? undefined : `${dos(local(ms).getUTCHours())}:${dos(local(ms).getUTCMinutes())}`);
export const fechaHora = (ms) => (ms == null ? undefined : `${local(ms).getUTCFullYear()}-${dos(local(ms).getUTCMonth() + 1)}-${dos(local(ms).getUTCDate())} ${hhmm(ms)}`);
// A step of the visit (arrived, seated, gone) as a clock time of the day on screen. One marked on another day (a table
// closed the morning after) is no time of this day: the page reads it as not marked.
const enElDia = (ms, fecha) => (ms == null || fechaHora(ms).slice(0, 10) !== fecha ? undefined : hhmm(ms));
/** A phone as people read it: "+52 415 555 0172", "+1 646 555 0105"; any other number as it came. */
export const telefono = (t) => { const s = String(t || '').trim(), d = s.replace(/\D/g, ''), g = (x) => `${x.slice(0, 3)} ${x.slice(3, 6)} ${x.slice(6)}`; if (!s) return undefined;
  if (s.startsWith('+') && d.length === 12 && d.startsWith('52')) return `+52 ${g(d.slice(2))}`;
  if (s.startsWith('+') && d.length === 13 && d.startsWith('521')) return `+52 ${g(d.slice(3))}`;
  if (s.startsWith('+') && d.length === 11 && d.startsWith('1')) return `+1 ${g(d.slice(1))}`;
  return !s.startsWith('+') && d.length === 10 ? g(d) : s; };

// Open-Meteo's weather codes (WMO), up to each number: the sky in a word and the page's icon for it.
const CIELO = [[0, 'despejado', 'sol'], [1, 'casi despejado', 'sol'], [2, 'algo nublado', 'solnube'], [3, 'nublado', 'nube'], [48, 'niebla', 'nube'], [57, 'llovizna', 'nube'], [67, 'lluvia', 'nube'], [77, 'nieve', 'nube'], [82, 'lluvia', 'nube'], [86, 'nieve', 'nube'], [99, 'tormenta', 'nube']];
const cielo = (codigo) => CIELO.find(([hasta]) => codigo <= hasta) || CIELO[3];
// A day's sky is the one its service hours had (clima.servicio), not the worst weather of its 24 hours (clima.codigo),
// which names a clear day by the fog at dawn. An answer without it (an older one) falls back to the day's code.
const cieloDelDia = (c) => (c ? (c.servicio != null ? c.servicio : c.codigo) : null);

// Until the answer lists every table (gap E): the tables of the day's own parties, in the floor's usual order.
const AREAS = ['M', 'ARC', 'PIC', 'PIR', 'PAT', 'BAR', 'REC'];
const ordenMesa = (m) => { const [, area = m, n = '0'] = /^([A-Z]+)(\d+)$/.exec(m) || []; return [AREAS.includes(area) ? AREAS.indexOf(area) : AREAS.length, area, Number(n)]; };
const mesasDelDia = (reservas, walkins) => [...new Set([...reservas.flatMap((x) => String(x[4] || '').toUpperCase().split(/\s*[+,]\s*/)), ...walkins.map((w) => String(w[2] || '').toUpperCase())].filter(Boolean))]
  .sort((a, b) => { const x = ordenMesa(a), y = ordenMesa(b); return x[0] - y[0] || x[1].localeCompare(y[1]) || x[2] - y[2]; });

/** From a day's forecast: sinRes, the people who usually still come beyond the booked (the usual walk-ins of that weekday
 *  less the `llegaron` already in, plus the people who usually still book from now on), and tardias, how many of them
 *  are those late bookings. Nothing when there is no forecast. */
const porVenir = (p, llegaron = 0) => { if (!p || p.sinReservar == null) return {}; const por = p.porReservar || 0; return { sinRes: Math.max(0, p.sinReservar - llegaron) + por, tardias: por || undefined }; };
const limpio = (o) => { for (const k of Object.keys(o)) if (o[k] === undefined || o[k] === null || o[k] === '') delete o[k]; return o; };

/**
 * r: the answer of /api/semana for the week that holds `fecha`. ahora: the moment, in ms. seleccion: the confirmation
 * number of the booking open in the card, or null. Returns the day's input for construir() (app/dia.js).
 */
export function adaptar(r, { fecha: pedida = r.hoy, ahora = Date.now(), seleccion = null, seleccionTel } = {}) {
  // Today's rule (diaElegido, public/reservas.js): a day without service is never shown unless something is booked on it.
  // Landing on one (today being a Monday) moves to the next day with service that week, else to the last one before it.
  const dias = r.dias || [], hoy = r.hoy, conServicio = (x) => x.abierto || (x.reservas || []).length > 0, pedido = dias.find((d) => d.fecha === pedida);
  if (!pedido) throw new Error(`La semana no trae el día ${pedida}`);
  const dia = conServicio(pedido) ? pedido : dias.find((x) => x.fecha > pedida && conServicio(x)) || [...dias].reverse().find((x) => x.fecha < pedida && conServicio(x)) || pedido;
  const fecha = dia.fecha, diaDeHoy = dias.find((d) => d.fecha === hoy), v = dia.vinieron;
  // "Hoy no hay servicio. Abrimos mañana" is said on the day the page lands on when today has none: the next one with service
  const abre = diaDeHoy && !conServicio(diaDeHoy) ? dias.find((x) => x.fecha > hoy && conServicio(x)) : null;
  const AHORA = hhmm(ahora), hora = Number(AHORA.slice(0, 2));
  const RESERVAS = (dia.reservas || []).map((x) => { const h = x.huesped, hi = x.historial, e = x.experiencia, nombre = h ? String(h.nombre || '').trim() : '';
    // today's wording for a booking whose guest has no name, or whose guest data has not arrived yet (nombreDe, public/app.js)
    return [x.hora, x.personas || 0, nombre || (h ? 'Huésped sin nombre' : 'nombre sin dato'), '', x.mesa || '', x.origen || 'web', x.estado, limpio({
      id: x.id, sinNombre: nombre ? undefined : true, creada: fechaHora(x.reservada), confirmada: fechaHora(x.confirmada), llego: enElDia(x.llego, fecha), sentado: enElDia(x.sentado, fecha), salio: enElDia(x.salio, fecha),
      tel: h && telefono(h.telefono), correo: h && h.correo, ocasion: h && h.ocasion, pide: h && h.solicitud, nota: h && h.nota,
      exp: e && e.nombre, pais: e && e.pais, seg: e && e.seguridad === 'unica' ? 'unica' : undefined, visitas: hi && hi.visitas, faltas: hi && hi.faltas, ultima: hi && hi.ultima,
      antes: hi && hi.antes ? hi.antes.map((v) => [v.fecha, v.personas, v.mesa || '', ...(v.estado === 'no_show' ? ['no_show'] : [])]) : undefined })]; });
  // tables seated without a booking, earliest first; one with no time on record cannot be placed and is left out
  const WALKINS = ((dia.sinReservar && dia.sinReservar.mesas) || []).filter((w) => w.inicio != null).sort((a, b) => a.inicio - b.inicio)
    .map((w) => [hhmm(w.inicio), w.personas || 0, w.mesa || '', enElDia(w.fin, fecha) || null]);
  const c = dia.clima, ahoraC = dia.hoy && c && (c.horas || []).find((x) => x.h === hora);
  const grados = ahoraC && ahoraC.temp != null ? ahoraC.temp : c && c.max, [, palabra, icono] = cielo((ahoraC && ahoraC.codigo != null ? ahoraC.codigo : cieloDelDia(c)) ?? 3);
  const CLIMA = grados == null ? null : limpio({ grados: Math.round(grados), cielo: palabra, icono, atardece: c.atardece, lluvia: c.lluvia });
  // The week's days. The day on screen takes its booked people from its own bookings. A day already served: who came with
  // a booking when Parrot counted, and the people who came without one. From today on: who usually still comes beyond the
  // booked, the usual walk-ins plus the people who usually still book for such a day (tardias: how many are those).
  const SEMANA = dias.filter((d) => d.abierto || d.fecha === fecha).map((d) => limpio({ fecha: d.fecha, res: d.fecha === fecha ? undefined : d.fecha < hoy && d.vinieron ? d.vinieron.conReserva : d.totales.personas,
    walk: d.fecha < hoy ? (d.vinieron ? d.vinieron.sinRest + d.vinieron.sinTours : (d.sinReservar && d.sinReservar.personas) || 0) : 0,
    normal: d.normal && d.normal.total, ...(d.fecha >= hoy ? porVenir(d.pronostico) : {}), muestras: d.fecha >= hoy && d.pronostico ? d.pronostico.muestras : undefined }));
  for (const d of SEMANA) if (d.walk === undefined) d.walk = 0;
  return { DIA: fecha, HOY: hoy, CERRADO: !!abre && abre.fecha === fecha, VINIERON: v && fecha < hoy ? { total: v.total, conReserva: v.conReserva, sinRest: v.sinRest, sinTours: v.sinTours } : null, AHORA, RESERVAS, WALKINS, MESAS: r.mesas || mesasDelDia(RESERVAS, WALKINS), CLIMA, SEMANA, NORMAL: (dia.normal && dia.normal.medias) || [],
    LEIDO: r.fresco && r.fresco.reservas ? Math.max(0, Math.round((ahora - r.fresco.reservas) / 60000)) : null, SELECCION: seleccion, ...(seleccionTel ? { SELECCION_TEL: seleccionTel } : {}),
    // who is signed in, for the bar's initial. The number on Mensajes waits for that section to be connected: the answer
    // does not carry it, so none is shown.
    YO: (r.yo && String(r.yo.nombre || '').trim()) || undefined };
}

// ---- the Semana page ----
const masDias = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const vivasDe = (d) => (d.reservas || []).filter((x) => x.estado !== 'cancelled' && x.estado !== 'no_show');
const gente = (xs) => xs.reduce((a, x) => a + (x.personas || 0), 0);
// here already, or served: what the day page counts as arrived
const llegoYa = (x) => x.estado === 'completed' || x.llego != null || x.sentado != null;
// a number that can be written to (today's rule, telDe in public/app.js: eight digits or more)
const conTel = (h) => !!h && String(h.telefono || '').replace(/\D/g, '').length >= 8;
const porConfirmar = (d) => vivasDe(d).filter((x) => x.estado === 'created' && !llegoYa(x));
const nombreDe = (x) => { const h = x.huesped, n = h ? String(h.nombre || '').trim() : ''; return n || (h ? 'Huésped sin nombre' : 'nombre sin dato'); };
const GRUPO = 6;                                                 // a party the kitchen plans for, as in src/manifiesto.js

/**
 * The Semana page's input (kit/datos-sabado.mjs, SEMANAS and PENDIENTES). semanas: the answers of /api/semana for the
 * weeks on screen, in order. actual: the answer for the week that has today in it (one of them, or another when the
 * page shows other weeks): what waits on other days is always said from today.
 */
export function adaptarSemanas(semanas, actual = semanas[0]) {
  const hoy = actual.hoy, manana = masDias(hoy, 1), conServicio = (x) => x.abierto || (x.reservas || []).length > 0;
  const unDia = (d) => { const c = d.clima, v = vivasDe(d), [, palabra, icono] = cielo(cieloDelDia(c) ?? 3);
    const base = { fecha: d.fecha, clima: c && c.max != null ? [icono, Math.round(c.max), palabra] : undefined, normal: d.normal && d.normal.total > 0 ? d.normal.total : undefined, normalN: (d.normal && d.normal.muestras) || undefined };
    if (d.fecha < hoy) { const p = d.vinieron;                  // a day already served: who came, by Parrot's count when there is one
      return limpio({ ...base, ...(p ? { res: p.conReserva, walk: p.sinRest + p.sinTours } : { res: d.totales.personas, walk: (d.sinReservar && d.sinReservar.personas) || 0, sinConteo: true }), noLlegaron: d.totales.noLlegaron || undefined }); }
    const pend = porConfirmar(d);
    const grupos = pend.filter((x) => (x.personas || 0) >= GRUPO && x.huesped && !conTel(x.huesped)).map((x) => x.personas);
    // red on the row: today and tomorrow, the bookings still to confirm; further ahead, the groups nobody can call
    const avisa = { sinConf: d.fecha <= manana && pend.length ? pend.length : undefined, grupos: d.fecha > manana && grupos.length ? grupos : undefined, grandes: v.filter((x) => (x.personas || 0) >= GRUPO).length || undefined };
    if (d.fecha === hoy) { const walk = (d.sinReservar && d.sinReservar.personas) || 0;
      return limpio({ ...base, res: gente(v.filter(llegoYa)), walk, falta: gente(v.filter((x) => !llegoYa(x))), sinRes: 0, ...porVenir(d.pronostico, walk), ...avisa }); }
    return limpio({ ...base, falta: gente(v), sinRes: 0, ...porVenir(d.pronostico), ...avisa }); };
  const SEMANAS = semanas.map((r) => (r.dias || []).filter(conServicio).map(unDia));
  // what waits on other days, from the week that has today
  const dias = actual.dias || [], dm = dias.find((d) => d.fecha === manana) || semanas.flatMap((r) => r.dias || []).find((d) => d.fecha === manana);
  const filas = dm ? porConfirmar(dm).map((x) => limpio({ id: x.id, nombre: nombreDe(x), hora: x.hora, personas: x.personas || 0, mesa: x.mesa, tel: conTel(x.huesped) || undefined })) : [];
  const deLaSemana = dias.filter((d) => d.fecha > manana).flatMap((d) => porConfirmar(d).filter((x) => (x.personas || 0) >= GRUPO && x.huesped && !conTel(x.huesped)).map((x) => ({ id: x.id, fecha: d.fecha, nombre: nombreDe(x), personas: x.personas || 0 })));
  const grupos = [...deLaSemana, ...(actual.sinTelefono || []).map((g) => ({ id: g.id, fecha: g.fecha, nombre: g.nombre || 'Huésped sin nombre', personas: g.personas || 0 }))];
  const sinCerrar = dias.filter((d) => d.fecha < hoy).flatMap((d) => (d.reservas || []).filter((x) => !['completed', 'cancelled', 'no_show'].includes(x.estado)).map(() => d.fecha));
  return { SEMANAS, PENDIENTES: limpio({ manana: filas.length ? { fecha: manana, filas } : undefined, grupos: grupos.length ? grupos : undefined, abiertas: sinCerrar.length ? { n: sinCerrar.length, fecha: sinCerrar[0] } : undefined }) };
}


/** The answer of GET /api/mes (src/mes.js) as the month the Meses page draws (MES in kit/datos-sabado.mjs). Counts of
 *  people and bookings only. A day ahead is what is booked and who usually still comes beyond that (who usually still
 *  books for such a day and who usually walks in); today is who is here already and what is still expected of it. */
export function adaptarMes(r) {
  const hoy = r.hoy, dias = r.dias || [], dw = (f) => new Date(`${f}T12:00:00Z`).getUTCDay(), suma = (xs, k) => xs.reduce((a, x) => a + (x[k] || 0), 0);
  const unDia = (d) => { const base = { fecha: d.fecha, normal: d.normal && d.normal.total > 0 ? d.normal.total : undefined, normalN: (d.normal && d.normal.muestras) || undefined };
    // a day already served: who came by Parrot's count; with no count, the bookings alone, and the page says so
    if (d.fecha < hoy) return limpio({ ...base, ...(d.vinieron ? { res: d.vinieron.conReserva, walk: d.vinieron.sinReserva } : { res: d.reservadas || 0, sinConteo: true }), noLlegaron: d.noLlegaron || undefined });
    // today: who is here already by Parrot's count so far, then the booked still to arrive and the rest of the usual walk-ins
    const v = d.fecha === hoy ? d.vinieron : null, res = v ? v.conReserva || 0 : 0, walk = v ? v.sinReserva || 0 : 0;
    return limpio({ ...base, res: res || undefined, walk: walk || undefined, falta: Math.max(0, (d.reservadas || 0) - res), sinRes: 0, ...porVenir(d, walk),
      sinConf: d.fecha === hoy && d.sinConfirmar ? d.sinConfirmar : undefined, grupos: d.grupos && d.grupos.length ? d.grupos : undefined }); };
  // whole weeks, Monday to Sunday, each with its days of service
  const semanas = []; for (let i = 0; i < dias.length; i += 7) semanas.push(dias.slice(i, i + 7).filter((d) => d.abierto).map(unDia));
  const servidos = dias.filter((d) => d.fecha.slice(0, 7) === r.mes && d.fecha < hoy);
  // the weekdays with service (most of their days in the answer are open): a week ahead is named by its first and last
  // day of service, as the weeks of the month are, and a weekday with no service has no row among the hours
  const abre = new Set(); for (let w = 0; w < 7; w++) { const xs = dias.filter((d) => dw(d.fecha) === w); if (xs.length && xs.filter((d) => d.abierto).length * 2 >= xs.length) abre.add(w); }
  const deServicio = (a, b) => { const fs = []; for (let f = a; f <= b; f = masDias(f, 1)) if (abre.has(dw(f))) fs.push(f); return fs.length ? [fs[0], fs[fs.length - 1]] : [a, b]; };
  const H = r.horas || {}, hd = (H.dias || []).filter((x) => abre.has(x.dia) && x.personas && x.personas.length), entre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000) + 1;
  const C = r.comoLlegan, A = r.anticipacion;
  return { MES: limpio({ mes: r.mes, semanas: semanas.filter((w) => w.length),
    reservas: { total: suma(servidos, 'reservas') + suma(servidos, 'noLlegaron'), noLlegaron: suma(servidos, 'noLlegaron'), canceladas: suma(servidos, 'canceladas') },
    anio: { base: 'restaurante', meses: (r.anio || []).map((x) => [x.mes, x.personas ?? null, x.antes ?? null]) },
    contraAnio: r.contraAnio ? { este: r.contraAnio.este, antes: r.contraAnio.antes } : undefined,
    ritmo: (r.ritmo || []).map((x) => { const [a, b] = deServicio(x.desde, x.hasta); return limpio({ desde: a, hasta: b, res: x.reservadas || 0, antes: x.antes, usual: x.usual }); }),
    llegadas: hd.length ? { semanas: Math.max(...hd.map((x) => x.muestras || 0)), horas: hd[0].personas.map((_, i) => (H.desde || 0) + i), dias: hd.map((x) => [x.dia, x.personas]) } : undefined,
    comoLlegan: C ? { dias: entre(C.desde, C.hasta), sinReserva: C.sinReserva || 0, enLinea: C.enLinea || 0, telefono: C.telefono || 0 } : undefined,
    anticipacion: A ? { dias: entre(A.desde, A.hasta), mismo: A.mismo || 0, de1a3: A.de1a3 || 0, de4a14: A.de4a14 || 0, mas14: A.mas14 || 0 } : undefined }) };
}

// ---------- Ventas ----------
// Parrot's words for a way of paying, in the page's; any other as it comes, without Parrot's "Pay".
const PAGO = { 'pay tdc': 'Tarjeta de crédito', 'pay tdd': 'Tarjeta de débito', cash: 'Efectivo' };
const pago = (t) => PAGO[String(t).trim().toLowerCase()] || String(t).replace(/^pay\s+/i, '').trim() || 'Sin tipo';
// Which of Parrot's categories are wine, and how each is sold: by the bottle at the table, by the glass, or to take away.
const VINO = { 'vinos por botella': 'mesa', 'vinos por copa': 'copas', 'vino para llevar': 'llevar' };
const vinoDe = (categoria) => VINO[String(categoria || '').trim().toLowerCase()];
// A wine's label from its products: Parrot lists a wine once per way of selling it ("Botella …", "Copa …", "Tienda …").
const etiqueta = (nombre) => String(nombre).replace(/^(botella|copa|tienda)\s+/i, '').trim();
// What makes two of those names one wine: the same words, in whatever order Parrot has them ("Moscato Giallo Pet-Nat
// 2023" by the bottle is "Pet-Nat Moscato Giallo 2023" by the glass and in the shop). Names that differ in a word
// ("Syrah Joven 2024", "Syrah 2024") stay apart: only Parrot knows whether they are one wine.
const llaveVino = (nombre) => etiqueta(nombre).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/\s+/).filter(Boolean).sort().join(' ');
// A category as a sentence writes it: Parrot's "Platos Fuertes" is "Platos fuertes". A word all in capitals stays, and
// so does a name of the house's own.
const PROPIOS = ['wine library'];
const oracion = (t) => { const s = String(t).trim(); if (PROPIOS.includes(s.toLowerCase())) return s;
  return s.split(/\s+/).map((x, i) => (x.length > 1 && x === x.toUpperCase() && x !== x.toLowerCase() ? x : i ? x.toLowerCase() : x.charAt(0).toUpperCase() + x.slice(1).toLowerCase())).join(' '); };
// the line a product belongs to, as its row names it
const LINEA_CORTA = { restaurante: 'Restaurante', experiencias: 'Tours y degustaciones', tienda: 'Tienda', eventos: 'Eventos' };
const HORA_1 = 10, HORAS_N = 9;                                 // the hours the page draws: 10:00 to 18:00
const MES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const pesosDe = (centavos) => (centavos == null ? undefined : Math.round(centavos / 100));
const decima = (n) => Math.round((n || 0) * 10) / 10;

/**
 * The answer of GET /api/ventas for a week (r) and for the week before it (antes), as the period the Ventas pages
 * draw (VENTAS in kit/ventas-muestra.mjs). Money in whole pesos. Without `antes` nothing is compared by line, product
 * or indicator: only the totals, which the answer itself compares.
 * A week in course (r.enCurso) goes through today, so it is compared through yesterday, day for day: what the days
 * already closed sold (cerrado) against the same days of the week before and of a year before; today's row is not set
 * against a whole day, the weeks drawn are the complete ones, and nothing is compared by line or product.
 * orden and todos are how the Productos y vino page's table is asked for: by pieces, and every product listed.
 */
export function adaptarVentas(r, antes = null, { ahora = Date.now(), orden = '', todos = false, vinos: todosVinos = false } = {}) {
  const t = r.total || {}, enCurso = !!r.enCurso, hoy = r.hoy, corte = r.corte || r.hasta, serie = (r.serie || []).filter((d) => !d.futuro && d.fecha <= corte);
  const A = !enCurso && antes && antes.conParrot && antes.total && antes.total.neto != null ? antes : null, ta = A ? A.total : {};
  const suma = (xs, f) => xs.reduce((a, x) => a + (f(x) || 0), 0), cadaUno = (xs, k) => xs.length > 0 && xs.every((d) => d[k] != null), conVenta = (d) => (d.cuentas || 0) > 0 || (d.neto || 0) > 0;
  // each day's hours, folded into the ones the page draws: a check opened earlier or later counts at the edge (and
  // horasFuera says which edge holds such checks, so the Horas page can name it). An hour is the one a check was
  // opened in (horaDe). cuentasHora: how many checks were opened in each.
  const columna = (h) => Math.min(HORAS_N - 1, Math.max(0, h.hora - HORA_1)), deLaHora = (h) => h.neto > 0 || h.cuentas > 0;
  const horasDe = (f) => { const o = Array(HORAS_N).fill(0); for (const h of r.horas || []) if (h.fecha === f) o[columna(h)] += h.neto / 100; return o.map(Math.round); };
  const cuentasDe = (f) => { const o = Array(HORAS_N).fill(0); for (const h of r.horas || []) if (h.fecha === f) o[columna(h)] += h.cuentas || 0; return o; };
  const fuera = { antes: (r.horas || []).some((h) => h.hora < HORA_1 && deLaHora(h)) || undefined, despues: (r.horas || []).some((h) => h.hora > HORA_1 + HORAS_N - 1 && deLaHora(h)) || undefined };
  const dias = serie.filter(conVenta).map((d) => { const esHoy = enCurso && d.fecha === hoy;
    const c = d.clima && d.clima.max != null ? cielo(cieloDelDia(d.clima)) : null;
    return limpio({ fecha: d.fecha, v: pesosDe(d.neto) || 0, antes: esHoy ? undefined : pesosDe(d.anterior), anio: esHoy ? undefined : pesosDe(d.anio), com: d.comensales == null ? undefined : d.comensales, cuentas: d.cuentas || 0,
      clima: c ? [c[2], Math.round(d.clima.max), c[1]] : undefined, horas: horasDe(d.fecha), cuentasHora: cuentasDe(d.fecha), hoy: esHoy || undefined }); });
  // a week in course: the days before today, if any sold, and the same days before
  const ayer = enCurso ? serie.filter((d) => d.fecha < hoy) : [], hayAyer = ayer.some(conVenta);
  const cerrado = hayAyer ? { neto: pesosDe(suma(ayer, (d) => d.neto)), comparable: pesosDe(suma(ayer, (d) => (d.comparable != null ? d.comparable : d.neto))), dias: ayer.filter(conVenta).length } : undefined;
  const vs = r.vs || {}, de = (k, v) => (enCurso ? (hayAyer && cadaUno(ayer, k) ? pesosDe(suma(ayer, (d) => d[k])) : undefined) : v ? pesosDe(v.antes) : undefined);
  // the lines of business in their fixed order, each with what it sold the week before
  const lineaAntes = (id) => { if (!A) return undefined; const l = (A.lineas || []).find((x) => x.id === id); return pesosDe(l ? l.neto : 0); };
  const lineas = (r.lineas || []).map((l) => limpio({ n: l.nombre, v: pesosDe(l.neto) || 0, antes: lineaAntes(l.id), cats: (l.categorias || []).filter((c) => c.neto > 0).map((c) => [oracion(c.nombre), pesosDe(c.neto)]) }));
  // products: the change against the week before only where the week before lists the product (an answer lists every
  // product of its week, so one it does not list sold nothing then, and there is nothing to compare with)
  const clave = (p) => `${p.categoria}\n${p.nombre}`, deAntes = new Map(A ? (A.productos || []).map((p) => [clave(p), p.neto]) : []);
  const productos = (r.productos || []).map((p) => { const b = deAntes.get(clave(p)); return [p.nombre, LINEA_CORTA[p.linea] || p.linea, decima(p.cantidad), pesosDe(p.neto) || 0, b > 0 ? Math.round(((p.neto - b) / b) * 100) : null]; });
  // Wine by label, from the products. One row per wine (llaveVino), named as its best-selling product is. A glass or a
  // bottle that Parrot keeps outside its three wine categories (the fortified wines by the glass are under "Postres y
  // Fortificados") counts on its label when that label is one of the week's wines, and vinoAparte says how much that
  // was and where Parrot has it, so the page can say why the wine adds up to more than its categories.
  const porEtiqueta = new Map(), alVino = (p, k) => { const ll = llaveVino(p.nombre), n = etiqueta(p.nombre), e = porEtiqueta.get(ll) || { nombres: new Map(), mesa: 0, llevar: 0, copas: 0, v: 0 };
    e[k] += p.cantidad || 0; e.v += (p.neto || 0) / 100; e.nombres.set(n, (e.nombres.get(n) || 0) + (p.neto || 0)); porEtiqueta.set(ll, e); };
  for (const p of r.productos || []) { const k = vinoDe(p.categoria); if (k) alVino(p, k); }
  let aparte = 0; const aparteEn = new Set();
  for (const p of r.productos || []) { const m = vinoDe(p.categoria) ? null : /^(botella|copa)\s+/i.exec(String(p.nombre)); if (!m || !(p.neto > 0) || !porEtiqueta.has(llaveVino(p.nombre))) continue;
    alVino(p, m[1].toLowerCase() === 'copa' ? 'copas' : 'mesa'); aparte += p.neto; aparteEn.add(oracion(p.categoria)); }
  const vinos = [...porEtiqueta.values()].map((e) => ({ n: [...e.nombres].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'))[0][0], mesa: decima(e.mesa), llevar: decima(e.llevar), copas: decima(e.copas), v: Math.round(e.v) })).filter((e) => e.v > 0).sort((a, b) => b.v - a.v);
  // its total from the categories, which count every product, with what is counted from outside them
  const vinoTotal = pesosDe(suma((r.lineas || []).flatMap((l) => l.categorias || []), (c) => (vinoDe(c.nombre) ? c.neto : 0)) + aparte);
  const vinoAparte = aparte > 0 ? [pesosDe(aparte), [...aparteEn].sort((a, b) => a.localeCompare(b, 'es')).join(' y ')] : undefined;
  // ways of paying, Parrot's types that are the same way added together
  const porPago = new Map(); for (const p of r.pagos || []) { const n = pago(p.tipo), e = porPago.get(n) || [n, 0, 0]; e[1] += p.monto || 0; e[2] += p.pagos || 0; porPago.set(n, e); }
  const pagos = [...porPago.values()].filter((p) => p[1] > 0).map(([n, m, c]) => [n, pesosDe(m), c]).sort((a, b) => b[1] - a[1]);
  const T = (r.tendencia || []).filter((w) => !w.parcial), R = (estado) => { const x = (r.reservas || []).find((y) => y.estado === estado); return [x ? x.reservas : 0, x ? x.personas : 0]; };
  const conGente = serie.filter((d) => d.vinieron), neto = pesosDe(t.neto) || 0, descuentos = pesosDe(t.descuentos) || 0;
  return { VENTAS: limpio({
    periodo: 'semana', desde: r.desde, hasta: r.hasta, hoy, enCurso: enCurso || undefined, leido: r.fresco ? Math.max(0, Math.round((ahora - r.fresco) / 60000)) : undefined,
    neto, conIva: pesosDe(t.conIva) || 0, comparable: t.eventos > 0 ? pesosDe(t.neto - t.eventos) : undefined, cerrado,
    // a year back is the old point of sale's total, which never had the private events: the page says so by its line
    antes: de('anterior', vs.anterior), anio: de('anio', vs.anio), anioSinEventos: true,
    comensales: t.comensales == null ? undefined : t.comensales, comensalesAntes: A && vs.comensales ? vs.comensales.antes : undefined,
    ticket: pesosDe(t.ticketComensal), ticketAntes: pesosDe(ta.ticketComensal), cuentas: t.cuentas || 0, cuentasAntes: A ? ta.cuentas : undefined, ticketCuenta: pesosDe(t.ticketCuenta), cortesias: t.sinCobro == null ? undefined : t.sinCobro,
    propinas: pesosDe(t.propinas), propinasAntes: pesosDe(ta.propinas), tarjetas: pesosDe(suma((r.pagos || []).filter((p) => /tdc|tdd|tarjeta/i.test(p.tipo)), (p) => p.monto)),
    descuentos, descuentosAntes: A ? pesosDe(ta.descuentos) || 0 : undefined, bruto: neto + descuentos, brutoAntes: A ? (pesosDe(ta.neto) || 0) + (pesosDe(ta.descuentos) || 0) : undefined,
    abiertas: r.abiertas && r.abiertas.cuentas ? { cuentas: r.abiertas.cuentas, neto: pesosDe(r.abiertas.neto) || 0 } : undefined,
    // the product table: its order ('piezas', or by what each sold), whether it shows every product the answer lists,
    // and that the answer may list fewer than were sold (its first 80)
    dias, lineas, productos, productosTotal: r.productosTotal, orden: orden === 'piezas' ? 'piezas' : undefined, todos: todos || undefined, todosVinos: todosVinos || undefined, masProductos: true, vinos, vinoTotal, vinoAparte, pagos,
    tendencia: T.map((w) => [w.neto == null ? null : Math.round(w.neto / 100), w.anio == null ? null : Math.round(w.anio / 100)]), tendenciaDesde: T.length ? T[0].semana : undefined,
    reservas: { atendidas: R('completed'), faltaron: R('no_show'), canceladas: R('cancelled') },
    conReserva: conGente.length ? suma(conGente, (d) => d.vinieron.conReserva) : undefined, sinReserva: conGente.length ? suma(conGente, (d) => d.vinieron.sinReserva) : undefined,
    // the Horas and Huéspedes reports: what an hour is, which edge hours hold checks from outside them, and who came each day
    horaDe: 'apertura', horasFuera: fuera.antes || fuera.despues ? limpio(fuera) : undefined, gente: conGente.map((d) => [d.fecha, d.vinieron.total, d.vinieron.conReserva]),
    // the guests who spent the most are the last 90 days', whatever the week on screen
    clientes: (r.vip || []).map((c) => [c.nombre, c.visitas, pesosDe(c.neto), c.ultima ? `${Number(c.ultima.slice(8))} ${MES_CORTO[Number(c.ultima.slice(5, 7)) - 1]}` : '']), clientesDias: r.vip && r.vip.length ? 90 : undefined,
  }) };
}
