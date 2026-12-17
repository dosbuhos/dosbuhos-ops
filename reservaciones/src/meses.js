// The months ahead (Eric, 6 Dec 2026: "January has nothing; we should already be promoting it"). For this month and
// the next five: what is booked so far (people and bookings, OpenTable, no walk-ins), what came the same month last
// year (guests in the old POS, Wansoft, when it recorded them), and ideas for a promotion with how to measure it.
// The ideas are a starting list to edit, written for Dos Búhos's calendar; each one names the one number that says
// whether it worked, so a promotion can be judged a month later instead of by feel.
const todos = (db, sql, ...b) => db.prepare(sql).bind(...b).all().then((r) => r.results || []);

// One or two ideas per month. `medir` is the number to watch; give each promotion its own OpenTable experience or
// code so that number exists.
export const IDEAS = {
  1: [{ t: 'Enero de residentes', idea: 'Degustación 2x1 entre semana para quien vive en San Miguel (con INE o comprobante). Enero es el mes más quieto: llenar martes a jueves.', medir: 'Reservaciones de martes a jueves con la experiencia «Residentes» contra enero del año pasado.' },
      { t: 'Rosca y vino de Reyes (6 de enero)', idea: 'Visita guiada con rosca y un vino dulce o espumoso, solo el fin de semana de Reyes.', medir: 'Lugares vendidos de la experiencia «Reyes».' }],
  2: [{ t: 'San Valentín en el viñedo', idea: 'Picnic o cena para dos el 13 y 14 de febrero, con botella incluida y cupo limitado.', medir: 'Mesas para dos vendidas con prepago; meta: llenar el cupo una semana antes.' },
      { t: 'Febrero de amigos', idea: 'Grupos de 6 o más entre semana: una botella de cortesía por mesa.', medir: 'Reservaciones de 6+ personas entre semana.' }],
  3: [{ t: 'Semana Santa (21 al 28 de marzo de 2027)', idea: 'Horario extendido y visitas en inglés diarias; paquete visita + comida para turistas.', medir: 'Personas en visita guiada esa semana contra la Semana Santa anterior.' },
      { t: 'Primavera en la huerta', idea: 'Visita a la huerta orgánica + cata, sábados de marzo.', medir: 'Lugares vendidos de «Huerta y cata».' }],
  4: [{ t: 'Pascua y vacaciones', idea: 'Picnic familiar con actividades para niños los fines de semana de abril.', medir: 'Reservaciones de picnic con niños.' }],
  5: [{ t: 'Día de las Madres (10 de mayo)', idea: 'Comida de Día de las Madres con menú fijo y copa de bienvenida; reservar con prepago.', medir: 'Personas con prepago para el 10 de mayo; meta: lleno 10 días antes.' }],
  6: [{ t: 'Día del Padre (20 de junio de 2027)', idea: 'Asado y cata de tintos para papás, grupos familiares.', medir: 'Personas reservadas para el 20 de junio contra el Día del Padre anterior.' }],
  7: [{ t: 'Verano de turistas', idea: 'Visita guiada en inglés todos los días a la misma hora, anunciada en hoteles.', medir: 'Reservaciones por hotel o concierge (código por hotel).' }],
  8: [{ t: 'Antes de la vendimia', idea: 'Lista de espera para la vendimia con precio de preventa.', medir: 'Personas en la lista y preventas pagadas.' }],
  9: [{ t: 'Vendimia', idea: 'Fiesta de vendimia con pisada de uva, comida y música; boletos con cupo.', medir: 'Boletos vendidos y cuántos compradores son nuevos.' },
      { t: 'Fiestas patrias', idea: 'Menú mexicano y vinos nacionales del 13 al 16 de septiembre.', medir: 'Personas esos días contra el año pasado.' }],
  10: [{ t: 'Temporada de bodas y grupos', idea: 'Visitas para planners y parejas que buscan fecha 2028.', medir: 'Cotizaciones de eventos que entran en octubre.' }],
  11: [{ t: 'Día de Muertos', idea: 'Altar en la capilla, visita nocturna y cata de tintos, 31 de octubre al 2 de noviembre.', medir: 'Lugares vendidos de la experiencia «Muertos».' }],
  12: [{ t: 'Posadas y fin de año', idea: 'Paquetes de posada para empresas y regalos corporativos de vino.', medir: 'Posadas cerradas y cajas vendidas a empresas.' }],
};

