// Ventas, final version: the parts both the phone and the desktop use. The made-up week of 7 to 13 December.
// An analytical screen: the answer first (net sales against last week and last year), then why, then the mix.
// Magnitudes in one ink ramp; green and red only on a change that is plainly good or bad.
import { IC, esc, num, pesos, delta } from './base.mjs';
import { V } from '../src/datos.mjs';
export { V };

const pc = (a, b) => Math.round(((a - b) / b) * 100);
export const mil = (n) => `$${Math.round(n / 1000)} mil`;
const CLIMA = { sol: 'sol', nube: 'nube', solnube: 'solnube' };
const HORAS = [10, 11, 12, 13, 14, 15, 16, 17, 18];
const porHora = HORAS.map((_, i) => V.dias.reduce((s, d) => s + V.horas[d.n][i], 0));
const maxHora = Math.max(...V.dias.flatMap((d) => V.horas[d.n])), maxPorHora = Math.max(...porHora), maxDia = Math.max(...V.dias.flatMap((d) => [d.v, d.anio]));
const vinoTotal = V.vinos.reduce((s, x) => s + x.v, 0);
const LINEAS = V.lineas.filter((l) => l.v);
// More products than v1 listed, consistent with the wine board (bottles to go, glasses).
export const PRODUCTOS = [...V.productos,
  ['Botella Tempranillo GR para llevar', 'Tienda', 12, 7210, 20], ['Botella Mosaico Blanco para llevar', 'Tienda', 14, 6360, 40], ['Botella Umbral para llevar', 'Tienda', 11, 4997, 57],
  ['Pizza margarita', 'Restaurante', 22, 4180, -4], ['Pastel de chocolate', 'Restaurante', 31, 3410, 11], ['Botella Rosado para llevar', 'Tienda', 8, 3103, 0],
].sort((a, b) => b[3] - a[3]);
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
  ['Comensales', num(V.comensales), `${delta(V.comensales, V.comensalesAntes)} contra ${V.comensalesAntes}`],
  ['Gasto por comensal', pesos(V.ticket), `${delta(V.ticket, V.ticketAntes)} contra ${pesos(V.ticketAntes)}`],
  ['Cuentas', num(V.cuentas), `${pesos(V.ticketCuenta)} por cuenta`],
  ['Vino', pesos(vinoTotal), `${Math.round(vinoTotal / V.bruto * 100)}% de la venta`],
  ['Propinas', pesos(V.propinas), `${(V.propinas / V.neto * 100).toFixed(1)}% de la venta, aparte`],
  ['Descuentos y cortesías', pesos(V.descuentos), `${(V.descuentos / V.bruto * 100).toFixed(1)}% de la venta`],
];
export const kpis = () => `<section class="kp" aria-label="Indicadores de la semana">${KPIS().map(([e, v, s], i) => `<div class="kp-c${i ? '' : ' kp-c0'}"><span class="sm mut">${e}</span><span class="fig kp-v">${v}</span><span class="sm mut">${s}</span></div>`).join('')}</section>`;
export const kpisTel = () => `<section aria-label="Indicadores de la semana">${KPIS().map(([e, v, s], i) => `<div class="kf"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div><div class="neg">${e}</div><div class="sm mut">${s}</div></div><div class="fig kf-v">${v}</div></div>`).join('')}</section>`;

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

/** The days, as a table with its bar: every chart has its table. */
export const diasTabla = () => `<div class="desl"><table class="t" style="min-width: 660px">
  <thead><tr><th scope="col" style="width: 12%">Día</th><th scope="col" style="width: 11%">Clima</th><th scope="col" style="width: 31%">Venta neta</th><th scope="col" class="n" style="width: 12%">Monto</th><th scope="col" class="n" style="width: 13%">Contra 2025</th><th scope="col" class="n" style="width: 12%">Comensales</th><th scope="col" class="n u" style="width: 9%">Cuentas</th></tr></thead>
  <tbody>
  ${V.dias.map((d) => `<tr><th scope="row"><div class="neg">${d.d} ${d.n}</div></th><td><div class="clima">${IC[CLIMA[d.clima[0]]](16)}${d.clima[1]}°</div></td><td><div class="bt-t2"><span class="bt-b" style="width: ${(d.v / maxDia * 100).toFixed(1)}%"></span><span class="bt-g" style="left: ${(d.anio / maxDia * 100).toFixed(1)}%"></span></div></td><td class="n"><div class="neg tab">${pesos(d.v)}</div></td><td class="n"><div class="tab">${delta(d.v, d.anio)}</div></td><td class="n"><div class="tab">${d.com}</div></td><td class="n u"><div class="tab">${d.cuentas}</div></td></tr>`).join('\n  ')}
  </tbody>
</table></div>`;
export const diasTel = () => `<div>${V.dias.map((d, i) => `<div class="dm"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="dm-1"><span class="dm-d">${d.d} ${d.n}<span class="clima sm">${IC[CLIMA[d.clima[0]]](15)}${d.clima[1]}°</span></span><span class="fig dm-v">${pesos(d.v)}</span></div><div class="bt-t2"><span class="bt-b" style="width: ${(d.v / maxDia * 100).toFixed(1)}%"></span><span class="bt-g" style="left: ${(d.anio / maxDia * 100).toFixed(1)}%"></span></div><div class="dm-2"><span>${d.com} comensales, ${d.cuentas} cuentas</span><span>${delta(d.v, d.anio)} contra 2025</span></div></div>`).join('')}</div>`;
export const leyendaDias = (T) => `<div class="ley"><span class="ley-i"><span class="sw" style="background: ${T.dato}"></span>Esta semana</span><span class="ley-i"><span style="width: 0; height: 12px; border-left: 2px solid ${T.tinta}; display: block; margin: 0 4px"></span>El mismo día de 2025</span></div>`;

