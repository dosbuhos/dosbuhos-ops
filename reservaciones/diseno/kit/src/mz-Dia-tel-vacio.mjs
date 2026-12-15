import { kitCon } from '../otro-dia.mjs';
import { DIA_VACIO } from '../dias-de-muestra.mjs';
const p = (await kitCon(DIA_VACIO, 'src/mz-dias.mjs', 'vacio')).tel;
export const css = p.css, html = p.html, meta = { archivo: 'Dia-tel-vacio', titulo: 'Día: hoy, sin reservaciones todavía (teléfono)', w: 390 };
