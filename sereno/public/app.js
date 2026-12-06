// Sereno's page. Everything it shows comes from /api/* (read-only); nothing is kept in the browser.
// Times are San Miguel de Allende's (UTC-6 all year), whatever the phone's own time zone is.
import { lineas, columnas, rangos } from './graficas.js';

const $ = (id) => document.getElementById(id);
const DESFASE = 21_600;
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MES3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIA3 = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const RUMBOS = ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'];
const tiene = (v) => v !== null && v !== undefined && !Number.isNaN(v);
const dos = (n) => String(n).padStart(2, '0');
const loc = (ts) => new Date((ts - DESFASE) * 1000);                 // read it with getUTC*
const hhmm = (ts) => { const d = loc(ts); return `${dos(d.getUTCHours())}:${dos(d.getUTCMinutes())}`; };
const diaCorto = (ts) => { const d = loc(ts); return `${DIA3[d.getUTCDay()]} ${d.getUTCDate()}`; };
const n0 = (v) => (tiene(v) ? (Math.round(v) + 0).toLocaleString('es-MX') : null);
const n1 = (v) => (tiene(v) ? (Math.round(v * 10) / 10 + 0).toLocaleString('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : null);
const grados = (v) => (tiene(v) ? `${n1(v)}°` : null);
const fechaDe = (iso) => { const [a, m, d] = iso.split('-').map(Number); return { a, m, d, sem: new Date(Date.UTC(a, m - 1, d)).getUTCDay() }; };
const fechaLarga = (iso) => { const f = fechaDe(iso); return `${f.d} de ${MESES[f.m - 1]} de ${f.a}`; };
const diasDelMes = (a, m) => new Date(Date.UTC(a, m, 0)).getUTCDate();
const plural = (n, uno, varios) => `${n.toLocaleString('es-MX')} ${n === 1 ? uno : varios}`;

/** An element with text and children; text always goes in as text, never as markup. */
function el(tag, attrs = {}, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (v === null || v === undefined || v === false) continue; if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else e.setAttribute(k, v === true ? '' : v); }
  for (const h of hijos.flat()) if (h !== null && h !== undefined && h !== false) e.append(h);
  return e;
}
const svg = (d, viewBox = '0 0 24 24') => { const t = document.createElement('template'); t.innerHTML = `<svg viewBox="${viewBox}" aria-hidden="true">${d}</svg>`; return t.content.firstChild; };

const S = { e: null, estaciones: [], medida: 'temp', dias: 1, mes: null, hoy: null, ahora: null, serie: null, mesDias: null, meses: null, estado: null, todosLosMeses: false };
const api = async (ruta) => { const r = await fetch(`api/${ruta}`, { cache: 'no-store' }); if (!r.ok) throw new Error(`api ${ruta}: ${r.status}`); return r.json(); };
const conE = (ruta) => `${ruta}${ruta.includes('?') ? '&' : '?'}e=${encodeURIComponent(S.e)}`;

// ---- The call: the hour and how it is ----
function pregon(l) {
  if (!l) return ['Todavía no llega la primera lectura', 'En unos minutos'];
  const d = loc(l.ts), h = d.getUTCHours(), h12 = h % 12 || 12;
  const parte = h < 6 ? 'de la madrugada' : h < 12 ? 'de la mañana' : h < 19 ? 'de la tarde' : 'de la noche';
  const hora = `${h12 === 1 ? 'la' : 'las'} ${h12}:${dos(d.getUTCMinutes())} ${parte}`;
  if (l.hace_s > 25 * 60) return [`La estación no reporta desde ${hora}${l.hace_s > 20 * 3600 ? ` del ${diaCorto(l.ts)}` : ''}`, 'Sin noticias'];
  const como = l.rain_rate_mmh > 0 ? 'y lloviendo' : tiene(l.temp_c) && l.temp_c <= 0 ? 'y helando' : (l.gust_kmh ?? 0) >= 40 || (l.wind_kmh ?? 0) >= 28 ? 'y con viento' : 'y sereno';
  return [hora[0].toUpperCase() + hora.slice(1), como];
}

/** Day, dusk or night at the station: from its own sun sensor, with the clock as the fallback. */
function fase(l) {
  if (!l) return 'dia';
  const d = loc(l.ts), h = d.getUTCHours() + d.getUTCMinutes() / 60, sol = l.solar_wm2;
  if (tiene(sol)) return sol >= 60 ? 'dia' : sol < 2 && (h >= 19.25 || h < 6.25) ? 'noche' : 'ocaso';
  return h >= 7.5 && h < 17.75 ? 'dia' : h >= 19.25 || h < 6.25 ? 'noche' : 'ocaso';
}

function pintarAhora() {
  const a = S.ahora, l = a?.lectura || null, cielo = $('cielo');
  cielo.dataset.fase = fase(l);
  $('tema').setAttribute('content', getComputedStyle(cielo).backgroundColor);
  const [hora, como] = pregon(l);
  $('pregon').replaceChildren(el('span', { class: 'hora', text: hora }), el('span', { class: 'como', text: como }));
  $('ahora').hidden = !l;
  if (!l) return;
  $('temp').replaceChildren(tiene(l.temp_c) ? n1(l.temp_c) : el('span', { class: 'sd', text: 'sin dato' }), tiene(l.temp_c) ? el('small', { text: '°C' }) : null);
  const d = a.dia || {}, hoy = $('hoy'); hoy.replaceChildren();
  if (tiene(d.temp_min_c) && tiene(d.temp_max_c)) hoy.append('Hoy entre ', el('b', { text: grados(d.temp_min_c) }), ' y ', el('b', { text: grados(d.temp_max_c) }), '.');
  const sens = tiene(l.temp_c) && tiene(l.wind_chill_c) && l.wind_chill_c <= l.temp_c - 1 ? l.wind_chill_c : tiene(l.temp_c) && tiene(l.heat_index_c) && l.heat_index_c >= l.temp_c + 1 ? l.heat_index_c : null;
  if (tiene(sens)) hoy.append(' Se siente como ', el('b', { text: grados(sens) }), '.');
}

// ---- The six readings ----
const UV = (v) => (v >= 11 ? 'Extremo' : v >= 8 ? 'Muy alto' : v >= 6 ? 'Alto' : v >= 3 ? 'Moderado' : 'Bajo');
function tendenciaPresion() {
  const p = (S.serie?.puntos || []).filter((x) => tiene(x[5]));
  if (p.length < 2) return null;
  const fin = p[p.length - 1], antes = [...p].reverse().find((x) => fin[0] - x[0] >= 3 * 3600 - 300);
  if (!antes || fin[0] - antes[0] > 4 * 3600) return null;
  const d = fin[5] - antes[5];
  return d >= 1 ? 'Subiendo' : d <= -1 ? 'Bajando' : 'Estable';
}
function dato(et, valor, unidad, sub) {
  return el('div', { class: 'dato' }, el('p', { class: 'et', text: et }),
    el('p', { class: 'val' }, tiene(valor) ? valor : el('span', { class: 'sd', text: 'sin dato' }), tiene(valor) && unidad ? el('small', { text: unidad }) : null),
    el('p', { class: 'sub' }, sub || ' '));
}
function pintarTablero() {
  const a = S.ahora, l = a?.lectura;
  if (!l) { $('tablero').replaceChildren(el('p', { class: 'vacio', text: 'Aquí aparecerán la humedad, el viento, la lluvia, la presión y el sol en cuanto llegue la primera lectura.' })); return; }
  const d = a.dia || {}, calma = !tiene(l.wind_kmh) || l.wind_kmh < 1;
  // The arrow points the way the wind is blowing; the word says where it comes from.
  const flecha = tiene(l.wind_dir) && !calma ? el('span', { class: 'flecha', style: `transform: rotate(${Math.round(l.wind_dir + 180)}deg)` }, svg('<path d="M12 3l6 9h-4v9h-4v-9H6z"/>')) : null;
  const rumbo = tiene(l.wind_dir) ? RUMBOS[Math.round(l.wind_dir / 45) % 8] : null;
  $('tablero').replaceChildren(
    dato('Humedad', n0(l.humidity), '%', tiene(l.dewpt_c) ? `Punto de rocío ${grados(l.dewpt_c)}` : null),
    dato('Viento', n0(l.wind_kmh), 'km/h', calma ? 'En calma' : [flecha, `${rumbo ? rumbo[0].toUpperCase() + rumbo.slice(1) : 'Viento'}${tiene(l.gust_kmh) ? `, rachas de ${n0(l.gust_kmh)}` : ''}`]),
    dato('Lluvia de hoy', n1(d.lluvia_mm), 'mm', l.rain_rate_mmh > 0 ? `Cae a ${n1(l.rain_rate_mmh)} mm por hora` : tiene(a.ayer?.rain_mm) ? `Ayer ${n1(a.ayer.rain_mm)} mm` : null),
    dato('Presión', n0(l.pressure_hpa), 'hPa', tendenciaPresion()),
    dato('Índice UV', n0(l.uv), '', tiene(l.uv) ? (l.uv < 1 && (l.solar_wm2 ?? 0) < 2 ? 'Sin sol' : UV(l.uv)) : null),
    dato('Radiación solar', n0(l.solar_wm2), 'W/m²', tiene(d.solar_max_wm2) ? `Máxima de hoy ${n0(d.solar_max_wm2)}` : null),
  );
}

// ---- The readout that follows the pointer ----
const globo = $('globo');
function mostrarGlobo(titulo, filas, x, y) {
  globo.replaceChildren(el('div', { class: 't', text: titulo }), ...filas.map((f) => el('div', { class: 'f' }, f.clase ? el('i', { class: f.clase }) : null, el('b', { text: f.valor }), f.et ? el('span', { text: f.et }) : null)));
  globo.hidden = false;
  const r = globo.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight;
  let gx = x + 14, gy = y - r.height - 12;
  if (gx + r.width > vw - 8) gx = x - r.width - 14;
  if (gx < 8) gx = Math.max(8, Math.min(vw - r.width - 8, x - r.width / 2));
  if (gy < 8) gy = Math.min(vh - r.height - 8, y + 18);
  globo.style.left = `${Math.round(gx)}px`; globo.style.top = `${Math.round(gy)}px`;
}
const quitarGlobo = () => { globo.hidden = true; };
const filasDe = (s) => String(s || '').split('\n').filter(Boolean).map((linea) => { const [valor, et] = linea.split('|'); return { valor, et }; });
function alToque(ev) {
  const t = ev.target.closest?.('.toque');
  if (!t) return;
  const r = t.getBoundingClientRect(), teclado = ev.type === 'focusin';
  mostrarGlobo(t.dataset.t, filasDe(t.dataset.s), teclado ? r.left + r.width / 2 : ev.clientX, teclado ? r.top + 24 : ev.clientY);
}
document.addEventListener('pointerover', alToque);
document.addEventListener('pointermove', (ev) => { if (ev.target.closest?.('.toque')) alToque(ev); });
document.addEventListener('focusin', alToque);
document.addEventListener('pointerout', (ev) => { if (ev.target.closest?.('.toque') && ev.pointerType === 'mouse') quitarGlobo(); });
document.addEventListener('focusout', (ev) => { if (ev.target.closest?.('.toque, .zona')) quitarGlobo(); });
document.addEventListener('pointerdown', (ev) => { if (!ev.target.closest?.('.toque, .zona')) quitarGlobo(); });
window.addEventListener('scroll', quitarGlobo, { passive: true });

// ---- Hour by hour ----
// Columns of a point: ts, temp, humidity, wind, gust, pressure, rain, solar, uv, dew point.
const MEDIDAS = {
  temp: { titulo: 'Temperatura y punto de rocío, °C', fmt: grados, eje: (v) => `${n0(v)}°`, series: [{ i: 1, clase: 'c-temp', nombre: 'Temperatura', max: true, min: true }, { i: 9, clase: 'c-rocio', nombre: 'Punto de rocío' }] },
  humedad: { titulo: 'Humedad relativa, %', fmt: (v) => `${n0(v)} %`, corto: n0, eje: n0, cero: true, tope: 100, series: [{ i: 2, clase: 'c-humedad', nombre: 'Humedad', relleno: true, max: true, min: true }] },
  viento: { titulo: 'Viento y rachas, km/h', fmt: (v) => `${n0(v)} km/h`, corto: n0, eje: n0, cero: true, tope: 20, series: [{ i: 3, clase: 'c-viento', nombre: 'Viento' }, { i: 4, clase: 'c-racha', nombre: 'Racha', max: true }] },
  lluvia: { titulo: 'Lluvia, mm', columnas: true },
  presion: { titulo: 'Presión, hPa', fmt: (v) => `${n1(v)} hPa`, corto: n0, eje: n0, series: [{ i: 5, clase: 'c-presion', nombre: 'Presión', max: true, min: true }] },
  solar: { titulo: 'Radiación solar, W/m²', fmt: (v) => `${n0(v)} W/m²`, corto: n0, eje: n0, cero: true, tope: 200, series: [{ i: 7, clase: 'c-solar', nombre: 'Radiación', relleno: true, max: true }] },
};

/** Marks for the time axis. One day: a line every 3 hours, the hour every 6 and the day at midnight. Longer: a line at each midnight and the day's name under its noon. */
function marcasDeTiempo(desde, hasta, dias) {
  const out = [];
  if (dias === 1) {
    for (let t = Math.ceil((desde - DESFASE) / 10_800) * 10_800 + DESFASE; t <= hasta; t += 10_800) { const h = loc(t).getUTCHours(); out.push({ ts: t, et: h === 0 ? diaCorto(t) : h % 6 === 0 ? `${dos(h)}:00` : '', fuerte: h === 0 }); }
    return out;
  }
  for (let t = Math.floor((desde - DESFASE) / 86_400) * 86_400 + DESFASE; t <= hasta; t += 86_400) {
    if (t >= desde) out.push({ ts: t, et: '' });
    const medio = Math.min(Math.max(t + 43_200, desde), hasta);
    if (Math.min(t + 86_400, hasta) - Math.max(t, desde) > 21_600) out.push({ ts: (Math.max(t, desde) + Math.min(t + 86_400, hasta)) / 2, et: diaCorto(medio), sinRaya: true });
  }
  return out.sort((x, y) => x.ts - y.ts);
}
const cercano = (lista, t) => { let a = 0, b = lista.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (lista[m] < t) a = m; else b = m; } return Math.abs(lista[a] - t) <= Math.abs(lista[b] - t) ? a : b; };

