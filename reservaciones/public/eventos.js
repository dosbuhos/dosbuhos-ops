// The events app: Inicio, Buzón, Tareas, the Monday review and Recursos, on one read of /api/ev. The server writes the
// questions and says what each one can be answered with (src/buzon-eventos.js); this draws them. What is being typed is
// kept in `S.b`, so a page drawn again never loses it.
import { ponCuenta } from './ev-nav.js';
const $ = (s, el = document) => el.querySelector(s), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const pesos = (n) => `$${Math.round(n || 0).toLocaleString('en-US')}`, n1 = (n, a, b) => `${n} ${n === 1 ? a : b}`, Mayus = (s) => s[0].toUpperCase() + s.slice(1), corto = (f) => (f ? `${Number(f.slice(8))} ${MES[Number(f.slice(5, 7)) - 1].slice(0, 3)}` : '');
const mas = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10), entre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const ic = (d, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`, DER = ic('M9 6l6 6-6 6'), IZQ = ic('M15 6l-6 6 6 6'), CERRAR = ic('M6 6l12 12M18 6L6 18', 22);
const MARCA = '<svg viewBox="0 0 64 40" width="27" height="17" fill="none" aria-hidden="true"><path d="M3 22h14l5-9 8 21 8-30 6 18h17" stroke="#f1ecdf" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
let D = null, W = null; const S = { b: {}, visto: {} };

async function pedir(ruta = '', cuerpo) {
  const r = await fetch(`api/ev${ruta}`, cuerpo ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) } : { cache: 'no-store' }).catch(() => { throw new Error('No hay conexión. Intenta de nuevo.'); });
  if (!(r.headers.get('content-type') || '').includes('json')) throw new Error('Tu sesión terminó. Recarga la página para entrar otra vez.');
  const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Algo falló. Intenta de nuevo.'); return j;
}
let tAviso; const avisar = (t) => { $('#aviso').textContent = t; clearTimeout(tAviso); tAviso = setTimeout(() => { $('#aviso').textContent = ''; }, 4000); };
const pagina = () => (/^#\/(buzon|tareas|lunes|recursos)/.exec(location.hash) || [])[1] || 'inicio', soyLuis = () => D.yo.luis;

/** How a date stands today, in words. */
function plazo(f) { const d = entre(D.hoy, f); return d < -1 ? `venció hace ${-d} días` : d === -1 ? 'venció ayer' : d === 0 ? 'es para hoy' : d === 1 ? 'es para mañana' : d < 7 ? `para el ${DIAS[new Date(`${f}T12:00:00Z`).getUTCDay()]}` : `para el ${corto(f)}`; }
const cuando = (x) => `<b class="${x.tarde ? 'mal' : ''}">${Mayus(plazo(x.vence))}</b>`;
const marco = (arriba, titulo, dice, cifras, cuerpo, clase = '') => `<header class="barra"><div><a class="marca" href="#/">${MARCA}Eventos</a><span class="sesion"><span>${esc(D.yo.nombre)}</span><a href="/auth/salir">Salir</a></span></div></header>
  <div class="banda"><div><div>${arriba ? `<p class="saludo">${arriba}</p>` : ''}<h1>${titulo}</h1>${dice}</div>${cifras.length ? `<dl class="cifras">${cifras.map(([t, v, s]) => `<div><dt>${t}</dt><dd>${v}</dd>${s ? `<small>${s}</small>` : ''}</div>`).join('')}</dl>` : ''}</div></div><main class="${clase}">${cuerpo}</main>`;
const fila = (href, t, s, mal) => `<a class="fila" href="${href}"><span><b>${t}</b>${s ? `<small class="${mal ? 'mal' : ''}">${s}</small>` : ''}</span>${DER}</a>`;

// ---- the questions ----
const deEl = () => D.preguntas.filter((q) => q.para !== 'direccion'), deDir = () => D.preguntas.filter((q) => q.para === 'direccion'), tareas = () => D.tareas.filter((t) => !t.hecha), pideAlgo = (t) => !t.hecha && (t.pideFecha || (t.pregunta && !t.respuesta));
const porDecidir = () => (D.yo.dueno ? D.preguntas.filter((q) => q.decide) : []);
function contar() {
  return soyLuis() ? deEl().filter((q) => q.abierta).length + deDir().filter((q) => q.respondida && !q.leida).length
    : deDir().filter((q) => q.abierta).length + porDecidir().length + deEl().filter((q) => q.de === D.yo.nombre && q.respondida && !q.leida).length + tareas().filter(pideAlgo).length;
}
const campo = (id, t, html, pie = '') => `<div class="campo"><label for="${id}">${t}</label>${html}${pie ? `<small>${pie}</small>` : ''}</div>`, area = (id, dato, v, max = 600) => `<textarea id="${id}" data-b="${dato}" rows="3" maxlength="${max}">${esc(v)}</textarea>`;
/** What an option asks for. */
function pideDe(q, o, b) {
  const i = `q${q.id}`; return (o.monto ? campo(`${i}m`, o.monto, `<input id="${i}m" data-b="monto" inputmode="numeric" autocomplete="off" value="${esc(b.monto)}">`) : '') + (o.contacto ? campo(`${i}c`, o.contacto, `<input id="${i}c" data-b="contacto" autocomplete="off" maxlength="120" value="${esc(b.contacto)}">`) : '')
    + (o.fecha ? campo(`${i}f`, o.fecha, `<input id="${i}f" data-b="fecha" type="date" min="${mas(D.hoy, 1)}" max="${mas(D.hoy, 120)}" value="${esc(b.fecha)}">`, 'Ese día te lo vuelvo a preguntar.') : '') + (o.nota ? campo(`${i}n`, `${o.nota}${o.opcional ? ' (opcional)' : ''}`, area(`${i}n`, 'nota', b.nota)) : '');
}
function pregunta(q) {
  const b = S.b[`q${q.id}`] || (S.b[`q${q.id}`] = {}), mia = q.para === 'direccion' ? !soyLuis() : soyLuis(), sola = q.ops.length === 1 ? q.ops[0] : null, o = sola || q.ops.find((x) => x.k === b.opcion), de = q.de === 'pulso' ? 'Pulso' : q.de;
  return `<article class="carta${q.tarde ? ' tarde' : ''}" data-q="${q.id}" id="q${q.id}"><p class="meta"><span>De ${esc(de)}</span>${cuando(q)}${q.para === 'direccion' ? '' : soyLuis() ? (q.vista ? '' : '<span class="chip">Nueva</span>') : `<span>${q.vista ? `La vio el ${corto(q.vista)}` : 'No la ha visto'}</span>`}</p>
    <h3>${esc(q.titulo)}</h3>${q.texto ? `<p>${esc(q.texto)}</p>` : ''}${q.notaDir ? `<p class="nota ambar"><b>Eric te la regresó.</b> ${esc(q.notaDir)}${q.respuesta ? ` Habías escrito: “${esc(q.respuesta)}”` : ''}</p>` : ''}
    ${mia ? `${sola ? '' : `<div class="ops" role="group" aria-label="Respuesta">${q.ops.map((x) => `<button type="button" data-op="${esc(x.k)}" aria-pressed="${b.opcion === x.k}">${esc(x.t)}</button>`).join('')}</div>`}${o ? `<div class="pide">${pideDe(q, o, b)}${q.espera ? '<p class="sub">Eric lo confirma antes de que cambie tus números.</p>' : ''}<p class="error" role="alert"></p><button type="button" class="btn lleno" data-responder>${q.tipo === 'libre' ? 'Responder' : 'Guardar respuesta'}</button></div>` : ''}` : ''}
    ${q.lead ? `<a class="enlace" href="prospectos/#/mensajes/c/${encodeURIComponent(q.lead)}">Ver su ficha</a>` : ''}${q.de === D.yo.nombre ? '<button type="button" class="tx rojo" data-quitarq>Quitar pregunta</button>' : ''}</article>`;
}
const contestada = (q) => `<div class="resp"><b>${esc([q.opcion, q.dato && /^\d{4}-/.test(q.dato) ? corto(q.dato) : /^\d+$/.test(q.dato) && q.tipo === 'monto' ? pesos(Number(q.dato)) : q.dato].filter(Boolean).join(': ') || q.respondio)}</b>${esc(q.respuesta)}</div>`;
function decidir(q) {
  const b = S.b[`d${q.id}`] || (S.b[`d${q.id}`] = {}), regresa = b.no && !q.final;
  return `<article class="carta" data-d="${q.id}"><p class="meta"><span>${esc(q.respondio)} contestó el ${corto(q.respondida)}</span></p><h3>${esc(q.titulo)}</h3><p>${esc(q.texto)}</p>${contestada(q)}${q.tipo === 'monto' && q.dato ? `<p class="sub">Con IVA. Contaría como ${pesos(Number(q.dato) / 1.16)} de ventas.</p>` : ''}
    ${regresa ? campo(`d${q.id}n`, 'Qué falta o qué no cuadra', area(`d${q.id}n`, 'nota', b.nota)) : ''}<p class="error" role="alert"></p><div class="pares">${regresa ? '<button type="button" class="btn lleno" data-si="0">Regresársela</button><button type="button" class="btn" data-no="0">Cancelar</button>' : `<button type="button" class="btn lleno" data-si="1">${q.final ? 'Sí cuenta' : 'Aceptar'}</button><button type="button" class="btn" ${q.final ? 'data-si="0"' : 'data-no="1"'}>${q.final ? 'No cuenta' : 'Regresársela'}</button>`}</div></article>`;
}
const vieja = (q) => `<li class="li"><span>${esc(q.titulo)}<small>${esc(q.respondio)}, ${corto(q.respondida)}${q.espera ? (q.decidida === 'si' ? '. Eric la aceptó' : q.decidida === 'no' ? '. Eric decidió que no cuenta' : '. Falta que Eric la confirme') : ''}</small>${contestada(q)}</span></li>`;

function buzon() {
  const mias = (soyLuis() ? deEl() : deDir()).filter((q) => q.abierta), suyas = (soyLuis() ? deDir() : deEl()).filter((q) => q.abierta), dec = porDecidir(), pid = soyLuis() ? [] : tareas().filter(pideAlgo), hechas = D.preguntas.filter((q) => q.respondida && !(D.yo.dueno && q.decide)), nuevas = hechas.filter((q) => !q.leida && (soyLuis() ? q.para === 'direccion' : q.de === D.yo.nombre)), tarde = (soyLuis() ? mias : suyas).filter((q) => q.tarde).length, n = mias.length + dec.length + pid.length;
  const sec = (t, sub, xs, f) => (xs.length ? `<section><h2>${t}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}<div class="cartas">${xs.map(f).join('')}</div></section>` : '');
  return marco('Buzón', n ? n1(n, 'cosa por contestar', 'cosas por contestar') : 'Todo contestado', `<p class="dice">${soyLuis() ? 'Lo que Pulso no puede saber solo, y lo que te preguntan Eric y Melanie.' : 'Lo que Luis te pregunta y lo que necesita tu visto bueno.'}</p>`, [[soyLuis() ? 'Vencidas' : 'Luis tiene vencidas', tarde], [soyLuis() ? 'Esperan respuesta de Dirección' : 'Luis tiene por contestar', suyas.length]],
    `<aside><section class="visto"><div><h2>${soyLuis() ? '¿Necesitas algo?' : 'Pregúntale a Luis'}</h2><p class="sub">${soyLuis() ? 'Una aprobación, un precio, una duda. Les llega a Eric y a Melanie.' : 'Le aparece en su Buzón, con fecha.'}</p></div><button type="button" class="btn linea" data-hoja="pregunta">${soyLuis() ? 'Preguntar a Dirección' : 'Escribir una pregunta'}</button></section></aside>
    <div>${sec('Te contestaron', '', nuevas, (q) => `<article class="carta"><h3>${esc(q.titulo)}</h3>${contestada(q)}<p class="meta">${esc(q.respondio)}, ${corto(q.respondida)}</p></article>`)}${sec('Por decidir', 'Nada cambia en sus ventas ni en sus puntos hasta que lo aceptes.', dec, decidir)}${sec('Piden algo en una tarea', '', pid, tarea)}
    ${sec(soyLuis() ? 'Por contestar' : 'Luis te pregunta', '', mias, pregunta) || (dec.length || pid.length || nuevas.length ? '' : `<section><p class="caja vacio">${soyLuis() ? 'No tienes nada pendiente. Cuando falte un dato, aquí te aparece.' : 'No hay nada esperando tu respuesta.'}</p></section>`)}
    ${D.esperan && deEl().some((q) => q.abierta) ? `<p class="nota ambar">Hay ${n1(D.esperan, 'prospecto más', 'prospectos más')} por aclarar. ${soyLuis() ? 'Te aparecen conforme vayas contestando estos.' : 'Le aparecen conforme va contestando, para no soltárselos todos juntos.'}</p>` : ''}
    ${sec(soyLuis() ? 'Lo que preguntaste' : 'Luis no ha contestado', '', suyas, pregunta)}
    ${hechas.length ? `<details><summary>Contestadas en los últimos 30 días (${hechas.length})</summary><ul class="lista">${hechas.map(vieja).join('')}</ul></details>` : ''}</div>`);
}

// ---- the tasks ----
function tarea(t) {
  const L1 = soyLuis(), b = S.b[`t${t.id}`] || (S.b[`t${t.id}`] = {});
  const abre = { hecha: () => campo(`t${t.id}n`, 'Qué salió', area(`t${t.id}n`, 'nota', b.nota)), fecha: () => campo(`t${t.id}f`, 'Para cuándo la puedes tener', `<input id="t${t.id}f" data-b="fecha" type="date" min="${D.hoy}" value="${esc(b.fecha)}">`) + campo(`t${t.id}m`, 'Por qué', area(`t${t.id}m`, 'motivo', b.motivo, 300)), pregunta: () => campo(`t${t.id}p`, 'Tu pregunta', area(`t${t.id}p`, 'pregunta', b.pregunta)) }[b.abre];
  return `<article class="carta${t.tarde ? ' tarde' : ''}" data-t="${t.id}"><p class="meta"><span>De ${esc(t.de)}</span>${cuando(t)}${t.prioridad === 'Alta' ? '<span class="chip alta">Prioridad alta</span>' : ''}${L1 ? (t.vista ? '' : '<span class="chip">Nueva</span>') : `<span>${t.vista ? `La vio el ${corto(t.vista)}` : 'No la ha visto'}</span>`}</p><h3>${esc(t.titulo)}</h3>${t.detalle ? `<p style="white-space:pre-wrap">${esc(t.detalle)}</p>` : ''}
    ${t.pregunta ? `<div class="resp"><b>Luis pregunta</b>${esc(t.pregunta)}</div>` : ''}${t.respuesta ? `<div class="resp"><b>Respuesta</b>${esc(t.respuesta)}</div>` : ''}${t.pideFecha ? `<p class="nota ambar"><b>${L1 ? 'Pediste' : 'Luis pide'} el ${corto(t.pideFecha)}.</b> ${esc(t.pideMotivo)}</p>` : ''}
    ${!L1 && t.pideFecha ? '<div class="pares"><button type="button" class="btn lleno" data-ta="fecha" data-v="1">Aceptar la fecha</button><button type="button" class="btn" data-ta="fecha" data-v="0">Dejar la fecha</button></div>' : ''}${!L1 && t.pregunta && !t.respuesta ? `${campo(`t${t.id}r`, 'Tu respuesta', area(`t${t.id}r`, 'respuesta', b.respuesta))}<button type="button" class="btn lleno" data-ta="responder">Responder</button>` : ''}
    ${abre ? `<div class="pide">${abre()}<p class="error" role="alert"></p><div class="pares"><button type="button" class="btn lleno" data-ta="${b.abre === 'hecha' ? 'hecha' : 'pide'}">${{ hecha: 'Terminar tarea', fecha: 'Pedir la fecha', pregunta: 'Mandar pregunta' }[b.abre]}</button><button type="button" class="btn" data-abre="">Cancelar</button></div></div>` : `<p class="error" role="alert"></p>${L1 ? '<button type="button" class="btn linea" data-abre="hecha">Ya la hice</button><div class="quietos"><button type="button" class="tx" data-abre="fecha">Pedir otra fecha</button><button type="button" class="tx" data-abre="pregunta">Preguntar</button></div>' : '<div class="quietos"><button type="button" class="tx" data-editar>Editar</button><button type="button" class="tx rojo" data-ta="quitar">Quitar</button></div>'}`}</article>`;
}
const nuevaT = () => (soyLuis() ? '' : '<button type="button" class="btn lleno" data-hoja="tarea">Dar una tarea</button>');
function vistaTareas() {
  const xs = tareas(), h = D.tareas.filter((t) => t.hecha);
  return marco('Tareas', xs.length ? n1(xs.length, 'tarea abierta', 'tareas abiertas') : 'Sin tareas abiertas', `<p class="dice">${soyLuis() ? 'Lo que te encargan Eric y Melanie.' : 'Lo que le encargan a Luis.'}</p>`, [['Vencidas', xs.filter((t) => t.tarde).length], ['Terminadas en 30 días', h.length, h.length ? `${h.filter((t) => t.hecha <= t.vence).length} a tiempo` : '']],
    `<div class="cartas" style="margin:0">${nuevaT()}${xs.map(tarea).join('') || `<p class="caja vacio">${soyLuis() ? 'No tienes tareas abiertas.' : 'Luis no tiene tareas abiertas.'}</p>`}
    ${h.length ? `<details><summary>Terminadas (${h.length})</summary><ul class="lista">${h.map((t) => `<li class="li" data-t="${t.id}"><span>${esc(t.titulo)}<small>${t.hecha > t.vence ? 'Tarde' : 'A tiempo'}, ${corto(t.hecha)}</small><span class="resp" style="display:block">${esc(t.nota)}</span></span>${soyLuis() ? '' : '<button type="button" class="tx" data-ta="reabrir">Reabrir</button>'}</li>`).join('')}</ul></details>` : ''}</div>`, 'una');
}

// ---- Inicio ----
function inicio() {
  const m = D.mes, p = D.prospectos, L1 = soyLuis(), yoN = D.yo.nombre.split(' ')[0], q = contar(), abiertas = deEl().filter((x) => x.abierta), tarde = abiertas.filter((x) => x.tarde).length, ts = tareas(), u = [];
  if (L1 ? q : q) u.push(fila('#/buzon', L1 ? n1(q, 'cosa en tu Buzón', 'cosas en tu Buzón') : n1(q, 'cosa espera tu respuesta', 'cosas esperan tu respuesta'), L1 && tarde ? n1(tarde, 'ya venció', 'ya vencieron') : '', true));
  if (!L1 && abiertas.length) u.push(fila('#/buzon', `Luis tiene ${n1(abiertas.length, 'pregunta', 'preguntas')} por contestar`, tarde ? n1(tarde, 'ya venció', 'ya vencieron') : 'Ninguna vencida', !!tarde));
  if (p.sin) u.push(fila('prospectos/', `${n1(p.sin, 'prospecto', 'prospectos')} sin primera respuesta`, L1 ? 'Son los que más rápido se pierden.' : ''));
  if (p.frios) u.push(fila('prospectos/', `${n1(p.frios, 'prospecto', 'prospectos')} sin movimiento en 5 días`, p.valorFrio ? `Valen unos ${pesos(p.valorFrio)}` : ''));
  if (m.puedeEntregar) u.push(fila('mes', L1 ? 'Entrega tu reporte del mes' : 'Luis no ha entregado su reporte', `A más tardar el ${corto(m.limite)}`));
  const pc = Math.min(100, (m.ventas / m.meta) * 100);
  return marco(`${L1 ? `Hola, ${esc(yoN)}` : 'Luis Quezada'}. ${Mayus(DIAS[new Date(`${D.hoy}T12:00:00Z`).getUTCDay()])} ${Number(D.hoy.slice(8))} de ${MES[Number(D.hoy.slice(5, 7)) - 1]}`, `${pesos(m.ventas)} vendidos en ${MES[Number(m.mes.slice(5)) - 1]}`,
    `<p class="dice">${m.ventas >= m.meta ? 'Ya pasó la meta' : `${pesos(m.meta - m.ventas)} para la meta`} de ${pesos(m.meta)}. ${m.quedan ? `${m.quedan === 1 ? 'Queda' : 'Quedan'} ${n1(m.quedan, 'día', 'días')}.` : 'Último día.'}${m.prueba ? ' Diciembre es de prueba y no se califica.' : ''}</p><div class="barra2" aria-hidden="true">${pc ? `<i style="width:${pc.toFixed(1)}%"></i>` : ''}</div>`,
    [['Prospectos abiertos', p.abiertos, p.valor ? `Valen unos ${pesos(p.valor)}` : ''], ['Visitas', `${m.visitas} de ${m.metaVisitas}`], ['Cotizaciones', `${m.cotizaciones} de ${m.metaCotizaciones}`]],
    `<aside><section><h2>Accesos</h2><div class="caja">${L1 ? '' : fila('#/lunes', 'Revisión del lunes', 'La semana de Luis, lista para la junta')}${fila('mes', L1 ? 'Registrar una visita o venta' : 'Mes de Luis', L1 ? 'En tu mes' : 'De dónde sale cada punto')}${fila('prospectos/', L1 ? 'Tus prospectos' : 'Prospectos de Luis', 'La lista completa, con su ficha')}${fila('#/recursos', 'Para mandar', 'Fotos, vinos y ligas para el cliente')}</div></section></aside>
    <div><section><h2>${L1 ? 'Lo que toca hoy' : 'Lo que necesita atención'}</h2>${u.length ? `<div class="caja">${u.join('')}</div>` : '<p class="caja vacio" style="margin-top:10px">Todo al día.</p>'}</section>
    <section><div class="titulo"><h2>${L1 ? 'Lo que te encargaron' : 'Tareas de Luis'}</h2><a class="tx enlace" href="#/tareas">Ver todas</a></div>${ts.length ? `<div class="caja" style="margin-top:4px">${ts.slice(0, 4).map((t) => fila('#/tareas', esc(t.titulo), `${Mayus(plazo(t.vence))}${t.prioridad === 'Alta' ? '. Prioridad alta' : ''}${!L1 && !t.vista ? '. No la ha visto' : ''}`, t.tarde)).join('')}</div>` : `<p class="caja vacio" style="margin-top:4px">${L1 ? 'No tienes tareas abiertas.' : 'No tiene tareas abiertas.'}</p>`}${L1 ? '' : `<div class="botones">${nuevaT()}</div>`}</section></div>`);
}

// ---- the Monday review ----
function lunes() {
  if (!W) return marco('Revisión del lunes', 'Cargando…', '', [], '');
  const a = W.esta, z = W.pasada, c = (t, v, w, det = '') => `<li><span>${t}</span><b>${v}</b><small>${[det, z ? `Una semana antes: ${w}` : ''].filter(Boolean).join('. ')}</small></li>`, sinResp = deEl().filter((q) => q.abierta), tt = tareas().filter((t) => t.tarde);
  const lis = (xs, no) => (xs.length ? `<ul class="lista">${xs.join('')}</ul>` : `<p class="sub">${no}</p>`), li = (t, s, b = '') => `<li class="li"><span>${esc(t)}${s ? `<small>${esc(s)}</small>` : ''}</span>${b}</li>`;
  return marco('Revisión del lunes', `Del ${corto(W.lunes)} al ${corto(W.fin)}`, `<div class="meses" style="margin-top:10px"><button type="button" class="flecha" aria-label="Semana anterior" data-sem="${W.anterior}"${W.anterior ? '' : ' disabled'}>${IZQ}</button><p>${W.enCurso ? 'Esta semana, hasta hoy' : 'Semana completa'}</p><button type="button" class="flecha" aria-label="Semana siguiente" data-sem="${W.siguiente}"${W.siguiente ? '' : ' disabled'}>${DER}</button></div>`,
    [['Vendido', pesos(a.vendido)], ['Prospectos atendidos', a.prospectos], ['Visitas', a.visitas.length]],
    `<aside><section class="visto"><div><h2>Para la junta</h2><p class="sub">Deja aquí lo que quede acordado.</p></div>${nuevaT()}<button type="button" class="btn linea" data-hoja="pregunta">Preguntarle algo a Luis</button></section></aside>
    <div><section><h2>La semana</h2><ul class="caja comp">${c('Ventas nuevas, sin IVA', pesos(a.vendido), pesos(z?.vendido), a.ventas.map((v) => esc(v.cliente)).join(', '))}${c('Prospectos que atendió', a.prospectos, z?.prospectos)}${c('Cotizaciones enviadas', a.cotizaciones, z?.cotizaciones)}${c('Visitas de campo', a.visitas.length, z?.visitas.length, a.visitas.map((v) => esc(v.quien)).join(', '))}${c('Tareas terminadas', a.tareas.length, z?.tareas.length, a.tareas.map((t) => esc(t.titulo) + (t.tarde ? ' (tarde)' : '')).join(', '))}${c('Preguntas contestadas', a.respondidas, z?.respondidas)}</ul></section>
    <section><h2>Dinero parado hoy</h2><p class="sub">Prospectos sin respuesta o sin movimiento, los más grandes primero.</p>${W.parados.length ? `<div class="caja">${W.parados.map((x) => fila(`prospectos/#/mensajes/c/${encodeURIComponent(x.id)}`, `${esc(x.nombre)}${x.valor ? `, ${pesos(x.valor)}` : ''}`, `${x.sin ? 'Sin primera respuesta' : `${n1(x.dias, 'día', 'días')} sin movimiento`}${x.que ? `. ${esc(x.que)}` : ''}`)).join('')}</div>` : '<p class="sub">Nada parado.</p>'}</section>
    <section><h2>Tareas vencidas</h2>${lis(tt.map((t) => li(t.titulo, `${Mayus(plazo(t.vence))}. De ${t.de}`)), 'Ninguna.')}</section>
    <section><h2>Preguntas sin contestar</h2>${lis(sinResp.map((q) => li(q.titulo, `${Mayus(plazo(q.vence))}. ${q.vista ? `La vio el ${corto(q.vista)}` : 'No la ha visto'}`)), 'Ninguna.')}</section></div>`);
}

// ---- Recursos: what a client is sent ----
const HOLA = 'https://hola.dosbuhos.com', TABLA = 'https://www.opentable.com.mx/restref/client/?restref=1258120&lang=es-MX&ot_source=Restaurant%20website';
const ENVIOS = [['Bodas y eventos', 'Los espacios de la bodega, en su sección Bodas y eventos.', `${HOLA}/#page`, 'Aquí puedes ver Bodega Dos Búhos y nuestros espacios para bodas y eventos'], ['Reservar visita y degustación', 'La visita guiada con 4 vinos, en OpenTable.', TABLA, 'Para conocer la bodega, aquí reservas la visita y degustación'], ['Comer en el restaurante', 'Mesa en el jardín, en OpenTable.', TABLA, 'Para comer en nuestro restaurante, aquí reservas tu mesa'],
  ['Nuestros vinos', 'Las fichas de los 19 vinos, para elegir los del evento.', `${HOLA}/docs/Dos-Buhos-Fichas-Tecnicas-2025-ES.pdf`, 'Estos son nuestros vinos, para ir eligiendo los de tu evento'], ['Nuestros vinos, en inglés', 'Las mismas fichas para clientes de fuera.', `${HOLA}/docs/Dos-Buhos-Technical-Sheets-2025-EN.pdf`, 'These are our wines, so you can start choosing for your event'], ['Premios', 'Medallas y puntos, la más nueva primero.', `${HOLA}/docs/Dos-Buhos-Premios-ES.pdf`, 'Los premios de nuestros vinos'], ['Quiénes somos', 'Historia, datos y contacto, para agencias y empresas.', `${HOLA}/docs/Dos-Buhos-Kit-de-Prensa-ES.pdf`, 'Te comparto quiénes somos en Bodega Dos Búhos']];
