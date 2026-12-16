// Recursos on real data, in the shape the kit's screens take (kit/fr.js): the sales materials (the links Dirección adds,
// and the photos of the bottles the QR card serves), where Dos Búhos is sold (the QR card's list, public/marca.js) and the
// awards (the same file). Pure; what a person typed is escaped here.
import { esc, plural, MES, dias, corta, buzon, quien } from './vivo.js';
import { peso } from './num.js';
import { DONDE } from '../marca.js';
import { SEMANA_PCT, SEMANA_TOPE, VENCIDA_DIAS } from '../regla.js';

export const HOLA = 'https://hola.dosbuhos.com';
const RT = ['Para mandar', 'Vinos', 'Materiales de venta', 'Premios'];      // the first two: mandar.js
const dm = (d) => `${+d.slice(8, 10)} ${MES[+d.slice(5, 7) - 1].slice(0, 3)}`, diaMes = (d) => `${+d.slice(8, 10)} de ${MES[+d.slice(5, 7) - 1]}`;
const sinAcento = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// Files hosted on the QR card (hola.dosbuhos.com/docs): pages and size (public/mas.js keeps the same list for today's app).
const DOCS = { 'Dos-Buhos-Brand-Deck-2025': [16, 3.4], 'Dos-Buhos-Brand-Deck-2025-JP': [16, 3.5], 'Dos-Buhos-Presentacion-Sommeliers-2026': [9, 1.9], 'Dos-Buhos-Fichas-Tecnicas-2025-ES': [22, 3.8], 'Dos-Buhos-Technical-Sheets-2025-EN': [22, 1.8],
  'Dos-Buhos-Kit-de-Prensa-ES': [16, 8.5], 'Dos-Buhos-Press-Kit-EN': [16, 8.5], 'Dos-Buhos-Premios-ES': [1, 0.4], 'Dos-Buhos-Awards-EN': [1, 0.4], 'Dos-Buhos-Press-Photos': [27, 6.6, 'fotos'], 'Dos-Buhos-Logos': [13, 1.5, 'archivos'] };
// The bottles the QR card has a photo of, and the name a buyer knows.
const VINOS = { aglianico: 'Aglianico Gran Reserva', anaranjado: 'Espontáneo Anaranjado', 'cab-franc': 'Cabernet Franc Gran Reserva', 'cab-sauvignon': 'Cabernet Sauvignon Gran Reserva', chenin: 'Chenin Blanc', 'espumoso-rose': '1524 Espumoso Rosé', grenache: 'Grenache Gran Reserva',
  montepulciano: '1524 Montepulciano', 'mosaico-blanco': '1524 Mosaico Blanco', 'mosaico-tinto': '1524 Mosaico Tinto', petnat: 'Espontáneo Pet Nat', roble: 'Blend Roble', 'rose-1524': '1524 Rosé', sauvignon: 'Sauvignon Blanc', seleccion: 'Selección Especial',
  'semillon-sb': 'Sauvignon Blanc – Semillón', 'tempranillo-1524': '1524 Tempranillo', 'tempranillo-gr': 'Tempranillo Gran Reserva', 'vin-dorange': "1524 Vin d'Orange Amères" };
/** What the awards page offers to send: the one-page sheets in Spanish and English. */
export const PREMIOS_PDF = [`${HOLA}/docs/Dos-Buhos-Premios-ES.pdf`, `${HOLA}/docs/Dos-Buhos-Awards-EN.pdf`];
/** The technical sheets, for "Ver la ficha" on a wine's awards. */
export const FICHAS_PDF = `${HOLA}/docs/Dos-Buhos-Fichas-Tecnicas-2025-ES.pdf`;
// The kinds of material, in the order of the screen: the name the screen uses for what is stored.
const CATS = [['Fichas', ['Notas de cata']], ['Listas de precios', ['Listas de precios']], ['Presentaciones', ['Presentaciones']], ['Prensa y premios', ['Prensa y premios']], ['Fotos', ['Fotos y logos']], ['Otros', ['Otros']]];
/** The kinds a material can be saved under (the worker stores these names). */
export const CATEGORIAS = ['Listas de precios', 'Presentaciones', 'Notas de cata', 'Prensa y premios', 'Fotos y logos', 'Otros'];
const catDe = (c) => (CATS.find(([, L]) => L.includes(c)) || ['Otros'])[0];

