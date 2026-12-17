// The kit's sample Saturday as GET /api/semana would answer it (src/manifiesto.js), with the fields the answer is still
// to gain (mapa-reservas.md, gaps A to E): the fixture the app's adapter is tested on. Every guest is invented.
import * as S from '../kit/datos-sabado.mjs';
const ms = (f, hhmm) => Date.parse(`${f}T${hhmm}:00-06:00`), cuando = (s) => (s ? ms(...s.split(' ')) : null), hoy = (t) => (t ? ms(S.DIA, t) : null);
/** The moment the sample is drawn at: 19 Dec 2026, 13:40 at the winery. */
export const AHORA_MS = ms(S.DIA, S.AHORA);
/** The kit's consumo (pesos) as /api/semana's perfil (cents). */
const perfilDe = (k) => (!k ? null : { visitas: k.visitas, neto: k.total * 100, personas: k.pp ? Math.round(k.total / k.pp) : 0, porPersona: k.pp == null ? null : k.pp * 100, alto: !!k.alto,
  estilo: k.estilo || null, llevar: k.llevar || 0, vinos: (k.vinos || []).map(([nombre, veces]) => ({ nombre, estilo: null, veces })),
  ultima: k.ultima ? { fecha: k.ultima.fecha, personas: k.ultima.personas || null, mesa: null, neto: k.ultima.total * 100,
    vinos: (k.ultima.vinos || []).map(([nombre, copas, botellas, llevar]) => ({ nombre, copas, botellas, llevar })), platos: k.ultima.platos || [], experiencias: k.ultima.exp || [] } : null });
/** The house's spend per person, from the first guest of the sample that carries it. */
const casaDe = () => { const k = S.RESERVAS.map((x) => x[7].consumo).find((c) => c && c.casa); return k ? { porPersona: k.casa * 100, alto: 130600, desde: '2026-11-04', hasta: '2026-12-18' } : null; };
export function semanaDeMuestra() {
  const reservas = S.RESERVAS.map(([hora, personas, nombre, apellido, mesa, origen, estado, o]) => ({ id: o.id, hora, personas, mesa, origen, estado,
    reservada: cuando(o.creada), confirmada: cuando(o.confirmada), llego: hoy(o.llego), sentado: hoy(o.sentado), salio: hoy(o.salio),
    huesped: { nombre: `${nombre} ${apellido}`, telefono: o.tel || null, correo: o.correo || null, ...(o.nota ? { nota: o.nota } : {}), ...(o.ocasion ? { ocasion: o.ocasion } : {}), ...(o.pide ? { solicitud: o.pide } : {}) },
    experiencia: o.exp ? { nombre: o.exp, monto: 0, seguridad: 'alta', pais: o.pais } : null,
    historial: o.visitas || o.faltas ? { visitas: o.visitas || 0, faltas: o.faltas || 0, ultima: o.ultima || ((o.antes || []).find((x) => x[3] !== 'no_show') || [null])[0],
      ...(o.antes ? { antes: o.antes.map(([fecha, p, m, x, g]) => ({ fecha, personas: p, mesa: m, estado: x === 'no_show' ? 'no_show' : 'completed', ...(g ? { neto: g * 100 } : {}) })) } : {}) } : null,
    // the guest's profile as src/perfiles.js answers it (cents), and this visit's check
    perfil: perfilDe(o.consumo), ...(o.esta ? { cuenta: { neto: o.esta.total * 100, total: Math.round(o.esta.total * 116), cuentas: 1, comensales: personas } } : {}) }));
  const vivas = reservas.filter((r) => r.estado !== 'cancelled');
  const dias = ['2026-12-14', '2026-12-15'].map((fecha) => ({ fecha, hoy: false, pasado: true, abierto: false, totales: { reservas: 0, personas: 0, canceladas: 0, noLlegaron: 0, porLlegar: 0 }, reservas: [], sinReservar: null, pronostico: null, clima: null }));
  for (const d of S.SEMANA) { const esHoy = d.fecha === S.DIA, pasado = d.fecha < S.DIA;
    dias.push({ fecha: d.fecha, hoy: esHoy, pasado, abierto: true,
      totales: { reservas: esHoy ? vivas.length : 0, personas: esHoy ? vivas.reduce((s, r) => s + r.personas, 0) : d.res, canceladas: esHoy ? reservas.length - vivas.length : 0, noLlegaron: 0, porLlegar: 0 },
      reservas: esHoy ? reservas : [],
      sinReservar: esHoy ? { visitas: S.WALKINS.length, personas: S.WALKINS.reduce((s, w) => s + w[1], 0), mesas: S.WALKINS.map(([hora, p, mesa, salio]) => ({ mesa, inicio: hoy(hora), fin: hoy(salio), personas: p })) } : pasado ? { visitas: 0, personas: d.walk, mesas: [] } : null,
      // a day already served carries Parrot's count of who came, as the API answers it; its booked people stay in totales
      vinieron: pasado ? { total: d.res + d.walk, conReserva: d.res, sinRest: d.walk, sinTours: 0, mesas: d.res + d.walk, tours: 0 } : null,
      pronostico: pasado ? null : { sinReservar: d.sinRes, muestras: d.muestras || 6, anio: null },
      clima: esHoy ? { codigo: 0, max: 26, min: 9, lluvia: 0, mm: 0, viento: 8, horas: [11, 12, 13, 14, 15, 16, 17, 18].map((h) => ({ h, codigo: 0, temp: h === 13 ? S.CLIMA.grados : 22, lluvia: 0, viento: 6 })), atardece: S.CLIMA.atardece } : null,
      normal: { total: d.normal, ...(esHoy ? { medias: S.NORMAL } : {}) } }); }
  return { hoy: S.DIA, desde: '2026-12-14', hasta: '2026-12-20', anterior: '2026-12-07', siguiente: '2026-12-21', consumo: casaDe(), yo: { nombre: S.YO, email: '', rol: 'admin', ventas: true, gerencia: true, admin: true },
    dias, mesas: S.MESAS, feedDesde: '2026-09-02', fresco: { reservas: AHORA_MS - S.LEIDO * 60000, huespedes: true, errorHuespedes: '' }, sinTelefono: [], sinHuesped: 0 };
}

