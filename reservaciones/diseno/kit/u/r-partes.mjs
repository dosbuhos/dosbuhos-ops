// Reservas, final version: the parts both the phone and the desktop use (the day's header, the booking card and row,
// the booking sheet, the pre-shift brief).
import { IC, esc, chip, tipo, pulso, TIPOS } from './base.mjs';
import { diaLargo, reloj, cuantos, MODO, gancho } from '../src/dia.mjs';
import { unDiaNormal, hayNormal } from '../src/dice.mjs';
import { vivas, urgentes, tranquilas, enMesa, atendidas, personas, avance, hoy, bins, LIBRES, porHoraRest, porHoraTour, otrosDias, sinReservaEnMesa, AHORA } from './r-datos.mjs';

export const cssR = (T) => `
.van { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.van-n { font-size: 40px; line-height: 1; }
.van-t { font-size: 17px; font-weight: 650; }
.pb { display: flex; gap: 2px; height: 10px; }
.pb-a { background: ${T.dato}; border-radius: 3px; }
.pb-b { border: 1.5px solid ${T.dato}; background: ${T.datoF}; border-radius: 3px; }
.pb-c { background: ${T.d[1]}; border-radius: 3px; box-shadow: inset 0 0 0 1px ${T.borde}; }
.dice { font-size: 15px; color: ${T.tinta2}; }

.cd { padding: 14px 16px 15px; border-bottom: 1px solid ${T.raya}; display: flex; flex-direction: column; gap: 10px; }
.cd-a { display: flex; flex-direction: column; gap: 4px; }
.cd-1 { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 26px; }
.cd-h { display: flex; align-items: baseline; gap: 12px; }
.cd-hora { font-size: 20px; line-height: 1.2; }
.cd-per { white-space: nowrap; }
.cd-mesa { font-weight: 650; white-space: nowrap; }
.cd-meta { display: flex; flex-wrap: wrap; gap: 2px 12px; font-size: 13px; color: ${T.tinta3}; }
.cd-s { display: flex; gap: 8px; color: ${T.tinta2}; }
.cd-si { flex: none; padding-top: 2px; color: ${T.tinta3}; }
.cd-que { color: ${T.tinta}; }
.gh { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px; padding: 6px 16px 0; }
.gh-t { display: inline-flex; align-items: baseline; gap: 8px; font-size: 13px; font-weight: 700; }
.gh-n { font-weight: 650; color: ${T.tinta3}; }
.otros { display: flex; align-items: center; gap: 12px; padding: 13px 16px; border-bottom: 1px solid ${T.raya}; color: ${T.tinta2}; }
.otros-t { flex: 1; min-width: 0; }
.pie { padding: 14px 16px 18px; display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: ${T.tinta3}; }

.fi { display: flex; flex-direction: column; gap: 16px; overflow-wrap: break-word; }
.fi-cab { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.fi-cu { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.fi-hora { font-size: 20px; line-height: 1.2; }
.fi-nom { font-size: 30px; line-height: 1.08; margin-top: -8px; }
.fi-meta { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 16px; margin-top: -8px; color: ${T.tinta2}; }
.fi-ur { padding: 12px 14px; border-radius: 10px; background: ${T.malF}; display: flex; gap: 10px; }
.fi-ur-i { flex: none; color: ${T.mal}; padding-top: 1px; }
.fi-se { display: flex; flex-direction: column; gap: 6px; }
.fi-s { padding-top: 14px; border-top: 1px solid ${T.raya}; display: flex; flex-direction: column; gap: 3px; }
.fi-v { color: ${T.tinta}; }
.fi-vis { display: flex; gap: 14px; font-size: 13px; color: ${T.tinta2}; padding-top: 2px; }
.fi-vf { width: 52px; }
.fi-vg { margin-left: auto; font-weight: 650; color: ${T.tinta}; }
.pf-ets { display: flex; flex-wrap: wrap; gap: 6px; margin-top: -6px; }
.pf-et { display: inline-flex; align-items: center; gap: 5px; min-height: 26px; padding: 0 10px; border-radius: 13px; background: ${T.hoja2}; color: ${T.tinta2}; font-size: 13px; font-weight: 650; }
.pf-alto { background: ${T.datoF}; color: ${T.acento}; }
.pf-l { color: ${T.tinta2}; }
.pf-e { font-weight: 650; color: ${T.tinta}; margin-right: 6px; }
.pf-u { margin-top: 6px; }
.tl { display: flex; position: relative; padding-top: 4px; }
.tl-l { position: absolute; left: 10%; right: 10%; top: 9px; height: 0; border-top: 1.5px solid ${T.raya2}; }
.tl-p { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; position: relative; text-align: center; }
.tl-d { width: 11px; height: 11px; border-radius: 50%; border: 1.5px solid ${T.raya2}; background: ${T.hoja}; display: block; }
.tl-si { background: ${T.tinta}; border-color: ${T.tinta}; }
.tl-e { font-size: 13px; color: ${T.tinta3}; }
.tl-v { font-size: 13px; font-weight: 650; }

.br { display: flex; flex-direction: column; }
.br-g { padding: 14px 0 4px; border-top: 1px solid ${T.raya}; display: flex; flex-direction: column; gap: 8px; }
.br-t { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 700; }
.br-n { font-weight: 650; color: ${T.tinta3}; }
.br-gp { padding: 0; }
.br-pl { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 44px; padding: 0; border: 0; background: transparent; color: ${T.tinta}; font-size: 13px; font-weight: 700; text-align: left; }
.br-plt { flex: none; }
.br-plc { margin-left: auto; color: ${T.tinta3}; display: inline-flex; }
.br-f { display: flex; flex-direction: column; gap: 1px; padding-bottom: 10px; }
.br-1 { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.br-q { font-weight: 650; }
.br-d { flex: none; font-size: 13px; color: ${T.tinta3}; white-space: nowrap; }
.br-x { color: ${T.tinta2}; }
.hh { display: flex; flex-direction: column; gap: 5px; }
.hh-f { display: flex; align-items: center; gap: 10px; font-size: 13px; }
.hh-e { flex: none; width: 40px; color: ${T.tinta3}; }
.hh-t { flex: 1; height: 10px; }
.hh-b { display: block; height: 10px; border-radius: 0 3px 3px 0; background: ${T.s[3]}; }
.hh-max { background: ${T.s[4]}; }
.hh-v { flex: none; width: 118px; color: ${T.tinta2}; }
`;