/** Every material: the links Dirección added and a photo of each bottle. k: 'm<id>' or 'b<bottle>'. */
export function materiales(D) {
  const M = (D.materiales || []).map((m) => { const base = (String(m.url).split('/').pop() || '').replace(/\.(pdf|zip)$/i, ''), info = String(m.url).startsWith(`${HOLA}/docs/`) ? DOCS[base] : null, ext = (/\.(pdf|zip)$/i.exec(m.url) || [])[1];
    const tipo = ext ? ext.toUpperCase() : /drive\.google|docs\.google/.test(m.url) ? 'Drive' : 'Liga';
    return { k: `m${m.id}`, id: m.id, cat: catDe(m.categoria), guardada: m.categoria, titulo: m.titulo, nota: m.nota || '', url: m.url, tipo, formato: info ? `${tipo} · ${plural(info[0], info[2] === 'fotos' ? 'foto' : info[2] === 'archivos' ? 'archivo' : 'página', info[2] || 'páginas')} · ${info[1]} MB` : tipo }; });
  const B = Object.entries(VINOS).map(([b, n]) => ({ k: `b${b}`, id: null, cat: 'Fotos', guardada: '', titulo: `Botella: ${n}`, nota: 'Foto para mandar o publicar', url: `${HOLA}/bottles/${b}.webp`, tipo: 'Foto', formato: 'Foto · WEBP' }));
  return [...M, ...B];
}
export const materialDe = (D, k) => materiales(D).find((m) => m.k === k) || null;
// The places where Dos Búhos is sold, by country, kind and city, with what is searched (only the places that match).
function lugares(busca) {
  const q = sinAcento(busca).trim();
  return DONDE.map((p) => ({ pais: p.pais, grupos: p.grupos.map((g) => ({ titulo: g.titulo, filas: g.filas.map(([r, L]) => [r, L.filter((x) => !q || sinAcento(x).includes(q))]).filter(([, L]) => L.length) })).filter((g) => g.filas.length) }));
}
const cuantos = (g) => new Set(g.filas.flatMap(([, L]) => L)).size;
const nDe = (pais, titulo) => { const p = DONDE.find((x) => x.pais === pais), g = p && p.grupos.find((x) => x.titulo === titulo); return g ? cuantos(g) : 0; };
export const lugaresCuantos = () => sumarG(DONDE.flatMap((p) => p.grupos.filter((g) => g.titulo !== 'En la bodega' && g.titulo !== 'Importador')));
const sumarG = (G) => G.reduce((t, g) => t + cuantos(g), 0);
/** The text of a group, or of everything, to copy or to send. */
export function textoDonde(cual) {
  const G = DONDE.flatMap((p) => p.grupos.map((g) => ({ p, g }))).filter(({ p, g }) => !cual || `${p.pais}: ${g.titulo}` === cual);
  return G.map(({ p, g }) => `Dos Búhos · ${g.titulo} en ${p.pais}\n` + g.filas.map(([r, L]) => (r ? `${r}: ` : '') + L.join(', ')).join('\n')).join('\n\n');
}

