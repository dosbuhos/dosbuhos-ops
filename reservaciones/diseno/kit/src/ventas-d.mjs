// Ventas, desktop. The made-up week of 7 to 13 December.
import { C, IC, esc, num, pesos, chispa, lineas } from './kit.mjs';
import { VM as V } from './datos.mjs';      // the made-up week, always: this page is the first proposal, connected to no data
import { cssComun, barra } from './comun.mjs';

const pc = (a, b) => Math.round(((a - b) / b) * 100);
export const mil = (n) => `$${Math.round(n / 1000)} mil`;
/** A change against a reference: a triangle and a percentage, coloured only where up is plainly good. */
export const delta = (a, b, { neutro = false } = {}) => { const p = pc(a, b), sube = p >= 0;
  return `<span class="delta${neutro ? '' : sube ? ' sube' : ' baja'}">${sube ? IC.sube(10) : IC.baja(10)}${Math.abs(p)}%</span>`; };
const CLIMA = { sol: IC.sol, nube: IC.nube, solnube: IC.solnube };
const HORAS = [10, 11, 12, 13, 14, 15, 16, 17, 18];
const RAMPA = ['', C.r1, C.r2, C.r3, C.r4, C.r5];
const porHora = HORAS.map((_, i) => V.dias.reduce((s, d) => s + (d.horas || V.horas[d.n] || [])[i], 0));
const maxHora = Math.max(...V.dias.flatMap((d) => (d.horas || V.horas[d.n] || []))), maxPorHora = Math.max(...porHora);
const maxDia = Math.max(...V.dias.flatMap((d) => [d.v, d.anio]));
const vino = V.vinos.reduce((s, x) => s + x.v, 0), maxVino = Math.max(...V.vinos.map((x) => x.v));
const maxCat = Math.max(...V.lineas.flatMap((l) => l.cats.map((c) => c[1])));
const pagos = V.pagos.reduce((s, x) => s + x[1], 0);
const PUENTE = (() => { let acum = V.antes; const pasos = [['Restaurante', V.lineas[0].v - V.lineas[0].antes], ['Tours y degustaciones', V.lineas[1].v - V.lineas[1].antes], ['Tienda y vino para llevar', V.lineas[2].v - V.lineas[2].antes], ['Más descuentos y cortesías', -(V.descuentos - V.descuentosAntes)]];
  const tope = 205000, filas = [{ e: 'Semana anterior', a: 0, b: V.antes, v: pesos(V.antes), c: C.raya2, fuerte: true }];
  for (const [e, d] of pasos) { const a = Math.min(acum, acum + d), b = Math.max(acum, acum + d); filas.push({ e, a, b, v: `${d >= 0 ? '+' : '−'}${pesos(Math.abs(d))}`, c: d >= 0 ? C.r5 : C.ladrillo }); acum += d; }
  filas.push({ e: 'Esta semana', a: 0, b: V.neto, v: pesos(V.neto), c: C.tinta, fuerte: true });
  return { filas, tope }; })();

