// Everything the station has measured, by the month, by the year and all of it, each set against what is normal
// for the place (the area's climate since 1981, moved to the station's own spot).
import { poner, el, tiene, n0, n1, grados, signo, hhmm, fechaCorta, fechaDe, mayus, colorTemp, colorLluvia, colorCantidad, sumarDias, diasDelMes, dos, DIA3, MES3, MESES, plural, horasMin, mezcla, signoD } from '../lib/fmt.js';
import { rangos, columnas, lineas, rosaVientos, franjas, desvios } from '../graf/barras.js';

const MODOS = { mes: 'Mes', anio: 'Año', todo: 'San Miguel' };
const chev = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const suma = (v) => v.filter(tiene).reduce((a, b) => a + b, 0);
const extremo = (dias, k, mayor) => dias.filter((d) => tiene(d[k])).reduce((a, b) => (!a || (mayor ? b[k] > a[k] : b[k] < a[k]) ? b : a), null);
const cifra = (et, valor, sub) => el('div', { class: 'cifra' }, el('p', { class: 'et', text: et }), el('p', { class: 'val' }, valor), sub ? el('p', { class: 'sub' }, sub) : null);
let medidaCal = 'tmax';

function resumen(dias, normalLluvia, normalT) {
  const fx = extremo(dias, 'tmax', true), fn = extremo(dias, 'tmin', false), ll = suma(dias.map((d) => d.lluvia)), mojados = dias.filter((d) => d.lluvia >= 1).length, heladas = dias.filter((d) => tiene(d.tmin) && d.tmin <= 0).length;
  const racha = extremo(dias, 'racha', true), sol = suma(dias.map((d) => d.sol_h)), agua = suma(dias.map((d) => d.et0)), tm = dias.filter((d) => tiene(d.tmax) && tiene(d.tmin)), media = tm.length ? suma(tm.map((d) => (d.tmax + d.tmin) / 2)) / tm.length : null;
  return el('div', { class: 'cifras' },
    cifra('Temperatura media', grados(media), tiene(normalT) && tiene(media) ? `${signoD(media - normalT)}° contra lo normal` : null),
    cifra('La más alta', fx ? el('span', { style: `color:${colorTemp(fx.tmax)}`, text: grados(fx.tmax) }) : '—', fx ? `${fechaCorta(fx.fecha)}${fx.tmax_at ? `, ${hhmm(fx.tmax_at)}` : ''}` : null),
    cifra('La más baja', fn ? el('span', { style: `color:${colorTemp(fn.tmin)}`, text: grados(fn.tmin) }) : '—', fn ? `${fechaCorta(fn.fecha)}${fn.tmin_at ? `, ${hhmm(fn.tmin_at)}` : ''}` : null),
    cifra('Lluvia', `${n1(ll)} mm`, tiene(normalLluvia) && normalLluvia > 0 ? `${n0((ll / normalLluvia) * 100)} % de lo normal (${n0(normalLluvia)} mm)` : `${plural(mojados, 'día', 'días')} con lluvia`),
    cifra('Heladas', heladas ? el('span', { class: 't-helada', text: plural(heladas, 'día', 'días') }) : 'Ninguna', heladas ? `${n1(suma(dias.map((d) => d.helada_h)))} h bajo cero` : `${plural(mojados, 'día', 'días')} con lluvia`),
    cifra('Racha más fuerte', racha ? `${n0(racha.racha)} km/h` : '—', racha ? fechaCorta(racha.fecha) : null),
    cifra('Sol', sol ? `${n0(sol)} h` : '—', dias.length ? `${n1(sol / dias.length)} h al día` : null),
    cifra('Evapotranspiración', agua ? `${n0(agua)} mm` : '—', agua ? `balance ${signo(ll - agua, 0)} mm` : null));
}

