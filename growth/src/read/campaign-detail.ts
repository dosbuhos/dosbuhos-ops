// What a campaign's card shows beyond its numbers: the ads people read, the keywords that trigger them, and the
// searches it paid for over the last 28 days. Google Ads only (the script feed); Meta campaigns return empty lists.
import { isBrandQuery } from '../connectors/ga4.ts';

export interface AdText { id: string; status: string; type: string; headlines: string[]; descriptions: string[]; finalUrl: string; path1: string; path2: string }
export interface KeywordRow { text: string; matchType: string; status: string; adGroup: string; clicks: number; costMicros: number; conversions: number }
export interface TermRow { query: string; brand: boolean; clicks: number | null; costMicros: number | null; opened: number; reservations: number }
export interface CampaignDetail { ref: string; externalId: string; name: string; provider: string; ads: AdText[]; keywords: KeywordRow[]; terms: TermRow[]; adsReadAt: number | null }

const arr = (s: string | null | undefined): string[] => { try { const v = JSON.parse(s ?? '[]'); return Array.isArray(v) ? v.map(String) : []; } catch { return []; } };

export async function loadCampaignDetail(db: D1Database, ref: string, from: string, to: string): Promise<CampaignDetail | null> {
  const c = await db.prepare(`SELECT r.ref, r.external_id, r.name, a.provider FROM campaign_registry r JOIN ad_accounts a ON a.id = r.account_id WHERE r.ref = ?`).bind(ref)
    .first<{ ref: string; external_id: string; name: string; provider: string }>();
  if (!c) return null;
  const ads = await db.prepare(`SELECT ad_id, status, ad_type, headlines_json, descriptions_json, final_url, path1, path2, seen_at FROM ads_live WHERE campaign_id = ? AND status != 'REMOVED' ORDER BY status = 'ENABLED' DESC, seen_at DESC LIMIT 6`).bind(c.external_id)
    .all<{ ad_id: string; status: string; ad_type: string; headlines_json: string; descriptions_json: string; final_url: string; path1: string; path2: string; seen_at: number }>().catch(() => ({ results: [] as never[] }));
  const kws = await db.prepare(`SELECT text, match_type, status, ad_group_name, clicks, cost_micros, conversions_milli FROM keywords_live WHERE campaign_id = ? ORDER BY cost_micros DESC, clicks DESC LIMIT 40`).bind(c.external_id)
    .all<{ text: string; match_type: string; status: string; ad_group_name: string; clicks: number; cost_micros: number; conversions_milli: number | null }>().catch(() => ({ results: [] as never[] }));
  const terms = await db.prepare(`SELECT query, SUM(ad_clicks) clicks, SUM(ad_cost_micros) cost, SUM(opened) opened, SUM(reservations) res FROM ga4_ads_queries
      WHERE campaign = ? AND date BETWEEN ? AND ? GROUP BY query ORDER BY cost DESC, clicks DESC LIMIT 15`).bind(c.name, from, to)
    .all<{ query: string; clicks: number | null; cost: number | null; opened: number; res: number }>().catch(() => ({ results: [] as never[] }));
  return {
    ref: c.ref, externalId: c.external_id, name: c.name, provider: c.provider,
    adsReadAt: ads.results[0]?.seen_at ?? null,
    ads: ads.results.map(a => ({ id: a.ad_id, status: a.status, type: a.ad_type, headlines: arr(a.headlines_json), descriptions: arr(a.descriptions_json), finalUrl: a.final_url, path1: a.path1, path2: a.path2 })),
    keywords: kws.results.map(k => ({ text: k.text, matchType: k.match_type, status: k.status, adGroup: k.ad_group_name, clicks: Number(k.clicks), costMicros: Number(k.cost_micros), conversions: Number(k.conversions_milli ?? 0) / 1000 })),
    terms: terms.results.map(t => ({ query: t.query, brand: isBrandQuery(t.query), clicks: t.clicks == null ? null : Number(t.clicks), costMicros: t.cost == null ? null : Number(t.cost), opened: Number(t.opened), reservations: Number(t.res) })),
  };
}