/** The day in one sentence and one bar: here already, booked and still to come, the walk-ins a normal Saturday still brings. */
export const comoVa = () => { const a = avance, w = (n) => `${((n / a.total) * 100).toFixed(1)}%`;
  return `<div class="van"><span class="fig van-n">${a.llegaron}</span><span class="van-t">de ${a.total} personas ya llegaron</span></div>
    <div class="pb" role="img" aria-label="${a.llegaron} ya llegaron, ${a.porLlegar} faltan con reservación, unas ${a.sinReserva} más ${hoy.tardias ? 'que aún no reservan' : 'sin reservación'}"><span class="pb-a" style="width: ${w(a.llegaron)}"></span><span class="pb-b" style="width: ${w(a.porLlegar)}"></span><span class="pb-c" style="width: ${w(a.sinReserva)}"></span></div>`; };
export const leyendaVa = (T) => `<div class="ley"><span class="ley-i"><span class="sw" style="background: ${T.dato}"></span>Ya llegaron</span><span class="ley-i"><span class="sw" style="background: ${T.datoF}; box-shadow: inset 0 0 0 1.5px ${T.dato}"></span>Faltan con reservación, ${avance.porLlegar}</span><span class="ley-i"><span class="sw" style="background: ${T.d[1]}"></span>${hoy.tardias ? 'Aún sin reservar' : 'Sin reservación'}, unas ${avance.sinReserva} más</span></div>`;
export const leyendaPulso = (T) => `<div class="ley"><span class="ley-i"><span class="sw" style="background: ${T.dato}"></span>Llegó con reservación</span><span class="ley-i"><span class="sw" style="background: ${T.d[2]}"></span>Sin reservación</span><span class="ley-i"><span class="sw" style="background: ${T.datoF}; box-shadow: inset 0 0 0 1.5px ${T.dato}"></span>Reservó y falta</span>${hayNormal ? `<span class="ley-i"><span class="sw" style="background: ${T.d[0]}"></span>${unDiaNormal}</span>` : ''}</div>`;
export const elPulso = (T, o) => pulso(T, { bins, ahora: AHORA, ...o });

