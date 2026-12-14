// Eric's F&B Director KPI Scorecard (doc "02 KPI Scorecard", July 2026), as pure functions (tested in test/kpis.test.js).
// 18 KPIs in four sections weighted 40/30/20/10. Each section is rated 1–5 on target achievement; the weighted
// sum is the quarter's score out of 5.
//
// Where the numbers come from (no new systems):
//   weekly  — the Monday report: sales by unit, covers and visitors, reviews, partner meetings
//   monthly — the monthly close: cost percentages, events with an F&B package, packages, complaints, Google rating
//   auto    — the wine club database, the initiatives in Rumbo, and the CRM
//
// "Baseline, then +10%" targets: the first four weekly reports (about 30 days) or the first monthly close set the
// baseline. Those first weeks or that first month are not scored for that KPI. Eric can type a baseline instead.
// Counts and sums are compared with the target for the part of the quarter that has gone by; rates are compared as is.

export const SECCIONES = [
  { id: 'A', nombre: 'Growth', peso: 40 },
  { id: 'B', nombre: 'Commercial activity', peso: 30 },
  { id: 'C', nombre: 'Guest experience', peso: 20 },
  { id: 'D', nombre: 'Financial discipline', peso: 10 },
];
const SEM_POR_MES = 52 / 12;
const n = (v) => (v === '' || v == null || isNaN(Number(v)) ? null : Number(v));
const sumaN = (a) => (a.length ? a.reduce((x, y) => x + y, 0) : null);
const prom = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const ventas = (r, u) => n(r.ventas && r.ventas[u]);
// Club counts per day, kept to one month and to the days since the scorecard started.
const delMes = (ctx, dd, mes) => Object.entries(dd || {}).filter(([d]) => d.startsWith(mes) && d >= ctx.desde).reduce((x, [, k]) => x + k, 0);

