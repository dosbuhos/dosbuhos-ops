// Reservas, desktop. One busy Saturday in mid-service.
import { C, IC, TIPO, esc, pulso, mesas } from './kit.mjs';
import { vivas, walkins, bins, hoy, semana, filasMesas, porTipo, avisos, breve, LIBRES, AHORA, pideDe } from './datos.mjs';
import { punto } from './dia.mjs';
import { cssComun, barra } from './comun.mjs';

export const css = cssComun + `
.b1 { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 18px 40px; }
.clima { display: flex; align-items: center; gap: 8px; font-size: 14.5px; color: ${C.tenue}; margin-bottom: 4px; }
.dias { display: flex; flex-wrap: wrap; align-items: stretch; gap: 6px; max-width: 100%; }
.dias-f { width: 34px; border: 0; background: transparent; color: ${C.tenue}; display: grid; place-items: center; border-radius: 10px; }
.dia { width: 78px; padding: 8px 11px 9px; border-radius: 11px; border: 1px solid ${C.etiqueta3}; background: transparent; color: ${C.papel}; text-align: left; display: flex; flex-direction: column; gap: 2px; }
.dia-on { background: ${C.papel}; border-color: ${C.papel}; color: ${C.tinta}; }
.dia-d { font-size: 13px; color: ${C.tenue}; white-space: nowrap; }
.dia-on .dia-d { color: ${C.tinta2}; font-weight: 650; }
.dia-n { font-size: 23px; line-height: 1.05; }
.dia-b { height: 3px; border-radius: 2px; background: ${C.etiqueta3}; margin-top: 4px; }
.dia-on .dia-b { background: ${C.raya2}; }
.dia-bi { display: block; height: 3px; border-radius: 2px; background: ${C.papel}; }
.dia-on .dia-bi { background: ${C.tinta}; }

.b2 { display: flex; flex-wrap: wrap; align-items: stretch; gap: 24px 64px; }
.izq { flex: 1 1 400px; max-width: 470px; display: flex; flex-direction: column; justify-content: space-between; gap: 16px; }
.heroe { display: flex; align-items: flex-end; gap: 18px; }
.heroe-n { font-size: 98px; line-height: .8; color: ${C.papel}; font-weight: 750; letter-spacing: -0.02em; }
.heroe-t { font-size: 18px; font-weight: 650; line-height: 1.25; }
.heroe-s { font-size: 14.5px; color: ${C.tenue}; margin-top: 3px; }
.marcha { display: flex; flex-wrap: wrap; }
.marcha-f { flex: 1 1 50%; min-width: 180px; display: flex; flex-direction: column; gap: 1px; padding: 8px 14px 8px 0; border-top: 1px solid ${C.etiqueta3}; }
.marcha-e { font-size: 13.5px; color: ${C.tenue}; }
.marcha-v { font-size: 24px; line-height: 1.1; color: ${C.papel}; white-space: nowrap; }
.marcha-u { font-size: 14px; font-weight: 500; color: ${C.tenue}; font-stretch: 100%; font-variation-settings: "wdth" 100; letter-spacing: 0; }
.pulso { flex: 999 1 520px; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.pulso-c { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 6px 20px; }
.pulso-t { font-size: 15px; font-weight: 650; }

.dos { display: flex; flex-wrap: wrap; gap: 44px 52px; align-items: flex-start; }
.libro { flex: 999 1 640px; min-width: 0; }
.rail { flex: 1 1 340px; max-width: 400px; display: flex; flex-direction: column; gap: 40px; }
.libro-c { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 10px 28px; border-bottom: 1px solid ${C.raya2}; }
.libro-t { padding-bottom: 10px; }
.tabs { display: flex; flex-wrap: wrap; gap: 4px 22px; }
.tab-a { display: flex; align-items: baseline; gap: 6px; padding: 9px 0 11px; font-size: 14.5px; font-weight: 550; color: ${C.muted}; }
.tab-on { color: ${C.tinta}; box-shadow: inset 0 -2px 0 ${C.tinta}; }
.tab-n { font-size: 13px; font-weight: 650; }
.tipos { display: flex; flex-wrap: wrap; gap: 8px; padding: 14px 0 8px; }
.tipo { display: flex; align-items: center; gap: 8px; height: 34px; padding: 0 12px 0 10px; border-radius: 17px; border: 1px solid ${C.raya2}; background: transparent; color: ${C.tinta}; font-size: 14px; white-space: nowrap; }
.tipo-n { font-weight: 650; }
.tipo-v { color: ${C.muted}; }
.caja { overflow-x: auto; }
.lista { min-width: 800px; }
.l-cab, .l-f { display: flex; align-items: flex-start; }
.l-cab { border-bottom: 1px solid ${C.raya}; font-size: 13px; font-weight: 550; color: ${C.muted}; }
.l-f { border-bottom: 1px solid ${C.raya}; }
.l-u { border-bottom: 0; }
.l-c { flex: none; min-width: 0; padding: 12px 10px 12px 0; }
.l-cab .l-c { padding: 9px 10px 8px 0; }
.c0 { width: 7%; } .c1 { width: 5%; } .c2 { width: 18%; } .c3 { width: 8%; } .c4 { width: 12%; } .c5 { width: 21%; } .c6 { width: 14%; } .c7 { width: 15%; padding-right: 0; }
.c-h { font-size: 20px; line-height: 1.15; color: ${C.tinta}; }
.c-p { font-size: 20px; line-height: 1.15; }
.c-pg { display: inline-block; padding: 0 7px 1px; margin-left: -7px; border-radius: 7px; background: ${C.tinta}; color: ${C.hoja}; }
.c-n { font-size: 16px; font-weight: 650; line-height: 1.3; }
.c-s { font-size: 13.5px; color: ${C.muted}; margin-top: 1px; }
.c-alto { color: ${C.tealTexto}; font-weight: 650; }
.c-m { font-size: 15px; font-weight: 600; line-height: 1.4; }
.c-t { display: flex; align-items: center; gap: 7px; font-size: 14.5px; line-height: 1.45; }
.c-o { display: flex; gap: 7px; font-size: 14.5px; color: ${C.tinta2}; }
.c-oi { flex: none; color: ${C.muted}; padding-top: 2px; }
.c-e { display: flex; align-items: center; gap: 5px; font-size: 14.5px; font-weight: 650; white-space: nowrap; line-height: 1.45; }
.c-a { display: flex; justify-content: flex-end; gap: 6px; }
.e-ok { color: ${C.ok}; } .e-mal { color: ${C.mal}; } .e-mesa { color: ${C.tealTexto}; } .e-gris { color: ${C.muted}; }
.hecha .c-h, .hecha .c-p, .hecha .c-n, .hecha .c-m { color: ${C.muted}; }
.ahora { display: flex; align-items: center; gap: 9px; padding: 7px 0 6px; font-size: 13.5px; font-weight: 650; color: ${C.tinta}; }
.ahora-l { flex: 1; height: 0; border-top: 1.5px solid ${C.luna}; }
.grupo { display: flex; align-items: baseline; gap: 10px; padding: 26px 0 8px; border-bottom: 1px solid ${C.raya2}; font-size: 15px; font-weight: 700; color: ${C.tinta}; }
.grupo-n { font-size: 14px; font-weight: 400; color: ${C.muted}; }
.pie-l { display: flex; flex-direction: column; gap: 8px; margin-top: 22px; padding-top: 14px; border-top: 1px solid ${C.raya2}; font-size: 14.5px; color: ${C.tinta2}; }
.pie-f { display: flex; gap: 8px; }

.pr-c { display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 10px; border-bottom: 1px solid ${C.raya2}; }
.pr-i { padding: 13px 0 15px; border-bottom: 1px solid ${C.raya}; display: flex; flex-direction: column; gap: 7px; }
.pr-u { border-bottom: 0; padding-bottom: 0; }
.pr-a { display: flex; justify-content: space-between; align-items: center; }
.pr-w { font-size: 13.5px; font-weight: 700; color: ${C.aviso}; }
.pr-x { width: 28px; height: 28px; margin: -4px -6px -4px 0; border: 0; background: transparent; color: ${C.muted}; display: grid; place-items: center; border-radius: 8px; }
.pr-t { font-size: 15px; color: ${C.tinta}; }
.pr-b { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 2px; }
.br-i { padding: 12px 0; border-bottom: 1px solid ${C.raya}; }
.br-u { border-bottom: 0; padding-bottom: 0; }
.br-e { display: flex; align-items: center; gap: 7px; font-size: 13.5px; font-weight: 650; color: ${C.muted}; margin-bottom: 2px; }
.br-t { font-size: 15px; color: ${C.tinta}; }

.ms { border-top: 1px solid ${C.raya2}; padding-top: 34px; display: flex; flex-direction: column; gap: 12px; }
.ms-c { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 8px 24px; }
.ms-p { font-size: 15px; color: ${C.tinta2}; margin-top: -4px; }
.ade { display: flex; flex-wrap: wrap; gap: 40px 56px; border-top: 1px solid ${C.raya2}; padding-top: 34px; }
.ade-b { flex: 1 1 320px; min-width: 0; display: flex; flex-direction: column; gap: 14px; }
.ade-p { font-size: 15px; color: ${C.tinta2}; }
.sem { display: flex; align-items: flex-end; gap: 10px; height: 152px; padding-top: 22px; }
.sem-c { flex: 1; display: flex; flex-direction: column; align-items: center; height: 100%; justify-content: flex-end; position: relative; }
.sem-g { position: absolute; bottom: 0; left: 50%; width: 40px; margin-left: -20px; background: ${C.raya}; border-radius: 4px 4px 0 0; }
.sem-v { position: relative; font-size: 13px; font-weight: 650; margin-bottom: 4px; }
.sem-w { position: relative; width: 20px; border-radius: 3px 3px 0 0; background: ${C.r3}; margin-bottom: 2px; }
.sem-x { position: relative; width: 20px; border: 1.5px solid ${C.r5}; border-bottom: 0; border-radius: 3px 3px 0 0; margin-bottom: 2px; }
.sem-r { position: relative; width: 20px; background: ${C.r5}; }
.sem-e { display: flex; gap: 10px; border-top: 1px solid ${C.raya2}; padding-top: 6px; }
.sem-d { flex: 1; text-align: center; font-size: 13px; color: ${C.muted}; }
.sem-hoy { color: ${C.tinta}; font-weight: 700; }
.mes { display: flex; flex-direction: column; gap: 6px; }
.mes-c { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: 15px; }
.mes-n { font-weight: 650; }
.mes-v { color: ${C.tinta2}; }
.mes-b { height: 8px; border-radius: 4px; background: ${C.suave}; position: relative; }
.mes-bi { display: block; height: 8px; border-radius: 4px; background: ${C.r5}; }
.mes-m { position: absolute; top: -4px; width: 0; height: 16px; border-left: 2px solid ${C.tinta}; }
.mes-s { font-size: 13.5px; color: ${C.muted}; }
.pg .enl { font-size: 14.5px; font-weight: 650; color: ${C.tealTexto}; text-decoration: underline; text-underline-offset: 3px; }
.ant { display: flex; gap: 2px; height: 28px; }
.ant-s { display: flex; align-items: center; padding-left: 7px; border-radius: 4px; font-size: 12.5px; font-weight: 700; color: ${C.tinta}; }
.ant-l { display: flex; flex-direction: column; gap: 5px; font-size: 14px; color: ${C.tinta2}; }
.ant-f { display: flex; align-items: center; gap: 8px; }
.ant-p { margin-left: auto; font-weight: 650; color: ${C.tinta}; }
`;

