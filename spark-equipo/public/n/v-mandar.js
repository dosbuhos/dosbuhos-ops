// Recursos on real data: #/recursos/mandar (what is sent most, the wines asked for most, the winery to invite to, what is for
// the team) and #/recursos/vinos[/<slug>] (the 19 wines; one open as its card, or a sheet on the phone). Sending opens
// WhatsApp with the text and the link; nothing is sent from Spark.
import { mandar_comp, mandar_tel, vinos_comp, vinos_tel, vino_hoja } from './kit/fj.js';
import { mandarComp, mandarTel, vinosComp, vinosTel, vinoHoja, vinoDe, kit, BODEGA, textoVino } from './mandar.js';
import { datos } from './vivo.js';
import { tocado } from './vista.js';

const wa = (texto) => window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
const abre = (url) => window.open(url, '_blank', 'noopener');

export const mandar = { nombre: 'Recursos',
  pinta(D, est, tel) { return tel ? mandar_tel(mandarTel(D, est))[1] : mandar_comp(mandarComp(D, est)); },
  async toca(e, est) {
    const { b, t } = tocado(e), box = e.target.closest('[data-k]');
    if (!b || !box) return undefined;
    const D = await datos(), x = [...kit(D), ...BODEGA].find((y) => y.k === box.dataset.k);
    if (!x || x.falta) return undefined;
    // the row (phone) or "Abrir" (computer): the document itself, to read, print or download
    if (b.hasAttribute('data-abrir') || t === 'Abrir') { abre(x.url); return false; }
    if (t === 'Mandar' || /^Mandar: /.test(b.getAttribute('aria-label') || '')) { wa(`${x.texto}: ${x.url}`); return false; }
    if (/^(Copiar liga|Liga copiada)$/.test(t)) { try { await navigator.clipboard.writeText(x.url); } catch { /* the link stays visible in the card */ } est.copiado = x.k; return true; }
    return undefined;
  } };

export const vinos = { nombre: 'Vinos', ficha: true,
  pinta(D, est, tel) {
    const s = est.arg || '';
    if (tel) { const F = s ? vinoHoja(s) : null; if (s && !F) { location.replace('#/recursos/vinos'); return ''; } return F ? vino_hoja(F)[1] : vinos_tel(vinosTel(D))[1]; }
    return vinos_comp(vinosComp(D, { elegido: est.cerrado ? null : s || undefined }));
  },
  toca(e, est, tel) {
    const { b, t } = tocado(e), card = e.target.closest('button[data-k]');
    if (card && !tel) { est.cerrado = false; location.replace(`#/recursos/vinos/${card.dataset.k}`); return false; }
    if (!b) return undefined;
    const v = vinoDe(est.arg || (tel ? '' : 'aglianico'));
    if (b.getAttribute('aria-label') === 'Cerrar') { if (tel) { history.length > 1 ? history.back() : (location.hash = '#/recursos/vinos'); } else { est.cerrado = true; location.replace('#/recursos/vinos'); } return false; }
    if (!v) return undefined;
    if (t === 'Mandar este vino por WhatsApp') { wa(textoVino(v)); return false; }
    if (t === 'Ficha técnica') { abre('https://hola.dosbuhos.com/docs/Dos-Buhos-Fichas-Tecnicas-2025-ES.pdf'); return false; }
    if (t === 'Foto') { abre(`https://hola.dosbuhos.com/bottles/${v.slug}.webp`); return false; }
    if (t === 'En la tienda') { abre(v.tienda); return false; }
    return undefined;
  } };