// fuente: semana | mes | auto. agg: suma (add up) | tasa (num/den or average) | actual (today's count).
// meta(base) gives the target per week (semana), per month (mes, auto) or per quarter (trimestre: true).
export const KPIS = [
  { id: 1, sec: 'A', nombre: 'Restaurant revenue', unidad: '$', fuente: 'semana', agg: 'suma', usaBase: true, val: (r) => ventas(r, 'restaurante'),
    meta: (b) => b * 1.1, meta90: 'Baseline, then +10%', largo: '+25% a year', freq: 'W', origen: 'POS, in the Monday report' },
  { id: 2, sec: 'A', nombre: 'Wine tourism revenue', unidad: '$', fuente: 'semana', agg: 'suma', usaBase: true, val: (r) => ventas(r, 'enoturismo'),
    meta: (b) => b * 1.1, meta90: 'Baseline, then +10%', largo: '+25% a year', freq: 'W', origen: 'POS and bookings, in the Monday report' },
  { id: 3, sec: 'A', nombre: 'Events with an F&B package', unidad: 'events', fuente: 'mes', agg: 'suma', trimestre: true, val: (c) => n(c.eventos_paquete),
    meta: () => 2, meta90: '2 events with an F&B package sold', largo: 'F&B package on 80% of events', freq: 'M', origen: 'Quotes and invoicing, in the monthly close' },
  { id: 4, sec: 'A', nombre: 'Net wine club sign-ups', unidad: 'members', fuente: 'auto', agg: 'suma', val: (ctx, mes) => (ctx.club ? delMes(ctx, ctx.club.altas, mes) - delMes(ctx, ctx.club.bajas, mes) : null),
    meta: () => 8, meta90: '8 a month', largo: '15 a month', freq: 'W', origen: 'Wine club system (automatic)' },
  { id: 5, sec: 'A', nombre: 'Average spend per guest', unidad: '$', fuente: 'semana', agg: 'tasa', usaBase: true,
    num: (r) => { const a = ventas(r, 'restaurante'), b = ventas(r, 'enoturismo'); return a == null && b == null ? null : (a || 0) + (b || 0); },
    den: (r) => { const a = n(r.cubiertos), b = n(r.visitantes); return a == null && b == null ? null : (a || 0) + (b || 0); },
    meta: (b) => b * 1.08, meta90: 'Baseline, then +8%', largo: '+15% a year', freq: 'W', origen: 'Restaurant and wine tourism sales ÷ covers and visitors' },
  { id: 6, sec: 'B', nombre: 'Promotions and experiences launched', unidad: 'launched', fuente: 'auto', agg: 'suma', val: (ctx, mes) => ctx.iniciativas.filter((i) => (i.lanzada || '').startsWith(mes) && i.lanzada >= ctx.desde).length,
    meta: () => 2, meta90: '2 a month', largo: '2–3 a month, sustained', freq: 'M', origen: 'Initiatives that went Live (automatic)' },
  { id: 7, sec: 'B', nombre: 'Meetings with operators, hotels, concierges', unidad: 'meetings', fuente: 'auto', agg: 'suma', val: (ctx, mes) => delMes(ctx, ctx.reuniones, mes),
    meta: () => 4, meta90: '4 a month', largo: '6–8 a month', freq: 'W', origen: 'Meetings and visits logged on CRM leads (automatic)' },
  { id: 8, sec: 'B', nombre: 'New partners activated', unidad: 'partners', fuente: 'auto', agg: 'suma', trimestre: true,
    val: (ctx, mes) => ctx.contactos.filter((c) => c.etapa === 'ganado' && ['operador', 'hotel', 'planner'].includes(c.tipo) && (c.cerrado || '').startsWith(mes) && c.cerrado >= ctx.desde).length,
    meta: () => 1, meta90: '1–2 in the quarter', largo: '1 a month', freq: 'M', origen: 'CRM: operators, hotels and planners moved to Won (automatic)' },
  { id: 9, sec: 'B', nombre: 'Event packages created or improved', unidad: 'packages', fuente: 'mes', agg: 'suma', trimestre: true, val: (c) => n(c.paquetes),
    meta: () => 3, meta90: '3 a quarter', largo: 'Complete catalog, reviewed every quarter', freq: 'M', origen: 'With Lalo, in the monthly close' },
  { id: 10, sec: 'B', nombre: 'Active initiatives', unidad: 'initiatives', fuente: 'auto', agg: 'actual', val: (ctx) => ctx.iniciativas.filter((i) => ['idea', 'planeacion', 'marcha'].includes(i.etapa)).length,
    meta: () => 5, meta90: '5 or more', largo: '5 or more, always', freq: 'M', origen: 'Ideas, Planning and Live in Rumbo (automatic)' },
  { id: 11, sec: 'B', nombre: 'Wine club conversion', unidad: '%', fuente: 'auto', agg: 'tasa',
    num: (ctx, mes) => (ctx.club ? delMes(ctx, ctx.club.altas, mes) : null), den: (ctx, mes) => ctx.visitantesMes[mes] ?? null, por100: true,
    meta: () => 5, meta90: 'Baseline, then 5%', largo: '10%', freq: 'M', origen: 'Club sign-ups ÷ tour visitors' },
  { id: 12, sec: 'C', nombre: 'New 5-star reviews', unidad: 'reviews', fuente: 'auto', agg: 'suma', val: (ctx, mes) => (ctx.google ? delMes(ctx, ctx.google.dias5, mes) : null),
    meta: () => 10, meta90: '10 a month', largo: '15 a month', freq: 'W', origen: 'Google, synced by Pulso (automatic)' },
  { id: 13, sec: 'C', nombre: 'Google rating', unidad: '★', fuente: 'auto', agg: 'actual', usaBase: true, val: (ctx) => (ctx.google ? ctx.google.promedio : null),
    meta: (b) => Math.min(b, 4.7), meta90: 'Hold or improve on the baseline', largo: '4.7 or higher', freq: 'M', origen: 'Google listing, synced by Pulso (automatic)' },
  { id: 14, sec: 'C', nombre: 'Complaints resolved in 48 hours', unidad: '%', fuente: 'mes', agg: 'tasa', num: (c) => n(c.quejas_resueltas), den: (c) => n(c.quejas), por100: true,
    meta: () => 100, meta90: '100%', largo: '100%', freq: 'M', origen: 'Complaint log, in the monthly close' },
  { id: 15, sec: 'D', nombre: 'Food cost', unidad: '%', fuente: 'mes', agg: 'tasa', baja: true, val: (c) => n(c.costo_alimentos),
    meta: () => 32, meta90: 'Baseline, then 32% or less', largo: '30% or less', freq: 'M', origen: 'Purchases and POS, in the monthly close' },
  { id: 16, sec: 'D', nombre: 'Beverage (pour) cost', unidad: '%', fuente: 'mes', agg: 'tasa', baja: true, val: (c) => n(c.costo_bebidas),
    meta: () => 24, meta90: '24% or less', largo: '22% or less', freq: 'M', origen: 'Purchases and POS, in the monthly close' },
  { id: 17, sec: 'D', nombre: 'F&B labor cost', unidad: '%', fuente: 'mes', agg: 'tasa', baja: true, val: (c) => n(c.nomina),
    meta: () => 32, meta90: 'Baseline, then 32% or less', largo: '30% or less', freq: 'M', origen: 'Payroll and POS, in the monthly close' },
  { id: 18, sec: 'D', nombre: 'Waste and inventory variance', unidad: '%', fuente: 'mes', agg: 'tasa', baja: true, val: (c) => n(c.merma),
    meta: () => 2, meta90: 'Baseline, then 2% or less', largo: '1.5% or less', freq: 'M', origen: 'Inventory counts, in the monthly close' },
];

