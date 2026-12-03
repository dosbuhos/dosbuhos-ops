/* Esmero — entering, what you can do to a pendiente, its page, reporting, what is done, search. Needs core.js; the planner is in planner.js. */
'use strict';

// ---------- entering: sign up once per phone, no PIN, no approval ----------
// Entering: the WhatsApp number and a password. The first time, the password is the one-time code an administrator
// sent by WhatsApp, and the person then chooses their own. An empty database asks the first person for their name too.
function showEnter(step = 'pass', ctx = {}) {
  if (sheet.close) sheet.close();
  if (openViewer.close) openViewer.close();
  NAV.classList.add('hidden');
  document.body.classList.remove('authed', 'has-bar', 'cal');
  const me = store('mt_me') || {};
  const eye = (id) => `<button type="button" class="eye" data-eye="${id}" aria-label="Mostrar la contraseña" aria-pressed="false">${ic('eye')}</button>`;
  const pw = (id, label, auto, hint = '') => `<div class="field"><label class="flabel" for="${id}">${label}</label>
    <div class="pwrow"><input class="input" id="${id}" type="password" maxlength="64" autocomplete="${auto}" autocapitalize="none" spellcheck="false" enterkeyhint="go">${eye(id)}</div>${hint ? `<p class="hint">${hint}</p>` : ''}</div>`;
  const user = (v, hint) => fInput('en-user', 'Tu usuario', { value: v, placeholder: UI.firstRun ? 'Ej. lramirez' : '', max: 30, attrs: 'autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next"', hint });
  const body = step === 'new'
    ? `<p class="lead">Hola ${esc(ctx.name || '')}. Elige la contraseña que vas a usar desde ahora en lugar de la temporal.</p>
       <input type="hidden" id="en-user" value="${esc(ctx.username)}" autocomplete="username">
       ${pw('en-new', 'Tu contraseña', 'new-password', 'Al menos 8 letras o números. Que sea fácil para ti y difícil de adivinar.')}`
    : UI.firstRun
      ? `<p class="lead">Eres la primera persona en Esmero: quedas como administrador.</p>
       ${fInput('en-name', 'Tu nombre y apellido', { placeholder: 'Ej. Lupita Ramírez', max: 60, attrs: 'autocomplete="name" autocapitalize="words" enterkeyhint="next"' })}
       ${user('', 'Con esto vas a entrar. Letras o números, sin espacios.')}
       ${fInput('en-phone', 'Tu WhatsApp', { type: 'tel', placeholder: '10 dígitos', max: 24, attrs: 'autocomplete="tel" inputmode="tel" enterkeyhint="next"', hint: 'Si tu número es de Estados Unidos, empieza con +1.' })}
       ${pw('en-pass', 'Elige tu contraseña', 'new-password')}`
      : `<p class="lead">El mantenimiento de Dos Búhos. Entra con tu usuario y tu contraseña; la primera vez, con la temporal que te dieron.</p>
       ${user(me.username || '')}
       ${pw('en-pass', 'Contraseña', 'current-password')}`;
  APP.innerHTML = `<div class="enter">
    <img class="logo" src="/logo-word.png" alt="Dos Búhos" width="183" height="40">
    <h1 class="ebrand"><img src="/icon.svg?v=52" alt="" width="40" height="40">Esmero</h1>
    <form id="en-form" novalidate>${body}
      <p class="err hidden" id="en-err" role="alert"></p>
      <button class="b block lg" type="submit" id="en-go">${step === 'new' ? 'Guardar y entrar' : 'Entrar'}</button>
    </form>
    ${step === 'new' || UI.firstRun ? '' : '<p class="small center">¿Olvidaste tu contraseña? Pide una temporal a un administrador.</p>'}
  </div>`;
  window.scrollTo(0, 0);
  $$('[data-eye]').forEach((b) => (b.onclick = () => { const i = $('#' + b.dataset.eye), on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.setAttribute('aria-pressed', on); i.focus(); }));
  const err = $('#en-err');
  const first0 = $('#en-new') || $('#en-name') || (me.username ? $('#en-pass') : $('#en-user'));
  if (first0 && matchMedia('(min-width: 600px)').matches) first0.focus();
  $('#en-form').onsubmit = async (e) => {
    e.preventDefault();
    const bad = (msg, id) => { err.textContent = msg; err.classList.remove('hidden'); if (id) $('#' + id).focus(); };
    const username = $('#en-user').value.trim().toLowerCase();
    const first = step !== 'new' && UI.firstRun;
    const data = step === 'new' ? { username, password: ctx.code, new_password: $('#en-new').value }
      : { username, password: $('#en-pass').value, name: first ? $('#en-name').value.trim() : undefined, phone: first ? $('#en-phone').value.trim() : undefined };
    if (first && (!data.name || data.name.length < 2)) return bad('Escribe tu nombre y apellido', 'en-name');
    if (!/^[a-z0-9._-]{3,30}$/.test(username.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))) return bad(first ? 'El usuario lleva de 3 a 30 letras o números, sin espacios' : 'Escribe tu usuario', 'en-user');
    if (first && data.phone.replace(/\D/g, '').length < 10) return bad('Escribe tu WhatsApp con los 10 dígitos', 'en-phone');
    if (step === 'new' ? !data.new_password : !data.password) return bad(step === 'new' ? 'Elige tu contraseña' : 'Escribe tu contraseña', step === 'new' ? 'en-new' : 'en-pass');
    const go = $('#en-go'), label = go.textContent;
    go.disabled = true; go.textContent = 'Entrando…';
    try {
      const r = await api('POST', '/enter', data);
      if (r.need_new) return showEnter('new', { username, code: data.password, name: r.name });
      S.user = r.user;
      UI.firstRun = false;
      store('mt_me', { name: r.user.name, username: r.user.username || username });
      await loadBoot();
      if (location.hash === '' || location.hash === '#') location.replace('#/');
      route();
    } catch (ex) {
      go.disabled = false; go.textContent = label;
      bad(ex.message);
    }
  };
}

// ---------- the open pendientes ----------
// What the Todo list shows: who ('all' | 'mine' | 'none' | 'reported' | a contact id), area ids (any of), priorities
// (any of), and how it is grouped ('prio' | 'date' | 'area' | 'who'). It opens by priority: the point is to triage.
const F = Object.assign({ who: 'all', by: null, areas: [], prios: [], sort: 'auto' }, store('mt_f2') || {});   // by: who reported it (a user id)
if (F.group) { if (F.sort === 'auto' && F.group !== 'prio') F.sort = F.group; delete F.group; }   // the old "agrupar por"
const saveF = () => store('mt_f2', F);

async function fetchOpen() {
  const r = await api('GET', '/tasks?view=open');
  S.today = r.today;
  C.open = r.tasks;
  C.openAt = Date.now();
  setTimeout(() => OFF.keepPhotos(C.open), 3000);   // their photos stay on the phone, for when there is no signal
  UI.lateN = C.open.filter(isLate).length;
  return C.open;
}
const touch = () => { C.openAt = 0; };  // something changed: the list is fetched again next time
const bySort = (a, b) => a.priority - b.priority || (a.due_date || '9').localeCompare(b.due_date || '9') || a.id - b.id;
const byLate = (a, b) => (a.due_date || '9').localeCompare(b.due_date || '9') || a.priority - b.priority || a.id - b.id;
// A pendiente in a list outside the planner (an equipment's, a contact's, what is done, search): the same card.
const taskRow = (t, o = {}) => cardHTML(t, o);

function starterCard() {
  const step = (ok, text, href) => `<a class="st-step ${ok ? 'ok' : ''}" href="${href}"><span class="st-n">${ok ? ic('check') : ''}</span><span class="grow">${text}</span>${ic('chev')}</a>`;
  return `<section class="starter" aria-label="Para arrancar">
    <div class="st-head"><h2>Para arrancar</h2><button class="linkbtn" data-hidestarter>Ocultar</button></div>
    ${step(S.providers.some((p) => p.kind === 'externo' && p.active), 'Agrega a tus externos: plomero, carpintero, refrigeración', '#/contactos')}
    ${step(S.equipment.length > 0, 'Da de alta los equipos: refrigeradores, chillers, bombas', '#/equipos')}
    ${step(S.users.length >= 3, 'Invita al equipo por WhatsApp', '#/cuenta')}
  </section>`;
}