function pintarSerie() {
  const s = S.serie, conf = MEDIDAS[S.medida], lienzo = $('serie'), tabla = $('serie-tabla').lastElementChild;
  lienzo.classList.remove('espera');
  $('serie-leyenda').hidden = true;
  $('serie-tabla').hidden = !s || !s.puntos.length;
  if (!s || !s.puntos.length) { $('serie-sub').textContent = conf.titulo; lienzo.replaceChildren(el('p', { class: 'vacio', text: 'Todavía no hay datos de este periodo. El historial se está guardando.' })); tabla.replaceChildren(); return; }
  const ancho = Math.floor(lienzo.clientWidth) || 320;
  if (conf.columnas) return pintarLluviaPorHora(s, ancho, lienzo, tabla);
  $('serie-sub').textContent = conf.titulo;
  const series = conf.series.map((c) => ({ ...c, puntos: s.puntos.map((p) => [p[0], p[c.i]]) }));
  const { svg: dibujo, geo } = lineas({ ancho, series, desde: s.desde, hasta: s.hasta, marcas: marcasDeTiempo(s.desde, s.hasta, S.dias), cero: conf.cero, tope: conf.tope, formato: conf.corto || conf.fmt, formatoEje: conf.eje, hueco: S.dias > 3 ? 5400 : 2700 });
  lienzo.innerHTML = dibujo;
  if (series.length > 1) { $('serie-leyenda').hidden = false; $('serie-leyenda').replaceChildren(...series.map((c) => el('span', {}, el('i', { class: c.clase }), c.nombre))); }
  mira(lienzo, geo, series, conf, s.puntos.map((p) => p[0]));
  // The table: one row per hour (every 3 or 6 hours on longer periods), newest first.
  const cada = S.dias === 1 ? 3600 : S.dias <= 3 ? 3 * 3600 : 6 * 3600, ts = s.puntos.map((p) => p[0]), filas = [];
  for (let t = Math.floor((s.hasta - DESFASE) / cada) * cada + DESFASE; t >= s.desde; t -= cada) { const i = cercano(ts, t); if (Math.abs(ts[i] - t) <= 1500) filas.push([t, s.puntos[i]]); }
  tabla.replaceChildren(el('table', {}, el('thead', {}, el('tr', {}, el('th', { text: 'Hora' }), ...series.map((c) => el('th', { text: c.nombre })))),
    el('tbody', {}, ...filas.map(([t, p]) => el('tr', {}, el('td', { text: `${diaCorto(t)}, ${hhmm(t)}` }), ...series.map((c) => el('td', { text: tiene(p[c.i]) ? conf.fmt(p[c.i]) : '—' })))))));
}

