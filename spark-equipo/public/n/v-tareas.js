// Tareas on real data: #/tareas, and #/tareas/<id> with that task open (its sheet on the phone, its card on the computer).
import { tarea_tel, tareas_comp, tareas_tel } from './kit/fv.js';
import { pedido_hoja, respuesta_pide, pide_acciones } from './kit/fg.js';
import { sinCuenta } from './ruta.js';
import { tareaTel, tareasComp, tareasTel, datos } from './vivo.js';
import { pedidoHoja, respuestaPide, pideAcciones, esPedido } from './pide.js';
import { salva, texto } from './vista.js';

// The person a task is for opens it: Dirección sees when (once, quietly; nothing to wait for).
const abierta = (D, t) => {
  if (!t || t.vista || t.persona !== D.yo.persona || !esPedido(t)) return;
  t.vista = new Date().toISOString();
  fetch(new URL('../api/tareas/pide', import.meta.url), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: t.id, vista: true }) }).catch(() => {});
};
const tareaDe = (D, id) => (D.tareas || []).find((x) => x.id === id) || null;
// Dirección's side of what the person asked on a task: accept the date or keep it; answer the question.
const responde = (b, t, est, id) => {
  if (t === 'Aceptar la fecha' || t === 'Dejar la fecha') return salva(est, 'admin/tareas', { id, fecha_pedida: t === 'Aceptar la fecha' });
  if (t === 'Responder') { const r = ((document.getElementById('resp') || {}).value || '').trim(); if (!r) { est.errorResp = 'Escribe la respuesta.'; return true; }
    return salva(est, 'admin/tareas', { id, respuesta: r }, () => { est.respuesta = ''; est.errorResp = ''; }); }
  return null;
};

