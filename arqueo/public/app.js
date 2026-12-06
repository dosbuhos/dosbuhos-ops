// Arqueo — phone first, always vertical, one thing on screen at a time.
// The count stays blind: no expected quantity appears anywhere until a count has been sent.
// Everything that touches the network lives in core.js; this file is the screens.

import { REGLAS, FASES } from './guia.js';
import { $, $$, esc, n, api, red, salida, enviaOGuarda, pantallaNueva, achica, subeFoto, despierto, toque,
  corta, relativo, hora, fechaLarga, hoyISO, uid, mayuscula, plural } from './core.js';

const main = $('#main'), tabs = $('#tabs'), fab = $('#fab'), pop = $('#pop'), dlg = $('#dlg');

let toastT;
function aviso(t, tipo = '') {
  const e = $('#toast');
  e.textContent = t; e.className = 'toast ' + tipo; e.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => (e.hidden = true), 3600);
}
function hoja(titulo, html, { sub = '' } = {}) {
  dlg.innerHTML = `<div class="cuerpo"><div class="agarre" aria-hidden="true"></div>
    <div class="hoja-cab"><div><h2 id="dlg-t">${esc(titulo)}</h2>${sub ? `<p class="note">${esc(sub)}</p>` : ''}</div>
    <button class="ico" data-cerrar aria-label="Cerrar">${ico('x')}</button></div>${html}</div>`;
  if (!dlg.open) dlg.showModal();
}
dlg.addEventListener('click', (e) => { if (e.target.closest('[data-cerrar]') || e.target === dlg) dlg.close(); });

const borrador = { k: (id) => 'arqueo.surtido.' + id,
  leer: (id) => { try { return JSON.parse(localStorage.getItem(borrador.k(id)) || 'null'); } catch { return null; } },
  guarda: (id, v) => { try { localStorage.setItem(borrador.k(id), JSON.stringify({ ...v, at: Date.now() })); } catch {} },
  tira: (id) => { try { localStorage.removeItem(borrador.k(id)); } catch {} } };
const recuerda = (k, v) => { try { v === undefined ? localStorage.removeItem('arqueo.' + k) : localStorage.setItem('arqueo.' + k, v); } catch {} };
const lee = (k) => { try { return localStorage.getItem('arqueo.' + k); } catch { return null; } };

let E = null;      // /api/estado
let vista = '';
let enFlujo = false;   // in the middle of a count: no tabs, no surprise reloads

