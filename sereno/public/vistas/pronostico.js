// What is coming: frost nights first, then a compact list of days (like any 10-day forecast), then hour by hour.
import { poner, el, tiene, n0, grados, gradosD, hhmm, medianoche, fechaDe, mayus, gradienteTemp, sumarDias, DIAS, DIA3 } from '../lib/fmt.js';
import { tira, COL_PRONOSTICO as P } from '../graf/tira.js';
import { icono, copo } from '../graf/iconos.js';
import { sol, luna, diaSolar } from '../lib/astro.js';

const flecha = (dir) => (tiene(dir) ? `<svg class="flecha" viewBox="0 0 12 12" style="transform:rotate(${Math.round(dir + 180)}deg)" aria-hidden="true"><path d="M6 1l3.500 8L6 7.300 2.500 9z"/></svg>` : '');
const nombreDia = (iso, hoy) => (iso === hoy ? 'Hoy' : mayus(DIA3[fechaDe(iso).sem]));

export async function pintar(caja, ctx, _partes, vigente) {
  const a = ctx.S.ahora, e = ctx.sitio(), ahora = a?.ahora || Date.now() / 1000;
  const desde = Math.floor((ahora - 6 * 3600) / 300) * 300;
  const [pron, clima, serie] = await Promise.all([ctx.pedir('pronostico'), ctx.pedir('clima').catch(() => null), ctx.pedir(`serie?desde=${desde}`).catch(() => null)]);
  if (!vigente()) return;
  const hoy = pron.hoy, dias = pron.dias.filter((d) => d.met || d.wu), horas = pron.horas.filas;
  if (!dias.length) { poner(caja, el('p', { class: 'vacio', text: pron.fuentes.met?.error || pron.fuentes.wu5?.error ? 'El pronóstico no se pudo leer. Se intenta de nuevo cada media hora.' : 'El pronóstico se lee por primera vez en unos minutos.' })); return; }

  // ---- Frost nights ----
  const aj = pron.ajuste, heladas = pron.heladas;
  // One short alert; the day list below marks the same nights.
  const corta = (h) => `${DIA3[fechaDe(h.fecha).sem]} ${fechaDe(h.fecha).d} (${grados(h.min, 0)})`, fuertes = heladas.filter((h) => h.nivel === 'helada'), riesgos = heladas.filter((h) => h.nivel !== 'helada');
  const bloqueHelada = heladas.length ? el('section', { class: `aviso-helada${fuertes.length ? ' helada' : ''}` }, el('span', { class: 'hc-copo', html: copo }), el('div', {},
    fuertes.length ? el('p', {}, el('b', { text: 'Helada: ' }), fuertes.map(corta).join(', ')) : null,
    riesgos.length ? el('p', {}, el('b', { text: 'Riesgo de helada: ' }), riesgos.map(corta).join(', ')) : null,
    el('small', { text: aj.listo ? `Corregido con la estación (aquí ${gradosD(Math.abs(aj.sesgo_min))} más ${aj.sesgo_min >= 0 ? 'frío' : 'templado'} que el modelo).` : `Con margen: riesgo bajo ${grados(4, 0)}, helada bajo ${grados(1, 0)}.` }))) : null;

  // ---- Day by day: one line each ----
  // Today's bar covers the whole day: what the station has already measured plus what is still forecast.
  const medido = a?.hoy === hoy ? a.dia : null, ahoraT = a?.lectura && a.lectura.hace_s < 3600 ? a.lectura.temp_c : null;
  const rangoDe = (d) => {
    const m = d.met || d.wu; let lo = tiene(m.tmin) && aj.listo && tiene(aj.sesgo_min) ? m.tmin - aj.sesgo_min : m.tmin, hi = m.tmax;
    if (d.fecha === hoy && medido) { lo = [lo, medido.temp_min_c].filter(tiene).reduce((x, y) => Math.min(x, y), Infinity); hi = [hi, medido.temp_max_c].filter(tiene).reduce((x, y) => Math.max(x, y), -Infinity); }
    return [Number.isFinite(lo) ? lo : null, Number.isFinite(hi) ? hi : null];
  };
  const temps = dias.flatMap(rangoDe).filter(tiene), lo = Math.floor(Math.min(...temps) - 1), hi = Math.ceil(Math.max(...temps) + 1), pct = (v) => ((v - lo) / (hi - lo)) * 100;
  const filas = dias.map((d) => {
    const m = d.met || d.wu, [tmin, tmax] = rangoDe(d), n = ctx.normalDe(clima, d.fecha), fria = heladas.find((h) => h.fecha === d.fecha), f = fechaDe(d.fecha);
    const prob = Math.max(m.prob ?? 0, d.wu?.prob ?? 0), llueve = prob >= 20 || (m.lluvia ?? 0) >= 0.5;
    const rango = tiene(tmin) && tiene(tmax) ? el('div', { class: 'rango' }, el('span', { class: `rango-min${fria ? ` ${fria.nivel}` : ''}`, text: grados(tmin, 0) }),
      el('div', { class: 'rango-pista' }, el('i', { class: 'rango-color', style: `background:${gradienteTemp(lo, hi)};clip-path:inset(0 ${(100 - pct(tmax)).toFixed(1)}% 0 ${pct(tmin).toFixed(1)}% round 6px)` }),
        d.fecha === hoy && tiene(ahoraT) ? el('b', { class: 'rango-ahora', style: `left:${pct(Math.min(tmax, Math.max(tmin, ahoraT))).toFixed(1)}%`, title: `Ahora ${grados(ahoraT)}` }) : null),
      el('span', { class: 'rango-max', text: grados(tmax, 0) })) : el('div', {});
    const dn = d.wu?.dia, nn = d.wu?.noche, sl = e ? diaSolar(medianoche(d.fecha), e.lat, e.lon) : null, l = e ? luna(medianoche(d.fecha) + 79_200, e.lat, e.lon) : null;
    return el('details', { class: `dia-p${fria ? ` ${fria.nivel}` : ''}` },
      el('summary', {},
        el('span', { class: 'p-dia' }, el('b', { text: nombreDia(d.fecha, hoy) }), d.fecha === hoy ? null : el('small', { text: String(f.d) })),
        el('span', { class: 'p-icono', title: m.frase || '' }, el('span', { html: icono(m.tipo) }), llueve ? el('small', { text: `${n0(prob || 0)}%` }) : null),
        rango,
        el('span', { class: 'p-viento', html: flecha(m.dir) }, tiene(m.viento) ? n0(m.viento) : '—', el('small', { text: ' km/h' }))),
      el('div', { class: 'p-detalle' },
        fria ? el('p', { class: 'p-aviso', text: `${fria.nivel === 'helada' ? 'Helada probable' : 'Riesgo de helada'}: ${grados(fria.min)}${fria.a_las ? ` hacia las ${hhmm(fria.a_las)}` : ''}.` }) : null,
        d.wu?.texto ? el('p', { class: 'p-texto', text: d.wu.texto }) : m.frase ? el('p', { class: 'p-texto', text: m.frase }) : null,
        dn?.texto || nn?.texto ? el('p', { class: 'nota' }, dn?.texto ? [el('b', { text: 'De día. ' }), dn.texto, ' '] : null, nn?.texto ? [el('b', { text: 'De noche. ' }), nn.texto] : null) : null,
        el('p', { class: 'nota' }, [
          n ? `Normal: ${grados(n.min, 0)} a ${grados(n.max, 0)}.` : null,
          llueve ? `Lluvia ${n0(prob)} %${tiene(m.lluvia) && m.lluvia >= 0.1 ? `, ${m.lluvia < 1 ? '<1' : n0(m.lluvia)} mm` : ''}.` : null,
          tiene(m.viento) ? `Viento ${n0(m.viento)} km/h${tiene(m.racha) ? `, rachas de ${n0(m.racha)}` : ''}.` : null,
          tiene(m.nubes) ? `Nubes ${n0(m.nubes)} %.` : null, tiene(m.uv) ? `UV ${n0(m.uv)}.` : null, tiene(m.humedad) ? `Humedad ${n0(m.humedad)} %.` : null,
          sl?.salida ? `Sol de ${hhmm(sl.salida)} a ${hhmm(sl.puesta)}.` : null, l ? `${l.nombre}, ${Math.round(l.luz * 100)} %.` : null].filter(Boolean).join(' '))));
  });

  // ---- Hour by hour ----
  const lienzo = el('div', { class: 'lienzo con-iconos' }), fin = horas.length ? horas.at(-1)[0] : ahora + 86_400, hayHoras = horas.length > 0;

  poner(caja, bloqueHelada,
    el('section', { class: 'bloque' }, el('h2', { class: 'titulo', text: `${dias.length} días` }), el('div', { class: 'dias-p' }, filas)),
    hayHoras ? el('section', { class: 'bloque' }, el('h2', { class: 'titulo', text: 'Hora por hora' }), lienzo) : null,
    el('p', { class: 'nota creditos' }, 'Pronóstico: ', el('a', { href: 'https://www.met.no/en', rel: 'noopener', target: '_blank', text: 'MET Norway' }), ' (CC BY 4.0) y The Weather Company.'));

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
}