// What the band says on the three pages: how many materials, the promotion in force, and the next year's price list.
function banda(D) {
  const M = materiales(D), hoy = D.hoy, anio = +hoy.slice(0, 4) + (+hoy.slice(5, 7) >= 10 ? 1 : 0), n = (c) => M.filter((m) => m.cat === c).length;
  const partes = [['Fichas', 'ficha', 'fichas'], ['Listas de precios', 'lista de precios', 'listas de precios'], ['Presentaciones', 'presentación', 'presentaciones'], ['Prensa y premios', 'de prensa', 'de prensa'], ['Fotos', 'foto', 'fotos']]
    .filter(([c]) => n(c)).map(([c, a, b]) => (c === 'Prensa y premios' ? `${n(c)} de prensa` : plural(n(c), a, b)));
  const P = vigentes(D), p0 = P.find((p) => p.estado === 'Vigente'), a0 = p0 ? avance(D, p0) : null;
  const lista = M.find((m) => m.cat === 'Listas de precios' && String(m.titulo).includes(String(anio)));
  const comp = (D.plan || []).find((c) => c.estado !== 'hecho' && /lista de precios/i.test(c.titulo || '') && String(c.titulo).includes(String(anio)));
  return [['Materiales', String(M.length), partes.length ? `${partes.slice(0, -1).join(', ')}${partes.length > 1 ? ' y ' : ''}${partes[partes.length - 1]}.` : 'Ninguno todavía.', null],
    ['Promoción vigente', p0 ? esc(p0.nombre) : 'Ninguna', p0 ? `${p0.fin ? `Hasta el ${diaMes(p0.fin)}. ` : ''}${a0.n ? `${a0.g === 1 ? '1 cuenta ya la ganó' : `${a0.g} cuentas ya la ganaron`} y ${a0.c === 1 ? '1 está cerca' : `${a0.c} están cerca`}.` : ''}`.trim() : 'No hay promociones vigentes.', null],
    [`Lista de precios ${anio}`, lista ? 'Lista' : 'Falta', lista ? esc(lista.titulo) : comp && comp.fecha ? (comp.fecha < hoy ? `Compromiso de ${esc(comp.persona)}: era para el ${diaMes(comp.fecha)}.` : `Compromiso de ${esc(comp.persona)} para el ${diaMes(comp.fecha)}.`) : D.yo.admin ? 'Se agrega aquí con su liga.' : 'Pídesela a Dirección.', lista ? 'g' : 'a']];
}
// The promotions in force or about to start (30 days), as the team sees them.
function vigentes(D) {
  const hoy = D.hoy;
  return (D.promociones || []).filter((p) => (D.yo.admin || p.visible) && !(p.fin && p.fin < hoy) && !(p.inicio && dias(hoy, p.inicio) > 30))
    .map((p) => ({ ...p, estado: p.inicio && p.inicio > hoy ? 'Por empezar' : 'Vigente' }));
}
function avance(D, p) {
  const A = (p.avance || []).filter((a) => D.yo.admin || a.vendedor === D.yo.persona);
  return { n: A.length, g: A.filter((a) => a.objetivo && a.lleva >= a.objetivo).length, c: A.filter((a) => a.objetivo && a.lleva < a.objetivo && a.lleva >= a.objetivo * 0.9).length, cerca: A.filter((a) => a.objetivo && a.lleva < a.objetivo && a.lleva >= a.objetivo * 0.9).map((a) => a.cuenta) };
}
function promos(D, tel) {
  const P = vigentes(D); if (!P.length) return null;
  const filas = P.map((p) => { const a = avance(D, p), cuando = p.estado === 'Vigente' ? (p.fin ? `Hasta el ${dm(p.fin)}` : 'Vigente') : `Empieza el ${dm(p.inicio)}`;
    const linea = a.n ? (D.yo.admin ? `${a.g === 1 ? '1 cuenta ya la ganó' : `${a.g} cuentas ya la ganaron`} y ${a.c === 1 ? '1 está cerca' : `${a.c} están cerca`}.` : a.cerca.length ? `Tus cuentas cerca: ${esc(a.cerca.slice(0, 3).join(' y '))}.` : `${a.g ? `${plural(a.g, 'cuenta tuya ya la ganó', 'cuentas tuyas ya la ganaron')}.` : 'Ninguna cuenta tuya cerca todavía.'}`)
      : esc(p.aplica ? `Aplica a: ${p.aplica}.` : '');
    return [esc(p.nombre), esc(p.resumen || corta(p.detalle, 160)), cuando, p.estado === 'Vigente' ? 'g' : 'n', linea]; });
  const v = P.filter((p) => p.estado === 'Vigente').length, e = P.length - v;
  return tel ? { cuenta: [v ? `${v} ${v === 1 ? 'vigente' : 'vigentes'}` : '', e ? `${e} por empezar` : ''].filter(Boolean).join(' · '), filas } : { enlace: ['Abrir en Plan', '#/plan/estrategia'], filas };
}
const base = (D, tel) => (tel ? { buzon: buzon(D), pestanas: RT } : { buzon: buzon(D), quien: quien(D.yo).etiqueta, panel: '', pestanas: RT, boton: D.yo.admin ? 'Agregar material' : '' });
const filtrosDe = (D, M) => [...CATS.filter(([c]) => c === 'Listas de precios' || M.some((m) => m.cat === c)).map(([c]) => [c, M.filter((m) => m.cat === c).length, c === 'Listas de precios' && !M.some((m) => m.cat === c) ? 'a' : 'n']), ['Dónde nos venden', lugaresCuantos(), 'n']];
const buscaEn = (m, q) => !q || sinAcento(`${m.titulo} ${m.nota} ${m.cat}`).includes(q);
/** The rules of the team, in a card of their own (computer) or a sheet (phone): how the work is measured. */
export function reglas(D) {
  const R = D.reglas || {};
  return [['Contactos por semana', '30 por persona: 6 por día hábil. Se cuentan los que quedan en el CRM.'],
    ['Cierre de la semana', 'El lunes a las 9 pm. Lo que se registra después cuenta tarde.'],
    ['CRM al día', `Al menos un contacto en la semana, cada uno con la fecha del siguiente, y ningún seguimiento con más de ${VENCIDA_DIAS} días de vencido.`],
    ['Semana sin el CRM al día', `Cuesta ${SEMANA_PCT}% de la comisión del mes, cada vez, hasta ${SEMANA_TOPE}%. Se aplica al cierre del mes.`],
    ['KPIs', 'Resultados 60, actividad en el CRM 25 y calidad de los contactos 15.'],
    ['Eventos', `Se piden 15 días antes. La venta esperada debe ser al menos 3 veces el costo, con el vino a ${peso(R.botella_muestra || 200)} por botella; se cierran en 7 días.`]];
}

