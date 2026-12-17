// Clientes: who our guests are, as groups, from data guests gave us. Nothing here identifies or looks up a person.
//   Where they come from  card country of every Stripe payment (tours, OpenTable, wine club, web store) and the country
//                         of people who chat with Tito; year over year, and by channel
//   How they book         OpenTable: party size, how far ahead, the share that cancels or doesn't show, by group
//   What they spend       Parrot checks per guest; tour and experience tickets from Stripe
// Hospitality standard set (guest mix, booking window, party size, no-shows, spend per cover). Repeat guests need the
// OpenTable–Parrot match and are left out until it works.
import { comensalesSql } from './comensales.js';
const DIA = 86_400_000;
export const RANGOS_C = { '90': 90, '365': 365, 'todo': 0 };

export const PAIS = { MX: 'México', US: 'Estados Unidos', CA: 'Canadá', GB: 'Reino Unido', DE: 'Alemania', FR: 'Francia', ES: 'España', IT: 'Italia', NL: 'Países Bajos',
  BE: 'Bélgica', CH: 'Suiza', AU: 'Australia', CO: 'Colombia', CR: 'Costa Rica', BR: 'Brasil', AR: 'Argentina', CL: 'Chile', PE: 'Perú', GT: 'Guatemala', SV: 'El Salvador',
  IE: 'Irlanda', DK: 'Dinamarca', SE: 'Suecia', NO: 'Noruega', JP: 'Japón', KR: 'Corea del Sur', CN: 'China', IN: 'India', IL: 'Israel', PR: 'Puerto Rico', PA: 'Panamá' };
const PAIS_EN = { 'United States': 'US', Mexico: 'MX', Canada: 'CA', 'United Kingdom': 'GB', Germany: 'DE', France: 'FR', Spain: 'ES', Italy: 'IT', Netherlands: 'NL',
  Ireland: 'IE', Denmark: 'DK', Sweden: 'SE', India: 'IN', 'Costa Rica': 'CR', Colombia: 'CO', Brazil: 'BR', Argentina: 'AR', Australia: 'AU', Switzerland: 'CH', Belgium: 'BE' };
export const CANAL = { rezdy: 'Visitas y catas', opentable: 'Experiencias (OpenTable)', wine_club: 'Club de vinos', web_store: 'Tienda en línea', invoice: 'Facturas', payment_link: 'Ligas de pago', other: 'Otros cobros' };

