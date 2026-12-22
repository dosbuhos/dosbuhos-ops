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
import { datos, esc, quien, guarda } from './vivo.js';
import { abreForma, despuesForma, escribeForma, guardaForma, hojaTel, panelComp, tocaForma } from './forma.js';
import { FORMAS } from './formas.js';
import { ultimo } from './ultimo.js';
import { buzon } from './v-buzon.js';
import { seguimiento, cobranza, comova, directorio } from './v-cuentas.js';
import { mes as ventasMes, semanas as ventasSemanas, kpis as ventasKpis, efectividad as ventasEfect, confirmar as ventasConfirmar, viene as ventasViene } from './v-ventas.js';
import { leads as prospLeads, zonas as prospZonas, distribuidores as prospDistrib } from './v-prospectos.js';
import { lunes as planLunes, noventa as plan90, eventos as planEventos, estrategia as planEstrategia } from './v-plan.js';
import { iniciativas as planIni } from './v-ini.js';
import { embudo as prospEmbudo } from './v-embudo.js';
import { mandar as recMandar, vinos as recVinos, materiales as recMateriales, donde as recDonde, premios as recPremios, fotos as recFotos } from './v-rec3.js';
import { ajustes } from './v-ajustes.js';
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
  return `<div style="${BASE} min-height: 100dvh;"><header class="gal-top">${logo(21)}<span>Pantallas</span></header>`
    + `<section class="gal-banda"><p class="k">Para quien construye la app</p>${serif_h1('Pantallas', 27)}`
    + '<p class="t">Cada pantalla del lienzo, pintada por la app nueva con los datos de ejemplo. La barra, las pestañas, el más y el menú Más ya llevan de una pantalla a otra; lo demás todavía no responde ni lee los datos reales.</p>'
    + '<a href="#/">Recorrer la app desde Inicio</a><a href="../?hoy=1">Abrir la app de antes</a></section>'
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
  '#/prospectos/embudo': ['i_p_embudo', '', 'i_d_embudo'], '#/prospectos/leads': ['e_p_dir_leads', '', 'f_d_leads'], '#/prospectos/zonas': ['e_p_zonas', 'e_p_dir_zonas', 'f_d_zonas'], '#/prospectos/distribuidores': ['e_p_distrib', '', 'f_d_distrib'],
  '#/plan/lunes': ['e_p_dir_lunes', '', 'e_d_lunes'], '#/plan/90': ['h_p_plan', '', 'h_d_plan'], '#/plan/compromisos': ['e_p_dir_plan', '', 'f_d_plan'], '#/plan/eventos': ['e_p_eventos', '', 'f_d_eventos'],
  '#/plan/estrategia': ['e_p_estrategia', '', 'f_d_estrategia'],
  '#/recursos/materiales': ['f_p_recursos', '', 'e_d_recursos'], '#/recursos/donde': ['f_p_recursos', '', 'e_d_donde'], '#/recursos/premios': ['f_p_recursos', '', 'e_d_premios'],
  '#/ajustes': ['e_p_dir_ajustes', '', 'e_d_ajustes'],
  '#/recursos/mandar': ['j_p_mandar', '', 'j_d_mandar'], '#/recursos/vinos': ['j_p_vinos', '', 'j_d_vinos'], '#/recursos/fotos': ['f_p_recursos', '', 'e_d_recursos'],
};
const VIVAS = { '#/inicio': inicio, '#/tareas': tareas, '#/buzon': buzon, '#/cuentas/seguimiento': seguimiento, '#/cuentas/cobranza': cobranza, '#/cuentas/comova': comova, '#/cuentas/directorio': directorio,
  '#/ventas/mes': ventasMes, '#/ventas/semanas': ventasSemanas, '#/ventas/kpis': ventasKpis, '#/ventas/efectividad': ventasEfect, '#/ventas/confirmar': ventasConfirmar, '#/ventas/viene': ventasViene,
  '#/recursos/fotos': recFotos, '#/prospectos/embudo': prospEmbudo, '#/recursos/mandar': recMandar, '#/recursos/vinos': recVinos, '#/prospectos/leads': prospLeads, '#/prospectos/zonas': prospZonas, '#/prospectos/distribuidores': prospDistrib,
  '#/plan/lunes': planLunes, '#/plan/90': planIni, '#/plan/compromisos': plan90, '#/plan/eventos': planEventos, '#/plan/estrategia': planEstrategia,
  // the phone has one frame for the three pages of Recursos: the last of them here is where it leads (REAL), so Materiales goes last
  '#/recursos/premios': recPremios, '#/recursos/donde': recDonde, '#/recursos/materiales': recMateriales, '#/ajustes': ajustes };
