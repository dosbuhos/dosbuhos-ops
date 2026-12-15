// The states the frames never showed (stage 0 of the rollout): loading, nothing to list, could not load, no signal, and
// very long names and notes. One strip under the wood bar and one message block serve every section; the wording is the
// app's own (public/app.js, public/offline.js). Drawn on the Reservas day page, for Eric's OK before they are built.
import { C, IC, IC2, T, enLinea } from './mz.mjs';
import { paginas as HB } from './hib.mjs';
import { css as cssHD, html as htmlHD } from './hibrido-d.mjs';
import { css as cssRM } from './reservas-m.mjs';
import { marcos as RTEL } from '../u/r-tel.mjs';
import { TEMA } from '../u/base.mjs';

const B = TEMA.beige, FR = RTEL.hoy(B, { w: 390 }), linT = (h) => enLinea(h, FR.css);
export const cssEst = `
.es-tira { display: flex; align-items: flex-start; gap: 10px; padding: 10px 16px 11px; background: ${C.suave}; border-bottom: 1px solid ${T.raya}; color: ${C.tinta}; font-size: 13.5px; line-height: 1.4; }
.es-tira-i { flex: none; display: inline-flex; padding-top: 1px; color: ${T.aviso}; }
.es-tira b { font-weight: 650; }
.es-msj { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding: 26px 16px 32px; }
.es-msj-i { display: inline-flex; margin-bottom: 4px; color: ${C.muted}; }
.es-msj-mal { color: ${T.mal}; }
.es-msj-t { font-size: 18px; font-weight: 650; line-height: 1.3; color: ${C.tinta}; }
.es-msj-p { font-size: 15px; line-height: 1.45; color: ${C.tinta2}; max-width: 34em; }
.es-msj-b { margin-top: 10px; display: inline-flex; align-items: center; gap: 7px; min-height: 44px; padding: 0 16px; border-radius: 10px; border: 1px solid ${T.raya2}; background: transparent; color: ${C.tinta}; font-size: 15px; font-weight: 650; }
.es-esq { display: block; flex: none; border-radius: 5px; background: ${T.raya}; }
.es-esq-o { background: ${C.etiqueta3}; }
.es-cd { padding: 15px 16px 16px; border-bottom: 1px solid ${T.raya}; display: flex; flex-direction: column; gap: 11px; }
.es-cd-1 { display: flex; align-items: center; justify-content: space-between; }
.es-h2 { padding: 20px 16px 6px; font-size: 24px; line-height: 1.15; }
`;
// the phone day frame, cut into its parts: wood bar, dark band, body, tabs at the bottom
const tel = HB['Hibrido-tel-reservas'].html, i1 = tel.indexOf('<section class="m-banda"'), i2 = tel.indexOf('</section>', i1) + 10, resto = tel.slice(i2), i3 = resto.lastIndexOf('<div><nav');
const cabeza = tel.slice(0, i1), bandaHoy = tel.slice(i1, i2), cuerpo = resto.slice(0, i3), pie = resto.slice(i3);
if (i1 < 0 || i3 < 0 || !pie.includes('</nav>')) throw new Error('la pagina de telefono cambio de forma');
// a short screen still fills the phone: the tabs stay at the bottom
const alta = cabeza.replace('<div class="pg movil">', '<div class="pg movil" style="min-height: 900px; display: flex; flex-direction: column">');
if (alta === cabeza) throw new Error('no encontre la raiz de la pagina');
const esq = (w, h, o) => `<span class="es-esq${o ? ' es-esq-o' : ''}" style="width: ${w}; height: ${h}px"></span>`;
const banda = (linea, extra, cargando) => `<section class="m-banda" aria-label="El día"${cargando ? ' aria-busy="true"' : ''}>
  <div>
    <div class="m-clima">${linea}</div>
    <div class="m-titulo"><h1 class="m-titulo-t bodoni">Sábado 19 de diciembre</h1></div>
  </div>${extra}
</section>`;
const msj = ({ icono, mal, titulo, texto, boton }) => `<div class="es-msj"${mal ? ' role="alert"' : ''}><span class="es-msj-i${mal ? ' es-msj-mal' : ''}">${icono}</span><div class="es-msj-t">${titulo}</div><p class="es-msj-p">${texto}</p>${boton ? `<button class="es-msj-b" type="button">${boton}</button>` : ''}</div>`;
const tira = (html) => `<div class="es-tira" role="status"><span class="es-tira-i">${IC2.alerta(18)}</span><span>${html}</span></div>`;

