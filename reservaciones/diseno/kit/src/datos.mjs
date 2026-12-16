// The made-up Saturday (19 Dec 2026, 13:40) and the made-up week of sales (7 to 13 Dec 2026) that every mock-up shows.
// The same rows were loaded into the local databases for the "before" captures. Nobody here is real.
import { RESERVAS as R0, WALKINS, AHORA as RELOJ, DIA, SEMANA, NORMAL, MESAS } from '../datos-sabado.mjs';
import { fecha, SEM_C, dura, MODO } from './dia.mjs';

// What a guest's request is about, by its words: today's rules (SENALES in public/app.js). [key, icon in u/base.mjs, words]
export const PIDE = [['alergia', 'alergia', /alerg|allerg|cel[ií]ac|gluten|vegan|vegetarian|no (?:eat|come)|sin (?:carne|l[aá]cteos|nueces)|\bnuts?\b/i], ['bebe', 'bebe', /beb[eé]|baby|\bni[ñn]os?\b|\bkids?\b|children|silla alta|high ?chair|carriola|stroller/i],
  ['movilidad', 'rueda', /silla de ruedas|wheelchair|bast[oó]n|movilidad|mobility|andadera|walker/i], ['mascota', 'perro', /perr|\bdog\b|mascota|\bpet\b/i], ['sombra', 'sombra', /sombra|shade/i]];
/** The first of those a text is about, or undefined. */
export const pideDe = (t) => PIDE.find(([, , re]) => re.test(t || ''));
import { C, TIPO } from './kit.mjs';

const min = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
export const AHORA = min(RELOJ);
// The app's rule (tipoReserva in public/app.js): a picnic first, then a visit by its experience or a REC table, then a tasting.
const tipoDe = (mesa, exp) => { const e = String(exp || '').toLowerCase(), m = String(mesa || '').toUpperCase();
  return /picnic/.test(e) || /^PIC/.test(m) ? 'picnic' : /visita|recorrido|tour/.test(e) || /^REC/.test(m) ? 'visita' : /degustaci[oó]n de 4|cata/.test(e) ? 'cata' : 'restaurante'; };
const ESTANCIA = { restaurante: 120, visita: 90, cata: 90, picnic: 180 };

export const reservas = R0.map(([hora, personas, nombre, apellido, mesa, origen, estado, o]) => {
  const tipo = tipoDe(mesa, o.exp), t = min(hora);
  let st;
  if (estado === 'cancelled') st = { c: 'cancelada', t: 'Cancelada' };
  else if (estado === 'no_show') st = { c: 'nollego', t: 'No llegó' };
  else if (estado === 'completed' || o.salio) st = { c: 'atendida', t: 'Atendida', ...(o.salio ? { d: `salió ${o.salio}` } : {}) };   // gone, whatever OpenTable calls it
  // A day already served: what is neither attended nor a no-show was never closed in OpenTable (today's app: "Sin cerrar").
  else if (MODO === 'pasado') st = { c: 'sincerrar', t: 'Sin cerrar', ...(o.llego || o.sentado ? { d: `llegó ${o.llego || o.sentado}` } : {}) };
  // A day ahead: nobody arrives yet, so a booking is confirmed or it is not.
  else if (MODO === 'adelante') st = estado === 'created' ? { c: 'sinconf', t: 'Sin confirmar' } : { c: 'confirmada', t: 'Confirmada' };
  else if (o.sentado) st = { c: 'enmesa', t: 'En mesa', d: `desde las ${o.sentado}` };
  // Marked as arrived and not yet at a table (on the visit, or waiting for it): here, so neither late nor to confirm.
  else if (o.llego) st = { c: 'llego', t: 'Ya llegó', d: `a las ${o.llego}` };
  // Past its time and nobody marked it in OpenTable: the app cannot tell "late" from "seated but not marked", so it says what it knows.
  else if (t <= AHORA - 15) st = { c: 'tarde', t: 'Sin marcar', d: `hace ${dura(AHORA - t)}` };
  else if (t <= AHORA) st = { c: estado === 'created' ? 'sinconf' : 'confirmada', t: estado === 'created' ? 'Sin confirmar' : 'Confirmada', d: 'llega ahora' };
  else if (estado === 'created') st = { c: 'sinconf', t: 'Sin confirmar' };
  else st = { c: 'confirmada', t: 'Confirmada' };
  const visitas = o.visitas || 0;
  // aqui: came today, as today's app counts it (marked arrived or seated, or already attended). enSitio: here right now.
  const aqui = !!(o.llego || o.sentado || estado === 'completed'), enSitio = st.c === 'enmesa' || st.c === 'llego';
  return { id: o.id, o, aqui, enSitio, hora, t, personas, nombre: apellido ? `${nombre} ${apellido}` : nombre, mesa, origen, estado, tipo, st, tel: o.tel || '', correo: o.correo || '', ocasion: o.ocasion || '', pide: o.pide || '', nota: o.nota || '',
    prepago: !!o.exp, visitas, faltas: o.faltas || 0, ingles: (o.tel || '').startsWith('+1'), llego: o.llego, sentado: o.sentado, salio: o.salio, fin: t + ESTANCIA[tipo] };
});
// As in today's app, a booking that was cancelled or did not show up is out of the day's counts and lists.
export const vivas = reservas.filter((r) => r.estado !== 'cancelled' && r.estado !== 'no_show');
export const porTipo = ['restaurante', 'visita', 'cata', 'picnic'].map((k) => { const rs = vivas.filter((r) => r.tipo === k); return { k, n: rs.length, p: rs.reduce((s, r) => s + r.personas, 0) }; });
export const walkins = WALKINS.map(([hora, personas, mesa, salio]) => ({ hora, t: min(hora), personas, mesa, salio, fin: salio ? min(salio) : min(hora) + 110 }));

