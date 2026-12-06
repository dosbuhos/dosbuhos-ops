// Made-up reviews and conversations for local dev (scripts/seed-local.mjs): enough variety to judge every screen of
// Reseñas and Conversaciones. Nothing here is a real person.
const q = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const DIA = 86_400_000;

const R = [
  // [stars, days ago, author, lang, text, themes, staff, origin, country, occasion, group, answered]
  [5, 2, 'Gabriela N.', 'es', 'La mejor experiencia, con el mejor servicio. Muchísimas gracias Jessica. Un hermoso lugar para mi despedida de soltera. Increíble comida, vinos y servicio.', [['servicio', 'pos', 'con el mejor servicio'], ['lugar', 'pos', 'Un hermoso lugar'], ['comida', 'pos', 'Increíble comida']], [['Jessica', 'pos', 'Muchísimas gracias Jessica']], '', '', 'despedida', 'amigos', true],
  [2, 4, 'Mark T.', 'en', 'Beautiful property but we waited almost an hour for our mains and nobody checked on us. The rosé was lovely. For the price I expected better service.', [['espera', 'neg', 'we waited almost an hour'], ['servicio', 'neg', 'nobody checked on us'], ['vino', 'pos', 'The rosé was lovely'], ['precio', 'neg', 'For the price I expected better']], [], 'Austin', 'Estados Unidos', '', 'pareja', false],
  [5, 5, 'Lucía R.', 'es', 'Venimos desde Monterrey por nuestro aniversario. El recorrido con Ángel fue increíble, explica todo con mucha pasión. La cata de 4 vinos vale cada peso.', [['visita', 'pos', 'El recorrido con Ángel fue increíble'], ['vino', 'pos', 'La cata de 4 vinos vale cada peso'], ['precio', 'pos', 'vale cada peso']], [['Ángel', 'pos', 'explica todo con mucha pasión']], 'Monterrey', 'México', 'aniversario', 'pareja', false],
  [4, 9, 'Sarah K.', 'en', 'Lovely afternoon. Food was good, the tasting was great. Road in is a bit rough, take it slow.', [['comida', 'pos', 'Food was good'], ['visita', 'pos', 'the tasting was great'], ['instalaciones', 'neg', 'Road in is a bit rough']], [], 'Toronto', 'Canadá', '', 'amigos', true],
  [1, 12, 'Ricardo P.', 'es', 'Hicimos reservación y al llegar no tenían nuestra mesa. Nos hicieron esperar 40 minutos sin explicación. Muy mal.', [['organizacion', 'neg', 'al llegar no tenían nuestra mesa'], ['espera', 'neg', 'Nos hicieron esperar 40 minutos']], [], 'Querétaro', 'México', '', 'familia', false],
  [5, 15, 'Jennifer W.', 'en', 'Marcos was the best server we had in all of Mexico. Recommended the perfect wine with every course. The chapel is stunning.', [['servicio', 'pos', 'the best server we had'], ['vino', 'pos', 'Recommended the perfect wine'], ['lugar', 'pos', 'The chapel is stunning']], [['Marcos', 'pos', 'the best server we had in all of Mexico']], 'Dallas', 'Estados Unidos', 'luna_de_miel', 'pareja', true],
  [5, 20, 'Fernanda L.', 'es', 'Celebramos el cumpleaños de mi mamá y todo fue perfecto. Sarahí muy atenta con los niños. La pizza de la casa riquísima.', [['servicio', 'pos', 'muy atenta con los niños'], ['comida', 'pos', 'La pizza de la casa riquísima']], [['Sarahí', 'pos', 'muy atenta con los niños']], '', '', 'cumpleanos', 'ninos', true],
  [3, 24, 'Tom H.', 'en', 'Nice wines and a peaceful setting. Kitchen was slow and the menu is short. Prices are high for what you get.', [['vino', 'pos', 'Nice wines'], ['ambiente', 'pos', 'a peaceful setting'], ['espera', 'neg', 'Kitchen was slow'], ['precio', 'neg', 'Prices are high']], [], '', '', '', 'pareja', false],
  [5, 31, 'Andrés M.', 'es', 'El mejor vino naranja que he probado en México. Marina prepara unos cocteles buenísimos con su vermut.', [['vino', 'pos', 'El mejor vino naranja']], [['Marina', 'pos', 'prepara unos cocteles buenísimos']], 'Ciudad de México', 'México', '', 'amigos', true],
  [5, 38, 'Claire D.', 'fr', 'Un endroit magnifique, des vins bio excellents. Merci à Eira pour son accueil chaleureux.', [['lugar', 'pos', 'Un endroit magnifique'], ['vino', 'pos', 'des vins bio excellents']], [['Eira', 'pos', 'son accueil chaleureux']], 'Lyon', 'Francia', '', 'pareja', true],
  [4, 45, 'Diego S.', 'es', 'Muy bonito todo, el picnic estuvo bien aunque la canasta podría traer más. Volveremos para la petanca.', [['visita', 'pos', 'el picnic estuvo bien'], ['comida', 'neg', 'la canasta podría traer más']], [], '', '', 'paseo', 'pareja', true],
  [2, 52, 'Karen B.', 'en', 'Our server Fernando seemed annoyed the whole time and forgot half our order. Wine was good but the experience was ruined.', [['servicio', 'neg', 'seemed annoyed the whole time'], ['vino', 'pos', 'Wine was good']], [['Fernando', 'neg', 'seemed annoyed the whole time']], 'Houston', 'Estados Unidos', '', 'familia', true],
  [5, 60, 'Paola G.', 'es', 'Hicimos nuestra boda aquí y Melanie y Luis se encargaron de todo. Los invitados siguen hablando de la comida.', [['eventos', 'pos', 'se encargaron de todo'], ['comida', 'pos', 'siguen hablando de la comida']], [['Melanie', 'pos', 'se encargaron de todo'], ['Luis', 'pos', 'se encargaron de todo']], '', '', 'boda', 'grupo', true],
  [5, 75, 'Robert J.', 'en', 'Best winery tour in San Miguel. Our guide Pedro knew everything about organic farming.', [['visita', 'pos', 'Best winery tour in San Miguel']], [['Pedro', 'pos', 'knew everything about organic farming']], 'Chicago', 'Estados Unidos', '', 'grupo', true],
  [4, 90, 'Mónica V.', 'es', 'Buen lugar para pasar la tarde. Los baños necesitan mantenimiento.', [['ambiente', 'pos', 'Buen lugar para pasar la tarde'], ['instalaciones', 'neg', 'Los baños necesitan mantenimiento']], [], 'Guadalajara', 'México', '', 'amigos', true],
  [5, 120, 'Emma L.', 'en', 'Sunset at the vineyard with a bottle of Tempranillo. Pure magic. Jess made us feel like family.', [['lugar', 'pos', 'Sunset at the vineyard'], ['vino', 'pos', 'a bottle of Tempranillo'], ['servicio', 'pos', 'made us feel like family']], [['Jess', 'pos', 'made us feel like family']], 'London', 'Reino Unido', 'aniversario', 'pareja', true],
  [3, 150, 'Jorge A.', 'es', 'El lugar está precioso pero el cobro fue un desastre, tardaron 25 minutos en traer la cuenta.', [['lugar', 'pos', 'El lugar está precioso'], ['organizacion', 'neg', 'el cobro fue un desastre']], [], '', '', '', 'familia', true],
  [5, 200, 'Laura C.', 'es', 'Cata espectacular, vinos honestos y orgánicos. Excelente relación calidad precio.', [['vino', 'pos', 'vinos honestos y orgánicos'], ['precio', 'pos', 'Excelente relación calidad precio']], [], 'Puebla', 'México', '', 'pareja', true],
  [5, 260, 'Michael P.', 'en', 'We came for a corporate offsite of 30 people. Flawless organization.', [['eventos', 'pos', 'Flawless organization']], [], 'San Antonio', 'Estados Unidos', 'negocios', 'grupo', true],
  [4, 330, 'Ana T.', 'es', 'Muy rico todo. Un poco caro.', [['comida', 'pos', 'Muy rico todo'], ['precio', 'neg', 'Un poco caro']], [], '', '', '', '', true],
];
const SOLO = [[5, 3], [5, 8], [4, 11], [5, 19], [5, 27], [3, 33], [5, 41], [5, 58], [4, 70], [5, 95], [5, 130], [2, 170], [5, 220], [5, 300], [5, 400], [4, 500]];