const cargando = `${alta}${banda(`${IC2.calendario(17)}<span>Cargando…</span>`, `
  <div class="m-heroe">${esq('88px', 58, 1)}<div style="flex: 1; display: flex; flex-direction: column; gap: 9px">${esq('72%', 16, 1)}${esq('92%', 12, 1)}</div></div>
  <div><div class="m-fila">${esq('36%', 13, 1)}${esq('24%', 17, 1)}</div><div class="m-fila" style="padding-bottom: 0">${esq('44%', 13, 1)}${esq('20%', 17, 1)}</div></div>`, true)}
<main aria-busy="true" style="flex: 1"><h2 class="es-h2 bodoni">Reservaciones de hoy</h2>
${[['62%', '84%'], ['48%', '70%'], ['70%', '58%'], ['54%', '78%']].map(([a, b], i) => `<div class="es-cd"${i === 3 ? ' style="border-bottom: 0"' : ''}><div class="es-cd-1">${esq('66px', 20)}${esq('104px', 22)}</div>${esq(a, 17)}${esq(b, 13)}</div>`).join('\n')}
</main>
${pie}`;
const sinNada = `${cabeza}${bandaHoy}${cuerpo.slice(0, cuerpo.indexOf('<div role="list"'))}</section></main></div></div>
${msj({ icono: IC2.lupa(24), titulo: 'Nada con estos filtros', texto: 'Quita un filtro o busca el nombre en otro día.', boton: 'Quitar los filtros' })}
${pie}`;
const error = `${alta}${banda(`${IC2.alerta(17)}<span>No hay nada guardado de este día.</span>`, '')}
<main style="flex: 1">${msj({ icono: IC2.alerta(24), mal: true, titulo: 'No se pudo cargar', texto: 'Revisa tu conexión e intenta de nuevo.', boton: `${IC.giro(18)}Reintentar` })}</main>
${pie}`;
const sinSenal = `${cabeza}${tira('<b>Sin conexión.</b> Mostrando lo guardado hace 12 min; se actualiza solo al volver la red. <b>2 cambios esperan</b> señal para guardarse.')}
${bandaHoy}${cuerpo}${pie}`;
// the same pages with the longest things a day brings: double surnames, a long request, a long address
const LARGO = [['Ricardo Montiel', 'María Fernanda de los Ángeles Villaseñor Echeverría'], ['Ana Lucía Prieto', 'Maximiliano Alejandro Fernández de Córdoba y Zubiría'],
  ['Mesa en la sombra, por favor', 'Mesa en la sombra, lejos de la música y cerca del baño: viene una persona mayor en silla de ruedas y dos niños pequeños'],
  ['Club de lectura, cuenta separada por persona.', 'Club de lectura de los jueves, cuenta separada por persona y dos botellas que traen ellas para descorchar.'],
  ['ricardo.montiel@example.com', 'mariafernanda.villasenor.echeverria@despachovillasenoryasociados.example.com']];
const alargar = (h) => { if (!h.includes(LARGO[0][0]) || !h.includes(LARGO[1][0])) throw new Error('faltan los nombres que se alargan'); return LARGO.reduce((s, [a, b]) => s.replaceAll(a, b), h); };
const cssTel = cssRM + cssEst;
const m = (archivo, titulo, w, pagina) => ({ archivo, titulo, w, ...(pagina ? { pagina: true } : {}) });
export const paginas = {
  'Estado-tel-cargando': { css: cssTel, html: cargando, meta: m('Estado-tel-cargando', 'Estados: cargando', 390) },
  'Estado-tel-sin-resultados': { css: cssTel, html: sinNada, meta: m('Estado-tel-sin-resultados', 'Estados: nada con estos filtros', 390) },
  'Estado-tel-error': { css: cssTel, html: error, meta: m('Estado-tel-error', 'Estados: no se pudo cargar', 390) },
  'Estado-tel-sin-senal': { css: cssTel, html: sinSenal, meta: m('Estado-tel-sin-senal', 'Estados: sin conexión y con cambios por guardar', 390) },
  'Estado-tel-largos': { css: cssTel, html: alargar(tel), meta: m('Estado-tel-largos', 'Estados: nombres y notas muy largos, teléfono', 390) },
  'Estado-largos': { css: cssHD, html: alargar(htmlHD), meta: m('Estado-largos', 'Estados: nombres y notas muy largos, computadora', 1440, true) },
};