export async function pintar(caja, ctx, partes, vigente) {
  const [diario, clima] = await Promise.all([ctx.pedir('diario'), ctx.pedir('clima').catch(() => null)]);
  if (!vigente()) return;
  const hoy = ctx.S.ahora?.hoy || ctx.S.estado.hoy, dias = diario.filas.map((f) => Object.fromEntries(diario.campos.map((k, i) => [k, f[i]]))), porFecha = new Map(dias.map((d) => [d.fecha, d]));
  if (!dias.length) { poner(caja, el('p', { class: 'vacio', text: 'El historial todavía no está guardado. Se lee solo, del día más reciente hacia atrás.' })); return; }
  const primero = dias[0].fecha, modo = MODOS[partes[0]] ? partes[0] : 'mes', clave = partes[1] || (modo === 'mes' ? hoy.slice(0, 7) : hoy.slice(0, 4)), c = clima?.clima;
  const normal = (iso) => ctx.normalDe(clima, iso);
  const opciones = el('div', { class: 'opciones', role: 'group', 'aria-label': 'Periodo' }, Object.entries(MODOS).map(([id, t]) => el('button', { type: 'button', 'aria-pressed': String(id === modo), 'data-m': id, text: t })));
  opciones.addEventListener('click', (ev) => { const b = ev.target.closest('button[data-m]'); if (b) ctx.ir(`historial/${b.dataset.m}`); });
  const mover = (n) => { if (modo === 'mes') { const [a, m] = clave.split('-').map(Number), d = new Date(Date.UTC(a, m - 1 + n, 1)); ctx.ir(`historial/mes/${d.getUTCFullYear()}-${dos(d.getUTCMonth() + 1)}`); } else ctx.ir(`historial/anio/${Number(clave) + n}`); };
  const antes = el('button', { type: 'button', 'aria-label': 'Anterior', html: chev('M15 5l-7 7 7 7'), disabled: modo === 'mes' ? clave <= primero.slice(0, 7) : clave <= primero.slice(0, 4) }), despues = el('button', { type: 'button', 'aria-label': 'Siguiente', html: chev('M9 5l7 7-7 7'), disabled: modo === 'mes' ? clave >= hoy.slice(0, 7) : clave >= hoy.slice(0, 4) });
  antes.addEventListener('click', () => mover(-1)); despues.addEventListener('click', () => mover(1));
  const rotulo = modo === 'mes' ? `${MESES[Number(clave.slice(5)) - 1]} ${clave.slice(0, 4)}` : clave;
  const cabeza = el('div', { class: 'cabeza' }, el('div', {}, el('h1', { class: 'titulo grande', text: modo === 'todo' ? 'El clima de San Miguel' : mayus(rotulo) }),
    el('p', { class: 'bajada', text: modo === 'todo' ? `${plural(dias.length, 'día', 'días')} desde el ${fechaCorta(primero)} de ${primero.slice(0, 4)}${c ? `, y el clima de la zona desde ${c.desde.slice(0, 4)}` : ''}.` : c ? `Lo gris es lo normal y los récords de la zona (${c.fuente}, ${c.base[0]}–${c.base[1]}), llevados al sitio de la estación con ${clima.ajuste.dias} días en común.` : 'El clima de la zona para comparar se está leyendo; aparece en unos minutos.' })),
  opciones, modo === 'todo' ? null : el('div', { class: 'paso' }, antes, el('b', { text: mayus(rotulo) }), despues));
  const L = () => el('div', { class: 'lienzo' }), bloque = (titulo, bajada, ...hijos) => el('section', { class: 'bloque' }, el('div', { class: 'cabeza' }, el('div', {}, el('h2', { class: 'titulo', text: titulo }), bajada ? el('p', { class: 'bajada', text: bajada }) : null)), hijos);
  const tDia = (d) => `${DIA3[fechaDe(d.fecha).sem]} ${fechaCorta(d.fecha)}`, sDia = (d, n) => [`${grados(d.tmin)} a ${grados(d.tmax)}|mínima y máxima|${colorTemp((d.tmin + d.tmax) / 2)}`, n ? `${grados(n.min, 0)} a ${grados(n.max, 0)}|lo normal` : null, tiene(d.lluvia) ? `${n1(d.lluvia)} mm|lluvia|c-lluvia` : null, tiene(d.racha) ? `${n0(d.racha)} km/h|racha más fuerte|c-viento` : null, tiene(d.sol_h) ? `${horasMin(d.sol_h)}|de sol|c-solar` : null].filter(Boolean).join('\n');
  const pendientes = [];

  if (modo === 'mes') {
    const [a, m] = clave.split('-').map(Number), n = diasDelMes(a, m), lista = Array.from({ length: n }, (_, i) => { const fecha = `${clave}-${dos(i + 1)}`; return { fecha, d: porFecha.get(fecha), n: normal(fecha), futuro: fecha > hoy }; }), con = lista.filter((x) => x.d).map((x) => x.d);
    const nLl = c ? (clave === hoy.slice(0, 7) ? suma(lista.filter((x) => !x.futuro).map((x) => x.n?.lluvia)) : c.mes.lluvia[m - 1]) : null, nT = c ? suma(lista.filter((x) => x.d).map((x) => (x.n ? (x.n.max + x.n.min) / 2 : null))) / Math.max(1, con.length) : null;
    const lr = L(), lc = L(), lrosa = L(), atrasMes = el('section', { class: 'bloque' });
    const MED = { tmax: ['Máxima', (d) => d.tmax, colorTemp, grados], tmin: ['Mínima', (d) => d.tmin, colorTemp, grados], lluvia: ['Lluvia', (d) => d.lluvia, (v) => (v > 0 ? colorLluvia(v, 30) : 'transparent'), (v) => (v > 0 ? n1(v) : '')], sol: ['Sol', (d) => d.sol_h, (v) => colorCantidad(v / 12, 'sol'), (v) => n1(v)], viento: ['Racha', (d) => d.racha, (v) => colorCantidad(v / 60, 'viento'), n0] };
    const selCal = el('div', { class: 'opciones', role: 'group', 'aria-label': 'Medida del calendario' }, Object.entries(MED).map(([id, x]) => el('button', { type: 'button', 'aria-pressed': String(id === medidaCal), 'data-c': id, text: x[0] })));
    selCal.addEventListener('click', (ev) => { const b = ev.target.closest('button[data-c]'); if (b) { medidaCal = b.dataset.c; ctx.repintar(); } });
    const med = MED[medidaCal], vacias = (fechaDe(`${clave}-01`).sem + 6) % 7;
    const cal = el('div', { class: 'calendario' }, ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'].map((t) => el('span', { class: 'cal-dia', text: t })), Array.from({ length: vacias }, () => el('span', {})),
      lista.map((x) => { const v = x.d ? med[1](x.d) : null, fondo = tiene(v) ? med[2](v) : null, helada = x.d && tiene(x.d.tmin) && x.d.tmin <= 0;
        return el('span', { class: `cal-celda toque${x.fecha === hoy ? ' hoy' : ''}${helada ? ' helada' : ''}${x.futuro ? ' futuro' : ''}`, tabindex: x.d ? '0' : null, style: fondo ? `background:${fondo};color:${claro(fondo) ? '#10142c' : '#fff'}` : null, 'data-t': x.d ? tDia(x.d) : fechaCorta(x.fecha), 'data-s': x.d ? sDia(x.d, x.n) : x.futuro ? '' : 'Sin dato' },
          el('small', { text: String(fechaDe(x.fecha).d) }), el('b', { text: tiene(v) ? med[3](v) : '' })); }));
    poner(caja, cabeza, con.length ? [resumen(con, nLl, nT),
      bloque('Día por día', 'Cada barra va de la mínima a la máxima del día y lleva el color de su temperatura: azul cerca de cero, violeta bajo cero. Detrás, lo normal para la fecha y, más claro, los récords.', lr, lc),
      el('section', { class: 'bloque' }, el('div', { class: 'cabeza' }, el('div', {}, el('h2', { class: 'titulo', text: 'El mes en el calendario' })), selCal), cal),
      atrasMes, bloque('De dónde sopló', 'Qué parte del tiempo vino el viento de cada rumbo, y con qué fuerza.', el('div', { class: 'con-rosa' }, lrosa, leyendaViento()))] : [el('p', { class: 'vacio', text: 'Este mes todavía no está guardado en la estación. El historial se lee solo, del más reciente hacia atrás.' }), atrasMes]);
    pendientes.push(aTraves(atrasMes, ctx, a, m, vigente));
    if (!con.length) { await Promise.all(pendientes); return; }
    const datos = lista.map((x) => ({ et: fechaDe(x.fecha).d === 1 || fechaDe(x.fecha).d % 5 === 0 ? String(fechaDe(x.fecha).d) : '', fuerte: x.fecha === hoy, futuro: x.futuro, lo: x.d?.tmin ?? null, hi: x.d?.tmax ?? null, nlo: x.n?.min, nhi: x.n?.max, rlo: x.n?.recMin, rhi: x.n?.recMax, t: x.d ? tDia(x.d) : fechaCorta(x.fecha), s: x.d ? sDia(x.d, x.n) : '' }));
    lr.innerHTML = rangos({ ancho: lr.clientWidth || 320, datos, alto: 230 });
    lc.innerHTML = columnas({ ancho: lc.clientWidth || 320, alto: 130, unidad: 'Lluvia, mm', topeMin: 5, datos: lista.map((x) => ({ et: '', futuro: x.futuro, v: x.d ? x.d.lluvia : null, t: x.d ? tDia(x.d) : fechaCorta(x.fecha), s: x.d ? `${n1(x.d.lluvia)} mm|lluvia${x.d.lluvia_h ? ` en ${horasMin(x.d.lluvia_h)}` : ''}${x.d.tasa ? `, hasta ${n0(x.d.tasa)} mm por hora` : ''}` : '' })) });
    pendientes.push(ctx.pedir(`rosa?desde=${clave}-01&hasta=${clave}-${dos(n)}`).then((r) => { if (vigente()) lrosa.innerHTML = r.horas ? rosaVientos({ tam: Math.min(340, lrosa.clientWidth || 300), ...r, colores: coloresViento() }) : '<p class="vacio">Sin viento medido este mes.</p>'; }));
  }

  if (modo === 'anio') {
    const delAnio = dias.filter((d) => d.fecha.startsWith(clave)), bis = new Date(Date.UTC(Number(clave), 1, 29)).getUTCMonth() === 1, total = bis ? 366 : 365, lista = [];
    for (let i = 0, f = `${clave}-01-01`; i < total; i++, f = sumarDias(f, 1)) lista.push({ fecha: f, d: porFecha.get(f), n: normal(f), futuro: f > hoy });
    const atrasAnio = el('section', { class: 'bloque' }); pendientes.push(aTraves(atrasAnio, ctx, Number(clave), 0, vigente));
    const lr = L(), lm = L(), la = L(), lalf = el('div', { class: 'lienzo alfombra' }), lrosa = L(), nLl = c ? suma(lista.filter((x) => !x.futuro && x.fecha >= primero).map((x) => x.n?.lluvia)) : null;
    const porMes = Array.from({ length: 12 }, (_, m) => delAnio.filter((d) => Number(d.fecha.slice(5, 7)) === m + 1));
    const tabla = el('div', { class: 'tabla-caja' }, el('table', { class: 'tabla meses-t' }, el('thead', {}, el('tr', {}, ...['Mes', 'Media máx', 'Media mín', 'Más alta', 'Más baja', 'Lluvia', 'Normal', 'Días de lluvia', 'Heladas', 'Sol', 'Racha'].map((t) => el('th', { text: t })))),
      el('tbody', {}, porMes.map((dm, m) => (dm.length ? el('tr', {}, el('td', {}, el('a', { href: `#/historial/mes/${clave}-${dos(m + 1)}`, text: mayus(MESES[m]) }), dm.length < diasDelMes(Number(clave), m + 1) ? el('small', { text: ` ${dm.length} d` }) : null),
        ...[grados(suma(dm.map((d) => d.tmax)) / dm.filter((d) => tiene(d.tmax)).length), grados(suma(dm.map((d) => d.tmin)) / dm.filter((d) => tiene(d.tmin)).length), grados(extremo(dm, 'tmax', true)?.tmax), grados(extremo(dm, 'tmin', false)?.tmin), `${n1(suma(dm.map((d) => d.lluvia)))} mm`, c ? `${n0(c.mes.lluvia[m])} mm` : '—', String(dm.filter((d) => d.lluvia >= 1).length), String(dm.filter((d) => tiene(d.tmin) && d.tmin <= 0).length || '—'), `${n0(suma(dm.map((d) => d.sol_h)))} h`, `${n0(extremo(dm, 'racha', true)?.racha)} km/h`].map((t) => el('td', { text: t }))) : null)))));
    poner(caja, cabeza, delAnio.length ? [resumen(delAnio, nLl, null),
      bloque('El año día por día', 'Cada día, de su mínima a su máxima, sobre la franja de lo normal y la de los récords. Lo violeta es helada.', lr),
      bloque('La lluvia', 'Arriba, mes por mes contra lo normal (la raya). Abajo, cómo se fue sumando: este año, lo normal y, al fondo, cada año desde 1981.', lm, la, el('div', { class: 'leyenda' }, el('span', {}, el('i', { class: 'c-lluvia' }), `${clave}, la estación`), c ? el('span', {}, el('i', { class: 'c-normal' }), 'Lo normal') : null, c ? el('span', {}, el('i', { class: 'c-fondo' }), 'Cada año desde 1981 (la zona)') : null)),
      bloque('La temperatura hora por hora', 'Cada columna es un día y cada renglón una hora, de la medianoche (arriba) a la medianoche. Se ven las madrugadas frías, las tardes y cómo se alarga el día.', lalf),
      atrasAnio, bloque('Mes por mes', null, tabla),
      bloque('De dónde sopló', null, el('div', { class: 'con-rosa' }, lrosa, leyendaViento()))] : el('p', { class: 'vacio', text: 'No hay datos de este año.' }));
    if (!delAnio.length) return;
    const ancho = lr.clientWidth || 320, ini = [0, 31, bis ? 60 : 59].concat([90, 120, 151, 181, 212, 243, 273, 304, 334].map((x) => x + (bis ? 1 : 0)));
    lr.innerHTML = rangos({ ancho, alto: 260, datos: lista.map((x, i) => { const m = ini.findIndex((v, k) => i >= v && (k === 11 || i < ini[k + 1])); return { et: i === ini[m] + 14 ? MES3[m] : '', futuro: x.futuro, lo: x.d?.tmin ?? null, hi: x.d?.tmax ?? null, nlo: x.n?.min, nhi: x.n?.max, rlo: x.n?.recMin, rhi: x.n?.recMax, t: x.d ? tDia(x.d) : fechaCorta(x.fecha), s: x.d ? sDia(x.d, x.n) : '' }; }) });
    lm.innerHTML = columnas({ ancho, alto: 150, unidad: 'Lluvia, mm', topeMin: 20, datos: porMes.map((dm, m) => ({ et: MES3[m], v: dm.length ? suma(dm.map((d) => d.lluvia)) : null, n: c ? c.mes.lluvia[m] : null, futuro: `${clave}-${dos(m + 1)}` > hoy.slice(0, 7), t: `${mayus(MESES[m])} ${clave}`, s: `${n1(suma(dm.map((d) => d.lluvia)))} mm|lluvia|c-lluvia${c ? `\n${n0(c.mes.lluvia[m])} mm|lo normal (de ${n0(c.mes.lluvia10[m])} a ${n0(c.mes.lluvia90[m])} en 8 de cada 10 años)` : ''}\n${dm.filter((d) => d.lluvia >= 1).length}|días con lluvia` })) });
    let ac = 0; const acum = lista.map((x, i) => { if (x.futuro || (!x.d && x.fecha < primero)) return [i, null]; ac += x.d?.lluvia ?? 0; return [i, Math.round(ac * 10) / 10]; });
    const series = [];
    if (c) { c.curvas.anios.forEach((an, k) => { if (String(an) !== clave) series.push({ clase: '', fondo: true, puntos: c.curvas.acum[k].map((v, j) => [Math.min(j * 5, 365), v]) }); }); series.push({ clase: 'c-normal-l', puntos: c.dia.acum.map((v, i) => [i, v]), fin: 'normal' }); }
    series.push({ clase: 'c-lluvia', puntos: acum, fin: `${n0(ac)} mm` });
    la.innerHTML = lineas({ ancho, alto: 240, series, x0: 0, x1: total - 1, cero: true, unidad: 'Lluvia acumulada, mm', marcas: ini.map((v, m) => ({ x: v, xt: v + 15, et: MES3[m] })), mr: 56 }).svg;
    pendientes.push(ctx.pedir(`alfombra?desde=${clave}-01-01&hasta=${clave}-12-31&m=temp`).then((al) => { if (vigente()) alfombra(lalf, al, lista, ctx); }));
    pendientes.push(ctx.pedir(`rosa?desde=${[`${clave}-01-01`, sumarDias(hoy, -799)].sort()[1]}&hasta=${clave}-12-31`).then((r) => { if (vigente()) lrosa.innerHTML = r.horas ? rosaVientos({ tam: Math.min(340, lrosa.clientWidth || 300), ...r, colores: coloresViento() }) : ''; }));
  }

  if (modo === 'todo') {
    const R = (titulo, d, valor, extra) => (d ? el('li', {}, el('span', { text: titulo }), el('b', {}, valor), el('small', { text: `${fechaCorta(d.fecha)} de ${d.fecha.slice(0, 4)}${extra || ''}` })) : null);
    const con = (k) => dias.filter((d) => tiene(d[k])), amp = dias.filter((d) => tiene(d.tmax) && tiene(d.tmin)).map((d) => ({ ...d, amp: d.tmax - d.tmin }));
    let seca = { n: 0 }, act = { n: 0, desde: null };
    for (const d of dias) { if (tiene(d.lluvia) && d.lluvia < 1) { if (!act.n) act.desde = d.fecha; act.n++; act.hasta = d.fecha; if (act.n > seca.n) seca = { ...act }; } else act = { n: 0 }; }
    const heladas = dias.filter((d) => tiene(d.tmin) && d.tmin <= 0), porMes = new Map(); for (const d of dias) { const k = d.fecha.slice(0, 7); porMes.set(k, (porMes.get(k) || 0) + (d.lluvia ?? 0)); }
    const mesLl = [...porMes].sort((a, b) => b[1] - a[1])[0], lf = L(), ll = L(), lclima = L();
    const tAt = (ts) => (ts ? `, ${hhmm(ts)}` : '');
    const records = el('ul', { class: 'records' },
      R('La temperatura más alta', extremo(dias, 'tmax', true), el('span', { style: `color:${colorTemp(extremo(dias, 'tmax', true)?.tmax)}`, text: grados(extremo(dias, 'tmax', true)?.tmax) }), tAt(extremo(dias, 'tmax', true)?.tmax_at)),
      R('La más baja', extremo(dias, 'tmin', false), el('span', { style: `color:${colorTemp(extremo(dias, 'tmin', false)?.tmin)}`, text: grados(extremo(dias, 'tmin', false)?.tmin) }), tAt(extremo(dias, 'tmin', false)?.tmin_at)),
      R('La noche más cálida', extremo(dias, 'tmin', true), grados(extremo(dias, 'tmin', true)?.tmin), ' (mínima)'), R('El día más frío', extremo(dias, 'tmax', false), grados(extremo(dias, 'tmax', false)?.tmax), ' (máxima)'),
      R('El mayor salto en un día', extremo(amp, 'amp', true), `${n1(extremo(amp, 'amp', true)?.amp)}°`, extremo(amp, 'amp', true) ? `: de ${grados(extremo(amp, 'amp', true).tmin)} a ${grados(extremo(amp, 'amp', true).tmax)}` : ''),
      R('El día más lluvioso', extremo(con('lluvia'), 'lluvia', true), `${n1(extremo(con('lluvia'), 'lluvia', true)?.lluvia)} mm`), mesLl ? el('li', {}, el('span', { text: 'El mes más lluvioso' }), el('b', { text: `${n0(mesLl[1])} mm` }), el('small', { text: `${MESES[Number(mesLl[0].slice(5)) - 1]} de ${mesLl[0].slice(0, 4)}` })) : null,
      R('El aguacero más intenso', extremo(con('tasa'), 'tasa', true), `${n0(extremo(con('tasa'), 'tasa', true)?.tasa)} mm/h`), seca.n ? el('li', {}, el('span', { text: 'La racha seca más larga' }), el('b', { text: plural(seca.n, 'día', 'días') }), el('small', { text: `del ${fechaCorta(seca.desde)} al ${fechaCorta(seca.hasta)} de ${seca.hasta.slice(0, 4)}` })) : null,
      R('La racha de viento más fuerte', extremo(con('racha'), 'racha', true), `${n0(extremo(con('racha'), 'racha', true)?.racha)} km/h`, tAt(extremo(con('racha'), 'racha', true)?.racha_at)),
      R('La presión más alta', extremo(con('pmax'), 'pmax', true), `${n1(extremo(con('pmax'), 'pmax', true)?.pmax)} hPa`), R('La más baja', extremo(con('pmin'), 'pmin', false), `${n1(extremo(con('pmin'), 'pmin', false)?.pmin)} hPa`),
      R('El día con más sol', extremo(con('sol_h'), 'sol_h', true), horasMin(extremo(con('sol_h'), 'sol_h', true)?.sol_h)), R('La helada más larga', extremo(con('helada_h'), 'helada_h', true)?.helada_h > 0 ? extremo(con('helada_h'), 'helada_h', true) : null, horasMin(extremo(con('helada_h'), 'helada_h', true)?.helada_h), ' bajo cero'),
      heladas.length ? el('li', {}, el('span', { text: 'Días con helada' }), el('b', { class: 't-helada', text: String(heladas.length) }), el('small', { text: `la primera, el ${fechaCorta(heladas[0].fecha)} de ${heladas[0].fecha.slice(0, 4)}; la última, el ${fechaCorta(heladas.at(-1).fecha)}` })) : null);
    poner(caja, cabeza,
      c ? [bloque('Un año normal', `Las máximas y mínimas normales de cada mes en el viñedo (${c.base[0]}–${c.base[1]}, llevadas al sitio de la estación) y la lluvia normal. Toca un mes para ver los números.`, lclima),
        bloque(`Cada año desde ${c.anios[0].a}`, `Cada franja es un año: azul si fue más fresco que la media de ${c.base[0]}–${c.base[1]}, rojo si fue más cálido.`, lf),
        bloque('La lluvia de cada año', 'El total de cada año. La raya es lo normal.', ll)] : el('p', { class: 'vacio', text: 'El clima de la zona se está leyendo; aparece en unos minutos.' }),
      bloque('Los récords de la estación', `Desde el ${fechaCorta(dias[0].fecha)} de ${dias[0].fecha.slice(0, 4)}, en el viñedo.`, records),
      c ? el('p', { class: 'nota creditos' }, `Clima: NASA POWER (NASA Langley Research Center), un reanálisis en las coordenadas del viñedo, no una estación. En los ${clima.ajuste.dias} días que tienen las dos, la estación midió ${n0(clima.ajuste.lluvia_aqui)} mm de lluvia y la zona ${n0(clima.ajuste.lluvia_zona)} mm.`) : null);
    if (c) {
      const enteros = c.anios.filter((x) => x.entero), ref = enteros.filter((x) => x.a >= c.base[0] && x.a <= c.base[1]), media = suma(ref.map((x) => (x.tmax + x.tmin) / 2)) / ref.length, nLl = suma(c.mes.lluvia), n = ctx.S.estado ? null : null;
      const tono = (v) => (v >= 0 ? mezcla('#f4d9c8', '#b3152a', Math.min(1, v / 1.4)) : mezcla('#cfe0f5', '#1d4ea8', Math.min(1, -v / 1.4)));
      lf.innerHTML = franjas({ ancho: lf.clientWidth || 320, alto: 150, color: tono, datos: enteros.map((x) => { const t = (x.tmax + x.tmin) / 2; return { v: t - media, et: String(x.a), t: String(x.a), s: `${grados(t)}|media del año\n${signoD(t - media)}°|contra ${c.base[0]}–${c.base[1]}` }; }) });
      ll.innerHTML = columnas({ ancho: ll.clientWidth || 320, alto: 170, unidad: 'Lluvia del año, mm', cada: window.innerWidth < 720 ? 10 : 5, datos: enteros.map((x) => ({ et: String(x.a), v: x.lluvia, n: null, color: colorLluvia(x.lluvia, Math.max(...enteros.map((y) => y.lluvia)) * 1.1), t: String(x.a), s: `${n0(x.lluvia)} mm|lluvia\n${n0((x.lluvia / nLl) * 100)} %|de lo normal (${n0(nLl)} mm)` })) });
      const m0 = (m) => ctx.normalDe(clima, `2025-${dos(m + 1)}-15`);
      lclima.innerHTML = rangos({ ancho: lclima.clientWidth || 320, alto: 190, datos: MES3.map((t, m) => { const x = m0(m); return { et: t, lo: x?.min, hi: x?.max, t: mayus(MESES[m]), s: `${grados(x?.min)} a ${grados(x?.max)}|mínima y máxima normales\n${n0(c.mes.lluvia[m])} mm|lluvia normal, en ${n0(c.mes.dias[m])} días|c-lluvia` }; }) })
        + columnas({ ancho: lclima.clientWidth || 320, alto: 130, unidad: 'Lluvia normal, mm', datos: MES3.map((t, m) => ({ et: t, v: c.mes.lluvia[m], t: mayus(MESES[m]), s: `${n0(c.mes.lluvia[m])} mm|lluvia normal\nde ${n0(c.mes.lluvia10[m])} a ${n0(c.mes.lluvia90[m])} mm|en 8 de cada 10 años` })) });
    }
  }
  await Promise.all(pendientes).catch(console.error);
}

