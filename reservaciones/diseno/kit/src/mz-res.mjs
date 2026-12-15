// Reseñas in the hybrid. Two pages instead of three: "Qué dicen" (the report) and "Por responder" (one list with the tabs
// Por responder, Respondidas and Todas, and the review with its suggested reply on the right). Reviewers and staff named
// here are made up.
import { C, IC, IC2, T, esc, css, cssZf, enLinea, lin, hoja, vistasNav, heroe, marcha, banda, elegir, grafica, pilas, tabs, chips, panel, pagina } from './mz.mjs';
import { css as cssRM } from './reservas-m.mjs';
import { marcos as RTEL } from '../u/r-tel.mjs';
import { TEMA, barraTel, navTel } from '../u/base.mjs';

const R = { google: 4.6, total: 517, n: 36, prom: 4.67, antes: 4.58, resp: 33, porResp: 3, porMil: 13 };
const est = (n, cls = 'z-est') => `<span class="${cls}" role="img" aria-label="${n} de 5 estrellas">${'★'.repeat(n)}<span class="${cls}-v">${'★'.repeat(5 - n)}</span></span>`;
// [day, how long ago, stars, name, who they are, text, tags [name, against?], staff named, reply state, reply detail]
const R0 = [
  ['Mié 16', 'hace 3 días', 2, 'Patricia Lozano', 'De Querétaro, en familia', 'Fuimos seis a comer el domingo. El lugar es precioso, pero esperamos casi una hora los platos fuertes y dos llegaron fríos.', [['Tiempos de espera', 1], ['Comida', 1], ['El lugar', 0]], 'Julián', 'falta', 'hace 3 días'],
  ['Vie 18', 'ayer', 5, 'Andrew Miller', 'De Estados Unidos, aniversario', 'We celebrated our anniversary here. The tour with Rebeca was the highlight of our trip and the Tempranillo was outstanding.', [['Visita y cata', 0], ['Vino', 0]], 'Rebeca', 'falta', 'ayer'],
  ['Vie 18', 'ayer', 5, 'Solo calificación', '', '', [], '', 'falta', 'ayer'],
  ['Jue 17', 'hace 2 días', 5, 'Gabriela Núñez', 'De la Ciudad de México, con amigos', 'La degustación de cuatro vinos vale cada peso. Tomás explica sin pretensiones y el rosado nos encantó.', [['Visita y cata', 0], ['Vino', 0], ['Precio', 0]], 'Tomás', 'ok', 'Diana, jueves 17'],
  ['Mié 16', 'hace 3 días', 5, 'Roberto Aguilar', 'En pareja', 'Atardecer entre los viñedos, buena comida y un servicio muy atento. Volveremos.', [['El lugar', 0], ['Servicio', 0]], '', 'ok', 'Diana, miércoles 16'],
  ['Dom 13', 'hace 6 días', 4, 'Laura Benítez', 'De Guadalajara, cumpleaños', 'Muy rico todo y el pastel de cumpleaños fue un detalle. Le quito una estrella porque nos cambiaron de mesa al llegar.', [['Comida', 0], ['Reservas y organización', 1]], 'Paty', 'ok', 'Diana, domingo 13'],
  ['Sáb 12', 'hace 1 semana', 5, 'James Whitfield', 'De Canadá', 'Best organic wines we tried in Guanajuato. Staff spoke great English.', [['Vino', 0], ['Servicio', 0]], '', 'ok', 'Diana, sábado 12'],
  ['Jue 10', 'hace 1 semana', 5, 'Solo calificación', '', '', [], '', 'ok', 'Diana, jueves 10'],
  ['5 dic', 'hace 2 semanas', 3, 'Ernesto Cárdenas', 'En familia', 'El vino excelente, pero los precios de la carta nos parecieron altos para las porciones.', [['Vino', 0], ['Precio', 1]], '', 'ok', 'Diana, 6 de diciembre'],
  ['28 nov', 'hace 3 semanas', 5, 'Mónica Ruelas', 'De Querétaro, con amigos', 'El picnic entre las vides es una experiencia que recomiendo a todos. Julián estuvo al pendiente toda la tarde.', [['El lugar', 0], ['Servicio', 0]], 'Julián', 'ok', 'Diana, 29 de noviembre'],
];
const resenas = R0.map(([dia, hace, e, nombre, quien, texto, tags, nombra, st, d]) => ({ dia, hace, e, nombre, quien, texto, tags, nombra, st, d, solo: nombre === 'Solo calificación' }));
const porResp = resenas.filter((x) => x.st === 'falta'), resp = resenas.filter((x) => x.st === 'ok');
const QUIEN = 'Patricia Lozano';
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], M_A = [8, 10, 13, 11, 10, 7, 12, 13, 10, 12, 13, 8], M_B = [1, 1, 1, 1, 0, 1, 1, 2, 1, 1, 1, 1], M_P = ['4.6', '4.5', '4.7', '4.6', '4.8', '4.4', '4.6', '4.5', '4.6', '4.7', '4.7', '4.6'];