export const cssVentas = `
.b1 { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 18px 40px; }
.clima { display: flex; align-items: center; gap: 8px; font-size: 14.5px; color: ${C.tenue}; margin-bottom: 4px; }
.nav-p { display: flex; gap: 6px; }
.per { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; max-width: 100%; }
.per-s { display: flex; padding: 3px; border-radius: 12px; border: 1px solid ${C.etiqueta3}; }
.per-b { height: 34px; padding: 0 15px; border: 0; border-radius: 9px; background: transparent; color: ${C.tenue}; font-size: 14.5px; font-weight: 600; }
.per-on { background: ${C.papel}; color: ${C.tinta}; }
.per-h { height: 42px; padding: 0 15px; border-radius: 12px; border: 1px solid ${C.etiqueta3}; background: transparent; color: ${C.papel}; font-size: 14.5px; font-weight: 600; }
.b2 { display: flex; flex-wrap: wrap; align-items: stretch; gap: 24px 64px; }
.izq { flex: 1 1 400px; max-width: 470px; display: flex; flex-direction: column; justify-content: space-between; gap: 16px; }
.heroe-n { font-size: 84px; line-height: .86; color: ${C.papel}; font-weight: 750; letter-spacing: -0.02em; }
.heroe-t { font-size: 18px; font-weight: 650; line-height: 1.25; margin-top: 12px; }
.heroe-s { font-size: 14.5px; color: ${C.tenue}; }
.comp { display: flex; flex-direction: column; }
.comp-f { display: flex; align-items: baseline; gap: 10px; padding: 9px 0; border-top: 1px solid ${C.etiqueta3}; font-size: 14.5px; color: ${C.tenue}; }
.comp-d { display: inline-flex; align-items: center; gap: 5px; min-width: 64px; font-size: 20px; color: ${C.papel}; }
.pulso { flex: 999 1 520px; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.pulso-c { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 6px 20px; }
.pulso-t { font-size: 15px; font-weight: 650; }
.ley-l { width: 16px; height: 0; border-top: 2px solid ${C.papel}; display: block; }

.kpis { display: flex; flex-wrap: wrap; border-bottom: 1px solid ${C.raya2}; }
.kpi { flex: 1 1 200px; min-width: 0; padding: 0 20px 22px 0; display: flex; flex-direction: column; gap: 3px; }
.kpi-c { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
.kpi-e { font-size: 14px; color: ${C.muted}; }
.kpi-v { font-size: 32px; line-height: 1.1; color: ${C.tinta}; }
.kpi-s { font-size: 13.5px; color: ${C.muted}; }
.sec { display: flex; flex-wrap: wrap; gap: 44px 56px; }
.col { min-width: 0; display: flex; flex-direction: column; gap: 52px; }
.blq { min-width: 0; display: flex; flex-direction: column; gap: 14px; }
.blq-c { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 8px 20px; }
.blq-p { font-size: 15px; color: ${C.tinta2}; max-width: 64ch; }
.nota { font-size: 13.5px; color: ${C.muted}; }
.pg .enl { font-size: 14.5px; font-weight: 650; color: ${C.tealTexto}; text-decoration: underline; text-underline-offset: 3px; }

.vd { display: flex; flex-direction: column; }
.vd-g { display: flex; align-items: flex-end; height: 208px; border-bottom: 1px solid ${C.raya2}; }
.vd-r { display: flex; border-bottom: 1px solid ${C.raya}; font-size: 14.5px; }
.vd-u { border-bottom: 0; }
.vd-e { flex: none; width: 116px; padding: 8px 0; font-size: 13.5px; color: ${C.muted}; }
.vd-c { flex: 1; min-width: 0; padding: 8px 0; text-align: center; }
.vd-col { flex: 1; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; position: relative; }
.vd-fan { position: absolute; bottom: 0; left: 50%; width: 46px; margin-left: -23px; background: ${C.raya}; border-radius: 4px 4px 0 0; }
.vd-bar { position: relative; width: 24px; background: ${C.r5}; border-radius: 4px 4px 0 0; }
.vd-val { position: relative; font-size: 13px; font-weight: 650; margin-bottom: 5px; white-space: nowrap; }
.vd-dia { font-weight: 650; }
.vd-clima { display: inline-flex; align-items: center; gap: 5px; color: ${C.tinta2}; }

.pu { display: flex; flex-direction: column; }
.pu-f { display: flex; align-items: center; gap: 12px; padding: 9px 0; border-bottom: 1px solid ${C.raya}; font-size: 14.5px; }
.pu-u { border-bottom: 0; }
.pu-e { flex: none; width: 38%; color: ${C.tinta2}; }
.pu-t { flex: 1; height: 16px; position: relative; }
.pu-b { position: absolute; top: 0; height: 16px; border-radius: 3px; }
.pu-v { flex: none; width: 82px; text-align: right; font-weight: 650; }
.pu-fuerte .pu-e { color: ${C.tinta}; font-weight: 650; }

.hm { display: grid; gap: 3px; align-items: center; }
.hm-h { font-size: 12.5px; color: ${C.muted}; text-align: center; padding-bottom: 2px; }
.hm-d { font-size: 13.5px; color: ${C.tinta2}; white-space: nowrap; }
.hm-c { height: 30px; border-radius: 4px; }
.hm-0 { box-shadow: inset 0 0 0 1px ${C.raya}; }
.hm-v { font-size: 13.5px; font-weight: 650; text-align: right; }
.hm-p { height: 58px; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 3px; padding-top: 8px; }
.hm-pb { width: 100%; max-width: 24px; background: ${C.tinta2}; border-radius: 3px 3px 0 0; }
.hm-pv { font-size: 12px; color: ${C.tinta2}; white-space: nowrap; }
.hm-l { display: flex; align-items: center; gap: 6px; font-size: 13px; color: ${C.muted}; }
.hm-ls { width: 16px; height: 10px; border-radius: 2px; display: block; }

.ln { display: flex; flex-direction: column; }
.ln-g { padding: 12px 0 14px; border-bottom: 1px solid ${C.raya}; display: flex; flex-direction: column; gap: 6px; }
.ln-u { border-bottom: 0; padding-bottom: 0; }
.ln-c { display: flex; align-items: baseline; gap: 10px; font-size: 16px; }
.ln-n { font-weight: 650; flex: 1; }
.ln-v { font-size: 20px; }
.ln-p { width: 44px; text-align: right; color: ${C.muted}; font-size: 14.5px; }
.ln-d { width: 58px; text-align: right; font-size: 14.5px; }
.ln-f { display: flex; align-items: center; gap: 10px; font-size: 14px; color: ${C.tinta2}; }
.ln-e { flex: none; width: 34%; }
.ln-t { flex: 1; height: 8px; }
.ln-b { display: block; height: 8px; border-radius: 0 3px 3px 0; }
.ln-m { flex: none; width: 70px; text-align: right; }

.t { width: 100%; table-layout: fixed; overflow: clip; }
.t th, .t td { text-align: left; vertical-align: middle; padding: 9px 10px 9px 0; border-bottom: 1px solid ${C.raya}; font-weight: 400; font-size: 14.5px; }
.t thead th { vertical-align: bottom; padding: 0 10px 8px 0; font-size: 13px; font-weight: 550; color: ${C.muted}; border-bottom: 1px solid ${C.raya2}; }
.t tbody tr:last-child th, .t tbody tr:last-child td { border-bottom: 0; }
.t .n { text-align: right; }
.t .u { padding-right: 0; }
.t-n { font-weight: 650; }
.t-s { font-size: 13px; color: ${C.muted}; }
.t-o { color: ${C.muted}; }
.t-bar { display: flex; align-items: center; gap: 8px; }
.t-bt { flex: 1; height: 8px; }
.t-bb { display: block; height: 8px; border-radius: 0 3px 3px 0; background: ${C.r5}; }
.t-bp { flex: none; width: 40px; text-align: right; font-size: 13.5px; color: ${C.tinta2}; }
.fil { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.chip { height: 32px; padding: 0 12px; border-radius: 16px; border: 1px solid ${C.raya2}; background: transparent; color: ${C.tinta}; font-size: 13.5px; font-weight: 600; }
.chip-on { background: ${C.tinta}; border-color: ${C.tinta}; color: ${C.hoja}; }

.seg { display: flex; gap: 2px; height: 28px; }
.seg-s { display: flex; align-items: center; padding-left: 8px; border-radius: 4px; font-size: 12.5px; font-weight: 700; white-space: nowrap; }
.tri { display: flex; flex-wrap: wrap; }
.tri-c { flex: 1 1 96px; padding: 10px 10px 0 0; display: flex; flex-direction: column; gap: 1px; }
.tri-v { font-size: 24px; line-height: 1.1; }
.tri-e { font-size: 13.5px; color: ${C.muted}; }
.gp { display: flex; flex-direction: column; }
.gp-f { padding: 10px 0 12px; border-bottom: 1px solid ${C.raya}; display: flex; flex-direction: column; gap: 5px; }
.gp-u { border-bottom: 0; padding-bottom: 0; }
.gp-c { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: 15px; }
.gp-n { font-weight: 650; }
.gp-v { font-size: 20px; }
.gp-t { height: 8px; background: ${C.suave}; border-radius: 4px; }
.gp-b { display: block; height: 8px; border-radius: 4px; background: ${C.r5}; }
.defs { display: flex; flex-direction: column; gap: 6px; border-top: 1px solid ${C.raya2}; padding-top: 20px; }
.defs .nota { max-width: 96ch; }
`;
export const css = cssComun + cssVentas;

