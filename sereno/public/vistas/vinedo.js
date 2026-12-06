// The vineyard's numbers: what the season has added up (heat, winter chill, water) and how cold the nights got.
import { poner, el, tiene, n0, n1, grados, signo, fechaCorta, fechaDe, sumarDias, dos, DIA3, MES3, plural, horasMin, hhmm, colorTemp, escalaT, verD, gradosD } from '../lib/fmt.js';
import { columnas, lineas } from '../graf/barras.js';
import { dpv, deltaT } from '../lib/meteo.js';
import { indices, claseGst, claseNoches, escalas, parecidos } from '../lib/vino.js';
import { escala } from '../graf/tira.js';
import { esc, MESES, mayus } from '../lib/fmt.js';

const cifra = (et, valor, sub) => el('div', { class: 'cifra' }, el('p', { class: 'et', text: et }), el('p', { class: 'val' }, valor), sub ? el('p', { class: 'sub' }, sub) : null);
const suma = (v) => v.filter(tiene).reduce((a, b) => a + b, 0);
const INI = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
const diaAnio = (iso) => INI[Number(iso.slice(5, 7)) - 1] + Number(iso.slice(8, 10)) - 1;

export async function pintar(caja, ctx, _p, vigente) {
  const [diario, clima, pron, reg] = await Promise.all([ctx.pedir('diario'), ctx.pedir('clima').catch(() => null), ctx.pedir('pronostico').catch(() => null), ctx.pedir('regiones').catch(() => null)]);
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
  const lg = el('div', { class: 'lienzo' }), lf = el('div', { class: 'lienzo' }), la = el('div', { class: 'lienzo' }), bloqueRegiones = el('section', { class: 'bloque' });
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
    bloqueRegiones,
    bloque('El calor que suma la temporada', 'Grados día sobre 10 °C acumulados desde el 1 de enero: cada año de la estación y, con rayas, un año normal.', lg, el('div', { class: 'leyenda' }, el('span', {}, el('i', { class: 'c-temp' }), anio), el('span', {}, el('i', { class: 'c-fondo' }), 'Años anteriores'), clima?.clima ? el('span', {}, el('i', { class: 'c-normal' }), 'Un año normal') : null)),
    bloque('El frío del invierno', 'Horas entre 0 y 7.2 °C acumuladas desde el 1 de noviembre, invierno por invierno.', lf),
    bloque('El agua: lo que llovió y lo que se fue', `Lluvia y evapotranspiración de referencia (FAO-56) de los últimos 60 días. ${diario.factor_sol < 0.97 || diario.factor_sol > 1.03 ? `El sensor de sol marca ${n0(diario.factor_sol * 100)} % de lo que da un cielo despejado en sus días más claros; se corrige antes de calcular.` : ''}`, la,
      el('div', { class: 'leyenda' }, el('span', {}, el('i', { class: 'c-lluvia' }), 'Lluvia'), el('span', {}, el('i', { class: 'rg-pron-i' }), 'Evapotranspiración del día'))),
    bloque('Las noches de helada', heladas.length ? null : 'La estación todavía no ha medido ninguna.', heladas.length ? el('ul', { class: 'frio-lista' }, heladas.slice(0, 40).map((d) => el('li', {}, el('span', {}, `${DIA3[fechaDe(d.fecha).sem]} ${fechaCorta(d.fecha)} `, el('small', { text: d.fecha.slice(0, 4) })), el('span', {}, el('b', { text: grados(d.tmin) }), el('small', { text: tiene(d.helada_h) ? ` · ${horasMin(d.helada_h)} bajo cero` : '' }))))) : null));

  pintarRegiones(bloqueRegiones, reg, ctx, clima);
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

// ---- Which wine regions this climate is like ----
let fuenteAqui = 'vinedo', modoAqui = 'madurez';
const leer = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, guardar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* fine */ } };
let cosechaAqui = Number(leer('sereno-cosecha', 8)) || 8, elegidaAqui = leer('sereno-region', null);
const VECINO_KM = 400;
const km = (a, b) => { const r = Math.PI / 180, x = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2; return 12_742 * Math.asin(Math.sqrt(x)); };
const corto = (n) => n.replace('Loira: ', 'Loira · ').replace(/ \(.*\)/, '');