// The filter sheet of Todo (same idea as Horizonte's): who, priority, area tags, how to group. Applies as you tap.
function filterSheet() {
  const all = C.open || [];
  const me = myCard();
  const cntWho = (id) => all.filter((t) => t.provider_id === id).length;
  const people = [...new Set(all.map((t) => t.provider_id).filter(Boolean))].filter((id) => id !== me && provOf(id)).sort((a, b) => cntWho(b) - cntWho(a));
  const draw = () => {
    const whoBtn = (v, label, n) => `<button type="button" class="ch ${String(F.who) === String(v) ? 'on' : ''}" data-who="${v}" aria-pressed="${String(F.who) === String(v)}"><span class="cl">${esc(label)}</span>${n !== null ? `<span class="cn">${n}</span>` : ''}</button>`;
    return `<div class="pad">
      <h3 class="flabel">Ordenar por</h3>
      <div class="choice wrapc" role="radiogroup" aria-label="Ordenar por">${SORTS.map(([v, l]) => `<button type="button" role="radio" aria-checked="${F.sort === v}" class="ch ${F.sort === v ? 'on' : ''}" data-group="${v}"><span class="cl">${l}</span></button>`).join('')}</div>
      <h3 class="flabel">Mostrar solo: ¿de quién?</h3>
      <div class="choice wrapc">${whoBtn('all', 'Todos', all.length)}${whoBtn('mio', 'Lo mío', all.filter((t) => t.created_by === S.user.id || (!!me && t.provider_id === me)).length)}${me ? whoBtn('mine', 'Los que me tocan', cntWho(me)) : ''}${whoBtn('none', 'Sin asignar', all.filter((t) => !t.provider_id).length)}${whoBtn('reported', 'Los que reporté', all.filter((t) => t.created_by === S.user.id).length)}
        ${people.map((id) => whoBtn(id, first(provOf(id).name), cntWho(id))).join('')}</div>
      ${(() => {   // who asked for it: to sit with Jessica and go through hers, by priority
        const k = isDesk() ? P.src : P.list;   // counted in the list that is open (the Bandeja, Atrasados…)
        const base = k && srcOf(k) ? srcTasks(k, true) : all;
        const ids = [...new Set(base.map((t) => t.created_by).filter(Boolean))];
        const cnt = (id) => base.filter((t) => t.created_by === id).length;
        const name = (id) => (base.find((t) => t.created_by === id) || {}).created_by_name || 'Alguien';
        ids.sort((a, b) => cnt(b) - cnt(a));
        const byBtn = (v, label, n) => `<button type="button" class="ch ${F.by === v ? 'on' : ''}" data-by="${v === null ? '' : v}" aria-pressed="${F.by === v}"><span class="cl">${esc(label)}</span><span class="cn">${n}</span></button>`;
        return ids.length > 1 ? `<h3 class="flabel">¿Quién lo pidió?</h3><div class="choice wrapc">${byBtn(null, 'Cualquiera', base.length)}${ids.map((id) => byBtn(id, id === S.user.id ? 'Yo' : first(name(id)), cnt(id))).join('')}</div>` : '';
      })()}
      <h3 class="flabel">Prioridad</h3>
      <div class="choice wrapc">${[1, 2, 3, 4].map((p) => `<button type="button" class="ch ${F.prios.includes(p) ? 'on' : ''}" data-prio="${p}" aria-pressed="${F.prios.includes(p)}"><span class="pdot p${p}"></span><span class="cl">${PRIO[p]}</span><span class="cn">${all.filter((t) => t.priority === p).length}</span></button>`).join('')}</div>
      <h3 class="flabel">Área</h3>
      <div class="choice wrapc tags">${activeAreas().map((a) => `<button type="button" class="ch tagc c-${a.color} ${F.areas.includes(a.id) ? 'on' : ''}" data-area="${a.id}" aria-pressed="${F.areas.includes(a.id)}"><span class="cl">${esc(a.name)}</span><span class="cn">${all.filter((t) => t.area_id === a.id).length}</span></button>`).join('')}</div>
    </div>`;
  };
  sheet({
    title: 'Filtrar y ordenar',
    body: `<div id="f-body">${draw()}</div>`,
    acts: [{ label: 'Quitar todo', cls: 'plain', value: 'clear' }, { label: 'Listo', value: 'ok' }],
    onOpen: (w) => {
      const bind = () => {
        $$('[data-who]', w).forEach((b) => (b.onclick = () => { F.who = /^\d+$/.test(b.dataset.who) ? Number(b.dataset.who) : b.dataset.who; apply(); }));
        $$('[data-area]', w).forEach((b) => (b.onclick = () => { const id = Number(b.dataset.area); F.areas = F.areas.includes(id) ? F.areas.filter((x) => x !== id) : [...F.areas, id]; apply(); }));
        $$('[data-prio]', w).forEach((b) => (b.onclick = () => { const p = Number(b.dataset.prio); F.prios = F.prios.includes(p) ? F.prios.filter((x) => x !== p) : [...F.prios, p].sort(); apply(); }));
        $$('[data-group]', w).forEach((b) => (b.onclick = () => { F.sort = b.dataset.group; apply(); }));
        $$('[data-by]', w).forEach((b) => (b.onclick = () => { F.by = b.dataset.by ? Number(b.dataset.by) : null; apply(); }));
      };
      const apply = () => { saveF(); $('#f-body', w).innerHTML = draw(); bind(); drawPlanner(true); };
      bind();
    },
  }).then((v) => { if (v === 'clear') { F.who = 'all'; F.by = null; F.areas = []; F.prios = []; F.sort = 'auto'; saveF(); if (UI.plan) drawPlanner(true); } });
}

// ---------- what you can do to a pendiente ----------
async function patchTask(t, data, msg, after, undoData = null, more = []) {
  try {
    await api('PATCH', '/tasks/' + t.id, data);
    touch();
    const undo = undoData ? [{ label: 'Deshacer', fn: async () => { try { await api('PATCH', '/tasks/' + t.id, undoData); touch(); toast('Deshecho'); if (after) after(); } catch (e) { toast(e.message, { bad: true }); } } }] : [];
    toast(msg, { actions: [...more, ...undo] });
    if (after) after();
    return true;
  } catch (e) { toast(e.message, { bad: true }); return false; }
}
const taskLink = (t) => `${APP_URL}/#/p/${t.id}`;
function taskMsg(t, hello = '', link = true) {
  const due = t.due_date ? `\nPara: ${fmtDay(t.due_date, { weekday: true, rel: false })}` : '';
  return `${hello ? hello + '\n\n' : ''}*${t.title}*\n${t.area_name ? 'Área: ' + t.area_name + '\n' : t.place ? 'Lugar: ' + t.place + '\n' : ''}${t.equipment_name ? 'Equipo: ' + t.equipment_name + '\n' : ''}Prioridad: ${PRIO[t.priority]}${due}${t.description ? '\n\n' + t.description : ''}${link ? `\n\nFotos y avances: ${taskLink(t)}` : ''}`;
}
// WhatsApp a pendiente to someone: their own chat opens with the text ready to send, photos as links that open
// without signing in (outside people cannot enter Esmero, so they get no app link).
async function waTask(t, p, hello) {
  let photos = '';
  const win = window.open('', '_blank');   // opened now, while the tap counts, so the browser does not block it
  try {
    if (t.id > 0) { const d = await api('GET', '/tasks/' + t.id); if (d.share && d.share.length) photos = `\n\n${d.share.length > 1 ? 'Fotos' : 'Foto'}:\n${d.share.join('\n')}`; }
  } catch { /* the text goes anyway */ }
  const href = waHref(p.phone, taskMsg(t, hello, p.kind !== 'externo') + photos);
  if (win) win.location.href = href; else window.open(href, '_blank');
}
const DONE_WORDS = ['Se reparó', 'Se cambió la pieza', 'Se limpió o ajustó', 'Lo hizo el externo'];
async function completeSheet(t, after) {
  const files = [];
  const res = await sheet({
    title: 'Marcar hecho', sub: t.title,
    body: `<div class="pad">
      <div class="quick" role="group" aria-label="Qué se hizo">${DONE_WORDS.map((r) => `<button type="button" class="qchip" data-r="${esc(r)}">${esc(r)}</button>`).join('')}</div>
      <label class="flabel" for="dn-note">¿Qué se hizo? ${optTxt}</label>
      <textarea class="input" id="dn-note" rows="2" maxlength="4000" placeholder="Ej. Se cambió el empaque y se probó"></textarea>
      <label class="flabel">Foto de cómo quedó ${optTxt}</label>
      ${pickerHtml('dn-pick')}
      <label class="flabel" for="dn-cost">¿Cuánto costó? ${optTxt}</label>
      <div class="money-in"><span>$</span><input class="input" id="dn-cost" type="number" inputmode="decimal" min="0" step="1" value="${t.cost ?? ''}" placeholder="0"></div>
    </div>`,
    acts: [{ label: 'Cancelar', cls: 'plain', value: null }, { label: `${ic('check')}Hecho`, cls: 'ok', value: (w) => ({ note: $('#dn-note', w).value.trim(), cost: $('#dn-cost', w).value }) }],
    onOpen: (w) => {
      bindPicker(w, 'dn-pick', files);
      $$('[data-r]', w).forEach((b) => (b.onclick = () => {
        const nt = $('#dn-note', w);
        nt.value = nt.value ? nt.value.replace(/[.\s]*$/, '. ') + b.dataset.r : b.dataset.r;
        b.classList.add('on');
      }));
    },
  });
  if (!res) return;
  const data = { status: 'hecha' };
  if (res.note) data.note = res.note;
  if (res.cost !== '' && Number(res.cost) !== Number(t.cost || 0)) data.cost = res.cost;
  if (!t.provider_id && myCard()) data.provider_id = myCard();
  try {
    await api('PATCH', '/tasks/' + t.id, data);
    touch();
    if (files.length) await uploadAll(`/tasks/${t.id}/photos`, files);
    toast('Hecho. Bien.', { action: { label: 'Deshacer', fn: async () => { try { await api('PATCH', '/tasks/' + t.id, { status: t.status, wait_reason: t.wait_reason }); touch(); toast('Deshecho'); if (after) after(); } catch (e) { toast(e.message, { bad: true }); } } } });
    if (after) after();
  } catch (e) { toast(e.message, { bad: true }); }
}

