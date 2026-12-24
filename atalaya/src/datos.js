// Atalaya's whole data layer. Every function here only SELECTs: Atalaya has no database of its own and never
// writes to the apps it reads, so a lead, an order or an initiative keeps exactly one home.
//
// Sources: PULSO (reservaciones.conversaciones) for inbound leads, SPARK (spark-equipo.orders) for Zoho wholesale
// revenue, GROWTH (pos_orders, ot_reservations, campaign_daily) for the restaurant, the visits and the ads,
// CLUB (wineclub-production) for the Círculo, RUMBO (iniciativas) and COTIZADOR (quotes).

export { UNIDADES } from './data/unidades.js';
export { PERSONAS } from './data/personas.js';
import { UNIDADES } from './data/unidades.js';
import { PERSONAS } from './data/personas.js';

// Pulso's real states, as its own screens use them. 'ganada' is counted inside Resuelto and also tallied on its
// own, because a win is worth knowing. Anything new Pulso starts writing falls into Resuelto rather than vanishing.
export const ETAPAS = [
  { id: 'sin', nombre: 'Sin estado' },
  { id: 'contactado', nombre: 'Contactado' },
  { id: 'pendiente', nombre: 'Pendiente' },
  { id: 'resuelto', nombre: 'Resuelto' },
];

export const etapaDe = (estado) => {
  const e = String(estado || '').trim().toLowerCase();
  if (!e) return 'sin';
  if (e === 'contactado') return 'contactado';
  if (e === 'pendiente') return 'pendiente';
  return 'resuelto';
};

const AREAS = UNIDADES.flatMap((u) => u.areas);
const unidadDeArea = (area) => UNIDADES.find((u) => u.areas.includes(String(area || '').toLowerCase()));
const personaDe = (clave) => PERSONAS.find((p) => p.clave === String(clave || '').trim().toLowerCase());
const personaDeZoho = (v) => PERSONAS.find((p) => p.zoho && p.zoho === String(v || '').trim());

// San Miguel de Allende is UTC-6 all year, so a local day is a fixed offset and needs no tz library.
const OFFSET = '-06:00';
export function periodo(env, params) {
  const tz = env.TZ || 'America/Mexico_City';
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: tz });
  const desde = params.get('desde') || `${hoy.slice(0, 7)}-01`;
  const hasta = params.get('hasta') || hoy;
  return { desde, hasta, hoy, mes: hoy.slice(0, 7) };
}
// Pulso keeps creada / actualizada / estado_en in MILLISECONDS, not seconds.
const msDesde = (iso) => Date.parse(`${iso}T00:00:00${OFFSET}`);
const msHasta = (iso) => Date.parse(`${iso}T23:59:59${OFFSET}`);

const rows = async (db, sql, ...args) => {
  if (!db) return [];
  try {
    const r = await db.prepare(sql).bind(...args).all();
    return r && r.results ? r.results : [];
  } catch (e) {
    console.log('query failed:', String(e), sql.slice(0, 120));
    return [];
  }
};
const one = async (db, sql, ...args) => (await rows(db, sql, ...args))[0] || {};

const placeholders = (n) => Array(n).fill('?').join(',');
const num = (v) => (v === null || v === undefined || Number.isNaN(Number(v)) ? 0 : Number(v));

// ---------------------------------------------------------------- leads (Pulso)

// One row per unit, with its leads broken down by Pulso's real states, plus how many carry an owner and a value.
export async function tableroLeads(env, p) {
  const r = await rows(
    env.PULSO,
    `SELECT area, estado, COUNT(*) n, SUM(COALESCE(valor,0)) valor,
            SUM(CASE WHEN asignado<>'' THEN 1 ELSE 0 END) con_dueno,
            SUM(CASE WHEN LOWER(estado)='ganada' THEN 1 ELSE 0 END) ganadas
       FROM conversaciones
      WHERE area IN (${placeholders(AREAS.length)}) AND creada BETWEEN ? AND ?
      GROUP BY area, estado`,
    ...AREAS, msDesde(p.desde), msHasta(p.hasta)
  );
  return agrupaTablero(r);
}

