// Turns the answers of GET /api/semana (src/manifiesto.js), GET /api/mes (src/mes.js) and GET /api/ventas
// (src/ventas.js) into the input the page code takes; the kit names and explains each piece in kit/datos-sabado.mjs
// and kit/ventas-muestra.mjs. Nothing here draws. It renames, puts times on the winery's clock and
// leaves out what the answer does not have, so a missing piece is an absent line on the page, never a made-up one.
// Fields the answer does not carry yet (diseno/mapa-reservas.md, gaps A to E) are read when present:
//   reservas[].historial.antes, reservas[].confirmada, dias[].normal { total, medias }, dias[].clima.atardece, mesas.
// Guest profiles (17 Dec 2026): reservas[].perfil, reservas[].historial.antes[].neto, reservas[].cuenta and the answer's
// consumo (the house's spend per person) become the kit's consumo, antes' fifth item and esta (kit/datos-sabado.mjs).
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
/** Cents to whole pesos. */
const pesos = (c) => Math.round(Number(c) / 100);
/** A returning guest's profile (perfil, src/perfiles.js) as the kit takes it: pesos, wines as [name, visits] and the last
 *  visit's wines as [name, glasses, bottles, to take home]; casa: the house's spend per person (the answer's consumo). */
function consumoDe(p, casa) {
  if (!p) return undefined;
  const u = p.ultima;
  return limpio({ pp: p.porPersona == null ? undefined : pesos(p.porPersona), total: pesos(p.neto), visitas: p.visitas, alto: p.alto || undefined, casa: casa && casa.porPersona ? pesos(casa.porPersona) : undefined,
    estilo: p.estilo || undefined, llevar: p.llevar || undefined, vinos: (p.vinos || []).map((v) => [v.nombre, v.veces]),
    ultima: u ? limpio({ fecha: u.fecha, personas: u.personas || undefined, total: pesos(u.neto), vinos: (u.vinos || []).map((w) => [w.nombre, w.copas || 0, w.botellas || 0, w.llevar || 0]),
      platos: u.platos && u.platos.length ? u.platos : undefined, exp: u.experiencias && u.experiencias.length ? u.experiencias : undefined }) : undefined });
}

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
      id: x.id, sinNombre: nombre ? undefined : true, creada: fechaHora(x.reservada), confirmada: fechaHora(x.confirmada), llego: enElDia(x.llego, fecha), sentado: enElDia(x.sentado, fecha), salio: enElDia(x.salio, fecha), parrot: x.parrot,
      tel: h && telefono(h.telefono), correo: h && h.correo, ocasion: h && h.ocasion, pide: h && h.solicitud, nota: h && h.nota,
      exp: e && e.nombre, pais: e && e.pais, seg: e && e.seguridad === 'unica' ? 'unica' : undefined, visitas: hi && hi.visitas, faltas: hi && hi.faltas, ultima: hi && hi.ultima,
      antes: hi && hi.antes ? hi.antes.map((v) => [v.fecha, v.personas, v.mesa || '', v.estado === 'no_show' ? 'no_show' : '', ...(v.neto != null && v.estado !== 'no_show' ? [pesos(v.neto)] : [])]) : undefined,
      consumo: consumoDe(x.perfil, r.consumo), esta: x.cuenta && x.cuenta.neto > 0 ? { total: pesos(x.cuenta.neto) } : undefined,
      // a reward for booking ahead that this booking earned (src/anticipadas.js): the server offers it on seating them
      anticipada: x.anticipada ? `${x.anticipada.programa}: reservó con ${x.anticipada.dias} días` : undefined })]; });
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
  // f is a day, or a month ("2026-11") whose days are added together for a year's row
  const horasDe = (f) => { const o = Array(HORAS_N).fill(0); for (const h of r.horas || []) if (h.fecha.startsWith(f)) o[columna(h)] += h.neto / 100; return o.map(Math.round); };
  const cuentasDe = (f) => { const o = Array(HORAS_N).fill(0); for (const h of r.horas || []) if (h.fecha.startsWith(f)) o[columna(h)] += h.cuentas || 0; return o; };
  const fuera = { antes: (r.horas || []).some((h) => h.hora < HORA_1 && deLaHora(h)) || undefined, despues: (r.horas || []).some((h) => h.hora > HORA_1 + HORAS_N - 1 && deLaHora(h)) || undefined };
  const dias = serie.filter(conVenta).map((d) => { const esHoy = enCurso && d.fecha === hoy;
    const c = d.clima && d.clima.max != null ? cielo(cieloDelDia(d.clima)) : null;
    return limpio({ fecha: d.fecha, v: pesosDe(d.neto) || 0, antes: esHoy ? undefined : pesosDe(d.anterior), anio: esHoy ? undefined : pesosDe(d.anio), com: d.comensales == null ? undefined : d.comensales, cuentas: d.cuentas || 0, mesas: d.mesas == null ? undefined : d.mesas,
      clima: c ? [c[2], Math.round(d.clima.max), c[1]] : undefined, horas: horasDe(d.fecha), cuentasHora: cuentasDe(d.fecha), hoy: esHoy || undefined }); });
  // a year: one row per month so far, against the same month of the year before
  const periodo = r.periodo || 'semana', hastaHoy = enCurso && (periodo === 'mes' || periodo === 'anio');
  if (periodo === 'anio') dias.splice(0, dias.length, ...(r.meses || []).filter((m) => !m.futuro && ((m.cuentas || 0) > 0 || (m.neto || 0) > 0)).map((m) => limpio({ fecha: `${m.mes}-01`, mes: true,
    v: pesosDe(m.neto) || 0, anio: m.parcial ? undefined : pesosDe(m.anio), com: m.comensales == null ? undefined : m.comensales, cuentas: m.cuentas || 0, mesas: m.mesas == null ? undefined : m.mesas, horas: horasDe(m.mes), cuentasHora: cuentasDe(m.mes), hoy: m.parcial || undefined })));
  // a month: its list is the months, this one and the eleven before (Eric, 24 Dec 2026), each against the same days a year
  // earlier; the days stay for the hours and the chart
  const meses = periodo === 'mes' ? (r.meses || []).filter((m) => (m.cuentas || 0) > 0 || (m.neto || 0) > 0).map((m) => limpio({ fecha: `${m.mes}-01`, mes: true, conAnio: true,
    v: pesosDe(m.neto) || 0, anio: pesosDe(m.anio), com: m.comensales == null ? undefined : m.comensales, cuentas: m.cuentas || 0, mesas: m.mesas == null ? undefined : m.mesas, hoy: m.parcial || undefined, sinCom: m.sinComensales || undefined })) : undefined;
  // a week in course: the days before today, if any sold, and the same days before
  const ayer = enCurso && !hastaHoy ? serie.filter((d) => d.fecha < hoy) : [], hayAyer = ayer.some(conVenta);
  const cerrado = hayAyer ? { neto: pesosDe(suma(ayer, (d) => d.neto)), comparable: pesosDe(suma(ayer, (d) => (d.comparable != null ? d.comparable : d.neto))), dias: ayer.filter(conVenta).length } : undefined;
  const vs = r.vs || {}, de = (k, v) => (enCurso && !hastaHoy ? (hayAyer && cadaUno(ayer, k) ? pesosDe(suma(ayer, (d) => d[k])) : undefined) : v ? pesosDe(v.antes) : undefined);
  // the lines of business in their fixed order, each with what it sold the week before
  const lineaAntes = (id) => { if (!A) return undefined; const l = (A.lineas || []).find((x) => x.id === id); return pesosDe(l ? l.neto : 0); };
  // events are a business of their own (Eric, 24 Dec 2026): out of the lines and the products, said beside the figure
  const lineas = (r.lineas || []).filter((l) => l.id !== 'eventos').map((l) => limpio({ n: l.nombre, v: pesosDe(l.neto) || 0, antes: lineaAntes(l.id), cats: (l.categorias || []).filter((c) => c.neto > 0).map((c) => [oracion(c.nombre), pesosDe(c.neto)]) }));
  // products: the change against the week before only where the week before lists the product (an answer lists every
  // product of its week, so one it does not list sold nothing then, and there is nothing to compare with)
  const clave = (p) => `${p.categoria}\n${p.nombre}`, deAntes = new Map(A ? (A.productos || []).map((p) => [clave(p), p.neto]) : []);
  const sinEventos = (r.productos || []).filter((p) => p.linea === 'eventos').length;
  const productos = (r.productos || []).filter((p) => p.linea !== 'eventos').map((p) => { const b = deAntes.get(clave(p)); return [p.nombre, LINEA_CORTA[p.linea] || p.linea, decima(p.cantidad), pesosDe(p.neto) || 0, b > 0 ? Math.round(((p.neto - b) / b) * 100) : null]; });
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
    periodo, desde: r.desde, hasta: r.hasta, hoy, enCurso: enCurso || undefined, leido: r.fresco ? Math.max(0, Math.round((ahora - r.fresco) / 60000)) : undefined,
    neto, conIva: pesosDe(t.conIva) || 0, cerrado, ...(meses && meses.length ? { meses, parrotDesde: r.parrotDesde, comensalesDesde: r.comensalesDesde } : {}),
    eventos: t.eventos > 0 ? { neto: pesosDe(t.eventos), total: pesosDe(t.conEventos), cuentas: t.eventosCuentas || 0 } : undefined,
    // a year back is the old point of sale's total, which never had the private events: the page says so by its line
    antes: de('anterior', vs.anterior), anio: de('anio', vs.anio), anioSinEventos: true,
    comensales: t.comensales == null ? undefined : t.comensales, comensalesAntes: A && vs.comensales ? vs.comensales.antes : undefined,
    ticket: pesosDe(t.ticketComensal), ticketAntes: pesosDe(ta.ticketComensal), cuentas: t.cuentas || 0, cuentasAntes: A ? ta.cuentas : undefined, ticketCuenta: pesosDe(t.ticketCuenta),
    // restaurant tables apart from shop and tour tickets (Eric, 24 Dec 2026); none over Wansoft days
    ...(t.mesas == null ? {} : { mesas: t.mesas, tickets: t.tickets || 0, ticketMesa: pesosDe(t.ticketMesa), ticketTicket: pesosDe(t.ticketTicket) }), cortesias: t.sinCobro == null ? undefined : t.sinCobro,
    propinas: pesosDe(t.propinas), propinasAntes: pesosDe(ta.propinas), tarjetas: pesosDe(suma((r.pagos || []).filter((p) => /tdc|tdd|tarjeta/i.test(p.tipo)), (p) => p.monto)),
    descuentos, descuentosAntes: A ? pesosDe(ta.descuentos) || 0 : undefined, bruto: neto + descuentos, brutoAntes: A ? (pesosDe(ta.neto) || 0) + (pesosDe(ta.descuentos) || 0) : undefined,
    abiertas: r.abiertas && r.abiertas.cuentas ? { cuentas: r.abiertas.cuentas, neto: pesosDe(r.abiertas.neto) || 0 } : undefined,
    prepagos: r.prepagos && r.prepagos.monto ? { monto: pesosDe(r.prepagos.monto) || 0 } : undefined,
    hueco: r.hueco || undefined,
    // the product table: its order ('piezas', or by what each sold), whether it shows every product the answer lists,
    // and that the answer may list fewer than were sold (its first 80)
    dias, lineas, productos, productosTotal: r.productosTotal == null ? r.productosTotal : r.productosTotal - sinEventos, orden: orden === 'piezas' ? 'piezas' : undefined, todos: todos || undefined, todosVinos: todosVinos || undefined, masProductos: true, vinos, vinoTotal, vinoAparte, pagos,
    tendencia: T.map((w) => [w.neto == null ? null : Math.round(w.neto / 100), w.anio == null ? null : Math.round(w.anio / 100)]), tendenciaDesde: T.length ? T[0].semana : undefined,
    reservas: { atendidas: R('completed'), faltaron: R('no_show'), canceladas: R('cancelled') },
    conReserva: conGente.length ? suma(conGente, (d) => d.vinieron.conReserva) : undefined, sinReserva: conGente.length ? suma(conGente, (d) => d.vinieron.sinReserva) : undefined,
    // the Horas and Huéspedes reports: what an hour is, which edge hours hold checks from outside them, and who came each day
    horaDe: 'apertura', horasFuera: fuera.antes || fuera.despues ? limpio(fuera) : undefined, gente: conGente.map((d) => [d.fecha, d.vinieron.total, d.vinieron.conReserva]),
    // the guests who spent the most are the last 90 days', whatever the week on screen
    clientes: (r.vip || []).map((c) => [c.nombre, c.visitas, pesosDe(c.neto), c.ultima ? `${Number(c.ultima.slice(8))} ${MES_CORTO[Number(c.ultima.slice(5, 7)) - 1]}` : '']), clientesDias: r.vip && r.vip.length ? 90 : undefined,
  }) };
}