function pintarRegiones(caja, reg, ctx, clima) {
  const base = reg?.regiones.find((r) => r.id === `est:${ctx.S.e}`), aj = clima?.ajuste, hayAjuste = !!(aj && aj.tmax.some((v) => v !== null)), conAjuste = fuenteAqui === 'vinedo' && hayAjuste;
  // The vineyard as the station measures it: the area's normals moved by the station's own offset, month by month.
  const lleno = (v) => v.map((x) => x ?? v.find((y) => y !== null) ?? 0), dmax = conAjuste ? lleno(aj.tmax) : null, dmin = conAjuste ? lleno(aj.tmin) : null;
  const est = base && conAjuste ? { ...base, tmax: base.tmax.map((v, i) => v + dmax[i]), tmin: base.tmin.map((v, i) => v + dmin[i]) } : base;
  const otras = (reg?.regiones || []).filter((r) => !r.id.startsWith('est:') && r.cosecha);
  if (!est || otras.length < 8) { poner(caja, el('h2', { class: 'titulo', text: '¿A qué región se parece?' }), el('p', { class: 'nota', text: `Leyendo el clima de las regiones del vino (${otras.length} de ${reg?.total ?? 33}). Aparecen solas en unos minutos.` })); return; }
  const aqui = { ...indices(est, cosechaAqui, dmin, dmax), r: { ...est, nombre: 'Dos Búhos' } }, todas = otras.map((r) => ({ ...indices(r, r.cosecha), r, km: km(base, r) }));
  parecidos(aqui, todas, escalas([aqui, ...todas], modoAqui), modoAqui).forEach((p, i) => { todas[i].p = p; });
  todas.sort((a, b) => b.p - a.p);
  // Neighbours share the weather by being next door; they are listed apart so they don't crowd the answer.
  const lejos = todas.filter((x) => x.km > VECINO_KM), vecinos = todas.filter((x) => x.km <= VECINO_KM), top = lejos.slice(0, 6);
  const loiras = todas.filter((x) => x.r.nombre.startsWith('Loira'));
  const elegida = todas.find((x) => x.r.id === elegidaAqui) || loiras[0] || top[0];
  const rehacer = () => pintarRegiones(caja, reg, ctx, clima);
  const grupo = (etq, lista, actual, clave, alCambiar) => { const g = el('div', { class: 'opciones', role: 'group', 'aria-label': etq }, lista.map(([v, t, off]) => el('button', { type: 'button', 'data-v': v, 'aria-pressed': String(String(v) === String(actual)), disabled: !!off, text: t })));
    g.addEventListener('click', (ev) => { const b = ev.target.closest('button[data-v]'); if (b && !b.disabled) { alCambiar(b.dataset.v); rehacer(); } }); return g; };
  const controles = el('div', { class: 'dos-opciones' },
    grupo('Mes de cosecha aquí', [7, 8, 9].map((m) => [m, mayus(MESES[m - 1])]), cosechaAqui, 'm', (v) => { cosechaAqui = Number(v); guardar('sereno-cosecha', v); }),
    grupo('Comparar', [['madurez', 'En la madurez'], ['temporada', 'Toda la temporada']], modoAqui, 'c', (v) => { modoAqui = v; }),
    grupo('Dos Búhos según', [['vinedo', 'El viñedo', !hayAjuste], ['zona', 'La zona']], fuenteAqui, 'f', (v) => { fuenteAqui = v; }));
  const g = (v) => grados(v), mm = (v) => `${n0(v)} mm`, dd = (v) => (tiene(v) ? n0(v) : '—');
  const m = aqui.madurez;

  // ---- The vineyard's own numbers ----
  const cifras = el('div', { class: 'cifras' },
    cifra('Madurez', g(m.t), `máximas de ${g(m.max)} · los dos meses antes de cosechar`),
    cifra('Noches de la cosecha', g(m.noches), `${claseNoches(m.noches)} (Tonietto)`),
    cifra('Día contra noche', gradosD(m.rango), 'oscilación media en la madurez'),
    cifra('Lluvia en la madurez', mm(m.lluvia), tiene(m.dlluvia) ? `${n0(m.dlluvia)} días con lluvia` : 'en los dos meses'),
    cifra(`Tardes de ${grados(30, 0)} o más`, dd(m.d30), 'días en la madurez'),
    cifra('UV en la madurez', tiene(m.uv) ? n1(m.uv) : '—', tiene(m.uv) ? 'índice medio del día' : 'llega con la próxima lectura'),
    cifra('Temporada', g(aqui.gst), `${claseGst(aqui.gst)} (Jones) · Huglin ${n0(aqui.huglin)}`),
    cifra('Heladas', dd(aqui.heladas), tiene(aqui.heladasAnio) ? `en la temporada · ${n0(aqui.heladasAnio)} al año` : 'días en la temporada'));

  // ---- Most alike ----
  const fila = (x) => el('li', { class: x === elegida ? 'elegida' : '' }, el('button', { type: 'button', 'data-r': x.r.id },
    el('span', { class: 'p-nombre' }, el('b', { text: x.r.nombre }), el('small', { text: `cosecha en ${MESES[x.r.cosecha - 1]} · madurez ${g(x.madurez.t)} · noches ${g(x.madurez.noches)}` })),
    el('span', { class: 'p-barra' }, el('i', { style: `width:${x.p}%` })), el('span', { class: 'p-num', text: `${x.p}` })));
  const lista = el('ul', { class: 'parecidos' }, top.map(fila));
  const chips = el('div', { class: 'chips' }, [...new Set([...loiras, ...top.slice(0, 3), elegida])].map((x) => el('button', { type: 'button', 'data-r': x.r.id, 'aria-pressed': String(x === elegida), text: corto(x.r.nombre) })),
    el('select', { 'aria-label': 'Otra región' }, el('option', { value: '', text: 'Otra…' }), [...todas].sort((a, b) => a.r.nombre.localeCompare(b.r.nombre)).map((x) => el('option', { value: x.r.id, text: x.r.nombre }))));
  const elegir = (id) => { if (!id) return; elegidaAqui = id; guardar('sereno-region', id); rehacer(); };
  caja.onclick = (ev) => { const b = ev.target.closest('button[data-r]'); if (b) elegir(b.dataset.r); };
  chips.querySelector('select').addEventListener('change', (ev) => elegir(ev.target.value));

  // ---- One region against the vineyard, in words ----
  const o = elegida, om = o.madurez, dif = (v, mas, menos, fmt) => [el('b', { text: fmt(Math.abs(v)) }), ` ${v >= 0 ? mas : menos}`];
  const frase = el('p', { class: 'comparacion' }, `Contra ${o.r.nombre}: en la madurez aquí hace `, ...dif(m.t - om.t, 'más calor', 'más fresco', gradosD),
    ', las noches de la cosecha van ', Math.abs(m.noches - om.noches) < 1 ? el('b', { text: 'casi iguales' }) : dif(m.noches - om.noches, 'más templadas', 'más frías', gradosD),
    ' y la diferencia entre día y noche es ', ...dif(m.rango - om.rango, 'mayor', 'menor', gradosD), '. Llueve ',
    om.lluvia > 5 ? el('b', { text: `${n1(m.lluvia / om.lluvia)} veces` }) : el('b', { text: mm(m.lluvia) }), om.lluvia > 5 ? ' lo de allá en esos meses' : ' (allá casi nada)',
    tiene(m.uv) && tiene(om.uv) ? [', y el UV es ', el('b', { text: `${n1(m.uv / om.uv)} veces` }), ' el de allá'] : [', con ', ...dif(((m.sol / om.sol) - 1) * 100, 'más', 'menos', (v) => `${n0(v)} %`), ' de sol'],
    '. En toda la temporada aquí es ', ...dif(aqui.gst - o.gst, 'más cálido', 'más fresco', gradosD), '.');

  // ---- Where each number falls, and the cycle side by side ----
  const tiras = el('div', { class: 'lienzo' }), ciclo = el('div', { class: 'lienzo' });
  const tabla = el('details', { class: 'mas-tabla' }, el('summary', { text: `Ver las ${todas.length} regiones con sus números` }), el('div', { class: 'tabla-caja' }, el('table', { class: 'tabla regiones-t' },
    el('thead', {}, el('tr', {}, ...['Región', 'Madurez', 'Noches', 'Día-noche', 'Lluvia madurez', '≥30° madurez', 'UV', 'Temporada', 'Huglin', 'Heladas', 'Parecido'].map((t) => el('th', { text: t })))),
    el('tbody', {}, [aqui, ...todas].map((x) => el('tr', { class: x === aqui ? 'fuerte' : '' }, el('td', { text: x === aqui ? 'Dos Búhos' : x.r.nombre }), el('td', { text: g(x.madurez.t) }), el('td', { text: g(x.madurez.noches) }), el('td', { text: gradosD(x.madurez.rango) }),
      el('td', { text: mm(x.madurez.lluvia) }), el('td', { text: dd(x.madurez.d30) }), el('td', { text: tiene(x.madurez.uv) ? n1(x.madurez.uv) : '—' }), el('td', { text: g(x.gst) }), el('td', { text: n0(x.huglin) }), el('td', { text: dd(x.heladas) }), el('td', { text: x === aqui ? '—' : `${x.p}${x.km <= VECINO_KM ? ' · vecino' : ''}` })))))));

  poner(caja, el('div', { class: 'cabeza' }, el('div', {}, el('h2', { class: 'titulo', text: '¿A qué región se parece?' }),
    el('p', { class: 'bajada', text: 'Cada región en su propio ciclo: la madurez son los dos meses antes de su cosecha, cuando se deciden la acidez, el color y los aromas. Por eso es la comparación de entrada.' })), controles),
    cifras,
    el('h3', { class: 'subtitulo', text: modoAqui === 'madurez' ? 'Las más parecidas en la madurez' : 'Las más parecidas en toda la temporada' }),
    el('p', { class: 'nota', style: 'margin:-4px 0 10px', text: `De 0 a 100, relativo: 100 sería el mismo clima y 0 la región menos parecida. ${vecinos.length ? `Sin contar a ${vecinos.map((x) => `${corto(x.r.nombre)} (${x.p})`).join(', ')}, que se parece por estar al lado.` : ''} Toca una para compararla abajo.` }), lista,
    el('h3', { class: 'subtitulo', text: 'Comparar con' }), chips, frase,
    el('h3', { class: 'subtitulo', text: 'Dónde cae cada número' }), tiras,
    el('div', { class: 'leyenda' }, el('span', {}, el('i', { class: 'c-aqui' }), 'Dos Búhos'), el('span', {}, el('i', { class: 'c-otra' }), corto(o.r.nombre)), el('span', {}, el('i', { class: 'c-resto' }), 'Las demás regiones')),
    el('h3', { class: 'subtitulo', text: 'El ciclo, mes a mes hasta la cosecha' }), ciclo,
    el('div', { class: 'leyenda' }, el('span', {}, el('i', { class: 'c-aqui' }), 'Dos Búhos: mínima a máxima, y la media'), el('span', {}, el('i', { class: 'c-otra' }), corto(o.r.nombre)), el('span', {}, el('i', { class: 'c-madurez' }), 'Madurez')),
    tabla,
    el('p', { class: 'nota', style: 'margin-top:10px', text: `Fuente para todas: NASA POWER, 2001 a 2020, llevada a la altura de los viñedos de cada región. Dos Búhos: ${conAjuste ? 'el viñedo, la zona corregida mes a mes con lo que mide la estación' : 'la zona, sin la corrección de la estación'}. La lluvia de la malla es poco fiable en montaña (Salta, Uco). Clima de zona: la ladera y el suelo de cada finca cambian mucho.` }));
  pintarTiras(tiras, aqui, o, todas);
  pintarCiclo(ciclo, est, cosechaAqui, o.r, aqui, o);
}

