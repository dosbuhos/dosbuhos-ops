// Reseñas in the hybrid. Two pages: "Qué dicen" (the report) and "Todas" (one list with the tabs Todas, Por responder
// and Respondidas, and the review with its suggested reply on the right). Built from the period's facts (RS in
// ./datos.mjs: the app's /api/resenas through adaptarResenas, or the made-up reviews of ../resenas-muestra.mjs, which
// are what the approved frames show). Reviewers and staff in the sample are made up.
import { C, IC, IC2, T, esc, css, cssZf, enLinea, lin, hoja, vistasNav, heroe, marcha, banda, elegir, grafica, pilas, tabs, chips, panel, pagina } from './mz.mjs';
import { css as cssRM } from './reservas-m.mjs';
import { marcos as RTEL } from '../u/r-tel.mjs';
import { TEMA, barraTel, navTel } from '../u/base.mjs';
import { RS as R } from './datos.mjs';
import { gancho } from './dia.mjs';

const est = (n, cls = 'z-est') => `<span class="${cls}" role="img" aria-label="${n} de 5 estrellas">${'★'.repeat(n)}<span class="${cls}-v">${'★'.repeat(5 - n)}</span></span>`;
const cuantas = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
// the period in words: [the period, the band's title, the period before it, the same short]
const PER = { 90: ['estos 90 días', 'Últimos 90 días', 'los 90 días anteriores', 'los 90 anteriores'], 365: ['estos 12 meses', 'Últimos 12 meses', 'los 12 meses anteriores', 'los 12 anteriores'], todo: ['total', 'Todas las reseñas', '', ''] }[R.rango] || [];
const enPeriodo = R.rango === 'todo' ? 'en total' : `en ${PER[0]}`;
const K = R.conteos, porResp = R.resenas.filter((x) => x.st === 'falta'), resp = R.resenas.filter((x) => x.st !== 'falta');
const PESTANA = R.pestana || 'Todas', S = R.sel;
const signo = (x) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(2)}`;
const pctResp = R.respPct !== undefined ? R.respPct : R.n ? Math.round((K.resp / R.n) * 100) : null, PR_TOTAL = R.porRespTotal ?? K.porResp;
const anioAria = R.anio ? `en ${R.anio}` : 'en los últimos 12 meses';

const VISTAS = ['Qué dicen', ['Todas', PR_TOTAL]];
const TOP = { nota: R.leido, nueva: false };
const buscar = `<div class="z-bus" role="search">${IC.lupa(17)}<span>Buscar en las reseñas</span></div>`;
const cifras = [
  [R.rango === 'todo' ? 'En total' : `En ${PER[0]}`, R.prom == null ? '–' : R.prom.toFixed(2), `en ${cuantas(R.n, 'reseña', 'reseñas')}`],
  ...(R.antes != null && R.prom != null ? [[`Contra ${PER[2]}`, signo(R.prom - R.antes), `antes ${R.antes.toFixed(2)}`]] : []),
  ['Con respuesta', pctResp == null ? '–' : `${pctResp}%`, PR_TOTAL ? `${PR_TOTAL} por responder` : 'ninguna pendiente'],
  ...(R.porMil != null ? [['Por cada mil comensales', R.porMil, 'reseñas']] : []),
];
const cab = (vista) => banda({ nav: vistasNav(VISTAS, vista, buscar), icono: IC.estrella(18), linea: 'Reseñas de Google. TripAdvisor y OpenTable se suman después.', titulo: PER[1], tituloExtra: elegir('Elegir otro periodo: 90 días, 12 meses o todo'), b2: `
    <div class="izq">
      ${heroe(R.google == null ? '–' : R.google.toFixed(1), 'estrellas en Google', `Con ${R.total ?? 0} calificaciones. Es el número que ve quien nos busca.`)}
      ${marcha(cifras)}
    </div>
    ${grafica('Reseñas por mes y su promedio', [[`background: ${C.papel}`, '4 y 5 estrellas'], ['background: rgba(241,236,223,.42)', '1 a 3 estrellas']],
    pilas({ h: 200, pie2: true, datos: R.meses.map(([eje, p, a, b], i) => ({ eje, eje2: p, a, b, hoy: i === R.meses.length - 1 })), aria: `Reseñas por mes ${anioAria}, las de 4 y 5 estrellas y las de 1 a 3, con el promedio de cada mes` }))}` });

// ---------- Todas ----------
const estado = (x) => (x.st === 'falta' ? `<div class="c-e e-mal">${IC.equis(16)}Por responder</div><div class="c-s">${x.d}</div>` : x.st === 'ignorar' ? `<div class="c-e e-gris">${IC.palomita(16)}No requiere</div><div class="c-s">${x.d}</div>` : `<div class="c-e e-gris">${IC.palomita(16)}Respondida</div><div class="c-s">${x.d}</div>`);
const fila = (x, u) => { const sel = S && x.id === S.id;
  return `<div class="l-f hb-f${u ? ' l-u' : ''}${x.st !== 'falta' ? ' hecha' : ''}${sel ? ' hb-sel' : ''}" role="listitem"${gancho('id', x.id)}${sel ? ' aria-current="true"' : ''}>
