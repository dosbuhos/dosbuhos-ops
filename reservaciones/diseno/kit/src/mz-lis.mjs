// The list each person or team opens from a WhatsApp link, without signing in (reservaciones/src/lista-publica.js), in
// the hybrid. Today it shows one stage per screen and a form in every card. Here the whole pipeline is on one screen:
// the stages across the dark header with their money, the list grouped by stage, a strip on each row that shows how far
// it has gone, and the conversation as a card (a sheet on the phone) where the stage is moved. Same sample as Mensajes.
import { C, IC, IC2, T, esc, mil, pesos, css, cssZf, enLinea, lin, vistasNav, heroe, marcha, banda, tabs, panel } from './mz.mjs';
import { css as cssRM } from './reservas-m.mjs';
import { marcos as RTEL } from '../u/r-tel.mjs';
import { TEMA } from '../u/base.mjs';

// [day, time, name, channel, what they want, owner, value, state, step reached (of 4), since, warning?, note, who and when]
const L0 = [
  ['Jue 17', '18:05', 'Lucía Herrera', 'Instagram', 'Boda para 120 personas en octubre de 2027. Pide fechas y precio por persona.', 'Luis Quezada', 420000, 'tarde', 1, '2 días sin respuesta', 0, '', ''],
  ['5 dic', '11:30', 'Paulina Garza', 'Correo', 'Boda de 150 en noviembre de 2027. Quiere venir a conocer el lugar.', 'Luis Quezada', 480000, 'contactado', 2, '9 días sin movimiento', 1, 'Le propuse venir un sábado a conocer; no ha contestado.', 'Luis, 10 dic'],
  ['10 dic', '20:41', 'Jorge Estrada', 'Instagram', 'Pedida de mano con cena privada en el viñedo, en enero.', 'Luis Quezada', 38000, 'contactado', 2, 'desde hace 2 días', 0, 'Le mandé opciones de fecha: 16 o 23 de enero.', 'Luis, jueves 17'],
  ['Dom 13', '08:20', 'Andrea Montaño', 'Correo', 'Cena de aniversario de su empresa para 80, el 13 de febrero.', 'Melanie Harris', 236000, 'propuesta', 3, 'desde hace 4 días', 0, 'Mandé la cotización de 80 personas con menú de tres tiempos.', 'Melanie, hace 4 días'],
  ['9 dic', '10:00', 'Mariana Soto', 'Correo', 'Comida de fin de año para 35 de su oficina.', 'Luis Quezada', 68000, 'ganada', 4, 'jueves 17', 0, 'Confirmó y pagó el anticipo.', 'Luis, jueves 17'],
  ['3 dic', '09:00', 'Despacho Ibarra', 'Correo', 'Posada para 40 personas.', 'Melanie Harris', 92000, 'ganada', 4, 'sábado 12', 0, 'Firmaron y pagaron la mitad.', 'Melanie, sábado 12'],
  ['2 dic', '15:40', 'Óscar Rivas', 'Correo', 'Boda en 2027 para 110 personas.', 'Luis Quezada', 380000, 'perdida', 4, 'domingo 13', 0, 'Eligió otra sede.', 'Luis, domingo 13'],
  ['4 dic', '12:00', 'Grupo Lumen', 'Correo', 'Evento de fin de año para 30.', 'Melanie Harris', 45000, 'perdida', 4, 'viernes 11', 0, 'Sin presupuesto este año.', 'Melanie, viernes 11'],
];
const leads = L0.map(([dia, hora, nombre, canal, quiere, dueno, valor, st, paso, d, av, nota, quien]) => ({ dia, hora, nombre, canal, quiere, dueno, valor, st, paso, d, av, nota, quien, cerrada: paso === 4 }));
const de = (...sts) => leads.filter((x) => sts.includes(x.st)), suma = (xs) => xs.reduce((s, x) => s + x.valor, 0);
const G = { atender: de('tarde'), contacto: de('contactado'), propuesta: de('propuesta'), cerradas: leads.filter((x) => x.cerrada), ganadas: de('ganada'), perdidas: de('perdida') };
const abiertas = leads.filter((x) => !x.cerrada), QUIEN = 'Jorge Estrada';
const ETAPAS = [['Por atender', G.atender.length, mil(suma(G.atender))], ['En contacto', G.contacto.length, mil(suma(G.contacto))], ['Propuesta', G.propuesta.length, mil(suma(G.propuesta))], ['Cerradas', G.cerradas.length, '2 ganadas']];
const ST = { tarde: ['e-mal', 'equis', 'Por atender', 'c-mal'], contactado: ['e-mesa', 'punto', 'Contactado', 'c-pr'], propuesta: ['e-mesa', 'punto', 'Propuesta enviada', 'c-pr'], ganada: ['e-ok', 'palomita', 'Ganada', 'c-ok'], perdida: ['e-gris', 'prohibido', 'Perdida', 'c-gr'] };
const colorDe = (x, X) => (x.st === 'tarde' ? X.mal : x.st === 'ganada' ? X.ok : x.st === 'perdida' ? X.d[2] : X.acento);
/** How far a conversation has gone: four steps (llegó, contactado, propuesta, cerrada), filled up to where it is. */
const tira = (x, X, h = 6) => `<span role="img" aria-label="Paso ${x.paso} de 4" style="display: flex; gap: 3px">${[1, 2, 3, 4].map((i) => `<span style="flex: 1; height: ${h}px; border-radius: 3px; background: ${i <= x.paso ? colorDe(x, X) : X.raya2}"></span>`).join('')}</span>`;

