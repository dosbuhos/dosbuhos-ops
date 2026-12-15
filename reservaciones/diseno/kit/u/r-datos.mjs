// The made-up Saturday, shaped for the final screens: what each booking needs, the guest behind it, the pre-shift brief.
// Same bookings as v1 (src/datos.mjs). Nobody here is real.
import { reservas as R, vivas as V0, walkins, bins, hoy, semana, filasMesas, AHORA } from '../src/datos.mjs';
export { walkins, bins, hoy, semana, filasMesas, AHORA };

// What only the sheet shows: when and how they booked, earlier visits, the prepaid experience.
const MAS = {
  'Sofía Aranda': { creada: 'el lunes 14 a las 10:05', ant: '5 días antes', ultima: '29 de noviembre', exp: 'Visita guiada + degustación', pais: 'México', conf: '2110441102', confirmo: 'jue 17' },
  'James Whitfield': { creada: 'el domingo 6 a las 16:40', ant: '13 días antes', exp: 'Visita guiada + degustación', pais: 'Estados Unidos', conf: '2110398557', confirmo: 'jue 17' },
  'Rodrigo Olvera': { creada: 'el jueves 17 a las 12:15', ant: '2 días antes', ultima: '6 de diciembre', confirmo: 'vie 18', antes: [['6 dic', 4, 'M5'], ['15 nov', 6, 'M5+M6'], ['25 oct', 2, 'ARC1']] },
  'Laura Benítez': { creada: 'el viernes 18 a las 20:31', ant: '16 h antes', conf: '2110466290', confirmo: 'hoy 9:12' },
  'Daniel Kessler': { creada: 'el martes 8 a las 08:12', ant: '11 días antes', exp: 'Picnic orgánico', pais: 'Estados Unidos', conf: '2110410233', confirmo: 'vie 18' },
  'Marcela Ibáñez': { creada: 'el miércoles 16 a las 13:48', ant: '3 días antes', ultima: '14 de noviembre', conf: '2110452718', confirmo: 'vie 18', antes: [['14 nov', 2, 'ARC3'], ['3 oct', 4, 'M2'], ['12 sep', 3, 'ARC3']] },
  'Tomás Guerra': { creada: 'hoy a las 9:54', ant: '4 h antes', conf: '2110470015', confirmo: 'hoy 9:54' },
  'Paola Serrano': { creada: 'el sábado 12 a las 11:20', ant: '7 días antes' },
  'Emily Carter': { creada: 'el jueves 10 a las 22:03', ant: '9 días antes', exp: 'Visita guiada + degustación', pais: 'Estados Unidos', conf: '2110421876', confirmo: 'vie 18' },
  'Ricardo Montiel': { creada: 'el miércoles 16 a las 19:42', ant: '3 días antes', ultima: '8 de noviembre', falto: '25 de octubre', conf: '2110448873', antes: [['8 nov', 4, 'M4'], ['25 oct', 5, 'M4', 'No llegó'], ['20 sep', 2, 'M2']] },
  'Ana Lucía Prieto': { creada: 'el martes 15 a las 21:10', ant: '4 días antes', ultima: '22 de noviembre', conf: '2110444391', confirmo: 'vie 18', antes: [['22 nov', 2, 'ARC1'], ['1 nov', 4, 'M4'], ['11 oct', 2, 'ARC1']] },
  'Andrés Villaseñor': { creada: 'el lunes 14 a las 17:26', ant: '5 días antes', exp: 'Picnic orgánico', pais: 'México', conf: '2110439968', confirmo: 'vie 18' },
  'Graciela Ponce': { creada: 'el viernes 11 a las 12:02', ant: '8 días antes', ultima: '28 de noviembre', antes: [['28 nov', 8, 'M5+M6'], ['31 oct', 7, 'M5+M6'], ['26 sep', 8, 'M5+M6']] },
  'Héctor Zamora': { creada: 'el jueves 17 a las 23:15', ant: '2 días antes', exp: 'Degustación de 4 vinos', pais: 'México', conf: '2110461207', confirmo: 'vie 18' },
  'Valeria Cano': { creada: 'el viernes 18 a las 14:37', ant: '1 día antes', ultima: '18 de octubre', conf: '2110463852' },
  "Michael O'Brien": { creada: 'el domingo 13 a las 07:58', ant: '6 días antes', ultima: '5 de abril', conf: '2110430144', confirmo: 'vie 18' },
};
// What a person has to do now, in the notice wording of UX.md section 6: the action is named, nothing repeats the card.
const URGE = {
  'Marcela Ibáñez': { por: 'Su hora pasó hace 40 min y nadie la marcó.', hacer: 'Si ya llegó, márcala en OpenTable. Si no, llámale.', acc: [['tel', 'Llamar', 1], ['chat', 'WhatsApp']] },
  'Paola Serrano': { extra: 'Sin teléfono', por: 'No hay teléfono ni correo para confirmarla.', hacer: 'Consigue su número y captúralo en OpenTable.', acc: [['externo', 'Abrir en OpenTable']] },
  'Ricardo Montiel': { extra: 'No llegó una vez', por: 'No llegó una vez antes y esta no está confirmada.', hacer: 'Confirma que sí viene.', acc: [['chat', 'Confirmar', 1], ['tel', 'Llamar']] },
  'Graciela Ponce': { acc: [['chat', 'Confirmar', 1], ['tel', 'Llamar']] },
  'Valeria Cano': { acc: [['chat', 'Confirmar', 1], ['tel', 'Llamar']] },
};
const senales = (r) => { const s = [];
  if (/alergia/i.test(r.pide)) s.push({ k: 'alergia', i: 'alergia', t: r.pide, mal: true });
  if (r.ocasion) s.push({ k: r.ocasion === 'Cumpleaños' ? 'cumple' : 'aniv', i: r.ocasion === 'Cumpleaños' ? 'pastel' : 'corazon', t: r.ocasion + (r.ocasion === 'Cumpleaños' && r.nota ? `. ${r.nota}.` : '') });
  if (/sombra/i.test(r.pide)) s.push({ k: 'sombra', i: 'sombra', t: `“${r.pide}”` });
  if (/perro/i.test(r.pide)) s.push({ k: 'mascota', i: 'perro', t: `“${r.pide}”` });
  if (r.nota && r.ocasion !== 'Cumpleaños') s.push({ k: 'nota', i: 'grupo', t: `${r.nota}.` });
  return s; };
