// Accounts that live only in the CRM (prospects, and accounts not in Zoho yet) go into the client book too, with the contact
// person, phone and email the rep already wrote in the CRM sheet, so nobody types them again (José Luis, 22 Dec 2026).
// What someone saved in Spark (the cuentas table) wins; fields that came from the CRM are listed in de_crm.
import { norm } from './calc.js';

// "NA", "no tiene", "por conseguir" and the like are the reps' way of leaving a field blank.
const real = (v) => { v = String(v || '').trim(); return v && !/^(n\.?\/?a\.?|no( tiene| hay)?\.?|s\/?n|sin( dato| datos| info)?|por conseguir|pendiente|\?+|-+|x+)$/i.test(v) ? v : ''; };
const INTERNO = /^(interno|trabajo administrativo|home office|junta|administrativo)/;

/** contactos: CRM rows; directorio: the book so far; edit: Map clave → saved account; zn: Map zone → its name. */
export function soloCRM(contactos, directorio, edit, zn = new Map()) {
  const ya = new Set(directorio.map((d) => d.clave)), M = new Map();
  for (const r of [...(contactos || [])].sort((x, y) => (x.fecha < y.fecha ? 1 : -1))) {          // newest first
    const clave = norm(r.cuenta); if (!clave || ya.has(clave) || INTERNO.test(clave)) continue;
    const x = M.get(clave) || { clave, nombre: String(r.cuenta).trim(), vendedor: r.persona, ultimo_contacto: r.fecha, contacto: '', telefono: '', email: '', tipo: '' };
    if (!x.contacto) x.contacto = real(r.contacto);
    const t = real(r.telefono), correo = (t.match(/[\w.+-]+@[\w-]+\.[\w.]+/) || [''])[0];
    if (correo) { if (!x.email) x.email = correo; } else if (t && !x.telefono && t.replace(/\D/g, '').length >= 7) x.telefono = t;
    if (!x.tipo && r.tipo) x.tipo = r.tipo;
    M.set(clave, x);
  }
  return [...M.values()].map((x) => { const e = edit.get(x.clave) || {}, de = ['contacto', 'telefono', 'email'].filter((k) => !e[k] && x[k]);
    return { clave: x.clave, nombre: e.nombre || x.nombre, pais: 'México', zona: e.zona || '', zona_nombre: zn.get(e.zona) || 'Sin zona', vendedor: e.vendedor || x.vendedor, tipo: e.tipo || x.tipo,
      contacto: e.contacto || x.contacto, puesto: e.puesto || '', email: e.email || x.email, telefono: e.telefono || x.telefono, ciudad: e.ciudad || '', estado: e.estado || '', notas: e.notas || '',
      vendido: 0, prospecto: true, ultimo_contacto: x.ultimo_contacto, ...(de.length ? { de_crm: de } : {}) }; });
}
