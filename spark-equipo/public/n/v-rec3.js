// Recursos, third version (Eric, 17 Dec 2026): five pages, one per tab, with real photos instead of icons.
//   #/recursos/mandar                 the links a client gets (visit, restaurant, events, shop, club) and the person's card
//   #/recursos/vinos[/<slug>]         the wines; one opens as its sheet (phone) or its card (computer) as before
//   #/recursos/materiales[/<k>]       the documents with their covers, and the QR card's photos by category (open and close)
//   #/recursos/fotos/<i>              one photo category; a photo opens big, to send or open
//   #/recursos/premios[/v<i>]         the latest award, then each wine with its medals; a wine opens as before
//   #/recursos/donde                  where we are sold, by kind, city by city
// Sending opens WhatsApp with the text and the link; nothing is sent from Spark.
import { rec_mandar, rec_vinos, rec_materiales, rec_fotos, rec_foto, rec_premios, rec_donde } from './kit/fk.js';
import { vinos as vinosAntes } from './v-mandar.js';
import { materiales as materialesAntes, premios as premiosAntes } from './v-recursos.js';
import { recMandar, recVinos, recMateriales, recFotos, recFoto, recPremios, recDonde, GRUPOS_D, LIGAS, docs, textoListaPremios, textoGrupo } from './rec3.js';
import { kit } from './mandar.js';
import { premio_vino } from './kit/fr.js';
import { textoPremios } from './recursos.js';
import { tocado } from './vista.js';

