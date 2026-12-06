// Now: the reading in words and in instruments, the sky of today, and the timeline that runs from what was
// measured into what is forecast.
import { poner, el, tiene, n0, n1, grados, signo, hhmm, isoDe, medianoche, fechaLarga, fechaCorta, fechaMedia, mayus, horasMin, hace, colorTemp, diaCorto, sumarDias, DIAS, fechaDe, gradosD, signoD, unidadTemp } from '../lib/fmt.js';
import { escenaCielo, datosCielo } from '../graf/cielo.js';
import { brujula, barometro, higrometro, pluviometro, solar, termometro, lunaGrande, sinoptico } from '../graf/instrumentos.js';
import { tira, COL_MEDIDO as O, COL_PRONOSTICO as P } from '../graf/tira.js';
import { beaufort, rumbo, dpv } from '../lib/meteo.js';
import { sol, luna, cieloDespejado } from '../lib/astro.js';

const TRAMOS = { '48h': [24, 24, '48 horas'], '5d': [48, 72, '5 días'], '9d': [72, 144, '9 días'] };
let tramo = null;
const FRASES = { despejado: 'Despejado', 'poco-nublado': 'Poco nublado', 'medio-nublado': 'Medio nublado', nublado: 'Nublado', niebla: 'Niebla', viento: 'Ventoso', llovizna: 'Llovizna', lluvia: 'Lluvia', aguacero: 'Aguacero', nieve: 'Nieve', tormenta: 'Tormenta' };
const copo = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500v19M3.800 7.200l16.400 9.600M3.800 16.800l16.400-9.600M12 6.500l-2.300-2M12 6.500l2.300-2M12 17.500l-2.300 2M12 17.500l2.300 2"/></svg>';

/** The reading in a sentence: the sky, then the wind. */
function frase(l, nub, deDia) {
  if (l.rain_rate_mmh > 0) return `Llueve: ${n1(l.rain_rate_mmh)} mm por hora.`;
  const t = l.temp_c, v = l.wind_kmh ?? 0, r = l.gust_kmh ?? 0, de = rumbo(l.wind_dir)?.palabra;
  const cielo = tiene(nub) ? (nub < 0.15 ? 'Despejado' : nub < 0.4 ? 'Poco nublado' : nub < 0.75 ? 'Medio nublado' : 'Nublado') : deDia ? null : tiene(t) ? (t < 8 ? 'Noche fría' : t < 15 ? 'Noche fresca' : 'Noche templada') : null;
  const viento = v < 2 ? 'en calma' : r >= 40 ? `con rachas de ${n0(r)} km/h` : `con ${beaufort(v).nombre.toLowerCase()}${de ? ` del ${de}` : ''}`;
  const cabeza = tiene(t) && t <= 0 ? `Helando${cielo && !cielo.startsWith('Noche') ? `, ${cielo.toLowerCase()}` : ''}` : cielo || (deDia ? 'De día' : 'De noche');
  return `${cabeza}${v < 2 ? ' y ' : ', '}${viento}.`;
}
const lapso = (s) => { const a = Math.abs(Math.round(s)); return a < 60 ? `${a} s` : `${Math.floor(a / 60)} min ${a % 60} s`; };
const madrugada = (iso) => { const f = fechaDe(iso); return `${DIAS[f.sem]} ${f.d}`; };