const VISTAS = ['Qué dicen', ['Todas', R.porResp]];
const TOP = { nota: 'Google, leído hace 40 min', nueva: false };
const buscar = `<div class="z-bus" role="search">${IC.lupa(17)}<span>Buscar en las reseñas</span></div>`;
const cab = (vista) => banda({ nav: vistasNav(VISTAS, vista, buscar), icono: IC.estrella(18), linea: 'Reseñas de Google. TripAdvisor y OpenTable se suman después.', titulo: 'Últimos 90 días', tituloExtra: elegir('Elegir otro periodo: 90 días, 12 meses o todo'), b2: `
    <div class="izq">
      ${heroe(R.google.toFixed(1), 'estrellas en Google', `Con ${R.total} calificaciones. Es el número que ve quien nos busca.`)}
      ${marcha([['En estos 90 días', R.prom.toFixed(2), `en ${R.n} reseñas`], ['Contra los 90 días anteriores', `+${(R.prom - R.antes).toFixed(2)}`, `antes ${R.antes.toFixed(2)}`], ['Con respuesta', `${Math.round((R.resp / R.n) * 100)}%`, `${R.porResp} por responder`], ['Por cada mil comensales', R.porMil, 'reseñas']])}
    </div>
    ${grafica('Reseñas por mes y su promedio', [[`background: ${C.papel}`, '4 y 5 estrellas'], ['background: rgba(241,236,223,.42)', '1 a 3 estrellas']],
    pilas({ h: 200, pie2: true, datos: MES.map((e, i) => ({ eje: e, eje2: M_P[i], a: M_A[i], b: M_B[i], hoy: i === 11 })), aria: 'Reseñas por mes en 2026, las de 4 y 5 estrellas y las de 1 a 3, con el promedio de cada mes' }))}` });