// ---------- Blocks (the phone screen composes the same ones) ----------
export const kpis = () => { const k = (e, v, s, serie) => `<div class="kpi"><div class="kpi-c"><span class="kpi-e">${e}</span>${chispa(serie, { w: 84, h: 26, color: '#a39d90', punto: C.tinta })}</div><div class="kpi-v cif tab">${v}</div><div class="kpi-s">${s}</div></div>`;
  return `<section class="kpis" aria-label="Indicadores de la semana">
  ${k('Comensales', num(V.comensales), `${delta(V.comensales, V.comensalesAntes)} contra ${V.comensalesAntes} la semana anterior`, V.chispas.com)}
  ${k('Gasto por comensal', pesos(V.ticket), `${delta(V.ticket, V.ticketAntes)} contra ${pesos(V.ticketAntes)}. En mesas, sin IVA`, V.chispas.ticket)}
  ${k('Cuentas', num(V.cuentas), `${pesos(V.ticketCuenta)} por cuenta. ${V.cortesias} cuentas en $0`, V.chispas.cuentas)}
  ${k('Propinas', pesos(V.propinas), `${(V.propinas / V.neto * 100).toFixed(1)}% de la venta neta, aparte`, V.chispas.prop)}
  ${k('Descuentos y cortesías', pesos(V.descuentos), `${(V.descuentos / V.bruto * 100).toFixed(1)}% de la venta antes de descuentos`, V.chispas.desc)}
</section>`; };

