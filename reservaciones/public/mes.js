// The month's KPIs: Luis's own page from his list's link, and Eric's review behind the Hub. The server computes every
// point (src/kpis.js); this only draws it. One state: the month `D`, the KPI opened, the owner's marks before approving.
const $ = (s, el = document) => el.querySelector(s), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const pesos = (n) => `$${Math.round(n || 0).toLocaleString('en-US')}`, p1 = (n) => Number(n).toFixed(1), n1 = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const mesTxt = (m) => `${MES[Number(m.slice(5)) - 1]} de ${m.slice(0, 4)}`, Mayus = (s) => s[0].toUpperCase() + s.slice(1), corto = (f) => (f ? `${Number(f.slice(8))} ${MES[Number(f.slice(5, 7)) - 1].slice(0, 3)}` : '');
const dia = (f) => `${DIAS[new Date(`${f}T12:00:00Z`).getUTCDay()]} ${Number(f.slice(8))}`;
const ic = (d, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const IZQ = ic('M15 6l-6 6 6 6'), DER = ic('M9 6l6 6-6 6'), CERRAR = ic('M6 6l12 12M18 6L6 18', 22);
const EN_PULSO = location.pathname.startsWith('/reservaciones/');
const S = { abre: 'ventas', conducta: true, incidencias: 0, nota: '' }; let D = null, H = null;
const MARCA = `<svg viewBox="0 0 64 40" width="27" height="17" fill="none" aria-hidden="true"><path d="M3 22h14l5-9 8 21 8-30 6 18h17" stroke="#f1ecdf" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

async function pedir(ruta, cuerpo) {
  const r = await fetch(`api/kpis${ruta}`, cuerpo ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) } : { cache: 'no-store' }).catch(() => { throw new Error('No hay conexión. Intenta de nuevo.'); });
  if (!(r.headers.get('content-type') || '').includes('json')) throw new Error('Tu sesión terminó. Vuelve a entrar a Pulso.');
  const j = await r.json(); if (!r.ok) throw Object.assign(new Error(j.error || 'Algo falló. Intenta de nuevo.'), { datos: j }); return j;
}
let tAviso; const avisar = (t) => { $('#aviso').textContent = t; clearTimeout(tAviso); tAviso = setTimeout(() => { $('#aviso').textContent = ''; }, 4000); };
async function abrir(m, empujar) {
  if (m === 'historial') return abrirHistorial(empujar);
  H = null;
  try { D = await pedir(m ? `?m=${m}` : ''); if (empujar) history.pushState({}, '', `#${m}`); S.nota = D.nota || ''; S.conducta = D.hechos.conducta; S.incidencias = D.hechos.incidencias; pintar(); }
  catch (e) { $('#mes').innerHTML = `<main><p class="nota rojo" role="alert">${esc(e.message)}</p><button class="btn" data-otra>Intentar de nuevo</button></main>`; }
}

/** The total with the owner's marks applied, before it is saved. */
function revision() {
  const base = D.total - D.puntos.conducta + D.resta, total = Math.round((base + (S.conducta ? D.pesos.conducta : 0) - S.incidencias * 10) * 10) / 10;
  return D.dueno && !D.aprobado ? { total, nivel: total >= 96 ? 'Sobresaliente' : total >= 80 ? 'Progresando' : total >= 64 ? 'En desarrollo' : 'Por debajo del estándar' } : { total: D.total, nivel: D.nivel };
}
const CORTES = [[64, 'En desarrollo'], [80, 'Progresando'], [96, 'Sobresaliente']];
function dice(t, nivel) {
  if (D.enCurso) { const s = CORTES.find(([c]) => t < c); return t >= 96 ? `${D.dueno || D.mira ? 'Va' : 'Vas'} en <b>Sobresaliente</b>, que empieza en 96.` : `Faltan <b>${p1(s[0] - t)}</b> puntos para ${s[1]}, que empieza en ${s[0]}.`; }
  return `<b>${nivel}.</b> ${t >= 80 ? '' : t >= 64 ? 'La guía pide un plan de mejora a 60 días.' : 'La guía pide una revisión formal.'}`;
}
function escala(t) {
  const x = (v) => `${Math.min(99, Math.max(1, (v / 125) * 100)).toFixed(1)}%`;
  return `<div class="escala" role="img" aria-label="${p1(t)} puntos. Menos de 64, por debajo; 64, en desarrollo; 80, progresando; 96, sobresaliente"><div>${[[64, '#e9a093'], [16, '#dfb463'], [16, '#a8cdb3'], [29, '#68b67f']].map(([w, c]) => `<span style="width:${(w / 125) * 100}%;background:${c}"></span>`).join('')}</div><i style="left:${x(t)}"></i><div class="marcas">${CORTES.map(([c]) => `<span style="left:${x(c)}">${c}</span>`).join('')}</div></div>`;
}
const estadoMes = () => (D.aprobado ? `aprobado el ${corto(D.aprobado)}` : D.entregado ? `entregado el ${corto(D.entregado)}` : D.enCurso ? (D.quedan ? `${D.quedan === 1 ? 'queda' : 'quedan'} ${n1(D.quedan, 'día', 'días')}` : 'último día') : 'sin entregar');

