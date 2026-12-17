// Written by diseno/kit/convierte.py from diseno/kit/fk.py: the code that drew the approved frames. Do not edit
// by hand; change the kit and convert again.
import { pg } from './fd.js';
import { d_filtro, p_band, p_chips, p_foot, p_tabs, p_title, p_top } from './fl.js';
import { ACC, AMB, BAND, BANDMUTED, BANDTXT, INK, MUTED, RULE, TOP, ic, serif_h1, tabs } from './lib.js';

export const TABS_REC = ['Para mandar', 'Vinos', 'Materiales y fotos', 'Premios', 'Dónde nos venden'];

export const SERIF = '\'Bodoni Moda\', \'Bodoni 72\', Didot, Georgia, serif';

export const BORDE = '#e3ddcf';

export const CREMA = '#fbfaf6';

export function _shell(d, activo, cuerpo) {
  let b;
  if (d['tel']) {
    b = p_band([p_title('Recursos'), p_tabs(TABS_REC, activo)], 0);
    return ['Recursos', p_top(d['buzon']) + b + `<div style="padding-bottom: 24px;">${cuerpo}</div>` + p_foot('Recursos')];
  }
  b = `<section style="background: ${BAND}; color: ${BANDTXT}`
    + `;"><div style="max-width: 1366px; margin: 0 auto; padding: 18px 32px 6px; display: flex; flex-direction: column; gap: 14px;">`
    + `${serif_h1('Recursos', 40)}${tabs(TABS_REC, activo, true)}</div></section>`;
  return ['Recursos', pg('Recursos', 'Recursos', b, `<div style="max-width: 1180px;">${cuerpo}</div>`, d['buzon'], d['quien'])];
}

export function _h2(t, kicker = '', nota = '') {
  const k = kicker ? `<p style="font-size: 12px; letter-spacing: .12em; text-transform: uppercase; color: ${ACC}; font-weight: 700;">${kicker}</p>` : '';
  const n = nota ? `<p style="font-size: 14.5px; line-height: 1.45; color: ${MUTED}; margin-top: 4px;">${nota}</p>` : '';
  return `<div style="margin-bottom: 14px;">${k}<h2 style="font-family: ${SERIF}; font-weight: 500; font-size: 27px; margin-top: 2px;">${t}</h2>${n}</div>`;
}

export function _boton(t, data, primario = true, icono = '') {
  if (primario) {
    return `<button type="button" ${data} style="flex: 1; min-height: 44px; border: 0; border-radius: 11px; background: ${ACC}`
    + `; color: #fff; font-weight: 700; font-size: 15px; display: inline-flex; align-items: center; justify-content: center; gap: 8px;">`
    + `${icono ? ic(icono, 17) : ''}${t}</button>`;
  }
  return `<button type="button" ${data}`
    + ` style="min-width: 96px; min-height: 44px; border: 1px solid #c9c2b2; border-radius: 11px; background: transparent; color: ${INK}`
    + `; font-weight: 650; font-size: 15px; padding: 0 14px;">${t}</button>`;
}

export function _pad(tel, html) {
  return tel ? `<div style="padding: 22px 16px 0;">${html}</div>` : `<div style="padding-top: 26px;">${html}</div>`;
}

export function _grid(tel, cols, html, gap = 14) {
  if (tel) {
    return `<div style="display: flex; flex-direction: column; gap: ${gap}px;">${html}</div>`;
  }
  return `<div style="display: grid; grid-template-columns: repeat(${cols}, minmax(0, 1fr)); gap: ${gap + 4}px;">${html}</div>`;
}

export const REC_MANDAR = { tel: true, buzon: 1, quien: 'Eric · Dirección', ligas: [{ k: 'b-visita', foto: 'https://hola.dosbuhos.com/photos/seated-tasting.jpg', titulo: 'Visita y degustación', sub: 'Recorrido y 4 vinos · mié a dom · OpenTable' }], tarjeta: { k: 'tarjeta', titulo: 'hola.dosbuhos.com/joseluis', sub: 'Tu tarjeta digital con todo lo de la bodega, para dejarla en cada visita.' } };

