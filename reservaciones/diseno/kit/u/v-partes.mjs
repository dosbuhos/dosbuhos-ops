// Ventas, final version: the parts both the phone and the desktop use. The made-up week of 7 to 13 December.
// An analytical screen: the answer first (net sales against last week and last year), then why, then the mix.
// Magnitudes in one ink ramp; green and red only on a change that is plainly good or bad.
import { IC, esc, num, pesos, delta } from './base.mjs';
import { V } from '../src/datos.mjs';
import { fecha, MES } from '../src/dia.mjs';
import { W, ANIO_ANTES, MESES, FILAS, hay, diceDias, dicePuente, diceHora, diceQuien, diceVino, diceLineas, productosNota, horaFuerte, tendenciaAria, QUIENES } from './v-dice.mjs';
export { V };

const pc = (a, b) => Math.round(((a - b) / b) * 100);
export const mil = (n) => `$${Math.round(n / 1000)} mil`;
const CLIMA = { sol: 'sol', nube: 'nube', solnube: 'solnube' };
const HORAS = [10, 11, 12, 13, 14, 15, 16, 17, 18];
const porHora = HORAS.map((_, i) => V.dias.reduce((s, d) => s + (d.horas || V.horas[d.n] || [])[i], 0));
const maxHora = Math.max(0, ...V.dias.flatMap((d) => (d.horas || V.horas[d.n] || []))), maxPorHora = Math.max(0, ...porHora), maxDia = Math.max(1, ...FILAS.flatMap((d) => [d.v, d.anio || 0]));
/** Whether any hour of the period has sales to draw. */
export const hayHoras = maxHora > 0;
// all the wine sold: given with the data when the labels listed are only the ones that sold the most
export const vinoTotal = V.vinoTotal != null ? V.vinoTotal : V.vinos.reduce((s, x) => s + x.v, 0);
// the lines with sales, each with its place among the four (its colour goes by that place) and what they add up to
const LINEAS = V.lineas.map((l, i) => ({ ...l, i })).filter((l) => l.v), lineasTotal = LINEAS.reduce((s, l) => s + l.v, 0);
// What sold, the most first.
export const PRODUCTOS = [...V.productos].sort((a, b) => b[3] - a[3]);
export const cssV = (T) => `
.hero-n { font-size: 44px; line-height: 1; }
.comp { display: flex; flex-direction: column; gap: 4px; }
.comp-f { display: flex; align-items: baseline; gap: 8px; color: ${T.tinta2}; }
.comp-d { flex: none; min-width: 56px; }
.mod { background: ${T.hoja}; border: 1px solid ${T.raya}; border-radius: 12px; padding: 16px 20px 18px; display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.mod-c { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.mod-p { color: ${T.tinta2}; }
.kp { display: flex; flex-wrap: wrap; background: ${T.hoja}; border: 1px solid ${T.raya}; border-radius: 12px; }
.kp-c { flex: 1 1 180px; min-width: 0; padding: 14px 20px 15px; display: flex; flex-direction: column; gap: 2px; box-shadow: inset 1px 0 0 ${T.raya}; }
.kp-c0 { box-shadow: none; }
.kp-v { font-size: 26px; line-height: 1.15; }
.kf { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; padding: 13px 0; border-top: 1px solid ${T.raya}; }
.kf-v { flex: none; font-size: 26px; line-height: 1.15; }

.t { width: 100%; table-layout: fixed; overflow: clip; }
.t th, .t td { text-align: left; vertical-align: middle; padding: 10px 12px 10px 0; border-bottom: 1px solid ${T.raya}; font-weight: 400; }
.t thead th { vertical-align: bottom; padding: 0 12px 8px 0; font-size: 13px; font-weight: 600; color: ${T.tinta3}; }
.t tbody tr:last-child th, .t tbody tr:last-child td { border-bottom: 0; }
.t .n { text-align: right; }
.t .u { padding-right: 0; }
.bt-t2 { height: 10px; position: relative; }
.bt-b { position: absolute; left: 0; top: 0; height: 10px; border-radius: 0 3px 3px 0; background: ${T.dato}; }
.bt-g { position: absolute; top: -3px; width: 0; height: 16px; border-left: 2px solid ${T.tinta}; box-shadow: 0 0 0 1px ${T.hoja}; }
.clima { display: inline-flex; align-items: center; gap: 5px; color: ${T.tinta2}; white-space: nowrap; }

.dm { padding: 12px 0 13px; border-top: 1px solid ${T.raya}; display: flex; flex-direction: column; gap: 7px; }
.dm-1 { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
.dm-d { display: inline-flex; align-items: baseline; gap: 10px; font-weight: 650; }
.dm-v { font-size: 19px; }
.dm-2 { display: flex; justify-content: space-between; gap: 10px; font-size: 13px; color: ${T.tinta3}; }

.pu-f { display: flex; align-items: center; gap: 12px; padding: 8px 0; border-top: 1px solid ${T.raya}; }
.pu-e { flex: none; width: 42%; color: ${T.tinta2}; }
.pu-t { flex: 1; height: 12px; position: relative; }
.pu-b { position: absolute; top: 0; height: 12px; border-radius: 3px; }
.pu-v { flex: none; width: 78px; text-align: right; font-weight: 650; }
.pu-fuerte .pu-e { color: ${T.tinta}; font-weight: 650; }
.pu-0 { position: absolute; top: -4px; bottom: -4px; width: 0; border-left: 1px solid ${T.raya2}; }
.pu-m { padding: 10px 0 12px; border-top: 1px solid ${T.raya}; display: flex; flex-direction: column; gap: 8px; }
.pu-m1 { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; color: ${T.tinta2}; }
.pu-tm { display: block; height: 12px; position: relative; }

.ln-b { display: flex; gap: 2px; height: 12px; }
.ln-s { border-radius: 3px; display: block; box-shadow: inset 0 0 0 1px ${T.borde}; }
.ln-g { padding: 9px 0; border-top: 1px solid ${T.raya}; }
.ln-f { display: flex; align-items: baseline; gap: 10px; }
.ln-x { padding-left: 20px; margin-top: 2px; }
.ln-n { flex: 1; min-width: 0; display: inline-flex; align-items: baseline; gap: 8px; }
.ln-v { flex: none; font-weight: 650; }
.ln-p { flex: none; width: 38px; text-align: right; color: ${T.tinta3}; }
.ln-d { flex: none; width: 54px; text-align: right; }
.rk { display: flex; flex-direction: column; gap: 2px; padding: 9px 0; border-top: 1px solid ${T.raya}; }
.rk-1 { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.rk-n { min-width: 0; font-weight: 650; }
.rk-v { flex: none; font-weight: 650; }
.rk-2 { display: flex; justify-content: space-between; gap: 12px; font-size: 13px; color: ${T.tinta3}; }

.hm { display: grid; gap: 3px; align-items: center; }
.hm-h { font-size: 13px; color: ${T.tinta3}; text-align: center; }
.hm-d { font-size: 13px; color: ${T.tinta2}; white-space: nowrap; }
.hm-c { height: 36px; border-radius: 4px; }
.hm-0 { box-shadow: inset 0 0 0 1px ${T.raya}; }
.hm-v { font-size: 13px; font-weight: 650; text-align: right; }
.hm-p { height: 66px; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 3px; padding-top: 6px; }
.hm-pb { width: 100%; max-width: 22px; background: ${T.dato}; border-radius: 3px 3px 0 0; }
.hm-pv { font-size: 12px; color: ${T.tinta2}; white-space: nowrap; }
.hm-l { display: flex; align-items: center; gap: 6px; font-size: 13px; color: ${T.tinta3}; }
.hm-ls { width: 16px; height: 10px; border-radius: 2px; display: block; }

.sg { display: flex; gap: 2px; height: 12px; }
.tri { display: flex; flex-wrap: wrap; border-top: 1px solid ${T.raya}; }
.tri-c { flex: 1 1 90px; padding: 10px 10px 0 0; display: flex; flex-direction: column; }
.tri-v { font-size: 19px; line-height: 1.2; }
`;

