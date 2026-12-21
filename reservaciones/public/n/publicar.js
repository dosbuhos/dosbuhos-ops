// Posting an approved flyer to the Dos Búhos Page on Facebook and Instagram, inside the flyer's sheet (Eric, 20 Dec
// 2026). The sheet (flyer.js) leaves a <div data-publicar> for it and calls montarPublicar after every paint; this keeps
// its own state per flyer, so the sheet repainting never loses the caption. Managers only; posting takes two presses
// (Publicar, then Confirmar), and the server refuses anything but an approved flyer with its finished picture.
const C = { fondo: '#f6f4ee', tinta: '#1c1a18', tinta2: '#4a463f', mut: '#69635a', raya: '#dcd6c8', acento: '#0a6f7c', acentoF: '#ddeeef', rojo: '#a3301e', rojoF: '#f7e4df', verde: '#2a6a3c', verdeF: '#e2eddf', ambar: '#855600', ambarF: '#f6ead0' };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const btn = (fuerte, extra = '') => `display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 44px; padding: 0 14px; border-radius: 9px; font: 650 15px Archivo, system-ui, sans-serif; cursor: pointer; ${fuerte ? `background: ${C.acento}; border: 1px solid ${C.acento}; color: #fff;` : `background: ${C.fondo}; border: 1px solid #c9c2b2; color: ${C.tinta};`} ${extra}`;
const campo = 'width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #c9c2b2; border-radius: 9px; background: #fff; font: 400 15.5px/1.45 Archivo, system-ui, sans-serif; color: #1c1a18;';
const caja = (col, fondo, html) => `<div role="status" style="padding: 11px 13px; border-radius: 10px; background: ${fondo}; color: ${C.tinta}; line-height: 1.45; font-size: 14.5px; border-left: 3px solid ${col};">${html}</div>`;
const MAX = 2200;
const NOMBRE = { facebook: 'Facebook', instagram: 'Instagram' };
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const cuando = (ms) => { const d = new Date(ms - 6 * 3600e3); return `${d.getUTCDate()} ${MES[d.getUTCMonth()]}, ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
const y = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}` : xs[0] || '');

/** Per flyer: { cargado, puede, listo, faltan, hechas, texto, redes, escribiendo, publicando, confirmar, error, hecho } */
const estados = new Map();
const api = (ruta, cuerpo) => fetch(new URL(`api/flyer/${ruta}`, document.baseURI), cuerpo ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) } : { cache: 'no-store' })
  .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || `Error ${r.status}`); return j; });

export function montarPublicar(raiz, f) {
  const caja0 = raiz && raiz.querySelector('[data-publicar]'); if (!caja0 || !f) return;
  let s = estados.get(f.id);
  if (!s) { s = { cargado: false, texto: '', redes: ['facebook', 'instagram'] }; estados.set(f.id, s);
    api(`publicar?id=${f.id}`).then((j) => { Object.assign(s, j, { cargado: true }); pintar(raiz, f); }).catch((e) => { Object.assign(s, { cargado: true, error: e.message }); pintar(raiz, f); }); }
  if (!caja0.dataset.oye) {
    caja0.dataset.oye = '1';
    caja0.addEventListener('click', (e) => { e.stopPropagation(); tocar(e, raiz, f); });
    caja0.addEventListener('input', (e) => { e.stopPropagation(); escribir(e, raiz, f); });
    caja0.addEventListener('change', (e) => { e.stopPropagation(); escribir(e, raiz, f); });
  }
  pintar(raiz, f);
}