// ---- each KPI: its line and where it comes from ----
const li = (a, sub, b, clase = '') => `<li class="li ${clase}"><span>${esc(a)}${sub ? `<small>${esc(sub)}</small>` : ''}</span>${b || ''}</li>`, fecha = (f) => `<b>${corto(f)}</b>`;
const nada = (t) => `<li class="li"><span>${t}</span></li>`;
/** A cancelled event: what it takes off here, why, and what can still be done about it. */
function cancelada(x) {
  const va = !D.aprobado && !D.mira, por = x.contaba ? (x.perdonada ? 'Eric decidió que no resta' : `Se vendió en ${mesTxt(x.mesVenta)}`) : `No resta: ${x.mesVenta >= '2027-01' ? 'su mes seguía abierto y la venta ya no suma' : `se vendió en ${mesTxt(x.mesVenta)}, antes de calificar`}`;
  return li(x.cliente, [`Cancelado el ${corto(x.fecha)}`, x.motivo ? `Motivo: ${x.motivo.toLowerCase()}` : '', x.nota, por].filter(Boolean).join('. '), `<span class="lado">${x.resta ? `<b class="baja">−${pesos(x.monto)}</b>` : x.contaba ? '<b>$0</b>' : ''}${x.motivo ? '' : '<small class="chip">Falta el motivo</small>'}${va ? `<button class="tx" data-motivo="${x.id}">${x.motivo ? 'Cambiar motivo' : 'Decir por qué'}</button>` : ''}${va && D.dueno && x.contaba ? `<button class="tx" data-perdona="${x.id}" data-si="${x.perdonada ? 0 : 1}">${x.perdonada ? 'Sí resta' : 'No restar'}</button>` : ''}${va && x.mano ? `<button class="tx rojo" data-descancela="${x.id}">No se canceló</button>` : ''}</span>`);
}
function kpis() {
  const h = D.hechos, d = D.detalle, M = D.metas, editable = !D.aprobado && !D.mira;
  return [
    ['ventas', 'Ventas', h.canceladas ? `${pesos(h.ventas)} menos ${pesos(h.canceladas)} cancelados` : `${pesos(h.ventas)} cerrados`, `meta ${pesos(M.ventas)}`,
      (d.ventas.map((v) => li(v.cliente, v.repetida === 'antes' ? `No suma: ya contó en ${mesTxt(v.antes.slice(0, 7))}` : v.repetida ? `No suma: ya cuenta en ${v.repetida === 'CRM' ? 'el CRM' : v.repetida}` : [v.detalle, v.de, corto(v.fecha), v.aviso].filter(Boolean).join(' · '), `<span class="lado"><b>${pesos(v.monto)}</b>${v.revisar && !v.fuera ? '<small class="chip">Por revisar</small>' : ''}${v.id && !D.dueno && editable ? `<button class="tx rojo" data-quitar="${v.id}">Quitar</button>` : ''}${D.dueno && editable && !v.repetida ? `<button class="tx" data-venta="${esc(v.ref)}" data-si="${v.fuera ? 1 : 0}">${v.ref.startsWith('aj:') ? 'Quitar' : v.fuera ? 'Sí cuenta' : 'No cuenta'}</button>` : ''}</span>`, v.fuera ? 'fuera' : '')).join('') || nada('Todavía no hay eventos cerrados.'))
      + d.sinMonto.map((v) => li(v.cliente, 'Ganada, pero falta el monto real. Ponlo en su ficha para que cuente.', `<b class="baja">Falta el monto</b>`)).join('')
      + (d.cancelaciones || []).map(cancelada).join(''),
      'Cuentan los eventos confirmados en Velada, los marcados Ganada en el CRM y las ventas pequeñas que se registran. Cada venta cuenta una sola vez, el mes en que se cierra; los pagos de después no suman. Sin IVA ni propina.', editable ? `${D.dueno ? '<button class="btn" data-hoja="venta">Agregar una venta que falta</button>' : ''}<button class="btn" data-hoja="cancelar">Se canceló un evento</button>` : ''],
    ['cotizaciones', 'Prospectos y cotizaciones', `${n1(h.prospectos, 'prospecto', 'prospectos')}, ${n1(h.cotizaciones, 'cotización', 'cotizaciones')}`, `meta ${M.prospectos} y ${M.cotizaciones}`,
      d.cotizaciones.map((x) => li(x.cliente, `Cotización, ${x.de}`, fecha(x.fecha))).join('') + d.prospectos.map((x) => li(x.cliente, 'Primer contacto', fecha(x.fecha))).join('') || nada('Todavía nada este mes.'), 'Cuenta cada oportunidad que contactas por primera vez y cada propuesta enviada, en Velada o en el CRM.'],
    ['visitas', 'Visitas de campo', n1(h.visitas, 'visita', 'visitas'), `meta ${M.visitas}`,
      d.visitas.map((v) => li(`${v.quien}, ${v.clase.toLowerCase()}`, [[v.contacto, v.telefono].filter(Boolean).join(', '), v.nota, v.siguiente ? `Sigue: ${v.siguiente}` : '', v.fuera ? 'Eric decidió que no cuenta' : v.aviso].filter(Boolean).map((t) => t.replace(/[.\s]+$/, '')).join('. '), `<span class="lado">${fecha(v.fecha)}${v.revisar && !v.fuera ? '<small class="chip">Por revisar</small>' : ''}${!editable ? '' : D.dueno ? `<button class="tx" data-venta="${esc(v.ref)}" data-si="${v.fuera ? 1 : 0}">${v.fuera ? 'Sí cuenta' : 'No cuenta'}</button>` : `<button class="tx rojo" data-quitar="${v.id}">Quitar</button>`}</span>`, v.fuera ? 'fuera' : '') + (v.foto ? `<li><button class="tx" style="padding-left:0" data-foto="${v.id}">Ver foto de ${esc(v.quien)}</button></li>` : '')).join('') || nada('Todavía no hay visitas.'), 'Cuentan las que buscan clientes: con quien puede comprar o con quien puede mandar clientes. Coordinar un evento ya vendido no cuenta.'],
    ['respuesta', 'Tiempo de respuesta', h.consultas ? `${h.aTiempo} de ${h.consultas} en menos de 24 h` : 'Sin consultas nuevas', 'meta todas',
      d.respuestas.filter((r) => !r.aTiempo).map((r) => li(r.cliente, '', `<b class="baja">${r.sin ? 'Sin respuesta, ' : ''}${r.horas < 72 ? `${r.horas} h` : `${Math.round(r.horas / 24)} días`}</b>`)).join('') || nada(h.consultas ? 'Todas a tiempo.' : 'Mientras no llegue una consulta, este punto va completo.'), 'Cuenta desde que llega la consulta hasta el primer contacto. Los correos se marcan solos; llamadas y WhatsApp, en el CRM.'],
    ['reporte', 'Reporte y CRM al día', `${h.movimientos} de ${h.movimientosMeta} movimientos${h.reporte === 100 ? ', reporte a tiempo' : h.reporte ? ', reporte tarde' : ''}`, `meta ${M.porSemana} por semana`,
      d.porSemana.map((s) => li(`Semana del ${corto(s.lunes)}`, '', `<b>${s.dias} de ${M.porSemana}</b>`)).join('') + li('Reporte', `Se entrega a más tardar el ${dia(D.limite)}`, `<b>${h.reporte === 100 ? 'A tiempo' : h.reporte ? 'Tarde' : 'Pendiente'}</b>`), 'La mitad es mover algo en el CRM dos días de cada semana; la otra mitad, entregar el reporte a tiempo.'],
    ['conducta', 'Conducta y marca', (D.dueno && !D.aprobado ? S.conducta : h.conducta) ? 'Cumple' : 'No cumplió', 'lo confirma Eric', '', 'Gerencia lo confirma al cerrar el mes.'],
  ];
}
function puntos() {
  return `<section><h2>De dónde salen los puntos</h2><p class="sub">Toca uno para ver el detalle.</p><div class="caja">${kpis().map(([k, t, r, m, det, de, pie]) => {
    const pts = k === 'conducta' && D.dueno && !D.aprobado ? (S.conducta ? D.pesos.conducta : 0) : D.puntos[k], abre = S.abre === k;
    return `<div class="kpi"><button data-kpi="${k}" aria-expanded="${abre}"><span class="t"><b>${t}</b><span><b>${p1(pts)}</b> <small>de ${D.pesos[k]}</small></span></span><span class="b" aria-hidden="true"><i style="width:${Math.min(100, (pts / D.pesos[k]) * 100)}%"></i></span><span class="r"><span>${r}</span><span>${m}</span></span></button>${abre ? `<div class="det"><ul>${det}</ul><p class="de">${de}</p>${pie ? `<div class="botones">${pie}</div>` : ''}</div>` : ''}</div>`; }).join('')}</div>
    ${vino()}</section>`;
}
function vino() {
  const h = D.hechos, falta = D.metas.vino - h.vino, inc = D.dueno && !D.aprobado ? S.incidencias * 10 : D.resta;
  return `<ul class="lista" style="border:0">${li('Bono por venta directa de vino', D.bono ? `${pesos(h.vino)} en botellas y club` : `Lleva ${pesos(h.vino)}; pide ${pesos(D.metas.vino)}`, `<b>${D.bono ? '+5.0' : '0.0'}</b>`)}${D.detalle.vinos.map((v) => li(v.quien, `${v.clase}, ${corto(v.fecha)}`, `<span class="lado"><b>${pesos(v.monto)}</b>${D.aprobado || D.mira ? '' : `<button class="tx rojo" data-quitar="${v.id}">Quitar</button>`}</span>`)).join('')}${inc ? li('Incidencias en eventos', '10 puntos cada una, hasta 20', `<b class="baja">−${p1(inc)}</b>`) : ''}</ul>`;
}