// ---- calendar helpers (dates are YYYY-MM-DD strings)
const D = (f) => Date.parse(f + 'T00:00:00Z');
const masD = (f, k) => new Date(D(f) + k * 864e5).toISOString().slice(0, 10);
export const lunes = (f) => { const d = new Date(D(f)).getUTCDay(); return masD(f, -((d + 6) % 7)); };
export const mesDeSemana = (lun) => masD(lun, 3).slice(0, 7);          // a week belongs to the month of its Thursday
export function trimestre(f) {
  const y = +f.slice(0, 4), q = Math.floor((+f.slice(5, 7) - 1) / 3);
  const meses = [0, 1, 2].map((i) => `${y}-${String(q * 3 + i + 1).padStart(2, '0')}`);
  return { clave: `${y}-Q${q + 1}`, nombre: `Q${q + 1} ${y}`, meses, inicio: meses[0] + '-01', fin: masD(`${q === 3 ? y + 1 : y}-${String(q === 3 ? 1 : q * 3 + 4).padStart(2, '0')}-01`, -1) };
}
const diasMes = (mes) => new Date(Date.UTC(+mes.slice(0, 4), +mes.slice(5, 7), 0)).getUTCDate();
// Share of the quarter gone by on `hoy` (0–1), counting months by days, from `desde` if the scorecard started mid-quarter.
export function avanceTrimestre(hoy, t, desde = '') {
  let x = 0;
  for (const m of t.meses) {
    const dm = diasMes(m), ini = desde > m + '-01' ? (desde.slice(0, 7) === m ? +desde.slice(8, 10) : dm + 1) : 1;
    const fin = hoy.slice(0, 7) > m ? dm : hoy.slice(0, 7) === m ? +hoy.slice(8, 10) : 0;
    if (fin >= ini) x += (fin - ini + 1) / dm;
  }
  return x / 3;
}
export const calificacion = (pct) => (pct == null ? null : pct >= 1 ? 5 : pct >= 0.9 ? 4 : pct >= 0.75 ? 3 : pct >= 0.5 ? 2 : 1);
const logro = (v, meta, baja) => (v == null || meta == null ? null : baja ? (v <= 0 ? 1 : Math.min(1, meta / v)) : meta <= 0 ? 1 : Math.max(0, Math.min(1, v / meta)));

