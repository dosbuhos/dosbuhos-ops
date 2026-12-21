// "Entrenar a Tito" on Tito's page in Mensajes (Eric, 21 Dec 2026): from the chats graded since the last training,
// Claude proposes exact changes to Tito's instructions and to what he knows, and asks what only the team knows; Eric
// reads each one, unticks what he doesn't want, answers the questions, and applies. Only those the server allows see
// it (src/tito-entrenar.js). Mounted inside the "what failed" card by app.js after every paint; it keeps its own state.
const C = { fondo: '#f6f4ee', tinta: '#1c1a18', tinta2: '#4a463f', mut: '#69635a', raya: '#dcd6c8', acento: '#0a6f7c', acentoF: '#ddeeef', rojo: '#a3301e', rojoF: '#f7e4df', verde: '#2a6a3c', verdeF: '#e2eddf', ambar: '#855600', ambarF: '#f6ead0' };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const btn = (fuerte, extra = '') => `display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 44px; padding: 0 14px; border-radius: 9px; font: 650 15px Archivo, system-ui, sans-serif; cursor: pointer; ${fuerte ? `background: ${C.acento}; border: 1px solid ${C.acento}; color: #fff;` : `background: ${C.fondo}; border: 1px solid #c9c2b2; color: ${C.tinta};`} ${extra}`;
const caja = (col, fondo, html) => `<div role="status" style="padding: 11px 13px; border-radius: 10px; background: ${fondo}; color: ${C.tinta}; line-height: 1.45; font-size: 14.5px; border-left: 3px solid ${col};">${html}</div>`;
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fecha = (ms) => { const d = new Date(ms - 6 * 3600e3); return `${d.getUTCDate()} ${MES[d.getUTCMonth()]}`; };
const texto = (t, col, fondo, tachado) => `<div style="white-space: pre-wrap; overflow-wrap: anywhere; font-size: 14px; line-height: 1.45; padding: 8px 10px; border-radius: 8px; background: ${fondo}; color: ${col};${tachado ? ' text-decoration: line-through; text-decoration-color: rgba(163,48,30,.5);' : ''}">${esc(t)}</div>`;

const S = { cargado: false, marcados: new Set(), respuestas: {}, avisos: '' };
const api = (ruta, cuerpo) => fetch(new URL(`api/tito/entrenar${ruta}`, document.baseURI), cuerpo ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) } : { cache: 'no-store' })
  .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || `Error ${r.status}`); return j; });
const cargar = async () => { try { Object.assign(S, await api(''), { cargado: true }); if (S.propuesta && !S.marcados.size) S.marcados = new Set(S.propuesta.cambios.map((c) => c.id)); } catch (e) { Object.assign(S, { cargado: true, error: e.message }); } pintar(); };

let raizApp = null;
export function montarEntrenar(app) {
  raizApp = app;
  const p = [...app.querySelectorAll('p')].find((x) => /^(Nada se cambia solo|Claude no encontró fallas en los chats)/.test(x.textContent.trim()));
  if (!p) return;
  let el = p.parentElement.querySelector(':scope > [data-entrenar]');
  if (!el) {
    el = document.createElement('div'); el.dataset.entrenar = '1'; el.style.cssText = `margin-top: 14px; padding-top: 14px; border-top: 1px solid ${C.raya}; display: flex; flex-direction: column; gap: 10px;`;
    p.after(el);
    el.addEventListener('click', (e) => { e.stopPropagation(); tocar(e); });
    el.addEventListener('input', (e) => { e.stopPropagation(); const t = e.target;
      if (t.dataset.resp) S.respuestas[t.dataset.resp] = t.value;
      if (t.dataset.cambio) { if (t.checked) S.marcados.add(t.dataset.cambio); else S.marcados.delete(t.dataset.cambio); S.confirmar = false; pintar(); } });
  }
  if (!S.cargado && !S.cargando) { S.cargando = true; cargar(); }
  pintar();
}

