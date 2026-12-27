// The made-up Saturday, shaped for the final screens: what each booking needs, the guest behind it, the pre-shift brief.
// Same bookings as v1 (src/datos.mjs). Nobody here is real.
import { reservas as R, vivas as V0, walkins, bins, hoy, semana, filasMesas, AHORA } from '../src/datos.mjs';
export { walkins, bins, hoy, semana, filasMesas, AHORA };
import { SELECCION, SELECCION_TEL, MESAS, DIA, HOY as HOY0, SEMANAS, PENDIENTES, MES as MES0 } from '../datos-sabado.mjs';
import { pideDe } from '../src/datos.mjs';
import { pesos } from '../src/kit.mjs';
import { fecha, hoy as HOY, diasAntes, hm, dura, punto, cuantos, masDias, FESTIVOS, MODO, SEM, SEM_C, MES, MES_C } from '../src/dia.mjs';

// What only the card shows, said from the booking's own data: when and how it was booked and how long before, the last
// visits, the prepaid experience, when it was confirmed. (Until 15 Dec 2026 this was typed guest by guest.)
const minutos = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const paises = (() => { try { return new Intl.DisplayNames(['es-MX'], { type: 'region' }); } catch { return null; } })();
/** "8 nov", or in full "8 de noviembre" (with the year when it is not this one). */
const diaMes = (f, largo) => { const p = fecha(f); return largo ? `${p.d} de ${MES[p.m - 1]}${p.y !== HOY.y ? ` de ${p.y}` : ''}` : `${p.d} ${MES_C[p.m - 1]}`; };
const detalle = (r) => { const o = r.o || {}, out = { conf: o.id };
  if (o.creada) { const [f, t] = o.creada.split(' '), p = fecha(f), n = diasAntes(p), horas = n * 24 + (r.t - minutos(t)) / 60;
    out.creada = n === 0 ? `${MODO === 'hoy' ? 'hoy' : 'ese mismo día'} a las ${hm(t)}` : `el ${SEM[p.w]} ${p.d}${p.m !== HOY.m || p.y !== HOY.y ? ` de ${MES[p.m - 1]}` : ''} a las ${hm(t)}`;
    out.ant = horas < 24 ? `${Math.max(1, Math.round(horas))} h antes` : `${n} ${n === 1 ? 'día' : 'días'} antes`;
    out.creadaC = n === 0 ? hm(t) : diaMes(f); }
  if (o.confirmada) { const [f, t] = o.confirmada.split(' '), p = fecha(f); out.confirmo = diasAntes(p) === 0 ? (MODO === 'hoy' ? `hoy ${hm(t)}` : hm(t)) : `${SEM_C[p.w]} ${p.d}`; }
  const vino = (o.antes || []).find((x) => x[3] !== 'no_show'), falto = (o.antes || []).find((x) => x[3] === 'no_show'), ultima = o.ultima || (vino && vino[0]);
  if (ultima) out.ultima = diaMes(ultima, true);
  if (falto) out.falto = diaMes(falto[0], true);
  if (o.antes) out.antes = o.antes.map(([f, p, m, x, g]) => [diaMes(f), p, m, x === 'no_show' ? 'No llegó' : '', g ? pesos(g) : '']);
  if (o.consumo) { out.alto = !!o.consumo.alto; out.consumo = consumo(o.consumo, ultima); }
  if (o.anticipada) out.anticipada = o.anticipada;              // a reward for booking ahead it earned (src/anticipadas.js)
  if (o.esta && o.esta.total) out.esta = { total: pesos(o.esta.total), pp: r.personas ? pesos(o.esta.total / r.personas) : '' };
  if (o.exp) { out.exp = o.exp; out.pais = (o.pais && paises && paises.of(o.pais)) || o.pais || ''; out.seg = o.seg || 'personas'; }
  return out; };
