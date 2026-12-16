-- Buzón: the notes Dirección writes to one person, and when a question or a note was first seen by the person it is for
-- (the app says so the first time that person opens the Buzón), on the phone or on the computer.
CREATE TABLE IF NOT EXISTS notas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  para TEXT NOT NULL,
  texto TEXT NOT NULL,
  creada TEXT NOT NULL,                 -- moment (ISO, UTC)
  creada_por TEXT NOT NULL DEFAULT '',
  vista TEXT NOT NULL DEFAULT '',       -- moment (ISO, UTC), '' while unseen
  vista_en TEXT NOT NULL DEFAULT ''     -- 'teléfono' or 'computadora'
);
ALTER TABLE preguntas ADD COLUMN vista TEXT NOT NULL DEFAULT '';
ALTER TABLE preguntas ADD COLUMN vista_en TEXT NOT NULL DEFAULT '';