/** From last week to this one: what each line added or took away. Bars start at zero; the two totals are words. */
export const puente = (T, { tel = false, detalle = false } = {}) => {
  const filas = LINEAS.map((l) => ({ e: l.n, d: l.v - l.antes, de: l.antes, a: l.v }));
  filas.push({ e: 'Más descuentos y cortesías', d: -(V.descuentos - V.descuentosAntes), de: V.descuentosAntes, a: V.descuentos });
  const max = Math.max(...filas.map((f) => f.d)), neg = Math.max(0, ...filas.map((f) => -f.d)), cero = (neg / (max + neg)) * 100;
  const barra = (f, cls) => { const w = (Math.abs(f.d) / (max + neg)) * 100; return `<span class="${cls}"><span class="pu-0" style="left: ${cero.toFixed(1)}%"></span><span class="pu-b" style="left: ${(f.d >= 0 ? cero : cero - w).toFixed(1)}%; width: ${Math.max(1, w).toFixed(1)}%; ${f.d >= 0 ? `background: ${T.dato}` : `box-shadow: inset 0 0 0 1.5px ${T.tinta}`}"></span></span>`; };
  const val = (f) => `${f.d >= 0 ? '+' : '−'}${pesos(Math.abs(f.d))}`;
  const total = (e, v, primero) => `<div class="pu-f pu-fuerte"${primero ? ' style="border-top: 0; padding-top: 0"' : ''}><span class="pu-e" style="flex: 1; width: auto">${e}</span><span class="pu-v tab" style="width: auto">${pesos(v)}</span></div>`;
  const fila = (f) => (tel
    ? `<div class="pu-m"><div class="pu-m1"><span>${f.e}</span><span class="neg tab">${val(f)}</span></div>${barra(f, 'pu-tm')}</div>`
    : `<div class="pu-f"><span class="pu-e">${f.e}${detalle ? `<span class="sm mut" style="display: block">de ${pesos(f.de)} a ${pesos(f.a)}</span>` : ''}</span>${barra(f, 'pu-t')}<span class="pu-v tab">${val(f)}</span></div>`);
  return `<div role="img" aria-label="De la semana anterior, ${pesos(V.antes)}, a esta, ${pesos(V.neto)}: ${filas.map((f) => `${f.e} ${val(f)}`).join('; ')}">${total('Semana anterior', V.antes, true)}${filas.map(fila).join('')}${total('Esta semana', V.neto)}</div>`;
};

const TINTA_L = (T) => [T.dato, T.tipo.visita, T.d[2]];
export const lineas = (T, { detalle = '' } = {}) => `<div class="ln-b" role="img" aria-label="${LINEAS.map((l) => `${l.n} ${Math.round(l.v / V.bruto * 100)}%`).join(', ')}">${LINEAS.map((l, i) => `<span class="ln-s" style="width: ${(l.v / V.bruto * 100).toFixed(1)}%; background: ${TINTA_L(T)[i]}"></span>`).join('')}</div>
  <div>${LINEAS.map((l, i) => `<div class="ln-g"${i ? '' : ' style="border-top: 0"'}><div class="ln-f"><span class="ln-n"><span class="sw" style="background: ${TINTA_L(T)[i]}; align-self: center"></span><span>${l.n}</span></span><span class="ln-v tab">${pesos(l.v)}</span><span class="ln-p tab">${Math.round(l.v / V.bruto * 100)}%</span><span class="ln-d">${delta(l.v, l.antes)}</span></div>${detalle === 'cats' ? `<p class="sm mut ln-x">${l.cats.slice(0, 3).map(([n, v], k) => `${k ? n.toLowerCase() : n} ${pesos(v)}`).join(', ')}</p>` : detalle === 'antes' ? `<p class="sm mut ln-x">La semana anterior, ${pesos(l.antes)}</p>` : ''}</div>`).join('')}</div>`;
