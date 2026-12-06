// The vineyard's numbers: what the season has added up (heat, winter chill, water) and how cold the nights got.
import { poner, el, tiene, n0, n1, grados, signo, fechaCorta, fechaDe, sumarDias, dos, DIA3, MES3, plural, horasMin, hhmm, colorTemp, escalaT, verD, gradosD } from '../lib/fmt.js';
import { columnas, lineas } from '../graf/barras.js';
import { dpv, deltaT } from '../lib/meteo.js';
import { indices, claseGst, claseWinkler, escalas, parecidos } from '../lib/vino.js';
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
let fuenteAqui = 'vinedo';
let cosechaAqui = (() => { try { return Number(localStorage.getItem('sereno-cosecha')) || 8; } catch { return 8; } })();

function pintarRegiones(caja, reg, ctx, clima) {
  const base = reg?.regiones.find((r) => r.id === `est:${ctx.S.e}`), aj = clima?.ajuste, conAjuste = fuenteAqui === 'vinedo' && aj && aj.tmax.some((v) => v !== null);
  // The vineyard as the station measures it: the area's normals moved by the station's own offset, month by month.
  const lleno = (v) => v.map((x, i) => x ?? v.find((y) => y !== null) ?? 0);
  const est = base && conAjuste ? { ...base, tmax: base.tmax.map((v, i) => v + lleno(aj.tmax)[i]), tmin: base.tmin.map((v, i) => v + lleno(aj.tmin)[i]) } : base;
  const otras = (reg?.regiones || []).filter((r) => !r.id.startsWith('est:') && r.cosecha);
  if (!est || otras.length < 8) { poner(caja, el('h2', { class: 'titulo', text: '¿A qué región se parece?' }), el('p', { class: 'nota', text: `Leyendo el clima de las regiones del vino (${otras.length} de ${reg?.total ?? 33}). Aparecen solas en unos minutos.` })); return; }
  const aqui = { ...indices(est, cosechaAqui), r: { ...est, nombre: 'Dos Búhos' } }, todas = otras.map((r) => ({ ...indices(r, r.cosecha), r }));
  const esc_ = escalas([aqui, ...todas]);
  parecidos(aqui, todas, esc_).forEach((p, i) => { todas[i].p = p; });
  todas.sort((a, b) => b.p - a.p);
  const top = todas.slice(0, 6), loira = todas.filter((x) => x.r.nombre.startsWith('Loira')), prom = (f) => loira.reduce((s, x) => s + f(x), 0) / loira.length;
  const opciones = el('div', { class: 'opciones', role: 'group', 'aria-label': 'Mes de cosecha aquí' }, [7, 8, 9].map((m) => el('button', { type: 'button', 'data-m': m, 'aria-pressed': String(m === cosechaAqui), text: mayus(MESES[m - 1]) })));
  opciones.addEventListener('click', (ev) => { const b = ev.target.closest('button[data-m]'); if (!b) return; cosechaAqui = Number(b.dataset.m); try { localStorage.setItem('sereno-cosecha', String(cosechaAqui)); } catch { /* fine */ } pintarRegiones(caja, reg, ctx, clima); });
  const fuente = el('div', { class: 'opciones', role: 'group', 'aria-label': 'Dos Búhos según' }, [['vinedo', 'El viñedo'], ['zona', 'La zona']].map(([id, t]) => el('button', { type: 'button', 'data-f': id, 'aria-pressed': String(id === fuenteAqui), disabled: id === 'vinedo' && !(aj && aj.tmax.some((v) => v !== null)), text: t })));
  fuente.addEventListener('click', (ev) => { const b = ev.target.closest('button[data-f]'); if (b && !b.disabled) { fuenteAqui = b.dataset.f; pintarRegiones(caja, reg, ctx, clima); } });
  const g = (v) => grados(v), mm = (v) => `${n0(v)} mm`;
  const dif = (v, mas, menos, fmt) => [el('b', { text: fmt(Math.abs(v)) }), ` ${v >= 0 ? mas : menos}`];
  const loiraTxt = loira.length ? [`Contra el Loira (promedio de ${loira.map((x) => x.r.nombre.replace('Loira: ', '')).join(', ')}): la temporada aquí es `, ...dif(aqui.gst - prom((x) => x.gst), 'más cálida', 'más fresca', (v) => gradosD(v)),
    '; en la madurez hay ', ...dif(aqui.madurez.rango - prom((x) => x.madurez.rango), 'más', 'menos', (v) => gradosD(v)), ' de diferencia entre día y noche, ', ...dif(aqui.madurez.lluvia - prom((x) => x.madurez.lluvia), 'más', 'menos', (v) => `${n0(v)} mm`),
    ' de lluvia y ', ...dif(((aqui.sol / prom((x) => x.sol)) - 1) * 100, 'más', 'menos', (v) => `${n0(v)} %`), ` de sol. El más parecido de los tres queda en el puesto ${todas.indexOf(loira.reduce((a, b) => (b.p > a.p ? b : a))) + 1} de ${todas.length}.`] : null;
  const lista = el('ul', { class: 'parecidos' }, top.map((x, i) => el('li', {},
    el('span', { class: 'p-nombre' }, el('b', { text: x.r.nombre }), el('small', { text: `cosecha en ${MESES[x.r.cosecha - 1]} · ${claseGst(x.gst).toLowerCase()} · ${g(x.gst)} en temporada` })),
    el('span', { class: 'p-barra' }, el('i', { style: `width:${x.p}%` })), el('span', { class: 'p-num', text: `${x.p} %` }))));
  const lienzo = el('div', { class: 'lienzo' });
  const fila = (x, cls = '') => el('tr', { class: cls }, el('td', { text: x.r.nombre }), el('td', { text: g(x.gst) }), el('td', { text: n0(x.gdd) }), el('td', { text: n0(x.huglin) }), el('td', { text: g(x.madurez.t) }), el('td', { text: gradosD(x.madurez.rango) }), el('td', { text: g(x.madurez.noches) }), el('td', { text: mm(x.madurez.lluvia) }), el('td', { text: n1(x.sol) }), el('td', { text: cls ? '—' : `${x.p} %` }));
  const tabla = el('details', { class: 'mas-tabla' }, el('summary', { text: `Ver las ${todas.length} regiones con sus números` }), el('div', { class: 'tabla-caja' }, el('table', { class: 'tabla regiones-t' },
    el('thead', {}, el('tr', {}, ...['Región', 'Temporada', 'Grados día', 'Huglin', 'Madurez', 'Día-noche', 'Noches', 'Lluvia', 'Sol', 'Parecido'].map((t) => el('th', { text: t })))),
    el('tbody', {}, fila(aqui, 'fuerte'), todas.map((x) => fila(x))))));
  poner(caja, el('div', { class: 'cabeza' }, el('div', {}, el('h2', { class: 'titulo', text: '¿A qué región se parece?' }),
    el('p', { class: 'bajada', text: 'El clima del viñedo contra el de 33 regiones del vino, cada una en su propio ciclo: los siete meses que terminan en su cosecha, y la madurez como los dos últimos. Elige cuándo se cosecha aquí.' })), el('div', { class: 'dos-opciones' }, opciones, fuente)),
    el('div', { class: 'cifras' },
      cifra('Temperatura de la temporada', g(aqui.gst), `${claseGst(aqui.gst)} (Jones)`), cifra('Grados día', n0(aqui.gdd), `${claseWinkler(aqui.gdd)} de Winkler`),
      cifra('Índice de Huglin', n0(aqui.huglin), aqui.huglin < 1800 ? 'frío' : aqui.huglin < 2100 ? 'templado' : aqui.huglin < 2400 ? 'templado cálido' : aqui.huglin < 3000 ? 'cálido' : 'muy cálido'),
      cifra('Madurez', g(aqui.madurez.t), `${gradosD(aqui.madurez.rango)} entre día y noche · noches de ${g(aqui.madurez.noches)}`)),
    el('h3', { class: 'subtitulo', text: 'Las más parecidas' }), el('p', { class: 'nota', style: 'margin:-4px 0 10px', text: 'El porcentaje es relativo: 100 sería el mismo clima y 0 la región menos parecida de todas.' }), lista,
    loiraTxt ? el('p', { class: 'nota loira' }, loiraTxt) : null,
    el('h3', { class: 'subtitulo', text: 'Calor de la temporada contra diferencia entre día y noche en la madurez' }), lienzo,
    el('p', { class: 'nota', text: 'A la derecha, temporadas más cálidas; arriba, madureces con más diferencia entre el día y la noche, que guardan la acidez y el color. El tamaño del punto es la lluvia de la madurez.' }),
    tabla,
    el('p', { class: 'nota', style: 'margin-top:10px', text: `Todas las regiones con la misma fuente: NASA POWER, promedios de 2001 a 2020 en una malla de unos 50 km. Dos Búhos: ${conAjuste ? 'el viñedo, es decir la zona corregida mes a mes con lo que mide la estación (sus noches salen más frías)' : 'la zona, igual que las demás, sin la corrección de la estación'}. Se comparan climas de zona: la ladera, el suelo y la altura de cada finca cambian mucho. Sol: radiación media, kWh/m² al día.` }));
  dispersion(lienzo, aqui, todas, top);
}

