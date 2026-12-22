-- When each quote was sent, confirmed or cancelled. `quotes` only keeps the current estado, and updated_at moves with
-- any edit, so a month's sales could not be told. Triggers write it, whatever saves the quote. Read by Pulso
-- (reservaciones/src/kpis.js) for the events KPIs. Quotes from before take their last save as the date.
CREATE TABLE IF NOT EXISTS quote_hitos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quote_id TEXT NOT NULL,
  estado TEXT NOT NULL,
  en TEXT NOT NULL DEFAULT (datetime('now'))     -- UTC
);
CREATE INDEX IF NOT EXISTS quote_hitos_quote ON quote_hitos(quote_id, estado);
CREATE TRIGGER IF NOT EXISTS quotes_hito_nueva AFTER INSERT ON quotes WHEN NEW.estado <> 'borrador'
BEGIN INSERT INTO quote_hitos (quote_id, estado) VALUES (NEW.id, NEW.estado); END;
CREATE TRIGGER IF NOT EXISTS quotes_hito_cambio AFTER UPDATE OF estado ON quotes WHEN NEW.estado <> OLD.estado
BEGIN INSERT INTO quote_hitos (quote_id, estado) VALUES (NEW.id, NEW.estado); END;
INSERT INTO quote_hitos (quote_id, estado, en) SELECT id, estado, updated_at FROM quotes WHERE estado <> 'borrador';
