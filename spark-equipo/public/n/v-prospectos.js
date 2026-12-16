// Prospectos on real data.
//   #/prospectos/leads[/<lead>]      the leads that came in through Pulso or were added by hand; one open is the card on the
//                                    computer and a sheet on the phone. +lead_nuevo, +lead_tarea, +lead_contacte, +lead_noaplica
//   #/prospectos/zonas[/<what>]      three views under one address: the zones (z~<zone> opens one), the list of prospects
//                                    (p~<prospect> opens one) and, for Dirección, the United States (u~<state>). +contacto and
//                                    +valor open on a prospect
//   #/prospectos/distribuidores[/<prospect>]   the distributors being scouted. +contacto, +valor
// What a person chose on a screen (the view, a filter, the kind) stays in est while they are on it.
import { leads_comp, leads_tel, lead_ficha_tel, prospectos_comp, distrib_comp, distrib_tel, prospecto_ficha_tel, zonas_comp, zonas_tel, zonas_dir_tel, usa_comp, usa_tel } from './kit/fy.js';
import { leadsComp, leadsTel, leadFichaTel, prospectosComp, zonasComp, zonasTel, zonasDirTel, usaComp, usaTel, distribComp, distribTel, lugarFichaTel, enPulso, zonas as zonasDe } from './prospectos.js';
import { paraWa, primerTel } from './vivo.js';
import { sinCuenta } from './ruta.js';
import { tocado } from './vista.js';

const enc = encodeURIComponent;
const llama = (tel, como) => { if (como === 'WhatsApp') window.open(`https://wa.me/${paraWa(tel)}`, '_blank', 'noopener'); else location.href = `tel:${primerTel(tel)}`; };
const atras = (base) => { if (history.length > 1) history.back(); else location.hash = base; };
// A place is "saved" until the next tap; what the server refused is said once.
const limpia = (est, b) => { if (est.guardado && b) est.guardado = false; if (b) est.error = ''; };

// ---------------- Leads entrantes ----------------
const L = '#/prospectos/leads';
export const leads = { nombre: 'Leads entrantes', ficha: true,
  pinta(D, est, tel) {
    const id = est.arg ? decodeURIComponent(est.arg) : '';
    if (!tel) { est.d = leadsComp(D, { ...est, elegido: est.cerrada ? null : id || undefined }); est.f = null; return leads_comp({ ...est.d, panel: est.panel || '' }); }
    est.f = id ? leadFichaTel(D, id, est) : null;
    if (id && !est.f) location.replace(L);      // a lead that was closed has no sheet: its address goes back to the list
    return est.f ? lead_ficha_tel(est.f)[1] : leads_tel(leadsTel(D, est))[1];
  },
  toca(e, est, tel, va, abre) {
    const { b, t, grupo } = tocado(e), d = (tel ? est.f : est.d) || {}, id = tel ? d.id : d.elegido;
    limpia(est, b);
    const fila = !tel && e.target.closest('tr[data-k]');
    if (fila) { est.cerrada = false; location.replace(`${L}/${enc(fila.dataset.k)}`); return false; }
    if (!b) return undefined;
    // an action on the card in view puts its lead in the address first (on the computer the first of the list is shown before any is chosen)
    const con = (forma) => { if (!tel && !est.arg && id) location.replace(`${L}/${enc(id)}`); abre(forma); return false; };
    if (!tel && t === 'Nuevo lead' && b.closest('section')) { abre('lead_nuevo'); return false; }
    if (tel ? !!est.f : !!b.closest('aside')) {
      if (b.getAttribute('aria-label') === 'Cerrar') { if (tel) { atras(L); return false; } est.cerrada = true; if (est.arg) location.replace(L); return true; }
      if (t === 'Correo' && d.mail) { location.href = `mailto:${d.mail}`; return false; }
      if (t === 'Llamar' && d.tel) { location.href = `tel:${d.tel}`; return false; }
      if (t === 'Asignar a alguien') return con('lead_tarea');
      if (t === 'Ya lo contacté' || t === 'Anotar otro contacto') return con('lead_contacte');
      if (t === 'No aplica' || t === 'No aplica para ventas') return con('lead_noaplica');
      if (t === 'Ver la conversación' && id) { window.open(enPulso(id), '_blank', 'noopener'); return false; }
      if (t === 'Pasarlo a cuenta' && d.lead) { va('#/cuentas/directorio/+cuenta_nueva', { nombre: d.lead.nombre, telefono: d.lead.tel, email: d.lead.mail, lleva: d.lead.de }); return false; }
      return tel ? undefined : true;
    }
    if (!grupo) return undefined;
    est.filtro = sinCuenta(t); est.cerrada = false; if (est.arg) location.replace(L);
    return true;
  } };