// Pure: turns the area/estado rows into one entry per unit. Rows for an area that is not on the board are
// dropped, and a state Pulso has never written simply stays at zero rather than inventing a column.
export function agrupaTablero(filas) {
  const base = {};
  for (const u of UNIDADES) {
    base[u.slug] = {
      slug: u.slug, codigo: u.codigo, nombre: u.nombre, color: u.color, liga: u.liga,
      etapas: Object.fromEntries(ETAPAS.map((e) => [e.id, { n: 0, valor: 0 }])),
      total: 0, valor: 0, con_dueno: 0, ganadas: 0,
    };
  }
  for (const row of filas || []) {
    const u = unidadDeArea(row.area);
    if (!u) continue;
    const cell = base[u.slug].etapas[etapaDe(row.estado)];
    cell.n += num(row.n);
    cell.valor += num(row.valor);
    base[u.slug].total += num(row.n);
    base[u.slug].valor += num(row.valor);
    base[u.slug].con_dueno += num(row.con_dueno);
    base[u.slug].ganadas += num(row.ganadas);
  }
  return UNIDADES.map((u) => base[u.slug]);
}

// Leads with no movement for `dias` days that nobody has resolved. Pulso's rule: only time-bound requests whose
// date has passed may be closed, so an old distributor or press lead is stale, never closed automatically.
export async function sinMovimiento(env, dias = 7) {
  const corte = Date.now() - dias * 86400000;
  const r = await rows(
    env.PULSO,
    `SELECT area, COUNT(*) n FROM conversaciones
      WHERE area IN (${placeholders(AREAS.length)})
        AND LOWER(estado) NOT IN ('resuelto','ganada')
        AND COALESCE(actualizada, creada) < ?
      GROUP BY area`,
    ...AREAS, corte
  );
  const out = {};
  for (const u of UNIDADES) out[u.slug] = 0;
  for (const row of r) {
    const u = unidadDeArea(row.area);
    if (u) out[u.slug] += num(row.n);
  }
  return out;
}

// The leads themselves, for one unit. Newest first; this is what the expanded row shows.
export async function leadsDeUnidad(env, slug, p, limite = 80) {
  const u = UNIDADES.find((x) => x.slug === slug);
  if (!u) return [];
  const r = await rows(
    env.PULSO,
    `SELECT id, nombre, contacto, canal, fuente, area, estado, estado_en, tipo, prioridad,
            valor, valor_fijo, asignado, nota, resumen, pregunta, creada, actualizada
       FROM conversaciones
      WHERE area IN (${placeholders(u.areas.length)}) AND creada BETWEEN ? AND ?
      ORDER BY creada DESC LIMIT ?`,
    ...u.areas, msDesde(p.desde), msHasta(p.hasta), limite
  );
  return r.map((l) => {
    const persona = personaDe(l.asignado);
    return {
      id: l.id,
      nombre: l.nombre || l.contacto || 'Sin nombre',
      canal: l.canal || '',
      etapa: etapaDe(l.estado),
      estado: l.estado || '',
      tipo: l.tipo || '',
      valor: num(l.valor),
      valor_estimado: !num(l.valor_fijo),
      dueno: persona ? persona.nombre : '',
      sin_dueno: !l.asignado,
      resumen: (l.nota || l.resumen || l.pregunta || '').slice(0, 220),
      creada: l.creada,
      dias_quieto: Math.floor((Date.now() - num(l.actualizada || l.creada)) / 86400000),
    };
  });
}

// ---------------------------------------------------------------- revenue, one query shape per unit

// Zoho wholesale, from spark-equipo's copy. Sample / $0 orders are counted as samples, never as revenue.
export async function ventasVino(env, p) {
  const min = num(env.MIN_VENTA_MXN || 1);
  const t = await one(
    env.SPARK,
    `SELECT COUNT(*) n, SUM(COALESCE(total,0)) total,
            SUM(CASE WHEN COALESCE(vendedor,'')='' THEN 1 ELSE 0 END) n_sin_vendedor,
            SUM(CASE WHEN COALESCE(vendedor,'')='' THEN COALESCE(total,0) ELSE 0 END) sin_vendedor,
            COUNT(DISTINCT cliente) clientes
       FROM orders WHERE fecha BETWEEN ? AND ? AND COALESCE(total,0) >= ?`,
    p.desde, p.hasta, min
  );
  const muestras = await one(
    env.SPARK,
    `SELECT COUNT(*) n FROM orders WHERE fecha BETWEEN ? AND ? AND COALESCE(total,0) < ?`,
    p.desde, p.hasta, min
  );
  return {
    modo: 'dinero', tipo: 'zoho', etiqueta: 'Vendido (Zoho)', total: num(t.total), n: num(t.n),
    clientes: num(t.clientes), sin_vendedor: num(t.sin_vendedor), n_sin_vendedor: num(t.n_sin_vendedor),
    muestras: num(muestras.n),
  };
}

