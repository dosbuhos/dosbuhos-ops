// Reservas, desktop: the hybrid Eric asked for on 15 Dec. The first proposal's top section (the dark band and
// "Reservaciones de hoy" as a timeline with its tabs), with the final version's booking sheet on the right in place of
// "Por resolver", the final version's way into the other pages, and nothing below the list.
import juice from 'juice';
import { load } from 'cheerio';
import { C, IC, TIPO, esc, pulso } from './kit.mjs';
import { vivas, walkins, bins, hoy, semana, porTipo, AHORA, reservas, LS, deTipo } from './datos.mjs';
import { barra } from './comun.mjs';
import { DiaLargo, reloj, climaTxt, climaIc, cuantos, enCuantos, MODO, gancho } from './dia.mjs';
import { siguienteV, siguienteU, sinReservaVan, siguenEn, canceladas, nCanceladas, esperadasPc, unDiaNormal, hayNormal, tipoV, esperadasResumen, normalSon, mezcla, porResolverTxt } from './dice.mjs';
import { css as cssV1, ESTADO, historia, notas, pend, yaDebian, despues, enMesa, hechas, personas } from './reservas-d.mjs';
import { TEMA, IC as IC2, cssBase } from '../u/base.mjs';
import { cssR, cssRpc, ficha, urgentes, breve } from '../u/r-partes.mjs';
import { elegida } from '../u/r-datos.mjs';
import { enLineaU } from './unido.mjs';

// The first proposal's beige ground instead of the final version's white sheets: flat, with thin rules.
export const BEIGE = { ...TEMA.claro, pagina: C.pagina, hoja: C.pagina, hoja2: C.suave, hoja3: '#e6e1d5', raya: '#dcd6c8', raya2: '#c9c2b2', tipo: { restaurante: C.teal, visita: C.ciruela, cata: C.ocre, picnic: C.ladrillo } };
const T = BEIGE;
// The final version's sheet, with its own styles written onto each element so the two kits never meet.
const FUERA = [/^body\b/, /^\*/, /^h1\b/, /^button\b/, /^a\b/, /^table\b/, /^svg\b/, /^\.t tbody tr:last-child/, /^\.t \.u\b/];
const enLineaJ = (html, css) => { const limpio = css.split('}').map((r) => r.trim()).filter((r) => r && !FUERA.some((x) => x.test(r))).map((r) => `${r}}`).join('\n');
  const $ = load(juice(`<style>${limpio}</style><div>${html}</div>`, { removeStyleTags: true, preserveMediaQueries: false, applyWidthAttributes: false, applyHeightAttributes: false, applyAttributesTableElements: false }), null, false);
  $('[class]').each((_, e) => { if (e.tagName === 'table' && ($(e).attr('class') || '').split(/\s+/).includes('t')) $(e).attr('class', 't'); else $(e).removeAttr('class'); }); return $.html().replace(/&quot;/g, "'"); };
// UNIDO=1 keeps classes instead of inline styles, for the app's single stylesheet (src/unido.mjs).
const enLinea = process.env.UNIDO ? enLineaU : enLineaJ;
export const hoja = elegida ? enLinea(ficha(T, elegida, { pc: true }), cssBase(T) + cssR(T) + cssRpc(T)) : '';
// The service summary in the computer's panel, from the parts of the phone's summary page (same style set as the card).
const resumenPc = () => enLinea(`<div class="fi">
  <div class="fi-cab"><span class="eti">Resumen de servicio</span><button class="ib" type="button" aria-label="Cerrar">${IC2.equis(18)}</button></div>
  <div style="display: flex; flex-direction: column; gap: 6px"><div class="van"><span class="fig van-n">${hoy.esperadas}</span><span class="van-t">personas esperadas</span></div><p class="dice">${esperadasResumen} ${normalSon}</p></div>
  ${breve(T, { plegar: true })}
  <p class="sm mut">Se arma solo con lo que hay en OpenTable y en Parrot: la ocasión, lo que pidió el huésped, las notas de la visita y lo que consumió antes.</p>
</div>`, cssBase(T) + cssR(T) + cssRpc(T));

