// Buzón on real data: #/buzon, and #/buzon/<message> with that message open on the computer (p12 a question, n5 a note, a0 a notice).
import { buzon_comp, buzon_tel } from './kit/fv.js';
import { buzonComp, buzonTel } from './buzon.js';
import { sinCuenta } from './ruta.js';
import { guarda } from './vivo.js';
import { manda, tocado } from './vista.js';

const num = (k) => Number(String(k).slice(1));
export const buzon = { nombre: 'Buzón', ficha: true,
  pinta(D, est, tel) {
    // The first time the person a question or a note is for opens the Buzón, Spark notes that it was seen, when and on what.
    if (!D.yo.admin && !est.visto && [...(D.preguntas || []), ...(D.notas || [])].some((x) => !x.vista)) { est.visto = true;
      guarda('buzon/visto', { tel }).then(() => { if (est.pintar && (document.activeElement || {}).tagName !== 'TEXTAREA') est.pintar(); }).catch(() => {}); }
    if (tel) return buzon_tel(buzonTel(D, est))[1];
    est.d = buzonComp(D, { ...est, elegida: est.cerrada ? null : est.arg || undefined });
    return buzon_comp({ ...est.d, panel: est.panel || '' });
  },
  escribe(e, est) {
    const sec = e.target.closest('section[data-k]');
    if (sec) (est.resp = est.resp || {})[sec.dataset.k] = e.target.value;                                    // phone: the answer to one question
    else if (e.target.id === 'r1' && est.d) (est.resp = est.resp || {})[num(est.d.elegida)] = e.target.value;  // computer: the answer to the one open
    else if (e.target.id === 'nt') est.nota = e.target.value;
  },
  toca(e, est, tel, va, abre) {
    const { b, t, grupo } = tocado(e), R = (est.resp = est.resp || {}), E = (est.error = est.error || {});
    const responde = (id) => { const v = String(R[id] || '').trim(); if (!v) { E[id] = 'Escribe tu respuesta.'; return true; }
      return manda(est, 'preguntas/responder', { id: Number(id), respuesta: v }, (m) => { E[id] = m; }, () => { delete R[id]; delete E[id]; }); };
    if (tel) {
      const sec = e.target.closest('section[data-k]');
      if (sec && t === 'Responder') return responde(sec.dataset.k);
      if (t === 'Nueva pregunta') { abre('pregunta'); return false; }
      if (grupo) { est.filtro = sinCuenta(t); return true; }
      return undefined;
    }
    const fila = e.target.closest('tr[data-k]'), d = est.d || {}, limpia = () => Object.assign(est, { cerrada: false, nota: '', errorNota: '', quitar: '' });
    if (fila) { limpia(); location.replace(`#/buzon/${fila.dataset.k}`); return false; }
    if (b && b.closest('aside')) { const k = d.elegida, id = num(k);
      if (b.getAttribute('aria-label') === 'Cerrar') { limpia(); est.cerrada = true; location.replace('#/buzon'); return false; }
      if (t === 'Responder') return responde(id);
      if (t === 'Mandar nota') { const v = String(est.nota || '').trim(); if (!v) { est.errorNota = 'Escribe la nota.'; return true; }
        return manda(est, 'admin/notas', { para: d.para, texto: v }, (m) => { est.errorNota = m; }, () => { est.nota = ''; est.errorNota = ''; }); }
      if (t === 'Reabrir') return manda(est, 'admin/preguntas', { reabrir: id }, () => {});
      if (t === 'Cambiar la pregunta') { abre('cambiar'); return false; }
      if (t === 'Recordarle por WhatsApp') { window.open(`https://wa.me/?text=${encodeURIComponent(d.wa)}`, '_blank', 'noopener'); return false; }
      if (/^Quitar la (pregunta|nota)$/.test(t)) { est.quitar = k; return true; }                 // removing asks for a second tap
      if (t === 'Toca otra vez para quitarla') return manda(est, k[0] === 'p' ? 'admin/preguntas' : 'admin/notas', { borrar: id }, () => {}, () => { limpia(); location.replace('#/buzon'); });
      if (/^Ver todo lo de /.test(t)) { limpia(); est.persona = t.replace('Ver todo lo de ', ''); return true; }
      if (d.ir && b.tagName === 'BUTTON' && !grupo) { va(d.ir); return false; }                   // a notice: its one button opens what it points at
      return false;
    }
    if (t === 'Nueva pregunta') { abre('pregunta'); return false; }
    if (!grupo) return undefined;
    limpia(); if (est.arg) location.replace('#/buzon');
    if ([...grupo.children].some((x) => x.textContent.trim() === 'Equipo')) est.persona = t === 'Equipo' ? '' : t; else est.filtro = sinCuenta(t);
    return true;
  } };
