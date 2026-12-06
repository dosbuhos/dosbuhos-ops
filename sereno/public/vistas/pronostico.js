// What is coming: frost nights first, then day by day with both sources side by side, hour by hour, and how well
// each source has done against the station.
import { poner, el, tiene, n0, n1, grados, signo, hhmm, isoDe, medianoche, fechaCorta, fechaDe, mayus, hace, colorTemp, gradienteTemp, diaCorto, sumarDias, DIAS, DIA3, MES3, plural } from '../lib/fmt.js';
import { tira, COL_PRONOSTICO as P } from '../graf/tira.js';
import { rangos } from '../graf/barras.js';
import { icono, copo } from '../graf/iconos.js';
import { rumbo } from '../lib/meteo.js';
import { sol, luna, diaSolar } from '../lib/astro.js';

const NOMBRE = { met: 'MET Noruega', wu5: 'Weather Underground' };
const diaDe = (iso, hoy) => (iso === hoy ? 'Hoy' : iso === sumarDias(hoy, 1) ? 'Mañana' : mayus(DIAS[fechaDe(iso).sem]));
const flecha = (dir) => (tiene(dir) ? `<svg class="flecha" viewBox="0 0 12 12" style="transform:rotate(${Math.round(dir + 180)}deg)" aria-hidden="true"><path d="M6 1l3.500 8L6 7.300 2.500 9z"/></svg>` : '');