// ---------- Por responder ----------
const estado = (x) => (x.st === 'falta' ? `<div class="c-e e-mal">${IC.equis(16)}Por responder</div><div class="c-s">${x.d}</div>` : `<div class="c-e e-gris">${IC.palomita(16)}Respondida</div><div class="c-s">${x.d}</div>`);
const fila = (x, u) => { const sel = x.nombre === QUIEN;
  return `<div class="l-f hb-f${u ? ' l-u' : ''}${x.st === 'ok' ? ' hecha' : ''}${sel ? ' hb-sel' : ''}" role="listitem"${sel ? ' aria-current="true"' : ''}>
<div class="l-c e0"><div class="z-fecha cif tab"${x.st === 'ok' ? ` style="color: ${C.muted}"` : ''}>${x.dia}</div><div class="c-s">${x.hace}</div></div>
<div class="l-c e1">${est(x.e)}</div>
<div class="l-c e2"><div class="c-n"${x.solo ? ` style="font-weight: 500; color: ${C.muted}"` : ''}>${esc(x.nombre)}</div>${x.quien ? `<div class="c-s">${x.quien}</div>` : ''}</div>
<div class="l-c e3">${x.texto ? `<div class="z-q">${esc(x.texto)}</div><div>${x.tags.map(([t, m]) => `<span class="z-tag${m ? ' z-tag-m' : ''}">${t}</span>`).join('')}</div>` : `<div class="z-q" style="color: ${C.muted}">Sin comentario.</div>`}</div>
<div class="l-c e4"><div class="z-due">${x.nombra || `<span style="color: ${C.muted}; font-weight: 400">–</span>`}</div></div>
<div class="l-c e5">${estado(x)}</div>
<div class="l-c e6"><div class="hb-ir${sel ? ' hb-ir-on' : ''}">${IC.der(18)}</div></div>
</div>`; };
const filas = (xs) => xs.map((x, i) => fila(x, i === xs.length - 1)).join('\n');
const s = (e, v) => `<div class="fi-s"><span class="eti">${e}</span>${v}</div>`;
const BORRADOR = 'Patricia, gracias por decírnoslo y una disculpa por la espera del domingo: tuvimos la terraza llena y la cocina no salió a tiempo; los platos no debieron llegar fríos. Ya lo revisamos con el equipo. Nos gustaría recibirlos de nuevo y que la comida esté a la altura del lugar; escríbanos a reservas y lo vemos directamente.';
export const tarjetaResena = ({ pc = true } = {}) => `<div class="fi">
  <div class="fi-cab"><span class="fi-cu"><span class="fig fi-hora">Mié 16</span><span class="sm mut">hace 3 días, en Google</span></span><span class="chip c-mal">${IC2.equis(14)}Por responder</span></div>
  <div style="margin-top: -6px">${est(2, 'zf-est')}</div>
  <h2 class="dsp fi-nom">Patricia Lozano</h2>
  <div class="fi-meta"><span>De Querétaro</span><span>En familia</span><span><span class="fig gr">6</span> personas</span></div>
  <div class="fi-ur"><span class="fi-ur-i">${IC2.alerta(18)}</span><p>Dos estrellas y 3 días sin respuesta. <b>Contéstala hoy.</b></p></div>
  <p class="zf-q">“Fuimos seis a comer el domingo. El lugar es precioso, pero esperamos casi una hora los platos fuertes y dos llegaron fríos. Julián, nuestro mesero, hizo lo que pudo y fue muy amable.”</p>
  <div class="zf-tags"><span class="zf-tag zf-tag-m">Tiempos de espera</span><span class="zf-tag zf-tag-m">Comida</span><span class="zf-tag zf-tag-b">El lugar</span><span class="zf-tag zf-tag-b">Julián, mesero</span></div>
  <div style="display: flex; flex-direction: column; gap: 8px">
    <div class="zf-fila"><span class="eti">Respuesta sugerida</span><span class="sm mut">Se guarda sola</span></div>
    <div class="zf-area">${BORRADOR}</div>
    <div class="fila-bt"><button class="bt${pc ? ' bt-d' : ''} bt-x bt-p" type="button">${IC2.externo(pc ? 16 : 17)}Copiar y abrir Google</button></div>
    <div class="fila-bt"><button class="bt${pc ? ' bt-d' : ''} bt-x" type="button">Ya la respondí</button><button class="bt${pc ? ' bt-d' : ''} bt-x" type="button">Otra versión</button></div>
  </div>
  <p class="sm mut" style="margin-top: -8px">La escribió Claude con nuestra voz; cámbiala antes de copiarla. Cuando Google abra el acceso se publica desde aquí.</p>
  <div>
    ${s('Qué pasó ese día', '<span class="fi-v">Domingo 13: 76 comensales, el día más lleno de la semana.</span>')}
    ${s('Otras veces que se dijo', '<span class="fi-v">Tiempos de espera: 4 reseñas en contra en 90 días, las 4 en sábado o domingo.</span>')}
  </div>
  <a class="enl" href="#ignorar" style="align-self: flex-start; display: inline-flex; align-items: center; min-height: ${pc ? 32 : 44}px">No requiere respuesta</a>
</div>`;
const cuerpoLista = `<main class="cuerpo" style="padding-bottom: 48px">
<div class="dos" style="gap: 32px 36px">
  <section class="libro" aria-label="Reseñas">
    <div class="libro-c">
      <h2 class="h2 bodoni bodoni-t libro-t hb-tit">Reseñas de estos 90 días</h2>
      ${tabs([['Todas', R.n], ['Por responder', R.porResp], ['Respondidas', R.resp]], 'Todas')}
    </div>
      ${chips([['', '5 estrellas', 30], ['', '4 estrellas', 3], ['', '3 o menos', 3], ['', 'Con comentario', 15], ['', 'Nombran a alguien', 11]], 'Filtrar las reseñas')}
    <div class="caja"><div class="lista" role="list" style="min-width: 860px">
      <div class="l-cab hb-f" aria-hidden="true">${['Fecha', 'Estrellas', 'Quién', 'Qué dice', 'Nombra a', 'Respuesta', ''].map((t, k) => `<div class="l-c e${k}">${t}</div>`).join('')}</div>
      <h3 class="grupo" style="padding-top: 16px">Por responder<span class="grupo-n">${R.porResp} reseñas, una de 2 estrellas</span></h3>
${filas(porResp)}
      <h3 class="grupo">Respondidas<span class="grupo-n">${R.resp} en estos 90 días</span></h3>
${filas(resp)}
    </div></div>
    <div class="z-mas"><a class="enl" href="#todas">Ver las ${R.resp} respondidas</a></div>
    <div class="pie-l">
      <div class="pie-f"><span class="c-oi">${IC.estrella(17)}</span><span>21 de las ${R.n} reseñas solo traen calificación; a esas les basta un gracias corto.</span></div>
    </div>
  </section>

  ${panel(`Reseña de ${QUIEN}`, [['Reseña']], lin(tarjetaResena()))}
</div>
</main>`;

