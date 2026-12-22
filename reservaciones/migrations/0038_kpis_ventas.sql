-- Luis's KPIs after reading his November report (Eric, 22 Dec 2026): small sales that never pass through Velada or the
-- CRM (private tours, proposals; restaurant tables count for now, flagged), who he talked to on each visit, and two
-- short answers when he turns the month in. The CHECK on tipo grows, so the table is made again with its rows.
CREATE TABLE kpi_registros_n (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  persona TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('visita', 'vino', 'venta')),
  fecha TEXT NOT NULL,
  quien TEXT NOT NULL DEFAULT '',
  clase TEXT NOT NULL DEFAULT '',
  nota TEXT NOT NULL DEFAULT '',
  monto INTEGER NOT NULL DEFAULT 0,
  foto TEXT NOT NULL DEFAULT '',
  creado INTEGER NOT NULL,
  contacto TEXT NOT NULL DEFAULT '',             -- visit: the person he talked to
  telefono TEXT NOT NULL DEFAULT ''              -- visit: their phone or email, optional
);
INSERT INTO kpi_registros_n (id, persona, tipo, fecha, quien, clase, nota, monto, foto, creado) SELECT id, persona, tipo, fecha, quien, clase, nota, monto, foto, creado FROM kpi_registros;
DROP TABLE kpi_registros;
ALTER TABLE kpi_registros_n RENAME TO kpi_registros;
CREATE INDEX kpi_registros_mes ON kpi_registros(persona, fecha);
ALTER TABLE kpi_meses ADD COLUMN obstaculos TEXT NOT NULL DEFAULT '';
ALTER TABLE kpi_meses ADD COLUMN plan TEXT NOT NULL DEFAULT '';
