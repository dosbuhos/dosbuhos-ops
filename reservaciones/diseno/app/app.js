// The new Pulso's shell while it is being built. Nothing here is served: it moves to public/ when a screen runs on real
// data. Today every screen is the kit's sample, painted in the browser by the kit's own code (muestra.js).
//   #/marco/<frame>   one reference frame by name: what ../comparar/app.mjs opens
//   anything else     the day page of Reservas, phone or computer markup by width
// pulso.css fences a few rules by section and view, so <body> names both.
import { marcos } from './muestra.js';
const tel = matchMedia('(max-width: 699px)'), app = document.getElementById('app');
function pintar() {
  const pedido = decodeURIComponent(location.hash.replace(/^#\/marco\//, ''));
  const nombre = marcos[pedido] ? pedido : `Hibrido-${tel.matches ? 'tel-' : ''}reservas`, m = marcos[nombre];
  document.body.className = `s-${m.seccion} v-${nombre.replace('Hibrido-', '')}`;
  app.innerHTML = m.html;
}
addEventListener('hashchange', pintar); tel.addEventListener('change', pintar); pintar();