const per = (n) => `<span class="cd-per"><span class="fig${n >= 6 ? ' gr' : ''}">${n}</span> ${n === 1 ? 'persona' : 'personas'}</span>`;
export const meta = (T, r) => [tipo(T, r.tipo, r.prepago ? `${TIPOS[r.tipo]}, ya pagó` : ''), r.visitas ? `<span>${r.visitas + 1}ª visita</span>` : '', r.origen === 'phone' ? '<span>Por teléfono</span>' : ''].filter(Boolean).join('');
export const senalFila = (s, n = 16) => `<div class="cd-s"><span class="cd-si${s.mal ? ' t-mal' : ''}">${IC[s.i](n)}</span><span>${esc(s.t)}</span></div>`;
/** A booking on the phone: time, party and table with the status; the name on its own row; what it is; what to know; what to do. */
export function tarjeta(T, r, { ultima = false } = {}) {
  const u = r.urge, estado = chip(r.st.c);
  return `<div class="cd" role="listitem"${ultima ? ' style="border-bottom: 0"' : ''}>
  <a class="cd-a" href="#ficha"${gancho('id', r.id)} aria-label="${esc(`${r.hora}, ${r.nombre}, ${cuantos(r.personas, 'persona', 'personas')}, ${r.mesa ? `mesa ${r.mesa}` : 'sin mesa'}, ${r.st.t}`)}">
    <span class="cd-1"><span class="cd-h"><span class="fig cd-hora">${r.hora}</span>${per(r.personas)}<span class="cd-mesa tab">${r.mesa || 'Sin mesa'}</span></span>${estado}</span>
    <span class="tit">${esc(r.nombre)}</span>
    <span class="cd-meta">${meta(T, r)}${u?.extra ? `<span class="t-mal neg">${u.extra}</span>` : ''}${!u && r.st.d === 'llega ahora' ? '<span class="neg sec">Llega ahora</span>' : ''}</span>
  </a>${r.senales.length ? `\n  <div>${r.senales.map((s) => senalFila(s)).join('')}</div>` : ''}${u?.hacer ? `\n  <p class="cd-que">${u.por} ${u.hacer}</p>` : ''}${u?.acc ? `\n  <div class="fila-bt">${u.acc.map(([i, t, p]) => `<button class="bt bt-x" type="button"${t === 'Confirmar' ? ' aria-label="Confirmar por WhatsApp"' : ''}>${IC[i](17)}${t}</button>`).join('')}</div>` : ''}
</div>`;
}

// What a returning guest is known for, beside their name: spend in the house's top tenth (the accent colour), the style
// they drink, and wine bought to take home.
const etiquetas = (r) => { const k = r.consumo || {}; if (!r.consumo && !r.anticipada) return '';
  // r.anticipada: a reward for booking ahead this booking earned (Reserva con tiempo), first, so the server sees it
  const e = [r.anticipada ? `<span class="pf-et pf-alto">${esc(r.anticipada)}</span>` : '', k.alto ? `<span class="pf-et pf-alto">${IC.estrella(14)}Alto consumo</span>` : '', k.estilo ? `<span class="pf-et">Prefiere ${k.estilo}</span>` : '', k.llevar ? '<span class="pf-et">Se lleva vino</span>' : ''].filter(Boolean);
  return e.length ? `<div class="pf-ets">${e.join('')}</div>` : ''; };
/** The card's "Consumo": this visit's check, then what earlier visits say (src/perfiles.js), amounts without IVA. */
const gasto = (r) => { const k = r.consumo, e = r.esta, o = [], l = (t, x) => `<span class="pf-l"><span class="pf-e">${t}</span>${esc(x)}.</span>`;
  if (e) o.push(`<span class="fi-v">Esta visita: <b class="tab">${e.total}</b>${e.pp ? `, ${e.pp} por persona` : ''}.</span>`);
  if (k && k.pp) o.push(`<span class="fi-v${e ? ' pf-u' : ''}"><b class="tab">${k.pp}</b> por persona ${k.visitas > 1 ? `en promedio, ${k.total} en ${k.visitas} visitas.` : 'en su visita anterior.'}</span>`);
  if (k && k.casa) o.push(`<span class="pf-l">${k.casa}</span>`);
  const u = k && k.ultima;
  if (u) { o.push(`<span class="fi-v pf-u">${u.cuando}: ${u.total}${u.personas ? ` para ${u.personas}` : ''}.</span>`);
    if (u.vinos) o.push(l('Vino', u.vinos)); if (u.platos) o.push(l('Comida', u.platos)); if (u.exp) o.push(l('Experiencia', u.exp)); }
  if (k && k.suyos) o.push(`<span class="pf-u">${l('Sus vinos', k.suyos)}</span>`);
  o.push('<span class="sm mut pf-u">Sin IVA, de las cuentas de Parrot que coinciden con su mesa.</span>');
  return o.join(''); };

