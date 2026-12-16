// The made-up reviews the Reseñas frames were drawn on (Google, the 90 days up to Saturday 19 December 2026), as the
// facts the pages are built from. The app passes the same shape built from /api/resenas (adaptarResenas in
// ../app/adaptar.js). Reviewers and staff here are made up.
//   rango        '90' | '365' | 'todo'
//   leido        what the top bar says of the source
//   conectado    Google takes our replies from the app and this person may publish them (the frames: not yet, so
//                "Copiar y abrir Google"); exactas: the profile is connected, so Google's dates are exact
//   respPct, porRespTotal   the band's share answered and reviews waiting, whatever the list is filtered by
//   google, total, n, prom, antes, porMil     the band's figures
//   meses        the last twelve months: [axis, average, 4 and 5 stars, 1 to 3 stars]
//   resenas      the list: por responder first, then the answered ones of the period. st: falta | ok | ignorar
//   conteos      the tabs; filtros: the chips; soloCalif: how many only carry stars
//   sel          the review open on the right (computer) or in the sheet (phone)
//   dist, temas, equipo, citas, origen, ocasiones, grupos, comensales    the Qué dicen page
//   notas        what the frames say that the facts cannot prove; only the sample has them
export const RESENAS_MUESTRA = {
  rango: '90', leido: 'Google, leído hace 40 min', conectado: false,
  google: 4.6, total: 517, n: 36, prom: 4.67, antes: 4.58, porMil: 13,
  meses: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'].map((m, i) => [m, ['4.6', '4.5', '4.7', '4.6', '4.8', '4.4', '4.6', '4.5', '4.6', '4.7', '4.7', '4.6'][i], [8, 10, 13, 11, 10, 7, 12, 13, 10, 12, 13, 8][i], [1, 1, 1, 1, 0, 1, 1, 2, 1, 1, 1, 1][i]]),
  anio: '2026',
  resenas: [
    ['Mié 16', 'hace 3 días', 2, 'Patricia Lozano', 'De Querétaro, en familia', 'Fuimos seis a comer el domingo. El lugar es precioso, pero esperamos casi una hora los platos fuertes y dos llegaron fríos.', [['Tiempos de espera', 1], ['Comida', 1], ['El lugar', 0]], 'Julián', 'falta', 'hace 3 días'],
    ['Vie 18', 'ayer', 5, 'Andrew Miller', 'De Estados Unidos, aniversario', 'We celebrated our anniversary here. The tour with Rebeca was the highlight of our trip and the Tempranillo was outstanding.', [['Visita y cata', 0], ['Vino', 0]], 'Rebeca', 'falta', 'ayer'],
    ['Vie 18', 'ayer', 5, 'Solo calificación', '', '', [], '', 'falta', 'ayer'],
    ['Jue 17', 'hace 2 días', 5, 'Gabriela Núñez', 'De la Ciudad de México, con amigos', 'La degustación de cuatro vinos vale cada peso. Tomás explica sin pretensiones y el rosado nos encantó.', [['Visita y cata', 0], ['Vino', 0], ['Precio', 0]], 'Tomás', 'ok', 'Diana, jueves 17'],
    ['Mié 16', 'hace 3 días', 5, 'Roberto Aguilar', 'En pareja', 'Atardecer entre los viñedos, buena comida y un servicio muy atento. Volveremos.', [['El lugar', 0], ['Servicio', 0]], '', 'ok', 'Diana, miércoles 16'],
    ['Dom 13', 'hace 6 días', 4, 'Laura Benítez', 'De Guadalajara, cumpleaños', 'Muy rico todo y el pastel de cumpleaños fue un detalle. Le quito una estrella porque nos cambiaron de mesa al llegar.', [['Comida', 0], ['Reservas y organización', 1]], 'Paty', 'ok', 'Diana, domingo 13'],
    ['Sáb 12', 'hace 1 semana', 5, 'James Whitfield', 'De Canadá', 'Best organic wines we tried in Guanajuato. Staff spoke great English.', [['Vino', 0], ['Servicio', 0]], '', 'ok', 'Diana, sábado 12'],
    ['Jue 10', 'hace 1 semana', 5, 'Solo calificación', '', '', [], '', 'ok', 'Diana, jueves 10'],
    ['5 dic', 'hace 2 semanas', 3, 'Ernesto Cárdenas', 'En familia', 'El vino excelente, pero los precios de la carta nos parecieron altos para las porciones.', [['Vino', 0], ['Precio', 1]], '', 'ok', 'Diana, 6 de diciembre'],
    ['28 nov', 'hace 3 semanas', 5, 'Mónica Ruelas', 'De Querétaro, con amigos', 'El picnic entre las vides es una experiencia que recomiendo a todos. Julián estuvo al pendiente toda la tarde.', [['El lugar', 0], ['Servicio', 0]], 'Julián', 'ok', 'Diana, 29 de noviembre'],
  ].map(([dia, hace, e, nombre, quien, texto, tags, nombra, st, d], i) => ({ id: `m${i + 1}`, dia, hace, e, nombre, quien, texto, tags, nombra, st, d, solo: nombre === 'Solo calificación' })),
  conteos: { todas: 36, porResp: 3, resp: 33, porRespBajas: 1, porRespPeor: '2 estrellas' },
  filtros: [['5 estrellas', 30], ['4 estrellas', 3], ['3 o menos', 3], ['Con comentario', 15], ['Nombran a alguien', 11]],
  soloCalif: 21,
  sel: { id: 'm1', dia: 'Mié 16', hace: 'hace 3 días', fuente: 'Google', e: 2, nombre: 'Patricia Lozano', st: 'falta',
    meta: ['De Querétaro', 'En familia', '<span class="fig gr">6</span> personas'], alerta: 'Dos estrellas y 3 días sin respuesta. <b>Contéstala hoy.</b>',
    texto: 'Fuimos seis a comer el domingo. El lugar es precioso, pero esperamos casi una hora los platos fuertes y dos llegaron fríos. Julián, nuestro mesero, hizo lo que pudo y fue muy amable.',
    tags: [['Tiempos de espera', 1], ['Comida', 1], ['El lugar', 0], ['Julián, mesero', 0]],
    borrador: 'Patricia, gracias por decírnoslo y una disculpa por la espera del domingo: tuvimos la terraza llena y la cocina no salió a tiempo; los platos no debieron llegar fríos. Ya lo revisamos con el equipo. Nos gustaría recibirlos de nuevo y que la comida esté a la altura del lugar; escríbanos a reservas y lo vemos directamente.',
    notas: [['Qué pasó ese día', 'Domingo 13: 76 comensales, el día más lleno de la semana.'], ['Otras veces que se dijo', 'Tiempos de espera: 4 reseñas en contra en 90 días, las 4 en sábado o domingo.']] },
  dist: [[5, 30], [4, 3], [3, 1], [2, 1], [1, 1]],
  temas: [['Vino', 18, 0], ['Servicio', 16, 2], ['El lugar', 15, 0], ['Comida', 13, 3], ['Visita y cata', 11, 1], ['Ambiente', 9, 0], ['Precio', 3, 2], ['Reservas y organización', 1, 2], ['Tiempos de espera', 0, 4]],
  equipo: [['Julián', 'Mesero', 6, 6, 0, '4.9'], ['Rebeca', 'Guía de visitas', 5, 5, 0, '5.0'], ['Tomás', 'Sommelier', 3, 3, 0, '4.8'], ['Paty', 'Anfitriona', 2, 1, 1, '3.5']],
  nombran: 11,
  citas: [['Tiempos de espera', 'Esperamos casi una hora los platos fuertes.', 2, 1], ['Precio', 'Los precios de la carta nos parecieron altos para las porciones.', 3, 1], ['Visita y cata', 'The tour was the highlight of our trip.', 5, 0], ['Vino', 'Best organic wines we tried in Guanajuato.', 5, 0]],
  origen: { n: 18, xs: [['Ciudad de México', 6], ['Querétaro', 5], ['Estados Unidos', 4], ['Guadalajara', 2], ['Canadá', 1]] },
  ocasiones: [['Aniversario', 4], ['Cumpleaños', 3], ['Paseo', 3], ['Boda', 1]], grupos: [['En pareja', 7], ['En familia', 5], ['Con amigos', 4]],
  comensales: [['Octubre', 13, '1,060', '12.3'], ['Noviembre', 14, '1,120', '12.5'], ['Diciembre, va', 9, '565', '15.9']],
  notas: { dist: 'Las 3 bajas hablan de espera, platos fríos y precios.', temas: 'El vino, el lugar y la visita no tienen una sola mención en contra. La espera es lo único que solo sale mal.' },
};