// ---- the Semana page's two weeks (S.SEMANAS, S.PENDIENTES) as two answers of /api/semana ----
// The sample states each day's figures and flags; here every day gets made-up bookings that add up to them: the people
// who came, the ones still to come, the unconfirmed ones, the tables of six or more, the group with no phone.
const masDias = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const WMO = { sol: 0, solnube: 2, nube: 3 };                    // the weather code the adapter reads each icon from
export function semanasDeMuestra() {
  const hoy = S.DIA, manana = masDias(hoy, 1), P = S.PENDIENTES;
  const unDia = (x) => { const pasado = x.fecha < hoy, esHoy = x.fecha === hoy, reservas = []; let n = 0;
    const r = (personas, estado, o = {}) => reservas.push({ id: o.id || `9${x.fecha.slice(2).replace(/-/g, '')}${String(++n).padStart(2, '0')}`, hora: o.hora || '13:00', personas, mesa: o.mesa || 'M1', origen: 'web', estado,
      reservada: ms(masDias(x.fecha, -5), '10:00'), llego: o.llego ? ms(x.fecha, '12:00') : null, sentado: null, salio: null, huesped: { nombre: o.nombre || 'Invitado de Muestra', telefono: o.sinTel ? null : '+52 415 555 0100', correo: null }, experiencia: null, historial: null });
    const repartir = (resto, estado, o) => { while (resto > 0) { const p = Math.min(5, resto); r(p, estado, o); resto -= p; } };
    if (pasado) { if (P.abiertas && P.abiertas.fecha === x.fecha) for (let i = 0; i < P.abiertas.n; i++) r(2, 'confirmed'); }
    else if (esHoy) { r(6, 'confirmed', { llego: true }); repartir(x.res - 6, 'confirmed', { llego: true });   // here already: one table of six among them
      const sinConf = [10, 8, 5, 3, 2].slice(0, x.sinConf); for (const p of sinConf) r(p, 'created');           // not confirmed: two more tables of six or more
      repartir(x.falta - sinConf.reduce((a, b) => a + b, 0), 'confirmed'); }
    else { let resto = x.falta;
      if (x.fecha === manana && P.manana) for (const f of P.manana.filas) { r(f.personas, 'created', { id: f.id, nombre: f.nombre, hora: f.hora, mesa: f.mesa }); resto -= f.personas; }
      for (const g of x.grupos || []) { const de = (P.grupos || []).find((q) => q.fecha === x.fecha && q.personas === g) || {}; r(g, 'created', { id: de.id, nombre: de.nombre, sinTel: true }); resto -= g; }
      for (const p of [8, 6].slice(0, x.grandes || 0)) { r(p, 'confirmed'); resto -= p; }
      repartir(resto, 'confirmed'); }
    const vivas = reservas;
    return { fecha: x.fecha, hoy: esHoy, pasado, abierto: true,
      totales: { reservas: pasado ? 0 : vivas.length, personas: pasado ? x.res : vivas.reduce((a, q) => a + q.personas, 0), canceladas: 0, noLlegaron: x.noLlegaron || 0, porLlegar: 0 },
      reservas, sinReservar: esHoy ? { visitas: 9, personas: x.walk, mesas: [] } : null,
      vinieron: pasado ? { total: x.res + x.walk, conReserva: x.res, sinRest: x.walk, sinTours: 0, mesas: x.res + x.walk, tours: 0 } : null,
      pronostico: pasado ? null : { sinReservar: esHoy ? x.sinRes + x.walk : x.sinRes, muestras: 6, anio: null },
      clima: { codigo: WMO[x.clima[0]], max: x.clima[1], min: 9, lluvia: 0, mm: 0, viento: 8, horas: [] }, normal: { total: x.normal, muestras: 13 } }; };
  return S.SEMANAS.map((dias, i) => { const desde = masDias(dias[0].fecha, -((new Date(`${dias[0].fecha}T12:00:00Z`).getUTCDay() + 6) % 7));
    const cerrados = [0, 1].map((k) => ({ fecha: masDias(desde, k), hoy: false, pasado: masDias(desde, k) < hoy, abierto: false, totales: { reservas: 0, personas: 0, canceladas: 0, noLlegaron: 0, porLlegar: 0 }, reservas: [], sinReservar: null, vinieron: null, pronostico: null, clima: null, normal: null }));
    return { hoy, desde, hasta: masDias(desde, 6), anterior: masDias(desde, -7), siguiente: masDias(desde, 7), yo: { nombre: S.YO, email: '', rol: 'admin', ventas: true, gerencia: true, admin: true },
      dias: [...cerrados, ...dias.map(unDia)], feedDesde: '2026-09-02', fresco: { reservas: AHORA_MS - S.LEIDO * 60000, huespedes: true, errorHuespedes: '' },
      sinTelefono: i === 0 ? (P.grupos || []).filter((g) => g.fecha > masDias(desde, 6)).map((g) => ({ id: g.id, fecha: g.fecha, hora: '13:00', personas: g.personas, nombre: g.nombre === 'Huésped sin nombre' ? null : g.nombre, correo: false })) : [], sinHuesped: 0 }; });
}