const enc = encodeURIComponent;
// The pages kept from the second version (a wine's card, a material's card, a wine's awards) show the new tabs.
const NAV = '<nav style="display: flex; overflow-x: auto;">';
const navDe = (h) => { const i = h.indexOf(NAV); return i < 0 ? null : [i, h.indexOf('</nav>', i) + 6]; };
function conTabs(h, activo, D) {
  const a = h && navDe(h); if (!a) return h;
  const n = rec_donde(recDonde(D, false, ''))[1].replace('aria-current="page" ', '').replace(/border-bottom: 3px solid #f1ecdf; background: transparent; color: #f1ecdf; font-weight: 700/, 'border-bottom: 3px solid transparent; background: transparent; color: #b9b2a4; font-weight: 550');
  const b = navDe(n); if (!b) return h;
  const nav = n.slice(b[0], b[1]).replace(new RegExp(`<button type="button" style="([^"]*)border-bottom: 3px solid transparent; background: transparent; color: #b9b2a4; font-weight: 550([^"]*)">${activo}<`), `<button type="button" aria-current="page" style="$1border-bottom: 3px solid #f1ecdf; background: transparent; color: #f1ecdf; font-weight: 700$2">${activo}<`);
  return h.slice(0, a[0]) + nav + h.slice(a[1]);
}
const wa = (texto) => window.open(`https://wa.me/?text=${enc(texto)}`, '_blank', 'noopener');
const abre = (url) => window.open(url, '_blank', 'noopener');
async function copia(texto) { try { await navigator.clipboard.writeText(texto); return true; } catch (e) { return false; } }
const RUTA = { 'Para mandar': '#/recursos/mandar', Vinos: '#/recursos/vinos', 'Materiales y fotos': '#/recursos/materiales', Premios: '#/recursos/premios', 'Dónde nos venden': '#/recursos/donde' };
// a tab of the band: its page (the sections of the top bar are the shell's)
function pestana(b, t) {
  if (!b || !b.closest('nav, section') || b.closest('header nav, nav[aria-label="Secciones"], main')) return false;
  const r = RUTA[t]; if (!r) return false;
  if (location.hash.split('/').slice(0, 3).join('/') !== r) location.hash = r;
  return true;
}
// the choice in a filter's sheet ("Mostrar", "Familia"), or null
const eleccion = (e) => { const h = e.target.closest('[data-filtro-hoja] [role="dialog"] button:not([data-filtro-cierra])'); return h ? h.querySelector('span').textContent.trim() : null; };
const cierraFiltro = () => { for (const h of document.querySelectorAll('[data-filtro-hoja]')) h.style.display = 'none'; };

// The QR card's photo library (hola.dosbuhos.com/press/library), through the worker: once per visit.
let GALERIA = null, pidiendo = null;
export function galeria() {
  if (GALERIA) return Promise.resolve(GALERIA);
  if (!pidiendo) pidiendo = fetch('../api/fotos', { credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : Promise.reject(r))).then((g) => (GALERIA = g)).catch(() => { pidiendo = null; return false; });
  return pidiendo;
}

// ---------------- Para mandar ----------------
export const mandar = { nombre: 'Recursos',
  pinta(D, est, tel) { est.D = D; return rec_mandar(recMandar(D, tel))[1]; },
  toca(e, est) {
    // no waiting before window.open: the phone lets WhatsApp open only straight from the tap
    const { b, t } = tocado(e);
    if (pestana(b, t)) return false;
    const box = e.target.closest('[data-k]'), D = est.D; if (!b || !box || !D) return undefined;
    const x = box.dataset.k === 'tarjeta' ? kit(D).find((y) => y.k === 'tarjeta') : LIGAS(D).find((y) => y.k === box.dataset.k);
    if (!x) return undefined;
    if (b.hasAttribute('data-abrir')) { abre(x.url); return false; }
    if (b.hasAttribute('data-mandar')) { wa(`${x.texto}: ${x.url}`); return false; }
    return undefined;
  } };

// ---------------- Vinos ----------------
export const vinos = { nombre: 'Vinos', ficha: true,
  pinta(D, est, tel) {
    if (est.arg) return conTabs(vinosAntes.pinta(D, est, tel), 'Vinos', D);      // one wine: its sheet or its card, as before
    return rec_vinos(recVinos(D, tel, est.familia || 'Todas'))[1];
  },
  toca(e, est, tel) {
    if (est.arg) { const { b, t } = tocado(e); if (pestana(b, t)) return false; return vinosAntes.toca(e, est, tel); }
    const { b, t } = tocado(e);
    if (pestana(b, t)) return false;
    const f = eleccion(e); if (f) { est.familia = f; cierraFiltro(); return true; }
    const v = e.target.closest('[data-vino]');
    if (v) { est.cerrado = false; location.hash = `#/recursos/vinos/${v.dataset.vino}`; return false; }
    return undefined;
  } };

// ---------------- Materiales y fotos ----------------
export const materiales = { nombre: 'Materiales y fotos', ficha: true,
  pinta(D, est, tel) {
    // a material Dirección added (its card, with Quitar), or the form to add one on the computer: the second version's page
    if (est.arg || (!tel && est.panel)) return conTabs(materialesAntes.pinta(D, est, tel), 'Materiales y fotos', D);
    est.D = D;
    if (est.fotos && !GALERIA && !est.fallo) galeria().then((g) => { if (!g) est.fallo = true; if (est.pintar) est.pintar(); });
    return rec_materiales(recMateriales(D, tel, est.fotos, GALERIA || (est.fallo ? false : null)))[1];
  },
  async toca(e, est, tel, va, abreF) {
    if (est.arg || (!tel && est.panel)) { const { b, t } = tocado(e); if (pestana(b, t)) return false; return materialesAntes.toca(e, est, tel, va, abreF); }
    const { b, t } = tocado(e);
    if (pestana(b, t)) return false;
    if (t === 'Agregar material') { abreF('material'); return false; }
    if (t === 'Reglas del equipo') { location.hash = '#/recursos/materiales/reglas'; return false; }
    if (b && b.hasAttribute('data-fotos')) {
      est.fotos = !est.fotos;
      if (est.fotos && !GALERIA && !(await galeria())) est.fallo = true;
      return true;
    }
    const c = e.target.closest('[data-cat]'); if (c) { location.hash = `#/recursos/fotos/${c.dataset.cat}`; return false; }
    const fila = e.target.closest('[data-k]'); if (!fila) return undefined;
    const x = docs(est.D).find((y) => y.k === fila.dataset.k); if (!x || x.falta) return undefined;
    if (b && b.hasAttribute('data-abrir')) { abre(x.url); return false; }
    if (b && b.hasAttribute('data-mandar')) { wa(`${x.texto}: ${x.url}`); return false; }
    if (!b && /^m\d+$/.test(x.k)) { location.hash = `#/recursos/materiales/${enc(x.k)}`; return false; }      // its card: Dirección removes it there
    return undefined;
  } };

// ---------------- One photo category ----------------
export const fotos = { nombre: 'Fotos',
  pinta(D, est, tel) {
    const i = Number(est.arg);
    if (!GALERIA) { galeria().then((g) => { if (g) { if (est.pintar) est.pintar(); } else location.replace('#/recursos/materiales'); }); return rec_materiales(recMateriales(D, tel, true, null))[1]; }
    const c = GALERIA[i]; if (!c) { location.replace('#/recursos/materiales'); return ''; }
    const pag = rec_fotos(recFotos(D, tel, c))[1];
    return est.foto != null && c.items[est.foto] ? pag.replace(/<\/main>|$/, (m) => rec_foto(recFoto(c, est.foto)) + m) : pag;
  },
  toca(e, est) {
    const { b, t } = tocado(e), c = GALERIA && GALERIA[Number(est.arg)];
    if (pestana(b, t)) return false;
    if (b && b.hasAttribute('data-categorias')) { est.foto = null; if (history.length > 1) history.back(); else location.hash = '#/recursos/materiales'; return false; }
    const f = e.target.closest('[data-foto]'); if (f) { est.foto = Number(f.dataset.foto); return true; }
    if (!c || est.foto == null) return undefined;
    const F = recFoto(c, est.foto);
    if (b && b.hasAttribute('data-mandar-foto')) { wa(`Foto de Bodega Dos Búhos: ${F.url}`); return false; }
    if (b && b.hasAttribute('data-bajar-foto')) { abre(F.url); return false; }
    if ((b && b.hasAttribute('data-cerrar-foto')) || e.target.hasAttribute('data-foto-hoja')) { est.foto = null; return true; }
    return undefined;
  } };

// ---------------- Premios ----------------
export const premios = { nombre: 'Premios', ficha: true,
  pinta(D, est, tel) {
    if (est.arg) return conTabs(premiosAntes.pinta(D, est, tel), 'Premios', D);      // one wine with everything it won, as before
    return rec_premios(recPremios(D, tel))[1];
  },
  async toca(e, est, tel) {
    if (est.arg) { const { b, t } = tocado(e); if (pestana(b, t)) return false; return premiosAntes.toca(e, est, tel); }
    const { b, t } = tocado(e);
    if (pestana(b, t)) return false;
    if (b && b.hasAttribute('data-mandar-premios')) { wa(textoListaPremios()); return false; }
    const fila = e.target.closest('[data-k^="v"]'); if (!fila) return undefined;
    const i = Number(fila.dataset.k.slice(1));
    if (b && b.hasAttribute('data-mandar')) { wa(textoPremios(premio_vino(i))); return false; }
    location.hash = `#/recursos/premios/${fila.dataset.k}`; return false;
  } };

// ---------------- Dónde nos venden ----------------
export const donde = { nombre: 'Dónde nos venden',
  pinta(D, est, tel) { return rec_donde(recDonde(D, tel, est.grupo, est.copiado))[1]; },
  async toca(e, est) {
    const { b, t } = tocado(e);
    if (b) est.copiado = false;
    if (pestana(b, t)) return false;
    const g = eleccion(e); if (g) { est.grupo = g; cierraFiltro(); return true; }
    const grupo = GRUPOS_D.includes(est.grupo) ? est.grupo : GRUPOS_D[0];
    if (b && b.hasAttribute('data-mandar-lista')) { wa(textoGrupo(grupo)); return false; }
    if (b && b.hasAttribute('data-copiar-lista')) { est.copiado = await copia(textoGrupo(grupo)); return true; }
    return undefined;
  } };
