import { kitCon } from '../otro-dia.mjs';
import { DIA_CERRADO } from '../dias-de-muestra.mjs';
const p = (await kitCon(DIA_CERRADO, 'src/mz-dias.mjs', 'cerrado')).pc;
export const css = p.css, html = p.html, meta = { archivo: 'Dia-cerrado', titulo: 'Día: hoy sin servicio, se abre el siguiente día (computadora)', w: 1440, pagina: true };
