// The satellite: GOES-East over the station, played back over the last two hours. Infrared comes live from NOAA
// (a new image every 5 to 10 minutes; cold, high cloud tops are the brightest), colour from NASA (prettier, about an
// hour and a half behind), rain radar from RainViewer where a radar reaches. The map library is Leaflet, served
// from this app; nothing is asked from any of them until this view is opened.
import { poner, el, hhmm, isoDe, DIA3, fechaDe, enF } from '../lib/fmt.js';

const NOAA = 'https://nowcoast.noaa.gov/geoserver/satellite/wms', GIBS = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best';
const MODOS = { ir: ['Infrarrojo en vivo', 8, 10], color: ['Color', 90, 10], visible: ['Visible (de día)', 8, 10] };   // name, minutes behind, minutes between frames
let estado = null;   // { mapa, capas: Map, radar, modo, cuadros, i, reloj }

const leaflet = () => new Promise((ok, mal) => {
  if (window.L) return ok(window.L);
  document.head.append(el('link', { rel: 'stylesheet', href: 'vendor/leaflet.css' }));
  const s = el('script', { src: 'vendor/leaflet.js' }); s.onload = () => ok(window.L); s.onerror = () => mal(new Error('leaflet')); document.head.append(s);
});
const iso = (ms) => new Date(ms).toISOString().replace('.000Z', 'Z');
function cuadros(modo) { const [, atras, paso] = MODOS[modo], fin = Math.floor((Date.now() - atras * 60_000) / (paso * 60_000)) * paso * 60_000; return Array.from({ length: 13 }, (_, k) => fin - (12 - k) * paso * 60_000); }

export const quieto = () => !!estado || !!document.getElementById('windy');
export function salir() { if (!estado) return; clearInterval(estado.reloj); estado.mapa.remove(); estado = null; }