/** The answer: net sales, against last week and the same week a year ago, and the two things that moved it. */
export const titular = (T, { tel = false } = {}) => `<div>
    <div class="fig hero-n">${pesos(V.neto)}</div>
    <p class="${tel ? '' : 'tit'}" style="margin-top: 6px${tel ? '; font-weight: 650; font-size: 17px' : ''}">venta neta de la semana</p>
    <p class="sm mut">Sin IVA. Con IVA, ${pesos(V.conIva)}.</p>
  </div>
  <div class="comp">
    <div class="comp-f"><span class="comp-d">${delta(V.neto, V.antes, { s: 11 })}</span><span>contra la semana anterior, ${pesos(V.antes)}</span></div>
    <div class="comp-f"><span class="comp-d">${delta(V.neto, V.anio, { s: 11 })}</span><span>contra la misma semana de 2025, ${pesos(V.anio)}</span></div>
  </div>
  <p class="dice">Vinieron <b class="ink">${V.comensales}</b> comensales, ${V.comensales - V.comensalesAntes} más que la semana anterior, y cada uno gastó <b class="ink">${pesos(V.ticket)}</b>, ${pesos(V.ticket - V.ticketAntes)} más.</p>`;

export const KPIS = () => [
  ['Comensales', V.comensales == null ? '–' : num(V.comensales), V.comensales == null ? 'sin conteo' : hay(V.comensalesAntes) ? `${delta(V.comensales, V.comensalesAntes)} contra ${V.comensalesAntes}` : 'en cuentas de mesa'],
  ['Gasto por comensal', V.ticket == null ? '–' : pesos(V.ticket), V.ticket == null ? 'sin conteo' : hay(V.ticketAntes) ? `${delta(V.ticket, V.ticketAntes)} contra ${pesos(V.ticketAntes)}` : 'la venta en mesa entre sus comensales'],
  // restaurant tables and shop or tour tickets apart where Parrot tells them (Eric, 24 Dec 2026); Wansoft did not
  ...(V.mesas == null ? [['Cuentas', num(V.cuentas), V.cuentas ? `${pesos(V.ticketCuenta)} por cuenta` : '']]
    : [['Mesas', num(V.mesas), V.mesas ? `${pesos(V.ticketMesa)} por mesa` : ''], ['Tickets de tienda y tours', num(V.tickets), V.tickets ? `${pesos(V.ticketTicket)} por ticket` : '']]),
  ['Vino', pesos(vinoTotal), lineasTotal ? `${Math.round(vinoTotal / lineasTotal * 100)}% de la venta` : ''],
  ['Propinas', V.propinas == null ? '–' : pesos(V.propinas), V.propinas == null ? 'sin dato' : V.neto ? `${(V.propinas / V.neto * 100).toFixed(1)}% de la venta, aparte` : ''],
  ['Descuentos y cortesías', pesos(V.descuentos), V.bruto ? `${(V.descuentos / V.bruto * 100).toFixed(1)}% de la venta` : ''],
];
export const kpis = () => `<section class="kp" aria-label="${W.indicadores}">${KPIS().map(([e, v, s], i) => `<div class="kp-c${i ? '' : ' kp-c0'}"><span class="sm mut">${e}</span><span class="fig kp-v">${v}</span><span class="sm mut">${s}</span></div>`).join('')}</section>`;
export const kpisTel = () => `<section aria-label="${W.indicadores}">${KPIS().map(([e, v, s], i) => `<div class="kf"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div><div class="neg">${e}</div><div class="sm mut">${s}</div></div><div class="fig kf-v">${v}</div></div>`).join('')}</section>`;

