// Prospectos → Embudo on real data (#/prospectos/embudo): the cash expected by month against what was sold, how close the
// estimate has come, and the two pipelines (Clientes de hoy, Clientes nuevos). A card opens the account, the place or the lead.
import { embudo_comp, embudo_tel } from './kit/fi.js';
import { embudoComp, embudoTel } from './embudo.js';
import { tocado } from './vista.js';

export const embudo = { nombre: 'Embudo',
  pinta(D, est, tel) { return tel ? embudo_tel(embudoTel(D, est))[1] : embudo_comp(embudoComp(D, est)); },
  toca(e, est, tel, va) {
    const { b, t } = tocado(e);
    if (!b) return undefined;
    if (/^Clientes (de hoy|nuevos)/.test(t) && b.tagName === 'BUTTON') { est.lado = /^Clientes nuevos/.test(t) ? 'nuevos' : 'hoy'; est.etapa = 0; return true; }
    if (b.getAttribute('aria-label') === 'Etapa anterior') { est.etapa = Math.max(0, (est.etapa || 0) - 1); return true; }
    if (b.getAttribute('aria-label') === 'Etapa siguiente' || /^Siguiente: /.test(t)) { est.etapa = (est.etapa || 0) + 1; return true; }
    if (t === 'Nuevo lead') { va('#/prospectos/leads/+lead_nuevo'); return false; }
    return undefined;
  } };
