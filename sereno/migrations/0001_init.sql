-- Sereno: the weather stations at the winery and what they measured.
-- Typed columns hold checked values: a value outside its plausible range is stored as NULL and its field name goes
-- in `flags`, so sums and maxima never include a sensor spike. The observation as Weather Underground sent it stays
-- in `raw`. Units are metric: °C, km/h, hPa, mm, mm/h, W/m².

CREATE TABLE stations (
  id TEXT PRIMARY KEY,                 -- Weather Underground station id
  name TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'wu',
  active INTEGER NOT NULL DEFAULT 1,
  backfill_from TEXT,                  -- first local day (YYYY-MM-DD) the source has data for
  lat REAL,
  lon REAL,
  created_at INTEGER NOT NULL
);

-- Live readings: the station's current observation, read every 5 minutes.
CREATE TABLE readings (
  station_id TEXT NOT NULL,
  ts INTEGER NOT NULL,                 -- observation time, epoch seconds
  local_date TEXT NOT NULL,            -- YYYY-MM-DD in San Miguel (UTC-6)
  temp_c REAL,
  dewpt_c REAL,
  humidity REAL,
  wind_dir REAL,
  wind_kmh REAL,
  gust_kmh REAL,
  pressure_hpa REAL,
  rain_rate_mmh REAL,
  rain_day_mm REAL,                    -- rain accumulated since local midnight, as the station counts it
  uv REAL,
  solar_wm2 REAL,
  heat_index_c REAL,
  wind_chill_c REAL,
  qc INTEGER,
  flags TEXT NOT NULL DEFAULT '',
  raw TEXT NOT NULL,
  fetched_at INTEGER NOT NULL,
  PRIMARY KEY (station_id, ts)
) WITHOUT ROWID;
CREATE INDEX readings_day ON readings (station_id, local_date);

-- Archive records: what Weather Underground keeps for the station (about one every 15 minutes), each with the
-- high, low and average of its interval.
CREATE TABLE history (
  station_id TEXT NOT NULL,
  ts INTEGER NOT NULL,
  local_date TEXT NOT NULL,
  temp_avg_c REAL, temp_high_c REAL, temp_low_c REAL,
  dewpt_avg_c REAL, dewpt_high_c REAL, dewpt_low_c REAL,
  humidity_avg REAL, humidity_high REAL, humidity_low REAL,
  wind_dir_avg REAL,
  wind_avg_kmh REAL, wind_high_kmh REAL, wind_low_kmh REAL,
  gust_avg_kmh REAL, gust_high_kmh REAL, gust_low_kmh REAL,
  pressure_max_hpa REAL, pressure_min_hpa REAL, pressure_trend REAL,
  rain_rate_mmh REAL,
  rain_day_mm REAL,                    -- the station's day counter at this record (resets at local midnight)
  rain_mm REAL,                        -- rain in this record's interval: the counter's increase since the record before
  uv_high REAL,
  solar_high_wm2 REAL,
  heat_index_avg_c REAL, heat_index_high_c REAL, heat_index_low_c REAL,
  wind_chill_avg_c REAL, wind_chill_high_c REAL, wind_chill_low_c REAL,
  qc INTEGER,
  flags TEXT NOT NULL DEFAULT '',
  raw TEXT NOT NULL,
  fetched_at INTEGER NOT NULL,
  PRIMARY KEY (station_id, ts)
) WITHOUT ROWID;
CREATE INDEX history_day ON history (station_id, local_date);

-- One row per station and local day: how the read of that day's archive went.
--   pending  not read yet            partial  read while the day was still running
--   done     read after the day ended empty    the source has nothing for that day
--   error    the last read failed (retried up to 5 times)
CREATE TABLE history_days (
  station_id TEXT NOT NULL,
  local_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  records INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 0,
  error TEXT,
  fetched_at INTEGER,
  PRIMARY KEY (station_id, local_date)
) WITHOUT ROWID;
CREATE INDEX history_days_status ON history_days (status, local_date);

-- The day in one row, rebuilt from `history` every time that day's archive is read.
CREATE TABLE daily (
  station_id TEXT NOT NULL,
  local_date TEXT NOT NULL,
  records INTEGER NOT NULL,            -- archive records that day (96 when none is missing)
  flagged INTEGER NOT NULL,            -- records with at least one value thrown out
  temp_min_c REAL, temp_max_c REAL, temp_avg_c REAL,
  temp_min_at INTEGER, temp_max_at INTEGER,
  dewpt_min_c REAL, dewpt_max_c REAL,
  humidity_min REAL, humidity_max REAL, humidity_avg REAL,
  wind_avg_kmh REAL, wind_max_kmh REAL, gust_max_kmh REAL,
  pressure_min_hpa REAL, pressure_max_hpa REAL,
  rain_mm REAL,                        -- the day's rain: sum of the station counter's increases, spikes left out
  rain_rate_max_mmh REAL,
  uv_max REAL,
  solar_max_wm2 REAL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (station_id, local_date)
) WITHOUT ROWID;

-- Every call to the source, for the status page and for finding out why a read failed. Kept 14 days.
CREATE TABLE fetch_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  station_id TEXT NOT NULL,
  kind TEXT NOT NULL,                  -- current | history
  day TEXT,                            -- the local day asked for (history)
  status INTEGER,                      -- HTTP status, NULL when the call itself failed
  ok INTEGER NOT NULL,
  records INTEGER NOT NULL DEFAULT 0,
  ms INTEGER,
  error TEXT
);
CREATE INDEX fetch_log_at ON fetch_log (at);

INSERT INTO stations (id, name, source, active, backfill_from, lat, lon, created_at)
VALUES ('ISANMI180', 'Estación Dos Búhos', 'wu', 1, '2025-05-26', 20.903, -100.681, CAST(strftime('%s', 'now') AS INTEGER));
