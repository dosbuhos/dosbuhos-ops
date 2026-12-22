-- What was sold before Pulso counted (Eric, 22 Dec 2026: "upload all his KPI history ... with a lot of asterisks"). Rebuilt
-- from the person's own sheet and reports, never scored. Rows are loaded straight into D1: this repo is public.
CREATE TABLE IF NOT EXISTS kpi_historial (
  persona TEXT NOT NULL,
  mes TEXT NOT NULL,                             -- YYYY-MM; '' for the notes about the whole period
  reportado INTEGER NOT NULL DEFAULT 0,          -- the total they had reported, MXN
  notas TEXT NOT NULL DEFAULT '[]',              -- JSON: the asterisks
  mejorar TEXT NOT NULL DEFAULT '[]',            -- JSON: what to do better
  visible INTEGER NOT NULL DEFAULT 0,            -- 1: the person sees it too; the owner decides
  PRIMARY KEY (persona, mes)
);
CREATE TABLE IF NOT EXISTS kpi_historial_lineas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  persona TEXT NOT NULL,
  mes TEXT NOT NULL,                             -- the month it was sold; '' for a prospect left open
  cliente TEXT NOT NULL,
  detalle TEXT NOT NULL DEFAULT '',
  monto INTEGER NOT NULL DEFAULT 0,
  cuenta TEXT NOT NULL DEFAULT 'si' CHECK (cuenta IN ('si', 'no', 'duda')),
  nota TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS kpi_historial_lineas_mes ON kpi_historial_lineas(persona, mes);
