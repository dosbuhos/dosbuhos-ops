// The two pieces every state shares (src/mz-est.mjs drew them first): a strip under the wood bar when something is
// wrong with the data on screen, and a message block for a list with nothing in it. Their own module, so that the
// states of other days (src/mz-dias.mjs), which run on other data, can use them without the sample's frames.
import { C } from './kit.mjs';
import { BEIGE as T } from './hibrido-d.mjs';
import { IC as IC2 } from '../u/base.mjs';

export const cssEst = `
.es-tira { display: flex; align-items: flex-start; gap: 10px; padding: 10px 16px 11px; background: ${C.suave}; border-bottom: 1px solid ${T.raya}; color: ${C.tinta}; font-size: 13.5px; line-height: 1.4; }
.es-tira-i { flex: none; display: inline-flex; padding-top: 1px; color: ${T.aviso}; }
.es-tira b { font-weight: 650; }
.es-msj { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding: 26px 16px 32px; }
.es-msj-i { display: inline-flex; margin-bottom: 4px; color: ${C.muted}; }
.es-msj-mal { color: ${T.mal}; }
.es-msj-t { font-size: 18px; font-weight: 650; line-height: 1.3; color: ${C.tinta}; }
.es-msj-p { font-size: 15px; line-height: 1.45; color: ${C.tinta2}; max-width: 34em; }
.es-msj-b { margin-top: 10px; display: inline-flex; align-items: center; gap: 7px; min-height: 44px; padding: 0 16px; border-radius: 10px; border: 1px solid ${T.raya2}; background: transparent; color: ${C.tinta}; font-size: 15px; font-weight: 650; }
.es-esq { display: block; flex: none; border-radius: 5px; background: ${T.raya}; }
.es-esq-o { background: ${C.etiqueta3}; }
.es-cd { padding: 15px 16px 16px; border-bottom: 1px solid ${T.raya}; display: flex; flex-direction: column; gap: 11px; }
.es-cd-1 { display: flex; align-items: center; justify-content: space-between; }
.es-h2 { padding: 20px 16px 6px; font-size: 24px; line-height: 1.15; }
`;
export const msj = ({ icono, mal, titulo, texto, boton }) => `<div class="es-msj"${mal ? ' role="alert"' : ''}><span class="es-msj-i${mal ? ' es-msj-mal' : ''}">${icono}</span><div class="es-msj-t">${titulo}</div><p class="es-msj-p">${texto}</p>${boton ? `<button class="es-msj-b" type="button">${boton}</button>` : ''}</div>`;
export const tira = (html) => `<div class="es-tira" role="status"><span class="es-tira-i">${IC2.alerta(18)}</span><span>${html}</span></div>`;
