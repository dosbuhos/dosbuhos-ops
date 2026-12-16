// Four more made-up days, for the states the sample Saturday cannot show (src/mz-dias.mjs): its own week seen from other
// moments, and a quiet Thursday in January. Shaped like the real days in comparar/dias-reales.txt. Nobody here is real.
import { MESAS } from './datos-sabado.mjs';
// people arriving per half hour, 10:00 to 19:00, on a usual Wednesday, Sunday and Thursday
const MIE = [0, 1, 1, 2, 3, 3, 4, 4, 4, 3, 3, 2, 2, 1, 1, 0, 0, 0], DOM = [1, 2, 3, 4, 5, 6, 8, 9, 8, 7, 6, 4, 3, 2, 1, 1, 0, 0], JUE = [0, 0, 1, 1, 2, 3, 3, 4, 3, 3, 2, 2, 1, 1, 1, 0, 0, 0];

// Wednesday 16 December 2026. Each booking: the row, its state [on Tuesday afternoon, at the end], its details, and what
// OpenTable held once the day was over. A null first state: booked after Tuesday.
const MIERCOLES = [
  ['12:00', 2, 'Hannah', 'Whitlock', 'REC1', 'web', ['confirmed', 'completed'], { id: '2110402915', creada: '2026-12-02 21:14', confirmada: '2026-12-15 10:02', tel: '+1 512 555 0147', correo: 'hannah.whitlock@example.com', exp: 'Visita guiada + degustación', pais: 'US' }, { llego: '11:52', sentado: '12:00', salio: '13:28' }],
  ['12:30', 4, 'Mariana', 'Cordero', 'M3', 'web', ['created', 'completed'], { id: '2110437781', creada: '2026-12-10 18:40', tel: '+52 415 555 0183', correo: 'mariana.cordero@example.com', ocasion: 'Cumpleaños', nota: 'Cumple 40, traen su pastel', visitas: 2, ultima: '2026-10-11', antes: [['2026-10-11', 2, 'ARC1'], ['2026-09-20', 4, 'M2']] }, { llego: '12:34', sentado: '12:36', salio: '14:41' }],
  ['13:00', 6, 'Fernando', 'Aguirre', 'M5+M6', 'phone', ['confirmed', 'completed'], { id: '2110441066', creada: '2026-12-11 12:05', confirmada: '2026-12-14 17:30', tel: '+52 442 555 0126', nota: 'Comida de trabajo, piden una sola cuenta' }, { llego: '13:08', sentado: '13:10', salio: '15:32' }],
  ['13:30', 2, 'Lorenzo', 'Paz', 'ARC2', 'web', ['created', 'no_show'], { id: '2110455208', creada: '2026-12-14 09:26', tel: '+52 415 555 0191', correo: 'lorenzo.paz@example.com' }, {}],
  ['14:00', 3, 'Claire', 'Dubois', 'PIC1', 'web', ['created', 'completed'], { id: '2110429334', creada: '2026-12-08 07:52', tel: '+33 6 55 55 01 62', correo: 'claire.dubois@example.com', pide: 'Somos vegetarianos', exp: 'Picnic orgánico', pais: 'FR' }, { llego: '13:55', sentado: '14:05', salio: '16:40' }],
  ['14:00', 4, 'Octavio', 'Rendón', 'M2', 'phone', [null, 'confirmed'], { id: '2110463517', creada: '2026-12-16 10:35', confirmada: '2026-12-16 10:35', tel: '+52 415 555 0108' }, { llego: '14:10', sentado: '14:12' }],
  ['15:00', 2, 'Renata', 'Solís', 'ARC3', 'web', ['created', 'completed'], { id: '2110449872', creada: '2026-12-12 22:10', tel: '+52 415 555 0164', correo: 'renata.solis@example.com', ocasion: 'Aniversario' }, { llego: '15:04', sentado: '15:06', salio: '16:35' }],
  ['16:00', 2, 'Iván', 'Castañeda', 'M4', 'web', ['created', 'created'], { id: '2110452640', creada: '2026-12-13 16:48', tel: '+52 415 555 0177', correo: 'ivan.castaneda@example.com' }, {}],
  ['13:00', 4, 'Beatriz', 'Luna', 'M1', 'web', ['cancelled', 'cancelled'], { id: '2110433159', creada: '2026-12-09 11:00', tel: '+52 415 555 0112', correo: 'beatriz.luna@example.com' }, {}],
];
const comun = { YO: 'Eric', MENSAJES: 3, MESAS, VINIERON: null, CERRADO: false, WALKINS: [], SELECCION: null, SELECCION_TEL: null };

/** Tuesday 15 December, 16:20: no service today, so the page opens on Wednesday, the next day with service. */
export const DIA_CERRADO = { ...comun, DIA: '2026-12-16', HOY: '2026-12-15', CERRADO: true, AHORA: '16:20', LEIDO: 4, NORMAL: MIE,
  RESERVAS: MIERCOLES.filter(([, , , , , , [martes]]) => martes).map(([h, p, n, a, m, o, [martes], det]) => [h, p, n, a, m, o, martes, det]),
  CLIMA: { grados: 22, cielo: 'despejado', icono: 'sol', lluvia: 0 },
  SEMANA: [{ fecha: '2026-12-16', walk: 0, sinRes: 19, normal: 34, muestras: 6 }, { fecha: '2026-12-17', res: 6, walk: 0, sinRes: 15, normal: 29 }, { fecha: '2026-12-18', res: 9, walk: 0, sinRes: 22, normal: 36 }, { fecha: '2026-12-19', res: 38, walk: 0, sinRes: 30, normal: 78 }, { fecha: '2026-12-20', res: 7, walk: 0, sinRes: 53, normal: 70 }] };

