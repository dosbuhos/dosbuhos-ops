// Buzón on real data: #/buzon, and #/buzon/<message> with that message open on the computer (p12 a question, n5 a note, a0 a notice).
import { buzon_comp, buzon_tel } from './kit/fv.js';
import { por_confirmar, piden_tareas, respuesta_pide } from './kit/fg.js';
import { buzonComp, buzonTel } from './buzon.js';
import { sinCuenta } from './ruta.js';
import { guarda, esc, MES } from './vivo.js';
import { manda, tocado, salva } from './vista.js';
import { neto, peso } from './num.js';
import { TIPOS, motivo } from './confirmar.js';
import { respuestaPide } from './pide.js';

// What is answered right in the Buzón (kit/fg.js): a person's orders still to say what they are (a kind opens the
// order's form with it chosen), and for Dirección what people asked on their tasks (accept a date, answer a question).
const dm = (d) => `${+d.slice(8, 10)} ${MES[+d.slice(5, 7) - 1].slice(0, 3)}`;
export function arriba(D, est, tel) {
  const yo = D.yo, R = (D.revision || []).filter((r) => r.estado === 'pendiente' && yo.persona && r.vendedor === yo.persona).sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
  const T = yo.admin ? (D.tareas || []).filter((t) => t.estado !== 'hecha' && (t.pide_fecha || (t.pregunta && !t.respuesta))) : [];
  const g = /p[uú]blico en general/i;
  return (R.length ? por_confirmar({ tel, cuenta: String(R.length), nota: 'Elige qué es y, si hace falta, escribe a quién se le vendió. Dirección lo verifica después; mientras tanto no cuenta en ninguna cifra.',
    filas: R.map((r) => ({ k: esc(r.numero), cab: `${esc(r.numero)} · ${dm(r.fecha)}`, titulo: `${esc(r.cliente)} · ${peso(neto(r.total))}`,
      texto: g.test(r.motivo || '') || g.test(r.cliente || '') ? 'Va a nombre de "Público en general". No cuenta como venta hasta que digas qué es.' : `${motivo(r)}. No cuenta como venta hasta que digas qué es.`, elegido: '' })) }) : '')
    + (T.length ? piden_tareas({ tel, cuenta: String(T.length), filas: T.map((t) => ({ k: `t${t.id}`, cab: `${esc(t.persona)} · ${esc(t.titulo)}`, html: respuesta_pide(respuestaPide(D, t, {}, tel ? 44 : 40)), ir: `#/tareas/${t.id}` })) }) : '');
}
const BOTON = { 'Sí es venta': TIPOS.venta, 'Muestra o cortesía': TIPOS.muestra, Traspaso: TIPOS.traspaso, 'No es venta': TIPOS.no_venta };
// A tap on what is answered right there: true or false when it was one of those, nothing when not.
async function contesta(e, est, va) {
  const sec = e.target.closest('section[data-k]'), b = e.target.closest('button'), t = b ? b.textContent.replace(/\s+/g, ' ').trim() : '';
  if (!sec || !b) return undefined;
  const k = sec.dataset.k;
  if (BOTON[t] && !/^t\d+$/.test(k) && !/^\d+$/.test(k)) { va(`#/buzon/${encodeURIComponent(k)}/+confirmar`, { tipo: BOTON[t] }); return false; }
  if (/^t\d+$/.test(k)) { const id = Number(k.slice(1));
    if (t === 'Aceptar la fecha' || t === 'Dejar la fecha') return salva(est, 'admin/tareas', { id, fecha_pedida: t === 'Aceptar la fecha' });
    if (t === 'Responder') { const v = ((sec.querySelector('textarea') || {}).value || '').trim(); if (!v) return true; return salva(est, 'admin/tareas', { id, respuesta: v }); }
    return false; }
  return undefined;
}

const num = (k) => Number(String(k).slice(1));
export const buzon = { nombre: 'Buzón', ficha: true,
  pinta(D, est, tel) {
    // The first time the person a question or a note is for opens the Buzón, Spark notes that it was seen, when and on what.
    if (!D.yo.admin && !est.visto && [...(D.preguntas || []), ...(D.notas || [])].some((x) => !x.vista)) { est.visto = true;
      guarda('buzon/visto', { tel }).then(() => { if (est.pintar && (document.activeElement || {}).tagName !== 'TEXTAREA') est.pintar(); }).catch(() => {}); }
    if (tel) return buzon_tel({ ...buzonTel(D, est), arriba: arriba(D, est, true) })[1];
    est.d = buzonComp(D, { ...est, elegida: est.cerrada ? null : est.arg || undefined });
    return buzon_comp({ ...est.d, panel: est.panel || '', arriba: arriba(D, est, false) });
  },
  escribe(e, est) {
    const sec = e.target.closest('section[data-k]');
    if (sec) (est.resp = est.resp || {})[sec.dataset.k] = e.target.value;                                    // phone: the answer to one question
    else if (e.target.id === 'r1' && est.d) (est.resp = est.resp || {})[num(est.d.elegida)] = e.target.value;  // computer: the answer to the one open
    else if (e.target.id === 'nt') est.nota = e.target.value;
  },
  async toca(e, est, tel, va, abre) {
    // a number of the band filters the list below to what it counts (its chevron says it leads somewhere)
    { const bb = e.target.closest('button'), lab = bb && bb.closest('section') && !bb.closest('main') ? ((bb.querySelector('span') || {}).textContent || '').trim() : '';
      const F = { 'Preguntas sin responder': 'Preguntas', 'Respuesta a tus preguntas': 'Preguntas', 'Por responder': 'Preguntas', 'Avisos de hoy': 'Avisos', 'Notas que escribiste': 'Notas', 'Notas de Dirección': 'Notas' }[lab];
      if (F) { est.filtro = F; est.cerrada = false; if (est.arg) location.replace('#/buzon'); setTimeout(() => { const L = document.querySelector('main table, .marco [aria-pressed="true"]'); if (L) L.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60); return true; } }
    { const r = await contesta(e, est, va); if (r !== undefined) return r; }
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
