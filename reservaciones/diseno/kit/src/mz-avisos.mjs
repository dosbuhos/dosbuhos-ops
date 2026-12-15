// Reminders to mark tables in OpenTable (Eric, 15 Dec 2026): "we have to make the app remind them if they aren't seating
// them ... we need to make sure someone is in charge of OT when the host doesn't work". Mock-ups only, for his OK:
// who carries OpenTable each day, the notice on that person's phone, what the notice opens, and the score for gerencia.
// The names are examples from the roster: nobody is assigned until gerencia picks.
import { enLinea } from './hibrido-d.mjs';
import { paginas as HB, cuerpoTel, B, FR } from './hib.mjs';
import { armar, bandaTel } from './mz-libre.mjs';
import { IC as IC2, navTel, chip } from '../u/base.mjs';
import { tarjeta, urgentes } from '../u/r-partes.mjs';
import { IC } from './kit.mjs';

const LLEVA = 'Jessica', RESPALDO = 'Michael';
const cssAv = `
.av-lleva { display: flex; align-items: center; gap: 10px; padding: 10px 8px 10px 16px; border-bottom: 1px solid ${B.raya}; }
.av-lleva-t { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.av-g { display: flex; flex-direction: column; gap: 14px; }
.av-et { display: block; font-size: 13px; font-weight: 700; margin-bottom: 6px; }
.av-campo { display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%; min-height: 48px; padding: 0 12px 0 14px; border: 1px solid ${B.raya2}; border-radius: 10px; background: ${B.hoja}; color: ${B.tinta}; font-size: 16px; text-align: left; }
.av-campo-v { display: inline-flex; align-items: center; gap: 8px; min-width: 0; }
.av-est { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 48px; border-top: 1px solid ${B.raya}; }
.av-dia { display: flex; flex-direction: column; gap: 5px; padding: 10px 0 11px; border-top: 1px solid ${B.raya}; }
.av-dia-1 { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.av-bar { display: block; height: 8px; border-radius: 4px; background: ${B.hoja3}; }
.av-bar-i { display: block; height: 8px; border-radius: 4px; background: ${B.s[4]}; }
.av-pant { background: ${B.madera}; color: ${B.papel}; padding: 44px 12px 32px; display: flex; flex-direction: column; gap: 10px; min-height: 900px; }
.av-hora { display: flex; flex-direction: column; align-items: center; gap: 4px; padding-bottom: 26px; }
.av-n { background: ${B.hoja}; color: ${B.tinta}; border-radius: 16px; padding: 12px 14px 13px; display: flex; flex-direction: column; gap: 3px; }
.av-n-c { display: flex; align-items: center; gap: 7px; font-size: 13px; color: ${B.tinta3}; padding-bottom: 2px; }
.av-n-t { font-size: 15.5px; font-weight: 650; line-height: 1.3; }
.av-n-x { font-size: 14.5px; line-height: 1.4; color: ${B.tinta2}; }
`;
const kit2 = (h) => enLinea(h, FR.css + cssAv);
// a page reached from the day page: the bar with its way back, then the content (as "Resumen de servicio")
const sub = (titulo, cuerpo) => `<div class="pg movil">
${kit2(`<div class="pg tel" style="min-height: 900px; display: flex; flex-direction: column">
<header class="bar p-sub"><button class="ib" type="button" aria-label="Volver a hoy">${IC2.izq(22)}</button><span class="p-sub-t">${titulo}</span></header>
<main style="flex: 1; background: ${B.hoja}">
${cuerpo}
</main>
${navTel('reservas')}
</div>`)}
</div>`;

// ---- 1. the day page says who carries OpenTable today ----
const titulo = '<div class="m-titulo">'; if (bandaTel.split(titulo).length !== 2) throw new Error('the phone band changed');
const finTitulo = bandaTel.indexOf('</div>', bandaTel.indexOf(titulo)) + 6;
const bandaLleva = `${bandaTel.slice(0, finTitulo)}\n    <div class="m-clima" style="margin-top: 2px">${IC.campana(17)}<span>${LLEVA} lleva OpenTable hoy.</span></div>${bandaTel.slice(finTitulo)}`;