/** The booking sheet (phone) or side panel (desktop): who it is, what to do, how to reach them, what we know. */
export function ficha(T, r, { pc = false } = {}) {
  const u = r.urge, paso = (e, v) => `<div class="tl-p"><span class="tl-d${v ? ' tl-si' : ''}"></span><span class="tl-e">${e}</span><span class="tl-v tab">${v || '–'}</span></div>`;
  const b = (i, t, p) => `<button class="bt${pc ? ' bt-d' : ''} bt-x${p ? ' bt-p' : ''}" type="button">${IC[i](pc ? 16 : 17)}${t}</button>`;
  const p0 = u?.acc?.find((a) => a[2]), principal = p0 && [p0[0], p0[1] === 'Confirmar' ? 'Confirmar por WhatsApp' : p0[1]];
  // on a day already served there is nobody to call: the only button opens the booking in OpenTable
  const pasado = MODO === 'pasado', abrir = principal && principal[0] === 'externo';
  // something to tidy, not something that needs a person now: amber, as its chip
  const tibia = r.st.c === 'sincerrar';
  const contacto = pasado ? [] : [r.tel && !(principal && principal[0] === 'chat') ? ['chat', 'WhatsApp'] : null, r.tel && !(principal && principal[0] === 'tel') ? ['tel', 'Llamar'] : null, r.correo ? ['correo', 'Correo'] : null].filter(Boolean);
  const filas = []; for (let i = 0; i < contacto.length; i += 2) filas.push(contacto.slice(i, i + 2));
  const s = (e, v) => `<div class="fi-s"><span class="eti">${e}</span>${v}</div>`;
  // a no-show before: its date when the earlier visits are known, the count otherwise
  const falto = r.falto ? ` <span class="t-mal neg">No llegó el ${r.falto}.</span>` : r.faltas ? ` <span class="t-mal neg">No llegó ${r.faltas === 1 ? 'una vez' : `${r.faltas} veces`}.</span>` : '';
  return `<div class="fi">
  <div class="fi-cab"><span class="fi-cu"><span class="fig fi-hora">${r.hora}</span><span class="sm mut">${MODO === 'hoy' ? 'hoy, ' : ''}${diaLargo}</span></span>${chip(r.st.c)}</div>
  <h2 class="dsp fi-nom">${esc(r.nombre)}</h2>
  <div class="fi-meta"><span><span class="fig${r.personas >= 6 ? ' gr' : ''}">${r.personas}</span> ${r.personas === 1 ? 'persona' : 'personas'}</span><span class="neg tab">${r.mesa ? `Mesa ${r.mesa}` : 'Sin mesa'}</span>${tipo(T, r.tipo)}</div>
  ${etiquetas(r)}
  ${u?.hacer ? `<div class="fi-ur"${tibia ? ` style="background: ${T.avisoF}"` : ''}><span class="fi-ur-i"${tibia ? ` style="color: ${T.aviso}"` : ''}>${IC.alerta(18)}</span><p>${u.por} <b>${u.hacer}</b></p></div>` : ''}
  ${r.senales.length ? `<div class="fi-se">${r.senales.map((x) => senalFila(x, 17)).join('')}</div>` : ''}
  <div style="display: flex; flex-direction: column; gap: 8px">
    ${principal ? `<div class="fila-bt">${b(principal[0], principal[1], true)}</div>` : ''}
    ${filas.map((f) => `<div class="fila-bt">${f.map(([i, t]) => b(i, t)).join('')}</div>`).join('\n    ')}
    ${(!r.tel || pasado) && !abrir ? `<div class="fila-bt">${b('externo', 'Abrir en OpenTable')}</div>` : ''}
  </div>
  ${principal && principal[0] === 'chat' ? `<p class="sm mut" style="margin-top: -8px">El mensaje sale escrito en ${r.ingles ? 'inglés' : 'español'}; lo puedes cambiar antes de mandarlo.</p>` : ''}
  <div>
    ${s('Contacto', r.tel || r.correo ? `<span class="fi-v tab">${[r.tel, r.correo].filter(Boolean).map(esc).join('<br>')}</span>` : '<span class="fi-v">Sin teléfono ni correo en OpenTable.</span>')}
    ${s('Reservó', `<span class="fi-v">${r.canal}${r.creada ? `, ${r.creada} (${r.ant})` : ''}.</span>`)}
    ${r.exp ? s('Pagó en línea', `<span class="fi-v">${esc(r.exp)}${r.pais ? `, con tarjeta de ${r.pais}` : ''}. No se cobra de nuevo.</span><span class="sm mut">Estimación: el pago coincide con esta reservación por hora${r.seg === 'unica' ? '' : ' y personas'}.</span>`) : ''}
    ${s('Nos conoce', r.visitas || r.faltas ? `<span class="fi-v">${r.visitas ? `${r.visitas + 1}ª visita.` : 'No ha venido antes.'}${r.ultima ? ` La última, el ${r.ultima}.` : ''}${falto}</span>${(r.antes || []).map(([f, p, m, x, g]) => `<span class="fi-vis tab"><span class="fi-vf">${f}</span><span>${cuantos(p, 'persona', 'personas')}</span><span>${m}</span>${x ? `<span class="t-mal neg">${x}</span>` : ''}${g ? `<span class="fi-vg">${g}</span>` : ''}</span>`).join('')}` : '<span class="fi-v">Primera visita.</span>')}
    ${r.consumo || r.esta ? s('Consumo', gasto(r)) : ''}
    ${s('Recorrido', `<div class="tl"><span class="tl-l"></span>${paso('Reservó', r.creadaC)}${paso('Confirmó', r.confirmo)}${paso('Llegó', r.llego)}${paso('Mesa', r.sentado)}${paso('Salió', r.salio)}</div>`)}
    ${r.conf ? s('Confirmación de OpenTable', `<span class="fi-v tab">${r.conf}</span>`) : ''}
  </div>
  ${r.tel && !pasado && !abrir ? `<a class="enl" href="#opentable" style="align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; min-height: ${pc ? 32 : 44}px">${IC.externo(16)}Abrir en OpenTable</a>` : ''}
</div>`;
}