/** The crosshair: the pointer (or the arrow keys) picks a time, the readout lists every series at that time. */
function mira(lienzo, geo, series, conf, tiempos) {
  const zona = lienzo.querySelector('.zona'), linea = lienzo.querySelector('#mira'), puntos = lienzo.querySelector('#mira-puntos');
  const x = (t) => geo.ml + ((t - geo.desde) / (geo.hasta - geo.desde)) * geo.w, y = (v) => geo.mt + geo.h - ((v - geo.min) / (geo.max - geo.min)) * geo.h;
  let idx = null;
  const poner = (i, cx, cy) => {
    idx = i;
    const t = tiempos[i], px = x(t), r = lienzo.getBoundingClientRect();
    linea.setAttribute('x1', px); linea.setAttribute('x2', px); linea.setAttribute('visibility', 'visible');
    const vals = series.map((c) => ({ c, v: c.puntos[i][1] })).filter((o) => tiene(o.v));
    puntos.innerHTML = vals.map((o) => `<circle class="mira-p ${o.c.clase}" cx="${px.toFixed(1)}" cy="${y(o.v).toFixed(1)}" r="4"/>`).join('');
    mostrarGlobo(`${diaCorto(t)}, ${hhmm(t)}`, vals.length ? vals.map((o) => ({ clase: o.c.clase, valor: conf.fmt(o.v), et: o.c.nombre })) : [{ valor: 'Sin dato' }], cx ?? r.left + px, cy ?? r.top + geo.mt + 8);
  };
  const quitar = () => { linea.setAttribute('visibility', 'hidden'); puntos.innerHTML = ''; quitarGlobo(); };
  const desdePuntero = (ev) => { const r = zona.getBoundingClientRect(); poner(cercano(tiempos, geo.desde + ((ev.clientX - r.left) / r.width) * (geo.hasta - geo.desde)), ev.clientX, ev.clientY); };
  zona.addEventListener('pointermove', desdePuntero);
  zona.addEventListener('pointerdown', desdePuntero);
  zona.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'mouse') quitar(); });
  zona.addEventListener('focus', () => poner(idx ?? tiempos.length - 1));
  zona.addEventListener('blur', quitar);
  zona.addEventListener('keydown', (ev) => {
    const paso = { ArrowLeft: -1, ArrowRight: 1, PageUp: -12, PageDown: 12 }[ev.key];
    if (paso) poner(Math.max(0, Math.min(tiempos.length - 1, (idx ?? tiempos.length - 1) + paso)));
    else if (ev.key === 'Home') poner(0); else if (ev.key === 'End') poner(tiempos.length - 1); else return;
    ev.preventDefault();
  });
}

