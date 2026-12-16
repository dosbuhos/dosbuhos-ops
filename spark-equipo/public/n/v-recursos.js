// Recursos on real data.
//   #/recursos/materiales[/<material>|/reglas]   the sales materials by kind (a row opens one: open it, copy its link, send it
//                                                by WhatsApp), and the team's rules. +material (administrators)
//   #/recursos/donde                             where Dos Búhos is sold (on the phone, a chip of the materials)
//   #/recursos/premios[/v<wine>]                 the awards, by wine or by contest; a wine opens with everything it won
// The search of the band looks through what the page lists.
import { recursos_comp, recursos_tel, donde_comp, premios_comp, premios_tel, premio_vino } from './kit/fr.js';
import { ficha_tel } from './kit/fz.js';
import { recursosComp, recursosTel, materialTel, materialDe, dondeComp, premiosComp, vinoTel, textoPremios, textoDonde, PREMIOS_PDF, FICHAS_PDF, HOLA } from './recursos.js';
import { sinCuenta } from './ruta.js';
import { buzon } from './vivo.js';
import { tocado, salva } from './vista.js';

const enc = encodeURIComponent, ML = '#/recursos/materiales', DL = '#/recursos/donde', PL = '#/recursos/premios';
const atras = (base) => { if (history.length > 1) history.back(); else location.hash = base; };
const abreLiga = (u) => window.open(u, '_blank', 'noopener');
const whatsapp = (texto) => abreLiga(`https://wa.me/?text=${enc(texto)}`);
async function copia(texto) { try { await navigator.clipboard.writeText(texto); return true; } catch (e) { return false; } }
// the search of the band: it keeps the cursor where it was after the page is painted again
async function busca(e, est) {
  if (e.target.id !== 'busca-rec') return;
  est.busca = e.target.value; est.todos = false; await est.pintar();
  const i = document.getElementById('busca-rec'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
}
// the two page tabs of Recursos, and on the computer the chip that is a page of its own (where we are sold)
function pestana(b, t, tel) {
  if (!b || !b.closest('nav') || b.closest('header nav, nav[aria-label="Secciones"]')) return false;
  if (t === 'Premios') { location.hash = PL; return true; }
  if (t === 'Materiales de venta') { location.hash = ML; return true; }
  return false;
}
const mandaMaterial = (m) => whatsapp(`${m.titulo.replace(/&amp;/g, '&')}: ${m.url}`);

// ---------------- Materiales de venta ----------------
export const materiales = { nombre: 'Materiales de venta', ficha: true, escribe: busca,
  pinta(D, est, tel) {
    if (est.para && !est.aplicado) { est.aplicado = true; if (est.para.filtro) est.filtro = est.para.filtro; }
    const k = est.arg ? decodeURIComponent(est.arg) : ''; est.D = D;
    if (tel) {
      est.f = k ? materialTel(D, k, est) : null;
      if (k && !est.f) location.replace(ML);
      return est.f ? ficha_tel(est.f)[1] : recursos_tel(recursosTel(D, est))[1];
    }
    est.d = recursosComp(D, { ...est, reglas: k === 'reglas', elegido: est.cerrada ? null : k && k !== 'reglas' ? k : undefined });
    return recursos_comp({ ...est.d, panel: est.panel || '' });
  },
  async toca(e, est, tel, va, abre) {
    const { b, t, grupo } = tocado(e), D = est.D, k = est.arg ? decodeURIComponent(est.arg) : '';
    if (b) { est.error = ''; if (est.copiado && t !== 'Copiar liga') est.copiado = ''; }
    if (pestana(b, t, tel)) return false;
    if (t === 'Agregar material') { abre('material'); return false; }
    // the team's rules
    if (/^Reglas del equipo/.test(t)) { location.hash = `${ML}/reglas`; return false; }
    const fila = e.target.closest('[data-k]'), m = fila ? materialDe(D, fila.dataset.k) : null;
    // a material's row: its button sends it, the rest opens it
    if (m && !(b && b.closest('aside'))) {
      if (b && /WhatsApp/.test(b.getAttribute('aria-label') || '')) { mandaMaterial(m); return false; }
      est.cerrada = false; if (tel) location.hash = `${ML}/${enc(m.k)}`; else location.replace(`${ML}/${enc(m.k)}`); return false;
    }
    if (!b) return undefined;
    // the card (on the phone, the sheet) of the material open
    if (tel ? !!est.f : !!b.closest('aside')) {
      if (b.getAttribute('aria-label') === 'Cerrar') { if (tel) { atras(ML); return false; } est.cerrada = true; if (est.arg) location.replace(ML); return true; }
      const el = materialDe(D, tel ? k : est.d.elegido); if (!el) return true;
      if (t === 'Abrir') { abreLiga(el.url); return false; }
      if (t === 'Mandar por WhatsApp') { mandaMaterial(el); return false; }
      if (t === 'Copiar liga') { est.copiado = (await copia(el.url)) ? el.k : ''; return true; }
      if (t === 'Quitar' && el.id) { est.quitar = el.k; return true; }
      if (/^Toca otra vez/.test(t) && el.id) return salva(est, 'admin/materiales', { borrar: el.id }, () => { est.quitar = null; location.replace(ML); });
      return true;
    }
    if (/^Ver los \d+$/.test(t)) { est.todos = true; return true; }
    if (!grupo) return undefined;
    const x = sinCuenta(t);
    if (x === 'Dónde nos venden' && !tel) { location.hash = DL; return false; }
    Object.assign(est, { filtro: x, todos: false, cerrada: false, busca: '' }); if (est.arg) location.replace(ML);
    return true;
  } };

// ---------------- Dónde nos venden ----------------
export const donde = { nombre: 'Dónde nos venden', escribe: busca,
  pinta(D, est, tel) {
    if (tel) return recursos_tel(recursosTel(D, { ...est, filtro: 'Dónde nos venden' }))[1];
    return donde_comp(dondeComp(D, est));
  },
  async toca(e, est, tel, va) {
    const { b, t, grupo } = tocado(e);
    if (b) est.copiado = false;
    if (pestana(b, t, tel)) return false;
    if (!b) return undefined;
    if (t === 'Copiar lista') { const s = b.closest('section'), h = s && s.querySelector('h2'); est.copiado = await copia(textoDonde(h ? h.textContent.replace(/\s+\d+.*$/, '').replace(/^(México|Estados Unidos): (.)/, (_, p, c) => `${p}: ${c.toUpperCase()}`) : '')); return true; }
    if (t === 'Copiar todo') { est.copiado = await copia(textoDonde('')); return true; }
    if (t === 'Abrir la tarjeta') { abreLiga(HOLA); return false; }
    if (t === 'Mandar por WhatsApp') { whatsapp(`Dónde comprar Dos Búhos: ${HOLA}`); return false; }
    if (/^Reglas del equipo/.test(t)) { location.hash = `${ML}/reglas`; return false; }
    if (!grupo) return undefined;
    const x = sinCuenta(t);
    if (x !== 'Dónde nos venden') { va(ML, { filtro: x }); return false; }
    return true;
  } };

// ---------------- Premios ----------------
export const premios = { nombre: 'Premios', ficha: true, escribe: busca,
  pinta(D, est, tel) {
    const k = est.arg ? decodeURIComponent(est.arg) : '', i = /^v\d+$/.test(k) ? Number(k.slice(1)) : null;
    if (tel) {
      est.w = i != null ? premio_vino(i) : null;
      return est.w ? ficha_tel(vinoTel(est.w, est))[1] : premios_tel(buzon(D), est.busca || '')[1];
    }
    est.d = premiosComp(D, { ...est, elegido: i == null ? est.elegido : i });
    est.w = premio_vino(est.d.elegido == null ? 0 : est.d.elegido);
    return premios_comp(est.d);
  },
  async toca(e, est, tel) {
    const { b, t } = tocado(e);
    if (b) est.copiado = false;
    if (pestana(b, t, tel)) return false;
    const fila = e.target.closest('[data-k^="v"]');
    if (fila && !(b && b.closest('aside'))) { if (tel) location.hash = `${PL}/${fila.dataset.k}`; else { est.elegido = Number(fila.dataset.k.slice(1)); location.replace(`${PL}/${fila.dataset.k}`); } return false; }
    if (!b) return undefined;
    if (tel && est.w && b.getAttribute('aria-label') === 'Cerrar') { atras(PL); return false; }
    if (b.parentElement && b.parentElement.getAttribute('aria-label') === 'Vista') { est.modo = t; est.todos = false; return true; }
    if (/^Ver los \d+ vinos$/.test(t)) { est.todos = true; return true; }
    const w = est.w;
    if (t === 'Copiar' && w) { est.copiado = await copia(textoPremios(w)); return true; }
    if (t === 'Mandar por WhatsApp' && w) { whatsapp(textoPremios(w)); return false; }
    if (t === 'Ver la ficha') { abreLiga(FICHAS_PDF); return false; }
    if (t === 'Copiar liga') { const li = b.closest('li'); est.copiado = await copia(PREMIOS_PDF[li && /English/.test(li.textContent) ? 1 : 0]); return true; }
    if (tel && /^(Premios y puntajes|Awards and scores)/.test(t)) { abreLiga(PREMIOS_PDF[/^Awards/.test(t) ? 1 : 0]); return false; }
    return undefined;
  } };