// ---------- styles on the dark header ----------
const cssL = `
.zl-et { display: flex; flex-wrap: wrap; gap: 6px; max-width: 100%; }
.zl-e { flex: 1 1 0; min-width: 0; padding: 8px 8px 9px; border-radius: 11px; border: 1px solid ${C.etiqueta3}; background: transparent; color: ${C.papel}; text-align: left; display: flex; flex-direction: column; gap: 2px; }
.zl-e-t { font-size: 12.5px; color: ${C.tenue}; white-space: nowrap; }
.zl-e-n { font-size: 23px; line-height: 1.05; }
.zl-e-v { font-size: 12.5px; color: ${C.papel}; white-space: nowrap; }
.zl-fu { display: flex; flex-direction: column; }
.zl-fu-f { display: flex; align-items: center; gap: 14px; padding: 10px 0; border-top: 1px solid ${C.etiqueta3}; }
.zl-fu-e { flex: none; width: 104px; font-size: 14.5px; color: ${C.tenue}; }
.zl-fu-t { flex: 1; min-width: 40px; height: 14px; }
.zl-fu-b { display: block; height: 14px; border-radius: 0 3px 3px 0; background: ${C.papel}; }
.zl-fu-v { flex: none; width: 128px; font-size: 14.5px; color: ${C.tenue}; }
.zl-fu-n { font-size: 20px; color: ${C.papel}; margin-right: 6px; }
.zl-yo { display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 12px; border: 1px solid ${C.etiqueta3}; border-radius: 18px; background: transparent; color: ${C.papel}; font-size: 14px; font-weight: 600; white-space: nowrap; }
.n0 { width: 8%; } .n1 { width: 17%; } .n2 { width: 29%; } .n3 { width: 10%; } .n4 { width: 9%; } .n5 { width: 24%; } .n6 { width: 3%; padding-right: 0; }
`;
const etapas = (grande) => `<div class="zl-et" role="group" aria-label="Las etapas, con cuántas hay y cuánto valen">${ETAPAS.map(([t, n, v]) => `<a class="zl-e" href="#${esc(t)}"${grande ? ' style="flex: none; width: 138px"' : ''}><span class="zl-e-t">${t}</span><span class="zl-e-n cif tab">${n}</span><span class="zl-e-v tab">${v}</span></a>`).join('')}</div>`;