// ---------------- A prospect's card, the same on Zonas y prospectos and on Distribuidores ----------------
// d: what the screen drew (its prospect's phone, who carries it and its account); abierta: puts the prospect in the address.
function tocaProspecto(b, t, d, abierta, va, abre) {
  if (t === 'WhatsApp' || t === 'Llamar') { if (d.tel) llama(d.tel, t); return false; }
  if (t === 'Registrar contacto') { abierta(); abre('contacto'); return false; }
  if (t === 'Ajustar') { abierta(); abre('valor'); return false; }
  const m = t.match(/^Hacerle tarea a (.+)$/);
  if (m && d.lugar) { va('#/tareas/+tarea', { persona: m[1], cuenta: d.lugar.cuenta || d.lugar.nombre }); return false; }
  return undefined;
}

// ---------------- Zonas y prospectos ----------------
const Z = '#/prospectos/zonas';
// what is open under the address: ['z', zone], ['p', prospect], ['u', state] or ['', '']
const parte = (est) => { const m = (est.arg ? decodeURIComponent(est.arg) : '').match(/^([zpu])~(.+)$/); return m ? [m[1], m[2]] : ['', '']; };
const VISTA = { z: 'Zonas', p: 'Prospectos', u: 'Estados Unidos' };
export const zonas = { nombre: 'Zonas y prospectos', ficha: true,
  pinta(D, est, tel) {
    const [k, v] = parte(est), admin = !!D.yo.admin;
    est.vista = VISTA[k] || est.vista || (tel && !admin ? 'Prospectos' : 'Zonas');      // what is open says which view this is; a rep's phone has one screen
    if (est.vista === 'Estados Unidos' && !admin) est.vista = 'Zonas';
    est.f = null;
    if (tel) {
      if (k === 'p') { est.f = lugarFichaTel(D, v, est); if (est.f) return prospecto_ficha_tel(est.f)[1]; }
      if (!admin) return zonas_tel(zonasTel(D, est))[1];
      if (est.vista === 'Estados Unidos') return usa_tel(usaTel(D, { elegido: k === 'u' ? v : est.usa }))[1];
      if (est.vista === 'Prospectos' || k === 'z') { const z = k === 'z' ? zonasDe(D).find((x) => x.k === v) : null; return zonas_tel(zonasTel(D, z ? { ...est, zonaF: z.nombre } : est))[1]; }
      return zonas_dir_tel(zonasDirTel(D))[1];
    }
    const elegido = est.cerrada ? null : undefined;
    if (est.vista === 'Prospectos') { est.d = prospectosComp(D, { ...est, elegido: est.cerrada ? null : k === 'p' ? v : undefined }); return prospectos_comp({ ...est.d, panel: est.panel || '' }); }
    if (est.vista === 'Estados Unidos') { est.d = usaComp(D, { elegido: k === 'u' ? v : elegido }); return usa_comp(est.d); }
    est.d = zonasComp(D, { elegido: k === 'z' ? v : elegido }); return zonas_comp(est.d);
  },
  // the two lists of the list of prospects (the kind and the zone) are real lists: a choice comes as it is made
  escribe(e, est) {
    const s = e.target.closest('select'); if (!s) return;
    if (s.getAttribute('aria-label') === 'Tipo') est.tipo = s.value; else est.zonaF = s.value;
    Object.assign(est, { todos: false, cerrada: false }); if (est.arg) location.replace(Z); else est.pintar();
  },
  toca(e, est, tel, va, abre) {
    const { b, t, grupo } = tocado(e), d = est.d || {}, [k] = parte(est);
    limpia(est, b);
    // to another address of this place. It answers false: the screen is painted when the address has changed, not before
    // (what is open under the address says which view this is, and the old address would say the old one)
    const a = (que) => { est.cerrada = false; location.replace(que ? `${Z}/${enc(que)}` : Z); return false; };
    const fila = e.target.closest('[data-k]');
    if (!b && !fila) return undefined;
    // the view: Zonas, the list of prospects, the United States
    if (b && b.parentElement.getAttribute('aria-label') === 'Vista') { Object.assign(est, { vista: sinCuenta(t), cerrada: false, todos: false, usa: '' }); return est.arg ? a('') : true; }
    if (b && b.getAttribute('aria-label') === 'Ver el mapa') { Object.assign(est, { vista: 'Zonas', cerrada: false }); return est.arg ? a('') : true; }
    if (tel) {
      if (est.f && b) {      // the sheet of one prospect
        if (b.getAttribute('aria-label') === 'Cerrar') { atras(Z); return false; }
        return tocaProspecto(b, t, est.f, () => {}, va, abre);
      }
      if (fila && est.vista === 'Estados Unidos') { est.usa = est.usa === fila.dataset.k ? '' : fila.dataset.k; return k === 'u' ? a('') : true; }      // a state opens in place
      if (fila && est.vista === 'Zonas') { va(`${Z}/${enc(`z~${fila.dataset.k}`)}`); return false; }      // a zone leads to its prospects
      if (b && t === 'Verlos') { Object.assign(est, { filtro: 'Por contactar', todos: false }); return true; }
    } else {
      if (fila && fila.tagName === 'TR') return a(`${est.vista === 'Prospectos' ? 'p' : est.vista === 'Estados Unidos' ? 'u' : 'z'}~${fila.dataset.k}`);
      if (b && b.closest('aside')) {
        if (b.getAttribute('aria-label') === 'Cerrar') { est.cerrada = true; if (est.arg) location.replace(Z); return true; }
        if (est.vista === 'Prospectos') { const r = tocaProspecto(b, t, d, () => { if (k !== 'p' && d.elegido) location.replace(`${Z}/${enc(`p~${d.elegido}`)}`); }, va, abre); return r === undefined ? true : r; }
        if (est.vista === 'Zonas') {
          if (/^Ver los \d+$/.test(t)) { Object.assign(est, { vista: 'Prospectos', zonaF: d.zonaCorta || '', filtro: '', tipo: '', todos: false, cerrada: false }); return est.arg ? a('') : true; }
          if (t === 'Prospecto nuevo en esta zona') { va('#/cuentas/directorio/+cuenta_nueva', { zona: d.zonaNombre }); return false; }
        }
        return true;
      }
    }
    if (b && /^Ver los \d+$/.test(t)) { est.todos = true; return true; }
    if (!grupo) return undefined;
    Object.assign(est, { filtro: sinCuenta(t), todos: false, cerrada: false }); if (k === 'p') a('');
    return true;
  } };

