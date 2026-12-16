// Plan de 90 días on real data: #/plan/90, and #/plan/90/<name> with one initiative open (its card on the computer, a
// sheet on the phone). Everyone sees it; Dirección creates, edits, shows or hides an initiative and asks for its tasks.
//   +iniciativa (new), +iniciativa_editar, +pedir (an ask with the initiative written in)
import { plan90_comp, plan90_tel, ini_hoja } from './kit/fh.js';
import { orden_hoja } from './kit/fg.js';
import { plan90Comp, plan90Tel, fichaIni, iniDe, ordenIni, ORDEN_INI } from './ini.js';
import { tocado, salva, encima } from './vista.js';

const P = '#/plan/90';
export const iniciativas = { nombre: 'Plan de 90 días', ficha: true,
  pinta(D, est, tel) {
    const k = est.arg || '';
    if (tel) {
      const x = k ? iniDe(D, k) : null;
      if (k && !x) { location.replace(P); return ''; }
      est.x = x;
      return x ? ini_hoja(fichaIni(D, x))[1] : plan90_tel(plan90Tel(D))[1];
    }
    est.d = plan90Comp(D, { ...est, elegida: est.cerrada ? null : k || undefined });
    est.x = est.d.elegida ? iniDe(D, est.d.elegida) : null;
    // a form over the page (+pedir) is not drawn again in the card's place
    const pagina = plan90_comp({ ...est.d, panel: est.forma && est.forma.def.encima ? '' : est.panel || '' });
    if (!est.ordenIni) return pagina;
    const i = pagina.lastIndexOf('\n</div>\n</x-dc>');      // the sort sheet over the page, inside what the shell keeps
    return pagina.slice(0, i) + encima(orden_hoja(ordenIni(D, est))[1]) + pagina.slice(i);
  },
  async toca(e, est, tel, va, abre) {
    // the sort-and-filter sheet (computer): ordering, done or not, and whose initiatives
    if (est.ordenIni) {
      const b = e.target.closest('button, a');
      if (e.target.classList && e.target.classList.contains('encima-pide')) { est.ordenIni = false; return true; }
      if (!b) return false;
      if (b.getAttribute('aria-label') === 'Cerrar' || /^Ver \d|^Cerrar$/.test(b.textContent.trim())) { est.ordenIni = false; return true; }
      if (b.getAttribute('role') === 'menuitemradio') {
        const n = (b.querySelector('span > span') || b).textContent.trim();
        let h = b.previousElementSibling; while (h && h.tagName !== 'P') h = h.previousElementSibling;
        const sec = h ? h.textContent.trim().toLowerCase() : '';
        if (sec === 'ordenar por' && ORDEN_INI.some(([o]) => o === n)) { est.iOrden = n; return true; }
        if (sec === 'mostrar') est.hechas = n === 'Hechas';
        else if (sec === 'persona') est.iPersona = n === 'Todos' ? '' : n;
        else return false;
        est.cerrada = false; if (est.arg) location.replace(P);      // the list changed: its first initiative opens
        return true;
      }
      return false;
    }
    const { b, t } = tocado(e), x = est.x, fila = e.target.closest('[data-k]');
    if (!tel && b && /^(Persona|Ordenar):/.test(t.replace(/\s+/g, ''))) { est.ordenIni = true; return true; }
    const nombre = x ? x.nombre : '';
    if (b && t === 'Nueva iniciativa') { abre('iniciativa'); return false; }
    if (b && x && (t === 'Editar' || t === 'Escribir su porqué')) { abre('iniciativa_editar'); return false; }
    if (b && x && t === 'Pedir algo para esta iniciativa') { est.para = { ...(est.para || {}), lote: nombre }; abre('pedir'); return false; }
    if (b && x && (t === 'Ocultar al equipo' || t === 'Mostrar al equipo')) {
      if (!x.r) { abre('iniciativa_editar'); return false; }      // one with no card of its own yet: its "why" first
      return salva(est, 'admin/iniciativas', { id: x.r.id, visible: t === 'Mostrar al equipo' });
    }
    if (b && b.getAttribute('aria-label') === 'Cerrar') {
      if (tel) { history.length > 1 ? history.back() : (location.hash = P); return false; }
      est.cerrada = true; location.replace(P); return false;
    }
    if (fila && !e.target.closest('aside, [role="dialog"]')) { est.cerrada = false; if (tel) { est.y = scrollY; location.hash = `${P}/${fila.dataset.k}`; } else location.replace(`${P}/${fila.dataset.k}`); return false; }
    if (b && b.tagName === 'A' && t === 'Ver' && !b.dataset.ir) { est.hechas = !est.hechas; est.cerrada = false; if (est.arg) location.replace(P); return true; }
    return undefined;
  } };