// ---------------- Materiales de venta ----------------
/** Materials on the computer (kit: fr.recursos_comp). est: { filtro, busca, elegido: a material's key or null, todos, quitar } */
export function recursosComp(D, est = {}) {
  const M = materiales(D), F = filtrosDe(D, M), filtro = F.some(([c]) => c === est.filtro) && est.filtro !== 'Dónde nos venden' ? est.filtro : F[0][0], q = sinAcento(est.busca || '').trim();
  const L = M.filter((m) => (q ? true : m.cat === filtro) && buscaEn(m, q)), n = est.todos ? 999 : 12;
  const el = est.elegido === null ? null : (est.elegido && M.find((m) => m.k === est.elegido)) || L[0] || null;
  return { ...base(D, false), titulo: 'Materiales de venta', pestana: 'Materiales de venta', busca: esc(est.busca || ''), banda: banda(D), promos: promos(D, false),
    filtros: F, filtro: q ? '' : filtro, pista: q ? `Lo que dice "${esc(est.busca)}", en todos los materiales.` : 'Una fila abre el material; el botón lo manda por WhatsApp sin abrirlo.',
    columnas: [['Material', 'left'], ['Formato', 'left'], ['', 'right']],
    filas: L.slice(0, n).map((m) => ({ t: esc(m.titulo), d: esc(m.nota), muts: [m.formato], nums: [], sel: !!el && el.k === m.k, clave: m.k })),
    vacio: q ? 'Ningún material dice eso.' : filtro === 'Listas de precios' ? (D.yo.admin ? 'Falta la lista de precios: es lo primero que un vendedor necesita aquí. Agrégala con su liga.' : 'Falta la lista de precios. Pídesela a Dirección mientras se sube aquí.') : 'Nada en esta lista todavía.',
    resto: L.length > n ? `Ver los ${L.length}` : '', reglas: true, ficha: est.reglas ? fichaReglas(D) : el ? fichaM(D, el, est) : null, elegido: el ? el.k : '' };
}
const fichaReglas = (D) => ({ antes: 'Cómo se mide el trabajo', nombre: 'Reglas del equipo', sub: 'Las mismas para todo el equipo.', guardado: '', acciones: [], principal: null, compartida: null, enviados: null, reglas: reglas(D), enlaces: [] });
function fichaM(D, m, est) {
  const quita = est.quitar === m.k;
  return { antes: `${m.cat === 'Fichas' ? 'Ficha técnica' : m.cat} · ${m.tipo}`, nombre: esc(m.titulo), sub: [esc(m.nota), m.formato].filter(Boolean).join(' · '), guardado: est.copiado === m.k ? 'Liga copiada.' : '',
    acciones: [['Abrir', 'doc'], ['Copiar liga', null]], principal: ['Mandar por WhatsApp', 'wa'], compartida: null, enviados: null, reglas: [],
    enlaces: D.yo.admin && m.id ? [[quita ? 'Toca otra vez para quitarlo' : 'Quitar', '']] : [] };
}
/** Materials on the phone, and where we are sold under its chip (kit: fr.recursos_tel). est: { filtro, busca, todos } */
export function recursosTel(D, est = {}) {
  const M = materiales(D), F = filtrosDe(D, M), filtro = F.some(([c]) => c === est.filtro) ? est.filtro : F[0][0], q = sinAcento(est.busca || '').trim(), n = est.todos ? 999 : 12;
  const L = M.filter((m) => (q ? true : m.cat === filtro) && buscaEn(m, q));
  const donde = filtro === 'Dónde nos venden' && !q;
  return { ...base(D, true), titulo: 'Recursos', pestana: 'Materiales de venta', busca: esc(est.busca || ''), promos: promos(D, true), filtros: F.map(([c, x]) => [c, x]), filtro: q ? '' : filtro,
    filas: donde ? [] : L.slice(0, n).map((m) => [esc(m.titulo), esc([m.nota, m.formato].filter(Boolean).join(' · ')), m.k]),
    grupos: donde ? gruposTel(est.busca) : [], vacio: q ? 'Ningún material dice eso.' : filtro === 'Listas de precios' ? 'Falta la lista de precios.' : 'Nada en esta lista todavía.',
    resto: !donde && L.length > n ? `Ver los ${L.length}` : '', boton: D.yo.admin && !donde ? 'Agregar material' : '', reglas: true };
}
/** A material, or the rules, as a sheet on the phone (kit: fz.ficha_tel). */
export function materialTel(D, k, est = {}) {
  if (k === 'reglas') return { titulo: 'Reglas del equipo', antes: 'Cómo se mide el trabajo', nombre: 'Reglas del equipo', sub: 'Las mismas para todo el equipo.', guardado: '', error: '', etiquetas: [], botones: [], celdas: [], datos: reglas(D), nota: null, enlaces: [] };
  const m = materialDe(D, k); if (!m) return null;
  const f = fichaM(D, m, est);
  return { titulo: 'Material', antes: f.antes, nombre: f.nombre, sub: f.sub, guardado: f.guardado, error: esc(est.error || ''), etiquetas: [], botones: [['Mandar por WhatsApp', 'wa', 'pri'], ['Abrir', 'doc', 'sec'], ['Copiar liga', null, 'sec']], celdas: [], datos: [], nota: null, enlaces: f.enlaces };
}