function pintar() {
  const el = raizApp && raizApp.querySelector('[data-entrenar]'); if (!el) return;
  // nothing shows until the server says this person may train Tito: the others never see it, not even for a moment
  if (!S.cargado || !S.puede) { el.style.display = 'none'; el.innerHTML = ''; return; }
  el.style.display = 'flex';
  const titulo = '<div style="font-size: 16px; font-weight: 700;">Entrenar a Tito</div>';
  const ult = S.ultima ? `El último entrenamiento fue el ${fecha(S.ultima.en)}${S.ultima.por ? `, por ${esc(S.ultima.por)}` : ''}.` : 'Todavía no se ha entrenado desde Pulso: se toman los chats de los últimos 30 días.';
  const nuevos = S.nuevos ? (S.nuevos.fallas ? `Desde entonces: ${S.nuevos.fallas} ${S.nuevos.fallas === 1 ? 'falla' : 'fallas'} en ${S.nuevos.chats} ${S.nuevos.chats === 1 ? 'chat' : 'chats'}.` : 'Desde entonces no hay fallas nuevas.') : '';
  const avisos = [S.error ? caja(C.rojo, C.rojoF, esc(S.error)) : '', S.hecho ? caja(C.verde, C.verdeF, S.hecho) : '', S.vacio ? caja(C.acento, C.acentoF, esc(S.vacio)) : ''].join('');
  let cuerpo = '';
  if (S.proponiendo) cuerpo = caja(C.acento, C.acentoF, `<b>Claude está revisando las fallas.</b> ${esc(S.avisos || '')}`);
  else if (S.propuesta) cuerpo = propuesta(S.propuesta);
  else cuerpo = `<button type="button" data-proponer style="${btn(true, 'width: 100%;')}" ${S.nuevos && S.nuevos.fallas ? '' : 'disabled'}>Proponer arreglos</button>
    <p style="margin: 0; font-size: 13px; color: ${C.mut}; line-height: 1.45;">Claude lee las fallas desde el último entrenamiento y propone los cambios exactos a Tito, con las preguntas que solo tú sabes. Nada cambia hasta que lo apliques.</p>`;
  const hist = (S.historia || []).filter((h) => h.estado === 'aplicada').slice(0, 3).map((h) => `<li style="list-style: none; padding: 6px 0; border-top: 1px solid ${C.raya}; font-size: 13.5px; color: ${C.tinta2};">${fecha(h.en)}: ${h.cambios} ${h.cambios === 1 ? 'cambio' : 'cambios'} por ${h.fallas} ${h.fallas === 1 ? 'falla' : 'fallas'}${h.por ? `, ${esc(h.por)}` : ''}${h.id === S.deshacer ? ` · <button type="button" data-deshacer="${h.id}" style="border: 0; background: none; padding: 0; min-height: 32px; color: ${C.acento}; font: 650 13.5px Archivo, system-ui, sans-serif; cursor: pointer;">Deshacer</button>` : ''}</li>`).join('');
  el.innerHTML = `${titulo}<p style="margin: -4px 0 0; font-size: 14px; color: ${C.tinta2}; line-height: 1.45;">${ult} ${nuevos}</p>${avisos}${cuerpo}${hist ? `<ul style="margin: 0; padding: 0;">${hist}</ul>` : ''}`;
}

function propuesta(P) {
  const cambio = (c) => `<div style="display: flex; flex-direction: column; gap: 6px; padding: 10px 0; border-top: 1px solid ${C.raya};">
    <label style="display: flex; gap: 10px; align-items: flex-start; min-height: 44px; cursor: pointer;"><input type="checkbox" data-cambio="${c.id}" ${S.marcados.has(c.id) ? 'checked' : ''} style="width: 20px; height: 20px; margin: 2px 0 0; flex: none; accent-color: ${C.acento};">
      <span style="font-size: 14.5px; line-height: 1.45;"><b style="font-weight: 650;">${esc(c.por_que)}</b><span style="display: block; font-size: 13px; color: ${C.mut};">${c.donde === 'base' ? 'Lo que sabe Tito' : 'Sus instrucciones'} · ${c.fallas} ${c.fallas === 1 ? 'falla' : 'fallas'}</span></span></label>
    ${c.tipo === 'reemplazar' ? `<div style="font-size: 12.5px; font-weight: 650; color: ${C.mut};">Hoy dice</div>${texto(c.antes, C.rojo, C.rojoF, true)}<div style="font-size: 12.5px; font-weight: 650; color: ${C.mut};">Quedaría</div>` : `<div style="font-size: 12.5px; font-weight: 650; color: ${C.mut};">Se agrega</div>`}${texto(c.despues, C.tinta, C.verdeF)}</div>`;
  const pregunta = (q) => `<div><label for="tp-${q.id}" style="display: block; font-size: 14.5px; font-weight: 650; margin: 0 0 5px; line-height: 1.4;">${esc(q.pregunta)}</label>
    ${q.ejemplo ? `<div style="font-size: 13px; color: ${C.mut}; line-height: 1.45; margin: 0 0 6px;">Así se vería una respuesta (el ejemplo lo inventó Claude): ${esc(q.ejemplo)}</div>` : ''}
    <textarea id="tp-${q.id}" data-resp="${q.id}" rows="3" placeholder="Tu respuesta. Vacía si no aplica." style="width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #c9c2b2; border-radius: 9px; background: #fff; font: 400 15.5px/1.45 Archivo, system-ui, sans-serif; color: ${C.tinta}; resize: vertical;">${esc(S.respuestas[q.id] || '')}</textarea></div>`;
  const n = S.marcados.size, r = Object.values(S.respuestas).filter((x) => String(x).trim()).length, algo = n || r;
  const que = [n ? `${n} ${n === 1 ? 'cambio' : 'cambios'}` : '', r ? `${r} ${r === 1 ? 'respuesta' : 'respuestas'}` : ''].filter(Boolean).join(' y ');
  const botones = S.confirmar
    ? `${caja(C.acento, C.acentoF, `Tito cambia ahora con ${que}. Chatbase lo vuelve a entrenar en unos minutos, y se puede deshacer.`)}
      <div style="display: flex; gap: 8px;"><button type="button" data-no style="${btn(false, 'flex: 1 1 0; min-width: 0;')}">Todavía no</button><button type="button" data-si style="${btn(true, 'flex: 1 1 0; min-width: 0;')}" ${S.aplicando ? 'disabled' : ''}>${S.aplicando ? 'Aplicando…' : 'Confirmar'}</button></div>`
    : `<button type="button" data-aplicar style="${btn(true, 'width: 100%;')}" ${algo ? '' : 'disabled'}>${algo ? `Aplicar a Tito: ${que}` : 'Marca un cambio o contesta una pregunta'}</button>
      <button type="button" data-descartar style="${btn(false, 'width: 100%;')}">Descartar la propuesta</button>`;
  return `<div style="font-size: 13px; color: ${C.mut};">Propuesta del ${fecha(P.creado)}, por ${P.fallas} ${P.fallas === 1 ? 'falla' : 'fallas'} en ${P.chats} ${P.chats === 1 ? 'chat' : 'chats'}</div>
    <p style="margin: 0; font-size: 14.5px; line-height: 1.5;">${esc(P.resumen)}</p>
    ${P.cambios.length ? `<div><div style="font-size: 13px; font-weight: 650; color: ${C.mut};">Cambios (desmarca los que no quieras)</div>${P.cambios.map(cambio).join('')}</div>` : ''}
    ${P.preguntas.length ? `<div style="display: flex; flex-direction: column; gap: 10px; padding-top: 10px; border-top: 1px solid ${C.raya};"><div style="font-size: 13px; font-weight: 650; color: ${C.mut};">Lo que Tito no supo: contesta lo que quieras que sepa</div>${P.preguntas.map(pregunta).join('')}</div>` : ''}
    ${botones}`;
}