// A route as its place and what is open on it: '#/tareas/28' is the place '#/tareas' with 28 open.
const lugarDe = (h) => { const P = String(h || '').split('/+')[0].split('/'); for (const n of [3, 2]) { const b = P.slice(0, n).join('/'); if (LUGARES[b]) return [b, P.slice(n).join('/')]; } return ['', '']; };
const formaDe = (h) => String(h || '').split('/+')[1] || '';
const marcoDe = (base, tel, r) => { const L = LUGARES[base]; return tel ? (r === 'dir' && L[1]) || L[0] : L[2]; };
const REAL = Object.fromEntries(Object.keys(VIVAS).flatMap((ruta) => LUGARES[ruta].filter(Boolean).map((m) => [m, ruta])));
let viva = null, est = {}, lleva = null;

async function pintaViva(v, desdeArriba) {
  const base = lugarDe(location.hash)[0];
  const tel = esTel();
  let D;
  try { D = await datos(); } catch (e) {
    app.innerHTML = `<div style="${BASE} min-height: 100dvh; padding: 28px 16px;"><p style="font-weight: 700; font-size: 17px;">No se pudo cargar.</p>`
      + `<p style="color: #655f56; margin-top: 4px;">${e.status === 403 && e.texto ? esc(e.texto) : e.status === 401 || e.status === 403 ? 'Entra por el Hub: apps.dosbuhos.com.' : 'Revisa tu conexión e inténtalo otra vez.'}</p>`
      + '<p style="margin-top: 14px;"><a href="" style="font-weight: 650;">Reintentar</a></p></div>';
    return;
  }
  rol = quien(D.yo).rol; fijaRol = false; actual = { ...POR.get(marcoDe(base, tel, rol)), rol };      // who is signed in decides whose app this is
  doc.className = `vista ${tel ? 'tel' : 'comp'}`;
  document.title = `${v.nombre} · Spark`;
  // A form open on this place (formas.js): a sheet on the phone; on the computer the place draws it where its card goes (est.panel).
  const id = formaDe(location.hash), def = FORMAS[id], ctx = { arg: est.arg, lugar: base, persona: est.persona || '', hora: new Date().toTimeString().slice(0, 5), ...(est.para || {}) };
  if (!def || (def.admin && !D.yo.admin) || (def.dueno && !D.yo.dueno) || (def.lugar && ![].concat(def.lugar).includes(base))) { est.forma = null; if (id) { location.replace(location.hash.split('/+')[0]); return; } }      // no such form, not this person's, or not of this place
  else if (!est.forma || est.forma.id !== id || est.forma.ctx.arg !== ctx.arg) est.forma = abreForma(def, id, D, ctx);
  const fo = est.forma, F = fo ? (fo.F = fo.def.arma(D, fo.ctx, fo.v)) : null;
  est.panel = F && !tel && !F.flota ? panelComp(F, fo.v, fo.errores) : '';
  // on the computer a menu (Registrar) hangs under the top bar: it goes right after the page's header
  const sale = F && tel ? hojaTel(F, fo.v, fo.errores) : F && F.flota ? v.pinta(D, est, tel).replace('</header>', `</header>${F.flota()}`) : v.pinta(D, est, tel);
  if (!sale) return;      // the place sent this person elsewhere (a page that is not his): the new address paints itself
  const [, , raiz, pagina] = tel ? [0, 0, `${BASE} width: 100%; min-height: 100dvh; display: flex; flex-direction: column; position: relative;`, sale] : sale.match(PAG);
  // On the computer a form of a page that has no card beside its list (def.encima: Ventas del mes, KPIs) opens over the page.
  const cuerpo = F && !tel && fo.def.encima ? `${pagina}\n<div class="encima" style="position: fixed; inset: 0; z-index: 40; background: rgba(28,26,24,.45); display: flex; justify-content: center; align-items: flex-start; padding: 88px 16px 24px; overflow: auto;"><div style="width: min(440px, 100%);">${est.panel}</div></div>` : pagina;
  const antes = app.querySelector('.pegada'), sy = antes && est.pintada === location.hash ? antes.scrollTop : 0; est.pintada = location.hash;
  app.innerHTML = `<div class="marco" style="${raiz}">\n${cuerpo}\n</div>`;
  // On the computer the card beside a list (v.ficha) stays in view down a long list, and scrolls by itself when it is taller
  // than the window (app.css: .pegada). Drawn again on the same address, it stays where it was read to.
  if (!tel && v.ficha) { const a = app.querySelector('.marco aside'); if (a) { a.parentElement.classList.add('pegada'); a.parentElement.scrollTop = sy; } }
  if (F) despuesForma(app, F);
  // a strip of page tabs wider than the phone (large system text) scrolls by itself so the active tab is in view
  for (const n of app.querySelectorAll('nav.pestanas')) { const c = n.querySelector('[aria-current="page"]'); if (c && n.scrollWidth > n.clientWidth) n.scrollLeft = Math.max(0, c.offsetLeft - n.offsetLeft - 16); }
  if (desdeArriba) scrollTo(0, 0);
  const res = document.getElementById('res');
  if (res && est.foco) { res.focus(); est.foco = false; }
  const bd = buscar && document.getElementById('busca-dir'); if (bd) { buscar = false; bd.focus(); }
}
let actual = null;      // the frame in view, when one is
let buscar = false;      // the top bar's magnifier was tapped: the Directorio's search takes the cursor when it is drawn
// Whose app is being walked: Dirección's or a rep's. Set by the screen the walk starts from (the first one, or one picked
// from the list); taps keep it, also across the screens drawn for one role only.
let rol = 'dir', fijaRol = true;