export function rec_mandar(d = REC_MANDAR) {
  const tel = d['tel'];
  const tarjetas = d['ligas'].map((x) => `<div data-k="${x['k']}" style="border-radius: 16px; overflow: hidden; background: ${CREMA}; border: 1px solid ${BORDE};"><img src="${x['foto']}`
    + `" alt="" style="width: 100%; height: ${tel ? 150 : 170}`
    + `px; object-fit: cover; display: block; background: #ebe6da;"><div style="padding: 12px 14px 14px;"><p style="font-family: ${SERIF}`
    + `; font-size: 23px; line-height: 1.2;">${x['titulo']}</p><p style="font-size: 14px; color: ${MUTED}; margin-top: 2px;">${x['sub']}`
    + `</p><div style="display: flex; gap: 10px; margin-top: 12px;">${_boton('Mandar', 'data-mandar', true, 'wa')}${_boton('Abrir', 'data-abrir', false)}`
    + `</div></div></div>`).join('');
  const T = d['tarjeta'];
  const tarjeta = `<div data-k="${T['k']}" style="border-radius: 16px; background: ${TOP}; color: ${BANDTXT}`
    + `; padding: 18px; margin-top: 16px;"><p style="font-size: 12px; letter-spacing: .12em; text-transform: uppercase; color: #e8c37a; font-weight: 700;">Tu tarjeta</p><p style="font-family: `
    + `${SERIF}; font-size: 23px; margin-top: 6px; overflow-wrap: anywhere;">${T['titulo']}</p><p style="font-size: 14px; color: ${BANDMUTED}`
    + `; margin-top: 4px;">${T['sub']}`
    + `</p><div style="display: flex; gap: 10px; margin-top: 12px; max-width: 420px;"><button type="button" data-mandar style="flex: 1; min-height: 44px; border: 0; border-radius: 11px; background: `
    + `${BANDTXT}; color: ${INK}`
    + `; font-weight: 700;">Mandar mi tarjeta</button><button type="button" data-abrir style="min-width: 96px; min-height: 44px; border: 1px solid #6b6a66; border-radius: 11px; background: transparent; color: `
    + `${BANDTXT}; font-weight: 650;">Abrir</button></div></div>`;
  const cuerpo = _pad(tel, _h2('Ligas para el cliente', 'Para mandar', 'Cada tarjeta es una liga. "Mandar" abre WhatsApp con el mensaje listo; "Abrir" te la enseña a ti.') + _grid(tel, 3, tarjetas) + tarjeta);
  return _shell(d, 'Para mandar', cuerpo);
}

export const REC_VINOS = { tel: true, buzon: 1, quien: 'Eric · Dirección', familias: ['Todas', 'Tintos'], familia: 'Todas', cuenta: '19 vinos', vinos: [{ slug: 'tempranillo-gr', foto: 'vinos/tempranillo-gr.webp', nombre: 'Tempranillo Gran Reserva', tipo: 'Tinto · Gran Reserva', precio: '$697', premios: [['Oro · Bacchus 2026', true]] }] };

export function rec_vinos(d = REC_VINOS) {
  let chips, filas;
  const tel = d['tel'];
  const filtro = tel ? p_chips(d['familias'].map((f) => [f, '', MUTED]), d['familia'], '14px 16px 0') : `<div style="padding-top: 22px; display: flex; align-items: center; gap: 14px;">${d_filtro('Familia', d['familias'], d['familia'])}`
    + `<span style="font-size: 14px; color: ${MUTED}; margin-bottom: 10px;">${d['cuenta']}</span></div>`;
  filas = '';
  for (const v of d['vinos']) {
    chips = v['premios'].map(([p, oro]) => `<span style="display: inline-block; padding: 3px 8px; border-radius: 999px; background: ${oro ? '#f6ead0' : '#ebe6da'}; color: `
    + `${oro ? '#7a5200' : '#4d4840'}; font-size: 12px; font-weight: 700;">${p}</span>`).join('');
    filas += `<button type="button" data-vino="${v['slug']}" style="display: flex; gap: 14px; width: 100%; padding: 14px 0; border: 0; border-bottom: 1px solid `
    + `${RULE}; background: transparent; color: ${INK}`
    + `; text-align: left;"><span style="flex: none; width: 76px; height: 120px; border-radius: 10px; background: #ede5d8; display: flex; align-items: flex-end; justify-content: center;"><img src="`
    + `${v['foto']}`
    + `" alt="" style="height: 112px; width: 100%; object-fit: contain; display: block;"></span><span style="flex: 1; min-width: 0; display: block;"><span style="display: block; font-weight: 700; font-size: 16px; line-height: 1.3;">`
    + `${v['nombre']}</span><span style="display: block; font-size: 13.5px; color: ${MUTED}; margin-top: 2px;">${v['tipo']} · ${v['precio']}`
    + `</span><span style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 7px;">${chips}`
    + `</span><span style="display: inline-flex; margin-top: 9px; font-size: 14px; font-weight: 700; color: ${ACC}`
    + `;">Ver ficha y mandar</span></span></button>`;
  }
  const lista = tel ? `<div style="padding: 6px 16px 0;">${filas}</div>` : `<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 32px;">${filas}</div>`;
  return _shell(d, 'Vinos', filtro + lista);
}