/** The pre-shift brief: what the floor should know before the guests sit down. Allergies first. */
/** An hour as people say it: "la 1 de la tarde", "las 11 de la mañana". */
const horaDicha = (h) => (h < 12 ? `las ${h} de la mañana` : h === 12 ? 'las 12 del día' : h === 13 ? 'la 1 de la tarde' : h < 19 ? `las ${h - 12} de la tarde` : `las ${h - 12} de la noche`);
export function breve(T, { plegar = false } = {}) {
  const fila = (r, texto, dato) => `<div class="br-f"><div class="br-1"><span class="br-q">${esc(r.nombre)}</span><span class="br-d tab">${dato || `${r.hora}${r.mesa ? `, ${r.mesa}` : ''}`}</span></div>${texto ? `<span class="br-x">${esc(texto)}</span>` : ''}</div>`;
  // a group nobody is in is left out
  const grupo = (i, t, n, cuerpo, mal) => (!n ? '' : `<section class="br-g"><h3 class="br-t${mal ? ' t-mal' : ''}">${IC[i](16)}<span>${t}</span><span class="br-n">${n}</span></h3><div>${cuerpo}</div></section>`);
  const plegado = (i, t, n) => (!n ? '' : `<section class="br-g br-gp"><button class="br-pl" type="button" aria-expanded="false">${IC[i](16)}<span class="br-plt">${t}</span><span class="br-n">${n}</span><span class="br-plc">${IC.abajo(16)}</span></button></section>`);
  const con = (k) => vivas.filter((r) => r.senales.some((s) => k.includes(s.k)));
  const alergias = con(['alergia']), celebran = con(['cumple', 'aniv']), piden = con(['sombra', 'mascota', 'bebe', 'movilidad', 'pide']), grandes = vivas.filter((r) => r.personas >= 6);
  // the house's regulars (fourth visit or more) and the guests whose spend is in its top tenth, those first
  const casa = [...vivas].filter((r) => r.visitas >= 3 || r.alto).sort((a, b) => (b.alto ? 1 : 0) - (a.alto ? 1 : 0) || b.visitas - a.visitas), pagaron = vivas.filter((r) => r.prepago), ingles = vivas.filter((r) => r.ingles);
  const deCasa = (r) => { const k = r.consumo; if (!k) return ''; const u = k.ultima && k.ultima.nombres.slice(0, 2);
    return [r.alto ? `Alto consumo, ${k.pp} por persona.` : '', u && u.length ? `La última vez: ${u.join(' y ')}.` : ''].filter(Boolean).join(' '); };
  const deCasaG = grupo('corazon', 'Clientes de casa', casa.length, `${casa.slice(0, 3).map((r) => fila(r, deCasa(r), `${r.visitas + 1}ª visita, ${r.hora}`)).join('')}${casa.length > 3 ? `<p class="br-x" style="padding-bottom: 10px">${casa.length === 4 ? 'Y uno más que ya nos conoce' : `Y ${casa.length - 3} más que ya nos conocen`}: ${casa.slice(3).map((r) => r.apellido).join(', ')}.</p>` : ''}`);
  // the restaurant and the tours, each by hour on one scale, so their loads compare; a part nobody booked is left out
  const max = Math.max(0, ...porHoraRest.map((x) => x.p), ...porHoraTour.map((x) => x.p)), maxR = Math.max(0, ...porHoraRest.map((x) => x.p));
  const barras = (titulo, ph, m) => { const tot = ph.reduce((a, x) => a + x.p, 0); if (!tot) return '';
    return `<div style="margin: 0 0 12px"><div style="display: flex; justify-content: space-between; gap: 10px; font-size: 14px; font-weight: 650; margin: 0 0 6px"><span>${titulo}</span><span class="tab" style="font-weight: 400">${tot} ${tot === 1 ? 'persona' : 'personas'}</span></div>
      <div class="hh" role="img" aria-label="${titulo}, personas con reservación por hora: ${ph.map((x) => `${x.h}:00, ${x.p}`).join('; ')}">${ph.map((x) => `<div class="hh-f"><span class="hh-e tab">${x.h}:00</span><span class="hh-t"><span class="hh-b${m && x.p === m ? ' hh-max' : ''}" style="width: ${(m ? (x.p / m) * 100 : 0).toFixed(1)}%"></span></span><span class="hh-v tab">${x.p ? `${x.p} en ${x.n} ${x.n === 1 ? 'mesa' : 'mesas'}` : '–'}</span></div>`).join('')}</div></div>`; };
  const de = (r, ks) => (r.senales.find((s) => ks.includes(s.k)) || {}).t || '';
  return `<div class="br">
  <section class="br-g" style="border-top: 0; padding-top: 0"><h3 class="br-t">${IC.reloj(16)}<span>Cuándo llegan los que reservaron</span></h3>
    ${barras('Restaurante', porHoraRest, max)}${barras('Tours y degustaciones', porHoraTour, max)}
    <p class="br-x" style="padding-bottom: 10px">${maxR ? `La hora fuerte del restaurante es ${horaDicha(porHoraRest.find((x) => x.p === maxR).h)}.` : max ? 'En el restaurante nadie ha reservado.' : 'Nadie ha reservado.'}${!hoy.sinReserva ? '' : hoy.tardias ? ` Suelen llegar unas ${hoy.sinReserva} personas más que aún no reservan.` : ` Sin reservación suelen llegar unas ${hoy.sinReserva} personas más.`}</p></section>
  ${grupo('alergia', 'Alergias y dietas', alergias.length, alergias.map((r) => fila(r, r.pide)).join(''), true)}
  ${grupo('pastel', 'Celebran', celebran.length, celebran.map((r) => fila(r, de(r, ['cumple', 'aniv']))).join(''))}
  ${grupo('grupo', 'Mesas de 6 o más', grandes.length, grandes.map((r) => fila(r, de(r, ['nota']), `${r.personas} personas, ${r.hora}${r.mesa ? `, ${r.mesa}` : ''}`)).join(''))}
  ${grupo('chat', 'Piden', piden.length, piden.map((r) => fila(r, r.pide)).join(''))}
  ${plegar ? deCasaG + plegado('boleto', 'Ya pagaron en línea', pagaron.length) + plegado('mundo', 'Con teléfono de Estados Unidos', ingles.length) : `${deCasaG}
  ${grupo('boleto', 'Ya pagaron en línea', pagaron.length, `<p class="br-x" style="padding-bottom: 10px">${pagaron.map((r) => `${r.apellido} (${r.hora}, ${TIPOS[r.tipo].toLowerCase()})`).join(', ')}. No se les cobra de nuevo.</p>`)}
  ${grupo('mundo', 'Con teléfono de Estados Unidos', ingles.length, `<p class="br-x" style="padding-bottom: 10px">${ingles.map((r) => r.apellido).join(', ')}. Ten a la mano la carta en inglés.</p>`)}`}
</div>`;
}
export { urgentes, tranquilas, enMesa, atendidas, personas, vivas, hoy, LIBRES, otrosDias, sinReservaEnMesa };

