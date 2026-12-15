// Mensajes in the hybrid. Today's app has five places for the same conversations (Por repartir, Todos los equipos, one
// list per team, Todas, Tito), each with its own card and its own buttons. Here: one list with status tabs (Bandeja), one
// card for the selected conversation, the teams and the money on their own page (Equipos), and the chatbot on its own
// page (Tito). Nobody here is real except the team that answers.
import { C, IC, IC2, T, esc, mil, pesos, css, cssZf, enLinea, lin, hoja, vistasNav, heroe, marcha, banda, elegir, grafica, pilas, trazo, tabs, chips, panel, pagina } from './mz.mjs';
import { css as cssRM } from './reservas-m.mjs';
import { marcos as RTEL } from '../u/r-tel.mjs';
import { TEMA, barraTel, navTel } from '../u/base.mjs';

const GRIS = '#8a8377';
export const EQ = { eventos: ['Eventos', C.ladrillo, 'Luis Quezada y Melanie Harris'], visitas: ['Visitas y operadores', C.ciruela, 'Diana González'], reservas: ['Reservas', C.teal, 'Diana González'],
  vinos: ['Vino y mayoreo', C.ocre, 'José Luis Zamora y Carlos Tapia'], prensa: ['Marketing y prensa', GRIS, 'Diana González'], otros: ['Otros', GRIS, 'Diana González'], proveedores: ['Proveedores', GRIS, 'Eric Maycotte'] };
const ST = { tarde: ['e-mal', 'equis', 'Sin respuesta'], nueva: ['', 'reloj', 'Por atender'], denuevo: ['e-mal', 'chat', 'Escribió de nuevo'], contactado: ['e-mesa', 'punto', 'Contactado'], propuesta: ['e-mesa', 'punto', 'Propuesta enviada'],
  seguimiento: ['e-mesa', 'punto', 'En seguimiento'], ganada: ['e-ok', 'palomita', 'Ganada'], perdida: ['e-gris', 'prohibido', 'Perdida'], resuelta: ['e-gris', 'palomita', 'Resuelta'] };
// [day, time, name, channel, what they want, team, topic, owner, value, state, detail, detail is a warning]
const C0 = [
  ['Jue 17', '18:05', 'Lucía Herrera', 'Instagram', 'Boda para 120 personas en octubre de 2027. Pide fechas y precio por persona.', 'eventos', 'Eventos', 'Luis Quezada', 420000, 'tarde', 'hace 2 días'],
  ['Hoy', '10:12', 'Mark Sullivan', 'Sitio web', 'Visita guiada en inglés para 14 personas, el 3 de enero.', 'visitas', 'Enoturismo', 'Diana González', 9800, 'nueva', 'llegó hace 3 horas'],
  ['Hoy', '12:47', 'Daniela Ochoa', 'Messenger', 'Dos cajas de Tempranillo con envío a Monterrey.', 'vinos', 'Vino menudeo', 'José Luis Zamora', 7200, 'nueva', 'llegó hace 53 min'],
  ['5 dic', '11:30', 'Paulina Garza', 'Correo', 'Boda de 150 en noviembre de 2027. Quiere venir a conocer el lugar.', 'eventos', 'Eventos', 'Luis Quezada', 480000, 'contactado', 'sin movimiento, 9 días', 1],
  ['9 dic', '16:22', 'Sofía Lima, La Cava de Polanco', 'Correo', 'Vinoteca en la Ciudad de México: lista de precios de mayoreo.', 'vinos', 'Vino mayoreo', 'José Luis Zamora', 24000, 'propuesta', 'sin movimiento, 8 días', 1],
  ['10 dic', '09:15', 'Rodrigo Salas, Viajes Bajío', 'Correo', 'Operador de tours: tarifa neta para grupos de 20 cada mes.', 'visitas', 'Operadores', 'Diana González', 56000, 'contactado', 'Diana, ayer'],
  ['10 dic', '20:41', 'Jorge Estrada', 'Instagram', 'Pedida de mano con cena privada en el viñedo, en enero.', 'eventos', 'Eventos', 'Luis Quezada', 38000, 'contactado', 'Luis, hace 2 días'],
  ['11 dic', '13:02', 'Mónica Téllez, revista Sabores', 'Correo', 'Reportaje de bodegas de Guanajuato: pide fotos y una entrevista.', 'prensa', 'Prensa', 'Diana González', 0, 'seguimiento', 'Diana, hace 2 días'],
  ['12 dic', '17:48', 'Ramón Castillo', 'Messenger', 'Mesa para 12 el domingo 27, con pastel.', 'reservas', 'Restaurante', 'Diana González', 9600, 'contactado', 'Diana, hace 3 días'],
  ['Dom 13', '08:20', 'Andrea Montaño', 'Correo', 'Cena de aniversario de su empresa para 80, el 13 de febrero.', 'eventos', 'Eventos', 'Melanie Harris', 236000, 'propuesta', 'Melanie, hace 4 días'],
  ['Mié 16', '19:06', 'Hannah Brooks', 'Sitio web', 'Degustación privada para 8, el 27 de diciembre.', 'visitas', 'Enoturismo', 'Diana González', 7600, 'denuevo', 'hoy, 9:30'],
  ['Mié 16', '21:10', 'Carlos Benítez', 'Instagram', 'Picnic para 6 con niños, el 2 de enero.', 'reservas', 'Restaurante', 'Diana González', 4200, 'contactado', 'Diana, ayer'],
  ['Vie 18', '11:15', 'Elena Vargas', 'Instagram', 'Preguntó si pueden venir con su perro a la visita.', 'visitas', 'Enoturismo', 'Diana González', 0, 'resuelta', 'Diana, viernes 18'],
  ['Jue 17', '12:30', 'Mariana Soto', 'Correo', 'Comida de fin de año para 35 de su oficina.', 'eventos', 'Eventos', 'Luis Quezada', 68000, 'ganada', 'Luis, jueves 17'],
  ['Mié 16', '10:05', 'Tom Greene', 'Sitio web', 'Visita guiada privada para 10.', 'visitas', 'Enoturismo', 'Diana González', 7850, 'ganada', 'Diana, miércoles 16'],
  ['Dom 13', '15:40', 'Óscar Rivas', 'Correo', 'Boda en 2027 para 110 personas.', 'eventos', 'Eventos', 'Luis Quezada', 380000, 'perdida', 'eligió otra sede'],
];
export const conv = C0.map(([dia, hora, nombre, canal, quiere, eq, tema, dueno, valor, st, d, av]) => ({ dia, hora, nombre, canal, quiere, eq, tema, dueno, valor, st, d, av, cerrada: ['ganada', 'perdida', 'resuelta'].includes(st) }));
export const porAtender = conv.filter((x) => ['tarde', 'nueva'].includes(x.st)), enContacto = conv.filter((x) => !x.cerrada && !['tarde', 'nueva'].includes(x.st)), cerradas = conv.filter((x) => x.cerrada);
const suma = (xs) => xs.reduce((s, x) => s + x.valor, 0);
export const N = { atender: 3, contacto: 9, cerradas: 14, juego: suma(porAtender) + suma(enContacto), conValor: 11, ganado: 179050, perdido: 425000, ganadas: 4, perdidas: 2, resueltas: 8, chats: 49, tito: 37, persona: 26, total: 87 };
export const QUIEN = 'Lucía Herrera';
const SEM = ['28 sep', '5 oct', '12 oct', '19 oct', '26 oct', '2 nov', '9 nov', '16 nov', '23 nov', '30 nov', '7 dic', '14 dic'];
const SEM_P = [4, 5, 4, 6, 5, 7, 5, 6, 6, 8, 7, 5], SEM_T = [7, 8, 8, 9, 8, 10, 9, 11, 9, 11, 10, 7];