// ---------------- Distribuidores ----------------
const DI = '#/prospectos/distribuidores';
export const distribuidores = { nombre: 'Distribuidores', ficha: true,
  pinta(D, est, tel) {
    const n = est.arg ? decodeURIComponent(est.arg) : '';
    est.f = tel && n ? lugarFichaTel(D, n, est) : null;
    if (tel) return est.f ? prospecto_ficha_tel(est.f)[1] : distrib_tel(distribTel(D, est))[1];
    est.d = distribComp(D, { ...est, elegido: est.cerrada ? null : n || undefined });
    return distrib_comp({ ...est.d, panel: est.panel || '' });
  },
  toca(e, est, tel, va, abre) {
    const { b, t, grupo } = tocado(e), d = est.d || {};
    limpia(est, b);
    if (!b) { const fila = !tel && e.target.closest('tr[data-k]'); if (fila) { est.cerrada = false; location.replace(`${DI}/${enc(fila.dataset.k)}`); return false; } return undefined; }
    if (tel && est.f) { if (b.getAttribute('aria-label') === 'Cerrar') { atras(DI); return false; } return tocaProspecto(b, t, est.f, () => {}, va, abre); }
    if (!tel) {
      const fila = e.target.closest('tr[data-k]');
      if (fila && !b.closest('aside')) { est.cerrada = false; location.replace(`${DI}/${enc(fila.dataset.k)}`); return false; }
      if (t === 'Nuevo distribuidor' && b.closest('section')) { va('#/cuentas/directorio/+cuenta_nueva', { tipo: 'Distribuidor' }); return false; }
      if (b.closest('aside')) {
        if (b.getAttribute('aria-label') === 'Cerrar') { est.cerrada = true; if (est.arg) location.replace(DI); return true; }
        const r = tocaProspecto(b, t, d, () => { if (!est.arg && d.elegido) location.replace(`${DI}/${enc(d.elegido)}`); }, va, abre); return r === undefined ? true : r;
      }
    }
    if (/^Ver los \d+$/.test(t)) { est.todos = true; return true; }
    if (/^Solo fríos/.test(t)) { est.frios = !est.frios; est.todos = false; return true; }
    if (!grupo) return undefined;
    Object.assign(est, { filtro: sinCuenta(t), todos: false, cerrada: false, frios: false }); if (est.arg) location.replace(DI);
    return true;
  } };
