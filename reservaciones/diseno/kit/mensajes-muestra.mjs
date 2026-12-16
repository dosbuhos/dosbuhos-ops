// The sample of the Mensajes frames (Bandeja on the computer, the phone's list and its conversation sheet): the made-up
// conversations of 30 days as the approved mock-ups show them. The pages are built from this shape (CV in
// src/datos.mjs); the app gives the same shape from /api/conversaciones through adaptarConversaciones (app/adaptar.js).
// Nobody here is real except the team that answers.
//   rango, titulo            the period: '7' | '30' | '90', and its title
//   periodo                  the period in words, "en estos 30 días"
//   leido, canales           when chat and email were last read; where conversations come from
//   atender                  people waiting for a first reply (the hero), heroe / heroeTel its sentence
//   contacto, sinMov         conversations in contact, and how many of them have not moved in 5 days
//   juego, conValor          pesos in play in the open ones, and how many open ones have a value
//   ganadas, ventas, ganado  won in the period, of how many sales closed (won + lost), and the pesos won
//   tito                     { pct, chats, solo }: share Tito resolved alone, chats graded, chats he closed alone
//   semanas                  twelve weeks: [label, needed someone, Tito alone]
//   conteos                  { todas, atender, contacto, cerradas } the tabs' counts; pestana the tab on screen
//   equipos                  [[team, open conversations]] the team chips; equipo the chip pressed ('' none)
//   filas                    the list: { id, dia, hora, nombre, canal, quiere, eq, tema, dueno, duenoCorto, valor,
//                            st (tarde nueva denuevo contactado propuesta seguimiento ganada perdida resuelta), d, av }
//   cerradasN                { ganadas, perdidas, resueltas } closed in the period (the list shows some of them)
//   otrosCorreos             emails that did not ask for a reply
//   abiertas, enfria         open conversations (atender + contacto), and the pesos in the ones not moving
//   embudo                   { llegaron, contactadas, propuesta, ganadas }: { n, valor } of the period's leads, each counted up
//                            to the furthest stage it reached
//   porResolver              { n, sub } what needs a person now (late, wrote again, not moving)
//   sel                      the selected conversation's card (null: none)
export const CONVERSACIONES_MUESTRA = {
  rango: '30', titulo: 'Últimos 30 días', periodo: 'en estos 30 días',
  leido: 'Chat y correo, leídos hace 12 min', canales: 'Sitio web, Instagram, Messenger y correo.',
  atender: 3, heroe: 'La que más lleva: Lucía Herrera, 2 días, en Eventos. Las otras dos escribieron hoy.', heroeTel: 'La que más lleva: 2 días, en Eventos.',
  contacto: 9, sinMov: 2, juego: 1292400, conValor: 11, abiertas: 12, enfria: 486000,
  embudo: { llegaron: { n: 31, valor: 1850000 }, contactadas: { n: 24, valor: 1620000 }, propuesta: { n: 9, valor: 1050000 }, ganadas: { n: 4, valor: 179050 } }, ganadas: 4, ventas: 6, ganado: 179050,
  tito: { pct: 76, chats: 49, solo: 37 },
  semanas: [['28 sep', 4, 7], ['5 oct', 5, 8], ['12 oct', 4, 8], ['19 oct', 6, 9], ['26 oct', 5, 8], ['2 nov', 7, 10], ['9 nov', 5, 9], ['16 nov', 6, 11], ['23 nov', 6, 9], ['30 nov', 8, 11], ['7 dic', 7, 10], ['14 dic', 5, 7]],
  conteos: { todas: 26, atender: 3, contacto: 9, cerradas: 14 }, pestana: 'Todas',
  equipos: [['eventos', 4], ['visitas', 3], ['reservas', 2], ['vinos', 2], ['prensa', 1]], equipo: '',
  filas: [
    ['m1', 'Jue 17', '18:05', 'Lucía Herrera', 'Instagram', 'Boda para 120 personas en octubre de 2027. Pide fechas y precio por persona.', 'eventos', 'Eventos', 'Luis Quezada', 420000, 'tarde', 'hace 2 días'],
    ['m2', 'Hoy', '10:12', 'Mark Sullivan', 'Sitio web', 'Visita guiada en inglés para 14 personas, el 3 de enero.', 'visitas', 'Enoturismo', 'Diana González', 9800, 'nueva', 'llegó hace 3 horas'],
    ['m3', 'Hoy', '12:47', 'Daniela Ochoa', 'Messenger', 'Dos cajas de Tempranillo con envío a Monterrey.', 'vinos', 'Vino menudeo', 'José Luis Zamora', 7200, 'nueva', 'llegó hace 53 min'],
    ['m4', '5 dic', '11:30', 'Paulina Garza', 'Correo', 'Boda de 150 en noviembre de 2027. Quiere venir a conocer el lugar.', 'eventos', 'Eventos', 'Luis Quezada', 480000, 'contactado', 'sin movimiento, 9 días', 1],
    ['m5', '9 dic', '16:22', 'Sofía Lima, La Cava de Polanco', 'Correo', 'Vinoteca en la Ciudad de México: lista de precios de mayoreo.', 'vinos', 'Vino mayoreo', 'José Luis Zamora', 24000, 'propuesta', 'sin movimiento, 8 días', 1],
    ['m6', '10 dic', '09:15', 'Rodrigo Salas, Viajes Bajío', 'Correo', 'Operador de tours: tarifa neta para grupos de 20 cada mes.', 'visitas', 'Operadores', 'Diana González', 56000, 'contactado', 'Diana, ayer'],
    ['m7', '10 dic', '20:41', 'Jorge Estrada', 'Instagram', 'Pedida de mano con cena privada en el viñedo, en enero.', 'eventos', 'Eventos', 'Luis Quezada', 38000, 'contactado', 'Luis, hace 2 días'],
    ['m8', '11 dic', '13:02', 'Mónica Téllez, revista Sabores', 'Correo', 'Reportaje de bodegas de Guanajuato: pide fotos y una entrevista.', 'prensa', 'Prensa', 'Diana González', 0, 'seguimiento', 'Diana, hace 2 días'],
    ['m9', '12 dic', '17:48', 'Ramón Castillo', 'Messenger', 'Mesa para 12 el domingo 27, con pastel.', 'reservas', 'Restaurante', 'Diana González', 9600, 'contactado', 'Diana, hace 3 días'],
    ['m10', 'Dom 13', '08:20', 'Andrea Montaño', 'Correo', 'Cena de aniversario de su empresa para 80, el 13 de febrero.', 'eventos', 'Eventos', 'Melanie Harris', 236000, 'propuesta', 'Melanie, hace 4 días'],
    ['m11', 'Mié 16', '19:06', 'Hannah Brooks', 'Sitio web', 'Degustación privada para 8, el 27 de diciembre.', 'visitas', 'Enoturismo', 'Diana González', 7600, 'denuevo', 'hoy, 9:30'],
    ['m12', 'Mié 16', '21:10', 'Carlos Benítez', 'Instagram', 'Picnic para 6 con niños, el 2 de enero.', 'reservas', 'Restaurante', 'Diana González', 4200, 'contactado', 'Diana, ayer'],
    ['m13', 'Vie 18', '11:15', 'Elena Vargas', 'Instagram', 'Preguntó si pueden venir con su perro a la visita.', 'visitas', 'Enoturismo', 'Diana González', 0, 'resuelta', 'Diana, viernes 18'],
    ['m14', 'Jue 17', '12:30', 'Mariana Soto', 'Correo', 'Comida de fin de año para 35 de su oficina.', 'eventos', 'Eventos', 'Luis Quezada', 68000, 'ganada', 'Luis, jueves 17'],
    ['m15', 'Mié 16', '10:05', 'Tom Greene', 'Sitio web', 'Visita guiada privada para 10.', 'visitas', 'Enoturismo', 'Diana González', 7850, 'ganada', 'Diana, miércoles 16'],
    ['m16', 'Dom 13', '15:40', 'Óscar Rivas', 'Correo', 'Boda en 2027 para 110 personas.', 'eventos', 'Eventos', 'Luis Quezada', 380000, 'perdida', 'eligió otra sede'],
  ].map(([id, dia, hora, nombre, canal, quiere, eq, tema, dueno, valor, st, d, av]) => ({ id, dia, hora, nombre, canal, quiere, eq, tema, dueno,
    duenoCorto: dueno === 'José Luis Zamora' ? 'José Luis' : dueno.split(' ')[0], valor, st, d, av: !!av, cerrada: ['ganada', 'perdida', 'resuelta'].includes(st) })),
  cerradasN: { ganadas: 4, perdidas: 2, resueltas: 8 }, otrosCorreos: 24,
  porResolver: { n: 4, sub: '1 sin respuesta, 1 escribió de nuevo y 2 sin movimiento' },
  // The card. chip: the stage as on the list; meta: [team, then facts as HTML]; alerta: HTML or ''; botones: [{ tipo:
  // wa | tel | canal | correo, texto, liga }] (the first is the main one); nota: the line under the buttons; tiene:
  // { nombre, por }; recorrido: [[step, date or '']]; etapa: the stage's name in the selector; valor: { n, por } or null;
  // contacto: lines; conoce: a sentence; mensajes: [[who, text, ours]].
  sel: { id: 'm1', dia: 'Jue 17', hora: '18:05', canal: 'Instagram', st: 'tarde', nombre: 'Lucía Herrera', eq: 'eventos', tema: 'Eventos',
    meta: ['<span><span class="fig gr">120</span> personas</span>', '<span>Octubre de 2027</span>'],
    alerta: 'Lleva 2 días sin respuesta. <b>Contéstale hoy y anota en qué quedó.</b>',
    quiere: 'Quiere casarse en el viñedo. Pide fechas libres en octubre de 2027, precio por persona y saber si la ceremonia puede ser entre las vides. Dejó su WhatsApp.',
    botones: [{ tipo: 'wa', texto: 'Responder por WhatsApp', liga: '' }, { tipo: 'tel', texto: 'Llamar', liga: '' }, { tipo: 'canal', texto: 'Instagram', liga: '' }],
    nota: 'El mensaje sale escrito con su nombre y lo que pidió; lo puedes cambiar antes de mandarlo. Instagram solo lo abre Diana.',
    tiene: { nombre: 'Luis Quezada', por: 'Pulso se la dio por ser de Eventos.' },
    recorrido: [['Llegó', '17 dic'], ['Asignada', '17 dic'], ['Contactada', ''], ['Propuesta', ''], ['Cerrada', '']],
    etapa: 'Por atender', valor: { n: 420000, por: 'Estimado por Claude: 120 personas a $3,500.' },
    contacto: ['+52 415 555 0142', '@lucia.herrera.mx'], conoce: 'Primera vez que escribe.',
    mensajes: [['Lucía, 18:05', 'Hola, me caso en octubre de 2027 y me encantó su viñedo. ¿Tienen fechas?'],
      ['Tito', 'Felicidades, Lucía. Sí hacemos bodas. Las fechas y los precios los ve nuestro equipo de eventos. ¿Me dejas tu WhatsApp?', true],
      ['Lucía, 18:09', 'Claro: 415 555 0142. Seríamos unas 120 personas, con ceremonia ahí mismo si se puede.'],
      ['Tito', 'Gracias. Luis, de eventos, te escribe hoy mismo.', true]] },
};
