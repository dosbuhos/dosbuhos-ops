// The "Datos oficiales" box of a flyer's sheet (Eric, 20 Dec 2026: "the ads should be created with generic information,
// with generic dates, but there should be a place where the dates can be filled in and it can be recreated with the
// official dates and prices"). The sheet (flyer.js) leaves a <div data-datos-oficiales> and calls montarDatos after
// every paint; the facts are kept per program on the server (src/flyer-datos.js) and here while being typed.
//   A flyer laid out in Pulso: "Rehacer con estos datos" saves them and asks Claude for the change (text only, ~1 min).
//   An ad from the chat: "Rehacer con datos editables" saves them and starts the rebuild (letters off the picture, the
//   text laid back on as fields), which takes a few minutes in the background.
const C = { fondo: '#f6f4ee', tinta: '#1c1a18', tinta2: '#4a463f', mut: '#69635a', raya: '#dcd6c8', acento: '#0a6f7c', acentoF: '#ddeeef', rojo: '#a3301e', rojoF: '#f7e4df', verde: '#2a6a3c', verdeF: '#e2eddf' };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const btn = (fuerte, extra = '') => `display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 44px; padding: 0 14px; border-radius: 9px; font: 650 15px Archivo, system-ui, sans-serif; cursor: pointer; ${fuerte ? `background: ${C.acento}; border: 1px solid ${C.acento}; color: #fff;` : `background: ${C.fondo}; border: 1px solid #c9c2b2; color: ${C.tinta};`} ${extra}`;
const campo = 'width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #c9c2b2; border-radius: 9px; background: #fff; font: 400 15.5px/1.45 Archivo, system-ui, sans-serif; color: #1c1a18;';
const caja = (col, fondo, html) => `<div role="status" style="padding: 11px 13px; border-radius: 10px; background: ${fondo}; color: ${C.tinta}; line-height: 1.45; font-size: 14.5px; border-left: 3px solid ${col};">${html}</div>`;
const AYUDA = { fechas: 'Por ejemplo: viernes 9, 16 y 23 de enero', horario: 'Por ejemplo: 7 a 9 pm', precio: 'Por ejemplo: $650 por persona, con 4 vinos', lugares: 'Por ejemplo: 12 lugares', reservar: 'Por ejemplo: dosbuhos.com · WhatsApp 415 124 7583' };

/** Per program (llave): { cargado, campos, datos, guardados, puede, guardando, error, aviso } */
const estados = new Map();
const api = (ruta, cuerpo) => fetch(new URL(`api/flyer/${ruta}`, document.baseURI), cuerpo ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) } : { cache: 'no-store' })
  .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || `Error ${r.status}`); return j; });

/** raiz: the sheet; llave: the program; f: the flyer on show (or null); empezar(ruta, cuerpo): the sheet's job starter. */
export function montarDatos(raiz, llave, f, empezar) {
  const el0 = raiz && raiz.querySelector('[data-datos-oficiales]'); if (!el0 || !llave) return;
  let s = estados.get(llave);
  if (!s) { s = { cargado: false, datos: {} }; estados.set(llave, s);
    api(`datos?llave=${encodeURIComponent(llave)}`).then((j) => { Object.assign(s, { cargado: true, campos: j.campos, puede: j.puede, guardados: j.guardados, datos: { ...(j.sugeridos || {}), ...(j.guardados || {}) } }); pintar(raiz, llave, f); })
      .catch((e) => { Object.assign(s, { cargado: true, error: e.message }); pintar(raiz, llave, f); }); }
  s.f = f; s.empezar = empezar;
  if (!el0.dataset.oye) {
    el0.dataset.oye = '1';
    el0.addEventListener('click', (e) => { e.stopPropagation(); tocar(e, raiz, llave); });
    el0.addEventListener('input', (e) => { e.stopPropagation(); const t = e.target; if (t.dataset.dato) { s.datos[t.dataset.dato] = t.value; s.aviso = ''; } });
  }
  pintar(raiz, llave, f);
}