export const reservas = R.map((r) => ({ ...r, ...(MAS[r.nombre] || {}), urge: r.st.c === 'tarde' || r.st.c === 'sinconf' ? (URGE[r.nombre] || {}) : null, senales: senales(r),
  canal: r.origen === 'phone' ? 'Por teléfono' : 'En línea', apellido: r.nombre.split(' ').slice(-1)[0] }));
export const vivas = reservas.filter((r) => r.estado !== 'cancelled').sort((a, b) => a.t - b.t);
export const de = (nombre) => reservas.find((r) => r.nombre === nombre);
export const pendientes = vivas.filter((r) => !r.llego), urgentes = pendientes.filter((r) => r.urge), tranquilas = pendientes.filter((r) => !r.urge);
export const enMesa = vivas.filter((r) => r.st.c === 'enmesa'), atendidas = vivas.filter((r) => r.st.c === 'atendida');
export const personas = (rs) => rs.reduce((s, r) => s + r.personas, 0);
export const sinReservaEnMesa = walkins.filter((w) => !w.salio);

// The day in three parts, for the progress bar: here already, booked and still to come, walk-ins a normal Saturday still brings.
export const avance = { llegaron: hoy.llegaron, porLlegar: hoy.porLlegar, sinReserva: hoy.sinReserva - hoy.llegaronWalk, total: hoy.esperadas };
export const LIBRES = [['M1', '17:00'], ['M4', '14:00'], ['ARC1', '14:30'], ['PIC1', '15:00']];
// Booked covers by hour, for the brief.
export const porHora = [11, 12, 13, 14, 15, 16, 17].map((h) => { const rs = vivas.filter((r) => Math.floor(r.t / 60) === h); return { h, p: personas(rs), n: rs.length }; });
export const otrosDias = [
  { cuando: 'Mañana', txt: '2 reservaciones del domingo siguen sin confirmar. Escríbeles hoy.' },
  { cuando: 'Más adelante', txt: '<b>3 grupos sin teléfono</b> y sin confirmar, 37 personas: Grupo Ficticio (25 dic, 10), Empresa Inventada (30 dic, 8) y Huésped sin nombre (6 ene, 19). Consigue los números con tiempo.' },
  { cuando: 'Días pasados', txt: '14 reservaciones siguen abiertas en OpenTable. Márcalas como atendidas o como que no llegaron.' },
];