// ---------- the conversation: the same card as in Mensajes, opened on one that is already in contact ----------
const paso = (e, v) => `<div class="tl-p"><span class="tl-d${v ? ' tl-si' : ''}"></span><span class="tl-e">${e}</span><span class="tl-v tab">${v || '–'}</span></div>`;
const s = (e, v) => `<div class="fi-s"><span class="eti">${e}</span>${v}</div>`;
const liga = (t, pc) => `<a class="enl sm" href="#"${pc ? '' : ' style="display: inline-flex; align-items: center; min-height: 44px"'}>${t}</a>`;
const tarjeta = ({ pc = true } = {}) => { const b = (i, t, p) => `<button class="bt${pc ? ' bt-d' : ''} bt-x${p ? ' bt-p' : ''}" type="button">${i ? IC2[i](pc ? 16 : 17) : ''}${t}</button>`;
  return `<div class="fi">
  <div class="fi-cab"><span class="fi-cu"><span class="fig fi-hora">10 dic</span><span class="sm mut">20:41, por Instagram</span></span><span class="chip c-pr">${IC2.punto(14)}Contactado</span></div>
  <h2 class="dsp fi-nom">Jorge Estrada</h2>
  <div class="fi-meta"><span class="kd"><span class="kd-s" style="background: ${C.ladrillo}"></span>Eventos</span><span>Pedida de mano</span><span>Enero</span></div>
  <p class="zf-q">Quiere pedirle matrimonio a su novia con una cena privada en el viñedo, en enero. Le sirven el 16 o el 23.</p>
  <div style="display: flex; flex-direction: column; gap: 8px">
    <div class="fila-bt">${b('chat', 'Escribirle por WhatsApp', true)}</div>
    <div class="fila-bt">${b('tel', 'Llamar')}${b('externo', 'Instagram')}</div>
  </div>
  <div>
    ${s('Recorrido', `<div class="tl"><span class="tl-l"></span>${paso('Llegó', '10 dic')}${paso('Contactado', '17 dic')}${paso('Propuesta', '')}${paso('Cerrada', '')}</div><span class="sm mut" style="padding-top: 6px">En contacto desde hace 2 días. Sigue: mandarle la propuesta.</span>`)}
    ${s('Etapa', `<div style="display: flex; flex-direction: column; gap: 8px; padding-top: 4px"><div class="zf-sel"><span>Propuesta enviada</span>${IC2.abajo(16)}</div><div class="zf-in">Unas palabras de en qué quedó</div><div class="fila-bt">${b('', 'Guardar')}</div></div><span class="sm mut" style="padding-top: 4px">Ya trae elegida la etapa que sigue. Ganada, Perdida y las demás están en la lista.</span>`)}
    ${s('Lo que se ha anotado', `<div class="zf-cita" style="border-top: 0; padding: 2px 0 0"><span class="fi-v">“Le mandé opciones de fecha: 16 o 23 de enero.”</span><span class="sm mut">Contactado. Luis Quezada, jueves 17</span></div><div class="zf-cita" style="padding-bottom: 0"><span class="sm mut">Llegó por Instagram y Pulso se la dio a Luis. 10 dic</span></div>`)}
    ${s('Valor', `<div class="zf-fila" style="align-items: center"><span class="fi-v neg tab">${pesos(38000)}</span>${liga('Cambiar', pc)}</div><span class="sm mut">Estimado por Claude: cena privada con montaje.</span>`)}
    ${s('La tiene', `<div class="zf-fila" style="align-items: center"><span class="fi-v neg">Luis Quezada</span>${liga('Pasar a otra persona', pc)}</div>`)}
    ${s('Contacto', '<span class="fi-v tab">+52 442 123 4567<br>@jorge.estrada.mx</span>')}
  </div>
  <a class="enl" href="#conversacion" style="align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; min-height: ${pc ? 32 : 44}px">${IC2.chat(16)}Ver la conversación, 6 mensajes</a>
</div>`; };

