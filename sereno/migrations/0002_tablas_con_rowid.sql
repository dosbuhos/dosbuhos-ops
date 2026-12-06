-- `history` and `readings` were WITHOUT ROWID. A row is about 1.1 KB (the raw observation alone is 720 bytes), and at
-- that size SQLite spills every row of a WITHOUT ROWID table to an overflow page of its own: 4.7 KB a row, measured.
-- As ordinary tables they take 1.1 KB a row, so the archive since May 2025 is about 190 MB instead of 750 MB.
-- Same columns, same key, same index.
-- Correction to 0001's comments: the archive holds a record about every 5 minutes (about 280 a day), not every 15.

CREATE TABLE history_nueva (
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
  rain_day_mm REAL,
  rain_mm REAL,
  uv_high REAL,
  solar_high_wm2 REAL,
  heat_index_avg_c REAL, heat_index_high_c REAL, heat_index_low_c REAL,
  wind_chill_avg_c REAL, wind_chill_high_c REAL, wind_chill_low_c REAL,
  qc INTEGER,
  flags TEXT NOT NULL DEFAULT '',
  raw TEXT NOT NULL,
  fetched_at INTEGER NOT NULL,
  PRIMARY KEY (station_id, ts)
);
INSERT INTO history_nueva SELECT * FROM history;
DROP TABLE history;
ALTER TABLE history_nueva RENAME TO history;
CREATE INDEX history_day ON history (station_id, local_date);

CREATE TABLE readings_nueva (
  station_id TEXT NOT NULL,
  ts INTEGER NOT NULL,
  local_date TEXT NOT NULL,
  temp_c REAL,
  dewpt_c REAL,
  humidity REAL,
  wind_dir REAL,
  wind_kmh REAL,
  gust_kmh REAL,
  pressure_hpa REAL,
  rain_rate_mmh REAL,
  rain_day_mm REAL,
  uv REAL,
  solar_wm2 REAL,
  heat_index_c REAL,
  wind_chill_c REAL,
  qc INTEGER,
  flags TEXT NOT NULL DEFAULT '',
  raw TEXT NOT NULL,
  fetched_at INTEGER NOT NULL,
  PRIMARY KEY (station_id, ts)
);
INSERT INTO readings_nueva SELECT * FROM readings;
DROP TABLE readings;
ALTER TABLE readings_nueva RENAME TO readings;
CREATE INDEX readings_day ON readings (station_id, local_date);
