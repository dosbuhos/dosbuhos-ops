// Tareas on real data: #/tareas, and #/tareas/<id> with that task open (its sheet on the phone, its card on the computer).
import { tarea_tel, tareas_comp, tareas_tel } from './kit/fv.js';
import { sinCuenta } from './ruta.js';
import { tareaTel, tareasComp, tareasTel } from './vivo.js';
import { salva, texto } from './vista.js';

export const tareas = { nombre: 'Tareas', ficha: true,
  escribe(e, est) { if (e.target.id === 'res') est.nota = e.target.value; },
    pinta(D, est, tel) {
      // from another place: whose tasks, or which campaign (an initiative of Plan), the list opens on
      if (est.para && !est.filtrada) { est.filtrada = true; if (D.yo.admin && est.para.persona) est.persona = est.para.persona; if (est.para.campana) est.campana = est.para.campana; }
      if (!tel) return tareas_comp({ ...tareasComp(D, { ...est, elegida: est.arg ? Number(est.arg) : est.cerrada ? null : undefined }), panel: est.panel || '' });
      const hoja = est.arg ? tareaTel(D, Number(est.arg), est) : null;
      return hoja ? tarea_tel(hoja)[1] : tareas_tel(tareasTel(D, est))[1];
    },
    async toca(e, est, tel, va, abre) {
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
      if (grupo.querySelector(':scope > [aria-pressed="true"]')) {      // the two rows of choices: whose, and in what state
        if (['Por hacer', 'Alta', 'Vencidas', 'Hechas'].includes(n)) est.estado = n; else est.persona = n === 'Todos' ? '' : n;
        limpia(); return true;
      }
      if (t === 'Todas las campañas' || / · \d+$/.test(t)) { est.campana = t === 'Todas las campañas' ? '' : n; limpia(); return true; }
      return undefined;
    } };