const VISTAS = ['Bandeja', 'Equipos', 'Tito'];
const TOP = { nota: 'Chat y correo, leídos hace 12 min' };
const barraMen = (h) => h.replace('Nueva reservación', 'Agregar un cliente');
const buscar = `<div class="z-bus" role="search">${IC.lupa(17)}<span>Buscar por nombre o tema</span></div>`;
const cab = (vista, b2, linea) => banda({ nav: vistasNav(VISTAS, vista, buscar), icono: IC.chat(18), linea, titulo: 'Últimos 30 días', tituloExtra: elegir('Elegir otro periodo: 7, 30 o 90 días'), b2 });

// ---------- Bandeja ----------
const estado = (x) => { const [cls, ico, t] = ST[x.st]; return `<div class="c-e ${cls}">${IC[ico](16)}${t}</div>${x.d ? `<div class="c-s${x.av ? ' z-av' : ''}">${x.d}</div>` : ''}`; };
const fila = (x, u) => { const sel = x.nombre === QUIEN;
  return `<div class="l-f hb-f${u ? ' l-u' : ''}${x.cerrada ? ' hecha' : ''}${sel ? ' hb-sel' : ''}" role="listitem"${sel ? ' aria-current="true"' : ''}>
<div class="l-c m0"><div class="z-fecha cif tab"${x.cerrada ? ` style="color: ${C.muted}"` : ''}>${x.dia}</div><div class="c-s tab">${x.hora}</div></div>
<div class="l-c m1"><div class="c-n">${esc(x.nombre)}</div><div class="c-s">${x.canal}</div></div>
<div class="l-c m2"><div class="z-q">${esc(x.quiere)}</div></div>
<div class="l-c m3"><div class="c-t"><span class="sw" style="background: ${EQ[x.eq][1]}"></span>${x.tema}</div></div>
<div class="l-c m4"><div class="z-due">${x.dueno === 'José Luis Zamora' ? 'José Luis' : x.dueno.split(' ')[0]}</div></div>
<div class="l-c m5"><div class="z-val tab">${x.valor ? mil(x.valor) : '–'}</div></div>
<div class="l-c m6">${estado(x)}</div>
<div class="l-c m7"><div class="hb-ir${sel ? ' hb-ir-on' : ''}">${IC.der(18)}</div></div>
</div>`; };
const filas = (xs) => xs.map((x, i) => fila(x, i === xs.length - 1)).join('\n');
const abiertasDe = (k) => conv.filter((x) => !x.cerrada && x.eq === k).length;

