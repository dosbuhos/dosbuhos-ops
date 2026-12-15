import { kitCon } from '../otro-dia.mjs';
import { DIA_PASADO } from '../dias-de-muestra.mjs';
const p = (await kitCon(DIA_PASADO, 'src/mz-dias.mjs', 'pasado')).pc;
export const css = p.css, html = p.html, meta = { archivo: 'Dia-pasado', titulo: 'Día: un día ya servido (computadora)', w: 1440, pagina: true };
