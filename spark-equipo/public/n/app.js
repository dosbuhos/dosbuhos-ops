// The new Spark app, behind the preview (src/previa.js). For now it paints the approved screens of the canvas with the
// kit's own code and the canvas sample; each stage replaces one screen's sample with what /api/* answers.
//   #/                opens Inicio (phone or computer) of the sample
//   #/pantallas       the list of screens
//   #/ver/<frame>     one screen as the app shows it (full width on a phone); the bar, the page tabs, the plus and
//                     the "Más" sheet lead from one sample screen to the next (ruta.js)
//   #/marco/<frame>   one screen with the exact geometry of its reference frame: what diseno/comparar measures
//   #/inicio, #/tareas, ...   a place on real data (VIVAS below lists them): the same kit code, fed what /api/data answers
import { PHONES, DESKS } from './kit/marcos.js';
import { BASE, CHEV } from './kit/fl.js';
import { ic, logo, serif_h1 } from './kit/lib.js';
import { aEleccion, aHoja, aPestana, aSeccion, enHoja, enOrden, inicio as primera } from './ruta.js';
import { datos, quien } from './vivo.js';
import { abreForma, despuesForma, escribeForma, guardaForma, hojaTel, panelComp, tocaForma } from './forma.js';
import { FORMAS } from './formas.js';
import { buzon } from './v-buzon.js';
import { inicio } from './v-inicio.js';
import { tareas } from './v-tareas.js';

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
    raiz = `${BASE} ${exacto ? `width: 390px; min-height: ${m.alto}px;` : 'width: 100%; min-height: calc(100dvh - 29px);'} display: flex; flex-direction: column; position: relative;`;
  } else [, titulo, raiz, cuerpo] = DESKS[m.marco]().match(PAG);
  return `<div class="marco" style="${raiz}">\n${cuerpo}\n</div>`;
}

function lista() {
  const vivos = enOrden(MARCOS), grupos = [['tel', 'Teléfono'], ['comp', 'Computadora']];
  if (matchMedia('(min-width: 900px)').matches) grupos.reverse();
  const fila = (m) => `<a class="fila" href="#/ver/${m.marco}"><span>${nombre(m)}</span>${ic('right', 18, CHEV)}</a>`;
  return `<div style="${BASE} min-height: 100dvh;"><header class="gal-top">${logo(21)}<span>Vista previa</span></header>`
    + `<section class="gal-banda"><p class="k">Solo la ves tú</p>${serif_h1('Pantallas', 27)}`
    + '<p class="t">Cada pantalla del lienzo, pintada por la app nueva con los datos de ejemplo. La barra, las pestañas, el más y el menú Más ya llevan de una pantalla a otra; lo demás todavía no responde ni lee los datos reales. El equipo sigue en la app de hoy.</p>'
    + '<a href="#/">Recorrer la app desde Inicio</a><a href="../">Abrir la app de hoy</a></section>'
    + `<section class="gal-sec"><h2>Con tus datos <small>${Object.keys(VIVAS).length} de ${vivos.length}</small></h2>${Object.entries(VIVAS).map(([r, v]) => `<a class="fila" href="${r}"><span>${v.nombre}</span>${ic('right', 18, CHEV)}</a>`).join('')}</section>`
    + grupos.map(([t, n]) => { const g = vivos.filter((m) => m.tipo === t); return `<section class="gal-sec"><h2>${n} <small>${g.length} pantallas</small></h2>${g.map(fila).join('')}</section>`; }).join('')
    + '</div>';
}

const esTel = () => !matchMedia('(min-width: 900px)').matches;