function pintar(raiz, f) {
  const el = raiz.querySelector('[data-publicar]'), s = estados.get(f.id); if (!el || !s) return;
  if (s.cargado && !s.puede) { el.innerHTML = ''; return; }
  const titulo = `<div style="font-size: 13px; font-weight: 650; color: ${C.mut};">Publicar en Facebook e Instagram</div>`;
  if (!s.cargado) { el.innerHTML = `<div style="display: flex; flex-direction: column; gap: 8px; padding-top: 12px; border-top: 1px solid ${C.raya};">${titulo}<span style="color: ${C.mut}; font-size: 14px;">Revisando la conexión con Meta…</span></div>`; return; }
  const hechas = (s.hechas || []).filter((h) => h.facebook || h.instagram).map((h) => {
    const donde = [h.facebook ? 'Facebook' : '', h.instagram ? 'Instagram' : ''].filter(Boolean);
    const ligas = [h.facebook && h.facebook !== 'si' ? `<a href="${esc(h.facebook)}" target="_blank" rel="noopener" style="color: ${C.acento}; font-weight: 650;">Ver en Facebook</a>` : '',
      h.instagram && h.instagram !== 'si' ? `<a href="${esc(h.instagram)}" target="_blank" rel="noopener" style="color: ${C.acento}; font-weight: 650;">Ver en Instagram</a>` : ''].filter(Boolean).join(' · ');
    return `<div style="font-size: 14px; line-height: 1.5;"><b style="font-weight: 650;">Publicado en ${y(donde)}</b> el ${esc(cuando(h.en))}${h.por ? ` por ${esc(h.por)}` : ''}.${ligas ? `<br>${ligas}` : ''}</div>`; }).join('');
  const falta = !s.listo ? caja(C.ambar, C.ambarF, `<b>Falta la llave de Meta para publicar.</b> La de los mensajes no tiene permiso de publicar${(s.faltan || []).length ? ` (${esc(s.faltan.join(', '))})` : ''}. Eric la hace en Meta Business, en Usuarios del sistema, y la pega en Cloudflare como META_PUBLICAR_TOKEN. Mientras tanto puedes escribir el texto aquí.`) : '';
  const red = (k) => `<label style="display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 0 12px; border: 1px solid #c9c2b2; border-radius: 9px; background: #fff; cursor: pointer; font-size: 15px;">
    <input type="checkbox" data-pub-red="${k}" ${s.redes.includes(k) ? 'checked' : ''} style="width: 20px; height: 20px; margin: 0; accent-color: ${C.acento};">${NOMBRE[k]}</label>`;
  const elegidas = s.redes.map((k) => NOMBRE[k]), largo = s.texto.length;
  const listoP = s.listo && elegidas.length && s.texto.trim() && largo <= MAX && !s.publicando && !s.escribiendo;
  const boton = s.confirmar
    ? `<div style="display: flex; flex-direction: column; gap: 8px;">${caja(C.acento, C.acentoF, `Se publica ahora en ${y(elegidas)} de Dos Búhos, a la vista de todos, con esta imagen y este texto.`)}
       <div style="display: flex; gap: 8px;"><button type="button" data-pub-no style="${btn(false, 'flex: 1 1 0; min-width: 0;')}">Todavía no</button><button type="button" data-pub-si style="${btn(true, 'flex: 1 1 0; min-width: 0;')}">Confirmar y publicar</button></div></div>`
    : `<button type="button" data-pub-ya ${listoP ? '' : 'disabled'} style="${btn(true, `width: 100%;${listoP ? '' : ' opacity: .45; cursor: not-allowed;'}`)}">${s.publicando ? 'Publicando… Instagram tarda unos segundos' : `Publicar en ${y(elegidas) || 'Facebook e Instagram'}`}</button>`;
  const avisos = [s.error ? caja(C.rojo, C.rojoF, esc(s.error)) : '', s.hecho ? caja(C.verde, C.verdeF, s.hecho) : ''].join('');
  el.innerHTML = `<div style="display: flex; flex-direction: column; gap: 10px; padding-top: 12px; border-top: 1px solid ${C.raya};">${titulo}${hechas}${falta}${avisos}
    <div style="display: flex; flex-direction: column; gap: 8px;">${red('facebook')}${red('instagram')}</div>
    <div><label for="pub-texto" style="display: block; font-size: 13px; font-weight: 650; color: ${C.mut}; margin: 0 0 5px;">Texto de la publicación</label>
      <textarea id="pub-texto" data-pub-texto rows="6" style="${campo} resize: vertical;" placeholder="Lo que acompaña a la imagen: qué es, cuándo, cuánto y cómo reservar">${esc(s.texto)}</textarea>
      <div style="display: flex; justify-content: space-between; gap: 8px; margin-top: 4px; font-size: 13px; color: ${largo > MAX ? C.rojo : C.mut};"><span>Instagram no deja ligas en el texto: "dosbuhos.com" se lee pero no se toca.</span><span class="tab" style="white-space: nowrap;">${largo} / ${MAX}</span></div></div>
    <button type="button" data-pub-claude ${s.escribiendo ? 'disabled' : ''} style="${btn(false, 'width: 100%;')}">${s.escribiendo ? 'Claude está escribiendo…' : s.texto ? 'Otra versión con Claude' : 'Escribir el texto con Claude'}</button>
    ${boton}</div>`;
}

