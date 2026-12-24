// The made-up Saturday (19 Dec 2026, 13:40) and the made-up week of sales (7 to 13 Dec 2026) that every mock-up shows.
// The same rows were loaded into the local databases for the "before" captures. Nobody here is real.
import { RESERVAS as R0, WALKINS, AHORA as RELOJ, DIA, SEMANA, NORMAL, MESAS, VENTAS, RESENAS, CONVERSACIONES, LISTA } from '../datos-sabado.mjs';
import { VENTAS_MUESTRA } from '../ventas-muestra.mjs';
import { RESENAS_MUESTRA } from '../resenas-muestra.mjs';
import { CONVERSACIONES_MUESTRA } from '../mensajes-muestra.mjs';
import { fecha, SEM_C, MES_C, dura, MODO } from './dia.mjs';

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
const EXPERIENCIA = /petanque|maridaje|degustaci[oó]n|\bcata\b|recorrido|visita guiada|\btour\b|picnic/i;
// A booking carried over from Rezdy: its OpenTable note names the Rezdy order ("Rezdy R01NG3C - … Ver pago en Rezdy").
const REZDY_NOTA = /\bRezdy\b|ver pago en rezdy/i;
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
  // OpenTable tells Pulso a table was seated only when it closes it; Parrot shows the check (src/cuentas.js, llegadasParrot)
  else if (o.parrot === 'pagada') st = { c: 'atendida', t: 'Atendida', d: 'pagó en Parrot' };
  else if (o.sentado) st = { c: 'enmesa', t: 'En mesa', d: o.parrot ? `cuenta abierta a las ${o.sentado}, en Parrot` : `desde las ${o.sentado}` };
  // Marked as arrived and not yet at a table (on the visit, or waiting for it): here, so neither late nor to confirm.
  else if (o.llego) st = { c: 'llego', t: 'Ya llegó', d: `a las ${o.llego}` };
  // Past its time, not marked in OpenTable and no check of its own in Parrot: late, or seated and not yet rung up. Amber, not red.
  else if (t <= AHORA - 15) st = { c: 'tarde', t: 'Sin marcar', d: `hace ${dura(AHORA - t)}` };
  else if (t <= AHORA) st = { c: estado === 'created' ? 'sinconf' : 'confirmada', t: estado === 'created' ? 'Sin confirmar' : 'Confirmada', d: 'llega ahora' };
  else if (estado === 'created') st = { c: 'sinconf', t: 'Sin confirmar' };
  else st = { c: 'confirmada', t: 'Confirmada' };
  const visitas = o.visitas || 0;
  // aqui: came today, as today's app counts it (marked arrived or seated, or already attended). enSitio: here right now.
  const aqui = !!(o.llego || o.sentado || estado === 'completed'), enSitio = st.c === 'enmesa' || st.c === 'llego';
  return { id: o.id, o, aqui, enSitio, hora, t, personas, nombre: apellido ? `${nombre} ${apellido}` : nombre, mesa, origen, estado, tipo, st, tel: o.tel || '', correo: o.correo || '', ocasion: o.ocasion || '', pide: o.pide || '', nota: o.nota || '',
    // a prepaid experience with no prepayment found in Stripe (Eric, 17 Dec 2026): tours, tastings, picnic, petanque and
    // pairing; never a restaurant table. Entered by hand in OpenTable, these are the ones still to be paid. A booking carried
    // over from Rezdy is never one: Rezdy took no booking without payment (Eric, 21 Dec 2026), so it reads as prepaid.
    prepago: !!o.exp || REZDY_NOTA.test(`${o.pide || ''} ${o.nota || ''}`), porPagar: !o.exp && !REZDY_NOTA.test(`${o.pide || ''} ${o.nota || ''}`) && estado !== 'cancelled' && (tipo !== 'restaurante' || EXPERIENCIA.test(`${o.pide || ''} ${o.nota || ''}`)), visitas, faltas: o.faltas || 0, alto: !!(o.consumo && o.consumo.alto), ingles: (o.tel || '').startsWith('+1'), llego: o.llego, sentado: o.sentado, salio: o.salio, fin: t + ESTANCIA[tipo] };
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