function dispersion(caja, aqui, todas, top) {
  const ancho = caja.clientWidth || 320, alto = ancho < 520 ? 300 : 380, ml = 40, mr = 14, mt = 16, mb = 34, w = ancho - ml - mr, h = alto - mt - mb, puntos = [aqui, ...todas];
  const ex = escalaT(escala, Math.min(...puntos.map((x) => x.gst)) - 0.5, Math.max(...puntos.map((x) => x.gst)) + 0.5, 5), ey = escala(Math.min(...puntos.map((x) => x.madurez.rango)) - 0.5, Math.max(...puntos.map((x) => x.madurez.rango)) + 0.5, 4);
  const x = (v) => ml + ((v - ex.min) / (ex.max - ex.min)) * w, y = (v) => mt + h - ((v - ey.min) / (ey.max - ey.min)) * h, rr = (mm) => 3 + Math.min(9, Math.sqrt(mm) * 0.55);
  let s = `<svg width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" role="group" aria-label="Regiones por calor de la temporada y diferencia entre día y noche">`;
  for (const [a, b, t] of [[13, 15, 'Fresco'], [15, 17, 'Intermedio'], [17, 19, 'Cálido'], [19, 21, 'Caluroso'], [21, 24, 'Muy caluroso']]) { const xa = Math.max(ml, x(a)), xb = Math.min(ml + w, x(b)); if (xb - xa > 4) s += `<rect class="${(a / 2) % 2 ? 'jones-a' : 'jones-b'}" x="${xa.toFixed(1)}" y="${mt}" width="${(xb - xa).toFixed(1)}" height="${h}"/>${xb - xa > 46 ? `<text class="tira-nota" x="${((xa + xb) / 2).toFixed(1)}" y="${mt + 11}" text-anchor="middle">${t}</text>` : ''}`; }
  for (const v of ex.pasos) s += `<text class="tira-eje" x="${x(v).toFixed(1)}" y="${alto - 18}" text-anchor="middle">${ex.etiqueta(v)}</text>`;
  for (const v of ey.pasos) s += `<line class="tira-rej" x1="${ml}" x2="${ml + w}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text class="tira-eje" x="${ml - 6}" y="${(y(v) + 3.5).toFixed(1)}" text-anchor="end">${n0(verD(v))}°</text>`;
  s += `<text class="tira-eje" x="${ml + w}" y="${alto - 4}" text-anchor="end">temperatura media de la temporada →</text>`;
  const marcados = new Set(top.slice(0, ancho < 520 ? 4 : 6).map((p) => p.r.id));
  for (const p of todas) {
    const cx = x(p.gst), cy = y(p.madurez.rango);
    s += `<circle class="reg-punto${marcados.has(p.r.id) ? ' cerca' : ''}${p.r.nombre.startsWith('Loira') ? ' loira' : ''}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rr(p.madurez.lluvia).toFixed(1)}"/>`;
  }
  // Labels for the closest and the Loire, pushed apart vertically when they would touch.
  const etiquetas = todas.filter((p) => marcados.has(p.r.id) || p.r.nombre.startsWith('Loira')).map((p) => ({ x: x(p.gst), y: y(p.madurez.rango), t: p.r.nombre.replace('Loira: ', 'Loira · ').replace(/ \(.*\)/, '') })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < etiquetas.length; i++) for (let j = 0; j < i; j++) if (Math.abs(etiquetas[i].x - etiquetas[j].x) < 90 && Math.abs((etiquetas[i].ye ?? etiquetas[i].y) - (etiquetas[j].ye ?? etiquetas[j].y)) < 13) etiquetas[i].ye = (etiquetas[j].ye ?? etiquetas[j].y) + 13;
  for (const e of etiquetas) { const der = e.x < ml + w - 100; s += `<text class="reg-et" x="${(e.x + (der ? 9 : -9)).toFixed(1)}" y="${((e.ye ?? e.y) + 4).toFixed(1)}" text-anchor="${der ? 'start' : 'end'}">${esc(e.t)}</text>`; }
  const ax = x(aqui.gst), ay = y(aqui.madurez.rango);
  s += `<path class="reg-aqui" d="M${ax.toFixed(1)} ${(ay - 9).toFixed(1)}l2.6 6 6.4 .5-4.900 4.200 1.500 6.300-5.600-3.400-5.600 3.400 1.500-6.300-4.900-4.200 6.400-.5z"/><text class="reg-et aqui" x="${(ax + 11).toFixed(1)}" y="${(ay - 8).toFixed(1)}">Dos Búhos</text>`;
  for (const p of puntos) s += `<circle class="toque" tabindex="0" cx="${x(p.gst).toFixed(1)}" cy="${y(p.madurez.rango).toFixed(1)}" r="12" data-t="${esc(p.r.nombre)}" data-s="${esc(`${grados(p.gst)}|temporada|${colorTemp(p.gst)}\n${gradosD(p.madurez.rango)}|entre día y noche en la madurez\n${n0(p.madurez.lluvia)} mm|lluvia en la madurez|c-lluvia\n${n1(p.sol)} kWh/m²|sol al día|c-solar${p.p !== undefined ? `\n${p.p} %|parecido con Dos Búhos` : ''}`)}" aria-label="${esc(p.r.nombre)}"/>`;
  caja.innerHTML = `${s}</svg>`;
}