// Tables by the hour: one row per table, a block per party (what happened if OpenTable has it, else the booked time
// plus the usual stay for its kind).
const min = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
const ESTANCIA = { restaurante: 120, visita: 90, cata: 90, picnic: 180 };
const ORDEN = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'ARC1', 'ARC2', 'ARC3', 'ARC4', 'PIC1', 'PIC2', 'PIR1', 'PIR2', 'PIR3', 'REC1', 'REC2'];
export const mesas = ORDEN.map((mesa) => { const bloques = [];
  for (const r of vivas) if (r.mesa.split('+').includes(mesa)) { const a = r.sentado ? min(r.sentado) : r.t; bloques.push({ a, b: r.salio ? min(r.salio) : a + ESTANCIA[r.tipo], r }); }
  for (const w of walkins) if (w.mesa === mesa) bloques.push({ a: w.t, b: w.fin, walk: w });
  return { mesa, bloques: bloques.sort((x, y) => x.a - y.a), libre: (LIBRES.find((x) => x[0] === mesa) || [])[1] }; });

// Parties at a table right now, by when the table should free up (arrival plus the usual stay for its kind: an estimate).
const hhmm = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
export const ocupadas = (() => { const vistos = new Set(), out = [];
  for (const f of mesas) { const b = f.bloques.find((x) => x.a <= AHORA && x.b > AHORA && (x.walk ? !x.walk.salio : x.r.llego && !x.r.salio)); if (!b) continue;
    const clave = b.r ? b.r.nombre : `w-${f.mesa}`; if (vistos.has(clave)) continue; vistos.add(clave);
    const sig = f.bloques.find((n) => n !== b && n.a > AHORA && n.r);
    const fin = Math.round(b.b / 5) * 5;
    out.push({ mesa: b.r ? b.r.mesa : f.mesa, quien: b.r ? b.r.nombre : 'Sin reservación', tipo: b.r ? b.r.tipo : null, personas: b.r ? b.r.personas : b.walk.personas, desde: hhmm(b.a), hasta: hhmm(fin), falta: fin - AHORA, sig: sig ? `${sig.r.apellido}, ${sig.r.hora}` : '' }); }
  return out.sort((x, y) => x.falta - y.falta); })();

// The days around today (Wednesday to Sunday; closed Monday and Tuesday). Past days are what happened; from today on,
// booked people plus the usual walk-ins of that weekday (an estimate).
export const semanas = [
  { k: 'esta', titulo: 'Esta semana', rango: 'del 16 al 20 de diciembre', dias: [
    { d: 'Miércoles', n: 16, clima: ['sol', 22, 'despejado'], res: 21, walk: 19, normal: 34, nota: 'Una reservación no llegó' },
    { d: 'Jueves', n: 17, clima: ['nube', 21, 'nublado'], res: 11, walk: 15, normal: 29 },
    { d: 'Viernes', n: 18, clima: ['sol', 23, 'despejado'], res: 17, walk: 22, normal: 36, nota: 'Una reservación no llegó' },
    { d: 'Sábado', n: 19, clima: ['sol', 24, 'despejado'], hoy: true, res: 18, walk: 24, falta: 43, sinRes: 6, normal: 78, mal: '5 sin confirmar', nota: '3 mesas de 6 o más' },
    { d: 'Domingo', n: 20, clima: ['solnube', 22, 'algo nublado'], falta: 11, sinRes: 53, normal: 70, mal: '2 sin confirmar' },
  ] },
  { k: 'viene', titulo: 'La semana que viene', rango: 'del 23 al 27 de diciembre', dias: [
    { d: 'Miércoles', n: 23, clima: ['sol', 23, 'despejado'], falta: 8, sinRes: 19, normal: 34 },
    { d: 'Jueves', n: 24, clima: ['solnube', 22, 'algo nublado'], falta: 14, sinRes: 16, normal: 29, nota: 'Nochebuena' },
    { d: 'Viernes', n: 25, clima: ['sol', 22, 'despejado'], falta: 22, sinRes: 21, normal: 36, mal: 'Un grupo de 10 sin teléfono', nota: 'Navidad' },
    { d: 'Sábado', n: 26, clima: ['sol', 23, 'despejado'], falta: 34, sinRes: 30, normal: 78, nota: '2 mesas de 6 o más' },
    { d: 'Domingo', n: 27, clima: ['nube', 20, 'nublado'], falta: 9, sinRes: 52, normal: 70 },
  ] },
].map((s) => ({ ...s, dias: s.dias.map((x) => ({ ...x, total: (x.res || 0) + (x.walk || 0) + (x.falta || 0) + (x.sinRes || 0), pasado: !x.hoy && x.falta === undefined })) }))
  .map((s) => ({ ...s, total: s.dias.reduce((a, x) => a + x.total, 0), normal: s.dias.reduce((a, x) => a + x.normal, 0) }));
