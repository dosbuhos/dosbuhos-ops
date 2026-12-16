// The real service days of dias-reales.txt, written back as the answers of GET /api/semana they were read from, with
// invented words where the guest's were: names, phones, emails, notes and requests of the same sizes, the same every
// run. And enElMomento(): the same answer as it would have read at a moment of the day itself, because the file holds
// each day as it stood on 15 Dec 2026, long closed.
import { readFileSync } from 'node:fs';
import { cieloDeServicio } from '../../src/clima.js';

const OCASION = ['Cumpleaños', 'Ocasión especial', 'Noche de cita', 'Aniversario'];
const EXPERIENCIA = ['Degustación de 4 vinos', 'Visita guiada + degustación', 'Menú degustación 5 tiempos'];
const ESTADO = { X: 'cancelled', N: 'created', C: 'confirmed', D: 'completed', F: 'no_show' };
// a few requests and notes that the page's rules react to, so those rules run on these days too
const PIDE = ['Alergia a las nueces', 'Mesa con sombra', 'Traemos un perro', 'Silla alta para bebé', 'Vegetariana', 'Silla de ruedas'];
const NOTA = ['Grupo de empresa', 'No cobrar', 'Cliente de casa'];
const MIN = 60_000, DESFASE = 6 * 3600_000;                     // San Miguel de Allende is UTC-6 all year
export const medianoche = (fecha) => Date.parse(`${fecha}T00:00:00Z`) + DESFASE;
/** The moment of a clock time on a day at the winery: momento('2026-11-28', '14:30'). */
export const momento = (fecha, hhmm) => medianoche(fecha) + (Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3))) * MIN;
const sumar = (fecha, n) => new Date(Date.parse(`${fecha}T12:00:00Z`) + n * 86400_000).toISOString().slice(0, 10);
const diaSemana = (fecha) => new Date(`${fecha}T12:00:00Z`).getUTCDay();
const LEIDA = momento('2026-12-15', '15:42');                   // when the answers were read
/** Every table seen on these days, in the floor order of the approved Mesas frame. */
export const MESAS = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'ARC1', 'ARC2', 'ARC3', 'ARC4', 'PIC1', 'PIC2', 'PIC3', 'PIC4', 'PIC5', 'PIR1', 'PIR2', 'PIR3', 'REC1', 'REC2', 'REC3', 'REC4', 'REC5'];

