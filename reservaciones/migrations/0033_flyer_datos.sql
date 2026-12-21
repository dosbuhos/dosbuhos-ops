-- The official facts of a program's flyers, typed in the flyer's sheet (Eric, 20 Dec 2026: "the ads should be created
-- with generic information ... a place where the dates can be filled in and it can be recreated with the official
-- dates and prices"). One row per program (the flyers' `llave`), shared by all its flyers. datos: JSON
-- { fechas, horario, precio, lugares, reservar }. Without a row a flyer is written with generic wording.
CREATE TABLE IF NOT EXISTS flyer_datos (
  llave TEXT PRIMARY KEY,
  datos TEXT NOT NULL,
  por TEXT NOT NULL DEFAULT '',
  actualizado INTEGER NOT NULL
);
