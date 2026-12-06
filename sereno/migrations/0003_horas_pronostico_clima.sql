-- Sereno 0003: the hour table, a fuller day summary, the forecast and the area's climate.

ALTER TABLE stations ADD COLUMN elev_m REAL;       -- metres above sea level (air pressure, clear-sky sun)
UPDATE stations SET elev_m = 2029 WHERE id = 'ISANMI180';

-- One row per station and local hour, built from the 5-minute archive every time a day is read. Light enough to draw
-- a whole year hour by hour.
CREATE TABLE hourly (
  station_id TEXT NOT NULL,
  ts INTEGER NOT NULL,                 -- the hour's start, epoch seconds
  local_date TEXT NOT NULL,
  hour INTEGER NOT NULL,               -- 0..23, San Miguel time
  records INTEGER NOT NULL,
  temp_avg_c REAL, temp_max_c REAL, temp_min_c REAL,
  dewpt_avg_c REAL, humidity_avg REAL,
  wind_avg_kmh REAL, gust_max_kmh REAL,
  wind_dir REAL,                       -- where the wind came from: the mean direction, weighted by speed
  pressure_hpa REAL,
  rain_mm REAL, rain_rate_max_mmh REAL,
  solar_avg_wm2 REAL, uv_max REAL,
  PRIMARY KEY (station_id, ts)
);
CREATE INDEX hourly_day ON hourly (station_id, local_date);

-- The day summary learns more. `v` says which version of the summary wrote the row: rows from an older version are
-- rebuilt from `history`, a few per run, with no call to the source.
ALTER TABLE daily ADD COLUMN gust_max_at INTEGER;
ALTER TABLE daily ADD COLUMN dewpt_avg_c REAL;
ALTER TABLE daily ADD COLUMN pressure_avg_hpa REAL;
ALTER TABLE daily ADD COLUMN wind_dir REAL;          -- mean direction the wind came from, weighted by speed
ALTER TABLE daily ADD COLUMN wind_run_km REAL;       -- how far the day's wind would have carried a balloon
ALTER TABLE daily ADD COLUMN solar_mj REAL;          -- sunlight on a flat square metre over the day, MJ
ALTER TABLE daily ADD COLUMN clear_mj REAL;          -- what a cloudless day would have given, MJ (a model, not a measurement)
ALTER TABLE daily ADD COLUMN sun_h REAL;             -- hours of bright sun (120 W/m2 or more, WMO's definition)
ALTER TABLE daily ADD COLUMN rain_h REAL;            -- hours in which rain fell
ALTER TABLE daily ADD COLUMN frost_h REAL;           -- hours at 0 °C or below
ALTER TABLE daily ADD COLUMN chill_h REAL;           -- hours above 0 and up to 7.2 °C (winter chill)
ALTER TABLE daily ADD COLUMN heat_h REAL;            -- hours at 30 °C or above
ALTER TABLE daily ADD COLUMN wet_h REAL;             -- hours at 90 % humidity or above
ALTER TABLE daily ADD COLUMN covered REAL;           -- share of the day the records cover, 0..1
ALTER TABLE daily ADD COLUMN v INTEGER NOT NULL DEFAULT 1;

-- What each outside source last said, and when it may be asked again.
--   met     MET Norway's Locationforecast: hour by hour for about nine days
--   wu5     Weather Underground's 5-day forecast, with a sentence per day in Spanish
--   power   NASA POWER: daily highs, lows and rain for the area since 1981
CREATE TABLE sources (
  station_id TEXT NOT NULL,
  source TEXT NOT NULL,
  fetched_at INTEGER,                  -- last call
  ok_at INTEGER,                       -- last call that worked
  next_at INTEGER,                     -- not before this (the source's own expiry, or a pause after a failure)
  last_modified TEXT,
  cursor TEXT,                         -- how far a long read got
  status INTEGER,
  error TEXT,
  raw TEXT,                            -- the last good answer as it came
  PRIMARY KEY (station_id, source)
);

-- The newest forecast, hour by hour (six hours at a time further out). Replaced on every read.
CREATE TABLE forecast_hours (
  station_id TEXT NOT NULL,
  source TEXT NOT NULL,
  ts INTEGER NOT NULL,
  span_h INTEGER,                      -- hours this row stands for (1 or 6)
  temp_c REAL, temp_p10_c REAL, temp_p90_c REAL,   -- the forecast and the band it could fall in
  temp_max_c REAL, temp_min_c REAL,    -- highest and lowest within the span, when the source gives them
  dewpt_c REAL, humidity REAL,
  wind_kmh REAL, gust_kmh REAL, wind_dir REAL,
  pressure_hpa REAL, cloud REAL,
  rain_mm REAL, rain_min_mm REAL, rain_max_mm REAL, rain_prob REAL, thunder_prob REAL,
  uv REAL,
  code TEXT,                           -- the source's symbol for the span
  fetched_at INTEGER NOT NULL,
  PRIMARY KEY (station_id, source, ts)
);

-- The newest forecast by local day, per source.
CREATE TABLE forecast_days (
  station_id TEXT NOT NULL,
  source TEXT NOT NULL,
  target_date TEXT NOT NULL,
  whole INTEGER NOT NULL DEFAULT 1,    -- 0 when the forecast only covers what is left of the day
  temp_max_c REAL, temp_min_c REAL, temp_min_at INTEGER,
  rain_mm REAL, rain_prob REAL,
  wind_kmh REAL, gust_kmh REAL, wind_dir REAL,
  cloud REAL, humidity REAL, uv REAL,
  code TEXT, phrase TEXT, text TEXT,
  detail TEXT,                         -- JSON: the day and the night as the source gave them
  fetched_at INTEGER NOT NULL,
  PRIMARY KEY (station_id, source, target_date)
);

-- The first forecast read on each local day, kept: later it is compared with what the station measured, which
-- tells how far off each source runs here (and corrects the frost warning).
CREATE TABLE forecast_log (
  station_id TEXT NOT NULL,
  source TEXT NOT NULL,
  issued_date TEXT NOT NULL,
  target_date TEXT NOT NULL,
  lead INTEGER NOT NULL,               -- days ahead: 0 is the same day
  temp_max_c REAL, temp_min_c REAL, rain_mm REAL, rain_prob REAL,
  PRIMARY KEY (station_id, source, issued_date, target_date)
) WITHOUT ROWID;
CREATE INDEX forecast_log_target ON forecast_log (station_id, target_date);

-- The area's weather day by day since 1981 (NASA POWER, a reanalysis: a model fitted to observations, not a station).
CREATE TABLE climate_days (
  station_id TEXT NOT NULL,
  date TEXT NOT NULL,
  tmax REAL, tmin REAL, rain REAL,
  PRIMARY KEY (station_id, date)
) WITHOUT ROWID;

-- What the page needs from those 45 years, worked out once after each read: normals and records by day of the year,
-- months, years.
CREATE TABLE climate (
  station_id TEXT PRIMARY KEY,
  json TEXT NOT NULL,
  from_date TEXT, to_date TEXT,
  updated_at INTEGER NOT NULL
);