const FOTOS = [['event-table-courtyard', 'Mesa en el patio'], ['hacienda', 'Hacienda completa'], ['ab-garden-chapel', 'Jardín y capilla'], ['chapel-facade', 'Capilla'], ['bodega-arte', 'Bodega de Arte'], ['engagement-couple', 'Pedida de mano'], ['cross-fountain-pergola', 'Fuente y pérgola'], ['candle-sparkling', 'Brindis'], ['custom-label', 'Etiqueta personalizada']];
function recursos() {
  return marco('Recursos', 'Para mandar', '<p class="dice">Se abre WhatsApp con el texto listo. Tú eliges a quién y lo cambias si quieres.</p>', [], `<div><section><h2>Ligas y documentos</h2><div class="caja">${ENVIOS.map(([t, s, u, x], i) => `<div class="mandar"><span><b>${t}</b><small>${s}</small></span><div class="pares"><a class="btn lleno" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${x}: ${u}`)}" aria-label="Mandar por WhatsApp: ${t}">Mandar por WhatsApp</a><button type="button" class="btn" data-copia="${i}">Copiar liga</button></div></div>`).join('')}</div></section>
    <section><h2>Fotos de los espacios</h2><p class="sub">Toca una para mandarla o copiar su liga.</p><div class="fotos">${FOTOS.map(([f, t]) => `<button type="button" data-foto="${f}"><img loading="lazy" src="${HOLA}/photos/${f}.jpg" alt=""><span>${t}</span></button>`).join('')}</div></section><p class="nota ambar"><b>Falta un PDF de paquetes de eventos.</b> Cuando exista, va aquí arriba.</p></div>`, 'una');
}

// ---- drawing ----
function pintar(arriba) {
  const p = pagina(), y = scrollY, foco = document.activeElement?.id; if (p === 'lunes' && soyLuis()) { location.replace('#/'); return; }
  $('#ev').innerHTML = { inicio, buzon, tareas: vistaTareas, lunes, recursos }[p](); document.title = `${{ inicio: 'Inicio', buzon: 'Buzón', tareas: 'Tareas', lunes: 'Revisión del lunes', recursos: 'Recursos' }[p]} · Eventos`; scrollTo(0, arriba ? 0 : y); if (foco && !arriba) document.getElementById(foco)?.focus({ preventScroll: true }); ponCuenta(contar());
  // opening the page is seeing what is there; the "Nueva" marks stay until the next visit
  const que = p === 'buzon' ? 'buzon' : p === 'tareas' || (p === 'inicio' && soyLuis()) ? 'tareas' : ''; if (que && !S.visto[que]) { S.visto[que] = 1; pedir('/visto', { que, tel: innerWidth < 900 }).catch(() => { S.visto[que] = 0; }); }
}
async function abrir(arriba) {
  try { if (!D) D = await pedir(); if (pagina() === 'lunes' && !W && !soyLuis()) { pintar(arriba); W = await pedir('/lunes'); } pintar(arriba); }
  catch (e) { $('#ev').innerHTML = `<main class="una"><p class="nota rojo" role="alert">${esc(e.message)}</p><button type="button" class="btn" data-otra>Intentar de nuevo</button></main>`; }
}
function hoja(cual, t) {
  const h = $('#hoja'), man = mas(D.hoy, 1), r = (v, on) => `<label><input type="radio" name="prioridad" value="${v}"${on ? ' checked' : ''}><span>${v}</span></label>`;
  const [tit, html, boton] = cual === 'tarea' ? [t ? 'Editar tarea' : 'Dar una tarea a Luis', `${t ? `<input type="hidden" name="id" value="${t.id}">` : ''}${campo('titulo', 'Qué hay que hacer', `<input id="titulo" name="titulo" maxlength="160" autocomplete="off" value="${esc(t?.titulo)}">`)}${campo('detalle', 'Detalles (opcional)', `<textarea id="detalle" name="detalle" rows="3" maxlength="1000">${esc(t?.detalle)}</textarea>`)}${campo('vence', 'Para cuándo', `<input id="vence" name="vence" type="date" min="${t && t.vence < D.hoy ? t.vence : D.hoy}" value="${t?.vence || man}">`)}<fieldset><legend>Prioridad</legend><div class="op">${['Alta', 'Normal', 'Baja'].map((v) => r(v, v === (t?.prioridad || 'Normal'))).join('')}</div></fieldset>`, t ? 'Guardar cambios' : 'Dar la tarea']
    : [soyLuis() ? 'Preguntar a Dirección' : 'Preguntarle a Luis', campo('texto', 'Tu pregunta', '<textarea id="texto" name="texto" rows="4" maxlength="600"></textarea>') + campo('vence', 'Para cuándo necesitas la respuesta', `<input id="vence" name="vence" type="date" min="${D.hoy}" value="${mas(D.hoy, 2)}">`), 'Mandar pregunta'];
  h.innerHTML = `<form data-cual="${cual}" novalidate><div class="cab"><h2 id="hoja-t">${tit}</h2><button type="button" class="x" aria-label="Cerrar" data-cierra>${CERRAR}</button></div>${html}<div class="pie"><p class="error" role="alert"></p><button class="btn lleno">${boton}</button></div></form>`; h.showModal();
}
document.addEventListener('submit', async (e) => { e.preventDefault(); const f = e.target, b = $('.pie .btn', f), v = Object.fromEntries(new FormData(f)); b.disabled = true; $('.error', f).textContent = '';
  try { D = await pedir(f.dataset.cual === 'tarea' ? '/tarea' : '/pregunta', v); $('#hoja').close(); pintar(); avisar(f.dataset.cual === 'tarea' ? (v.id ? 'Tarea guardada.' : 'Tarea dada. Le aparece a Luis al abrir.') : 'Pregunta mandada.'); } catch (x) { $('.error', f).textContent = x.message; } finally { b.disabled = false; } });
document.addEventListener('input', (e) => { const k = e.target.dataset?.b, c = k && e.target.closest('[data-q], [data-t], [data-d]'); if (!c) return; const id = c.dataset.q ? `q${c.dataset.q}` : c.dataset.t ? `t${c.dataset.t}` : `d${c.dataset.d}`; (S.b[id] = S.b[id] || {})[k] = e.target.value; });
const copiar = async (u) => { try { await navigator.clipboard.writeText(u); avisar('Liga copiada.'); } catch { avisar('No se pudo copiar.'); } };
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) { if (e.target.id === 'hoja') e.target.close(); return; } const x = b.dataset, c = b.closest('[data-q], [data-t], [data-d]');
  if ('cierra' in x) return $('#hoja').close(); if ('otra' in x) { D = null; return abrir(); }
  if (x.hoja) return hoja(x.hoja);
  if (x.copia) return copiar(ENVIOS[x.copia][2]); if (x.liga) return copiar(x.liga);
  if (x.foto) { const [f, t] = FOTOS.find(([k]) => k === x.foto), u = `${HOLA}/photos/${f}.jpg`; $('#hoja').innerHTML = `<div class="cab"><h2 id="hoja-t">${t}</h2><button type="button" class="x" aria-label="Cerrar" data-cierra>${CERRAR}</button></div><img alt="${t}" src="${u}"><div class="botones"><a class="btn lleno" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${t}, Bodega Dos Búhos: ${u}`)}">Mandar por WhatsApp</a><button type="button" class="btn" data-liga="${u}">Copiar liga</button></div>`; return $('#hoja').showModal(); }
  if (x.sem) { b.disabled = true; try { W = await pedir(`/lunes?s=${x.sem}`); pintar(); } catch (err) { b.disabled = false; avisar(err.message); } return; }
  if (!c) return; const id = Number(c.dataset.q || c.dataset.t || c.dataset.d), k = `${c.dataset.q ? 'q' : c.dataset.t ? 't' : 'd'}${id}`, bo = S.b[k] = S.b[k] || {};
  if (x.op) { bo.opcion = bo.opcion === x.op ? '' : x.op; return pintar(); }
  if ('abre' in x) { bo.abre = x.abre; return pintar(); } if (x.no) { bo.no = x.no === '1'; return pintar(); }
  if ('editar' in x) return hoja('tarea', D.tareas.find((t) => t.id === id));
  if ((x.ta === 'quitar' || 'quitarq' in x) && !x.seguro) { x.seguro = '1'; b.textContent = '¿Quitar? Toca otra vez'; return; }
  const va = async (ruta, cuerpo, dicho) => { b.disabled = true; try { D = await pedir(ruta, { id, ...cuerpo }); delete S.b[k]; W = null; if (pagina() === 'lunes') return abrir(); pintar(); if (dicho) avisar(dicho); } catch (err) { b.disabled = false; const p = $('.error', c); if (p) p.textContent = err.message; else avisar(err.message); } };
  if ('responder' in x) { const q = D.preguntas.find((y) => y.id === id); return va('/responder', { opcion: q.ops.length === 1 ? q.ops[0].k : bo.opcion, nota: bo.nota, monto: bo.monto, fecha: bo.fecha, contacto: bo.contacto }, q.espera ? 'Guardado. Eric lo confirma.' : 'Respuesta guardada.'); }
  if ('quitarq' in x) return va('/pregunta/quitar', {}, 'Pregunta quitada.');
  if (x.si) return va('/decidir', { si: x.si === '1', nota: bo.nota }, x.si === '1' ? 'Aceptada.' : 'Listo.');
  if (x.ta === 'hecha') return va('/tarea/hecha', { nota: bo.nota }, 'Tarea terminada.');
  if (x.ta === 'pide') return va('/tarea/pide', bo.abre === 'fecha' ? { fecha: bo.fecha, motivo: bo.motivo } : { pregunta: bo.pregunta || '' }, 'Mandado a Dirección.');
  if (x.ta === 'fecha') return va('/tarea/fecha', { si: x.v === '1' }, x.v === '1' ? 'Fecha cambiada.' : 'La fecha se queda igual.');
  if (x.ta === 'responder') return va('/tarea/responder', { respuesta: bo.respuesta }, 'Respuesta mandada.');
  if (x.ta) return va(`/tarea/${x.ta}`, {}, x.ta === 'reabrir' ? 'Tarea reabierta.' : 'Tarea quitada.');
});
// what someone else changed shows on coming back, unless something is being written
document.addEventListener('visibilitychange', async () => { if (document.hidden || !D || $('#hoja').open || Object.values(S.b).some((b) => Object.values(b).some(Boolean))) return; try { D = await pedir(); W = null; S.visto = {}; abrir(); } catch { /* stays as it was */ } });
addEventListener('hashchange', () => abrir(true));
// addresses of the list before it moved to prospectos/ (22 Dec 2026)
if (/^#\/?(mensajes|c\/)/.test(location.hash)) location.replace(`prospectos/${location.hash}`); else abrir();