/** One row per key number: every region as a dot, the vineyard and the chosen region marked. */
function pintarTiras(caja, aqui, otra, todas) {
  const filas = [
    ['Temperatura en la madurez', (x) => x.madurez.t, grados], ['Noches de la cosecha', (x) => x.madurez.noches, grados], ['Día contra noche en la madurez', (x) => x.madurez.rango, gradosD],
    ['Lluvia en la madurez', (x) => x.madurez.lluvia, (v) => `${n0(v)} mm`], [`Tardes de ${grados(30, 0)} o más en la madurez`, (x) => x.madurez.d30, (v) => `${n0(v)} días`],
    ['UV en la madurez', (x) => x.madurez.uv, (v) => n1(v)], ['Sol en la madurez', (x) => x.madurez.sol, (v) => `${n1(v)} kWh`],
    ['Temperatura de la temporada', (x) => x.gst, grados], ['Heladas en la temporada', (x) => x.heladas, (v) => `${n0(v)} días`],
  ].filter(([, f]) => tiene(f(aqui)));
  const ancho = caja.clientWidth || 320, ml = 8, mr = 8, w = ancho - ml - mr, alto = 50, H = filas.length * alto + 8;
  let s = `<svg width="${ancho}" height="${H}" viewBox="0 0 ${ancho} ${H}" role="group" aria-label="Dónde cae Dos Búhos entre las regiones en cada número">`;
  filas.forEach(([nombre, f, fmt], k) => {
    const v = [aqui, ...todas].map(f).filter(tiene), lo = Math.min(...v), hi = Math.max(...v), x = (y) => ml + ((y - lo) / (hi - lo || 1)) * w, y0 = k * alto + 34;
    s += `<text class="tiras-nombre" x="${ml}" y="${y0 - 16}">${esc(nombre)}</text><text class="tiras-val" x="${ml + w}" y="${y0 - 16}" text-anchor="end"><tspan class="t-aqui">${esc(fmt(f(aqui)))}</tspan>${tiene(f(otra)) ? `<tspan class="t-sep"> · </tspan><tspan class="t-otra">${esc(fmt(f(otra)))}</tspan>` : ''}</text>`;
    s += `<line class="tiras-eje" x1="${ml}" x2="${ml + w}" y1="${y0}" y2="${y0}"/>`;
    for (const r of todas) { if (r === otra || !tiene(f(r))) continue; s += `<circle class="tiras-p toque" cx="${x(f(r)).toFixed(1)}" cy="${y0}" r="4" data-t="${esc(r.r.nombre)}" data-s="${esc(`${fmt(f(r))}|${nombre.toLowerCase()}`)}"/>`; }
    if (tiene(f(otra))) s += `<circle class="tiras-otra toque" cx="${x(f(otra)).toFixed(1)}" cy="${y0}" r="6.5" data-t="${esc(otra.r.nombre)}" data-s="${esc(`${fmt(f(otra))}|${nombre.toLowerCase()}`)}"/>`;
    s += `<circle class="tiras-aqui toque" cx="${x(f(aqui)).toFixed(1)}" cy="${y0}" r="7.5" data-t="Dos Búhos" data-s="${esc(`${fmt(f(aqui))}|${nombre.toLowerCase()}`)}"/>`;
  });
  caja.innerHTML = `${s}</svg>`;
}

