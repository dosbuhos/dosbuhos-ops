// Ventas on real data: Ventas del mes (#/ventas/mes), Semanas y meses, KPIs, Efectividad, Por confirmar and Lo que viene.
// What a person chose on a screen (the month, whose numbers, a filter) stays in est while they are on it.
import { ventas_comp, ventas_tel, semanas_comp, semanas_tel, kpis_comp, kpis_tel, efect_comp, efect_tel } from './kit/fx.js';
import { kpisComp, kpisTel, efectComp, efectTel } from './kpis.js';
import { confirmar_comp, confirmar_tel } from './kit/fx.js';
import { confirmarComp, confirmarTel } from './confirmar.js';
import { viene_comp, viene_tel } from './kit/fx.js';
import { vieneComp, vieneTel, vieneEn4 } from './viene.js';
import { ventasComp, ventasTel, vecinos, semanasComp, semanasTel, vecinosSem } from './ventas.js';
import { personaDe } from './inicio.js';
import { sinCuenta } from './ruta.js';
import { tocado, manda, salva } from './vista.js';

const enc = encodeURIComponent;
const esGente = (g) => [...g.children].some((x) => x.textContent.trim() === 'Equipo');
// The arrows of the band: the month (or week) before and after, when there is one.
const flecha = (b) => (b ? b.getAttribute('aria-label') === 'Anterior' ? 0 : b.getAttribute('aria-label') === 'Siguiente' ? 1 : -1 : -1);

export const mes = { nombre: 'Ventas del mes',
  pinta(D, est, tel) {
    est.vec = vecinos(D, est);
    return tel ? ventas_tel(ventasTel(D, est, vieneEn4(D, est)))[1] : ventas_comp(ventasComp(D, est));
  },
  toca(e, est, tel, va) {
    const { b, t, grupo } = tocado(e), f = flecha(b);
    if (f >= 0) { if (!est.vec[f]) return false; Object.assign(est, { mes: est.vec[f], todas: false, filtro: '' }); return true; }
    if (/^Ver las \d+( cuentas| restantes)?$/.test(t)) { est.todas = true; return true; }
    if (t === 'Mes por mes' || t === 'Ocultar los meses') { est.meses = !est.meses; return true; }
    if (tel && b && t.startsWith('Lo que viene en 4 semanas')) { va('#/ventas/viene'); return false; }
    if (!grupo) return undefined;
    if (esGente(grupo)) { est.persona = t === 'Equipo' ? '' : personaDe(t); est.todas = false; est.filtro = ''; return true; }
    est.filtro = sinCuenta(t); est.todas = false;
    return true;
  } };

// Semanas y meses: #/ventas/semanas. The week in course to begin with; the arrows go week by week, or month by month.
export const semanas = { nombre: 'Semanas y meses',
  pinta(D, est, tel) {
    est.vec = vecinosSem(D, est);
    return tel ? semanas_tel(semanasTel(D, est))[1] : semanas_comp(semanasComp(D, est));
  },
  toca(e, est, tel) {
    const { b, t, grupo } = tocado(e), f = flecha(b);
    if (f >= 0) { if (!est.vec[f]) return false; Object.assign(est, { cual: est.vec[f], todos: false }); return true; }
    if (/^Ver los \d+$/.test(t)) { est.todos = true; return true; }
    if (!grupo) return undefined;
    const g = grupo.getAttribute('aria-label');
    if (g === 'Periodo' || g === 'Vista') { if ((t === 'Mes') !== (est.periodo === 'Mes')) Object.assign(est, { periodo: t === 'Mes' ? 'Mes' : 'Semana', cual: '', todos: false }); return true; }
    est.persona = t === 'Equipo' ? '' : personaDe(t); est.todos = false;      // whose weeks
    return true;
  } };

// KPIs: #/ventas/kpis. Each person's board as it stands today; Dirección chooses whose.
export const kpis = { nombre: 'KPIs',
  pinta(D, est, tel) {
    const d = tel ? kpisTel(D, est) : kpisComp(D, est); est.claves = d.claves || []; est.nombres = tel ? d.personas : (d.tableros || []).map((t) => t[0]);
    est.calPersona = d.cal_persona || ''; est.mesAntes = d.mes_antes || '';
    return tel ? kpis_tel(d)[1] : kpis_comp(d);
  },
  // The month that ended: whoever applies it runs or applies the close (POST /api/cierre); the owner reopens one with a
  // second tap. The quality score: the owner corrects it (a form) or has Spark grade the last week again.
  toca(e, est, tel, va) {
    const { b, t, grupo } = tocado(e);
    if (b && b.tagName === 'BUTTON' && /^(Correr el ensayo|Volver a correr el ensayo|Aplicar el ajuste) de /.test(t)) { salva(est, 'cierre', { mes: est.mesAntes }).then(() => est.pintar()); return true; }
    if (b && t === 'Reabrir este cierre') { est.reabrir = true; return true; }
    if (b && t === 'Toca otra vez para reabrir') { salva(est, 'admin/preguntas', { reabrir_cierre: est.mesAntes }, () => { est.reabrir = false; }).then(() => est.pintar()); return true; }
    if (b && t === 'Corregir la calificación') { va('#/ventas/kpis/+calidad', { persona: est.calPersona }); return false; }
    if (b && t === 'Calificar otra vez') { est.calificando = true; salva(est, 'admin/calidad', { rehacer: true }).then(() => { est.calificando = false; est.pintar(); }); return true; }
    if (!grupo) return undefined;
    const i = (est.nombres || []).indexOf(sinCuenta(t)), j = i >= 0 ? i : (est.nombres || []).indexOf(t);
    if (j >= 0) { est.tablero = est.claves[j]; return true; }
    return undefined;
  } };