// One KPI for the quarter that contains `hoy`.
function unKpi(k, ctx, hoy, t) {
  const reps = ctx.reportes.slice().sort((a, b) => a.semana.localeCompare(b.semana)).filter((r) => r.semana <= hoy);
  const cier = ctx.cierres.slice().sort((a, b) => a.mes.localeCompare(b.mes)).filter((c) => c.mes <= hoy.slice(0, 7));
  const o = { id: k.id, sec: k.sec, nombre: k.nombre, unidad: k.unidad, meta90: k.meta90, largo: k.largo, freq: k.freq, origen: k.origen, baja: !!k.baja,
    valor: null, meta: null, base: null, baseFija: false, pct: null, nota: null, estado: 'sin-datos' };
  const enQ = (mes) => t.meses.includes(mes);

  if (k.fuente === 'semana') {
    const tiene = (r) => (k.agg === 'tasa' ? k.num(r) != null && k.den(r) ? true : false : k.val(r) != null);
    const conDato = reps.filter(tiene);
    // Baseline: Eric's number, or the first four weeks with data.
    let primeras = [];
    if (k.usaBase) {
      if (ctx.bases[k.id] != null) { o.base = ctx.bases[k.id]; o.baseFija = true; }
      else if (conDato.length >= 4) { primeras = conDato.slice(0, 4); o.base = k.agg === 'tasa' ? sumaN(primeras.map(k.num)) / sumaN(primeras.map(k.den)) : prom(primeras.map(k.val)); }
    }
    const fuera = new Set(primeras.map((r) => r.semana));
    const sem = conDato.filter((r) => enQ(mesDeSemana(r.semana)) && !fuera.has(r.semana));
    if (k.agg === 'tasa') {
      const nu = sumaN(sem.map(k.num)), de = sumaN(sem.map(k.den));
      o.valor = de ? nu / de : null;
      if (k.usaBase && o.base == null) o.estado = conDato.length ? 'base' : 'sin-datos';
      else if (o.valor != null) o.meta = k.meta(o.base);
    } else {
      o.valor = sem.length ? sumaN(sem.map(k.val)) : null;
      if (k.usaBase && o.base == null) o.estado = conDato.length ? 'base' : 'sin-datos';
      else if (o.valor != null) o.meta = k.meta(o.base) * sem.length;
      o.semanas = sem.length;
    }
  } else if (k.fuente === 'mes') {
    const tiene = (c) => (k.agg === 'tasa' && k.num ? k.num(c.datos) != null && !!k.den(c.datos) : k.val(c.datos) != null);
    const conDato = cier.filter(tiene);
    let primero = null;
    if (k.usaBase) {
      if (ctx.bases[k.id] != null) { o.base = ctx.bases[k.id]; o.baseFija = true; }
      else if (conDato.length) { primero = conDato[0].mes; o.base = k.val(conDato[0].datos); }
    }
    const ms = conDato.filter((c) => enQ(c.mes) && c.mes !== primero);
    if (k.agg === 'tasa') {
      if (k.num) { const de = sumaN(ms.map((c) => k.den(c.datos))); o.valor = de ? 100 * sumaN(ms.map((c) => k.num(c.datos))) / de : null; }
      else o.valor = prom(ms.map((c) => k.val(c.datos)));
      if (k.usaBase && o.base == null) o.estado = 'sin-datos';
      else if (o.valor != null) o.meta = k.meta(o.base);
      else if (primero && enQ(primero)) o.estado = 'base';
    } else {
      o.valor = ms.length ? sumaN(ms.map((c) => k.val(c.datos))) : null;
      if (o.valor != null) o.meta = k.trimestre ? k.meta() * ms.length / 3 : k.meta() * ms.length;
    }
    o.meses = ms.length;
  } else {
    // automatic
    if (k.agg === 'actual') {
      o.valor = k.val(ctx);
      if (k.usaBase) { o.base = ctx.bases[k.id] ?? null; o.baseFija = o.base != null && !(ctx.basesAuto || []).includes(k.id); }
      if (o.valor != null) o.meta = k.usaBase ? (o.base == null ? null : k.meta(o.base)) : k.meta();
    }
    else if (k.agg === 'tasa') {
      const ms = t.meses.filter((m) => m <= hoy.slice(0, 7) && k.num(ctx, m) != null && k.den(ctx, m));
      const de = sumaN(ms.map((m) => k.den(ctx, m)));
      o.valor = de ? 100 * sumaN(ms.map((m) => k.num(ctx, m))) / de : null;
      if (o.valor != null) o.meta = k.meta();
    } else {
      const ms = t.meses.filter((m) => m <= hoy.slice(0, 7));
      const vals = ms.map((m) => k.val(ctx, m)).filter((v) => v != null);
      o.valor = vals.length ? sumaN(vals) : null;
      const av = avanceTrimestre(hoy < t.fin ? hoy : t.fin, t, ctx.desde) * 3;     // months gone by in the quarter, since the start
      if (o.valor != null) o.meta = k.trimestre ? k.meta() * av / 3 : k.meta() * av;
    }
  }
  // The target as people say it: per quarter, per month, or for the stretch measured.
  if (k.trimestre) { o.ref = k.meta(); o.per = 'this quarter'; }
  else if (k.metaMes) { o.ref = k.metaMes; o.per = 'a month'; }
  else if (k.fuente === 'auto' && k.agg === 'suma') { o.ref = k.meta(); o.per = 'a month'; }
  else if (o.meta != null) { o.ref = o.meta; o.per = o.semanas ? `over ${o.semanas} week${o.semanas === 1 ? '' : 's'}` : ''; }
  if (o.valor != null && o.meta != null) {
    o.pct = logro(o.valor, o.meta, k.baja); o.estado = 'ok'; o.nota = calificacion(o.pct);
  }
  return o;
}