// What the guest spent, drank and ate on earlier visits (src/perfiles.js), said for the card and the pre-shift brief.
// Amounts are without IVA, in pesos. Next to the house's spend per person: "2.4 veces", "32% más", "cerca", "20% menos".
const unidades = (c, b, l) => lista([b ? cuantos(b, 'botella', 'botellas') : '', c ? cuantos(c, 'copa', 'copas') : '', l ? `${l} para llevar` : ''].filter(Boolean));
const lista = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);
const frente = (r) => (r >= 1.95 ? `${String(Math.round(r * 10) / 10)} veces el` : r >= 1.1 ? `${Math.round((r - 1) * 100)}% más que el` : r > 0.9 ? 'Cerca del' : `${Math.round((1 - r) * 100)}% menos que el`);
const ESTILO = { tinto: 'tinto', blanco: 'blanco', rosado: 'rosado', espumoso: 'espumoso', naranja: 'vino naranja' };
function consumo(k, ultimaVisita) {
  const u = k.ultima, out = { pp: k.pp != null ? pesos(k.pp) : '', visitas: k.visitas || 0, total: k.total != null ? pesos(k.total) : '', alto: !!k.alto,
    casa: k.casa && k.pp != null ? `${frente(k.pp / k.casa)} promedio por persona de la casa (${pesos(k.casa)}).` : '',
    estilo: ESTILO[k.estilo] || '', llevar: k.llevar || 0,
    // their wines: the ones they came back to (two visits or more)
    suyos: lista((k.vinos || []).filter(([, v]) => v >= 2).map(([n, v], i) => `${n} (${v}${i ? '' : ' visitas'})`)) };
  if (u) out.ultima = { cuando: u.fecha === ultimaVisita ? `La última vez, el ${diaMes(u.fecha, true)}` : `El ${diaMes(u.fecha, true)}`, total: pesos(u.total), personas: u.personas,
    vinos: (u.vinos || []).map(([n, c, b, l]) => `${n}, ${unidades(c, b, l)}`).join('; '), nombres: (u.vinos || []).map(([n]) => n), platos: lista(u.platos || []), exp: lista(u.exp || []) };
  return out;
}
// What a person has to do now about a booking that is late or unconfirmed, in the notice wording of UX.md section 6: the
// action is named, nothing repeats the card. One rule per reason, the most pressing first.
const urgeDe = (r) => {
  // a day already served: the booking is still open in OpenTable (today's wording, "abiertas" in public/reservas.js)
  // a day already served: OpenTable still holds it open. With an arrival on record it came; with none, nobody knows
  if (r.st.c === 'sincerrar') return r.st.d ? { por: 'Llegó y sigue abierta en OpenTable.', hacer: 'Márcala como atendida.', acc: [['externo', 'Abrir en OpenTable', 1]] }
    : { por: 'Sigue abierta en OpenTable y nadie marcó su llegada.', hacer: 'Márcala como atendida o como que no llegó.', acc: [['externo', 'Abrir en OpenTable', 1]] };
  if (r.st.c !== 'tarde' && r.st.c !== 'sinconf') return null;
  // booked today and not yet late: they have just said they are coming, nobody needs to ask them again
  if (r.st.c === 'sinconf' && r.o && r.o.creada && r.o.creada.slice(0, 10) === DIA) return null;
  const confirmar = [['chat', 'Confirmar', 1], ['tel', 'Llamar']], abrir = [['externo', 'Abrir en OpenTable']];
  // OpenTable does not tell Pulso when a table is seated, and Parrot is read every 15 minutes: look before calling
  if (r.st.c === 'tarde') return { por: `Su hora pasó hace ${dura(AHORA - r.t)}. OpenTable no avisa al sentar una mesa y Parrot no muestra una cuenta suya.`, hacer: r.tel ? 'Revisa en OpenTable si ya está sentada. Si no, llámale.' : 'Revisa en OpenTable si ya está sentada.', acc: r.tel ? [['externo', 'Abrir en OpenTable', 1], ['tel', 'Llamar']] : abrir };
  if (!r.tel) return { extra: 'Sin teléfono', por: r.correo ? 'No hay teléfono para confirmarla.' : 'No hay teléfono ni correo para confirmarla.', hacer: r.correo ? 'Pídeselo por correo y captúralo en OpenTable.' : 'Consigue su número y captúralo en OpenTable.', acc: abrir };
  if (r.faltas) { const veces = r.faltas === 1 ? 'una vez' : `${r.faltas} veces`; return { extra: `No llegó ${veces}`, por: `No llegó ${veces} antes y esta no está confirmada.`, hacer: 'Confirma que sí viene.', acc: confirmar }; }
  return { acc: confirmar }; };
