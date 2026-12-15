// The new Pulso's shell while it is being built. Nothing here is served: it moves to public/ when a screen runs on real
// data. Today every screen is the kit's sample, painted in the browser by the kit's own code (muestra.js).
//   #/marco/<frame>   one reference frame by name: what ../comparar/app.mjs opens
//   #/dia/<frame>     the day page built by dia.js from data (today the sample, as JSON): the path real data will take
//   #/dia/<frame>/<n>  the same from <n>.json next to this file: another day, to look at or to test
//   anything else     the day page of Reservas, phone or computer markup by width
// pulso.css fences a few rules by section and view, so <body> names both.
import { marcos } from './muestra.js';
const tel = matchMedia('(max-width: 699px)'), app = document.getElementById('app');
// what a test waits for: the page asked for is on screen
const listo = () => { document.documentElement.dataset.listo = location.hash; };
async function pintar() {
  const deDatos = /^#\/dia\/([^/]+)(?:\/([\w-]+))?$/.exec(decodeURIComponent(location.hash));
  if (deDatos) { const [{ construir }, datos] = await Promise.all([import('./dia.js'), fetch(`${deDatos[2] || 'muestra-datos'}.json`).then((r) => r.json())]);
    document.body.className = `s-reservas v-${deDatos[1].replace('Hibrido-', '')}`; app.innerHTML = construir(datos).vistas[deDatos[1]]; listo(); return; }
  const pedido = decodeURIComponent(location.hash.replace(/^#\/marco\//, ''));
  const nombre = marcos[pedido] ? pedido : `Hibrido-${tel.matches ? 'tel-' : ''}reservas`, m = marcos[nombre];
  document.body.className = `s-${m.seccion} v-${nombre.replace('Hibrido-', '')}`;
  app.innerHTML = m.html; listo();
}
addEventListener('hashchange', pintar); tel.addEventListener('change', pintar); pintar();