// What is waiting on other days: the destination of the "pendientes de otros días" row.
export const pendientesDias = [
  { cuando: 'Mañana, domingo 20', n: 2, que: 'Sin confirmar', filas: [['Lucía Ferrer', '13:00, 3 personas, M2', 'Confirmar'], ['Jorge Salas', '14:30, 2 personas, ARC2', 'Confirmar']] },
  { cuando: 'Más adelante', n: 3, que: 'Grupos sin teléfono y sin confirmar', filas: [['Grupo Ficticio', 'vie 25 dic, 10 personas', 'Abrir'], ['Empresa Inventada', 'mié 30 dic, 8 personas', 'Abrir'], ['Huésped sin nombre', 'mié 6 ene, 19 personas', 'Abrir']] },
];

// The month (Wednesday to Sunday): what happened until yesterday, what is booked plus the usual walk-ins from today on.
const NORMAL = [34, 29, 36, 78, 70];
const D = (n, o) => ({ n, ...o });
export const mes = [
  [D(2, { res: 14, walk: 15 }), D(3, { res: 11, walk: 14 }), D(4, { res: 15, walk: 18 }), D(5, { res: 27, walk: 35 }), D(6, { res: 12, walk: 51 })],
  [D(9, { res: 19, walk: 23 }), D(10, { res: 12, walk: 17 }), D(11, { res: 18, walk: 25 }), D(12, { res: 21, walk: 37 }), D(13, { res: 11, walk: 65 })],
  [D(16, { res: 21, walk: 19 }), D(17, { res: 11, walk: 15 }), D(18, { res: 17, walk: 22 }), D(19, { hoy: true, res: 18, walk: 24, falta: 43, sinRes: 6, mal: '5 sin confirmar' }), D(20, { falta: 11, sinRes: 53, mal: '2 sin confirmar' })],
  [D(23, { falta: 8, sinRes: 19 }), D(24, { falta: 14, sinRes: 16, nota: 'Nochebuena' }), D(25, { falta: 22, sinRes: 21, nota: 'Navidad', mal: 'Grupo sin teléfono' }), D(26, { falta: 34, sinRes: 30 }), D(27, { falta: 9, sinRes: 52 })],
  [D(30, { falta: 10, sinRes: 19, mal: 'Grupo sin teléfono' }), D(31, { falta: 28, sinRes: 16, nota: 'Fin de año' }), D(1, { falta: 12, sinRes: 21, nota: 'Año Nuevo', otro: 'ene' }), D(2, { falta: 14, sinRes: 30, otro: 'ene' }), D(3, { falta: 4, sinRes: 52, otro: 'ene' })],
].map((s) => s.map((x, i) => ({ ...x, normal: NORMAL[i], total: (x.res || 0) + (x.walk || 0) + (x.falta || 0) + (x.sinRes || 0), pasado: !x.hoy && x.falta === undefined })));
const delMes = mes.flat().filter((x) => !x.otro);
export const mesTotales = { hecho: delMes.filter((x) => x.pasado).reduce((s, x) => s + x.total, 0), cierre: delMes.reduce((s, x) => s + x.total, 0), normal: delMes.reduce((s, x) => s + x.normal, 0), dias: delMes.length };
// People booked per week from here on, against the same weeks a year ago at this many days out.
export const ritmo = [['23 al 27 dic', 87, 96, 'Navidad'], ['30 dic al 3 ene', 68, 61, 'Año Nuevo'], ['6 al 10 ene', 31, 14, 'Un grupo de 19'], ['13 al 17 ene', 9, 12, ''], ['20 al 24 ene', 6, 9, ''], ['27 al 31 ene', 4, 5, ''], ['3 al 7 feb', 2, 3, '']].map(([s, res, antes, nota]) => ({ s, res, antes, nota }));
// People arriving per hour on a usual day of each weekday (average of the last eight weeks).
export const llegadas = { horas: [10, 11, 12, 13, 14, 15, 16, 17, 18], dias: [['Miércoles', [0, 2, 4, 7, 8, 6, 4, 2, 1]], ['Jueves', [0, 1, 3, 6, 7, 6, 3, 2, 1]], ['Viernes', [0, 2, 4, 7, 9, 7, 4, 2, 1]], ['Sábado', [1, 5, 9, 16, 18, 14, 9, 4, 2]], ['Domingo', [1, 4, 8, 15, 17, 13, 7, 4, 1]]] };
export const comoReservan = [['Sin reservación', 2010], ['En línea', 720], ['Por teléfono o en persona', 480]];
export const anticipacion = [['El mismo día', 34], ['De 1 a 3 días antes', 31], ['De 4 a 14 días antes', 24], ['Más de 14 días antes', 11]];