// ---------- Desktop: the booking row and the tables-by-hour view ----------
import { mesas as MESAS } from './r-datos.mjs';
import { mezcla } from './base.mjs';
export const cssRpc = (T) => `
.fl { display: flex; align-items: flex-start; padding: 0 20px; border-bottom: 1px solid ${T.raya}; }
.fl-u { border-bottom: 0; }
.fl-sel { background: ${T.hoja2}; box-shadow: inset 3px 0 0 ${T.acento}; }
.fl-c { min-width: 0; padding: 13px 14px 13px 0; }
.fl-cab .fl-c { padding: 9px 14px 8px 0; font-size: 13px; font-weight: 600; color: ${T.tinta3}; }
.f0 { flex: none; width: 70px; }
.f1 { flex: none; width: 84px; }
.f2 { flex: 1 1 0; }
.f3 { flex: none; width: 96px; }
.f4 { flex: none; width: 152px; }
.f5 { flex: none; width: 132px; padding-right: 0; display: flex; justify-content: flex-end; }
.fl-hora { font-size: 20px; line-height: 1.3; }
.fl-per { font-size: 17px; line-height: 1.5; }
.fl-mesa { font-weight: 650; line-height: 1.75; }
.fl-tipo { line-height: 1.75; }
.fl-meta { display: flex; flex-wrap: wrap; gap: 2px 12px; font-size: 13px; color: ${T.tinta3}; margin-top: 1px; }
.fl-alto { color: ${T.acento}; font-weight: 650; }
.fl-x { margin-top: 6px; display: flex; flex-direction: column; gap: 2px; }
.gh-d { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 40px; padding: 8px 20px 0; }

.ms { padding: 14px 20px 18px; }
.ms-f { display: flex; align-items: center; }
.ms-e { flex: none; width: 64px; font-size: 13px; font-weight: 650; color: ${T.tinta2}; display: inline-flex; align-items: center; }
.ms-p { flex: 1; min-width: 0; height: 30px; position: relative; border-top: 1px solid ${T.raya}; background-image: linear-gradient(to right, ${T.raya} 1px, transparent 1px); background-size: 11.1111% 100%; }
.ms-hh { flex: 1; min-width: 0; height: 26px; position: relative; }
.ms-hl { position: absolute; top: 4px; font-size: 13px; color: ${T.tinta3}; padding-left: 5px; }
.ms-b { position: absolute; top: 3px; bottom: 3px; border-radius: 5px; padding: 0 6px; display: flex; align-items: center; gap: 6px; font-size: 13px; line-height: 1; white-space: nowrap; overflow: hidden; }
.ms-si { background: ${T.d[1]}; color: ${T.tinta}; box-shadow: inset 0 0 0 1px ${T.borde}; }
.ms-ya { background: ${T.d[0]}; color: ${T.tinta2}; box-shadow: inset 0 0 0 1px ${T.raya2}; }
.ms-no { background: ${T.hoja}; color: ${T.tinta}; box-shadow: inset 0 0 0 1.5px ${T.tinta}; }
.ms-w { background: repeating-linear-gradient(135deg, ${T.d[1]} 0 5px, ${T.d[0]} 5px 10px); color: ${T.tinta}; box-shadow: inset 0 0 0 1px ${T.borde}; }
.ms-wy { background: repeating-linear-gradient(135deg, ${T.d[0]} 0 5px, ${T.hoja2} 5px 10px); color: ${T.tinta2}; box-shadow: inset 0 0 0 1px ${T.raya2}; }
.ms-lb { margin-left: 7px; padding: 0 6px 1px; border: 1px solid ${T.raya2}; border-radius: 9px; font-size: 12px; font-weight: 600; color: ${T.tinta2}; }
.ms-n { font-weight: 650; overflow: hidden; text-overflow: ellipsis; }
.ms-lib { position: absolute; top: 0; bottom: 0; display: flex; align-items: center; padding-left: 8px; font-size: 13px; color: ${T.tinta3}; white-space: nowrap; }
.ms-ah { position: absolute; top: 0; bottom: 0; width: 0; border-left: 1.5px solid ${T.tinta}; }
.ms-aht { position: absolute; top: 1px; transform: translateX(-50%); padding: 1px 7px 2px; border-radius: 9px; background: ${T.tinta}; color: ${T.hoja}; font-size: 12px; font-weight: 700; white-space: nowrap; }
.ms-gap { height: 10px; }
`;
/** A booking on the desktop list: one scan line (time, party, name, table, kind, status); what to know and do under the name. */
export function fila(T, r, { sel = false, ultima = false } = {}) {
  const u = r.urge;
  return `<a class="fl${sel ? ' fl-sel' : ''}${ultima ? ' fl-u' : ''}" href="#ficha" role="listitem"${gancho('id', r.id)}${sel ? ' aria-current="true"' : ''}>
  <span class="fl-c f0"><span class="fig fl-hora">${r.hora}</span></span>
  <span class="fl-c f1"><span class="fig fl-per${r.personas >= 6 ? ' gr' : ''}">${r.personas}</span></span>
  <span class="fl-c f2"><span class="tit" style="display: block">${esc(r.nombre)}</span>${r.visitas || r.origen === 'phone' || u?.extra || (!u && r.st.d === 'llega ahora') ? `<span class="fl-meta">${r.visitas ? `<span>${r.visitas + 1}ª visita</span>` : ''}${r.alto ? '<span class="fl-alto">Alto consumo</span>' : ''}${r.origen === 'phone' ? '<span>Por teléfono</span>' : ''}${u?.extra ? `<span class="t-mal neg">${u.extra}</span>` : ''}${!u && r.st.d === 'llega ahora' ? '<span class="neg sec">Llega ahora</span>' : ''}</span>` : ''}${r.senales.length || u?.hacer ? `<span class="fl-x">${r.senales.map((s) => `<span class="cd-s"><span class="cd-si${s.mal ? ' t-mal' : ''}">${IC[s.i](16)}</span><span>${esc(s.t)}</span></span>`).join('')}${u?.hacer ? `<span class="cd-que">${u.por} ${u.hacer}</span>` : ''}</span>` : ''}</span>
  <span class="fl-c f3"><span class="fl-mesa tab">${r.mesa}</span></span>
  <span class="fl-c f4"><span class="fl-tipo">${tipo(T, r.tipo)}</span>${r.prepago ? '<span class="sm mut" style="display: block">Ya pagó en línea</span>' : ''}</span>
  <span class="fl-c f5">${chip(r.st.c)}</span>
</a>`;
}
export const cabFilas = () => `<div class="fl fl-cab" aria-hidden="true"><span class="fl-c f0">Hora</span><span class="fl-c f1">Personas</span><span class="fl-c f2">Huésped</span><span class="fl-c f3">Mesa</span><span class="fl-c f4">Viene a</span><span class="fl-c f5">Estado</span></div>`;