// ---------- Reseñas: GET /api/resenas (src/resenas.js reporte) into RESENAS (kit/resenas-muestra.mjs names each piece) ----------
const TEMA_TXT = { comida: 'Comida', vino: 'Vino', servicio: 'Servicio', visita: 'Visita y cata', lugar: 'El lugar', ambiente: 'Ambiente', precio: 'Precio', espera: 'Tiempos de espera', organizacion: 'Reservas y organización', eventos: 'Eventos', instalaciones: 'Instalaciones' };
// a theme as "las bajas hablan de …" names it
const TEMA_DE = { comida: 'comida', vino: 'vino', servicio: 'servicio', visita: 'la visita', lugar: 'el lugar', ambiente: 'ambiente', precio: 'precios', espera: 'espera', organizacion: 'organización', eventos: 'eventos', instalaciones: 'instalaciones' };
const OCASION_TXT = { cumpleanos: 'Cumpleaños', aniversario: 'Aniversario', despedida: 'Despedida', boda: 'Boda', luna_de_miel: 'Luna de miel', negocios: 'Negocios', celebracion: 'Celebración', paseo: 'Paseo' };
const GRUPO_TXT = { pareja: 'En pareja', familia: 'En familia', amigos: 'Con amigos', grupo: 'En grupo', solo: 'Solos', ninos: 'Con niños' };
const FUENTE_TXT = { google: 'Google', tripadvisor: 'TripAdvisor', opentable: 'OpenTable' };
const SEM_CORTO = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'], SEM_LARGO = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MES_LARGO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIA_MS = 86_400_000;
// days between two moments on the winery's calendar (a review of last night is "ayer" this morning)
const diasDe = (ms, ahora) => Math.round((Date.UTC(local(ahora).getUTCFullYear(), local(ahora).getUTCMonth(), local(ahora).getUTCDate()) - Date.UTC(local(ms).getUTCFullYear(), local(ms).getUTCMonth(), local(ms).getUTCDate())) / DIA_MS);
/** "hoy", "ayer", "hace 3 días", "hace 1 semana", "hace 5 meses", "hace 2 años". */
export const haceCuanto = (ms, ahora) => { const d = diasDe(ms, ahora); if (d <= 0) return 'hoy'; if (d === 1) return 'ayer'; if (d < 7) return `hace ${d} días`;
  if (d < 30) { const s = Math.floor(d / 7); return `hace ${s} ${s === 1 ? 'semana' : 'semanas'}`; } if (d < 365) { const m = Math.max(1, Math.floor(d / 30.4)); return `hace ${m} ${m === 1 ? 'mes' : 'meses'}`; }
  const a = Math.floor(d / 365); return `hace ${a} ${a === 1 ? 'año' : 'años'}`; };
/** The list's date: "Hoy", "Ayer", "5 dic", "5 dic 2025" in another year ("Mar 15" read as March; Eric, 16 Dec). */
const fechaLista = (ms, ahora) => { const f = local(ms), d = diasDe(ms, ahora); if (d <= 0) return 'Hoy'; if (d === 1) return 'Ayer';
  return `${f.getUTCDate()} ${MES_CORTO[f.getUTCMonth()]}${f.getUTCFullYear() !== local(ahora).getUTCFullYear() ? ` ${f.getUTCFullYear()}` : ''}`; };
/** When it was answered: "jueves 17" in the last week, "6 de diciembre" before, "6 de diciembre de 2025" in another year. */
const fechaLarga = (ms, ahora) => { const f = local(ms), d = diasDe(ms, ahora); if (d < 7) return `${SEM_LARGO[f.getUTCDay()]} ${f.getUTCDate()}`;
  return `${f.getUTCDate()} de ${MES_LARGO[f.getUTCMonth()]}${f.getUTCFullYear() !== local(ahora).getUTCFullYear() ? ` de ${f.getUTCFullYear()}` : ''}`; };