// The screens that already read real data. Each stands for a frame on the phone and one on the computer (so the walk
// knows where it is), is painted by the kit's screen fed by its function of vivo.js, and keeps what the person chose on
// it (est). toca: what a tap changes on it (see toca below for what it answers).
// The places of the app: each route, and the frame of the canvas that stands for it on a rep's phone, on Dirección's phone
// (when it has its own) and on the computer. A place in VIVAS reads real data; the others still show the canvas sample.
const LUGARES = {
  '#/inicio': ['e_p_inicio', 'e_p_dir_inicio', 'e_d_inicio'], '#/tareas': ['f_p_tareas', '', 'f_d_tareas'], '#/buzon': ['f_p_buzon', '', 'e_d_buzon'],
  '#/cuentas/seguimiento': ['f_p_seg', '', 'f_d_seg'], '#/cuentas/comova': ['e_p_comova', '', 'e_d_comova'], '#/cuentas/directorio': ['f_p_directorio', '', 'f_d_directorio'],
  '#/cuentas/cobranza': ['e_p_cobranza', '', 'f_d_cobranza'],
  '#/ventas/mes': ['e_p_ventas', '', 'f_d_ventas'], '#/ventas/kpis': ['e_p_kpis', '', 'f_d_kpis'], '#/ventas/efectividad': ['e_p_efect', '', 'e_d_efect'],
  '#/ventas/semanas': ['e_p_semanas', '', 'f_d_semanas'], '#/ventas/confirmar': ['e_p_confirmar', '', 'e_d_confirmar'], '#/ventas/viene': ['f_p_viene', 'e_p_dir_viene', 'f_d_viene'],
  '#/prospectos/leads': ['e_p_dir_leads', '', 'f_d_leads'], '#/prospectos/zonas': ['e_p_zonas', 'e_p_dir_zonas', 'f_d_zonas'], '#/prospectos/distribuidores': ['e_p_distrib', '', 'f_d_distrib'],
  '#/plan/lunes': ['e_p_dir_lunes', '', 'e_d_lunes'], '#/plan/90': ['e_p_dir_plan', '', 'f_d_plan'], '#/plan/eventos': ['e_p_eventos', '', 'f_d_eventos'],
  '#/plan/estrategia': ['e_p_estrategia', '', 'f_d_estrategia'],
  '#/recursos/materiales': ['f_p_recursos', '', 'e_d_recursos'], '#/recursos/donde': ['f_p_recursos', '', 'e_d_donde'], '#/recursos/premios': ['f_p_recursos', '', 'e_d_premios'],
  '#/ajustes': ['e_p_dir_ajustes', '', 'e_d_ajustes'],
};
const VIVAS = { '#/inicio': inicio, '#/tareas': tareas, '#/buzon': buzon };
// A route as its place and what is open on it: '#/tareas/28' is the place '#/tareas' with 28 open.
const lugarDe = (h) => { const P = String(h || '').split('/+')[0].split('/'); for (const n of [3, 2]) { const b = P.slice(0, n).join('/'); if (LUGARES[b]) return [b, P.slice(n).join('/')]; } return ['', '']; };
const formaDe = (h) => String(h || '').split('/+')[1] || '';
const marcoDe = (base, tel, r) => { const L = LUGARES[base]; return tel ? (r === 'dir' && L[1]) || L[0] : L[2]; };
const REAL = Object.fromEntries(Object.keys(VIVAS).flatMap((ruta) => LUGARES[ruta].filter(Boolean).map((m) => [m, ruta])));
let viva = null, est = {};

async function pintaViva(v, desdeArriba) {
  const base = lugarDe(location.hash)[0];
  const tel = esTel();
  let D;
  try { D = await datos(); } catch (e) {
    app.innerHTML = `<div style="${BASE} min-height: 100dvh; padding: 28px 16px;"><p style="font-weight: 700; font-size: 17px;">No se pudo cargar.</p>`
      + `<p style="color: #655f56; margin-top: 4px;">${e.status === 401 || e.status === 403 ? 'Entra por el Hub: apps.dosbuhos.com.' : 'Revisa tu conexión e inténtalo otra vez.'}</p>`
      + '<p style="margin-top: 14px;"><a href="" style="font-weight: 650;">Reintentar</a></p></div>';
    return;
  }
  rol = quien(D.yo).rol; fijaRol = false; actual = { ...POR.get(marcoDe(base, tel, rol)), rol };      // who is signed in decides whose app this is
  doc.className = `vista ${tel ? 'tel' : 'comp'}`;
  document.title = `${v.nombre} · Spark`;
  // A form open on this place (formas.js): a sheet on the phone; on the computer the place draws it where its card goes (est.panel).
  const id = formaDe(location.hash), def = FORMAS[id], ctx = { arg: est.arg, persona: est.persona || '' };
  if (!def || (def.admin && !D.yo.admin)) { est.forma = null; if (id) { location.replace(location.hash.split('/+')[0]); return; } }
  else if (!est.forma || est.forma.id !== id || est.forma.ctx.arg !== ctx.arg) est.forma = abreForma(def, id, D, ctx);
  const fo = est.forma, F = fo ? (fo.F = fo.def.arma(D, fo.ctx, fo.v)) : null;
  est.panel = F && !tel ? panelComp(F, fo.v, fo.errores) : '';
  const sale = F && tel ? hojaTel(F, fo.v, fo.errores) : v.pinta(D, est, tel), [, , raiz, cuerpo] = tel ? [0, 0, `${BASE} width: 100%; min-height: 100dvh; display: flex; flex-direction: column; position: relative;`, sale] : sale.match(PAG);
  app.innerHTML = `<div class="marco" style="${raiz}">\n${cuerpo}\n</div>`;
  if (F) despuesForma(app, F);
  if (desdeArriba) scrollTo(0, 0);
  const res = document.getElementById('res');
  if (res && est.foco) { res.focus(); est.foco = false; }
}
let actual = null;      // the frame in view, when one is
// Whose app is being walked: Dirección's or a rep's. Set by the screen the walk starts from (the first one, or one picked
// from the list); taps keep it, also across the screens drawn for one role only.
let rol = 'dir', fijaRol = true;

