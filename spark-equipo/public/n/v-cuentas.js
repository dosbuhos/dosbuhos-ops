// Cuentas on real data. Seguimiento: #/cuentas/seguimiento, and #/cuentas/seguimiento/<account> with that account's card
// open (a sheet on the phone, the card on the right on the computer). The contact form opens on it (+contacto).
import { ficha_tel, seguimiento_comp, seguimiento_tel } from './kit/fv.js';
import { fichaTel, segComp, segTel } from './cuentas.js';
import { sinCuenta } from './ruta.js';
import { tocado } from './vista.js';

const enc = encodeURIComponent;
// A Mexican number has ten digits; WhatsApp wants the country in front.
const wa = (tel) => `https://wa.me/${tel.length === 10 ? '52' : ''}${tel}`;
const llama = (tel, como) => { if (como === 'WhatsApp') window.open(wa(tel), '_blank', 'noopener'); else location.href = `tel:${tel}`; };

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