<div class="l-c e0"><div class="z-fecha cif tab"${x.st !== 'falta' ? ` style="color: ${C.muted}"` : ''}>${x.dia}</div><div class="c-s">${x.hace}</div></div>
<div class="l-c e1">${est(x.e)}</div>
<div class="l-c e2"><div class="c-n"${x.solo ? ` style="font-weight: 500; color: ${C.muted}"` : ''}>${esc(x.nombre)}</div>${x.quien ? `<div class="c-s">${x.quien}</div>` : ''}</div>
<div class="l-c e3">${x.texto ? `<div class="z-q">${esc(x.texto)}</div><div>${x.tags.map(([t, m]) => `<span class="z-tag${m ? ' z-tag-m' : ''}">${t}</span>`).join('')}</div>` : `<div class="z-q" style="color: ${C.muted}">Sin comentario.</div>`}</div>
<div class="l-c e4"><div class="z-due">${x.nombra ? esc(x.nombra) : `<span style="color: ${C.muted}; font-weight: 400">–</span>`}</div></div>
<div class="l-c e5">${estado(x)}</div>
<div class="l-c e6"><div class="hb-ir${sel ? ' hb-ir-on' : ''}">${IC.der(18)}</div></div>
</div>`; };
const filas = (xs) => xs.map((x, i) => fila(x, i === xs.length - 1)).join('\n');
const s = (e, v) => `<div class="fi-s"><span class="eti">${e}</span>${v}</div>`;
// the respondidas the Todas tab lists before "Ver las N respondidas"; the Respondidas tab lists them all
const VISTAS_RESP = PESTANA === 'Respondidas' ? resp : resp.slice(0, 20);
const notaPor = `${cuantas(K.porResp, 'reseña', 'reseñas')}${K.porRespBajas ? `, ${K.porRespBajas === 1 ? 'una' : K.porRespBajas} de ${K.porRespPeor}` : ''}`;
const chipDe = (st, t = 14) => (st === 'falta' ? `<span class="chip c-mal">${IC2.equis(t)}Por responder</span>` : st === 'ignorar' ? `<span class="chip c-gr">${IC2.palomita(t)}No requiere respuesta</span>` : `<span class="chip c-gr">${IC2.palomita(t)}Respondida</span>`);
const bt = (pc, extra = '') => `bt${pc ? ' bt-d' : ''} bt-x${extra}`;
// the review open on the right: its words, what was read in it, and the reply (or the one Google already has)
export const tarjetaResena = ({ pc = true } = {}) => (!S ? '' : `<div class="fi">
  <div class="fi-cab"><span class="fi-cu"><span class="fig fi-hora">${S.dia}</span><span class="sm mut">${S.hace}, en ${S.fuente}</span></span>${chipDe(S.st)}</div>
  <div style="margin-top: -6px">${est(S.e, 'zf-est')}</div>
  <h2 class="dsp fi-nom">${esc(S.nombre)}</h2>${S.meta.length ? `
  <div class="fi-meta">${S.meta.map((m) => `<span>${m}</span>`).join('')}</div>` : ''}${S.alerta ? `
  <div class="fi-ur"><span class="fi-ur-i">${IC2.alerta(18)}</span><p>${S.alerta}</p></div>` : ''}
  ${S.texto ? `<p class="zf-q">“${esc(S.texto)}”</p>` : `<p class="zf-q" style="font-style: normal; color: ${C.muted}">Solo calificó, sin comentario.</p>`}${S.tags.length ? `
  <div class="zf-tags">${S.tags.map(([t, m]) => `<span class="zf-tag ${m ? 'zf-tag-m' : 'zf-tag-b'}">${esc(t)}</span>`).join('')}</div>` : ''}
  ${S.st === 'falta' ? `<div style="display: flex; flex-direction: column; gap: 8px">
    <div class="zf-fila"><span class="eti">${S.texto ? 'Respuesta sugerida' : 'Respuesta'}</span><span class="sm mut">Se guarda sola</span></div>
    <div class="zf-area">${esc(S.borrador || '')}</div>
    <div class="fila-bt"><button class="${bt(pc, ' bt-p')}" type="button">${R.conectado ? 'Publicar en Google' : `${IC2.externo(pc ? 16 : 17)}Copiar y abrir Google`}</button></div>
    <div class="fila-bt"><button class="${bt(pc)}" type="button">Ya la respondí</button><button class="${bt(pc)}" type="button">${S.borrador ? 'Otra versión' : 'Escribir con Claude'}</button></div>
  </div>
  <p class="sm mut" style="margin-top: -8px">${!S.borrador ? (S.texto ? 'Claude todavía no escribe una respuesta; pídesela o escríbela aquí.' : 'Solo calificó: basta un gracias corto. Escríbelo aquí o pídeselo a Claude.') : R.conectado ? 'La escribió Claude con nuestra voz; revísala antes de publicarla.' : `La escribió Claude con nuestra voz; cámbiala antes de copiarla.${R.exactas ? ' Gerencia la puede publicar desde aquí.' : ' Cuando Google abra el acceso se publica desde aquí.'}`}</p>` : S.respuesta ? `<div style="display: flex; flex-direction: column; gap: 8px">
    <div class="zf-fila"><span class="eti">Nuestra respuesta</span><span class="sm mut">${S.respondio || ''}</span></div>
    <p class="sec" style="white-space: pre-line">${esc(S.respuesta)}</p>
  </div>` : `<p class="sm mut">${S.st === 'ignorar' ? `Se marcó sin respuesta${S.respondio ? `: ${S.respondio}` : ''}.` : `Marcada como respondida${S.respondio ? `: ${S.respondio}` : ''}.`}</p>`}${S.notas.length ? `
  <div>
    ${S.notas.map(([e, v]) => s(e, `<span class="fi-v">${v}</span>`)).join('\n    ')}
  </div>` : ''}
  ${S.st === 'falta' ? `<a class="enl" href="#ignorar" style="align-self: flex-start; display: inline-flex; align-items: center; min-height: ${pc ? 32 : 44}px">No requiere respuesta</a>` : S.st === 'ignorar' || !S.respuesta ? `<a class="enl" href="#pendiente" style="align-self: flex-start; display: inline-flex; align-items: center; min-height: ${pc ? 32 : 44}px">Volver a por responder</a>` : ''}
