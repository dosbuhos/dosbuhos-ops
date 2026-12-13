-- Velada: the event page behind each quote (crew names, overrides, orden de servicio, payments, tip log, cierre) and
-- the editable pay rules (tip split, points, minimums, rates, roster). One JSON document per row; the app owns the shape.
CREATE TABLE IF NOT EXISTS events (
  quote_id   TEXT PRIMARY KEY,                  -- quotes.id
  data       TEXT NOT NULL DEFAULT '{}',
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS settings (
  k          TEXT PRIMARY KEY,                  -- 'reglas'
  v          TEXT NOT NULL,
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