// ---------- Qué dicen ----------
const DIST = [[5, 30], [4, 3], [3, 1], [2, 1], [1, 1]];
const dist = `<div>${DIST.map(([e, n], i) => `<div class="zf-bar"${i ? '' : ' style="border-top: 0"'}><span class="zf-bar-e" style="width: 96px">${est(e, 'zf-est')}</span><span class="zf-bar-t"><span class="zf-bar-b" style="width: ${((n / 30) * 100).toFixed(1)}%; background: ${e >= 4 ? T.dato : T.d[2]}"></span></span><span class="zf-bar-v tab" style="width: 34px">${n}</span></div>`).join('')}</div>
<p class="sm mut">33 de 36 son de 4 o 5 estrellas. Las 3 bajas hablan de espera, platos fríos y precios.</p>`;
const TEMAS = [['Vino', 18, 0], ['Servicio', 16, 2], ['El lugar', 15, 0], ['Comida', 13, 3], ['Visita y cata', 11, 1], ['Ambiente', 9, 0], ['Precio', 3, 2], ['Reservas y organización', 1, 2], ['Tiempos de espera', 0, 4]];
const temas = `<div>${TEMAS.map(([t, p, n], i) => `<div class="zf-div"${i ? '' : ' style="border-top: 0"'}><span class="zf-div-e${n >= p ? ' neg' : ''}">${t}</span><span class="zf-div-t"><span class="zf-div-n"><span class="zf-bar-b" style="width: ${((n / 18) * 100).toFixed(1)}%; background: ${C.ladrillo}"></span></span><span class="zf-div-0"></span><span class="zf-div-p"><span class="zf-bar-b" style="width: ${((p / 18) * 100).toFixed(1)}%; background: ${T.dato}"></span></span></span><span class="zf-div-v tab"><span class="neg">${Math.round((p / (p + n)) * 100)}%</span> <span class="sm mut">de ${p + n}</span></span></div>`).join('')}</div>
<div class="ley"><span class="ley-i"><span class="sw" style="background: ${C.ladrillo}"></span>En contra</span><span class="ley-i"><span class="sw" style="background: ${T.dato}"></span>A favor</span><span class="ley-i">A la derecha, cuántas menciones fueron a favor</span></div>`;
const EQUIPO = [['Julián', 'Mesero', 6, 6, 0, '4.9'], ['Rebeca', 'Guía de visitas', 5, 5, 0, '5.0'], ['Tomás', 'Sommelier', 3, 3, 0, '4.8'], ['Paty', 'Anfitriona', 2, 1, 1, '3.5']];
const equipo = `<div class="desl"><table class="t" style="min-width: 560px">
  <thead><tr><th style="width: 36%">Quién</th><th class="n" style="width: 16%">Menciones</th><th class="n" style="width: 16%">A favor</th><th class="n" style="width: 16%">En contra</th><th class="n u" style="width: 16%">Estrellas</th></tr></thead>
  <tbody>${EQUIPO.map(([n, r, m, f, c, e]) => `<tr><th><span class="neg">${n}</span><span class="sm mut" style="display: block">${r}</span></th><td class="n tab neg">${m}</td><td class="n tab">${f}</td><td class="n tab${c ? ' t-mal neg' : ' mut'}">${c}</td><td class="n tab u">${e}</td></tr>`).join('')}</tbody>
</table></div>
<p class="sm mut">11 de 36 reseñas nombran a alguien. Si aparece un nombre que no está en la lista del equipo, se puede agregar.</p>`;
const cita = (t, q, e, contra, i) => `<div class="zf-cita"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><span class="zf-fila"><span class="neg${contra ? ' t-mal' : ''}">${t}</span>${est(e, 'zf-est')}</span><span class="sec">“${q}”</span></div>`;
const citas = `<div>${[['Tiempos de espera', 'Esperamos casi una hora los platos fuertes.', 2, 1], ['Precio', 'Los precios de la carta nos parecieron altos para las porciones.', 3, 1], ['Visita y cata', 'The tour was the highlight of our trip.', 5, 0], ['Vino', 'Best organic wines we tried in Guanajuato.', 5, 0]].map(([t, q, e, c], i) => cita(t, q, e, c, i)).join('')}</div>`;
const barras = (xs) => { const m = Math.max(...xs.map((x) => x[1])); return `<div>${xs.map(([n, v], i) => `<div class="zf-bar"${i ? '' : ' style="border-top: 0"'}><span class="zf-bar-e" style="width: 44%">${n}</span><span class="zf-bar-t"><span class="zf-bar-b" style="width: ${((v / m) * 100).toFixed(1)}%; background: ${T.dato}"></span></span><span class="zf-bar-v tab" style="width: 28px">${v}</span></div>`).join('')}</div>`; };
const comensales = `<table class="t">
  <thead><tr><th style="width: 34%">Mes</th><th class="n" style="width: 20%">Reseñas</th><th class="n" style="width: 24%">Comensales</th><th class="n u" style="width: 22%">Por cada mil</th></tr></thead>
  <tbody>${[['Octubre', 13, '1,060', '12.3'], ['Noviembre', 14, '1,120', '12.5'], ['Diciembre, va', 9, '565', '15.9']].map(([m, r, c, p]) => `<tr><th>${m}</th><td class="n tab">${r}</td><td class="n tab">${c}</td><td class="n tab neg u">${p}</td></tr>`).join('')}</tbody>
</table>
<p class="sm mut">Si baja, hay que pedirlas más en la mesa.</p>`;
const cuerpoDicen = `<div class="z-hoja">
${hoja([
  [['4 1 320px', 'Calificaciones', dist], ['8 1 640px', 'Lo que hacemos bien y lo que no', `<p class="mod-p">El vino, el lugar y la visita no tienen una sola mención en contra. La espera es lo único que solo sale mal.</p>${temas}`]],
  [['8 1 640px', 'El equipo en las reseñas', equipo], ['4 1 320px', 'En sus palabras', citas]],
  [['1 1 320px', 'De dónde vienen', `<p class="mod-p">Según lo que cuentan 18 de las 36.</p>${barras([['Ciudad de México', 6], ['Querétaro', 5], ['Estados Unidos', 4], ['Guadalajara', 2], ['Canadá', 1]])}`], ['1 1 320px', 'Qué celebran y con quién', `${barras([['Aniversario', 4], ['Cumpleaños', 3], ['Paseo', 3], ['Boda', 1]])}<div style="border-top: 1px solid ${T.raya}; padding-top: 12px">${barras([['En pareja', 7], ['En familia', 5], ['Con amigos', 4]])}</div>`], ['1 1 320px', 'Reseñas y comensales', comensales]],
])}
<p class="z-pie">Claude lee cada reseña: los temas con su tono, a quién nombra y de dónde viene el huésped, solo cuando la reseña lo dice. Las fechas de Google son aproximadas hasta que se conecte el perfil.</p>
</div>`;

