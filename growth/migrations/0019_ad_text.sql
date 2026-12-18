-- What each live ad says, so a campaign's card can show the ad people read (responsive search ads).
ALTER TABLE ads_live ADD COLUMN ad_type TEXT NOT NULL DEFAULT '';
ALTER TABLE ads_live ADD COLUMN headlines_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE ads_live ADD COLUMN descriptions_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE ads_live ADD COLUMN final_url TEXT NOT NULL DEFAULT '';
ALTER TABLE ads_live ADD COLUMN path1 TEXT NOT NULL DEFAULT '';
ALTER TABLE ads_live ADD COLUMN path2 TEXT NOT NULL DEFAULT '';
-- When a campaign is set to stop (Google Ads end date), so Hoy can ask what to do before it ends.
ALTER TABLE campaign_registry ADD COLUMN end_date TEXT;
