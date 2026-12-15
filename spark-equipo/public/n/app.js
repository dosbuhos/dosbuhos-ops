// The new Spark app, behind the preview (src/previa.js). For now it paints the approved screens of the canvas with the
// kit's own code and the canvas sample; each stage replaces one screen's sample with what /api/* answers.
//   #/                the list of screens
//   #/ver/<frame>     one screen as the app shows it (full width on a phone)
//   #/marco/<frame>   one screen with the exact geometry of its reference frame: what diseno/comparar measures
import { PHONES, DESKS } from './kit/marcos.js';
import { BASE, CHEV } from './kit/fl.js';
import { ic, logo, serif_h1 } from './kit/lib.js';

// title, root style and body of a computer page as the kit's ddoc returns it
const PAG = /<title>(.*?)<\/title>[\s\S]*?<\/helmet>\n<div style="([^"]*)">\n([\s\S]*)\n<\/div>\n<\/x-dc>/;
const MARCOS = await (await fetch(new URL('marcos.json', import.meta.url))).json();
const POR = new Map(MARCOS.map((m) => [m.marco, m]));
const app = document.getElementById('app'), doc = document.documentElement;
const nombre = (m) => m.titulo.replace(/, (final|etapa 0)$/, '');

function marco(m, exacto) {
  let titulo, raiz, cuerpo;
  if (m.tipo === 'tel') {
    [titulo, cuerpo] = PHONES[m.marco]();
    raiz = `${BASE} ${exacto ? `width: 390px; min-height: ${m.alto}px;` : 'width: 100%; min-height: calc(100dvh - 45px);'} display: flex; flex-direction: column; position: relative;`;
  } else [, titulo, raiz, cuerpo] = DESKS[m.marco]().match(PAG);
  return `<div class="marco" style="${raiz}">\n${cuerpo}\n</div>`;
}

function lista() {
  // each screen once, in the order of the app: a stage 0 frame takes the place of the Final frame it replaced
  const puestos = new Set(MARCOS.map((m) => m.sustituido_por).filter(Boolean));
  const vivos = MARCOS.filter((m) => m.sustituido_por || !puestos.has(m.marco)).map((m) => POR.get(m.sustituido_por) || m), grupos = [['tel', 'Teléfono'], ['comp', 'Computadora']];
  if (matchMedia('(min-width: 900px)').matches) grupos.reverse();
  const fila = (m) => `<a class="fila" href="#/ver/${m.marco}"><span>${nombre(m)}</span>${ic('right', 18, CHEV)}</a>`;
  return `<div style="${BASE} min-height: 100dvh;"><header class="gal-top">${logo(21)}<span>Vista previa</span></header>`
    + `<section class="gal-banda"><p class="k">Solo la ves tú</p>${serif_h1('Pantallas aprobadas', 27)}`
    + '<p class="t">Cada pantalla del lienzo, pintada por la app nueva con los datos de ejemplo. Todavía no leen los datos reales: eso llega pantalla por pantalla. El equipo sigue en la app de hoy.</p>'
    + '<a href="../">Abrir la app de hoy</a></section>'
    + grupos.map(([t, n]) => { const g = vivos.filter((m) => m.tipo === t); return `<section class="gal-sec"><h2>${n} <small>${g.length} pantallas</small></h2>${g.map(fila).join('')}</section>`; }).join('')
    + '</div>';
}

function pinta() {
  const [, modo, cual] = location.hash.match(/^#\/(marco|ver)\/([\w-]+)$/) || [], m = POR.get(cual);
  doc.className = !m ? 'vista lista' : modo === 'ver' ? `vista ${m.tipo}` : '';
  if (!m) { document.title = 'Spark · vista previa'; app.innerHTML = lista(); } else {
    document.title = `${nombre(m)} · Spark`;
    app.innerHTML = (modo === 'ver' ? `<div class="tira"><a href="#/">${ic('left', 18)}Pantallas</a><span>Datos de ejemplo</span></div>` : '') + marco(m, modo === 'marco');
  }
  scrollTo(0, 0);
  doc.dataset.listo = location.hash;      // diseno/comparar waits for this before it measures
}

// a sample screen is not wired yet: its links go nowhere instead of leaving the screen
app.addEventListener('click', (e) => { if (e.target.closest('a[href="#"]')) e.preventDefault(); });
addEventListener('hashchange', pinta);
pinta();
