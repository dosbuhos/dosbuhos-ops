// The experiences Pulso suggests in Programas (Eric, 17 Dec 2026: "not just programs but experiences, culinary or wine…
// they can't be run-of-the-mill"). Each one is a concept with a ritual, a place and an hour of the estate, and something
// the guest takes home; written so the team can run it as it is or change it. Each also says what it is for (objetivos),
// how it is sold (cupo, sessions in its month, the share of seats it usually fills, price per person with IVA, what it
// costs to put on in that month) and the Parrot item that counts it, so the page can estimate it and measure it later.
// Prices are suggestions near what the house already charges (Parrot, Aug–Dec 2026, net of IVA): tour with 4 wines $608,
// maridaje $1,681, picnic per person $800, Pisca de Uva $431, petanque $345.
//   c      stable key (a program activated from it keeps `exp:<c>:<month or date>` as its origen)
//   t, g   name and the one line that sells it          e      what happens, in two or three sentences
//   fmt    when, how long, how many                      obj    objetivos (OBJETIVOS keys)
//   m      months it fits (1-12), or f: the date it is tied to (YYYY-MM-DD; fin: its last day)
//   dia    weekday it runs (0 Sunday .. 6 Saturday)     cupo, ses, ll: seats per session, sessions in its month, share filled
//   pp     price per person (MXN with IVA)            pres   what it costs to put on in its month (MXN)
//   prod   words of its item in Parrot                  med    the number that says whether it worked
//   ali    who to do it with                           dif    how it gets out, step by step (src/difusion.js holds them
//                                                             for the first 36; the ones with partners carry their own)
//   con    the short tag of one built around a partner («Con chef invitado»), shown on its row
//   dias   weekdays it runs when more than one          hi, hf  its hours ('HH:MM'): measured in that slot
//   desc   % off it gives    regalo  pesos it gives per guest otherwise (a glass)    costo  pesos to serve one guest
//   cod    its code at the register                     ant    days ahead a booking must be made to get the reward
//   unidad what it counts when it is not people ('compras' for the wine at year end)
//   siembra  for one that brings no paying guests that day (a creators' day, a morning for travel agents): what it
//            brings instead; its estimate is 0 people and this line
import { DIFUSION, adelanto } from './difusion.js';
export const OBJETIVOS = [
  { k: 'llenar-mes', t: 'Llenar el mes' },
  { k: 'temporada-baja', t: 'Temporada baja' },
  { k: 'dias-flojos', t: 'Días flojos' },
  { k: 'marca', t: 'Presencia de marca' },
  { k: 'vender-vino', t: 'Vender vino' },
  { k: 'comunidad', t: 'Comunidad' },
];
export const OBJETIVO = Object.fromEntries(OBJETIVOS.map((o) => [o.k, o.t]));
const TODO = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export const CATALOGO = [
  // ---- through the year ----
  { c: 'mesa-larga', t: 'La mesa larga', g: 'Treinta desconocidos en una sola mesa bajo los mezquites, con lo que dio la huerta esa semana.',
    e: 'Una mesa corrida con mantel de lino entre los mezquites, puesta para el atardecer. Cinco tiempos de la huerta y cinco vinos; cada vino lo presenta quien lo hizo, en una frase. El pan se parte en la mesa y la sobremesa sigue junto al fuego.',
    fmt: 'Un sábado al mes, de 17:30 a 21:00. 30 lugares con prepago.', obj: ['llenar-mes', 'marca', 'vender-vino'], m: [3, 4, 5, 6, 7, 8, 9, 10, 11], dia: 6,
    cupo: 30, ses: 1, ll: 0.8, pp: 2200, pres: 6000, prod: 'mesa larga', med: 'Lugares vendidos de «Mesa larga» en Parrot; lleno cinco días antes.' },
  { c: 'jueves-huerta', t: 'Jueves de huerta', g: 'El jueves se cosecha con el cocinero lo que se va a comer ese día.',
    e: 'A las 12:30 el cocinero recorre la huerta orgánica con los invitados y cortan juntos hierbas, flores y hojas. Con eso sale una comida de tres tiempos con una copa de Mosaico Blanco. Cada quien se lleva un manojo de hierbas envuelto en papel.',
    fmt: 'Cada jueves, de 12:30 a 15:00. 12 lugares.', obj: ['dias-flojos', 'temporada-baja', 'marca'], m: TODO, dia: 4,
    cupo: 12, ses: 4, ll: 0.6, pp: 1150, pres: 1500, prod: 'jueves de huerta', med: 'Lugares vendidos de «Jueves de huerta» y personas los jueves contra el año pasado.' },
  { c: 'barrica-abierta', t: 'Barrica abierta', g: 'Probar el vino antes de que sea vino, con la enóloga y la pipeta.',
    e: 'En la cava se abren tres barricas y se sirve con la pipeta el mismo vino en distintas etapas, junto a la botella terminada. Se habla de lo que hacen el tiempo y la madera, sin tecnicismos. Al final cada quien puede apartar botellas de la próxima añada a precio de preventa.',
    fmt: 'El segundo miércoles de cada mes, a las 17:00. 16 lugares.', obj: ['dias-flojos', 'vender-vino', 'comunidad'], m: TODO, dia: 3,
    cupo: 16, ses: 1, ll: 0.75, pp: 850, pres: 800, prod: 'barrica abierta', med: 'Lugares vendidos y botellas apartadas en preventa esa tarde.' },
  { c: 'ensamble', t: 'Ensamble', g: 'Cada pareja hace su propio vino con tres varietales de la casa y se lleva su botella.',
    e: 'Taller en la bodega con probetas y pipetas: se prueban tres vinos base, se mide y se mezcla hasta dar con el propio. Cada pareja embotella su ensamble, le pone nombre y lo etiqueta a mano. La mezcla favorita del mes se sirve por copa en el restaurante con el nombre de quien la hizo.',
    fmt: 'Jueves a las 16:00, dos horas. 10 lugares.', obj: ['dias-flojos', 'vender-vino', 'marca'], m: TODO, dia: 4,
    cupo: 10, ses: 4, ll: 0.6, pp: 1600, pres: 2500, prod: 'ensamble', med: 'Lugares vendidos de «Ensamble» y botellas compradas al terminar.' },
  { c: 'capilla-luz', t: 'Vino y luz en la capilla', g: 'Cuatro vinos en la capilla, cada uno con su luz y su paisaje proyectado.',
    e: 'Con la proyección de Contemplo, la capilla cambia con cada copa: el viñedo al amanecer para el blanco, la tierra para el rosado, la noche para los tintos. Cada vino se presenta con una sola frase y se prueba en silencio. Al salir, fogata en el jardín y la botella de la noche a la venta.',
    fmt: 'Viernes a las 19:00 y a las 20:15. 20 lugares por sesión.', obj: ['marca', 'temporada-baja', 'llenar-mes'], m: TODO, dia: 5,
    cupo: 20, ses: 8, ll: 0.55, pp: 750, pres: 3000, prod: 'capilla', med: 'Lugares vendidos por sesión y botellas vendidas al salir.' },
  { c: 'sobremesa', t: 'Sobremesa de residentes', g: 'El primer miércoles del mes, mesa para quienes viven en San Miguel y alguien que nunca ha venido.',
    e: 'Comida de tres tiempos a precio de residente, con el vino del mes y una plática corta de alguien del pueblo: un artesano, un productor, la enóloga. La regla es una: cada quien trae a alguien que no conoce la bodega.',
    fmt: 'Primer miércoles de cada mes, a las 13:30. 40 lugares.', obj: ['dias-flojos', 'comunidad', 'temporada-baja'], m: TODO, dia: 3,
    cupo: 40, ses: 1, ll: 0.7, pp: 750, pres: 1000, prod: 'sobremesa', med: 'Lugares vendidos y correos nuevos en Klaviyo de quienes vinieron por primera vez.' },
  { c: 'concierto', t: 'Concierto al atardecer', g: 'Un sábado al mes, música en vivo frente al viñedo mientras se pone el sol.',
    e: 'Un músico o un trío acústico (bolero, son, jazz) en el jardín del vino, con el viñedo detrás. El boleto incluye una copa; las mesas se reservan con botella. Cada concierto se anuncia con el nombre del músico y el vino que lo acompaña.',
    fmt: 'Un sábado al mes, de 17:30 a 19:30. 60 lugares.', obj: ['llenar-mes', 'marca', 'vender-vino'], m: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11], dia: 6,
    cupo: 60, ses: 1, ll: 0.7, pp: 550, pres: 7000, prod: 'concierto', med: 'Boletos vendidos y vino vendido esa tarde.' },
  { c: 'noche-buhos', t: 'Noche de búhos', g: 'De noche en el viñedo, con un astrónomo, tres vinos y los búhos que dan nombre a la casa.',
    e: 'Al caer la noche se camina con lámparas entre las hileras hasta un claro sin luces. Un astrónomo de San Miguel señala las constelaciones; con suerte se escucha a los búhos. Tres vinos y caldo caliente, sentados en mantas.',
    fmt: 'El sábado más cercano a la luna nueva, de 19:30 a 21:30. 24 lugares.', obj: ['marca', 'llenar-mes', 'temporada-baja'], m: [10, 11, 12, 1, 2, 3, 4], dia: 6,
    cupo: 24, ses: 1, ll: 0.8, pp: 1100, pres: 2500, prod: 'noche de búhos', med: 'Lugares vendidos de «Noche de búhos»; lleno una semana antes.' },
  { c: 'liga-petanque', t: 'Liga de petanque', g: 'Seis jueves de petanque por equipos, con tabla de posiciones y espumoso en la cancha.',
    e: 'Equipos de cuatro: residentes, hoteles, oficinas. Cada jornada termina con espumoso y botanas en la cancha. El equipo campeón escribe su nombre en una barrica y se lleva una caja.',
    fmt: 'Jueves de 17:00 a 19:00, seis semanas. 8 equipos.', obj: ['dias-flojos', 'comunidad', 'vender-vino'], m: [3, 4, 5, 9, 10, 11], dia: 4,
    cupo: 32, ses: 4, ll: 0.65, pp: 400, pres: 1500, prod: 'liga', med: 'Equipos inscritos y botellas vendidas por jornada.' },
  // ---- seasons ----
  { c: 'poda', t: 'Poda de invierno', g: 'En enero se poda: aprender a leer una cepa dormida y comer junto al fuego de sarmientos.',
    e: 'El equipo de viñedo enseña, tijera en mano, a decidir qué sarmiento se queda y cuál se corta. Con los sarmientos podados se prende el fuego en el que se asa la comida. Vino tinto caliente de bienvenida y Tempranillo 1524 en la mesa.',
    fmt: 'Sábados de enero y febrero, de 10:30 a 14:00. 16 lugares.', obj: ['temporada-baja', 'marca', 'comunidad'], m: [1, 2], dia: 6,
    cupo: 16, ses: 4, ll: 0.7, pp: 1400, pres: 2000, prod: 'poda', med: 'Lugares vendidos de «Poda» y personas los sábados de enero contra el año pasado.' },
  { c: 'enero-residentes', t: 'Enero de residentes', g: 'Degustación 2x1 de miércoles a viernes para quien vive en San Miguel.',
    e: 'Con INE o comprobante de domicilio de San Miguel, la degustación de 4 vinos es 2x1 de miércoles a viernes. Se anuncia en los grupos de residentes y en el correo a la lista; la idea es que vuelvan con sus visitas.',
    fmt: 'De miércoles a viernes, todo enero.', obj: ['temporada-baja', 'dias-flojos', 'comunidad'], m: [1],
    cupo: 8, ses: 13, ll: 0.5, pp: 225, pres: 1000, prod: 'residente', med: 'Degustaciones «Residente» vendidas de miércoles a viernes contra enero del año pasado.' },
  { c: 'menu-lluvias', t: 'Menú de lluvias', g: 'Huitlacoche, hongos y flor de calabaza: lo que trae el agua, con los tintos de la casa.',
    e: 'De junio a septiembre la carta suma un menú de cuatro tiempos con lo que da la temporada de lluvias en el Bajío, servido frente al viñedo mojado. Cada tiempo con un vino; quien lo pide se lleva la receta del caldo de hongos.',
    fmt: 'De miércoles a domingo, de junio a septiembre. Menú de cuatro tiempos.', obj: ['temporada-baja', 'vender-vino', 'llenar-mes'], m: [6, 7, 8, 9],
    cupo: 120, ses: 1, ll: 0.6, pp: 1350, pres: 1500, prod: 'menú de lluvias', med: 'Menús vendidos en Parrot y vino por mesa contra la carta.' },
  { c: 'visita-once', t: 'La visita de las once', g: 'La mañana en la finca antes de la primera copa: café, viñedo, arte y cava, y la comida al mediodía.',
    e: 'A las 11:00, café o agua fresca de la huerta, sin vino. A las 11:15, el viñedo, la capilla y la cava con un guía, en inglés o en español. A las 12:00, la cata o la comida en el restaurante, para quien quiera; a las 13:30, la tienda. Hay camino sin alcohol de principio a fin. Un código por hotel dice quién manda a quién; a cada conserje se le lleva una botella y cada mes se le cuenta cuántos envió.',
    fmt: 'De miércoles a domingo, a las 11:00. 16 lugares por visita.', obj: ['llenar-mes', 'temporada-baja', 'dias-flojos'], m: TODO, hi: '11:00', hf: '13:30',
    cupo: 16, ses: 20, ll: 0.35, pp: 700, pres: 2500, prod: 'visita 11', med: 'Visitas vendidas por código de hotel en OpenTable, y cuántas se quedan a comer.' },
  { c: 'envero', t: 'Envero', g: 'En julio la uva cambia de color: caminar el viñedo probando de hilera en hilera.',
    e: 'Caminata al final de la tarde, cuando las uvas pasan de verde a morado. Se prueban bayas de distintas hileras y se explica cómo se decide el día de la pisca. Termina con una copa de Rosé de Cabernet Franc y la preventa de la pisca.',
    fmt: 'Sábados de julio a las 18:00. 20 lugares.', obj: ['vender-vino', 'marca'], m: [7], dia: 6,
    cupo: 20, ses: 4, ll: 0.6, pp: 600, pres: 800, prod: 'envero', med: 'Lugares vendidos y preventas de la pisca apartadas.' },
  { c: 'pisca-amanecer', t: 'Pisca al amanecer', g: 'Cortar uva con la primera luz y desayunar entre las hileras.',
    e: 'Salida a las 7:00 con tijeras y cajas: cada grupo corta una hilera con el equipo de viñedo. Desayuno de campo con pan de la casa y mosto recién prensado. La uva que cortan entra ese día a la bodega y se les avisa cuando sale su vino.',
    fmt: 'Sábados y domingos de pisca, de 7:00 a 10:30. 30 lugares.', obj: ['marca', 'llenar-mes', 'vender-vino'], m: [8, 9],
    cupo: 30, ses: 6, ll: 0.85, pp: 1500, pres: 4000, prod: 'pisca', med: 'Lugares vendidos de «Pisca» y cuántos dejan su correo para el aviso de su vino.' },
  { c: 'planners', t: 'Tarde de planners', g: 'La bodega puesta como boda para los wedding planners de San Miguel y Querétaro.',
    e: 'Se monta una mesa de boda completa en el jardín: menú de prueba, los vinos de la carta de eventos y un recorrido por los espacios. Cada planner se lleva el dossier y una botella.',
    fmt: 'Un miércoles, de 16:00 a 19:00. 20 invitados.', obj: ['marca', 'llenar-mes'], m: [9, 10], dia: 3,
    cupo: 20, ses: 1, ll: 0.8, pp: 0, pres: 12000, prod: '', med: 'Cotizaciones de eventos que llegan de esos planners en los 60 días siguientes.' },
  { c: 'posadas', t: 'Posadas y regalos de empresa', g: 'La posada de la oficina en el viñedo, y las cajas de vino para regalar.',
    e: 'Paquetes de posada para equipos de 15 a 60 personas: comida, piñata, vino y fogata. A las mismas empresas se les ofrecen cajas de regalo con su nombre en la etiqueta.',
    fmt: 'Del 1 al 20 de diciembre; se vende desde octubre.', obj: ['vender-vino', 'llenar-mes'], m: [11, 12],
    cupo: 30, ses: 6, ll: 0.6, pp: 1300, pres: 3000, prod: 'posada', med: 'Posadas cerradas y cajas vendidas a empresas.' },
  // ---- dates ----
  { c: 'comida-25', t: 'Comida del 25', f: '2026-12-25', g: 'Para quien no quiere cocinar en Navidad: comida de cuatro tiempos el 25 y cajas de regalo antes.',
    e: 'El 25 de diciembre, comida de Navidad de cuatro tiempos con espumoso de bienvenida. Antes, cajas de regalo con dos o tres botellas y algo de la cocina, listas para recoger.',
    fmt: 'Viernes 25 de diciembre, de 13:00 a 18:00; cajas hasta el 23.', obj: ['llenar-mes', 'vender-vino'],
    cupo: 100, ses: 1, ll: 0.7, pp: 1500, pres: 3000, prod: 'navidad', med: 'Personas el 25 y cajas vendidas.' },
  { c: 'brindis-31', t: 'Brindis temprano', f: '2026-12-31', g: 'El 31, espumoso al atardecer antes de la cena de cada quien.',
    e: 'De 16:00 a 19:00 del 31 de diciembre: espumoso, botanas de la cocina y el último atardecer del año sobre el viñedo. Termina a tiempo para la cena en casa.',
    fmt: 'Jueves 31 de diciembre, de 16:00 a 19:00.', obj: ['llenar-mes', 'vender-vino', 'comunidad'],
    cupo: 80, ses: 1, ll: 0.6, pp: 650, pres: 2000, prod: 'brindis', med: 'Personas el 31 y botellas de espumoso vendidas.' },
  { c: 'ano-nuevo', t: 'Comida de Año Nuevo', f: '2027-01-01', g: 'Una comida tranquila el 1 de enero, para quien se queda en San Miguel.',
    e: 'Menú fijo con caldo, pan de la casa y espumoso, servido sin prisa a partir de la una. Para residentes y para quien pasa las fiestas en San Miguel.',
    fmt: 'Viernes 1 de enero, de 13:00 a 18:00.', obj: ['temporada-baja', 'comunidad'],
    cupo: 80, ses: 1, ll: 0.6, pp: 1100, pres: 1500, prod: 'año nuevo', med: 'Personas con prepago para el 1 de enero.' },
  { c: 'reyes', t: 'Rosca, vino y el niño', f: '2027-01-06', g: 'Rosca de Reyes con vino dulce; a quien le salga el niño, lo esperamos en la Candelaria.',
    e: 'Del 2 al 6 de enero la visita guiada termina con rosca de la casa y un vino dulce o espumoso. A quien le toque el niño se le da una tarjeta: el fin de semana de la Candelaria vuelve con su mesa y los tamales van por la casa.',
    fmt: 'Del sábado 2 al miércoles 6 de enero, después de cada visita.', obj: ['temporada-baja', 'llenar-mes', 'comunidad'],
    cupo: 16, ses: 8, ll: 0.6, pp: 750, pres: 2500, prod: 'reyes', med: 'Visitas con rosca vendidas y cuántas tarjetas del niño vuelven en la Candelaria.' },
  { c: 'candelaria', t: 'Tamales y tintos', f: '2027-02-07', g: 'La Candelaria: tamales de la cocina con tintos de la casa, y quienes sacaron el niño, invitados.',
    e: 'Comida de tamales de la cocina (mole, rajas, dulce) con un maridaje de tintos. Los que sacaron el niño en Reyes traen su tarjeta y su mesa. Para oficinas y grupos de amigos.',
    fmt: 'Domingo 7 de febrero (el 2 cae en martes, día de cierre), de 13:00 a 17:00.', obj: ['temporada-baja', 'comunidad'],
    cupo: 60, ses: 1, ll: 0.6, pp: 650, pres: 1500, prod: 'tamales', med: 'Personas reservadas y tarjetas del niño que regresan.' },
  { c: 'ano-nuevo-chino', t: 'Cena de Año Nuevo Chino', f: '2027-02-06', agenda: true, g: 'Ya está en agenda: el trabajo es llenarla.',
    e: 'La cena ya está programada. Falta anunciarla en redes, en el correo a la lista y con los concierges, con cupo limitado y prepago.',
    fmt: 'Sábado 6 de febrero.', obj: ['llenar-mes'],
    cupo: 60, ses: 1, ll: 0.85, pp: 1800, pres: 3000, prod: 'año nuevo chino', med: 'Lugares vendidos contra el cupo; lleno una semana antes.' },
  { c: 'hilera-para-dos', t: 'Una hilera para dos', f: '2027-02-14', g: 'San Valentín: cada pareja tiene su propia hilera del viñedo para la tarde, con canasta y botella.',
    e: 'A la hora dorada cada pareja llega a su hilera: manta, canasta de la cocina con quesos, pan de la casa y fresas, y una botella de rosado o espumoso. Un músico camina entre las hileras al ponerse el sol. Al irse, una foto instantánea en un sobre con el sello de la bodega.',
    fmt: 'Sábado 13 y domingo 14 de febrero, de 16:30 a 19:00. 14 parejas por día.', obj: ['llenar-mes', 'marca', 'vender-vino'],
    cupo: 28, ses: 2, ll: 0.85, pp: 1900, pres: 4000, prod: 'hilera', med: 'Parejas con prepago; lleno una semana antes.' },
  { c: 'equinoccio', t: 'Comida del equinoccio', f: '2027-03-20', g: 'El día y la noche duran lo mismo: una comida que empieza con luz y termina con velas.',
    e: 'Comida larga al aire libre que empieza a las 15:00 con blancos y termina a la luz de las velas con tintos, con música a la caída del sol. El menú abre la primavera de la huerta.',
    fmt: 'Sábado 20 de marzo, de 15:00 a 20:00. 40 lugares.', obj: ['marca', 'llenar-mes'],
    cupo: 40, ses: 1, ll: 0.75, pp: 1800, pres: 4000, prod: 'equinoccio', med: 'Personas con prepago.' },
  { c: 'semana-santa', t: 'Semana Santa en el viñedo', f: '2027-03-21', fin: '2027-03-28', g: 'Visitas en inglés todos los días y un paquete de visita y comida para quien viene de fuera.',
    e: 'Horario extendido y visitas guiadas diarias en inglés y en español; paquete de visita, degustación y comida que se vende por adelantado a hoteles y agencias.',
    fmt: 'Del domingo 21 al domingo 28 de marzo.', obj: ['llenar-mes'],
    cupo: 16, ses: 14, ll: 0.7, pp: 1800, pres: 2000, prod: 'paquete', med: 'Personas en visita guiada esa semana contra la Semana Santa anterior.' },
  { c: 'hortelanos', t: 'Pequeños hortelanos', f: '2027-04-30', g: 'Día del Niño: los niños siembran su propia maceta en la huerta y se la llevan a casa.',
    e: 'Mientras los papás prueban vinos, los niños siembran en la huerta con el hortelano: tierra, semilla y una maceta de barro con su nombre. Picnic familiar en el pasto, con limonada y agua de la casa.',
    fmt: 'Viernes 30 de abril y el fin de semana, de 12:00 a 15:00.', obj: ['llenar-mes', 'comunidad'],
    cupo: 40, ses: 3, ll: 0.6, pp: 900, pres: 2500, prod: 'hortelanos', med: 'Familias reservadas y macetas entregadas.' },
  { c: 'madres', t: 'Comida de las madres', f: '2027-05-09', g: 'Comida de tres generaciones; cada mamá se lleva una planta de la huerta.',
    e: 'Menú fijo de cuatro tiempos con copa de bienvenida y mesas largas para familias. Cada mamá se lleva una lavanda o un romero de la huerta en maceta de barro. Se reserva con prepago.',
    fmt: 'Domingo 9 de mayo (el 10 cae en lunes).', obj: ['llenar-mes', 'vender-vino'],
    cupo: 120, ses: 1, ll: 0.85, pp: 1500, pres: 5000, prod: 'madres', med: 'Personas con prepago; lleno diez días antes.' },
  { c: 'cata-ciegas', t: 'Cata a ciegas', f: '2027-06-03', g: 'Día del Sommelier: por equipos se adivina uva y añada; el que gana se lleva la caja.',
    e: 'Cata a ciegas por equipos con el sommelier de la casa: seis copas negras, una hoja para apuntar y una pista por ronda. El equipo que más acierta se lleva una caja; después, la botella de cada copa a la venta.',
    fmt: 'Jueves 3 de junio a las 18:00. 24 lugares.', obj: ['dias-flojos', 'vender-vino', 'temporada-baja'],
    cupo: 24, ses: 1, ll: 0.75, pp: 950, pres: 1500, prod: 'cata a ciegas', med: 'Lugares vendidos y botellas vendidas al terminar.' },
  { c: 'asado-sarmientos', t: 'Asado de sarmientos', f: '2027-06-20', g: 'Día del Padre: carne al fuego de sarmientos y tintos de guarda.',
    e: 'Parrilla al fuego de los sarmientos de la poda, cortes a la mesa y una cata de tintos de guarda con el Tempranillo 1524. Para familias, con mesa de niños.',
    fmt: 'Domingo 20 de junio, de 13:00 a 18:00.', obj: ['llenar-mes', 'temporada-baja', 'vender-vino'],
    cupo: 100, ses: 1, ll: 0.75, pp: 1400, pres: 4000, prod: 'asado', med: 'Personas reservadas contra el Día del Padre anterior.' },
  { c: 'cuatro-julio', t: '4 de julio en el jardín', f: '2027-07-04', g: 'Para la comunidad de Estados Unidos: parrilla, rosado y petanque.',
    e: 'Comida en el jardín del vino con parrilla, elotes de la huerta y Rosé de Cabernet Franc, y torneo de petanque por la tarde. Se anuncia en los grupos de residentes y con los hoteles.',
    fmt: 'Domingo 4 de julio, de 13:00 a 18:00.', obj: ['comunidad', 'llenar-mes'],
    cupo: 80, ses: 1, ll: 0.7, pp: 1100, pres: 3000, prod: '4 de julio', med: 'Personas ese día y correos nuevos en Klaviyo.' },
  { c: 'nogada', t: 'Chiles en nogada y rosado', f: '2027-09-15', fin: '2027-09-19', g: 'La temporada de nogada con el rosado de la casa, del 15 al 19 de septiembre.',
    e: 'Chiles en nogada de la cocina con granada y nuez de la temporada, maridados con el Rosé de Cabernet Franc. El 15, mesa mexicana y cantina de la casa para el grito.',
    fmt: 'Del miércoles 15 al domingo 19 de septiembre.', obj: ['temporada-baja', 'vender-vino', 'llenar-mes'],
    cupo: 30, ses: 5, ll: 0.6, pp: 950, pres: 2000, prod: 'nogada', med: 'Chiles en nogada vendidos y rosado vendido esos días.' },
  { c: 'mesa-guanajuato', t: 'Mesa de Guanajuato', f: '2027-10-07', g: 'Día del Vino Mexicano: nuestros vinos junto a un vino invitado de Guanajuato, con su productor.',
    e: 'Cata de cuatro vinos de la casa y uno invitado de otra bodega de Guanajuato, con quien lo hace. Se habla de lo que dan la altura y la tierra del Bajío. La copa del vino invitado queda en la carta toda la semana.',
    fmt: 'Jueves 7 de octubre a las 18:00, y la semana entera por copa.', obj: ['marca', 'dias-flojos', 'temporada-baja'], con: 'Con otra bodega',
    cupo: 30, ses: 1, ll: 0.7, pp: 850, pres: 2000, prod: 'guanajuato', med: 'Lugares vendidos y copas vendidas esa semana contra la anterior.' },
  { c: 'altar-capilla', t: 'Altar en la capilla', f: '2027-10-31', g: 'Ofrenda con la cosecha del año en la capilla, recorrido con velas y tintos.',
    e: 'La capilla se vuelve altar con la uva, el pan y las flores de la cosecha; cada invitado puede traer la foto de alguien para la ofrenda. Recorrido con velas por el viñedo al anochecer y cata de tintos con pan de muerto.',
    fmt: 'Sábado 30 y domingo 31 de octubre, de 18:00 a 20:30. 30 lugares por noche.', obj: ['temporada-baja', 'marca', 'vender-vino'],
    cupo: 30, ses: 2, ll: 0.85, pp: 1100, pres: 4000, prod: 'altar', med: 'Lugares vendidos de «Altar»; lleno una semana antes.' },
  { c: 'vertical-tempranillo', t: 'Vertical de Tempranillo', f: '2027-11-11', g: 'Día del Tempranillo: varias añadas del 1524, lado a lado.',
    e: 'Añadas del Tempranillo 1524 servidas juntas, para ver lo que hace el tiempo en la botella, con quesos curados y un plato de la cocina. Al terminar, cajas mixtas de añadas a la venta.',
    fmt: 'Jueves 11 de noviembre a las 18:00. 24 lugares.', obj: ['vender-vino', 'dias-flojos'],
    cupo: 24, ses: 1, ll: 0.8, pp: 1200, pres: 1000, prod: 'vertical', med: 'Lugares vendidos y cajas de añadas vendidas.' },
  { c: 'thanksgiving', t: 'Thanksgiving en el viñedo', f: '2027-11-25', g: 'Pavo con mole, calabaza de la huerta y mesas largas para quien está lejos de casa.',
    e: 'Cena de Thanksgiving para residentes de Estados Unidos y Canadá: pavo con mole de la casa, calabaza y elote de la huerta, pay de calabaza. Mesas largas compartidas, con reservación y prepago.',
    fmt: 'Jueves 25 de noviembre, de 14:00 a 19:00.', obj: ['comunidad', 'dias-flojos', 'llenar-mes'],
    cupo: 90, ses: 1, ll: 0.8, pp: 1650, pres: 3000, prod: 'thanksgiving', med: 'Personas con prepago; lleno dos semanas antes.' },

  // ---- with partners (Eric, 17 Dec 2026: guest chefs, hotels like Rosewood, co-branders, creators; not alone) ----
  { c: 'cocina-invitada', t: 'Cocina invitada', g: 'Un chef de otro restaurante cocina una noche con el nuestro, con la huerta y nuestros vinos.',
    e: 'Un viernes al mes, un chef invitado y Lalo cocinan cinco tiempos a cuatro manos con lo de la huerta y la cocina de la casa del invitado; cada plato con un vino de Dos Búhos que presenta la enóloga. Cada invitado se lleva la receta de un plato firmada por los dos chefs.',
    fmt: 'Un viernes al mes, de 19:00 a 22:30. 40 lugares con prepago.', obj: ['llenar-mes', 'marca', 'dias-flojos', 'vender-vino'], m: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], dia: 5, con: 'Con chef invitado',
    cupo: 40, ses: 1, ll: 0.85, pp: 2600, pres: 14000, prod: 'cocina invitada', med: 'Lugares vendidos, cuántos llegaron por el chef invitado (su código) y botellas vendidas esa noche.',
    ali: 'Chefs de restaurantes con los que ya hay trato (Quince, Francisca), de cocinas de hotel de San Miguel como Moxi, en Matilda, y de Querétaro y la Ciudad de México. El chef pone la mitad del público y su nombre; nosotros la finca, la huerta y el vino.',
    dif: ['8 semanas antes: se cierra el chef y la fecha; él y nosotros la anunciamos juntos en una colaboración de Instagram, el mismo post en las dos cuentas.', '6 semanas antes: la mitad de los lugares la vende el restaurante del chef a sus clientes; la otra mitad, OpenTable con prepago, los socios del Círculo 48 horas antes.', '4 semanas antes: nota con la foto de los dos chefs a Atención San Miguel, Insiders\' News y la prensa gastronómica de Querétaro y la Ciudad de México.', '2 semanas antes: un creador de comida invitado a la cena; anuncios pagados solo si va bajo la mitad.', 'Después: devolvemos la visita con una cena de maridaje en el restaurante del chef.'] },
  { c: 'tarde-huespedes', t: 'La tarde del viñedo', g: 'De su hotel al viñedo y de vuelta: la finca al atardecer para huéspedes, vendida por su conserje.',
    e: 'Una camioneta recoge a los huéspedes en su hotel a las 15:30. Recorrido corto por el viñedo, cata de cuatro vinos en la cava y bocados de la huerta al atardecer; de regreso a las 19:00. Cada pareja se lleva una botella con una etiqueta de su hotel y Dos Búhos.',
    fmt: 'Miércoles y jueves a las 15:30, con transporte. 12 lugares.', obj: ['dias-flojos', 'llenar-mes', 'temporada-baja'], m: TODO, con: 'Con hoteles',
    cupo: 12, ses: 8, ll: 0.5, pp: 2900, pres: 6000, prod: 'tarde huespedes', med: 'Lugares vendidos por hotel (un código por hotel) y la comisión pagada a cada conserje.',
    ali: 'Los conserjes y jefes de huéspedes de Rosewood, Belmond Casa de Sierra Nevada, Matilda, L\'Ôtel y Dos Casas; el transporte con una empresa local. Rosewood ya tiene un vino exclusivo de otra bodega: aquí se ofrece la experiencia en la finca, no el vino de la casa.',
    dif: ['Antes de lanzar: el equipo invita a cada conserje a vivirla (la mejor difusión es que la hayan probado).', 'Siempre: tarjeta en la habitación o el lobby, liga directa con prepago y 10% de comisión por reservación.', 'Cada mes: a cada hotel, cuántos de sus huéspedes vinieron y qué dijeron.', 'Creadores de viaje que se hospedan en esos hoteles: invitación sin costo.'] },
  { c: 'dia-creadores', t: 'Día de creadores', g: 'Diez creadores de comida, vino y viaje pasan un día en la finca antes de que arranque la temporada.',
    e: 'Un día para ocho a diez creadores de la Ciudad de México, Querétaro, Guadalajara y Texas: la pisca o la poda según la temporada, comida en la mesa larga y la capilla de noche. No se les paga: viven la experiencia y cada uno sale con un código propio para sus seguidores.',
    fmt: 'Un miércoles, tres semanas antes de una temporada fuerte. 10 invitados.', obj: ['marca', 'llenar-mes'], m: [2, 5, 7, 9], dia: 3, con: 'Con creadores',
    siembra: 'No trae comensales ese día: trae las reservaciones con el código de cada creador en las seis semanas siguientes',
    cupo: 10, ses: 1, ll: 1, pp: 0, pres: 15000, prod: 'codigo creador', med: 'Reservaciones con el código de cada creador en las seis semanas siguientes, y seguidores nuevos de la cuenta.',
    ali: 'Creadores con público que viaja (de 20 mil a 200 mil seguidores) que ya hayan publicado sobre vino o San Miguel, y un hotel aliado que los hospeda a cambio de su contenido.',
    dif: ['8 semanas antes: lista de 20 creadores con su alcance y de dónde es su público; invitación personal a 10.', 'El día: cada uno sale con un código propio (un regalo al reservar) válido seis semanas.', 'Después: su contenido, con permiso, se usa en Instagram y en los pocos anuncios de la temporada.'] },
  { c: 'comida-escritores', t: 'Comida de escritores', f: '2027-02-11', g: 'Durante el festival de escritores, una comida larga en el viñedo con un autor que lee entre tiempos.',
    e: 'Una comida de cuatro tiempos en mesas largas con un autor invitado del festival, que lee un texto corto entre plato y plato. Cada invitado se lleva un libro firmado y una botella.',
    fmt: 'Jueves 11 de febrero, de 13:00 a 16:00. 40 lugares.', obj: ['temporada-baja', 'marca', 'comunidad'], con: 'Con el festival de escritores',
    cupo: 40, ses: 1, ll: 0.8, pp: 1900, pres: 5000, prod: 'escritores', med: 'Lugares vendidos y cuántos llegaron por el festival.',
    ali: 'San Miguel Writers\' Conference & Literary Festival (10 al 14 de febrero de 2027, en el Hotel Real de Minas): proponerla como su comida fuera de sede, con un autor de su programa.',
    dif: ['10 semanas antes: propuesta a los organizadores para entrar en su programa y su boletín semanal.', '6 semanas antes: venta en su sitio y en OpenTable; Atención San Miguel e Insiders\' News, en inglés.', 'Durante el festival: tarjetas en las mesas de registro del hotel sede.'] },
  { c: 'jazz-bodega', t: 'Jazz en la bodega', g: 'Una tarde del festival de jazz y blues se toca entre las barricas.',
    e: 'Durante el Festival Internacional de Jazz y Blues de noviembre, un grupo del cartel toca en la bodega al atardecer, con vino por copa y comida de la cocina de fuego.',
    fmt: 'Un sábado del festival, de 17:00 a 20:00. 80 lugares.', obj: ['marca', 'llenar-mes', 'vender-vino'], m: [11], dia: 6, con: 'Con el festival de jazz',
    cupo: 80, ses: 1, ll: 0.75, pp: 1500, pres: 20000, prod: 'jazz bodega', med: 'Boletos vendidos, por la boletería del festival y por la nuestra.',
    ali: 'El Festival Internacional de Jazz y Blues de San Miguel (noviembre): ser su escenario en el viñedo una tarde, con músicos de su cartel y su boletería.',
    dif: ['4 meses antes: propuesta a la dirección del festival para entrar al cartel.', '8 semanas antes: venta en su boletería y en OpenTable; conserjes de hotel.', 'Atención San Miguel, MND Local San Miguel e Insiders\' News; los socios del Círculo primero.'] },
  { c: 'mesa-productores', t: 'Mesa de productores', g: 'Los que surten la cocina se sientan a la mesa y cada uno presenta lo suyo.',
    e: 'Una comida de cuatro tiempos en la que cada productor de la cocina cuenta lo que hace: los quesos de La Factoría y El Rebaño, la carne de Rancho Las Glorias, los hongos de Champiñones San Miguel, el café de Café Tal. Ese día sus productos se venden en la tienda.',
    fmt: 'Un domingo por trimestre, de 13:30 a 16:30. 40 lugares.', obj: ['marca', 'comunidad', 'temporada-baja'], m: [1, 4, 7, 10], dia: 0, con: 'Con productores',
    cupo: 40, ses: 1, ll: 0.75, pp: 1700, pres: 4000, prod: 'mesa productores', med: 'Lugares vendidos y venta de los productos en la tienda ese día.',
    ali: 'La Factoría, El Rebaño, Rancho Las Glorias, Champiñones San Miguel y Café Tal: cada uno la anuncia a su gente y lleva producto a la tienda.',
    dif: ['5 semanas antes: una colaboración de Instagram con todos los productores, el mismo post en cinco cuentas.', 'Cada productor reparte tarjetas en su punto de venta.', 'Atención San Miguel y la prensa gastronómica de Querétaro.'] },
  { c: 'agentes-viaje', t: 'Mañana de agentes', g: 'Los agentes de viaje conocen el trimestre que viene y se van con todo para venderlo.',
    e: 'Una mañana para agentes de viaje y DMC: recorrido, cata, comida y las experiencias del trimestre siguiente con sus tarifas netas. Cada uno se va con las fichas para venderlas y una botella.',
    fmt: 'Un miércoles por trimestre, de 10:30 a 14:00. 15 invitados.', obj: ['llenar-mes', 'marca'], m: [1, 4, 7, 10], dia: 3, con: 'Con agencias',
    siembra: 'No trae comensales ese día: trae las reservaciones de las agencias en los tres meses siguientes',
    cupo: 15, ses: 1, ll: 1, pp: 0, pres: 8000, prod: 'agentes', med: 'Reservaciones de agencias en los tres meses siguientes.',
    ali: 'Traveliz y asesores de la red Virtuoso, DMC de San Miguel, la Ciudad de México y Querétaro, y las agencias del programa de embajadores (10% de comisión). Venden con uno a seis meses de anticipación.',
    dif: ['8 semanas antes: invitación a 15 agentes con el calendario del trimestre siguiente.', 'El día: una ficha por experiencia con tarifa neta y fechas.', 'Cada mes después: a cada agencia, sus reservaciones y su comisión.'] },
  { c: 'dos-buhos-visita', t: 'Dos Búhos de visita', g: 'La finca va a la ciudad: una cena de maridaje en un restaurante que sirve nuestro vino.',
    e: 'Una cena de cinco tiempos en un restaurante aliado de la Ciudad de México, Querétaro o San Antonio, con la enóloga presentando cada vino. Cada comensal se lleva una invitación para visitar la finca y conocer el Círculo.',
    fmt: 'Un jueves cada dos meses, en el restaurante aliado. 30 lugares.', obj: ['marca', 'vender-vino'], m: [2, 4, 6, 9, 11], dia: 4, con: 'En un restaurante aliado',
    siembra: 'No trae comensales a la finca ese día: trae visitas y socios del Círculo en los meses siguientes',
    cupo: 30, ses: 1, ll: 0.8, pp: 0, pres: 12000, prod: 'cena fuera', med: 'Visitas a la finca y socios del Círculo que llegan con la invitación de esa cena en los tres meses siguientes.',
    ali: 'Restaurantes que sirven Dos Búhos o están por hacerlo, y los chefs que vinieron a Cocina invitada (es la devolución de la visita); en Texas, de la mano de Casa 1524.',
    dif: ['6 semanas antes: el restaurante la anuncia a su lista y en una colaboración de Instagram con nosotros.', 'La venta la hace el restaurante; nosotros ponemos vino, enóloga y la invitación a la finca.', 'Después: Klaviyo a los comensales que dejaron su correo, con su invitación.'] },
  // ---- from the promotions strategy (18 Dec 2026): advance bookings, the morning hours, the year-end wine ----
  { c: 'mesa-enologa', t: 'La mesa de la enóloga', g: 'Doce lugares, una vez al mes, con la enóloga en la cabecera: las fechas se abren 60 días antes.',
    e: 'Una comida larga de cinco tiempos para doce en la cava, con la enóloga sirviendo y contando cada vino, incluidos los que aún están en barrica. Se paga al reservar y no se repite el menú. Cada invitado se lleva una botella de la mesa.',
    fmt: 'Un jueves al mes, de 14:00 a 17:00. 12 lugares con prepago.', obj: ['llenar-mes', 'vender-vino', 'dias-flojos'], m: TODO, dia: 4, hi: '14:00', hf: '17:00',
    cupo: 12, ses: 1, ll: 0.9, pp: 3200, pres: 3000, costo: 1100, prod: 'mesa enologa', med: 'Lugares prepagados y con cuántos días de anticipación se reservaron.',
    ali: 'Los conserjes de hotel y los asesores de viaje (Traveliz, la red Virtuoso), que la venden como lo especial del viaje; los socios del Círculo, primero.',
    dif: ['9 semanas antes: se abren las fechas en OpenTable como Experiencia con prepago; los socios del Círculo las tienen 48 horas antes por WhatsApp.', '8 semanas antes: ficha a conserjes y asesores de viaje, con 10% de comisión.', '8 semanas antes: búsqueda de Google en inglés para quien planea su viaje a San Miguel, con liga directa a la fecha.', '6 semanas antes: Atención San Miguel e Insiders\' News.', 'Klaviyo solo a quien ya vino a una cena, si a 3 semanas quedan lugares.'] },
  { c: 'reserva-con-tiempo', t: 'Reserva con tiempo', g: 'Quien reserva la comida de jueves o viernes con 14 días o más recibe la primera copa.',
    e: 'Sin descuento en la comida: la copa es el premio por reservar con tiempo. Pulso marca en la reservación a quien califica, para que el mesero la ofrezca al sentarlos; en Parrot va como «Copa reserva anticipada» en $0.',
    fmt: 'Jueves y viernes, comidas de 13:00 a 16:00, todo el mes.', obj: ['dias-flojos', 'llenar-mes'], m: TODO, dias: [4, 5], hi: '13:00', hf: '16:00', ant: 14,
    cupo: 10, ses: 8, ll: 0.5, pp: 650, pres: 0, costo: 260, regalo: 90, cod: 'ADVANCE14', prod: 'copa reserva anticipada',
    med: 'Personas de jueves y viernes que reservaron con 14 días o más, contra las semanas de antes.',
    ali: 'Los conserjes de hotel, que pueden decirlo al reservar por sus huéspedes.',
    dif: ['3 semanas antes: la regla en dosbuhos.com, en la confirmación de OpenTable y en Instagram: «reserva con dos semanas y la primera copa va por nuestra cuenta».', '2 semanas antes: conserjes de hotel, para los huéspedes que llegan después.', 'Siempre: el mesero ve en Pulso quién califica y la ofrece al sentarlos.'] },
  { c: 'cata-madrugadora', t: 'Cata madrugadora', g: '25% en la cata de las 11 y de las 12, jueves y viernes: el viñedo con la luz de la mañana y sin gente.',
    e: 'Piloto de cuatro semanas. La visita guiada con cuatro vinos a las 11:00 y a las 12:00 de jueves y viernes, con 25% si se reserva para esa hora. Empieza con café o agua fresca y el vino llega a la mitad del recorrido. En Parrot se cobra con el descuento EARLY25. Si una fecha va adelante en el ritmo de reservas, se le quita el descuento.',
    fmt: 'Jueves y viernes, 11:00 y 12:00. 12 lugares por visita.', obj: ['dias-flojos', 'temporada-baja'], m: TODO, dias: [4, 5], hi: '11:00', hf: '13:00',
    cupo: 12, ses: 16, ll: 0.35, pp: 705, desc: 25, costo: 120, pres: 1500, cod: 'EARLY25', prod: 'tour',
    med: 'Personas de 11:00 a 13:00 los jueves y viernes contra las semanas de antes, y que la tarde no baje.',
    ali: 'Los conserjes de hotel y los guías de San Miguel, para huéspedes que salen temprano.',
    dif: ['3 semanas antes: conserjes de hotel y guías: la hora de la mañana con su precio.', '2 semanas antes: historias de Instagram con el viñedo a las 11, y Google en español para quien ya está en San Miguel.', 'Cada lunes: las fechas que van adelante en el ritmo de reservas se quedan sin descuento.'] },
  { c: 'primera-copa', t: 'La primera copa va por nuestra cuenta', g: 'Quien se sienta a comer entre las 11 y las 12, jueves o viernes, recibe una copa con su plato fuerte.',
    e: 'Piloto: una copa de la casa con el plato fuerte para quien se sienta entre las 11:00 y las 12:00. Se alterna por semana con el Aperitivo entre viñedos, nunca las dos juntas, y no se suma a otro descuento. En Parrot: «Copa cortesía» en $0 y el código EARLYCOPA.',
    fmt: 'Jueves y viernes, mesas sentadas de 11:00 a 12:00.', obj: ['dias-flojos'], m: TODO, dias: [4, 5], hi: '11:00', hf: '12:00',
    cupo: 10, ses: 4, ll: 0.5, pp: 650, costo: 260, regalo: 90, pres: 0, cod: 'EARLYCOPA', prod: 'copa cortesia',
    med: 'Mesas sentadas de 11:00 a 12:00 contra las semanas de antes, y que las de la tarde no bajen.',
    ali: 'Los conserjes de hotel, para huéspedes que quieren comer temprano.',
    dif: ['2 semanas antes: conserjes de hotel.', '2 semanas antes: historia de Instagram y Google en español para quien ya está en San Miguel.', 'El día: el mesero la ofrece al tomar la orden.'] },
  { c: 'aperitivo-vinedos', t: 'Aperitivo entre viñedos', g: 'Dos copas por una de 11:00 a 13:00, jueves y viernes, en el jardín del vino.',
    e: 'Piloto: copas seleccionadas al dos por uno de 11:00 a 13:00, con algo de la huerta para picar. Se alterna por semana con La primera copa, nunca las dos juntas, y no se suma a otro descuento. En Parrot: el código APERITIVO21.',
    fmt: 'Jueves y viernes, de 11:00 a 13:00.', obj: ['dias-flojos', 'vender-vino'], m: TODO, dias: [4, 5], hi: '11:00', hf: '13:00',
    cupo: 12, ses: 4, ll: 0.5, pp: 450, costo: 140, regalo: 90, pres: 0, cod: 'APERITIVO21', prod: 'aperitivo',
    med: 'Personas de 11:00 a 13:00 contra las semanas de antes, copas vendidas y que la tarde no baje.',
    ali: 'Los conserjes de hotel y las galerías del Centro, que mandan gente que sale temprano.',
    dif: ['2 semanas antes: conserjes de hotel.', '2 semanas antes: Instagram y Google en español para quien ya está en San Miguel.', 'El día: pizarrón en la entrada del jardín.'] },
  { c: 'regala-dos-buhos', t: 'Regala Dos Búhos', f: '2026-12-18', fin: '2026-12-24', g: 'Canastas armadas y el paquete Tres vinos, tres celebraciones, para recoger en la bodega.',
    e: 'Canastas de regalo listas y un paquete de tres tintos con 20%, armados junto a la caja y en la tienda. El mesero los menciona antes de llevar la cuenta y los guías al final de la cata. Una sola oferta a la vez: si se prefiere el escalonado (20% en tres, 30% en seis), no se suma a los paquetes. Los vinos se eligen por inventario y margen.',
    fmt: 'Hasta el 24 de diciembre, en la tienda y el restaurante.', obj: ['vender-vino'], unidad: 'compras',
    cupo: 60, ses: 1, ll: 1, pp: 1800, desc: 20, pres: 1500, prod: 'tres vinos', med: 'Paquetes y canastas vendidos en Parrot, y botellas por cuenta contra diciembre del año pasado.',
    ali: 'Los meseros y los guías, que los mencionan antes de la cuenta; empresas que regalan a sus clientes.',
    dif: ['Ya: paquetes armados junto a la caja y en la tienda.', 'Ya: Instagram y el WhatsApp de la bodega con paquetes y precios; los socios del Círculo primero.', 'Cada servicio: el mesero los menciona antes de llevar la cuenta.'] },
  { c: 'burbujas', t: 'Que no falten las burbujas', f: '2026-12-26', fin: '2026-12-31', g: 'Tres espumosos con 25% para brindar en Año Nuevo, Pet-Nat incluido si alcanza.',
    e: 'Del 26 al 31 de diciembre, tres espumosos seleccionados con 25%, para recoger en la bodega. No se suma a otro descuento ni a los paquetes de Navidad.',
    fmt: 'Del 26 al 31 de diciembre, en la tienda y el restaurante.', obj: ['vender-vino'], unidad: 'compras',
    cupo: 50, ses: 1, ll: 1, pp: 1200, desc: 25, pres: 1000, prod: 'pet-nat', med: 'Espumosos vendidos del 26 al 31 contra el año pasado.',
    ali: 'Los meseros y los guías, y restaurantes clientes que quieran surtirse para su fin de año.',
    dif: ['Ya: Instagram y el WhatsApp de la bodega; los socios del Círculo primero.', 'Del 26 al 31: los espumosos fríos y a la vista junto a la caja.', 'Cada servicio: el mesero lo menciona antes de llevar la cuenta.'] },
];