// ---------------- Dónde nos venden ----------------
function gruposComp(busca) {
  return lugares(busca).flatMap((p) => p.grupos.map((g) => { const sinPlaza = g.filas.every(([r]) => !r);
    return { titulo: `${p.pais}: ${g.titulo.toLowerCase()}`, cuenta: String(cuantos(g)), titulos: [p.pais === 'México' ? 'Plaza' : 'Estado', g.titulo], al: null, nw: true, mut: false,
      filas: sinPlaza ? [] : g.filas.map(([r, L]) => [esc(r), esc(L.join(' · '))]), nota: sinPlaza ? esc(g.filas.flatMap(([, L]) => L).join(' · ')) : '' }; }));
}
function gruposTel(busca) {
  return lugares(busca).flatMap((p) => p.grupos.map((g) => ({ titulo: `${p.pais}: ${g.titulo.toLowerCase()}`, cuenta: String(cuantos(g)), filas: g.filas.map(([r, L]) => [esc(r), esc(L.join(' · '))]) })));
}
/** Where we are sold, on the computer (kit: fr.donde_comp). est: { busca } */
export function dondeComp(D, est = {}) {
  const M = materiales(D), mx = (t) => nDe('México', t), us = (t) => nDe('Estados Unidos', t), G = gruposComp(est.busca);
  return { ...base(D, false), titulo: 'Dónde nos venden', pestana: 'Materiales de venta', busca: esc(est.busca || ''), banda: banda(D), filtros: filtrosDe(D, M), filtro: 'Dónde nos venden',
    pista: 'A quién mandar a un cliente que pregunta dónde comprar. En San Miguel vende también la bodega.', grupos: G, vacio: 'No aparece en esta lista. Revisa el Directorio.',
    ficha: { antes: 'La lista de la tarjeta QR', nombre: 'Dónde nos venden', sub: 'México y Estados Unidos. Es la misma del kit de prensa.', guardado: est.copiado ? 'Copiado.' : '',
      acciones: [['Copiar todo', null], ['Abrir la tarjeta', null]], principal: ['Mandar por WhatsApp', 'wa'],
      datos: [['Distribuidores', `${mx('Distribuidores') + us('Distribuidores')}: ${mx('Distribuidores')} en México y ${us('Distribuidores')} en Estados Unidos`],
        ['Restaurantes y hoteles', `${mx('Restaurantes y hoteles')} en México y ${us('Restaurantes y hoteles')} en Estados Unidos`], ['Tiendas', `${mx('Tiendas')} en México y ${us('Tiendas')} en Estados Unidos`]],
      origen: `México: CRM y Zoho, corte al 10 de noviembre de 2026. Estados Unidos: reporte de ventas 2026.${D.yo.dueno ? '' : ' Si falta o sobra un lugar, avísale a Eric.'}`,
      enlaces: D.yo.admin ? [['Abrir Distribuidores', '#/prospectos/distribuidores'], ['Abrir Estados Unidos', '#/prospectos/zonas/u~TX']] : [] } };
}