/** Twelve weeks: this year in ink, the same weeks a year ago in a lighter line. The axis starts just under the lowest week. */
export function tendencia(T, { w, h, tel = false }) {
  const a = V.tendencia.map((x) => x[0]), b = V.tendencia.map((x) => x[1]), r1 = (n) => Math.round(n * 10) / 10;
  const pi = tel ? 2 : 58, pd = tel ? 62 : 104, top = tel ? 18 : 12, base = h - 22, alto = base - top, max = 250000, min = 100000;
  const dx = (w - pi - pd) / (a.length - 1), y = (v) => base - ((v - min) / (max - min)) * alto, x = (i) => pi + i * dx, d = (xs) => xs.map((v, i) => `${i ? 'L' : 'M'}${r1(x(i))} ${r1(y(v))}`).join('');
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Venta neta por semana, doce semanas, contra las mismas semanas de 2025" style="display: block">`;
  for (const t of [min, 175000, max]) s += `<line x1="${pi}" y1="${r1(y(t)) + 0.5}" x2="${w - pd}" y2="${r1(y(t)) + 0.5}" stroke="${t === min ? T.raya2 : T.raya}" stroke-width="1"/>${tel ? (t === 175000 ? '' : `<text x="${pi}" y="${r1(y(t) - 5)}" font-size="12" fill="${T.tinta3}">${mil(t)}</text>`) : `<text x="${pi - 8}" y="${r1(y(t) + 4)}" font-size="12" fill="${T.tinta3}" text-anchor="end">${mil(t)}</text>`}`;
  s += `<path d="${d(b)}" fill="none" stroke="${T.d[2]}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="${d(a)}" fill="none" stroke="${T.dato}" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/>`;
  const xa = x(a.length - 1);
  s += `<circle cx="${r1(xa)}" cy="${r1(y(b.at(-1)))}" r="3.500" fill="${T.d[2]}" stroke="${T.pagina}" stroke-width="2"/><circle cx="${r1(xa)}" cy="${r1(y(a.at(-1)))}" r="4.500" fill="${T.dato}" stroke="${T.pagina}" stroke-width="2"/>`;
  s += `<text x="${r1(xa + 10)}" y="${r1(y(a.at(-1)) + 4)}" font-size="12.500" font-weight="650" fill="${T.tinta}">${mil(a.at(-1))}</text><text x="${r1(xa + 10)}" y="${r1(y(b.at(-1)) + 4)}" font-size="12" fill="${T.tinta3}">${mil(b.at(-1))}${tel ? '' : ', 2025'}</text>`;
  (tel ? [[0, '21 sep'], [6, '2 nov'], [11, '7 dic']] : [[0, '21 sep'], [3, '12 oct'], [6, '2 nov'], [9, '23 nov'], [11, '7 dic']]).forEach(([i, t]) => { s += `<text x="${r1(x(i))}" y="${h - 5}" text-anchor="${i === 0 ? 'start' : i === 11 ? 'end' : 'middle'}" font-size="12" fill="${T.tinta3}">${t}</text>`; });
  return s + '</svg>';
}
export const leyendaTendencia = (T) => `<div class="ley"><span class="ley-i"><span style="width: 16px; border-top: 2.5px solid ${T.dato}; display: block"></span>Este año</span><span class="ley-i"><span style="width: 16px; border-top: 2px solid ${T.d[2]}; display: block"></span>Las mismas semanas de 2025</span></div>`;

// A day against the same weekday a year before: a percent, or in times when it is four times that day or more (a
// year-ago day with almost nothing rung up would read "1576%").
const contraAnio = (d) => { const x = d.v / d.anio; return x >= 4 ? `<span class="dl dl-s">${IC.sube(10)}×${Math.round(x)}</span>` : delta(d.v, d.anio); };
/** The days, as a table with its bar: every chart has its table. */
export const diasTabla = () => `<div class="desl"><table class="t" style="min-width: 660px">
  <thead><tr><th scope="col" style="width: 12%">${W.fila}</th><th scope="col" style="width: 11%">Clima</th><th scope="col" style="width: 31%">Venta neta</th><th scope="col" class="n" style="width: 12%">Monto</th><th scope="col" class="n" style="width: 13%">${MESES ? 'Contra un año antes' : `Contra ${ANIO_ANTES}`}</th><th scope="col" class="n" style="width: 12%">Comensales</th><th scope="col" class="n u" style="width: 9%">Cuentas</th></tr></thead>
  <tbody>
  ${FILAS.map((d) => `<tr><th scope="row"><div class="neg">${d.d} ${d.n}</div>${d.hoy ? `<div class="sm mut">${d.mes ? 'en curso' : 'hoy, en curso'}</div>` : ''}</th><td>${d.clima ? `<div class="clima">${IC[CLIMA[d.clima[0]]](16)}${d.clima[1]}°</div>` : ''}</td><td><div class="bt-t2"><span class="bt-b" style="width: ${(d.v / maxDia * 100).toFixed(1)}%"></span>${hay(d.anio) ? `<span class="bt-g" style="left: ${(d.anio / maxDia * 100).toFixed(1)}%"></span>` : ''}</div></td><td class="n"><div class="neg tab">${pesos(d.v)}</div></td><td class="n"><div class="tab">${hay(d.anio) ? contraAnio(d) : '<span class="mut">–</span>'}</div></td><td class="n"><div class="tab">${d.com == null ? `<span class="mut">${d.sinCom ? 'sin contar' : '–'}</span>` : d.com}</div></td><td class="n u"><div class="tab">${d.cuentas}</div>${d.mesas == null ? '' : `<div class="sm mut">${d.mesas} ${d.mesas === 1 ? 'mesa' : 'mesas'}</div>`}</td></tr>`).join('\n  ')}
  </tbody>
</table></div>`;
// why a month says "Comensales sin contar" (Eric, 24 Dec 2026: "don't just show none. Put an explanation"): from the switch
// to Parrot until the trusted date, Parrot put one guest per table, so those days carry no count; Parrot's checks also
// take in shop and tour tickets, so they run higher than Wansoft's
// a row's checks: tables and the other tickets where Parrot tells them apart, else just checks
const cuentasDe = (d) => (d.mesas == null ? `${d.cuentas} ${d.cuentas === 1 ? 'cuenta' : 'cuentas'}`
  : `${d.mesas} ${d.mesas === 1 ? 'mesa' : 'mesas'}, ${Math.max(0, d.cuentas - d.mesas)} ${d.cuentas - d.mesas === 1 ? 'ticket' : 'tickets'}`);
