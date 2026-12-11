-- Weekly AI read of each rep's CRM notes: how much the week's contacts moved accounts forward (0-100), with reasons.
-- Dirección can override the score (ajuste); the KPI page uses the override when there is one.
CREATE TABLE IF NOT EXISTS kpi_calidad (
  semana TEXT NOT NULL,        -- Monday of the week judged
  persona TEXT NOT NULL,
  puntos INTEGER NOT NULL,     -- 0-100, from Claude
  razones TEXT NOT NULL DEFAULT '[]',  -- JSON list of 2-3 short reasons
  contactos INTEGER NOT NULL DEFAULT 0,
  ajuste INTEGER,              -- score set by Dirección, replaces puntos
  ajusto TEXT NOT NULL DEFAULT '',
  creado TEXT NOT NULL,
  PRIMARY KEY (semana, persona)
);