// Parrot, through the Growth Terminal's copy. VOIDED checks are left out. Online prepayments no check holds are income
// of the visit day, with IVA like the checks (prepaid_daily, the same figures as Pulso and Growth Terminal; Eric, 20 Dec
// 2026: "Prepayments should apply everywhere"). The ticket stays the checks' alone.
export async function ventasRestaurante(env, p) {
  const [t, pre] = await Promise.all([
    one(
      env.GROWTH,
      // without private events, a unit of their own (Eric, 24 Dec 2026): an event check's money is the check less anything
      // else rung on it (an open-amount event item comes at $0, its amount only on the check), the same rule as Pulso
      `SELECT SUM(cuenta) n, SUM(total)/100.0 total, SUM(comensales) comensales FROM (
         SELECT COALESCE(o.total_minor,0) - CASE WHEN ev THEN MAX(0, COALESCE(o.total_minor,0) - otros) ELSE 0 END AS total,
                CASE WHEN ev AND otros = 0 THEN 0 ELSE 1 END AS cuenta, COALESCE(o.customers,0) AS comensales
         FROM (SELECT o.*, EXISTS (SELECT 1 FROM pos_items i WHERE i.order_uuid = o.uuid AND i.status='ACTIVE' AND i.category='Eventos') AS ev,
                      COALESCE((SELECT SUM(x.total_minor) FROM pos_items x WHERE x.order_uuid = o.uuid AND x.status='ACTIVE' AND x.category<>'Eventos'), 0) AS otros
               FROM pos_orders o WHERE o.local_date BETWEEN ? AND ? AND o.status='FINISHED') o)`,
      p.desde, p.hasta
    ),
    one(env.GROWTH, `SELECT SUM(tours_minor + kitchen_minor)/100.0 total FROM prepaid_daily WHERE local_date BETWEEN ? AND ?`, p.desde, p.hasta)
      .catch(() => ({ total: 0 })),
  ]);
  const n = num(t.n), prepagado = num(pre && pre.total);
  return {
    modo: 'dinero', tipo: 'pos', etiqueta: prepagado ? 'Vendido (Parrot y prepagos)' : 'Vendido (Parrot)', total: num(t.total) + prepagado, n,
    comensales: num(t.comensales), ticket: n ? num(t.total) / n : 0, prepagado,
  };
}

// OpenTable, through the Growth Terminal's copy. Cancelled and no-shows are left out; pos_total_minor is only
// there when OpenTable matched a check, so consumption is a floor and is labelled as such on screen.
export async function actividadEnoturismo(env, p) {
  const t = await one(
    env.GROWTH,
    `SELECT COUNT(*) n, SUM(COALESCE(party_size,0)) pax, SUM(COALESCE(pos_total_minor,0))/100.0 consumo
       FROM ot_reservations WHERE service_date BETWEEN ? AND ?
        AND status NOT IN ('cancelled','canceled','no_show')`,
    p.desde, p.hasta
  );
  const n = num(t.n), pax = num(t.pax), consumo = num(t.consumo);
  // OpenTable only fills pos_total_minor where it managed to match a check, and right now it matches none, so
  // reporting $0 would read as a dead unit. With no money attached the unit reports what it does have: the
  // visits and the people. The gap itself shows up in Salud de los datos.
  const conMonto = consumo > 0;
  return {
    modo: conMonto ? 'dinero' : 'actividad',
    tipo: 'reservas',
    etiqueta: conMonto ? 'Consumo de visitas' : 'Visitas',
    total: consumo, n, pax,
    detalle: `${n.toLocaleString('es-MX')} visitas · ${pax.toLocaleString('es-MX')} personas`,
    parcial: true, sin_monto: !conMonto,
  };
}

// The event quoter's archive. Confirmed quotes are the closest thing Eventos has to booked revenue.
export async function cotizaciones(env) {
  const r = await rows(env.COTIZADOR, `SELECT estado, COUNT(*) n, SUM(COALESCE(total,0)) total, SUM(COALESCE(pax,0)) pax FROM quotes GROUP BY estado`);
  const por = {};
  for (const row of r) por[row.estado] = { n: num(row.n), total: num(row.total), pax: num(row.pax) };
  const g = (k) => por[k] || { n: 0, total: 0, pax: 0 };
  return {
    modo: 'dinero', tipo: 'cotizaciones', etiqueta: 'Cotizaciones confirmadas', total: g('confirmada').total,
    n: g('confirmada').n, borrador: g('borrador'), enviada: g('enviada'),
    confirmada: g('confirmada'), cancelada: g('cancelada'),
  };
}

