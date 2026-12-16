// The new Spark app, behind the preview (src/previa.js). For now it paints the approved screens of the canvas with the
// kit's own code and the canvas sample; each stage replaces one screen's sample with what /api/* answers.
//   #/                opens Inicio (phone or computer) of the sample
//   #/pantallas       the list of screens
//   #/ver/<frame>     one screen as the app shows it (full width on a phone); the bar, the page tabs, the plus and
//                     the "Más" sheet lead from one sample screen to the next (ruta.js)
//   #/marco/<frame>   one screen with the exact geometry of its reference frame: what diseno/comparar measures
//   #/tareas          a screen on real data (VIVAS below lists them): the same kit code, fed what /api/data answers
import { PHONES, DESKS } from './kit/marcos.js';
import { BASE, CHEV } from './kit/fl.js';
import { ic, logo, serif_h1 } from './kit/lib.js';
import { tarea_tel, tareas_comp, tareas_tel } from './kit/fv.js';
import { aEleccion, aHoja, aPestana, aSeccion, enHoja, enOrden, inicio, sinCuenta } from './ruta.js';
import { datos, guarda, quien, tareaTel, tareasComp, tareasTel } from './vivo.js';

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
// it (est). toca: what a tap changes on it; it answers true when the screen has to be painted again.
const texto = (e) => e.textContent.replace(/\s+/g, ' ').trim();
// Saving from a live screen: once at a time, and what the server says when it refuses goes under the field.
async function salva(est, ruta, cuerpo, luego) {
  if (est.guardando) return false;
  est.guardando = true;
  try { await guarda(ruta, cuerpo); est.error = ''; if (luego) luego(); } catch (err) { est.error = err.message; } finally { est.guardando = false; }
  return true;
}
const VIVAS = {
  // #/tareas, and #/tareas/<id> with that task open: its sheet on the phone, its card on the computer
  '#/tareas': { nombre: 'Tareas', tel: 'f_p_tareas', comp: 'f_d_tareas',
    pinta(D, est, tel) {
      if (!tel) return tareas_comp(tareasComp(D, { ...est, elegida: est.arg ? Number(est.arg) : est.cerrada ? null : undefined }));
      const hoja = est.arg ? tareaTel(D, Number(est.arg), est) : null;
      return hoja ? tarea_tel(hoja)[1] : tareas_tel(tareasTel(D, est))[1];
    },
    async toca(e, est, tel) {
      const b = e.target.closest('button, a'), t = b ? texto(b) : '', id = Number(est.arg), nota = () => ((document.getElementById('res') || {}).value || '').trim();
      const cierra = () => { const n = nota(); if (!n) { est.error = 'Escribe qué resultó.'; return true; } return salva(est, 'tareas/hecha', { id, nota: n }, () => { est.cierre = false; est.nota = ''; }); };
      if (tel) {
        const fila = e.target.closest('[data-k]');
        if (fila && b) { est.y = scrollY; est.foco = /^Marcar hecha/.test(b.getAttribute('aria-label') || ''); location.hash = `#/tareas/${fila.dataset.k}`; return false; }
        if (est.arg && b) {      // the sheet of one task
          if (b.getAttribute('aria-label') === 'Cerrar') { history.length > 1 ? history.back() : (location.hash = '#/tareas'); return false; }
          if (t === 'Marcar hecha') return cierra();
          if (t === 'Reabrir') return salva(est, 'tareas/hecha', { id, deshacer: true });
          if (['Alta', 'Normal', 'Baja'].includes(t)) return salva(est, 'admin/tareas', { id, prioridad: t });
          return false;
        }
        const grupo = b && b.tagName === 'BUTTON' && !b.closest('nav, header') ? b.parentElement : null;
        if (grupo && grupo.querySelector(':scope > [aria-pressed="true"]')) { est.filtro = sinCuenta(t); return true; }
        if (b && b.tagName === 'A' && /^Ver las? /.test(t)) { est.todas = true; return true; }
        return false;
      }
      const fila = e.target.closest('tr[data-k]'), enFicha = b && b.closest('aside');
      if (fila) { Object.assign(est, { cierre: false, nota: '', error: '', cerrada: false }); location.replace(`#/tareas/${fila.dataset.k}`); return false; }
      if (enFicha) {
        if (b.getAttribute('aria-label') === 'Cerrar') { est.cerrada = true; est.cierre = false; location.replace('#/tareas'); return false; }
        if (t === 'Marcar hecha') { if (!est.cierre) { est.cierre = true; est.foco = true; est.error = ''; return true; } return cierra(); }
        if (t === 'Cancelar') { est.cierre = false; est.nota = ''; est.error = ''; return true; }
        if (t === 'Reabrir' && id) return salva(est, 'tareas/hecha', { id, deshacer: true });
        if (['Alta', 'Normal', 'Baja'].includes(t) && id) return salva(est, 'admin/tareas', { id, prioridad: t });
        return false;
      }
      const grupo = b && b.tagName === 'BUTTON' && !b.closest('nav, header') ? b.parentElement : null;
      if (!grupo) return false;
      const n = sinCuenta(t), limpia = () => { Object.assign(est, { cierre: false, nota: '', error: '', cerrada: false }); if (est.arg) location.replace('#/tareas'); };
      if (grupo.querySelector(':scope > [aria-pressed="true"]')) {      // the two rows of choices: whose, and in what state
        if (['Por hacer', 'Alta', 'Vencidas', 'Hechas'].includes(n)) est.estado = n; else est.persona = n === 'Todos' ? '' : n;
        limpia(); return true;
      }
      if (t === 'Todas las campañas' || / · \d+$/.test(t)) { est.campana = t === 'Todas las campañas' ? '' : n; limpia(); return true; }
      return false;
    } },
};
const REAL = Object.fromEntries(Object.entries(VIVAS).flatMap(([ruta, v]) => [[v.tel, ruta], [v.comp, ruta]]));
let viva = null, est = {};

