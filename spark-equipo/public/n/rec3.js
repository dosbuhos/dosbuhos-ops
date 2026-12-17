// Recursos, third version (17 Dec 2026), on real data: the five pages of the kit's fk.py (Para mandar, Vinos, Materiales
// y fotos, Premios, Dónde nos venden) and a photo category of the QR card's library. Pure: what the screens take.
import { esc, buzon, quien } from './vivo.js';
import { peso } from './num.js';
import { VINOS, FAMILIAS } from './vinos.js';
import { kit, BODEGA } from './mandar.js';
import { materiales, PREMIOS_PDF, textoDonde, HOLA } from './recursos.js';
import { premios_familias, premio_vino } from './kit/fr.js';
import { DONDE } from '../marca.js';

const FOTO = `${HOLA}/photos`;
const base = (D, tel) => ({ tel, buzon: buzon(D), quien: quien(D.yo).etiqueta });
const oro = (a) => /^(Gran Oro|Doble Oro|Oro)\b/.test(a) || (/(\d+) puntos/.exec(a) || [0, 0])[1] >= 93 || /(\d+) pts/.test(a);
const fmt = (n) => n.toLocaleString('en-US');

// ---------------- Para mandar ----------------
// Each link a client gets, with a photo of the place it leads to (the QR card's photos).
const FOTOS_LIGA = { 'b-visita': 'seated-tasting.jpg', 'b-restaurante': 'lunch-table.jpg', 'b-eventos': 'event-table-courtyard.jpg', 'b-tienda': 'ab-wine-shop.jpg', club: 'ab-barrel-racks.jpg' };
export const LIGAS = (D) => [...BODEGA, ...kit(D).filter((x) => x.k === 'club').map((x) => ({ ...x, sub: 'Los cuatro Círculos y cómo inscribirse' }))];
export function recMandar(D, tel) {
  const T = kit(D).find((x) => x.k === 'tarjeta');
  return { ...base(D, tel), ligas: LIGAS(D).map((x) => ({ k: x.k, foto: `${FOTO}/${FOTOS_LIGA[x.k]}`, titulo: x.titulo, sub: x.sub })),
    tarjeta: { k: 'tarjeta', titulo: T.url.replace(/^https:\/\//, '').replace(/\/$/, ''), sub: /\/\w+$/.test(T.url) ? 'Tu tarjeta digital con todo lo de la bodega, para dejarla en cada visita.' : 'La tarjeta digital de la bodega, para dejarla en cada visita.' } };
}

// ---------------- Vinos ----------------
export const FAMILIAS_V = ['Todas', ...FAMILIAS];
export function recVinos(D, tel, familia = 'Todas') {
  const L = VINOS.filter((v) => familia === 'Todas' || v.familia === familia);
  return { ...base(D, tel), familias: FAMILIAS_V, familia, cuenta: `${L.length} ${L.length === 1 ? 'vino' : 'vinos'}`,
    vinos: L.map((v) => ({ slug: v.slug, foto: `vinos/${v.slug}.webp`, nombre: esc(v.nombre), tipo: esc(v.tipo), precio: peso(v.precio), premios: v.premios.slice(0, 2).map((a) => [esc(a), oro(a)]) })) };
}

// ---------------- Materiales y fotos ----------------
const PORTADA = (url) => { const m = /\/docs\/([\w-]+)\.(pdf|zip)$/i.exec(url || ''); return m ? `../mat/${m[1]}.webp` : ''; };
// The documents: what the QR card carries for a client (not the links, which are on Para mandar), then what Dirección added.
export function docs(D) {
  const K = kit(D).filter((x) => !['visita', 'club', 'tarjeta'].includes(x.k)).map((x) => ({ k: x.k, titulo: x.titulo, meta: [x.sub, x.lang].filter(Boolean).join(' · '), url: x.url, texto: x.texto, falta: x.falta || '' }));
  const M = materiales(D).filter((m) => m.id != null && !K.some((x) => x.url === m.url)).map((m) => ({ k: m.k, titulo: m.titulo, meta: [m.cat, m.formato || m.tipo].filter(Boolean).join(' · '), url: m.url, texto: m.titulo.replace(/&amp;/g, '&'), falta: '' }));
  const logos = { k: 'logos', titulo: 'Logos', meta: 'Los logotipos de Dos Búhos · ZIP', url: `${HOLA}/docs/Dos-Buhos-Logos.zip`, texto: 'Los logos de Dos Búhos', falta: '' };
  return [...K, ...M, logos];
}
// gallery: the QR card's library, [{ es, items: [[thumb, full], ...] }, ...], or null while it loads (false: it failed)
export function recMateriales(D, tel, abierto, gallery) {
  const G = gallery || [];
  return { ...base(D, tel), boton: D.yo.admin ? 'Agregar material' : '', abierto: !!abierto, cargando: !!abierto && gallery == null,
    docs: docs(D).map((x) => ({ k: x.k, portada: PORTADA(x.url), tipo: x.falta ? 'PDF' : /\.zip$/i.test(x.url) ? 'ZIP' : /\.pdf$/i.test(x.url) ? 'PDF' : 'LIGA', titulo: esc(x.titulo), meta: esc(x.meta), falta: esc(x.falta) })),
    cats: G.map((c, i) => ({ i: String(i), foto: c.items.length ? HOLA + c.items[0][0] : '', nombre: esc(c.es), n: String(c.items.length) })),
    fotos_total: G.length ? `${fmt(G.reduce((t, c) => t + c.items.length, 0))} fotos` : 'Unas 1,000 fotos' };
}
export function recFotos(D, tel, c) {
  return { ...base(D, tel), titulo: esc(c.es), nota: `${c.items.length} ${c.items.length === 1 ? 'foto' : 'fotos'}. Toca una para verla en grande y mandarla.`,
    fotos: c.items.map((f, i) => ({ k: String(i), thumb: HOLA + f[0] })) };
}
export const recFoto = (c, i) => ({ url: HOLA + c.items[i][1], fondo: HOLA + c.items[i][0], pie: `${esc(c.es)} · ${i + 1} de ${c.items.length}` });

// ---------------- Premios ----------------
const anio = (l) => +((/(\d{4})\s*$/.exec(l) || [])[1] || 0);
export function recPremios(D, tel) {
  const W = premios_familias().map((_, i) => premio_vino(i));
  let top = null;
  for (const w of W) for (const [l] of w.filas) { const s = anio(l) * 10 + (oro(l) ? 1 : 0); if (!top || s > top.s) top = { s, t: `${w.nombre}: ${l}` }; }
  return { ...base(D, tel), foto: `${FOTO}/hacienda.jpg`, arriba: esc(top ? top.t : 'Premios y puntos'),
    vinos: W.map((w, i) => ({ k: `v${i}`, nombre: esc(w.nombre), premios: [...w.filas.slice(0, 4).map(([l]) => [esc(l), oro(l)]), ...(w.filas.length > 4 ? [[`y ${w.filas.length - 4} más`, false]] : [])] })) };
}
export const textoListaPremios = () => `Premios y puntos de Bodega Dos Búhos: ${PREMIOS_PDF[0]}`;

// ---------------- Dónde nos venden ----------------
const SIN = ['Importador', 'En la bodega'];
export const GRUPOS_D = [...new Set(DONDE.flatMap((p) => p.grupos.map((g) => g.titulo)).filter((t) => !SIN.includes(t)))];
export function recDonde(D, tel, grupo, copiado) {
  const g = GRUPOS_D.includes(grupo) ? grupo : GRUPOS_D[0];
  const filas = DONDE.flatMap((p) => (p.grupos.find((x) => x.titulo === g) || { filas: [] }).filas.map(([r, L]) => [esc(p.pais === 'México' ? r || p.pais : r ? `${r} · ${p.pais}` : p.pais), esc(L.join(' · '))]));
  return { ...base(D, tel), grupos: GRUPOS_D, grupo: g, filas, copiado: !!copiado };
}
export const textoGrupo = (grupo) => DONDE.filter((p) => p.grupos.some((x) => x.titulo === grupo)).map((p) => textoDonde(`${p.pais}: ${grupo}`)).join('\n\n');