/** Rain: the 5-minute amounts added up by the hour (by three hours on a week). An hour with no record is "sin dato". */
function pintarLluviaPorHora(s, ancho, lienzo, tabla) {
  const tam = S.dias > 3 ? 3 * 3600 : 3600, cajas = new Map();
  const ini = Math.floor((s.desde - DESFASE) / tam) * tam + DESFASE + (((s.desde - DESFASE) % tam) ? tam : 0);
  for (let t = ini; t < s.hasta; t += tam) cajas.set(t, null);
  let archivado = 0;
  for (const p of s.puntos) { if (!tiene(p[6])) continue; archivado = Math.max(archivado, p[0]); const t = Math.floor((p[0] - DESFASE) / tam) * tam + DESFASE; if (cajas.has(t)) cajas.set(t, (cajas.get(t) ?? 0) + p[6]); }
  const dias = [...cajas.keys()].filter((t) => loc(t).getUTCHours() === 0);
  const datos = [...cajas].map(([t, v]) => {
    const h = loc(t).getUTCHours(), fin = t + tam, mm = tiene(v) ? Math.round(v * 10) / 10 : null;
    // One day: the hour every 6. Longer: the day's name under its noon.
    const et = S.dias === 1 ? (h === 0 ? diaCorto(t) : h % 6 === 0 ? `${dos(h)}:00` : '') : (h === 12 ? diaCorto(t) : '');
    return { ts: t, v: mm, futuro: !tiene(v) && t > archivado, et, fuerte: S.dias === 1 && h === 0, t: `${diaCorto(t)}, de ${hhmm(t)} a ${hhmm(fin)}`, s: `${n1(mm)} mm|lluvia` };
  });
  const total = datos.reduce((a, d) => a + (d.v ?? 0), 0);
  $('serie-sub').textContent = `${S.dias > 3 ? 'Lluvia cada 3 horas' : 'Lluvia por hora'}, mm. En el periodo: ${n1(total)} mm.`;
  if (total > 0) lienzo.innerHTML = columnas({ ancho, datos, formato: (v) => n1(v), formatoEje: n0, topeMin: S.dias > 3 ? 4 : 2 });
  else lienzo.replaceChildren(el('p', { class: 'vacio', text: dias.length > 1 ? 'No llovió en estos días.' : 'No ha llovido en las últimas 24 horas.' }));
  const con = datos.filter((d) => d.v > 0).reverse();
  tabla.replaceChildren(con.length
    ? el('table', {}, el('thead', {}, el('tr', {}, el('th', { text: 'Hora' }), el('th', { text: 'Lluvia' }))), el('tbody', {}, ...con.map((d) => el('tr', {}, el('td', { text: d.t }), el('td', { text: `${n1(d.v)} mm` })))))
    : el('p', { class: 'nota', text: 'No llovió en este periodo.' }));
}

