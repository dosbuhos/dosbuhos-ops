// Timbre — the phone app. Tickets, En línea, Reembolsos, Gastos. Lists show, sheets edit; no framework, no build step.
import { $, esc, pesos, dia, plazo, faltan, toast, pide, manda, copiables, paresFiscales, correoVendedor, NOMBRE } from './comun.js';
import { leeQR } from './qr.js';

const S = { d: null, vista: 'fisicas', mes: '', cat: '', subiendo: [], abierto: null };
const I = {
  fisicas: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9.5 8h5M9.5 12h5"/>', linea: '<path d="M21 15.5v-2l-7.5-4.6V4.4a1.5 1.5 0 0 0-3 0v4.5L3 13.5v2l7.5-2.2v4.2L8.4 19v1.6l3.6-1 3.6 1V19l-2.1-1.5v-4.2z"/>',
  reembolsos: '<path d="M4 9h12a4 4 0 0 1 0 8h-5"/><path d="M8 5L4 9l4 4"/>', gastos: '<path d="M4 20h16"/><path d="M7 16v-5M12 16V6M17 16v-8"/>',
  ok: '<path d="M20 6.5L9.5 17 4 11.5"/>', alerta: '<path d="M12 8v5M12 16.5v.1"/><circle cx="12" cy="12" r="9"/>', gira: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v4h-4"/>', reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', izq: '<path d="M15 5l-7 7 7 7"/>', der: '<path d="M9 5l7 7-7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
};
const ico = (k, c = '') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const EST = {
  nuevo: ['gris', 'reloj', () => 'En fila'], leyendo: ['gris gira', 'gira', () => 'Leyendo el ticket'], tramite: ['gris gira', 'gira', () => 'Pidiendo la factura'],
  enviada: ['gris', 'reloj', () => 'Pedida, falta el XML'], facturado: ['verde', 'ok', () => 'Facturado'], manual: ['rojo', 'alerta', (t) => t.motivo_texto || 'Hay que pedirla a mano'],
  pedida: ['ambar', 'reloj', () => 'Pedida a mano, falta que llegue'], sin_factura: ['gris', 'x', () => 'Sin factura'], duplicado: ['gris', 'x', (t) => t.motivo_texto || 'Repetido'], recibo: ['gris', 'ok', () => 'Recibo guardado'], espera: ['gris', 'reloj', () => 'En espera'],
};
const est = (t) => { const [c, i, f] = EST[t.estado] || EST.nuevo; return `<span class="est ${c}">${ico(i)}<span>${esc(f(t))}</span></span>`; };
const reemb = (t) => (t.reembolso === 'pagado' ? `<span class="est verde">${ico('ok')}<span>Reembolsado a ${esc(t.a_quien)}, ${dia(t.pagado_en)}</span></span>` : t.reembolso ? `<span class="est ambar">${ico('reembolsos')}<span>Reembolsar a ${esc(t.a_quien || 'alguien')}</span></span>` : '');
const compra = (t, grupo = false) => `<button class="compra" data-abre="${t.id}"><b>${esc(t.comercio || (t.estado === 'manual' ? 'No se pudo leer' : 'Ticket nuevo'))}</b>
  <span class="monto">${t.total == null && ['nuevo', 'leyendo'].includes(t.estado) ? '…' : pesos(t.total, t.moneda)}</span><span class="meta">${dia(t.fecha || new Date(t.creado).toISOString().slice(0, 10))} · ${esc(t.nombre || 'Timbre')} · ${esc(t.folio)}</span>
  ${t.canal === 'eeuu' && t.estado === 'recibo' ? '' : est(t)}${grupo === true ? '' : reemb(t)}${t.estado === 'manual' && t.limite ? `<span class="meta">${plazo(t.limite, S.d.hoy)}</span>` : ''}</button>`;
const vacio = (i, t, s) => `<div class="card"><div class="vacio">${ico(i, 'i')}<b>${t}</b><span>${s}</span></div></div>`;

const urgentes = (c) => S.d.tickets.filter((t) => t.canal === c && t.estado === 'manual').sort((a, b) => (a.limite || '9') < (b.limite || '9') ? -1 : 1);
function tabs() {
  const n = { fisicas: urgentes('fisico').length, linea: urgentes('linea').length, reembolsos: S.d.tickets.filter((t) => t.canal === 'eeuu' && t.estado === 'manual').length };
  $('#tabs').innerHTML = [['fisicas', 'Tickets'], ['linea', 'En línea'], ['reembolsos', 'Reembolsos'], ['gastos', 'Gastos']].map(([k, t]) => `<a href="#${k}" ${S.vista === k ? 'aria-current="page"' : ''}><span class="tab-i">${ico(k, 'i')}${n[k] ? `<span class="badge" aria-label="${n[k]} por resolver">${n[k]}</span>` : ''}</span>${t}</a>`).join('');
  const todos = n.fisicas + n.linea + n.reembolsos; if (navigator.setAppBadge) (todos ? navigator.setAppBadge(todos) : navigator.clearAppBadge()).catch(() => {});
}

