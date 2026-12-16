// Reservas on the desktop, final version. Hoy as a list with the booking's sheet beside it; Hoy by tables with the
// pre-shift brief beside it; Semana with what is waiting on other days beside it. The side panel never takes the host
// out of the shift.
import { IC, esc, cssBase, cssCromo, barraPc, subPc, tipo, delta, sobreDe } from './base.mjs';
import { cssR, cssRpc, comoVa, leyendaPulso, elPulso, fila, cabFilas, ficha, breve, mesasHora, leyendaMesas, urgentes, tranquilas, enMesa, atendidas, vivas, hoy, LIBRES } from './r-partes.mjs';
import { de, elegida, avance, ocupadas, semanas, pendientesDias, abiertasDias, nPendientesDias, mes, mesTotales, ritmo, llegadas, comoReservan, anticipacion } from './r-datos.mjs';
import { diceHorasMes, horasPie, ventanaLlegan, ventanaAnticipacion, reservasMesTxt } from './m-dice.mjs';
import { escalaSemanas, hayNormalSemanas, hayTardias, normalEnSemanas, contraNormal, diceDia, encabezado, conEstimacion, abiertasTxt, abiertasBoton } from './s-dice.mjs';
import { normalSon, lista, esperadasResumen } from '../src/dice.mjs';
import { dura, gancho } from '../src/dia.mjs';
import { MESAS } from '../datos-sabado.mjs';