export const REC_MATERIALES = { tel: true, buzon: 1, quien: 'Eric · Dirección', boton: '', abierto: true, cargando: false, docs: [{ k: 'fichas', portada: 'mat/Dos-Buhos-Fichas-Tecnicas-2025-ES.webp', tipo: 'PDF', titulo: 'Fichas técnicas 2025', meta: 'Los 19 vinos · PDF', falta: '' }], cats: [{ i: '1', foto: 'https://hola.dosbuhos.com/press/library/thumbs/6fc63b5b4413.jpg', nombre: 'La finca', n: '22' }], fotos_total: 'Unas 1,000' };

export function rec_materiales(d = REC_MATERIALES) {
  let acciones, cuerpo_fotos, docs, portada;
  const tel = d['tel'];
  docs = '';
  for (const x of d['docs']) {
    portada = x['portada'] ? `<img src="${x['portada']}`
    + `" alt="" style="width: 84px; height: 60px; object-fit: cover; border-radius: 6px; box-shadow: 0 1px 3px rgba(28,26,24,.25); flex: none; background: #ebe6da;">` : `<span style="width: 84px; height: 60px; border-radius: 6px; background: #ebe6da; color: ${MUTED}`
    + `; display: grid; place-items: center; font-size: 12px; font-weight: 700; letter-spacing: .08em; flex: none;">${x['tipo']}</span>`;
    acciones = x['falta'] ? `<span style="display: block; font-size: 13px; color: ${AMB}; margin-top: 4px;">${x['falta']}</span>` : `<span style="display: flex; gap: 16px; margin-top: 6px;"><button type="button" data-mandar style="border: 0; background: transparent; padding: 4px 0; color: `
    + `${ACC}`
    + `; font-weight: 700; font-size: 14px;">Mandar</button><button type="button" data-abrir style="border: 0; background: transparent; padding: 4px 0; color: `
    + `${INK}; font-weight: 700; font-size: 14px;">Abrir</button></span>`;
    docs += `<div data-k="${x['k']}" style="display: flex; align-items: center; gap: 14px; padding: 12px 0; border-bottom: 1px solid ${RULE};">${portada}`
    + `<div style="flex: 1; min-width: 0;"><p style="font-weight: 700; font-size: 15.5px; line-height: 1.3;">${x['titulo']}`
    + `</p><p style="font-size: 13px; color: ${MUTED}; margin-top: 2px;">${x['meta']}</p>${acciones}</div></div>`;
  }
  const docs_box = tel ? docs : `<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 32px;">${docs}</div>`;
  const sec = 'min-height: 44px; padding: 0 16px; border: 1px solid #c9c2b2; border-radius: 11px; background: transparent; font-weight: 650;';
  const boton = `<div style="display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px;"><button type="button" style="${sec} color: ${INK}`
    + `;">Reglas del equipo</button>` + (d['boton'] ? `<button type="button" style="${sec} color: ${INK};">${d['boton']}</button>` : '') + '</div>';
  const cats = d['cats'].map((c) => `<button type="button" data-cat="${c['i']}" style="display: block; min-width: 0; border: 0; padding: 0; background: transparent; color: ${INK}`
    + `; text-align: left;"><img src="${c['foto']}`
    + `" alt="" style="width: 100%; aspect-ratio: 4 / 3; object-fit: cover; display: block; border-radius: 8px; background: #ebe6da;"><span style="display: flex; justify-content: space-between; gap: 6px; margin-top: 6px; font-size: 14px; line-height: 1.3;"><span style="font-weight: 600;">`
    + `${c['nombre']}</span><span class="num" style="color: #8a8478; font-size: 12.5px;">${c['n']}</span></span></button>`).join('');
  cuerpo_fotos = '';
  if (d['abierto']) {
    if (d['cargando']) {
      cuerpo_fotos = `<p style="font-size: 14px; color: ${MUTED}; padding: 4px 0 12px;">Cargando las categorías…</p>`;
    } else {
      if (d['cats'].length > 0) {
        cuerpo_fotos = `<div style="display: grid; grid-template-columns: repeat(${tel ? 2 : 4}, minmax(0, 1fr)); gap: 14px 10px; padding-bottom: 10px;">${cats}</div>`;
      } else {
        cuerpo_fotos = `<p style="font-size: 14px; color: ${MUTED}; padding: 4px 0 12px;">No se pudieron cargar las fotos. Abre hola.dosbuhos.com/press/library.</p>`;
      }
    }
  }
  const fotos = `<section style="margin-top: 26px; border-top: 1px solid ${RULE};"><button type="button" data-fotos aria-expanded="${d['abierto'] ? 'true' : 'false'}`
    + `" style="display: flex; align-items: center; justify-content: space-between; width: 100%; border: 0; background: transparent; color: ${INK}`
    + `; text-align: left; padding: 18px 0 14px;"><span><span style="display: block; font-family: ${SERIF}`
    + `; font-size: 28px;">Fotos</span><span style="display: block; margin-top: 2px; font-size: 14.5px; color: ${MUTED};">${d['fotos_total']}`
    + `, por categoría</span></span>${ic(d['abierto'] ? 'x' : 'down', 22)}</button>${cuerpo_fotos}</section>`;
  const cuerpo = _pad(tel, _h2('Para el cliente', 'Materiales de venta') + docs_box + boton + fotos);
  return _shell(d, 'Materiales y fotos', cuerpo);
}

