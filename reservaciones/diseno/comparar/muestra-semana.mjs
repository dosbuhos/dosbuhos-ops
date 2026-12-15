// The kit's sample Saturday as GET /api/semana would answer it (src/manifiesto.js), with the fields the answer is still
// to gain (mapa-reservas.md, gaps A to E): the fixture the app's adapter is tested on. Every guest is invented.
import * as S from '../kit/datos-sabado.mjs';
const ms = (f, hhmm) => Date.parse(`${f}T${hhmm}:00-06:00`), cuando = (s) => (s ? ms(...s.split(' ')) : null), hoy = (t) => (t ? ms(S.DIA, t) : null);
/** The moment the sample is drawn at: 19 Dec 2026, 13:40 at the winery. */
export const AHORA_MS = ms(S.DIA, S.AHORA);
export function semanaDeMuestra() {
  const reservas = S.RESERVAS.map(([hora, personas, nombre, apellido, mesa, origen, estado, o]) => ({ id: o.id, hora, personas, mesa, origen, estado,
    reservada: cuando(o.creada), confirmada: cuando(o.confirmada), llego: hoy(o.llego), sentado: hoy(o.sentado), salio: hoy(o.salio),
    huesped: { nombre: `${nombre} ${apellido}`, telefono: o.tel || null, correo: o.correo || null, ...(o.nota ? { nota: o.nota } : {}), ...(o.ocasion ? { ocasion: o.ocasion } : {}), ...(o.pide ? { solicitud: o.pide } : {}) },
    experiencia: o.exp ? { nombre: o.exp, monto: 0, seguridad: 'alta', pais: o.pais } : null,
    historial: o.visitas || o.faltas ? { visitas: o.visitas || 0, faltas: o.faltas || 0, ultima: o.ultima || ((o.antes || []).find((x) => x[3] !== 'no_show') || [null])[0],
      ...(o.antes ? { antes: o.antes.map(([fecha, p, m, x]) => ({ fecha, personas: p, mesa: m, estado: x === 'no_show' ? 'no_show' : 'completed' })) } : {}) } : null }));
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
  return { hoy: S.DIA, desde: '2026-12-14', hasta: '2026-12-20', anterior: '2026-12-07', siguiente: '2026-12-21', yo: { nombre: 'Muestra', email: '', rol: 'admin', ventas: true, gerencia: true, admin: true },
    dias, mesas: S.MESAS, feedDesde: '2026-09-02', fresco: { reservas: AHORA_MS - S.LEIDO * 60000, huespedes: true, errorHuespedes: '' }, sinTelefono: [], sinHuesped: 0 };
}