export const vino = () => `<div>${[...V.vinos].sort((a, b) => b.v - a.v).map((x, i) => { const p = [x.mesa ? `${x.mesa} botellas en mesa` : '', x.copas ? `${x.copas} copas` : '', x.llevar ? `${x.llevar} para llevar` : ''].filter(Boolean);
    return `<div class="rk"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="rk-1"><span class="rk-n">${x.n}</span><span class="rk-v tab">${pesos(x.v)}</span></div><div class="rk-2"><span>${p.join(', ')}</span></div></div>`; }).join('')}</div>`;
export const vinoDice = () => `${pesos(vinoTotal)} en vino: el ${Math.round(vinoTotal / V.bruto * 100)}% de la venta. Dos etiquetas hacen el 85%.`;
export const top = (n = 5) => `<div>${PRODUCTOS.slice(0, n).map(([nom, l, pz, v, d], i) => `<div class="rk"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="rk-1"><span class="rk-n">${esc(nom)}</span><span class="rk-v tab">${pesos(v)}</span></div><div class="rk-2"><span>${pz} piezas, ${l.toLowerCase()}</span><span>${d === 0 ? 'igual' : `<span class="dl ${d > 0 ? 'dl-s' : 'dl-b'}">${d > 0 ? IC.sube(10) : IC.baja(10)}${Math.abs(d)}%</span>`}</span></div></div>`).join('')}</div>`;

export const calor = (T, { tel = false } = {}) => `<div class="desl"><div class="hm" style="grid-template-columns: ${tel ? '46px' : '60px'} repeat(9, minmax(0, 1fr))${tel ? '' : ' 76px'}; min-width: ${tel ? 300 : 560}px" role="img" aria-label="Venta por día y hora. La hora más fuerte: domingo a las 13:00, ${pesos(maxHora)}">
  <span></span>${HORAS.map((h) => `<span class="hm-h tab">${h}</span>`).join('')}${tel ? '' : '<span class="hm-h" style="text-align: right">Día</span>'}
  ${V.dias.map((d) => `<span class="hm-d">${d.d} ${d.n}</span>${V.horas[d.n].map((v) => { const p = v <= 0 ? 0 : Math.min(5, Math.ceil((v / maxHora) * 5)); return `<span class="hm-c${p ? '' : ' hm-0'}"${p ? ` style="background: ${T.s[p - 1]}"` : ''}></span>`; }).join('')}${tel ? '' : `<span class="hm-v tab">${pesos(d.v)}</span>`}`).join('\n  ')}
  <span class="hm-d">${tel ? 'Miles' : 'Por hora'}</span>${porHora.map((v) => `<span class="hm-p"><span class="hm-pb" style="height: ${Math.max(v ? 2 : 0, Math.round((v / maxPorHora) * 40))}px"></span><span class="hm-pv tab">${tel ? Math.round(v / 1000) : v ? mil(v) : '$0'}</span></span>`).join('')}${tel ? '' : '<span></span>'}
</div></div>
<div class="hm-l"><span>Menos</span>${T.s.map((c) => `<span class="hm-ls" style="background: ${c}"></span>`).join('')}<span>Más: ${mil(maxHora)} en una hora</span></div>`;

export const quien = (T) => { const p = Math.round(V.conReserva / V.comensales * 100), r = V.reservas, llegaban = r.atendidas[0] + r.faltaron[0], todas = llegaban + r.canceladas[0];
  return `<div class="sg" role="img" aria-label="${p}% llegó con reservación y ${100 - p}% sin reservación"><span class="ln-s" style="width: ${p}%; background: ${T.dato}"></span><span class="ln-s" style="width: ${100 - p}%; background: ${T.d[1]}"></span></div>
  <div class="ley"><span class="ley-i"><span class="sw" style="background: ${T.dato}"></span>Con reservación, ${V.conReserva} (${p}%)</span><span class="ley-i"><span class="sw" style="background: ${T.d[1]}"></span>Sin reservación, ${V.sinReserva} (${100 - p}%)</span></div>
  <div class="tri"><div class="tri-c"><span class="fig tri-v">${r.atendidas[0]}</span><span class="sm mut">reservaciones atendidas</span></div><div class="tri-c"><span class="fig tri-v">${r.faltaron[0]}</span><span class="sm mut">no llegaron, ${Math.round(r.faltaron[0] / llegaban * 100)}%</span></div><div class="tri-c"><span class="fig tri-v">${r.canceladas[0]}</span><span class="sm mut">cancelaron, ${Math.round(r.canceladas[0] / todas * 100)}%</span></div></div>`; };