export const tareas = { nombre: 'Tareas', ficha: true,
  escribe(e, est) { if (e.target.id === 'res') est.nota = e.target.value; if (e.target.id === 'resp') est.respuesta = e.target.value; },
    pinta(D, est, tel) {
      // from another place: whose tasks, or which campaign (an initiative of Plan), the list opens on; from Inicio's circle, ready to close
      if (est.para && !est.filtrada) { est.filtrada = true; if (D.yo.admin && est.para.persona) est.persona = est.para.persona; if (est.para.campana) est.campana = est.para.campana; if (est.para.cierre) { est.cierre = true; est.foco = true; } }
      const id = est.arg ? Number(est.arg) : 0, t = id ? tareaDe(D, id) : null, suya = !!t && t.persona === D.yo.persona && esPedido(t);
      abierta(D, t);
      if (!tel) {
        const d = tareasComp(D, { ...est, elegida: id || (est.cerrada ? null : undefined) }), F = d.ficha, sel = F && (d.filas.find((x) => x.sel) || {}).k, ft = sel ? tareaDe(D, Number(sel)) : null;
        const extra = !ft ? '' : ft.persona === D.yo.persona && esPedido(ft) ? pide_acciones(pideAcciones(D, ft)) : D.yo.admin && (ft.pide_fecha || ft.pregunta) ? respuesta_pide(respuestaPide(D, ft, est, 40)) : '';
        return tareas_comp({ ...d, ficha: F ? { ...F, extra } : F, panel: est.panel || '' });
      }
      if (suya) return pedido_hoja(pedidoHoja(D, id, est))[1];
      const hoja = id ? tareaTel(D, id, est) : null;
      if (hoja && t && D.yo.admin && (t.pide_fecha || t.pregunta)) hoja.extra = respuesta_pide(respuestaPide(D, t, est, 44));
      return hoja ? tarea_tel(hoja)[1] : tareas_tel(tareasTel(D, est))[1];
    },
    async toca(e, est, tel, va, abre) {
      const b = e.target.closest('button, a'), t = b ? texto(b) : '', id = Number(est.arg), nota = () => ((document.getElementById('res') || {}).value || '').trim();
      const cierra = () => { const n = nota(); if (!n) { est.error = 'Escribe qué resultó.'; return true; } return salva(est, 'tareas/hecha', { id, nota: n }, () => { est.cierre = false; est.nota = ''; }); };
      if (tel) {
        const fila = e.target.closest('[data-k]');
        if (fila && b) { est.y = scrollY; est.foco = /^Marcar hecha/.test(b.getAttribute('aria-label') || ''); location.hash = `#/tareas/${fila.dataset.k}`; return false; }
        if (est.arg && b) {      // the sheet of one task
          if (b.getAttribute('aria-label') === 'Cerrar') { est.cierre = false; history.length > 1 ? history.back() : (location.hash = '#/tareas'); return false; }
          const DD = await datos(), tt = tareaDe(DD, id);
          if (tt && tt.persona === DD.yo.persona && esPedido(tt)) {      // the person's own ask: close it with a note, or ask
            if (t === 'Marcar hecha') { if (!est.cierre) { est.cierre = true; est.foco = true; est.error = ''; return true; } return cierra(); }
            if (t === 'Pedir otra fecha') { abre('pide_fecha'); return false; }
            if (/^Preguntar a /.test(t)) { abre('pregunta'); return false; }
          }
          const r = responde(b, t, est, id); if (r !== null) return r;
          if (t === 'Marcar hecha') return cierra();
          if (t === 'Reabrir') return salva(est, 'tareas/hecha', { id, deshacer: true });
          if (['Alta', 'Normal', 'Baja'].includes(t)) return salva(est, 'admin/tareas', { id, prioridad: t });
          if (t === 'Cambiar fecha') { abre('fecha'); return false; }
          return false;
        }
        const grupo = b && b.tagName === 'BUTTON' && !b.closest('nav, header') ? b.parentElement : null;
        if (grupo && grupo.querySelector(':scope > [aria-pressed="true"]')) { est.filtro = sinCuenta(t); return true; }
        if (b && b.tagName === 'A' && /^Ver las? /.test(t)) { est.todas = true; return true; }
        return undefined;
      }
      const fila = e.target.closest('tr[data-k]'), enFicha = b && b.closest('aside');
      if (fila) { Object.assign(est, { cierre: false, nota: '', error: '', cerrada: false }); location.replace(`#/tareas/${fila.dataset.k}`); return false; }
      if (enFicha) {
        if (b.getAttribute('aria-label') === 'Cerrar') { est.cerrada = true; est.cierre = false; location.replace('#/tareas'); return false; }
        if (t === 'Marcar hecha') { if (!est.cierre) { est.cierre = true; est.foco = true; est.error = ''; return true; } return cierra(); }
        if (t === 'Cancelar') { est.cierre = false; est.nota = ''; est.error = ''; return true; }
        if (t === 'Pedir otra fecha' && id) { abre('pide_fecha'); return false; }
        if (/^Preguntar a /.test(t) && id) { abre('pregunta'); return false; }
        { const r = responde(b, t, est, id); if (r !== null) return r; }
        if (t === 'Reabrir' && id) return salva(est, 'tareas/hecha', { id, deshacer: true });
        if (['Alta', 'Normal', 'Baja'].includes(t) && id) return salva(est, 'admin/tareas', { id, prioridad: t });
        if (t === 'Cambiar fecha' && id) { abre('fecha'); return false; }
        if (t === 'Editar' && id) { abre('editar'); return false; }
        return false;
      }
      if (t === 'Agregar tarea' && b.closest('section')) { abre('tarea'); return false; }
      const grupo = b && b.tagName === 'BUTTON' && !b.closest('nav, header') ? b.parentElement : null;
      if (!grupo) return undefined;
      const n = sinCuenta(t), limpia = () => { Object.assign(est, { cierre: false, nota: '', error: '', cerrada: false }); if (est.arg) location.replace('#/tareas'); };
      // a campaign, chosen in the "Campaña" dialog (its choices read "<campaign> · <count>")
      if (t === 'Todas las campañas' || / · \d+$/.test(t)) { est.campana = t === 'Todas las campañas' ? '' : n; limpia(); return true; }
      if (grupo.querySelector(':scope > [aria-pressed="true"]')) {      // the two rows of choices: whose, and in what state
        if (['Por hacer', 'Alta', 'Vencidas', 'Hechas'].includes(n)) est.estado = n; else est.persona = n === 'Todos' ? '' : n;
        limpia(); return true;
      }
      return undefined;
    } };