</div>`);
const vacioLista = R.n || porResp.length ? '' : `<p style="padding: 16px 0; color: ${C.muted}">No hay reseñas ${enPeriodo}.</p>`;
const cuerpoLista = `<main class="cuerpo" style="padding-bottom: 48px">
<div class="dos" style="gap: 32px 36px">
  <section class="libro" aria-label="Reseñas">
    <div class="libro-c">
      <h2 class="h2 bodoni bodoni-t libro-t hb-tit">${R.rango === 'todo' ? 'Todas las reseñas' : `Reseñas de ${PER[0]}`}</h2>
      ${tabs([['Todas', K.todas], ['Por responder', K.porResp], ['Respondidas', K.resp]], PESTANA)}
    </div>
      ${chips(R.filtros.map(([n, v]) => ['', n, v]), 'Filtrar las reseñas')}
    <div class="caja"><div class="lista" role="list" style="min-width: 860px">
      <div class="l-cab hb-f" aria-hidden="true">${['Fecha', 'Estrellas', 'Quién', 'Qué dice', 'Nombra a', 'Respuesta', ''].map((t, k) => `<div class="l-c e${k}">${t}</div>`).join('')}</div>${PESTANA !== 'Respondidas' ? (porResp.length ? `
      <h3 class="grupo" style="padding-top: 16px">Por responder<span class="grupo-n">${notaPor}</span></h3>
${filas(porResp)}` : `
      <h3 class="grupo" style="padding-top: 16px">Por responder<span class="grupo-n">Todas tienen respuesta</span></h3>`) : ''}${PESTANA !== 'Por responder' && VISTAS_RESP.length ? `
      <h3 class="grupo"${PESTANA === 'Respondidas' ? ' style="padding-top: 16px"' : ''}>Respondidas<span class="grupo-n">${K.resp} ${enPeriodo}</span></h3>
${filas(VISTAS_RESP)}` : ''}
    </div></div>${vacioLista}${PESTANA === 'Todas' && VISTAS_RESP.length < K.resp ? `
    <div class="z-mas"><a class="enl" href="#todas">Ver las ${K.resp} respondidas</a></div>` : ''}${R.soloCalif ? `
    <div class="pie-l">
      <div class="pie-f"><span class="c-oi">${IC.estrella(17)}</span><span>${R.soloCalif} de las ${R.n} reseñas solo traen calificación; a esas les basta un gracias corto.</span></div>
    </div>` : ''}
  </section>

  ${S ? panel(`Reseña de ${esc(S.nombre)}`, [['Reseña']], lin(tarjetaResena())) : panel('Reseña', [['Reseña']], lin('<div class="fi"><p class="mod-p">Elige una reseña de la lista para verla aquí.</p></div>'))}
