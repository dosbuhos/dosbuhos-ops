// Arqueo — phone first, always vertical, one thing on screen at a time.
// The count stays blind: no expected quantity appears anywhere until a count has been sent.

import { REGLAS, FASES } from './guia.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const main = $('#main'), tabs = $('#tabs'), fab = $('#fab'), pop = $('#pop'), dlg = $('#dlg');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n = (v) => Number(v || 0).toLocaleString('es-MX');
const api = async (p, body, metodo) => {
  const r = await fetch(p, body === undefined ? {} : { method: metodo || 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({ error: 'Respuesta ilegible' }));
  if (!r.ok) throw new Error(j.error || 'Error ' + r.status);
  return j;
};
let toastT;
const aviso = (t) => { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (e.hidden = true), 3400); };
const hoja = (titulo, html) => { dlg.innerHTML = `<div class="cuerpo"><div class="head"><h2 id="dlg-t">${esc(titulo)}</h2><button class="lnk" data-cerrar>Cerrar</button></div>${html}</div>`; dlg.showModal(); };
dlg.addEventListener('click', (e) => { if (e.target.dataset.cerrar !== undefined || e.target === dlg) dlg.close(); });
const borrador = { k: (id) => 'arqueo.surtido.' + id,
  leer: (id) => { try { return JSON.parse(localStorage.getItem(borrador.k(id)) || 'null'); } catch { return null; } },
  guarda: (id, v) => { try { localStorage.setItem(borrador.k(id), JSON.stringify(v)); } catch {} },
  tira: (id) => { try { localStorage.removeItem(borrador.k(id)); } catch {} } };

let E = null;      // /api/estado
let vista = '';

const ICONOS = {
  surtir: '<path d="M4 7h16v12H4zM4 7l2-3h12l2 3M9 12h6"/>',
  vinos: '<path d="M7 3h10l-1 6a4 4 0 01-8 0zM12 13v8M9 21h6"/>',
  mov: '<path d="M4 7h12M4 7l3-3M4 7l3 3M20 17H8m12 0l-3-3m3 3l-3 3"/>',
  conc: '<path d="M4 19V5m0 14h16M8 16V9m4 7v-4m4 4V7"/>',
  conteos: '<path d="M8 4h9a2 2 0 012 2v12a2 2 0 01-2 2H8a2 2 0 01-2-2V6a2 2 0 012-2zM9 9h7M9 13h7M9 17h4"/>',
};

function pintaTabs() {
  const items = [['surtir', 'Surtir'], ['vinos', 'Vinos'], ['mov', 'Movimientos']];
  items.push(E.yo.admin ? ['conc', 'Conciliación'] : ['conteos', 'Conteos']);
  tabs.innerHTML = items.map(([k, t]) => `<a href="#${k}" ${vista === k ? 'aria-current="page"' : ''}>
    <svg viewBox="0 0 24 24" aria-hidden="true">${ICONOS[k]}</svg><span>${t}</span></a>`).join('');
}
const titulo = (t, s) => { $('#titulo').textContent = t; $('#sub').textContent = s || ''; };
const cargando = () => (main.innerHTML = '<div class="card skel"><span></span><span></span><span></span></div>');
const vacio = (b, p) => `<div class="card vacio"><b>${esc(b)}</b><span>${esc(p || '')}</span></div>`;

// ---------- Inventory health ----------
const nivelSalud = (s) => (s >= 85 ? 'verde' : s >= 55 ? 'ambar' : 'rojo');
const barra = (etiqueta, pct, detalle) => `<div class="barra">
    <div class="bl"><span>${esc(etiqueta)}</span><b class="tnum">${pct === null ? '—' : pct + '%'}</b></div>
    <div class="bt"><i class="${nivelSalud(pct ?? 0)}" style="width:${Math.max(2, pct ?? 0)}%"></i></div>
    ${detalle ? `<span class="note">${esc(detalle)}</span>` : ''}</div>`;

function tarjetaSalud(s, compacta) {
  const nv = nivelSalud(s.score);
  const palabra = s.score >= 85 ? 'Al día' : s.score >= 55 ? 'Aceptable' : s.frescos === 0 ? 'Sin empezar' : 'Atrasado';
  return `<div class="card salud">
    <div class="head"><h2>Salud del inventario</h2>${compacta ? '<a class="lnk toque" href="#salud">Ver detalle</a>' : ''}</div>
    <div class="marcador">
      <div class="aro ${nv}" style="--p:${s.score}"><b class="tnum">${s.score}</b></div>
      <div><b>${palabra}</b><p class="note">${s.frescos} de ${s.skus} vinos contados en los últimos ${s.dias} días${s.nunca ? ` · ${s.nunca} nunca contados` : ''}</p></div>
    </div>
    ${compacta ? '' : `<div class="barras">
      ${barra('Botellas al día', s.cobertura_botellas, `${n(s.botellas)} botellas en el almacén`)}
      ${barra('Vinos al día', s.cobertura, `${s.skus - s.frescos} pendientes`)}
      ${barra('Conteos exactos', s.exactitud, s.conteos_90d ? `${s.conteos_90d} conteos en 90 días` : 'todavía sin conteos que calificar')}
    </div>`}</div>`;
}

async function vSalud() {
  titulo('Salud del inventario', E.almacen);
  cargando();
  const s = await api('api/salud');
  main.innerHTML = tarjetaSalud(s) + `
    ${s.nunca ? `<div class="card"><div class="head"><h2>Nunca contados</h2><span class="chip rojo">${s.nunca}</span></div>
      <p class="note">El primer conteo de un vino es su saldo inicial: no pide motivo ni foto. Se van cerrando solos conforme se surte.</p>
      <ul class="mini">${s.nunca_top.map((x) => `<li>${esc(x)}</li>`).join('')}${s.nunca > s.nunca_top.length ? `<li class="note">y ${s.nunca - s.nunca_top.length} más</li>` : ''}</ul></div>` : ''}
    ${s.viejos.length ? `<div class="card"><div class="head"><h2>Los más atrasados</h2></div>
      <ul class="mini">${s.viejos.map((v) => `<li>${esc(v.nombre)} <span class="note">· ${v.dias} días · ${n(v.saldo)} bot</span></li>`).join('')}</ul></div>` : ''}
    <div class="card"><div class="head"><h2>Cómo se calcula</h2></div>
      <p class="note">Pesa sobre todo las botellas: que falte por contar un vino con 6,000 botellas importa más que uno con 20.
      Botellas al día 45%, vinos al día 30%, conteos exactos 25%. Un vino cuenta como al día si se contó en los últimos ${s.dias} días.</p></div>`;
}