export const ventaPorDia = () => `<div class="vd" role="img" aria-label="Venta neta por día: ${V.dias.map((d) => `${d.d} ${d.n} ${pesos(d.v)}, hace un año ${pesos(d.anio)}`).join('; ')}">
  <div class="vd-g"><span class="vd-e"></span>${V.dias.map((d) => `<div class="vd-col"><span class="vd-fan" style="height: ${Math.round((d.anio / maxDia) * 168)}px"></span><span class="vd-val tab">${mil(d.v)}</span><span class="vd-bar" style="height: ${Math.round((d.v / maxDia) * 168)}px"></span></div>`).join('')}</div>
  <div class="vd-r"><span class="vd-e"></span>${V.dias.map((d) => `<span class="vd-c vd-dia">${d.d} ${d.n}</span>`).join('')}</div>
  <div class="vd-r"><span class="vd-e">Hace un año</span>${V.dias.map((d) => `<span class="vd-c tab">${mil(d.anio)}</span>`).join('')}</div>
  <div class="vd-r"><span class="vd-e">Clima</span>${V.dias.map((d) => `<span class="vd-c"><span class="vd-clima">${CLIMA[d.clima[0]](16)}${d.clima[1]}°</span></span>`).join('')}</div>
  <div class="vd-r"><span class="vd-e">Comensales</span>${V.dias.map((d) => `<span class="vd-c tab">${d.com}</span>`).join('')}</div>
  <div class="vd-r vd-u"><span class="vd-e">Cuentas</span>${V.dias.map((d) => `<span class="vd-c tab">${d.cuentas}</span>`).join('')}</div>
</div>`;

export const puente = () => `<div class="pu" role="img" aria-label="De la semana anterior a esta: ${PUENTE.filas.map((f) => `${f.e} ${f.v}`).join('; ')}">
  ${PUENTE.filas.map((f, i) => `<div class="pu-f${f.fuerte ? ' pu-fuerte' : ''}${i === PUENTE.filas.length - 1 ? ' pu-u' : ''}"><span class="pu-e">${f.e}</span><span class="pu-t"><span class="pu-b" style="left: ${(f.a / PUENTE.tope * 100).toFixed(1)}%; width: ${Math.max(1.2, (f.b - f.a) / PUENTE.tope * 100).toFixed(1)}%; background: ${f.c}"></span></span><span class="pu-v tab">${f.v}</span></div>`).join('\n  ')}
</div>`;

