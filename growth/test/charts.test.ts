// Weekly series behind the Reportes charts.
import { describe, it, expect } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { chartWeeks, mondayOf, loadCharts } from '../src/read/charts.ts';

function fakeD1(db: DatabaseSync): D1Database {
  const stmt = (sql: string, binds: unknown[] = []) => ({
    bind: (...b: unknown[]) => stmt(sql, b),
    all: async () => ({ results: db.prepare(sql).all(...(binds as never[])) }),
    first: async () => db.prepare(sql).get(...(binds as never[])) ?? null,
    run: async () => { db.prepare(sql).run(...(binds as never[])); return { meta: { changes: 1 } }; },
  });
  return { prepare: (sql: string) => stmt(sql) } as unknown as D1Database;
}

describe('chart weeks', () => {
  it('finds the Monday of any day', () => {
    expect(mondayOf('2026-12-05')).toBe('2026-11-30');   // Saturday
    expect(mondayOf('2026-11-30')).toBe('2026-11-30');   // Monday
    expect(mondayOf('2026-12-06')).toBe('2026-11-30');   // Sunday
  });
  it('lists complete Monday–Sunday weeks before today, oldest first', () => {
    const w = chartWeeks('2026-12-05', 3);
    expect(w).toEqual([
      { from: '2026-11-09', to: '2026-11-15' },
      { from: '2026-11-16', to: '2026-11-22' },
      { from: '2026-11-23', to: '2026-11-29' },
    ]);
  });
});

describe('loadCharts', () => {
  it('splits spend by platform, counts GA4 reservations and separates searches with our name', async () => {
    const db = new DatabaseSync(':memory:');
    for (const f of readdirSync(new URL('../migrations/', import.meta.url)).sort()) db.exec(readFileSync(new URL(`../migrations/${f}`, import.meta.url), 'utf8'));
    const cols = (t: string) => (db.prepare(`PRAGMA table_info(${t})`).all() as { name: string; notnull: number; dflt_value: unknown }[]);
    // Insert a row filling every NOT NULL column without a default, whatever the current schema adds.
    const insert = (t: string, v: Record<string, unknown>) => {
      const row: Record<string, unknown> = {};
      for (const c of cols(t)) if (c.name in v) row[c.name] = v[c.name]; else if (c.notnull && c.dflt_value === null) row[c.name] = typeof v[c.name] === 'number' ? 0 : c.name.endsWith('_at') ? 0 : 'x';
      const k = Object.keys(row);
      db.prepare(`INSERT INTO ${t} (${k.join(',')}) VALUES (${k.map(() => '?').join(',')})`).run(...(Object.values(row) as never[]));
    };
    insert('ad_accounts', { id: 'g', provider: 'google_ads', external_id: '1', currency: 'MXN' });
    insert('ad_accounts', { id: 'm', provider: 'meta_ads', external_id: '2', currency: 'MXN' });
    const day = '2026-11-25';   // in the week of 23–29 Nov, the last complete week before 5 Dec
    insert('campaign_daily', { account_id: 'g', campaign_id: '1', date: day, currency: 'MXN', cost_micros: 300_000_000, impressions: 0, clicks: 0, source: 'test', fetched_at: 0 });
    insert('campaign_daily', { account_id: 'm', campaign_id: '2', date: day, currency: 'MXN', cost_micros: 100_000_000, impressions: 0, clicks: 0, source: 'test', fetched_at: 0 });
    insert('ga4_reservations_daily', { date: day, source: 'google', medium: 'cpc', campaign: 'x', event_name: 'ot-reservation-made', events: 4, fetched_at: 0 });
    insert('ga4_ads_queries', { date: day, campaign: 'x', query: 'dos buhos', sessions: 5, opened: 2, reservations: 2, ad_clicks: 5, ad_cost_micros: 50_000_000, fetched_at: 0 });
    insert('ga4_ads_queries', { date: day, campaign: 'x', query: 'viñedos queretaro', sessions: 9, opened: 0, reservations: 0, ad_clicks: 9, ad_cost_micros: 200_000_000, fetched_at: 0 });

    const v = await loadCharts(fakeD1(db), '2026-12-05');
    const last = v.weeks[v.weeks.length - 1]!;
    expect(last.from).toBe('2026-11-23');
    expect(last.googleSpendMicros).toBe(300_000_000);
    expect(last.metaSpendMicros).toBe(100_000_000);
    expect(last.onlineReservations).toBe(4);
    expect(last.brand).toEqual({ costMicros: 50_000_000, reservations: 2 });
    expect(last.other).toEqual({ costMicros: 200_000_000, reservations: 0 });
    expect(v.weeks[0]!.onlineReservations).toBeNull();   // before GA4 tracking started
  });
});