</div>
</main>`;

// ---------- Qué dicen ----------
const maxDe = (xs) => Math.max(1, ...xs);
const DIST_MAX = maxDe(R.dist.map((x) => x[1])), altas = R.dist.filter(([e]) => e >= 4).reduce((a, [, n]) => a + n, 0), enDist = R.dist.reduce((a, [, n]) => a + n, 0);
const bajasN = R.dist.filter(([e]) => e <= 3).reduce((a, [, n]) => a + n, 0);
const listaY = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);
const bajasDice = R.notas.dist || (bajasN && (R.bajasTemas || []).length ? (bajasN === 1 ? `La única baja habla de ${listaY(R.bajasTemas)}.` : `Las ${bajasN} bajas hablan de ${listaY(R.bajasTemas)}.`) : '');
const dist = `<div>${R.dist.map(([e, n], i) => `<div class="zf-bar"${i ? '' : ' style="border-top: 0"'}><span class="zf-bar-e" style="width: 96px">${est(e, 'zf-est')}</span><span class="zf-bar-t"><span class="zf-bar-b" style="width: ${((n / DIST_MAX) * 100).toFixed(1)}%; background: ${e >= 4 ? T.dato : T.d[2]}"></span></span><span class="zf-bar-v tab" style="width: 34px">${n}</span></div>`).join('')}</div>
<p class="sm mut">${enDist ? `${altas} de ${enDist} son de 4 o 5 estrellas.${bajasDice ? ` ${bajasDice}` : ''}` : `No hay reseñas ${enPeriodo}.`}</p>`;
// a theme as a sentence names it: "el vino", "la espera"
const ART = { Vino: 'el vino', Servicio: 'el servicio', 'El lugar': 'el lugar', Comida: 'la comida', 'Visita y cata': 'la visita', Ambiente: 'el ambiente', Precio: 'el precio', 'Reservas y organización': 'la organización', 'Tiempos de espera': 'la espera', Eventos: 'los eventos', Instalaciones: 'las instalaciones' };
const May = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const temasDice = R.notas.temas || (() => { const bien = R.temas.filter(([, p, n]) => n === 0 && p >= 3).slice(0, 3).map(([t]) => ART[t] || t.toLowerCase()), mal = R.temas.filter(([, p, n]) => p === 0 && n >= 1).map(([t]) => ART[t] || t.toLowerCase());
  const plural = (xs) => xs.length > 1 || /^(los|las) /.test(xs[0]);
  return [bien.length ? `${May(listaY(bien))} no ${plural(bien) ? 'tienen' : 'tiene'} una sola mención en contra.` : '', mal.length ? (plural(mal) ? `${May(listaY(mal))} solo salen mal.` : `${May(mal[0])} es lo único que solo sale mal.`) : ''].filter(Boolean).join(' '); })();
const TEMA_MAX = maxDe(R.temas.flatMap(([, p, n]) => [p, n]));
const temas = R.temas.length ? `<div>${R.temas.map(([t, p, n], i) => `<div class="zf-div"${i ? '' : ' style="border-top: 0"'}><span class="zf-div-e${n >= p ? ' neg' : ''}">${t}</span><span class="zf-div-t"><span class="zf-div-n"><span class="zf-bar-b" style="width: ${((n / TEMA_MAX) * 100).toFixed(1)}%; background: ${C.ladrillo}"></span></span><span class="zf-div-0"></span><span class="zf-div-p"><span class="zf-bar-b" style="width: ${((p / TEMA_MAX) * 100).toFixed(1)}%; background: ${T.dato}"></span></span></span><span class="zf-div-v tab"><span class="neg">${Math.round((p / (p + n)) * 100)}%</span> <span class="sm mut">de ${p + n}</span></span></div>`).join('')}</div>
<div class="ley"><span class="ley-i"><span class="sw" style="background: ${C.ladrillo}"></span>En contra</span><span class="ley-i"><span class="sw" style="background: ${T.dato}"></span>A favor</span><span class="ley-i">A la derecha, cuántas menciones fueron a favor</span></div>` : `<p class="mod-p">Ninguna reseña ${enPeriodo} habla de un tema en particular.</p>`;
const equipo = R.equipo.length ? `<div class="desl"><table class="t" style="min-width: 560px">
  <thead><tr><th style="width: 36%">Quién</th><th class="n" style="width: 16%">Menciones</th><th class="n" style="width: 16%">A favor</th><th class="n" style="width: 16%">En contra</th><th class="n u" style="width: 16%">Estrellas</th></tr></thead>
  <tbody>${R.equipo.map(([n, r, m, f, c, e]) => `<tr><th><span class="neg">${esc(n)}</span><span class="sm mut" style="display: block">${r || 'No está en la lista del equipo'}</span></th><td class="n tab neg">${m}</td><td class="n tab">${f}</td><td class="n tab${c ? ' t-mal neg' : ' mut'}">${c}</td><td class="n tab u">${e}</td></tr>`).join('')}</tbody>