export const calor = ({ m = false } = {}) => `<div class="hm" style="grid-template-columns: ${m ? '48px' : '64px'} repeat(9, minmax(0, 1fr))${m ? '' : ' 74px'}" role="img" aria-label="Venta por día y hora. La hora más fuerte: domingo a las 13:00, ${pesos(maxHora)}">
  <span></span>${HORAS.map((h) => `<span class="hm-h">${h}</span>`).join('')}${m ? '' : '<span class="hm-h" style="text-align: right">Día</span>'}
  ${V.dias.map((d) => `<span class="hm-d">${d.d} ${d.n}</span>${(d.horas || V.horas[d.n] || []).map((v) => { const p = v <= 0 ? 0 : Math.min(5, Math.ceil((v / maxHora) * 5)); return `<span class="hm-c${p ? '' : ' hm-0'}"${p ? ` style="background: ${RAMPA[p]}"` : ''}></span>`; }).join('')}${m ? '' : `<span class="hm-v tab">${pesos(d.v)}</span>`}`).join('\n  ')}
  <span class="hm-d">${m ? 'Miles' : 'Por hora'}</span>${porHora.map((v) => `<span class="hm-p"><span class="hm-pb" style="height: ${Math.max(v ? 2 : 0, Math.round((v / maxPorHora) * 28))}px"></span><span class="hm-pv tab">${m ? Math.round(v / 1000) : v ? mil(v) : '$0'}</span></span>`).join('')}${m ? '' : '<span></span>'}
</div>
<div class="hm-l"><span>Menos</span>${RAMPA.slice(1).map((c) => `<span class="hm-ls" style="background: ${c}"></span>`).join('')}<span>Más: ${mil(maxHora)} en una hora</span></div>`;

export const lineasNegocio = () => `<div class="ln">
  ${V.lineas.filter((l) => l.v).map((l, i, xs) => { const resto = l.v - l.cats.reduce((s, c) => s + c[1], 0), cats = resto > 500 ? [...l.cats, ['Otras categorías', resto]] : l.cats;
    return `<div class="ln-g${i === xs.length - 1 ? ' ln-u' : ''}"><div class="ln-c"><span class="sw" style="background: ${l.color}"></span><span class="ln-n">${l.n}</span><span class="ln-v cif tab">${pesos(l.v)}</span><span class="ln-p tab">${Math.round(l.v / V.bruto * 100)}%</span><span class="ln-d">${delta(l.v, l.antes)}</span></div>
    ${cats.map(([n, v]) => `<div class="ln-f"><span class="ln-e">${n}</span><span class="ln-t"><span class="ln-b" style="width: ${Math.max(1, (v / maxCat) * 100).toFixed(1)}%; background: ${l.color}"></span></span><span class="ln-m tab">${pesos(v)}</span></div>`).join('\n    ')}</div>`; }).join('\n  ')}
</div>
<p class="nota">Eventos: sin venta esta semana. Por categoría de Parrot, sin IVA y antes de descuentos. El cambio es contra la semana anterior.</p>`;

const raya = (v) => (v ? num(v) : '<span class="t-o">–</span>');
export const tablaVino = () => `<table class="t">
  <thead><tr><th scope="col" style="width: 41%">Etiqueta</th><th scope="col" class="n" style="width: 14%">Botellas en mesa</th><th scope="col" class="n" style="width: 11%">Copas</th><th scope="col" class="n" style="width: 15%">Botellas para llevar</th><th scope="col" class="n u" style="width: 19%">Venta</th></tr></thead>
  <tbody>
  ${[...V.vinos].sort((a, b) => b.v - a.v).map((x) => `<tr><th scope="row"><div class="t-n">${x.n}</div></th><td class="n"><div class="tab">${raya(x.mesa)}</div></td><td class="n"><div class="tab">${raya(x.copas)}</div></td><td class="n"><div class="tab">${raya(x.llevar)}</div></td><td class="n u"><div class="t-n tab">${pesos(x.v)}</div></td></tr>`).join('\n  ')}
  </tbody>
</table>`;