// ---- the Meses page's month (S.MES) as an answer of /api/mes ----
// The sample states each day's figures; the answer carries them as the Worker does: who came on served days, what is
// booked and what usually still comes on the days ahead, today with both. The month's bookings that did not come or
// were cancelled are put on its first day. The year is the sample's own (everyone who came), which the Worker does not
// answer (it answers restaurant guests): ../comparar/app.mjs sets it back before comparing.
export function mesDeMuestra() {
  const M = S.MES, hoy = S.DIA, lunes = (f) => masDias(f, -((new Date(`${f}T12:00:00Z`).getUTCDay() + 6) % 7)), de = new Map(M.semanas.flat().map((x) => [x.fecha, x]));
  const desde = lunes(M.semanas[0][0].fecha), hasta = masDias(lunes(M.semanas[M.semanas.length - 1][0].fecha), 6), dias = [], primero = M.semanas.flat().find((x) => x.fecha.startsWith(M.mes)).fecha;
  for (let f = desde; f <= hasta; f = masDias(f, 1)) { const x = de.get(f);
    if (!x) { dias.push({ fecha: f, abierto: false, vinieron: null, reservadas: 0, reservas: 0, noLlegaron: 0, canceladas: 0, ...(f >= hoy ? { sinConfirmar: 0, sinReservar: null, porReservar: null } : {}), normal: null }); continue; }
    const pasado = f < hoy, esHoy = f === hoy, llego = (x.res || 0) + (x.walk || 0), R = f === primero ? M.reservas : null;
    dias.push({ fecha: f, abierto: true, vinieron: pasado || (esHoy && llego) ? { total: llego, conReserva: x.res || 0, sinReserva: x.walk || 0 } : null,
      reservadas: pasado ? x.res : (x.res || 0) + (x.falta || 0), reservas: R ? R.total - R.noLlegaron : pasado ? 0 : 1, noLlegaron: R ? R.noLlegaron : 0, canceladas: R ? R.canceladas : 0,
      ...(pasado ? {} : { sinConfirmar: x.sinConf || 0, sinReservar: (x.sinRes || 0) + (esHoy ? x.walk || 0 : 0), porReservar: x.porRes ?? 0, ...(x.grupos ? { grupos: x.grupos } : {}) }), normal: { total: x.normal, muestras: 13 } }); }
  return { mes: M.mes, hoy, desde, hasta, primero: '2026-11', anterior: '2026-11', siguiente: '2027-01', yo: { nombre: S.YO, rol: 'admin', ventas: true, gerencia: true, admin: true }, fresco: { reservas: AHORA_MS - S.LEIDO * 60000 }, dias,
    anio: M.anio.meses.map(([mes, personas, antes]) => ({ mes, personas: personas ?? null, antes: antes ?? null })), contraAnio: null,
    ritmo: M.ritmo.map((x) => ({ desde: lunes(x.desde), hasta: masDias(lunes(x.desde), 6), reservadas: x.res, usual: x.usual ?? null, antes: x.antes ?? null })),
    horas: { desde: M.llegadas.horas[0], dias: M.llegadas.dias.map(([dia, personas]) => ({ dia, muestras: M.llegadas.semanas, personas })) },
    comoLlegan: { desde: masDias(hoy, -M.comoLlegan.dias), hasta: masDias(hoy, -1), dias: 60, sinReserva: M.comoLlegan.sinReserva, enLinea: M.comoLlegan.enLinea, telefono: M.comoLlegan.telefono },
    anticipacion: { desde: masDias(hoy, -M.anticipacion.dias), hasta: masDias(hoy, -1), mismo: M.anticipacion.mismo, de1a3: M.anticipacion.de1a3, de4a14: M.anticipacion.de4a14, mas14: M.anticipacion.mas14 } };
}