// The card of the selected conversation: who, what to do now, who has it and how it is going, then what we know.
const paso = (e, v) => `<div class="tl-p"><span class="tl-d${v ? ' tl-si' : ''}"></span><span class="tl-e">${e}</span><span class="tl-v tab">${v || '–'}</span></div>`;
const s = (e, v) => `<div class="fi-s"><span class="eti">${e}</span>${v}</div>`;
const msg = (quien, t, nos) => `<div class="zf-m${nos ? ' zf-m-n' : ''}"><span class="sm mut">${quien}</span><span class="zf-b${nos ? ' zf-b-n' : ''}">${t}</span></div>`;
export const tarjetaConv = ({ pc = true } = {}) => `<div class="fi">
  <div class="fi-cab"><span class="fi-cu"><span class="fig fi-hora">Jue 17</span><span class="sm mut">18:05, por Instagram</span></span><span class="chip c-mal">${IC2.equis(14)}Sin respuesta</span></div>
  <h2 class="dsp fi-nom">Lucía Herrera</h2>
  <div class="fi-meta"><span class="kd"><span class="kd-s" style="background: ${C.ladrillo}"></span>Eventos</span><span><span class="fig gr">120</span> personas</span><span>Octubre de 2027</span></div>
  <div class="fi-ur"><span class="fi-ur-i">${IC2.alerta(18)}</span><p>Lleva 2 días sin respuesta. <b>Contéstale hoy y anota en qué quedó.</b></p></div>
  <p class="zf-q">Quiere casarse en el viñedo. Pide fechas libres en octubre de 2027, precio por persona y saber si la ceremonia puede ser entre las vides. Dejó su WhatsApp.</p>
  <div style="display: flex; flex-direction: column; gap: 8px">
    <div class="fila-bt"><button class="bt${pc ? ' bt-d' : ''} bt-x bt-p" type="button">${IC2.chat(pc ? 16 : 17)}Responder por WhatsApp</button></div>
    <div class="fila-bt"><button class="bt${pc ? ' bt-d' : ''} bt-x" type="button">${IC2.tel(pc ? 16 : 17)}Llamar</button><button class="bt${pc ? ' bt-d' : ''} bt-x" type="button">${IC2.externo(pc ? 16 : 17)}Instagram</button></div>
  </div>
  <p class="sm mut" style="margin-top: -8px">El mensaje sale escrito con su nombre y lo que pidió; lo puedes cambiar antes de mandarlo. Instagram solo lo abre Diana.</p>
  <div>
    ${s('La tiene', `<div class="zf-fila" style="align-items: center"><span class="fi-v neg">Luis Quezada</span><a class="enl sm" href="#cambiar"${pc ? '' : ' style="display: inline-flex; align-items: center; min-height: 44px"'}>Pasar a otra persona</a></div><span class="sm mut">Pulso se la dio por ser de Eventos.</span>`)}
    ${s('Recorrido', `<div class="tl"><span class="tl-l"></span>${paso('Llegó', '17 dic')}${paso('Asignada', '17 dic')}${paso('Contactada', '')}${paso('Propuesta', '')}${paso('Cerrada', '')}</div>`)}
    ${s('Etapa', `<div style="display: flex; flex-direction: column; gap: 8px; padding-top: 4px"><div class="zf-sel"><span>Por atender</span>${IC2.abajo(16)}</div><div class="zf-in">Unas palabras de en qué quedó</div><div class="fila-bt"><button class="bt${pc ? ' bt-d' : ''} bt-x" type="button">Guardar</button></div></div>`)}
    ${s('Valor', `<div class="zf-fila" style="align-items: center"><span class="fi-v neg tab">${pesos(420000)}</span><a class="enl sm" href="#valor"${pc ? '' : ' style="display: inline-flex; align-items: center; min-height: 44px"'}>Cambiar</a></div><span class="sm mut">Estimado por Claude: 120 personas a $3,500.</span>`)}
    ${s('Contacto', '<span class="fi-v tab">+52 415 555 0142<br>@lucia.herrera.mx</span>')}
    ${s('Nos conoce', '<span class="fi-v">Primera vez que escribe.</span>')}
    ${s('Conversación', `<div class="zf-chat">
      ${msg('Lucía, 18:05', 'Hola, me caso en octubre de 2027 y me encantó su viñedo. ¿Tienen fechas?')}
      ${msg('Tito', 'Felicidades, Lucía. Sí hacemos bodas. Las fechas y los precios los ve nuestro equipo de eventos. ¿Me dejas tu WhatsApp?', true)}
      ${msg('Lucía, 18:09', 'Claro: 415 555 0142. Seríamos unas 120 personas, con ceremonia ahí mismo si se puede.')}
      ${msg('Tito', 'Gracias. Luis, de eventos, te escribe hoy mismo.', true)}
    </div>`)}
  </div>
</div>`;

const bandaBandeja = cab('Bandeja', `
    <div class="izq">
      ${heroe(N.atender, 'personas esperan respuesta', 'La que más lleva: Lucía Herrera, 2 días, en Eventos. Las otras dos escribieron hoy.')}
      ${marcha([['En contacto', N.contacto, '2 sin movimiento'], [`En juego, ${N.conValor} abiertas`, mil(N.juego), ''], ['Ganadas en 30 días', N.ganadas, `de 6, ${mil(N.ganado)}`], ['Tito resolvió solo', `${Math.round((N.tito / N.chats) * 100)}%`, `de ${N.chats} chats`]])}
    </div>
    ${grafica('Lo que llegó cada semana', [[`background: ${C.papel}`, 'Necesitó a alguien del equipo'], ['background: rgba(241,236,223,.42)', 'Lo resolvió Tito']],
    pilas({ datos: SEM.map((e, i) => ({ eje: i === 11 ? 'esta semana' : e, a: SEM_P[i], b: SEM_T[i], hoy: i === 11 })), aria: 'Conversaciones por semana, doce semanas: las que necesitaron a alguien del equipo y las que resolvió Tito' }))}`,
  'Sitio web, Instagram, Messenger y correo. Lo abierto se queda aquí hasta que alguien lo cierra.');