// the sample Saturday's own week, as its frames show it (19 December, 13:40)
const SEMANA_SAB = [{ fecha: '2026-12-16', res: 21, walk: 19, normal: 34 }, { fecha: '2026-12-17', res: 11, walk: 15, normal: 29 }, { fecha: '2026-12-18', res: 17, walk: 22, normal: 36 }, { fecha: '2026-12-19', res: 61, walk: 24, sinRes: 30, normal: 78 }, { fecha: '2026-12-20', res: 11, walk: 0, sinRes: 53, normal: 70, muestras: 6 }];

/** That Wednesday, looked at the next morning (Thursday 17, 11:20): a day already served. In the real days OpenTable has
 *  closed every booking by itself a day or two later, so what is still open is something to see the morning after. */
export const DIA_PASADO = { ...comun, DIA: '2026-12-16', HOY: '2026-12-17', AHORA: '11:20', LEIDO: 2, NORMAL: MIE,
  RESERVAS: MIERCOLES.map(([h, p, n, a, m, o, [, final], det, paso]) => [h, p, n, a, m, o, final, { ...det, ...paso }]),
  WALKINS: [['11:40', 2, 'M7', '12:55'], ['12:15', 3, 'ARC1', '13:50'], ['12:45', 2, 'PIR1', '14:10'], ['13:10', 4, 'M8', '15:00'], ['13:20', 2, 'PIR2', '14:40'], ['13:45', 2, 'ARC4', '15:20'], ['14:30', 2, 'M7', '16:00'], ['15:10', 2, 'PIR3', '16:30']],
  VINIERON: { total: 40, conReserva: 21, sinRest: 15, sinTours: 4 }, CLIMA: { grados: 22, cielo: 'despejado', icono: 'sol' },
  SEMANA: [{ fecha: '2026-12-16', res: 21, walk: 19, normal: 34 }, { fecha: '2026-12-17', res: 8, walk: 0, sinRes: 15, normal: 29 }, { fecha: '2026-12-18', res: 12, walk: 0, sinRes: 22, normal: 36 }, { fecha: '2026-12-19', res: 47, walk: 0, sinRes: 30, normal: 78 }, { fecha: '2026-12-20', res: 9, walk: 0, sinRes: 53, normal: 70 }] };

/** Sunday 20 December, looked at on Saturday: a day ahead. */
export const DIA_ADELANTE = { ...comun, DIA: '2026-12-20', HOY: '2026-12-19', AHORA: '13:40', LEIDO: 2, NORMAL: DOM,
  RESERVAS: [
    ['12:00', 2, 'Nicole', 'Bauer', 'REC1', 'web', 'confirmed', { id: '2110431207', creada: '2026-12-05 14:20', confirmada: '2026-12-18 09:15', tel: '+49 151 5550 0142', correo: 'nicole.bauer@example.com', exp: 'Visita guiada + degustación', pais: 'DE' }],
    ['13:00', 3, 'Lucía', 'Ferrer', 'M2', 'web', 'created', { id: '2110468102', creada: '2026-12-17 20:05', tel: '+52 415 555 0139', correo: 'lucia.ferrer@example.com' }],
    ['14:00', 4, 'Samuel', 'Ortega', 'PIC2', 'web', 'confirmed', { id: '2110447390', creada: '2026-12-11 13:33', confirmada: '2026-12-18 16:40', tel: '+52 415 555 0158', correo: 'samuel.ortega@example.com', ocasion: 'Aniversario', pide: 'Llevamos a nuestro perro, es tranquilo', exp: 'Picnic orgánico', pais: 'MX', visitas: 1, ultima: '2026-09-27', antes: [['2026-09-27', 2, 'PIC1']] }],
    ['14:30', 2, 'Jorge', 'Salas', 'ARC2', 'phone', 'created', { id: '2110469015', creada: '2026-12-18 12:10', correo: 'jorge.salas@example.com' }],
  ],
  CLIMA: { grados: 21, cielo: 'medio nublado', icono: 'solnube', lluvia: 20 }, SEMANA: SEMANA_SAB.map((d) => (d.fecha === '2026-12-20' ? { fecha: d.fecha, walk: 0, sinRes: 53, normal: 70, muestras: 6 } : d)) };

/** Thursday 14 January 2027, 12:40: today, with nothing booked and two tables that walked in. */
export const DIA_VACIO = { ...comun, DIA: '2027-01-14', HOY: '2027-01-14', AHORA: '12:40', LEIDO: 3, NORMAL: JUE, RESERVAS: [],
  WALKINS: [['12:05', 4, 'M2', null], ['12:20', 2, 'PIC1', null]], CLIMA: { grados: 19, cielo: 'despejado', icono: 'sol', atardece: '18:18' },
  SEMANA: [{ fecha: '2027-01-13', res: 8, walk: 14, normal: 30 }, { fecha: '2027-01-14', walk: 0, sinRes: 15, normal: 27, muestras: 6 }, { fecha: '2027-01-15', res: 6, walk: 0, sinRes: 20, normal: 33 }, { fecha: '2027-01-16', res: 22, walk: 0, sinRes: 31, normal: 74 }, { fecha: '2027-01-17', res: 9, walk: 0, sinRes: 50, normal: 66 }] };