// What to know before the guest sits down: an allergy or a diet first, in red and in plain words; the occasion OpenTable
// tagged; the guest's request in their own words, with the icon of what it is about (today's rules, pideDe); the visit
// note. Every request and note shows, whatever its words.
const esCumple = (r) => /cumplea|birthday/i.test(r.ocasion);
const senales = (r) => { const s = [], de = pideDe(r.pide), cumple = esCumple(r);
  if (de && de[0] === 'alergia') s.push({ k: 'alergia', i: 'alergia', t: r.pide, mal: true });
  if (r.ocasion) s.push({ k: cumple ? 'cumple' : 'aniv', i: cumple ? 'pastel' : /aniversario|anniversary/i.test(r.ocasion) ? 'corazon' : 'chispa', t: r.ocasion + (cumple && r.nota ? `. ${punto(r.nota)}` : '') });
  if (r.pide && !(de && de[0] === 'alergia')) s.push({ k: de ? de[0] : 'pide', i: de ? de[1] : 'chat', t: `“${r.pide}”` });
  if (r.nota && !cumple) s.push({ k: 'nota', i: r.personas >= 6 ? 'grupo' : 'info', t: punto(r.nota) });
  if (r.porPagar) s.push({ k: 'pago', i: 'pesos', t: 'Pendiente de pago' });
  return s; };
export const reservas = R.map((r) => ({ ...r, ...detalle(r), urge: urgeDe(r), senales: senales(r),
  canal: r.origen === 'phone' ? 'Por teléfono' : 'En línea', apellido: r.o && r.o.sinNombre ? r.nombre : r.nombre.split(' ').slice(-1)[0] }));
export const vivas = reservas.filter((r) => r.estado !== 'cancelled' && r.estado !== 'no_show').sort((a, b) => a.t - b.t);
export const de = (nombre) => reservas.find((r) => r.nombre === nombre);
// To resolve: today, among those still to arrive; on another day, whatever asks for something (unconfirmed ahead, never closed behind).
export const pendientes = vivas.filter((r) => !r.aqui), urgentes = (MODO === 'hoy' ? pendientes : vivas).filter((r) => r.urge), tranquilas = pendientes.filter((r) => !r.urge);
/** The booking open in the card: the one asked for by its confirmation number; else the first to resolve, the next to
 *  arrive, the first of the day; null on a day without bookings. */
const porId = (id) => (id ? reservas.find((r) => r.id === id) : null);
export const elegida = porId(SELECCION) || urgentes[0] || pendientes[0] || vivas[0] || null;
export const elegidaTel = porId(SELECCION_TEL) || elegida;
export const enMesa = vivas.filter((r) => r.enSitio), atendidas = vivas.filter((r) => r.st.c === 'atendida');
export const personas = (rs) => rs.reduce((s, r) => s + r.personas, 0);
export const sinReservaEnMesa = walkins.filter((w) => !w.salio);

// The day in three parts, for the progress bar: here already, booked and still to come, walk-ins a normal Saturday still brings.
export const avance = { llegaron: hoy.llegaron, porLlegar: hoy.porLlegar, sinReserva: hoy.sinReserva - hoy.llegaronWalk, total: hoy.esperadas };
// Booked covers by hour, for the brief.
const horaDe = (r) => Math.floor(r.t / 60), desdeH = Math.min(11, ...vivas.map(horaDe)), hastaH = Math.max(17, ...vivas.map(horaDe));
const horasDe = (lista) => Array.from({ length: hastaH - desdeH + 1 }, (_, i) => desdeH + i).map((h) => { const rs = lista.filter((r) => Math.floor(r.t / 60) === h); return { h, p: personas(rs), n: rs.length }; });
export const porHora = horasDe(vivas);
// the restaurant (picnics included) apart from tours and tastings, each by hour (Eric, 27 Dec 2026: "A picnic is restaurant";
// "just call it restaurant"): it is the restaurant's load that matters, the tours run on the guides
export const esTour = (r) => r.tipo === 'visita' || r.tipo === 'cata';
export const porHoraRest = horasDe(vivas.filter((r) => !esTour(r))), porHoraTour = horasDe(vivas.filter(esTour));
export const otrosDias = [
  { cuando: 'Mañana', txt: '2 reservaciones del domingo siguen sin confirmar. Escríbeles hoy.' },
  { cuando: 'Más adelante', txt: '<b>3 grupos sin teléfono</b> y sin confirmar, 37 personas: Grupo Ficticio (25 dic, 10), Empresa Inventada (30 dic, 8) y Huésped sin nombre (6 ene, 19). Consigue los números con tiempo.' },
  { cuando: 'Días pasados', txt: '14 reservaciones siguen abiertas en OpenTable. Márcalas como atendidas o como que no llegaron.' },
];

