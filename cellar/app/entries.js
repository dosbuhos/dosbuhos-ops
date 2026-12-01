// Signed results, notes and lab uploads (v1.1). Pairs with entries.css; served next to the main page.
// - "Anotar resultados y notas" on a work order → a NEW signed row in the lot's tab (the order text is never touched).
// - "Agregar nota" (lot page, + Agregar → Nota) → the same form with no order.
// - "Subir lab" (Labs, + Agregar → Subir lab, or inside the form) → PDF/photo to R2, Claude reads it, a person confirms,
//   one record per sample + one row per sample in the lot's tab.
// Talks to the Worker: /api/params, /api/entries, /api/labs/*. Listens for cellar:results / cellar:note / cellar:lab.
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dm = iso => { const [, m, d] = String(iso || '').split('-').map(Number); return d && m ? d + '/' + m : ''; };
  const api = async (path, opts) => { const r = await fetch(path, Object.assign({ credentials: 'same-origin' }, opts || {})); const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.message || 'Error ' + r.status), { status: r.status, code: j.code }); return j; };
  const post = (path, body) => api(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const E = { params: [], labsOn: false, me: {}, lots: [], staff: [], ready: null, moves: [], barrels: [], entries: null, entriesAt: 0, labs: null, labsAt: 0 };

  function toast(msg) {
    let t = $('#enToast'); if (!t) { t = document.createElement('div'); t.id = 'enToast'; t.className = 'en-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 3800);
  }
  // Racking / blending orders (moves): the open ones are matched to their work-order row.
  async function loadMoves() { try { E.moves = (await api('/api/moves')).rows || []; } catch (e) { E.moves = []; } }
  const normT = s => String(s || '').toUpperCase().replace(/\s+/g, ' ').trim();
  function moveFor(o) { if (!o) return null; return E.moves.find(m => m.status === 'open' && m.tab === o.tab && (m.row === +o.row || normT(m.note) === normT(o.note))) || null; }
  // A racking typed as a plain work order (no move record): offer to confirm it so the barrels update.
  const isRackText = o => !!o && !/^RESULTADO/i.test(o.note || '') && /\bTRASEG|\bTRASIEGO|\bRACK/i.test(o.note || '');
  function guessRack(o) {
    const u = String(o.ubi || '').toUpperCase(), n = String(o.note || '').toUpperCase().replace(/\s+/g, ' ');
    if (u.includes('→')) { const [a, b] = u.split('→'); return { from: a.trim(), to: b.trim() }; }
    const V = '(?:BBLS?|BARRICAS?|TANQUE|TK|VC|PUNCH|PUNCHEON|GARBELLOTTO|ANFORA|ÁNFORA)';
    const m = new RegExp('\\bDE(?:L| LA| LAS| LOS)?\\s+(' + V + '[^,.;()]*?)\\s+(?:AL|A LA|A LAS|A LOS|A)\\s+(' + V + '[^,.;()]*)').exec(n);
    if (m) return { from: m[1].trim(), to: m[2].trim() };
    return { from: u, to: '' };
  }
  function adoptFor(o) { if (!isRackText(o)) return null; const g = guessRack(o); return { adopt: true, kind: 'rack', tab: o.tab, row: +o.row, note: o.note, lot: o.lot || '', from: g.from, to: /NEUTRA|\?/.test(g.to) ? '' : g.to }; }
  window.cellarMoveFor = moveFor;
  loadMoves();
  function load() {
    if (E.ready) return E.ready;
    E.ready = Promise.all([
      api('/api/params').then(j => { E.params = j.params || []; E.labsOn = !!j.labs; }),
      api('/api/me').then(j => { E.me = j || {}; }).catch(() => {}),
      api('/api/db/lots').then(j => { E.lots = (j.rows || []).map(r => Object.assign({ id: r.id }, r.data)); }).catch(() => {}),
      loadMoves(),
      api('/api/db/staff').then(j => { E.staff = (j.rows || []).map(r => Object.assign({ id: r.id }, r.data)).filter(s => s.active !== false); }).catch(() => {}),
    ]).catch(e => { E.ready = null; throw e; });
    return E.ready;
  }
  // Tabs people can write to, labelled by wine: "Chenin (tank wine) · L11 - CB".
  function tabOptions(sel) {
    const seen = new Map();
    for (const l of E.lots) for (const s of (l.sheet || [])) { if (!s.tab) continue; const name = l.id === 'all' ? 'Bodega (todos)' : l.name, cur = seen.get(s.tab); if (l.id === 'all' || cur === 'Bodega (todos)') seen.set(s.tab, 'Bodega (todos)'); else seen.set(s.tab, (cur ? cur + ' / ' : '') + name); }
    const tabs = [...seen.keys()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    return `<option value="">Elige el vino / lote…</option>` + tabs.map(t => `<option value="${esc(t)}"${t === sel ? ' selected' : ''}>${esc(seen.get(t))} · ${esc(t)}</option>`).join('');
  }
  // Quick lot picker: search box + big buttons, recently used first.
  const GC = { red: '#7a1f2b', rose: '#e0849a', white: '#d8b43c', orange: '#d9822b', sparkling: '#7fa7b8' };
  const RECENT_K = 'cellar.notelots';
  const recentTabs = () => { try { return JSON.parse(localStorage.getItem(RECENT_K) || '[]'); } catch (e) { return []; } };
  const rememberTab = t => { try { localStorage.setItem(RECENT_K, JSON.stringify([t].concat(recentTabs().filter(x => x !== t)).slice(0, 6))); } catch (e) {} };
  function lotTabs() {
    const m = new Map();
    for (const l of E.lots) for (const s of (l.sheet || [])) {
      if (!s.tab || l.archived || s.archived) continue; const cur = m.get(s.tab);
      const name = l.id === 'all' ? 'Bodega (todos)' : l.name;
      if (l.id === 'all') { if (cur) cur.name = name, cur.group = l.group || ''; else m.set(s.tab, { tab: s.tab, name, group: l.group || '', ubi: '' }); } else if (cur) { if (cur.name !== 'Bodega (todos)') cur.name += ' / ' + name; } else m.set(s.tab, { tab: s.tab, name, group: l.group || '', ubi: l.ubi || '' });
    }
    return [...m.values()].sort((a, b) => a.tab.localeCompare(b.tab, undefined, { numeric: true }));
  }
  function lotPicker(sel) {
    const all = lotTabs(), rec = recentTabs().filter(t => all.some(x => x.tab === t));
    const btn = x => `<button type="button" class="en-lot" data-lt="${esc(x.tab)}" aria-pressed="${x.tab === sel}" style="--c:${GC[x.group] || '#9aa5b1'}"><b>${esc(x.name)}</b><small>${esc(x.tab)}</small></button>`;
    return `<input type="hidden" id="enTab" value="${esc(sel || '')}">
      <input type="search" class="en-lotq" placeholder="Buscar: chenin, L21, tanque 6…" aria-label="Buscar vino o lote" autocomplete="off">
      ${rec.length ? `<div class="en-lotlab">Recientes</div><div class="en-lots en-rec">${rec.map(t => btn(all.find(x => x.tab === t))).join('')}</div><div class="en-lotlab">Todos</div>` : ''}
      <div class="en-lots en-all">${all.map(btn).join('')}</div>`;
  }
  const tabOfLot = id => { const l = E.lots.find(x => x.id === id); return l && (l.sheet || [])[0] ? l.sheet[0].tab : ''; };
  // Signer chips: who did the work. Pre-picked from the login (P/J → both).
  function signerTag(s) { const a = (s.aliases || []).find(x => String(x).length <= 2); return String(a || s.tag || s.name).toUpperCase(); }
  function signerChips(pre) {
    const want = String(pre || '').toUpperCase().split(/\s*[\/+,&]\s*/).filter(Boolean);
    const list = E.staff.slice().sort((a, b) => (a.role === 'receiver' ? 0 : 1) - (b.role === 'receiver' ? 0 : 1) || (a.order || 0) - (b.order || 0));
    const chips = list.map(s => { const t = signerTag(s), on = want.includes(t) || want.includes(String(s.tag).toUpperCase()); return `<button type="button" class="en-chip" data-sig="${esc(t)}" aria-pressed="${on}">${esc(s.name)}</button>`; });
    const known = list.map(signerTag).concat(list.map(s => String(s.tag).toUpperCase()));
    const other = want.filter(w => !known.includes(w)).join('/');
    return chips.join('') + `<input class="en-sig-other" placeholder="Otro (iniciales)" value="${esc(other)}" aria-label="Otra persona (iniciales)">`;
  }
  const signerValue = root => { const v = $$('.en-chip[aria-pressed="true"]', root).map(b => b.dataset.sig); const o = $('.en-sig-other', root).value.trim().toUpperCase(); if (o) v.push(o); return v.join('/'); };

  // ---------- results / note form ----------
  function paramBox(p, val) {
    return `<label class="en-p"><span>${esc(p.label)}${p.unit ? ` <small>${esc(p.unit)}</small>` : ''}</span><input data-pk="${esc(p.k)}" ${p.type === 'text' ? 'type="text"' : 'inputmode="decimal"'} value="${esc(val || '')}" autocomplete="off"></label>`;
  }
  function otherRow(o) { return `<div class="en-other"><input placeholder="Parámetro" value="${esc(o && o.name || '')}" data-o="name"><input placeholder="Valor" inputmode="decimal" value="${esc(o && o.value || '')}" data-o="value"><input placeholder="Unidad" value="${esc(o && o.unit || '')}" data-o="unit"><button type="button" class="en-x" data-odel aria-label="Quitar">×</button></div>`; }
  let F = null; // the open form: { order, tab, lot }
  async function openForm(ctx) {
    try { await load(); } catch (e) { toast('No se pudo abrir: ' + e.message); return; }
    F = ctx;
    const o = ctx.order;
    if (o) await loadMoves();
    const MV = moveFor(o) || adoptFor(o); F.move = MV;
    let ov = $('#enSheet');
    if (!ov) { ov = document.createElement('div'); ov.className = 'overlay en-ov'; ov.id = 'enSheet'; document.body.appendChild(ov); ov.addEventListener('click', e => { if (e.target === ov) guardClose($('form', ov), closeForm); }); }
    const core = E.params.filter(p => p.core), more = E.params.filter(p => !p.core);
    const pre = (E.me && E.me.initials) || '';
    ov.innerHTML = `<form class="sheet en-form" novalidate>
      <h2>${o ? 'Anotar resultados y notas' : 'Agregar nota'}</h2>${XBTN}
      ${o ? `<div class="xo-where"><b>${esc(o.wine || o.tab)}</b> · ${esc(o.tab)} · fila ${esc(o.row)}</div><div class="rs-task en-order">${esc(o.note)}</div>`
        : `<div class="field en-lotf"><label>Vino / lote <span class="ed-hint">obligatorio · lo de toda la bodega va en «Bodega (todos)»</span></label>${lotPicker(ctx.tab || tabOfLot(ctx.lot) || '')}</div>`}
      ${MV ? moveSection(MV) : ''}
      <div class="field"${MV ? ' hidden' : ''}><label for="enUbi">Vasija(s) <span class="ed-hint">tanque, barrica… (si es por barrica, anota cuál)</span></label><input id="enUbi" value="${esc(o ? o.ubi || '' : '')}" placeholder="BBL 101, VC-05…" autocomplete="off"></div>
      <div class="field"><label>¿Quién lo hizo? <span class="ed-hint">obligatorio · toca una o más personas</span></label><div class="en-sig">${signerChips(pre)}</div></div>
      <div class="field"><label for="enNote">Notas / cata <span class="ed-hint">olor, sabor, lo que se vio, decisiones</span></label><textarea id="enNote" rows="4" maxlength="1500" placeholder="Ej.: TAMBO 01 LIMPIO, CÍTRICO. TAMBO 02 LIGERA CEBOLLA → NO TRASEGAR"></textarea></div>
      <div class="rs-lbl">Mediciones <span class="ed-hint">solo lo que se midió</span></div>
      <div class="en-grid">${core.map(p => paramBox(p)).join('')}</div>
      <details class="en-more"><summary>Laboratorio completo</summary>
        <div class="en-grid">${more.map(p => paramBox(p)).join('')}</div>
        <div class="en-others"></div>
        <button type="button" class="btn sm" data-oadd>+ otro parámetro</button>
      </details>
      ${o && E.labsOn ? `<div class="en-file"><label class="btn sm en-up">📷 Agregar fotos<input type="file" accept="image/*" multiple hidden data-wop></label><span class="en-wopn"></span></div>` : ''}
      <div class="en-file">${E.labsOn ? `<label class="btn sm en-up">Subir hoja de lab (PDF o foto)<input type="file" accept="application/pdf,image/*" hidden data-fup></label><span class="en-fname"></span>` : `<small class="en-hint">Subida de laboratorio aún no activada.</small>`}</div>
      ${o && !o.ini ? `<label class="rs-done"><input type="checkbox" id="enDone" checked> Marcar la orden como hecha</label>` : ''}
      <div class="err" id="enErr" role="alert"></div>
      <div class="actions"><span></span><div class="right"><button type="button" class="btn" data-cancel>Cancelar</button><button type="submit" class="btn primary" id="enSave">Guardar</button></div></div>
    </form>`;
    ov.hidden = false;
    document.documentElement.classList.add('m-modal');
    const form = $('form', ov);
    form.addEventListener('click', e => {
      const lt = e.target.closest('[data-lt]'); if (lt) {
        $('#enTab').value = lt.dataset.lt;
        $$('[data-lt]', form).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lt === lt.dataset.lt)));
        const x = lotTabs().find(t => t.tab === lt.dataset.lt); if (x && x.ubi) $('#enUbi').placeholder = x.ubi;
        return;
      }
      const c = e.target.closest('.en-chip'); if (c) { c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true')); return; }
      if (e.target.closest('[data-oadd]')) { $('.en-others', form).insertAdjacentHTML('beforeend', otherRow()); $('.en-others .en-other:last-child input', form).focus(); return; }
      const d = e.target.closest('[data-odel]'); if (d) { d.parentElement.remove(); return; }
      if (e.target.closest('[data-cancel]')) closeForm();
      if (e.target.closest('[data-dadd]')) { $('.mv-dest', form).insertAdjacentHTML('beforeend', destRow('', '')); $('.mv-dest .mv-d:last-child input', form).focus(); return; }
      if (e.target.closest('[data-fadd]')) { $('.mv-fmts', form).insertAdjacentHTML('beforeend', fmtRow(375, '')); $('.mv-fmts .mv-f:last-child input', form).focus(); return; }
      const dd = e.target.closest('[data-ddel]'); if (dd) { dd.parentElement.remove(); calcBl(); return; }
    });
    // Liters bottled: suggested from bottles × size until someone types their own number.
    const calcBl = () => { const bl = $('[data-bl]', form); if (!bl) return; const l = $$('.mv-f', form).reduce((s, r) => s + (+$('[data-fml]', r).value || 0) * (+$('[data-fn]', r).value.replace(/[.,\s]/g, '') || 0), 0) / 1000; bl.placeholder = l ? (Math.round(l * 10) / 10) + ' (calculado)' : 'se calcula'; };
    form.addEventListener('input', e => { if (e.target.matches('[data-fn]')) calcBl(); });
    form.addEventListener('change', e => { if (e.target.name === 'mvsrc') $('.mv-left', form).hidden = e.target.value !== 'left'; if (e.target.matches('[data-fml]')) calcBl(); });
    // Photos for this order: shrunk on the phone (max 1600 px) and uploaded right away, tied to the Excellovint row
    const wop = $('[data-wop]', form);
    if (wop) wop.addEventListener('change', async () => {
      const files = [...wop.files]; if (!files.length) return; const st = $('.en-wopn', form); let ok = 0;
      for (const f of files) { st.textContent = 'Subiendo ' + (ok + 1) + ' de ' + files.length + '…';
        try { const blob = await shrink(f); await api('/api/wophotos?tab=' + encodeURIComponent(o.tab) + '&row=' + o.row + '&name=' + encodeURIComponent(f.name || 'foto'), { method: 'POST', headers: { 'content-type': blob.type }, body: blob }); ok++; }
        catch (err) { st.textContent = 'No se subió ' + (f.name || 'la foto') + ': ' + err.message; return; } }
      st.textContent = ok + (ok === 1 ? ' foto agregada ✓' : ' fotos agregadas ✓'); E.photosAt = 0; decorateOrders();
    });
    const fup = $('[data-fup]', form);
    if (fup) fup.addEventListener('change', async () => {
      const f = fup.files[0]; if (!f) return;
      $('.en-fname', form).textContent = 'Subiendo ' + f.name + '…';
      try {
        const up = await uploadFile(f); F.pdf = up.hash;
        $('.en-fname', form).innerHTML = `✓ ${esc(f.name)}${/pdf/i.test(up.type) ? ` · <button type="button" class="btn sm" data-readlab="${esc(up.hash)}">Leer con Claude y guardar por muestra</button>` : ''}`;
      } catch (e) { $('.en-fname', form).textContent = e.message; }
    });
    form.addEventListener('click', e => { const r = e.target.closest('[data-readlab]'); if (r) { const h = r.dataset.readlab; closeForm(); openLab({ hash: h }); } });
    form.addEventListener('submit', e => { e.preventDefault(); saveForm(form); });
    const lq = $('.en-lotq', form);
    if (lq) lq.addEventListener('input', () => { const q = lq.value.trim().toLowerCase(); $$('.en-all [data-lt]', form).forEach(b => { b.hidden = !!q && !b.textContent.toLowerCase().includes(q); }); const r = $('.en-rec', form); if (r) { r.hidden = !!q; r.previousElementSibling.hidden = !!q; } });
    setTimeout(() => { const f = o ? $('#enNote') : null; if (f) f.focus(); }, 30);
  }
  function destRow(v, l) { return `<div class="mv-d"><input data-dv placeholder="BBL 60 / TANQUE 6" value="${esc(v)}" autocomplete="off" aria-label="Vasija"><input data-dl inputmode="decimal" placeholder="Litros" value="${esc(l)}" aria-label="Litros"><button type="button" class="en-x" data-ddel aria-label="Quitar">×</button></div>`; }
  // "BBL 60, 61 Y TANQUE 6" → ["BBL 60", "BBL 61", "TANQUE 6"]
  function splitVessels(t) {
    let pre = ''; return String(t || '').toUpperCase().split(/\s*(?:,|\+|\bY\b|&|;)\s*/).map(x => x.trim()).filter(Boolean).map(x => {
      const m = x.match(/^(BBLS?|BARRICAS?|TANQUES?|TK|VC)[\s-]*(.*)$/); if (m) { pre = m[1].replace(/S$/, '') === 'BBL' || /^BARRICA/.test(m[1]) ? 'BBL ' : ''; return x; }
      return /^\d{1,3}$/.test(x) && pre ? pre + x : x;
    });
  }
  const FMT = [[750, '750 mL'], [375, '375 mL'], [500, '500 mL'], [1500, '1.5 L']];
  const fmtRow = (ml, n) => `<div class="mv-d mv-f"><select data-fml aria-label="Formato">${FMT.map(([v, l]) => `<option value="${v}"${+ml === v ? ' selected' : ''}>${l}</option>`).join('')}</select><input data-fn inputmode="numeric" placeholder="Botellas" value="${esc(n || '')}" aria-label="Botellas"><button type="button" class="en-x" data-ddel aria-label="Quitar">×</button></div>`;
  function bottleSection(mv) {
    const b = mv.bottle || {};
    return `<div class="mv-box"><b>Es un embotellado.</b> Para cerrarlo anota cuántas botellas salieron y de qué tamaño, los litros embotellados y la merma. Si el origen queda vacío, el vino pasa a «Embotellado».
      <div class="mv-lbl">Botellas</div><div class="mv-dest mv-fmts">${fmtRow(b.format || 750, '')}</div>
      <button type="button" class="btn sm" data-fadd>+ otro formato</button>
      <div class="en-row2"><label>Litros embotellados<input data-bl inputmode="decimal" placeholder="se calcula"></label><label>Merma (lías + filtro), L<input data-bloss inputmode="decimal" placeholder="0"></label></div>
      <div class="en-row2"><label>SO₂ libre al embotellar<input data-bfs inputmode="decimal" placeholder="mg/L"></label><label>SO₂ total<input data-bts inputmode="decimal" placeholder="mg/L"></label></div>
      <label>Lote de la etiqueta <span class="ed-hint">opcional</span><input data-blot autocomplete="off" placeholder="L15-2611"></label>
      <div class="mv-lbl">¿Cómo quedó el origen (${esc(mv.from || '—')})?</div>
      <label class="mv-r"><input type="radio" name="mvsrc" value="empty" checked> Vacío (todo el vino quedó en botella)</label>
      <label class="mv-r"><input type="radio" name="mvsrc" value="left"> Quedó vino</label>
      <label class="mv-left" hidden>Litros que quedaron <input data-left inputmode="decimal" placeholder="L"></label></div>`;
  }
  function moveSection(mv) {
    if (mv.kind === 'bottle') return bottleSection(mv);
    if (mv.adopt) {
      const dests = splitVessels(mv.to);
      return `<div class="mv-box"><b>Es un trasiego.</b> Confirma de dónde a dónde y los litros: las barricas se actualizan solas en la app (origen vacío, destino lleno con este vino).
      <label class="mv-lbl" for="mvFrom">Vasija de origen</label><input id="mvFrom" data-mvfrom value="${esc(mv.from)}" placeholder="BBL 256 / TANQUE 6" autocomplete="off">
      <div class="mv-lbl">Vasijas de destino</div><div class="mv-dest">${(dests.length ? dests : ['']).map(v => destRow(v, '')).join('')}</div>
      <button type="button" class="btn sm" data-dadd>+ vasija</button>
      <div class="mv-lbl">¿Cómo quedó el origen?</div>
      <label class="mv-r"><input type="radio" name="mvsrc" value="empty" checked> Vacío</label>
      <label class="mv-r"><input type="radio" name="mvsrc" value="left"> Quedó vino</label>
      <label class="mv-left" hidden>Litros que quedaron <input data-left inputmode="decimal" placeholder="L"></label>
      <label class="mv-r"><input type="checkbox" data-mvwhole> Se movió todo el vino del lote (cambia su ubicación)</label>
      <label class="mv-r"><input type="checkbox" data-mvskip> No fue un trasiego: no cambiar barricas</label></div>`;
    }
    const kind = mv.kind === 'blend' ? 'mezcla' : 'trasiego';
    const dests = splitVessels(mv.to);
    return `<div class="mv-box"><b>Es una ${kind}.</b> Para cerrarla anota dónde quedó el vino: cada vasija con sus litros reales.${mv.kind === 'blend' ? ` Al cerrar, ${esc((mv.parents || []).map(p => p.tab).join(', '))} se archiva y sigue en ${esc(mv.tab)}.` : ''}
      <div class="mv-lbl">Vasijas de destino</div><div class="mv-dest">${(dests.length ? dests : ['']).map(v => destRow(v, '')).join('')}</div>
      <button type="button" class="btn sm" data-dadd>+ vasija</button>
      <div class="mv-lbl">¿Cómo quedó el origen (${esc(mv.from || (mv.parents || []).map(p => p.vessels).join(', ') || '—')})?</div>
      <label class="mv-r"><input type="radio" name="mvsrc" value="empty" checked> Vacío</label>
      <label class="mv-r"><input type="radio" name="mvsrc" value="left"> Quedó vino</label>
      <label class="mv-left" hidden>Litros que quedaron <input data-left inputmode="decimal" placeholder="L"></label></div>`;
  }
  async function saveBottle(form, x) {
    const err = $('#enErr'), btn = $('#enSave'), mv = F.move;
    const formats = $$('.mv-f', form).map(r => ({ ml: $('[data-fml]', r).value, bottles: $('[data-fn]', r).value.trim().replace(/[.,\s]/g, '') })).filter(f => f.bottles);
    if (!formats.length || formats.some(f => !(+f.bottles > 0))) { err.textContent = 'Anota cuántas botellas salieron (o quita las filas vacías).'; return; }
    const src = (form.querySelector('[name="mvsrc"]:checked') || {}).value || 'empty', left = ($('[data-left]', form) || {}).value || '';
    if (src === 'left' && !(+String(left).replace(',', '.') > 0)) { err.textContent = 'Anota cuántos litros quedaron en el origen.'; return; }
    const g = sel => (($(sel, form) || {}).value || '').trim().replace(',', '.');
    btn.disabled = true; btn.textContent = 'Guardando…';
    try {
      const r = await post('/api/moves/complete', { id: mv.id, signer: x.signer, formats, liters: g('[data-bl]'), loss: g('[data-bloss]'), fso2: g('[data-bfs]'), tso2: g('[data-bts]'), lotno: g('[data-blot]'), source: src, left, note: x.note });
      await loadMoves(); E.entriesAt = 0; closeForm();
      toast('Embotellado cerrado · ' + r.bottles + ' botellas · ' + r.total + ' L' + (r.bottled ? ' · el vino pasa a Embotellado' : ''));
      window.dispatchEvent(new CustomEvent('cellar:refresh')); window.dispatchEvent(new CustomEvent('cellar:lotschanged'));
      setTimeout(decorateOrders, 400); refreshLotPanels();
    } catch (e) { err.textContent = e.message; } finally { btn.disabled = false; btn.textContent = 'Guardar'; }
  }
  async function saveMove(form, x) {
    if (F.move && F.move.kind === 'bottle') return saveBottle(form, x);
    const err = $('#enErr'), btn = $('#enSave'), mv = F.move;
    const dest = $$('.mv-d', form).map(r => ({ vessel: $('[data-dv]', r).value.trim(), liters: $('[data-dl]', r).value.trim().replace(',', '.') })).filter(d => d.vessel || d.liters);
    if (!dest.length || dest.some(d => !d.vessel || !(+d.liters > 0))) { err.textContent = 'Anota cada vasija de destino con sus litros (o quita las filas vacías).'; return; }
    const src = (form.querySelector('[name="mvsrc"]:checked') || {}).value || 'empty', left = ($('[data-left]', form) || {}).value || '';
    if (src === 'left' && !(+String(left).replace(',', '.') > 0)) { err.textContent = 'Anota cuántos litros quedaron en el origen.'; return; }
    btn.disabled = true; btn.textContent = 'Guardando…';
    try {
      let r;
      if (mv.adopt) {
        const from = (($('[data-mvfrom]', form) || {}).value || '').trim();
        if (!from) { err.textContent = 'Anota de dónde salió el vino (vasija de origen).'; btn.disabled = false; btn.textContent = 'Guardar'; return; }
        r = await post('/api/moves/adopt', { tab: mv.tab, row: mv.row, lot: mv.lot, from, whole: !!($('[data-mvwhole]', form) || {}).checked, signer: x.signer, dest, source: src, left, note: x.note });
        mv.lot = r.master || mv.lot;
      } else r = await post('/api/moves/complete', { id: mv.id, signer: x.signer, dest, source: src, left, note: x.note });
      // Extra measurements typed in the same form go in their own signed row.
      if (Object.keys(x.values).length || x.others.length) { try { await post('/api/entries', { kind: 'result', tab: mv.tab, lot: mv.lot, ubi: dest.map(d => d.vessel).join(', '), values: x.values, others: x.others, note: '', signer: x.signer, order: { tab: mv.tab, row: mv.row, note: mv.note } }); } catch (e) {} }
      await loadMoves(); E.entriesAt = 0; closeForm();
      toast((mv.kind === 'blend' ? 'Mezcla cerrada' : 'Trasiego cerrado') + ' · ' + r.total + ' L' + (r.archived && r.archived.length ? ' · archivado: ' + r.archived.join(', ') : '') + (r.barrels && r.barrels.length ? ' · barricas: ' + r.barrels.join(', ') : ''));
      window.dispatchEvent(new CustomEvent('cellar:refresh')); window.dispatchEvent(new CustomEvent('cellar:lotschanged'));
      setTimeout(decorateOrders, 400); refreshLotPanels();
    } catch (e) { err.textContent = e.message; } finally { btn.disabled = false; btn.textContent = 'Guardar'; }
  }

  // ---------- new racking / blending order (Eric and Diane) ----------
  const tabShort = t => String(t || '').toUpperCase().replace(/\s*-\s*/g, ' ').replace(/\s+/g, ' ').trim();
  const ubiOnly = u => String(u || '').split(/\s+[·→]\s+/)[0];
  async function openMove() {
    try { await load(); } catch (e) { toast('No se pudo abrir: ' + e.message); return; }
    try { E.barrels = ((await api('/api/db/barrels')).rows || []).map(r => Object.assign({ id: r.id }, r.data)); } catch (e) { E.barrels = []; }
    const lots = E.lots.filter(l => !l.archived && !l.bottled && l.group !== 'routine' && (l.sheet || []).some(s => s.tab && !s.archived))
      .sort((a, b) => String(a.sheet[0].tab).localeCompare(String(b.sheet[0].tab), undefined, { numeric: true }));
    const M = { kind: 'rack', sel: [], master: '', name: '', nameEdited: false };
    let ov = $('#mvSheet');
    if (!ov) { ov = document.createElement('div'); ov.className = 'overlay en-ov'; ov.id = 'mvSheet'; document.body.appendChild(ov); ov.addEventListener('click', e => { if (e.target === ov) guardClose($('form', ov), () => { ov.hidden = true; document.documentElement.classList.remove('m-modal'); }); }); }
    const close = () => { ov.hidden = true; document.documentElement.classList.remove('m-modal'); };
    const tabOf = l => l.sheet.find(s => !s.archived).tab;
    const empties = E.barrels.filter(b => !b.lot && b.fill !== 'full' && b.status !== 'confirm').sort((a, b) => (+a.code || 0) - (+b.code || 0)).slice(0, 24);
    const staffChips = E.staff.slice().sort((a, b) => (a.role === 'receiver' ? 0 : 1) - (b.role === 'receiver' ? 0 : 1) || (a.order || 0) - (b.order || 0))
      .map(s => `<button type="button" class="en-chip" data-mas="${esc(signerTag(s))}" aria-pressed="${['P', 'J'].includes(signerTag(s))}">${esc(s.name)}</button>`).join('');
    const today = new Date(Date.now() - 6 * 3600e3).toISOString().slice(0, 10);
    ov.innerHTML = `<form class="sheet en-form mv-form" novalidate>
      <h2>Trasiego · mezcla · embotellado</h2>${XBTN}
      <div class="en-sig" role="group" aria-label="Tipo"><button type="button" class="en-chip" data-mk="rack" aria-pressed="true">Trasiego<small> · un vino a otra vasija</small></button><button type="button" class="en-chip" data-mk="blend" aria-pressed="false">Mezcla<small> · juntar lotes</small></button><button type="button" class="en-chip" data-mk="bottle" aria-pressed="false">Embotellado<small> · a botellas</small></button></div>
      <div class="field"><label>Vino(s) <span class="ed-hint mv-hint">toca el vino que se mueve</span></label>
        <input type="search" class="en-lotq" placeholder="Buscar: rosé, L15…" autocomplete="off">
        <div class="en-lots en-all">${lots.map(l => `<button type="button" class="en-lot" data-ml="${esc(l.id)}" aria-pressed="false" style="--c:${GC[l.group] || '#9aa5b1'}"><b>${esc(l.name)}</b><small>${esc(tabOf(l))}${l.ubi ? ' · ' + esc(ubiOnly(l.ubi)) : ''}</small></button>`).join('')}</div></div>
      <div class="mv-sel"></div>
      <div class="field mv-namef" hidden><label for="mvName">Nombre del lote mezclado <span class="ed-hint">se propone solo; puedes cambiarlo</span></label><input id="mvName" autocomplete="off"></div>
      <div class="mv-btl" hidden>
        <div class="en-row2"><label>Formato<select id="mvFmt"><option value="750" selected>750 mL</option><option value="375">375 mL</option><option value="500">500 mL</option><option value="1500">1.5 L</option></select></label><label>Botellas aprox.<input id="mvBot" inputmode="numeric" placeholder="1,040"></label></div>
        <div class="en-row2"><label>Cierre<select id="mvClo"><option>Corcho</option><option>Rosca</option><option>Corcholata</option><option>Otro</option></select></label><label>Filtración<select id="mvFil"><option value="none">Sin filtrar</option><option value="pad">Placas (ligera)</option><option value="sterile">Estéril 0.45 µm</option><option value="both" selected>Placas + estéril</option></select></label></div>
        <label class="mv-so2">SO₂ libre meta al embotellar (mg/L) <span class="ed-hint">opcional</span><input id="mvSo2" inputmode="decimal" placeholder="28"></label>
      </div>
      <div class="field mv-tof"><label for="mvTo">¿A dónde va? <span class="ed-hint">vasijas de destino</span></label><input id="mvTo" placeholder="BBL 60, 61 · TANQUE 6" autocomplete="off">
        ${empties.length ? `<div class="mv-empties"><small class="en-hint">Barricas vacías:</small> ${empties.map(b => `<button type="button" class="cr-chipmini" data-eb="${esc(b.code)}">${esc(b.code)}</button>`).join('')}</div>` : ''}</div>
      <div class="en-row2"><label>Fecha<input type="date" id="mvDate" value="${today}"></label><label>Prioridad<select id="mvPri"><option>URGENT</option><option selected>HIGH</option><option>NORMAL</option><option>LOW</option></select></label></div>
      <div class="field"><label>Asignar a</label><div class="en-sig">${staffChips}</div></div>
      <div class="field"><label for="mvExtra">Indicaciones extra <span class="ed-hint">opcional</span></label><textarea id="mvExtra" rows="2" maxlength="400"></textarea></div>
      <div class="err" id="mvErr" role="alert"></div>
      <div class="actions"><span></span><div class="right"><button type="button" class="btn" data-mvc>Cancelar</button><button type="submit" class="btn primary" id="mvSave">Crear orden</button></div></div>
    </form>`;
    ov.hidden = false; document.documentElement.classList.add('m-modal');
    const f = $('form', ov);
    const lotById = id => lots.find(l => l.id === id);
    const autoName = () => { const ms = lotById(M.master); if (!ms) return ''; return [tabShort(tabOf(ms))].concat(M.sel.filter(id => id !== M.master).map(id => tabShort(tabOf(lotById(id))))).join(' + '); };
    const drawSel = () => {
      $$('[data-ml]', f).forEach(b => b.setAttribute('aria-pressed', String(M.sel.includes(b.dataset.ml))));
      if (M.sel.length && !M.sel.includes(M.master)) M.master = M.sel[0];
      const keep = {}; $$('.mv-row', f).forEach(r => { keep[r.dataset.lot] = { v: $('[data-fv]', r).value, l: $('[data-fl]', r).value }; });
      $('.mv-sel', f).innerHTML = M.sel.map(id => { const l = lotById(id), k = keep[id] || { v: ubiOnly(l.ubi), l: l.vol || '' };
        return `<div class="mv-row" data-lot="${esc(id)}"><div class="mv-rh"><b>${esc(l.name)}</b> <small>${esc(tabOf(l))}</small>${M.kind === 'blend' ? `<label class="mv-r"><input type="radio" name="mvm" value="${esc(id)}"${id === M.master ? ' checked' : ''}> Maestro</label>` : ''}</div>
          <div class="en-row2"><label>Desde (vasijas)<input data-fv value="${esc(k.v)}" placeholder="BBL 44, 48"></label><label>Litros aprox.<input data-fl inputmode="decimal" value="${esc(k.l)}"></label></div></div>`; }).join('');
      $('.mv-namef', f).hidden = M.kind !== 'blend';
      $('.mv-tof', f).hidden = M.kind === 'bottle'; $('.mv-btl', f).hidden = M.kind !== 'bottle';
      if (M.kind === 'bottle') { const r = $('.mv-row [data-fl]', f), n = $('#mvBot', f); if (r && r.value && !n.dataset.ed) n.value = Math.floor(+r.value * 1000 / (+$('#mvFmt', f).value || 750)) || ''; }
      if (M.kind === 'blend' && !M.nameEdited) $('#mvName', f).value = autoName();
      $('.mv-hint', f).textContent = M.kind === 'blend' ? 'toca dos o más vinos; elige cuál es el maestro (se queda con su pestaña)' : M.kind === 'bottle' ? 'toca el vino que se embotella' : 'toca el vino que se mueve';
    };
    f.addEventListener('click', e => {
      const k = e.target.closest('[data-mk]'); if (k) { M.kind = k.dataset.mk; $$('[data-mk]', f).forEach(b => b.setAttribute('aria-pressed', String(b === k))); if (M.kind !== 'blend') M.sel = M.sel.slice(0, 1); drawSel(); return; }
      const l = e.target.closest('[data-ml]'); if (l) { const id = l.dataset.ml; if (M.kind !== 'blend') M.sel = M.sel[0] === id ? [] : [id]; else M.sel = M.sel.includes(id) ? M.sel.filter(x => x !== id) : M.sel.concat(id); drawSel(); return; }
      const eb = e.target.closest('[data-eb]'); if (eb) { const t = $('#mvTo', f); const cur = t.value.trim(); t.value = cur ? cur + ', ' + (/BBL/i.test(cur) ? '' : 'BBL ') + eb.dataset.eb : 'BBL ' + eb.dataset.eb; eb.disabled = true; return; }
      const a = e.target.closest('[data-mas]'); if (a) { a.setAttribute('aria-pressed', String(a.getAttribute('aria-pressed') !== 'true')); return; }
      if (e.target.closest('[data-mvc]')) close();
    });
    const drawBot = () => { const r = $('.mv-row [data-fl]', f), n = $('#mvBot', f); if (r && r.value && !n.dataset.ed) n.value = Math.floor(+String(r.value).replace(',', '.') * 1000 / (+$('#mvFmt', f).value || 750)) || ''; };
    f.addEventListener('change', e => { if (e.target.name === 'mvm') { M.master = e.target.value; drawSel(); } if (e.target.id === 'mvFmt') drawBot(); });
    f.addEventListener('input', e => { if (e.target.id === 'mvName') M.nameEdited = true; if (e.target.id === 'mvBot') e.target.dataset.ed = '1'; if (e.target.matches('[data-fl]') && M.kind === 'bottle') drawBot(); if (e.target.classList.contains('en-lotq')) { const q = e.target.value.trim().toLowerCase(); $$('[data-ml]', f).forEach(b => { b.hidden = !!q && !b.textContent.toLowerCase().includes(q); }); } });
    f.addEventListener('submit', async e => {
      e.preventDefault(); const err = $('#mvErr', f), btn = $('#mvSave', f); err.textContent = '';
      if (!M.sel.length) { err.textContent = 'Elige el vino.'; return; }
      if (M.kind === 'blend' && M.sel.length < 2) { err.textContent = 'Para una mezcla elige dos o más vinos.'; return; }
      const to = M.kind === 'bottle' ? 'BOTELLAS' : $('#mvTo', f).value.trim(); if (!to) { err.textContent = 'Falta a dónde va el vino.'; return; }
      const asig = $$('[data-mas][aria-pressed="true"]', f).map(b => b.dataset.mas).join('/'); if (!asig) { err.textContent = 'Asigna a alguien.'; return; }
      const row = id => { const r = $(`.mv-row[data-lot="${CSS.escape(id)}"]`, f); return { v: $('[data-fv]', r).value.trim(), l: $('[data-fl]', r).value.trim() }; };
      const ms = lotById(M.master), mr = row(M.master);
      if (M.kind === 'bottle' && !mr.v) { err.textContent = 'Anota de qué vasijas sale el vino.'; return; }
      const body = { kind: M.kind, lot: ms.id, masterTab: tabOf(ms), from: mr.v, liters: mr.l, to, date: $('#mvDate', f).value, pri: $('#mvPri', f).value, asig, extra: $('#mvExtra', f).value.trim(),
        bottle: M.kind === 'bottle' ? { format: $('#mvFmt', f).value, bottles: $('#mvBot', f).value, closure: $('#mvClo', f).value, filter: $('#mvFil', f).value, so2: $('#mvSo2', f).value } : null,
        name: M.kind === 'blend' ? $('#mvName', f).value.trim() : '', parents: M.kind === 'blend' ? M.sel.filter(id => id !== M.master).map(id => { const r = row(id); return { lot: id, tab: tabOf(lotById(id)), vessels: r.v, liters: r.l }; }) : [] };
      btn.disabled = true; btn.textContent = 'Creando…';
      try { const r = await post('/api/moves', body); await loadMoves(); close(); toast('Orden creada en ' + r.tab + ', fila ' + r.row); window.dispatchEvent(new CustomEvent('cellar:refresh')); }
      catch (x) { err.textContent = x.message; } finally { btn.disabled = false; btn.textContent = 'Crear orden'; }
    });
    drawSel();
  }
  window.addEventListener('cellar:move', openMove);

  // ---------- Embotellado: upcoming bottling orders + every bottling done ----------
  const FILTL = { none: 'Sin filtrar', pad: 'Placas', sterile: 'Estéril', both: 'Placas + estéril' };
  const fmtL = n => (Math.round(+n * 10) / 10).toLocaleString('es-MX');
  const dmy = iso => !iso ? '?' : !/^\d{4}-\d\d-\d\d/.test(iso) ? iso : iso ? +iso.slice(8, 10) + '/' + +iso.slice(5, 7) + '/' + iso.slice(2, 4) : '';
  const fmtTxt = fs => (fs || []).map(f => (f.bottles == null || f.bottles === '' ? '?' : (+f.bottles).toLocaleString('es-MX')) + ' × ' + (f.ml >= 1000 ? f.ml / 1000 + ' L' : f.ml + ' mL')).join(' + ');
  function bottlingRuns(lots) {
    const runs = [];
    for (const l of lots) (l.bottlings || []).forEach((b, i) => runs.push(Object.assign({ lot: l, __i: i }, b)));
    return runs.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }
  async function renderBottling(lotsIn) {
    const box = document.getElementById('bottleDone') || document.getElementById('bottleView'); if (!box) return;
    try { await load(); } catch (e) {}
    const lots = lotsIn && lotsIn.length ? lotsIn : E.lots;
    const lotById = id => lots.find(l => l.id === id) || E.lots.find(l => l.id === id);
    const open = E.moves.filter(m => m.kind === 'bottle' && m.status === 'open').sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const runs = bottlingRuns(lots);
    const n = document.getElementById('wmBottleN'); if (n) n.textContent = runs.length || '';
    const total = runs.reduce((s, r) => s + (r.bottles || 0), 0), liters = runs.reduce((s, r) => s + (+r.liters || 0), 0);
    const dot = l => `<i class="bt-dot" style="background:${GC[(l || {}).group] || '#9aa5b1'}"></i>`;
    const canW = !!(E.me && E.me.canWrite);
    let h = `${canW ? '<button type="button" class="btn sm bt-add" data-btadd>+ Agregar embotellado</button>' : ''}<div class="bt-head"><b>${runs.length} embotellado${runs.length === 1 ? '' : 's'}</b> · ${total.toLocaleString('es-MX')}${runs.some(r => r.bottles == null) ? '+ ?' : ''} botellas · ${fmtL(liters)} L${open.length ? ` · <b>${open.length} programado${open.length > 1 ? 's' : ''}</b>` : ''}</div>`;
    if (open.length) h += `<h3 class="cr-gh">Próximos <small>órdenes abiertas</small></h3><div class="bt-up">${open.map(m => { const l = lotById(m.lot), b = m.bottle || {};
      return `<article class="bt-card"><div class="bt-d">${esc(dmy(m.date))}</div><div>${dot(l)}<b>${esc((l || {}).name || m.tab)}</b><small>${esc(m.from || '')}${m.liters ? ' · ~' + fmtL(m.liters) + ' L' : ''}</small>
        <span class="bt-m">${b.bottles ? '~' + (+b.bottles).toLocaleString('es-MX') + ' × ' : ''}${b.format || 750} mL · ${esc(FILTL[b.filter] || 'Sin filtrar')} · ${esc(b.closure || '')}${b.so2 ? ' · SO₂ ' + b.so2 : ''}</span></div>
        <span class="bt-t">${esc(m.tab)}, fila ${m.row}</span></article>`; }).join('')}</div>`;
    h += `<h3 class="cr-gh">Embotellado <small>lo más reciente primero</small></h3>`;
    if (!runs.length) h += `<div class="cr-empty">Todavía no hay embotellados registrados. Se crean con «Agregar → Trasiego · mezcla · embotellado → Embotellado» y se cierran desde «Anotar resultados» al terminar.</div>`;
    else h += `<div class="bt-wrap"><table class="bt-tbl"><thead><tr><th>Fecha</th><th>Vino</th><th>Botellas</th><th>Litros</th><th>Merma</th><th>Filtración</th><th>SO₂ libre / total</th><th>Lote</th></tr></thead><tbody>${runs.map(r => `<tr class="${canW ? 'bt-ed' : ''}${r.bottles == null || !r.date ? ' bt-q' : ''}" ${canW ? `data-bt="${esc(r.lot.id)}|${r.__i}" tabindex="0" role="button" aria-label="Editar embotellado"` : ''}>
      <td class="n">${esc(dmy(r.date))}</td><td>${dot(r.lot)}<b>${esc(r.wine || r.lot.name)}</b>${r.sourceEmpty === false ? ' <span class="bt-part">parcial</span>' : ''}<small>${esc(r.from || '')}</small></td>
      <td class="n">${esc(fmtTxt(r.formats))}</td><td class="n">${r.liters == null || r.liters === '' ? '?' : fmtL(r.liters)}</td><td class="n">${r.loss ? fmtL(r.loss) + ' L' : '—'}</td>
      <td>${esc(FILTL[r.filter] || r.filter || '—')}</td><td class="n">${esc((r.fso2 || '—') + ' / ' + (r.tso2 || '—'))}</td><td class="n">${esc(r.lotno || '—')}</td></tr>`).join('')}</tbody></table></div>`;
    if (canW && runs.some(r => r.bottles == null || !r.date)) h += `<p class="en-hint">Toca un renglón con <b>?</b> para anotar lo que falta.</p>`;
    box.innerHTML = h;
    box.querySelectorAll('[data-bt]').forEach(tr => { const go = () => { const [lid, i] = tr.dataset.bt.split('|'); openBottle(lid, +i); }; tr.onclick = go; tr.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }; });
    const add = box.querySelector('[data-btadd]'); if (add) add.onclick = () => openBottle('', -1);
  }
  // Edit / add one bottling record (anyone who can write; Eric/Diane can also delete it)
  function openBottle(lotId, i) {
    const lot = E.lots.find(l => l.id === lotId), r = lot && i >= 0 ? (lot.bottlings || [])[i] || {} : {}, crew = E.me && E.me.role === 'crew';
    let ov = $('#btSheet'); if (!ov) { ov = document.createElement('div'); ov.className = 'overlay en-ov'; ov.id = 'btSheet'; document.body.appendChild(ov); }
    const fmts = (r.formats && r.formats.length ? r.formats : [{ ml: 750, bottles: null }]);
    const fmtRow = f => `<div class="en-row2 bt-fr"><label>Formato<select data-fml>${[187, 375, 500, 750, 1500, 3000].map(m => `<option value="${m}"${+f.ml === m ? ' selected' : ''}>${m >= 1000 ? m / 1000 + ' L' : m + ' mL'}</option>`).join('')}</select></label><label>Botellas<input data-fb inputmode="numeric" value="${f.bottles == null ? '' : esc(f.bottles)}" placeholder="?"></label></div>`;
    const lotSel = lot ? `<p><b>${esc(r.wine || lot.name)}</b> <small>${esc((lot.sheet && lot.sheet[0] && lot.sheet[0].tab) || '')}</small></p>`
      : `<label>Vino / lote<select id="btLot"><option value="">Elige…</option>${E.lots.filter(l => !l.archived && l.group !== 'routine').map(l => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('')}</select></label>`;
    ov.innerHTML = `<form class="sheet en-form" novalidate><h2>${i >= 0 ? 'Embotellado' : 'Agregar embotellado'}</h2>${XBTN}
      ${lotSel}
      <div class="en-row2"><label>Fecha<input type="date" id="btDate" value="${esc(r.date || '')}"></label><label>De dónde salió<input id="btFrom" value="${esc(r.from || '')}" placeholder="BBL 100, STL-200…"></label></div>
      <div id="btFmts">${fmts.map(fmtRow).join('')}</div><button type="button" class="btn sm" id="btAddFmt">+ otro formato</button>
      <div class="en-row2"><label>Litros<input id="btL" inputmode="decimal" value="${r.liters == null ? '' : esc(r.liters)}" placeholder="se calcula"></label><label>Merma (L)<input id="btLoss" inputmode="decimal" value="${r.loss == null ? '' : esc(r.loss)}"></label></div>
      <div class="en-row2"><label>Filtración<select id="btFil">${Object.entries(FILTL).map(([k, t]) => `<option value="${k}"${(r.filter || 'none') === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label>Tapa<input id="btClo" value="${esc(r.closure || '')}" placeholder="Corcho, corcholata…"></label></div>
      <div class="en-row2"><label>SO₂ libre<input id="btFs" inputmode="decimal" value="${esc(r.fso2 || '')}"></label><label>SO₂ total<input id="btTs" inputmode="decimal" value="${esc(r.tso2 || '')}"></label></div>
      <div class="en-row2"><label>Nº de lote<input id="btNo" value="${esc(r.lotno || '')}"></label></div>
      <label>Nota<textarea id="btNote" rows="2">${esc(r.note || '')}</textarea></label>
      <div class="err" id="btErr" role="alert"></div>
      <div class="actions">${i >= 0 && !crew ? '<button type="button" class="btn danger" id="btDel">Borrar</button>' : '<span></span>'}<div class="right"><button type="button" class="btn" data-btclose>Cancelar</button><button type="submit" class="btn primary" id="btSave">Guardar</button></div></div></form>`;
    ov.hidden = false; document.documentElement.classList.add('m-modal');
    const close = () => { ov.hidden = true; document.documentElement.classList.remove('m-modal'); };
    $('[data-btclose]', ov).onclick = close;
    $('#btAddFmt', ov).onclick = () => $('#btFmts', ov).insertAdjacentHTML('beforeend', fmtRow({ ml: 750, bottles: null }));
    const send = async body => {
      const err = $('#btErr', ov), btn = $('#btSave', ov); err.textContent = ''; btn.disabled = true;
      try { const out = await post('/api/bottlings', body); const l = E.lots.find(x => x.id === body.lot); if (l) l.bottlings = out.bottlings; close(); toast('Embotellado guardado'); renderBottling(); window.dispatchEvent(new CustomEvent('cellar:refresh')); }
      catch (x) { err.textContent = x.message; btn.disabled = false; }
    };
    if ($('#btDel', ov)) { let armed = false; $('#btDel', ov).onclick = e => { if (!armed) { armed = true; e.target.textContent = '¿Borrar? Toca otra vez'; return; } send({ lot: lotId, i, remove: true }); }; }
    $('form', ov).addEventListener('submit', e => {
      e.preventDefault();
      const lid = lot ? lotId : ($('#btLot', ov) || {}).value; if (!lid) { $('#btErr', ov).textContent = 'Elige el vino / lote.'; return; }
      const formats = $$('.bt-fr', ov).map(x => ({ ml: $('[data-fml]', x).value, bottles: $('[data-fb]', x).value.trim() === '' ? null : $('[data-fb]', x).value.trim() }));
      send({ lot: lid, i, rec: { date: $('#btDate', ov).value, from: $('#btFrom', ov).value, formats, liters: $('#btL', ov).value.trim() === '' ? null : $('#btL', ov).value, loss: $('#btLoss', ov).value.trim() === '' ? null : $('#btLoss', ov).value,
        filter: $('#btFil', ov).value, closure: $('#btClo', ov).value, fso2: $('#btFs', ov).value, tso2: $('#btTs', ov).value, lotno: $('#btNo', ov).value, note: $('#btNote', ov).value, wine: r.wine || '' } });
    });
  }
  window.addEventListener('cellar:bottling', e => renderBottling((e.detail || {}).lots));
  // Keep the tab's count fresh even before someone opens it.
  load().then(() => { const n = document.getElementById('wmBottleN'); if (n) n.textContent = bottlingRuns(E.lots).length || ''; }).catch(() => {});

  // × in the top-right of every sheet; asks before throwing away typed work.
  const XBTN = '<button type="button" class="en-close" data-xclose aria-label="Cerrar">×</button>';
  function dirty(form) { return !!form && form.dataset.dirty === '1'; }
  function guardClose(form, close) { if (!dirty(form) || confirm('¿Salir sin guardar? Lo que escribiste se pierde.')) close(); }
  document.addEventListener('input', e => { const f = e.target.closest && e.target.closest('.en-form'); if (f && !e.target.classList.contains('en-lotq')) f.dataset.dirty = '1'; }, true);
  document.addEventListener('click', e => {
    const x = e.target.closest('[data-xclose]'); if (!x) return;
    const ov = x.closest('.overlay'); const f = x.closest('form');
    guardClose(f, () => { if (ov && ov.id === 'enSheet') closeForm(); else if (ov) { ov.hidden = true; document.documentElement.classList.remove('m-modal'); } });
  });
  function closeForm() { const ov = $('#enSheet'); if (ov) ov.hidden = true; F = null; document.documentElement.classList.remove('m-modal'); }
  async function saveForm(form) {
    const err = $('#enErr'), btn = $('#enSave');
    const o = F.order, tab = o ? o.tab : $('#enTab').value;
    const values = {}; $$('[data-pk]', form).forEach(i => { if (i.value.trim()) values[i.dataset.pk] = i.value.trim(); });
    const others = $$('.en-other', form).map(r => ({ name: $('[data-o="name"]', r).value.trim(), value: $('[data-o="value"]', r).value.trim(), unit: $('[data-o="unit"]', r).value.trim() })).filter(x => x.name && x.value);
    const note = $('#enNote').value.trim(), signer = signerValue(form), done = !!($('#enDone') && $('#enDone').checked);
    err.textContent = '';
    if (F.move && F.move.adopt && ($('[data-mvskip]', form) || {}).checked) F.move = null;
    if (!tab) { err.textContent = 'Elige el vino / lote.'; return; }
    if (!signer) { err.textContent = 'Falta «¿Quién lo hizo?».'; return; }
    if (F.move && done) return saveMove(form, { values, others, note, signer });
    if (!note && !Object.keys(values).length && !others.length) {
      if (o && done) { // nothing to record: just mark it done
        if (/ANOTAR|LITROS|GRAMOS/i.test(o.note || '') && !form.dataset.warned) { form.dataset.warned = '1'; err.textContent = 'La orden pide anotar un valor (litros, gramos, resultado…). Toca Guardar otra vez para marcarla hecha sin valor.'; return; }
        window.dispatchEvent(new CustomEvent('cellar:orderdone', { detail: { key: o.key, ini: signer } })); closeForm(); toast('Orden marcada como hecha (' + signer + ')'); return;
      }
      err.textContent = 'Escribe una nota o al menos un valor.'; return;
    }
    if (o && done && /ANOTAR|LITROS|GRAMOS/i.test(o.note || '') && !Object.keys(values).length && !form.dataset.warned) {
      form.dataset.warned = '1'; err.textContent = 'Aviso: la orden pide anotar un valor y no hay ninguno. Toca Guardar otra vez para guardar así.'; return;
    }
    if (F.move && done) return saveMove(form, { values, others, note, signer });
    btn.disabled = true; btn.textContent = 'Guardando…';
    try {
      const r = await post('/api/entries', { kind: o ? 'result' : 'note', tab, lot: o ? o.lot : '', ubi: $('#enUbi').value.trim(), values, others, note, signer, pdf: F.pdf ? 'app:' + F.pdf.slice(0, 12) : '', order: o ? { tab: o.tab, row: o.row, note: o.note } : null });
      if (!o) rememberTab(tab);
      if (o && done) window.dispatchEvent(new CustomEvent('cellar:orderdone', { detail: { key: o.key, ini: signer } }));
      E.entriesAt = 0; closeForm();
      toast('Guardado en ' + r.tab + ', fila ' + r.row + (o && done ? ' · orden hecha' : ''));
      window.dispatchEvent(new CustomEvent('cellar:refresh'));
      setTimeout(decorateOrders, 400); refreshLotPanels();
    } catch (e) { err.textContent = e.message; } finally { btn.disabled = false; btn.textContent = 'Guardar'; }
  }

  // ---------- results under each work order ----------
  async function entries() {
    if (E.entries && Date.now() - E.entriesAt < 60000) return E.entries;
    const since = new Date(Date.now() - 45 * 864e5).toISOString().slice(0, 10);
    try { E.entries = (await api('/api/entries?since=' + since)).rows || []; E.entriesAt = Date.now(); } catch (e) { E.entries = E.entries || []; }
    return E.entries;
  }
  const label = k => { const p = E.params.find(x => x.k === k); return p ? p.label : k; };
  const valLine = r => Object.entries(r.values || {}).map(([k, v]) => label(k) + ' ' + v).concat((r.others || []).map(o => o.name + ' ' + o.value)).join(' · ');
  async function shrink(f) {
    try { const bmp = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      return await new Promise(r => c.toBlob(b => r(b || f), 'image/jpeg', 0.82)); } catch (e) { return f; } }
  async function photos() {
    if (E.photos && Date.now() - E.photosAt < 60000) return E.photos;
    try { E.photos = (await api('/api/wophotos')).rows || []; E.photosAt = Date.now(); } catch (e) { E.photos = E.photos || []; }
    return E.photos; }
  async function decorateOrders() {
    const slots = $$('.asg-results[data-results]'); if (!slots.length) return;
    await load().catch(() => {});
    const [rows, ph] = await Promise.all([entries(), photos()]);
    for (const s of slots) {
      const [tab, row] = s.dataset.results.split('|');
      const mine = rows.filter(r => r.order && r.order.tab === tab && String(r.order.row) === row);
      const ord = (s.dataset.order || '').split('|');
      const pics = ph.filter(x => (x.tab === tab && String(x.row) === row) || (ord[1] && x.tab === ord[0] && String(x.row) === ord[1])).sort((a, b) => String(a.at).localeCompare(String(b.at)));
      const h = mine.map(r => `<span class="en-res"><b>${esc(dm(r.date))} · ${esc(r.signer)}</b>${r.ubi ? ' · ' + esc(r.ubi) : ''}${valLine(r) ? ' · ' + esc(valLine(r)) : ''}${r.note ? ' · ' + esc(r.note) : ''}</span>`).join('') +
        (pics.length ? `<span class="en-pics">${pics.map(x => `<a href="/api/wophotos/file?h=${esc(x.h)}" target="_blank" rel="noopener" title="${esc(dm(String(x.at).slice(0, 10)) + ' · ' + (x.by || ''))}"><img src="/api/wophotos/file?h=${esc(x.h)}" alt="Foto de la orden" loading="lazy"></a>`).join('')}</span>` : '');
      if (s.__h !== h) { s.__h = h; s.innerHTML = h; }
    }
  }
  window.addEventListener('cellar:asgrendered', () => decorateOrders());

  // ---------- lab upload + confirm ----------
  async function uploadFile(f) {
    if (f.size > 15 * 1024 * 1024) throw new Error('El archivo pasa de 15 MB.');
    const type = f.type || (/\.pdf$/i.test(f.name) ? 'application/pdf' : 'image/jpeg');
    return api('/api/labs/upload?name=' + encodeURIComponent(f.name), { method: 'POST', headers: { 'content-type': type }, body: f });
  }
  let L = null;
  async function openLab(ctx) {
    try { await load(); } catch (e) { toast(e.message); return; }
    let ov = $('#labSheet');
    if (!ov) { ov = document.createElement('div'); ov.className = 'overlay en-ov'; ov.id = 'labSheet'; document.body.appendChild(ov); ov.addEventListener('click', e => { if (e.target === ov) closeLab(); }); }
    L = { hash: ctx && ctx.hash || '', step: 'pick' };
    ov.hidden = false; document.documentElement.classList.add('m-modal');
    if (!E.labsOn) { ov.innerHTML = `<div class="sheet"><h2>Subir lab</h2><p>Subida de laboratorio aún no activada.</p><div class="actions"><span></span><div class="right"><button type="button" class="btn" data-lclose>Cerrar</button></div></div></div>`; $('[data-lclose]', ov).onclick = closeLab; return; }
    if (L.hash) return readLab(ov);
    ov.innerHTML = `<div class="sheet en-lab"><h2>Subir lab</h2>${XBTN}
      <p class="en-hint">PDF de Uva y Vino o San Lucas, o una foto clara de la hoja. Claude lee cada muestra y la guarda sola en su lote; solo te pregunta las que no sabe dónde van.</p>
      <label class="btn primary en-pick">Elegir PDF o foto<input type="file" accept="application/pdf,image/*" hidden id="labFile"></label>
      <div class="err" id="labErr" role="alert"></div>
      <div class="actions"><span></span><div class="right"><button type="button" class="btn" data-lclose>Cancelar</button></div></div></div>`;
    $('[data-lclose]', ov).onclick = closeLab;
    $('#labFile').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      $('#labErr').textContent = 'Subiendo ' + f.name + '…';
      try { const up = await uploadFile(f); L.hash = up.hash; if (up.dup) toast('Ese archivo ya se había subido; lo vuelvo a leer.'); readLab(ov); }
      catch (x) { $('#labErr').textContent = x.message; }
    });
  }
  function closeLab() { const ov = $('#labSheet'); if (ov) ov.hidden = true; L = null; document.documentElement.classList.remove('m-modal'); }
  async function readLab(ov) {
    ov.innerHTML = `<div class="sheet en-lab"><h2>Subir lab</h2>${XBTN}<div class="en-reading"><span class="en-spin" aria-hidden="true"></span>Leyendo el reporte con Claude… (30–60 s)</div></div>`;
    let x;
    try { x = await post('/api/labs/extract', { hash: L.hash }); }
    catch (e) { ov.innerHTML = `<div class="sheet"><h2>Subir lab</h2><div class="err">${esc(e.message)}</div><div class="actions"><span></span><div class="right"><button type="button" class="btn" data-lclose>Cerrar</button></div></div></div>`; $('[data-lclose]', ov).onclick = closeLab; return; }
    // Automatic: every sample Claude matched to a lot is saved right away (the server skips ones already saved from this file).
    // Samples it could not place, or with a parameter we don't know, are shown for review.
    const clean = s => s.tab && !s.dup && !(s.extras || []).length;
    const auto = x.samples.filter(clean), rest = x.samples.filter(s => !s.dup && !clean(s));
    let autoN = 0, autoTabs = [];
    if (auto.length) {
      try {
        const r = await post('/api/labs/save', { hash: L.hash, lab: x.lab || 'Uva y Vino', report_date: x.report_date || '', samples: auto.map(s => ({ label: s.label, tab: s.tab, ubi: s.ubi, sampled: s.sampled, values: s.values, extras: s.extras })) });
        const ok = (r.saved || []).filter(z => !z.dup); autoN = ok.length; autoTabs = [...new Set(ok.map(z => z.tab).filter(Boolean))];
        E.labsAt = 0; renderReports(); refreshLotPanels(); window.dispatchEvent(new CustomEvent('cellar:refresh'));
      } catch (e) { rest.unshift(...auto); toast('No se pudo guardar automático: ' + e.message); }
    }
    if (!rest.length) {
      const d = x.samples.length - autoN;
      closeLab(); toast(autoN ? autoN + ' muestra' + (autoN === 1 ? '' : 's') + ' guardada' + (autoN === 1 ? '' : 's') + ' en ' + autoTabs.join(', ') + (d ? ' · ' + d + ' ya estaba' + (d === 1 ? '' : 'n') : '') : 'Este reporte ya estaba guardado completo.');
      return;
    }
    x.samples = rest;
    L.x = x;
    const tabOpts = sel => `<option value="">— no guardar —</option>` + (x.tabs || []).map(t => `<option${t === sel ? ' selected' : ''}>${esc(t)}</option>`).join('');
    // One row per value: matched ones show our parameter, unknown ones «otro»; the crew can change either before saving.
    const unitOf = k => (E.params.find(p => p.k === k) || {}).unit || '';
    const rows = s => Object.entries(s.values || {}).map(([k, v]) => ({ k, v, src: (s.src || {})[k] ? 'en el reporte: ' + s.src[k] : '', unit: '' }))
      .concat((s.extras || []).map(o => ({ k: '', v: o.value, src: o.name + (o.unit ? ' (' + o.unit + ')' : ''), name: o.name, unit: o.unit })));
    const pOpts = k => `<option value="">Otro (a la nota)</option>` + E.params.filter(p => p.k !== 'voli' && p.k !== 'volf').map(p => `<option value="${esc(p.k)}"${p.k === k ? ' selected' : ''}>${esc(p.label)}${p.unit ? ' · ' + esc(p.unit) : ''}</option>`).join('');
    const card = (s, i) => {
      return `<article class="en-sample${s.dup ? ' dup' : ''}" data-i="${i}">
        <header><b>${esc(s.label)}</b>${s.dup ? '<span class="en-dup">ya guardada</span>' : ''}</header>
        <div class="en-row2"><label>Lote / pestaña<select data-f="tab">${tabOpts(s.tab)}</select></label><label>Vasija<input data-f="ubi" value="${esc(s.ubi)}"></label><label>Muestreo<input data-f="sampled" type="date" value="${esc(s.sampled)}"></label></div>
        <table class="en-vals"><tbody>${rows(s).map((r, j) => `<tr${r.k ? '' : ' class="ex"'}><th><select data-pk="${j}" aria-label="Parámetro">${pOpts(r.k)}</select><small>${esc(r.src)}</small></th><td><input data-pv="${j}" value="${esc(r.v)}" inputmode="decimal"></td><td class="u" data-pu="${j}">${esc(r.k ? unitOf(r.k) : r.unit)}</td></tr>`).join('')}</tbody></table>
      </article>`;
    };
    ov.innerHTML = `<form class="sheet en-lab en-form" data-dirty="1" novalidate><h2>Confirmar resultados</h2>${XBTN}
      <div class="en-row2"><label>Laboratorio<input id="labName" value="${esc(x.lab || 'Uva y Vino')}"></label><label>Fecha del reporte<input id="labDate" type="date" value="${esc(x.report_date || '')}"></label></div>
      <p class="en-hint">${autoN ? '<b>Ya se ' + (autoN === 1 ? 'guardó 1 muestra' : 'guardaron ' + autoN + ' muestras') + ' automáticamente</b> (' + esc(autoTabs.join(', ')) + '). ' : ''}${x.samples.length === 1 ? '1 muestra por revisar' : x.samples.length + ' muestras por revisar'}: lote, vasija y que cada valor esté en el parámetro correcto (debajo dice cómo lo escribió el laboratorio). Lo que quede en «Otro» se guarda en la nota; las muestras en «no guardar» no se guardan.</p>
      ${x.samples.map(card).join('')}
      <div class="err" id="labErr" role="alert"></div>
      <div class="actions"><span></span><div class="right"><button type="button" class="btn" data-lclose>Cancelar</button><button type="submit" class="btn primary" id="labSave">${(n => 'Guardar ' + n + (n === 1 ? ' muestra' : ' muestras'))(x.samples.filter(s => !s.dup).length)}</button></div></div></form>`;
    $('[data-lclose]', ov).onclick = closeLab;
    $$('[data-pk]', ov).forEach(sel => sel.addEventListener('change', () => {
      const tr = sel.closest('tr'), u = $('[data-pu]', tr), r = rows(L.x.samples[+sel.closest('.en-sample').dataset.i])[+sel.dataset.pk];
      tr.classList.toggle('ex', !sel.value); u.textContent = sel.value ? unitOf(sel.value) : r.unit;
    }));
    $('form', ov).addEventListener('submit', async e => {
      e.preventDefault();
      const samples = $$('.en-sample', ov).map(a => {
        const s = L.x.samples[+a.dataset.i], values = {}, extras = [], rs = rows(s);
        $$('[data-pk]', a).forEach(sel => {
          const j = +sel.dataset.pk, r = rs[j], v = $('[data-pv="' + j + '"]', a).value.trim(); if (!v) return;
          if (sel.value && values[sel.value] == null) values[sel.value] = v;
          else extras.push({ name: r.name || (E.params.find(p => p.k === r.k) || {}).label || r.k, value: v, unit: r.k ? unitOf(r.k) : r.unit });
        });
        return { label: s.label, tab: $('[data-f="tab"]', a).value, ubi: $('[data-f="ubi"]', a).value, sampled: $('[data-f="sampled"]', a).value, values, extras: extras.filter(o => o.value) };
      });
      const btn = $('#labSave'); btn.disabled = true; btn.textContent = 'Guardando…';
      try {
        const r = await post('/api/labs/save', { hash: L.hash, lab: $('#labName').value, report_date: $('#labDate').value, samples });
        const n = r.saved.filter(x => !x.dup).length, d = r.saved.length - n;
        closeLab(); toast(n + ' muestra' + (n === 1 ? '' : 's') + ' guardada' + (n === 1 ? '' : 's') + (d ? ' · ' + d + ' ya estaba' + (d === 1 ? '' : 'n') : ''));
        E.labsAt = 0; renderReports(); refreshLotPanels(); window.dispatchEvent(new CustomEvent('cellar:refresh'));
      } catch (x2) { $('#labErr').textContent = x2.message; btn.disabled = false; btn.textContent = 'Guardar'; }
    });
  }

  // ---------- Labs section: every report, with its file ----------
  async function labs() {
    if (E.labs && Date.now() - E.labsAt < 60000) return E.labs;
    try { E.labs = await api('/api/labs'); E.labsAt = Date.now(); } catch (e) { E.labs = E.labs || { labs: [], files: [], enabled: false }; }
    return E.labs;
  }
  // Reportes: one card per lab file (PDF icon · lab · date · how many samples) with the lots it covers as chips;
  // "Ver muestras" lists each sample → lot tab · vessel · Excellovint row. Filter by lab and search by lot.
  const PDF_ICO = '<svg class="en-pdf" viewBox="0 0 28 34" aria-hidden="true"><path d="M3 1h15l8 8v23a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1z" fill="#fff" stroke="#b3261e" stroke-width="1.6"/><path d="M18 1v8h8" fill="none" stroke="#b3261e" stroke-width="1.6"/><rect x="0" y="17" width="22" height="10" rx="1.5" fill="#b3261e"/><text x="11" y="25" text-anchor="middle" font-size="7.5" font-weight="700" fill="#fff" font-family="Arial,sans-serif">PDF</text></svg>';
  const fmtLong = iso => { if (!/^\d{4}-\d{2}-\d{2}/.test(iso || '')) return ''; const d = new Date(iso.slice(0, 10) + 'T12:00'); return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }); };
  const lotCode = tab => (String(tab).match(/^L\s*\d+/i) || [tab])[0].replace(/\s+/g, '').toUpperCase();
  const RP = { q: '', lab: '' };
  function reportInfo(f, labsRecs) {
    const r = f.report || {}, ex = f.extracted || {};
    const recs = labsRecs.filter(x => x.hash === f.id);
    const samples = (r.samples && r.samples.length ? r.samples : recs.map(x => ({ label: x.label, tab: x.tab, ubi: x.ubi, row: x.row })));
    return { lab: r.lab || ex.lab || (recs[0] && recs[0].lab) || '', date: r.report_date || ex.report_date || (recs[0] && recs[0].report_date) || String(f.at || '').slice(0, 10), samples, pending: !samples.length };
  }
  async function renderReports() {
    const el = $('#labReports'); if (!el) return;
    await load().catch(() => {});
    const d = await labs();
    const all = (d.files || []).map(f => Object.assign({ f }, reportInfo(f, d.labs || []))).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const labsList = [...new Set(all.map(x => x.lab).filter(Boolean))];
    const q = RP.q.trim().toLowerCase();
    const shown = all.filter(x => (!RP.lab || x.lab === RP.lab) && (!q || (x.lab + ' ' + x.f.name + ' ' + x.samples.map(s => s.label + ' ' + s.tab + ' ' + s.ubi).join(' ')).toLowerCase().includes(q)));
    const wineOf = tab => { const l = E.lots.find(l => (l.sheet || []).some(s => s.tab === tab)); return l ? (l.id === 'all' ? 'Bodega' : l.name) : ''; };
    const card = x => {
      const lots = [...new Set(x.samples.map(s => s.tab))];
      const hit = s => q && (s.label + ' ' + s.tab + ' ' + s.ubi).toLowerCase().includes(q);
      return `<article class="rp-card">
        <a class="rp-ico" href="/api/labs/file?h=${esc(x.f.id)}" target="_blank" rel="noopener" aria-label="Abrir PDF">${PDF_ICO}</a>
        <div class="rp-main">
          <div class="rp-h"><b>${esc(x.lab || 'Laboratorio')}</b><span>${esc(fmtLong(x.date))}</span></div>
          <div class="rp-sub">${x.pending ? 'Sin leer todavía' : `${x.samples.length} muestra${x.samples.length === 1 ? '' : 's'} · ${lots.length} lote${lots.length === 1 ? '' : 's'}`} · <a href="/api/labs/file?h=${esc(x.f.id)}" target="_blank" rel="noopener">${esc(x.f.name)}</a></div>
          ${lots.length ? `<div class="rp-lots">${lots.map(t => `<span class="rp-lot${x.samples.some(s => s.tab === t && hit(s)) ? ' hit' : ''}" title="${esc(wineOf(t) + ' · ' + t)}">${esc(lotCode(t))}</span>`).join('')}</div>` : ''}
          ${x.samples.length ? `<details class="rp-det"${q && x.samples.some(hit) ? ' open' : ''}><summary>Ver muestras</summary><table class="rp-tbl"><thead><tr><th>Muestra en el PDF</th><th>Lote</th><th>Vasija</th><th>Fila</th></tr></thead><tbody>${(q && x.samples.some(hit) ? x.samples.filter(hit) : x.samples).map(s => `<tr${hit(s) ? ' class="hit"' : ''}><td>${esc(s.label)}</td><td>${esc(lotCode(s.tab))} <small>${esc(wineOf(s.tab))}</small></td><td>${esc(s.ubi || '')}</td><td>${s.row ? 'fila ' + esc(s.row) : ''}</td></tr>`).join('')}</tbody></table></details>` : ''}
          ${x.pending && E.labsOn ? `<button type="button" class="btn sm" data-readlab="${esc(x.f.id)}">Leer con Claude y guardar</button>` : ''}
        </div></article>`;
    };
    const h = `<section class="en-reports"><div class="en-rh"><h3>Reportes de laboratorio <small>${all.length}</small></h3><button type="button" class="btn primary" data-labup>Subir lab</button></div>` +
      (!E.labsOn ? `<p class="en-hint">Subida de laboratorio aún no activada.</p>` : !all.length ? `<p class="en-hint">Todavía no hay reportes. Sube el PDF de Uva y Vino y Claude lo separa por muestra.</p>` :
        `<div class="rp-bar"><input type="search" class="rp-q" placeholder="Buscar lote o muestra: L11, chenin, BBL 115…" value="${esc(RP.q)}" aria-label="Buscar en reportes">${labsList.length > 1 ? `<div class="seg rp-labs">${[['', 'Todos']].concat(labsList.map(l => [l, l])).map(([k, l]) => `<button type="button" data-rplab="${esc(k)}" aria-pressed="${RP.lab === k}">${esc(l)}</button>`).join('')}</div>` : ''}</div>` +
        (shown.length ? `<div class="rp-list">${shown.map(card).join('')}</div>` : `<p class="en-hint">Ningún reporte coincide.</p>`)) + `</section>`;
    if (el.__h !== h) { const foc = document.activeElement && document.activeElement.classList.contains('rp-q'); el.__h = h; el.innerHTML = h; if (foc) { const i = $('.rp-q', el); i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
  }
  document.addEventListener('input', e => { if (e.target.classList && e.target.classList.contains('rp-q')) { RP.q = e.target.value; renderReports(); } });
  document.addEventListener('click', e => { const b = e.target.closest('[data-rplab]'); if (b) { RP.lab = b.dataset.rplab; renderReports(); } });

  // ---------- lot page: lab history + recent notes ----------
  function spark(points) {
    if (points.length < 2) return '';
    const xs = points.map(p => Date.parse(p[0])), ys = points.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const W = 90, H = 24, px = x => x1 === x0 ? W / 2 : 2 + (x - x0) / (x1 - x0) * (W - 4), py = y => y1 === y0 ? H / 2 : H - 3 - (y - y0) / (y1 - y0) * (H - 6);
    return `<svg class="en-spark" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="1.6" points="${points.map(p => px(Date.parse(p[0])) + ',' + py(p[1])).join(' ')}"/><circle r="2.2" fill="currentColor" cx="${px(xs[xs.length - 1])}" cy="${py(ys[ys.length - 1])}"/></svg>`;
  }
  async function fillLot(el) {
    const tabs = (el.dataset.tabs || '').split('|').filter(Boolean); if (!tabs.length) { el.innerHTML = ''; return; }
    await load().catch(() => {});
    const [d, ents] = await Promise.all([labs(), entries()]);
    const recs = (d.labs || []).filter(x => tabs.includes(x.tab)).sort((a, b) => String(b.report_date || b.at).localeCompare(String(a.report_date || a.at)));
    const notes = ents.filter(r => tabs.includes(r.tab) && r.kind !== 'lab').slice(0, 8);
    const reps = (d.files || []).map(f => Object.assign({ f }, reportInfo(f, d.labs || []))).filter(x => x.samples.some(s => tabs.includes(s.tab))).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const repHtml = reps.length ? `<div class="rp-mini"><small>Reportes:</small> ${reps.map(x => `<a href="/api/labs/file?h=${esc(x.f.id)}" target="_blank" rel="noopener" title="${esc(x.samples.filter(s => tabs.includes(s.tab)).map(s => s.label).join(' · '))}">${PDF_ICO}${esc(x.lab)} ${esc(dm(x.date))}</a>`).join('')}</div>` : '';
    const keys = E.params.map(p => p.k).filter(k => recs.some(r => r.values && r.values[k] != null));
    let h = repHtml ? `<h3>Laboratorio</h3>${repHtml}` : '';
    if (recs.length) {
      const trend = ['aa', 'am', 'sl'].map(k => { const pts = recs.filter(r => r.values && r.values[k] != null && !isNaN(parseFloat(r.values[k]))).map(r => [r.report_date || r.sampled || r.at.slice(0, 10), parseFloat(r.values[k])]).reverse(); return pts.length > 1 ? `<span class="en-tr"><small>${esc(label(k))}</small>${spark(pts)}<b>${esc(pts[pts.length - 1][1])}</b></span>` : ''; }).join('');
      h += `<h3>Historial de laboratorio</h3>${trend ? `<div class="en-trends">${trend}</div>` : ''}<div class="en-tw"><table class="en-hist"><thead><tr><th>Fecha</th><th>Vasija</th>${keys.map(k => `<th>${esc(label(k))}</th>`).join('')}<th>Otros</th><th></th></tr></thead><tbody>` +
        recs.map(r => `<tr><td>${esc(dm(r.report_date || r.sampled || String(r.at).slice(0, 10)))}<small>${esc(r.lab || '')}</small></td><td>${esc(r.ubi || r.label)}</td>${keys.map(k => `<td>${esc(r.values && r.values[k] != null ? r.values[k] : '')}</td>`).join('')}<td>${esc((r.extras || []).map(o => o.name + ' ' + o.value).join('; '))}</td><td><a href="/api/labs/file?h=${esc(r.hash)}" target="_blank" rel="noopener">PDF</a></td></tr>`).join('') + `</tbody></table></div>`;
    }
    if (notes.length) h += `<h3>Notas y resultados recientes</h3><ul class="en-notes">${notes.map(r => `<li><b>${esc(dm(r.date))} · ${esc(r.signer)}</b>${r.ubi ? ' · ' + esc(r.ubi) : ''}${r.order ? ' · orden fila ' + esc(r.order.row) : ''}<br>${esc([r.note, valLine(r)].filter(Boolean).join(' · '))}</li>`).join('')}</ul>`;
    if (el.__h !== h) { el.__h = h; el.innerHTML = h; }
  }
  function refreshLotPanels() { E.labsAt = 0; E.entriesAt = 0; $$('[data-lotlabs]').forEach(fillLot); }
  const drawer = document.getElementById('drawerBody');
  if (drawer) new MutationObserver(() => $$('[data-lotlabs]', drawer).forEach(el => { if (!el.__filled) { el.__filled = true; fillLot(el); } })).observe(drawer, { childList: true, subtree: true });
  const labsView = document.getElementById('labsView');
  if (labsView) new MutationObserver(() => { if (!labsView.hidden) renderReports(); }).observe(labsView, { attributes: true, attributeFilter: ['hidden'] });
  if (labsView && !labsView.hidden) renderReports();

  // ---------- entry points ----------
  window.addEventListener('cellar:results', e => openForm({ order: e.detail.order }));
  window.addEventListener('cellar:note', e => openForm({ lot: (e.detail && e.detail.lot) || '' }));
  window.addEventListener('cellar:lab', () => openLab());
  document.addEventListener('click', e => {
    const n = e.target.closest('[data-addnote]'); if (n) { openForm({ lot: n.dataset.addnote }); return; }
    if (e.target.closest('[data-labup]')) { openLab(); return; }
    const r = e.target.closest('#labReports [data-readlab]'); if (r) openLab({ hash: r.dataset.readlab });
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#enSheet') && !$('#enSheet').hidden) closeForm(); if ($('#labSheet') && !$('#labSheet').hidden) closeLab(); } });
  load().catch(() => {});
})();