async function proponerStream() {
  const r = await fetch(new URL('api/tito/entrenar/proponer', document.baseURI), { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  if (!r.ok || !r.body) { const j = await r.json().catch(() => ({})); throw new Error(j.error || `Error ${r.status}`); }
  const lector = r.body.getReader(), dec = new TextDecoder(); let resto = '', fin = null;
  for (;;) { const { done, value } = await lector.read(); if (done) break; resto += dec.decode(value, { stream: true });
    let i; while ((i = resto.indexOf('\n')) >= 0) { const l = resto.slice(0, i); resto = resto.slice(i + 1); if (!l.trim()) continue;
      const o = JSON.parse(l); if (o.aviso) { S.avisos = o.aviso; pintar(); } if (o.fin) fin = o; } }
  if (!fin) throw new Error('Se cortó la conexión antes de terminar. Intenta de nuevo.');
  if (fin.error) throw new Error(fin.error);
  return fin;
}

async function tocar(e) {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  Object.assign(S, { error: '', hecho: '', vacio: '' });
  if (b.hasAttribute('data-proponer')) {
    S.proponiendo = true; S.avisos = ''; pintar();
    try { const r = await proponerStream(); if (r.vacio) S.vacio = r.mensaje; if (r.propuesta) { S.propuesta = r.propuesta; S.marcados = new Set(r.propuesta.cambios.map((c) => c.id)); S.respuestas = {}; } }
    catch (err) { S.error = err.message; }
    S.proponiendo = false; pintar(); return;
  }
  if (b.hasAttribute('data-aplicar')) { S.confirmar = true; pintar(); return; }
  if (b.hasAttribute('data-no')) { S.confirmar = false; pintar(); return; }
  if (b.hasAttribute('data-si')) {
    S.aplicando = true; pintar();
    try { const r = await api('/aplicar', { id: S.propuesta.id, marcados: [...S.marcados], respuestas: S.respuestas });
      S.hecho = `<b>Tito quedó actualizado.</b> ${r.cambios ? `${r.cambios} ${r.cambios === 1 ? 'cambio' : 'cambios'}` : ''}${r.cambios && r.datos ? ' y ' : ''}${r.datos ? `${r.datos} ${r.datos === 1 ? 'dato nuevo' : 'datos nuevos'} en lo que sabe` : ''}. Chatbase lo vuelve a entrenar en unos minutos.`;
      S.propuesta = null; S.respuestas = {}; S.marcados = new Set(); S.confirmar = false;
      const est = await api('').catch(() => null); if (est) Object.assign(S, est); }
    catch (err) { S.error = err.message; S.confirmar = false; }
    S.aplicando = false; pintar(); return;
  }
  if (b.hasAttribute('data-descartar')) { try { await api('/descartar', { id: S.propuesta.id }); S.propuesta = null; } catch (err) { S.error = err.message; } pintar(); return; }
  if (b.dataset.deshacer) {
    if (!b.dataset.seguro) { b.dataset.seguro = '1'; b.textContent = 'Confirmar: deshacer'; return; }
    try { await api('/deshacer', { id: Number(b.dataset.deshacer) }); S.hecho = 'Tito volvió a como estaba antes de ese entrenamiento.'; const est = await api('').catch(() => null); if (est) Object.assign(S, est); }
    catch (err) { S.error = err.message; }
    pintar();
  }
}
