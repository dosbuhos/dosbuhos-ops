// Three months as the live app answered them (GET /api/mes, read on Tuesday 15 Dec 2026): November (over, with its
// first days before Parrot's counts can be trusted), December (in course) and January (ahead). Counts of people and
// bookings only, as the answer carries them; who asked is left out. meses-reales.mjs runs the Meses page over them, as
// read and as other days would see them.
const masDias = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10), dw = (f) => new Date(`${f}T12:00:00Z`).getUTCDay();
const lunes = (f) => masDias(f, -((dw(f) + 6) % 7));
export const LEIDO = '2026-12-15';
// a usual day of each weekday and, for a day ahead, its usual walk-ins and the people who usually book in its last week
const NORMAL = { 3: 47, 4: 56, 5: 52, 6: 76, 0: 101 }, SIN = { 3: 24, 4: 32, 5: 18, 6: 46, 0: 53 }, POR = { 3: 7, 4: 8, 5: 7, 6: 22, 0: 32 };
// a day with service: date | who came: total/with a booking/without, or - | people booked | bookings | no-shows |
// cancelled | from the day of the read on: not confirmed | usual walk-ins | usually still to book | groups with no phone
const DIAS = `
2026-10-28|-|0|0|0|0      2026-10-29|-|5|1|0|1      2026-10-30|-|47|7|0|0     2026-10-31|-|45|9|0|0     2026-11-01|-|123|28|0|1
2026-11-04|49/37/12|37|11|1|2   2026-11-05|71/32/39|32|10|4|9   2026-11-06|45/34/11|34|10|0|1   2026-11-07|75/35/40|35|11|3|5   2026-11-08|99/51/48|51|13|3|2
2026-11-11|42/16/26|16|7|0|1    2026-11-12|69/55/14|55|4|0|0    2026-11-13|44/19/25|19|6|0|0    2026-11-14|85/42/43|42|13|0|1   2026-11-15|174/108/66|108|35|4|3
2026-11-18|60/29/31|29|10|1|0   2026-11-19|28/8/20|8|4|1|0      2026-11-20|32/24/8|24|8|0|0     2026-11-21|66/22/44|22|6|0|0    2026-11-22|59/24/35|24|12|1|0
2026-11-25|90/42/48|42|8|1|4    2026-11-26|34/6/28|6|3|1|3      2026-11-27|26/9/17|9|4|1|0      2026-11-28|56/23/33|23|7|1|5    2026-11-29|84/29/55|29|11|1|2
2026-12-02|21/8/13|8|4|1|0      2026-12-03|91/14/77|14|3|0|0    2026-12-04|97/97/0|97|5|0|0     2026-12-05|112/32/80|32|12|3|0  2026-12-06|112/42/70|42|8|1|1
2026-12-09|17/4/13|4|2|0|0      2026-12-10|44/28/16|28|6|0|0    2026-12-11|68/24/44|24|6|0|0    2026-12-12|60/25/35|25|6|3|1    2026-12-13|76/32/44|32|10|1|1
2026-12-16|-|15|3|0|2|2|24|7|10 2026-12-17|-|6|2|0|1|2|32|8     2026-12-18|-|8|2|0|2|2|18|7     2026-12-19|-|5|2|0|0|2|46|22    2026-12-20|-|24|3|0|0|3|53|32|10
2026-12-23|-|20|6|0|0|3|24|13   2026-12-24|-|40|8|0|0|7|32|17   2026-12-25|-|0|0|0|0|0|18|14    2026-12-26|-|3|1|0|0|1|46|27    2026-12-27|-|28|7|0|0|5|53|40
2026-12-30|-|61|13|0|0|13|24|15|10  2026-12-31|-|23|2|0|0|2|32|22|19  2027-01-01|-|0|0|0|0|0|18|31  2027-01-02|-|25|6|0|0|6|46|29|6  2027-01-03|-|0|0|0|0|0|53|42
2027-01-06|-|0|0|0|1|0|24|18    2027-01-07|-|0|0|0|0|0|32|22    2027-01-08|-|0|0|0|0|0|18|33    2027-01-09|-|0|0|0|0|0|46|29    2027-01-10|-|2|1|0|0|1|53|44
2027-01-13|-|0|0|0|0|0|24|20    2027-01-14|-|4|2|0|0|2|32|23    2027-01-15|-|0|0|0|0|0|18|34    2027-01-16|-|0|0|0|0|0|46|29    2027-01-17|-|0|0|0|0|0|53|44
2027-01-20|-|0|0|0|0|0|24|20    2027-01-21|-|2|1|0|0|1|32|24    2027-01-22|-|0|0|0|0|0|18|34    2027-01-23|-|0|0|0|0|0|46|30    2027-01-24|-|0|0|0|0|0|53|44
2027-01-27|-|0|0|0|0|0|24|20    2027-01-28|-|0|0|0|0|0|32|24    2027-01-29|-|0|0|0|0|0|18|34    2027-01-30|-|0|0|0|0|0|46|30    2027-01-31|-|10|1|0|0|1|53|44|10`;
const DE = new Map(DIAS.trim().split(/\s+/).map((t) => { const [fecha, v, reservadas, reservas, noLlegaron, canceladas, sinConfirmar, sinReservar, porReservar, ...grupos] = t.split('|'), n = (x) => Number(x) || 0, [total, con, sin] = v.split('/').map(Number);
  return [fecha, { fecha, abierto: true, vinieron: v === '-' ? null : { total, conReserva: con, sinReserva: sin }, reservadas: n(reservadas), reservas: n(reservas), noLlegaron: n(noLlegaron), canceladas: n(canceladas),
    ...(fecha >= LEIDO ? { sinConfirmar: n(sinConfirmar), sinReservar: n(sinReservar), porReservar: n(porReservar), ...(grupos.length ? { grupos: grupos.map(Number) } : {}) } : {}), normal: { total: NORMAL[dw(fecha)], muestras: 6 } }]; }));
