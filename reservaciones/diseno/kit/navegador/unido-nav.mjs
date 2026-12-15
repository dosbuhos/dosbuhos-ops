// The browser's stand-in for src/unido.mjs. A final-kit fragment gets its set's class names through the DOM (no cheerio);
// the set is found by the fingerprint of the styles the kit passes, listed at build time in unido/conjuntos.json.
import SETS from 'pulso-conjuntos';
const POR_HUELLA = new Map(SETS.map((c) => [c.huella, c.id])), IDS = new Set(SETS.map((c) => c.id)), visto = new Map(), molde = document.createElement('template');
const huella = (t) => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); };
export const FUERA = [], conjuntos = () => [];
export function enLineaU(html, css) {
  let id = visto.get(css); if (!id) { id = POR_HUELLA.get(huella(css)); if (!id) throw new Error('Estilos sin registrar: vuelve a generar unido/conjuntos.json'); visto.set(css, id); }
  molde.innerHTML = `<div>${html}</div>`;
  for (const e of molde.content.firstElementChild.querySelectorAll('*')) { const cls = (e.getAttribute('class') || '').split(/\s+/).filter(Boolean);
    if (cls.some((c) => IDS.has(c) && c !== id)) { e.setAttribute('class', [id, ...cls].join(' ')); continue; }
    e.setAttribute('class', [id, ...(e.localName === 'table' && cls.includes('t') ? ['t'] : []), ...cls.map((c) => `${id}-${c}`)].join(' ')); }
  return molde.innerHTML;
}