export const ESTADO = {
  atendida: ['e-gris', 'palomita'], enmesa: ['e-mesa', 'punto'], tarde: ['e-mal', 'reloj'], sinconf: ['e-mal', 'equis'], confirmada: ['e-ok', 'palomita'], cancelada: ['e-gris', 'prohibido'], llego: ['e-ok', 'palomita'],
  nollego: ['e-mal', 'alerta'], sincerrar: ['e-av', 'reloj'],   // drawn in src/mz-dias.mjs, which brings the style of e-av
};
// what the list says of the guest under the name; a guest whose spend per person is in the house's top tenth says so in
// the accent colour (Eric, 17 Dec 2026)
export const historia = (r) => (r.faltas ? `<span class="e-mal">No llegó ${r.faltas === 1 ? 'una vez' : `${r.faltas} veces`}</span>` : r.visitas >= 1 ? `${r.visitas + 1}ª visita` : 'Primera visita') + (r.origen === 'phone' ? ', por teléfono' : '')
  + (r.alto ? ', <span class="c-alto">alto consumo</span>' : '');
export const notas = (r, s = 16) => { const o = [];
  if (r.ocasion) o.push([r.ocasion === 'Cumpleaños' ? IC.pastel(s) : IC.corazon(s), `${r.ocasion}${r.nota ? `. ${punto(r.nota)}` : ''}`]);
  else if (r.nota) o.push([IC.grupo(s), punto(r.nota)]);
  if (r.pide) o.push([(pideDe(r.pide) || [])[0] === 'alergia' ? IC.alergia(s) : IC.chat(s), `“${r.pide}”`]);
  if (r.porPagar) o.push([IC.pesos(s), 'Pendiente de pago']);
  return o; };
