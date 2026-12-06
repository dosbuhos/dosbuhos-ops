// Weather symbols, one per kind of sky (the ten words both forecast sources are read into), drawn in the same
// thin line as the rest of the page. The sun, the rain and the lightning carry their own colour.
const NUBE = 'M7 18.500h10.500a3.700 3.700 0 0 0 .6-7.350A5.200 5.200 0 0 0 8 9.900a4.300 4.300 0 0 0-1 8.600z';
const sol = (cx, cy, r, rayos = true) => `<g class="ic-sol"><circle cx="${cx}" cy="${cy}" r="${r}"/>${rayos ? [0, 45, 90, 135, 180, 225, 270, 315].map((g) => { const a = (g * Math.PI) / 180, x1 = cx + Math.cos(a) * (r + 2), y1 = cy + Math.sin(a) * (r + 2), x2 = cx + Math.cos(a) * (r + 4.200), y2 = cy + Math.sin(a) * (r + 4.200); return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}"/>`; }).join('') : ''}</g>`;
const luna = (x, y, s = 1) => `<path class="ic-luna" transform="translate(${x} ${y}) scale(${s})" d="M6.500 0A6.500 6.500 0 1 0 13 8.600 5.300 5.300 0 0 1 6.500 0z"/>`;
const gotas = (n, largo) => `<g class="ic-agua">${Array.from({ length: n }, (_, i) => { const x = 12 - (n - 1) * 2.300 + i * 4.600; return `<path d="M${x.toFixed(1)} 20.300l-${(largo * 0.35).toFixed(1)} ${largo}"/>`; }).join('')}</g>`;
const DIBUJOS = {
  despejado: (n) => (n ? luna(5.500, 4.500, 1.050) + '<path class="ic-sol" d="M17.500 5.500v2M16.500 6.500h2M19.500 12v1.600M18.700 12.800h1.600"/>' : sol(12, 12, 4.300)),
  'poco-nublado': (n) => (n ? luna(8.500, 2.500, 0.800) : sol(15, 8, 3.300)) + `<path class="ic-nube tapa" transform="translate(-1.500 4.500) scale(.78)" d="${NUBE}"/>`,
  'medio-nublado': (n) => (n ? luna(11, 1.500, 0.700) : sol(16.500, 6.500, 2.800)) + `<path class="ic-nube tapa" transform="translate(-1 1.500)" d="${NUBE}"/>`,
  nublado: () => `<path class="ic-nube" transform="translate(3.500 -4.500) scale(.72)" d="${NUBE}"/><path class="ic-nube tapa" transform="translate(-1 1.500)" d="${NUBE}"/>`,
  niebla: () => `<path class="ic-nube" transform="translate(0 -3.500)" d="${NUBE}"/><path class="ic-nube" d="M5 18.500h14M7.500 21.500h9"/>`,
  viento: () => '<path class="ic-nube" d="M3 9h10.500a2.600 2.600 0 1 0-2.500-3.400M3 13h15a2.800 2.800 0 1 1-2.700 3.700M3 17h7.500"/>',
  llovizna: () => `<path class="ic-nube" transform="translate(0 -4.500)" d="${NUBE}"/>${gotas(2, 2.600).replaceAll('20.300', '17.200')}`,
  lluvia: () => `<path class="ic-nube" transform="translate(0 -4.500)" d="${NUBE}"/>${gotas(3, 3.600).replaceAll('20.300', '17')}`,
  aguacero: () => `<path class="ic-nube" transform="translate(0 -5)" d="${NUBE}"/>${gotas(4, 5).replaceAll('20.300', '16.300')}`,
  nieve: () => `<path class="ic-nube" transform="translate(0 -4.500)" d="${NUBE}"/><path class="ic-agua" d="M8 17.500v4M6.300 18.500l3.400 2M6.300 20.500l3.400-2M16 17.500v4M14.300 18.500l3.400 2M14.300 20.500l3.400-2"/>`,
  tormenta: () => `<path class="ic-nube" transform="translate(0 -4.500)" d="${NUBE}"/><path class="ic-rayo" d="M12.800 15l-3 4.200h3.200l-1.800 3.600"/>`,
};
/** The symbol for a kind of sky; `noche` swaps the sun for the moon. */
export const icono = (tipo, noche = false, clase = '') => `<svg class="icono ${clase}" viewBox="0 0 24 24" aria-hidden="true">${(DIBUJOS[tipo] || DIBUJOS.nublado)(noche)}</svg>`;
export const copo = '<svg class="icono ic-copo" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500v19M3.800 7.200l16.400 9.600M3.800 16.800l16.400-9.600M12 6.500l-2.300-2M12 6.500l2.300-2M12 17.500l-2.300 2M12 17.500l2.300 2"/></svg>';