// Half-hour bins, 10:00 to 19:00
const TIPICO = Array.from({ length: 18 }, (_, i) => (NORMAL && NORMAL[i]) || 0);   // a usual day of this weekday, by half hour
export const bins = TIPICO.map((tipico, i) => {
  const a = 600 + i * 30, en = (x) => x.t >= a && x.t < a + 30;
  const rs = vivas.filter(en), llego = rs.filter((r) => r.aqui).reduce((s, r) => s + r.personas, 0), falta = rs.filter((r) => !r.aqui).reduce((s, r) => s + r.personas, 0);
  const walk = walkins.filter(en).reduce((s, w) => s + w.personas, 0), tot = llego + falta + walk;
  return { a, tipico, res: llego, falta, walk, rotulo: tot >= 10 ? tot : '' };
});
const suma = (xs, f) => xs.reduce((s, x) => s + f(x), 0);
export const hoy = {
  reservadas: suma(vivas, (r) => r.personas), mesas: vivas.length, sinReserva: SEMANA.find((x) => x.fecha === DIA)?.sinRes ?? 0,
  // how many of sinReserva are people who usually book late, when the day's estimate counts them: the words change with it
  tardias: SEMANA.find((x) => x.fecha === DIA)?.tardias ?? 0,
  llegaronRes: suma(vivas.filter((r) => r.aqui), (r) => r.personas), llegaronWalk: suma(walkins, (w) => w.personas),
  enMesa: suma(vivas.filter((r) => r.enSitio), (r) => r.personas) + suma(walkins.filter((w) => !w.salio), (w) => w.personas),
  mesasEnMesa: vivas.filter((r) => r.enSitio).length + walkins.filter((w) => !w.salio).length,
  porLlegar: suma(vivas.filter((r) => !r.aqui), (r) => r.personas), reservasPorLlegar: vivas.filter((r) => !r.aqui).length,
};
hoy.esperadas = hoy.reservadas + hoy.sinReserva; hoy.llegaron = hoy.llegaronRes + hoy.llegaronWalk;

// res = people with a reservation; walk = people seated without one (so far); normal = the average of the last six of that weekday;
// sinRes = walk-ins a normal day of that weekday still brings (today and later).
export const semana = SEMANA.map(({ fecha: f, ...x }) => { const p = fecha(f);
  return { d: SEM_C[p.w], n: p.d, ...x, ...(f === DIA ? { res: hoy.reservadas, hoy: true } : f < DIA ? { pasado: true } : {}) }; });

