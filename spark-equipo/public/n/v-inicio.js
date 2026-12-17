// Inicio on real data: #/inicio, and #/inicio/<persona> when Dirección looks at one person. On top: Lo que pide Dirección
// (kit/fg.js): a rep sees what Eric or Carlos asked of him; Dirección sees everything it asked, with who opened it.
import { inicio_comp, inicio_dir_tel } from './kit/fv.js';
import { inicio_pide_tel, pide_tel, orden_hoja, pedidos_comp, cumple_card, pediste_tel, seg_bloque } from './kit/fg.js';
import { inicioComp, inicioDirTel, inicioTel } from './inicio.js';
import { pideTel, mias, ordenHoja, pedidosComp, cumple, pedisteTel, ORDENES, segBloque } from './pide.js';
import { tocado, texto, encima } from './vista.js';
import { tareas } from './v-tareas.js';
import { logros_bloque } from './kit/fl.js';
import { logros } from './logros.js';

const enc = encodeURIComponent, D_ADMIN = (g) => [...g.children].some((x) => x.textContent.trim() === 'Equipo');

// The veil and box of a task opened over Inicio (computer).
const encimaTarea = (aside) => `\n<div class="encima encima-tarea" style="position: fixed; inset: 0; z-index: 40; background: rgba(28,26,24,.45); display: flex; justify-content: center; align-items: flex-start; padding: 64px 16px 24px; overflow: auto;"><div style="width: min(540px, 100%);">${aside.replace(/position: ?sticky;?/g, '')}</div></div>`;