// Tables by the hour: one row per table, a block per party (what happened if OpenTable has it, else the booked time
// plus the usual stay for its kind).
const min = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
const ESTANCIA = { restaurante: 120, visita: 90, cata: 90, picnic: 180 };
const ORDEN = MESAS;
const hhmm = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
// Until when a party holds its table: the time it left; else its arrival plus the usual stay. A party that is here and
// was never marked as gone keeps the table past that (pasada): nobody has freed it, so the page does not call it free.
const hasta = (a, usual, sale, aqui) => { const b = sale != null ? Math.max(sale, a) : a + usual; return sale == null && aqui && b <= AHORA ? { b: AHORA + 1, pasada: true } : { b }; };
const tabla = ORDEN.map((mesa) => { const bloques = [];
  for (const r of vivas) if (String(r.mesa || '').split('+').includes(mesa)) { const a = r.sentado ? min(r.sentado) : r.t; bloques.push({ a, ...hasta(a, ESTANCIA[r.tipo], r.salio ? min(r.salio) : null, r.enSitio), r }); }
  for (const w of walkins) if (String(w.mesa || '').split('+').includes(mesa)) bloques.push({ a: w.t, ...hasta(w.t, w.fin - w.t, w.salio ? w.fin : null, !w.salio), walk: w });
  return { mesa, bloques: bloques.sort((x, y) => x.a - y.a) }; });
// Free now: a real table (REC are the tour's slots) nobody holds at this minute, seated or booked for a time already come;
// with the time its next party is due, null when nothing else is booked on it today.
export const LIBRES = tabla.filter((f) => !/^REC/.test(f.mesa) && !f.bloques.some((b) => b.a <= AHORA && b.b > AHORA)).map((f) => { const sig = f.bloques.find((b) => b.a > AHORA); return [f.mesa, sig ? hhmm(sig.a) : null]; });
export const mesas = tabla.map((f) => ({ ...f, libre: (LIBRES.find((x) => x[0] === f.mesa) || [])[1] }));

// Parties at a table right now, by when the table should free up (arrival plus the usual stay for its kind: an estimate).
export const ocupadas = (() => { const vistos = new Set(), out = [];
  for (const f of mesas) { const b = f.bloques.find((x) => x.a <= AHORA && x.b > AHORA && (x.walk ? !x.walk.salio : x.r.enSitio)); if (!b) continue;
    const clave = b.r ? b.r.id || b.r.nombre : `w-${b.walk.mesa}-${b.walk.hora}`; if (vistos.has(clave)) continue; vistos.add(clave);
    const sig = f.bloques.find((n) => n !== b && n.a > AHORA && n.r);
    const fin = Math.max(Math.round(b.b / 5) * 5, AHORA);
    out.push({ mesa: b.r ? b.r.mesa : b.walk.mesa, quien: b.r ? b.r.nombre : 'Sin reservación', tipo: b.r ? b.r.tipo : null, personas: b.r ? b.r.personas : b.walk.personas, desde: hhmm(b.a), hasta: hhmm(fin), falta: fin - AHORA, pasada: !!b.pasada, lleva: AHORA - b.a, sig: sig ? `${sig.r.apellido}, ${sig.r.hora}` : '' }); }
  return out.sort((x, y) => x.falta - y.falta); })();