const largo = (f) => { const x = fecha(f); return `${x.d} de ${MES[x.m - 1]}`; };
const notaSinContar = () => { if (!MESES || !FILAS.some((d) => d.sinCom) || !V.comensalesDesde) return '';
  const hasta = new Date(Date.parse(`${V.comensalesDesde}T12:00:00Z`) - 864e5).toISOString().slice(0, 10);
  return `<p class="sm mut" style="margin: 12px 0 0; line-height: 1.45">Comensales sin contar: ${V.parrotDesde ? `del ${largo(V.parrotDesde)} al ${largo(hasta)}` : `hasta el ${largo(hasta)}`}, Parrot anotaba una persona por mesa, así que Pulso no suma los comensales de esos meses. Desde el ${largo(V.comensalesDesde)} se cuentan bien.${V.parrotDesde ? ' Mesas son las cuentas de “Comer aquí”; tickets, la tienda, los tours y lo demás para llevar. Wansoft no los separaba, por eso sus meses dicen solo cuentas.' : ''}</p>`; };
export const diasTel = () => `<div>${FILAS.map((d, i) => `<div class="dm"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="dm-1"><span class="dm-d">${d.d} ${d.n}${d.clima ? `<span class="clima sm">${IC[CLIMA[d.clima[0]]](15)}${d.clima[1]}°</span>` : ''}${d.hoy ? `<span class="sm mut" style="font-weight: 400">${d.mes ? 'en curso' : 'hoy, en curso'}</span>` : ''}</span><span class="fig dm-v">${pesos(d.v)}</span></div><div class="bt-t2"><span class="bt-b" style="width: ${(d.v / maxDia * 100).toFixed(1)}%"></span>${hay(d.anio) ? `<span class="bt-g" style="left: ${(d.anio / maxDia * 100).toFixed(1)}%"></span>` : ''}</div><div class="dm-2"><span style="flex: 1 1 auto; min-width: 0">${d.com == null ? (d.sinCom ? 'Comensales sin contar, ' : '') : `${d.com} ${d.com === 1 ? 'comensal' : 'comensales'}, `}${cuentasDe(d)}</span>${hay(d.anio) ? `<span style="flex: none; white-space: nowrap; margin-left: 12px">${contraAnio(d)} contra ${d.aa ?? ANIO_ANTES}</span>` : ''}</div></div>`).join('')}</div>`;
export const leyendaDias = (T) => `<div class="ley"><span class="ley-i"><span class="sw" style="background: ${T.dato}"></span>${MESES ? 'Cada mes' : W.Este}</span>${FILAS.some((d) => hay(d.anio)) ? `<span class="ley-i"><span style="width: 0; height: 12px; border-left: 2px solid ${T.tinta}; display: block; margin: 0 4px"></span>${MESES ? 'El mismo mes un año antes' : `El mismo ${W.fila.toLowerCase()} de ${ANIO_ANTES}`}</span>` : ''}</div>${notaSinContar() || (FILAS.some((d) => d.mesas != null) ? '<p class="sm mut" style="margin: 12px 0 0; line-height: 1.45">Mesas: cuentas de “Comer aquí”. Tickets: tienda, tours y lo demás para llevar.</p>' : '')}`;