const WHY_LATE = ['Falta material', 'Espero al externo', 'No hubo tiempo', 'Depende de otra cosa'];
// Only administrators put things on the calendar; anyone else says when it suits them (Eric, 25 Nov 2026).
const WHEN_WORDS = ['Lo antes posible', 'Mañana temprano', 'Esta semana', 'Antes del fin de semana', 'Cuando se pueda'];
async function whenSheet(t, after) {
  const res = await sheet({
    title: '¿Cuándo te conviene?', sub: 'Adrián o un administrador lo agenda. Esto le ayuda a elegir el día.',
    body: `<div class="pad"><div class="quick" role="group" aria-label="Sugerencias">${WHEN_WORDS.map((r) => `<button type="button" class="qchip" data-w="${esc(r)}">${esc(r)}</button>`).join('')}</div>
      ${fInput('wh-txt', 'En tus palabras', { value: t.when_ok || '', max: 120, placeholder: 'Ej. el martes antes de las 11' })}</div>`,
    acts: [{ label: 'Cancelar', cls: 'plain', value: null }, { label: 'Guardar', value: (w) => ({ v: $('#wh-txt', w).value.trim() }) }],
    onOpen: (w) => $$('[data-w]', w).forEach((b) => (b.onclick = () => { $('#wh-txt', w).value = b.dataset.w; })),
  });
  if (!res || res.v === (t.when_ok || '')) return;
  return patchTask(t, { when_ok: res.v || null }, 'Guardado', after);
}
// Posponer (it has a date) or Poner fecha (it doesn't). A postponed pendiente keeps count and the reason.
async function dateSheet(t, after) {
  if (!canPlan(t)) return whenSheet(t, after);
  const today = todayStr();
  const has = !!t.due_date;
  const late = isLate(t);
  const picks = [...(has && t.due_date >= today ? [] : [[0, 'Hoy']]), [1, 'Mañana'], [3, 'En 3 días'], [7, 'En una semana'], [14, 'En 2 semanas'], [30, 'En un mes']]
    .map(([n, l]) => ({ d: addDays(today, n), l })).filter((p) => p.d !== t.due_date);
  const res = await sheet({
    title: has ? 'Posponer' : 'Poner fecha',
    sub: has ? `${late ? 'Estaba' : 'Está'} para el ${fmtDay(t.due_date, { weekday: true, rel: false })}. ¿Para cuándo queda?` : '¿Para cuándo queda?',
    body: `<div class="pad">
      <div class="dgrid" role="radiogroup" aria-label="Nueva fecha">${picks.map((p) => `<button type="button" role="radio" aria-checked="false" class="dopt" data-d="${p.d}"><b>${p.l}</b><span>${fmtDay(p.d, { weekday: true, rel: false })}</span></button>`).join('')}</div>
      <label class="flabel" for="ds-date">Otra fecha</label>
      <input class="input" type="date" id="ds-date" min="${today}">
      ${has ? `<label class="flabel" for="ds-why">¿Por qué se pospone? ${optTxt}</label>
        <div class="quick" role="group">${WHY_LATE.map((r) => `<button type="button" class="qchip" data-r="${esc(r)}">${esc(r)}</button>`).join('')}</div>
        <input class="input" id="ds-why" maxlength="200" placeholder="Ej. La pieza llega el jueves" autocomplete="off">` : ''}
      <p class="err hidden" id="ds-err" role="alert"></p>
    </div>`,
    acts: [...(has ? [{ label: 'Quitar fecha', cls: 'plain', value: { due: null } }] : [{ label: 'Cancelar', cls: 'plain', value: null }]), {
      label: has ? 'Guardar nueva fecha' : 'Guardar fecha',
      value: (w) => {
        const on = $('.dopt.on', w);
        const due = (on && on.dataset.d) || $('#ds-date', w).value;
        if (!due) { const e = $('#ds-err', w); e.textContent = 'Elige una fecha'; e.classList.remove('hidden'); return undefined; }
        return { due, why: has ? $('#ds-why', w).value.trim() : '' };
      },
    }],
    onOpen: (w) => {
      $$('.dopt', w).forEach((b) => (b.onclick = () => {
        $$('.dopt', w).forEach((x) => { x.classList.remove('on'); x.setAttribute('aria-checked', 'false'); });
        b.classList.add('on'); b.setAttribute('aria-checked', 'true');
        $('#ds-date', w).value = '';
      }));
      $('#ds-date', w).onchange = () => $$('.dopt', w).forEach((x) => { x.classList.remove('on'); x.setAttribute('aria-checked', 'false'); });
      $$('[data-r]', w).forEach((b) => (b.onclick = () => { $('#ds-why', w).value = b.dataset.r; $$('[data-r]', w).forEach((x) => x.classList.toggle('on', x === b)); }));
    },
  });
  if (!res) return;
  if (res.due === null) return patchTask(t, { due_date: null }, 'Quedó sin fecha', after, { due_date: t.due_date });
  const data = { due_date: res.due };
  if (res.why) data.postpone_reason = res.why;
  if (!has) return patchTask(t, data, `Agendado para ${fmtDay(res.due, { weekday: true })}`, after, null, [seeDay(res.due)]);
  return patchTask(t, data, has && res.due > t.due_date ? `Pospuesto para ${fmtDay(res.due, { weekday: true })}` : `Queda para ${fmtDay(res.due, { weekday: true })}`, after);
}