// ---------- computer ----------
const estado = (x) => { const [cls, ico, t] = ST[x.st]; return `<div class="c-e ${cls}">${IC[ico](16)}${t}</div><div style="padding: 5px 0 3px; max-width: 150px">${tira(x, T)}</div><div class="c-s${x.av ? ' z-av' : x.st === 'tarde' ? ' z-rj' : ''}">${x.d}</div>`; };
const fila = (x, u) => { const sel = x.nombre === QUIEN;
  return `<div class="l-f hb-f${u ? ' l-u' : ''}${x.cerrada ? ' hecha' : ''}${sel ? ' hb-sel' : ''}" role="listitem"${sel ? ' aria-current="true"' : ''}>
<div class="l-c n0"><div class="z-fecha cif tab"${x.cerrada ? ` style="color: ${C.muted}"` : ''}>${x.dia}</div><div class="c-s tab">${x.hora}</div></div>
<div class="l-c n1"><div class="c-n">${esc(x.nombre)}</div><div class="c-s">${x.canal}</div></div>
<div class="l-c n2"><div class="z-q">${esc(x.quiere)}</div>${x.nota ? `<div class="c-s" style="margin-top: 4px">“${esc(x.nota)}” ${x.quien}</div>` : ''}</div>
<div class="l-c n3"><div class="z-due">${x.dueno.split(' ')[0]}</div></div>
<div class="l-c n4"><div class="z-val tab">${mil(x.valor)}</div></div>
<div class="l-c n5">${estado(x)}</div>
<div class="l-c n6"><div class="hb-ir${sel ? ' hb-ir-on' : ''}">${IC.der(18)}</div></div>
</div>`; };
const filas = (xs) => xs.map((x, i) => fila(x, i === xs.length - 1)).join('\n');
const grupo = (t, xs, extra, primero) => `<h3 class="grupo"${primero ? ' style="padding-top: 16px"' : ''}>${t}<span class="grupo-n">${extra}</span></h3>\n${filas(xs)}`;
const FU = [['Llegaron', 14, ''], ['Contactadas', 13, 'de 14'], ['Con propuesta', 8, 'de 13'], ['Ganadas', 4, 'de 8, la mitad']];
const embudo = `<div class="pulso"><div class="pulso-c"><span class="pulso-t">De una etapa a la siguiente, últimos 90 días</span></div>
      <div class="zl-fu">${FU.map(([e, n, x], i) => `<div class="zl-fu-f"${i ? '' : ' style="border-top: 0"'}><span class="zl-fu-e">${e}</span><span class="zl-fu-t"><span class="zl-fu-b" style="width: ${((n / 14) * 100).toFixed(1)}%"></span></span><span class="zl-fu-v"><span class="zl-fu-n cif tab">${n}</span>${x}</span></div>`).join('')}</div></div>`;
const top = `<header class="top"><div class="top-in">
  <div class="marca">${IC.pulso(22)}<span class="marca-n bodoni">Pulso</span></div>
  <span class="top-nota" style="flex: 1 1 auto">La lista de Eventos. Esta liga no pide iniciar sesión.</span>
  <div class="top-d"><button class="btn-papel" type="button">${IC.mas(18)}Agregar un cliente</button><button class="zl-yo" type="button" aria-label="Quién eres: Luis Quezada. Cambiar">Luis Quezada${IC.abajo(16)}</button></div>
</div></header>`;
const bandaPc = banda({ nav: vistasNav([['Todas'], ['Las mías']], 'Todas', `<div class="z-bus" role="search">${IC.lupa(17)}<span>Buscar por nombre o tema</span></div>`, 'De quién'), icono: IC.grupo(18), linea: 'Luis Quezada y Melanie Harris. Lo abierto se queda aquí hasta que se cierra.', titulo: 'Eventos', der: etapas(true), b2: `
    <div class="izq">
      ${heroe(G.atender.length, 'persona espera respuesta', 'Lucía Herrera, desde el jueves. La tiene Luis.')}
      ${marcha([['En juego, 4 abiertas', mil(suma(abiertas)), ''], ['Ganado en 30 días', mil(suma(G.ganadas)), '2 de 4'], ['Perdido en 30 días', mil(suma(G.perdidas)), 'en 2'], ['Sin movimiento', 1, 'hace 9 días']])}
    </div>
    ${embudo}` });