export const tablaProductos = () => `<table class="t">
  <thead><tr><th scope="col" style="width: 5%">#</th><th scope="col" style="width: 37%">Producto</th><th scope="col" class="n" style="width: 10%">Piezas</th><th scope="col" class="n" style="width: 14%">Venta</th><th scope="col" style="width: 20%">Parte de la venta</th><th scope="col" class="n u" style="width: 14%">Cambio</th></tr></thead>
  <tbody>
  ${V.productos.map(([n, l, pz, v, d], i) => `<tr><td><div class="t-o tab">${i + 1}</div></td><th scope="row"><div class="t-n">${esc(n)}</div><div class="t-s">${l}</div></th><td class="n"><div class="tab">${pz}</div></td><td class="n"><div class="t-n tab">${pesos(v)}</div></td><td><div class="t-bar"><span class="t-bt"><span class="t-bb" style="width: ${(v / V.productos[0][3] * 100).toFixed(1)}%"></span></span><span class="t-bp tab">${(v / V.bruto * 100).toFixed(1)}%</span></div></td><td class="n u"><div>${d === 0 ? '<span class="t-o">igual</span>' : `<span class="delta ${d > 0 ? 'sube' : 'baja'}">${d > 0 ? IC.sube(10) : IC.baja(10)}${Math.abs(d)}%</span>`}</div></td></tr>`).join('\n  ')}
  </tbody>
</table>`;

export const conSinReserva = () => { const p = Math.round(V.conReserva / V.comensales * 100), r = V.reservas, llegaban = r.atendidas[0] + r.faltaron[0], todas = llegaban + r.canceladas[0];
  return `<div class="seg" role="img" aria-label="${p}% de los comensales llegó con reservación y ${100 - p}% sin reservación"><span class="seg-s" style="width: ${p}%; background: ${C.r5}; color: #fff">${p}%</span><span class="seg-s" style="width: ${100 - p}%; background: ${C.r2}; color: ${C.tinta}">${100 - p}%</span></div>
  <div class="ley" style="color: ${C.muted}"><span class="ley-i"><span class="sw" style="background: ${C.r5}"></span>Con reservación, ${V.conReserva} personas</span><span class="ley-i"><span class="sw" style="background: ${C.r2}"></span>Sin reservación, ${V.sinReserva}</span></div>
  <div class="tri"><div class="tri-c"><span class="tri-v cif tab">${r.atendidas[0]}</span><span class="tri-e">reservaciones atendidas</span></div><div class="tri-c"><span class="tri-v cif tab">${r.faltaron[0]}</span><span class="tri-e">no llegaron, ${Math.round(r.faltaron[0] / llegaban * 100)}%</span></div><div class="tri-c"><span class="tri-v cif tab">${r.canceladas[0]}</span><span class="tri-e">cancelaron, ${Math.round(r.canceladas[0] / todas * 100)}%</span></div></div>`; };

export const gastoPorLlegada = () => { const max = Math.max(...V.canales.map((c) => c[1]));
  return `<div class="gp">${V.canales.map(([n, g, per, mesas], i) => `<div class="gp-f${i === V.canales.length - 1 ? ' gp-u' : ''}"><div class="gp-c"><span class="gp-n">${n}</span><span class="gp-v cif tab">${pesos(g)}</span></div><div class="gp-t"><span class="gp-b" style="width: ${(g / max * 100).toFixed(1)}%"></span></div><span class="nota">${per} personas en ${mesas} mesas</span></div>`).join('')}</div>`; };

export const tablaClientes = () => `<table class="t">
  <thead><tr><th scope="col" style="width: 46%">Cliente</th><th scope="col" class="n" style="width: 14%">Visitas</th><th scope="col" class="n" style="width: 18%">Última</th><th scope="col" class="n u" style="width: 22%">Gastó</th></tr></thead>
  <tbody>
  ${V.clientes.map(([n, vis, g, ult]) => `<tr><th scope="row"><div class="t-n">${n}</div></th><td class="n"><div class="tab">${vis}</div></td><td class="n"><div class="tab">${ult}</div></td><td class="n u"><div class="t-n tab">${pesos(g)}</div></td></tr>`).join('\n  ')}
  </tbody>
</table>`;

export const formasDePago = () => { const max = V.pagos[0][1];
  return `<div class="gp">${V.pagos.map(([n, v, c], i) => `<div class="gp-f${i === V.pagos.length - 1 ? ' gp-u' : ''}"><div class="gp-c"><span class="gp-n">${n}</span><span><span class="t-n tab">${pesos(v)}</span> <span class="nota tab">${Math.round(v / pagos * 100)}%, ${c} cuentas</span></span></div><div class="gp-t"><span class="gp-b" style="width: ${(v / max * 100).toFixed(1)}%; background: ${C.tinta2}"></span></div></div>`).join('')}</div>`; };