// What needs doing, in the app's own notice wording (UX.md section 6): the action is named, nothing repeats the row.
export const avisos = [
  { cuando: 'Hoy, 13:00', txt: '<b>Marcela Ibáñez</b>, mesa para 3, sigue sin marcar en OpenTable. Si ya llegó, siéntala ahí; si no, llámale.', acc: [['tel', 'Llamar', true], ['chat', 'WhatsApp']] },
  { cuando: 'Hoy, 13:30', txt: '<b>Paola Serrano</b>, 10 personas en M8, no tiene teléfono ni correo y sigue sin confirmar. Consigue su número y captúralo en OpenTable.', acc: [['externo', 'Abrir en OpenTable']] },
  { cuando: 'Hoy, 14:00', txt: '<b>Ricardo Montiel</b> no llegó una vez antes y esta reservación, para 5, no está confirmada. Confirma que sí viene.', acc: [['chat', 'Confirmar', true]] },
  { cuando: 'Mañana', txt: '2 reservaciones del domingo siguen sin confirmar. Escríbeles hoy.' },
  { cuando: 'Más adelante', txt: '<b>3 grupos sin teléfono</b> y sin confirmar, 37 personas: Grupo Ficticio (25 dic, 10), Empresa Inventada (30 dic, 8) y Huésped sin nombre (6 ene, 19). Consigue los números con tiempo.' },
  { cuando: 'Días pasados', txt: '14 reservaciones siguen abiertas en OpenTable. Márcalas como atendidas o como que no llegaron.' },
];
// The pre-shift brief: what the floor should know before the guests sit down.
export const breve = [
  ['pastel', 'Celebran', 'Cumpleaños de Rodrigo Olvera, en M5+M6 desde las 12:00. Aniversario de Daniel Kessler (PIC2) y de Ana Lucía Prieto (14:30, ARC1).'],
  ['alergia', 'Alergias y peticiones', 'Nueces: Laura Benítez, ARC2. Sombra para Ana Lucía Prieto. Andrés Villaseñor trae un perro pequeño a PIC1.'],
  ['corazon', 'Clientes de casa', 'Rodrigo Olvera, 13ª visita. Graciela Ponce, 10ª. Ana Lucía Prieto, 9ª. Otros cinco ya nos conocen.'],
  ['grupo', 'Mesas de 6 o más', 'M5+M6: 6 personas desde las 12:00 y 8 a las 15:00. M8: 10 a las 13:30.'],
  ['mundo', 'Teléfono de Estados Unidos', '4 mesas: Whitfield, Kessler, Carter y O’Brien. Ten a la mano la carta en inglés.'],
  ['boleto', 'Ya pagaron en línea', '6 grupos con visita, degustación o picnic prepagados. No se cobra de nuevo.'],
];
export const LIBRES = 'Libres ahora: M1 hasta las 17:00, M4 hasta las 14:00, ARC1 hasta las 14:30 y PIC1 hasta las 15:00.';

// Tables by the hour
const ORDEN = MESAS;
export const filasMesas = ORDEN.map((mesa) => {
  const bloques = [];
  for (const r of vivas) if (r.mesa.split('+').includes(mesa)) bloques.push({ a: r.sentado ? min(r.sentado) : r.t, b: r.salio ? min(r.salio) : (r.sentado ? min(r.sentado) : r.t) + ESTANCIA[r.tipo], n: r.personas, color: TIPO[r.tipo][1], pend: !r.aqui });
  for (const w of walkins) if (w.mesa === mesa) bloques.push({ a: w.t, b: w.fin, n: w.personas, walk: true });
  return { mesa, bloques };
});

