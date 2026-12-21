// Mensajes in the hybrid. Today's app has five places for the same conversations (Por repartir, Todos los equipos, one
// list per team, Todas, Tito), each with its own card and its own buttons. Here: one list with status tabs (Bandeja), one
// card for the selected conversation, the teams and the money on their own page (Equipos), and the chatbot on its own
// page (Tito). Nobody here is real except the team that answers.
import { C, IC, IC2, T, esc, mil, pesos, css, cssZf, enLinea, lin, hoja, vistasNav, heroe, marcha, banda, elegir, grafica, pilas, trazo, tabs, chips, panel, pagina } from './mz.mjs';
import { css as cssRM } from './reservas-m.mjs';
import { marcos as RTEL } from '../u/r-tel.mjs';
import { TEMA, barraTel, navTel } from '../u/base.mjs';
import { CV as V } from './datos.mjs';
import { gancho } from './dia.mjs';

const GRIS = '#8a8377';
export const EQ = { eventos: ['Eventos', C.ladrillo, 'Luis Quezada y Melanie Harris'], visitas: ['Visitas y operadores', C.ciruela, 'Diana González'], reservas: ['Reservas', C.teal, 'Diana González'],
  vinos: ['Vino y mayoreo', C.ocre, 'José Luis Zamora y Carlos Tapia'], prensa: ['Marketing y prensa', GRIS, 'Diana González'], otros: ['Otros', GRIS, 'Diana González'], proveedores: ['Proveedores', GRIS, 'Eric Maycotte'] };
const ST = { tarde: ['e-mal', 'equis', 'Sin respuesta'], nueva: ['', 'reloj', 'Por atender'], denuevo: ['e-mal', 'chat', 'Escribió de nuevo'], contactado: ['e-mesa', 'punto', 'Contactado'], propuesta: ['e-mesa', 'punto', 'Propuesta enviada'],
  seguimiento: ['e-mesa', 'punto', 'En seguimiento'], ganada: ['e-ok', 'palomita', 'Ganada'], perdida: ['e-gris', 'prohibido', 'Perdida'], resuelta: ['e-gris', 'palomita', 'Resuelta'], ignorada: ['e-gris', 'prohibido', 'Ignorada'] };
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
const suma = (xs) => xs.reduce((a, x) => a + (x.valor || 0), 0);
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
// Built from the period's conversations (CV in ./datos.mjs: the app's /api/conversaciones through
// adaptarConversaciones, or ../mensajes-muestra.mjs, which is what the approved frames show).
const cuantas = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
// "4 ganadas, 2 perdidas y 8 resueltas", leaving out what is zero
const yLista = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);
const cierresTxt = ({ ganadas, perdidas, resueltas }) => yLista([[ganadas, 'ganada', 'ganadas'], [perdidas, 'perdida', 'perdidas'], [resueltas, 'resuelta', 'resueltas']].filter(([n]) => n).map(([n, a, b]) => cuantas(n, a, b)));
const TOPV = { nota: V.leido };
const cabV = (b2) => banda({ nav: vistasNav(VISTAS, 'Bandeja', buscar), icono: IC.chat(18), linea: `${V.canales} Lo abierto se queda aquí hasta que alguien lo cierra.`, titulo: V.titulo, tituloExtra: elegir('Elegir otro periodo: 7, 30 o 90 días'), b2 });
const filasDe = (st) => V.filas.filter((x) => (st === 'atender' ? ['tarde', 'nueva'].includes(x.st) : st === 'cerradas' ? x.cerrada : !x.cerrada && !['tarde', 'nueva'].includes(x.st)));
const vAtender = filasDe('atender'), vContacto = filasDe('contacto'), vCerradas = filasDe('cerradas');
const PEST = V.pestana || 'Todas', SEL = V.sel;
const nombreCorto = (x) => x.duenoCorto || '–';
const estado = (x) => { const [cls, ico, t] = ST[x.st]; return `<div class="c-e ${cls}">${IC[ico](16)}${t}</div>${x.d ? `<div class="c-s${x.av ? ' z-av' : ''}">${esc(x.d)}</div>` : ''}`; };
const fila = (x, u) => { const sel = SEL && x.id === SEL.id;
  return `<div class="l-f hb-f${u ? ' l-u' : ''}${x.cerrada ? ' hecha' : ''}${sel ? ' hb-sel' : ''}" role="listitem"${sel ? ' aria-current="true"' : ''}${gancho('id', x.id)}>
<div class="l-c m0"><div class="z-fecha cif tab"${x.cerrada ? ` style="color: ${C.muted}"` : ''}>${x.dia}</div><div class="c-s tab">${x.hora}</div></div>
<div class="l-c m1"><div class="c-n">${esc(x.nombre)}</div><div class="c-s">${esc(x.canal)}</div></div>
<div class="l-c m2"><div class="z-q">${esc(x.quiere)}</div></div>
<div class="l-c m3"><div class="c-t"><span class="sw" style="background: ${(EQ[x.eq] || EQ.otros)[1]}"></span>${esc(x.tema)}</div></div>
<div class="l-c m4"><div class="z-due">${esc(nombreCorto(x))}</div></div>
<div class="l-c m5"><div class="z-val tab">${x.valor ? mil(x.valor) : '–'}</div></div>
<div class="l-c m6">${estado(x)}</div>
<div class="l-c m7"><div class="hb-ir${sel ? ' hb-ir-on' : ''}">${IC.der(18)}</div></div>
</div>`; };
const filas = (xs) => xs.map((x, i) => fila(x, i === xs.length - 1)).join('\n');

// The card of the selected conversation: who, what to do now, who has it and how it is going, then what we know.
const paso = (e, v) => `<div class="tl-p"><span class="tl-d${v ? ' tl-si' : ''}"></span><span class="tl-e">${e}</span><span class="tl-v tab">${v || '–'}</span></div>`;
const s = (e, v) => `<div class="fi-s"><span class="eti">${e}</span>${v}</div>`;
// Links in a message read short (Eric, 20 Dec 2026): what they are, the whole address behind them.
const ligaCorta = (u) => { try { const x = new URL(u);
  if (/opentable\./.test(x.hostname)) return 'Reservar en OpenTable';
  if (/dosbuhos\.com$/.test(x.hostname) && /^\/menu\/?$/.test(x.pathname)) return 'Ver el menú';
  if (/google\./.test(x.hostname) && /maps/.test(x.hostname + x.pathname)) return 'Cómo llegar';
  const t = x.hostname.replace(/^www\./, '') + (x.pathname.length > 1 ? x.pathname.replace(/\/$/, '') : ''); return t.length > 34 ? `${t.slice(0, 33)}…` : t; } catch { return u; } };
