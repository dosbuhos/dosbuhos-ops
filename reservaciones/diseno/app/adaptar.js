// Turns the answer of GET /api/semana (src/manifiesto.js) into the day's input the page code takes; the kit names and
// explains each piece in kit/datos-sabado.mjs. Nothing here draws. It renames, puts times on the winery's clock and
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

// Until the answer lists every table (gap E): the tables of the day's own parties, in the floor's usual order.
const AREAS = ['M', 'ARC', 'PIC', 'PIR', 'PAT', 'BAR', 'REC'];
const ordenMesa = (m) => { const [, area = m, n = '0'] = /^([A-Z]+)(\d+)$/.exec(m) || []; return [AREAS.includes(area) ? AREAS.indexOf(area) : AREAS.length, area, Number(n)]; };
const mesasDelDia = (reservas, walkins) => [...new Set([...reservas.flatMap((x) => String(x[4] || '').toUpperCase().split(/\s*[+,]\s*/)), ...walkins.map((w) => String(w[2] || '').toUpperCase())].filter(Boolean))]
  .sort((a, b) => { const x = ordenMesa(a), y = ordenMesa(b); return x[0] - y[0] || x[1].localeCompare(y[1]) || x[2] - y[2]; });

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
  const grados = ahoraC && ahoraC.temp != null ? ahoraC.temp : c && c.max, [, palabra, icono] = cielo((ahoraC && ahoraC.codigo != null ? ahoraC.codigo : c && c.codigo) ?? 3);
  const CLIMA = grados == null ? null : limpio({ grados: Math.round(grados), cielo: palabra, icono, atardece: c.atardece, lluvia: c.lluvia });
  // The week's days. The day on screen takes its booked people from its own bookings. A day already served: who came with
  // a booking when Parrot counted, and the people who came without one. From today on: the usual walk-ins still expected.
  const SEMANA = dias.filter((d) => d.abierto || d.fecha === fecha).map((d) => limpio({ fecha: d.fecha, res: d.fecha === fecha ? undefined : d.fecha < hoy && d.vinieron ? d.vinieron.conReserva : d.totales.personas,
    walk: d.fecha < hoy ? (d.vinieron ? d.vinieron.sinRest + d.vinieron.sinTours : (d.sinReservar && d.sinReservar.personas) || 0) : 0,
    normal: d.normal && d.normal.total, sinRes: d.fecha >= hoy && d.pronostico ? d.pronostico.sinReservar : undefined, muestras: d.fecha >= hoy && d.pronostico ? d.pronostico.muestras : undefined }));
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
  const unDia = (d) => { const c = d.clima, v = vivasDe(d), [, palabra, icono] = cielo((c && c.codigo) ?? 3);
    const base = { fecha: d.fecha, clima: c && c.max != null ? [icono, Math.round(c.max), palabra] : undefined, normal: d.normal && d.normal.total > 0 ? d.normal.total : undefined };
    if (d.fecha < hoy) { const p = d.vinieron;                  // a day already served: who came, by Parrot's count when there is one
      return limpio({ ...base, ...(p ? { res: p.conReserva, walk: p.sinRest + p.sinTours } : { res: d.totales.personas, walk: (d.sinReservar && d.sinReservar.personas) || 0, sinConteo: true }), noLlegaron: d.totales.noLlegaron || undefined }); }
    const usual = d.pronostico && d.pronostico.sinReservar != null ? d.pronostico.sinReservar : 0, pend = porConfirmar(d);
    const grupos = pend.filter((x) => (x.personas || 0) >= GRUPO && x.huesped && !conTel(x.huesped)).map((x) => x.personas);
    // red on the row: today and tomorrow, the bookings still to confirm; further ahead, the groups nobody can call
    const avisa = { sinConf: d.fecha <= manana && pend.length ? pend.length : undefined, grupos: d.fecha > manana && grupos.length ? grupos : undefined, grandes: v.filter((x) => (x.personas || 0) >= GRUPO).length || undefined };
    if (d.fecha === hoy) { const walk = (d.sinReservar && d.sinReservar.personas) || 0;
      return limpio({ ...base, res: gente(v.filter(llegoYa)), walk, falta: gente(v.filter((x) => !llegoYa(x))), sinRes: Math.max(0, usual - walk), ...avisa }); }
    return limpio({ ...base, falta: gente(v), sinRes: usual, ...avisa }); };
  const SEMANAS = semanas.map((r) => (r.dias || []).filter(conServicio).map(unDia));
  // what waits on other days, from the week that has today
  const dias = actual.dias || [], dm = dias.find((d) => d.fecha === manana) || semanas.flatMap((r) => r.dias || []).find((d) => d.fecha === manana);
  const filas = dm ? porConfirmar(dm).map((x) => limpio({ id: x.id, nombre: nombreDe(x), hora: x.hora, personas: x.personas || 0, mesa: x.mesa, tel: conTel(x.huesped) || undefined })) : [];
  const deLaSemana = dias.filter((d) => d.fecha > manana).flatMap((d) => porConfirmar(d).filter((x) => (x.personas || 0) >= GRUPO && x.huesped && !conTel(x.huesped)).map((x) => ({ id: x.id, fecha: d.fecha, nombre: nombreDe(x), personas: x.personas || 0 })));
  const grupos = [...deLaSemana, ...(actual.sinTelefono || []).map((g) => ({ id: g.id, fecha: g.fecha, nombre: g.nombre || 'Huésped sin nombre', personas: g.personas || 0 }))];
  const sinCerrar = dias.filter((d) => d.fecha < hoy).flatMap((d) => (d.reservas || []).filter((x) => !['completed', 'cancelled', 'no_show'].includes(x.estado)).map(() => d.fecha));
  return { SEMANAS, PENDIENTES: limpio({ manana: filas.length ? { fecha: manana, filas } : undefined, grupos: grupos.length ? grupos : undefined, abiertas: sinCerrar.length ? { n: sinCerrar.length, fecha: sinCerrar[0] } : undefined }) };
}

