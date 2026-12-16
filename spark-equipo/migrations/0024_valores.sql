-- What a place that does not buy yet could be worth in a year, when whoever carries it says so. Without a row, Spark
-- estimates it from what our clients of that kind buy (public/estima.js). Keyed like cuentas (calc.js norm of the name),
-- and kept apart from that table so a prospect that is not an account yet can carry a value.
CREATE TABLE valores (
  clave TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  valor INTEGER NOT NULL,            -- pesos a year, before taxes
  nota TEXT NOT NULL DEFAULT '',     -- why
  por TEXT NOT NULL DEFAULT '',      -- who said so
  fecha TEXT NOT NULL DEFAULT ''
);