const cerrado = (fecha) => ({ fecha, abierto: false, vinieron: null, reservadas: 0, reservas: 0, noLlegaron: 0, canceladas: 0, ...(fecha >= LEIDO ? { sinConfirmar: 0, sinReservar: null, porReservar: null } : {}), normal: null });
// twelve months of restaurant guests ending in each, with the same month a year before
const ANIO = [['2025-12', 766, 656], ['2026-01', 834, 668], ['2026-02', 752, 837], ['2026-03', 922, 934], ['2026-04', 996, 902], ['2026-05', 935, 667], ['2026-06', 622, 699], ['2026-07', 872, 926], ['2026-08', null, 932], ['2026-09', null, 634], ['2026-10', null, 721],
  ['2026-11', 1007, 979], ['2026-12', 421, 766], ['2027-01', null, 834]].map(([mes, personas, antes]) => ({ mes, personas, antes }));
const MESES = { '2026-11': { desde: '2026-10-26', hasta: '2026-12-06', anterior: null, siguiente: '2026-12', contraAnio: { hasta: '2026-11-30', este: 1007, antes: 755, dias: 20 } },
  '2026-12': { desde: '2026-11-30', hasta: '2027-01-03', anterior: '2026-11', siguiente: '2027-01', contraAnio: { hasta: '2026-12-14', este: 345, antes: 230, dias: 9 } },
  '2027-01': { desde: '2026-12-28', hasta: '2027-01-31', anterior: '2026-12', siguiente: '2027-02', contraAnio: null } };