// ---- 2. the notice, as the phone shows it ----
const nota = (hora, t, x) => `<div class="av-n"><div class="av-n-c"><span style="width: 20px; height: 20px; border-radius: 5px; background: ${B.madera}; color: ${B.papel}; display: grid; place-items: center">${IC2.pulso(13)}</span><span class="neg" style="color: ${B.tinta}">Pulso</span><span style="margin-left: auto">${hora}</span></div><div class="av-n-t">${t}</div><div class="av-n-x">${x}</div></div>`;
const aviso = `<div class="pg movil">
${kit2(`<div class="pg tel"><main class="av-pant" aria-label="Avisos de Pulso en el teléfono">
  <div class="av-hora"><span class="dsp" style="font-size: 58px; line-height: 1">13:40</span><span class="sm" style="color: ${B.bandaT2}">sábado 19 de diciembre</span></div>
  ${nota('13:30', 'Marcela Ibáñez sigue sin marcar', `Mesa ARC3, 3 personas, a las 13:00. Van 30 min. Si ya llegó, márcala en OpenTable. Si no, llámale. A las 13:45 se avisa también a ${RESPALDO}.`)}
  ${nota('13:15', 'Marcela Ibáñez, 13:00, sin marcar', 'Mesa ARC3, 3 personas. Su hora pasó hace 15 min y nadie la marcó. Si ya llegó, márcala en OpenTable. Si no, llámale.')}
</main></div>`)}
</div>`;

// ---- 3. what the notice opens: Por resolver, the unmarked booking first, OpenTable one tap away ----
// Each item keeps the ✕ today's Por resolver has: it hides the item until tomorrow, when it comes back if still true.
const carta = (r) => { const fila = '<div class="fila-bt">'; let t = tarjeta(B, r);
  if (t.split(fila).length !== 2) throw new Error('the card of an urgent booking changed');
  const fin = t.indexOf('</div>', t.indexOf(fila));
  t = `${t.slice(0, fin)}<button class="ib" type="button" aria-label="Ocultar hasta mañana" style="flex: none; color: ${B.tinta3}">${IC2.equis(18)}</button>${t.slice(fin)}`;
  return r.st.c === 'tarde' ? t.replace(fila, `<button class="bt bt-p" type="button" style="width: 100%">${IC2.externo(17)}Abrir en OpenTable</button>\n  ${fila}`) : t; };
const porResolver = sub('Por resolver', `  <section class="p-lista" style="border-top: 0" aria-label="Por resolver">
    <div class="av-lleva">${IC2.campana(20)}<span class="av-lleva-t"><span class="neg">${LLEVA} lleva OpenTable hoy</span><span class="sm mut">Le llega un aviso si una reservación pasa su hora sin marcar.</span></span><button class="bt bt-t" type="button" style="min-height: 44px; color: ${B.acento}">Cambiar</button></div>
    <div class="gh"><h2 class="gh-t t-mal">Hoy<span class="gh-n tab">${urgentes.length}</span></h2></div>
    <div role="list">
${urgentes.map(carta).join('\n')}
    </div>
    <a class="otros" href="#semana">${IC2.calendario(20)}<span class="otros-t"><span class="neg" style="color: ${B.tinta}">3 por resolver en otros días.</span> Mañana, 2 sin confirmar; más adelante, 3 grupos sin teléfono.</span>${IC2.der(20)}</a>
    <a class="otros" href="#marcado" style="border-bottom: 0">${IC2.palomita(20)}<span class="otros-t"><span class="neg" style="color: ${B.tinta}">OpenTable al día.</span> Ayer se marcaron a tiempo 2 de 7 reservaciones.</span>${IC2.der(20)}</a>
  </section>`);

// ---- 4. gerencia picks who carries it, a day at a time ----
const campo = (et, valor, falta) => `<div><span class="av-et">${et}</span><button class="av-campo" type="button"><span class="av-campo-v${falta ? ' t-av neg' : ''}">${falta ? IC2.alerta(17) : ''}${valor}</span><span class="mut" style="display: inline-flex">${IC2.abajo(18)}</span></button></div>`;
const estado = (quien, listo) => `<div class="av-est"><span>${quien}</span>${listo ? chip('confirmada', 'Activados') : `<button class="bt" type="button" style="padding: 0 12px; font-size: 14px">${IC2.chat(16)}Mandar la liga</button>`}</div>`;
const encargado = `<div class="pg movil">
${kit2(`<div class="pg tel">
<div class="fondo" aria-hidden="true"><div class="p-cab" style="background: ${B.banda}; color: ${B.bandaT}"><div><div class="dsp p-tit">Por resolver</div><p class="sm p-clima" style="color: ${B.bandaT2}">${IC2.campana(16)}<span>${LLEVA} lleva OpenTable hoy.</span></p></div></div><span class="velo"></span></div>
<section class="hj" role="dialog" aria-label="Quién lleva OpenTable">
  <span class="asa"></span>
  <div class="hj-x"><button class="ib" type="button" aria-label="Cerrar">${IC2.equis(20)}</button></div>
  <div class="av-g">
    <div><h2 class="dsp" style="font-size: 26px; line-height: 1.15">Quién lleva OpenTable</h2><p class="dice" style="margin-top: 6px">Una persona por día de servicio. Marca en OpenTable a quien llega y cierra las mesas que se van.</p></div>
    ${campo('Miércoles', 'Sin asignar', true)}
    ${campo('Jueves', 'Sin asignar', true)}
    ${campo('Viernes', 'Sin asignar', true)}
    ${campo('Sábado', `${LLEVA}, líder de piso`)}
    ${campo('Domingo', `${LLEVA}, líder de piso`)}
    ${campo('Si pasan 30 min más sin marcar, avisar también a', `${RESPALDO}, director de A&amp;B`)}
    <div><span class="av-et">Avisos en su teléfono</span>${estado(LLEVA, true)}${estado(RESPALDO, true)}${estado('Marcos', false)}
      <p class="sm mut" style="padding-top: 8px; border-top: 1px solid ${B.raya}">El aviso llega al teléfono de cada persona. Para activarlo abre la liga, agrega Pulso a la pantalla de inicio y permite las notificaciones.</p></div>
    <button class="bt bt-p" type="button" style="width: 100%">Guardar</button>
  </div>