async function pintaViva(v, desdeArriba) {
  const tel = esTel();
  let D;
  try { D = await datos(); } catch (e) {
    app.innerHTML = `<div style="${BASE} min-height: 100dvh; padding: 28px 16px;"><p style="font-weight: 700; font-size: 17px;">No se pudo cargar.</p>`
      + `<p style="color: #655f56; margin-top: 4px;">${e.status === 401 || e.status === 403 ? 'Entra por el Hub: apps.dosbuhos.com.' : 'Revisa tu conexión e inténtalo otra vez.'}</p>`
      + '<p style="margin-top: 14px;"><a href="" style="font-weight: 650;">Reintentar</a></p></div>';
    return;
  }
  rol = quien(D.yo).rol; actual = { ...POR.get(tel ? v.tel : v.comp), rol };
  doc.className = `vista ${tel ? 'tel' : 'comp'}`;
  document.title = `${v.nombre} · Spark`;
  const sale = v.pinta(D, est, tel), [, , raiz, cuerpo] = tel ? [0, 0, `${BASE} width: 100%; min-height: 100dvh; display: flex; flex-direction: column; position: relative;`, sale] : sale.match(PAG);
  app.innerHTML = `<div class="marco" style="${raiz}">\n${cuerpo}\n</div>`;
  if (desdeArriba) scrollTo(0, 0);
  const res = document.getElementById('res');
  if (res && est.foco) { res.focus(); est.foco = false; }
}
let actual = null;      // the frame in view, when one is
// Whose app is being walked: Dirección's or a rep's. Set by the screen the walk starts from (the first one, or one picked
// from the list); taps keep it, also across the screens drawn for one role only.
let rol = 'dir', fijaRol = true;

async function pinta() {
  const [, base, arg] = location.hash.match(/^(#\/[a-z]+)(?:\/(\w+))?$/) || [], antes = viva;
  viva = VIVAS[base] || null;
  if (viva) {
    if (viva !== antes) est = {};
    const abre = est.arg !== arg; est.arg = arg || '';
    await pintaViva(viva, viva !== antes || (abre && esTel() && !!arg));
    if (abre && !arg && esTel() && est.y) scrollTo(0, est.y);      // back from a task's sheet: the list where it was
    doc.dataset.listo = location.hash; return;
  }
  if (!/^#\/(marco|ver|pantallas)\b/.test(location.hash)) { location.replace(`#/ver/${inicio(MARCOS, esTel()).marco}`); return; }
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
  const yo = { ...actual, rol };
  if (viva && await viva.toca(e, est, esTel())) return pintaViva(viva);
  if (viva && (e.target.closest('[data-k], aside') || (est.arg && esTel()))) return;      // a live screen answers its own taps
  const b = e.target.closest('button, a'); if (!b) return;
  const etiqueta = b.getAttribute('aria-label') || '', texto = b.textContent.replace(/\s+/g, ' ').trim(), ir = (m) => { if (m && m.marco !== actual.marco) location.hash = REAL[m.marco] || `#/ver/${m.marco}`; };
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
// what is being typed survives a repaint of the screen
app.addEventListener('input', (e) => { if (viva && e.target.id === 'res') { est.nota = e.target.value; } });
addEventListener('hashchange', pinta);
pinta();