/** From last week to this one: what each line added or took away. Bars start at zero; the two totals are words. */
export const puente = (T, { tel = false, detalle = false } = {}) => {
  const filas = V.lineas.filter((l) => l.v || l.antes).map((l) => ({ e: l.n, d: l.v - (l.antes || 0), de: l.antes || 0, a: l.v }));
  if (V.descuentos || V.descuentosAntes) filas.push({ e: `${(V.descuentos || 0) >= (V.descuentosAntes || 0) ? 'Más' : 'Menos'} descuentos y cortesías`, d: -((V.descuentos || 0) - (V.descuentosAntes || 0)), de: V.descuentosAntes || 0, a: V.descuentos || 0 });
  // What checks charged beyond their products (a service charge, an amount typed in), each period: bruto is the
  // checks' sales before discounts, the lines are the products'. Then whatever is still unexplained, if it is money.
  const sp = Math.round((V.bruto || 0) - V.lineas.reduce((s, l) => s + l.v, 0)), spA = V.brutoAntes == null ? null : Math.round(V.brutoAntes - V.lineas.reduce((s, l) => s + (l.antes || 0), 0));
  if (spA != null && Math.abs(sp - spA) >= 100) filas.push({ e: 'Cobros sin producto', d: sp - spA, de: spA, a: sp });
  const resto = Math.round(V.neto - V.antes - filas.reduce((s, f) => s + f.d, 0)); if (Math.abs(resto) >= 100) filas.push({ e: 'Otros cambios en las cuentas', d: resto, suelto: true });
  const max = Math.max(0, ...filas.map((f) => f.d)), neg = Math.max(0, ...filas.map((f) => -f.d)), ancho = max + neg || 1, cero = (neg / ancho) * 100;
  const barra = (f, cls) => { const w = (Math.abs(f.d) / ancho) * 100; return `<span class="${cls}"><span class="pu-0" style="left: ${cero.toFixed(1)}%"></span><span class="pu-b" style="left: ${(f.d >= 0 ? cero : cero - w).toFixed(1)}%; width: ${Math.max(1, w).toFixed(1)}%; ${f.d >= 0 ? `background: ${T.dato}` : `box-shadow: inset 0 0 0 1.5px ${T.tinta}`}"></span></span>`; };
  const val = (f) => `${f.d >= 0 ? '+' : '−'}${pesos(Math.abs(f.d))}`, con = (v) => (v < 0 ? `−${pesos(-v)}` : pesos(v));
  const total = (e, v, primero) => `<div class="pu-f pu-fuerte"${primero ? ' style="border-top: 0; padding-top: 0"' : ''}><span class="pu-e" style="flex: 1; width: auto">${e}</span><span class="pu-v tab" style="width: auto">${pesos(v)}</span></div>`;
  const fila = (f) => (tel
    ? `<div class="pu-m"><div class="pu-m1"><span>${f.e}</span><span class="neg tab">${val(f)}</span></div>${barra(f, 'pu-tm')}</div>`
    : `<div class="pu-f"><span class="pu-e">${f.e}${detalle && !f.suelto ? `<span class="sm mut" style="display: block">de ${con(f.de)} a ${con(f.a)}</span>` : ''}</span>${barra(f, 'pu-t')}<span class="pu-v tab">${val(f)}</span></div>`);
  return `<div role="img" aria-label="De ${W.antes}, ${pesos(V.antes)}, a ${W.esta}, ${pesos(V.neto)}: ${filas.map((f) => `${f.e} ${val(f)}`).join('; ')}">${total(W.Antes, V.antes, true)}${filas.map(fila).join('')}${total(W.Esta, V.neto)}</div>`;
};

const TINTA_L = (T) => [T.dato, T.tipo.visita, T.d[2], T.tinta2];
export const lineas = (T, { detalle = '' } = {}) => `<div class="ln-b" role="img" aria-label="${LINEAS.map((l) => `${l.n} ${Math.round(l.v / lineasTotal * 100)}%`).join(', ')}">${LINEAS.map((l) => `<span class="ln-s" style="width: ${(l.v / lineasTotal * 100).toFixed(1)}%; background: ${TINTA_L(T)[l.i]}"></span>`).join('')}</div>
  <div>${LINEAS.map((l, i) => `<div class="ln-g"${i ? '' : ' style="border-top: 0"'}><div class="ln-f"><span class="ln-n"><span class="sw" style="background: ${TINTA_L(T)[l.i]}; align-self: center"></span><span>${l.n}</span></span><span class="ln-v tab">${pesos(l.v)}</span><span class="ln-p tab">${Math.round(l.v / lineasTotal * 100)}%</span><span class="ln-d">${hay(l.antes) ? delta(l.v, l.antes) : ''}</span></div>${detalle === 'cats' ? `<p class="sm mut ln-x">${l.cats.slice(0, 3).map(([n, v], k) => `${k ? n.toLowerCase() : n} ${pesos(v)}`).join(', ')}</p>` : detalle === 'antes' && hay(l.antes) ? `<p class="sm mut ln-x">${W.LaAntes}, ${pesos(l.antes)}</p>` : ''}</div>`).join('')}</div>`;
export const vino = (n = 5) => `<div>${[...V.vinos].sort((a, b) => b.v - a.v).slice(0, n).map((x, i) => { const p = [x.mesa ? `${x.mesa} ${x.mesa === 1 ? 'botella' : 'botellas'} en mesa` : '', x.copas ? `${x.copas} ${x.copas === 1 ? 'copa' : 'copas'}` : '', x.llevar ? `${x.llevar} para llevar` : ''].filter(Boolean);
    return `<div class="rk"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="rk-1"><span class="rk-n">${esc(x.n)}</span><span class="rk-v tab">${pesos(x.v)}</span></div><div class="rk-2"><span>${p.join(', ')}</span></div></div>`; }).join('')}</div>`;
export const vinoDice = () => diceVino;
export const top = (n = 5, lista = PRODUCTOS) => `<div>${lista.slice(0, n).map(([nom, l, pz, v, d], i) => `<div class="rk"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="rk-1"><span class="rk-n">${esc(nom)}</span><span class="rk-v tab">${pesos(v)}</span></div><div class="rk-2"><span>${pz} ${pz === 1 ? 'pieza' : 'piezas'}, ${l.toLowerCase()}</span><span>${d == null ? '' : d === 0 ? 'igual' : `<span class="dl ${d > 0 ? 'dl-s' : 'dl-b'}">${d > 0 ? IC.sube(10) : IC.baja(10)}${d >= 300 ? `×${Math.round(1 + d / 100)}` : `${Math.abs(d)}%`}</span>`}</span></div></div>`).join('')}</div>`;