// ---- Luis: what still adds, and what he logs ----
function suma() {
  if (D.aprobado) return D.nota ? `<section><h2>Nota de Eric</h2><p class="caja" style="padding:14px;white-space:pre-wrap">${esc(D.nota)}</p></section>` : '';
  const T = { ventas: (x) => [`Cerrar ${pesos(x.falta)} más en eventos`, `Llegas a ${pesos(x.meta)} en el mes`], vino: (x) => [`Vender ${pesos(x.falta)} más de vino`, `Llevas ${pesos(x.lleva)} en botellas y club; el bono pide ${pesos(D.metas.vino)}`], reporte: () => ['Entregar tu reporte', `Se arma solo. Entrégalo a más tardar el ${dia(D.limite)}`],
    visita: (x) => ['Hacer una visita más', `Llevas ${x.lleva} de ${D.metas.visitas}`], cotizacion: (x) => ['Mandar una cotización más', `Llevas ${x.lleva} de ${D.metas.cotizaciones}`] };
  const fs = D.faltan.filter((x) => D.enCurso || x.que === 'reporte').slice(0, 5);
  return `<section><h2>${D.enCurso ? 'Lo que todavía te suma' : 'Para cerrar el mes'}</h2>${fs.length ? `<div class="caja">${fs.map((x) => { const [t, s] = T[x.que](x); return `<div class="suma"><span><b>${t}</b><small>${s}</small></span><b>+${p1(x.puntos)}</b></div>`; }).join('')}</div>` : '<p class="sub">Ya está todo. Falta el visto bueno de Eric.</p>'}
    <div class="botones"><button class="btn lleno" data-hoja="visita">Registrar una visita</button><button class="btn linea" data-hoja="chica">Registrar una venta</button><button class="btn linea" data-hoja="vino">Registrar una venta de vino</button>${D.entregado ? '<button class="btn" data-hoja="entregar">Cambiar lo que escribí en el reporte</button>' : ''}${D.puedeEntregar ? `<button class="btn" data-hoja="entregar">Entregar el reporte de ${MES[Number(D.mes.slice(5)) - 1]}</button>` : ''}</div></section>`;
}
// ---- Eric: the review ----
function visto() {
  if (D.mira) return '<section class="nota ambar"><b>Solo lectura.</b> Luis registra su mes y Eric lo aprueba.</section>';
  if (D.aprobado) return `<section class="visto"><h2>${Mayus(mesTxt(D.mes))} está aprobado</h2><p>Quedó con <b>${p1(D.total)} puntos</b>. Luis ya lo ve en su mes.</p>${D.nota ? `<p style="white-space:pre-wrap">“${esc(D.nota)}”</p>` : ''}<button class="btn" data-reabrir>Reabrir para corregir</button></section>`;
  if (D.prueba) return `<section class="nota ambar"><b>Mes de prueba.</b> Pulso empezó a contar el 21 de diciembre, así que faltan ventas y visitas de antes. Enero es el primer mes que se califica.</section>`;
  if (D.enCurso) return `<section class="nota ambar"><b>El mes sigue en curso.</b> Lo apruebas cuando termine. Mientras, puedes revisar de dónde sale cada punto.</section>`;
  const r = (n, v, t, on) => `<label><input type="radio" name="${n}" value="${v}"${on ? ' checked' : ''}><span>${t}</span></label>`;
  return `<section class="visto"><div><h2>Tu visto bueno</h2><p class="sub">Lo único que no cuenta Pulso.</p></div>${D.entregado ? '' : '<p class="nota ambar">Luis no ha entregado este reporte. Si lo apruebas así, pierde esos puntos.</p>'}
    <fieldset><legend>Conducta y marca</legend><div class="op">${r('conducta', 1, 'Cumplió', S.conducta)}${r('conducta', 0, 'No cumplió', !S.conducta)}</div></fieldset>
    <fieldset><legend>Incidencias en eventos</legend><div class="op">${[0, 1, 2].map((i) => r('incidencias', i, i === 2 ? '2 o más' : i, S.incidencias === i)).join('')}</div><small>Cada una resta 10 puntos, hasta 20.</small></fieldset>
    <div class="campo"><label for="nota">Nota para Luis (opcional)</label><textarea id="nota" rows="3" maxlength="1000">${esc(S.nota)}</textarea><small>La lee junto con su calificación.</small></div>
    ${D.hechos.porRevisar ? `<p class="nota ambar">Las ventas incluyen <b>${pesos(D.hechos.porRevisar)}</b> por revisar: están marcadas en Ventas.</p>` : ''}${D.hechos.visitasRevisar ? `<p class="nota ambar">Hay ${n1(D.hechos.visitasRevisar, 'visita', 'visitas')} por revisar, en Visitas de campo.</p>` : ''}${(D.detalle.cancelaciones || []).some((x) => !x.motivo) ? '<p class="nota ambar">Hay un evento cancelado sin motivo. Está en Ventas.</p>' : ''}<p class="error" role="alert"></p><button class="btn lleno" data-aprobar>Aprobar con ${p1(revision().total)} puntos</button></section>`;
}
/** What he wrote when he turned it in: what he needs from Eric, and what he will do next month. */
function escrito() {
  const b = [[D.dueno ? 'Qué necesita de ti' : D.mira ? 'Qué necesita de Eric' : 'Qué necesitas de Eric', D.obstaculos], ['Plan para el próximo mes', D.plan]].filter(([, t]) => t);
  return b.map(([t, x]) => `<section><h2>${t}</h2><p class="caja" style="padding:14px;white-space:pre-wrap;overflow-wrap:anywhere">${esc(x)}</p></section>`).join('');
}
function bajo() {
  if (D.enCurso) return '';
  const N = Object.fromEntries(kpis().map(([k, t, r]) => [k, [t, r]])), xs = Object.keys(D.pesos).filter((k) => k !== 'conducta').map((k) => [k, D.pesos[k] - D.puntos[k]]).filter(([, v]) => v >= 0.05).sort((a, b) => b[1] - a[1]);
  return xs.length ? `<section><h2>Qué ${D.dueno || D.mira ? 'le' : 'te'} bajó puntos</h2><ul class="lista">${xs.map(([k, v]) => li(N[k][0], k === 'ventas' ? `${N[k][1]}. ${D.hechos.ventas - (D.hechos.canceladas || 0) >= D.metas.minimo ? 'Pasó' : 'No llegó a'} el mínimo de ${pesos(D.metas.minimo)}.` : N[k][1], `<b class="baja">−${p1(v)}</b>`)).join('')}</ul></section>` : '';
}
function historia() {
  const xs = D.historia; if (xs.length < 2) return '';
  const tope = Math.max(100, ...xs.map((x) => x.total)) * 1.05;
  return `<section><h2>Meses aprobados</h2><div class="barras" role="img" aria-label="${xs.map((x) => `${mesTxt(x.mes)}: ${p1(x.total)}`).join('; ')}"><hr style="bottom:${(80 / tope) * 100}%">${xs.map((x) => `<span style="height:${Math.max(18, (x.total / tope) * 100)}%">${Math.round(x.total)}</span>`).join('')}</div><div class="ejes" aria-hidden="true">${xs.map((x) => `<span>${MES[Number(x.mes.slice(5)) - 1].slice(0, 3)}</span>`).join('')}</div><p class="sub">La línea marca 80, donde empieza Progresando.</p></section>`;
}