export async function pintar(caja, ctx, _partes, vigente) {
  const a = ctx.S.ahora, l = a?.lectura, e = ctx.sitio();
  if (!l || !e) { poner(caja, el('p', { class: 'vacio', text: 'Todavía no llega la primera lectura de la estación. Llega sola en unos minutos.' })); return; }
  if (!tramo) tramo = window.innerWidth < 720 ? '48h' : '5d';
  const ahora = a.ahora, hoy = a.hoy, m0 = medianoche(hoy), [atras, adelante] = TRAMOS[tramo];
  const desde = Math.floor((ahora - atras * 3600) / 300) * 300;
  const [serie, pron, clima] = await Promise.all([ctx.pedir(`serie?desde=${desde}`), ctx.pedir('pronostico').catch(() => null), ctx.pedir('clima').catch(() => null)]);
  if (!vigente()) return;
  const k = a.sol?.k || 1, nubes = ctx.hacerNubes(serie, pron, e, k), sAhora = sol(l.ts, e.lat, e.lon), deDia = sAhora.alt > 0, nub = nubes(l.ts), normal = ctx.normalDe(clima, hoy), d = a.dia || {};
  const cielo = datosCielo(ahora, m0, e.lat, e.lon), hasta = ahora + adelante * 3600;

  // ---- Frost ahead (or right now) ----
  const avisos = [];
  if (tiene(l.temp_c) && l.temp_c <= 0.5) avisos.push(el('a', { class: 'aviso-helada', href: '#/pronostico', html: copo }, el('div', {}, el('b', { text: `Está helando: ${grados(l.temp_c)} ahora.` }), el('span', { text: `Punto de rocío ${grados(l.dewpt_c)}, viento ${n0(l.wind_kmh)} km/h.` }))));
  const frias = (pron?.heladas || []).filter((h) => h.fecha <= sumarDias(hoy, 4));
  if (frias.length) {
    const h = frias.find((x) => x.nivel === 'helada') || frias[0], otras = frias.filter((x) => x !== h), aj = pron.ajuste;
    avisos.push(el('a', { class: `aviso-helada ${h.nivel}`, href: '#/pronostico', html: copo }, el('div', {},
      el('b', { text: `${h.nivel === 'helada' ? 'Helada en el pronóstico' : 'Riesgo de helada'}: madrugada del ${madrugada(h.fecha)}, ${grados(h.min)}${h.a_las ? ` hacia las ${hhmm(h.a_las)}` : ''}.` }),
      el('span', { text: `${aj?.listo ? `El modelo dice ${grados(h.min_modelo)}; aquí ha salido ${gradosD(aj.sesgo_min)} más frío en ${aj.noches} noches medidas.` : 'Todavía sin corregir con la estación: Sereno lo afina en unos días.'}${otras.length ? ` También: ${otras.map((x) => `${diaCorto(medianoche(x.fecha) + 60)} (${grados(x.min)})`).join(', ')}.` : ''}` }))));
  }

  // ---- The readout ----
  const sens = tiene(l.temp_c) && tiene(l.wind_chill_c) && l.wind_chill_c <= l.temp_c - 1 ? l.wind_chill_c : tiene(l.temp_c) && tiene(l.heat_index_c) && l.heat_index_c >= l.temp_c + 1 ? l.heat_index_c : null;
  const datos = [];
  datos.push(el('p', {}, tiene(sens) ? ['Se siente como ', el('b', { text: grados(sens) }), ' · '] : null, 'Rocío ', el('b', { text: grados(l.dewpt_c) }), ' · humedad ', el('b', { text: `${n0(l.humidity)} %` })));
  if (tiene(d.temp_min_c) && tiene(d.temp_max_c)) datos.push(el('p', {}, 'Hoy ', el('span', { class: 'baja', text: '↓ ' }), el('b', { text: grados(d.temp_min_c) }), d.temp_min_at ? ` a las ${hhmm(d.temp_min_at)}` : '', ' · ', el('span', { class: 'sube', text: '↑ ' }), el('b', { text: grados(d.temp_max_c) }), d.temp_max_at ? ` a las ${hhmm(d.temp_max_at)}` : ''));
  if (normal && tiene(normal.max)) {
    const hora = (ahora - m0) / 3600, dMax = hora >= 16 && tiene(d.temp_max_c) ? d.temp_max_c - normal.max : null, dMin = hora >= 8 && tiene(d.temp_min_c) ? d.temp_min_c - normal.min : null;
    const cmp = (v, que) => (Math.abs(v) < 0.5 ? `la ${que} en lo normal` : `la ${que} ${gradosD(Math.abs(v))} ${v > 0 ? 'sobre' : 'bajo'} lo normal`);
    datos.push(el('p', {}, `Normal del ${fechaCorta(hoy)}: `, el('b', { text: `${grados(normal.min, 0)} a ${grados(normal.max, 0)}` }), tiene(dMax) || tiene(dMin) ? ` · ${[tiene(dMin) ? cmp(dMin, 'mínima') : null, tiene(dMax) ? cmp(dMax, 'máxima') : null].filter(Boolean).join(', ')}` : ''));
  }
  if (a.hace24 && tiene(a.hace24.temp_c) && tiene(l.temp_c)) datos.push(el('p', {}, 'Ayer a esta hora ', el('b', { text: grados(a.hace24.temp_c) }), ` (hoy ${signoD(l.temp_c - a.hace24.temp_c)}°)`));
  const viejo = l.hace_s > 25 * 60;
  const lectura = el('div', { class: 'lectura' },
    el('p', { class: 'ah-hora', text: `${mayus(fechaLarga(hoy)).replace(/ de \d{4}$/, '')} · ${hhmm(l.ts)}${viejo ? ` · la estación no reporta ${hace(l.hace_s).replace('hace', 'desde hace')}` : ''}` }),
    el('p', { class: 'ah-temp' }, el('i', { style: `background:${colorTemp(l.temp_c)}` }), tiene(l.temp_c) ? grados(l.temp_c).replace('°', '') : '—', el('small', { text: unidadTemp() })),
    el('p', { class: 'ah-frase', text: frase(l, deDia ? nub : (pron?.horas?.filas?.[0]?.[P.nubes] ?? null) !== null ? pron.horas.filas[0][P.nubes] / 100 : null, deDia) }),
    el('div', { class: 'ah-datos' }, datos));

  // ---- The sky ----
  const lienzoCielo = el('div', { class: 'lienzo' }), c = cielo;
  const piezaCielo = el('div', { class: 'cielo' }, lienzoCielo, el('div', { class: 'cielo-pie' },
    el('p', {}, el('b', { text: c.salida ? `Amanece ${hhmm(c.salida)}` : 'Sin amanecer' }), c.alba ? `primera luz ${hhmm(c.alba)}` : ''),
    el('p', {}, el('b', { text: c.puesta ? `Anochece ${hhmm(c.puesta)}` : 'Sin anochecer' }), c.anochecer ? `última luz ${hhmm(c.anochecer)}` : ''),
    el('p', {}, el('b', { text: `Día de ${horasMin(c.duracion / 3600)}` }), Math.abs(c.cambio) < 1 ? 'igual que ayer' : `${lapso(c.cambio)} ${c.cambio > 0 ? 'más' : 'menos'} que ayer`),
    el('p', {}, el('b', { text: `${c.luna.nombre}, ${Math.round(c.luna.luz * 100)} %` }), [c.luna.salida ? `sale ${hhmm(c.luna.salida)}` : null, c.luna.puesta ? `se pone ${hhmm(c.luna.puesta)}` : null].filter(Boolean).join(' · '))));

  // ---- Instruments ----
  const ult24 = serie.puntos.filter((p) => p[0] >= ahora - 86_400 && tiene(p[O.presion])).map((p) => p[O.presion]), cambio = tiene(l.pressure_hpa) && tiene(a.presion_3h) ? l.pressure_hpa - a.presion_3h : null;
  const bf = beaufort(l.wind_kmh ?? 0), de = rumbo(l.wind_dir), posible = cieloDespejado(sAhora.alt, e.elev || 0) * k, parte = deDia && posible > 40 && tiene(l.solar_wm2) ? Math.min(1, l.solar_wm2 / posible) : null;
  const vpd = dpv(l.temp_c, l.humidity), sigLlena = proximaFase(ahora, 0.5), sigNueva = proximaFase(ahora, 0), nMes = clima?.clima?.mes?.lluvia?.[Number(hoy.slice(5, 7)) - 1];
  const ins = (titulo, svg, ...texto) => el('article', { class: 'instrumento' }, el('h3', { text: titulo }), el('div', { html: svg }), el('p', {}, texto));
  const instrumentos = el('div', { class: 'instrumentos' },
    ins('Temperatura', termometro({ temp: l.temp_c, min: d.temp_min_c, max: d.temp_max_c, normalMin: normal?.min, normalMax: normal?.max, recMin: a.extremos?.min, recMax: a.extremos?.max }),
      normal ? ['Normal del día ', el('b', { text: `${grados(normal.min, 0)} a ${grados(normal.max, 0)}` }), ' · '] : null, 'la estación ha visto de ', el('b', { text: grados(a.extremos?.min) }), ' a ', el('b', { text: grados(a.extremos?.max) })),
    ins('Viento', brujula({ dir: l.wind_dir, kmh: l.wind_kmh, letras: de?.letras, rosa: a.rosa }),
      (l.wind_kmh ?? 0) < 1 ? el('b', { text: 'En calma' }) : [el('b', { text: `Del ${de?.palabra ?? '—'}` }), ` · ${bf.nombre.toLowerCase()}, fuerza ${bf.fuerza}`], tiene(d.racha_max_kmh) ? [' · racha de hoy ', el('b', { text: `${n0(d.racha_max_kmh)} km/h` }), d.racha_at ? ` a las ${hhmm(d.racha_at)}` : ''] : null),
    ins('Presión', barometro({ hpa: l.pressure_hpa, antes: a.presion_3h, min24: ult24.length ? Math.min(...ult24) : null, max24: ult24.length ? Math.max(...ult24) : null }),
      tiene(cambio) ? [el('b', { text: cambio >= 1 ? 'Subiendo' : cambio <= -1 ? 'Bajando' : 'Estable' }), ` · ${signo(cambio)} hPa en 3 horas`] : 'Reducida al nivel del mar', ult24.length ? ` · hoy entre ${n0(Math.min(...ult24))} y ${n0(Math.max(...ult24))}` : ''),
    ins('Humedad', higrometro({ humedad: l.humidity }),
      tiene(l.dewpt_c) ? [l.dewpt_c <= 0 ? 'Punto de escarcha ' : 'Punto de rocío ', el('b', { text: grados(l.dewpt_c) }), tiene(l.temp_c) ? `, a ${n1(l.temp_c - l.dewpt_c)}° del aire` : ''] : null, tiene(vpd) ? [' · déficit de vapor ', el('b', { text: `${n1(vpd)} kPa` })] : null),
    ins('Lluvia', pluviometro({ mm: d.lluvia_mm, llueve: l.rain_rate_mmh > 0 }),
      'En el mes ', el('b', { text: `${n1(a.lluvia?.mes_mm)} mm` }), tiene(nMes) ? ` (normal del mes ${n0(nMes)} mm)` : '', ' · en el año ', el('b', { text: `${n0(a.lluvia?.anio_mm)} mm` }), a.lluvia?.ultima ? ` · última: ${a.lluvia.ultima.fecha === hoy ? 'hoy' : fechaCorta(a.lluvia.ultima.fecha)}` : ''),
    ins('Sol', solar({ uv: l.uv, wm2: l.solar_wm2, posible }),
      tiene(parte) ? [el('b', { text: `${Math.round(parte * 100)} %` }), ' de lo que da un cielo despejado · '] : deDia ? null : 'De noche · ', tiene(d.sol_h) ? [el('b', { text: horasMin(d.sol_h) }), ' de sol hoy'] : 'UV máximo de hoy ' + n0(d.uv_max), tiene(d.solar_mj) ? ` · ${n1(d.solar_mj / 3.6 / k)} kWh/m²` : ''),
    ins('Luna', lunaGrande({ fase: c.luna.fase }),
      el('b', { text: c.luna.nombre }), `, ${Math.round(c.luna.luz * 100)} % iluminada`, sigLlena && sigNueva ? ` · ${sigLlena < sigNueva ? `llena el ${fechaCorta(isoDe(sigLlena))}, nueva el ${fechaCorta(isoDe(sigNueva))}` : `nueva el ${fechaCorta(isoDe(sigNueva))}, llena el ${fechaCorta(isoDe(sigLlena))}`}` : ''),
    ins('Parte sinóptico', sinoptico({ temp: l.temp_c, rocio: l.dewpt_c, hpa: l.pressure_hpa, cambio, dir: l.wind_dir, kmh: l.wind_kmh, nubes: deDia ? nub : (pron?.horas?.filas?.[0]?.[P.nubes] ?? null) !== null ? pron.horas.filas[0][P.nubes] / 100 : null }),
      'Como en una carta del tiempo: viento en nudos, temperatura y rocío, presión en décimas'));

  // ---- The timeline ----
  const lienzoTira = el('div', { class: 'lienzo' });
  const opciones = el('div', { class: 'opciones', role: 'group', 'aria-label': 'Periodo' }, Object.entries(TRAMOS).map(([id, t]) => el('button', { type: 'button', 'aria-pressed': String(id === tramo), 'data-t': id, text: t[2] })));
  opciones.addEventListener('click', (ev) => { const b = ev.target.closest('button[data-t]'); if (b && b.dataset.t !== tramo) { tramo = b.dataset.t; ctx.repintar(); } });
  const hayPron = (pron?.horas?.filas?.length || 0) > 0;
  const bloqueTira = el('section', { class: 'bloque' },
    el('div', { class: 'cabeza' }, el('div', {}, el('h2', { class: 'titulo', text: 'Lo medido y lo que viene' }), el('p', { class: 'bajada', text: hayPron ? 'A la izquierda de «ahora», lo que midió la estación. A la derecha, el pronóstico hora por hora y la franja en la que podría caer.' : 'Lo que midió la estación. El pronóstico aparece aquí en cuanto se lee por primera vez.' })), opciones),
    lienzoTira,
    el('div', { class: 'leyenda' }, el('span', {}, el('i', { class: 'c-temp' }), 'Temperatura (el color es la temperatura)'), el('span', {}, el('i', { class: 'c-rocio' }), 'Punto de rocío'), normal ? el('span', {}, el('i', { class: 'c-normal' }), 'Normal para la fecha') : null,
      el('span', {}, el('i', { class: 'c-helada' }), '0° y helada'), el('span', {}, el('i', { class: 'c-lluvia' }), 'Lluvia'), el('span', {}, el('i', { class: 'c-viento' }), 'Viento'), el('span', {}, el('i', { class: 'c-racha' }), 'Rachas'), el('span', {}, el('i', { class: 'c-presion' }), 'Presión'), hayPron ? el('span', {}, el('i', { class: 'c-temp pron' }), 'Pronóstico') : null));

  poner(caja, ...avisos, el('section', { class: 'bloque ahora' }, lectura, piezaCielo),
    bloqueTira,
    el('section', { class: 'bloque' }, el('div', { class: 'cabeza' }, el('div', {}, el('h2', { class: 'titulo', text: 'Los instrumentos' }), el('p', { class: 'bajada', text: `Lectura de las ${hhmm(l.ts)}, ${hace(l.hace_s)}. Se renueva sola cada 5 minutos.` }))), instrumentos));

  // Now that the boxes have a width, draw into them.
  lienzoCielo.innerHTML = escenaCielo({ ancho: lienzoCielo.clientWidth || 320, alto: window.innerWidth < 720 ? 216 : 262, ahora, medianoche: m0, lat: e.lat, lon: e.lon, nubes }).svg;
  const fin = hayPron ? hasta : ahora + 1800;
  const { svg, geo } = tira({ ancho: lienzoTira.clientWidth || 320, desde, hasta: fin, ahora, medido: serie.puntos, pronostico: pron?.horas?.filas || [], lat: e.lat, lon: e.lon, normal: (iso) => ctx.normalDe(clima, iso), heladas: pron?.heladas || [], nubes, compacto: window.innerWidth < 720 });
  lienzoTira.innerHTML = svg;
  mira(lienzoTira, geo, serie.puntos, pron?.horas?.filas || [], ahora, ctx);
}

