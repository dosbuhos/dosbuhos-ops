// Made-up bookings for one busy Saturday in mid-service (19 Dec 2026, 13:40), used for BOTH the "before" capture of
// today's app (loaded into the local databases) and the "after" mock-ups. Every person here is invented.
export const DIA = '2026-12-19', AHORA = '13:40';
// Today's date: the day on screen here. Another one when the page shows a day already served or a day ahead.
export const HOY = DIA;
// Whether today is a day without service (Monday, Tuesday): the page then opens on the next day with service.
export const CERRADO = false;
const ms = (f, hhmm) => Date.parse(`${f}T${hhmm}:00-06:00`);
// hora, personas, nombre, apellido, mesa, origen, estado, { id: OpenTable's confirmation number; creada, confirmada: when it
// was booked and confirmed, local time; llego, sentado, salio; tel, correo, ocasion, pide, nota; exp: the prepaid experience
// by its name; pais: the country of the card that paid; visitas, faltas: before today; ultima: the last visit; antes: the
// last three visits as [date, people, table, 'no_show' when they did not come, what they spent when Parrot has the check];
// consumo: what earlier visits with a check say, in pesos without IVA (src/perfiles.js): { pp: per person, total, visitas:
// how many had a check, alto: in the house's top tenth, casa: the house's spend per person, estilo, llevar: bottles taken
// home, vinos: [[name, visits]], ultima: { fecha, personas, total, vinos: [[name, glasses, bottles, to take home]],
// platos, exp } }; esta: { total } this visit's check }
export const RESERVAS = [
  ['11:00', 2, 'Sofía', 'Aranda', 'REC1', 'web', 'completed', { id: '2110441102', creada: '2026-12-14 10:05', confirmada: '2026-12-17 11:00', llego: '10:52', sentado: '10:58', salio: '12:34', tel: '+52 415 555 0111', correo: 'sofia.aranda@example.com', exp: 'Visita guiada + degustación', pais: 'MX', visitas: 5, ultima: '2026-11-29' }],
  ['11:00', 4, 'James', 'Whitfield', 'REC2', 'web', 'completed', { id: '2110398557', creada: '2026-12-06 16:40', confirmada: '2026-12-17 16:20', llego: '11:03', sentado: '11:05', salio: '12:40', tel: '+1 512 555 0142', correo: 'jwhitfield@example.com', exp: 'Visita guiada + degustación', pais: 'US' }],
  ['12:00', 6, 'Rodrigo', 'Olvera', 'M5+M6', 'phone', 'confirmed', { id: '2110455320', creada: '2026-12-17 12:15', confirmada: '2026-12-18 10:15', llego: '12:02', sentado: '12:04', tel: '+52 415 555 0127', ocasion: 'Cumpleaños', nota: 'Pastel en la cocina, sale con el postre', visitas: 12, antes: [['2026-12-06', 4, 'M5', '', 6120], ['2026-11-15', 6, 'M5+M6', '', 8940], ['2026-10-25', 2, 'ARC1', '', 2860]],
    consumo: { pp: 1490, total: 31280, visitas: 9, alto: true, casa: 606, estilo: 'tinto', llevar: 6, vinos: [['Tempranillo GR', 7], ['Cabernet Franc GR', 4], ['Mosaico Blanco', 3]],
      ultima: { fecha: '2026-12-06', personas: 4, total: 6120, vinos: [['Tempranillo GR', 0, 2, 2], ['Mosaico Blanco', 2, 0, 0]], platos: ['Rib Eye Wagyu', 'Rack de Cordero', 'Pizza Champiñones'] } } }],
  ['12:30', 2, 'Laura', 'Benítez', 'ARC2', 'web', 'confirmed', { id: '2110466290', creada: '2026-12-18 20:31', confirmada: '2026-12-19 09:12', llego: '12:38', sentado: '12:41', tel: '+52 55 5555 0163', correo: 'laura.benitez@example.com', pide: 'Alergia a las nueces' }],
  ['13:00', 4, 'Daniel', 'Kessler', 'PIC2', 'web', 'confirmed', { id: '2110410233', creada: '2026-12-08 08:12', confirmada: '2026-12-18 09:40', llego: '12:58', sentado: '13:05', tel: '+1 210 555 0188', correo: 'dkessler@example.com', ocasion: 'Aniversario', exp: 'Picnic orgánico', pais: 'US' }],
  ['13:00', 3, 'Marcela', 'Ibáñez', 'ARC3', 'web', 'confirmed', { id: '2110452718', creada: '2026-12-16 13:48', confirmada: '2026-12-18 12:05', tel: '+52 415 555 0172', correo: 'marcela.ibanez@example.com', visitas: 4, antes: [['2026-11-14', 2, 'ARC3'], ['2026-10-03', 4, 'M2'], ['2026-09-12', 3, 'ARC3']] }],
  ['13:30', 2, 'Tomás', 'Guerra', 'M2', 'web', 'confirmed', { id: '2110470015', creada: '2026-12-19 09:54', confirmada: '2026-12-19 09:54', tel: '+52 442 555 0119', correo: 'tomas.guerra@example.com' }],
  ['13:30', 10, 'Paola', 'Serrano', 'M8', 'phone', 'created', { id: '2110427764', creada: '2026-12-12 11:20', nota: 'Grupo de Hacienda Luna, llegan en camioneta' }],
  ['14:00', 2, 'Emily', 'Carter', 'REC1', 'web', 'confirmed', { id: '2110421876', creada: '2026-12-10 22:03', confirmada: '2026-12-18 08:30', tel: '+1 646 555 0105', correo: 'emily.carter@example.com', exp: 'Visita guiada + degustación', pais: 'US' }],
  ['14:00', 5, 'Ricardo', 'Montiel', 'M4', 'web', 'created', { id: '2110448873', creada: '2026-12-16 19:42', tel: '+52 415 555 0136', correo: 'ricardo.montiel@example.com', visitas: 3, faltas: 1, antes: [['2026-11-08', 4, 'M4', '', 3180], ['2026-10-25', 5, 'M4', 'no_show'], ['2026-09-20', 2, 'M2', '', 1420]],
    consumo: { pp: 767, total: 4600, visitas: 2, casa: 606, estilo: 'blanco', vinos: [['Sauvignon Blanc', 2], ['Mosaico Blanco', 1]],
      ultima: { fecha: '2026-11-08', personas: 4, total: 3180, vinos: [['Sauvignon Blanc', 0, 1, 0], ['Mosaico Blanco', 3, 0, 0]], platos: ['Tacos de Pato', 'Pizza Clásica', 'Kale Toscano'] } } }],
  ['14:30', 2, 'Ana Lucía', 'Prieto', 'ARC1', 'web', 'confirmed', { id: '2110444391', creada: '2026-12-15 21:10', confirmada: '2026-12-18 13:22', tel: '+52 415 555 0154', correo: 'analucia.prieto@example.com', ocasion: 'Aniversario', pide: 'Mesa en la sombra, por favor', visitas: 8, antes: [['2026-11-22', 2, 'ARC1', '', 3460], ['2026-11-01', 4, 'M4', '', 5210], ['2026-10-11', 2, 'ARC1', '', 2980]],
    consumo: { pp: 1610, total: 22540, visitas: 6, alto: true, casa: 606, estilo: 'espumoso', llevar: 2, vinos: [['1524 Espumoso Moscato', 5], ['Rosé Cabernet Franc', 3]],
      ultima: { fecha: '2026-11-22', personas: 2, total: 3460, vinos: [['1524 Espumoso Moscato', 0, 1, 0], ['Rosé Cabernet Franc', 2, 0, 0]], platos: ['Salmón Glaseado', 'Gnocchi de Mar', 'Creme Brulee'] } } }],
  ['15:00', 4, 'Andrés', 'Villaseñor', 'PIC1', 'web', 'confirmed', { id: '2110439968', creada: '2026-12-14 17:26', confirmada: '2026-12-18 17:45', tel: '+52 477 555 0190', correo: 'andres.villasenor@example.com', pide: 'Venimos con un perro pequeño', exp: 'Picnic orgánico', pais: 'MX' }],
  ['15:00', 8, 'Graciela', 'Ponce', 'M5+M6', 'phone', 'created', { id: '2110415093', creada: '2026-12-11 12:02', tel: '+52 415 555 0147', nota: 'Club de lectura, cuenta separada por persona', visitas: 9, antes: [['2026-11-28', 8, 'M5+M6', '', 4160], ['2026-10-31', 7, 'M5+M6', '', 3640], ['2026-09-26', 8, 'M5+M6', '', 4050]],
    consumo: { pp: 520, total: 24960, visitas: 6, casa: 606, vinos: [['Mosaico Blanco', 5], ['Mosaico Tinto', 4]],
      ultima: { fecha: '2026-11-28', personas: 8, total: 4160, vinos: [['Mosaico Blanco', 0, 2, 0], ['Mosaico Tinto', 0, 1, 0]], platos: ['Pizza Clásica', 'Tabla Quesos y Charcutería', 'Brownie Hecho en Casa'] } } }],
  ['16:00', 2, 'Héctor', 'Zamora', 'ARC2', 'web', 'confirmed', { id: '2110461207', creada: '2026-12-17 23:15', confirmada: '2026-12-18 09:05', tel: '+52 55 5555 0121', correo: 'hector.zamora@example.com', exp: 'Degustación de 4 vinos', pais: 'MX' }],
  ['16:30', 3, 'Valeria', 'Cano', 'ARC3', 'web', 'created', { id: '2110463852', creada: '2026-12-18 14:37', tel: '+52 415 555 0166', correo: 'valeria.cano@example.com', visitas: 4, ultima: '2026-10-18' }],
  ['17:00', 2, 'Michael', "O'Brien", 'M1', 'web', 'confirmed', { id: '2110430144', creada: '2026-12-13 07:58', confirmada: '2026-12-18 19:10', tel: '+1 415 555 0177', correo: 'mobrien@example.com', visitas: 5, ultima: '2026-04-05' }],
  ['12:30', 2, 'Irene', 'Salgado', 'M3', 'web', 'cancelled', { id: '2110436611', creada: '2026-12-15 10:00', tel: '+52 415 555 0102', correo: 'irene.salgado@example.com' }],
];
// Every table, in the order the floor names them. REC are the tour's slots, not tables to seat at.
export const MESAS = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'ARC1', 'ARC2', 'ARC3', 'ARC4', 'PIC1', 'PIC2', 'PIR1', 'PIR2', 'PIR3', 'REC1', 'REC2'];
// The booking open in the card, by its confirmation number (null: the first one to resolve, else the next to arrive).
export const SELECCION = '2110448873';
// The day's list as the page shows it: the tab (Todas, Por llegar, En mesa, Atendidas, Canceladas), the visit type
// pressed ('' none) and whether the computer's panel shows the service summary. The frames show the list whole.
export const LISTA = { pestana: 'Todas', tipo: '', resumen: false };
// Only for the mock-up: the phone's sheet frame was drawn with another booking than the computer's card.
export const SELECCION_TEL = '2110444391';
// Tables seated with no reservation so far: [hora, personas, mesa, salió?]
export const WALKINS = [['10:40', 2, 'M1', '11:55'], ['11:20', 4, 'M3', '13:05'], ['11:45', 2, 'ARC1', '13:20'], ['12:10', 3, 'M7', null], ['12:25', 2, 'PIR1', null], ['12:50', 2, 'PIR2', null], ['13:05', 4, 'M3', null], ['13:15', 2, 'PIR3', null], ['13:25', 3, 'ARC4', null]];
// On a day already served, the people who came as Parrot counts them: { total, conReserva, sinRest, sinTours }. null today.
export const VINIERON = null;
// What the day brings besides its bookings. In the app the adapter fills the same names from /api/semana.
// The weather at the winery: degrees now (the day's high on another day), the sky in a word, the kit's icon for it (sol,
// nube, solnube), sunset; lluvia: the chance of rain in percent, for a day ahead.
export const CLIMA = { grados: 24, cielo: 'despejado', icono: 'sol', atardece: '18:02' };
// The days of this service week. res: people booked (today's comes from the bookings above); walk: people seated without a
// booking; normal: a usual day of that weekday; sinRes: the walk-ins such a day still brings (today and later); muestras:
// how many past days of that weekday the usual figures average.
export const SEMANA = [
  { fecha: '2026-12-16', res: 21, walk: 19, normal: 34 },
  { fecha: '2026-12-17', res: 11, walk: 15, normal: 29 },
  { fecha: '2026-12-18', res: 17, walk: 22, normal: 36 },
  { fecha: '2026-12-19', walk: 0, sinRes: 30, normal: 78, muestras: 6 },
  { fecha: '2026-12-20', res: 11, walk: 0, sinRes: 53, normal: 70 },
];
// The Semana page: the two weeks on screen, a row per day with service. clima: [the kit's icon, the day's high, the sky
// in a word]. A day already served: res and walk, who came with and without a booking (sinConteo when Parrot has no
// count of that day: res is then the people booked). Today: res and walk so far, falta (booked and still to come), sinRes
// (the walk-ins the day still brings). A day ahead: falta and sinRes. normal: a usual day of that weekday. What the row
// flags: sinConf (bookings not confirmed; today and tomorrow only), grupos (the sizes of the groups with no phone, on
// later days), noLlegaron (on a day served), grandes (tables of 6 or more, from today on).
export const SEMANAS = [
  [
    { fecha: '2026-12-16', clima: ['sol', 22, 'despejado'], res: 21, walk: 19, normal: 34, noLlegaron: 1 },
    { fecha: '2026-12-17', clima: ['nube', 21, 'nublado'], res: 11, walk: 15, normal: 29 },
    { fecha: '2026-12-18', clima: ['sol', 23, 'despejado'], res: 17, walk: 22, normal: 36, noLlegaron: 1 },
    { fecha: '2026-12-19', clima: ['sol', 24, 'despejado'], res: 18, walk: 24, falta: 43, sinRes: 6, normal: 78, sinConf: 5, grandes: 3 },
    { fecha: '2026-12-20', clima: ['solnube', 22, 'algo nublado'], falta: 11, sinRes: 53, normal: 70, sinConf: 2 },
  ],
  [
    { fecha: '2026-12-23', clima: ['sol', 23, 'despejado'], falta: 8, sinRes: 19, normal: 34 },
    { fecha: '2026-12-24', clima: ['solnube', 22, 'algo nublado'], falta: 14, sinRes: 16, normal: 29 },
    { fecha: '2026-12-25', clima: ['sol', 22, 'despejado'], falta: 22, sinRes: 21, normal: 36, grupos: [10] },
    { fecha: '2026-12-26', clima: ['sol', 23, 'despejado'], falta: 34, sinRes: 30, normal: 78, grandes: 2 },
    { fecha: '2026-12-27', clima: ['nube', 20, 'nublado'], falta: 9, sinRes: 52, normal: 70 },
  ],
];
// What waits on other days than today: tomorrow's bookings still not confirmed (tel: there is a phone to write to), the
// groups further ahead with no phone, and the bookings of days already served that are still open in OpenTable (fecha:
// the first such day).
export const PENDIENTES = {
  manana: { fecha: '2026-12-20', filas: [{ id: '2110480011', nombre: 'Lucía Ferrer', hora: '13:00', personas: 3, mesa: 'M2', tel: true }, { id: '2110480012', nombre: 'Jorge Salas', hora: '14:30', personas: 2, mesa: 'ARC2', tel: true }] },
  grupos: [{ id: '2110480021', fecha: '2026-12-25', nombre: 'Grupo Ficticio', personas: 10 }, { id: '2110480022', fecha: '2026-12-30', nombre: 'Empresa Inventada', personas: 8 }, { id: '2110480023', fecha: '2027-01-06', nombre: 'Huésped sin nombre', personas: 19 }],
  abiertas: { n: 14, fecha: '2026-12-16' },
};
// The Ventas pages: the sales of a period (ventas-muestra.mjs says what each piece is).
export { VENTAS_MUESTRA as VENTAS } from './ventas-muestra.mjs';
export { RESENAS_MUESTRA as RESENAS } from './resenas-muestra.mjs';
export { CONVERSACIONES_MUESTRA as CONVERSACIONES } from './mensajes-muestra.mjs';
// The Meses page: one month. semanas: the weeks that touch it, a row per day with service, the same facts as a day of
// SEMANAS (res, walk, falta, sinRes, normal, sinConf, grupos); notas: a week's own note by its first day, where the
// named date of the week is not the one to say ('' for none). reservas: the month's bookings on days already served (how many, did not
// come, cancelled). anio: twelve months of people, [month, people or null when there is no count, the same month a year
// earlier or null]; base says who they are ('todos': everyone who came, and the month in course is then taken from its
// days; 'restaurante': guests at restaurant tables). contraAnio: with restaurant guests, the month's served days beside
// the same weekdays a year before ({ este, antes }). ritmo: the weeks ahead, people booked today, a year ago at this
// many days out (antes; null: unknown) and what is usually booked by this point (usual; null: unknown). llegadas: people arriving per hour on a usual day of each weekday, averaged over `semanas`
// weeks. comoLlegan: people in the last `dias` days by how they came. anticipacion: bookings of the last `dias` days by
// how far ahead they were made.
export const MES = {
  mes: '2026-12',
  semanas: [
    [{ fecha: '2026-12-02', res: 14, walk: 15, normal: 34 }, { fecha: '2026-12-03', res: 11, walk: 14, normal: 29 }, { fecha: '2026-12-04', res: 15, walk: 18, normal: 36 }, { fecha: '2026-12-05', res: 27, walk: 35, normal: 78 }, { fecha: '2026-12-06', res: 12, walk: 51, normal: 70 }],
    [{ fecha: '2026-12-09', res: 19, walk: 23, normal: 34 }, { fecha: '2026-12-10', res: 12, walk: 17, normal: 29 }, { fecha: '2026-12-11', res: 18, walk: 25, normal: 36 }, { fecha: '2026-12-12', res: 21, walk: 37, normal: 78 }, { fecha: '2026-12-13', res: 11, walk: 65, normal: 70 }],
    [{ fecha: '2026-12-16', res: 21, walk: 19, normal: 34 }, { fecha: '2026-12-17', res: 11, walk: 15, normal: 29 }, { fecha: '2026-12-18', res: 17, walk: 22, normal: 36 }, { fecha: '2026-12-19', res: 18, walk: 24, falta: 43, sinRes: 6, sinConf: 5, normal: 78 }, { fecha: '2026-12-20', falta: 11, sinRes: 53, sinConf: 2, normal: 70 }],
    [{ fecha: '2026-12-23', falta: 8, sinRes: 19, normal: 34 }, { fecha: '2026-12-24', falta: 14, sinRes: 16, normal: 29 }, { fecha: '2026-12-25', falta: 22, sinRes: 21, normal: 36 }, { fecha: '2026-12-26', falta: 34, sinRes: 30, normal: 78 }, { fecha: '2026-12-27', falta: 9, sinRes: 52, normal: 70 }],
    [{ fecha: '2026-12-30', falta: 10, sinRes: 19, grupos: [8], normal: 34 }, { fecha: '2026-12-31', falta: 28, sinRes: 16, normal: 29 }, { fecha: '2027-01-01', falta: 12, sinRes: 21, normal: 36 }, { fecha: '2027-01-02', falta: 14, sinRes: 30, normal: 78 }, { fecha: '2027-01-03', falta: 4, sinRes: 52, normal: 70 }],
  ],
  notas: { '2026-12-09': '', '2026-12-30': 'Fin de año' },
  reservas: { total: 118, noLlegaron: 11, canceladas: 19 },
  anio: { base: 'todos', meses: [['2026-01', 840], ['2026-02', 760], ['2026-03', 930], ['2026-04', 1000], ['2026-05', 940], ['2026-06', 630], ['2026-07', 880], ['2026-08', 910], ['2026-09', 820], ['2026-10', 960, 720], ['2026-11', 1120, 980], ['2026-12', null, 990]] },
  ritmo: [{ desde: '2026-12-23', hasta: '2026-12-27', res: 87, antes: 96 }, { desde: '2026-12-30', hasta: '2027-01-03', res: 68, antes: 61 }, { desde: '2027-01-06', hasta: '2027-01-10', res: 31, antes: 14, nota: 'Un grupo de 19' },
    { desde: '2027-01-13', hasta: '2027-01-17', res: 9, antes: 12 }, { desde: '2027-01-20', hasta: '2027-01-24', res: 6, antes: 9 }, { desde: '2027-01-27', hasta: '2027-01-31', res: 4, antes: 5 }, { desde: '2027-02-03', hasta: '2027-02-07', res: 2, antes: 3 }],
  llegadas: { semanas: 8, horas: [10, 11, 12, 13, 14, 15, 16, 17, 18], dias: [[3, [0, 2, 4, 7, 8, 6, 4, 2, 1]], [4, [0, 1, 3, 6, 7, 6, 3, 2, 1]], [5, [0, 2, 4, 7, 9, 7, 4, 2, 1]], [6, [1, 5, 9, 16, 18, 14, 9, 4, 2]], [0, [1, 4, 8, 15, 17, 13, 7, 4, 1]]] },
  comoLlegan: { dias: 90, sinReserva: 2010, enLinea: 720, telefono: 480 },
  anticipacion: { dias: 90, mismo: 34, de1a3: 31, de4a14: 24, mas14: 11 },
};
// People arriving in each half hour from 10:00 to 19:00 on a usual day of this weekday (the chart's grey silhouette).
export const NORMAL = [1, 2, 3, 4, 6, 7, 9, 10, 9, 8, 7, 5, 3, 2, 1, 1, 0, 0];
// Who is signed in (the bar shows the initial) and how many conversations wait for an answer (the number on Mensajes;
// nothing when the app does not know).
export const YO = 'Eric', MENSAJES = 3;
// Minutes since the reservations were last read from OpenTable.
export const LEIDO = 2;
// Only for loading the sample into a local database (sql-sabado.mjs): each experience's id and price in cents.
export const EXP = { 'Visita guiada + degustación': ['796500', 70000], 'Degustación de 4 vinos': ['842882', 45000], 'Picnic orgánico': ['793530', 97750] };
export { ms };
