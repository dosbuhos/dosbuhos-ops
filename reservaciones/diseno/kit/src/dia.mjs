// What a day page says that depends on the day itself: its date, the clock, the weather, how fresh the data is.
// Built from the day's input (datos-sabado.mjs in the kit; in the app, what its adapter makes of /api/semana), so no
// template types them.
import { DIA, AHORA as RELOJ, CLIMA, LEIDO } from '../datos-sabado.mjs';

const SEM = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const SEM_C = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
/** A date as its parts, with the weekday (0 = Sunday), read without a time zone. */
export const fecha = (f) => { const [y, m, d] = f.split('-').map(Number); return { y, m, d, w: new Date(Date.UTC(y, m - 1, d)).getUTCDay() }; };
const hoy = fecha(DIA);
/** "sábado 19 de diciembre" and, to open a line, "Sábado 19 de diciembre". */
export const diaLargo = `${SEM[hoy.w]} ${hoy.d} de ${MES[hoy.m - 1]}`;
export const DiaLargo = diaLargo[0].toUpperCase() + diaLargo.slice(1);
/** The clock as the day page prints it: "13:40". */
export const reloj = RELOJ;
/** "24° y despejado. Atardece a las 18:02." and the name of its icon in both icon sets (sol, nube, solnube). */
export const climaTxt = `${CLIMA.grados}° y ${CLIMA.cielo}. Atardece a las ${CLIMA.atardece}.`;
export const climaIc = CLIMA.icono;
/** "OpenTable, leído hace 2 min": how old the reservations on screen are. */
export const leido = `OpenTable, leído hace ${LEIDO} min`;