// Who does it: me, someone from the house, or an outside provider. Shows each one's load.
// What the "¿Quién lo hace?" button of a form shows
function whoLabel(pid) {
  const p = pid ? provOf(pid) : null;
  if (!p) return `<span class="grow"><span>${esc(unassignedLabel())}</span></span>${ic('chev')}`;
  return `<span class="grow"><b>${esc(p.name)}</b><span class="os">${esc(p.kind === 'interno' ? 'De la casa' : [tagsOf(p).join(', ') || p.specialty, p.company].filter(Boolean).join(', ') || 'Externo')}</span></span>${ic('chev')}`;
}
// Choosing who does a job: the same colored groups by oficio as Contactos, with a search on top (Eric, 3 Dec 2026).
// Resolves { id } (null to leave it unassigned), { add: true } for a new contact, or null when closed.
async function pickProvider({ current = null, title = '¿Quién lo hace?', sub = '', loads = null } = {}) {
  const me = myCard();
  const list = activeProviders();
  const byName = (a, b) => a.name.localeCompare(b.name);
  const row = (p) => `<button type="button" class="krow kpick ${current === p.id ? 'on' : ''}" data-p="${p.id}" data-s="${esc(fold([p.name, p.specialty, p.company, ...tagsOf(p)].join(' ')))}">
      <span class="kmain"><span class="kn"><b>${esc(p.name)}${p.id === me ? ' (yo)' : ''}</b>${p.company && !p.name.includes(p.company) ? `<span class="kco">${esc(p.company)}</span>` : ''}</span>
      ${p.specialty && p.kind === 'externo' && !tagsOf(p).includes(p.specialty) ? `<span class="ks">${esc(p.specialty)}</span>` : ''}
      ${loads && loads(p.id) ? `<span class="ks">${plural(loads(p.id), 'abierto', 'abiertos')}</span>` : ''}</span>
      <span class="tick">${ic('check')}</span></button>`;
  const grp = (name, color, ps) => (ps.length ? `<section class="kgrp c-${color}" data-g><h3 class="kh">${esc(name)}<span class="n">${ps.length}</span></h3><div class="klist">${ps.map(row).join('')}</div></section>` : '');
  const ints = list.filter((p) => p.kind === 'interno').sort((a, b) => (a.id === me ? -1 : b.id === me ? 1 : byName(a, b)));
  const exts = list.filter((p) => p.kind === 'externo');
  const tags = [...TRADES.filter((x) => exts.some((p) => tagsOf(p).includes(x))), ...[...new Set(exts.flatMap(tagsOf))].filter((x) => !TRADES.includes(x)).sort()];
  // Adrián and the administrators mostly hand work to the house; the rest of the team mostly calls an externo
  let body = isAdmin() ? grp('De la casa', 'indigo', ints) : '';
  for (const x of tags) body += grp(x, groupColor(TRADE_COLOR, x), exts.filter((p) => tagsOf(p).includes(x)).sort(byName));
  body += grp('Sin oficio', 'grey', exts.filter((p) => !tagsOf(p).length).sort(byName));
  if (!isAdmin()) body += grp('De la casa', 'indigo', ints);
  return sheet({
    title, sub,
    body: `<div class="pad kpickq"><div class="search">${ic('search')}<label class="sr" for="as-q">Buscar</label><input id="as-q" type="search" placeholder="Buscar: plomero, luz, Carlos…" autocomplete="off" enterkeyhint="search"></div></div>
      <div class="kpicks">${body}
        <p class="onone hidden" id="as-none">Nadie con esa búsqueda.</p>
        <div class="kfoot">
          <button type="button" class="opt add" data-new><span class="oi">${ic('plus')}</span><span class="grow"><span class="ol">Agregar un contacto</span><span class="os">Alguien que no está en la lista</span></span></button>
          ${current ? `<button type="button" class="opt" data-p=""><span class="oi">${ic('x')}</span><span class="grow"><span class="ol">Dejar sin asignar</span></span></button>` : ''}
        </div></div>`,
    onOpen: (w, close) => {
      $$('[data-p]', w).forEach((b) => (b.onclick = () => close({ id: b.dataset.p ? Number(b.dataset.p) : null })));
      $('[data-new]', w).onclick = () => close({ add: true });
      const q = $('#as-q', w);
      q.oninput = () => {
        const v = fold(q.value.trim());
        $$('[data-s]', w).forEach((b) => b.classList.toggle('hidden', !!v && !b.dataset.s.includes(v)));
        let any = false;
        $$('[data-g]', w).forEach((g) => { const n = $$('[data-s]:not(.hidden)', g).length; g.classList.toggle('hidden', !n); any = any || !!n; });
        $('#as-none', w).classList.toggle('hidden', any);
      };
    },
  });
}

async function assignSheet(t, after) {
  if (!C.open) { try { await fetchOpen(); } catch { /* the list still opens, without the counts */ } }
  const load = (id) => (C.open || []).filter((x) => x.provider_id === id).length;
  const me = myCard();
  const res = await pickProvider({ current: t.provider_id, title: t.provider_id ? 'Pasar a otro' : '¿Quién lo hace?', sub: t.title, loads: load });
  if (!res) return;
  let pid = res.id;
  if (res.add) {
    const c = await contactSheet();
    if (!c) return;
    pid = c.id;
  }
  if (pid === t.provider_id) return;
  const p = pid ? provOf(pid) : null;
  try {
    await api('PATCH', '/tasks/' + t.id, { provider_id: pid });
    touch();
    const coord = !isAdmin() && p && p.kind === 'externo';
    if (p && p.phone && p.id !== me) {
      toast(coord ? `Asignado a ${first(p.name)}. Tú le das seguimiento.` : `Asignado a ${first(p.name)}`, { ms: 9000, action: { label: 'Avisar por WhatsApp', fn: () => waTask({ ...t, provider_id: pid }, p, `Hola ${first(p.name)}, te pasaron este pendiente de mantenimiento en Dos Búhos:`) } });
    } else toast(p ? `Asignado a ${first(p.name)}` : 'Quedó sin asignar');
    if (after) after();
  } catch (e) { toast(e.message, { bad: true }); }
}

// A quick new contact from inside another flow. Resolves { id } after saving, or null.
async function contactSheet() {
  const res = await sheet({
    title: 'Nuevo contacto',
    body: `<div class="pad">
      ${fInput('nc-name', 'Nombre', { placeholder: 'Ej. Oscar Ramírez', max: 120, attrs: 'autocapitalize="words" autocomplete="off"' })}
      ${fInput('nc-spec', 'Oficio', { placeholder: 'Ej. Plomería', max: 120, attrs: 'list="nc-trades" autocomplete="off"' })}
      <datalist id="nc-trades">${TRADES.map((x) => `<option value="${x}">`).join('')}</datalist>
      ${fInput('nc-phone', 'WhatsApp', { type: 'tel', placeholder: '10 dígitos', max: 24, attrs: 'inputmode="tel" autocomplete="off"', optional: true })}
      <div class="field"><span class="flabel">¿Es de la casa o de fuera?</span>${choice('nc-kind', [{ v: 'externo', label: 'De fuera' }, { v: 'interno', label: 'De la casa' }], 'externo')}</div>
      <p class="err hidden" id="nc-err" role="alert"></p>
    </div>`,
    acts: [{ label: 'Cancelar', cls: 'plain', value: null }, {
      label: 'Guardar',
      value: (w) => {
        const name = $('#nc-name', w).value.trim();
        if (!name) { const e = $('#nc-err', w); e.textContent = 'Escribe el nombre'; e.classList.remove('hidden'); $('#nc-name', w).focus(); return undefined; }
        return { name, specialty: $('#nc-spec', w).value.trim(), phone: $('#nc-phone', w).value.trim(), kind: $('[data-choice="nc-kind"] .ch.on', w).dataset.v };
      },
    }],
    onOpen: (w) => { bindChoice(w, 'nc-kind'); setTimeout(() => $('#nc-name', w).focus(), 60); },
  });
  if (!res) return null;
  try {
    const r = await api('POST', '/providers', res);
    await loadBoot();
    return { id: r.id };
  } catch (e) { toast(e.message, { bad: true }); return null; }
}