export function tablero(ctx, hoy) {
  const t = trimestre(hoy);
  ctx = { desde: '', ...ctx };
  if (ctx.desde && ctx.desde > t.fin) return { trimestre: t.nombre, clave: t.clave, antes: true, kpis: [], secciones: SECCIONES.map((s) => ({ ...s, nota: null })), total: null };
  const kpis = KPIS.map((k) => unKpi(k, ctx, hoy, t));
  const secciones = SECCIONES.map((s) => { const ns = kpis.filter((k) => k.sec === s.id && k.nota != null).map((k) => k.nota);
    return { ...s, nota: ns.length ? Math.round(10 * prom(ns)) / 10 : null, conDatos: ns.length, total: kpis.filter((k) => k.sec === s.id).length }; });
  const con = secciones.filter((s) => s.nota != null), pesos = sumaN(con.map((s) => s.peso));
  const total = con.length ? Math.round(100 * sumaN(con.map((s) => s.nota * s.peso)) / pesos) / 100 : null;
  return { trimestre: t.nombre, clave: t.clave, avance: Math.round(100 * avanceTrimestre(hoy, t)), primero: !!ctx.desde && ctx.desde >= t.inicio, kpis, secciones, total, completo: con.length === 4 };
}

// The scorecard's fairness rule, for this quarter and the one before.
export function lectura(act, ant) {
  const A = act.secciones.find((s) => s.id === 'A').nota, B = act.secciones.find((s) => s.id === 'B').nota;
  if (A != null && B != null && A < 3 && B >= 4) return { tono: 'bien', texto: 'Revenue is behind, but commercial activity is strong: he is building.' };
  const Ab = ant && ant.secciones.find((s) => s.id === 'A').nota, Bb = ant && ant.secciones.find((s) => s.id === 'B').nota;
  if (A != null && B != null && A < 3 && B < 3 && Ab != null && Bb != null && Ab < 3 && Bb < 3) return { tono: 'mal', texto: 'Growth and activity both weak for two quarters in a row: per the scorecard, the role is not working.' };
  return null;
}