function pintar(raiz, llave, f) {
  const el = raiz.querySelector('[data-datos-oficiales]'), s = estados.get(llave); if (!el || !s) return;
  const titulo = `<div style="font-size: 13px; font-weight: 650; color: ${C.mut};">Datos oficiales</div>`;
  if (!s.cargado) { el.innerHTML = `<div style="display: flex; flex-direction: column; gap: 6px;">${titulo}<span style="color: ${C.mut}; font-size: 14px;">Cargando…</span></div>`; return; }
  if (!s.campos) { el.innerHTML = s.error ? `<div>${titulo}${caja(C.rojo, C.rojoF, esc(s.error))}</div>` : ''; return; }
  const deChat = f && f.delChat, con = f && f.version;
  const intro = s.guardados ? 'Estos son los que lleva el flyer cuando se hace o se rehace.' : 'Mientras no los pongas, el flyer va con datos genéricos ("Viernes de enero", "Cupo limitado"). Escríbelos y rehazlo con ellos.';
  const campos = s.campos.map(([k, n]) => `<div><label for="fd-${k}" style="display: block; font-size: 13px; font-weight: 650; color: ${C.mut}; margin: 0 0 5px;">${esc(n)}</label>
    <input id="fd-${k}" data-dato="${k}" value="${esc(s.datos[k] || '')}" placeholder="${esc(AYUDA[k] || '')}" ${s.puede ? '' : 'readonly'} style="${campo} min-height: 44px;"></div>`).join('');
  const accion = !s.puede ? '' : con ? `<button type="button" data-fd-rehacer style="${btn(true, 'width: 100%;')}" ${s.guardando || (f && f.trabajo) ? 'disabled' : ''}>${s.guardando ? 'Guardando…' : deChat ? 'Rehacer con datos editables' : 'Rehacer con estos datos'}</button>
      <p style="margin: 0; font-size: 13px; color: ${C.mut}; line-height: 1.45;">${deChat ? 'Quita las letras de la imagen y vuelve a poner el texto encima, como campos que puedes corregir, con estos datos. Tarda unos minutos; la imagen del chat se queda como la primera.' : 'Claude cambia solo el texto, con el mismo diseño y la misma imagen. Tarda como un minuto.'}</p>`
    : `<button type="button" data-fd-guardar style="${btn(false, 'width: 100%;')}" ${s.guardando ? 'disabled' : ''}>${s.guardando ? 'Guardando…' : 'Guardar los datos'}</button>`;
  el.innerHTML = `<div style="display: flex; flex-direction: column; gap: 10px;">${titulo}<p style="margin: -4px 0 0; font-size: 13.5px; color: ${C.tinta2}; line-height: 1.45;">${intro}</p>
    ${s.error ? caja(C.rojo, C.rojoF, esc(s.error)) : ''}${s.aviso ? caja(C.verde, C.verdeF, esc(s.aviso)) : ''}${campos}${accion}</div>`;
}

async function tocar(e, raiz, llave) {
  const s = estados.get(llave), b = e.target.closest('button'); if (!s || !b || b.disabled) return;
  const rehacer = b.hasAttribute('data-fd-rehacer'); if (!rehacer && !b.hasAttribute('data-fd-guardar')) return;
  Object.assign(s, { guardando: true, error: '', aviso: '' }); pintar(raiz, llave, s.f);
  try {
    const j = await api('datos', { llave, datos: s.datos }); s.guardados = j.guardados;
    if (!rehacer) s.aviso = j.guardados ? 'Guardados: el próximo flyer los lleva.' : 'Sin datos: el flyer va con datos genéricos.';
    else if (!j.guardados) s.error = 'Escribe al menos un dato para rehacer el flyer con él.';
    else if (s.f && s.f.delChat) s.empezar('rehacer', { id: s.f.id });
    else if (s.f) s.empezar('cambiar', { id: s.f.id, pedido: j.pedido });
  } catch (err) { s.error = err.message; }
  s.guardando = false; pintar(raiz, llave, s.f);
}