</table></div>
<p class="sm mut">${R.nombran} de ${R.n} reseñas nombran a alguien. Si aparece un nombre que no está en la lista del equipo, se puede agregar.</p>` : `<p class="mod-p">Ninguna reseña ${enPeriodo} nombra a alguien del equipo.</p>`;
const cita = (t, q, e, contra, i) => `<div class="zf-cita"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><span class="zf-fila"><span class="neg${contra ? ' t-mal' : ''}">${t}</span>${est(e, 'zf-est')}</span><span class="sec">“${esc(q)}”</span></div>`;
const citas = R.citas.length ? `<div>${R.citas.map(([t, q, e, c], i) => cita(t, q, e, c, i)).join('')}</div>` : `<p class="mod-p">Aún no hay citas ${enPeriodo}.</p>`;
const barras = (xs, nada) => { if (!xs.length) return `<p class="mod-p">${nada}</p>`; const m = maxDe(xs.map((x) => x[1])); return `<div>${xs.map(([n, v], i) => `<div class="zf-bar"${i ? '' : ' style="border-top: 0"'}><span class="zf-bar-e" style="width: 44%">${esc(n)}</span><span class="zf-bar-t"><span class="zf-bar-b" style="width: ${((v / m) * 100).toFixed(1)}%; background: ${T.dato}"></span></span><span class="zf-bar-v tab" style="width: 28px">${v}</span></div>`).join('')}</div>`; };
const comensales = R.comensales.length ? `<table class="t">
  <thead><tr><th style="width: 34%">Mes</th><th class="n" style="width: 20%">Reseñas</th><th class="n" style="width: 24%">Comensales</th><th class="n u" style="width: 22%">Por cada mil</th></tr></thead>
  <tbody>${R.comensales.map(([m, r, c, p]) => `<tr><th>${m}</th><td class="n tab">${r}</td><td class="n tab">${c}</td><td class="n tab neg u">${p}</td></tr>`).join('')}</tbody>