// The days around today (Wednesday to Sunday; closed Monday and Tuesday). Past days are what happened; from today on,
// booked people plus the people who usually still come without having booked yet (sinRes, an estimate: the usual
// walk-ins of that weekday and, when the data counts them, the people who usually book late; tardias says how many of
// sinRes those are). normalN: how many of that weekday the usual day is averaged over. The facts come with the day's data (SEMANAS in
// datos-sabado.mjs); the words are said here, so no week is typed into a template.
const rangoF = (a, b) => { const out = []; for (let f = a; f <= b; f = masDias(f, 1)) out.push(f); return out; };
const HOYF = HOY0 || DIA, lunesDe = (f) => masDias(f, -((fecha(f).w + 6) % 7)), Nombre = (w) => SEM[w][0].toUpperCase() + SEM[w].slice(1);
/** "del 16 al 20 de diciembre", "del 30 de diciembre al 3 de enero". */
/** The same range, short, for the big title of Semana: "23 dic al 3 ene", "7 al 13 dic" (Eric, 16 Dec: it fits the phone). */
export const rangoCorto = (a, b) => { const x = fecha(a), y = fecha(b); return x.m === y.m ? `${x.d} al ${y.d} ${MES_C[y.m - 1]}` : `${x.d} ${MES_C[x.m - 1]} al ${y.d} ${MES_C[y.m - 1]}`; };
export const rangoDe = (a, b) => { const x = fecha(a), y = fecha(b); return x.m === y.m ? `del ${x.d} al ${y.d} de ${MES[y.m - 1]}` : `del ${x.d} de ${MES[x.m - 1]} al ${y.d} de ${MES[y.m - 1]}`; };
const unDia = (x) => { const p = fecha(x.fecha), pasado = x.fecha < HOYF, fest = FESTIVOS[x.fecha.slice(5)] || '';
  const mal = x.sinConf ? `${x.sinConf} sin confirmar` : x.grupos && x.grupos.length ? (x.grupos.length === 1 ? `Un grupo de ${x.grupos[0]} sin teléfono` : `${x.grupos.length} grupos sin teléfono`) : '';
  const faltaron = x.noLlegaron ? (x.noLlegaron === 1 ? 'Una reservación no llegó' : `${x.noLlegaron} reservaciones no llegaron`) : '';
  const grandes = x.grandes ? (x.grandes === 1 ? 'Una mesa de 6 o más' : `${x.grandes} mesas de 6 o más`) : '';
  const nota = pasado ? faltaron || fest : fest || grandes;
  return { ...x, d: Nombre(p.w), n: p.d, ...(x.fecha === HOYF ? { hoy: true } : {}), pasado, ...(mal ? { mal } : {}), ...(nota ? { nota } : {}), total: (x.res || 0) + (x.walk || 0) + (x.falta || 0) + (x.sinRes || 0) }; };
export const semanas = (SEMANAS || []).filter((dias) => dias.length).map((dias0) => { const dias = dias0.map(unDia), lun = lunesDe(dias[0].fecha), esta = lunesDe(HOYF);
  const k = lun === esta ? 'esta' : lun === masDias(esta, 7) ? 'viene' : lun === masDias(esta, -7) ? 'pasada' : 'otra', rango = rangoDe(dias[0].fecha, dias[dias.length - 1].fecha);
  // a usual week only when every one of its days has a usual day to add up
  const conNormal = dias.every((x) => x.normal > 0);
  return { k, titulo: { esta: 'Esta semana', viene: 'La semana que viene', pasada: 'La semana pasada', otra: `Semana ${rango}` }[k], rango, conRango: k !== 'otra', dias,
    total: dias.reduce((a, x) => a + x.total, 0), normal: conNormal ? dias.reduce((a, x) => a + x.normal, 0) : NaN, conNormal }; });