const conLigas = (h) => h.replace(/https?:\/\/[^\s<>"]+[^\s<>".,;:!?)]/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${esc(ligaCorta(u.replace(/&amp;/g, '&')))}</a>`);
const msg = (quien, t, nos, meta) => `<div class="zf-m${nos ? ' zf-m-n' : ''}"><span class="sm mut">${esc(quien)}${meta ? `<span style="font-weight: 400">, ${esc(meta)}</span>` : ''}</span><span class="zf-b${nos ? ' zf-b-n' : ''}">${conLigas(esc(t))}</span></div>`;
const CH = { tarde: ['c-mal', 'equis', 'Sin respuesta'], nueva: ['c-gr', 'reloj', 'Por atender'], denuevo: ['c-mal', 'chat', 'Escribió de nuevo'], contactado: ['c-pr', 'punto', 'Contactado'], propuesta: ['c-pr', 'punto', 'Propuesta enviada'],
  seguimiento: ['c-pr', 'punto', 'En seguimiento'], ganada: ['c-ok', 'palomita', 'Ganada'], perdida: ['c-gr', 'prohibido', 'Perdida'], resuelta: ['c-gr', 'palomita', 'Resuelta'], ignorada: ['c-gr', 'prohibido', 'Ignorada'] };
const ICB = { wa: 'chat', tel: 'tel', canal: 'externo', correo: 'correo', enviar: 'correo' };
// The reply, in the app: written in place or by Claude with what Tito knows, kept by itself, and sent the way the
// person wrote (WhatsApp with the text in it, the email's own thread, Meta's inbox). The frames have none.
// The other actions go stacked full width: side by side they ran into each other in the narrow panel (Eric, 16 Dec).
const respuestaConv = (x, { pc, bt, tam }) => { const R = x.respuesta, P = R.principal;
  // R.otro: a second way to answer (Instagram or Messenger past Meta's 24 hours: copy and open the app); it copies too,
  // so it takes Copiar's place. P.bloqueado: the main way is drawn but can't be used now (grey); the note says why.
  // Mejorar con Claude: the team's own short reply fleshed out, same message (Eric, 21 Dec 2026)
  const otros = [R.texto ? 'Otra versión' : 'Escribir con Claude', 'Mejorar con Claude', ...(R.otro ? [R.otro.texto] : P && P.tipo !== 'copiar' ? ['Copiar'] : []), ...(R.abrirCorreo ? ['Abrir el correo'] : []), ...(R.llamar ? ['Llamar'] : [])];
  return `<div style="display: flex; flex-direction: column; gap: 8px">
    <div class="zf-fila"><span class="eti">Respuesta</span><span class="sm mut">Se guarda sola</span></div>
    <div class="zf-area">${esc(R.texto || '')}</div>${P ? `
    <div class="fila-bt"><button class="${bt} bt-p" type="button"${P.bloqueado ? ' disabled aria-disabled="true" style="opacity: .45; cursor: not-allowed"' : ''}>${IC2[ICB[P.tipo] || 'copiar'] ? IC2[ICB[P.tipo] || 'copiar'](tam) : ''}${esc(P.texto)}</button></div>` : ''}
    <div class="fila-bt" style="flex-direction: column; align-items: stretch">${otros.map((t) => `<button class="${bt}" type="button" style="width: 100%">${t === 'Llamar' ? IC2.tel(tam) : R.otro && t === R.otro.texto ? IC2.externo(tam) : ''}${t}</button>`).join('')}</div>
  </div>
  ${R.nota ? `<p class="sm mut" style="margin-top: -8px">${esc(R.nota)}</p>` : ''}`; };
export const tarjetaConv = (x, { pc = true } = {}) => { const [cls, ico, t] = CH[x.st] || CH.nueva, tam = pc ? 16 : 17, bt = `bt${pc ? ' bt-d' : ''} bt-x`, ir = pc ? '' : ' style="display: inline-flex; align-items: center; min-height: 44px"';
  const boton = (b, p) => `<button class="${bt}${p ? ' bt-p' : ''}" type="button">${IC2[ICB[b.tipo] || 'externo'](tam)}${esc(b.texto)}</button>`;
  const [b0, ...bs] = x.botones || [];
  return `<div class="fi">
  <div class="fi-cab"><span class="fi-cu"><span class="fig fi-hora">${x.dia}</span><span class="sm mut">${x.hora}, por ${esc(x.canal)}</span></span><span class="chip ${cls}">${IC2[ico](14)}${t}</span></span></div>
  <h2 class="dsp fi-nom">${esc(x.nombre)}</h2>
  <div class="fi-meta"><span class="kd"><span class="kd-s" style="background: ${(EQ[x.eq] || EQ.otros)[1]}"></span>${esc(x.tema)}</span>${(x.meta || []).join('')}</div>
  ${x.alerta ? `<div class="fi-ur"><span class="fi-ur-i">${IC2.alerta(18)}</span><p>${x.alerta}</p></div>\n  ` : ''}${x.quiere ? `<p class="zf-q">${esc(x.quiere)}</p>` : ''}
  ${x.respuesta ? respuestaConv(x, { pc, bt, tam }) : b0 ? `<div style="display: flex; flex-direction: column; gap: 8px">
    <div class="fila-bt">${boton(b0, true)}</div>${bs.length ? `
    <div class="fila-bt">${bs.map((b) => boton(b)).join('')}</div>` : ''}
  </div>
  ${x.nota ? `<p class="sm mut" style="margin-top: -8px">${esc(x.nota)}</p>` : ''}` : ''}
  <div>
    ${s('La tiene', `<div class="zf-fila" style="align-items: center"><span class="fi-v neg">${x.tiene && x.tiene.nombre ? esc(x.tiene.nombre) : 'Nadie todavía'}</span><a class="enl sm" href="#cambiar"${ir}>${x.tiene && x.tiene.nombre ? 'Pasar a otra persona' : 'Dársela a alguien'}</a></div>${x.tiene && x.tiene.por ? `<span class="sm mut">${esc(x.tiene.por)}</span>` : ''}`)}
    ${s('Recorrido', `<div class="tl"><span class="tl-l"></span>${(x.recorrido || []).map(([e, v]) => paso(e, v)).join('')}</div>`)}
    ${s('Etapa', `<div style="display: flex; flex-direction: column; gap: 8px; padding-top: 4px"><div class="zf-sel"><span>${esc(x.etapa)}</span>${IC2.abajo(16)}</div><div class="zf-in">Unas palabras de en qué quedó</div><div class="fila-bt"><button class="${bt}" type="button">Guardar</button></div></div>`)}
    ${x.conValor === false ? '' : s('Valor', x.valor ? `<div class="zf-fila" style="align-items: center"><span class="fi-v neg tab">${pesos(x.valor.n)}</span><a class="enl sm" href="#valor"${ir}>Cambiar</a></div>${x.valor.por ? `<span class="sm mut">${esc(x.valor.por)}</span>` : ''}` : `<div class="zf-fila" style="align-items: center"><span class="fi-v mut">Sin valor</span><a class="enl sm" href="#valor"${ir}>Poner un valor</a></div>`)}
    ${x.contacto && x.contacto.length ? s('Contacto', `<span class="fi-v tab">${x.contacto.map(esc).join('<br>')}</span>`) : ''}
    ${x.conoce ? s('Nos conoce', `<span class="fi-v">${esc(x.conoce)}</span>`) : ''}
    ${x.mensajes && x.mensajes.length ? s('Conversación', `<div class="zf-chat">
      ${x.mensajes.map(([q, t, n, m]) => msg(q, t, n, m)).join('\n      ')}
    </div>`) : x.sinMensajes ? s('Conversación', `<span class="fi-v">${esc(x.sinMensajes)}</span>`) : ''}
  </div>