// ---------- Buenas prácticas ----------
// Lo que habría que explicarle a cada persona nueva, escrito una sola vez. Cada punto se puede palomear:
// es de ellos, no un reporte para nadie — se guarda en el teléfono.
const hechoKey = (f, i) => `arqueo.guia.${f}.${i}`;
const estaHecho = (f, i) => { try { return localStorage.getItem(hechoKey(f, i)) === '1'; } catch { return false; } };

async function vGuia() {
  titulo('Buenas prácticas', 'Cómo debería verse el almacén');
  fab.hidden = true;
  const avance = (f) => f.puntos.filter((_, i) => estaHecho(f.n, i)).length;
  main.innerHTML = `
    <p class="note centro lead">Esto acompaña el <a href="#plan">plan de 8 semanas</a>. Una fase por quincena, sin parar el trabajo.</p>
    <div class="card reglas">
      <div class="head"><h2>Las tres que no se rompen</h2></div>
      <ol class="pasos">${REGLAS.map((r) => `<li><b>${esc(r.t)}.</b> ${esc(r.d)}</li>`).join('')}</ol>
    </div>
    <p class="note centro">Lo demás se hace poco a poco, por fases. No hay que arreglar el almacén en un día.</p>
    ${FASES.map((f) => `<section class="card fase ${f.color}">
      <button class="cab" data-f="${f.n}" aria-expanded="false">
        <span class="num">${f.n}</span>
        <span class="tit"><b>${esc(f.titulo)}</b><span class="note">${esc(f.semanas)} · ${avance(f)} de ${f.puntos.length}</span></span>
        <span class="flecha" aria-hidden="true">›</span>
      </button>
      <div class="cuerpo-fase" hidden>
        <p class="note intro-fase">${esc(f.intro)}${f.n === 1 ? ' Las hojas para numerar las tarimas se imprimen al final de esta pantalla.' : ''}</p>
        ${f.puntos.map((pt, i) => `<label class="punto ${estaHecho(f.n, i) ? 'listo' : ''}">
          <input type="checkbox" data-f="${f.n}" data-i="${i}" ${estaHecho(f.n, i) ? 'checked' : ''}>
          <span><b>${esc(pt.t)}</b><span class="d">${esc(pt.d)}</span>
            <span class="ok">Se ve bien cuando: ${esc(pt.ok)}</span></span>
        </label>`).join('')}
      </div>
    </section>`).join('')}
    <div class="card">
      <div class="head"><h2>Hojas para las tarimas</h2></div>
      <p class="note">Imprime una hoja por tarima, pégala con cinta y escribe las cajas con plumón grueso. Vienen con el vino ya puesto.</p>
      <button class="btn ancho sep" id="imprimir">Imprimir hojas de tarima</button>
    </div>`;
  $$('.cab').forEach((b) => b.onclick = () => {
    const c = b.nextElementSibling, abierto = !c.hidden;
    c.hidden = abierto; b.setAttribute('aria-expanded', String(!abierto));
    b.closest('.fase').classList.toggle('abierta', !abierto);
  });
  $$('.punto input').forEach((c) => c.onchange = () => {
    try { localStorage.setItem(hechoKey(c.dataset.f, c.dataset.i), c.checked ? '1' : '0'); } catch {}
    c.closest('.punto').classList.toggle('listo', c.checked);
    const cab = $(`.cab[data-f="${c.dataset.f}"] .note`);
    const f = FASES.find((x) => String(x.n) === c.dataset.f);
    if (cab) cab.textContent = `${f.semanas} · ${f.puntos.filter((_, i) => estaHecho(f.n, i)).length} de ${f.puntos.length}`;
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
      .c i { flex: 1; border-bottom: 3px solid #000; height: 22mm; font-style: normal; font-size: 46pt; font-weight: 800; text-align: center; }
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
// The rule is: you count every time you pull. This screen is what happens when somebody did not.
async function vOmisiones() {
  titulo('Salieron sin conteo', E.almacen);
  cargando();
  fab.hidden = true;
  const { casos } = await api('api/sin-conteo');
  main.innerHTML = `
    <div class="card ${casos.length ? 'alerta-card' : ''}">
      <div class="head"><h2>${casos.length} ${casos.length === 1 ? 'orden' : 'órdenes'}</h2><span class="chip ${casos.length ? 'rojo' : 'verde'}">${casos.length ? 'revisar' : 'al día'}</span></div>
      <p class="note">Estas órdenes ya tienen factura, así que el vino salió del almacén, pero nadie capturó el conteo en Arqueo.
      Si se cuenta después, el caso se cierra solo esa misma noche.</p>
    </div>
    ${casos.length ? `<div class="lista">${casos.map((c) => `<div class="fila plano">
      <div class="r1"><b>${esc(c.cliente || c.ov)}</b><span class="n neg">${esc(c.ov)}</span></div>
      <div class="r2"><span>factura ${esc(c.factura)}</span><span>· ${esc(c.factura_at)}</span>${c.vendedor ? `<span>· ${esc(c.vendedor)}</span>` : ''}</div>
      <div class="acciones"><button class="btn sm" data-ok="${esc(c.ov)}">Ya se contó</button>
        <button class="btn sm" data-na="${esc(c.ov)}">No sale de aquí</button></div>
    </div>`).join('')}</div>`
    : vacio('Nadie se saltó el conteo', 'Cada orden facturada tiene su conteo.')}`;
  const cerrar = async (ov, estado, nota) => {
    try { await api('api/sin-conteo/cerrar', { ov, estado, nota }); aviso('Listo'); E = null; vOmisiones(); }
    catch (e) { aviso(e.message); }
  };
  $$('[data-ok]').forEach((b) => b.onclick = () => cerrar(b.dataset.ok, 'resuelta', 'revisado a mano'));
  $$('[data-na]').forEach((b) => b.onclick = () => cerrar(b.dataset.na, 'no_aplica', 'no sale del Almacén 1'));
}

// ---------- El plan: cerrar el inventario en dos meses ----------
const DIAS_MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const corta = (iso) => { const d = String(iso || '').split('-'); return d.length === 3 ? `${Number(d[2])} ${DIAS_MES[Number(d[1]) - 1]}` : ''; };

async function vPlan() {
  titulo('Plan de inventario', E.almacen);
  cargando();
  fab.hidden = true;
  const p = await api('api/plan');
  const pct = p.total ? Math.round((p.hechos / p.total) * 100) : 0;
  main.innerHTML = `
    <div class="card plan">
      <div class="head"><h2>${p.hechos} de ${p.total} vinos contados</h2><span class="chip ${p.al_corriente ? 'verde' : 'ambar'}">${p.al_corriente ? 'al corriente' : `faltan ${p.meta_vencida - p.hechos}`}</span></div>
      <div class="bt grande"><i class="${p.al_corriente ? 'verde' : 'ambar'}" style="width:${Math.max(2, pct)}%"></i>
        <u style="left:${Math.min(99, Math.round((p.meta_hoy / p.total) * 100))}%" title="meta de esta semana"></u></div>
      <p class="note">Para el final de la semana ${p.semana_actual} deberían ser ${p.meta_hoy}. La línea marca esa meta.</p>
      <div class="kpis dos">
        <div class="kpi"><b class="tnum">${p.faltan}</b><span>vinos por contar</span></div>
        <div class="kpi"><b class="tnum">${n(p.botellas_sin_contar)}</b><span>botellas sin verificar</span></div>
      </div>
      <p class="note cierre">Termina el <b>${corta(p.fin)}</b>${p.proyeccion ? ` · al ritmo de ahora, ${corta(p.proyeccion)}` : ''}</p>
    </div>

    ${p.esta_semana.length ? `<div class="card">
      <div class="head"><h2>Esta semana</h2><span class="chip">${p.esta_semana.length}</span></div>
      <p class="note">Los que no se mueven solos. Los que sí se venden se van contando con cada surtido, sin hacer nada extra.</p>
      <div class="lista chica" style="margin-top:10px">${p.esta_semana.map((s) => `<button class="fila" data-contar="${esc(s.item_id)}">
        <div class="r1"><b>${esc(s.nombre)}</b><span class="n">contar</span></div>
        <div class="r2"><span>${n(s.botellas)} botellas en Zoho</span></div></button>`).join('')}</div></div>`
      : `<div class="card vacio"><b>Nada pendiente esta semana</b><span>Todos los vinos ya tienen su primer conteo.</span></div>`}

    <div class="card">
      <div class="head"><h2>Las ${p.semanas} semanas</h2></div>
      <ol class="semanas">${p.metas.map((m) => `<li class="${m.estado.replace(' ', '-')}">
        <span class="s">S${m.semana}</span>
        <span class="f">${corta(m.desde)} – ${corta(m.hasta)}</span>
        <span class="m tnum">${m.meta}</span>
        <span class="e">${m.estado}</span></li>`).join('')}</ol>
      <p class="note">La meta es acumulada: al final de cada semana deberían estar contados esos vinos en total.</p>
    </div>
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
      dlg.close(); E = null; location.hash = '#plan'; ruta();
    } catch (e) { aviso(e.message); }
  };
}

// ---------- Surtir ----------
async function vSurtir() {
  titulo('Surtir', E.almacen);
  cargando();
  fab.hidden = true;
  const { ovs } = await api('api/ovs');
  const bienvenida = E.salud.frescos === 0 && !localStorage.getItem('arqueo.visto');
  main.innerHTML = `
    ${bienvenida ? `<div class="card intro">
      <div class="head"><h2>Cómo funciona</h2><button class="lnk toque" id="ok-intro">Entendido</button></div>
      <ol class="pasos">
        <li>Abre la orden que vas a surtir y saca las botellas.</li>
        <li>Cuenta <b>todo</b> lo que queda de cada vino que tocaste y captúralo.</li>
        <li>Listo. La primera vez que cuentas un vino no se compara contra nada: ese número queda como su saldo inicial.</li>
      </ol></div>` : ''}
    ${E.yo.admin && E.resumen.sin_conteo ? `<a class="card alerta-card plan-link" href="#omisiones">
      <span><b>${E.resumen.sin_conteo} ${E.resumen.sin_conteo === 1 ? 'orden salió' : 'órdenes salieron'} sin conteo</b>
      <span class="note">Ya tienen factura y nadie capturó el conteo</span></span>
      <span class="flecha" aria-hidden="true">›</span></a>` : ''}
    ${tarjetaSalud(E.salud, true)}
    ${E.salud.nunca ? `<a class="card plan-link" href="#plan">
      <span><b>Plan de inventario</b><span class="note">Faltan ${E.salud.nunca} vinos por contar por primera vez</span></span>
      <span class="flecha" aria-hidden="true">›</span></a>` : ''}
    <a class="card plan-link guia-link" href="#guia">
      <span><b>Buenas prácticas</b><span class="note">Cómo debería verse el almacén, por fases</span></span>
      <span class="flecha" aria-hidden="true">›</span></a>
    <div class="head sec"><h3>Órdenes por surtir</h3><span class="chip">${ovs.length}</span></div>
    ${ovs.length ? `<div class="lista">${ovs.map((o) => {
      const b = borrador.leer(o.ov_id);
      return `<button class="fila" data-ov="${esc(o.ov_id)}">
      <div class="r1"><b>${esc(o.cliente)}</b><span class="n">${n(o.botellas)} bot</span></div>
      <div class="r2"><span class="chip">${esc(o.ov)}</span><span>${esc(o.fecha)}</span>${o.entrega ? `<span>· ${esc(o.entrega)}</span>` : ''}
        ${b ? '<span class="chip ambar">empezada</span>' : ''}</div></button>`;
    }).join('')}</div>` : vacio('Nada pendiente', 'No hay órdenes de venta abiertas en Zoho para este almacén.')}`;
  $$('[data-ov]').forEach((b) => b.onclick = () => (location.hash = '#ov/' + b.dataset.ov));
  if ($('#ok-intro')) $('#ok-intro').onclick = () => { localStorage.setItem('arqueo.visto', '1'); vSurtir(); };
}

// ---------- One order ----------
let OV = null;     // { ov_id, datos, lineas, paso, respuestas }

async function vOv(id) {
  titulo('Orden de venta', '');
  cargando();
  fab.hidden = true;
  const o = await api('api/ov/' + id);
  const guardado = borrador.leer(id);
  OV = { id, o, paso: -1, resp: guardado?.resp || {} };
  titulo(o.ov || 'Orden', o.cliente);
  pintaOrden();
}

function pintaOrden() {
  const o = OV.o, hay = Object.keys(OV.resp).length;
  const contables = o.lineas.filter((l) => !l.otro_almacen);
  main.innerHTML = `
    <div class="card orden">
      <div class="head"><h2>${esc(o.ov)}</h2><span class="chip">${esc(ESTADO_OV[o.estado] || o.estado || '')}</span></div>
      <p class="cli">${esc(o.cliente)}</p>
      <dl class="datos">
        <div><dt>Fecha</dt><dd>${esc(o.fecha)}</dd></div>
        <div><dt>Botellas</dt><dd class="tnum">${n(o.total_botellas)}</dd></div>
        ${o.vendedor ? `<div><dt>Vendedor</dt><dd>${esc(o.vendedor)}</dd></div>` : ''}
        ${o.entrega ? `<div><dt>Entrega</dt><dd>${esc(o.entrega)}</dd></div>` : ''}
        ${o.referencia ? `<div><dt>Referencia</dt><dd>${esc(o.referencia)}</dd></div>` : ''}
        ${o.facturas?.length ? `<div><dt>Factura</dt><dd>${o.facturas.map((f) => esc(f.numero)).join(', ')}</dd></div>` : ''}
      </dl>
      ${o.envio ? `<p class="note envio">Envío a ${esc(o.envio)}</p>` : ''}
      ${o.notas ? `<p class="note nota">“${esc(o.notas)}”</p>` : ''}
      <table class="lineas"><tbody>
        ${o.lineas.map((l) => `<tr class="${l.otro_almacen ? 'otro' : ''}">
          <td>${esc(l.nombre)}${l.otro_almacen ? '<br><span class="note">otro almacén</span>' : l.sin_sku ? '<br><span class="note rojo">no está en el catálogo</span>' : ''}</td>
          <td class="q tnum">${n(l.pedido)}</td></tr>`).join('')}
      </tbody></table>
    </div>
    ${contables.some((l) => l.sin_sku) ? `<div class="card aviso">Hay vinos de esta orden que no están en el catálogo de Arqueo. Un supervisor debe sincronizar con Zoho desde <b>Vinos</b> antes de surtir.</div>` : ''}
    ${contables.length ? `<button class="btn pri grande" id="empezar">${hay ? 'Seguir surtiendo' : 'Empezar a surtir'}</button>
      <p class="note centro">${contables.length} ${contables.length === 1 ? 'vino' : 'vinos'} que contar en este almacén</p>` : vacio('Nada que surtir aquí', 'Ninguna línea de esta orden sale de este almacén.')}`;
  if ($('#empezar')) $('#empezar').onclick = () => { OV.paso = 0; pintaPaso(); };
}

// ---------- The count wizard: one wine per screen ----------
const contables = () => OV.o.lineas.filter((l) => !l.otro_almacen && !l.sin_sku);

function pintaPaso() {
  const ls = contables(), i = OV.paso, l = ls[i];
  if (!l) return pintaConfirmar();
  const r = OV.resp[l.item_id] || { surtido: l.pedido, tarimas: 0, cajas: 0, sueltas: 0, caja: l.botellas_caja, tarima: l.cajas_tarima };
  titulo(`Vino ${i + 1} de ${ls.length}`, OV.o.ov);
  const conTarima = Number(r.tarima) > 0, suelto = !!OV.suelto;
  main.innerHTML = `
    ${suelto ? '' : `<div class="progreso"><i style="width:${((i) / ls.length) * 100}%"></i></div>`}
    <div class="card paso">
      <h2 class="vino">${esc(l.nombre)}</h2>
      <div class="chips">${l.posicion ? `<span class="chip">${esc(l.posicion)}</span>` : '<span class="chip">sin posición</span>'}
        ${l.primero ? '<span class="chip ambar">primer conteo</span>' : ''}</div>

      ${suelto ? '' : `<section class="bloque saca">
        <h3>1 · ¿Cuántas botellas sacaste?</h3>
        ${stepper('surtido', r.surtido, `pedido ${n(l.pedido)}`)}
      </section>`}

      <section class="bloque">
        <h3>${suelto ? 'Cuenta todo lo que hay de este vino' : '2 · Ahora cuenta lo que queda'}</h3>
        <p class="note">Todas las botellas de este vino, en todas sus posiciones, no solo la tarima que abriste.</p>
      <div class="cuenta">
        ${conTarima ? campo('tarimas', `Tarimas <i>de ${r.tarima} cajas</i>`, r.tarimas) : ''}
        ${campo('cajas', `Cajas <i>de ${r.caja} botellas</i>`, r.cajas)}
        ${campo('sueltas', 'Botellas sueltas', r.sueltas)}
        </div>
      </section>
      <button class="lnk chico toque" id="medidas">Caja de ${r.caja}${conTarima ? ` · tarima de ${r.tarima}` : ' · sin tarima'} — cambiar</button>
      <button class="lnk chico toque" id="cero">No queda ninguna botella</button>
      ${l.primero ? '<p class="note primero">Es la primera vez que se cuenta este vino, así que este número queda como su saldo inicial. No se compara contra nada.</p>' : ''}
    </div>
    <div class="pie conteo-pie">
      <div class="suma"><span>Total contado</span><b class="js-total tnum">0</b></div>
      <div class="botones">
        ${i > 0 ? '<button class="btn" id="atras2">Anterior</button>' : ''}
        <button class="btn pri" id="siguiente" disabled>${i + 1 < ls.length ? 'Siguiente vino' : 'Revisar y cerrar'}</button>
      </div>
      <p class="note centro js-pista">Captura el conteo para seguir</p>
    </div>`;
  const total = () => {
    const v = (k) => Math.max(0, Math.trunc(Number($(`[data-k="${k}"] input`)?.value || 0)));
    return (conTarima ? v('tarimas') * Number(r.tarima) * Number(r.caja) : 0) + v('cajas') * Number(r.caja) + v('sueltas');
  };
  // Nothing advances until the wine has actually been counted. A blank screen tapped through would record zero
  // and wipe that wine's balance, which is worse than no app at all — hence the explicit "no queda ninguna".
  let tocado = r.contado != null;
  const refresca = () => {
    $('.js-total').textContent = n(total()) + ' bot';
    $('#siguiente').disabled = !tocado;
    $('.js-pista').hidden = tocado;
  };
  main.addEventListener('input', (e) => { if (e.target.closest('.cuenta')) tocado = true; refresca(); });
  $$('.step').forEach((s) => {
    const inp = $('input', s);
    $$('button', s).forEach((b) => b.onclick = () => {
      inp.value = Math.max(0, (Math.trunc(Number(inp.value) || 0)) + Number(b.dataset.d));
      if (s.dataset.k !== 'surtido') tocado = true;
      refresca();
    });
  });
  refresca();
  const guarda = () => {
    const v = (k) => Math.max(0, Math.trunc(Number($(`[data-k="${k}"] input`)?.value || 0)));
    OV.resp[l.item_id] = { ...r, surtido: v('surtido'), tarimas: conTarima ? v('tarimas') : 0, cajas: v('cajas'), sueltas: v('sueltas'), contado: total(), nombre: l.nombre, pedido: l.pedido, primero: l.primero };
    borrador.guarda(OV.id, { resp: OV.resp });
  };
  $('#siguiente').onclick = () => { guarda(); OV.paso++; pintaPaso(); };
  if ($('#atras2')) $('#atras2').onclick = () => { guarda(); OV.paso--; pintaPaso(); };
  $('#medidas').onclick = () => medidas(l, r, guarda);
  $('#cero').onclick = () => { $$('.cuenta input').forEach((x) => (x.value = 0)); tocado = true; refresca(); };
}

const stepper = (k, valor, pie) => `<div class="step" data-k="${k}">
    <button type="button" data-d="-1" aria-label="Quitar uno">−</button>
    <input type="number" inputmode="numeric" pattern="[0-9]*" min="0" value="${valor}" aria-label="${k}">
    <button type="button" data-d="1" aria-label="Agregar uno">+</button>
  </div>${pie ? `<p class="note centro">${esc(pie)}</p>` : ''}`;

// `etiqueta` carries a small <i> with the unit, so the hint costs no extra line on a phone screen.
const campo = (k, etiqueta, valor) => `<label class="campo"><span>${etiqueta}</span>${stepper(k, valor)}</label>`;

// Case and pallet size, set where it is noticed: in front of the wine, mid-count.
function medidas(l, r, guarda) {
  hoja('Medidas de ' + l.nombre, `
    <label>Botellas por caja <input type="number" inputmode="numeric" min="1" id="mc" value="${r.caja}"></label>
    <label>Cajas por tarima <input type="number" inputmode="numeric" min="0" id="mt" value="${r.tarima}"></label>
    <p class="note">0 cajas por tarima = este vino no se guarda en tarimas completas.</p>
    <button class="btn pri ancho" id="mg">Guardar</button>`);
  $('#mg').onclick = async () => {
    const caja = Math.max(1, Math.trunc(Number($('#mc').value) || 12)), tarima = Math.max(0, Math.trunc(Number($('#mt').value) || 0));
    try {
      await api('api/sku', { item_id: l.item_id, botellas_caja: caja, cajas_tarima: tarima, posicion_id: null });
      guarda();
      OV.resp[l.item_id] = { ...OV.resp[l.item_id], caja, tarima };
      l.botellas_caja = caja; l.cajas_tarima = tarima;
      dlg.close(); pintaPaso();
    } catch (e) { aviso(e.message); }
  };
}

// ---------- Confirm, then sign ----------
function pintaConfirmar(faltan) {
  const ls = contables();
  titulo('Revisar y cerrar', OV.o.ov);
  const filas = ls.map((l) => OV.resp[l.item_id]).filter(Boolean);
  const malas = (faltan || []).filter((f) => f.falta);
  main.innerHTML = `
    <div class="progreso"><i style="width:100%"></i></div>
    ${malas.length ? `<div class="card aviso"><b>Hay diferencias contra el saldo</b>
      <p class="note">Dinos qué pasó y el conteo queda guardado como la verdad.</p></div>
      ${malas.map((f) => `<div class="card" data-m="${esc(f.item_id)}">
        <div class="head"><h2>${esc(f.nombre)}</h2><span class="chip ${f.nivel}">${f.variacion > 0 ? '+' : ''}${n(f.variacion)}</span></div>
        <p class="note">Contaste ${n(f.contado)} · el sistema esperaba ${n(f.esperado)}</p>
        <label>Motivo <select class="js-motivo"><option value="">Elige…</option>${E.motivos.map((m) => `<option>${esc(m)}</option>`).join('')}</select></label>
        ${f.nivel === 'rojo' ? '<label>Foto <input type="file" accept="image/*" capture="environment" class="js-foto"></label>' : ''}
        <label>Nota (opcional) <textarea class="js-nota" rows="2"></textarea></label>
      </div>`).join('')}`
    : `<div class="card">
        <div class="head"><h2>Esto se va a guardar</h2></div>
        <table class="resumen"><tbody>${filas.map((f) => `<tr><td>${esc(f.nombre)}</td>
          <td class="q tnum">saca ${n(f.surtido)}</td><td class="q tnum">quedan ${n(f.contado)}</td></tr>`).join('')}</tbody></table>
        <label class="check"><input type="checkbox" id="parcial"> No pude surtir la orden completa</label>
      </div>
      <div class="card firma">
        <p class="note">Al cerrar, este conteo queda a nombre de:</p>
        <b>${esc(E.yo.nombre)}</b><span class="note">${esc(E.yo.email)} · ${esc(E.hoy)}</span>
      </div>`}
    <div class="pie">
      <button class="btn" id="atras3">Volver</button>
      <button class="btn pri" id="cerrar">${malas.length ? 'Guardar conteo' : 'Firmar y cerrar'}</button>
    </div>`;
  $('#atras3').onclick = () => { OV.paso = ls.length - 1; pintaPaso(); };
  $('#cerrar').onclick = () => enviar(malas.length ? 'motivos' : 'normal');
}

async function enviar(modo) {
  const b = $('#cerrar');
  b.disabled = true; b.textContent = 'Guardando…';
  try {
    let extra = {};
    if (modo === 'motivos') {
      for (const c of $$('[data-m]')) {
        const motivo = $('.js-motivo', c).value;
        if (!motivo) throw new Error('Falta un motivo');
        const f = $('.js-foto', c)?.files?.[0];
        extra[c.dataset.m] = { motivo, nota: $('.js-nota', c).value, foto: f ? await subeFoto(f) : '' };
      }
    }
    const lineas = contables().map((l) => {
      const r = OV.resp[l.item_id] || {};
      return { item_id: l.item_id, surtido: r.surtido || 0, pedido: l.pedido, tarimas: r.tarimas || 0,
        cajas: r.cajas || 0, sueltas: r.sueltas || 0, contado: r.contado ?? 0, ...(extra[l.item_id] || {}) };
    });
    const r = await api('api/surtido', { ov_id: OV.id, ov: OV.o.ov, cliente: OV.o.cliente,
      parcial: $('#parcial')?.checked ? 1 : 0, lineas });
    if (r.faltan) { b.disabled = false; return pintaConfirmar(r.faltan); }
    borrador.tira(OV.id);
    resultado(r);
  } catch (e) {
    aviso(e.message);
    b.disabled = false; b.textContent = modo === 'motivos' ? 'Guardar conteo' : 'Firmar y cerrar';
  }
}

async function subeFoto(file) {
  const r = await fetch('api/foto', { method: 'POST', headers: { 'content-type': file.type || 'image/jpeg' }, body: file });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || 'No se pudo subir la foto');
  return j.foto;
}

function resultado(r) {
  titulo('Listo', '');
  const dif = r.lineas.filter((l) => l.variacion !== 0).length;
  main.innerHTML = `<div class="card exito">
      <div class="palomita" aria-hidden="true">✓</div>
      <h2>Conteo guardado</h2>
      <p class="note">${r.lineas.length} ${r.lineas.length === 1 ? 'vino contado' : 'vinos contados'}${dif ? ` · ${dif} con diferencia` : ' · todo cuadró'}</p>
      <div class="res">${r.lineas.map((l) => `<div class="l"><span>${esc(l.nombre)}<br><span class="note">quedan ${n(l.contado)}</span></span>
        <span class="v ${l.nivel}">${l.primero ? 'saldo inicial' : (l.variacion > 0 ? '+' : '') + n(l.variacion)}</span></div>`).join('')}</div>
    </div>
    <button class="btn pri grande" id="volver">Surtir otra orden</button>`;
  $('#volver').onclick = () => { E = null; location.hash = '#surtir'; };
}

// ---------- Vinos ----------
async function vVinos() {
  titulo('Vinos', E.almacen);
  cargando();
  fab.hidden = true;
  const [{ skus, posiciones }, { pendientes }] = await Promise.all([api('api/skus'), api('api/rotacion')]);
  const fila = (s) => `<button class="fila" data-sku="${esc(s.item_id)}">
      <div class="r1"><b>${esc(s.nombre)}</b>${s.saldo === null ? ''
        : s.contado_at ? `<span class="n">${n(s.saldo)}</span>`
        : `<span class="n pendiente">— <i>Zoho ${n(Math.round(s.zoho_stock || 0))}</i></span>`}</div>
      <div class="r2">${s.contado_at ? `<span>contado ${esc(s.contado_at)}</span>` : '<span class="chip ambar">nunca contado</span>'}
        <span>· caja ${s.botellas_caja}${s.cajas_tarima ? ` · tarima ${s.cajas_tarima}` : ''}</span>
        ${s.posicion ? `<span class="chip">${esc(s.posicion)}</span>` : ''}</div></button>`;
  main.innerHTML = `
    ${pendientes.length ? `<div class="card"><div class="head"><h2>Pendientes de conteo</h2><span class="chip ambar">${pendientes.length}</span></div>
      <div class="lista chica">${pendientes.slice(0, 6).map((s) => `<button class="fila" data-contar="${esc(s.item_id)}">
        <div class="r1"><b>${esc(s.nombre)}</b><span class="n">contar</span></div>
        <div class="r2"><span>${esc(s.razon)}</span></div></button>`).join('')}</div></div>` : ''}
    <input class="busca" id="busca" type="search" placeholder="Buscar vino o SKU" autocomplete="off">
    <div class="lista" id="filas">${skus.filter((s) => s.activo).map(fila).join('')}</div>
    ${E.yo.admin ? '<button class="btn ancho" id="sync">Sincronizar catálogo con Zoho</button>' : ''}`;
  const enlaza = () => {
    $$('[data-sku]').forEach((b) => b.onclick = () => hojaSku(skus.find((s) => s.item_id === b.dataset.sku), posiciones));
    $$('[data-contar]').forEach((b) => b.onclick = () => contarSuelto(skus.find((s) => s.item_id === b.dataset.contar)));
  };
  $('#busca').oninput = (e) => {
    const t = e.target.value.trim().toLowerCase();
    $('#filas').innerHTML = skus.filter((s) => s.activo && (!t || (s.nombre + ' ' + s.sku).toLowerCase().includes(t))).map(fila).join('');
    enlaza();
  };
  enlaza();
  if ($('#sync')) $('#sync').onclick = async () => {
    const b = $('#sync'); b.disabled = true; b.textContent = 'Sincronizando…';
    try { const r = await api('api/sync', {}); aviso(`${r.skus} vinos al día`); E = null; ruta(); }
    catch (e) { aviso(e.message); b.disabled = false; b.textContent = 'Sincronizar catálogo con Zoho'; }
  };
}

function hojaSku(s, posiciones) {
  hoja(s.nombre, `
    ${s.saldo === null ? '' : `<div class="kpis"><div class="kpi"><b class="tnum">${s.contado_at ? n(s.saldo) : '—'}</b><span>${s.contado_at ? 'en Arqueo' : 'sin contar en Arqueo'}</span></div>
      <div class="kpi"><b class="tnum">${n(Math.round(s.zoho_stock || 0))}</b><span>en Zoho</span></div></div>`}
    <label>Botellas por caja <input type="number" inputmode="numeric" min="1" id="bc" value="${s.botellas_caja}"></label>
    <label>Cajas por tarima <input type="number" inputmode="numeric" min="0" id="ct" value="${s.cajas_tarima}"></label>
    <label>Posición <select id="pos"><option value="">Sin posición</option>${posiciones.map((p) => `<option value="${p.id}" ${p.id === s.posicion_id ? 'selected' : ''}>${esc(p.codigo)}${p.zona ? ' · ' + esc(p.zona) : ''}</option>`).join('')}</select></label>
    <button class="btn pri ancho" id="g">Guardar</button>
    <button class="btn ancho" id="c">Contar este vino</button>`);
  $('#g').onclick = async () => {
    try {
      await api('api/sku', { item_id: s.item_id, botellas_caja: $('#bc').value, cajas_tarima: $('#ct').value, posicion_id: $('#pos').value || null });
      dlg.close(); aviso('Guardado'); E = null; ruta();
    } catch (e) { aviso(e.message); }
  };
  $('#c').onclick = () => { dlg.close(); contarSuelto(s); };
}

// A count with no order behind it: rotación or a spot check. Same wizard, one wine.
function contarSuelto(s) {
  OV = { id: 'suelto', o: { ov: '', cliente: '', lineas: [{ ...s, pedido: 0, otro_almacen: false, sin_sku: false, primero: !s.contado_at }] }, paso: 0, resp: {}, suelto: true };
  pintaPasoSuelto(s);
}

function pintaPasoSuelto(s) {
  pintaPaso();   // same screen, minus the "how many did you pull" block (OV.suelto)
  const sig = $('#siguiente');
  if (sig) {
    sig.textContent = 'Guardar conteo';
    sig.onclick = async () => {
      const v = (k) => Math.max(0, Math.trunc(Number($(`[data-k="${k}"] input`)?.value || 0)));
      const r = OV.resp[s.item_id] || {};
      const caja = Number(r.caja ?? s.botellas_caja), tarima = Number(r.tarima ?? s.cajas_tarima);
      const contado = v('tarimas') * tarima * caja + v('cajas') * caja + v('sueltas');
      sig.disabled = true;
      try {
        const res = await api('api/conteo', { tipo: 'rotacion', lineas: [{ item_id: s.item_id, surtido: 0,
          tarimas: v('tarimas'), cajas: v('cajas'), sueltas: v('sueltas'), contado }] });
        if (res.faltan) { sig.disabled = false; return pideMotivosSuelto(s, res.faltan, { tarimas: v('tarimas'), cajas: v('cajas'), sueltas: v('sueltas'), contado }); }
        resultado(res);
      } catch (e) { aviso(e.message); sig.disabled = false; }
    };
  }
}

function pideMotivosSuelto(s, faltan, cuenta) {
  const f = faltan.find((x) => x.falta) || faltan[0];
  hoja('Diferencia', `
    <div class="head"><h2>${esc(f.nombre)}</h2><span class="chip ${f.nivel}">${f.variacion > 0 ? '+' : ''}${n(f.variacion)}</span></div>
    <p class="note">Contaste ${n(f.contado)} · el sistema esperaba ${n(f.esperado)}</p>
    <label>Motivo <select id="sm"><option value="">Elige…</option>${E.motivos.map((m) => `<option>${esc(m)}</option>`).join('')}</select></label>
    ${f.nivel === 'rojo' ? '<label>Foto <input type="file" accept="image/*" capture="environment" id="sf"></label>' : ''}
    <label>Nota (opcional) <textarea id="sn" rows="2"></textarea></label>
    <button class="btn pri ancho" id="sg">Guardar conteo</button>`);
  $('#sg').onclick = async () => {
    const b = $('#sg'); b.disabled = true;
    try {
      if (!$('#sm').value) throw new Error('Falta el motivo');
      const file = $('#sf')?.files?.[0];
      const res = await api('api/conteo', { tipo: 'rotacion', lineas: [{ item_id: s.item_id, surtido: 0, ...cuenta,
        motivo: $('#sm').value, nota: $('#sn').value, foto: file ? await subeFoto(file) : '' }] });
      dlg.close();
      resultado(res);
    } catch (e) { aviso(e.message); b.disabled = false; }
  };
}

// ---------- Movimientos ----------
const ESTADO_OV = { confirmed: 'confirmada', partially_shipped: 'surtida en parte', approved: 'aprobada', overdue: 'vencida', draft: 'borrador' };
const ETIQUETA = { salida_ov: 'Salida OV', ajuste_conteo: 'Ajuste de conteo', traspaso: 'Traspaso', entrada: 'Entrada', devolucion: 'Devolución', merma: 'Merma', muestra: 'Muestra', base: 'Saldo inicial' };

async function vMov() {
  titulo('Movimientos', E.almacen);
  cargando();
  const { movimientos } = await api('api/movimientos');
  fab.hidden = !E.yo.almacen;
  main.innerHTML = movimientos.length ? `<div class="lista">${movimientos.map((m) => `<div class="fila plano">
      <div class="r1"><b>${esc(m.nombre)}</b><span class="n ${m.botellas < 0 ? 'neg' : 'pos'}">${m.botellas > 0 ? '+' : ''}${n(m.botellas)}</span></div>
      <div class="r2"><span class="chip">${esc(ETIQUETA[m.tipo] || m.tipo)}</span><span>${esc(m.fecha)}</span>
        ${m.ov ? `<span>· ${esc(m.ov)}</span>` : ''}${m.destino ? `<span>· ${esc(m.destino)}</span>` : ''}${m.motivo ? `<span>· ${esc(m.motivo)}</span>` : ''}</div>
    </div>`).join('')}</div>` : vacio('Sin movimientos', 'Aquí aparece cada botella que entra o sale del almacén.');
}

function hojaMovimiento(tipo) {
  const titulos = { traspaso: 'Traspaso', entrada: 'Entrada por embotellado', devolucion: 'Devolución', merma: 'Merma', muestra: 'Muestra' };
  api('api/skus').then(({ skus }) => {
    hoja(titulos[tipo], `
      <label>Vino <select id="item"><option value="">Elige…</option>${skus.filter((s) => s.activo).map((s) => `<option value="${esc(s.item_id)}">${esc(s.nombre)}</option>`).join('')}</select></label>
      <label>Botellas <input type="number" inputmode="numeric" min="1" id="bot"></label>
      ${tipo === 'traspaso' ? `<label>Destino <select id="destino">${E.destinos.map((d) => `<option>${esc(d)}</option>`).join('')}</select></label>` : ''}
      ${tipo === 'merma' ? `<label>Motivo <select id="motivo">${E.mermas.map((d) => `<option>${esc(d)}</option>`).join('')}</select></label><label>Foto <input type="file" accept="image/*" capture="environment" id="foto"></label>` : ''}
      ${tipo === 'devolucion' ? `<label>Origen <select id="motivo">${E.origenes.map((d) => `<option>${esc(d)}</option>`).join('')}</select></label>` : ''}
      <label>Nota <textarea id="nota" rows="2"></textarea></label>
      <button class="btn pri ancho" id="g">Guardar</button>`);
    $('#g').onclick = async () => {
      const b = $('#g'); b.disabled = true;
      try {
        const f = $('#foto')?.files?.[0];
        await api('api/movimiento', { tipo, item_id: $('#item').value, botellas: $('#bot').value, destino: $('#destino')?.value || '',
          motivo: $('#motivo')?.value || '', nota: $('#nota').value, foto: f ? await subeFoto(f) : '' });
        dlg.close(); aviso('Guardado'); E = null; ruta();
      } catch (e) { aviso(e.message); b.disabled = false; }
    };
  });
}

// ---------- Conciliación ----------
async function vConc() {
  titulo('Conciliación', 'Arqueo contra Zoho');
  cargando();
  fab.hidden = true;
  const [{ filas, ajustes }, { fantasmas }] = await Promise.all([api('api/conciliacion'), api('api/fantasmas')]);
  const listos = filas.filter((f) => f.contado_at);
  const dif = listos.filter((f) => f.diferencia !== 0);
  const total = dif.reduce((a, f) => a + Math.abs(f.diferencia), 0);
  const botFant = fantasmas.reduce((a, f) => a + f.botellas, 0);
  main.innerHTML = `
    ${listos.length ? '' : `<div class="card aviso"><b>Todavía no hay nada que conciliar</b>
      <p class="note">Ningún vino se ha contado. Cada surtido va dejando su conteo y esta pantalla se llena sola.</p></div>`}
    <div class="kpis">
      ${listos.length ? `<div class="kpi ${total ? 'alerta' : ''}"><b class="tnum">${n(total)}</b><span>botellas de diferencia</span></div>
      <div class="kpi"><b class="tnum">${dif.length}<span class="de">/${listos.length}</span></b><span>vinos contados que no cuadran</span></div>` : ''}
      <div class="kpi ${botFant ? 'alerta' : ''}"><b class="tnum">${n(botFant)}</b><span>botellas en OVs fantasma</span></div>
      <div class="kpi"><b class="tnum">${ajustes.length}</b><span>ajustes por capturar</span></div>
    </div>
    ${listos.length ? '' : '<p class="note centro">Mientras tanto, esto sí se puede atacar hoy:</p>'}
    <div class="card" id="bloque-ajustes">
      <div class="head"><h2>Ajustes para administración</h2>${ajustes.length ? '<a class="lnk" href="api/ajustes.csv">CSV</a>' : ''}</div>
      ${ajustes.length ? `<div class="conc">${ajustes.map((a) => `<div class="r">
          <span class="nom">${esc(a.nombre)}</span><span class="d ${a.botellas > 0 ? 'mas' : 'menos'}">${a.botellas > 0 ? '+' : ''}${n(a.botellas)}</span>
          <span class="sub">Zoho ${n(a.zoho)} → ${n(a.arqueo)} · ${esc(a.descripcion)} <button class="lnk" data-ap="${a.id}">Marcar capturado</button></span>
        </div>`).join('')}</div>`
        : '<p class="note">No hay ajustes pendientes.</p>'}
      ${E.cfg.base_cerrada ? '<button class="btn ancho sep" id="gen">Generar lista de ajustes</button>'
        : `<p class="note sep">La lista de ajustes se habilita cuando esté cerrada la línea base. Antes de eso diría que todo el almacén está en cero.</p>`}
    </div>
    <div class="card">
      <div class="head"><h2>OVs fantasma</h2><span class="chip ${fantasmas.length ? 'rojo' : 'verde'}">${fantasmas.length}</span></div>
      <p class="note">Órdenes abiertas en Zoho que ya tienen factura: las botellas salieron pero Zoho las sigue apartando, y por eso el disponible no sirve.
      <b>Qué hacer:</b> cerrarlas o cancelarlas en Zoho, una por una. La lista se vacía sola conforme se cierran.</p>
      ${fantasmas.length ? `<div class="conc">${fantasmas.map((f) => `<div class="r">
        <span class="nom">${esc(f.cliente)}</span><span class="d menos">${n(f.botellas)}</span>
        <span class="sub">${esc(f.ov)} · ${esc(f.fecha)} · factura ${esc(f.factura)} · ${f.dias} días abierta</span></div>`).join('')}</div>` : ''}
    </div>
    ${listos.length ? `<div class="card">
      <div class="head"><h2>Vino por vino</h2><span class="note">${listos.length} contados</span></div>
      <div class="conc">${listos.map((f) => `<div class="r">
        <span class="nom">${esc(f.nombre)}</span>
        <span class="d ${f.diferencia === 0 ? 'cero' : f.diferencia > 0 ? 'mas' : 'menos'}">${f.diferencia > 0 ? '+' : ''}${n(f.diferencia)}</span>
        <span class="sub">Arqueo ${n(f.arqueo)} · Zoho ${n(f.zoho)} · contado hace ${f.dias_sin_contar} d</span>
      </div>`).join('')}</div></div>` : ''}`;
  if ($('#gen')) $('#gen').onclick = async () => {
    try { const r = await api('api/ajustes/generar', {}); aviso(r.creados ? `${r.creados} ajustes generados` : 'Todo cuadra'); E = null; ruta(); }
    catch (e) { aviso(e.message); }
  };
  $$('[data-ap]').forEach((b) => b.onclick = async () => {
    try { await api('api/ajuste', { id: b.dataset.ap }); aviso('Marcado'); E = null; ruta(); } catch (e) { aviso(e.message); }
  });
}

// ---------- Conteos ----------
async function vConteos() {
  titulo('Conteos', E.almacen);
  cargando();
  fab.hidden = true;
  const { conteos } = await api('api/conteos');
  main.innerHTML = conteos.length ? `<div class="lista">${conteos.map((c) => `<button class="fila" data-c="${c.id}">
      <div class="r1"><b>${esc(c.cliente || c.ov || (c.tipo === 'base' ? 'Línea base' : c.tipo === 'rotacion' ? 'Rotación' : 'Auditoría'))}</b>
        <span class="chip ${c.difs ? 'ambar' : 'verde'}">${c.difs ? c.difs + ' con diferencia' : 'sin diferencias'}</span></div>
      <div class="r2"><span>${esc((c.cerrado_at || '').slice(0, 10))}</span>${c.ov ? `<span>· ${esc(c.ov)}</span>` : ''}<span>· ${c.lineas} vinos</span>
        <span>· ${esc((c.usuario || '').split('@')[0])}</span></div>
    </button>`).join('')}</div>` : vacio('Sin conteos todavía', 'Cada surtido deja uno aquí, con quién lo hizo y cuándo.');
  $$('[data-c]').forEach((b) => b.onclick = async () => {
    const { conteo, lineas } = await api('api/conteo/' + b.dataset.c);
    hoja(conteo.cliente || conteo.ov || 'Conteo', `<p class="note">${esc(conteo.usuario)} · ${esc((conteo.cerrado_at || '').slice(0, 16).replace('T', ' '))}</p>
      <div class="res">${lineas.map((l) => `<div class="l"><span>${esc(l.nombre)}<br><span class="note">contó ${n(l.contado)}${l.surtido ? ` · sacó ${n(l.surtido)}` : ''}${l.motivo ? ` · ${esc(l.motivo)}` : ''}</span></span>
        <span class="v ${l.primero ? '' : l.variacion === 0 ? 'verde' : Math.abs(l.variacion) >= 6 ? 'rojo' : 'ambar'}">${l.primero ? 'inicial' : (l.variacion > 0 ? '+' : '') + n(l.variacion)}</span></div>`).join('')}</div>`);
  });
}

// ---------- Router ----------
const VISTAS = { surtir: vSurtir, vinos: vVinos, mov: vMov, conc: vConc, conteos: vConteos, salud: vSalud, plan: vPlan, omisiones: vOmisiones, guia: vGuia };

async function ruta() {
  const h = location.hash.slice(1) || 'surtir';
  const [k, arg] = h.split('/');
  try {
    if (!E) E = await api('api/estado');
    E.almacen = E.almacen || 'Almacén 1';
    vista = ['ov', 'salud', 'plan', 'omisiones', 'guia'].includes(k) ? 'surtir' : k;
    pintaTabs();
    $('#atras').hidden = !['ov', 'salud', 'plan', 'omisiones', 'guia'].includes(k);
    if (k === 'ov') return vOv(arg);
    (VISTAS[k] || vSurtir)();
  } catch (e) {
    main.innerHTML = e.message === 'Entra por el Hub'
      ? `<div class="card vacio"><b>Entra por el Hub</b><span>Abre <a href="https://apps.dosbuhos.com/arqueo/">apps.dosbuhos.com/arqueo</a> para iniciar sesión con tu cuenta de Google.</span></div>`
      : `<div class="card vacio"><b>No se pudo cargar</b><span>${esc(e.message)}</span><button class="btn sep" onclick="location.reload()">Reintentar</button></div>`;
  }
}

$('#atras').onclick = () => history.back();
$('#recargar').onclick = () => { E = null; ruta(); };
fab.onclick = () => {
  pop.hidden = !pop.hidden;
  pop.innerHTML = ['traspaso', 'entrada', 'devolucion', 'merma', 'muestra']
    .map((t) => `<button data-t="${t}">${({ traspaso: 'Traspaso a barra, tienda…', entrada: 'Entrada por embotellado', devolucion: 'Devolución', merma: 'Merma', muestra: 'Muestra' })[t]}</button>`).join('');
  $$('[data-t]', pop).forEach((b) => b.onclick = () => { pop.hidden = true; hojaMovimiento(b.dataset.t); });
};
document.addEventListener('click', (e) => { if (!pop.hidden && !pop.contains(e.target) && e.target !== fab && !fab.contains(e.target)) pop.hidden = true; });
addEventListener('online', () => aviso('Ya hay señal'));
addEventListener('offline', () => aviso('Sin señal: lo que cuentes se guarda en el teléfono'));
addEventListener('hashchange', ruta);
ruta();
