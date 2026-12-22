-- The month's KPIs of who sells events (src/kpis.js; Eric, 21 Dec 2026): Luis's contract scoring (Anexo B, July 2026)
-- computed from the CRM and Velada, instead of a report he writes by hand.
-- What nobody can compute: field visits and direct wine sales, logged by the person as they happen.
CREATE TABLE IF NOT EXISTS kpi_registros (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  persona TEXT NOT NULL,                         -- key of EQUIPO
  tipo TEXT NOT NULL CHECK (tipo IN ('visita', 'vino')),
  fecha TEXT NOT NULL,                           -- YYYY-MM-DD, local
  quien TEXT NOT NULL DEFAULT '',                -- who was visited, or who bought
  clase TEXT NOT NULL DEFAULT '',                -- Hotel | Planner | Empresa | Feria; Botellas | Club
  nota TEXT NOT NULL DEFAULT '',
  monto INTEGER NOT NULL DEFAULT 0,              -- wine: MXN without IVA
  foto TEXT NOT NULL DEFAULT '',                 -- optional small JPEG, base64
  creado INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS kpi_registros_mes ON kpi_registros(persona, fecha);
-- One row per person and month: when they turned it in and how the owner closed it. `foto` is the month as approved, so
-- a later change in the CRM or in Velada never moves a closed month.
CREATE TABLE IF NOT EXISTS kpi_meses (
  persona TEXT NOT NULL,
  mes TEXT NOT NULL,                             -- YYYY-MM
  entregado INTEGER,                             -- ms
  conducta INTEGER NOT NULL DEFAULT 1,
  incidencias INTEGER NOT NULL DEFAULT 0,        -- 0, 1 or 2 (two or more)
  nota TEXT NOT NULL DEFAULT '',
  aprobado INTEGER,                              -- ms
  aprobado_por TEXT NOT NULL DEFAULT '',
  foto TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (persona, mes)
);
-- The owner's corrections to the sales of a month: a sale that does not count, or one that is missing.
CREATE TABLE IF NOT EXISTS kpi_ajustes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  persona TEXT NOT NULL,
  mes TEXT NOT NULL,
  accion TEXT NOT NULL CHECK (accion IN ('quitar', 'agregar')),
  ref TEXT NOT NULL DEFAULT '',                  -- quitar: the sale's ref (ve:<quote>, cr:<conversation>)
  cliente TEXT NOT NULL DEFAULT '',              -- agregar
  monto INTEGER NOT NULL DEFAULT 0,              -- agregar: MXN without IVA
  por TEXT NOT NULL DEFAULT '',
  creado INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS kpi_ajustes_mes ON kpi_ajustes(persona, mes);
