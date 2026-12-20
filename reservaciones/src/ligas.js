// The links Pulso hands out in replies: where to book, the menu, the experiences, the shop, the club and the fact
// sheets. All of them are already public (the card app at hola.dosbuhos.com shows the same ones). Claude puts the
// ones that answer a guest into a draft. A library people can add to (menus, price lists, photos) comes after Eric
// approves what goes in it (16 Dec 2026).
const OT = 'https://www.opentable.com.mx/booking/experiences-availability?rid=1258120&restref=1258120&lang=es-MX&ot_source=Restaurant%20website&experienceId=';
export const LIGAS = [
  { grupo: 'Reservar', titulo: 'Mesa en el restaurante (OpenTable, de 1 a 10 personas)', url: 'https://www.opentable.com.mx/r/bodega-dos-buhos-reservations-san-miguel-de-allende-1?restref=1258120&lang=es-MX&ot_source=Restaurant%20website' },
  { grupo: 'Reservar', titulo: 'Menú degustación de cinco tiempos, con o sin maridaje', url: `${OT}793495` },
  { grupo: 'Reservar', titulo: 'Visita guiada y cuatro vinos', url: `${OT}796500` },
  { grupo: 'Reservar', titulo: 'Cuatro vinos en la barra, sin recorrido', url: `${OT}842882` },
  { grupo: 'Reservar', titulo: 'Picnic en el viñedo (con un día de anticipación)', url: `${OT}793530` },
  { grupo: 'Reservar', titulo: 'Petanca y espumoso, de dos a seis personas', url: `${OT}796410` },
  { grupo: 'Menús', titulo: 'Menú del restaurante', url: 'https://dosbuhos.com/menu/' },
  { grupo: 'Vinos', titulo: 'Tienda en línea', url: 'https://dosbuhos.com/shop/' },
  { grupo: 'Vinos', titulo: 'El Círculo, club de vinos', url: 'https://dosbuhos.com/wine-club/' },
  { grupo: 'Vinos', titulo: 'Fichas técnicas de los vinos (PDF)', url: 'https://hola.dosbuhos.com/docs/Dos-Buhos-Fichas-Tecnicas-2025-ES.pdf' },
  { grupo: 'Conócenos', titulo: 'Dos Búhos en una página: visitas, restaurante, eventos, vinos, fotos', url: 'https://hola.dosbuhos.com' },
  { grupo: 'Conócenos', titulo: 'Cómo llegar (Google Maps)', url: 'https://maps.google.com/?q=Bodega+Dos+Buhos+San+Miguel+de+Allende' },
  { grupo: 'Prensa', titulo: 'Kit de prensa', url: 'https://hola.dosbuhos.com/press/' },
];

/** How a link reads in an email (Eric, 20 Dec 2026: "Book here" instead of OpenTable's whole address). The address
 *  keeps every parameter (restref, ot_source: OpenTable charges less for bookings from our own site); only the text
 *  the guest sees is short. The same rule is in diseno/app/app.js (etiquetaLiga), for a reply copied into Gmail. */
export function etiquetaLiga(url, ingles) {
  let u; try { u = new URL(url); } catch { return url; }
  if (/opentable\./.test(u.hostname)) return ingles ? 'Book here' : 'Reservar aquí';
  if (/dosbuhos\.com$/.test(u.hostname) && /^\/menu\/?$/.test(u.pathname)) return ingles ? 'See the menu' : 'Ver el menú';
  if (/google\.[a-z.]+$/.test(u.hostname) && /maps|\/maps/.test(u.hostname + u.pathname)) return ingles ? 'Directions' : 'Cómo llegar';
  return `${u.hostname.replace(/^www\./, '')}${u.pathname.length > 1 ? u.pathname.replace(/\/$/, '') : ''}`;
}
/** A reply in English? Counted by its everyday words, so the link text matches the language. */
export const enIngles = (t) => { const s = String(t).replace(/https?:\/\/\S+/g, ' ');
  if (/^\s*(hi|hello|dear|good (morning|afternoon|evening))\b/i.test(s)) return true; if (/^\s*(hola|buen[oa]s|estimad[oa])\b/i.test(s)) return false;
  return (s.match(/\b(the|and|you|your|we|for|with|here|is|it|our|to|of|per|are)\b/gi) || []).length > (s.match(/\b(el|la|los|las|que|para|con|usted|aquí|tu|es|de|del|y|por|un|una|nuestro|nuestra)\b/gi) || []).length; };
const escH = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** The reply as HTML: paragraphs and line breaks kept, each address a short link. */
export function htmlConLigas(texto) {
  const ingles = enIngles(texto);
  const cuerpo = escH(texto).replace(/https?:\/\/[^\s<>"]+[^\s<>".,;:!?)]/g, (u) => { const real = u.replace(/&amp;/g, '&');
    return `<a href="${escH(real)}">${escH(etiquetaLiga(real, ingles))}</a>`; });
  return `<div style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; line-height: 1.5; color: #1c1a18">${cuerpo.split(/\n{2,}/).map((p) => `<p style="margin: 0 0 12px">${p.replace(/\n/g, '<br>')}</p>`).join('')}</div>`;
}