/**
 * The sample's week of sales (kit/ventas-muestra.mjs) as GET /api/ventas would answer it: the week and the week before
 * it, in centavos. What the sample has that is not in an answer, the check sets back: the wine labels and their total
 * (typed apart from the products, under other names), how far back the best guests are counted (the sample says
 * nothing; an answer is always the last 90 days) and the note that a year back has no private events.
 */
export function ventasDeMuestra() {
  const V = S.VENTAS, c = (pesos) => Math.round(pesos * 100), pct = (a, b) => ((a - b) / b) * 100;
  const ID = ['restaurante', 'experiencias', 'tienda', 'eventos'], LINEA = { Restaurante: 'restaurante', 'Tours y degustaciones': 'experiencias', Tienda: 'tienda', Eventos: 'eventos' };
  const CAT = { restaurante: 'Platos Fuertes', experiencias: 'Degustaciones', tienda: 'Tienda Alimentos', eventos: 'Eventos' }, CIELO = { sol: 0, solnube: 2, nube: 3 }, PAGO = { 'Tarjeta de crédito': 'Pay TDC', 'Tarjeta de débito': 'Pay TDD', Efectivo: 'Cash' };
  const masDias = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10), dia = (f) => V.dias.find((d) => d.fecha === f);
  // who came each day and how many of them had booked: the sample's own count (gente)
  const conRes = V.dias.map((d) => { const g = V.gente.find((x) => x[0] === d.fecha); if (!g || g[1] !== d.com) throw new Error(`la muestra no dice quién vino el ${d.fecha}`); return g[2]; });
  const serie = Array.from({ length: 7 }, (_, i) => { const f = masDias(V.desde, i), d = dia(f), k = V.dias.indexOf(d);
    return d ? { fecha: f, futuro: false, neto: c(d.v), comparable: c(d.v), cuentas: d.cuentas, comensales: d.com, anterior: c(d.antes), anio: c(d.anio), clima: { codigo: CIELO[d.clima[0]], max: d.clima[1] }, vinieron: { total: d.com, conReserva: conRes[k], sinReserva: d.com - conRes[k] } }
      : { fecha: f, futuro: false, neto: 0, comparable: 0, cuentas: 0, comensales: 0, anterior: 0, anio: 0, clima: { codigo: 0, max: 22 }, vinieron: null }; });
  const productos = V.productos.map(([nombre, linea, cantidad, v]) => ({ nombre, categoria: CAT[LINEA[linea]], linea: LINEA[linea], cantidad, neto: c(v) })).sort((a, b) => b.neto - a.neto);
  // the week before sold of each product what makes the sample's change, to the percent
  const antesDe = V.productos.map(([nombre, linea, , v, d]) => { const neto = Math.round(c(v) / (1 + d / 100)); if (Math.round(pct(c(v), neto)) !== d) throw new Error(`el cambio de ${nombre} no sale: ${d}`); return { nombre, categoria: CAT[LINEA[linea]], linea: LINEA[linea], cantidad: 1, neto }; });
  const actual = { hoy: V.hoy, periodo: 'semana', desde: V.desde, hasta: V.hasta, corte: V.hasta, anterior: masDias(V.desde, -7), siguiente: masDias(V.desde, 7), atras: 7, enCurso: false, parrotDesde: '2026-08-11', conParrot: true, comensalesDesde: '2026-11-04',
    total: { neto: c(V.neto), conIva: c(V.conIva), cuentas: V.cuentas, comensales: V.comensales, sinConteo: 0, ticketComensal: c(V.ticket), ticketCuenta: c(V.ticketCuenta), descuentos: c(V.descuentos), sinCobro: V.cortesias, propinas: c(V.propinas), eventos: 0 },
    vs: { anterior: { antes: c(V.antes), pct: pct(V.neto, V.antes) }, anio: { antes: c(V.anio), pct: pct(V.neto, V.anio) }, comensales: { antes: V.comensalesAntes, pct: pct(V.comensales, V.comensalesAntes) } },
    serie, tendencia: V.tendencia.map(([v, anio], i) => ({ semana: masDias(V.tendenciaDesde, 7 * i), parcial: false, neto: c(v), comensales: null, anio: c(anio) })),
    horas: V.dias.flatMap((d) => d.horas.map((v, i) => ({ fecha: d.fecha, hora: 10 + i, cuentas: v ? 1 : 0, neto: c(v) })).filter((h) => h.neto > 0)),
    lineas: V.lineas.map((l, i) => ({ id: ID[i], nombre: l.n, neto: c(l.v), categorias: l.cats.map(([nombre, v]) => ({ nombre, neto: c(v) })) })),
    productos, productosTotal: productos.length,
    pagos: V.pagos.map(([n, monto, pagos]) => ({ tipo: PAGO[n] || n, pagos, monto: c(monto), propina: 0 })),
    reservas: [{ estado: 'completed', reservas: V.reservas.atendidas[0], personas: V.reservas.atendidas[1] }, { estado: 'no_show', reservas: V.reservas.faltaron[0], personas: V.reservas.faltaron[1] }, { estado: 'cancelled', reservas: V.reservas.canceladas[0], personas: V.reservas.canceladas[1] }],
    sinReserva: null, fresco: AHORA_MS - V.leido * 60000, abiertas: null, canales: { canales: [], sinVisita: {} }, cobroRed: null, diferencias: { total: 0, ejemplos: [] },
    vip: V.clientes.map(([nombre, visitas, v, ult], i) => { const [d, m] = ult.split(' '); return { nombre, visitas, personas: visitas * 2, neto: c(v), ultima: `2026-${String(['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'].indexOf(m) + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, id: `m${i}` }; }),
    yo: { rol: 'admin', ventas: true } };
  const anterior = { hoy: V.hoy, periodo: 'semana', desde: masDias(V.desde, -7), hasta: masDias(V.desde, -1), corte: masDias(V.desde, -1), enCurso: false, conParrot: true,
    total: { neto: c(V.antes), conIva: Math.round(c(V.antes) * 1.16), cuentas: V.cuentasAntes, comensales: V.comensalesAntes, sinConteo: 0, ticketComensal: c(V.ticketAntes), ticketCuenta: Math.round(c(V.antes) / V.cuentasAntes), descuentos: c(V.descuentosAntes), sinCobro: 0, propinas: c(V.propinasAntes), eventos: 0 },
    vs: {}, serie: [], tendencia: [], horas: [], lineas: V.lineas.map((l, i) => ({ id: ID[i], nombre: l.n, neto: c(l.antes), categorias: [] })), productos: antesDe, productosTotal: antesDe.length, pagos: [], reservas: [], vip: [], yo: { rol: 'admin', ventas: true } };
  return [actual, anterior];
}
