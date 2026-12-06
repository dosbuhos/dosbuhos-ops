// The page with made-up weather, for working on the screen without a key or a Cloudflare login:
//   node scripts/demo.mjs            then open http://localhost:8788/
//   node scripts/demo.mjs 2026-12-05T23:10   pretends it is that local time (default: now)
// It runs the real collector against a made-up Weather Underground (a dry, cool December after a wet November, a
// rain spike on 20 Nov, two days of 240 km/h "wind", a day the station was off) into an in-memory database, then
// serves public/ and answers /api/* with the real Worker.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import worker from '../src/worker.js';
import { correr } from '../src/colecta.js';
import { diaLocal, inicioDia, sumarDias } from '../src/fechas.js';
import { base, falsoFetch, ID } from '../test/d1.js';

const PUERTO = Number(process.env.PORT || 8788), DIAS = Number(process.env.DIAS || 75);
const fingida = process.argv[2] ? Date.parse(`${process.argv[2]}:00-06:00`) / 1000 : Math.floor(Date.now() / 1000);
const reales = Date.now.bind(Date), arranque = reales();
const reloj = () => fingida + Math.floor((reales() - arranque) / 1000);

// A small seeded generator, so the made-up weather is the same on every run.
let semilla = 20261205;
const azar = () => { semilla = (semilla * 1664525 + 1013904223) % 4294967296; return semilla / 4294967296; };
const r1 = (n) => Math.round(n * 10) / 10, r2 = (n) => Math.round(n * 100) / 100;

/** The weather of one local day, a record every 5 minutes up to `hasta` (epoch), shaped like history/all. */
const cache = new Map();
function dia(fecha, hasta) {
  if (!cache.has(fecha)) {
    const t0 = inicioDia(fecha), n = Math.round((Date.parse(fecha) - Date.parse('2026-01-01')) / 86_400_000);
    const estacion = Math.cos(((n - 140) / 365) * 2 * Math.PI);                    // warm in May, cool in December
    const tmin = 8 + 5 * estacion + (azar() - 0.5) * 6, tmax = 25 + 4 * estacion + (azar() - 0.5) * 5, nubes = azar();
    const mes = Number(fecha.slice(5, 7)), llueve = (mes >= 6 && mes <= 10 ? azar() < 0.45 : azar() < 0.1) || fecha === '2026-11-26' || fecha === '2026-11-27';
    const horaLluvia = 14 + azar() * 6, cuanto = llueve ? 2 + azar() * 28 : 0, apagada = fecha === '2026-11-12', frio = fecha === '2026-11-30' ? -6 : fecha === '2026-12-02' ? -4 : 0;
    const filas = []; let acum = 0, viento = 4;
    for (let i = 0; i < 288; i++) {
      const ts = t0 + i * 300 + 200 + Math.floor(azar() * 60), h = (i * 5) / 60;
      if (apagada && h > 3 && h < 21) continue;
      if (azar() < 0.03) continue;                                                 // the odd record that never arrives
      const sol = h > 7 && h < 18.3 ? Math.sin(((h - 7) / 11.3) * Math.PI) : 0;
      const fase = h < 6.7 ? (h + 24 - 15.5) / 15.2 : h < 15.5 ? 1 - (h - 6.7) / 8.8 : (h - 15.5) / 15.2;   // 0 at the high, 1 at the low
      const temp = tmax + frio / 2 - (tmax - tmin - frio / 2) * (0.5 - 0.5 * Math.cos(fase * Math.PI)) + (azar() - 0.5) * 0.5;
      const hum = Math.max(18, Math.min(99, 96 - (temp - tmin - frio) * 3.6 + (azar() - 0.5) * 4)), rocio = temp - (100 - hum) / 5;
      viento = Math.max(0, viento * 0.8 + (2 + sol * 9 + (azar() - 0.5) * 6) * 0.2);
      const racha = viento * (1.2 + azar() * 0.9), pres = 1015 + 3 * Math.sin((n + h / 24) / 3) - 1.8 * Math.sin(((h - 4) / 12) * Math.PI);
      const cae = llueve && h >= horaLluvia && h < horaLluvia + 2.5 ? (cuanto / 30) * (0.4 + azar() * 1.2) : 0;
      acum += cae;
      let total = acum, uv = Math.round(sol * (11 - 2 * estacion) * (1 - nubes * 0.5)), vHigh = viento * 1.25, rHigh = racha, tasa = cae * 12;
      if (fecha === '2026-11-20' && h >= 7.05) { total = acum + (h < 7.3 ? 624.84 : 1249.68); if (h < 7.4) { tasa = 3749.3; uv = 191; } }
      if ((fecha === '2026-11-23' || fecha === '2026-11-24') && i === 170) { vHigh = 239.8; rHigh = 239.8; }
      filas.push({
        stationID: ID, tz: 'America/Mexico_City', obsTimeUtc: new Date(ts * 1000).toISOString().slice(0, 19) + 'Z', obsTimeLocal: new Date((ts - 21_600) * 1000).toISOString().slice(0, 19).replace('T', ' '),
        epoch: ts, lat: 20.903054, lon: -100.681054, solarRadiationHigh: r1(sol * 980 * (1 - nubes * 0.55) * (0.9 + azar() * 0.1)), uvHigh: uv, winddirAvg: Math.round((200 + 120 * Math.sin(h / 3.8) + azar() * 40) % 360),
        humidityHigh: Math.round(Math.min(99, hum + 1)), humidityLow: Math.round(hum - 1), humidityAvg: r1(hum), qcStatus: -1,
        metric: { tempHigh: r1(temp + 0.3), tempLow: r1(temp - 0.3), tempAvg: r1(temp), windspeedHigh: r1(vHigh), windspeedLow: r1(viento * 0.5), windspeedAvg: r1(viento), windgustHigh: r1(rHigh), windgustLow: r1(viento * 0.6), windgustAvg: r1(racha * 0.8),
          dewptHigh: r1(rocio + 0.3), dewptLow: r1(rocio - 0.3), dewptAvg: r1(rocio), windchillHigh: r1(temp + 0.3), windchillLow: r1(temp - 0.3), windchillAvg: r1(temp), heatindexHigh: r1(temp + 0.3), heatindexLow: r1(temp - 0.3), heatindexAvg: r1(temp),
          pressureMax: r2(pres + 0.1), pressureMin: r2(pres - 0.1), pressureTrend: 0, precipRate: r2(tasa), precipTotal: r2(total) },
      });
    }
    cache.set(fecha, filas);
  }
  return cache.get(fecha).filter((o) => o.epoch <= hasta);
}