</div>`; };


// ---------- The header's funnel (Eric, 16 Dec 2026, option B3): how far the period's leads got, then the open ones by team ----------
// Team colours on the dark band, validated (dataviz, dark, surface #444340); a lone pair is close for deutan, so the
// strip keeps 2px gaps and every colour has its name and count beside it.
const EQB = { eventos: ['Eventos', '#d96a93'], visitas: ['Visitas', '#9a78f0'], reservas: ['Reservas', '#22a3b2'], vinos: ['Vino', '#a49618'] }, EQB_OTRO = ['Otros', '#8d8a83'];
const BB = { papel: '#f1ecdf', tenue: '#c9c3b6', raya: '#5c5a55', vacio: '#56544f', dato: '#86d4dc', verde: '#a6d6b0', ambar: '#e9c47e' };
const ETAPAS = [['llegaron', 'llegaron', 'llegó'], ['contactadas', 'contactadas', 'contactada'], ['propuesta', 'con propuesta', 'con propuesta'], ['ganadas', 'ganadas', 'ganada']];
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '');
function embudoB({ ancho = false } = {}) {
  const E = V.embudo || {}, base = (E.llegaron || {}).n || 0, f = ancho ? 15 : 14.5;
  const filas = base ? ETAPAS.map(([k, muchas, una], i) => { const x = E[k] || { n: 0, valor: 0 }, prev = i ? (E[ETAPAS[i - 1][0]] || {}).n || 0 : 0;
    const der = [V.sinDinero || !i || !x.valor ? '' : mil(x.valor), i ? `<b style="color: ${BB.papel}">${pct(x.n, prev)}</b>` : ''].filter(Boolean).join(' · ');
    return `<div style="display: flex; flex-direction: column; gap: 4px"><div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: ${f}px"><span><b class="tab" style="font-size: 18px">${x.n}</b> ${x.n === 1 ? una : muchas}</span><span class="tab" style="color: ${BB.tenue}">${der}</span></div><div style="height: 12px; border-radius: 3px; background: ${BB.vacio}"><div style="height: 12px; width: ${((x.n / base) * 100).toFixed(1)}%; min-width: ${x.n ? 4 : 0}px; border-radius: 3px; background: ${i === 3 ? BB.verde : BB.dato}"></div></div></div>`; }).join('\n    ')
    : `<p style="font-size: 14.5px; color: ${BB.tenue}">No llegó nada que necesitara al equipo ${V.periodo}.</p>`;
  // open ones by team: the four sales teams, the rest folded into Otros
  const eqs = V.equipos || [], abiertas = eqs.reduce((a, [, n]) => a + n, 0), otros = eqs.filter(([k]) => !EQB[k]).reduce((a, [, n]) => a + n, 0);
  const piezas = [...eqs.filter(([k]) => EQB[k]).map(([k, n]) => [k, ...EQB[k], n]), ...(otros ? [['', ...EQB_OTRO, otros]] : [])];
  const tira = abiertas ? `<div style="display: flex; flex-direction: column; gap: 8px; padding-top: 12px; margin-top: 2px; border-top: 1px solid ${BB.raya}">
      <div style="font-size: 15px; font-weight: 650">${cuantas(abiertas, 'abierta', 'abiertas')}, por equipo</div>
      <div style="display: flex; gap: 2px; height: 10px" aria-hidden="true">${piezas.map(([, , c, n]) => `<div style="flex: ${n} 0 0; border-radius: 3px; background: ${c}"></div>`).join('')}</div>
      <div role="group" aria-label="Abiertas por equipo" style="display: flex; flex-wrap: wrap; gap: 2px 16px; font-size: 14px">${piezas.map(([k, t, c, n]) => `${k ? `<button type="button" data-eq="${k}" aria-label="Ver solo ${t}, ${cuantas(n, 'abierta', 'abiertas')}"` : '<span'} style="display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 0; border: 0; background: none; color: inherit; font: inherit; white-space: nowrap"><span style="width: 10px; height: 10px; border-radius: 3px; background: ${c}"></span>${t} <b class="tab">${n}</b>${k ? '</button>' : '</span>'}`).join('')}</div>
    </div>` : '';
  return `<div style="display: flex; flex-direction: column; gap: 10px${ancho ? '; flex: 1 1 520px; max-width: 700px' : ''}">
    <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px"><span style="font-size: 15px; font-weight: 650">Las que llegaron ${V.periodo}</span>${base ? `<span style="font-size: 13px; color: ${BB.tenue}">% que pasa</span>` : ''}</div>
    ${filas}
    ${tira}
  </div>`;
}
// Money with no movement in five days; a count only for those who do not see money.
const enfriaB = () => (V.sinMov ? `<a href="#enfriando" style="display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 12px; background: rgba(233, 196, 126, .14); border: 1px solid rgba(233, 196, 126, .45); color: ${BB.papel}; text-decoration: none"><span style="flex: 1"><span style="display: block; font-size: 15.5px; font-weight: 650; color: ${BB.ambar}">Se está enfriando${!V.sinDinero && V.enfria ? `: ${mil(V.enfria)}` : ''}</span><span style="display: block; font-size: 13px; color: ${BB.tenue}">${cuantas(V.sinMov, 'conversación', 'conversaciones')} sin movimiento hace más de 5 días</span></span>${IC2.der(18)}</a>` : '');
const heroeB = () => (V.sinDinero ? [V.abiertas, V.abiertas === 1 ? 'conversación abierta' : 'conversaciones abiertas', `${V.atender} ${V.atender === 1 ? 'espera' : 'esperan'} respuesta, ${V.contacto} en contacto.`]
  : [mil(V.juego), `en juego, ${cuantas(V.abiertas, 'conversación abierta', 'conversaciones abiertas')}`, V.conValor < V.abiertas ? `Valor estimado por Claude o puesto por el equipo. ${V.abiertas - V.conValor} sin valor todavía.` : 'Valor estimado por Claude o puesto por el equipo.']);

const bandaBandeja = cabV(`
    <div class="izq" style="display: flex; flex-direction: column; gap: 22px; max-width: 470px">
      ${(([n, t, sub]) => `<div><div class="cif" style="font-size: 84px; line-height: .92; font-weight: 750; letter-spacing: -0.02em; white-space: nowrap">${n}</div><div style="font-size: 20px; font-weight: 650; margin-top: 10px">${t}</div><p style="font-size: 15px; color: ${BB.tenue}; margin-top: 3px">${sub}</p></div>`)(heroeB())}
      ${enfriaB()}
    </div>
    ${embudoB({ ancho: true })}`);

