// Reseñas: what guests say in public about us. Three pages under one tab:
//   Responder   reviews still without a reply, worst first, each with a suggested reply in our voice to edit and copy
//   Qué dicen   the rating over time, what we do well and badly by theme, staff who get named, who our guests are
//   Todas       every review, filterable by stars, theme, person or words
// The page is painted from one GET (/api/resenas?r=...). Everything a reviewer wrote is escaped.

export const TEMA_TXT = { comida: 'Comida', vino: 'Vino', servicio: 'Servicio', visita: 'Visita y cata', lugar: 'El lugar', ambiente: 'Ambiente', precio: 'Precio', espera: 'Tiempos de espera', organizacion: 'Reservas y organización', eventos: 'Eventos', instalaciones: 'Instalaciones' };
const OCASION_TXT = { cumpleanos: 'Cumpleaños', aniversario: 'Aniversario', despedida: 'Despedida de soltera', boda: 'Boda', luna_de_miel: 'Luna de miel', negocios: 'Negocios', celebracion: 'Celebración', paseo: 'Paseo' };
const GRUPO_TXT = { pareja: 'En pareja', familia: 'En familia', amigos: 'Con amigos', grupo: 'En grupo', solo: 'Solos', ninos: 'Con niños' };
const IDIOMA_TXT = { es: 'Español', en: 'Inglés', fr: 'Francés', de: 'Alemán', it: 'Italiano', pt: 'Portugués', nl: 'Neerlandés', ja: 'Japonés', zh: 'Chino', ko: 'Coreano' };
const RANGO_TXT = [['90', '90 días'], ['365', '12 meses'], ['todo', 'Todo']];