export async function pintar(caja, ctx, _partes, vigente) {
  const a = ctx.S.ahora, e = ctx.sitio(), ahora = a?.ahora || Date.now() / 1000;
  const desde = Math.floor((ahora - 6 * 3600) / 300) * 300;
  const [pron, clima, serie] = await Promise.all([ctx.pedir('pronostico'), ctx.pedir('clima').catch(() => null), ctx.pedir(`serie?desde=${desde}`).catch(() => null)]);
  if (!vigente()) return;
  const hoy = pron.hoy, dias = pron.dias.filter((d) => d.met || d.wu), horas = pron.horas.filas;
  if (!dias.length) { poner(caja, cabeza(pron, ahora), el('p', { class: 'vacio', text: pron.fuentes.met?.error || pron.fuentes.wu5?.error ? 'El pronóstico no se pudo leer. Se intenta de nuevo cada media hora.' : 'El pronóstico se lee por primera vez en unos minutos.' })); return; }

  // ---- Frost nights ----
  const aj = pron.ajuste, heladas = pron.heladas;
  const bloqueHelada = heladas.length ? el('section', { class: 'bloque' },
    el('div', { class: 'cabeza' }, el('div', {}, el('h2', { class: 'titulo', text: heladas.some((h) => h.nivel === 'helada') ? 'Noches de helada' : 'Noches al borde de la helada' }),
      el('p', { class: 'bajada', text: aj.listo ? `El pronóstico es para un punto de una malla de 9 km y aquí sale más frío. En las últimas ${aj.noches} noches medidas la mínima real fue ${n1(aj.sesgo_min)}° más baja que la pronosticada; Sereno resta esa diferencia.` : 'Sereno todavía no ha comparado suficientes noches con la estación, así que avisa con margen: riesgo si el pronóstico baja de 4°, helada si baja de 1°.' }))),
    el('ul', { class: 'heladas' }, heladas.map((h) => el('li', { class: h.nivel, html: copo }, el('div', {},
      el('b', { text: `${mayus(DIAS[fechaDe(h.fecha).sem])} ${fechaDe(h.fecha).d}: ${grados(h.min)}${h.a_las ? ` hacia las ${hhmm(h.a_las)}` : ''}` }),
      el('span', { text: [aj.listo ? `el modelo dice ${grados(h.min_modelo)}` : null, tiene(h.viento) ? (h.viento < 6 ? 'casi sin viento' : `viento de ${n0(h.viento)} km/h`) : null, tiene(h.nubes) ? (h.nubes < 25 ? 'cielo despejado' : h.nubes < 70 ? 'algo de nube' : 'cielo cubierto') : null, tiene(h.rocio) ? `rocío ${grados(h.rocio)}` : null].filter(Boolean).join(' · ') }),
      tiene(h.viento) && tiene(h.nubes) && h.viento < 8 && h.nubes < 30 ? el('span', { text: 'Despejado y en calma: así es como más enfría al ras del suelo.' }) : null))))) : null;

  // ---- Day by day ----
  const temps = dias.flatMap((d) => [d.met?.tmin, d.met?.tmax, d.wu?.tmin, d.wu?.tmax]).filter(tiene), lo = Math.floor(Math.min(...temps) - 1), hi = Math.ceil(Math.max(...temps) + 1), pct = (v) => ((v - lo) / (hi - lo)) * 100;
  const filas = dias.map((d) => {
    const m = d.met || d.wu, n = ctx.normalDe(clima, d.fecha), fria = heladas.find((h) => h.fecha === d.fecha), f = fechaDe(d.fecha), parcial = d.fecha === hoy && d.met && !d.met.entero;
    const rango = tiene(m.tmin) && tiene(m.tmax) ? el('div', { class: 'rango' }, el('span', { class: `rango-min${fria ? ` ${fria.nivel}` : ''}`, text: grados(m.tmin, 0) }),
      el('div', { class: 'rango-pista' }, n ? el('i', { class: 'rango-normal', style: `left:${pct(Math.max(lo, n.min)).toFixed(1)}%;width:${(pct(Math.min(hi, n.max)) - pct(Math.max(lo, n.min))).toFixed(1)}%` }) : null,
        el('i', { class: 'rango-color', style: `background:${gradienteTemp(lo, hi)};clip-path:inset(0 ${(100 - pct(m.tmax)).toFixed(1)}% 0 ${pct(m.tmin).toFixed(1)}% round 6px)` })),
      el('span', { class: 'rango-max', text: grados(m.tmax, 0) })) : el('div', {});
    const lluvia = tiene(m.lluvia) && m.lluvia >= 0.2 || (m.prob ?? 0) >= 25 ? el('span', { class: 'p-lluvia' }, tiene(m.prob) ? el('b', { text: `${n0(m.prob)} %` }) : null, tiene(m.lluvia) && m.lluvia >= 0.1 ? ` ${n1(m.lluvia)} mm` : '') : el('span', { class: 'p-seco', text: 'Seco' });
    const dn = d.wu?.dia, nn = d.wu?.noche, sl = e ? diaSolar(medianoche(d.fecha), e.lat, e.lon) : null, l = e ? luna(medianoche(d.fecha) + 79_200, e.lat, e.lon) : null;
    return el('details', { class: `dia-p${fria ? ` ${fria.nivel}` : ''}` },
      el('summary', {},
        el('span', { class: 'p-dia' }, el('b', { text: diaDe(d.fecha, hoy) }), el('small', { text: `${f.d} ${MES3[f.m - 1]}${parcial ? ' · lo que queda' : ''}` })),
        el('span', { class: 'p-icono', html: icono(m.tipo) }), el('span', { class: 'p-frase', text: m.frase || '' }), lluvia, rango,
        el('span', { class: 'p-viento', html: flecha(m.dir) }, tiene(m.viento) ? `${n0(m.viento)}` : '—', el('small', { text: tiene(m.racha) ? ` · ${n0(m.racha)} km/h` : ' km/h' }))),
      el('div', { class: 'p-detalle' },
        fria ? el('p', { class: 'p-aviso', text: `${fria.nivel === 'helada' ? 'Helada probable' : 'Riesgo de helada'}: ${grados(fria.min)} en la estación${aj.listo ? ` (el modelo dice ${grados(fria.min_modelo)})` : ''}${fria.a_las ? `, hacia las ${hhmm(fria.a_las)}` : ''}.` }) : null,
        d.wu?.texto ? el('p', { class: 'p-texto', text: d.wu.texto }) : null,
        dn?.texto || nn?.texto ? el('p', { class: 'nota' }, dn?.texto ? [el('b', { text: 'De día. ' }), dn.texto, ' '] : null, nn?.texto ? [el('b', { text: 'De noche. ' }), nn.texto] : null) : null,
        el('p', { class: 'nota' }, [
          d.met && d.wu && tiene(d.wu.tmax) ? `Weather Underground dice ${grados(d.wu.tmin, 0)} a ${grados(d.wu.tmax, 0)}${tiene(d.wu.prob) ? ` y ${n0(d.wu.prob)} % de lluvia` : ''}.` : null,
          n ? `Lo normal para la fecha: ${grados(n.min, 0)} a ${grados(n.max, 0)}.` : null,
          tiene(m.nubes) ? `Cielo cubierto al ${n0(m.nubes)} %.` : null, tiene(m.uv) ? `UV máximo ${n0(m.uv)}.` : null, tiene(m.humedad) ? `Humedad media ${n0(m.humedad)} %.` : null,
          sl?.salida ? `Sol de ${hhmm(sl.salida)} a ${hhmm(sl.puesta)}.` : null, l ? `${l.nombre}, ${Math.round(l.luz * 100)} %.` : null].filter(Boolean).join(' '))));
  });

  // ---- Hour by hour ----
  const lienzo = el('div', { class: 'lienzo con-iconos' }), fin = horas.length ? horas.at(-1)[0] : ahora + 86_400;

  // ---- How the forecast has done ----
  const porFuente = new Map(); for (const p of pron.puntaje) { if (!porFuente.has(p.fuente)) porFuente.set(p.fuente, []); porFuente.get(p.fuente).push(p); }
  const lienzoPares = el('div', { class: 'lienzo' });
  const puntaje = el('section', { class: 'bloque' }, el('div', { class: 'cabeza' }, el('div', {}, el('h2', { class: 'titulo', text: '¿Qué tan bien le atina?' }),
    el('p', { class: 'bajada', text: 'Cada madrugada Sereno guarda el pronóstico y después lo compara con lo que midió la estación. Sirve para saber cuánto creerle, y para corregir el aviso de helada.' }))),
  porFuente.size ? [
    el('div', { class: 'tabla-caja' }, el('table', { class: 'tabla' }, el('thead', {}, el('tr', {}, el('th', { text: 'Con' }), ...[...porFuente.keys()].flatMap((f) => [el('th', { text: `${NOMBRE[f]}: máxima` }), el('th', { text: 'mínima' }), el('th', { text: 'lluvia' })]))),
      el('tbody', {}, [0, 1, 2, 3, 4].filter((k) => [...porFuente.values()].some((l) => l.some((p) => p.dias === k))).map((k) => el('tr', {}, el('td', { text: k === 0 ? 'el mismo día' : plural(k, 'día', 'días') }),
        ...[...porFuente.values()].flatMap((l) => { const p = l.find((x) => x.dias === k); return p ? [el('td', {}, el('b', { text: `±${n1(p.error_max)}°` }), el('small', { text: ` ${signo(p.sesgo_max)}°` })), el('td', {}, el('b', { text: `±${n1(p.error_min)}°` }), el('small', { text: ` ${signo(p.sesgo_min)}°` })), el('td', { text: `${p.lluvia_bien} de ${p.n}` })] : [el('td', { text: '—' }), el('td', { text: '—' }), el('td', { text: '—' })]; })))))),
    el('p', { class: 'nota', text: '± es el error medio en grados; el número con signo dice hacia dónde falla (+ el pronóstico se queda corto de frío: la realidad sale más fría). «Lluvia» cuenta los días en que acertó si llovería (1 mm o más) o no.' }),
    pron.pares.length ? [el('h3', { class: 'subtitulo', text: 'El pronóstico de un día antes contra lo medido' }), lienzoPares, el('div', { class: 'leyenda' }, el('span', {}, el('i', { class: 'c-temp' }), 'Lo que midió la estación, de la mínima a la máxima'), el('span', {}, el('i', { class: 'rg-pron-i' }), 'Lo que decía MET Noruega el día anterior'))] : null,
  ] : el('p', { class: 'vacio', text: 'Todavía no hay pronósticos que comparar. La primera comparación sale mañana y la tabla se llena sola con los días.' }));

  const hayHoras = horas.length > 0;
  poner(caja, cabeza(pron, ahora), bloqueHelada,
    el('section', { class: 'bloque' }, el('div', { class: 'cabeza' }, el('div', {}, el('h2', { class: 'titulo', text: 'Día por día' }), el('p', { class: 'bajada', text: `${pron.dias[0]?.met ? 'Números de MET Noruega' : 'Números de Weather Underground'}; la barra va de la mínima a la máxima, con el color de la temperatura, sobre lo normal para la fecha en gris. Toca un día para ver el detalle.` }))), el('div', { class: 'dias-p' }, filas)),
    hayHoras ? el('section', { class: 'bloque' }, el('div', { class: 'cabeza' }, el('div', {}, el('h2', { class: 'titulo', text: 'Hora por hora' }), el('p', { class: 'bajada', text: 'Dos días hora por hora y después cada seis horas. La franja gris es el margen que el propio modelo se da.' }))), lienzo) : null,
    puntaje,
    el('p', { class: 'nota creditos' }, 'Pronóstico por hora: ', el('a', { href: 'https://www.met.no/en', rel: 'noopener', target: '_blank', text: 'MET Norway' }), ' (CC BY 4.0), tomado de api.met.no. Pronóstico de cinco días y textos: The Weather Company, con la llave de la estación en Weather Underground.'));

  if (hayHoras) {
    const nubes = ctx.hacerNubes(serie, pron, e, a?.sol?.k || 1);
    const { svg, geo } = tira({ ancho: lienzo.clientWidth || 320, desde, hasta: fin, ahora, medido: serie?.puntos || [], pronostico: horas, lat: e.lat, lon: e.lon, normal: (iso) => ctx.normalDe(clima, iso), heladas, nubes, compacto: window.innerWidth < 720 });
    lienzo.innerHTML = svg;
    // A symbol every few hours over the chart, where the forecast says what the sky will be.
    const pxH = (geo.w / (geo.hasta - geo.desde)) * 3600, paso = (pxH >= 11 ? 3 : pxH >= 5.500 ? 6 : pxH >= 2.800 ? 12 : 24) * 3600, fila = el('div', { class: 'tira-iconos' });
    for (let t = Math.ceil((ahora + 1800) / paso) * paso; t < geo.hasta - paso / 3; t += paso) {
      const h = horas.reduce((m, x) => (x[P.tipo] && (!m || Math.abs(x[0] - t) < Math.abs(m[0] - t)) ? x : m), null);
      if (h && Math.abs(h[0] - t) <= Math.max(paso / 2, 3 * 3600)) fila.append(el('span', { style: `left:${Math.round(geo.x(t))}px`, html: icono(h[P.tipo], sol(t, e.lat, e.lon).alt < 0) }));
    }
    lienzo.prepend(fila);
  }
  if (pron.pares.length && lienzoPares.isConnected) lienzoPares.innerHTML = rangos({ ancho: lienzoPares.clientWidth || 320, alto: 200, datos: pron.pares.map((p) => ({ et: String(fechaDe(p.fecha).d), lo: p.min_m, hi: p.max_m, plo: p.min_p, phi: p.max_p, t: `${DIA3[fechaDe(p.fecha).sem]} ${fechaCorta(p.fecha)}`,
    s: `${grados(p.min_m)} a ${grados(p.max_m)}|medido\n${grados(p.min_p)} a ${grados(p.max_p)}|pronosticado un día antes\n${signo(p.min_p - p.min_m)}° y ${signo(p.max_p - p.max_m)}°|de error en mínima y máxima` })), cada: pron.pares.length > 16 && window.innerWidth < 500 ? 2 : 1 });
}

function cabeza(pron, ahora) {
  const f = pron.fuentes, linea = ['met', 'wu5'].map((k) => (f[k]?.leido ? `${NOMBRE[k]}, leído ${hace(ahora - f[k].leido)}` : f[k]?.error ? `${NOMBRE[k]}: sin respuesta` : null)).filter(Boolean).join(' · ');
  return el('div', { class: 'cabeza' }, el('div', {}, el('h1', { class: 'titulo grande', text: 'Lo que viene' }), el('p', { class: 'bajada', text: linea || 'Todavía sin leer.' })));
}
