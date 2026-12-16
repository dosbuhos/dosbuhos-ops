// What a day page says that depends on the day itself: its date, the clock, the weather, how fresh the data is.
// Built from the day's input (datos-sabado.mjs in the kit; in the app, what its adapter makes of /api/semana), so no
// template types them.
import { DIA, AHORA as RELOJ, CLIMA, LEIDO, HOY } from '../datos-sabado.mjs';

/** The day on screen against today: 'hoy', 'pasado' (already served) or 'adelante'. */
export const MODO = !HOY || HOY === DIA ? 'hoy' : DIA < HOY ? 'pasado' : 'adelante';

export const SEM = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const SEM_C = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], MES_C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
/** A date as its parts, with the weekday (0 = Sunday), read without a time zone. */
export const fecha = (f) => { const [y, m, d] = f.split('-').map(Number); return { y, m, d, w: new Date(Date.UTC(y, m - 1, d)).getUTCDay() }; };
export const hoy = fecha(DIA);
/** Whole days from a date to the day on screen. */
export const diasAntes = (f) => Math.round((Date.UTC(hoy.y, hoy.m - 1, hoy.d) - Date.UTC(f.y, f.m - 1, f.d)) / 86400000);
/** "09:54" as people say it: "9:54". */
export const hm = (t) => `${Number(t.slice(0, 2))}:${t.slice(3)}`;
/** "40 min", "1 h", "1 h 40 min". */
export const dura = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
/** "1 mesa", "4 mesas": a count with its noun. */
export const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
// What the app reads off the markup to know what was touched (a booking's confirmation number on its row). Only the app's
// build writes it: the frames and their references carry no such attribute.
export const gancho = (k, v) => (process.env.UNIDO && v != null && v !== '' ? ` data-${k}="${String(v).replace(/[^\w.:-]/g, '')}"` : '');
// "en 3 mesas", and nothing when there are none: a count of 0 stands alone, never "0 en 0 mesas"
export const enCuantos = (n, uno, varios) => (n ? `en ${cuantos(n, uno, varios)}` : '');
/** A note as a sentence: as written when it already ends in a stop, with a full stop otherwise. */
export const punto = (t) => { const s = String(t).trim(); return /[.!?…]$/.test(s) ? s : `${s}.`; };
/** "sábado 19 de diciembre" and, to open a line, "Sábado 19 de diciembre". */
export const diaLargo = `${SEM[hoy.w]} ${hoy.d} de ${MES[hoy.m - 1]}`;
export const DiaLargo = diaLargo[0].toUpperCase() + diaLargo.slice(1);
/** "sábado" and "sábados": the weekday on screen, for "un sábado normal" and "los últimos 6 sábados". */
export const diaNombre = SEM[hoy.w], diasNombre = diaNombre.endsWith('s') ? diaNombre : `${diaNombre}s`;
/** The clock as the day page prints it: "13:40". */
export const reloj = RELOJ;
/** "24° y despejado. Atardece a las 18:02." and the name of its icon in both icon sets (sol, nube, solnube). */
export const climaTxt = CLIMA ? `${CLIMA.grados}° y ${CLIMA.cielo}.${CLIMA.atardece ? ` Atardece a las ${CLIMA.atardece}.` : ''}` : '';
export const climaIc = (CLIMA && CLIMA.icono) || 'nube';
/** "OpenTable, leído hace 2 min": how old the reservations on screen are. */
export const leido = LEIDO == null ? 'OpenTable' : `OpenTable, leído hace ${dura(LEIDO)}`;
