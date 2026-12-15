import { kitCon } from '../otro-dia.mjs';
import { DIA_ADELANTE } from '../dias-de-muestra.mjs';
const p = (await kitCon(DIA_ADELANTE, 'src/mz-dias.mjs', 'adelante')).tel;
export const css = p.css, html = p.html, meta = { archivo: 'Dia-tel-adelante', titulo: 'Día: un día por venir (teléfono)', w: 390 };