// ---------- Sales, 7 to 13 December ----------
export const V = {
  neto: 199385, conIva: 231287, antes: 159375, anio: 148467, comensales: 248, comensalesAntes: 212, ticket: 477, ticketAntes: 455, cuentas: 151, cuentasAntes: 124, cortesias: 12, ticketCuenta: 1320,
  propinas: 12946, propinasAntes: 10300, tarjetas: 162787, descuentos: 16712, descuentosAntes: 14125, bruto: 216097, brutoAntes: 173500,
  dias: [
    { d: 'mié', n: 9, v: 27243, antes: 23468, anio: 17997, com: 42, cuentas: 18, clima: ['sol', 23] },
    { d: 'jue', n: 10, v: 25378, antes: 21139, anio: 22102, com: 29, cuentas: 17, clima: ['nube', 19] },
    { d: 'vie', n: 11, v: 24717, antes: 20602, anio: 22303, com: 43, cuentas: 27, clima: ['solnube', 21] },
    { d: 'sáb', n: 12, v: 59771, antes: 53654, anio: 36763, com: 58, cuentas: 44, clima: ['sol', 24] },
    { d: 'dom', n: 13, v: 62276, antes: 40513, anio: 49302, com: 76, cuentas: 45, clima: ['sol', 25] },
  ],
  horas: { 9: [0, 809, 3957, 5241, 694, 9092, 6047, 1403, 0], 10: [0, 0, 1775, 6641, 9268, 5201, 0, 1326, 1166], 11: [0, 1847, 1122, 3690, 7609, 2749, 3978, 3722, 0], 12: [0, 1330, 6876, 11539, 11491, 11533, 9466, 7538, 0], 13: [0, 4417, 9649, 13102, 12386, 11203, 6433, 4378, 707] },
  lineas: [
    { n: 'Restaurante', v: 123141, antes: 101400, color: C.teal, cats: [['Vinos por botella', 39541], ['Platos fuertes', 32471], ['Quesos y charcutería', 14845], ['Pizzas', 9125], ['Vinos por copa', 8491], ['Postres', 6414]] },
    { n: 'Tours y degustaciones', v: 60397, antes: 47800, color: C.ciruela, cats: [['Degustaciones', 32638], ['Picnics', 20517], ['Visita guiada', 7241]] },
    { n: 'Tienda y vino para llevar', v: 32559, antes: 24300, color: C.ocre, cats: [['Vino para llevar', 21672], ['Canastas', 7371], ['Otros', 3516]] },
    { n: 'Eventos', v: 0, antes: 0, color: C.ladrillo, cats: [] },
  ],
  productos: [
    ['Botella Tempranillo GR', 'Restaurante', 29, 24500, 18], ['Maridaje', 'Tours y degustaciones', 14, 23534, 40], ['Picnic 2 personas', 'Tours y degustaciones', 14, 20517, 27],
    ['Botella Mosaico Blanco', 'Restaurante', 24, 15041, -8], ['Tabla de quesos y charcutería', 'Restaurante', 30, 14845, 12], ['Rack de cordero', 'Restaurante', 20, 12034, 33],
    ['Degustación 4 vinos', 'Tours y degustaciones', 24, 9103, 9], ['Chuleta de cerdo', 'Restaurante', 24, 8255, -14], ['Canasta de regalo', 'Tienda', 9, 7371, 125], ['Visita guiada con degustación', 'Tours y degustaciones', 12, 7241, 0],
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
  canales: [['Por teléfono o en persona', 1316, 6, 3], ['Sin registro en OpenTable', 488, 214, 83], ['En línea', 429, 14, 6]],
  clientes: [['Héctor Sample', 3, 7626, '21 nov'], ['Jorge Demostración', 2, 6129, '2 oct'], ['Luis Muestra', 4, 5647, '4 nov'], ['Lucía Ficticia', 4, 5603, '6 dic'], ['María Prueba', 1, 5533, '5 dic']],
  chispas: { com: [231, 240, 214, 236, 203, 208, 224, 210, 196, 239, 212, 248], ticket: [468, 472, 455, 470, 449, 452, 463, 458, 441, 474, 455, 477], cuentas: [150, 158, 139, 149, 131, 137, 146, 138, 127, 155, 124, 151], prop: [13800, 14200, 12500, 13600, 11800, 12100, 13000, 12200, 11100, 13700, 10300, 12946], desc: [15800, 17900, 14100, 16400, 13200, 14800, 15500, 14900, 12300, 17100, 14125, 16712] },
};