</table>
<p class="sm mut">Si baja, hay que pedirlas más en la mesa.</p>` : '<p class="mod-p">Todavía no hay comensales que comparar.</p>';
const origenDe = R.origen.xs.length ? `<p class="mod-p">Según lo que cuentan ${R.origen.n} de las ${R.n}.</p>${barras(R.origen.xs)}` : barras([], `Ninguna reseña ${enPeriodo} dice de dónde viene.`);
const celebran = R.ocasiones.length || R.grupos.length ? `${barras(R.ocasiones, 'Ninguna dice qué celebraba.')}<div style="border-top: 1px solid ${T.raya}; padding-top: 12px">${barras(R.grupos, 'Ninguna dice con quién vino.')}</div>` : barras([], `Ninguna reseña ${enPeriodo} dice qué celebraba ni con quién vino.`);
const PIE_DICEN = `Claude lee cada reseña: los temas con su tono, a quién nombra y de dónde viene el huésped, solo cuando la reseña lo dice.${R.conectado || R.exactas ? '' : ' Las fechas de Google son aproximadas hasta que se conecte el perfil.'}`;
const cuerpoDicen = `<div class="z-hoja">
${hoja([
  [['4 1 320px', 'Calificaciones', dist], ['8 1 640px', 'Lo que hacemos bien y lo que no', `${temasDice ? `<p class="mod-p">${temasDice}</p>` : ''}${temas}`]],
  [['8 1 640px', 'El equipo en las reseñas', equipo], ['4 1 320px', 'En sus palabras', citas]],
  [['1 1 320px', 'De dónde vienen', origenDe], ['1 1 320px', 'Qué celebran y con quién', celebran], ['1 1 320px', 'Reseñas y comensales', comensales]],
])}
<p class="z-pie">${PIE_DICEN}</p>
</div>`;

// ---------- phone ----------
const B = TEMA.beige, FR = RTEL.hoy(B, { w: 390 }), cssTelF = FR.css + cssZf(B), linT = (h) => enLinea(h, cssTelF);
const VT = ['Qué dicen', 'Todas'];
const carta = (x, ultima) => `<div class="cd" role="listitem"${ultima ? ' style="border-bottom: 0"' : ''}>
  <a class="cd-a" href="#resena"${gancho('id', x.id)} aria-label="${esc(`${x.nombre}, ${x.e} ${x.e === 1 ? 'estrella' : 'estrellas'}`)}">
    <span class="cd-1"><span class="cd-h"><span class="fig cd-hora">${x.dia}</span><span class="sm mut">${x.hace}</span></span>${x.st === 'falta' ? `<span class="chip c-mal">${IC2.equis(14)}Por responder</span>` : x.st === 'ignorar' ? `<span class="chip c-gr">${IC2.palomita(14)}No requiere</span>` : `<span class="chip c-gr">${IC2.palomita(14)}Respondida</span>`}</span>
    <span>${est(x.e, 'zf-est')}</span>
    <span class="tit"${x.solo ? ` style="font-weight: 500; color: ${B.tinta3}"` : ''}>${esc(x.nombre)}</span>
    ${x.texto ? `<span class="sec">${esc(x.texto)}</span>` : ''}
    ${x.quien || x.nombra ? `<span class="cd-meta">${x.quien ? `<span>${x.quien}</span>` : ''}${x.nombra ? `<span>Nombra a ${esc(x.nombra)}</span>` : ''}</span>` : ''}
  </a>${x.tags.length ? `\n  <div class="zf-tags">${x.tags.map(([t, m]) => `<span class="zf-tag${m ? ' zf-tag-m' : ''}">${t}</span>`).join('')}</div>` : ''}
</div>`;
const cartas = (xs) => `<div role="list">\n${xs.map((x, i) => carta(x, i === xs.length - 1)).join('\n')}\n</div>`;
const MES_C = R.meses.map(([e, , a, b], i) => ({ eje: e.slice(0, 1).toUpperCase(), a, b, hoy: i === R.meses.length - 1 }));
const bandaTel = `<section class="m-banda" aria-label="Cómo van las reseñas">
  <div>
    <div class="m-clima">${IC.estrella(17)}<span>Reseñas de Google.</span></div>
    <div class="m-titulo"><h1 class="m-titulo-t bodoni">${PER[1]}</h1><button class="m-titulo-b" type="button" aria-label="Elegir otro periodo: 90 días, 12 meses o todo">${IC.abajo(22)}</button></div>
  </div>
  <div class="m-heroe">
    <div class="m-heroe-n cif">${R.google == null ? '–' : R.google.toFixed(1)}</div>
    <div><div class="m-heroe-t">estrellas en Google</div><p class="m-heroe-s">Con ${R.total ?? 0} calificaciones.</p></div>
  </div>
  <div>
    <div class="m-fila"><span>${R.rango === 'todo' ? 'En total' : `En ${PER[0]}`}</span><span class="m-fila-v cif tab">${R.prom == null ? '–' : R.prom.toFixed(2)} <span class="m-fila-u">en ${cuantas(R.n, 'reseña', 'reseñas')}</span></span></div>${R.antes != null && R.prom != null ? `
    <div class="m-fila"><span>Contra ${PER[3]}</span><span class="m-fila-v cif tab">${signo(R.prom - R.antes)} <span class="m-fila-u">antes ${R.antes.toFixed(2)}</span></span></div>` : ''}
    <div class="m-fila" style="padding-bottom: 0"><span>Con respuesta</span><span class="m-fila-v cif tab">${pctResp == null ? '–' : `${pctResp}%`} <span class="m-fila-u">${PR_TOTAL ? `${PR_TOTAL} por responder` : 'ninguna pendiente'}</span></span></div>
  </div>
  <div>
    <div class="m-sub">Reseñas por mes, ${R.anio || 'últimos 12 meses'}</div>
    ${pilas({ w: 358, h: 140, datos: MES_C, ancho0: 16, aria: `Reseñas por mes ${anioAria}` })}
    <div class="ley" style="margin-top: 8px"><span class="ley-i"><span class="sw" style="background: ${C.papel}"></span>4 y 5 estrellas</span><span class="ley-i"><span class="sw" style="background: rgba(241,236,223,.42)"></span>1 a 3 estrellas</span></div>
  </div>
