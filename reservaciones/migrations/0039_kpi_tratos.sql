-- One deal, one sale (Eric, 22 Dec 2026: "if he tries to attribute money to a deal that's already in there ... it
-- doesn't let him enter it again"). kpi_tratos holds the deals closed before Pulso counted, so their payments can't come
-- back as sales. Its rows are loaded straight into D1: this repo is public and they are clients' names.
CREATE TABLE IF NOT EXISTS kpi_tratos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  persona TEXT NOT NULL,
  cliente TEXT NOT NULL,
  detalle TEXT NOT NULL DEFAULT '',
  fecha TEXT NOT NULL,                           -- closing date, or the first payment's when that is all there is
  monto INTEGER NOT NULL DEFAULT 0
);
ALTER TABLE kpi_registros ADD COLUMN trato TEXT NOT NULL DEFAULT '';   -- an extra on a deal already closed: that deal's ref
ALTER TABLE kpi_registros ADD COLUMN aviso TEXT NOT NULL DEFAULT '';   -- why Eric should look at it