// ---- Day by day ----
function pintarDias() {
  const datosMes = S.mesDias, [a, m] = S.mes.split('-').map(Number), hoy = S.hoy;
  $('mes').textContent = `${(window.innerWidth < 380 ? MES3 : MESES)[m - 1]} ${a}`;
  const primero = (S.estaciones.find((e) => e.id === S.e)?.desde || hoy).slice(0, 7);
  $('mes-antes').disabled = S.mes <= primero; $('mes-despues').disabled = S.mes >= hoy.slice(0, 7);
  for (const id of ['dias-temp', 'dias-lluvia']) $(id).classList.remove('espera');
  if (!datosMes) return;
  const porDia = new Map(datosMes.map((d) => [d.local_date, d])), n = diasDelMes(a, m), datos = [];
  for (let d = 1; d <= n; d++) {
    const iso = `${a}-${dos(m)}-${dos(d)}`;
    if (iso > hoy) { datos.push({ iso, d, x: null, futuro: true, et: d % 5 === 0 ? String(d) : '' }); continue; }
    const x = porDia.get(iso), f = fechaDe(iso), titulo = `${DIA3[f.sem]} ${d} de ${MESES[m - 1]}`;
    const texto = x ? [`${grados(x.temp_min_c) ?? '—'} a ${grados(x.temp_max_c) ?? '—'}|mínima y máxima`, tiene(x.rain_mm) ? `${n1(x.rain_mm)} mm|lluvia` : null, tiene(x.gust_max_kmh) ? `${n0(x.gust_max_kmh)} km/h|racha más fuerte` : null].filter(Boolean).join('\n') : '';
    datos.push({ iso, d, x, et: d === 1 || d % 5 === 0 ? String(d) : '', fuerte: iso === hoy, t: titulo, s: texto });
  }
  const con = datos.filter((d) => d.x), pasados = datos.filter((d) => !d.futuro), ancho1 = Math.floor($('dias-temp').clientWidth) || 320;
  for (const id of ['dias-lluvia', 'dias-tabla']) $(id).hidden = !con.length;
  for (const id of ['dias-temp', 'dias-lluvia']) $(id).previousElementSibling.hidden = !con.length;
  if (!con.length) {
    $('dias-resumen').textContent = '';
    $('dias-temp').replaceChildren(el('p', { class: 'vacio', text: 'Este mes todavía no está guardado. El historial se lee solo, del más reciente hacia atrás.' }));
    $('dias-lluvia').replaceChildren(); $('dias-tabla').lastElementChild.replaceChildren(); return;
  }
  $('dias-temp').innerHTML = rangos({ ancho: ancho1, datos: datos.map((d) => ({ ...d, lo: d.x?.temp_min_c ?? null, hi: d.x?.temp_max_c ?? null })), formato: grados, formatoEje: (v) => `${n0(v)}°`, sinDato: 'Sin dato|este día' });
  if (con.some((d) => d.x.rain_mm > 0)) $('dias-lluvia').innerHTML = columnas({ ancho: ancho1, datos: datos.map((d) => ({ ...d, v: d.x ? d.x.rain_mm : null })), formato: (v) => n1(v), formatoEje: n0, topeMin: 5, alto: 132, sinDato: 'Sin dato|este día' });
  else $('dias-lluvia').replaceChildren(el('p', { class: 'nota sin-lluvia', text: S.mes === hoy.slice(0, 7) ? 'No ha llovido en lo que va del mes.' : 'No llovió este mes.' }));
  // The month in a sentence.
  const lluvia = con.reduce((s, d) => s + (d.x.rain_mm ?? 0), 0), mojados = con.filter((d) => d.x.rain_mm >= 1).length, heladas = con.filter((d) => tiene(d.x.temp_min_c) && d.x.temp_min_c <= 0).length;
  const fria = con.filter((d) => tiene(d.x.temp_min_c)).reduce((p, d) => (!p || d.x.temp_min_c < p.x.temp_min_c ? d : p), null), cal = con.filter((d) => tiene(d.x.temp_max_c)).reduce((p, d) => (!p || d.x.temp_max_c > p.x.temp_max_c ? d : p), null);
  const r = $('dias-resumen'); r.replaceChildren(el('b', { text: `${n1(lluvia)} mm` }), ` de lluvia${mojados ? ` en ${plural(mojados, 'día', 'días')}` : ''}.`);
  if (fria && cal) r.append(' Mínima ', el('b', { text: grados(fria.x.temp_min_c) }), ` el ${fria.d}, máxima `, el('b', { text: grados(cal.x.temp_max_c) }), ` el ${cal.d}.`);
  if (heladas) r.append(` ${plural(heladas, 'día', 'días')} con helada.`);
  if (con.length < pasados.length) r.append(` ${plural(pasados.length - con.length, 'día', 'días')} sin datos.`);
  $('dias-tabla').lastElementChild.replaceChildren(el('table', {}, el('thead', {}, el('tr', {}, ...['Día', 'Mín', 'Máx', 'Lluvia', 'Racha'].map((t) => el('th', { text: t })))),
    el('tbody', {}, ...[...pasados].reverse().map((d) => el('tr', {}, el('td', { class: d.iso === hoy ? 'fuerte' : null, text: `${DIA3[fechaDe(d.iso).sem]} ${d.d}` }),
      ...(d.x ? [grados(d.x.temp_min_c) ?? '—', grados(d.x.temp_max_c) ?? '—', tiene(d.x.rain_mm) ? `${n1(d.x.rain_mm)} mm` : '—', tiene(d.x.gust_max_kmh) ? `${n0(d.x.gust_max_kmh)} km/h` : '—'].map((t) => el('td', { text: t })) : [el('td', { colspan: 4, class: 'sd', text: 'sin dato' })]))))));
}

