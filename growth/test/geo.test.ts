// The Reservaciones map: visits and online reservations by city.
import { describe, it, expect } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { loadGeo } from '../src/read/geo.ts';

function fakeD1(db: DatabaseSync): D1Database {
  const stmt = (sql: string, binds: unknown[] = []) => ({
    bind: (...b: unknown[]) => stmt(sql, b),
    all: async () => ({ results: db.prepare(sql).all(...(binds as never[])) }),
    first: async () => db.prepare(sql).get(...(binds as never[])) ?? null,
  });
  return { prepare: (sql: string) => stmt(sql) } as unknown as D1Database;
}
function migrated() {
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync('migrations').filter(f => f.endsWith('.sql')).sort()) db.exec(readFileSync(`migrations/${f}`, 'utf8'));
  return db;
}

describe('loadGeo', () => {
  it('places known cities, keeps data centres and unknown cities off the map, and sums by channel', async () => {
    const db = migrated();
    const ins = db.prepare('INSERT INTO ga4_geo_daily (date, city, region, country, channel, sessions, reservations, fetched_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0)');
    ins.run('2026-12-10', 'San Miguel de Allende', 'Guanajuato', 'Mexico', 'Paid Search', 30, 2);
    ins.run('2026-12-11', 'San Miguel de Allende', 'Guanajuato', 'Mexico', 'Organic Search', 20, 1);
    ins.run('2026-12-11', 'Mexico City', 'Mexico City', 'Mexico', 'Paid Social', 12, 0);
    ins.run('2026-12-11', 'Ashburn', 'Virginia', 'United States', 'Direct', 40, 0);
    ins.run('2026-12-11', '(not set)', '', '', 'Direct', 5, 0);
    ins.run('2026-12-11', 'Comonfort', 'Guanajuato', 'Mexico', 'Organic Search', 3, 0);
    ins.run('2026-11-01', 'Austin', 'Texas', 'United States', 'Paid Search', 99, 9); // outside the window
    const g = await loadGeo(fakeD1(db), '2026-12-01', '2026-12-17');
    const smA = g.cities.find(c => c.city === 'San Miguel de Allende')!;
    expect(smA).toMatchObject({ sessions: 50, paidSearch: 30, reservations: 3 });
    expect(smA.lat).toBeCloseTo(20.914, 2);
    expect(g.cities.find(c => c.city === 'Mexico City')!.paidSocial).toBe(12);
    expect(g.cities.find(c => c.city === 'Ashburn')).toBeUndefined();
    expect(g.cities.find(c => c.city === 'Comonfort')!.lat).toBeNull();
    expect(g).toMatchObject({ unknownSessions: 45, otherSessions: 3, totalSessions: 110, totalReservations: 3 });
    expect(g.cities.find(c => c.city === 'Austin')).toBeUndefined();
  });
});

import { loadMonth } from '../src/read/month.ts';
describe('loadMonth', () => {
  it('reads the month in course up to yesterday and compares the same days of the month before', async () => {
    const db = migrated();
    db.exec("INSERT INTO ad_accounts (id, provider, external_id, name, currency, account_tz, created_at) VALUES ('g', 'google_ads', '1', 'G', 'MXN', 'America/Mexico_City', 0), ('m', 'meta_ads', '2', 'M', 'MXN', 'America/Mexico_City', 0)");
    const day = db.prepare("INSERT INTO campaign_daily (account_id, campaign_id, date, currency, cost_micros, impressions, clicks, source, fetched_at) VALUES (?, 'c', ?, 'MXN', ?, 0, 0, 'x', 0)");
    day.run('g', '2026-12-03', 100_000_000); day.run('m', '2026-12-04', 50_000_000); day.run('g', '2026-11-03', 70_000_000); day.run('g', '2026-11-25', 999_000_000);
    const ot = db.prepare("INSERT INTO ot_reservations (confirmation_id, created_date, party_size, origin, status, status_rank, status_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, 0, 0)");
    ot.run('a', '2026-12-02', 2, 'web', 'confirmed'); ot.run('b', '2026-12-05', 4, 'phone', 'completed'); ot.run('c', '2026-12-06', 2, 'web', 'cancelled'); ot.run('d', '2026-11-04', 3, 'web', 'completed');
    db.exec("INSERT INTO ga4_reservations_daily VALUES ('2026-12-02', 'google', 'cpc', 'x', 'ot-reservation-made', 1, NULL, 0)");
    const r = await loadMonth(fakeD1(db), '2026-12', '2026-12-18');
    expect(r).toMatchObject({ month: '2026-12', days: 17, complete: false });
    expect(r.current).toMatchObject({ googleSpendMicros: 100_000_000, metaSpendMicros: 50_000_000, bookings: 2, guests: 6, googleAds: 1, online: 1 });
    expect(r.previous).toMatchObject({ from: '2026-11-01', to: '2026-11-17', googleSpendMicros: 70_000_000, bookings: 1 });
  });
});
