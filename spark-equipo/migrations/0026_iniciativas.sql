-- Plan de 90 días made of initiatives: what Dirección wants to achieve, why, how it is measured, by when and who carries
-- it. Its tasks are the tasks whose `lote` is its name (one name, so the campaigns already in use become initiatives).
CREATE TABLE IF NOT EXISTS iniciativas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL UNIQUE,          -- the same text as tareas.lote
  porque TEXT NOT NULL DEFAULT '',      -- why it matters (the team reads it)
  mide TEXT NOT NULL DEFAULT '',        -- how we know it worked
  limite TEXT NOT NULL DEFAULT '',      -- YYYY-MM-DD, '' when it has no end
  lleva TEXT NOT NULL DEFAULT '',       -- who carries it (one person, or several separated by commas)
  visible INTEGER NOT NULL DEFAULT 1,   -- 0: only administrators see it
  cerrada TEXT NOT NULL DEFAULT '',     -- YYYY-MM-DD when Dirección closed it, '' while open
  creada TEXT NOT NULL DEFAULT '',
  creada_por TEXT NOT NULL DEFAULT ''
);