// ---- Month by month ----
function pintarMeses() {
  const lista = [...(S.meses || [])].reverse(), caja = $('meses');
  if (!lista.length) { caja.replaceChildren(el('p', { class: 'vacio', text: 'Los meses aparecen conforme se guarda el historial.' })); return; }
  const tope = Math.max(1, ...lista.map((x) => x.rain_mm ?? 0)), ver = S.todosLosMeses ? lista : lista.slice(0, 6);
  caja.replaceChildren(...ver.map((x) => {
    const [a, m] = x.mes.split('-').map(Number), completo = x.dias >= diasDelMes(a, m);
    return el('div', { class: 'mes-fila' },
      el('p', { class: 'nombre' }, `${MES3[m - 1]} ${a}`, completo ? null : el('small', { text: plural(x.dias, 'día', 'días') })),
      el('div', { class: 'lluvia' }, el('div', { class: 'barra-ll' }, el('i', { style: `width:${Math.max(tiene(x.rain_mm) && x.rain_mm > 0 ? 2 : 0, ((x.rain_mm ?? 0) / tope) * 100).toFixed(1)}%` })),
        el('p', { class: 'mm' }, tiene(x.rain_mm) ? n1(x.rain_mm) : '—', el('small', { text: ' mm' }))),
      el('p', { class: 'resto' }, 'De ', el('b', { text: grados(x.temp_min_c) ?? '—' }), ' a ', el('b', { text: grados(x.temp_max_c) ?? '—' }), x.dias_lluvia ? `, ${plural(x.dias_lluvia, 'día', 'días')} de lluvia` : '', x.dias_helada ? `, ${plural(x.dias_helada, 'helada', 'heladas')}` : ''));
  }));
  if (lista.length > 6) caja.append(el('button', { class: 'mas', type: 'button', id: 'ver-meses', text: S.todosLosMeses ? 'Ver solo los últimos 6' : `Ver los ${lista.length} meses` }));
}

