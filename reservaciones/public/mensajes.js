// Mensajes (Eric, 6 Dec 2026: "how would an omni inbox or a CRM handle this?"). The landing page is a list of inboxes,
// like a mail app's mailboxes, in the order they matter, each with its count; a tap opens that list, which has a back
// link and nothing else on top. No row of page buttons.
//   Por repartir        what just arrived, for Diana (or whoever opens it first) to give an owner
//   Todos los equipos   every open conversation of every team: the pipeline as one list
//   one row per team    that team's mini CRM (Eventos: Luis and Melanie...), its reminder and its no-login link
//   Salud de Tito       how the chatbot answers, and where a person has to step in (app.js: pintarSaludTito)
//   Todas               every conversation, searchable; the ones that need a person on top
// Staff-facing text in Spanish. Built with the same helpers as the rest of the app (passed in from app.js).

export function crearMensajes(H) {
  const { esc, num, cuantos, IC, S, EQUIPO, PIPELINE, CERRADO_C, fuenteTxt, mxn, mxnCorto, avisoC, avisoDeshacer, cargar, repintar, corto, menuDueno, cerrarMenus, fechaDe, horaDe, fLargo, fCorto, mayus, hoyLocal, sumar, ESTADO_TXT, opcionesEtapa, etapaTxt } = H;
  try { S.cOrden = S.cOrden || localStorage.getItem('pulso-orden-todas') || 'persona'; } catch { S.cOrden = S.cOrden || 'persona'; }

  const DIA = 86_400_000;
  const equipos = () => S.datos?.equipos || {};
  const abierta = (x) => !PIPELINE.has(x.estado) && !CERRADO_C.has(x.estado);
  // What waits in the Bandeja: open, not yet answered, and nobody has confirmed whose it is (or nobody has it).
  const porRepartir = (c) => c.seguimiento.filter((x) => abierta(x) && (!x.rutaEn || !x.asignado));
  const hace = (ms) => { const d = Math.floor((Date.now() - ms) / DIA); return d < 1 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`; };
  const canal = (x) => (x.canal === 'correo' ? 'Correo' : x.canal === 'manual' ? 'Agregada a mano' : fuenteTxt(x.fuente));
  const gente = (e) => e.gente.map((k) => corto(k)).join(' y ');

  // ---------- Header: on the landing page the title; on a list, back to Mensajes, its name and what it is for ----------
  const atras = (c) => `<a class="m2-atras" href="#c/${c.dias}">${IC.der.replace('<svg', '<svg style="transform:scaleX(-1)"')}Mensajes</a>`;
  function cabecera(c, sub) {
    if (!sub) return `<header class="m2-top"><div class="m2-t"><h1>Mensajes</h1><p>Lo que llega por chat y correo, quién lo tiene y cómo va Tito</p></div></header>`;
    const [t, que] = { repartir: ['Por repartir', 'Lo nuevo, para darle a cada conversación su dueño'], todas: ['Todas las conversaciones', 'Cada una completa; las que necesitan a alguien, arriba'], tito: ['Salud de Tito', 'Cómo contesta el asistente y dónde tiene que entrar alguien'] }[sub] || ['Mensajes', ''];
    return `<header class="m2-top m2-top-eq">${atras(c)}<div class="m2-t"><h1>${t}</h1><p>${que}</p></div></header>`;
  }

  // ---------- Bandeja ----------
  // Who gets each new conversation (Eric, 6 Dec 2026). The label above the field says who Pulso suggests; the field is a
  // full row (people by team with full names, "Nadie: no aplica", and "Unir" when the same person wrote twice). Under
  // it, the stage (Eric, 14 Dec 2026: "Ya se atendió" closed it outright; he answers some while handing them out and
  // wants them to stay in the pipeline at the right step): "Por atender" just assigns it; Contactado or Propuesta keeps
  // it on that person's list one step on; Ganada, Perdida or Resuelta closes it. One button saves both. Nothing is
  // thrown away in one tap, and picking only changes the choice: nothing is saved until the button.
  const equipoDe = (k) => Object.values(equipos()).find((e) => e.gente.includes(k));
  const eleccion = new Map();                                 // conversation id -> 'p:<person>' | 'nadie' | 'unir:<id>'
  const etapas = new Map();                                   // conversation id -> chosen stage
  const CIERRA = new Set(['ganada', 'perdida', 'resuelto', 'descartado']);
  function tarjetaNueva(x) {
    const e = x.asignado ? equipoDe(x.asignado) : null, d = x.duplicado;
    const elegido = eleccion.get(x.id) || (x.asignado ? `p:${x.asignado}` : '');
    const persona = elegido.startsWith('p:') ? elegido.slice(2) : '', unir = elegido.startsWith('unir:');
    const extra = [['nadie', 'Nadie: no aplica'], ...(d ? [[`unir:${d.id}`, `Unir con su otra conversación (${d.canal === 'correo' ? 'correo' : 'chat'})`]] : [])];
    const sub = d ? 'Escribió dos veces. Puedes unir las dos conversaciones o asignarla.'
      : x.asignado ? `Pulso sugiere a ${EQUIPO[x.asignado]}${e ? ` (${e.nombre})` : ''}. Si es para alguien más, cámbialo.` : 'Pulso no supo a quién. Elige a alguien.';
    const texto = elegido === 'nadie' ? 'Nadie: no aplica' : unir ? 'Unir con su otra conversación' : '';
    const etapa = etapas.get(x.id) || (x.estado && x.estado !== 'nuevo' ? x.estado : 'pendiente');
    const nombreP = persona ? esc(EQUIPO[persona].split(' ')[0]) : '';
    const accion = elegido === 'nadie' ? 'Cerrar: no aplica'
      : !persona ? 'Asignar'
      : etapa === 'pendiente' ? `Asignar a ${nombreP}`
      : CIERRA.has(etapa) ? `Cerrar: ${esc(etapaTxt(etapa, x.tipo))}`
      : `A ${nombreP}: ${esc(etapaTxt(etapa, x.tipo))}`;
    const selEtapa = unir || elegido === 'nadie' ? ''
      : `<label class="m2-etapa"><span class="dueno-l">Etapa</span><select data-etapa-ruta="${esc(x.id)}">${opcionesEtapa(x.tipo, etapa).replace(/<option value="pasar"[^>]*>[^<]*<\/option>/, '').replace(/<optgroup label="Otra cosa"><\/optgroup>/, '')}</select></label>`;
    const botones = unir
      ? `<button type="button" class="btn pri m2-ok" data-confirmar="${esc(x.id)}">Unir conversaciones</button>`
      : `${selEtapa}<button type="button" class="btn pri m2-ok" data-confirmar="${esc(x.id)}"${persona || elegido === 'nadie' ? '' : ' disabled'}>${accion}</button>`;
    return `<li class="m2-c${x.asignado ? '' : ' nadie'}" data-id="${esc(x.id)}">
      <button type="button" class="m2-c-cab" data-conv="${esc(x.id)}"><span class="m2-c-n">${esc(x.nombre || 'Sin nombre')}</span><small>${esc(canal(x))}, ${hace(x.fecha)}</small></button>
      <p class="m2-c-q">${esc(x.pregunta || 'Conversación')}</p>
      ${x.valor ? `<p class="m2-c-v"><b title="${mxn(x.valor)}">${mxnCorto(x.valor)}</b> estimado</p>` : ''}
      <div class="m2-c-pie${d ? ' doble' : ''}">${menuDueno({ ...x, asignado: persona }, { attr: 'data-elegir-ruta', valor: (k) => `p:${k}`, extra, sub, elegido, texto })}
        ${botones}
      </div></li>`;
  }
  function bandeja(c) {
    const nuevas = porRepartir(c).sort((a, b) => (!a.asignado) - (!b.asignado) || b.fecha - a.fecha);
    // The one alarm that matters: people waiting more than a day for a first reply, wherever they are.
    const tarde = c.seguimiento.filter((x) => abierta(x) && x.sinRespuesta > 0);
    const vieja = tarde.reduce((m, x) => (x.sinRespuesta > (m?.sinRespuesta || 0) ? x : m), null);
    const nEq = new Set(tarde.map((x) => x.equipo || 'otro')).size;
    const alarma = tarde.length ? `<a class="m2-alarma" href="#c/${c.dias}/eq/todos"><b>${num(tarde.length)}</b><span><strong>${tarde.length === 1 ? 'persona espera' : 'personas esperan'} respuesta${nEq > 1 ? ` en ${num(nEq)} equipos` : ''}</strong>
      <small>La que más lleva: ${cuantos(vieja.sinRespuesta, 'día', 'días')}${vieja.equipo && equipos()[vieja.equipo] ? `, en ${esc(equipos()[vieja.equipo].nombre)}` : ''}</small></span>${IC.der}</a>` : '';
    const listas = nuevas.filter((x) => x.asignado).length;
    const lista = nuevas.length
      ? `<section class="m2-sec"><div class="m2-sec-t"><h2>Por repartir <span>${num(nuevas.length)}</span></h2><p>Pulso sugiere a quién le toca. Elige quién la tiene y en qué etapa va: si ya la contestaste, ponla en Contactado y sigue en la lista de esa persona; Ganada, Perdida o Resuelta la cierran.</p></div>
          <ul class="m2-lista">${nuevas.map(tarjetaNueva).join('')}</ul>
          ${listas > 1 ? `<button type="button" class="btn m2-todas" data-confirmar-todas>Asignar las ${num(listas)} como sugiere Pulso</button>` : ''}</section>`
      : `<section class="m2-sec m2-vacio"><h2>Todo está repartido</h2><p>Lo nuevo que llegue por chat o correo aparece aquí con una sugerencia de a quién le toca.</p><a class="btn" href="#c/${c.dias}/eq/todos">Ver todos los equipos</a></section>`;
    return alarma + lista;
  }

  // ---------- The landing page: every inbox, in the order it matters ----------
  // Each row: the inbox, who it belongs to, how it is going (in process, money in play), and on the right the number
  // that asks for action, red when someone is waiting. Por repartir sits on top for Diana; then all the teams together
  // and each team; then Tito; then the full archive.
  function filasEquipos(c) {
    const abiertas = c.seguimiento.filter(abierta);
    return Object.entries(equipos()).map(([k, e]) => {
      const xs = c.seguimiento.filter((x) => x.equipo === k), sin = abiertas.filter((x) => x.equipo === k);
      const vieja = sin.reduce((m, x) => Math.max(m, Math.floor((Date.now() - x.fecha) / DIA)), 0);
      return { k, e, xs, sin, vieja, proceso: xs.filter((x) => PIPELINE.has(x.estado)).length, juego: xs.reduce((a, x) => a + (x.valor || 0), 0) };
    });
  }
  const buzon = (href, titulo, sub, datos, n, { rojo = false, etiqueta = 'sin respuesta', grande = false } = {}) => `<li><a class="m2-bz${grande ? ' grande' : ''}${rojo ? ' rojo' : ''}" href="${href}">
      <span class="m2-bz-t"><b>${titulo}</b>${sub ? `<small>${sub}</small>` : ''}${datos ? `<span class="m2-bz-d">${datos}</span>` : ''}</span>
      ${n == null ? '' : `<span class="m2-bz-n"><b>${num(n)}</b><small>${etiqueta}</small></span>`}${IC.der}</a></li>`;
  function inicio(c) {
    const nuevas = porRepartir(c).length, filas = filasEquipos(c), abiertas = c.seguimiento.filter(abierta);
    const proceso = c.seguimiento.filter((x) => PIPELINE.has(x.estado)).length, juego = c.seguimiento.reduce((a, x) => a + (x.valor || 0), 0);
    const datos = (f) => [f.sin.length && f.vieja ? `<span class="${f.vieja >= 7 ? 'mal' : ''}">La más vieja: ${cuantos(f.vieja, 'día', 'días')}</span>` : '', f.proceso ? `${num(f.proceso)} en proceso` : '', f.juego ? `<span title="${mxn(f.juego)}">${mxnCorto(f.juego)} en juego</span>` : ''].filter(Boolean).join(' · ');
    const r = c.resumen || {};
    return `<ul class="m2-bzs">${buzon(`#c/${c.dias}/repartir`, 'Por repartir', nuevas ? 'Lo nuevo, con la persona que Pulso sugiere' : 'Todo está repartido', '', nuevas, { rojo: nuevas > 0, etiqueta: nuevas === 1 ? 'nueva' : 'nuevas', grande: true })}</ul>
      <section class="m2-sec-bz"><h2>Equipos</h2><ul class="m2-bzs">
        ${buzon(`#c/${c.dias}/eq/todos`, 'Todos los equipos', 'Todo lo abierto en una lista', [proceso ? `${num(proceso)} en proceso` : '', juego ? `<span title="${mxn(juego)}">${mxnCorto(juego)} en juego</span>` : ''].filter(Boolean).join(' · '), abiertas.length, { rojo: abiertas.length > 0 })}
        ${filas.sort((a, b) => b.sin.length - a.sin.length || b.juego - a.juego).map((f) => buzon(`#c/${c.dias}/eq/${f.k}`, esc(f.e.nombre), f.e.gente.length ? esc(gente(f.e)) : 'Nadie tiene este equipo todavía', datos(f), f.sin.length, { rojo: f.sin.length > 0 })).join('')}</ul></section>
      <section class="m2-sec-bz"><h2>Tito, el asistente</h2><ul class="m2-bzs">
        ${buzon(`#c/${c.dias}/tito`, 'Salud de Tito', `Últimos ${num(c.dias)} días`, r.calificadas ? `${r.puntaje == null ? '' : `${r.puntaje.toFixed(1)} de 5 · `}${r.resueltas == null ? '' : `${r.resueltas}% obtuvo lo que buscaba`}` : 'Sin conversaciones calificadas', r.malas ?? null, { rojo: r.malas > 0, etiqueta: 'no resolvió' })}</ul></section>
      <section class="m2-sec-bz"><ul class="m2-bzs">${buzon(`#c/${c.dias}/todas`, 'Todas las conversaciones', 'Buscar y leer cualquiera, completa', '', null)}</ul></section>`;
  }
  // Each person's own link (managers only). Not shown for now (Eric, 9 Dec 2026: Diana messages people on WhatsApp).
  // Kept so it can come back without rebuilding the links.: only what is assigned to them, their name already set. One tap opens
  // WhatsApp with the message and the link written; they pick the contact (Eric, 7 Dec 2026: "dummy proof").
  function ligasPersonas() {
    const L = S.datos?.ligasP || {}, ks = Object.keys(L);
    if (!ks.length) return '';
    const eqs = S.datos?.equipos || {}, deQuien = (k) => Object.values(eqs).filter((e) => e.gente.includes(k)).map((e) => e.nombre).join(', ');
    const fila = (k) => {
      const texto = `Hola ${corto(k)}, aquí está tu lista de clientes de Dos Búhos. Ábrela, contesta a cada uno y marca cómo va; no hace falta iniciar sesión:\n${L[k]}`;
      return `<li class="m2-lp"><span><b>${esc(EQUIPO[k] || k)}</b><small>${esc(deQuien(k) || 'Sin equipo')}</small></span>
        <a class="btn pri" href="https://wa.me/?text=${encodeURIComponent(texto)}" target="_blank" rel="noopener" aria-label="Mandar su liga a ${esc(EQUIPO[k] || k)} por WhatsApp">${IC.chat}WhatsApp</a>
        <button type="button" class="btn ico-t" data-copiar-p="${esc(k)}" aria-label="Copiar la liga de ${esc(EQUIPO[k] || k)}">${IC.copiar}</button></li>`;
    };
    return `<section class="m2-sec-bz"><h2>Ligas del equipo</h2><p class="m2-lp-nota">Cada liga muestra solo lo que tiene esa persona, ya con su nombre. Vale 60 días.</p><ul class="m2-lps">${ks.map(fila).join('')}</ul></section>`;
  }
  // A team's own actions, at the top of its list: a WhatsApp reminder when someone is waiting, and its no-login link.
  function accionesEquipo(c, k) {
    const f = filasEquipos(c).find((x) => x.k === k), liga = S.datos?.ligasEq?.[k] || '';
    if (!f || !liga || !f.e.gente.length) return '';
    const hola = f.e.primero ? `Hola ${corto(f.e.primero)}` : 'Hola';
    const texto = `${hola}, en ${f.e.nombre} hay ${cuantos(f.sin.length, 'persona esperando', 'personas esperando')} respuesta${f.vieja > 1 ? `; la que más lleva, ${f.vieja} días` : ''}. Aquí está la lista para contestar y actualizar (no hace falta iniciar sesión):\n${liga}`;
    return `<div class="m2-eq-acc">${f.sin.length ? `<a class="btn pri" href="https://wa.me/?text=${encodeURIComponent(texto)}" target="_blank" rel="noopener">${IC.chat}Recordatorio por WhatsApp</a>` : ''}<button type="button" class="btn" data-copiar-eq="${esc(k)}">${IC.copiar}Copiar la liga del equipo</button></div>`;
  }

  // ---------- Todas: one inbox of every conversation, in full ----------
  // Each row: channel and time, the person, what they wanted (whole sentence), and where it stands: Tito handled it,
  // or it needs a person (and who has it). Tap to read it. A search box narrows by name or topic. By default the ones
  // that need a person come first (Eric, 6 Dec 2026: "the ones that need a human need to bubble up to the top"), the
  // ones nobody has answered yet before the ones in progress; "Por fecha" shows everything by day. Red always means a
  // person has to act; amber, Tito half answered; green, Tito answered; gray, closed or not for anyone.
  const sinAcentos = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function estadoFila(x) {
    if (x.seguimiento) {
      const etapa = ESTADO_TXT[x.estado] || 'Por atender', dueno = x.asignado ? `la tiene ${EQUIPO[x.asignado] || x.asignado}` : 'sin asignar';
      return `<span class="m2-f-st ${PIPELINE.has(x.estado) ? 'contacto' : 'atender'}">${PIPELINE.has(x.estado) ? 'En proceso' : 'Necesita a una persona'} · ${esc(etapa.toLowerCase())}, ${esc(dueno)}</span>`;
    }
    if (CERRADO_C.has(x.estado)) return `<span class="m2-f-st cerrada">Cerrada · ${esc((ESTADO_TXT[x.estado] || '').toLowerCase())}${x.asignado ? `, ${esc(EQUIPO[x.asignado] || '')}` : ''}</span>`;
    if (x.fueraDeTema) return '<span class="m2-f-st apagado">Saludo o spam</span>';
    if (!x.calificada || x.puntaje == null) return '<span class="m2-f-st apagado">Sin revisar todavía</span>';
    return x.puntaje >= 4 ? '<span class="m2-f-st bien">Tito resolvió</span>' : x.puntaje >= 3 ? '<span class="m2-f-st medias">Tito resolvió a medias</span>' : '<span class="m2-f-st mal">Tito no resolvió</span>';
  }
  const necesita = (x) => !!x.seguimiento && !CERRADO_C.has(x.estado);
  const filaTodas = (x, conDia) => `<li>
      <button type="button" class="m2-f${necesita(x) && !PIPELINE.has(x.estado) ? ' urge' : ''}" data-conv="${esc(x.id)}"><span class="m2-f-cab"><b>${esc(x.nombre || 'Sin nombre')}</b><small>${esc(canal(x))} · ${conDia ? `${esc(fCorto(fechaDe(x.actualizada || x.fecha)))}, ` : ''}${horaDe(x.actualizada || x.fecha)}</small></span>
        <span class="m2-f-q">${esc(x.pregunta || (x.calificada ? 'Conversación' : 'Todavía sin revisar'))}</span>${estadoFila(x)}</button></li>`;
  function filasTodas(c) {
    const q = sinAcentos(S.cbuscar || '');
    let xs = c.conversaciones.filter((x) => !q || sinAcentos(`${x.nombre} ${x.pregunta}`).includes(q));
    if (!xs.length) return `<p class="m2-vacio-t">${q ? 'Nada con esa búsqueda.' : 'Sin conversaciones en estos días.'}</p>`;
    let arriba = '';
    if ((S.cOrden || 'persona') === 'persona') {
      const ys = xs.filter(necesita).sort((a, b) => PIPELINE.has(a.estado) - PIPELINE.has(b.estado) || (a.actualizada || a.fecha) - (b.actualizada || b.fecha));
      if (ys.length) arriba = `<section class="m2-dia m2-urge"><h2>Necesitan a una persona <span>${num(ys.length)}</span></h2><p>Primero las que nadie ha contestado, de la que más espera a la más nueva.</p><ul class="m2-filas">${ys.map((x) => filaTodas(x, true)).join('')}</ul></section>`;
      xs = xs.filter((x) => !necesita(x));
    }
    const hoy = hoyLocal(), ayer = sumar(hoy, -1), grupos = new Map();
    for (const x of xs) { const f = fechaDe(x.actualizada || x.fecha); if (!grupos.has(f)) grupos.set(f, []); grupos.get(f).push(x); }
    return arriba + [...grupos].map(([f, g]) => `<section class="m2-dia"><h2>${f === hoy ? 'Hoy' : f === ayer ? 'Ayer' : esc(mayus(fLargo(f)))}</h2><ul class="m2-filas">${g.map((x) => filaTodas(x, false)).join('')}</ul></section>`).join('');
  }
  function todasPag(c) {
    const o = S.cOrden || 'persona';
    return `<label class="m2-buscar"><span class="vh">Buscar</span>${IC.lupa || ''}<input type="search" data-buscar-todas value="${esc(S.cbuscar || '')}" placeholder="Buscar por nombre o tema" autocomplete="off" enterkeyhint="search"></label>
      <div class="m2-orden" role="group" aria-label="Ordenar"><button type="button" data-orden-todas="persona" aria-pressed="${o === 'persona'}">Primero las que necesitan a alguien</button><button type="button" data-orden-todas="fecha" aria-pressed="${o === 'fecha'}">Por fecha</button></div>
      <div class="m2-todas">${filasTodas(c)}</div>`;
  }

  // ---------- A team's own page: back to Equipos, the team, then the pipeline list (painted by app.js) ----------
  function cabeceraEquipo(c, k) {
    const e = equipos()[k];
    return `<header class="m2-top m2-top-eq">${atras(c)}
      <div class="m2-t"><h1>${esc(e ? e.nombre : 'Todos los equipos')}</h1><p>${e ? (e.gente.length ? esc(gente(e)) : 'Nadie tiene este equipo todavía') : 'Todo lo abierto, de todos los equipos'}</p></div></header>`;   // no reminder or link buttons: the list is the team's everyday tool (Eric, 6 Dec 2026)
  }

  // ---------- Actions ----------
  const enviar = (ruta, cuerpo) => fetch(`api/conversacion/${ruta}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) }).then((r) => r.ok).catch(() => false);
  const buscar = (id) => S.datos?.seguimiento?.find((x) => x.id === id);
  // A card leaves the Bandeja at once; if the server says no, it comes back with a message.
  async function decidir(id, valor) {
    const x = buscar(id); if (!x) return;
    const antes = { asignado: x.asignado, rutaEn: x.rutaEn, estado: x.estado };
    const nombre = x.nombre || 'La conversación';
    let ok, msg, deshacer = null;
    if (valor.startsWith('p:')) {
      const p = valor.slice(2), et = etapas.get(id) || ''; etapas.delete(id);
      const cambia = et && et !== 'pendiente' && et !== (x.estado || 'pendiente');
      Object.assign(x, { asignado: p, rutaEn: Date.now(), ...(cambia ? { estado: et } : {}) }); repintar();
      ok = await enviar('ruta', { id, accion: 'persona', persona: p, ...(cambia ? { estado: et } : {}) });
      msg = cambia ? `${nombre}: ${CIERRA.has(et) ? 'cerrada' : 'la tiene ' + EQUIPO[p]}, ${etapaTxt(et, x.tipo).toLowerCase()}.` : `${nombre}: la tiene ${EQUIPO[p]}.`;
      deshacer = () => { Object.assign(x, antes); repintar(); enviar('asignado', { id, asignado: antes.asignado || '' }); if (cambia) enviar('estado', { id, estado: antes.estado || 'pendiente', nota: 'Deshecho' }); };
    } else if (valor.startsWith('atendida:')) {
      const p = valor.slice(9);
      Object.assign(x, { estado: p ? 'resuelto' : 'descartado', asignado: p, rutaEn: Date.now() }); repintar();
      ok = await enviar('ruta', { id, accion: 'atendida', persona: p });
      msg = p ? `${nombre}: cerrada, la atendió ${EQUIPO[p]}.` : `${nombre}: cerrada, no aplicaba.`;
      deshacer = () => { Object.assign(x, antes); repintar(); enviar('estado', { id, estado: antes.estado || '', nota: 'Deshecho: seguía abierta' }); };
    } else if (valor === 'ignorar') {
      Object.assign(x, { estado: 'descartado', rutaEn: Date.now() }); repintar();
      ok = await enviar('ruta', { id, accion: 'ignorar' });
      msg = `${nombre}: ignorada. Queda en la papelera.`;
      deshacer = () => { Object.assign(x, antes); repintar(); enviar('estado', { id, estado: '', nota: 'Deshecho: no era para ignorar' }); };
    } else if (valor.startsWith('unir:')) {
      Object.assign(x, { estado: 'resuelto', rutaEn: Date.now() }); repintar();
      ok = await enviar('ruta', { id, accion: 'unir', con: valor.slice(5) });
      msg = `${nombre}: unida con su otra conversación.`;
    } else return;
    if (!ok) { Object.assign(x, antes); repintar(); avisoDeshacer('No se pudo guardar. Revisa la conexión e intenta de nuevo.'); return; }
    avisoDeshacer(msg, deshacer);
    if (valor.startsWith('unir:')) cargar({ quieto: true });
  }
  async function confirmarTodas() {
    const xs = porRepartir(S.datos).filter((x) => x.asignado);
    for (const x of xs) x.rutaEn = Date.now();
    repintar();
    const r = await Promise.all(xs.map((x) => enviar('ruta', { id: x.id, accion: 'persona', persona: x.asignado })));
    const mal = r.filter((ok) => !ok).length;
    avisoDeshacer(mal ? `No se pudieron confirmar ${mal}. Intenta de nuevo.` : `Listo: ${cuantos(xs.length, 'conversación confirmada', 'conversaciones confirmadas')}.`);
    if (mal) cargar({ quieto: true });
  }

  function alTocar(el) {
    const d = el.dataset;
    if ('elegirRuta' in d) { cerrarMenus(); eleccion.set(d.id, d.elegirRuta); repintar(); return true; }
    if ('confirmar' in d) { const x = buscar(d.confirmar), v = eleccion.get(d.confirmar) || (x?.asignado ? `p:${x.asignado}` : ''); if (x && v) { eleccion.delete(x.id); decidir(x.id, v === 'nadie' ? 'atendida:' : v); } return true; }
    if ('atendida' in d) { const x = buscar(d.atendida), v = eleccion.get(d.atendida) || (x?.asignado ? `p:${x.asignado}` : ''); if (x && v) { eleccion.delete(x.id); decidir(x.id, `atendida:${v.startsWith('p:') ? v.slice(2) : ''}`); } return true; }
    if ('confirmarTodas' in d) { confirmarTodas(); return true; }
    if ('ordenTodas' in d) { S.cOrden = d.ordenTodas; try { localStorage.setItem('pulso-orden-todas', S.cOrden); } catch { /* fine */ } repintar(); return true; }
    if ('copiarP' in d) {
      const liga = S.datos?.ligasP?.[d.copiarP] || '';
      navigator.clipboard?.writeText(liga).then(() => avisoDeshacer(`Liga de ${EQUIPO[d.copiarP] || ''} copiada.`), () => avisoDeshacer(liga));
      return true;
    }
    if ('copiarEq' in d) {
      const liga = S.datos?.ligasEq?.[d.copiarEq] || '';
      navigator.clipboard?.writeText(liga).then(() => avisoDeshacer('Liga copiada. Pégala en WhatsApp o en un correo.'), () => avisoDeshacer(liga));
      return true;
    }
    return false;
  }
  // Picking a stage only changes the choice and the button's words; nothing is saved until the button.
  function alCambiar(e) {
    const sel = e.target.closest?.('[data-etapa-ruta]'); if (!sel) return false;
    etapas.set(sel.dataset.etapaRuta, sel.value); repintar();
    return true;
  }
  // Typing in the search repaints only the list, so the keyboard stays up.
  function alEscribir(e) {
    const i = e.target.closest?.('[data-buscar-todas]'); if (!i) return false;
    S.cbuscar = i.value; const cont = document.querySelector('.m2-todas'); if (cont && S.datos) cont.innerHTML = filasTodas(S.datos);
    return true;
  }

  function pintar(c, main, sub) {
    const error = c.estado?.error ? avisoC('conv-error', `${IC.alerta}<p><b>No se pudieron leer las conversaciones nuevas.</b> Se reintenta solo cada hora.</p>`, 'r2-aviso') : '';
    if (sub === 'todas') main.innerHTML = `<div class="m2">${cabecera(c, 'todas')}${todasPag(c)}</div>`;
    else if (sub === 'repartir') main.innerHTML = `<div class="m2">${cabecera(c, 'repartir')}${error}${bandeja(c)}</div>`;
    else main.innerHTML = `<div class="m2">${cabecera(c, '')}${error}${inicio(c)}</div>`;              // '' and the old 'equipos'
  }

  return { pintar, cabecera, cabeceraEquipo, alTocar, alCambiar, alEscribir, porRepartir, selector: '[data-elegir-ruta],[data-confirmar],[data-atendida],[data-confirmar-todas],[data-copiar-eq],[data-copiar-p],[data-orden-todas]' };
}