// ---------- icons (one stroke family, 24px grid) ----------
const ICONOS = {
  surtir: '<path d="M3.5 8.5 12 4l8.5 4.5v7L12 20l-8.5-4.5z"/><path d="M3.5 8.5 12 13l8.5-4.5M12 13v7"/>',
  vinos: '<path d="M8 3h8l-.6 5.2a3.4 3.4 0 0 1-6.8 0zM12 12v8M8.5 20.5h7"/>',
  mov: '<path d="M5 8h13M14.5 4.5 18 8l-3.5 3.5M19 16H6M9.5 12.5 6 16l3.5 3.5"/>',
  conc: '<path d="M4 20V4M4 20h16M8.5 16v-5M13 16V8M17.5 16v-3"/>',
  conteos: '<path d="M7 4h10a1 1 0 0 1 1 1v15l-3-2-3 2-3-2-3 2V5a1 1 0 0 1 1-1zM9 9h6M9 13h6"/>',
  atras: '<path d="M15 5l-7 7 7 7"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', mas: '<path d="M12 5v14M5 12h14"/>',
  der: '<path d="M9 5l7 7-7 7"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', reloj: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  nube: '<path d="M7 18h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 18z"/>',
  sinred: '<path d="M3 3l18 18M8.5 12.5a5 5 0 0 1 3.5-1.4M5 9a10 10 0 0 1 4-2.3M16 9.3A10 10 0 0 1 19 11M12 18.5h.01"/>',
  alerta: '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4M12 17h.01"/>', busca: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>',
  caja: '<path d="M4 8h16v11H4zM3 5h18v3H3zM10 12h4"/>', foto: '<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  imprimir: '<path d="M7 9V4h10v5M7 17H5v-6h14v6h-2M7 14h10v6H7z"/>', salud: '<path d="M4 12h3.5l2-5 4 10 2-5H20"/>',
  plan: '<path d="M4 6h16M4 12h10M4 18h6"/><circle cx="18" cy="16" r="3"/>', guia: '<path d="M5 4h10l4 4v12H5zM14 4v5h5M8.5 13h7M8.5 16.5h5"/>',
  persona: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>', mano: '<path d="M8 11V5.5a1.5 1.5 0 0 1 3 0V10M11 9.5V4.5a1.5 1.5 0 0 1 3 0V10M14 9.5V6a1.5 1.5 0 0 1 3 0v7.5a6 6 0 0 1-6 6h-.5a6 6 0 0 1-5-2.7L3 13.5a1.5 1.5 0 0 1 2.4-1.8L8 14"/>',
};
const ico = (k, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[k] || ''}</svg>`;

// ---------- shell ----------
function pintaTabs() {
  const items = [['surtir', 'Surtir'], ['vinos', 'Vinos'], ['mov', 'Movimientos'], E.yo.admin ? ['conc', 'Conciliación'] : ['conteos', 'Conteos']];
  tabs.innerHTML = items.map(([k, t]) => `<a href="#${k}" ${vista === k ? 'aria-current="page"' : ''}>
    <span class="tab-i">${ico(k)}</span><span>${t}</span></a>`).join('');
}
const titulo = (t, s) => { $('#titulo').textContent = t; $('#sub').textContent = s || ''; document.title = t === 'Arqueo' ? 'Arqueo · Dos Búhos' : `${t} · Arqueo`; };
const cargando = () => (main.innerHTML = '<div class="skel"><div class="card"><span></span><span></span><span></span></div><div class="card"><span></span><span></span></div></div>');
const vacio = (b, p, i = 'ok') => `<div class="vacio"><span class="vacio-i">${ico(i)}</span><b>${esc(b)}</b><span>${esc(p || '')}</span></div>`;
const iniciales = (s) => String(s || '?').split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join('');
const flujo = (si) => { enFlujo = si; document.body.classList.toggle('flujo', si); despierto(si); };

// A group of rows inside one card — the way a settings screen or a mail app lists things.
const grupo = (t, filas, der = '') => `<section class="grupo">${t ? `<div class="sec"><h3>${t}</h3>${der}</div>` : ''}<div class="card lista">${filas}</div></section>`;
function fila({ data = '', href = '', titulo: t, meta = '', valor = '', valorCls = '', chip = '', icono = '', icoCls = '', flecha = true, cls = '' }) {
  const tag = href ? 'a' : data ? 'button' : 'div';
  const attr = href ? `href="${href}"` : data ? `type="button" ${data}` : '';
  return `<${tag} class="fila ${cls} ${tag === 'div' ? 'plano' : ''}" ${attr}>
    ${icono ? `<span class="fila-i ${icoCls}">${ico(icono)}</span>` : ''}
    <span class="fila-t"><b>${t}</b>${meta ? `<span class="meta">${meta}</span>` : ''}</span>
    ${chip || valor ? `<span class="fila-v">${valor ? `<span class="v tnum ${valorCls}">${valor}</span>` : ''}${chip}</span>` : ''}
    ${flecha && tag !== 'div' ? ico('der', 'fl') : ''}</${tag}>`;
}
const chip = (t, c = '') => `<span class="chip ${c}">${esc(t)}</span>`;

// ---------- the line under the header: signal, outbox, session ----------
function pintaRed() {
  const cola = salida.cola, espera = cola.filter((x) => !x.error).length, malos = cola.filter((x) => x.error).length;
  const pill = $('#sync');
  let cls = 'ok', txt = 'Al día', i = 'ok';
  if (!red.sesion) { cls = 'mal'; txt = 'Entrar'; i = 'persona'; }
  else if (malos) { cls = 'mal'; txt = `${malos} sin enviar`; i = 'alerta'; }
  else if (salida.enviando) { cls = 'va'; txt = 'Enviando'; i = 'nube'; }
  else if (espera) { cls = 'espera'; txt = `${espera} por enviar`; i = 'reloj'; }
  else if (!red.enLinea || navigator.onLine === false) { cls = 'off'; txt = 'Sin señal'; i = 'sinred'; }
  pill.className = 'sync ' + cls;
  pill.innerHTML = `${ico(i)}<span>${txt}</span>`;
  pill.setAttribute('aria-label', txt);
  const b = $('#banda');
  const sinSenal = !red.enLinea || navigator.onLine === false;
  if (!red.sesion) {
    b.hidden = false; b.className = 'banda mal';
    b.innerHTML = `<span>Tu sesión venció. Lo que cuentes se guarda en el teléfono.</span><a href="./" class="lnk">Entrar de nuevo</a>`;
  } else if (sinSenal && red.copia) {
    b.hidden = false; b.className = 'banda off';
    b.innerHTML = `<span>Sin señal · datos de ${relativo(red.copia) === 'hoy' ? 'las ' + hora(red.copia) : relativo(red.copia)} · ${espera ? `${espera} por enviar` : 'puedes seguir contando'}</span>`;
  } else if (nuevaVersion && !enFlujo) {
    b.hidden = false; b.className = 'banda info';
    b.innerHTML = `<span>Hay una versión nueva de Arqueo.</span><button class="lnk" id="actualizar">Actualizar</button>`;
    $('#actualizar').onclick = () => location.reload();
  } else b.hidden = true;
}
red.oye(pintaRed);
addEventListener('online', () => { red.enLinea = true; pintaRed(); salida.enviar(); });
addEventListener('offline', () => { red.enLinea = false; pintaRed(); aviso('Sin señal: lo que cuentes se guarda en el teléfono'); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') { salida.enviar(); if (enFlujo) despierto(true); }
});
salida.alEnviar(({ enviados, porExplicar }) => {
  aviso(enviados === 1 ? 'Se envió lo que estaba en el teléfono' : `Se enviaron ${enviados} registros del teléfono`, 'ok');
  if (porExplicar) setTimeout(() => aviso(`${porExplicar} ${porExplicar === 1 ? 'diferencia queda' : 'diferencias quedan'} por explicar`), 3800);
  E = null;
  if (!enFlujo && !dlg.open) ruta();
});
setInterval(() => { if (salida.cola.some((x) => !x.error)) salida.enviar(); }, 20000);

// A deploy while the app is open: offer to reload, never in the middle of a count.
let nuevaVersion = false;
function revisaVersion(v) {
  const vista1 = lee('version');
  if (!v) return;
  if (!vista1) recuerda('version', v);
  else if (vista1 !== v && !nuevaVersion) { nuevaVersion = true; recuerda('version', v); pintaRed(); }
}

// ---------- ready to work with no signal ----------
// When there is signal, quietly keep on the phone what the almacén needs: every open order in full, and the wines.
// Then the back corner with no signal still has the order to read and the count to do.
async function preparaSinSenal(ovs, fuerza = false) {
  if (navigator.onLine === false || navigator.connection?.saveData) return;
  // Until the service worker controls this page nothing fetched here is kept, so wait for it (first visit only).
  const sw = navigator.serviceWorker;
  if (sw && !sw.controller) { sw.addEventListener('controllerchange', () => preparaSinSenal(ovs, true), { once: true }); return; }
  const ultimo = Number(lee('preparado') || 0);
  if (!fuerza && Date.now() - ultimo < 10 * 60000) return;
  recuerda('preparado', String(Date.now()));
  try {
    await Promise.all([api('api/estado'), api('api/ovs'), api('api/skus'), api('api/movimientos')]);
    for (const o of ovs.slice(0, 25)) await api('api/ov/' + o.ov_id).catch(() => {});
    recuerda('preparado_n', String(Math.min(ovs.length, 25)));
  } catch { /* the next visit tries again */ }
}

// ---------- account sheet ----------
function hojaCuenta() {
  const cola = salida.cola;
  const prep = Number(lee('preparado') || 0);
  const rol = E.yo.admin ? 'Supervisor' : E.yo.almacen ? 'Almacén' : 'Consulta';
  hoja('Tu cuenta', `
    <div class="perfil"><span class="avatar grande">${esc(iniciales(E.yo.nombre))}</span>
      <div><b>${esc(E.yo.nombre)}</b><span class="note">${esc(E.yo.email)}</span>${chip(rol)}</div></div>
    <div class="card lista">
      ${fila({ icono: 'nube', titulo: 'Trabajar sin señal', meta: prep ? `Listo para trabajar sin señal · ${lee('preparado_n') || 0} órdenes y el catálogo, ${relativo(new Date(prep).toISOString())} ${hora(new Date(prep).toISOString())}` : 'Todavía no se guarda nada en el teléfono', data: 'data-preparar', valor: '', chip: '' })}
      ${cola.length ? cola.map((it) => fila({ icono: it.error ? 'alerta' : 'reloj', icoCls: it.error ? 'mal' : 'espera', titulo: esc(it.titulo || 'Registro'),
        meta: it.error ? `No se pudo enviar: ${esc(it.error)}` : `${esc(it.sub || '')} · guardado ${hora(it.at)}`, flecha: false,
        chip: it.error ? `<span class="acc"><button class="btn sm" data-re="${it.k}">Reintentar</button><button class="btn sm peligro" data-des="${it.k}">Descartar</button></span>` : chip('por enviar', 'ambar') })).join('') : ''}
    </div>
    ${cola.some((x) => !x.error) ? '<button class="btn pri ancho" id="enviar-ya">Enviar ahora</button>' : ''}
    <div class="card lista">
      ${fila({ icono: 'salud', titulo: 'Salud del inventario', href: '#salud' })}
      ${fila({ icono: 'plan', titulo: 'Plan de inventario', href: '#plan' })}
      ${fila({ icono: 'guia', titulo: 'Buenas prácticas', href: '#guia' })}
      ${E.yo.admin ? fila({ icono: 'conteos', titulo: 'Historial de conteos', href: '#conteos' }) : ''}
    </div>
    <p class="note centro">Arqueo · ${esc(E.almacen)}${E.version ? ' · v' + esc(String(E.version).slice(0, 8)) : ''}<br>
      <a href="https://apps.dosbuhos.com/">Ir al Hub de Dos Búhos</a></p>`);
  $$('#dlg a[href^="#"]').forEach((a) => a.addEventListener('click', () => dlg.close()));
  $('[data-preparar]').onclick = async () => {
    const b = $('[data-preparar] .meta'); b.textContent = 'Guardando en el teléfono…';
    try { const { ovs } = await api('api/ovs'); await preparaSinSenal(ovs, true); aviso('Listo para trabajar sin señal', 'ok'); hojaCuenta(); }
    catch (e) { b.textContent = e.message; }
  };
  if ($('#enviar-ya')) $('#enviar-ya').onclick = () => { salida.enviar(); dlg.close(); };
  $$('[data-re]').forEach((b) => b.onclick = () => { salida.reintenta(Number(b.dataset.re)); dlg.close(); });
  $$('[data-des]').forEach((b) => b.onclick = () => {
    if (!confirmaDescartar(b)) return;
    salida.descarta(Number(b.dataset.des)); hojaCuenta();
  });
}
// Discarding a count throws away someone's work: the button asks twice, in place, without a browser dialog.
function confirmaDescartar(b) {
  if (b.dataset.seguro) return true;
  b.dataset.seguro = '1'; b.textContent = '¿Seguro?';
  setTimeout(() => { if (b.isConnected) { delete b.dataset.seguro; b.textContent = 'Descartar'; } }, 3000);
  return false;
}

// ---------- inventory health ----------
const nivelSalud = (s) => (s >= 85 ? 'verde' : s >= 55 ? 'ambar' : 'rojo');
const barra = (etiqueta, pct, detalle) => `<div class="barra">
    <div class="bl"><span>${esc(etiqueta)}</span><b class="tnum">${pct === null ? '—' : pct + '%'}</b></div>
    <div class="bt"><i class="${nivelSalud(pct ?? 0)}" style="width:${Math.max(2, pct ?? 0)}%"></i></div>
    ${detalle ? `<span class="note">${esc(detalle)}</span>` : ''}</div>`;
const palabraSalud = (s) => (s.score >= 85 ? 'Al día' : s.score >= 55 ? 'Aceptable' : s.frescos === 0 ? 'Sin empezar' : 'Atrasado');
const aro = (s, cls = '') => `<div class="aro ${nivelSalud(s.score)} ${cls}" style="--p:${s.score}"><b class="tnum">${s.score}</b></div>`;

async function vSalud() {
  titulo('Salud del inventario', E.almacen);
  cargando();
  const s = await api('api/salud');
  main.innerHTML = `
    <div class="card salud">
      <div class="marcador">${aro(s)}<div><b>${palabraSalud(s)}</b><p class="note">${s.frescos} de ${s.skus} vinos contados en los últimos ${s.dias} días${s.nunca ? ` · ${s.nunca} nunca contados` : ''}</p></div></div>
      <div class="barras">
        ${barra('Botellas al día', s.cobertura_botellas, `${n(s.botellas)} botellas en el almacén`)}
        ${barra('Vinos al día', s.cobertura, `${s.skus - s.frescos} pendientes`)}
        ${barra('Conteos exactos', s.exactitud, s.conteos_90d ? `${s.conteos_90d} conteos en 90 días` : 'todavía sin conteos que calificar')}
      </div>
    </div>
    ${s.nunca ? grupo(`Nunca contados · ${s.nunca}`, s.nunca_top.map((x) => fila({ titulo: esc(x), flecha: false })).join('')
      + (s.nunca > s.nunca_top.length ? `<div class="fila plano mas-de"><span class="note">y ${s.nunca - s.nunca_top.length} más</span></div>` : '')) : ''}
    ${s.viejos.length ? grupo('Los más atrasados', s.viejos.map((v) => fila({ titulo: esc(v.nombre), meta: `hace ${v.dias} días`, valor: n(v.saldo) + ' bot', flecha: false })).join('')) : ''}
    <div class="card explica"><h3>Cómo se calcula</h3>
      <p class="note">Pesa sobre todo las botellas: que falte por contar un vino con 6,000 botellas importa más que uno con 20.
      Botellas al día 45%, vinos al día 30%, conteos exactos 25%. Un vino está al día si se contó en los últimos ${s.dias} días.</p></div>`;
}

// ---------- Buenas prácticas ----------
// Each point can be ticked: it belongs to whoever reads it, not a report for anyone — it lives on the phone.
const hechoKey = (f, i) => `guia.${f}.${i}`;
const estaHecho = (f, i) => lee(hechoKey(f, i)) === '1';

function vGuia() {
  titulo('Buenas prácticas', 'Cómo debería verse el almacén');
  const avance = (f) => f.puntos.filter((_, i) => estaHecho(f.n, i)).length;
  main.innerHTML = `
    <div class="card reglas">
      <h3>Las tres que no se rompen</h3>
      <ol class="pasos">${REGLAS.map((r) => `<li><b>${esc(r.t)}.</b> ${esc(r.d)}</li>`).join('')}</ol>
    </div>
    <p class="note centro">Lo demás se hace por fases, una por quincena, sin parar el trabajo. Va con el <a href="#plan">plan de 8 semanas</a>.</p>
    ${FASES.map((f) => `<section class="card fase ${f.color}">
      <button class="cab" data-f="${f.n}" aria-expanded="false">
        <span class="num">${f.n}</span>
        <span class="tit"><b>${esc(f.titulo)}</b><span class="note">${esc(f.semanas)} · <span class="js-av">${avance(f)} de ${f.puntos.length}</span></span></span>
        ${ico('der', 'flecha')}
      </button>
      <div class="cuerpo-fase" hidden>
        <p class="note intro-fase">${esc(f.intro)}</p>
        ${f.puntos.map((pt, i) => `<label class="punto ${estaHecho(f.n, i) ? 'listo' : ''}">
          <input type="checkbox" data-f="${f.n}" data-i="${i}" ${estaHecho(f.n, i) ? 'checked' : ''}>
          <span><b>${esc(pt.t)}</b><span class="d">${esc(pt.d)}</span>
            <span class="okc">Se ve bien cuando: ${esc(pt.ok)}</span></span>
        </label>`).join('')}
      </div>
    </section>`).join('')}
    <div class="card">
      <h3>Hojas para las tarimas</h3>
      <p class="note">Una hoja por vino, con el nombre ya puesto. Se pega en la tarima y las cajas se escriben con plumón grueso.</p>
      <button class="btn ancho sep" id="imprimir">${ico('imprimir')} Imprimir hojas de tarima</button>
    </div>`;
  $$('.cab').forEach((b) => b.onclick = () => {
    const c = b.nextElementSibling, abierto = !c.hidden;
    c.hidden = abierto; b.setAttribute('aria-expanded', String(!abierto));
    b.closest('.fase').classList.toggle('abierta', !abierto);
  });
  $$('.punto input').forEach((c) => c.onchange = () => {
    recuerda(hechoKey(c.dataset.f, c.dataset.i), c.checked ? '1' : '0');
    c.closest('.punto').classList.toggle('listo', c.checked);
    const f = FASES.find((x) => String(x.n) === c.dataset.f);
    $(`.cab[data-f="${c.dataset.f}"] .js-av`).textContent = `${avance(f)} de ${f.puntos.length}`;
  });
  $('#imprimir').onclick = () => hojasDeTarima();
}

// One sheet per wine, big enough to read from the aisle, with the fields filled in by hand on the pallet.
async function hojasDeTarima() {
  const { skus } = await api('api/skus');
  const vivos = skus.filter((s) => s.activo);
  const w = open('', '_blank');
  if (!w) return aviso('Permite las ventanas emergentes para imprimir');
  w.document.write(`<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><title>Hojas de tarima</title>
    <style>
      @page { size: letter; margin: 10mm; }
      body { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; margin: 0; }
      .h { page-break-after: always; border: 3px solid #000; border-radius: 10px; padding: 14mm 10mm; height: 257mm; box-sizing: border-box; display: flex; flex-direction: column; }
      .h:last-child { page-break-after: auto; }
      .vino { font-size: 30pt; font-weight: 800; line-height: 1.1; }
      .sku { font-size: 13pt; color: #555; margin-top: 4mm; letter-spacing: .04em; }
      .campos { margin-top: auto; display: grid; gap: 8mm; }
      .c { display: flex; align-items: flex-end; gap: 6mm; }
      .c span { font-size: 15pt; font-weight: 700; width: 46mm; }
      .c i { flex: 1; border-bottom: 3px solid #000; height: 22mm; }
      .pie { margin-top: 8mm; font-size: 11pt; color: #555; display: flex; justify-content: space-between; }
    </style></head><body>
    ${vivos.map((s) => `<div class="h">
      <div class="vino">${esc(s.nombre)}</div>
      <div class="sku">${esc(s.sku || '')} · caja de ${s.botellas_caja} botellas</div>
      <div class="campos">
        <div class="c"><span>CAJAS</span><i></i></div>
        <div class="c"><span>SUELTAS</span><i></i></div>
        <div class="c"><span>FECHA</span><i></i></div>
      </div>
      <div class="pie"><span>Arqueo · Almacén 1</span><span>Corrige el número cada vez que saques de esta tarima</span></div>
    </div>`).join('')}
    </body></html>`);
  w.document.close();
  setTimeout(() => w.print(), 400);
}

// ---------- Salieron sin conteo ----------
async function vOmisiones() {
  titulo('Salieron sin conteo', E.almacen);
  cargando();
  const { casos } = await api('api/sin-conteo');
  main.innerHTML = `
    <div class="card ${casos.length ? 'alerta-card' : ''}">
      <p class="note">Órdenes con factura, así que el vino ya salió, pero sin conteo en Arqueo. Si alguien cuenta ese vino después, el caso se cierra solo esa noche.</p>
    </div>
    ${casos.length ? grupo(`${casos.length} ${casos.length === 1 ? 'orden' : 'órdenes'}`, casos.map((c) => `<div class="fila plano col">
      <span class="fila-t"><b>${esc(c.cliente || c.ov)}</b><span class="meta">${esc(c.ov)} · factura ${esc(c.factura)} · ${corta(c.factura_at)}${c.vendedor ? ' · ' + esc(c.vendedor) : ''}</span></span>
      <span class="acc"><button class="btn sm" data-ok="${esc(c.ov)}">Ya se contó</button><button class="btn sm" data-na="${esc(c.ov)}">No sale de aquí</button></span>
    </div>`).join('')) : vacio('Nadie se saltó el conteo', 'Cada orden facturada tiene su conteo.')}`;
  const cerrar = async (ov, estado, nota) => {
    try { await api('api/sin-conteo/cerrar', { ov, estado, nota }); aviso('Listo', 'ok'); E = null; vOmisiones(); }
    catch (e) { aviso(e.message, 'mal'); }
  };
  $$('[data-ok]').forEach((b) => b.onclick = () => cerrar(b.dataset.ok, 'resuelta', 'revisado a mano'));
  $$('[data-na]').forEach((b) => b.onclick = () => cerrar(b.dataset.na, 'no_aplica', 'no sale del Almacén 1'));
}

// ---------- El plan ----------
async function vPlan() {
  titulo('Plan de inventario', E.almacen);
  cargando();
  const p = await api('api/plan');
  const pct = p.total ? Math.round((p.hechos / p.total) * 100) : 0;
  main.innerHTML = `
    <div class="card plan">
      <div class="head"><h2>${p.hechos} de ${p.total} vinos contados</h2>${chip(p.al_corriente ? 'al corriente' : `faltan ${p.meta_vencida - p.hechos}`, p.al_corriente ? 'verde' : 'ambar')}</div>
      <div class="bt grande"><i class="${p.al_corriente ? 'verde' : 'ambar'}" style="width:${Math.max(2, pct)}%"></i>
        <u style="left:${Math.min(99, Math.round((p.meta_hoy / Math.max(1, p.total)) * 100))}%"></u></div>
      <p class="note">Meta de la semana ${p.semana_actual}: ${p.meta_hoy} vinos. La línea marca la meta.</p>
      <div class="kpis dos">
        <div class="kpi"><b class="tnum">${p.faltan}</b><span>vinos por contar</span></div>
        <div class="kpi"><b class="tnum">${n(p.botellas_sin_contar)}</b><span>botellas sin verificar</span></div>
      </div>
      <p class="note cierre">Termina el <b>${corta(p.fin)}</b>${p.proyeccion ? ` · al ritmo de ahora, ${corta(p.proyeccion)}` : ''}</p>
    </div>
    ${p.esta_semana.length ? grupo(`Esta semana · ${p.esta_semana.length}`, p.esta_semana.map((s) => fila({ data: `data-contar="${esc(s.item_id)}"`,
        titulo: esc(s.nombre), meta: `${n(s.botellas)} botellas en Zoho`, valor: 'Contar', valorCls: 'acento' })).join(''))
      + '<p class="note pie-grupo">Los que no se mueven solos. Los que se venden se van contando con cada surtido.</p>'
      : vacio('Nada pendiente esta semana', 'Todos los vinos ya tienen su primer conteo.')}
    <section class="grupo"><div class="sec"><h3>Las ${p.semanas} semanas</h3></div>
      <div class="card"><ol class="semanas">${p.metas.map((m) => `<li class="${m.estado.replace(' ', '-')}">
        <span class="s">S${m.semana}</span><span class="f">${corta(m.desde)} – ${corta(m.hasta)}</span>
        <span class="m tnum">${m.meta}</span><span class="e">${m.estado}</span></li>`).join('')}</ol></div>
      <p class="note pie-grupo">La meta es acumulada: al cerrar cada semana deberían estar contados esos vinos en total.</p></section>
    ${E.yo.admin ? '<button class="btn ancho" id="cfg-plan">Ajustar el plan</button>' : ''}`;
  $$('[data-contar]').forEach((b) => b.onclick = async () => {
    const { skus } = await api('api/skus');
    const s = skus.find((x) => x.item_id === b.dataset.contar);
    if (s) contarSuelto(s);
  });
  if ($('#cfg-plan')) $('#cfg-plan').onclick = () => hojaPlan(p);
}

function hojaPlan(p) {
  hoja('Ajustar el plan', `
    <label>Empieza el <input type="date" id="pi" value="${esc(p.inicio)}"></label>
    <label>Semanas <input type="number" inputmode="numeric" min="2" max="26" id="ps" value="${p.semanas}"></label>
    <p class="note">Con ${p.total} vinos y ${p.semanas} semanas salen unos ${p.por_semana} por semana de los que no se mueven.</p>
    <button class="btn pri ancho" id="pg">Guardar</button>`);
  $('#pg').onclick = async () => {
    try {
      await api('api/cfg', { clave: 'plan_inicio', valor: $('#pi').value });
      await api('api/cfg', { clave: 'plan_semanas', valor: $('#ps').value });
      dlg.close(); E = null; ruta();
    } catch (e) { aviso(e.message, 'mal'); }
  };
}

// ---------- Inicio: what to pick ----------
async function vSurtir() {
  titulo('Arqueo', E.almacen);
  cargando();
  let ovs = [], fallo = '';
  try { ({ ovs } = await api('api/ovs')); } catch (e) { fallo = e.message; }
  const bienvenida = E.salud.frescos === 0 && !lee('visto');
  const nombre = (E.yo.nombre || '').split(' ')[0];
  const r = E.resumen;
  const enCola = (id) => salida.porOv(id);
  const buscaVisible = ovs.length > 6;
  main.innerHTML = `
    <div class="saludo"><h2>Hola${nombre ? ', ' + esc(nombre) : ''}</h2><p class="note">${mayuscula(fechaLarga(E.hoy))}</p></div>
    ${bienvenida ? `<div class="card intro">
      <div class="head"><h2>Cómo funciona</h2><button class="lnk toque" id="ok-intro">Entendido</button></div>
      <ol class="pasos">
        <li>Abre la orden que vas a surtir y saca las botellas.</li>
        <li>Cuenta <b>todo</b> lo que queda de cada vino que tocaste y captúralo.</li>
        <li>Firma y listo. La primera vez que se cuenta un vino, ese número queda como su saldo inicial.</li>
      </ol>
      <p class="note sep">Funciona sin señal: lo que cuentes se guarda en el teléfono y se envía solo.</p></div>` : ''}
    ${r.por_explicar ? `<a class="aviso-fila mal" href="#explicar">${ico('alerta')}<span><b>${r.por_explicar} ${r.por_explicar === 1 ? 'diferencia' : 'diferencias'} por explicar</b>
      <span class="note">Conteos que llegaron sin señal y no cuadraron</span></span>${ico('der', 'fl')}</a>` : ''}
    ${E.yo.admin && r.sin_conteo ? `<a class="aviso-fila mal" href="#omisiones">${ico('alerta')}<span><b>${r.sin_conteo} ${r.sin_conteo === 1 ? 'orden salió' : 'órdenes salieron'} sin conteo</b>
      <span class="note">Ya tienen factura y nadie capturó el conteo</span></span>${ico('der', 'fl')}</a>` : ''}
    <a class="card resumen" href="#salud">
      ${aro(E.salud)}
      <span class="r-t"><b>${palabraSalud(E.salud)}</b><span class="note">Salud del inventario · ${E.salud.frescos} de ${E.salud.skus} vinos al día</span></span>
      ${ico('der', 'fl')}
    </a>
    <div class="kpis tres">
      <div class="kpi"><b class="tnum">${ovs.length}</b><span>por surtir</span></div>
      <div class="kpi"><b class="tnum">${r.surtidos_hoy}</b><span>surtidas hoy</span></div>
      <a class="kpi" href="#plan"><b class="tnum">${E.salud.nunca}</b><span>sin primer conteo</span></a>
    </div>
    <section class="grupo">
      <div class="sec"><h3>Órdenes por surtir</h3>${chip(String(ovs.length))}</div>
      ${buscaVisible ? `<label class="busca">${ico('busca')}<input id="busca-ov" type="search" placeholder="Cliente u orden" autocomplete="off" aria-label="Buscar orden"></label>` : ''}
      <div class="card lista" id="ovs">${fallo ? `<div class="fila plano"><span class="fila-t"><b>No se pudieron leer las órdenes</b><span class="meta">${esc(fallo)}</span></span></div>`
        : ovs.length ? ovs.map((o) => filaOv(o, enCola(o.ov_id))).join('') : `<div class="vacio chico">${ico('ok')}<b>Nada por surtir</b><span>No hay órdenes abiertas en Zoho para este almacén.</span></div>`}</div>
    </section>
    <section class="grupo"><div class="sec"><h3>Inventario</h3></div><div class="card lista">
      ${fila({ icono: 'plan', titulo: 'Plan de inventario', meta: E.salud.nunca ? `${E.salud.nunca === 1 ? 'Falta 1 vino' : `Faltan ${E.salud.nunca} vinos`} por contar por primera vez` : 'Todos los vinos tienen su primer conteo', href: '#plan' })}
      ${fila({ icono: 'guia', titulo: 'Buenas prácticas', meta: 'Cómo debería verse el almacén, por fases', href: '#guia' })}
      ${fila({ icono: 'vinos', titulo: 'Contar un vino sin orden', meta: 'Rotación o revisión de un vino', href: '#vinos' })}
    </div></section>`;
  const enlaza = () => $$('[data-ov]').forEach((b) => b.onclick = () => {
    if (enCola(b.dataset.ov)) return aviso('Esta orden ya está contada; se envía cuando haya señal');
    location.hash = '#ov/' + b.dataset.ov;
  });
  enlaza();
  if ($('#busca-ov')) $('#busca-ov').oninput = (e) => {
    const t = e.target.value.trim().toLowerCase();
    const f = ovs.filter((o) => !t || `${o.cliente} ${o.ov} ${o.referencia || ''}`.toLowerCase().includes(t));
    $('#ovs').innerHTML = f.length ? f.map((o) => filaOv(o, enCola(o.ov_id))).join('') : `<div class="fila plano"><span class="note">Ninguna orden coincide</span></div>`;
    enlaza();
  };
  if ($('#ok-intro')) $('#ok-intro').onclick = () => { recuerda('visto', '1'); $('.intro').remove(); };
  if (ovs.length && red.enLinea) preparaSinSenal(ovs);
}

function filaOv(o, cola) {
  const b = borrador.leer(o.ov_id);
  const estado = cola ? chip('por enviar', 'ambar') : b ? chip('empezada', 'azul') : '';
  return fila({ data: `data-ov="${esc(o.ov_id)}"`, titulo: esc(o.cliente),
    meta: `${esc(o.ov)} · ${relativo(o.fecha)}${o.entrega ? ' · ' + esc(o.entrega) : ''}`,
    valor: `${n(o.botellas)} <small>bot</small>`, chip: estado, cls: cola ? 'apagada' : '' });
}

// ---------- One order ----------
let OV = null;     // { id, o, paso, resp, suelto }
const ESTADO_OV = { confirmed: 'Confirmada', partially_shipped: 'Surtida en parte', approved: 'Aprobada', overdue: 'Vencida', draft: 'Borrador' };

async function vOv(id) {
  titulo('Orden de venta', '');
  cargando();
  const o = await api('api/ov/' + id);
  const guardado = borrador.leer(id);
  OV = { id, o, paso: -1, resp: guardado?.resp || {}, tomado_at: guardado?.tomado_at || '' };
  // Walk the almacén once: wines in the order they sit, by position.
  o.lineas.sort((a, b) => (a.otro_almacen - b.otro_almacen) || String(a.posicion || 'ZZZ').localeCompare(String(b.posicion || 'ZZZ')) || a.nombre.localeCompare(b.nombre));
  titulo(o.ov || 'Orden', o.cliente);
  pintaOrden();
}

function pintaOrden() {
  flujo(false);
  const o = OV.o, hechos = contables().filter((l) => OV.resp[l.item_id]?.contado != null).length;
  const cuenta = o.lineas.filter((l) => !l.otro_almacen);
  const cola = salida.porOv(OV.id);
  main.innerHTML = `
    <div class="card orden">
      <div class="orden-cab"><div><p class="note tnum">${esc(o.ov)}</p><h2>${esc(o.cliente)}</h2></div>${chip(ESTADO_OV[o.estado] || o.estado || '')}</div>
      <dl class="datos">
        <div><dt>Fecha</dt><dd>${corta(o.fecha)} · ${relativo(o.fecha)}</dd></div>
        <div><dt>Botellas</dt><dd class="tnum">${n(o.total_botellas)}</dd></div>
        ${o.vendedor ? `<div><dt>Vendedor</dt><dd>${esc(o.vendedor)}</dd></div>` : ''}
        ${o.entrega ? `<div><dt>Entrega</dt><dd>${esc(o.entrega)}</dd></div>` : ''}
        ${o.referencia ? `<div><dt>Referencia</dt><dd>${esc(o.referencia)}</dd></div>` : ''}
        ${o.facturas?.length ? `<div><dt>Factura</dt><dd>${o.facturas.map((f) => esc(f.numero)).join(', ')}</dd></div>` : ''}
      </dl>
      ${o.notas ? `<p class="nota-ov">${esc(o.notas)}</p>` : ''}
      ${o.envio ? `<p class="note envio">Envío a ${esc(o.envio)}</p>` : ''}
    </div>
    ${cuenta.some((l) => l.sin_sku) ? `<div class="aviso-fila ambar">${ico('alerta')}<span><b>Hay vinos que no están en el catálogo</b><span class="note">Un supervisor debe sincronizar con Zoho desde Vinos antes de surtir.</span></span></div>` : ''}
    ${grupo('Vinos de la orden', o.lineas.map((l) => {
      const r = OV.resp[l.item_id];
      return fila({ titulo: esc(l.nombre), flecha: false, cls: l.otro_almacen ? 'apagada' : '',
        meta: l.otro_almacen ? 'Sale de otro almacén' : l.sin_sku ? '<span class="rojo">No está en el catálogo</span>'
          : [l.posicion ? `<span class="pos">${esc(l.posicion)}</span>` : '', l.primero ? 'primer conteo' : '', r?.contado != null ? `<span class="verde">${ico('ok')} contado</span>` : ''].filter(Boolean).join(' · '),
        valor: `${n(l.pedido)} <small>bot</small>` });
    }).join(''), `<span class="note">en el orden del pasillo</span>`)}
    ${cola ? `<div class="aviso-fila ambar">${ico('reloj')}<span><b>Esta orden ya está contada</b><span class="note">Está guardada en el teléfono y se envía sola cuando haya señal.</span></span></div>` : ''}
    ${cola ? '' : contables().length ? `<div class="barra-accion sobre-tabs">
        <button class="btn pri grande" id="empezar">${hechos ? `Seguir surtiendo · ${hechos} de ${contables().length}` : 'Empezar a surtir'}</button>
        <p class="note centro">${plural(contables().length, 'vino', 'vinos')} que contar · funciona sin señal</p></div>`
      : cuenta.length ? '' : vacio('Nada que surtir aquí', 'Ninguna línea de esta orden sale de este almacén.')}`;
  document.body.classList.toggle('con-barra', !!$('#empezar'));
  if ($('#empezar')) $('#empezar').onclick = () => {
    OV.paso = Math.min(hechos, contables().length - 1);
    if (!OV.tomado_at) OV.tomado_at = new Date().toISOString();
    pintaPaso();
  };
}

// ---------- The count wizard: one wine per screen ----------
const contables = () => OV.o.lineas.filter((l) => !l.otro_almacen && !l.sin_sku);

function pintaPaso() {
  document.body.classList.remove('con-barra');
  const ls = contables(), i = OV.paso, l = ls[i];
  if (!l) return pintaConfirmar();
  flujo(true);
  const suelto = !!OV.suelto;
  const r = OV.resp[l.item_id] || { surtido: suelto ? 0 : l.pedido, tarimas: 0, cajas: 0, sueltas: 0, caja: l.botellas_caja, tarima: l.cajas_tarima };
  r.caja = Number(r.caja ?? l.botellas_caja) || 12; r.tarima = Number(r.tarima ?? l.cajas_tarima) || 0;
  titulo(suelto ? 'Contar' : `Vino ${i + 1} de ${ls.length}`, suelto ? 'Sin orden de venta' : `${OV.o.ov} · ${OV.o.cliente}`);
  const conTarima = r.tarima > 0;
  main.innerHTML = `
    ${suelto ? '' : `<div class="pasos-barra" aria-hidden="true">${ls.map((_, k) => `<i class="${k < i ? 'h' : k === i ? 'a' : ''}"></i>`).join('')}</div>`}
    <div class="paso">
      <h2 class="vino">${esc(l.nombre)}</h2>
      <div class="chips">${l.posicion ? `<span class="chip pos">${esc(l.posicion)}</span>` : '<span class="chip">sin posición</span>'}
        ${l.primero ? chip('primer conteo', 'ambar') : ''}${l.sku ? `<span class="chip mono">${esc(l.sku)}</span>` : ''}</div>

      ${suelto ? '' : `<section class="bloque saca">
        <div class="bloque-t"><span class="n-paso">1</span><div><h3>¿Cuántas botellas sacaste?</h3><p class="note">La orden pide ${n(l.pedido)}</p></div></div>
        ${stepper('surtido', r.surtido)}
      </section>`}

      <section class="bloque">
        <div class="bloque-t">${suelto ? '' : '<span class="n-paso">2</span>'}<div><h3>${suelto ? 'Cuenta todo lo que hay de este vino' : 'Ahora cuenta todo lo que queda'}</h3>
          <p class="note">Todas las posiciones de este vino, no solo la tarima que abriste.</p></div></div>
        <div class="cuenta">
          ${conTarima ? campo('tarimas', 'Tarimas completas', `de ${r.tarima} cajas`, r.tarimas) : ''}
          ${campo('cajas', 'Cajas cerradas', `de ${r.caja} botellas`, r.cajas)}
          ${campo('sueltas', 'Botellas sueltas', '', r.sueltas)}
        </div>
        <div class="extras">
          <button class="lnk toque" id="medidas">${ico('caja')} Caja de ${r.caja}${conTarima ? ` · tarima de ${r.tarima}` : ''} · cambiar</button>
          <button class="lnk toque" id="cero">No queda ninguna botella</button>
        </div>
      </section>
      ${l.primero ? '<p class="note primero">Es la primera vez que se cuenta este vino: este número queda como su saldo inicial y no se compara contra nada.</p>' : ''}
    </div>
    <div class="barra-accion">
      <div class="suma"><span>Total contado</span><b class="js-total tnum">0 bot</b></div>
      <div class="botones">
        ${i > 0 ? '<button class="btn" id="atras2">Anterior</button>' : suelto ? '<button class="btn" id="cancelar">Cancelar</button>' : '<button class="btn" id="cancelar">Orden</button>'}
        <button class="btn pri" id="siguiente" disabled>${suelto ? 'Guardar conteo' : i + 1 < ls.length ? 'Siguiente vino' : 'Revisar y firmar'}</button>
      </div>
      <p class="note centro js-pista">Captura el conteo para seguir</p>
    </div>`;
  const v = (k) => Math.max(0, Math.trunc(Number($(`[data-k="${k}"] input`)?.value || 0)));
  const total = () => (conTarima ? v('tarimas') * r.tarima * r.caja : 0) + v('cajas') * r.caja + v('sueltas');
  // Nothing advances until the wine has actually been counted. A blank screen tapped through would record zero
  // and wipe that wine's balance, which is worse than no app at all — hence the explicit "no queda ninguna".
  let tocado = r.contado != null;
  const refresca = () => {
    $('.js-total').textContent = n(total()) + ' bot';
    $('#siguiente').disabled = !tocado;
    $('.js-pista').hidden = tocado;
  };
  // Listeners live on this screen's own elements: they go away with it (the old main-level one piled up per wine).
  $('.cuenta', main).addEventListener('input', () => { tocado = true; refresca(); guarda(false); });
  $('[data-k="surtido"] input')?.addEventListener('input', () => guarda(false));
  $$('.step').forEach((s) => {
    const inp = $('input', s);
    $$('button', s).forEach((b) => b.onclick = () => {
      inp.value = Math.max(0, (Math.trunc(Number(inp.value) || 0)) + Number(b.dataset.d));
      toque();
      if (s.dataset.k !== 'surtido') tocado = true;
      refresca(); guarda(false);
    });
    inp.addEventListener('focus', () => inp.select());
  });
  refresca();
  // Saved on every change, so a dropped phone or a closed tab loses nothing.
  function guarda(final = true) {
    if (!final && !tocado) { if (!suelto) borrador.guarda(OV.id, { resp: OV.resp, tomado_at: OV.tomado_at }); return; }
    OV.resp[l.item_id] = { ...r, surtido: suelto ? 0 : v('surtido'), tarimas: conTarima ? v('tarimas') : 0, cajas: v('cajas'), sueltas: v('sueltas'),
      contado: total(), nombre: l.nombre, pedido: l.pedido, primero: l.primero };
    if (!suelto) borrador.guarda(OV.id, { resp: OV.resp, tomado_at: OV.tomado_at });
  }
  $('#siguiente').onclick = () => {
    if (!suelto && v('surtido') > l.pedido && !$('#siguiente').dataset.ok) {
      $('#siguiente').dataset.ok = '1';
      return aviso(`Sacaste más de lo que pide la orden (${n(l.pedido)}). Toca otra vez si es correcto.`);
    }
    guarda();
    if (suelto) return guardaSuelto(l);
    OV.paso++; pintaPaso(); scrollTo(0, 0);
  };
  if ($('#atras2')) $('#atras2').onclick = () => { guarda(false); OV.paso--; pintaPaso(); scrollTo(0, 0); };
  if ($('#cancelar')) $('#cancelar').onclick = () => { guarda(false); if (suelto) { flujo(false); history.back(); } else pintaOrden(); };
  $('#medidas').onclick = () => medidas(l, r, () => { guarda(false); pintaPaso(); });
  $('#cero').onclick = () => { $$('.cuenta input', main).forEach((x) => (x.value = 0)); tocado = true; refresca(); guarda(false); };
}

const stepper = (k, valor) => `<div class="step" data-k="${k}">
    <button type="button" data-d="-1" aria-label="Quitar uno">−</button>
    <input type="number" inputmode="numeric" pattern="[0-9]*" min="0" value="${Number(valor) || 0}" aria-label="${k}">
    <button type="button" data-d="1" aria-label="Agregar uno">+</button>
  </div>`;
const campo = (k, etiqueta, unidad, valor) => `<div class="campo"><div class="campo-t"><span>${etiqueta}</span>${unidad ? `<i>${unidad}</i>` : ''}</div>${stepper(k, valor)}</div>`;

// Case and pallet size, set where it is noticed: in front of the wine, mid-count. Offline it applies to this count only.
function medidas(l, r, listo) {
  hoja('Medidas', `
    <p class="note">${esc(l.nombre)}</p>
    <label>Botellas por caja <input type="number" inputmode="numeric" min="1" id="mc" value="${r.caja}"></label>
    <label>Cajas por tarima completa <input type="number" inputmode="numeric" min="0" id="mt" value="${r.tarima}"></label>
    <p class="note">0 = este vino no se guarda en tarimas completas.</p>
    <button class="btn pri ancho" id="mg">Guardar</button>`);
  $('#mg').onclick = async () => {
    const caja = Math.max(1, Math.trunc(Number($('#mc').value) || 12)), tarima = Math.max(0, Math.trunc(Number($('#mt').value) || 0));
    r.caja = caja; r.tarima = tarima; l.botellas_caja = caja; l.cajas_tarima = tarima;
    if (OV.resp[l.item_id]) Object.assign(OV.resp[l.item_id], { caja, tarima });
    dlg.close(); listo();
    try { await api('api/sku', { item_id: l.item_id, botellas_caja: caja, cajas_tarima: tarima, posicion_id: l.posicion_id ?? null }); }
    catch { aviso('Sin señal: la medida vale para este conteo; cámbiala en Vinos cuando haya señal'); }
  };
}

// ---------- Confirm and sign ----------
function pintaConfirmar(faltan) {
  flujo(true);
  const ls = contables();
  titulo('Revisar y firmar', `${OV.o.ov} · ${OV.o.cliente}`);
  const filas = ls.map((l) => ({ l, r: OV.resp[l.item_id] })).filter((x) => x.r);
  const malas = (faltan || []).filter((f) => f.falta);
  const sinSenal = navigator.onLine === false || !red.enLinea;
  const totalSale = filas.reduce((a, x) => a + (x.r.surtido || 0), 0);
  main.innerHTML = `
    <div class="pasos-barra" aria-hidden="true">${ls.map(() => '<i class="h"></i>').join('')}</div>
    ${malas.length ? `<div class="aviso-fila ambar">${ico('alerta')}<span><b>${malas.length === 1 ? 'Un vino no cuadra' : `${malas.length} vinos no cuadran`} contra el saldo</b>
      <span class="note">Dinos qué pasó. Tu conteo queda como la verdad.</span></span></div>
      ${malas.map((f) => `<div class="card dif" data-m="${esc(f.item_id)}">
        <div class="head"><h2>${esc(f.nombre)}</h2><span class="chip ${f.nivel}">${f.variacion > 0 ? '+' : ''}${n(f.variacion)} bot</span></div>
        <div class="comp"><div><span class="note">Contaste</span><b class="tnum">${n(f.contado)}</b></div><div><span class="note">El sistema esperaba</span><b class="tnum">${n(f.esperado)}</b></div></div>
        <label>¿Qué pasó? <select class="js-motivo"><option value="">Elige un motivo</option>${E.motivos.map((m) => `<option>${esc(m)}</option>`).join('')}</select></label>
        ${f.nivel === 'rojo' ? `<label class="foto-campo">${ico('foto')}<span>Foto de la tarima <i>obligatoria por el tamaño de la diferencia</i></span><input type="file" accept="image/*" capture="environment" class="js-foto"></label>` : ''}
        <label>Nota <span class="opc">opcional</span> <textarea class="js-nota" rows="2"></textarea></label>
      </div>`).join('')}`
    : `${grupo('Esto se va a guardar', filas.map(({ l, r }) => fila({ titulo: esc(l.nombre), flecha: false,
        meta: [r.tarimas ? plural(r.tarimas, 'tarima', 'tarimas') : '', plural(r.cajas, 'caja', 'cajas'), plural(r.sueltas, 'suelta', 'sueltas')].filter(Boolean).join(' · '),
        valor: `<span class="sale">−${n(r.surtido)}</span> <span class="queda">${n(r.contado)}</span>` })).join(''),
        `<span class="note leyenda"><span class="sale">sale</span> <span class="queda">queda</span></span>`)}
      <label class="check card"><input type="checkbox" id="parcial"><span><b>No pude surtir la orden completa</b><span class="note">Salen ${n(totalSale)} de ${n(OV.o.total_botellas)} botellas</span></span></label>
      <div class="card firma">
        <span class="avatar">${esc(iniciales(E.yo.nombre))}</span>
        <div><span class="note">Al firmar, el conteo queda a nombre de</span><b>${esc(E.yo.nombre)}</b><span class="note">${fechaLarga(hoyISO())} · ${hora(new Date().toISOString())}</span></div>
      </div>
      ${sinSenal ? `<div class="aviso-fila off">${ico('sinred')}<span><b>Sin señal</b><span class="note">Se guarda en el teléfono y se envía solo cuando vuelva la señal.</span></span></div>` : ''}`}
    <div class="barra-accion">
      <div class="botones">
        <button class="btn" id="atras3">Volver</button>
        <button class="btn pri" id="cerrar">${malas.length ? 'Guardar conteo' : sinSenal ? 'Firmar y guardar' : 'Firmar y cerrar'}</button>
      </div>
    </div>`;
  $('#atras3').onclick = () => { OV.paso = ls.length - 1; pintaPaso(); };
  $('#cerrar').onclick = () => enviar(malas.length ? 'motivos' : 'normal');
}

async function enviar(modo) {
  const b = $('#cerrar');
  const texto = b.textContent;
  b.disabled = true; b.textContent = 'Guardando…';
  try {
    const extra = {}, fotos = {};
    if (modo === 'motivos') {
      for (const c of $$('[data-m]')) {
        const motivo = $('.js-motivo', c).value;
        if (!motivo) { $('.js-motivo', c).focus(); throw new Error('Falta el motivo de ' + $('h2', c).textContent); }
        const f = $('.js-foto', c)?.files?.[0];
        if ($('.js-foto', c) && !f) throw new Error('Falta la foto de ' + $('h2', c).textContent);
        if (f) fotos[c.dataset.m] = await achica(f);
        extra[c.dataset.m] = { motivo, nota: $('.js-nota', c).value };
      }
    }
    const lineas = contables().map((l) => {
      const r = OV.resp[l.item_id] || {};
      return { item_id: l.item_id, surtido: r.surtido || 0, pedido: l.pedido, tarimas: r.tarimas || 0,
        cajas: r.cajas || 0, sueltas: r.sueltas || 0, contado: r.contado ?? 0, ...(extra[l.item_id] || {}) };
    });
    OV.uid = OV.uid || uid();
    const cuerpo = { uid: OV.uid, tomado_at: OV.tomado_at, ov_id: OV.id, ov: OV.o.ov, cliente: OV.o.cliente,
      parcial: $('#parcial')?.checked ? 1 : OV.parcial || 0, lineas };
    OV.parcial = cuerpo.parcial;
    const res = await enviaOGuarda('api/surtido', cuerpo, { fotos, titulo: `${OV.o.ov} · ${OV.o.cliente}`, sub: `${lineas.length} ${lineas.length === 1 ? 'vino' : 'vinos'}`, ov_id: OV.id });
    if (res.r?.faltan) return pintaConfirmar(res.r.faltan);
    borrador.tira(OV.id);
    E = null;
    resultado(res.r, res.guardado, lineas);
  } catch (e) {
    aviso(e.message, 'mal');
    if (b.isConnected) { b.disabled = false; b.textContent = texto; }
  }
}

function resultado(r, guardado, lineasLocal) {
  flujo(false);
  titulo(guardado ? 'Guardado' : 'Listo', OV?.o?.ov || '');
  if (guardado) {
    const ls = (lineasLocal || []).map((l) => ({ ...l, nombre: contables().find((x) => x.item_id === l.item_id)?.nombre || l.item_id }));
    main.innerHTML = `<div class="card exito">
        <div class="sello espera">${ico('reloj')}</div>
        <h2>Guardado en el teléfono</h2>
        <p class="note">Sin señal ahora mismo. Se envía solo en cuanto vuelva, aunque cierres la app. Si algún vino no cuadra, te lo pedimos después en <b>Por explicar</b>.</p>
        <div class="res">${ls.map((l) => `<div class="l"><span>${esc(l.nombre)}</span><span class="v tnum">quedan ${n(l.contado)}</span></div>`).join('')}</div>
      </div>
      <div class="accion"><button class="btn pri grande" id="volver">${OV?.suelto ? 'Listo' : 'Surtir otra orden'}</button></div>`;
  } else {
    const dif = r.lineas.filter((l) => l.variacion !== 0).length;
    main.innerHTML = `<div class="card exito">
        <div class="sello">${ico('ok')}</div>
        <h2>${r.repetido ? 'Este conteo ya estaba guardado' : 'Conteo guardado'}</h2>
        <p class="note">${r.lineas.length} ${r.lineas.length === 1 ? 'vino contado' : 'vinos contados'}${dif ? ` · ${dif} con diferencia` : ' · todo cuadró'}</p>
        <div class="res">${r.lineas.map((l) => `<div class="l"><span>${esc(l.nombre)}<span class="note">quedan ${n(l.contado)}</span></span>
          <span class="v tnum ${l.nivel}">${l.primero ? 'saldo inicial' : l.superado ? 'ya contado' : (l.variacion > 0 ? '+' : '') + n(l.variacion)}</span></div>`).join('')}</div>
      </div>
      <div class="accion">
        <button class="btn pri grande" id="volver">${OV?.suelto ? 'Listo' : 'Surtir otra orden'}</button>
        <button class="btn ancho" id="comprobante">${ico('imprimir')} Comprobante</button>
      </div>`;
    $('#comprobante').onclick = () => comprobante(r.id);
  }
  $('#volver').onclick = () => { E = null; location.hash = OV?.suelto ? '#vinos' : '#surtir'; if (OV?.suelto) ruta(); OV = null; };
}

// A one-page receipt of a count: who, when, which order, what left and what stayed. For the paper file or a photo.
async function comprobante(id) {
  const w = open('', '_blank');
  if (!w) return aviso('Permite las ventanas emergentes para imprimir');
  w.document.write('<p style="font-family:system-ui;padding:20px">Preparando…</p>');
  try {
    const { conteo: c, lineas } = await api('api/conteo/' + id);
    const quien = c.usuario;
    w.document.open();
    w.document.write(`<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><title>Comprobante ${esc(c.ov || '#' + c.id)}</title>
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        body { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #111; max-width: 720px; margin: 24px auto; padding: 0 18px; }
        h1 { font-size: 20px; margin: 0 0 2px; } .m { color: #555; font-size: 13px; }
        table { width: 100%; border-collapse: collapse; margin-top: 18px; font-size: 14px; }
        th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: #555; border-bottom: 2px solid #111; padding: 6px 4px; }
        td { border-bottom: 1px solid #ddd; padding: 8px 4px; vertical-align: top; } td.n, th.n { text-align: right; font-variant-numeric: tabular-nums; }
        .f { margin-top: 36px; display: flex; justify-content: space-between; gap: 24px; font-size: 13px; }
        .f div { flex: 1; border-top: 1px solid #111; padding-top: 6px; }
        .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #ddd; padding-bottom: 12px; }
        @media print { body { margin: 0; } }
      </style></head><body>
      <div class="top"><div><h1>Comprobante de ${c.tipo === 'surtido' ? 'surtido' : 'conteo'}</h1>
        <div class="m">Dos Búhos · ${esc(E.almacen)}</div></div>
        <div class="m" style="text-align:right">${esc(c.ov || 'Conteo #' + c.id)}<br>${esc((c.tomado_at || c.cerrado_at || '').slice(0, 16).replace('T', ' '))} UTC</div></div>
      ${c.cliente ? `<p><b>${esc(c.cliente)}</b>${c.parcial ? ' · surtido parcial' : ''}</p>` : ''}
      <table><thead><tr><th>Vino</th><th class="n">Salen</th><th class="n">Tarimas</th><th class="n">Cajas</th><th class="n">Sueltas</th><th class="n">Quedan</th><th class="n">Dif.</th></tr></thead><tbody>
      ${lineas.map((l) => `<tr><td>${esc(l.nombre)}${l.motivo ? `<br><span class="m">${esc(l.motivo)}</span>` : ''}</td><td class="n">${n(l.surtido)}</td><td class="n">${l.tarimas}</td><td class="n">${l.cajas}</td><td class="n">${l.sueltas}</td><td class="n"><b>${n(l.contado)}</b></td>
        <td class="n">${l.primero ? 'inicial' : (l.variacion > 0 ? '+' : '') + n(l.variacion)}</td></tr>`).join('')}
      </tbody></table>
      <div class="f"><div>Contó: ${esc(quien)}</div><div>Revisó:</div></div>
      <script>setTimeout(() => print(), 300)<\/script></body></html>`);
    w.document.close();
  } catch (e) { w.close(); aviso(e.message, 'mal'); }
}

// ---------- Por explicar: differences that arrived with nobody there to say why ----------
async function vExplicar() {
  titulo('Por explicar', 'Conteos que llegaron sin señal');
  cargando();
  const { lineas } = await api('api/por-explicar');
  if (!lineas.length) { main.innerHTML = vacio('Nada por explicar', 'Todas las diferencias tienen su motivo.'); return; }
  main.innerHTML = `<p class="note centro lead">Estos conteos se capturaron sin señal y, al llegar, no cuadraron contra el saldo. El conteo ya quedó guardado; falta decir qué pasó.</p>
    ${lineas.map((l) => `<div class="card dif" data-x="${l.id}">
      <div class="head"><h2>${esc(l.nombre)}</h2><span class="chip ${Math.abs(l.variacion) >= (E.cfg.rojo || 6) ? 'rojo' : 'ambar'}">${l.variacion > 0 ? '+' : ''}${n(l.variacion)} bot</span></div>
      <p class="note">${esc(l.ov || (l.tipo === 'rotacion' ? 'Conteo sin orden' : l.tipo))}${l.cliente ? ' · ' + esc(l.cliente) : ''} · ${relativo(l.tomado_at)} ${hora(l.tomado_at)}${E.yo.admin ? ' · ' + esc(l.usuario.split('@')[0]) : ''}</p>
      <div class="comp"><div><span class="note">Contaste</span><b class="tnum">${n(l.contado)}</b></div><div><span class="note">El sistema esperaba</span><b class="tnum">${n(l.esperado)}</b></div></div>
      <label>¿Qué pasó? <select class="js-motivo"><option value="">Elige un motivo</option>${E.motivos.map((m) => `<option>${esc(m)}</option>`).join('')}</select></label>
      ${Math.abs(l.variacion) >= (E.cfg.rojo || 6) ? `<label class="foto-campo">${ico('foto')}<span>Foto <i>obligatoria por el tamaño</i></span><input type="file" accept="image/*" capture="environment" class="js-foto"></label>` : ''}
      <label>Nota <span class="opc">opcional</span> <textarea class="js-nota" rows="2"></textarea></label>
      <button class="btn pri ancho js-g">Guardar motivo</button>
    </div>`).join('')}`;
  $$('[data-x]').forEach((c) => $('.js-g', c).onclick = async () => {
    const b = $('.js-g', c); b.disabled = true;
    try {
      const motivo = $('.js-motivo', c).value;
      if (!motivo) throw new Error('Falta el motivo');
      const f = $('.js-foto', c)?.files?.[0];
      await api('api/explicar', { id: Number(c.dataset.x), motivo, nota: $('.js-nota', c).value, foto: f ? await subeFoto(await achica(f)) : '' });
      c.remove(); aviso('Guardado', 'ok'); E = null;
      if (!$('[data-x]')) main.innerHTML = vacio('Nada por explicar', 'Todas las diferencias tienen su motivo.');
    } catch (e) { aviso(e.message, 'mal'); b.disabled = false; }
  });
}

// ---------- Vinos ----------
async function vVinos() {
  titulo('Vinos', E.almacen);
  cargando();
  const [{ skus, posiciones }, rot] = await Promise.all([api('api/skus'), api('api/rotacion').catch(() => ({ pendientes: [] }))]);
  const pendientes = rot.pendientes || [];
  const activos = skus.filter((s) => s.activo);
  const filaVino = (s) => fila({ data: `data-sku="${esc(s.item_id)}"`, titulo: esc(s.nombre),
    meta: [s.contado_at ? `contado ${relativo(s.contado_at)}` : '<span class="ambar">nunca contado</span>', s.posicion ? `<span class="pos">${esc(s.posicion)}</span>` : '', `caja ${s.botellas_caja}`].filter(Boolean).join(' · '),
    valor: s.saldo === null ? '' : s.contado_at ? `${n(s.saldo)}` : `<span class="muted">—</span>` });
  main.innerHTML = `
    <label class="busca pegada">${ico('busca')}<input id="busca" type="search" placeholder="Buscar vino o SKU" autocomplete="off" aria-label="Buscar vino"></label>
    <div id="pend">${pendientes.length ? grupo(`Toca contar · ${pendientes.length}`, pendientes.slice(0, 5).map((s) => fila({ data: `data-contar="${esc(s.item_id)}"`,
      titulo: esc(s.nombre), meta: esc(s.razon), valor: 'Contar', valorCls: 'acento' })).join('')) : ''}</div>
    <section class="grupo"><div class="sec"><h3>Todos los vinos · ${activos.length}</h3>${skus[0]?.saldo !== null ? '<span class="note">botellas en Arqueo</span>' : ''}</div>
      <div class="card lista" id="filas">${activos.map(filaVino).join('')}</div></section>
    ${E.yo.admin ? '<button class="btn ancho" id="sync">Sincronizar catálogo con Zoho</button>' : ''}`;
  const enlaza = () => {
    $$('[data-sku]').forEach((b) => b.onclick = () => hojaSku(skus.find((s) => s.item_id === b.dataset.sku), posiciones));
    $$('[data-contar]').forEach((b) => b.onclick = () => contarSuelto(skus.find((s) => s.item_id === b.dataset.contar)));
  };
  $('#busca').oninput = (e) => {
    const t = e.target.value.trim().toLowerCase();
    $('#pend').hidden = !!t;
    const f = activos.filter((s) => !t || (s.nombre + ' ' + s.sku).toLowerCase().includes(t));
    $('#filas').innerHTML = f.length ? f.map(filaVino).join('') : '<div class="fila plano"><span class="note">Ningún vino coincide</span></div>';
    enlaza();
  };
  enlaza();
  if ($('#sync')) $('#sync').onclick = async () => {
    const b = $('#sync'); b.disabled = true; b.textContent = 'Sincronizando…';
    try { const r = await api('api/sync', {}); aviso(`${r.skus} vinos al día`, 'ok'); E = null; ruta(); }
    catch (e) { aviso(e.message, 'mal'); b.disabled = false; b.textContent = 'Sincronizar catálogo con Zoho'; }
  };
}

function hojaSku(s, posiciones) {
  hoja(s.nombre, `
    ${s.saldo === null ? '' : `<div class="kpis dos"><div class="kpi"><b class="tnum">${s.contado_at ? n(s.saldo) : '—'}</b><span>${s.contado_at ? 'en Arqueo' : 'sin contar'}</span></div>
      <div class="kpi"><b class="tnum">${n(Math.round(s.zoho_stock || 0))}</b><span>en Zoho</span></div></div>`}
    <button class="btn pri ancho" id="c">Contar este vino</button>
    <label>Botellas por caja <input type="number" inputmode="numeric" min="1" id="bc" value="${s.botellas_caja}"></label>
    <label>Cajas por tarima completa <input type="number" inputmode="numeric" min="0" id="ct" value="${s.cajas_tarima}"></label>
    <label>Posición <select id="pos"><option value="">Sin posición</option>${posiciones.map((p) => `<option value="${p.id}" ${p.id === s.posicion_id ? 'selected' : ''}>${esc(p.codigo)}${p.zona ? ' · ' + esc(p.zona) : ''}</option>`).join('')}</select></label>
    ${E.yo.almacen ? '<button class="lnk toque" id="nueva-pos">+ Nueva posición</button>' : ''}
    <button class="btn ancho" id="g">Guardar medidas y posición</button>`, { sub: [s.sku, s.contado_at ? `contado ${relativo(s.contado_at)}` : 'nunca contado'].filter(Boolean).join(' · ') });
  $('#g').onclick = async () => {
    try {
      await api('api/sku', { item_id: s.item_id, botellas_caja: $('#bc').value, cajas_tarima: $('#ct').value, posicion_id: $('#pos').value || null });
      dlg.close(); aviso('Guardado', 'ok'); ruta();
    } catch (e) { aviso(e.message, 'mal'); }
  };
  if ($('#nueva-pos')) $('#nueva-pos').onclick = async () => {
    const lbl = $('#nueva-pos');
    lbl.outerHTML = '<div class="fila-in"><input id="np" placeholder="Código, p. ej. A-03" aria-label="Código de posición"><button class="btn sm" id="npg">Agregar</button></div>';
    $('#np').focus();
    $('#npg').onclick = async () => {
      const codigo = $('#np').value.trim().toUpperCase();
      if (!codigo) return;
      try {
        await api('api/posicion', { codigo });
        const { posiciones: ps } = await api('api/skus');
        const nueva = ps.find((p) => p.codigo === codigo);
        posiciones.splice(0, posiciones.length, ...ps);
        $('#pos').innerHTML = `<option value="">Sin posición</option>${ps.map((p) => `<option value="${p.id}" ${nueva && p.id === nueva.id ? 'selected' : ''}>${esc(p.codigo)}${p.zona ? ' · ' + esc(p.zona) : ''}</option>`).join('')}`;
        $('.fila-in').remove();
      } catch (e) { aviso(e.message, 'mal'); }
    };
  };
  $('#c').onclick = () => { dlg.close(); contarSuelto(s); };
}

// A count with no order behind it: rotación or a spot check. Same wizard, one wine, no "how many left" block.
function contarSuelto(s) {
  if (!s) return;
  OV = { id: 'suelto', suelto: true, uid: uid(), tomado_at: new Date().toISOString(), resp: {}, paso: 0,
    o: { ov: '', cliente: '', lineas: [{ ...s, pedido: 0, otro_almacen: false, sin_sku: false, primero: !s.contado_at }] } };
  if (location.hash !== '#contar') history.pushState(null, '', '#contar');
  pintaPaso();
}

async function guardaSuelto(l, motivo) {
  const r = OV.resp[l.item_id];
  const b = $('#siguiente') || $('#sg');
  if (b) b.disabled = true;
  try {
    const linea = { item_id: l.item_id, surtido: 0, tarimas: r.tarimas, cajas: r.cajas, sueltas: r.sueltas, contado: r.contado, ...(motivo?.datos || {}) };
    const res = await enviaOGuarda('api/conteo', { uid: OV.uid, tomado_at: OV.tomado_at, tipo: 'rotacion', lineas: [linea] },
      { fotos: motivo?.foto ? { [l.item_id]: motivo.foto } : {}, titulo: l.nombre, sub: 'Conteo sin orden' });
    if (res.r?.faltan) { if (b) b.disabled = false; return pideMotivosSuelto(l, res.r.faltan); }
    if (dlg.open) dlg.close();
    E = null;
    resultado(res.r, res.guardado, [linea]);
  } catch (e) { aviso(e.message, 'mal'); if (b) b.disabled = false; }
}

function pideMotivosSuelto(l, faltan) {
  const f = faltan.find((x) => x.falta) || faltan[0];
  hoja('No cuadra contra el saldo', `
    <div class="comp"><div><span class="note">Contaste</span><b class="tnum">${n(f.contado)}</b></div><div><span class="note">El sistema esperaba</span><b class="tnum">${n(f.esperado)}</b></div></div>
    <label>¿Qué pasó? <select id="sm"><option value="">Elige un motivo</option>${E.motivos.map((m) => `<option>${esc(m)}</option>`).join('')}</select></label>
    ${f.nivel === 'rojo' ? `<label class="foto-campo">${ico('foto')}<span>Foto <i>obligatoria por el tamaño</i></span><input type="file" accept="image/*" capture="environment" id="sf"></label>` : ''}
    <label>Nota <span class="opc">opcional</span> <textarea id="sn" rows="2"></textarea></label>
    <button class="btn pri ancho" id="sg">Guardar conteo</button>`, { sub: `${f.nombre} · ${f.variacion > 0 ? '+' : ''}${n(f.variacion)} botellas` });
  $('#sg').onclick = async () => {
    if (!$('#sm').value) return aviso('Falta el motivo', 'mal');
    const file = $('#sf')?.files?.[0];
    if ($('#sf') && !file) return aviso('Falta la foto', 'mal');
    guardaSuelto(l, { datos: { motivo: $('#sm').value, nota: $('#sn').value }, foto: file ? await achica(file) : null });
  };
}

// ---------- Movimientos ----------
const ETIQUETA = { salida_ov: 'Salida por orden', ajuste_conteo: 'Ajuste de conteo', traspaso: 'Traspaso', entrada: 'Entrada', devolucion: 'Devolución', merma: 'Merma', muestra: 'Muestra', base: 'Saldo inicial' };
const ICO_MOV = { salida_ov: 'surtir', ajuste_conteo: 'conc', traspaso: 'mov', entrada: 'caja', devolucion: 'mov', merma: 'alerta', muestra: 'vinos', base: 'ok' };

async function vMov() {
  titulo('Movimientos', E.almacen);
  cargando();
  const { movimientos } = await api('api/movimientos');
  fab.hidden = !E.yo.almacen;
  const enCola = salida.cola.filter((x) => x.ruta === 'api/movimiento');
  if (!movimientos.length && !enCola.length) { main.innerHTML = vacio('Sin movimientos', 'Aquí aparece cada botella que entra o sale del almacén.', 'mov'); return; }
  const porDia = new Map();
  for (const m of movimientos) { if (!porDia.has(m.fecha)) porDia.set(m.fecha, []); porDia.get(m.fecha).push(m); }
  main.innerHTML = `${enCola.length ? grupo('En el teléfono', enCola.map((it) => fila({ icono: 'reloj', icoCls: 'espera', titulo: esc(it.titulo), meta: esc(it.sub), chip: chip(it.error ? 'no se pudo enviar' : 'por enviar', it.error ? 'rojo' : 'ambar'), flecha: false })).join('')) : ''}
    ${[...porDia].map(([dia, ms]) => grupo(`${relativo(dia)}${relativo(dia) !== corta(dia) ? ' · ' + corta(dia) : ''}`, ms.map((m) => fila({
      icono: ICO_MOV[m.tipo] || 'mov', icoCls: m.botellas < 0 ? 'sale' : 'entra', titulo: esc(m.nombre), flecha: false,
      meta: [ETIQUETA[m.tipo] || m.tipo, m.ov, m.destino, m.motivo].filter(Boolean).map(esc).join(' · '),
      valor: `${m.botellas > 0 ? '+' : ''}${n(m.botellas)}`, valorCls: m.botellas < 0 ? 'neg' : 'pos' })).join(''))).join('')}`;
}

function hojaMovimiento(tipo) {
  const titulos = { traspaso: 'Traspaso', entrada: 'Entrada por embotellado', devolucion: 'Devolución', merma: 'Merma', muestra: 'Muestra' };
  const ayudas = { traspaso: 'Botellas que salen del Almacén 1 hacia otro lugar de Dos Búhos.', entrada: 'Botellas nuevas que llegan del embotellado.',
    devolucion: 'Botellas que regresan al almacén.', merma: 'Botellas rotas o en mal estado. Necesita foto.', muestra: 'Botellas que salen como muestra, sin orden de venta.' };
  api('api/skus').then(({ skus }) => {
    hoja(titulos[tipo], `
      <label>Vino <select id="item"><option value="">Elige un vino</option>${skus.filter((s) => s.activo).map((s) => `<option value="${esc(s.item_id)}">${esc(s.nombre)}</option>`).join('')}</select></label>
      <label>Botellas <input type="number" inputmode="numeric" min="1" id="bot" placeholder="0"></label>
      ${tipo === 'traspaso' ? `<label>Destino <select id="destino">${E.destinos.map((d) => `<option>${esc(d)}</option>`).join('')}</select></label>` : ''}
      ${tipo === 'merma' ? `<label>Motivo <select id="motivo">${E.mermas.map((d) => `<option>${esc(d)}</option>`).join('')}</select></label>
        <label class="foto-campo">${ico('foto')}<span>Foto <i>obligatoria</i></span><input type="file" accept="image/*" capture="environment" id="foto"></label>` : ''}
      ${tipo === 'devolucion' ? `<label>Origen <select id="motivo">${E.origenes.map((d) => `<option>${esc(d)}</option>`).join('')}</select></label>` : ''}
      <label>Nota <span class="opc">opcional</span> <textarea id="nota" rows="2"></textarea></label>
      <button class="btn pri ancho" id="g">Guardar</button>`, { sub: ayudas[tipo] });
    $('#g').onclick = async () => {
      const b = $('#g'); b.disabled = true;
      try {
        const item = skus.find((s) => s.item_id === $('#item').value);
        if (!item) throw new Error('Elige el vino');
        const bot = Math.abs(Math.trunc(Number($('#bot').value) || 0));
        if (!bot) throw new Error('Faltan las botellas');
        const f = $('#foto')?.files?.[0];
        if (tipo === 'merma' && !f) throw new Error('Una merma necesita foto');
        const res = await enviaOGuarda('api/movimiento', { tipo, item_id: item.item_id, botellas: bot, destino: $('#destino')?.value || '',
          motivo: $('#motivo')?.value || '', nota: $('#nota').value, fecha: hoyISO() },
          { fotos: f ? { _: await achica(f) } : {}, titulo: `${titulos[tipo]} · ${item.nombre}`, sub: `${n(bot)} botellas${$('#destino') ? ' a ' + $('#destino').value : ''}` });
        dlg.close(); aviso(res.guardado ? 'Guardado en el teléfono; se envía con señal' : 'Guardado', 'ok'); E = null; ruta();
      } catch (e) { aviso(e.message, 'mal'); b.disabled = false; }
    };
  }).catch((e) => aviso(e.message, 'mal'));
}

// ---------- Conciliación ----------
async function vConc() {
  titulo('Conciliación', 'Arqueo contra Zoho');
  cargando();
  const [{ filas, ajustes }, { filas: apartadas }] = await Promise.all([api('api/conciliacion'), api('api/apartadas').catch(() => ({ filas: [] }))]);
  const listos = filas.filter((f) => f.contado_at);
  const dif = listos.filter((f) => f.diferencia !== 0);
  const total = dif.reduce((a, f) => a + Math.abs(f.diferencia), 0);
  const totAp = apartadas.reduce((a, f) => a + f.apartadas, 0);
  main.innerHTML = `
    <div class="kpis">
      <div class="kpi ${listos.length && total ? 'alerta' : ''}"><b class="tnum">${listos.length ? n(total) : '—'}</b><span>botellas de diferencia en lo contado</span></div>
      <div class="kpi"><b class="tnum">${listos.length ? `${dif.length}<span class="de">/${listos.length}</span>` : '0'}</b><span>vinos contados que no cuadran</span></div>
      <div class="kpi ${totAp ? 'alerta' : ''}"><b class="tnum">${n(totAp)}</b><span>botellas que Zoho aparta</span></div>
      <div class="kpi"><b class="tnum">${ajustes.length}</b><span>ajustes por capturar</span></div>
    </div>
    ${listos.length ? '' : `<div class="aviso-fila off">${ico('reloj')}<span><b>Todavía no hay conteos que conciliar</b><span class="note">Cada surtido deja su conteo y esta pantalla se llena sola.</span></span></div>`}
    <section class="grupo"><div class="sec"><h3>Ajustes para administración</h3>${ajustes.length ? '<a class="lnk" href="api/ajustes.csv">Descargar CSV</a>' : ''}</div>
      <div class="card lista">${ajustes.length ? ajustes.map((a) => `<div class="fila plano col">
          <span class="fila-t"><b>${esc(a.nombre)}</b><span class="meta">Zoho ${n(a.zoho)} → ${n(a.arqueo)} · ${a.estado === 'reabierto' ? '<span class="rojo">reabierto: Zoho sigue sin cuadrar</span>' : esc(a.descripcion)}</span></span>
          <span class="acc"><span class="v tnum ${a.botellas > 0 ? 'pos' : 'neg'}">${a.botellas > 0 ? '+' : ''}${n(a.botellas)}</span><button class="btn sm" data-ap="${a.id}">Capturado</button></span>
        </div>`).join('') : '<div class="fila plano"><span class="note">No hay ajustes pendientes.</span></div>'}</div>
      ${E.cfg.base_cerrada ? '<button class="btn ancho sep" id="gen">Generar lista de ajustes</button>'
        : '<p class="note pie-grupo">La lista se habilita al cerrar la línea base. Antes diría que todo el almacén está en cero.</p>'}
    </section>
    <section class="grupo"><div class="sec"><h3>Lo que Zoho aparta · ${apartadas.length} vinos</h3></div>
      <div class="card explica"><p class="note">Zoho guarda dos existencias por vino y no coinciden: la diferencia aparece como botellas "apartadas", aunque casi no hay órdenes abiertas.
        El conteo físico dice cuál de los dos números es el correcto, así que esta lista se resuelve contando, vino por vino, de mayor a menor.</p></div>
      ${apartadas.length ? `<div class="card lista">${apartadas.slice(0, 12).map((f) => fila({ titulo: esc(f.nombre), flecha: false,
        meta: `Zoho ${n(f.stock)} y ${n(f.disponible)}${f.contado_at ? ` · contado: <b>${n(f.arqueo)}</b>` : ' · sin contar'}`,
        valor: n(f.apartadas), valorCls: f.contado_at ? 'muted' : 'neg' })).join('')}
        ${apartadas.length > 12 ? `<div class="fila plano mas-de"><span class="note">y ${apartadas.length - 12} vinos más</span></div>` : ''}</div>` : ''}
    </section>
    ${listos.length ? grupo(`Vino por vino · ${listos.length} contados`, listos.map((f) => fila({ titulo: esc(f.nombre), flecha: false,
      meta: `Arqueo ${n(f.arqueo)} · Zoho ${n(f.zoho)} · contado ${relativo(f.contado_at)}`,
      valor: `${f.diferencia > 0 ? '+' : ''}${n(f.diferencia)}`, valorCls: f.diferencia === 0 ? 'muted' : f.diferencia > 0 ? 'pos' : 'neg' })).join('')) : ''}
    <a class="btn ancho" href="#conteos">${ico('conteos')} Historial de conteos</a>`;
  if ($('#gen')) $('#gen').onclick = async () => {
    try { const r = await api('api/ajustes/generar', {}); aviso(r.creados ? `${r.creados} ajustes generados` : 'Todo cuadra', 'ok'); E = null; ruta(); }
    catch (e) { aviso(e.message, 'mal'); }
  };
  $$('[data-ap]').forEach((b) => b.onclick = async () => {
    try { await api('api/ajuste', { id: b.dataset.ap }); aviso('Marcado como capturado', 'ok'); E = null; ruta(); } catch (e) { aviso(e.message, 'mal'); }
  });
}

// ---------- Conteos ----------
async function vConteos() {
  titulo('Conteos', E.almacen);
  cargando();
  const { conteos } = await api('api/conteos');
  if (!conteos.length) { main.innerHTML = vacio('Sin conteos todavía', 'Cada surtido deja uno aquí, con quién lo hizo y cuándo.', 'conteos'); return; }
  main.innerHTML = grupo(`Últimos ${conteos.length}`, conteos.map((c) => fila({ data: `data-c="${c.id}"`,
    titulo: esc(c.cliente || c.ov || (c.tipo === 'base' ? 'Línea base' : c.tipo === 'rotacion' ? 'Conteo sin orden' : 'Auditoría')),
    meta: [relativo(c.tomado_at || c.cerrado_at), c.ov, `${c.lineas} ${c.lineas === 1 ? 'vino' : 'vinos'}`, (c.usuario || '').split('@')[0]].filter(Boolean).map(esc).join(' · '),
    chip: chip(c.difs ? `${c.difs} con diferencia` : 'cuadró', c.difs ? 'ambar' : 'verde') })).join(''));
  $$('[data-c]').forEach((b) => b.onclick = async () => {
    const { conteo, lineas } = await api('api/conteo/' + b.dataset.c);
    hoja(conteo.cliente || conteo.ov || 'Conteo', `
      <div class="res">${lineas.map((l) => `<div class="l"><span>${esc(l.nombre)}<span class="note">contó ${n(l.contado)}${l.surtido ? ` · sacó ${n(l.surtido)}` : ''}${l.motivo ? ` · ${esc(l.motivo)}` : ''}${l.por_explicar ? ' · <span class="rojo">por explicar</span>' : ''}</span></span>
        <span class="v tnum ${l.primero ? '' : l.variacion === 0 ? 'verde' : Math.abs(l.variacion) >= 6 ? 'rojo' : 'ambar'}">${l.primero ? 'inicial' : (l.variacion > 0 ? '+' : '') + n(l.variacion)}</span></div>`).join('')}</div>
      <button class="btn ancho" id="comp">${ico('imprimir')} Comprobante</button>`,
      { sub: `${conteo.usuario} · ${relativo(conteo.tomado_at || conteo.cerrado_at)} ${hora(conteo.tomado_at || conteo.cerrado_at)}` });
    $('#comp').onclick = () => comprobante(conteo.id);
  });
}

// ---------- Router ----------
const VISTAS = { surtir: vSurtir, vinos: vVinos, mov: vMov, conc: vConc, conteos: vConteos, salud: vSalud, plan: vPlan, omisiones: vOmisiones, guia: vGuia, explicar: vExplicar };
const HIJAS = ['ov', 'salud', 'plan', 'omisiones', 'guia', 'explicar', 'contar'];

async function ruta() {
  const h = location.hash.slice(1) || 'surtir';
  const [k, arg] = h.split('/');
  if (k === 'contar' && OV?.suelto) return;   // the one-wine count is on screen; the hash is only for the back button
  pop.hidden = true;
  fab.hidden = true;
  document.body.classList.remove('con-barra');
  pantallaNueva();
  try {
    if (!E) { E = await api('api/estado'); revisaVersion(E.version); }
    E.almacen = E.almacen || 'Almacén 1';
    $('#cuenta').innerHTML = `<span class="avatar">${esc(iniciales(E.yo.nombre))}</span>`;
    vista = HIJAS.includes(k) ? (k === 'conteos' && E.yo.admin ? 'conc' : 'surtir') : (k === 'conteos' && E.yo.admin ? 'conc' : k);
    if (k === 'salud' || k === 'plan' || k === 'guia') vista = 'surtir';
    pintaTabs();
    $('#atras').hidden = !HIJAS.includes(k) && !(k === 'conteos' && E.yo.admin);
    $('.brand').hidden = !$('#atras').hidden;
    if (k !== 'ov' && k !== 'contar') flujo(false);
    if (k === 'ov') return await vOv(arg);
    if (k === 'contar') { location.replace('#vinos'); return; }
    await (VISTAS[k] || vSurtir)();
  } catch (e) {
    flujo(false);
    main.innerHTML = e.sesion
      ? `<div class="vacio">${ico('persona')}<b>Tu sesión venció</b><span>Vuelve a entrar con tu cuenta de Google. Lo que tengas en el teléfono no se pierde.</span><a class="btn pri sep" href="./">Entrar</a></div>`
      : e.message === 'Entra por el Hub'
        ? `<div class="vacio">${ico('persona')}<b>Entra por el Hub</b><span>Abre <a href="https://apps.dosbuhos.com/arqueo/">apps.dosbuhos.com/arqueo</a> para iniciar sesión con tu cuenta de Google.</span></div>`
        : e.red
          ? `<div class="vacio">${ico('sinred')}<b>Sin señal</b><span>Esta pantalla todavía no estaba guardada en el teléfono. Las órdenes que ya abriste con señal sí funcionan.</span><button class="btn sep" onclick="location.hash='#surtir'">Ir a Surtir</button></div>`
          : `<div class="vacio">${ico('alerta')}<b>No se pudo cargar</b><span>${esc(e.message)}</span><button class="btn sep" onclick="location.reload()">Reintentar</button></div>`;
  }
}

$('#atras').onclick = () => {
  if (OV?.suelto && enFlujo) { flujo(false); OV = null; }
  if (history.length > 1) history.back(); else location.hash = '#surtir';
};
$('#cuenta').onclick = () => E && hojaCuenta();
$('#sync').onclick = () => { if (!red.sesion) location.reload(); else if (E) hojaCuenta(); };
fab.onclick = () => {
  pop.hidden = !pop.hidden;
  pop.innerHTML = [['traspaso', 'Traspaso', 'a barra, tienda, restaurante…'], ['entrada', 'Entrada', 'por embotellado'], ['devolucion', 'Devolución', 'de cliente o consigna'], ['merma', 'Merma', 'rotura o mal estado'], ['muestra', 'Muestra', 'sin orden de venta']]
    .map(([t, a, b]) => `<button data-t="${t}"><b>${a}</b><span class="note">${b}</span></button>`).join('');
  $$('[data-t]', pop).forEach((b) => b.onclick = () => { pop.hidden = true; hojaMovimiento(b.dataset.t); });
};
document.addEventListener('click', (e) => { if (!pop.hidden && !pop.contains(e.target) && !fab.contains(e.target)) pop.hidden = true; });
addEventListener('hashchange', () => {
  if (OV?.suelto && location.hash !== '#contar') { flujo(false); OV = null; }
  ruta();
});
// Leaving mid-count by accident (closing the tab) is the one way to lose work the draft does not cover: the suelto count.
addEventListener('beforeunload', (e) => { if (enFlujo && OV?.suelto) { e.preventDefault(); e.returnValue = ''; } });

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
salida.carga().then(() => salida.enviar());
pintaRed();
ruta();
