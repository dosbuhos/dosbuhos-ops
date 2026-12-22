// The campaign Claude runs on its own (Eric, 22 Dec 2026): the trial arm of a Google Ads experiment against MOFU, with
// a daily budget cap. The experiment row "exp_operador" holds the two campaign ids in allocation (JSON). This reads
// both arms side by side from the same tables the other screens use, plus the operator's own notes and changes.

export const OPERATOR_EXPERIMENT_ID = 'exp_operador';
export interface OperatorConfig { base: string; trial: string; maxDailyMicros: number }
export interface Arm { campaignId: string; name: string; costMicros: number; clicks: number; impressions: number; conversions: number; reservations: number }
export interface OperatorView {
  config: OperatorConfig | null; status: string | null; startDate: string | null;
  arms: { base: Arm; trial: Arm } | null;
  notes: { date: string; summary: string }[];
  changes: { id: string; kind: string; text: string | null; reason: string; status: string; detail: string; created_at: number; done_at: number | null }[];
}

export async function operatorConfig(db: D1Database): Promise<OperatorConfig | null> {
  const r = await db.prepare('SELECT allocation FROM experiments WHERE id = ?').bind(OPERATOR_EXPERIMENT_ID).first<{ allocation: string }>().catch(() => null);
  if (!r) return null;
  try {
    const c = JSON.parse(r.allocation) as Partial<OperatorConfig>;
    return c.base && c.trial && c.maxDailyMicros ? { base: String(c.base), trial: String(c.trial), maxDailyMicros: Number(c.maxDailyMicros) } : null;
  } catch { return null; }
}

async function arm(db: D1Database, campaignId: string, from: string): Promise<Arm> {
  const reg = await db.prepare("SELECT name FROM campaign_registry WHERE kind = 'campaign' AND external_id = ?").bind(campaignId).first<{ name: string }>();
  const d = await db.prepare('SELECT COALESCE(SUM(cost_micros),0) c, COALESCE(SUM(clicks),0) k, COALESCE(SUM(impressions),0) i, COALESCE(SUM(platform_conversions_milli),0) v FROM campaign_daily WHERE campaign_id = ? AND date >= ?')
    .bind(campaignId, from).first<{ c: number; k: number; i: number; v: number }>();
  const name = reg?.name ?? campaignId;
  // GA4 names the campaign; bookings it could follow back to this arm.
  const g = await db.prepare('SELECT COALESCE(SUM(reservations),0) r FROM ga4_ads_queries WHERE campaign = ? AND date >= ?').bind(name, from).first<{ r: number }>().catch(() => null);
  return { campaignId, name, costMicros: Number(d?.c ?? 0), clicks: Number(d?.k ?? 0), impressions: Number(d?.i ?? 0), conversions: Number(d?.v ?? 0) / 1000, reservations: Number(g?.r ?? 0) };
}

export async function loadOperator(db: D1Database): Promise<OperatorView> {
  const exp = await db.prepare('SELECT status, start_date FROM experiments WHERE id = ?').bind(OPERATOR_EXPERIMENT_ID).first<{ status: string; start_date: string | null }>().catch(() => null);
  const config = await operatorConfig(db);
  const from = exp?.start_date ?? '9999-12-31';
  const arms = config ? { base: await arm(db, config.base, from), trial: await arm(db, config.trial, from) } : null;
  const notes = (await db.prepare('SELECT date, summary FROM operator_notes ORDER BY date DESC LIMIT 30').all<{ date: string; summary: string }>().catch(() => ({ results: [] }))).results;
  const changes = (await db.prepare("SELECT id, kind, text, reason, status, detail, created_at, done_at FROM script_ops WHERE origin = 'operador' ORDER BY created_at DESC LIMIT 60").all<OperatorView['changes'][number]>().catch(() => ({ results: [] }))).results;
  return { config, status: exp?.status ?? null, startDate: exp?.start_date ?? null, arms, notes, changes };
}
