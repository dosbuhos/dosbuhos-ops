-- Notes, so what is said about a task or an account lives in Spark and not in a WhatsApp thread.
-- notas_tarea: on a task, by its person or Dirección (an answer pasted in, a question, what happened). The note that closes
-- a task stays in tareas.nota ("Qué resultó").
CREATE TABLE IF NOT EXISTS notas_tarea (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tarea INTEGER NOT NULL,
  texto TEXT NOT NULL,
  persona TEXT NOT NULL DEFAULT '',     -- who wrote it, as Spark names them (José Luis, Eric ...)
  por TEXT NOT NULL DEFAULT '',         -- the login it came from
  cuando TEXT NOT NULL                  -- ISO time
);
CREATE INDEX IF NOT EXISTS notas_tarea_tarea ON notas_tarea (tarea);
-- notas_cuenta: on an account (clave = its name normalized, as in cuentas.clave). A note is not a CRM contact: it does not
-- count toward the weekly rule or the KPIs.
CREATE TABLE IF NOT EXISTS notas_cuenta (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  clave TEXT NOT NULL,
  cuenta TEXT NOT NULL DEFAULT '',
  texto TEXT NOT NULL,
  persona TEXT NOT NULL DEFAULT '',
  por TEXT NOT NULL DEFAULT '',
  cuando TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS notas_cuenta_clave ON notas_cuenta (clave);