export function resenasDeMuestra(ahora) {
  const out = ['INSERT OR REPLACE INTO resenas_fuentes (fuente, promedio, total, liga, ultima) VALUES ' + `('google', 4.6, 513, 'https://business.google.com/reviews', ${ahora - 20 * 60_000});`];
  R.forEach(([e, d, autor, idioma, texto, temas, personal, origen, pais, ocasion, grupo, resp], i) => {
    const fecha = ahora - d * DIA, sent = e >= 4 ? 'positivo' : e === 3 ? 'mixto' : 'negativo';
    const respuesta = resp ? (idioma === 'es' ? `¡Gracias, ${autor.split(' ')[0]}! Nos da mucho gusto que lo hayan disfrutado. Los esperamos pronto.` : `Thank you, ${autor.split(' ')[0]}! We're so glad you enjoyed it. Hope to see you again soon.`) : '';
    const borrador = resp ? '' : e <= 2 ? (idioma === 'es' ? `${autor.split(' ')[0]}, gracias por contarnos. Lamentamos mucho la espera y que no estuviera lista su mesa; no es lo que queremos para nadie. Ya lo estamos revisando con el equipo. Nos encantaría platicar: escríbenos a reservaciones@dosbuhos.com o al WhatsApp +52 415 124 7583.` : `${autor.split(' ')[0]}, thank you for telling us. We're sorry about the long wait and that nobody checked on you; that is not the afternoon we want for anyone. We're reviewing it with the team. We'd love to hear more at reservaciones@dosbuhos.com or WhatsApp +52 415 124 7583.`)
      : (idioma === 'es' ? `¡Gracias, ${autor.split(' ')[0]}! Qué gusto que hayan celebrado con nosotros. Le pasamos tus palabras a ${personal[0]?.[0] || 'todo el equipo'}. ¡Los esperamos pronto!` : `Thank you, ${autor.split(' ')[0]}! So glad you came. We'll pass your words to ${personal[0]?.[0] || 'the whole team'}. See you soon!`);
    const pri = resp ? '' : e <= 2 ? 'alta' : e === 3 ? 'media' : 'baja';
    out.push(`INSERT INTO resenas (id, fuente, autor, autor_info, estrellas, texto, fecha, respuesta, respuesta_fecha, vista, actualizada, firma, analizada, idioma, sentimiento, resumen, temas, personal, origen, pais, ocasion, grupo, borrador, prioridad, estado, estado_por, estado_en) VALUES (${[
      `g:local${i}`, 'google', autor, 'Local Guide · 12 reviews', e, texto, fecha, respuesta, resp ? fecha + DIA : null, ahora, ahora, 'x', ahora, idioma, sent, texto.slice(0, 80),
      JSON.stringify(temas.map(([tema, tono, cita]) => ({ tema, tono, cita }))), JSON.stringify(personal.map(([nombre, tono, cita]) => ({ nombre, tono, cita }))), origen, pais, ocasion, grupo, borrador, pri,
      resp ? 'respondida' : '', resp ? 'Google' : '', resp ? fecha + DIA : null].map(q).join(', ')});`);
  });
  SOLO.forEach(([e, d], i) => out.push(`INSERT INTO resenas (id, fuente, autor, estrellas, texto, fecha, respuesta, vista, actualizada, analizada, sentimiento, estado) VALUES (${[`g:solo${i}`, 'google', `Visitante ${i + 1}`, e, '', ahora - d * DIA, i % 5 ? 'Gracias por tu visita.' : '', ahora, ahora, ahora, e >= 4 ? 'positivo' : e === 3 ? 'mixto' : 'negativo', i % 5 ? 'respondida' : ''].map(q).join(', ')});`));
  return out;
}