export const cssPc = (T) => cssBase(T) + cssCromo(T) + cssR(T) + cssRpc(T) + `
.d-cab { max-width: 1366px; margin: 0 auto; padding: 22px 24px 22px; display: flex; flex-wrap: wrap; gap: 20px 56px; align-items: flex-end; }
.d-cab-i { flex: 1 1 420px; max-width: 500px; display: flex; flex-direction: column; gap: 14px; }
.d-tit { font-size: 32px; line-height: 1.08; }
.d-clima { display: flex; align-items: center; gap: 7px; margin-top: 4px; }
.d-mov { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 10px; }
.d-va { display: flex; flex-direction: column; gap: 9px; }
.d-cab-d { flex: 999 1 520px; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.d-cab-dc { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 4px 20px; }
.d-dos { max-width: 1366px; margin: 0 auto; padding: 0 24px 40px; display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start; }
.d-col { flex: 999 1 620px; min-width: 0; display: flex; flex-direction: column; gap: 20px; }
.d-main { min-width: 0; background: ${T.hoja}; border: 1px solid ${T.raya}; border-radius: 12px; }
.d-insp { flex: 1 1 360px; max-width: 400px; background: ${T.hoja}; border: 1px solid ${T.raya}; border-radius: 12px; padding: 12px 20px 22px; }
.d-insp-c { display: flex; align-items: center; justify-content: space-between; min-height: 36px; margin: 0 -8px 6px 0; }
.d-herr { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 16px; padding: 0 12px 0 20px; border-bottom: 1px solid ${T.raya}; }
.d-herr .pest { border-bottom: 0; }
.d-herr-t { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 12px; padding: 14px 0; }
.d-herr-d { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 8px 0; }
.d-pie { padding: 12px 20px 14px; border-top: 1px solid ${T.raya}; display: flex; flex-wrap: wrap; gap: 4px 28px; font-size: 13px; color: ${T.tinta3}; }
.d-ley { padding: 12px 20px 0; }
.d-tc { padding: 16px 20px 6px; display: flex; flex-direction: column; gap: 2px; }
.d-tt { padding: 8px 20px 12px; }

.t { width: 100%; table-layout: fixed; overflow: clip; }
.t th, .t td { text-align: left; vertical-align: middle; padding: 10px 12px 10px 0; border-bottom: 1px solid ${T.raya}; font-weight: 400; }
.t thead th { vertical-align: bottom; padding: 0 12px 8px 0; font-size: 13px; font-weight: 600; color: ${T.tinta3}; }
.t tbody tr:last-child th, .t tbody tr:last-child td { border-bottom: 0; }
.t .n { text-align: right; }
.t .u { padding-right: 0; }

.sm-cab { max-width: 1366px; margin: 0 auto; padding: 22px 24px 22px; display: flex; flex-wrap: wrap; gap: 20px 40px; align-items: flex-start; }
.sm-cab-i { flex: 1 1 380px; display: flex; flex-direction: column; gap: 12px; }
.sm-mov { display: flex; align-items: center; gap: 8px; }
.sm-res { flex: 1 1 300px; max-width: 380px; display: flex; flex-direction: column; gap: 6px; padding-left: 20px; border-left: 1px solid ${T.raya2}; }
.sm-n { font-size: 34px; line-height: 1; }
.sem-c { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 20px; padding: 16px 20px 12px; }
.dia { display: flex; align-items: center; gap: 20px; padding: 14px 12px 14px 20px; border-top: 1px solid ${T.raya}; }
.dia-hoy { background: ${T.hoja2}; box-shadow: inset 3px 0 0 ${T.acento}; }
.dia-1 { flex: none; width: 138px; display: flex; flex-direction: column; gap: 1px; }
.dia-n { display: inline-flex; align-items: center; gap: 8px; }
.dia-h { padding: 1px 7px 2px; border-radius: 9px; background: ${T.acento}; color: ${T.sobre}; font-size: 12px; font-weight: 700; }
.dia-2 { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.dia-3 { flex: none; width: 168px; display: flex; flex-direction: column; align-items: flex-end; text-align: right; }
.dia-v { display: inline-flex; align-items: baseline; gap: 6px; }
.dia-vn { font-size: 26px; line-height: 1.1; }
.dia-4 { flex: none; width: 196px; display: flex; flex-direction: column; gap: 2px; font-size: 13px; }
.dia-5 { flex: none; color: ${T.tinta3}; display: inline-flex; }
.db { position: relative; height: 14px; }
.db-f { display: flex; gap: 2px; height: 14px; }
.db-s { display: block; height: 14px; border-radius: 3px; min-width: 3px; box-shadow: inset 0 0 0 1px ${T.borde}; }
.db-n { position: absolute; top: -4px; width: 0; height: 22px; border-left: 2px solid ${T.tinta}; }
.pd-g { padding: 14px 0 6px; border-top: 1px solid ${T.raya}; display: flex; flex-direction: column; gap: 4px; }
.pd-f { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 0; }
.pd-q { min-width: 0; display: flex; flex-direction: column; }
.cal { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 1px; background: ${T.raya}; border-top: 1px solid ${T.raya}; border-radius: 0 0 12px 12px; overflow: hidden; }
.cal-h { background: ${T.hoja}; padding: 8px 14px; font-size: 13px; font-weight: 600; color: ${T.tinta3}; }
.cal-c { background: ${T.hoja}; padding: 10px 14px 12px; min-height: 120px; display: flex; flex-direction: column; gap: 5px; }
.cal-hoy { background: ${T.hoja2}; box-shadow: inset 0 0 0 2px ${T.acento}; }
.cal-1 { display: flex; align-items: center; gap: 8px; font-size: 13px; color: ${T.tinta2}; min-height: 20px; }
.cal-n { font-weight: 650; color: ${T.tinta}; }
.cal-v { font-size: 26px; line-height: 1.05; }
.cal-p { opacity: 1; }
.rt-f { display: flex; flex-direction: column; gap: 6px; padding: 11px 0 12px; border-top: 1px solid ${T.raya}; }
.rt-1 { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.rt-b { position: relative; height: 12px; }
.rt-s { position: absolute; left: 0; top: 0; height: 12px; border-radius: 0 3px 3px 0; background: ${T.datoF}; box-shadow: inset 0 0 0 1.5px ${T.dato}; }
.rt-t { position: absolute; top: -4px; width: 0; height: 20px; border-left: 2px solid ${T.tinta}; }
.m3 { display: flex; flex-wrap: wrap; }
.m3-c { min-width: 0; padding: 20px 20px 22px; display: flex; flex-direction: column; gap: 12px; }
.m3-l { box-shadow: inset 1px 0 0 ${T.raya}; }
.hm { display: grid; gap: 3px; align-items: center; }
.hm-h { font-size: 13px; color: ${T.tinta3}; text-align: center; }
.hm-d { font-size: 13px; color: ${T.tinta2}; white-space: nowrap; }
.hm-c { height: 30px; border-radius: 4px; display: grid; place-items: center; font-size: 13px; font-weight: 600; }
.hm-0 { box-shadow: inset 0 0 0 1px ${T.raya}; }
.bh-f { display: flex; flex-direction: column; gap: 5px; padding: 9px 0 10px; border-top: 1px solid ${T.raya}; }
.bh-1 { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.bh-b { display: block; height: 10px; border-radius: 0 3px 3px 0; background: ${T.dato}; }
`;
export const VISTAS = ['Día', 'Semana', 'Meses'];
export const acciones = (resumen) => `<a class="bt bt-d" href="#resumen"${resumen ? ' aria-current="true"' : ''}>${IC.hoja(16)}Resumen de servicio</a><a class="bt bt-d" href="#nueva">${IC.mas(16)}Nueva reservación${IC.externo(14)}</a>`;
const cabecera = (T) => `<section class="d-cab" aria-label="Cómo va el día">
  <div class="d-cab-i">
    <div><h1 class="dsp d-tit">Sábado 19 de diciembre</h1>
      <div class="d-mov"><button class="bt bt-d" type="button" aria-label="Día anterior">${IC.izq(16)}</button><button class="bt bt-d" type="button">Hoy</button><button class="bt bt-d" type="button" aria-label="Día siguiente">${IC.der(16)}</button><span class="sm mut d-clima" style="margin: 0 0 0 6px">${IC.sol(16)}<span>24° y despejado. Servicio hasta las 18:00.</span></span></div></div>
    <div class="d-va">
      ${comoVa()}
      <p class="dice"><b class="ink">${hoy.enMesa}</b> están en mesa. Faltan <b class="ink">${avance.porLlegar}</b> con reservación y unas ${avance.sinReserva} sin reservar. Siguiente llegada: <b class="ink">13:30</b>.</p>
      <p class="dice"><b class="ink">Mesas libres ahora:</b> ${LIBRES.length ? lista(LIBRES.map((x) => x[0])) : 'ninguna'}.</p>
    </div>
  </div>
  <div class="d-cab-d">
    <div class="d-cab-dc"><span class="eti">Llegadas cada media hora</span>${leyendaPulso(T)}</div>
    <div class="desl"><div style="min-width: 740px">${elPulso(T, { w: 800, h: 150, cada: 1 })}</div></div>
  </div>
</section>`;
const cambio = (vista) => `<div class="d-herr-d"><button class="bt bt-d" type="button">${IC.filtro(16)}Filtrar</button><div class="seg" role="group" aria-label="Cómo verlas"><button class="seg-b${vista === 'lista' ? ' seg-on' : ''}" type="button"${vista === 'lista' ? ' aria-pressed="true"' : ''}>${IC.lista(16)}Lista</button><button class="seg-b${vista === 'mesas' ? ' seg-on' : ''}" type="button"${vista === 'mesas' ? ' aria-pressed="true"' : ''}>${IC.mesas(16)}Mesas</button></div></div>`;
const pestanas = `<nav class="pest" aria-label="Estado"><a class="pest-a pest-on" href="#porllegar" aria-current="true">Por llegar<span class="pest-n tab">${urgentes.length + tranquilas.length}</span></a><a class="pest-a" href="#enmesa">En mesa<span class="pest-n tab">${enMesa.length}</span></a><a class="pest-a" href="#atendidas">Atendidas<span class="pest-n tab">${atendidas.length}</span></a></nav>`;