// What is waiting on other days: the destination of the "pendientes de otros días" row. A row is [who, what, the button,
// the booking's number, its date].
const PD = PENDIENTES || {}, filaDe = (r) => `${r.hora ? `${r.hora}, ` : ''}${cuantos(r.personas, 'persona', 'personas')}${r.mesa ? `, ${r.mesa}` : ''}`;
export const pendientesDias = [
  ...(PD.manana && PD.manana.filas.length ? [{ k: 'manana', cuando: `Mañana, ${SEM[fecha(PD.manana.fecha).w]} ${fecha(PD.manana.fecha).d}`, n: PD.manana.filas.length, que: 'Sin confirmar',
    filas: PD.manana.filas.map((r) => [r.nombre, filaDe(r), r.tel ? 'Confirmar' : 'Abrir', r.id, PD.manana.fecha]) }] : []),
  ...(PD.grupos && PD.grupos.length ? [{ k: 'grupos', cuando: 'Más adelante', n: PD.grupos.length, que: PD.grupos.length === 1 ? 'Grupo sin teléfono y sin confirmar' : 'Grupos sin teléfono y sin confirmar',
    filas: PD.grupos.map((g) => { const p = fecha(g.fecha); return [g.nombre, `${SEM_C[p.w]} ${p.d} ${MES_C[p.m - 1]}, ${cuantos(g.personas, 'persona', 'personas')}`, 'Abrir', g.id, g.fecha]; }) }] : []),
];
// Bookings of days already served that nobody closed in OpenTable: { n, fecha of the first such day }, or null.
export const abiertasDias = PD.abiertas && PD.abiertas.n ? PD.abiertas : null;
export const nPendientesDias = pendientesDias.length + (abiertasDias ? 1 : 0);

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
// People arriving per hour on a usual day of each weekday, how people come and how far ahead they book: from the month's
// data (MES in datos-sabado.mjs). Empty without it.
const M0 = MES0 || null, pct = (n, t) => (t ? Math.round((n / t) * 100) : 0);
export const llegadas = M0 && M0.llegadas ? { horas: M0.llegadas.horas, semanas: M0.llegadas.semanas, dias: M0.llegadas.dias.map(([w, xs]) => [Nombre(w), xs]) } : { horas: [], semanas: 0, dias: [] };
const CL = (M0 && M0.comoLlegan) || null, AN = (M0 && M0.anticipacion) || null, anTot = AN ? AN.mismo + AN.de1a3 + AN.de4a14 + AN.mas14 : 0;
export const comoReservan = CL ? [['Sin reservación', CL.sinReserva], ['En línea', CL.enLinea], ['Por teléfono o en persona', CL.telefono]] : [];
export const anticipacion = AN ? [['El mismo día', pct(AN.mismo, anTot)], ['De 1 a 3 días antes', pct(AN.de1a3, anTot)], ['De 4 a 14 días antes', pct(AN.de4a14, anTot)], ['Más de 14 días antes', pct(AN.mas14, anTot)]] : [];
export const ventanas = { llegan: CL ? CL.dias : 0, anticipacion: AN ? AN.dias : 0 };