function accion(r) {
  const wa = `<button class="b b-s b-i2" type="button" aria-label="WhatsApp a ${esc(r.nombre)}">${IC.chat(16)}</button>`, tel = `<button class="b b-s b-i2" type="button" aria-label="Llamar a ${esc(r.nombre)}">${IC.tel(16)}</button>`;
  if (r.st.c === 'atendida' || r.st.c === 'enmesa') return '';
  if (!r.tel) return `<button class="b b-s" type="button">${IC.externo(15)}OpenTable</button>`;
  if (r.st.c === 'tarde') return `<button class="b b-s b-p" type="button">${IC.tel(15)}Llamar</button>${wa}`;
  if (r.st.c === 'sinconf') return `<button class="b b-s b-p" type="button">${IC.chat(15)}Confirmar</button>${tel}`;
  return `${wa}${tel}`;
}
const fila = (r, u) => { const [cls, ico] = ESTADO[r.st.c], n = notas(r);
  return `<div class="l-f${u ? ' l-u' : ''}${r.st.c === 'atendida' ? ' hecha' : ''}" role="listitem">
<div class="l-c c0"><div class="c-h cif tab">${r.hora}</div></div>
<div class="l-c c1"><div class="c-p cif tab"><span${r.personas >= 6 ? ' class="c-pg"' : ''}>${r.personas}</span></div></div>
<div class="l-c c2"><div class="c-n">${esc(r.nombre)}</div><div class="c-s">${historia(r)}</div></div>
<div class="l-c c3"><div class="c-m tab">${r.mesa}</div></div>
<div class="l-c c4"><div class="c-t"><span class="sw" style="background: ${TIPO[r.tipo][1]}"></span>${TIPO[r.tipo][0]}</div>${r.prepago ? '<div class="c-s">Ya pagó en línea</div>' : ''}</div>
<div class="l-c c5">${n.map(([i, t]) => `<div class="c-o"><span class="c-oi">${i}</span><span>${esc(t)}</span></div>`).join('')}</div>
<div class="l-c c6"><div class="c-e ${cls}">${IC[ico](16)}${r.st.t}</div>${r.st.d ? `<div class="c-s">${r.st.d}</div>` : ''}</div>
<div class="l-c c7"><div class="c-a">${accion(r)}</div></div>
</div>`; };
const filas = (rs) => rs.map((r, i) => fila(r, i === rs.length - 1)).join('\n');