// Dates worth a special of their own (Eric, 6 Dec 2026: "put them around holidays"). San Miguel has many US and
// Canadian residents, so their holidays count too. `agenda`: already on the books, the work is filling it.
export const FECHAS = [
  { f: '2027-01-01', t: 'Comida de Año Nuevo', idea: 'Comida tranquila del 1 de enero con menú fijo y espumoso, para quien se queda en San Miguel.', medir: 'Personas con prepago para el 1 de enero.' },
  { f: '2027-01-06', t: 'Rosca y vino de Reyes', idea: 'Visita guiada con rosca y un vino dulce o espumoso, el fin de semana de Reyes.', medir: 'Lugares vendidos de la experiencia «Reyes».' },
  { f: '2027-02-02', t: 'Candelaria: tamales y vino', idea: 'Tamales de la cocina con maridaje de tintos, para grupos de amigos y oficinas.', medir: 'Personas reservadas para el 2 de febrero.' },
  { f: '2027-02-06', t: 'Cena de Año Nuevo Chino', agenda: true, idea: 'Ya está en agenda: anunciarla ya en redes, correo de Klaviyo y con los hoteles; cupo limitado con prepago.', medir: 'Lugares vendidos contra el cupo; meta: lleno una semana antes.' },
  { f: '2027-02-14', t: 'San Valentín en el viñedo', idea: 'Picnic o cena para dos el 13 y 14 de febrero, con botella incluida y cupo limitado.', medir: 'Mesas para dos vendidas con prepago.' },
  { f: '2027-03-20', t: 'Equinoccio en el viñedo', idea: 'Comida larga al aire libre el fin de semana del equinoccio, con música.', medir: 'Personas ese fin de semana contra el anterior.' },
  { f: '2027-03-21', t: 'Semana Santa (21 al 28 de marzo)', idea: 'Horario extendido y visitas en inglés diarias; paquete visita + comida para turistas.', medir: 'Personas en visita guiada esa semana contra la Semana Santa anterior.' },
  { f: '2027-04-30', t: 'Día del Niño', idea: 'Picnic familiar con actividades en la huerta para niños.', medir: 'Reservaciones de picnic con niños.' },
  { f: '2027-05-10', t: 'Día de las Madres', idea: 'Comida con menú fijo y copa de bienvenida; reservar con prepago.', medir: 'Personas con prepago para el 10 de mayo; meta: lleno 10 días antes.' },
  { f: '2027-06-20', t: 'Día del Padre', idea: 'Asado y cata de tintos para papás, grupos familiares.', medir: 'Personas reservadas para el 20 de junio.' },
  { f: '2027-06-03', t: 'Día del Sommelier', idea: 'Cata guiada por nuestro sommelier: cinco vinos de la casa y cómo se sirven, con cupo limitado; contarlo en redes con el equipo de sala.', medir: 'Lugares vendidos de la cata y vino vendido ese día.' },
  { f: '2027-07-04', t: '4 de julio para la comunidad americana', idea: 'Comida en el jardín del vino para residentes y turistas de Estados Unidos.', medir: 'Personas ese día; cuántas con correo nuevo en Klaviyo.' },
  { f: '2027-09-15', t: 'Fiestas patrias', idea: 'Menú mexicano y vinos nacionales del 13 al 16 de septiembre.', medir: 'Personas esos días contra el año pasado.' },
  { f: '2027-10-07', t: 'Día del Vino Mexicano', idea: 'Copa o cata de vinos mexicanos de la casa toda la semana; mensaje a residentes y hoteles sobre el viñedo orgánico de San Miguel.', medir: 'Copas y botellas vendidas esa semana contra la anterior.' },
  { f: '2027-10-31', t: 'Día de Muertos', idea: 'Altar en la capilla, visita nocturna y cata de tintos, 31 de octubre al 2 de noviembre.', medir: 'Lugares vendidos de la experiencia «Muertos».' },
  { f: '2027-11-11', t: 'Día del Tempranillo', idea: 'Vertical o maridaje con nuestro Tempranillo el jueves y el fin de semana.', medir: 'Botellas y copas de Tempranillo vendidas esos días contra el año pasado.' },
  { f: '2027-11-25', t: 'Thanksgiving', idea: 'Cena de Thanksgiving para residentes de Estados Unidos y Canadá, con reservación y prepago.', medir: 'Personas con prepago; meta: lleno dos semanas antes.' },
  { f: '2026-12-24', t: 'Nochebuena y Navidad', idea: 'Cajas de regalo y comida del 25 para quien no cocina.', medir: 'Cajas vendidas y personas el 25.' },
  { f: '2026-12-31', t: 'Fin de año', idea: 'Brindis de fin de año temprano (antes de la cena), con espumoso.', medir: 'Personas el 31.' },
];
// Every month from February to November: music in the wine garden (Eric, 6 Dec 2026).
export const CONCIERTO = { t: 'Concierto en el jardín del vino', idea: 'Un sábado al mes, música en vivo al atardecer con boleto que incluye copa; vender también por mesa.', medir: 'Boletos vendidos por concierto y cuánto se vendió de vino esa tarde.' };

