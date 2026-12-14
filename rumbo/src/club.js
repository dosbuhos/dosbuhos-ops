// Wine club figures, read-only, from the wine club's own database (binding CLUB → wineclub-production). SELECT only.
import { masDias, VENTANA } from './score.js';

export async function club(env, hoy) {
  if (!env.CLUB) return null;
  try {
    const desde = masDias(hoy, -(VENTANA - 1));
    const base = 'FROM subscriptions s JOIN members m ON m.id = s.member_id WHERE m.merged_into IS NULL';
    const [a, b, act, meses, ult] = await Promise.all([
      env.CLUB.prepare(`SELECT COUNT(*) n ${base} AND substr(s.start_date,1,10) BETWEEN ? AND ?`).bind(desde, hoy).first(),
      env.CLUB.prepare(`SELECT COUNT(*) n ${base} AND s.status = 'canceled' AND substr(COALESCE(s.ended_on,''),1,10) BETWEEN ? AND ?`).bind(desde, hoy).first(),
      env.CLUB.prepare(`SELECT COUNT(*) n ${base} AND s.status IN ('active','trialing','past_due')`).first(),
      env.CLUB.prepare(`SELECT substr(s.start_date,1,7) mes, COUNT(*) n ${base} AND s.start_date >= ? GROUP BY mes ORDER BY mes`).bind(masDias(hoy, -240).slice(0, 7) + '-01').all(),
      env.CLUB.prepare(`SELECT MAX(substr(s.start_date,1,10)) f ${base}`).first(),
    ]);
    // Every month of the last eight, including the ones with no sign-ups.
    const porMes = [], m0 = new Date(hoy.slice(0, 7) + '-01T00:00:00Z');
    const mapa = new Map(meses.results.map((r) => [r.mes, r.n]));
    for (let i = 7; i >= 0; i--) { const d = new Date(m0); d.setUTCMonth(d.getUTCMonth() - i); const k = d.toISOString().slice(0, 7); porMes.push({ mes: k, n: mapa.get(k) || 0 }); }
    return { altas: a.n, bajas: b.n, neto: a.n - b.n, activos: act.n, porMes, ultima: ult.f || '', desde };
  } catch (e) { console.log('club:', String(e)); return null; }
}

// Sign-ups and cancellations per day since `desde` (YYYY-MM-DD), for the scorecard and the Monday report.
export async function clubDias(env, desde) {
  if (!env.CLUB) return null;
  try {
    const base = 'FROM subscriptions s JOIN members m ON m.id = s.member_id WHERE m.merged_into IS NULL';
    const [a, b] = await Promise.all([
      env.CLUB.prepare(`SELECT substr(s.start_date,1,10) d, COUNT(*) n ${base} AND substr(s.start_date,1,10) >= ? GROUP BY d`).bind(desde).all(),
      env.CLUB.prepare(`SELECT substr(s.ended_on,1,10) d, COUNT(*) n ${base} AND s.status = 'canceled' AND substr(COALESCE(s.ended_on,''),1,10) >= ? GROUP BY d`).bind(desde).all(),
    ]);
    return { altas: Object.fromEntries(a.results.map((r) => [r.d, r.n])), bajas: Object.fromEntries(b.results.map((r) => [r.d, r.n])) };
  } catch (e) { console.log('clubDias:', String(e)); return null; }
}

// New subscriptions since `desde`, for the director to claim the ones he or his team closed (read-only).
export async function clubNuevos(env, desde) {
  if (!env.CLUB) return null;
  try {
    const r = await env.CLUB.prepare(`SELECT s.id, m.name, substr(s.start_date,1,10) inicio, s.status, s.price_amount, s.billing_interval, s.billing_interval_count
      FROM subscriptions s JOIN members m ON m.id = s.member_id WHERE m.merged_into IS NULL AND substr(s.start_date,1,10) >= ? ORDER BY s.start_date DESC LIMIT 200`).bind(desde).all();
    return r.results.map((x) => ({ id: x.id, socio: x.name, inicio: x.inicio, activa: x.status !== 'canceled',
      monto: x.price_amount != null ? x.price_amount / 100 : null, cada: x.billing_interval === 'year' ? 12 * (x.billing_interval_count || 1) : (x.billing_interval_count || 1) }));
  } catch (e) { console.log('clubNuevos:', String(e)); return null; }
}
