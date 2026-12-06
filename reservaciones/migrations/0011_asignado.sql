-- Who on the team has the conversation (a key from EQUIPO in src/conversaciones.js; '' = nobody yet).
ALTER TABLE conversaciones ADD COLUMN asignado TEXT NOT NULL DEFAULT '';