export const calor = (T, { tel = false } = {}) => `<div class="desl"><div class="hm" style="grid-template-columns: ${tel ? '46px' : '60px'} repeat(9, minmax(0, 1fr))${tel ? '' : ' 76px'}; min-width: ${tel ? 300 : 560}px" role="img" aria-label="Venta por día y hora.${horaFuerte ? ` La hora más fuerte: ${horaFuerte}, ${pesos(maxHora)}` : ''}">
  <span></span>${HORAS.map((h) => `<span class="hm-h tab">${h}</span>`).join('')}${tel ? '' : '<span class="hm-h" style="text-align: right">Día</span>'}
  ${V.dias.map((d) => `<span class="hm-d">${d.d} ${d.n}</span>${(d.horas || V.horas[d.n] || []).map((v) => { const p = v <= 0 ? 0 : Math.min(5, Math.ceil((v / maxHora) * 5)); return `<span class="hm-c${p ? '' : ' hm-0'}"${p ? ` style="background: ${T.s[p - 1]}"` : ''}></span>`; }).join('')}${tel ? '' : `<span class="hm-v tab">${pesos(d.v)}</span>`}`).join('\n  ')}
  <span class="hm-d">${tel ? 'Miles' : 'Por hora'}</span>${porHora.map((v) => `<span class="hm-p"><span class="hm-pb" style="height: ${Math.max(v ? 2 : 0, Math.round((v / maxPorHora) * 40))}px"></span><span class="hm-pv tab">${tel ? Math.round(v / 1000) : v ? mil(v) : '$0'}</span></span>`).join('')}${tel ? '' : '<span></span>'}
</div></div>
<div class="hm-l"><span>Menos</span>${T.s.map((c) => `<span class="hm-ls" style="background: ${c}"></span>`).join('')}<span>Más: ${mil(maxHora)} en una hora</span></div>`;

/** One day's sales hour by hour, as columns that grow to the height of their row (Eric, 16 Dec 2026: the day page had
 * a hole beside "Por qué cambió"; a day's hours fill it). The strongest hour in the darkest step. */
export const horasDia = (T) => { const xs = porHora, max = Math.max(1, ...xs), k = xs.indexOf(Math.max(...xs));
  return `<div role="img" aria-label="Venta por hora.${horaFuerte ? ` La hora más fuerte: ${horaFuerte}, ${pesos(maxPorHora)}` : ''}" style="flex: 1 1 auto; min-height: 240px; display: flex; flex-direction: column; gap: 6px">
  <div style="flex: 1 1 auto; display: flex; align-items: stretch; gap: 10px; border-bottom: 1px solid ${T.raya2}">${xs.map((v, i) => `<div style="flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 6px"><span class="sm tab${i === k && v ? ' neg' : ' mut'}" style="white-space: nowrap">${v ? (v < 1000 ? pesos(v) : mil(v)) : ''}</span><span style="width: 100%; max-width: 56px; height: ${((v / max) * 100).toFixed(1)}%; min-height: ${v ? 3 : 0}px; border-radius: 4px 4px 0 0; background: ${i === k ? T.s[4] : T.dato}"></span></div>`).join('')}</div>
  <div style="display: flex; gap: 10px">${HORAS.map((h) => `<span class="sm mut tab" style="flex: 1 1 0; text-align: center">${h}:00</span>`).join('')}</div>
</div>`; };

export const quien = (T) => { const vinieron = (V.conReserva || 0) + (V.sinReserva || 0), p = vinieron ? Math.round(V.conReserva / vinieron * 100) : 0, r = V.reservas, llegaban = r.atendidas[0] + r.faltaron[0], todas = llegaban + r.canceladas[0];
  return `${vinieron ? `<div class="sg" role="img" aria-label="${p}% llegó con reservación y ${100 - p}% sin reservación"><span class="ln-s" style="width: ${p}%; background: ${T.dato}"></span><span class="ln-s" style="width: ${100 - p}%; background: ${T.d[1]}"></span></div>
  <div class="ley"><span class="ley-i"><span class="sw" style="background: ${T.dato}"></span>Con reservación, ${V.conReserva} (${p}%)</span><span class="ley-i"><span class="sw" style="background: ${T.d[1]}"></span>Sin reservación, ${V.sinReserva} (${100 - p}%)</span></div>
  ${QUIENES === 'personas' ? '<p class="sm mut">Comensales y visitantes de tours, como los cuenta Reservas.</p>\n  ' : ''}` : ''}<div class="tri"><div class="tri-c"><span class="fig tri-v">${r.atendidas[0]}</span><span class="sm mut">${r.atendidas[0] === 1 ? 'reservación atendida' : 'reservaciones atendidas'}</span></div><div class="tri-c"><span class="fig tri-v">${r.faltaron[0]}</span><span class="sm mut">${r.faltaron[0] === 1 ? 'no llegó' : 'no llegaron'}${llegaban ? `, ${Math.round(r.faltaron[0] / llegaban * 100)}%` : ''}</span></div><div class="tri-c"><span class="fig tri-v">${r.canceladas[0]}</span><span class="sm mut">${r.canceladas[0] === 1 ? 'canceló' : 'cancelaron'}${todas ? `, ${Math.round(r.canceladas[0] / todas * 100)}%` : ''}</span></div></div>`; };

// What each part of the sheet says in a sentence: rules on the period's figures (v-dice.mjs).
export const DICE = { dias: diceDias, puente: dicePuente, hora: diceHora, quien: diceQuien, lineas: diceLineas };
export const DEFS = 'Venta neta: cuentas cerradas en Parrot, sin IVA y después de descuentos. Comensales: personas en cuentas “Comer aquí”. Las visitas prepagadas en línea cuentan el día de la visita, una sola vez: lo que se volvió a cobrar en Parrot no se suma otra vez.';