// ---------- Semana ----------
const escala = escalaSemanas;                                    // 100 people, or more when a day of the two weeks is busier
function dia(T, x, i) {
  const w = (n) => `${((n / escala) * 100).toFixed(1)}%`, seg = (n, st) => (n ? `<span class="db-s" style="flex: ${n} 1 0; ${st}"></span>` : '');
  const barra = `<div class="db"><div class="db-f" style="width: ${w(x.total)}">${seg(x.res, `background: ${T.dato}`)}${seg(x.walk, `background: ${T.d[2]}`)}${seg(x.falta, `background: ${T.datoF}; box-shadow: inset 0 0 0 1.5px ${T.dato}`)}${seg(x.sinRes, `background: ${T.d[1]}`)}</div>${x.normal > 0 ? `<span class="db-n" style="left: ${w(x.normal)}"></span>` : ''}</div>`;
  // a line with nothing to say is left out: no weather on record, no usual day to compare with
  const dice = diceDia(x), contra = contraNormal(x);
  return `<a class="dia${x.hoy ? ' dia-hoy' : ''}" href="#dia-${x.n}"${gancho('fecha', x.fecha)}${i ? '' : ' style="border-top: 0"'}>
      <span class="dia-1"><span class="dia-n"><span class="tit">${x.d} ${x.n}</span>${x.hoy ? '<span class="dia-h">hoy</span>' : ''}</span>${x.clima ? `<span class="sm mut" style="display: inline-flex; align-items: center; gap: 6px">${IC[x.clima[0]](15)}${x.clima[1]}° y ${x.clima[2]}</span>` : ''}</span>
      <span class="dia-2">${barra}<span class="sm mut">${dice}</span></span>
      <span class="dia-3"><span class="dia-v"><span class="fig dia-vn">${x.total}</span><span class="sm sec">${x.pasado ? 'atendidas' : 'esperadas'}</span></span>${contra ? `<span class="sm mut">${contra}</span>` : ''}</span>
      <span class="dia-4">${x.mal ? `<span class="t-mal neg">${x.mal}</span>` : ''}${x.nota ? `<span class="sec">${x.nota}</span>` : ''}${!x.mal && !x.nota ? '<span class="mut">Nada por resolver</span>' : ''}</span>
      <span class="dia-5">${IC.der(18)}</span>
    </a>`;
}
const leyendaSemana = (T, conNormal = true) => `<div class="ley"><span class="ley-i"><span class="sw" style="background: ${T.dato}"></span>Llegó con reservación</span><span class="ley-i"><span class="sw" style="background: ${T.d[2]}"></span>Llegó sin reservación</span><span class="ley-i"><span class="sw" style="background: ${T.datoF}; box-shadow: inset 0 0 0 1.5px ${T.dato}"></span>Reservó y falta</span><span class="ley-i"><span class="sw" style="background: ${T.d[1]}"></span>Sin reservar, estimación</span>${conNormal ? `<span class="ley-i"><span style="width: 0; height: 14px; border-left: 2px solid ${T.tinta}; display: block; margin: 0 4px"></span>Un día normal</span>` : ''}</div>`;
const pc = (a, b) => Math.round(((a - b) / b) * 100);