export async function ingresoPorUnidad(env, p) {
  const [vino, rest, eno, cot] = await Promise.all([
    ventasVino(env, p), ventasRestaurante(env, p), actividadEnoturismo(env, p), cotizaciones(env),
  ]);
  return { vino, restaurante: rest, enoturismo: eno, eventos: cot };
}

// ---------------------------------------------------------------- the summary strip

// The club's income. Subscriptions bill on different cycles (18 of them quarterly, 2 monthly), so a raw sum of
// price_amount is not a monthly figure and not an annual one either. Everything is normalised to pesos per month
// and then annualised, which is what "how much income the club produces" means.
export async function club(env) {
  const subs = await rows(
    env.CLUB,
    `SELECT status, billing_interval, billing_interval_count, price_amount
       FROM subscriptions WHERE status IN ('active','past_due')`
  );
  const socios = await one(
    env.CLUB,
    `SELECT COUNT(*) n FROM members WHERE merged_into IS NULL AND suspended_on IS NULL`
  );
  return { ...ingresoClub(subs), socios: num(socios.n) };
}

// Pure. Months covered by one billing cycle, so a quarterly subscription contributes a third of its charge each
// month. A past_due subscription is income at risk: counted apart, never inside the run rate.
export function mesesPorCiclo(intervalo, cuenta) {
  const n = Math.max(1, num(cuenta) || 1);
  switch (String(intervalo || 'month').toLowerCase()) {
    case 'day': return (n * 1) / 30;
    case 'week': return (n * 7) / 30;
    case 'year': return n * 12;
    default: return n;
  }
}

export function ingresoClub(filas) {
  let mensual = 0, riesgo = 0, activos = 0, enRiesgo = 0;
  for (const f of filas || []) {
    const porMes = (num(f.price_amount) / 100) / mesesPorCiclo(f.billing_interval, f.billing_interval_count);
    if (String(f.status) === 'past_due') { riesgo += porMes; enRiesgo += 1; continue; }
    mensual += porMes;
    activos += 1;
  }
  return {
    activos, mensual: Math.round(mensual), anual: Math.round(mensual * 12),
    en_riesgo: Math.round(riesgo), n_en_riesgo: enRiesgo,
  };
}

export async function anuncios(env, p) {
  const t = await one(
    env.GROWTH,
    `SELECT SUM(COALESCE(cost_micros,0))/1000000.0 gasto, SUM(COALESCE(clicks,0)) clicks,
            SUM(COALESCE(impressions,0)) impresiones
       FROM campaign_daily WHERE date BETWEEN ? AND ?`,
    p.desde, p.hasta
  );
  return { gasto: num(t.gasto), clicks: num(t.clicks), impresiones: num(t.impresiones) };
}

export async function iniciativas(env) {
  const r = await rows(env.RUMBO, `SELECT area, etapa, COUNT(*) n FROM iniciativas GROUP BY area, etapa`);
  const sin = await one(
    env.RUMBO,
    `SELECT COUNT(*) n FROM iniciativas i WHERE NOT EXISTS (SELECT 1 FROM registros r WHERE r.iniciativa_id = i.id)`
  );
  const activas = r.filter((x) => ['planeacion', 'marcha'].includes(x.etapa)).reduce((a, x) => a + num(x.n), 0);
  return {
    por_etapa: r.map((x) => ({ area: x.area, etapa: x.etapa, n: num(x.n) })),
    total: r.reduce((a, x) => a + num(x.n), 0),
    activas, sin_lectura: num(sin.n),
  };
}

// ---------------------------------------------------------------- KPIs