export const orden = [...vivas].sort((a, b) => a.t - b.t);
// To arrive: nobody has marked them here. A party marked as arrived and not seated is listed with those at a table.
export const pend = orden.filter((r) => !r.aqui), yaDebian = pend.filter((r) => r.t <= AHORA), despues = pend.filter((r) => r.t > AHORA);
export const enMesa = orden.filter((r) => r.enSitio), hechas = orden.filter((r) => r.st.c === 'atendida');
export const personas = (rs) => rs.reduce((s, r) => s + r.personas, 0);
export const maxSem = Math.max(...semana.map((d) => Math.max(d.res + d.walk + (d.sinRes || 0), d.normal)));

export const bloqueSemana = `<div class="ade-b">
    <h2 class="h3 bodoni bodoni-t">La semana contra una semana normal</h2>
    <p class="ade-p">Sábado fuerte: se esperan ${hoy.esperadas} personas y lo normal son 78. El domingo va como siempre, con 11 reservadas; lo demás llega sin reservar.</p>
    <div>
      <div class="sem">${semana.map((d) => { const k = 112 / maxSem, tot = d.res + d.walk + (d.sinRes || 0); return `<div class="sem-c"><span class="sem-g" style="height: ${Math.round(d.normal * k)}px"></span><span class="sem-v tab">${d.sinRes ? '≈' : ''}${tot}</span>${d.sinRes ? `<span class="sem-x" style="height: ${Math.round(d.sinRes * k)}px"></span>` : ''}${d.walk ? `<span class="sem-w" style="height: ${Math.round(d.walk * k)}px"></span>` : ''}<span class="sem-r" style="height: ${Math.round(d.res * k)}px"></span></div>`; }).join('')}</div>
      <div class="sem-e">${semana.map((d) => `<span class="sem-d${d.hoy ? ' sem-hoy' : ''}">${d.hoy ? 'hoy' : d.d} ${d.n}</span>`).join('')}</div>
    </div>
    <div class="ley" style="color: ${C.muted}"><span class="ley-i"><span class="sw" style="background: ${C.r5}"></span>Con reservación</span><span class="ley-i"><span class="sw" style="background: ${C.r3}"></span>Sin reservación</span><span class="ley-i"><span class="sw" style="border: 1.5px solid ${C.r5}"></span>Sin reservación, lo que se espera</span><span class="ley-i"><span class="sw" style="background: ${C.raya}"></span>Un día normal</span></div>
    <p class="mes-s">El mismo sábado del año pasado vinieron 30.</p>
  </div>`;
