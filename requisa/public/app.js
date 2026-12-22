// Requisa — phone app. Four tabs: what needs me, the requisiciones, what things cost, what looks wrong.
// Everything renders from one state object; no framework, no build step (house rule).

import { legible, legibleEmpresa } from './texto.js';

const $ = (s, r = document) => r.querySelector(s);
const api = async (ruta, opc) => {
  const r = await fetch(`api/${ruta}`, { headers: { 'content-type': 'application/json' }, ...opc });
  const d = await r.json().catch(() => ({ error: 'respuesta ilegible' }));
  if (!r.ok) throw new Error(d.error || `error ${r.status}`);
  return d;
};
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = (n) => `$${Math.round(Number(n || 0)).toLocaleString('es-MX')}`;
const money2 = (n) => `$${Number(n || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fecha = (s) => s ? new Date(s).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: '2-digit' }) : '';
const num = (x) => Number(x || 0).toLocaleString('es-MX');
const hace = (s) => { if (!s) return ''; const d = Math.round((Date.now() - new Date(s)) / 86400000);
  return d === 0 ? 'hoy' : d === 1 ? 'ayer' : d < 31 ? `hace ${d} días` : `hace ${Math.round(d / 30)} meses`; };

let S = { yo: null, ajustes: {}, estado: null, vista: 'inicio' };

function toast(msg, clase = '') {
  const t = $('#toast'); t.textContent = msg; t.className = `toast ${clase}`; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, 3200);
}

const ICONOS = {
  inicio: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  requisiciones: '<path d="M8 3h8l2 4H6z"/><rect x="4" y="7" width="16" height="14" rx="2"/><path d="M9 12h6M9 16h4"/>',
  paraque: '<path d="M12 17h.01"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><circle cx="12" cy="12" r="9"/>',
  precios: '<path d="M4 19V5"/><path d="M8 19v-6M12 19V9M16 19v-4M20 19V7"/>',
  banderas: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
};

function pintaTabs() {
  const tabs = [['inicio', 'Inicio'], ['paraque', 'Para qué'], ['precios', 'Precios'], ['banderas', 'Banderas']];
  const abiertas = S.estado?.banderas || 0;
  const porMarcar = S.porMarcar || 0;
  $('#tabs').innerHTML = tabs.map(([id, txt]) => `
    <a href="#${id}" ${S.vista === id ? 'aria-current="page"' : ''}>
      <span class="tab-i"><svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[id]}</svg>
        ${id === 'banderas' && abiertas ? `<b class="badge" aria-label="${abiertas} sin revisar">${abiertas > 99 ? '99+' : abiertas}</b>` : ''}
        ${id === 'paraque' && porMarcar ? `<b class="badge" aria-label="${porMarcar} sin marcar">${porMarcar > 99 ? '99+' : porMarcar}</b>` : ''}</span>${txt}
    </a>`).join('');
}

// ---------- inicio ----------
// La portada contesta dos preguntas, en este orden: para qué sirve esto, y qué necesita a
// una persona hoy. Los cuatro números que había antes (facturas en la base, proveedores)
// no contestan ninguna de las dos: nadie puede hacer nada con ellos.

const GUIA_OCULTA = 'requisa.guia.oculta';
const guiaOculta = () => { try { return localStorage.getItem(GUIA_OCULTA) === '1'; } catch { return false; } };

function tarjetaGuia() {
  if (guiaOculta()) return '';
  return `
  <div class="card guia">
    <div class="guia-cab">
      <h3>Para qué sirve esto</h3>
      <button class="link" id="guia-ocultar">Ocultar</button>
    </div>
    <ol class="guia-pasos">
      <li><b>Marca para qué fue cada compra</b><span>Si fue de la operación de todos los días o de un evento. Es lo que luego deja ver cuánto costó de verdad cada evento.</span></li>
      <li><b>Antes de cerrar un precio, míralo en Precios</b><span>Qué hemos pagado por ese artículo, cuándo, y si viene subiendo.</span></li>
      <li><b>Lo que no cuadra aparece aquí abajo</b><span>Un precio que se disparó, una factura a crédito sin complemento. Cada uno dice qué hacer.</span></li>
    </ol>
  </div>`;
}

async function vistaInicio() {
  const e = S.estado;

  // Nothing loaded yet: four zeros tell you nothing and look broken. Say what to do first instead.
  if (!e.facturas.n) return `
    <div class="card arranque">
      <h2>Todavía no hay nada aquí</h2>
      <p class="note">Requisa se llena de las facturas que ya le llegan al contador.</p>
      <ol class="pasos-arranque">
        <li><b>Carga las facturas</b><span>El .zip de XML del contador. De ahí salen solos el catálogo, los proveedores y el historial de precios.</span></li>
      </ol>
      ${S.yo.dueno ? `<button class="btn pri grande" id="ir-ajustes">Cargar facturas</button>` : ''}
    </div>`;

  const [gasto, dest] = await Promise.all([
    api('gasto?desde=' + new Date(Date.now() - 365 * 86400000).toISOString().slice(0, 10)).catch(() => null),
    api('destino').catch(() => null),
  ]);
  S.porMarcar = dest ? dest.enVentana : 0;
  pintaTabs();

  // Una tarjeta por cosa que una persona puede hacer hoy. Si no hay nada que hacer, no hay
  // tarjeta: una lista vacía con un palomita es media pantalla que no dice nada.
  const pendientes = [];
  if (dest && dest.enVentana) {
    const q = dest.enVentana;
    pendientes.push(`
      <a class="aviso" href="#paraque">
        <div class="aviso-l1"><b>${num(q)} factura${q === 1 ? '' : 's'} sin marcar</b></div>
        <p>De los últimos ${dest.dias} días. Falta decir si fueron de la operación o de un evento.</p>
        <span class="aviso-ir">Marcarlas →</span>
      </a>`);
  }
  if (e.banderas) {
    pendientes.push(`
      <a class="aviso neg" href="#banderas">
        <div class="aviso-l1"><b>${num(e.banderas)} cosa${e.banderas === 1 ? '' : 's'} que no cuadran</b></div>
        <p>Precios que subieron, facturas a crédito sin complemento de pago.</p>
        <span class="aviso-ir">Revisarlas →</span>
      </a>`);
  }

  return `
  ${tarjetaGuia()}

  ${pendientes.length ? `
    <div class="sec sep"><h3>Necesitan que alguien haga algo</h3></div>
    ${pendientes.join('')}` : `
    <div class="card sep"><div class="vacio chico">
      <svg class="i" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>
      <b>Nada pendiente</b><span>Todas las facturas están marcadas y no hay precios fuera de lugar.</span>
    </div></div>`}

  ${gasto && gasto.meses && gasto.meses.length ? `
    <div class="sec sep"><h3>Gasto por mes</h3><span class="note">${gasto.meses.length} meses</span></div>
    <div class="card">${barrasMes(gasto.meses)}</div>` : ''}

  ${S.yo.dueno ? `<div class="sep"><button class="btn ancho" id="ir-ajustes">Cargar facturas y ajustes</button></div>` : ''}`;
}
// ---------- requisiciones ----------
let filtroEstado = '';
async function vistaRequisiciones() {
  const d = await api('requisiciones' + (filtroEstado ? `?estado=${filtroEstado}` : ''));
  const filtros = ['', 'pendiente', 'aprobada', 'comprada', 'recibida'];
  return `
  <div class="filtros">${filtros.map((f) =>
    `<button class="f-chip" data-filtro="${f}" ${filtroEstado === f ? 'aria-pressed="true"' : ''}>${f ? titulo(f) : 'Todas'}</button>`).join('')}</div>
  ${d.requisiciones.length
    ? `<div class="card lista">${d.requisiciones.map(filaRequisicion).join('')}</div>`
    : `<div class="card"><div class="vacio chico"><svg class="i" viewBox="0 0 24 24">${ICONOS.requisiciones}</svg>
        <b>Sin requisiciones</b><span>Toca el botón para levantar la primera.</span></div></div>`}`;
}

async function abreRequisicion(id) {
  const d = await api(`requisiciones/${id}`);
  const r = d.requisicion;
  const puedo = r.estado === 'pendiente' && puedoAprobar(r);
  hoja(`${esc(r.folio)}`, `
    <div class="card" style="border:0;padding:0">
      <div class="precio"><b>${money2(r.monto_estimado)}</b><span class="chip ${ESTADO_CHIP[r.estado] || ''}">${esc(titulo(r.estado))}</span></div>
      <p class="note sep">${esc(r.solicitante_nombre)} · ${esc(titulo(r.area))} · ${fecha(r.creado_at)}</p>
      ${r.motivo ? `<p class="sep">${esc(r.motivo)}</p>` : ''}
    </div>
    <h3 class="sep">Artículos</h3>
    <div class="card lista">${d.lineas.map((l) => `
      <div class="fila plano"><span class="fila-t"><b>${esc(l.descripcion)}</b>
        <span class="meta">${l.cantidad} ${esc(l.unidad || '')} × ${money2(l.precio_estimado)}</span></span>
        <span class="fila-v"><span class="v tnum">${money(l.importe_estimado)}</span></span></div>`).join('')}</div>
    ${d.facturas.length ? `<h3 class="sep">Facturas</h3><div class="card lista">${d.facturas.map((f) => `
      <div class="fila plano"><span class="fila-t"><b>${esc(f.emisor_nombre || '')}</b>
        <span class="meta mono">${esc(f.uuid.slice(0, 8))} · ${fecha(f.fecha)} · ${f.metodo_pago}${f.pagado ? '' : ' · sin complemento'}</span></span>
        <span class="fila-v"><span class="v tnum">${money(f.total)}</span></span></div>`).join('')}</div>` : ''}
    <h3 class="sep">Quién hizo qué</h3>
    <div class="card lista">${d.bitacora.map((b) => `
      <div class="fila plano"><span class="fila-t"><b>${esc(b.accion)}</b>
        <span class="meta">${esc(b.quien_nombre)} · ${fecha(b.at)}${b.metodo === 'passkey' ? ' · firmado con el teléfono' : ''}</span>
        ${b.nota ? `<span class="meta">${esc(b.nota)}</span>` : ''}</span></div>`).join('')}</div>
    ${puedo ? `
      <label class="sep"><span>Nota <span class="opc">opcional</span></span><input id="nota-dec" placeholder="Por qué sí o por qué no"></label>
      <div class="botones sep" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <button class="btn peligro" data-dec="rechaza" data-id="${r.id}">Rechazar</button>
        <button class="btn pri" data-dec="aprueba" data-id="${r.id}">Aprobar</button>
      </div>` : ''}
    ${r.estado === 'comprada' && r.comprado_por !== S.yo.email ? `
      <button class="btn pri ancho sep" data-dec="recibe" data-id="${r.id}">Confirmar que llegó</button>` : ''}`);
}

function hojaNueva() {
  let lineas = [{ descripcion: '', cantidad: 1, unidad: 'pza', precio_estimado: 0 }];
  const render = () => `
    <label><span>Área</span><select id="area">
      ${['campo', 'restaurante', 'tienda', 'mantenimiento', 'bodega', 'admin', 'otro'].map((a) => `<option value="${a}">${titulo(a)}</option>`).join('')}
    </select></label>
    <label class="sep"><span>Para qué es</span><input id="motivo" placeholder="Se acabaron las croquetas de los gatos"></label>
    <h3 class="sep">Artículos</h3>
    <div id="renglones">${lineas.map((l, i) => `
      <div class="renglon" data-i="${i}">
        <label><span>Qué</span><input class="d" value="${esc(l.descripcion)}" placeholder="Croquetas gato 20 kg" list="catalogo"></label>
        <div class="dos">
          <label><span>Cuántos</span><input class="c" type="number" inputmode="decimal" min="0" step="any" value="${l.cantidad}"></label>
          <label><span>Precio c/u</span><input class="p" type="number" inputmode="decimal" min="0" step="any" value="${l.precio_estimado || ''}"></label>
        </div>
        ${lineas.length > 1 ? `<button class="btn sm quitar" data-quitar="${i}">Quitar</button>` : ''}
      </div>`).join('')}</div>
    <datalist id="catalogo"></datalist>
    <button class="btn sm sep" id="otra">Agregar otro artículo</button>
    <div class="aviso-fila sep" id="aviso"><svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>
      <span><b id="total-txt">$0</b><i class="note" id="quien-txt">Bajo ${money(S.ajustes.umbral_auto)} se aprueba sola.</i></span></div>
    <button class="btn pri grande sep" id="enviar">Enviar requisición</button>`;

  hoja('Nueva requisición', render());

  const lee = () => {
    lineas = [...document.querySelectorAll('.renglon')].map((el) => ({
      descripcion: $('.d', el).value.trim(), cantidad: Number($('.c', el).value) || 0, unidad: 'pza',
      precio_estimado: Number($('.p', el).value) || 0 }));
    const total = lineas.reduce((s, l) => s + l.cantidad * l.precio_estimado, 0);
    $('#total-txt').textContent = money2(total);
    $('#quien-txt').textContent = total < S.ajustes.umbral_auto ? 'Se aprueba sola, no tiene que firmarla nadie.'
      : total < S.ajustes.umbral_direccion ? 'La tiene que aprobar un jefe de área.' : 'La tiene que aprobar dirección.';
    return total;
  };
  const dlg = $('#dlg');
  dlg.addEventListener('input', lee);
  dlg.addEventListener('click', async (ev) => {
    const q = ev.target.closest('[data-quitar]');
    if (q) { lee(); lineas.splice(Number(q.dataset.quitar), 1); $('#dlg .hoja-cuerpo').innerHTML = render(); lee(); return; }
    if (ev.target.id === 'otra') { lee(); lineas.push({ descripcion: '', cantidad: 1, unidad: 'pza', precio_estimado: 0 });
      $('#dlg .hoja-cuerpo').innerHTML = render(); lee(); return; }
    if (ev.target.id === 'enviar') {
      const total = lee();
      if (!lineas.some((l) => l.descripcion)) return toast('Escribe al menos un artículo', 'mal');
      ev.target.disabled = true;
      try {
        const r = await api('requisiciones', { method: 'POST', body: JSON.stringify({
          area: $('#area').value, motivo: $('#motivo').value, lineas: lineas.filter((l) => l.descripcion) }) });
        dlg.close();
        toast(r.requiere === 'auto' ? `${r.folio} aprobada automáticamente` : `${r.folio} enviada a aprobar`, 'ok');
        await carga();
      } catch (e) { toast(e.message, 'mal'); ev.target.disabled = false; }
    }
  });
  lee();
  // Fill the suggestions from the catalog, with what we last paid.
  api('items').then((d) => {
    $('#catalogo').innerHTML = d.items.slice(0, 200).map((i) => `<option value="${esc(i.nombre)}">${money2(i.ultimo_precio || 0)}</option>`).join('');
  }).catch(() => {});
}

function barrasMes(meses) {
  const max = Math.max(...meses.map((m) => m.total), 1);
  return `<div class="chispa" style="height:60px">${meses.slice(-18).map((m, i, a) =>
    `<i style="height:${Math.max(3, (m.total / max) * 100)}%" class="${i === a.length - 1 ? 'ult' : ''}" title="${m.mes}: ${money(m.total)}"></i>`).join('')}</div>
    <div class="sec" style="margin-top:6px"><small>${meses.at(-18)?.mes || meses[0].mes}</small><small>${meses.at(-1).mes} · ${money(meses.at(-1).total)}</small></div>`;
}

const puedoAprobar = (r) => {
  if (r.solicitante === S.yo.email) return false;
  if (r.monto_estimado < S.ajustes.umbral_direccion) return S.yo.jefe;
  return S.yo.dueno;
};

const titulo = (s) => { const t = String(s || ''); return t.charAt(0).toUpperCase() + t.slice(1); };
const ESTADO_CHIP = { pendiente: 'ambar', aprobada: 'azul', rechazada: 'rojo', comprada: 'azul', recibida: 'verde', cerrada: '', cancelada: '' };

const filaRequisicion = (r) => `
  <button class="fila" data-req="${r.id}">
    <span class="fila-t">
      <b>${esc(r.folio)} · ${esc(r.solicitante_nombre)}</b>
      <span class="meta">${esc(titulo(r.area))} · ${esc(r.motivo || 'Sin motivo')}</span>
      <span class="meta">${hace(r.creado_at)}${r.facturas ? ` · ${r.facturas} factura${r.facturas > 1 ? 's' : ''}` : ''}</span>
    </span>
    <span class="fila-v"><span class="v tnum">${money(r.monto_estimado)}</span>
      <span class="chip ${ESTADO_CHIP[r.estado] || ''}">${esc(r.estado)}</span></span>
  </button>`;

// ---------- para qué fue cada compra ----------
// Brenda ya captura las facturas; lo único que se le pide de más es un toque que diga si la
// compra fue de la operación o de un evento. El área no se pregunta: sale sola de los
// artículos. Son unas cuatro facturas al día, así que la cola se atiende de pie.

function filaPorMarcar(f) {
  return `
  <div class="pm" data-uuid="${esc(f.uuid)}">
    <div class="pm-cab">
      <div class="pm-quien">
        <b>${esc(legibleEmpresa(f.emisor_nombre) || 'Sin nombre')}</b>
        <span class="note">${fecha(f.fecha)}${f.folio ? ` · ${esc(f.serie || '')}${esc(f.folio)}` : ''}</span>
      </div>
      <div class="pm-monto tnum">${money(f.total)}</div>
    </div>
    ${f.que ? `<p class="pm-que">${esc(f.que.split(' · ').map(legible).join(' · '))}</p>` : ''}
    <div class="pm-ops">
      <button class="btn" data-destino="carta">Operación</button>
      <button class="btn" data-destino="evento">Evento</button>
    </div>
    <button class="link pm-otro" data-destino="otro">Ninguna de las dos</button>
  </div>`;
}

async function vistaParaQue() {
  const d = await api('destino');
  S.porMarcar = d.enVentana || d.pendientes.length;
  S.eventos = d.eventos || [];
  pintaTabs();

  if (!d.pendientes.length) return `
    <div class="card sep"><div class="vacio chico">
      <svg class="i" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>
      <b>Todo marcado</b><span>${num(d.marcadas)} facturas ya dicen para qué fueron.</span>
    </div></div>
    ${bloqueEventos(d.eventos)}`;

  return `
  <p class="cuenta">${num(d.enVentana)} factura${d.enVentana === 1 ? '' : 's'} de los últimos ${d.dias} días esperan que digas para qué fueron${d.pendientes.length < d.enVentana ? ` · aquí van las ${d.pendientes.length} más nuevas` : ''}</p>
  <div class="pm-lista">${d.pendientes.map(filaPorMarcar).join('')}</div>
  ${bloqueEventos(d.eventos)}`;
}

function bloqueEventos(ev) {
  if (!ev || !ev.length) return '';
  return `
  <div class="sec sep"><h3>Eventos con gasto</h3><span class="note">${ev.length}</span></div>
  <div class="card lista">
    ${ev.map((e) => `
      <div class="fila">
        <div class="fila-t"><b>${esc(legible(e.nombre))}</b>
          <span class="note">${num(e.facturas)} factura${e.facturas === 1 ? '' : 's'} · última ${fecha(e.ultima)}</span>
        </div>
        <div class="fila-n tnum">${money(e.gasto)}</div>
      </div>`).join('')}
  </div>`;
}

// Marcar. Un evento necesita nombre, y se reofrecen los que ya existen para que el mismo
// evento no acabe escrito de tres maneras y su gasto quede partido en tres.
async function marcaDestino(uuid, destino, fila) {
  let ref = '';
  if (destino === 'evento') {
    const sugeridos = (S.eventos || []).map((e) => e.nombre);
    ref = prompt(`¿De qué evento?${sugeridos.length ? '\n\nYa existen: ' + sugeridos.slice(0, 6).join(', ') : ''}`, '');
    if (ref === null) return;
    ref = ref.trim();
    if (!ref) return toast('Dinos de qué evento', 'mal');
  }
  if (destino === 'otro') {
    ref = (prompt('¿Para qué fue? (opcional)', '') || '').trim();
  }
  try {
    await api(`cfdi/${uuid}/destino`, { method: 'PUT', body: JSON.stringify({ destino, destino_ref: ref }) });
    fila.classList.add('listo');
    toast(destino === 'evento' ? `Marcada: ${ref}` : destino === 'carta' ? 'Marcada: operación' : 'Marcada', 'ok');
    setTimeout(() => { if (S.vista === 'paraque') pinta(); }, 450);
  } catch (e) { toast(e.message, 'mal'); }
}

// ---------- precios ----------
// The page is a price list of the insumos we buy, so it is organised by the area that
// buys them. Everything that carries a price but cannot be compared on price (services,
// donativos, anticipos, obra, fletes, the grape contract) sits behind "Fuera del listado".
const NOMBRE_AREA = { cocina: 'Cocina', bodega: 'Bodega', jardin: 'Jardín y viñedo',
  mantenimiento: 'Mantenimiento', limpieza: 'Limpieza', empaque: 'Empaque', oficina: 'Oficina',
  uniformes: 'Uniformes', servicios: 'Servicios', obra: 'Obra', uva: 'Compra de uva',
  fletes: 'Fletes', donativos: 'Donativos', anticipos: 'Anticipos', impuestos: 'Impuestos',
  capex: 'Equipo', sin_clasificar: 'Sin clasificar' };
// The areas of the price list, in the order people pick from.
const AREAS_LISTADO = ['cocina', 'bodega', 'jardin', 'mantenimiento', 'limpieza', 'empaque', 'oficina', 'uniformes'];
const ORDENES = [['nombre', 'Nombre'], ['gasto', 'Más gasto'], ['cambio', 'Mayor alza de precio'],
  ['reciente', 'Comprado más recientemente'], ['compras', 'Más veces comprado']];

// Precios opens on Cocina. Day to day this page is the kitchen's: 406 of the 646 articles
// are theirs, and they are the ones bought every week. The winery's bottles and packaging are
// worth having and worth watching, but they are looked up on purpose, one dropdown away.
let busca = '', verPrecios = '', areaPrecios = 'cocina', ordenPrecios = 'nombre';
async function vistaPrecios() {
  const qs = new URLSearchParams();
  if (busca) qs.set('q', busca);
  if (verPrecios) qs.set('ver', verPrecios);
  if (areaPrecios) qs.set('area', areaPrecios);
  if (ordenPrecios !== 'nombre') qs.set('orden', ordenPrecios);
  const d = await api('items' + (qs.toString() ? `?${qs}` : ''));

  const total = (d.areas || []).reduce((a, x) => a + (x.gasto || 0), 0);
  // The count line describes the list on screen: one area when one is picked, else the view.
  const areaSel = areaPrecios && (d.areas || []).find((a) => a.categoria === areaPrecios);
  const enVista = areaPrecios ? { items: areaSel?.items || 0, gasto: areaSel?.gasto || 0 }
    : { items: (d.areas || []).reduce((a, x) => a + x.items, 0), gasto: total };
  // One "Mostrar" select holds every slice of the page: the areas of the price list,
  // the four special views, and the areas inside a special view. A chip strip showed
  // three areas on a 390px phone and hid the rest off the edge; a select shows them all
  // and costs one row. Values: a:<area> listado, v:<view>, s:<area> inside the view.
  const nItems = (d.areas || []).reduce((a, x) => a + x.items, 0);
  const n = (x) => Number(x || 0).toLocaleString('es-MX');
  // The header says what this page is about: how many insumos have a price history, and how
  // many of them can be checked against the market. Only the unfiltered list knows the total.
  // The area counts come back whole whatever area is selected, so the header can say how big
  // the catalogue is even though the page opens filtered to Cocina.
  if (!verPrecios && !busca) {
    S.resumenPrecios = `${n(nItems)} en uso · ${n(d.referencias)} con precio de mercado`;
  }
  if (S.resumenPrecios) $('#sub').textContent = S.resumenPrecios;
  const cuenta = Object.fromEntries((d.areas || []).map((a) => [a.categoria, a.items]));
  const VISTAS = [['referencia', 'Contra el mercado'], ['revisar', 'Revisar tamaño'],
    ['historico', 'Histórico'], ['unicas', 'Compradas una vez'], ['fuera', 'Fuera del listado']];
  const nombreVista = Object.fromEntries(VISTAS);
  const opt = (v, t) => `<option value="${esc(v)}" ${valorMostrar === v ? 'selected' : ''}>${esc(t)}</option>`;
  const valorMostrar = verPrecios ? (areaPrecios ? `s:${areaPrecios}` : `v:${verPrecios}`) : `a:${areaPrecios}`;
  const listado = !verPrecios;
  const gruposMostrar = `
    <optgroup label="Listado de precios">
      ${opt('a:', listado ? `Todas las áreas · ${n(nItems)}` : 'Todas las áreas')}
      ${AREAS_LISTADO.map((a) => opt(`a:${a}`, listado
        ? `${NOMBRE_AREA[a]} · ${n(cuenta[a])}` : NOMBRE_AREA[a])).join('')}
    </optgroup>
    <optgroup label="Otras vistas">
      ${VISTAS.map(([v, t]) => opt(`v:${v}`, t)).join('')}
    </optgroup>
    ${verPrecios && (d.areas || []).length > 1 ? `<optgroup label="Dentro de ${esc(nombreVista[verPrecios] || '')}">
      ${(d.areas || []).map((a) => opt(`s:${a.categoria}`,
        `${NOMBRE_AREA[a.categoria] || titulo(a.categoria)} · ${n(a.items)}`)).join('')}
    </optgroup>` : ''}`;

  return `
  <label class="busca lead"><input id="q" value="${esc(busca)}" placeholder="Buscar un artículo" autocomplete="off"></label>

  <div class="campo">
    <label for="mostrar">Mostrar</label>
    <select id="mostrar">${gruposMostrar}</select>
  </div>

  <div class="campo sep">
    <label for="orden">Ordenar por</label>
    <select id="orden">${ORDENES.map(([v, t]) =>
      `<option value="${v}" ${ordenPrecios === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
  </div>

  ${verPrecios === 'fuera' ? `<p class="nota sep">Esto no es un listado de precios: son servicios, donativos,
    anticipos, obra, fletes, impuestos y la compra de uva. Aparecen aquí para que nada quede escondido,
    pero no se comparan contra el mercado.</p>` : ''}
  ${verPrecios === 'unicas' ? `<p class="nota sep">Artículos comprados una sola vez. No tienen con qué
    compararse, así que normalmente no aparecen en el listado. Aquí es donde se alcanza a ver el equipo
    y los trabajos que se colaron entre los insumos.</p>` : ''}
  ${verPrecios === 'historico' ? `<p class="nota sep">Lo que ya no se pide seguido: menos de dos compras
    en los últimos doce meses. El historial de precio se conserva completo. Si algo de aquí todavía se
    compra, aunque sea una vez al año, ábrelo y tócale <b>Mantener en el listado</b>.</p>` : ''}

  <p class="cuenta">${d.items.length === 300 ? 'Los primeros 300 de ' : ''}${n(enVista.items)} artículos · ${money(enVista.gasto)}${verPrecios || areaPrecios ? '' : ' que se siguen pidiendo'}</p>

  ${d.items.length ? `<div class="card lista sep">${d.items.map((i) => {
    // A unit price only means something when the pack size was read correctly and the line is a good
    // rather than a service. "Venta de uva" at a different quantity every time has no unit price, and
    // showing it -100% was noise.
    const comparable = i.factor > 1 && !i.revisar_unidad && i.compras > 2;
    const sube = comparable && i.promedio_base && i.ultimo_base
      ? ((i.ultimo_base - i.promedio_base) / i.promedio_base) * 100 : null;
    const cls = sube === null ? '' : Math.abs(sube) < 3 ? 'igual' : sube > 0 ? 'sube' : 'baja';
    const sem = i.semaforo;
    return `<button class="fila" data-item="${i.id}">
      <span class="fila-t"><b>${esc(legible(i.nombre))}</b>
        <span class="meta">${i.compras} compra${i.compras === 1 ? '' : 's'} · ${money(i.gasto || 0)} en total · ${hace(i.ultima)}</span>
        ${sem ? `<span class="luz ${sem.color}">${sem.color === 'verde' ? 'Al precio de mercado o mejor'
          : sem.color === 'amarillo' ? `${sem.sobre}% arriba del mercado` : `${sem.sobre}% arriba del mercado`}</span>` : ''}
        ${i.revisar_unidad ? `<span class="meta aviso-unidad">Revisar el tamaño: el precio por ${esc(i.unidad_base)} no cuadra</span>` : ''}</span>
      <span class="fila-v"><span class="v tnum">${money2(i.ultimo_precio || 0)}</span>
        <span class="base">${comparable ? `${money2(i.ultimo_base || 0)}/${esc(i.unidad_base)}` : ''}</span>
        ${sube !== null ? `<span class="delta ${cls}">${sube > 0 ? '+' : ''}${Math.round(sube)}%</span>` : ''}</span>
    </button>`; }).join('')}</div>`
  : `<div class="card sep"><div class="vacio chico"><svg class="i" viewBox="0 0 24 24">${ICONOS.precios}</svg>
      <b>${busca ? 'Nada con ese nombre'
        : verPrecios === 'referencia' ? 'Sin precios de mercado todavía'
        : verPrecios === 'revisar' ? 'Nada que revisar'
        : areaPrecios ? `Nada en ${NOMBRE_AREA[areaPrecios] || areaPrecios}` : 'Todavía no hay precios'}</b>
      <span>${busca ? 'Prueba con otra palabra, o quita el filtro de área.'
        : verPrecios === 'referencia' ? 'Se agregan artículo por artículo, buscando el producto en el mercado.'
        : verPrecios === 'revisar' ? 'Ningún artículo tiene un precio por unidad que no cuadre.'
        : areaPrecios ? 'Ningún artículo quedó clasificado en esta área.'
        : 'Carga las facturas y el catálogo se arma solo.'}</span></div></div>`}`;
}

// Where an item lives, changeable from its sheet. The rules get most items right; the ones
// they get wrong are usually obvious to whoever buys them, so the fix sits where they look.
const FUERA_LISTADO = ['servicios', 'obra', 'capex', 'fletes', 'impuestos', 'donativos', 'anticipos', 'uva'];
function campoAreaItem(it) {
  const opt = (k) => `<option value="${k}" ${it.categoria === k ? 'selected' : ''}>${esc(NOMBRE_AREA[k] || k)}</option>`;
  const origen = it.categoria_manual
    ? `Asignada a mano${String(it.clasificacion_regla || '').startsWith('manual:') ? ` por ${esc(it.clasificacion_regla.slice(7))}` : ''}.`
    : it.categoria === 'sin_clasificar' ? 'Ninguna regla la reconoció. Escoge dónde va.'
    : 'La puso una regla, por la clave SAT o la descripción.';
  return `<div class="campo sep">
      <label for="cat-item">Área</label>
      <select id="cat-item" data-id="${it.id}">
        ${it.categoria === 'sin_clasificar' ? '<option value="" selected disabled>Sin clasificar</option>' : ''}
        <optgroup label="Listado de precios">${AREAS_LISTADO.map(opt).join('')}</optgroup>
        <optgroup label="Fuera del listado">${FUERA_LISTADO.map(opt).join('')}</optgroup>
      </select>
      <p class="note">${origen}${it.categoria_manual ? ` <button class="link" id="cat-regla" data-id="${it.id}">Volver a la regla</button>` : ''}</p>
    </div>`;
}

// Whether an article belongs in the working price list. The twelve-month test gets this
// right most of the time and wrong in both directions: bottling packaging is bought once a
// year and still needs watching, and a dish that came off the menu lingers for months.
function campoListaItem(it) {
  const enUso = (it.compras_ano || 0) >= 2;
  const estado = it.fijado ? 'fijado' : it.oculto ? 'oculto' : 'auto';
  const dice = it.fijado ? 'Se mantiene en el listado a mano.'
    : it.oculto ? 'Lo sacaste del listado a mano.'
    : enUso ? `En el listado: ${it.compras_ano} compras en los últimos doce meses.`
    : 'Fuera del listado: menos de dos compras en los últimos doce meses.';
  const accion = estado === 'auto'
    ? (enUso ? ['oculto', 'Quitar del listado'] : ['fijado', 'Mantener en el listado'])
    : ['auto', 'Volver al cálculo'];
  return `<div class="campo sep">
      <label>En el listado</label>
      <p class="note">${dice}</p>
      <button class="btn ancho" id="item-lista" data-id="${it.id}" data-estado="${accion[0]}">${accion[1]}</button>
    </div>`;
}

async function cambiaListaItem(id, estado) {
  try {
    await api(`items/${id}/lista`, { method: 'PUT', body: JSON.stringify({ estado }) });
    toast(estado === 'fijado' ? 'Se queda en el listado'
      : estado === 'oculto' ? 'Fuera del listado' : 'Vuelve a decidirlo el cálculo', 'ok');
    await abreItem(id);
    if (S.vista === 'precios') $('#main').innerHTML = await vistaPrecios();
  } catch (e) { toast(e.message, 'mal'); }
}

async function cambiaAreaItem(id, cuerpo) {
  try {
    const r = await api(`items/${id}/categoria`, { method: 'PUT', body: JSON.stringify(cuerpo) });
    toast(r.es_insumo ? `Ahora en ${NOMBRE_AREA[r.categoria] || r.categoria}` : `Fuera del listado: ${NOMBRE_AREA[r.categoria] || r.categoria}`, 'ok');
    await abreItem(id);
    if (S.vista === 'precios') $('#main').innerHTML = await vistaPrecios();
  } catch (e) { toast(e.message, 'mal'); }
}

async function abreItem(id) {
  const d = await api(`items/${id}`);
  const max = Math.max(...d.compras.map((c) => c.precio_base || 0), 1);
  const prov = new Map();
  for (const c of d.compras) prov.set(c.emisor_nombre, (prov.get(c.emisor_nombre) || 0) + c.importe);
  const sem = d.semaforo;
  hoja(esc(legible(d.item.nombre)), `
    <div class="precio"><b>${money2(d.compras.at(-1)?.valor_unitario || 0)}</b>
      ${d.item.factor > 1 && !d.item.revisar_unidad ? `<span class="base">${money2(d.compras.at(-1)?.precio_base || 0)} por ${esc(d.item.unidad_base)}</span>` : ''}</div>
    <p class="note">${d.compras.length} compras · clave SAT ${esc(d.item.clave_prodserv || '—')}</p>
    ${S.yo.jefe ? campoAreaItem(d.item) : ''}
    ${S.yo.jefe && d.item.es_insumo ? campoListaItem(d.item) : ''}
    ${sem ? `<div class="mercado ${sem.color}">
      <div class="sec"><b>${sem.color === 'verde' ? 'Al precio de mercado o mejor' : `${sem.sobre}% arriba del mercado`}</b>
        <span class="v tnum">${money2(sem.referencia)}/${esc(d.item.unidad_base)}</span></div>
      <p class="note">Pagamos ${money2(d.compras.at(-1)?.precio_base || 0)}/${esc(d.item.unidad_base)}. Referencia: ${esc(sem.fuente)}${sem.confianza === 'baja' ? ' (comparación aproximada)' : ''}.</p>
      <p class="note">La factura incluye entrega y crédito, así que esto es para hacer una llamada, no para concluir nada.</p>
    </div>` : ''}
    ${d.item.revisar_unidad ? `<div class="mercado rojo"><b>El tamaño no cuadra</b>
      <p class="note">El precio por ${esc(d.item.unidad_base)} varía demasiado entre compras, así que el tamaño que se leyó de la descripción está mal. Corrígelo para que la comparación sirva.</p></div>` : ''}
    <div class="chispa">${d.compras.map((c, i, a) =>
      `<i style="height:${Math.max(4, ((c.precio_base || 0) / max) * 100)}%" class="${i === a.length - 1 ? 'ult' : ''}"></i>`).join('')}</div>
    <div class="sec"><small>${fecha(d.compras[0]?.fecha)}</small><small>${fecha(d.compras.at(-1)?.fecha)}</small></div>

    <h3 class="sep">Quién nos lo vende</h3>
    <div class="card lista">${[...prov.entries()].sort((a, b) => b[1] - a[1]).map(([n, m]) => `
      <div class="fila plano"><span class="fila-t"><b>${esc(legible(n) || '—')}</b></span>
        <span class="fila-v"><span class="v tnum">${money(m)}</span></span></div>`).join('')}</div>

    <h3 class="sep">Cada compra</h3>
    <div class="card lista">${d.compras.slice().reverse().map((c) => `
      <div class="fila plano"><span class="fila-t"><b>${fecha(c.fecha)}</b>
        <span class="meta">${c.cantidad} × ${money2(c.valor_unitario)}${d.item.factor > 1 ? ` · ${money2(c.precio_base)}/${esc(d.item.unidad_base)}` : ''}</span>
        <span class="meta">${esc(legible(c.emisor_nombre))}</span></span>
        <span class="fila-v"><span class="v tnum">${money(c.importe)}</span></span></div>`).join('')}</div>
    ${d.item.factor_fuente === 'auto' && d.item.factor > 1 ? `
      <p class="note sep">El tamaño (${d.item.factor} ${esc(d.item.unidad_base)}) se leyó de la descripción de la factura. Si está mal, corrígelo para que el precio por ${esc(d.item.unidad_base)} sirva.</p>` : ''}`);
}

// ---------- banderas ----------
async function vistaBanderas() {
  const d = await api('banderas');
  if (!d.banderas.length) return `<div class="card"><div class="vacio">
    <svg class="i" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>
    <b>Nada que revisar</b><span>Ninguna factura ni requisición levantó bandera.</span></div></div>`;
  return `<div style="display:grid;gap:10px">${d.banderas.map((b) => `
    <button class="card bandera ${esc(b.severidad)}" data-bandera="${b.id}" style="text-align:left;width:100%;cursor:pointer">
      <div class="head"><div><span class="sev ${esc(b.severidad)}">${esc(b.severidad)}</span>
        <h2 style="margin-top:2px">${esc(b.titulo)}</h2></div>
        ${b.monto ? `<span class="v tnum">${money(b.monto)}</span>` : ''}</div>
      <p class="note">${esc(b.detalle || '')}</p>
      ${b.emisor_nombre ? `<p class="note sep"><b>${esc(b.emisor_nombre)}</b> · ${fecha(b.cfdi_fecha)}</p>` : ''}
    </button>`).join('')}</div>`;
}

async function abreBandera(id) {
  const d = await api('banderas');
  const b = d.banderas.find((x) => x.id === Number(id));
  if (!b) return;
  hoja(b.titulo, `
    <span class="sev ${esc(b.severidad)}">${esc(b.severidad)}</span>
    <p class="sep">${esc(b.detalle || '')}</p>
    ${b.emisor_nombre ? `<p class="note sep">${esc(b.emisor_nombre)} · ${fecha(b.cfdi_fecha)}${b.monto ? ` · ${money2(b.monto)}` : ''}</p>` : ''}
    ${b.uuid ? `<p class="note mono sep">${esc(b.uuid)}</p>` : ''}
    <label class="sep"><span>Qué pasó <span class="opc">opcional</span></span><input id="nota-ban" placeholder="Ya pedí la refactura"></label>
    <div class="botones sep" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <button class="btn" data-ban="ignorada" data-id="${b.id}">No aplica</button>
      <button class="btn pri" data-ban="revisada" data-id="${b.id}">Ya la revisé</button>
    </div>`);
}

// ---------- ajustes e ingesta ----------
function hojaAjustes() {
  hoja('Cargar facturas y ajustes', `
    <h3>El dump de XMLs</h3>
    <p class="note">Sube el .zip que manda el contador. Se lee factura por factura: las repetidas se ignoran solas.</p>
    <label class="foto-campo sep"><svg class="i" viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3"/></svg>
      <span>Escoger el .zip<i>o un solo archivo .xml</i></span><input type="file" id="zip" accept=".zip,.xml"></label>
    <div id="prog" hidden><div class="progreso"><i id="prog-b" style="width:0%"></i></div><p class="note" id="prog-t"></p></div>

    <h3 class="sep">Umbrales</h3>
    <label class="sep"><span>Se aprueba sola hasta</span><input id="a1" type="number" value="${S.ajustes.umbral_auto}"></label>
    <label class="sep"><span>Arriba de esto lo aprueba dirección</span><input id="a2" type="number" value="${S.ajustes.umbral_direccion}"></label>
    <label class="sep"><span>Avisar si un precio sube más de (%)</span><input id="a3" type="number" value="${S.ajustes.alza_pct}"></label>
    <button class="btn ancho sep" id="guardar-aj">Guardar umbrales</button>
    <button class="btn ancho sep" id="repaso">Revisar toda la base ahora</button>`);
}

async function subeDump(file) {
  const prog = $('#prog'), barra = $('#prog-b'), txt = $('#prog-t');
  prog.hidden = false; txt.textContent = 'Subiendo…'; barra.style.width = '4%';

  if (file.name.toLowerCase().endsWith('.xml')) {
    const r = await api('ingesta/xml', { method: 'POST', body: JSON.stringify({ xml: await file.text(), archivo: file.name }) });
    barra.style.width = '100%';
    txt.textContent = r.estado === 'nuevo' ? `Lista: ${r.header.emisor_nombre}, ${money2(r.header.total)}` : `Esa factura ya estaba (${r.estado}).`;
    return carga();
  }

  const { key } = await fetch('api/ingesta/archivo', { method: 'PUT', body: file }).then((r) => r.json());
  let desde = 0, tot = { nuevos: 0, duplicados: 0, errores: 0, ajenos: 0, banderas: 0, articulos_nuevos: 0 };
  for (;;) {
    const r = await api('ingesta/procesar', { method: 'POST', body: JSON.stringify({ key, desde, limite: 250 }) });
    for (const k of Object.keys(tot)) tot[k] += r[k] || 0;
    desde = r.siguiente ?? desde;
    txt.textContent = `${(tot.nuevos + tot.duplicados).toLocaleString('es-MX')} facturas leídas · ${tot.nuevos.toLocaleString('es-MX')} nuevas`;
    barra.style.width = r.fin ? '100%' : `${Math.min(95, 4 + (desde % 5000) / 55)}%`;
    if (r.fin) break;
  }
  txt.textContent = `Listo: ${tot.nuevos.toLocaleString('es-MX')} facturas nuevas, ${tot.duplicados.toLocaleString('es-MX')} ya estaban, ` +
    `${tot.ajenos} de otro RFC, ${tot.errores} ilegibles. ${tot.articulos_nuevos.toLocaleString('es-MX')} artículos al catálogo.`;
  await api('ingesta/repaso', { method: 'POST' }).catch(() => {});
  await carga();
}

// ---------- shell ----------
function hoja(titulo, html) {
  const d = $('#dlg');
  d.innerHTML = `<div class="hoja-cab"><h2 id="dlg-t">${titulo}</h2>
    <button class="ico" data-cerrar aria-label="Cerrar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="hoja-cuerpo">${html}</div>`;
  // Reopening an open sheet (after saving inside it) must not throw InvalidStateError.
  if (!d.open) d.showModal();
}

async function carga() {
  try {
    const e = await api('estado');
    S.yo = e.yo; S.ajustes = e.ajustes; S.estado = e;
    $('.avatar').textContent = (e.yo.nombre || '?')[0].toUpperCase();
  } catch (err) {
    $('#main').innerHTML = `<div class="card"><div class="vacio"><b>No pude entrar</b><span>${esc(err.message)}</span></div></div>`;
    return;
  }
  await pinta();
}

async function pinta() {
  const v = S.vista, e = S.estado;
  $('#titulo').textContent = 'Requisa';
  $('#sub').textContent = {
    inicio: e.facturas.n ? `${money(e.facturas.t)} en ${e.facturas.n.toLocaleString('es-MX')} facturas` : 'Compras de Dos Búhos',
    requisiciones: e.pendientes ? `${e.pendientes} esperando aprobación` : 'Ninguna pendiente',
    // Precios fills in its own line once the list loads (see vistaPrecios).
    precios: S.resumenPrecios || (e.facturas.n ? 'Lo que pagamos por lo que compramos' : 'Sin facturas cargadas'),
    banderas: e.banderas ? `${e.banderas} sin revisar` : 'Nada que revisar',
  }[v];
  $('#fab').hidden = v !== 'requisiciones' && v !== 'inicio';
  pintaTabs();
  try {
    $('#main').innerHTML = await { inicio: vistaInicio, paraque: vistaParaQue, requisiciones: vistaRequisiciones, precios: vistaPrecios, banderas: vistaBanderas }[v]();
  } catch (e) {
    $('#main').innerHTML = `<div class="card"><div class="vacio"><b>No cargó</b><span>${esc(e.message)}</span></div></div>`;
  }
}

addEventListener('hashchange', () => { S.vista = location.hash.slice(1) || 'inicio'; pinta(); });

document.addEventListener('click', async (ev) => {
  const t = ev.target;
  if (t.closest('[data-cerrar]')) return $('#dlg').close();
  if (t.id === 'fab' || t.closest('#fab')) return hojaNueva();
  if (t.id === 'ir-ajustes') return hojaAjustes();

  const req = t.closest('[data-req]'); if (req) return abreRequisicion(req.dataset.req);
  const item = t.closest('[data-item]'); if (item) return abreItem(item.dataset.item);
  const ban = t.closest('[data-bandera]'); if (ban) return abreBandera(ban.dataset.bandera);

  const f = t.closest('[data-filtro]');
  if (f) { filtroEstado = f.dataset.filtro; return pinta(); }

  const v = t.closest('[data-ver]');
  if (v) { verPrecios = v.dataset.ver; return pinta(); }


  const guiaX = t.closest('#guia-ocultar');
  if (guiaX) {
    try { localStorage.setItem(GUIA_OCULTA, '1'); } catch { /* sin almacenamiento, se queda */ }
    return pinta();
  }

  const dest = t.closest('[data-destino]');
  if (dest) {
    const fila = dest.closest('.pm');
    if (fila) return marcaDestino(fila.dataset.uuid, dest.dataset.destino, fila);
  }

  const enLista = t.closest('#item-lista');
  if (enLista) return cambiaListaItem(enLista.dataset.id, enLista.dataset.estado);

  const regla = t.closest('#cat-regla');
  if (regla) return cambiaAreaItem(regla.dataset.id, { regla: true });

  const dec = t.closest('[data-dec]');
  if (dec) {
    dec.disabled = true;
    try {
      await api(`requisiciones/${dec.dataset.id}/${dec.dataset.dec}`, { method: 'POST',
        body: JSON.stringify({ nota: $('#nota-dec')?.value || '' }) });
      $('#dlg').close(); toast('Listo', 'ok'); await carga();
    } catch (e) { toast(e.message, 'mal'); dec.disabled = false; }
  }

  const bd = t.closest('[data-ban]');
  if (bd) {
    try {
      await api(`banderas/${bd.dataset.id}`, { method: 'POST', body: JSON.stringify({ estado: bd.dataset.ban, nota: $('#nota-ban')?.value || '' }) });
      $('#dlg').close(); toast('Listo', 'ok'); await carga();
    } catch (e) { toast(e.message, 'mal'); }
  }

  if (t.id === 'guardar-aj') {
    try {
      await api('ajustes', { method: 'PUT', body: JSON.stringify({
        umbral_auto: $('#a1').value, umbral_direccion: $('#a2').value, alza_pct: $('#a3').value }) });
      toast('Guardado', 'ok'); await carga();
    } catch (e) { toast(e.message, 'mal'); }
  }
  if (t.id === 'repaso') {
    t.disabled = true; toast('Revisando…');
    try { const r = await api('ingesta/repaso', { method: 'POST' }); toast(`${r.banderas} banderas`, 'ok'); await carga(); }
    catch (e) { toast(e.message, 'mal'); } finally { t.disabled = false; }
  }
});

document.addEventListener('change', (ev) => {
  if (ev.target.id === 'zip' && ev.target.files[0]) subeDump(ev.target.files[0]).catch((e) => toast(e.message, 'mal'));
});
document.addEventListener('input', (ev) => {
  if (ev.target.id === 'q') { busca = ev.target.value; clearTimeout(pinta._t); pinta._t = setTimeout(pinta, 250); }
  if (ev.target.id === 'orden') { ordenPrecios = ev.target.value; pinta(); }
  if (ev.target.id === 'cat-item' && ev.target.value) cambiaAreaItem(ev.target.dataset.id, { categoria: ev.target.value });
  if (ev.target.id === 'mostrar') {
    const [tipo, valor] = [ev.target.value.slice(0, 1), ev.target.value.slice(2)];
    if (tipo === 'a') { verPrecios = ''; areaPrecios = valor; }
    else if (tipo === 'v') { verPrecios = valor; areaPrecios = ''; }
    else { areaPrecios = valor; }
    pinta();
  }
});

S.vista = location.hash.slice(1) || 'inicio';
carga();
