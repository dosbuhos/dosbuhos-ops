// How each experience of the catalog gets out, and with whom (Eric, 17 Dec 2026: "if we keep going at it alone and just
// run Facebook ads and Klaviyo emails we hit a wall"; guest chefs, Rosewood and other co-branders, influencers where they
// fit; promotion is where he feels weakest). The order every plan follows:
//   1. Other people's audiences first: the partner announces it with us (one Instagram collaboration post that shows on
//      both accounts), sells part of the seats to its own clients, and brings its name.
//   2. The people who sell months ahead: hotel concierges and travel agencies (10% commission), because the house's own
//      guests book within two weeks (92% of bookings) and a month cannot be filled that late.
//   3. Free press and listings: Atención San Miguel (the bilingual weekly, and its Que Pasa guide), Insiders' News, MND
//      Local San Miguel's events page, and food and wine press in Querétaro and Mexico City for the bigger ones.
//   4. Invited creators where the experience photographs well: no fee, the experience in exchange, and a code of their
//      own so their bookings can be counted.
//   5. Our own people: Círculo members get it 48 hours before anyone by WhatsApp, then past guests of something similar.
//   6. Paid ads and Klaviyo only to push what is already selling, never as the plan.
// Partners named here are candidates checked on 17 Dec 2026 (hotels and festivals) or already known to the house
// (Quince, Francisca, the kitchen's producers); none is agreed yet.
//   ali   who to do it with, and why               dif   the plan, step by step, each step with its timing

export const PRINCIPIOS = 'Primero el público de otros (el aliado lo anuncia con nosotros en una colaboración de Instagram y vende parte de los lugares), luego quienes venden con meses de anticipación (conserjes de hotel y agencias, con 10% de comisión), la prensa y agendas gratuitas (Atención San Miguel y su guía Que Pasa, Insiders\' News, MND Local San Miguel; prensa de Querétaro y CDMX para lo grande), creadores invitados sin pago y con un código propio, los socios del Círculo 48 horas antes por WhatsApp, y solo al final anuncios pagados y Klaviyo para empujar lo que ya vende. La excepción es la búsqueda de Google en inglés para quien ya planea su viaje a San Miguel: sirve para lo que se reserva con semanas de anticipación.';

const HOTELES = 'Rosewood, Belmond Casa de Sierra Nevada, Matilda, L\'Ôtel y Dos Casas';
const PRENSA = 'Atención San Miguel (Que Pasa), Insiders\' News y MND Local San Miguel';