// Per person. Leads come from Pulso's short handles, revenue from the Zoho name in personas.json. A person with
// neither is left out rather than shown as a row of zeros.
export async function kpisPorPersona(env, p) {
  const leads = await rows(
    env.PULSO,
    `SELECT asignado, COUNT(*) n, SUM(COALESCE(valor,0)) valor,
            SUM(CASE WHEN COALESCE(estado,'')<>'' THEN 1 ELSE 0 END) con_estado,
            SUM(CASE WHEN LOWER(estado) IN ('resuelto','ganada') THEN 1 ELSE 0 END) cerrados,
            SUM(CASE WHEN LOWER(estado) NOT IN ('resuelto','ganada')
                      AND COALESCE(actualizada,creada) < ? THEN 1 ELSE 0 END) quietos
       FROM conversaciones
      WHERE area IN (${placeholders(AREAS.length)}) AND asignado<>'' AND creada BETWEEN ? AND ?
      GROUP BY asignado`,
    Date.now() - 7 * 86400000, ...AREAS, msDesde(p.desde), msHasta(p.hasta)
  );
  const min = num(env.MIN_VENTA_MXN || 1);
  const ventas = await rows(
    env.SPARK,
    `SELECT vendedor, COUNT(*) n, SUM(COALESCE(total,0)) total, COUNT(DISTINCT cliente) clientes
       FROM orders WHERE fecha BETWEEN ? AND ? AND COALESCE(vendedor,'')<>'' AND COALESCE(total,0) >= ?
      GROUP BY vendedor`,
    p.desde, p.hasta, min
  );
  const tareas = await rows(
    env.SPARK,
    `SELECT persona, COUNT(*) n, SUM(CASE WHEN estado='pendiente' AND vence < ? THEN 1 ELSE 0 END) atrasadas
       FROM tareas GROUP BY persona`,
    p.hoy
  );

  return mezclaPersonas(leads, ventas, tareas);
}

// Pure: joins Pulso's short handles to Zoho's full names through personas.json. Somebody who appears in neither
// is left out rather than shown as a row of zeros.
export function mezclaPersonas(leads, ventas, tareas) {
  const mapa = new Map();
  const get = (persona) => {
    if (!mapa.has(persona.clave)) {
      mapa.set(persona.clave, {
        clave: persona.clave, nombre: persona.nombre, puesto: persona.puesto,
        unidades: persona.unidades || [], inactiva: !!persona.inactiva,
        leads: 0, valor: 0, con_estado: 0, cerrados: 0, quietos: 0,
        ventas: 0, ordenes: 0, clientes: 0, tareas: 0, tareas_atrasadas: 0,
      });
    }
    return mapa.get(persona.clave);
  };
  for (const row of leads) {
    const persona = personaDe(row.asignado);
    if (!persona) continue;
    const e = get(persona);
    e.leads = num(row.n); e.valor = num(row.valor); e.con_estado = num(row.con_estado);
    e.cerrados = num(row.cerrados); e.quietos = num(row.quietos);
  }
  for (const row of ventas) {
    const persona = personaDeZoho(row.vendedor);
    if (!persona) continue;
    const e = get(persona);
    e.ventas = num(row.total); e.ordenes = num(row.n); e.clientes = num(row.clientes);
  }
  for (const row of tareas) {
    const persona = personaDe(row.persona) || PERSONAS.find((x) => x.nombre === row.persona);
    if (!persona) continue;
    const e = get(persona);
    e.tareas = num(row.n); e.tareas_atrasadas = num(row.atrasadas);
  }
  return [...mapa.values()]
    .map((e) => ({
      ...e,
      pct_con_estado: e.leads ? Math.round((e.con_estado / e.leads) * 100) : null,
      pct_cerrados: e.leads ? Math.round((e.cerrados / e.leads) * 100) : null,
    }))
    .sort((a, b) => b.ventas + b.valor - (a.ventas + a.valor));
}