function pintar() {
  const { total, nivel } = revision(), c = D.comision, yo = !D.dueno && !D.mira;
  document.title = `${yo ? 'Mi mes' : `Mes de ${D.nombre.split(' ')[0]}`} · Pulso`;
  $('#mes').innerHTML = `<header class="barra"><div><a class="marca" href="./">${MARCA}Pulso</a><a class="volver" href="${EN_PULSO ? './#/mensajes/equipos' : './'}">${EN_PULSO ? 'Volver a Equipos' : yo ? 'Volver a mi lista' : 'Volver a la lista'}</a></div></header>
  <div class="banda"><div><div><div class="meses"><button class="flecha" aria-label="Mes anterior" data-mes="${D.anterior || ''}"${D.anterior ? '' : ' disabled'}>${IZQ}</button><p>${Mayus(mesTxt(D.mes))}<span>${yo ? '' : `${esc(D.nombre)}, `}${estadoMes()}</span></p><button class="flecha" aria-label="Mes siguiente" data-mes="${D.siguiente || ''}"${D.siguiente ? '' : ' disabled'}>${DER}</button></div>
    <h1>${yo && D.enCurso ? 'Llevas ' : ''}${p1(total)} puntos</h1><p class="dice">${dice(total, nivel)}</p>${escala(total)}</div>
    <dl class="cifras"><div><dt>Ventas cerradas</dt><dd>${pesos(D.hechos.ventas)}</dd>${D.hechos.canceladas ? `<small>Para los puntos se restan ${pesos(D.hechos.canceladas)} cancelados.</small>` : ''}</div><div><dt>${yo ? 'Tu comisión' : 'Comisión'}${D.aprobado ? '' : ', estimada'}</dt><dd>${pesos(c.monto)}</dd><small>${c.pct ? `${c.pct} % de las ventas sin IVA. Se paga cuando el cliente liquida.` : `Empieza al pasar de ${pesos(D.metas.minimo)} en el mes.`}</small></div></dl></div></div>
  <main><aside>${yo ? (D.prueba ? '<p class="nota ambar"><b>Diciembre es de prueba.</b> Pulso empezó a contar el 21, así que faltan cosas de antes. Enero es el primer mes que se califica.</p>' : '') + (D.entregado && !D.aprobado ? '<p class="nota verde"><b>Reporte entregado.</b> Falta el visto bueno de Eric.</p>' : '') + suma() : visto()}<button class="btn" data-reglas>Reglas: qué cuenta y qué no</button>${D.historial ? '<button class="btn" data-historial>Historial antes de Pulso</button>' : ''}${escrito()}${historia()}</aside><div>${puntos()}${bajo()}</div></main>`;
}