/** The full product list (desktop): what sold, how much of the week it was, how it moved. */
// The products in the order asked for (V.orden: by what they sold, or 'piezas'), and how many the table shows: its
// first fourteen, or all the data brings (V.todos).
export const ORDENADOS = V.orden === 'piezas' ? [...PRODUCTOS].sort((a, b) => b[2] - a[2] || b[3] - a[3]) : PRODUCTOS;
export const PRODUCTOS_VISTOS = (n = 14) => (V.todos ? ORDENADOS.length : Math.min(n, ORDENADOS.length));
const CON_CAMBIO = PRODUCTOS.some((p) => p[4] != null);
/** "14 de 47 productos vendidos esta semana. Cambio contra la semana anterior." The sample lists sixteen of its 47.
 *  Where no product can be compared (a week in course, or no week before with Parrot) the table has no Cambio column. */
const PRODUCTOS_TOTAL = V.productosTotal || PRODUCTOS.length + 31;
export const notaProductos = (n = 14) => productosNota(PRODUCTOS_VISTOS(n), PRODUCTOS_TOTAL, CON_CAMBIO);
/** The way to the whole list: "Ver los 139 productos", or "Ver los 80 que más vendieron" when the data stops short. */
export const verTodos = PRODUCTOS.length >= PRODUCTOS_TOTAL ? `Ver los ${PRODUCTOS.length} productos` : `Ver los ${PRODUCTOS.length} que más vendieron`;
export const tablaProductos = (T, n = 14) => `<div class="desl"><table class="t" style="min-width: 720px">
  <thead><tr><th scope="col" style="width: 5%">#</th><th scope="col" style="width: ${CON_CAMBIO ? 35 : 45}%">Producto</th><th scope="col" class="n" style="width: 9%">Piezas</th><th scope="col" class="n" style="width: 12%">Precio medio</th><th scope="col" class="n" style="width: 13%">Venta</th><th scope="col" style="width: 16%">Parte de la venta</th>${CON_CAMBIO ? '<th scope="col" class="n u" style="width: 10%">Cambio</th>' : ''}</tr></thead>
  <tbody>
  ${ORDENADOS.slice(0, PRODUCTOS_VISTOS(n)).map(([nom, l, pz, v, d], i) => `<tr><td><div class="mut tab">${i + 1}</div></td><th scope="row"><div class="neg">${esc(nom)}</div><div class="sm mut">${l}</div></th><td class="n"><div class="tab">${pz}</div></td><td class="n"><div class="tab">${pz ? pesos(v / pz) : '<span class="mut">–</span>'}</div></td><td class="n"><div class="neg tab">${pesos(v)}</div></td><td><div style="display: flex; align-items: center; gap: 8px"><span style="flex: 1; height: 8px"><span style="display: block; height: 8px; border-radius: 0 3px 3px 0; background: ${T.dato}; width: ${(v / PRODUCTOS[0][3] * 100).toFixed(1)}%"></span></span><span class="sm sec tab" style="width: 38px; text-align: right">${(v / lineasTotal * 100).toFixed(1)}%</span></div></td>${CON_CAMBIO ? `<td class="n u"><div>${d == null ? '<span class="mut">–</span>' : d === 0 ? '<span class="mut">igual</span>' : `<span class="dl ${d > 0 ? 'dl-s' : 'dl-b'}">${d > 0 ? IC.sube(10) : IC.baja(10)}${d >= 300 ? `×${Math.round(1 + d / 100)}` : `${Math.abs(d)}%`}</span>`}</div></td>` : ''}</tr>`).join('\n  ')}
  </tbody>
</table></div>`;
// The wine labels the table shows: all of them, or the first eight where the data says its lists go on (V.masProductos)
// and not every one was asked for (V.todosVinos).
const VINOS = [...V.vinos].sort((a, b) => b.v - a.v);
export const VINOS_VISTOS = (n = 8) => (V.masProductos && !V.todosVinos ? Math.min(n, VINOS.length) : VINOS.length), VINOS_TODOS = VINOS.length;
/** Under the wine by label, where the data says its lists go on: [what is on screen, the way to the rest or back].
 *  ["8 de 31 etiquetas.", "#vinos", "Ver las 31"], or with all of them shown ["", "#menosvinos", "Ver solo las primeras 8"]. */
export const masVinos = (n = 8) => (!V.masProductos || VINOS.length <= n ? null : V.todosVinos ? ['', '#menosvinos', `Ver solo las primeras ${n}`] : [`${n} de ${VINOS.length} etiquetas.`, '#vinos', `Ver las ${VINOS.length}`]);
export const tablaVino = () => `<div class="desl"><table class="t" style="min-width: 330px">
  <thead><tr><th scope="col" style="width: 40%">Etiqueta</th><th scope="col" class="n" style="width: 14%">Mesa</th><th scope="col" class="n" style="width: 12%">Copas</th><th scope="col" class="n" style="width: 14%">Llevar</th><th scope="col" class="n u" style="width: 20%">Venta</th></tr></thead>
  <tbody>
  ${VINOS.slice(0, VINOS_VISTOS()).map((x) => `<tr><th scope="row"><div class="neg">${esc(x.n)}</div></th><td class="n"><div class="tab">${x.mesa || '<span class="mut">–</span>'}</div></td><td class="n"><div class="tab">${x.copas || '<span class="mut">–</span>'}</div></td><td class="n"><div class="tab">${x.llevar || '<span class="mut">–</span>'}</div></td><td class="n u"><div class="neg tab">${pesos(x.v)}</div></td></tr>`).join('\n  ')}
  </tbody>
</table></div>`;
/** The products that rose and fell the most, in percent, among the thirty that weigh the most (by what they sold this
 *  period or the one before): a product that went from one piece to three does not lead the list. */
