// Plan on real data.
//   #/plan/lunes                 the Monday review (administrators). A person's points open in place; a number typed in by
//                                hand opens +lunes_numero; what waits for a decision leads to where it is decided
//   #/plan/90[/<name>]           the 90-day plan: its initiatives (v-ini.js).
//   #/plan/compromisos[/<id>]    Dirección's commitments of the plan; one open is the card on the computer and a sheet on the phone.
//                                +compromiso, +compromiso_hecho, +compromiso_fecha, +compromiso_editar
//   #/plan/eventos[/<id>]        the events asked for, authorized, to report and closed. +evento_pedir, +evento_autorizar,
//                                +evento_no, +evento_cerrar
//   #/plan/estrategia[/p<id>]    promotions, initiatives (the tasks' campaigns), goals, the budget and documents.
//                                +promo, +promo_doc, +meta, +documento
// A rep has the 90-day plan, Eventos and Promociones y estrategia; another page of Plan takes him to the 90-day plan.
import { plan_comp, plan_tel, plan_ficha_comp, eventos_comp, eventos_tel, estrategia_comp, estrategia_tel, lunes_comp, lunes_tel, ficha_tel } from './kit/fz.js';
import { pedidos_comp, pediste_tel } from './kit/fg.js';
import { pedidosLunes, pedidosLunesTel } from './pide.js';
import { planComp, planTel, compromisoTel, compromisoDe, eventosComp, eventosTel, eventoTel, eventoDe, puedeEvento, estrategiaComp, estrategiaTel, promoComp, promoTel, promoDe, archivoDe, estrategiaDe, loteDe,
  lunesComp, lunesTel, numerosLunes, hayLunes, ACUERDOS } from './plan.js';
import { sinCuenta } from './ruta.js';
import { tocado, salva, texto } from './vista.js';

const enc = encodeURIComponent;
const atras = (base) => { if (history.length > 1) history.back(); else location.hash = base; };
const limpia = (est, b) => { if (est.guardado && b) est.guardado = false; if (b) est.error = ''; };
const etiqueta = (b) => b.getAttribute('aria-label') || '';
// A page of Plan this person does not have: to the first one he has. It answers the page to paint instead, or nothing.
function noEsSuya(D, pagina) {
  const tiene = pagina === 'lunes' ? hayLunes(D) : pagina === '90' ? !!D.yo.admin : true;
  if (tiene) return false;
  location.replace('#/plan/90'); return true;
}
// Removing asks for a second tap: the first one turns the link into "Toca otra vez…".
const quitaOtraVez = (t) => /^Toca otra vez para quitar/.test(t);

