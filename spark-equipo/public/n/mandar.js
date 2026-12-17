// Recursos → Para mandar and Vinos on real data: everything the QR card carries (hola.dosbuhos.com), ready to send by
// WhatsApp or as a link, and the 19 wines (vinos.js). In the shape the kit's screens take (kit/fj.js). Pure.
import { esc, buzon, quien } from './vivo.js';
import { peso } from './num.js';
import { VINOS, FAMILIAS } from './vinos.js';
import { materiales } from './recursos.js';

const CARD = 'https://hola.dosbuhos.com', DOC = `${CARD}/docs`;
// Each person's own card on the QR site (the house's when the person has none).
const SUYA = { 'José Luis': 'joseluis', Carlos: 'carlos', Melanie: 'melanie', Michael: 'michael', Eric: 'eric' };
const OPENTABLE = 'https://www.opentable.com.mx/restref/client/?restref=1258120&lang=es-MX&ot_source=Restaurant%20website';
export const RT = ['Para mandar', 'Vinos', 'Materiales de venta', 'Premios'];
const slugDe = (yo) => SUYA[yo.persona] || (yo.dueno ? 'eric' : '');

/** What is sent most, in the order it is asked for: what it is, the text that goes with it and its link. */
export function kit(D) {
  const tuya = slugDe(D.yo), P = materiales(D).filter((m) => m.cat === 'Listas de precios' && /2027/.test(`${m.titulo || m.nombre || ''} ${m.url || ''}`));
  return [
    { k: 'sommeliers', icono: 'doc', titulo: 'Presentación para sommeliers 2026', sub: 'La que se manda primero a un restaurante.', lang: 'ES', url: `${DOC}/Dos-Buhos-Presentacion-Sommeliers-2026.pdf`, texto: 'Te comparto la presentación de Bodega Dos Búhos para sommeliers' },
    { k: 'fichas', icono: 'glass', titulo: 'Fichas técnicas 2025', sub: 'Los 19 vinos: uva, crianza, maridaje.', lang: 'ES · EN', url: `${DOC}/Dos-Buhos-Fichas-Tecnicas-2025-ES.pdf`, texto: 'Las fichas técnicas de nuestros vinos' },
    { k: 'precios', icono: 'list', titulo: 'Lista de precios 2027', sub: 'Precio a restaurante, distribuidor y público.', lang: '', url: P[0] ? P[0].url || '' : '', texto: 'Nuestra lista de precios 2027',
      falta: P[0] && P[0].url ? '' : 'Falta. Cuando Dirección la suba a Materiales, aparece aquí.' },
    { k: 'premios', icono: 'award', titulo: 'Premios y puntos', sub: 'Cada medalla y calificación, la más nueva primero.', lang: 'ES · EN', url: `${DOC}/Dos-Buhos-Premios-ES.pdf`, texto: 'Los premios y puntos de Dos Búhos' },
    { k: 'prensa', icono: 'doc', titulo: 'Kit de prensa', sub: 'Historia, datos, vinos, premios y contacto.', lang: 'ES · EN', url: `${DOC}/Dos-Buhos-Kit-de-Prensa-ES.pdf`, texto: 'El kit de prensa de Bodega Dos Búhos' },
    { k: 'visita', icono: 'cal', titulo: 'Reservar visita y cata', sub: 'La visita guiada con 4 vinos, en OpenTable.', lang: '', url: OPENTABLE, texto: 'Para reservar la visita y degustación en Dos Búhos' },
    { k: 'club', icono: 'users', titulo: 'Club de vino', sub: 'Los cuatro Círculos y cómo inscribirse.', lang: '', url: 'https://dosbuhos.com/wine-club/', texto: 'El club de vino de Dos Búhos' },
    { k: 'tarjeta', icono: 'spark', titulo: tuya ? 'Tu tarjeta digital' : 'Tarjeta digital de la bodega', sub: `hola.dosbuhos.com${tuya ? `/${tuya}` : ''}: ${tuya ? 'tu contacto' : 'el contacto'} y todo lo de la bodega.`, lang: 'ES · EN',
      url: `${CARD}/${tuya}`, texto: 'Mi contacto y todo lo de Bodega Dos Búhos' },
  ].map((x) => ({ falta: '', ...x }));
}
export const BODEGA = [
  { k: 'b-visita', icono: 'glass', titulo: 'Visita y degustación', sub: 'Mié a dom · OpenTable', url: OPENTABLE, texto: 'Te invito a la visita y degustación de 4 vinos en Bodega Dos Búhos, San Miguel de Allende. Se reserva aquí' },
  { k: 'b-restaurante', icono: 'home', titulo: 'Restaurante', sub: 'Comida en el jardín · OpenTable', url: OPENTABLE, texto: 'Te invito a comer en el restaurante de Bodega Dos Búhos. Se reserva aquí' },
  { k: 'b-eventos', icono: 'users', titulo: 'Eventos y bodas', sub: 'WhatsApp de Melanie', url: 'https://wa.me/524151390978', texto: 'Para eventos y bodas en Dos Búhos, escríbele a Melanie' },
  { k: 'b-tienda', icono: 'store', titulo: 'Tienda en línea', sub: 'dosbuhos.com/todos-los-vinos', url: 'https://dosbuhos.com/todos-los-vinos/', texto: 'Nuestros vinos en la tienda en línea' }];
