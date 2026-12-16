// Cuentas on real data. Seguimiento: #/cuentas/seguimiento, and #/cuentas/seguimiento/<account> with that account's card
// open (a sheet on the phone, the card on the right on the computer). The contact form opens on it (+contacto).
// Cobranza: #/cuentas/cobranza, and #/cuentas/cobranza/<client> with what that client owes; +cobro registers a follow-up.
// Cómo va cada una: #/cuentas/comova; a client with an account in the CRM leads to that account's card.
// Directorio: #/cuentas/directorio, and #/cuentas/directorio/<line> with that line open: its own card on the computer, the
// account's card on the phone. +cuenta_nueva, +cuenta (what is known of it) and +encuesta open on it.
import { ficha_tel, seguimiento_comp, seguimiento_tel } from './kit/fv.js';
import { cobranza_comp, cobranza_tel, cobro_ficha_tel, comova_comp, comova_tel, directorio_comp, directorio_tel } from './kit/fw.js';
import { fichaTel, segComp, segTel, claveDe, deDirectorio } from './cuentas.js';
import { dirComp, dirTel, lineaPorClave, mensajeEncuesta, pendienteDe, ligaDe } from './directorio.js';
import { mandaEncuesta } from './formas.js';
import { guarda, paraWa, primerTel } from './vivo.js';
import { cobComp, cobFichaTel, cobTel } from './cobranza.js';
import { comovaComp, comovaTel } from './comova.js';
import { sinCuenta } from './ruta.js';
import { tocado } from './vista.js';

const enc = encodeURIComponent;
// WhatsApp wants the country in front of the number (vivo.js: paraWa); a call takes the number as it is.
const llama = (tel, como) => { if (como === 'WhatsApp') window.open(`https://wa.me/${paraWa(tel)}`, '_blank', 'noopener'); else location.href = `tel:${primerTel(tel)}`; };

// The accounts opened last, kept by this browser: the Registrar menu offers them first to Dirección.
const recuerda = (k) => { try { const L = JSON.parse(localStorage.getItem('spark.recientes') || '[]').filter((x) => x !== k); L.unshift(k); localStorage.setItem('spark.recientes', JSON.stringify(L.slice(0, 6))); } catch (e) { /* no storage here */ } };

export const seguimiento = { nombre: 'Seguimiento', ficha: true,
  pinta(D, est, tel) {
    const clave = est.arg ? decodeURIComponent(est.arg) : '';
    if (clave) recuerda(clave);
    if (!tel) { est.d = segComp(D, { ...est, elegida: est.cerrada ? null : clave || undefined }); return seguimiento_comp({ ...est.d, panel: est.panel || '' }); }
    est.f = clave ? fichaTel(D, clave, est) : null;
    return est.f ? ficha_tel(est.f)[1] : seguimiento_tel(segTel(D, est))[1];
  },
  toca(e, est, tel, va, abre) {
    const { b, t, grupo } = tocado(e), limpia = () => Object.assign(est, { cerrada: false, todo: false, guardado: false });
    if (est.guardado && b) est.guardado = false;      // the "saved" bar leaves with the next tap
    if (tel) {
      if (est.f && b) {      // the card of one account
        if (b.getAttribute('aria-label') === 'Cerrar') { limpia(); if (history.length > 1) history.back(); else location.hash = '#/cuentas/seguimiento'; return false; }
        if (t === 'Registrar contacto') { abre('contacto'); return false; }
        if (t === 'WhatsApp' || t === 'Llamar') { llama(est.f.tel, t); return false; }
        if (/^Ver los \d+ registros$/.test(t)) { est.todo = true; return true; }
        if (t === 'Editar') { abre('cuenta'); return false; }
        if (t === 'Enviar encuesta') { abre('encuesta'); return false; }
        return true;
      }
      if (t === 'Verlas') { est.filtro = 'Al día'; return true; }
      if (/^Ver las \d+ restantes$/.test(t)) { est.todas = true; return true; }
      if (grupo) { est.filtro = sinCuenta(t); est.todas = false; return true; }
      return undefined;
    }
    const fila = e.target.closest('tr[data-k]'), d = est.d || {};
    if (fila) { limpia(); location.replace(`#/cuentas/seguimiento/${enc(fila.dataset.k)}`); return false; }
    if (b && b.closest('aside')) {
      if (b.getAttribute('aria-label') === 'Cerrar') { limpia(); est.cerrada = true; location.replace('#/cuentas/seguimiento'); return false; }
      if (t === 'Registrar contacto') { if (!est.arg) location.replace(`#/cuentas/seguimiento/${enc(d.elegida)}`); abre('contacto'); return false; }
      if (t === 'WhatsApp' || t === 'Llamar') { llama(d.tel, t); return false; }
      if (/^Ver los \d+ registros$/.test(t)) { est.todo = true; return true; }
      if (/^Hacerle una tarea a /.test(t)) { va('#/tareas/+tarea', { persona: d.de, cuenta: d.cuenta }); return false; }
      return true;
    }
    if (!grupo) return undefined;
    limpia(); est.todas = false; if (est.arg) location.replace('#/cuentas/seguimiento');
    if ([...grupo.children].some((x) => x.textContent.trim() === 'Equipo')) est.persona = t === 'Equipo' ? '' : t; else est.filtro = sinCuenta(t);
    return true;
  } };