const cuerpoBandeja = `<main class="cuerpo" style="padding-bottom: 48px">
<div class="dos" style="gap: 32px 36px">
  <section class="libro" aria-label="Conversaciones">
    <div class="libro-c">
      <h2 class="h2 bodoni bodoni-t libro-t hb-tit">Conversaciones</h2>
      ${tabs([['Todas', N.atender + N.contacto + N.cerradas], ['Por atender', N.atender], ['En contacto', N.contacto], ['Cerradas', N.cerradas]], 'Todas')}
    </div>
      ${chips(['eventos', 'visitas', 'reservas', 'vinos', 'prensa'].map((k) => [EQ[k][1], EQ[k][0], abiertasDe(k)]), 'Filtrar por equipo')}
    <div class="caja"><div class="lista" role="list" style="min-width: 860px">
      <div class="l-cab hb-f" aria-hidden="true">${['Llegó', 'Quién', 'Qué quiere', 'Tema', 'La tiene', 'Valor', 'Etapa', ''].map((t, k) => `<div class="l-c m${k}">${t}</div>`).join('')}</div>
      <h3 class="grupo" style="padding-top: 16px">Por atender<span class="grupo-n">${N.atender} personas esperan la primera respuesta</span></h3>
${filas(porAtender)}
      <h3 class="grupo">En contacto<span class="grupo-n">${N.contacto} conversaciones, ${mil(suma(enContacto))} en juego</span></h3>
${filas(enContacto)}
      <h3 class="grupo">Cerradas en estos 30 días<span class="grupo-n">${N.ganadas} ganadas, ${N.perdidas} perdidas y ${N.resueltas} resueltas</span></h3>
${filas(cerradas)}
    </div></div>
    <div class="z-mas"><a class="enl" href="#cerradas">Ver las ${N.cerradas} cerradas</a></div>
    <div class="pie-l">
      <div class="pie-f"><span class="c-oi">${IC.chat(17)}</span><span>Tito resolvió solo otros ${N.tito} chats en estos 30 días. Están en la página Tito.</span></div>
      <div class="pie-f"><span class="c-oi">${IC.correo(17)}</span><span>Otros 24 correos no pedían respuesta: avisos, facturas y publicidad.</span></div>
    </div>
  </section>

  ${panel(`Conversación con ${QUIEN}`, [['Conversación'], ['Por resolver', 4]], lin(tarjetaConv()))}
</div>
</main>`;