export const bloqueMeses = `<div class="ade-b">
    <h2 class="h3 bodoni bodoni-t">Los próximos meses</h2>
    <p class="ade-p">Personas ya reservadas contra las que vinieron el año pasado, que cuenta a todos. La raya es el avance del mes.</p>
    <div class="mes"><div class="mes-c"><span class="mes-n">Diciembre</span><span class="mes-v tab">388 de 479</span></div><div class="mes-b"><span class="mes-bi" style="width: 81%"></span><span class="mes-m" style="left: 61%"></span></div><div class="mes-s">Faltan unas 91. Por promover: Nochebuena y Navidad, fin de año, posadas.</div></div>
    <div class="mes"><div class="mes-c"><span class="mes-n">Enero</span><span class="mes-v tab">51 de 588</span></div><div class="mes-b"><span class="mes-bi" style="width: 9%"></span></div><div class="mes-s">Faltan unas 537. Por promover: comida de Año Nuevo, rosca y vino de Reyes, enero de residentes.</div></div>
    <div class="mes"><div class="mes-c"><span class="mes-n">Febrero</span><span class="mes-v tab">0 de 503</span></div><div class="mes-b"><span class="mes-bi" style="width: 0%"></span></div><div class="mes-s">Por promover: Candelaria, Año Nuevo Chino (ya en agenda), San Valentín en el viñedo.</div></div>
    <a class="enl" href="#meses">Ver las ideas y los meses hasta mayo</a>
  </div>`;
export const bloqueAnt = `<div class="ade-b">
    <h2 class="h3 bodoni bodoni-t">Con cuánta anticipación reservan</h2>
    <p class="ade-p">Una de cada tres mesas se reserva el mismo día: el domingo todavía se llena.</p>
    <div class="ant" role="img" aria-label="Anticipación de las reservaciones: 34% el mismo día, 21% un día antes, 28% de 2 a 7 días, 10% de 8 a 14 días, 7% más de 15 días">
      <span class="ant-s" style="width: 34%; background: ${C.r5}; color: #fff">34%</span><span class="ant-s" style="width: 21%; background: ${C.r4}">21%</span><span class="ant-s" style="width: 28%; background: ${C.r3}">28%</span><span class="ant-s" style="width: 10%; background: ${C.r2}">10%</span><span class="ant-s" style="width: 7%; background: ${C.r1}"></span>
    </div>
    <div class="ant-l"><span class="ant-f"><span class="sw" style="background: ${C.r5}"></span>El mismo día<span class="ant-p tab">34%</span></span><span class="ant-f"><span class="sw" style="background: ${C.r4}"></span>Un día antes<span class="ant-p tab">21%</span></span><span class="ant-f"><span class="sw" style="background: ${C.r3}"></span>De 2 a 7 días antes<span class="ant-p tab">28%</span></span><span class="ant-f"><span class="sw" style="background: ${C.r2}"></span>De 8 a 14 días antes<span class="ant-p tab">10%</span></span><span class="ant-f"><span class="sw" style="background: ${C.r1}; border: 1px solid ${C.raya2}"></span>Más de 15 días antes<span class="ant-p tab">7%</span></span></div>
  </div>`;

