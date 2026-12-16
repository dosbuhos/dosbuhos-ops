// What the Meses page says in words, from the month's numbers (elMes in u/r-datos.mjs). Rules, so no month is typed
// into a template: the approved frames are these rules on the sample. A sentence with nothing to say is left out.
import { elMes, llegadas, ventanas } from './r-datos.mjs';
import { MES, cuantos } from '../src/dia.mjs';

const pc = (a, b) => Math.round(((a - b) / b) * 100), May = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t), mil = (n) => Number(n).toLocaleString('en-US');
const E = elMes, T = E ? E.tot : null;
const ORD = ['primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta'], NUM = ['', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'];
// no day of the month served yet: the page is about what is expected; nobody counted its served days: it has no figure
const porServir = !!E && T.van === 0, sinCuenta = !!E && T.van > 0 && T.sinConteo >= T.van;

/** "Diciembre de 2026", "Las semanas de diciembre". */
export const tituloMes = E ? `${May(E.nombre)} de ${E.anio}` : '', tituloSemanasMes = E ? `Las semanas de ${E.nombre}` : '';
/** "22 días de servicio en el mes. Van 13." */
export const lineaMes = E ? `${cuantos(T.dias, 'día', 'días')} de servicio en el mes.${E.esteMes && T.van ? ` Van ${T.van}.` : ''}` : '';
// The header's figure: who was served (a month in course or over), or who is expected (a month not begun).
const conReserva = !E || !T.hecho ? '' : T.conReserva ? `${cuantos(T.conReserva, 'llegó', 'llegaron')} con reservación, el ${Math.round((T.conReserva / T.hecho) * 100)}%.` : 'Nadie llegó con reservación.';
const sinConteo = E && T.sinConteo && !sinCuenta ? `${T.sinConteo === 1 ? 'Un día' : `${T.sinConteo} días`} sin conteo de personas.` : '';
export const heroeMes = !E ? null
  : porServir ? { n: mil(T.cierre), t: `personas esperadas en ${E.nombre}`, s: T.reservadas ? `${cuantos(T.reservadas, 'persona tiene', 'personas tienen')} reservación hasta hoy.` : 'Nadie tiene reservación todavía.' }
  : sinCuenta ? { n: '–', t: `sin conteo de personas en ${E.nombre}`, s: 'Parrot no tiene el conteo de esos días.' }
  : { n: mil(T.hecho), t: E.esteMes ? 'personas atendidas hasta ayer' : `personas atendidas en ${E.nombre}`, s: [conReserva, sinConteo].filter(Boolean).join(' ') };
// Beside it: the month against a usual one, against a year before, and its no-shows and cancellations.
// [label, figure, what it means]; the phone shows the first two, the first under its own label.
const vs = (a, b, mas, menos, igual) => { const p = pc(a, b); return p === 0 ? igual : `${Math.abs(p)}% ${p > 0 ? mas : menos}`; };
const R = E && E.reservas && E.reservas.total && !porServir ? E.reservas : null;
export const contraNormalMes = !E || !T.conNormal || sinCuenta ? null
  : porServir ? ['Un mes normal', mil(T.normal), `va ${vs(T.cierre, T.normal, 'arriba', 'abajo', 'igual')}`, 'Un mes normal', `va ${vs(T.cierre, T.normal, 'arriba', 'abajo', 'igual')}`]
  : T.pasado ? ['Un mes normal', mil(T.normal), `quedó ${vs(T.hecho, T.normal, 'arriba', 'abajo', 'igual')}`, 'Un mes normal', `quedó ${vs(T.hecho, T.normal, 'arriba', 'abajo', 'igual')}`]
  : ['Al cierre, contra lo normal', mil(T.cierre), vs(T.cierre, T.normal, 'arriba', 'abajo', 'igual'), 'Esperadas al cierre', vs(T.cierre, T.normal, 'arriba de lo normal', 'abajo de lo normal', 'igual que lo normal')];
const hace1 = E ? `${May(E.nombre)} de ${E.anio - 1}` : '';
// with everyone counted, the whole month beside the same month a year before; with restaurant guests, its served days
// beside the same weekdays a year before
export const contraAnioMes = !E || porServir ? null
  : E.base === 'restaurante' ? (E.contra && E.contra.antes > 0 ? ['Restaurante, hace un año', mil(E.contra.antes), `${T.pasado ? 'quedó' : 'vamos'} ${vs(E.contra.este, E.contra.antes, 'arriba', 'abajo', 'igual')}`] : null)
  : E.antes ? [hace1, mil(E.antes), T.pasado ? `quedó ${vs(T.hecho, E.antes, 'arriba', 'abajo', 'igual')}` : `vamos ${vs(T.cierre, E.antes, 'arriba', 'abajo', 'igual')}`] : null;
export const marchaMes = E ? [contraNormalMes && contraNormalMes.slice(0, 3), contraAnioMes, R ? ['No llegaron', `${Math.round((R.noLlegaron / R.total) * 100)}%`, `${R.noLlegaron} de ${R.total}`] : null,
  R ? ['Cancelaron', R.canceladas, R.canceladas === 1 ? 'reservación' : 'reservaciones'] : null].filter(Boolean) : [];
/** Under "Con cuánta anticipación": "Este mes no llegaron 11 de 118 reservaciones (9%) y se cancelaron 19." */
export const reservasMesTxt = R ? `${E.esteMes ? 'Este mes' : `En ${E.nombre}`} ${R.noLlegaron === 1 ? 'no llegó' : 'no llegaron'} ${R.noLlegaron} de ${cuantos(R.total, 'reservación', 'reservaciones')} (${Math.round((R.noLlegaron / R.total) * 100)}%) y ${R.canceladas === 1 ? 'se canceló' : 'se cancelaron'} ${R.canceladas}.` : '';

// ---- the year in the header ----
const AM = E ? E.anioM : [], unAnio = AM.length > 0 && AM.every((x) => x.y === AM[0].y), conRef = AM.filter((x) => x.ref), sinConteoM = AM.filter((x) => x.sin && !x.hoy);
const tramoM = (xs) => (xs.length === 1 ? `en ${MES[xs[0].m - 1]}` : `de ${MES[xs[0].m - 1]} a ${MES[xs[xs.length - 1].m - 1]}`);
// months in a row, one after the other
const seguidos = (xs) => xs.every((x, i) => !i || x.y * 12 + x.m === xs[i - 1].y * 12 + xs[i - 1].m + 1);
export const anioTitulo = E && E.base === 'restaurante' ? 'Personas en el restaurante, doce meses' : 'Personas atendidas, doce meses';
export const anioRef = conRef.length ? (unAnio ? `El mismo mes de ${AM[0].y - 1}` : 'El mismo mes un año antes') : '';
export const anioAria = !E || !AM.length ? '' : `${E.base === 'restaurante' ? 'Personas en el restaurante' : 'Personas atendidas'} por mes${unAnio ? ` en ${AM[0].y}` : `, de ${MES[AM[0].m - 1]} de ${AM[0].y} a ${MES[AM[AM.length - 1].m - 1]} de ${AM[AM.length - 1].y}`}${conRef.length ? `, con ${unAnio ? `el mismo mes de ${AM[0].y - 1}` : 'el mismo mes un año antes'}${conRef.length < AM.length ? ` ${tramoM(conRef)}` : ''}` : ''}`;
/** Whether the month in course shows what is still expected of it. */
export const anioConFalta = AM.some((x) => x.b > 0);
/** What a usual day is the average of: "el promedio de los últimos tres meses", or of the weeks there are so far. */
export const normalEs = E && E.normalN > 0 && E.normalN < 13 ? `el promedio de las últimas ${NUM[E.normalN] || E.normalN} semanas` : 'el promedio de los últimos tres meses';
const enCurso = AM.find((x) => x.enCurso && !x.sin);
/** The footers' middle sentences: which months of the year before exist, which months have no count, a month among
 *  the twelve that is not over, and what the comparison with a year ago is made of when it is not the whole month. */
export const anioNotas = !E ? [] : [conRef.length && conRef.length < AM.length && unAnio ? `De ${AM[0].y - 1} hay personas por mes desde ${MES[conRef[0].m - 1]}.` : '',
  !sinConteoM.length ? '' : seguidos(sinConteoM) ? `${May(tramoM(sinConteoM))} de ${sinConteoM[sinConteoM.length - 1].y} no hay conteo de personas.` : `De ${cuantos(sinConteoM.length, 'mes', 'meses')} de estos doce no hay conteo de personas.`,
  enCurso ? `${May(MES[enCurso.m - 1])} va en curso: está contado hasta ayer.` : '',
  E.base === 'restaurante' && contraAnioMes ? 'Contra hace un año se comparan las personas del restaurante, cada día con el mismo día de la semana de entonces.' : ''].filter(Boolean);

// ---- the three sentences of the page ----
// a week by its name: "Navidad", "la de Fin de año"; a name that is a day reads as the week of that day
const deNota = (n) => (/^Día /.test(n) ? `del ${n}` : /^Noche /.test(n) ? `de la ${n}` : `de ${n}`);
const nombreS = (nota, rot, primera) => (nota ? (primera ? (/^(Día|Noche) /.test(nota) ? `La semana ${deNota(nota)}` : nota) : `la ${deNota(nota)}`) : primera ? `La semana del ${rot}` : `la del ${rot}`);
export const diceSemanasMes = (() => { if (!E) return '';
  const hechas = E.semanas.filter((w) => w.pasada && w.completa && w.conNormal).map((w) => ({ w, p: pc(w.total, w.normal) })).filter((x) => x.p <= -10).sort((a, b) => a.p - b.p)[0];
  const floja = hechas ? `La ${ORD[hechas.w.i] || 'última'} semana fue la floja.` : '';
  // a week ahead is named when what is expected of it is a twentieth or more away from a usual one, under or over
  const lejos = E.semanas.filter((w) => !w.pasada && !w.esta && w.conNormal).map((w) => ({ w, p: pc(w.total, w.normal) })).filter((x) => Math.abs(x.p) >= 5), lado = (p) => (p < 0 ? 'abajo' : 'arriba');
  const vienen = lejos.length ? `${nombreS(lejos[0].w.nota, lejos[0].w.rot, true)} va ${Math.abs(lejos[0].p)}% ${lado(lejos[0].p)} de una semana normal${lejos.slice(1).map((x, j, r) => `${j === r.length - 1 ? ' y ' : ', '}${nombreS(x.w.nota, x.w.rot, false)}, ${Math.abs(x.p)}%${lado(x.p) === lado(lejos[0].p) ? '' : ` ${lado(x.p)}`}`).join('')}.` : '';
  return [floja, vienen].filter(Boolean).join(' '); })();
/** What the tick on each week ahead is: 'anio' (booked a year ago at this point), 'usual' (usually booked by now), ''. */
export const ritmoRef = E ? E.ritmoRef : '';
export const ritmoLeyenda = ritmoRef === 'anio' ? 'Las que había hace un año, a estas alturas' : ritmoRef === 'usual' ? 'Las que suele haber a estas alturas' : '';
/** Beside a week's figure: " y 96 hace un año", " y 52 lo usual". */
export const ritmoJunto = (x) => (x.ref == null ? '' : ritmoRef === 'anio' ? ` y ${x.ref} hace un año` : ` y ${x.ref} lo usual`);
export const diceVieneMes = (() => { if (!E || !E.ritmo.length) return '';
  const [a, b] = E.ritmo, contra = ritmoRef === 'anio' ? 'de como iba hace un año' : 'de lo que suele haber reservado a estas alturas';
  let paso = '';
  if (a && a.ref > 0) { const p = pc(a.res, a.ref); paso = `${nombreS(a.nombre, a.s, true)} va ${p === 0 ? (ritmoRef === 'anio' ? 'igual que hace un año' : 'como suele ir a estas alturas') : `${Math.abs(p)}% ${p < 0 ? 'atrás' : 'adelante'} ${contra}`}`;
    if (b && b.ref > 0) { const q = pc(b.res, b.ref); paso += `; ${b.nombre || nombreS('', b.s, false)} va ${q > 0 ? 'adelante' : q < 0 ? 'atrás' : 'igual'}`; } paso += '.'; }
  const cuando = (x) => { const dd = Number(x.desde.slice(8)); return `${dd <= 10 ? 'principios' : dd <= 20 ? 'mediados' : 'fines'} de ${MES[Number(x.desde.slice(5, 7)) - 1]}`; };
  let lejos = '';
  if (ritmoRef === 'usual') {                                  // further on: said only when less is booked than usually is by now
    const xs = E.ritmo.slice(2), res = xs.reduce((s, x) => s + x.res, 0), ref = xs.reduce((s, x) => s + (x.ref || 0), 0);
    if (xs.length >= 2 && ref >= 10 && res <= 0.8 * ref) lejos = `De ${cuando(xs[0])} en adelante hay ${Math.abs(pc(res, ref))}% menos reservado de lo usual: buen momento para una campaña.`;
  } else {                                                     // from which week on almost nothing is booked
    const i = E.ritmo.findIndex((x, k) => k >= 1 && E.ritmo.slice(k).every((y) => y.res < 10)), x = i >= 0 && E.ritmo.length - i >= 2 ? E.ritmo[i] : null;
    if (x) lejos = `De ${cuando(x)} en adelante casi no hay reservaciones: buen momento para una campaña.`;
  }
  return [paso, lejos].filter(Boolean).join(' '); })();
export const diceDiasMes = (() => { if (!E) return ''; const xs = E.dias.filter((x) => x.normal > 0); if (!xs.length) return '';
  const pesa = xs.reduce((a, x) => (x.normal > a.normal ? x : a)), bajos = xs.filter((x) => x.v < x.normal * 0.9), masBajo = bajos.slice().sort((a, b) => a.v / a.normal - b.v / b.normal)[0], fue = T.pasado;
  // the day that carries the month, and the one under its usual: itself, or else the one furthest under
  const abajo = !masBajo ? '' : bajos.includes(pesa) ? (bajos.length === 1 ? (fue ? ' y fue el que quedó abajo' : ' y es el que va abajo') : fue ? ' y quedó abajo' : ' y va abajo')
    : `; el ${masBajo.d.toLowerCase()} ${fue ? 'fue el que quedó' : 'es el que va'}${bajos.length === 1 ? '' : ' más'} abajo`;
  return `El ${pesa.d.toLowerCase()} es el día que más pesa${abajo}.`; })();
/** "A las 11:00 llega la cuarta parte de la gente que llega a las 14:00, y a las 12:00, la mitad. Ahí cabe una promoción de mediodía." */
export const diceHorasMes = (() => { const H = llegadas.horas, por = H.map((h, i) => llegadas.dias.reduce((s, [, xs]) => s + (xs[i] || 0), 0)), max = Math.max(0, ...por), ip = por.indexOf(max);
  const parte = (r) => (r < 0.15 ? 'casi nadie' : r < 0.29 ? 'la cuarta parte' : r < 0.4 ? 'la tercera parte' : r <= 0.6 ? 'la mitad' : '');
  const i11 = H.indexOf(11), i12 = H.indexOf(12); if (!max || i11 < 0 || i12 < 0 || ip <= i12) return '';
  const a = parte(por[i11] / max), b = parte(por[i12] / max); if (!a || !b) return '';
  const de = `de la gente que llega a las ${H[ip]}:00`;
  return a === 'casi nadie' ? `A las 11:00 no llega casi nadie, y a las 12:00, ${b === 'casi nadie' ? 'tampoco' : `${b} ${de}`}. Ahí cabe una promoción de mediodía.` : `A las 11:00 llega ${a} ${de}, y a las 12:00, ${b}. Ahí cabe una promoción de mediodía.`; })();
/** "Promedio de las últimas ocho semanas, con y sin reservación." and the two windows. */
export const horasPie = `Personas que llegan en esa hora en un día usual. ${llegadas.semanas > 1 ? `Promedio de las últimas ${NUM[llegadas.semanas] || llegadas.semanas} semanas` : 'Lo de la última semana'}, con y sin reservación.`;
export const ventanaLlegan = `Personas, últimos ${ventanas.llegan} días`, ventanaAnticipacion = `Reservaciones, últimos ${ventanas.anticipacion} días`;
/** What the page shows below the weeks: the weeks ahead (not on a month already over) and the weekdays (once a day is served). */
export const verVieneMes = !!E && !T.pasado && E.ritmo.length > 0, verDiasMes = !!E && E.dias.length > 0;
