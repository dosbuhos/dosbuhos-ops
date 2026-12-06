// Weekly series for the four charts at the top of Reportes. Every number comes from the same tables the first screen
// reads (campaign_daily for spend, GA4 for online reservations, Parrot/Wansoft for sales, the GA4 search-term table for
// searches with and without our name), so a chart never disagrees with Hoy. Read-only.
import { addDays, type LocalDate } from '../domain/time.ts';
import { RESERVATION_EVENT } from '../connectors/ga4.ts';
import { loadSales, isCovered, YEAR_BACK_DAYS } from './sales.ts';
import { fold, namesUs } from '../domain/keywords.ts';

/** Complete weeks shown, Monday to Sunday. */
export const CHART_WEEKS = 12;

export interface ChartWeek {
  from: LocalDate; to: LocalDate;
  googleSpendMicros: number; metaSpendMicros: number;
  onlineReservations: number | null;       // null when GA4 has no rows for the week (tracking had not started)
  salesMinor: number | null; salesLastYearMinor: number | null;
  brand: { costMicros: number; reservations: number }; other: { costMicros: number; reservations: number };
}
export interface ChartsView { weeks: ChartWeek[]; ga4From: LocalDate | null; termsFrom: LocalDate | null }

/** Monday of the week that holds `d` (dates are local, so plain UTC arithmetic is exact). */
export function mondayOf(d: LocalDate): LocalDate {
  const wd = new Date(`${d}T00:00:00Z`).getUTCDay();   // 0 = Sunday
  return addDays(d, -((wd + 6) % 7));
}

/** The last CHART_WEEKS complete Monday–Sunday weeks before `today`. */
export function chartWeeks(today: LocalDate, n = CHART_WEEKS): { from: LocalDate; to: LocalDate }[] {
  const lastMonday = addDays(mondayOf(today), -7);
  return Array.from({ length: n }, (_, i) => { const from = addDays(lastMonday, -7 * (n - 1 - i)); return { from, to: addDays(from, 6) }; });
}

export async function loadCharts(db: D1Database, today: LocalDate): Promise<ChartsView> {
  const weeks = chartWeeks(today);
  const from = weeks[0]!.from, to = weeks[weeks.length - 1]!.to;
  const none = <T>() => ({ results: [] as T[] });
  const [spend, res, ga4First, terms, sales] = await Promise.all([
    db.prepare(`SELECT a.provider AS provider, d.date AS date, SUM(d.cost_micros) AS cost FROM campaign_daily d JOIN ad_accounts a ON a.id = d.account_id
      WHERE d.date BETWEEN ? AND ? GROUP BY a.provider, d.date`).bind(from, to).all<{ provider: string; date: string; cost: number }>().catch(() => none<{ provider: string; date: string; cost: number }>()),
    db.prepare('SELECT date, SUM(events) AS n FROM ga4_reservations_daily WHERE event_name = ? AND date BETWEEN ? AND ? GROUP BY date').bind(RESERVATION_EVENT, from, to)
      .all<{ date: string; n: number }>().catch(() => none<{ date: string; n: number }>()),
    db.prepare('SELECT MIN(date) AS d FROM ga4_reservations_daily WHERE event_name = ?').bind(RESERVATION_EVENT).first<{ d: string | null }>().catch(() => null),
    db.prepare(`SELECT date, query, SUM(COALESCE(ad_cost_micros, 0)) AS cost, SUM(reservations) AS reservations FROM ga4_ads_queries
      WHERE date BETWEEN ? AND ? GROUP BY date, query HAVING SUM(COALESCE(ad_cost_micros, 0)) > 0 OR SUM(reservations) > 0`).bind(from, to)
      .all<{ date: string; query: string; cost: number; reservations: number }>().catch(() => none<{ date: string; query: string; cost: number; reservations: number }>()),
    loadSales(db, addDays(from, -YEAR_BACK_DAYS), to),
  ]);
  const ga4From = ga4First?.d ?? null;
  const termsFrom = terms.results.reduce<string | null>((m, r) => (m === null || r.date < m ? r.date : m), null);
  const weekOf = new Map<string, number>();
  weeks.forEach((w, i) => { for (let d = w.from; d <= w.to; d = addDays(d, 1)) weekOf.set(d, i); });

  const out: ChartWeek[] = weeks.map(w => ({ ...w, googleSpendMicros: 0, metaSpendMicros: 0, onlineReservations: null, salesMinor: null, salesLastYearMinor: null,
    brand: { costMicros: 0, reservations: 0 }, other: { costMicros: 0, reservations: 0 } }));
  for (const r of spend.results) {
    const i = weekOf.get(r.date); if (i === undefined) continue;
    if (r.provider === 'meta_ads') out[i]!.metaSpendMicros += Number(r.cost) || 0; else out[i]!.googleSpendMicros += Number(r.cost) || 0;
  }
  // A week before GA4 tracking started has no count; a tracked week with no reservations is a real zero.
  out.forEach(w => { if (ga4From && w.to >= ga4From) w.onlineReservations = 0; });
  for (const r of res.results) { const i = weekOf.get(r.date); if (i !== undefined) out[i]!.onlineReservations = (out[i]!.onlineReservations ?? 0) + (Number(r.n) || 0); }
  for (const r of terms.results) {
    const i = weekOf.get(r.date); if (i === undefined) continue;
    const side = namesUs(fold(r.query)) ? out[i]!.brand : out[i]!.other;
    side.costMicros += Number(r.cost) || 0; side.reservations += Number(r.reservations) || 0;
  }
  // Sales: only weeks fully recorded, compared with the same seven weekdays 52 weeks earlier. Both sides leave out
  // private events (never rung up in Wansoft), the same rule as the year-over-year line on Hoy.
  for (const w of out) {
    const ds: LocalDate[] = []; for (let d = w.from; d <= w.to; d = addDays(d, 1)) ds.push(d);
    if (ds.every(d => isCovered(sales, d))) w.salesMinor = ds.reduce((a, d) => a + (sales.days.get(d)?.comparableMinor ?? 0), 0);
    const ly = ds.map(d => addDays(d, -YEAR_BACK_DAYS));
    if (ly.every(d => isCovered(sales, d))) w.salesLastYearMinor = ly.reduce((a, d) => a + (sales.days.get(d)?.comparableMinor ?? 0), 0);
  }
  return { weeks: out, ga4From, termsFrom };
}