// ---------------- Revisión del lunes ----------------
export const lunes = { nombre: 'Revisión del lunes',
  pinta(D, est, tel) {
    if (noEsSuya(D, 'lunes')) return '';
    est.n = numerosLunes(D);
    // the review starts with what was asked and is late or unopened (Dirección's asks, fg.pedidos_comp / fg.pediste_tel)
    if (tel) return lunes_tel({ ...lunesTel(D, est), arriba: pediste_tel(pedidosLunesTel(D)) })[1];
    est.d = lunesComp(D, est); return lunes_comp({ ...est.d, arriba: pedidos_comp(pedidosLunes(D)), panel: est.panel || '' });
  },
  toca(e, est, tel, va, abre) {
    const { b, t } = tocado(e); limpia(est, b);
    // an ask of "Lo que se pidió" (a task by its number, a row or a button) opens its card
    const pide = e.target.closest('[data-k]');
    if (pide && /^\d+$/.test(pide.dataset.k) && pide.closest('section') && /Lo que se pidió/.test((pide.closest('section').querySelector('h2') || {}).textContent || '')) { est.y = scrollY; location.hash = `#/tareas/${pide.dataset.k}`; return false; }
    if (!b) return undefined;
    // a number of the band: one typed in by hand is updated here; the others open the screen that explains them
    const n = b.tagName === 'BUTTON' && (est.n || []).find((x) => t.startsWith(texto(Object.assign(document.createElement('p'), { innerHTML: x.l }))));
    if (n) { if (n.manual) va('#/plan/lunes/+lunes_numero', { clave: n.clave }); else if (n.a) location.hash = n.a; return false; }
    const caja = b.closest('[data-k]'), k = caja ? caja.dataset.k : '';
    // a step of the agenda scrolls to its part
    const paso = /^\d\s*(Lo que se pidió|Para decidir|Persona por persona|Lo que sale de la junta)/.exec(t);
    if (paso) { const h = [...document.querySelectorAll('.marco main h2')].find((x) => x.textContent.includes(paso[1] === 'Lo que sale de la junta' ? 'Lo que sale de esta junta' : paso[1]));
      if (h) h.scrollIntoView({ behavior: 'smooth', block: 'start' }); return false; }
    // what waits for a decision
    if (/^crm~/.test(k)) { location.hash = `#/inicio/${enc(k.slice(4))}`; return false; }
    if (/^plan~/.test(k)) { const id = Number(k.slice(5)); if (t === 'Hecho') va('#/plan/lunes/+compromiso_hecho', { id }); else if (t === 'Mover fecha') va('#/plan/lunes/+compromiso_fecha', { id }); return false; }
    if (/^ev~/.test(k)) { location.hash = `#/plan/eventos/${k.slice(3)}`; return false; }
    // a person: the button opens or closes the points; a point becomes a task of that person
    if (b.hasAttribute('aria-expanded') && caja) { est.abierta = est.abierta === k ? '' : k; return true; }
    if (t === 'Hacer tarea' && caja) { const p = b.closest('li'), q = p && p.querySelector('p'); va('#/tareas/+tarea', { persona: k, titulo: q ? q.textContent.trim() : '' }); return false; }
    if (/^Ver sus tareas/.test(t) && caja) { va('#/tareas', { persona: k }); return false; }
    if (t === 'Agregar tarea de la junta') { va('#/tareas/+tarea', { lote: ACUERDOS }); return false; }
    return undefined;
  } };

// ---------------- Plan de 90 días ----------------
const P = '#/plan/compromisos';
export const noventa = { nombre: 'Plan de 90 días', ficha: true,
  pinta(D, est, tel) {
    if (noEsSuya(D, '90')) return '';
    const id = est.arg ? decodeURIComponent(est.arg) : '';
    est.dueno = !!D.yo.dueno;
    if (!tel) { est.d = planComp(D, { ...est, elegido: est.cerrada ? null : id || undefined }); est.f = null; return plan_comp({ ...est.d, panel: est.panel || '' }); }
    est.f = id ? compromisoTel(D, id, est) : null;
    if (id && !est.f) location.replace(P);
    return est.f ? ficha_tel(est.f)[1] : plan_tel(planTel(D, est))[1];
  },
  toca(e, est, tel, va, abre) {
    const { b, t, grupo } = tocado(e), d = (tel ? est.f : est.d) || {}, id = tel ? d.id : d.elegido;
    limpia(est, b);
    const a = (que) => { est.cerrada = false; location.replace(que ? `${P}/${enc(que)}` : P); return false; };
    if (!tel) { const fila = e.target.closest('tr[data-k]'); if (fila && !(b && b.closest('aside'))) return a(fila.dataset.k); }
    if (!b) return undefined;
    if (t === 'Agregar compromiso') { abre('compromiso'); return false; }
    // on the phone a row is a commitment: its circle marks it done, its text opens it
    const fila = tel && !est.f && b.closest('[data-k]');
    if (fila) { if (/^Marcar hecha/.test(etiqueta(b))) va(`${P}/${enc(fila.dataset.k)}/+compromiso_hecho`); else location.hash = `${P}/${enc(fila.dataset.k)}`; return false; }
    if (tel ? !!est.f : !!b.closest('aside')) {
      if (etiqueta(b) === 'Cerrar') { if (tel) { atras(P); return false; } est.cerrada = true; if (est.arg) location.replace(P); return true; }
      const con = (forma) => { if (!tel && !est.arg && id) location.replace(`${P}/${enc(id)}`); abre(forma); return false; };
      if (t === 'Marcar hecho') return con('compromiso_hecho');
      if (t === 'Cambiar fecha') return con('compromiso_fecha');
      if (t === 'Editar') return con('compromiso_editar');
      if (t === 'Reabrir' && id) return salva(est, 'plan/hecho', { id, deshacer: true }, () => { est.guardado = location.hash; });
      if ((t === 'Ocultar al equipo' || t === 'Mostrar al equipo') && id) return salva(est, 'admin/plan', { publicar: Number(id), ocultar: t === 'Ocultar al equipo' }, () => { est.guardado = location.hash; });
      if (t === 'Quitar' && id) { est.quitar = id; return true; }
      if (quitaOtraVez(t) && id) return salva(est, 'admin/plan', { borrar: Number(id) }, () => { est.quitar = null; a(''); });
      return tel ? undefined : true;
    }
    if (/^Ver los \d+$/.test(t)) { est.todos = true; return true; }
    if (!grupo) return undefined;
    const x = sinCuenta(t);
    if (['Vencidos', 'Esta semana', 'Después', 'Hechos'].includes(x)) est.filtro = x; else est.persona = x === 'Todos' ? '' : x;
    est.todos = false; est.cerrada = false; if (est.arg) location.replace(P);
    return true;
  } };