// ---- The data: how it is going, and the downloads ----
function pintarEstado() {
  const e = S.estado?.estaciones.find((x) => x.id === S.e), caja = $('estado');
  if (!e) { caja.replaceChildren(); return; }
  const lineaE = (clase, ...hijos) => el('p', { class: 'linea-e' }, el('span', { class: `punto-e ${clase}` }), el('span', {}, ...hijos));
  const hace = (s) => (s < 90 ? 'hace un minuto' : s < 3600 ? `hace ${Math.round(s / 60)} minutos` : s < 86_400 ? `hace ${plural(Math.round(s / 3600), 'hora', 'horas')}` : `hace ${plural(Math.round(s / 86_400), 'día', 'días')}`);
  const u = e.ultima, err = e.llamadas.error, a = e.archivo, filas = [];
  if (err) filas.push(lineaE('mal', el('b', { text: 'La última lectura falló. ' }), `${err.texto}. Se intenta de nuevo cada 5 minutos.`));
  else if (!u) filas.push(lineaE('aviso', 'Todavía no llega la primera lectura. Llega sola en unos minutos.'));
  else if (u.hace_s > 25 * 60) filas.push(lineaE('aviso', el('b', { text: 'La estación no reporta. ' }), `Su última lectura fue ${hace(u.hace_s)}; puede estar apagada o sin internet.`));
  else filas.push(lineaE('bien', el('b', { text: 'La estación reporta. ' }), `Última lectura ${hace(u.hace_s)}.`));
  if (a.dias) {
    const faltan = a.pendientes + a.con_error;
    if (faltan > 0) filas.push(el('div', {}, lineaE('aviso', el('b', { text: `${a.leidos.toLocaleString('es-MX')} de ${a.dias.toLocaleString('es-MX')} días guardados. ` }), `Los ${faltan.toLocaleString('es-MX')} que faltan se leen solos, unos 120 por hora, del más reciente hacia atrás.`),
      el('div', { class: 'medidor', role: 'img', 'aria-label': `${Math.round((a.leidos / a.dias) * 100)} por ciento del historial guardado` }, el('i', { style: `width:${((a.leidos / a.dias) * 100).toFixed(1)}%` }))));
    else filas.push(lineaE('bien', el('b', { text: 'Historial completo. ' }), `${a.con_datos.toLocaleString('es-MX')} días desde el ${fechaLarga(a.primero || e.desde)}: ${a.registros.toLocaleString('es-MX')} registros, uno cada 5 minutos.${a.sin_datos ? ` La estación no tiene datos de ${plural(a.sin_datos, 'día', 'días')}.` : ''}`));
    if (a.con_error && !a.pendientes) filas.push(lineaE('mal', `${plural(a.con_error, 'día no se pudo', 'días no se pudieron')} leer. Se reintentan cada hora.`));
  }
  if (a.descartados) filas.push(lineaE('', el('b', { text: `${plural(a.descartados, 'registro traía', 'registros traían')} un valor imposible` }), ` (en ${plural(a.dias_con_descartes, 'día', 'días')}): 240 km/h de viento, 1,250 mm de lluvia. Ese valor no entra en sumas ni máximas; el original queda guardado.`));
  filas.push(lineaE('', `Llamadas a Weather Underground hoy: ${e.llamadas.hoy.toLocaleString('es-MX')} de 1,500.`));
  caja.replaceChildren(...filas);
  $('pie').replaceChildren(`Datos de la estación ${e.id} en `, el('a', { href: `https://www.wunderground.com/dashboard/pws/${encodeURIComponent(e.id)}`, rel: 'noopener', target: '_blank', text: 'Weather Underground' }), ', guardados en la base de Dos Búhos. Horas de San Miguel de Allende.');
  pintarDescargas();
}
function pintarDescargas() {
  const e = S.estaciones.find((x) => x.id === S.e), hoy = S.hoy;
  if (!e || !hoy) return;
  const [a, m] = S.mes.split('-').map(Number), restar = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
  const p = $('bajar-periodo').value, inicio = e.desde && e.desde > restar(hoy, 1099) ? e.desde : restar(hoy, 1099);
  const [desde, hasta] = p === 'anio' ? [`${hoy.slice(0, 4)}-01-01`, hoy] : p === 'mes' ? [`${S.mes}-01`, [`${S.mes}-${dos(diasDelMes(a, m))}`, hoy].sort()[0]] : p === '30' ? [restar(hoy, 29), hoy] : [inicio, hoy];
  const liga = (t, titulo, sub) => el('a', { href: `api/csv?e=${encodeURIComponent(S.e)}&t=${t}&desde=${desde}&hasta=${hasta}` }, svg('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>'), el('span', {}, el('b', { text: titulo }), el('small', { text: sub })));
  $('bajar-lista').replaceChildren(
    liga('dias', 'Resumen por día', 'Mínima, máxima, lluvia, viento y más'),
    liga('historial', 'Registros cada 5 minutos', 'El archivo completo de la estación'),
    liga('lecturas', 'Lecturas en vivo', 'Lo que marcaba al momento de leerla'));
}