// ---------- Equipos ----------
// [team, waiting, oldest wait, in contact, in play, won, lost, median first reply]
const EQS = [['eventos', 1, '2 días', 3, 1174000, 160000, 425000, '26 h'], ['visitas', 1, 'hoy', 2, 73400, 7850, 0, '3 h'], ['vinos', 1, 'hoy', 1, 31200, 0, 0, '9 h'], ['reservas', 0, '', 2, 13800, 11200, 0, '2 h'], ['prensa', 0, '', 1, 0, 0, 0, '5 h'], ['otros', 0, '', 0, 0, 0, 0, '4 h'], ['proveedores', 0, '', 0, 0, 0, 0, '1 día']];
const d = (v) => (v ? mil(v) : '–');
const tablaEquipos = `<div class="desl"><table class="t" style="min-width: 900px">
  <thead><tr><th style="width: 25%">Equipo</th><th class="n" style="width: 11%">Esperan respuesta</th><th style="width: 10%">La que más lleva</th><th class="n" style="width: 9%">En contacto</th><th class="n" style="width: 10%">En juego</th><th class="n" style="width: 10%">Ganado</th><th class="n" style="width: 9%">Perdido</th><th class="n" style="width: 9%">Primera respuesta</th><th class="u" style="width: 7%"></th></tr></thead>
  <tbody>${EQS.map(([k, esp, vieja, con, juego, gan, per, resp]) => `<tr><th><span class="kd neg"><span class="kd-s" style="background: ${EQ[k][1]}"></span>${EQ[k][0]}</span><span class="sm mut" style="display: block">${EQ[k][2]}</span></th>
    <td class="n"><span class="fig${esp ? '' : ' mut'}" style="font-size: 19px">${esp}</span></td><td>${vieja === '2 días' ? `<span class="chip c-mal">${IC2.equis(14)}${vieja}</span>` : vieja || '<span class="mut">–</span>'}</td><td class="n tab">${con}</td><td class="n tab neg">${d(juego)}</td><td class="n tab">${d(gan)}</td><td class="n tab">${d(per)}</td><td class="n tab${resp === '26 h' ? ' t-mal neg' : ''}">${resp}</td>
    <td class="u" style="text-align: right">${esp ? `<a class="enl sm" href="#recordar">Recordar</a>` : ''}</td></tr>`).join('')}</tbody>
</table></div>`;
const TEMAS = [['Eventos', 1174000, 160000, 425000], ['Enoturismo', 17400, 7850, 0], ['Operadores', 56000, 0, 0], ['Vino mayoreo', 24000, 0, 0], ['Restaurante', 13800, 11200, 0], ['Vino menudeo', 7200, 0, 0]];
const maxT = 1174000 + 160000 + 425000;
const barrasTema = `<div>${TEMAS.map(([n, j, g, p], i) => `<div class="zf-bar"${i ? '' : ' style="border-top: 0"'}><span class="zf-bar-e">${n}</span><span class="zf-bar-t">${[[j, T.dato], [g, T.s[4]], [p, T.d[1]]].filter(([v]) => v).map(([v, c]) => `<span class="zf-bar-b" style="width: ${Math.max(0.6, (v / maxT) * 100).toFixed(1)}%; background: ${c}; box-shadow: inset 0 0 0 1px ${T.borde}"></span>`).join('')}</span><span class="zf-bar-v tab">${mil(j)}</span></div>`).join('')}</div>
<div class="ley"><span class="ley-i"><span class="sw" style="background: ${T.dato}"></span>En juego</span><span class="ley-i"><span class="sw" style="background: ${T.s[4]}"></span>Ganado en 30 días</span><span class="ley-i"><span class="sw" style="background: ${T.d[1]}"></span>Perdido</span></div>`;
const CANALES = [['Correo', 38, 14], ['Instagram', 24, 7], ['Sitio web', 21, 4], ['Messenger', 4, 1]];
const barrasCanal = `<div>${CANALES.map(([n, tot, per], i) => `<div class="rk"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="rk-1"><span class="rk-n">${n}</span><span class="rk-v tab">${tot}</span></div><span class="ln-b"><span class="ln-s" style="width: ${((per / 38) * 100).toFixed(1)}%; background: ${T.dato}"></span><span class="ln-s" style="width: ${(((tot - per) / 38) * 100).toFixed(1)}%; background: ${T.d[1]}"></span></span><div class="rk-2"><span>${per} necesitaron a alguien del equipo</span></div></div>`).join('')}</div>
<div class="ley"><span class="ley-i"><span class="sw" style="background: ${T.dato}"></span>Necesitó a alguien</span><span class="ley-i"><span class="sw" style="background: ${T.d[1]}"></span>No hizo falta</span></div>`;
const GENTE = [['Diana González', 'Visitas, Reservas, Prensa y Otros', 6, 1, '1 escribió de nuevo', 9, 'mal'], ['Luis Quezada', 'Eventos', 3, 1, '1 lleva 2 días sin respuesta', 3, 'mal'], ['José Luis Zamora', 'Vino y mayoreo', 2, 1, '1 lleva 8 días sin movimiento', 0, 'av'], ['Melanie Harris', 'Eventos', 1, 0, '', 1], ['Eric Maycotte', 'Proveedores', 0, 0, '', 1]];
const tablaGente = `<div class="desl"><table class="t" style="min-width: 600px">
  <thead><tr><th style="width: 32%">Quién</th><th class="n" style="width: 12%">Abiertas</th><th class="n" style="width: 13%">Por atender</th><th style="width: 29%; padding-left: 16px">Ojo</th><th class="n u" style="width: 14%">Cerró en 30 días</th></tr></thead>
  <tbody>${GENTE.map(([n, e, ab, pa, ojo, ce, c]) => `<tr><th><span class="neg">${n}</span><span class="sm mut" style="display: block">${e}</span></th><td class="n tab neg">${ab}</td><td class="n tab${pa ? '' : ' mut'}">${pa}</td><td style="padding-left: 16px"${ojo ? ` class="t-${c} neg"` : ' class="mut"'}>${ojo || '–'}</td><td class="n tab u">${ce}</td></tr>`).join('')}</tbody>
</table></div>`;
const cierres = `<div class="ln-b" role="img" aria-label="4 ganadas, 2 perdidas, 8 resueltas"><span class="ln-s" style="width: ${(4 / 14) * 100}%; background: ${T.s[4]}"></span><span class="ln-s" style="width: ${(2 / 14) * 100}%; background: ${T.d[1]}"></span><span class="ln-s" style="width: ${(8 / 14) * 100}%; background: ${T.s[0]}"></span></div>
<div>${[['Ganadas', 4, pesos(N.ganado), T.s[4]], ['Perdidas', 2, pesos(N.perdido), T.d[1]], ['Resueltas', 8, 'solo eran consultas', T.s[0]]].map(([n, c, v, col], i) => `<div class="ln-g"${i ? '' : ' style="border-top: 0"'}><div class="ln-f"><span class="ln-n"><span class="sw" style="background: ${col}"></span><span class="neg">${n}</span></span><span class="ln-v tab">${c}</span><span class="sm mut tab" style="flex: none; width: 130px; text-align: right">${v}</span></div></div>`).join('')}</div>
<p class="sm mut">De las 6 que eran venta se ganaron 4. Las dos perdidas eran bodas y eventos grandes.</p>`;

const bandaEquipos = cab('Equipos', heroe(`${(N.juego / 1e6).toFixed(2)}<span class="z-heroe-u">millones</span>`, 'de pesos en juego', `En ${N.conValor} conversaciones abiertas. Dos bodas hacen ${mil(900000)}; las dos son de Eventos.`, { ancho: true })
  + heroe(`${Math.round(N.ganado / 1000)}<span class="z-heroe-u">mil</span>`, 'pesos ganados en 30 días', `${N.ganadas} ganadas y ${N.perdidas} perdidas (${mil(N.perdido)}). Valores estimados por Claude, salvo los que el equipo cambió.`, { ancho: true }),
  'Quién tiene qué, quién espera y el dinero que se persigue. Solo lo ven gerencia y administración.');
const cuerpoEquipos = `<div class="z-hoja">
${hoja([
  [['1 1 100%', 'Por equipo', `<p class="mod-p">Eventos tiene casi todo el dinero y es el que más tarda en dar la primera respuesta: 26 horas.</p>${tablaEquipos}`]],
  [['8 1 640px', 'Dinero por tema', barrasTema], ['4 1 320px', 'Cómo terminaron', cierres]],
  [['8 1 640px', 'Quién tiene qué', tablaGente], ['4 1 320px', 'Por dónde llegan', barrasCanal]],
])}
<p class="z-pie">Primera respuesta: la mediana desde que llega el mensaje hasta que alguien contesta o lo marca como contactado. Un día sin primera respuesta cuenta como tarde.</p>
</div>`;