function lista(canal) {
  const ts = S.d.tickets.filter((t) => t.canal === canal), u = urgentes(canal), ab = ts.filter((t) => ['nuevo', 'leyendo', 'tramite', 'enviada', 'pedida', 'espera'].includes(t.estado)), r = ts.filter((t) => ['facturado', 'sin_factura', 'duplicado', 'recibo'].includes(t.estado));
  const sube = canal === 'fisico' ? S.subiendo.map((x) => `<div class="card sube"><img src="${x.url}" alt=""><div><b>${x.error ? 'No se subió' : 'Subiendo el ticket'}</b><span class="note">${esc(x.error || x.paso)}</span></div>${x.error ? `<button class="btn sm" data-otra="${x.id}">Reintentar</button>` : ''}</div>`).join('') : '';
  if (!ts.length && !sube) return canal === 'fisico' ? vacio('fisicas', 'Aún no hay tickets', 'Toca Ticket y toma la foto completa, con el QR. Timbre lo lee y pide la factura.') : vacio('linea', 'Aún no hay compras en línea', 'Los vuelos de Volaris y Viva llegan solos cada semana desde el correo de Eric. Las demás se agregan con el botón.');
  let h = sube; if (u.length) h += `<section class="card lista urge"><div class="urge-t"><i></i>${u.length === 1 ? '1 necesita a una persona' : `${u.length} necesitan a una persona`}</div>${u.map(compra).join('')}</section>`;
  if (ab.length) h += `<div class="sec"><h3>En camino</h3></div><section class="card lista">${ab.map(compra).join('')}</section>`;
  if (r.length) h += `<div class="sec"><h3>Listos</h3></div><section class="card lista">${r.slice(0, S.todos ? 1e4 : 25).map(compra).join('')}</section>${r.length > 25 && !S.todos ? `<button class="btn ancho" data-todos>Ver los ${r.length}</button>` : ''}`;
  return h;
}
const suma = (ts) => { const m = {}; for (const t of ts) if (t.total != null) m[t.moneda] = (m[t.moneda] || 0) + t.total; return Object.entries(m).sort((a) => (a[0] === 'MXN' ? -1 : 1)).map(([k, v]) => pesos(v, k)); };
function reembolsos() {
  const ts = S.d.tickets.filter((t) => t.estado !== 'duplicado'), mal = ts.filter((t) => t.canal === 'eeuu' && t.estado === 'manual'), p = ts.filter((t) => t.reembolso === 'pendiente' && !mal.includes(t)), ya = ts.filter((t) => t.reembolso === 'pagado').sort((a, b) => (a.pagado_en < b.pagado_en ? 1 : -1));
  const sube = S.subiendo.filter((x) => x.us).map((x) => `<div class="card sube"><img src="${x.url}" alt=""><div><b>${x.error ? 'No se subió' : 'Subiendo el recibo'}</b><span class="note">${esc(x.error || x.paso)}</span></div>${x.error ? `<button class="btn sm" data-otra="${x.id}">Reintentar</button>` : ''}</div>`).join('');
  if (!p.length && !ya.length && !mal.length && !sube) return vacio('reembolsos', 'Nadie tiene pagos pendientes', 'Toma la foto de un recibo de Estados Unidos. Contabilidad ve cuánto se le debe a cada quien y marca el cheque o la transferencia.');
  const g = {}; for (const t of p) (g[t.a_quien || 'Sin nombre'] ||= []).push(t);
  return sube + (mal.length ? `<section class="card lista urge"><div class="urge-t"><i></i>Hay que revisar</div>${mal.map(compra).join('')}</section>` : '') + Object.entries(g).map(([q, x]) => `<section class="card lista"><div class="sube"><div><span class="note">Se le debe a ${esc(q)}</span>${suma(x).map((s) => `<span class="gran">${s}</span>`).join('') || '<span class="gran">Leyendo…</span>'}<span class="note">${x.length === 1 ? '1 recibo' : `${x.length} recibos`}</span></div></div>${x.map((t) => compra(t, true)).join('')}<div style="padding:12px 16px 16px;border-top:1px solid var(--rule)"><button class="btn pri ancho" data-pagar="${esc(q)}">Registrar el pago</button></div></section>`).join('')
    + (ya.length ? `<div class="sec"><h3>Pagados</h3></div><section class="card lista">${ya.slice(0, 30).map(compra).join('')}</section>` : '');
}
const mesDe = (t) => (t.fecha || new Date(t.creado).toISOString()).slice(0, 7);
function gastos() {
  const ts = S.d.tickets.filter((t) => mesDe(t) === S.mes && t.estado !== 'duplicado'), [a, m] = S.mes.split('-').map(Number), nom = new Date(Date.UTC(a, m - 1, 15)).toLocaleDateString('es-MX', { month: 'long', year: 'numeric', timeZone: 'UTC' }), mx = ts.filter((t) => t.moneda === 'MXN' && t.total != null), ot = ts.filter((t) => t.moneda !== 'MXN'), tot = mx.reduce((s, t) => s + t.total, 0);
  const cab = `<section class="card"><div class="mes"><button data-mes="-1" aria-label="Mes anterior">${ico('izq')}</button><span>${nom}</span><button data-mes="1" aria-label="Mes siguiente" ${S.mes >= S.d.hoy.slice(0, 7) ? 'disabled' : ''}>${ico('der')}</button></div>`;
  if (!ts.length) return cab + '</section>' + vacio('gastos', 'Sin gastos este mes', 'Lo que se suba en Tickets, En línea y Reembolsos aparece aquí por categoría.');
  const nec = ts.filter((t) => t.canal !== 'eeuu'), fac = nec.filter((t) => t.estado === 'facturado'), pct = nec.length ? Math.round(fac.length / nec.length * 100) : 100;
  const g = {}; for (const t of ts) { const k = t.categoria || 'otros'; (g[k] ||= { n: 0, v: 0, o: [] }); g[k].n++; if (t.moneda === 'MXN') g[k].v += t.total || 0; else g[k].o.push(t); }
  const filas = Object.entries(g).sort((x, y) => y[1].v - x[1].v), max = Math.max(1, ...filas.map(([, x]) => x.v)), N = Object.fromEntries(S.d.categorias);
  return cab + `<div class="centro sep"><span class="gran">${pesos(tot)}</span>${suma(ot).map((s) => `<p class="note">y ${s}</p>`).join('')}</div>${nec.length ? `<div class="avance" role="img" aria-label="${pct}% con factura"><i style="width:${pct}%"></i></div><p class="note">${fac.length} de ${nec.length} compras ya tienen factura${nec.length > fac.length ? `. Faltan ${suma(nec.filter((t) => t.estado !== 'facturado')).join(' y ') || nec.length - fac.length}` : ''}.</p>` : ''}</section>
  <section class="card lista">${filas.map(([k, x]) => `<button class="cat" data-cat="${k}" aria-expanded="${S.cat === k}"><span>${esc(N[k] || 'Otros')}<em>${x.v ? pesos(x.v) : suma(x.o).join(' ')}</em></span>${x.v ? `<i style="width:${x.v / max * 100}%"></i>` : ''}<small>${x.n === 1 ? '1 compra' : `${x.n} compras`}${x.v && x.o.length ? `, además ${suma(x.o).join(' y ')}` : ''}</small></button>${S.cat === k ? ts.filter((t) => (t.categoria || 'otros') === k).map(compra).join('') : ''}`).join('')}</section>
  <a class="btn ancho" href="api/gastos.csv?mes=${S.mes}" download>Descargar el mes para Excel</a>${S.d.yo.admin ? '<button class="btn ancho" data-tarjetas>Revisar una tarjeta</button>' : ''}`;
}

