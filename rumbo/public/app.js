// Rumbo — phone app. One GET /api/estado paints everything; every change posts and repaints.
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let S = null;                                    // state from the server
const ui = { ini: 'activas', ideas: 'todo', logros: 'todo', con: 'abiertos' };

const AREA = { bar: 'Bar and coffee', restaurante: 'Restaurant', enoturismo: 'Wine tourism', eventos: 'Events', club: 'Club', alianzas: 'Partners', marketing: 'Marketing', costos: 'Costs', controles: 'Controls', equipo: 'Team' };
const ETAPA = { idea: 'Idea', planeacion: 'Planning', marcha: 'Live', resultado: 'Completed', pausada: 'Paused', cerrada: 'Closed' };
const ETAPA_L = { propuesta: 'Proposed', marcha: 'Running', resultado: 'Result' };
const MESES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const IC = {
  inicio: '<path d="M4 11l8-6.500 8 6.500"/><path d="M6 10v9h12v-9"/>',
  iniciativas: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.500"/><circle cx="12" cy="12" r=".800"/>',
  scorecard: '<path d="M5 19V11M10 19V6M15 19v-5M20 19V9"/>',
  ideas: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.600 10.800c.6.5 1 1.200 1 2v.2h5.200v-.2c0-.8.4-1.500 1-2A6 6 0 0 0 12 3z"/>',
  contactos: '<circle cx="9" cy="8" r="3.300"/><path d="M3.500 19c.8-3.300 3-4.800 5.500-4.800s4.700 1.500 5.500 4.800"/><path d="M16 6.500a3 3 0 0 1 0 5.600M17.500 14.600c1.700.6 2.700 2 3 4.400"/>',
  logros: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M9 20h6"/>',
};
let PRIO = new Set();
const TABS = [['inicio', 'Home'], ['iniciativas', 'Initiatives'], ['contactos', 'CRM'], ['scorecard', 'Scorecard'], ['logros', 'Wins']];

// ---- helpers
const fFecha = (f, conAnio) => { if (!f) return ''; const [y, m, d] = f.split('-').map(Number); return `${MESES[m - 1]} ${d}${conAnio || String(y) !== S.hoy.slice(0, 4) ? ' ' + y : ''}`; };
const diasEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const hace = (f) => { const d = diasEntre(f, S.hoy); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 14 ? `${d} days ago` : fFecha(f); };
const fNum = (v, u) => { if (v == null) return '—'; const n = Number(v).toLocaleString('en-US', { maximumFractionDigits: Math.abs(v) < 100 && v % 1 ? 1 : 0 }); return u === '$' ? '$' + n : u === '%' ? n + '%' : n; };
const uni = (u) => (u && u !== '$' && u !== '%' ? ' ' + esc(u) : '');
const tono = (n) => (n == null ? '' : n >= 70 ? 'alto' : n < 40 ? 'bajo' : '');
const anillo = (n, sm) => { const r = sm ? 18 : 44, c = 2 * Math.PI * r, t = sm ? 44 : 104, v = n == null ? 0 : n;
  return `<div class="anillo ${sm ? 'sm' : ''} ${tono(n)}"><svg viewBox="0 0 ${t} ${t}"><circle class="f" cx="${t / 2}" cy="${t / 2}" r="${r}"/><circle class="v" cx="${t / 2}" cy="${t / 2}" r="${r}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - v / 100)}"/></svg><div class="t"><b class="tnum">${n == null ? '—' : n}</b>${sm ? '' : '<span>of 100</span>'}</div></div>`; };
const partes = (s) => [['Pace', s.ritmo, 30], ['Progress', s.avance, 30], ['Result', s.resultado, 40]].map(([t, v, m]) => `<div class="parte"><span>${t}</span><b class="tnum">${v}<span style="font-weight:400;color:var(--muted)"> / ${m}</span></b><div class="bar"><i style="width:${Math.round(100 * v / m)}%"></i></div></div>`).join('');
const chipE = (e, mapa = ETAPA) => `<span class="chip e-${e}">${mapa[e] || e}</span>`;
const porId = (id) => S.iniciativas.find((i) => i.id === +id);
const toast = (t) => { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), 3200); };