async function prioSheet(t, after) {
  const v = await sheet({ title: 'Prioridad', sub: t.title, opts: [1, 2, 3, 4].map((p) => ({ value: p, label: PRIO[p], sub: PRIO_HINT[p], on: t.priority === p, html: `<span class="pdot p${p}"></span>` })) });
  if (v && v !== t.priority) patchTask(t, { priority: v }, `Prioridad: ${PRIO[v]}`, after, { priority: t.priority });
}
// One answer to "¿dónde?": an area from the list, or a place written by hand. An administrator can turn a written
// place into an area of the list from here.
async function areaSheet(t, after) {
  const place = t.area_id ? '' : (t.place || '');
  const undo = { area_id: t.area_id || null, place: t.place || null };
  const v = await sheet({
    title: '¿Dónde?', sub: t.title,
    opts: [...activeAreas().map((a) => ({ value: a.id, label: a.name, on: t.area_id === a.id, html: `<span class="pdot tagc c-${a.color}"></span>` })),
      { value: 'otro', label: 'Otro lugar…', sub: place, on: !!place, html: '<span class="pdot tagc c-grey"></span>' },
      ...(place && isAdmin() ? [{ value: 'add', label: `Agregar «${place}» a la lista`, sub: 'Queda como área para todos', icon: 'plus' }] : []),
      { value: 0, label: 'Sin área', on: !t.area_id && !place }],
  });
  if (v === null || v === undefined) return;
  if (v === 'otro') {
    const txt = await inputSheet('Otro lugar', place, 'Guardar', { sub: t.title, placeholder: 'Escribe el lugar', max: 80 });
    if (!txt || txt === place) return;
    return patchTask(t, { place: txt }, `Lugar: ${txt}`, after, undo);
  }
  if (v === 'add') {
    const name = await inputSheet('Nueva área', place.slice(0, 40), 'Agregar', { sub: 'Aparecerá en la lista de todos', max: 40 });
    if (!name) return;
    try {
      const r = await api('POST', '/areas', { name });
      await loadBoot();
      return patchTask(t, { area_id: r.id }, `Área nueva: ${name}`, after);
    } catch (e) { return toast(e.message, { bad: true }); }
  }
  if (v === (t.area_id || 0) && !(v === 0 && place)) return;
  patchTask(t, v ? { area_id: v } : { area_id: null, place: null }, v ? `Área: ${areaOf(v).name}` : 'Quedó sin área', after, undo);
}
async function equipSheet(t, after) {
  const list = S.equipment.filter((e) => e.active);
  const near = list.filter((e) => !t.area_id || e.area_id === t.area_id);
  const rest = list.filter((e) => !near.includes(e));
  const opt = (e, group) => ({ value: e.id, label: e.name, on: t.equipment_id === e.id, group, sub: (areaOf(e.area_id) || {}).name || '' });
  const v = await sheet({
    title: 'Equipo', sub: 'Así queda en el historial del equipo.',
    opts: [...near.map((e) => opt(e, t.area_id && rest.length ? 'De esta área' : '')), ...rest.map((e) => opt(e, 'De otras áreas')), { value: 0, label: 'Ninguno', on: !t.equipment_id, group: list.length ? 'Otro' : '' }],
  });
  if (v === null || v === (t.equipment_id || 0)) return;
  patchTask(t, { equipment_id: v || null }, v ? 'Equipo guardado' : 'Quedó sin equipo', after, { equipment_id: t.equipment_id });
}
async function costSheet(t, after) {
  const res = await sheet({
    title: 'Costo', sub: 'Lo que costó en total: material y mano de obra.',
    body: `<div class="pad"><label class="sr" for="cs-in">Costo</label><div class="money-in"><span>$</span><input class="input" id="cs-in" type="number" inputmode="decimal" min="0" step="1" value="${t.cost ?? ''}" placeholder="0"></div></div>`,
    acts: [{ label: 'Cancelar', cls: 'plain', value: null }, { label: 'Guardar', value: (w) => ({ cost: $('#cs-in', w).value }) }],
    onOpen: (w) => setTimeout(() => $('#cs-in', w).focus(), 60),
  });
  if (res) patchTask(t, { cost: res.cost === '' ? null : res.cost }, 'Costo guardado', after);
}
const NA_WORDS = ['Está repetido', 'No era una falla', 'Ya no se necesita'];
// How long the job should take: what the week planner uses for the size of its block.
async function estSheet(t, after) {
  const opts = [[15, '15 min'], [30, '30 min'], [60, '1 h'], [90, '1 h 30'], [120, '2 h'], [180, '3 h'], [240, 'Medio día', '4 h'], [480, 'Todo el día', '8 h']];
  const v = await sheet({
    title: '¿Cuánto tiempo lleva?', sub: t.title,
    opts: [...opts.map(([m, label, sub]) => ({ value: m, label, sub: sub || '', on: t.est_min === m })), { value: 0, label: 'Sin estimar', on: !t.est_min }],
  });
  if (v === null || v === undefined || (v || null) === (t.est_min || null)) return;
  await patchTask(t, { est_min: v || null }, v ? `Tiempo: ${fmtDur(v)}` : 'Sin tiempo estimado', after, { est_min: t.est_min || null });
}
async function statusSheet(t, after) {
  const cur = t.status === 'en_espera' ? 'en_espera:' + (t.wait_reason || 'proveedor') : t.status;
  const O = [
    ['pendiente', 'Por hacer', 'Todavía nadie empieza', 'tasks'], ['en_proceso', 'En curso', 'Ya alguien está en esto', 'play'],
    ['en_espera:material', 'Esperando material', 'Falta una pieza o un insumo', 'pause'], ['en_espera:proveedor', 'Esperando al externo', 'Lo tiene que venir a hacer alguien de fuera', 'pause'],
    ['hecha', 'Hecho', 'Quedó resuelto', 'check'], ['cancelada', 'No aplica', 'Repetido, no era falla o ya no se necesita', 'x'],
  ];
  const key = await sheet({ title: 'Estado', sub: t.title, opts: O.map(([value, label, sub, icon]) => ({ value, label, sub, icon, on: value === cur })) });
  if (!key || key === cur) return;
  if (key === 'hecha') return completeSheet(t, after);
  const [status, wait] = key.split(':');
  const data = { status };
  if (wait) data.wait_reason = wait;
  if (status === 'en_proceso' && !t.provider_id && myCard()) data.provider_id = myCard();
  if (status === 'cancelada') {
    const why = await sheet({ title: 'No aplica', sub: '¿Por qué?', opts: NA_WORDS.map((r) => ({ value: r, label: r })) });
    if (!why) return;
    data.note = why;
  }
  const label = O.find((o) => o[0] === key)[1];
  patchTask(t, data, label, after, { status: t.status, wait_reason: t.wait_reason });
}
async function editSheet(t, after) {
  const files = [];
  const res = await sheet({
    title: 'Editar',
    body: `<div class="pad">${fInput('ed-title', '¿Qué pasa?', { value: t.title, max: 200 })}${fText('ed-desc', 'Detalles', { value: t.description, optional: true, rows: 4 })}
      ${t.id > 0 ? `<div class="field"><span class="flabel">Agregar fotos ${optTxt}</span>${pickerHtml('ed-pick', { label: 'Tomar foto' })}</div>` : ''}<p class="err hidden" id="ed-err" role="alert"></p></div>`,
    onOpen: (w) => { if (t.id > 0) bindPicker(w, 'ed-pick', files); },
    acts: [{ label: 'Cancelar', cls: 'plain', value: null }, {
      label: 'Guardar',
      value: (w) => {
        const title = $('#ed-title', w).value.trim();
        if (!title) { const e = $('#ed-err', w); e.textContent = 'Escribe qué pasa'; e.classList.remove('hidden'); return undefined; }
        return { title, description: $('#ed-desc', w).value.trim() };
      },
    }],
  });
  if (!res) return;
  // only send the text when it changed, so adding a photo alone doesn't log an edit
  const changed = res.title !== t.title || res.description !== (t.description || '').trim();
  if (!files.length) { if (changed) patchTask(t, res, 'Guardado', after); return; }
  if (changed) await patchTask(t, res, 'Guardado', () => {});
  const ok = await uploadAll(`/tasks/${t.id}/photos`, files);
  if (ok) toast(ok === 1 ? 'Foto guardada' : `${ok} fotos guardadas`);
  after();
}