const cuerpoPc = `<main class="cuerpo" style="padding-bottom: 48px">
<div class="dos" style="gap: 32px 36px">
  <section class="libro" aria-label="Conversaciones de Eventos">
    <div class="libro-c">
      <h2 class="h2 bodoni bodoni-t libro-t hb-tit">Conversaciones</h2>
      ${tabs([['Todas', leads.length], ['Por atender', G.atender.length], ['En contacto', G.contacto.length], ['Propuesta', G.propuesta.length], ['Cerradas', G.cerradas.length]], 'Todas', 'Etapa')}
    </div>
    <div class="caja"><div class="lista" role="list" style="min-width: 860px">
      <div class="l-cab hb-f" aria-hidden="true">${['Llegó', 'Quién', 'Qué quiere y en qué quedó', 'La tiene', 'Valor', 'Etapa', ''].map((t, k) => `<div class="l-c n${k}">${t}</div>`).join('')}</div>
${grupo('Por atender', G.atender, `1 persona, ${mil(suma(G.atender))}`, true)}
${grupo('En contacto', G.contacto, `2 conversaciones, ${mil(suma(G.contacto))}`)}
${grupo('Propuesta', G.propuesta, `1 cotización enviada, ${mil(suma(G.propuesta))}`)}
${grupo('Cerradas en estos 30 días', G.cerradas, `2 ganadas (${mil(suma(G.ganadas))}) y 2 perdidas (${mil(suma(G.perdidas))})`)}
    </div></div>
    <div class="pie-l">
      <div class="pie-f"><span class="c-oi">${IC2.candado(17)}</span><span>Esta liga abre solo lo de Eventos. Vale hasta el 17 de febrero; después se pide una nueva.</span></div>
    </div>
  </section>

  ${panel(`Conversación con ${QUIEN}`, [['Conversación'], ['Por resolver', 2]], lin(tarjeta()))}
</div>
</main>`;