const May1 = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
const primerNombre = (t) => String(t || '').trim().split(/\s+/)[0];
// Google gives star-only raters no usable name ("Visitante 3"): the list says what it is instead of a made-up name
const soloEstrellas = (x) => !x.texto && (!x.autor || /^Visitante \d+$/.test(x.autor));
const estadoDe = (x) => (x.respuesta || x.estado === 'respondida' ? 'ok' : x.estado === 'ignorar' ? 'ignorar' : 'falta');
const origenDe = (x) => (x.origen || x.pais ? `De ${x.origen || x.pais}` : '');
// who answered and when: "Diana, jueves 17"; a reply found already on Google: "En Google, 6 de diciembre"
const quienRespondio = (x, ahora) => { const cuando = x.estadoEn || x.respuestaFecha, por = !x.estadoPor || x.estadoPor === 'Google' ? 'En Google' : primerNombre(x.estadoPor);
  return cuando ? `${por}, ${fechaLarga(cuando, ahora)}` : por; };
// what Claude sometimes writes where no name was given ("mesero (sin nombre)"): a role is not a person to list
const noEsNombre = (n) => /^(mesero|mesera|meseros|guia|guía|chef|sommelier|server|waiter|waitress|guide|staff|personal|equipo)\b/i.test(String(n || '').trim());
const personas = (x) => (x.personal || []).filter((p) => !noEsNombre(p.escrito || p.nombre) && !noEsNombre(p.nombre));
const FILTROS = { cinco: (x) => x.estrellas === 5, cuatro: (x) => x.estrellas === 4, bajas: (x) => x.estrellas <= 3, comentario: (x) => !!x.texto, nombran: (x) => personas(x).length > 0 };
export const FILTROS_RESENAS = Object.keys(FILTROS);

/** r: the answer of GET /api/resenas. sel: the review open (its id); pestana: 'Todas', 'Por responder' or 'Respondidas';
 *  filtro: one of FILTROS_RESENAS. Returns { RESENAS }. */
