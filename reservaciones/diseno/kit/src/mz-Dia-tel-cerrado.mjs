import { kitCon } from '../otro-dia.mjs';
import { DIA_CERRADO } from '../dias-de-muestra.mjs';
const p = (await kitCon(DIA_CERRADO, 'src/mz-dias.mjs', 'cerrado')).tel;
export const css = p.css, html = p.html, meta = { archivo: 'Dia-tel-cerrado', titulo: 'Día: hoy sin servicio, se abre el siguiente día (teléfono)', w: 390 };