// ---------- one pendiente ----------
async function viewTask(id, keep = false) {
  UI.view = 'task';
  if (!keep) loading({});
  let d;
  try { d = await api('GET', '/tasks/' + id); } catch (e) { return errorView(e.message, {}); }
  const t = d.task;
  const open = isOpen(t);
  const late = isLate(t);
  const waiting = t.pending || t.photos_waiting ? `<p class="pendmsg">${ic('clock')}${t.id < 0 ? 'Está en el teléfono: se enviará solo cuando haya señal' : 'Hay cambios en el teléfono que se enviarán cuando haya señal'}${t.photos_waiting ? `, con ${plural(t.photos_waiting, 'foto', 'fotos')}` : ''}.</p>` : '';
  const due = dueInfo(t);
  const me = myCard();
  const reload = () => viewTask(id, true);
  const cell = (key, label, value, { cls = '', under = '' } = {}) => `<div class="cell ${cls}"><button type="button" class="cmain" data-set="${key}"><span class="cl">${label}</span><span class="cv">${value}</span>${ic('chev')}</button>${under ? `<div class="cunder">${under}</div>` : ''}</div>`;
  const contact = t.provider_phone && t.provider_id !== me ? `<a class="b line sm" href="${telHref(t.provider_phone)}">${ic('phone')}Llamar</a>
      <button type="button" class="b line sm wa" data-watask>${ic('wa')}WhatsApp</button>` : '';
  const stCls = t.status === 'hecha' ? 'ok' : t.status === 'en_proceso' ? 'go' : t.status === 'en_espera' ? 'wait' : t.status === 'cancelada' ? 'off' : '';
  const notes = d.notes;
  render(header(`Pendiente #${t.id}`, { back: true, right: `<button class="ib" data-menu aria-label="Más opciones">${ic('more')}</button>` }) + `<div class="wrap detail">
    ${late ? `<div class="banner bad" role="status">${ic('alert')}<div class="grow"><b>${esc(due.text)}</b><span>Era para el ${esc(fmtDay(t.due_date, { weekday: true, rel: false }))}.${t.postponed ? ` Pospuesto ${t.postponed === 1 ? '1 vez' : t.postponed + ' veces'}.` : ''}</span></div>
        <button class="b line sm" data-set="who">${t.provider_id ? 'Pasar a otro' : 'Asignar'}</button></div>` : ''}
    ${d.photos.length ? `<div id="d-photos" class="top">${photoGrid(d.photos, 'd-file', { big: true })}</div>` : ''}
    ${waiting}<div class="hero">
      <div class="hmeta">${areaTag(t)}${t.kind === 'preventivo' ? `<span class="pill">${ic('repeat')}Preventivo</span>` : t.kind === 'servicio' ? '<span class="pill">Servicio</span>' : ''}${open && t.priority === 1 ? `<b class="urgent">${ic('flag')}Urgente</b>` : ''}</div>
      <h2>${esc(t.title)}</h2>
      <p class="by">${t.created_by_name ? `${t.kind === 'servicio' ? 'Lo anotó' : t.kind === 'preventivo' ? 'Plan de' : 'Lo reportó'} ${esc(t.created_by_name)}` : 'Lo creó el plan preventivo'} ${esc(fmtWhen(t.created_at))}</p>
      ${t.description ? descHTML(t, open) : ''}
    </div>
    ${d.photos.length ? '' : `<div id="d-photos">${photoGrid(d.photos, 'd-file')}</div>`}
    <div class="cells">
      ${cell('status', 'Estado', `<span class="pill big ${stCls}">${esc(statusText(t))}</span>${t.status === 'hecha' && t.completed_at ? `<span class="csub">${esc(fmtDay(localYmd(t.completed_at)))}</span>` : ''}`)}
      ${cell('who', 'Lo hace', t.provider_id ? `${esc(t.provider_name)}${t.provider_kind === 'externo' ? `<span class="csub">${t.provider_specialty ? esc(t.provider_specialty) + ', externo' : 'Externo'}${t.coord_name ? `. Lo coordina ${esc(t.coord_by === S.user.id ? 'tú' : first(t.coord_name))}` : ''}</span>` : ''}` : '<span class="un">Sin asignar</span>', { under: contact })}
      ${open ? cell('due', 'Fecha', due.cls === 'none' ? '<span class="un">Sin fecha</span>' : `<span class="due ${due.cls}">${ic(due.icon)}${esc(due.text)}</span><span class="csub">${esc(fmtDay(t.due_date, { weekday: true, rel: false }))}${t.plan_min !== null && t.plan_min !== undefined ? ` a las ${fmtClock(t.plan_min)}` : ''}${t.postponed ? `, pospuesto ${t.postponed === 1 ? '1 vez' : t.postponed + ' veces'}` : ''}</span>`, { cls: late ? 'late' : '' }) : ''}
      ${open && t.when_ok ? cell('when', 'Le conviene', esc(t.when_ok)) : ''}
      ${open ? cell('est', 'Tiempo', t.est_min ? fmtDur(t.est_min) : '<span class="muted">Sin estimar</span>') : ''}
      ${cell('prio', 'Prioridad', `<span class="pdot p${t.priority}"></span>${PRIO[t.priority]}`)}
      ${cell('area', 'Dónde', t.area_name || t.place ? areaTag(t) : '<span class="un">Sin área</span>')}
      ${t.pet_id ? `<div class="cell"><a class="cmain" href="#/m/${t.pet_id}"><span class="cl">Mascota</span><span class="cv">${esc(t.pet_name || 'Ver')}</span>${ic('chev')}</a></div>` : ''}
      ${cell('equip', 'Equipo', t.equipment_id ? esc(t.equipment_name) : '<span class="muted">Ninguno</span>', { under: t.equipment_id ? `<a class="b line sm" href="#/e/${t.equipment_id}">${ic('wrench')}Ver el equipo</a>` : '' })}
      ${cell('cost', 'Costo', t.cost ? money(t.cost) : '<span class="muted">Sin anotar</span>')}
    </div>
    <h2 class="sec">Notas e historial</h2>
    <ul class="timeline">${notes.map((nt) => nt.kind === 'sistema'
      ? `<li class="sys"><span class="tdot"></span><p class="grow">${esc(nt.body)}</p><span class="tt">${esc(fmtDateTime(nt.created_at))}</span></li>`
      : `<li class="note" data-note="${nt.id}">${avatar(nt.user_name || '?')}<div class="nb"><p class="nh"><b>${esc(nt.user_name || 'Alguien')}</b> <span class="tt">${esc(fmtDateTime(nt.created_at))}</span>
          ${!nt.pending && (isAdmin() || nt.user_id === S.user.id) ? `<button class="linkbtn del" data-delnote="${nt.id}">Borrar</button>` : ''}</p><p class="nt">${esc(nt.body)}</p></div></li>`).join('')}</ul>
    <div class="composer"><label class="sr" for="d-note">Escribe una nota</label><textarea class="input" id="d-note" rows="1" placeholder="Escribe una nota" maxlength="4000"></textarea>
      ${t.id > 0 ? `<label class="ib cam" for="d-file-cam" role="button" tabindex="0" aria-label="Agregar foto">${ic('camera')}</label>` : ''}<button class="ib send" id="d-send" aria-label="Guardar nota" disabled>${ic('send')}</button></div>
  </div>`, {
    keepScroll: keep,
    bar: open
      ? `<button class="b tonal" data-set="due">${ic('clock')}${!isAdmin() && !(myCard() && t.provider_id === myCard()) ? 'Cuándo me conviene' : t.due_date ? 'Posponer' : 'Poner fecha'}</button><button class="b ok grow" data-finish>${ic('check')}Hecho</button>`
      : `<button class="b tonal grow" data-reopen>${ic('undo')}Volver a abrir</button>`,
  });
  const acts = { status: statusSheet, who: assignSheet, due: dateSheet, when: whenSheet, est: estSheet, prio: prioSheet, area: areaSheet, equip: equipSheet, cost: costSheet };
  $$('[data-set]', APP).forEach((b) => (b.onclick = () => acts[b.dataset.set](t, reload)));
  const fin = $('[data-finish]');
  if (fin) fin.onclick = () => completeSheet(t, reload);
  const wt = $('[data-watask]');
  if (wt) wt.onclick = () => waTask(t, provOf(t.provider_id) || { name: t.provider_name, phone: t.provider_phone, kind: t.provider_kind }, `Hola ${first(t.provider_name)}, sobre este pendiente de mantenimiento en Dos Búhos:`);
  const ro = $('[data-reopen]');
  if (ro) ro.onclick = () => patchTask(t, { status: 'pendiente' }, 'Abierto otra vez', reload, { status: t.status });
  bindSteps(APP, t);
  bindPhotoGrid(APP, 'd-file', `/tasks/${id}/photos`, reload);
  const cam = $('.composer .cam', APP);
  if (cam) cam.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#d-file-cam').click(); } };
  const note = $('#d-note');
  const send = $('#d-send');
  note.oninput = () => {
    send.disabled = !note.value.trim();
    note.style.height = 'auto';
    note.style.height = Math.min(160, note.scrollHeight + 2) + 'px';
  };
  send.onclick = async () => {
    const v = note.value.trim();
    if (!v) return;
    send.disabled = true;
    try { await api('POST', `/tasks/${id}/notes`, { body: v }); touch(); toast('Nota guardada'); reload(); } catch (e) { toast(e.message, { bad: true }); send.disabled = false; }
  };
  $$('[data-delnote]').forEach((b) => (b.onclick = () => {
    const li = b.closest('li');
    later('Nota borrada', () => api('DELETE', '/notes/' + b.dataset.delnote), { hide: () => li.classList.add('hidden'), undo: () => li.classList.remove('hidden') });
  }));
  $('[data-menu]').onclick = async () => {
    const opts = [{ value: 'edit', label: 'Editar', sub: 'Título, detalles y fotos', icon: 'edit' }, { value: 'share', label: 'Compartir por WhatsApp', icon: 'wa' }];
    if (open) opts.push({ value: 'na', label: 'No aplica', sub: 'Repetido, no era falla o ya no se necesita', icon: 'x' });
    if (isAdmin()) opts.push({ value: 'delete', label: 'Eliminar', sub: 'Se borran sus fotos y notas', icon: 'trash', cls: 'danger' });
    const v = await sheet({ title: `Pendiente #${t.id}`, opts });
    if (v === 'edit') editSheet(t, reload);
    else if (v === 'share') window.open(`https://wa.me/?text=${encodeURIComponent(taskMsg(t))}`, '_blank');
    else if (v === 'na') {
      const why = await sheet({ title: 'No aplica', sub: '¿Por qué?', opts: NA_WORDS.map((r) => ({ value: r, label: r })) });
      if (why) patchTask(t, { status: 'cancelada', note: why }, 'No aplica', reload, { status: t.status, wait_reason: t.wait_reason });
    } else if (v === 'delete') {
      if (await confirmSheet('¿Eliminar este pendiente?', 'Se borran también sus fotos y notas. No se puede deshacer.', 'Eliminar', true)) {
        try { await api('DELETE', '/tasks/' + id); touch(); toast('Eliminado'); goBack('#/'); } catch (e) { toast(e.message, { bad: true }); }
      }
    }
  };
  UI.refresh = reload;
}