const C = [
  // [id, canal, fuente, hours ago, name, contact, area, quien, priority, question, summary, motive, estado, score]
  ['cb:l1', 'chat', 'Widget or Iframe', 30, 'Daniela Ruiz', 'daniela@example.com', 'eventos', 'evento', 'alta', 'Boda para 180 personas en octubre de 2027', 'Pidió fechas y precios; Tito no tenía precios de eventos y no dejó contacto con Melanie.', 'Escribirle con disponibilidad de octubre y el paquete de bodas.', '', 2],
  ['cb:l2', 'chat', 'Instagram', 6, 'Kevin O.', '', 'enoturismo', 'huesped', 'media', '¿Hay tour en inglés el domingo?', 'Tito dio horarios pero no la liga para reservar.', 'Mandarle la liga de la visita en inglés del domingo.', '', 3],
  ['cb:l3', 'chat', 'Messenger', 80, 'Hotel Rosewood', 'compras@example.com', 'vino', 'proveedor', 'alta', 'Quieren 10 cajas de Tempranillo para el hotel', 'Pidió precios de mayoreo; Tito lo remitió a WhatsApp.', 'Que ventas le mande la lista de precios de mayoreo.', 'contactado', 3],
  ['cb:l4', 'chat', 'Widget or Iframe', 50, 'Maribel', '+52 415 555 0101', 'restaurante', 'huesped', 'media', 'Mesa para 12 el sábado', 'Grupo grande; Tito no podía reservar más de 8.', 'Llamarle para confirmar la mesa de 12.', '', 2],
  ['gm:l5', 'correo', 'Correo bodega', 70, 'Veronica Thomas (Rutopía)', 'veronica@example.com', 'operador', 'operador', 'alta', 'Cotización para 2 en junio de 2027: tour, cata, huerta y comida', 'Operadora de viajes; nadie le ha contestado.', 'Enviar la cotización para 2 con transporte.', '', null],
  ['gm:l6', 'correo', 'Correo bodega', 20, 'Heather Jordan', 'heather@example.com', 'eventos', 'evento', 'alta', 'Fiesta para 125 con mariachi y DJ en marzo', 'Ya le mandamos precios de la cata; falta la cotización de la fiesta.', 'Enviar la cotización de la fiesta para 125.', '', null],
  ['gm:l7', 'correo', 'Correo bodega', 200, 'CAVA Festival', 'cava@example.com', 'prensa', 'prensa', 'baja', 'Invitación al CAVA Festival 2027', 'Invitación a participar el 1 de mayo en San Luis Potosí.', 'Decidir si participamos y contestar.', '', null],
  ['cb:l8', 'chat', 'WhatsApp', 15, 'Club El Círculo', 'socio@example.com', 'club', 'huesped', 'media', '¿Cuándo llega la caja del trimestre?', 'Socio preguntó por su envío; Tito no tiene el estatus.', 'Revisar el envío y contestarle.', 'resuelto', 3],
];
export function conversacionesDeMuestra(ahora) {
  const out = [];
  C.forEach(([id, canal, fuente, h, nombre, contacto, area, quien, prio, pregunta, resumen, motivo, estado, puntaje]) => {
    const t = ahora - h * 3_600_000;
    out.push(`INSERT INTO conversaciones (id, canal, fuente, creada, actualizada, pais, mensajes, transcripcion, contacto, firma, calificada, puntaje, resuelta, resultado, tema, pregunta, resumen, problemas, seguimiento, motivo, nombre, quien, prioridad, area, estado, atiende, estado_en) VALUES (${[
      id, canal, fuente, t, t, 'MX', 3, JSON.stringify([{ r: 'u', t: pregunta }, { r: 'b', t: 'Con gusto te ayudo.' }]), contacto, 'x', ahora, puntaje, 0, canal === 'correo' ? 'informado' : 'a_humano', 'otro', pregunta, resumen, '[]', 1, motivo, nombre, quien, prio, area, estado,
      estado ? 'Melanie' : '', estado ? ahora - 3_600_000 : null].map(q).join(', ')});`);
  });
  for (let i = 0; i < 18; i++) {
    const t = ahora - (i * 9 + 3) * 3_600_000, p = [5, 4, 5, 3, 4, 5, 2, 5, 4][i % 9];
    out.push(`INSERT INTO conversaciones (id, canal, fuente, creada, actualizada, pais, mensajes, transcripcion, contacto, firma, calificada, puntaje, resuelta, resultado, tema, pregunta, resumen, problemas, seguimiento, nombre, quien, area) VALUES (${[
      `cb:ok${i}`, 'chat', ['Widget or Iframe', 'Instagram', 'Messenger'][i % 3], t, t, 'MX', 2, '[]', '', 'x', ahora, p, p >= 4 ? 1 : 0, p >= 4 ? 'reservo_liga' : 'informado', ['horarios', 'precios', 'reservas', 'vinos'][i % 4], ['¿Abren el lunes?', '¿Cuánto cuesta la cata?', 'Reservar para 4', '¿Venden vino naranja?'][i % 4], '', '[]', 0, '', 'huesped', ['enoturismo', 'restaurante', 'vino'][i % 3]].map(q).join(', ')});`);
  }
  out.push(`INSERT OR REPLACE INTO conv_sync (canal, historia, last_run_at, last_ok_at, last_error, leidas, calificadas) VALUES ('chat', 1, ${ahora - 600_000}, ${ahora - 600_000}, '', 26, 26);`);
  out.push(`INSERT OR REPLACE INTO cuentas_correo (buzon, token, conectada, ultima, error) VALUES ('bodega.dosbuhos@gmail.com', 'x', ${ahora - DIA}, ${ahora - 1_800_000}, '');`);
  return out;
}