/** Filled stars as text, readable by screen readers through the label next to them. */
const estrellas = (n, clase = '') => `<span class="estrellas ${clase}" role="img" aria-label="${n} de 5 estrellas">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
// Decimals with a point, as in Mexico (4.6, not 4,6), same as Ventas.
const coma = (x, d = 1) => (x == null ? '–' : Number(x).toFixed(d));

// A review longer than this shows its first lines and a button to read the rest (a long one fills a phone screen).
const LARGA = 380;
export function crearResenas(H) {
  const { esc, num, cuantos, hace, IC, figura, tabla, columnas, MESES, MES_C, mayus, S, cargar, api } = H;
  const cuandoR = (ms) => { const d = (Date.now() - ms) / 86_400_000; return d < 1 ? 'hoy' : d < 2 ? 'ayer' : d < 14 ? `hace ${Math.round(d)} días` : d < 60 ? `hace ${Math.round(d / 7)} semanas` : d < 365 ? `hace ${Math.round(d / 30.4)} meses` : `hace ${Math.round(d / 365) === 1 ? 'un año' : `${Math.round(d / 365)} años`}`; };
  const subnav = (d) => `<nav class="subnav" aria-label="Reseñas">${[['dicen', 'Qué dicen'], ['responder', `Por responder${d.resumen.porResponder ? ` <b class="cuenta-c${d.resumen.alertas ? ' rojo' : ''}">${num(d.resumen.porResponder)}</b>` : ''}`], ['todas', 'Todas']]
    .map(([k, t]) => `<a href="#e/${k}/${d.rango}" ${S.esub === k ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;
  const segRango = (d) => `<div class="seg3" role="group" aria-label="Periodo">${RANGO_TXT.map(([k, n]) => `<button type="button" data-erango="${k}" aria-pressed="${d.rango === k}">${n}</button>`).join('')}</div>`;

  // ---------- Header: the number the world sees, and how this period compares ----------
  // Full on Qué dicen; on the working pages (Por responder, Todas) just the Google number, so the first review sits high.
  function cabecera(d, compacta = false) {
    const r = d.resumen, cambio = r.antes && r.promedio != null ? Math.round((r.promedio - r.antes.promedio) * 100) / 100 : null;
    const muestra = d.muestra ? `<div class="aviso">${IC.info}<p><b>Datos de muestra.</b> Así se verá con las reseñas reales; se reemplazan solas en cuanto se conecte Google.</p></div>` : '';
    // Admins connect the Business Profile once Google opens its API; then replies publish from here.
    const g = d.google || {}, conectar = S.yo?.admin && !g.conectada ? `<p class="nota r-conectar">Las reseñas se cargaron de Google Maps.${g.error ? ` ${esc(g.error)}` : ''} <button class="enlace" type="button" data-conectar-g>Conectar el perfil de Google</button> para que lleguen solas y publicar respuestas desde aquí.</p>` : g.error ? `<p class="nota r-conectar">${esc(g.error)}</p>` : '';
    const leyendo = r.porLeer ? `<p class="nota leyendo">${IC.reloj}Claude está leyendo ${cuantos(r.porLeer, 'reseña', 'reseñas')}; los temas y el equipo se completan solos en unos minutos.</p>` : '';
    return `${muestra}<section class="bloque r-cab ancho${compacta ? ' compacta' : ''}"><div class="r-google">
        <div class="r-nota"><b>${coma(r.promedioGoogle ?? r.promedio)}</b>${estrellas(Math.round(r.promedioGoogle ?? r.promedio ?? 0), 'grande')}</div>
        <p>${r.totalGoogle != null ? `${num(r.totalGoogle)} ${compacta ? 'en' : 'calificaciones en'} Google` : `${cuantos(r.n, 'reseña', 'reseñas')}`}${r.actualizadoGoogle ? `<small>Actualizado ${hace(r.actualizadoGoogle)}</small>` : ''}</p>
        ${segRango(d)}
      </div>
      ${compacta ? '' : `<dl class="r-cifras">
        <div><dt>En el periodo</dt><dd>${coma(r.promedio, 2)}<small>${cuantos(r.n, 'reseña', 'reseñas')}</small></dd></div>
        <div><dt>Contra el periodo anterior</dt><dd class="${cambio == null ? '' : cambio >= 0 ? 'sube' : 'baja'}">${cambio == null ? '–' : `${cambio >= 0 ? '+' : '−'}${coma(Math.abs(cambio), 2)}`}<small>${r.antes ? `antes ${coma(r.antes.promedio, 2)}` : 'sin periodo anterior'}</small></dd></div>
        <div><dt>Con respuesta</dt><dd>${r.respondidas == null ? '–' : `${r.respondidas}%`}<small>${r.porResponder ? `${num(r.porResponder)} por responder` : 'ninguna pendiente'}</small></dd></div>
      </dl>`}${leyendo}${conectar}</section>`;
  }

  // ---------- Responder ----------
  function tarjeta(x, { cola = false } = {}) {
    const temas = x.temas.map((t) => `<span class="tema-r ${t.tono}">${esc(TEMA_TXT[t.tema] || t.tema)}</span>`).join('');
    const gente = x.personal.map((p) => `<span class="persona-r ${p.tono}">${esc(p.nombre)}</span>`).join('');
    const quien = [x.origen || x.pais, OCASION_TXT[x.ocasion], GRUPO_TXT[x.grupo]].filter(Boolean).map(esc).join(' · ');
    const respuesta = x.respuesta ? `<div class="r-resp"><span>Respuesta de Dos Búhos${x.respuestaFecha ? `, ${cuandoR(x.respuestaFecha)}` : ''}</span><p>${esc(x.respuesta)}</p></div>` : '';
    // Reply box: label and autosave note on one line, the text, then one primary row and two quiet text actions.
    const editor = cola ? `<div class="r-borr${x.texto ? '' : ' corta'}"><div class="r-borr-cab"><label for="b-${esc(x.id)}">${x.texto ? 'Respuesta sugerida' : 'Respuesta'}</label><small>Se guarda sola</small></div>
        <textarea id="b-${esc(x.id)}" data-borrador="${esc(x.id)}" rows="${x.texto ? 4 : 2}" placeholder="${x.leida ? (x.texto ? 'Escribe la respuesta' : 'Un gracias corto basta') : 'Claude está escribiendo una respuesta…'}">${esc(x.borrador)}</textarea>
        <div class="r-acc">${S.datos?.google?.conectada && S.yo?.gerencia ? `<button class="btn pri" type="button" data-publicar="${esc(x.id)}">Publicar en Google</button>` : `<button class="btn pri" type="button" data-copiar-r="${esc(x.id)}">${IC.copiar}Copiar y abrir Google</button>`}
          <button class="btn" type="button" data-respondida="${esc(x.id)}">Ya la respondí</button></div>
        <div class="r-acc2"><button class="btn tenue" type="button" data-otra="${esc(x.id)}">Otra versión</button>
          <button class="btn tenue" type="button" data-ignorar="${esc(x.id)}">No requiere respuesta</button></div></div>` : '';
    // Google gives star-only raters no usable name ("Visitante 3"): say what it is instead of a fake name.
    const soloEstrellas = !x.texto && (!x.autor || /^Visitante \d+$/.test(x.autor));
    return `<li class="r-item p-${esc(x.prioridad || 'baja')}${x.estrellas <= 2 ? ' mala' : ''}${soloEstrellas ? ' solo-e' : ''}">
      <div class="r-top">${estrellas(x.estrellas)}<b class="r-autor${soloEstrellas ? ' anon' : ''}">${soloEstrellas ? 'Solo calificación' : esc(x.autor || 'Anónimo')}</b><small${x.exacta ? '' : ' title="Fecha aproximada: Google solo dice “hace 3 semanas”"'}>${cuandoR(x.fecha)}</small></div>
      ${x.texto ? `<p class="r-texto${x.texto.length > LARGA ? ' larga' : ''}">${esc(x.texto)}</p>${x.texto.length > LARGA ? '<button type="button" class="enlace r-mas" data-rexp aria-expanded="false">Leer toda la reseña</button>' : ''}` : soloEstrellas ? '' : '<p class="r-texto sin">Solo calificó, sin comentario.</p>'}
      ${temas || gente || quien ? `<div class="r-meta">${temas}${gente}${quien ? `<span class="r-quien">${quien}</span>` : ''}</div>` : ''}
      ${respuesta}${editor}</li>`;
  }

  function pintarResponder(d) {
    const cola = d.porResponder;
    let h = `<section class="bloque fig ancho r-cola">`;
    h += cola.length ? `<ul class="r-lista">${cola.map((x) => tarjeta(x, { cola: true })).join('')}</ul>`
      : `<div class="vacio"><b>Todas las reseñas tienen respuesta.</b>Cuando llegue una nueva aparecerá aquí con una respuesta sugerida.</div>`;
    return `${h}</section>`;
  }

  // ---------- Qué dicen ----------
  function pintarDicen(d) {
    const r = d.resumen;
    let h = '';
    // Stars this period
    const maxD = Math.max(1, ...d.distribucion.map((x) => x.n));
    h += figura('Calificaciones', `${cuantos(r.n, 'reseña', 'reseñas')} en el periodo; ${num(r.positivas)} de 4 o 5 estrellas, ${num(r.negativas)} de 1 o 2.`,
      `<ul class="dist">${d.distribucion.map((x) => `<li><span>${x.estrellas} ★</span><i style="--w:${(x.n / maxD) * 100}%" class="e${x.estrellas}"></i><b>${num(x.n)}</b></li>`).join('')}</ul>`);
    // Rating over time
    const conMes = d.porMes.some((x) => x.n);
    if (conMes) {
      h += figura('Mes a mes', 'Reseñas por mes y, abajo, el promedio de estrellas.', `<div class="lienzo" data-g="r-meses"></div>
        <div class="tira-r">${d.porMes.map((x) => `<span class="${x.promedio == null ? 'vacio' : x.promedio >= 4.5 ? 'top' : x.promedio >= 4 ? 'bien' : x.promedio >= 3 ? 'regular' : 'mal'}" title="${esc(`${mayus(MESES[Number(x.mes.slice(5)) - 1])}: ${x.promedio == null ? 'sin reseñas' : `${coma(x.promedio, 2)} con ${cuantos(x.n, 'reseña', 'reseñas')}`}`)}">${x.promedio == null ? '–' : coma(x.promedio)}<small>${MES_C[Number(x.mes.slice(5)) - 1]}</small></span>`).join('')}</div>
        ${tabla(['Mes', 'Reseñas', 'Promedio', '1 o 2 ★'], d.porMes.map((x) => [`${mayus(MESES[Number(x.mes.slice(5)) - 1])} ${x.mes.slice(0, 4)}`, num(x.n), x.promedio == null ? '–' : coma(x.promedio, 2), num(x.negativas)]))}`);
    }
    // What we do well and badly
    if (d.temas.length) {
      const maxT = Math.max(...d.temas.map((t) => t.menciones));
      h += figura('Lo que hacemos bien y lo que no', 'A favor en verde, en contra en rojo. Toca un tema para leer las citas.',
        `<ul class="temas-r">${d.temas.map((t) => `<li><details><summary><span class="t-n">${esc(TEMA_TXT[t.tema] || t.tema)}</span>
            <span class="t-barra" role="img" aria-label="${t.pos} a favor, ${t.neg} en contra"><i class="neg" style="width:${(t.neg / maxT) * 50}%"></i><i class="eje"></i><i class="pos" style="width:${(t.pos / maxT) * 50}%"></i></span>
            <span class="t-pct ${t.pctPos >= 85 ? 'bien' : t.pctPos >= 60 ? '' : 'mal'}">${t.pctPos}%<small>${num(t.menciones)}</small></span></summary>
            <div class="t-citas">${t.elogios.length ? `<div><h3>A favor</h3>${t.elogios.map(cita).join('')}</div>` : ''}${t.quejas.length ? `<div class="contra"><h3>En contra</h3>${t.quejas.map(cita).join('')}</div>` : ''}</div></details></li>`).join('')}</ul>`, { ancho: true });
    }
    // Staff
    // Staff and who they are pair up on a wide screen; who they are alone takes the full width.
    const conEquipo = !!(d.personal.length || S.yo?.gerencia);
    if (conEquipo) h += figuraEquipo(d);
    h += figuraQuienes(d, !conEquipo);
    // Next to the restaurant's guests
    if (d.comensales?.some((x) => x.comensales)) {
      h += figura('Reseñas y comensales', 'Reseñas por cada mil comensales. Si baja, hay que pedirlas más en la mesa.',
        tabla(['Mes', 'Reseñas', 'Comensales', 'Por cada 1,000'], d.comensales.filter((x) => x.comensales || x.resenas).map((x) => [`${mayus(MESES[Number(x.mes.slice(5)) - 1])} ${x.mes.slice(0, 4)}`, num(x.resenas), x.comensales ? num(x.comensales) : '–', x.porMil == null ? '–' : coma(x.porMil)])).replace('<details class="tabla">', '<details class="tabla fija" open>'), { ancho: true });
    }
    return h;
  }
  const cita = (c) => `<blockquote><p>“${esc(c.cita)}”</p><footer>${estrellas(c.estrellas, 'chica')} ${esc(c.autor || 'Anónimo')}, ${cuandoR(c.fecha)}</footer></blockquote>`;

  function figuraEquipo(d) {
    const conocidos = d.personal.filter((p) => p.conocido), otros = d.personal.filter((p) => !p.conocido);
    const fila = (p) => `<li><details><summary><span class="p-n"><b>${esc(p.nombre)}</b><small>${esc(p.rol || 'No está en la lista del equipo')}</small></span>
        <span class="p-m">${cuantos(p.menciones, 'mención', 'menciones')}${p.neg ? ` · <span class="neg-t">${num(p.neg)} en contra</span>` : ''}</span><span class="p-e${p.estrellas == null ? '' : p.estrellas >= 4.5 ? ' bien' : p.estrellas < 3.5 ? ' mal' : ''}">${p.estrellas == null ? '' : `${coma(p.estrellas)} ★`}</span></summary>
        <div class="t-citas">${p.citas.map((c) => `<blockquote class="${c.tono}"><p>“${esc(c.cita)}”</p><footer>${estrellas(c.estrellas, 'chica')} ${esc(c.autor || 'Anónimo')}, ${cuandoR(c.fecha)}</footer></blockquote>`).join('') || '<p class="nota">Sin citas.</p>'}
        ${!p.conocido && S.yo?.gerencia ? `<button class="btn" type="button" data-agregar-p="${esc(p.nombre)}">${IC.mas}Agregar al equipo</button>` : ''}</div></details></li>`;
    return figura('El equipo en las reseñas', 'Quién aparece con nombre y cómo.',
      `${conocidos.length ? `<ul class="equipo-r">${conocidos.map(fila).join('')}</ul>` : '<p class="nota">Nadie del equipo aparece con nombre en este periodo.</p>'}
       ${otros.length ? `<h3 class="sub-r">Otros nombres que aparecen</h3><p class="nota">Puede ser alguien del equipo con otro nombre, o un guía externo. Si es del equipo, agrégalo para contarlo junto.</p><ul class="equipo-r">${otros.map(fila).join('')}</ul>` : ''}
       ${S.yo?.gerencia ? `<details class="roster"><summary>Lista del equipo (${num(d.roster.length)})</summary><ul>${d.roster.map((p) => `<li><b>${esc(p.nombre)}</b> ${esc(p.rol)}${p.alias.length ? `<small>También: ${esc(p.alias.join(', '))}</small>` : ''}</li>`).join('')}</ul></details>` : ''}`);
  }

  function figuraQuienes(d, ancho) {
    const q = d.quienes, barras = (xs, txt, max = 8) => { const m = Math.max(1, ...xs.map((x) => x.n)); return xs.length ? `<ul class="barras-r">${xs.slice(0, max).map((x) => `<li><span>${esc(txt[x.k] || x.k)}</span><i style="--w:${(x.n / m) * 100}%"></i><b>${num(x.n)}</b></li>`).join('')}</ul>` : '<p class="nota">Nadie lo menciona todavía.</p>'; };
    return figura('Quiénes nos visitan', `Según lo que cuentan ${num(q.conOrigen)} de ${cuantos(q.leidas, 'reseña', 'reseñas')}.`,
      `<div class="quienes-r">
        <div><h3>De dónde vienen</h3>${barras(q.paises, {})}${q.origenes.length ? `<p class="nota">Ciudades: ${q.origenes.slice(0, 10).map((x) => `${esc(x.k)} (${x.n})`).join(', ')}</p>` : ''}</div>
        <div><h3>En qué idioma escriben</h3>${barras(q.idiomas, IDIOMA_TXT)}</div>
        <div><h3>Qué celebran</h3>${barras(q.ocasiones, OCASION_TXT)}</div>
        <div><h3>Con quién vienen</h3>${barras(q.grupos, GRUPO_TXT)}</div></div>`, { ancho });
  }

  // ---------- Todas ----------
  function pintarTodas(d) {
    const f = S.efiltro, txt = f.q.trim().toLowerCase();
    const lista = d.resenas.filter((x) => (!f.estrellas || x.estrellas === f.estrellas) && (!f.tema || x.temas.some((t) => t.tema === f.tema)) && (!f.persona || x.personal.some((p) => p.nombre === f.persona))
      && (!txt || `${x.texto} ${x.autor} ${x.respuesta}`.toLowerCase().includes(txt)));
    const temas = [...new Set(d.resenas.flatMap((x) => x.temas.map((t) => t.tema)))], gente = d.personal.map((p) => p.nombre);
    return `<section class="bloque fig ancho r-todas">
      <div class="filtros-r">
        <div class="chips" role="group" aria-label="Estrellas">${[0, 5, 4, 3, 2, 1].map((e) => `<button type="button" class="chip" data-fe="${e}" aria-pressed="${f.estrellas === e}">${e ? `${e} ★` : 'Todas'}</button>`).join('')}</div>
        <div class="f-sel"><label><span class="vh">Tema</span><select data-ftema><option value="">Todos los temas</option>${temas.map((t) => `<option value="${t}"${f.tema === t ? ' selected' : ''}>${esc(TEMA_TXT[t] || t)}</option>`).join('')}</select></label>
          ${gente.length ? `<label><span class="vh">Persona</span><select data-fpersona><option value="">Todo el equipo</option>${gente.map((n) => `<option${f.persona === n ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : ''}
          <label class="f-q"><span class="vh">Buscar</span><input type="search" data-fq value="${esc(f.q)}" placeholder="Buscar palabras"></label></div>
        <p class="nota">${cuantos(lista.length, 'reseña', 'reseñas')}${lista.length !== d.resenas.length ? ` de ${num(d.resenas.length)}` : ''}, las más recientes primero.</p></div>
      ${lista.length ? `<ul class="r-lista">${lista.slice(0, 150).map((x) => tarjeta(x)).join('')}</ul>${lista.length > 150 ? `<p class="nota pie-r">Se muestran 150; usa los filtros para ver otras.</p>` : ''}` : '<p class="vacio">Ninguna reseña con esos filtros.</p>'}</section>`;
  }

  // ---------- Page ----------
  function pintar(d, main) {
    const cuerpo = S.esub === 'dicen' ? pintarDicen(d) : S.esub === 'todas' ? pintarTodas(d) : pintarResponder(d);
    main.dataset.sub = S.esub || 'responder';
    main.innerHTML = `${subnav(d)}${cabecera(d, S.esub !== 'dicen')}${cuerpo}`;
  }
  function dibujar(d) {
    const el = document.querySelector('.lienzo[data-g="r-meses"]'); if (!el || el.clientWidth < 80) return;
    el.innerHTML = columnas({ ancho: el.clientWidth, alto: 140, formato: (x) => String(Math.round(x)), datos: d.porMes.map((x) => ({ et: mayus(MES_C[Number(x.mes.slice(5)) - 1]), v: x.n, ref: null,
      t: cuantos(x.n, 'reseña', 'reseñas'), s: `${mayus(MESES[Number(x.mes.slice(5)) - 1])} ${x.mes.slice(0, 4)}\nPromedio: ${x.promedio == null ? 'sin reseñas' : `${coma(x.promedio, 2)} ★`}${x.negativas ? `\n${cuantos(x.negativas, 'de 1 o 2 estrellas', 'de 1 o 2 estrellas')}` : ''}` })) });
  }

  // ---------- Actions ----------
  const post = (camino, cuerpo) => fetch(`api${camino}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) }).then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || r.status); return j; });
  const guardarT = new Map();
  function alEscribir(e) {
    const t = e.target;
    if (t.matches('[data-borrador]')) { const id = t.dataset.borrador; clearTimeout(guardarT.get(id)); guardarT.set(id, setTimeout(() => post('/resena/estado', { id, borrador: t.value }).catch(() => {}), 700));
      const x = S.datos?.porResponder?.find((y) => y.id === id); if (x) x.borrador = t.value; return true; }
    if (t.matches('[data-fq]')) { S.efiltro.q = t.value; clearTimeout(guardarT.get('q')); guardarT.set('q', setTimeout(() => { H.repintar(); const i = document.querySelector('[data-fq]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250)); return true; }
    return false;
  }
  function alCambiar(e) {
    const t = e.target;
    if (t.matches('[data-ftema]')) { S.efiltro.tema = t.value; H.repintar(); return true; }
    if (t.matches('[data-fpersona]')) { S.efiltro.persona = t.value; H.repintar(); return true; }
    return false;
  }
  async function alTocar(el) {
    // Long reviews open in place; the button turns into "Mostrar menos".
    if ('rexp' in el.dataset) { const p = el.previousElementSibling, abierta = p.classList.toggle('abierta'); el.textContent = abierta ? 'Mostrar menos' : 'Leer toda la reseña'; el.setAttribute('aria-expanded', abierta); return true; }
    const d = el.dataset;
    if ('erango' in d) { location.hash = `#e/${S.esub}/${d.erango}`; return true; }
    if ('fe' in d) { S.efiltro.estrellas = Number(d.fe); H.repintar(); return true; }
    if ('copiarR' in d) {
      const x = S.datos.porResponder.find((y) => y.id === d.copiarR), texto = document.querySelector(`[data-borrador="${CSS.escape(d.copiarR)}"]`)?.value || x?.borrador || '';
      try { await navigator.clipboard.writeText(texto); } catch { /* the text stays selectable in the box */ }
      const liga = S.datos.fuentes.find((f) => f.fuente === (x?.fuente || 'google'))?.liga || 'https://business.google.com/reviews';
      window.open(liga, '_blank', 'noopener');
      H.avisoDeshacer('Respuesta copiada. Pégala en Google y luego toca "Ya la respondí".', null);
      return true;
    }
    if ('respondida' in d || 'ignorar' in d) {
      const id = d.respondida || d.ignorar, estado = 'respondida' in d ? 'respondida' : 'ignorar', x = S.datos.porResponder.find((y) => y.id === id);
      await post('/resena/estado', { id, estado }).catch(() => {});
      await cargar({ quieto: true });
      H.avisoDeshacer(`${x?.autor || 'La reseña'} ${estado === 'respondida' ? 'quedó como respondida' : 'quedó sin requerir respuesta'}.`, async () => { await post('/resena/estado', { id, estado: '' }).catch(() => {}); cargar({ quieto: true }); });
      return true;
    }
    if ('otra' in d) {
      el.disabled = true; el.textContent = 'Escribiendo…';
      try { const j = await post('/resena/borrador', { id: d.otra }); const ta = document.querySelector(`[data-borrador="${CSS.escape(d.otra)}"]`); if (ta) ta.value = j.borrador; const x = S.datos.porResponder.find((y) => y.id === d.otra); if (x) x.borrador = j.borrador; }
      catch { H.avisoDeshacer('No se pudo escribir otra versión. Intenta de nuevo.', null); }
      el.disabled = false; el.textContent = 'Otra versión';
      return true;
    }
    if ('conectarG' in d) {
      try { const j = await (await fetch('api/resenas/google')).json(); if (j.liga) location.href = j.liga; else H.avisoDeshacer('Falta configurar el acceso a Google.', null); } catch { H.avisoDeshacer('No se pudo abrir Google. Intenta de nuevo.', null); }
      return true;
    }
    if ('publicar' in d) {
      const id = d.publicar, texto = document.querySelector(`[data-borrador="${CSS.escape(id)}"]`)?.value || '';
      el.disabled = true; el.textContent = 'Publicando…';
      try { await post('/resena/publicar', { id, texto }); await cargar({ quieto: true }); H.avisoDeshacer('Respuesta publicada en Google.', null); }
      catch (e) { el.disabled = false; el.textContent = 'Publicar en Google'; H.avisoDeshacer(`No se publicó: ${e.message}`, null); }
      return true;
    }
    if ('agregarP' in d) {
      const rol = prompt(`¿Qué hace ${d.agregarP} en Dos Búhos? (ej. Mesera, Guía, Bar)`);
      if (rol == null) return true;
      await post('/personal', { nombre: d.agregarP, rol, alias: [] }).catch(() => {});
      cargar({ quieto: true });
      return true;
    }
    return false;
  }
  return { pintar, dibujar, alTocar, alEscribir, alCambiar, selector: '[data-rexp],[data-conectar-g],[data-publicar],[data-erango],[data-fe],[data-copiar-r],[data-respondida],[data-ignorar],[data-otra],[data-agregar-p]' };
}