export const cobranza = { nombre: 'Cobranza', ficha: true,
  pinta(D, est, tel) {
    const cliente = est.arg ? decodeURIComponent(est.arg) : '';
    if (!tel) { est.d = cobComp(D, { ...est, elegida: est.cerrada ? null : cliente || undefined }); return cobranza_comp({ ...est.d, panel: est.panel || '' }); }
    est.f = cliente ? cobFichaTel(D, cliente, est) : null;
    return est.f ? cobro_ficha_tel(est.f)[1] : cobranza_tel(cobTel(D, est))[1];
  },
  toca(e, est, tel, va, abre) {
    const { b, t, grupo } = tocado(e), base = '#/cuentas/cobranza';
    if (tel) {
      if (est.f && b) {      // what one client owes
        if (b.getAttribute('aria-label') === 'Cerrar') { if (history.length > 1) history.back(); else location.hash = base; return false; }
        if (t === 'Registrar gestión') { abre('cobro'); return false; }
        if (t === 'WhatsApp' || t === 'Llamar') { llama(est.f.tel, t); return false; }
        return undefined;
      }
      if (/^Ver los \d+ restantes$/.test(t)) { est.todas = true; return true; }
      if (grupo) { est.filtro = sinCuenta(t); est.todas = false; return true; }
      return undefined;
    }
    const fila = e.target.closest('tr[data-k]'), d = est.d || {};
    if (fila) { est.cerrada = false; location.replace(`${base}/${enc(fila.dataset.k)}`); return false; }
    if (b && b.closest('aside')) {
      if (b.getAttribute('aria-label') === 'Cerrar') { est.cerrada = true; location.replace(base); return false; }
      if (t === 'Registrar gestión') { if (!est.arg) location.replace(`${base}/${enc(d.elegida)}`); abre('cobro'); return false; }
      if (t === 'WhatsApp' || t === 'Llamar') { llama(d.tel, t); return false; }
      if (t === 'Abrir la ficha de la cuenta') { va(d.irCuenta); return false; }
      return true;
    }
    if (!grupo) return undefined;
    est.cerrada = false; if (est.arg) location.replace(base);
    if ([...grupo.children].some((x) => x.textContent.trim() === 'Equipo')) est.persona = t === 'Equipo' ? '' : t; else est.filtro = sinCuenta(t);
    return true;
  } };

export const comova = { nombre: 'Cómo va cada una',
  pinta: (D, est, tel) => (tel ? comova_tel(comovaTel(D, est))[1] : comova_comp(comovaComp(D, est))),
  toca(e, est, tel) {
    const { t, grupo } = tocado(e);
    if (/^Ver las? \d+$/.test(t)) { est.todas = true; return true; }
    if (!grupo) return undefined;
    est.todas = false;
    if (!tel && [...grupo.children].some((x) => x.textContent.trim() === 'Equipo')) est.persona = t === 'Equipo' ? '' : t; else est.filtro = sinCuenta(t);
    return true;
  } };