// ---------------- Eventos ----------------
const E = '#/plan/eventos';
export const eventos = { nombre: 'Eventos', ficha: true,
  pinta(D, est, tel) {
    const id = est.arg ? decodeURIComponent(est.arg) : '';
    if (!tel) { est.d = eventosComp(D, { ...est, elegido: est.cerrada ? null : id || undefined }); est.f = null; return eventos_comp({ ...est.d, panel: est.panel || '' }); }
    est.f = id ? eventoTel(D, id, est) : null;
    if (id && !est.f) location.replace(E);
    return est.f ? ficha_tel(est.f)[1] : eventos_tel(eventosTel(D, est))[1];
  },
  toca(e, est, tel, va, abre) {
    const { b, t, grupo } = tocado(e), d = (tel ? est.f : est.d) || {}, id = tel ? d.id : d.elegido;
    limpia(est, b);
    const a = (que) => { est.cerrada = false; location.replace(que ? `${E}/${enc(que)}` : E); return false; };
    if (!tel) { const fila = e.target.closest('tr[data-k]'); if (fila && !(b && b.closest('aside'))) return a(fila.dataset.k); }
    if (!b) return undefined;
    if (t === 'Pedir un evento') { abre('evento_pedir'); return false; }
    if (tel ? !!est.f : !!b.closest('aside')) {
      if (etiqueta(b) === 'Cerrar') { if (tel) { atras(E); return false; } est.cerrada = true; if (est.arg) location.replace(E); return true; }
      const con = (forma) => { if (!tel && !est.arg && id) location.replace(`${E}/${enc(id)}`); abre(forma); return false; };
      if (t === 'Autorizar') return con('evento_autorizar');
      if (t === 'No autorizar') return con('evento_no');
      if (t === 'Cerrar evento' || t === 'Actualizar resultado') return con('evento_cerrar');
      if (/^Quitar (la solicitud|el evento)$/.test(t) && id) { est.quitar = id; return true; }
      if (quitaOtraVez(t) && id) return salva(est, 'admin/eventos', { id: Number(id), borrar: true }, () => { est.quitar = null; a(''); });
      return tel ? undefined : true;
    }
    if (!grupo) return undefined;
    est.filtro = sinCuenta(t); est.cerrada = false; if (est.arg) location.replace(E);
    return true;
  } };