export const cssHb = `
.hb-nav { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 24px; border-bottom: 1px solid ${C.etiqueta3}; margin-top: -10px; }
.hb-vistas { display: flex; flex-wrap: wrap; gap: 4px 28px; }
.hb-v { display: inline-flex; align-items: center; min-height: 46px; font-size: 15px; font-weight: 600; color: ${C.tenue}; }
.hb-v-on { color: ${C.papel}; box-shadow: inset 0 -2px 0 ${C.papel}; }
.hb-acc { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 6px 0; }
.hb-b { display: inline-flex; align-items: center; gap: 7px; height: 36px; padding: 0 13px; border: 1px solid ${C.etiqueta3}; border-radius: 9px; color: ${C.papel}; font-size: 14px; font-weight: 600; white-space: nowrap; }
.hb-fil { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 20px; }
.hb-seg { display: inline-flex; flex: none; padding: 3px; border-radius: 10px; background: ${C.suave}; }
.hb-seg-b { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border: 0; border-radius: 8px; background: transparent; color: ${C.tinta2}; font-size: 14px; font-weight: 600; }
.hb-seg-on { background: ${C.hoja}; color: ${C.tinta}; box-shadow: 0 0 0 1px ${C.raya2}; }
.hb-f { padding-left: 10px; }
.hb-sel { background: ${C.suave}; box-shadow: inset 3px 0 0 ${C.tealTexto}; }
.k0 { width: 8%; } .k1 { width: 6%; } .k2 { width: 21%; } .k3 { width: 9%; } .k4 { width: 14%; } .k5 { width: 24%; } .k6 { width: 15%; } .k7 { width: 3%; padding-right: 0; }
.hb-tit { flex: none; white-space: nowrap; }
.hb-segd { display: inline-flex; flex: none; padding: 3px; border-radius: 10px; background: ${C.etiqueta2}; }
.hb-segd-b { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 12px; border: 0; border-radius: 8px; background: transparent; color: ${C.tenue}; font-size: 14px; font-weight: 600; }
.hb-segd-on { background: ${C.papel}; color: ${C.tinta}; }
.hb-ir { display: flex; justify-content: flex-end; color: ${C.raya2}; padding-top: 2px; }
.hb-ir-on { color: ${C.tealTexto}; }
.hb-panel { flex: 1 1 360px; max-width: 420px; min-width: 0; border: 1px solid ${C.raya2}; border-radius: 12px; padding: 4px 20px 22px; }
.hb-pt { display: flex; flex-wrap: wrap; gap: 4px 24px; border-bottom: 1px solid ${C.raya}; margin-bottom: 16px; }
.hb-paso { display: inline-flex; gap: 6px; margin-left: 12px; }
.hb-hoy { height: 36px; padding: 0 14px; border: 1px solid ${C.etiqueta3}; border-radius: 9px; background: transparent; color: ${C.papel}; font-size: 14px; font-weight: 600; }
.hb-h2 { flex: 1 1 380px; max-width: 580px; }
.hb-n { display: inline-block; min-width: 20px; padding: 0 6px; border-radius: 10px; background: ${C.mal}; color: ${C.hoja}; font-size: 12.5px; font-weight: 700; text-align: center; }
.hb-nota { max-width: 1440px; margin: 0 auto; padding: 0 40px 44px; font-size: 13px; color: ${C.muted}; }
`;

export const css = cssV1 + cssHb;
export { enLinea };

