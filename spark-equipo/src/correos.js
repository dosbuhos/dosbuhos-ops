// Contact data found in the reps' email (Eric, 17 Dec 2026: "as a winery we own the clients"). For accounts missing a phone,
// a contact person or an email, Spark searches the sales mailboxes (read-only, GMAIL binding to the cellar Worker) for mail
// FROM the account's address or company domain, reads the sender's name and the phone numbers in the signature, and keeps
// them as suggestions. Nothing is written to an account until the rep or Dirección taps "Usar" on its card.

// Mail providers: their domain says nothing about which company wrote.
const PUBLICOS = /@(gmail|googlemail|hotmail|outlook|live|yahoo|icloud|me|aol|prodigy|msn|protonmail|yandex|zoho)\./i;
// Our own numbers and addresses never become a client's.
const NUESTROS = ['4151527013', '5127042059'];
const esNuestro = (e) => /@dosbuhos\.com$/i.test(e);
const GENERICO = /factur|contab|admin|pago|cxp|cfdi|tesorer|cobranza|info|contacto|recepcion/i;

export const correoDe = (de) => { const m = /<([^>]+)>/.exec(de || ''); return (m ? m[1] : String(de || '')).trim().toLowerCase(); };
export const nombreDe = (de) => { const m = /^\s*"?([^"<]+?)"?\s*</.exec(de || ''); const n = m ? m[1].trim() : '';
  return n && !n.includes('@') && /[a-záéíóúñ]/i.test(n) ? n.replace(/\s+/g, ' ') : ''; };

// The part of a message its sender wrote: everything above the first quoted reply.
export function propio(texto) {
  const L = String(texto || '').split(/\r?\n/), out = [];
  for (const l of L) {
    if (/^\s*>/.test(l) || /^\s*(El|On) .{4,160}(escribió|wrote):?\s*$/i.test(l) || /^-{2,}\s*(Mensaje original|Original Message|Forwarded message)/i.test(l) || /^\s*(De|From):\s.+@/i.test(l)) break;
    out.push(l);
  }
  return out.join('\n');
}

// Phone numbers in a signature, as 10 digits (Mexican and US numbers). Also accepts +52 / 52 1 prefixes.
export function telefonos(texto) {
  const firma = propio(texto).split('\n').slice(-25).join('\n'), out = [];
  for (const m of firma.matchAll(/(?:\+?\s?52[\s.-]?(?:1[\s.-]?)?)?\(?\d{2,3}\)?[\s.-]?\d{3,4}[\s.-]?\d{4}/g)) {
    let d = m[0].replace(/\D/g, '');
    if (d.length === 13 && d.startsWith('521')) d = d.slice(3); else if (d.length === 12 && d.startsWith('52')) d = d.slice(2); else if (d.length === 11 && d.startsWith('1')) d = d.slice(1);
    if (d.length !== 10 || NUESTROS.includes(d) || /^(\d)\1+$/.test(d)) continue;
    if (!out.includes(d)) out.push(d);
  }
  return out;
}
export const bonito = (d) => `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;

// What to search for one account: its own address, or its company domain when the address is not a public provider's.
export function busqueda(email) {
  const e = String(email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(e) || esNuestro(e)) return '';
  return PUBLICOS.test(e) ? `from:${e}` : `from:@${e.split('@')[1]}`;
}

// Reads the mailboxes for one account. cuenta: { clave, nombre, email, telefono, contacto }. Returns suggestions
// [{ campo: 'telefono'|'contacto'|'email', valor, fuente }] for what the account lacks (or nothing).
export async function buscaCuenta(env, buzones, cuenta) {
  const q = busqueda(cuenta.email);
  if (!q) return [];
  const vistos = new Map();      // a value seen once is suggested once, with its most recent source
  for (const buzon of buzones) {
    let L;
    try { L = await env.GMAIL.list(buzon, `${q} newer_than:2y`, '', 5); } catch (e) { continue; }
    for (const m of (L.mensajes || []).slice(0, 3)) {
      let H;
      try { H = await env.GMAIL.thread(buzon, m.hilo); } catch (e) { continue; }
      for (const x of H || []) {
        const de = correoDe(x.de);
        if (!de || esNuestro(de) || (PUBLICOS.test(de) ? de !== cuenta.email.toLowerCase() : de.split('@')[1] !== cuenta.email.toLowerCase().split('@')[1])) continue;
        const fecha = new Date(x.ms || 0).toISOString().slice(0, 10), fuente = `${nombreDe(x.de) || de} <${de}> · correo a ${buzon.split('@')[0]} del ${fecha}`;
        const add = (campo, valor) => { const k = campo + '|' + valor; if (!vistos.has(k) || vistos.get(k).fecha < fecha) vistos.set(k, { campo, valor, fuente, fecha }); };
        if (!cuenta.telefono) for (const t of telefonos(x.texto)) add('telefono', bonito(t));
        if (!cuenta.contacto && nombreDe(x.de)) add('contacto', nombreDe(x.de));
        // a person's address where the account only has a billing one (facturación, contabilidad...): the buyer's, to keep
        if (de !== cuenta.email.toLowerCase() && GENERICO.test(cuenta.email.split('@')[0]) && !GENERICO.test(de.split('@')[0])) add('email', de);
      }
    }
  }
  const O = { telefono: 0, contacto: 1, email: 2 };
  return [...vistos.values()].sort((a, b) => O[a.campo] - O[b.campo] || (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0)).slice(0, 6).map(({ campo, valor, fuente }) => ({ campo, valor, fuente }));
}