// ---------- Tito ----------
const TITO = { nota: 4.2, cal: 46, bien: 33, medias: 7, mal: 6, sem: [3.7, 3.8, 3.6, 3.9, 4.0, 3.9, 4.1, 4.0, 4.2, 4.1, 4.3, 4.2] };
const FALLAS = [['No sabía el dato', 5, '¿Cuánto cuesta una boda para 100 personas?', 'Agregar a lo que sabe Tito el rango por persona y que el detalle lo da el equipo de eventos.'],
  ['Debió pasar con el equipo', 4, 'Quiero cambiar mi reservación del sábado.', 'Cuando pidan cambiar o cancelar, que pida nombre y teléfono y avise a Reservas.'],
  ['Respuesta demasiado larga', 3, '¿A qué hora abren?', 'Contestar el horario en una línea y ofrecer la liga para reservar.'],
  ['Contestó en otro idioma', 1, 'Do you allow dogs on the tour?', 'Contestar siempre en el idioma en que escriben.']];
const fallas = `<div>${FALLAS.map(([t, n, cita, fix], i) => `<div class="zf-cita"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="zf-fila"><span class="neg">${t}</span><span class="fig" style="font-size: 17px">${n}</span></div><span class="sec">Le preguntaron: “${cita}”</span><div class="zf-fix"><span class="eti">Arreglo sugerido</span><br>${fix}</div></div>`).join('')}</div>
<p class="sm mut">Nada se cambia solo: revísalo antes de pegarlo en Chatbase.</p>`;
const comoFue = `<div class="ln-b" role="img" aria-label="33 resolvió, 7 a medias, 6 no resolvió" style="height: 14px"><span class="ln-s" style="width: ${(33 / 46) * 100}%; background: ${T.s[3]}"></span><span class="ln-s" style="width: ${(7 / 46) * 100}%; background: ${T.s[0]}"></span><span class="ln-s" style="width: ${(6 / 46) * 100}%; background: ${T.d[1]}"></span></div>
<div>${[['Resolvió', 33, 'calificación 4 o 5', T.s[3]], ['A medias', 7, 'calificación 3', T.s[0]], ['No resolvió', 6, 'calificación 1 o 2', T.d[1]]].map(([n, c, v, col], i) => `<div class="ln-g"${i ? '' : ' style="border-top: 0"'}><div class="ln-f"><span class="ln-n"><span class="sw" style="background: ${col}"></span><span class="neg">${n}</span></span><span class="ln-v tab">${c}</span><span class="sm mut" style="flex: none; width: 130px; text-align: right">${v}</span></div></div>`).join('')}</div>
<p class="sm mut">46 de 49 chats calificados; saludos sueltos y spam no cuentan. El correo no lo contesta Tito.</p>`;
const rango = (xs, max, fmt, sub, w = 128) => `<div>${xs.map(([n, v, x], i) => `<div class="zf-bar"${i ? '' : ' style="border-top: 0"'}><span class="zf-bar-e">${n}</span><span class="zf-bar-t"><span class="zf-bar-b" style="width: ${((v / max) * 100).toFixed(1)}%; background: ${T.dato}"></span></span><span class="zf-bar-v tab" style="width: 34px">${fmt(v)}</span><span class="sm mut" style="flex: none; width: ${w}px; text-align: right">${sub(x)}</span></div>`).join('')}</div>`;
const MALOS = [['Sitio web', 'Vie 18', 'Preguntó el precio de una boda para 100 y no supo qué decir.'], ['Instagram', 'Jue 17', 'Quería cambiar su reservación del sábado; le mandó la liga para reservar.'], ['Sitio web', 'Mié 16', 'Preguntó en inglés por los perros en la visita y contestó en español.'], ['Instagram', 'Sáb 12', 'Pidió hablar con alguien de eventos y siguió contestando Tito.'], ['Messenger', 'Jue 10', 'Preguntó por envíos de vino a Estados Unidos; no tenía el dato.'], ['Sitio web', 'Sáb 5', 'Preguntó el precio del picnic para niños; dio el de adultos.']];
const malos = `<div>${MALOS.map(([c, f, q], i) => `<div class="rk"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="rk-1"><span class="rk-n" style="font-weight: 400">${q}</span><span class="sm mut" style="flex: none">${IC2.der(16)}</span></div><div class="rk-2"><span>${c}, ${f}</span></div></div>`).join('')}</div>`;
const AREAS = [['Enoturismo', 19, 2], ['Restaurante', 12, 2], ['Eventos', 7, 3], ['Vino menudeo', 5, 1], ['Club', 3, 0], ['Otro', 3, 0]];
const PREG = [['Ubicación', 4.8, 5], ['Horarios', 4.7, 9], ['Reservas', 4.5, 14], ['Vinos y tienda', 4.1, 6], ['Precios', 3.6, 7], ['Eventos y grupos', 3.4, 5]];
const bandaTito = cab('Tito', `
    <div class="izq">
      ${heroe(TITO.nota.toFixed(1), 'de 5, la calificación de Tito', 'Claude revisa cada chat terminado: si la persona obtuvo lo que buscaba. Es sobre el asistente, no sobre el equipo.')}
      ${marcha([['Obtuvo lo que buscaba', '72%', `${TITO.bien} de ${TITO.cal} chats`], ['No resolvió', TITO.mal, 'calificación 1 o 2'], ['Pasaron con el equipo', 12, `de ${N.chats} chats`], ['Hace 12 semanas', '3.7', 'de 5']])}
    </div>
    ${grafica('Calificación promedio, semana a semana', [], trazo({ vals: TITO.sem, min: 3, max: 5, fmt: (v) => v.toFixed(1), ejes: [[0, '28 sep'], [3, '19 oct'], [6, '9 nov'], [9, '30 nov'], [11, 'esta semana']], aria: 'Calificación promedio de Tito por semana, doce semanas, de 3.7 a 4.2' }))}`,
  'El asistente del sitio web, Instagram y Messenger. Leído de Chatbase hace 12 min.');