const RITMO = [['2026-12-21', 91, 49], ['2026-12-28', 109, 21], ['2027-01-04', 2, 14], ['2027-01-11', 4, 10], ['2027-01-18', 2, 8], ['2027-01-25', 10, 8], ['2027-02-01', 0, 8]];
const HORAS = [[3, '0 1 6 8 9 16 5 1 0'], [4, '2 0 4 10 11 17 7 4 0'], [5, '0 4 6 9 9 6 4 4 2'], [6, '2 3 5 13 20 14 13 6 1'], [0, '7 2 13 22 18 18 13 8 0']];
/** The answer for month `m` ('2026-11', '2026-12' or '2027-01') as it was read. */
export function mesReal(m) { const M = MESES[m], dias = [], i = ANIO.findIndex((x) => x.mes === m);
  for (let f = M.desde; f <= M.hasta; f = masDias(f, 1)) dias.push(structuredClone(DE.get(f) || cerrado(f)));
  return { mes: m, hoy: LEIDO, desde: M.desde, hasta: M.hasta, primero: '2026-11', anterior: M.anterior, siguiente: M.siguiente, yo: { nombre: 'Prueba', rol: 'Administración', ventas: true, gerencia: true, admin: true }, fresco: { reservas: Date.parse(`${LEIDO}T20:00:00-06:00`) },
    dias, anio: structuredClone(ANIO.slice(i - 11, i + 1)), contraAnio: M.contraAnio && { ...M.contraAnio },
    ritmo: RITMO.map(([desde, reservadas, usual]) => ({ desde, hasta: masDias(desde, 6), reservadas, usual, antes: null })),
    horas: { desde: 10, dias: HORAS.map(([dia, p]) => ({ dia, muestras: 6, personas: p.split(' ').map(Number) })) },
    comoLlegan: { desde: '2026-11-04', hasta: '2026-12-14', dias: 30, sinReserva: 1035, enLinea: 522, telefono: 429 },
    anticipacion: { desde: '2026-09-16', hasta: '2026-12-14', mismo: 165, de1a3: 137, de4a14: 89, mas14: 32 } }; }
/** The same month as the answer would be on another day: the days that have gone by since the read came out as they
 *  were expected (who was booked and who usually still books came with a booking, the usual walk-ins came without);
 *  the days that had not been served yet go back to bookings and the usual. `llegaron`: who is here already today. */
export function enOtroDia(r0, hoy, { llegaron = null } = {}) { const r = structuredClone(r0); r.hoy = hoy;
  for (const d of r.dias) { if (!d.abierto) { delete d.sinConfirmar; delete d.sinReservar; delete d.porReservar; if (d.fecha >= hoy) Object.assign(d, { sinConfirmar: 0, sinReservar: null, porReservar: null }); continue; }
    const w = dw(d.fecha), sin = d.sinReservar ?? SIN[w], por = d.porReservar ?? POR[w];
    if (d.fecha < hoy) { if (!d.vinieron && d.fecha >= '2026-11-04') d.vinieron = { total: d.reservadas + por + sin, conReserva: d.reservadas + por, sinReserva: sin }; delete d.sinConfirmar; delete d.sinReservar; delete d.porReservar; delete d.grupos; }
    else { if (d.vinieron) { d.reservadas = d.vinieron.conReserva; } d.vinieron = d.fecha === hoy ? llegaron : null; Object.assign(d, { sinConfirmar: d.sinConfirmar ?? Math.min(2, d.reservas), sinReservar: sin, porReservar: por }); } }
  const mesHoy = hoy.slice(0, 7), sig = masDias(lunes(hoy), 7);
  if (r.mes > mesHoy) r.contraAnio = null;
  // the month in course in the year is counted until yesterday; a month not begun has no count
  for (const x of r.anio) { if (x.mes > mesHoy) x.personas = null; else if (x.mes === mesHoy && x.personas == null) x.personas = Math.round(r.dias.filter((d) => d.fecha.startsWith(mesHoy) && d.fecha < hoy && d.vinieron).reduce((a, d) => a + d.vinieron.total, 0) * 0.6) || null; }
  r.ritmo = r.ritmo.map((x, i) => ({ ...x, desde: masDias(sig, 7 * i), hasta: masDias(sig, 7 * i + 6) }));
  return r; }
