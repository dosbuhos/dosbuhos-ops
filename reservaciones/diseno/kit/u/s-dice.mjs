// What the Semana page says in words, from the two weeks' numbers (u/r-datos.mjs). Rules, so no week is typed into a
// template: the approved frames are these rules on the sample; another pair of weeks, or a week with a figure missing,
// says what it has and leaves the rest out.
import { semanas, rangoDe, rangoCorto, pendientesDias, abiertasDias } from './r-datos.mjs';
import { fecha, masDias, cuantos, SEM } from '../src/dia.mjs';

const pc = (a, b) => Math.round(((a - b) / b) * 100), suma = (xs, k) => xs.reduce((a, x) => a + (x[k] || 0), 0), dw = (x) => SEM[fecha(x.fecha).w];
const May = (t) => t[0].toUpperCase() + t.slice(1);
/** "16 al 27 dic", "23 dic al 3 ene": from the first day of the first week to the last day of the second. */
export const tituloSemanas = semanas.length ? rangoCorto(semanas[0].dias[0].fecha, semanas[semanas.length - 1].dias.slice(-1)[0].fecha) : '';
/** The people the longest bar has to hold: 100, or the busiest day rounded up to the next 20. */
export const escalaSemanas = Math.max(100, Math.ceil(Math.max(0, ...semanas.flatMap((s) => s.dias.flatMap((x) => [x.total, x.normal || 0]))) / 20) * 20);
/** Whether the estimate of a day ahead counts the people who usually book late (the footnote says what it is made of). */
export const hayTardias = semanas.some((s) => s.dias.some((x) => x.tardias > 0));
// how many of each weekday a usual day is averaged over, while that is fewer than the three months it is meant to cover
const normalN = Math.max(0, ...semanas.flatMap((s) => s.dias.map((x) => x.normalN || 0))), NUM = ['', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'];
/** "en los últimos tres meses", or "en las últimas seis semanas" while there are no more. */
export const normalEnSemanas = normalN > 1 && normalN < 13 ? `en las últimas ${NUM[normalN]} semanas` : 'en los últimos tres meses';
/** Whether any day has a usual day to be measured against (the legend names it only then). */
export const hayNormalSemanas = semanas.some((s) => s.dias.some((x) => x.normal > 0));
/** "18% más que un día normal (34)", "igual que un día normal (34)"; nothing for a day with no usual day. */
export const contraNormal = (x) => (x.normal > 0 ? `${x.total === x.normal ? 'igual que' : `${Math.abs(pc(x.total, x.normal))}% ${x.total > x.normal ? 'más' : 'menos'} que`} un día normal (${x.normal})` : '');
const unas = (n) => (n === 1 ? 'una' : `unas ${n}`);
/** Under a day's bar: who came, who is still to come. */
export const diceDia = (x) => {
  if (x.pasado) return x.sinConteo ? `${x.res} con reservación. Parrot no tiene el conteo de ese día.` : `${x.res} con reservación y ${x.walk} sin reservación`;
  const sinRes = x.sinRes ? ` y ${unas(x.sinRes)} sin reservar` : '', ya = (x.res || 0) + (x.walk || 0) ? `Ya llegaron ${(x.res || 0) + (x.walk || 0)}. ` : '';
  // today with everyone booked already here, or a day ahead nobody has booked yet: said in words, never "0 con reservación"
  if (x.hoy) return x.falta ? `${ya}Faltan ${x.falta} con reservación${sinRes}.` : `${ya}Nadie más tiene reservación${x.sinRes ? `; se esperan ${unas(x.sinRes)} sin reservar` : ''}.`;
  return x.falta ? `${x.falta} con reservación${sinRes}` : `Nadie con reservación todavía${sinRes}`; };

// ---- the two figures of the dark header ----
const tramo = (xs) => (xs.length === 1 ? `El ${dw(xs[0])}` : `De ${dw(xs[0])} a ${dw(xs[xs.length - 1])}`);
const lejos = (s, flojo) => { const xs = s.dias.filter((x) => x.normal > 0).map((x) => ({ x, p: pc(x.total, x.normal) })).filter((d) => (flojo ? d.p <= -15 : d.p >= 15))
  .sort((a, b) => (flojo ? a.p - b.p : b.p - a.p)).slice(0, 2).map((d) => d.x).sort((a, b) => (a.fecha < b.fecha ? -1 : 1)).map((x) => `el ${dw(x)} ${x.n}`);
  if (!xs.length) return ''; const q = flojo ? 'flojo' : 'fuerte';
  return xs.length === 1 ? ` El día más ${q}: ${xs[0]}.` : ` Los días más ${q}s: ${xs[0]} y ${xs[1]}.`; };
function heroe(s) {
  const hecho = s.dias.filter((x) => x.pasado), queda = s.dias.filter((x) => !x.pasado), cuando = s.conRango ? s.titulo[0].toLowerCase() + s.titulo.slice(1) : s.rango;
  if (hecho.length && !queda.length) {                         // a week already served
    const p = s.conNormal ? pc(s.total, s.normal) : null, vs = p == null ? '' : p === 0 ? 'Igual que una semana normal.' : `${Math.abs(p)}% ${p > 0 ? 'más' : 'menos'} que una semana normal.`;
    const con = suma(s.dias, 'res') ? `${cuantos(suma(s.dias, 'res'), 'llegó', 'llegaron')} con reservación.` : 'Nadie llegó con reservación.';
    return { n: s.total, t: `personas atendidas ${cuando}`, tm: `atendidas ${cuando}`, s: [vs, con].filter(Boolean).join(' '), sm: vs || con }; }
  if (!hecho.length && s.k !== 'esta') {                       // a week ahead
    const p = s.conNormal ? pc(s.total, s.normal) : null, hasta = suma(s.dias, 'falta') ? `${cuantos(suma(s.dias, 'falta'), 'persona tiene', 'personas tienen')} reservación hasta hoy.` : 'Nadie tiene reservación todavía.';
    const va = p == null ? '' : p === 0 ? 'igual que una semana normal.' : `${Math.abs(p)}% ${p < 0 ? 'abajo' : 'arriba'} de una semana normal.`;
    return { n: s.total, t: `personas esperadas ${cuando}`, tm: `esperadas ${cuando}`, s: va ? `Va ${va}${p ? lejos(s, p < 0) : ''}` : hasta, sm: va ? May(va) : hasta }; }
  // the week that has today in it: what was served, then what is still expected
  const hT = suma(hecho, 'total'), hN = hecho.every((x) => x.normal > 0) ? suma(hecho, 'normal') : 0, p = hN ? pc(hT, hN) : null, falta = s.total - hT;
  const antes = hecho.length ? `${tramo(hecho)} se atendió a ${hT}${p == null ? '' : p === 0 ? ', igual que lo normal' : `, ${Math.abs(p)}% ${p > 0 ? 'más' : 'menos'} de lo normal`}.` : '';
  const hoy = queda.length && queda[0].hoy, ult = queda[queda.length - 1];
  const despues = !queda.length ? '' : hoy && queda.length === 1 ? `Hoy se esperan ${falta}.` : hoy && queda.length === 2 && queda[1].fecha === masDias(queda[0].fecha, 1) ? `Entre hoy y mañana se esperan ${falta}.`
    : hoy ? `De hoy al ${dw(ult)} se esperan ${falta}.` : queda.length === 1 ? `El ${dw(ult)} se esperan ${falta}.` : `Del ${dw(queda[0])} al ${dw(ult)} se esperan ${falta}.`;
  return { n: s.total, t: 'personas esta semana', tm: 'personas esta semana', s: [antes, despues].filter(Boolean).join(' '), sm: antes || despues };
}
/** One per week: n the figure; t and s its label and sentence on the computer, tm and sm on the phone. */
export const heroesSemana = semanas.map(heroe);

// ---- each week's heading ----
/** "Esta semana, del 16 al 20 de diciembre"; a week with no name of its own is "Semana del 2 al 6 de diciembre". */
export const encabezado = (s) => (s.conRango ? `${s.titulo}, ${s.rango}` : s.titulo);
/** Whether a week still has days to come: its numbers are then an estimate, and the page says of what. */
export const conEstimacion = (s) => s.dias.some((x) => !x.pasado);

// ---- what waits on other days ----
/** Under "Por resolver en otros días, 3" on the phone: "Mañana, 2 sin confirmar. Más adelante, 3 grupos sin teléfono." */
export const pendientesTxt = (() => { const m = pendientesDias.find((g) => g.k === 'manana'), g = pendientesDias.find((x) => x.k === 'grupos');
  const partes = [m ? `Mañana, ${m.n} sin confirmar` : '', g ? `Más adelante, ${cuantos(g.n, 'grupo', 'grupos')} sin teléfono` : ''].filter(Boolean);
  return partes.length ? `${partes.join('. ')}.` : abiertasDias ? `${cuantos(abiertasDias.n, 'reservación sigue abierta', 'reservaciones siguen abiertas')} en OpenTable.` : ''; })();
/** The past days' block: its sentence and its button. */
export const abiertasTxt = abiertasDias ? (abiertasDias.n === 1 ? '1 reservación sigue abierta en OpenTable. Márcala como atendida o como que no llegó, para que las cuentas de la semana salgan bien.'
  : `${abiertasDias.n} reservaciones siguen abiertas en OpenTable. Márcalas como atendidas o como que no llegaron, para que las cuentas de la semana salgan bien.`) : '';
export const abiertasBoton = abiertasDias ? (abiertasDias.n === 1 ? 'Verla' : `Ver las ${abiertasDias.n}`) : '';