// ---------- Sales ----------
// The period's facts come with the data (VENTAS); with none, the made-up week stands in so the sales modules have
// something to be built on, and hayVentas says the pages must not be shown.
// What an answer does not bring is nothing, so a module that is built and not shown never stops the page.
const VACIO = { dias: [], lineas: [], productos: [], vinos: [], pagos: [], tendencia: [], canales: [], clientes: [], gente: [], reservas: { atendidas: [0, 0], faltaron: [0, 0], canceladas: [0, 0] }, chispas: { com: [], ticket: [], cuentas: [], prop: [], desc: [] } };
const VS = { ...VACIO, ...(VENTAS || VENTAS_MUESTRA) };
export const hayVentas = !!VENTAS;
// a year's rows are its months: "ene", not a weekday and a date
// a month's list of months crosses years: "dic 2025", compared with the same month of 2024 (aa)
const fila = (x) => { const p = fecha(x.fecha); return x.mes ? { ...x, d: MES_C[p.m - 1], n: x.conAnio ? p.y : '', ...(x.conAnio ? { aa: p.y - 1 } : {}) } : { ...x, d: SEM_C[p.w], n: p.d }; };
const deVentas = (S) => ({ ...S, dias: S.dias.map(fila), ...(S.meses ? { meses: S.meses.map(fila) } : {}),
  horas: Object.fromEntries(S.dias.map((x) => [fecha(x.fecha).d, x.horas || []])), lineas: S.lineas.map((l, i) => ({ ...l, color: [C.teal, C.ciruela, C.ocre, C.ladrillo][i] })) });
export const V = deVentas(VS);
/** The made-up week, always: what the first proposal's pages (ventas-d.mjs and the body of ventas-m.mjs) are drawn
 *  from. They are kept for the canvas and connected to no data, so real figures never reach their typed layouts. */
export const VM = VENTAS ? deVentas(VENTAS_MUESTRA) : V;

// ---------- Reviews ----------
// The period's reviews come with the data (RESENAS); with none, the made-up ones stand in and hayResenas says the
// pages must not be shown. What an answer does not bring is nothing.
const VACIO_R = { meses: [], resenas: [], conteos: { todas: 0, porResp: 0, resp: 0, porRespBajas: 0, porRespPeor: 0 }, filtros: [], dist: [], temas: [], equipo: [], citas: [], origen: { n: 0, xs: [] }, ocasiones: [], grupos: [], comensales: [], notas: {} };
export const RS = { ...VACIO_R, ...(RESENAS || RESENAS_MUESTRA) };
export const hayResenas = !!RESENAS;

// ---------- Conversations (Mensajes) ----------
// The period's conversations come with the data (CONVERSACIONES); with none, the made-up ones stand in and
// hayConversaciones says the pages must not be shown. What an answer does not bring is nothing.
const VACIO_C = { semanas: [], embudo: {}, abiertas: 0, enfria: 0, conteos: { todas: 0, atender: 0, contacto: 0, cerradas: 0 }, equipos: [], filas: [], cerradasN: { ganadas: 0, perdidas: 0, resueltas: 0 }, porResolver: { n: 0, sub: '' }, tito: { pct: null, chats: 0, solo: 0 }, sel: null };
export const CV = { ...VACIO_C, ...(CONVERSACIONES || CONVERSACIONES_MUESTRA) };
export const hayConversaciones = !!CONVERSACIONES;

// ---------- The day's list as shown ----------
// The tab and the visit type the person picked (LISTA); with none, the whole list, as the frames draw it.
export const LS = { pestana: 'Todas', tipo: '', resumen: false, ...(LISTA || {}) };
/** The bookings of the type picked ('' all). */
export const deTipo = (rs) => (LS.tipo ? rs.filter((r) => r.tipo === LS.tipo) : rs);