export const inicio = { nombre: 'Inicio',
  pinta(D, est, tel) {
    const persona = est.arg ? decodeURIComponent(est.arg) : '', yo = D.yo;
    const quien = yo.admin && !persona ? '' : persona || yo.persona;      // whose asks the sheet sorts
    if (tel && est.ordenPide) return orden_hoja(ordenHoja(D, est, yo.admin && !yo.persona ? '' : yo.persona))[1];
    // the follow-ups Spark drew from the CRM, folded under what Dirección asks: a person's own, or the team's for Dirección
    const segDe = (quien, t) => { const S = segBloque(D, est, quien, t); return S ? seg_bloque(S) : ''; };
    // the wins of the last 30 days (Eric, 17 Dec: celebrate, not only what is behind), right after what is asked
    const logDe = (quien, t) => { const G = logros(D, quien, t); return G ? logros_bloque(G) : ''; };
    if (!tel) {
      const d = inicioComp(D, { persona, vista: est.vista }), Q = yo.admin ? cumple(D) : null;
      const pagina = inicio_comp({ ...d, arriba: pedidos_comp(pedidosComp(D, est, yo.admin ? persona : '')) + segDe(yo.admin ? persona : yo.persona, false),
        // Eric, 17 Dec: the asks first; the wins take the side column where "Ayer" was, and "Ayer" goes
        lado: logDe(yo.admin ? persona : '', false) + (Q && !persona ? cumple_card(Q) : ''), sin_ayer: true });
      const i = pagina.lastIndexOf('\n</div>\n</x-dc>');      // inside the page the shell takes out of the kit's document
      // an ask (or a follow-up) opens over Inicio: the same card as in Tareas, drawn by the Tareas view, without leaving the page
      if (est.sub) {
        est.sub.borrador = est.borrador; est.sub.errNota = est.errNota;
        const m = /<aside[\s\S]*<\/aside>/.exec(tareas.pinta(D, est.sub, false));
        if (m) return pagina.slice(0, i) + encimaTarea(m[0]) + pagina.slice(i);
        est.sub = null;
      }
      if (!est.ordenPide) return pagina;
      return pagina.slice(0, i) + encima(orden_hoja(ordenHoja(D, est, quien))[1]) + pagina.slice(i);
    }
    if (!yo.admin) return inicio_pide_tel({ ...inicioTel(D), logros: logDe('', true), pide: pideTel(D, est), seg: segDe(yo.persona, true), mias: mias(D) })[1];
    if (persona) return inicio_pide_tel({ ...inicioTel(D, persona), logros: logDe(persona, true), pide: pideTel({ ...D, yo: { ...yo, persona } }, est), seg: segDe(persona, true), mias: { enlace: '', ir: '', filas: [] } })[1];
    // Dirección: what it asked; a manager who also sells (Carlos) sees above it what is asked of him
    return inicio_dir_tel({ ...inicioDirTel(D, est), arriba: (yo.persona ? pide_tel(pideTel(D, est)) : '') + pediste_tel(pedisteTel(D)) + logDe('', true) + segDe('', true) })[1];
  },
  escribe(e, est) { if (est.sub && tareas.escribe) tareas.escribe(e, est.sub); },
  async toca(e, est, tel, va, abre) {
    const b = e.target.closest('button, a'), t = b ? texto(b) : '';
    // the task open over Inicio (computer): the veil or its cross closes it; its buttons are the Tareas view's
    if (!tel && est.sub) {
      if (e.target.classList && e.target.classList.contains('encima-tarea')) { est.sub = null; return true; }
      if (!e.target.closest('.encima-tarea')) return false;
      if (b && b.getAttribute('aria-label') === 'Cerrar') { est.sub = null; return true; }
      const id = est.sub.arg;
      // what opens a form (another date, a question, edit) goes to the task in Tareas, where its forms live
      if (b && (['Pedir otra fecha', 'Cambiar fecha', 'Editar'].includes(t) || /^Preguntar a /.test(t))) { est.sub = null; location.hash = `#/tareas/${id}`; return false; }
      const r = await tareas.toca(e, est.sub, false, va, abre);
      if (location.hash !== '#/inicio' && /^#\/tareas/.test(location.hash)) { est.sub = null; return false; }
      return r === undefined ? false : r;
    }
    // the sort-and-filter sheet
    if (est.ordenPide) {
      if (e.target.classList && e.target.classList.contains('encima-pide')) { est.ordenPide = false; return true; }
      if (!b) return false;
      if (b.getAttribute('aria-label') === 'Cerrar' || /^Ver \d|^Cerrar$/.test(t)) { est.ordenPide = false; return true; }
      if (b.getAttribute('role') === 'menuitemradio') {
        // the option's own name (its first line), and the heading it sits under
        const n = (b.querySelector('span > span') || b).textContent.trim();
        let x = b.previousElementSibling; while (x && x.tagName !== 'P') x = x.previousElementSibling;
        const sec = x ? x.textContent.trim().toLowerCase() : '';
        if (sec === 'ordenar por' && ORDENES.some(([o]) => o === n)) est.pOrden = n;
        else if (sec === 'mostrar') est.pMostrar = n;
        else if (sec === 'iniciativa') est.pIni = n === 'Todas' ? '' : n;
        return true;
      }
      return false;
    }
    // Seguimientos del CRM: its header folds and unfolds it
    if (b && b.closest('[data-seg]') && b.hasAttribute('aria-expanded')) { est.segAbierto = !est.segAbierto; return true; }
    const { grupo } = tocado(e), fila = e.target.closest('[data-k]');
    if (fila) {      // an ask (or a task of the week) opens as its sheet; its circle opens it ready to close
      est.y = scrollY;
      if (!tel && /^\d+$/.test(fila.dataset.k)) {      // computer: over Inicio, ready to close when its circle was tapped
        const cierre = !!(b && /^Marcar hecha/.test(b.getAttribute('aria-label') || ''));
        est.sub = { arg: fila.dataset.k, cierre, foco: cierre, nota: '', error: '' }; return true;
      }
      if (b && /^Marcar hecha/.test(b.getAttribute('aria-label') || '')) { va(`#/tareas/${fila.dataset.k}`, { cierre: true }); return false; }
      location.hash = `#/tareas/${fila.dataset.k}`; return false;
    }
    if (b && /^Ordenar y filtrar/.test(t)) { est.ordenPide = true; return true; }
    if (b && /^(Ordenar|Iniciativa|Mostrar):/.test(t.replace(/\s+/g, ''))) { est.ordenPide = true; return true; }
    if (b && t === 'Pedir algo') { abre('pedir'); return false; }
    if (b && b.tagName === 'A' && !b.dataset.ir && /^Ver las (hechas|por hacer)$/.test(t)) { est.pMostrar = t === 'Ver las hechas' ? 'Hechas' : 'Por hacer'; return true; }
    if (!grupo) return undefined;
    if (grupo.getAttribute('aria-label') === 'Vista') { est.vista = t === 'El año' ? 'anio' : 'semana'; return true; }
    if (!tel && D_ADMIN(grupo)) { location.hash = t === 'Equipo' ? '#/inicio' : `#/inicio/${enc(t)}`; return false; }      // the people to choose from
    return undefined;
  } };
