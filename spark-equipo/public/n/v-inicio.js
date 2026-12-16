// Inicio on real data: #/inicio, and #/inicio/<persona> when Dirección looks at one person.
import { inicio_comp, inicio_dir_tel, inicio_tel } from './kit/fv.js';
import { inicioComp, inicioDirTel, inicioTel } from './inicio.js';
import { tocado } from './vista.js';

const enc = encodeURIComponent, D_ADMIN = (g) => [...g.children].some((x) => x.textContent.trim() === 'Equipo');
export const inicio = { nombre: 'Inicio',
  pinta(D, est, tel) {
    const persona = est.arg ? decodeURIComponent(est.arg) : '';
    if (!tel) return inicio_comp(inicioComp(D, { persona, vista: est.vista }));
    if (!D.yo.admin) return inicio_tel(inicioTel(D))[1];
    return persona ? inicio_tel(inicioTel(D, persona))[1] : inicio_dir_tel(inicioDirTel(D, est))[1];
  },
  toca(e, est, tel) {
    const { b, t, grupo } = tocado(e), fila = e.target.closest('[data-k]');
    if (fila) { est.y = scrollY; location.hash = `#/tareas/${fila.dataset.k}`; return false; }      // a task of the week opens in Tareas
    if (!grupo) return undefined;
    if (grupo.getAttribute('aria-label') === 'Vista') { est.vista = t === 'El año' ? 'anio' : 'semana'; return true; }
    if (!tel && D_ADMIN(grupo)) { location.hash = t === 'Equipo' ? '#/inicio' : `#/inicio/${enc(t)}`; return false; }      // the people to choose from
    return undefined;
  } };
