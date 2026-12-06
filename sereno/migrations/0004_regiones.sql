-- Sereno 0004: the climate of well-known wine regions, to set the vineyard's against. One row per region (and one per
-- station, id "est:<station>"), with NASA POWER's monthly normals for its coordinates: the same source for all, so
-- the comparison is like with like.
CREATE TABLE regions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  lat REAL NOT NULL,
  lon REAL NOT NULL,
  harvest INTEGER,                     -- usual harvest month, 1..12
  elev REAL,                           -- height of NASA's grid cell, m
  json TEXT,                           -- { tmax: [12], tmin: [12], rain: [12] mm/day, sun: [12] kWh/m²/day }
  updated_at INTEGER
);
