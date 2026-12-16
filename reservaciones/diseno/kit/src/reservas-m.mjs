// Reservas, phone (390 wide). The same Saturday, in one column.
import { C, IC, TIPO, esc, pulso, mesas } from './kit.mjs';
import { vivas, walkins, bins, hoy, semana, filasMesas, porTipo, avisos, breve, LIBRES, AHORA } from './datos.mjs';
import { barraM, pieM, acordeon } from './comun.mjs';
import { DiaLargo, reloj, climaTxt, climaIc, enCuantos } from './dia.mjs';
import { siguienteV, siguienteU, esperadasTel, unDiaNormal, hayNormal } from './dice.mjs';
import { css as cssD, ESTADO, historia, notas, yaDebian, despues, enMesa, hechas, personas, bloqueSemana, bloqueMeses, bloqueAnt } from './reservas-d.mjs';

export const css = cssD + `
.movil { width: 390px; }
.m-banda { background: ${C.etiqueta}; color: ${C.papel}; padding: 12px 16px 18px; display: flex; flex-direction: column; gap: 14px; }
.m-clima { display: flex; align-items: center; gap: 7px; font-size: 14px; color: ${C.tenue}; }
.m-titulo { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 44px; margin-top: 2px; }
.m-titulo-b { flex: none; width: 44px; height: 44px; margin-right: -11px; padding: 0; border: 0; background: transparent; color: ${C.papel}; display: grid; place-items: center; }
.m-titulo-t { font-size: 28px; line-height: 1.1; }
.m-dias { display: flex; gap: 6px; }
.m-dia { flex: 1; min-width: 0; min-height: 56px; padding: 7px 9px 8px; border-radius: 11px; border: 1px solid ${C.etiqueta3}; background: transparent; color: ${C.papel}; text-align: left; display: flex; flex-direction: column; gap: 2px; }
.m-dia-on { background: ${C.papel}; border-color: ${C.papel}; color: ${C.tinta}; }
.m-dia-d { font-size: 12.5px; color: ${C.tenue}; white-space: nowrap; }
.m-dia-on .m-dia-d { color: ${C.tinta2}; font-weight: 650; }
.m-dia-n { font-size: 22px; line-height: 1.05; }
.m-heroe { display: flex; align-items: flex-end; gap: 14px; }
.m-heroe-n { font-size: 74px; line-height: .8; font-weight: 750; letter-spacing: -0.02em; }
.m-heroe-t { font-size: 17px; font-weight: 650; line-height: 1.25; }
.m-heroe-s { font-size: 14px; color: ${C.tenue}; margin-top: 2px; }
.m-fila { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 8px 0; border-top: 1px solid ${C.etiqueta3}; font-size: 15px; color: ${C.tenue}; }
.m-fila-v { font-size: 21px; line-height: 1.1; color: ${C.papel}; white-space: nowrap; }
.m-fila-u { font-size: 14px; font-weight: 500; color: ${C.tenue}; font-stretch: 100%; font-variation-settings: "wdth" 100; letter-spacing: 0; }
.m-sub { font-size: 15px; font-weight: 650; margin-bottom: 4px; }
.m-cuerpo { padding: 28px 16px 30px; display: flex; flex-direction: column; gap: 42px; }
.m-sec { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.m-h { font-size: 25px; line-height: 1.12; color: ${C.tinta}; }
.m-hc { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding-bottom: 10px; border-bottom: 1px solid ${C.raya2}; }
.m-p { font-size: 15px; color: ${C.tinta2}; }
.m-b { display: flex; align-items: center; justify-content: center; gap: 7px; min-height: 44px; padding: 0 14px; border-radius: 11px; border: 1px solid ${C.raya2}; background: ${C.hoja}; color: ${C.tinta}; font-size: 15px; font-weight: 650; white-space: nowrap; }
.m-bp { background: ${C.tinta}; border-color: ${C.tinta}; color: ${C.hoja}; }
.m-ba { flex: 1 1 0; max-width: 220px; }
.m-mas { display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%; min-height: 48px; padding: 0; border: 0; border-top: 1px solid ${C.raya}; background: transparent; color: ${C.tinta}; font-size: 15px; font-weight: 650; text-align: left; }
.m-av { padding: 13px 0 15px; border-bottom: 1px solid ${C.raya}; display: flex; flex-direction: column; gap: 8px; }
.m-av-u { border-bottom: 0; }
.m-av-x { width: 44px; height: 44px; margin: -12px -12px -12px 0; border: 0; background: transparent; color: ${C.muted}; display: grid; place-items: center; }
.m-acc { display: flex; gap: 8px; }
.m-ver { display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%; min-height: 46px; padding: 0 14px; border-radius: 11px; border: 1px solid ${C.raya2}; background: ${C.hoja}; color: ${C.tinta}; font-size: 15px; text-align: left; }
.m-tipos { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 13.5px; color: ${C.tinta2}; }
.m-tipo { display: flex; align-items: center; gap: 6px; }
.r { padding: 12px 0 13px; border-bottom: 1px solid ${C.raya}; display: flex; flex-direction: column; gap: 8px; }
.r-u { border-bottom: 0; }
.r-a { display: flex; gap: 12px; align-items: flex-start; min-height: 44px; }
.r-izq { flex: none; width: 58px; display: flex; flex-direction: column; gap: 2px; }
.r-h { font-size: 19px; line-height: 1.2; }
.r-m { font-size: 13.5px; font-weight: 650; color: ${C.tinta2}; }
.r-med { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.r-n { font-size: 16px; font-weight: 650; line-height: 1.3; }
.r-s { font-size: 13.5px; color: ${C.muted}; }
.r-sw { display: inline-block; width: 9px; height: 9px; border-radius: 3px; margin-right: 6px; }
.r-der { flex: none; display: flex; flex-direction: column; align-items: flex-end; gap: 3px; }
.r-p { font-size: 19px; line-height: 1.2; }
.r-pu { font-size: 12.5px; font-weight: 500; color: ${C.muted}; font-stretch: 100%; font-variation-settings: "wdth" 100; letter-spacing: 0; }
.r-pg { display: inline-block; padding: 0 7px 1px; border-radius: 7px; background: ${C.tinta}; color: ${C.hoja}; }
.r-e { display: flex; align-items: center; gap: 4px; font-size: 13.5px; font-weight: 650; white-space: nowrap; }
.r-x { padding-left: 70px; display: flex; flex-direction: column; gap: 3px; }
.r-o { display: flex; gap: 7px; font-size: 14px; color: ${C.tinta2}; }
.r-acc { padding-left: 70px; display: flex; gap: 8px; }
.r-hecha .r-h, .r-hecha .r-n, .r-hecha .r-p { color: ${C.muted}; }
.m-ahora { display: flex; align-items: center; gap: 8px; padding: 8px 0 7px; font-size: 13.5px; font-weight: 650; }
.m-grupo { display: flex; align-items: baseline; gap: 10px; padding: 22px 0 8px; border-bottom: 1px solid ${C.raya2}; font-size: 15px; font-weight: 700; }
.m-nota { font-size: 13.5px; color: ${C.muted}; }
.m-pie-n { display: flex; flex-direction: column; gap: 8px; font-size: 14px; color: ${C.tinta2}; }
`;