// ---------- phone ----------
const B = TEMA.beige, FR = RTEL.hoy(B, { w: 390 }), cssTelF = FR.css + cssZf(B), linT = (h) => enLinea(h, cssTelF);
const VT = ['Qué dicen', 'Todas'];
const carta = (x, ultima) => `<div class="cd" role="listitem"${ultima ? ' style="border-bottom: 0"' : ''}>
  <a class="cd-a" href="#resena" aria-label="${esc(`${x.nombre}, ${x.e} estrellas`)}">
    <span class="cd-1"><span class="cd-h"><span class="fig cd-hora">${x.dia}</span><span class="sm mut">${x.hace}</span></span>${x.st === 'falta' ? `<span class="chip c-mal">${IC2.equis(14)}Por responder</span>` : `<span class="chip c-gr">${IC2.palomita(14)}Respondida</span>`}</span>
    <span>${est(x.e, 'zf-est')}</span>
    <span class="tit"${x.solo ? ` style="font-weight: 500; color: ${B.tinta3}"` : ''}>${esc(x.nombre)}</span>
    ${x.texto ? `<span class="sec">${esc(x.texto)}</span>` : ''}
    ${x.quien || x.nombra ? `<span class="cd-meta">${x.quien ? `<span>${x.quien}</span>` : ''}${x.nombra ? `<span>Nombra a ${x.nombra}</span>` : ''}</span>` : ''}
  </a>${x.tags.length ? `\n  <div class="zf-tags">${x.tags.map(([t, m]) => `<span class="zf-tag${m ? ' zf-tag-m' : ''}">${t}</span>`).join('')}</div>` : ''}
</div>`;
const cartas = (xs) => `<div role="list">\n${xs.map((x, i) => carta(x, i === xs.length - 1)).join('\n')}\n</div>`;
const MES_C = MES.map((e, i) => ({ eje: e.slice(0, 1).toUpperCase(), a: M_A[i], b: M_B[i], hoy: i === 11 }));
const bandaTel = `<section class="m-banda" aria-label="Cómo van las reseñas">
  <div>
    <div class="m-clima">${IC.estrella(17)}<span>Reseñas de Google.</span></div>
    <div class="m-titulo"><h1 class="m-titulo-t bodoni">Últimos 90 días</h1><button class="m-titulo-b" type="button" aria-label="Elegir otro periodo: 90 días, 12 meses o todo">${IC.abajo(22)}</button></div>
  </div>
  <div class="m-heroe">
    <div class="m-heroe-n cif">${R.google.toFixed(1)}</div>
    <div><div class="m-heroe-t">estrellas en Google</div><p class="m-heroe-s">Con ${R.total} calificaciones.</p></div>
  </div>
  <div>
    <div class="m-fila"><span>En estos 90 días</span><span class="m-fila-v cif tab">${R.prom.toFixed(2)} <span class="m-fila-u">en ${R.n} reseñas</span></span></div>
    <div class="m-fila"><span>Contra los 90 anteriores</span><span class="m-fila-v cif tab">+${(R.prom - R.antes).toFixed(2)} <span class="m-fila-u">antes ${R.antes.toFixed(2)}</span></span></div>
    <div class="m-fila" style="padding-bottom: 0"><span>Con respuesta</span><span class="m-fila-v cif tab">${Math.round((R.resp / R.n) * 100)}% <span class="m-fila-u">${R.porResp} por responder</span></span></div>
  </div>
  <div>
    <div class="m-sub">Reseñas por mes, 2026</div>
    ${pilas({ w: 358, h: 140, datos: MES_C, ancho0: 16, aria: 'Reseñas por mes en 2026' })}
    <div class="ley" style="margin-top: 8px"><span class="ley-i"><span class="sw" style="background: ${C.papel}"></span>4 y 5 estrellas</span><span class="ley-i"><span class="sw" style="background: rgba(241,236,223,.42)"></span>1 a 3 estrellas</span></div>
  </div>
</section>`;
const cuerpoTel = `<div class="pg tel"><main>
  <section class="p-lista" aria-label="Reseñas">
    <div style="padding: 18px 16px 0"><h2 class="dsp" style="font-size: 24px; line-height: 1.15">Reseñas de estos 90 días</h2></div>
    <nav class="pest p-pest" aria-label="Respuesta"><a class="pest-a pest-on" href="#todas" aria-current="true">Todas<span class="pest-n tab">${R.n}</span></a><a class="pest-a" href="#porresponder">Por responder<span class="pest-n tab">${R.porResp}</span></a><a class="pest-a" href="#respondidas">Respondidas<span class="pest-n tab">${R.resp}</span></a></nav>
    <div class="p-herr"><div class="fila-bt"><button class="bt" type="button" style="padding: 0; width: 44px" aria-label="Buscar en las reseñas">${IC2.lupa(19)}</button><button class="bt" type="button">${IC2.filtro(18)}Filtrar</button></div></div>
    <div class="gh"><h2 class="gh-t">Por responder<span class="gh-n tab">${R.porResp} reseñas, una de 2 estrellas</span></h2></div>
    ${cartas(porResp)}
    <div class="gh" style="border-top: 1px solid ${B.raya}"><h2 class="gh-t">Respondidas<span class="gh-n tab">${R.resp} en estos 90 días</span></h2></div>
    ${cartas(resp.slice(0, 3))}
    <div style="padding: 0 16px; border-top: 1px solid ${B.raya}"><button class="br-pl" type="button" aria-expanded="false"><span class="br-plt">Ver las otras 30 respondidas</span><span class="br-plc">${IC2.abajo(16)}</span></button></div>
    <div class="pie" style="border-top: 1px solid ${B.raya}"><span>21 de las ${R.n} solo traen calificación; les basta un gracias corto.</span><span>Google, leído hace 40 min.</span></div>
  </section>
</main></div>`;
const fichaTel = `<div class="pg tel">
<div class="fondo" aria-hidden="true">${barraTel(B, VT, 'Todas', 'Qué ver')}<div class="p-cab" style="background: ${B.banda}; color: ${B.bandaT}"><div><div class="dsp p-tit">Últimos 90 días</div><p class="sm p-clima" style="color: ${B.bandaT2}">${IC2.estrella(16)}<span>Reseñas de Google.</span></p></div></div><span class="velo"></span></div>
<section class="hj" role="dialog" aria-label="Reseña de ${QUIEN}">
  <span class="asa"></span>
  <div class="hj-x"><button class="ib" type="button" aria-label="Cerrar">${IC2.equis(20)}</button></div>
  ${tarjetaResena({ pc: false })}
</section>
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