// ---------------- Promociones y estrategia ----------------
const S = '#/plan/estrategia';
export const estrategia = { nombre: 'Promociones y estrategia', ficha: true,
  pinta(D, est, tel) {
    const k = est.arg ? decodeURIComponent(est.arg) : '';
    est.admin = !!D.yo.admin; est.D = D;
    if (tel) {
      est.f = /^p\d+$/.test(k) ? promoTel(D, k.slice(1), est) : null;
      if (k && !est.f) location.replace(S);
      return est.f ? ficha_tel(est.f)[1] : estrategia_tel(estrategiaTel(D))[1];
    }
    est.d = estrategiaComp(D, est); est.f = /^p\d+$/.test(k) ? promoComp(D, k.slice(1), est) : null;
    if (k && !est.f) location.replace(S);
    return estrategia_comp({ ...est.d, panel: est.f ? plan_ficha_comp(est.f) : est.panel || '' });
  },
  toca(e, est, tel, va, abre) {
    const { b, t } = tocado(e), D = est.D; limpia(est, b);
    if (!b) return undefined;
    const a = (que) => { location.replace(que ? `${S}/${enc(que)}` : S); return false; };
    const caja = b.closest('[data-k]'), k = caja ? caja.dataset.k : '';
    // a step of the agenda scrolls to its part
    const paso = /^\d\s*(Lo que se pidió|Para decidir|Persona por persona|Lo que sale de la junta)/.exec(t);
    if (paso) { const h = [...document.querySelectorAll('.marco main h2')].find((x) => x.textContent.includes(paso[1] === 'Lo que sale de la junta' ? 'Lo que sale de esta junta' : paso[1]));
      if (h) h.scrollIntoView({ behavior: 'smooth', block: 'start' }); return false; }
    const p = est.f || (/^p\d+$/.test(k) ? promoDe(D, k.slice(1)) : null), pid = p ? p.id : null;
    // the card of a promotion (on the phone, its sheet)
    if (est.f && (tel || b.closest('aside'))) {
      if (etiqueta(b) === 'Cerrar') { if (tel) atras(S); else a(''); return false; }
      if (t === 'Ver los términos') { const u = archivoDe(promoDe(D, pid)); if (u) window.open(u, '_blank', 'noopener'); return false; }
      if (t === 'Adjuntar documento' || t === 'Cambiar documento') { abre('promo_doc'); return false; }
      if (t === 'Ocultar al equipo' || t === 'Mostrar al equipo') return salva(est, 'admin/promociones', { visible_id: pid, visible: t === 'Mostrar al equipo' }, () => { est.guardado = location.hash; });
      if (t === 'Quitar') { est.quitar = `p${pid}`; return true; }
      if (quitaOtraVez(t)) return salva(est, 'admin/promociones', { borrar: pid }, () => { est.quitar = null; a(''); });
      return true;
    }
    // the buttons over each list
    if (t === 'Agregar promoción') { abre('promo'); return false; }
    if (t === 'Agregar meta') { abre('meta'); return false; }
    if (t === 'Agregar documento') { abre('documento'); return false; }
    // a promotion's row: its links, or the row itself, open its card
    if (/^p\d+$/.test(k)) {
      if (t === 'Ver los términos') { const u = archivoDe(p); if (u) window.open(u, '_blank', 'noopener'); return false; }
      return a(k);
    }
    // an initiative: its tasks
    if (/^i/.test(k) && t === 'Ver sus tareas') { va('#/tareas', { campana: loteDe(D, k) }); return false; }
    // a goal or a document: show it to the team, hide it, remove it
    if (/^e\d+$/.test(k)) {
      const x = estrategiaDe(D, k); if (!x) return undefined;
      if (t === 'Ocultar al equipo' || t === 'Mostrar al equipo') return salva(est, 'admin/estrategia', { visible_id: x.id, visible: t === 'Mostrar al equipo' });
      if (t === 'Quitar') { est.quitar = k; return true; }
      if (quitaOtraVez(t)) return salva(est, 'admin/estrategia', { borrar: x.id }, () => { est.quitar = null; });
    }
    return undefined;
  } };