// ---- the months before Pulso: what was reported against what were new sales, with every doubt marked ----
async function abrirHistorial(empujar) {
  try { H = await pedir('/historial'); if (empujar) { history.pushState({}, '', '#historial'); scrollTo(0, 0); } pintarHistorial(); }
  catch (e) { $('#mes').innerHTML = `<main><p class="nota rojo" role="alert">${esc(e.message)}</p><button class="btn" data-mes="${new Date(Date.now() - 216e5).toISOString().slice(0, 7)}">Ir al mes actual</button></main>`; }
}
function pintarHistorial() {
  const M = H.meses, sum = (k) => M.reduce((t, x) => t + x[k], 0), tope = Math.max(...M.map((x) => Math.max(x.reportado, x.nuevas + x.dudas))), pc = (v) => `${((v / tope) * 100).toFixed(1)}%`, yo = !H.dueno;
  const QUE = { si: 'Venta nueva', no: 'No cuenta', duda: 'Por confirmar' };
  document.title = 'Historial · Pulso';
  $('#mes').innerHTML = `<header class="barra"><div><a class="marca" href="./">${MARCA}Pulso</a><button class="volver" data-mes="${new Date(Date.now() - 216e5).toISOString().slice(0, 7)}">Volver al mes</button></div></header>
  <div class="banda"><div><div><p class="previo">${yo ? 'Antes de Pulso' : `${esc(H.nombre)}, antes de Pulso`}</p><h1>${pesos(sum('nuevas'))} en ventas nuevas</h1><p class="dice">De ${mesTxt(M[0].mes)} a ${mesTxt(M[M.length - 1].mes)}. Es solo referencia: no lleva calificación ni cambia comisiones.</p></div>
    <dl class="cifras"><div><dt>Reportado</dt><dd>${pesos(sum('reportado'))}</dd><small>Incluye pagos de eventos ya vendidos.</small></div><div><dt>Por confirmar *</dt><dd>${pesos(sum('dudas'))}</dd><small>No está sumado en las ventas nuevas.</small></div></dl></div></div>
  <main class="previos"><aside>${yo ? '' : `<section class="visto"><div><h2>${H.visible ? 'Luis ya puede verlo' : 'Solo lo ves tú'}</h2><p class="sub">${H.visible ? 'Lo encuentra en su mes, como “Historial antes de Pulso”.' : 'Revisa lo marcado con * y luego muéstraselo.'}</p></div><button class="btn${H.visible ? '' : ' lleno'}" data-mostrar="${H.visible ? 0 : 1}">${H.visible ? 'Ocultárselo' : 'Mostrárselo a Luis'}</button></section>`}
    <section><h2>* Cómo leer estos números</h2><ul class="lista">${H.notas.map((t) => li(t)).join('')}</ul></section>
    <section><h2>Cómo mejorar</h2><ol class="pasos">${H.mejorar.map((t) => `<li>${esc(t)}</li>`).join('')}</ol></section></aside>
  <div><section><h2>Mes por mes</h2><p class="sub leyenda"><i class="rep"></i> Reportado <i class="nue"></i> Ventas nuevas <i class="dud"></i> Por confirmar</p><div class="caja">${M.map((x) => { const abre = S.hist === x.mes;
    return `<div class="kpi"><button data-hist="${x.mes}" aria-expanded="${abre}"><span class="t"><b>${Mayus(mesTxt(x.mes).split(' ')[0])}${x.dudas || x.notas.length ? ' *' : ''}</b><span><b>${pesos(x.nuevas)}</b> <small>nuevas</small></span></span><span class="dos" aria-hidden="true"><i class="rep" style="width:${pc(x.reportado)}"></i><span><i class="nue" style="width:${pc(x.nuevas)}"></i><i class="dud" style="width:${pc(x.dudas)}"></i></span></span><span class="r"><span>Reportó ${pesos(x.reportado)}</span><span>${x.nuevas >= H.minimo ? 'Pasó' : 'No llegó a'} ${pesos(H.minimo)}</span></span></button>
      ${abre ? `<div class="det">${x.notas.length ? `<ul class="asteriscos">${x.notas.map((t) => `<li>* ${esc(t)}</li>`).join('')}</ul>` : ''}<ul>${x.lineas.map((v) => li(`${v.cliente}${v.nota ? ' *' : ''}`, [v.detalle, v.nota].filter(Boolean).join('. '), `<span class="lado"><b>${pesos(v.monto)}</b><small class="${v.cuenta === 'duda' ? 'chip' : ''}">${QUE[v.cuenta]}</small>${H.dueno ? (v.cuenta === 'si' ? '' : `<button class="tx" data-linea="${v.id}" data-cuenta="si">Sí cuenta</button>`) + (v.cuenta === 'no' ? '' : `<button class="tx" data-linea="${v.id}" data-cuenta="no">No cuenta</button>`) : ''}</span>`, v.cuenta === 'no' ? 'fuera' : '')).join('')}</ul></div>` : ''}</div>`; }).join('')}</div></section>
    ${H.retomar.length ? `<section><h2>Prospectos que quedaron abiertos</h2><p class="sub">En la hoja siguen sin respuesta. Hay que darlos de alta en el CRM y retomarlos, o cerrarlos con motivo.</p><ul class="lista">${H.retomar.map((v) => li(v.cliente, [v.detalle, v.nota].filter(Boolean).join('. '), v.monto ? `<b>${pesos(v.monto)}</b>` : '')).join('')}</ul></section>` : ''}</div></main>`;
}

