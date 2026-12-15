// The new Spark app, behind the preview (src/previa.js). For now it paints the approved screens of the canvas with the
// kit's own code and the canvas sample; each stage replaces one screen's sample with what /api/* answers.
//   #/                opens Inicio (phone or computer) of the sample
//   #/pantallas       the list of screens
//   #/ver/<frame>     one screen as the app shows it (full width on a phone); the bar, the page tabs, the plus and
//                     the "Más" sheet lead from one sample screen to the next (ruta.js)
//   #/marco/<frame>   one screen with the exact geometry of its reference frame: what diseno/comparar measures
import { PHONES, DESKS } from './kit/marcos.js';
import { BASE, CHEV } from './kit/fl.js';
import { ic, logo, serif_h1 } from './kit/lib.js';
import { aEleccion, aHoja, aPestana, aSeccion, enHoja, enOrden, inicio } from './ruta.js';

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
  const vivos = enOrden(MARCOS), grupos = [['tel', 'Teléfono'], ['comp', 'Computadora']];
  if (matchMedia('(min-width: 900px)').matches) grupos.reverse();
  const fila = (m) => `<a class="fila" href="#/ver/${m.marco}"><span>${nombre(m)}</span>${ic('right', 18, CHEV)}</a>`;
  return `<div style="${BASE} min-height: 100dvh;"><header class="gal-top">${logo(21)}<span>Vista previa</span></header>`
    + `<section class="gal-banda"><p class="k">Solo la ves tú</p>${serif_h1('Pantallas aprobadas', 27)}`
    + '<p class="t">Cada pantalla del lienzo, pintada por la app nueva con los datos de ejemplo. La barra, las pestañas, el más y el menú Más ya llevan de una pantalla a otra; lo demás todavía no responde ni lee los datos reales. El equipo sigue en la app de hoy.</p>'
    + '<a href="#/">Recorrer la app desde Inicio</a><a href="../">Abrir la app de hoy</a></section>'
    + grupos.map(([t, n]) => { const g = vivos.filter((m) => m.tipo === t); return `<section class="gal-sec"><h2>${n} <small>${g.length} pantallas</small></h2>${g.map(fila).join('')}</section>`; }).join('')
    + '</div>';
}

const esTel = () => !matchMedia('(min-width: 900px)').matches;
let actual = null;      // the frame in view, when one is
// Whose app is being walked: Dirección's or a rep's. Set by the screen the walk starts from (the first one, or one picked
// from the list); taps keep it, also across the screens drawn for one role only.
let rol = 'dir', fijaRol = true;

function pinta() {
  if (!/^#\/(marco|ver|pantallas)\b/.test(location.hash)) { location.replace(`#/ver/${inicio(MARCOS, esTel()).marco}`); return; }
  const [, modo, cual] = location.hash.match(/^#\/(marco|ver)\/([\w-]+)$/) || [], m = POR.get(cual);
  actual = m && modo === 'ver' ? m : null;
  if (actual && fijaRol && actual.seccion) rol = actual.rol;
  fijaRol = false;
  doc.className = !m ? 'vista lista' : modo === 'ver' ? `vista ${m.tipo}` : '';
  if (!m) { document.title = 'Spark · vista previa'; app.innerHTML = lista(); } else {
    document.title = `${nombre(m)} · Spark`;
    app.innerHTML = (modo === 'ver' ? `<div class="tira"><a href="#/pantallas">${ic('left', 18)}Pantallas</a><span>Datos de ejemplo</span></div>` : '') + marco(m, modo === 'marco');
  }
  scrollTo(0, 0);
  doc.dataset.listo = location.hash;      // diseno/comparar waits for this before it measures
}

// A tap on a sample screen: the parts of the shell lead to the frame that shows the result (ruta.js); the rest of a
// sample screen is not wired yet and does nothing. A link of a frame never leaves the screen ("#").
function toca(e) {
  const enMarco = e.target.closest('.marco'), a = e.target.closest('a[href="#"]');
  if (a) e.preventDefault();
  if (e.target.closest('.fila')) fijaRol = true;
  if (!enMarco || !actual) return;
  const yo = { ...actual, rol };
  const b = e.target.closest('button, a'); if (!b) return;
  const etiqueta = b.getAttribute('aria-label') || '', texto = b.textContent.replace(/\s+/g, ' ').trim(), ir = (m) => { if (m && m.marco !== actual.marco) location.hash = `#/ver/${m.marco}`; };
  if (etiqueta === 'Cerrar' || etiqueta === 'Cerrar sin guardar' || (b.tagName === 'A' && b.querySelector('path[d="M15 6l-6 6 6 6"]'))) return history.back();
  if (b.closest('nav[aria-label="Secciones"], header nav')) return ir(aSeccion(MARCOS, yo, texto));
  if (etiqueta === 'Más secciones') return ir(aHoja(MARCOS, yo, 'Más'));
  if (etiqueta === 'Buzón') return ir(aSeccion(MARCOS, yo, 'Buzón'));
  if (etiqueta === 'Registrar' || (b.closest('header') && texto === 'Registrar')) return ir(aHoja(MARCOS, yo, 'Registrar'));
  if (b.closest('[role="dialog"]')) return ir(enHoja(MARCOS, yo, texto));
  if (b.closest('nav')) return ir(aPestana(MARCOS, yo, texto));
  if (b.tagName === 'BUTTON' && !b.hasAttribute('aria-pressed') && b.parentElement.querySelector(':scope > [aria-pressed="true"]')) return ir(aEleccion(MARCOS, yo, texto));
}

app.addEventListener('click', toca);
addEventListener('hashchange', pinta);
pinta();