// What is typed in the search of a list narrows it: the screen is drawn again and the field keeps the cursor.
async function busca(e, est) {
  if (e.target.id !== 'busca-dir') return;
  est.busca = e.target.value; est.todas = false; await est.pintar();
  const i = document.getElementById('busca-dir'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
}
export const directorio = { nombre: 'Directorio', ficha: true, escribe: busca,
  pinta(D, est, tel) {
    const k = est.arg ? decodeURIComponent(est.arg) : '', base = '#/cuentas/directorio';
    if (!tel) { est.d = dirComp(D, { ...est, elegida: est.cerrada ? null : k || undefined }); est.linea = est.d.elegida ? lineaPorClave(D, est.d.elegida) : null;
      est.pend = est.linea ? pendienteDe(D, est.linea.nombre) : null; est.msj = est.linea ? mensajeEncuesta(D, est.linea, !!est.pend) : ''; est.liga = est.pend ? ligaDe(D, est.pend) : '';
      return directorio_comp({ ...est.d, panel: est.panel || '' }); }
    // on the phone a line of the book opens the account's own card
    const d = k ? lineaPorClave(D, k) : null, s = d ? deDirectorio(D, d) : null;
    est.clave = s ? claveDe(D, s) : ''; est.f = s ? fichaTel(D, est.clave, est) : null;
    if (k && !est.f) { location.replace(base); return ''; }
    return est.f ? ficha_tel(est.f)[1] : directorio_tel(dirTel(D, est))[1];
  },
  toca(e, est, tel, va, abre) {
    const { b, t, grupo } = tocado(e), base = '#/cuentas/directorio';
    if (tel) {
      if (est.f && b) {      // the card of the account behind the line
        if (b.getAttribute('aria-label') === 'Cerrar') { est.todo = false; if (history.length > 1) history.back(); else location.hash = base; return false; }
        if (t === 'Registrar contacto') { va(`#/cuentas/seguimiento/${enc(est.clave)}/+contacto`); return false; }
        if (t === 'WhatsApp' || t === 'Llamar') { llama(est.f.tel, t); return false; }
        if (/^Ver los \d+ registros$/.test(t)) { est.todo = true; return true; }
        if (t === 'Editar') { abre('cuenta'); return false; }
        if (t === 'Enviar encuesta') { abre('encuesta'); return false; }
        return true;
      }
      if (/^Ver las \d+$/.test(t)) { est.todas = true; return true; }
      if (grupo) { est.filtro = sinCuenta(t); est.todas = false; return true; }
      return undefined;
    }
    const fila = e.target.closest('tr[data-k]'), d = est.d || {};
    if (fila) { est.cerrada = false; location.replace(`${base}/${enc(fila.dataset.k)}`); return false; }
    if (b && b.closest('aside')) {
      const abierta = () => { if (!est.arg) location.replace(`${base}/${enc(d.elegida)}`); };
      if (b.getAttribute('aria-label') === 'Cerrar') { est.cerrada = true; location.replace(base); return false; }
      if (t === 'WhatsApp' || t === 'Llamar') { llama(d.tel, t); return false; }
      if (t === 'Editar') { abierta(); abre('cuenta'); return false; }
      if (t === 'Cambiar el mensaje') { abierta(); abre('encuesta'); return false; }
      if (t === 'Abrir su seguimiento') { va(d.irCuenta); return false; }
      if (/^(Volver a enviar|Enviar) por WhatsApp$/.test(t) && est.linea) {      // the window opens now, while the tap is still the person's; the link arrives a moment later
        const w = window.open('', '_blank'), linea = est.linea, texto = est.msj;
        if (est.liga) { mandaEncuesta(est.liga, texto, 'WhatsApp', linea, w); return false; }      // still waiting for its answer: the same survey goes again
        guarda('encuestas', { cliente: linea.nombre, persona: linea.vendedor || '' }).then((r) => { mandaEncuesta(r.url, texto, 'WhatsApp', linea, w); est.pintar(); }, () => { if (w) w.close(); est.pintar(); });
        return false; }
      return true;
    }
    if (t === 'Nueva cuenta') { if (est.arg) location.replace(base); abre('cuenta_nueva'); return false; }
    if (/^Ver las \d+$/.test(t)) { est.todas = true; return true; }
    if (/^Ver los \d+$/.test(t)) { est.usa = true; return true; }
    if (!grupo) return undefined;
    est.cerrada = false; est.todas = false; if (est.arg) location.replace(base);
    est.filtro = sinCuenta(t);
    return true;
  } };