const claro = (hex) => { if (!/^#[0-9a-f]{6}$/i.test(hex)) return false; const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return r * 0.299 + g * 0.587 + b * 0.114 > 150; };
const coloresViento = () => [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => colorCantidad(0.15 + t * 0.85, 'viento'));
const leyendaViento = () => el('div', { class: 'leyenda vertical' }, ['menos de 6 km/h', '6 a 12', '12 a 20', '20 a 29', '29 a 39', '39 o más'].map((t, i) => el('span', {}, el('i', { class: 'cuadro', style: `background:${coloresViento()[i]}` }), t)));

/** The carpet: a canvas with a column per day and a row per hour, painted by temperature, with a readout on hover. */
function alfombra(caja, al, lista, ctx) {
  const porDia = new Map(al.dias.map((d, i) => [d, al.horas[i]])), n = lista.length, ancho = caja.clientWidth || 320, ml = 34, w = ancho - ml - 6, cw = w / n, ch = window.innerWidth < 720 ? 7 : 9, alto = ch * 24, dpr = window.devicePixelRatio || 1;
  const cv = el('canvas', { width: Math.round(w * dpr), height: Math.round(alto * dpr), style: `width:${w}px;height:${alto}px;margin-left:${ml}px;display:block;border-radius:6px`, tabindex: '0', role: 'img', 'aria-label': 'Temperatura de cada hora del año' }), g = cv.getContext('2d');
  g.scale(dpr, dpr);
  lista.forEach((x, i) => { const h = porDia.get(x.fecha); if (!h) return; for (let k = 0; k < 24; k++) if (tiene(h[k])) { g.fillStyle = colorTemp(h[k]); g.fillRect(i * cw, k * ch, cw + 0.5, ch + 0.5); } });
  const ejes = el('div', { class: 'alf-ejes' }, [0, 6, 12, 18].map((h) => el('span', { style: `top:${h * ch}px`, text: `${h}:00` })));
  const meses = el('div', { class: 'alf-meses', style: `margin-left:${ml}px;width:${w}px` }, MES3.map((t, m) => el('span', { style: `left:${((lista.findIndex((x) => Number(x.fecha.slice(5, 7)) === m + 1) + 15) / n) * 100}%`, text: t })));
  const leer = (ev) => { const r = cv.getBoundingClientRect(), i = Math.min(n - 1, Math.max(0, Math.floor(((ev.clientX - r.left) / r.width) * n))), k = Math.min(23, Math.max(0, Math.floor(((ev.clientY - r.top) / r.height) * 24))), v = porDia.get(lista[i].fecha)?.[k]; ctx.mostrarGlobo(`${DIA3[fechaDe(lista[i].fecha).sem]} ${fechaCorta(lista[i].fecha)}, ${k}:00`, [tiene(v) ? { color: colorTemp(v), valor: grados(v), et: 'temperatura media de la hora' } : { valor: 'Sin dato' }], ev.clientX, ev.clientY); };
  cv.addEventListener('pointermove', leer); cv.addEventListener('pointerdown', leer); cv.addEventListener('pointerleave', () => ctx.quitarGlobo());
  const escala = el('div', { class: 'leyenda' }, [-5, 0, 5, 10, 15, 20, 25, 30].map((t) => el('span', {}, el('i', { class: 'cuadro', style: `background:${colorTemp(t === 0 ? -0.1 : t)}` }), t === 0 ? `${grados(0, 0)} y menos` : grados(t, 0))));
  poner(caja, ejes, cv, meses, escala);
}

// ---- One month (or the year so far) in every year since 1981 ----
const ordinal = (n) => (n === 1 ? '' : `${n}.º `);
/** Where `valor` falls among `lista` (higher first): 1 is the highest. */
const puesto = (lista, valor) => 1 + lista.filter((v) => v > valor).length;

export async function aTraves(caja, ctx, anio, mes, vigente) {
  let h;
  try { h = await ctx.pedir(`historico?anio=${anio}${mes ? `&mes=${mes}` : ''}`); } catch { return; }
  if (!vigente() || h.zona.length < 10) { if (h && h.zona.length < 10) poner(caja, el('p', { class: 'nota', text: 'La comparación con los años desde 1981 aparece en cuanto termine de leerse el clima de la zona.' })); return; }
  const nombre = mes ? MESES[mes - 1] : null, z = h.zona, este = z.find((x) => x.a === anio), propio = h.propia.find((x) => x.a === anio);
  const base = z.filter((x) => x.a >= 1991 && x.a <= 2020), prom = (k) => { const v = base.map((x) => x[k]).filter(tiene); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const nLl = prom('lluvia'), nTx = prom('tmax'), nTn = prom('tmin'), nHel = prom('heladas'), total = z.length;
  const corto = mes && h.largo < diasDelMes(anio, mes), periodo = mes ? (corto ? `del 1 al ${Number(h.hasta)} de ${nombre}` : nombre) : `del 1 de enero al ${Number(h.hasta.slice(3))} de ${MESES[Number(h.hasta.slice(0, 2)) - 1]}`;
  const frases = [];
  if (este) {
    const pl = puesto(z.map((x) => x.lluvia), este.lluvia), seco = total + 1 - pl - z.filter((x) => x.lluvia === este.lluvia).length + 1;
    frases.push(el('li', {}, el('i', { class: 'c-lluvia' }), el('span', {}, el('b', { text: este.lluvia < 0.5 ? 'Sin lluvia' : pl <= total / 2 ? `El ${ordinal(pl)}más lluvioso` : `El ${ordinal(Math.max(1, seco))}más seco` }), ` de ${total} años en la zona: ${n0(este.lluvia)} mm contra ${n0(nLl)} de lo normal.`)));
    const pt = puesto(z.map((x) => x.tmax), este.tmax), frio = puesto(z.map((x) => -x.tmin), -este.tmin);
    frases.push(el('li', {}, el('i', { class: 'c-temp' }), el('span', {}, el('b', { text: pt <= total / 2 ? `El ${ordinal(pt)}de tardes más cálidas` : `El ${ordinal(total + 1 - pt)}de tardes más frescas` }), `: máximas de ${grados(este.tmax)} en promedio (normal ${grados(nTx)}).`)));
    frases.push(el('li', {}, el('i', { class: 'c-helada' }), el('span', {}, el('b', { text: frio <= total / 2 ? `El ${ordinal(frio)}de noches más frías` : `El ${ordinal(total + 1 - frio)}de noches más templadas` }), `: mínimas de ${grados(este.tmin)} (normal ${grados(nTn)})${este.heladas ? `, ${plural(este.heladas, 'helada', 'heladas')}` : ''}.`)));
  }
  const lr = el('div', { class: 'lienzo' }), lt = el('div', { class: 'lienzo' }), ln = el('div', { class: 'lienzo' }), lh = el('div', { class: 'lienzo' }), hayHeladas = z.some((x) => x.heladas > 0);
  const titulo = mes ? `${mayus(nombre)} a través de los años` : `${anio} a través de los años`;
  poner(caja, el('div', { class: 'cabeza' }, el('div', {}, el('h2', { class: 'titulo', text: titulo }),
    el('p', { class: 'bajada', text: `Cada ${mes ? nombre : 'año'} desde ${z[0].a} en San Miguel${corto || !mes ? `, ${periodo}: los mismos días en todos los años` : ''}. ${anio} va resaltado.` }))),
    frases.length ? el('ul', { class: 'puestos' }, frases) : el('p', { class: 'nota', text: `Los datos de la zona todavía no llegan a ${anio}.` }),
    el('h3', { class: 'subtitulo', text: 'Lluvia, mm' }), lr,
    el('h3', { class: 'subtitulo', text: 'Las tardes: máximas medias contra lo normal' }), lt,
    el('h3', { class: 'subtitulo', text: 'Las noches: mínimas medias contra lo normal' }), ln,
    hayHeladas ? [el('h3', { class: 'subtitulo', text: 'Días con helada' }), lh] : null,
    propio ? el('p', { class: 'nota', style: 'margin-top:12px' }, el('b', { text: 'En la estación: ' }), `${n1(propio.lluvia)} mm de lluvia, máximas de ${grados(propio.tmax)} y mínimas de ${grados(propio.tmin)} en promedio, de ${grados(propio.min)} a ${grados(propio.max)}${propio.heladas ? `, ${plural(propio.heladas, 'día', 'días')} con helada` : ''}. `,
      h.propia.length > 1 ? `${h.propia.filter((x) => x.a !== anio).map((x) => `En ${x.a}: ${n1(x.lluvia)} mm, ${grados(x.tmin)} a ${grados(x.tmax)}`).join('; ')}. ` : '', 'La estación está en un bajo del viñedo y la zona es una malla de 50 km: sus noches salen más frías que las de la zona, por eso los puestos se cuentan con la zona.') : null,
    el('p', { class: 'nota', style: 'margin-top:8px', text: 'Zona: NASA POWER, un reanálisis (modelo ajustado a las observaciones) en las coordenadas del viñedo.' }));
  const ancho = lr.clientWidth || 320, cada = ancho < 520 ? 10 : 5, et = (x, i) => (x.a === anio || (i % cada === 0 && Math.abs(x.a - anio) >= (cada === 10 ? 4 : 2)) ? String(x.a) : '');
  const resalta = (x) => x.a === anio;
  lr.innerHTML = columnas({ ancho, alto: 150, topeMin: 5, normal: nLl, formato: n0, datos: z.map((x, i) => ({ et: et(x, i), fuerte: resalta(x), v: x.lluvia, color: resalta(x) ? 'var(--accion)' : 'color-mix(in srgb, var(--m-lluvia) 55%, transparent)', t: `${mes ? mayus(nombre) + ' de ' : ''}${x.a}`, s: `${n1(x.lluvia)} mm|lluvia|c-lluvia\n${x.dias_lluvia}|días con lluvia\n${n0((x.lluvia / (nLl || 1)) * 100)} %|de lo normal` })) });
  const tt = (x) => `${mes ? mayus(nombre) + ' de ' : ''}${x.a}`;
  lt.innerHTML = desvios({ ancho, datos: z.map((x, i) => ({ et: et(x, i), fuerte: resalta(x), v: tiene(x.tmax) && tiene(nTx) ? Math.round((x.tmax - nTx) * 10) / 10 : null, t: tt(x), s: `${grados(x.tmax)}|máxima media|${colorTemp(x.tmax)}\n${signo(x.tmax - nTx)}°|contra lo normal (${grados(nTx)})\n${grados(x.max)}|la más alta` })) });
  ln.innerHTML = desvios({ ancho, datos: z.map((x, i) => ({ et: et(x, i), fuerte: resalta(x), v: tiene(x.tmin) && tiene(nTn) ? Math.round((x.tmin - nTn) * 10) / 10 : null, t: tt(x), s: `${grados(x.tmin)}|mínima media|${colorTemp(x.tmin)}\n${signo(x.tmin - nTn)}°|contra lo normal (${grados(nTn)})\n${grados(x.min)}|la más baja${x.heladas ? `\n${x.heladas}|días con helada` : ''}` })) });
  if (hayHeladas) lh.innerHTML = columnas({ ancho, alto: 120, topeMin: 3, formato: n0, normal: nHel, datos: z.map((x, i) => ({ et: et(x, i), fuerte: resalta(x), v: x.heladas, color: resalta(x) ? 'var(--accion)' : 'color-mix(in srgb, var(--helada) 60%, transparent)', t: `${mes ? mayus(nombre) + ' de ' : ''}${x.a}`, s: `${x.heladas}|días con helada\n${grados(x.min)}|la mínima más baja${tiene(nHel) ? `\n${n1(nHel)}|lo normal` : ''}` })) });
}
