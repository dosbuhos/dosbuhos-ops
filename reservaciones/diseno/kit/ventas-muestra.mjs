// The made-up week of sales (7 to 13 December 2026) every Ventas mock-up shows, as the facts the pages are drawn from.
// It is the sample (VENTAS in datos-sabado.mjs) and, in the app, what the sales modules are built on when a page of
// another section is on screen and no sales were read: nothing of it is ever shown there (src/datos.mjs, hayVentas).
//   periodo, desde, hasta   what the figures cover; hoy and leido (minutes since Parrot was read) for the page around them
//   neto ... brutoAntes     the period's totals and the same of the period before (antes) and a year before (anio)
//   dias                    a row per day with sales: v, the same day the period before and a year before, guests,
//                           checks, the weather [icon, degrees] and the sales of each hour from 10:00 to 18:00
//   lineas                  the lines of business in their fixed order, with the period before and their categories
//   productos               [name, line, pieces, sales, change against the period before in percent]
//   vinos                   a label's bottles at the table, glasses and bottles to go, and its sales
//   pagos                   [way of paying, amount charged, payments]
//   tendencia               twelve weeks ending in the period's: [sales, the same week a year before]; tendenciaDesde
//                           is the Monday of the first
//   reservas                [bookings, people] that came, did not come, cancelled; conReserva and sinReserva: who came
//   clientes                [guest, visits, spent, the visit before]: only managers see them
//   gente                   who came each day: [date, guests, how many of them had booked]
//   notas                   what the Horas page of the mock-up says that sales by the hour cannot prove. Only the sample
//                           has them: a real week never says them
export const VENTAS_MUESTRA = {
  periodo: 'semana', desde: '2026-12-07', hasta: '2026-12-13', hoy: '2026-12-19', leido: 6, tendenciaDesde: '2026-09-21',
  neto: 199385, conIva: 231287, antes: 159375, anio: 148467, comensales: 248, comensalesAntes: 212, ticket: 477, ticketAntes: 455, cuentas: 151, cuentasAntes: 124, cortesias: 12, ticketCuenta: 1320,
  propinas: 12946, propinasAntes: 10300, tarjetas: 162787, descuentos: 16712, descuentosAntes: 14125, bruto: 216097, brutoAntes: 173500,
  dias: [
    { fecha: '2026-12-09', v: 27243, antes: 23468, anio: 17997, com: 42, cuentas: 18, clima: ['sol', 23], horas: [0, 809, 3957, 5241, 694, 9092, 6047, 1403, 0] },
    { fecha: '2026-12-10', v: 25378, antes: 21139, anio: 22102, com: 29, cuentas: 17, clima: ['nube', 19], horas: [0, 0, 1775, 6641, 9268, 5201, 0, 1326, 1166] },
    { fecha: '2026-12-11', v: 24717, antes: 20602, anio: 22303, com: 43, cuentas: 27, clima: ['solnube', 21], horas: [0, 1847, 1122, 3690, 7609, 2749, 3978, 3722, 0] },
    { fecha: '2026-12-12', v: 59771, antes: 53654, anio: 36763, com: 58, cuentas: 44, clima: ['sol', 24], horas: [0, 1330, 6876, 11539, 11491, 11533, 9466, 7538, 0] },
    { fecha: '2026-12-13', v: 62276, antes: 40513, anio: 49302, com: 76, cuentas: 45, clima: ['sol', 25], horas: [0, 4417, 9649, 13102, 12386, 11203, 6433, 4378, 707] },
  ],
  lineas: [
    { n: 'Restaurante', v: 123141, antes: 101400, cats: [['Vinos por botella', 39541], ['Platos fuertes', 32471], ['Quesos y charcutería', 14845], ['Pizzas', 9125], ['Vinos por copa', 8491], ['Postres', 6414]] },
    { n: 'Tours y degustaciones', v: 60397, antes: 47800, cats: [['Degustaciones', 32638], ['Picnics', 20517], ['Visita guiada', 7241]] },
    { n: 'Tienda y vino para llevar', v: 32559, antes: 24300, cats: [['Vino para llevar', 21672], ['Canastas', 7371], ['Otros', 3516]] },
    { n: 'Eventos', v: 0, antes: 0, cats: [] },
  ],
  productos: [
    ['Botella Tempranillo GR', 'Restaurante', 29, 24500, 18], ['Maridaje', 'Tours y degustaciones', 14, 23534, 40], ['Picnic 2 personas', 'Tours y degustaciones', 14, 20517, 27],
    ['Botella Mosaico Blanco', 'Restaurante', 24, 15041, -8], ['Tabla de quesos y charcutería', 'Restaurante', 30, 14845, 12], ['Rack de cordero', 'Restaurante', 20, 12034, 33],
    ['Degustación 4 vinos', 'Tours y degustaciones', 24, 9103, 9], ['Chuleta de cerdo', 'Restaurante', 24, 8255, -14], ['Canasta de regalo', 'Tienda', 9, 7371, 125], ['Visita guiada con degustación', 'Tours y degustaciones', 12, 7241, 0],
    ['Botella Tempranillo GR para llevar', 'Tienda', 12, 7210, 20], ['Botella Mosaico Blanco para llevar', 'Tienda', 14, 6360, 40], ['Botella Umbral para llevar', 'Tienda', 11, 4997, 57],
    ['Pizza margarita', 'Restaurante', 22, 4180, -4], ['Pastel de chocolate', 'Restaurante', 31, 3410, 11], ['Botella Rosado para llevar', 'Tienda', 8, 3103, 0],
  ],
  vinos: [
    { n: 'Tempranillo Gran Reserva', mesa: 29, llevar: 12, copas: 16, v: 24500 + 7210 + 2897 },
    { n: 'Mosaico Blanco', mesa: 24, llevar: 14, copas: 19, v: 15041 + 6360 + 3030 },
    { n: 'Umbral', mesa: 0, llevar: 11, copas: 0, v: 4997 },
    { n: 'Rosado', mesa: 0, llevar: 8, copas: 17, v: 3103 + 2565 },
  ],
  pagos: [['Tarjeta de crédito', 133083, 80], ['Efectivo', 43434, 27], ['Tarjeta de débito', 29704, 16], ['Transferencia', 25065, 16]],
  tendencia: [[210006, 160689], [217496, 147911], [193182, 156353], [209707, 149041], [181288, 178418], [186243, 148455], [200091, 170463], [187458, 153115], [171533, 163446], [211615, 135183], [159375, 134194], [199385, 148467]],
  reservas: { atendidas: [31, 81], faltaron: [4, 15], canceladas: [6, 19] }, conReserva: 81, sinReserva: 167,
  gente: [['2026-12-09', 42, 10], ['2026-12-10', 29, 8], ['2026-12-11', 43, 14], ['2026-12-12', 58, 22], ['2026-12-13', 76, 27]],
  notas: { horasFloja: 'Es la franja con más mesas libres.', horasFuerte: 'Aquí es donde falta mesa, no gente.' },
  canales: [['Por teléfono o en persona', 1316, 6, 3], ['Sin registro en OpenTable', 488, 214, 83], ['En línea', 429, 14, 6]],
  clientes: [['Héctor Sample', 3, 7626, '21 nov'], ['Jorge Demostración', 2, 6129, '2 oct'], ['Luis Muestra', 4, 5647, '4 nov'], ['Lucía Ficticia', 4, 5603, '6 dic'], ['María Prueba', 1, 5533, '5 dic']],
  chispas: { com: [231, 240, 214, 236, 203, 208, 224, 210, 196, 239, 212, 248], ticket: [468, 472, 455, 470, 449, 452, 463, 458, 441, 474, 455, 477], cuentas: [150, 158, 139, 149, 131, 137, 146, 138, 127, 155, 124, 151], prop: [13800, 14200, 12500, 13600, 11800, 12100, 13000, 12200, 11100, 13700, 10300, 12946], desc: [15800, 17900, 14100, 16400, 13200, 14800, 15500, 14900, 12300, 17100, 14125, 16712] },
};