// The list's groups for the tab on screen. Todas shows the first closed ones and links to the rest.
const VACIO_G = { atender: 'Nadie espera la primera respuesta', contacto: 'Ninguna conversación en contacto', cerradas: `Ninguna se cerró ${V.periodo}` };
const grupos = (() => { const g = [];
  const at = ['Todas', 'Por atender'].includes(PEST) && !V.resolver, co = ['Todas', 'En contacto'].includes(PEST) && !V.resolver, ce = ['Todas', 'Cerradas'].includes(PEST) && !V.resolver;
  if (V.resolver) g.push([V.grupoResolver ? V.grupoResolver[0] : 'Por resolver', V.grupoResolver ? V.grupoResolver[1] : V.porResolver.sub, V.filas]);
  if (at && (vAtender.length || PEST === 'Por atender')) g.push(['Por atender', vAtender.length ? `${vAtender.length === 1 ? '1 persona espera' : `${vAtender.length} personas esperan`} la primera respuesta` : VACIO_G.atender, vAtender]);
  if (co && (vContacto.length || PEST === 'En contacto')) g.push(['En contacto', vContacto.length ? `${cuantas(vContacto.length, 'conversación', 'conversaciones')}${suma(vContacto) ? `, ${mil(suma(vContacto))} en juego` : ''}` : VACIO_G.contacto, vContacto]);
  if (ce && (vCerradas.length || PEST === 'Cerradas')) g.push([`Cerradas ${V.periodo}`, vCerradas.length ? cierresTxt(V.cerradasN) : VACIO_G.cerradas, vCerradas]);
  if (!g.length) g.push(['Por atender', VACIO_G.atender, []]);
  return g; })();
const masCerradas = PEST === 'Todas' && !V.resolver && V.conteos.cerradas > vCerradas.length;
const pieBandeja = [V.tito.solo ? [IC.chat(17), `Tito resolvió solo otros ${V.tito.solo} chats ${V.periodo}. Están en la página Tito.`] : null, V.otrosCorreos ? [IC.correo(17), `Otros ${cuantas(V.otrosCorreos, 'correo no pedía', 'correos no pedían')} respuesta: avisos, facturas y publicidad.`] : null].filter(Boolean);
const panelVacio = `<div class="fi"><p class="zf-q">Elige una conversación de la lista para ver qué pidió, quién la tiene y en qué quedó.</p></div>`;