function pinta() {
  if (!S.d) return; tabs(); const u = urgentes('fisico').length;
  $('#titulo').textContent = { fisicas: 'Tickets', linea: 'En línea', reembolsos: 'Reembolsos', gastos: 'Gastos' }[S.vista];
  $('#sub').textContent = { fisicas: u ? '' : 'Compras con ticket', linea: 'Vuelos y compras por internet', reembolsos: 'Lo que se le debe a cada quien', gastos: 'Por mes y categoría' }[S.vista];
  $('#cuenta .avatar').textContent = (S.d.yo.nombre || '?')[0];
  $('#main').innerHTML = (S.d.listo ? '' : `<div class="card bloque-rojo"><b>Faltan los datos fiscales</b><span>Sin ellos no se puede pedir ninguna factura.</span>${S.d.yo.admin ? '<button class="btn sep" data-ajustes>Ponerlos</button>' : ''}</div>`) + { fisicas: () => lista('fisico'), linea: () => lista('linea'), reembolsos, gastos }[S.vista]();
  $('#fab').hidden = S.vista === 'gastos'; $('#fab-t').textContent = { fisicas: 'Ticket', linea: 'Compra', reembolsos: 'Recibo' }[S.vista] || '';
}
async function carga() { try { S.d = await pide('api/estado'); S.mes ||= S.d.hoy.slice(0, 7); pinta(); } catch (e) { if (S.d) toast(e.message, 'mal'); else $('#main').innerHTML = `<div class="card"><div class="vacio">${ico('alerta', 'i')}<b>No cargó</b><span>${esc(e.message)}</span><button class="btn sep" data-recarga>Intentar otra vez</button></div></div>`; } }
// Keep watching while something is moving.
setInterval(() => { if (!document.hidden && S.d?.tickets.some((t) => ['nuevo', 'leyendo', 'tramite'].includes(t.estado)) && !$('#dlg').open) carga(); }, 6000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.d && !$('#dlg').open) carga(); });

