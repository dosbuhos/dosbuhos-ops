// Made-up bookings for one busy Saturday in mid-service (19 Dec 2026, 13:40), used for BOTH the "before" capture of
// today's app (loaded into the local databases) and the "after" mock-ups. Every person here is invented.
export const DIA = '2026-12-19', AHORA = '13:40';
const ms = (f, hhmm) => Date.parse(`${f}T${hhmm}:00-06:00`);
// hora, personas, nombre, apellido, mesa, origen, estado, {llego, sentado, salio, tel, correo, ocasion, pide, nota, exp, visitas, faltas}
export const RESERVAS = [
  ['11:00', 2, 'Sofía', 'Aranda', 'REC1', 'web', 'completed', { llego: '10:52', sentado: '10:58', salio: '12:34', tel: '+52 415 555 0111', correo: 'sofia.aranda@example.com', exp: 'visita', visitas: 1 }],
  ['11:00', 4, 'James', 'Whitfield', 'REC2', 'web', 'completed', { llego: '11:03', sentado: '11:05', salio: '12:40', tel: '+1 512 555 0142', correo: 'jwhitfield@example.com', exp: 'visita' }],
  ['12:00', 6, 'Rodrigo', 'Olvera', 'M5+M6', 'phone', 'confirmed', { llego: '12:02', sentado: '12:04', tel: '+52 415 555 0127', ocasion: 'Cumpleaños', nota: 'Pastel en la cocina, sale con el postre', visitas: 5 }],
  ['12:30', 2, 'Laura', 'Benítez', 'ARC2', 'web', 'confirmed', { llego: '12:38', sentado: '12:41', tel: '+52 55 5555 0163', correo: 'laura.benitez@example.com', pide: 'Alergia a las nueces' }],
  ['13:00', 4, 'Daniel', 'Kessler', 'PIC2', 'web', 'confirmed', { llego: '12:58', sentado: '13:05', tel: '+1 210 555 0188', correo: 'dkessler@example.com', ocasion: 'Aniversario', exp: 'picnic' }],
  ['13:00', 3, 'Marcela', 'Ibáñez', 'ARC3', 'web', 'confirmed', { tel: '+52 415 555 0172', correo: 'marcela.ibanez@example.com', visitas: 2 }],
  ['13:30', 2, 'Tomás', 'Guerra', 'M2', 'web', 'confirmed', { tel: '+52 442 555 0119', correo: 'tomas.guerra@example.com' }],
  ['13:30', 10, 'Paola', 'Serrano', 'M8', 'phone', 'created', { nota: 'Grupo de Hacienda Luna, llegan en camioneta' }],
  ['14:00', 2, 'Emily', 'Carter', 'REC1', 'web', 'confirmed', { tel: '+1 646 555 0105', correo: 'emily.carter@example.com', exp: 'visita' }],
  ['14:00', 5, 'Ricardo', 'Montiel', 'M4', 'web', 'created', { tel: '+52 415 555 0136', correo: 'ricardo.montiel@example.com', faltas: 1 }],
  ['14:30', 2, 'Ana Lucía', 'Prieto', 'ARC1', 'web', 'confirmed', { tel: '+52 415 555 0154', correo: 'analucia.prieto@example.com', ocasion: 'Aniversario', pide: 'Mesa en la sombra, por favor', visitas: 2 }],
  ['15:00', 4, 'Andrés', 'Villaseñor', 'PIC1', 'web', 'confirmed', { tel: '+52 477 555 0190', correo: 'andres.villasenor@example.com', pide: 'Venimos con un perro pequeño', exp: 'picnic' }],
  ['15:00', 8, 'Graciela', 'Ponce', 'M5+M6', 'phone', 'created', { tel: '+52 415 555 0147', nota: 'Club de lectura, cuenta separada por persona', visitas: 3 }],
  ['16:00', 2, 'Héctor', 'Zamora', 'ARC2', 'web', 'confirmed', { tel: '+52 55 5555 0121', correo: 'hector.zamora@example.com', exp: 'cata' }],
  ['16:30', 3, 'Valeria', 'Cano', 'ARC3', 'web', 'created', { tel: '+52 415 555 0166', correo: 'valeria.cano@example.com' }],
  ['17:00', 2, 'Michael', "O'Brien", 'M1', 'web', 'confirmed', { tel: '+1 415 555 0177', correo: 'mobrien@example.com' }],
  ['12:30', 2, 'Irene', 'Salgado', 'M3', 'web', 'cancelled', { tel: '+52 415 555 0102', correo: 'irene.salgado@example.com' }],
];
// Tables seated with no reservation so far: [hora, personas, mesa, salió?]
export const WALKINS = [['10:40', 2, 'M1', '11:55'], ['11:20', 4, 'M3', '13:05'], ['11:45', 2, 'ARC1', '13:20'], ['12:10', 3, 'M7', null], ['12:25', 2, 'PIR1', null], ['12:50', 2, 'PIR2', null], ['13:05', 4, 'M3', null], ['13:15', 2, 'PIR3', null], ['13:25', 3, 'ARC4', null]];
// What the day brings besides its bookings. In the app the adapter fills the same names from /api/semana.
// The weather at the winery: degrees now, the sky in a word, the kit's icon for it (sol, nube, solnube), sunset.
export const CLIMA = { grados: 24, cielo: 'despejado', icono: 'sol', atardece: '18:02' };
// The days of this service week. res: people booked (today's comes from the bookings above); walk: people seated without a
// booking; normal: a usual day of that weekday; sinRes: the walk-ins such a day still brings (today and later).
export const SEMANA = [
  { fecha: '2026-12-16', res: 21, walk: 19, normal: 34 },
  { fecha: '2026-12-17', res: 11, walk: 15, normal: 29 },
  { fecha: '2026-12-18', res: 17, walk: 22, normal: 36 },
  { fecha: '2026-12-19', walk: 0, sinRes: 30, normal: 78 },
  { fecha: '2026-12-20', res: 11, walk: 0, sinRes: 53, normal: 70 },
];
// Minutes since the reservations were last read from OpenTable.
export const LEIDO = 2;
export const EXP = { visita: ['796500', 70000], cata: ['842882', 45000], picnic: ['793530', 97750] };
export { ms };