// One filter row for the list (Eric, 16 Dec 2026: the tabs, two rows of team chips and Por resolver in the panel were a
// mess). The states are tabs, Por resolver first with its count in red; the team and the order are two lists at the end
// of the same row.
// The filters sit on the tabs' own row, right-aligned and quiet (Eric, 17 Dec 2026: not two rows): a small label and a
// borderless list, the way a mail or CRM inbox does it.
const selF = (aria, etiqueta, ops, on) => `<label style="display: inline-flex; align-items: center; gap: 6px; min-height: 44px; font: 600 14px/1.2 Archivo, system-ui, sans-serif; color: #69635a; white-space: nowrap; cursor: pointer">${etiqueta}<select aria-label="${aria}" style="width: auto; max-width: 10.5em; text-overflow: ellipsis; flex: none; font: 700 14px/1.2 Archivo, system-ui, sans-serif; min-height: 36px; padding: 0 4px; border: 0; border-radius: 6px; background: transparent; color: #1c1a18; cursor: pointer">${ops.map(([v, t]) => `<option value="${v}"${v === on ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
const filtrosBandeja = `<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0 20px; border-bottom: 1px solid ${C.raya || '#dcd6c8'}">
      <nav class="tabs" aria-label="Estado" style="border-bottom: 0">${[['Por resolver', V.porResolver.n], ['Todas', V.conteos.todas], ['Por atender', V.conteos.atender], ['En contacto', V.conteos.contacto], ['Cerradas', V.conteos.cerradas]].map(([t, n]) => { const on = V.resolver && !V.grupoResolver ? t === 'Por resolver' : !V.resolver && t === PEST;
        return `<a class="tab-a${on ? ' tab-on' : ''}" href="#${esc(t)}"${on ? ' aria-current="true"' : ''}>${t}${n == null ? '' : t === 'Por resolver' ? (n ? `<span class="hb-n tab">${n}</span>` : '') : `<span class="tab-n">${n}</span>`}</a>`; }).join('')}</nav>
      <div role="group" aria-label="Filtros" style="display: flex; gap: 4px 14px; align-items: center; margin-left: auto">${selF('Equipo', 'Equipo', [['', 'Todos'], ...V.equipos.map(([k, n]) => [k, `${(EQ[k] || EQ.otros)[0]} (${n})`])], V.equipo)}${V.resolver ? '' : selF('Orden de la lista', 'Orden', [['nuevas', 'Nuevas primero'], ['antiguas', 'Antiguas primero']], V.orden || 'nuevas')}</div>
    </div>`;
const cuerpoBandeja = `<main class="cuerpo" style="padding-bottom: 48px">
<div class="dos" style="gap: 32px 36px">
  <section class="libro" aria-label="Conversaciones">
    <h2 class="h2 bodoni bodoni-t libro-t hb-tit">Conversaciones</h2>
    ${filtrosBandeja}
    <div class="caja"><div class="lista" role="list" style="min-width: 860px">
      <div class="l-cab hb-f" aria-hidden="true">${['Llegó', 'Quién', 'Qué quiere', 'Tema', 'La tiene', 'Valor', 'Etapa', ''].map((t, k) => `<div class="l-c m${k}">${t}</div>`).join('')}</div>
${grupos.map(([t, n, xs], i) => `      <h3 class="grupo"${i ? '' : ' style="padding-top: 16px"'}>${t}<span class="grupo-n">${n}</span></h3>
${filas(xs)}`).join('\n')}
    </div></div>
    ${masCerradas ? `<div class="z-mas"><a class="enl" href="#cerradas">Ver las ${V.conteos.cerradas} cerradas</a></div>` : ''}
    ${pieBandeja.length ? `<div class="pie-l">
${pieBandeja.map(([i, t]) => `      <div class="pie-f"><span class="c-oi">${i}</span><span>${t}</span></div>`).join('\n')}
    </div>` : ''}
  </section>

  ${panel(SEL ? `Conversación con ${esc(SEL.nombre)}` : 'Conversación', [['Conversación']], lin(SEL ? tarjetaConv(SEL) : panelVacio))}
</div>
</main>`;

// ---------- Equipos ----------
// From the report when there is one (V.equiposPag, built by app/adaptar.js); the sample below otherwise. Only
// management and administration see this page.
const EP_MUESTRA = { dinero: true, juego: N.juego, conValor: N.conValor, ganado: N.ganado, perdido: N.perdido, ganadas: N.ganadas, perdidas: N.perdidas, resueltas: N.resueltas, periodo: 'en 30 días',
  juegoSub: `En ${N.conValor} conversaciones abiertas. Dos de más de $300 mil hacen ${mil(900000)}.`,
  dice: 'Eventos tiene 91% del dinero en juego. Eventos es el que más tarda en dar la primera respuesta: 26 h.',
  filas: [['eventos', 1, '2 días', true, 3, 1174000, 160000, 425000, '26 h', true], ['visitas', 1, 'hoy', false, 2, 73400, 7850, 0, '3 h', false], ['vinos', 1, 'hoy', false, 1, 31200, 0, 0, '9 h', false], ['reservas', 0, '', false, 2, 13800, 11200, 0, '2 h', false], ['prensa', 0, '', false, 1, 0, 0, 0, '5 h', false]]
    .map(([k, esperan, vieja, viejaMal, contacto, juego, ganado, perdido, primera, primeraMal]) => ({ k, esperan, vieja, viejaMal, contacto, juego, ganado, perdido, primera, primeraMal })),
  temas: [['Eventos', 1174000, 160000, 425000], ['Enoturismo', 17400, 7850, 0], ['Operadores', 56000, 0, 0], ['Vino mayoreo', 24000, 0, 0], ['Restaurante', 13800, 11200, 0], ['Vino menudeo', 7200, 0, 0]],
  gente: [['Diana González', 'Visitas, Reservas, Prensa', 6, 1, '1 escribió de nuevo', 9, 'mal'], ['Luis Quezada', 'Eventos', 3, 1, '1 lleva 2 días sin respuesta', 3, 'mal'], ['José Luis Zamora', 'Vino y mayoreo', 2, 1, '1 lleva 8 días sin movimiento', 0, 'av'], ['Melanie Harris', 'Eventos', 1, 0, '', 1, '']],
  canales: [['Correo', 38, 14], ['Instagram', 24, 7], ['Sitio web', 21, 4], ['Messenger', 4, 1]] };
const EP = V.equiposPag || EP_MUESTRA;
const d = (v) => (v ? mil(v) : '–');
const tablaEquipos = EP.filas.length ? `<div class="desl"><table class="t" style="min-width: ${EP.dinero ? 900 : 640}px">
  <thead><tr><th style="width: 25%">Equipo</th><th class="n" style="width: 11%">Esperan respuesta</th><th style="width: 12%">La que más lleva</th><th class="n" style="width: 9%">En contacto</th>${EP.dinero ? '<th class="n" style="width: 10%">En juego</th><th class="n" style="width: 10%">Ganado</th><th class="n" style="width: 9%">Perdido</th>' : ''}<th class="n" style="width: 9%">Primera respuesta</th><th class="u" style="width: 5%"></th></tr></thead>
  <tbody>${EP.filas.map((x) => `<tr><th><span class="kd neg"><span class="kd-s" style="background: ${(EQ[x.k] || EQ.otros)[1]}"></span>${(EQ[x.k] || EQ.otros)[0]}</span><span class="sm mut" style="display: block">${(EQ[x.k] || EQ.otros)[2]}</span></th>
    <td class="n"><span class="fig${x.esperan ? '' : ' mut'}" style="font-size: 19px">${x.esperan}</span></td><td>${x.viejaMal ? `<span class="chip c-mal">${IC2.equis(14)}${x.vieja}</span>` : x.vieja || '<span class="mut">–</span>'}</td><td class="n tab">${x.contacto}</td>${EP.dinero ? `<td class="n tab neg">${d(x.juego)}</td><td class="n tab">${d(x.ganado)}</td><td class="n tab">${d(x.perdido)}</td>` : ''}<td class="n tab${x.primeraMal ? ' t-mal neg' : ''}">${x.primera}</td>
    <td class="u" style="text-align: right">${x.esperan ? `<a class="enl sm" href="#equipo-${x.k}">Ver</a>` : ''}</td></tr>`).join('')}</tbody>
</table></div>` : '<p class="mod-p">Nada abierto ni cerrado en este periodo.</p>';
const maxT = Math.max(1, ...EP.temas.map(([, j, g, p]) => j + g + p));
const barrasTema = EP.temas.length ? `<div>${EP.temas.map(([n, j, g, p], i) => `<div class="zf-bar"${i ? '' : ' style="border-top: 0"'}><span class="zf-bar-e">${n}</span><span class="zf-bar-t">${[[j, T.dato], [g, T.s[4]], [p, T.d[1]]].filter(([v]) => v).map(([v, c]) => `<span class="zf-bar-b" style="width: ${Math.max(0.6, (v / maxT) * 100).toFixed(1)}%; background: ${c}; box-shadow: inset 0 0 0 1px ${T.borde}"></span>`).join('')}</span><span class="zf-bar-v tab">${mil(j + g + p)}</span></div>`).join('')}</div>
<div class="ley"><span class="ley-i"><span class="sw" style="background: ${T.dato}"></span>En juego</span><span class="ley-i"><span class="sw" style="background: ${T.s[4]}"></span>Ganado ${EP.periodo}</span><span class="ley-i"><span class="sw" style="background: ${T.d[1]}"></span>Perdido</span></div>` : '<p class="mod-p">Ninguna conversación tiene valor todavía.</p>';
const maxC = Math.max(1, ...EP.canales.map(([, t]) => t));
const barrasCanal = EP.canales.length ? `<div>${EP.canales.map(([n, tot, per], i) => `<div class="rk"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="rk-1"><span class="rk-n">${n}</span><span class="rk-v tab">${tot}</span></div><span class="ln-b"><span class="ln-s" style="width: ${((per / maxC) * 100).toFixed(1)}%; background: ${T.dato}"></span><span class="ln-s" style="width: ${(((tot - per) / maxC) * 100).toFixed(1)}%; background: ${T.d[1]}"></span></span></div>`).join('')}</div>
<div class="ley"><span class="ley-i"><span class="sw" style="background: ${T.dato}"></span>Necesitó a alguien</span><span class="ley-i"><span class="sw" style="background: ${T.d[1]}"></span>No hizo falta</span></div>` : '<p class="mod-p">Nada llegó en este periodo.</p>';
const tablaGente = EP.gente.length ? `<div class="desl"><table class="t" style="min-width: 600px">
  <thead><tr><th style="width: 32%">Quién</th><th class="n" style="width: 12%">Abiertas</th><th class="n" style="width: 13%">Por atender</th><th style="width: 29%; padding-left: 16px">Ojo</th><th class="n u" style="width: 14%">Cerró ${EP.periodo}</th></tr></thead>
  <tbody>${EP.gente.map(([n, e, ab, pa, ojo, ce, c]) => `<tr><th><span class="neg">${esc(n)}</span><span class="sm mut" style="display: block">${esc(e)}</span></th><td class="n tab neg">${ab}</td><td class="n tab${pa ? '' : ' mut'}">${pa}</td><td style="padding-left: 16px"${ojo ? ` class="t-${c} neg"` : ' class="mut"'}>${ojo || '–'}</td><td class="n tab u">${ce}</td></tr>`).join('')}</tbody>
</table></div>` : '<p class="mod-p">Nadie tiene conversaciones asignadas.</p>';
const totC = EP.ganadas + EP.perdidas + EP.resueltas;
const cierres = totC ? `<div class="ln-b" role="img" aria-label="${cuantas(EP.ganadas, 'ganada', 'ganadas')}, ${cuantas(EP.perdidas, 'perdida', 'perdidas')}, ${cuantas(EP.resueltas, 'resuelta', 'resueltas')}"><span class="ln-s" style="width: ${(EP.ganadas / totC) * 100}%; background: ${T.s[4]}"></span><span class="ln-s" style="width: ${(EP.perdidas / totC) * 100}%; background: ${T.d[1]}"></span><span class="ln-s" style="width: ${(EP.resueltas / totC) * 100}%; background: ${T.s[0]}"></span></div>
<div>${[['Ganadas', EP.ganadas, EP.dinero ? pesos(EP.ganado) : '', T.s[4]], ['Perdidas', EP.perdidas, EP.dinero ? pesos(EP.perdido) : '', T.d[1]], ['Resueltas', EP.resueltas, 'solo eran consultas', T.s[0]]].map(([n, c, v, col], i) => `<div class="ln-g"${i ? '' : ' style="border-top: 0"'}><div class="ln-f"><span class="ln-n"><span class="sw" style="background: ${col}"></span><span class="neg">${n}</span></span><span class="ln-v tab">${c}</span><span class="sm mut tab" style="flex: none; min-width: 110px; text-align: right">${v}</span></div></div>`).join('')}</div>
<p class="sm mut">${EP.ganadas + EP.perdidas ? `De las ${EP.ganadas + EP.perdidas} que eran venta se ${EP.ganadas === 1 ? 'ganó 1' : `ganaron ${EP.ganadas}`}.` : 'Ninguna venta se cerró todavía.'}</p>` : `<p class="mod-p">Ninguna se cerró ${EP.periodo}.</p>`;

const bandaEquipos = cab('Equipos', EP.dinero ? heroe(`${(EP.juego / 1e6).toFixed(2)}<span class="z-heroe-u">millones</span>`, 'de pesos en juego', EP.juegoSub, { ancho: true })
  + heroe(`${Math.round(EP.ganado / 1000)}<span class="z-heroe-u">mil</span>`, `pesos ganados ${EP.periodo}`, `${EP.ganadas} ${EP.ganadas === 1 ? 'ganada' : 'ganadas'} y ${EP.perdidas} ${EP.perdidas === 1 ? 'perdida' : 'perdidas'} (${mil(EP.perdido)}). Valores estimados por Claude, salvo los que el equipo cambió.`, { ancho: true })
  : heroe(EP.filas.reduce((a, x) => a + x.esperan, 0), 'esperan respuesta', `${EP.filas.reduce((a, x) => a + x.contacto, 0)} en contacto.`, { ancho: true }),
  'Quién tiene qué, quién espera y el dinero que se persigue.');
const cuerpoEquipos = `<div class="z-hoja">
${hoja([
  [['1 1 100%', 'Por equipo', `<p class="mod-p">${EP.dice}</p>${tablaEquipos}`]],
  [['8 1 640px', EP.dinero ? 'Dinero por tema' : 'Quién tiene qué', EP.dinero ? barrasTema : tablaGente], ['4 1 320px', 'Cómo terminaron', cierres]],
  [['8 1 640px', EP.dinero ? 'Quién tiene qué' : 'Por dónde llegan', EP.dinero ? tablaGente : barrasCanal], ...(EP.dinero ? [['4 1 320px', 'Por dónde llegan', barrasCanal]] : [])],
])}
<p class="z-pie">Primera respuesta: la mediana desde que llega el mensaje hasta que alguien lo marca como contactado (contestar desde Pulso lo marca solo).</p>
</div>`;

// ---------- Tito ----------
const TP_MUESTRA = { nota: 4.2, cal: 46, bien: 33, medias: 7, mal: 6, conEquipo: 12, chats: 49, hace12: 3.7, leido: 'Leído de Chatbase hace 12 min.',
  sem: [3.7, 3.8, 3.6, 3.9, 4.0, 3.9, 4.1, 4.0, 4.2, 4.1, 4.3, 4.2], ejes: [[0, '28 sep'], [3, '19 oct'], [6, '9 nov'], [9, '30 nov'], [11, 'esta semana']],
  fallas: [['No sabía el dato', 5, '¿Cuánto cuesta una boda para 100 personas?', 'Agregar a lo que sabe Tito el rango por persona y que el detalle lo da el equipo de eventos.', 'cb:muestra-boda'],
    ['Debió pasar con el equipo', 4, 'Quiero cambiar mi reservación del sábado.', 'Cuando pidan cambiar o cancelar, que pida nombre y teléfono y avise a Reservas.', 'cb:muestra-cambio'],
    ['Respuesta demasiado larga', 3, '¿A qué hora abren?', 'Contestar el horario en una línea y ofrecer la liga para reservar.', 'cb:muestra-horario'],
    ['Contestó en otro idioma', 1, 'Do you allow dogs on the tour?', 'Contestar siempre en el idioma en que escriben.', 'cb:muestra-perros']],
  preg: [['Ubicación', 4.8, 5], ['Horarios', 4.7, 9], ['Reservas', 4.5, 14], ['Vinos y tienda', 4.1, 6], ['Precios', 3.6, 7], ['Eventos y grupos', 3.4, 5]],
  areas: [['Enoturismo', 19, 2], ['Restaurante', 12, 2], ['Eventos', 7, 3], ['Vino menudeo', 5, 1], ['Club', 3, 0], ['Otro', 3, 0]],
  malos: [['Sitio web', 'Vie 18', 'Preguntó el precio de una boda para 100 y no supo qué decir.', 'cb:muestra-boda'], ['Instagram', 'Jue 17', 'Quería cambiar su reservación del sábado; le mandó la liga para reservar.', 'cb:muestra-cambio'], ['Sitio web', 'Mié 16', 'Preguntó en inglés por los perros en la visita y contestó en español.', 'cb:muestra-perros']] };
const TP = V.titoPag || TP_MUESTRA;
// Each bad chat opens in the inbox, where the team can step in (Eric, 21 Dec 2026). app.js opens anything with data-id.
const abrir = (id) => (id ? `<a href="#/mensajes/c/${encodeURIComponent(id)}" data-id="${esc(id)}" style="display: inline-flex; align-items: center; min-height: 44px; color: ${T.acento}; font-weight: 650; text-decoration: none">Abrir la conversación</a>` : '');
const fallas = TP.fallas.length ? `<div>${TP.fallas.map(([t, n, cita, fix, id], i) => `<div class="zf-cita"${i ? '' : ' style="border-top: 0; padding-top: 0"'}${id ? ` data-id="${esc(id)}"` : ''}><div class="zf-fila"><span class="neg">${esc(t)}</span><span class="fig" style="font-size: 17px">${n}</span></div>${cita ? `<span class="sec">Tito dijo: “${esc(cita)}”</span>` : ''}${fix ? `<div class="zf-fix"><span class="eti">Arreglo sugerido</span><br>${esc(fix)}</div>` : ''}${abrir(id)}</div>`).join('')}</div>
<p class="sm mut">Nada se cambia solo: Eric revisa los arreglos antes de aplicarlos a Tito.</p>` : '<p class="mod-p">Claude no encontró fallas en los chats de este periodo.</p>';
const comoFue = TP.cal ? `<div class="ln-b" role="img" aria-label="${TP.bien} resolvió, ${TP.medias} a medias, ${TP.mal} no resolvió" style="height: 14px"><span class="ln-s" style="width: ${(TP.bien / TP.cal) * 100}%; background: ${T.s[3]}"></span><span class="ln-s" style="width: ${(TP.medias / TP.cal) * 100}%; background: ${T.s[0]}"></span><span class="ln-s" style="width: ${(TP.mal / TP.cal) * 100}%; background: ${T.d[1]}"></span></div>
<div>${[['Resolvió', TP.bien, 'calificación 4 o 5', T.s[3]], ['A medias', TP.medias, 'calificación 3', T.s[0]], ['No resolvió', TP.mal, 'calificación 1 o 2', T.d[1]]].map(([n, c, v, col], i) => `<div class="ln-g"${i ? '' : ' style="border-top: 0"'}><div class="ln-f"><span class="ln-n"><span class="sw" style="background: ${col}"></span><span class="neg">${n}</span></span><span class="ln-v tab">${c}</span><span class="sm mut" style="flex: none; min-width: 130px; text-align: right">${v}</span></div></div>`).join('')}</div>
<p class="sm mut">${TP.cal} chats calificados; saludos sueltos y spam no cuentan. El correo no lo contesta Tito.</p>` : '<p class="mod-p">Ningún chat calificado en este periodo.</p>';
const rango = (xs, max, fmt, sub, w = 128) => `<div>${xs.map(([n, v, x], i) => `<div class="zf-bar"${i ? '' : ' style="border-top: 0"'}><span class="zf-bar-e">${esc(n)}</span><span class="zf-bar-t"><span class="zf-bar-b" style="width: ${((v / max) * 100).toFixed(1)}%; background: ${T.dato}"></span></span><span class="zf-bar-v tab" style="width: 34px">${fmt(v)}</span><span class="sm mut" style="flex: none; width: ${w}px; text-align: right">${sub(x)}</span></div>`).join('')}</div>`;
const malos = TP.malos.length ? `<div>${TP.malos.map(([c, f, q, id], i) => `<div class="rk"${id ? ` data-id="${esc(id)}"` : ''}${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="rk-1"><span class="rk-n" style="font-weight: 400">${esc(q)}</span></div><div class="rk-2"><span>${esc(c)}, ${f}</span></div>${abrir(id)}</div>`).join('')}</div>` : '<p class="mod-p">Ninguno: todos los chats calificados resolvieron al menos a medias.</p>';
const maxA = Math.max(1, ...TP.areas.map(([, n]) => n));
// a week with no graded chat keeps the line at the week before (the first ones, at the first week with a grade)
const SEM_TITO = TP.sem.map((x, i, a) => x ?? [...a.slice(0, i)].reverse().find((v) => v != null) ?? a.find((v) => v != null) ?? 0);
const bandaTito = cab('Tito', `
    <div class="izq">
      ${heroe(TP.nota == null ? '–' : TP.nota.toFixed(1), 'de 5, la calificación de Tito', 'Claude revisa cada chat terminado: si la persona obtuvo lo que buscaba. Es sobre el asistente, no sobre el equipo.')}
      ${marcha([['Obtuvo lo que buscaba', TP.cal ? `${Math.round((TP.bien / TP.cal) * 100)}%` : '–', `${TP.bien} de ${TP.cal} chats`], ['No resolvió', TP.mal, 'calificación 1 o 2'], ['Pasaron con el equipo', TP.conEquipo, `de ${TP.chats} chats`], ['Hace 12 semanas', TP.hace12 == null ? '–' : TP.hace12.toFixed(1), 'de 5']])}
    </div>
    ${TP.sem.filter((x) => x != null).length > 1 ? grafica('Calificación promedio, semana a semana', [], trazo({ vals: SEM_TITO, min: Math.max(1, Math.floor(Math.min(...SEM_TITO) - 0.5)), max: 5, fmt: (v) => v.toFixed(1), ejes: TP.ejes, aria: 'Calificación promedio de Tito por semana, doce semanas' })) : ''}`,
  `El asistente del sitio web, Instagram y Messenger. ${TP.leido}`);
const cuerpoTito = `<div class="z-hoja">
${hoja([
  [['4 1 320px', 'Cómo contestó', `${comoFue}${TP.preg.length ? `<div style="border-top: 1px solid ${T.raya}; margin-top: 4px; padding-top: 16px; display: flex; flex-direction: column; gap: 12px"><h2 class="tit">Por tipo de pregunta</h2><p class="mod-p">Qué tan bien le sale cada una, de 1 a 5.</p>${rango(TP.preg, 5, (v) => v.toFixed(1), (x) => cuantas(x, 'chat', 'chats'), 64)}</div>` : ''}`], ['8 1 640px', 'Por qué no resolvió', fallas]],
  [['1 1 320px', 'Por tema de negocio', TP.areas.length ? `<p class="mod-p">Cuántos chats hubo y cuántos pasaron con el equipo.</p>${rango(TP.areas, maxA, (v) => v, (x) => (x ? `${x} con el equipo` : 'ninguno'))}` : '<p class="mod-p">Sin chats en este periodo.</p>'], ['1 1 320px', 'Los que no resolvió', `<p class="mod-p">Los chats con calificación 1 o 2.</p>${malos}`]],
])}
</div>`;

// ---------- phone ----------
const B = TEMA.beige, FR = RTEL.hoy(B, { w: 390 }), cssTelF = FR.css + cssZf(B), linT = (h) => enLinea(h, cssTelF);
// A conversation on the phone: when and its stage; who; what they want; topic, channel and value; who has it. No buttons:
// a tap opens the card as a sheet, where the reply and the update live.
const carta = (x, ultima) => { const [cls, ico, t] = CH[x.st];
  return `<div class="cd" role="listitem"${ultima ? ' style="border-bottom: 0"' : ''}${gancho('id', x.id)}>
  <a class="cd-a" href="#ficha" aria-label="${esc(`${x.nombre}, ${t}, ${x.tema}`)}">
    <span class="cd-1"><span class="cd-h"><span class="fig cd-hora">${x.dia}</span><span class="sm mut tab">${x.hora}</span></span><span class="chip ${cls}">${IC2[ico](14)}${t}</span></span>
    <span class="tit">${esc(x.nombre)}</span>
    <span class="sec">${esc(x.quiere)}</span>
    <span class="cd-meta"><span class="kd"><span class="kd-s" style="background: ${(EQ[x.eq] || EQ.otros)[1]}"></span>${esc(x.tema)}</span><span>${esc(x.canal)}</span>${x.valor ? `<span class="tab">${mil(x.valor)}</span>` : ''}</span>
  </a>
  <div class="zf-fila sm"><span><span class="mut">La tiene</span> <span class="neg">${x.dueno ? esc(x.dueno) : 'Nadie todavía'}</span></span><span class="${x.av ? 't-av neg' : ['tarde', 'denuevo'].includes(x.st) ? 't-mal neg' : 'mut'}" style="flex: none">${esc(String(x.d || '').replace(new RegExp(`^${(x.duenoCorto || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}, `), ''))}</span></div>
</div>`; };
const cartas = (xs) => `<div role="list">\n${xs.map((x, i) => carta(x, i === xs.length - 1)).join('\n')}\n</div>`;
const bandaTel = (() => { const [n, t, sub] = heroeB(); return `<section class="m-banda" aria-label="Cómo va la bandeja">
  <div>
    <div class="m-clima">${IC.chat(17)}<span>${V.canales}</span></div>
    <div class="m-titulo"><h1 class="m-titulo-t bodoni">${V.titulo}</h1><button class="m-titulo-b" type="button" aria-label="Elegir otro periodo: 7, 30 o 90 días">${IC.abajo(22)}</button></div>
  </div>
  <div><div class="cif" style="font-size: 60px; line-height: .95; font-weight: 750; letter-spacing: -0.02em">${n}</div><div style="font-size: 18px; font-weight: 650; margin-top: 6px">${t}</div><p style="font-size: 14px; color: ${BB.tenue}; margin-top: 2px">${sub}</p></div>
  <div style="padding-top: 12px; border-top: 1px solid ${BB.raya}">${embudoB()}</div>
  ${enfriaB()}
</section>`; })();
// The phone's list: what needs a person first, the tabs (closed ones fold under a button), the groups, the footnote.
const gruposTel = (() => { const g = [];
  if (V.resolver) return [[V.grupoResolver ? V.grupoResolver[0] : 'Por resolver', V.grupoResolver ? V.grupoResolver[1] : V.porResolver.sub, V.filas]];
  if (PEST === 'Cerradas') return [[`Cerradas ${V.periodo}`, vCerradas.length ? cierresTxt(V.cerradasN) : VACIO_G.cerradas, vCerradas]];
  if (PEST !== 'En contacto' && (vAtender.length || PEST === 'Por atender')) g.push(['Por atender', vAtender.length ? `${vAtender.length} ${vAtender.length === 1 ? 'espera' : 'esperan'} la primera respuesta` : VACIO_G.atender, vAtender]);
  if (PEST !== 'Por atender' && (vContacto.length || PEST === 'En contacto')) g.push(['En contacto', vContacto.length ? `${cuantas(vContacto.length, 'conversación', 'conversaciones')}${suma(vContacto) ? `, ${mil(suma(vContacto))} en juego` : ''}` : VACIO_G.contacto, vContacto]);
  if (!g.length) g.push(['Por atender', VACIO_G.atender, []]);
  return g; })();
const pestTel = [['Todas', V.conteos.todas, '#todas'], ['Por atender', V.conteos.atender, '#poratender'], ['En contacto', V.conteos.contacto, '#encontacto']];
const pestOn = V.resolver ? '' : PEST;
const cuerpoTel = `<div class="pg tel"><main>
  <section class="p-lista" aria-label="Conversaciones">
${V.porResolver.n && !V.resolver ? `    <div style="padding: 14px 16px 2px; display: flex; flex-direction: column; gap: 10px">
      <a class="p-brief" href="#porresolver">${IC2.alerta(22)}<span class="p-brief-t"><span class="neg t-mal">Por resolver, ${V.porResolver.n}</span><span class="sm mut">${V.porResolver.sub}</span></span>${IC2.der(20)}</a>
    </div>
` : ''}    <div style="padding: 18px 16px 0"><h2 class="dsp" style="font-size: 24px; line-height: 1.15">Conversaciones</h2></div>
    <nav class="pest p-pest" aria-label="Etapa">${pestTel.map(([t, n, h]) => `<a class="pest-a${t === pestOn ? ' pest-on' : ''}" href="${h}"${t === pestOn ? ' aria-current="true"' : ''}>${t}<span class="pest-n tab">${n}</span></a>`).join('')}</nav>
    <div class="p-herr"><div class="fila-bt"><button class="bt" type="button" style="padding: 0; width: 44px" aria-label="Buscar por nombre o tema">${IC2.lupa(19)}</button><button class="bt" type="button">${IC2.filtro(18)}Filtrar</button></div><button class="bt" type="button">${IC2.mas(18)}Agregar un cliente</button></div>
${gruposTel.map(([t, n, xs], i) => `    <div class="gh"${i ? ` style="border-top: 1px solid ${B.raya}"` : ''}><h2 class="gh-t">${t}<span class="gh-n tab">${n}</span></h2></div>
    ${cartas(xs)}`).join('\n')}
${PEST !== 'Cerradas' && !V.resolver && V.conteos.cerradas ? `    <div style="padding: 0 16px; border-top: 1px solid ${B.raya}"><button class="br-pl" type="button" aria-expanded="false"><span class="br-plt">Cerradas</span><span class="br-n">${V.conteos.cerradas} ${V.periodo}</span><span class="br-plc">${IC2.abajo(16)}</span></button></div>
` : ''}    <div class="pie" style="border-top: 1px solid ${B.raya}">${V.tito.solo ? `<span>Tito resolvió solo otros ${V.tito.solo} chats. Están en Tito.</span>` : ''}<span>${V.leido}.</span></div>
  </section>
</main></div>`;
const fichaTel = `<div class="pg tel">
<div class="fondo" aria-hidden="true">${barraTel(B, VISTAS, 'Bandeja', 'Qué ver')}<div class="p-cab" style="background: ${B.banda}; color: ${B.bandaT}"><div><div class="dsp p-tit">${V.titulo}</div><p class="sm p-clima" style="color: ${B.bandaT2}">${IC2.chat(16)}<span>${V.canales}</span></p></div></div><span class="velo"></span></div>
<section class="hj" role="dialog" aria-label="${SEL ? `Conversación con ${esc(SEL.nombre)}` : 'Conversación'}">
  <span class="asa"></span>
  <div class="hj-x"><button class="ib" type="button" aria-label="Cerrar">${IC2.equis(20)}</button></div>
  ${SEL ? tarjetaConv(SEL, { pc: false }) : panelVacio}
</section>
</div>`;

export const paginas = {
  'Hibrido-mensajes': { css, html: barraMen(pagina('mensajes', TOPV, bandaBandeja, cuerpoBandeja)), meta: { archivo: 'Hibrido-mensajes', titulo: 'Mensajes, híbrido: bandeja', w: 1440, pagina: true } },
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
// The CRM mock-ups (mz-crm.mjs) still draw from the sample rows in their original shape.
const EQS = [['eventos', 1, '2 días', 3, 1174000, 160000, 425000, '26 h'], ['visitas', 1, 'hoy', 2, 73400, 7850, 0, '3 h'], ['vinos', 1, 'hoy', 1, 31200, 0, 0, '9 h'], ['reservas', 0, '', 2, 13800, 11200, 0, '2 h'], ['prensa', 0, '', 1, 0, 0, 0, '5 h'], ['otros', 0, '', 0, 0, 0, 0, '4 h'], ['proveedores', 0, '', 0, 0, 0, 0, '1 día']];
const GENTE = [['Diana González', 'Visitas, Reservas, Prensa y Otros', 6, 1, '1 escribió de nuevo', 9, 'mal'], ['Luis Quezada', 'Eventos', 3, 1, '1 lleva 2 días sin respuesta', 3, 'mal'], ['José Luis Zamora', 'Vino y mayoreo', 2, 1, '1 lleva 8 días sin movimiento', 0, 'av'], ['Melanie Harris', 'Eventos', 1, 0, '', 1], ['Eric Maycotte', 'Proveedores', 0, 0, '', 1]];
export { EQS, GENTE };