const accion = (r) => { if (r.st.c === 'atendida' || r.st.c === 'enmesa' || r.st.c === 'confirmada') return '';
  if (!r.tel) return `<div class="r-acc"><button class="m-b m-ba" type="button">${IC.externo(17)}Abrir en OpenTable</button></div>`;
  if (r.st.c === 'tarde') return `<div class="r-acc"><button class="m-b m-bp m-ba" type="button">${IC.tel(17)}Llamar</button><button class="m-b m-ba" type="button">${IC.chat(17)}WhatsApp</button></div>`;
  return `<div class="r-acc"><button class="m-b m-bp m-ba" type="button">${IC.chat(17)}Confirmar</button><button class="m-b m-ba" type="button">${IC.tel(17)}Llamar</button></div>`; };
const fila = (r, u) => { const [cls, ico] = ESTADO[r.st.c], n = notas(r, 15), meta = [TIPO[r.tipo][0], r.prepago ? 'ya pagó' : '', r.faltas ? '<span class="e-mal">no llegó una vez</span>' : r.visitas ? `${r.visitas + 1}ª visita` : '', r.origen === 'phone' ? 'por teléfono' : ''].filter(Boolean);
  return `<div class="r${u ? ' r-u' : ''}${r.st.c === 'atendida' ? ' r-hecha' : ''}" role="listitem">
  <a class="r-a" href="#reservacion" aria-label="${esc(`${r.hora}, ${r.nombre}, ${r.personas} personas, ${r.mesa}, ${r.st.t}`)}">
    <span class="r-izq"><span class="r-h cif tab">${r.hora}</span><span class="r-m tab">${r.mesa}</span></span>
    <span class="r-med"><span class="r-n">${esc(r.nombre)}</span><span class="r-s"><span class="r-sw" style="background: ${TIPO[r.tipo][1]}"></span>${meta.join(', ')}</span></span>
    <span class="r-der"><span class="r-p cif tab"><span${r.personas >= 6 ? ' class="r-pg"' : ''}>${r.personas}</span> <span class="r-pu">pers.</span></span><span class="r-e ${cls}">${IC[ico](15)}${r.st.t}</span></span>
  </a>${n.length ? `\n  <div class="r-x">${n.map(([i, t]) => `<div class="r-o"><span class="c-oi">${i}</span><span>${esc(t)}</span></div>`).join('')}</div>` : ''}${accion(r) ? `\n  ${accion(r)}` : ''}
</div>`; };
const filas = (rs) => rs.map((r, i) => fila(r, i === rs.length - 1)).join('\n');
const hoyAv = avisos.slice(0, 3);
// A desktop block without its heading and lead paragraph (the foldable row carries those on the phone).
const cuerpo = (b) => b.replace(/^<div class="ade-b">\s*/, '').replace(/<\/div>\s*$/, '').replace(/<h2[^>]*>.*?<\/h2>\s*/s, '').replace(/<p class="ade-p">.*?<\/p>\s*/s, '');
const txt = (b) => b.match(/<p class="ade-p">(.*?)<\/p>/s)[1];