// ---------- Meses ----------
function celda(T, x) {
  const w = (n) => `${Math.min(100, n).toFixed(1)}%`, seg = (n, st) => (n ? `<span class="db-s" style="flex: ${n} 1 0; height: 8px; ${st}"></span>` : '');
  return `<a class="cal-c${x.hoy ? ' cal-hoy' : ''}" href="#dia-${x.n}">
      <span class="cal-1"><span class="cal-n tab">${x.n}${x.otro ? ` ${x.otro}` : ''}</span>${x.hoy ? '<span class="dia-h">hoy</span>' : ''}${x.nota ? `<span>${x.nota}</span>` : ''}</span>
      <span class="fig cal-v"${x.pasado ? '' : ''}>${x.total}</span>
      <span class="db" style="height: 8px"><span class="db-f" style="width: ${w(x.total)}; height: 8px">${seg(x.res, `background: ${T.dato}`)}${seg(x.walk, `background: ${T.d[2]}`)}${seg(x.falta, `background: ${T.datoF}; box-shadow: inset 0 0 0 1.5px ${T.dato}`)}${seg(x.sinRes, `background: ${T.d[1]}`)}</span><span class="db-n" style="left: ${w(x.normal)}; top: -3px; height: 14px; border-left-width: 1.5px"></span></span>
      ${x.mal ? `<span class="sm t-mal neg">${x.mal}</span>` : `<span class="sm mut">${x.pasado ? `${x.res} con reservación` : x.hoy ? `ya llegaron ${x.res + x.walk}` : `${x.falta} con reservación`}</span>`}
    </a>`;
}
function calorLlegadas(T) {
  const max = Math.max(0, ...llegadas.dias.flatMap((d) => d[1])), pico = llegadas.dias.find((d) => d[1].includes(max)) || ['', []];
  const tono = (v) => { if (!v) return ['', T.tinta3]; const p = Math.min(4, Math.ceil((v / max) * 5) - 1); return [T.s[p], sobreDe(T, T.s[p])]; };
  return `<div class="desl"><div class="hm" style="grid-template-columns: 78px repeat(${llegadas.horas.length}, minmax(0, 1fr)); min-width: 520px" role="img" aria-label="Personas que llegan por hora en un día usual. El pico: ${pico[0].toLowerCase()} a las ${llegadas.horas[pico[1].indexOf(max)]}:00, ${max} personas">
    <span></span>${llegadas.horas.map((h) => `<span class="hm-h tab">${h}:00</span>`).join('')}
    ${llegadas.dias.map(([d, vs]) => `<span class="hm-d">${d}</span>${vs.map((v) => { const [f, c] = tono(v); return `<span class="hm-c tab${f ? '' : ' hm-0'}" style="${f ? `background: ${f}; ` : ''}color: ${c}">${v || ''}</span>`; }).join('')}`).join('\n    ')}
  </div></div>`;
}
const barras = (filas, total, sufijo, colores = []) => `<div>${filas.map(([e, v], i) => `<div class="bh-f"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="bh-1"><span>${e}</span><span class="neg tab">${sufijo ? `${v}%` : `${Math.round((v / total) * 100)}%`}</span></div><span class="bh-b" style="width: ${((v / Math.max(1, ...filas.map((f) => f[1]))) * 100).toFixed(1)}%${colores[i] ? `; background: ${colores[i]}` : ''}"></span></div>`).join('')}</div>`;

