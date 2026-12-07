-- Tasks: concrete work Dirección or the commercial manager hands to one person, with a due date. The person closes it with
-- a note of what came out of it; Spark keeps when it was done so on-time work can be counted.
CREATE TABLE tareas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  persona TEXT NOT NULL,              -- who does it (José Luis, Carlos, Daniel)
  titulo TEXT NOT NULL,               -- what has to happen
  detalle TEXT NOT NULL DEFAULT '',   -- how, or why
  cuenta TEXT NOT NULL DEFAULT '',    -- the client it is about, if any
  lote TEXT NOT NULL DEFAULT '',      -- the campaign it belongs to, e.g. "Reconectar clientes"
  vence TEXT NOT NULL,                -- due date (YYYY-MM-DD)
  estado TEXT NOT NULL DEFAULT 'pendiente',   -- pendiente | hecha
  nota TEXT NOT NULL DEFAULT '',      -- what came out of it, written when closing
  hecha_fecha TEXT NOT NULL DEFAULT '',
  hecha_por TEXT NOT NULL DEFAULT '',
  creada_por TEXT NOT NULL DEFAULT '',
  creada TEXT NOT NULL
);
CREATE INDEX tareas_persona ON tareas (persona, estado, vence);