// ---- the sheets ----
const campo = (id, t, html, pie = '') => `<div class="campo"><label for="${id}">${t}</label>${html}${pie ? `<small>${pie}</small>` : ''}</div>`;
/** The rules, in plain words, with the same numbers the server scores with. */
function reglas() {
  const M = D.metas, P = D.pesos, T = D.tramos, b = (t, xs) => `<section><h3>${t}</h3><ul>${xs.map((x) => `<li>${x}</li>`).join('')}</ul></section>`;
  return `<div class="cab"><h2 id="hoja-t">Reglas de los puntos</h2><button type="button" class="x" aria-label="Cerrar" data-cierra>${CERRAR}</button></div><div class="reglas">`
    + b('Qué es una venta', ['Solo cuentan las <b>ventas nuevas</b>: el evento que un cliente confirma ese mes.', 'Cada venta cuenta <b>una sola vez</b>, en el mes en que se confirma y por su valor total, sin IVA ni propina.',
      '<b>Los pagos no son ventas.</b> No cuentan anticipos, mensualidades ni liquidaciones de eventos ya vendidos, ni los depósitos en garantía.', 'Cada evento existe una sola vez. Pulso no deja registrar otra vez a un cliente que ya está.', 'Si un cliente agrega algo nuevo a un evento ya vendido, se registra solo lo adicional y Eric lo revisa.', 'Una cotización, una fecha apartada o un cliente interesado todavía no es venta.'])
    + '<p class="nota ambar"><b>Ejemplo.</b> Una boda de $100,000 se confirma en mayo y se paga en cuatro partes. Cuentan $100,000 en mayo. El pago de $25,000 de noviembre no suma nada en noviembre.</p>'
    + b('Si un evento se cancela', ['Si su mes sigue abierto, la venta deja de contar en ese mes.', 'Si su mes ya se aprobó, ese mes no cambia. El monto se resta de tus ventas del mes en que se canceló, sin bajar de cero.', 'Resta para los puntos. No baja la comisión de tus otras ventas, pero el evento cancelado no paga comisión.',
      `Siempre se dice por qué: ${D.motivos.map((x) => x.toLowerCase()).join(', ')}. Sin motivo no puedes entregar el reporte.`, 'Si no fue culpa tuya, Eric puede decidir que no reste.', 'En Velada se cambia a Cancelada y en el CRM a Perdida. Pulso lo nota solo y te pide el motivo. Los demás se marcan en “Se canceló un evento”.', '<b>Cambiar la fecha no es cancelar.</b> La venta sigue contando en el mes en que se vendió.', 'Un anticipo que no se devuelve no es venta.'])
    + b('Dónde se registra cada venta', ['<b>Bodas y eventos:</b> en Velada, con tu nombre en “Prepara” y la cotización en Confirmada.', '<b>Si no pasó por Velada:</b> en el CRM, marcada Ganada y con el monto real. Sin monto real no cuenta.',
      '<b>Recorridos privados, pedidas de mano y eventos pequeños:</b> en “Registrar una venta”, con la fecha en que el cliente confirmó.', '<b>Restaurante:</b> cuenta por ahora, pero queda marcado “Por revisar” y Eric puede quitarlo.', '<b>Vino y club:</b> van en “Registrar una venta de vino”. Suman al bono, no a las ventas.'])
    + b(`Ventas, ${P.ventas} puntos`, [`${pesos(M.ventas)} en el mes dan los ${P.ventas} puntos. Vender más suma más, hasta ${(P.ventas * M.tope) / 100} puntos con ${pesos((M.ventas * M.tope) / 100)}.`, `Con menos de ${pesos(M.piso)} no hay puntos de ventas.`, `El mínimo del mes es ${pesos(M.minimo)}. Por debajo se abre una revisión.`])
    + b(`Prospectos y cotizaciones, ${P.cotizaciones} puntos`, [`La meta es contactar ${M.prospectos} prospectos nuevos y mandar ${M.cotizaciones} cotizaciones. Cada una vale la mitad.`, 'Un prospecto cuenta el mes en que lo contactas por primera vez. Varias versiones de la misma propuesta cuentan como una.'])
    + b(`Visitas de campo, ${P.visitas} puntos`, [`La meta es ${M.visitas} al mes.`, '<b>Son para conseguir clientes.</b> Es una reunión en persona con alguien que puede comprar un evento o que puede mandarnos clientes.',
      `<b>Aliados que cuentan:</b> ${D.clases.visita.aliado.slice(0, -1).map((x) => x.toLowerCase()).join(', ')}.`, `<b>Posibles clientes:</b> ${D.clases.visita.cliente.map((x) => x.toLowerCase()).join(', ')}.`,
      '<b>No cuenta coordinar un evento ya vendido:</b> juntas con el DJ, la música, el florista, el montaje o los novios de una boda que ya cerraste. Eso es parte de atender esa venta.', 'Lo que decide es para qué fue. El florista de una boda tuya no cuenta. Un florista nuevo que puede recomendarnos sí.',
      'Una llamada, un correo o un WhatsApp no es visita.', 'Lleva fecha, con quién hablaste, qué salió y cuál es el siguiente paso.', 'Si es un posible cliente, dalo de alta también en el CRM para darle seguimiento.', 'Quedan “Por revisar” un segundo encuentro en el mismo lugar ese mes, un aliado que no está en la lista y un cliente que ya compró.'])
    + b(`Tiempo de respuesta, ${P.respuesta} puntos`, ['Toda consulta se contesta en menos de 24 horas desde que te llega.', 'Los correos se marcan solos. Las llamadas y los WhatsApp los marcas tú en el CRM.'])
    + b(`Reporte y CRM al día, ${P.reporte} puntos`, [`La mitad es mover algo en el CRM ${M.porSemana} días de cada semana.`, 'La otra mitad es entregar el reporte a más tardar el último día hábil del mes. Tarde vale la mitad.'])
    + b(`Conducta y marca, ${P.conducta} puntos`, ['Toda propuesta se aprueba antes de mandarla al cliente.', 'Eric confirma este punto al cerrar el mes.', 'Cada incidencia en un evento resta 10 puntos, hasta 20.'])
    + b('Bono de vino, 5 puntos', [`Se gana con ${pesos(M.vino)} o más en el mes, en botellas e inscripciones al club, sin IVA.`])
    + b('Niveles', ['<b>96 o más:</b> Sobresaliente.', '<b>80 a 95:</b> Progresando.', '<b>64 a 79:</b> En desarrollo, con plan de mejora a 60 días.', '<b>Menos de 64:</b> Por debajo del estándar, con revisión formal.'])
    + b('Comisión', [...T.map((t, i) => (i === 0 ? `Hasta ${pesos(t.hasta)} vendidos en el mes: sin comisión.` : t.hasta ? `Hasta ${pesos(t.hasta)}: ${t.pct} %.` : `Más de ${pesos(T[i - 1].hasta)}: ${t.pct} %.`)), 'El porcentaje se aplica a todo lo vendido en el mes, y se paga cuando el cliente liquida el 100 %.'])
    + '</div>';
}
const HOJAS = {
  visita: () => ['Registrar una visita', `<fieldset><legend>Para qué fue</legend><div class="op una">${[['aliado', 'Conocer a alguien que puede mandar clientes'], ['cliente', 'Ver a un posible cliente'], ['evento', 'Coordinar un evento ya vendido']].map(([v, t]) => `<label><input type="radio" name="para" value="${v}"${v === 'aliado' ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset><div class="tipos"></div><div class="partes resto">`
    + campo('quien', 'Qué lugar, negocio o persona visitaste', '<input id="quien" name="quien" maxlength="120" autocomplete="off" required>') + campo('contacto', 'Con quién hablaste', '<input id="contacto" name="contacto" maxlength="120" autocomplete="off" required>') + campo('telefono', 'Su teléfono o correo (opcional)', '<input id="telefono" name="telefono" maxlength="120" autocomplete="off">')
    + campo('fecha', 'Cuándo', `<input id="fecha" name="fecha" type="date" value="${D.hoy}" max="${D.hoy}" required>`) + campo('nota-v', 'Qué salió de la visita', '<textarea id="nota-v" name="nota" rows="3" maxlength="600" required></textarea>') + campo('siguiente', 'Siguiente paso', '<input id="siguiente" name="siguiente" maxlength="300" autocomplete="off" required>', 'Por ejemplo: mandarle tarifas el lunes.')
    + campo('foto', 'Foto o tarjeta (opcional)', '<input id="foto" name="foto" type="file" accept="image/*">') + '</div>', 'Guardar visita'],
  vino: () => ['Registrar una venta de vino', campo('quien', 'A quién le vendiste', '<input id="quien" name="quien" maxlength="120" autocomplete="off" required>')
    + `<fieldset><legend>Qué vendiste</legend><div class="op">${D.clases.vino.map((x, i) => `<label><input type="radio" name="clase" value="${x}"${i ? '' : ' checked'}><span>${x}</span></label>`).join('')}</div></fieldset>`
    + campo('monto', 'Monto sin IVA', '<input id="monto" name="monto" inputmode="numeric" autocomplete="off" required>') + campo('fecha', 'Cuándo', `<input id="fecha" name="fecha" type="date" value="${D.hoy}" max="${D.hoy}" required>`), 'Guardar venta'],
  nada: () => ['Registrar una venta', '<fieldset><legend>Esta venta es de</legend><div class="op"><label><input type="radio" name="cual" value="nueva" checked><span>Un evento nuevo</span></label><label><input type="radio" name="cual" value="tengo"><span>Evento que ya tengo</span></label></div></fieldset><div class="partes"></div>', 'Guardar venta'],
  venta: () => ['Agregar una venta que falta', campo('cliente', 'Cliente o evento', '<input id="cliente" name="cliente" maxlength="120" autocomplete="off" required>') + campo('monto', 'Monto sin IVA ni propina', '<input id="monto" name="monto" inputmode="numeric" autocomplete="off" required>'), 'Agregar venta'],
  entregar: () => [`${D.entregado ? 'Reporte de' : 'Entregar'} ${MES[Number(D.mes.slice(5)) - 1]}`, `<p>Llevas <b>${p1(D.total)} puntos</b>. Revisa que tus visitas, tus ventas de vino y el CRM estén completos.</p><p>Lo que registres después todavía cuenta, hasta que Eric apruebe el mes.</p>` + campo('obstaculos', 'Qué te está frenando y qué necesitas de Eric (opcional)', `<textarea id="obstaculos" name="obstaculos" rows="3" maxlength="1000">${esc(D.obstaculos)}</textarea>`) + campo('plan', 'Qué vas a hacer el próximo mes (opcional)', `<textarea id="plan" name="plan" rows="3" maxlength="1000">${esc(D.plan)}</textarea>`), D.entregado ? 'Guardar' : 'Entregar mi reporte'],
};
function hoja(cual, dato) {
  const [t, html, boton] = HOJAS[cual](dato), h = $('#hoja');
  h.innerHTML = `<form data-cual="${cual}" novalidate><div class="cab"><h2 id="hoja-t">${t}</h2><button type="button" class="x" aria-label="Cerrar" data-cierra>${CERRAR}</button></div>${html}<div class="pie"><p class="error" role="alert"></p><button class="btn lleno">${boton}</button></div></form>`;
  h.showModal();
}
const motivos = (x = {}) => `<fieldset><legend>Por qué se canceló</legend><div class="op">${D.motivos.map((t) => `<label><input type="radio" name="motivo" value="${esc(t)}"${x.motivo === t ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>` + campo('nota-c', 'Qué pasó (opcional)', `<textarea id="nota-c" name="nota" rows="3" maxlength="600">${esc(x.nota)}</textarea>`);
HOJAS.motivo = (x) => ['Por qué se canceló', `<p><b>${esc(x.cliente)}</b>, ${pesos(x.monto)}. Cancelado el ${corto(x.fecha)}.</p><input type="hidden" name="ref" value="${esc(x.ref)}">${motivos(x)}`, 'Guardar motivo'];
/** An event that fell through. The ones in Velada or the CRM are cancelled there; Pulso notices and asks why. */
async function hojaCancelar() {
  let tratos = []; try { tratos = (await pedir('/tratos')).tratos; } catch (e) { return avisar(e.message); }
  HOJAS.cancelar = () => ['Se canceló un evento', tratos.length ? campo('ref', 'Cuál', `<select id="ref" name="ref">${tratos.map((t) => `<option value="${esc(t.ref)}">${esc(t.cliente)}${t.fecha ? `, ${mesTxt(t.fecha.slice(0, 7))}` : ''}</option>`).join('')}</select>`) + '<div class="partes"></div>' : '<p class="nota ambar">Todavía no hay eventos registrados.</p>', 'Guardar cancelación'];
  hoja('cancelar'); const f = $('#hoja form'), s = $('#ref', f), b = $('.pie .btn', f); if (!s) { b.hidden = true; return; }
  const arma = () => { const t = tratos.find((x) => x.ref === s.value); b.hidden = !!t.donde; $('.error', f).textContent = '';
    $('.partes', f).innerHTML = t.donde ? `<p class="nota ambar">${t.donde === 'Velada' ? '<b>Este se cancela en Velada.</b> Cámbialo a Cancelada, para que nadie lo prepare.' : '<b>Este se cancela en el CRM.</b> Márcalo Perdida en su ficha.'} Luego vuelve aquí: Pulso te va a pedir el motivo en Ventas.</p>` : campo('fecha', 'Cuándo se canceló', `<input id="fecha" name="fecha" type="date" value="${D.hoy}" max="${D.hoy}">`, 'Si solo cambió de fecha, no lo registres: la venta sigue contando.') + motivos(); };
  s.addEventListener('change', arma); arma();
}
/** A visit is outreach. Coordinating an event already sold has nowhere to go, like a payment; what he wrote stays if he switches. */
function hojaVisita() {
  hoja('visita'); const f = $('#hoja form'), c = $('.tipos', f), b = $('.pie .btn', f), resto = $('.resto', f);
  const arma = (para) => { b.hidden = resto.hidden = para === 'evento'; $('.error', f).textContent = '';
    c.innerHTML = para === 'evento' ? '<p class="nota ambar"><b>Esto no es visita de campo.</b> Ver al DJ, al florista o a los novios de un evento que ya cerraste es parte de atender esa venta.</p>' : `<fieldset><legend>${para === 'aliado' ? 'Qué es' : 'Quién es'}</legend><div class="op">${D.clases.visita[para].map((x) => `<label><input type="radio" name="clase" value="${x}"><span>${x}</span></label>`).join('')}</div></fieldset>`; };
  f.addEventListener('change', (e) => { if (e.target.name === 'para') arma(e.target.value); }); arma('aliado');
}
/** One deal, one sale: new or already on file. A payment on one that is on file has nowhere to go. */
async function hojaVenta() {
  let tratos = []; try { tratos = (await pedir('/tratos')).tratos; } catch (e) { return avisar(e.message); }
  const r = (n, v, t, on) => `<label><input type="radio" name="${n}" value="${v}"${on ? ' checked' : ''}><span>${t}</span></label>`, monto = campo('monto', 'Monto sin IVA ni propina', '<input id="monto" name="monto" inputmode="numeric" autocomplete="off">'), fecha = (t) => campo('fecha', t, `<input id="fecha" name="fecha" type="date" value="${D.hoy}" max="${D.hoy}">`, 'La venta cuenta en ese mes.');
  const partes = {
    nueva: () => campo('quien', 'Cliente, nombre completo', '<input id="quien" name="quien" maxlength="120" autocomplete="off">') + '<div id="otro-caja" class="nota ambar" hidden><label class="marca-si"><input type="checkbox" name="otro" value="1"> Sí, es otro cliente</label></div>'
      + `<fieldset><legend>Qué vendiste</legend><div class="op">${D.clases.venta.map((x, i) => r('clase', x, x, !i)).join('')}</div><small>Las bodas y los eventos grandes van en Velada. Restaurante cuenta por ahora y Eric lo revisa.</small></fieldset>` + monto + fecha('Cuándo la confirmó el cliente'),
    tengo: (que) => campo('trato', 'Cuál', `<select id="trato" name="trato">${tratos.map((t) => `<option value="${esc(t.ref)}">${esc(t.cliente)}${t.fecha ? `, ${mesTxt(t.fecha.slice(0, 7))}` : ''}</option>`).join('')}</select>`)
      + `<fieldset><legend>Qué es</legend><div class="op">${r('que', 'pago', 'Un pago', que === 'pago')}${r('que', 'extra', 'Algo nuevo que agregó', que === 'extra')}</div></fieldset>`
      + (que === 'extra' ? campo('nota', 'Qué agregó', '<input id="nota-x" name="nota" maxlength="200" autocomplete="off">').replace('for="nota"', 'for="nota-x"') + monto + fecha('Cuándo lo confirmó') : '<p class="nota ambar"><b>Los pagos no se registran.</b> Este evento ya contó completo el mes en que se vendió.</p>'),
  };
  hoja('nada'); const h = $('#hoja'), f = $('form', h), c = $('.partes', f), b = $('.pie .btn', f); f.dataset.cual = 'chica';
  const arma = (cual, que = 'pago') => { c.innerHTML = cual === 'tengo' && !tratos.length ? '<p class="nota ambar">Todavía no hay eventos registrados.</p>' : partes[cual](que); b.hidden = cual === 'tengo' && (que === 'pago' || !tratos.length); $('.error', f).textContent = ''; };
  f.addEventListener('change', (e) => { const t = e.target; if (t.name === 'cual') arma(t.value); else if (t.name === 'que') { const ref = $('#trato', f).value; arma('tengo', t.value); $('#trato', f).value = ref; $(`input[name=que][value=${t.value}]`, f).focus(); } });
  f.addEventListener('input', (e) => { if (e.target.id === 'quien') { const o = $('#otro-caja', f); o.hidden = true; $('input', o).checked = false; $('.error', f).textContent = ''; } });
  arma('nueva');
}
/** The photo, made small on the phone before it travels. */
async function achicar(f) {
  const i = await createImageBitmap(f).catch(() => { throw new Error('No se pudo leer la foto. Prueba con otra.'); }), k = Math.min(1, 1200 / Math.max(i.width, i.height)), c = document.createElement('canvas');
  c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
  for (const q of [0.75, 0.55, 0.35]) { const s = c.toDataURL('image/jpeg', q).split(',')[1]; if (s.length < 690_000) return s; }
  throw new Error('La foto es muy grande. Prueba con otra.');
}
document.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target, b = $('.pie .btn', f), err = $('.error', f), v = Object.fromEntries(new FormData(f)), cual = f.dataset.cual; err.textContent = ''; b.disabled = true;
  try {
    let r, dicho;
    if (cual === 'chica') { r = await pedir('/registro', { ...v, tipo: 'venta', trato: v.cual === 'tengo' ? v.trato : '', otro: !!v.otro }); dicho = 'Venta guardada.'; }
    else if (cual === 'visita' || cual === 'vino') { const foto = v.foto && v.foto.size ? await achicar(v.foto) : ''; r = await pedir('/registro', { ...v, foto, tipo: cual }); dicho = cual === 'visita' ? `Visita guardada. Son ${r.hechos.visitas} de ${r.metas.visitas}.` : `Venta guardada. Son ${pesos(r.hechos.vino)} de vino en el mes.`; }
    else if (cual === 'venta') { r = await pedir('/venta', { ...v, m: D.mes }); dicho = 'Venta agregada.'; }
    else if (cual === 'cancelar' || cual === 'motivo') { r = await pedir('/cancelar', { ...v, m: D.mes }); dicho = cual === 'motivo' ? 'Motivo guardado.' : 'Cancelación guardada.'; }
    else { const ya = D.entregado; r = await pedir('/entregar', { ...v, m: D.mes }); dicho = ya ? 'Cambios guardados.' : 'Reporte entregado.'; }
    D = r; $('#hoja').close(); pintar(); avisar(dicho);
  } catch (x) { err.textContent = x.message;
    // a name that looks like another client's: he says it is someone else, and Eric sees it marked
    const o = $('#otro-caja', f); if (o && x.datos && x.datos.cerca) { o.hidden = false; $('input', o).focus(); } } finally { b.disabled = false; }
});
document.addEventListener('change', (e) => { const t = e.target; if (t.name === 'conducta' && t.closest('.visto')) S.conducta = t.value === '1'; else if (t.name === 'incidencias') S.incidencias = Number(t.value); else return;
  const foco = `input[name="${t.name}"][value="${t.value}"]`; pintar(); $(foco)?.focus(); });
document.addEventListener('input', (e) => { if (e.target.id === 'nota') S.nota = e.target.value; });
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) { if (e.target.id === 'hoja') e.target.close(); return; } const x = b.dataset;
  if ('cierra' in x) return $('#hoja').close();
  if ('otra' in x) return abrir(location.hash.slice(1));
  if (x.mes) return abrir(x.mes, true);
  if ('historial' in x) return abrir('historial', true);
  if (x.hist) { S.hist = S.hist === x.hist ? '' : x.hist; pintarHistorial(); return $(`[data-hist="${x.hist}"]`)?.focus(); }
  if (x.linea || x.mostrar) { b.disabled = true; try { H = await pedir(x.linea ? '/historial/linea' : '/historial/mostrar', x.linea ? { id: Number(x.linea), cuenta: x.cuenta } : { si: x.mostrar === '1' }); pintarHistorial(); avisar(x.linea ? 'Guardado.' : x.mostrar === '1' ? 'Luis ya lo puede ver.' : 'Ya no lo ve.'); } catch (err) { b.disabled = false; avisar(err.message); } return; }
  if (x.kpi) { S.abre = S.abre === x.kpi ? '' : x.kpi; pintar(); return $(`[data-kpi="${x.kpi}"]`)?.focus(); }
  if ('reglas' in x) { $('#hoja').innerHTML = reglas(); $('#hoja').showModal(); $('#hoja').scrollTop = 0; return; }
  if (x.hoja === 'visita') return hojaVisita();
  if (x.hoja === 'chica') return hojaVenta();
  if (x.hoja === 'cancelar') return hojaCancelar();
  if (x.hoja) return hoja(x.hoja);
  if (x.motivo) return hoja('motivo', D.detalle.cancelaciones.find((c) => c.id === Number(x.motivo)));
  const va = async (ruta, cuerpo, dicho) => { b.disabled = true; try { D = await pedir(ruta, cuerpo); pintar(); if (dicho) avisar(dicho); } catch (err) { b.disabled = false; avisar(err.message); } };
  if (x.quitar) { if (b.dataset.seguro) return va('/registro/quitar', { id: Number(x.quitar) }, 'Quitado.'); b.dataset.seguro = '1'; b.textContent = '¿Quitar? Toca otra vez'; return; }
  if (x.venta) return va('/venta/cuenta', { m: D.mes, ref: x.venta, si: x.si === '1' });
  if (x.perdona) return va('/cancelar/perdonar', { m: D.mes, id: Number(x.perdona), si: x.si === '1' }, x.si === '1' ? 'Ya no resta.' : 'Vuelve a restar.');
  if (x.descancela) { if (x.seguro) return va('/cancelar/quitar', { m: D.mes, id: Number(x.descancela) }, 'La venta vuelve a contar.'); b.dataset.seguro = '1'; b.textContent = '¿Sigue en pie? Toca otra vez'; return; }
  if (x.foto) { try { const { foto } = await pedir(`/foto?id=${x.foto}`); $('#hoja').innerHTML = `<div class="cab"><h2 id="hoja-t">Foto de la visita</h2><button type="button" class="x" aria-label="Cerrar" data-cierra>${CERRAR}</button></div><img alt="Foto de la visita" src="data:image/jpeg;base64,${foto}">`; $('#hoja').showModal(); } catch (err) { avisar(err.message); } return; }
  if ('aprobar' in x) return va('/aprobar', { m: D.mes, conducta: S.conducta, incidencias: S.incidencias, nota: S.nota }, 'Mes aprobado.');
  if ('reabrir' in x) return va('/reabrir', { m: D.mes }, 'Mes reabierto.');
});
addEventListener('popstate', () => abrir(location.hash.slice(1)));
abrir(location.hash.slice(1));
