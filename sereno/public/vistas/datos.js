// The data: how the collector and the outside sources are doing, the downloads, and where everything comes from.
import { poner, el, tiene, n0, n1, fechaLarga, fechaCorta, hace, plural, sumarDias, grados, hhmm } from '../lib/fmt.js';

const FAM = { lluvia: 'la lluvia', viento: 'el viento', uv: 'el índice UV', sol: 'el sol', humedad: 'la humedad', presion: 'la presión', temperatura: 'la temperatura' };
let periodo = 'todo';

export async function pintar(caja, ctx) {
  const est = ctx.S.estado, e = est.estaciones.find((x) => x.id === ctx.S.e), hoy = est.hoy, ahora = est.ahora, u = e.ultima, err = e.llamadas.error, a = e.archivo, f = e.fuentes;
  const L = (clase, ...h) => el('p', { class: 'linea-e' }, el('span', { class: `punto-e ${clase}` }), el('span', {}, h)), filas = [];
  if (err) filas.push(L('mal', el('b', { text: 'La última lectura falló. ' }), `${err.texto}. Se intenta de nuevo cada 5 minutos.`));
  else if (!u) filas.push(L('aviso', 'Todavía no llega la primera lectura. Llega sola en unos minutos.'));
  else if (u.hace_s > 25 * 60) filas.push(L('aviso', el('b', { text: 'La estación no reporta. ' }), `Su última lectura fue ${hace(u.hace_s)}; puede estar apagada o sin internet.`));
  else filas.push(L('bien', el('b', { text: 'La estación reporta. ' }), `Última lectura ${hace(u.hace_s)}; se lee cada 5 minutos.`));
  if (a.dias) {
    const faltan = a.pendientes + a.con_error;
    if (faltan > 0) filas.push(el('div', {}, L('aviso', el('b', { text: `${n0(a.leidos)} de ${n0(a.dias)} días guardados. ` }), `Los ${n0(faltan)} que faltan se leen solos, unos 120 por hora, del más reciente hacia atrás.`), el('div', { class: 'medidor' }, el('i', { style: `width:${((a.leidos / a.dias) * 100).toFixed(1)}%` }))));
    else filas.push(L('bien', el('b', { text: 'Historial completo. ' }), `${n0(a.con_datos)} días desde el ${fechaLarga(a.primero || e.desde)}: ${n0(a.registros)} registros, uno cada 5 minutos.${a.sin_datos ? ` La estación no tiene datos de ${plural(a.sin_datos, 'día', 'días')}.` : ''}`));
  }
  if (a.descartados) filas.push(L('', el('b', { text: `${plural(a.descartados, 'registro traía', 'registros traían')} un valor imposible` }), ` (en ${plural(a.dias_con_descartes, 'día', 'días')}): ${Object.entries(a.descartes).sort((x, y) => y[1] - x[1]).map(([k, n]) => `${n0(n)} en ${FAM[k] || k}`).join(', ')}. Ese valor no entra en sumas ni máximas; el original queda guardado y sale marcado en la descarga.`));
  if (a.temperaturas_raras?.length) filas.push(el('div', { class: 'raros' }, el('p', { class: 'nota', text: 'Temperaturas que el sensor mandó y Sereno descartó, porque no cuadran con lo que marcaba una hora y media antes y después, o están fuera de lo que se ha visto en San Miguel:' }),
    el('ul', {}, a.temperaturas_raras.map((r) => el('li', {}, el('b', { text: grados(r.valor) }), ` el ${fechaCorta(r.fecha)} de ${r.fecha.slice(0, 4)} a las ${hhmm(r.ts)}${r.n > 1 ? ` (y ${plural(r.n - 1, 'registro más', 'registros más')} ese día)` : ''}`)))));
  const fuente = (k, nombre, cada) => { const s = f[k]; return !s ? L('aviso', `${nombre}: se lee por primera vez en unos minutos.`) : s.error ? L('mal', el('b', { text: `${nombre} no respondió. ` }), `${s.error}. Se intenta de nuevo ${cada}.`) : L('bien', el('b', { text: `${nombre}. ` }), `Leído ${hace(ahora - s.leido)}.`); };
  filas.push(fuente('met', 'Pronóstico por hora (MET Noruega)', 'en media hora'), fuente('wu5', 'Pronóstico de cinco días (Weather Underground)', 'en una hora'));
  filas.push(e.clima ? L('bien', el('b', { text: 'Clima de la zona (NASA POWER). ' }), `Del ${fechaCorta(e.clima.desde)} de ${e.clima.desde.slice(0, 4)} al ${fechaCorta(e.clima.hasta)} de ${e.clima.hasta.slice(0, 4)}; se pone al día cada semana.`) : f.power?.error ? L('mal', el('b', { text: 'El clima de la zona no se pudo leer. ' }), `${f.power.error}. Se intenta de nuevo en una hora.`) : L('aviso', el('b', { text: 'Leyendo el clima de la zona. ' }), f.power?.avance ? `Va en ${f.power.avance.slice(0, 4)}; son 45 años, ocho por vuelta.` : 'Empieza en unos minutos.'));
  if (e.sol && e.sol.dias >= 20 && Math.abs(e.sol.k - 1) > 0.03) filas.push(L('', `El sensor de sol marca ${n0(e.sol.k * 100)} % de lo que da un cielo despejado en sus días más claros. Sereno lo toma en cuenta al decir qué tan nublado está y al calcular la evapotranspiración.`));
  filas.push(L('', `Llamadas a Weather Underground hoy: ${n0(e.llamadas.hoy)} de 1,500.`));

  const restar = (iso, n) => sumarDias(iso, -n), inicio = e.desde && e.desde > restar(hoy, 1099) ? e.desde : restar(hoy, 1099);
  const [desde, hasta] = periodo === 'anio' ? [`${hoy.slice(0, 4)}-01-01`, hoy] : periodo === 'mes' ? [`${hoy.slice(0, 7)}-01`, hoy] : periodo === '30' ? [restar(hoy, 29), hoy] : [inicio, hoy];
  const sel = el('select', { class: 'campo', 'aria-label': 'Periodo de la descarga' }, [['todo', 'Todo el historial'], ['anio', 'Este año'], ['mes', 'Este mes'], ['30', 'Últimos 30 días']].map(([v, t]) => el('option', { value: v, selected: v === periodo, text: t })));
  sel.addEventListener('change', () => { periodo = sel.value; ctx.repintar(); });
  const liga = (t, titulo, sub) => el('a', { href: `api/csv?e=${encodeURIComponent(e.id)}&t=${t}&desde=${desde}&hasta=${hasta}`, html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>' }, el('span', {}, el('b', { text: titulo }), el('small', { text: sub })));
  poner(caja, el('div', { class: 'cabeza' }, el('div', {}, el('h1', { class: 'titulo grande', text: 'Los datos' }), el('p', { class: 'bajada', text: 'Todo lo que mide la estación queda guardado en la base de Dos Búhos y se puede bajar cuando haga falta.' }))),
    el('div', { class: 'estado' }, filas),
    el('section', { class: 'bloque' }, el('div', { class: 'cabeza' }, el('div', {}, el('h2', { class: 'titulo', text: 'Descargar en CSV' })), sel), el('div', { class: 'bajar' },
      liga('dias', 'Resumen por día', 'Mínima, máxima, lluvia, viento, sol, horas de helada'), liga('horas', 'Hora por hora', 'Promedios y extremos de cada hora'), liga('historial', 'Registros cada 5 minutos', 'El archivo completo de la estación'), liga('lecturas', 'Lecturas en vivo', 'Lo que marcaba al momento de leerla'))),
    el('section', { class: 'bloque' }, el('div', { class: 'cabeza' }, el('div', {}, el('h2', { class: 'titulo', text: 'De dónde sale cada cosa' }))),
      el('div', { class: 'estado nota' },
        el('p', {}, el('b', { text: 'La estación. ' }), `${e.id} en `, el('a', { href: `https://www.wunderground.com/dashboard/pws/${encodeURIComponent(e.id)}`, rel: 'noopener', target: '_blank', text: 'Weather Underground' }), `, a ${tiene(e.elev) ? n0(e.elev) : '—'} m de altura. Las horas son las de San Miguel de Allende.`),
        el('p', {}, el('b', { text: 'El pronóstico. ' }), el('a', { href: 'https://www.met.no/en', rel: 'noopener', target: '_blank', text: 'MET Norway' }), ' (CC BY 4.0) hora por hora; The Weather Company para los cinco días y sus textos. Sereno lo compara cada día con la estación y corrige el aviso de helada con ese error.'),
        el('p', {}, el('b', { text: 'Lo normal y los récords. ' }), el('a', { href: 'https://power.larc.nasa.gov/', rel: 'noopener', target: '_blank', text: 'NASA POWER' }), ': máximas, mínimas y lluvia de la zona día por día desde 1981. Es un reanálisis (un modelo ajustado a las observaciones), no una estación; Sereno lo lleva al sitio de la estación con los días que tienen las dos.'),
        el('p', {}, el('b', { text: 'El satélite. ' }), 'GOES-East de NOAA (infrarrojo en vivo, vía nowCOAST) y de NASA (color, vía GIBS); radar de ', el('a', { href: 'https://www.rainviewer.com/', rel: 'noopener', target: '_blank', text: 'RainViewer' }), '.'),
        el('p', {}, el('b', { text: 'El nombre. ' }), 'El sereno hacía la ronda de noche y cantaba la hora y el tiempo: «¡Las doce y sereno!».'))));
}