export const html = `<div class="pg">
${barra('reservas')}

<section class="banda"><div class="banda-in">
  <div class="b1">
    <div>
      <div class="clima">${IC.sol(18)}<span>24° y despejado. Atardece a las 18:02.</span></div>
      <div class="titulo"><h1 class="titulo-t bodoni">Sábado 19 de diciembre</h1><button class="titulo-b" type="button" aria-label="Elegir otra fecha">${IC.abajo(20)}</button></div>
    </div>
    <div class="dias" role="group" aria-label="Días de esta semana">
      <button class="dias-f" type="button" aria-label="Semana anterior">${IC.izq(20)}</button>
      ${semana.map((d) => `<button class="dia${d.hoy ? ' dia-on' : ''}" type="button"${d.hoy ? ' aria-pressed="true"' : ''}><span class="dia-d">${d.hoy ? 'Hoy' : d.d} ${d.n}</span><span class="dia-n cif tab">${d.res}</span><span class="dia-b"><span class="dia-bi" style="width: ${Math.round((d.res / 61) * 100)}%"></span></span></button>`).join('\n      ')}
      <button class="dias-f" type="button" aria-label="Semana siguiente">${IC.der(20)}</button>
    </div>
  </div>
  <div class="b2">
    <div class="izq">
      <div class="heroe">
        <div class="heroe-n cif">${hoy.esperadas}</div>
        <div><div class="heroe-t">personas esperadas hoy</div><p class="heroe-s">${hoy.reservadas} con reservación en ${hoy.mesas} mesas y unas ${hoy.sinReserva} sin reservación, el promedio de los últimos 6 sábados.</p></div>
      </div>
      <div class="marcha">
        <div class="marcha-f"><span class="marcha-e">Ya llegaron</span><span class="marcha-v cif tab">${hoy.llegaron} <span class="marcha-u">de ${hoy.esperadas}</span></span></div>
        <div class="marcha-f"><span class="marcha-e">En mesa ahora</span><span class="marcha-v cif tab">${hoy.enMesa} <span class="marcha-u">en ${hoy.mesasEnMesa} mesas</span></span></div>
        <div class="marcha-f"><span class="marcha-e">Por llegar con reservación</span><span class="marcha-v cif tab">${hoy.porLlegar} <span class="marcha-u">en ${hoy.reservasPorLlegar} mesas</span></span></div>
        <div class="marcha-f"><span class="marcha-e">Siguiente llegada</span><span class="marcha-v cif tab">13:30 <span class="marcha-u">ahora, 12 personas</span></span></div>
      </div>
    </div>
    <div class="pulso">
      <div class="pulso-c"><span class="pulso-t">Llegadas cada media hora</span>
        <div class="ley"><span class="ley-i"><span class="sw" style="background: ${C.papel}"></span>Llegó con reservación</span><span class="ley-i"><span class="sw" style="background: rgba(241,236,223,.42)"></span>Llegó sin reservación</span><span class="ley-i"><span class="sw" style="border: 1.5px solid ${C.papel}"></span>Reservó y aún no llega</span><span class="ley-i"><span class="sw" style="background: rgba(241,236,223,.14)"></span>Un sábado normal</span></div>
      </div>
      ${pulso({ w: 760, h: 186, bins, ahoraMin: AHORA })}
    </div>
  </div>
</div></section>

<main class="cuerpo">
<div class="dos">
  <section class="libro" aria-label="Reservaciones de hoy">
    <div class="libro-c">
      <h2 class="h2 bodoni bodoni-t libro-t">Reservaciones de hoy</h2>
      <nav class="tabs" aria-label="Estado"><a class="tab-a tab-on" href="#todas">Todas<span class="tab-n">${vivas.length}</span></a><a class="tab-a" href="#porllegar">Por llegar<span class="tab-n">${pend.length}</span></a><a class="tab-a" href="#enmesa">En mesa<span class="tab-n">${enMesa.length}</span></a><a class="tab-a" href="#atendidas">Atendidas<span class="tab-n">${hechas.length}</span></a><a class="tab-a" href="#canceladas">Canceladas<span class="tab-n">1</span></a></nav>
    </div>
    <div class="tipos" role="group" aria-label="Filtrar por a qué vienen">
      ${porTipo.map((x) => `<button class="tipo" type="button"><span class="sw" style="background: ${TIPO[x.k][1]}"></span><span class="tipo-n">${TIPO[x.k][0]}</span><span class="tipo-v tab">${x.p} en ${x.n} ${x.k === 'restaurante' ? (x.n === 1 ? 'mesa' : 'mesas') : (x.n === 1 ? 'grupo' : 'grupos')}</span></button>`).join('\n      ')}
    </div>
    <div class="caja"><div class="lista" role="list">
      <div class="l-cab" aria-hidden="true">${['Hora', 'Pers.', 'Huésped', 'Mesa', 'Viene a', 'Para tener en cuenta', 'Estado', ''].map((t, k) => `<div class="l-c c${k}">${t}</div>`).join('')}</div>
${filas(yaDebian)}
      <div class="ahora">${IC.luna(15)}<span>Ahora, 13:40</span><span class="ahora-l"></span></div>
${filas(despues)}
      <h3 class="grupo">En mesa<span class="grupo-n">${enMesa.length} mesas con reservación, ${personas(enMesa)} personas</span></h3>
${filas(enMesa)}
      <h3 class="grupo">Ya atendidas<span class="grupo-n">${hechas.length} grupos, ${personas(hechas)} personas</span></h3>
${filas(hechas)}
    </div></div>
    <div class="pie-l">
      <div class="pie-f"><span class="c-oi">${IC.grupo(17)}</span><span>Sin reservación van ${hoy.llegaronWalk} personas en ${walkins.length} mesas. Siguen en M7, PIR1, PIR2, M3, PIR3 y ARC4.</span></div>
      <div class="pie-f"><span class="c-oi">${IC.prohibido(17)}</span><span>Una cancelada: 12:30 para 2, en la M3.</span></div>
    </div>
  </section>

  <aside class="rail">
    <section aria-label="Por resolver">
      <div class="pr-c"><h2 class="h3 bodoni bodoni-t">Por resolver</h2><span class="sub">${avisos.length} pendientes</span></div>
      ${avisos.map((a, i) => `<div class="pr-i${i === avisos.length - 1 ? ' pr-u' : ''}"><div class="pr-a"><span class="pr-w">${a.cuando}</span><button class="pr-x" type="button" aria-label="Ocultar hasta mañana">${IC.equis(16)}</button></div><p class="pr-t">${a.txt}</p>${a.acc ? `<div class="pr-b">${a.acc.map(([ic, t, p]) => `<button class="b b-s${p ? ' b-p' : ''}" type="button">${IC[ic](15)}${t}</button>`).join('')}</div>` : ''}</div>`).join('\n      ')}
    </section>

    <section aria-label="Para el servicio">
      <div class="pr-c"><h2 class="h3 bodoni bodoni-t">Para el servicio</h2><span class="sub">lo que el piso debe saber</span></div>
      ${breve.map(([ic, e, t], i) => `<div class="br-i${i === breve.length - 1 ? ' br-u' : ''}"><div class="br-e">${IC[ic](16)}${e}</div><p class="br-t">${t}</p></div>`).join('\n      ')}
    </section>
  </aside>
</div>

<section class="ms" aria-label="Mesas por hora">
  <div class="ms-c"><h2 class="h3 bodoni bodoni-t">Mesas por hora</h2>
    <div class="ley" style="color: ${C.muted}">${Object.values(TIPO).map(([n, c]) => `<span class="ley-i"><span class="sw" style="background: ${c}"></span>${n}</span>`).join('')}<span class="ley-i"><span class="sw" style="background: ${C.suave}; border: 1px solid ${C.raya2}"></span>Sin reservación</span><span class="ley-i"><span class="sw" style="border: 1.5px solid ${C.tinta2}"></span>Reservó y aún no llega</span><span class="ley-i">${IC.luna(13)}Ahora</span></div>
  </div>
  <p class="ms-p">${LIBRES}</p>
  ${mesas({ w: 1360, filas: filasMesas, ahoraMin: AHORA, alto: 18, hueco: 4 })}
</section>

<section class="ade" aria-label="Lo que viene">
  ${bloqueSemana}
  ${bloqueMeses}
  ${bloqueAnt}
</section>
</main>
</div>`;

export const meta = { archivo: 'Reservas-escritorio', titulo: 'Reservas, escritorio', w: 1440, pagina: true };