// ---------- photos ----------
let n = 0;
async function toma(files, us) { for (const f of files) { const x = { id: ++n, f, us, url: URL.createObjectURL(f), paso: 'Preparando la foto', error: '' }; S.subiendo.unshift(x); pinta(); await sube(x); } }
async function sube(x) {
  const paso = (p) => { x.paso = p; pinta(); }; x.error = '';
  try {
    const img = await createImageBitmap(x.f, { imageOrientation: 'from-image' }).catch(() => { throw new Error('El teléfono no pudo abrir esa foto. Toma otra.'); });
    if (!x.us && x.qr === undefined) { paso('Buscando el QR'); x.qr = await leeQR(img); }
    paso('Subiendo'); const e = Math.min(1, 2400 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * e); c.height = Math.round(img.height * e); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.84)); await pide(`api/tickets?${new URLSearchParams({ qr: x.qr || '', canal: x.us ? 'eeuu' : 'fisico' })}`, { method: 'POST', headers: { 'content-type': 'image/jpeg' }, body: b });
    S.subiendo = S.subiendo.filter((y) => y !== x); URL.revokeObjectURL(x.url); toast(x.us ? 'Recibo guardado' : x.qr ? 'Ticket recibido, con QR' : 'Ticket recibido', 'ok'); await carga();
  } catch (e) { x.error = e.message; pinta(); }
}