const cuerpoTito = `<div class="z-hoja">
${hoja([
  [['4 1 320px', 'Cómo contestó', `${comoFue}<div style="border-top: 1px solid ${T.raya}; margin-top: 4px; padding-top: 16px; display: flex; flex-direction: column; gap: 12px"><h2 class="tit">Por tipo de pregunta</h2><p class="mod-p">Qué tan bien le sale cada una, de 1 a 5.</p>${rango(PREG, 5, (v) => v.toFixed(1), (x) => `${x} chats`, 64)}</div>`], ['8 1 640px', 'Por qué no resolvió', fallas]],
  [['1 1 320px', 'Por tema de negocio', `<p class="mod-p">Cuántos chats hubo y cuántos pasaron con el equipo.</p>${rango(AREAS, 19, (v) => v, (x) => (x ? `${x} con el equipo` : 'ninguno'))}`], ['1 1 320px', 'Los que no resolvió', `<p class="mod-p">Los seis chats con calificación 1 o 2. Ábrelos para leerlos completos.</p>${malos}`]],
])}
</div>`;

// ---------- phone ----------
const B = TEMA.beige, FR = RTEL.hoy(B, { w: 390 }), cssTelF = FR.css + cssZf(B), linT = (h) => enLinea(h, cssTelF);
const CH = { tarde: ['c-mal', 'equis', 'Sin respuesta'], nueva: ['c-gr', 'reloj', 'Por atender'], denuevo: ['c-mal', 'chat', 'Escribió de nuevo'], contactado: ['c-pr', 'punto', 'Contactado'], propuesta: ['c-pr', 'punto', 'Propuesta enviada'],
  seguimiento: ['c-pr', 'punto', 'En seguimiento'], ganada: ['c-ok', 'palomita', 'Ganada'], perdida: ['c-gr', 'prohibido', 'Perdida'], resuelta: ['c-gr', 'palomita', 'Resuelta'] };