// ---------------- Premios ----------------
/** The awards on the computer (kit: fr.premios_comp). est: { elegido: a wine's number, modo, todos, busca } */
export const premiosComp = (D, est = {}) => ({ titulo: 'Premios', buzon: buzon(D), quien: quien(D.yo).etiqueta, pestanas: RT, busca: esc(est.busca || ''), elegido: est.elegido == null ? null : Number(est.elegido),
  modo: est.modo === 'Por concurso' ? 'Por concurso' : 'Por vino', todos: !!est.todos, guardado: est.copiado ? '<p role="status" style="font-size: 14px; color: #2a6a3c; font-weight: 650;">Copiado.</p>' : '' });
/** A wine's awards as text, to copy or to send. */
export const textoPremios = (w) => `${w.nombre} · Dos Búhos\n` + w.filas.map(([l, c]) => `${l}${c ? ` (cosecha ${c})` : ''}`).join('\n');
/** A wine's awards as a sheet on the phone (kit: fz.ficha_tel). w: kit premio_vino(i) */
export const vinoTel = (w, est = {}) => ({ titulo: 'Premios', antes: `Vino · ${plural(w.filas.length, 'reconocimiento', 'reconocimientos')}`, nombre: esc(w.nombre), sub: 'Del más alto al más reciente', guardado: est.copiado ? 'Copiado.' : '', error: '', etiquetas: [],
  botones: [['Mandar por WhatsApp', 'wa', 'pri'], ['Copiar', null, 'sec']], celdas: [], datos: w.filas.map(([l, c]) => [c ? `Cosecha ${c}` : 'Sin cosecha', esc(l)]), nota: null, enlaces: [] });