async function tocar(e, raiz, f) {
  const s = estados.get(f.id), b = e.target.closest('button'); if (!s || !b || b.disabled) return;
  if (b.hasAttribute('data-pub-claude')) {
    Object.assign(s, { escribiendo: true, error: '', hecho: '' }); pintar(raiz, f);
    try { const j = await api('publicar/texto', { id: f.id }); s.texto = j.texto || s.texto; } catch (err) { s.error = err.message; }
    s.escribiendo = false; pintar(raiz, f); return;
  }
  if (b.hasAttribute('data-pub-ya')) { Object.assign(s, { confirmar: true, error: '', hecho: '' }); pintar(raiz, f); return; }
  if (b.hasAttribute('data-pub-no')) { s.confirmar = false; pintar(raiz, f); return; }
  if (b.hasAttribute('data-pub-si')) {
    Object.assign(s, { confirmar: false, publicando: true, error: '', hecho: '' }); pintar(raiz, f);
    try {
      const j = await api('publicar', { id: f.id, texto: s.texto, redes: s.redes });
      const ligas = [j.facebook ? `<a href="${esc(j.facebook.enlace)}" target="_blank" rel="noopener" style="color: ${C.verde}; font-weight: 650;">Ver en Facebook</a>` : '', j.instagram ? `<a href="${esc(j.instagram.enlace || '#')}" target="_blank" rel="noopener" style="color: ${C.verde}; font-weight: 650;">Ver en Instagram</a>` : ''].filter(Boolean).join(' · ');
      const ok = [j.facebook ? 'Facebook' : '', j.instagram ? 'Instagram' : ''].filter(Boolean);
      s.hecho = ok.length ? `<b>Publicado en ${y(ok)}.</b> ${ligas}` : '';
      s.error = (j.errores || []).join(' ');
      const r = await api(`publicar?id=${f.id}`).catch(() => null); if (r) s.hechas = r.hechas;
    } catch (err) { s.error = err.message; }
    s.publicando = false; pintar(raiz, f);
  }
}

function escribir(e, raiz, f) {
  const s = estados.get(f.id), t = e.target; if (!s) return;
  if (t.matches('[data-pub-texto]')) { s.texto = t.value; s.confirmar = false;
    const n = raiz.querySelector('[data-publicar] .tab'); if (n) { n.textContent = `${s.texto.length} / ${MAX}`; n.parentElement.style.color = s.texto.length > MAX ? C.rojo : C.mut; }
    const ya = raiz.querySelector('[data-pub-ya]'), ok = s.listo && s.redes.length && s.texto.trim() && s.texto.length <= MAX && !s.publicando;
    if (ya) { ya.disabled = !ok; ya.style.opacity = ok ? '' : '.45'; ya.style.cursor = ok ? 'pointer' : 'not-allowed'; }
    return; }
  if (t.matches('[data-pub-red]')) { const k = t.dataset.pubRed; s.redes = t.checked ? [...new Set([...s.redes, k])] : s.redes.filter((x) => x !== k); s.confirmar = false; pintar(raiz, f); }
}