// ---------- reporting ----------
async function viewReport(query = {}) {
  UI.view = 'report';
  const eq = query.equipo ? S.equipment.find((e) => e.id === Number(query.equipo)) : null;
  const pet = query.mascota ? S.pets.find((x) => x.id === Number(query.mascota)) : null;
  const petArea = S.areas.find((a) => a.name === 'Mascotas');
  const files = [];
  let area = eq ? eq.area_id : pet && petArea ? petArea.id : '';
  const day = isAdmin() && /^\d{4}-\d\d-\d\d$/.test(query.fecha || '') && query.fecha >= todayStr() ? query.fecha : '';   // came from the + beside a day
  render(header(eq ? 'Reportar falla' : 'Reportar', { back: true }) + `<form class="wrap form" id="r-form" novalidate>
    <div class="field"><span class="flabel">Foto ${optTxt}</span>${pickerHtml('r-pick')}</div>
    <div class="field"><label class="flabel" for="r-title">¿Qué pasa?</label>
      <input class="input big" id="r-title" type="text" maxlength="200" placeholder="Ej. Gotea la llave del baño de visitas" autocomplete="off" enterkeyhint="done"></div>
    ${eq ? `<div class="field"><span class="flabel">Equipo</span><p class="fixed">${ic('wrench')}${esc(eq.name)}</p></div>` : ''}
    ${pet ? `<div class="field"><span class="flabel">Mascota</span><p class="fixed">${ic('user')}${esc(pet.name)}</p></div>` : ''}
    ${areaSelect('r-area', area, { other: true })}
    <div class="field"><span class="flabel">¿Qué tan urgente?</span>
      ${choice('r-prio', [{ v: 1, label: 'Urgente', sub: 'Peligro, fuga o detiene el servicio', cls: 'urg' }, { v: 3, label: 'Normal', sub: 'Esta semana' }, { v: 4, label: 'Puede esperar', sub: 'Cuando se pueda' }], 3, { cls: 'stack' })}</div>
    <div class="field"><span class="flabel">¿Quién lo hace? ${optTxt}</span>
      <input type="hidden" id="r-who" value=""><button type="button" class="input whopick" id="r-whob">${whoLabel(null)}</button>
      ${isAdmin() ? '' : '<p class="hint">¿Conoces a quién llamar? Elige al externo y tú le das seguimiento.</p>'}</div>
    <div id="r-due-w" class="${isAdmin() ? '' : 'hidden'}">${fInput('r-due', isAdmin() ? 'Día' : '¿Qué día viene?', { type: 'date', value: isAdmin() ? day : '', attrs: `min="${todayStr()}"`, optional: true, hint: isAdmin() ? 'Si lo dejas en blanco, llega a la Bandeja para darle día.' : 'Si no sabes, déjalo en blanco.' })}</div>
    ${isAdmin() ? '' : fInput('r-when', '¿Cuándo te conviene?', { optional: true, max: 120, placeholder: 'Ej. mañana en la mañana', hint: 'Adrián o un administrador lo agenda.' })}
    ${day ? `<div class="field"><span class="flabel">Día</span><p class="fixed">${ic('cal')}${esc(cap(fmtDay(day, { weekday: true })))}</p></div>` : ''}
    <details class="more"><summary>Más detalles ${optTxt}${ic('down')}</summary>
      ${fText('r-desc', 'Detalles', { placeholder: 'Lo que ayude a quien lo va a arreglar', rows: 3 })}
      ${eq || pet ? '' : fSelect('r-equip', 'Equipo', equipmentOptions(area, ''))}
      ${pet || eq || !S.pets.length ? '' : fSelect('r-pet', 'Mascota', `<option value="">Ninguna</option>${S.pets.map((x) => `<option value="${x.id}">${esc(x.name)}${x.species ? ' (' + esc(x.species) + ')' : ''}</option>`).join('')}`)}
    </details>
    <p class="err hidden" id="r-err" role="alert"></p>
  </form>`, { tab: 'nuevo', bar: `<button class="b block lg" id="r-send" form="r-form" type="submit">${ic('send')}Enviar reporte</button>` });
  bindPicker(APP, 'r-pick', files);
  $('#r-whob').onclick = async () => {
    const cur = Number($('#r-who').value) || null;
    const res = await pickProvider({ current: cur });
    if (!res) return;
    let pid = res.id;
    if (res.add) { const c = await contactSheet(); if (!c) return; pid = c.id; }
    $('#r-who').value = pid || '';
    $('#r-whob').innerHTML = whoLabel(pid);
    if (isAdmin()) return;
    // with an externo they say the day it comes; otherwise Adrián gives it a day
    const ext = !!pid && (provOf(pid) || {}).kind === 'externo';
    $('#r-due-w').classList.toggle('hidden', !ext);
    if (!ext) $('#r-due').value = '';
    const w = $('#r-when'); if (w) w.closest('.field').classList.toggle('hidden', ext);
  };
  const where = bindAreaSelect('r-area', (v) => {
    area = v;
    const sel = $('#r-equip');
    if (sel) sel.innerHTML = equipmentOptions(v, sel.value);
  });
  const getPrio = bindChoice(APP, 'r-prio');
  const err = $('#r-err');
  $('#r-title').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } };
  $('#r-form').onsubmit = async (e) => {
    e.preventDefault();
    clearErrs(APP);
    const title = $('#r-title').value.trim();
    if (!title) return fieldErr($('#r-title'), 'Escribe qué pasa');
    const equipId = eq ? eq.id : ($('#r-equip') ? $('#r-equip').value || null : null);
    const petId = pet ? pet.id : ($('#r-pet') ? $('#r-pet').value || null : null);
    const place = where.place();
    if (where.isOther() && !place) return fieldErr(where.other, 'Escribe el lugar');
    if (!where.area() && !place && !equipId && !petId) return fieldErr(where.el, 'Elige dónde está el problema');
    const data = { title, area_id: where.area() || null, place: place || null, priority: Number(getPrio() || 3), description: $('#r-desc').value, equipment_id: equipId, pet_id: petId, provider_id: $('#r-who').value || null };
    if ($('#r-due') && $('#r-due').value) data.due_date = $('#r-due').value;
    if ($('#r-when') && $('#r-when').value.trim()) data.when_ok = $('#r-when').value.trim();
    const btn = $('#r-send');
    btn.disabled = true; btn.innerHTML = 'Enviando…';
    err.classList.add('hidden');
    try {
      const r = await api('POST', '/tasks', data);
      touch();
      if (files.length) await uploadAll(`/tasks/${r.task.id}/photos`, files);
      UI.sent = r.task;
      location.replace('#/enviado/' + r.task.id);
    } catch (ex) {
      btn.disabled = false; btn.innerHTML = `${ic('send')}Enviar reporte`;
      err.textContent = ex.message.startsWith('Sin señal') ? 'Sin señal. Tu reporte sigue aquí: vuelve a tocar Enviar cuando tengas internet.' : ex.message;
      err.classList.remove('hidden');
      err.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  };
}