const fechaDe = (ms) => new Date(ms - 6 * 3_600_000).toISOString().slice(0, 10);
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : null);
const grupoDe = (n) => (n <= 2 ? '1–2' : n <= 4 ? '3–4' : n <= 8 ? '5–8' : '9 o más');
const anticipoDe = (dias) => (dias < 1 ? 'El mismo día' : dias < 4 ? '1 a 3 días' : dias < 8 ? '4 a 7 días' : dias < 31 ? '8 a 30 días' : 'Más de 30 días');
export const GRUPOS_C = ['1–2', '3–4', '5–8', '9 o más'];
export const ANTICIPOS = ['El mismo día', '1 a 3 días', '4 a 7 días', '8 a 30 días', 'Más de 30 días'];
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export async function reporte(env, rango, ahora) {
  const dias = RANGOS_C[rango] ?? 365, hoy = fechaDe(ahora), desde = dias ? fechaDe(ahora - dias * DIA) : '2000-01-01';
  const G = env.GROWTH;
  if (!G) return { rango, sinDatos: true };
  const q = (sql, ...b) => G.prepare(sql).bind(...b).all().then((r) => r.results || []).catch(() => []);
  const [porPais, porAnio, porCanal, reservas, cuentas, boletos, chats] = await Promise.all([
    q(`SELECT card_country AS p, COUNT(*) AS n, SUM(CASE WHEN currency IN ('MXN','mxn') THEN amount_minor - refunded_minor ELSE 0 END) AS monto
       FROM stripe_payments WHERE status='succeeded' AND card_country <> '' AND local_date >= ? AND local_date <= ? GROUP BY p ORDER BY n DESC`, desde, hoy),
    q(`SELECT substr(local_date,1,4) AS y, SUM(card_country='MX') AS mx, SUM(card_country='US') AS us, SUM(card_country NOT IN ('MX','US')) AS otros
       FROM stripe_payments WHERE status='succeeded' AND card_country <> '' GROUP BY y ORDER BY y`),
    q(`SELECT source AS c, COUNT(*) AS n, SUM(card_country='MX') AS mx, SUM(card_country='US') AS us, SUM(card_country NOT IN ('MX','US')) AS otros,
       SUM(CASE WHEN currency IN ('MXN','mxn') THEN amount_minor - refunded_minor ELSE 0 END) AS monto
       FROM stripe_payments WHERE status='succeeded' AND card_country <> '' AND local_date >= ? AND local_date <= ? GROUP BY c ORDER BY n DESC`, desde, hoy),
    q(`SELECT party_size, status, created_at, scheduled_at, service_date, origin, booking_source FROM ot_reservations
       WHERE service_date >= ? AND service_date <= ? AND status IN ('completed','no_show','cancelled')`, desde, hoy),
    q(`SELECT COUNT(*) AS cuentas, SUM(${comensalesSql()}) AS comensales, SUM(total_minor - taxes_minor) AS neto FROM pos_orders
       WHERE status='FINISHED' AND order_type='DINE_IN' AND customers > 0 AND local_date >= ? AND local_date <= ?`, desde, hoy),
    q(`SELECT source AS c, COUNT(*) AS n, SUM(amount_minor - refunded_minor) AS monto FROM stripe_payments
       WHERE status='succeeded' AND source IN ('rezdy','opentable') AND currency IN ('MXN','mxn') AND local_date >= ? AND local_date <= ? GROUP BY c`, desde, hoy),
    env.DB.prepare(`SELECT pais, COUNT(*) AS n FROM conversaciones WHERE canal <> 'correo' AND pais <> '' AND creada >= ? GROUP BY pais ORDER BY n DESC`)
      .bind(dias ? ahora - dias * DIA : 0).all().then((r) => r.results || []).catch(() => []),
  ]);

  // Where they come from
  const pagos = porPais.reduce((a, x) => a + x.n, 0), montoTotal = porPais.reduce((a, x) => a + (x.monto || 0), 0);
  const paises = porPais.map((x) => ({ codigo: x.p, pais: PAIS[x.p] || x.p, n: x.n, pct: pct(x.n, pagos), monto: x.monto || 0, pctMonto: pct(x.monto || 0, montoTotal) }));
  const mx = paises.find((x) => x.codigo === 'MX');
  const chatsPais = chats.map((x) => { const c = PAIS_EN[x.pais] || ''; return { codigo: c, pais: PAIS[c] || x.pais, n: x.n }; });
  const chatsTotal = chatsPais.reduce((a, x) => a + x.n, 0);

  // How they book
  const res = reservas.map((r) => ({ ...r, grupo: grupoDe(r.party_size || 0), anticipo: anticipoDe(r.created_at && r.scheduled_at ? (r.scheduled_at - r.created_at) / DIA : 0),
    dia: new Date(`${r.service_date}T12:00:00-06:00`).getUTCDay() }));
  const resumenDe = (xs) => { const llegaron = xs.filter((r) => r.status === 'completed'); return { reservas: xs.length, llegaron: llegaron.length,
    personas: llegaron.reduce((a, r) => a + (r.party_size || 0), 0), noShow: pct(xs.filter((r) => r.status === 'no_show').length, xs.length), cancelan: pct(xs.filter((r) => r.status === 'cancelled').length, xs.length) }; };
  const porGrupo = GRUPOS_C.map((g) => ({ grupo: g, ...resumenDe(res.filter((r) => r.grupo === g)) }));
  const porAnticipo = ANTICIPOS.map((a) => ({ anticipo: a, ...resumenDe(res.filter((r) => r.anticipo === a)) }));
  const porDia = [1, 2, 3, 4, 5, 6, 0].map((d) => { const xs = res.filter((r) => r.dia === d), s = resumenDe(xs); return { dia: DIAS[d], ...s, promedio: s.llegaron ? Math.round((s.personas / s.llegaron) * 10) / 10 : null }; });
  const origen = (() => { const m = new Map(); for (const r of res) { const k = r.booking_source || r.origin || 'otro'; m.set(k, (m.get(k) || 0) + 1); } return [...m].map(([k, n]) => ({ origen: k, n, pct: pct(n, res.length) })).sort((a, b) => b.n - a.n); })();
  const llegaron = res.filter((r) => r.status === 'completed'), anticipos = llegaron.filter((r) => r.created_at && r.scheduled_at).map((r) => (r.scheduled_at - r.created_at) / DIA).sort((a, b) => a - b);

  // What they spend
  const c = cuentas[0] || {};
  const boleto = (k) => { const b = boletos.find((x) => x.c === k); return b && b.n ? { n: b.n, promedio: Math.round(b.monto / b.n) } : null; };

  return {
    rango: dias ? String(dias) : 'todo', desde: dias ? desde : null, hoy,
    resumen: {
      pagos, internacional: mx ? pct(pagos - mx.n, pagos) : null, principal: paises.find((x) => x.codigo !== 'MX') || null,
      reservas: res.length, grupoPromedio: llegaron.length ? Math.round((llegaron.reduce((a, r) => a + (r.party_size || 0), 0) / llegaron.length) * 10) / 10 : null,
      anticipoMediana: anticipos.length ? Math.round(anticipos[Math.floor(anticipos.length / 2)] * 10) / 10 : null,
      noShow: resumenDe(res).noShow, cancelan: resumenDe(res).cancelan,
      porComensal: c.comensales ? Math.round(c.neto / c.comensales) : null, comensales: c.comensales || 0, cuentas: c.cuentas || 0,
    },
    paises: paises.slice(0, 15), otrosPaises: paises.slice(15).reduce((a, x) => a + x.n, 0), chats: { total: chatsTotal, paises: chatsPais.slice(0, 10) },
    porAnio: porAnio.map((x) => { const t = x.mx + x.us + x.otros; return { anio: x.y, mx: x.mx, us: x.us, otros: x.otros, total: t, pctUs: pct(x.us, t), pctMx: pct(x.mx, t) }; }),
    porCanal: porCanal.map((x) => ({ canal: x.c, nombre: CANAL[x.c] || x.c, n: x.n, pctMx: pct(x.mx, x.n), pctUs: pct(x.us, x.n), pctOtros: pct(x.otros, x.n), monto: x.monto || 0 })),
    porGrupo, porAnticipo, porDia, origen,
    gasto: { porComensal: c.comensales ? Math.round(c.neto / c.comensales) : null, porCuenta: c.cuentas ? Math.round(c.neto / c.cuentas) : null, visita: boleto('rezdy'), experiencia: boleto('opentable') },
    desdeReservas: '2026-09-02',
  };
}