export const DEFS = ['Venta neta: cuentas cerradas en Parrot, sin IVA y después de descuentos; los mismos números que Growth Terminal.', 'Comensales: personas en cuentas “Comer aquí”, desde el 4 de noviembre. Las visitas prepagadas en línea se registran en Parrot al llegar, así que no se suman aparte.', 'Parrot desde el 12 de agosto de 2026; antes, totales diarios del sistema anterior.'];
export const T = {
  dia: 'Sábado y domingo hicieron el 61% de la semana. El domingo fue el mejor día: $62,276, un 26% más que hace un año.',
  puente: `Subió ${pesos(V.neto - V.antes)} contra la semana anterior. El restaurante puso más de la mitad.`,
  hora: 'De 13:00 a 16:00 entra el 61% de la venta. Las 11:00 dejaron $8,403 en toda la semana, el 4%.',
  linea: 'Las tres líneas crecieron. Tienda y vino para llevar fue la que más subió.',
  vino: `${pesos(vino)} en vino, el ${Math.round(vino / V.bruto * 100)}% de la venta. Dos etiquetas hacen el 85%; Umbral y el rosado no salieron por botella en mesa.`,
  prod: 'Diez productos hacen el 66% de la venta. Contra la semana anterior, la canasta de regalo más que duplicó.',
  quien: 'Dos de cada tres comensales llegaron sin reservación.',
  gasto: 'Quien reserva por teléfono gasta casi el triple por persona.',
};