/** The row of views on the dark header. `modo` (lista or mesas) only shows on the day view. */
export const navR = (vista, modo = '') => `  <div class="hb-nav">
    <nav class="hb-vistas" aria-label="Vistas">${['Día', 'Semana', 'Meses'].map((v) => `<a class="hb-v${v === vista ? ' hb-v-on' : ''}" href="#${v}"${v === vista ? ' aria-current="page"' : ''}>${v}</a>`).join('')}</nav>
    <div class="hb-acc">${modo ? `<div class="hb-segd" role="group" aria-label="Cómo ver el día"><button class="hb-segd-b${modo === 'lista' ? ' hb-segd-on' : ''}" type="button"${modo === 'lista' ? ' aria-pressed="true"' : ''}>${IC2.lista(16)}Lista</button><button class="hb-segd-b${modo === 'mesas' ? ' hb-segd-on' : ''}" type="button"${modo === 'mesas' ? ' aria-pressed="true"' : ''}>${IC2.mesas(16)}Mesas</button></div>` : ''}<a class="hb-b" href="#resumen"${LS.resumen ? ' aria-current="true"' : ''}>${IC2.hoja(16)}Resumen de servicio</a></div>
  </div>
`;
// `mas`: more facts after the four of the approved frame (the free-tables revision, src/mz-libre.mjs)
export const bandaDia = (modo = 'lista', mas = '') => `<section class="banda"><div class="banda-in">
${navR('Día', modo)}  <div class="b1">
    <div>
      ${climaTxt ? `<div class="clima">${IC[climaIc](18)}<span>${climaTxt}</span></div>` : ''}
      <div class="titulo"><h1 class="titulo-t bodoni">${DiaLargo}</h1><button class="titulo-b" type="button" aria-label="Elegir otra fecha">${IC.abajo(20)}</button></div>
    </div>
    <div class="dias" role="group" aria-label="Días de esta semana">
      <button class="dias-f" type="button" aria-label="Semana anterior">${IC.izq(20)}</button>
      ${semana.map((d) => `<button class="dia${d.hoy ? ' dia-on' : ''}" type="button"${d.hoy ? ' aria-pressed="true"' : ''}><span class="dia-d">${d.hoy ? 'Hoy' : d.d} ${d.n}</span><span class="dia-n cif tab">${d.res}</span><span class="dia-b"><span class="dia-bi" style="width: ${Math.round((d.res / Math.max(1, ...semana.map((x) => x.res))) * 100)}%"></span></span></button>`).join('\n      ')}
      <button class="dias-f" type="button" aria-label="Semana siguiente">${IC.der(20)}</button>
    </div>
  </div>
  <div class="b2">
    <div class="izq">
      <div class="heroe">
        <div class="heroe-n cif">${hoy.esperadas}</div>
        <div><div class="heroe-t">personas esperadas hoy</div><p class="heroe-s">${esperadasPc}</p></div>
      </div>
      <div class="marcha">
        <div class="marcha-f"><span class="marcha-e">Ya llegaron</span><span class="marcha-v cif tab">${hoy.llegaron} <span class="marcha-u">de ${hoy.esperadas}</span></span></div>
        <div class="marcha-f"><span class="marcha-e">En mesa ahora</span><span class="marcha-v cif tab">${hoy.enMesa} <span class="marcha-u">${enCuantos(hoy.mesasEnMesa, 'mesa', 'mesas')}</span></span></div>
        <div class="marcha-f"><span class="marcha-e">Por llegar con reservación</span><span class="marcha-v cif tab">${hoy.porLlegar} <span class="marcha-u">${enCuantos(hoy.reservasPorLlegar, 'mesa', 'mesas')}</span></span></div>
        <div class="marcha-f"><span class="marcha-e">Siguiente llegada</span><span class="marcha-v cif tab">${siguienteV} <span class="marcha-u">${siguienteU}</span></span></div>${mas}
      </div>
    </div>
    <div class="pulso">
      <div class="pulso-c"><span class="pulso-t">Llegadas cada media hora</span>
        <div class="ley"><span class="ley-i"><span class="sw" style="background: ${C.papel}"></span>Llegó con reservación</span><span class="ley-i"><span class="sw" style="background: rgba(241,236,223,.42)"></span>Llegó sin reservación</span><span class="ley-i"><span class="sw" style="border: 1.5px solid ${C.papel}"></span>Reservó y aún no llega</span>${hayNormal ? `<span class="ley-i"><span class="sw" style="background: rgba(241,236,223,.14)"></span>${unDiaNormal}</span>` : ''}</div>
      </div>
      ${pulso({ w: 760, h: 186, bins, ahoraMin: AHORA })}
    </div>
  </div>
</div></section>`;

