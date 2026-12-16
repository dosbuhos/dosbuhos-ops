// What the Ventas pages say in words, from the period's facts (V in src/datos.mjs). Rules, so no week is typed into a
// template: the approved frames are these rules on the sample week. A sentence with nothing to say is left out, and a
// comparison with nothing to compare with is not made.
import { V } from '../src/datos.mjs';
import { fecha, masDias, dura, SEM, MES, MES_C } from '../src/dia.mjs';
import { pesos } from './base.mjs';

const pc = (a, b) => Math.round(((a - b) / b) * 100), May = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);
const NUM = ['', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'], Num = (n) => NUM[n] || String(n);
const suma = (xs, f) => xs.reduce((a, x) => a + (f(x) || 0), 0);
/** Whether a figure is there to compare with. */
export const hay = (x) => x != null && x > 0;

// ---- the period and its words (a week, for now: the pages of a day, a month and a year are still to be drawn) ----
export const PERIODO = V.periodo || 'semana';
/** A week still running: its figures go through today, and it is compared through yesterday, day for day. */
export const EN_CURSO = !!V.enCurso;
/** No check closed in the period: the page says so instead of a sheet of zeros. */
export const SIN_CUENTAS = !V.cuentas;
export const vacioDice = EN_CURSO ? 'Todavía no hay cuentas cerradas esta semana.' : 'No hubo ventas en esta semana.';
/** The year the "same week a year before" falls in: 364 days back, so weekdays line up. */
export const ANIO_ANTES = fecha(masDias(V.desde, -364)).y;
export const W = { de: 'de la semana', heroe: EN_CURSO ? 'venta neta en lo que va de la semana' : 'venta neta de la semana', antes: 'la semana anterior', LaAntes: 'La semana anterior', Antes: 'Semana anterior', Esta: 'Esta semana', esta: 'esta', misma: `la misma semana de ${ANIO_ANTES}`, Misma: `La misma de ${ANIO_ANTES}`, ir: ['Semana anterior', 'Semana siguiente'],
  mismas: `Las mismas semanas de ${ANIO_ANTES}${V.anioSinEventos ? ', sin eventos' : ''}`, enToda: EN_CURSO ? 'en lo que va de la semana' : 'en toda la semana', seccion: 'La semana', indicadores: 'Indicadores de la semana' };
/** "7 al 13 de diciembre", "30 de noviembre al 6 de diciembre". */
export const tituloV = (() => { const a = fecha(V.desde), b = fecha(V.hasta); return a.m === b.m ? `${a.d} al ${b.d} de ${MES[b.m - 1]}` : `${a.d} de ${MES[a.m - 1]} al ${b.d} de ${MES[b.m - 1]}`; })();
/** "Parrot, leído hace 6 min" */
export const leidoV = V.leido == null ? 'Parrot' : `Parrot, leído hace ${dura(V.leido)}`;
const DIA_DE = (f) => { const p = fecha(f); return `${SEM[p.w]} ${p.d}`; };
/** Under the figure: "Sin IVA. Con IVA, $231,287." A week in course says through when it is counted, and what the
 *  checks still open hold, which the figure does not count yet. */
/** What a report's header says of a week that is not over: "Semana en curso: va hasta hoy, viernes 11." */
export const enCursoNota = !EN_CURSO ? '' : `Semana en curso${V.hoy ? `: va hasta hoy, ${DIA_DE(V.hoy)}` : ''}.`;
export const heroeNota = [SIN_CUENTAS ? '' : `Sin IVA. Con IVA, ${pesos(V.conIva)}.`, EN_CURSO && V.hoy ? `Va hasta hoy, ${DIA_DE(V.hoy)}.` : '',
  V.abiertas && V.abiertas.cuentas ? `Hay ${V.abiertas.cuentas === 1 ? 'una cuenta abierta' : `${V.abiertas.cuentas} cuentas abiertas`} por ${pesos(V.abiertas.neto || 0)} más.` : ''].filter(Boolean).join(' ');

// ---- the line over the title: the weather the period had, its days of service, its holidays ----
// Official holidays that fall in the period: the fixed ones and the three that are moved to a Monday.
const lunesN = (y, m, n) => { const w = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), d = 1 + ((8 - w) % 7) + 7 * (n - 1); return `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; };
const feriados = (y) => ({ '01-01': 'Año Nuevo', [lunesN(y, 2, 1)]: 'el puente de la Constitución', [lunesN(y, 3, 3)]: 'el puente de Benito Juárez', '05-01': 'el Día del Trabajo', '09-16': 'el Día de la Independencia', [lunesN(y, 11, 3)]: 'el puente de la Revolución', '12-25': 'Navidad' });
const festivosV = (() => { const out = []; for (let f = V.desde; f <= V.hasta; f = masDias(f, 1)) { const n = feriados(fecha(f).y)[f.slice(5)]; if (n) out.push(n); } return out; })();
const y = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);
const conClima = V.dias.filter((d) => d.clima && d.clima[1] != null);
/** The sky most of the days had: 'sol', 'nube' or 'solnube' (the icon), and the word for the period. */
const lluvias = conClima.filter((d) => /lluvia|tormenta/.test(d.clima[2] || '')).length, lloviznas = conClima.filter((d) => /llovizna/.test(d.clima[2] || '')).length;
const cielo = (() => { const n = conClima.length, de = (k) => conClima.filter((d) => d.clima[0] === k).length;
  if (!n) return null;
  return n > 1 && (lluvias + lloviznas) * 2 >= n ? ['nube', 'lluviosa'] : de('sol') * 2 >= n ? ['sol', 'soleada'] : de('nube') * 2 >= n ? ['nube', 'nublada'] : ['solnube', 'de sol y nubes']; })();
export const climaIcono = cielo ? cielo[0] : '';
const grados = (() => { const g = conClima.map((d) => d.clima[1]), a = Math.min(...g), b = Math.max(...g); return a === b ? `de ${a}°` : `de ${a}° a ${b}°`; })();
const veces = (n) => (n === 1 ? 'un día' : `${Num(n)} días`);
// the days it rained, when rain was not the week's weather
const llovio = !cielo || cielo[1] === 'lluviosa' ? '' : lluvias ? `; llovió ${veces(lluvias)}` : lloviznas ? `; lloviznó ${veces(lloviznas)}` : '';
// one day only (a week that has just begun): that day's own sky, "Despejado, 23°."
const cieloDice = !cielo ? '' : conClima.length === 1 && conClima[0].clima[2] ? `${May(conClima[0].clima[2])}, ${conClima[0].clima[1]}°.` : `Semana ${cielo[1]}, ${grados}${llovio}.`;
const nd = V.dias.length, servicio = !nd ? '' : EN_CURSO ? `${nd === 1 ? 'va un día' : `van ${Num(nd)} días`} de servicio` : `${Num(nd)} ${nd === 1 ? 'día' : 'días'} de servicio`;
const festivos = festivosV.length ? `con ${y(festivosV)}` : 'sin días festivos';
/** "Semana soleada, de 19° a 25°. Cinco días de servicio, sin días festivos." On the phone: "… Sin días festivos." */
// a period with nothing sold has no weather and no days of service to tell: it says what it is, and its holidays if any
const sinVenta = nd ? '' : `${EN_CURSO ? 'Semana en curso, todavía sin ventas' : 'Semana sin ventas'}${festivosV.length ? `, ${festivos}` : ''}.`;
export const climaLinea = sinVenta || [cieloDice, `${May(servicio)}, ${festivos}.`].filter(Boolean).join(' ');
export const climaLineaTel = sinVenta || [cieloDice, `${May(festivos)}.`].filter(Boolean).join(' ');

// ---- the header: the figure, its two comparisons, twelve weeks ----
/** [percent as a whole number, the words beside it], one per comparison there is. */
// What is compared: the whole period; of a week in course, the days already closed (V.cerrado), against the same days
// before. A year back is compared without private events (comparable): the old point of sale never rang them up.
const base = EN_CURSO ? V.cerrado || null : { neto: V.neto, comparable: V.comparable != null ? V.comparable : V.neto };
const sinEventos = base && base.comparable != null && base.comparable !== base.neto ? ', sin eventos privados' : '';
const mismos = base && base.dias === 1 ? 'el mismo día' : 'los mismos días';
export const comparaciones = !base ? [] : [
  hay(V.antes) ? [pc(base.neto, V.antes), EN_CURSO ? `hasta ayer: ${pesos(base.neto)} contra ${pesos(V.antes)} en ${mismos} de ${W.antes}` : `contra ${W.antes}, ${pesos(V.antes)}`] : null,
  hay(V.anio) ? [pc(base.comparable != null ? base.comparable : base.neto, V.anio), EN_CURSO ? `hasta ayer${sinEventos}: ${pesos(base.comparable != null ? base.comparable : base.neto)} contra ${pesos(V.anio)} en ${mismos} de ${ANIO_ANTES}` : `contra ${W.misma}${sinEventos}, ${pesos(V.anio)}`] : null].filter(Boolean);
const T12 = V.tendencia || [], lunes = (i) => { const p = fecha(masDias(V.tendenciaDesde, 7 * i)); return `${p.d} ${MES_C[p.m - 1]}`; };
/** Whether the weeks can be drawn: every one of them recorded, this year and the year before. */
export const hayTendencia = T12.length > 1 && !!V.tendenciaDesde && T12.every((x) => x[0] != null && x[1] != null);
export const tendenciaTitulo = `Venta neta, ${Num(T12.length)} semanas${EN_CURSO ? ' completas' : ''}`;
/** The weeks named under the chart: every third and the last on the computer; the first, the middle and the last on the phone. */
export const tendenciaEjes = (tel) => { const n = T12.length - 1; return (tel ? [0, Math.round(n / 2), n] : [...Array.from({ length: Math.floor(n / 3) + 1 }, (_, i) => i * 3).filter((i) => n - i >= 2), n]).filter((i, k, a) => a.indexOf(i) === k).map((i) => [i, lunes(i)]); };
export const tendenciaAria = `Venta neta por semana, ${Num(T12.length)} semanas, contra las mismas semanas de ${ANIO_ANTES}`, tendenciaAriaCorta = `Venta neta por semana, ${Num(T12.length)} semanas`;

// ---- the sheet's sentences ----
const total = suma(V.dias, (d) => d.v), DIA = (d) => SEM[fecha(d.fecha).w];
/** "Sábado y domingo hicieron el 61% de la semana. El domingo fue el mejor día: 26% arriba del mismo domingo de 2025." */
export const diceDias = (() => { const dias = EN_CURSO ? V.dias.filter((d) => !d.hoy) : V.dias, tot = EN_CURSO ? suma(dias, (d) => d.v) : total; if (!dias.length || !tot) return '';   // of a week in course, the days already closed
  const fin = dias.filter((d) => [6, 0].includes(fecha(d.fecha).w)), pf = Math.round((suma(fin, (d) => d.v) / tot) * 100), mejor = dias.reduce((a, d) => (d.v > a.v ? d : a));
  const finde = !EN_CURSO && fin.length === 2 && dias.length > 2 ? `Sábado y domingo hicieron el ${pf}% ${W.de}.` : '';
  // against the same weekday a year before; a day several times that one is said in times, not in a percent of four figures
  const contra = hay(mejor.anio) ? (() => { const p = pc(mejor.v, mejor.anio), x = mejor.v / mejor.anio, el = `mismo ${DIA(mejor)} de ${ANIO_ANTES}`;
    return p === 0 ? `: igual que el ${el}` : p >= 200 ? `: ${x < 3 ? 'más del doble del' : x < 4 ? 'más del triple del' : `${Math.floor(x)} veces el`} ${el}` : `: ${Math.abs(p)}% ${p > 0 ? 'arriba' : 'abajo'} del ${el}`; })() : `, con ${pesos(mejor.v)}`;
  return [finde, dias.length > 1 ? `${EN_CURSO ? 'Hasta ayer, el' : 'El'} ${DIA(mejor)} ${EN_CURSO ? 'es' : 'fue'} el mejor día${contra}.` : ''].filter(Boolean).join(' '); })();
// the lines of business as a sentence names them
const ART = { Restaurante: 'El restaurante', 'Tours y degustaciones': 'Los tours y degustaciones', 'Tienda y vino para llevar': 'La tienda', Eventos: 'Los eventos' }, sujeto = (n) => ART[n] || n, plural = (n) => /^Los /.test(sujeto(n));
/** "Subió $40,010. El restaurante puso más de la mitad." */
/** Whether the lines can say why the period moved: a whole period, with what each line sold the period before. */
export const hayPuente = hay(V.antes) && !EN_CURSO && V.lineas.some((l) => l.antes != null);
export const dicePuente = (() => { if (!hay(V.antes)) return ''; const d = V.neto - V.antes; if (!d) return `Igual que ${W.antes}.`;
  const mov = V.lineas.map((l) => ({ n: l.n, d: l.v - (l.antes || 0) })).filter((l) => l.d).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)), top = mov.find((l) => Math.sign(l.d) === Math.sign(d)), otro = mov.find((l) => Math.sign(l.d) !== Math.sign(d));
  const verbo = (l, sube) => (plural(l.n) ? (sube ? 'subieron' : 'bajaron') : sube ? 'subió' : 'bajó');
  // a line that moved more than the whole period did: what it moved, and the line that pulled the other way
  const quien = !top ? '' : Math.abs(top.d) > Math.abs(d)
    ? `${sujeto(top.n)} ${verbo(top, d > 0)} ${pesos(Math.abs(top.d))}${otro && Math.abs(otro.d) * 4 >= Math.abs(d) ? `; ${sujeto(otro.n).toLowerCase()} ${d > 0 ? (plural(otro.n) ? 'restaron' : 'restó') : plural(otro.n) ? 'compensaron' : 'compensó'} ${pesos(Math.abs(otro.d))}` : ''}.`
    : Math.abs(top.d) > Math.abs(d) / 2 ? `${sujeto(top.n)} ${d > 0 ? (plural(top.n) ? 'pusieron' : 'puso') : plural(top.n) ? 'explican' : 'explica'} más de la mitad.` : `Lo que más ${d > 0 ? 'subió' : 'bajó'}: ${sujeto(top.n).toLowerCase()}.`;
  return [`${d > 0 ? 'Subió' : 'Bajó'} ${pesos(Math.abs(d))}.`, quien].filter(Boolean).join(' '); })();
/** Productos y vino, over the lines: "El restaurante hace más de la mitad de la venta. La tienda fue la línea que más
 *  creció: 34%." */
export const diceLineas = (() => { const ls = V.lineas.filter((l) => l.v > 0), tot = suma(ls, (l) => l.v); if (!tot) return '';
  const mayor = ls.reduce((a, l) => (l.v > a.v ? l : a)), parte = mayor.v / tot;
  const primera = parte > 0.5 ? `${sujeto(mayor.n)} ${plural(mayor.n) ? 'hacen' : 'hace'} más de la mitad de la venta.` : `${sujeto(mayor.n)} ${plural(mayor.n) ? 'son' : 'es'} la línea más grande: ${Math.round(parte * 100)}% de la venta.`;
  const con = EN_CURSO ? [] : ls.filter((l) => hay(l.antes)).map((l) => ({ l, p: pc(l.v, l.antes) })), sube = con.filter((x) => x.p > 0).sort((a, b) => b.p - a.p)[0];
  const segunda = !con.length ? '' : sube ? `${sujeto(sube.l.n)} ${plural(sube.l.n) ? 'fueron' : 'fue'} la línea que más creció: ${sube.p}%.` : con.length > 1 && con.every((x) => x.p < 0) ? `Ninguna línea creció contra ${W.antes}.` : '';
  return [primera, segunda].filter(Boolean).join(' '); })();
/** Under the product table: "14 de 47 productos vendidos esta semana. Cambio contra la semana anterior." */
export const productosNota = (mostrados, total, conCambio) => `${mostrados >= total ? (total === 1 ? 'El único producto vendido' : `Los ${total} productos vendidos`) : `${mostrados} de ${total} productos vendidos`} ${W.esta} semana.${conCambio ? ` Cambio contra ${W.antes}.` : ''}`;
/** Under the wine by label, when wine that Parrot keeps in another category is counted on its label (V.vinoAparte:
 *  [pesos, the categories]): "Incluye $517 de vino que Parrot tiene en Postres y fortificados." */
export const vinoAparteNota = V.vinoAparte ? `Incluye ${pesos(V.vinoAparte[0])} de vino que Parrot tiene en ${V.vinoAparte[1]}.` : '';
// sales by hour of the day over the period, from 10:00 to 18:00
export const HORAS = [10, 11, 12, 13, 14, 15, 16, 17, 18];
const porHora = HORAS.map((_, i) => suma(V.dias, (d) => (d.horas || [])[i]));
/** "De 13:00 a 16:00 entra el 61% de la venta. Las 11:00 dejaron $8,403 en toda la semana." */
export const diceHora = (() => { const t = suma(porHora, (v) => v); if (!t) return '';
  let k = 0; for (let i = 1; i + 2 < HORAS.length; i++) if (porHora[i] + porHora[i + 1] + porHora[i + 2] > porHora[k] + porHora[k + 1] + porHora[k + 2]) k = i;
  const tres = `De ${HORAS[k]}:00 a ${HORAS[k] + 3}:00 entra el ${Math.round(((porHora[k] + porHora[k + 1] + porHora[k + 2]) / t) * 100)}% de la venta.`;
  const i1 = porHora.findIndex((v) => v > 0), primera = i1 >= 0 && i1 < k ? `Las ${HORAS[i1]}:00 dejaron ${pesos(porHora[i1])} ${W.enToda}.` : '';
  return [tres, primera].filter(Boolean).join(' '); })();
/** The hour that sold the most, for the chart's description: "domingo a las 13:00". */
export const horaFuerte = (() => { let m = null; for (const d of V.dias) (d.horas || []).forEach((v, i) => { if (!m || v > m.v) m = { v, d, i }; }); return m && m.v > 0 ? `${DIA(m.d)} a las ${HORAS[m.i]}:00` : ''; })();
// who came: guests when the two parts add up to them, people when the count also has tour visitors
const vinieron = (V.conReserva || 0) + (V.sinReserva || 0);
export const QUIENES = vinieron === V.comensales ? 'comensales' : 'personas';
const PARTES = [[0.9, 'Nueve de cada diez'], [0.8, 'Cuatro de cada cinco'], [0.75, 'Tres de cada cuatro'], [2 / 3, 'Dos de cada tres'], [0.6, 'Seis de cada diez'], [0.5, `La mitad de ${QUIENES === 'personas' ? 'las' : 'los'}`], [0.4, 'Cuatro de cada diez'], [1 / 3, 'Uno de cada tres'], [0.25, 'Uno de cada cuatro'], [0.2, 'Uno de cada cinco'], [0.1, 'Uno de cada diez']];
/** "Dos de cada tres comensales llegaron sin reservación." */
export const diceQuien = (() => { if (!vinieron) return ''; const r = V.sinReserva / vinieron; if (r > 0.95) return `Casi todos llegaron sin reservación.`; if (r < 0.05) return `Casi todos llegaron con reservación.`;
  const [, t] = PARTES.reduce((a, p) => (Math.abs(p[0] - r) < Math.abs(a[0] - r) ? p : a)), uno = /^(Uno|La mitad)/.test(t);
  return `${t} ${QUIENES} ${uno ? 'llegó' : 'llegaron'} sin reservación.`; })();
/** "$69,703 en vino: el 32% de la venta. Dos etiquetas hacen el 85%." */
export const diceVino = (() => { const xs = [...(V.vinos || [])].sort((a, b) => b.v - a.v), t = V.vinoTotal != null ? V.vinoTotal : suma(xs, (x) => x.v), todo = suma(V.lineas, (l) => l.v); if (!t) return '';
  // V.vinoTotal: all the wine sold, when the labels listed are only the ones that sold the most
  const parte = (n) => Math.round((suma(xs.slice(0, n), (x) => x.v) / t) * 100);
  const etiquetas = xs.length < 2 ? '' : parte(2) >= 60 || xs.length === 2 ? `Dos etiquetas hacen el ${parte(2)}%.` : xs.length === 3 || parte(3) >= 50 ? `Tres etiquetas hacen el ${parte(3)}%.` : xs.length >= 5 ? `Las cinco primeras etiquetas hacen el ${parte(5)}%.` : '';
  return [`${pesos(t)} en vino${todo ? `: el ${Math.round((t / todo) * 100)}% de la venta` : ''}.`, etiquetas].filter(Boolean).join(' '); })();