</section>`;
const PT = { Todas: '#todas', 'Por responder': '#porresponder', Respondidas: '#respondidas' };
// three counts of three figures do not fit 360 px with the tabs' usual gap
const pestJunta = `${K.todas}${K.porResp}${K.resp}`.length >= 7;
const pest = `<nav class="pest p-pest" aria-label="Respuesta"${pestJunta ? ' style="gap: 14px"' : ''}>${[['Todas', K.todas], ['Por responder', K.porResp], ['Respondidas', K.resp]].map(([t, n]) => `<a class="pest-a${t === PESTANA ? ' pest-on' : ''}" href="${PT[t]}"${t === PESTANA ? ' aria-current="true"' : ''}>${t}<span class="pest-n tab">${n}</span></a>`).join('')}</nav>`;
const respTel = PESTANA === 'Respondidas' ? resp : resp.slice(0, 3);
const cuerpoTel = `<div class="pg tel"><main>
  <section class="p-lista" aria-label="Reseñas">
    <div style="padding: 18px 16px 0"><h2 class="dsp" style="font-size: 24px; line-height: 1.15">${R.rango === 'todo' ? 'Todas las reseñas' : `Reseñas de ${PER[0]}`}</h2></div>
    ${pest}
    <div class="p-herr"><div class="fila-bt"><button class="bt" type="button" style="padding: 0; width: 44px" aria-label="Buscar en las reseñas">${IC2.lupa(19)}</button><button class="bt" type="button">${IC2.filtro(18)}Filtrar</button></div></div>${PESTANA !== 'Respondidas' ? (porResp.length ? `
    <div class="gh"><h2 class="gh-t">Por responder<span class="gh-n tab">${notaPor}</span></h2></div>
    ${cartas(porResp)}` : `
    <div class="gh"><h2 class="gh-t">Por responder<span class="gh-n tab">Todas tienen respuesta</span></h2></div>`) : ''}${PESTANA !== 'Por responder' && respTel.length ? `
    <div class="gh"${PESTANA === 'Respondidas' ? '' : ` style="border-top: 1px solid ${B.raya}"`}><h2 class="gh-t">Respondidas<span class="gh-n tab">${K.resp} ${enPeriodo}</span></h2></div>
    ${cartas(respTel)}` : ''}${PESTANA === 'Todas' && K.resp > respTel.length ? `
    <div style="padding: 0 16px; border-top: 1px solid ${B.raya}"><button class="br-pl" type="button" aria-expanded="false"><span class="br-plt">Ver las otras ${K.resp - respTel.length} respondidas</span><span class="br-plc">${IC2.abajo(16)}</span></button></div>` : ''}
    <div class="pie" style="border-top: 1px solid ${B.raya}">${R.soloCalif ? `<span>${R.soloCalif} de las ${R.n} solo traen calificación; les basta un gracias corto.</span>` : ''}<span>${R.leido}.</span></div>
  </section>
</main></div>`;
const fichaTel = `<div class="pg tel">
<div class="fondo" aria-hidden="true">${barraTel(B, VT, 'Todas', 'Qué ver')}<div class="p-cab" style="background: ${B.banda}; color: ${B.bandaT}"><div><div class="dsp p-tit">${PER[1]}</div><p class="sm p-clima" style="color: ${B.bandaT2}">${IC2.estrella(16)}<span>Reseñas de Google.</span></p></div></div><span class="velo"></span></div>
<section class="hj" role="dialog" aria-label="Reseña de ${esc(S ? S.nombre : '')}">
  <span class="asa"></span>
  <div class="hj-x"><button class="ib" type="button" aria-label="Cerrar">${IC2.equis(20)}</button></div>
  ${tarjetaResena({ pc: false })}