async function pinta() {
  const [base, arg] = lugarDe(location.hash), antes = viva;
  viva = VIVAS[base] || null;
  if (viva) {
    if (viva !== antes) { est = { pintar: () => pintaViva(viva), para: lleva }; lleva = null; }      // pintar: a live screen may ask to be painted again when something arrives later; para: what the place before handed over
    const abre = est.arg !== arg, forma = formaDe(location.hash), conForma = forma !== (est.enForma || ''); est.arg = arg || ''; est.enForma = forma;
    if (est.guardado && est.guardado !== location.hash) est.guardado = false;
    if (document.getElementById('aviso')) { if (!avisoEn) avisoEn = location.hash; else if (avisoEn !== location.hash) quitaAviso(); }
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
  if (!m) { document.title = 'Spark · pantallas'; app.innerHTML = lista(); } else {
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
  // the one filter control of a phone screen (kit: fl.p_chips): it opens its sheet; the veil or the cross closes it; a choice
  // closes it and goes on to the screen, which reads it as before
  const abreFiltro = e.target.closest('[data-filtro-abre]'), hojaF = e.target.closest('[data-filtro-hoja]');
  if (abreFiltro) { const h = abreFiltro.parentElement.querySelector('[data-filtro-hoja]'); if (h) h.style.display = 'flex'; return; }
  if (hojaF && (e.target === hojaF || e.target.closest('[data-filtro-cierra]'))) { hojaF.style.display = 'none'; return; }
  if (hojaF) hojaF.style.display = 'none';
  // notes on a task or an account (kit: fl.notas_bloque): its button saves what is written, the screen is drawn again with it
  const notas = e.target.closest('[data-notas]'), guardaNota = notas && e.target.closest('button');
  if (guardaNota && viva) {
    // a follow-up of the CRM closed from its account: what is written in the note is its answer
    // contact data found in the mail (src/correos.js): "Usar" puts it on the account, "No es" drops it
    const sug = e.target.closest('[data-sug]');
    if (sug) { try { await guarda('sugerencia', { id: Number(sug.dataset.sug), accion: sug.dataset.acc }); } catch (err) { (est.errNota = est.errNota || {})[`${notas.dataset.notas}|${notas.dataset.nk}`] = err.message; } return pintaViva(viva); }
    const segH = e.target.closest('[data-seg-hecho]');
    if (segH) { const clave = `${notas.dataset.notas}|${notas.dataset.nk}`, texto = (notas.querySelector('textarea').value || '').trim(), E = (est.errNota = est.errNota || {});
      if (!texto) { E[clave] = 'Escribe qué pasó en la nota y vuelve a tocar Hecho.'; return pintaViva(viva); }
      try { await guarda('tareas/hecha', { id: Number(segH.dataset.segHecho), nota: texto }); delete E[clave]; if (est.borrador) delete est.borrador[clave]; } catch (err) { E[clave] = err.message; }
      return pintaViva(viva); }
    const clave = `${notas.dataset.notas}|${notas.dataset.nk}`, texto = (notas.querySelector('textarea').value || '').trim(), E = (est.errNota = est.errNota || {});
    if (!texto) { E[clave] = 'Escribe la nota.'; return pintaViva(viva); }
    if (est.guardandoNota) return; est.guardandoNota = true;
    try { await guarda(notas.dataset.notas, notas.dataset.notas === 'notas/tarea' ? { id: Number(notas.dataset.nk), texto } : { cuenta: notas.dataset.nk, texto }); delete E[clave]; if (est.borrador) delete est.borrador[clave]; }
    catch (err) { E[clave] = err.message; } finally { est.guardandoNota = false; }
    return pintaViva(viva);
  }
  if (notas) return;      // a tap in the notes (the field) is theirs
  const yo = { ...actual, rol }, lleva = e.target.closest('[data-ir]'), enMenu = !!(viva && est.forma && est.forma.def.menu);
  if (lleva) { e.preventDefault(); if (enMenu) origen = est.bajo || '#/inicio'; return va(lleva.dataset.ir, null, enMenu); }      // from the Registrar menu the next step takes its place: back skips the menu
  // an open form takes the taps on it: a choice, its calendar, save, close. A tap outside the Registrar menu closes it.
  if (enMenu && !esTel() && !e.target.closest('[role="dialog"]')) return cierraForma();
  if (viva && est.forma && est.forma.def.encima && e.target.classList && e.target.classList.contains('encima')) return cierraForma();      // a tap on the veil around a form over the page
  if (viva && est.forma && (esTel() || e.target.closest(enMenu ? '[role="dialog"]' : 'aside'))) { const fo = est.forma, r = tocaForma(e, fo, fo.F, () => pintaViva(viva));
    if (r === 'pinta') return pintaViva(viva);
    if (r === 'cierra') return cierraForma();
    if (r === 'guarda') return guardaYa();
    if (r === 'segundo') return guardaYa(true);
    return; }
  // a live screen answers its own taps: true, it has to be painted again; false, it took the tap; nothing, the tap is the shell's
  if (viva) { const r = await viva.toca(e, est, esTel(), va, abreF); if (r === true) return pintaViva(viva); if (r === false) return; }
  // a number of the dark band with no place of its own: its chevron leads to the detail below it, on the same page
  { const st = e.target.closest('button'); if (viva && st && !st.closest('main, header, nav, [role="dialog"]') && st.closest('section') && st.querySelector('svg path[d="M9 6l6 6-6 6"]') && !st.closest('[data-ir]')) {
    const m = document.querySelector('.marco main') || st.closest('section').nextElementSibling; if (m) m.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; } }
  const b = e.target.closest('button, a'); if (!b) return;
  const etiqueta = b.getAttribute('aria-label') || '', texto = b.textContent.replace(/\s+/g, ' ').trim(), ir = (m, seccion) => { let a = m && (REAL[m.marco] || `#/ver/${m.marco}`);
    // Plan opens on the 90-day plan (its initiatives); Dirección's commitments are reached from there
    if (a && ((viva && a === '#/plan/compromisos') || (seccion && a.startsWith('#/plan/')))) a = '#/plan/90';
    if (a && seccion && a.startsWith('#/prospectos/')) a = '#/prospectos/embudo';      // and Prospectos on its pipeline
    if (a && seccion && a.startsWith('#/recursos/')) a = '#/recursos/mandar';      // and Recursos on what is sent most
    if (a && a !== location.hash && (viva || m.marco !== actual.marco)) location.hash = a; };
  if (etiqueta === 'Cerrar' || etiqueta === 'Cerrar sin guardar' || (b.tagName === 'A' && b.querySelector('path[d="M15 6l-6 6 6 6"]'))) return history.back();
  if (b.closest('nav[aria-label="Secciones"], header nav')) return ir(aSeccion(MARCOS, yo, texto), true);
  if (etiqueta === 'Más secciones') return ir(aHoja(MARCOS, yo, 'Más'));
  if (etiqueta === 'Buzón') return ir(aSeccion(MARCOS, yo, 'Buzón'));
  // the magnifier of the top bar: the Directorio's search, which finds an account, a person, a phone or a city
  if ((etiqueta === 'Buscar cuenta' || etiqueta === 'Buscar cuenta o material') && viva) { buscar = true; if (location.hash === '#/cuentas/directorio') { pinta(); } else location.hash = '#/cuentas/directorio'; return; }
  if (etiqueta === 'Registrar' || (b.closest('header') && texto === 'Registrar')) return viva ? abreF('registrar') : ir(aHoja(MARCOS, yo, 'Registrar'));
  if (b.closest('[role="dialog"]') && !b.closest('[data-filtro-hoja]')) return ir(enHoja(MARCOS, yo, texto), true);      // a filter's sheet is the page's own choice
  if (b.closest('nav')) return ir(aPestana(MARCOS, yo, texto));
  if (b.tagName === 'BUTTON' && !b.hasAttribute('aria-pressed') && b.parentElement.querySelector(':scope > [aria-pressed="true"]')) return ir(aEleccion(MARCOS, yo, texto));
}

// Saving the open form: once saved it closes and the place says so (est.guardado); if not, the form says why.
async function guardaYa(segundo = false) {
  const fo = est.forma; if (!fo) return;
  // A form that ends in another window (a survey goes out by WhatsApp) opens it now, while the tap still counts as the person's.
  const w = fo.def.ventana && fo.def.ventana(fo.v) ? window.open('', '_blank') : null, D = await datos();
  if (await guardaForma(fo, fo.F, D, segundo)) {
    if (fo.def.despues) fo.def.despues(fo.resp || {}, fo.v, D, fo.ctx, w);
    const a = fo.def.luego && fo.def.luego(fo.v, D, fo.ctx);      // where what was saved lives, when it is not the place under the form
    est.guardado = a || location.hash.split('/+')[0]; est.guardadoDe = fo.id;      // guardado: where it was saved, so the place says so there and nowhere else; guardadoDe: by which form
    // a contact: a note at the bottom says so and offers to correct it. Registered from the Registrar menu, the person goes
    // back to where they opened the menu (Inicio, their list) to go on with the next one (Carlos, 22 Dec).
    if (fo.id === 'contacto' || fo.id === 'corregir') { const u = ultimo();
      avisa(fo.id === 'corregir' ? 'Corrección guardada.' : `Contacto guardado${u ? ` · ${u.cuenta}` : ''}.`, fo.id === 'contacto' ? [['Corregir', corrige]] : []); }
    if (origen && fo.id === 'contacto') { const o = origen; origen = null; directo = false; est.guardado = false; return location.replace(o); }
    if (a) { directo = false; return location.replace(a); }
    return cierraForma(true);
  }
  if (w) w.close();
  await pintaViva(viva);
  // what is missing may be far from the button that was tapped: it is brought into view
  if (fo.errores._) { scrollTo({ top: 0, behavior: 'smooth' }); const c = app.querySelector('.pegada'); if (c) c.scrollTo({ top: 0, behavior: 'smooth' }); }
  else { const al = app.querySelector('[data-campo] [role="alert"]'); if (al) al.closest('[data-campo]').scrollIntoView({ block: 'center', behavior: 'smooth' }); }
}
// A form that could not leave for lack of signal is sent by itself when the signal is back.
addEventListener('online', () => { if (viva && est.forma && est.forma.errores._ === 'red') guardaYa(); });
// A form opens on the place in view, as one more step of the history (so "back" closes it); it closes by going back.
// Two cases have nothing to go back to and show what lies under the form instead: the app was entered on the form's own
// address (directo), and a form reached from somewhere else (the Registrar menu) was saved: what was saved is shown where it lives.
let directo = !!formaDe(location.hash);
function abreF(id) { directo = false; est.y = scrollY; est.bajo = location.hash.split('/+')[0]; location.hash = `${est.bajo}/+${id}`; }
// The Registrar menu's starting place, while a form reached from it is open: saved, the person goes back there.
let origen = null;
// The note at the bottom of the screen after a save (Contacto guardado · Corregir). Stays 12 seconds or until tapped.
let reloj = null, avisoEn = '';
// any move to another place or form takes the note away: it never sits over a form's buttons
const quitaAviso = () => { const n = document.getElementById('aviso'); if (n) n.remove(); clearTimeout(reloj); };
function avisa(texto, acciones = []) {
  avisoEn = '';      // set once the place it was shown on is drawn (see pinta)
  let n = document.getElementById('aviso');
  if (!n) { n = document.createElement('div'); n.id = 'aviso'; n.setAttribute('role', 'status'); document.body.appendChild(n); }
  n.style.cssText = 'position: fixed; left: 50%; transform: translateX(-50%); bottom: calc(76px + env(safe-area-inset-bottom)); z-index: 70; width: min(440px, calc(100% - 24px)); background: #261f1a; color: #f1ecdf; border-radius: 12px; box-shadow: 0 6px 24px rgba(0,0,0,.25); display: flex; align-items: center; gap: 10px; padding: 10px 10px 10px 16px; font: 600 15px/1.35 -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;';
  n.innerHTML = `<span style="flex: 1; min-width: 0;">${esc(texto)}</span>` + acciones.map(([t], i) => `<button type="button" data-aviso="${i}" style="min-height: 44px; padding: 0 14px; border: 0; border-radius: 9px; background: #f1ecdf; color: #261f1a; font: inherit; font-weight: 700;">${esc(t)}</button>`).join('')
    + '<button type="button" data-aviso="x" aria-label="Cerrar aviso" style="min-width: 44px; min-height: 44px; border: 0; background: transparent; color: #c9c4b7; font-size: 20px;">×</button>';
  n.onclick = (e) => { const b = e.target.closest('[data-aviso]'); if (!b) return; n.remove(); clearTimeout(reloj); if (b.dataset.aviso !== 'x') acciones[+b.dataset.aviso][1](); };
  clearTimeout(reloj); reloj = setTimeout(() => n.remove(), 10000);
}
// "Corregir": the correction form over the place in view when it has one there; otherwise on the account's card.
function corrige() { const u = ultimo(); if (!u) return; const [base] = lugarDe(location.hash);
  if (viva && [].concat(FORMAS.corregir.lugar).includes(base)) return abreF('corregir');
  va(`#/cuentas/seguimiento/${encodeURIComponent(u.cuenta)}/+corregir`); }
function cierraForma(guardado) { if (!guardado) origen = null; const sin = location.hash.split('/+')[0]; if (directo || (guardado && est.bajo !== sin)) { directo = false; location.replace(sin); } else history.back(); }
// To a place of the app: its live screen, or the canvas sample while it has none.
function va(ruta, para, enSuLugar) {
  const [base] = lugarDe(ruta); if (!base) return;
  if (est) est.y = scrollY; lleva = para || null;
  // to a form of the place in view: what it is about goes to that place's state at once (it is not left for a place to come)
  if (para && viva && est && base === lugarDe(location.hash)[0]) { est.para = para; lleva = null; }
  const a = VIVAS[base] ? ruta : `#/ver/${marcoDe(base, esTel(), rol)}`;
  // a form opened from a row of the place in view is one more step of the history, as with abreF: saved, it goes back to the list
  if (formaDe(a) && !enSuLugar && viva && base === lugarDe(location.hash)[0]) { directo = false; est.bajo = a.split('/+')[0]; }
  if (enSuLugar) location.replace(a); else location.hash = a;
}
app.addEventListener('click', toca);
// what is being typed survives a repaint of the screen
app.addEventListener('input', async (e) => {
  // a note being written survives a repaint: kept per task or account
  if (viva && est && e.target.matches('[data-notas] textarea')) { const n = e.target.closest('[data-notas]'); (est.borrador = est.borrador || {})[`${n.dataset.notas}|${n.dataset.nk}`] = e.target.value; return; }
  if (viva && est.forma && e.target.id === 'busca') {      // the search of the Registrar menu narrows its accounts: drawn again, the field keeps the cursor
    est.forma.v.busca = e.target.value; await pintaViva(viva);
    const i = document.getElementById('busca'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } return; }
  if (viva && est.forma && e.target.closest('[data-campo]')) return escribeForma(e, est.forma);
  if (viva && viva.escribe) viva.escribe(e, est);
});
// Esc closes the Registrar menu (a form stays: what was typed in it is not lost to a key)
addEventListener('keydown', (e) => { if (e.key === 'Escape' && viva && est.forma && (est.forma.def.menu || est.forma.def.encima)) cierraForma(); });
addEventListener('hashchange', pinta);
pinta();
