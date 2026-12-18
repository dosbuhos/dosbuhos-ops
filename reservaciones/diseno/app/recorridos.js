// Recorridos y catas, in Ventas (Eric, 18 Dec 2026: "build it so that my tour and tasting information is accurate";
// "be able to see that independently"; "I just want to be able to see our numbers and see if we're doing well or not
// on tours"). The people who came on a tour or to a tasting, from what was paid (src/recorridos.js): Parrot's checks,
// plus OpenTable's prepayments that never reached Parrot, with a prepayment rung again as a transfer counted once.
//
//   pagina(r, o)   the page: the band (its period, the people against the period before, the sale), day by day, how
//                  they paid, which days and hours, where OpenTable's diary falls short, and what the data can't say.
//   o: { tel, ruta(periodo, fecha) }
const C = { banda: '#444340', papel: '#f1ecdf', tenue: '#c9c4b7', raya_b: '#5f5d56', fondo: '#f6f4ee', tinta: '#1c1a18', tinta2: '#4a463f', mut: '#69635a',
  raya: '#dcd6c8', acento: '#0a6f7c', rojo: '#a3301e', verde: '#2a6a3c', rec: '#7d5a9c', cat: '#bd8312', otr: '#9a958a' };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MES_C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], DIAS_C = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const mayus = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const num = (n) => Math.round(n || 0).toLocaleString('es-MX');
