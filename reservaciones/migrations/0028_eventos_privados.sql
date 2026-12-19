-- Private events on the Programas calendar (Eric, 18 Dec 2026: "Jan 3rd we have a confirmed event for 62 people. Add
-- it."), typed in by hand until Michael's events calendar syncs. Counts only: no client name or contact.
CREATE TABLE eventos_privados (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha TEXT NOT NULL,                 -- YYYY-MM-DD at the winery
  hora TEXT NOT NULL DEFAULT '',       -- HH:MM, or '' while it is not set
  personas INTEGER NOT NULL DEFAULT 0,
  que TEXT NOT NULL DEFAULT '',        -- what it is, in a few words: "Cumpleaños", "Boda"
  origen TEXT NOT NULL DEFAULT 'manual', -- 'manual' now; the events calendar's id once it syncs
  creado INTEGER NOT NULL DEFAULT 0,
  por TEXT NOT NULL DEFAULT ''
);
CREATE INDEX eventos_privados_fecha ON eventos_privados (fecha);
