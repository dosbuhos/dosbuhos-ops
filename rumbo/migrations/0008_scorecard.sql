-- Eric's F&B Director system (July 2026 docs) folded into Rumbo: KPI scorecard, Monday report, monthly close,
-- and the Monthly Initiatives Tracker columns.

-- Initiatives Tracker columns. Actual revenue is the sum of the check-ins' impact plus won CRM leads.
ALTER TABLE iniciativas ADD COLUMN meta_ingreso REAL;                    -- revenue goal, MXN a month
ALTER TABLE iniciativas ADD COLUMN costo REAL;                           -- cost to execute, MXN, everything it took to launch
ALTER TABLE iniciativas ADD COLUMN lanzada TEXT NOT NULL DEFAULT '';     -- YYYY-MM-DD it went Live (set when moved to Live)
ALTER TABLE iniciativas ADD COLUMN leccion TEXT NOT NULL DEFAULT '';     -- notes / lessons: what worked, what didn't, what repeats

-- The Monday report, one per week. semana = the Monday of the week reported.
CREATE TABLE IF NOT EXISTS reportes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  semana TEXT NOT NULL UNIQUE,
  datos TEXT NOT NULL DEFAULT '{}',      -- { ventas: {restaurante, enoturismo, eventos}, cubiertos, visitantes, resenas, resenas_5, reuniones, promociones, ganados[3], problemas[3], ayuda[{de,que,cuando}] }
  enviado TEXT NOT NULL DEFAULT '',      -- ISO time it was sent to Eric; '' = draft
  por TEXT NOT NULL DEFAULT '',
  actualizado TEXT NOT NULL DEFAULT ''
);

-- The monthly close (last Friday of the month), one per month. mes = YYYY-MM.
CREATE TABLE IF NOT EXISTS cierres (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mes TEXT NOT NULL UNIQUE,
  datos TEXT NOT NULL DEFAULT '{}',      -- { costo_alimentos, costo_bebidas, nomina, merma, eventos, eventos_paquete, paquetes, quejas, quejas_resueltas, google }
  por TEXT NOT NULL DEFAULT '',
  actualizado TEXT NOT NULL DEFAULT ''
);

-- Baselines Eric sets by hand for "baseline, then +X%" KPIs. Without one, the first weeks or month of data set it.
CREATE TABLE IF NOT EXISTS kpi_base (
  kpi INTEGER PRIMARY KEY,
  base REAL NOT NULL,
  por TEXT NOT NULL DEFAULT '',
  actualizado TEXT NOT NULL DEFAULT ''
);
