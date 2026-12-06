// The vineyard's numbers: what the season has added up (heat, winter chill, water) and how cold the nights got.
import { poner, el, tiene, n0, n1, grados, signo, fechaCorta, fechaDe, sumarDias, dos, DIA3, MES3, plural, horasMin, hhmm } from '../lib/fmt.js';
import { columnas, lineas } from '../graf/barras.js';
import { dpv, deltaT } from '../lib/meteo.js';

const cifra = (et, valor, sub) => el('div', { class: 'cifra' }, el('p', { class: 'et', text: et }), el('p', { class: 'val' }, valor), sub ? el('p', { class: 'sub' }, sub) : null);
const suma = (v) => v.filter(tiene).reduce((a, b) => a + b, 0);
const INI = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
const diaAnio = (iso) => INI[Number(iso.slice(5, 7)) - 1] + Number(iso.slice(8, 10)) - 1;

export async function pintar(caja, ctx, _p, vigente) {
  const [diario, clima, pron] = await Promise.all([ctx.pedir('diario'), ctx.pedir('clima').catch(() => null), ctx.pedir('pronostico').catch(() => null)]);
  if (!vigente()) return;
  const a = ctx.S.ahora, l = a?.lectura, e = ctx.sitio(), hoy = a?.hoy || ctx.S.estado.hoy, anio = hoy.slice(0, 4);
  const dias = diario.filas.map((f) => Object.fromEntries(diario.campos.map((k, i) => [k, f[i]])));
  if (!dias.length) { poner(caja, el('p', { class: 'vacio', text: 'Aún no hay días guardados para sumar.' })); return; }
  const delAnio = dias.filter((d) => d.fecha.startsWith(anio)), gdd = suma(delAnio.map((d) => d.gdd));
  // Winter chill is counted from 1 November; a season is named by the year it starts in.
  const temporada = (iso) => (Number(iso.slice(5, 7)) >= 11 ? Number(iso.slice(0, 4)) : Number(iso.slice(5, 7)) <= 3 ? Number(iso.slice(0, 4)) - 1 : null), tHoy = temporada(hoy) ?? Number(anio) - 1;
  const frio = suma(dias.filter((d) => temporada(d.fecha) === tHoy).map((d) => d.frio_h)), u7 = dias.filter((d) => d.fecha > sumarDias(hoy, -7) && d.fecha <= hoy), u30 = dias.filter((d) => d.fecha > sumarDias(hoy, -30) && d.fecha <= hoy);
  const dt = l ? deltaT(l.temp_c, l.humidity, e?.elev || 0) : null, vpd = l ? dpv(l.temp_c, l.humidity) : null, heladas = dias.filter((d) => tiene(d.tmin) && d.tmin <= 0).reverse(), prox = pron?.heladas?.[0];
  const banda = !tiene(dt) ? '' : dt < 2 ? 'aire muy húmedo: la gota tarda en secar' : dt <= 8 ? 'dentro de la banda cómoda para aplicar (2 a 8)' : dt <= 10 ? 'al límite: la gota se evapora rápido' : 'aire muy seco: la gota se evapora antes de llegar';
  const lg = el('div', { class: 'lienzo' }), lf = el('div', { class: 'lienzo' }), la = el('div', { class: 'lienzo' });
  const bloque = (titulo, bajada, ...h) => el('section', { class: 'bloque' }, el('div', { class: 'cabeza' }, el('div', {}, el('h2', { class: 'titulo', text: titulo }), bajada ? el('p', { class: 'bajada', text: bajada }) : null)), h);
  poner(caja, el('div', { class: 'cabeza' }, el('div', {}, el('h1', { class: 'titulo grande', text: 'El viñedo' }), el('p', { class: 'bajada', text: 'Índices que se calculan con lo que mide la estación. Son números, no recomendaciones: la decisión es de quien conoce la planta.' }))),
    el('div', { class: 'cifras' },
      cifra('Grados día este año', `${n0(gdd)}`, 'base 10 °C, desde el 1 de enero'),
      cifra('Horas frío del invierno', `${n0(frio)} h`, `entre 0 y 7.2 °C, desde el 1 de noviembre de ${tHoy}`),
      cifra('Próxima noche fría', prox ? el('span', { class: prox.nivel === 'helada' ? 't-helada' : '', text: grados(prox.min) }) : 'Ninguna', prox ? `${DIA3[fechaDe(prox.fecha).sem]} ${fechaCorta(prox.fecha)}${prox.a_las ? `, hacia las ${hhmm(prox.a_las)}` : ''}` : 'en los próximos nueve días'),
      cifra('Heladas medidas', heladas.length ? el('span', { class: 't-helada', text: String(heladas.length) }) : '0', heladas.length ? `la última, el ${fechaCorta(heladas[0].fecha)}` : 'desde que hay registro'),
      cifra('Delta T ahora', tiene(dt) ? `${n1(dt)}°` : '—', banda),
      cifra('Déficit de vapor ahora', tiene(vpd) ? `${n1(vpd)} kPa` : '—', tiene(vpd) ? (vpd < 0.4 ? 'aire casi saturado' : vpd < 1.6 ? 'la hoja transpira a gusto' : 'la hoja cierra estomas para no perder agua') : null),
      cifra('Agua, últimos 7 días', `${signo(suma(u7.map((d) => d.lluvia)) - suma(u7.map((d) => d.et0)), 0)} mm`, `llovió ${n1(suma(u7.map((d) => d.lluvia)))} mm, se evaporaron ${n1(suma(u7.map((d) => d.et0)))} mm`),
      cifra('Agua, últimos 30 días', `${signo(suma(u30.map((d) => d.lluvia)) - suma(u30.map((d) => d.et0)), 0)} mm`, `llovió ${n0(suma(u30.map((d) => d.lluvia)))} mm, se evaporaron ${n0(suma(u30.map((d) => d.et0)))} mm`)),
    bloque('El calor que suma la temporada', 'Grados día sobre 10 °C acumulados desde el 1 de enero: cada año de la estación y, con rayas, un año normal.', lg, el('div', { class: 'leyenda' }, el('span', {}, el('i', { class: 'c-temp' }), anio), el('span', {}, el('i', { class: 'c-fondo' }), 'Años anteriores'), clima?.clima ? el('span', {}, el('i', { class: 'c-normal' }), 'Un año normal') : null)),
    bloque('El frío del invierno', 'Horas entre 0 y 7.2 °C acumuladas desde el 1 de noviembre, invierno por invierno.', lf),
    bloque('El agua: lo que llovió y lo que se fue', `Lluvia y evapotranspiración de referencia (FAO-56) de los últimos 60 días. ${diario.factor_sol < 0.97 || diario.factor_sol > 1.03 ? `El sensor de sol marca ${n0(diario.factor_sol * 100)} % de lo que da un cielo despejado en sus días más claros; se corrige antes de calcular.` : ''}`, la,
      el('div', { class: 'leyenda' }, el('span', {}, el('i', { class: 'c-lluvia' }), 'Lluvia'), el('span', {}, el('i', { class: 'rg-pron-i' }), 'Evapotranspiración del día'))),
    bloque('Las noches de helada', heladas.length ? null : 'La estación todavía no ha medido ninguna.', heladas.length ? el('ul', { class: 'frio-lista' }, heladas.slice(0, 40).map((d) => el('li', {}, el('span', {}, `${DIA3[fechaDe(d.fecha).sem]} ${fechaCorta(d.fecha)} `, el('small', { text: d.fecha.slice(0, 4) })), el('span', {}, el('b', { text: grados(d.tmin) }), el('small', { text: tiene(d.helada_h) ? ` · ${horasMin(d.helada_h)} bajo cero` : '' }))))) : null));

  const ancho = lg.clientWidth || 320, marcas = INI.map((v, m) => ({ x: v, xt: v + 15, et: MES3[m] })), anios = [...new Set(dias.map((d) => d.fecha.slice(0, 4)))];
  const series = anios.map((y) => { let s = 0; return { clase: y === anio ? 'c-temp' : '', fondo: y !== anio, fin: y === anio ? n0(gdd) : null, puntos: dias.filter((d) => d.fecha.startsWith(y)).map((d) => { s += d.gdd ?? 0; return [diaAnio(d.fecha), Math.round(s)]; }) }; });
  if (clima?.clima) { let s = 0; series.unshift({ clase: 'c-normal-l', fin: 'normal', puntos: Array.from({ length: 365 }, (_, i) => { const f = sumarDias(`${anio}-01-01`, i), n = ctx.normalDe(clima, f); s += n ? Math.max(0, (n.max + n.min) / 2 - 10) : 0; return [i, Math.round(s)]; }) }); }
  lg.innerHTML = lineas({ ancho, alto: 240, series, x0: 0, x1: 364, cero: true, unidad: 'Grados día acumulados', marcas, mr: 56 }).svg;
  const inviernos = [...new Set(dias.map((d) => temporada(d.fecha)).filter(tiene))], x = (iso) => Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${temporada(iso)}-11-01T00:00:00Z`)) / 86_400_000);
  lf.innerHTML = inviernos.length ? lineas({ ancho, alto: 210, x0: 0, x1: 150, cero: true, unidad: 'Horas frío acumuladas', mr: 64, marcas: [['nov', 0], ['dic', 30], ['ene', 61], ['feb', 92], ['mar', 120]].map(([et, v]) => ({ x: v, xt: v + 15, et })),
    series: inviernos.map((t) => { let s = 0; return { clase: t === tHoy ? 'c-humedad' : '', fondo: t !== tHoy, fin: t === tHoy ? `${n0(frio)} h` : null, puntos: dias.filter((d) => temporada(d.fecha) === t).map((d) => { s += d.frio_h ?? 0; return [x(d.fecha), Math.round(s)]; }) }; }) }).svg : '<p class="vacio">El primer invierno todavía no empieza.</p>';
  const u60 = dias.filter((d) => d.fecha > sumarDias(hoy, -60));
  la.innerHTML = columnas({ ancho, alto: 170, unidad: 'mm por día', topeMin: 6, datos: u60.map((d) => ({ et: fechaDe(d.fecha).d === 1 || fechaDe(d.fecha).d === 15 ? fechaCorta(d.fecha) : '', v: d.lluvia, n: d.et0, t: `${DIA3[fechaDe(d.fecha).sem]} ${fechaCorta(d.fecha)}`, s: `${n1(d.lluvia)} mm|lluvia|c-lluvia\n${n1(d.et0)} mm|evapotranspiración\n${signo((d.lluvia ?? 0) - (d.et0 ?? 0))} mm|balance del día` })) });
}
