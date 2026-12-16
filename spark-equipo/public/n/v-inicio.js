// Inicio on real data: #/inicio, and #/inicio/<persona> when Dirección looks at one person. On top: Lo que pide Dirección
// (kit/fg.js): a rep sees what Eric or Carlos asked of him; Dirección sees everything it asked, with who opened it.
import { inicio_comp, inicio_dir_tel } from './kit/fv.js';
import { inicio_pide_tel, pide_tel, orden_hoja, pedidos_comp, cumple_card, pediste_tel } from './kit/fg.js';
import { inicioComp, inicioDirTel, inicioTel } from './inicio.js';
import { pideTel, mias, ordenHoja, pedidosComp, cumple, pedisteTel, ORDENES } from './pide.js';
import { tocado, texto } from './vista.js';

const enc = encodeURIComponent, D_ADMIN = (g) => [...g.children].some((x) => x.textContent.trim() === 'Equipo');
// The sort-and-filter sheet over the computer's page: the sheet's own panel, in a veil that closes on a tap.
const encima = (html) => {
  const s = html.slice(html.indexOf('<section role="dialog"'), html.lastIndexOf('</div>')).replace('border-radius: 18px 18px 0 0;', 'border-radius: 18px;');
  return `\n<div class="encima encima-pide" style="position: fixed; inset: 0; z-index: 40; background: rgba(28,26,24,.45); display: flex; justify-content: center; align-items: flex-start; padding: 72px 16px 24px; overflow: auto;"><div style="width: min(460px, 100%);">${s}</div></div>`;
};

export const inicio = { nombre: 'Inicio',
  pinta(D, est, tel) {
    const persona = est.arg ? decodeURIComponent(est.arg) : '', yo = D.yo;
    const quien = yo.admin && !persona ? '' : persona || yo.persona;      // whose asks the sheet sorts
    if (tel && est.ordenPide) return orden_hoja(ordenHoja(D, est, yo.admin && !yo.persona ? '' : yo.persona))[1];
    if (!tel) {
      const d = inicioComp(D, { persona, vista: est.vista }), Q = yo.admin ? cumple(D) : null;
      const pagina = inicio_comp({ ...d, arriba: pedidos_comp(pedidosComp(D, est, yo.admin ? persona : '')), lado: Q && !persona ? cumple_card(Q) : '' });
      if (!est.ordenPide) return pagina;
      const i = pagina.lastIndexOf('\n</div>\n</x-dc>');      // inside the page the shell takes out of the kit's document
      return pagina.slice(0, i) + encima(orden_hoja(ordenHoja(D, est, quien))[1]) + pagina.slice(i);
    }
    if (!yo.admin) return inicio_pide_tel({ ...inicioTel(D), pide: pideTel(D, est), mias: mias(D) })[1];
    if (persona) return inicio_pide_tel({ ...inicioTel(D, persona), pide: pideTel({ ...D, yo: { ...yo, persona } }, est), mias: { enlace: '', ir: '', filas: [] } })[1];
    // Dirección: what it asked; a manager who also sells (Carlos) sees above it what is asked of him
    return inicio_dir_tel({ ...inicioDirTel(D, est), arriba: (yo.persona ? pide_tel(pideTel(D, est)) : '') + pediste_tel(pedisteTel(D)) })[1];
  },
  toca(e, est, tel, va, abre) {
    const b = e.target.closest('button, a'), t = b ? texto(b) : '';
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
    const { grupo } = tocado(e), fila = e.target.closest('[data-k]');
    if (fila) {      // an ask (or a task of the week) opens as its sheet; its circle opens it ready to close
      est.y = scrollY;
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
