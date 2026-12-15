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
// last three visits as [date, people, table, 'no_show' when they did not come] }
export const RESERVAS = [
  ['11:00', 2, 'Sofía', 'Aranda', 'REC1', 'web', 'completed', { id: '2110441102', creada: '2026-12-14 10:05', confirmada: '2026-12-17 11:00', llego: '10:52', sentado: '10:58', salio: '12:34', tel: '+52 415 555 0111', correo: 'sofia.aranda@example.com', exp: 'Visita guiada + degustación', pais: 'MX', visitas: 5, ultima: '2026-11-29' }],
  ['11:00', 4, 'James', 'Whitfield', 'REC2', 'web', 'completed', { id: '2110398557', creada: '2026-12-06 16:40', confirmada: '2026-12-17 16:20', llego: '11:03', sentado: '11:05', salio: '12:40', tel: '+1 512 555 0142', correo: 'jwhitfield@example.com', exp: 'Visita guiada + degustación', pais: 'US' }],
  ['12:00', 6, 'Rodrigo', 'Olvera', 'M5+M6', 'phone', 'confirmed', { id: '2110455320', creada: '2026-12-17 12:15', confirmada: '2026-12-18 10:15', llego: '12:02', sentado: '12:04', tel: '+52 415 555 0127', ocasion: 'Cumpleaños', nota: 'Pastel en la cocina, sale con el postre', visitas: 12, antes: [['2026-12-06', 4, 'M5'], ['2026-11-15', 6, 'M5+M6'], ['2026-10-25', 2, 'ARC1']] }],
  ['12:30', 2, 'Laura', 'Benítez', 'ARC2', 'web', 'confirmed', { id: '2110466290', creada: '2026-12-18 20:31', confirmada: '2026-12-19 09:12', llego: '12:38', sentado: '12:41', tel: '+52 55 5555 0163', correo: 'laura.benitez@example.com', pide: 'Alergia a las nueces' }],
  ['13:00', 4, 'Daniel', 'Kessler', 'PIC2', 'web', 'confirmed', { id: '2110410233', creada: '2026-12-08 08:12', confirmada: '2026-12-18 09:40', llego: '12:58', sentado: '13:05', tel: '+1 210 555 0188', correo: 'dkessler@example.com', ocasion: 'Aniversario', exp: 'Picnic orgánico', pais: 'US' }],
  ['13:00', 3, 'Marcela', 'Ibáñez', 'ARC3', 'web', 'confirmed', { id: '2110452718', creada: '2026-12-16 13:48', confirmada: '2026-12-18 12:05', tel: '+52 415 555 0172', correo: 'marcela.ibanez@example.com', visitas: 4, antes: [['2026-11-14', 2, 'ARC3'], ['2026-10-03', 4, 'M2'], ['2026-09-12', 3, 'ARC3']] }],
  ['13:30', 2, 'Tomás', 'Guerra', 'M2', 'web', 'confirmed', { id: '2110470015', creada: '2026-12-19 09:54', confirmada: '2026-12-19 09:54', tel: '+52 442 555 0119', correo: 'tomas.guerra@example.com' }],
  ['13:30', 10, 'Paola', 'Serrano', 'M8', 'phone', 'created', { id: '2110427764', creada: '2026-12-12 11:20', nota: 'Grupo de Hacienda Luna, llegan en camioneta' }],
  ['14:00', 2, 'Emily', 'Carter', 'REC1', 'web', 'confirmed', { id: '2110421876', creada: '2026-12-10 22:03', confirmada: '2026-12-18 08:30', tel: '+1 646 555 0105', correo: 'emily.carter@example.com', exp: 'Visita guiada + degustación', pais: 'US' }],
  ['14:00', 5, 'Ricardo', 'Montiel', 'M4', 'web', 'created', { id: '2110448873', creada: '2026-12-16 19:42', tel: '+52 415 555 0136', correo: 'ricardo.montiel@example.com', visitas: 3, faltas: 1, antes: [['2026-11-08', 4, 'M4'], ['2026-10-25', 5, 'M4', 'no_show'], ['2026-09-20', 2, 'M2']] }],
  ['14:30', 2, 'Ana Lucía', 'Prieto', 'ARC1', 'web', 'confirmed', { id: '2110444391', creada: '2026-12-15 21:10', confirmada: '2026-12-18 13:22', tel: '+52 415 555 0154', correo: 'analucia.prieto@example.com', ocasion: 'Aniversario', pide: 'Mesa en la sombra, por favor', visitas: 8, antes: [['2026-11-22', 2, 'ARC1'], ['2026-11-01', 4, 'M4'], ['2026-10-11', 2, 'ARC1']] }],
  ['15:00', 4, 'Andrés', 'Villaseñor', 'PIC1', 'web', 'confirmed', { id: '2110439968', creada: '2026-12-14 17:26', confirmada: '2026-12-18 17:45', tel: '+52 477 555 0190', correo: 'andres.villasenor@example.com', pide: 'Venimos con un perro pequeño', exp: 'Picnic orgánico', pais: 'MX' }],
  ['15:00', 8, 'Graciela', 'Ponce', 'M5+M6', 'phone', 'created', { id: '2110415093', creada: '2026-12-11 12:02', tel: '+52 415 555 0147', nota: 'Club de lectura, cuenta separada por persona', visitas: 9, antes: [['2026-11-28', 8, 'M5+M6'], ['2026-10-31', 7, 'M5+M6'], ['2026-09-26', 8, 'M5+M6']] }],
  ['16:00', 2, 'Héctor', 'Zamora', 'ARC2', 'web', 'confirmed', { id: '2110461207', creada: '2026-12-17 23:15', confirmada: '2026-12-18 09:05', tel: '+52 55 5555 0121', correo: 'hector.zamora@example.com', exp: 'Degustación de 4 vinos', pais: 'MX' }],
  ['16:30', 3, 'Valeria', 'Cano', 'ARC3', 'web', 'created', { id: '2110463852', creada: '2026-12-18 14:37', tel: '+52 415 555 0166', correo: 'valeria.cano@example.com', visitas: 4, ultima: '2026-10-18' }],
  ['17:00', 2, 'Michael', "O'Brien", 'M1', 'web', 'confirmed', { id: '2110430144', creada: '2026-12-13 07:58', confirmada: '2026-12-18 19:10', tel: '+1 415 555 0177', correo: 'mobrien@example.com', visitas: 5, ultima: '2026-04-05' }],
  ['12:30', 2, 'Irene', 'Salgado', 'M3', 'web', 'cancelled', { id: '2110436611', creada: '2026-12-15 10:00', tel: '+52 415 555 0102', correo: 'irene.salgado@example.com' }],
];
// Every table, in the order the floor names them. REC are the tour's slots, not tables to seat at.
export const MESAS = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'ARC1', 'ARC2', 'ARC3', 'ARC4', 'PIC1', 'PIC2', 'PIR1', 'PIR2', 'PIR3', 'REC1', 'REC2'];
// The booking open in the card, by its confirmation number (null: the first one to resolve, else the next to arrive).
export const SELECCION = '2110448873';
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
// People arriving in each half hour from 10:00 to 19:00 on a usual day of this weekday (the chart's grey silhouette).
export const NORMAL = [1, 2, 3, 4, 6, 7, 9, 10, 9, 8, 7, 5, 3, 2, 1, 1, 0, 0];
// Minutes since the reservations were last read from OpenTable.
export const LEIDO = 2;
// Only for loading the sample into a local database (sql-sabado.mjs): each experience's id and price in cents.
export const EXP = { 'Visita guiada + degustación': ['796500', 70000], 'Degustación de 4 vinos': ['842882', 45000], 'Picnic orgánico': ['793530', 97750] };
export { ms };