export const marcos = {
  hoy: (T, { quien = elegida ? elegida.nombre : '' } = {}) => ({ titulo: 'Reservas, hoy (lista y ficha)', w: 1366, pagina: true, css: cssPc(T), html: `<div class="pg">
${barraPc(T, 'reservas')}
${subPc(VISTAS, 'Día', acciones(false))}
${cabecera(T)}
<div class="d-dos">
  <div class="d-col">
  <main class="d-main" aria-label="Reservaciones de hoy">
    <div class="d-herr">${pestanas}${cambio('lista')}</div>
    <div class="desl"><div style="min-width: 800px">
    ${cabFilas()}
    <div class="gh-d"><h2 class="gh-t t-mal">Por resolver<span class="gh-n tab">${urgentes.length}</span></h2><button class="bt bt-d bt-t" type="button" style="font-size: 13px">${IC.orden(15)}Ver por hora</button></div>
    <div role="list">
${urgentes.map((r) => fila(T, r, { sel: r.nombre === quien })).join('\n')}
    </div>
    <div class="gh-d"><h2 class="gh-t">Confirmadas<span class="gh-n tab">${tranquilas.length}</span></h2></div>
    <div role="list">
${tranquilas.map((r, i) => fila(T, r, { sel: r.nombre === quien, ultima: i === tranquilas.length - 1 })).join('\n')}
    </div>
    </div></div>
    <div class="d-pie"><span>Una cancelada hoy: 12:30 para 2, en la M3.</span><span>3 por resolver en otros días, en <a class="enl" href="#semana">Semana</a>.</span></div>
  </main>
  </div>
  <aside class="d-insp" aria-label="Reservación de ${esc(quien)}">
    <div class="d-insp-c"><span class="eti">Reservación</span><button class="ib ib-d" type="button" aria-label="Cerrar">${IC.equis(18)}</button></div>
    ${de(quien) ? ficha(T, de(quien), { pc: true }) : ''}
  </aside>
</div>
</div>` }),

  mesas: (T) => ({ titulo: 'Reservas, hoy (mesas y resumen de servicio)', w: 1366, pagina: true, css: cssPc(T), html: `<div class="pg">
${barraPc(T, 'reservas')}
${subPc(VISTAS, 'Día', acciones(true))}
${cabecera(T)}
<div class="d-dos">
  <div class="d-col">
  <main class="d-main" aria-label="Mesas por hora">
    <div class="d-herr"><div class="d-herr-t"><h2 class="tit">Mesas por hora</h2><span class="sm mut">${MESAS.length} ${MESAS.length === 1 ? 'mesa' : 'mesas'}, de 10:00 a 19:00</span></div>${cambio('mesas')}</div>
    <div class="d-ley">${leyendaMesas(T)}</div>
    <div class="desl">${mesasHora(T)}</div>
  </main>
  <section class="d-main" aria-label="Mesas que se desocupan">
    <div class="d-tc"><h2 class="tit">Mesas que se desocupan</h2><p class="sm mut">Estimación: la hora en que se sentaron más lo que suele durar cada tipo de visita.</p></div>
    <div class="d-tt desl">
    <table class="t" style="min-width: 640px">
      <thead><tr><th scope="col" style="width: 12%">Mesa</th><th scope="col" style="width: 27%">En mesa</th><th scope="col" class="n" style="width: 11%">Personas</th><th scope="col" class="n" style="width: 12%">Se sentó</th><th scope="col" style="width: 20%">Se desocupa hacia</th><th scope="col" class="u" style="width: 18%">Después</th></tr></thead>
      <tbody>
      ${ocupadas.map((o) => `<tr><th scope="row"><div class="neg tab">${o.mesa}</div></th><td><div>${o.tipo ? `<span class="kd"><span class="kd-s" style="background: ${T.tipo[o.tipo]}"></span>${esc(o.quien)}</span>` : `<span class="sec">${o.quien}</span>`}</div></td><td class="n"><div class="tab">${o.personas}</div></td><td class="n"><div class="tab">${o.desde}</div></td><td><div>${o.pasada ? `<span class="mut">Ya pasó su tiempo usual: lleva ${dura(o.lleva)}</span>` : `<span class="neg tab">${o.hasta}</span><span class="mut">${o.falta > 0 ? `, en ${o.falta >= 60 ? `${Math.floor(o.falta / 60)} h${o.falta % 60 ? ` ${o.falta % 60} min` : ''}` : `${o.falta} min`}` : ', ya'}</span>`}</div></td><td class="u"><div>${o.sig ? esc(o.sig) : '<span class="mut">Queda libre</span>'}</div></td></tr>`).join('\n      ') || '<tr><td colspan="6"><div class="mut">No hay nadie en mesa.</div></td></tr>'}
      </tbody>
    </table>
    </div>
  </section>
  </div>
  <aside class="d-insp" aria-label="Resumen de servicio">
    <div class="d-insp-c"><span class="eti">Resumen de servicio</span><button class="ib ib-d" type="button" aria-label="Cerrar">${IC.equis(18)}</button></div>
    <div style="display: flex; flex-direction: column; gap: 14px">
      <div class="d-va"><div class="van"><span class="fig van-n">${hoy.esperadas}</span><span class="van-t">personas esperadas</span></div>
        <p class="dice">${esperadasResumen} ${normalSon}</p></div>
      <div class="fila-bt"><button class="bt bt-d bt-p bt-x" type="button">${IC.chat(16)}Mandar al equipo</button><button class="bt bt-d bt-x" type="button">${IC.imprimir(16)}Imprimir</button></div>
      ${breve(T, { plegar: true })}
    </div>
  </aside>
</div>
</div>` }),

  semana: (T) => { const [a, b] = semanas, hecho = a.dias.filter((x) => x.pasado), hTot = hecho.reduce((s, x) => s + x.total, 0), hNor = hecho.reduce((s, x) => s + x.normal, 0), falta = a.total - hTot;
    return { titulo: 'Reservas, semana', w: 1366, pagina: true, css: cssPc(T), html: `<div class="pg">
${barraPc(T, 'reservas')}
${subPc(VISTAS, 'Semana', acciones(false))}
<section class="sm-cab" aria-label="Las dos semanas">
  <div class="sm-cab-i">
    <h1 class="dsp d-tit">Del 16 al 27 de diciembre</h1>
    <div class="sm-mov"><button class="bt bt-d" type="button" aria-label="Dos semanas antes">${IC.izq(16)}</button><button class="bt bt-d" type="button">Esta semana</button><button class="bt bt-d" type="button" aria-label="Dos semanas después">${IC.der(16)}</button></div>
  </div>
  <div class="sm-res"><span class="eti">Esta semana</span><div class="van"><span class="fig sm-n">${a.total}</span><span class="van-t">personas</span></div>
    <p class="dice">De miércoles a viernes se atendió a <b class="ink">${hTot}</b>, ${pc(hTot, hNor)}% más de lo normal. Entre hoy y mañana se esperan <b class="ink">${falta}</b>.</p></div>
  <div class="sm-res"><span class="eti">La semana que viene</span><div class="van"><span class="fig sm-n">${b.total}</span><span class="van-t">personas esperadas</span></div>
    <p class="dice">Va <b class="ink">${Math.abs(pc(b.total, b.normal))}% abajo</b> de una semana normal. Los días más flojos: el miércoles 23 y el sábado 26.</p></div>
</section>
<div class="d-dos">
  <div class="d-col">
  ${semanas.map((s, n) => `<section class="d-main" aria-label="${s.titulo}">
    <div class="sem-c"><h2 class="tit">${encabezado(s)}</h2>${n === 0 ? leyendaSemana(T, hayNormalSemanas) : conEstimacion(s) ? `<span class="sm mut">Lo reservado hasta hoy más lo que suele llegar sin reservar</span>` : ''}</div>
    <div class="desl"><div style="min-width: 800px">
    ${s.dias.map((x, i) => dia(T, x, i)).join('\n    ')}
    </div></div>
  </section>`).join('\n  ')}
  <p class="sm mut" style="padding: 0 4px">Cerrado lunes y martes. ${hayTardias ? 'Sin reservar: quienes suelen reservar todavía para ese día y quienes suelen llegar sin reservación (promedio de los últimos seis de ese día de la semana).' : 'Sin reservar: lo que suele llegar sin reservación ese día de la semana (promedio de los últimos seis).'}${hayNormalSemanas ? ` Un día normal: el promedio de ese día de la semana ${normalEnSemanas}.` : ''}</p>
  </div>
  <aside class="d-insp" aria-label="Por resolver en otros días">
    <div class="d-insp-c"><span class="eti">Por resolver en otros días</span><span class="sm mut tab" style="padding-right: 8px">${nPendientesDias}</span></div>
    ${pendientesDias.map((g, i) => `<section class="pd-g"${i ? '' : ' style="border-top: 0; padding-top: 4px"'}>
      <h3 class="br-t t-mal">${IC.alerta(16)}<span>${g.cuando}</span></h3><p class="sec">${g.n} ${g.que.toLowerCase()}</p>
      <div>${g.filas.map(([q, d, acc, id, f]) => `<div class="pd-f"><span class="pd-q"><span class="neg">${esc(q)}</span><span class="sm mut">${d}</span></span><button class="bt bt-d" type="button"${gancho('id', id)}${gancho('fecha', f)}>${acc === 'Confirmar' ? IC.chat(15) : IC.externo(15)}${acc}</button></div>`).join('')}</div>
    </section>`).join('\n    ')}${abiertasDias ? `
    <section class="pd-g"${pendientesDias.length ? '' : ' style="border-top: 0; padding-top: 4px"'}>
      <h3 class="br-t t-av">${IC.reloj(16)}<span>Días pasados</span></h3>
      <p class="sec">${abiertasTxt}</p>
      <div class="fila-bt" style="padding: 8px 0 4px"><button class="bt bt-d" type="button"${gancho('fecha', abiertasDias.fecha)}>${abiertasBoton}</button></div>
    </section>` : ''}${nPendientesDias ? '' : '<p class="sec" style="padding: 4px 0 10px">Nada por resolver en otros días.</p>'}
  </aside>
</div>
</div>` }; },

  meses: (T) => { const m = mesTotales, maxR = 110, tot = comoReservan.reduce((a, x) => a + x[1], 0);
    return { titulo: 'Reservas, meses', w: 1366, pagina: true, css: cssPc(T), html: `<div class="pg">
${barraPc(T, 'reservas')}
${subPc(VISTAS, 'Meses', acciones(false))}
<section class="sm-cab" aria-label="El mes">
  <div class="sm-cab-i">
    <h1 class="dsp d-tit">Diciembre de 2026</h1>
    <div class="sm-mov"><button class="bt bt-d" type="button" aria-label="Mes anterior">${IC.izq(16)}</button><button class="bt bt-d" type="button">Este mes</button><button class="bt bt-d" type="button" aria-label="Mes siguiente">${IC.der(16)}</button></div>
  </div>
  <div class="sm-res"><span class="eti">Hasta ayer</span><div class="van"><span class="fig sm-n">${m.hecho}</span><span class="van-t">personas atendidas</span></div>
    <p class="dice">En 13 días de servicio. <b class="ink">209</b> llegaron con reservación, el 37%.</p></div>
  <div class="sm-res"><span class="eti">Al cierre del mes</span><div class="van"><span class="fig sm-n">${m.cierre.toLocaleString('en-US')}</span><span class="van-t">personas esperadas</span></div>
    <p class="dice">Con lo reservado y lo que suele llegar sin reservar: <b class="ink">${Math.abs(pc(m.cierre, m.normal))}% ${m.cierre < m.normal ? 'abajo' : 'arriba'}</b> de un mes normal.</p></div>
</section>
<div class="d-dos">
  <div class="d-col">
  <main class="d-main" aria-label="Personas por día">
    <div class="sem-c"><h2 class="tit">Personas por día</h2>${leyendaSemana(T)}</div>
    <div class="desl"><div class="cal" style="min-width: 740px">
      ${['Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map((d) => `<span class="cal-h">${d}</span>`).join('')}
      ${mes.flat().map((x) => celda(T, x)).join('\n      ')}
    </div></div>
  </main>
  </div>
  <aside class="d-insp" aria-label="Lo que viene">
    <div class="d-insp-c"><span class="eti">Lo que viene</span></div>
    <div style="display: flex; flex-direction: column; gap: 12px">
      <p class="dice"><b class="ink">Navidad va 9% atrás</b> de como iba hace un año a estas alturas; Año Nuevo va adelante. De mediados de enero en adelante casi no hay reservaciones: buen momento para una campaña.</p>
      <div>
      ${ritmo.map((r, i) => `<div class="rt-f"${i ? '' : ' style="border-top: 0; padding-top: 4px"'}><div class="rt-1"><span><span class="neg">${r.s}</span>${r.nota ? `<span class="sm mut">, ${r.nota.toLowerCase() === r.nota ? r.nota : r.nota}</span>` : ''}</span><span class="tab"><span class="neg">${r.res}</span><span class="sm mut"> y ${r.antes} hace un año</span></span></div><div class="rt-b"><span class="rt-s" style="width: ${((r.res / maxR) * 100).toFixed(1)}%"></span><span class="rt-t" style="left: ${((r.antes / maxR) * 100).toFixed(1)}%"></span></div></div>`).join('\n      ')}
      </div>
      <div class="ley"><span class="ley-i"><span class="sw" style="background: ${T.datoF}; box-shadow: inset 0 0 0 1.5px ${T.dato}"></span>Personas reservadas hoy</span><span class="ley-i"><span style="width: 0; height: 14px; border-left: 2px solid ${T.tinta}; display: block; margin: 0 4px"></span>Hace un año, a estas alturas</span></div>
    </div>
  </aside>
  ${llegadas.dias.length || comoReservan.length || anticipacion.length ? `<section class="d-main m3" style="flex: 1 1 100%" aria-label="Cómo llega la gente">
    ${llegadas.dias.length ? `<div class="m3-c" style="flex: 6 1 520px">
      <div><h2 class="tit">A qué hora llegan</h2>${diceHorasMes ? `<p class="mod-p" style="margin-top: 4px; color: ${T.tinta2}">${diceHorasMes}</p>` : ''}</div>
      ${calorLlegadas(T)}
      <p class="sm mut">${horasPie}</p>
    </div>` : ''}
    ${comoReservan.length ? `<div class="m3-c m3-l" style="flex: 3 1 280px">
      <div><h2 class="tit">Cómo llegan</h2><p class="sm mut" style="margin-top: 2px">${ventanaLlegan}</p></div>
      ${barras(comoReservan, tot, false, [T.d[2]])}
    </div>` : ''}
    ${anticipacion.length ? `<div class="m3-c m3-l" style="flex: 3 1 280px">
      <div><h2 class="tit">Con cuánta anticipación</h2><p class="sm mut" style="margin-top: 2px">${ventanaAnticipacion}</p></div>
      ${barras(anticipacion, 100, true)}
      ${reservasMesTxt ? `<p class="sm sec" style="padding-top: 8px; border-top: 1px solid ${T.raya}">${reservasMesTxt}</p>` : ''}
    </div>` : ''}
  </section>` : ''}
</div>
</div>` }; },
};
