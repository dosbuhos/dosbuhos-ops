// The links Pulso hands out in replies: where to book, the menu, the experiences, the shop, the club and the fact
// sheets. All of them are already public (the card app at hola.dosbuhos.com shows the same ones). Claude puts the
// ones that answer a guest into a draft. A library people can add to (menus, price lists, photos) comes after Eric
// approves what goes in it (16 Dec 2026).
const OT = 'https://www.opentable.com.mx/booking/experiences-availability?rid=1258120&restref=1258120&lang=es-MX&ot_source=Restaurant%20website&experienceId=';
export const LIGAS = [
  { grupo: 'Reservar', titulo: 'Mesa en el restaurante (OpenTable, de 1 a 10 personas)', url: 'https://www.opentable.com.mx/r/bodega-dos-buhos-reservations-san-miguel-de-allende-1?restref=1258120&lang=es-MX&ot_source=Restaurant%20website' },
  { grupo: 'Reservar', titulo: 'Menú degustación de cinco tiempos, con o sin maridaje', url: `${OT}793495` },
  { grupo: 'Reservar', titulo: 'Visita guiada y cuatro vinos', url: `${OT}796500` },
  { grupo: 'Reservar', titulo: 'Cuatro vinos en la barra, sin recorrido', url: `${OT}842882` },
  { grupo: 'Reservar', titulo: 'Picnic en el viñedo (con un día de anticipación)', url: `${OT}793530` },
  { grupo: 'Reservar', titulo: 'Petanca y espumoso, de dos a seis personas', url: `${OT}796410` },
  { grupo: 'Menús', titulo: 'Menú del restaurante', url: 'https://dosbuhos.com/menu/' },
  { grupo: 'Vinos', titulo: 'Tienda en línea', url: 'https://dosbuhos.com/shop/' },
  { grupo: 'Vinos', titulo: 'El Círculo, club de vinos', url: 'https://dosbuhos.com/wine-club/' },
  { grupo: 'Vinos', titulo: 'Fichas técnicas de los vinos (PDF)', url: 'https://hola.dosbuhos.com/docs/Dos-Buhos-Fichas-Tecnicas-2025-ES.pdf' },
  { grupo: 'Conócenos', titulo: 'Dos Búhos en una página: visitas, restaurante, eventos, vinos, fotos', url: 'https://hola.dosbuhos.com' },
  { grupo: 'Conócenos', titulo: 'Cómo llegar (Google Maps)', url: 'https://maps.google.com/?q=Bodega+Dos+Buhos+San+Miguel+de+Allende' },
  { grupo: 'Prensa', titulo: 'Kit de prensa', url: 'https://hola.dosbuhos.com/press/' },
];