/** The made-up source: the last archive record is also the current observation. */
const fuente = (ahora) => falsoFetch((u) => {
  if (u.pathname.endsWith('/observations/current')) {
    const o = dia(diaLocal(ahora), ahora).at(-1) || dia(sumarDias(diaLocal(ahora), -1), ahora).at(-1), m = o.metric;
    return { body: { observations: [{ stationID: ID, obsTimeUtc: o.obsTimeUtc, obsTimeLocal: o.obsTimeLocal, neighborhood: 'San Miguel de Allende', softwareType: null, country: 'MX', solarRadiation: o.solarRadiationHigh, lon: o.lon, realtimeFrequency: null, epoch: o.epoch, lat: o.lat, uv: o.uvHigh, winddir: o.winddirAvg, humidity: Math.round(o.humidityAvg), qcStatus: -1,
      metric: { temp: m.tempAvg, heatIndex: m.heatindexAvg, dewpt: m.dewptAvg, windChill: m.windchillAvg, windSpeed: m.windspeedAvg, windGust: m.windgustHigh, pressure: m.pressureMax, precipRate: m.precipRate, precipTotal: m.precipTotal, elev: 618.4 } }] } };
  }
  const d = u.searchParams.get('date'), fecha = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`;
  const filas = dia(fecha, ahora);
  return filas.length ? { body: { observations: filas } } : { status: 204 };
});

const { db, d1 } = base();
const env = { DB: d1, WU_API_KEY: 'demo', ASSETS: { fetch: async () => new Response('not found', { status: 404 }) } };
db.prepare('UPDATE stations SET backfill_from = ?').run(sumarDias(diaLocal(fingida), -(DIAS - 1)));
if (process.env.VACIA) console.log('Base vacía: sin lecturas.');
else {
  // Fill the archive the way production does: one run every 5 minutes of pretend time until nothing is pending, ending now.
  const vueltas = Math.ceil(DIAS / 10) + 3;
  for (let i = vueltas; i >= 0; i--) { const t = fingida - i * 300; await correr(env, t * 1000, fuente(t)); }
  if (process.env.A_MEDIAS) db.prepare("UPDATE history_days SET status = 'pending' WHERE local_date < ?").run(sumarDias(diaLocal(fingida), -30));
  console.log(`Clima inventado: ${db.prepare('SELECT COUNT(*) AS n FROM history').get().n} registros en ${db.prepare('SELECT COUNT(*) AS n FROM daily').get().n} días.`);
}

const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PUERTO}`);
  try {
    if (url.pathname.startsWith('/api/')) {
      Date.now = () => reloj() * 1000;                                              // the Worker reads the clock; give it the pretend one
      const r = await worker.fetch(new Request(url, { method: req.method }), env).finally(() => { Date.now = reales; });
      res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); return;
    }
    const ruta = url.pathname === '/' ? '/index.html' : url.pathname;
    if (ruta.includes('..')) throw new Error('no');
    const cuerpo = await readFile(new URL(`../public${ruta}`, import.meta.url));
    res.writeHead(200, { 'content-type': TIPOS[extname(ruta)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(cuerpo);
  } catch { res.writeHead(404, { 'content-type': 'text/plain' }); res.end('No existe'); }
}).listen(PUERTO, () => console.log(`Sereno de prueba en http://localhost:${PUERTO}/ (hora fingida: ${new Date((fingida - 21_600) * 1000).toISOString().slice(0, 16).replace('T', ' ')})`));