export const DICE = {
  dias: 'Sábado y domingo hicieron el 61% de la semana. El domingo fue el mejor día: 26% arriba del mismo domingo de 2025.',
  puente: `Subió ${pesos(V.neto - V.antes)}. El restaurante puso más de la mitad.`,
  hora: 'De 13:00 a 16:00 entra el 61% de la venta. Las 11:00 dejaron $8,403 en toda la semana.',
  quien: 'Dos de cada tres comensales llegaron sin reservación.',
};
export const DEFS = 'Venta neta: cuentas cerradas en Parrot, sin IVA y después de descuentos. Comensales: personas en cuentas “Comer aquí”. Las visitas prepagadas en línea se registran en Parrot al llegar, así que no se suman aparte.';

/** The full product list (desktop): what sold, how much of the week it was, how it moved. */
export const tablaProductos = (T, n = 14) => `<div class="desl"><table class="t" style="min-width: 720px">
  <thead><tr><th scope="col" style="width: 5%">#</th><th scope="col" style="width: 35%">Producto</th><th scope="col" class="n" style="width: 9%">Piezas</th><th scope="col" class="n" style="width: 12%">Precio medio</th><th scope="col" class="n" style="width: 13%">Venta</th><th scope="col" style="width: 16%">Parte de la venta</th><th scope="col" class="n u" style="width: 10%">Cambio</th></tr></thead>
  <tbody>
  ${PRODUCTOS.slice(0, n).map(([nom, l, pz, v, d], i) => `<tr><td><div class="mut tab">${i + 1}</div></td><th scope="row"><div class="neg">${esc(nom)}</div><div class="sm mut">${l}</div></th><td class="n"><div class="tab">${pz}</div></td><td class="n"><div class="tab">${pesos(v / pz)}</div></td><td class="n"><div class="neg tab">${pesos(v)}</div></td><td><div style="display: flex; align-items: center; gap: 8px"><span style="flex: 1; height: 8px"><span style="display: block; height: 8px; border-radius: 0 3px 3px 0; background: ${T.dato}; width: ${(v / PRODUCTOS[0][3] * 100).toFixed(1)}%"></span></span><span class="sm sec tab" style="width: 38px; text-align: right">${(v / V.bruto * 100).toFixed(1)}%</span></div></td><td class="n u"><div>${d === 0 ? '<span class="mut">igual</span>' : `<span class="dl ${d > 0 ? 'dl-s' : 'dl-b'}">${d > 0 ? IC.sube(10) : IC.baja(10)}${Math.abs(d)}%</span>`}</div></td></tr>`).join('\n  ')}
  </tbody>
</table></div>`;
export const tablaVino = () => `<div class="desl"><table class="t" style="min-width: 330px">
  <thead><tr><th scope="col" style="width: 40%">Etiqueta</th><th scope="col" class="n" style="width: 14%">Mesa</th><th scope="col" class="n" style="width: 12%">Copas</th><th scope="col" class="n" style="width: 14%">Llevar</th><th scope="col" class="n u" style="width: 20%">Venta</th></tr></thead>
  <tbody>
  ${[...V.vinos].sort((a, b) => b.v - a.v).map((x) => `<tr><th scope="row"><div class="neg">${x.n}</div></th><td class="n"><div class="tab">${x.mesa || '<span class="mut">–</span>'}</div></td><td class="n"><div class="tab">${x.copas || '<span class="mut">–</span>'}</div></td><td class="n"><div class="tab">${x.llevar || '<span class="mut">–</span>'}</div></td><td class="n u"><div class="neg tab">${pesos(x.v)}</div></td></tr>`).join('\n  ')}
  </tbody>
</table></div>`;
export const suben = (n = 4) => { const xs = [...PRODUCTOS].filter((p) => p[4] !== 0).sort((a, b) => b[4] - a[4]); return [xs.slice(0, n), xs.slice(-3).reverse()]; };