</section>
</div>`;
// Qué dicen on the phone. No frame was drawn for it: the computer's report in one column, with rows where the computer
// has tables (a phone never scrolls sideways). Only classes of the phone list's own styles, so the unified stylesheet
// needs no new set.
const P_TXT = 'font-size: 16px; line-height: 1.45';
const fila2 = (izq, der, sub, i) => `<div class="zf-cita"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><span class="zf-fila"><span class="neg">${izq}</span><span class="tab neg">${der}</span></span><span class="sec">${sub}</span></div>`;
const secT = (t, h, primera = false) => `<section aria-label="${esc(t)}" style="display: flex; flex-direction: column; gap: 12px; padding: 22px 16px${primera ? '' : `; border-top: 1px solid ${B.raya}`}">
    <h2 class="tit">${t}</h2>
    ${h}
  </section>`;
const pTel = (h) => h.replace(/<p class="mod-p">/g, `<p style="${P_TXT}">`);
const dicenTel = `<div class="pg tel">
<main>
  ${secT('Calificaciones', dist, true)}
  ${secT('Lo que hacemos bien y lo que no', pTel(`${temasDice ? `<p class="mod-p">${temasDice}</p>` : ''}${temas}`))}
  ${secT('El equipo en las reseñas', R.equipo.length ? `<div>${R.equipo.map(([n, r, m, f, c, e], i) => fila2(esc(n), `${e} ★`, `${r || 'No está en la lista del equipo'}. ${cuantas(m, 'mención', 'menciones')}${c ? `, ${c} en contra` : ''}.`, i)).join('')}</div>
    <p class="sm mut">${R.nombran} de ${R.n} reseñas nombran a alguien.</p>` : `<p style="${P_TXT}">Ninguna reseña ${enPeriodo} nombra a alguien del equipo.</p>`)}
  ${secT('En sus palabras', pTel(citas))}
  ${secT('De dónde vienen', pTel(origenDe))}
  ${secT('Qué celebran y con quién', pTel(celebran))}
  ${secT('Reseñas y comensales', R.comensales.length ? `<div>${R.comensales.map(([m, r, c, p], i) => fila2(m, `${p} por mil`, `${cuantas(r, 'reseña', 'reseñas')}, ${c} comensales.`, i)).join('')}</div>
    <p class="sm mut">Si baja, hay que pedirlas más en la mesa.</p>` : `<p style="${P_TXT}">Todavía no hay comensales que comparar.</p>`)}
  <p class="sm mut" style="padding: 0 16px 24px">${PIE_DICEN}</p>
</main>
</div>`;

const pag = (vista, cuerpo) => pagina('resenas', TOP, cab(vista), cuerpo);
export const paginas = {
  'Hibrido-resenas': { css, html: pag('Todas', cuerpoLista), meta: { archivo: 'Hibrido-resenas', titulo: 'Reseñas, híbrido: todas', w: 1440, pagina: true } },
  'Hibrido-resenas-dicen': { css, html: pag('Qué dicen', cuerpoDicen), meta: { archivo: 'Hibrido-resenas-dicen', titulo: 'Reseñas, híbrido: qué dicen', w: 1440, pagina: true } },
  'Hibrido-tel-resenas': { css: cssRM, html: `<div class="pg movil">
${linT(barraTel(B, VT, 'Todas', 'Qué ver'))}
${bandaTel}
${linT(cuerpoTel)}
${linT(navTel('resenas'))}
</div>`, meta: { archivo: 'Hibrido-tel-resenas', titulo: 'Reseñas en teléfono, híbrido', w: 390 } },
  'Hibrido-tel-resena': { css: cssRM, html: `<div class="pg movil">${linT(fichaTel)}</div>`, meta: { archivo: 'Hibrido-tel-resena', titulo: 'Reseñas en teléfono, híbrido: la reseña', w: 390 } },
};
// pages of the app that no frame was drawn for (not among the references): defined after the frames, so the unified
// stylesheet numbers the kit's sets of styles as before
export const sinMarco = {
  'Hibrido-tel-resenas-dicen': `<div class="pg movil">
${linT(barraTel(B, VT, 'Qué dicen', 'Qué ver'))}
${bandaTel}
${linT(dicenTel)}
${linT(navTel('resenas'))}
</div>`,
};