/** The next time the moon reaches a phase (0 new, 0.5 full) after `t`: scanned by the hour. */
function proximaFase(t, objetivo) {
  const dif = (ts) => { const f = luna(ts, 0, 0).fase - objetivo; return ((f + 1.5) % 1) - 0.5; };
  for (let ts = t + 3600, previo = dif(t); ts < t + 31 * 86_400; ts += 3600) { const ahora = dif(ts); if (previo < 0 && ahora >= 0 && ahora - previo < 0.2) return ts; previo = ahora; }
  return null;
}

/** The crosshair over the timeline: left of now it reads the station, right of it the forecast. */
function mira(lienzo, geo, medido, pronostico, ahora, ctx) {
  const zona = lienzo.querySelector('#tira-zona'), linea = lienzo.querySelector('#tira-mira');
  if (!zona) return;
  const cerca = (lista, t) => { let m = null; for (const p of lista) if (!m || Math.abs(p[0] - t) < Math.abs(m[0] - t)) m = p; return m; };
  let tAct = null;
  const poner = (t, cx, cy) => {
    const pasado = t <= ahora + 300, p = pasado ? cerca(medido, t) : cerca(pronostico.filter((x) => x[0] > ahora - 1800), t);
    if (!p) return;
    tAct = p[0];
    const px = geo.x(p[0]), r = lienzo.getBoundingClientRect(), dir = (g) => (tiene(g) ? ` del ${rumbo(g).letras}` : '');
    linea.setAttribute('x1', px); linea.setAttribute('x2', px); linea.setAttribute('visibility', 'visible');
    const filas = pasado ? [
      tiene(p[O.temp]) ? { color: colorTemp(p[O.temp]), valor: grados(p[O.temp]), et: 'temperatura' } : null,
      tiene(p[O.rocio]) ? { clase: 'c-rocio', valor: grados(p[O.rocio]), et: `rocío · ${n0(p[O.humedad])} % de humedad` } : null,
      tiene(p[O.lluvia]) && p[O.lluvia] > 0 ? { clase: 'c-lluvia', valor: `${n1(p[O.lluvia])} mm`, et: 'lluvia' } : null,
      tiene(p[O.viento]) ? { clase: 'c-viento', valor: `${n0(p[O.viento])} km/h`, et: `viento${dir(p[O.dir])}${tiene(p[O.racha]) ? ` · racha ${n0(p[O.racha])}` : ''}` } : null,
      tiene(p[O.presion]) ? { clase: 'c-presion', valor: n1(p[O.presion]), et: 'hPa' } : null,
      tiene(p[O.solar]) && p[O.solar] > 0 ? { clase: 'c-solar', valor: `${n0(p[O.solar])} W/m²`, et: `sol${tiene(p[O.uv]) ? ` · UV ${n0(p[O.uv])}` : ''}` } : null,
    ] : [
      tiene(p[P.temp]) ? { color: colorTemp(p[P.temp]), valor: grados(p[P.temp]), et: tiene(p[P.p10]) && tiene(p[P.p90]) ? `entre ${grados(p[P.p10])} y ${grados(p[P.p90])}` : 'temperatura' } : null,
      tiene(p[P.rocio]) ? { clase: 'c-rocio', valor: grados(p[P.rocio]), et: `rocío${tiene(p[P.humedad]) ? ` · ${n0(p[P.humedad])} % de humedad` : ''}` } : null,
      tiene(p[P.lluvia]) && (p[P.lluvia] > 0 || (p[P.prob] ?? 0) >= 20) ? { clase: 'c-lluvia', valor: `${n1(p[P.lluvia])} mm`, et: `lluvia${tiene(p[P.prob]) ? ` · ${n0(p[P.prob])} % de probabilidad` : ''}${p[P.horas] > 1 ? ` en ${p[P.horas]} h` : ''}` } : null,
      tiene(p[P.viento]) ? { clase: 'c-viento', valor: `${n0(p[P.viento])} km/h`, et: `viento${dir(p[P.dir])}${tiene(p[P.racha]) ? ` · racha ${n0(p[P.racha])}` : ''}` } : null,
      tiene(p[P.nubes]) ? { valor: `${n0(p[P.nubes])} %`, et: `de cielo cubierto${p[P.tipo] ? ` · ${FRASES[p[P.tipo]].toLowerCase()}` : ''}` } : null,
      tiene(p[P.presion]) ? { clase: 'c-presion', valor: n1(p[P.presion]), et: 'hPa' } : null,
    ];
    ctx.mostrarGlobo(`${diaCorto(p[0])}, ${hhmm(p[0])}`, filas, cx ?? r.left + px, cy ?? r.top + 40, pasado ? 'medido' : 'pronóstico');
  };
  const quitar = () => { linea.setAttribute('visibility', 'hidden'); ctx.quitarGlobo(); };
  const dePuntero = (ev) => { const r = lienzo.getBoundingClientRect(); poner(geo.t(ev.clientX - r.left), ev.clientX, ev.clientY); };
  zona.addEventListener('pointermove', dePuntero); zona.addEventListener('pointerdown', dePuntero);
  zona.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'mouse') quitar(); });
  zona.addEventListener('focus', () => poner(tAct ?? ahora)); zona.addEventListener('blur', quitar);
  zona.addEventListener('keydown', (ev) => { const paso = { ArrowLeft: -3600, ArrowRight: 3600, PageUp: -6 * 3600, PageDown: 6 * 3600 }[ev.key]; if (!paso) return; poner(Math.max(geo.desde, Math.min(geo.hasta, (tAct ?? ahora) + paso))); ev.preventDefault(); });
}