/** Tables by the hour, 10:00 to 19:00. Filled = at the table, pale = left, outline = booked and still to come, hatched = no booking. */
export function mesasHora(T, { ancho = 96 } = {}) {
  const x = (m) => ((m - 600) / 540) * 100, area = (m) => m.replace(/\d+$/, ''), libres = new Set(LIBRES.map((l) => l[0]));
  // A block stays inside the day's scale and is never thinner than a quarter of an hour. `k` of `n`: its lane when two
  // parties hold one table at once (a tour's slot is shared by its parties; on a restaurant table it is a clash to see).
  const carriles = (bs) => { const fin = []; return bs.map((b) => { let k = fin.findIndex((f) => f <= b.a); if (k < 0) k = fin.length; fin[k] = Math.max(b.b, b.a + 15); return k; }); };
  const bloque = (b, k = 0, n = 1) => { const a = Math.max(b.a, 600), izq = x(a), w = x(Math.min(Math.max(b.b, a + 15), 1140)) - izq, st = `left: ${izq.toFixed(2)}%; width: calc(${w.toFixed(2)}% - 2px)${n > 1 ? `; top: ${3 + k * 27}px; bottom: auto; height: 24px` : ''}`;
    if (b.walk) return `<span class="ms-b ${b.walk.salio ? 'ms-wy' : 'ms-w'}" style="${st}"><span class="ms-n">${b.b - b.a < 100 ? b.walk.personas : `Sin reservación, ${b.walk.personas}`}</span></span>`;
    const r = b.r, c = T.tipo[r.tipo];
    const tinte = r.st.c === 'atendida' ? `background: ${mezcla(c, T.hoja, 0.12)}; box-shadow: inset 0 0 0 1px ${mezcla(c, T.hoja, 0.34)}; color: ${T.tinta2}` : r.aqui ? `background: ${mezcla(c, T.hoja, 0.34)}; box-shadow: inset 0 0 0 1px ${c}; color: ${T.tinta}` : `background: ${T.hoja}; box-shadow: inset 0 0 0 1.5px ${c}; color: ${T.tinta}`;
    return `<span class="ms-b" style="${st}; ${tinte}"><span class="ms-n">${esc(r.apellido)}, ${r.personas}</span></span>`; };
  // "now" is only on the scale during service
  const ahora = x(AHORA).toFixed(2), enServicio = AHORA >= 600 && AHORA <= 1140, marca = enServicio ? `<span class="ms-ah" style="left: ${ahora}%"></span>` : '', eje = `<span class="ms-e" style="width: ${ancho}px"></span>`;
  return `<div class="ms" style="min-width: 800px" role="img" aria-label="Mesas por hora, de 10:00 a 19:00. Libres ahora: ${LIBRES.map(([m, h]) => `${m}${h ? ` hasta las ${h}` : ''}`).join(', ') || 'ninguna'}">
  <div class="ms-f">${eje}<div class="ms-hh" style="height: 24px">${enServicio ? `<span class="ms-aht tab" style="left: ${ahora}%">ahora, ${reloj}</span>` : ''}</div></div>
  <div class="ms-f">${eje}<div class="ms-hh">${[10, 11, 12, 13, 14, 15, 16, 17, 18].map((h, i) => `<span class="ms-hl tab" style="left: ${(i * 11.1111).toFixed(2)}%">${h}:00</span>`).join('')}${marca}</div></div>
  ${MESAS.map((f, i) => { const vis = f.bloques.filter((b) => b.b > 600 && b.a < 1140), ks = carriles(vis), n = Math.max(0, ...ks) + 1;
    return `${i && area(f.mesa) !== area(MESAS[i - 1].mesa) ? '<div class="ms-gap"></div>' : ''}<div class="ms-f"><span class="ms-e tab" style="width: ${ancho}px">${f.mesa}${libres.has(f.mesa) ? '<span class="ms-lb">libre</span>' : ''}</span><div class="ms-p"${n > 1 ? ` style="height: ${3 + n * 27}px"` : ''}>${vis.map((b, j) => bloque(b, ks[j], n)).join('')}${marca}</div></div>`; }).join('\n  ')}
</div>`;
}
export const leyendaMesas = (T) => `<div class="ley"><span class="ley-i"><span class="sw" style="background: ${mezcla(T.tinta3, T.hoja, 0.4)}; box-shadow: inset 0 0 0 1px ${T.tinta3}"></span>En mesa</span><span class="ley-i"><span class="sw" style="background: ${mezcla(T.tinta3, T.hoja, 0.12)}; box-shadow: inset 0 0 0 1px ${mezcla(T.tinta3, T.hoja, 0.4)}"></span>Ya salió</span><span class="ley-i"><span class="sw" style="background: ${T.hoja}; box-shadow: inset 0 0 0 1.5px ${T.tinta3}"></span>Reservó y falta</span><span class="ley-i"><span class="sw" style="background: repeating-linear-gradient(135deg, ${T.d[2]} 0 3px, ${T.d[0]} 3px 6px)"></span>Sin reservación</span>${Object.keys(TIPOS).map((k) => `<span class="ley-i"><span class="sw" style="background: ${mezcla(T.tipo[k], T.hoja, 0.5)}; box-shadow: inset 0 0 0 1px ${T.tipo[k]}"></span>${TIPOS[k]}</span>`).join('')}</div>`;