// how each one gets out and with whom (src/difusion.js), joined to the experiences that do not carry it themselves
for (const x of CATALOGO) if (!x.dif && DIFUSION[x.c]) Object.assign(x, DIFUSION[x.c]);

const DIA_MS = 86_400_000;
const sumar = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * DIA_MS).toISOString().slice(0, 10);
const finDe = (mes) => new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5)), 0)).toISOString().slice(0, 10);
export const AVISO = 21;    // a dated experience is announced three weeks before

/** People and pesos an experience brings in its month, and how that was reckoned. */
export function estimar(x) {
  if (x.siembra) return { personas: 0, pesos: 0, razon: x.siembra, siembra: true };
  const personas = Math.round((x.cupo || 0) * (x.ses || 0) * (x.ll || 0)), pesos = Math.round(personas * (x.pp || 0) * (1 - (x.desc || 0) / 100));
  if (x.unidad === 'compras') return { personas, pesos, razon: `Unas ${personas} compras de $${(x.pp || 0).toLocaleString('es-MX')} en promedio`, unidad: 'compras' };
  return { personas, pesos, razon: `${x.ses} ${x.ses === 1 ? 'sesión' : 'sesiones'} de ${x.cupo} lugares, llenando el ${Math.round((x.ll || 0) * 100)}%` };
}

/** Days ahead of its date (or month) an experience starts: what its plan says (src/difusion.js), else AVISO. */
export const adelantoDe = (x) => adelanto(x.dif) ?? AVISO;
/** The experiences for the month `mes` (YYYY-MM): those of its season, and the dated ones of that month or of the
 *  months whose plan starts in this one (they are prepared here). A dated one already past is left out. */
export function delMes(mes, hoy) {
  const ini = `${mes}-01`, fin = finDe(mes), m = Number(mes.slice(5));
  return CATALOGO.filter((x) => (x.f ? (x.fin || x.f) >= hoy && x.f >= ini && x.f <= sumar(fin, adelantoDe(x)) : x.m.includes(m)))
    .map((x) => ({ ...x, clave: `exp:${x.c}:${x.f || mes}`, prepara: !!x.f && x.f > fin }));
}
export const porClave = (c) => CATALOGO.find((x) => x.c === c) || null;
