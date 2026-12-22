-- The campaign Claude runs on its own (Eric, 22 Dec 2026): the trial arm of a Google Ads experiment against MOFU, max
-- MX$100 a day. Changes now say who made them ("aprobado" by the owner in the app, or "operador" for Claude's own
-- campaign) and why; the script applies "operador" changes only inside the campaign it is told to. New kinds: add a
-- keyword, reactivate an ad, write a new responsive search ad (payload_json holds its text).
CREATE TABLE script_ops_v3 (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES ad_accounts(id),
  kind TEXT NOT NULL CHECK (kind IN ('set_budget', 'pause_campaign', 'pause_ad', 'enable_ad', 'add_negative_exact', 'add_negative_phrase', 'remove_negative',
    'pause_keyword', 'enable_keyword', 'add_keyword', 'create_rsa')),
  origin TEXT NOT NULL DEFAULT 'aprobado' CHECK (origin IN ('aprobado', 'operador')),
  campaign_id TEXT, budget_id TEXT, ad_id TEXT, text TEXT,
  from_micros INTEGER, to_micros INTEGER,
  ad_group_id TEXT, criterion_id TEXT, match_type TEXT,
  payload_json TEXT,
  reason TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'applied', 'skipped', 'failed', 'expired')),
  detail TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL, sent_at INTEGER, done_at INTEGER
);
INSERT INTO script_ops_v3 (id, account_id, kind, campaign_id, budget_id, ad_id, text, from_micros, to_micros, ad_group_id, criterion_id, match_type, status, detail, created_at, sent_at, done_at)
  SELECT id, account_id, kind, campaign_id, budget_id, ad_id, text, from_micros, to_micros, ad_group_id, criterion_id, match_type, status, detail, created_at, sent_at, done_at FROM script_ops;
DROP TABLE script_ops;
ALTER TABLE script_ops_v3 RENAME TO script_ops;
CREATE INDEX script_ops_open ON script_ops(account_id, status);

-- What the operator looked at and decided each day, in plain Spanish, for the Experimentos page.
CREATE TABLE operator_notes (
  date TEXT PRIMARY KEY,               -- local day (San Miguel) the review ran
  summary TEXT NOT NULL,
  metrics_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);