// ---------- sheets ----------
function hoja(titulo, html) { const d = $('#dlg'); d.dataset.vista = ''; d.innerHTML = `<div class="cuerpo"><div class="agarre"></div><div class="hoja-cab"><h2 id="dlg-t" tabindex="-1" autofocus>${titulo}</h2><button class="ico" data-cerrar aria-label="Cerrar">${ico('x')}</button></div>${html}</div>`; if (!d.open) d.showModal(); d.scrollTop = 0; }
const opciones = (l, v) => l.map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`).join('');
async function abre(id) {
  let t; try { t = await pide(`api/tickets/${id}`); } catch (e) { return toast(e.message, 'mal'); } S.abierto = t; const m = t.estado === 'manual', us = t.canal === 'eeuu';
  const archivo = `<label class="foto-campo">${ico('fisicas', 'i')}<span>Subir el XML o el PDF<i>El que mandó el comercio</i></span><input type="file" data-archivo accept=".xml,.pdf,application/pdf,text/xml,application/xml" multiple></label>`;
  hoja(esc(t.comercio || 'Ticket'), `<div><span class="gran">${pesos(t.total, t.moneda)}</span><p class="note">${dia(t.fecha, true)} · ${esc(t.folio)}${us && t.propina ? ` · incluye ${pesos(t.propina, t.moneda)} de propina` : ''}</p></div>
    ${m ? `<div class="bloque-rojo"><b>${esc(t.motivo_texto)}</b>${t.limite && !us ? `<span>${plazo(t.limite, S.d.hoy)}</span>` : ''}</div>` : us ? '' : est(t)}${reemb(t)}
    ${t.xml ? `<div class="dos"><a class="btn" href="api/tickets/${id}/xml" download>XML</a>${t.pdf ? `<a class="btn" href="api/tickets/${id}/pdf" target="_blank" rel="noopener">PDF</a>` : ''}</div>` : ''}
    ${(m || t.estado === 'pedida' || t.estado === 'espera') && !us ? `${t.url ? `<a class="btn pri grande" href="${esc(t.url)}" target="_blank" rel="noopener noreferrer">Abrir el portal</a>` : ''}
      ${t.correo_vendedor ? `<a class="btn ${t.url ? '' : 'pri grande'}" href="${esc(correoVendedor(t, t.fiscal))}" target="_blank" rel="noopener" data-correo>Pedirla por correo</a>` : ''}
      <details ${t.url ? 'open' : ''}><summary>Datos para copiar</summary><div>${copiables([...Object.entries(t.datos), ['Fecha', t.fecha], ['Total', t.total != null ? t.total.toFixed(2) : ''], ...paresFiscales(t.fiscal)])}</div></details>${archivo}
      ${t.estado === 'pedida' ? '' : `<button class="btn" data-marca="pedida">Ya la pedí</button>`}` : ''}
    ${t.estado === 'enviada' ? archivo : ''}
    ${!us && !['facturado', 'leyendo', 'tramite', 'nuevo', 'duplicado'].includes(t.estado) && (t.motivo !== 'captcha') ? `<button class="btn" data-reintentar>Que Timbre lo intente otra vez</button>` : ''}
    ${t.estado === 'duplicado' ? `<button class="btn" data-marca="distinto">No es repetido</button>` : ''}
    ${t.reembolso === 'pagado' ? `<button class="btn" data-despagar>El reembolso no se ha pagado</button>` : ''}
    ${t.foto ? `<img class="foto" src="api/tickets/${id}/foto" alt="Foto del ticket" loading="lazy" data-foto>` : ''}
    <details ${m && t.motivo === 'datos' ? 'open' : ''}><summary>Corregir los datos</summary><div><form id="f-ticket" class="pila">
      <label>Comercio<input name="comercio" value="${esc(t.comercio)}" maxlength="120"></label><label>Fecha de compra<input name="fecha" type="date" value="${esc(t.fecha)}"></label><label>Total<input name="total" inputmode="decimal" value="${t.total ?? ''}"></label>
      <label>Categoría<select name="categoria">${opciones(S.d.categorias, t.categoria || 'otros')}</select></label>
      ${us ? '' : `<label>Página para facturar<input name="url" inputmode="url" value="${esc(t.url)}" placeholder="factura.comercio.com.mx"></label><label>Correo del comercio<input name="correo_vendedor" type="email" value="${esc(t.correo_vendedor)}"></label>${Object.entries(t.datos).map(([k, v]) => `<label>${esc(k)}<input data-dato="${esc(k)}" value="${esc(v)}"></label>`).join('')}`}
      ${t.reembolso === 'pagado' ? '' : us ? `<label>A quién se le reembolsa<input name="a_quien" value="${esc(t.a_quien)}"></label>` : `<label class="check" style="padding:4px 0"><input type="checkbox" name="reembolso" ${t.reembolso ? 'checked' : ''}><span><b>Lo pagó una persona</b><span class="note">Con su tarjeta o en efectivo: hay que reembolsarle</span></span></label><label>A quién se le reembolsa<input name="a_quien" value="${esc(t.a_quien || t.nombre)}"></label>`}
      <label>Nota<textarea name="nota" maxlength="500">${esc(t.nota)}</textarea></label><button class="btn pri ancho">Guardar</button></form></div></details>
    <details><summary>Qué ha pasado</summary><div><ul class="hist">${t.historial.map((h) => `<li>${esc(h.texto)}<small>${esc(h.quien)}, ${new Date(h.en).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</small></li>`).join('')}</ul>${t.pantalla ? `<img class="foto" src="api/tickets/${id}/pantalla" alt="Lo último que vio Timbre en el portal" loading="lazy" data-foto>` : ''}</div></details>
    <details><summary>Más opciones</summary><div>${m || t.estado === 'pedida' ? `<button class="btn" data-marca="espera">Dejar en espera</button><button class="btn" data-marca="sin_factura">Se queda sin factura</button>` : ''}${['pedida', 'sin_factura', 'espera'].includes(t.estado) ? `<button class="btn" data-marca="manual">Regresar a pendientes</button>` : ''}<button class="btn peligro" data-borrar>Borrar</button></div></details>`);
}
function nuevaCompra() {
  hoja('Compra en línea', `<form id="f-linea" class="pila"><label>Qué compraste<select name="tipo"><option value="vuelo">Un vuelo</option><option value="">Otra cosa</option></select></label><label>Comercio o aerolínea<input name="comercio" required maxlength="120" list="aer"><datalist id="aer"><option>Volaris</option><option>Viva Aerobus</option><option>Aeroméxico</option><option>Amazon México</option><option>Mercado Libre</option></datalist></label>
    <label>Fecha de compra<input name="fecha" type="date" required max="${S.d.hoy}" value="${S.d.hoy}"></label><label>Total<input name="total" inputmode="decimal"></label><label>Moneda<select name="moneda"><option>MXN</option><option>USD</option></select></label><label><span id="l-cod">Clave de reservación</span><input name="codigo" autocapitalize="characters" autocomplete="off"></label>
    <div class="pila" id="pas"><label>Nombre del pasajero<input name="pas_nombre"></label><label>Apellidos del pasajero<input name="pas_apellidos"></label></div><div class="pila" id="otra" hidden><label>Categoría<select name="categoria">${opciones(S.d.categorias, 'otros')}</select></label><label>Página para facturar<input name="url" inputmode="url" placeholder="Si la conoces"></label></div><button class="btn pri grande">Pedir la factura</button></form>`);
}
function ajustes() {
  const a = S.d.ajustes; if (!a) return hoja(esc(S.d.yo.nombre), `<p class="note">${esc(S.d.yo.email)}</p><p>Los datos fiscales y el resumen los cambia un administrador.</p>`);
  const c = (k, t, x = '') => `<label>${t}<input name="${k}" value="${esc(a[k] || '')}" ${x}></label>`;
  hoja('Ajustes', `<form id="f-aj" class="pila"><h3 class="h2s">Resumen de pendientes</h3><p class="note">Un correo con lo que hay que pedir a mano y los reembolsos por pagar. Trae una liga donde se marca cada uno, sin entrar a la app.</p>${c('brenda_nombre', 'Para quién')}${c('brenda_correo', 'Correos @dosbuhos.com', 'placeholder="nombre@dosbuhos.com" autocapitalize="none"')}
    <label>Cada cuánto<select name="resumen_dias">${opciones([['1', 'Todos los días'], ['2', 'Cada 2 días'], ['3', 'Cada 3 días'], ['7', 'Cada semana']], a.resumen_dias)}</select></label>${a.resumen_ultimo ? `<p class="note">El último salió el ${new Date(a.resumen_ultimo).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}.</p>` : ''}
    <h3 class="h2s">Datos fiscales</h3><p class="note">Como aparecen en la constancia, sin “S. de R.L. de C.V.”.</p>${Object.entries(NOMBRE).map(([k, t]) => c('f_' + k, t)).join('')}${c('f_regimen_clave', 'Clave del régimen')}${c('f_uso_cfdi_clave', 'Clave del uso de CFDI')}<button class="btn pri grande">Guardar</button></form><button class="btn" data-resumen>Mandar el resumen ahora</button>`);
}
function pagar(q) {
  const ts = S.d.tickets.filter((t) => t.reembolso === 'pendiente' && t.total != null && (t.a_quien || 'Sin nombre') === q && t.estado !== 'duplicado' && !(t.canal === 'eeuu' && t.estado === 'manual'));
  hoja(`Pago a ${esc(q)}`, `<form id="f-paga" class="pila"><div><span class="note">Total a pagar</span><div id="p-suma"></div></div><div>${ts.map((t) => `<label class="check" style="padding:10px 0"><input type="checkbox" name="id" value="${t.id}" checked><span><b>${esc(t.comercio)}</b><span class="note">${pesos(t.total, t.moneda)}, ${dia(t.fecha)}</span></span></label>`).join('')}</div>
    <label>Cómo se pagó<select name="como"><option value="transferencia">Transferencia</option><option value="cheque">Cheque</option><option value="efectivo">Efectivo</option></select></label><label>Fecha del pago<input type="date" name="en" value="${S.d.hoy}" required></label><label>Referencia o número de cheque<input name="ref" maxlength="80"></label><button class="btn pri grande">Marcar como pagado</button></form>`);
  const f = $('#f-paga'), s = () => { const x = [...f.querySelectorAll('[name=id]:checked')].map((i) => ts.find((t) => t.id === +i.value)); $('#p-suma').innerHTML = (suma(x).length ? suma(x) : ['$0.00']).map((v) => `<div class="gran">${v}</div>`).join(''); f.querySelector('.pri').disabled = !x.length; }; f.addEventListener('change', s); s();
}

// ---------- the card audit ----------
const rango = (e) => (e.desde ? `${dia(e.desde)} al ${dia(e.hasta)}` : '');
async function tarjetas() {
  let r; try { r = await pide('api/tarjetas'); } catch (e) { return toast(e.message, 'mal'); } S.abierto = null;
  hoja('Tarjetas', `<p class="note">Sube el estado de cuenta y Timbre dice qué compras no tienen factura. El archivo se borra al terminar de leerlo; quedan las compras.</p><label class="foto-campo">${ico('gastos', 'i')}<span>Subir un estado de cuenta<i>PDF o CSV, un mes a la vez</i></span><input type="file" data-estado accept=".pdf,.csv,application/pdf,text/csv"></label>
    <div class="lista-h">${r.estados.map((e) => `<button class="compra" data-estado-id="${e.id}" ${e.estado === 'leyendo' ? 'disabled' : ''}><b>${esc(e.nombre || 'Estado de cuenta')}${e.tarjeta ? ` ···${esc(e.tarjeta)}` : ''}</b>${rango(e) ? `<span class="meta">${rango(e)}</span>` : ''}${e.estado === 'leyendo' ? `<span class="est gris gira">${ico('gira')}<span>Leyendo, tarda unos minutos</span></span>` : e.estado === 'error' ? `<span class="est rojo">${ico('alerta')}<span>${esc(e.error)}</span></span>` : e.faltan ? `<span class="est rojo">${ico('alerta')}<span>${e.faltan === 1 ? 'A 1 compra le falta factura' : `A ${e.faltan} compras les falta factura`}</span></span>` : `<span class="est verde">${ico('ok')}<span>Nada por pedir</span></span>`}</button>`).join('')}</div>`);
  $('#dlg').dataset.vista = 'tarjetas'; clearTimeout(tarjetas.t); if (r.estados.some((e) => e.estado === 'leyendo')) tarjetas.t = setTimeout(() => { if ($('#dlg').open && $('#dlg').dataset.vista === 'tarjetas') tarjetas(); }, 6000);
}
async function tarjeta(id) {
  let e; try { e = await pide(`api/tarjetas/${id}`); } catch (x) { return toast(x.message, 'mal'); } S.tarjeta = id; const g = (k) => e.cargos.filter((c) => c.estado === k), F = g('falta'), uno = (c, x = '') => `<div class="cargo"><b>${esc(c.comercio)}</b><span class="note">${pesos(c.monto, c.moneda)}, ${dia(c.fecha)}</span>${x}</div>`;
  const sec = (t, l, f) => (l.length ? `<details><summary>${t} (${l.length})</summary><div>${l.map(f).join('')}</div></details>` : '');
  hoja(`${esc(e.nombre || 'Tarjeta')}${e.tarjeta ? ` ···${esc(e.tarjeta)}` : ''}`, `<p class="note">${rango(e)}, ${e.cargos.length} compras</p>${e.error ? `<div class="bloque-rojo"><b>${esc(e.error)}</b></div>` : ''}
    ${F.length ? `<form id="f-cargos" class="pila"><div><span class="note">Sin factura</span>${suma(F.map((c) => ({ ...c, total: c.monto }))).map((s) => `<div class="gran">${s}</div>`).join('')}</div><div>${F.map((c) => `<label class="check" style="padding:10px 0"><input type="checkbox" name="id" value="${c.id}" checked><span><b>${esc(c.comercio)}</b><span class="note">${pesos(c.monto, c.moneda)}, ${dia(c.fecha)}</span></span></label>`).join('')}</div><button class="btn pri grande">Pasar a pendientes</button><button type="button" class="btn ancho" data-no-lleva>Las marcadas no llevan factura</button></form>` : `<span class="est verde">${ico('ok')}<span>Todas las compras tienen factura o ya están pedidas</span></span>`}
    ${sec('Ya están en Timbre, falta la factura', g('pedida'), (c) => uno(c, `<button class="btn ancho" data-abre="${c.ticket_id}">Abrir ${esc(c.factura)}</button>`))}${sec('Con factura', g('ok'), (c) => uno(c, `<span class="note">${esc(c.factura)}</span>`))}${sec('No llevan factura', g('no_lleva'), (c) => uno(c, c.ticket_id ? '' : `<button class="btn ancho" data-lleva="${c.id}">Sí lleva</button>`))}
    <button class="btn" data-tarjetas>Ver todas las tarjetas</button><button class="btn peligro" data-borra-estado>Borrar esta revisión</button>`); $('#dlg').dataset.vista = 'tarjeta';
}

const seguro = async (b, fn) => { if (b) b.disabled = true; try { await fn(); } catch (e) { toast(e.message, 'mal'); } finally { if (b) b.disabled = false; } };
const cierra = () => { $('#dlg').close(); S.abierto = null; };
document.addEventListener('click', (e) => {
  const q = (s) => e.target.closest(s), id = S.abierto?.id; let b;
  if (e.target === $('#dlg') || q('[data-cerrar]')) return cierra();
  if (q('#cuenta') || q('[data-ajustes]')) return ajustes();
  if (q('[data-recarga]')) return carga();
  if (q('[data-tarjetas]')) return tarjetas();
  if ((b = q('[data-estado-id]'))) return tarjeta(+b.dataset.estadoId);
  if ((b = q('[data-no-lleva]'))) return seguro(b, async () => { for (const i of new FormData($('#f-cargos')).getAll('id')) await manda(`api/cargos/${i}`, { lleva: false }); toast('Guardado', 'ok'); await tarjeta(S.tarjeta); });
  if ((b = q('[data-lleva]'))) return seguro(b, async () => { await manda(`api/cargos/${b.dataset.lleva}`, { lleva: true }); await tarjeta(S.tarjeta); });
  if ((b = q('[data-borra-estado]'))) { if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = 'Toca otra vez para borrar'; return; } return seguro(b, async () => { await manda(`api/tarjetas/${S.tarjeta}`, null, 'DELETE'); toast('Borrado', 'ok'); await tarjetas(); }); }
  if (q('#fab')) { if (S.vista === 'linea') return nuevaCompra(); return hoja(S.vista === 'reembolsos' ? 'Recibo de Estados Unidos' : 'Nuevo ticket', `<p class="note">${S.vista === 'reembolsos' ? 'Que se vean el total y la propina.' : 'Estíralo y que salga completo, con el QR.'}</p><button class="btn pri grande" data-camara>Tomar la foto</button><button class="btn" data-galeria>Elegir de mis fotos</button>`); }
  if (q('[data-camara]')) { cierra(); return $('#camara').click(); } if (q('[data-galeria]')) { cierra(); return $('#galeria').click(); }
  if ((b = q('[data-otra]'))) return sube(S.subiendo.find((x) => x.id === +b.dataset.otra));
  if ((b = q('[data-abre]'))) return abre(+b.dataset.abre);
  if (q('[data-todos]')) { S.todos = true; return pinta(); }
  if ((b = q('[data-mes]'))) { const [a, m] = S.mes.split('-').map(Number); S.mes = new Date(Date.UTC(a, m - 1 + +b.dataset.mes, 15)).toISOString().slice(0, 7); S.cat = ''; return pinta(); }
  if ((b = q('[data-cat]'))) { S.cat = S.cat === b.dataset.cat ? '' : b.dataset.cat; return pinta(); }
  if ((b = q('[data-pagar]'))) return pagar(b.dataset.pagar);
  if ((b = q('[data-foto]'))) return b.classList.toggle('toda');
  if (q('[data-correo]')) return void setTimeout(() => toast('Cuando lo mandes, marca “Ya la pedí”.'), 400);
  if ((b = q('[data-marca]'))) return seguro(b, async () => { await manda(`api/tickets/${id}/marca`, { que: b.dataset.marca }); cierra(); toast('Guardado', 'ok'); await carga(); });
  if ((b = q('[data-reintentar]'))) return seguro(b, async () => { await manda(`api/tickets/${id}/reintentar`); cierra(); toast('Timbre lo intenta otra vez', 'ok'); await carga(); });
  if ((b = q('[data-despagar]'))) return seguro(b, async () => { await manda('api/reembolsos', { ids: [id], deshacer: true }); cierra(); toast('Volvió a pendientes', 'ok'); await carga(); });
  if ((b = q('[data-borrar]'))) { if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = S.abierto.xml ? 'Se borra también la factura. Toca otra vez para borrar' : 'Toca otra vez para borrar'; return; } return seguro(b, async () => { await manda(`api/tickets/${id}`, null, 'DELETE'); cierra(); toast('Borrado', 'ok'); await carga(); }); }
  if ((b = q('[data-resumen]'))) return seguro(b, async () => { const r = await manda('api/resumen'); toast(`Enviado a ${r.para}`, 'ok'); });
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'camara' || t.id === 'galeria') { const f = [...t.files]; t.value = ''; if (f.length) toma(f, S.vista === 'reembolsos'); }
  if (t.dataset.estado !== undefined && t.files[0]) return seguro(t, async () => { await pide('api/tarjetas', { method: 'POST', body: t.files[0] }); toast('Recibido. Se está leyendo.', 'ok'); await tarjetas(); });
  if (t.dataset.archivo !== undefined) { const f = [...t.files], id = S.abierto.id; seguro(t, async () => { let r; for (const x of f.sort((a) => (/\.pdf$/i.test(a.name) ? -1 : 1))) r = await pide(`api/tickets/${id}/archivo`, { method: 'POST', body: x }); toast(r.falta || 'Factura guardada', r.falta ? '' : 'ok'); await carga(); await abre(id); }); }
  if (t.name === 'tipo' && t.form?.getAttribute('id') === 'f-linea') { const v = t.value === 'vuelo'; $('#pas').hidden = !v; $('#otra').hidden = v; $('#l-cod').textContent = v ? 'Clave de reservación' : 'Número de pedido'; }
});
document.addEventListener('submit', (e) => {
  e.preventDefault(); const f = e.target, quien = f.getAttribute('id'), b = f.querySelector('.pri'), v = Object.fromEntries(new FormData(f));
  seguro(b, async () => {
    if (quien === 'f-ticket') { const id = S.abierto.id, ds = [...f.querySelectorAll('[data-dato]')]; if (ds.length) v.datos = Object.fromEntries(ds.map((i) => [i.dataset.dato, i.value])); if (f.reembolso) v.reembolso = f.reembolso.checked; await manda(`api/tickets/${id}`, v, 'PUT'); toast('Guardado', 'ok'); await carga(); await abre(id); }
    if (quien === 'f-cargos') { const ids = new FormData(f).getAll('id').map(Number); if (!ids.length) throw new Error('Marca al menos una.'); const r = await manda(`api/tarjetas/${S.tarjeta}/pedir`, { ids }); toast(r.cuantos === 1 ? '1 compra pasó a En línea' : `${r.cuantos} compras pasaron a En línea`, 'ok'); await carga(); await tarjeta(S.tarjeta); }
    if (quien === 'f-linea') { await manda('api/linea', v); cierra(); toast('Compra agregada', 'ok'); await carga(); }
    if (quien === 'f-aj') { await manda('api/ajustes', v, 'PUT'); cierra(); toast('Guardado', 'ok'); await carga(); }
    if (quien === 'f-paga') { const r = await manda('api/reembolsos', { ids: new FormData(f).getAll('id').map(Number), como: v.como, en: v.en, ref: v.ref }); cierra(); toast(r.cuantos === 1 ? 'Reembolso registrado' : `${r.cuantos} reembolsos registrados`, 'ok'); await carga(); }
  });
});
const ruta = () => { const h = location.hash.slice(1); S.vista = ['fisicas', 'linea', 'reembolsos', 'gastos'].includes(h) ? h : 'fisicas'; pinta(); scrollTo(0, 0); };
addEventListener('hashchange', ruta); ruta(); carga();