// ---------- Payments and the small graphics of the drill-down rows ----------
const pagoTotal = V.pagos.reduce((s, x) => s + x[1], 0);
// Whole percentages that add up to 100 (largest remainder).
const cien = (vs) => { const t = vs.reduce((x, y) => x + y, 0), ex = vs.map((v) => (v / t) * 100), ps = ex.map(Math.floor); let falta = 100 - ps.reduce((x, y) => x + y, 0);
  for (const i of ex.map((e, k) => [e - Math.floor(e), k]).sort((x, y) => y[0] - x[0]).map((x) => x[1])) { if (falta-- <= 0) break; ps[i]++; } return ps; };
const pagosOrden = [...V.pagos].sort((a, b) => b[1] - a[1]), pagosPc = cien(pagosOrden.map((x) => x[1]));
export const PAGOS = pagosOrden.map(([n, v, c], i) => ({ n, v, c, p: pagosPc[i] }));
export const pagos = (T) => `<div class="ln-b" role="img" aria-label="${PAGOS.map((x) => `${x.n} ${x.p}%`).join(', ')}">${PAGOS.map((x, i) => `<span class="ln-s" style="width: ${x.p}%; background: ${[T.s[4], T.s[3], T.s[2], T.s[1]][i]}"></span>`).join('')}</div>
  <div>${PAGOS.map((x, i) => `<div class="ln-g"${i ? '' : ' style="border-top: 0"'}><div class="ln-f"><span class="ln-n"><span class="sw" style="background: ${[T.s[4], T.s[3], T.s[2], T.s[1]][i]}; align-self: center"></span><span>${x.n}</span></span><span class="ln-v tab">${pesos(x.v)}</span><span class="ln-p tab">${x.p}%</span></div></div>`).join('')}</div>`;
export const miniLineas = (T) => `<span class="ln-b">${LINEAS.map((l, i) => `<span class="ln-s" style="width: ${(l.v / V.bruto * 100).toFixed(1)}%; background: ${TINTA_L(T)[i]}"></span>`).join('')}</span>`;
export const miniHoras = (T) => `<span style="display: flex; align-items: flex-end; gap: 3px; height: 30px">${porHora.map((v) => `<span style="flex: 1; height: ${Math.max(2, Math.round((v / maxPorHora) * 30))}px; border-radius: 2px 2px 0 0; background: ${v / maxPorHora > 0.7 ? T.s[4] : T.s[2]}; display: block"></span>`).join('')}</span>`;
export const miniQuien = (T) => { const p = Math.round(V.conReserva / V.comensales * 100); return `<span class="ln-b"><span class="ln-s" style="width: ${p}%; background: ${T.dato}"></span><span class="ln-s" style="width: ${100 - p}%; background: ${T.d[1]}"></span></span>`; };
export const miniPagos = (T) => `<span class="ln-b">${PAGOS.map((x, i) => `<span class="ln-s" style="width: ${x.p}%; background: ${[T.s[4], T.s[3], T.s[2], T.s[1]][i]}"></span>`).join('')}</span>`;
export const LINEAS_P = LINEAS.map((l) => ({ n: l.n, p: Math.round(l.v / V.bruto * 100) }));
// Categories across the three lines, biggest first.
export const CATS = LINEAS.flatMap((l, i) => l.cats.map(([n, v]) => ({ n, v, linea: l.n, i }))).sort((a, b) => b.v - a.v);
export const categorias = (T, n = 9) => `<div>${CATS.slice(0, n).map((c, i) => `<div class="pu-f"${i ? '' : ' style="border-top: 0"'}><span class="pu-e" style="width: 38%; color: ${T.tinta}">${c.n}</span><span class="pu-t"><span class="pu-b" style="left: 0; width: ${(c.v / CATS[0].v * 100).toFixed(1)}%; border-radius: 0 3px 3px 0; background: ${TINTA_L(T)[c.i]}"></span></span><span class="pu-v tab">${pesos(c.v)}</span></div>`).join('')}</div>`;
export const leyendaLineas = (T) => `<div class="ley">${LINEAS.map((l, i) => `<span class="ley-i"><span class="sw" style="background: ${TINTA_L(T)[i]}"></span>${l.n}</span>`).join('')}</div>`;

/** The guests who spent the most in the period (managers only). */
export const mejores = (n = 3) => `<div>${V.clientes.slice(0, n).map(([nom, vis, v, ult], i) => `<div class="rk"${i ? '' : ' style="border-top: 0; padding-top: 0"'}><div class="rk-1"><span class="rk-n">${esc(nom)}</span><span class="rk-v tab">${pesos(v)}</span></div><div class="rk-2"><span>${vis} ${vis === 1 ? 'visita' : 'visitas'}, la anterior el ${ult}</span></div></div>`).join('')}</div>`;
