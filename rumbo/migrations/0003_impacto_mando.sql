-- Impact in pesos on each check-in (estimated money made or saved that week), and the "restaurant in your hands" log:
-- what the team solved without escalating, and each time Eric had to step in.
ALTER TABLE registros ADD COLUMN impacto REAL;
CREATE TABLE IF NOT EXISTS mando (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL CHECK (tipo IN ('resuelto','intervencion')),
  fecha TEXT NOT NULL,                          -- YYYY-MM-DD
  tema TEXT NOT NULL DEFAULT 'otro',            -- personal | servicio | cocina | proveedores | clientes | eventos | otro
  nota TEXT NOT NULL DEFAULT '',
  por TEXT NOT NULL DEFAULT '', nombre TEXT NOT NULL DEFAULT '',
  creado TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS mando_fecha ON mando(fecha);