// A row of the list. Today an attended party steps back (hecha); on a day already served they are the page.
export const fila = (r, u) => { const [cls, ico] = ESTADO[r.st.c], n = notas(r), sel = !!elegida && r.id === elegida.id;
  return `<div class="l-f hb-f${u ? ' l-u' : ''}${r.st.c === 'atendida' && MODO === 'hoy' ? ' hecha' : ''}${sel ? ' hb-sel' : ''}" role="listitem"${gancho('id', r.id)}${sel ? ' aria-current="true"' : ''}>
<div class="l-c k0"><div class="c-h cif tab">${r.hora}</div></div>
<div class="l-c k1"><div class="c-p cif tab"><span${r.personas >= 6 ? ' class="c-pg"' : ''}>${r.personas}</span></div></div>
<div class="l-c k2"><div class="c-n">${esc(r.nombre)}</div><div class="c-s">${historia(r)}</div></div>
<div class="l-c k3"><div class="c-m tab">${r.mesa || 'Sin mesa'}</div></div>
<div class="l-c k4"><div class="c-t"><span class="sw" style="background: ${TIPO[r.tipo][1]}"></span>${TIPO[r.tipo][0]}</div>${r.prepago ? '<div class="c-s">Ya pagó en línea</div>' : ''}</div>
<div class="l-c k5">${n.map(([i, t]) => `<div class="c-o"><span class="c-oi">${i}</span><span>${esc(t)}</span></div>`).join('')}</div>
<div class="l-c k6"><div class="c-e ${cls}">${IC[ico](16)}${r.st.t}</div>${r.st.d ? `<div class="c-s">${r.st.d}</div>` : ''}</div>
<div class="l-c k7"><div class="hb-ir${sel ? ' hb-ir-on' : ''}">${IC.der(18)}</div></div>
</div>`; };
export const filas = (rs) => rs.map((r, i) => fila(r, i === rs.length - 1)).join('\n');

// The list for the tab on screen (Todas, Por llegar, En mesa, Atendidas, Canceladas) and the visit type picked. With
// neither, the whole list as the approved frame draws it.
const fYa = deTipo(yaDebian), fDespues = deTipo(despues), fEnMesa = deTipo(enMesa), fHechas = deTipo(hechas);
const fCanceladas = deTipo(reservas.filter((r) => r.estado === 'cancelled'));
// What needs a person is the first tab of the list (it was a tab of the right panel, which led nowhere).
const idsUrge = new Set(urgentes.map((r) => r.id)), fUrge = deTipo(vivas.filter((r) => idsUrge.has(r.id)));
const PESTANAS = [['Por resolver', 'porresolver', fUrge.length], ['Todas', 'todas', deTipo(vivas).length], ['Por llegar', 'porllegar', fYa.length + fDespues.length], ['En mesa', 'enmesa', fEnMesa.length], ['Atendidas', 'atendidas', fHechas.length], ['Canceladas', 'canceladas', LS.tipo ? fCanceladas.length : nCanceladas]];
const grupoH = (t, n) => `      <h3 class="grupo">${t}<span class="grupo-n">${n}</span></h3>`;
const gEnMesa = () => `${grupoH('En mesa', fEnMesa.length ? `${cuantos(fEnMesa.length, 'mesa', 'mesas')} con reservación, ${cuantos(personas(fEnMesa), 'persona', 'personas')}` : 'Nadie en mesa con reservación')}
${filas(fEnMesa)}`;
const gHechas = () => `${grupoH('Ya atendidas', fHechas.length ? `${cuantos(fHechas.length, 'grupo', 'grupos')}, ${cuantos(personas(fHechas), 'persona', 'personas')}` : 'Nadie todavía')}
${filas(fHechas)}`;
const gPorLlegar = () => `${filas(fYa)}
      <div class="ahora">${IC.luna(15)}<span>Ahora, ${reloj}</span><span class="ahora-l"></span></div>
${filas(fDespues)}`;
const cuerpoLista = LS.pestana === 'Por resolver' ? `${grupoH('Por resolver', fUrge.length ? porResolverTxt : 'Nada por resolver')}
${filas(fUrge)}`
  : LS.pestana === 'Por llegar' ? (fYa.length + fDespues.length ? gPorLlegar() : grupoH('Por llegar', 'Nadie más por llegar con reservación'))
  : LS.pestana === 'En mesa' ? gEnMesa() : LS.pestana === 'Atendidas' ? gHechas()
  : LS.pestana === 'Canceladas' ? `${grupoH('Canceladas', fCanceladas.length ? `${cuantos(fCanceladas.length, 'reservación', 'reservaciones')}, ${cuantos(personas(fCanceladas), 'persona', 'personas')}` : 'Ninguna')}
${filas(fCanceladas)}`
  : `${gPorLlegar()}
${gEnMesa()}
${gHechas()}`;