// The month of the Meses page, from its facts: the weeks that touch it, its own totals, each weekday so far, the year and
// the weeks ahead. null without the month's data.
const sumaDe = (xs, f) => xs.reduce((a, x) => a + (f(x) || 0), 0), mesDe = (f) => f.slice(0, 7);
/** "23 al 27 dic", "30 dic al 3 ene". */
const cortoDe = (a, b) => { const x = fecha(a), y = fecha(b); return x.m === y.m ? `${x.d} al ${y.d} ${MES_C[y.m - 1]}` : `${x.d} ${MES_C[x.m - 1]} al ${y.d} ${MES_C[y.m - 1]}`; };
// the date a week is known by, the bigger one first; any day from its Monday to its Sunday counts
const NOMBRADAS = ['12-25', '01-01', '12-31', '12-24'];
const nombreDe = (f) => { const fs = rangoF(lunesDe(f), masDias(lunesDe(f), 6)).map((x) => x.slice(5)), k = NOMBRADAS.find((n) => fs.includes(n)) || fs.find((n) => FESTIVOS[n]); return k ? FESTIVOS[k] : ''; };
export const elMes = M0 ? (() => { const mm = M0.mes, [anio, nm] = mm.split('-').map(Number), enMes = (x) => mesDe(x.fecha) === mm, esteMes = mesDe(HOYF) === mm;
  // a served day nobody counted adds nothing and is compared with nothing
  const contado = (x) => !(x.pasado && x.sinConteo);
  // a row per week with a day of service in the month
  const semanas = M0.semanas.filter((w) => w.some(enMes)).map((w0, i) => { const w = w0.map(unDia), a = w[0], b = w[w.length - 1], yb = fecha(b.fecha), ok = w.filter(contado), sin = w.length - ok.length, conNormal = ok.length > 0 && ok.every((x) => x.normal > 0);
    // served so far: the days already past and, today, who is here already
    const hecho = sumaDe(ok, (x) => (x.pasado || x.hoy ? (x.res || 0) + (x.walk || 0) : 0)), total = sumaDe(ok, (x) => x.total), hoyD = w.find((x) => x.hoy), grupos = w.flatMap((x) => (x.pasado ? [] : x.grupos || []));
    const ojo = hoyD && hoyD.sinConf ? `${hoyD.sinConf} sin confirmar hoy` : grupos.length === 1 ? 'Un grupo sin teléfono' : grupos.length ? `${grupos.length} grupos sin teléfono` : '';
    const nota = sin ? (ok.length ? `${cuantos(sin, 'día', 'días')} sin conteo` : 'Sin conteo de personas') : M0.notas && a.fecha in M0.notas ? M0.notas[a.fecha] : nombreDe(a.fecha);
    return { i, dias: w, desde: a.fecha, hasta: b.fecha, rot: `${a.n} al ${b.n}${mesDe(b.fecha) !== mesDe(a.fecha) ? ` de ${MES_C[yb.m - 1]}` : ''}`, hecho, falta: total - hecho, total, conNormal, normal: conNormal ? sumaDe(ok, (x) => x.normal) : 0,
      reservadas: sumaDe(w, (x) => (x.res || 0) + (x.falta || 0)), esta: lunesDe(a.fecha) === lunesDe(HOYF), pasada: w.every((x) => x.pasado), completa: sin === 0, sinDatos: ok.length === 0, nota, ojo }; });
  const delMes = semanas.flatMap((s) => s.dias).filter(enMes), ok = delMes.filter(contado), pasados = ok.filter((x) => x.pasado), conNormal = ok.length > 0 && ok.every((x) => x.normal > 0);
  const tot = { dias: delMes.length, van: delMes.filter((x) => x.pasado).length, sinConteo: delMes.length - ok.length, hecho: sumaDe(pasados, (x) => x.total), conReserva: sumaDe(pasados, (x) => x.res), cierre: sumaDe(ok, (x) => x.total),
    reservadas: sumaDe(delMes, (x) => (x.res || 0) + (x.falta || 0)), conNormal, normal: conNormal ? sumaDe(ok, (x) => x.normal) : 0, pasado: delMes.length > 0 && delMes.every((x) => x.pasado), futuro: !esteMes && !delMes.some((x) => x.pasado) };
  // each weekday of the month so far against its usual day, in the order of the week
  const dias = [1, 2, 3, 4, 5, 6, 0].map((w) => { const xs = pasados.filter((x) => fecha(x.fecha).w === w), n = xs.find((x) => x.normal > 0);
    return xs.length ? { d: Nombre(w), w, v: Math.round(sumaDe(xs, (x) => x.total) / xs.length), normal: n ? n.normal : 0, n: xs.length } : null; }).filter(Boolean);
  // twelve months. With everyone counted, the month in course is what its days add up to. With restaurant guests it is
  // what is counted so far, and what is still expected of the month in the share the restaurant has had of it so far.
  const A = M0.anio || { base: 'todos', meses: [] }, ult = A.meses.length - 1;
  const anioM = A.meses.map(([f, p, antes], i) => { const [y, m] = f.split('-').map(Number), todos = A.base === 'todos' && f === mm && (esteMes || tot.futuro), enCurso = !todos && i === ult && f === mm && esteMes && p != null && tot.hecho > 0;
    return { f, y, m, eje: MES_C[m - 1], a: todos ? tot.hecho : p == null ? 0 : p, b: todos ? tot.cierre - tot.hecho : enCurso ? Math.round((tot.cierre - tot.hecho) * Math.min(1, p / tot.hecho)) : 0, ref: antes || 0, sin: !todos && p == null, hoy: i === ult, enCurso: i !== ult && f === mesDe(HOYF) }; });
  // the weeks ahead: each beside what was booked a year ago at this point or, while that is not known, what is usually booked by now
  const R0 = M0.ritmo || [], ritmoRef = R0.some((x) => x.antes != null) ? 'anio' : R0.some((x) => x.usual != null) ? 'usual' : '';
  const ritmo = R0.map((x) => { const nombre = nombreDe(x.desde), ref = ritmoRef === 'anio' ? x.antes : ritmoRef === 'usual' ? x.usual : null; return { ...x, s: cortoDe(x.desde, x.hasta), nombre, nota: x.nota || nombre, ref: ref == null ? null : ref }; });
  return { mes: mm, anio, nm, nombre: MES[nm - 1], esteMes, semanas, tot, dias, base: A.base, anioM, antes: (A.meses[ult] || [])[2] || null, contra: M0.contraAnio || null, ritmo, ritmoRef, reservas: M0.reservas || null,
    // how many of each weekday a usual day is averaged over, while that is fewer than the three months it is meant to cover
    normalN: Math.max(0, ...semanas.flatMap((s) => s.dias.map((x) => x.normalN || 0))) }; })() : null;
