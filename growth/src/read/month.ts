// The monthly write-up in Reportes: one page with what the ads cost, what they brought, how bookings came in and how
// sales compare with a year earlier, against the same days of the month before. Numbers only; the screen writes the
// sentences. Every figure comes from the tables the other screens read, so the report never disagrees with them.
import { addDays, dateRange, type LocalDate } from '../domain/time.ts';
import { RESERVATION_EVENT, isGoogleAds, isMetaAds } from '../connectors/ga4.ts';
import { loadSales, yearOverYear, YEAR_BACK_DAYS } from './sales.ts';
import { fold, namesUs } from '../domain/keywords.ts';
import { DATACENTER_CITIES } from '../domain/cities.ts';

export interface MonthNumbers {
  from: LocalDate; to: LocalDate;
  googleSpendMicros: number; metaSpendMicros: number;
  bookings: number; guests: number; byOrigin: { origin: string; count: number }[];
  online: number; googleAds: number; metaAds: number;            // online reservations GA4 could follow, and the ads' share of them
  brand: { costMicros: number; reservations: number }; other: { costMicros: number; reservations: number };
  salesMinor: number | null; salesLastYearMinor: number | null;
}
export interface MonthView { month: string; days: number; complete: boolean; current: MonthNumbers; previous: MonthNumbers; topCities: { city: string; sessions: number; reservations: number }[] }

const monthStart = (m: string) => `${m}-01` as LocalDate;
function monthEnd(m: string): LocalDate { const [y, mo] = m.split('-').map(Number); return new Date(Date.UTC(y!, mo!, 0)).toISOString().slice(0, 10); }
function prevMonth(m: string): string { const [y, mo] = m.split('-').map(Number); const d = new Date(Date.UTC(y!, mo! - 2, 1)); return d.toISOString().slice(0, 7); }

async function numbers(db: D1Database, from: LocalDate, to: LocalDate): Promise<MonthNumbers> {
  const none = <T>() => ({ results: [] as T[] });
  const [spend, ot, ga4, terms, sales] = await Promise.all([
    db.prepare('SELECT a.provider AS p, SUM(d.cost_micros) AS c FROM campaign_daily d JOIN ad_accounts a ON a.id = d.account_id WHERE d.date BETWEEN ? AND ? GROUP BY a.provider')
      .bind(from, to).all<{ p: string; c: number }>().catch(() => none<{ p: string; c: number }>()),
    db.prepare("SELECT origin, COUNT(*) AS n, SUM(party_size) AS g FROM ot_reservations WHERE created_date BETWEEN ? AND ? AND status != 'cancelled' GROUP BY origin")
      .bind(from, to).all<{ origin: string; n: number; g: number }>().catch(() => none<{ origin: string; n: number; g: number }>()),
    db.prepare('SELECT source, medium, SUM(events) AS n FROM ga4_reservations_daily WHERE event_name = ? AND date BETWEEN ? AND ? GROUP BY source, medium')
      .bind(RESERVATION_EVENT, from, to).all<{ source: string; medium: string; n: number }>().catch(() => none<{ source: string; medium: string; n: number }>()),
    db.prepare('SELECT query, SUM(COALESCE(ad_cost_micros, 0)) AS c, SUM(reservations) AS r FROM ga4_ads_queries WHERE date BETWEEN ? AND ? GROUP BY query')
      .bind(from, to).all<{ query: string; c: number; r: number }>().catch(() => none<{ query: string; c: number; r: number }>()),
    loadSales(db, addDays(from, -YEAR_BACK_DAYS), to),
  ]);
  const n: MonthNumbers = { from, to, googleSpendMicros: 0, metaSpendMicros: 0, bookings: 0, guests: 0, byOrigin: [], online: 0, googleAds: 0, metaAds: 0,
    brand: { costMicros: 0, reservations: 0 }, other: { costMicros: 0, reservations: 0 }, salesMinor: null, salesLastYearMinor: null };
  for (const r of spend.results) { if (r.p === 'meta_ads') n.metaSpendMicros += Number(r.c) || 0; else n.googleSpendMicros += Number(r.c) || 0; }
  for (const r of ot.results) { n.bookings += Number(r.n) || 0; n.guests += Number(r.g) || 0; n.byOrigin.push({ origin: r.origin || 'otro', count: Number(r.n) || 0 }); }
  n.byOrigin.sort((a, b) => b.count - a.count);
  for (const r of ga4.results) {
    const k = Number(r.n) || 0; n.online += k;
    if (isGoogleAds(r.source, r.medium)) n.googleAds += k; else if (isMetaAds(r.source, r.medium)) n.metaAds += k;
  }
  for (const r of terms.results) { const side = namesUs(fold(r.query)) ? n.brand : n.other; side.costMicros += Number(r.c) || 0; side.reservations += Number(r.r) || 0; }
  const yoy = yearOverYear(sales, dateRange(from, to));
  if (yoy) { n.salesMinor = yoy.currentMinor; n.salesLastYearMinor = yoy.lastYearMinor; }
  return n;
}

/** `month` is YYYY-MM. The month in course is read up to yesterday and compared with the same days of the month before. */
export async function loadMonth(db: D1Database, month: string, today: LocalDate): Promise<MonthView> {
  const from = monthStart(month), end = monthEnd(month), yesterday = addDays(today, -1);
  const to = end < yesterday ? end : yesterday;
  const days = to >= from ? dateRange(from, to).length : 0;
  const pm = prevMonth(month), pFrom = monthStart(pm), pEnd = monthEnd(pm);
  const pTo = addDays(pFrom, Math.max(0, days - 1)) < pEnd ? addDays(pFrom, Math.max(0, days - 1)) : pEnd;
  const [current, previous, cities] = await Promise.all([
    numbers(db, from, to), numbers(db, pFrom, pTo),
    db.prepare("SELECT city, SUM(sessions) AS s, SUM(reservations) AS r FROM ga4_geo_daily WHERE date BETWEEN ? AND ? AND city != '(not set)' GROUP BY city ORDER BY s DESC LIMIT 12")
      .bind(from, to).all<{ city: string; s: number; r: number }>().catch(() => ({ results: [] as { city: string; s: number; r: number }[] })),
  ]);
  return { month, days, complete: to === end, current, previous, topCities: cities.results.filter(c => !DATACENTER_CITIES.has(c.city)).slice(0, 6).map(c => ({ city: c.city, sessions: Number(c.s), reservations: Number(c.r) })) };
}
