-- Flyers (Eric, 19 Dec 2026): Pulso makes a program's flyer the way the January ads were made in chat (lechuza/PLAYBOOK.md).
-- Claude (Opus) writes the idea, the copy and the image prompt; OpenAI's image model makes the picture; Claude places the
-- type on it, then looks at the finished flyer and fixes it; the team edits the words and asks for changes in plain
-- Spanish; Eric or Diana approve it with a grade that the next flyers learn from.
CREATE TABLE flyers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  llave TEXT NOT NULL,                        -- 'p:<programa id>' or 's:<clave del catálogo>:<YYYY-MM>' (an idea not yet programmed)
  titulo TEXT NOT NULL DEFAULT '',            -- the program's title when it was made
  mes TEXT NOT NULL DEFAULT '',               -- YYYY-MM it belongs to (tricks rotate within a month)
  estado TEXT NOT NULL DEFAULT 'borrador',    -- borrador | aprobado | descartado
  pedido TEXT NOT NULL DEFAULT '',            -- what the team asked for when they made it, if anything
  direccion TEXT NOT NULL DEFAULT '',         -- JSON from Claude: idea, trick, voice, headline, copy, image prompt
  maqueta TEXT NOT NULL DEFAULT '',           -- JSON: where each text, line and the logo sit on the 1080 × 1350 flyer
  version INTEGER NOT NULL DEFAULT 0,         -- the image version on show (flyer_imagenes.n)
  calificacion TEXT NOT NULL DEFAULT '',      -- A, A-, B+, B, C… when approved
  nota TEXT NOT NULL DEFAULT '',              -- the approver's words
  aprobado_por TEXT NOT NULL DEFAULT '',
  aprobado INTEGER,                           -- ms
  por TEXT NOT NULL DEFAULT '',               -- who made it
  creado INTEGER NOT NULL,
  actualizado INTEGER NOT NULL
);
CREATE INDEX flyers_llave ON flyers (llave, creado);
CREATE INDEX flyers_mes ON flyers (mes);
-- Every picture a flyer had (the first and each edit), as base64 JPEG split in parts under D1's row limit.
CREATE TABLE flyer_imagenes (
  flyer_id INTEGER NOT NULL,
  n INTEGER NOT NULL,                         -- 1, 2, 3…
  parte INTEGER NOT NULL,                     -- 0, 1…
  pedido TEXT NOT NULL DEFAULT '',            -- the change asked for ('' for the first picture); on part 0
  prompt TEXT NOT NULL DEFAULT '',            -- what the image model got; on part 0
  datos TEXT NOT NULL,                        -- base64 JPEG (this part)
  creado INTEGER NOT NULL,
  PRIMARY KEY (flyer_id, n, parte)
);
-- The finished flyer as the approver saw it (the app draws it; this is the copy kept with the grade).
CREATE TABLE flyer_finales (
  flyer_id INTEGER NOT NULL,
  parte INTEGER NOT NULL,
  datos TEXT NOT NULL,
  creado INTEGER NOT NULL,
  PRIMARY KEY (flyer_id, parte)
);