export const html = `<div class="pg">
${barra('ventas', { nota: 'Parrot, leído hace 12 min', nueva: false })}

<section class="banda"><div class="banda-in">
  <div class="b1">
    <div>
      <div class="clima">${IC.sol(18)}<span>Semana soleada, de 19° a 25°. Cinco días de servicio, sin días festivos.</span></div>
      <div class="titulo"><h1 class="titulo-t bodoni">7 al 13 de diciembre</h1><div class="nav-p"><button class="titulo-b" type="button" aria-label="Semana anterior">${IC.izq(20)}</button><button class="titulo-b" type="button" aria-label="Semana siguiente">${IC.der(20)}</button></div></div>
    </div>
    <div class="per">
      <div class="per-s" role="group" aria-label="Periodo"><button class="per-b" type="button">Día</button><button class="per-b per-on" type="button" aria-pressed="true">Semana</button><button class="per-b" type="button">Mes</button><button class="per-b" type="button">Año</button></div>
      <button class="per-h" type="button">Esta semana</button>
    </div>
  </div>
  <div class="b2">
    <div class="izq">
      <div>
        <div class="heroe-n cif">${pesos(V.neto)}</div>
        <div class="heroe-t">venta neta de la semana</div>
        <p class="heroe-s">Sin IVA. Con IVA, ${pesos(V.conIva)}.</p>
      </div>
      <div class="comp">
        <div class="comp-f"><span class="comp-d cif tab">${IC.sube(11)}${pc(V.neto, V.antes)}%</span><span>contra la semana anterior, ${pesos(V.antes)}</span></div>
        <div class="comp-f"><span class="comp-d cif tab">${IC.sube(11)}${pc(V.neto, V.anio)}%</span><span>contra la misma semana de 2025, ${pesos(V.anio)}</span></div>
      </div>
    </div>
    <div class="pulso">
      <div class="pulso-c"><span class="pulso-t">Venta neta, doce semanas</span>
        <div class="ley"><span class="ley-i"><span class="ley-l"></span>Este año</span><span class="ley-i"><span class="ley-l" style="border-color: #8d8a80"></span>Las mismas semanas de 2025</span></div>
      </div>
      ${lineas({ w: 800, h: 214, a: V.tendencia.map((x) => x[0]), b: V.tendencia.map((x) => x[1]), ejes: [[0, '21 sep'], [3, '12 oct'], [6, '2 nov'], [9, '23 nov'], [11, '7 dic']], fmt: (v) => mil(v), osc: true, rot: ['', 'en 2025'] })}
    </div>
  </div>
</div></section>

<main class="cuerpo">
${kpis()}

<div class="sec">
  <div class="col" style="flex: 7 1 560px">
    <section class="blq" aria-label="Venta por día">
      <div class="blq-c"><h2 class="h3 bodoni bodoni-t">Venta por día</h2><div class="ley" style="color: ${C.muted}"><span class="ley-i"><span class="sw" style="background: ${C.r5}"></span>Esta semana</span><span class="ley-i"><span class="sw" style="background: ${C.raya}"></span>El mismo día de 2025</span></div></div>
      <p class="blq-p">${T.dia}</p>
      ${ventaPorDia()}
    </section>
    <section class="blq" aria-label="Cuándo se vende">
      <div class="blq-c"><h2 class="h3 bodoni bodoni-t">Cuándo se vende</h2><span class="sub">por hora en que se abrió la cuenta</span></div>
      <p class="blq-p">${T.hora}</p>
      ${calor()}
    </section>
    <section class="blq" aria-label="Lo más vendido">
      <div class="blq-c"><h2 class="h3 bodoni bodoni-t">Lo más vendido</h2>
        <div class="fil" role="group" aria-label="Filtrar productos"><button class="chip chip-on" type="button" aria-pressed="true">Todo</button><button class="chip" type="button">Restaurante</button><button class="chip" type="button">Tours</button><button class="chip" type="button">Tienda</button></div></div>
      <p class="blq-p">${T.prod}</p>
      ${tablaProductos()}
      <a class="enl" href="#productos">Ver los 32 productos</a>
    </section>
  </div>
  <div class="col" style="flex: 5 1 400px">
    <section class="blq" aria-label="Qué movió la venta">
      <div class="blq-c"><h2 class="h3 bodoni bodoni-t">Qué movió la venta</h2><div class="ley" style="color: ${C.muted}"><span class="ley-i"><span class="sw" style="background: ${C.r5}"></span>Sumó</span><span class="ley-i"><span class="sw" style="background: ${C.ladrillo}"></span>Restó</span></div></div>
      <p class="blq-p">${T.puente}</p>
      ${puente()}
    </section>
    <section class="blq" aria-label="Líneas de negocio">
      <div class="blq-c"><h2 class="h3 bodoni bodoni-t">Líneas de negocio</h2></div>
      <p class="blq-p">${T.linea}</p>
      ${lineasNegocio()}
    </section>
    <section class="blq" aria-label="El vino">
      <div class="blq-c"><h2 class="h3 bodoni bodoni-t">El vino</h2></div>
      <p class="blq-p">${T.vino}</p>
      ${tablaVino()}
    </section>
    <section class="blq" aria-label="Formas de pago">
      <div class="blq-c"><h2 class="h3 bodoni bodoni-t">Formas de pago</h2><span class="sub">con IVA</span></div>
      ${formasDePago()}
    </section>
  </div>
</div>

<div class="sec" style="border-top: 1px solid ${C.raya2}; padding-top: 34px">
  <section class="blq" style="flex: 1 1 300px" aria-label="Con y sin reservación">
    <div class="blq-c"><h2 class="h3 bodoni bodoni-t">Con y sin reservación</h2></div>
    <p class="blq-p">${T.quien}</p>
    ${conSinReserva()}
    <a class="enl" href="#reservas">Ver las reservaciones de esas fechas</a>
  </section>
  <section class="blq" style="flex: 1 1 300px" aria-label="Gasto por persona según cómo llegaron">
    <div class="blq-c"><h2 class="h3 bodoni bodoni-t">Gasto por persona</h2><span class="sub">según cómo llegaron</span></div>
    <p class="blq-p">${T.gasto}</p>
    ${gastoPorLlegada()}
    <p class="nota">Cuentas de Parrot ligadas a su visita en OpenTable por mesa y hora; sin IVA.</p>
  </section>
  <section class="blq" style="flex: 1 1 300px" aria-label="Mejores clientes">
    <div class="blq-c"><h2 class="h3 bodoni bodoni-t">Mejores clientes</h2><span class="sub">últimos 90 días</span></div>
    ${tablaClientes()}
    <a class="enl" href="#clientes">Ver los 10</a>
  </section>
</div>

<footer class="defs" aria-label="Cómo se cuenta">${DEFS.map((d) => `<p class="nota">${d}</p>`).join('')}</footer>
</main>
</div>`;

export const meta = { archivo: 'Ventas-escritorio', titulo: 'Ventas, escritorio', w: 1440, pagina: true };
