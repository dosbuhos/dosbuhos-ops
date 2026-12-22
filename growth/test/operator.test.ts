// Claude's own campaign against MOFU: both arms read from the same tables as the other screens.
import { describe, it, expect } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { loadOperator } from '../src/read/operator.ts';

function fakeD1(db: DatabaseSync): D1Database {
  const stmt = (sql: string, binds: unknown[] = []) => ({
    bind: (...b: unknown[]) => stmt(sql, b),
    all: async () => ({ results: db.prepare(sql).all(...(binds as never[])) }),
    first: async () => db.prepare(sql).get(...(binds as never[])) ?? null,
  });
  return { prepare: (sql: string) => stmt(sql) } as unknown as D1Database;
}

describe('loadOperator', () => {
  it('is empty until the experiment exists, then compares both arms from its start date', async () => {
    const db = new DatabaseSync(':memory:');
    for (const f of readdirSync('migrations').filter(f => f.endsWith('.sql')).sort()) db.exec(readFileSync(`migrations/${f}`, 'utf8'));
    expect((await loadOperator(fakeD1(db))).config).toBeNull();
    db.exec(`INSERT INTO experiments (id, title, hypothesis, unit, primary_metric, status, start_date, allocation, created_at)
      VALUES ('exp_operador', 'Claude vs MOFU', 'h', 'campaña', 'costo por reservación', 'active', '2026-12-23', '{"base":"1","trial":"2","maxDailyMicros":100000000}', 0)`);
    const ins = db.prepare("INSERT INTO campaign_daily (account_id, campaign_id, date, currency, cost_micros, impressions, clicks, platform_conversions_milli, source, fetched_at) VALUES ('a', ?, ?, 'MXN', ?, 10, ?, ?, 'script', 0)");
    ins.run('1', '2026-12-22', 50_000_000, 9, 0);      // before the start: not counted
    ins.run('1', '2026-12-23', 90_000_000, 30, 1000);
    ins.run('2', '2026-12-23', 80_000_000, 25, 2000);
    db.exec('PRAGMA foreign_keys = OFF');
    db.exec("INSERT INTO script_ops (id, account_id, kind, origin, text, reason, created_at) VALUES ('x', 'a', 'add_keyword', 'operador', 'tour viñedo', 'probar', 1), ('y', 'a', 'pause_keyword', 'aprobado', 'venta de vino', '', 1)");
    const v = await loadOperator(fakeD1(db));
    expect(v.arms!.base).toMatchObject({ costMicros: 90_000_000, clicks: 30, conversions: 1 });
    expect(v.arms!.trial).toMatchObject({ costMicros: 80_000_000, clicks: 25, conversions: 2 });
    expect(v.changes.map(c => c.id)).toEqual(['x']);
  });
});