async function pinta() {
  const [base, arg] = lugarDe(location.hash), antes = viva;
  viva = VIVAS[base] || null;
  if (viva) {
    if (viva !== antes) est = { pintar: () => pintaViva(viva) };      // a live screen may ask to be painted again when something arrives later
    const abre = est.arg !== arg, forma = formaDe(location.hash), conForma = forma !== (est.enForma || ''); est.arg = arg || ''; est.enForma = forma;
    await pintaViva(viva, viva !== antes || (abre && esTel() && !!arg) || (conForma && esTel()));
    if (abre && !arg && esTel() && est.y) scrollTo(0, est.y);      // back from a task's sheet: the list where it was
    doc.dataset.listo = location.hash; return;
  }
  if (!/^#\/(marco|ver|pantallas)\b/.test(location.hash)) { location.replace(VIVAS['#/inicio'] ? '#/inicio' : `#/ver/${primera(MARCOS, esTel()).marco}`); return; }
  const [, modo, cual] = location.hash.match(/^#\/(marco|ver)\/([\w-]+)$/) || [], m = POR.get(cual);
  actual = m && modo === 'ver' ? m : null;
  if (actual && fijaRol && actual.seccion) rol = actual.rol;
  fijaRol = false;
  doc.className = !m ? 'vista lista' : modo === 'ver' ? `vista ${m.tipo}` : '';
  if (!m) { document.title = 'Spark · vista previa'; app.innerHTML = lista(); } else {
    document.title = `${nombre(m)} · Spark`;
    app.innerHTML = (modo === 'ver' ? '<div class="tira">Datos de ejemplo: esta pantalla todavía no lee los datos reales</div>' : '') + marco(m, modo === 'marco');
  }
  scrollTo(0, 0);
  doc.dataset.listo = location.hash;      // diseno/comparar waits for this before it measures
}

// A tap on a sample screen: the parts of the shell lead to the frame that shows the result (ruta.js); the rest of a
// sample screen is not wired yet and does nothing. A link of a frame never leaves the screen ("#").
async function toca(e) {
  const enMarco = e.target.closest('.marco'), a = e.target.closest('a[href="#"]');
  if (a) e.preventDefault();
  if (e.target.closest('.fila')) fijaRol = true;
  if (!enMarco || !actual) return;
  const yo = { ...actual, rol }, lleva = e.target.closest('[data-ir]');
  if (lleva) { e.preventDefault(); return va(lleva.dataset.ir); }
  // an open form takes the taps on it: a choice, its calendar, save, close
  if (viva && est.forma && (esTel() || e.target.closest('aside'))) { const fo = est.forma, r = tocaForma(e, fo, fo.F, () => pintaViva(viva));
    if (r === 'pinta') return pintaViva(viva);
    if (r === 'cierra') return cierraForma();
    if (r === 'guarda') { const ok = await guardaForma(fo, fo.F, await datos()); return ok ? cierraForma() : pintaViva(viva); }
    return; }
  // a live screen answers its own taps: true, it has to be painted again; false, it took the tap; nothing, the tap is the shell's
  if (viva) { const r = await viva.toca(e, est, esTel(), va, abreF); if (r === true) return pintaViva(viva); if (r === false) return; }
  const b = e.target.closest('button, a'); if (!b) return;
  const etiqueta = b.getAttribute('aria-label') || '', texto = b.textContent.replace(/\s+/g, ' ').trim(), ir = (m) => { const a = m && (REAL[m.marco] || `#/ver/${m.marco}`); if (a && a !== location.hash && (viva || m.marco !== actual.marco)) location.hash = a; };
  if (etiqueta === 'Cerrar' || etiqueta === 'Cerrar sin guardar' || (b.tagName === 'A' && b.querySelector('path[d="M15 6l-6 6 6 6"]'))) return history.back();
  if (b.closest('nav[aria-label="Secciones"], header nav')) return ir(aSeccion(MARCOS, yo, texto));
  if (etiqueta === 'Más secciones') return ir(aHoja(MARCOS, yo, 'Más'));
  if (etiqueta === 'Buzón') return ir(aSeccion(MARCOS, yo, 'Buzón'));
  if (etiqueta === 'Registrar' || (b.closest('header') && texto === 'Registrar')) return ir(aHoja(MARCOS, yo, 'Registrar'));
  if (b.closest('[role="dialog"]')) return ir(enHoja(MARCOS, yo, texto));
  if (b.closest('nav')) return ir(aPestana(MARCOS, yo, texto));
  if (b.tagName === 'BUTTON' && !b.hasAttribute('aria-pressed') && b.parentElement.querySelector(':scope > [aria-pressed="true"]')) return ir(aEleccion(MARCOS, yo, texto));
}

// A form opens on the place in view, as one more step of the history (so "back" closes it); it closes by going back.
function abreF(id) { est.y = scrollY; location.hash = `${location.hash.split('/+')[0]}/+${id}`; }
function cierraForma() { const sin = location.hash.split('/+')[0]; if (history.length > 1) history.back(); else location.replace(sin); }
// To a place of the app: its live screen, or the canvas sample while it has none.
function va(ruta) { const [base] = lugarDe(ruta); if (!base) return; if (est) est.y = scrollY; location.hash = VIVAS[base] ? ruta : `#/ver/${marcoDe(base, esTel(), rol)}`; }
app.addEventListener('click', toca);
// what is being typed survives a repaint of the screen
app.addEventListener('input', (e) => { if (viva && est.forma && e.target.closest('[data-campo]')) return escribeForma(e, est.forma); if (viva && viva.escribe) viva.escribe(e, est); });
addEventListener('hashchange', pinta);
pinta();