async function api(path, method = 'GET', body) {
  const r = await fetch('api' + path, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Could not save. Check your connection.');
  return j;
}
async function cargar() { S = await api('/estado'); PRIO = new Set(S.biblioteca.filter((c) => c.destacada).map((c) => c.clave)); pintar(); }
async function hacer(fn, ok) { try { const r = await fn(); await cargar(); if (ok) toast(ok); return r; } catch (e) { toast(e.message); return null; } }

// ---- router
function ruta() { const h = location.hash.replace(/^#/, '') || 'inicio'; const [v, id] = h.split('/'); return { v, id }; }
function pintar() {
  const { v, id } = ruta(), tab = v === 'i' || v === 'ideas' ? 'iniciativas' : v === 'c' ? 'contactos' : v;
  const nav = TABS.map(([k, t]) => `<a href="#${k}" ${k === tab ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg><span>${t}</span></a>`).join('');
  $('#tabs').innerHTML = nav; $('#nav').innerHTML = nav + `<a href="#rol" ${v === 'rol' ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.600"/><path d="M4.500 20c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500"/></svg><span>My role</span></a><a href="#ideas" ${v === 'ideas' ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24">${IC.ideas}</svg><span>Ideas library</span></a><a href="#reporte" ${v === 'reporte' ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24"><path d="M7 3.500h7l4 4V20.500H7z"/><path d="M14 3.500V8h4M10 12h5M10 15.500h5"/></svg><span>Monday report</span></a>`;
  $('#me').textContent = S.yo.nombre; $('#fab').hidden = !S.yo.puede; $('#pop').hidden = true;
  $('#rol').toggleAttribute('aria-current', v === 'rol'); if (v === 'rol') $('#rol').setAttribute('aria-current', 'page');
  const det = ['i', 'reporte', 'ideas', 'c'].includes(v); $('#atras').hidden = !det; $('.brand.mob').hidden = det;
  const vistas = { inicio: vInicio, iniciativas: vIniciativas, i: () => vDetalle(id), ideas: vIdeas, logros: vLogros, contactos: vContactos, rol: vRol, scorecard: vScorecard, reporte: () => vReporte(id), c: () => vLead(id) };
  const [titulo, html] = (vistas[v] || vInicio)();
  $('#titulo').textContent = titulo; $('#main').innerHTML = html;
  if (pintar.ultima !== location.hash) { window.scrollTo(0, 0); pintar.ultima = location.hash; }
}

// ---- Inicio
const fPesos = (v) => '$' + Math.round(v || 0).toLocaleString('en-US');
function vInicio() {
  const act = S.iniciativas.filter((i) => i.score), p = S.yo.puede;
  const mes = S.hoy.slice(0, 7), delMes = S.logros.filter((l) => l.fecha.startsWith(mes)).length;
  let h = cardSemana() + cardScore();
  // What his work brings in: the contribution he is measured on, in pesos and in wins.
  const im = S.impacto;
  h += `<section class="card"><div class="head"><h2>What your work brings in</h2><span class="note">your estimates</span></div>${im.registros
    ? `<div class="kpis"><div><b class="tnum">${fPesos(im.ventana)}</b><span>last ${S.ventana} days</span></div><div><b class="tnum">${fPesos(im.ingreso)}</b><span>revenue, since start</span></div><div><b class="tnum">${fPesos(im.ahorro)}</b><span>savings, since start</span></div></div>`
    : '<p class="note">Each weekly check-in asks what that initiative brought in or saved. An estimate is fine: this adds up what your work generates.</p>'}
    ${S.clubNuevos ? `<div class="fila" style="margin-top:10px"><div class="cx"><b>${S.clubVentas.filter((x) => x.inicio.startsWith(mes)).length} wine club sign-ups closed this month</b><span>${S.clubVentas.length} claimed in total${S.comisionClub != null ? ` · ${fPesos(S.comisionClub * S.clubVentas.filter((x) => x.inicio.startsWith(mes)).length)} commission this month` : ''}</span></div><a class="btn sm" href="#contactos">Club</a></div>` : ''}
    <div class="fila" style="margin-top:${S.clubNuevos ? 0 : 10}px"><div class="cx"><b>${S.logros.length} wins logged</b><span>${delMes} this month · ${S.logros.filter((l) => l.etapa === 'resultado').length} with results</span></div><a class="btn sm" href="#logros">Wins</a></div></section>`;
  h += cardGoogle();
  const cb = S.cobertura;
  if (cb) h += `<section class="card"><div class="head"><h2>Cost coverage</h2><button class="lnk" data-a="ajustes">${cb.costo ? 'Adjust' : 'Set cost'}</button></div>${cb.costo
    ? `<div class="linea"><div><b class="tnum" style="font-size:1.6rem;font-weight:700;letter-spacing:-.02em">${cb.pct}%</b><span class="note"> of ${fPesos(cb.costo)} a month · ${S.ventana} days</span></div></div>
       <div class="bar ${cb.pct >= 100 ? 'ok' : 'bajo'}" style="margin-top:8px"><i style="width:${Math.min(100, cb.pct)}%"></i></div>
       <p class="note" style="margin-top:8px">Contribution ${fPesos(cb.aporte)}: savings ${fPesos(cb.ahorro)} in full, plus revenue ${fPesos(cb.ingreso)} at ${cb.margen}% margin. ${cb.ahorro ? 'With those savings, covering his cost takes' : 'Covering his cost with revenue alone takes'} about ${fPesos(cb.ingresoNecesario)} in revenue a month. Only you see this card.</p>`
    : '<p class="note">Set his monthly cost to see whether what he logs covers it. Only you see this card.</p>'}</section>`;
  const au = S.autonomia, tot = au.resueltos + au.intervenciones;
  h += `<section class="card"><div class="head"><h2>The restaurant in your hands</h2><span class="note">goal ${au.meta}%</span></div>${tot
    ? `<div class="linea"><div><b class="tnum" style="font-size:1.6rem;font-weight:700;letter-spacing:-.02em">${au.pct}%</b><span class="note"> handled without escalating to Eric · ${S.ventana} days</span></div></div>
       <div class="bar ${au.pct >= au.meta ? 'ok' : ''}" style="margin-top:8px"><i style="width:${au.pct}%"></i></div>
       <p class="note" style="margin-top:8px">${au.resueltos} handled by the team · ${au.intervenciones} time${au.intervenciones === 1 ? '' : 's'} Eric had to step in.</p>`
    : '<p class="note">Log what you and Jess handle without escalating (staff, service, kitchen, bar, suppliers, guests), and each time Eric has to step in. The goal is 95%.</p>'}
    <div class="chips" style="margin-top:10px">${S.yo.director || S.yo.admin ? '<button class="btn sm" data-a="mando" data-tipo="resuelto">We handled it</button>' : ''}${S.yo.admin ? '<button class="btn sm" data-a="mando" data-tipo="intervencion">I had to step in</button>' : ''}</div></section>`;
  if (S.club) { const c = S.club, max = Math.max(4, ...c.porMes.map((m) => m.n));
    h += `<section class="card"><div class="head"><h2>Wine club</h2><span class="note">from the club system</span></div>
      <div class="kpis"><div><b class="tnum">${c.altas}</b><span>sign-ups, ${S.ventana} days</span></div><div><b class="tnum">${c.bajas}</b><span>cancellations</span></div><div><b class="tnum">${c.activos}</b><span>active members</span></div></div>
      <div class="mes" role="img" aria-label="Sign-ups by month">${c.porMes.map((m) => `<div><i class="${m.n >= 8 ? 'ok' : ''}" style="height:${Math.max(3, Math.round(100 * m.n / max))}%"><b>${m.n}</b></i>${MESES[+m.mes.slice(5) - 1]}</div>`).join('')}</div>
      <p class="note" style="margin-top:8px">Sign-ups by month; the scorecard target is 8 net a month. ${c.ultima ? `Last one ${fFecha(c.ultima)}.` : ''}</p></section>`; }
  return ['Rumbo', h];
}

// "Your week": everything that needs him, in order, one action each. This is the roadmap's to-do list.
function cardSemana() {
  const p = S.yo.puede, it = [], lunesHoy = lunesC(S.hoy);
  const due = S.informes.find((x) => x.semana === S.semanaDebida);
  if (due && !due.enviado) { const tarde = S.hoy > lunesHoy || (S.hoy === lunesHoy && new Date().getHours() >= 12);
    it.push({ t: 'Monday report', d: `Week of ${fSemana(due.semana)} · ${tarde ? 'late' : 'due today before 12:00'}`, malo: tarde, a: `<a class="btn sm pri" href="#reporte/${due.semana}">Open</a>` }); }
  for (const m of [masD(S.hoy.slice(0, 7) + '-01', -1).slice(0, 7), S.hoy.slice(0, 7)]) {
    if (S.desde && m < S.desde.slice(0, 7)) continue;
    const lv = ultimoViernes(m); if (S.hoy >= lv && !S.cierres.some((c) => c.mes === m))
      it.push({ t: `Monthly close · ${fMes(m)}`, d: `Costs, events, complaints · was due ${fFecha(lv)}`, malo: S.hoy > masD(lv, 3), a: p ? `<button class="btn sm" data-a="cierre" data-mes="${m}">Fill in</button>` : '' });
  }
  // Pre-loaded initiatives wait for his confirmation; until then they sit in one "confirm" line, not ten check-in lines.
  const porConf = S.iniciativas.filter((i) => i.revisar).length + S.logros.filter((l) => l.revisar).length;
  if (porConf && p) it.push({ t: `Confirm what we pre-loaded (${porConf})`, d: 'Your initiatives and wins since April: confirm or fix each one so it counts as yours', a: '<a class="btn sm" href="#iniciativas">Start</a>' });
  const act = S.iniciativas.filter((i) => i.score && !i.revisar);
  for (const i of act.filter((x) => x.sin60)) it.push({ t: i.titulo, href: `#i/${i.id}`, d: 'Live 60+ days with no measured revenue: kill or redesign', malo: true, a: `<a class="btn sm" href="#i/${i.id}">Decide</a>` });
  for (const i of act.filter((x) => !x.sin60 && (x.score.pendiente || x.score.hace > 7))) it.push({ t: i.titulo, href: `#i/${i.id}`, d: i.score.pendiente ? 'Ready for its first check-in' : `Last check-in ${hace(i.registros[0].fecha)}`, a: p ? `<button class="btn sm" data-a="registro" data-id="${i.id}">Check in</button>` : '' });
  for (const i of act.filter((x) => !x.sin60 && !x.score.pendiente && x.score.hace <= 7 && (!x.siguiente || (x.siguiente_fecha && x.siguiente_fecha < S.hoy)))) it.push({ t: i.titulo, href: `#i/${i.id}`, d: !i.siguiente ? 'Next step missing' : `Next step was due ${fFecha(i.siguiente_fecha)}`, a: p ? `<button class="btn sm" data-a="siguiente" data-id="${i.id}">Set</button>` : '' });
  const en2 = masD(S.hoy, 2);
  for (const c of abiertos().filter((c) => c.siguiente_fecha && c.siguiente_fecha <= en2).sort((a, b) => a.siguiente_fecha.localeCompare(b.siguiente_fecha)))
    it.push({ t: c.negocio || c.nombre, d: `CRM: ${c.siguiente || 'follow up'} · ${c.siguiente_fecha < S.hoy ? 'was due ' : ''}${c.siguiente_fecha === S.hoy ? 'today' : fFecha(c.siguiente_fecha)}`, malo: c.siguiente_fecha < S.hoy, a: `<button class="btn sm" data-a="contacto" data-id="${c.id}">Open</button>` });
  const sinPaso = abiertos().filter((c) => !c.siguiente || !c.siguiente_fecha);
  if (sinPaso.length) it.push({ t: `${sinPaso.length} open lead${sinPaso.length === 1 ? '' : 's'} with no next step`, d: 'Give each one a next step and a date, or mark it lost', a: '<a class="btn sm" href="#contactos">CRM</a>' });
  const porReclamar = (S.clubNuevos || []).filter((x) => !x.reclamada && S.desde && x.inicio >= S.desde).length;
  if (porReclamar && p) it.push({ t: `New wine club members to claim (${porReclamar})`, d: 'Claim the ones you or your team closed: it’s what your commission is based on', a: '<a class="btn sm" href="#contactos">Claim</a>' });
  const MAX = 7;
  return `<section class="card semana"><div class="head"><h2>Your week</h2><span class="note">${it.length ? `${it.length} to do` : 'on track'}</span></div>
    ${it.length ? it.slice(0, ui.todoSemana ? 99 : MAX).map((x) => `<div class="fila">${x.malo ? '<i class="punto malo" aria-hidden="true"></i>' : '<i class="punto" aria-hidden="true"></i>'}${x.href ? `<a class="cx" href="${x.href}">` : '<div class="cx">'}<b>${esc(x.t)}</b><span${x.malo ? ' style="color:var(--bad)"' : ''}>${esc(x.d)}</span>${x.href ? '</a>' : '</div>'}${x.a}</div>`).join('')
      + (it.length > MAX && !ui.todoSemana ? `<p class="note" style="margin-top:8px"><button class="lnk" data-a="todo-semana">${it.length - MAX} more</button></p>` : '')
      : `<p class="note">Everything is up to date: report sent, check-ins in, next steps set. Next Monday report: ${fFecha(masD(lunesHoy, 7))}.</p>`}
    ${!due || due.enviado ? `<p class="note" style="margin-top:10px">Monday report for ${fSemana(lunesHoy)}: <a href="#reporte/${lunesHoy}">fill it in as the week goes</a>.</p>` : ''}</section>`;
}

// Google, from Pulso: the rating, five-star reviews this month, and guests naming Michael.
function cardGoogle(lleno) {
  const g = S.google; if (!g) return '';
  const men = g.menciones || [], ult = men.slice(0, lleno ? 50 : 2), q = S.tablero && S.tablero.trimestre;
  const enQ = men.filter((m) => S.tablero && m.fecha >= trimestreInicio()).length;
  return `<section class="card"><div class="head"><h2>Guests on Google</h2><span class="note">synced by Pulso</span></div>
    <div class="kpis"><div><b class="tnum">${g.promedio != null ? g.promedio.toFixed(1) + '★' : '—'}</b><span>rating · ${g.total} reviews</span></div><div><b class="tnum">${g.mes5}</b><span>five-star this month</span></div><div><b class="tnum">${men.length}</b><span>name you${q ? ` · ${enQ} in ${q.split(' ')[0]}` : ''}</span></div></div>
    ${ult.map((m) => `<blockquote class="mencion ${m.tono === 'neg' ? 'neg' : ''}"><p>“${esc(m.cita || m.texto.slice(0, 160))}”</p><span>${'★'.repeat(m.estrellas)} · ${esc(m.autor || 'Guest')} · ${fFecha(m.fecha, true)}</span></blockquote>`).join('')}
    ${!lleno && men.length > 2 ? `<p class="note" style="margin-top:8px"><button class="lnk" data-a="menciones">All ${men.length} mentions</button></p>` : ''}
    ${!men.length ? '<p class="note" style="margin-top:8px">When a guest names you in a review, it shows up here.</p>' : ''}</section>`;
}
const trimestreInicio = () => { const y = S.hoy.slice(0, 4), q = Math.floor((+S.hoy.slice(5, 7) - 1) / 3); return `${y}-${String(q * 3 + 1).padStart(2, '0')}-01`; };

// ---- Iniciativas
function tarjetaIni(i) {
  const m = i.medidas.find((x) => x.lectura.meta != null), tarde = i.siguiente_fecha && i.siguiente_fecha < S.hoy;
  return `<a class="card ini${PRIO.has(i.clave) ? ' destacada' : ''}" href="#i/${i.id}"><div><h2>${PRIO.has(i.clave) ? '<span class="estrella" aria-label="Priority">★</span> ' : ''}${esc(i.titulo)}</h2><div class="chips"><span class="chip">${AREA[i.area] || i.area}</span>${chipE(i.etapa)}${i.revisar ? '<span class="chip aviso">To confirm</span>' : ''}${i.origen === 'sugerida' ? '<span class="chip">Suggested by Eric</span>' : ''}${i.sin60 ? '<span class="chip malo">60 days, no revenue</span>' : ''}</div></div>${i.score ? anillo(i.score.total, true) : ''}
    ${i.meta_ingreso ? `<div class="med"><span>Revenue: <b style="color:var(--text)">${fPesos(i.real)}</b> · goal ${fPesos(i.meta_ingreso)} a month</span></div>` : ''}
    ${m ? `<div class="med"><span>${esc(m.nombre)}: <b style="color:var(--text)">${fNum(m.lectura.valor, m.unidad)}</b> of ${fNum(m.lectura.meta, m.unidad)}${uni(m.unidad)}</span><div class="bar ${m.lectura.pct >= 1 ? 'ok' : ''}"><i style="width:${Math.round(100 * (m.lectura.pct || 0))}%"></i></div></div>` : ''}
    ${i.score ? `<div class="sig ${tarde ? 'tarde' : ''}">${i.siguiente ? `<span>Next:</span><b>${esc(i.siguiente)}${i.siguiente_fecha ? ' · ' + fFecha(i.siguiente_fecha) : ''}</b>` : '<span>Next step not set yet</span>'}</div>` : ''}</a>`;
}
function vIniciativas() {
  const g = { activas: S.iniciativas.filter((i) => i.score), ideas: S.iniciativas.filter((i) => i.etapa === 'idea'), fuera: S.iniciativas.filter((i) => ['pausada', 'cerrada'].includes(i.etapa)) };
  if (!g[ui.ini].length && ui.ini !== 'activas' ) ui.ini = 'activas';
  const seg = [['activas', 'In progress'], ['ideas', 'Ideas'], ['fuera', 'Paused and closed']].filter(([k]) => k === 'activas' || g[k].length)
    .map(([k, t]) => `<button data-f="ini:${k}" aria-pressed="${ui.ini === k}">${t}<span class="n">${g[k].length}</span></button>`).join('');
  const l = g[ui.ini].slice().sort((a, b) => (a.score && b.score ? (a.score.total ?? 101) - (b.score.total ?? 101) : 0));
  const vacio = `<div class="card vacio"><b>${ui.ini === 'activas' ? 'No initiatives in progress yet' : 'Nothing here'}</b>Pick an idea from the library or write your own.<br><a class="btn pri" href="#ideas">See ideas</a></div>`;
  const g0 = S.score;
  const salud = `<section class="card"><div class="hero">${anillo(g0.total, true)}<div><h2 style="font-size:1rem">Initiative health${g0.total == null ? '' : ` ${g0.total}/100`}</h2><p class="note">${g0.total == null ? (g0.pendientes ? `Starts with the first weekly check-in. ${g0.pendientes} ready to start.` : 'Adopt an idea to start.') : 'Whether the work is moving: check-ins, next steps, milestones and numbers.'} <button class="lnk" data-a="formula">How it’s scored</button></p></div></div></section>
    <a class="card idealink" href="#ideas"><svg viewBox="0 0 24 24" aria-hidden="true">${IC.ideas}</svg><div><b>Ideas library</b><span>${S.biblioteca.length} proven plays to adopt, starred ones first</span></div><svg viewBox="0 0 24 24" aria-hidden="true" class="flecha"><path d="m9 6 6 6-6 6"/></svg></a>`;
  return ['Initiatives', `${salud}<div class="seg">${seg}</div>${ui.ini === 'activas' && l.length ? `<p class="note">${S.activas} of ${S.tope} active slots (Planning and Live). The ones needing most attention first.</p>` : ''}${ui.ini === 'ideas' ? '<p class="note">Saved ideas. Open one and move it to Planning when you start working on it.</p>' : ''}<div class="lista">${l.length ? l.map(tarjetaIni).join('') : vacio}</div>`];
}

function vDetalle(id) {
  const i = porId(id); if (!i) return ['Initiative', '<div class="card vacio"><b>This initiative no longer exists</b><a class="btn" href="#iniciativas">Back</a></div>'];
  const p = S.yo.puede, s = i.score, logros = S.logros.filter((l) => l.iniciativa_id === i.id), coms = S.comentarios.filter((c) => c.tipo === 'iniciativa' && c.ref_id === i.id);
  const nomM = new Map(i.medidas.map((m) => [String(m.id), m]));
  let h = `<section class="card det"><div class="chips" style="margin-bottom:8px"><span class="chip">${AREA[i.area] || i.area}</span><span class="chip">${{ ingreso: 'Brings in revenue', ahorro: 'Saves money', base: 'Operating foundation' }[i.tipo]}</span>${i.revisar ? '<span class="chip aviso">To confirm</span>' : ''}</div>
    <h2 class="t">${esc(i.titulo)}</h2>${i.porque ? `<p class="porque">${esc(i.porque)}</p>` : ''}
    <div class="campo-linea"><label class="note" for="etapa">Stage</label>${p ? `<select class="sel" id="etapa" data-id="${i.id}">${Object.entries(ETAPA).map(([k, t]) => `<option value="${k}" ${k === i.etapa ? 'selected' : ''}>${t}</option>`).join('')}</select>` : chipE(i.etapa)}</div>
    ${i.revisar && p ? `<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri sm" data-a="confirmar-ini" data-id="${i.id}">${i.origen === 'sugerida' ? 'Confirm: I’m taking this on' : 'Confirm: yes, I’m working on this'}</button></div><p class="note" style="margin-top:6px">${i.origen === 'sugerida' ? 'Eric suggested this. Make it yours: change the milestones and targets however you see fit, or pause it if now isn’t the time.' : 'We loaded this from what you’ve already been doing. Adjust the stage, milestones and targets to reality.'}</p>` : ''}</section>`;
  if (i.sin60) h += `<section class="card alerta"><h2>Live ${i.diasVivo} days with no measured revenue</h2><p class="note" style="margin-top:4px">Tracker rule: a Live initiative without measured revenue in 60 days gets killed or redesigned. Log any revenue it has brought in, or decide.</p>${p ? `<div class="chips" style="margin-top:10px"><button class="btn sm" data-a="redisenar" data-id="${i.id}">Redesign: back to Planning</button><button class="btn sm" data-a="matar" data-id="${i.id}">Close it</button></div>` : ''}</section>`;
  if (s) h += `<section class="card"><div class="head"><h2>Next step</h2>${p ? `<button class="lnk" data-a="siguiente" data-id="${i.id}">${i.siguiente ? 'Change' : 'Set'}</button>` : ''}</div>${i.siguiente ? `<p><b style="font-weight:600">${esc(i.siguiente)}</b></p><p class="note" style="${i.siguiente_fecha && i.siguiente_fecha < S.hoy ? 'color:var(--bad)' : ''}">${i.siguiente_fecha ? (i.siguiente_fecha < S.hoy ? 'Was due ' : 'Due ') + fFecha(i.siguiente_fecha) : 'No date'}</p>` : '<p class="note">One concrete action, with a date.</p>'}</section>`;
  if (s && s.pendiente) h += `<section class="card"><p class="note">It starts counting at its first weekly check-in: what you did, the numbers and what’s next.</p>${p ? `<button class="btn pri sm" style="margin-top:10px" data-a="registro" data-id="${i.id}">First check-in</button>` : ''}</section>`;
  else if (s) h += `<section class="card"><div class="hero">${anillo(s.total)}<div class="partes">${partes(s)}</div></div>${s.notas.length ? `<ul class="notas">${s.notas.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}${s.porHitos ? '<p class="note" style="margin-top:8px">No numeric target: Result is scored by milestones done.</p>' : ''}</section>`;
  else if (i.etapa === 'idea') h += `<section class="card"><p class="note">It’s an idea: not scored yet. Move it to Planning when you start working on it${S.activas >= S.tope ? ` (you have ${S.activas} of ${S.tope} active slots: close or pause one first)` : ''}.</p></section>`;
  h += `<section class="card"><div class="head"><h2>Numbers</h2>${p ? `<button class="lnk" data-a="medida" data-id="${i.id}">Add</button>` : ''}</div>${i.medidas.length ? i.medidas.map((m) => { const l = m.lectura;
    return `<div class="medida"><div class="r"><b>${esc(m.nombre)}</b><span><b class="tnum">${fNum(l.valor, m.unidad)}</b>${l.meta != null ? ` of ${fNum(l.meta, m.unidad)}` : ''}${uni(m.unidad)}</span></div>${l.meta != null ? `<div class="bar ${l.pct >= 1 ? 'ok' : ''}"><i style="width:${Math.round(100 * (l.pct || 0))}%"></i></div>` : ''}
      <div class="pie"><span>${m.auto ? 'Automatic, from the club system' : m.modo === 'ultimo' ? 'Latest value' : 'Sum'} · ${S.ventana} days${m.sentido === 'baja' ? ' · lower is better' : ''}${l.meta == null ? ' · no target' : ''}</span>${p ? `<button class="lnk" data-a="medida" data-id="${i.id}" data-m="${m.id}">Edit</button>` : ''}</div></div>`; }).join('') : '<p class="note">No numbers yet. Add one or two that tell whether this is working.</p>'}</section>`;
  h += `<section class="card"><div class="head"><h2>Milestones</h2><span class="note">${i.pasos.filter((x) => x.hecho).length} of ${i.pasos.length}</span></div>${i.pasos.map((x) => `<label class="paso ${x.hecho ? 'hecho' : ''}"><input type="checkbox" data-paso="${x.id}" ${x.hecho ? 'checked' : ''} ${p ? '' : 'disabled'}><span>${esc(x.texto)}</span>${p ? `<button type="button" data-a="borra-paso" data-id="${x.id}" aria-label="Remove milestone">×</button>` : ''}</label>`).join('')}
    ${p ? `<form class="agrega" data-form="paso" data-id="${i.id}"><label class="c"><input name="texto" placeholder="Add a milestone" maxlength="200" aria-label="New milestone"></label><button class="btn">Add</button></form>` : ''}</section>`;
  if (['planeacion', 'marcha', 'resultado'].includes(i.etapa) || i.meta_ingreso || i.costo) h += cardTracker(i);
  const imp = i.registros.reduce((a, r) => a + (r.impacto || 0), 0);
  h += `<section class="card"><div class="head"><h2>Check-ins</h2>${imp ? `<span class="note">${fPesos(imp)} impact</span>` : ''}${p && s ? `<button class="btn pri sm" data-a="registro" data-id="${i.id}">Check in</button>` : ''}</div>${i.registros.length ? i.registros.slice(0, 12).map((r) => `<div class="reg"><div class="r"><span>${fFecha(r.fecha)}</span>${p ? `<button class="x" data-a="borra-reg" data-id="${r.id}" aria-label="Delete check-in">×</button>` : ''}</div>
      ${Object.keys(r.valores).length || r.impacto ? `<div class="v">${r.impacto ? `<span class="chip e-resultado">Impact ${fPesos(r.impacto)}</span>` : ''}${Object.entries(r.valores).map(([k, v]) => nomM.has(k) ? `<span class="chip">${esc(nomM.get(k).nombre)}: ${fNum(v, nomM.get(k).unidad)}</span>` : '').join('')}</div>` : ''}${r.nota ? `<p>${esc(r.nota)}</p>` : ''}</div>`).join('') : '<p class="note">One check-in a week: the numbers, what happened and what’s next.</p>'}</section>`;
  const cons = S.contactos.filter((c) => c.iniciativa_id === i.id);
  h += `<section class="card"><div class="head"><h2>CRM</h2>${p ? `<button class="lnk" data-a="contacto" data-ini="${i.id}">Add</button>` : ''}</div>${cons.length ? cons.map(filaContacto).join('') : '<p class="note">The clients and partners you are working for this initiative.</p>'}</section>`;
  h += `<section class="card"><div class="head"><h2>Wins from this initiative</h2>${p ? `<button class="lnk" data-a="logro" data-ini="${i.id}">Add</button>` : ''}</div>${logros.length ? logros.map((l) => `<div class="fila"><div class="cx"><b>${esc(l.titulo)}</b><span>${fFecha(l.fecha)}</span></div>${chipE(l.etapa, ETAPA_L)}</div>`).join('') : '<p class="note">No linked wins yet.</p>'}</section>`;
  h += `<section class="card"><div class="head"><h2>Notes and lessons</h2>${p ? `<button class="lnk" data-a="leccion" data-id="${i.id}">${i.leccion ? 'Edit' : 'Add'}</button>` : ''}</div>${i.leccion ? `<p style="white-space:pre-wrap">${esc(i.leccion)}</p>` : '<p class="note">What worked, what didn’t, what repeats. Every finished initiative leaves one: it is the business’s commercial memory.</p>'}</section>`;
  h += comentarios('iniciativa', i.id, coms);
  if (p) h += `<div style="display:flex;justify-content:center"><button class="btn peligro sm" data-a="borra-ini" data-id="${i.id}">Delete initiative</button></div>`;
  return [i.titulo, h];
}
const comentarios = (tipo, id, coms) => `<section class="card"><div class="head"><h2>Comments</h2></div>${coms.map((c) => `<div class="com"><div class="r"><span>${esc(c.nombre || c.por)} · ${hace(c.creado.slice(0, 10))}</span>${c.por === S.yo.email || S.yo.admin ? `<button class="x" data-a="borra-com" data-id="${c.id}" aria-label="Delete comment">×</button>` : ''}</div><p>${esc(c.texto)}</p></div>`).join('')}
  <form class="agrega" data-form="com" data-tipo="${tipo}" data-id="${id}"><label class="c"><input name="texto" placeholder="Write a comment" maxlength="1000" aria-label="Comment"></label><button class="btn">Send</button></form></section>`;

// ---- Ideas
function vIdeas() {
  const mias = new Map(S.iniciativas.filter((i) => i.clave && i.etapa !== 'cerrada').map((i) => [i.clave, i]));
  const f = { todo: () => true, ingreso: (c) => c.tipo === 'ingreso', ahorro: (c) => c.tipo === 'ahorro', base: (c) => c.tipo === 'base' };
  const cuenta = (k) => S.biblioteca.filter(f[k]).length;
  const seg = [['todo', 'All'], ['ingreso', 'Bring in revenue'], ['ahorro', 'Save money'], ['base', 'Foundations']].map(([k, t]) => `<button data-f="ideas:${k}" aria-pressed="${ui.ideas === k}">${t}<span class="n">${cuenta(k)}</span></button>`).join('');
  const l = S.biblioteca.filter(f[ui.ideas]), areas = S.areas.filter((a) => l.some((c) => c.area === a)), sug = S.yo.admin && !S.yo.director;
  const tarjeta = (c) => { const m = mias.get(c.clave);
    return `<details class="card idea${c.destacada ? ' destacada' : ''}"><summary><h2><span>${c.destacada ? '<span class="estrella" aria-label="Priority">★</span>' : ''}${esc(c.titulo)}</span></h2><p>${esc(c.resumen)}</p>${m ? `<div class="chips" style="margin-top:4px">${chipE(m.etapa)}<span class="chip">On your board</span></div>` : ''}</summary><div class="cuerpo">
      <div><h3>Why it pays</h3><p class="paga">${esc(c.paga)}</p></div><div><h3>First steps</h3><ol>${c.pasos.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></div>
      <div><h3>What you log</h3><div class="chips">${c.medidas.map((x) => `<span class="chip">${esc(x.nombre)}${x.meta != null ? ` · target ${fNum(x.meta, x.unidad)}${x.modo === 'ultimo' ? '' : x.periodo === 'semana' ? ' a week' : ' a month'}` : ''}</span>`).join('')}</div></div>
      ${m ? `<a class="btn" href="#i/${m.id}">Open on my board</a>` : S.yo.puede ? `<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-a="adoptar" data-clave="${c.clave}">${sug ? 'Suggest to Michael' : 'Adopt'}</button>${sug ? '' : `<button class="btn" data-a="adoptar" data-clave="${c.clave}" data-idea="1">Save as idea</button>`}</div>` : ''}</div></details>`; };
  const top = l.filter((c) => c.destacada), resto = l.filter((c) => !c.destacada);
  const h = (top.length ? `<div class="grupo prioridad"><h3>★ Priority now: fill the next two months</h3><p class="note">Empty weeks in the next two months come first. Start here.</p><div class="lista">${top.map(tarjeta).join('')}</div></div>` : '')
    + areas.filter((a) => resto.some((c) => c.area === a)).map((a) => `<div class="grupo"><h3>${AREA[a]}</h3>${a === 'bar' ? '<p class="note">The biggest open opportunity in the restaurant: quality of what comes out of the bar.</p>' : ''}<div class="lista">${resto.filter((c) => c.area === a).map(tarjeta).join('')}</div></div>`).join('');
  return ['Ideas', `<p class="note">Proven F&B director plays to bring in revenue or save money. Adopt one and it lands on your board with its milestones and numbers ready; everything can be adjusted.</p><div class="seg">${seg}</div>${h}${S.yo.puede ? `<div class="card vacio"><b>Have another in mind?</b>Write your own initiative.<br><button class="btn" data-a="nueva">Create your own initiative</button></div>` : ''}`];
}

// ---- Logros
// ---- Contactos (leads)
const TIPO_C = { operador: 'Tour operator', hotel: 'Hotel or concierge', planner: 'Wedding planner', etiqueta: 'Private label', empresa: 'Company', evento: 'Event', otro: 'Other' };
const ETAPA_C = { contacto: 'First contact', conversacion: 'In conversation', propuesta: 'Proposal', ganado: 'Won', perdido: 'Lost' };
const ABIERTAS = ['contacto', 'conversacion', 'propuesta'];
const abiertos = () => S.contactos.filter((c) => ABIERTAS.includes(c.etapa));
const chipC = (e) => `<span class="chip ${e === 'ganado' ? 'e-resultado' : e === 'propuesta' ? 'e-marcha' : e === 'perdido' ? '' : 'e-planeacion'}">${ETAPA_C[e]}</span>`;
function filaContacto(c) {
  const tarde = c.siguiente_fecha && c.siguiente_fecha < S.hoy, hoyEs = c.siguiente_fecha === S.hoy;
  const sub = ABIERTAS.includes(c.etapa)
    ? (c.siguiente ? `${esc(c.siguiente)}${c.siguiente_fecha ? ` · <span style="${tarde ? 'color:var(--bad);font-weight:600' : ''}">${tarde ? 'was due ' : ''}${hoyEs ? 'today' : fFecha(c.siguiente_fecha)}</span>` : ''}` : '<span style="color:var(--warn)">Next step missing</span>')
    : `${ETAPA_C[c.etapa]} ${c.cerrado ? fFecha(c.cerrado) : ''}`;
  const q = `${c.negocio} ${c.nombre} ${c.nota} ${TIPO_C[c.tipo]}`.toLowerCase();
  return `<a class="fila lead" href="#c/${c.id}" data-q="${esc(q)}">
    <span class="cx"><b>${esc(c.negocio || c.nombre)}${c.negocio && c.nombre ? ` <span style="font-weight:400;color:var(--muted)">· ${esc(c.nombre)}</span>` : ''}</b><span>${TIPO_C[c.tipo]}${c.valor ? ' · ' + fPesos(c.valor) : ''}${c.ultimoToque ? ` · last touch ${hace(c.ultimoToque)}` : ''}</span><span style="display:block">${sub}</span></span>${chipC(c.etapa)}</a>`;
}
function vContactos() {
  const f = { abiertos: (c) => ABIERTAS.includes(c.etapa), ganado: (c) => c.etapa === 'ganado', perdido: (c) => c.etapa === 'perdido' };
  const seg = [['abiertos', 'Open'], ['ganado', 'Won'], ['perdido', 'Lost']].filter(([k]) => k === 'abiertos' || S.contactos.some(f[k]))
    .map(([k, t]) => `<button data-f="con:${k}" aria-pressed="${ui.con === k}">${t}<span class="n">${S.contactos.filter(f[k]).length}</span></button>`).join('');
  const ab = abiertos(), valorAb = ab.reduce((a, c) => a + (c.valor || 0), 0);
  const embudo = `<p class="embudo">${ABIERTAS.map((e) => `<span><b class="tnum">${S.contactos.filter((c) => c.etapa === e).length}</b> ${ETAPA_C[e].toLowerCase()}</span>`).join('<i>›</i>')}</p>${valorAb ? `<p class="note">${fPesos(valorAb)} estimated in open leads</p>` : ''}`;
  const l = S.contactos.filter(f[ui.con] || f.abiertos).sort((a, b) => ui.con === 'abiertos' ? (a.siguiente_fecha || '9').localeCompare(b.siguiente_fecha || '9') : (b.cerrado || '').localeCompare(a.cerrado || ''));
  const vacio = `<div class="card vacio"><b>${S.contactos.length ? 'Nothing here' : 'No leads yet'}</b>Tour operators, hotels, planners, private-label accounts, companies: each with its next step, a date and every touch logged.</div>`;
  const buscar = S.contactos.length > 6 ? `<label class="c buscar"><input type="search" id="buscarC" placeholder="Search leads" aria-label="Search leads" autocomplete="off"></label>` : '';
  return ['CRM', `${S.yo.puede ? '<button class="btn pri ancho" data-a="contacto">Add lead</button>' : ''}
    <section class="card"><div class="head"><h2>Pipeline</h2><span class="note">${ab.length} open</span></div>${embudo}</section>
    <div class="seg">${seg}</div>${buscar}${ui.con === 'abiertos' && l.length ? '<p class="note">Soonest follow-ups first.</p>' : ''}${l.length ? `<section class="card" id="listaC">${l.map(filaContacto).join('')}</section>` : vacio}
    ${cardClub()}`];
}
function dContacto(id, iniId) {
  const c = S.contactos.find((x) => x.id === +id) || { nombre: '', negocio: '', tipo: 'operador', telefono: '', email: '', valor: '', etapa: 'contacto', siguiente: '', siguiente_fecha: '', iniciativa_id: iniId ? +iniId : null, nota: '' };
  const p = S.yo.puede, tel = (c.telefono || '').replace(/[^\d]/g, ''), wa = tel ? `https://wa.me/${tel.length === 10 ? '52' + tel : tel}` : '';
  if (!p) return abrir(c.negocio || c.nombre, `<div class="chips">${chipC(c.etapa)}<span class="chip">${TIPO_C[c.tipo]}</span>${c.valor ? `<span class="chip">${fPesos(c.valor)}</span>` : ''}</div>${c.siguiente ? `<p><b>Next:</b> ${esc(c.siguiente)} ${c.siguiente_fecha ? '· ' + fFecha(c.siguiente_fecha) : ''}</p>` : ''}${c.nota ? `<p style="white-space:pre-wrap">${esc(c.nota)}</p>` : ''}`, null);
  abrir(c.id ? (c.negocio || c.nombre) : 'New lead', `
    <div class="dos">${campo('Business', `<input name="negocio" maxlength="160" value="${esc(c.negocio)}" placeholder="e.g. Hotel Rosewood">`)}${campo('Person', `<input name="nombre" maxlength="160" value="${esc(c.nombre)}" placeholder="Name">`)}</div>
    ${campo('Type', `<select name="tipo">${Object.entries(TIPO_C).map(([k, t]) => `<option value="${k}" ${k === c.tipo ? 'selected' : ''}>${t}</option>`).join('')}</select>`)}
    <p class="note" id="nota-evento" ${c.tipo === 'evento' ? '' : 'hidden'}>Luis sells events: pass him the lead and track the follow-up here until it’s confirmed.</p>
    ${campo('Stage', `<select name="etapa">${Object.entries(ETAPA_C).map(([k, t]) => `<option value="${k}" ${k === c.etapa ? 'selected' : ''}>${t}</option>`).join('')}</select>`)}
    <div id="abierto" ${ABIERTAS.includes(c.etapa) ? '' : 'hidden'} style="display:grid;gap:14px">${campo('Next step', `<input name="siguiente" maxlength="160" value="${esc(c.siguiente)}" placeholder="e.g. Call to book a visit">`)}${campo('Due', `<input type="date" name="siguiente_fecha" value="${c.siguiente_fecha}">`)}</div>
    <p class="note" id="aviso-ganado" ${c.etapa === 'ganado' && !c.logro_id ? '' : 'hidden'}>Saving it as won logs a win, and its value adds to "What it brings in".</p>
    ${campo('Estimated value', `<div class="conu"><input type="number" inputmode="decimal" step="any" name="valor" value="${c.valor ?? ''}" placeholder="First order, event, or groups a month"><em>MXN</em></div>`, 'optional')}
    <div class="dos">${campo('Phone or WhatsApp', `<input name="telefono" inputmode="tel" maxlength="40" value="${esc(c.telefono)}">`)}${campo('Email', `<input name="email" inputmode="email" maxlength="160" value="${esc(c.email)}">`)}</div>
    ${wa ? `<a class="btn sm" href="${wa}" target="_blank" rel="noopener">Open WhatsApp</a>` : ''}
    ${campo('Initiative', `<select name="iniciativa_id"><option value="">None</option>${S.iniciativas.filter((i) => i.etapa !== 'cerrada' || i.id === c.iniciativa_id).map((i) => `<option value="${i.id}" ${i.id === c.iniciativa_id ? 'selected' : ''}>${esc(i.titulo)}</option>`).join('')}</select>`, 'opcional')}
    ${campo('Notes', `<textarea name="nota" maxlength="800" placeholder="What’s worth remembering">${esc(c.nota)}</textarea>`, 'optional')}`,
    async (d) => { if (!d.negocio.trim() && !d.nombre.trim()) throw new Error('Enter the business or the person');
      delete d._btn; const r = await api(c.id ? `/contactos/${c.id}` : '/contactos', c.id ? 'PATCH' : 'POST', { ...d, iniciativa_id: d.iniciativa_id || null });
      if (!c.id && r.id) setTimeout(() => { location.hash = '#c/' + r.id; }, 0);
      return r.ganado ? 'Won: logged as a win' : c.id ? 'Lead saved' : 'Lead added'; },
    { boton: c.id ? 'Save' : 'Add', extra: c.id ? `<button type="button" class="btn peligro" data-a="borra-contacto" data-id="${c.id}">Delete</button>` : '' });
  const f = $('form', dlg);
  f.addEventListener('change', (e) => {
    if (e.target.name === 'etapa') { $('#abierto', dlg).hidden = !ABIERTAS.includes(e.target.value); $('#aviso-ganado', dlg).hidden = !(e.target.value === 'ganado' && !c.logro_id); }
    if (e.target.name === 'tipo') $('#nota-evento', dlg).hidden = e.target.value !== 'evento';
  });
}

function vLogros() {
  const f = { todo: () => true, resultado: (l) => l.etapa === 'resultado', marcha: (l) => l.etapa === 'marcha', propuesta: (l) => l.etapa === 'propuesta', confirmar: (l) => l.revisar };
  const seg = [['todo', 'All'], ['resultado', 'Result'], ['marcha', 'Running'], ['propuesta', 'Proposed'], ['confirmar', 'To confirm']].filter(([k]) => k !== 'confirmar' || S.logros.some(f.confirmar))
    .map(([k, t]) => `<button data-f="logros:${k}" aria-pressed="${ui.logros === k}">${t}<span class="n">${S.logros.filter(f[k]).length}</span></button>`).join('');
  const l = S.logros.filter(f[ui.logros] || f.todo), meses = [...new Set(l.map((x) => x.fecha.slice(0, 7)))];
  const h = meses.map((m) => `<div class="grupo"><h3>${MESES[+m.slice(5) - 1]} ${m.slice(0, 4)}</h3><div class="lista">${l.filter((x) => x.fecha.startsWith(m)).map((x) => { const ini = x.iniciativa_id && porId(x.iniciativa_id);
    return `<button class="card logro" data-a="logro" data-id="${x.id}"><div><h2>${esc(x.titulo)}</h2>${x.detalle && !x.revisar ? `<p>${esc(x.detalle)}</p>` : ''}<div class="chips">${chipE(x.etapa, ETAPA_L)}<span class="chip">${AREA[x.area] || x.area}</span>${ini ? `<span class="chip">${esc(ini.titulo.length > 26 ? ini.titulo.slice(0, 25) + '…' : ini.titulo)}</span>` : ''}${x.url ? '<span class="chip">Link</span>' : ''}${x.revisar ? '<span class="chip aviso">To confirm</span>' : ''}</div></div>${x.archivo_id ? `<img src="api/archivos/${x.archivo_id}" alt="" loading="lazy">` : ''}</button>`; }).join('')}</div></div>`).join('');
  return ['Wins', `<div class="seg">${seg}</div>${ui.logros === 'propuesta' && l.length ? '<p class="note">Still at the proposal stage. When it starts or pays off, open it and change its stage.</p>' : ''}${l.length ? h : `<div class="card vacio"><b>${S.logros.length ? 'Nothing with this filter' : 'No wins yet'}</b>Everything counts: a system you built, a client you closed, a problem that’s gone.${S.yo.puede ? '<br><button class="btn pri" data-a="logro">Log a win</button>' : ''}</div>`}`];
}

// ---- Mi rol
function vRol() {
  const r = S.rol;
  return ['My role', `<section class="card rol"><h3>${esc(r.titulo)}</h3><p style="margin-top:6px">${esc(r.proposito)}</p></section>
    <section class="card rol"><div class="head"><h2>The three units</h2></div><dl>${r.unidades.map((u) => `<div><dt>${esc(u.nombre)}</dt><dd>${esc(u.texto)}</dd></div>`).join('')}</dl></section>
    <section class="card rol"><div class="head"><h2>Who does what</h2></div><dl>${r.quien.map((u) => `<div><dt>${esc(u.quien)}</dt><dd>${esc(u.hace)}</dd></div>`).join('')}</dl></section>
    <section class="card rol"><div class="head"><h2>Responsibilities</h2></div><dl>${r.responsabilidades.map((u) => `<div><dt>${esc(u.t)}</dt><dd>${esc(u.d)}</dd></div>`).join('')}</dl></section>
    <section class="card rol"><div class="head"><h2>How the role is evaluated</h2><span class="note">quarterly scorecard</span></div>${r.tablero.map((u) => `<div class="peso"><b class="p tnum">${u.p}%</b><div><b>${esc(u.t)}</b><span>${esc(u.d)}</span></div></div>`).join('')}<p style="margin-top:10px"><a href="#scorecard">Open the scorecard</a></p></section>
    <section class="card rol"><div class="head"><h2>The rhythm</h2></div><ul style="display:grid;gap:6px">${r.ritmo.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>`];
}

// ---- dialogs
const dlg = $('#dlg');
function abrir(titulo, cuerpo, guardar, { boton = 'Save', extra = '' } = {}) {
  dlg.innerHTML = `<form method="dialog" novalidate><header><h2 id="dlg-t">${esc(titulo)}</h2><button type="button" class="ico" data-cerrar aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header><div class="cuerpo">${cuerpo}<p class="err" hidden></p></div>${guardar ? `<footer>${extra}<button class="btn pri" value="ok">${boton}</button></footer>` : ''}</form>`;
  const f = $('form', dlg);
  f.onsubmit = async (e) => { e.preventDefault(); if (!guardar) return dlg.close(); const b = $('.btn.pri', f), err = $('.err', f); b.disabled = true; err.hidden = true;
    try { const m = await guardar({ ...Object.fromEntries(new FormData(f)), _btn: e.submitter ? e.submitter.value : '' }, f); await cargar(); dlg.close(); if (typeof m === 'string') toast(m); } catch (x) { err.textContent = x.message; err.hidden = false; b.disabled = false; } };
  dlg.showModal(); const p = $('input:not([type=hidden]):not([type=radio]):not([type=file]), textarea', f); if (p && matchMedia('(min-width: 900px)').matches) p.focus();
}
dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-cerrar]')) dlg.close(); });
const campo = (et, html, nota) => `<label class="c"><span>${et}${nota ? ` <small>${nota}</small>` : ''}</span>${html}</label>`;
const opc = (name, ops, val) => `<div class="opc" role="radiogroup">${ops.map(([k, t]) => `<label><input type="radio" name="${name}" value="${k}" ${k === val ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
const selArea = (v) => `<select name="area">${S.areas.map((a) => `<option value="${a}" ${a === v ? 'selected' : ''}>${AREA[a]}</option>`).join('')}</select>`;

function dRegistro(id) {
  const i = porId(id), man = i.medidas.filter((m) => !m.auto);
  abrir('Weekly check-in', `<p class="note">${esc(i.titulo)}</p>${campo('Date', `<input type="date" name="fecha" value="${S.hoy}" max="${S.hoy}" required>`)}
    ${man.map((m) => campo(esc(m.nombre), `<div class="conu"><input type="number" inputmode="decimal" step="any" name="m${m.id}" placeholder="${m.modo === 'ultimo' ? 'Current value' : 'This week’s figure'}"><em>${esc(m.unidad || '')}</em></div>`, m.lectura.meta != null ? `target ${fNum(m.meta, m.unidad)}${m.modo === 'ultimo' ? '' : m.periodo === 'semana' ? ' a week' : ' a month'}` : '')).join('')}
    ${i.medidas.some((m) => m.auto) ? '<p class="note">Club sign-ups are read from the club system; no need to type them.</p>' : ''}
    ${campo('Impact in pesos', `<div class="conu"><input type="number" inputmode="decimal" step="any" name="impacto" placeholder="What it brought in or saved"><em>MXN</em></div>`, i.tipo === 'ahorro' ? 'estimated savings this week' : 'estimated revenue this week; optional')}
    ${campo('What happened', '<textarea name="nota" maxlength="1000" placeholder="What you did, what worked, what didn’t"></textarea>')}
    ${campo('Next step', `<input name="siguiente" maxlength="200" value="${esc(i.siguiente)}" placeholder="One concrete action">`)}${campo('Due', `<input type="date" name="siguiente_fecha" value="${i.siguiente_fecha && i.siguiente_fecha >= S.hoy ? i.siguiente_fecha : ''}" min="${S.hoy}">`)}`,
    async (d) => { const valores = {}; for (const m of man) if (d['m' + m.id] !== '') valores[m.id] = d['m' + m.id];
      await api(`/iniciativas/${id}/registros`, 'POST', { fecha: d.fecha, nota: d.nota, valores, impacto: d.impacto, siguiente: d.siguiente, siguiente_fecha: d.siguiente_fecha, arrancar: true }); return 'Check-in saved'; }, { boton: 'Save check-in' });
}
function dSiguiente(id) { const i = porId(id);
  abrir('Next step', `${campo('What’s next', `<input name="siguiente" maxlength="200" value="${esc(i.siguiente)}" placeholder="One concrete action" required>`)}${campo('Due', `<input type="date" name="siguiente_fecha" value="${i.siguiente_fecha}" min="${S.hoy}">`)}`,
    async (d) => { if (!d.siguiente.trim()) throw new Error('Write the next step'); await api(`/iniciativas/${id}`, 'PATCH', d); }); }
function dMedida(id, mid) { const i = porId(id), m = i.medidas.find((x) => x.id === +mid) || { nombre: '', unidad: '', meta: '', periodo: 'mes', modo: 'suma', sentido: 'sube' };
  abrir(mid ? 'Edit number' : 'New number', `${campo('What is measured', `<input name="nombre" maxlength="80" value="${esc(m.nombre)}" placeholder="e.g. Bottles sold" required>`)}
    <div class="dos">${campo('Unit', `<input name="unidad" maxlength="16" value="${esc(m.unidad)}" placeholder="$, %, bottles">`)}${campo('Target', `<input type="number" inputmode="decimal" step="any" name="meta" value="${m.meta ?? ''}" placeholder="Optional">`)}</div>
    ${m.auto ? '<p class="note">This number is read from the club system. You can change the target.</p>' : `<div><span class="note" style="font-weight:600">How it’s tracked</span>${opc('modo', [['suma', 'Added up each week'], ['ultimo', 'Latest value (%, average)']], m.modo).replace('repeat(3', 'repeat(2')}</div>`}
    <div><span class="note" style="font-weight:600">The target is</span>${opc('periodo', [['semana', 'Per week'], ['mes', 'Per month']], m.periodo).replace('repeat(3', 'repeat(2')}</div>
    <div><span class="note" style="font-weight:600">Which is better</span>${opc('sentido', [['sube', 'Higher is better'], ['baja', 'Lower is better']], m.sentido).replace('repeat(3', 'repeat(2')}</div>`,
    async (d) => { if (!d.nombre.trim()) throw new Error('Enter a name'); const b = { ...d, modo: d.modo || m.modo, auto: m.auto || '' }; await api(mid ? `/medidas/${mid}` : `/iniciativas/${id}/medidas`, mid ? 'PATCH' : 'POST', b); },
    { extra: mid && !m.auto ? `<button type="button" class="btn peligro" data-a="borra-medida" data-id="${mid}">Remove</button>` : '' }); }
function dNueva() {
  abrir('Your own initiative', `${campo('Name', '<input name="titulo" maxlength="120" placeholder="e.g. Sunday brunch" required>')}${campo('Area', selArea('restaurante'))}
    <div><span class="note" style="font-weight:600">What for</span>${opc('tipo', [['ingreso', 'Revenue'], ['ahorro', 'Savings'], ['base', 'Foundation']], 'ingreso')}</div>
    ${campo('Why it’s worth it', '<textarea name="porque" maxlength="600" placeholder="What problem it solves or what it could bring in"></textarea>')}
    ${campo('Main number', '<input name="mnombre" maxlength="80" placeholder="e.g. Sunday sales">', 'optional; you can add more later')}
    <div class="dos">${campo('Unit', '<input name="munidad" maxlength="16" placeholder="$">')}${campo('Monthly target', '<input type="number" inputmode="decimal" step="any" name="mmeta">')}</div>`,
    async (d) => { if (!d.titulo.trim()) throw new Error('Enter a name');
      const r = await api('/iniciativas', 'POST', { titulo: d.titulo, area: d.area, tipo: d.tipo, porque: d.porque, medidas: d.mnombre.trim() ? [{ nombre: d.mnombre, unidad: d.munidad, meta: d.mmeta, periodo: 'mes' }] : [] });
      location.hash = '#i/' + r.id; return r.aviso || 'Initiative created'; }, { boton: 'Create' }); }
let foto;   // undefined = leave as is, null = remove, string = new data URL
function dLogro(id, iniId) { const l = S.logros.find((x) => x.id === +id) || { titulo: '', detalle: '', area: iniId ? porId(iniId).area : 'restaurante', iniciativa_id: iniId ? +iniId : null, fecha: S.hoy, etapa: 'marcha', url: '' };
  foto = undefined; const p = S.yo.puede, coms = l.id ? S.comentarios.filter((c) => c.tipo === 'logro' && c.ref_id === l.id) : [];
  if (!p) return abrir(l.titulo, `<div class="chips">${chipE(l.etapa, ETAPA_L)}<span class="chip">${AREA[l.area]}</span><span class="chip">${fFecha(l.fecha, true)}</span></div>${l.detalle ? `<p style="white-space:pre-wrap">${esc(l.detalle)}</p>` : ''}${l.archivo_id ? `<img src="api/archivos/${l.archivo_id}" alt="" style="width:100%;border-radius:10px">` : ''}${l.url ? `<a class="btn" href="${esc(l.url)}" target="_blank" rel="noopener">Open link</a>` : ''}`, null);
  abrir(l.id ? 'Win' : 'Log a win', `${l.revisar ? '<p class="note"><span class="chip aviso">To confirm</span> Fill in the detail and save to confirm it.</p>' : ''}
    ${campo('What you achieved', `<input name="titulo" maxlength="140" value="${esc(l.titulo)}" placeholder="e.g. First private-label order" required>`)}
    <div><span class="note" style="font-weight:600">Where it stands</span>${opc('etapa', [['propuesta', 'Proposed'], ['marcha', 'Running'], ['resultado', 'Result']], l.etapa)}</div>
    ${campo('Detail', `<textarea name="detalle" maxlength="1500" placeholder="What it solved, what changed, who it helps">${l.revisar ? '' : esc(l.detalle)}</textarea>`, 'optional')}
    <div class="dos">${campo('Date', `<input type="date" name="fecha" value="${l.fecha}" max="${S.hoy}" required>`)}${campo('Area', selArea(l.area))}</div>
    ${campo('Initiative', `<select name="iniciativa_id"><option value="">None</option>${S.iniciativas.filter((i) => i.etapa !== 'cerrada' || i.id === l.iniciativa_id).map((i) => `<option value="${i.id}" ${i.id === l.iniciativa_id ? 'selected' : ''}>${esc(i.titulo)}</option>`).join('')}</select>`, 'optional')}
    ${campo('Link', `<input name="url" inputmode="url" maxlength="500" value="${esc(l.url)}" placeholder="Page, document or app">`, 'optional')}
    <div class="prev" id="prev">${l.archivo_id ? `<img src="api/archivos/${l.archivo_id}" alt=""><button type="button" class="btn sm" data-a="quita-foto">Remove photo</button>` : ''}</div>
    ${campo('Photo', '<input type="file" id="foto" accept="image/*">', 'optional')}
    ${coms.length ? `<div>${coms.map((c) => `<div class="com"><div class="r"><span>${esc(c.nombre || c.por)} · ${hace(c.creado.slice(0, 10))}</span></div><p>${esc(c.texto)}</p></div>`).join('')}</div>` : ''}`,
    async (d) => { if (!d.titulo.trim()) throw new Error('Write what you achieved'); const b = { ...d, iniciativa_id: d.iniciativa_id || null }; if (foto !== undefined) b.foto = foto;
      await api(l.id ? `/logros/${l.id}` : '/logros', l.id ? 'PATCH' : 'POST', b); return l.id ? (l.revisar ? 'Win confirmed' : 'Win saved') : 'Win logged'; },
    { boton: l.revisar ? 'Save and confirm' : 'Save', extra: l.id ? `<button type="button" class="btn peligro" data-a="borra-logro" data-id="${l.id}">Delete</button>` : '' });
  $('#foto', dlg).onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { foto = await achicar(f); $('#prev', dlg).innerHTML = `<img src="${foto}" alt=""><span class="note">Photo ready</span>`; } catch { toast('Could not read the photo'); } };
}
// Photos are downsized in the phone before upload (longest side 1280 px, JPEG) so they stay small.
async function achicar(file) { const img = await createImageBitmap(file), k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .8); }
const TEMA = { personal: 'Staff', servicio: 'Service', cocina: 'Kitchen', proveedores: 'Suppliers', clientes: 'Guests', eventos: 'Events', otro: 'Other' };
function dMando(tipo) {
  const inter = tipo === 'intervencion';
  const rec = S.autonomia.recientes.slice(0, 8);
  abrir(inter ? 'I had to step in' : 'We handled it', `<p class="note">${inter ? 'Something in the restaurant that reached you and you had to solve.' : 'Something that came up in the restaurant that you or Jess handled without escalating to Eric.'}</p>
    ${campo('Topic', `<select name="tema">${S.temas.map((t) => `<option value="${t}">${TEMA[t]}</option>`).join('')}</select>`)}
    ${campo('What it was', '<input name="nota" maxlength="400" placeholder="In one line">', 'optional')}${campo('Date', `<input type="date" name="fecha" value="${S.hoy}" max="${S.hoy}">`)}
    ${rec.length ? `<div><h3 style="margin-bottom:4px">Latest</h3>${rec.map((m) => `<div class="fila"><div class="cx"><b>${m.tipo === 'resuelto' ? 'Handled' : esc((m.nombre || '').split(' ')[0]) + ' stepped in'} · ${TEMA[m.tema] || m.tema}</b><span>${fFecha(m.fecha)}${m.nota ? ' · ' + esc(m.nota) : ''}</span></div>${m.por === S.yo.email || S.yo.admin ? `<button type="button" class="x" data-a="borra-mando" data-id="${m.id}" aria-label="Delete">×</button>` : ''}</div>`).join('')}</div>` : ''}`,
    async (d) => { await api('/mando', 'POST', { tipo, ...d }); return 'Logged'; }, { boton: 'Log it' });
}
function dAjustes() { const cb = S.cobertura;
  abrir('Cost and margin', `<p class="note">Only you see this. Savings count in full; revenue counts only its margin, because a peso sold isn’t a peso earned.</p>
    ${campo('Monthly cost of the role', `<div class="conu"><input type="number" inputmode="decimal" step="any" name="costo_mensual" value="${cb.costo || ''}" required><em>MXN</em></div>`, 'everything it costs a month')}
    ${campo('Revenue margin', `<div class="conu"><input type="number" inputmode="decimal" step="any" name="margen" value="${cb.margen}" min="1" max="100"><em>%</em></div>`, 'what is left from each peso sold')}`,
    async (d) => { await api('/ajustes', 'PUT', d); return 'Saved'; });
}
function dFormula() { abrir('How it’s scored', `<div class="formula"><p>Each initiative in Planning, Live or Completed gets up to 100 points. Initiative health is the average of them. It shows whether the work is moving; Eric’s quarterly scorecard is what the role is evaluated on.</p>
  <div><b class="n">Pace · 30</b><p>20 for a check-in in the last 7 days (10 if it was 8 to 14 days ago). 10 for a dated next step that isn’t overdue (4 if it is).</p></div>
  <div><b class="n">Progress · 30</b><p>By stage: Planning 8, Live 16, Completed 22. Plus up to 8 for the share of milestones done.</p></div>
  <div><b class="n">Result · 40</b><p>Your numbers for the last ${S.ventana} days against their targets, capped at 100% each. If the initiative has no numeric target, these 40 points follow the milestones done.</p></div>
  <p class="note">An initiative starts counting at its first check-in; before that it neither adds nor subtracts. Ideas, paused and closed initiatives aren’t scored. You can have up to ${S.tope} initiatives in Planning or Live at once, and a Live initiative with no measured revenue after 60 days gets killed or redesigned.</p></div>`, null); }

// ---- Eric's scorecard, the Monday report and the monthly close (src/kpis.js does the math on the server)
const masD = (f, k) => new Date(Date.parse(f + 'T00:00:00Z') + k * 864e5).toISOString().slice(0, 10);
const lunesC = (f) => masD(f, -((new Date(f + 'T00:00:00Z').getUTCDay() + 6) % 7));
const fSemana = (sem) => { const fin = masD(sem, 6); return sem.slice(5, 7) === fin.slice(5, 7) ? `${fFecha(sem)}–${+fin.slice(8)}` : `${fFecha(sem)} – ${fFecha(fin)}`; };
const fMes = (m) => `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+m.slice(5) - 1]} ${m.slice(0, 4)}`;
const ultimoViernes = (mes) => { let d = masD(masD((+mes.slice(5) === 12 ? +mes.slice(0, 4) + 1 + '-01' : mes.slice(0, 4) + '-' + String(+mes.slice(5) + 1).padStart(2, '0')) + '-01', 0), -1); while (new Date(d + 'T00:00:00Z').getUTCDay() !== 5) d = masD(d, -1); return d; };
const fK = (v, u) => { if (v == null) return '—'; if (u === '$') return fPesos(v); const r = Math.round(v * 10) / 10;
  if (u === '%') return `${r}%`; if (u === '★') return `${(Math.round(v * 100) / 100).toFixed(2)}★`; return `${r.toLocaleString('en-US')} ${esc(r === 1 && /s$/.test(u) ? u.slice(0, -1) : u)}`; };
const notaChip = (n) => (n == null ? '' : `<span class="chip nota n${n}">${n}/5</span>`);
const semanaAbierta = () => { const due = S.informes.find((x) => x.semana === S.semanaDebida); return due && !due.enviado ? due.semana : lunesC(S.hoy); };

const CORTO = { A: 'Growth', B: 'Activity', C: 'Experience', D: 'Financial' };
function barrasSecciones(tb) {
  return `<div class="partes">${tb.secciones.map((s) => `<div class="parte"><span>${CORTO[s.id]} <span style="opacity:.7">${s.peso}%</span></span><b class="tnum">${s.nota == null ? '—' : s.nota.toFixed(1)}<span style="font-weight:400;color:var(--muted)"> / 5</span></b><div class="bar ${s.nota >= 4 ? 'ok' : s.nota != null && s.nota < 3 ? 'bajo' : ''}"><i style="width:${s.nota == null ? 0 : 20 * s.nota}%"></i></div></div>`).join('')}</div>`;
}
function grandeScore(tb) {
  return `<div class="score5 ${tb.total == null ? '' : tb.total >= 4 ? 'alto' : tb.total < 3 ? 'bajo' : ''}"><b class="tnum">${tb.total == null ? '—' : tb.total.toFixed(1)}</b><span>of 5</span></div>`;
}
function cardScore() {
  const tb = S.tablero; if (!tb || tb.antes) return '';
  return `<section class="card"><div class="head"><h2>Scorecard · ${tb.trimestre}</h2><a href="#scorecard">Open</a></div><a class="hero" href="#scorecard" style="color:inherit">${grandeScore(tb)}${barrasSecciones(tb)}</a>
    <p class="note" style="margin-top:12px">${tb.primero ? 'First quarter on the scorecard: it sets the baselines. ' : ''}${tb.total == null ? 'The score fills in from your Monday reports and the monthly close.' : `${tb.kpis.filter((k) => k.nota != null).length} of 18 KPIs with data · quarter ${tb.avance}% gone.`}</p>
    ${S.lecturaQ ? `<p class="lectura ${S.lecturaQ.tono}">${esc(S.lecturaQ.texto)}</p>` : ''}</section>`;
}
function vScorecard() {
  const tb = S.tablero, ant = S.tableroAnt, adm = S.yo.admin && !S.yo.director;
  if (!tb || tb.antes) return ['Scorecard', `<div class="card vacio"><b>The scorecard starts ${fFecha(S.desde)}</b>The first quarter sets the baselines.</div>`];
  let h = `<section class="card"><div class="head"><h2>${tb.trimestre}</h2><span class="note">quarter ${tb.avance}% gone</span></div><div class="hero">${grandeScore(tb)}${barrasSecciones(tb)}</div>
    ${S.lecturaQ ? `<p class="lectura ${S.lecturaQ.tono}">${esc(S.lecturaQ.texto)}</p>` : ''}
    <p class="note" style="margin-top:12px">Each section is rated 1–5 on its KPIs’ targets and weighted 40/30/20/10. ${tb.primero ? 'This is the first quarter: it sets the baselines, and “baseline, then +X%” targets start once the first four weeks are in.' : ''}${ant && ant.total != null ? ` Last quarter: ${ant.total.toFixed(1)} of 5.` : ''} If revenue lags but activity is strong, he is building; if both are weak two quarters running, the role isn’t working.</p></section>`;
  // Monthly close: last month and this one.
  const mesHoy = S.hoy.slice(0, 7), mesAnt = masD(mesHoy + '-01', -1).slice(0, 7), dm = S.desde ? S.desde.slice(0, 7) : '';
  const meses = [mesAnt, mesHoy].filter((m) => m >= dm);
  h += `<section class="card"><div class="head"><h2>Monthly close</h2><span class="note">last Friday of the month</span></div>${meses.map((m) => { const c = S.cierres.find((x) => x.mes === m), lv = ultimoViernes(m);
    return `<div class="fila"><div class="cx"><b>${fMes(m)}</b><span>${c ? `Closed · food ${fK(c.datos.costo_alimentos, '%')} · beverage ${fK(c.datos.costo_bebidas, '%')} · labor ${fK(c.datos.nomina, '%')}` : `Due Friday ${fFecha(lv)}`}</span></div>${S.yo.puede ? `<button class="btn sm ${!c && S.hoy >= lv ? 'pri' : ''}" data-a="cierre" data-mes="${m}">${c ? 'Edit' : 'Fill in'}</button>` : ''}</div>`; }).join('') || '<p class="note">The first close is at the end of the first month.</p>'}
    <p class="note" style="margin-top:8px">Costs, events with an F&B package, packages and complaints. Update the initiatives the same day, for the monthly review with Eric.</p></section>`;
  for (const s of tb.secciones) {
    if (s.id === 'D') h += cardGoogle();
    h += `<section class="card"><div class="head"><h2>${s.id}. ${s.nombre} <span class="note">· ${s.peso}%</span></h2>${s.nota == null ? '<span class="note">no data yet</span>' : notaChip(Math.round(s.nota))}</div>
      ${tb.kpis.filter((k) => k.sec === s.id).map((k) => {
        const est = k.estado === 'base' ? 'Setting the baseline' : k.estado === 'sin-datos' ? 'No data yet' : '';
        const metaTxt = k.ref == null ? '' : `${k.baja ? '≤ ' : ''}${fK(k.ref, k.unidad)}${k.per ? ' ' + k.per : ''}`;
        return `<div class="kpi"><div class="r"><b><span class="num">${k.id}</span>${esc(k.nombre)}</b>${notaChip(k.nota)}</div>
          <div class="v">${est ? `<span class="note">${est}${k.valor != null ? ` · so far ${fK(k.valor, k.unidad)}` : ''}</span>` : `<span><b class="tnum">${fK(k.valor, k.unidad)}</b>${metaTxt ? ` <span class="note">target ${metaTxt}</span>` : ''}</span>`}</div>
          ${k.pct != null ? `<div class="bar ${k.pct >= 1 ? 'ok' : k.pct < 0.75 ? 'bajo' : ''}"><i style="width:${Math.round(100 * k.pct)}%"></i></div>` : ''}
          <p class="pie">90 days: ${esc(k.meta90)} · Long term: ${esc(k.largo)} · ${k.freq === 'W' ? 'weekly' : 'monthly'} · ${esc(k.origen)}${k.base != null ? ` · baseline ${fK(k.base, k.unidad)}${k.baseFija ? ' (set by Eric)' : ''}` : ''}${adm && /Baseline/.test(k.meta90) ? ` · <button class="lnk" data-a="base" data-id="${k.id}">Set baseline</button>` : ''}</p></div>`; }).join('')}</section>`;
  }
  return ['Scorecard', h];
}

function vReporte(sem) {
  sem = sem && S.informes.some((x) => x.semana === sem) ? sem : semanaAbierta();
  const r = S.informes.find((x) => x.semana === sem), d = r.datos || {}, v = d.ventas || {}, a = r.auto, p = S.yo.puede;
  const prev = S.informes.find((x) => x.semana === masD(sem, -7)), pv = prev ? (prev.datos.ventas || {}) : {};
  const fila = (t, x, y) => { const dif = x != null && y ? Math.round(100 * (x - y) / y) : null;
    return `<tr><th>${t}</th><td class="tnum">${x == null ? '—' : fPesos(x)}</td><td class="tnum">${y == null ? '—' : fPesos(y)}</td><td class="tnum ${dif == null ? '' : dif >= 0 ? 'sube' : 'baja'}">${dif == null ? '—' : (dif > 0 ? '+' : '') + dif + '%'}</td></tr>`; };
  const tot = (o) => (['restaurante', 'enoturismo', 'eventos'].some((k) => o[k] != null) ? ['restaurante', 'enoturismo', 'eventos'].reduce((x, k) => x + (o[k] || 0), 0) : null);
  const lista = (arr, vacio) => (arr && arr.filter(Boolean).length ? `<ol class="num">${arr.filter(Boolean).map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : `<p class="note">${vacio}</p>`);
  const semanas = S.informes.slice(0, 8).map((x) => `<a href="#reporte/${x.semana}" class="${x.semana === sem ? 'on' : ''}">${fSemana(x.semana)}</a>`).join('');
  const estado = r.enviado ? `<span class="chip e-resultado">Sent ${fFecha(r.enviado.slice(0, 10))}</span>` : r.actualizado ? '<span class="chip aviso">Draft</span>' : '<span class="chip">Not started</span>';
  let h = `<div class="seg semanas">${semanas}</div>
    <section class="card"><div class="head"><h2>Week of ${fSemana(sem)}</h2>${estado}</div><p class="note">Prepared by Michael Dunlop · for Eric, Mondays before 12:00</p>
    ${p ? `<div class="chips" style="margin-top:10px"><button class="btn sm ${r.actualizado ? '' : 'pri'}" data-a="reporte" data-semana="${sem}">${r.actualizado ? 'Edit' : 'Fill in'}</button>${r.actualizado && !r.enviado ? `<button class="btn sm pri" data-a="enviar" data-semana="${sem}">Send to Eric</button>` : ''}</div>` : ''}</section>
    <section class="card"><div class="head"><h2>1. Revenue this week</h2></div><table class="tabla"><thead><tr><th>Unit</th><th>This week</th><th>Prior week</th><th>vs. prior</th></tr></thead><tbody>
      ${fila('Restaurant', v.restaurante, pv.restaurante)}${fila('Wine tourism', v.enoturismo, pv.enoturismo)}${fila('Events F&B', v.eventos, pv.eventos)}${fila('<b>Total</b>', tot(v), tot(pv))}</tbody></table>
      <p class="note" style="margin-top:10px">${d.cubiertos != null || d.visitantes != null ? `${d.cubiertos ?? '—'} restaurant covers · ${d.visitantes ?? '—'} wine tourism visitors · ` : ''}Wine club sign-ups this week: <b>${a.club ?? '—'}</b>, ${a.ventasClub || 0} closed by you (month to date: ${a.clubMes ?? '—'}) <span class="auto">auto</span></p></section>
    <section class="card"><div class="head"><h2>2. Commercial activity</h2></div><dl class="pares">
      <div><dt>Active promotions</dt><dd>${d.promociones ? esc(d.promociones) : '—'}</dd></div>
      <div><dt>New Google reviews</dt><dd>${a.resenas ? `${a.resenas.n} total / ${a.resenas.n5} five-star` : `${d.resenas ?? '—'} total / ${d.resenas_5 ?? '—'} five-star`} <span class="auto">auto</span></dd></div>
      <div><dt>Partner meetings / activated</dt><dd>${a.reuniones ?? d.reuniones ?? '—'} / ${a.socios.length}${a.socios.length ? ` (${a.socios.map(esc).join(', ')})` : ''} <span class="auto">auto</span></dd></div>
      <div><dt>Initiatives launched this week</dt><dd>${a.lanzadas.length ? a.lanzadas.map(esc).join(', ') : 'None'} <span class="auto">auto</span></dd></div>
      <div><dt>Initiatives in progress</dt><dd>${S.enCurso.length ? S.enCurso.map(esc).join(', ') : 'None'} <span class="auto">auto</span></dd></div></dl></section>
    <section class="card"><div class="head"><h2>3. Top 3 wins</h2></div>${lista(d.ganados, a.logros.length ? `Wins logged this week: ${a.logros.map(esc).join('; ')}.` : 'Not filled in yet.')}</section>
    <section class="card"><div class="head"><h2>4. Top 3 problems</h2></div>${lista(d.problemas, 'Not filled in yet.')}</section>
    <section class="card"><div class="head"><h2>5. Help I need</h2></div>${(d.ayuda || []).length ? `<table class="tabla"><thead><tr><th>From</th><th>What I need</th><th>By when</th></tr></thead><tbody>${d.ayuda.map((x) => `<tr><th>${esc(x.de)}</th><td>${esc(x.que)}</td><td>${x.cuando ? fFecha(x.cuando) : '—'}</td></tr>`).join('')}</tbody></table>` : '<p class="note">Nothing asked.</p>'}</section>
    <p class="note" style="text-align:center">Rule: if this takes more than 20 minutes, the data system is wrong, not the report.</p>`;
  return ['Monday report', h];
}

const AYUDA = ['Eric', 'Melanie', 'Carlos', 'Lalo', 'Diane'];
function dReporte(sem) {
  const r = S.informes.find((x) => x.semana === sem), d = r.datos || {}, v = d.ventas || {}, a = r.auto;
  const n = (name, val, u = 'MXN', ph = '') => `<div class="conu"><input type="number" inputmode="decimal" step="any" min="0" name="${name}" value="${val ?? ''}" placeholder="${ph}"><em>${u}</em></div>`;
  const ay = (de) => (d.ayuda || []).find((x) => x.de === de) || {};
  abrir(`Week of ${fSemana(sem)}`, `<h3>1. Revenue this week</h3>
    ${campo('Restaurant', n('v_restaurante', v.restaurante), 'from the POS')}${campo('Wine tourism', n('v_enoturismo', v.enoturismo), 'tours, tastings and shop')}${campo('Events F&B', n('v_eventos', v.eventos))}
    <div class="dos">${campo('Restaurant covers', n('cubiertos', d.cubiertos, 'guests'))}${campo('Tour visitors', n('visitantes', d.visitantes, 'people'))}</div>
    <p class="note">Wine club sign-ups, Google reviews, partner meetings (from the CRM), partners activated and initiatives launched fill in by themselves.</p>
    <h3>2. Commercial activity</h3>
    ${campo('Active promotions this week', `<input name="promociones" maxlength="600" value="${esc(d.promociones)}" placeholder="e.g. Wednesday locals’ lunch, Friday tasting">`)}
    <h3>3. Top 3 wins</h3>${a.logros.length ? `<p class="note">Logged this week: ${a.logros.map(esc).join('; ')}</p>` : ''}${[0, 1, 2].map((i) => `<input class="campo" name="g${i}" maxlength="300" value="${esc((d.ganados || [])[i] || a.logros[i] || '')}" aria-label="Win ${i + 1}" placeholder="Win ${i + 1}">`).join('')}
    <h3>4. Top 3 problems</h3>${[0, 1, 2].map((i) => `<input class="campo" name="p${i}" maxlength="300" value="${esc((d.problemas || [])[i] || '')}" aria-label="Problem ${i + 1}" placeholder="Problem ${i + 1}">`).join('')}
    <h3>5. Help I need</h3><p class="note">Leave blank where you need nothing.</p>${AYUDA.map((de) => `<div class="ayuda"><b>${de}</b><input class="campo" name="aq_${de}" maxlength="300" value="${esc(ay(de).que)}" placeholder="What I need" aria-label="What I need from ${de}"><input class="campo" type="date" name="ac_${de}" value="${ay(de).cuando || ''}" aria-label="By when"></div>`).join('')}`,
    async (f) => {
      const datos = { ventas: { restaurante: f.v_restaurante, enoturismo: f.v_enoturismo, eventos: f.v_eventos }, cubiertos: f.cubiertos, visitantes: f.visitantes,
 promociones: f.promociones,
        ganados: [f.g0, f.g1, f.g2], problemas: [f.p0, f.p1, f.p2], ayuda: AYUDA.map((de) => ({ de, que: f['aq_' + de], cuando: f['ac_' + de] })).filter((x) => x.que.trim()) };
      const enviar = f._btn === 'enviar' && !r.enviado; if (!location.hash.includes(sem)) location.hash = '#reporte/' + sem;
      await api(`/reportes/${sem}`, 'PUT', { datos, enviar });
      return enviar ? 'Sent to Eric' : r.enviado ? 'Report updated' : 'Draft saved';
    }, { boton: r.enviado ? 'Save' : 'Send to Eric', extra: r.enviado ? '' : '<button class="btn" value="borrador">Save draft</button>' });
  const pri = $('.btn.pri', dlg); if (pri && !r.enviado) pri.value = 'enviar';
}
function dCierre(mes) {
  const c = (S.cierres.find((x) => x.mes === mes) || { datos: {} }).datos;
  const n = (name, u, ph = '') => `<div class="conu"><input type="number" inputmode="decimal" step="any" min="0" name="${name}" value="${c[name] ?? ''}" placeholder="${ph}"><em>${u}</em></div>`;
  abrir(`Monthly close · ${fMes(mes)}`, `<p class="note">Last Friday of the month. Leave blank what you don’t have yet; you can come back.</p>
    <h3>Financial discipline</h3><div class="dos">${campo('Food cost', n('costo_alimentos', '%'), 'target ≤ 32%')}${campo('Beverage cost', n('costo_bebidas', '%'), 'target ≤ 24%')}</div>
    <div class="dos">${campo('F&B labor', n('nomina', '%'), 'payroll ÷ sales')}${campo('Inventory variance', n('merma', '%'), 'target ≤ 2%')}</div>
    <h3>Events</h3><div class="dos">${campo('Events this month', n('eventos', 'events'))}${campo('With an F&B package', n('eventos_paquete', 'events'))}</div>
    ${campo('Event packages created or improved with Lalo', n('paquetes', 'packages'))}
    <h3>Guest experience</h3><div class="dos">${campo('Complaints received', n('quejas', ''))}${campo('Resolved within 48 h', n('quejas_resueltas', ''))}</div>
    <p class="note">Google reviews and the rating come in by themselves from Pulso.</p>`,
    async (f) => { delete f._btn; await api(`/cierres/${mes}`, 'PUT', { datos: f }); return 'Monthly close saved'; });
}
function cardTracker(i) {
  const p = S.yo.puede, falta = (t) => `<span class="note">${t}</span>`;
  return `<section class="card"><div class="head"><h2>Tracker</h2>${p ? `<button class="lnk" data-a="tracker" data-id="${i.id}">Edit</button>` : ''}</div><dl class="pares dos">
    <div><dt>Revenue goal</dt><dd>${i.meta_ingreso ? fPesos(i.meta_ingreso) + ' a month' : falta('Not set')}</dd></div>
    <div><dt>Actual revenue</dt><dd>${fPesos(i.real)} <span class="note">to date</span></dd></div>
    <div><dt>Cost to execute</dt><dd>${i.costo != null ? fPesos(i.costo) : falta('Not set')}</dd></div>
    <div><dt>Est. margin</dt><dd>${i.margenEst != null ? i.margenEst + '%' : falta('—')}</dd></div>
    <div><dt>Launch</dt><dd>${i.lanzada ? fFecha(i.lanzada, true) + (i.diasVivo != null ? ` <span class="note">· ${i.diasVivo} days live</span>` : '') : falta(i.etapa === 'marcha' ? 'Not set' : 'When it goes Live')}</dd></div>
    <div><dt>Owner</dt><dd>Michael</dd></div></dl>
    <p class="note" style="margin-top:8px">Actual revenue adds the impact from each check-in and the value of won CRM leads.</p></section>`;
}
function dTracker(id) { const i = porId(id);
  abrir('Tracker', `<p class="note">${esc(i.titulo)}</p>${campo('Revenue goal', `<div class="conu"><input type="number" inputmode="decimal" step="any" min="0" name="meta_ingreso" value="${i.meta_ingreso ?? ''}"><em>MXN a month</em></div>`, 'what it should bring in')}
    ${campo('Cost to execute', `<div class="conu"><input type="number" inputmode="decimal" step="any" min="0" name="costo" value="${i.costo ?? ''}"><em>MXN</em></div>`, 'everything it cost to launch')}
    ${campo('Launch date', `<input type="date" name="lanzada" value="${i.lanzada}" max="${S.hoy}">`, i.etapa === 'marcha' ? 'the 60-day rule counts from here' : 'set automatically when it goes Live')}`,
    async (d) => { await api(`/iniciativas/${id}`, 'PATCH', { meta_ingreso: d.meta_ingreso, costo: d.costo, lanzada: d.lanzada }); return 'Tracker saved'; });
}
function dLeccion(id, pedir) { const i = porId(id);
  abrir('Notes and lessons', `${pedir ? '<p class="note">Before it leaves the board: what did it teach? This is the business’s commercial memory.</p>' : `<p class="note">${esc(i.titulo)}</p>`}
    ${campo('What worked, what didn’t, what repeats', `<textarea name="leccion" maxlength="1500" style="min-height:140px">${esc(i.leccion)}</textarea>`)}`,
    async (d) => { await api(`/iniciativas/${id}`, 'PATCH', { leccion: d.leccion }); return 'Saved'; });
}
function dBase(id) { const k = S.tablero.kpis.find((x) => x.id === +id);
  abrir('Baseline', `<p class="note">${esc(k.nombre)} · ${esc(k.meta90)}. Without one, the first four weeks (or the first monthly close) set it. Only you see this button.</p>
    ${campo(k.unidad === '$' ? 'Baseline per week' : 'Baseline', `<div class="conu"><input type="number" inputmode="decimal" step="any" min="0" name="base" value="${k.baseFija ? k.base : ''}" placeholder="${k.base != null ? Math.round(k.base * 100) / 100 : ''}"><em>${k.unidad === '$' ? 'MXN' : esc(k.unidad)}</em></div>`, 'leave blank to go back to automatic')}`,
    async (d) => { await api(`/bases/${id}`, 'PUT', { base: d.base }); return 'Baseline saved'; });
}


// ---- A lead's page: who, where it stands, the next step, and every touch. Lists show; sheets edit.
const TOQUE = { llamada: 'Call', whatsapp: 'WhatsApp', correo: 'Email', reunion: 'Meeting or visit', nota: 'Note' };
function vLead(id) {
  const c = S.contactos.find((x) => x.id === +id); if (!c) return ['Lead', '<div class="card vacio"><b>This lead no longer exists</b><a class="btn" href="#contactos">Back</a></div>'];
  const p = S.yo.puede, abierto = ABIERTAS.includes(c.etapa), tel = (c.telefono || '').replace(/[^\d]/g, ''), wa = tel ? `https://wa.me/${tel.length === 10 ? '52' + tel : tel}` : '';
  const tarde = c.siguiente_fecha && c.siguiente_fecha < S.hoy, ini = c.iniciativa_id ? porId(c.iniciativa_id) : null;
  let h = `<section class="card det"><div class="chips" style="margin-bottom:8px"><span class="chip">${TIPO_C[c.tipo]}</span>${chipC(c.etapa)}${c.valor ? `<span class="chip">${fPesos(c.valor)}</span>` : ''}</div>
    <h2 class="t">${esc(c.negocio || c.nombre)}</h2>${c.negocio && c.nombre ? `<p class="porque">${esc(c.nombre)}</p>` : ''}
    ${p ? `<div class="campo-linea"><label class="note" for="etapaC">Stage</label><select class="sel" id="etapaC" data-id="${c.id}">${Object.entries(ETAPA_C).map(([k, t]) => `<option value="${k}" ${k === c.etapa ? 'selected' : ''}>${t}</option>`).join('')}</select></div>` : ''}
    <div class="chips" style="margin-top:12px">${wa ? `<a class="btn sm" href="${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${tel ? `<a class="btn sm" href="tel:${tel}">Call</a>` : ''}${c.email ? `<a class="btn sm" href="mailto:${esc(c.email)}">Email</a>` : ''}${p ? `<button class="btn sm" data-a="editar-contacto" data-id="${c.id}">Edit details</button>` : ''}</div>
    ${c.tipo === 'evento' ? '<p class="note" style="margin-top:10px">Luis sells events: pass him the lead and track the follow-up here until it’s confirmed.</p>' : ''}</section>`;
  if (abierto) h += `<section class="card ${tarde ? 'alerta' : ''}"><div class="head"><h2>Next step</h2>${p ? `<button class="lnk" data-a="sig-contacto" data-id="${c.id}">${c.siguiente ? 'Change' : 'Set'}</button>` : ''}</div>${c.siguiente
    ? `<p><b style="font-size:1.05rem">${esc(c.siguiente)}</b></p><p class="note">${c.siguiente_fecha ? (tarde ? 'Was due ' : 'Due ') + fFecha(c.siguiente_fecha) : 'No date'}</p>`
    : '<p class="note">Every open lead needs one next step with a date, or it goes cold.</p>'}</section>`;
  else h += `<section class="card"><p class="note">${c.etapa === 'ganado' ? `Won ${fFecha(c.cerrado, true)}. It counts as a win${c.valor ? ` and ${fPesos(c.valor)} in what your work brings in` : ''}.` : `Lost ${fFecha(c.cerrado, true)}. Note why in the history: it helps the next one.`}</p></section>`;
  h += `<section class="card"><div class="head"><h2>History</h2>${p ? `<button class="btn pri sm" data-a="actividad" data-id="${c.id}">Log a touch</button>` : ''}</div>
    ${c.actividades.length ? `<ol class="historia">${c.actividades.map((a) => `<li><div class="r"><b>${TOQUE[a.tipo]}</b><span class="note">${fFecha(a.fecha, true)}</span>${p ? `<button class="x" data-a="borra-actividad" data-id="${a.id}" aria-label="Delete entry">×</button>` : ''}</div>${a.texto ? `<p>${esc(a.texto)}</p>` : ''}</li>`).join('')}</ol>`
      : '<p class="note">Each call, WhatsApp, email or visit goes here, so anyone can pick up where you left off. Meetings and visits with operators, hotels and planners count on your scorecard.</p>'}</section>`;
  if (c.nota || ini) h += `<section class="card">${c.nota ? `<h3>Notes</h3><p style="white-space:pre-wrap;margin-top:4px">${esc(c.nota)}</p>` : ''}${ini ? `<p class="note" style="margin-top:${c.nota ? 10 : 0}px">Part of <a href="#i/${ini.id}">${esc(ini.titulo)}</a></p>` : ''}</section>`;
  return [c.negocio || c.nombre, h];
}
function dActividad(id, tipo) { const c = S.contactos.find((x) => x.id === +id), abierto = ABIERTAS.includes(c.etapa);
  abrir('Log a touch', `<p class="note">${esc(c.negocio || c.nombre)}</p>
    ${campo('What kind', `<select name="tipo">${Object.entries(TOQUE).map(([k, t]) => `<option value="${k}" ${k === (tipo || 'whatsapp') ? 'selected' : ''}>${t}</option>`).join('')}</select>`)}
    ${campo('What happened', '<textarea name="texto" maxlength="1000" placeholder="What you talked about, what they need, what you agreed"></textarea>')}
    ${campo('When', `<input type="date" name="fecha" value="${S.hoy}" max="${S.hoy}">`)}
    ${abierto ? `${campo('Stage now', `<select name="etapa">${ABIERTAS.map((k) => `<option value="${k}" ${k === c.etapa ? 'selected' : ''}>${ETAPA_C[k]}</option>`).join('')}</select>`)}
      ${campo('Next step', `<input name="siguiente" maxlength="160" value="${esc(c.siguiente)}" placeholder="e.g. Send the proposal">`)}${campo('Due', `<input type="date" name="siguiente_fecha" value="${c.siguiente_fecha && c.siguiente_fecha >= S.hoy ? c.siguiente_fecha : ''}" min="${S.hoy}">`)}` : ''}`,
    async (d) => { delete d._btn; if (d.tipo === 'nota' && !d.texto.trim()) throw new Error('Write what happened');
      if (abierto && d.siguiente.trim() && !d.siguiente_fecha) throw new Error('Give the next step a date');
      await api(`/contactos/${id}/actividades`, 'POST', d); return 'Logged'; }, { boton: 'Log it' });
}
function dSigContacto(id) { const c = S.contactos.find((x) => x.id === +id);
  abrir('Next step', `<p class="note">${esc(c.negocio || c.nombre)}</p>${campo('What’s next', `<input name="siguiente" maxlength="160" value="${esc(c.siguiente)}" placeholder="One concrete action" required>`)}${campo('Due', `<input type="date" name="siguiente_fecha" value="${c.siguiente_fecha}" min="${S.hoy}" required>`)}`,
    async (d) => { await api(`/contactos/${id}`, 'PATCH', { siguiente: d.siguiente, siguiente_fecha: d.siguiente_fecha }); return 'Next step set'; });
}

// ---- Wine club sign-ups he closed: claimed from the real list of new subscriptions; the basis for his commission.
const fPlan = (x) => (x.monto ? `${fPesos(x.monto)} ${x.cada === 1 ? 'a month' : `every ${x.cada} months`}` : '');
function cardClub() {
  if (!S.clubNuevos) return '';
  const mes = S.hoy.slice(0, 7), v = S.clubVentas, delMes = v.filter((x) => x.inicio.startsWith(mes)).length;
  const sin = S.clubNuevos.filter((x) => !x.reclamada && (!S.desde || x.inicio >= masD(S.desde, -30)));
  const com = S.comisionClub, adm = S.yo.admin && !S.yo.director, todos = ui.todosClub ? v : v.slice(0, 4);
  return `<section class="card"><div class="head"><h2>Wine club sign-ups you closed</h2>${adm ? `<button class="lnk" data-a="comision">${com != null ? 'Commission' : 'Set commission'}</button>` : ''}</div>
    <div class="kpis"><div><b class="tnum">${delMes}</b><span>this month</span></div><div><b class="tnum">${v.length}</b><span>since you started logging</span></div><div><b class="tnum">${com != null ? fPesos(com * delMes) : '—'}</b><span>${com != null ? `commission this month · ${fPesos(com)} each` : 'commission: rate not set yet'}</span></div></div>
    ${sin.length ? `<h3 style="margin-top:14px">New members to claim</h3><p class="note">New subscriptions in the club system. Claim the ones you or your team closed; Eric sees every claim.</p>${sin.map((x) => `<div class="fila"><div class="cx"><b>${esc(x.socio)}</b><span>Joined ${fFecha(x.inicio, true)} · ${fPlan(x)}${x.activa ? '' : ' · canceled'}</span></div>${S.yo.puede ? `<button class="btn sm" data-a="reclamar" data-id="${x.id}">Mine</button>` : ''}</div>`).join('')}` : ''}
    ${v.length ? `<h3 style="margin-top:14px">Claimed</h3>${todos.map((x) => `<div class="fila"><div class="cx"><b>${esc(x.socio)}</b><span>${fFecha(x.inicio, true)} · ${fPlan(x)} · closed by ${esc(x.quien)}${x.nota ? ' · ' + esc(x.nota) : ''}</span></div>${S.yo.puede ? `<button class="x" data-a="borra-venta" data-id="${x.id}" aria-label="Remove claim">×</button>` : ''}</div>`).join('')}${v.length > todos.length ? `<p class="note" style="margin-top:6px"><button class="lnk" data-a="todos-club">All ${v.length}</button></p>` : ''}` : ''}
    ${!sin.length && !v.length ? '<p class="note" style="margin-top:10px">When someone joins the club, they show up here for you to claim if you or your team closed them.</p>' : ''}</section>`;
}
function dReclamar(id) { const x = S.clubNuevos.find((y) => y.id === +id);
  abrir('Claim this sign-up', `<p><b>${esc(x.socio)}</b></p><p class="note">Joined ${fFecha(x.inicio, true)} · ${fPlan(x)}</p>
    ${campo('Closed by', `<input name="quien" maxlength="60" value="Michael" list="equipo"><datalist id="equipo"><option value="Michael"><option value="Jess"><option value="Marina"><option value="Marcos"></datalist>`, 'you, or whoever on your team made the sale')}
    ${campo('How it happened', '<input name="nota" maxlength="300" placeholder="e.g. Friday tasting, tour close, lunch table">', 'optional')}`,
    async (d) => { await api('/club-ventas', 'POST', { subscription_id: x.id, quien: d.quien, nota: d.nota }); return 'Claimed'; }, { boton: 'Claim it' });
}
function dComision() {
  abrir('Club commission', `<p class="note">What Michael earns for each wine club sign-up he or his team closes. He sees the rate and the total.</p>
    ${campo('Per sign-up', `<div class="conu"><input type="number" inputmode="decimal" step="any" min="0" name="comision" value="${S.comisionClub ?? ''}"><em>MXN</em></div>`, 'leave blank until you decide')}`,
    async (d) => { await api('/comision', 'PUT', { comision: d.comision }); return 'Saved'; });
}
// ---- events
document.addEventListener('click', async (e) => {
  const f = e.target.closest('[data-f]'); if (f) { const [k, v] = f.dataset.f.split(':'); ui[k] = v; if (f.tagName === 'A') return; return pintar(); }
  const a = e.target.closest('[data-a]'); if (!a) { if (!e.target.closest('#fab')) $('#pop').hidden = true; return; }
  const d = a.dataset; $('#pop').hidden = true;
  const acc = {
    formula: dFormula, ajustes: dAjustes, contacto: () => (d.id ? (location.hash = '#c/' + d.id) : dContacto(null, d.ini)), 'editar-contacto': () => dContacto(d.id),
    actividad: () => dActividad(d.id, d.tipo), 'borra-actividad': () => confirm('Delete this entry?') && hacer(() => api(`/actividades/${d.id}`, 'DELETE'), 'Deleted'),
    'sig-contacto': () => dSigContacto(d.id), reclamar: () => dReclamar(d.id), 'borra-venta': () => confirm('Remove this claim?') && hacer(() => api(`/club-ventas/${d.id}`, 'DELETE'), 'Removed'),
    comision: dComision, 'todos-club': () => { ui.todosClub = 1; pintar(); },
    'borra-contacto': () => confirm('Delete this lead and its history?') && hacer(async () => { await api(`/contactos/${d.id}`, 'DELETE'); dlg.close(); location.hash = '#contactos'; }, 'Lead deleted'), mando: () => dMando(d.tipo), 'borra-mando': () => hacer(async () => { await api(`/mando/${d.id}`, 'DELETE'); dlg.close(); }), registro: () => dRegistro(d.id), siguiente: () => dSiguiente(d.id), medida: () => dMedida(d.id, d.m), nueva: dNueva, logro: () => dLogro(d.id, d.ini),
    'elige-registro': () => { const l = S.iniciativas.filter((i) => i.score); if (!l.length) return toast('First adopt or create an initiative');
      abrir('Which initiative?', l.map((i) => `<button type="button" class="fila" style="background:none;border:0;border-top:1px solid var(--rule);text-align:left;cursor:pointer;width:100%" data-a="registro" data-id="${i.id}">${anillo(i.score.total, true)}<span class="cx"><b>${esc(i.titulo)}</b><span>${i.registros[0] ? 'Last check-in ' + hace(i.registros[0].fecha) : 'No check-in yet'}</span></span></button>`).join('').replace('border-top:1px solid var(--rule);', ''), null); },
    adoptar: () => hacer(async () => { const r = await api('/iniciativas', 'POST', { clave: d.clave, etapa: d.idea ? 'idea' : undefined }); toast(r.aviso || (r.etapa === 'idea' ? 'Saved as an idea' : 'Adopted: it’s on your board')); if (r.etapa !== 'idea') location.hash = '#i/' + r.id; }),
    'todo-semana': () => { ui.todoSemana = 1; pintar(); },
    menciones: () => abrir('Guests naming you', cardGoogle(true).replace(/^<section class="card">/, '<section>'), null),
    tracker: () => dTracker(d.id), leccion: () => dLeccion(d.id), cierre: () => dCierre(d.mes), reporte: () => dReporte(d.semana), base: () => dBase(d.id),
    enviar: () => { location.hash = '#reporte/' + d.semana; hacer(async () => { const r = S.informes.find((x) => x.semana === d.semana); await api(`/reportes/${d.semana}`, 'PUT', { datos: r.datos, enviar: true }); }, 'Sent to Eric'); },
    redisenar: () => hacer(() => api(`/iniciativas/${d.id}`, 'PATCH', { etapa: 'planeacion', lanzada: '' }), 'Back to Planning: redesign it and relaunch'),
    matar: () => confirm('Close this initiative? Leave a lesson note on what you learned.') && hacer(() => api(`/iniciativas/${d.id}`, 'PATCH', { etapa: 'cerrada' }), 'Closed').then((r) => { if (r) dLeccion(d.id, true); }),
    'confirmar-ini': () => hacer(() => api(`/iniciativas/${d.id}`, 'PATCH', { revisar: 0 }), 'Confirmed'),
    'borra-paso': () => hacer(() => api(`/pasos/${d.id}`, 'DELETE')),
    'borra-reg': () => confirm('Delete this check-in?') && hacer(() => api(`/registros/${d.id}`, 'DELETE'), 'Check-in deleted'),
    'borra-com': () => hacer(() => api(`/comentarios/${d.id}`, 'DELETE')),
    'borra-ini': () => confirm('Delete this initiative and its check-ins? This cannot be undone. If you just want to stop it, change it to Paused or Closed.') && hacer(async () => { await api(`/iniciativas/${d.id}`, 'DELETE'); location.hash = '#iniciativas'; }, 'Initiative deleted'),
    'borra-medida': () => confirm('Remove this number?') && hacer(async () => { await api(`/medidas/${d.id}`, 'DELETE'); dlg.close(); }),
    'borra-logro': () => confirm('Delete this win?') && hacer(async () => { await api(`/logros/${d.id}`, 'DELETE'); dlg.close(); }, 'Win deleted'),
    'quita-foto': () => { foto = null; $('#prev', dlg).innerHTML = '<span class="note">The photo will be removed when you save</span>'; },
  }[d.a];
  if (acc) { e.preventDefault(); acc(); }
});
$('#fab').onclick = () => { const p = $('#pop'); p.hidden = !p.hidden;
  p.innerHTML = `<button role="menuitem" data-a="contacto"><b>Lead</b><span>A client or partner you’re working</span></button><button role="menuitem" data-a="logro"><b>Win</b><span>Something you did or solved</span></button><button role="menuitem" data-a="reporte" data-semana="${semanaAbierta()}"><b>Monday report</b><span>The week on one page, for Eric</span></button><button role="menuitem" data-a="elige-registro"><b>Weekly check-in</b><span>Numbers and progress on an initiative</span></button>${S.yo.director || S.yo.admin ? '<button role="menuitem" data-a="mando" data-tipo="resuelto"><b>We handled it</b><span>A restaurant issue, without escalating to Eric</span></button>' : ''}${S.yo.admin ? '<button role="menuitem" data-a="mando" data-tipo="intervencion"><b>I had to step in</b><span>A restaurant issue that reached you</span></button>' : ''}<button role="menuitem" data-a="nueva"><b>Your own initiative</b><span>An idea that isn’t in the library</span></button>`; };
$('#atras').onclick = () => { if (history.length > 1 && document.referrer !== '' || pintar.ultima) history.back(); else location.hash = ruta().v === 'i' ? '#iniciativas' : ruta().v === 'c' ? '#contactos' : '#inicio'; };
document.addEventListener('input', (e) => {
  if (e.target.id !== 'buscarC') return; const q = e.target.value.trim().toLowerCase();
  for (const r of document.querySelectorAll('#listaC .lead')) r.hidden = !!q && !r.dataset.q.includes(q);
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.matches('[data-paso]')) hacer(() => api(`/pasos/${t.dataset.paso}`, 'PATCH', { hecho: t.checked }));
  if (t.id === 'etapaC') { if (t.value === 'ganado' && !confirm('Mark this lead as won? It will be logged as a win.')) return pintar();
    hacer(() => api(`/contactos/${t.dataset.id}`, 'PATCH', { etapa: t.value }), t.value === 'ganado' ? 'Won: logged as a win' : 'Stage updated').then((r) => { if (!r) pintar(); }); return; }
  if (t.id === 'etapa') hacer(() => api(`/iniciativas/${t.dataset.id}`, 'PATCH', { etapa: t.value }), 'Stage updated').then((r) => { if (!r) return pintar(); const i = porId(t.dataset.id); if (['resultado', 'cerrada'].includes(t.value) && i && !i.leccion) dLeccion(i.id, true); });
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault();
  const texto = new FormData(f).get('texto').trim(); if (!texto) return;
  if (f.dataset.form === 'paso') hacer(() => api(`/iniciativas/${f.dataset.id}/pasos`, 'POST', { texto }));
  if (f.dataset.form === 'com') hacer(() => api('/comentarios', 'POST', { tipo: f.dataset.tipo, ref_id: +f.dataset.id, texto }));
});
addEventListener('hashchange', () => S && pintar());
cargar().catch((e) => { $('#main').innerHTML = `<div class="card vacio"><b>Could not open Rumbo</b>${esc(e.message)}</div>`; });