export const html = `<div class="pg">
${barra('reservas')}

${bandaDia('lista')}

<main class="cuerpo" style="padding-bottom: 48px">
<div class="dos" style="gap: 32px 36px">
  <section class="libro" aria-label="Reservaciones de hoy">
    <div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 8px 20px; flex-wrap: wrap;">
      <h2 class="h2 bodoni bodoni-t libro-t hb-tit">Reservaciones de hoy</h2>
      <span style="font-size: 15px; color: #69635a; padding-bottom: 6px;">${cuantos(porTipo.reduce((s, x) => s + x.p, 0), 'persona', 'personas')} en ${cuantos(vivas.length, 'reservación', 'reservaciones')}</span>
    </div>
    ${mezcla(porTipo, TIPO, LS.tipo, gancho)}
    <nav class="tabs" aria-label="Estado" style="border-bottom: 1px solid #dcd6c8;">${PESTANAS.map(([t, h, n], i) => `<a class="tab-a${t === LS.pestana ? ' tab-on' : ''}" href="#${h}"${t === LS.pestana && t !== 'Todas' ? ' aria-current="true"' : ''}>${t}${i === 0 ? (n ? `<span style="min-width: 22px; height: 22px; padding: 0 6px; border-radius: 11px; background: #a3301e; color: #fff; display: inline-grid; place-items: center; font-size: 13px; font-weight: 700; margin-left: 7px;">${n}</span>` : '<span class="tab-n">0</span>') : `<span class="tab-n">${n}</span>`}</a>`).join('')}</nav>
    <div class="caja"><div class="lista" role="list">
      <div class="l-cab hb-f" aria-hidden="true">${['Hora', 'Pers.', 'Huésped', 'Mesa', 'Viene a', 'Para tener en cuenta', 'Estado', ''].map((t, k) => `<div class="l-c k${k}">${t}</div>`).join('')}</div>
${cuerpoLista}
    </div></div>
    ${LS.pestana === 'Todas' ? `<div class="pie-l">${sinReservaVan ? `
      <div class="pie-f"><span class="c-oi">${IC.grupo(17)}</span><span>${sinReservaVan}${siguenEn}</span></div>` : ''}${canceladas() ? `
      <div class="pie-f"><span class="c-oi">${IC.prohibido(17)}</span><span>${canceladas()}</span></div>` : ''}
    </div>` : ''}
  </section>

  <aside class="hb-panel" aria-label="${LS.resumen ? 'Resumen de servicio' : elegida ? `Reservación de ${esc(elegida.nombre)}` : 'Reservación'}">
    <nav class="hb-pt" aria-label="Qué muestra el panel"><a class="tab-a${LS.resumen ? '' : ' tab-on'}" href="#reservacion"${LS.resumen ? '' : ' aria-current="true"'}>Reservación</a>${LS.resumen ? '<a class="tab-a tab-on" href="#resumen" aria-current="true">Resumen de servicio</a>' : ''}</nav>
    ${LS.resumen ? resumenPc() : hoja}
  </aside>
</div>
</main>
</div>`;

export const meta = { archivo: 'Hibrido-reservas', titulo: 'Reservas, híbrido', w: 1440, pagina: true };