// ---- Loading ----
const esperar = (...ids) => ids.forEach((id) => $(id).classList.add('espera'));
async function cargarAhora() {
  const [est, a] = await Promise.all([api('estado'), S.e ? api(conE('ahora')) : null]);
  S.estado = est; S.hoy = est.hoy; S.estaciones = est.estaciones;
  if (!S.e) { S.e = (est.estaciones.find((x) => x.activa) || est.estaciones[0])?.id || null; S.ahora = S.e ? await api(conE('ahora')) : null; } else S.ahora = a;
  if (!S.mes) S.mes = est.hoy.slice(0, 7);
  const donde = $('donde'), varias = est.estaciones.length > 1;
  if (varias && donde.tagName !== 'SELECT') { const sel = el('select', { class: 'donde', id: 'donde', 'aria-label': 'Estación' }); donde.replaceWith(sel); sel.addEventListener('change', () => { S.e = sel.value; S.mes = S.hoy.slice(0, 7); todo(); }); }
  if (varias) $('donde').replaceChildren(...est.estaciones.map((x) => el('option', { value: x.id, selected: x.id === S.e, text: x.nombre }))); else $('donde').textContent = est.estaciones[0]?.nombre || '';
  pintarAhora(); pintarTablero(); pintarEstado();
}
async function cargarSerie() { esperar('serie'); S.serie = await api(conE(`serie?dias=${S.dias}`)); pintarSerie(); pintarTablero(); }
async function cargarDias() {
  esperar('dias-temp', 'dias-lluvia');
  const [a, m] = S.mes.split('-').map(Number), mes = S.mes;
  const r = await api(conE(`dias?desde=${mes}-01&hasta=${mes}-${dos(diasDelMes(a, m))}`));
  if (mes !== S.mes) return;                                           // the stepper moved on while this was loading
  S.mesDias = r.dias; pintarDias(); pintarDescargas();
}
async function cargarMeses() { S.meses = (await api(conE('meses'))).meses; pintarMeses(); }
function fallo(e) {
  console.error(e);
  if (!S.ahora) $('pregon').replaceChildren(el('span', { class: 'hora', text: 'No se pudo leer Sereno. Revisa tu conexión.' }), el('span', { class: 'como', text: 'Sin señal' }));
  document.querySelectorAll('.espera').forEach((x) => x.classList.remove('espera'));
}
async function todo() {
  const boton = $('recargar'); boton.classList.add('girando');
  try { await cargarAhora(); if (S.e) await Promise.all([cargarSerie(), cargarDias(), cargarMeses()]); } catch (e) { fallo(e); }
  boton.classList.remove('girando');
}

// ---- Controls ----
$('recargar').addEventListener('click', todo);
$('medida').addEventListener('change', (ev) => { S.medida = ev.target.value; pintarSerie(); });
$('tramo').addEventListener('click', (ev) => {
  const b = ev.target.closest('button[data-dias]'); if (!b) return;
  S.dias = Number(b.dataset.dias);
  $('tramo').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  cargarSerie().catch(fallo);
});
const moverMes = (n) => { const [a, m] = S.mes.split('-').map(Number), d = new Date(Date.UTC(a, m - 1 + n, 1)); S.mes = `${d.getUTCFullYear()}-${dos(d.getUTCMonth() + 1)}`; S.mesDias = null; pintarDias(); cargarDias().catch(fallo); };
$('mes-antes').addEventListener('click', () => moverMes(-1));
$('mes-despues').addEventListener('click', () => moverMes(1));
$('meses').addEventListener('click', (ev) => { if (ev.target.id === 'ver-meses') { S.todosLosMeses = !S.todosLosMeses; pintarMeses(); } });
$('bajar-periodo').addEventListener('change', pintarDescargas);

// Charts are drawn at their container's width: draw them again when it changes.
let anchoPrevio = window.innerWidth, espera = null;
window.addEventListener('resize', () => { if (window.innerWidth === anchoPrevio) return; anchoPrevio = window.innerWidth; clearTimeout(espera); espera = setTimeout(() => { pintarSerie(); pintarDias(); }, 150); });

// Fresh without asking: the reading every minute, the charts every five, while the page is in view.
let vuelta = 0;
setInterval(() => {
  if (document.hidden || !S.e) return;
  vuelta++;
  cargarAhora().then(() => (vuelta % 5 === 0 ? Promise.all([cargarSerie(), S.mes === S.hoy.slice(0, 7) ? cargarDias() : null, vuelta % 60 === 0 ? cargarMeses() : null]) : null)).catch(fallo);
}, 60_000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.e) cargarAhora().catch(fallo); });

todo();