export const html = `<div class="pg movil">
${barraM()}
<section class="m-banda" aria-label="El día">
  <div>
    ${climaTxt ? `<div class="m-clima">${IC[climaIc](17)}<span>${climaTxt}</span></div>` : ''}
    <div class="m-titulo"><h1 class="m-titulo-t bodoni">${DiaLargo}</h1><button class="m-titulo-b" type="button" aria-label="Elegir otra fecha">${IC.abajo(22)}</button></div>
  </div>
  <div class="m-dias" role="group" aria-label="Días de esta semana">
    ${semana.map((d) => `<button class="m-dia${d.hoy ? ' m-dia-on' : ''}" type="button"${d.hoy ? ' aria-pressed="true"' : ''}><span class="m-dia-d">${d.hoy ? 'Hoy' : d.d} ${d.n}</span><span class="m-dia-n cif tab">${d.res}</span></button>`).join('\n    ')}
  </div>
  <div class="m-heroe">
    <div class="m-heroe-n cif">${hoy.esperadas}</div>
    <div><div class="m-heroe-t">personas esperadas hoy</div><p class="m-heroe-s">${esperadasTel}</p></div>
  </div>
  <div>
    <div class="m-fila"><span>Ya llegaron</span><span class="m-fila-v cif tab">${hoy.llegaron} <span class="m-fila-u">de ${hoy.esperadas}</span></span></div>
    <div class="m-fila"><span>En mesa ahora</span><span class="m-fila-v cif tab">${hoy.enMesa} <span class="m-fila-u">${enCuantos(hoy.mesasEnMesa, 'mesa', 'mesas')}</span></span></div>
    <div class="m-fila"><span>Por llegar con reservación</span><span class="m-fila-v cif tab">${hoy.porLlegar} <span class="m-fila-u">${enCuantos(hoy.reservasPorLlegar, 'mesa', 'mesas')}</span></span></div>
    <div class="m-fila" style="padding-bottom: 0"><span>Siguiente llegada</span><span class="m-fila-v cif tab">${siguienteV} <span class="m-fila-u">${siguienteU}</span></span></div>
  </div>
  <div>
    <div class="m-sub">Llegadas cada media hora</div>
    ${pulso({ w: 358, h: 164, bins, ahoraMin: AHORA, compacto: true })}
    <div class="ley" style="margin-top: 8px"><span class="ley-i"><span class="sw" style="background: ${C.papel}"></span>Llegó con reservación</span><span class="ley-i"><span class="sw" style="background: rgba(241,236,223,.42)"></span>Llegó sin reservación</span><span class="ley-i"><span class="sw" style="border: 1.5px solid ${C.papel}"></span>Reservó y aún no llega</span>${hayNormal ? `<span class="ley-i"><span class="sw" style="background: rgba(241,236,223,.14)"></span>${unDiaNormal}</span>` : ''}</div>
  </div>
</section>

<main class="m-cuerpo">
  <section class="m-sec" aria-label="Por resolver">
    <div class="m-hc"><h2 class="m-h bodoni bodoni-t">Por resolver</h2><span class="sub">${avisos.length} pendientes</span></div>
    <div>
      ${hoyAv.map((a) => `<div class="m-av"><div class="pr-a"><span class="pr-w">${a.cuando}</span><button class="m-av-x" type="button" aria-label="Ocultar hasta mañana">${IC.equis(17)}</button></div><p class="pr-t">${a.txt}</p><div class="m-acc">${a.acc.map(([ic, t, p]) => `<button class="m-b m-ba${p ? ' m-bp' : ''}" type="button">${IC[ic](17)}${t}</button>`).join('')}</div></div>`).join('\n      ')}
      <button class="m-mas" type="button" style="border-top: 0"><span>3 más: mañana, más adelante y días pasados</span>${IC.abajo(20)}</button>
    </div>
  </section>

  <section class="m-sec" aria-label="Reservaciones de hoy">
    <div class="m-hc"><h2 class="m-h bodoni bodoni-t">Reservaciones de hoy</h2><span class="sub">${vivas.length} mesas</span></div>
    <button class="m-ver" type="button" aria-label="Filtrar: todas"><span>Ver <b>todas</b>, las que faltan primero</span>${IC.abajo(20)}</button>
    <div class="m-tipos">${porTipo.map((x) => `<span class="m-tipo"><span class="sw" style="background: ${TIPO[x.k][1]}"></span>${TIPO[x.k][0]} ${x.p}</span>`).join('')}</div>
    <div role="list">
${filas(yaDebian)}
      <div class="m-ahora">${IC.luna(15)}<span>Ahora, ${reloj}</span><span class="ahora-l"></span></div>
${filas(despues)}
      <h3 class="m-grupo">En mesa<span class="grupo-n">${enMesa.length} con reservación, ${personas(enMesa)} personas</span></h3>
${filas(enMesa)}
    </div>
    <button class="m-mas" type="button" aria-expanded="false"><span>Ya atendidas: ${hechas.length} grupos, ${personas(hechas)} personas</span>${IC.abajo(20)}</button>
    <div class="m-pie-n">
      <div class="pie-f"><span class="c-oi">${IC.grupo(16)}</span><span>Sin reservación van ${hoy.llegaronWalk} personas en ${walkins.length} mesas. Siguen en M7, PIR1, PIR2, M3, PIR3 y ARC4.</span></div>
      <div class="pie-f"><span class="c-oi">${IC.prohibido(16)}</span><span>Una cancelada: 12:30 para 2, en la M3.</span></div>
    </div>
  </section>

  <section class="m-sec" aria-label="Para el servicio">
    <div class="m-hc"><h2 class="m-h bodoni bodoni-t">Para el servicio</h2></div>
    <div>
      ${breve.map(([ic, e, t], i) => `<div class="br-i${i === breve.length - 1 ? ' br-u' : ''}"${i ? '' : ' style="padding-top: 0"'}><div class="br-e">${IC[ic](16)}${e}</div><p class="br-t">${t}</p></div>`).join('\n      ')}
    </div>
  </section>

  <section class="m-sec" aria-label="Mesas por hora">
    <div class="m-hc"><h2 class="m-h bodoni bodoni-t">Mesas por hora</h2></div>
    <p class="m-p">${LIBRES}</p>
    ${mesas({ w: 358, filas: filasMesas, ahoraMin: AHORA, alto: 16, hueco: 3, pi: 40, cada: 2 })}
    <div class="ley" style="color: ${C.muted}">${Object.values(TIPO).map(([n, c]) => `<span class="ley-i"><span class="sw" style="background: ${c}"></span>${n}</span>`).join('')}<span class="ley-i"><span class="sw" style="background: ${C.suave}; border: 1px solid ${C.raya2}"></span>Sin reservación</span><span class="ley-i"><span class="sw" style="border: 1.5px solid ${C.tinta2}"></span>Reservó y aún no llega</span><span class="ley-i">${IC.luna(13)}Ahora</span></div>
  </section>

  <section aria-label="Lo que viene" style="border-top: 1px solid ${C.raya2}">
    ${acordeon('La semana contra una semana normal', txt(bloqueSemana), cuerpo(bloqueSemana), { abierto: true })}
    ${acordeon('Los próximos meses', 'Diciembre va en 388 de las 479 personas del año pasado. Enero, en 51 de 588.', cuerpo(bloqueMeses))}
    ${acordeon('Con cuánta anticipación reservan', 'Una de cada tres mesas se reserva el mismo día.', cuerpo(bloqueAnt), { ultimo: true })}
  </section>
  <p class="m-nota">Reservaciones de OpenTable, leídas hace 2 min.</p>
</main>
${pieM('reservas')}
</div>`;

export const meta = { archivo: 'Reservas-movil', titulo: 'Reservas, móvil', w: 390 };