// ---------------------------------------------------------------- data quality
//
// This panel is the point of a consolidator: it shows where the numbers above cannot be trusted yet, with the
// action next to each one. No notice without an action (UX.md §6).
export async function salud(env, p) {
  const pulso = await one(
    env.PULSO,
    `SELECT COUNT(*) n,
            SUM(CASE WHEN COALESCE(estado,'')='' THEN 1 ELSE 0 END) sin_estado,
            SUM(CASE WHEN COALESCE(asignado,'')='' THEN 1 ELSE 0 END) sin_dueno,
            SUM(CASE WHEN valor IS NULL THEN 1 ELSE 0 END) sin_valor
       FROM conversaciones WHERE area IN (${placeholders(AREAS.length)})`,
    ...AREAS
  );
  const min = num(env.MIN_VENTA_MXN || 1);
  const zoho = await one(
    env.SPARK,
    `SELECT COUNT(*) n, SUM(CASE WHEN COALESCE(vendedor,'')='' THEN 1 ELSE 0 END) sin_vendedor,
            SUM(CASE WHEN COALESCE(vendedor,'')='' THEN COALESCE(total,0) ELSE 0 END) monto_sin_vendedor
       FROM orders WHERE fecha BETWEEN ? AND ? AND COALESCE(total,0) >= ?`,
    p.desde, p.hasta, min
  );
  const eno = await actividadEnoturismo(env, p);
  const clb = await club(env);
  const ini = await iniciativas(env);
  const medidas = await one(
    env.RUMBO,
    `SELECT COUNT(*) n, SUM(CASE WHEN meta IS NULL OR meta=0 THEN 1 ELSE 0 END) sin_meta FROM medidas`
  );

  const avisos = armaAvisos({ pulso, zoho, ini, medidas, eno, club: clb });
  return {
    avisos,
    pulso: { n: num(pulso.n), sin_estado: num(pulso.sin_estado), sin_dueno: num(pulso.sin_dueno), sin_valor: num(pulso.sin_valor) },
    zoho: { n: num(zoho.n), sin_vendedor: num(zoho.sin_vendedor), monto_sin_vendedor: num(zoho.monto_sin_vendedor) },
  };
}

const fmtMx = (n) => '$' + Math.round(n).toLocaleString('es-MX');


// Pure: the notices. A notice earns its place only when somebody has to do something, and it names the action
// (UX.md §6). Red is "a person must act now", amber is "tidy this up".
export function armaAvisos({ pulso, zoho, ini, medidas, eno, club }) {
  const n = (o, k) => num(o && o[k]);
  const avisos = [];
  if (n(pulso, 'sin_estado') > 0) avisos.push({
    nivel: 'rojo', titulo: `${n(pulso, 'sin_estado')} de ${n(pulso, 'n')} leads sin estado`,
    detalle: 'Mientras no tengan estado, el tablero no puede decir en qué va cada uno.',
    accion: 'Ponerles estado en Pulso', liga: '/reservaciones/#mensajes',
  });
  if (n(pulso, 'sin_dueno') > 0) avisos.push({
    nivel: 'rojo', titulo: `${n(pulso, 'sin_dueno')} leads sin dueño`,
    detalle: 'Sin dueño no aparecen en los KPIs por persona.',
    accion: 'Asignarlos en Pulso', liga: '/reservaciones/#mensajes',
  });
  if (n(zoho, 'sin_vendedor') > 0) avisos.push({
    nivel: 'ambar', titulo: `${n(zoho, 'sin_vendedor')} órdenes del periodo sin vendedor`,
    detalle: `Son ${fmtMx(n(zoho, 'monto_sin_vendedor'))} que no se le acreditan a nadie.`,
    accion: 'Poner vendedor en Zoho', liga: '/spark/',
  });
  if (club && n(club, 'n_en_riesgo') > 0) avisos.push({
    nivel: 'rojo', titulo: `${n(club, 'n_en_riesgo')} suscripción del club con pago vencido`,
    detalle: `Son ${fmtMx(n(club, 'en_riesgo'))} al mes de ingreso del Círculo en riesgo.`,
    accion: 'Revisar el cobro en el club', liga: '/wineclub/',
  });
  if (eno && eno.sin_monto && n(eno, 'n') > 0) avisos.push({
    nivel: 'ambar', titulo: `${n(eno, 'n')} visitas del periodo sin consumo ligado`,
    detalle: 'OpenTable no está empatando las cuentas con las reservas, así que enoturismo no tiene ingreso que mostrar: sólo visitas y personas.',
    accion: 'Revisar el empate en Growth', liga: '/growth/',
  });
  if (n(ini, 'sin_lectura') > 0) avisos.push({
    nivel: 'ambar', titulo: `${n(ini, 'sin_lectura')} de ${n(ini, 'total')} iniciativas sin una sola lectura`,
    detalle: 'Tienen etapa pero nadie ha registrado avance, así que no hay progreso que mostrar.',
    accion: 'Registrar avance en Rumbo', liga: '/rumbo/',
  });
  if (n(medidas, 'sin_meta') > 0) avisos.push({
    nivel: 'ambar', titulo: `${n(medidas, 'sin_meta')} de ${n(medidas, 'n')} medidas sin meta`,
    detalle: 'Sin meta no se puede decir si una iniciativa va bien o mal.',
    accion: 'Poner metas en Rumbo', liga: '/rumbo/',
  });
  return avisos;
}