// Efectividad: #/ventas/efectividad, and #/ventas/efectividad/<persona> from that person's KPIs. A rep sees only his own.
export const efectividad = { nombre: 'Efectividad',
  pinta(D, est, tel) { return tel ? efect_tel(efectTel(D, est, est.arg ? decodeURIComponent(est.arg) : ''))[1] : efect_comp(efectComp(D, est)); },
  toca(e, est, tel, va) {
    const { b, t, grupo } = tocado(e);
    if (tel && b && b.tagName === 'A' && t === 'KPIs') { if (history.length > 1) history.back(); else va('#/ventas/kpis'); return false; }
    if (!grupo) return undefined;
    est.persona = t === 'Equipo' ? '' : t;
    if (tel && est.arg) { location.replace('#/ventas/efectividad'); return false; }
    return true;
  } };

// Por confirmar: #/ventas/confirmar, and #/ventas/confirmar/<order> with that order in the card. +confirmar says what it
// is; +verificar is Dirección's last word. On the computer the form takes the card's place; on the phone it is a sheet.
export const confirmar = { nombre: 'Por confirmar', ficha: true,
  pinta(D, est, tel) {
    if (tel) return confirmar_tel(confirmarTel(D, est))[1];
    const k = est.arg ? decodeURIComponent(est.arg) : '';
    est.d = confirmarComp(D, { ...est, elegido: est.cerrada ? null : k || undefined });
    return confirmar_comp({ ...est.d, panel: est.panel || '' });
  },
  toca(e, est, tel, va, abre) {
    const { b, t, grupo } = tocado(e), base = '#/ventas/confirmar', d = est.d || {};
    if (est.guardado && b) est.guardado = false;      // the "saved" bar leaves with the next tap
    if (b) est.error = '';
    const elige = () => { est.cerrada = false; if (est.arg) location.replace(base); };
    if (tel) { if (!grupo) return undefined; if (esGente(grupo)) est.persona = t === 'Equipo' ? '' : personaDe(t); else est.filtro = sinCuenta(t); return true; }
    const fila = e.target.closest('tr[data-k]');
    if (fila) { est.cerrada = false; const k = fila.dataset.k, ver = !!(b && t === 'Verificar'); location.replace(`${base}/${enc(k)}`); if (ver) abre('verificar'); return false; }
    if (b && b.closest('aside')) {
      // the card in view is the first of the list until one is chosen: an action on it puts its order in the address first
      const abierta = () => { if (!est.arg && d.elegido) location.replace(`${base}/${enc(d.elegido)}`); };
      if (b.getAttribute('aria-label') === 'Cerrar') { est.cerrada = true; if (est.arg) location.replace(base); return true; }
      if (t === 'Decir qué es' || t === 'Cambiar lo que dije' || t === 'Cambiar lo que dijo') { abierta(); abre('confirmar'); return false; }
      if (t === 'Verificar') { abierta(); abre('verificar'); return false; }
      if (t === 'Reabrir la verificación') return manda(est, 'admin/revision', { numero: d.elegido, reabrir: true }, (m) => { est.error = m; });
      if (/^Preguntarle a /.test(t) && d.pregunta) { va('#/buzon/+pregunta', d.pregunta); return false; }
      return true;
    }
    if (!grupo) return undefined;
    elige();
    if (esGente(grupo)) est.persona = t === 'Equipo' ? '' : personaDe(t); else est.filtro = sinCuenta(t);
    return true;
  } };

// Lo que viene: #/ventas/viene. On the computer two views, week by week and the funnel in money, where a bar opens who is
// in it; on the phone one screen whose bars open in place.
export const viene = { nombre: 'Lo que viene', ficha: true,
  pinta(D, est, tel) { return tel ? viene_tel(vieneTel(D, est))[1] : viene_comp(vieneComp(D, est)); },
  toca(e, est, tel, va) {
    const { b, t, grupo } = tocado(e), barra = e.target.closest('button[data-k]');
    if (barra) { const k = barra.dataset.k; est.barra = tel && est.barra === k ? '' : k; est.todos = false; return true; }
    if (b && /^Ver los \d+$/.test(t)) { est.todos = true; return true; }
    if (tel && b && b.tagName === 'A' && t === 'Ventas') { if (history.length > 1) history.back(); else va('#/ventas/mes'); return false; }
    if (!tel && b && b.closest('aside') && b.getAttribute('aria-label') === 'Cerrar') { est.barra = null; return true; }
    if (b && b.parentElement && b.parentElement.getAttribute('aria-label') === 'Vista') { est.vista = t; est.todos = false; return true; }
    if (!grupo) return undefined;
    est.persona = t === 'Equipo' ? '' : personaDe(t); est.todos = false; if (est.barra === null) est.barra = '';
    return true;
  } };
