// Ajustes on real data (#/ajustes), for Dirección: how fresh the data is (and reading it again now), who sees what (a login
// given, or taken away with a second tap), the rules, how Spark estimates, the mails it sends. +acceso on the phone.
import { ajustes_comp, ajustes_tel } from './kit/fa.js';
import { ajustesComp, ajustesTel, puedeAjustes, cuerpoAcceso } from './ajustes.js';
import { tocado, salva } from './vista.js';

// who sees what is not part of /api/data: it is read once per visit, and again after a change
function gente(est) {
  if (est.gente || est.leyendo) return;
  est.leyendo = true;
  fetch(new URL('../api/admin/people', import.meta.url), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((j) => { est.gente = j; est.errorGente = false; }).catch(() => { est.errorGente = true; }).finally(() => { est.leyendo = false; est.pintar(); });
}
export const ajustes = { nombre: 'Ajustes',
  escribe(e, est) { if (e.target.id === 'a1') est.correo = e.target.value; if (e.target.id === 'a2') est.persona = e.target.value; },
  pinta(D, est, tel) {
    if (!puedeAjustes(D)) { location.replace('#/inicio'); return ''; }
    if (est.deD !== D) { est.deD = D; est.gente = null; }      // the data was read again (a save): who sees what is read again too
    gente(est); est.D = D;
    return tel ? ajustes_tel(ajustesTel(D, est.gente, est))[1] : ajustes_comp(ajustesComp(D, est.gente, est));
  },
  async toca(e, est, tel, va, abre) {
    const { b, t } = tocado(e);
    if (!b) return undefined;
    est.error = '';
    if (t === 'Sincronizar ahora') { est.sincronizando = true; est.pintar(); await salva(est, 'admin/sync', {}); est.sincronizando = false; return true; }
    if (t === 'Dar acceso') {
      if (tel) { abre('acceso'); return false; }
      const c = cuerpoAcceso(est.correo, est.persona || (document.getElementById('a2') || {}).value);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.email)) { est.error = 'Escribe el correo con el que entra al Hub.'; return true; }
      return salva(est, 'admin/people', c, () => { est.correo = ''; });
    }
    const k = b.dataset.k;
    if (k && /^Quitar$/.test(t)) { est.quitar = k; return true; }
    if (k && /^Toca otra vez/.test(t)) return salva(est, 'admin/people', { email: k, borrar: true }, () => { est.quitar = ''; });
    return undefined;
  } };