const FAV = ['aglianico', 'tempranillo-gr', 'mosaico-tinto', 'anaranjado'];
const foto = (slug) => `vinos/${slug}.webp`;
const tono = (a) => (/^(Gran Oro|Oro)/.test(a) ? 'a' : /pts/.test(a) ? 'a' : 'n');
export const vinoDe = (slug) => VINOS.find((v) => v.slug === slug) || null;
const fav = (v) => ({ slug: v.slug, nombre: esc(v.nombre), precio: peso(v.precio), premio: esc(v.premios[0] || v.tipo), foto: foto(v.slug), ir: `#/recursos/vinos/${v.slug}` });
const banda = (D) => [['Vinos', String(VINOS.length), 'Cada uno con su botella, nota de cata y premios.', null],
  ['Materiales', String(materiales(D).length), 'Fichas, listas, presentaciones y fotos, en Materiales de venta.', null]];

/** WhatsApp's text for one wine: its name, kind, note, awards and where to buy it. */
export const textoVino = (v) => `${v.nombre} (${v.tipo})\n${v.nota}${v.premios.length ? `\n${v.premios.join(' · ')}` : ''}\n${v.tienda}`;

export function mandarComp(D, est = {}) {
  return { pestanas: RT, banda: banda(D), kit: kit(D).map((x) => ({ ...x, copiar: est.copiado === x.k ? 'Liga copiada' : 'Copiar liga' })), favoritos: FAV.map(vinoDe).filter(Boolean).map(fav),
    bodega: BODEGA.map((b) => [b.k, b.icono, b.titulo, b.sub]), equipo: equipo(D), ver_vinos: `Ver los ${VINOS.length}`, buzon: buzon(D), quien: quien(D.yo).etiqueta };
}
const equipo = (D) => [['Materiales y fotos', 'Todo lo que se ha subido: fichas, listas, presentaciones y fotos.', '#/recursos/materiales'],
  ['Dónde nos venden', 'Restaurantes, tiendas y distribuidores, por ciudad.', '#/recursos/donde'], ['Premios', 'Cada medalla con su vino y su año.', '#/recursos/premios']];
export function mandarTel(D, est = {}) { const d = mandarComp(D, est); return { pestanas: RT, kit: d.kit, favoritos: d.favoritos, bodega: d.bodega, equipo: d.equipo, ver_vinos: d.ver_vinos, buzon: d.buzon }; }

const ficha = (v) => ({ nombre: esc(v.nombre), tipo: esc(v.tipo), uva: esc(v.uva), precio: peso(v.precio), nota: esc(v.nota), premios: v.premios.map((a) => [esc(a), tono(a)]), foto: foto(v.slug), para: '' });
export function vinosComp(D, est = {}) {
  const el = est.elegido === null ? null : vinoDe(est.elegido || '') || vinoDe('aglianico');
  return { pestanas: RT, banda: banda(D), buzon: buzon(D), quien: quien(D.yo).etiqueta, ficha: el ? ficha(el) : null,
    familias: FAMILIAS.map((f) => [f, VINOS.filter((v) => v.familia === f).map((v) => ({ slug: v.slug, nombre: esc(v.nombre), tipo: esc(v.tipo), precio: peso(v.precio), premios: v.premios.slice(0, 2).map((a) => [esc(a), tono(a)]), foto: foto(v.slug), sel: !!el && el.slug === v.slug }))]) };
}
export const vinosTel = (D) => ({ pestanas: RT, buzon: buzon(D), familias: FAMILIAS.map((f) => [f, VINOS.filter((v) => v.familia === f).map(fav)]) });
export const vinoHoja = (slug) => { const v = vinoDe(slug); return v ? ficha(v) : null; };