const d1 = (n) => (Math.round((n || 0) * 10) / 10).toLocaleString('es-MX', { maximumFractionDigits: 1 });
const pesos = (minor) => `$${Math.round((minor || 0) / 100).toLocaleString('es-MX')}`;
const masD = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const dow = (f) => new Date(`${f}T12:00:00Z`).getUTCDay();
const fc = (f) => `${Number(f.slice(8))} ${MES_C[Number(f.slice(5, 7)) - 1]}`;
const fl = (f) => `${DIAS_C[dow(f)]} ${fc(f)}`;
const personas = (n) => `${num(n)} ${Math.round(n) === 1 ? 'persona' : 'personas'}`;
const svg = (d, s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IZQ = svg('<path d="m15 18-6-6 6-6"/>'), DER = svg('<path d="m9 18 6-6-6-6"/>');

/** What the period is called: "La semana del 14 al 20 dic", "Diciembre de 2026", "2026". */
function nombre(r) {
  if (r.periodo === 'semana') return `Semana del ${fc(r.desde)} al ${fc(r.hasta)}`;
  if (r.periodo === 'anio') return r.desde.slice(0, 4);
  return `${mayus(MESES[Number(r.desde.slice(5, 7)) - 1])} de ${r.desde.slice(0, 4)}`;
}
/** What it is compared with, in words. */
function contra(r) {
  const enCurso = r.hastaDatos < r.hasta;
  if (r.periodo === 'semana') return enCurso ? 'los mismos días de la semana anterior' : 'la semana anterior';
  if (r.periodo === 'anio') return enCurso ? `el mismo tramo de ${r.antesDesde.slice(0, 4)}` : r.antesDesde.slice(0, 4);
  const m = MESES[Number(r.antesDesde.slice(5, 7)) - 1];
  return enCurso ? `los mismos días de ${m}` : m;
}
/** The change against the period before, or nothing when that one had no data yet. */
function cambio(a, b, r) {
  if (r.antesDesde < r.desdeDatos) return `<span style="color: ${C.tenue};">Sin datos para comparar</span>`;
  if (!b) return `<span style="color: ${C.tenue};">Nadie en ${esc(contra(r))}</span>`;
  const p = Math.round(((a - b) / b) * 100), sube = p >= 0;
  return `<span style="color: ${C.tenue};"><b style="font-weight: 650; color: ${C.papel};">${sube ? '+' : '−'}${Math.abs(p)}%</b> contra ${esc(contra(r))} (${num(b)})</span>`;
}

function banda(r, o) {
  const t = r.total, venta = t.rec.monto != null ? t.rec.monto + t.cat.monto + t.otr.monto : null;
  const tabs = [['semana', 'Semana'], ['mes', 'Mes'], ['anio', 'Año']].map(([k, n]) => `<a href="${o.ruta(k, r.periodo === k ? r.desde : r.hoy)}"${k === r.periodo ? ' aria-current="page"' : ''} style="display: inline-flex; align-items: center; min-height: 44px; padding: 0 14px; border-radius: 8px; font-weight: 650; font-size: 14.5px; text-decoration: none; ${k === r.periodo ? `background: ${C.papel}; color: ${C.tinta};` : `color: ${C.papel};`}">${n}</a>`).join('');
  const flecha = (f, et, ic) => (f ? `<a href="${o.ruta(r.periodo, f)}" aria-label="${et}" style="display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; border: 1px solid ${C.raya_b}; border-radius: 10px; color: ${C.papel};">${ic}</a>`
    : `<span aria-hidden="true" style="display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; border: 1px solid ${C.raya_b}; border-radius: 10px; color: ${C.papel}; opacity: .35;">${ic}</span>`);
  // back while the period before has data; forward while it is not the one in course
  const antesOk = masD(r.desde, -1) >= r.desdeDatos ? r.anterior : null;
  const cifra = (et, color, n, b, extra = '') => `<div style="display: flex; flex-direction: column; gap: 3px; padding: ${o.tel ? '12px 0' : '0 22px 0 0'}; ${o.tel ? `border-top: 1px solid ${C.raya_b};` : ''}">
    <span style="display: inline-flex; align-items: center; gap: 7px; font-size: 13.5px; font-weight: 650; color: ${C.tenue};"><span style="width: 10px; height: 10px; border-radius: 3px; background: ${color};"></span>${et}</span>
    <span style="font-size: 30px; font-weight: 700; line-height: 1.1; font-variant-numeric: tabular-nums; color: ${C.papel};">${num(n)} <span style="font-size: 15px; font-weight: 600; color: ${C.tenue};">${Math.round(n) === 1 ? 'persona' : 'personas'}</span></span>
    <span style="font-size: 13px;">${b === undefined ? extra : cambio(n, b, r)}</span></div>`;
  const hasta = r.hastaDatos < r.hasta && r.hastaDatos >= r.desde ? `, hasta el ${r.periodo === 'mes' ? Number(r.hastaDatos.slice(8)) : fc(r.hastaDatos)}` : '';
  return `<section aria-label="Periodo" style="background: ${C.banda}; color: ${C.papel}; padding: ${o.tel ? '14px 16px 6px' : '20px 32px 24px'};">
  <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px;">
    <h1 style="margin: 0; font-size: ${o.tel ? 22 : 26}px; font-weight: 700; letter-spacing: -.01em;">Recorridos y catas</h1>
    <nav aria-label="Periodo" style="display: flex; gap: 2px; padding: 3px; border: 1px solid ${C.raya_b}; border-radius: 10px;">${tabs}</nav>
  </div>
  <div style="display: flex; align-items: center; gap: 10px; margin: 14px 0 ${o.tel ? 6 : 18}px;">${flecha(antesOk, 'Periodo anterior', IZQ)}<span style="flex: 1 1 auto; font-size: 17px; font-weight: 650;">${esc(nombre(r))}${esc(hasta)}</span>${flecha(r.siguiente, 'Periodo siguiente', DER)}</div>
  <div style="display: ${o.tel ? 'flex; flex-direction: column' : 'grid; grid-template-columns: repeat(4, minmax(0, 1fr))'};">
    ${cifra('En recorrido', C.rec, t.rec.personas, r.antes.rec)}${cifra('En cata', C.cat, t.cat.personas, r.antes.cat)}${cifra('Picnic, maridaje y petanca', C.otr, t.otr.personas, r.antes.otr)}
    ${venta != null ? `<div style="display: flex; flex-direction: column; gap: 3px; padding: ${o.tel ? '12px 0' : '0'}; ${o.tel ? `border-top: 1px solid ${C.raya_b};` : ''}"><span style="font-size: 13.5px; font-weight: 650; color: ${C.tenue};">Venta de experiencias, con IVA</span><span style="font-size: 30px; font-weight: 700; line-height: 1.1; font-variant-numeric: tabular-nums;">${pesos(venta)}</span><span style="font-size: 13px; color: ${C.tenue};">Lo cobrado en Parrot y lo prepagado que no llegó a Parrot</span></div>` : ''}
  </div>
</section>`;
}

const seccion = (t, cuerpo, ayuda = '') => `<section aria-label="${esc(t)}" style="display: flex; flex-direction: column; gap: 10px; padding: 18px 0; border-top: 1px solid ${C.raya};">
  <h2 style="margin: 0; font-size: 18px; font-weight: 700;">${t}</h2>${ayuda ? `<p style="margin: 0; font-size: 14px; color: ${C.mut}; line-height: 1.45; max-width: 70ch;">${ayuda}</p>` : ''}${cuerpo}</section>`;
const leyenda = (otras = true) => `<div style="display: flex; flex-wrap: wrap; gap: 14px; font-size: 13.5px; color: ${C.tinta2};">${[['Recorrido', C.rec], ['Cata', C.cat], ...(otras ? [['Picnic, maridaje y petanca', C.otr]] : [])].map(([t, c]) => `<span style="display: inline-flex; align-items: center; gap: 6px;"><span style="width: 11px; height: 11px; border-radius: 3px; background: ${c};"></span>${t}</span>`).join('')}</div>`;

/** Day by day (month by month for a year): stacked columns, tours at the base, a gap between kinds. */
function columnas(r, o) {
  const xs = r.periodo === 'anio' ? (r.meses || []).filter((m) => m.mes >= r.desdeDatos.slice(0, 7) && m.mes <= r.hastaDatos.slice(0, 7)).map((m) => ({ k: m.mes, et: MES_C[Number(m.mes.slice(5)) - 1], titulo: mayus(MESES[Number(m.mes.slice(5)) - 1]), rec: m.rec.personas, cat: m.cat.personas, otr: m.otr.personas }))
    : (() => { const por = new Map((r.dias || []).map((d) => [d.fecha, d])), out = [];
      for (let f = r.desde; f <= r.hastaDatos; f = masD(f, 1)) { const d = por.get(f);
        out.push({ k: f, et: r.periodo === 'semana' ? DIAS_C[dow(f)] : String(Number(f.slice(8))), titulo: mayus(fl(f)), rec: d ? d.rec.personas : 0, cat: d ? d.cat.personas : 0, otr: d ? d.otr.personas : 0, cerrado: [1, 2].includes(dow(f)) && !d }); }
      return out; })();
  if (!xs.length) return '';
  const max = Math.max(1, ...xs.map((x) => x.rec + x.cat + x.otr)), alto = o.tel ? 150 : 200, cada = xs.length > 16 && o.tel ? 5 : xs.length > 20 ? 2 : 1;
  const col = (x, i) => { const tot = x.rec + x.cat + x.otr, h = (n) => (n ? Math.max(3, Math.round((n / max) * alto)) : 0);
    const dice = `${x.titulo}: ${tot ? [x.rec && `${num(x.rec)} en recorrido`, x.cat && `${num(x.cat)} en cata`, x.otr && `${num(x.otr)} en picnic, maridaje o petanca`].filter(Boolean).join(', ') : x.cerrado ? 'cerrado' : 'nadie'}`;
    return `<div title="${esc(dice)}" role="listitem" aria-label="${esc(dice)}" style="flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 4px;">
      <div style="height: ${alto}px; width: 100%; display: flex; flex-direction: column-reverse; align-items: center; gap: 2px;">${[['rec', C.rec], ['cat', C.cat], ['otr', C.otr]].filter(([k]) => x[k]).map(([k, c], j, a) => `<span style="display: block; width: min(80%, 26px); height: ${h(x[k])}px; background: ${c}; border-radius: ${j === a.length - 1 ? '4px 4px 0 0' : '0'};"></span>`).join('')}</div>
      <span style="font-size: 11.5px; color: ${x.cerrado ? C.raya : C.mut}; font-variant-numeric: tabular-nums; ${i % cada ? 'visibility: hidden;' : ''}">${esc(x.et)}</span></div>`; };
  const mejor = xs.reduce((a, b) => (b.rec + b.cat + b.otr > a.rec + a.cat + a.otr ? b : a));
  return seccion(r.periodo === 'anio' ? 'Mes por mes' : 'Día por día', `${leyenda()}
    <div style="position: relative; padding-top: 18px;"><span style="position: absolute; top: 0; left: 0; font-size: 12px; color: ${C.mut};">${num(max)}</span>
    <div role="list" aria-label="${r.periodo === 'anio' ? 'Personas por mes' : 'Personas por día'}" style="display: flex; align-items: flex-end; gap: ${xs.length > 20 ? 2 : 6}px; border-top: 1px dashed ${C.raya}; border-bottom: 1px solid ${C.raya}; padding-top: 4px;">${xs.map(col).join('')}</div></div>`,
  `El ${r.periodo === 'anio' ? 'mes' : 'día'} con más gente fue ${esc(r.periodo === 'anio' ? mejor.titulo.toLowerCase() : mejor.titulo.toLowerCase())}, con ${personas(mejor.rec + mejor.cat + mejor.otr)}. Toca una columna para ver el detalle.`);
}

/** How the people on tours and at tastings paid: at the winery, prepaid and rung again as a transfer, a transfer with
 *  no prepayment (groups, and Rezdy's prepayments before November), prepaid online and never rung in Parrot. */
function pagos(r) {
  const fila = (et, n, tot, color, ayuda) => `<div style="display: flex; flex-direction: column; gap: 5px; padding: 9px 0; border-top: 1px solid ${C.raya};">
    <div style="display: flex; justify-content: space-between; gap: 12px; font-size: 15px;"><span style="font-weight: 600;">${et}</span><span style="font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap;">${num(n)} <span style="font-weight: 500; color: ${C.mut};">${tot ? `${Math.round((n / tot) * 100)}%` : ''}</span></span></div>
    <div style="height: 8px; border-radius: 4px; background: #ebe7dd;"><div style="height: 8px; width: ${tot ? Math.round((n / tot) * 100) : 0}%; border-radius: 4px; background: ${color};"></div></div>
    <span style="font-size: 13px; color: ${C.mut};">${ayuda}</span></div>`;
  const bloque = (k, t, color) => { const x = r.total[k], tot = x.personas; if (!tot) return '';
    return `<div style="flex: 1 1 320px; min-width: 0;"><h3 style="margin: 0 0 4px; font-size: 15.5px; font-weight: 700;">${t}: ${personas(tot)}</h3>
      ${fila('Pagaron en la bodega', x.sitio, tot, color, 'Con tarjeta o efectivo, en Parrot.')}
      ${x.prepago + x.faltan ? fila('Prepagaron en OpenTable', x.prepago + x.faltan, tot, color, x.faltan ? `${num(x.faltan)} de ellos nunca se cobraron en Parrot: se cuentan por lo que pagaron en línea.` : 'Y se cobraron en Parrot como transferencia: se cuentan una vez.') : ''}
      ${x.transf ? fila('Transferencia sin prepago en línea', x.transf, tot, color, 'Grupos y escuelas que pagaron por banco, y antes de noviembre los prepagos de Rezdy.') : ''}</div>`; };
  const b = bloque('rec', 'Recorridos', C.rec) + bloque('cat', 'Catas', C.cat);
  return b ? seccion('Cómo pagaron', `<div style="display: flex; flex-wrap: wrap; gap: 12px 32px;">${b}</div>`) : '';
}

/** Which weekdays and hours bring them: people a day by weekday, and all the period's people by hour. */
function cuando(r) {
  const filas = (xs, et, val, sufijo) => { const max = Math.max(0.1, ...xs.map((x) => val(x, 'rec') + val(x, 'cat')));
    return xs.map((x) => { const a = val(x, 'rec'), b = val(x, 'cat');
      return `<div style="display: grid; grid-template-columns: 92px minmax(0, 1fr) auto; align-items: center; gap: 10px; min-height: 30px; font-size: 14px;">
      <span style="font-weight: 600;">${esc(et(x))}</span>
      <span style="display: flex; gap: 2px; height: 12px;">${a ? `<span style="width: ${(a / max) * 100}%; background: ${C.rec}; border-radius: 3px 0 0 3px;"></span>` : ''}${b ? `<span style="width: ${(b / max) * 100}%; background: ${C.cat}; border-radius: 0 3px 3px 0;"></span>` : ''}</span>
      <span style="font-variant-numeric: tabular-nums; color: ${C.tinta2}; white-space: nowrap;">${sufijo(a, b)}</span></div>`; }).join(''); };
  // a week has one of each weekday: its columns already say it
  const sem = r.periodo === 'semana' ? [] : (r.porSemana || []).filter((x) => x.dias);
  const semH = sem.length ? `<div style="flex: 1 1 320px; min-width: 0;"><h3 style="margin: 0 0 6px; font-size: 15.5px; font-weight: 700;">Por día de la semana</h3><p style="margin: 0 0 6px; font-size: 13px; color: ${C.mut};">Personas en un día así, en promedio.</p>${filas(sem, (x) => mayus(DIAS[x.dia]), (x, k) => x[k], (a, b) => `${d1(a)} · ${d1(b)}`)}</div>` : '';
  const hor = (r.porHora || []).filter((x) => x.rec || x.cat);
  const horH = hor.length ? `<div style="flex: 1 1 320px; min-width: 0;"><h3 style="margin: 0 0 6px; font-size: 15.5px; font-weight: 700;">Por hora</h3><p style="margin: 0 0 6px; font-size: 13px; color: ${C.mut};">Cuando se abrió su cuenta en Parrot, o la hora de su reservación si prepagaron.</p>${filas(hor, (x) => `${Number(x.h) % 12 || 12} ${Number(x.h) < 12 ? 'am' : 'pm'}`, (x, k) => x[k], (a, b) => `${num(a)} · ${num(b)}`)}</div>` : '';
  return semH || horH ? seccion('Cuándo vienen', `${leyenda(false)}<div style="display: flex; flex-wrap: wrap; gap: 12px 32px;">${semH}${horH}</div>`, 'Cada fila dice recorrido · cata.') : '';
}

/** The days OpenTable's tour tables (REC, since 18 Nov) fall 4 or more short of what was paid, or hold more. */
function diario(r) {
  if (r.hastaDatos < '2026-11-18') return '';
  const todos = r.diario || [], xs = todos.slice(-12);
  const cuerpo = xs.length ? `<div role="list">${xs.map((x) => { const falta = x.cobrados - x.opentable;
    return `<div role="listitem" style="display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 14px; padding: 9px 0; border-top: 1px solid ${C.raya}; font-size: 15px;"><span style="font-weight: 650;">${esc(mayus(fl(x.fecha)))}</span><span style="font-variant-numeric: tabular-nums;">${num(x.cobrados)} en recorrido · ${num(x.opentable)} en OpenTable · <b style="font-weight: 700; color: ${falta > 0 ? C.rojo : C.tinta2};">${falta > 0 ? `faltaron ${num(falta)}` : `${num(-falta)} de más`}</b></span></div>`; }).join('')}</div>${todos.length > xs.length ? `<p style="margin: 0; font-size: 13.5px; color: ${C.mut};">Y ${todos.length - xs.length} días más antes.</p>` : ''}`
    : `<p style="margin: 0; font-size: 15px; color: ${C.verde}; font-weight: 600;">En este periodo OpenTable y lo cobrado coinciden, con menos de 4 de diferencia al día.</p>`;
  return seccion('OpenTable contra lo cobrado', cuerpo, 'Desde el 18 de noviembre los recorridos van en las mesas REC de OpenTable, también los que llegan sin reservar. Estos son los días en que OpenTable tiene 4 o más personas de diferencia con lo cobrado: los que faltan no se registraron.');
}

const nota = (r) => `<section aria-label="Qué no dicen estos números" style="padding: 18px 0 28px; border-top: 1px solid ${C.raya}; font-size: 13.5px; color: ${C.mut}; line-height: 1.5; max-width: 80ch;">
  <h2 style="margin: 0 0 6px; font-size: 15px; font-weight: 700; color: ${C.tinta2};">Qué no dicen estos números</h2>
  <ul style="margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 4px;">
    <li>Se cuentan desde el ${fc(r.desdeDatos)} de ${r.desdeDatos.slice(0, 4)}: antes, el punto de venta solo guardaba el total del día.</li>
    <li>Una persona es un boleto cobrado: un tour de niño cuenta como una persona y un picnic para dos como dos.</li>
    <li>Un prepago de OpenTable se empareja con una transferencia de Parrot de ese día por un monto parecido (6% de diferencia). Si no hay, se cuenta por lo que pagó en línea entre el precio por persona.</li>
    <li>Antes de noviembre, los prepagos de Rezdy no traen el día de la visita: cuentan las transferencias de Parrot. En septiembre y octubre coinciden casi uno a uno con los cobros de Rezdy; agosto puede quedar corto.</li>
    <li>Las catas de los viernes y del Club se registran como eventos en Parrot y aquí cuentan como catas.</li>
  </ul></section>`;

export function pagina(r, o) {
  const vacio = !r.dias.length && !(r.meses || []).some((m) => m.rec.personas || m.cat.personas);
  const cuerpo = vacio ? `<p style="margin: 24px 0; font-size: 16px; color: ${C.mut};">${r.hastaDatos < r.desdeDatos ? `Sin datos para estas fechas: los recorridos y las catas se cuentan desde el ${fc(r.desdeDatos)} de ${r.desdeDatos.slice(0, 4)}.` : 'Nadie vino a un recorrido ni a una cata en este periodo.'}</p>`
    : `${columnas(r, o)}${pagos(r)}${cuando(r)}${diario(r)}`;
  return `${banda(r, o)}<main style="background: ${C.fondo}; color: ${C.tinta}; padding: ${o.tel ? '4px 16px 96px' : '8px 32px 40px'};"><div style="max-width: 1180px;">${cuerpo}${nota(r)}</div></main>`;
}