export const REC_FOTOS = { tel: true, buzon: 1, quien: 'Eric · Dirección', titulo: 'La finca', nota: '22 fotos. Toca una para abrirla en grande, mandarla o guardarla.', fotos: [{ k: '0', thumb: 'https://hola.dosbuhos.com/press/library/thumbs/6fc63b5b4413.jpg' }] };

export function rec_fotos(d = REC_FOTOS) {
  const tel = d['tel'];
  const grid = d['fotos'].map((f) => `<button type="button" data-foto="${f['k']}`
    + `" aria-label="Abrir la foto" style="display: block; border: 0; padding: 0; background: #ebe6da; border-radius: 4px; overflow: hidden;"><img src="`
    + `${f['thumb']}" alt="" loading="lazy" style="width: 100%; aspect-ratio: 1 / 1; object-fit: cover; display: block;"></button>`).join('');
  const cuerpo = _pad(tel, `<button type="button" data-categorias style="border: 0; background: transparent; padding: 6px 0; color: ${ACC}`
    + `; font-size: 12px; letter-spacing: .18em; text-transform: uppercase; font-weight: 700;">‹ Categorías</button><h2 style="font-family: ${SERIF}`
    + `; font-weight: 500; font-size: 30px; margin-top: 8px;">${d['titulo']}</h2><p style="font-size: 14.5px; color: ${MUTED}; margin: 4px 0 12px;">`
    + `${d['nota']}</p><div style="display: grid; grid-template-columns: repeat(${tel ? 3 : 6}, minmax(0, 1fr)); gap: 4px;">${grid}</div>`);
  return _shell(d, 'Materiales y fotos', cuerpo);
}

export const REC_FOTO = { url: 'https://hola.dosbuhos.com/press/library/thumbs/6fc63b5b4413.jpg', fondo: 'https://hola.dosbuhos.com/press/library/thumbs/6fc63b5b4413.jpg', pie: 'La finca · 1 de 22' };

export function rec_foto(d = REC_FOTO) {
  return `<div data-foto-hoja style="position: fixed; inset: 0; z-index: 60; background: rgba(28,26,24,.92); display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 16px; gap: 14px;"><button type="button" data-cerrar-foto aria-label="Cerrar" style="position: absolute; top: 10px; right: 10px; width: 44px; height: 44px; border: 0; background: transparent; color: #f1ecdf; display: grid; place-items: center;">`
    + `${ic('x', 24)}</button><img src="${d['url']}" alt="" style="width: min(100%, 960px); height: 72vh; object-fit: contain; background: url(${d['fondo']}`
    + `) center / contain no-repeat;"><p style="color: #c9c4b7; font-size: 14px;">${d['pie']}`
    + `</p><div style="display: flex; gap: 10px; width: min(420px, 100%);"><button type="button" data-mandar-foto style="flex: 1; min-height: 44px; border: 0; border-radius: 11px; background: `
    + `${ACC}`
    + `; color: #fff; font-weight: 700;">Mandar</button><button type="button" data-bajar-foto style="flex: 1; min-height: 44px; border: 1px solid #6b6a66; border-radius: 11px; background: transparent; color: #f1ecdf; font-weight: 650;">Abrir en grande</button></div></div>`;
}