async function viewReported(id) {
  UI.view = 'sent';
  let t = UI.sent && UI.sent.id === Number(id) ? UI.sent : null;
  if (!t) { try { t = (await api('GET', '/tasks/' + id)).task; } catch { location.replace('#/'); return; } }
  const co = S.settings.coordinator ? provOf(S.settings.coordinator) : null;
  const tell = co && co.phone && co.id !== myCard() && !t.provider_id;
  const pv = t.provider_id ? provOf(t.provider_id) : null;
  const send = pv && pv.phone && pv.id !== myCard() && t.id > 0;   // assigned while reporting: send it to them, photos and all
  render(`<div class="wrap sent">
    <div class="okmark">${ic('check')}</div>
    <h1>Reporte enviado</h1>
    <p class="lead">${esc(t.title)}</p>
    ${t.id < 0 ? '<p class="pendmsg">Sin señal: quedó guardado en el teléfono y se enviará solo cuando haya internet.</p>' : ''}
    <p class="small">${t.id < 0 ? '' : `Es el pendiente #${t.id}. `}${t.due_date ? `Quedó ${esc(dueInfo(t).text.toLowerCase())}.` : 'Está en la Bandeja, sin día todavía.'} ${t.provider_id ? `Lo tiene ${esc(first(t.provider_name))}.` : 'Falta asignarlo.'}</p>
    ${tell ? `<a class="b block lg wa" target="_blank" rel="noopener" href="${waHref(co.phone, taskMsg(t, `Hola ${first(co.name)}, reporté esto en Esmero:`))}">${ic('wa')}Avisar a ${esc(first(co.name))} por WhatsApp</a>` : ''}
    ${send ? `<button type="button" class="b block lg wa" data-watask>${ic('wa')}Mandárselo a ${esc(first(pv.name))} por WhatsApp</button>` : ''}
    <a class="b block lg ${tell || send ? 'tonal' : ''}" href="#/p/${t.id}">Ver el reporte</a>
    <a class="b block lg tonal" href="#/nuevo">${ic('plus')}Reportar otro</a>
    <a class="b block lg plain" href="${!isAdmin() ? '#/mio' : t.due_date ? '#/' : '#/bandeja'}">${!isAdmin() ? 'Ir a Lo mío' : t.due_date ? 'Ir al día de hoy' : 'Ir a la Bandeja'}</a>
  </div>`, { tab: 'nuevo' });
  const wt = $('[data-watask]');
  if (wt) wt.onclick = () => waTask(t, pv, `Hola ${first(pv.name)}, te paso este pendiente de mantenimiento en Dos Búhos:`);
}

// ---------- done ----------
async function viewDone(query = {}) {
  UI.view = 'done';
  const q = (query.q || '').trim();
  loading({});
  let r;
  try { r = await api('GET', `/tasks?view=done&limit=40${q ? '&q=' + encodeURIComponent(q) : ''}`); } catch (e) { return errorView(e.message, {}); }
  let list = r.tasks;
  let more = r.more;
  const draw = () => {
    render(header('Lo que ya se hizo', { back: true }) + `<div class="wrap">
      <form class="searchbar" id="dn-form" role="search">${ic('search')}<label class="sr" for="dn-q">Buscar</label><input id="dn-q" type="search" value="${esc(q)}" placeholder="Buscar en lo hecho" autocomplete="off" enterkeyhint="search"></form>
      ${list.length ? `<div class="list">${list.map((t) => taskRow(t)).join('')}</div>${more ? '<button class="b tonal block" id="dn-more">Ver más</button>' : ''}`
        : `<div class="empty"><h2>${q ? 'Nada con esa búsqueda' : 'Todavía no hay nada hecho'}</h2><p>${q ? 'Prueba con otra palabra.' : 'Lo que se marque como hecho aparece aquí.'}</p></div>`}
    </div>`, { keepScroll: list.length > 40 });
    $('#dn-form').onsubmit = (e) => { e.preventDefault(); const v = $('#dn-q').value.trim(); location.replace('#/hechos' + (v ? '?q=' + encodeURIComponent(v) : '')); };
    const m = $('#dn-more');
    if (m) m.onclick = async () => {
      m.disabled = true;
      try { const n = await api('GET', `/tasks?view=done&limit=40&offset=${list.length}${q ? '&q=' + encodeURIComponent(q) : ''}`); list = list.concat(n.tasks); more = n.more; draw(); } catch (e) { toast(e.message, { bad: true }); m.disabled = false; }
    };
  };
  draw();
}

// ---------- search ----------
async function viewSearch(query = {}) {
  UI.view = 'search';
  const q = (query.q || '').trim();
  render(header('Buscar', { back: true }) + `<div class="wrap">
    <form class="searchbar" id="s-form" role="search">${ic('search')}<label class="sr" for="s-q">Buscar</label><input id="s-q" type="search" value="${esc(q)}" placeholder="Pendientes, equipos, contactos" autocomplete="off" enterkeyhint="search"></form>
    <div id="s-res">${q ? `<div class="skel">${'<i></i>'.repeat(3)}</div>` : '<p class="small center">Escribe una palabra o el número del pendiente.</p>'}</div></div>`, {});
  const inp = $('#s-q');
  if (!q) inp.focus();
  const go = (v) => location.replace('#/buscar' + (v ? '?q=' + encodeURIComponent(v) : ''));
  $('#s-form').onsubmit = (e) => { e.preventDefault(); go(inp.value.trim()); inp.blur(); };
  inp.oninput = debounce(() => { if (inp.value.trim().length >= 2 || !inp.value.trim()) run(inp.value.trim()); }, 350);
  async function run(v) {
    const box = $('#s-res');
    if (!box) return;
    if (!v) { box.innerHTML = '<p class="small center">Escribe una palabra o el número del pendiente.</p>'; return; }
    let r;
    try { r = await api('GET', '/search?q=' + encodeURIComponent(v)); } catch (e) { box.innerHTML = `<div class="empty"><p>${esc(e.message)}</p></div>`; return; }
    if (!$('#s-res') || inp.value.trim() !== v) return;
    const none = !r.tasks.length && !r.equipment.length && !r.providers.length;
    box.innerHTML = none ? `<div class="empty"><h2>Nada con «${esc(v)}»</h2><p>Prueba con otra palabra.</p></div>` : `
      ${r.tasks.length ? `<h2 class="sec">Pendientes<span class="n">${r.tasks.length}</span></h2><div class="list">${r.tasks.map((t) => taskRow(t, { done: false })).join('')}</div>` : ''}
      ${r.equipment.length ? `<h2 class="sec">Equipos<span class="n">${r.equipment.length}</span></h2><div class="list">${r.equipment.map((e) => `<a class="lrow" href="#/e/${e.id}">${e.cover_id ? `<img class="lth" loading="lazy" src="/api/photos/${e.cover_id}?t=1" alt="">` : `<span class="lth ph0">${ic('wrench')}</span>`}<span class="grow"><b>${esc(e.name)}</b><span class="ls">${esc([e.brand_model, e.area_name].filter(Boolean).join(', '))}</span></span>${ic('chev')}</a>`).join('')}</div>` : ''}
      ${r.providers.length ? `<h2 class="sec">Contactos<span class="n">${r.providers.length}</span></h2><div class="list">${r.providers.map((p) => `<a class="lrow" href="#/c/${p.id}">${avatar(p.name)}<span class="grow"><b>${esc(p.name)}</b><span class="ls">${esc(p.kind === 'externo' ? (p.specialty || 'Externo') : 'De la casa')}</span></span>${ic('chev')}</a>`).join('')}</div>` : ''}`;
  }
  if (q) run(q);
}