export function adaptarResenas(r, { ahora = Date.now(), sel = null, pestana = 'Todas', filtro = '' } = {}) {
  const rs = r.resumen || {}, periodo = r.resenas || [], cola = r.porResponder || [], f = FILTROS[filtro] || (() => true);
  // the list: what waits for a reply first (whatever its date), then the period's others, newest first
  const enCola = new Set(cola.map((x) => x.id)), todas = [...cola, ...periodo.filter((x) => !enCola.has(x.id) && estadoDe(x) !== 'falta')];
  const fila = (x) => { const st = estadoDe(x), solo = soloEstrellas(x), nombra = [...new Set(personas(x).map((p) => p.nombre))].join(', ');
    return { id: x.id, dia: fechaLista(x.fecha, ahora), hace: haceCuanto(x.fecha, ahora), e: x.estrellas, nombre: solo ? 'Solo calificación' : x.autor || 'Anónimo',
      quien: May1([origenDe(x), (OCASION_TXT[x.ocasion] || '').toLowerCase(), (GRUPO_TXT[x.grupo] || '').toLowerCase()].filter(Boolean).join(', ')), texto: x.texto || '',
      tags: (x.temas || []).map((t) => [TEMA_TXT[t.tema] || t.tema, t.tono === 'neg' ? 1 : 0]), nombra, st, d: st === 'falta' ? haceCuanto(x.fecha, ahora) : quienRespondio(x, ahora), solo }; };
  const vistas = todas.filter(f), falta = vistas.filter((x) => estadoDe(x) === 'falta'), bajas = falta.filter((x) => x.estrellas <= 2);
  const peores = [...new Set(bajas.map((x) => x.estrellas))].sort();
  const conteos = { todas: vistas.length, porResp: falta.length, resp: vistas.length - falta.length, porRespBajas: bajas.length,
    porRespPeor: peores.length === 1 ? `${peores[0]} ${peores[0] === 1 ? 'estrella' : 'estrellas'}` : '1 o 2 estrellas' };
  // the review open: the one asked for if it is on the list or waiting, else (computer) the first waiting, else none
  const elegida = todas.find((x) => x.id === sel) || null;
  const temaNeg = new Map((r.temas || []).map((t) => [t.tema, t.neg]));
  const enPer = r.rango === 'todo' ? 'en total' : r.rango === '365' ? 'en estos 12 meses' : 'en estos 90 días';
  const ficha = elegida && (() => { const x = elegida, st = estadoDe(x), dias = diasDe(x.fecha, ahora);
    const otras = (x.temas || []).filter((t) => t.tono === 'neg' && (temaNeg.get(t.tema) || 0) >= 2).map((t) => `${TEMA_TXT[t.tema]}: ${temaNeg.get(t.tema)} reseñas en contra ${enPer}`);
    return { id: x.id, dia: fechaLista(x.fecha, ahora), hace: haceCuanto(x.fecha, ahora), fuente: FUENTE_TXT[x.fuente] || 'Google', e: x.estrellas, nombre: soloEstrellas(x) ? 'Solo calificación' : x.autor || 'Anónimo', st,
      meta: [origenDe(x), GRUPO_TXT[x.grupo], OCASION_TXT[x.ocasion]].filter(Boolean),
      alerta: st === 'falta' && x.estrellas <= 2 ? `${x.estrellas === 1 ? 'Una estrella' : 'Dos estrellas'} y ${dias <= 1 ? 'un día' : `${dias} días`} sin respuesta. <b>Contéstala hoy.</b>` : '',
      texto: x.texto || '', tags: [...(x.temas || []).map((t) => [TEMA_TXT[t.tema] || t.tema, t.tono === 'neg' ? 1 : 0]), ...personas(x).map((p) => [p.rol ? `${p.nombre}, ${p.rol.toLowerCase()}` : p.nombre, p.tono === 'neg' ? 1 : 0])],
      borrador: x.borrador || '', respuesta: x.respuesta || '', respondio: st === 'falta' ? '' : quienRespondio(x, ahora),
      notas: otras.length ? [['Otras veces que se dijo', `${otras.join('. ')}.`]] : [] }; })();
  // the band
  const com = (r.comensales || []).filter((c) => c.comensales), enBanda = r.rango === '90' ? com.slice(-3) : com;
  const sumR = enBanda.reduce((a, c) => a + c.resenas, 0), sumC = enBanda.reduce((a, c) => a + c.comensales, 0);
  const meses = (r.porMes || []).map((m) => [MES_CORTO[Number(m.mes.slice(5, 7)) - 1], m.promedio == null ? '' : m.promedio.toFixed(1), m.altas ?? m.n - m.negativas, m.bajas ?? m.negativas]);
  const anios = new Set((r.porMes || []).map((m) => m.mes.slice(0, 4)));
  // the Qué dicen page, from the period's reviews
  const cuenta = (xs) => { const m = new Map(); for (const x of xs) if (x) m.set(x, (m.get(x) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
  const bajasP = periodo.filter((x) => x.estrellas <= 3);
  const bajasTemas = cuenta(bajasP.flatMap((x) => (x.temas || []).filter((t) => t.tono === 'neg').map((t) => t.tema))).slice(0, 3).map(([t]) => TEMA_DE[t] || t);
  const citas = []; for (const t of [...(r.temas || [])].sort((a, b) => b.neg - a.neg).filter((t) => t.neg && t.quejas.length).slice(0, 2)) citas.push([TEMA_TXT[t.tema], t.quejas[0].cita, t.quejas[0].estrellas, 1]);
  // two against and two for, each theme once
  for (const t of [...(r.temas || [])].sort((a, b) => b.pos - a.pos).filter((t) => t.pos && t.elogios.length && !citas.some((c) => c[0] === TEMA_TXT[t.tema])).slice(0, 4 - citas.length)) citas.push([TEMA_TXT[t.tema], t.elogios[0].cita, t.elogios[0].estrellas, 0]);
  const lugar = (x) => (x.pais && x.pais !== 'México' ? x.pais : x.origen || x.pais);
  const mesActual = fechaHora(ahora).slice(0, 7);
  return { RESENAS: limpio({
    rango: r.rango || '90', leido: rs.actualizadoGoogle ? `Google, leído ${haceMin(rs.actualizadoGoogle, ahora)}` : 'Google', pestana, filtro: filtro || undefined,
    conectado: !!(r.google && r.google.conectada && r.yo && r.yo.gerencia), exactas: !!(r.google && r.google.conectada),
    google: rs.promedioGoogle == null ? null : Math.round(rs.promedioGoogle * 10) / 10, total: rs.totalGoogle, n: rs.n || 0, prom: rs.promedio, antes: rs.antes ? rs.antes.promedio : null,
    porMil: sumC ? Math.round((sumR / sumC) * 1000) : null, respPct: rs.respondidas ?? null, porRespTotal: rs.porResponder ?? 0,
    meses, anio: anios.size === 1 ? [...anios][0] : undefined,
    resenas: vistas.map(fila), conteos,
    filtros: [['5 estrellas', periodo.filter(FILTROS.cinco).length], ['4 estrellas', periodo.filter(FILTROS.cuatro).length], ['3 o menos', periodo.filter(FILTROS.bajas).length], ['Con comentario', periodo.filter(FILTROS.comentario).length], ['Nombran a alguien', periodo.filter(FILTROS.nombran).length]],
    soloCalif: periodo.filter((x) => !x.texto).length,
    sel: ficha || null,
    dist: (r.distribucion || []).map((d) => [d.estrellas, d.n]), bajasTemas,
    temas: (r.temas || []).map((t) => [TEMA_TXT[t.tema] || t.tema, t.pos, t.neg]),
    equipo: (r.personal || []).filter((p) => !noEsNombre(p.nombre)).slice(0, 10).map((p) => [p.nombre, p.rol || '', p.menciones, p.pos, p.neg, p.estrellas == null ? '–' : p.estrellas.toFixed(1)]),
    nombran: periodo.filter(FILTROS.nombran).length, citas,
    origen: { n: periodo.filter((x) => x.pais || x.origen).length, xs: cuenta(periodo.map(lugar)).slice(0, 5) },
    ocasiones: cuenta(periodo.map((x) => OCASION_TXT[x.ocasion])).slice(0, 5), grupos: cuenta(periodo.map((x) => GRUPO_TXT[x.grupo])).slice(0, 5),
    comensales: com.slice(-3).map((c) => [`${May1(MES_LARGO[Number(c.mes.slice(5, 7)) - 1])}${c.mes === mesActual ? ', va' : ''}`, c.resenas, c.comensales.toLocaleString('en-US'), c.porMil.toFixed(1)]),
    notas: {},
  }) };
}
// "hace 40 min", "hace 2 h", "hace 3 días": how long ago a source was read
const haceMin = (ms, ahora) => { const m = Math.max(0, Math.round((ahora - ms) / 60_000)); if (m < 1) return 'hace un momento'; if (m < 60) return `hace ${m} min`; const h = Math.round(m / 60); if (h < 24) return `hace ${h} h`; return haceCuanto(ms, ahora); };

// ---------- Mensajes ----------
// The inbox's teams in the API (src/conversaciones.js EQUIPOS) and in the kit (its EQ, which names the colours).
const EQUIPO_KIT = { eventos: 'eventos', visitas: 'visitas', reservas: 'reservas', vinos: 'vinos', marketing: 'prensa', general: 'otros', proveedores: 'proveedores' };
const ORDEN_EQ = ['eventos', 'visitas', 'reservas', 'vinos', 'prensa', 'otros', 'proveedores'];
const AREA_TXT = { enoturismo: 'Enoturismo', restaurante: 'Restaurante', eventos: 'Eventos', vino: 'Vino menudeo', mayoreo: 'Vino mayoreo', club: 'Club', operador: 'Operadores', proveedor: 'Proveedores', prensa: 'Prensa', otro: 'Otro' };
const AREA_EQ = { enoturismo: 'visitas', operador: 'visitas', restaurante: 'reservas', eventos: 'eventos', vino: 'vinos', mayoreo: 'vinos', club: 'vinos', prensa: 'prensa', proveedor: 'proveedores', otro: 'otros' };
const PERSONA = { luis: 'Luis Quezada', melanie: 'Melanie Harris', eric: 'Eric Maycotte', michael: 'Michael Dunlop', diana: 'Diana González', carlos: 'Carlos Tapia', joseluis: 'José Luis Zamora' };
const PERSONA_CORTO = { joseluis: 'José Luis' };
const FUENTE_C = { 'Widget or Iframe': 'Sitio web', API: 'Sitio web', Instagram: 'Instagram', Messenger: 'Messenger', WhatsApp: 'WhatsApp', 'Correo bodega': 'Correo' };
const INBOX_META = { Instagram: 'https://business.facebook.com/latest/inbox/instagram_direct', Messenger: 'https://business.facebook.com/latest/inbox/messenger' };
const ETAPA_TXT = { nuevo: 'Por atender', pendiente: 'Por atender', contactado: 'Contactado', propuesta: 'Propuesta enviada', ganada: 'Ganada', perdida: 'Perdida', resuelto: 'Resuelta', descartado: 'Ignorada' };
const QUIEN_C = { evento: 'Evento o grupo', operador: 'Operador de tours', proveedor: 'Proveedor', prensa: 'Prensa' };
const PIPE = new Set(['contactado', 'propuesta']);
/** The stages a conversation can be moved to, by its type, as the API takes them: [[value, name]]. */
export const ETAPAS_C = { venta: [['pendiente', 'Por atender'], ['contactado', 'Contactado'], ['propuesta', 'Propuesta enviada'], ['ganada', 'Ganada'], ['perdida', 'Perdida'], ['resuelto', 'Resuelta: solo era una consulta'], ['descartado', 'Ignorar: spam o no aplica']],
  reserva: [['pendiente', 'Por atender'], ['contactado', 'Contactado'], ['ganada', 'Ganada: reservó'], ['perdida', 'Perdida: no reservó'], ['resuelto', 'Resuelta: solo era una consulta'], ['descartado', 'Ignorar: spam o no aplica']],
  servicio: [['pendiente', 'Por atender'], ['contactado', 'En seguimiento'], ['resuelto', 'Resuelta'], ['descartado', 'Ignorar: spam o no aplica']],
  proveedor: [['pendiente', 'Por atender'], ['resuelto', 'Resuelta: pasada a quien corresponde'], ['descartado', 'Ignorar: spam o no aplica']] };
export const PERSONAS_C = PERSONA;
/** The Gmail thread of an email that came into the winery's inbox (its id is gm:<thread>), signed in as that inbox. */
export const hiloGmail = (id) => (/^gm:[0-9a-f]+$/i.test(String(id || '')) ? `https://accounts.google.com/AccountChooser?Email=bodega.dosbuhos%40gmail.com&continue=${encodeURIComponent(`https://mail.google.com/mail/u/?authuser=bodega.dosbuhos@gmail.com#all/${String(id).slice(3)}`)}` : '');
// A message as a person reads it (Eric, 20 Dec 2026): its own paragraphs and line breaks, no forward header, subject line
// or phone and legal footers, and an email's line wraps joined again. A forward also says who wrote it and when.
const FIN_FIRMA = /^(enviado desde mi|sent from my|get outlook for|obtener outlook para)\b/i;
const AVISO_LEGAL = /^\s*(aviso de (privacidad|confidencialidad)|confidentiality notice|this (e-?mail|message) (and any attachments )?(is|contains|may contain) (confidential|privileged)|este (correo|mensaje)[^\n]{0,60}(confidencial|informaci[oó]n privilegiada))/i;
export function limpiarMensaje(t, correo) {
  let s = String(t || '').replace(/\r\n?/g, '\n'), interno = false, reenvio = null;
  const marca = /^\s*\[Interno, no le llegó al cliente\]\s*/.exec(s);
  if (marca) { interno = true; s = s.slice(marca[0].length); }
  if (correo) s = s.replace(/^Asunto: [^\n]*\n/, '');
  const fw = /-{3,}\s*(?:Forwarded message|Mensaje reenviado)\s*-{3,}[ \t]*\n/i.exec(s);
  if (fw) {
    const antes = s.slice(0, fw.index).trim(), resto = s.slice(fw.index + fw[0].length), fin = resto.search(/\n[ \t]*\n/);
    const cab = fin >= 0 ? resto.slice(0, fin) : resto;
    const de = /(?:^|\n)(?:From|De):[ \t]*([^\n<]*)(?:<([^>\n]+)>)?/i.exec(cab), cuando = /(?:^|\n)(?:Date|Fecha):[ \t]*([^\n]+)/i.exec(cab);
    reenvio = { de: de ? de[1].replace(/["']/g, '').trim() || (de[2] || '').trim() : '', correo: de && de[2] ? de[2].trim() : '', fecha: cuando ? cuando[1].trim() : '' };
    s = `${antes ? `${antes}\n\n` : ''}${fin >= 0 ? resto.slice(fin) : ''}`;
  }
  const lineas = [];
  for (const l of s.split('\n')) { if (FIN_FIRMA.test(l.trim()) || AVISO_LEGAL.test(l)) break; lineas.push(l.replace(/\s+$/, '')); }
  let texto = lineas.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (correo) texto = texto.split(/\n{2,}/).map((p) => p.split('\n').reduce((a, l, i, xs) => (i === 0 ? l
    : xs[i - 1].length >= 60 && l.trim() && !/^\s*([-•*>]\s|\d+[.)]\s)/.test(l) ? `${a} ${l.trim()}` : `${a}\n${l}`), '')).join('\n\n');
  return { texto, interno, reenvio };
}
const plano = (x) => String(x || '').replace(/\s+/g, ' ').trim().toLowerCase();
const fechaCorta = (ms, ahora) => { const f = local(ms); return `${f.getUTCDate()} ${MES_CORTO[f.getUTCMonth()]}${f.getUTCFullYear() !== local(ahora).getUTCFullYear() ? ` ${f.getUTCFullYear()}` : ''}`; };
// "Hoy", "Ayer", "15 dic": no weekday abbreviation, which reads as a month ("Mar 15" is martes, not March; Eric, 16 Dec)
const llegoDia = (ms, ahora) => { const d = diasDe(ms, ahora); return d <= 0 ? 'Hoy' : d === 1 ? 'Ayer' : fechaCorta(ms, ahora); };
const dias = (n) => `${n} ${n === 1 ? 'día' : 'días'}`;
const corto = (k) => PERSONA_CORTO[k] || primerNombre(PERSONA[k] || '');
const cuantasC = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const yLista = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);
// The stage as the kit draws it (its ST): late, new, wrote again, in contact, proposal, follow-up, won, lost, resolved, ignored.
const stDe = (f) => { const e = f.estado || 'nuevo';
  if (e === 'ganada') return 'ganada'; if (e === 'perdida') return 'perdida'; if (e === 'resuelto') return 'resuelta'; if (e === 'descartado') return 'ignorada';
  if (PIPE.has(e)) return f.escribio ? 'denuevo' : e === 'contactado' && f.tipo === 'servicio' ? 'seguimiento' : e;
  return f.sinRespuesta ? 'tarde' : 'nueva'; };
// What the list says under the stage: how long it waits, when it was last moved and by whom, how it closed.
const detalleDe = (f, st, ahora) => { const q = corto(f.asignado);
  if (st === 'tarde') return `hace ${dias(f.sinRespuesta)}`;
  if (st === 'nueva') return `llegó ${haceMin(f.fecha, ahora)}`;
  if (st === 'denuevo') { const d = diasDe(f.fecha, ahora), dia = d <= 0 ? 'hoy' : d === 1 ? 'ayer' : d < 7 ? fechaLarga(f.fecha, ahora) : ''; return dia ? `${dia}, ${hhmm(f.fecha)}` : fechaCorta(f.fecha, ahora); }
  if (f.sinMovimiento) return `sin movimiento, ${dias(f.sinMovimiento)}`;
  if (['ganada', 'perdida', 'resuelta', 'ignorada'].includes(st)) return st === 'perdida' && f.nota && f.nota.length <= 40 ? f.nota.replace(/\.$/, '') : [q, f.estadoEn ? fechaLarga(f.estadoEn, ahora) : ''].filter(Boolean).join(', ');
  return [q, f.estadoEn ? haceCuanto(f.estadoEn, ahora) : ''].filter(Boolean).join(', '); };

/**
 * The Mensajes pages' data (the kit's CONVERSACIONES, described in kit/mensajes-muestra.mjs) from one answer of
 * /api/conversaciones?dias= and, for the conversation on screen, one of /api/conversacion?id=.
 * pestana: Todas | Por atender | En contacto | Cerradas; equipo: a team chip pressed (kit key) or ''; resolver: the
 * list of what needs a person now; sel: the id of the conversation on screen.
 */
// ---------- Mensajes → Equipos and Tito, from the report (they used to open the previous app) ----------
const SERVIDOR_EQ = { eventos: 'eventos', visitas: 'visitas', reservas: 'reservas', vinos: 'vinos', prensa: 'marketing', otros: 'general', proveedores: 'proveedores' };
const diasTxt = (d) => (d <= 0 ? 'hoy' : d === 1 ? '1 día' : `${d} días`);
const horasTxt = (h) => (h == null ? '–' : h < 1 ? 'menos de 1 h' : h < 36 ? `${Math.round(h)} h` : `${Math.round(h / 24)} días`);
const TIPO_FALLA = { no_supo: 'No sabía el dato', incorrecto: 'Dio un dato equivocado', verificar: 'Dato que no se pudo confirmar', no_dio_liga: 'No dio la liga para reservar', confuso: 'Respuesta confusa', repetitivo: 'Se repitió', largo: 'Respuesta demasiado larga', robotico: 'Sonó a robot', idioma: 'Contestó en otro idioma', no_escalo: 'Debió pasar con el equipo' };
const DIAS_SEM = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
function paginaEquipos(r, ahora, dinero) {
  const abiertas = r.seguimiento || [], cerradas = r.cerradas || [], R = r.resumen || {}, eqDe = (f) => AREA_EQ[f.area] || EQUIPO_KIT[f.equipo] || 'otros';
  const atender = (f) => !['contactado', 'propuesta'].includes(f.estado), v = (f) => (dinero ? f.valor || 0 : 0), suma = (xs) => xs.reduce((a, f) => a + v(f), 0);
  const filas = ORDEN_EQ.map((k) => { const ab = abiertas.filter((f) => eqDe(f) === k), ce = cerradas.filter((f) => eqDe(f) === k), esp = ab.filter(atender);
    const d = esp.length ? Math.max(...esp.map((f) => Math.floor((ahora - (f.fecha || f.creada || ahora)) / DIA_MS))) : null, pr = (r.primera || {})[SERVIDOR_EQ[k]];
    return { k, esperan: esp.length, vieja: d == null ? '' : diasTxt(d), viejaMal: d != null && d >= 1, contacto: ab.length - esp.length, juego: suma(ab),
      ganado: suma(ce.filter((f) => f.estado === 'ganada')), perdido: suma(ce.filter((f) => f.estado === 'perdida')), primera: horasTxt(pr ? pr.horas : null), primeraMal: !!pr && pr.horas > 24 }; })
    .filter((x) => x.esperan || x.contacto || x.juego || x.ganado || x.perdido || x.primera !== '–');
  const temasM = new Map(); for (const f of [...abiertas, ...cerradas]) { const n = AREA_TXT[f.area] || 'Otro', t = temasM.get(n) || [n, 0, 0, 0];
    if (!['ganada', 'perdida', 'resuelto', 'descartado'].includes(f.estado)) t[1] += v(f); else if (f.estado === 'ganada') t[2] += v(f); else if (f.estado === 'perdida') t[3] += v(f); temasM.set(n, t); }
  const temas = [...temasM.values()].filter((t) => t[1] + t[2] + t[3] > 0).sort((a, b) => b[1] + b[2] + b[3] - (a[1] + a[2] + a[3]));
  const quien = new Map(); for (const f of abiertas) { const p = f.asignado || ''; if (!p) continue; const x = quien.get(p) || { p, ab: 0, pa: 0, eqs: new Set(), tarde: 0, denuevo: 0, quieta: 0, cerro: 0 };
    x.ab++; if (atender(f)) x.pa++; x.eqs.add(eqDe(f)); if (f.sinRespuesta) x.tarde = Math.max(x.tarde, f.sinRespuesta); if (f.escribio) x.denuevo++; if (f.sinMovimiento) x.quieta = Math.max(x.quieta, f.sinMovimiento); quien.set(p, x); }
  for (const f of cerradas) { const p = f.asignado || ''; if (!p) continue; const x = quien.get(p) || { p, ab: 0, pa: 0, eqs: new Set(), tarde: 0, denuevo: 0, quieta: 0, cerro: 0 }; x.cerro++; x.eqs.add(eqDe(f)); quien.set(p, x); }
  const NOM_EQ = { eventos: 'Eventos', visitas: 'Visitas', reservas: 'Reservas', vinos: 'Vino y mayoreo', prensa: 'Prensa', otros: 'Otros', proveedores: 'Proveedores' };
  const gente = [...quien.values()].sort((a, b) => b.ab - a.ab || b.cerro - a.cerro).map((x) => {
    const [ojo, c] = x.tarde ? [`${x.tarde === 1 ? '1 lleva 1 día' : `1 lleva ${x.tarde} días`} sin respuesta`, 'mal'] : x.denuevo ? [`${x.denuevo} ${x.denuevo === 1 ? 'escribió' : 'escribieron'} de nuevo`, 'mal'] : x.quieta ? [`1 lleva ${x.quieta} días sin movimiento`, 'av'] : ['', ''];
    return [PERSONA[x.p] || x.p, [...x.eqs].map((k) => NOM_EQ[k] || 'Otros').join(', '), x.ab, x.pa, ojo, x.cerro, c]; });
  const canales = (r.canales || []).filter((c) => c.total).map((c) => [c.canal, c.total, c.equipo]);
  const juego = suma(abiertas), conValor = abiertas.filter((f) => v(f)).length;
  const ganadas = R.ganadas || 0, perdidas = R.perdidas || 0, resueltas = cerradas.filter((f) => f.estado === 'resuelto').length;
  const ganado = dinero ? (R.valor && R.valor.ganado) || 0 : 0, perdido = dinero ? (R.valor && R.valor.perdido) || 0 : 0;
  // one line on the table: who holds most of the money and who takes longest to answer
  const masDinero = [...filas].sort((a, b) => b.juego - a.juego)[0], lento = filas.filter((x) => x.primeraMal).sort((a, b) => parseFloat(b.primera) - parseFloat(a.primera))[0];
  const NOMBRE = { eventos: 'Eventos', visitas: 'Visitas y operadores', reservas: 'Reservas', vinos: 'Vino y mayoreo', prensa: 'Marketing y prensa', otros: 'Otros', proveedores: 'Proveedores' };
  const dice = [dinero && masDinero && juego ? `${NOMBRE[masDinero.k]} tiene ${Math.round((masDinero.juego / juego) * 100)}% del dinero en juego.` : '', lento ? `${NOMBRE[lento.k]} es el que más tarda en dar la primera respuesta: ${lento.primera}.` : 'Ningún equipo tarda más de un día en dar la primera respuesta.'].filter(Boolean).join(' ');
  const grandes = abiertas.filter((f) => v(f) >= 300000);
  return { juego, conValor, ganado, perdido, ganadas, perdidas, resueltas, filas, temas, gente, canales, dice, dinero,
    juegoSub: `En ${conValor} conversaciones abiertas.${grandes.length ? ` ${grandes.length === 1 ? 'Una' : grandes.length} de más de $300 mil ${grandes.length === 1 ? 'hace' : 'hacen'} ${milP(suma(grandes))}.` : ''}`,
    periodo: `en ${r.dias} días` };
}
function paginaTito(r, ahora) {
  const R = r.resumen || {}, cal = R.calificadas || 0, tend = r.tendencia || [];
  const sem = tend.map((t) => t.puntaje), conDatos = sem.filter((x) => x != null);
  const ejes = tend.map((t, i) => [i, i === tend.length - 1 ? 'esta semana' : (() => { const f = new Date(`${t.semana}T12:00:00Z`); return `${f.getUTCDate()} ${MES_CORTO[f.getUTCMonth()]}`; })()]).filter(([i]) => i === tend.length - 1 || i % 3 === 0);
  const fallas = (r.arreglos || []).slice(0, 5).map((a) => [TIPO_FALLA[a.tipo] || a.tipo, a.n, (a.ejemplos[0] || {}).cita || '', (a.ejemplos[0] || {}).arreglo || '', (a.ejemplos[0] || {}).id || '']);
  const preg = (r.temas || []).filter((t) => t.puntaje != null).slice(0, 8).map((t) => [t.tema, t.puntaje, t.n]);
  const areas = (r.areas || []).slice(0, 8).map((a) => [AREA_TXT[a.area] || 'Otro', a.n, a.cola]);
  const FUENTE = { website: 'Sitio web', instagram: 'Instagram', messenger: 'Messenger' };
  const malos = (r.conversaciones || []).filter((f) => f.canal !== 'correo' && f.calificada && f.puntaje != null && f.puntaje <= 2 && !f.fueraDeTema).slice(0, 8).map((f) => { const d = new Date(f.fecha - 6 * 3_600_000);
    return [FUENTE[String(f.fuente || '').toLowerCase()] || f.fuente || 'Chat', `${DIAS_SEM[d.getUTCDay()]} ${d.getUTCDate()}`, f.pregunta || f.tema || 'Sin resumen', f.id]; });
  const ult = r.estado && r.estado.ultima;
  return { nota: R.puntaje, cal, bien: R.bien || 0, medias: R.regular || 0, mal: R.malas || 0, conEquipo: R.conEquipo || 0, chats: cal, sem, ejes,
    hace12: conDatos.length ? conDatos[0] : null, fallas, preg, areas, malos, leido: ult ? `Leído de Chatbase ${haceMin(ult, ahora)}.` : 'Chatbase sin leer todavía.' };
}
// pesos the way the headers say them ($1.19 M, $480 mil)
const milP = (n) => (n >= 1e6 ? `$${(n / 1e6).toFixed(2)} M` : n >= 1000 ? `$${Math.round(n / 1000)} mil` : `$${n}`);
export function adaptarConversaciones(r, det, { ahora, pestana = 'Todas', equipo = '', resolver = false, enfria = false, sel = '', orden = 'nuevas' } = {}) {
  const yo = r.yo || {}, dinero = !!yo.ventas, R = r.resumen || {};
  const periodo = `en estos ${r.dias} días`;
  const fila = (f) => { const st = stDe(f), k = AREA_EQ[f.area] || EQUIPO_KIT[f.equipo] || 'otros';
    return { id: f.id, dia: llegoDia(f.creada || f.fecha, ahora), hora: hhmm(f.creada || f.fecha), nombre: f.nombre || 'Sin nombre', canal: f.canal === 'manual' ? 'Agregada a mano' : FUENTE_C[f.fuente] || (f.canal === 'correo' ? 'Correo' : f.fuente || 'Chat'),
      quiere: f.pregunta || f.resumen || '', eq: k, tema: AREA_TXT[f.area] || 'Otro', dueno: PERSONA[f.asignado] || '', duenoCorto: corto(f.asignado), valor: dinero ? f.valor || 0 : 0,
      st, d: detalleDe(f, st, ahora), av: !!f.sinMovimiento, cerrada: ['ganada', 'perdida', 'resuelta', 'ignorada'].includes(st), _f: f }; };
  // open ones by when they arrived, the newest first unless the oldest are asked for (Eric, 16 Dec: what is new must
  // not get lost under old ones); closed ones as they closed, the latest first
  const llego = (x) => x._f.creada || x._f.fecha, sentido = orden === 'antiguas' ? 1 : -1;
  const abiertas = (r.seguimiento || []).map(fila).sort((a, b) => sentido * (llego(a) - llego(b))), cerradas = (r.cerradas || []).map(fila);
  const esAtender = (x) => ['tarde', 'nueva'].includes(x.st), urge = (x) => x.st === 'tarde' || x.st === 'denuevo' || x.av;
  const deEquipo = (x) => !equipo || x.eq === equipo;
  const vAt = abiertas.filter((x) => esAtender(x) && deEquipo(x)), vCo = abiertas.filter((x) => !esAtender(x) && deEquipo(x)), vCe = cerradas.filter(deEquipo);
  // Todas shows the four closed most recently; Cerradas shows them all
  // enfria: only the ones with no movement (the header's "Se está enfriando"), shown where Por resolver shows
  if (enfria) resolver = true;
  const lista = enfria ? abiertas.filter((x) => x.av) : resolver ? abiertas.filter(urge) : pestana === 'Por atender' ? vAt : pestana === 'En contacto' ? vCo : pestana === 'Cerradas' ? vCe : [...vAt, ...vCo, ...vCe.slice(0, 4)];
  const tarde = abiertas.filter((x) => x.st === 'tarde').length, denuevo = abiertas.filter((x) => x.st === 'denuevo').length, quieta = abiertas.filter((x) => x.av).length;
  const nUrge = abiertas.filter(urge).length;
  // the hero: who has waited longest for a first reply
  const espera = abiertas.filter(esAtender).sort((a, b) => a._f.fecha - b._f.fecha), vieja = espera[0];
  const cuanto = vieja ? (vieja._f.sinRespuesta ? dias(vieja._f.sinRespuesta) : haceMin(vieja._f.fecha, ahora).replace(/^hace /, '')) : '';
  const hoyN = espera.slice(1).filter((x) => diasDe(x._f.fecha, ahora) <= 0).length;
  const otras = espera.length > 1 && hoyN === espera.length - 1 ? (hoyN === 1 ? ' La otra escribió hoy.' : ` Las otras ${hoyN} escribieron hoy.`) : '';
  const heroe = vieja ? `La que más lleva: ${vieja.nombre}, ${cuanto}, en ${vieja.tema}.${otras}` : 'Nadie espera la primera respuesta.';
  const heroeTel = vieja ? `La que más lleva: ${cuanto}, en ${vieja.tema}.` : 'Nadie espera.';
  const porEq = new Map(); for (const x of abiertas) porEq.set(x.eq, (porEq.get(x.eq) || 0) + 1);
  const chats = R.calificadas || 0, solo = R.titoSolo || 0;
  const ult = [r.estado && r.estado.ultima, R.correo && R.correo.ultima].filter(Boolean);
  const leido = ult.length ? `Chat y correo, leídos ${haceMin(Math.min(...ult), ahora)}` : 'Chat y correo sin leer todavía';
  const SC = (r.semanas || []).map((s) => { const f = new Date(`${s.semana}T12:00:00Z`); return [`${f.getUTCDate()} ${MES_CORTO[f.getUTCMonth()]}`, s.equipo, s.tito]; });
  const CONVERSACIONES = {
    rango: String(r.dias), titulo: `Últimos ${r.dias} días`, periodo, leido, sinDinero: !dinero, orden, canales: 'Sitio web, Instagram, Messenger y correo.',
    atender: abiertas.filter(esAtender).length, heroe, heroeTel,
    contacto: abiertas.filter((x) => !esAtender(x)).length, sinMov: quieta,
    juego: dinero ? abiertas.reduce((a, x) => a + x.valor, 0) : 0, conValor: dinero ? abiertas.filter((x) => x.valor).length : 0,
    ganadas: R.ganadas || 0, ventas: (R.ganadas || 0) + (R.perdidas || 0), ganado: dinero ? (R.valor && R.valor.ganado) || 0 : 0,
    abiertas: abiertas.length, enfria: dinero ? abiertas.filter((x) => x.av).reduce((a, x) => a + x.valor, 0) : 0,
    // the period's funnel (server: each lead counted up to the furthest stage it reached); pesos only for those who see money
    embudo: Object.fromEntries(Object.entries(r.embudo || {}).map(([k, x]) => [k, { n: x.n || 0, valor: dinero ? x.valor || 0 : 0 }])),
    tito: { pct: chats ? Math.round((solo / chats) * 100) : null, chats, solo },
    semanas: SC,
    conteos: { todas: vAt.length + vCo.length + vCe.length, atender: vAt.length, contacto: vCo.length, cerradas: vCe.length }, pestana: resolver ? 'Todas' : pestana,
    equipos: ORDEN_EQ.filter((k) => porEq.get(k)).map((k) => [k, porEq.get(k)]), equipo, resolver,
    grupoResolver: enfria ? ['Se está enfriando', `${quieta} sin movimiento hace más de 5 días${dinero && abiertas.some((x) => x.av && x.valor) ? `, ${milP(abiertas.filter((x) => x.av).reduce((a, x) => a + x.valor, 0))} en juego` : ''}`] : null,
    filas: lista.map(({ _f, ...x }) => x),
    cerradasN: { ganadas: vCe.filter((x) => x.st === 'ganada').length, perdidas: vCe.filter((x) => x.st === 'perdida').length, resueltas: vCe.filter((x) => x.st === 'resuelta' || x.st === 'ignorada').length },
    otrosCorreos: (R.correo && R.correo.otros) || 0,
    equiposPag: paginaEquipos(r, ahora, dinero), titoPag: paginaTito(r, ahora),
    porResolver: { n: nUrge, sub: yLista([[tarde, 'sin respuesta', 'sin respuesta'], [denuevo, 'escribió de nuevo', 'escribieron de nuevo'], [quieta, 'sin movimiento', 'sin movimiento']].filter(([n]) => n).map(([n, a, b]) => `${n} ${n === 1 ? a : b}`)) },
    sel: null,
  };
  // the card of the conversation on screen: its row in either list, and what the detail adds
  // a chat Tito handled alone, opened from Tito's page (Eric, 21 Dec 2026: "bring me into the bandeja view for that item
  // so that I can intervene"): it is in neither list, so its card comes from the detail just read
  const suelta = !!(sel && det && det.id === sel && ![...abiertas, ...cerradas].some((y) => y.id === sel));
  const x = [...abiertas, ...cerradas].find((y) => y.id === sel) || (suelta ? fila(det) : null);
  if (x) { const f = x._f, d = det && det.id === x.id ? det : null, c = String(f.contacto || ''), correo = /@/.test(c) ? c : '', dig = c.replace(/\D/g, '');
    const botones = [];
    if (!correo && dig.length >= 10) { const wa = dig.length === 10 ? `52${dig}` : dig;
      const hola = `Hola${f.nombre ? ` ${primerNombre(f.nombre)}` : ''}, te escribimos de Dos Búhos por tu mensaje${f.pregunta ? ` sobre ${f.pregunta.charAt(0).toLowerCase()}${f.pregunta.slice(1)}` : ''}. ¿Te ayudamos?`;
      botones.push({ tipo: 'wa', texto: 'Responder por WhatsApp', liga: `https://wa.me/${wa}?text=${encodeURIComponent(hola)}` }, { tipo: 'tel', texto: 'Llamar', liga: `tel:+${wa}` }); }
    const hilo = hiloGmail(f.id);
    if (hilo) botones.push({ tipo: 'correo', texto: botones.length ? 'Correo' : 'Responder el correo', liga: hilo });
    else if (correo) botones.push({ tipo: 'correo', texto: botones.length ? 'Correo' : 'Responder por correo', liga: `mailto:${correo}?subject=${encodeURIComponent('Dos Búhos')}` });
    if (INBOX_META[f.fuente]) botones.push({ tipo: 'canal', texto: f.fuente, liga: INBOX_META[f.fuente] });
    const notas = [botones[0] && botones[0].tipo === 'wa' ? 'El mensaje sale escrito con su nombre y lo que pidió; lo puedes cambiar antes de mandarlo.' : '', INBOX_META[f.fuente] ? `${f.fuente} solo lo abre Diana.` : ''].filter(Boolean);
    const hist = (d && d.historial) || [], cuando = (e) => { const h = hist.filter((y) => y.estado === e).sort((a, b) => a.en - b.en)[0]; return h ? fechaCorta(h.en, ahora) : ''; };
    const cerrada = ['ganada', 'perdida', 'resuelto', 'descartado'].includes(f.estado);
    const alerta = suelta && !f.estado ? `Tito la atendió solo y no pasó al equipo${f.puntaje != null && f.puntaje <= 2 ? `; Claude le dio ${f.puntaje} de 5` : ''}. <b>Si hace falta, contéstale aquí o cámbiala de etapa y entra a la lista.</b>`
      : x.st === 'tarde' ? `Lleva ${dias(f.sinRespuesta)} sin respuesta. <b>Contéstale hoy y anota en qué quedó.</b>`
      : x.st === 'denuevo' ? `Escribió de nuevo ${haceCuanto(f.fecha, ahora)}. <b>Contéstale y anota en qué quedó.</b>`
      : f.sinMovimiento ? `Sin movimiento hace ${dias(f.sinMovimiento)}. <b>Escríbele y anota en qué quedó.</b>` : '';
    const msgs = d && Array.isArray(d.mensajes) ? d.mensajes.filter((m) => m && m.t) : [];
    const quienU = primerNombre(f.nombre) || (f.canal === 'correo' ? 'Escribió' : 'Visitante');
    // 'a': the team wrote it (from Pulso or Meta's inbox); 'b': Tito
    // Each bubble: who, a small line with when and (for email) from which address, and the cleaned text. An internal
    // forward that only repeats the guest's email shrinks to one line instead of a second copy.
    const esCorreo = f.canal === 'correo', suyos = [];
    const mensajes = msgs.slice(-8).map((m) => {
      const L = limpiarMensaje(m.t, esCorreo), quien = m.r === 'u' ? quienU : L.interno ? 'Dos Búhos, interno' : esCorreo || m.r === 'a' ? 'Dos Búhos' : 'Tito';
      let texto = L.texto;
      if (m.r === 'u') suyos.push(plano(texto));
      else if (L.interno && L.reenvio && texto && suyos.some((x) => x.includes(plano(texto).slice(0, 160)))) texto = `Reenvió al equipo el correo de ${L.reenvio.de || quienU}.`;
      const cuando = m.f ? `${fechaCorta(m.f, ahora)}, ${hhmm(m.f)}` : '';
      const meta = [esCorreo && m.d && m.r === 'u' ? m.d : '', cuando].filter(Boolean).join(', ');
      return [quien, texto.slice(0, 4000), m.r !== 'u', meta];
    }).filter((x) => x[1]);
    CONVERSACIONES.sel = { id: x.id, dia: x.dia, hora: x.hora, canal: x.canal, st: x.st, nombre: x.nombre, eq: x.eq, tema: x.tema,
      meta: [QUIEN_C[f.quien] ? `<span>${QUIEN_C[f.quien]}</span>` : '', f.prioridad === 'alta' ? '<span>Prioridad alta</span>' : ''].filter(Boolean),
      alerta, quiere: f.resumen && f.resumen !== f.pregunta ? f.resumen : f.pregunta || '', botones, nota: notas.join(' '),
      tiene: { nombre: PERSONA[f.asignado] || '', por: f.asignado ? (f.rutaPor && !/^Pulso|^Antes/.test(f.rutaPor) ? `Se la dio ${f.rutaPor.split(' ')[0]}.` : (f.area && f.area !== 'otro' ? `Pulso se la dio por ser de ${AREA_TXT[f.area] || 'Otro'}.` : 'Pulso se la dio: no es de ningún equipo.')) : '' },
      recorrido: [['Llegó', fechaCorta(f.creada || f.fecha, ahora)], ['Asignada', f.rutaEn ? fechaCorta(f.rutaEn, ahora) : f.asignado ? fechaCorta(f.creada || f.fecha, ahora) : ''], ['Contactada', cuando('contactado')], ...(f.tipo === 'venta' ? [['Propuesta', cuando('propuesta')]] : []), ['Cerrada', cerrada && f.estadoEn ? fechaCorta(f.estadoEn, ahora) : '']],
      etapa: ETAPA_TXT[f.estado] || 'Por atender', tipo: f.tipo || 'venta', estado: f.estado || 'nuevo', asignado: f.asignado || '',
      valor: dinero && f.valor ? { n: f.valor, por: f.valorFijo ? 'Lo puso el equipo.' : 'Estimado por Claude.' } : null, conValor: dinero,
      contacto: c ? c.split(/\s*[,;]\s*/).filter(Boolean) : [], conoce: f.unidas ? `Escribió ${f.unidas + 1} veces por lo mismo.` : f.duplicado ? `También escribió por ${f.duplicado.canal === 'correo' ? 'correo' : 'chat'}.` : '',
      mensajes, sinMensajes: d && !msgs.length ? (d.borrada ? 'La conversación ya no está guardada.' : 'Sin mensajes guardados.') : '' };
    // the reply (the app only: the frames have none): the draft, and the way it goes out, by how the person wrote
    const wa = botones.find((b) => b.tipo === 'wa'), cor = botones.find((b) => b.tipo === 'correo'), meta = botones.find((b) => b.tipo === 'canal');
    const borr = (d && d.borrador) || '';
    // Instagram and Messenger are answered where the person wrote, even when they left an email or a phone with Tito
    const principal = meta && /^(Instagram|Messenger)$/.test(f.fuente) ? { tipo: 'canal', texto: `Copiar y abrir ${f.fuente}`, liga: meta.liga }
      : f.canal === 'correo' && cor ? { tipo: 'correo', texto: hilo ? 'Copiar y abrir el correo' : 'Abrir el correo con la respuesta', liga: cor.liga }
      : wa ? { tipo: 'wa', texto: 'Mandar por WhatsApp', liga: wa.liga.replace(/\?.*$/, '') }
      : cor ? { tipo: 'correo', texto: hilo ? 'Copiar y abrir el correo' : 'Abrir el correo con la respuesta', liga: cor.liga }
      : meta ? { tipo: 'canal', texto: `Copiar y abrir ${f.fuente}`, liga: meta.liga } : { tipo: 'copiar', texto: 'Copiar', liga: '' };
    // sent from Pulso when bodega@ may send and the person left an email (not Instagram or Messenger: answered there)
    // hosts (Anfitrión) never send from Pulso; the no-login lists are the team's own
    const anfitrion = yo.rol === 'Anfitrión' || yo.rol === 'viewer';
    const envia = !!(R.correo && R.correo.envia) && !!correo && !anfitrion && !(meta && /^(Instagram|Messenger)$/.test(f.fuente));
    // Instagram and Messenger straight from Pulso once Meta tied the person to this conversation, inside Meta's 24 hours
    const M = d && d.meta, porMeta = !!(M && M.puede && M.abierta) && !anfitrion && /^(Instagram|Messenger)$/.test(f.fuente);
    const cierra = porMeta && M.hasta ? new Date(M.hasta - 6 * 3_600_000) : null;
    const plazo = cierra ? `Se puede contestar desde aquí hasta ${cierra.getUTCDate() !== new Date(ahora - 6 * 3_600_000).getUTCDate() ? 'mañana a las ' : 'las '}${String(cierra.getUTCHours()).padStart(2, '0')}:${String(cierra.getUTCMinutes()).padStart(2, '0')}.` : '';
    const vencida = M && M.puede && !M.abierta && !anfitrion ? `Pasaron más de 24 horas desde su último mensaje: ${f.fuente} ya no deja mandarle desde Pulso. Contéstale en ${f.fuente}.` : '';
    // Instagram and Messenger always offer to send there (Eric, 20 Dec 2026); past Meta's 24 hours, or for a chat from
    // before the connection, the button is grey and the note under it says why
    const red = /^(Instagram|Messenger)$/.test(f.fuente) && !anfitrion;
    const enviarRed = { tipo: 'enviar', ruta: 'conversacion/enviar-meta', texto: `Enviar por ${f.fuente}`, liga: '', para: f.fuente, confirma: `Confirmar: enviar por ${f.fuente}` };
    CONVERSACIONES.sel.respuesta = { texto: borr,
      principal: porMeta ? enviarRed : red ? { ...enviarRed, bloqueado: true }
        : envia ? { tipo: 'enviar', texto: 'Enviar por correo', liga: '', para: correo } : principal,
      // both always (Eric, 20 Dec 2026): send from here, or copy it and open Instagram or Messenger
      otro: red && meta ? { texto: `Copiar y abrir ${f.fuente}`, liga: meta.liga } : null,
      abrirCorreo: envia && cor ? cor.liga : '', llamar: !!wa,
      // a Tito chat Pulso hasn't tied to the person yet: it can be answered here once they write again
      nota: [borr ? 'Revísala antes de mandarla: Claude la escribe con lo que sabe Tito.' : 'Pídesela a Claude o escríbela aquí.', plazo || vencida,
        red && !porMeta && !M ? `Esta conversación es de antes de conectar ${f.fuente} con Pulso: si vuelve a escribir, se le contesta desde aquí.` : '',
        meta && !porMeta ? `${f.fuente} solo lo abre Diana.` : ''].filter(Boolean).join(' ') }; }
  return { CONVERSACIONES };
}
