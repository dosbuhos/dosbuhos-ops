// The sentences of the day page that follow its bookings: the next arrival, who is still seated without a booking, what
// was cancelled, what "Por resolver" and "Resumen de servicio" hold. Rules, so no day is typed into a template.
import { reservas, vivas, walkins, hoy, semana, bins, AHORA } from './datos.mjs';
import { diaNombre, diasNombre, cuantos } from './dia.mjs';
import { vivas as conSenales, urgentes } from '../u/r-datos.mjs';

export const lista = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs[0] || '');
// a type's figure above the list: "16 en 5 mesas", "2 en 1 grupo", and a plain 0 when nobody comes for it
export const tipoV = (x) => (x.n ? `${x.p} en ${x.n} ${x.k === 'restaurante' ? (x.n === 1 ? 'mesa' : 'mesas') : (x.n === 1 ? 'grupo' : 'grupos')}` : '0');
/** "en 20 min", "en 1 h", "en 1 h 15 min" */
export const en = (m) => (m < 60 ? `en ${m} min` : `en ${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);

/** The next arrival: the earliest time among bookings that have not arrived and are not yet "sin marcar" (15 minutes
 *  past their time), with everyone booked for that time. null when nobody is left to arrive. */
export const siguiente = (() => { const falta = vivas.filter((r) => !r.aqui && r.t > AHORA - 15).sort((a, b) => a.t - b.t); if (!falta.length) return null;
  const t = falta[0].t; return { hora: falta[0].hora, cuando: t <= AHORA ? 'ahora' : en(t - AHORA), personas: falta.filter((r) => r.t === t).reduce((s, r) => s + r.personas, 0) }; })();
/** The header's fact: the time in figures, and beside it when and how many. */
export const siguienteV = siguiente ? siguiente.hora : '–';
export const siguienteU = siguiente ? `${siguiente.cuando}, ${cuantos(siguiente.personas, 'persona', 'personas')}` : vivas.length ? 'ya llegaron todos' : 'nadie ha reservado';

/** "Sin reservación van 24 personas en 9 mesas." and, for the computer, " Siguen en M7, PIR1 y ARC4." ('' when none). */
export const sinReservaVan = walkins.length ? `Sin reservación van ${cuantos(hoy.llegaronWalk, 'persona', 'personas')} en ${cuantos(walkins.length, 'mesa', 'mesas')}.` : '';
const sentados = walkins.filter((w) => !w.salio).map((w) => w.mesa).filter(Boolean);
export const siguenEn = sentados.length ? ` ${sentados.length === 1 ? 'Sigue' : 'Siguen'} en ${lista(sentados)}.` : '';

/** "Una cancelada: 12:30 para 2, en la M3." ('' when none; several are listed with their tables in brackets). */
const fuera = reservas.filter((r) => r.estado === 'cancelled'), una = (r) => `${r.hora} para ${r.personas}`;
export const nCanceladas = fuera.length;
export const canceladas = (cuando = '') => (!fuera.length ? '' : fuera.length === 1
  ? `Una cancelada${cuando}: ${una(fuera[0])}, ${fuera[0].mesa ? `en la ${fuera[0].mesa}` : 'sin mesa'}.`
  : `${fuera.length} canceladas${cuando}: ${lista(fuera.map((r) => `${una(r)}${r.mesa ? ` (${r.mesa})` : ''}`))}.`);

/** Under "Por resolver, 5": "4 sin confirmar y 1 sin marcar". */
export const porResolverTxt = lista([[urgentes.filter((r) => r.st.c !== 'tarde').length, 'sin confirmar'], [urgentes.filter((r) => r.st.c === 'tarde').length, 'sin marcar']].filter(([n]) => n).map(([n, t]) => `${n} ${t}`));
/** Under "Resumen de servicio": "1 alergia, 3 celebran, 3 mesas de 6 o más". */
const con = (ks) => conSenales.filter((r) => r.senales.some((s) => ks.includes(s.k))).length;
// a diet (vegetarian, vegan) is listed with the allergies and is not called one
const deCuidado = conSenales.filter((r) => r.senales.some((s) => s.k === 'alergia')), soloAlergias = deCuidado.every((r) => /alerg|allerg|cel[ií]ac|gluten|nueces|\bnuts?\b/i.test(r.pide));
export const resumenTxt = [[deCuidado.length, soloAlergias ? 'alergia' : 'alergia o dieta', soloAlergias ? 'alergias' : 'alergias o dietas'], [con(['cumple', 'aniv']), 'celebra', 'celebran'], [conSenales.filter((r) => r.personas >= 6).length, 'mesa de 6 o más', 'mesas de 6 o más'], [conSenales.filter((r) => r.alto).length, 'de alto consumo', 'de alto consumo']]
  .filter(([n]) => n).map(([n, u, v]) => cuantos(n, u, v)).join(', ') || 'Sin alergias, celebraciones ni mesas grandes';

/** Under the day's big figure: who is expected, and where the walk-in estimate comes from. */
const hoyS = semana.find((d) => d.hoy) || {};
const promedio = hoyS.muestras ? (hoyS.muestras === 1 ? `, lo que trajo el último ${diaNombre}` : `, el promedio de los últimos ${hoyS.muestras} ${diasNombre}`) : '';
// who is still expected beyond the booked: walk-ins and, when the estimate counts them, the people who usually book late
const AUN = hoy.tardias ? 'que aún no reservan' : 'sin reservación';
const nadie = (cola) => `Nadie ha reservado.${!hoy.sinReserva ? '' : hoy.tardias ? ` Suelen llegar unas ${hoy.sinReserva} que aún no reservan${cola}.` : ` Sin reservación suelen llegar unas ${hoy.sinReserva}${cola}.`}`;
export const esperadasPc = !hoy.mesas ? nadie(promedio) : `${hoy.reservadas} con reservación en ${cuantos(hoy.mesas, 'mesa', 'mesas')}${hoy.sinReserva ? ` y unas ${hoy.sinReserva} ${AUN}${promedio}` : ''}.`;
export const esperadasTel = !hoy.mesas ? nadie('') : `${hoy.reservadas} con reservación${hoy.sinReserva ? ` y unas ${hoy.sinReserva} ${AUN}` : ''}.`;
/** The service summary's opening line: "18 con reservación en 15 mesas y unas 30 sin reservación." */
export const esperadasResumen = !hoy.mesas ? nadie('') : `${hoy.reservadas} con reservación en ${cuantos(hoy.mesas, 'mesa', 'mesas')}${hoy.sinReserva ? ` y unas ${hoy.sinReserva} ${AUN}` : ''}.`;
/** "Un sábado normal" for the chart's legend, and "Un sábado normal son 78." for the service summary ('' without a figure). */
export const unDiaNormal = `Un ${diaNombre} normal`;
// the chart only names a usual day when it has one to draw (the answer may not carry it yet)
export const hayNormal = bins.some((b) => b.tipico > 0);
export const normalSon = hoyS.normal ? `${unDiaNormal} son ${hoyS.normal}.` : '';

/** The day's mix (Eric, 17 Dec 2026, option B): one thin bar of people by what they come for, and its key, which filters
 *  the list (the four big pills were too much). Inline styles: the unified sheet has no rules for it. `gancho` marks each key. */
export const mezcla = (tipos, TIPO, elegido, gancho) => { const tot = tipos.reduce((s, x) => s + x.p, 0);
  const barra = tot ? `<div role="img" aria-label="${tipos.filter((x) => x.p).map((x) => `${TIPO[x.k][0]}: ${x.p}`).join(', ')}" style="display: flex; gap: 2px; height: 10px; border-radius: 5px; overflow: hidden; background: #e6e0d3;">${tipos.filter((x) => x.p).map((x) => `<span style="flex: ${x.p} 0 0; background: ${TIPO[x.k][1]};${elegido && elegido !== x.k ? ' opacity: .3;' : ''}"></span>`).join('')}</div>` : '';
  return `<div style="display: flex; flex-direction: column; gap: 6px;">${barra}<div role="group" aria-label="Filtrar por a qué vienen" style="display: flex; flex-wrap: wrap; gap: 0 20px;">${tipos.map((x) => { const on = elegido === x.k, apagado = elegido && !on;
    return `<button type="button"${on ? ' aria-pressed="true"' : ' aria-pressed="false"'}${gancho('tipo', x.k)} style="display: inline-flex; align-items: center; gap: 7px; min-height: 40px; padding: 0; border: 0; background: none; font: inherit; font-size: 14px; color: #4a4540; cursor: pointer;${apagado ? ' opacity: .45;' : ''}"><span style="width: 10px; height: 10px; border-radius: 3px; background: ${TIPO[x.k][1]};"></span><b style="color: #1c1a18; font-weight: ${on ? 750 : 650};${on ? ' text-decoration: underline; text-underline-offset: 4px;' : ''}">${TIPO[x.k][0]}</b><span style="font-variant-numeric: tabular-nums;">${tipoV(x)}</span></button>`; }).join('')}</div></div>`; };