export const REC_PREMIOS = { tel: true, buzon: 1, quien: 'Eric · Dirección', foto: 'https://hola.dosbuhos.com/photos/hacienda.jpg', arriba: 'Tempranillo Gran Reserva: Oro en Bacchus 2026', vinos: [{ k: 'tempranillo-gr', nombre: 'Tempranillo Gran Reserva', premios: [['Oro · Bacchus 2026', true], ['95 pts · Catadores', false]] }] };

export function rec_premios(d = REC_PREMIOS) {
  let chips, filas;
  const tel = d['tel'];
  const hero = `<div style="border-radius: 16px; overflow: hidden; position: relative; height: ${tel ? 200 : 230}px; margin: ${tel ? '16px 16px 0' : '26px 0 0'}`
    + `;"><img src="${d['foto']}`
    + `" alt="" style="width: 100%; height: 100%; object-fit: cover; display: block;"><div style="position: absolute; inset: 0; background: rgba(38,31,26,.66);"></div><div style="position: absolute; left: 20px; right: 20px; top: 22px; color: `
    + `${BANDTXT}`
    + `;"><p style="font-size: 12px; letter-spacing: .12em; text-transform: uppercase; color: #e8c37a; font-weight: 700;">Lo más reciente</p><p style="font-family: `
    + `${SERIF}; font-size: ${tel ? 24 : 32}px; line-height: 1.2; margin-top: 6px;">${d['arriba']}`
    + `</p><button type="button" data-mandar-premios style="margin-top: 14px; min-height: 44px; padding: 0 16px; border: 0; border-radius: 11px; background: `
    + `${BANDTXT}; color: ${INK}; font-weight: 700;">Mandar la lista de premios</button></div></div>`;
  filas = '';
  for (const v of d['vinos']) {
    chips = v['premios'].map(([p, oro]) => `<span style="display: inline-block; padding: 3px 9px; border-radius: 999px; background: ${oro ? '#f6ead0' : '#ebe6da'}; color: `
    + `${oro ? '#7a5200' : '#4d4840'}; font-size: 12.5px; font-weight: 700;">${p}</span>`).join('');
    filas += `<div data-k="${v['k']}" style="padding: 13px 0; border-bottom: 1px solid ${RULE};"><p style="font-weight: 700; font-size: 15.5px;">${v['nombre']}`
    + `</p><div style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 7px;">${chips}`
    + `</div><button type="button" data-mandar style="border: 0; background: transparent; padding: 6px 0 0; color: ${ACC}`
    + `; font-weight: 700; font-size: 14px;">Mandar</button></div>`;
  }
  const lista = tel ? `<div style="padding: 14px 16px 0;">${filas}</div>` : `<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 32px; padding-top: 14px;">${filas}</div>`;
  return _shell(d, 'Premios', hero + lista);
}

export const REC_DONDE = { tel: true, buzon: 1, quien: 'Eric · Dirección', grupos: ['Distribuidores', 'Restaurantes'], grupo: 'Distribuidores', filas: [['Ciudad de México', 'Grandes Viñedos de Francia · Acuyo · Vivid Distribución']], copiado: false };

export function rec_donde(d = REC_DONDE) {
  const tel = d['tel'];
  const filtro = tel ? p_chips(d['grupos'].map((g) => [g, '', MUTED]), d['grupo'], '14px 16px 0') : `<div style="padding-top: 22px;">${d_filtro('Mostrar', d['grupos'], d['grupo'])}</div>`;
  const acciones = `<div style="display: flex; gap: 10px; margin: ${tel ? '12px 16px 0' : '0 0 6px'}; max-width: 440px;">`
    + `${_boton('Mandar la lista', 'data-mandar-lista', true, 'wa')}${_boton(d['copiado'] ? 'Lista copiada' : 'Copiar', 'data-copiar-lista', false)}</div>`;
  const filas = d['filas'].map(([c, l]) => `<div style="padding: 13px 0; border-bottom: 1px solid ${RULE};"><p style="font-size: 12px; letter-spacing: .1em; text-transform: uppercase; color: `
    + `${ACC}; font-weight: 700;">${c}</p><p style="font-size: 15.5px; font-weight: 650; line-height: 1.45; margin-top: 4px;">${l}</p></div>`).join('');
  const lista = tel ? `<div style="padding: 8px 16px 0;">${filas}</div>` : `<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: 32px;">${filas}</div>`;
  return _shell(d, 'Dónde nos venden', filtro + acciones + lista);
}