/** The seven months up to each harvest, side by side: low-to-high band, mean line, rain under it. */
function pintarCiclo(caja, est, cosechaA, rb, a, b) {
  const ancho = caja.clientWidth || 320, ml = 34, mr = 8, mt = 10, hT = 190, hL = 70, gap = 30, H = mt + hT + gap + hL + 34, w = ancho - ml - mr, n = 7, banda = w / n;
  const meses = (c) => Array.from({ length: n }, (_, k) => (c - 1 - (n - 1) + k + 24) % 12), ma = meses(cosechaA), mb = meses(rb.cosecha);
  const vals = [...ma.flatMap((m) => [est.tmax[m], est.tmin[m]]), ...mb.flatMap((m) => [rb.tmax[m], rb.tmin[m]])];
  const e = escalaT(escala, Math.min(...vals) - 1, Math.max(...vals) + 1, 4), y = (v) => mt + hT - ((v - e.min) / (e.max - e.min)) * hT;
  const lluv = [...ma.map((m) => est.rain[m] * 30.4), ...mb.map((m) => rb.rain[m] * 30.4)], topeL = Math.max(60, ...lluv), yl = (v) => mt + hT + gap + hL - (v / topeL) * hL;
  const cx = (k) => ml + banda * (k + 0.5);
  let s = `<svg width="${ancho}" height="${H}" viewBox="0 0 ${ancho} ${H}" role="group" aria-label="Los siete meses hasta la cosecha, Dos Búhos contra ${esc(rb.nombre)}">`;
  s += `<rect class="ciclo-madurez" x="${ml + banda * 5}" y="${mt}" width="${banda * 2}" height="${hT + gap + hL}" rx="6"/>`;
  for (const v of e.pasos) s += `<line class="${v === 0 ? 'tira-cero' : 'tira-rej'}" x1="${ml}" x2="${ml + w}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text class="tira-eje" x="${ml - 6}" y="${(y(v) + 3.5).toFixed(1)}" text-anchor="end">${e.etiqueta(v)}</text>`;
  const serie = (r, ms, cls, dx) => {
    const arriba = ms.map((m, k) => `${(cx(k) + dx).toFixed(1)} ${y(r.tmax[m]).toFixed(1)}`), abajo = ms.map((m, k) => `${(cx(k) + dx).toFixed(1)} ${y(r.tmin[m]).toFixed(1)}`).reverse();
    let t = `<path class="ciclo-banda ${cls}" d="M${arriba.join('L')}L${abajo.join('L')}z"/><path class="ciclo-linea ${cls}" d="M${ms.map((m, k) => `${(cx(k) + dx).toFixed(1)} ${y((r.tmax[m] + r.tmin[m]) / 2).toFixed(1)}`).join('L')}"/>`;
    ms.forEach((m, k) => { const bw = Math.min(14, banda * 0.3), ll = r.rain[m] * 30.4; t += `<rect class="ciclo-lluvia ${cls}" x="${(cx(k) + dx * 2.2 - bw / 2).toFixed(1)}" y="${yl(ll).toFixed(1)}" width="${bw.toFixed(1)}" height="${(mt + hT + gap + hL - yl(ll)).toFixed(1)}" rx="2"/>`; });
    return t;
  };
  s += serie(rb, mb, 'otra', 3) + serie(est, ma, 'aqui', -3);
  s += `<text class="tira-eje" x="${ml}" y="${mt + hT + gap - 8}">Lluvia del mes, mm</text><line class="tira-base" x1="${ml}" x2="${ml + w}" y1="${mt + hT + gap + hL}" y2="${mt + hT + gap + hL}"/>`;
  for (let k = 0; k < n; k++) {
    const t = `${MES3[ma[k]]} · ${MES3[mb[k]]}`;
    s += `<text class="ciclo-mes" x="${cx(k).toFixed(1)}" y="${H - 18}" text-anchor="middle"><tspan class="t-aqui">${MES3[ma[k]]}</tspan></text><text class="ciclo-mes" x="${cx(k).toFixed(1)}" y="${H - 4}" text-anchor="middle"><tspan class="t-otra">${MES3[mb[k]]}</tspan></text>`;
    const da = `${grados(est.tmin[ma[k]])} a ${grados(est.tmax[ma[k]])}|Dos Búhos, ${MESES[ma[k]]}\n${n0(est.rain[ma[k]] * 30.4)} mm|lluvia`, db = `${grados(rb.tmin[mb[k]])} a ${grados(rb.tmax[mb[k]])}|${rb.nombre}, ${MESES[mb[k]]}\n${n0(rb.rain[mb[k]] * 30.4)} mm|lluvia`;
    s += `<rect class="toque" x="${(ml + banda * k).toFixed(1)}" y="${mt}" width="${banda.toFixed(1)}" height="${hT + gap + hL}" fill="transparent" data-t="${esc(k === 6 ? 'Mes de cosecha' : `${6 - k} ${6 - k === 1 ? 'mes' : 'meses'} antes de cosechar`)}" data-s="${esc(`${da}\n${db}`)}"/>`;
    void t;
  }
  caja.innerHTML = `${s}</svg>`;
}
