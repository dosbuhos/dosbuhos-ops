-- Where visits and online reservations come from, by city, from GA4 (the Reservaciones map).
-- channel: GA4's default channel group (Paid Search, Organic Search, Paid Social, Direct ...).
CREATE TABLE IF NOT EXISTS ga4_geo_daily (
  date TEXT NOT NULL,
  city TEXT NOT NULL,
  region TEXT NOT NULL,
  country TEXT NOT NULL,
  channel TEXT NOT NULL,
  sessions INTEGER NOT NULL DEFAULT 0,
  reservations INTEGER NOT NULL DEFAULT 0,
  fetched_at INTEGER NOT NULL,
  PRIMARY KEY (date, city, region, country, channel)
);
