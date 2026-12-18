import { CITY_COORDS, DATACENTER_CITIES } from '../domain/cities.ts';

export interface GeoCity { city: string; region: string; country: string; lat: number | null; lng: number | null; sessions: number; paidSearch: number; paidSocial: number; reservations: number }
export interface GeoView { from: string; to: string; cities: GeoCity[]; otherSessions: number; unknownSessions: number; totalSessions: number; totalReservations: number }

/** Visits and online reservations by city over [from, to], biggest first. Data-centre cities and "(not set)" stay off the map. */
export async function loadGeo(db: D1Database, from: string, to: string): Promise<GeoView> {
  const r = await db.prepare(`SELECT city, region, country,
      SUM(sessions) s, SUM(CASE WHEN channel = 'Paid Search' THEN sessions ELSE 0 END) ps,
      SUM(CASE WHEN channel IN ('Paid Social', 'Paid Other') THEN sessions ELSE 0 END) pso, SUM(reservations) r
    FROM ga4_geo_daily WHERE date BETWEEN ? AND ? GROUP BY city, region, country ORDER BY s DESC`).bind(from, to)
    .all<{ city: string; region: string; country: string; s: number; ps: number; pso: number; r: number }>().catch(() => ({ results: [] as never[] }));
  let otherSessions = 0, unknownSessions = 0, totalSessions = 0, totalReservations = 0;
  const cities: GeoCity[] = [];
  for (const x of r.results) {
    const s = Number(x.s), res = Number(x.r);
    totalSessions += s; totalReservations += res;
    if (!x.city || x.city === '(not set)') { unknownSessions += s; continue; }
    if (DATACENTER_CITIES.has(x.city)) { unknownSessions += s; continue; }
    const c = CITY_COORDS[x.city];
    if (!c) { otherSessions += s; }
    cities.push({ city: x.city, region: x.region, country: x.country, lat: c?.[0] ?? null, lng: c?.[1] ?? null, sessions: s, paidSearch: Number(x.ps), paidSocial: Number(x.pso), reservations: res });
  }
  return { from, to, cities: cities.slice(0, 60), otherSessions, unknownSessions, totalSessions, totalReservations };
}