const adler = (s) => { let a = 1, b = 0; for (let i = 0; i < s.length; i++) { a = (a + s.charCodeAt(i)) % 65521; b = (b + a) % 65521; } return ((b << 16) | a) >>> 0; };
function azar(semilla) { let a = semilla >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const CONS = 'bcdfglmnprstv', VOC = 'aeiou';
const palabra = (n, r) => { let s = ''; for (let i = 0; i < n; i++) { const de = i % 2 ? VOC : CONS; s += de[Math.floor(r() * de.length)]; } return s; };
const mayus = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const nombre = (forma, r) => { const caja = /^[Ul]/.test(forma) ? forma[0] : '', s = forma.slice(caja ? 1 : 0).split('.').filter(Boolean).map((n) => (Number(n) <= 2 ? palabra(Number(n), r) : mayus(palabra(Number(n), r)))).join(' ');
  return caja === 'U' ? s.toUpperCase() : caja === 'l' ? s.toLowerCase() : s; };
/** Made-up words adding up to `largo` characters, one of them `mayor` long; they start with `inicio` when it fits. */
function frase(largo, mayor, r, inicio = '') { const out = inicio && inicio.length <= largo ? [inicio] : []; let puesta = out.length > 0 && inicio.split(' ').some((w) => w.length >= mayor);
  const van = () => out.join(' ').length;
  while (van() < largo) { const queda = largo - van() - (out.length ? 1 : 0); if (queda <= 0) break;
    let k = !puesta && queda >= mayor ? mayor : Math.min(queda, 2 + Math.floor(r() * Math.max(1, Math.min(mayor, 9) - 2))); if (queda - k === 1) k = queda;
    if (k >= mayor) puesta = true; out.push(palabra(k, r)); }
  return mayus(out.join(' ')).slice(0, largo); }
const telefono = (n, r, pais) => { let s = pais === 'US' || pais === 'CA' ? '+1' : '+52'; while (s.length < n) s += Math.floor(r() * 10); return s; };
const correo = (n, r) => { const dom = '@ejemplo.mx'; return n > dom.length ? palabra(n - dom.length, r) + dom : 'a@e.mx'; };
const numeros = (s) => s.split(',').map((x) => (x === '' ? null : Number(x)));

let leidas;
/** The three weeks, as /api/semana answered them (for a manager: every field), guests invented. */
export function semanasReales() {
  if (leidas) return structuredClone(leidas);
  const texto = readFileSync(new URL('dias-reales.txt', import.meta.url), 'utf8'), partes = texto.split(/^#P (\d\d) ([0-9a-f]+)\n/m).slice(1);
  for (let i = 0; i < partes.length; i += 3) if (adler(partes[i + 2].replace(/\n+$/, '')).toString(16) !== partes[i + 1]) throw new Error(`dias-reales.txt: la parte ${partes[i]} no es la que salió de la página`);
  const r = azar(20261215), semanas = []; let sem, dia, n = 0, np = 0, nn = 0;
  for (const l of texto.split('\n')) { if (!l || l.startsWith('#')) continue; const c = l.split('|');
    if (c[0] === 'S') { const [, hoy, desde, hasta, leido, sinTel, sinHuesped] = c;
      sem = { hoy, desde, hasta, anterior: sumar(desde, -7), siguiente: sumar(desde, 7), yo: { nombre: 'Prueba', email: '', rol: 'admin', ventas: true, gerencia: true, admin: true }, totales: {}, dias: [], feedDesde: '2026-09-02',
        fresco: { reservas: LEIDA - Number(leido) * MIN, ventas: LEIDA - 20 * MIN, huespedes: LEIDA - 40 * MIN, errorHuespedes: '' },
        sinTelefono: Array.from({ length: Number(sinTel) }, (_, i) => ({ id: `g${i}`, fecha: sumar(hasta, 5 + 3 * i), personas: 8 + 2 * i, nombre: i ? nombre('7.6', r) : '' })), sinHuesped: Number(sinHuesped) };
      semanas.push(sem); }
    else if (c[0] === 'D') { const [, fecha, marcas, totales, vinieron, pron, clima, horas, sinRes, prepagos] = c, t = numeros(totales), v = numeros(vinieron), p = numeros(pron), k = numeros(clima), s = numeros(sinRes);
      dia = { fecha, hoy: marcas[0] === 'H', pasado: marcas[0] === 'P', abierto: marcas[1] === 'A', incompleto: marcas.includes('I'),
        totales: { reservas: t[0], personas: t[1], canceladas: t[2], noLlegaron: t[3], porLlegar: t[4] }, franjas: [], reservas: [],
        sinReservar: sinRes === '-' ? null : { visitas: s[0], personas: s[1], mesas: [] },
        vinieron: vinieron === '-' ? null : { total: v[0], conReserva: v[1], sinRest: v[2], sinTours: v[3], mesas: v[4], tours: v[5] }, contacto: null, sinRegistro: {},
        pronostico: pron === '-' ? null : { sinReservar: p[0], muestras: p[1], anio: p[2] },
        // the sky during service is said by the Worker from the day's hours (clima.servicio, since 16 Dec): the same here
        clima: clima === '-' ? null : (() => { const hs = horas === '-' ? [] : horas.split(',').map((x) => { const [h, codigo, temp, lluvia, viento] = x.split(':').map(Number); return { h, codigo, temp, lluvia, viento }; });
          return { codigo: k[0], servicio: cieloDeServicio(hs), max: k[1], min: k[2], lluvia: k[3], mm: k[4], viento: k[5], horas: hs }; })(),
        prepagos: Array.from({ length: Number(prepagos) }, () => ({})), ventas: null };
      sem.dias.push(dia); }
    else if (c[0] === 'W') { const [, mesa, inicio, fin, personas] = c, m0 = medianoche(dia.fecha); dia.sinReservar.mesas.push({ mesa, inicio: m0 + Number(inicio) * MIN, fin: fin === '' ? null : m0 + Number(fin) * MIN, personas: Number(personas) }); }
    else if (c[0] === 'R') { const [, hora, personas, mesa, origen, estado, reservada, llego, sentado, salio, forma, tel, mail, nota, ocasion, pide, exp, pais, hist] = c, m0 = medianoche(dia.fecha);
      const t = (x) => (x === '' ? null : m0 + Number(x) * MIN), [nl, nm] = nota.split('/').map(Number), [pl, pm] = pide.split('/').map(Number);
      const huesped = forma === '~' ? null : { nombre: nombre(forma, r), telefono: Number(tel) ? telefono(Number(tel), r, pais) : null, correo: Number(mail) ? correo(Number(mail), r) : null,
        ...(nl ? { nota: frase(nl, nm, r, NOTA[nn++ % 5]) } : {}), ...(ocasion !== '' ? { ocasion: ocasion[0] === '#' ? frase(Number(ocasion.slice(1)), 8, r) : OCASION[Number(ocasion)] } : {}), ...(pl ? { solicitud: frase(pl, pm, r, PIDE[np++ % 8]) } : {}) };
      dia.reservas.push({ id: String(2110000000 + ++n * 37), hora, personas: Number(personas), mesa: mesa || null, origen: origen === 'w' ? 'web' : origen === 'p' ? 'phone' : origen, estado: ESTADO[estado] || estado,
        reservada: t(reservada), llego: t(llego), sentado: t(sentado), salio: t(salio), cuenta: null, huesped,
        experiencia: exp ? { nombre: EXPERIENCIA[Number(exp[0])], monto: 0, seguridad: exp[1] === 'u' ? 'unica' : 'personas', ...(pais ? { pais } : {}) } : null,
        historial: hist ? (([visitas, faltas, ultima]) => ({ visitas: Number(visitas), faltas: Number(faltas), ultima: ultima || null }))(hist.split(',')) : null }); }
  }
  leidas = semanas; return structuredClone(semanas);
}

// People who came on each weekday of these weeks, averaged: stands in for "a usual day" (gap C) when asked for.
const usual = () => { const por = {}; for (const s of semanasReales()) for (const d of s.dias) if (d.vinieron) (por[diaSemana(d.fecha)] ||= []).push(d.vinieron.total); return Object.fromEntries(Object.entries(por).map(([w, xs]) => [w, Math.round(xs.reduce((a, x) => a + x, 0) / xs.length)])); };
const CURVA = [0.01, 0.02, 0.04, 0.06, 0.09, 0.11, 0.13, 0.14, 0.12, 0.1, 0.07, 0.05, 0.03, 0.02, 0.01, 0, 0, 0];   // share of a day's people per half hour, 10:00 to 19:00

/** The week's answer as it would have read at `ahora` on `fecha`: nobody has arrived after that moment, a booking made
 *  later is not there, a no-show is not marked yet, the days after it are ahead. An approximation: when each state was
 *  set is not in the answer, so a booking that ended completed or as a no-show reads "created" or "confirmed" before.
 *  campos: also the five fields the answer is still to gain (mapa-reservas.md, gaps A to E), filled plausibly, and the
 *  two the forecast gained on 15 Dec 2026 (who usually still books; how many days a usual day is averaged over). */
const TARDIAS = { 3: 7, 4: 8, 5: 7, 6: 22, 0: 32 };
export function enElMomento(semana, fecha, ahora, { campos = false } = {}) {
  const s = structuredClone(semana), u = campos ? usual() : {}; s.hoy = fecha; s.fresco.reservas = ahora - 6 * MIN; if (campos) s.mesas = MESAS;
  for (const d of s.dias) { d.hoy = d.fecha === fecha; d.pasado = d.fecha < fecha;
    if (campos && d.abierto) { const total = u[diaSemana(d.fecha)] ?? null; d.normal = { total, muestras: 6, ...(d.hoy && total != null ? { medias: CURVA.map((p) => Math.round(p * total)) } : {}) }; if (d.clima) d.clima.atardece = '18:02'; }
    if (d.pasado) continue;
    const sinRes = d.vinieron ? d.vinieron.sinRest + d.vinieron.sinTours : d.sinReservar ? d.sinReservar.personas : null;
    if (!d.pronostico) d.pronostico = { sinReservar: d.abierto ? sinRes : null, muestras: d.abierto && sinRes != null ? 6 : 0, anio: null };
    // the people who usually still book for such a day (read on 15 Dec 2026: Wednesday 7, Thursday 8, Friday 7, Saturday
    // 22, Sunday 32 a few days out); on the day itself only the few who book that same morning
    if (campos && d.pronostico.sinReservar != null && d.pronostico.porReservar == null) { const por = TARDIAS[diaSemana(d.fecha)] ?? 0; Object.assign(d.pronostico, { porReservar: d.hoy ? Math.round(por / 4) : por, suelenReservar: por + 12 }); }
    d.vinieron = null; const tope = d.hoy ? ahora : -Infinity;
    d.reservas = d.reservas.filter((r) => r.reservada == null || r.reservada <= ahora);
    d.reservas.forEach((r, i) => { for (const k of ['llego', 'sentado', 'salio']) if (r[k] != null && r[k] > tope) r[k] = null;
      if (r.estado === 'cancelled') return;                     // when it was cancelled is not in the answer: it stays cancelled
      const conTiempo = r.reservada != null && medianoche(d.fecha) - r.reservada > 2 * 1440 * MIN;
      if (r.estado === 'no_show' || (r.estado === 'completed' && r.salio == null)) r.estado = conTiempo && i % 3 === 0 ? 'confirmed' : 'created';
      if (campos) { if (r.estado !== 'created' && r.reservada != null) r.confirmada = Math.max(r.reservada, medianoche(d.fecha) - 14 * 60 * MIN);
        if (r.historial) r.historial.antes = [...Array.from({ length: Math.min(3, r.historial.visitas) }, (_, j) => ({ fecha: j ? sumar(r.historial.ultima || d.fecha, -21 * j) : r.historial.ultima || sumar(d.fecha, -30), personas: 2 + j, mesa: MESAS[(i + j) % 8], estado: 'completed' })),
          ...Array.from({ length: Math.min(1, r.historial.faltas) }, () => ({ fecha: sumar(d.fecha, -45), personas: r.personas, mesa: '', estado: 'no_show' }))].slice(0, 3); } });
    if (d.sinReservar) { const ms = d.sinReservar.mesas.filter((m) => m.inicio <= tope).map((m) => ({ ...m, fin: m.fin != null && m.fin <= tope ? m.fin : null }));
      d.sinReservar = ms.length ? { visitas: ms.length, personas: ms.reduce((a, m) => a + m.personas, 0), mesas: ms } : null; }
    const vivas = d.reservas.filter((r) => r.estado !== 'cancelled' && r.estado !== 'no_show');
    d.totales = { reservas: vivas.length, personas: vivas.reduce((a, r) => a + r.personas, 0), canceladas: d.reservas.filter((r) => r.estado === 'cancelled').length, noLlegaron: 0, porLlegar: vivas.filter((r) => !(r.llego || r.sentado || r.estado === 'completed')).length };
  }
  return s;
}