export const mesMas = (mes, n) => { const [y, m] = mes.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + n, 1)); return d.toISOString().slice(0, 7); };

export async function proximosMeses(env, hoy) {
  const este = hoy.slice(0, 7), meses = [0, 1, 2, 3, 4, 5].map((n) => mesMas(este, n));
  const fin = `${meses[5]}-31`, antes = (m) => `${Number(m.slice(0, 4)) - 1}${m.slice(4)}`;
  const [reservado, anio] = await Promise.all([
    todos(env.GROWTH, `SELECT substr(service_date, 1, 7) AS m, SUM(COALESCE(party_size, 0)) AS p, COUNT(*) AS n FROM ot_reservations
      WHERE service_date BETWEEN ? AND ? AND status NOT IN ('cancelled', 'no_show') AND IFNULL(origin, '') <> 'walk-in' GROUP BY m`, `${este}-01`, fin),
    // Last year's guests, only for days Wansoft recorded them (a day with orders and 0 guests is no data).
    todos(env.GROWTH, `SELECT substr(local_date, 1, 7) AS m, SUM(guests) AS p, COUNT(*) AS dias FROM pos_daily_history
      WHERE local_date BETWEEN ? AND ? AND guests > 0 GROUP BY m`, `${antes(este)}-01`, `${antes(meses[5])}-31`),
  ]);
  const r = new Map(reservado.map((x) => [x.m, x])), a = new Map(anio.map((x) => [x.m, x]));
  return { hoy, meses: meses.map((m) => ({ mes: m, personas: r.get(m)?.p || 0, reservas: r.get(m)?.n || 0,
    anioPasado: a.get(antes(m))?.dias >= 15 ? a.get(antes(m)).p : null, ideas: [...FECHAS.filter((x) => x.f.startsWith(m)).sort((a, b) => a.f.localeCompare(b.f)),
      ...(Number(m.slice(5)) >= 2 && Number(m.slice(5)) <= 11 ? [CONCIERTO] : []),
      ...(IDEAS[Number(m.slice(5))] || []).filter((i) => !FECHAS.some((x) => x.f.startsWith(m) && x.t.split(' ')[0] === i.t.split(' ')[0]))] })) };
}