export const suben = (n = 4) => { const antes = (p) => (p[4] > -100 ? p[3] / (1 + p[4] / 100) : p[3]);
  const xs = PRODUCTOS.filter((p) => p[4] != null && p[4] !== 0).map((p) => [p, Math.max(p[3], antes(p))]).sort((a, b) => b[1] - a[1]).slice(0, 30).map((x) => x[0]).sort((a, b) => b[4] - a[4]);
  return [xs.filter((p) => p[4] > 0).slice(0, n), xs.filter((p) => p[4] < 0).slice(-3).reverse()]; };

// ---------- Payments and the small graphics of the drill-down rows ----------
const pagoTotal = V.pagos.reduce((s, x) => s + x[1], 0);
// Whole percentages that add up to 100 (largest remainder).
const cien = (vs) => { const t = vs.reduce((x, y) => x + y, 0), ex = vs.map((v) => (v / t) * 100), ps = ex.map(Math.floor); let falta = 100 - ps.reduce((x, y) => x + y, 0);
  for (const i of ex.map((e, k) => [e - Math.floor(e), k]).sort((x, y) => y[0] - x[0]).map((x) => x[1])) { if (falta-- <= 0) break; ps[i]++; } return ps; };
const pagosOrden = [...V.pagos].sort((a, b) => b[1] - a[1]), pagosPc = cien(pagosOrden.map((x) => x[1]));
export const PAGOS = pagosOrden.map(([n, v, c], i) => ({ n, v, c, p: pagosPc[i] }));
export const pagos = (T) => `<div class="ln-b" role="img" aria-label="${PAGOS.map((x) => `${x.n} ${x.p}%`).join(', ')}">${PAGOS.map((x, i) => `<span class="ln-s" style="width: ${x.p}%; background: ${[T.s[4], T.s[3], T.s[2], T.s[1]][i] || T.s[0]}"></span>`).join('')}</div>
  <div>${PAGOS.map((x, i) => `<div class="ln-g"${i ? '' : ' style="border-top: 0"'}><div class="ln-f"><span class="ln-n"><span class="sw" style="background: ${[T.s[4], T.s[3], T.s[2], T.s[1]][i] || T.s[0]}; align-self: center"></span><span>${x.n}</span></span><span class="ln-v tab">${pesos(x.v)}</span><span class="ln-p tab">${x.p}%</span></div></div>`).join('')}</div>`;
export const miniLineas = (T) => `<span class="ln-b">${LINEAS.map((l) => `<span class="ln-s" style="width: ${(l.v / lineasTotal * 100).toFixed(1)}%; background: ${TINTA_L(T)[l.i]}"></span>`).join('')}</span>`;
export const miniHoras = (T) => `<span style="display: flex; align-items: flex-end; gap: 3px; height: 30px">${porHora.map((v) => `<span style="flex: 1; height: ${Math.max(2, Math.round((v / (maxPorHora || 1)) * 30))}px; border-radius: 2px 2px 0 0; background: ${v / (maxPorHora || 1) > 0.7 ? T.s[4] : T.s[2]}; display: block"></span>`).join('')}</span>`;
export const miniQuien = (T) => { const vinieron = (V.conReserva || 0) + (V.sinReserva || 0), p = vinieron ? Math.round(V.conReserva / vinieron * 100) : 0; return `<span class="ln-b"><span class="ln-s" style="width: ${p}%; background: ${T.dato}"></span><span class="ln-s" style="width: ${100 - p}%; background: ${T.d[1]}"></span></span>`; };
export const miniPagos = (T) => `<span class="ln-b">${PAGOS.map((x, i) => `<span class="ln-s" style="width: ${x.p}%; background: ${[T.s[4], T.s[3], T.s[2], T.s[1]][i] || T.s[0]}"></span>`).join('')}</span>`;
export const LINEAS_P = LINEAS.map((l) => ({ n: l.n, p: Math.round(l.v / lineasTotal * 100) }));
// Categories across the three lines, biggest first.
export const CATS = LINEAS.flatMap((l) => l.cats.map(([n, v]) => ({ n, v, linea: l.n, i: l.i }))).sort((a, b) => b.v - a.v);
export const categorias = (T, n = 9) => `<div>${CATS.slice(0, n).map((c, i) => `<div class="pu-f"${i ? '' : ' style="border-top: 0"'}><span class="pu-e" style="width: 38%; color: ${T.tinta}">${c.n}</span><span class="pu-t"><span class="pu-b" style="left: 0; width: ${(c.v / CATS[0].v * 100).toFixed(1)}%; border-radius: 0 3px 3px 0; background: ${TINTA_L(T)[c.i]}"></span></span><span class="pu-v tab">${pesos(c.v)}</span></div>`).join('')}</div>`;
export const leyendaLineas = (T) => `<div class="ley">${LINEAS.map((l) => `<span class="ley-i"><span class="sw" style="background: ${TINTA_L(T)[l.i]}"></span>${l.n}</span>`).join('')}</div>`;

/** The guests who spent the most in the period (managers only). */
export const mejores = (n = 3) => `<div>${V.clientes.slice(0, n).map(([nom, vis, v, ult], i) => `<div class="rk"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="rk-1"><span class="rk-n">${esc(nom)}</span><span class="rk-v tab">${pesos(v)}</span></div><div class="rk-2"><span>${vis} ${vis === 1 ? 'visita' : 'visitas'}${ult ? (V.clientesDias && vis === 1 ? `, el ${ult}` : `, la ${V.clientesDias ? 'última' : 'anterior'} el ${ult}`) : ''}</span></div></div>`).join('')}</div>`;