// A conversation on the phone: when and its stage; who; what they want; topic, channel and value; who has it. No buttons:
// a tap opens the card as a sheet, where the reply and the update live.
const carta = (x, ultima) => { const [cls, ico, t] = CH[x.st];
  return `<div class="cd" role="listitem"${ultima ? ' style="border-bottom: 0"' : ''}>
  <a class="cd-a" href="#ficha" aria-label="${esc(`${x.nombre}, ${t}, ${x.tema}`)}">
    <span class="cd-1"><span class="cd-h"><span class="fig cd-hora">${x.dia}</span><span class="sm mut tab">${x.hora}</span></span><span class="chip ${cls}">${IC2[ico](14)}${t}</span></span>
    <span class="tit">${esc(x.nombre)}</span>
    <span class="sec">${esc(x.quiere)}</span>
    <span class="cd-meta"><span class="kd"><span class="kd-s" style="background: ${EQ[x.eq][1]}"></span>${x.tema}</span><span>${x.canal}</span>${x.valor ? `<span class="tab">${mil(x.valor)}</span>` : ''}</span>
  </a>
  <div class="zf-fila sm"><span><span class="mut">La tiene</span> <span class="neg">${x.dueno}</span></span><span class="${x.av ? 't-av neg' : ['tarde', 'denuevo'].includes(x.st) ? 't-mal neg' : 'mut'}" style="flex: none">${x.d.replace(/^(Luis|Diana|Melanie), /, '')}</span></div>
</div>`; };
const cartas = (xs) => `<div role="list">\n${xs.map((x, i) => carta(x, i === xs.length - 1)).join('\n')}\n</div>`;
const SEM_C = SEM.map((e, i) => ({ eje: i === 11 ? e : i % 3 === 0 ? e : '', a: SEM_P[i], b: SEM_T[i], hoy: i === 11 }));
const bandaTel = `<section class="m-banda" aria-label="Cómo va la bandeja">
  <div>
    <div class="m-clima">${IC.chat(17)}<span>Sitio web, Instagram, Messenger y correo.</span></div>
    <div class="m-titulo"><h1 class="m-titulo-t bodoni">Últimos 30 días</h1><button class="m-titulo-b" type="button" aria-label="Elegir otro periodo: 7, 30 o 90 días">${IC.abajo(22)}</button></div>
  </div>
  <div class="m-heroe">
    <div class="m-heroe-n cif">${N.atender}</div>
    <div><div class="m-heroe-t">personas esperan respuesta</div><p class="m-heroe-s">La que más lleva: 2 días, en Eventos.</p></div>
  </div>
  <div>
    <div class="m-fila"><span>En contacto</span><span class="m-fila-v cif tab">${N.contacto} <span class="m-fila-u">2 sin movimiento</span></span></div>
    <div class="m-fila"><span>En juego</span><span class="m-fila-v cif tab">${mil(N.juego)} <span class="m-fila-u">${N.conValor} abiertas</span></span></div>
    <div class="m-fila"><span>Ganadas en 30 días</span><span class="m-fila-v cif tab">${N.ganadas} <span class="m-fila-u">de 6, ${mil(N.ganado)}</span></span></div>
    <div class="m-fila" style="padding-bottom: 0"><span>Tito resolvió solo</span><span class="m-fila-v cif tab">76% <span class="m-fila-u">de ${N.chats} chats</span></span></div>
  </div>
  <div>
    <div class="m-sub">Lo que llegó cada semana</div>
    ${pilas({ w: 358, h: 150, datos: SEM_C, ancho0: 16, aria: 'Conversaciones por semana, doce semanas' })}
    <div class="ley" style="margin-top: 8px"><span class="ley-i"><span class="sw" style="background: ${C.papel}"></span>Necesitó a alguien del equipo</span><span class="ley-i"><span class="sw" style="background: rgba(241,236,223,.42)"></span>Lo resolvió Tito</span></div>
  </div>
</section>`;
const cuerpoTel = `<div class="pg tel"><main>
  <section class="p-lista" aria-label="Conversaciones">
    <div style="padding: 14px 16px 2px; display: flex; flex-direction: column; gap: 10px">
      <a class="p-brief" href="#porresolver">${IC2.alerta(22)}<span class="p-brief-t"><span class="neg t-mal">Por resolver, 4</span><span class="sm mut">1 sin respuesta, 1 escribió de nuevo y 2 sin movimiento</span></span>${IC2.der(20)}</a>
    </div>
    <div style="padding: 18px 16px 0"><h2 class="dsp" style="font-size: 24px; line-height: 1.15">Conversaciones</h2></div>
    <nav class="pest p-pest" aria-label="Etapa"><a class="pest-a pest-on" href="#todas" aria-current="true">Todas<span class="pest-n tab">${N.atender + N.contacto + N.cerradas}</span></a><a class="pest-a" href="#poratender">Por atender<span class="pest-n tab">${N.atender}</span></a><a class="pest-a" href="#encontacto">En contacto<span class="pest-n tab">${N.contacto}</span></a></nav>
    <div class="p-herr"><div class="fila-bt"><button class="bt" type="button" style="padding: 0; width: 44px" aria-label="Buscar por nombre o tema">${IC2.lupa(19)}</button><button class="bt" type="button">${IC2.filtro(18)}Filtrar</button></div><button class="bt" type="button">${IC2.mas(18)}Agregar un cliente</button></div>
    <div class="gh"><h2 class="gh-t">Por atender<span class="gh-n tab">${N.atender} esperan la primera respuesta</span></h2></div>
    ${cartas(porAtender)}
    <div class="gh" style="border-top: 1px solid ${B.raya}"><h2 class="gh-t">En contacto<span class="gh-n tab">${N.contacto} conversaciones, ${mil(suma(enContacto))} en juego</span></h2></div>
    ${cartas(enContacto)}
    <div style="padding: 0 16px; border-top: 1px solid ${B.raya}"><button class="br-pl" type="button" aria-expanded="false"><span class="br-plt">Cerradas</span><span class="br-n">${N.cerradas} en estos 30 días</span><span class="br-plc">${IC2.abajo(16)}</span></button></div>
    <div class="pie" style="border-top: 1px solid ${B.raya}"><span>Tito resolvió solo otros ${N.tito} chats. Están en Tito.</span><span>Chat y correo, leídos hace 12 min.</span></div>
  </section>
</main></div>`;
const fichaTel = `<div class="pg tel">
<div class="fondo" aria-hidden="true">${barraTel(B, VISTAS, 'Bandeja', 'Qué ver')}<div class="p-cab" style="background: ${B.banda}; color: ${B.bandaT}"><div><div class="dsp p-tit">Últimos 30 días</div><p class="sm p-clima" style="color: ${B.bandaT2}">${IC2.chat(16)}<span>Sitio web, Instagram, Messenger y correo.</span></p></div></div><span class="velo"></span></div>
<section class="hj" role="dialog" aria-label="Conversación con ${QUIEN}">
  <span class="asa"></span>
  <div class="hj-x"><button class="ib" type="button" aria-label="Cerrar">${IC2.equis(20)}</button></div>
  ${tarjetaConv({ pc: false })}
</section>
</div>`;

export const paginas = {
  'Hibrido-mensajes': { css, html: barraMen(pagina('mensajes', TOP, bandaBandeja, cuerpoBandeja)), meta: { archivo: 'Hibrido-mensajes', titulo: 'Mensajes, híbrido: bandeja', w: 1440, pagina: true } },
  'Hibrido-mensajes-equipos': { css, html: barraMen(pagina('mensajes', TOP, bandaEquipos, cuerpoEquipos)), meta: { archivo: 'Hibrido-mensajes-equipos', titulo: 'Mensajes, híbrido: equipos', w: 1440, pagina: true } },
  'Hibrido-mensajes-tito': { css, html: barraMen(pagina('mensajes', TOP, bandaTito, cuerpoTito)), meta: { archivo: 'Hibrido-mensajes-tito', titulo: 'Mensajes, híbrido: Tito', w: 1440, pagina: true } },
  'Hibrido-tel-mensajes': { css: cssRM, html: `<div class="pg movil">
${linT(barraTel(B, VISTAS, 'Bandeja', 'Qué ver'))}
${bandaTel}
${linT(cuerpoTel)}
${linT(navTel('mensajes'))}
</div>`, meta: { archivo: 'Hibrido-tel-mensajes', titulo: 'Mensajes en teléfono, híbrido', w: 390 } },
  'Hibrido-tel-conversacion': { css: cssRM, html: `<div class="pg movil">${linT(fichaTel)}</div>`, meta: { archivo: 'Hibrido-tel-conversacion', titulo: 'Mensajes en teléfono, híbrido: la conversación', w: 390 } },
};
export { EQS, GENTE };