export const DIFUSION = {
  'mesa-larga': { ali: 'Un chef invitado por temporada, de un restaurante con el que ya hay trato (Quince, Francisca) o de otro de San Miguel o Querétaro, y el productor del mes en la mesa (La Factoría, El Rebaño o Rancho Las Glorias): cada uno trae a su gente.',
    dif: ['6 semanas antes: las fechas de la temporada salen en una colaboración de Instagram con el chef y el productor, el mismo post en las tres cuentas.', '4 semanas antes: venta con prepago en OpenTable; los socios del Círculo la tienen 48 horas antes por WhatsApp.', `3 semanas antes: agenda de ${PRENSA}, y tarjeta a los conserjes de hotel.`, 'La semana del evento: un creador de comida invitado graba la mesa puesta; Klaviyo solo a quien ya vino a una cena.'] },
  'jueves-huerta': { ali: `Los conserjes de ${HOTELES}, que buscan algo para sus huéspedes entre semana, y un productor invitado al mes (semillas, flores comestibles, miel).`,
    dif: ['Todo el año: en la lista de experiencias de los conserjes, con liga de prepago y 10% de comisión.', 'Cada lunes: historia de Instagram con lo que se va a cosechar el jueves y la liga.', 'Una vez al mes: un creador de comida local viene un jueves sin costo y lo cuenta.', 'Guías y agencias de Querétaro: ficha con tarifa neta para grupos chicos entre semana.'] },
  'barrica-abierta': { ali: 'Los sommeliers de los restaurantes que ya sirven Dos Búhos: vienen sin costo, prueban la próxima añada y se la recomiendan a sus clientes.',
    dif: ['2 semanas antes: aviso a quienes compran vino en la tienda y a los socios del Círculo por WhatsApp.', 'Una semana antes: invitación personal a tres sommeliers de restaurantes clientes.', 'El día: video corto de la pipeta en la barrica; la preventa se anuncia ahí, con fecha límite.'] },
  'ensamble': { ali: 'Wedding planners y hoteles (regalo de boda o de luna de miel), y recursos humanos de empresas de Querétaro y Celaya para grupos de 8 a 10.',
    dif: ['Siempre: en la lista de los conserjes y en el programa de planners como regalo para parejas.', 'Cada mes: un post con la botella que hizo una pareja, con su permiso y etiquetándolos.', 'Para empresas: ficha para recursos humanos con tarifa de grupo.'] },
  'capilla-luz': { ali: 'Contemplo, el espacio de proyecciones de la capilla, y el artista de cada temporada; galerías del Centro para llegar a su público.',
    dif: ['Al estrenar cada temporada de proyecciones: colaboración de Instagram con Contemplo y el artista, con 15 segundos de la capilla.', `3 semanas antes: ${PRENSA}, en la sección de arte.`, 'Conserjes de hotel: tarjeta para huéspedes que buscan algo de noche.', 'Creadores de arte y de viaje invitados al estreno.'] },
  'sobremesa': { ali: 'Un grupo de residentes distinto cada mes como anfitrión (un club de lectura, Rotary, los voluntarios de la Biblioteca), que invita a su gente.',
    dif: ['Cada mes: aviso en Atención San Miguel y en los grupos de Facebook y WhatsApp de residentes.', 'El grupo anfitrión del mes lo anuncia a sus miembros.', 'Klaviyo a los clientes que viven en San Miguel; sin anuncios pagados.'] },
  'concierto': { ali: 'Los músicos de cada fecha, que comparten con su público; los cantantes de la casa (Chuchelli y Edith Segura); en noviembre, el Festival de Jazz y Blues.',
    dif: ['6 semanas antes: el músico y nosotros publicamos la fecha juntos en una colaboración de Instagram.', '4 semanas antes: venta en OpenTable con prepago; los socios del Círculo primero.', `3 semanas antes: ${PRENSA}.`, 'La semana del concierto: un reel del ensayo en el viñedo; anuncios pagados solo si a 10 días va bajo la mitad.'] },
  'noche-buhos': { ali: 'Un grupo de observación de aves o un astrónomo aficionado de la región para la charla, que trae a su comunidad.',
    dif: ['4 semanas antes: la fecha de luna nueva con un video nocturno del viñedo.', 'Grupos de naturaleza y de observación de aves; Atención San Miguel.', 'Conserjes de hotel: experiencia de noche para huéspedes.'] },
  'liga-petanque': { ali: 'Restaurantes, hoteles y negocios vecinos que inscriben un equipo: cada uno trae a su porra cada jueves.',
    dif: ['6 semanas antes: inscripción de equipos con negocios y hoteles vecinos.', 'Atención San Miguel y grupos de residentes.', 'Cada jueves: la tabla de posiciones en Instagram, etiquetando a los equipos.'] },
  'poda': { ali: 'La enóloga como anfitriona; un creador de vino de la Ciudad de México en la primera fecha; agencias que venden enoturismo de invierno.',
    dif: ['5 semanas antes: video de la poda con la enóloga, en colaboración con el creador invitado.', 'Agencias y conserjes: ficha de invierno con tarifa neta.', 'Socios del Círculo primero; después Klaviyo a quienes hicieron un recorrido.'] },
  'enero-residentes': { ali: 'La Biblioteca y Atención San Miguel, asociaciones de residentes, y negocios del Centro (galerías y cafés) que reparten la tarjeta.',
    dif: ['Desde diciembre: anuncio en Atención San Miguel e Insiders\' News con el beneficio para residentes.', 'Grupos de Facebook y WhatsApp de residentes; tarjetas en galerías y cafés vecinos.', 'Klaviyo a los clientes que viven en San Miguel.'] },
  'menu-lluvias': { ali: 'Los productores de la temporada de lluvias nombrados en la carta y en sus redes (Champiñones San Miguel, maíz y quelites de la región).',
    dif: ['Al abrir la temporada: colaboración de Instagram con los productores del menú.', 'Fotos del menú a la prensa gastronómica de Querétaro y de la Ciudad de México.', 'Conserjes de hotel: tarjeta de la temporada.'] },
  'visita-once': { ali: `Los conserjes de ${HOTELES} y los guías de San Miguel, que buscan una actividad de mañana; asesores de viaje para grupos.`,
    dif: ['Siempre: conserjes y agencias, con tarifa neta y 10% de comisión.', 'Siempre: búsqueda de Google en inglés para quien planea su viaje a San Miguel, y Google en español para quien ya está aquí, con liga directa a la hora de las 11.', 'Google y OpenTable con el horario de las 11:00 claro.', 'Un creador de viaje al mes, sin costo y con un código para sus seguidores.'] },
  'envero': { ali: 'La enóloga y un chef invitado para el bocado del envero; creadores de vino.',
    dif: ['5 semanas antes: video del envero, la uva cambiando de color, con la enóloga.', 'Colaboración de Instagram con el chef invitado.', 'Socios del Círculo y quienes compran vino.'] },
  'pisca-amanecer': { ali: 'Hoteles (salida al amanecer con transporte), agencias de la Ciudad de México y Querétaro, creadores de viaje y la prensa de la vendimia.',
    dif: ['8 semanas antes: venta a agencias y conserjes, que es lo que más se vende con anticipación.', '6 semanas antes: creadores invitados a una pisca de prueba; video del amanecer en colaboración.', 'Prensa: nota a medios de Querétaro y la Ciudad de México y a Atención San Miguel.', 'Socios del Círculo con lugar asegurado.'] },
  'planners': { ali: 'Wedding planners de San Miguel, Querétaro y la Ciudad de México; un florista y un fotógrafo de bodas como coanfitriones, que invitan a su red.',
    dif: ['6 semanas antes: invitación personal desde el programa de planners.', 'Los coanfitriones invitan a su red y lo anuncian en sus cuentas.', 'Después: el fotógrafo comparte las fotos y se etiqueta a todos.'] },
  'posadas': { ali: 'Recursos humanos de empresas de Querétaro, Celaya y San Miguel; restaurantes y hoteles que buscan sede, como Quince este año.',
    dif: ['Septiembre y octubre: lista de empresas y llamadas del equipo de ventas con la ficha de posadas y cajas de regalo.', 'LinkedIn y correo directo a recursos humanos.', 'Los clientes del año pasado, primero.'] },
  'comida-25': { ali: 'Hoteles con huéspedes el 25 que no dan comida ese día, y residentes de temporada.',
    dif: ['6 semanas antes: conserjes de hotel y Atención San Miguel.', 'Cajas de regalo en la tienda y en Instagram.', 'Klaviyo a residentes.'] },
  'brindis-31': { ali: 'Hoteles que quieren un brindis para sus huéspedes antes de su cena de fin de año.',
    dif: ['5 semanas antes: conserjes de hotel y Atención San Miguel.', 'Socios del Círculo primero.', 'Instagram con el espumoso de la casa.'] },
  'ano-nuevo': { ali: 'Hoteles con huéspedes el 1 de enero y la comunidad residente.',
    dif: ['Desde principios de diciembre: conserjes y Atención San Miguel.', 'Klaviyo a residentes y a quien vino en diciembre.'] },
  'reyes': { ali: 'Una panadería de San Miguel para la rosca, con su nombre junto al nuestro; escuelas y familias.',
    dif: ['4 semanas antes: colaboración de Instagram con la panadería.', 'Grupos de familias y escuelas.', 'Conserjes, para familias de vacaciones.'] },
  'candelaria': { ali: 'Una cocinera tradicional de tamales de San Miguel como invitada; la Feria de la Candelaria para promoción cruzada.',
    dif: ['4 semanas antes: la cocinera invitada y nosotros lo anunciamos juntos.', 'Atención San Miguel y grupos locales.', 'Clientes de la casa que viven en San Miguel.'] },
  'ano-nuevo-chino': { ali: 'Los conserjes de hotel, para sus huéspedes de esa semana, y un restaurante o una tienda de cocina asiática de San Miguel para anunciarla juntos.',
    dif: ['5 semanas antes: venta con prepago en OpenTable; los socios del Círculo primero.', `4 semanas antes: conserjes de hotel; ${PRENSA}.`, 'Colaboración de Instagram con el aliado de cocina asiática, si lo hay.', 'Klaviyo a quienes han venido a cenas; anuncios pagados solo si a 10 días va bajo la mitad.'] },
  'hilera-para-dos': { ali: 'Un florista o un chocolatero de San Miguel con marca compartida (el regalo de la mesa); hoteles con paquetes para parejas.',
    dif: ['6 semanas antes: conserjes de hotel (paquete de pareja) y planners.', 'Colaboración de Instagram con el florista o el chocolatero.', '3 semanas antes: anuncios a parejas de Querétaro y la Ciudad de México.'] },
  'equinoccio': { ali: 'Un estudio de yoga o de meditación de San Miguel como coanfitrión, que lo vende a su comunidad.',
    dif: ['5 semanas antes: colaboración con el estudio.', 'Atención San Miguel; Klaviyo a clientes.'] },
  'semana-santa': { ali: 'Hoteles y agencias: es la semana con más turismo nacional.',
    dif: ['8 semanas antes: agencias de la Ciudad de México, Querétaro y Guadalajara con tarifa neta; conserjes.', '3 semanas antes: anuncios a la Ciudad de México y Guadalajara, a quien ya planea el viaje.'] },
  'hortelanos': { ali: 'Escuelas y talleres infantiles de San Miguel; una marca de libros o juguetes infantiles para el regalo.',
    dif: ['5 semanas antes: escuelas y grupos de familias.', 'Colaboración con la marca infantil.'] },
  'madres': { ali: 'Un florista de San Miguel para el regalo de cada mamá, con su nombre en la mesa.',
    dif: ['6 semanas antes: reservaciones con prepago; Klaviyo a todos los clientes.', 'Colaboración de Instagram con el florista.'] },
  'cata-ciegas': { ali: 'Sommeliers de restaurantes clientes como jueces invitados.',
    dif: ['4 semanas antes: los sommeliers invitados lo anuncian; Klaviyo a quienes compran vino.'] },
  'asado-sarmientos': { ali: 'Un parrillero invitado de otro restaurante y Rancho Las Glorias, que pone la carne y su nombre.',
    dif: ['6 semanas antes: colaboración de Instagram con el parrillero y el rancho.', 'Atención San Miguel; Klaviyo; anuncios a Querétaro para el Día del Padre.'] },
  'cuatro-julio': { ali: 'Grupos y asociaciones de estadounidenses que viven en San Miguel.',
    dif: ['5 semanas antes: grupos de residentes estadounidenses, Atención San Miguel e Insiders\' News, en inglés.'] },
  'nogada': { ali: 'Una cocinera tradicional invitada y los productores de nuez y granada de la región.',
    dif: ['5 semanas antes: colaboración con la cocinera; prensa gastronómica.'] },
  'mesa-guanajuato': { ali: 'Otras bodegas de Guanajuato en una cena de vecinos: cada una la vende a su lista y trae su vino.',
    dif: ['6 semanas antes: anuncio conjunto con las bodegas invitadas, cada una a su gente.', 'Prensa del estado y de vino.'] },
  'altar-capilla': { ali: 'Contemplo y un artista de San Miguel que hace el altar.',
    dif: ['6 semanas antes: colaboración con el artista y Contemplo; prensa de arte.'] },
  'vertical-tempranillo': { ali: 'Prensa de vino de la Ciudad de México, sommeliers y coleccionistas.',
    dif: ['5 semanas antes: invitación a prensa y sommeliers; Klaviyo a quienes compran Tempranillo.'] },
  'thanksgiving': { ali: 'Hoteles y asociaciones de residentes estadounidenses.',
    dif: ['6 semanas antes: Atención San Miguel, Insiders\' News y conserjes.'] },
};

const NUMEROS = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 };
/** How far ahead of its date (or of its month) a plan starts: its earliest «N semanas antes» step, in days; null when
 *  no step says. This is the day the page asks the team to start by, so the card and the plan never disagree. */
export function adelanto(pasos) {
  let n = null;
  for (const p of pasos || []) {
    const m = /^\s*(\d{1,3}|un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)\s+(d[ií]as?|semanas?|mes(?:es)?)\s+antes\b/i.exec(String(p));
    if (!m) continue;
    const k = /^\d/.test(m[1]) ? Number(m[1]) : NUMEROS[m[1].toLowerCase()], u = /^d/i.test(m[2]) ? 1 : /^s/i.test(m[2]) ? 7 : 30;
    n = Math.max(n ?? 0, k * u);
  }
  return n;
}