// ---------- phone ----------
const B = TEMA.beige, FR = RTEL.hoy(B, { w: 390 }), cssTelF = FR.css + cssZf(B), linT = (h) => enLinea(h, cssTelF);
const carta = (x, ultima) => { const [, ico, t, chip] = ST[x.st];
  return `<div class="cd" role="listitem"${ultima ? ' style="border-bottom: 0"' : ''}>
  <a class="cd-a" href="#conversacion" aria-label="${esc(`${x.nombre}, ${t}, paso ${x.paso} de 4`)}">
    <span class="cd-1"><span class="cd-h"><span class="fig cd-hora">${x.dia}</span><span class="sm mut tab">${x.hora}</span></span><span class="chip ${chip}">${IC2[ico](14)}${t}</span></span>
    <span class="tit">${esc(x.nombre)}</span>
    <span class="sec">${esc(x.quiere)}</span>
    <span style="padding: 4px 0 2px">${tira(x, B)}</span>
    ${x.nota ? `<span class="sec">“${esc(x.nota)}” <span class="sm mut">${x.quien}</span></span>` : ''}
    <span class="cd-meta"><span>${x.canal}</span><span class="neg tab" style="color: ${B.tinta}">${mil(x.valor)}</span></span>
  </a>
  <div class="zf-fila sm"><span><span class="mut">La tiene</span> <span class="neg">${x.dueno}</span></span><span class="${x.av ? 't-av neg' : x.st === 'tarde' ? 't-mal neg' : 'mut'}" style="flex: none">${x.d}</span></div>
</div>`; };
const cartas = (xs) => `<div role="list">\n${xs.map((x, i) => carta(x, i === xs.length - 1)).join('\n')}\n</div>`;
const gh = (t, extra, primero) => `<div class="gh"${primero ? '' : ` style="border-top: 1px solid ${B.raya}"`}><h2 class="gh-t">${t}<span class="gh-n tab">${extra}</span></h2></div>`;
const barraTelL = `<header class="bar p-bar"><div class="marca">${IC2.pulso(17, B.papel)}<span class="marca-n" style="font-size: 21px">Pulso</span></div><button class="seg-mb" type="button" style="border: 1px solid ${B.madera2}; border-radius: 22px; padding: 0 14px; display: inline-flex; align-items: center; gap: 6px; color: ${B.papel}" aria-label="Quién eres: Luis Quezada. Cambiar">Luis Quezada${IC2.abajo(16)}</button></header>`;
const bandaTel = `<section class="m-banda" aria-label="Cómo va la lista de Eventos">
  <div>
    <div class="m-clima">${IC.grupo(17)}<span>Luis Quezada y Melanie Harris.</span></div>
    <div class="m-titulo"><h1 class="m-titulo-t bodoni">Eventos</h1></div>
  </div>
  <div class="m-heroe">
    <div class="m-heroe-n cif">${G.atender.length}</div>
    <div><div class="m-heroe-t">persona espera respuesta</div><p class="m-heroe-s">Lucía Herrera, desde el jueves. La tiene Luis.</p></div>
  </div>
  ${etapas(false)}
  <div>
    <div class="m-fila"><span>En juego</span><span class="m-fila-v cif tab">${mil(suma(abiertas))} <span class="m-fila-u">4 abiertas</span></span></div>
    <div class="m-fila" style="padding-bottom: 0"><span>Ganado en 30 días</span><span class="m-fila-v cif tab">${mil(suma(G.ganadas))} <span class="m-fila-u">2 de 4</span></span></div>
  </div>
</section>`;
const cuerpoTel = `<div class="pg tel"><main>
  <section class="p-lista" aria-label="Conversaciones de Eventos">
    <div style="padding: 14px 16px 2px">
      <a class="p-brief" href="#porresolver">${IC2.alerta(22)}<span class="p-brief-t"><span class="neg t-mal">Por resolver, 2</span><span class="sm mut">1 sin respuesta hace 2 días y 1 sin movimiento hace 9</span></span>${IC2.der(20)}</a>
    </div>
    <div style="padding: 18px 16px 0"><h2 class="dsp" style="font-size: 24px; line-height: 1.15">Conversaciones</h2></div>
    <div class="p-herr"><div class="seg" role="group" aria-label="De quién"><button class="seg-b seg-on" type="button" aria-pressed="true" style="min-height: 44px">Todas</button><button class="seg-b" type="button" style="min-height: 44px">Las mías</button></div><button class="bt" type="button">${IC2.mas(18)}Agregar un cliente</button></div>
    ${gh('Por atender', `1 persona, ${mil(suma(G.atender))}`, true)}
    ${cartas(G.atender)}
    ${gh('En contacto', `2 conversaciones, ${mil(suma(G.contacto))}`)}
    ${cartas(G.contacto)}
    ${gh('Propuesta', `1 cotización enviada, ${mil(suma(G.propuesta))}`)}
    ${cartas(G.propuesta)}
    <div style="padding: 0 16px; border-top: 1px solid ${B.raya}"><button class="br-pl" type="button" aria-expanded="false"><span class="br-plt">Cerradas</span><span class="br-n">2 ganadas y 2 perdidas en 30 días</span><span class="br-plc">${IC2.abajo(16)}</span></button></div>
    <div class="pie" style="border-top: 1px solid ${B.raya}"><span>Esta liga abre solo lo de Eventos y no pide iniciar sesión.</span><span>Vale hasta el 17 de febrero.</span></div>
  </section>
</main></div>`;
const fichaTel = `<div class="pg tel">
<div class="fondo" aria-hidden="true">${barraTelL}<div class="p-cab" style="background: ${B.banda}; color: ${B.bandaT}"><div><div class="dsp p-tit">Eventos</div><p class="sm p-clima" style="color: ${B.bandaT2}">${IC2.grupo(16)}<span>Luis Quezada y Melanie Harris.</span></p></div></div><span class="velo"></span></div>
<section class="hj" role="dialog" aria-label="Conversación con ${QUIEN}">
  <span class="asa"></span>
  <div class="hj-x"><button class="ib" type="button" aria-label="Cerrar">${IC2.equis(20)}</button></div>
  ${tarjeta({ pc: false })}
</section>
</div>`;

const cssTel = cssRM + cssL;
export const paginas = {
  'Hibrido-lista': { css: css + cssL, html: `<div class="pg">\n${top}\n\n${bandaPc}\n\n${cuerpoPc}\n</div>`, meta: { archivo: 'Hibrido-lista', titulo: 'La lista de cada persona, híbrido', w: 1440, pagina: true } },
  'Hibrido-tel-lista': { css: cssTel, html: `<div class="pg movil">
${linT(barraTelL)}
${bandaTel}
${linT(cuerpoTel)}
</div>`, meta: { archivo: 'Hibrido-tel-lista', titulo: 'La lista de cada persona en teléfono, híbrido', w: 390 } },
  'Hibrido-tel-lista-conversacion': { css: cssTel, html: `<div class="pg movil">${linT(fichaTel)}</div>`, meta: { archivo: 'Hibrido-tel-lista-conversacion', titulo: 'La lista de cada persona en teléfono, híbrido: la conversación', w: 390 } },
};
export { leads, suma, carta, cartas, gh, linT, cssTel, cssTelF, cssL, B as BL };