</section>
</div>`)}
</div>`;

// ---- 5. the score: how many bookings were marked as they happened ----
const dia = (d, a, de, quien) => `<div class="av-dia"><div class="av-dia-1"><span class="neg">${d}</span><span class="tab"><span class="neg">${a} de ${de}</span></span></div><span class="av-bar"><span class="av-bar-i" style="width: ${Math.round((a / de) * 100)}%"></span></span><span class="sm mut">${quien}</span></div>`;
const MES = [['mié', 9, 19], ['jue', 11, 17], ['vie', 5, 22], ['sáb', 29, 44], ['dom', 33, 68]];
const marcado = sub('OpenTable al día', `  <div class="p-doc">
    <div class="p-va">
      <div class="van"><span class="fig van-n">2 de 7</span><span class="van-t">reservaciones de ayer marcadas a tiempo</span></div>
      <p class="dice">Viernes 18. Nadie llevaba OpenTable. 3 quedaron sin hora y 2 se marcaron de golpe al cerrar.</p>
    </div>
    <section><h2 class="br-t" style="padding-bottom: 8px">${IC2.calendario(16)}<span>Esta semana</span></h2>
      ${dia('Miércoles 16', 4, 8, 'Nadie llevaba OpenTable')}${dia('Jueves 17', 4, 5, 'Nadie llevaba OpenTable')}${dia('Viernes 18', 2, 7, 'Nadie llevaba OpenTable')}</section>
    <section><h2 class="br-t" style="padding-bottom: 10px">${IC2.reloj(16)}<span>Últimas 4 semanas, por día</span></h2>
      <div class="hh" role="img" aria-label="Reservaciones marcadas a tiempo por día de la semana: ${MES.map(([d, a, de]) => `${d}, ${a} de ${de}`).join('; ')}">${MES.map(([d, a, de]) => `<div class="hh-f"><span class="hh-e tab">${d}</span><span class="hh-t"><span class="hh-b" style="width: ${((a / de) * 100).toFixed(1)}%"></span></span><span class="hh-v tab${a / de < 0.3 ? ' neg' : ''}"${a / de < 0.3 ? ` style="color: ${B.tinta}"` : ''}>${Math.round((a / de) * 100)}%, ${a} de ${de}</span></div>`).join('')}</div></section>
    <p class="sm mut">A tiempo: se marcó sentada cuando llegó y se cerró cuando se fue. Lo demás quedó sin hora, se marcó de golpe al final o se cerró horas después. Cuentan las reservaciones que sí llegaron.</p>
  </div>`);

const css = HB['Hibrido-tel-reservas'].css, m = (archivo, titulo) => ({ archivo, titulo, w: 390 });
export const paginas = {
  'Hibrido-tel-reservas-3': { css, html: armar(bandaLleva, cuerpoTel), meta: m('Hibrido-tel-reservas-3', 'Reservas en teléfono, híbrido: quién lleva OpenTable') },
  'Hibrido-tel-aviso': { css, html: aviso, meta: m('Hibrido-tel-aviso', 'El aviso en el teléfono') },
  'Hibrido-tel-porresolver': { css, html: porResolver, meta: m('Hibrido-tel-porresolver', 'Por resolver en teléfono') },
  'Hibrido-tel-encargado': { css, html: encargado, meta: m('Hibrido-tel-encargado', 'Quién lleva OpenTable') },
  'Hibrido-tel-marcado': { css, html: marcado, meta: m('Hibrido-tel-marcado', 'OpenTable al día') },
};