async function bucle(caja, ctx, cabeza) {
  salir();
  const e = ctx.sitio();
  if (!e) { poner(caja, el('p', { class: 'vacio', text: 'La estación no tiene coordenadas.' })); return; }
  const div = el('div', { class: 'mapa' }), hora = el('span', { class: 'mapa-hora' }), barra = el('input', { type: 'range', min: '0', max: '12', value: '12', 'aria-label': 'Momento' }), jugar = el('button', { class: 'boton', type: 'button', text: 'Reproducir' });
  const modos = el('div', { class: 'opciones', role: 'group', 'aria-label': 'Imagen' }, Object.entries(MODOS).map(([id, m]) => el('button', { type: 'button', 'data-m': id, 'aria-pressed': String(id === 'ir'), text: m[0] })));
  const cRadar = el('input', { type: 'checkbox', checked: true }), cNombres = el('input', { type: 'checkbox', checked: true });
  poner(caja, cabeza, el('div', { class: 'mapa-barra' }, modos, el('span', { class: 'nota', text: 'GOES-East directo de NOAA y NASA, las últimas dos horas. En infrarrojo, lo más blanco son las nubes más altas y frías.' })),
    div, el('div', { class: 'mapa-barra' }, jugar, barra, hora, el('label', { class: 'casilla' }, cRadar, 'Radar de lluvia'), el('label', { class: 'casilla' }, cNombres, 'Nombres y fronteras')),
    el('p', { class: 'nota' }, 'Imágenes: NOAA (GOES-East, por nowCOAST) y NASA (GIBS). Radar: ', el('a', { href: 'https://www.rainviewer.com/', rel: 'noopener', target: '_blank', text: 'RainViewer' }), '; en el Bajío la cobertura de radar es parcial, así que el infrarrojo es la mejor guía. Más capas: ', el('a', { href: `https://zoom.earth/maps/satellite/#view=${e.lat},${e.lon},8z`, rel: 'noopener', target: '_blank', text: 'Zoom Earth' }), ' y ', el('a', { href: `https://www.windy.com/?${e.lat},${e.lon},8`, rel: 'noopener', target: '_blank', text: 'Windy' }), '.'));
  let L;
  try { L = await leaflet(); } catch { div.replaceWith(el('p', { class: 'vacio', text: 'No se pudo cargar el mapa.' })); return; }
  const mapa = L.map(div, { center: [e.lat, e.lon], zoom: 10, minZoom: 4, maxZoom: 12, zoomControl: true, attributionControl: false, worldCopyJump: true });
  L.tileLayer(`${GIBS}/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg`, { maxNativeZoom: 8, opacity: 0.6 }).addTo(mapa);
  mapa.createPane('nubes').style.zIndex = 300; mapa.createPane('radar').style.zIndex = 350; mapa.createPane('nombres').style.zIndex = 400; mapa.getPane('nombres').style.pointerEvents = 'none';
  const nombres = L.layerGroup([L.tileLayer(`${GIBS}/Reference_Features_15m/default/GoogleMapsCompatible_Level13/{z}/{y}/{x}.png`, { pane: 'nombres', maxNativeZoom: 9, opacity: 0.9 }), L.tileLayer(`${GIBS}/Reference_Labels_15m/default/GoogleMapsCompatible_Level13/{z}/{y}/{x}.png`, { pane: 'nombres', maxNativeZoom: 9 })]).addTo(mapa);
  for (const km of [10, 25, 50]) L.circle([e.lat, e.lon], { radius: km * 1000, color: '#f4b544', weight: 1, opacity: 0.55, fill: false, dashArray: '3 5', interactive: false }).addTo(mapa).bindTooltip(`${km} km`, { permanent: true, direction: 'top', className: 'rotulo', offset: [0, 0] });
  L.marker([e.lat, e.lon], { icon: L.divIcon({ className: '', html: '<div class="pin"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }), interactive: false }).addTo(mapa);
  estado = { mapa, capas: new Map(), radar: new Map(), radarLista: [], modo: 'ir', cuadros: cuadros('ir'), i: 12, reloj: null };
  const S = estado;

  const capa = (t) => {
    const k = `${S.modo}:${t}`;
    if (!S.capas.has(k)) S.capas.set(k, S.modo === 'color'
      ? L.tileLayer(`${GIBS}/GOES-East_ABI_GeoColor/default/${iso(t)}/GoogleMapsCompatible_Level7/{z}/{y}/{x}.png`, { pane: 'nubes', maxNativeZoom: 7, opacity: 0 })
      : L.tileLayer.wms(NOAA, { layers: S.modo === 'ir' ? 'goes_longwave_imagery' : 'goes_visible_imagery', format: 'image/png', transparent: true, version: '1.3.0', time: iso(t), pane: 'nubes', opacity: 0 }));
    return S.capas.get(k);
  };
  const radarEn = (t) => { if (!cRadar.checked || !S.radarLista.length) return null; const f = S.radarLista.reduce((a, b) => (Math.abs(b.time * 1000 - t) < Math.abs(a.time * 1000 - t) ? b : a)); if (Math.abs(f.time * 1000 - t) > 12 * 60_000) return null; if (!S.radar.has(f.path)) S.radar.set(f.path, L.tileLayer(`${S.radarHost}${f.path}/256/{z}/{x}/{y}/4/1_1.png`, { pane: 'radar', maxNativeZoom: 7, opacity: 0 })); return S.radar.get(f.path); };
  const mostrar = (i) => {
    S.i = i; barra.value = String(i);
    const t = S.cuadros[i], c = capa(t), r = radarEn(t);
    if (!mapa.hasLayer(c)) c.addTo(mapa);
    if (r && !mapa.hasLayer(r)) r.addTo(mapa);
    for (const x of S.capas.values()) x.setOpacity(x === c ? (S.modo === 'color' ? 1 : 0.92) : 0);
    for (const x of S.radar.values()) x.setOpacity(x === r ? 0.75 : 0);
    const min = Math.round((Date.now() - t) / 60_000), d = fechaDe(isoDe(t / 1000));
    hora.replaceChildren(`${DIA3[d.sem]} ${hhmm(t / 1000)}`, el('small', { text: min < 90 ? `hace ${min} min` : `hace ${Math.floor(min / 60)} h ${min % 60} min` }));
  };
  const parar = () => { clearInterval(S.reloj); S.reloj = null; jugar.textContent = 'Reproducir'; };
  jugar.addEventListener('click', () => { if (S.reloj) return parar(); jugar.textContent = 'Pausa'; S.reloj = setInterval(() => { if (document.hidden) return; mostrar((S.i + 1) % S.cuadros.length); }, 650); });
  barra.addEventListener('input', () => { parar(); mostrar(Number(barra.value)); });
  modos.addEventListener('click', (ev) => { const b = ev.target.closest('button[data-m]'); if (!b) return; parar(); for (const x of S.capas.values()) mapa.removeLayer(x); S.capas.clear(); S.modo = b.dataset.m; S.cuadros = cuadros(S.modo); modos.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); mostrar(12); });
  cRadar.addEventListener('change', () => mostrar(S.i));
  cNombres.addEventListener('change', () => { if (cNombres.checked) nombres.addTo(mapa); else mapa.removeLayer(nombres); });
  mostrar(12);
  // The radar's own list of frames (the last two hours).
  fetch('https://api.rainviewer.com/public/weather-maps.json').then((r) => r.json()).then((j) => { if (estado !== S) return; S.radarHost = j.host; S.radarLista = j.radar?.past || []; mostrar(S.i); }).catch(() => { cRadar.checked = false; cRadar.disabled = true; });
}

// ---- The view: Windy's live satellite and radar by default, our own GOES loop as one more choice ----
const VISTAS = { satellite: 'Satélite', radar: 'Radar', clouds: 'Nubes', wind: 'Viento', rain: 'Lluvia', bucle: 'GOES directo' };
const ZOOM = { satellite: 10, radar: 9, clouds: 8, wind: 9, rain: 8 };
let elegida = 'satellite';
const urlWindy = (e, ov) => `https://embed.windy.com/embed2.html?lat=${e.lat.toFixed(3)}&lon=${e.lon.toFixed(3)}&detailLat=${e.lat.toFixed(3)}&detailLon=${e.lon.toFixed(3)}&zoom=${ZOOM[ov]}&level=surface&overlay=${ov}&product=ecmwf&menu=&message=true&marker=true&calendar=now&pressure=${ov === 'wind' ? 'true' : ''}&type=map&location=coordinates&detail=&metricWind=km%2Fh&metricTemp=%C2%B0${enF() ? "F" : "C"}&radarRange=-1`;

export async function pintar(caja, ctx) {
  const e = ctx.sitio();
  if (!e) { poner(caja, el('p', { class: 'vacio', text: 'La estación no tiene coordenadas.' })); return; }
  if (document.getElementById('windy')?.dataset.ov === elegida || (elegida === 'bucle' && estado && caja.contains(estado.mapa.getContainer()))) return;
  const pestanas = el('div', { class: 'opciones', role: 'group', 'aria-label': 'Capa' }, Object.entries(VISTAS).map(([id, t]) => el('button', { type: 'button', 'data-v': id, 'aria-pressed': String(id === elegida), text: t })));
  pestanas.addEventListener('click', (ev) => { const b = ev.target.closest('button[data-v]'); if (b && b.dataset.v !== elegida) { elegida = b.dataset.v; salir(); pintar(caja, ctx); } });
  const cabeza = el('div', { class: 'cabeza' }, el('div', {}, el('h1', { class: 'titulo grande', text: 'El satélite' }),
    el('p', { class: 'bajada', text: 'Centrado en el viñedo (el punto). Dale play para ver cómo se mueven las nubes; arrastra y acerca con los dedos o la rueda.' })), pestanas);
  if (elegida === 'bucle') return bucle(caja, ctx, cabeza);
  salir();
  const nota = { satellite: 'Imagen de satélite en vivo, renovada cada 5 a 10 minutos. Abajo a la izquierda: BLUE es color, VIS visible de día, INF infrarrojo (de noche, lo blanco son nubes altas y frías).', radar: 'Radar de lluvia y rayos. En el Bajío la cobertura de radar es parcial: si no ves nada, revisa el satélite.', clouds: 'Nubes pronosticadas por el modelo europeo. Mueve la línea de tiempo para ver los próximos días.', wind: 'Viento pronosticado en la superficie, con la presión. Mueve la línea de tiempo para ver lo que viene.', rain: 'Lluvia pronosticada por el modelo europeo, hora por hora.' }[elegida];
  poner(caja, cabeza, el('div', { class: 'mapa windy' }, el('iframe', { id: 'windy', 'data-ov': elegida, src: urlWindy(e, elegida), title: `Mapa de ${VISTAS[elegida].toLowerCase()} centrado en la estación`, loading: 'lazy', allow: 'fullscreen' })),
    el('p', { class: 'nota', style: 'margin-top:10px' }, nota, ' Mapa de ', el('a', { href: `https://www.windy.com/?${elegida},${e.lat.toFixed(3)},${e.lon.toFixed(3)},${ZOOM[elegida]}`, rel: 'noopener', target: '_blank', text: 'Windy.com' }), ' (ábrelo ahí para pantalla completa y más capas).'));
}
